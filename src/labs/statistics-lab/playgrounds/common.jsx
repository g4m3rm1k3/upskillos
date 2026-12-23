// Pieces every playground uses: the stat read-out, the live Python panel and the draggable dot plot.
import { useState } from 'react'
import { CodeView, Output } from '../Code.jsx'
import { Tex } from '../Study.jsx'
import { runPython } from '../python.js'
import { XAxis, keyNudge, padded, scale, useSvgPoint } from '../chart.jsx'
import { fmt } from '../stats.js'

/** A playground page: the picture and its live code on the left, the read-outs and tasks beside it. */
export function Layout({ stage, side, code }) {
  return <div className="st-play">
    <div>{stage}{code}</div>
    <div className="st-play-side">{side}</div>
  </div>
}

/** stats: [[label, value, tone?]] — tone is 'mean', 'median', 'spread' or 'fit', matching the picture's colours. */
export function Readout({ stats }) {
  return <div className="st-readout">{stats.map(([label, value, tone]) => <div key={label} className={`st-stat ${tone ? `st-${tone}` : ''}`}><span>{label}</span><strong>{typeof value === 'number' ? fmt(value) : value}</strong></div>)}</div>
}

/** The formula with today's numbers in it. */
export function Formula({ title = 'The formula, with these numbers', tex, children }) {
  return <div className="st-formula"><div className="st-eyebrow">{title}</div>{tex && <Tex display>{tex}</Tex>}{children}</div>
}

/**
 * The Python for exactly what the picture shows. Run it to see pandas print the same numbers.
 * Editing a point changes the code; the last run's output stays until the next run.
 */
export function LiveCode({ code, note = 'This is the Python for what the picture shows right now. Run it: pandas prints the same numbers.' }) {
  const [result, setResult] = useState(null)
  const [ranCode, setRanCode] = useState(null)
  const [running, setRunning] = useState(false)
  const go = async () => {
    setRunning(true)
    try { setResult(await runPython(code)); setRanCode(code) } finally { setRunning(false) }
  }
  return <section className="st-card st-compact">
    <div className="st-section-title"><div className="st-eyebrow">Live code</div><span className="st-badge">{/scipy/.test(code) ? 'Python · scipy' : 'Python · pandas'}</span></div>
    <p className="st-muted">{note}</p>
    <CodeView code={code} label="Python for the current picture" />
    <div className="st-actions"><button type="button" className="st-primary" disabled={running} onClick={go}>▶ {running ? 'Running…' : 'Run in Python'}</button>
      {result && ranCode !== code && <span className="st-status-line">The picture has changed since this run.</span>}</div>
    {(running || result) && <div style={{ marginTop: 12 }}><Output result={result} running={running} /></div>}
  </section>
}

/** A list of numbers written as Python. */
export const pyList = xs => `[${xs.map(x => fmt(x, 2)).join(', ')}]`

/**
 * A dot plot you can edit: drag a dot along the axis, click empty space to add one, select a dot and
 * press Delete to remove it. Arrow keys move the focused dot (Shift for bigger steps).
 * `marks(x, height)` draws extra layers (mean, median, boxes) behind the dots.
 */
export function DotPlot({ values, onChange, domain, label, step = 0.5, minCount = 1, maxCount = 40, marks, flag = () => false, width = 640, height = 220 }) {
  const { svg, toSvg, drag } = useSvgPoint()
  const [active, setActive] = useState(null)
  const [lo, hi] = domain ?? padded(values, 0.15)
  const left = 24, right = width - 24, axisY = height - 46
  const x = scale([lo, hi], [left, right])
  const snap = v => Math.min(hi, Math.max(lo, Math.round(v / step) * step))
  // Stack dots that would overlap, like a dot plot drawn by hand.
  const radius = 7, levels = [], ys = values.map((v, i) => {
    let level = 0
    while (levels[level]?.some(w => Math.abs(x(w) - x(v)) < radius * 1.9)) level++
    ;(levels[level] ??= []).push(v)
    return axisY - 12 - level * radius * 1.9
  })
  const set = (i, v) => onChange(values.map((w, j) => (j === i ? snap(v) : w)))
  const add = event => { if (values.length < maxCount) { const p = toSvg(event); if (p.y < axisY + 6) onChange([...values, snap(x.invert(p.x))]) } }
  const remove = i => { if (values.length > minCount) { onChange(values.filter((_, j) => j !== i)); setActive(null) } }
  return <svg ref={svg} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={`Dot plot of ${label}: ${values.length} values. Click empty space to add a value; focus a dot and use the arrow keys to move it, Delete to remove it.`} onPointerDown={add}>
    <rect x={0} y={0} width={width} height={height} fill="transparent" />
    {marks?.(x, axisY)}
    <XAxis x={x} y={axisY} lo={lo} hi={hi} label={label} />
    {values.map((v, i) => <circle key={i} className={`st-dot ${active === i ? 'st-active' : ''} ${flag(v) ? 'st-out' : ''}`} cx={x(v)} cy={ys[i]} r={radius} tabIndex={0}
      aria-label={`${label} ${fmt(v)}`}
      onFocus={() => setActive(i)} onBlur={() => setActive(a => (a === i ? null : a))}
      onKeyDown={event => { if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); remove(i) } else keyNudge(step, d => set(i, v + d))(event) }}
      {...drag(p => set(i, x.invert(p.x)))} />)}
  </svg>
}
