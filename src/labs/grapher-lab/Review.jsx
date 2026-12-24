// The Review tab: spaced, mixed, cumulative practice. Every question is a fresh version of a core skill
// from the toolkit or from a module you have reached. Each skill sits in a box: right first time moves
// it up a box and further into the future (1, 3, 7, 16, 35 days); a miss sends it back to box 0, due
// now, and it comes round again at the end of the session.
import { useMemo, useState } from 'react'
import { MODULES, STEPS } from './curriculum.js'
import { PROBLEMS } from './problems.js'
import { makeItem } from './practice-core.js'
import { ALL_GENERATORS } from './practice.js'
import { SKILLS } from './toolkit.js'
import { PracticeCard, freshSeed } from './Practice.jsx'

const DAY = 24 * 60 * 60 * 1000
export const INTERVALS = [0, 1, 3, 7, 16, 35]
const SESSION = 10, NEW_PER_SESSION = 4

/** The furthest module (1-based) you have reached: any step checked or problem solved in it. */
export function reachedModule(store) {
  let reached = 1
  STEPS.forEach(s => { if (store.done?.[s.id]) reached = Math.max(reached, MODULES.indexOf(s.module) + 1) })
  PROBLEMS.forEach(p => { if (store.solved?.[p.id]) reached = Math.max(reached, MODULES.indexOf(p.module) + 1) })
  return reached
}

/** The generators in play: every toolkit skill, and each module up to the one you have reached. */
export function pool(store) {
  const reached = reachedModule(store)
  return ALL_GENERATORS.filter(g => g.skill || MODULES.indexOf(g.module) + 1 <= reached)
}

/** Due generators first (oldest first), then a few new ones, spread so neighbours come from different topics. */
export function planSession(store, now = Date.now()) {
  const review = store.review || {}
  const gens = pool(store)
  const due = gens.filter(g => review[g.id] && review[g.id].due <= now).sort((a, b) => review[a.id].due - review[b.id].due)
  const fresh = gens.filter(g => !review[g.id])
  const picked = [...due.slice(0, SESSION), ...fresh.slice(0, Math.min(NEW_PER_SESSION, SESSION - Math.min(due.length, SESSION)))]
  const topic = g => g.module || g.skill
  const order = []
  const left = [...picked]
  while (left.length) {
    const i = left.findIndex(g => !order.length || topic(g) !== topic(order[order.length - 1]))
    order.push(...left.splice(i < 0 ? 0 : i, 1))
  }
  return order.map(g => ({ gen: g, seed: freshSeed() }))
}

/** The box and due time after a first answer. */
export function schedule(entry, right, now = Date.now()) {
  const box = right ? Math.min((entry?.box ?? 0) + 1, INTERVALS.length - 1) : 0
  return { box, due: now + INTERVALS[box] * DAY, seen: (entry?.seen ?? 0) + 1, right: (entry?.right ?? 0) + (right ? 1 : 0) }
}

const topicName = g => g.module ? `Module ${MODULES.indexOf(g.module) + 1}: ${g.module}` : `Toolkit: ${SKILLS.find(s => s.id === g.skill)?.title}`

export default function ReviewTab({ store, setStore }) {
  const [queue, setQueue] = useState(null)
  const [position, setPosition] = useState(0)
  const [tally, setTally] = useState({ right: 0, total: 0 })
  const [drill, setDrill] = useState('')
  const [drillSeed, setDrillSeed] = useState(freshSeed)
  const now = Date.now()
  const gens = pool(store)
  const review = store.review || {}
  const dueCount = gens.filter(g => review[g.id] && review[g.id].due <= now).length
  const newCount = gens.filter(g => !review[g.id]).length
  const reached = reachedModule(store)
  const boxes = INTERVALS.map((_, b) => gens.filter(g => review[g.id] && review[g.id].box === b).length)
  const nextDue = gens.map(g => review[g.id]?.due).filter(d => d > now).sort((a, b) => a - b)[0]
  const item = useMemo(() => (queue && queue[position] ? makeItem(queue[position].gen, queue[position].seed) : null), [queue, position])

  function result(right) {
    const { gen } = queue[position]
    setStore(s => ({ ...s, review: { ...s.review, [gen.id]: schedule(s.review?.[gen.id], right) } }))
    setTally(t => ({ right: t.right + (right ? 1 : 0), total: t.total + 1 }))
    // A miss comes round again, with new numbers, at the end of this session (once).
    if (!right && !queue[position].again) setQueue(q => [...q, { gen, seed: freshSeed(), again: true }])
  }
  const start = () => { setQueue(planSession(store)); setPosition(0); setTally({ right: 0, total: 0 }) }
  const drillGen = gens.find(g => g.id === drill)

  return <section className="gr-review" aria-label="Review">
    <header className="gr-problems-head">
      <h1>Review</h1>
      <p>Short, mixed practice that brings each skill back just before you would forget it. New numbers every time, so you practise the method, not the answer. Ten questions, about fifteen minutes; most days is the habit that makes this stick.</p>
    </header>
    {!queue || position >= queue.length ? <div className="gr-review-home">
      {queue && <p className="gr-feedback gr-success" role="status"><strong>Session done: {tally.right} of {tally.total} right first time.</strong> Misses are due again tomorrow at the latest; the rest are spaced further out.</p>}
      <div className="gr-review-stats">
        <div><strong>{dueCount}</strong><span>due now</span></div>
        <div><strong>{newCount}</strong><span>not started</span></div>
        <div><strong>{reached}</strong><span>modules reached</span></div>
        <div><strong>{boxes.slice(4).reduce((a, b) => a + b, 0)}</strong><span>skills spaced a week or more</span></div>
      </div>
      <button type="button" className="gr-primary gr-review-start" onClick={start} disabled={!dueCount && !newCount}>{dueCount || newCount ? `Start a review (${Math.min(SESSION, dueCount + Math.min(newCount, NEW_PER_SESSION))} questions)` : 'Nothing due'}</button>
      {!dueCount && !newCount && nextDue && <p className="gr-muted">Next question due {new Date(nextDue).toLocaleString()}.</p>}
      <p className="gr-muted">The review covers the toolkit and Modules 1–{reached}: it grows as you check steps or solve problems further on.</p>
      <h2>Practise one topic</h2>
      <label className="gr-drill-pick">Topic <select value={drill} onChange={e => { setDrill(e.target.value); setDrillSeed(freshSeed()) }}>
        <option value="">Choose a topic…</option>
        {gens.map(g => <option key={g.id} value={g.id}>{topicName(g)} · {g.title}</option>)}
      </select></label>
      {drillGen && <PracticeCard key={`${drill}-${drillSeed}`} item={makeItem(drillGen, drillSeed)} label={topicName(drillGen)} onNext={() => setDrillSeed(freshSeed())} />}
    </div>
      : <div className="gr-review-session">
        <div className="gr-review-progress" role="status">Question {position + 1} of {queue.length} · {tally.right} of {tally.total} right first time
          <button type="button" onClick={() => setQueue(null)}>End session</button></div>
        {item && <PracticeCard key={`${position}-${queue[position].seed}`} item={item} label={`${topicName(queue[position].gen)} · ${queue[position].gen.title}${queue[position].again ? ' · again, new numbers' : ''}`} onResult={result} onNext={() => setPosition(p => p + 1)} nextLabel={position + 1 >= queue.length ? 'Finish' : 'Next question'} />}
      </div>}
  </section>
}
