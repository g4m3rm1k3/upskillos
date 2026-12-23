// The workspace: one data table (the Data Bench's { name, columns, rows } shape, so every Bench
// tool runs on it), the row states every view shares, and the analysis windows open on it.
//
// ws = { table, source, selected: [row], excluded: [row], windows: [{ id, type, opts }] }
// A row is its index in table.rows. Selected rows are highlighted in every view; excluded rows are
// left out of every analysis (and drawn faintly in the table). Functions return a new workspace.
import { isNumeric, levels } from '../statistics-lab/bench/table.js'

let seq = 0
const newId = () => `w${Date.now().toString(36)}${(seq++).toString(36)}`

export function workspace(table, source = '') {
  return { table, source, selected: [], excluded: [], windows: [] }
}

export const columnKind = (table, col) => (isNumeric(table, col) ? 'continuous' : 'nominal')
/** Rows still in the analysis. */
export const liveRows = ws => { const ex = new Set(ws.excluded); return ws.table.rows.map((_, i) => i).filter(i => !ex.has(i)) }
/** The table without its excluded rows, for the Data Bench's tools. */
export const liveTable = ws => { const ex = new Set(ws.excluded); return { ...ws.table, rows: ws.table.rows.filter((_, i) => !ex.has(i)) } }

// ── Row states ──────────────────────────────────────────────────────────────────────────────────
/** mode: 'replace' (a plain click), 'add' (Shift), 'toggle' (Ctrl or ⌘). */
export function select(ws, rows, mode = 'replace') {
  const now = new Set(mode === 'replace' ? [] : ws.selected)
  for (const r of rows) {
    if (mode === 'toggle' && now.has(r)) now.delete(r)
    else now.add(r)
  }
  return { ...ws, selected: [...now].sort((a, b) => a - b) }
}
export const clearSelection = ws => ({ ...ws, selected: [] })
export function invertSelection(ws) {
  const sel = new Set(ws.selected)
  return { ...ws, selected: ws.table.rows.map((_, i) => i).filter(i => !sel.has(i)) }
}
/** Every row whose value in `col` equals that of row `row` (JMP's Select Matching Cells). */
export function selectMatching(ws, col, row, mode = 'replace') {
  const c = ws.table.columns.indexOf(col)
  const v = ws.table.rows[row]?.[c]
  return select(ws, ws.table.rows.map((r, i) => (r[c] === v ? i : -1)).filter(i => i >= 0), mode)
}
export function excludeSelected(ws) {
  return { ...ws, excluded: [...new Set([...ws.excluded, ...ws.selected])].sort((a, b) => a - b) }
}
export const includeAll = ws => ({ ...ws, excluded: [] })
export function includeSelected(ws) {
  const sel = new Set(ws.selected)
  return { ...ws, excluded: ws.excluded.filter(r => !sel.has(r)) }
}

// ── The table ──────────────────────────────────────────────────────────────────────────────────
/** A new table: row states no longer point at the same rows, so they are cleared. */
export const replaceTable = (ws, table, source = ws.source) => ({ ...ws, table, source, selected: [], excluded: [] })
/** Change one cell; row states stay (the rows are the same rows). */
export function setCell(ws, row, col, value) {
  const c = typeof col === 'number' ? col : ws.table.columns.indexOf(col)
  return { ...ws, table: { ...ws.table, rows: ws.table.rows.map((r, i) => (i === row ? r.map((x, j) => (j === c ? value : x)) : r)) } }
}
export function addColumn(ws, name, values = null) {
  let n = name
  for (let k = 2; ws.table.columns.includes(n); k++) n = `${name} ${k}`
  return { ...ws, table: { ...ws.table, columns: [...ws.table.columns, n], rows: ws.table.rows.map((r, i) => [...r, values ? values[i] ?? null : null]) } }
}

// ── Windows ─────────────────────────────────────────────────────────────────────────────────────
export function openWindow(ws, type, opts = {}) {
  const w = { id: newId(), type, opts }
  return { ws: { ...ws, windows: [w, ...ws.windows] }, w }
}
export const updateWindow = (ws, id, opts) => ({ ...ws, windows: ws.windows.map(w => (w.id === id ? { ...w, opts: { ...w.opts, ...opts } } : w)) })
export const closeWindow = (ws, id) => ({ ...ws, windows: ws.windows.filter(w => w.id !== id) })

/** A column of distinct whole numbers in order (a serial or row id) is a label, not a measurement. */
export function idLike(table, col) {
  const i = table.columns.indexOf(col)
  const v = table.rows.map(r => r[i])
  return v.length > 2 && v.every((x, k) => Number.isInteger(x) && (k === 0 || x > v[k - 1]))
}
const fractional = (table, col) => { const i = table.columns.indexOf(col); return table.rows.some(r => typeof r[i] === 'number' && !Number.isInteger(r[i])) }

/** The numeric columns most likely to be measurements, best first: those with fractional values,
 *  then other whole-number columns (counts, or codes such as a cavity number), ids last. */
export function measureColumns(table) {
  const all = table.columns.filter(c => isNumeric(table, c))
  return [...all.filter(c => fractional(table, c)), ...all.filter(c => !fractional(table, c) && !idLike(table, c)), ...all.filter(c => !fractional(table, c) && idLike(table, c))]
}

/** A Data Bench tool's first options. The Bench's defaults take the first numeric columns, which in
 *  a real table are often ids or codes; where the table has measured (fractional) columns, those are
 *  used instead. */
export function toolStart(table, t) {
  const base = t.defaults(table)
  const best = table.columns.filter(c => isNumeric(table, c) && fractional(table, c))
  if (!best.length) return {}
  const used = new Set(Object.values(base).filter(v => typeof v === 'string'))
  const o = {}
  for (const f of t.fields) {
    const v = base[f.key]
    if (f.type === 'num' && typeof v === 'string' && v && !best.includes(v)) { o[f.key] = best.find(c => !used.has(c)) ?? best[0]; used.add(o[f.key]) }
    if (f.type === 'nums' && Array.isArray(v) && v.some(c => !best.includes(c))) o[f.key] = best.slice(0, Math.max(1, v.length))
  }
  return o
}

/** Sensible first choices for a new window. */
export function defaultsFor(table, type) {
  const nums = measureColumns(table)
  const cats = table.columns.filter(c => !isNumeric(table, c) || levels(table, c).length <= 8)
  if (type === 'distribution') return { col: nums[0] ?? table.columns[0] }
  if (type === 'fit') return { y: nums[nums.length - 1] ?? table.columns[0], x: cats.find(c => !nums.includes(c)) ?? nums[0] ?? table.columns[0] }
  return {}
}
