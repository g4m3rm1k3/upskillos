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

const REFERENCE = referenceFiles(STEPS.length)
const HOST = loadFunctions(referenceSource(STEPS.length), ['dragView', 'zoom', 'toWorldX', 'toWorldY', 'dragCamera'])
const START_CAMERA = { turn: -0.6, tilt: 0.55 }
const START_VIEW = { xmin: -10, xmax: 10, ymin: -6.25, ymax: 6.25, ...PICTURE }
const stepOf = id => STEPS.findIndex(s => s.id === id) + 1
const NEEDS = { run: stepOf('gr-define-variables'), makeFunction: stepOf('gr-make-function'), drawGraph: stepOf('gr-draw-graph'), drawTrace: stepOf('gr-trace'), makeFunction2: stepOf('gr-two-variables'), drawContours: stepOf('gr-contours'), drawGraph3D: stepOf('gr-graph3d') }

const show = v => typeof v === 'number' ? fmtNumber(Number(v.toPrecision(10)))
  : typeof v === 'string' ? v
    : Array.isArray(v) && v.every(x => typeof x === 'number') ? `{${v.map(x => fmtNumber(Number(x.toPrecision(10)))).join(', ')}}`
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
  const submit = event => { event.preventDefault(); if (!input.trim()) return; update({ lines: [...lines, input.trim()].slice(-60) }); setInput('') }
  return <div className="gr-calc-page">
    <ol className="gr-history" ref={list} aria-label="Calculation history" aria-live="polite">
      {!lines.length && <li className="gr-history-empty"><p>Type a calculation and press Enter.</p><p className="gr-muted">Try <code>2+3*4</code>, <code>r:=2</code>, <code>pi r^2</code>, <code>f(x):=x^2-3x</code>, <code>f(5)</code>, <code>ans/2</code>. Once Module 12 is built: <code>zeros(x^2-2, x)</code>, <code>integral(x^2, x, 0, 3)</code>, <code>d(x^3, x)</code>, <code>solve(cos(x) = x, x)</code>.</p></li>}
      {lines.map((line, i) => { const r = results[i]; return <li key={i}>
        <button type="button" className="gr-history-line" onClick={() => { setInput(line); field.current?.focus() }} title="Copy into the entry line"><code>{line}</code></button>
        <span className={r && !r.ok ? 'gr-history-error' : 'gr-history-value'}>{!r ? (busy ? '…' : '') : r.ok ? show(r.value) : r.error}</span>
      </li> })}
    </ol>
    <form className="gr-entry-line" onSubmit={submit}>
      <input ref={field} value={input} onChange={e => setInput(e.target.value)} aria-label="Entry line: type a calculation and press Enter" placeholder="2+3*4,  a:=5,  f(x):=x^2+1" spellCheck={false} autoFocus />
      <button type="submit" className="gr-primary" disabled={!input.trim()}>Enter</button>
      <button type="button" onClick={() => update({ lines: [] })} disabled={!lines.length}>Clear history</button>
    </form>
  </div>
}

function GraphsPage({ source, calc, update, colors, canTrace }) {
  const canvas = useRef(null), drag = useRef(null), state = useRef({}), busy = useRef(false), pending = useRef(false)
  const [view, setView] = useState(START_VIEW)
  const [trace, setTrace] = useState(null)
  const [errors, setErrors] = useState([])
  const [pictureError, setPictureError] = useState(null)
  const texts = calc.functions
  state.current = { source, texts, view, trace, lines: calc.lines, colors }

  // One drawing in flight at a time; if the view changes meanwhile, draw again with the latest view.
  async function draw() {
    if (busy.current) { pending.current = true; return }
    busy.current = true
    const s = state.current
    const v = JSON.stringify(s.view)
    const picture = `var __errors = []
var __m = {}
for (const line of ${JSON.stringify(s.lines)}) { try { run(line, __m) } catch (e) {} }
var __fns = ${JSON.stringify(s.texts)}.map(text => {
  if (!text.trim()) { __errors.push(null); return () => NaN }
  try { const f = makeFunction(text, 'x', __m); f(0.5); __errors.push(null); return f } catch (e) { __errors.push(e.message); return () => NaN }
})
drawGraph(ctx, ${v}, __fns)
${s.trace !== null && canTrace ? `__fns.forEach(f => drawTrace(ctx, ${v}, f, ${s.trace}))` : ''}`
    const response = await runInSandbox(s.source, ['__errors'], { picture, colors: s.colors })
    setPictureError(response.error || response.pictureError)
    setErrors(response.results?.[0]?.ok ? response.results[0].value : [])
    const bitmap = response.bitmap, target = canvas.current
    if (bitmap && target) { target.getContext('2d').drawImage(bitmap, 0, 0, target.width, target.height); bitmap.close?.() }
    busy.current = false
    if (pending.current) { pending.current = false; draw() }
  }
  useEffect(() => { if (colors) draw() }, [source, texts, view, trace, colors, calc.lines]) // eslint-disable-line react-hooks/exhaustive-deps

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
      {texts.map((text, i) => <div key={i} className="gr-fn-row">
        <label><span className="gr-swatch" style={{ background: colors?.curves[i] }} /><span className="gr-fn-name">f{i + 1}(x)=</span>
          <input value={text} onChange={e => update({ functions: texts.map((t, j) => j === i ? e.target.value : t) })} spellCheck={false} aria-label={`f${i + 1}(x)`} placeholder="type a function of x" /></label>
        {errors[i] && <p className="gr-error-text">{errors[i]}</p>}
      </div>)}
      <p className="gr-muted">Functions can use anything defined on the Calculator page, such as <code>a</code> after <code>a:=2</code>, or <code>f(x)</code> after <code>f(x):=…</code>.</p>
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

export default function CalculatorTab({ store, setStore, colors, request }) {
  const calc = { lines: [], functions: ['x^3/8 - 3x/2', 'cos(x)', '', ''], surface: 'sin(x) cos(y)', mode3d: 'surface', perspective: true, engine: 'mine', page: 'calculator', ...store.calc }
  const update = patch => setStore(s => ({ ...s, calc: { ...calc, ...s.calc, ...patch } }))
  const page = request?.page || calc.page
  useEffect(() => { if (request?.page) update({ page: request.page, ...(request.functions ? { functions: [...request.functions, '', '', ''].slice(0, 4) } : {}), ...(request.surface ? { surface: request.surface } : {}) }) }, [request]) // eslint-disable-line react-hooks/exhaustive-deps
  const mine = calc.engine === 'mine'
  const missing = useEngineCheck(store.files, mine)
  const needed = page === 'calculator' ? ['run'] : page === 'graphs3d' ? ['run', 'makeFunction2', 'drawGraph', calc.mode3d === 'contours' ? 'drawContours' : 'drawGraph3D'] : ['run', 'makeFunction', 'drawGraph']
  const gaps = needed.filter(n => missing.includes(n))
  const usingMine = mine && !gaps.length
  const source = useMemo(() => usingMine ? store.files : REFERENCE, [usingMine, store.files])
  const canTrace = !usingMine || !missing.includes('drawTrace')
  return <section className="gr-calculator" aria-label="Calculator">
    <header className="gr-calc-bar">
      <div className="gr-doc-tabs" role="tablist" aria-label="Pages">
        {[['calculator', '1.1 Calculator'], ['graphs', '1.2 Graphs'], ['graphs3d', '1.3 3D Graphs']].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={page === id} onClick={() => update({ page: id })}>{label}</button>)}
      </div>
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
    {page === 'calculator' ? <CalculatorPage source={source} calc={calc} update={update} request={request} /> : page === 'graphs3d' ? <Graphs3DPage source={source} calc={calc} update={update} colors={colors} /> : <GraphsPage source={source} calc={calc} update={update} colors={colors} canTrace={canTrace} />}
  </section>
}
