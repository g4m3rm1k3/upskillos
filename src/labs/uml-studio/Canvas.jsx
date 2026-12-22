// The drawing: class or component boxes and the relationships between them. Click to select,
// drag a box to move it, and drag from a selected box's handle to another box to connect them.
import { useRef, useState } from 'react'
import { FONT, LINE, bounds, rectsOf, routeEdges, stereoWord } from './geometry.js'

const snap = v => Math.round(v / 10) * 10
function toSvg(svg, e) {
  const m = svg?.getScreenCTM?.()
  if (!m || !svg.createSVGPoint) return { x: e.clientX, y: e.clientY }
  const p = svg.createSVGPoint()
  p.x = e.clientX
  p.y = e.clientY
  return p.matrixTransform ? p.matrixTransform(m.inverse()) : { x: e.clientX, y: e.clientY }
}
const at = (p, ang, d) => ({ x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d })
const pts = list => list.map(p => `${p.x},${p.y}`).join(' ')

// The end of a line: a diamond, a triangle, or an arrowhead. `p` is where the line meets the
// box; `ang` points back along the line, away from the box.
function End({ p, ang, kind }) {
  if (!kind) return null
  if (kind === 'diamond' || kind === 'filledDiamond') {
    const a = at(p, ang, 0), b = at(at(p, ang, 9), ang + Math.PI / 2, 6), c = at(p, ang, 18), d = at(at(p, ang, 9), ang - Math.PI / 2, 6)
    return <polygon className={kind === 'diamond' ? 'us-end-hollow' : 'us-end-filled'} points={pts([a, b, c, d])} />
  }
  if (kind === 'triangle') return <polygon className="us-end-hollow" points={pts([p, at(at(p, ang, 15), ang + Math.PI / 2, 8), at(at(p, ang, 15), ang - Math.PI / 2, 8)])} />
  if (kind === 'filled') return <polygon className="us-end-filled" points={pts([p, at(at(p, ang, 12), ang + Math.PI / 2, 5.5), at(at(p, ang, 12), ang - Math.PI / 2, 5.5)])} />
  return <polyline className="us-end-open" points={pts([at(at(p, ang, 11), ang + Math.PI / 2, 6), p, at(at(p, ang, 11), ang - Math.PI / 2, 6)])} />
}
const ENDS = {
  association: [null, 'open'], aggregation: ['diamond', null], composition: ['filledDiamond', null],
  inheritance: [null, 'triangle'], realization: [null, 'triangle'], dependency: [null, 'open'],
  uses: [null, 'open'], dataflow: [null, 'filled'],
}
const DASHED = new Set(['realization', 'dependency', 'uses'])

function ClassNode({ n, r }) {
  const b = r.box
  const y0 = b.head
  return (
    <>
      <rect className="us-box" width={r.w} height={r.h} rx="6" />
      <path className="us-head" d={`M0 6 Q0 0 6 0 H${r.w - 6} Q${r.w} 0 ${r.w} 6 V${b.head} H0 Z`} />
      {n.stereo && <text className="us-stereo" x={r.w / 2} y={15} textAnchor="middle">«{stereoWord(n)}»</text>}
      <text className={`us-name${n.stereo === 'abstract' ? ' is-abstract' : ''}`} x={r.w / 2} y={n.stereo ? 34 : 20} textAnchor="middle">{n.name || 'Unnamed'}</text>
      <line className="us-rule" x1="0" x2={r.w} y1={y0} y2={y0} />
      {b.attrs.map((t, i) => <text key={i} className="us-member" x="12" y={y0 + 18 + i * LINE}>{t}</text>)}
      {!b.attrs.length && <text className="us-empty" x="12" y={y0 + 18}>{n.stereo === 'enumeration' ? 'no values' : 'no attributes'}</text>}
      {b.opsH > 0 && <>
        <line className="us-rule" x1="0" x2={r.w} y1={y0 + b.attrH} y2={y0 + b.attrH} />
        {b.ops.map((t, i) => <text key={i} className="us-member" x="12" y={y0 + b.attrH + 18 + i * LINE}>{t}</text>)}
        {!b.ops.length && <text className="us-empty" x="12" y={y0 + b.attrH + 18}>no operations</text>}
      </>}
    </>
  )
}

function ComponentNode({ n, r }) {
  const b = r.box
  const store = n.stereo === 'store'
  return (
    <>
      {store
        ? <path className="us-box" d={`M0 10 Q0 0 ${r.w / 2} 0 Q${r.w} 0 ${r.w} 10 V${r.h - 8} Q${r.w} ${r.h} ${r.w / 2} ${r.h} Q0 ${r.h} 0 ${r.h - 8} Z`} />
        : <rect className={`us-box${n.stereo === 'external' ? ' is-external' : ''}`} width={r.w} height={r.h} rx={n.stereo === 'interface' ? r.h / 2 : 10} />}
      {store && <path className="us-rule" d={`M0 10 Q${r.w / 2} 22 ${r.w} 10`} fill="none" />}
      {n.stereo === 'component' && (
        <g className="us-icon" transform={`translate(${r.w - 26} 9)`}>
          <rect x="4" width="13" height="16" rx="1.5" /><rect x="0" y="3" width="8" height="3.5" rx="1" /><rect x="0" y="9.5" width="8" height="3.5" rx="1" />
        </g>
      )}
      <text className="us-stereo" x="14" y={store ? 30 : 20}>«{stereoWord(n)}»</text>
      <text className="us-name" x="14" y={store ? 48 : 38}>{n.name || 'Unnamed'}</text>
      {b.lines.map((t, i) => <text key={i} className="us-does" x="14" y={(store ? 66 : 56) + i * 16}>{t}</text>)}
      {n.tech && <text className="us-tech" x="14" y={(store ? 66 : 56) + b.lines.length * 16 + 4}>{n.tech}</text>}
    </>
  )
}

export default function Canvas({ g, selected, onSelect, onMove, onConnect, zoom, warned, svgRef, minSize }) {
  const [drag, setDrag] = useState(null)
  const [link, setLink] = useState(null)
  const local = useRef(null)
  const ref = svgRef || local
  const rects = rectsOf(g)
  if (drag?.moved) rects[drag.id] = { ...rects[drag.id], x: drag.x, y: drag.y }
  const b = bounds(rects, minSize)
  const routes = routeEdges(g, rects)
  const sel = selected?.type === 'node' ? rects[selected.id] : null

  const down = (e, n) => {
    e.stopPropagation()
    if (e.button !== 0) return
    const p = toSvg(ref.current, e)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ id: n.id, dx: p.x - n.x, dy: p.y - n.y, sx: p.x, sy: p.y, x: n.x, y: n.y, moved: false })
    onSelect({ type: 'node', id: n.id })
  }
  const move = e => {
    if (link) { setLink(l => ({ ...l, to: toSvg(ref.current, e) })); return }
    if (!drag) return
    const p = toSvg(ref.current, e)
    setDrag(d => ({ ...d, x: snap(p.x - d.dx), y: snap(p.y - d.dy), moved: d.moved || Math.hypot(p.x - d.sx, p.y - d.sy) > 3 }))
  }
  const up = e => {
    if (link) {
      const p = toSvg(ref.current, e)
      const hit = Object.entries(rects).find(([, r]) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h)
      if (hit) onConnect(link.from, hit[0])
      setLink(null)
      return
    }
    if (drag?.moved) onMove(drag.id, drag.x, drag.y)
    setDrag(null)
  }
  const startLink = (e, id) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const r = rects[id]
    setLink({ from: id, start: { x: r.x + r.w, y: r.y + r.h / 2 }, to: toSvg(ref.current, e) })
  }

  const label = n => `${g.kind === 'class' ? (n.stereo ? stereoWord(n) : 'class') : stereoWord(n)} ${n.name || 'unnamed'}`
  return (
    <svg ref={ref} className="us-svg" viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} width={b.w * zoom} height={b.h * zoom} role="group" aria-label={g.name || 'Diagram'}
      style={{ fontSize: FONT }} onPointerMove={move} onPointerUp={up} onPointerDown={() => onSelect(null)}>
      <defs>
        <pattern id={`us-dots-${g.id}`} width="20" height="20" patternUnits="userSpaceOnUse"><circle className="us-dot" cx="1" cy="1" r="1" /></pattern>
      </defs>
      <rect className="us-bg" x={b.x} y={b.y} width={b.w} height={b.h} />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={`url(#us-dots-${g.id})`} />
      {routes.map(({ e, path, start, end, mid, ang0, ang1 }) => {
        const [s, t] = ENDS[e.kind] || [null, 'open']
        const on = selected?.type === 'edge' && selected.id === e.id
        const near = (p, ang) => at(at(p, ang, 16), ang + Math.PI / 2, 11)
        return (
          <g key={e.id} className={`us-edge${on ? ' is-sel' : ''}`} role="button" tabIndex={0} aria-label={`Relationship ${g.nodes.find(n => n.id === e.from)?.name} to ${g.nodes.find(n => n.id === e.to)?.name}`} aria-pressed={on}
            onPointerDown={ev => { ev.stopPropagation(); onSelect({ type: 'edge', id: e.id }) }}
            onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect({ type: 'edge', id: e.id }) } }}>
            <path className="us-hit" d={path} />
            <path className={`us-line${DASHED.has(e.kind) ? ' is-dashed' : ''}`} d={path} />
            <End p={start} ang={ang0 + Math.PI} kind={s} />
            <End p={end} ang={ang1 + Math.PI} kind={t} />
            {e.fromMult && <text className="us-mult" {...near(start, ang0 + Math.PI)} textAnchor="middle">{e.fromMult}</text>}
            {e.toMult && <text className="us-mult" {...near(end, ang1 + Math.PI)} textAnchor="middle">{e.toMult}</text>}
            {e.label && <text className="us-elabel" x={mid.x} y={mid.y - 6} textAnchor="middle">{e.label}</text>}
          </g>
        )
      })}
      {g.nodes.map(n => {
        const r = rects[n.id]
        const on = selected?.type === 'node' && selected.id === n.id
        return (
          <g key={n.id} transform={`translate(${r.x} ${r.y})`} className={`us-node${on ? ' is-sel' : ''}${drag?.id === n.id && drag.moved ? ' is-drag' : ''}`}
            role="button" tabIndex={0} aria-label={label(n)} aria-pressed={on}
            onPointerDown={e => down(e, n)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect({ type: 'node', id: n.id }) } }}>
            {g.kind === 'class' ? <ClassNode n={n} r={r} /> : <ComponentNode n={n} r={r} />}
            {warned?.has(n.id) && <g className="us-warn" transform={`translate(${r.w - 4} -4)`}><circle r="8" /><text y="4" textAnchor="middle">!</text></g>}
          </g>
        )
      })}
      {sel && !drag?.moved && (
        <g className="us-handle" transform={`translate(${sel.x + sel.w} ${sel.y + sel.h / 2})`} role="button" aria-label="Drag to another element to connect" onPointerDown={e => startLink(e, selected.id)}>
          <circle r="9" /><path d="M-4 0 H4 M0 -4 V4" />
          <title>Drag to another element to connect</title>
        </g>
      )}
      {link && <path className="us-linking" d={`M${link.start.x} ${link.start.y} L${link.to.x} ${link.to.y}`} />}
    </svg>
  )
}
