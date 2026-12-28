// The rules, the lessons and the Python. Every solution runs on real Python (Pyodide): it passes each
// case and the starter doesn't. Every answer the lessons state in numbers is checked against bits.js.
import { beforeAll, describe, expect, it } from 'vitest'
import { loadPyodide } from 'pyodide'
import { runPythonCases } from '../ml-foundations/runtime/checks.js'
import { explainBit, parseBytes, readings, readLatin1, readUtf8, takeApart, utf8 } from './bits.js'
import { LESSONS } from './curriculum.js'
import { DRILLS, freshQuestion } from './drills.js'
import { hasFigure } from './figures/index.jsx'
import { PLANNED_LESSONS } from './planned.js'
import { workOf } from './parseLesson.js'
import { TASKS } from './tasks.js'

describe('the rules', () => {
  it('stores text exactly as the browser does', () => {
    const edges = [0, 127, 128, 2047, 2048, 0xffff, 0x10000, 0x10ffff].map(n => String.fromCodePoint(n))
    for (const text of [...edges, 'né 5€!', 'Σ😀 café']) expect(utf8(text), text).toEqual([...new TextEncoder().encode(text)])
  })
  it('explains every bit so that the bits that are on add up to the number', () => {
    for (const character of 'hé€Σ😀') {
      const parts = takeApart(character)
      const told = parts.bytes.flatMap((_, i) => Array.from({ length: 8 }, (_, bit) => explainBit(parts, i, bit)))
      expect(told.filter(t => t.on && t.role === 'data').reduce((sum, t) => sum + t.inNumber, 0), character).toBe(parts.number)
    }
  })
  it('reads bytes by the right and the wrong rule', () => {
    expect(readLatin1(utf8('café'))).toBe('cafÃ©')
    expect(readUtf8([99, 97, 102, 233])).toBe('caf\uFFFD')
    expect(parseBytes('C3 a9', 16)).toEqual([195, 169])
    expect(parseBytes('256', 10)).toBeNull()
    expect(parseBytes('1 2 3 4 5', 10)).toBeNull()
    const value = (bytes, rule) => readings(bytes).find(r => r.rule.startsWith(rule)).value
    expect(value([104, 105], 'One number, big')).toBe('26,729')
    expect(value([104, 105], 'One number, small')).toBe('26,984')
    expect(value([233], 'A number from −')).toBe('-23')
    expect(value([233], 'Text, stored as UTF-8')).toBe('not valid')
  })
})

describe('the lessons', () => {
  it.each(LESSONS.map(l => [l.id, l]))('%s is complete', (_, lesson) => {
    for (const key of ['title', 'makes', 'need', 'minutes']) expect(lesson[key], key).toBeTruthy()
    const ids = workOf(lesson)
    expect(new Set(ids).size).toBe(ids.length)
    for (const type of ['figure', 'ask', 'drill', 'task']) expect(lesson.blocks.some(b => b.type === type), type).toBe(true)
    for (const b of lesson.blocks) {
      if (b.type === 'figure') expect(hasFigure(b.name), b.name).toBe(true)
      if (b.type === 'drill') expect(DRILLS[b.id], b.id).toBeTruthy()
      if (b.type === 'task') expect(TASKS[b.id], b.id).toBeTruthy()
      if (b.type !== 'ask') continue
      for (const key of ['id', 'question', 'hint', 'why']) expect(b[key], `${b.id} ${key}`).toBeTruthy()
      if (b.options) {
        expect(b.options.filter(o => o.right).length, b.id).toBe(1)
        for (const o of b.options.filter(x => !x.right)) expect(o.why, `${b.id}: ${o.text}`).toBeTruthy()
      } else expect(Number.isInteger(b.answer), b.id).toBe(true)
    }
  })
  it('no two lessons, written or planned, share an id, and each placeholder says what it will teach', () => {
    const ids = [...LESSONS, ...PLANNED_LESSONS].map(l => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const l of PLANNED_LESSONS) for (const key of ['title', 'makes', 'teaches']) expect(l[key], `${l.id} ${key}`).toBeTruthy()
  })
  it('every task and drill is in a lesson', () => {
    const used = LESSONS.flatMap(l => l.blocks).map(b => b.id)
    for (const id of [...Object.keys(TASKS), ...Object.keys(DRILLS)]) expect(used, id).toContain(id)
  })
  it('states the right numbers', () => {
    const answer = id => LESSONS.flatMap(l => l.blocks).find(b => b.type === 'ask' && b.id === id).answer
    expect(answer('groups-of-64')).toBe(Math.floor(233 / 64))
    expect(answer('left-over')).toBe(233 % 64)
    expect(answer('shift-is-times')).toBe(14 << 6)
    expect(answer('e-acute-as-time')).toBe(233 >> 6)
    expect(answer('g-to-capital')).toBe('G'.charCodeAt(0))
    expect(answer('euro-first')).toBe(utf8('€')[0])
    expect(answer('remove-label')).toBe(takeApart('Σ').bytes[0].slot)
    expect(answer('capacity-two')).toBe(2 ** 11 - 1)
    expect(answer('log-of-64')).toBe(Math.log2(64))
    expect(answer('twice-as-many')).toBe(Math.ceil(Math.log2(2000)))
    expect(answer('range')).toBe(0b11000000)
  })
})

describe('the drills', () => {
  it.each(Object.keys(DRILLS))('%s always asks a question with a whole-number answer', id => {
    for (let i = 0; i < 400; i++) {
      const q = freshQuestion(id)
      expect(Number.isInteger(q.answer) && q.answer >= 0, q.q).toBe(true)
      expect(`${q.q}${q.hint}${q.why}`).not.toMatch(/undefined|NaN|null/)
    }
  })
})

describe('the Python', () => {
  let py
  beforeAll(async () => { py = await loadPyodide() }, 180000)
  it.each(Object.entries(TASKS))('%s: the solution passes and the starter does not', async (_, task) => {
    const solved = await runPythonCases(py, { prelude: '', code: task.solution, cases: task.cases })
    expect(solved.error).toBeUndefined()
    expect(solved.rows.filter(r => !r.passed)).toEqual([])
    const started = await runPythonCases(py, { prelude: '', code: task.starter, cases: task.cases })
    expect(started.error, 'the starter runs').toBeUndefined()
    expect(started.passed).toBe(false)
  }, 60000)
  it('accepts the logarithm as an answer to the first task, and the lesson is right about its limit', async () => {
    const code = 'import math\ndef bits_needed(count):\n    return math.ceil(math.log2(count))\n'
    const cases = [...TASKS.bits_needed.cases, { call: 'bits_needed(2 ** 50 + 1)', expected: 50, why: 'should be 51: log2 is rounded' }]
    expect((await runPythonCases(py, { prelude: '', code, cases })).rows.filter(r => !r.passed)).toEqual([])
  }, 60000)
})
