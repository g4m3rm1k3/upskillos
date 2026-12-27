// From Codes Up: understand computers from the bottom up by building every layer in JavaScript.
// Three panes: the course | the lesson (whiteboard, widget, code to type, flow chart, turn, quiz) | the
// learner's project (a file per stage) with its checks and console. Plan and rules: docs/plans/from-codes-up-plan.md.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useEntryLink } from '../../utils/entryLinks.js'
import { grade, loadFunctions } from '../grapher-lab/runner-core.js'
import { runInSandbox } from '../grapher-lab/sandbox.js'
import { STAGES, STEPS, functionNames, referenceAfter } from './curriculum.js'
import { fingerprint, joinFiles, referenceFiles } from './project.js'
import { useLabStore } from './store.js'
import Practice from './Practice.jsx'
import { SKILLS } from './practice.js'
import Lesson from './Lesson.jsx'
import Workbench from './Workbench.jsx'
import Trace from './Trace.jsx'
import MyComputer from './MyComputer.jsx'
import BreakIt from './BreakIt.jsx'
import { FAULTS } from './faults.js'
import { CHALLENGES } from './computer.js'
import './lab.css'

const pad = n => String(n).padStart(2, '0')

/**
 * The functions a lesson's widget calls: the learner's whenever their project, as it is now, passes this
 * lesson's checks. The code that passed is trusted at once; any other code is checked first in the sandbox
 * (a worker that is stopped after three seconds), so a later edit elsewhere in the file doesn't send an
 * earlier widget back to the lab's code, and a loop in unchecked code can't hang the page.
 */
function useWidgetFunctions(step, index, files, passedPrint) {
  const mine = useMemo(() => joinFiles(files), [files])
  const [verified, setVerified] = useState(null)
  const print = useMemo(() => mine.error ? null : fingerprint(mine.source), [mine])
  const trusted = Boolean(print) && (print === passedPrint || print === verified)
  useEffect(() => {
    if (mine.error || trusted) return undefined
    let live = true
    const timer = setTimeout(async () => {
      const response = await runInSandbox({ 'project.js': mine.source }, step.checks.map(c => c.call))
      const ok = !response.error && step.checks.every((c, i) => grade(c, response.results?.[i]))
      if (live && ok) setVerified(print)
    }, 500)
    return () => { live = false; clearTimeout(timer) }
  }, [mine, print, trusted, step])
  return useMemo(() => {
    const reference = referenceAfter(index)
    const names = functionNames(reference)
    if (trusted) {
      try { return { fns: loadFunctions(mine.source, names), onLearner: true } } catch { /* fall back to the lab's code */ }
    }
    return { fns: loadFunctions(reference, names), onLearner: false }
  }, [index, mine, trusted])
}

export default function FromCodesUp() {
  const colors = useThemeColors()
  const { pushNow } = useAuth() ?? {}
  const { work, setWork, progress, markPassed, markDone } = useLabStore()
  const scroller = useRef(null)
  const mainRef = useRef(null)
  // A choice in the sidebar takes keyboard focus to the page it opened, so the next Tab is inside that page
  // and not 25 stops further down the sidebar.
  const toMain = () => requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }))
  const page = ['trace', 'computer', 'faults', 'practice'].includes(work.current) ? work.current : null
  const tracing = page !== null
  const step = STEPS.find(s => s.id === (tracing ? work.lastStep : work.current)) ?? STEPS[0]
  const index = STEPS.indexOf(step)
  const { fns, onLearner } = useWidgetFunctions(step, index, work.files, work.passed[step.id])
  const doneCount = STEPS.filter(s => progress[s.id]).length

  const go = target => { setWork(w => ({ ...w, current: target.id })); scroller.current?.scrollTo?.({ top: 0 }) }
  const openPage = name => setWork(w => ({ ...w, current: name, lastStep: ['trace', 'computer', 'faults', 'practice'].includes(w.current) ? w.lastStep : w.current }))
  useEntryLink('from-codes-up', search => {
    const query = new URLSearchParams(search)
    const target = STEPS.find(s => s.id === query.get('step'))
    if (target) go(target)
    // ?practice=hex opens the Practice page on that drill.
    const drill = SKILLS.find(s => s.id === query.get('practice'))
    if (drill) { setWork(w => ({ ...w, practice: { ...w.practice, tab: 'drills', skill: drill.id } })); openPage('practice') }
  })
  const onPass = () => {
    const mine = joinFiles(work.files)
    if (mine.source) markPassed(step.id, mine.source, `${step.num} ${step.title}`)
    pushNow?.()
  }
  const startEmpty = index === 0
  const onReset = () => setWork(w => ({ ...w, files: referenceFiles(index, { before: true }) }))
  const next = STEPS[index + 1]

  return <div className={`fcu-lab ${colors.dark ? 'fcu-dark' : ''}`}>
    <aside className="fcu-sidebar" aria-label="Course">
      <button type="button" className="fcu-skip" onClick={() => mainRef.current?.focus()}>Skip to the page</button>
      <div className="fcu-brand"><span className="fcu-brand-mark" aria-hidden="true">·−·</span><div>From Codes Up<small>Build a computer, layer by layer</small></div></div>
      <div className="fcu-progress"><strong>{doneCount} / {STEPS.length}</strong> lessons passed<div className="fcu-bar"><i style={{ width: `${(100 * doneCount) / STEPS.length}%` }} /></div></div>
      <button type="button" className={`fcu-trace-open ${page === 'trace' ? 'fcu-on' : ''}`} aria-current={page === 'trace' ? 'page' : undefined} onClick={() => { openPage('trace'); toMain() }}>
        <b>↓ Follow 5 + 3 down</b><small>{work.trace?.finished ? '✓ followed to the relays' : 'One line of code, through every layer you built'}</small>
      </button>
      <button type="button" className={`fcu-trace-open ${page === 'computer' ? 'fcu-on' : ''}`} aria-current={page === 'computer' ? 'page' : undefined} onClick={() => { openPage('computer'); toMain() }}>
        <b>▣ My Computer</b><small>Run your own programs on your machine · {CHALLENGES.filter(c => progress[c.id]).length}/{CHALLENGES.length} programs solved</small>
      </button>
      <button type="button" className={`fcu-trace-open ${page === 'faults' ? 'fcu-on' : ''}`} aria-current={page === 'faults' ? 'page' : undefined} onClick={() => { openPage('faults'); toMain() }}>
        <b>⚒ Break it, fix it</b><small>Find a planted fault from the outside · {FAULTS.filter(f => progress[f.id]).length}/{FAULTS.length} repaired</small>
      </button>
      <button type="button" className={`fcu-trace-open ${page === 'practice' ? 'fcu-on' : ''}`} aria-current={page === 'practice' ? 'page' : undefined} onClick={() => { openPage('practice'); toMain() }}>
        <b>✎ Practice</b><small>Fresh questions, rebuilds and fewest gates · {SKILLS.filter(sk => work.practice?.skills?.[sk.id]?.mastered).length}/{SKILLS.length} skills mastered</small>
      </button>
      <nav>{STAGES.map(stage => <details key={stage.id} className="fcu-stage" open={stage.steps.includes(step) || undefined}>
        <summary><span>{stage.title}</span><span className="fcu-stage-count">{stage.steps.filter(s => progress[s.id]).length}/{stage.steps.length}</span></summary>
        <p className="fcu-stage-q">{stage.question}</p>
        <ol>{stage.steps.map(s => <li key={s.id}><button type="button" aria-current={!tracing && s.id === step.id ? 'step' : undefined} onClick={() => { go(s); toMain() }}>
          <span className={progress[s.id] ? 'fcu-status fcu-complete' : 'fcu-status'}>{progress[s.id] ? '✓' : s.num}</span><span>{s.title}</span>
        </button></li>)}</ol>
      </details>)}
        <p className="fcu-coming">That is the whole course, from a lamp to invention. From here, pick a claim nobody has tested and find out.</p>
      </nav>
    </aside>
    <main className="fcu-main" ref={mainRef} tabIndex={-1} aria-label={page === 'practice' ? 'Practice' : page === 'computer' ? 'My Computer' : page === 'faults' ? 'Break it, fix it' : tracing ? 'Follow 5 + 3 down' : `Lesson ${step.num}: ${step.title}`}>
      <header className="fcu-topbar">
        <span className="fcu-crumb">{page === 'practice' ? <>Practice</> : page === 'computer' ? <>My Computer</> : page === 'faults' ? <>Break it, fix it</> : tracing ? <>Follow it down <b>›</b> out = {work.trace?.a ?? 5} + {work.trace?.b ?? 3}</> : <>{step.stage} <b>›</b> {step.num} {step.title}</>}</span>
        {tracing ? <span className="fcu-nav"><button type="button" onClick={() => go(step)}>← Back to {step.num}</button></span> : <span className="fcu-nav"><button type="button" disabled={index === 0} onClick={() => go(STEPS[index - 1])}>← Previous</button><button type="button" className="fcu-primary" disabled={!next} onClick={() => go(next)}>Next →</button></span>}
      </header>
      {page === 'practice' ? <div className="fcu-scroll fcu-trace-page"><Practice practice={work.practice} setPractice={f => setWork(w => ({ ...w, practice: typeof f === 'function' ? f(w.practice ?? {}) : f }))} progress={progress} onGo={go} onComputer={() => openPage('computer')} dark={colors.dark} markDone={id => { markDone(id); setTimeout(() => pushNow?.(), 300) }} /></div> :
      page === 'faults' ? <div className="fcu-scroll fcu-trace-page"><BreakIt files={work.files} faults={work.faults} setFaults={faults => setWork(w => ({ ...w, faults }))} progress={progress} dark={colors.dark} markDone={id => { markDone(id); setTimeout(() => pushNow?.(), 300) }} /></div> :
      page === 'computer' ? <div className="fcu-scroll fcu-trace-page"><MyComputer files={work.files} computer={work.computer} setComputer={computer => setWork(w => ({ ...w, computer }))} progress={progress} markDone={(id, detail) => { markDone(id, detail); setTimeout(() => pushNow?.(), 300) }} /></div> :
      tracing ? <div className="fcu-scroll fcu-trace-page"><Trace files={work.files} trace={work.trace} setTrace={trace => setWork(w => ({ ...w, trace }))} onGo={go} /></div> :
      <div className="fcu-panes">
        <div className="fcu-scroll" ref={scroller}>
          <Lesson key={step.id} step={step} index={index} count={STEPS.length} passed={Boolean(progress[step.id])} file={Object.values(work.files).join('\n')} fns={fns} onLearner={onLearner}
            maths={work.maths?.[step.id]} setMaths={value => setWork(w => ({ ...w, maths: { ...w.maths, [step.id]: value } }))}
            onMathsFound={() => { markDone(`maths:${step.id}`); setTimeout(() => pushNow?.(), 300) }}
            saved={work.quiz[step.id]} setSaved={(qi, oi) => setWork(w => ({ ...w, quiz: { ...w.quiz, [step.id]: { ...w.quiz[step.id], [qi]: [...(w.quiz[step.id]?.[qi] ?? []).filter(p => p !== oi), oi] } } }))}
            walk={work.walk?.[step.id]} setWalk={value => setWork(w => ({ ...w, walk: { ...w.walk, [step.id]: value } }))}
            tries={work.tries?.[step.id] ?? 0} onNext={next ? () => go(next) : null} nextTitle={next?.title} />
          <footer className="fcu-footer"><button type="button" disabled={index === 0} onClick={() => go(STEPS[index - 1])}>← Previous lesson</button><span>{pad(index + 1)} of {pad(STEPS.length)}</span><button type="button" className="fcu-primary" disabled={!next} onClick={() => go(next)}>Next lesson →</button></footer>
        </div>
        <Workbench step={step} files={work.files} setFile={(name, text) => setWork(w => ({ ...w, files: { ...w.files, [name]: text } }))}
          replaceFiles={files => setWork(w => ({ ...w, files }))} checkpoints={work.checkpoints} onGo={go}
          dark={colors.dark} onPass={onPass} onReset={onReset}
          onFail={() => setWork(w => ({ ...w, tries: { ...w.tries, [step.id]: (w.tries?.[step.id] ?? 0) + 1 } }))}
          resetLabel={startEmpty ? 'Empty every file' : `Reset to the start of ${step.num}`} />
      </div>}
    </main>
  </div>
}
