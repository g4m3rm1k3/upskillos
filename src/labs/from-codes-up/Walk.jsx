// "Understand it first": the lesson's idea reached in small steps before anything is built. Each step says
// one thing and, where it can, asks something answerable from what came just before; the next step opens
// only when that is answered. A wrong answer gets the step's hint, and after two the answer with its reason.
// This is the part of a lesson that makes the idea make sense: the problem first, the obvious attempt and
// where it breaks, then the better idea, so the code that follows is the answer to a question already asked.
import { useEffect, useRef } from 'react'
import { Md } from './Lesson.jsx'
import { Answer } from './Maths.jsx'
import { mathsRight } from './maths.js'

export default function Walk({ steps, saved, setSaved, onFinished }) {
  const states = saved?.states ?? []
  // `read` counts the steps opened. "Next" opens one more, and it only appears once the step's question is
  // answered, so no step opens past an unanswered one. One past the end means the walk is finished.
  const read = saved?.read ?? 1
  const open = Math.min(read, steps.length)
  const finished = read > steps.length
  const last = useRef(null)
  const section = useRef(null)
  const shown = useRef(open)
  useEffect(() => { if (open > shown.current) last.current?.focus({ preventScroll: true }); shown.current = open }, [open])
  useEffect(() => { if (finished) onFinished?.() }, [finished]) // eslint-disable-line react-hooks/exhaustive-deps -- once, when the walk ends

  const answer = i => (value, reveal = false) => {
    const list = steps.map((_, j) => ({ tries: 0, ...states[j] }))
    if (reveal) Object.assign(list[i], { done: true, shown: true })
    else if (mathsRight(steps[i].ask, value)) list[i].done = true
    else list[i].tries += 1
    setSaved({ read, states: list })
  }
  const next = i => setSaved({ states, read: i + 2 })
  // Finishing hands focus to what follows the walk, so the keyboard carries on into the lesson.
  const done = i => {
    next(i)
    requestAnimationFrame(() => {
      const after = section.current?.nextElementSibling
      if (!after) return
      after.tabIndex = -1
      after.focus({ preventScroll: true })
      after.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
  }

  return <section className="fcu-card fcu-walk" aria-label="Understand it first" ref={section}>
    <div className="fcu-card-head"><div><div className="fcu-eyebrow">Understand it first · step by step</div></div>
      <span className={finished ? 'fcu-source fcu-yes' : 'fcu-source'}>{finished ? '✓ Understood' : `step ${open} of ${steps.length}`}</span></div>
    <ol className="fcu-walk-steps">
      {steps.slice(0, open).map((s, i) => {
        const st = states[i], isLast = i === open - 1
        return <li key={i} className={isLast && !finished ? 'now' : ''} tabIndex={-1} ref={isLast ? last : null}>
          <Md>{s.say}</Md>
          {s.ask && <div className="fcu-ask"><p className="fcu-ask-q">{s.ask.prompt}</p>
            <Answer q={s.ask} state={st} onAnswer={answer(i)} />
            {st?.done && <p className="fcu-ask-yes">{s.ask.why}</p>}
          </div>}
          {isLast && (!s.ask || st?.done) && i < steps.length - 1 && <button type="button" className="fcu-primary" onClick={() => next(i)}>Next →</button>}
          {isLast && (!s.ask || st?.done) && i === steps.length - 1 && !finished && <button type="button" className="fcu-primary" onClick={() => done(i)}>Done: now build it ↓</button>}
        </li>
      })}
    </ol>
  </section>
}
