// Playgrounds for module 5, regression. Each reports its state to the lesson's "predict, then break it"
// tasks. Reused, not rebuilt: every fit is the Data Bench's `regression` (bench/inference.js, checked
// against statsmodels), with its `predict` for both intervals. New here: a line you fit by dragging,
// with its squared misses drawn; confidence and prediction bands with a movable x₀; a residual plot for
// five shapes of data; and the e-bike fleet with predictors switched in and out.
import { useMemo, useState } from 'react'
import { regression } from '../bench/inference.js'
import { normInv } from '../bench/distributions.js'
import { EBIKES } from '../data.js'
import { XAxis, YAxis, keyNudge, scale, useSvgPoint } from '../chart.jsx'
import { fmt, mean, seeded } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'

const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const snap = (v, step) => Math.round(v / step) * step
const signed = (v, d = 3) => `${v < 0 ? '−' : '+'} ${fmt(Math.abs(v), d)}`

// ---------------------------------------------------------------- Fitting a line by eye
// Ten batches: oven temperature (°C) and cure time (min). ȳ = 33, on the handles' 0.5 grid.
export const FIT_X = [150, 160, 170, 180, 190, 200, 210, 220, 230, 240]
export const FIT_Y = [42, 40.5, 37, 36.5, 33, 31, 30.5, 27, 26, 26.5]
const XA = 150, XB = 240, FIT_LO = 10, FIT_HI = 56

/** The learner's line through (150, ya) and (240, yb), against the least-squares line, for points ys. */
export function fitByEye({ ya, yb, ys = FIT_Y }) {
  const best = regression(ys, [FIT_X], ['temp'])
  const slope = (yb - ya) / (XB - XA), at = x => ya + slope * (x - XA)
  const mine = ys.map((y, i) => y - at(FIT_X[i]))
  const sseMine = mine.reduce((a, e) => a + e * e, 0), ybar = mean(ys)
  return { best, slope, intercept: at(0), at, mine, sseMine, ratio: sseMine / best.sse, ybar, flatAtMean: Math.abs(ya - ybar) < 1e-9 && Math.abs(yb - ybar) < 1e-9 }
}

export function FitLinePlay({ tasks, solved, onSolve }) {
  const [ya, setYa] = useState(48)
  const [yb, setYb] = useState(28)
  const [moved, setMoved] = useState({})
  const [squares, setSquares] = useState(true)
  const [showBest, setShowBest] = useState(false)
  const { svg, drag } = useSvgPoint()
  const ys = FIT_Y.map((y, i) => moved[i] ?? y)
  const f = fitByEye({ ya, yb, ys })
  const b = f.best.coefficients
  const state = { ratio: f.ratio, flatAtMean: f.flatAtMean, moved: Object.keys(moved).length, r2: f.best.r2 }
  const W = 640, H = 380, left = 60, right = W - 16, top = 14, axisY = H - 50
  const x = scale([145, 245], [left, right]), y = scale([FIT_LO, FIT_HI], [axisY, top])
  const setHandle = set => v => set(clamp(snap(v, 0.5), FIT_LO, FIT_HI))
  const movePoint = (i, v) => setMoved(m => ({ ...m, [i]: clamp(snap(v, 0.5), FIT_LO, FIT_HI) }))
  const handle = (hx, hy, set, name) => <g className="st-m5-handle">
    <circle cx={x(hx)} cy={y(hy)} r={11} tabIndex={0} role="slider" aria-label={`${name} end of your line: drag up or down, or use the arrow keys`}
      aria-valuemin={FIT_LO} aria-valuemax={FIT_HI} aria-valuenow={hy} onKeyDown={keyNudge(0.5, d => setHandle(set)(hy + d))} {...drag(p => setHandle(set)(y.invert(p.y)))} />
  </g>
  const code = `import numpy as np

temp = np.array(${pyList(FIT_X)})
cure = np.array(${pyList(ys)})${state.moved ? '   # with the points you moved' : ''}

mine = ${fmt(ya, 2)} + ${fmt(f.slope, 4)} * (temp - 150)          # your line
print('your SSE:', round(((cure - mine) ** 2).sum(), 3))

b1, b0 = np.polyfit(temp, cure, 1)                # least squares
resid = cure - (b0 + b1 * temp)
print('least squares:', round(b0, 3), round(b1, 4), ' SSE', round((resid ** 2).sum(), 3))
print('R2:', round(1 - (resid ** 2).sum() / ((cure - cure.mean()) ** 2).sum(), 4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Ten batches of a coating: oven temperature against cure time. Drag the two round handles to fit a line by eye. Each dashed stick is a residual; {squares ? 'each square is that residual squared, and SSE is their total area.' : 'turn the squares on to see SSE as area.'} Drag a data point to move it.</p>
      <svg ref={svg} className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Scatter of cure time against oven temperature with your line from ${fmt(ya, 1)} to ${fmt(yb, 1)} minutes. Your SSE ${fmt(f.sseMine, 2)}, least-squares SSE ${fmt(f.best.sse, 2)}.`}>
        <YAxis y={y} x={left} lo={FIT_LO} hi={FIT_HI} label="cure time (min)" grid width={right - left} digits={0} />
        <XAxis x={x} y={axisY} lo={145} hi={245} label="oven temperature (°C)" digits={0} />
        {squares && FIT_X.map((xv, i) => { const e = f.mine[i], side = Math.abs(y(f.at(xv)) - y(ys[i])); return side > 0.5 && <rect key={i} className="st-m5-square" x={x(xv)} y={Math.min(y(ys[i]), y(f.at(xv)))} width={side} height={side} /> })}
        {FIT_X.map((xv, i) => <line key={i} className="st-m5-resid" x1={x(xv)} x2={x(xv)} y1={y(ys[i])} y2={y(f.at(xv))} />)}
        {showBest && <line className="st-m5-best" x1={x(145)} x2={x(245)} y1={y(b[0].coef + b[1].coef * 145)} y2={y(b[0].coef + b[1].coef * 245)} />}
        <line className="st-m5-mine" x1={x(XA)} x2={x(XB)} y1={y(ya)} y2={y(yb)} />
        {ys.map((v, i) => <circle key={i} className={`st-dot ${moved[i] !== undefined ? 'st-out' : ''}`} cx={x(FIT_X[i])} cy={y(v)} r={6.5} tabIndex={0}
          aria-label={`Batch at ${FIT_X[i]} °C: ${fmt(v, 1)} minutes`} onKeyDown={keyNudge(0.5, d => movePoint(i, v + d))} {...drag(p => movePoint(i, y.invert(p.y)))} />)}
        {handle(XA, ya, setYa, 'Left')}{handle(XB, yb, setYb, 'Right')}
      </svg>
      <div className="st-controls">
        <label><input type="checkbox" checked={squares} onChange={e => setSquares(e.target.checked)} /> show the squares</label>
        <label><input type="checkbox" checked={showBest} onChange={e => setShowBest(e.target.checked)} /> show the least-squares line</label>
        <button type="button" onClick={() => { setYa(snap(f.ybar, 0.5)); setYb(snap(f.ybar, 0.5)) }}>Flat line at ȳ</button>
        <button type="button" onClick={() => setMoved({})} disabled={!state.moved}>Put the points back</button>
      </div>
    </section>}
    code={<LiveCode code={code} note="Your line and the least-squares line, in NumPy. Run it: the SSEs match the read-outs." />}
    side={<>
      <Readout stats={[['your SSE', fmt(f.sseMine, 2), 'spread'], ['least-squares SSE', fmt(f.best.sse, 2), 'fit'], ['yours ÷ best', fmt(f.ratio, 3)], ['R² (least squares)', fmt(f.best.r2, 3), 'fit'], ['your slope', fmt(f.slope, 4)], ['best slope', fmt(b[1].coef, 4), 'fit']]} />
      <Formula title="R², with these numbers" tex={`R^2 = 1 - \\frac{SSE}{SST} = 1 - \\frac{${fmt(f.best.sse, 2)}}{${fmt(f.best.sst, 2)}} = ${fmt(f.best.r2, 3)}`}>
        <p className="st-muted">SST is the SSE of a flat line at ȳ = {fmt(f.ybar, 2)}. The least-squares line is ŷ = {fmt(b[0].coef, 2)} {signed(b[1].coef, 4)}x: every extra 10 °C cuts cure time by about {fmt(Math.abs(b[1].coef) * 10, 1)} minutes.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Confidence and prediction bands
/** n x values from 0 to 10 and errors with mean 0, no trend, and Σe² = n − 2, so the fitted slope is exactly `slope` and s is exactly `noise`. */
export function bandData({ n, slope, noise }) {
  const xs = Array.from({ length: n }, (_, i) => (10 * i) / (n - 1))
  const rand = seeded(17), order = xs.map((_, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).map(p => p[1])
  let e = order.map(k => normInv((k + 0.5) / n))
  const xbar = mean(xs), ebar = mean(e), sxx = xs.reduce((a, v) => a + (v - xbar) ** 2, 0)
  const beta = xs.reduce((a, v, i) => a + (v - xbar) * e[i], 0) / sxx
  e = e.map((v, i) => v - ebar - beta * (xs[i] - xbar))
  const k = Math.sqrt((n - 2) / e.reduce((a, v) => a + v * v, 0))
  return { xs, ys: xs.map((v, i) => 20 + slope * v + noise * k * e[i]) }
}

export function bands({ n, slope, noise, x0 }) {
  const { xs, ys } = bandData({ n, slope, noise })
  const r = regression(ys, [xs], ['x'])
  const at = r.predict([x0])
  const b1 = r.coefficients[1]
  return { xs, ys, r, at, t: b1.t, p: b1.p, ciW: at.mean[1] - at.mean[0], piW: at.obs[1] - at.obs[0], outside: x0 < 0 || x0 > 10 }
}

export function BandsPlay({ tasks, solved, onSolve }) {
  const [n, setN] = useState(10)
  const [slope, setSlope] = useState(0.5)
  const [noise, setNoise] = useState(1.5)
  const [x0, setX0] = useState(5)
  const { svg, drag } = useSvgPoint()
  const b = useMemo(() => bands({ n, slope, noise, x0 }), [n, slope, noise, x0])
  const state = { n, slope, noise, x0, p: b.p, ciW: b.ciW, piW: b.piW }
  const W = 640, H = 360, left = 50, right = W - 16, top = 14, axisY = H - 50
  const grid = Array.from({ length: 81 }, (_, i) => -5 + i * 0.25).map(v => ({ v, ...b.r.predict([v]) }))
  // The y axis fits the prediction band over the whole picture, in steps of 10, so the data fill it.
  const yLo = Math.floor(Math.min(...grid.map(g => g.obs[0]), ...b.ys) / 10) * 10, yHi = Math.ceil(Math.max(...grid.map(g => g.obs[1]), ...b.ys) / 10) * 10
  const x = scale([-5, 15], [left, right]), y = scale([yLo, yHi], [axisY, top])
  const band = (lo, hi) => `M${grid.map(g => `${x(g.v)},${y(lo(g))}`).join(' L')} L${[...grid].reverse().map(g => `${x(g.v)},${y(hi(g))}`).join(' L')} Z`
  const [b0, b1] = b.r.coefficients.map(c => c.coef)
  const clip = 'st-m5-bands-clip'
  const setX = v => setX0(clamp(snap(v, 0.5), -5, 15))
  const code = `import numpy as np
from scipy import stats

x = np.array(${pyList(b.xs)})
y = np.array(${pyList(b.ys)})
fit = stats.linregress(x, y)
print('slope', round(fit.slope, 3), ' t', round(fit.slope / fit.stderr, 3), ' p', round(fit.pvalue, 4))

n, sxx = len(x), ((x - x.mean()) ** 2).sum()
s = np.sqrt(((y - fit.intercept - fit.slope * x) ** 2).sum() / (n - 2))
t_star = stats.t(n - 2).ppf(0.975)
x0 = ${fmt(x0, 2)}
y0 = fit.intercept + fit.slope * x0
h = 1 / n + (x0 - x.mean()) ** 2 / sxx
print('mean at x0:', np.round([y0 - t_star * s * np.sqrt(h), y0 + t_star * s * np.sqrt(h)], 3))
print('one new y: ', np.round([y0 - t_star * s * np.sqrt(1 + h), y0 + t_star * s * np.sqrt(1 + h)], 3))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Points scattered around a true line. The dark band is the 95% confidence interval for the <strong>mean</strong> y at each x; the light band is the 95% prediction interval for <strong>one new</strong> point. Drag the vertical line (or use the slider) to choose x₀.</p>
      <svg ref={svg} className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Fitted line with confidence and prediction bands. At x0 = ${fmt(x0, 1)}: mean interval ${fmt(b.at.mean[0], 2)} to ${fmt(b.at.mean[1], 2)}, prediction interval ${fmt(b.at.obs[0], 2)} to ${fmt(b.at.obs[1], 2)}.`}>
        <defs><clipPath id={clip}><rect x={left} y={top} width={right - left} height={axisY - top} /></clipPath></defs>
        <rect className="st-m5-outside" x={x(-5)} y={top} width={x(0) - x(-5)} height={axisY - top} />
        <rect className="st-m5-outside" x={x(10)} y={top} width={x(15) - x(10)} height={axisY - top} />
        <text className="st-tag" x={(x(-5) + x(0)) / 2} y={top + 14} textAnchor="middle">outside the data</text>
        <text className="st-tag" x={(x(10) + x(15)) / 2} y={top + 14} textAnchor="middle">outside the data</text>
        <YAxis y={y} x={left} lo={yLo} hi={yHi} label="y" grid width={right - left} digits={0} />
        <XAxis x={x} y={axisY} lo={-5} hi={15} label="x" digits={0} />
        <g clipPath={`url(#${clip})`}>
          <path className="st-m5-pi" d={band(g => g.obs[0], g => g.obs[1])} />
          <path className="st-m5-ci" d={band(g => g.mean[0], g => g.mean[1])} />
          <line className="st-fit-line" x1={x(-5)} x2={x(15)} y1={y(b0 - 5 * b1)} y2={y(b0 + 15 * b1)} />
        </g>
        {b.xs.map((v, i) => <circle key={i} className="st-m5-point" cx={x(v)} cy={y(b.ys[i])} r={4} />)}
        <line className="st-m5-x0" x1={x(x0)} x2={x(x0)} y1={top} y2={axisY} />
        <line className="st-m5-pi-bar" x1={x(x0)} x2={x(x0)} y1={y(b.at.obs[0])} y2={y(b.at.obs[1])} />
        <line className="st-m5-ci-bar" x1={x(x0)} x2={x(x0)} y1={y(b.at.mean[0])} y2={y(b.at.mean[1])} />
        <rect className="st-m5-x0-handle" x={x(x0) - 9} y={top} width={18} height={axisY - top} rx={6} tabIndex={0} role="slider"
          aria-label="x0: drag, or use the arrow keys" aria-valuemin={-5} aria-valuemax={15} aria-valuenow={x0}
          onKeyDown={keyNudge(0.5, d => setX(x0 + Math.sign(d) * Math.min(Math.abs(d), 2)))} {...drag(p => setX(x.invert(p.x)))} />
        <text className="st-tag" x={x(x0) + (x0 > 11 ? -14 : 14)} y={axisY - 8} textAnchor={x0 > 11 ? 'end' : 'start'}>x₀ = {fmt(x0, 1)}</text>
      </svg>
      <div className="st-controls st-sliders">
        {slider('Points n', n, setN, 4, 60)}
        {slider('True slope β₁', slope, setSlope, 0, 2, 0.1, fmt(slope, 1))}
        {slider('Noise s', noise, setNoise, 0.5, 6, 0.5, fmt(noise, 1))}
        {slider('x₀', x0, setX, -5, 15, 0.5, fmt(x0, 1))}
      </div>
      {b.outside && <p className="st-m5-warn" role="status">x₀ = {fmt(x0, 1)} is outside the data (x from 0 to 10). The bands assume the straight line carries on out here; nothing in the data shows that it does.</p>}
    </section>}
    code={<LiveCode code={code} note="The slope test and both intervals at x₀ in scipy, with the points in the picture." />}
    side={<>
      <Readout stats={[['slope b₁', fmt(b1, 3), 'fit'], ['t', fmt(b.t, 3)], ['p (β₁ = 0)', fmt(b.p, 4)], ['mean interval width', fmt(b.ciW, 3), 'mean'], ['prediction width', fmt(b.piW, 3), 'spread'], ['ratio', fmt(b.piW / b.ciW, 2)]]} />
      <Formula title="At x₀, with these numbers" tex={`\\hat y_0 \\pm t^* s\\sqrt{\\underbrace{1}_{\\text{one point}} + \\frac{1}{${n}} + \\frac{(${fmt(x0, 1)} - 5)^2}{S_{xx}}}`}>
        <p className="st-muted">ŷ₀ = {fmt(b.at.fit, 2)}. Without the 1, this is the mean's interval ({fmt(b.at.mean[0], 2)} to {fmt(b.at.mean[1], 2)}); with it, one new point's ({fmt(b.at.obs[0], 2)} to {fmt(b.at.obs[1], 2)}).</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Residuals: is a line the right shape?
const XS12 = Array.from({ length: 12 }, (_, i) => i + 1)
// Fixed small noise with mean 0, the same for every shape, so the shapes differ only in what matters.
const NOISE12 = [0.6, -0.4, 0.2, -0.5, 0.3, 0.1, -0.6, 0.4, -0.2, 0.5, -0.3, -0.1]
export const SHAPES = {
  straight: { label: 'a straight line', make: () => ({ xs: XS12, ys: XS12.map((x, i) => 5 + 2 * x + 2 * NOISE12[i]) }) },
  curve: { label: 'a curve', make: () => ({ xs: XS12, ys: XS12.map((x, i) => 2 + 0.25 * x * x + NOISE12[i]) }) },
  fan: { label: 'a funnel (spread grows)', make: () => ({ xs: XS12, ys: XS12.map((x, i) => 5 + 2 * x + 1.6 * x * NOISE12[i]) }) },
  outlier: { label: 'one outlier', make: () => ({ xs: XS12, ys: XS12.map((x, i) => 5 + 2 * x + 2 * NOISE12[i] + (i === 6 ? 14 : 0)) }) },
  leverage: { label: 'one far point', make: far => ({ xs: [...XS12.slice(0, 11), 26], ys: [...XS12.slice(0, 11).map((x, i) => 5 + x + NOISE12[i]), far] }) },
}
export const FAR_DEFAULT = 31

export function residualModel({ shape, quad, far = FAR_DEFAULT }) {
  const { xs, ys } = SHAPES[shape].make(far)
  const line = regression(ys, [xs], ['x'])
  const fit = quad ? regression(ys, [xs, xs.map(v => v * v)], ['x', 'x²']) : line
  const xbar = mean(xs), sxx = xs.reduce((a, v) => a + (v - xbar) ** 2, 0)
  const lev = xs.map(v => 1 / xs.length + (v - xbar) ** 2 / sxx)
  return { xs, ys, fit, line, slope: line.coefficients[1].coef, residuals: fit.residuals, lev }
}

export function ResidualPlay({ tasks, solved, onSolve }) {
  const [shape, setShape] = useState('straight')
  const [quad, setQuad] = useState(false)
  const [far, setFar] = useState(FAR_DEFAULT)
  const { svg, drag } = useSvgPoint()
  const m = residualModel({ shape, quad, far })
  const state = { shape, quad, r2: m.fit.r2, slope: m.slope, far }
  const W = 640, H = 300, left = 56, right = W - 16, top = 14, axisY = H - 46
  const xMax = shape === 'leverage' ? 28 : 13
  const yLo = Math.min(0, ...m.ys) - 4, yHi = Math.max(...m.ys, 45) + 4
  const x = scale([0, xMax], [left, right]), y = scale([yLo, yHi], [axisY, top])
  const c = m.fit.coefficients.map(k => k.coef)
  const curve = Array.from({ length: 57 }, (_, i) => (i * xMax) / 56).map(v => `${x(v)},${y(c[0] + c[1] * v + (quad ? c[2] * v * v : 0))}`).join(' ')
  const rMax = Math.max(3, ...m.residuals.map(Math.abs)) * 1.15
  const RH = 210, rAxis = RH - 40, ry = scale([-rMax, rMax], [rAxis, 12])
  const farLev = m.lev.at(-1)
  const code = `import numpy as np

x = np.array(${pyList(m.xs)})
y = np.array(${pyList(m.ys)})
coefs = np.polyfit(x, y, ${quad ? 2 : 1})                    # ${quad ? 'a curve: x and x squared' : 'a straight line'}
resid = y - np.polyval(coefs, x)
r2 = 1 - (resid ** 2).sum() / ((y - y.mean()) ** 2).sum()
print('R2', round(r2, 4))
print('residuals', resid.round(2))
lev = 1 / len(x) + (x - x.mean()) ** 2 / ((x - x.mean()) ** 2).sum()
print('largest leverage', round(lev.max(), 3), ' average', round(2 / len(x), 3))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">The top picture is the data with the fitted {quad ? 'curve' : 'line'}; the bottom one is the residuals against x. A good model leaves a shapeless band around 0 in the bottom picture.</p>
      <div className="st-controls">
        <label>Data <select value={shape} onChange={e => { setShape(e.target.value); setQuad(false); setFar(FAR_DEFAULT) }}>{Object.entries(SHAPES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
        <label><input type="checkbox" checked={quad} onChange={e => setQuad(e.target.checked)} /> add x² (fit a curve)</label>
        {shape === 'leverage' && slider('Far point\'s y', far, setFar, -30, 70, 1)}
      </div>
      <svg ref={svg} className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Scatter of ${SHAPES[shape].label} with the fitted ${quad ? 'curve' : 'line'}; R² ${fmt(m.fit.r2, 3)}.`}>
        <YAxis y={y} x={left} lo={yLo} hi={yHi} label="y" grid width={right - left} digits={0} />
        <XAxis x={x} y={axisY} lo={0} hi={xMax} label="x" digits={0} />
        <polyline className="st-fit-line" points={curve} fill="none" />
        {m.xs.map((v, i) => {
          const isFar = shape === 'leverage' && i === m.xs.length - 1
          return isFar
            ? <circle key={i} className="st-dot st-out" cx={x(v)} cy={y(m.ys[i])} r={8} tabIndex={0} role="slider" aria-label="The far point: drag up or down, or use the arrow keys"
              aria-valuemin={-30} aria-valuemax={70} aria-valuenow={far} onKeyDown={keyNudge(1, d => setFar(clamp(far + d, -30, 70)))} {...drag(p => setFar(clamp(Math.round(y.invert(p.y)), -30, 70)))} />
            : <circle key={i} className={`st-m5-point ${shape === 'outlier' && i === 6 ? 'st-m5-flag' : ''}`} cx={x(v)} cy={y(m.ys[i])} r={5} />
        })}
        {shape === 'leverage' && <text className="st-tag" x={x(m.xs.at(-1)) - 14} y={y(far) + (far > 20 ? 18 : -12)} textAnchor="end">leverage {fmt(farLev, 2)}</text>}
      </svg>
      <svg className="st-m4-chart" viewBox={`0 0 ${W} ${RH}`} role="img" aria-label={`Residuals against x: ${m.residuals.map(e => fmt(e, 1)).join(', ')}.`}>
        <YAxis y={ry} x={left} lo={-rMax} hi={rMax} label="residual" digits={1} count={4} />
        <line className="st-m5-zero" x1={left} x2={right} y1={ry(0)} y2={ry(0)} />
        <XAxis x={x} y={rAxis} lo={0} hi={xMax} label="x" digits={0} />
        {m.xs.map((v, i) => <g key={i}><line className="st-m5-resid" x1={x(v)} x2={x(v)} y1={ry(0)} y2={ry(m.residuals[i])} /><circle className="st-m5-point" cx={x(v)} cy={ry(m.residuals[i])} r={4.5} /></g>)}
      </svg>
    </section>}
    code={<LiveCode code={code} note="The same fit, residuals and leverage in NumPy." />}
    side={<>
      <Readout stats={[['R²', fmt(m.fit.r2, 3), 'fit'], ['s', fmt(m.fit.s, 3), 'spread'], ['slope (line)', fmt(m.slope, 3)], ['largest leverage', fmt(Math.max(...m.lev), 3)], ['average leverage', fmt(2 / m.xs.length, 3)]]} />
      <Formula title="What to look for" tex={'e_i = y_i - \\hat y_i, \\qquad h_i = \\frac{1}{n} + \\frac{(x_i - \\bar x)^2}{S_{xx}}'}>
        <p className="st-muted">A curve in the residuals: wrong shape. A funnel: unequal spread, so the intervals are wrong. One big residual: an outlier. A point far out along x: high leverage, able to tilt the line alone.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Multiple regression on the fleet
export const PREDICTORS = ['motor_w', 'battery_wh', 'weight_kg', 'price_usd']
const column = c => EBIKES.map(b => b[c])
const RANGE = column('range_km')

export function multiModel(vars) {
  const use = PREDICTORS.filter(p => vars.includes(p))
  const r = regression(RANGE, use.map(column), use)
  return { r, key: use.join('+'), coef: Object.fromEntries(r.coefficients.map(c => [c.name, c.coef])) }
}
/** The highest adjusted R² of any of the 15 models. */
export const BEST_ADJ = Math.max(...Array.from({ length: 15 }, (_, m) => multiModel(PREDICTORS.filter((_, i) => (m + 1) & (1 << i))).r.adjR2))

export function MultiPlay({ tasks, solved, onSolve }) {
  const [vars, setVars] = useState(['battery_wh'])
  const { r, key, coef } = multiModel(vars)
  const state = { key, coef, r2: r.r2, adj: r.adjR2 }
  const toggle = p => setVars(v => (v.includes(p) ? (v.length > 1 ? v.filter(q => q !== p) : v) : [...v, p]))
  const W = 640, H = 330, left = 56, right = W - 16, top = 14, axisY = H - 46
  const x = scale([20, 85], [left, right]), y = scale([20, 85], [axisY, top])
  const use = PREDICTORS.filter(p => vars.includes(p))
  const code = `import pandas as pd
import statsmodels.formula.api as smf

df = pd.read_csv('ebikes.csv')
model = smf.ols('range_km ~ ${use.join(' + ')}', data=df).fit()
print(model.summary().tables[1])
print('R2', round(model.rsquared, 4), ' adjusted', round(model.rsquared_adj, 4))
print('F', round(model.fvalue, 2), ' p', model.f_pvalue)`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Predict each bike's range from the columns you tick. The picture puts each bike's predicted range against its real range: the closer to the diagonal, the better the model.</p>
      <fieldset className="st-controls st-m5-vars"><legend>Predictors</legend>
        {PREDICTORS.map(p => <label key={p}><input type="checkbox" checked={vars.includes(p)} disabled={vars.length === 1 && vars.includes(p)} onChange={() => toggle(p)} /> {p}</label>)}
      </fieldset>
      <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Predicted against actual range for 32 bikes, using ${use.join(', ')}. R² ${fmt(r.r2, 3)}.`}>
        <YAxis y={y} x={left} lo={20} hi={85} label="predicted range (km)" grid width={right - left} digits={0} />
        <XAxis x={x} y={axisY} lo={20} hi={85} label="actual range (km)" digits={0} />
        <line className="st-m5-diag" x1={x(20)} y1={y(20)} x2={x(85)} y2={y(85)} />
        {RANGE.map((v, i) => <circle key={i} className="st-m5-point" cx={x(v)} cy={y(clamp(r.fitted[i], 20, 85))} r={5}><title>{`${EBIKES[i].model}: actual ${v} km, predicted ${fmt(r.fitted[i], 1)} km`}</title></circle>)}
      </svg>
      <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">term</th><th>coef</th><th>std err</th><th>t</th><th>p</th></tr></thead>
        <tbody>{r.coefficients.map(c => <tr key={c.name}><th className="st-text">{c.name}</th><td>{fmt(c.coef, 4)}</td><td>{fmt(c.se, 4)}</td><td>{fmt(c.t, 2)}</td><td>{c.p < 0.0001 ? '< 0.0001' : fmt(c.p, 4)}</td></tr>)}</tbody></table></div>
    </section>}
    code={<LiveCode code={code} note="The same model in statsmodels. Run it: the coefficient table matches the one above." />}
    side={<>
      <Readout stats={[['R²', fmt(r.r2, 4), 'fit'], ['adjusted R²', fmt(r.adjR2, 4), 'fit'], ['best adjusted R² (any model)', fmt(BEST_ADJ, 4)], ['s (km)', fmt(r.s, 2), 'spread'], [`F (${r.k}, ${r.dfe})`, fmt(r.F, 2)], ['p (F)', r.pF < 0.0001 ? '< 0.0001' : fmt(r.pF, 4)]]} />
      <Formula title="Adjusted R², with these numbers" tex={`R^2_{adj} = 1 - (1 - ${fmt(r.r2, 4)})\\frac{32 - 1}{32 - ${r.k} - 1} = ${fmt(r.adjR2, 4)}`}>
        <p className="st-muted">Each slope is the change in range for one more unit of that column, with the other ticked columns held fixed. Untick or tick one and watch the others' slopes move.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}
