import { ChartNoAxesCombined, Maximize2, Minimize2, Terminal } from 'lucide-react'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Prose } from './Problem.jsx'
import { allDone } from './progress.js'
import { runProgram } from './python.js'

const PyEditor = lazy(() => import('../statistics-lab/Code.jsx').then(code => ({ default: code.PyEditor })))

/** What the last run drew and printed. */
function Output({ result, running, file }) {
  if (running) return <div className="ml-out" aria-busy="true"><p className="ml-note">Running… The first time, Python and its drawing library have to load, which can take a while.</p></div>
  if (!result) return <div className="ml-empty"><ChartNoAxesCombined size={36} /><strong>Ready to run</strong><p>Run {file} to see graphs and printed values here.</p></div>
  return (
    <div className="ml-out">
      {result.error && <><pre className="bad" aria-label="Python error">{result.error.trimEnd()}</pre>{result.plain && <Prose>{result.plain}</Prose>}</>}
      {result.figures.map((png, i) => <img key={i} src={`data:image/png;base64,${png}`} alt={result.alts?.[i] || 'Your graph'} />)}
      {result.output && <pre aria-label="Printed">{result.output.trimEnd()}</pre>}
      {!result.error && !result.output && result.figures.length === 0 && <p className="ml-note">Your program ran. It drew nothing and printed nothing.</p>}
    </div>
  )
}

/**
 * The learner's own program, grown one task at a time. The same file goes on from step to step.
 * Each task first shows its new Python on another example, and is checked by running the program.
 */
export function Program({ step, progress, update, intro, practice, file }) {
  const [expanded, setExpanded] = useState(false)
  const [guide, setGuide] = useState(true)
  const [section, setSection] = useState('Lesson')
  const reading = useRef(null)
  const lesson = useRef(null), exercise = useRef(null), hintBox = useRef(null), output = useRef(null)
  const taskStart = useRef(null)
  const trackSection = () => {
    const top = reading.current.getBoundingClientRect().top + 48
    setSection(exercise.current.getBoundingClientRect().top <= top ? 'Practice'
      : taskStart.current.getBoundingClientRect().top <= top ? 'Task' : 'Lesson')
  }
  const jump = ref => {
    ref.current?.focus({ preventScroll: true })
    const pane = reading.current
    if (pane && ref.current) pane.scrollTop += ref.current.getBoundingClientRect().top - pane.getBoundingClientRect().top - 20
  }
  const tasks = step.code
  const first = tasks.findIndex(task => !progress.coded[task.id])
  const [at, setAt] = useState(first < 0 ? tasks.length : first)
  const [result, setResult] = useState(null)
  const [running, setRunning] = useState(false)
  const [help, setHelp] = useState(0)
  useEffect(() => { if (help) jump(hintBox) }, [help])
  // Show what this task is about: `look` is the number of a graph, from 0, or 'printed'.
  useEffect(() => {
    const pane = output.current, look = result?.error || running ? null : result?.look
    if (!pane) return
    const target = look === 'printed' ? pane.querySelector('pre') : pane.querySelectorAll('img')[look]
    const show = () => { pane.scrollTop = target ? target.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 8 : 0 }
    show()
    // Graphs get their height only once they're decoded.
    const graphs = [...pane.querySelectorAll('img')].filter(img => !img.complete)
    graphs.forEach(img => img.addEventListener('load', show, { once: true }))
    return () => graphs.forEach(img => img.removeEventListener('load', show))
  }, [result, running])
  const moved = useRef(first > 0), here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  useEffect(() => { if (moved.current) jump(taskStart) }, [at])

  const task = tasks[at], right = result?.grade?.right
  const write = (program) => update(p => ({ ...p, program }))
  const run = async () => {
    if (running) return
    setRunning(true)
    const answer = await runProgram(progress.program, task)
    if (!here.current) return
    setRunning(false); setResult({ ...answer, look: task?.look })
    if (answer.grade?.right) update(p => ({ ...p, coded: { ...p.coded, [task.id]: true } }))
  }
  const next = () => { setGuide(true); setExpanded(false); moved.current = true; setAt(at + 1); setHelp(0); setResult(r => ({ ...r, grade: undefined })) }

  return (
    <section className="ml-program" aria-label="Your program">
      <div className="ml-guide" hidden={!guide || expanded}>
        <div className="ml-strip">
          {Object.entries({ Lesson: lesson, Task: taskStart, Practice: exercise }).map(([name, target]) => (
            <button key={name} aria-current={section === name ? 'location' : undefined} onClick={() => jump(target)}>{name}</button>
          ))}
        </div>
        <div ref={reading} onScroll={trackSection} className="ml-reading">
          <div ref={lesson} tabIndex={-1}>{intro}</div>
          {at > 0 && <div className="ml-passed">{tasks.slice(0, at).map(t => (
            <details key={t.id}><summary><strong>✓</strong> {t.title}</summary><Prose>{t.teach}</Prose><Prose>{`**You did:** ${t.ask}`}</Prose></details>
          ))}</div>}
          <div ref={taskStart} tabIndex={-1} className="ml-task">
            {task ? <>
              <p className="ml-place">Your program · {at + 1} of {tasks.length}</p>
              <h2>{task.title}</h2>
              <Prose>{task.teach}</Prose>
              <div className="ml-ask"><strong>Now you</strong><Prose>{task.ask}</Prose></div>
            </> : <>
              <h2>{allDone(tasks.map(t => t.id), progress.coded) ? 'This part of your program works' : 'Your program'}</h2>
              <Prose>{'It stays here, and it\'s yours to play with. Change a number, run it, and see what happens. The next part goes on from it.'}</Prose>
            </>}
            {task && !right && help === 0 && <button type="button" onClick={() => setHelp(1)}>I&apos;m stuck: a hint</button>}
            {task && !right && help === 1 && <button type="button" onClick={() => setHelp(2)}>Show me the lines</button>}
            <div ref={hintBox} tabIndex={-1}>
              {task && !right && help > 0 && <div className="ml-ask"><strong>Hint</strong><Prose>{task.hint}</Prose>
                {help > 1 && <>
                  <Prose>{`These are the lines. Type them in, and say to yourself what each one does.\n\n~~~python\n${task.lines}\n~~~`}</Prose>
                  <p className="ml-note">Has your program become a tangle, or did you start in the middle? Then you can swap it for a working one that includes this task.</p>
                  <button type="button" onClick={() => { write(task.program); setResult(null) }}>Replace my program with a working one</button>
                </>}
              </div>}
            </div>
          </div>
          <div ref={exercise} tabIndex={-1}>{practice}</div>
        </div>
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
        <div className="ml-output-scroll" ref={output} tabIndex={0} role="region" aria-label="Python output">
          <Output result={result} running={running} file={file} />
        </div>
        <div role="status">
          {result?.grade && !running && <div className={right ? 'ml-say ok' : 'ml-say bad'}><Prose>{result.grade.say}</Prose></div>}
          {task && right && !running && <button type="button" className="ml-primary" onClick={next}>{at + 1 < tasks.length ? `Next: ${tasks[at + 1].title}` : 'Done with this part'}</button>}
        </div>
      </div>
    </section>
  )
}
