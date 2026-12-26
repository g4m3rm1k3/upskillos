// Coding drills: three short Python tasks per lesson, with fresh numbers whenever the learner wants.
// The data block is shown but not editable; the checks also run the code on other numbers.
import { useMemo, useRef, useState } from 'react'
import { DRILLS } from './lessons/drills/index.js'
import { seeded } from './lessons/handwork.js'
import { drillId } from './mastery.js'
import { runPython } from './python.js'
import { CodeView, Output, PyEditor } from './Code.jsx'
import { LookInside } from './LookInside.jsx'
import { Md } from './Study.jsx'

/** The data block for a seed, and three more that the checks use. */
export const givenFor = (drill, seed) => ({ given: drill.given(seeded(seed)), others: [1, 2, 3].map(k => drill.given(seeded(seed + k * 7919))) })
const freshSeed = () => Math.floor(Math.random() * 2 ** 30)

function Drill({ drill, solved, code, onCode, onSolve, onNext }) {
  const [seed, setSeed] = useState(freshSeed)
  const [result, setResult] = useState(null)
  const [running, setRunning] = useState(false)
  const [tries, setTries] = useState(0)
  const [hint, setHint] = useState(false)
  const token = useRef(0)
  const data = useMemo(() => givenFor(drill, seed), [drill, seed])
  const right = result?.checks?.every(c => c.pass)
  async function check() {
    const mine = ++token.current
    setRunning(true); setResult(null)
    const reply = await runPython(code, { drill: { ...drill, ...data }, timeoutMs: 60000 })
    if (mine !== token.current) return
    setRunning(false); setResult(reply)
    if (reply.checks?.every(c => c.pass)) onSolve(); else setTries(t => t + 1)
  }
  function fresh() { token.current++; setRunning(false); setResult(null); setSeed(freshSeed()) }
  return <div className="st-drill">
    <h3>{drill.title}{drill.fix && <span className="st-badge">Fix the mistake</span>}{solved && <span className="st-earned">✓ Solved</span>}</h3>
    <Md>{drill.ask}</Md>
    <div className="st-workbench">
      <div>
        <CodeView code={data.given} label="The data, already set up for you" />
        <PyEditor label="Your code" code={code} onChange={c => { setResult(null); onCode(c) }} onRun={check} disabled={running} />
        <div className="st-actions">
          <button type="button" className="st-primary" disabled={running} onClick={check}>▶ {running ? 'Checking…' : 'Check'}</button>
          <button type="button" onClick={fresh}>New numbers</button>
          <button type="button" className="st-ghost" onClick={() => { setResult(null); onCode(drill.start) }}>Start again</button>
          {!hint && !right && <button type="button" className="st-ghost" onClick={() => setHint(true)}>Hint</button>}
        </div>
      </div>
      <div>
        <Output result={result} running={running} empty="Check your code: it runs on these numbers, and then on others you have not seen." />
        {hint && !right && <div className="st-hint"><strong>Hint.</strong> <Md className="st-compact">{drill.hint}</Md></div>}
        {right && <div className="st-feedback st-good"><strong>Why it works.</strong> <Md>{drill.why}</Md>{onNext && <button type="button" className="st-primary" onClick={onNext}>Next drill →</button>}</div>}
        {(tries >= 2 || right) && <details className="st-details"><summary>{right ? 'Compare with one way to write it' : 'Show one way to write it'}</summary><CodeView code={drill.solution} label="One solution" /><LookInside code={`${data.given}\n\n${drill.solution}`} /></details>}
      </div>
    </div>
  </div>
}

export function Drills({ lesson, solved = [], drafts = {}, onDraft, onSolve }) {
  const drills = DRILLS[lesson.id] ?? []
  const isSolved = i => solved.includes(drillId(lesson.id, i))
  const [at, setAt] = useState(() => Math.max(0, drills.findIndex((_, i) => !isSolved(i))))
  if (!drills.length) return null
  const id = drillId(lesson.id, at), have = drills.filter((_, i) => isSolved(i)).length
  return <section className="st-card" aria-label="Code drills">
    <div className="st-section-title"><div><div className="st-eyebrow">Warm up</div><h2>Code drills</h2></div><span className="st-badge">{have} of {drills.length} solved</span></div>
    <p className="st-muted">Short tasks on fresh numbers. Your code must also work on numbers you have not seen, so write the calculation, not the answer.</p>
    <div className="st-drill-list" role="group" aria-label="Choose a drill">{drills.map((d, i) => <button key={d.title} type="button" aria-pressed={i === at} onClick={() => setAt(i)}><span className={isSolved(i) ? 'st-status st-complete' : 'st-status'}>{isSolved(i) ? '✓' : i + 1}</span>{d.title}</button>)}</div>
    <Drill key={id} drill={drills[at]} solved={isSolved(at)} code={drafts[id] ?? drills[at].start} onCode={c => onDraft(id, c)} onSolve={() => onSolve(id)} onNext={at < drills.length - 1 ? () => setAt(at + 1) : undefined} />
  </section>
}
