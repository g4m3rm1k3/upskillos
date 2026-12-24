// Small interactive pictures for the maths of a step. The tree explorer is drawn by the reference
// version of the very parser the learner is building.
import { useEffect, useMemo, useRef, useState } from 'react'
import { STEPS } from './curriculum.js'
import { referenceSource } from './reference.js'
import { loadFunctions } from './runner-core.js'
import { TreeView, fmtNumber } from './values.jsx'
import { CrossProduct, GradientView, RotatePlane, SpaceView, SurfaceView } from './widgets-space.jsx'
import { AreaFunction, Bisection, Differences, EpsilonDelta, ErrorTable, MarchingCell, Newton, Parametric, PolarPoint, Riemann, Secant, SignGrid } from './widgets-calculus.jsx'

// The reference engine as it stands at the end of a step's module, so a widget never knows more
// than the learner's calculator will by then.
const engines = {}
export function engineFor(step) {
  const last = STEPS.findLastIndex(s => s.module === step.module)
  engines[last] ??= loadFunctions(referenceSource(last + 1), ['tokenize', 'parse', 'evaluate', 'makeFunction'])
  return engines[last]
}

/** Horner's rule, one digit at a time. */
function PlaceValue() {
  const [text, setText] = useState('347')
  const [k, setK] = useState(0)
  const digits = text.replace(/\D/g, '').slice(0, 9)
  const shown = Math.min(k, digits.length)
  const values = [0]
  for (const d of digits) values.push(values.at(-1) * 10 + Number(d))
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>Numeral <input value={text} onChange={e => { setText(e.target.value); setK(0) }} inputMode="numeric" maxLength={9} /></label>
      <button type="button" onClick={() => setK(Math.max(0, shown - 1))} disabled={shown === 0}>← Back</button>
      <button type="button" className="gr-primary" onClick={() => setK(shown + 1)} disabled={shown >= digits.length}>Read next digit →</button>
    </div>
    <div className="gr-pv-digits" aria-label="Digits read so far">{[...digits].map((d, i) => <span key={i} className={i < shown ? 'gr-pv-read' : i === shown ? 'gr-pv-next' : ''}>{d}</span>)}</div>
    <p className="gr-pv-step" role="status">{shown === 0 ? 'value starts at 0' : <>value = {fmtNumber(values[shown - 1])} × 10 + {digits[shown - 1]} = <strong>{fmtNumber(values[shown])}</strong></>}</p>
    <div className="gr-pv-history">{values.slice(0, shown + 1).map((v, i) => <span key={i}>{i ? '→ ' : ''}{fmtNumber(v)}</span>)}</div>
  </div>
}

// The next node evaluate would finish first: a name, a call whose input is a number, or an operation on two numbers.
function findReducible(node) {
  if (node.type === 'name') return node
  if (node.type === 'call') return findReducible(node.arg) || (node.arg.type === 'number' ? node : null)
  if (node.type !== 'binary') return null
  const inner = findReducible(node.left) || findReducible(node.right)
  if (inner) return inner
  return node.left.type === 'number' && node.right.type === 'number' ? node : null
}
const replaceNode = (node, target, value) => node === target ? { type: 'number', value }
  : node.type === 'binary' ? { ...node, left: replaceNode(node.left, target, value), right: replaceNode(node.right, target, value) }
  : node.type === 'call' ? { ...node, arg: replaceNode(node.arg, target, value) } : node
const symbol = op => ({ '*': '×', '/': '÷', '-': '−' }[op] || op)
const describe = node => node.type === 'name' ? node.name : node.type === 'call' ? `${node.name}(${fmtNumber(node.arg.value)})` : `${fmtNumber(node.left.value)} ${symbol(node.op)} ${fmtNumber(node.right.value)}`

/** Type an expression, see its tree, and collapse it from the bottom up. */
function TreeExplorer({ start, engine }) {
  const [text, setText] = useState(start)
  const parsed = useMemo(() => { try { return { tree: engine.parse(engine.tokenize(text)) } } catch (e) { return { error: e.message } } }, [text, engine])
  const [tree, setTree] = useState(null)
  const current = tree || parsed.tree
  const next = current && findReducible(current)
  let nextValue = null, stuck = null
  if (next) { try { nextValue = engine.evaluate(next) } catch (e) { stuck = e.message } }
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>Expression <input value={text} onChange={e => { setText(e.target.value); setTree(null) }} spellCheck={false} /></label>
      <button type="button" className="gr-primary" disabled={!next || stuck} onClick={() => setTree(replaceNode(current, next, nextValue))}>Collapse one step</button>
      <button type="button" disabled={!tree} onClick={() => setTree(null)}>Start again</button>
    </div>
    {parsed.error ? <p className="gr-feedback gr-error" role="alert">{parsed.error}</p> : <>
      <div className="gr-tree gr-tree-big" role="img" aria-label="Expression tree">{current.type === 'number' ? <span className="gr-leaf gr-leaf-final">{fmtNumber(current.value)}</span> : <TreeView node={current} active={next} />}</div>
      <p className="gr-pv-step" role="status">{stuck ? <span className="gr-error-text">{stuck}</span> : next ? <>Next: {describe(next)} = <strong>{fmtNumber(nextValue)}</strong></> : <>Done: the whole tree is <strong>{fmtNumber(current.value)}</strong></>}</p>
    </>}
  </div>
}

/** Compound interest paid in n pieces creeps up to e. */
function ELimit() {
  const [power, setPower] = useState(0)
  const n = Math.round(10 ** power)
  const value = (1 + 1 / n) ** n
  const rows = [1, 2, 4, 12, 365, 10000]
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>Pieces n = <strong className="gr-v-number">{n}</strong><input type="range" min="0" max="5" step="0.05" value={power} onChange={e => setPower(Number(e.target.value))} aria-label="Number of interest payments, n" /></label></div>
    <p className="gr-pv-step" role="status">(1 + 1/{n})<sup>{n}</sup> = <strong>{value.toFixed(6)}</strong> &nbsp; e = {Math.E.toFixed(6)}</p>
    <div className="gr-meter" aria-hidden="true"><i style={{ width: `${100 * (value - 2) / (Math.E - 2) || 0}%` }} /><span>2</span><span>e</span></div>
    <table className="gr-trace gr-small"><thead><tr><th scope="col">paid</th><th scope="col">n</th><th scope="col">(1 + 1/n)ⁿ</th></tr></thead><tbody>{rows.map((r, i) => <tr key={r}><td>{['yearly', 'half-yearly', 'quarterly', 'monthly', 'daily', '10 000 times'][i]}</td><td>{r}</td><td>{((1 + 1 / r) ** r).toFixed(5)}</td></tr>)}</tbody></table>
  </div>
}

/** Substitute values of x into an expression; the dots are the first graph. */
function Substitution({ engine, start }) {
  const [text, setText] = useState(start)
  const [x, setX] = useState(2)
  const f = useMemo(() => { try { return { fn: engine.makeFunction(text, 'x') } } catch (e) { return { error: e.message } } }, [text, engine])
  const xs = Array.from({ length: 21 }, (_, i) => -5 + i * 0.5)
  let points = [], value = null, error = f.error
  if (f.fn) { try { points = xs.map(v => [v, f.fn(v)]); value = f.fn(x) } catch (e) { error = e.message } }
  const finite = points.filter(([, y]) => Number.isFinite(y))
  const ys = finite.map(([, y]) => y), lo = Math.min(0, ...ys), hi = Math.max(1, ...ys)
  const W = 320, H = 170, sx = v => 10 + (v + 5) / 10 * (W - 20), sy = v => H - 10 - (v - lo) / (hi - lo || 1) * (H - 20)
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>f(x) = <input value={text} onChange={e => setText(e.target.value)} spellCheck={false} aria-label="Expression in x" /></label>
      <label className="gr-slider">x = <strong className="gr-v-number">{x}</strong><input type="range" min="-5" max="5" step="0.5" value={x} onChange={e => setX(Number(e.target.value))} aria-label="Value of x" /></label>
    </div>
    {error ? <p className="gr-feedback gr-error" role="alert">{error}</p> : <div className="gr-sub">
      <p className="gr-pv-step" role="status">f({x}) = <strong>{fmtNumber(value)}</strong></p>
      <svg viewBox={`0 0 ${W} ${H}`} className="gr-mini-plot" role="img" aria-label={`Dots for f(x) at 21 values of x from −5 to 5`}>
        <line x1={sx(-5)} x2={sx(5)} y1={sy(0)} y2={sy(0)} className="gr-axis" /><line x1={sx(0)} x2={sx(0)} y1={8} y2={H - 8} className="gr-axis" />
        {finite.map(([px, py]) => <circle key={px} cx={sx(px)} cy={sy(py)} r={px === x ? 6 : 3.2} className={px === x ? 'gr-dot gr-dot-on' : 'gr-dot'} />)}
      </svg>
    </div>}
  </div>
}

/** Angle on the unit circle: degrees, radians as arc length, cos across and sin up. */
function UnitCircle() {
  const [degrees, setDegrees] = useState(30)
  const rad = degrees * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad)
  const R = 80, cx = 110, cy = 100, px = cx + R * c, py = cy - R * s
  const large = degrees > 180 ? 1 : 0
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>Angle <strong className="gr-v-number">{degrees}°</strong><input type="range" min="0" max="360" step="5" value={degrees} onChange={e => setDegrees(Number(e.target.value))} aria-label="Angle in degrees" /></label></div>
    <div className="gr-circle-row">
      <svg viewBox="0 0 220 200" className="gr-mini-plot gr-circle" role="img" aria-label={`Unit circle at ${degrees} degrees`}>
        <line x1={20} x2={200} y1={cy} y2={cy} className="gr-axis" /><line x1={cx} x2={cx} y1={10} y2={190} className="gr-axis" />
        <circle cx={cx} cy={cy} r={R} className="gr-ring" />
        {degrees > 0 && degrees < 360 && <path d={`M ${cx + R} ${cy} A ${R} ${R} 0 ${large} 0 ${px} ${py}`} className="gr-arc" />}
        {degrees === 360 && <circle cx={cx} cy={cy} r={R} className="gr-arc" />}
        <line x1={cx} y1={cy} x2={px} y2={py} className="gr-radius" />
        <line x1={cx} y1={cy} x2={px} y2={cy} className="gr-cos" /><line x1={px} y1={cy} x2={px} y2={py} className="gr-sin" />
        <circle cx={px} cy={py} r={5} className="gr-dot gr-dot-on" />
      </svg>
      <dl className="gr-readout">
        <div><dt>degrees</dt><dd>{degrees}°</dd></div>
        <div><dt className="gr-arc-text">radians (arc length)</dt><dd>{rad.toFixed(4)}{degrees % 45 === 0 && degrees ? ` = ${{ 45: 'π/4', 90: 'π/2', 135: '3π/4', 180: 'π', 225: '5π/4', 270: '3π/2', 315: '7π/4', 360: '2π' }[degrees]}` : ''}</dd></div>
        <div><dt className="gr-cos-text">cos (across)</dt><dd>{c.toFixed(4)}</dd></div>
        <div><dt className="gr-sin-text">sin (up)</dt><dd>{s.toFixed(4)}</dd></div>
      </dl>
    </div>
  </div>
}

const VIEW = { xmin: -10, xmax: 10, ymin: -6.25, ymax: 6.25, width: 640, height: 400 }
const round = (v, d = 2) => Number(v.toFixed(d))

/** The same spot named two ways: canvas pixels (down from the top-left) and graph coordinates (up from the origin). */
function TwoCoords() {
  const [p, setP] = useState({ px: 448, py: 120 })
  const x = VIEW.xmin + p.px / VIEW.width * (VIEW.xmax - VIEW.xmin), y = VIEW.ymax - p.py / VIEW.height * (VIEW.ymax - VIEW.ymin)
  const move = event => { const box = event.currentTarget.getBoundingClientRect(); setP({ px: Math.round((event.clientX - box.left) / box.width * 640), py: Math.round((event.clientY - box.top) / box.height * 400) }) }
  const key = event => { const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[event.key]; if (d) { event.preventDefault(); setP(q => ({ px: Math.min(640, Math.max(0, q.px + d[0])), py: Math.min(400, Math.max(0, q.py + d[1])) })) } }
  return <div className="gr-widget">
    <p className="gr-muted">Move the pointer over the canvas (or focus it and use the arrow keys).</p>
    <svg viewBox="0 0 640 400" className="gr-mini-plot gr-wide" tabIndex={0} onPointerMove={move} onKeyDown={key} role="img" aria-label={`Pixel (${p.px}, ${p.py}) is the point (${round(x)}, ${round(y)}) on the graph`}>
      {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={i * 64} x2={i * 64} y1={0} y2={400} className="gr-gridline" />)}
      {Array.from({ length: 8 }, (_, i) => <line key={`h${i}`} x1={0} x2={640} y1={8 + i * 64} y2={8 + i * 64} className="gr-gridline" />)}
      <line x1={0} x2={640} y1={200} y2={200} className="gr-axis" /><line x1={320} x2={320} y1={0} y2={400} className="gr-axis" />
      <text x={8} y={22} className="gr-svg-text gr-pixel-text">(0, 0) pixel</text>
      <text x={326} y={194} className="gr-svg-text gr-graph-text">(0, 0) graph</text>
      <line x1={0} y1={0} x2={p.px} y2={p.py} className="gr-pixel-ray" />
      <circle cx={p.px} cy={p.py} r={7} className="gr-dot gr-dot-on" />
    </svg>
    <dl className="gr-readout gr-readout-row">
      <div><dt className="gr-pixel-text">canvas pixel</dt><dd>({p.px}, {p.py})</dd></div>
      <div><dt className="gr-graph-text">graph point</dt><dd>({round(x)}, {round(y)})</dd></div>
    </dl>
  </div>
}

/** Two number lines: x on the window, pixels on the canvas, joined by the linear map. */
function MapX() {
  const [x, setX] = useState(3)
  const t = (x - VIEW.xmin) / (VIEW.xmax - VIEW.xmin), px = t * VIEW.width
  const X = v => 20 + (v + 10) / 20 * 380, P = v => 20 + v / 640 * 380
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>x = <strong className="gr-v-number">{x}</strong><input type="range" min="-10" max="10" step="0.5" value={x} onChange={e => setX(Number(e.target.value))} aria-label="x on the graph" /></label></div>
    <svg viewBox="0 0 420 150" className="gr-mini-plot gr-wide" role="img" aria-label={`x = ${x} maps to pixel ${round(px, 1)}`}>
      <text x={20} y={22} className="gr-svg-text">graph x</text><line x1={20} x2={400} y1={40} y2={40} className="gr-axis" />
      {[-10, -5, 0, 5, 10].map(v => <g key={v}><line x1={X(v)} x2={X(v)} y1={35} y2={45} className="gr-axis" /><text x={X(v)} y={60} className="gr-svg-text gr-mid">{v}</text></g>)}
      <text x={20} y={100} className="gr-svg-text">canvas pixel</text><line x1={20} x2={400} y1={115} y2={115} className="gr-axis" />
      {[0, 160, 320, 480, 640].map(v => <g key={v}><line x1={P(v)} x2={P(v)} y1={110} y2={120} className="gr-axis" /><text x={P(v)} y={138} className="gr-svg-text gr-mid">{v}</text></g>)}
      <line x1={X(x)} y1={40} x2={P(px)} y2={115} className="gr-map-line" />
      <circle cx={X(x)} cy={40} r={6} className="gr-dot gr-dot-on" /><circle cx={P(px)} cy={115} r={6} className="gr-dot gr-dot-on" />
    </svg>
    <p className="gr-pv-step" role="status">t = ({x} − (−10)) ÷ 20 = {round(t, 3)} &nbsp;→&nbsp; pixel = {round(t, 3)} × 640 = <strong>{round(px, 1)}</strong></p>
  </div>
}

/** niceStep and ticks for any window width. */
function NiceStep() {
  const [power, setPower] = useState(1.36)
  const range = Number((10 ** power).toPrecision(3))
  const raw = range / 10, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p
  const marks = []
  for (let k = Math.ceil(-range / 2 / step); k * step <= range / 2 + step * 1e-9; k++) marks.push(Number((k * step).toPrecision(12)))
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>Window width = <strong className="gr-v-number">{range}</strong><input type="range" min="-1.5" max="4" step="0.02" value={power} onChange={e => setPower(Number(e.target.value))} aria-label="Width of the window" /></label></div>
    <p className="gr-pv-step" role="status">raw = {Number(raw.toPrecision(3))} = {Number(f.toPrecision(3))} × {Number(p.toPrecision(3))} &nbsp;→&nbsp; step = <strong>{Number(step.toPrecision(3))}</strong> ({marks.length} ticks)</p>
    <svg viewBox="0 0 420 60" className="gr-mini-plot gr-wide" role="img" aria-label={`Ticks from ${-range / 2} to ${range / 2}`}>
      <line x1={10} x2={410} y1={24} y2={24} className="gr-axis" />
      {marks.map(m => { const x = 10 + (m + range / 2) / range * 400; return <g key={m}><line x1={x} x2={x} y1={16} y2={32} className="gr-axis" /><text x={x} y={50} className="gr-svg-text gr-mid">{m}</text></g> })}
    </svg>
  </div>
}

/** The theme's colours as plain rgb() strings, read from an element inside the lab. */
export function useResolvedColors(ref, dark) {
  const [value, setValue] = useState(null)
  useEffect(() => {
    if (!ref.current) return
    const probe = document.createElement('span')
    ref.current.appendChild(probe)
    const read = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color }
    setValue({ bg: read('--app-panel'), grid: read('--app-line'), axis: read('--app-muted'), text: read('--app-muted'), ink: read('--app-text'), curves: ['--app-chart-blue', '--app-chart-red', '--app-chart-green', '--app-chart-purple', '--app-chart-orange', '--app-chart-teal'].map(read) })
    probe.remove()
  }, [ref, dark])
  return value
}

/** Sampling sin at n points: few samples alias into the wrong shape. */
function Samples() {
  const [n, setN] = useState(12)
  const W = 420, H = 170, X = x => 10 + (x + 10) / 20 * (W - 20), Y = y => H / 2 - y * 30
  const f = x => 2 * Math.sin(x)
  const pts = n => Array.from({ length: n + 1 }, (_, i) => -10 + i * 20 / n).map(x => [X(x), Y(f(x))])
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>Samples = <strong className="gr-v-number">{n + 1}</strong><input type="range" min="2" max="160" step="1" value={n} onChange={e => setN(Number(e.target.value))} aria-label="Number of gaps between samples" /></label></div>
    <svg viewBox={`0 0 ${W} ${H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`2 sin x drawn from ${n + 1} samples`}>
      <line x1={10} x2={W - 10} y1={H / 2} y2={H / 2} className="gr-axis" />
      <polyline points={pts(600).map(p => p.join(',')).join(' ')} className="gr-true-curve" />
      <polyline points={pts(n).map(p => p.join(',')).join(' ')} className="gr-sample-line" />
      {n <= 60 && pts(n).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} className="gr-dot" />)}
    </svg>
    <p className="gr-muted">Faint: the true curve. Solid: straight lines between the samples. {n < 8 ? 'This few samples cannot follow the wave; at some counts they even show a slower, different wave.' : n < 40 ? 'Corners still show.' : 'Now the joins are too small to see.'}</p>
  </div>
}

/** 1/x near 0, from both sides. */
function Asymptote() {
  const [power, setPower] = useState(0)
  const h = Number((10 ** -power).toPrecision(3))
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>distance from 0, h = <strong className="gr-v-number">{h}</strong><input type="range" min="0" max="6" step="0.1" value={power} onChange={e => setPower(Number(e.target.value))} aria-label="How close x is to 0" /></label></div>
    <dl className="gr-readout gr-readout-row">
      <div><dt>1/(−h), from the left</dt><dd>{fmtNumber(Number((-1 / h).toPrecision(6)))}</dd></div>
      <div><dt>1/h, from the right</dt><dd>{fmtNumber(Number((1 / h).toPrecision(6)))}</dd></div>
    </dl>
    <p className="gr-muted">Halve h and both values double. No value at 0 itself, and the two sides head in opposite directions: a vertical asymptote.</p>
  </div>
}

const LIVE = ['makeFunction', 'drawGraph', 'dragView', 'zoom', 'drawTrace', 'drawTangent', 'toWorldX', 'toWorldY']
const FEATURES = { 'gr-pan': ['pan'], 'gr-zoom': ['pan', 'zoom'], 'gr-trace': ['pan', 'zoom', 'trace'], 'gr-tangent': ['pan', 'zoom', 'tangent'] }

/** A real, interactive grapher, drawn by the reference version of the learner's own code. */
function LiveGraph({ step, dark }) {
  const box = useRef(null), canvas = useRef(null), drag = useRef(null)
  const colors = useResolvedColors(box, dark)
  const features = FEATURES[step.id] || ['pan', 'zoom', 'trace']
  const engine = useMemo(() => colors && loadFunctions(referenceSource(STEPS.findLastIndex(s => s.module === step.module) + 1), LIVE, colors), [colors, step.module])
  const [view, setView] = useState(VIEW)
  const [texts, setTexts] = useState(['x^3/8 - 3x/2', 'cos(x)'])
  const [hover, setHover] = useState(null)
  const fns = useMemo(() => { if (!engine) return { list: [] }; try { return { list: texts.filter(t => t.trim()).map(t => engine.makeFunction(t, 'x')) } } catch (e) { return { list: [], error: e.message } } }, [engine, texts])
  useEffect(() => {
    const element = canvas.current
    if (!element || !engine) return
    const ctx = element.getContext('2d')
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.font = '12px system-ui, sans-serif'
    try { engine.drawGraph(ctx, view, fns.list); if (features.includes('trace') && hover !== null) fns.list.forEach(f => engine.drawTrace(ctx, view, f, hover)); if (features.includes('tangent') && hover !== null) fns.list.forEach((f, i) => engine.drawTangent(ctx, view, f, engine.toWorldX(hover, view), colors.curves[i % colors.curves.length])) } catch { /* a bad function shows its error below */ }
  }, [engine, view, fns, hover, features, colors])
  const scale = () => 640 / canvas.current.getBoundingClientRect().width
  const at = event => { const box = canvas.current.getBoundingClientRect(); return [(event.clientX - box.left) * scale(), (event.clientY - box.top) * scale()] }
  useEffect(() => {
    const element = canvas.current
    if (!element || !engine || !features.includes('zoom')) return
    const wheel = event => { event.preventDefault(); const [px, py] = at(event); setView(v => engine.zoom(v, event.deltaY > 0 ? 1.15 : 1 / 1.15, engine.toWorldX(px, v), engine.toWorldY(py, v))) }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [engine, features])
  const key = event => {
    if (!engine) return
    const d = { ArrowLeft: [32, 0], ArrowRight: [-32, 0], ArrowUp: [0, 32], ArrowDown: [0, -32] }[event.key]
    if (d) { event.preventDefault(); setView(v => engine.dragView(v, d[0], d[1])) }
    if (features.includes('zoom') && (event.key === '+' || event.key === '=' || event.key === '-')) { event.preventDefault(); setView(v => engine.zoom(v, event.key === '-' ? 1.25 : 0.8, (v.xmin + v.xmax) / 2, (v.ymin + v.ymax) / 2)) }
  }
  const hint = ['Drag to pan', features.includes('zoom') && 'scroll or + / − to zoom about the mouse', features.includes('trace') && 'hover to trace', features.includes('tangent') && 'hover to draw the tangent'].filter(Boolean).join(' · ')
  return <div className="gr-widget" ref={box}>
    <div className="gr-widget-bar">
      {texts.map((text, i) => <label key={i}><span className="gr-swatch" style={{ background: colors?.curves[i] }} />f{i + 1}(x) = <input value={text} onChange={e => setTexts(list => list.map((t, j) => j === i ? e.target.value : t))} spellCheck={false} aria-label={`Function ${i + 1}`} /></label>)}
    </div>
    <canvas ref={canvas} width={1280} height={800} className="gr-live" tabIndex={0} role="img" aria-label={`Live graph, x from ${view.xmin.toFixed(1)} to ${view.xmax.toFixed(1)}. Arrow keys pan${features.includes('zoom') ? ', plus and minus zoom' : ''}.`}
      onKeyDown={key}
      onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = at(event) }}
      onPointerUp={() => { drag.current = null }}
      onPointerLeave={() => setHover(null)}
      onPointerMove={event => {
        const [px, py] = at(event)
        if (drag.current && engine) { const [lx, ly] = drag.current; drag.current = [px, py]; setView(v => engine.dragView(v, px - lx, py - ly)) }
        else setHover(px)
      }} />
    <div className="gr-widget-bar gr-live-bar">
      <span className="gr-muted">{hint}. x: {view.xmin.toFixed(2)} to {view.xmax.toFixed(2)}, y: {view.ymin.toFixed(2)} to {view.ymax.toFixed(2)}</span>
      <button type="button" onClick={() => setView(VIEW)}>Reset view</button>
    </div>
    {fns.error && <p className="gr-feedback gr-error" role="alert">{fns.error}</p>}
  </div>
}

const DERIVE_STARTS = { 'gr-d-sums': 'x + 3 - x', 'gr-d-products': 'x * sin(1) / x', 'gr-d-powers': 'x^3 + 2^x', 'gr-d-chain': 'sin(x^2)', 'gr-simplify': 'x^3 - 4x', 'gr-derive': 'x^2 sin(x)' }
const DERIVE_NAMES = ['tokenize', 'parse', 'evaluate', 'diff', 'simplify', 'toText']

/** The derivative tree the learner's rules build, as far as this step has got. */
function DeriveExplorer({ step }) {
  const [text, setText] = useState(DERIVE_STARTS[step.id] || 'x^2')
  const engine = useMemo(() => loadFunctions(referenceSource(STEPS.findIndex(s => s.id === step.id) + 1), DERIVE_NAMES), [step.id])
  const result = useMemo(() => {
    try {
      const tree = engine.parse(engine.tokenize(text))
      const raw = engine.diff(tree, 'x')
      const tidy = engine.simplify ? engine.simplify(raw) : null
      const at = 1.3, h = 1e-5
      const exact = engine.evaluate(raw, { x: at })
      const numeric = (engine.evaluate(tree, { x: at + h }) - engine.evaluate(tree, { x: at - h })) / (2 * h)
      return { raw, tidy, exact, numeric, at }
    } catch (e) { return { error: e.message } }
  }, [engine, text])
  const shown = result.tidy || result.raw
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>f(x) = <input value={text} onChange={e => setText(e.target.value)} spellCheck={false} aria-label="Function to differentiate" /></label></div>
    {result.error ? <p className="gr-feedback gr-error" role="alert">{result.error}</p> : <>
      <dl className="gr-readout">
        <div><dt>diff builds</dt><dd className="gr-v-string">{engine.toText(result.raw)}</dd></div>
        {result.tidy && <div><dt>simplified</dt><dd className="gr-v-string"><strong>{engine.toText(result.tidy)}</strong></dd></div>}
      </dl>
      <div className="gr-tree" role="img" aria-label={`Derivative tree: ${engine.toText(shown)}`}>{shown.type === 'binary' || shown.type === 'call' ? <TreeView node={shown} /> : <span className="gr-leaf gr-leaf-final">{shown.type === 'number' ? fmtNumber(shown.value) : shown.name}</span>}</div>
      <p className="gr-pv-step" role="status">At x = {result.at}: exact slope {fmtNumber(Number(result.exact.toPrecision(10)))}, numeric slope {fmtNumber(Number(result.numeric.toPrecision(10)))}{Math.abs(result.exact - result.numeric) < 1e-6 * Math.max(1, Math.abs(result.exact)) ? ': they agree.' : ': they differ!'}</p>
    </>}
    <p className="gr-muted">Drawn with your rules as they stand after this step. Try a product or a power before its step, and diff says it can't yet.</p>
  </div>
}

const STARTS = { 'gr-to-text': '(1+2)*3^2-4', 'gr-trees': '2+3*4', 'gr-evaluate': '(2+3)*4', 'gr-parse-sums': '10-4-3', 'gr-parse-products': '2*3+4*5', 'gr-parentheses': '((1+2)*(3+4))-1', 'gr-powers': '2^3^2', 'gr-unary-minus': '-3^2+(-3)^2', 'gr-calculate': '2+3*(4-1)^2/9', 'gr-calls': 'sqrt(16)+abs(-4)', 'gr-implicit': '6/2(1+2)', 'gr-variables': 'x^2-2x', 'gr-make-function': 'x^2/4-1' }

export function Widget({ step, dark }) {
  if (step.widget === 'differences') return <Differences />
  if (step.widget === 'bisection') return <Bisection />
  if (step.widget === 'secant') return <Secant />
  if (step.widget === 'newton') return <Newton />
  if (step.widget === 'space-view') return <SpaceView key={step.id} step={step} />
  if (step.widget === 'rotate-plane') return <RotatePlane />
  if (step.widget === 'surface-view') return <SurfaceView key={step.id} step={step} />
  if (step.widget === 'cross-product') return <CrossProduct />
  if (step.widget === 'gradient') return <GradientView />
  if (step.widget === 'parametric') return <Parametric />
  if (step.widget === 'polar-point') return <PolarPoint />
  if (step.widget === 'sign-grid') return <SignGrid />
  if (step.widget === 'marching-cell') return <MarchingCell />
  if (step.widget === 'derive') return <DeriveExplorer key={step.id} step={step} />
  if (step.widget === 'riemann') return <Riemann key={step.id} />
  if (step.widget === 'epsilon-delta') return <EpsilonDelta />
  if (step.widget === 'error-table') return <ErrorTable />
  if (step.widget === 'area-function') return <AreaFunction />
  if (step.widget === 'samples') return <Samples />
  if (step.widget === 'asymptote') return <Asymptote />
  if (step.widget === 'live-graph') return <LiveGraph key={step.id} step={step} dark={dark} />
  if (step.widget === 'place-value') return <PlaceValue />
  if (step.widget === 'tree') return <TreeExplorer key={step.id} start={STARTS[step.id] || '2+3*4'} engine={engineFor(step)} />
  if (step.widget === 'e-limit') return <ELimit />
  if (step.widget === 'substitution') return <Substitution key={step.id} start={STARTS[step.id] || 'x^2'} engine={engineFor(step)} />
  if (step.widget === 'unit-circle') return <UnitCircle />
  if (step.widget === 'two-coords') return <TwoCoords />
  if (step.widget === 'map-x') return <MapX />
  if (step.widget === 'nice-step') return <NiceStep />
  return null
}
