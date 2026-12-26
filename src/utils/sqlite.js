// SQLite in the browser (sql.js), and comparing two queries' rows. The app ships its own copy, so
// nothing is downloaded from elsewhere.
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'

let loading = null

/** The sql.js module, loaded the first time something needs it. `new SQL.Database()` makes a database. */
export function getSqlJs() {
  const isInNode = typeof process !== 'undefined' && (Boolean(process.env?.VITEST) || typeof window === 'undefined')
  loading ??= import('sql.js')
    .then((module) => (module.default ?? module)(isInNode ? {} : { locateFile: () => wasmUrl }))
    .catch((error) => {
      loading = null // So the next call tries again, after a lost connection for example.
      throw error
    })
  return loading
}

const isClose = (a, b) => typeof a === 'number' && typeof b === 'number'
  ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b))
  : a === b

export const isSameRow = (a, b) => a.length === b.length && a.every((value, i) => isClose(value, b[i]))

const sortKey = (row) => JSON.stringify(row.map((value) => typeof value === 'number' ? Number(value.toPrecision(12)) : value))
const sorted = (rows) => [...rows].sort((a, b) => sortKey(a) < sortKey(b) ? -1 : 1)

/** Whether two results hold the same rows: in the same order too, when the question asks for an order. */
export function sameRows(got, want, isOrdered) {
  if (got.length !== want.length) return false
  const [a, b] = isOrdered ? [got, want] : [sorted(got), sorted(want)]
  return a.every((row, i) => isSameRow(row, b[i]))
}

/** Whether a query sorts its result. An ORDER BY inside OVER (...) only orders a window. */
export const isOrdered = (sql) => /\border\s+by\b/i.test(sql.replace(/over\s*\([^)]*\)/gi, ''))
