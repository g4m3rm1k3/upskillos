// The rules that every lesson's problems, words and calculations keep.
import { describe, expect, it } from 'vitest'
import { LESSONS, termOf } from './lessons/index.js'
import { KEPT_BACK, READINGS, RULE, predict } from './lessons/bottle.js'
import { sentence } from './lessons/deriveKit.js'
import { show } from './lessons/problemKit.js'
import { mark, readNumber } from './mark.js'
import { kindsOf } from './progress.js'

const textOf = (p) => [p.ask, p.unit, ...(p.choices ?? []), ...p.steps, ...(p.slips ?? []).map(s => s.say)].join(' ')
const WORK = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b }

describe.each(LESSONS.map(lesson => [lesson.title, lesson]))('%s', (_, lesson) => {
  const kinds = kindsOf(lesson)
  const many = (kind) => Array.from({ length: 300 }, () => lesson.kinds[kind].make(Math.random))
  const later = (i, text) => lesson.steps.slice(i + 1).flatMap(s => s.words).filter(word => text.toLowerCase().includes(word.toLowerCase()))

  it('has problems that belong to the step that lists them, and uses every kind', () => {
    expect([...kinds].sort()).toEqual(Object.keys(lesson.kinds).sort())
    for (const step of lesson.steps) for (const kind of step.problems) expect([kind, lesson.kinds[kind].step]).toEqual([kind, step.id])
  })

  // The rule of this lab: nothing in a problem that hasn't been taught.
  it.each(lesson.steps.map((step, i) => [step.title, step, i]))('%s: uses no term from a later step', (_, step, i) => {
    expect(later(i, [step.read, step.again, JSON.stringify(step.worked), JSON.stringify(step.code ?? ''), ...step.problems.flatMap(kind => many(kind).map(textOf))].join(' '))).toEqual([])
  })

  it.each(kinds)('%s: accepts its answer, ends its working on it, and refuses the slips', (kind) => {
    for (const p of many(kind)) {
      expect(mark(p, String(p.answer)).right).toBe(true)
      expect(textOf(p)).not.toMatch(/NaN|undefined|\d\.\d{5}/)
      if (p.choices) { expect(new Set(p.choices).size).toBe(4); continue }
      expect(p.steps.at(-1)).toMatch(new RegExp(`(^|[^\\d.,])${show(p.answer)}`.replace('.', '\\.').replace('\\d\\.', '\\d.')))
      for (const slip of p.slips) if (Math.abs(slip.value - p.answer) > p.tolerance + 0.1) {
        expect(mark(p, String(slip.value))).toMatchObject({ right: false, say: expect.any(String) })
      }
    }
  })

  it('has a word to look up for every kind', () => {
    expect(Object.keys(lesson.help).sort()).toEqual([...kinds].sort())
    for (const id of Object.values(lesson.help).flat()) expect([id, Boolean(termOf(id))]).toEqual([id, true])
  })

  it('uses no word in the glossary from a later step, and has a word for every step', () => {
    for (const entry of lesson.glossary) expect([entry.id, later(lesson.steps.findIndex(step => step.id === entry.step), JSON.stringify(entry, (key, value) => (key === 'accept' ? undefined : value)))]).toEqual([entry.id, []])
    expect(new Set(lesson.glossary.map(entry => entry.step))).toEqual(new Set(lesson.steps.map(step => step.id)))
  })

  it('takes every way of writing an answer that a card lists', () => {
    for (const { cards } of lesson.glossary) for (const card of cards) for (const text of card.accept ?? [String(card.answer)]) {
      expect([text, mark(card, `${text} `).right]).toEqual([text, true])
      if (card.accept) expect([text, mark(card, `The ${text.toUpperCase()}.`).right]).toEqual([text, true])
    }
  })

  it.each(Object.entries(lesson.derive))('%s: does one operation a line, worked out right, from numbers already met', (id, derive) => {
    const at = lesson.steps.findIndex(step => step.id === id)
    expect(later(at, JSON.stringify(derive))).toEqual([])
    expect(lesson.glossary.some(entry => entry.id === derive.term)).toBe(true)
    let known = [derive.intro, ...lesson.steps.slice(0, at + 1).map(step => step.read)].join(' ')
    for (const line of derive.lines) {
      const numbers = line.parts.map(([, number]) => number)
      expect(Math.abs(numbers.reduce(WORK[line.op]) - line.result)).toBeLessThan(0.05)
      for (const number of numbers) expect([line.goal, number, known.includes(show(number)) || /how many particles/.test(JSON.stringify(line.parts))]).toEqual([line.goal, number, true])
      known += ` ${line.goal} ${show(line.result)}`
    }
  })
})

describe('across lessons', () => {
  it('never gives two words the same id', () => {
    const ids = LESSONS.flatMap(lesson => lesson.glossary.map(entry => entry.id))
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('says true things about the bottle model', () => {
    const misses = READINGS.map(([t, p]) => Math.abs(p - predict(t)))
    expect(Math.max(...misses)).toBeLessThan(0.55)
    expect(Math.abs(KEPT_BACK[1] - predict(KEPT_BACK[0]))).toBeLessThan(0.35)
    expect(RULE.start / RULE.slope).toBeCloseTo(276.1, 0)
  })

  it('reads the ways people type a number', () => {
    expect(['−23', '-23 °C', '23,5', ' 68 °F', '.5', '1.5 times', '63,000 J', '15 750 000', '0,366'].map(readNumber)).toEqual([-23, -23, 23.5, 68, 0.5, 1.5, 63000, 15750000, 0.366])
    expect(['', 'warm', '20 or 30'].map(readNumber)).toEqual([null, null, null])
  })

  it('writes numbers so that they can be read', () => {
    expect([-23, 4200, 63000, 15750000, -10800.5, 0.12345].map(show)).toEqual(['−23', '4200', '63,000', '15,750,000', '−10,800.5', '0.12345'])
    expect(sentence(LESSONS[0].derive.kelvin.lines[2])).toBe('250 − 273 = −23 °C')
  })
})
