// The Scratch tab's data: thinking before there are tables. Saved with the design as
// design.scratch = { items, sheet, notes }:
//   items: data items jotted down in any order:
//          { id, name, type, example, note, group, required, parked, reason, tableId, colId }.
//          Items given the same group can be made into one table; an item leaves the list
//          when it becomes a column. A parked item is set aside with a reason, and shows in
//          the document's 2.1 as left out (its candidate row carries fromScratch: item id).
//   sheet: a small grid typed by hand: { headings: [text], rows: [[text]] }.
//   notes: free text.
// Nothing here decides keys or dependencies: those stay the writer's.
import { TYPES, newColumn, newId, uniqueTableName } from './model.js'
import { CARD_W } from './Diagram.jsx'
import { docDataOf } from './docs.js'
import { thingKey } from './mapping.js'

export const emptyScratch = () => ({ items: [], sheet: { headings: ['', '', ''], rows: [['', '', ''], ['', '', '']] }, notes: '' })
export function scratchOf(design) {
  const d = emptyScratch()
  const s = design.scratch || {}
  // An item made into a table keeps that table's id; once the table is deleted it is free again.
  const tables = new Set((design.tables || []).map(t => t.id))
  const items = (s.items || d.items).map(i => (i.tableId && !tables.has(i.tableId) ? { ...i, tableId: '', colId: '' } : i))
  return { ...d, ...s, items, sheet: { ...d.sheet, ...s.sheet } }
}
export const withScratch = (design, patch) => ({ ...design, scratch: { ...scratchOf(design), ...patch } })
export const newItem = (extra = {}) => ({ id: newId('i'), name: '', type: 'TEXT', example: '', note: '', group: '', required: false, parked: false, reason: '', ...extra })
// Items still to sort: not parked, not already in a table.
const live = items => items.filter(i => !i.parked && !i.tableId)

// Items with a name still waiting to become columns (for the count on the tab).
export const pendingCount = design => live(scratchOf(design).items).filter(i => String(i.name || '').trim()).length

// One item per typed line. A line may also give the type, an example and a group, separated
// by | or a tab: "owner phone | TEXT | 555-0101 | Owner". A second part that isn't a type
// is taken as the example.
export function itemsFromLines(text) {
  return String(text ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
    const parts = line.split(/\s*[|\t]\s*/)
    const name = parts.shift()
    // The type slot: a known type, or left empty ("name | | example") for none.
    const t = parts[0] && TYPES.find(x => x.toLowerCase() === parts[0].toLowerCase())
    if (t || (parts.length > 1 && parts[0] === '')) parts.shift()
    return newItem({ name, type: t || 'TEXT', example: parts[0] || '', group: parts[1] || '' })
  })
}

// Set one item's fields; a parked item's row in 2.1 follows its name and reason.
export function updateItem(design, id, patch) {
  const items = scratchOf(design).items.map(i => (i.id === id ? { ...i, ...patch } : i))
  return syncLeftOut(withScratch(design, { items }), items.find(i => i.id === id))
}
export const parkItem = (design, id, parked) => updateItem(design, id, { parked })

// Keep the 2.1 "left out" row of a parked item in step with it; drop it when unparked.
function syncLeftOut(design, item) {
  if (!item) return design
  const data = docDataOf(design)
  const at = data.candidates.findIndex(c => c.fromScratch === item.id)
  if (!item.parked && at < 0) return design
  let candidates
  if (!item.parked) candidates = data.candidates.filter(c => c.fromScratch !== item.id)
  else {
    const row = { ...(at >= 0 ? data.candidates[at] : { ref: '' }), candidate: item.name, decision: 'Left out', reason: item.reason || '', fromScratch: item.id }
    candidates = at >= 0 ? data.candidates.map((c, k) => (k === at ? row : c)) : [...data.candidates, row]
  }
  return { ...design, docData: { ...(design.docData || {}), candidates } }
}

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
  for (const it of live(items)) {
    const g = String(it.group || '').trim()
    if (!g) continue
    const k = g.toLowerCase()
    if (!map.has(k)) map.set(k, { key: k, name: g, items: [] })
    map.get(k).items.push(it)
  }
  return [...map.values()]
}

const spot = n => ({ x: 40 + (n % 3) * (CARD_W + 90), y: 40 + Math.floor(n / 3) * 260 })
const hasExample = items => items.some(i => String(i.example ?? '').trim())

function columnsFrom(items, taken) {
  const names = columnNames(items.map(i => i.name), taken)
  return items.map((it, k) => newColumn(names[k], { type: TYPES.includes(it.type) ? it.type : 'TEXT', note: String(it.note || '').trim(), notNull: !!it.required }))
}

// Every table made from Scratch starts with an ID column, <table>_id, as its primary key, with
// 1, 2, 3… in the sample rows. If the items already include one (<table>_id or id), that
// column becomes the key instead.
function withIdColumn(t) {
  const idName = `${t.name}_id`
  const has = t.columns.find(c => c.name === idName || c.name === 'id')
  if (has) return t.columns.some(c => c.pk) ? t : { ...t, columns: t.columns.map(c => (c === has ? { ...c, pk: true, type: 'INTEGER' } : c)) }
  return {
    ...t,
    columns: [newColumn(idName, { type: 'INTEGER', pk: true }), ...t.columns],
    rows: t.rows.map((r, i) => [String(i + 1), ...r]),
  }
}

// A new table from some items. They stay in Scratch, marked as in that table, and come back
// to the list if the table is deleted. Returns { design, table }.
export function makeTable(design, items, name) {
  const columns = columnsFrom(items, [])
  const t = withIdColumn({
    id: newId('t'), name: uniqueTableName(design, columnNames([name || 'new_table'])[0]), ...spot(design.tables.length),
    columns,
    rows: hasExample(items) ? [items.map(i => String(i.example ?? '').trim())] : [],
  })
  const next = withScratch({ ...design, tables: [...design.tables, t] }, { items: markUsed(design, items, t.id, columns) })
  return { design: next, table: t }
}

// One table per group (only the groups whose keys are in `only`, if given). Returns { design, tables }.
export function makeTablesFromGroups(design, only) {
  let d = design
  const tables = []
  for (const g of groupsOf(scratchOf(design).items)) {
    if (only && !only.has(g.key)) continue
    const r = makeTable(d, g.items, g.name)
    d = r.design
    tables.push(r.table)
  }
  return { design: d, tables }
}

// Items marked as in a table, each with the column it became (columns[k] for items[k]), so it
// follows that column's name (links.js).
function markUsed(design, items, tableId, columns = []) {
  const col = new Map(items.map((i, k) => [i.id, columns[k]?.id || '']))
  return scratchOf(design).items.map(i => (col.has(i.id) ? { ...i, tableId, colId: col.get(i.id) } : i))
}

// Items added to an existing table as new columns; they stay, marked as in that table.
export function addToTable(design, items, tableId) {
  let made = []
  const tables = design.tables.map(t => {
    if (t.id !== tableId) return t
    const cols = columnsFrom(items, t.columns.map(c => c.name))
    made = cols
    const ex = items.map(i => String(i.example ?? '').trim())
    const rows = t.rows.length
      ? t.rows.map((r, k) => [...r, ...(k === 0 ? ex : ex.map(() => ''))])
      : hasExample(items) ? [[...t.columns.map(() => ''), ...ex]] : []
    return { ...t, columns: [...t.columns, ...cols], rows }
  })
  return withScratch({ ...design, tables }, { items: markUsed(design, items, tableId, made) })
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
  const t = withIdColumn({
    id: newId('t'), name: uniqueTableName(design, columnNames([name || 'sheet'])[0]), ...spot(design.tables.length),
    columns: cols.map((c, i) => newColumn(names[i], { type: guessType(c.values) })),
    rows: Array.from({ length: n }, (_, r) => cols.map(c => c.values[r] ?? '')),
  })
  return { design: { ...design, tables: [...design.tables, t] }, table: t }
}

// ── The scratch sheet ───────────────────────────────────────────────────────
// Rows of cells from text copied out of a spreadsheet (tab-separated) or CSV.
export function parseDelimited(text) {
  const src = String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '')
  const first = src.split('\n', 1)[0]
  const delim = first.includes('\t') ? '\t' : first.includes(',') ? ',' : null
  if (!delim) return src.split('\n').map(l => [l.trim()])
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && cell === '') quoted = true
    else if (ch === delim) { row.push(cell.trim()); cell = '' }
    else if (ch === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  row.push(cell.trim())
  rows.push(row)
  return rows
}

// Pasted cells written into the sheet from row r, column c (r = -1: starting at the
// headings), growing it as needed, the way a spreadsheet does.
export function pasteIntoSheet(sheet, r, c, text) {
  const cells = parseDelimited(text)
  const width = Math.max(sheet.headings.length, c + Math.max(...cells.map(x => x.length)))
  const pad = row => Array.from({ length: width }, (_, j) => row[j] ?? '')
  const grid = [pad(sheet.headings), ...sheet.rows.map(pad)]
  cells.forEach((line, i) => {
    const y = r + 1 + i
    while (grid.length <= y) grid.push(pad([]))
    line.forEach((v, j) => { grid[y][c + j] = v })
  })
  return { headings: grid[0], rows: grid.slice(1) }
}

// Values that appear in more than one row of a column, case and spaces ignored:
// repeats[column] = Map(value key -> { count, n }), n numbering the repeated values across
// the sheet so each can have its own colour. A repeated value hints at a table of its own.
export const cellKey = v => String(v ?? '').trim().toLowerCase()
export function sheetRepeats(sheet) {
  let next = 0
  return sheet.headings.map((_, c) => {
    const counts = new Map()
    for (const row of sheet.rows) {
      const k = cellKey(row[c])
      if (k) counts.set(k, (counts.get(k) || 0) + 1)
    }
    const out = new Map()
    for (const [k, count] of counts) if (count > 1) out.set(k, { count, n: next++ })
    return out
  })
}

// ── From the document to Scratch ────────────────────────────────────────────
// Items sent from the document (a process step's attributes, the roles…), each remembering
// where it came from (`from`, e.g. "P1 step 2"). One already in Scratch (same name and group,
// parked or not) or already a column of the group's table is skipped.
// entries: [{ name, group, type?, example?, note?, from }]. Returns { design, added, skipped }.
export function sendToScratch(design, entries) {
  const key = (n, g) => `${thingKey(n)}|${thingKey(g)}`
  const s = scratchOf(design)
  const have = new Set(s.items.map(i => key(i.name, i.group)))
  const columnsOf = new Map(design.tables.map(t => [thingKey(t.name), new Set(t.columns.map(c => thingKey(c.name)))]))
  const add = []
  let skipped = 0
  for (const e of entries) {
    const k = key(e.name, e.group)
    if (!String(e.name ?? '').trim() || have.has(k) || columnsOf.get(thingKey(e.group))?.has(thingKey(e.name))) { skipped++; continue }
    have.add(k)
    add.push(newItem({ name: String(e.name).trim(), group: String(e.group ?? '').trim(), type: e.type || 'TEXT', example: e.example || '', note: e.note || '', from: e.from || '' }))
  }
  return { design: withScratch(design, { items: [...s.items, ...add] }), added: add.length, skipped }
}
// The roles as Scratch data: a Role group with "role name" (the roles listed in its note), and,
// when the sheet is still blank, one sheet row per role (its name and who it's for) so the
// actual roles are there to look at. Returns sendToScratch's result plus `rows` put in the sheet.
export function rolesToScratch(design, roles) {
  const list = roles.filter(r => String(r.role || '').trim())
  const names = list.map(r => r.role.trim())
  const res = sendToScratch(design, [
    { name: 'role name', group: 'Role', example: names[0] || '', note: `The roles: ${names.join(', ')}`, from: '1.2 roles' },
  ])
  const sheet = scratchOf(res.design).sheet
  const blankSheet = [...sheet.headings, ...sheet.rows.flat()].every(v => !String(v ?? '').trim())
  if (!blankSheet || !list.length) return { ...res, rows: 0 }
  const rows = list.map(r => [r.role.trim(), (r.for || []).join(', ')])
  return { ...res, design: withScratch(res.design, { sheet: { headings: ['role name', 'for'], rows } }), rows: rows.length }
}

// ── An example sheet: a shop's tool list ────────────────────────────────────
// A made-up CNC tool list as a shop might keep it in a spreadsheet: one row per tool in the
// machine, with the cutter, holder and where it's stored all in the same row. It repeats on
// purpose: the same cutter sits in two pockets, holders are shared, makers supply many
// cutters. Turned into a table, its sample rows show the dependencies to split on:
//   manufacturer_part → description, type, sizes, flutes, manufacturer   (the cutter)
//   manufacturer → manufacturer_phone                                     (the maker)
//   holder → holder_type                                                  (the holder)
// while tool_number decides the rest (which cutter, holder, gauge length, cabinet, drawer).
const CUTTERS = {
  'AP-EM-0500-3F': ['1/2 3FL square end mill', 'End mill', '0.500', '0', '1.000', '3.000', '3', 'Apex Cutting Tools'],
  'AP-BN-0250': ['1/4 ball end mill', 'Ball end mill', '0.250', '0.125', '0.500', '2.500', '2', 'Apex Cutting Tools'],
  'NL-BR-0375-030': ['3/8 bull nose .030R', 'Bull nose end mill', '0.375', '0.030', '0.750', '2.500', '4', 'Northline Tooling'],
  'NL-DR-0201': ['#7 jobber drill', 'Drill', '0.201', '0', '1.500', '3.000', '2', 'Northline Tooling'],
  'RC-SP-0500': ['1/2 90° spot drill', 'Spot drill', '0.500', '0', '0.500', '2.750', '2', 'Ridge Carbide'],
  'RC-FM-2000': ['2.0 face mill', 'Face mill', '2.000', '0.031', '0.200', '2.000', '5', 'Ridge Carbide'],
  'AP-TP-0250-20': ['1/4-20 spiral point tap', 'Tap', '0.250', '0', '0.750', '2.500', '3', 'Apex Cutting Tools'],
  'NL-EM-0750-4F': ['3/4 4FL end mill .020R', 'End mill', '0.750', '0.020', '1.500', '4.000', '4', 'Northline Tooling'],
  'RC-CH-0500': ['1/2 90° chamfer mill', 'Chamfer mill', '0.500', '0', '0.375', '2.500', '4', 'Ridge Carbide'],
  'AP-EM-0125-2F': ['1/8 2FL square end mill', 'End mill', '0.125', '0', '0.375', '1.500', '2', 'Apex Cutting Tools'],
}
const MAKER_PHONE = { 'Apex Cutting Tools': '555-0140', 'Northline Tooling': '555-0172', 'Ridge Carbide': '555-0118' }
const HOLDERS = { 'CAT40-ER32': 'Collet chuck', 'CAT40-EM050': 'End mill holder', 'CAT40-EM075': 'End mill holder', 'CAT40-SF038': 'Shrink fit', 'CAT40-SM100': 'Shell mill arbor', 'CAT40-TAP': 'Tapping head' }
const POCKETS = [
  ['1', 'AP-EM-0500-3F', 'CAT40-EM050', '4.250', 'A', '1'], ['2', 'NL-EM-0750-4F', 'CAT40-EM075', '4.800', 'A', '1'],
  ['3', 'NL-BR-0375-030', 'CAT40-SF038', '3.900', 'A', '2'], ['4', 'AP-BN-0250', 'CAT40-ER32', '3.600', 'A', '2'],
  ['5', 'RC-SP-0500', 'CAT40-ER32', '3.400', 'A', '3'], ['6', 'NL-DR-0201', 'CAT40-ER32', '4.100', 'A', '3'],
  ['7', 'AP-TP-0250-20', 'CAT40-TAP', '4.600', 'B', '1'], ['8', 'RC-FM-2000', 'CAT40-SM100', '2.750', 'B', '1'],
  ['9', 'RC-CH-0500', 'CAT40-EM050', '3.800', 'B', '2'], ['10', 'AP-EM-0125-2F', 'CAT40-ER32', '3.100', 'B', '2'],
  ['11', 'AP-EM-0500-3F', 'CAT40-ER32', '4.500', 'B', '3'], ['12', 'AP-BN-0250', 'CAT40-ER32', '3.750', 'B', '3'],
  ['13', 'NL-DR-0201', 'CAT40-ER32', '4.000', 'C', '1'], ['14', 'NL-BR-0375-030', 'CAT40-ER32', '4.050', 'C', '1'],
]
export function exampleToolList() {
  return {
    headings: ['Tool #', 'Description', 'Type', 'Diameter', 'Corner radius', 'Length of cut', 'Overall length', 'Flutes',
      'Manufacturer', 'Manufacturer phone', 'Manufacturer part', 'Holder', 'Holder type', 'Gauge length', 'Cabinet', 'Drawer'],
    rows: POCKETS.map(([tool, part, holder, gauge, cab, drawer]) => {
      const [desc, type, dia, cr, loc, oal, flutes, maker] = CUTTERS[part]
      return [tool, desc, type, dia, cr, loc, oal, flutes, maker, MAKER_PHONE[maker], part, holder, HOLDERS[holder], gauge, cab, drawer]
    }),
  }
}
