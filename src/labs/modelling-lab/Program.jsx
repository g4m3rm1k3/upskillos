import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Prose } from './Problem.jsx'
import { allDone } from './progress.js'
import { runProgram } from './python.js'

const PyEditor = lazy(() => import('../statistics-lab/Code.jsx').then(code => ({ default: code.PyEditor })))

/** What the last run drew and printed. */
function Output({ result, running }) {
  if (running) return <div className="ml-out" aria-busy="true"><p className="ml-note">Running… The first time, Python and its drawing library have to load, which can take a while.</p></div>
  if (!result) return <div className="ml-out"><p className="ml-note">What your program draws and prints appears here.</p></div>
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
export function Program({ step, progress, update }) {
  const tasks = step.code
  const first = tasks.findIndex(task => !progress.coded[task.id])
  const [at, setAt] = useState(first < 0 ? tasks.length : first)
  const [result, setResult] = useState(null)
  const [running, setRunning] = useState(false)
  const [help, setHelp] = useState(0)
  const heading = useRef(null), moved = useRef(false), here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  useEffect(() => { if (moved.current) { heading.current?.focus(); heading.current?.scrollIntoView?.({ block: 'start' }) } }, [at])

  const task = tasks[at], right = result?.grade?.right
  const write = (program) => update(p => ({ ...p, program }))
  const run = async () => {
    if (running) return
    setRunning(true)
    const answer = await runProgram(progress.program, task)
    if (!here.current) return
    setRunning(false); setResult(answer)
    if (answer.grade?.right) update(p => ({ ...p, coded: { ...p.coded, [task.id]: true } }))
  }
  const next = () => { moved.current = true; setAt(at + 1); setHelp(0); setResult(r => ({ ...r, grade: undefined })) }

  return (
    <section className="ml-program" aria-label="Your program">
      {at > 0 && <div className="ml-passed">{tasks.slice(0, at).map(t => (
        <details key={t.id}><summary><strong>✓</strong> {t.title}</summary><Prose>{t.teach}</Prose><Prose>{`**You did:** ${t.ask}`}</Prose></details>
      ))}</div>}
      {task ? <>
        <p className="ml-place">Your program · {at + 1} of {tasks.length}</p>
        <h2 ref={heading} tabIndex={-1}>{task.title}</h2>
        <Prose>{task.teach}</Prose>
        <div className="ml-ask"><strong>Now you</strong><Prose>{task.ask}</Prose></div>
      </> : <>
        <h2 ref={heading} tabIndex={-1}>{allDone(tasks.map(t => t.id), progress.coded) ? 'This part of your program works' : 'Your program'}</h2>
        <Prose>{'It stays here, and it\'s yours to play with. Change a number, run it, and see what happens. The next part goes on from it.'}</Prose>
      </>}
      <div className="ml-bench">
        <div>
          <Suspense fallback={<div className="ml-out"><p className="ml-note">Opening the editor…</p></div>}>
            <PyEditor label="bottle.py" code={progress.program} onChange={write} onRun={run} disabled={running} />
          </Suspense>
          <div className="ml-tools">
            <button type="button" className={right ? '' : 'ml-primary'} disabled={running} onClick={run}>{running ? 'Running…' : '▶ Run'}</button>
            {task && !right && help === 0 && <button type="button" onClick={() => setHelp(1)}>I&apos;m stuck: a hint</button>}
            {task && !right && help === 1 && <button type="button" onClick={() => setHelp(2)}>Show me the lines</button>}
          </div>
        </div>
        <div><Output result={result} running={running} /></div>
      </div>
      <div role="status">
        {result?.grade && !running && <div className={`ml-say ${right ? 'ok' : 'bad'}`}><Prose>{result.grade.say}</Prose></div>}
      </div>
      {task && right && !running && <div className="ml-next"><button type="button" className="ml-primary" onClick={next}>{at + 1 < tasks.length ? `Next: ${tasks[at + 1].title}` : 'Done with this part'}</button></div>}
      {task && !right && help > 0 && <div className="ml-ask"><strong>Hint</strong><Prose>{task.hint}</Prose>
        {help > 1 && <>
          <Prose>{`These are the lines. Type them in, and say to yourself what each one does.\n\n~~~python\n${task.lines}\n~~~`}</Prose>
          <p className="ml-note">Has your program become a tangle, or did you start in the middle? Then you can swap it for a working one that includes this task.</p>
          <button type="button" onClick={() => { write(task.program); setResult(null) }}>Replace my program with a working one</button>
        </>}
      </div>}
    </section>
  )
}
