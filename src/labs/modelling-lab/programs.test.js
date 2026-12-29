// Every task of the learners' programs, in real Python: the finished program passes, the program from
// the task before doesn't, and the mistakes we expect get the help written for them.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../python-steps/exerciseRunner.js'
import { LESSONS } from './lessons/index.js'
import { keyOf, markPlaces, placeOf } from './places.js'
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
    if (!lines[i].startsWith('# ▼ Step')) { if (!lines[i].startsWith('# ▼')) out.push(lines[i]); continue }
    const here = task.steps.map((step, n) => n).filter(n => placeOf(lines[i], n) === 1)
    for (const n of here) {
      const step = task.steps[n], key = wanted[n]
      if (step.add && !done.has(key)) { done.add(key); out.push(...block(key, true)) }
      if (!step.add) { i++; if (step.change) out.push(...block(key, false)) }
    }
  }
  return out.join('\n')
}
/** The last calculation ends up below plt.show(), and the names of the axes at the top. */
function mess(code) {
  const lines = code.split('\n'), draws = lines.findIndex(line => line.startsWith('plt.'))
  if (draws < 0) return code
  const from = lines.slice(0, draws).findLastIndex(line => keyOf(line)), label = lines.findIndex(line => line.startsWith('plt.xlabel'))
  const last = lines.slice(from, draws), moved = lines.filter((line, i) => (i < from || i >= draws) && i !== label)
  const top = moved.findIndex(line => line.startsWith('import')) + 1
  return [...moved.slice(0, top), ...(label < 0 ? [] : [lines[label]]), ...moved.slice(top), ...last].join('\n')
}
function markedKeys(code) {
  const seen = {}
  return code.split('\n').map(keyOf).filter(Boolean).map(key => { seen[key] = (seen[key] ?? 0) + 1; return `${key}#${seen[key]}` })
}

describe.each(PROGRAMS)('%s', (_, TASKS) => {
  it.each(TASKS.map((t, i) => [t.id, t, i]))('%s: every step has its place, and the lines work there', (_, t, i) => {
    const before = TASKS[i - 1]?.program ?? '', marked = markPlaces(before, t)
    t.steps.forEach((step, n) => { if (step.do) expect([n, placeOf(marked, n) > 0]).toEqual([n, true]) })
    expect(t.steps.at(-1)).toMatch(/press Run/i)
    const built = follow(before, t)
    expect([built, grade(built, t)]).toEqual([built, expect.objectContaining({ right: true })])
  })

  // From the empty program to the last task, never put back in order in between.
  it('can be written from start to end at the marked places', () => {
    let mine = ''
    for (const t of TASKS) {
      mine = follow(mine, t)
      expect([t.id, mine, grade(mine, t)]).toEqual([t.id, mine, expect.objectContaining({ right: true })])
    }
  })

  it('can be written by somebody who keeps their program in a mess', () => {
    let mine = ''
    for (const t of TASKS) {
      mine = follow(mine, t)
      expect([t.id, mine, grade(mine, t)]).toEqual([t.id, mine, expect.objectContaining({ right: true })])
      mine = mess(mine)
    }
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

describe('the flow program', () => {
  const task = find('flow.py')
  it.each([
    ['steady', c => c.replace('(gaps, watts)', '(watts, gaps)'), 'watts are along the bottom'],
    ['each', c => c.replace('w / d', 'd / w'), 'divided the gap by the watts'],
    ['loss', c => c.replace('return ', ''), 'forget the word `return`'],
    ['loss', c => c.replace('[0, 60], [loss(0), loss(60)]', '[10, 60], [loss(10), loss(60)]'), 'from 0 to 60'],
    ['through', c => c.replace('(t / 1000)', 't'), '5 *metres* thick'],
    ['through', c => c.replace('(t / 1000)', 't / 1000'), 'brackets around the thickness'],
    ['through', c => c.replace('range(3, 41)', 'range(3, 40)'), 'ends at 39'],
    ['resists', c => c.replace('40 / w', 'w / 40'), 'watts by the gap'],
    ['air', c => c.replace('(40 - 5)', '40'), 'only 40 − 5 = 35 mm'],
    ['air', c => c.replace('(40 - 5)', '40 - 5'), 'brackets around both'],
    ['flow', c => c.replace('(air + per_mm * t)', 'air + per_mm * t'), 'divided by `air` only'],
    ['steam', c => c.replace('sides = lidded', 'sides = open_mug'), 'came *after* the lid'],
    ['scales', c => c.replace('(5 * 60)', '5'), 'joules leave in a *minute*'],
    ['scales', c => c.replace('(5 * 60)', '5 * 60'), 'Put the seconds in brackets'],
    ['bars', c => c.replace(' * 100\nprint(percent)', '\nprint(percent)'), 'multiply by 100'],
    ['bars', c => c.replace('[steam, sides, wrapped]', '[steam, sides]').replace('"sides", "still lost"', '"sides"'), 'it has 2'],
    ['pace', c => c.replace('power * 60', 'power'), 'in a *second*'],
    ['minutes', c => c.replace('20 / pace(22.4, 1110)', 'pace(22.4, 1110) / 20'), 'the other way round'],
    ['pieces', c => c.replace('/ 60 * d', '/ 60 * 60'), 'pieces take equally long'],
    ['pieces', c => c.replace('times[-1] + 5', '5'), 'added to the time before'],
    ['compare', c => c.replace('[5, 10, 15, 20]', '[5, 10, 15, 25]'), 'four measurements'],
  ])('%s: explains a mistake (%#)', (id, spoil, say) => {
    const code = spoil(task(id).program)
    expect(code).not.toBe(task(id).program)
    const got = grade(code, task(id))
    expect(got.say.toLowerCase()).toContain(say.toLowerCase())
    expect(got.right).toBe(false)
  })

  it('takes a list made the long way too', () => {
    const { program } = task('each')
    expect(grade(program.replace('each = [w / d for d, w in zip(gaps, watts)]', 'each = []\nfor d, w in zip(gaps, watts):\n    each.append(w / d)'), task('each')).right).toBe(true)
  })

  it('prints what the text says it prints', () => {
    const { output } = grade(task('compare').program, task('compare'))
    const numbers = output.match(/-?\d+(\.\d+)?/g).map(Number)
    for (const [value, digits] of [[0.5025, 4], [25.1, 1], [16, 0], [0.505, 3], [2.02, 2], [0.94, 2], [19.8, 1], [20.1, 1], [38.1, 1], [13.3, 1], [38.3, 1], [63, 0], [1.2, 1], [10.7, 1], [16.5, 1], [19.1, 1]]) {
      expect([value, numbers.some(n => Math.abs(n - value) <= 0.51 * 10 ** -digits)]).toEqual([value, true])
    }
  })
})

describe('the cup program', () => {
  const task = find('cup.py')
  it.each([
    ['readings', c => c.replace('(minutes, tea)', '(tea, minutes)'), 'temperatures are along the bottom'],
    ['after_minute', c => c.replace('return temp - drop', 'return drop'), 'how far it *drops*'],
    ['after_minute', c => c.replace('temp - drop', 'temp + drop'), 'gets warmer'],
    ['after_minute', c => c.replace('0.37 * (temp - 20)', '0.37 * temp - 20'), 'Is the gap in brackets'],
    ['after_minute', c => c.replace('power * 60', 'power'), 'one *second*'],
    ['temps', c => c.replace('range(90)', 'range(89)'), 'has 90 values'],
    ['temps', c => c.replace('after_minute(temps[-1])', 'after_minute(temps[0])'), 'from the *latest* one'],
    ['curve', c => c.replace('range(91)', 'range(90)').replace('plt.plot(clock, temps)\n', ''), 'ends at 89'],
    ['misses', c => c.replace('v - temps[m]', 'temps[m] - v'), 'wrong way round'],
    ['jump', c => c.replace('(1 - share)', 'share'), 'share that *goes*'],
    ['jump', c => c.replace('** n', '* n'), 'After 0 minutes'],
    ['jump', c => c.replace('20 + 60', '60'), 'plus 60 times'],
    ['cool', c => c.replace('    return line\n', '        return line\n'), 'stops after one round'],
    ['cool', c => c.replace('- room))', '- 20))'), 'Use `room`'],
    ['cold', c => c.replace('cool(5, 20, 60)', 'cool(20, 5, 60)'), 'the start, the room and the minutes'],
    ['when', c => c.replace('    return waited', '        return waited'), 'stops after one round'],
    ['when', c => c.replace('(temp - room)\n        waited', '(temp - 20)\n        waited'), 'not for others'],
    ['halves', c => c.replace('when(50, 20, 35)', 'when(80, 20, 35)'), 'Yours are'],
    ['later', c => c.replace('return 5 + extra', 'return extra'), 'Both begin at 5'],
    ['first', c => c.replace('- slower * (first', '- share * (first'), 'the old `share`'],
    ['first', c => c.replace('(1110 + 200)\nfirst', '1110 + 200\nfirst'), 'in brackets'],
    ['at_hour', c => c.replace('share * size', 'share'), 'Multiply by `size`'],
    ['sizes', c => c.replace('0.5, 0.1', '0.5'), 'Yours are'],
  ])('%s: explains a mistake (%#)', (id, spoil, say) => {
    const code = spoil(task(id).program)
    expect(code).not.toBe(task(id).program)
    const got = grade(code, task(id))
    expect(got.say.toLowerCase()).toContain(say.toLowerCase())
    expect(got.right).toBe(false)
  })

  it('prints what the text says it prints', () => {
    const { output } = grade(task('sizes').program, task('sizes'))
    const numbers = output.match(/-?\d+(\.\d+)?/g).map(Number)
    for (const [value, digits] of [[78.8, 1], [37.85, 2], [0.02, 2], [25.3, 1], [15.5, 1], [27, 0], [35, 0], [59.2, 1], [60.9, 1], [1.7, 1], [8, 1], [29.6, 1], [37.9, 1], [38.05, 2]]) {
      expect([value, numbers.some(n => Math.abs(n - value) <= 0.51 * 10 ** -digits)]).toEqual([value, true])
    }
  })
})

describe('the steps program', () => {
  const task = find('steps.py')
  it.each([
    ['lefts', c => c.replace('(1 - 1 / n)', '(1 + 1 / n)'), 'the bank'],
    ['lefts', c => c.replace('(1 - 1 / n) ** n', '1 - 1 / n ** n'), 'brackets around'],
    ['goal', c => c.replace('exp(-1)', 'exp(1)'), 'the exponent is −1'],
    ['products', c => c.replace('(goal - v) * n', 'goal - v * n'), 'multiplied first'],
    ['better', c => c.replace('left(20) + (left(20) - left(10))', '(left(20) + left(10)) / 2'), 'average of the two'],
    ['tea_at', c => c.replace('exp(-rate * t)', 'exp(rate * t)'), 'gets hotter'],
    ['tea_at', c => c.replace('20 + 60 * math', '80 * math').replace('exp(-rate * t)', 'exp(-0.02 * t)'), 'does it use both'],
    ['misses', c => c.replace('v - tea_at(m, 0.02)', 'tea_at(m, 0.02) - v'), 'wrong way round'],
    ['misses', c => c.replace('22.4 / 1110', '0.02'), 'which is 0.02018'],
    ['plain', c => c.replace('tea_at(60, 0.02) - plain(s)', 'plain(s) - tea_at(60, 0.02)'), 'the other way round'],
    ['middle', c => c.replace('(half - 20)', '(temp - 20)'), 'the same as `plain`'],
    ['middle', c => c.replace('temp = temp - 0.02 * size * (half', 'temp = half - 0.02 * size * (half'), 'and not from `half`'],
    ['speed', c => c.replace('(tea_at(t + little, 0.02) - tea_at(t, 0.02))', '(tea_at(t, 0.02) - tea_at(t + little, 0.02))'), 'gets *colder*'],
    ['speed', c => c.replace('(tea_at(t + little, 0.02) - tea_at(t, 0.02))', 'tea_at(t + little, 0.02) - tea_at(t, 0.02)'), 'brackets around the difference'],
    ['rule', c => c.replace('0.02) - 20 for', '0.02) for'), 'Those are the temperatures'],
    ['rule', c => c.replace('v / g', 'g / v'), 'The speed comes first'],
    ['touch', c => c.replace('-60 / speed', '60 / speed'), 'below 0'],
    ['jumps', c => c.replace('0.02 * size * (line', '0.02 * (line'), 'takes 0.4 of the gap'],
    ['explode', c => c.replace('1 - 0.02 * s for', '0.02 * s for'), 'It should be 1 − 0.02'],
  ])('%s: explains a mistake (%#)', (id, spoil, say) => {
    const code = spoil(task(id).program)
    expect(code).not.toBe(task(id).program)
    const got = grade(code, task(id))
    expect(got.say.toLowerCase()).toContain(say.toLowerCase())
    expect(got.right).toBe(false)
  })

  it('prints what the text says it prints', () => {
    const { output } = grade(task('explode').program, task('explode'))
    const numbers = output.match(/-?\d+(\.\d+)?/g).map(Number)
    for (const [value, digits] of [[0.3679, 4], [0.192, 3], [0.185, 3], [0.0094, 4], [-0.0004, 4], [38.07, 2], [2.34, 2], [1.13, 2], [0.55, 2], [0.27, 2], [-0.17, 2], [-0.04, 2], [-0.009, 3], [-1.088, 3], [-1.188, 3], [-1.1988, 4], [-0.02, 2], [50, 1], [42.07, 2], [-16, 1], [41.6, 1], [278, 0]]) {
      expect([value, numbers.some(n => Math.abs(n - value) <= 0.51 * 10 ** -digits)]).toEqual([value, true])
    }
  })
})

describe('the metal program', () => {
  const task = find('metal.py')
  it.each([
    ['drops', c => c.replace('(grams, ends)', '(ends, grams)'), 'temperatures are along the bottom'],
    ['got', c => c.replace('(e - 20)', 'e - 20'), 'in brackets'],
    ['got', c => c.replace(' * (e - 20)', ' * e'), 'counted from 0'],
    ['prices', c => c.replace('(g * (100 - e))', 'g * (100 - e)'), 'around all of the gram-degrees'],
    ['prices', c => c.replace('100 - e', 'e - 20'), 'climb of the *water*'],
    ['settles', c => c.replace('(water + metal)', 'water'), 'over the water only'],
    ['settles', c => c.replace('return 20 + ', 'return '), 'everybody starts from'],
    ['curve', c => c.replace('501', '500'), 'ends at 490'],
    ['straight', c => c.replace('ends[0] - 20', 'ends[0]'), 'one gram brings 0.041'],
    ['far', c => c.replace('plt.axhline(100)', ''), 'add the limit'],
    ['tested', c => c.replace('plt.scatter([2000], [tested], color="red")', ''), 'red dot'],
    ['mixed', c => c.replace(' + mug)', ')'), 'With a mug of 500'],
    ['totals', c => c.replace('abs(m - mixed(h, mug))', '(m - mixed(h, mug))'), 'cancel out'],
    ['totals', c => c.replace('    return total\n', '        return total\n'), 'only the first miss'],
    ['totals', c => c.replace('total = total + abs', 'total = abs'), 'only the last miss'],
    ['totals', c => c.replace('mixed(h, mug))', 'mixed(h, 0))'), 'for every mug'],
    ['valley', c => c.replace('601', '600'), 'ends at 590'],
    ['best', c => c.replace('    if total_miss(k) < total_miss(best):\n        best = k', '    best = k'), 'ended at 600'],
    ['best', c => c.replace('total_miss(k) < total', 'total_miss(k) > total'), 'still 0'],
    ['weighed', c => c.replace('(best - weighed) / weighed', 'best / weighed'), 'how much is it *above*'],
    ['rule6', c => c.replace('per_atom / w', 'w / per_atom'), 'For a weight of 50'],
    ['limits', c => c.replace('(0.129 - guess(197))', '0.129 - guess(197)'), 'Are the brackets there'],
  ])('%s: explains a mistake (%#)', (id, spoil, say) => {
    const code = spoil(task(id).program)
    expect(code).not.toBe(task(id).program)
    expect(grade(code, task(id)).say.toLowerCase()).toContain(say.toLowerCase())
    expect(grade(code, task(id)).right).toBe(false)
  })

  it('prints what the text says it prints', () => {
    const { output } = grade(task('limits').program, task('limits'))
    const numbers = output.match(/-?\d+(\.\d+)?/g).map(Number)
    for (const [value, digits] of [[6888, 0], [0.908, 3], [0.902, 3], [24.08, 2], [40.5, 1], [102, 0], [-0.4, 1], [-41, 0], [40, 1], [36.2, 1], [7.4, 1], [4.9, 1], [280, 0], [270, 0], [3.7, 1], [24.48, 2], [26.9, 1], [25.3, 1], [0.128, 3], [2.1, 1], [-313, 0]]) {
      expect([value, numbers.some(n => Math.abs(n - value) <= 0.51 * 10 ** -digits)]).toEqual([value, true])
    }
  })
})
