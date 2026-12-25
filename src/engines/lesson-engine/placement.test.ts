import { describe, it, expect } from 'vitest'
import { placementItems, startPlacement, nextItem, answer, maxQuestions, startingIndex } from './placement'
import type { ParsedLesson, LessonStep } from './types'

const step = (over: Partial<LessonStep> = {}): LessonStep => ({
  id: 's', title: 't', prose: '', examples: [], challenge: null, tests: null, ...over,
})
const graded = (code: string) => step({ challenge: { lang: 'python', code } as any, tests: 'assert True' })
const lesson = (steps: LessonStep[]): ParsedLesson => ({ title: 'L', series: 's', level: 0, lang: 'python', steps })

// Run the whole test for a learner who knows exactly the first `known` items.
function place(count: number, known: number) {
  let s = startPlacement(count)
  let asked = 0
  for (let i = nextItem(s); i !== null; i = nextItem(s)) { s = answer(s, i < known); asked++ }
  return { s, asked }
}

describe('placementItems', () => {
  it("takes each level's last graded challenge and skips levels without one", () => {
    const files: Record<string, ParsedLesson> = {
      a: lesson([graded('first'), graded('last')]),
      b: lesson([step()]),                                                          // reading only
      c: lesson([step({ project: { kind: 'wpf', files: [] }, tests: 'x', challenge: { lang: 'xaml', code: '' } as any })]),
      d: lesson([graded('only')]),
    }
    const levels = ['a', 'b', 'c', 'd', 'missing'].map((file, i) => ({ level: i, title: file, file }))
    const items = placementItems(levels, f => files[f] ?? null)
    expect(items.map(i => [i.index, i.step.challenge!.code])).toEqual([[0, 'last'], [3, 'only']])
  })
})

describe('the search', () => {
  it('finds the exact boundary for every learner, within the question limit', () => {
    for (const count of [1, 2, 5, 11, 37]) {
      for (let known = 0; known <= count; known++) {
        const { s, asked } = place(count, known)
        expect(s.lo).toBe(known)
        expect(asked).toBeLessThanOrEqual(maxQuestions(count))
      }
    }
  })

  it('asks the middle first and records each answer', () => {
    let s = startPlacement(37)
    expect(nextItem(s)).toBe(18)
    s = answer(s, false)
    expect(nextItem(s)).toBe(9)
    expect(s.answers).toEqual([{ item: 18, passed: false }])
  })

  it('has nothing to ask with no items', () => {
    expect(nextItem(startPlacement(0))).toBeNull()
    expect(maxQuestions(0)).toBe(0)
  })
})

describe('startingIndex', () => {
  // Items at level positions 0, 3 and 4 of a 6-level course.
  const items = [0, 3, 4].map(index => ({ index, level: index, title: '', step: step() }))
  it('starts at the beginning when nothing is known', () => {
    expect(startingIndex({ count: 3, lo: 0, hi: 0, answers: [] }, items, 6)).toBe(0)
  })
  it('starts just after the last known item, at any level without a challenge in between', () => {
    expect(startingIndex({ count: 3, lo: 1, hi: 1, answers: [] }, items, 6)).toBe(1)
    expect(startingIndex({ count: 3, lo: 2, hi: 2, answers: [] }, items, 6)).toBe(4)
  })
  it('is past the end when everything is known', () => {
    expect(startingIndex({ count: 3, lo: 3, hi: 3, answers: [] }, items, 6)).toBe(6)
  })
})
