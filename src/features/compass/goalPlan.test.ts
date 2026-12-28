import { describe, expect, it } from 'vitest'
import type { StepStatus } from '../../paths/pathProgress.ts'
import { addDays, adjustTrack, dayMark, dayTotals, finishDay, isActionDue, lookBack, perDayNeeded, plannedEvents, unitsLeft, viewGoal, weekday, type StepFacts } from './goalPlan'
import type { Plan, PlanAction, Track } from './types'

const MON = '2026-12-28' // a Monday
const track = (over: Partial<Track> = {}): Track => ({ sources: [], steps: ['c::1', 'c::2', 'c::3', 'c::4'], days: [1, 3, 5], perDay: 1, ...over })
const goal = (over: Partial<Plan> = {}): Plan => ({ id: 'g', title: 'G', createdAt: '', countFrom: MON, status: 'active', actions: [], track: track(), ...over })
const action = (over: Partial<PlanAction>): PlanAction => ({ id: 'a', label: 'Do it', cadence: 'daily', log: [], status: 'active', ...over })
/** Facts from the days steps were finished on. */
const facts = (done: Record<string, string> = {}, known: string[] = []): StepFacts => ({
  statusOf: (id): StepStatus => (done[id] ? 'complete' : known.includes(id) ? 'known' : 'new'), doneDay: id => done[id],
})

describe('the finish date', () => {
  it('counts only study days, today included', () => {
    expect(finishDay(4, track(), MON)).toBe('2027-01-04') // Mon, Wed, Fri, Mon
    expect(finishDay(4, track(), '2026-12-29')).toBe('2027-01-06')
    expect(finishDay(3, track(), MON, 1)).toBe('2027-01-04') // today's lesson is already done
    expect(finishDay(5, track({ perDay: 2 }), MON)).toBe('2027-01-01')
    expect(finishDay(0, track(), MON)).toBe(MON)
    expect(finishDay(4, track({ days: [] }), MON)).toBeNull()
  })
  it('agrees with counting day by day, for any goal size, days and start', () => {
    for (const days of [[1], [0, 6], [1, 3, 5], [0, 1, 2, 3, 4, 5, 6]]) for (const perDay of [1, 3]) for (let start = 0; start < 7; start++) for (const left of [1, 2, 7, 8, 40]) {
      const today = addDays(MON, start)
      let day = addDays(today, -1), remaining = left
      while (remaining > 0) { day = addDays(day, 1); if (days.includes(weekday(day))) remaining -= perDay }
      expect(finishDay(left, { days, perDay }, today), `${left} left, ${days}, ${perDay} a day from ${today}`).toBe(day)
    }
  })
  it('says how many a day a deadline takes', () => {
    expect(perDayNeeded(12, [1, 3, 5], MON, '2027-01-10')).toBe(2) // six study days
    expect(perDayNeeded(12, [1], '2026-12-29', '2027-01-02')).toBeNull()
    expect(viewGoal(goal({ track: track({ finishBy: '2026-12-31' }) }), facts(), MON).shortBy).toBe(2)
    expect(viewGoal(goal({ track: track({ finishBy: '2027-01-04' }) }), facts(), MON).shortBy).toBeNull()
  })
})

describe('what counts as done', () => {
  it('a finished lesson and one the learner knows both leave the list, but only the finished one fills a day', () => {
    const view = viewGoal(goal(), facts({ 'c::1': MON }, ['c::2']), MON)
    expect(view).toMatchObject({ done: 2, left: 2, next: 'c::3', didToday: 1 })
  })
  it('a lab takes the sittings the learner expects, and never less than one while it is open', () => {
    const lab = goal({ track: track({ steps: ['lab:x', 'c::1'], sittings: { 'lab:x': 3 } }) })
    expect(unitsLeft(lab, facts())).toBe(4)
    const sessions = [1, 2, 3, 4].map(n => ({ date: addDays(MON, -n), stepId: 'lab:x' }))
    expect(unitsLeft({ ...lab, sessions }, facts())).toBe(2)
  })
  it('a lesson worked on and then finished the same day counts once', () => {
    expect(viewGoal(goal({ sessions: [{ date: MON, stepId: 'c::1' }] }), facts({ 'c::1': MON }), MON).didToday).toBe(1)
  })
  it('a goal is finished when nothing is left, unless something repeats', () => {
    const all = facts({ 'c::1': MON, 'c::2': MON, 'c::3': MON, 'c::4': MON })
    expect(viewGoal(goal(), all, MON).finished).toBe(true)
    expect(viewGoal(goal({ actions: [action({})] }), all, MON).finished).toBe(false)
  })
})

describe('steps the learner wrote', () => {
  it('are asked for on their days', () => {
    expect(isActionDue(action({ cadence: 'weekdays' }), '2026-12-27')).toBe(false)
    expect(isActionDue(action({ cadence: 'days', days: [0] }), '2026-12-27')).toBe(true)
    const weekly = (date: string, outcome: 'done' | 'skipped') => action({ cadence: 'weekly', log: [{ date, outcome }] })
    expect(isActionDue(weekly('2026-12-25', 'done'), MON)).toBe(false)
    expect(isActionDue(weekly('2026-12-21', 'done'), MON)).toBe(true)
    expect(isActionDue(weekly('2026-12-25', 'skipped'), MON)).toBe(true)
  })
  it('come one at a time when they are done once', () => {
    const [a, b] = [action({ cadence: 'once', status: 'pending' }), action({ id: 'b', cadence: 'once', status: 'pending' })]
    expect(viewGoal(goal({ actions: [a, b] }), facts(), MON).dueActions).toEqual([a])
    const aDone = { ...a, status: 'done' as const, log: [{ date: MON, outcome: 'done' as const }] }
    expect(viewGoal(goal({ actions: [aDone, b] }), facts(), MON).dueActions).toEqual([aDone])
    expect(viewGoal(goal({ actions: [aDone, b] }), facts(), addDays(MON, 1)).dueActions).toEqual([b])
  })
})

describe('days gone by', () => {
  it('marks a day kept, missed or extra, and never before the goal began', () => {
    const f = facts({ 'c::1': MON, 'c::2': '2026-12-29' })
    const marks = [0, 1, 2, 3].map(n => dayMark(goal(), f, addDays(MON, n), addDays(MON, 3)))
    expect(marks).toEqual(['kept', 'extra', 'missed', 'rest'])
    expect(dayMark(goal(), facts(), '2026-12-25', MON)).toBe('rest')
  })
  it('looks back after a week, sooner after three missed days, and starts again after each look', () => {
    expect(lookBack(goal(), facts(), addDays(MON, 4))).toBeNull() // Monday and Wednesday missed
    expect(lookBack(goal(), facts(), addDays(MON, 5))).toMatchObject({ reason: 'missed', planned: 3, kept: 0 })
    const kept = facts({ 'c::1': MON, 'c::2': addDays(MON, 2), 'c::3': addDays(MON, 4) })
    expect(lookBack(goal(), kept, addDays(MON, 6))).toBeNull()
    expect(lookBack(goal(), kept, addDays(MON, 7))).toMatchObject({ reason: 'week', planned: 3, kept: 3, finished: 3 })
    const looked = goal({ reviews: [{ date: addDays(MON, 7), planned: 3, kept: 3, finished: 3, choice: 'keep' }] })
    expect(lookBack(looked, kept, addDays(MON, 8))).toBeNull()
    expect(lookBack({ ...goal(), status: 'paused' }, facts(), addDays(MON, 20))).toBeNull()
  })
  it('missing days moves the finish date and leaves the work the same', () => {
    const before = viewGoal(goal(), facts(), MON), after = viewGoal(goal(), facts(), addDays(MON, 7))
    expect([before.left, after.left]).toEqual([4, 4])
    expect([before.finish, after.finish]).toEqual(['2027-01-04', '2027-01-11'])
    expect(dayTotals([after], addDays(MON, 7)).due).toBe(1)
  })
})

it('makes a plan lighter or fuller one step at a time, keeping the days spread out', () => {
  expect(adjustTrack(track({ perDay: 2 }), 'lighter')).toMatchObject({ perDay: 1, days: [1, 3, 5] })
  expect(adjustTrack(track({ days: [1, 2, 5] }), 'lighter').days).toEqual([1, 5])
  expect(adjustTrack(track({ days: [1] }), 'lighter').days).toEqual([1])
  expect(adjustTrack(track({ days: [1, 5] }), 'more').days).toEqual([1, 3, 5])
  expect(adjustTrack(track({ days: [0, 1, 2, 3, 4, 5, 6] }), 'more').perDay).toBe(2)
})

it('puts timed study days on the calendar, and nothing for a paused goal', () => {
  const timed = goal({ track: track({ time: '19:00' }) })
  expect(plannedEvents([timed], MON, 7).map(e => e.day)).toEqual([MON, '2026-12-30', '2027-01-01'])
  expect(plannedEvents([{ ...timed, status: 'paused' }], MON)).toEqual([])
  expect(plannedEvents([goal()], MON)).toEqual([])
  expect(plannedEvents([goal({ track: undefined, actions: [action({ time: '08:00', calendarEventIds: ['ev-1'] })] })], MON)).toEqual([])
})
