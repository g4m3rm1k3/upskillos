import { BookOpen, Coffee, Flame, Footprints, Hammer, ListTree, Thermometer, Wind } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CourseMap } from './CourseMap.jsx'
import { Derive } from './Derive.jsx'
import { FIGURES } from './figures.jsx'
import { Program } from './Program.jsx'
import { Practice, Prose, Working } from './Problem.jsx'
import { Glossary, LookBack, Review } from './Review.jsx'
import { dueItems } from './review.js'
import { ProblemSet, Test } from './Test.jsx'
import { LESSONS } from './lessons/index.js'
import { allDone, kindsOf, readOpen, readProgress, saveOpen, saveProgress, stepDone } from './progress.js'
import './lab.css'

const ICONS = { temperature: Thermometer, heat: Flame, materials: Hammer, flow: Wind, firstcooling: Coffee, smallsteps: Footprints }
const nameOf = (lesson) => `Lesson ${LESSONS.indexOf(lesson) + 1}: ${lesson.title}`

function Step({ lesson, step, number, all, updateIn, next, lookUp }) {
  const progress = all[lesson.id], update = updateIn(lesson.id), derive = lesson.derive[step.id]
  const Figure = FIGURES[step.figure], group = lesson.steps.filter(s => s.part === step.part)
  const done = stepDone(step, progress)
  const intro = (
    <>
      <p className="ml-place">{step.part === 'model' ? 'Model it' : 'Learn'} · step {group.indexOf(step) + 1} of {group.length}</p>
      <h1>{step.title}</h1>
      {number === 1 && <p className="ml-note"><strong>Before you start:</strong> {lesson.before}</p>}
      <Prose>{step.read}</Prose>
    </>
  )
  const practice = (
    <>
      {derive && <Derive derive={derive} done={progress.typed[step.id]} onFinish={() => update(p => ({ ...p, typed: { ...p.typed, [step.id]: true } }))} />}
      {Figure && <Figure />}
      <section className="ml-worked">
        <h2>Worked example</h2>
        <Prose>{step.worked.ask}</Prose><Working steps={step.worked.steps} />
        {step.worked.more && <><Prose>{step.worked.more.ask}</Prose><Working steps={step.worked.more.steps} /></>}
      </section>
      <h2>Your turn</h2>
      {step.problems.map((kind, i) => <Practice key={kind} kind={kind} make={lesson.kinds[kind].make} title={step.problems.length > 1 ? `Problem ${i + 1} of ${step.problems.length}` : 'Problem'} done={progress.practice[kind]} onDone={(k) => update(p => ({ ...p, practice: { ...p.practice, [k]: true } }))} />)}
      <details className="ml-other"><summary>Still not clear? Read it explained another way</summary><Prose>{step.again}</Prose></details>
      <LookBack lessons={LESSONS.slice(0, LESSONS.indexOf(lesson) + 1)} index={number - 1} all={all} updateIn={updateIn} lookUp={lookUp} />
      <div className="ml-next">
        <button type="button" className={done ? 'ml-primary' : ''} onClick={next.go}>Next: {next.title}</button>
        {!done && <span className="ml-note">{step.code ? 'Finish the program, and solve' : 'Solve'} {step.problems.length > 1 ? 'both problems' : 'the problem'} without help before you go on. The next step builds on it.</span>}
      </div>
    </>
  )
  return step.code
    ? <Program lesson={lesson} step={step} progress={progress} update={update} intro={intro} practice={practice} />
    : <>{intro}{practice}</>
}

/** What the lesson leaves you with, and the way on. */
const End = ({ lesson, following, open }) => (
  <section className="ml-again"><h2>The end of the lesson</h2><Prose>{lesson.done}</Prose>
    {following && <div className="ml-next"><button type="button" className="ml-primary" onClick={() => open(following.id)}>Go to {nameOf(following)}</button></div>}
  </section>
)

export default function ModellingLab() {
  const [openId, setOpenId] = useState(readOpen)
  const lesson = LESSONS.find(l => l.id === openId) ?? LESSONS[0]
  const previous = LESSONS[LESSONS.indexOf(lesson) - 1], following = LESSONS[LESSONS.indexOf(lesson) + 1]
  const [all, setAll] = useState(() => Object.fromEntries(LESSONS.map(l => [l.id, readProgress(l.id)])))
  const progress = all[lesson.id]
  const updateIn = (id) => (change) => setAll(a => ({ ...a, [id]: change(a[id]) }))
  const update = updateIn(lesson.id)
  const saved = useRef(all)
  const [testing, setTesting] = useState(false)
  const [glossary, setGlossary] = useState(null) // null when closed, else { term }
  const [outline, setOutline] = useState(null)
  const [compact, setCompact] = useState(false)
  const lab = useRef(null)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width <= 920))
    observer.observe(lab.current)
    return () => observer.disconnect()
  }, [])
  const menu = useRef(null)
  const page = useRef(null)
  const kinds = kindsOf(lesson)
  const places = [
    ...lesson.steps.map(step => ({ id: step.id, group: step.part === 'model' ? 'Model it' : 'Learn', title: step.title, done: stepDone(step, progress) })),
    { id: 'set', group: 'Practise', title: 'Problem set', done: allDone(kinds, progress.set) },
    ...(previous ? [{ id: 'test', group: 'Practise', title: `Test on ${previous.title}`, done: allDone(kindsOf(previous), all[previous.id].test) }] : []),
    { id: 'review', group: 'Any time', title: 'Review', due: dueItems(LESSONS, all).length },
    { id: 'map', group: 'Any time', title: 'Course map' },
  ]
  const last = places.findIndex(place => place.id === progress.at)
  // A place that has gone, or a first visit: the first one that isn't done.
  const index = last >= 0 ? last : Math.max(0, places.findIndex(place => !place.done)), here = places[index]

  const coding = Boolean(lesson.steps[index]?.code)
  const showSteps = outline ?? !(coding || compact)
  const complete = places.slice(0, lesson.steps.length).filter(place => place.done).length
  // Only what changed, so that the lab open in another window keeps its own.
  useEffect(() => {
    for (const { id } of LESSONS) if (all[id] !== saved.current[id]) saveProgress(id, all[id])
    saved.current = all
  }, [all])
  const top = () => { setGlossary(null); page.current?.scrollTo?.(0, 0); page.current?.focus() }
  const open = (id, step) => { saveOpen(id); setOpenId(id); if (step) updateIn(id)(p => ({ ...p, at: step })); top() }
  const go = (id) => { setOutline(null); update(p => ({ ...p, at: id })); top() }

  const Icon = ICONS[lesson.id]
  const reached = [lesson, ...LESSONS.filter((l, i) => l !== lesson && (i < LESSONS.indexOf(lesson) || Object.keys(all[l.id].practice).length > 0))]
  const lookUp = (term) => setGlossary({ term })

  return (
    <div ref={lab} className="ml-lab" onKeyDown={event => {
      if (event.key === 'Escape' && showSteps && !glossary) {
        setOutline(false)
        menu.current?.focus()
      }
    }}>
      <div className="ml-toolbar">
        <button ref={menu} type="button" aria-expanded={showSteps} onClick={() => setOutline(!showSteps)}><ListTree size={17} /> Steps</button>
        <strong>{here.title}</strong>
        <div className="ml-progress">
          <progress aria-label="Lesson progress" value={complete} max={lesson.steps.length} />
          {complete} / {lesson.steps.length} complete
        </div>
        {!testing && <button type="button" aria-expanded={Boolean(glossary)} onClick={() => setGlossary(glossary ? null : {})}><BookOpen size={16} /> Glossary</button>}
      </div>
      <div className={coding ? 'ml-body coding' : 'ml-body'}>
        {showSteps && <>
          <nav className="ml-side" aria-label="Lesson steps">
            <header><Icon size={32} /><small>Modelling the Real World</small><strong>{lesson.title}</strong><span>{lesson.question}</span></header>
            <label className="ml-pick">Lesson<select value={lesson.id} disabled={testing} onChange={event => open(event.target.value)}>{LESSONS.map(l => <option key={l.id} value={l.id}>{nameOf(l)}</option>)}</select></label>
            <ol>
              {places.map((place, i) => (
                <li key={place.id}>{place.group !== places[i - 1]?.group && <span className="ml-group">{place.group}</span>}<button type="button" disabled={testing && place.id !== 'test'} aria-current={i === index ? 'step' : undefined} onClick={() => go(place.id)}>
                  <span className={`ml-mark${place.done ? ' ok' : ''}`}>{place.done ? '✓' : i < lesson.steps.length ? places.slice(0, i + 1).filter(p => p.group === place.group).length : '•'}</span>{place.title}{place.due > 0 && <span className="ml-due">{place.due} due</span>}{place.done && <span className="ml-sr"> (done)</span>}
                </button></li>
              ))}
            </ol>
            {testing && <p className="ml-note">The lesson is put away during the test.</p>}
          </nav>
          <button className="ml-shade" aria-label="Close steps" onClick={() => setOutline(false)} />
        </>}
        <main ref={page} tabIndex={-1}>
          <div className={`ml-page${coding ? ' wide' : ''}`} key={`${lesson.id}/${here.id}`}>
            {here.id === 'set' ? <><ProblemSet lesson={lesson} progress={progress} update={update} lookUp={lookUp} />{previous
              ? <div className="ml-next"><button type="button" className="ml-primary" onClick={() => go('test')}>Next: the test on {previous.title}</button></div>
              : <End lesson={lesson} following={following} open={open} />}</>
              : here.id === 'test' ? <><Test lesson={previous} progress={all[previous.id]} update={updateIn(previous.id)} running={testing} setRunning={setTesting} />{!testing && <End lesson={lesson} following={following} open={open} />}</>
              : here.id === 'map' ? <CourseMap current={lesson.id} all={all} open={(id) => { if (id === lesson.id) update(p => ({ ...p, at: null })); open(id) }} />
              : here.id === 'review' ? <Review lessons={LESSONS} all={all} updateIn={updateIn} lookUp={lookUp} />
                : <Step lesson={lesson} step={lesson.steps[index]} number={index + 1} all={all} updateIn={updateIn} lookUp={lookUp} next={{ title: places[index + 1].title, go: () => go(places[index + 1].id) }} />}
          </div>
        </main>
        {glossary && !testing && <Glossary lessons={reached} all={all} focus={glossary.term} onClose={() => { setGlossary(null); page.current?.focus() }} onStep={(step, id) => open(id, step)} />}
      </div>
    </div>
  )
}
