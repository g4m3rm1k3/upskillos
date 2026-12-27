import { afterEach, describe, expect, it, vi } from 'vitest'
import { computeDailyWin, isActionDueToday } from './montyStatus'
import type { Plan, PlanAction } from './types'

const action = (over: Partial<PlanAction>): PlanAction =>
  ({ id: 'a', label: 'Recall', cadence: 'weekly', calendarEventIds: [], log: [], status: 'active', ...over })
const sunday = new Date(2026, 11, 27, 21, 0)

afterEach(() => vi.useRealTimers())

describe('what is due today', () => {
  it('asks for a weekly step until it is done, then not again for a week', () => {
    expect(isActionDueToday(action({}), sunday)).toBe(true)
    expect(isActionDueToday(action({ log: [{ date: '2026-12-25', outcome: 'done' }] }), sunday)).toBe(false)
    expect(isActionDueToday(action({ log: [{ date: '2026-12-20', outcome: 'done' }] }), sunday)).toBe(true)
    expect(isActionDueToday(action({ log: [{ date: '2026-12-25', outcome: 'skipped' }] }), sunday)).toBe(true)
  })
  it('leaves weekday steps out at the weekend', () => {
    expect(isActionDueToday(action({ cadence: 'weekdays' }), sunday)).toBe(false)
  })
  it('counts a step ticked off in the evening as done today', () => {
    vi.useFakeTimers(); vi.setSystemTime(sunday)
    const plan = (log: PlanAction['log']): Plan => ({ id: 'p', title: 'SQL', createdAt: '', status: 'active', actions: [action({ cadence: 'daily', log }), action({ id: 'b', log: [{ date: '2026-12-25', outcome: 'done' }] })] })
    expect(computeDailyWin([plan([])])).toEqual({ dueToday: 1, doneToday: 0, won: false })
    expect(computeDailyWin([plan([{ date: '2026-12-27', outcome: 'done' }])])).toEqual({ dueToday: 1, doneToday: 1, won: true })
  })
})
