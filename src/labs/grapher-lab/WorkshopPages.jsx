// The calculator's Simulation, Geometry and Matrix pages (1.4–1.6). Each one sends what the learner
// typed to the sandbox, where their own workshop functions do all the maths and drawing.
import { useEffect, useRef, useState } from 'react'
import { PICTURE } from './runner-core.js'
import { runInSandbox } from './sandbox.js'
import { fmtNumber } from './values.jsx'
import FramePlayer from './animation.jsx'
import { GEOMETRY_CALLS, GEOMETRY_START, MATRIX_EXAMPLES, MATRIX_START, SIM_CALLS, SIM_METHODS, SIM_PLOTS, SIM_PRESETS, SIM_START, geometryPicture, matrixCalls, readGeometry, readMatrix, simulationPicture, toCsv } from './workshop-pages.js'

const num = v => typeof v === 'number' ? fmtNumber(Number(v.toPrecision(6))) : String(v)

/** Run a sandbox job after the inputs settle, ignoring answers to inputs that have since changed. */
export function useSandboxJob(job, deps, delay = 350) {
  const [out, setOut] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    setBusy(true)
    const timer = setTimeout(async () => {
      const response = await job()
      if (live) { setOut(response); setBusy(false) }
    }, delay)
    return () => { live = false; clearTimeout(timer) }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return [out, busy]
}

const SIM_FIELDS = [['x', 'x₀'], ['y', 'y₀'], ['vx', 'vx₀'], ['vy', 'vy₀'], ['dt', 'Time step dt'], ['time', 'Run for (s)']]

export function SimulationPage({ source, calc, update, colors }) {
  const setup = { ...SIM_START, ...calc.sim }
  const set = patch => update({ sim: { ...setup, ...patch } })
  const [copied, setCopied] = useState(false)
  const [out, busy] = useSandboxJob(() => runInSandbox(source, SIM_CALLS, { picture: simulationPicture(setup, calc.lines), colors }), [source, JSON.stringify(setup), calc.lines, colors])
  const error = out?.error || out?.pictureError || (out?.results?.[0]?.ok ? out.results[0].value : out?.results?.[0]?.error)
  const summary = out?.results?.[1]?.ok ? out.results[1].value : null
  const rows = out?.results?.[2]?.ok ? out.results[2].value : []
  const preset = SIM_PRESETS.find(p => Object.entries(p.setup).every(([k, v]) => setup[k] === v))
  const copy = async () => { try { await navigator.clipboard.writeText(toCsv(rows)); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { setCopied(false) } }
  return <div className="gr-graphs-page">
    <aside className="gr-fn-list" aria-label="Simulation setup">
      <div className="gr-ws-presets" role="group" aria-label="Presets">
        {SIM_PRESETS.map(p => <button key={p.id} type="button" aria-pressed={preset?.id === p.id} onClick={() => update({ sim: { ...p.setup } })}>{p.label}</button>)}
      </div>
      {preset && <p className="gr-muted">{preset.note}</p>}
      <span className="gr-eyebrow">Acceleration (force ÷ mass)</span>
      {[['ax', 'aₓ ='], ['ay', 'a_y =']].map(([k, label]) => <div className="gr-fn-row" key={k}><label><span className="gr-fn-name">{label}</span>
        <input value={setup[k]} onChange={e => set({ [k]: e.target.value })} spellCheck={false} aria-label={`Acceleration ${k === 'ax' ? 'across' : 'up'}, in terms of t, x, y, vx, vy`} /></label></div>)}
      <p className="gr-muted">Use t, x, y, vx, vy and any name defined on the Calculator page, such as <code>k:=4</code>.</p>
      <span className="gr-eyebrow">Start and timing</span>
      <div className="gr-ws-grid">
        {SIM_FIELDS.map(([k, label]) => <label key={k}><span>{label}</span><input value={setup[k]} onChange={e => set({ [k]: e.target.value })} spellCheck={false} /></label>)}
      </div>
      <label className="gr-ws-select"><span>Method</span>
        <select value={setup.method} onChange={e => set({ method: e.target.value })}>{SIM_METHODS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label className="gr-ws-select"><span>Plot</span>
        <select value={setup.plot} onChange={e => set({ plot: e.target.value })}>{SIM_PLOTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      {summary && <div className="gr-view-readout" aria-live="polite"><strong>After {summary.steps} steps</strong>
        <span>t = {num(summary.last.t)}, x = {num(summary.last.x)}, y = {num(summary.last.y)}</span>
        <span>highest y = {num(summary.highest)}</span>
        <span>fastest speed = {num(summary.fastest)}</span>
        <button type="button" onClick={copy} disabled={!rows.length}>{copied ? 'Copied' : 'Copy data (CSV)'}</button></div>}
    </aside>
    <div className="gr-graph-area gr-picture">
      {out?.frames ? <FramePlayer key={JSON.stringify(setup) + calc.lines.join()} frames={out.frames} colors={colors} label="Simulation drawn by your code" />
        : <div className="gr-ws-empty" style={{ aspectRatio: `${PICTURE.width} / ${PICTURE.height}` }}>{busy ? 'Running…' : 'Nothing to draw yet.'}</div>}
      {error && <p className="gr-feedback gr-error" role="alert">{error}</p>}
      <p className="gr-muted">runSetup steps the state with your {SIM_METHODS.find(m => m[0] === setup.method)?.[1]} stepper; fitView frames the whole run; drawPath and dot draw each frame.</p>
    </div>
  </div>
}

export function GeometryPage({ source, calc, update, colors }) {
  const text = calc.geometry ?? GEOMETRY_START
  const canvas = useRef(null)
  const { objects, errors } = readGeometry(text)
  const [out] = useSandboxJob(() => runInSandbox(source, GEOMETRY_CALLS, { picture: geometryPicture(objects, calc.lines), colors }), [source, text, calc.lines, colors])
  useEffect(() => {
    const bitmap = out?.bitmap, target = canvas.current
    if (bitmap && target) { target.getContext('2d').drawImage(bitmap, 0, 0, target.width, target.height); bitmap.close?.() }
  }, [out])
  const value = i => out?.results?.[i]?.ok ? out.results[i].value : null
  const problems = [...errors, ...(value(0) || [])]
  const meets = value(1) || []
  const points = value(2) || []
  const failed = out?.error || out?.pictureError || out?.results?.find(r => !r.ok)?.error
  const pt = p => `(${num(p[0])}, ${num(p[1])})`
  return <div className="gr-graphs-page">
    <aside className="gr-fn-list" aria-label="Geometry objects">
      <label className="gr-ws-text"><span className="gr-eyebrow">Objects, one per line</span>
        <textarea value={text} onChange={e => update({ geometry: e.target.value })} spellCheck={false} rows={9} aria-describedby="gr-geo-help" /></label>
      <p className="gr-muted" id="gr-geo-help"><code>A = (1, 2)</code> a point · <code>L = line(A, B)</code> the line through two points · <code>c = circle(A, 3)</code> centre and radius · <code>k = circle(A, B, C)</code> the circle through three points. Coordinates can be calculations.</p>
      {problems.length > 0 && <ul className="gr-ws-problems" role="alert">{problems.map((p, i) => <li key={i}>{p.line ? `Line ${p.line}: ` : ''}{p.message}</li>)}</ul>}
      <span className="gr-eyebrow">Where they meet</span>
      <ul className="gr-ws-list" aria-live="polite">
        {!meets.length && <li className="gr-muted">Add two lines or circles to see their intersections.</li>}
        {meets.map(m => <li key={m.of}><strong>{m.of}</strong><span>{m.points.length ? m.points.map(pt).join('  ') : 'none'}</span></li>)}
      </ul>
      {points.length > 0 && <><span className="gr-eyebrow">Points</span>
        <ul className="gr-ws-list">{points.map(([name, p]) => <li key={name}><strong>{name}</strong><span>{pt(p)}</span></li>)}</ul></>}
    </aside>
    <div className="gr-graph-area">
      <canvas ref={canvas} width={PICTURE.width * 2} height={PICTURE.height * 2} className="gr-graph-canvas gr-still" role="img" aria-label={`Geometry: ${objects.map(o => o.name).join(', ') || 'nothing'}, with intersections circled.`} />
      {failed && <p className="gr-feedback gr-error" role="alert">{failed}</p>}
      <p className="gr-muted">Intersections are circled. Each comes from your lineMeet, circleLineMeet or circlesMeet; circle(A, B, C) uses circleThrough.</p>
    </div>
  </div>
}

function MatrixTable({ matrix, text, label }) {
  return <table className="gr-ws-matrix" aria-label={label}><tbody>
    {matrix.map((row, i) => <tr key={i}>{row.map((v, j) => <td key={j}>{text?.[i]?.[j] ?? num(Math.abs(v) < 1e-12 ? 0 : v)}</td>)}</tr>)}
  </tbody></table>
}

export function MatrixPage({ source, calc, update }) {
  const text = calc.matrix ?? MATRIX_START
  const read = readMatrix(text)
  const [out, busy] = useSandboxJob(() => read.matrix ? runInSandbox(source, matrixCalls(read.matrix)) : Promise.resolve(null), [source, text], 250)
  const r = out?.results || []
  const steps = r[0]?.ok ? r[0].value : []
  const fact = (i, show) => !r[i] ? null : r[i].ok ? show(r[i].value) : <span className="gr-error-text">{r[i].error}</span>
  const example = MATRIX_EXAMPLES.find(e => e.text === text)
  return <div className="gr-graphs-page">
    <aside className="gr-fn-list" aria-label="Matrix">
      <div className="gr-ws-presets" role="group" aria-label="Examples">
        {MATRIX_EXAMPLES.map(e => <button key={e.label} type="button" aria-pressed={example === e} onClick={() => update({ matrix: e.text })}>{e.label}</button>)}
      </div>
      {example && <p className="gr-muted">{example.note}</p>}
      <label className="gr-ws-text"><span className="gr-eyebrow">One row per line</span>
        <textarea value={text} onChange={e => update({ matrix: e.target.value })} spellCheck={false} rows={5} /></label>
      <p className="gr-muted">Numbers or fractions such as <code>-3/4</code>, separated by spaces or commas.</p>
      {read.error && <p className="gr-error-text" role="alert">{read.error}</p>}
      {read.matrix && out && <div className="gr-ws-facts" aria-live="polite">
        <div><strong>Rank</strong>{fact(1, v => v)}</div>
        {read.matrix.length === read.matrix[0].length && <>
          <div><strong>Determinant</strong>{fact(2, num)}</div>
          <div><strong>Eigenvalues</strong>{fact(4, v => v.length ? v.map(num).join(', ') : 'none that are real')}</div>
          <div><strong>Inverse</strong>{fact(3, v => <MatrixTable matrix={v} label="Inverse" />)}</div>
        </>}
      </div>}
      {out?.error && <p className="gr-error-text" role="alert">{out.error}</p>}
    </aside>
    <div className="gr-graph-area gr-ws-steps-area">
      <h3 className="gr-ws-heading">Row reduction, step by step</h3>
      {read.matrix && <ol className="gr-ws-steps">
        <li><span className="gr-ws-say">Start</span><MatrixTable matrix={read.matrix} label="Starting matrix" /></li>
        {steps.map((s, i) => <li key={i}><span className="gr-ws-say">{s.say}</span><MatrixTable matrix={s.matrix} text={s.text} label={`After step ${i + 1}: ${s.say}`} /></li>)}
        {!busy && r[0] && !r[0].ok && <li className="gr-error-text">{r[0].error}</li>}
      </ol>}
      <p className="gr-muted">Each step comes from your reduceSteps and pivotOn; entries are shown as fractions by your toFraction once you have built it.</p>
    </div>
  </div>
}
