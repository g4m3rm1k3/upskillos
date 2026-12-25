// Every practice generator, across many seeds: the question is well formed, its answer agrees with
// an independent recomputation (usually the reference engine), and the worked solution ends in the
// same answer. Every module and every toolkit skill has at least one generator.
import { describe, expect, it } from 'vitest'
import { MODULES, STEPS } from './curriculum.js'
import { referenceSource } from './reference.js'
import { loadFunctions } from './runner-core.js'
import { makeItem } from './practice-core.js'
import { ALL_GENERATORS, MODULE_GENERATORS } from './practice.js'
import { SKILLS } from './toolkit.js'

const NAMES = ['calculate', 'run', 'toScreenX', 'derivative', 'limit', 'limitAtInfinity', 'minOn', 'simpson', 'relatedRate', 'definite', 'toInfinity', 'parametricSlope', 'geometricSum', 'taylorCoefficients', 'cross2', 'matMul', 'solveSystem', 'determinant', 'fitLine', 'eigenvalues', 'gradient', 'doubleIntegral', 'flux', 'solveODE', 'eulerStep', 'linearSolution', 'charRoots', 'cmul', 'roots', 'landing', 'simulate', 'body', 'gravity', 'peak', 'range', 'finalSpeed', 'work', 'bounceTime', 'incline', 'tensions', 'collide', 'lineMeet', 'circlesMeet', 'sumOf', 'toFraction', 'truthTable', 'union', 'modInverse', 'powMod', 'hanoi', 'nCr', 'divisibleByAny', 'chance', 'allChoices', 'bayes', 'linearRecurrence', 'coinWays', 'dijkstra', 'graphFrom']
const E = loadFunctions(referenceSource(STEPS.length), NAMES)
const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 13)

function boldNumbers(text) {
  const out = []
  for (const [, raw] of text.matchAll(/\*\*([^*]+)\*\*/g)) {
    const s = raw.replace(/−/g, '-').replace(/^[a-z]\s*[=≈]\s*/i, '').replace(/[.,]$/, '').trim()
    const m = /^(-?\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?/.exec(s)
    if (m) out.push(m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]))
  }
  return out
}
const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b))

describe('Grapher Lab practice generators', () => {
  it('exist for every module and every toolkit skill', () => {
    for (const m of MODULES) expect(MODULE_GENERATORS.some(g => g.module === m), m).toBe(true)
    for (const s of SKILLS) expect(ALL_GENERATORS.some(g => g.skill === s.id), s.id).toBe(true)
    expect(new Set(ALL_GENERATORS.map(g => g.id)).size).toBe(ALL_GENERATORS.length)
  })
  it('loaded every engine function the checks use', () => {
    for (const n of NAMES) expect(typeof E[n], n).toBe('function')
  })
  it.each(ALL_GENERATORS.map(g => [g.id, g]))('%s: answers agree with an independent check and with the worked solution', (id, gen) => {
    for (const seed of SEEDS) {
      const item = makeItem(gen, seed)
      const where = `${id} seed ${seed}: ${item.prompt}`
      expect(Number.isFinite(item.answer), where).toBe(true)
      for (const text of [item.prompt, item.hint, item.solution]) {
        expect(typeof text === 'string' && text.length > 5, where).toBe(true)
        expect(text, where).not.toMatch(/undefined|NaN|Infinity|\[object/)
      }
      const tol = Math.max(1e-6, item.tolerance ?? 0)
      if (gen.verify) expect(near(gen.verify(item.data, E), item.answer, Math.max(tol, 1e-5)), `${where} — check gives ${gen.verify(item.data, E)}, answer ${item.answer}`).toBe(true)
      expect(boldNumbers(item.solution).some(n => near(n, item.answer, Math.max(5e-4, tol))), `${where} — solution: ${item.solution}`).toBe(true)
    }
  })
  it('makes the same question from the same seed', () => {
    for (const gen of ALL_GENERATORS) expect(makeItem(gen, 42).prompt).toBe(makeItem(gen, 42).prompt)
  })
})
