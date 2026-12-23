// "Your turn, by hand": the learner works a fresh small example on paper and types each step's
// answer. Each step is checked on its own, so a wrong answer says where the working went off; a
// hint in plain words comes with it, and the full working is there when wanted. "New numbers"
// deals a new example, so the skill can be practised until it is automatic.
import { useId, useMemo, useState } from 'react'
import { Md } from './Study.jsx'
import { seeded } from './lessons/handwork.js'

const freshSeed = () => Math.floor(Math.random() * 2 ** 31)

// Accept what people type: a minus sign or a hyphen, a trailing % or °, spaces, and commas both
// ways round: "1,234" (a comma before exactly three digits) is a thousand and more, "2,5" is 2.5.
export function readNumber(text) {
  const t = String(text).trim().replace(/[−–]/g, '-').replace(/[%°]$/, '').replace(/\s/g, '')
  const thousands = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)
  const n = Number(thousands ? t.replace(/,/g, '') : t.replace(',', '.'))
  return t !== '' && Number.isFinite(n) ? n : null
}

export const isRight = (step, value) => step.options
  ? value === step.correct
  : readNumber(value) !== null && Math.abs(readNumber(value) - step.answer) <= (step.tol ?? 0.01) + 1e-9

export function YourTurn({ lesson, solved, onSolve, seed: fixedSeed }) {
  const ex = lesson.yourTurn
  const id = useId()
  const [seed, setSeed] = useState(() => fixedSeed ?? freshSeed())
  const [values, setValues] = useState({})
  const [status, setStatus] = useState({})
  const [tries, setTries] = useState({})
  const data = useMemo(() => ex.make(seeded(seed)), [ex, seed])
  const steps = useMemo(() => ex.steps(data), [ex, data])
  const allRight = steps.every((_, i) => status[i] === 'right')

  function check(i, value = values[i]) {
    const right = isRight(steps[i], value)
    const next = { ...status, [i]: right ? 'right' : 'wrong' }
    setStatus(next)
    if (!right) setTries(t => ({ ...t, [i]: (t[i] ?? 0) + 1 }))
    if (steps.every((_, j) => next[j] === 'right')) onSolve?.(lesson.id)
  }
  function fresh() { setSeed(freshSeed()); setValues({}); setStatus({}); setTries({}) }

  return <section className="st-card st-turn" aria-labelledby={`${id}-h`}>
    <div className="st-section-title"><div><div className="st-eyebrow">Your turn, by hand</div><h2 id={`${id}-h`}>{ex.title}</h2></div>
      {solved && <span className="st-earned">✓ Done by hand</span>}</div>
    <Md>{ex.intro}</Md>
    <div className="st-turn-data"><Md>{ex.show(data)}</Md></div>
    <p className="st-muted">Work on paper or a calculator, then type each answer. Round to 2 decimal places where you need to.</p>
    <ol className="st-turn-steps">
      {steps.map((step, i) => {
        const state = status[i]
        return <li key={`${seed}-${i}`} className={state ? `is-${state}` : undefined}>
          <div id={`${id}-q${i}`}><Md className="st-compact">{step.ask}</Md></div>
          {step.options
            ? <div className="st-turn-options" role="radiogroup" aria-labelledby={`${id}-q${i}`}>
                {step.options.map((o, k) => <button type="button" key={k} role="radio" aria-checked={values[i] === k} className={values[i] === k ? 'is-picked' : undefined}
                  onClick={() => { setValues(v => ({ ...v, [i]: k })); check(i, k) }}>{o}</button>)}
              </div>
            : <div className="st-turn-answer">
                <input inputMode="decimal" aria-labelledby={`${id}-q${i}`} value={values[i] ?? ''} disabled={state === 'right'}
                  onChange={e => { const v = e.target.value; setValues(x => ({ ...x, [i]: v })); if (state === 'wrong') setStatus(s => ({ ...s, [i]: undefined })) }}
                  onKeyDown={e => { if (e.key === 'Enter') check(i) }} />
                {step.unit && <span className="st-muted">{step.unit}</span>}
                {state !== 'right' && <button type="button" onClick={() => check(i)} disabled={readNumber(values[i] ?? '') === null}>Check</button>}
              </div>}
          <div role="status" className="st-turn-feedback">
            {state === 'right' && <span className="st-good">✓ Right{step.options ? '' : `: ${step.shown ?? step.answer}`}</span>}
            {state === 'wrong' && <div className="st-hint"><strong>Not yet.</strong> <Md className="st-compact">{step.hint}</Md>
              {tries[i] >= 2 && !step.options && <Md className="st-compact">{`The answer is **${step.shown ?? step.answer}**. Type it in to go on, and check where your working differs.`}</Md>}</div>}
          </div>
        </li>
      })}
    </ol>
    {allRight && <p className="st-feedback st-good" role="status">{ex.done ?? 'All steps right. Try new numbers until it feels easy.'}</p>}
    <div className="st-turn-actions">
      <button type="button" onClick={fresh}>New numbers</button>
      <details className="st-details"><summary>Show the whole working</summary><Md>{ex.working(data)}</Md></details>
    </div>
  </section>
}
