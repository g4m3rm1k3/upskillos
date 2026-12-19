import { useRef, useState } from 'react'
import { Columns, Stat, Tabs } from '../../../components/viz/PagedViz.jsx'
import { CURVES, nearestU, tangentAt } from './implicitCurves.js'

const W = 580, H = 340
const SAMPLES = Array.from({ length: 601 }, (_, i) => i / 600)
const round = value => Number(value.toFixed(3)) + 0   // + 0 turns −0 into 0

const slopeText = tangent => ({
  slope: () => `${round(tangent.slope)}`,
  vertical: () => 'none: Fy is 0, so the tangent is vertical',
  none: () => 'not settled: Fx and Fy are both 0, the curve crosses itself here',
})[tangent.kind]()

/** The curve, the tangent at one point of it, and the axes. One unit is equally long both ways, so slopes look right. */
function CurvePlot({ curve, point, tangent, onPick }) {
  const svgRef = useRef(null)
  const unit = H / 2 / curve.halfHeight
  const toX = x => W / 2 + x * unit
  const toY = y => H / 2 - y * unit
  const pick = event => {
    const box = svgRef.current.getBoundingClientRect()
    onPick([((event.clientX - box.left) * W / box.width - W / 2) / unit, (H / 2 - (event.clientY - box.top) * H / box.height) / unit])
  }
  const path = SAMPLES.map(curve.at).map(([x, y], i) => `${i ? 'L' : 'M'}${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`).join('')
  const step = curve.halfHeight > 3 ? 2 : curve.halfHeight > 1 ? 1 : 0.5
  const ticks = half => Array.from({ length: 2 * Math.floor(half / step) + 1 }, (_, i) => (i - Math.floor(half / step)) * step)
  const [px, py] = [toX(point[0]), toY(point[1])]
  const [dx, dy] = tangent.direction ?? [0, 0]
  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full cursor-pointer touch-none select-none" role="img"
      aria-label={`The curve ${curve.equation} with its tangent at (${round(point[0])}, ${round(point[1])})`}
      onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); pick(event) }}
      onPointerMove={event => { if (event.buttons) pick(event) }}>
      {ticks(W / 2 / unit).map(x => (
        <g key={`x${x}`}>
          <line x1={toX(x)} x2={toX(x)} y1={0} y2={H} stroke="var(--app-line)" strokeWidth={x ? 0.5 : 1.5} />
          {x !== 0 && <text x={toX(x)} y={H / 2 + 14} fontSize="11" textAnchor="middle" fill="var(--app-muted)">{x}</text>}
        </g>
      ))}
      {ticks(curve.halfHeight).map(y => (
        <g key={`y${y}`}>
          <line x1={0} x2={W} y1={toY(y)} y2={toY(y)} stroke="var(--app-line)" strokeWidth={y ? 0.5 : 1.5} />
          {y !== 0 && <text x={W / 2 - 6} y={toY(y) + 4} fontSize="11" textAnchor="end" fill="var(--app-muted)">{y}</text>}
        </g>
      ))}
      <path d={path} fill="none" stroke="var(--app-accent)" strokeWidth="2.5" />
      <line x1={px - dx * 110} y1={py + dy * 110} x2={px + dx * 110} y2={py - dy * 110} stroke="var(--app-chart-orange)" strokeWidth="2.5" />
      <circle cx={px} cy={py} r="7" fill="var(--app-chart-orange)" stroke="var(--app-panel)" strokeWidth="2" />
    </svg>
  )
}

export default function ImplicitCurveExplorer() {
  const [index, setIndex] = useState(0)
  const [u, setU] = useState(0.1)
  const curve = CURVES[index]
  const point = curve.at(u)
  const tangent = tangentAt(curve, point)
  return (
    <div>
      <Tabs tabs={CURVES.map(({ name }) => name)} active={index} onChange={i => { setIndex(i); setU(0.1) }} />
      <p className="text-sm text-app-text">{curve.equation}. Drag the point along the curve.</p>
      <CurvePlot curve={curve} point={point} tangent={tangent} onPick={target => setU(nearestU(curve, target))} />
      <div className="flex flex-wrap items-center gap-2 my-3 text-xs text-app-muted">
        <label className="flex flex-1 items-center gap-2 min-w-[200px]">Along the curve
          <input type="range" min="0" max="1" step="0.002" value={u} onChange={event => setU(Number(event.target.value))} className="flex-1" />
        </label>
        Go to {curve.marks.map(mark => (
          <button key={mark.label} type="button" onClick={() => setU(mark.u)} className="px-2 py-1 rounded border border-app-line text-app-text">{mark.label}</button>
        ))}
      </div>
      <Columns count={3}>
        <Stat label="Point (x, y)" value={`(${round(point[0])}, ${round(point[1])})`} />
        <Stat label="Fx and Fy there" value={`${round(tangent.fx)} and ${round(tangent.fy)}`} />
        <Stat label="dy/dx = −Fx / Fy" value={slopeText(tangent)} color="orange" />
      </Columns>
      <p className="text-xs text-app-muted">
        Move every term to one side to get F(x, y) = 0. Fx is the derivative of F with y held still, and Fy the derivative with x held still.
        Differentiating F(x, y) = 0 gives Fx + Fy · dy/dx = 0, so dy/dx = −Fx / Fy.
      </p>
    </div>
  )
}
