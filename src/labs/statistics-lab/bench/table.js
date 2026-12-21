// The Data Bench's table: { name, columns: [names], rows: [[cell]] }, a cell being a number, a
// string, or null when empty. A column is numeric when every filled cell is a number, as pandas
// decides a dtype. CSV reading and writing is the Spreadsheet Lab's (quotes, commas, tabs, semicolons).
import { parseCSV, toCSV } from '../../spreadsheet-lab/engine/csv.js'

export const FILE = 'data.csv'

export const cellOf = text => {
  const t = String(text ?? '').trim()
  if (t === '' || /^(nan|na|n\/a|null)$/i.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) && /^[-+]?(\d|\.\d)/.test(t) ? n : t
}

/** A table from CSV text, or an error message. The first row is the column names. */
export function fromCsv(text, name = 'my data') {
  const rows = parseCSV(String(text).replace(/^\uFEFF/, '')).filter(r => r.length > 1 || r[0].trim() !== '')
  if (rows.length < 2) return { error: 'A table needs a header row of column names and at least one row of data.' }
  const width = Math.max(...rows.map(r => r.length))
  const seen = new Map()
  const columns = Array.from({ length: width }, (_, i) => {
    let base = (rows[0][i] ?? '').trim() || `column_${i + 1}`
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count ? `${base}.${count}` : base
  })
  return { table: { name, columns, rows: rows.slice(1).map(r => columns.map((_, i) => cellOf(r[i]))) } }
}

export const toCsvText = table => toCSV([table.columns, ...table.rows.map(r => r.map(c => (c === null ? '' : c)))]).replace(/\r\n/g, '\n')
/** Tab-separated: pastes into any spreadsheet as cells. */
export const toTsv = table => toCSV([table.columns, ...table.rows.map(r => r.map(c => (c === null ? '' : c)))], '\t').replace(/\r\n/g, '\n')

export const isNumeric = (table, col) => {
  const i = table.columns.indexOf(col)
  let any = false
  for (const r of table.rows) { const c = r[i]; if (c === null) continue; if (typeof c !== 'number') return false; any = true }
  return any
}
export const numericColumns = table => table.columns.filter(c => isNumeric(table, c))
/** Columns that work as groups (2 to 12 values), text columns first: the default for "split by". */
export const groupColumns = table => {
  const ok = table.columns.filter(c => { const n = levels(table, c).length; return n >= 2 && n <= 12 })
  return [...ok.filter(c => !isNumeric(table, c)), ...ok.filter(c => isNumeric(table, c))]
}
export const categoryColumns = table => table.columns.filter(c => !isNumeric(table, c) || levels(table, c).length <= 12)

/** The filled numbers of a column, like df[col].dropna(). */
export function numbers(table, col) {
  const i = table.columns.indexOf(col)
  if (i < 0) return []
  return table.rows.map(r => r[i]).filter(c => typeof c === 'number')
}
/** The filled values of a column as text. */
export function values(table, col) {
  const i = table.columns.indexOf(col)
  if (i < 0) return []
  return table.rows.map(r => r[i]).filter(c => c !== null).map(String)
}
/** Its distinct values, sorted as pandas sorts them (numbers by value, text alphabetically). */
export function levels(table, col) {
  const i = table.columns.indexOf(col)
  if (i < 0) return []
  const set = [...new Set(table.rows.map(r => r[i]).filter(c => c !== null))]
  return set.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)).map(String)
}
/** A numeric column split by a category column: [{ name, values }], rows missing either left out. */
export function groups(table, numCol, catCol) {
  const ni = table.columns.indexOf(numCol), ci = table.columns.indexOf(catCol)
  return levels(table, catCol).map(name => ({
    name, values: table.rows.filter(r => r[ci] !== null && String(r[ci]) === name && typeof r[ni] === 'number').map(r => r[ni]),
  }))
}
/** Rows where every listed column is a number: what statsmodels keeps after dropping missing values. */
export function completeRows(table, cols) {
  const idx = cols.map(c => table.columns.indexOf(c))
  return table.rows.filter(r => idx.every(i => typeof r[i] === 'number')).map(r => idx.map(i => r[i]))
}
/** Counts of each pair of categories: the crosstab. */
export function crosstab(table, rowCol, colCol) {
  const rl = levels(table, rowCol), cl = levels(table, colCol)
  const ri = table.columns.indexOf(rowCol), ci = table.columns.indexOf(colCol)
  const counts = rl.map(() => cl.map(() => 0))
  for (const r of table.rows) {
    if (r[ri] === null || r[ci] === null) continue
    counts[rl.indexOf(String(r[ri]))][cl.indexOf(String(r[ci]))]++
  }
  return { rowLevels: rl, colLevels: cl, counts }
}

/** A short fingerprint of a table, so a result can say the data changed since it was made. */
export function fingerprint(table) {
  let h = 2166136261
  const s = toCsvText(table)
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36)
}

/** A Python identifier-safe way to name a column: df['name'] always works. */
export const col = name => `df[${JSON.stringify(name)}]`
