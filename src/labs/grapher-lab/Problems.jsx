// Problem sets: check understanding by solving problems with the calculator you built.
// Answers may be typed as numbers or expressions (pi/2, sqrt(2)); the reference engine reads them.
// Predict first: a problem's check command (the "Check: `…`" in its prompt) and any button that
// would compute the answer appear only after the learner has committed an answer of their own.
import { useState } from 'react'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { MODULES, STEPS } from './curriculum.js'
import { PROBLEMS } from './problems.js'
import { referenceFiles, referenceSource } from './reference.js'
import { loadFunctions, matches } from './runner-core.js'
import { runInSandbox } from './sandbox.js'
import { splitCheck } from './help.js'
import { SOLUTIONS } from './solutions.js'
import { MODULE_SKILLS, SKILLS } from './toolkit.js'
import { fmtNumber, literal } from './values.jsx'

const READER = loadFunctions(referenceSource(STEPS.length), ['calculate'])
const REFERENCE = referenceFiles(STEPS.length)
const showValue = v => typeof v === 'number' ? fmtNumber(Number(v.toPrecision(10))) : typeof v === 'string' ? v : literal(v)

/** The problem's check command, run on the learner's project (or the reference if a piece is missing). */
function CheckIt({ check, files, onOpen }) {
  const [ran, setRan] = useState(null)
  async function run() {
    setRan({ busy: true })
    let response = await runInSandbox(files, [check.call]), result = response.results?.[0], note = null
    const problem = response.error || (result && !result.ok ? result.error : null)
    if (problem && /is not defined|is not a function/.test(problem)) {
      note = `Your project cannot run this yet (${problem}), so this is the reference engine's answer.`
      response = await runInSandbox(REFERENCE, [check.call]); result = response.results?.[0]
    } else if (problem) { setRan({ error: problem }); return }
    setRan(result?.ok ? { value: result.value, note } : { error: response.error || result?.error })
  }
  return <div className="gr-check-it">
    <strong>{check.label}{check.calculator ? ' on the Calculator page' : ' with your own code'}</strong>
    <div className="gr-check-row"><code>{check.call}</code>
      {check.calculator ? <button type="button" onClick={() => onOpen({ page: 'calculator', line: check.call })}>Open in Calculator →</button>
        : <button type="button" onClick={run} disabled={ran?.busy}>Run on my project</button>}
    </div>
    {ran && !ran.busy && (ran.error ? <p className="gr-error-text" role="status">{ran.error}</p>
      : <p role="status">{ran.note ? 'The reference engine says' : 'Your code says'} <span className="gr-check-value">{showValue(ran.value)}</span>. Does it agree with your answer? If not, find which of the two is wrong.{ran.note && <span className="gr-muted"> {ran.note}</span>}</p>)}
  </div>
}

const LADDER = ['Stuck? Show a hint', 'Show the method', 'Show the worked solution']

/** Help in three rungs: a nudge, the method, the whole working. Each rung is opened on purpose. */
function Ladder({ help, level, onLevel }) {
  const shown = [...help.hints, help.solution].slice(0, level)
  return <div className="gr-ladder">
    {shown.map((text, i) => <div key={i} className={`gr-rung ${i === 2 ? 'gr-rung-solution' : ''}`}>
      <div className="gr-eyebrow">{['Hint', 'The method', 'Worked solution'][i]}</div><MarkdownProse text={text} />
    </div>)}
    {level < 3 && <button type="button" onClick={() => onLevel(level + 1)}>{LADDER[level]}</button>}
  </div>
}

function Problem({ problem, solved, onSolved, onOpen, files, level, onLevel }) {
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState(null)
  const [committed, setCommitted] = useState(false)
  const found = splitCheck(problem.prompt)
  // Prompts that name the console call in passing ("check with `…`") still get a check, from the problem's own console call.
  const check = found.call ? found : problem.console ? { ...found, label: 'Check', call: problem.console, calculator: false } : found
  const help = SOLUTIONS[problem.id]
  const tried = committed || solved || level >= 3
  // A Calculator line computes the answer, so it waits for an attempt; Graphs pages are the instrument.
  const answerKey = problem.open && (problem.open.page || 'calculator') === 'calculator'
  function submit(event) {
    event.preventDefault()
    let value
    try { value = READER.calculate(answer) } catch (e) { setResult({ error: `That answer could not be read: ${e.message}` }); return }
    const right = matches(value, problem.answer, problem.tolerance ?? 1e-6)
    setResult({ right })
    setCommitted(true)
    if (right) onSolved()
  }
  return <li className={`gr-card gr-problem ${solved ? 'gr-problem-solved' : ''}`}>
    <div className="gr-prose"><MarkdownProse text={check.text} /></div>
    <form className="gr-answer" onSubmit={submit}>
      <label>Your answer <input value={answer} onChange={e => { setAnswer(e.target.value); setResult(null) }} inputMode="decimal" spellCheck={false} /></label>
      <button type="submit" className="gr-primary" disabled={!answer.trim()}>Check</button>
      {problem.open && (tried || !answerKey) && <button type="button" onClick={() => onOpen(problem.open)}>Open in {{ graphs: 'Graphs', graphs3d: '3D Graphs' }[problem.open.page] || 'Calculator'} →</button>}
      {solved && <span className="gr-earned">✓ Solved{level >= 3 ? ', with the worked solution' : level ? ', with hints' : ''}</span>}
    </form>
    {result && <p className={`gr-feedback ${result.right ? 'gr-success' : ''}`} role="status">{result.error || (result.right ? 'Right.' : problem.tolerance && /graphs/.test(problem.open?.page || '') ? 'Not yet. Zoom in further or check your working.' : 'Not yet. Work it by hand again, step by step, and compare with the tool.')}</p>}
    {help && <Ladder help={help} level={level} onLevel={onLevel} />}
    {check.call && tried && <CheckIt check={check} files={files} onOpen={onOpen} />}
    {(check.call || answerKey) && !tried && <p className="gr-check-locked">Commit an answer first, even a rough one. Then the lab shows how to check it with the calculator you built.</p>}
  </li>
}

export default function ProblemsTab({ store, setStore, onOpen, current, onSkill }) {
  const solved = store.solved || {}
  const modules = MODULES.filter(m => PROBLEMS.some(p => p.module === m))
  const [module, setModule] = useState(modules.includes(current) ? current : modules[0])
  return <section className="gr-problems" aria-label="Problem sets">
    <header className="gr-problems-head">
      <h1>Use what you built</h1>
      <p>Each set checks the maths of one module. Work by hand first, predict, then check with your calculator. Answers can be numbers or expressions such as <code>pi/2</code>.</p>
      <div className="gr-doc-tabs" role="tablist" aria-label="Problem sets">
        {modules.map(m => { const items = PROBLEMS.filter(p => p.module === m); return <button key={m} type="button" role="tab" aria-selected={module === m} onClick={() => setModule(m)}>{m} <small>{items.filter(p => solved[p.id]).length}/{items.length}</small></button> })}
      </div>
    </header>
    {MODULE_SKILLS[module]?.length > 0 && <p className="gr-skills-used">By hand, this set uses: {MODULE_SKILLS[module].map(id => <button key={id} type="button" onClick={() => onSkill?.(id)}>{SKILLS.find(s => s.id === id).title}</button>)} <span className="gr-muted">(rules and practice in the Toolkit)</span></p>}
    <ol className="gr-problem-list">
      {PROBLEMS.filter(p => p.module === module).map(p => <Problem key={p.id} problem={p} solved={Boolean(solved[p.id])} onOpen={onOpen} files={store.files} level={store.helped?.[p.id] || 0} onLevel={n => setStore(s => ({ ...s, helped: { ...s.helped, [p.id]: n } }))} onSolved={() => setStore(s => ({ ...s, solved: { ...s.solved, [p.id]: new Date().toISOString() } }))} />)}
    </ol>
    <p className="gr-muted gr-problems-foot">{PROBLEMS.length} problems in {modules.length} sets, one for each module. The way to check each answer appears once you have committed one of your own.</p>
  </section>
}
