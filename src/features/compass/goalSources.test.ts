import { expect, it } from 'vitest'
import { findStep } from '../../paths/learningPaths.ts'
import { findMaterials, getMaterial, goalStages, orderedSteps, stagesOf } from './goalSources'

const ids = (text: string) => findMaterials(text).map(m => `${m.kind}:${m.id}`)

it('finds real lessons for goals as people write them', () => {
  expect(ids('I want to learn linear algebra')[0]).toBe('course:linear-algebra')
  expect(ids('machine learning').slice(0, 3)).toContain('path:machine-learning')
  expect(ids('make a game')).toContain('path:make-a-game')
  expect(ids('probability')).toContain('step:lab:odds-lab')
  expect(ids('Python').length).toBeGreaterThan(1)
})

it('says so when nothing matches, and offers the paths before anything is typed', () => {
  expect(findMaterials('knit a zzyzx')).toEqual([])
  expect(findMaterials('').every(m => m.kind === 'path')).toBe(true)
})

it('leaves out labs that have nothing to finish', () => {
  expect(ids('physics')).not.toContain('step:lab:physics')
})

it('everything it offers has lessons that can be opened, and a place in a saved goal', () => {
  for (const text of ['', 'calculus', 'web', 'python', 'data']) for (const m of findMaterials(text, 50)) {
    const steps = stagesOf(m).flatMap(s => s.steps)
    expect(steps.length, m.title).toBeGreaterThan(0)
    expect(steps.filter(id => !findStep(id)), m.title).toEqual([])
    expect(getMaterial(m)?.title).toBe(m.title)
  }
})

it('keeps chosen lessons in teaching order, once each, and still shows ones whose source has gone', () => {
  const sources = [{ kind: 'path' as const, id: 'maths-for-machine-learning' }, { kind: 'course' as const, id: 'calculus' }]
  const both = orderedSteps(sources, new Set(['calculus::ch2-000', 'precalculus::ch2-alg-001']))
  expect(both).toEqual(['precalculus::ch2-alg-001', 'calculus::ch2-000'])
  const plan = { id: 'p', title: '', createdAt: '', status: 'active' as const, actions: [], track: { sources: [], steps: both, days: [1], perDay: 1 } }
  expect(goalStages(plan)).toMatchObject([{ key: 'others', steps: both }])
})
