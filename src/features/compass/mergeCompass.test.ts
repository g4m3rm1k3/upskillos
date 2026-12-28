import { expect, it } from 'vitest'
import { mergeCompass } from './mergeCompass'
import type { Plan } from './types'

const plan = (id: string, updatedAt: string, over: Partial<Plan> = {}): Plan => ({ id, title: id, createdAt: '2026-12-01', updatedAt, status: 'active', actions: [], ...over })

it('keeps goals made on either device', () => {
  const merged = mergeCompass({ plans: [plan('a', '1')] }, { plans: [plan('b', '1')] })
  expect(merged.plans!.map(p => p.id)).toEqual(['a', 'b'])
})

it('takes the copy changed last, with the days ticked off on both', () => {
  const step = (date: string) => ({ id: 's', label: 'Run', cadence: 'daily' as const, status: 'active' as const, log: [{ date, outcome: 'done' as const }] })
  const here = plan('a', '2026-12-02', { title: 'Old name', actions: [step('2026-12-02')], sessions: [{ date: '2026-12-02', stepId: 'x' }] })
  const there = plan('a', '2026-12-05', { title: 'New name', actions: [step('2026-12-05')], sessions: [{ date: '2026-12-05', stepId: 'x' }] })
  for (const [mine, theirs] of [[here, there], [there, here]]) {
    const [merged] = mergeCompass({ plans: [mine] }, { plans: [theirs] }).plans!
    expect(merged.title).toBe('New name')
    expect(merged.actions[0].log.map(l => l.date)).toEqual(['2026-12-02', '2026-12-05'])
    expect(merged.sessions!.map(s => s.date)).toEqual(['2026-12-02', '2026-12-05'])
  }
})

it('leaves what was deleted on one device deleted', () => {
  expect(mergeCompass({ plans: [], deleted: { a: '2' } }, { plans: [plan('a', '1')] }).plans).toEqual([])
  expect(mergeCompass({ plans: [plan('a', '1')] }, { plans: [], deleted: { a: '2' } }).plans).toEqual([])
})

it('copes with one side missing, and with data from before goals had a schedule', () => {
  const old = { plans: [{ id: 'p', title: 'SQL', createdAt: '2026-01-01', status: 'active', actions: [] }] } as never
  expect(mergeCompass(null, old)).toBe(old)
  expect(mergeCompass(old, undefined)).toBe(old)
  expect(mergeCompass(old, { notes: [] }).plans).toHaveLength(1)
})
