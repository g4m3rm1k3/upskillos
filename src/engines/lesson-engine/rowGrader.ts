// Grades a SQL challenge by what the query returns, not by how it is written.
//
// The challenge has a ```test rows fence whose body is setup SQL (CREATE TABLE, INSERT), and a
// hidden ```solution fence holding one correct query. Datasets in the setup are separated by a
// line of `---`; a second dataset catches a query that only works for the rows the learner can see.
// For each dataset, both queries run on a fresh database and their results are compared: same
// columns, same number of rows, same rows (in the same order when the solution has an ORDER BY).
//
// Statements that change data or build tables (INSERT, UPDATE, CREATE TABLE) return nothing to
// compare, so the setup can hold `then: <sql>` lines. They run, in order, after the learner's
// statements and after the solution's, and their results are compared instead. A `then:` that
// fails (an INSERT a constraint rejects) is compared too: both must fail, or both succeed.
// Foreign keys are enforced.
import { getSqlJs, isOrdered, isSameRow, sameRows } from '../../utils/sqlite.js'
import type { TestResult } from './types'

type Cell = string | number | null | Uint8Array
interface Result { columns: string[]; rows: Cell[][] }

export function splitDatasets(setup: string): string[] {
  return withoutChecks(setup).split(/^\s*---\s*$/m).map(s => s.trim()).filter(Boolean)
}

const THEN = /^\s*then:\s*(.+?)\s*$/gm

/** The `then: <sql>` check lines, in order; they apply to every dataset. */
export function thenChecks(setup: string): string[] {
  return [...setup.matchAll(THEN)].map(m => m[1])
}
const withoutChecks = (setup: string) => setup.replace(THEN, '')

const show = (v: Cell) => v === null ? 'NULL' : typeof v === 'string' ? `'${v}'` : String(v)
const showRow = (row: Cell[]) => `(${row.map(show).join(', ')})`

/** Plain-sentence differences between the learner's result and the solution's. Empty when they match. */
export function compareResults(got: Result, want: Result, ordered: boolean): string[] {
  const problems: string[] = []
  const gc = got.columns.map(c => c.toLowerCase())
  const wc = want.columns.map(c => c.toLowerCase())
  if (gc.length !== wc.length) {
    problems.push(`returns ${gc.length} column${gc.length === 1 ? '' : 's'} (${got.columns.join(', ')}); the answer has ${wc.length} (${want.columns.join(', ')})`)
    return problems
  }
  const renamed = wc.filter((c, i) => c !== gc[i])
  if (renamed.length) problems.push(`columns are ${got.columns.join(', ')}; the answer has ${want.columns.join(', ')}`)

  if (got.rows.length !== want.rows.length) {
    problems.push(`returns ${got.rows.length} row${got.rows.length === 1 ? '' : 's'}; the answer has ${want.rows.length}`)
  }
  if (sameRows(got.rows, want.rows, ordered)) return problems
  if (ordered && sameRows(got.rows, want.rows, false)) {
    problems.push('has the right rows in the wrong order')
    return problems
  }
  const unused = [...got.rows]
  const missing: Cell[][] = []
  for (const row of want.rows) {
    const at = unused.findIndex(r => isSameRow(r, row))
    if (at >= 0) unused.splice(at, 1)
    else missing.push(row)
  }
  if (missing.length) problems.push(`is missing ${missing.length === 1 ? 'the row' : `${missing.length} rows, first`} ${showRow(missing[0])}`)
  if (unused.length) problems.push(`has ${unused.length === 1 ? 'an extra row' : `${unused.length} extra rows, first`} ${showRow(unused[0])}`)
  return problems
}

interface SqlStmt { getColumnNames(): string[]; step(): boolean; get(): Cell[]; free(): void }
interface SqlDb { exec(sql: string): unknown; iterateStatements(sql: string): Iterable<SqlStmt>; close(): void }

// The last statement that returns columns. Statement by statement, because db.exec() gives no
// column names for a query that returns no rows.
function runOn(db: SqlDb, query: string): Result {
  let last: Result = { columns: [], rows: [] }
  for (const stmt of db.iterateStatements(query)) {
    const rows: Cell[][] = []
    while (stmt.step()) rows.push(stmt.get())
    const columns = stmt.getColumnNames()
    if (columns.length) last = { columns, rows }
  }
  return last
}

type Outcome = Result | { error: string }
const isError = (o: Outcome): o is { error: string } => 'error' in o
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))
const shortSql = (sql: string) => { const t = sql.replace(/\s+/g, ' ').trim(); return t.length > 70 ? t.slice(0, 67) + '…' : t }

// Each check after the statements; an error is an outcome, not a stop.
function runChecks(db: SqlDb, checks: string[]): Outcome[] {
  return checks.map(c => { try { return runOn(db, c) } catch (e) { return { error: errorText(e) } } })
}

function compareCheck(check: string, got: Outcome, want: Outcome): string | null {
  if (isError(want) && isError(got)) return null
  if (isError(want)) return `\`${shortSql(check)}\` works on your tables; on the answer's it fails (${want.error})`
  if (isError(got)) return `\`${shortSql(check)}\` fails on your tables (${got.error}); on the answer's it works`
  const problems = compareResults(got, want, isOrdered(check))
  return problems.length ? `\`${shortSql(check)}\` ${problems.join('; it ')}` : null
}

export async function runRowTests(query: string, setup: string, solution: string): Promise<TestResult[]> {
  if (!solution.trim()) return [{ label: 'The lesson has no answer query to compare with', passed: false, detail: 'Missing ```solution fence' }]
  if (!query.trim() || /^(\s*--[^\n]*\n?)*\s*$/.test(query)) return [{ label: 'Write a query first', passed: false }]
  const SQL = await getSqlJs()
  const datasets = splitDatasets(setup)
  if (!datasets.length) datasets.push('')
  const checks = thenChecks(setup)
  const ordered = isOrdered(solution)
  const results: TestResult[] = []
  for (let i = 0; i < datasets.length; i++) {
    const name = i === 0 ? 'the lesson data' : datasets.length === 2 ? 'a second table you can\'t see' : `hidden table ${i}`
    const make = (): SqlDb => {
      const db = new SQL.Database() as unknown as SqlDb
      db.exec('PRAGMA foreign_keys = ON')
      if (datasets[i]) db.exec(datasets[i])
      return db
    }
    if (checks.length) {
      const wdb = make()
      let want: Outcome[]
      try { runOn(wdb, solution); want = runChecks(wdb, checks) } finally { wdb.close() }
      const gdb = make()
      let got: Outcome[]
      try { runOn(gdb, query) }
      catch (e) {
        gdb.close()
        results.push({ label: `Runs on ${name}`, passed: false, detail: `SQLite: ${errorText(e)}` })
        return results
      }
      try { got = runChecks(gdb, checks) } finally { gdb.close() }
      const problems = checks.map((c, k) => compareCheck(c, got[k], want[k])).filter((p): p is string => p !== null)
      const where = datasets.length > 1 ? ` on ${name}` : ''
      results.push(problems.length
        ? { label: `Same tables as the answer's afterwards${where}`, passed: false, detail: problems.join('\n') }
        : { label: `Same tables as the answer's afterwards${where} (${checks.length} check${checks.length === 1 ? '' : 's'})`, passed: true })
      continue
    }
    let want: Result
    const wdb = make()
    try { want = runOn(wdb, solution) } finally { wdb.close() }
    const gdb = make()
    let got: Result
    try { got = runOn(gdb, query) }
    catch (e) {
      results.push({ label: `Runs on ${name}`, passed: false, detail: `SQLite: ${e instanceof Error ? e.message : String(e)}` })
      return results
    } finally { gdb.close() }
    const problems = compareResults(got, want, ordered)
    if (problems.length && ordered && !isOrdered(query)) problems.push('has no ORDER BY, so its rows come back in whatever order the database keeps them')
    results.push(problems.length
      ? { label: `Same result as the answer on ${name}`, passed: false, detail: `Your query ${problems.join('; it ')}.` }
      : { label: `Same result as the answer on ${name} (${want.rows.length} row${want.rows.length === 1 ? '' : 's'}${ordered ? ', in order' : ''})`, passed: true })
  }
  return results
}
