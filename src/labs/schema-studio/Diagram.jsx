// The diagram: one SVG, so what is on screen is exactly what is exported as a PNG.
// Crow's-foot ends, read from the line's end at each table:
//   child (FK) side:  ○ then crow's foot = zero or many   (○ then | = zero or one, for a 1 : 1)
//   parent (PK) side: | | = exactly one   (○ | = zero or one, when the FK may be NULL)
// Lines run at right angles, each in its own colour. Where several meet one row they are
// spread along it (the row grows to fit), each with its own connection point, and a line
// hops over any line it crosses.
import { useRef, useState } from 'react'
import { CHILD_ENDS, PARENT_ENDS, analyzeTable, formClass, childEndOf, parentEndOf, relationships } from './model.js'

export const CARD_W = 300
const HEAD = 34
const ROW = 24
const PORT_GAP = 12
const STUB = 30
const HOP = 5

const COLORS = ['--app-chart-blue', '--app-chart-orange', '--app-chart-green', '--app-chart-purple', '--app-chart-red', '--app-chart-teal']
// Six theme colours, then the same six mixed toward the text colour: twelve before one repeats.
export const relColor = i => {
  const base = `var(${COLORS[i % COLORS.length]})`
  return Math.floor(i / COLORS.length) % 2 ? `color-mix(in srgb, ${base} 55%, var(--app-text))` : base
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

// A column's constraints as short badges, the way most design tools show them; the full
// text of each is its tooltip, and the properties panel holds it in full.
export function columnBadges(c) {
  const out = []
  if (c.notNull && !c.pk) out.push({ tag: 'NN', full: 'NOT NULL' })
  if (c.unique && !c.pk) out.push({ tag: 'UQ', full: 'UNIQUE' })
  if (c.default !== '' && c.default !== undefined) out.push({ tag: 'DF', full: `DEFAULT ${c.default}` })
  if (c.check?.trim()) out.push({ tag: 'CK', full: `CHECK (${c.check.trim()})` })
  return out
}

// Which side of each card a relationship leaves and enters by: facing each other when the
// tables are apart, both on the right when they sit one above the other (or are the same table).
function sides(from, to) {
  const fc = from.x + CARD_W / 2
  const tc = to.x + CARD_W / 2
  if (from.id === to.id || Math.abs(fc - tc) < CARD_W * 0.9) return [1, 1]
  return tc > fc ? [1, -1] : [-1, 1]
}

// Everything the drawing needs: each card's rows (top and height), each relationship's ends.
export function geometry(design, { details = true } = {}) {
  const rels = relationships(design)
  const ends = []
  rels.forEach((r, i) => {
    const [fd, td] = sides(r.from, r.to)
    ends.push({ i, role: 'child', table: r.from, col: r.fromColumn.name, side: fd, other: r.to })
    ends.push({ i, role: 'parent', table: r.to, col: r.toColumn?.name, side: td, other: r.from })
  })
  const groupKey = e => `${e.table.id}|${e.col}|${e.side}`
  const groups = new Map()
  for (const e of ends) {
    if (!groups.has(groupKey(e))) groups.set(groupKey(e), [])
    groups.get(groupKey(e)).push(e)
  }

  const cards = {}
  for (const t of design.tables) {
    let top = HEAD
    const rows = t.columns.map(c => {
      const ports = Math.max(groups.get(`${t.id}|${c.name}|1`)?.length ?? 0, groups.get(`${t.id}|${c.name}|-1`)?.length ?? 0)
      const h = Math.max(ROW, ports * PORT_GAP + 8)
      const row = { col: c, top, h }
      top += h
      return row
    })
    cards[t.id] = { rows, height: Math.max(top, HEAD + ROW) + 8 }
  }
  const rowOf = (t, name) => cards[t.id].rows.find(r => r.col.name === name) || cards[t.id].rows[0]
  const midY = (t, name) => { const r = rowOf(t, name); return t.y + (r ? r.top + r.h / 2 : HEAD) }

  // Spread each group along its row, ordered by where the other end is, so they don't cross.
  for (const list of groups.values()) {
    list.sort((a, b) => midY(a.other, a.role === 'child' ? rels[a.i].toColumn?.name : rels[a.i].fromColumn.name)
      - midY(b.other, b.role === 'child' ? rels[b.i].toColumn?.name : rels[b.i].fromColumn.name))
    list.forEach((e, j) => {
      const r = rowOf(e.table, e.col)
      const span = r ? r.h : ROW
      e.y = e.table.y + (r ? r.top : HEAD) + (list.length === 1 ? span / 2 : (span * (j + 1)) / (list.length + 1))
      e.x = e.side === 1 ? e.table.x + CARD_W : e.table.x
    })
  }

  const boxes = design.tables.map(t => ({ id: t.id, x0: t.x, y0: t.y, x1: t.x + CARD_W, y1: t.y + cards[t.id].height }))
  const edges = rels.map((r, i) => {
    const c = ends.find(e => e.i === i && e.role === 'child')
    const p = ends.find(e => e.i === i && e.role === 'parent')
    return { rel: r, i, color: relColor(i), c, p, points: route(c, p, i, boxes) }
  })
  return { cards, edges }
}

// Does an axis-aligned segment pass through a card? The first and last segments may touch
// their own card at the port, so the cards at the ends are skipped for those.
function hits(a, b, boxes, skip = []) {
  const m = 6
  const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])]
  const [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])]
  return boxes.some(bx => !skip.includes(bx.id) && x1 > bx.x0 - m && x0 < bx.x1 + m && y1 > bx.y0 - m && y0 < bx.y1 + m)
}

function clear(points, boxes, c, p) {
  const last = points.length - 2
  return points.slice(1).every((pt, k) => hits(points[k], pt, boxes, [...(k === 0 ? [c.table.id] : []), ...(k === last ? [p.table.id] : [])]) === false)
}

// The route of one relationship, right angles only. First the plain three-segment shape (out,
// across at one x, in), trying a few x's; if each passes behind a card, out to a lane beside
// each table and across at a y that is clear of every card (a gap between cards, or above
// or below them all), nearest the ends first.
function route(c, p, i, boxes) {
  const lane = ((i % 7) - 3) * 7
  const outC = c.x + c.side * (STUB + 12 + Math.abs(lane))
  const outP = p.x + p.side * (STUB + 12 + Math.abs(lane))
  const three = mx => [[c.x, c.y], [mx, c.y], [mx, p.y], [p.x, p.y]]
  const xs = c.side === p.side
    ? [Math.max(c.x, p.x) + STUB + 14 + (i % 6) * 8, Math.min(c.x, p.x) - STUB - 14 - (i % 6) * 8]
    : [(c.x + p.x) / 2 + lane, outC, outP]
  // A same-side route on the left must leave and enter on the left too.
  for (const mx of xs) {
    const pts = three(mx)
    if (c.side === p.side && mx < Math.min(c.x, p.x)) continue
    if (clear(pts, boxes, c, p)) return pts
  }
  const mid = (c.y + p.y) / 2
  const ys = [...new Set(boxes.flatMap(b => [b.y0 - 16 - Math.abs(lane), b.y1 + 16 + Math.abs(lane)]))].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))
  for (const y of ys) {
    const pts = [[c.x, c.y], [outC, c.y], [outC, y], [outP, y], [outP, p.y], [p.x, p.y]]
    if (clear(pts, boxes, c, p)) return pts
  }
  return three(xs[0])
}

export function designBounds(tables, pad = 40, min = { w: 0, h: 0 }, geo) {
  if (!tables.length) return { x: 0, y: 0, w: Math.max(min.w, 600), h: Math.max(min.h, 400) }
  const h = t => geo?.cards[t.id]?.height ?? HEAD + Math.max(1, t.columns.length) * ROW + 8
  let x1 = Math.max(...tables.map(t => t.x + CARD_W))
  let x0 = Math.min(...tables.map(t => t.x))
  let y0 = Math.min(...tables.map(t => t.y))
  let y1 = Math.max(...tables.map(t => t.y + h(t)))
  for (const e of geo?.edges ?? []) for (const [x, y] of e.points) {
    x0 = Math.min(x0, x - 10); x1 = Math.max(x1, x + 10); y0 = Math.min(y0, y - 10); y1 = Math.max(y1, y + 10)
  }
  x0 -= pad; y0 -= pad; y1 += pad
  return { x: x0, y: y0, w: Math.max(min.w, x1 + pad - x0), h: Math.max(min.h, y1 - y0) }
}

// A path through the points that hops over every vertical segment of the other lines it crosses.
function hoppedPath(edge, verticals) {
  const pts = edge.points
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1]
    const [x1, y1] = pts[k]
    if (y0 === y1 && x0 !== x1) {
      const dir = x1 > x0 ? 1 : -1
      const lo = Math.min(x0, x1)
      const hi = Math.max(x0, x1)
      // Not too near either end, where the crow's foot and bars are.
      const near = x => (k === 1 && Math.abs(x - x0) < STUB) || (k === pts.length - 1 && Math.abs(x - x1) < STUB)
      const xs = verticals
        .filter(v => v.i !== edge.i && v.x > lo + HOP && v.x < hi - HOP && y0 > v.y1 + 1 && y0 < v.y2 - 1 && !near(v.x))
        .map(v => v.x)
        .sort((a, b) => (a - b) * dir)
      for (const x of xs) d += ` L ${x - dir * HOP} ${y0} A ${HOP} ${HOP} 0 0 ${dir === 1 ? 1 : 0} ${x + dir * HOP} ${y0}`
    }
    d += ` L ${x1} ${y1}`
  }
  return d
}

// The marks at one end of a line, at (x, y) on a card edge, pointing out by `d` (±1).
// inner (next to the card): 'foot' (many) or 'bar' (one); outer: 'circle' (zero) or 'bar' (one).
export function EndMarks({ x, y, d, inner, outer }) {
  return (
    <g>
      {inner === 'foot'
        ? <><line x1={x + d * 14} y1={y} x2={x} y2={y - 7} /><line x1={x + d * 14} y1={y} x2={x} y2={y + 7} /></>
        : <line x1={x + d * 9} y1={y - 7} x2={x + d * 9} y2={y + 7} />}
      {outer === 'circle'
        ? <circle cx={x + d * 22} cy={y} r="4" className="ss-edge-zero" />
        : <line x1={x + d * 20} y1={y - 7} x2={x + d * 20} y2={y + 7} />}
    </g>
  )
}
export const childMarks = rel => ({ inner: rel.many ? 'foot' : 'bar', outer: rel.childRequired ? 'bar' : 'circle' })
export const parentMarks = rel => ({ inner: 'bar', outer: rel.optional ? 'circle' : 'bar' })

function Edge({ edge, verticals, dim, onEndClick }) {
  const { rel, c, p, color } = edge
  const fk = rel.fromColumn.fk
  // A wide, invisible target over each end, so it is easy to click.
  const hit = (end, which) => onEndClick && (
    <rect x={end.side === 1 ? end.x : end.x - 30} y={end.y - 10} width="30" height="20" className="ss-endhit"
      onPointerDown={e => { e.stopPropagation(); onEndClick(edge, which) }}>
      <title>Click to change this end’s symbol</title>
    </rect>
  )
  return (
    <g className={`ss-edge${dim ? ' is-dim' : ''}`} style={{ stroke: color }}>
      <title>{`${rel.from.name}.${rel.fromColumn.name} → ${rel.to.name}.${rel.toColumn?.name}  (${rel.many ? 'many' : 'one'} to one${rel.optional ? ', optional' : ''})${fk.onDelete ? `  ON DELETE ${fk.onDelete}` : ''}${fk.onUpdate ? `  ON UPDATE ${fk.onUpdate}` : ''}`}</title>
      <path d={hoppedPath(edge, verticals)} className="ss-edge-line" />
      <EndMarks x={c.x} y={c.y} d={c.side} {...childMarks(rel)} />
      <EndMarks x={p.x} y={p.y} d={p.side} {...parentMarks(rel)} />
      {hit(c, 'child')}
      {hit(p, 'parent')}
    </g>
  )
}


function Card({ t, card, fkColor, details, nf, selected, selectedColumnId, analysis, onPointerDown, onColumnClick, onHandleDown, dropTarget }) {
  // Column marks only where the table's breaks are mistakes (not kept on purpose) and marks are on.
  const issueBy = Object.fromEntries(nf && !analysis.intended ? analysis.issues.map(i => [i.column, i]) : [])
  return (
    <g transform={`translate(${t.x} ${t.y})`} className={`ss-card${selected ? ' is-selected' : ''}`} onPointerDown={onPointerDown}>
      <rect width={CARD_W} height={card.height} rx="8" className="ss-card-bg" />
      <path d={`M0 8 a8 8 0 0 1 8 -8 h${CARD_W - 16} a8 8 0 0 1 8 8 v${HEAD - 8} h-${CARD_W} z`} className="ss-card-head" />
      <text x="12" y={HEAD / 2 + 1} className="ss-card-title">{clip(t.name, nf ? 24 : 34)}</text>
      {nf && <g className={`ss-form ss-form-${formClass(analysis)}`}>
        <title>{analysis.message}</title>
        <rect x={CARD_W - 58} y="8" width="48" height="18" rx="9" />
        <text x={CARD_W - 34} y="18" textAnchor="middle">{analysis.label}</text>
      </g>}
      {card.rows.map(({ col: c, top, h }) => {
        const issue = issueBy[c.name]
        const y = top + h / 2 + 1
        // Badges sit at the right edge: the normal-form mark first, then the constraints.
        const badges = [
          ...(issue ? [{ tag: issue.verdict === 'part' ? '2NF' : '3NF', full: issue.why, cls: 'NF', w: 30 }] : []),
          ...(details ? columnBadges(c) : []),
        ]
        const badgesW = badges.reduce((s, bd) => s + (bd.w || 20) + 3, 0)
        const typeEnd = CARD_W - 10 - badgesW
        const type = clip(c.type || '', 13)
        // The name gets whatever the type and badges leave (about 7.5px a character).
        const nameChars = Math.max(6, Math.floor((typeEnd - type.length * 6.7 - 46 - 10) / 7.5))
        let bx = typeEnd + 5
        return (
          <g key={c.id} onPointerDown={e => { e.stopPropagation(); onColumnClick?.(e, c.id) }} className={`ss-col${issue ? ' has-issue' : ''}${selectedColumnId === c.id ? ' is-selected' : ''}`}>
            {issue && <title>{issue.why}</title>}
            <rect x="1" y={top + 1} width={CARD_W - 2} height={h - 2} className="ss-col-bg" />
            {c.pk && <text x="10" y={y} className="ss-col-tag">PK</text>}
            {c.fk?.table && <text x={c.pk ? 26 : 10} y={y} className="ss-col-tag" style={fkColor[c.id] ? { fill: fkColor[c.id] } : undefined}>FK</text>}
            <text x="46" y={y} className={c.pk ? 'ss-col-name is-pk' : 'ss-col-name'}>{clip(c.name, nameChars)}</text>
            <text x={typeEnd} y={y} textAnchor="end" className="ss-col-type">{type}</text>
            {dropTarget === c.id && <rect x="1" y={top + 1} width={CARD_W - 2} height={h - 2} className="ss-drop-row" />}
            {badges.map(bd => {
              const w = bd.w || 20
              const x = bx
              bx += w + 3
              return (
                <g key={bd.tag} className={`ss-badge ss-badge-${bd.cls || bd.tag}`}>
                  <title>{bd.full}</title>
                  <rect x={x} y={y - 8} width={w} height="15" rx="3" />
                  <text x={x + w / 2} y={y} textAnchor="middle">{bd.tag}</text>
                </g>
              )
            })}
          </g>
        )
      })}
      {dropTarget === 'table' && <rect x="-3" y="-3" width={CARD_W + 6} height={card.height + 6} rx="10" className="ss-drop-table" />}
      {onHandleDown && card.rows.map(({ col: c, top, h }) => (
        <circle key={`h${c.id}`} cx={CARD_W} cy={top + h / 2} r="5" className="ss-linkhandle"
          onPointerDown={e => { e.stopPropagation(); onHandleDown(e, c.id) }}>
          <title>{`Drag ${c.name} onto another table to make a foreign key`}</title>
        </circle>
      ))}
    </g>
  )
}

// The symbol choices for one end of a line, each drawn as it will look.
function EndMenu({ menu, left, top, onPick, onClose }) {
  const { edge, which } = menu
  const col = edge.rel.fromColumn
  const options = which === 'child' ? CHILD_ENDS : PARENT_ENDS
  const current = which === 'child' ? childEndOf(col) : parentEndOf(col)
  const marks = o => (which === 'child'
    ? { inner: o.many ? 'foot' : 'bar', outer: o.min ? 'bar' : 'circle' }
    : { inner: 'bar', outer: o.optional ? 'circle' : 'bar' })
  return (
    <div className="ss-endmenu" style={{ left, top }} role="menu" aria-label={which === 'child' ? `How many ${edge.rel.from.name} rows per ${edge.rel.to.name}` : `How many ${edge.rel.to.name} rows per ${edge.rel.from.name}`}
      onPointerDown={e => e.stopPropagation()}>
      <div className="ss-endmenu-head">
        {which === 'child' ? `Each ${edge.rel.to.name} has … ${edge.rel.from.name}` : `Each ${edge.rel.from.name} has … ${edge.rel.to.name}`}
        <button type="button" className="ss-icon" onClick={onClose} aria-label="Close">×</button>
      </div>
      {options.map(o => (
        <button key={o.id} type="button" role="menuitemradio" aria-checked={o.id === current} className={o.id === current ? 'is-on' : ''}
          onClick={() => onPick(edge, which, o.id)} title={o.note || ''}>
          <svg width="44" height="18" viewBox="0 0 44 18" className="ss-endicon" style={{ stroke: edge.color }}>
            <line x1="4" y1="9" x2="44" y2="9" />
            <EndMarks x={4} y={9} d={1} {...marks(o)} />
          </svg>
          <span>{o.label}</span>
          {o.note && <small>{o.note}</small>}
        </button>
      ))}
    </div>
  )
}

export default function Diagram({ design, selectedTableId, selectedColumnId, onSelect, onMove, onRename, onSetEnd, onLink, zoom = 1, interactive = true, details = true, nf = true, svgRef, minSize, pad = 40 }) {
  const drag = useRef(null)
  const lastDown = useRef(null)
  const [editing, setEditing] = useState(null)
  const [menu, setMenu] = useState(null)
  const [link, setLink] = useState(null) // a drag from a row's handle: { tableId, colId, x0, y0, x, y, target }
  const geo = geometry(design, { details })
  const b = designBounds(design.tables, pad, interactive ? minSize : undefined, geo)
  const verticals = geo.edges.flatMap(e => e.points.slice(1)
    .map((pt, k) => [e.points[k], pt])
    .filter(([a, b]) => a[0] === b[0] && a[1] !== b[1])
    .map(([a, b]) => ({ i: e.i, x: a[0], y1: Math.min(a[1], b[1]), y2: Math.max(a[1], b[1]) })))
  const fkColor = Object.fromEntries(geo.edges.map(e => [e.rel.fromColumn.id, e.color]))
  const toPx = (x, y) => ({ left: (x - b.x) * zoom, top: (y - b.y) * zoom })

  function svgPoint(e) {
    const svg = e.currentTarget.ownerSVGElement ?? e.currentTarget
    const m = svg.getScreenCTM?.()
    if (!m) return { x: 0, y: 0 }
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: pt.x, y: pt.y }
  }

  // What part of a card a press landed on: the title, or a column's name or type.
  function partAt(e, t, colId) {
    const { x, y } = svgPoint(e)
    if (!colId) return y - t.y < HEAD ? { kind: 'table' } : null
    const row = geo.cards[t.id].rows.find(r => r.col.id === colId)
    const typeStart = CARD_W - 10 - (details ? columnBadges(row.col).length * 23 : 0) - 110
    return { kind: x - t.x >= typeStart ? 'type' : 'name', row }
  }

  function openEditor(t, part) {
    if (!onRename) return
    if (part.kind === 'table') { setEditing({ opened: Date.now(), kind: 'table', tableId: t.id, value: t.name, x: t.x + 8, y: t.y + 5, w: CARD_W - 76, h: HEAD - 10 }); return }
    const { row } = part
    const y = t.y + row.top + (row.h - 22) / 2
    const typeEnd = CARD_W - 10 - (details ? columnBadges(row.col).length * 23 : 0)
    if (part.kind === 'name') setEditing({ opened: Date.now(), kind: 'name', tableId: t.id, colId: row.col.id, value: row.col.name, x: t.x + 42, y, w: typeEnd - 150, h: 22 })
    else setEditing({ opened: Date.now(), kind: 'type', tableId: t.id, colId: row.col.id, value: row.col.type, x: t.x + typeEnd - 112, y, w: 112, h: 22 })
  }

  function startDrag(e, t, colId) {
    if (!interactive || e.button !== 0) return
    e.stopPropagation()
    setMenu(null)
    // A second press on the same spot within 400 ms is a double-click: edit it in place.
    const part = partAt(e, t, colId)
    const key = part && `${t.id}|${colId ?? ''}|${part.kind}`
    const now = Date.now()
    if (part && lastDown.current?.key === key && now - lastDown.current.time < 400) {
      lastDown.current = null
      // Without this the browser's own handling of this press takes focus back from the box.
      e.preventDefault()
      onSelect?.(t.id, colId ?? null)
      openEditor(t, part)
      return
    }
    lastDown.current = { key, time: now }
    drag.current = { id: t.id, sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y, moved: false }
    e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId)
    onSelect?.(t.id, colId ?? null)
  }
  // What is under a point: a table, and the column row if on one.
  function hitAt(x, y) {
    for (const t of [...design.tables].reverse()) {
      const card = geo.cards[t.id]
      if (x < t.x || x > t.x + CARD_W || y < t.y || y > t.y + card.height) continue
      const row = card.rows.find(r => y >= t.y + r.top && y < t.y + r.top + r.h)
      return { tableId: t.id, colId: row?.col.id ?? null }
    }
    return null
  }
  function startLink(e, t, colId) {
    if (!interactive || e.button !== 0) return
    const row = geo.cards[t.id].rows.find(r => r.col.id === colId)
    const x0 = t.x + CARD_W
    const y0 = t.y + row.top + row.h / 2
    setMenu(null)
    setEditing(null)
    setLink({ tableId: t.id, colId, x0, y0, x: x0, y: y0, target: null })
    e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId)
  }

  function move(e) {
    if (link) {
      const { x, y } = svgPoint(e)
      const hit = hitAt(x, y)
      setLink({ ...link, x, y, target: hit && !(hit.tableId === link.tableId && (!hit.colId || hit.colId === link.colId)) ? hit : null })
      return
    }
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.sx) / zoom
    const dy = (e.clientY - d.sy) / zoom
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 3) return
    d.moved = true
    lastDown.current = null
    onMove?.(d.id, Math.round(d.ox + dx), Math.round(d.oy + dy), false)
  }
  function end() {
    if (link) {
      const l = link
      setLink(null)
      if (l.target) onLink?.(l.tableId, l.colId, l.target.tableId, l.target.colId)
      return
    }
    const d = drag.current
    drag.current = null
    if (d?.moved) onMove?.(d.id, null, null, true)
  }
  function finishEdit(save) {
    const ed = editing
    setEditing(null)
    if (save && ed && ed.value.trim() && onRename) onRename(ed, ed.value.trim())
  }

  const svg = (
    <svg
      ref={svgRef}
      className="ss-svg"
      viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`}
      width={b.w * zoom}
      height={b.h * zoom}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerDown={() => { if (interactive) { onSelect?.(null, null); setMenu(null) } }}
      role="img"
      aria-label="Entity relationship diagram"
    >
      <rect x={b.x} y={b.y} width={b.w} height={b.h} className="ss-svg-bg" />
      {geo.edges.map(e => (
        <Edge key={e.rel.id} edge={e} verticals={verticals}
          dim={interactive && selectedTableId && e.rel.from.id !== selectedTableId && e.rel.to.id !== selectedTableId}
          onEndClick={interactive && onSetEnd ? (edge, which) => { setEditing(null); setMenu({ edge, which }) } : null} />
      ))}
      {design.tables.map(t => (
        <Card
          key={t.id}
          t={t}
          card={geo.cards[t.id]}
          fkColor={fkColor}
          details={details}
          analysis={analyzeTable(t)} nf={nf}
          selected={interactive && t.id === selectedTableId}
          selectedColumnId={interactive && t.id === selectedTableId ? selectedColumnId : null}
          onPointerDown={e => startDrag(e, t)}
          onColumnClick={(e, colId) => startDrag(e, t, colId)}
          onHandleDown={interactive && onLink ? (e, colId) => startLink(e, t, colId) : null}
          dropTarget={link?.target?.tableId === t.id ? (link.target.colId ?? 'table') : null}
        />
      ))}
      {link && <line x1={link.x0} y1={link.y0} x2={link.x} y2={link.y} className="ss-linkline" />}
      {/* connection points, on top of the card edges */}
      {geo.edges.flatMap(e => [e.c, e.p].map((end, k) => (
        <circle key={`${e.rel.id}-${k}`} cx={end.x} cy={end.y} r="3" className="ss-port" style={{ fill: e.color }} />
      )))}
    </svg>
  )
  if (!interactive) return svg

  const menuEnd = menu && (menu.which === 'child' ? menu.edge.c : menu.edge.p)
  return (
    <div className="ss-diagram" style={{ width: b.w * zoom, height: b.h * zoom }}>
      {svg}
      {editing && (
        <input
          className="ss-inline-edit"
          ref={el => { if (el && !el.dataset.focused) { el.dataset.focused = '1'; requestAnimationFrame(() => { el.focus(); el.select() }) } }}
          list={editing.kind === 'type' ? 'ss-types' : undefined}
          aria-label={editing.kind === 'table' ? 'Table name' : editing.kind === 'type' ? 'Data type' : 'Column name'}
          value={editing.value}
          style={{ ...toPx(editing.x, editing.y), width: editing.w * zoom, height: editing.h * zoom, fontSize: `${(editing.kind === 'table' ? 14 : 12.5) * zoom}px` }}
          onChange={e => setEditing({ ...editing, value: editing.kind === 'type' ? e.target.value.toUpperCase() : e.target.value })}
          onKeyDown={e => { if (e.key === 'Enter') finishEdit(true); if (e.key === 'Escape') finishEdit(false) }}
          onBlur={() => { if (Date.now() - editing.opened > 250) finishEdit(true) }} // not the blur from the click that opened it
          onPointerDown={e => e.stopPropagation()}
        />
      )}
      {menu && (
        <EndMenu menu={menu} {...(() => { const p = toPx(menuEnd.x, menuEnd.y); return { left: p.left + (menuEnd.side === 1 ? 8 : -248), top: p.top + 12 } })()}
          onPick={(edge, which, id) => { onSetEnd(edge.rel, which, id); setMenu(null) }} onClose={() => setMenu(null)} />
      )}
    </div>
  )
}
