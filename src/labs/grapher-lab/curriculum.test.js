// Every step's checks pass on the reference project after the step and fail on the project before
// it, so each check tests something the step added. Try-it calls run on the reference.
import { describe, expect, it } from 'vitest'
import { MODULES, STEPS } from './curriculum.js'
import { grade, runDirect, runProgram } from './runner-core.js'
import { referenceFiles, referenceSource, unexplainedLines } from './reference.js'
import { checkProject } from './modules.js'

// Every module opens with recall questions (except the first) and ends with an explain-it-back question.

const run = (source, calls) => { try { return runDirect(source, calls) } catch (error) { return calls.map(() => ({ ok: false, error: error.message })) } }

describe('Grapher Lab curriculum', () => {
  it('has unique ids and the fields every step needs', () => {
    expect(new Set(STEPS.map(s => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      for (const field of ['id', 'module', 'title', 'objective', 'why', 'math', 'predict', 'code', 'explain', 'tryIt', 'checks', 'quiz']) expect(s[field], `${s.id}.${field}`).toBeTruthy()
      for (const q of s.quiz) expect(q.answer).toBeLessThan(q.options.length)
      for (const item of s.recall ?? []) expect(item.q && item.a, s.id + ' recall').toBeTruthy()
      if (s.proof) expect(s.proof.title && s.proof.claim && s.proof.steps.length, s.id + ' proof').toBeTruthy()
      if (s.project) expect(s.project.title && s.project.text, s.id + ' project').toBeTruthy()
      if (s.explainBack) expect(s.explainBack.prompt && s.explainBack.model, s.id + ' explainBack').toBeTruthy()
    }
  })

  it('defines every top-level name once in the finished project', () => {
    const names = Object.values(referenceFiles(STEPS.length)).flatMap(text => [...text.matchAll(/^(?:export\s+)?(?:function\s+|const\s+)([A-Za-z_$][\w$]*)/gm)].map(m => m[1]))
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([])
  })

  it('opens reworked modules with recall and closes them with explain it back', () => {
    MODULES.forEach((module, m) => {
      const steps = STEPS.filter(s => s.module === module)
      if (m > 0) expect(steps[0].recall?.length, module + ' recall').toBeGreaterThanOrEqual(3)
      expect(steps.at(-1).explainBack, module + ' explain it back').toBeTruthy()
    })
  })

  describe.each(STEPS.map((step, index) => [step.id, index]))('%s', (id, index) => {
    const step = STEPS[index]
    const after = referenceSource(index + 1)
    const before = referenceSource(index)

    it('has files whose imports and exports fit together', () => {
      expect(checkProject(referenceFiles(index + 1)).map(p => p.message)).toEqual([])
    })

    it('passes every check on the reference', () => {
      const results = run(after, step.checks.map(c => c.call))
      step.checks.forEach((check, i) => expect(grade(check, results[i]), `${check.call} → ${JSON.stringify(results[i])}`).toBe(true))
    })

    it('fails at least one check before the step', () => {
      const results = run(before, step.checks.map(c => c.call))
      expect(step.checks.some((check, i) => !grade(check, results[i]))).toBe(true)
    })

    it('draws its picture without an error', () => {
      if (!step.picture) return
      expect(runProgram(after, [], step.picture).pictureError).toBe(null)
    })

    it('runs its try-it calls', () => {
      const results = run(after, step.tryIt)
      results.forEach((result, i) => { if (!result.ok) expect(result.error, step.tryIt[i]).toMatch(/symbol|missing|Unexpected|Expected|know|differentiate|parallel|singular|basis|diagonalizable|inverse|cannot/) })
    })

    it('explains every line it adds or changes', () => {
      expect(unexplainedLines(index)).toEqual([])
    })

    it('quotes explained lines from its own code', () => {
      const code = step.code.map(op => op.append ?? op.code).join('\n')
      for (const line of step.explain) expect(code, line.code).toContain(line.code.trim())
    })
  })
})

describe('value display', async () => {
  const { literal } = await import('./values.jsx')
  it('writes values as JavaScript literals', () => {
    expect(literal({ value: 5, end: 4 })).toBe('{ value: 5, end: 4 }')
    expect(literal([1, 'a', NaN, { __fn: 'f' }])).toBe('[1, "a", NaN, function f]')
  })
})
