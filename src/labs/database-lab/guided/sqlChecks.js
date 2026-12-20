// Helpers the guided sprints' SQL checks are written with. A check judges what the learner's SQL
// did to the real database (its tables, its rows, what it refuses), never the text they typed,
// so any correct way of writing it passes.
import { cloneDatabase, introspectSchema, runSqlScript } from '../../db-shared/dbEngine.js'

export function table(db, name) {
  return introspectSchema(db).tables.find(t => t.name.toLowerCase() === name.toLowerCase()) || null
}

export function column(db, tableName, colName) {
  return table(db, tableName)?.columns.find(c => c.name.toLowerCase() === colName.toLowerCase()) || null
}

export function objectExists(db, type, name) {
  const res = runSqlScript(db, `SELECT 1 FROM sqlite_master WHERE type = '${type}' AND lower(name) = lower('${name}');`)
  return Boolean(res.ok && res.results[0]?.values.length)
}

export function rows(db, sql) {
  const res = runSqlScript(db, sql)
  if (!res.ok) return null
  const last = [...res.results].reverse().find(r => r.columns.length)
  return last ? last.values : []
}

// Would this statement be accepted? Tried on a copy, so the learner's database is untouched.
export async function accepts(db, sql) {
  const copy = await cloneDatabase(db)
  try {
    return runSqlScript(copy, sql).ok
  } finally {
    copy.close()
  }
}

const norm = v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)
const key = row => JSON.stringify(row.map(norm))

// Do two row lists hold the same rows? Ignores order unless `ordered`; numbers compare to the cent.
export function sameRows(a, b, { ordered = false } = {}) {
  if (!a || !b || a.length !== b.length) return false
  const ka = a.map(key)
  const kb = b.map(key)
  if (!ordered) {
    ka.sort()
    kb.sort()
  }
  return ka.every((k, i) => k === kb[i])
}

// The last result set the learner's own SQL produced.
export function lastResult(runResult) {
  return [...(runResult?.results || [])].reverse().find(r => r.columns.length) || null
}
