import { useEffect, useRef, useState } from 'react'
import { OwnWorking } from './Derive.jsx'
import { Prose, Question, Working, answerOf } from './Problem.jsx'
import { mark } from './mark.js'
import { answered, dueItems, lookBack, nextDue } from './review.js'

/** The words of the lesson, beside the page, so that looking one up doesn't lose your place. */
export function Glossary({ lessons, all, focus, onClose, onStep }) {
  const [find, setFind] = useState('')
  const panel = useRef(null)
  useEffect(() => {
    if (focus) panel.current?.querySelector(`[data-term="${focus}"]`)?.scrollIntoView?.({ block: 'start' })
    else panel.current?.querySelector('input')?.focus()
  }, [focus])
  const wanted = find.trim().toLowerCase()
  const shown = lessons.flatMap(lesson => lesson.glossary.map(entry => ({ ...entry, lesson }))).filter(entry => !wanted || `${entry.term} ${entry.means}`.toLowerCase().includes(wanted))
  return (
    <aside className="ml-glossary" ref={panel} aria-label="Glossary" onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>
      <header><h2>Glossary</h2><button type="button" onClick={onClose}>Close</button></header>
      <label className="ml-find">Find a word<input type="search" value={find} onChange={(event) => setFind(event.target.value)} /></label>
      {shown.length === 0 && <p className="ml-note">No word like that so far.</p>}
      {shown.map(entry => {
        const { lesson } = entry, at = lesson.steps.findIndex(step => step.id === entry.step)
        return (
          <section key={entry.id} data-term={entry.id} className={entry.id === focus ? 'on' : ''}>
            <h3>{entry.term}</h3><p>{entry.means}</p><p className="ml-note">{entry.example}</p>
            {Object.keys(lesson.derive).filter(id => lesson.derive[id].term === entry.id && all[lesson.id].typed[id]).map(id => <OwnWorking key={id} derive={lesson.derive[id]} />)}
            <button type="button" className="ml-link" onClick={() => onStep(entry.step, lesson.id)}>Taught in: {lesson.steps[at].title}</button>
          </section>
        )
      })}
    </aside>
  )
}

/** One question from memory, one try. Looking it up is fine, but then it comes back soon. */
export function Recall({ item, onAnswer, lookUp, children }) {
  const [problem] = useState(item.make)
  const [given, setGiven] = useState('')
  const [looked, setLooked] = useState(false)
  const [verdict, setVerdict] = useState(null)
  const submit = () => {
    const result = mark(problem, given)
    setVerdict(result)
    if (!result.unread) onAnswer(item, result.right && !looked)
  }
  const done = verdict && !verdict.unread
  return (
    <section className="ml-problem ml-recall" aria-label="From memory">
      <Question problem={problem} given={given} setGiven={(value) => { setGiven(value); setVerdict(null) }} onSubmit={submit} locked={Boolean(done)} />
      <div role="status">
        {verdict?.unread && <p className="ml-say bad">{verdict.say}</p>}
        {done && verdict.right && <p className="ml-say ok">{looked ? 'Right. You looked it up, so it comes back soon to see whether it stuck.' : 'Right, from memory.'}</p>}
        {done && !verdict.right && <p className="ml-say bad">The answer is <strong>{answerOf(problem)}</strong>. {verdict.say} It comes back soon.</p>}
      </div>
      {done && !verdict.right && <Working steps={problem.steps} />}
      <footer>
        {!done && item.term && <button type="button" onClick={() => { setLooked(true); lookUp(item.term) }}>I forgot: look it up</button>}
        {done && children}
      </footer>
    </section>
  )
}

/** After a step: a few questions from the steps before it. */
export function LookBack({ lessons, index, all, updateIn, lookUp }) {
  const [items] = useState(() => lookBack(lessons, index, all))
  if (items.length === 0) return null
  return (
    <>
      <h2>Look back</h2>
      <p className="ml-note">{items.length} questions from earlier steps. Try to remember before you look anything up: the effort is what makes it stick.</p>
      {items.map(item => <Recall key={item.id} item={item} lookUp={lookUp} onAnswer={(it, right) => updateIn(it.lesson)(p => ({ ...p, review: answered(p.review, it.key, right) }))} />)}
    </>
  )
}

const inDays = (time) => {
  const hours = (time - Date.now()) / 3600000
  return hours < 1 ? 'in a few minutes' : hours < 24 ? 'later today or tomorrow' : `in ${Math.round(hours / 24)} days`
}

/** Everything that is due, one at a time. What you miss comes round again before the end. */
export function Review({ lessons, all, updateIn, lookUp }) {
  const [queue, setQueue] = useState(() => dueItems(lessons, all).slice(0, 12))
  const [at, setAt] = useState(0)
  const item = queue[at]
  const answer = (it, right) => {
    updateIn(it.lesson)(p => ({ ...p, review: answered(p.review, it.key, right) }))
    if (!right && queue.filter(q => q.id === it.id).length < 3) setQueue([...queue, it])
  }
  const more = dueItems(lessons, all)
  const seen = Object.values(all).some(({ review }) => Object.keys(review).length > 0)
  return (
    <>
      <h1>Review</h1>
      {item ? (
        <>
          <p className="ml-count">Question {at + 1} of {queue.length}</p>
          <Recall key={at} item={item} onAnswer={answer} lookUp={lookUp}><button type="button" className="ml-primary" onClick={() => setAt(at + 1)}>{at + 1 < queue.length ? 'Next question' : 'Finish'}</button></Recall>
        </>
      ) : (
        <>
          <p className={queue.length ? 'ml-say ok' : 'ml-count'}>{queue.length ? 'Done for now.' : 'Nothing to review right now.'}{more.length === 0 && seen && ` The next question comes back ${inDays(nextDue(all))}.`}</p>
          {more.length > 0 && <button type="button" className="ml-primary" onClick={() => { setQueue(more.slice(0, 12)); setAt(0) }}>Review {Math.min(12, more.length)} more</button>}
          <Prose>{'**How it works.** Once you finish the practice in a step, its words and problems show up here. Get one right from memory and it comes back after 1 day, then 3, 7, 21 and 60. Miss it, or look it up, and it comes back in ten minutes and starts again from 1 day.\n\nWhy the growing gaps? Remembering something just as it starts to fade strengthens it more than going over it while it\'s still fresh.'}</Prose>
        </>
      )}
    </>
  )
}
