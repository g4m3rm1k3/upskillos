// Grapher Lab: learn the maths by building a 2D/3D graphing calculator in JavaScript.
// Three panes: the curriculum, the step (why → maths → predict → type it), and the workbench
// (the learner's own grapher.js, a console and the checks). See docs/plans/grapher-lab-plan.md.
import { useEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { MODULES, STEPS } from './curriculum.js'
import { applyStep, findFunction, newLines, snapshot } from './project.js'
import { grade } from './runner-core.js'
import { runInSandbox } from './sandbox.js'
import { CodeView, ProjectEditor } from './code.jsx'
import { ValueView } from './values.jsx'
import { Widget, useResolvedColors } from './widgets.jsx'
import CalculatorTab from './Calculator.jsx'
import ProblemsTab from './Problems.jsx'
import { PROBLEMS } from './problems.js'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import './lab.css'

const KEY = 'grapher-lab-v1'
const HUES = [['#b45309', '#fbbf24'], ['#be123c', '#fb7185'], ['#6d28d9', '#a78bfa'], ['#1d4ed8', '#60a5fa'], ['#0e7490', '#22d3ee'], ['#a21caf', '#e879f9'], ['#047857', '#34d399'], ['#c2410c', '#fb923c'], ['#4338ca', '#818cf8'], ['#be185d', '#f472b6']]
const hue = module => { const [light, dark] = HUES[Math.max(0, MODULES.indexOf(module)) % HUES.length]; return { '--mod-l': light, '--mod-d': dark } }
const pad = n => String(n).padStart(2, '0')

function readStore() {
  try { return { project: '', done: {}, assisted: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { project: '', done: {}, assisted: {} } }
}

function Md({ children }) { return <div className="gr-prose"><MarkdownProse text={children} /></div> }
function Tex({ children }) {
  const html = useMemo(() => katex.renderToString(children, { displayMode: true, throwOnError: false }), [children])
  return <div className="gr-tex" dangerouslySetInnerHTML={{ __html: html }} />
}

function Quiz({ items }) {
  const [picked, setPicked] = useState({})
  return <section className="gr-card"><div className="gr-eyebrow">Quick check · the maths, not the syntax</div>
    {items.map((item, qi) => <fieldset key={qi} className="gr-quiz"><legend>{item.q}</legend>
      <div className="gr-options">{item.options.map((option, oi) => {
        const chosen = picked[qi] === oi, state = picked[qi] === undefined ? '' : oi === item.answer ? 'gr-right' : chosen ? 'gr-wrong' : ''
        return <button key={oi} type="button" className={`gr-option ${state}`} aria-pressed={chosen} onClick={() => setPicked(p => ({ ...p, [qi]: oi }))}>{option}</button>
      })}</div>
      {picked[qi] !== undefined && <p className={`gr-feedback ${picked[qi] === item.answer ? 'gr-success' : ''}`} role="status"><strong>{picked[qi] === item.answer ? 'Right.' : 'Not quite.'}</strong> {item.why}</p>}
    </fieldset>)}
  </section>
}

/** Where a piece of code goes, and the code itself with any changed lines highlighted. */
function CodePiece({ step, index }) {
  let before = snapshot(STEPS, index)
  return step.code.map((op, i) => {
    const code = (op.append ?? op.code).trim()
    let marked = null, where
    if (op.replace) {
      const range = findFunction(before, op.replace), old = range ? before.slice(range[0], range[1]) : ''
      marked = newLines(old, code)
      where = <>Replace your whole <code>{op.replace}</code> {/^[A-Z_]+$/.test(op.replace) ? 'table' : 'function'} with this version. The highlighted lines are the changes.</>
    } else where = <>Add this to the <strong>end</strong> of grapher.js.</>
    before = applyStep(before, { code: [op] })
    return <div key={i} className="gr-piece"><p className="gr-where"><span className="gr-badge">{op.replace ? 'Change' : 'Add'}</span><span>{where}</span></p><CodeView code={code} label="Code to type" copy marked={marked} /></div>
  })
}

function Lesson({ step, index, done, dark }) {
  return <article className="gr-lesson">
    <header className="gr-lesson-header">
      <div className="gr-meta"><span className="gr-chip">{step.module}</span><span>Step {pad(index + 1)} of {STEPS.length}</span><span>about {step.minutes} min</span>{done && <span className="gr-earned">✓ {done.assisted ? 'Checked, with help' : 'Checked'}</span>}</div>
      <h1>{step.title}</h1><p>{step.objective}</p>
    </header>
    <section className="gr-card gr-why"><div className="gr-eyebrow">Why this piece</div><h2>{step.why.title}</h2><Md>{step.why.story}</Md></section>
    <section className="gr-card"><div className="gr-eyebrow">The maths</div>{step.math.map((p, i) => <Md key={i}>{p}</Md>)}
      {step.notation?.map((n, i) => <div key={i} className="gr-notation"><Tex>{n.tex}</Tex><Md>{n.say}</Md></div>)}
      <Widget step={step} dark={dark} />
    </section>
    <section className="gr-card gr-predict"><div className="gr-eyebrow">Predict on paper first</div><Md>{step.predict.question}</Md><details><summary>Compare your answer</summary><Md>{step.predict.answer}</Md></details></section>
    <section className="gr-card gr-type"><div className="gr-eyebrow">Type it into grapher.js →</div><h2>The code</h2>
      <p className="gr-muted">Typing it yourself, rather than pasting, is how the shape of the code sticks. Read each line note as you go.</p>
      <CodePiece step={step} index={index} />
      <h3>Line by line</h3>
      <dl className="gr-explain">{step.explain.map((line, i) => <div key={i}><dt><CodeView code={line.code.trim()} inline /></dt><dd><Md>{line.meaning}</Md></dd></div>)}</dl>
      {step.picture && <details className="gr-picture-code"><summary>The picture code: the lab runs this after your code to draw the picture</summary><CodeView code={step.picture.trim()} label="Picture code" /><p className="gr-muted">It uses <code>view</code>, which the lab provides: x from −10 to 10 and y from −6.25 to 6.25, on a canvas 640 pixels wide and 400 tall.</p></details>}
      {step.trace && <><h3>Trace it</h3><div className="gr-table-wrap"><table className="gr-trace"><caption>{step.trace.title}</caption><thead><tr>{step.trace.columns.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{step.trace.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div></>}
    </section>
    <Quiz key={step.id} items={step.quiz} />
  </article>
}

function Workbench({ step, index, store, setStore, dark, pictureColors }) {
  const picture = useRef(null)
  const [pictureError, setPictureError] = useState(null)
  const [entries, setEntries] = useState([])
  const [checks, setChecks] = useState(null)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [notice, setNotice] = useState(null)
  const log = useRef(null)
  useEffect(() => { setEntries([]); setChecks(null); setConfirmReset(false); setNotice(null); setPictureError(null); if (step.picture && pictureColors) draw() }, [step.id, pictureColors]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { log.current?.scrollTo?.({ top: log.current.scrollHeight }) }, [entries, checks])

  const options = { picture: step.picture || '', colors: pictureColors }
  function show(response) {
    if (!step.picture) return
    setPictureError(response.error ? 'Nothing drawn: your code stopped first (see below).' : response.pictureError)
    const bitmap = response.bitmap, target = picture.current
    if (bitmap && target) { target.width = bitmap.width; target.height = bitmap.height; target.getContext('2d').drawImage(bitmap, 0, 0); bitmap.close?.() }
  }
  async function tryCall(call) {
    if (!call.trim()) return
    setBusy(true)
    const response = await runInSandbox(store.project, [call], options)
    show(response)
    setEntries(list => [...list.slice(-30), { call, response }])
    setBusy(false)
  }
  async function draw() {
    setBusy(true)
    show(await runInSandbox(store.project, [], options))
    setBusy(false)
  }
  async function check() {
    setBusy(true)
    const response = await runInSandbox(store.project, step.checks.map(c => c.call), options)
    show(response)
    const results = step.checks.map((c, i) => ({ check: c, pass: !response.error && grade(c, response.results?.[i]), result: response.results?.[i] }))
    setChecks({ error: response.error, results })
    if (!response.error && results.every(r => r.pass)) setStore(s => ({ ...s, done: { ...s.done, [step.id]: { assisted: Boolean(s.assisted[step.id]), at: new Date().toISOString() } } }))
    setBusy(false)
  }
  function insert() {
    try {
      setStore(s => ({ ...s, project: applyStep(s.project, step), assisted: { ...s.assisted, [step.id]: true } }))
      setNotice('Inserted. Read the new lines in the editor, then run the checks.')
    } catch (error) { setNotice(`${error.message} Your project is missing an earlier piece: use "Reset to the start of this step".`) }
  }
  function reset() {
    if (!confirmReset) { setConfirmReset(true); return }
    setStore(s => ({ ...s, project: snapshot(STEPS, index), loaded: step.id })); setConfirmReset(false); setChecks(null)
    setNotice(`Your project now matches the reference at the start of step ${index + 1}.`)
  }
  const allPass = checks && !checks.error && checks.results.every(r => r.pass)

  return <section className={`gr-bench ${step.picture ? 'gr-bench-picture' : ''}`} aria-label="Workbench">
    <div className="gr-bench-bar"><span className="gr-file"><i aria-hidden="true" />grapher.js</span><span className="gr-muted">{store.project.split('\n').length} lines · saved in this browser · Ctrl+Enter runs · Esc leaves the editor</span></div>
    <div className="gr-editor"><ProjectEditor code={store.project} onChange={project => setStore(s => ({ ...s, project }))} onRun={check} dark={dark} /></div>
    <div className="gr-bench-actions">
      <button type="button" className="gr-primary" onClick={check} disabled={busy}>▶ Run the checks</button>
      <button type="button" onClick={insert} disabled={busy} title="Adds this step's code for you. The step then counts as done with help.">Insert it for me</button>
      <button type="button" className={confirmReset ? 'gr-danger' : ''} onClick={reset} onBlur={() => setConfirmReset(false)}>{confirmReset ? 'Click again: replace my code' : 'Reset to the start of this step'}</button>
    </div>
    {notice && <p className="gr-notice" role="status">{notice}</p>}
    {step.picture && <div className="gr-picture">
      <canvas ref={picture} width={1280} height={800} role="img" aria-label="The picture your code draws" />
      <div className="gr-picture-bar"><span className="gr-eyebrow">Your picture</span>{pictureError ? <span className="gr-error-text">The picture code stopped: {pictureError}</span> : <span className="gr-muted">Drawn by grapher.js with this step's picture code.</span>}<button type="button" onClick={draw} disabled={busy}>↻ Redraw</button></div>
    </div>}
    <div className="gr-console" ref={log} aria-live="polite">
      {checks && <div className={`gr-feedback ${allPass ? 'gr-success' : ''}`}>
        <h3>{checks.error ? 'Your code stopped before the checks could run' : allPass ? (index + 1 < STEPS.length ? 'All checks pass. On to the next step.' : 'All checks pass.') : 'Not yet. Each line says what to fix.'}</h3>
        {checks.error ? <p className="gr-error-text">{checks.error}</p> : <ul>{checks.results.map((r, i) => <li key={i} className={r.pass ? 'gr-pass' : 'gr-fail'}><span aria-hidden="true">{r.pass ? '✓' : '○'}</span><div><CodeView code={r.check.call} inline />{!r.pass && <p>{r.check.message}{r.result && !r.result.ok && !r.check.throws ? <> <span className="gr-error-text">It stopped: {r.result.error}</span></> : r.result?.ok && !r.check.throws ? <> You gave <ValueView value={r.result.value} />.</> : null}</p>}</div></li>)}</ul>}
      </div>}
      {entries.map((entry, i) => <div key={i} className="gr-entry">
        <div className="gr-call"><span aria-hidden="true">›</span><CodeView code={entry.call} inline /></div>
        {entry.response.logs?.map((line, j) => <pre key={j} className="gr-log">{line}</pre>)}
        {entry.response.error ? <p className="gr-error-text">{entry.response.error}</p> : entry.response.results[0].ok ? <div className="gr-out"><ValueView value={entry.response.results[0].value} /></div> : <p className="gr-error-text">{entry.response.results[0].error}</p>}
      </div>)}
      {!entries.length && !checks && <p className="gr-muted gr-console-empty">Try the examples below, or type any expression that uses your functions. Results appear here.</p>}
    </div>
    <div className="gr-try"><span className="gr-eyebrow">Try it</span>{step.tryIt.map(call => <button key={call} type="button" className="gr-try-chip" onClick={() => tryCall(call)} disabled={busy}><code>{call}</code></button>)}</div>
    <form className="gr-repl" onSubmit={e => { e.preventDefault(); tryCall(input); setInput('') }}>
      <span aria-hidden="true">›</span><input aria-label="Console: type an expression and press Enter" value={input} onChange={e => setInput(e.target.value)} placeholder='calculate("1+2")' spellCheck={false} />
      <button type="submit" disabled={busy || !input.trim()}>Run</button>
    </form>
  </section>
}

export default function GrapherLab() {
  const colors = useThemeColors()
  const root = useRef(null)
  const pictureColors = useResolvedColors(root, colors.dark)
  const [store, setStore] = useState(readStore)
  const [menu, setMenu] = useState(true)
  const scroller = useRef(null)
  const step = STEPS.find(s => s.id === store.current) || STEPS[0]
  const index = STEPS.indexOf(step)
  const doneCount = STEPS.filter(s => store.done[s.id]).length
  const missing = store.done[step.id] || store.loaded === step.id ? 0 : STEPS.slice(0, index).filter(s => !store.done[s.id]).length

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(store)) } catch { /* storage full or blocked: work lasts until the lab closes */ } }, [store])
  const go = s => { setStore(prev => ({ ...prev, current: s.id, tab: 'build' })); scroller.current?.scrollTo?.({ top: 0 }) }
  const tab = store.tab || 'build'
  const [request, setRequest] = useState(null)
  const setTab = value => setStore(prev => ({ ...prev, tab: value }))
  const openInCalculator = open => { setRequest({ ...open, at: Date.now() }); setTab('calculator') }
  const solvedCount = PROBLEMS.filter(p => store.solved?.[p.id]).length

  return <div ref={root} className={`gr-lab ${colors.dark ? 'gr-dark' : ''} ${menu ? '' : 'gr-menu-closed'}`} style={hue(step.module)}>
    <aside className="gr-sidebar" aria-label="Curriculum">
      <div className="gr-brand"><span className="gr-brand-icon" aria-hidden="true">ƒ</span><div>Grapher Lab<small>Build a 2D/3D graphing calculator</small></div></div>
      <div className="gr-progress"><strong>{doneCount} / {STEPS.length}</strong> steps checked<div className="gr-bar"><i style={{ width: `${100 * doneCount / STEPS.length}%` }} /></div></div>
      <nav>{MODULES.map((module, mi) => {
        const items = STEPS.filter(s => s.module === module)
        return <details key={module} className="gr-module" open={step.module === module || undefined} style={hue(module)}>
          <summary><span className="gr-module-num">{pad(mi + 1)}</span><span>{module}</span><span className="gr-module-count">{items.filter(s => store.done[s.id]).length}/{items.length}</span></summary>
          <ol>{items.map(s => <li key={s.id}><button type="button" aria-current={s.id === step.id ? 'step' : undefined} onClick={() => go(s)}><span className={store.done[s.id] ? 'gr-status gr-complete' : 'gr-status'}>{store.done[s.id] ? '✓' : pad(STEPS.indexOf(s) + 1)}</span>{s.title}</button></li>)}</ol>
        </details>
      })}
        <div className="gr-coming"><div className="gr-module-num">…</div><p>That is the whole calculator. Test yourself on the Problems tab, and explore with the Calculator tab: every page runs your own grapher.js.</p></div>
      </nav>
    </aside>
    <main className="gr-main">
      <header className="gr-topbar">
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu}>{menu ? '⟨ Hide steps' : '☰ Steps'}</button>
        <div className="gr-main-tabs" role="tablist" aria-label="Lab sections">
          {[['build', 'Build'], ['calculator', 'Calculator'], ['problems', `Problems ${solvedCount}/${PROBLEMS.length}`]].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
        </div>
        <span className="gr-crumb">{tab === 'build' && <><i />{step.module}<b>›</b>{step.title}</>}</span>
        {tab === 'build' && <span className="gr-nav-buttons"><button type="button" disabled={index === 0} onClick={() => go(STEPS[index - 1])}>← Previous</button><button type="button" className="gr-primary" disabled={index === STEPS.length - 1} onClick={() => go(STEPS[index + 1])}>Next →</button></span>}
      </header>
      {tab === 'calculator' && <CalculatorTab store={store} setStore={setStore} colors={pictureColors} request={request} />}
      {tab === 'problems' && <ProblemsTab store={store} setStore={setStore} onOpen={openInCalculator} current={step.module} />}
      {tab === 'build' && <div className="gr-panes">
        <div className="gr-scroll" ref={scroller}>
          {missing > 0 && <p className="gr-notice gr-notice-warn" role="status">{missing} earlier step{missing > 1 ? 's are' : ' is'} not checked yet, so grapher.js may be missing pieces this step needs. Go back, or use <strong>Reset to the start of this step</strong> to load the reference project.</p>}
          <Lesson step={step} index={index} done={store.done[step.id]} dark={colors.dark} />
          <footer className="gr-footer"><button type="button" disabled={index === 0} onClick={() => go(STEPS[index - 1])}>← Previous step</button><span>{index + 1} of {STEPS.length}</span><button type="button" className="gr-primary" disabled={index === STEPS.length - 1} onClick={() => go(STEPS[index + 1])}>Next step →</button></footer>
        </div>
        <Workbench step={step} index={index} store={store} setStore={setStore} dark={colors.dark} pictureColors={pictureColors} />
      </div>}
    </main>
  </div>
}
