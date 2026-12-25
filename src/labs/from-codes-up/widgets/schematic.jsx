// Circuit schematic symbols, drawn the way engineers draw them, for the telegraph, the relay line and the
// logic circuits of stage 1. Every symbol is a <g> placed in an SVG by coordinates. A wire carrying
// current gets the class fcu-live: drawn in the "data" colour with dashes that drift along it, at a speed
// the caller sets from the current (--flow, seconds per cycle).

/** A wire through points. live: current is flowing in it. */
export function Wire({ points, live = false, speed = 1.2 }) {
  return <polyline className={live ? 'fcu-wire fcu-live' : 'fcu-wire'} points={points.map(p => p.join(',')).join(' ')} style={live ? { '--flow': `${speed}s` } : undefined} />
}

/** A battery (one cell): the long plate is +, the short thick plate is −. Vertical, centred on (x, y). */
export function Cell({ x, y, label = '12 V' }) {
  return <g className="fcu-sym">
    <line x1={x} y1={y - 26} x2={x} y2={y - 6} />
    <line x1={x - 16} y1={y - 6} x2={x + 16} y2={y - 6} className="fcu-plate" />
    <line x1={x - 8} y1={y + 6} x2={x + 8} y2={y + 6} className="fcu-plate fcu-thick" />
    <line x1={x} y1={y + 6} x2={x} y2={y + 26} />
    <text x={x + 20} y={y - 10} className="fcu-sym-small">+</text>
    <text x={x + 20} y={y + 14} className="fcu-sym-small">−</text>
    <text x={x - 22} y={y + 4} textAnchor="end" className="fcu-sym-label">{label}</text>
  </g>
}

/** A switch between (x1, y) and (x2, y). Open: the blade is lifted. */
export function Switch({ x1, x2, y, closed, label }) {
  const len = x2 - x1
  const tipY = closed ? y : y - len * 0.45
  const tipX = closed ? x2 : x1 + len * 0.9
  return <g className="fcu-sym">
    <circle cx={x1} cy={y} r={3} className="fcu-terminal" />
    <circle cx={x2} cy={y} r={3} className="fcu-terminal" />
    <line x1={x1} y1={y} x2={tipX} y2={tipY} className={closed ? 'fcu-blade fcu-closed' : 'fcu-blade'} />
    {label && <text x={(x1 + x2) / 2} y={y + 20} textAnchor="middle" className="fcu-sym-label">{label}</text>}
  </g>
}

/** A resistor: a zigzag between (x1, y) and (x2, y), with leads. */
export function Resistor({ x1, x2, y, label, live = false, speed }) {
  const lead = Math.min(14, (x2 - x1) * 0.15)
  const a = x1 + lead, b = x2 - lead, n = 8
  const pts = [[x1, y], [a, y]]
  for (let i = 0; i < n; i++) pts.push([a + ((b - a) * (i + 0.5)) / n, y + (i % 2 ? 7 : -7)])
  pts.push([b, y], [x2, y])
  return <g className="fcu-sym">
    <polyline points={pts.map(p => p.join(',')).join(' ')} className={live ? 'fcu-wire fcu-live fcu-zig' : 'fcu-zig'} style={live ? { '--flow': `${speed}s` } : undefined} />
    {label && <text x={(x1 + x2) / 2} y={y - 14} textAnchor="middle" className="fcu-sym-label">{label}</text>}
  </g>
}

/** A coil (an inductor: wire wound into turns) between (x1, y) and (x2, y). magnet: it is magnetised now. */
export function Coil({ x1, x2, y, label, magnet = false }) {
  const turns = 4, lead = 8, w = (x2 - x1 - 2 * lead) / turns
  let d = `M${x1},${y} L${x1 + lead},${y}`
  for (let i = 0; i < turns; i++) d += ` a${w / 2},${w / 2} 0 0 1 ${w},0`
  d += ` L${x2},${y}`
  return <g className="fcu-sym">
    {magnet && <rect x={x1 + lead - 4} y={y - w / 2 - 10} width={x2 - x1 - 2 * lead + 8} height={w / 2 + 14} rx={6} className="fcu-field" />}
    <path d={d} className={magnet ? 'fcu-coil fcu-magnet' : 'fcu-coil'} />
    <line x1={x1 + lead} y1={y + 6} x2={x2 - lead} y2={y + 6} className="fcu-core" />
    {label && <text x={(x1 + x2) / 2} y={y + 24} textAnchor="middle" className="fcu-sym-label">{label}</text>}
  </g>
}

/** Earth (ground): the connection to the ground, which carried the return half of a telegraph loop. */
export function Ground({ x, y }) {
  return <g className="fcu-sym">
    <line x1={x} y1={y - 10} x2={x} y2={y} />
    <line x1={x - 14} y1={y} x2={x + 14} y2={y} />
    <line x1={x - 9} y1={y + 5} x2={x + 9} y2={y + 5} />
    <line x1={x - 4} y1={y + 10} x2={x + 4} y2={y + 10} />
  </g>
}

/** An ammeter: measures the current through it. */
export function Ammeter({ x, y, value }) {
  return <g className="fcu-sym">
    <circle cx={x} cy={y} r={14} className="fcu-meter" />
    <text x={x} y={y + 5} textAnchor="middle" className="fcu-sym-letter">A</text>
    {value !== undefined && <text x={x} y={y - 22} textAnchor="middle" className="fcu-sym-value">{value}</text>}
  </g>
}

/** A lamp: a circle with a cross. on: it glows. */
export function Lamp({ x, y, on, r = 14 }) {
  const k = r * 0.7
  return <g className="fcu-sym">
    {on && <circle cx={x} cy={y} r={r * 2.2} className="fcu-glow" />}
    <circle cx={x} cy={y} r={r} className={on ? 'fcu-lamp fcu-lit' : 'fcu-lamp'} />
    <line x1={x - k} y1={y - k} x2={x + k} y2={y + k} />
    <line x1={x - k} y1={y + k} x2={x + k} y2={y - k} />
  </g>
}

/** A dashed line from a coil to the contacts its magnet works: the mechanical link of a relay. */
export function Link({ x1, y1, x2, y2, on }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} className={on ? 'fcu-link fcu-on' : 'fcu-link'} />
}
