// Every task of the bottle program, in real Python: the finished program passes, the program from
// the task before doesn't, and the mistakes we expect get the help written for them.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../python-steps/exerciseRunner.js'
import { modelSteps } from './lessons/temperatureModel.js'
import { checkProgram, readGrade, setupFor } from './python.js'

const TASKS = modelSteps.flatMap(step => step.code)
const task = (id) => TASKS.find(t => t.id === id)
let py
beforeAll(async () => {
  py = await startPython()
  await py.loadPackage(['matplotlib'])
  py.runPython("import os; os.environ['MPLBACKEND'] = 'Agg'")
}, 300000)

function grade(code, wanted) {
  const scope = py.toPy({ __name__: '__main__' })
  let output = ''
  py.setStdout({ batched: text => { output += `${text}\n` } })
  try {
    py.runPython(setupFor(code), { globals: scope })
    py.runPython(code, { globals: scope })
    return { ...readGrade(py.runPython(checkProgram(wanted, output), { globals: scope })), output }
  } finally { scope.destroy() }
}

describe('the bottle program', () => {
  it.each(TASKS.map((t, i) => [t.id, t, i]))('%s: the answer passes, and the program before it does not', (_, t, i) => {
    expect(grade(t.program, t)).toMatchObject({ right: true, say: expect.not.stringMatching(/[{}]/) })
    const before = grade(TASKS[i - 1]?.program ?? '', t)
    expect(before.right).toBe(false)
    expect(before.say).not.toMatch(/[{}]/)
  })

  it('shows only lines that are in the finished program', () => {
    for (const t of TASKS) for (const line of t.lines.split('\n')) expect([t.id, t.program.includes(line)]).toEqual([t.id, true])
  })

  it.each([
    ['data', c => c.replace('98.0, ', ''), 'You have 5 temperatures and 4 pressures'],
    ['scatter', c => c.replace('(temperature, pressure)', '(pressure, temperature)'), 'the pressure is along the bottom'],
    ['scatter', c => c.replace('plt.show()', ''), 'No graph was shown'],
    ['labels', c => c.replace(' in kPa', ''), 'Now add the units'],
    ['choose', c => c.replace('(80, 125)', '(0, 140)'), 'only use 14% of the height'],
    ['choose', c => c.replace('(80, 125)', '(95, 125)'), 'cut off'],
    ['rule', c => c.replace('return ', ''), 'forget the word `return`'],
    ['rule', c => c.replace('start + slope * t', '(start + slope) * t'), 'should be the starting value, 86'],
    ['tune', c => c.replace('start = 90', 'start = 86'), 'kPa too low'],
    ['slope', c => c.replace('def rule', 'slope = 0.33\ndef rule'), 'The last `slope = …` wins'],
    ['misses', c => c.replace('p - rule(t)', 'rule(t) - p'), 'wrong way round'],
    ['misses', c => c.replace('    misses.append', 'misses.append').replace('    print(t, miss)', ''), 'has 1 misses'],
    ['measure', c => c.replace('(80, 125)', '(80, 118)'), 'Your side ends at 118'],
    ['cold', c => c.replace('(-300, 100)', '(0, 100)'), 'outside of the picture'],
    ['careful', c => c.replace(' or t > 85', ''), 'Check both sides'],
    ['careful', c => c.replace('    return rule(t)\nprint', '        return rule(t)\nprint'), 'no answer comes back'],
  ])('%s: explains a mistake (%#)', (id, spoil, say) => {
    const code = spoil(task(id).program)
    expect(code).not.toBe(task(id).program)
    expect(grade(code, task(id))).toMatchObject({ right: false, say: expect.stringContaining(say) })
  })

  it('takes other good choices too', () => {
    expect(grade(task('choose').program.replace('(80, 125)', '(90, 120)'), task('choose')).right).toBe(true)
    expect(grade(task('tune').program.replace('start = 90', 'start = 89.5').replace('0.33', '0.34'), task('tune')).right).toBe(true)
  })

  it('prints what the text says it prints', () => {
    const { output } = grade(task('careful').program, task('careful'))
    const numbers = output.match(/-?\d+\.\d+(e-\d+)?/g).map(Number)
    for (const [value, digits] of [[0.327, 3], [90.33, 2], [118.1, 1], [0.3, 1], [29.6, 1], [-276.5, 1], [-0.5, 1]]) {
      expect([value, numbers.some(n => Math.abs(n - value) <= 0.51 * 10 ** -digits)]).toEqual([value, true])
    }
  })
})
