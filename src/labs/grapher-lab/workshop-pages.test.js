// The Simulation, Geometry and Matrix pages run the reference engine here: every preset and starting
// example must draw without an error and give the answers the help text promises.
import { describe, expect, it } from 'vitest'
import { STEPS } from './curriculum.js'
import { referenceSource } from './reference.js'
import { runProgram } from './runner-core.js'
import { GEOMETRY_CALLS, GEOMETRY_START, MATRIX_EXAMPLES, SIM_CALLS, SIM_PRESETS, geometryPicture, matrixCalls, readGeometry, readMatrix, simulationPicture, toCsv } from './workshop-pages.js'

const SOURCE = referenceSource(STEPS.length)
const value = r => { expect(r.ok, r.error).toBe(true); return r.value }

describe('Simulation page', () => {
  for (const preset of SIM_PRESETS) {
    it(`runs the ${preset.label} preset and animates it`, () => {
      const out = runProgram(SOURCE, SIM_CALLS, simulationPicture(preset.setup, []))
      expect(out.pictureError).toBe(null)
      expect(value(out.results[0])).toBe(null)
      expect(out.frames.length).toBeGreaterThan(10)
      expect(value(out.results[1]).steps).toBeGreaterThan(100)
    })
  }
  it('lands the projectile where the formulas say', () => {
    const out = runProgram(SOURCE, SIM_CALLS, simulationPicture(SIM_PRESETS[0].setup, []))
    const { highest } = value(out.results[1])
    expect(highest).toBeCloseTo(100 / (2 * 9.8), 2)
  })
  it('uses names defined on the Calculator page', () => {
    const out = runProgram(SOURCE, SIM_CALLS, simulationPicture({ ...SIM_PRESETS[2].setup, ax: '-k x' }, ['k:=9']))
    const { last } = value(out.results[1])
    expect(last.x).toBeCloseTo(2 * Math.cos(3 * 10), 3)
  })
  it('keeps the orbit closed with RK4 and lets Euler drift', () => {
    const radius = method => {
      const out = runProgram(SOURCE, SIM_CALLS, simulationPicture({ ...SIM_PRESETS.at(-1).setup, vx: '0', vy: '1', time: String(2 * Math.PI), method }, []))
      const { last } = value(out.results[1])
      return Math.hypot(last.x, last.y)
    }
    expect(radius('rk4')).toBeCloseTo(1, 4)
    expect(radius('euler')).toBeGreaterThan(1.05)
  })
  it('reports a bad formula and a bad time step', () => {
    expect(value(runProgram(SOURCE, SIM_CALLS, simulationPicture({ ...SIM_PRESETS[0].setup, ay: '-9.8 +' }, [])).results[0])).toMatch(/./)
    expect(value(runProgram(SOURCE, SIM_CALLS, simulationPicture({ ...SIM_PRESETS[0].setup, dt: '0' }, [])).results[0])).toMatch(/positive/)
  })
  it('writes the data as CSV', () => {
    expect(toCsv([[0, 1, 2, 3, 4]])).toBe('t,x,y,vx,vy\n0,1,2,3,4')
  })
})

describe('Geometry page', () => {
  it('reads points, lines and circles', () => {
    const { objects, errors } = readGeometry(GEOMETRY_START)
    expect(errors).toEqual([])
    expect(objects.map(o => o.kind)).toEqual(['point', 'point', 'point', 'line', 'line', 'circle', 'circle3'])
    expect(objects[4].through[1]).toEqual({ x: '5', y: '-2' })
  })
  it('explains mistakes with their line numbers', () => {
    const { errors } = readGeometry('A = (1, 2)\nL = line(A, Z)\nA = (0, 0)\n3 = (1, 1)\nk = circle(A)')
    expect(errors.map(e => e.line)).toEqual([2, 3, 4, 5])
    expect(errors[0].message).toMatch(/Z is not a point/)
  })
  it('finds every intersection with the learner\'s functions', () => {
    const { objects } = readGeometry('A = (0, 0)\nL = line(A, (1, 1))\nM = line((0, 2), (2, 0))\nc = circle(A, 5)\nd = circle((6, 0), 5)')
    const out = runProgram(SOURCE, GEOMETRY_CALLS, geometryPicture(objects, []))
    expect(out.pictureError).toBe(null)
    expect(value(out.results[0])).toEqual([])
    const meets = Object.fromEntries(value(out.results[1]).map(m => [m.of, m.points]))
    expect(meets['L ∩ M'][0][0]).toBeCloseTo(1)
    expect(meets['c ∩ d'].map(p => p[1]).sort((a, b) => a - b)).toEqual([-4, 4])
    expect(meets['L ∩ c']).toHaveLength(2)
  })
  it('draws the starting example and reports collinear points', () => {
    expect(runProgram(SOURCE, GEOMETRY_CALLS, geometryPicture(readGeometry(GEOMETRY_START).objects, [])).pictureError).toBe(null)
    const { objects } = readGeometry('k = circle((0, 0), (1, 1), (2, 2))')
    const problems = value(runProgram(SOURCE, GEOMETRY_CALLS, geometryPicture(objects, [])).results[0])
    expect(problems[0].message).toMatch(/singular/)
  })
})

describe('Matrix page', () => {
  it('reads numbers and fractions, and rejects ragged rows', () => {
    expect(readMatrix('1 1/2\n-3, 4').matrix).toEqual([[1, 0.5], [-3, 4]])
    expect(readMatrix('1 2\n3').error).toMatch(/same number/)
    expect(readMatrix('1 x').error).toMatch(/not a number/)
  })
  it('row-reduces the three equations to x = 2, y = 3, z = −1, shown as fractions', () => {
    const results = runProgram(SOURCE, matrixCalls(readMatrix(MATRIX_EXAMPLES[0].text).matrix)).results
    const steps = value(results[0])
    expect(steps.at(-1).text.map(r => r.at(-1))).toEqual(['2', '3', '-1'])
    expect(steps.map(s => s.say)).toContain('R2 ÷ 5/3')
    expect(steps.every(s => !/\d\.\d{5}/.test(s.say))).toBe(true)
    expect(value(results[1])).toBe(3)
    expect(results).toHaveLength(2)
  })
  it('gives determinant, inverse, eigenvalues and rank of a square matrix', () => {
    const results = runProgram(SOURCE, matrixCalls([[2, 1], [1, 2]])).results
    expect(value(results[1])).toBe(2)
    expect(value(results[2])).toBeCloseTo(3)
    expect(value(results[3])[0][0]).toBeCloseTo(2 / 3)
    expect(value(results[4]).map(v => Math.round(v * 1e6) / 1e6)).toEqual([1, 3])
    const singular = runProgram(SOURCE, matrixCalls([[1, 2], [2, 4]])).results
    expect(value(singular[1])).toBe(1)
    expect(singular[3].error).toMatch(/singular/)
  })
})
