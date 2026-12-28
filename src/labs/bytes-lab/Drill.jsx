// Fresh questions of one kind. Three right in a row, with no hint, earns the ✓; after that it is there
// for practice on another day.
import { useState } from 'react'
import Markdown from '../qmaze-lab/Markdown.jsx'
import { DRILLS, freshQuestion } from './drills.js'
import { minus, readNumber } from './numbers.js'

export const IN_A_ROW = 3

export default function Drill({ id, solved, onSolved }) {
  const [question, setQuestion] = useState(() => freshQuestion(id))
  const [given, setGiven] = useState('')
  const [streak, setStreak] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [result, setResult] = useState(null)
  function submit(event) {
    event.preventDefault()
    if (result) { setQuestion(freshQuestion(id, question)); setGiven(''); setHinted(false); setResult(null); return }
    if (Number.isNaN(readNumber(given))) return
    const right = readNumber(given) === question.answer
    const next = right ? (hinted ? streak : streak + 1) : 0
    setStreak(next)
    setResult({ right })
    if (next >= IN_A_ROW) onSolved()
  }
  return <section className={`bb-card bb-drill ${solved ? 'done' : ''}`}>
    <p className="bb-eyebrow">{solved ? '✓ ' : ''}Practice by hand · {DRILLS[id].title}</p>
    <div className="bb-q" aria-live="polite"><Markdown>{question.q}</Markdown></div>
    <form onSubmit={submit}>
      <input value={given} inputMode="text" autoComplete="off" readOnly={Boolean(result)} onChange={e => setGiven(e.target.value)} aria-label="Your answer, a number" />
      <button type="submit" className="bb-primary" disabled={Number.isNaN(readNumber(given))}>{result ? 'Next question' : 'Check'}</button>
      {!result && !hinted && <button type="button" onClick={() => setHinted(true)}>Hint</button>}
      <span className="bb-streak" aria-label={`${Math.min(streak, IN_A_ROW)} of ${IN_A_ROW} right in a row`}>{Array.from({ length: IN_A_ROW }, (_, i) => <i key={i} className={i < streak ? 'on' : ''} />)} {solved ? 'done, practise as much as you like' : `${IN_A_ROW} in a row without a hint earns the ✓`}</span>
    </form>
    <div role="status">
      {hinted && !result && <p className="bb-quiet"><Markdown inline>{question.hint}</Markdown></p>}
      {result && <p className={result.right ? 'bb-yes' : 'bb-no'}><strong>{result.right ? 'Right.' : `Not ${given.trim()}: it is ${minus(question.answer)}.`}</strong> <Markdown inline>{question.why}</Markdown></p>}
    </div>
  </section>
}
