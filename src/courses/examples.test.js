import { describe, expect, it } from 'vitest'
import { readExample } from '../components/lesson/examples/readExample.js'

const files = import.meta.glob('./*/*-*/*.js', { eager: true, import: 'default' })

describe('every worked example of every lesson', () => {
  it('has a title and something to show the learner', () => {
    const empty = []
    for (const [file, lesson] of Object.entries(files)) {
      for (const source of lesson?.examples ?? []) {
        const { title, code, steps, written } = readExample(source)
        const blankStep = steps.some(step => !step.expression && !step.text)
        if (!title || blankStep || (!code && !written && steps.length === 0)) empty.push(`${file}: ${title || '(no title)'}`)
      }
    }
    expect(empty).toEqual([])
  })
})
