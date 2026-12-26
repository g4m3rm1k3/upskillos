import { describe, expect, it } from 'vitest'
import { series as css } from '../../../labs/css-mastery/series.js'
import { series as patterns } from '../../../labs/dsa-patterns/DSAPatternsPage.jsx'
import { series as react } from '../../../labs/react-mastery/series.js'
import { series as sicp } from '../../../labs/sicp-js/SICPPage.jsx'
import { seriesFrom } from './lessonSeries.ts'

it('names each lesson from its file, in file order, and refuses a file that does not fit', () => {
  const lesson = { id: 'x', title: 'X', series: { id: 's', title: 'S' }, segments: [], checkpoints: [] }
  expect(seriesFrom({ './lesson-02.js': lesson, './lesson-01.js': lesson }, /lesson-(.+)\.js$/).map(entry => entry.id)).toEqual(['01', '02'])
  expect(() => seriesFrom({ './notes.js': lesson }, /lesson-(.+)\.js$/)).toThrow('notes.js')
})

describe.each(Object.entries({ css, patterns, react, sicp }))('the %s series', (_name, series) => {
  it('has lessons, each with its own id', () => {
    expect(series.length).toBeGreaterThan(0)
    expect(new Set(series.map(entry => entry.lesson.id)).size).toBe(series.length)
  })

  it('has a step for every checkpoint it lists', () => {
    const missing = series.flatMap(({ id, lesson }) => lesson.checkpoints
      .filter(checkpoint => !lesson.segments.some(step => step.type === 'checkpoint' && step.id === checkpoint.id))
      .map(checkpoint => `${id}: ${checkpoint.id}`))
    expect(missing).toEqual([])
  })
})

it('starts the React series with its three starter lessons', () => {
  expect(react.slice(0, 4).map(entry => entry.id)).toEqual(['s1', 's2', 's3', '01'])
})
