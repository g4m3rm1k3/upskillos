// The lab's help agrees with the engine: every listed command exists and its example runs, wrong
// calls get a usage message instead of a JavaScript error, Graphs entries are read as the right kind
// of curve, and every problem's check command is split off and runs on the reference project.
import { describe, expect, it } from 'vitest'
import { STEPS } from './curriculum.js'
import { PROBLEMS } from './problems.js'
import { referenceSource } from './reference.js'
import { loadFunctions, runDirect } from './runner-core.js'
import { COMMAND_HELP, errorNote, normalizeLine, readGraphEntry, sliderLines, splitCheck, usageProblem, valueNote } from './help.js'

const source = referenceSource(STEPS.length)
const { run } = loadFunctions(source, ['run'])

describe('Calculator command help', () => {
  it.each(COMMAND_HELP.map(c => [c.name, c]))('%s: the example is a correct call and runs', (name, c) => {
    expect(usageProblem(c.example)).toBe(null)
    expect(() => run(c.example, {})).not.toThrow()
  })
  it('catches the calls that used to end in a JavaScript error', () => {
    for (const line of ['integral(x^2, 0, 1)', 'odeSolve(-0.5, 100)', 'nDeriv(x^2, x)', 'zeros(x^2 - 2)']) {
      expect(() => run(line, {}), line).toThrow()
      expect(usageProblem(line), line).toMatch(/takes \d/)
    }
    expect(usageProblem('eigVl([[1, sqrt(2)], [0, 1]])')).toMatch(/plain numbers/)
    expect(usageProblem('eigVl(5)')).toMatch(/one matrix/)
  })
  it('reads a minus sign copied from a prompt', () => {
    expect(run(normalizeLine('det([[2, 2], [−1, 1]])'), {})).toBe(4)
  })
  it('explains log, undefined values and asymptotes', () => {
    expect(errorNote('log(100)', 'I don\'t know the function "log"')).toMatch(/ln\(x\)\/ln\(10\)/)
    expect(valueNote('sqrt(-1)', run('sqrt(-1)', {}))).toMatch(/Undefined/)
    expect(valueNote('1/0', run('1/0', {}))).toMatch(/asymptote/)
    expect(valueNote('tan(pi/2)', run('tan(pi/2)', {}))).toMatch(/rounded/)
    expect(valueNote('2+3', 5)).toBe(null)
    // ln(0) is −∞ for a logarithm reason, not a division one.
    expect(valueNote('ln(0)', run('ln(0)', {}))).toMatch(/ln 0 has no value/)
    expect(valueNote('1/0', run('1/0', {}))).toMatch(/dividing/)
    // A project function typed on the Calculator page names the calculator's command instead of a bare symbol error.
    let error = ''
    try { run('eigenvalues([[5, 2], [2, 2]])', {}) } catch (e) { error = e.message }
    expect(errorNote('eigenvalues([[5, 2], [2, 2]])', error)).toMatch(/eigVl/)
    expect(errorNote('sqrt([1])', error)).toBe(null)
  })
  it('every Check command in a prompt that names the Calculator page runs on the Calculator', () => {
    for (const p of PROBLEMS) {
      const check = splitCheck(p.prompt)
      if (!check.calculator) continue
      expect(() => run(check.call, {}), `${p.id}: ${check.call}`).not.toThrow()
    }
  })
})

describe('Graphs entries', () => {
  it.each([
    ['x^2', 'function'], ['y = sin(x)', 'function'], ['g(x) = x + 1', 'function'], ['x^2 + y^2 = 9', 'implicit'],
    ['y = x y', 'implicit'], ['x = 3', 'implicit'], ['r = 2cos(3t)', 'polar'], ['r = 1 + cos(θ)', 'polar'],
    ['(cos(t), sin(t))', 'parametric'], ["y' = x - y", 'slopefield'], ['y′ = y', 'slopefield'], ['', 'empty'], ['a = b = c', 'error'],
    ['y < x^2', 'inequality'], ['x^2 + y^2 <= 9', 'inequality'], ['y ≥ 1', 'inequality'], ['x^2 {x < 0}', 'function'], ['y = x {0 <= x <= 2}', 'function'],
    ['x^2 {x}', 'error'], ['1 < y < 2', 'error'], ['r = cos(t/2), 0, 4pi', 'polar'], ['(cos(t), sin(t)), 0, pi', 'parametric'], ['r = t, 1', 'error'],
  ])('%s is a %s', (text, kind) => expect(readGraphEntry(text).kind).toBe(kind))
  it('reads conditions and t-ranges', () => {
    expect(readGraphEntry('x^2 {-1 <= x < 2}').domain).toEqual([{ expr: '(-1) - (x)', op: '<=' }, { expr: '(x) - (2)', op: '<' }])
    expect(readGraphEntry('y ≥ x').op).toBe('>=')
    expect(readGraphEntry('r = cos(t/2), 0, 4pi')).toMatchObject({ expr: 'cos(t/2)', t0: '0', t1: '4pi' })
    expect(readGraphEntry('(cos(t), sin(t))')).toMatchObject({ x: 'cos(t)', y: 'sin(t)', t0: '0', t1: '2pi' })
  })
  it('offers a slider for each number defined with :=, the last definition winning', () => {
    expect(sliderLines(['a:=2', 'f(x):=x^2', 'b := -1.5', 'r:=pi', 'a:=3'])).toEqual([{ index: 2, name: 'b', value: -1.5 }, { index: 4, name: 'a', value: 3 }])
  })
})

describe('Problem checks', () => {
  const withCheck = PROBLEMS.filter(p => /Check[^`]*:\s*`/.test(p.prompt))
  it('split off every check command at the end of a prompt', () => {
    for (const p of withCheck) expect(splitCheck(p.prompt).call, p.id).toBeTruthy()
  })
  it.each(withCheck.map(p => [p.id, splitCheck(p.prompt)]))('%s: the check runs on the reference project', (id, check) => {
    if (check.calculator) expect(() => run(check.call, {})).not.toThrow()
    else { const [result] = runDirect(source, [check.call]); expect(result.ok, result.error).toBe(true) }
  })
})
