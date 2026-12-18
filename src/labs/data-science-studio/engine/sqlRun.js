// "Query it in SQL": the shop's six tables in real SQLite (sql.js: SQLite compiled to WebAssembly),
// the same tables the spreadsheet lessons have on their sheets, typed by database.js's columnType,
// blanks as NULL. The page loads sql.js the first time a query runs; tests pass their own.
import { HEADER, makeOrders, CATALOGUE_HEADER, makeCatalogue, RETURNS_HEADER, makeReturns, DAYS_HEADER, makeDays, DELIVERIES_HEADER, makeDeliveries, TRIAL_HEADER, makeTrial } from './data.js'
import { columnType, sqlValue, createSql } from './database.js'
import { getSqlJs } from '../../../utils/sqlite.js'

export const SHOP_TABLES = () => {
  const orders = makeOrders(), days = makeDays()
  return {
    orders: [HEADER, ...orders], catalogue: [CATALOGUE_HEADER, ...makeCatalogue()], returns: [RETURNS_HEADER, ...makeReturns(orders)],
    days: [DAYS_HEADER, ...days], deliveries: [DELIVERIES_HEADER, ...makeDeliveries(orders)], trial: [TRIAL_HEADER, ...makeTrial(days)],
  }
}
// The tables as rows of typed values, keyed by column name: what the by-hand engine works on.
export function typedRows(table) {
  const [header, ...rows] = table, kinds = header.map((_, j) => columnType(rows.map(row => row[j])))
  return rows.map(row => Object.fromEntries(header.map((h, j) => [h, sqlValue(row[j], kinds[j])])))
}

export function loadShop(SQL, tables = SHOP_TABLES()) {
  const db = new SQL.Database()
  for (const [name, [header, ...rows]] of Object.entries(tables)) {
    db.run(createSql(name, header, rows))
    const kinds = header.map((_, j) => columnType(rows.map(row => row[j])))
    const insert = db.prepare(`INSERT INTO ${name} VALUES (${header.map(() => '?').join(', ')})`)
    for (const row of rows) insert.run(row.map((v, j) => sqlValue(v, kinds[j])))
    insert.free()
  }
  return db
}

// A query's result: { columns, rows }, or { error } in words. Only the last statement's rows are kept.
export function runQuery(db, text) {
  if (!text.trim()) return { error: 'Type a query, starting with SELECT.' }
  try {
    const results = db.exec(text)
    const last = results[results.length - 1]
    return last ? { columns: last.columns, rows: last.values } : { columns: [], rows: [] }
  } catch (e) { return { error: e.message } }
}

export const missingWords = (sql, must = []) => must.filter(word => !new RegExp(`\\b${word.replace(/\s+/g, '\\s+')}\\b`, 'i').test(sql))

// A fresh copy of the shop for every run: a query may CREATE an index, UPDATE a table or DROP one,
// and the next query still starts from the real tables. Building it takes a few milliseconds.
export const freshShop = () => getSqlJs().then(SQL => loadShop(SQL))
