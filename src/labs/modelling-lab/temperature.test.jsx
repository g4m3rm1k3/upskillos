// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ModellingLab from './index.jsx'
import { temperature as lesson } from './lessons/temperature.js'
import { KINDS, mark, readNumber } from './lessons/temperatureProblems.js'
import { kindsOf, readProgress } from './progress.js'

const kinds = kindsOf(lesson)
const many = (kind) => Array.from({ length: 300 }, () => KINDS[kind].make(Math.random))
const textOf = (p) => [p.ask, p.unit, ...(p.choices ?? []), ...p.steps, ...(p.slips ?? []).map(s => s.say)].join(' ')

describe('the problems', () => {
  it('belong to the step that lists them, and every kind is used', () => {
    expect([...kinds].sort()).toEqual(Object.keys(KINDS).sort())
    for (const step of lesson.steps) for (const kind of step.problems) expect(KINDS[kind].step).toBe(step.id)
  })

  // The rule of this lab: nothing in a problem that hasn't been taught.
  it.each(lesson.steps.map((step, i) => [step.title, step, i]))('%s: uses no term from a later step', (_, step, i) => {
    const later = lesson.steps.slice(i + 1).flatMap(s => s.words)
    const text = [step.read, step.again, JSON.stringify(step.worked), ...step.problems.flatMap(kind => many(kind).map(textOf))].join(' ').toLowerCase()
    expect(later.filter(word => text.includes(word.toLowerCase()))).toEqual([])
  })

  it.each(kinds)('%s: accepts its answer, ends its working on it, and refuses the slips', (kind) => {
    for (const p of many(kind)) {
      expect(mark(p, String(p.answer)).right).toBe(true)
      expect(textOf(p)).not.toMatch(/NaN|undefined|\d\.\d{5}/)
      if (p.choices) { expect(new Set(p.choices).size).toBe(4); continue }
      expect(p.steps.at(-1)).toContain(String(p.answer).replace('-', '−'))
      for (const slip of p.slips) if (Math.abs(slip.value - p.answer) > p.tolerance + 0.1) {
        expect(mark(p, String(slip.value))).toMatchObject({ right: false, say: expect.any(String) })
      }
    }
  })

  it('reads the ways people type a number', () => {
    expect(['−23', '-23 °C', '23,5', ' 68 °F', '.5', '1.5 times'].map(readNumber)).toEqual([-23, -23, 23.5, 68, 0.5, 1.5])
    expect(['', 'warm', '20 or 30'].map(readNumber)).toEqual([null, null, null])
  })
})

describe('the lesson', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => { cleanup(); vi.restoreAllMocks() })
  const go = (name) => fireEvent.click(screen.getAllByRole('button', { name })[0])
  const answer = (value) => { fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value } }) }

  it('counts a problem only when it was solved without help', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const p = KINDS.settle.make(Math.random)
    render(<ModellingLab />)
    go(/^2 ?A thermometer/)
    go(/show the first step/)
    answer(String(p.answer)); go('Check')
    expect(screen.getByText(/had some help/)).toBeTruthy()
    expect(readProgress('temperature').practice.settle).toBeUndefined()
    go(/new numbers/)
    answer(String(p.answer)); go('Check')
    expect(readProgress('temperature').practice.settle).toBe(true)
  })

  it('puts the lesson away during the test, then teaches what was missed and asks only that again', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.3)
    const right = Object.fromEntries(kinds.map(kind => { const p = KINDS[kind].make(Math.random); return [p.ask.replace(/\*\*/g, ''), { kind, p }] }))
    const reply = (wrongKind) => {
      const text = document.querySelector('.ml-problem').textContent.replace(/\u00a0/g, ' ')
      const { kind, p } = Object.entries(right).find(([ask]) => text.includes(ask))[1]
      if (p.choices) fireEvent.click(screen.getByLabelText(p.answer)); else answer(kind === wrongKind ? '1' : String(p.answer))
      fireEvent.submit(document.querySelector('form'))
    }
    render(<ModellingLab />)
    go(/^• ?Test/); go('Start the test')
    expect(screen.getByRole('button', { name: /Counting from the real bottom/ }).disabled).toBe(true)
    kinds.forEach(() => reply('toK'))
    expect(screen.getByText(`${kinds.length - 1} of ${kinds.length} right`)).toBeTruthy()
    expect(readProgress('temperature').missed).toEqual(['toK'])
    const again = screen.getByRole('button', { name: /Test me on this again/ })
    expect(again.disabled).toBe(true)
    reply(); fireEvent.click(again)
    expect(screen.getByText(/Question 1 of 1/)).toBeTruthy()
    reply()
    expect(screen.getByText(/every kind of problem right without notes/)).toBeTruthy()
  })
})
