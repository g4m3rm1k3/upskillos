// The Scratch tab's data: thinking before there are tables. Saved with the design as
// design.scratch = { items, sheet, notes }:
//   items: data items jotted down in any order: { id, name, type, example, note, group }.
//          Items given the same group can be made into one table; an item leaves the list
//          when it becomes a column.
//   sheet: a small grid typed by hand: { headings: [text], rows: [[text]] }.
//   notes: free text.
// Nothing here decides keys or dependencies: those stay the writer's.
import { TYPES, newColumn, newId, uniqueTableName } from './model.js'
import { CARD_W } from './Diagram.jsx'

export const emptyScratch = () => ({ items: [], sheet: { headings: ['', '', ''], rows: [['', '', ''], ['', '', '']] }, notes: '' })
export function scratchOf(design) {
  const d = emptyScratch()
  const s = design.scratch || {}
  return { ...d, ...s, sheet: { ...d.sheet, ...s.sheet } }
}
export const withScratch = (design, patch) => ({ ...design, scratch: { ...scratchOf(design), ...patch } })
export const newItem = (extra = {}) => ({ id: newId('i'), name: '', type: 'TEXT', example: '', note: '', group: '', ...extra })

// Names as column or table names: lower case, words joined by _, unique among `taken`.
export function columnNames(names, taken = []) {
  const used = new Set(taken)
  return names.map((h, i) => {
    let base = String(h ?? '').trim()
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase().replace(/#/g, ' number ').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
    if (!base) base = `column_${i + 1}`
    if (/^\d/.test(base)) base = `c_${base}`
    let name = base
    for (let n = 2; used.has(name); n++) name = `${base}_${n}`
    used.add(name)
    return name
  })
}

// The likeliest type for some example values (blanks ignored).
export function guessType(values) {
  const v = values.map(x => String(x ?? '').trim()).filter(Boolean)
  // A leading zero (007, 02134) means a code, not a number: keep it text.
  if (!v.length || v.some(x => /^[-+]?0\d/.test(x))) return 'TEXT'
  if (v.every(x => /^[-+]?\d+$/.test(x))) return 'INTEGER'
  if (v.every(x => /^[-+]?\d+\.\d{2}$/.test(x.replace(/^[$£€]/, '')))) return 'DECIMAL(10,2)'
  if (v.every(x => /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(x))) return 'REAL'
  if (v.every(x => /^(true|false|yes|no)$/i.test(x))) return 'BOOLEAN'
  if (v.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x))) return 'DATE'
  if (v.every(x => /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(x))) return 'DATETIME'
  return 'TEXT'
}

// Groups of items, in the order each group first appears: [{ name, items }]. Case and spaces
// don't split a group ("Owner" and "owner " are one).
export function groupsOf(items) {
  const map = new Map()
  for (const it of items) {
    const g = String(it.group || '').trim()
    if (!g) continue
    const k = g.toLowerCase()
    if (!map.has(k)) map.set(k, { name: g, items: [] })
    map.get(k).items.push(it)
  }
  return [...map.values()]
}

const spot = n => ({ x: 40 + (n % 3) * (CARD_W + 90), y: 40 + Math.floor(n / 3) * 260 })
const hasExample = items => items.some(i => String(i.example ?? '').trim())

function columnsFrom(items, taken) {
  const names = columnNames(items.map(i => i.name), taken)
  return items.map((it, k) => newColumn(names[k], { type: TYPES.includes(it.type) ? it.type : 'TEXT', note: String(it.note || '').trim() }))
}

// A new table from some items, which leave the list. Returns { design, table }.
export function makeTable(design, items, name) {
  const t = {
    id: newId('t'), name: uniqueTableName(design, columnNames([name || 'new_table'])[0]), ...spot(design.tables.length),
    columns: columnsFrom(items, []),
    rows: hasExample(items) ? [items.map(i => String(i.example ?? '').trim())] : [],
  }
  const gone = new Set(items.map(i => i.id))
  const next = withScratch({ ...design, tables: [...design.tables, t] }, { items: scratchOf(design).items.filter(i => !gone.has(i.id)) })
  return { design: next, table: t }
}

// One table per group. Returns { design, tables }.
export function makeTablesFromGroups(design) {
  let d = design
  const tables = []
  for (const g of groupsOf(scratchOf(design).items)) {
    const r = makeTable(d, g.items, g.name)
    d = r.design
    tables.push(r.table)
  }
  return { design: d, tables }
}

// Items added to an existing table as new columns; they leave the list.
export function addToTable(design, items, tableId) {
  const gone = new Set(items.map(i => i.id))
  const tables = design.tables.map(t => {
    if (t.id !== tableId) return t
    const cols = columnsFrom(items, t.columns.map(c => c.name))
    const ex = items.map(i => String(i.example ?? '').trim())
    const rows = t.rows.length
      ? t.rows.map((r, k) => [...r, ...(k === 0 ? ex : ex.map(() => ''))])
      : hasExample(items) ? [[...t.columns.map(() => ''), ...ex]] : []
    return { ...t, columns: [...t.columns, ...cols], rows }
  })
  return withScratch({ ...design, tables }, { items: scratchOf(design).items.filter(i => !gone.has(i.id)) })
}

// The sheet's filled columns: [{ heading, values }].
function sheetColumns(sheet) {
  const rows = sheet.rows.filter(r => r.some(c => String(c ?? '').trim()))
  return sheet.headings.map((h, i) => ({ heading: String(h ?? '').trim(), values: rows.map(r => String(r[i] ?? '').trim()) }))
    .filter(c => c.heading || c.values.some(Boolean))
}

// Each sheet column as an unsorted item, its type guessed from the values typed under it.
export function sheetToItems(sheet) {
  return sheetColumns(sheet).map((c, i) => newItem({ name: c.heading || `column_${i + 1}`, type: guessType(c.values), example: c.values.find(Boolean) || '' }))
}

// The sheet as one table, its rows as the sample data. Returns { design, table }.
export function sheetToTable(design, sheet, name) {
  const cols = sheetColumns(sheet)
  const names = columnNames(cols.map(c => c.heading))
  const n = Math.max(0, ...cols.map(c => c.values.length))
  const t = {
    id: newId('t'), name: uniqueTableName(design, columnNames([name || 'sheet'])[0]), ...spot(design.tables.length),
    columns: cols.map((c, i) => newColumn(names[i], { type: guessType(c.values) })),
    rows: Array.from({ length: n }, (_, r) => cols.map(c => c.values[r] ?? '')),
  }
  return { design: { ...design, tables: [...design.tables, t] }, table: t }
}
