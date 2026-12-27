import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Search, Target } from 'lucide-react'
import { useProgress } from '../../hooks/useProgress.js'
import { openLookUp } from '../../components/desktop/lookUp.js'
import CodePane from '../../components/reference/style-a-page/CodePane.jsx'
import { Preview } from '../../components/reference/style-a-page/Preview.jsx'
import { LookUpButton, TipsDialog } from '../../components/reference/style-a-page/Tips.jsx'
import { BUTTON, FILES, FOCUS, MAIN_BUTTON, tabClass } from '../../components/reference/style-a-page/ui.jsx'
import { TOPICS } from './challenges.js'
import { checkTask, doneTasks } from './check.js'
import { runTests } from './runTests.js'
import './FrontendChallenges.css'

// Frontend Challenges, laid out like Practice: topics on the left, levels on top, then the task, the editor
// and the results. Learning how things work happens in the Style a Page reference, which opens beside it.
const STORE = 'frontend-challenges'
const EMPTY = { html: '', css: '', js: '' }
const NO_PARTS = { parts: [] }
const ignorePick = () => {}
const progressKey = topic => `frontend-challenges::${topic.id}`
const tabName = challenge => (challenge.level === 'Project' ? challenge.title : challenge.level)
const read = place => openLookUp('style-a-page', place)

function readSaved() {
  try { return JSON.parse(localStorage.getItem(STORE)) ?? {} } catch { return {} }
}

/** One task at a time: do it, look at what changed, then ask for the next. */
function GuidedTask({ challenge, files }) {
  const done = doneTasks(challenge, files)
  const first = done.indexOf(false)
  const [at, setAt] = useState(first)
  const [hint, setHint] = useState(false)
  const heading = useRef(null)
  const shownAt = useRef(at)
  useEffect(() => {
    if (shownAt.current !== at) heading.current?.focus()
    shownAt.current = at
  }, [at])
  if (at < 0) return <p ref={heading} tabIndex={-1} className="m-0 mt-2 font-semibold text-app-ok">✓ All {done.length} done. Press things, change values, and see what else you can make it do.</p>
  const task = challenge.tasks[at]
  const { note } = checkTask(task, files)
  return (
    <div className="mt-2 rounded-lg border border-app-line bg-app-panel p-3">
      <p ref={heading} tabIndex={-1} className="m-0 outline-none"><span className="text-app-muted">Task {at + 1} of {done.length} · {FILES[task.css ? 'css' : task.file][0]}</span><br /><b className="text-app-heading">{task.do}</b></p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {done[at] ? <>
          <span role="status" className="font-semibold text-app-ok">✓ That's it. Look at the preview. Is it what you expected?</span>
          <button key="next" type="button" className={MAIN_BUTTON} onClick={() => { setAt(first); setHint(false) }}>{first < 0 ? 'Finish' : 'Next task'}</button>
        </> : <>
          <button type="button" className={BUTTON} aria-expanded={hint} onClick={() => setHint(!hint)}>{hint ? 'Hide the hint' : 'Give me a hint'}</button>
          <button key="read" type="button" className={BUTTON} onClick={() => read(task.read)}>Read about it</button>
          <span role="status" className="text-app-muted">{note}</span>
        </>}
      </div>
      {hint && !done[at] && <p className="mb-0 mt-2">{task.hint}</p>}
    </div>
  )
}

export default function FrontendChallenges() {
  const { progress, markCheckpoint } = useProgress()
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState(TOPICS[0])
  const [challenge, setChallenge] = useState(TOPICS[0].challenges[0])
  const [tab, setTab] = useState('css')
  const [saved, setSaved] = useState(readSaved) // { [challenge id]: files, [id + '/checks']: ticked }
  const [results, setResults] = useState(null)
  const [running, setRunning] = useState(false)
  const [showGoal, setShowGoal] = useState(false)
  const [tip, setTip] = useState(null)
  const [attempt, setAttempt] = useState(0) // starts the guided tasks again after a reset

  const start = useMemo(() => ({ ...EMPTY, ...challenge.starter }), [challenge])
  const files = saved[challenge.id] ?? start
  const checksKey = `${challenge.id}/checks`
  const ticked = saved[checksKey] ?? []
  const finishedIn = item => progress[progressKey(item)]?.completedCheckpoints ?? []
  const goal = showGoal && challenge.target

  const words = query.trim().toLowerCase()
  const matches = TOPICS.filter(item => [item.title, ...item.challenges.flatMap(c => [c.title, c.brief, c.level])].join(' ').toLowerCase().includes(words))

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(saved)) } catch { /* storage full or blocked: work lasts until the window closes */ }
  }, [saved])

  const complete = () => markCheckpoint(progressKey(topic), challenge.id)
  function open(nextTopic, nextChallenge) {
    setTopic(nextTopic)
    setChallenge(nextChallenge)
    setTab(nextChallenge.starter && nextChallenge.level !== 'Project' ? 'css' : 'html')
    setResults(null)
    setShowGoal(false)
  }
  function type(code) {
    const next = { ...files, [tab]: code }
    setSaved(all => ({ ...all, [challenge.id]: next }))
    setResults(null)
    if (challenge.tasks && doneTasks(challenge, next).every(Boolean)) complete()
  }
  function reset() {
    if (!window.confirm('Start this challenge over? Your code for it will be removed.')) return
    setSaved(({ [challenge.id]: _code, [checksKey]: _checks, ...rest }) => rest)
    setResults(null)
    setAttempt(attempt + 1)
  }
  async function test() {
    setRunning(true)
    const found = await runTests(files, challenge.tests)
    setRunning(false)
    setResults({ id: challenge.id, files, list: found })
    if (found.every(result => result.passed)) complete()
  }
  function tick(i) {
    const next = ticked.includes(i) ? ticked.filter(n => n !== i) : [...ticked, i]
    setSaved(all => ({ ...all, [checksKey]: next }))
    if (next.length === challenge.checks.length) complete()
  }

  // Results belong to the code they were run on.
  const list = results?.id === challenge.id && results.files === files ? results.list : null
  const passed = list?.filter(result => result.passed).length

  return (
    <div className="frontend-challenges flex h-full flex-col bg-app-bg text-sm text-app-text">
      {tip !== null && <TipsDialog tip={tip} onClose={() => setTip(null)} />}
      <header className="flex shrink-0 items-center gap-6 border-b border-app-line bg-app-panel px-5 py-3">
        <h1 className="m-0 flex items-center gap-2 text-lg font-bold text-app-heading"><Target aria-hidden className="h-5 w-5 text-app-accent" />Frontend Challenges</h1>
        <div className="relative max-w-xl flex-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted" />
          <input type="search" aria-label="Search challenges" placeholder="Search challenges..." value={query} onChange={event => setQuery(event.target.value)}
            className={`w-full rounded-full border border-app-line-strong bg-app-bg py-2 pl-9 pr-3 text-sm text-app-text ${FOCUS}`} />
        </div>
        <LookUpButton onClick={() => setTip('')} />
      </header>

      <div className="frontend-challenges-body">
        <nav aria-label="Topics" className="frontend-challenges-topics border-r border-app-line p-3">
          {matches.map(item => {
            const done = item.challenges.filter(c => finishedIn(item).includes(c.id)).length
            return (
              <button key={item.id} type="button" aria-current={item === topic || undefined} onClick={() => open(item, item.challenges[0])}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left ${item === topic ? 'bg-app-accent-soft font-semibold' : 'text-app-muted hover:bg-app-sunk hover:text-app-text'} ${FOCUS}`}>
                {item.title}<span className={`shrink-0 text-xs ${done === item.challenges.length ? 'text-app-ok' : ''}`}>{done}/{item.challenges.length}</span>
              </button>
            )
          })}
          {!matches.length && <p className="text-center text-app-muted">No matches found</p>}
        </nav>

        <main className="frontend-challenges-main">
          <div role="group" aria-label="Level" className="flex shrink-0 flex-wrap gap-2 border-b border-app-line px-5 py-2.5">
            {topic.challenges.map(item => (
              <button key={item.id} type="button" aria-pressed={item === challenge} onClick={() => open(topic, item)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${item === challenge ? 'bg-app-accent-soft text-app-accent' : 'text-app-muted hover:bg-app-sunk'} ${FOCUS}`}>
                {finishedIn(topic).includes(item.id) && <Check role="img" aria-label="Done:" className="h-3 w-3 text-app-ok" />}{tabName(item)}
              </button>
            ))}
          </div>

          <div className="shrink-0 border-b border-app-line px-5 py-3 leading-relaxed">
            <p className="m-0"><b className="text-app-heading">{challenge.title}.</b> {challenge.brief}</p>
            {challenge.tasks && <GuidedTask key={`${challenge.id}/${attempt}`} challenge={challenge} files={files} />}
            {!challenge.tasks && <p className="mb-0 mt-1 flex flex-wrap gap-x-3 text-app-muted">Read about:
              {challenge.help.map(([label, page, place]) => <button key={label} type="button" onClick={() => read(`${page}/${place}`)} className={`text-app-accent underline ${FOCUS}`}>{label}</button>)}
            </p>}
          </div>

          <div className="frontend-challenges-work">
            <CodePane draftKey={`challenge/${challenge.id}`} files={files} tab={tab} onTab={setTab} onType={type}>
              <button type="button" className={BUTTON} disabled={!saved[challenge.id] && !ticked.length} onClick={reset}>Reset</button>
              {challenge.tests && <button type="button" className={MAIN_BUTTON} disabled={running} onClick={test}>{running ? 'Running' : 'Run Tests'}</button>}
            </CodePane>
            <section aria-label="Preview" className="style-page-preview flex min-h-0 flex-col bg-app-panel">
              {challenge.target && <div role="group" aria-label="What to show" className="flex shrink-0 gap-1 border-b border-app-line bg-app-sunk px-3 py-1.5">
                <button type="button" aria-pressed={!goal} onClick={() => setShowGoal(false)} className={tabClass(!goal)}>My page</button>
                <button type="button" aria-pressed={Boolean(goal)} onClick={() => setShowGoal(true)} className={tabClass(Boolean(goal))}>The goal</button>
              </div>}
              <Preview key={goal ? 'goal' : 'mine'} title={goal ? 'The goal' : 'Your page'} page={NO_PARTS} files={goal || files} onPick={ignorePick} />
            </section>
          </div>

          {(challenge.tests || challenge.checks) && <section aria-label="Results" className="max-h-52 shrink-0 overflow-y-auto border-t border-app-line px-5 py-3">
            {challenge.tests ? <>
              <p role="status" className={`mb-1 mt-0 font-bold ${list && passed === list.length ? 'text-app-ok' : 'text-app-muted'}`}>{list ? `${passed} / ${list.length} passing` : 'What your page has to do'}</p>
              <ul className="m-0 list-none space-y-1 p-0">
                {(list ?? challenge.tests).map(({ text, passed: good, detail }) => (
                  <li key={text} className="flex gap-2">
                    <span className={`w-4 shrink-0 ${!list ? 'text-app-muted' : good ? 'text-app-ok' : 'text-app-error'}`}>{!list ? '•' : good ? <span role="img" aria-label="Passed">✓</span> : <span role="img" aria-label="Not yet">✗</span>}</span>
                    <span>{text}{detail && <span className="block text-app-error">{detail}</span>}</span>
                  </li>
                ))}
              </ul>
            </> : <>
              <p className="mb-1 mt-0 font-bold text-app-muted">Try your page, and tick what it does. {ticked.length} / {challenge.checks.length}</p>
              {challenge.checks.map((text, i) => (
                <label key={text} className="flex cursor-pointer gap-2 py-0.5">
                  <input type="checkbox" checked={ticked.includes(i)} onChange={() => tick(i)} className={`mt-1 h-4 w-4 shrink-0 ${FOCUS}`} />{text}
                </label>
              ))}
            </>}
          </section>}
        </main>
      </div>
    </div>
  )
}
