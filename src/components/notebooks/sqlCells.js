// What a SQL notebook's cells do to a database, without React. useSqlNotebook.js keeps the state.
import { isOrdered, isSameRow, sameRows } from '../../utils/sqlite.js'

const withoutComments = (sql) => sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ').trim()
const CHANGES_ROWS = /^(insert|update|delete|replace)\b/i

/**
 * Runs every statement and returns { results, error }. Each result is a table, { columns, rows },
 * or the number of rows a statement changed, { changed }. Statements before an error keep theirs.
 */
export function runSql(db, sql) {
  const results = []
  try {
    for (const statement of db.iterateStatements(sql)) {
      const columns = statement.getColumnNames()
      const rows = []
      while (statement.step()) rows.push(statement.get())
      if (columns.length) results.push({ columns, rows })
      else if (CHANGES_ROWS.test(withoutComments(statement.getSQL()))) results.push({ changed: db.getRowsModified() })
    }
    return { results, error: null }
  } catch (error) {
    return { results, error: error.message }
  }
}

/** A new database that the notebook's setup cells have been run on. */
export function openDatabase(SQL, cells) {
  const db = new SQL.Database()
  for (const { sql, label } of cells.filter((cell) => cell.setup)) {
    const { error } = runSql(db, sql)
    if (error) throw new Error(`The setup cell "${label}" failed: ${error}`)
  }
  return db
}

/** Whether a BEGIN is waiting for its COMMIT or ROLLBACK. SQLite allows no BEGIN inside another. */
export function hasOpenTransaction(db) {
  try {
    db.run('BEGIN')
    db.run('ROLLBACK')
    return false
  } catch {
    return true
  }
}

/** Every table and view, as [{ name, isView, columns: [{ name, type, isKey }] }]. */
export function readSchema(db) {
  const [list] = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name")
  return (list?.values ?? []).map(([name, type]) => {
    const [info] = db.exec(`SELECT name, type, pk FROM pragma_table_info('${name.replaceAll("'", "''")}')`)
    return {
      name,
      isView: type === 'view',
      columns: (info?.values ?? []).map(([column, columnType, key]) => ({ name: column, type: columnType, isKey: key > 0 })),
    }
  })
}

const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`
const show = (row) => row.map((value) => value === null ? 'NULL' : value).join(', ')

const lastTable = (results) => results.findLast((result) => result.columns)

/** Says how a result differs from the answer, or returns null when it doesn't. */
function findDifference(got, want, inOrder) {
  if (got.columns.length !== want.columns.length) {
    return `The answer has ${count(want.columns.length, 'column')}; yours has ${got.columns.length}.`
  }
  if (got.rows.length !== want.rows.length) {
    return `The answer has ${count(want.rows.length, 'row')}; yours has ${got.rows.length}.`
  }
  if (sameRows(got.rows, want.rows, inOrder)) return null
  if (inOrder && sameRows(got.rows, want.rows, false)) return 'Those are the right rows, in the wrong order.'
  const wrong = got.rows.find((row) => !want.rows.some((answer) => isSameRow(row, answer)))
  return wrong
    ? `This row of yours is not in the answer: ${show(wrong)}. Check each column, and the order of the columns.`
    : 'Some rows are repeated, and others are missing.'
}

/**
 * Judges a challenge on two new databases, one for the learner's SQL and one for the cell's
 * `solution`, so what other cells changed makes no difference. Their last tables are compared or,
 * for a challenge that changes the database, what the cell's `verify` query finds afterwards.
 * Returns { pass, message }.
 */
export function checkChallenge(SQL, cells, { solution, verify }, sql) {
  const fail = (message) => ({ pass: false, message })
  if (!withoutComments(sql)) return fail('Write your SQL first.')
  const mine = openDatabase(SQL, cells)
  const theirs = openDatabase(SQL, cells)
  try {
    const run = runSql(mine, sql)
    if (run.error) return fail(`SQLite stopped with an error: ${run.error}`)
    const answer = runSql(theirs, solution)
    if (verify) {
      const [got, want] = [mine, theirs].map((db) => runSql(db, verify))
      if (got.error) return fail(`The check could not read your result: ${got.error}`)
      const difference = findDifference(lastTable(got.results), lastTable(want.results), isOrdered(verify))
      return difference ? fail(`After your SQL ran, the check looked at the database. ${difference}`) : { pass: true, message: null }
    }
    const got = lastTable(run.results)
    if (!got) return fail('Your SQL ran, but it shows no table. Finish with a SELECT.')
    const difference = findDifference(got, lastTable(answer.results), isOrdered(solution))
    return difference ? fail(difference) : { pass: true, message: null }
  } finally {
    mine.close()
    theirs.close()
  }
}
