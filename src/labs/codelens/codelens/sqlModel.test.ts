import { describe, expect, it } from 'vitest'
import { describeSql, sqlHistory, sqlPieces, tidySql, type SqlEntry, type SqlExecute } from './sqlModel'
import { defaultEntry, pythonFiles, TRY_FILE } from './projectSession'
import type { TraceEvent } from './types'

const statement = (sql: string, params: SqlExecute['params'], more: Partial<SqlExecute> = {}): SqlExecute =>
  ({ op: 'execute', id: 1, kind: sql.trim().split(/\s/)[0].toUpperCase(), sql, params, ...more })

describe('sqlPieces', () => {
  it('puts each value after its placeholder, and leaves quoted text and comments alone', () => {
    const pieces = sqlPieces(statement("SELECT '?' FROM t -- why?\nWHERE a = ? AND b = ?", ['x', null]))
    expect(pieces.filter(p => p.value !== undefined)).toEqual([{ text: '?', value: 'x' }, { text: '?', value: null }])
    expect(pieces.map(p => p.text).join('')).toBe("SELECT '?' FROM t -- why?\nWHERE a = ? AND b = ?")
  })
  it('matches named placeholders', () => {
    expect(sqlPieces(statement('UPDATE t SET a = :a WHERE id = :id', { id: 3, a: 1 })).filter(p => p.value !== undefined))
      .toEqual([{ text: ':a', value: 1 }, { text: ':id', value: 3 }])
  })
})

describe('describeSql', () => {
  const describeAll = (entries: SqlEntry[]) => sqlHistory([{ stepId: 0, type: 'statement_enter', sql: entries }] as TraceEvent[], 0).map(describeSql)
  it('says when a query matched nothing', () => {
    expect(describeAll([statement('SELECT * FROM t', [], { columns: ['a'] }), { op: 'rows', id: 1, asked: 'one', rows: [], count: 0 }]))
      .toEqual(['Asked the database for rows. No row matched, so `fetchone()` gave `None`.'])
  })
  it('says whether a change has been saved', () => {
    expect(describeAll([
      statement('DELETE FROM t', [], { rowcount: 2, pending: true, table: { name: 't', columns: [], rows: [], total: 0, touched: 2 } }),
      { op: 'close', pending: true },
    ])).toEqual([
      'Removed 2 rows from `t`. Not saved in the file until a commit.',
      'Closed the connection. The changes were never committed, so they are lost.',
    ])
  })
})

it('shows nothing from later steps', () => {
  const events = [{ stepId: 0, type: 's' }, { stepId: 1, type: 's', sql: [{ op: 'commit', pending: false }] }] as TraceEvent[]
  expect(sqlHistory(events, 0)).toEqual([])
  expect(sqlHistory(events, 1)[0].step).toBe(0)
})

it('removes the indentation of SQL written inside a function', () => {
  expect(tidySql('\n        SELECT a\n        FROM t\n    ')).toBe('SELECT a\nFROM t')
  expect(tidySql('SELECT a\n            FROM t\n              WHERE b')).toBe('SELECT a\nFROM t\n  WHERE b')
})

it('finds the Python files of a project and the one that starts it', () => {
  const files = pythonFiles([{ rel: 'models', type: 'dir', children: [{ rel: 'models/item.py', type: 'file' }] }, { rel: 'main.py', type: 'file' }, { rel: 'schema.sql', type: 'file' }])
  expect(files).toEqual(['models/item.py', 'main.py'])
  expect(defaultEntry(files)).toBe('main.py')
  expect(defaultEntry(['seed.py'])).toBe(TRY_FILE)
})
