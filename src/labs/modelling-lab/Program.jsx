import { ChartNoAxesCombined, Maximize2, Minimize2, Terminal } from 'lucide-react'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Prose } from './Problem.jsx'
import { clearPlaces, markPlaces, placeOf } from './places.js'
import { allDone } from './progress.js'
import { runProgram } from './python.js'

// Goes up when places.js marks in another way, so that a program marked in the old way is marked again.
const MARKS = 'v2:'
const PyEditor = lazy(() => import('../statistics-lab/Code.jsx').then(code => ({ default: code.PyEditor })))

/** What the last run drew and printed. What the task is about comes first: `look` is the number of a graph, from 0, or 'printed'. */
function Output({ result, running, file }) {
  if (running) return <div className="ml-out" aria-busy="true"><p className="ml-note">Running… The first time, Python and its drawing library have to load, which can take a while.</p></div>
  if (!result) return <div className="ml-empty"><ChartNoAxesCombined size={36} /><strong>Ready to run</strong><p>Run {file} to see graphs and printed values here.</p></div>
  const many = result.figures.length > 1
  const graphs = result.figures.map((png, i) => ({ id: i, name: many ? `Graph ${i + 1} of ${result.figures.length}` : 'Graph', show: <img src={`data:image/png;base64,${png}`} alt={result.alts?.[i] || 'Your graph'} /> }))
  const parts = [...graphs, ...(result.output ? [{ id: 'printed', name: 'Printed', show: <pre aria-label="Printed">{result.output.trimEnd()}</pre> }] : [])]
  parts.sort((a, b) => (b.id === result.look) - (a.id === result.look))
  return (
    <div className="ml-out">
      {result.error && <>{result.plain && <Prose>{result.plain}</Prose>}<pre className="bad" aria-label="Python error">{result.error.trimEnd()}</pre></>}
      {parts.map(part => <section key={part.id}><h3>{part.name}</h3>{part.show}</section>)}
      {!result.error && parts.length === 0 && <p className="ml-note">Your program ran. It drew nothing and printed nothing.</p>}
    </div>
  )
}

/** The new Python of a task. Its code is always about something else, so it says that it's only an example. */
const Teach = ({ text }) => text.split(/(~~~python\n[\s\S]*?~~~)/).filter(part => part.trim()).map((part, i) => (part.startsWith('~~~')
  ? <figure key={i} className="ml-example"><figcaption><strong>Example</strong> Read it. Don&apos;t type it.</figcaption><Prose>{part}</Prose></figure>
  : <Prose key={i}>{part}</Prose>))

/**
 * The learner's own program, grown one task at a time. The same file goes on from step to step.
 * A step of the lesson is a row of pages: read, then its tasks beside the editor, then the practice.
 * Comments in the program show where the lines of a task go (places.js).
 */
export function Program({ lesson, step, progress, update, intro, practice }) {
  const { file } = lesson, tasks = step.code
  const [expanded, setExpanded] = useState(false)
  const [guide, setGuide] = useState(true)
  const first = tasks.findIndex(task => !progress.coded[task.id])
  const [at, setAt] = useState(first < 0 ? 'practice' : first === 0 ? 'read' : first)
  const [result, setResult] = useState(null)
  const [running, setRunning] = useState(false)
  const [help, setHelp] = useState(0)
  const [swapped, setSwapped] = useState(false)
  const reading = useRef(null), work = useRef(null), hintBox = useRef(null), sheet = useRef(null), pages = useRef(null)
  const jump = ref => {
    ref.current?.focus({ preventScroll: true })
    const pane = reading.current
    if (pane && ref.current) pane.scrollTop += ref.current.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12
  }
  useEffect(() => { if (help) jump(hintBox) }, [help])
  const here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])

  const task = tasks[at], passed = task && progress.coded[task.id]
  // An earlier task can't be checked any more: later ones have changed the program.
  const all = lesson.steps.flatMap(s => s.code ?? [])
  const current = task && !all.slice(all.indexOf(task) + 1).some(t => progress.coded[t.id])
  useEffect(() => {
    if (task && !passed) update(p => (p.placed === MARKS + task.id ? p : { ...p, placed: MARKS + task.id, program: markPlaces(p.program, task) }))
  }, [task]) // eslint-disable-line react-hooks/exhaustive-deps

  const write = (program) => update(p => ({ ...p, program }))
  const run = async () => {
    if (running) return
    setRunning(true)
    const answer = await runProgram(progress.program, current ? { ...task, earlier: all.slice(0, all.indexOf(task)).map(t => t.teach).join('\n') } : undefined)
    if (!here.current) return
    setRunning(false); setResult({ ...answer, look: task?.look })
    if (answer.grade?.right) update(p => ({ ...p, coded: { ...p.coded, [task.id]: true } }))
  }
  const turn = (page) => {
    if (passed) update(p => ({ ...p, program: clearPlaces(p.program) }))
    setGuide(true); setExpanded(false); setHelp(0); setSwapped(false); setAt(page)
    setResult(r => r && { ...r, grade: undefined })
    pages.current?.focus()
  }
  useEffect(() => { for (const pane of [reading, sheet]) pane.current?.scrollTo?.(0, 0) }, [at])
  const right = result?.grade?.right
  const onward = task && (at + 1 < tasks.length
    ? <button type="button" className="ml-primary" onClick={() => turn(at + 1)}>Next: {tasks[at + 1].title}</button>
    : <button type="button" className="ml-primary" onClick={() => turn('practice')}>Next: Practice</button>)
  const open = first < 0 ? tasks.length : first
  const practised = allDone(step.problems, progress.practice)

  return (
    <div className="ml-work">
      <nav ref={pages} tabIndex={-1} className="ml-stages" aria-label="Pages of this step">
        <button type="button" aria-current={at === 'read' ? 'page' : undefined} onClick={() => turn('read')}>Read</button>
        <span>Program</span>
        {tasks.map((t, i) => (
          <button key={t.id} type="button" aria-current={at === i ? 'page' : undefined} disabled={i > open} title={t.title} aria-label={`Task ${i + 1}: ${t.title}${progress.coded[t.id] ? ' (done)' : ''}`} onClick={() => turn(i)}>
            <span className={progress.coded[t.id] ? 'ml-mark ok' : 'ml-mark'}>{progress.coded[t.id] ? '✓' : i + 1}</span>{at === i && t.title}
          </button>
        ))}
        <button type="button" aria-current={at === 'practice' ? 'page' : undefined} onClick={() => turn('practice')}>{practised && '✓ '}Practice</button>
      </nav>
      {!task && <div ref={sheet} className="ml-sheet"><div className="ml-page">
        {at === 'read'
          ? <>{intro}<div className="ml-next"><button type="button" className="ml-primary" onClick={() => turn(Math.min(open, tasks.length - 1))}>{open === 0 ? 'Now build it' : 'Back to your program'}</button></div></>
          : <><p className="ml-place">Practice · {step.title}</p><h1>Practice</h1>
            {open < tasks.length && <p className="ml-note">Your program isn&apos;t finished yet: {tasks.length - open} of {tasks.length} tasks to go. <button type="button" className="ml-link" onClick={() => turn(open)}>Go to it</button></p>}
            {practice}</>}
      </div></div>}
      <section className="ml-program" aria-label="Your program" hidden={!task}>
        <div className="ml-guide" hidden={!guide || expanded}>
          {task && <div ref={reading} className="ml-reading">
            <p className="ml-place">Task {at + 1} of {tasks.length}</p>
            <h1>{task.title}</h1>
            <button type="button" className="ml-link" onClick={() => jump(work)}>Skip to your task ↓</button>
            <Teach text={task.teach} />
            <section ref={work} tabIndex={-1} className="ml-ask" aria-label="Your task">
              <h2>Your task</h2>
              <Prose>{task.ask}</Prose>
              <ol>{task.steps.map((s, i) => {
                const line = !passed && placeOf(progress.program, i)
                return <li key={i}><div><Prose>{s.do ?? s}</Prose>{line > 0 && <span className="ml-line">{s.add ? 'below' : 'see'} line {line}</span>}</div></li>
              })}</ol>
              {!passed && (swapped
                ? <p className="ml-note"><strong>Your program is the working one now, with this task already in it.</strong> There's nothing to add. Read it, and press Run.</p>
                : <>
                  <p className="ml-note">Calculations go in the top half of your program, and everything that draws goes below them. The lines that begin with <code># ▼</code> show where to write. They disappear when you go on.</p>
                  <button type="button" className="ml-link" onClick={() => write(markPlaces(progress.program, task))}>{task.steps.some((s, i) => s.do && placeOf(progress.program, i)) ? 'Put my program in order, and mark the places again' : 'Mark the places in my program'}</button>
                </>)}
            </section>
            {!passed && help === 0 && <button type="button" onClick={() => setHelp(1)}>I&apos;m stuck: a hint</button>}
            {!passed && help === 1 && <button type="button" onClick={() => setHelp(2)}>Show me the lines</button>}
            <div ref={hintBox} tabIndex={-1}>
              {!passed && help > 0 && <div className="ml-hint"><strong>Hint</strong><Prose>{task.hint}</Prose>
                {help > 1 && <>
                  <Prose>{`These are the lines. Type them in, and say to yourself what each one does.\n\n~~~python\n${task.lines}\n~~~`}</Prose>
                  <p className="ml-note">Has your program become a tangle? Then you can swap it for a working one that includes this task.</p>
                  <button type="button" onClick={() => { write(task.program); setResult(null); setSwapped(true); jump(work) }}>Replace my program with a working one</button>
                </>}
              </div>}
            </div>
            {passed && !right && <div className="ml-next"><span className="ml-tag ok">✓ done</span>{onward}</div>}
          </div>}
        </div>
        <div className="ml-bench" hidden={expanded}>
          <div className="ml-strip">
            <button aria-expanded={guide} onClick={() => setGuide(!guide)}>{guide ? 'Hide guide' : 'Show guide'}</button>
            <button className="ml-primary" disabled={running} onClick={run}>{running ? 'Running…' : '▶ Run'}</button>
          </div>
          <div className="ml-editor">
            <Suspense fallback={<div className="ml-out"><p className="ml-note">Opening the editor…</p></div>}>
              <PyEditor fill label={file} code={progress.program} onChange={write} onRun={run} disabled={running} />
            </Suspense>
          </div>
        </div>
        <div className={expanded ? 'ml-results-pane expanded' : 'ml-results-pane'} onKeyDown={e => { if (e.key === 'Escape') setExpanded(false) }}>
          <div className="ml-strip">
            <strong><Terminal size={17} /> Output</strong>
            <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
              {expanded ? <><Minimize2 size={15} /> Restore</> : <><Maximize2 size={15} /> Expand</>}
            </button>
          </div>
          <div className="ml-output-scroll" key={running ? 'running' : 'done'} tabIndex={0} role="region" aria-label="Python output">
            <Output result={result} running={running} file={file} />
          </div>
          <div role="status">
            {result?.grade && !running && <div className={right ? 'ml-say ok' : 'ml-say bad'}><Prose>{result.grade.say}</Prose></div>}
            {right && !running && onward}
          </div>
        </div>
      </section>
    </div>
  )
}
