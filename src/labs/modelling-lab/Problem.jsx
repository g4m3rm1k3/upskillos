import { useId, useRef, useState } from 'react'
import MarkdownProse from '../../components/math/MarkdownProse.jsx'
import { show } from './lessons/problemKit.js'
import { mark } from './mark.js'

// A unit stays on the line of its number.
const keepUnits = (text) => text.replace(/ (?=°[CF])/g, '\u00a0')
export const Prose = ({ children }) => <div className="ml-prose"><MarkdownProse text={keepUnits(children)} /></div>

/** The working of a problem, shown up to `shown` steps. */
export const Working = ({ steps, shown = steps.length }) => (
  <ol className="ml-working">{steps.slice(0, shown).map((step, i) => <li key={i}><Prose>{step}</Prose></li>)}</ol>
)

export const answerOf = ({ answer, unit }) => `${typeof answer === 'number' ? show(answer) : answer} ${unit ?? ''}`.trim()

/** The question and the place to answer it. */
export function Question({ problem, given, setGiven, onSubmit, locked, button = 'Check' }) {
  const id = useId()
  return (
    <form className="ml-answer" onSubmit={(event) => { event.preventDefault(); if (given !== '' && !locked) onSubmit() }}>
      <div id={id}><Prose>{problem.ask}</Prose></div>
      {problem.choices ? (
        <div className="ml-choices" role="radiogroup" aria-labelledby={id}>
          {problem.choices.map(option => (
            <label key={option} className={given === option ? 'on' : ''}>
              <input type="radio" name={id} checked={given === option} disabled={locked} onChange={() => setGiven(option)} /> <span>{option}</span>
            </label>
          ))}
        </div>
      ) : (
        <label className="ml-number"><span className="ml-sr">Your answer</span>
          <input type="text" inputMode="text" autoComplete="off" value={given} disabled={locked} aria-describedby={id} onChange={(event) => setGiven(event.target.value)} />
          <span>{problem.unit}</span>
        </label>
      )}
      {!locked && <button className="ml-primary" type="submit" disabled={given === ''}>{button}</button>}
    </form>
  )
}

/**
 * One problem to practise. Help is always there, one step at a time, but only a problem solved
 * without it counts: after help you get the same kind of problem with new numbers.
 */
export function Practice({ kind, make, done, onDone, title, words }) {
  const [problem, setProblem] = useState(() => make(Math.random))
  const [given, setGiven] = useState('')
  const [shown, setShown] = useState(0)
  const [verdict, setVerdict] = useState(null)
  const card = useRef(null)

  const change = (value) => { setGiven(value); setVerdict(null) }
  const fresh = () => {
    let next = make(Math.random)
    for (let i = 0; i < 20 && next.ask === problem.ask; i++) next = make(Math.random)
    setProblem(next); setGiven(''); setShown(0); setVerdict(null)
    card.current?.focus()
  }
  const submit = () => {
    const result = mark(problem, given)
    setVerdict(result)
    if (result.right && shown === 0) onDone(kind)
    // A choice can be guessed by elimination, so one wrong pick brings the working out.
    if (!result.right && problem.choices) setShown(problem.steps.length)
  }
  const right = verdict?.right, gone = problem.choices && shown > 0

  return (
    <section className="ml-problem" ref={card} tabIndex={-1} aria-label={title}>
      <header><strong>{title}</strong>{done && <span className="ml-tag ok">✓ done alone</span>}</header>
      {words}
      <Question problem={problem} given={given} setGiven={change} onSubmit={submit} locked={Boolean(right || gone)} />
      <div role="status">
        {right && <p className="ml-say ok">{shown === 0 ? 'Right, and you did it alone.' : 'Right. You had some help this time, so do one more on your own.'}</p>}
        {verdict && !right && <p className="ml-say bad">{verdict.say ?? (gone ? 'Not that one. Read why, then try another.' : 'Not yet. Check your working, or look at the first step.')}</p>}
      </div>
      {shown > 0 && <Working steps={problem.steps} shown={shown} />}
      {right && shown === 0 && <details><summary>Compare with the full working</summary><Working steps={problem.steps} /></details>}
      <footer>
        {!right && shown < problem.steps.length && <button type="button" onClick={() => setShown(shown + 1)}>{shown === 0 ? 'I\'m stuck: show the first step' : 'Show the next step'}</button>}
        {(right || shown === problem.steps.length) && <button type="button" onClick={fresh}>{right && shown === 0 ? 'Another one, for practice' : 'Try one with new numbers'}</button>}
      </footer>
    </section>
  )
}
