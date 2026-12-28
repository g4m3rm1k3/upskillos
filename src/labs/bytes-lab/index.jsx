// Bits and Bytes: what every bit stands for, from one switch to text, negative numbers and decimals. Every lesson stands
// alone; #/lab/bytes-lab?lesson=groups opens one, and ?inspect=é opens the look-up page on a character.
import { Binary, ScanSearch } from 'lucide-react'
import { useRef } from 'react'
import { useEntryLink } from '../../utils/entryLinks.js'
import { useLabSolved } from '../../hooks/useLabProgress.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import Markdown from '../qmaze-lab/Markdown.jsx'
import { LESSONS, PARTS } from './curriculum.js'
import { PLANNED, PLANNED_LESSONS } from './planned.js'
import { workOf } from './parseLesson.js'
import Ask from './Ask.jsx'
import Drill from './Drill.jsx'
import Task, { LAB } from './Task.jsx'
import Figure from './figures/index.jsx'
import Inspector from './Inspector.jsx'
import './style.css'

function Lesson({ lesson, isSolved, markSolved, onOpen }) {
  const next = LESSONS[LESSONS.findIndex(l => l.id === lesson.id) + 1]
  const work = workOf(lesson)
  const done = work.filter(isSolved).length
  return <article className="bb-page">
    <header>
      <p className="bb-eyebrow">{lesson.part} · about {lesson.minutes} minutes</p>
      <h1>{lesson.title}</h1>
      <dl><dt>You'll write</dt><dd>{lesson.makes}</dd><dt>You need to know</dt><dd>{lesson.need}</dd></dl>
      <div className="bb-progress">
        <progress value={done} max={work.length} aria-label="Lesson activities completed" />
        {done === work.length ? '✓ Lesson complete' : `${done} of ${work.length} activities complete`}
      </div>
    </header>
    {lesson.blocks.map((block, i) => {
      if (block.type === 'text') return <div key={i} className="bb-text"><Markdown>{block.text}</Markdown></div>
      if (block.type === 'figure') return <Figure key={i} {...block} />
      const id = `${lesson.id}:${block.id}`
      const shared = { solved: isSolved(id), onSolved: () => markSolved(id) }
      if (block.type === 'ask') return <Ask key={i} ask={block} {...shared} />
      if (block.type === 'drill') return <Drill key={i} id={block.id} {...shared} />
      return <Task key={i} id={block.id} lessonId={lesson.id} {...shared} />
    })}
    <footer>{next ? <button type="button" className="bb-primary" onClick={() => onOpen(next.id)}>Next: {next.title}</button> : <button type="button" onClick={() => onOpen(PLANNED_LESSONS[0].id)}>That is every lesson so far. See what comes next</button>}</footer>
  </article>
}

/** A lesson that isn't written yet: what it will teach, and nothing to solve. */
function Placeholder({ lesson, onOpen }) {
  const at = PLANNED_LESSONS.indexOf(lesson)
  const before = PLANNED_LESSONS[at - 1], after = PLANNED_LESSONS[at + 1]
  return <article className="bb-page">
    <header>
      <p className="bb-eyebrow">{lesson.part} · not written yet</p>
      <h1>{lesson.title}</h1>
      <dl><dt>It will teach</dt><dd>{lesson.teaches}</dd><dt>You'll make</dt><dd>{lesson.makes}</dd></dl>
    </header>
    <div className="bb-text"><p>This page holds the lesson's place, so you can see where the lab is going. It has no exercises yet and doesn't count towards your progress.</p></div>
    <footer>
      {before ? <button type="button" onClick={() => onOpen(before.id)}>◀ {before.title}</button> : <span />}
      {after && <button type="button" onClick={() => onOpen(after.id)}>{after.title} ▶</button>}
    </footer>
  </article>
}

export default function BytesLab() {
  const [place, setPlace] = useLocalStorage('bytes-lab-place', { page: LESSONS[0].id, character: 'é' })
  const { isSolved, markSolved } = useLabSolved(LAB)
  const main = useRef(null)
  const open = (page, character) => {
    setPlace({ page, character: character ?? place.character })
    main.current?.scrollTo?.({ top: 0 })
    main.current?.focus({ preventScroll: true })
  }
  useEntryLink(LAB, search => {
    const query = new URLSearchParams(search)
    const character = [...(query.get('inspect') ?? '')][0]
    if (character) open('inspect', character)
    else if ([...LESSONS, ...PLANNED_LESSONS].some(l => l.id === query.get('lesson'))) open(query.get('lesson'))
  })
  const doneOf = lesson => workOf(lesson).filter(isSolved).length
  const isDone = lesson => doneOf(lesson) === workOf(lesson).length
  const lesson = LESSONS.find(l => l.id === place.page) ?? LESSONS[0]
  const planned = PLANNED_LESSONS.find(l => l.id === place.page)
  const inspecting = place.page === 'inspect'
  return <div className="bb-lab">
    <aside aria-label="Lessons">
      <h2><Binary size={25} aria-hidden="true" />Bits and Bytes</h2>
      <p>{LESSONS.filter(isDone).length} of {LESSONS.length} lessons complete. Start anywhere.</p>
      <button type="button" className="bb-inspect" aria-current={inspecting ? 'page' : undefined} onClick={() => open('inspect')}><ScanSearch size={20} aria-hidden="true" /><strong>What does this bit stand for?</strong><small>Take any character or byte apart</small></button>
      {PARTS.map(part => <section key={part.id}><h3>{part.title}</h3><p>{part.blurb}</p>
        <ol>{part.lessons.map(l => <li key={l.id}><button type="button" aria-current={!inspecting && !planned && l.id === lesson.id ? 'page' : undefined} onClick={() => open(l.id)}><span>{l.title}</span><small className={isDone(l) ? 'ok' : ''}>{isDone(l) ? '✓' : `${doneOf(l)}/${workOf(l).length}`}</small></button></li>)}</ol></section>)}
      <section className="bb-planned"><h3>Coming next</h3><p>Not written yet. Open a part to see its lessons.</p>
        {PLANNED.map(part => <details key={part.id} open={part.lessons.includes(planned) || undefined}><summary>{part.title} <small>{part.lessons.length}</small></summary><p>{part.blurb}</p>
          <ol>{part.lessons.map(l => <li key={l.id}><button type="button" aria-current={l === planned ? 'page' : undefined} onClick={() => open(l.id)}><span>{l.title}</span><small>soon</small></button></li>)}</ol></details>)}</section>
    </aside>
    <main ref={main} tabIndex={-1}>{inspecting ? <Inspector character={place.character} /> : planned ? <Placeholder lesson={planned} onOpen={open} /> : <Lesson key={lesson.id} lesson={lesson} isSolved={isSolved} markSolved={markSolved} onOpen={open} />}</main>
  </div>
}
