import { describe, expect, it } from 'vitest'
import { STEPS, referenceAfter } from './curriculum.js'
import { FILES, checkFiles, fileOf, fingerprint, joinFiles, projectMap, referenceFiles, splitCode, statements } from './project.js'
import { runDirect } from '../grapher-lab/runner-core.js'

const squash = t => t.replace(/\s+/g, '')

describe('the project files', () => {
  it('every lesson writes into its stage file, and the reference never fails the checks on files', () => {
    for (const k of [0, 10, 40, STEPS.length - 1]) expect(checkFiles(referenceFiles(k))).toEqual([])
    expect(fileOf(STEPS[0])).toBe('signals.js')
    expect(fileOf(STEPS.at(-1))).toBe('invention.js')
  })

  it('splitting an old codes.js puts every lesson\'s code back in its own file, in order', () => {
    for (let k = 0; k < STEPS.length; k++) {
      const split = splitCode(referenceAfter(k)), want = referenceFiles(k)
      expect(Object.keys(split).sort(), `after ${STEPS[k].num}`).toEqual(Object.keys(want).sort())
      for (const name of Object.keys(want)) expect(squash(split[name]), `${name} after ${STEPS[k].num}`).toBe(squash(want[name]))
    }
  })

  it('the joined files pass the same checks as the one file did', () => {
    for (const k of [5, 30, 60, STEPS.length - 1]) {
      const { source, error } = joinFiles(referenceFiles(k))
      expect(error).toBeUndefined()
      const step = STEPS[k], results = runDirect(source, step.checks.map(c => c.call))
      step.checks.forEach((c, i) => expect(results[i].ok, c.call).toBe(true))
    }
  })

  it('keeps a statement the lab doesn\'t know with the one before it', () => {
    const code = referenceAfter(12) + '\nfunction myHelper(x) {\n  return x\n}\n'
    const split = splitCode(code)
    expect(split[fileOf(STEPS[12])]).toContain('function myHelper')
  })

  it('reports a typo by file, and a name defined in two files', () => {
    expect(joinFiles({ 'signals.js': 'function a() {', 'logic.js': '' }).file).toBe('signals.js')
    expect(joinFiles({ 'signals.js': 'function a() {}', 'logic.js': 'const a = 1' }).error).toMatch(/both signals.js and logic.js/)
  })

  it('splits statements at depth 0 only, keeping comments with what follows', () => {
    expect(statements('// one\nconst A = {\n  x: `}`,\n}\nfunction f() {\n  return "{"\n}')).toEqual(['// one\nconst A = {\n  x: `}`,\n}', 'function f() {\n  return "{"\n}'])
  })

  it('maps which file uses which, and lower layers never use higher ones in the reference', () => {
    const { uses } = projectMap(referenceFiles(STEPS.length - 1))
    expect(Object.keys(uses['logic.js'])).toContain('signals.js')
    const order = FILES.map(f => f.name)
    for (const [file, from] of Object.entries(uses)) for (const other of Object.keys(from)) expect(order.indexOf(other), `${file} uses ${other}`).toBeLessThan(order.indexOf(file))
  })

  it('fingerprints tell different code apart', () => {
    expect(fingerprint('abc')).toBe(fingerprint('abc'))
    expect(fingerprint('abc')).not.toBe(fingerprint('abd'))
  })
})

describe('upgrading an old save', async () => {
  const { upgradeWork } = await import('./store.js')
  it('splits codes.js into files and shrinks each passed copy to a fingerprint', () => {
    const old = { code: referenceAfter(20), current: STEPS[20].id, passed: { [STEPS[3].id]: referenceAfter(3) }, quiz: {} }
    const work = upgradeWork(old)
    expect(work.code).toBeUndefined()
    expect(Object.keys(work.files)).toEqual(Object.keys(referenceFiles(20)))
    expect(work.passed[STEPS[3].id].length).toBeLessThan(20)
    expect(work.checkpoints).toEqual([])
    expect(upgradeWork(work)).toEqual(work)
  })
})
