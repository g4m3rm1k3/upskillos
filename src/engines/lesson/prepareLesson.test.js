import { describe, expect, it } from 'vitest'
import { prepareLesson } from './prepareLesson.js'

describe('prepareLesson', () => {
  it('adds no text that the author did not write', () => {
    const rigor = { prose: ['Why it holds.'], callouts: [] }
    const lesson = prepareLesson({ title: 'Limits', intuition: { prose: ['Look.'] }, math: { prose: ['x'] }, rigor })
    expect(lesson.hook).toEqual({})
    expect(lesson.intuition.callouts).toEqual([])
    expect(lesson.math.callouts).toEqual([])
    expect(lesson.rigor).toEqual(rigor)
  })

  it('reads a hook written as plain text', () => {
    expect(prepareLesson({ hook: 'Once upon a time' }).hook).toEqual({ realWorldContext: 'Once upon a time' })
  })

  it('passes a lesson that has not loaded through', () => expect(prepareLesson(null)).toBeNull())
})
