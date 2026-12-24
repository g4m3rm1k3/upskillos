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

const AREA_F = x => x * x / 4 + 1
const AREA_EXACT = 64 / 12 + 4
const RULES = [['Left', 0], ['Midpoint', 0.5], ['Right', 1], ['Trapezoid', 'trap']]

/** Rectangles (or trapezoids) under x²/4 + 1 on [0, 4]. */
export function Riemann() {
  const [n, setN] = useState(4)
  const [rule, setRule] = useState(0)
  const where = RULES[rule][1], h = 4 / n
  const shapes = Array.from({ length: n }, (_, i) => { const x0 = i * h; return where === 'trap' ? [x0, AREA_F(x0), AREA_F(x0 + h)] : [x0, AREA_F(x0 + where * h), AREA_F(x0 + where * h)] })
  const sum = shapes.reduce((s, [, y0, y1]) => s + (y0 + y1) / 2 * h, 0)
  const F = frame(-0.3, 4.5, -0.4, 5.6)
  return <div className="gr-widget">
    <div className="gr-widget-bar" role="group" aria-label="Rule">
      {RULES.map(([name], i) => <button key={name} type="button" aria-pressed={i === rule} onClick={() => setRule(i)}>{name}</button>)}
      <label>strips n = <strong className="gr-v-number">{n}</strong><input type="range" min="1" max="64" step="1" value={n} onChange={e => setN(Number(e.target.value))} aria-label="Number of strips" /></label>
    </div>
    <svg viewBox={`0 0 ${F.W} ${F.H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`${RULES[rule][0]} sum with ${n} strips: ${round(sum, 6)}`}>
      {shapes.map(([x0, y0, y1], i) => <polygon key={i} points={`${F.X(x0)},${F.Y(0)} ${F.X(x0)},${F.Y(y0)} ${F.X(x0 + h)},${F.Y(y1)} ${F.X(x0 + h)},${F.Y(0)}`} className="gr-strip" />)}
      <Axes F={F} xmin={-0.3} xmax={4.5} ymin={-0.4} ymax={5.6} />
      <path d={F.curve(AREA_F)} className="gr-sample-line" />
    </svg>
    <dl className="gr-readout gr-readout-row">
      <div><dt>estimate</dt><dd>{round(sum, 8)}</dd></div>
      <div><dt>exact</dt><dd>{round(AREA_EXACT, 8)}</dd></div>
      <div><dt>error</dt><dd>{fmtNumber(round(sum - AREA_EXACT, 3))}</dd></div>
    </dl>
    <p className="gr-muted">f(x) = x²/4 + 1 from 0 to 4; the exact area is 28/3. Double n and watch the error: left and right sums halve it, midpoint and trapezoid quarter it.</p>
  </div>
}

/** Errors of four rules for the integral of sin from 0 to π (exactly 2). */
export function ErrorTable() {
  const f = Math.sin, a = 0, b = Math.PI
  const left = n => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + i * h); return s * h }
  const mid = n => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return s * h }
  const trap = n => { const h = (b - a) / n; let s = (f(a) + f(b)) / 2; for (let i = 1; i < n; i++) s += f(a + i * h); return s * h }
  const simp = n => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3 }
  const rules = [['Left', left], ['Midpoint', mid], ['Trapezoid', trap], ['Simpson', simp]]
  const ns = [4, 8, 16, 32, 64]
  const err = (rule, n) => Math.abs(rule(n) - 2)
  return <div className="gr-widget">
    <div className="gr-table-wrap"><table className="gr-trace">
      <caption>Error of each rule for ∫₀^π sin x dx = 2. The last row is how many times smaller the error got when n doubled.</caption>
      <thead><tr><th scope="col">n</th>{rules.map(([name]) => <th key={name} scope="col">{name}</th>)}</tr></thead>
      <tbody>
        {ns.map(n => <tr key={n}><td>{n}</td>{rules.map(([name, rule]) => <td key={name}>{fmtNumber(round(err(rule, n), 3))}</td>)}</tr>)}
        <tr><th scope="row">÷ per doubling</th>{rules.map(([name, rule]) => <td key={name}><strong>{round(err(rule, 32) / err(rule, 64), 3)}</strong></td>)}</tr>
      </tbody>
    </table></div>
    <p className="gr-muted">Left sums: ÷2 (error like 1/n). Midpoint and trapezoid: ÷4 (1/n²), and the trapezoid error is about twice the midpoint error. Simpson: ÷16 (1/n⁴).</p>
  </div>
}

/** The area under cos from 0 to x, and the graph of that area against x. */
export function AreaFunction() {
  const [x, setX] = useState(1)
  const f = Math.cos, A = Math.sin
  const top = frame(-0.2, 6.5, -1.3, 1.3, 420, 130), bottom = frame(-0.2, 6.5, -1.3, 1.3, 420, 130)
  const shade = () => { let d = `M${top.X(0)},${top.Y(0)}`; for (let i = 0; i <= 80; i++) { const t = x * i / 80; d += `L${top.X(t)},${top.Y(f(t))}` } return d + `L${top.X(x)},${top.Y(0)}Z` }
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>x = <strong className="gr-v-number">{x}</strong><input type="range" min="0" max="6.2" step="0.05" value={x} onChange={e => setX(Number(e.target.value))} aria-label="End of the area" /></label></div>
    <svg viewBox="0 0 420 130" className="gr-mini-plot gr-wide" role="img" aria-label={`Area under cos from 0 to ${x}`}>
      <path d={shade()} className="gr-strip" />
      <Axes F={top} xmin={-0.2} xmax={6.5} ymin={-1.3} ymax={1.3} />
      <path d={top.curve(f)} className="gr-sample-line" />
      <text x={12} y={18} className="gr-svg-text">f(t) = cos t</text>
    </svg>
    <svg viewBox="0 0 420 130" className="gr-mini-plot gr-wide" role="img" aria-label={`Area function at ${x}: ${round(A(x), 4)}, slope ${round(f(x), 4)}`}>
      <Axes F={bottom} xmin={-0.2} xmax={6.5} ymin={-1.3} ymax={1.3} />
      <path d={bottom.curve(A)} className="gr-true-curve" />
      <line x1={bottom.X(x - 0.8)} y1={bottom.Y(A(x) - 0.8 * f(x))} x2={bottom.X(x + 0.8)} y2={bottom.Y(A(x) + 0.8 * f(x))} className="gr-map-line" />
      <circle cx={bottom.X(x)} cy={bottom.Y(A(x))} r={4.5} className="gr-dot gr-dot-on" />
      <text x={12} y={18} className="gr-svg-text">A(x) = area from 0 to x</text>
    </svg>
    <dl className="gr-readout gr-readout-row">
      <div><dt>area A(x)</dt><dd>{round(A(x), 6)}</dd></div>
      <div><dt>slope of A at x</dt><dd>{round(f(x), 6)}</dd></div>
      <div><dt>f(x) = cos x</dt><dd>{round(f(x), 6)}</dd></div>
    </dl>
    <p className="gr-muted">Past π/2 the curve dips below the axis: negative area is added and A starts to fall. The slope of A is always the height of f.</p>
  </div>
}

const PARAMETRIC = [
  ['Circle', t => 4 * Math.cos(t), t => 4 * Math.sin(t), 2 * Math.PI, 'x = 4cos t, y = 4sin t'],
  ['Ellipse', t => 5 * Math.cos(t), t => 2 * Math.sin(t), 2 * Math.PI, 'x = 5cos t, y = 2sin t'],
  ['Lissajous', t => 4 * Math.sin(3 * t), t => 4 * Math.sin(2 * t), 2 * Math.PI, 'x = 4sin 3t, y = 4sin 2t'],
  ['Spiral', t => t * Math.cos(t) / 3, t => t * Math.sin(t) / 3, 6 * Math.PI, 'x = (t cos t)/3, y = (t sin t)/3'],
]

/** A point moving along a parametric curve as t grows. */
export function Parametric() {
  const [which, setWhich] = useState(0)
  const [share, setShare] = useState(0.3)
  const [, fx, fy, t1, label] = PARAMETRIC[which]
  const t = share * t1
  const F = frame(-7, 7, -6, 6)
  let d = ''
  for (let i = 0; i <= 300; i++) { const s = t * i / 300; d += `${i ? 'L' : 'M'}${F.X(fx(s)).toFixed(1)},${F.Y(fy(s)).toFixed(1)}` }
  let full = ''
  for (let i = 0; i <= 400; i++) { const s = t1 * i / 400; full += `${i ? 'L' : 'M'}${F.X(fx(s)).toFixed(1)},${F.Y(fy(s)).toFixed(1)}` }
  return <div className="gr-widget">
    <div className="gr-widget-bar" role="group" aria-label="Curve">
      {PARAMETRIC.map(([name], i) => <button key={name} type="button" aria-pressed={i === which} onClick={() => setWhich(i)}>{name}</button>)}
      <label>t = <strong className="gr-v-number">{round(t, 3)}</strong><input type="range" min="0" max="1" step="0.005" value={share} onChange={e => setShare(Number(e.target.value))} aria-label="Time t" /></label>
    </div>
    <svg viewBox={`0 0 ${F.W} ${F.H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`${label}, at t = ${round(t, 3)} the point is (${round(fx(t), 3)}, ${round(fy(t), 3)})`}>
      <Axes F={F} xmin={-7} xmax={7} ymin={-6} ymax={6} />
      <path d={full} className="gr-true-curve" />
      <path d={d} className="gr-sample-line" />
      <circle cx={F.X(fx(t))} cy={F.Y(fy(t))} r={5} className="gr-dot gr-dot-on" />
    </svg>
    <p className="gr-pv-step" role="status">{label}: at t = {round(t, 3)} the point is ({round(fx(t), 4)}, {round(fy(t), 4)})</p>
  </div>
}

/** A point given by distance and angle. */
export function PolarPoint() {
  const [r, setR] = useState(3)
  const [theta, setTheta] = useState(0.8)
  const F = frame(-5, 5, -4.4, 4.4, 420, 370)
  const [x, y] = [r * Math.cos(theta), r * Math.sin(theta)]
  const arc = () => { let d = ''; for (let i = 0; i <= 40; i++) { const a = theta * i / 40; d += `${i ? 'L' : 'M'}${F.X(0.8 * Math.cos(a))},${F.Y(0.8 * Math.sin(a))}` } return d }
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>r = <strong className="gr-v-number">{r}</strong><input type="range" min="-4" max="4" step="0.1" value={r} onChange={e => setR(Number(e.target.value))} aria-label="Distance r" /></label>
      <label>θ = <strong className="gr-v-number">{theta}</strong><input type="range" min="0" max="6.28" step="0.02" value={theta} onChange={e => setTheta(Number(e.target.value))} aria-label="Angle theta in radians" /></label>
    </div>
    <svg viewBox={`0 0 ${F.W} ${F.H}`} className="gr-mini-plot" role="img" aria-label={`Polar point r = ${r}, theta = ${theta}: x = ${round(x, 3)}, y = ${round(y, 3)}`}>
      {[1, 2, 3, 4].map(k => <circle key={k} cx={F.X(0)} cy={F.Y(0)} r={F.X(k) - F.X(0)} className="gr-ring" />)}
      <Axes F={F} xmin={-5} xmax={5} ymin={-4.4} ymax={4.4} />
      <path d={arc()} className="gr-map-line" />
      <line x1={F.X(0)} y1={F.Y(0)} x2={F.X(x)} y2={F.Y(y)} className="gr-sample-line" />
      <line x1={F.X(x)} y1={F.Y(0)} x2={F.X(x)} y2={F.Y(y)} className="gr-pixel-ray" />
      <circle cx={F.X(x)} cy={F.Y(y)} r={5.5} className="gr-dot gr-dot-on" />
    </svg>
    <p className="gr-pv-step" role="status">x = r cos θ = {round(x, 4)}, y = r sin θ = {round(y, 4)}{r < 0 ? ' (r is negative, so the point is on the opposite side)' : ''}</p>
  </div>
}

const SIGN_CURVES = [
  ['x² + y² = 16', (x, y) => x * x + y * y - 16, t => [4 * Math.cos(t), 4 * Math.sin(t)]],
  ['x²/25 + y²/9 = 1', (x, y) => x * x / 25 + y * y / 9 - 1, t => [5 * Math.cos(t), 3 * Math.sin(t)]],
  ['y = x²/4 − 3', (x, y) => y - (x * x / 4 - 3), t => [(t - Math.PI) * 2.2, ((t - Math.PI) * 2.2) ** 2 / 4 - 3]],
]

/** The sign of F(x, y) on a grid: the curve runs between the colours. */
export function SignGrid() {
  const [which, setWhich] = useState(0)
  const [step, setStep] = useState(1)
  const [showCurve, setShowCurve] = useState(false)
  const [, F, param] = SIGN_CURVES[which]
  const G = frame(-7, 7, -5.5, 5.5)
  const dots = []
  for (let x = -7; x <= 7 + 1e-9; x += step) for (let y = -5.5; y <= 5.5 + 1e-9; y += step) dots.push([x, y, F(x, y) < 0])
  let d = ''
  for (let i = 0; i <= 200; i++) { const [x, y] = param(2 * Math.PI * i / 200); d += `${i ? 'L' : 'M'}${G.X(x).toFixed(1)},${G.Y(y).toFixed(1)}` }
  return <div className="gr-widget">
    <div className="gr-widget-bar" role="group" aria-label="Equation">
      {SIGN_CURVES.map(([name], i) => <button key={name} type="button" aria-pressed={i === which} onClick={() => setWhich(i)}>{name}</button>)}
    </div>
    <div className="gr-widget-bar">
      <label>grid spacing <strong className="gr-v-number">{step}</strong><input type="range" min="0.25" max="1.5" step="0.25" value={step} onChange={e => setStep(Number(e.target.value))} aria-label="Grid spacing" /></label>
      <label><input type="checkbox" checked={showCurve} onChange={e => setShowCurve(e.target.checked)} /> show the curve</label>
    </div>
    <svg viewBox={`0 0 ${G.W} ${G.H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`Signs of F for ${SIGN_CURVES[which][0]}`}>
      <Axes F={G} xmin={-7} xmax={7} ymin={-5.5} ymax={5.5} />
      {dots.map(([x, y, neg], i) => <circle key={i} cx={G.X(x)} cy={G.Y(y)} r={step < 0.5 ? 2 : 3.2} className={neg ? 'gr-sign-neg' : 'gr-sign-pos'} />)}
      {showCurve && <path d={d} className="gr-sample-line" />}
    </svg>
    <p className="gr-muted"><span className="gr-sign-key gr-sign-neg-key" /> F &lt; 0 &nbsp; <span className="gr-sign-key gr-sign-pos-key" /> F &gt; 0. Every curve point lies between a blue dot and a red one.</p>
  </div>
}

/** One marching-squares cell with adjustable corner values. */
export function MarchingCell() {
  const [values, setValues] = useState([2, 1, -1.5, -0.5])
  const S = 200, O = 30
  const corners = [[O, O], [O + S, O], [O + S, O + S], [O, O + S]]
  const points = []
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    if ((values[i] < 0) !== (values[j] < 0)) { const t = values[i] / (values[i] - values[j]); points.push([corners[i][0] + t * (corners[j][0] - corners[i][0]), corners[i][1] + t * (corners[j][1] - corners[i][1])]) }
  }
  const names = ['top left', 'top right', 'bottom right', 'bottom left']
  return <div className="gr-widget">
    <div className="gr-cell-layout">
      <div className="gr-cell-sliders">
        {values.map((v, i) => <label key={i}>{names[i]} = <strong className="gr-v-number">{v}</strong><input type="range" min="-3" max="3" step="0.25" value={v} onChange={e => setValues(list => list.map((w, k) => k === i ? Number(e.target.value) : w))} aria-label={`Value of F at the ${names[i]} corner`} /></label>)}
      </div>
      <svg viewBox={`0 0 ${S + 2 * O} ${S + 2 * O}`} className="gr-mini-plot gr-cell-svg" role="img" aria-label={`Cell with ${points.length} crossings and ${Math.floor(points.length / 2)} segments`}>
        <rect x={O} y={O} width={S} height={S} className="gr-cell-square" />
        {points.length >= 2 && <line x1={points[0][0]} y1={points[0][1]} x2={points[1][0]} y2={points[1][1]} className="gr-sample-line gr-thick" />}
        {points.length === 4 && <line x1={points[2][0]} y1={points[2][1]} x2={points[3][0]} y2={points[3][1]} className="gr-sample-line gr-thick" />}
        {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5} className="gr-dot gr-dot-on" />)}
        {corners.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={9} className={values[i] < 0 ? 'gr-sign-neg' : 'gr-sign-pos'} /><text x={x} y={y + (i < 2 ? -14 : 24)} className="gr-svg-text gr-mid">{values[i]}</text></g>)}
      </svg>
    </div>
    <p className="gr-pv-step" role="status">{points.length} crossing{points.length === 1 ? '' : 's'}: {points.length === 0 ? 'no curve in this cell' : points.length === 2 ? 'one segment' : 'a saddle, two segments (paired in order round the square)'}</p>
  </div>
}

const LIMIT_CASES = [
  { label: 'x² near 2', f: x => x * x, a: 2, L: 4, xmin: 0, xmax: 4, ymin: -1, ymax: 9 },
  { label: 'sin(x)/x near 0', f: x => Math.sin(x) / x, a: 0, L: 1, xmin: -4, xmax: 4, ymin: -0.5, ymax: 1.5 },
  { label: 'sign(x) near 0, try L = 1', f: x => Math.sign(x), a: 0, L: 1, xmin: -2, xmax: 2, ymin: -1.6, ymax: 1.6 },
]

/** The ε–δ game: pick a tolerance ε around L, then find a δ around a that keeps f inside it. */
export function EpsilonDelta() {
  const [which, setWhich] = useState(0)
  const [eps, setEps] = useState(0.5)
  const [delta, setDelta] = useState(0.4)
  const c = LIMIT_CASES[which], F = frame(c.xmin, c.xmax, c.ymin, c.ymax)
  // Sample the δ window, skipping x = a itself: a limit ignores the value at a.
  const xs = Array.from({ length: 201 }, (_, i) => c.a - delta + 2 * delta * i / 200).filter(x => x !== c.a)
  const escape = xs.find(x => !(Math.abs(c.f(x) - c.L) < eps))
  const halve = () => { let d = 1; for (let k = 0; k < 30; k++) { const ok = Array.from({ length: 200 }, (_, i) => d * (i + 1) / 200).every(t => Math.abs(c.f(c.a + t) - c.L) < eps && Math.abs(c.f(c.a - t) - c.L) < eps); if (ok) { setDelta(round(d, 4)); return } d /= 2 } setDelta(0.001) }
  const piece = x0 => { let d = '', pen = false; for (let i = 0; i <= 200; i++) { const x = c.a - delta + 2 * delta * i / 200, y = c.f(x); if (!Number.isFinite(y) || x === c.a) { pen = false; continue } d += `${pen ? 'L' : 'M'}${F.X(x).toFixed(1)},${F.Y(y).toFixed(1)}`; pen = true } return d }
  return <div className="gr-widget">
    <div className="gr-widget-bar" role="group" aria-label="Function">
      {LIMIT_CASES.map((item, i) => <button key={item.label} type="button" aria-pressed={i === which} onClick={() => setWhich(i)}>{item.label}</button>)}
    </div>
    <div className="gr-widget-bar">
      <label>ε = <strong className="gr-v-number">{eps}</strong><input type="range" min="0.05" max="1" step="0.05" value={eps} onChange={e => setEps(Number(e.target.value))} aria-label="Epsilon, the tolerance around L" /></label>
      <label>δ = <strong className="gr-v-number">{delta}</strong><input type="range" min="0.01" max="1" step="0.01" value={delta} onChange={e => setDelta(Number(e.target.value))} aria-label="Delta, the window around a" /></label>
      <button type="button" onClick={halve}>Find a δ by halving</button>
    </div>
    <svg viewBox={`0 0 ${F.W} ${F.H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`f near x = ${c.a}. Band L ± ε is ${c.L - eps} to ${c.L + eps}; window a ± δ. ${escape === undefined ? 'Every point stays in the band.' : 'Some points escape the band.'}`}>
      <rect x={10} y={F.Y(c.L + eps)} width={F.W - 20} height={Math.max(F.Y(c.L - eps) - F.Y(c.L + eps), 1)} className="gr-band" />
      <rect x={F.X(c.a - delta)} y={10} width={Math.max(F.X(c.a + delta) - F.X(c.a - delta), 1)} height={F.H - 20} className="gr-strip gr-delta" />
      <Axes F={F} xmin={c.xmin} xmax={c.xmax} ymin={c.ymin} ymax={c.ymax} />
      <path d={F.curve(c.f)} className="gr-true-curve" />
      <path d={piece()} className={escape === undefined ? 'gr-inside' : 'gr-outside'} />
      <circle cx={F.X(c.a)} cy={F.Y(c.L)} r={4.5} className="gr-hole" />
    </svg>
    <p className={escape === undefined ? 'gr-feedback gr-success' : 'gr-feedback'} role="status">{escape === undefined
      ? <>Every x within δ of {c.a} (except {c.a} itself) gives f(x) within ε of {c.L}. This δ wins for this ε.</>
      : <>At x ≈ {round(escape, 4)}, f(x) ≈ {round(c.f(escape), 4)} is not within ε of {c.L}. Shrink δ{which === 2 ? ', or see why no δ can ever work here' : ''}.</>}</p>
    <p className="gr-muted">The limit is L when you can win for <em>every</em> ε, however small. For sign(x) at 0, any window holds points on both sides, at −1 and 1, so a small ε always loses: there is no limit.</p>
  </div>
}
