// Every task of the learners' programs, in real Python: the finished program passes, the program from
// the task before doesn't, and the mistakes we expect get the help written for them.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../python-steps/exerciseRunner.js'
import { LESSONS } from './lessons/index.js'
import { keyOf, markPlaces } from './places.js'
import { checkProgram, readGrade, setupFor } from './python.js'

const PROGRAMS = LESSONS.map(lesson => [lesson.file, lesson.steps.flatMap(step => step.code ?? [])])
const find = (file) => { const tasks = Object.fromEntries(PROGRAMS)[file]; return (id) => tasks.find(t => t.id === id) }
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

/** Does what the comments in the program say, step by step, with the lines of the finished program. */
function follow(code, task) {
  const answer = task.program.split('\n'), seen = {}
  const named = answer.map(line => { const key = keyOf(line); if (key) seen[key] = (seen[key] ?? 0) + 1; return key && `${key}#${seen[key]}` })
  const wanted = task.steps.map(step => (step.add ?? step.change ?? step.delete)?.replace(/^([^#]+)$/, '$1#1'))
  const kept = new Set(markedKeys(code)), done = new Set()
  const block = (key, adding) => {
    const from = named.indexOf(key)
    let to = from + 1
    while (to < answer.length && !(named[to] && (wanted.includes(named[to]) || (adding && kept.has(named[to])) || !adding))) to++
    return answer.slice(from, to)
  }
  const out = [], lines = markPlaces(code, task).split('\n')
  for (let i = 0; i < lines.length; i++) {
    const mark = lines[i].match(/^# ▼ Step (\d+)(.*)/)
    if (!mark) { out.push(lines[i]); continue }
    const step = task.steps[mark[1] - 1], key = wanted[mark[1] - 1]
    if (step.add && !done.has(key)) { done.add(key); out.push(...block(key, true)) }
    if (!step.add) { i++; if (step.change) out.push(...block(key, false)) }
  }
  return out.join('\n')
}
function markedKeys(code) {
  const seen = {}
  return code.split('\n').map(keyOf).filter(Boolean).map(key => { seen[key] = (seen[key] ?? 0) + 1; return `${key}#${seen[key]}` })
}

describe.each(PROGRAMS)('%s', (_, TASKS) => {
  it.each(TASKS.map((t, i) => [t.id, t, i]))('%s: every step has its place, and the lines work there', (_, t, i) => {
    const before = TASKS[i - 1]?.program ?? '', marked = markPlaces(before, t)
    t.steps.forEach((step, n) => { if (step.do) expect(marked).toContain(`# ▼ Step ${n + 1}`) })
    expect(t.steps.at(-1)).toMatch(/press Run/i)
    const built = follow(before, t)
    expect([built, grade(built, t)]).toEqual([built, expect.objectContaining({ right: true })])
  })

  it.each(TASKS.map((t, i) => [t.id, t, i]))('%s: the answer passes, and the program before it does not', (_, t, i) => {
    expect(grade(t.program, t)).toMatchObject({ right: true, say: expect.not.stringMatching(/[{}]/) })
    const before = grade(TASKS[i - 1]?.program ?? '', t)
    expect(before.right).toBe(false)
    expect(before.say).not.toMatch(/[{}]/)
  })

  it('shows only lines that are in the finished program', () => {
    for (const t of TASKS) for (const line of t.lines.split('\n')) expect([t.id, t.program.includes(line)]).toEqual([t.id, true])
  })
})

describe('the bottle program', () => {
  const task = find('bottle.py')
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

describe('the water program', () => {
  const task = find('water.py')
  it.each([
    ['clock', c => c.replace('(degrees, seconds)', '(seconds, degrees)'), 'seconds are along the bottom'],
    ['clock', c => c.replace('plt.xlabel("warmed by, in °C")', ''), 'has no name'],
    ['joules', c => c.replace('plt.ylabel("energy in J")', 'plt.ylabel("time in seconds")'), 'still says'],
    ['joules', c => c.replace('power = 300', 'power = 3000'), 'The heater has 300 W'],
    ['each', c => c.replace('e / d', 'd / e'), 'turn it round'],
    ['needs', c => c.replace('return ', ''), 'forget the word `return`'],
    ['needs', c => c.replace('[0, 40]', '[5, 40]').replace('needs(0)', 'needs(5)'), 'from 0 to 40'],
    ['second', c => c.replace('plt.figure()\n', ''), 'there are 1'],
    ['compare', c => c.replace('heat(1500, 20)]', 'heat(1500, 40)]'), 'for 20 degrees'],
    ['percent', c => c.replace(' * 100', ''), 'multiply by 100'],
    ['percent', c => c.replace('e - heat(g, 20)', 'heat(g, 20) - e'), 'wrong way round'],
    ['given', c => c.replace('70 - t', 't - 70'), 'below zero'],
    ['search', c => c.replace('got(settled) < given', 'got(settled) > given'), 'stopped at once'],
    ['mix', c => c.replace('20 + extra / 500', 'extra / 500'), 'have anyway'],
    ['mix', c => c.replace('extra / 500', 'extra / 300'), 'shared by all 500 g'],
    ['gaps', c => c.replace('m - mix(h)', 'mix(h) - m'), 'wrong way round'],
    ['missing', c => c.replace('70 - 37.8', '70 - 40'), 'dropped from 70 to 37.8'],
    ['minutes', c => c.replace(' / 60\n', '\n'), 'in seconds'],
    ['tub', c => c.replace('heat(200, 25)', 'heat(200, 25) / 1000'), 'only when you print'],
    ['after', c => c.replace('        return 100\n', ''), 'should give back 100'],
    ['after', c => c.replace('(one_gram * g)', 'one_gram * g'), 'brackets'],
  ])('%s: explains a mistake (%#)', (id, spoil, say) => {
    const code = spoil(task(id).program)
    expect(code).not.toBe(task(id).program)
    expect(grade(code, task(id))).toMatchObject({ right: false, say: expect.stringContaining(say) })
  })

  it('takes the functions the learner already has for the missing heat', () => {
    const { program } = task('missing')
    expect(grade(program.replace('heat(200, 70 - 37.8)', 'given(37.8)').replace('heat(300, 37.8 - 20)', 'got(37.8)'), task('missing')).right).toBe(true)
  })

  it('prints what the text says it prints', () => {
    const { output } = grade(task('after').program, task('after'))
    const numbers = output.match(/-?\d+(\.\d+)?/g).map(Number)
    for (const [value, digits] of [[2111, 0], [4.22, 2], [84440, 0], [2160, 0], [2070, 0], [40, 1], [-0.4, 1], [-1.5, 1], [-2.2, 1], [-3.3, 1], [4644, 0], [3, 1], [21.1, 1], [15832, 0], [750, 0], [43.7, 1]]) {
      expect([value, numbers.some(n => Math.abs(n - value) <= 0.51 * 10 ** -digits)]).toEqual([value, true])
    }
  })
})
