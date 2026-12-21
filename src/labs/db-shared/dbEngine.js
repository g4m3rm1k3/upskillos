import { getSqlJs } from '../../utils/sqlite.js'

export { getSqlJs }

/**
 * Split a SQL script into executable statements, respecting single/double quotes,
 * `--` line comments, and block comments.
 */
export function splitSqlStatements(sql) {
  const stmts = []
  let buf = ''
  let inSingle = false
  let inDouble = false
  let inLineComment = false
  let inBlockComment = false

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i]
    const next = sql[i + 1]

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false
        buf += '\n'
      }
      continue
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false
        i++
      }
      continue
    }

    if (!inSingle && !inDouble) {
      if (ch === '-' && next === '-') {
        inLineComment = true
        i++
        continue
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true
        i++
        continue
      }
    }

    if (!inDouble && ch === "'") {
      if (inSingle && next === "'") {
        buf += "''"
        i++
        continue
      }
      inSingle = !inSingle
      buf += ch
      continue
    }

    if (!inSingle && ch === '"') {
      if (inDouble && next === '"') {
        buf += '""'
        i++
        continue
      }
      inDouble = !inDouble
      buf += ch
      continue
    }

    if (!inSingle && !inDouble && ch === ';') {
      const trimmed = buf.trim()
      if (trimmed) stmts.push(trimmed)
      buf = ''
      continue
    }

    buf += ch
  }

  const tail = buf.trim()
  if (tail) stmts.push(tail)
  return stmts
}

/**
 * Translate raw SQLite errors into learner-friendly explanations.
 */
export function explainSqlError(rawMessage) {
  const msg = String(rawMessage || 'Unknown SQL error')
  if (/FOREIGN KEY constraint failed/i.test(msg)) {
    return {
      raw: msg,
      title: 'Referential Integrity Blocked This Action',
      hint: 'A FOREIGN KEY rule stopped an invalid link — either you tried to reference a parent ID that does not exist, or you tried to delete a parent record that child rows still point to.',
    }
  }
  if (/UNIQUE constraint failed:\s*(.+)/i.test(msg)) {
    const col = msg.match(/UNIQUE constraint failed:\s*(.+)/i)?.[1]
    return {
      raw: msg,
      title: `Duplicate Value Rejected (${col})`,
      hint: `A UNIQUE or PRIMARY KEY rule on ${col} prevented inserting a duplicate value. Each row needs its own distinct value here.`,
    }
  }
  if (/NOT NULL constraint failed:\s*(.+)/i.test(msg)) {
    const col = msg.match(/NOT NULL constraint failed:\s*(.+)/i)?.[1]
    return {
      raw: msg,
      title: `Missing Required Value (${col})`,
      hint: `Column ${col} is marked NOT NULL, so every inserted row must provide a non-empty value for it.`,
    }
  }
  if (/CHECK constraint failed/i.test(msg)) {
    return {
      raw: msg,
      title: 'Business Rule CHECK Failed',
      hint: 'A CHECK constraint rejected this value because it violates the table’s allowed range or allowed list of values.',
    }
  }
  if (/no such table:\s*(\S+)/i.test(msg)) {
    const tbl = msg.match(/no such table:\s*(\S+)/i)?.[1]
    return {
      raw: msg,
      title: `Table "${tbl}" Doesn't Exist Yet`,
      hint: `Check the spelling of "${tbl}" or run CREATE TABLE ${tbl} (...) before querying or inserting into it.`,
    }
  }
  if (/no such column:\s*(\S+)/i.test(msg)) {
    const col = msg.match(/no such column:\s*(\S+)/i)?.[1]
    return {
      raw: msg,
      title: `Column "${col}" Not Found`,
      hint: `Check the Schema / ERD panel to verify the exact column name (and remember: text values use 'single quotes', not double quotes).`,
    }
  }
  if (/table\s+\S+\s+already exists/i.test(msg)) {
    return {
      raw: msg,
      title: 'Table Already Exists',
      hint: 'That table is already in your live database. Use CREATE TABLE IF NOT EXISTS ..., or click Reset DB to rebuild from scratch.',
    }
  }
  if (/near\s+"([^"]+)":\s*syntax error/i.test(msg)) {
    const tok = msg.match(/near\s+"([^"]+)":\s*syntax error/i)?.[1]
    return {
      raw: msg,
      title: `SQL Syntax Error Near "${tok}"`,
      hint: 'Check for a missing comma between columns, an unclosed parenthesis, or a misspelled keyword right before that token.',
    }
  }
  return {
    raw: msg,
    title: 'SQL Execution Error',
    hint: 'Review the statement above and inspect your current tables in the ERD / Data tab.',
  }
}

/**
 * Create a fresh SQLite database with optional seed SQL. Foreign keys are checked unless
 * { foreignKeys: false }; runSqlScript keeps to that choice on every run.
 */
export async function createDatabase(seedSql = '', { foreignKeys = true } = {}) {
  const SQL = await getSqlJs()
  const db = new SQL.Database()
  db.foreignKeysOff = !foreignKeys
  db.run(fkPragma(db))
  if (seedSql && seedSql.trim()) {
    const res = runSqlScript(db, seedSql)
    if (res.error) {
      db.close()
      throw new Error(`Seed SQL failed: ${res.error.raw}`)
    }
  }
  return db
}

/**
 * Open a SQLite database file's bytes (a .sqlite, .db, or any SQLite file under another
 * extension) as an in-memory copy: the file on disk is never changed. Throws if the bytes
 * aren't a SQLite database.
 */
export async function openDatabaseFile(bytes) {
  const SQL = await getSqlJs()
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (new TextDecoder().decode(data.slice(0, 15)) !== 'SQLite format 3') throw new Error('That file isn’t a SQLite database.')
  const db = new SQL.Database(data)
  db.exec('SELECT name FROM sqlite_master LIMIT 1;')
  return db
}

/**
 * Safely clone an in-memory SQLite database so business consequence tests
 * can attempt invalid inserts/deletes without mutating the learner's workspace.
 */
export async function cloneDatabase(db) {
  const SQL = await getSqlJs()
  const bytes = db.export()
  const copy = new SQL.Database(bytes)
  copy.foreignKeysOff = !!db.foreignKeysOff
  copy.run(fkPragma(copy))
  return copy
}

/**
 * Execute one or more SQL statements against an open sql.js Database.
 * Returns { ok, results, statementsRun, changes, error }.
 */
const fkPragma = db => `PRAGMA foreign_keys = ${db.foreignKeysOff ? 'OFF' : 'ON'};`

export function runSqlScript(db, sql) {
  db.run(fkPragma(db))
  const stmts = splitSqlStatements(sql)
  const results = []
  let totalChanges = 0

  for (const stmt of stmts) {
    try {
      const execRes = db.exec(stmt)
      const modified = typeof db.getRowsModified === 'function' ? db.getRowsModified() : 0
      totalChanges += modified
      if (execRes.length > 0) {
        for (const r of execRes) {
          results.push({
            sql: stmt,
            columns: r.columns,
            values: r.values,
            rowCount: r.values.length,
          })
        }
      } else {
        results.push({
          sql: stmt,
          columns: [],
          values: [],
          rowCount: modified,
          isCommand: true,
        })
      }
    } catch (err) {
      return {
        ok: false,
        results,
        statementsRun: results.length,
        changes: totalChanges,
        failedSql: stmt,
        error: explainSqlError(err?.message || String(err)),
      }
    }
  }

  return {
    ok: true,
    results,
    statementsRun: stmts.length,
    changes: totalChanges,
    error: null,
  }
}

/**
 * Run one statement with bound parameters (`?` placeholders): the values are sent to SQLite
 * separately from the SQL text, so they can never change what the statement does.
 * Returns the same shape as runSqlScript.
 */
export function runQuery(db, sql, params = []) {
  try {
    const execRes = db.exec(sql, params)
    const results = execRes.map(r => ({ sql, columns: r.columns, values: r.values, rowCount: r.values.length }))
    return { ok: true, results, statementsRun: 1, changes: 0, error: null }
  } catch (err) {
    return { ok: false, results: [], statementsRun: 0, changes: 0, failedSql: sql, error: explainSqlError(err?.message || String(err)) }
  }
}

/**
 * Introspect all user tables, columns, primary keys, unique indexes,
 * foreign keys, row counts, and sample rows for the Live ERD and Data Inspector.
 */
export function introspectSchema(db) {
  const tables = []
  const relationships = []

  const masterRes = db.exec(
    "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid;",
  )
  if (!masterRes.length) {
    return { tables, relationships }
  }

  for (const [tableName, createSql] of masterRes[0].values) {
    const safeName = `"${String(tableName).replace(/"/g, '""')}"`

    // Columns
    const colRes = db.exec(`PRAGMA table_info(${safeName});`)
    const columns = (colRes[0]?.values || []).map((row) => ({
      cid: row[0],
      name: row[1],
      type: row[2] || 'TEXT',
      notNull: Boolean(row[3]),
      defaultValue: row[4],
      pk: Number(row[5]) || 0,
      unique: false,
      fk: null,
    }))

    // Unique indexes (including inline UNIQUE constraints)
    const uniqueCols = new Set()
    const idxList = db.exec(`PRAGMA index_list(${safeName});`)
    for (const idxRow of idxList[0]?.values || []) {
      const idxName = idxRow[1]
      const isUnique = Boolean(idxRow[2])
      if (!isUnique) continue
      const safeIdx = `"${String(idxName).replace(/"/g, '""')}"`
      const idxInfo = db.exec(`PRAGMA index_info(${safeIdx});`)
      if ((idxInfo[0]?.values || []).length === 1) {
        uniqueCols.add(idxInfo[0].values[0][2])
      }
    }

    // Foreign keys
    const fkRes = db.exec(`PRAGMA foreign_key_list(${safeName});`)
    for (const fkRow of fkRes[0]?.values || []) {
      const toTable = fkRow[2]
      const fromCol = fkRow[3]
      const toCol = fkRow[4] || 'id'
      const onUpdate = fkRow[5] || 'NO ACTION'
      const onDelete = fkRow[6] || 'NO ACTION'

      const colObj = columns.find((c) => c.name === fromCol)
      if (colObj) {
        colObj.fk = { table: toTable, column: toCol, onDelete, onUpdate }
      }
      relationships.push({
        id: `${tableName}.${fromCol}->${toTable}.${toCol}`,
        fromTable: tableName,
        fromColumn: fromCol,
        toTable,
        toColumn: toCol,
        onDelete,
        onUpdate,
      })
    }

    for (const col of columns) {
      if (uniqueCols.has(col.name) || col.pk > 0) {
        col.unique = true
      }
    }

    // Row count & preview rows
    let rowCount = 0
    let previewRows = []
    let previewCols = columns.map((c) => c.name)
    try {
      const cntRes = db.exec(`SELECT COUNT(*) FROM ${safeName};`)
      rowCount = Number(cntRes[0]?.values?.[0]?.[0] ?? 0)
      const dataRes = db.exec(`SELECT * FROM ${safeName} LIMIT 40;`)
      if (dataRes[0]) {
        previewCols = dataRes[0].columns
        previewRows = dataRes[0].values
      }
    } catch {
      // ignore preview failure
    }

    tables.push({
      name: tableName,
      createSql: createSql || '',
      columns,
      rowCount,
      previewCols,
      previewRows,
    })
  }

  return { tables, relationships }
}
