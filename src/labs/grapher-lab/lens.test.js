// "Open in CodeLens" sends each step's program to CodeLens's own JavaScript stepper. Here every step's
// program runs in that stepper: it must parse, use only features the stepper supports, finish without
// an error. Steps listed as long in lens-calls.js must stop only at CodeLens's size limits.
import { describe, expect, it } from 'vitest'
import { run } from '../../engines/js/interpreter/interpreter.js'
import { STEPS } from './curriculum.js'
import { JAVASCRIPT_EXECUTION_LIMITS as LIMITS } from '../codelens/codelens/interpreter/executionLimits'
import { lensCall, lensIsLong, lensProgram, plainNote, withComments } from './lens.js'

describe('Open in CodeLens', () => {
  it('writes each line note above its line as a comment', () => {
    const code = 'function f(x) {\n  return x * 2\n}'
    expect(withComments(code, [{ code: 'function f(x) {', meaning: 'Double a number.' }, { code: '  return x * 2', meaning: 'Twice **x**: $2x$.' }]))
      .toBe('// Double a number.\nfunction f(x) {\n  // Twice x: 2x.\n  return x * 2\n}')
  })
  it('turns notes into plain text', () => {
    expect(plainNote('The **degree** of `v`, $\\deg v$.')).toBe('The degree of v, deg v.')
  })
  it.each(STEPS.map((s, i) => [s.id, i]).filter(([, i]) => lensCall(STEPS[i])))('%s runs in the CodeLens stepper', (id, i) => {
    const program = lensProgram(i)
    const result = run(program, { limits: LIMITS })
    // A long step must stop only at CodeLens's size limits, never at an error in the program.
    if (lensIsLong(STEPS[i])) expect(result.error?.message, `${id} is listed in LONG but fits now: take it out`).toMatch(/limit/)
    else expect(result.error ?? null, `${id}: ${result.error?.message}\n${program.slice(0, 400)}`).toBe(null)
  })
})
