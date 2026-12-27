// Probability Casino: nine lessons, and the tables on their own. The lessons are data (lessons.js).
import { useEffect, useRef, useState } from 'react'
import { useLabSolved } from '../../hooks/useLabProgress.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { judge, trapFor } from './answers.js'
import { LESSONS, PROBLEM_COUNT, problemKey, problemWith } from './lessons.js'
import { BetTable, TABLES } from './tables.jsx'
import './lab.css'

/** Text with `code` and **bold** in it. */
function Say({ children }) {
  return String(children).split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part)
}

const VERDICT = {
  rough: 'You are close. Give at least two digits, or a fraction.',
  unreadable: 'Type a number: a fraction such as 5/36, a percentage such as 13.9%, or a decimal such as 0.139.',
}

function Problem({ lesson, problem, number, solved, onSolved }) {
  const [turn, setTurn] = useState(0)
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState(null) // { verdict, says }
  const [tried, setTried] = useState(false)
  const [hints, setHints] = useState(0)
  const [shown, setShown] = useState(false)
  const input = useRef(null)
  const now = problemWith(problem, turn)
  const right = result?.verdict === 'right'
  const id = `od-${lesson.id}-${problem.id}`

  const check = event => {
    event.preventDefault()
    const verdict = judge(typed, now.answer)
    if (verdict !== 'unreadable') setTried(true)
    setResult({ verdict, says: VERDICT[verdict] ?? trapFor(typed, now.traps) ?? 'Not that. Read the rule above again, or take a hint.' })
    if (verdict === 'right') onSolved()
  }
  const nextNumbers = () => {
    setTurn(t => t + 1); setTyped(''); setResult(null); setTried(false); setHints(0); setShown(false)
    input.current?.focus()
  }

  return <section className={solved ? 'od-problem is-solved' : 'od-problem'} aria-labelledby={id}>
    <h3 id={id}>Problem {number}{solved && <span className="od-tick">✓ solved</span>}</h3>
    <p className="od-ask">{now.ask}</p>
    <form className="od-actions" onSubmit={check}>
      <label className="od-answer">Your answer <input ref={input} value={typed} readOnly={right || shown} autoComplete="off" placeholder="fraction, % or decimal" onChange={e => { setTyped(e.target.value); setResult(null) }} /></label>
      {!right && !shown && <button type="submit" className="od-main" disabled={!typed.trim()}>Check</button>}
      {!right && !shown && <button type="button" disabled={hints >= now.hints.length} onClick={() => setHints(h => h + 1)}>{hints >= now.hints.length ? 'No more hints' : `Hint ${hints + 1} of ${now.hints.length}`}</button>}
      {!right && !shown && <button type="button" disabled={!tried} title={tried ? undefined : 'Try once first'} onClick={() => { setShown(true); setResult(null) }}>Show the answer</button>}
      {(right || shown) && <button type="button" className={shown ? 'od-main' : undefined} onClick={nextNumbers}>{shown ? 'Now try it with new numbers' : 'Again with new numbers'}</button>}
    </form>
    {hints > 0 && !right && !shown && <ol className="od-hints" aria-live="polite">{now.hints.slice(0, hints).map(h => <li key={h}>{h}</li>)}</ol>}
    <div role="status">
      {result && !right && <p className="od-says is-bad">{result.says}</p>}
      {(right || shown) && <p className={right ? 'od-says is-good' : 'od-says'}><strong>{right ? '✓ Right.' : `The answer is ${Number.isInteger(now.answer) ? now.answer : now.answer.toFixed(4)}.`}</strong> {now.why}</p>}
    </div>
  </section>
}

function Lesson({ lesson, number, progress, onOpen }) {
  const Table = lesson.id === 'long-run' ? () => <BetTable first="red" /> : TABLES[lesson.table][1]
  const [LessonTable] = useState(() => Table)
  const next = LESSONS[number]
  const left = lesson.problems.filter(p => !progress.isSolved(problemKey(lesson, p))).length
  return <article className="od-lesson">
    <p className="od-eyebrow">Lesson {number} of {LESSONS.length}</p>
    <h1>{lesson.title}</h1>
    <p className="od-question">{lesson.question}</p>
    <h2>Play first</h2>
    <p>{lesson.play}</p>
    <LessonTable />
    <h2>What you need to know</h2>
    <ul className="od-know">{lesson.know.map(k => <li key={k}><Say>{k}</Say></li>)}</ul>
    <div className="od-example"><h3>Worked example</h3><p><Say>{lesson.example}</Say></p></div>
    <h2>Work it out</h2>
    {lesson.problems.map((p, i) => <Problem key={p.id} lesson={lesson} problem={p} number={i + 1} solved={progress.isSolved(problemKey(lesson, p))} onSolved={() => progress.markSolved(problemKey(lesson, p))} />)}
    <footer className="od-actions">
      <p>{left ? `${left} ${left === 1 ? 'problem' : 'problems'} to go in this lesson.` : '✓ Lesson done.'}</p>
      {next && <button type="button" className={left ? undefined : 'od-main'} onClick={() => onOpen(next.id)}>Next: {next.title}</button>}
    </footer>
  </article>
}

export function FreePlay({ tables = Object.keys(TABLES) }) {
  const [table, setTable] = useState(tables[0])
  const Table = TABLES[table][1]
  return <div>
    <div className="od-tabs" role="group" aria-label="Table">{tables.map(id => <button key={id} type="button" aria-pressed={table === id} onClick={() => setTable(id)}>{TABLES[id][0]}</button>)}</div>
    <Table key={table} />
  </div>
}

export default function OddsLab() {
  const progress = useLabSolved('odds-lab')
  const [open, setOpen] = useLocalStorage('odds-lab-open', LESSONS[0].id)
  const main = useRef(null)
  const lesson = LESSONS.find(l => l.id === open)
  const number = LESSONS.indexOf(lesson) + 1
  useEffect(() => { if (main.current) main.current.scrollTop = 0 }, [open])
  const solvedIn = l => l.problems.filter(p => progress.isSolved(problemKey(l, p))).length

  return <div className="od-lab">
    <nav className="od-side" aria-label="Lessons">
      <h2>Probability Casino</h2>
      <p>{progress.count} of {PROBLEM_COUNT} problems solved</p>
      <progress max={PROBLEM_COUNT} value={progress.count} aria-label="Problems solved" />
      <ol>{LESSONS.map((l, i) => {
        const n = solvedIn(l), done = n === l.problems.length
        return <li key={l.id}><button type="button" aria-current={open === l.id ? 'page' : undefined} onClick={() => setOpen(l.id)}>
          <span className={done ? 'od-num is-done' : 'od-num'}>{done ? '✓' : i + 1}</span>{l.title}<small>{n}/{l.problems.length}</small>
        </button></li>
      })}</ol>
      <button type="button" aria-current={lesson ? undefined : 'page'} onClick={() => setOpen('play')}>All the tables</button>
    </nav>
    <main ref={main} className="od-main-pane" tabIndex={-1}>
      {lesson ? <Lesson key={lesson.id} lesson={lesson} number={number} progress={progress} onOpen={setOpen} />
        : <article className="od-lesson"><h1>All the tables</h1><p>Every table from the lessons, to play at as you like.</p><FreePlay /></article>}
    </main>
  </div>
}
