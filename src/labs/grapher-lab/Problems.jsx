// Problem sets: check understanding by solving problems with the calculator you built.
// Answers may be typed as numbers or expressions (pi/2, sqrt(2)); the reference engine reads them.
import { useState } from 'react'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { MODULES, STEPS } from './curriculum.js'
import { PROBLEMS } from './problems.js'
import { referenceSource } from './reference.js'
import { loadFunctions, matches } from './runner-core.js'

const READER = loadFunctions(referenceSource(STEPS.length), ['calculate'])

function Problem({ problem, solved, onSolved, onOpen }) {
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState(null)
  function check(event) {
    event.preventDefault()
    let value
    try { value = READER.calculate(answer) } catch (e) { setResult({ error: `That answer could not be read: ${e.message}` }); return }
    const right = matches(value, problem.answer, problem.tolerance ?? 1e-6)
    setResult({ right })
    if (right) onSolved()
  }
  return <li className={`gr-card gr-problem ${solved ? 'gr-problem-solved' : ''}`}>
    <div className="gr-prose"><MarkdownProse text={problem.prompt} /></div>
    <form className="gr-answer" onSubmit={check}>
      <label>Your answer <input value={answer} onChange={e => { setAnswer(e.target.value); setResult(null) }} inputMode="decimal" spellCheck={false} /></label>
      <button type="submit" className="gr-primary" disabled={!answer.trim()}>Check</button>
      {problem.open && <button type="button" onClick={() => onOpen(problem.open)}>Open in {{ graphs: 'Graphs', graphs3d: '3D Graphs' }[problem.open.page] || 'Calculator'} →</button>}
      {solved && <span className="gr-earned">✓ Solved</span>}
    </form>
    {result && <p className={`gr-feedback ${result.right ? 'gr-success' : ''}`} role="status">{result.error || (result.right ? 'Right.' : problem.tolerance ? 'Not yet. Zoom in further or check your working.' : 'Not yet. Work it by hand again, step by step, and compare with the tool.')}</p>}
  </li>
}

export default function ProblemsTab({ store, setStore, onOpen, current }) {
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
    <ol className="gr-problem-list">
      {PROBLEMS.filter(p => p.module === module).map(p => <Problem key={p.id} problem={p} solved={Boolean(solved[p.id])} onOpen={onOpen} onSolved={() => setStore(s => ({ ...s, solved: { ...s.solved, [p.id]: new Date().toISOString() } }))} />)}
    </ol>
    <p className="gr-muted gr-problems-foot">Built so far: {STEPS.length} steps. New problem sets arrive with each module.</p>
  </section>
}
