// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { LESSONS } from './curriculum.js'
import { YourTurn, isRight, readNumber } from './YourTurn.jsx'
import { seeded } from './lessons/handwork.js'

afterEach(cleanup)
const withTurn = LESSONS.filter(l => l.yourTurn)

describe('Your turn, by hand: the exercises', () => {
  it('every module 1 lesson has one', () => {
    for (const l of LESSONS.filter(x => x.module === 'Describing data')) expect(l.yourTurn, l.id).toBeTruthy()
  })

  it.each(withTurn.map(l => [l.id, l]))('%s deals sensible numbers for any seed', (id, lesson) => {
    const ex = lesson.yourTurn
    for (let seed = 1; seed <= 300; seed++) {
      const data = ex.make(seeded(seed))
      const steps = ex.steps(data)
      expect(steps.length, id).toBeGreaterThan(1)
      for (const s of steps) {
        expect(s.ask && s.hint, `${id} #${seed}`).toBeTruthy()
        if (s.options) expect(s.options[s.correct], `${id} #${seed}: ${s.ask}`).toBeTruthy()
        else {
          expect(Number.isFinite(s.answer), `${id} #${seed}: ${s.ask}`).toBe(true)
          // The answer shown to the learner must itself pass the check.
          expect(isRight(s, String(s.shown ?? s.answer)), `${id} #${seed}: ${s.ask}`).toBe(true)
        }
      }
      for (const text of [ex.show(data), ex.working(data)]) expect(text, `${id} #${seed}`).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('the spread exercise agrees with the textbook formula', () => {
    const ex = LESSONS.find(l => l.id === 'stat-spread').yourTurn
    for (let seed = 1; seed <= 100; seed++) {
      const { xs } = ex.make(seeded(seed))
      const m = xs.reduce((a, b) => a + b) / xs.length
      const sd = Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1))
      expect(Number.isInteger(m)).toBe(true)
      expect(ex.steps({ xs }).at(-1).answer).toBeCloseTo(sd, 12)
    }
  })
})

describe('reading what people type', () => {
  it.each([['2.5', 2.5], ['2,5', 2.5], ['−3', -3], ['-3', -3], ['45%', 45], [' 1,234 ', 1234], ['', null], ['abc', null]])('%s', (text, value) => {
    expect(readNumber(text)).toBe(value)
  })
})

describe('Your turn, on screen', () => {
  const lesson = LESSONS.find(l => l.id === 'stat-spread')
  const steps = lesson.yourTurn.steps(lesson.yourTurn.make(seeded(42)))

  it('checks each step, hints when wrong, gives the answer after two misses, and finishes', () => {
    const onSolve = vi.fn()
    render(<YourTurn lesson={lesson} seed={42} onSolve={onSolve} />)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(steps.length)
    // A wrong answer: a plain-words hint, and after a second miss, the answer.
    const first = within(items[0])
    fireEvent.change(first.getByRole('textbox'), { target: { value: String(steps[0].answer + 1) } })
    fireEvent.click(first.getByRole('button', { name: 'Check' }))
    expect(first.getByText(/Not yet/)).toBeTruthy()
    fireEvent.change(first.getByRole('textbox'), { target: { value: String(steps[0].answer + 2) } })
    fireEvent.click(first.getByRole('button', { name: 'Check' }))
    expect(first.getByText(/The answer is/)).toBeTruthy()
    // Every step right, typed the way the learner would (Enter to check).
    steps.forEach((s, i) => {
      const box = within(items[i]).getByRole('textbox')
      fireEvent.change(box, { target: { value: String(s.shown ?? s.answer) } })
      fireEvent.keyDown(box, { key: 'Enter' })
      expect(within(items[i]).getByText(/✓ Right/)).toBeTruthy()
    })
    expect(onSolve).toHaveBeenCalledWith('stat-spread')
    expect(screen.getByText(/All steps right/)).toBeTruthy()
  })

  it('New numbers deals a fresh example and clears the answers', () => {
    render(<YourTurn lesson={lesson} seed={42} />)
    const before = screen.getByText(/Values:/).textContent
    const box = screen.getAllByRole('textbox')[0]
    fireEvent.change(box, { target: { value: '7' } })
    for (let i = 0; i < 5 && screen.getByText(/Values:/).textContent === before; i++) fireEvent.click(screen.getByRole('button', { name: 'New numbers' }))
    expect(screen.getByText(/Values:/).textContent).not.toBe(before)
    expect(screen.getAllByRole('textbox')[0].value).toBe('')
  })

  it('a choice step is answered by picking', () => {
    const shape = LESSONS.find(l => l.id === 'stat-shape')
    const s = shape.yourTurn.steps(shape.yourTurn.make(seeded(5)))
    render(<YourTurn lesson={shape} seed={5} />)
    const last = within(screen.getAllByRole('listitem').at(-1))
    fireEvent.click(last.getAllByRole('radio')[s.at(-1).correct])
    expect(last.getByText(/✓ Right/)).toBeTruthy()
  })
})
