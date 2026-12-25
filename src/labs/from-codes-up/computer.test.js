import { describe, expect, it } from 'vitest'
import { runDirect } from '../grapher-lab/runner-core.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { CHALLENGES, EXAMPLES, casesOf, layout, machineCall, memoryAt, mergeRuns, outOf, withValues } from './computer.js'

const lab = joinFiles(referenceFiles(STEPS.length - 1)).source
const run = src => runDirect(lab, [machineCall(src)])[0].value

describe('My Computer', () => {
  it('runs a program on the machine, step by step, and the replay ends where the run did', () => {
    const r = run('out = 5 + 3'), { labels } = layout(r.asm.v)
    expect(r.run.v.halted).toBe(true)
    expect(r.run.v.mem[labels.out]).toBe(8)
    expect(memoryAt(r.run.v, r.run.v.steps.length)).toEqual(r.run.v.mem)
    expect(outOf(r.asm.v, r.run.v).value).toBe(8)
  })

  it('every example runs to HALT', () => {
    for (const e of EXAMPLES) expect(run(e.src).run.v.halted, e.label).toBe(true)
    const wrap = run('out = 4095 + 1')
    expect(outOf(wrap.asm.v, wrap.run.v).value).toBe(0)
  })

  it('every challenge\'s hidden program passes its cases, and writing the answer in fails', () => {
    for (const c of CHALLENGES) {
      for (const { values, src } of casesOf(c, c.solution)) {
        const r = run(src)
        expect(outOf(r.asm.v, r.run.v).value, `${c.id} ${values}`).toBe(c.expect(...values))
      }
      const cheat = `${c.start} out = ${c.expect(...c.cases[0])}`
      const results = casesOf(c, cheat).map(({ values, src }) => { const r = run(src); return outOf(r.asm.v, r.run.v).value === c.expect(...values) })
      expect(results.every(Boolean), c.id).toBe(false)
    }
  })

  it('a program that doesn\'t set its starting values can\'t be checked', () => {
    expect(withValues('out = 6 + 7', { x: 1 })).toBeNull()
    expect(withValues('x = 6 y = 7 out = x', { x: 2, y: 3 })).toBe('x = 2 y = 3 out = x')
    expect(withValues('box = 1 x = 6', { x: 2 })).toBe('box = 1 x = 2')
  })

  it('a project without a compiler runs the lab\'s compiler and says so; a loop that never ends stops', () => {
    const early = joinFiles(referenceFiles(STEPS.findIndex(s => s.num === '3.10'))).source
    const labR = run('out = 2 + 2')
    const mine = runDirect(early, [machineCall('out = 2 + 2', { asm: labR.asm.v, words: labR.words.v })])[0].value
    const m = mergeRuns(mine, labR)
    expect(m.asm.yours).toBe(false)
    expect(m.words.yours).toBe(true)
    expect(m.run.yours).toBe(true)
    expect(outOf(m.asm.v, m.run.v).value).toBe(4)
    const forever = run('x = 1 while x { out = out + 1 }')
    expect(forever.run.v.halted).toBe(false)
  })
})
