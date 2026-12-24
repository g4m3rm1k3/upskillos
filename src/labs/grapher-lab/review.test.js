// The Review tab's scheduling: what is in play, what a session holds, and how answers space things out.
import { describe, expect, it } from 'vitest'
import { MODULES, STEPS } from './curriculum.js'
import { INTERVALS, planSession, pool, reachedModule, schedule } from './Review.jsx'

const DAY = 24 * 60 * 60 * 1000
const firstStepOf = n => STEPS.find(s => s.module === MODULES[n - 1]).id

describe('Grapher Lab review', () => {
  it('grows the pool with the modules reached', () => {
    expect(reachedModule({})).toBe(1)
    const early = pool({}), later = pool({ done: { [firstStepOf(10)]: {} } })
    expect(early.every(g => g.skill || g.module === MODULES[0])).toBe(true)
    expect(later.length).toBeGreaterThan(early.length)
    expect(later.some(g => g.module === MODULES[9])).toBe(true)
    expect(later.some(g => g.module === MODULES[10])).toBe(false)
  })
  it('plans a mixed session: due first, a few new, no two neighbours on the same topic when avoidable', () => {
    const now = 1e12
    const store = { done: { [firstStepOf(20)]: {} }, review: {} }
    pool(store).slice(0, 12).forEach((g, i) => { store.review[g.id] = { box: 1, due: now - i * DAY } })
    const session = planSession(store, now)
    expect(session.length).toBe(10)
    expect(session.every(q => store.review[q.gen.id])).toBe(true)
    const topics = session.map(q => q.gen.module || q.gen.skill)
    expect(topics.every((t, i) => i === 0 || t !== topics[i - 1])).toBe(true)
    const fresh = planSession({}, now)
    expect(fresh.length).toBe(4)
  })
  it('spaces right answers further out and resets misses', () => {
    const now = 1e12
    let entry
    for (let k = 1; k < INTERVALS.length; k++) { entry = schedule(entry, true, now); expect(entry.box).toBe(k); expect(entry.due).toBe(now + INTERVALS[k] * DAY) }
    entry = schedule(entry, true, now)
    expect(entry.box).toBe(INTERVALS.length - 1)
    entry = schedule(entry, false, now)
    expect(entry).toMatchObject({ box: 0, due: now })
  })
})
