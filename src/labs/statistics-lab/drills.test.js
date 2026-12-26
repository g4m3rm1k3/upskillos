// Every coding drill in real Python, on several sets of numbers: the solution passes, what the editor
// opens with does not, and an answer typed in as a number fails on the other numbers.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../python-steps/exerciseRunner.js'
import { LESSONS } from './curriculum.js'
import { DRILLS } from './lessons/drills/index.js'
import { givenFor } from './Drills.jsx'
import { drillProgram, readGrades } from './python.js'

let py
beforeAll(async () => {
  py = await startPython()
  await py.loadPackage(['numpy', 'pandas', 'scipy'])
}, 300000)

function grade(drill, code, seed) {
  const scope = py.toPy({ __name__: '__main__' })
  try { return readGrades(py.runPython(drillProgram({ ...drill, code, ...givenFor(drill, seed) }), { globals: scope })) } finally { scope.destroy() }
}
const passes = checks => checks.every(c => c.pass)

it('gives every lesson three drills, one of them a mistake to fix', () => {
  expect(Object.keys(DRILLS)).toEqual(LESSONS.map(l => l.id))
  for (const [id, drills] of Object.entries(DRILLS)) { expect(drills, id).toHaveLength(3); expect(drills.filter(d => d.fix), id).toHaveLength(1) }
})

describe.each(Object.entries(DRILLS))('%s', (id, drills) => {
  it.each(drills.map(d => [d.title, d]))('%s', (title, drill) => {
    expect(drill.ask && drill.hint && drill.why).toBeTruthy()
    for (const w of drill.wants) expect(drill.ask + drill.start, w).toContain(w)
    for (const seed of [1, 22, 333, 4444, 55555]) {
      const given = givenFor(drill, seed).given
      expect(given).not.toMatch(/undefined|NaN/)
      const right = grade(drill, drill.solution, seed)
      expect(right.filter(c => !c.pass), `solution, seed ${seed}\n${given}`).toEqual([])
      expect(right).toHaveLength(drill.wants.length + 1)
      expect(passes(grade(drill, drill.start, seed)), `start, seed ${seed}\n${given}`).toBe(false)
    }
  }, 120000)
})

describe('what the checks say', () => {
  const drill = DRILLS['stat-center'][0]
  it('says too large, too small, missing, or rounded', () => {
    expect(grade(drill, 'average = 1000', 1)[0].message).toMatch(/too large/)
    expect(grade(drill, 'average = None', 1)[0].message).toMatch(/still None/)
    expect(grade(drill, 'x = 1', 1)[0].message).toMatch(/no variable/)
    expect(grade(DRILLS['stat-two-props'][0], 'pooled = round((bad_a + bad_b) / (n_a + n_b), 2)\nz = 0', 1)[0].message).toMatch(/Do not round/)
    expect(grade(DRILLS['stat-center'][2], 'gap = 0\npulled = "it\'s “up”"', 1)[1].message).toMatch(/it's “up”/)
  })
  it('does not accept an answer typed in as a number', () => {
    const given = givenFor(drill, 1).given, xs = JSON.parse(given.split('= ')[1])
    const checks = grade(drill, `average = ${xs.reduce((a, b) => a + b, 0) / xs.length}`, 1)
    expect(checks[0].pass).toBe(true)
    expect(checks.at(-1)).toMatchObject({ pass: false, name: 'Works on other numbers too' })
  })
})
