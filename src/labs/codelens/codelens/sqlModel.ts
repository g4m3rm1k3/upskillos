// What a traced program did with sqlite3, prepared for SqlPanel.tsx. The entries come from
// interpreter/python/codelens_sql.py, on the events of a project trace (`event.sql`).
import type { TraceEvent } from './types'

export type SqlValue = string | number | boolean | null

export interface SqlTableChange {
  name: string
  columns: string[]
  rows: { state: 'added' | 'changed' | 'removed' | 'same'; values: SqlValue[]; old?: SqlValue[] }[]
  /** Rows in the table afterwards; `rows` holds only the touched ones of a long table. */
  total: number
  touched: number
}

export type SqlEntry =
  | { op: 'open'; database: string }
  | SqlExecute
  | { op: 'rows'; id: number; asked: 'one' | 'many' | 'all' | 'next'; rows: SqlValue[][]; count: number }
  | { op: 'commit' | 'rollback' | 'close'; pending: boolean }

export interface SqlExecute {
  op: 'execute'
  id: number
  /** The statement's first word, or SCRIPT for executescript. */
  kind: string
  sql: string
  params: SqlValue[] | Record<string, SqlValue> | SqlValue[][]
  many?: number
  columns?: string[]
  rowcount?: number
  lastrowid?: number | null
  created?: string[]
  error?: string
  pending?: boolean
  table?: SqlTableChange
}

/** One thing to show: a statement with the rows fetched from it, or an open/commit/close. */
export interface SqlItem {
  entry: SqlEntry
  /** The statement: the entry itself, or for rows fetched by a later line, the earlier one. */
  statement?: SqlExecute
  fetched?: { asked: 'one' | 'many' | 'all' | 'next'; rows: SqlValue[][]; count: number }
  /** The step whose line did it. */
  step?: number
}

export function statementsById(events: TraceEvent[]): Map<number, SqlExecute> {
  const statements = new Map<number, SqlExecute>()
  for (const event of events) for (const entry of event.sql ?? []) if (entry.op === 'execute') statements.set(entry.id, entry)
  return statements
}

/** Puts the rows a program fetched with the statement they came from, when that is in the list too. */
export function sqlItems(entries: { entry: SqlEntry; step?: number }[], statements: Map<number, SqlExecute>): SqlItem[] {
  const items: SqlItem[] = []
  for (const { entry, step } of entries) {
    if (entry.op === 'execute') items.push({ entry, statement: entry, step })
    else if (entry.op !== 'rows') items.push({ entry, step })
    else {
      const owner = items.find(item => item.entry.op === 'execute' && item.entry.id === entry.id)
      if (!owner) items.push({ entry, statement: statements.get(entry.id), fetched: { ...entry }, step })
      else if (!owner.fetched) owner.fetched = { ...entry }
      else owner.fetched = { asked: entry.asked, rows: [...owner.fetched.rows, ...entry.rows], count: owner.fetched.count + entry.count }
    }
  }
  return items
}

/** Everything the database was asked up to and including a step, oldest first. An entry arrives on
 *  the event after the line that did it, so that line is the step before. */
export function sqlHistory(events: TraceEvent[], step: number, statements = statementsById(events)): SqlItem[] {
  const entries = events.slice(0, step + 1).flatMap((event, i) => (event.sql ?? []).map(entry => ({ entry, step: Math.max(0, i - 1) })))
  return sqlItems(entries, statements)
}

/** The statement cut at its placeholders (`?` or `:name`), each with the value sent for it.
 *  Quoted text and comments are left alone: a `?` there is not a placeholder. */
export function sqlPieces(statement: SqlExecute): { text: string; value?: SqlValue }[] {
  const { sql, params, many } = statement
  if (many !== undefined) return [{ text: sql }]
  const pieces: { text: string; value?: SqlValue }[] = []
  let used = 0
  let text = ''
  for (const [token] of sql.matchAll(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\/|\?\d*|[:@$]\w+|[\s\S]/g)) {
    const named = /^[:@$]\w/.test(token)
    let value: SqlValue | undefined
    if (token[0] === '?' && Array.isArray(params)) value = params[token.length > 1 ? Number(token.slice(1)) - 1 : used++] as SqlValue | undefined
    else if (named && !Array.isArray(params)) value = params[token.slice(1)]
    if (value === undefined) { text += token; continue }
    if (text) pieces.push({ text })
    pieces.push({ text: token, value })
    text = ''
  }
  if (text) pieces.push({ text })
  return pieces
}

/** Removes the indentation a statement has from being written inside a function. */
export function tidySql(sql: string): string {
  const lines = sql.replace(/\r\n/g, '\n').replace(/^\s*\n|\s+$/g, '').split('\n')
  const indent = Math.min(...lines.slice(lines[0].startsWith(' ') ? 0 : 1).filter(line => line.trim()).map(line => line.match(/^ */)![0].length))
  return Number.isFinite(indent) ? lines.map(line => line.slice(0, indent).trim() ? line : line.slice(indent)).join('\n') : lines.join('\n')
}

const rows = (count: number) => `${count} row${count === 1 ? '' : 's'}`

/** What happened, in plain sentences. Text in `backticks` is code. */
export function describeSql(item: SqlItem): string {
  const { entry, statement, fetched } = item
  switch (entry.op) {
    case 'open': return entry.database === ':memory:' ? 'Opened a database that exists only in memory.' : `Opened a connection to the database file \`${entry.database}\`.`
    case 'commit': return entry.pending ? 'Committed: the changes are now saved in the database file.' : 'Committed. Nothing was waiting to be saved.'
    case 'rollback': return entry.pending ? 'Rolled back: the changes since the last commit were undone.' : 'Rolled back. There was nothing to undo.'
    case 'close': return entry.pending ? 'Closed the connection. The changes were never committed, so they are lost.' : 'Closed the connection.'
  }
  if (!statement) return `Fetched ${rows(fetched?.count ?? 0)}.`
  if (statement.error) return `The database refused this statement, and nothing changed. ${statement.error}`
  const unsaved = statement.pending ? ' Not saved in the file until a commit.' : ''
  const received = !fetched ? ''
    : fetched.count > 0 ? `${rows(fetched.count)} came back.`
    : fetched.asked === 'one' ? 'No row matched, so `fetchone()` gave `None`.'
    : 'No rows came back.'
  if (entry.op === 'rows') return `Fetched from a statement that ran earlier. ${received}`
  const changed = statement.rowcount ?? 0
  const table = statement.table ? ` \`${statement.table.name}\`` : ' the table'
  switch (statement.kind) {
    case 'INSERT':
    case 'REPLACE': return `Added ${rows(changed)} to${table}.${statement.many !== undefined ? ` The statement ran ${statement.many} times, once for each set of values.` : ''}${unsaved} ${received}`.trim()
    case 'UPDATE': return `Changed ${rows(changed)} in${table}.${changed === 0 ? ' No row matched the WHERE.' : unsaved} ${received}`.trim()
    case 'DELETE': return `Removed ${rows(changed)} from${table}.${changed === 0 ? ' No row matched the WHERE.' : unsaved} ${received}`.trim()
    case 'SCRIPT': return statement.created?.length ? `Ran a script of statements. New tables: ${statement.created.map(name => `\`${name}\``).join(', ')}.` : 'Ran a script of statements.'
    case 'CREATE': return 'Created something in the database: a table, an index or a view.'
    case 'DROP': return 'Removed a table, an index or a view from the database.'
    case 'PRAGMA': return `Set or read a SQLite option for this connection. ${received}`.trim()
  }
  return statement.columns ? `Asked the database for rows. ${received || 'None have been fetched yet.'}` : `Ran a statement.${unsaved}`
}
