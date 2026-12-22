import { describe, expect, it } from 'vitest'
import { checkDoc, traceability } from './checks.js'
import { exampleDoc } from './example.js'
import { qualityLabDoc } from './example-quality-lab.js'

// The examples are what a learner copies: each must pass its own review.
describe('the examples', () => {
  for (const [name, make] of [['Pinecrest', exampleDoc], ['Quality Lab', qualityLabDoc]]) {
    it(`${name} has nothing to fix`, () => {
      expect(checkDoc(make()).filter(c => c.level === 'warn').map(c => `${c.sec}: ${c.text}`)).toEqual([])
    })
  }
  it('Quality Lab traces every objective to stories and tests', () => {
    const t = traceability(qualityLabDoc())
    expect(t.gaps).toEqual({ objectives: [], needs: [], untested: [] })
  })
})
