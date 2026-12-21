// Drawing helpers for the playgrounds: linear scales, "nice" ticks, axes, and dragging in SVG units.
import { useRef } from 'react'
import { fmt } from './stats.js'

export function scale([d0, d1], [r0, r1]) {
  const f = v => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0)
  f.invert = p => d0 + ((p - r0) / (r1 - r0 || 1)) * (d1 - d0)
  return f
}

/** About `count` round tick values covering [lo, hi]. */
export function ticks(lo, hi, count = 6) {
  if (!(hi > lo)) return [lo]
  const raw = (hi - lo) / count, mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw)
  const out = []
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Number(v.toFixed(10)))
  return out
}

/** A domain around the values with some room either side. */
export function padded(values, room = 0.08, min) {
  const lo = Math.min(...values), hi = Math.max(...values), pad = (hi - lo || Math.abs(hi) || 1) * room
  return [min !== undefined ? Math.max(min, lo - pad) : lo - pad, hi + pad]
}

export function XAxis({ x, y, lo, hi, label, count = 6, digits = 2 }) {
  return <g className="st-axis">
    <line x1={x(lo)} x2={x(hi)} y1={y} y2={y} />
    {ticks(lo, hi, count).map(t => <g key={t} transform={`translate(${x(t)},${y})`}><line y2={5} /><text y={17} textAnchor="middle">{fmt(t, digits)}</text></g>)}
    {label && <text className="st-label" x={(x(lo) + x(hi)) / 2} y={y + 34} textAnchor="middle">{label}</text>}
  </g>
}

export function YAxis({ y, x, lo, hi, label, count = 5, digits = 2, grid, width }) {
  return <g className="st-axis">
    <line x1={x} x2={x} y1={y(lo)} y2={y(hi)} />
    {ticks(lo, hi, count).map(t => <g key={t} transform={`translate(${x},${y(t)})`}>
      {grid && <line className="st-gridline" x2={width} />}<line x2={-5} /><text x={-8} dy="0.32em" textAnchor="end">{fmt(t, digits)}</text></g>)}
    {label && <text className="st-label" transform={`translate(${x - 42},${(y(lo) + y(hi)) / 2}) rotate(-90)`} textAnchor="middle">{label}</text>}
  </g>
}

/**
 * Dragging inside an SVG: returns props for a draggable mark. `onDrag(point)` gets the pointer in the
 * SVG's own units (its viewBox), whatever size the picture is drawn at.
 */
export function useSvgPoint() {
  const svg = useRef(null)
  const toSvg = event => {
    const el = svg.current
    if (!el) return { x: 0, y: 0 }
    const p = el.createSVGPoint(); p.x = event.clientX; p.y = event.clientY
    const m = el.getScreenCTM()
    return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }
  }
  const drag = (onDrag, onEnd) => ({
    onPointerDown: event => {
      event.preventDefault(); event.stopPropagation()
      event.currentTarget.setPointerCapture?.(event.pointerId)
      const move = e => onDrag(toSvg(e))
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); onEnd?.() }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
    },
  })
  return { svg, toSvg, drag }
}

/** Arrow keys move a focused mark: a keyboard way to drag. */
export const keyNudge = (step, onMove) => event => {
  const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[event.key]
  if (d === undefined) return
  event.preventDefault()
  onMove(event.shiftKey ? d * 10 : d)
}
