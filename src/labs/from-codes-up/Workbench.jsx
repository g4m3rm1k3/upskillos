// The learner's project: a tab per file, the editor, Run (prints what console.log writes), Run the checks,
// a check of every earlier lesson, a console for any expression, and the Project panel (map, find,
// checkpoints, export). Code runs in Grapher Lab's sandbox: a worker in a sandboxed frame, stopped after
// three seconds. The files are joined in stage order first (project.js).
import { useEffect, useRef, useState } from 'react'
import { ValueView } from '../grapher-lab/values.jsx'
import { grade } from '../grapher-lab/runner-core.js'
import { runInSandbox } from '../grapher-lab/sandbox.js'
import { STAGES, STEPS } from './curriculum.js'
import { FILES, fileOf, joinFiles } from './project.js'
import FilesEditor from './Editor.jsx'
import ProjectPanel from './ProjectPanel.jsx'

/** Run some calls against the joined project; a join problem comes back as the run's error. */
async function runProject(files, calls) {
  const joined = joinFiles(files)
  if (joined.error) return { logs: [], results: null, error: joined.error }
  return runInSandbox({ 'project.js': joined.source }, calls)
}

/** Every check of every lesson before `index`, one sandbox run per stage. [{ step, failed: [check] }] */
async function checkEarlier(files, index) {
  const out = []
  for (const stage of STAGES) {
    const steps = stage.steps.filter(s => STEPS.indexOf(s) < index)
    if (!steps.length) continue
    const calls = steps.flatMap(s => s.checks.map(c => c.call))
    const response = await runProject(files, calls)
    let k = 0
    for (const s of steps) {
      const failed = s.checks.filter(c => response.error || !grade(c, response.results?.[k++]))
      out.push({ step: s, failed, error: response.error })
    }
  }
  return out
}

/** What "Check earlier lessons" found: how many still pass, and each one that doesn't, with a way back to it. */
function EarlierResult({ rows, onGo }) {
  const broken = rows.filter(r => r.failed.length)
  return <div className={`fcu-feedback ${broken.length ? '' : 'fcu-pass'}`}>
    <h3>{broken.length ? `${rows.length - broken.length} of ${rows.length} earlier lessons still pass. A later change broke these:` : `All ${rows.length} earlier lessons still pass with your files as they are now.`}</h3>
    {broken.length > 0 && <ul className="fcu-checks">{broken.slice(0, 12).map(r => <li key={r.step.id} className="fcu-no">
      <span aria-hidden="true">○</span>
      <div><button type="button" className="fcu-textlink" onClick={() => onGo(r.step)}>{r.step.num} {r.step.title}</button>
        <p>{r.error ? r.error : <>{r.failed.length} of {r.step.checks.length} checks fail, first <code>{r.failed[0].call}</code>: {r.failed[0].message}</>}</p></div>
    </li>)}</ul>}
    {broken.length > 12 && <p className="fcu-muted">and {broken.length - 12} more. Fix the earliest first: later lessons build on it.</p>}
  </div>
}

/** Arrow keys move between the tabs of a tab row, which is one stop for Tab (the usual tabs pattern). */
function arrowTabs(event) {
  const keys = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity }
  if (!(event.key in keys)) return
  const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')]
  const at = tabs.indexOf(document.activeElement), step = keys[event.key]
  const next = tabs[Math.max(0, Math.min(tabs.length - 1, Number.isFinite(step) ? at + step : step < 0 ? 0 : tabs.length - 1))]
  event.preventDefault(); next?.focus(); next?.click()
}

export default function Workbench({ step, files, setFile, replaceFiles, checkpoints, dark, onPass, onFail, onReset, resetLabel, onGo }) {
  const [entries, setEntries] = useState([])
  const [checks, setChecks] = useState(null)
  const [busy, setBusy] = useState(false)
  const [input, setInput] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [open, setOpen] = useState(() => fileOf(step))
  const [reveal, setReveal] = useState(null)
  const [tab, setTab] = useState('console')
  const log = useRef(null)
  useEffect(() => { setEntries([]); setChecks(null); setConfirmReset(false); setOpen(fileOf(step)); setReveal(null) }, [step])
  useEffect(() => { log.current?.scrollTo?.({ top: log.current.scrollHeight }) }, [entries, checks])
  const tabs = useRef(null)
  useEffect(() => { tabs.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }) }, [open])
  const openAt = (name, at) => { setOpen(name); setReveal(at ? { file: name, ...at } : null) }

  async function run() {
    setBusy(true); setTab('console')
    const response = await runProject(files, [])
    setEntries(list => [...list.slice(-30), { kind: 'run', response }])
    setBusy(false)
  }
  async function tryCall(call) {
    if (!call.trim()) return
    setBusy(true); setTab('console')
    const response = await runProject(files, [call])
    setEntries(list => [...list.slice(-30), { kind: 'call', call, response }])
    setBusy(false)
  }
  async function check() {
    setBusy(true); setTab('console')
    const response = await runProject(files, step.checks.map(c => c.call))
    const results = step.checks.map((c, i) => ({ check: c, pass: !response.error && grade(c, response.results?.[i]), result: response.results?.[i] }))
    setChecks({ error: response.error, results })
    if (!response.error && results.every(r => r.pass)) onPass()
    else onFail?.()
    setBusy(false)
  }
  async function earlier() {
    setBusy(true); setTab('console')
    const rows = await checkEarlier(files, STEPS.indexOf(step))
    setEntries(list => [...list.slice(-30), { kind: 'earlier', rows }])
    setBusy(false)
  }
  function reset() {
    if (!confirmReset) { setConfirmReset(true); return }
    onReset(); setConfirmReset(false); setChecks(null)
  }
  const passing = checks && !checks.error ? checks.results.filter(r => r.pass).length : 0
  const allPass = checks && !checks.error && passing === checks.results.length
  const home = fileOf(step)
  const shown = FILES.filter(f => f.name === home || f.name === open || files[f.name]?.trim())

  return <section className={`fcu-bench gr-bench ${tab === 'project' ? 'fcu-bench-project' : ''}`} aria-label="Your code">
    <div className="fcu-bench-bar">
      <div className="fcu-tabs" ref={tabs} role="tablist" aria-label="Your files (arrow keys move between them)" onKeyDown={arrowTabs}>{shown.map(f => <button key={f.name} type="button" role="tab" aria-selected={f.name === open} tabIndex={f.name === open ? 0 : -1} title={f.about} className={f.name === home ? 'fcu-tab fcu-tab-home' : 'fcu-tab'} onClick={() => openAt(f.name)}>
        {f.name === home && <i aria-hidden="true" />}{f.name}{f.name === home && <span className="sr-only"> (this lesson's file)</span>}
      </button>)}</div>
      <span className="fcu-muted" title="Saved in this browser. Ctrl+Enter runs the checks; F12 on a name goes to its definition, Shift+F12 lists its uses; Esc leaves the editor.">{(files[open] ?? '').trim() ? `${(files[open] ?? '').trimEnd().split('\n').length} lines` : 'empty'} · Ctrl+Enter checks · F12 definition · Esc leaves</span>
      {open !== home && <p className="fcu-elsewhere">This lesson's code goes in <button type="button" className="fcu-textlink" onClick={() => openAt(home)}>{home}</button>. You're looking at {open}.</p>}
    </div>
    <div className="fcu-editor">
      <FilesEditor files={files} path={open} onChange={setFile} onRun={check} onOpen={openAt} reveal={reveal} dark={dark} />
    </div>
    <div className="fcu-bench-actions gr-bench-actions">
      <button type="button" className="fcu-primary" onClick={check} disabled={busy}>✓ Run the checks</button>
      <button type="button" onClick={run} disabled={busy} title="Runs every file, in order, and shows what console.log prints">▶ Run</button>
      <button type="button" onClick={earlier} disabled={busy || STEPS.indexOf(step) === 0} title="Runs the checks of every lesson before this one against your files as they are now">↺ Check earlier lessons</button>
      <button type="button" className={confirmReset ? 'fcu-danger' : ''} onClick={reset} onBlur={() => setConfirmReset(false)}>{confirmReset ? 'Click again: replace every file' : resetLabel}</button>
    </div>
    <div className="fcu-console-tabs" role="tablist" aria-label="Below the editor" onKeyDown={arrowTabs}>
      <button type="button" role="tab" aria-selected={tab === 'console'} tabIndex={tab === 'console' ? 0 : -1} onClick={() => setTab('console')}>Console</button>
      <button type="button" role="tab" aria-selected={tab === 'project'} tabIndex={tab === 'project' ? 0 : -1} onClick={() => setTab('project')}>Project</button>
    </div>
    {tab === 'project' ? <div className="fcu-console"><ProjectPanel files={files} current={open} checkpoints={checkpoints} onOpen={openAt} onReplace={replaceFiles} /></div> :
    <div className="fcu-console" ref={log} aria-live="polite">
      {checks && <div className={`fcu-feedback ${allPass ? 'fcu-pass' : ''}`}>
        <h3>{checks.error ? 'Your code stopped before the checks could run' : allPass ? 'Every check passes. This lesson is done.' : `${passing} of ${checks.results.length} checks pass. Each line says what to fix.`}</h3>
        {checks.error ? <p className="fcu-error">{checks.error}</p> : <ul className="fcu-checks">{checks.results.map((r, i) => <li key={i} className={r.pass ? 'fcu-ok' : 'fcu-no'}>
          <span aria-hidden="true">{r.pass ? '✓' : '○'}</span>
          <div><code>{r.check.call}</code>
            {!r.pass && <p>{r.check.message}{r.result && !r.result.ok ? <> <span className="fcu-error">It stopped: {r.result.error}</span></> : r.result?.ok ? <> You gave <ValueView value={r.result.value} />; the check wants <ValueView value={r.check.expect} />.</> : null}</p>}
          </div>
        </li>)}</ul>}
      </div>}
      {entries.map((entry, i) => entry.kind === 'earlier' ? <EarlierResult key={i} rows={entry.rows} onGo={onGo} /> : <div key={i} className="fcu-entry">
        <div className="fcu-call"><span aria-hidden="true">{entry.kind === 'run' ? '▶' : '›'}</span><code>{entry.kind === 'run' ? 'run every file' : entry.call}</code></div>
        {entry.response.logs?.map((line, j) => <pre key={j} className="fcu-log">{line}</pre>)}
        {entry.response.error ? <p className="fcu-error">{entry.response.error}</p>
          : entry.kind === 'run' ? (!entry.response.logs?.length && <p className="fcu-muted">Ran without printing anything. Add console.log(...) lines to see values.</p>)
            : entry.response.results[0].ok ? <div className="fcu-out"><ValueView value={entry.response.results[0].value} /></div>
              : <p className="fcu-error">{entry.response.results[0].error}</p>}
      </div>)}
      {!entries.length && !checks && <p className="fcu-muted fcu-console-empty">Results appear here. Try a call below, or type any expression that uses your functions.</p>}
    </div>}
    {tab === 'console' && <><div className="fcu-try"><span className="fcu-eyebrow">Try it</span>{step.tryIt.map(call => <button key={call} type="button" className="fcu-try-chip" onClick={() => tryCall(call)} disabled={busy}><code>{call}</code></button>)}</div>
    <form className="fcu-repl" onSubmit={e => { e.preventDefault(); tryCall(input); setInput('') }}>
      <span aria-hidden="true">›</span>
      <input aria-label="Console: type an expression and press Enter" value={input} onChange={e => setInput(e.target.value)} placeholder={step.tryIt[0]} spellCheck={false} />
      <button type="submit" disabled={busy || !input.trim()}>Run</button>
    </form></>}
  </section>
}
