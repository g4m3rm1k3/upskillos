// The diagram: one SVG, so what is on screen is exactly what is exported as a PNG.
// Crow's-foot ends, read from the line's end at each table:
//   child (FK) side:  ○ then crow's foot = zero or many   (○ then | = zero or one, for a 1 : 1)
//   parent (PK) side: | | = exactly one   (○ | = zero or one, when the FK may be NULL)
import { useRef } from 'react'
import { analyzeTable, relationships } from './model.js'

export const CARD_W = 270
const HEAD = 34
const ROW = 24
const cardH = t => HEAD + Math.max(1, t.columns.length) * ROW + 8

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

export function designBounds(tables, pad = 40, min = { w: 0, h: 0 }) {
  if (!tables.length) return { x: 0, y: 0, w: Math.max(min.w, 600), h: Math.max(min.h, 400) }
  const x0 = Math.min(...tables.map(t => t.x)) - pad
  const y0 = Math.min(...tables.map(t => t.y)) - pad
  const x1 = Math.max(...tables.map(t => t.x + CARD_W)) + pad
  const y1 = Math.max(...tables.map(t => t.y + cardH(t))) + pad
  return { x: x0, y: y0, w: Math.max(min.w, x1 - x0), h: Math.max(min.h, y1 - y0) }
}

const rowY = (t, colName) => {
  const i = Math.max(0, t.columns.findIndex(c => c.name === colName))
  return t.y + HEAD + i * ROW + ROW / 2
}

function Edge({ rel }) {
  const { from, to } = rel
  const fy = rowY(from, rel.fromColumn.name)
  const ty = rowY(to, rel.toColumn?.name)
  const fc = from.x + CARD_W / 2
  const tc = to.x + CARD_W / 2
  let fx, tx, fd, td
  if (from.id === to.id || Math.abs(fc - tc) < CARD_W * 0.9) {
    // Side by side vertically (or the same table): leave and enter on the right.
    fx = from.x + CARD_W; tx = to.x + CARD_W; fd = 1; td = 1
  } else if (tc > fc) {
    fx = from.x + CARD_W; tx = to.x; fd = 1; td = -1
  } else {
    fx = from.x; tx = to.x + CARD_W; fd = -1; td = 1
  }
  const stub = 30
  const reach = fd === td ? Math.max(fx, tx) + 60 : null
  const c1 = reach ?? fx + fd * Math.max(60, Math.abs(tx - fx) / 2)
  const c2 = reach ?? tx + td * Math.max(60, Math.abs(tx - fx) / 2)
  const d = `M ${fx} ${fy} L ${fx + fd * stub} ${fy} C ${c1} ${fy}, ${c2} ${ty}, ${tx + td * stub} ${ty} L ${tx} ${ty}`
  const bar = (x, y) => <line x1={x} y1={y - 8} x2={x} y2={y + 8} />
  return (
    <g className="ss-edge">
      <title>{`${from.name}.${rel.fromColumn.name} → ${to.name}.${rel.toColumn?.name}  (${rel.many ? 'many' : 'one'} to one${rel.optional ? ', optional' : ''})`}</title>
      <path d={d} className="ss-edge-line" />
      {/* child end */}
      {rel.many ? (
        <g>
          <line x1={fx + fd * 14} y1={fy} x2={fx} y2={fy - 8} />
          <line x1={fx + fd * 14} y1={fy} x2={fx} y2={fy} />
          <line x1={fx + fd * 14} y1={fy} x2={fx} y2={fy + 8} />
        </g>
      ) : bar(fx + fd * 10, fy)}
      <circle cx={fx + fd * 22} cy={fy} r="4" className="ss-edge-zero" />
      {/* parent end */}
      {bar(tx + td * 8, ty)}
      {rel.optional ? <circle cx={tx + td * 19} cy={ty} r="4" className="ss-edge-zero" /> : bar(tx + td * 14, ty)}
    </g>
  )
}

const FORM_LABEL = { none: 'no key', '1NF': '1NF', '2NF': '2NF', '3NF': '3NF' }

function Card({ t, selected, selectedColumnId, analysis, onPointerDown, onColumnClick }) {
  const issueBy = Object.fromEntries(analysis.issues.map(i => [i.column, i]))
  const h = cardH(t)
  return (
    <g transform={`translate(${t.x} ${t.y})`} className={`ss-card${selected ? ' is-selected' : ''}`} onPointerDown={onPointerDown}>
      <rect width={CARD_W} height={h} rx="8" className="ss-card-bg" />
      <path d={`M0 8 a8 8 0 0 1 8 -8 h${CARD_W - 16} a8 8 0 0 1 8 8 v${HEAD - 8} h-${CARD_W} z`} className="ss-card-head" />
      <text x="12" y={HEAD / 2 + 1} className="ss-card-title">{clip(t.name, 24)}</text>
      <g className={`ss-form ss-form-${analysis.form === '3NF' ? 'ok' : analysis.form === 'none' ? 'bad' : 'warn'}`}>
        <title>{analysis.message}</title>
        <rect x={CARD_W - 58} y="8" width="48" height="18" rx="9" />
        <text x={CARD_W - 34} y="18" textAnchor="middle">{FORM_LABEL[analysis.form]}</text>
      </g>
      {t.columns.map((c, i) => {
        const y = HEAD + i * ROW
        const issue = issueBy[c.name]
        const tags = [c.pk && 'PK', c.fk?.table && 'FK'].filter(Boolean).join(' ')
        return (
          <g key={c.id} onPointerDown={e => { e.stopPropagation(); onColumnClick?.(e, c.id) }} className={`ss-col${issue ? ' has-issue' : ''}${selectedColumnId === c.id ? ' is-selected' : ''}`}>
            {issue && <title>{issue.why}</title>}
            <rect x="1" y={y + 1} width={CARD_W - 2} height={ROW - 2} className="ss-col-bg" />
            <text x="10" y={y + ROW / 2 + 1} className="ss-col-tag">{tags}</text>
            <text x="44" y={y + ROW / 2 + 1} className={c.pk ? 'ss-col-name is-pk' : 'ss-col-name'}>
              {clip(c.name, 20)}
            </text>
            <text x={CARD_W - 10} y={y + ROW / 2 + 1} textAnchor="end" className="ss-col-type">
              {issue ? `⚠ ${issue.verdict === 'part' ? '2NF' : '3NF'}  ` : ''}{clip(c.type || '', 13)}{c.notNull && !c.pk ? ' NN' : ''}{c.unique ? ' UQ' : ''}
            </text>
          </g>
        )
      })}
    </g>
  )
}

export default function Diagram({ design, selectedTableId, selectedColumnId, onSelect, onMove, zoom = 1, interactive = true, svgRef, minSize, pad = 40 }) {
  const drag = useRef(null)
  const b = designBounds(design.tables, pad, interactive ? minSize : undefined)
  const rels = relationships(design)

  function startDrag(e, t, colId) {
    if (!interactive || e.button !== 0) return
    e.stopPropagation()
    drag.current = { id: t.id, sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y, moved: false }
    e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId)
    onSelect?.(t.id, colId ?? null)
  }
  function move(e) {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.sx) / zoom
    const dy = (e.clientY - d.sy) / zoom
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 3) return
    d.moved = true
    onMove?.(d.id, Math.round(d.ox + dx), Math.round(d.oy + dy), false)
  }
  function end() {
    const d = drag.current
    drag.current = null
    if (d?.moved) onMove?.(d.id, null, null, true)
  }

  return (
    <svg
      ref={svgRef}
      className="ss-svg"
      viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`}
      width={b.w * zoom}
      height={b.h * zoom}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerDown={() => interactive && onSelect?.(null, null)}
      role="img"
      aria-label="Entity relationship diagram"
    >
      <rect x={b.x} y={b.y} width={b.w} height={b.h} className="ss-svg-bg" />
      {rels.map(r => <Edge key={r.id} rel={r} />)}
      {design.tables.map(t => (
        <Card
          key={t.id}
          t={t}
          analysis={analyzeTable(t)}
          selected={interactive && t.id === selectedTableId}
          selectedColumnId={interactive && t.id === selectedTableId ? selectedColumnId : null}
          onPointerDown={e => startDrag(e, t)}
          onColumnClick={(e, colId) => startDrag(e, t, colId)}
        />
      ))}
    </svg>
  )
}
