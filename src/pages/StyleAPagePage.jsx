import { useEffect, useMemo, useRef, useState } from 'react'
import { PAGES, baseAfterTyping, codeAt, fileOf } from '../reference/style-a-page-data.js'
import { searchLibrary } from '../reference/style-search.js'
import CodePane from '../components/reference/style-a-page/CodePane.jsx'
import StepPanel from '../components/reference/style-a-page/StepPanel.jsx'
import { FinishedPanel, PartName } from '../components/reference/style-a-page/OtherPanels.jsx'
import { Preview } from '../components/reference/style-a-page/Preview.jsx'
import { LookUpButton, OpenTip, TipsDialog } from '../components/reference/style-a-page/Tips.jsx'
import { BUTTON, FOCUS, MAIN_BUTTON } from '../components/reference/style-a-page/ui.jsx'
import './StyleAPagePage.css'

// Style a Page: a reference for page shapes, in real HTML, CSS and JavaScript. You click into it and back
// out: the list of pages, then the steps of a page, then the changes of a step. The finished page is the
// last step. Pages: src/reference/style-a-page-data.js. Practice is a lab: src/labs/frontend-challenges.
const FINISHED = { id: 'finished', label: 'Finished page', term: 'All the code, ready to copy' }

const topicsOf = page => [...page.steps.map(step => ({ id: step.id, label: step.want, term: step.term })), FINISHED]

// Change the number when steps are reordered: a saved draft holds the code of the steps before it.
const STORE = 'style-a-page-drafts-2'
function readSaved() {
  try { return JSON.parse(localStorage.getItem(STORE)) ?? {} } catch { return {} }
}

/** 'dashboard/click' → that page and step. Anything unknown opens the list. */
function placeOf(at) {
  const [, id, topic] = /^([^/]+)(?:\/(.+))?$/.exec(at ?? '') ?? []
  const entry = PAGES.find(item => item.id === id)
  return { entry: entry ?? null, topic: entry && topicsOf(entry).some(item => item.id === topic) ? topic : null }
}
const fileFor = (entry, topic) => {
  const step = entry?.steps.find(item => item.id === topic)
  return step ? fileOf(step.changes[0]) : 'html'
}

function Rows({ items, last, onOpen, label }) {
  return (
    <ol aria-label={label} className="m-0 list-none p-0">
      {items.map(item => (
        <li key={item.key} className="border-b border-app-line">
          <button type="button" data-last={item.key === last || undefined} onClick={() => onOpen(item)}
            className={`flex w-full items-center gap-3 rounded px-2 py-2.5 text-left text-sm hover:bg-app-sunk ${item.key === last ? 'bg-app-accent-soft' : ''} ${FOCUS}`}>
            {item.number && <span className="w-5 shrink-0 text-right text-app-muted">{item.number}</span>}
            <span className="min-w-0 flex-1"><span className="font-medium">{item.label}</span><span className="block text-xs text-app-muted">{item.term}</span></span>
            <span aria-hidden className="text-app-muted">›</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function Home({ query, onQuery, last, onOpen, onLookUp, onClose }) {
  const results = useMemo(() => searchLibrary(PAGES, query), [query])
  const rows = list => list.map(entry => ({ key: entry.id, entry, label: entry.title, term: entry.use }))
  return (
    <div className="style-page-home min-h-0 flex-1 overflow-y-auto p-6">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 data-heading tabIndex={-1} className="m-0 text-2xl font-bold text-app-heading outline-none">Style a Page</h1>
          <LookUpButton onClick={onLookUp} />
        </div>
        <label className="mb-4 mt-3 block text-sm font-semibold">What do you want to do, or what went wrong?
          <input type="search" value={query} onChange={event => onQuery(event.target.value)} placeholder="Try: popup, dark mode, or why won't it center"
            className={`mt-1 block w-full rounded-lg border border-app-line-strong bg-app-panel px-3 py-2 text-sm font-normal text-app-text ${FOCUS}`} />
        </label>
        {query.trim()
          ? results.length
            ? <Rows label="Search results" onOpen={item => onOpen(item.entry, item.topic)} items={results.map(({ entry, topic, label, term }) => ({ key: `${entry.id}/${topic}`, entry, topic, label, term: `${term} · ${entry.title}` }))} />
            : <p className="text-sm text-app-muted">Nothing here matches that yet. Try another word for it.</p>
          : <>
              <Rows label="Pages" items={rows(PAGES)} last={last} onOpen={item => onOpen(item.entry)} />
              <p className="mt-6 text-sm text-app-muted">Want to practice? <a href="#/lab/frontend-challenges" onClick={() => onClose?.()} className={`text-app-accent underline ${FOCUS}`}>Open Frontend Challenges</a></p>
            </>}
      </div>
    </div>
  )
}

export default function StyleAPagePage({ at, onClose }) {
  const [place, setPlace] = useState(() => placeOf(at)) // { entry, topic }: nothing, a page, or something in it
  const { entry, topic } = place
  const [last, setLast] = useState(null) // what you just came back out of
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState(() => fileFor(entry, topic))
  const [saved, setSaved] = useState(readSaved)
  const [mark, setMark] = useState(null) // what the new lines are compared with, see CodePane
  const [picked, setPicked] = useState(null)
  const [tip, setTip] = useState(null) // the quick lookup: closed, '' for the top, or a tip's id
  const root = useRef(null)
  const moved = useRef(false)

  const topics = entry ? topicsOf(entry) : []
  const position = topics.findIndex(item => item.id === topic)
  const stepIndex = topic && topic !== 'finished' ? position : -1
  const draftKey = entry && `${entry.id}/${topic ?? 'finished'}`
  const start = useMemo(() => {
    if (!entry) return null
    return codeAt(entry, stepIndex < 0 ? entry.steps.length - 1 : stepIndex - 1)
  }, [entry, stepIndex])
  // The list shows the page as it was made; your own edits belong to the step you made them in.
  const files = (topic && saved[draftKey]) || start
  const part = entry?.parts.find(item => item.selector === picked)

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(saved)) } catch { /* storage full or blocked: edits last until the page closes */ }
  }, [saved])

  // The keyboard and a screen reader follow along: to the new heading, or back to the item you came out of.
  useEffect(() => {
    if (!moved.current) return
    root.current?.querySelector('.style-page-guide, .style-page-home')?.scrollTo?.({ top: 0 })
    const target = root.current?.querySelector('[data-last]') ?? root.current?.querySelector('[data-heading]')
    target?.focus({ preventScroll: !target.dataset.last })
  }, [entry, topic])

  function go(nextEntry, nextTopic = null) {
    moved.current = true
    setLast(!nextEntry ? entry?.id : !nextTopic && nextEntry === entry ? topic : null)
    if (nextEntry !== entry) setPicked(null)
    setPlace({ entry: nextEntry, topic: nextTopic })
    setTab(fileFor(nextEntry, nextTopic))
    setMark(null)
  }
  const save = (code, nextMark) => { setSaved(all => ({ ...all, [draftKey]: code })); setMark(nextMark) }
  const reset = () => { setSaved(({ [draftKey]: _gone, ...rest }) => rest); setMark(null) }
  const edited = Boolean(saved[draftKey])
  const next = topics[position + 1]

  return (
    <OpenTip.Provider value={setTip}>
      <div ref={root} className="style-page overflow-y-auto bg-app-bg text-app-text">
        {tip !== null && <TipsDialog tip={tip} onClose={() => setTip(null)} />}
        {!entry ? <Home query={query} onQuery={setQuery} last={last} onOpen={go} onLookUp={() => setTip('')} onClose={onClose} /> : (
          <div className={`style-page-panes ${topic ? '' : 'style-page-list'}`}>
            <div className="style-page-guide flex flex-col overflow-y-auto border-r border-app-line">
              <div className="flex-1 p-4">
                <div className="mb-3"><LookUpButton onClick={() => setTip('')} /></div>
                <nav aria-label="Breadcrumbs" className="mb-3 flex flex-wrap items-center gap-1 text-sm">
                  <button type="button" onClick={() => go(null)} className={`rounded font-semibold text-app-accent hover:underline ${FOCUS}`}>Style a Page</button>
                  <span aria-hidden className="text-app-muted">›</span>
                  {topic && <>
                    <button type="button" onClick={() => go(entry)} className={`rounded text-left font-semibold text-app-accent hover:underline ${FOCUS}`}>{entry.title}</button>
                    <span aria-hidden className="text-app-muted">›</span>
                  </>}
                </nav>
                <h1 data-heading tabIndex={-1} className="mb-1 mt-0 text-xl font-bold text-app-heading outline-none">{topic ? topics[position].label : entry.title}</h1>
                {!topic ? <>
                  <p className="mb-3 mt-0 text-sm text-app-muted">{entry.use}</p>
                  <Rows label="Steps" last={last} onOpen={item => go(entry, item.key)}
                    items={topics.map((item, i) => ({ ...item, key: item.id, number: i + 1 }))} />
                </>
                  : topic === 'finished' ? <FinishedPanel files={files} edited={edited} onReset={reset} />
                    : <StepPanel key={draftKey} page={entry} index={stepIndex} files={files} edited={edited} onCode={save} onReset={reset} onOpenFile={setTab} />}
              </div>
              {topic && (
                <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-app-line bg-app-panel px-4 py-2">
                  <button type="button" onClick={() => go(entry, topics[position - 1].id)} disabled={position === 0} className={BUTTON}>Back</button>
                  <span className="text-xs text-app-muted">{position + 1} of {topics.length}</span>
                  <button type="button" onClick={() => (next ? go(entry, next.id) : go(entry))} className={MAIN_BUTTON}>{next ? 'Next' : 'Back to the list'}</button>
                </div>
              )}
            </div>

            {topic && <CodePane draftKey={draftKey} files={files} tab={tab} onTab={setTab} mark={mark}
              onType={code => save({ ...files, [tab]: code }, { base: baseAfterTyping(mark, files, code, tab), typed: true })} />}

            <section aria-label="Preview" className="style-page-preview flex flex-col bg-app-panel">
              <Preview page={entry} files={files} part={part} onPick={setPicked} />
              <PartName page={entry} part={part} onStep={id => go(entry, id)} />
            </section>
          </div>
        )}
      </div>
    </OpenTip.Provider>
  )
}
