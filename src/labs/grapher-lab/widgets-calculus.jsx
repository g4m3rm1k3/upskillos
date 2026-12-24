// Widgets for the calculus modules: small SVG plots the learner steps through by hand.
import { useState } from 'react'
import { fmtNumber } from './values.jsx'

const round = (v, d = 6) => Number(v.toPrecision(d))

/** A world window drawn into a W × H SVG: map functions and a curve path. */
function frame(xmin, xmax, ymin, ymax, W = 420, H = 210) {
  const X = x => 10 + (x - xmin) / (xmax - xmin) * (W - 20)
  const Y = y => 10 + (ymax - y) / (ymax - ymin) * (H - 20)
  const curve = f => {
    let d = '', pen = false
    for (let i = 0; i <= 400; i++) {
      const x = xmin + (xmax - xmin) * i / 400, y = f(x)
      if (!Number.isFinite(y) || y > ymax + 50 || y < ymin - 50) { pen = false; continue }
      d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`
      pen = true
    }
    return d
  }
  const lineThrough = (x0, y0, m) => ({ x1: X(xmin), y1: Y(y0 + m * (xmin - x0)), x2: X(xmax), y2: Y(y0 + m * (xmax - x0)) })
  return { W, H, X, Y, curve, lineThrough }
}

function Axes({ F, xmin, xmax, ymin, ymax }) {
  return <>
    {ymin < 0 && ymax > 0 && <line x1={F.X(xmin)} x2={F.X(xmax)} y1={F.Y(0)} y2={F.Y(0)} className="gr-axis" />}
    {xmin < 0 && xmax > 0 && <line x1={F.X(0)} x2={F.X(0)} y1={F.Y(ymin)} y2={F.Y(ymax)} className="gr-axis" />}
  </>
}

const DIFF_FUNCTIONS = [['3x + 1', x => 3 * x + 1], ['x²', x => x * x], ['x³', x => x ** 3], ['2ˣ', x => 2 ** x]]

/** A table with first and second differences. */
export function Differences() {
  const [which, setWhich] = useState(1)
  const f = DIFF_FUNCTIONS[which][1]
  const xs = [0, 1, 2, 3, 4, 5], ys = xs.map(f)
  const d1 = ys.slice(1).map((y, i) => y - ys[i]), d2 = d1.slice(1).map((d, i) => d - d1[i])
  const row = (label, values, offset) => <tr><th scope="row">{label}</th>{xs.map((_, i) => { const v = values[i - offset]; return <td key={i}>{i >= offset && v !== undefined ? fmtNumber(v) : ''}</td> })}</tr>
  return <div className="gr-widget">
    <div className="gr-widget-bar" role="group" aria-label="Function">
      {DIFF_FUNCTIONS.map(([name], i) => <button key={name} type="button" aria-pressed={i === which} onClick={() => setWhich(i)}>f(x) = {name}</button>)}
    </div>
    <div className="gr-table-wrap"><table className="gr-trace">
      <caption>Differences sit between the values they come from (step Δx = 1)</caption>
      <tbody>{row('x', xs, 0)}{row('f(x)', ys, 0)}{row('Δf', d1, 1)}{row('Δ²f', d2, 2)}</tbody>
    </table></div>
    <p className="gr-muted">{['Every Δf is 3: a straight line climbs by its slope each step.', 'Δf grows by 2 each time: the curve steepens steadily, and Δ²f is constant.', 'Even Δ²f grows. A cubic needs three rounds of differences before they settle (all 6).', 'Δf is the same list as f itself: 2ˣ grows at a rate equal to its own size.'][which]}</p>
  </div>
}

/** Bisection on x² − 2 over [1, 2], one halving per click. */
export function Bisection() {
  const [n, setN] = useState(0)
  const f = x => x * x - 2
  let a = 1, b = 2
  const rows = []
  for (let i = 0; i < n; i++) {
    const m = (a + b) / 2
    rows.push([i + 1, a, b, m, f(m)])
    if (f(a) * f(m) <= 0) b = m
    else a = m
  }
  const F = frame(0.8, 2.2, -1.5, 3)
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <button type="button" onClick={() => setN(k => Math.min(k + 1, 30))}>Halve the interval</button>
      <button type="button" onClick={() => setN(0)} disabled={n === 0}>Start again</button>
      <span role="status">After {n} halvings: [{round(a, 10)}, {round(b, 10)}], width {fmtNumber(round(b - a, 3))}</span>
    </div>
    <svg viewBox={`0 0 ${F.W} ${F.H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`x squared minus 2, with the interval from ${round(a, 6)} to ${round(b, 6)} shaded`}>
      <rect x={F.X(a)} y={10} width={Math.max(F.X(b) - F.X(a), 1.5)} height={F.H - 20} className="gr-band" />
      <Axes F={F} xmin={0.8} xmax={2.2} ymin={-1.5} ymax={3} />
      <path d={F.curve(f)} className="gr-sample-line" />
      <circle cx={F.X(a)} cy={F.Y(f(a))} r={4} className="gr-dot gr-dot-on" /><circle cx={F.X(b)} cy={F.Y(f(b))} r={4} className="gr-dot gr-dot-on" />
      <text x={F.X(Math.SQRT2)} y={F.Y(0) + 16} className="gr-svg-text gr-mid">√2</text>
    </svg>
    {rows.length > 0 && <div className="gr-table-wrap"><table className="gr-trace">
      <thead><tr><th scope="col">step</th><th scope="col">a</th><th scope="col">b</th><th scope="col">m</th><th scope="col">f(m)</th><th scope="col">keep</th></tr></thead>
      <tbody>{rows.slice(-5).map(([i, ra, rb, m, fm]) => <tr key={i}><td>{i}</td><td>{round(ra, 10)}</td><td>{round(rb, 10)}</td><td>{round(m, 10)}</td><td>{round(fm, 4)}</td><td>{f(ra) * fm <= 0 ? 'left [a, m]' : 'right [m, b]'}</td></tr>)}</tbody>
    </table></div>}
  </div>
}

const CUBIC = x => x ** 3 / 8 - 1.5 * x
const CUBIC_SLOPE = x => 3 * x * x / 8 - 1.5

/** The secant through a and a + h, as h shrinks. */
export function Secant() {
  const [a, setA] = useState(1)
  const [power, setPower] = useState(-0.5)
  const h = round(10 ** power, 3)
  const m = (CUBIC(a + h) - CUBIC(a)) / h
  const F = frame(-6, 6, -6, 6)
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>a = <strong className="gr-v-number">{a}</strong><input type="range" min="-5" max="5" step="0.5" value={a} onChange={e => setA(Number(e.target.value))} aria-label="The point a" /></label>
      <label>h = <strong className="gr-v-number">{h}</strong><input type="range" min="-4" max="0.6" step="0.05" value={-power} onChange={e => setPower(-Number(e.target.value))} aria-label="Gap h, smaller to the right" /></label>
    </div>
    <svg viewBox={`0 0 ${F.W} ${F.H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`The secant from x = ${a} to ${round(a + h)}, slope ${round(m, 5)}`}>
      <Axes F={F} xmin={-6} xmax={6} ymin={-6} ymax={6} />
      <path d={F.curve(CUBIC)} className="gr-true-curve" />
      <line {...F.lineThrough(a, CUBIC(a), m)} className="gr-sample-line" />
      <circle cx={F.X(a)} cy={F.Y(CUBIC(a))} r={4.5} className="gr-dot gr-dot-on" />
      <circle cx={F.X(a + h)} cy={F.Y(CUBIC(a + h))} r={3.5} className="gr-dot" />
    </svg>
    <dl className="gr-readout gr-readout-row">
      <div><dt>secant slope</dt><dd>{round(m, 7)}</dd></div>
      <div><dt>true slope at a</dt><dd>{round(CUBIC_SLOPE(a), 7)}</dd></div>
      <div><dt>error</dt><dd>{fmtNumber(round(Math.abs(m - CUBIC_SLOPE(a)), 2))}</dd></div>
    </dl>
    <p className="gr-muted">f(x) = x³/8 − 3x/2. Drag h to the right: the second point slides into the first, the line settles, and the error shrinks in step with h.</p>
  </div>
}

/** Newton's method on x³/8 − 3x/2, one tangent per click. */
export function Newton() {
  const [start, setStart] = useState(5)
  const [n, setN] = useState(0)
  const xs = [start]
  for (let i = 0; i < n; i++) { const x = xs[i]; xs.push(x - CUBIC(x) / CUBIC_SLOPE(x)) }
  const F = frame(-8, 8, -8, 8)
  const shown = xs.slice(0, n + 1)
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>start x₀ = <strong className="gr-v-number">{start}</strong><input type="range" min="-7" max="7" step="0.1" value={start} onChange={e => { setStart(Number(e.target.value)); setN(0) }} aria-label="Starting guess" /></label>
      <button type="button" onClick={() => setN(k => Math.min(k + 1, 12))}>Next tangent</button>
      <button type="button" onClick={() => setN(0)} disabled={n === 0}>Start again</button>
    </div>
    <svg viewBox={`0 0 ${F.W} ${F.H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`Newton's method from ${start}: ${shown.map(x => round(x, 5)).join(', ')}`}>
      <Axes F={F} xmin={-8} xmax={8} ymin={-8} ymax={8} />
      <path d={F.curve(CUBIC)} className="gr-true-curve" />
      {shown.slice(0, n).map((x, i) => Number.isFinite(xs[i + 1]) && <g key={i}>
        <line x1={F.X(x)} x2={F.X(x)} y1={F.Y(0)} y2={F.Y(CUBIC(x))} className="gr-map-line" />
        <line x1={F.X(x)} y1={F.Y(CUBIC(x))} x2={F.X(xs[i + 1])} y2={F.Y(0)} className="gr-sample-line" />
      </g>)}
      {shown.filter(Number.isFinite).map((x, i) => <circle key={i} cx={F.X(x)} cy={F.Y(0)} r={3.5} className={i === n ? 'gr-dot gr-dot-on' : 'gr-dot'} />)}
    </svg>
    <p className="gr-pv-step" role="status">{shown.map((x, i) => <span key={i}>x{i} = {Number.isFinite(x) ? round(x, 12) : 'no value'}{i < n ? ',  ' : ''}</span>)}</p>
    <p className="gr-muted">Try a start near ±2, where the tangent is almost flat: the next guess shoots far away, or to a different root.</p>
  </div>
}
