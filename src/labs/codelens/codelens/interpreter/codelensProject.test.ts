// Project mode's tracer (python/codelens_project.py, codelens_sql.py) on this machine's real
// Python, with a small project written to a temporary folder. Skipped without Python, as on CI.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { desktopProjectScript, externalImports, parseDesktopResult, type ProjectRun } from './pythonExecutionClient'
import { describeSql, sqlHistory, type SqlExecute } from '../sqlModel'
import type { ExecutionResult } from '../types'

const python = ['python', 'python3'].find(cmd => spawnSync(cmd, ['--version']).status === 0)

const FILES: Record<string, string> = {
  'db.py': `import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB_PATH = Path(__file__).parent / "shop.db"


@contextmanager
def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()
`,
  'models/item.py': `from dataclasses import dataclass

import db


@dataclass
class Item:
    item_id: int
    name: str
    price: float


def find(name):
    with db.connect() as conn:
        row = conn.execute("SELECT * FROM item WHERE name = ?", (name,)).fetchone()
        return Item(**row) if row else None


def rename(old, new):
    with db.connect() as conn:
        conn.execute("UPDATE item SET name = :new WHERE name = :old", {"new": new, "old": old})
`,
  'setup.py': `import db

with db.connect() as conn:
    conn.executescript("""
        DROP TABLE IF EXISTS item;
        CREATE TABLE item (item_id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, price REAL NOT NULL);
    """)
    conn.executemany(
        "INSERT INTO item (name, price) VALUES (?, ?)",
        [("tea", 2.5), ("cake", 4)],
    )
`,
  'main.py': `from models.item import find

print(find("tea").price)
`,
}

let root = ''

function run(options: Partial<ProjectRun> & { code?: string }): ExecutionResult {
  const script = desktopProjectScript({ root, entry: 'main.py', showImports: false, files: FILES, ...options })
  const done = spawnSync(python!, ['-'], { input: script, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PYTHONUTF8: '1' } })
  const result = parseDesktopResult(done.stdout.replace(/\r\n/g, '\n'))
  if (!result) throw new Error(`no result; stderr: ${done.stderr}`)
  return result
}
const places = (result: ExecutionResult) => result.events.map(e => `${e.sourceLocation?.file}:${e.sourceLocation?.line}`)
const statements = (result: ExecutionResult) => result.events.flatMap(e => e.sql ?? []).filter((e): e is SqlExecute => e.op === 'execute')

describe.skipIf(!python)('CodeLens project mode on CPython', () => {
  beforeAll(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'codelens-project-test-'))
    mkdirSync(path.join(root, 'models'))
    for (const [name, text] of Object.entries(FILES)) writeFileSync(path.join(root, name), text)
    const setup = spawnSync(python!, ['setup.py'], { cwd: root, encoding: 'utf8' })
    if (setup.status !== 0) throw new Error(setup.stderr)
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('follows a call from main.py into the model and the database file, and back', () => {
    const result = run({})
    expect(result.error).toBeNull()
    expect(result.output).toEqual(['2.5'])
    const seen = places(result)
    for (const place of ['main.py:3', 'models/item.py:14', 'models/item.py:15', 'db.py:10', 'db.py:14']) expect(seen).toContain(place)
    expect(seen.indexOf('main.py:3')).toBeLessThan(seen.indexOf('models/item.py:15'))
    // The import itself is one step: the modules' own lines are left out.
    expect(seen).not.toContain('models/item.py:19')
    expect(result.events.at(-1)!.type).toBe('program_end')
    expect(result.files!['db.py']).toBe(FILES['db.py'])
    const deepest = result.events.find(e => e.sourceLocation?.file === 'db.py')!.stackSnapshot!
    expect(deepest.map(f => f.file)).toEqual(['main.py', 'models/item.py', 'db.py'])
  })

  it("steps through the modules' own lines when asked to", () => {
    const result = run({ showImports: true })
    expect(places(result)).toContain('models/item.py:19')
    expect(result.events.filter(e => e.type === 'program_end')).toHaveLength(1)
    expect(result.output).toEqual(['2.5'])
  })

  it('reports a query with the value sent, its columns and the row that came back', () => {
    const result = run({})
    const history = sqlHistory(result.events, result.events.length - 1)
    expect(history.map(describeSql)).toEqual([
      'Opened a connection to the database file `shop.db`.',
      'Asked the database for rows. 1 row came back.',
      'Committed. Nothing was waiting to be saved.',
      'Closed the connection.',
    ])
    expect(history[1].statement).toMatchObject({ sql: 'SELECT * FROM item WHERE name = ?', params: ['tea'], columns: ['item_id', 'name', 'price'] })
    expect(history[1].fetched!.rows).toEqual([[1, 'tea', 2.5]])
    expect(result.events[history[1].step!].sourceLocation).toMatchObject({ file: 'models/item.py', line: 15 })
    // The line's own outcome has it too, so the panel can show it at that step.
    const line = result.events.find(e => e.type === 'statement_enter' && e.line === 15 && e.sourceLocation?.file === 'models/item.py')!
    expect(line.outcome.sql.map((e: { op: string }) => e.op)).toEqual(['execute', 'rows'])
  })

  it('shows what a change did to the table, without changing the real database', () => {
    const before = readFileSync(path.join(root, 'shop.db'))
    const result = run({ entry: '(your code)', code: 'from models.item import rename, find\nrename("tea", "green tea")\nprint(find("green tea").name)\n' })
    expect(result.output).toEqual(['green tea'])
    const [update] = statements(result)
    expect(update).toMatchObject({ kind: 'UPDATE', rowcount: 1, pending: true, params: { old: 'tea', new: 'green tea' } })
    expect(update.table).toMatchObject({ name: 'item', total: 2, touched: 1 })
    expect(update.table!.rows[0]).toEqual({ state: 'changed', values: [1, 'green tea', 2.5], old: [1, 'tea', 2.5] })
    expect(readFileSync(path.join(root, 'shop.db')).equals(before)).toBe(true)
  })

  it('records scripts and executemany, and takes a statement over several lines as one step', () => {
    const result = run({ entry: 'setup.py' })
    const [script, many] = statements(result)
    expect(script.kind).toBe('SCRIPT')
    expect(many).toMatchObject({ kind: 'INSERT', many: 2, rowcount: 2, params: [['tea', 2.5], ['cake', 4]] })
    expect(places(result).filter(p => p.startsWith('setup.py:')).map(p => Number(p.split(':')[1]))).toEqual([1, 3, 4, 8, 3, 3])
  })

  it('describes what each call reached, through a callback, a decorator and the SQL recorder', () => {
    const code = [
      'from models.item import find', '', 'class View:', '    """Shows things."""', '    def __init__(self, on_click):', '        self.on_click = on_click',
      '    def click(self):', '        return self.on_click("tea")', '', 'print(View(on_click=find).click().name)', '',
    ].join('\n')
    const { docs, output, error } = run({ entry: '(your code)', code })
    expect(error).toBeNull()
    expect(output).toEqual(['tea'])
    const reached = (file: string, line: number) => docs!.calls.filter(c => c.file === file && c.from === line)
      .map(c => [c.code, ...c.entries.map(i => `${docs!.entries[i].module ?? docs!.entries[i].file} ${docs!.entries[i].name}`)])
    expect(reached('(your code)', 8)).toEqual([['self.on_click', 'models/item.py find']])
    expect(reached('(your code)', 10)).toEqual([['View', '(your code) View'], ['(...).click', '(your code) View.click'], ['print', ' print']])
    expect(reached('models/item.py', 14)).toEqual([['db.connect', 'db.py connect']])
    expect(reached('models/item.py', 15)).toEqual([['conn.execute', 'sqlite3 Connection.execute'], ['(...).fetchone', 'sqlite3 Cursor.fetchone']])
    expect(reached('db.py', 10)).toEqual([['sqlite3.connect', 'sqlite3 connect']])
    expect(docs!.entries.find(e => e.name === 'View')).toMatchObject({ doc: 'Shows things.', signature: '(on_click)', line: 3 })
    // Never called, but still the learner's own.
    expect(docs!.entries.find(e => e.name === 'rename')).toMatchObject({ own: true, doc: '' })
    expect(docs!.entries.find(e => e.name === 'Item')!.signature).toBe('(item_id: int, name: str, price: float)')
  })

  it('reports the statement the database refused', () => {
    const result = run({ entry: '(your code)', code: 'import db\nwith db.connect() as conn:\n    conn.execute("INSERT INTO item (name, price) VALUES (?, ?)", ("tea", 1))\n' })
    expect(result.status).toBe('runtime-error')
    expect(result.error!.type).toBe('IntegrityError')
    const [refused] = statements(result)
    expect(refused.error).toBe('IntegrityError: UNIQUE constraint failed: item.name')
    expect(result.events.find(e => e.type === 'error_thrown')!.sourceLocation).toEqual({ line: 3, file: '(your code)' })
  })

  it('names the file of a syntax error', () => {
    writeFileSync(path.join(root, 'broken.py'), 'x = (\n')
    const result = run({ entry: '(your code)', code: 'import broken\n' })
    rmSync(path.join(root, 'broken.py'))
    expect(result.status).toBe('syntax-error')
    expect(result.error!.message).toContain('broken.py, line 1')
  })

  it('stops a loop that never ends at the step limit and keeps the trace', () => {
    const result = run({ entry: '(your code)', code: 'n = 0\nwhile True:\n    n += 1\n' })
    expect(result.status).toBe('limit')
    expect(result.events.length).toBeGreaterThan(1000)
  }, 30_000)
})

describe('externalImports', () => {
  it("lists what a project imports from outside itself, not its own files or folders", () => {
    const files = { 'main.py': 'import tkinter as tk, numpy\nfrom models.item import find\nfrom . import x\n', 'models/item.py': 'import db\nfrom PIL import Image\n', 'db.py': 'import sqlite3  # built in\n' }
    expect(externalImports(files, 'import pandas as pd').split('\n')).toEqual(['import PIL', 'import numpy', 'import pandas', 'import sqlite3', 'import tkinter'])
  })
})
