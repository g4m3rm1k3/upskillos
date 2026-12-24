// One practice question, shared by the Toolkit and the Review tab: answer, check, then a hint or the
// worked solution on request. The first check is the one that counts (onResult is called once).
import { useState } from 'react'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { STEPS } from './curriculum.js'
import { referenceSource } from './reference.js'
import { loadFunctions, matches } from './runner-core.js'
import { normalizeLine } from './help.js'

const READER = loadFunctions(referenceSource(STEPS.length), ['calculate'])

export function PracticeCard({ item, label, onResult, onNext, nextLabel = 'Next question' }) {
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState(null)
  const [first, setFirst] = useState(null)
  const [hint, setHint] = useState(false)
  const [solution, setSolution] = useState(false)
  function check(event) {
    event.preventDefault()
    let value
    try { value = READER.calculate(normalizeLine(answer)) } catch (e) { setResult({ error: `That answer could not be read: ${e.message}` }); return }
    // Rounded answers are accepted to about 4 significant figures, as the questions ask.
    const right = matches(value, item.answer, Math.max(item.tolerance ?? 0, 5e-4))
    setResult({ right })
    if (first === null) { setFirst(right); onResult?.(right) }
  }
  return <article className="gr-card gr-practice">
    {label && <div className="gr-eyebrow">{label}</div>}
    <div className="gr-prose"><MarkdownProse text={item.prompt} /></div>
    <form className="gr-answer" onSubmit={check}>
      <label>Your answer <input value={answer} onChange={e => { setAnswer(e.target.value); setResult(null) }} spellCheck={false} autoFocus /></label>
      <button type="submit" className="gr-primary" disabled={!answer.trim()}>Check</button>
      {!hint && <button type="button" onClick={() => setHint(true)}>Hint</button>}
      {first !== null && !solution && <button type="button" onClick={() => setSolution(true)}>Worked solution</button>}
      {onNext && first !== null && <button type="button" className={result?.right ? 'gr-primary' : ''} onClick={onNext}>{nextLabel} →</button>}
    </form>
    {result && <p className={`gr-feedback ${result.right ? 'gr-success' : ''}`} role="status">{result.error || (result.right ? (first ? 'Right.' : 'Right, on another try.') : 'Not yet. Try again, or open the worked solution and compare it line by line with yours.')}</p>}
    {hint && <div className="gr-rung"><div className="gr-eyebrow">Hint</div><MarkdownProse text={item.hint} /></div>}
    {solution && <div className="gr-rung gr-rung-solution"><div className="gr-eyebrow">Worked solution</div><MarkdownProse text={item.solution} /></div>}
  </article>
}

export const freshSeed = () => Math.floor(Math.random() * 2 ** 31)
