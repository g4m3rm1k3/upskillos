// The learner's codes.js: the editor, Run (prints what console.log writes), Run the checks, a console for
// any expression, and the lesson's try-it calls. Code runs in Grapher Lab's sandbox: a worker in a
// sandboxed frame, stopped after three seconds.
import { useEffect, useRef, useState } from 'react'
import { ProjectEditor } from '../grapher-lab/code.jsx'
import { ValueView } from '../grapher-lab/values.jsx'
import { grade } from '../grapher-lab/runner-core.js'
import { runInSandbox } from '../grapher-lab/sandbox.js'
import { FILE } from './curriculum.js'

export default function Workbench({ step, code, setCode, dark, onPass, onReset, resetLabel }) {
  const [entries, setEntries] = useState([])
  const [checks, setChecks] = useState(null)
  const [busy, setBusy] = useState(false)
  const [input, setInput] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const log = useRef(null)
  const files = { [FILE]: code }
  useEffect(() => { setEntries([]); setChecks(null); setConfirmReset(false) }, [step.id])
  useEffect(() => { log.current?.scrollTo?.({ top: log.current.scrollHeight }) }, [entries, checks])

  async function run() {
    setBusy(true)
    const response = await runInSandbox(files, [])
    setEntries(list => [...list.slice(-30), { kind: 'run', response }])
    setBusy(false)
  }
  async function tryCall(call) {
    if (!call.trim()) return
    setBusy(true)
    const response = await runInSandbox(files, [call])
    setEntries(list => [...list.slice(-30), { kind: 'call', call, response }])
    setBusy(false)
  }
  async function check() {
    setBusy(true)
    const response = await runInSandbox(files, step.checks.map(c => c.call))
    const results = step.checks.map((c, i) => ({ check: c, pass: !response.error && grade(c, response.results?.[i]), result: response.results?.[i] }))
    setChecks({ error: response.error, results })
    if (!response.error && results.every(r => r.pass)) onPass()
    setBusy(false)
  }
  function reset() {
    if (!confirmReset) { setConfirmReset(true); return }
    onReset(); setConfirmReset(false); setChecks(null)
  }
  const passing = checks && !checks.error ? checks.results.filter(r => r.pass).length : 0
  const allPass = checks && !checks.error && passing === checks.results.length
  const lines = code ? code.split('\n').length : 0

  return <section className="fcu-bench gr-bench" aria-label="Your code">
    <div className="fcu-bench-bar">
      <span className="fcu-file"><i aria-hidden="true" />{FILE}</span>
      <span className="fcu-muted">{lines} lines · saved in this browser · Ctrl+Enter runs the checks · Esc leaves the editor</span>
    </div>
    <div className="fcu-editor">
      <ProjectEditor path={FILE} code={code} onChange={setCode} onRun={check} dark={dark} />
    </div>
    <div className="fcu-bench-actions gr-bench-actions">
      <button type="button" className="fcu-primary" onClick={check} disabled={busy}>✓ Run the checks</button>
      <button type="button" onClick={run} disabled={busy} title="Runs codes.js and shows what console.log prints">▶ Run</button>
      <button type="button" className={confirmReset ? 'fcu-danger' : ''} onClick={reset} onBlur={() => setConfirmReset(false)}>{confirmReset ? 'Click again: replace codes.js' : resetLabel}</button>
    </div>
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
      {entries.map((entry, i) => <div key={i} className="fcu-entry">
        <div className="fcu-call"><span aria-hidden="true">{entry.kind === 'run' ? '▶' : '›'}</span><code>{entry.kind === 'run' ? `run ${FILE}` : entry.call}</code></div>
        {entry.response.logs?.map((line, j) => <pre key={j} className="fcu-log">{line}</pre>)}
        {entry.response.error ? <p className="fcu-error">{entry.response.error}</p>
          : entry.kind === 'run' ? (!entry.response.logs?.length && <p className="fcu-muted">Ran without printing anything. Add console.log(...) lines to see values.</p>)
            : entry.response.results[0].ok ? <div className="fcu-out"><ValueView value={entry.response.results[0].value} /></div>
              : <p className="fcu-error">{entry.response.results[0].error}</p>}
      </div>)}
      {!entries.length && !checks && <p className="fcu-muted fcu-console-empty">Results appear here. Try a call below, or type any expression that uses your functions.</p>}
    </div>
    <div className="fcu-try"><span className="fcu-eyebrow">Try it</span>{step.tryIt.map(call => <button key={call} type="button" className="fcu-try-chip" onClick={() => tryCall(call)} disabled={busy}><code>{call}</code></button>)}</div>
    <form className="fcu-repl" onSubmit={e => { e.preventDefault(); tryCall(input); setInput('') }}>
      <span aria-hidden="true">›</span>
      <input aria-label="Console: type an expression and press Enter" value={input} onChange={e => setInput(e.target.value)} placeholder={step.tryIt[0]} spellCheck={false} />
      <button type="submit" disabled={busy || !input.trim()}>Run</button>
    </form>
  </section>
}
