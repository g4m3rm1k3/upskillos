// The calculator the learner built, in the style of a TI-Nspire document: page 1.1 is a Calculator
// (history, := definitions, ans), page 1.2 is Graphs (a function list, drag, zoom, trace) and page 1.3
// is 3D Graphs (a surface z = f(x, y) to orbit, or its contour map). All of them run
// the learner's own project in the sandbox; a switch runs the reference engine instead, and if
// the learner's engine is missing a piece the page says which step adds it and uses the reference.
import { useEffect, useMemo, useRef, useState } from 'react'
import { STEPS } from './curriculum.js'
import { referenceFiles, referenceSource } from './reference.js'
import { PICTURE, loadFunctions } from './runner-core.js'
import { runInSandbox } from './sandbox.js'
import { fmtNumber, literal } from './values.jsx'
import { HELP_GROUPS, HELP_TOPICS } from './help-topics.js'
import { GeometryPage, MatrixPage, SimulationPage } from './WorkshopPages.jsx'
import { LogicPage, NetworkPage } from './DiscretePages.jsx'
import { COMMAND_HELP, errorNote, normalizeLine, readGraphEntry, sliderLines, usageProblem, valueNote } from './help.js'

const REFERENCE = referenceFiles(STEPS.length)
const HOST = loadFunctions(referenceSource(STEPS.length), ['dragView', 'zoom', 'toWorldX', 'toWorldY', 'dragCamera'])
const START_CAMERA = { turn: -0.6, tilt: 0.55 }
const START_VIEW = { xmin: -10, xmax: 10, ymin: -6.25, ymax: 6.25, ...PICTURE }
const stepOf = id => STEPS.findIndex(s => s.id === id) + 1
const definedAt = name => STEPS.findIndex(s => s.code.some(op => (op.append ?? op.code ?? '').includes(`function ${name}(`))) + 1
const PAGES = [['calculator', '1.1 Calculator'], ['graphs', '1.2 Graphs'], ['graphs3d', '1.3 3D Graphs'], ['simulation', '1.4 Simulation'], ['geometry', '1.5 Geometry'], ['matrix', '1.6 Matrix'], ['logic', '1.7 Logic'], ['networks', '1.8 Networks']]
const PLOTTERS = { implicit: 'plotImplicit', inequality: 'plotImplicit', polar: 'plotPolar', parametric: 'plotParametric', slopefield: 'drawSlopeField' }
const PLOTTER_STEP = Object.fromEntries(Object.values(PLOTTERS).map(name => [name, definedAt(name)]))
const NEEDS = { run: stepOf('gr-define-variables'), makeFunction: stepOf('gr-make-function'), drawGraph: stepOf('gr-draw-graph'), drawTrace: stepOf('gr-trace'), makeFunction2: stepOf('gr-two-variables'), drawContours: stepOf('gr-contours'), drawGraph3D: stepOf('gr-graph3d'), runSetup: definedAt('runSetup'), fitView: definedAt('fitView'), circleThrough: definedAt('circleThrough'), reduceSteps: definedAt('reduceSteps'), counterexample: definedAt('counterexample'), colourGraph: definedAt('colourGraph') }

const show = v => v === null ? 'undefined' : typeof v === 'number' && Number.isNaN(v) ? 'undefined' : typeof v === 'number' ? fmtNumber(Number(v.toPrecision(10)))
  : typeof v === 'string' ? v
    : Array.isArray(v) && v.every(x => typeof x === 'number') ? `{${v.map(x => fmtNumber(Number(x.toPrecision(10)))).join(', ')}}`
      : Array.isArray(v) && v.length && v.every(x => typeof x === 'string') ? `{${v.join(', ')}}`
      : literal(v)

/** Which of the calculator's functions the learner's project defines. */
function useEngineCheck(project, mine) {
  const [missing, setMissing] = useState([])
  useEffect(() => {
    if (!mine) { setMissing([]); return }
    let live = true
    const timer = setTimeout(async () => {
      const response = await runInSandbox(project, [`[${Object.keys(NEEDS).map(n => `typeof ${n}`).join(', ')}]`])
      if (!live) return
      const types = response.results?.[0]?.value
      setMissing(Array.isArray(types) ? Object.keys(NEEDS).filter((n, i) => types[i] !== 'function') : Object.keys(NEEDS))
    }, 300)
    return () => { live = false; clearTimeout(timer) }
  }, [project, mine])
  return missing
}

function CalculatorPage({ source, calc, update, request }) {
  const [input, setInput] = useState(request?.line || '')
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)
  const list = useRef(null)
  const field = useRef(null)
  const lines = calc.lines
  useEffect(() => {
    let live = true
    if (!lines.length) { setResults([]); return }
    setBusy(true)
    runInSandbox(source, [`(() => { const m = {}; return ${JSON.stringify(lines)}.map(line => { try { return { ok: true, value: run(line, m) } } catch (e) { return { ok: false, error: e.message } } }) })()`]).then(response => {
      if (!live) return
      setResults(response.error ? lines.map(() => ({ ok: false, error: response.error })) : response.results[0].ok ? response.results[0].value : lines.map(() => ({ ok: false, error: response.results[0].error })))
      setBusy(false)
    })
    return () => { live = false }
  }, [source, lines])
  useEffect(() => { list.current?.scrollTo?.({ top: list.current.scrollHeight }) }, [results])
  useEffect(() => { if (request?.line) { setInput(request.line); field.current?.focus() } }, [request])
  const submit = event => { event.preventDefault(); if (!input.trim()) return; update({ lines: [...lines, normalizeLine(input.trim())].slice(-60) }); setInput('') }
  const use = text => { setInput(text); field.current?.focus() }
  return <div className="gr-calc-page">
    <ol className="gr-history" ref={list} aria-label="Calculation history" aria-live="polite">
      {!lines.length && <li className="gr-history-empty"><p>Type a calculation and press Enter.</p><p className="gr-muted">Try <code>2+3*4</code>, <code>r:=2</code>, <code>pi r^2</code>, <code>f(x):=x^2-3x</code>, <code>f(5)</code>, <code>ans/2</code>. Once the finished-calculator module is built: <code>zeros(x^2-2, x)</code>, <code>integral(x^2, x, 0, 3)</code>, <code>d(x^3, x)</code>, <code>solve(cos(x) = x, x)</code>. Open <strong>Commands</strong> below for the full list.</p></li>}
      {lines.map((line, i) => { const r = results[i], usage = usageProblem(line), note = !r || usage ? null : r.ok ? valueNote(line, r.value) : errorNote(line, r.error); return <li key={i}>
        <button type="button" className="gr-history-line" onClick={() => use(line)} title="Copy into the entry line"><code>{line}</code></button>
        <span className={usage || (r && !r.ok) ? 'gr-history-error' : 'gr-history-value'}>{usage || (!r ? (busy ? '…' : '') : r.ok ? show(r.value) : r.error)}</span>
        {note && <span className="gr-history-note">{note}</span>}
      </li> })}
    </ol>
    <form className="gr-entry-line" onSubmit={submit}>
      <input ref={field} value={input} onChange={e => setInput(e.target.value)} aria-label="Entry line: type a calculation and press Enter" placeholder="2+3*4,  a:=5,  f(x):=x^2+1" spellCheck={false} autoFocus />
      <button type="submit" className="gr-primary" disabled={!input.trim()}>Enter</button>
      <button type="button" onClick={() => update({ lines: [] })} disabled={!lines.length}>Clear history</button>
    </form>
    <details className="gr-commands">
      <summary>Commands</summary>
      <p className="gr-muted">Everything else is ordinary maths: + − * / ^, sin cos tan, sqrt, ln, exp, abs, pi, e. Define with <code>a:=2</code> or <code>f(x):=x^2</code>. Choose a command to put its example on the entry line.</p>
      <ul>{COMMAND_HELP.map(c => <li key={c.name}><button type="button" onClick={() => use(c.example)}><code>{c.usage}</code></button><span>{c.does}</span></li>)}</ul>
    </details>
  </div>
}

const KIND_LABEL = { function: 'function of x', implicit: 'equation in x and y', inequality: 'inequality: the shaded side holds', polar: 'polar', parametric: 'parametric', slopefield: 'slope field' }
const showT = text => text.replace(/^2pi$/, '2π').replace(/pi/g, 'π')
const kindLabel = en => `${KIND_LABEL[en.kind]}${en.t0 !== undefined ? `, t from ${showT(en.t0)} to ${showT(en.t1)}` : ''}${en.domain ? ', only where the condition holds' : ''}`

function GraphsPage({ source, calc, update, colors, canTrace }) {
  const canvas = useRef(null), drag = useRef(null), state = useRef({}), busy = useRef(false), pending = useRef(false)
  const [view, setView] = useState(START_VIEW)
  const [trace, setTrace] = useState(null)
  const [errors, setErrors] = useState([])
  const [tableValues, setTableValues] = useState([])
  const [pictureError, setPictureError] = useState(null)
  const texts = calc.functions
  const sliders = sliderLines(calc.lines)
  const tableStart = Number(calc.tableStart ?? -3), tableStep = Number(calc.tableStep ?? 1)
  const table = Number.isFinite(tableStart) && Number.isFinite(tableStep) && tableStep > 0 ? Array.from({ length: 11 }, (_, k) => Number((tableStart + k * tableStep).toPrecision(12))) : []
  const tableKey = table.join(',')
  state.current = { source, texts, view, trace, lines: calc.lines, colors, table }

  // One drawing in flight at a time; if the view changes meanwhile, draw again with the latest view.
  async function draw() {
    if (busy.current) { pending.current = true; return }
    busy.current = true
    const s = state.current
    const v = JSON.stringify(s.view)
    // Each entry is read as a function, an equation, a polar or parametric curve, or a slope field,
    // and drawn by the plotting function of the learner's engine built for it (Modules 5, 11 and 30).
    const entries = s.texts.map(readGraphEntry)
    const picture = `var __entries = ${JSON.stringify(entries)}
var __errors = __entries.map(() => null)
var __m = {}
for (const line of ${JSON.stringify(s.lines)}) { try { run(line, __m) } catch (e) {} }
var __test = (v, op) => op === '<' ? v < 0 : op === '<=' ? v <= 0 : op === '>' ? v > 0 : v >= 0
// A {condition} becomes a mask: the curve is drawn only where every comparison holds.
var __masks = __entries.map((en, i) => {
  if (!en.domain) return () => true
  try { const parts = en.domain.map(c => ({ F: makeFunction2(c.expr, 'x', 'y', __m), op: c.op })); return (x, y) => parts.every(c => __test(c.F(x, y), c.op)) } catch (e) { __errors[i] = 'In the condition: ' + e.message; return () => false }
})
var __fns = __entries.map((en, i) => {
  if (en.kind !== 'function') return () => NaN
  try { const f = makeFunction(en.expr, 'x', __m); f(0.5); const ok = __masks[i]; return x => ok(x, 0) ? f(x) : NaN } catch (e) { __errors[i] = e.message; return () => NaN }
})
var __table = ${JSON.stringify(s.table)}.map(x => __fns.map((f, i) => __entries[i].kind === 'function' ? f(x) : null))
var __have = { makeFunction2: typeof makeFunction2 === 'function', ${Object.values(PLOTTERS).map(n => `${n}: typeof ${n} === 'function'`).join(', ')} }
var __step = ${JSON.stringify(PLOTTER_STEP)}
var __plotter = ${JSON.stringify(PLOTTERS)}
drawGraph(ctx, ${v}, __fns)
__entries.forEach((en, i) => {
  if (en.kind === 'error') { __errors[i] = en.error; return }
  const name = __plotter[en.kind]
  if (!name) return
  if (!__have[name] || !__have.makeFunction2) { __errors[i] = 'Your project has no ' + name + ' yet (step ' + __step[name] + ' adds it). Switch the engine to Reference to draw it now.'; return }
  const color = colors.curves[i % colors.curves.length], ok = __masks[i], V = ${v}
  try {
    const t0 = en.t0 === undefined ? 0 : calculate(en.t0, __m), t1 = en.t1 === undefined ? 0 : calculate(en.t1, __m)
    const masked2 = F => (x, y) => ok(x, y) ? F(x, y) : NaN
    if (en.kind === 'implicit') { const F = makeFunction2(en.expr, 'x', 'y', __m); F(0.5, 0.5); plotImplicit(ctx, V, masked2(F), color) }
    if (en.kind === 'inequality') {
      // Shade every small square whose centre satisfies the inequality, then draw the boundary.
      const F = makeFunction2(en.expr, 'x', 'y', __m); F(0.5, 0.5)
      const size = 5
      ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = color
      for (let px = 0; px < V.width; px += size) for (let py = 0; py < V.height; py += size) {
        const x = V.xmin + (px + size / 2) / V.width * (V.xmax - V.xmin), y = V.ymax - (py + size / 2) / V.height * (V.ymax - V.ymin)
        if (ok(x, y) && __test(F(x, y), en.op)) ctx.fillRect(px, py, size, size)
      }
      ctx.restore()
      plotImplicit(ctx, V, masked2(F), color)
    }
    if (en.kind === 'slopefield') { const f = makeFunction2(en.expr, 'x', 'y', __m); f(0.5, 0.5); drawSlopeField(ctx, V, f, color) }
    if (en.kind === 'polar') { const r = makeFunction(en.expr, 't', __m); r(0.5); plotPolar(ctx, V, r, t0, t1, color) }
    if (en.kind === 'parametric') { const fx = makeFunction(en.x, 't', __m), fy = makeFunction(en.y, 't', __m); fx(0.5); fy(0.5); plotParametric(ctx, V, fx, fy, t0, t1, color) }
  } catch (e) { __errors[i] = e.message }
})
${s.trace !== null && canTrace ? `__fns.forEach((f, i) => { if (__entries[i].kind === 'function') drawTrace(ctx, ${v}, f, ${s.trace}) })` : ''}`
    const response = await runInSandbox(s.source, ['__errors', '__table'], { picture, colors: s.colors })
    setPictureError(response.error || response.pictureError)
    setErrors(response.results?.[0]?.ok ? response.results[0].value : [])
    setTableValues(response.results?.[1]?.ok ? response.results[1].value : [])
    const bitmap = response.bitmap, target = canvas.current
    if (bitmap && target) { target.getContext('2d').drawImage(bitmap, 0, 0, target.width, target.height); bitmap.close?.() }
    busy.current = false
    if (pending.current) { pending.current = false; draw() }
  }
  useEffect(() => { if (colors) draw() }, [source, texts, view, trace, colors, calc.lines, tableKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const at = event => { const box = canvas.current.getBoundingClientRect(); const k = PICTURE.width / box.width; return [(event.clientX - box.left) * k, (event.clientY - box.top) * k] }
  useEffect(() => {
    const element = canvas.current
    const wheel = event => { event.preventDefault(); const [px, py] = at(event); setView(v => HOST.zoom(v, event.deltaY > 0 ? 1.15 : 1 / 1.15, HOST.toWorldX(px, v), HOST.toWorldY(py, v))) }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [])
  const key = event => {
    const d = { ArrowLeft: [32, 0], ArrowRight: [-32, 0], ArrowUp: [0, 32], ArrowDown: [0, -32] }[event.key]
    if (d) { event.preventDefault(); setView(v => HOST.dragView(v, d[0], d[1])) }
    if (event.key === '+' || event.key === '=' || event.key === '-') { event.preventDefault(); setView(v => HOST.zoom(v, event.key === '-' ? 1.25 : 0.8, (v.xmin + v.xmax) / 2, (v.ymin + v.ymax) / 2)) }
  }
  return <div className="gr-graphs-page">
    <aside className="gr-fn-list" aria-label="Functions">
      {texts.map((text, i) => { const kind = readGraphEntry(text).kind; return <div key={i} className="gr-fn-row">
        <label><span className="gr-swatch" style={{ background: colors?.curves[i] }} /><span className="gr-fn-name">{i + 1}</span>
          <input value={text} onChange={e => update({ functions: texts.map((t, j) => j === i ? e.target.value : t) })} spellCheck={false} aria-label={`Graph ${i + 1}`} placeholder={['x^2 - 3,  or  y = sin(x)', 'x^2 + y^2 = 9', 'r = 2cos(3t)', "(cos(3t), sin(2t))  or  y' = x - y"][i] || 'type something to graph'} /></label>
        {text.trim() && kind !== 'error' && <span className="gr-fn-kind">{kindLabel(readGraphEntry(text))}</span>}
        {errors[i] && <p className="gr-error-text">{errors[i]}</p>}
      </div> })}
      {sliders.length > 0 && <div className="gr-sliders" role="group" aria-label="Sliders for numbers defined on the Calculator page">
        <strong>Sliders</strong>
        {sliders.map(sl => { const hi = 10 ** Math.max(1, Math.ceil(Math.log10(Math.abs(sl.value) || 1))); return <label key={sl.name}><code>{sl.name}</code>
          <input type="range" min={-hi} max={hi} step={hi / 100} value={sl.value} onChange={e => update({ lines: calc.lines.map((l, j) => j === sl.index ? `${sl.name}:=${Number(Number(e.target.value).toFixed(4))}` : l) })} aria-label={`Slider for ${sl.name}`} />
          <output>{fmtNumber(sl.value)}</output></label> })}
      </div>}
      <details className="gr-table-values"><summary>Table of values</summary>
        <div className="gr-table-inputs"><label>Start x <input type="number" value={calc.tableStart ?? -3} onChange={e => update({ tableStart: e.target.value })} /></label><label>Step <input type="number" min="0" value={calc.tableStep ?? 1} onChange={e => update({ tableStep: e.target.value })} /></label></div>
        {table.length ? <div className="gr-table-wrap"><table className="gr-trace"><thead><tr><th scope="col">x</th>{texts.map((t, i) => readGraphEntry(t).kind === 'function' && <th key={i} scope="col"><span className="gr-swatch" style={{ background: colors?.curves[i] }} /> {i + 1}</th>)}</tr></thead>
          <tbody>{table.map((x, r) => <tr key={r}><th scope="row">{fmtNumber(x)}</th>{texts.map((t, i) => readGraphEntry(t).kind === 'function' && <td key={i}>{(v => v === null || v === undefined || Number.isNaN(v) ? '—' : fmtNumber(Number(v.toPrecision(6))))(tableValues[r]?.[i])}</td>)}</tr>)}</tbody></table></div>
          : <p className="gr-error-text">The step must be a positive number.</p>}
        <p className="gr-muted">Functions of x only. A dash means undefined there.</p>
      </details>
      <details className="gr-graph-help"><summary>What can I graph?</summary><ul>
        <li><code>x^2 - 3</code> or <code>y = x^2 - 3</code>: a function of x.</li>
        <li><code>x^2 + y^2 = 9</code>: any equation in x and y, drawn by marching squares (Module 11).</li>
        <li><code>r = 1 + cos(t)</code>: a polar curve, t from 0 to 2π.</li>
        <li><code>(cos(t), sin(2t))</code>: a parametric curve, t from 0 to 2π.</li>
        <li><code>y' = x - y</code>: the slope field of a differential equation (Module 30).</li>
        <li><code>y &lt; x^2</code> or <code>x^2 + y^2 &lt;= 9</code>: an inequality, with the side where it holds shaded.</li>
        <li><code>x^2 {'{'}x &lt; 0{'}'}</code>: only the part where the condition holds. Put <code>x {'{'}x &gt;= 0{'}'}</code> in the next row and the two make one piecewise function.</li>
        <li><code>r = cos(t/2), 0, 4pi</code> or <code>(cos(t), sin(t)), 0, pi</code>: choose the t-range.</li>
      </ul><p className="gr-muted">Names defined on the Calculator page work here. Define a number such as <code>a:=2</code> there, use <code>a</code> here, and it gets a slider.</p></details>
      <div className="gr-view-readout"><strong>Window</strong><span>x: {view.xmin.toFixed(2)} to {view.xmax.toFixed(2)}</span><span>y: {view.ymin.toFixed(2)} to {view.ymax.toFixed(2)}</span><button type="button" onClick={() => setView(START_VIEW)}>Reset window</button></div>
    </aside>
    <div className="gr-graph-area">
      <canvas ref={canvas} width={PICTURE.width * 2} height={PICTURE.height * 2} className="gr-live gr-graph-canvas" tabIndex={0}
        role="img" aria-label={`Graph of ${texts.filter(t => t.trim()).join(', ') || 'no functions'}. Drag or arrow keys to pan, scroll or plus and minus to zoom.`}
        onKeyDown={key}
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = at(event) }}
        onPointerUp={() => { drag.current = null }}
        onPointerLeave={() => setTrace(null)}
        onPointerMove={event => {
          const [px, py] = at(event)
          if (drag.current) { const [lx, ly] = drag.current; drag.current = [px, py]; setView(v => HOST.dragView(v, px - lx, py - ly)) }
          else setTrace(Math.round(px))
        }} />
      {pictureError && <p className="gr-feedback gr-error" role="alert">The graph could not be drawn: {pictureError}</p>}
      <p className="gr-muted">Drag to pan · scroll or + / − to zoom about the mouse · hover to trace{canTrace ? '' : ' (trace arrives in step ' + NEEDS.drawTrace + ')'}</p>
    </div>
  </div>
}

function Graphs3DPage({ source, calc, update, colors }) {
  const canvas = useRef(null), drag = useRef(null), state = useRef({}), busy = useRef(false), pending = useRef(false)
  const [camera, setCamera] = useState(START_CAMERA)
  const [error, setError] = useState(null)
  const [pictureError, setPictureError] = useState(null)
  const text = calc.surface
  const mode = calc.mode3d
  state.current = { source, text, camera, mode, perspective: calc.perspective, lines: calc.lines, colors }

  async function draw() {
    if (busy.current) { pending.current = true; return }
    busy.current = true
    const s = state.current
    const view3 = { ...PICTURE, scale: 30, ...(s.perspective ? { distance: 14 } : {}) }
    const picture = `var __error = null
var __m = {}
for (const line of ${JSON.stringify(s.lines)}) { try { run(line, __m) } catch (e) {} }
var __f = (x, y) => NaN
try { __f = makeFunction2(${JSON.stringify(s.text || '0')}, 'x', 'y', __m); __f(0.5, 0.5) } catch (e) { __error = e.message; __f = (x, y) => NaN }
${s.mode === 'contours'
    ? `drawGraph(ctx, ${JSON.stringify(START_VIEW)}, [])
var __z = []
for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) { const z = __f(-10 + i / 2, -6.25 + j * 12.5 / 40); if (Number.isFinite(z)) __z.push(z) }
if (__z.length) { const lo = Math.min(...__z), hi = Math.max(...__z); const levels = []; for (let k = 1; k < 10; k++) levels.push(lo + (hi - lo) * k / 10); drawContours(ctx, ${JSON.stringify(START_VIEW)}, __f, levels, colors.curves[0]) }`
    : `drawGraph3D(ctx, ${JSON.stringify(view3)}, ${JSON.stringify(s.camera)}, __f)`}`
    const response = await runInSandbox(s.source, ['__error'], { picture, colors: s.colors })
    setPictureError(response.error || response.pictureError)
    setError(response.results?.[0]?.ok ? response.results[0].value : null)
    const bitmap = response.bitmap, target = canvas.current
    if (bitmap && target) { target.getContext('2d').drawImage(bitmap, 0, 0, target.width, target.height); bitmap.close?.() }
    busy.current = false
    if (pending.current) { pending.current = false; draw() }
  }
  useEffect(() => { if (colors) draw() }, [source, text, camera, mode, calc.perspective, colors, calc.lines]) // eslint-disable-line react-hooks/exhaustive-deps

  const at = event => { const box = canvas.current.getBoundingClientRect(); const k = PICTURE.width / box.width; return [(event.clientX - box.left) * k, (event.clientY - box.top) * k] }
  const key = event => {
    if (mode === 'contours') return
    const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key]
    if (d) { event.preventDefault(); setCamera(c => HOST.dragCamera(c, d[0], d[1])) }
  }
  return <div className="gr-graphs-page">
    <aside className="gr-fn-list" aria-label="Surface">
      <div className="gr-fn-row">
        <label><span className="gr-fn-name">z = f(x, y) =</span>
          <input value={text} onChange={e => update({ surface: e.target.value })} spellCheck={false} aria-label="Surface z = f(x, y)" placeholder="type a function of x and y" /></label>
        {error && <p className="gr-error-text">{error}</p>}
      </div>
      <div className="gr-engine" role="group" aria-label="View">
        <button type="button" aria-pressed={mode !== 'contours'} onClick={() => update({ mode3d: 'surface' })}>Surface</button>
        <button type="button" aria-pressed={mode === 'contours'} onClick={() => update({ mode3d: 'contours' })}>Contour map</button>
      </div>
      {mode !== 'contours' && <label className="gr-check"><input type="checkbox" checked={calc.perspective} onChange={e => update({ perspective: e.target.checked })} /> Perspective</label>}
      <p className="gr-muted">Try <code>sin(x) cos(y)</code>, <code>(x^2 - y^2)/8</code>, <code>4exp(-(x^2+y^2)/8)</code>, <code>sqrt(16 - x^2 - y^2)</code>. Names from the Calculator page work here too.</p>
      {mode !== 'contours' && <div className="gr-view-readout"><strong>Camera</strong><span>turn {camera.turn.toFixed(2)}, tilt {camera.tilt.toFixed(2)}</span><button type="button" onClick={() => setCamera(START_CAMERA)}>Reset camera</button></div>}
    </aside>
    <div className="gr-graph-area">
      <canvas ref={canvas} width={PICTURE.width * 2} height={PICTURE.height * 2} className={`gr-live gr-graph-canvas ${mode === 'contours' ? 'gr-still' : ''}`} tabIndex={0}
        role="img" aria-label={`${mode === 'contours' ? 'Contour map' : 'Surface'} of z = ${text || 'nothing'}.${mode === 'contours' ? '' : ' Drag or use the arrow keys to orbit.'}`}
        onKeyDown={key}
        onPointerDown={event => { if (mode === 'contours') return; event.currentTarget.setPointerCapture(event.pointerId); drag.current = at(event) }}
        onPointerUp={() => { drag.current = null }}
        onPointerMove={event => {
          if (!drag.current) return
          const [px, py] = at(event), [lx, ly] = drag.current
          drag.current = [px, py]
          setCamera(c => HOST.dragCamera(c, px - lx, py - ly))
        }} />
      {pictureError && <p className="gr-feedback gr-error" role="alert">The surface could not be drawn: {pictureError}</p>}
      <p className="gr-muted">{mode === 'contours' ? 'Nine level curves, evenly spaced between the lowest and highest values in view.' : 'Drag or arrow keys to orbit · x and y run from −5 to 5 · colour shows height, shading shows light'}</p>
    </div>
  </div>
}

/** The Help menu: a contents page of topics, then a short lesson per topic with examples that load into the calculator. */
function HelpPanel({ topicId, onTopic, onLoad, onClose }) {
  const index = HELP_TOPICS.findIndex(t => t.id === topicId)
  const topic = HELP_TOPICS[index]
  const [prev, next] = [HELP_TOPICS[index - 1], HELP_TOPICS[index + 1]]
  const body = useRef(null)
  // Moving between topics starts at the top and moves keyboard focus there; opening the panel does not steal focus.
  const opened = useRef(false)
  useEffect(() => {
    if (!opened.current) { opened.current = true; return }
    body.current?.scrollTo?.({ top: 0 }); body.current?.querySelector('h3, nav button')?.focus?.()
  }, [topicId])
  return <aside className="gr-help" aria-label="Calculator help" ref={body}>
    <header className="gr-help-head">
      {topic ? <button type="button" onClick={() => onTopic(null)}>← All topics</button> : <strong>Help</strong>}
      <span className="gr-muted">{topic ? topic.group : 'What the calculator can do, with examples to load'}</span>
      <button type="button" onClick={onClose} aria-label="Close help">×</button>
    </header>
    {!topic ? <nav className="gr-help-topics" aria-label="Help topics">
      {HELP_GROUPS.map(({ group, topics }) => <div key={group}><span className="gr-eyebrow">{group}</span>
        {topics.map(t => <button key={t.id} type="button" onClick={() => onTopic(t.id)}>{t.title}{' '}<small>{t.examples.length} examples</small></button>)}
      </div>)}
    </nav> : <article className="gr-help-body">
      <h3 tabIndex={-1}>{topic.title}</h3>
      <p>{topic.body}</p>
      <ul className="gr-help-examples">{topic.examples.map(ex => <li key={ex.label}>
        <div><strong>{ex.label}</strong><span>{ex.explain}</span>
          <code>{[...(ex.load.lines || []), ...(ex.load.functions || []), ...(ex.load.surface ? [`z = ${ex.load.surface}`] : []), ...(ex.load.sim ? [`a = (${ex.load.sim.ax}, ${ex.load.sim.ay})`, `start (${ex.load.sim.x}, ${ex.load.sim.y}) moving (${ex.load.sim.vx}, ${ex.load.sim.vy})`] : []), ...(ex.load.geometry ? ex.load.geometry.split('\n') : []), ...(ex.load.matrix ? [ex.load.matrix.split('\n').join(' ; ')] : []), ...(ex.load.logic ? [...ex.load.logic.formulas.split('\n'), ...(ex.load.logic.conclusion ? ['∴ ' + ex.load.logic.conclusion] : [])] : []), ...(ex.load.network ? [ex.load.network.text.split('\n').join(', ')] : [])].join('   ·   ')}</code></div>
        <button type="button" className="gr-primary" onClick={() => onLoad(ex.load)} aria-label={`Load example: ${ex.label}`}>Load</button>
      </li>)}</ul>
      <footer className="gr-help-nav">
        {prev ? <button type="button" onClick={() => onTopic(prev.id)}>← {prev.title}</button> : <span />}
        {next && <button type="button" onClick={() => onTopic(next.id)}>{next.title} →</button>}
      </footer>
    </article>}
  </aside>
}

export default function CalculatorTab({ store, setStore, colors, request }) {
  const calc = { lines: [], functions: ['x^3/8 - 3x/2', 'cos(x)', '', ''], surface: 'sin(x) cos(y)', mode3d: 'surface', perspective: true, engine: 'mine', page: 'calculator', ...store.calc }
  const update = patch => setStore(s => ({ ...s, calc: { ...calc, ...s.calc, ...patch } }))
  // A request opens its page once; after that the page tabs choose again (request.at marks it as used).
  const asked = request ? request.page || 'calculator' : null
  const page = asked && calc.requestAt !== request.at ? asked : calc.page
  useEffect(() => { if (asked) update({ page: asked, requestAt: request.at, ...(request.functions ? { functions: [...request.functions, '', '', ''].slice(0, 4) } : {}), ...(request.surface ? { surface: request.surface } : {}) }) }, [request]) // eslint-disable-line react-hooks/exhaustive-deps
  const mine = calc.engine === 'mine'
  // Loading an example replaces what it names and remounts the page, so its view and entry line start fresh.
  const [loadKey, setLoadKey] = useState(0)
  const load = example => {
    update({ page: example.page, ...(example.lines || example.page === 'calculator' ? { lines: example.lines || [] } : {}), ...(example.functions ? { functions: [...example.functions, '', '', ''].slice(0, 4) } : {}), ...(example.surface ? { surface: example.surface } : {}), ...(example.mode3d ? { mode3d: example.mode3d } : {}), ...(example.sim ? { sim: example.sim } : {}), ...(example.geometry ? { geometry: example.geometry } : {}), ...(example.matrix ? { matrix: example.matrix } : {}), ...(example.logic ? { logic: example.logic } : {}), ...(example.network ? { network: example.network } : {}) })
    setLoadKey(k => k + 1)
  }
  const missing = useEngineCheck(store.files, mine)
  const needed = { calculator: ['run'], graphs3d: ['run', 'makeFunction2', 'drawGraph', calc.mode3d === 'contours' ? 'drawContours' : 'drawGraph3D'], simulation: ['run', 'runSetup', 'fitView'], geometry: ['run', 'circleThrough'], matrix: ['reduceSteps'], logic: ['counterexample'], networks: ['colourGraph'] }[page] || ['run', 'makeFunction', 'drawGraph']
  const gaps = needed.filter(n => missing.includes(n))
  const usingMine = mine && !gaps.length
  const source = useMemo(() => usingMine ? store.files : REFERENCE, [usingMine, store.files])
  const canTrace = !usingMine || !missing.includes('drawTrace')
  return <section className="gr-calculator" aria-label="Calculator">
    <header className="gr-calc-bar">
      <div className="gr-doc-tabs" role="tablist" aria-label="Pages">
        {PAGES.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={page === id} onClick={() => update({ page: id })}>{label}</button>)}
      </div>
      <button type="button" className="gr-help-toggle" aria-pressed={!!calc.help} onClick={() => update({ help: !calc.help })}>? Help</button>
      <div className="gr-engine" role="group" aria-label="Which engine runs the calculator">
        <span className="gr-muted">Engine</span>
        <button type="button" aria-pressed={mine} onClick={() => update({ engine: 'mine' })}>My code</button>
        <button type="button" aria-pressed={!mine} onClick={() => update({ engine: 'reference' })}>Reference</button>
      </div>
    </header>
    <p className={`gr-engine-note ${usingMine ? 'gr-engine-mine' : ''}`} role="status">
      {usingMine ? 'Running your own project. Every answer and every pixel here comes from code you typed.'
        : mine ? `Your project has no ${gaps.join(' or ')} yet (step ${Math.max(...gaps.map(g => NEEDS[g]))} adds it), so this page is using the reference engine.`
          : 'Running the reference engine: the same code as the lessons\' solutions.'}
    </p>
    <div className={`gr-calc-body ${calc.help ? 'gr-with-help' : ''}`}>
      <div className="gr-calc-work">
        {page === 'calculator' ? <CalculatorPage key={loadKey} source={source} calc={calc} update={update} request={request} />
          : page === 'graphs3d' ? <Graphs3DPage key={loadKey} source={source} calc={calc} update={update} colors={colors} />
            : page === 'simulation' ? <SimulationPage key={loadKey} source={source} calc={calc} update={update} colors={colors} />
              : page === 'geometry' ? <GeometryPage key={loadKey} source={source} calc={calc} update={update} colors={colors} />
                : page === 'matrix' ? <MatrixPage key={loadKey} source={source} calc={calc} update={update} />
                  : page === 'logic' ? <LogicPage key={loadKey} source={source} calc={calc} update={update} />
                    : page === 'networks' ? <NetworkPage key={loadKey} source={source} calc={calc} update={update} colors={colors} />
                  : <GraphsPage key={loadKey} source={source} calc={calc} update={update} colors={colors} canTrace={canTrace} />}
      </div>
      {calc.help && <HelpPanel topicId={calc.helpTopic} onTopic={id => update({ helpTopic: id })} onLoad={load} onClose={() => update({ help: false })} />}
    </div>
  </section>
}
