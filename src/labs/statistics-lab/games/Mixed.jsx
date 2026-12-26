// The mixed challenge at the end of a module: six questions from any of its lessons, then one worked by
// hand with fresh numbers. Five of six and the hand work pass it; a miss names the lesson to go back to.
import { useMemo, useState } from 'react'
import { LESSONS } from '../curriculum.js'
import { seeded } from '../lessons/handwork.js'
import { Choice } from '../Study.jsx'
import { YourTurn } from '../YourTurn.jsx'

export const ASKED = 6, NEEDED = 5
const newSeed = () => Math.floor(Math.random() * 2 ** 30)
/** Six questions from as many different lessons as there are, and a lesson for the hand work. */
export function dealMixed(module, seed) {
  const rng = seeded(seed), mix = list => list.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1])
  const lessons = LESSONS.filter(l => l.module === module)
  const piles = mix(lessons).map(l => mix([...l.quiz, ...l.tasks.map(t => t.predict)]).map(item => ({ item, lesson: l })))
  const questions = []
  for (let i = 0; questions.length < ASKED; i++) for (const p of piles) if (p[i] && questions.length < ASKED) questions.push(p[i])
  return { questions, hand: mix(lessons)[0] }
}
export default function Mixed({ module, passed, onPass, onOpen }) {
  const [seed, setSeed] = useState(newSeed)
  const [answers, setAnswers] = useState([])
  const { questions, hand } = useMemo(() => dealMixed(module, seed), [module, seed])
  const at = answers.length, right = answers.filter(Boolean).length, finished = at === ASKED, enough = right >= NEEDED
  const [shown, setShown] = useState(0)
  const again = () => { setSeed(newSeed()); setAnswers([]); setShown(0) }
  const missed = [...new Set(questions.filter((_, i) => answers[i] === false).map(q => q.lesson))]
  const q = questions[shown]
  return <><section className="st-lesson-header"><div className="st-meta"><span className="st-chip">{module}</span></div><h1>Mixed challenge</h1><p>Six questions from the whole module in any order, then one example by hand. In real problems nobody tells you which lesson to use. Get {NEEDED} of {ASKED}, and finish the example.</p>{passed && <span className="st-earned">✓ Passed</span>}</section>
    {shown < ASKED ? <section className="st-card" aria-label={`Question ${shown + 1} of ${ASKED}`}><div className="st-section-title"><div className="st-eyebrow">Question {shown + 1} of {ASKED}</div><span className="st-badge">{right} right</span></div>
      <Choice key={`${seed}-${shown}`} item={q.item} seed={`mixed:${seed}:${shown}`} label="Your answer" onAnswer={ok => setAnswers(a => [...a, ok])} />
      {at > shown && <button type="button" className="st-primary" autoFocus onClick={() => setShown(shown + 1)}>{shown + 1 < ASKED ? 'Next question →' : 'Continue →'}</button>}</section>
      : <section className="st-card"><h2>{right} of {ASKED} right</h2>
        {missed.length > 0 && <><p>Worth another look:</p><div className="st-drill-list">{missed.map(l => <button key={l.id} type="button" onClick={() => onOpen(l)}>{l.title}</button>)}</div></>}
        {!enough && <p>You need {NEEDED}. A new set mixes the questions again.</p>}<button type="button" className={enough ? '' : 'st-primary'} onClick={again}>Deal a new set</button></section>}
    {finished && shown === ASKED && enough && <YourTurn key={seed} lesson={hand} seed={seed} onSolve={onPass} />}
  </>
}
