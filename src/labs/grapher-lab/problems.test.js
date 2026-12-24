// Problem answers agree with the reference calculator, and every problem belongs to a module. Lines with
// := or ans need earlier lines, and d(...) lines print a formula the learner evaluates, so they are skipped.
import { describe, expect, it } from 'vitest'
import { MODULES, STEPS } from './curriculum.js'
import { PROBLEMS } from './problems.js'
import { referenceSource } from './reference.js'
import { loadFunctions, matches, runDirect } from './runner-core.js'

const { run } = loadFunctions(referenceSource(STEPS.length), ['run'])

describe('Grapher Lab problems', () => {
  it('have unique ids and real modules', () => {
    expect(new Set(PROBLEMS.map(p => p.id)).size).toBe(PROBLEMS.length)
    for (const p of PROBLEMS) expect(MODULES, p.id).toContain(p.module)
  })
  it.each(PROBLEMS.filter(p => p.open?.page === 'calculator' && !/:=|ans|^d\(/.test(p.open.line)).map(p => [p.id, p]))('%s: the prefilled line gives the answer', (id, p) => {
    const value = run(p.open.line, {})
    const tolerance = p.tolerance ?? 1e-6
    expect(Array.isArray(value) ? value.some(v => matches(v, p.answer, tolerance)) : matches(value, p.answer, tolerance), String(value)).toBe(true)
  })
  it.each(PROBLEMS.filter(p => p.console).map(p => [p.id, p]))('%s: the console call gives the answer', (id, p) => {
    const [result] = runDirect(referenceSource(STEPS.length), [p.console])
    expect(result.ok, result.error).toBe(true)
    expect(matches(result.value, p.answer, p.tolerance ?? 1e-6)).toBe(true)
  })
})
