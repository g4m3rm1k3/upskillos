// The "Understand it first" walks: every question is checkable, explained, and accepts its own answer.
import { describe, expect, it } from 'vitest'
import { STEPS } from './curriculum.js'
import { mathsRight } from './maths.js'

const walked = STEPS.filter(s => s.walk)

describe('understand-it-first walks', () => {
  it('lesson 0.1 opens with one', () => {
    expect(walked.map(s => s.id)).toContain('fcu-0-1-lamp')
  })
  it.each(walked.map(s => [s.id, s]))('%s: every step says something and every question is sound', (_id, lesson) => {
    lesson.walk.forEach((step, i) => {
      expect(step.say?.trim().length > 20, `${lesson.id} step ${i + 1} says something`).toBe(true)
      const q = step.ask
      if (!q) return
      expect(['number', 'choice'], `${lesson.id} step ${i + 1} kind`).toContain(q.kind)
      expect(q.prompt && q.hint && q.why, `${lesson.id} step ${i + 1} has a prompt, a hint and a reason`).toBeTruthy()
      if (q.kind === 'choice') expect(q.options, `${lesson.id} step ${i + 1}`).toContain(q.answer)
      expect(mathsRight(q, q.kind === 'choice' ? q.answer : String(q.answer)), `${lesson.id} step ${i + 1} accepts its answer`).toBe(true)
    })
  })
  it('the walk ends with a step to build from, not a question', () => {
    for (const s of walked) expect(s.walk.at(-1).ask, s.id).toBeUndefined()
  })
})
