// A dependency diagram, drawn the textbook way: the table's columns as a row of boxes (key
// columns underlined), the dependencies on the whole key above them, and below them each
// partial or transitive dependency on its own level, labelled. Arrows point at what is decided.
import { dependencyGroups } from './model.js'

const BOX_H = 36
const LEVEL = 30
const CHAR = 7.4

const KIND = {
  full: { label: 'Full dependency', cls: 'full' },
  candidate: { label: 'Candidate key', cls: 'full' },
  partial: { label: 'Partial dependency (breaks 2NF)', cls: 'partial' },
  transitive: { label: 'Transitive dependency (breaks 3NF)', cls: 'transitive' },
}

export function depLayout(t) {
  let x = 0
  const boxes = t.columns.map(c => {
    const w = Math.max(84, Math.round(c.name.length * CHAR + 24))
    const b = { c, x, w, cx: x + w / 2 }
    x += w
    return b
  })
  const groups = dependencyGroups(t)
  const above = groups.filter(g => g.kind === 'full')
  const below = groups.filter(g => g.kind !== 'full')
  const box = n => boxes.find(b => b.c.name === n)
  const span = g => {
    const xs = [...g.from, ...g.to].map(n => box(n).cx)
    return Math.max(...xs) - Math.min(...xs)
  }
  // Short spans nearest the boxes, so long lines go round the short ones.
  below.sort((a, b) => span(a) - span(b))
  return { boxes, width: x, above, below, box }
}

function Group({ g, level, dir, top, box, labelX }) {
  // dir -1: drawn above the boxes; +1: below.
  const edgeY = dir < 0 ? top : top + BOX_H
  const y = edgeY + dir * LEVEL * (level + 1)
  // Lines leave a box right of centre and arrive left of it, so a box that is both decided and
  // deciding shows two separate lines.
  const outs = g.from.map(n => box(n).cx + 7)
  const ins = g.to.map(n => box(n).cx - 7)
  const xs = [...outs, ...ins]
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  const tip = edgeY + dir * 2
  const k = KIND[g.kind]
  return (
    <g className={`dd-group dd-${k.cls}`}>
      <title>{`${g.from.join(', ')} → ${g.to.join(', ')}`}</title>
      <line x1={x0} y1={y} x2={x1} y2={y} />
      {outs.map((x, i) => <line key={`o${i}`} x1={x} y1={edgeY + dir * 1} x2={x} y2={y} />)}
      {ins.map((x, i) => (
        <g key={`i${i}`}>
          <line x1={x} y1={y} x2={x} y2={tip + dir * 6} />
          <path d={`M ${x - 5} ${tip + dir * 9} L ${x} ${tip} L ${x + 5} ${tip + dir * 9} Z`} className="dd-head" />
        </g>
      ))}
      {/* The label sits right of every box, so no arrow crosses it; a dotted leader joins it to its line. */}
      <line x1={x1} y1={y} x2={labelX - 6} y2={y} className="dd-leader" />
      <text x={labelX} y={y + 4} className="dd-label">{k.label}{g.kind !== 'full' ? `: ${g.from.join(', ')} → ${g.to.join(', ')}` : ''}</text>
    </g>
  )
}

export default function DepDiagram({ table, svgRef, title }) {
  const L = depLayout(table)
  const pad = 24
  const titleH = title ? 30 : 0
  const top = pad + titleH + (L.above.length ? LEVEL * L.above.length + 6 : 0)
  const height = top + BOX_H + L.below.length * LEVEL + pad + 6
  const labelRoom = 40 + Math.max(160, ...[...L.above, ...L.below].map(g => (KIND[g.kind].label.length + (g.kind === 'full' ? 0 : [...g.from, ...g.to].join(', ').length + 6)) * 6.6))
  const width = L.width + pad * 2 + labelRoom
  return (
    <svg ref={svgRef} className="dd-svg" viewBox={`${-pad} 0 ${width} ${height}`} width={width} height={height} role="img"
      aria-label={`Dependency diagram of ${table.name}`}>
      <rect x={-pad} y="0" width={width} height={height} className="dd-bg" />
      {title && <text x="0" y={pad + 6} className="dd-title">{title}</text>}
      {L.above.map((g, i) => <Group key={`a${i}`} g={g} level={L.above.length - 1 - i} dir={-1} top={top} box={L.box} labelX={L.width + 24} />)}
      {L.below.map((g, i) => <Group key={`b${i}`} g={g} level={i} dir={1} top={top} box={L.box} labelX={L.width + 24} />)}
      {L.boxes.map(b => (
        <g key={b.c.id} className={`dd-box${b.c.pk ? ' is-pk' : ''}`}>
          <rect x={b.x} y={top} width={b.w} height={BOX_H} />
          <text x={b.cx} y={top + BOX_H / 2 + 1} textAnchor="middle" className={b.c.pk ? 'dd-name is-pk' : 'dd-name'}>{b.c.name}</text>
        </g>
      ))}
    </svg>
  )
}
