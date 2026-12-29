// The rules, the lessons and the Python. Every solution runs on real Python (Pyodide): it passes each
// case and the starter doesn't. Every answer the lessons state in numbers is checked against bits.js.
import { beforeAll, describe, expect, it } from 'vitest'
import { loadPyodide } from 'pyodide'
import { inflateSync } from 'node:zlib'
import { runPythonCases, runPythonScratch } from '../ml-foundations/runtime/checks.js'
import { explainBit, parseBytes, readings, readLatin1, readUtf8, takeApart, utf8 } from './bits.js'
import { LESSONS } from './curriculum.js'
import { DRILLS, freshQuestion } from './drills.js'
import { hasFigure } from './figures/index.jsx'
import { addColumns, doublings, exactly, minus, readNumber, signed, takeFloat } from './numbers.js'
import { crc32, EDITS, greyOf, layOut, MOON, pngFields } from './pictures.js'
import { PICTURE_TASKS } from './pictureTasks.js'
import { readView, VIEW } from './views.js'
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

describe('the rules for numbers', () => {
  it('adds in columns as a byte does, for every pair', () => {
    for (let a = 0; a < 256; a += 3) for (let b = 0; b < 256; b++) {
      const { sum, lost, kept } = addColumns(a, b)
      expect(sum.reduce((total, bit, i) => total + bit * 2 ** i, 0)).toBe(kept)
      expect(kept + lost * 256).toBe(a + b)
    }
  })
  it('reads bytes below zero as the machine does', () => {
    for (let byte = 0; byte < 256; byte++) expect(signed(byte)).toBe(new Int8Array([byte])[0])
  })
  it('finds the bits after the point, and sees when they repeat', () => {
    expect(doublings(625, 1000)).toMatchObject({ ends: true, repeats: null })
    const tenth = doublings(1, 10)
    expect(tenth.steps.map(s => s.bit).join('')).toBe('00011')
    expect(tenth.repeats).toBe(1)
  })
  it('cuts a float into slots, and what the lesson says about 0.1 + 0.2 is so', () => {
    for (const n of [6.5, -5, 40, 0.1, 1e10]) {
      const { sign, moved, after } = takeFloat(n)
      expect((sign === '1' ? -1 : 1) * (1 + parseInt(after, 2) / 2 ** 52) * 2 ** moved).toBe(n)
    }
    const over = n => exactly(n).slice(0, 20)
    expect(over(0.1) > '0.1' && over(0.2) > '0.2' && over(0.1 + 0.2) > '0.3' && over(0.3) < '0.3').toBe(true)
    const pattern = n => BigInt('0b' + takeFloat(n).bits)
    expect(pattern(0.1 + 0.2) - pattern(0.3)).toBe(1n)
    let x = 0; for (let i = 0; i < 10; i++) x += 0.1
    expect(x).toBe(0.9999999999999999)
  })
  it('reads typed numbers', () => {
    expect(['1,000', '−5', '-5', '0.75', '.5'].map(readNumber)).toEqual([1000, -5, -5, 0.75, 0.5])
    expect(['', '-', 'five', '1.2.3'].every(t => Number.isNaN(readNumber(t)))).toBe(true)
  })
})

describe('the rules for pictures', () => {
  it('writes a PNG that a real reader accepts, with every length and check right', () => {
    const rows = [[[1, 2, 3], [255, 0, 9]], [[7, 8, 9], [0, 0, 0]], [[5, 5, 5], [6, 6, 6]]]
    const file = Buffer.from(pngFields(rows).flatMap(f => f.bytes)), chunks = {}
    let at = 8
    while (at < file.length) {
      const size = file.readUInt32BE(at), name = file.toString('latin1', at + 4, at + 8), data = file.subarray(at + 8, at + 8 + size)
      expect(file.readUInt32BE(at + 8 + size), name).toBe(crc32(file.subarray(at + 4, at + 8 + size)))
      chunks[name] = data; at += 12 + size
    }
    expect(Object.keys(chunks)).toEqual(['IHDR', 'IDAT', 'IEND'])
    expect([chunks.IHDR.readUInt32BE(0), chunks.IHDR.readUInt32BE(4)]).toEqual([2, 3])
    expect([...inflateSync(chunks.IDAT)]).toEqual(rows.flatMap(row => [0, ...row.flat()]))
  })
  it('turns, mirrors, and says truly where each dot came from', () => {
    const n = MOON.length
    for (const { run, from } of Object.values(EDITS)) {
      if (!from) continue
      const after = run(MOON)
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [a, b] = from(x, y, n); expect(after[y][x]).toBe(MOON[b][a]) }
    }
    expect(greyOf([255, 255, 255])).toBe(255)
    expect(layOut([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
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
      } else expect(Number.isFinite(b.answer), b.id).toBe(true)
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
    expect(answer('wrap-250')).toBe((250 + 10) % 256)
    expect(answer('two-byte-value')).toBe(2 * 256 + 10)
    expect((answer('undo-five') + 5) % 256).toBe(0)
    expect(answer('all-ones')).toBe(signed(255))
    expect(answer('flip-five')).toBe(~5 & 255)
    expect(answer('which-off')).toBe(15 & ~2)
    expect(answer('next-place')).toBe(1 / 16)
    expect(answer('tenth-bits')).toBe(doublings(1, 10).steps.findIndex(s => s.bit))
    expect(answer('forty')).toBe(takeFloat(40).moved)
    expect(answer('row-byte')).toBe(0b10000001)
    expect(answer('icon-size')).toBe(16 * 16 / 8)
    expect(answer('dot-place')).toBe(3 * 10 + 4)
    expect(answer('photo-bytes')).toBe(100 * 50 * 3)
    expect(answer('middle-column')).toBe(Math.floor(4 * 255 / 10))
    expect(answer('block-colour')).toBe((Math.floor(20 / 8) + Math.floor(9 / 8)) % 2)
    expect(answer('raw-size')).toBe(2 * (1 + 3 * 3))
    expect(answer('range')).toBe(0b11000000)
  })
})

describe('the drills', () => {
  it.each(Object.keys(DRILLS))('%s always asks a question with a number for an answer', id => {
    for (let i = 0; i < 400; i++) {
      const q = freshQuestion(id)
      expect(readNumber(minus(q.answer)), q.q).toBe(q.answer)
      expect(`${q.q}${q.hint}${q.why}`).not.toMatch(/undefined|NaN|null/)
    }
  })
})

describe('the Python', () => {
  let py
  beforeAll(async () => { py = await loadPyodide(); await py.loadPackage('numpy') }, 180000)
  it.each(Object.entries(TASKS))('%s: the solution passes and the starter does not', async (_, task) => {
    const solved = await runPythonCases(py, { prelude: task.prelude ?? '', code: task.solution, cases: task.cases })
    expect(solved.error).toBeUndefined()
    expect(solved.rows.filter(r => !r.passed)).toEqual([])
    const started = await runPythonCases(py, { prelude: task.prelude ?? '', code: task.starter, cases: task.cases })
    expect(started.error, 'the starter runs').toBeUndefined()
    expect(started.passed).toBe(false)
  }, 60000)
  it('shows the picture or the file a Run makes, and says why when it can\'t', async () => {
    const view = async (code, call, prelude = '') => { const r = await runPythonScratch(py, { prelude, code, call, view: VIEW }); expect(r.error).toBeUndefined(); return r.view && readView(r.view) }
    for (const [id, task] of Object.entries(TASKS).filter(([, t]) => t.call)) expect((await view(task.solution, task.call, task.prelude))?.kind, id).toBe(task.makes ? 'file' : task.call.startsWith('play(') ? 'sound' : task.draws ?? (id in PICTURE_TASKS ? 'picture' : undefined))
    expect(await view('', '[[0, 255], [7, 8]]')).toMatchObject({ width: 2, height: 2, rows: [[0, 255], [7, 8]] })
    expect((await view('', '[[(1, 2, 3)]]')).rows).toEqual([[[1, 2, 3]]])
    expect((await view('', '[[0, 300]]')).text).toMatch('300 in row 0, column 1')
    expect((await view('', '[[0], [1, 2]]')).text).toMatch('same length')
    for (const call of ['5', '"01"', '[1, 2]', '[]', '(1, 2)', 'None', '[[0.5]]']) expect(await view('', call), call).toBeUndefined()
  }, 60000)
  it('accepts the logarithm as an answer to the first task, and the lesson is right about its limit', async () => {
    const code = 'import math\ndef bits_needed(count):\n    return math.ceil(math.log2(count))\n'
    const cases = [...TASKS.bits_needed.cases, { call: 'bits_needed(2 ** 50 + 1)', expected: 50, why: 'should be 51: log2 is rounded' }]
    expect((await runPythonCases(py, { prelude: '', code, cases })).rows.filter(r => !r.passed)).toEqual([])
  }, 60000)
})
