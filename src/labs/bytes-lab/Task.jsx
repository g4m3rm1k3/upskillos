// One piece of Python the learner writes. Run shows what they print and the value of any call, ungraded;
// Check runs the cases; CodeLens steps through their code. The Python worker is ML Foundations' one.
import { useEffect, useRef, useState } from 'react'
import CodeEditor from '../dynamic-programming/CodeEditor.jsx'
import Markdown from '../qmaze-lab/Markdown.jsx'
import { startAttempt } from '../ml-foundations/runtime/runner.js'
import { traceProgram } from '../ml-foundations/codelens.js'
import { sendToCodeLens } from '../codelens/handoff.js'
import { useDesktop } from '../../components/desktop/DesktopProvider.jsx'
import { useLabDraft } from '../../hooks/useLabProgress.js'
import { TASKS } from './tasks.js'
import { VIEW } from './views.js'
import MadeResult from './MadeResult.jsx'

export const LAB = 'bytes-lab'
/** An expected value as Python writes it. A list and a tuple count as equal, so it copies the learner's brackets. */
function written(value, actual) {
  if (Array.isArray(value)) { const inside = value.map(v => written(v)).join(', '); return actual?.startsWith('(') ? `(${inside})` : `[${inside}]` }
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  return typeof value === 'string' ? JSON.stringify(value) : String(value)
}

/** CodeLens shows the lab's hidden Python only when the learner's code or call uses it. */
const needsPrelude = (task, text) => [...(task.prelude ?? '').matchAll(/^(?:def|class) (\w+)|^([A-Z_]+) =/gm)].some(m => new RegExp(`\\b${m[1] ?? m[2]}\\b`).test(text))

export default function Task({ id, lessonId, solved, onSolved }) {
  const task = TASKS[id]
  const desktop = useDesktop()
  const [code, setCode, reset] = useLabDraft(LAB, id, task.starter)
  const [call, setCall] = useState(task.call ?? task.cases[0].call)
  const [busy, setBusy] = useState('')
  const [ran, setRan] = useState(null)
  const [checked, setChecked] = useState(null)
  const [hints, setHints] = useState(0)
  const stop = useRef(null)
  useEffect(() => () => stop.current?.(), [])

  function start(mode) {
    stop.current?.()
    setBusy('Starting Python…')
    if (mode === 'run') setRan(null); else setChecked(null)
    stop.current = startAttempt({
      mode, prelude: task.prelude ?? '', code, cases: task.cases, call, view: VIEW, onStatus: setBusy,
      onDone: result => {
        stop.current = null
        setBusy('')
        if (mode === 'run') return setRan({ ...result, call })
        setChecked(result)
        if (result.passed) onSolved()
      },
    })
  }
  function openCodeLens() {
    sendToCodeLens(traceProgram(needsPrelude(task, `${code}\n${call}`) ? `${task.prelude}\n${code}` : code, call), 'py', { path: `#/lab/${LAB}?lesson=${lessonId}`, label: 'Back to Bits and Bytes' })
    desktop?.minimizeWindow?.(LAB)
    window.location.hash = '#/codelens'
  }
  const passing = checked?.rows?.filter(r => r.passed).length ?? 0
  return <section className={`bb-card bb-task ${solved ? 'done' : ''}`} aria-label={task.title}>
    <p className="bb-eyebrow">{solved ? '✓ ' : ''}Write it in Python</p>
    <h3>{task.title}</h3>
    <Markdown>{task.prompt}</Markdown>
    <CodeEditor code={code} onChange={next => { setCode(next); setChecked(null) }} language="Python" disabled={Boolean(busy)} onRun={() => start('run')} onCheck={() => start('check')} onReset={() => { reset(); setChecked(null) }} ariaLabel={`Your Python for ${task.title}`} />
    <label className="bb-call"><span>Run, then show</span><input value={call} spellCheck={false} onChange={e => setCall(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') start('run') }} /></label>
    <div className="bb-row">
      <button type="button" className="bb-primary" onClick={() => start('run')} disabled={Boolean(busy)}>▶ Run</button>
      <button type="button" className="bb-check" onClick={() => start('check')} disabled={Boolean(busy)}>✓ Check</button>
      {busy && <button type="button" onClick={() => stop.current?.()}>Stop</button>}
      <button type="button" onClick={openCodeLens} disabled={Boolean(busy)}>Step through it in CodeLens</button>
      {hints < task.hints.length && <button type="button" onClick={() => setHints(hints + 1)}>{hints ? 'Next hint' : 'Hint'}</button>}
      <span className="bb-quiet" role="status">{busy || 'Ctrl+Enter runs, Ctrl+Shift+Enter checks'}</span>
    </div>
    {hints > 0 && <ol className="bb-hints">{task.hints.slice(0, hints).map(h => <li key={h}><Markdown inline>{h}</Markdown></li>)}</ol>}
    {ran && <div className="bb-out" role="status">{ran.output && <pre>{ran.output}</pre>}{ran.view && <MadeResult view={ran.view} makes={task.makes} />}{ran.called && !(ran.returned === 'None' && ran.output) && (ran.returned.length > 400 ? <details><summary>The value of {ran.call}</summary><pre>{ran.returned}{ran.returned.length === 4000 ? ' …' : ''}</pre></details> : <p><code>{ran.call}</code> gives <code>{ran.returned}</code></p>)}{ran.error && <pre className="bb-error">{ran.error}</pre>}</div>}
    {checked && <div className="bb-out" role="status">
      <p className={checked.passed ? 'bb-yes' : 'bb-no'}><strong>{checked.passed ? `✓ All ${task.cases.length} checks pass.` : checked.rows?.length ? `${passing} of ${task.cases.length} checks pass.` : 'Your code stopped before the checks.'}</strong></p>
      {checked.error && <pre className="bb-error">{checked.error}</pre>}
      <ul className="bb-cases">{checked.rows?.map((row, i) => <li key={i} className={row.passed ? 'ok' : 'no'}>{row.passed ? '✓' : '✗'} <code>{task.cases[i].call}</code> <span>{task.cases[i].why}</span>
        {!row.passed && <div>should give <code>{written(task.cases[i].expected, row.actual)}</code>, {row.error ? 'but stopped: ' : 'gave '}<code>{row.error ?? row.actual}</code> <button type="button" className="bb-link" onClick={() => setCall(task.cases[i].call)}>Put it in the Run box</button></div>}</li>)}</ul>
      {checked.output && <details><summary>What your code printed</summary><pre>{checked.output}</pre></details>}
    </div>}
    {solved && <details><summary>Compare with the lab's version</summary><pre>{task.solution}</pre></details>}
  </section>
}
