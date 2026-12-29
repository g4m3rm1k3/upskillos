// Statistics Lab: a companion to an applied statistics course taught in Python. Layout after the
// Linear Algebra Lab (sidebar curriculum, lesson tabs); colours from the app theme. Plan and status:
// docs/plans/statistics-lab-plan.md.
import { Suspense, lazy, useEffect, useId, useRef, useState } from 'react'
import { LESSONS, MODULES, moduleOf } from './curriculum.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { EXTERNAL_WRITE_EVENT } from '../../hooks/useLocalStorage.js'
import { KEY, readProgress, saveProgress } from './storage.js'
import { runPython } from './python.js'
import { CodeView, Output, PyEditor } from './Code.jsx'
import { ByHand, Md, Notation, Predict, QuickCheck, UseIt } from './Study.jsx'
import { YourTurn } from './YourTurn.jsx'
import { LookInside } from './LookInside.jsx'
import { WhyItWorks } from './Why.jsx'
import { Drills } from './Drills.jsx'
import { isMastered, masteryOf, workOf } from './mastery.js'
import { BoxPlay, CenterPlay, SpreadPlay, TablePlay } from './playgrounds/describe.jsx'
import { HistPlay, ShapePlay } from './playgrounds/shape.jsx'
import { ChartsPlay, SamplingPlay, ScatterPlay } from './playgrounds/relate.jsx'
import { BayesPlay, CountPlay, DicePlay, DiscretePlay, FamilyPlay, NormalPlay } from './playgrounds/probability.jsx'
import { CltPlay, CoveragePlay, OneTestPlay, PValuePlay, PowerPlay } from './playgrounds/inference.jsx'
import { PairedPlay, TwoMeansPlay, TwoPropsPlay } from './playgrounds/twogroups.jsx'
import { BandsPlay, FitLinePlay, MultiPlay, ResidualPlay } from './playgrounds/regression.jsx'
import { AnovaPlay, ChiPlay, TukeyPlay } from './playgrounds/anova.jsx'
import { BootPlay, QQPlay, RanksPlay, SignedPlay } from './playgrounds/assumptions.jsx'
import { LogisticPlay, TwoWayPlay } from './playgrounds/models.jsx'
import { HoldoutPlay } from './playgrounds/learning.jsx'
import { CrossPlay, VerdictPlay } from './playgrounds/judging.jsx'
import { ClusterPlay, ForestPlay } from './playgrounds/groups.jsx'
import './lab.css'

const Games = lazy(() => import('./games/Games.jsx'))
const Mixed = lazy(() => import('./games/Mixed.jsx'))
const Bench = lazy(() => import('./bench/Bench.jsx'))

const PLAYGROUNDS = {
  table: TablePlay, center: CenterPlay, spread: SpreadPlay, box: BoxPlay, hist: HistPlay, shape: ShapePlay, scatter: ScatterPlay, charts: ChartsPlay, sampling: SamplingPlay,
  dice: DicePlay, bayes: BayesPlay, count: CountPlay, discrete: DiscretePlay, normal: NormalPlay, family: FamilyPlay,
  clt: CltPlay, coverage: CoveragePlay, pvalue: PValuePlay, power: PowerPlay, onetest: OneTestPlay,
  twomeans: TwoMeansPlay, paired: PairedPlay, twoprops: TwoPropsPlay,
  fitline: FitLinePlay, bands: BandsPlay, residuals: ResidualPlay, multi: MultiPlay,
  anova: AnovaPlay, tukey: TukeyPlay, chisq: ChiPlay,
  qq: QQPlay, signedrank: SignedPlay, ranks: RanksPlay, bootstrap: BootPlay, twoway: TwoWayPlay, logistic: LogisticPlay,
  holdout: HoldoutPlay, crossval: CrossPlay, verdict: VerdictPlay, forest: ForestPlay, clusters: ClusterPlay,
}
const TABS = [['learn', 'Learn & run'], ['maths', 'The maths'], ['play', 'Playground'], ['practice', 'Practice']]
// The Learn tab, one short part at a time.
const PARTS = [['idea', 'The idea'], ['run', 'Run it'], ['use', 'Where it is used'], ['check', 'Can you recall it?']]
const pad = n => String(n).padStart(2, '0')
const hueOf = lesson => ({ '--mod': moduleOf(lesson)?.hue })

// The hero picture: a histogram with its mean and median, and a smooth curve over it.
function HeroArt() {
  const bars = [2, 5, 9, 14, 17, 15, 11, 8, 5, 3, 2, 1]
  const w = 300 / bars.length
  const curve = bars.map((b, i) => `${i ? 'L' : 'M'}${20 + (i + 0.5) * w},${200 - b * 9.5}`).join(' ')
  return <svg className="st-hero-art" viewBox="0 0 340 230" aria-hidden="true">
    <line x1="14" x2="326" y1="200" y2="200" style={{ stroke: 'var(--line-strong)' }} />
    {bars.map((b, i) => <rect key={i} x={20 + i * w + 1.5} y={200 - b * 9} width={w - 3} height={b * 9} rx="2" style={{ fill: 'var(--c-data)', fillOpacity: 0.7 }} />)}
    <path d={curve} fill="none" style={{ stroke: 'var(--c-fit)', strokeWidth: 3 }} strokeLinecap="round" />
    <line x1="129" x2="129" y1="24" y2="200" style={{ stroke: 'var(--c-median)', strokeWidth: 2.5, strokeDasharray: '6 4' }} />
    <line x1="146" x2="146" y1="24" y2="200" style={{ stroke: 'var(--c-mean)', strokeWidth: 2.5 }} />
    <text x="124" y="18" textAnchor="end" style={{ fill: 'var(--c-median)', font: '600 11px var(--mono)' }}>median</text>
    <text x="151" y="18" style={{ fill: 'var(--c-mean)', font: '600 11px var(--mono)' }}>mean</text>
  </svg>
}

function Hero() {
  return <section className="st-hero">
    <div>
      <div className="st-eyebrow">A companion to your statistics course</div>
      <h1>Statistics you can <em>see</em>, <em>run</em> and <em>trust</em>.</h1>
      <p>No maths background needed: every symbol is explained in plain words the first time you need it. Each idea is worked by hand first, then you work one yourself with every step checked. You also get a picture to drag and break, the Python (pandas and matplotlib) that does the same calculation, where it is used at work and in machine learning, and a coding challenge. Use it beside a course or on its own. It has its own data, so nothing here is a copy of anyone's assignments.</p>
      <ol className="st-path">{MODULES.map(m => <li key={m.name} style={{ '--mod': m.hue }}>{m.short}</li>)}</ol>
    </div>
    <HeroArt />
  </section>
}

export default function StatisticsLab() {
  const instance = useId()
  const tabButtons = useRef({})
  const main = useRef(null)
  const example = useRef(null)
  const [store, setStore] = useState(readProgress)
  const [tab, setTab] = useState('learn')
  const [part, setPart] = useState('idea')
  const [menu, setMenu] = useState(false)
  const [saved, setSaved] = useState(true)
  const [result, setResult] = useState(null)
  const [running, setRunning] = useState(false)
  const [hints, setHints] = useState(0)
  const runToken = useRef(0)
  const lesson = LESSONS.find(l => l.id === store.current) ?? LESSONS[0]
  const index = LESSONS.indexOf(lesson)
  const done = store.done ?? {}
  const doneCount = LESSONS.filter(l => done[l.id]).length
  const mastered = LESSONS.filter(l => isMastered(l, store)).length
  const demo = store.demos?.[lesson.id] ?? lesson.demo.code
  const draft = store.drafts?.[lesson.id] ?? lesson.challenge.starter
  const Playground = PLAYGROUNDS[lesson.playground]
  const onBench = store.view === 'bench', onGames = store.view === 'games'
  const mixed = store.view === 'mixed' ? MODULES.find(m => m.name === store.mixedModule) ?? null : null

  useEffect(() => { setSaved(saveProgress(store)) }, [store])
  // Signing in brings work from another device: show it, rather than saving over it.
  useEffect(() => {
    const reread = e => { if (e.detail?.key === KEY) setStore(readProgress()) }
    window.addEventListener(EXTERNAL_WRITE_EVENT, reread)
    return () => window.removeEventListener(EXTERNAL_WRITE_EVENT, reread)
  }, [])
  // Send finished work to the account straight away. Declared after the save, so it sends the new copy.
  const { pushNow } = useAuth() ?? {}
  const finished = doneCount + (store.tasks?.length ?? 0) + (store.hand?.length ?? 0) + (store.maths?.length ?? 0) + (store.drills?.length ?? 0) + (store.mixed?.length ?? 0) + Object.values(store.best ?? {}).reduce((a, b) => a + b, 0) + Object.values(store.quiz ?? {}).flat().length
  const sent = useRef(finished)
  useEffect(() => { if (finished > sent.current) pushNow?.(); sent.current = finished }, [finished, pushNow])

  const update = fn => setStore(previous => fn(previous))
  function go(next) {
    runToken.current++
    update(s => ({ ...s, current: next.id, view: 'lesson' })); setMenu(false)
    setResult(null); setRunning(false); setHints(0); setTab('learn'); setPart('idea')
    main.current?.scrollTo?.({ top: 0 })
  }
  function show(view, extra) { runToken.current++; setRunning(false); setResult(null); update(s => ({ ...s, view, ...extra })); setMenu(false); main.current?.scrollTo?.({ top: 0 }) }
  const parts = useRef(null)
  function openPart(next) { setPart(next); setTimeout(() => parts.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 30) }
  function switchTab(next) { runToken.current++; setRunning(false); setResult(null); setTab(next); main.current?.scrollTo?.({ top: 0 }) }
  function edit(field, code) { setResult(null); update(s => ({ ...s, [field]: { ...s[field], [lesson.id]: code } })) }
  // Put a block's code into the worked-example editor and bring it into view; "Restore the example" undoes it.
  function tryCode(code) { switchTab('learn'); setPart('run'); edit('demos', code); setTimeout(() => example.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 60) }
  async function run(practice) {
    const token = ++runToken.current
    setRunning(true); setResult(null)
    try {
      const response = await runPython(practice ? draft : demo, practice ? { checks: lesson.challenge.checks, timeoutMs: 60000 } : {})
      if (token !== runToken.current) return
      setResult(response)
      if (practice && response.checks?.every(c => c.pass)) update(s => ({ ...s, done: { ...s.done, [lesson.id]: { at: new Date().toISOString(), assisted: Boolean(s.viewed?.[lesson.id]) } } }))
    } finally { if (token === runToken.current) setRunning(false) }
  }
  const solveTask = id => update(s => (s.tasks?.includes(id) ? s : { ...s, tasks: [...(s.tasks ?? []), id] }))
  const finish = (list, id) => update(s => (s[list]?.includes(id) ? s : { ...s, [list]: [...(s[list] ?? []), id] }))
  const answer = (i, correct) => { if (correct) update(s => ({ ...s, quiz: { ...s.quiz, [lesson.id]: [...new Set([...(s.quiz?.[lesson.id] ?? []), i])] } })) }
  const runButtons = (practice, label) => <div className="st-actions">
    <button type="button" className="st-primary" disabled={running} onClick={() => run(practice)}>▶ {running ? 'Running…' : label}</button>
    <button type="button" className="st-ghost" onClick={() => (practice ? edit('drafts', lesson.challenge.starter) : edit('demos', lesson.demo.code))}>{practice ? 'Restore the starter' : 'Restore the example'}</button>
  </div>

  return <div className="st-lab" style={mixed ? { '--mod': mixed.hue } : hueOf(lesson)}>
    <aside className={`st-sidebar ${menu ? 'st-open' : ''}`} aria-label="Curriculum">
      <div className="st-brand"><svg className="st-brand-icon" viewBox="0 0 28 28" aria-hidden="true"><rect x="2" y="16" width="5" height="10" rx="1" /><rect x="8" y="8" width="5" height="18" rx="1" /><rect x="14" y="4" width="5" height="22" rx="1" /><rect x="20" y="12" width="5" height="14" rx="1" /></svg><div>Statistics Lab<small>Python · pandas · matplotlib</small></div></div>
      <div className="st-progress"><div><strong>{mastered} / {LESSONS.length}</strong><span>lessons mastered</span></div><div className="st-bar-track"><i style={{ width: `${100 * LESSONS.reduce((a, l) => a + masteryOf(l, store), 0) / LESSONS.length}%` }} /></div><progress className="st-sr" aria-label="Lessons mastered" max={LESSONS.length} value={mastered} /><small>{doneCount} challenges · {(store.drills ?? []).length} drills · {(store.tasks ?? []).length} break-it tasks</small></div>
      <button type="button" className="st-bench-link" aria-current={onBench ? 'page' : undefined} onClick={() => { update(s => ({ ...s, view: 'bench' })); setMenu(false); main.current?.scrollTo?.({ top: 0 }) }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 9v11" /></svg>
        <span><strong>Data Bench</strong><small>Your data, every tool: describe, graph, test, model</small></span>
      </button>
      <button type="button" className="st-bench-link st-games-link" aria-current={onGames ? 'page' : undefined} onClick={() => show('games')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="11" rx="5.5" /><path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 14h.01" strokeLinecap="round" /></svg>
        <span><strong>Games</strong><small>Guess the correlation, spot the trick, pick the test</small></span>
      </button>
      <nav aria-label="Modules and lessons">{MODULES.map((m, mi) => {
        const items = LESSONS.filter(l => l.module === m.name), finished = items.filter(l => isMastered(l, store)).length
        return <details key={m.name} className="st-module" style={{ '--mod': m.hue }} open={lesson.module === m.name || undefined}>
          <summary><span className="st-module-num">{pad(mi + 1)}</span><span className="st-module-name">{m.name}</span>{items.length ? <span className="st-module-count">{finished}/{items.length}</span> : <span className="st-soon">next</span>}</summary>
          <ol>{items.length ? items.map(l => <li key={l.id}><button type="button" aria-current={l.id === lesson.id && !onBench && !onGames && !mixed ? 'step' : undefined} onClick={() => go(l)}><span className={isMastered(l, store) ? 'st-status st-complete' : 'st-status st-ring'} style={{ '--part': masteryOf(l, store) }} title={`${Math.round(100 * masteryOf(l, store))}% mastered`}>{isMastered(l, store) ? '✓' : pad(LESSONS.indexOf(l) + 1)}</span>{l.title}</button></li>)
            : m.planned.map(t => <li key={t} className="st-planned">{t}</li>)}
            {items.length > 0 && <li><button type="button" className="st-mixed-link" aria-current={mixed === m ? 'step' : undefined} onClick={() => show('mixed', { mixedModule: m.name })}><span className={store.mixed?.includes(m.name) ? 'st-status st-complete' : 'st-status'}>{store.mixed?.includes(m.name) ? '✓' : '★'}</span>Mixed challenge</button></li>}</ol>
        </details>
      })}</nav>
      <div className="st-sidebar-note">Runs Python in your browser: the first run downloads pandas and matplotlib. The data is a made-up fleet of 32 electric bikes.</div>
    </aside>
    <main className="st-main" ref={main}>
      <header className="st-topbar"><button type="button" className="st-menu-button" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Curriculum'}</button><span className="st-crumb"><i />{onBench ? 'Data Bench' : onGames ? 'Games' : mixed ? <>{mixed.name}<b>›</b>Mixed challenge</> : <>{lesson.module}<b>›</b>{lesson.title}</>}</span></header>
      {onBench ? <div className="st-content st-content-wide"><Suspense fallback={<p className="st-muted">Opening the Data Bench…</p>}><Bench /></Suspense></div> : onGames || mixed ? <div className="st-content"><Suspense fallback={<p className="st-muted">Opening…</p>}>
        {onGames ? <Games best={store.best} onBest={(game, score) => update(s => ({ ...s, best: { ...s.best, [game]: Math.max(score, s.best?.[game] ?? 0) } }))} />
          : <Mixed key={mixed.name} module={mixed.name} passed={store.mixed?.includes(mixed.name)} onPass={() => finish('mixed', mixed.name)} onOpen={go} />}
      </Suspense></div> : <div className="st-content">
        {index === 0 && <Hero />}
        {!saved && <p role="status" className="st-feedback st-bad">Browser storage is unavailable: your work lasts until this lab closes.</p>}
        <section className="st-lesson-header">
          <div className="st-meta"><span className="st-chip">{lesson.module}</span><span>Lesson {pad(index + 1)} of {LESSONS.length}</span><span>about {lesson.minutes} min</span>{lesson.course && <span title="The matching section of an Applied Statistics for STEM course">{/^\d/.test(lesson.course) ? `Course section ${lesson.course}` : lesson.course}</span>}</div>
          <h1>{lesson.title}</h1><p>{lesson.objective}</p>
          <div className="st-mastery" role="group" aria-label="Your progress in this lesson">
            <strong>{isMastered(lesson, store) ? '★ Mastered' : `${Math.round(100 * masteryOf(lesson, store))}% mastered`}</strong>
            {workOf(lesson, store).map(w => <button key={w.key} type="button" className={w.have >= w.of ? 'is-done' : undefined} onClick={() => { switchTab(w.tab); if (w.key === 'quiz') openPart('check') }}>{w.have >= w.of ? '✓ ' : ''}{w.label}{w.of > 1 && w.have < w.of && <small>{w.have}/{w.of}</small>}</button>)}
          </div>
          {done[lesson.id]?.assisted && <p className="st-muted">You passed this challenge after viewing the solution. Try it again from memory some day.</p>}
        </section>
        <div className="st-tabs" role="tablist" aria-label="Lesson activities">{TABS.map(([id, label], position) => <button key={id} ref={el => { tabButtons.current[id] = el }} id={`${instance}-tab-${id}`} type="button" role="tab" tabIndex={tab === id ? 0 : -1} aria-selected={tab === id} aria-controls={`${instance}-panel-${id}`} onClick={() => switchTab(id)} onKeyDown={event => {
          const ids = TABS.map(([key]) => key)
          const next = event.key === 'ArrowRight' ? ids[(position + 1) % ids.length] : event.key === 'ArrowLeft' ? ids[(position + ids.length - 1) % ids.length] : null
          if (next) { event.preventDefault(); switchTab(next); tabButtons.current[next]?.focus() }
        }}><span>{pad(position + 1)}</span>{label}</button>)}</div>
        <div role="tabpanel" id={`${instance}-panel-${tab}`} aria-labelledby={`${instance}-tab-${tab}`} key={`${lesson.id}-${tab}`}>
          {tab === 'learn' && <>
            <div className="st-parts" role="group" aria-label="Parts of this lesson" ref={parts}>{PARTS.map(([id, label], i) => <button key={id} type="button" aria-pressed={part === id} onClick={() => openPart(id)}><span>{i + 1}</span>{label}</button>)}</div>
            {part === 'idea' && <>
            <section className="st-card st-why"><div className="st-eyebrow">Why it matters</div><h2>{lesson.why.title}</h2><Md className="st-prose">{lesson.why.story}</Md></section>
            <Predict key={lesson.id} item={lesson.prediction} />
            <section className="st-card st-reading"><div className="st-eyebrow">The idea</div>{lesson.prose.map((p, i) => <Md key={i}>{p}</Md>)}</section>
            {lesson.history && <section className="st-card st-history st-compact"><div className="st-eyebrow">Where it came from</div><Md>{lesson.history}</Md></section>}
            </>}
            {part === 'run' && <>
            <section className="st-card" ref={example}><div className="st-section-title"><div><div className="st-eyebrow">Worked example</div><h2>Read it. Change it. Run it.</h2></div><span className="st-badge">Python</span></div>
              <p className="st-muted">The example is yours to edit. Change one thing, predict what it will print, then run it. Every run starts fresh, with ebikes.csv ready to read.</p>
              <div className="st-workbench">
                <div><PyEditor label="Worked example" code={demo} onChange={code => edit('demos', code)} onRun={() => run(false)} disabled={running} />{runButtons(false, 'Run the example')}</div>
                <Output result={result} running={running} />
              </div>
              <LookInside key={`demo-${lesson.id}`} code={demo} notes={lesson.demo.explain} />
              <h3>Line by line</h3>
              {demo !== lesson.demo.code && <p className="st-muted">These notes explain the lesson's own example. The editor holds other code now: “Restore the example” brings it back.</p>}
              <dl className="st-explain">{lesson.demo.explain.map((line, i) => <div key={i}><dt><CodeView code={line.code} inline /></dt><dd><Md className="st-compact">{line.meaning}</Md></dd></div>)}</dl>
            </section>
            <section className="st-card st-procedure st-compact"><div className="st-eyebrow">A procedure to keep</div><ol>{lesson.procedure.map((step, i) => <li key={i}><Md>{step}</Md></li>)}</ol></section>
            </>}
            {part === 'use' && <UseIt work={lesson.atWork} ml={lesson.ml} onTry={tryCode} />}
            {part === 'check' && <QuickCheck key={lesson.id} lesson={lesson} answered={store.quiz?.[lesson.id]} onAnswer={answer} />}
            {part === 'check' ? <div className="st-next"><p>Now the maths: work one out by hand, and find out why it works.</p><button type="button" className="st-primary" onClick={() => switchTab('maths')}>Do the maths →</button></div>
              : <div className="st-next"><p>{{ idea: 'Now see it in Python: change the code and run it.', run: 'Now see where this helps you decide something.', use: 'Now close the page in your mind, and see what stayed.' }[part]}</p><button type="button" className="st-primary" onClick={() => openPart(PARTS[PARTS.findIndex(([id]) => id === part) + 1][0])}>{PARTS[PARTS.findIndex(([id]) => id === part) + 1][1]} →</button></div>}
          </>}
          {tab === 'maths' && <>
            <Notation items={lesson.notation} />
            <ByHand hand={lesson.byHand} onTry={tryCode} />
            {lesson.yourTurn && <YourTurn lesson={lesson} solved={store.hand?.includes(lesson.id)} onSolve={id => finish('hand', id)} />}
            {lesson.whyItWorks && <WhyItWorks lesson={lesson} solved={store.maths?.includes(lesson.id)} onSolve={id => finish('maths', id)} />}
            <div className="st-next"><p>Now break it: the playground lets you drag the data and watch every number react.</p><button type="button" className="st-primary" onClick={() => switchTab('play')}>Open the playground →</button></div>
          </>}
          {tab === 'play' && <>
            <Playground tasks={lesson.tasks} solved={store.tasks ?? []} onSolve={solveTask} />
            <div className="st-next"><p>Now write it yourself, checked against the real answer.</p><button type="button" className="st-primary" onClick={() => switchTab('practice')}>Write the code →</button></div>
          </>}
          {tab === 'practice' && <><Drills key={lesson.id} lesson={lesson} solved={store.drills} drafts={store.drafts} onDraft={(id, code) => update(s => ({ ...s, drafts: { ...s.drafts, [id]: code } }))} onSolve={id => finish('drills', id)} /><section className="st-card">
            <div className="st-eyebrow">Build it yourself</div><h2>Your challenge</h2><Md>{lesson.challenge.prompt}</Md>
            <div className="st-workbench">
              <div><PyEditor label="Your code" code={draft} onChange={code => edit('drafts', code)} onRun={() => run(true)} disabled={running} />{runButtons(true, 'Run and check')}
                <p className="st-muted">The checks compare your variables with what pandas computes from a fresh copy of the data.</p></div>
              <Output result={result} running={running} empty="Run and check your code: each check says what it looked for." />
            </div>
            <LookInside key={`draft-${lesson.id}`} code={draft} />
            <h3>Need a hint?</h3>
            {lesson.challenge.hints.slice(0, hints).map((hint, i) => <div key={i} className="st-hint"><strong>Hint {i + 1}.</strong> <Md className="st-compact">{hint}</Md></div>)}
            <button type="button" disabled={hints >= lesson.challenge.hints.length} onClick={() => setHints(h => h + 1)}>{hints ? 'Next hint' : 'First hint'}</button>
            <details className="st-details" style={{ marginTop: 16 }} onToggle={event => { if (event.currentTarget.open) update(s => ({ ...s, viewed: { ...s.viewed, [lesson.id]: true } })) }}><summary>Show a solution (the lesson then counts as passed with help)</summary><CodeView code={lesson.challenge.solution} label="A solution" /><LookInside code={lesson.challenge.solution} /></details>
            <h3>Take it further</h3><Md>{lesson.challenge.transfer}</Md>
          </section></>}
        </div>
        <footer className="st-footer">
          <button type="button" disabled={index === 0} onClick={() => go(LESSONS[index - 1])}>← Previous</button>
          <span>{index + 1} of {LESSONS.length}</span>
          <button type="button" disabled={index === LESSONS.length - 1} onClick={() => go(LESSONS[index + 1])}>Next →</button>
        </footer>
      </div>}
    </main>
  </div>
}
