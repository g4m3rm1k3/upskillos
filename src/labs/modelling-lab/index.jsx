import { useEffect, useRef, useState } from 'react'
import { Derive } from './Derive.jsx'
import { DERIVE } from './lessons/temperatureDerive.js'
import { FIGURES } from './figures.jsx'
import { Program } from './Program.jsx'
import { Practice, Prose, Working } from './Problem.jsx'
import { Glossary, LookBack, Review } from './Review.jsx'
import { dueItems } from './review.js'
import { ProblemSet, Test } from './Test.jsx'
import { temperature } from './lessons/temperature.js'
import { allDone, kindsOf, readProgress, saveProgress, stepDone } from './progress.js'
import './lab.css'

// In order. The test on a lesson is taken inside the next one, so the first lesson has none.
const LESSONS = [temperature]
const lesson = LESSONS.at(-1), previous = LESSONS.at(-2)

function Step({ step, number, progress, update, next, lookUp }) {
  const Figure = FIGURES[step.figure], group = lesson.steps.filter(s => s.part === step.part)
  const done = stepDone(step, progress)
  return (
    <>
      <p className="ml-place">{step.part === 'model' ? 'Model it' : 'Learn'} · step {group.indexOf(step) + 1} of {group.length}</p>
      <h1>{step.title}</h1>
      {number === 1 && <p className="ml-note"><strong>Before you start:</strong> {lesson.before}</p>}
      <Prose>{step.read}</Prose>
      {step.code && <Program step={step} progress={progress} update={update} />}
      {DERIVE[step.id] && <Derive derive={DERIVE[step.id]} done={progress.typed[step.id]} onFinish={() => update(p => ({ ...p, typed: { ...p.typed, [step.id]: true } }))} />}
      {Figure && <Figure />}
      <section className="ml-worked">
        <h2>Worked example</h2>
        <Prose>{step.worked.ask}</Prose><Working steps={step.worked.steps} />
        {step.worked.more && <><Prose>{step.worked.more.ask}</Prose><Working steps={step.worked.more.steps} /></>}
      </section>
      <h2>Your turn</h2>
      {step.problems.map((kind, i) => <Practice key={kind} kind={kind} title={step.problems.length > 1 ? `Problem ${i + 1} of ${step.problems.length}` : 'Problem'} done={progress.practice[kind]} onDone={(k) => update(p => ({ ...p, practice: { ...p.practice, [k]: true } }))} />)}
      <details className="ml-other"><summary>Still not clear? Read it explained another way</summary><Prose>{step.again}</Prose></details>
      <LookBack steps={lesson.steps} index={number - 1} progress={progress} update={update} lookUp={lookUp} />
      <div className="ml-next">
        <button type="button" className={done ? 'ml-primary' : ''} onClick={next.go}>Next: {next.title}</button>
        {!done && <span className="ml-note">{step.code && 'Finish the program, and solve'}{!step.code && 'Solve'} {step.problems.length > 1 ? 'both problems' : 'the problem'} without help before you go on. The next step builds on it.</span>}
      </div>
    </>
  )
}

export default function ModellingLab() {
  const [progress, setProgress] = useState(() => readProgress(lesson.id))
  const [testing, setTesting] = useState(false)
  const [glossary, setGlossary] = useState(null) // null when closed, else { term }
  const page = useRef(null)
  const [before, setBefore] = useState(() => (previous ? readProgress(previous.id) : null))
  const kinds = kindsOf(lesson)
  const places = [
    ...lesson.steps.map(step => ({ id: step.id, group: step.part === 'model' ? 'Model it' : 'Learn', title: step.title, done: stepDone(step, progress) })),
    { id: 'set', group: 'Practise', title: 'Problem set', done: allDone(kinds, progress.set) },
    ...(previous ? [{ id: 'test', group: 'Practise', title: `Test on ${previous.title}`, done: allDone(kindsOf(previous), before.test) }] : []),
    { id: 'review', group: 'Any time', title: 'Review', due: dueItems(lesson.steps, progress).length },
  ]
  const saved = places.findIndex(place => place.id === progress.at)
  // A place that has gone, or a first visit: the first one that isn't done.
  const index = saved >= 0 ? saved : Math.max(0, places.findIndex(place => !place.done)), here = places[index]

  const update = (change) => setProgress(change)
  useEffect(() => { saveProgress(lesson.id, progress) }, [progress])
  useEffect(() => { if (previous) saveProgress(previous.id, before) }, [before])
  const go = (id) => { update(p => ({ ...p, at: id })); page.current?.scrollTo?.(0, 0); page.current?.focus() }

  const lookUp = (term) => setGlossary({ term })

  return (
    <div className="ml-lab">
      <nav className="ml-side" aria-label="Lesson steps">
        <header><small>Modelling the Real World · Lesson 1</small><strong>{lesson.title}</strong><span>{lesson.question}</span></header>
        <ol>
          {places.map((place, i) => (
            <li key={place.id}>{place.group !== places[i - 1]?.group && <span className="ml-group">{place.group}</span>}<button type="button" disabled={testing && place.id !== 'test'} aria-current={i === index ? 'step' : undefined} onClick={() => go(place.id)}>
              <span className={`ml-mark${place.done ? ' ok' : ''}`}>{place.done ? '✓' : i < lesson.steps.length ? places.slice(0, i + 1).filter(p => p.group === place.group).length : '•'}</span>{place.title}{place.due > 0 && <span className="ml-due">{place.due} due</span>}{place.done && <span className="ml-sr"> (done)</span>}
            </button></li>
          ))}
        </ol>
        {!testing && <button type="button" className="ml-open" aria-expanded={Boolean(glossary)} onClick={() => setGlossary(glossary ? null : {})}>📖 Glossary</button>}
        {testing && <p className="ml-note">The lesson is put away during the test.</p>}
      </nav>
      <main ref={page} tabIndex={-1}>
        <div className={`ml-page${lesson.steps[index]?.code ? ' wide' : ''}`} key={here.id}>
          {here.id === 'set' ? <><ProblemSet lesson={lesson} progress={progress} update={update} lookUp={lookUp} />{previous
            ? <div className="ml-next"><button type="button" className="ml-primary" onClick={() => go('test')}>Next: the test on {previous.title}</button></div>
            : <section className="ml-again"><h2>The end of the lesson</h2><Prose>{lesson.done}</Prose></section>}</>
            : here.id === 'test' ? <Test lesson={previous} progress={before} update={setBefore} running={testing} setRunning={setTesting} />
            : here.id === 'review' ? <Review steps={lesson.steps} progress={progress} update={update} lookUp={lookUp} />
              : <Step step={lesson.steps[index]} number={index + 1} progress={progress} update={update} lookUp={lookUp} next={{ title: places[index + 1].title, go: () => go(places[index + 1].id) }} />}
        </div>
      </main>
      {glossary && !testing && <Glossary steps={lesson.steps} typed={progress.typed} focus={glossary.term} onClose={() => { setGlossary(null); page.current?.focus() }} onStep={go} />}
    </div>
  )
}
