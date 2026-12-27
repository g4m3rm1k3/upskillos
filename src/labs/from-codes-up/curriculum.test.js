import { describe, expect, it } from 'vitest'
import { STEPS, codeOf, referenceAfter, referenceBefore } from './curriculum.js'
import { grade, runDirect } from '../grapher-lab/runner-core.js'
import { FLOWS } from './flows.js'

// The later lessons run a whole computer, compiler included, which is slow on a busy machine.
describe('From Codes Up curriculum', { timeout: 120_000 }, () => {
  it('gives every lesson a unique id', () => {
    const ids = STEPS.map(s => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  describe.each(STEPS.map((step, index) => [step.id, step, index]))('%s', (_id, step, index) => {
    it('passes every check with the reference code', () => {
      const results = runDirect(referenceAfter(index), step.checks.map(c => c.call))
      const failed = step.checks.filter((c, i) => !grade(c, results[i])).map((c, i) => `${c.call} gave ${JSON.stringify(results[step.checks.indexOf(c)])}`)
      expect(failed).toEqual([])
    })

    it('fails its checks before the lesson\'s code is typed', () => {
      // Every check must test something this lesson adds: with only the earlier lessons' code, each fails.
      const results = runDirect(referenceBefore(index), step.checks.map(c => c.call))
      const passing = step.checks.filter((c, i) => grade(c, results[i])).map(c => c.call)
      expect(passing).toEqual([])
    })

    it('runs every try-it call without an error', () => {
      const results = runDirect(referenceAfter(index), step.tryIt)
      expect(results.filter(r => !r.ok).map(r => r.error)).toEqual([])
    })

    it('has quiz answers that point at an option, each with a reason', () => {
      for (const q of step.quiz) {
        expect(q.options[q.answer]).toBeTruthy()
        expect(q.why.length).toBeGreaterThan(20)
      }
    })

    it('keeps code lines within 72 characters, so nothing scrolls sideways', () => {
      const long = codeOf(step).flatMap(code => code.split('\n')).filter(line => line.length > 72)
      expect(long).toEqual([])
    })

    it('has a flow chart whose trace runs on the reference', () => {
      const flow = FLOWS[step.flow.id]
      expect(flow).toBeTruthy()
      for (const example of flow.examples) {
        const frames = flow.trace(example.input)
        expect(frames.length).toBeGreaterThan(1)
        for (const frame of frames) {
          expect(flow.blocks[frame.at]).toBeTruthy()
          for (const via of [].concat(frame.via ?? [])) expect(flow.edges[via]).toBeTruthy()
        }
      }
    })
  })
})
