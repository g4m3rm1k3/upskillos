// "Arrange": tables in columns by reference depth, so most lines run between neighbouring
// columns and face each other. A table no other table's FK points through sits at depth 0
// (left); a table with FKs sits one column right of the deepest table it references. Each
// column is then ordered by the average position of the tables it connects to (a few sweeps
// left-to-right and back), which removes most crossings. Unconnected tables go in a row below.
import { CARD_W, geometry } from './Diagram.jsx'

const COL_GAP = 170
const ROW_GAP = 50

export function arrange(design, { details = true } = {}) {
  if (!design.tables.length) return design
  const byName = new Map(design.tables.map(t => [t.name, t]))
  const parentsOf = new Map(design.tables.map(t => [t.id, [...new Set(t.columns
    .map(c => c.fk?.table && byName.get(c.fk.table))
    .filter(p => p && p.id !== t.id))]]))
  const linked = new Set()
  for (const [id, ps] of parentsOf) if (ps.length) { linked.add(id); ps.forEach(p => linked.add(p.id)) }

  // Depth, guarding against cycles (a → b → a): a table on the current path counts as depth 0.
  const depth = new Map()
  const depthOf = (t, path = new Set()) => {
    if (depth.has(t.id)) return depth.get(t.id)
    if (path.has(t.id)) return 0
    path.add(t.id)
    const ps = parentsOf.get(t.id)
    const d = ps.length ? 1 + Math.max(...ps.map(p => depthOf(p, path))) : 0
    path.delete(t.id)
    depth.set(t.id, d)
    return d
  }
  const connected = design.tables.filter(t => linked.has(t.id))
  connected.forEach(t => depthOf(t))

  const columns = []
  for (const t of connected) (columns[depth.get(t.id)] ??= []).push(t)
  const cols = columns.filter(Boolean)

  // Neighbours in both directions, for ordering.
  const neighbours = new Map(design.tables.map(t => [t.id, []]))
  for (const t of connected) for (const p of parentsOf.get(t.id)) { neighbours.get(t.id).push(p.id); neighbours.get(p.id).push(t.id) }
  const order = new Map()
  const renumber = () => cols.forEach(col => col.forEach((t, i) => order.set(t.id, i / Math.max(1, col.length - 1))))
  renumber()
  const sweep = list => list.forEach(col => {
    const score = t => {
      const ns = neighbours.get(t.id).filter(id => order.has(id))
      return ns.length ? ns.reduce((s, id) => s + order.get(id), 0) / ns.length : order.get(t.id)
    }
    col.sort((a, b) => score(a) - score(b))
    col.forEach((t, i) => order.set(t.id, i / Math.max(1, col.length - 1)))
  })
  for (let k = 0; k < 4; k++) { sweep(cols.slice(1)); sweep([...cols].reverse().slice(1)) }

  const geo = geometry(design, { details })
  const heightOf = t => geo.cards[t.id].height
  const placed = new Map()
  let bottom = 0
  cols.forEach((col, ci) => {
    // Centre each column on the tallest one, so short columns sit level with their neighbours.
    let y = 40
    col.forEach(t => { placed.set(t.id, { x: 40 + ci * (CARD_W + COL_GAP), y }); y += heightOf(t) + ROW_GAP })
    bottom = Math.max(bottom, y)
  })
  const tallest = Math.max(0, ...cols.map(col => col.reduce((s, t) => s + heightOf(t) + ROW_GAP, 0)))
  cols.forEach(col => {
    const h = col.reduce((s, t) => s + heightOf(t) + ROW_GAP, 0)
    const shift = Math.round((tallest - h) / 2)
    col.forEach(t => { placed.get(t.id).y += shift })
  })

  // Unconnected tables: a row underneath, wrapping after four.
  const loose = design.tables.filter(t => !linked.has(t.id))
  let x = 40
  let y = connected.length ? bottom + 30 : 40
  let rowH = 0
  loose.forEach((t, i) => {
    if (i && i % 4 === 0) { x = 40; y += rowH + ROW_GAP; rowH = 0 }
    placed.set(t.id, { x, y })
    x += CARD_W + 90
    rowH = Math.max(rowH, heightOf(t))
  })

  return { ...design, tables: design.tables.map(t => ({ ...t, ...placed.get(t.id) })) }
}

// "Focus": a table and the tables within `depth` foreign-key steps of it (either way), laid out
// on their own. For reading a big schema one neighbourhood at a time; positions here are only
// for showing, never saved. Returns a design with just those tables.
export function focusDesign(design, tableId, depth = 1, opts = {}) {
  const { dir = 'both', keysOnly = false, ...arrangeOpts } = opts || {}
  const start = design.tables.find(t => t.id === tableId)
  if (!start) return design
  const byName = new Map(design.tables.map(t => [t.name, t]))
  // up: the tables a table points at (its parents); down: the tables that point at it.
  const up = new Map(design.tables.map(t => [t.id, new Set()]))
  const down = new Map(design.tables.map(t => [t.id, new Set()]))
  for (const t of design.tables) for (const c of t.columns) {
    const p = c.fk?.table && byName.get(c.fk.table)
    if (p && p.id !== t.id) { up.get(t.id).add(p.id); down.get(p.id).add(t.id) }
  }
  const keep = new Set([start.id])
  let edge = [start.id]
  for (let d = 0; d < depth && edge.length; d++) {
    const next = []
    for (const id of edge) {
      const near = [...(dir !== 'down' ? up.get(id) : []), ...(dir !== 'up' ? down.get(id) : [])]
      for (const n of near) if (!keep.has(n)) { keep.add(n); next.push(n) }
    }
    edge = next
  }
  let tables = design.tables.filter(t => keep.has(t.id))
  // Keys only: the other tables show just what links them (keys, foreign keys, and the columns
  // a foreign key points at); the chosen table keeps every column.
  if (keysOnly) {
    const target = new Set(tables.flatMap(t => t.columns.filter(c => c.fk?.table).map(c => `${c.fk.table}.${c.fk.column}`)))
    tables = tables.map(t => {
      if (t.id === start.id) return t
      const idx = t.columns.map((c, i) => (c.pk || c.fk?.table || target.has(`${t.name}.${c.name}`) ? i : -1)).filter(i => i >= 0)
      return idx.length === t.columns.length ? t : { ...t, columns: idx.map(i => t.columns[i]), rows: (t.rows || []).map(r => idx.map(i => r[i])) }
    })
  }
  return arrange({ ...design, tables }, arrangeOpts)
}
