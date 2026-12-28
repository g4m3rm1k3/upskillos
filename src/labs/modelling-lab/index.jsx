import { useEffect, useRef, useState } from 'react'
import { FIGURES } from './figures.jsx'
import { Practice, Prose, Working } from './Problem.jsx'
import { ProblemSet, Test } from './Test.jsx'
import { temperature as lesson } from './lessons/temperature.js'
import { allDone, kindsOf, readProgress, saveProgress } from './progress.js'
import './lab.css'

function Step({ step, number, progress, update, next }) {
  const Figure = FIGURES[step.figure]
  const done = allDone(step.problems, progress.practice)
  return (
    <>
      <p className="ml-place">Step {number} of {lesson.steps.length}</p>
      <h1>{step.title}</h1>
      {number === 1 && <p className="ml-note"><strong>Before you start:</strong> {lesson.before}</p>}
      <Prose>{step.read}</Prose>
      {Figure && <Figure />}
      <section className="ml-worked">
        <h2>Worked example</h2>
        <Prose>{step.worked.ask}</Prose><Working steps={step.worked.steps} />
        {step.worked.more && <><Prose>{step.worked.more.ask}</Prose><Working steps={step.worked.more.steps} /></>}
      </section>
      <h2>Your turn</h2>
      {step.problems.map((kind, i) => <Practice key={kind} kind={kind} title={step.problems.length > 1 ? `Problem ${i + 1} of ${step.problems.length}` : 'Problem'} done={progress.practice[kind]} onDone={(k) => update(p => ({ ...p, practice: { ...p.practice, [k]: true } }))} />)}
      <details className="ml-other"><summary>Still not clear? Read it explained another way</summary><Prose>{step.again}</Prose></details>
      <div className="ml-next">
        <button type="button" className={done ? 'ml-primary' : ''} onClick={next.go}>Next: {next.title}</button>
        {!done && <span className="ml-note">Solve {step.problems.length > 1 ? 'both problems' : 'the problem'} without help before you go on. The next step builds on it.</span>}
      </div>
    </>
  )
}

export default function ModellingLab() {
  const [progress, setProgress] = useState(() => readProgress(lesson.id))
  const [testing, setTesting] = useState(false)
  const page = useRef(null)
  const kinds = kindsOf(lesson)
  const places = [
    ...lesson.steps.map(step => ({ id: step.id, title: step.title, done: allDone(step.problems, progress.practice) })),
    { id: 'set', title: 'Problem set', done: allDone(kinds, progress.set) },
    { id: 'test', title: 'Test', done: allDone(kinds, progress.test) },
  ]
  const index = Math.max(0, places.findIndex(place => place.id === progress.at)), here = places[index]

  const update = (change) => setProgress(change)
  useEffect(() => { saveProgress(lesson.id, progress) }, [progress])
  const go = (id) => { update(p => ({ ...p, at: id })); page.current?.scrollTo?.(0, 0); page.current?.focus() }

  return (
    <div className="ml-lab">
      <nav className="ml-side" aria-label="Lesson steps">
        <header><small>Modelling the Real World · Lesson 1</small><strong>{lesson.title}</strong><span>{lesson.question}</span></header>
        <ol>
          {places.map((place, i) => (
            <li key={place.id}><button type="button" disabled={testing && place.id !== 'test'} aria-current={i === index ? 'step' : undefined} onClick={() => go(place.id)}>
              <span className={`ml-mark${place.done ? ' ok' : ''}`}>{place.done ? '✓' : i < lesson.steps.length ? i + 1 : '•'}</span>{place.title}{place.done && <span className="ml-sr"> (done)</span>}
            </button></li>
          ))}
        </ol>
        {testing && <p className="ml-note">The lesson is put away during the test.</p>}
      </nav>
      <main ref={page} tabIndex={-1}>
        <div className="ml-page" key={here.id}>
          {here.id === 'set' ? <><ProblemSet lesson={lesson} progress={progress} update={update} /><div className="ml-next"><button type="button" className="ml-primary" onClick={() => go('test')}>Next: the test</button></div></>
            : here.id === 'test' ? <Test lesson={lesson} progress={progress} update={update} running={testing} setRunning={setTesting} />
              : <Step step={lesson.steps[index]} number={index + 1} progress={progress} update={update} next={{ title: places[index + 1].title, go: () => go(places[index + 1].id) }} />}
        </div>
      </main>
    </div>
  )
}
