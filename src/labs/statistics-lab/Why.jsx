// "Why it works": where a formula comes from, one small step at a time. Each step asks for something
// before the next one opens, so the learner does the maths rather than reading it.
import { useEffect, useId, useRef, useState } from 'react'
import { Choice, Md } from './Study.jsx'
import { readNumber } from './YourTurn.jsx'
import { PICTURES } from './playgrounds/why.jsx'

function NumberAsk({ ask, onDone }) {
  const id = useId()
  const [text, setText] = useState('')
  const [tries, setTries] = useState(0)
  const [state, setState] = useState(null)
  const value = readNumber(text)
  const check = () => {
    if (value === null || state === 'right') return
    if (Math.abs(value - ask.answer) <= (ask.tol ?? 0.005) + 1e-9) { setState('right'); onDone() } else { setState('wrong'); setTries(t => t + 1) }
  }
  return <div className="st-choice">
    <div id={id}><Md className="st-compact">{ask.q}</Md></div>
    <div className="st-turn-answer"><input inputMode="decimal" aria-labelledby={id} value={text} disabled={state === 'right'} onChange={e => { setText(e.target.value); setState(null) }} onKeyDown={e => { if (e.key === 'Enter') check() }} />
      {ask.unit && <span className="st-muted">{ask.unit}</span>}{state !== 'right' && <button type="button" onClick={check} disabled={value === null}>Check</button>}</div>
    <div role="status">
      {state === 'wrong' && <div className="st-hint"><strong>Not yet.</strong> <Md className="st-compact">{ask.hint}</Md>{tries >= 2 && <p>The answer is <strong>{ask.answer}</strong>. Type it in to go on, once you see how the hint gets there.</p>}</div>}
      {state === 'right' && <div className="st-feedback st-good"><strong>Right.</strong> <Md>{ask.why}</Md></div>}
    </div>
  </div>
}

export function WhyItWorks({ lesson, solved, onSolve }) {
  const why = lesson.whyItWorks
  const [open, setOpen] = useState(1)
  const newest = useRef(null)
  const started = useRef(false)
  const done = open > why.steps.length
  // Bring each newly opened step into view, but not the first one when the page opens.
  useEffect(() => { if (started.current) newest.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' }); started.current = true }, [open])
  const pass = i => { setOpen(o => Math.max(o, i + 2)); if (i === why.steps.length - 1) onSolve(lesson.id) }
  return <section className="st-card st-whyworks" aria-label={why.title}>
    <div className="st-section-title"><div><div className="st-eyebrow">Work out why</div><h2>{why.title}</h2></div>{solved && <span className="st-earned">✓ Worked out</span>}</div>
    <Md>{why.goal}</Md>
    <ol className="st-why-steps">{why.steps.slice(0, open).map((step, i) => {
      const Picture = PICTURES[step.see]
      return <li key={i} ref={i === open - 1 ? newest : undefined}>
        <Md>{step.say}</Md>
        {Picture && <div className="st-why-picture"><Picture {...step.seeProps} /></div>}
        {step.ask.options ? <Choice item={step.ask} seed={`why:${lesson.id}:${i}`} label={`Step ${i + 1}`} onAnswer={() => pass(i)} /> : <NumberAsk ask={step.ask} onDone={() => pass(i)} />}
      </li>
    })}</ol>
    {done ? <div className="st-feedback st-good st-why-end" ref={newest}><strong>You worked it out.</strong> <Md>{why.end}</Md></div>
      : <p className="st-muted">Step {open} of {why.steps.length}. Answer it to open the next.</p>}
  </section>
}
