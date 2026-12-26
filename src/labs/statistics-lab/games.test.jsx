// @vitest-environment happy-dom
// The games and the mixed challenge: what they deal is right, and they can be won, lost and replayed.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LESSONS, MODULES } from './curriculum.js'
import { seeded } from './lessons/handwork.js'
import { TRICKS, WHY, makeChart } from './games/charts.js'
import { SITUATIONS, TESTS } from './games/tests.js'
import { GuessR, SpotTrick, WhichTest, cloud } from './games/Games.jsx'
import Mixed, { ASKED, dealMixed } from './games/Mixed.jsx'

afterEach(cleanup)
const charts = Array.from({ length: 300 }, (_, i) => makeChart(seeded(i)))

describe('what the games deal', () => {
  it('draws the trick it names, and only that one', () => {
    expect(new Set(charts.map(c => c.trick))).toEqual(new Set(Object.keys(TRICKS)))
    for (const { trick, bars, line, pie, note } of charts) {
      expect(WHY[trick]).toBeTruthy()
      if (bars) { expect(bars.from !== 0).toBe(trick === 'cut'); expect(/^\d parts/.test(note)).toBe(trick === 'few') }
      if (line) { const gaps = line.labels.slice(1).map((y, i) => y - line.labels[i]); expect(new Set(gaps).size > 1).toBe(trick === 'uneven'); expect(line.low > line.high).toBe(trick === 'flipped') }
      if (pie) expect(pie.values.reduce((a, b) => a + b, 0) !== 100).toBe(trick === 'pie')
    }
  })
  it('has four different answers for every situation, and uses every test', () => {
    for (const s of SITUATIONS) { const all = [s.test, ...s.near]; expect(new Set(all).size, s.story).toBe(4); for (const t of all) expect(TESTS[t], t).toBeTruthy() }
    expect(new Set(SITUATIONS.map(s => s.test))).toEqual(new Set(Object.keys(TESTS)))
  })
  it('makes clouds of every strength', () => { const r = Array.from({ length: 200 }, (_, i) => cloud(seeded(i)).r); expect(Math.min(...r)).toBeLessThan(-0.9); expect(Math.max(...r)).toBeGreaterThan(0.9) })
  it('deals six different questions of the module, from as many lessons as it can', () => {
    for (const m of MODULES.filter(m => LESSONS.some(l => l.module === m.name))) for (const seed of [1, 2, 3]) {
      const { questions, hand } = dealMixed(m.name, seed), lessons = LESSONS.filter(l => l.module === m.name)
      expect(new Set(questions.map(q => q.item)).size).toBe(ASKED)
      expect(new Set(questions.map(q => q.lesson)).size).toBe(Math.min(ASKED, lessons.length))
      expect(lessons).toContain(hand)
      expect(hand.yourTurn).toBeTruthy()
    }
  })
})

describe('playing', () => {
  it('ends after three wrong answers and starts again', () => {
    render(<WhichTest onBest={() => {}} />)
    for (let i = 0; i < 3; i++) {
      const right = TESTS[SITUATIONS.find(s => screen.queryByText(s.story)).test]
      fireEvent.click(within(screen.getByRole('group', { name: 'Your answer' })).getAllByRole('button').find(b => b.textContent !== right))
      if (i < 2) fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    }
    expect(screen.getByText(/Game over: 0 points/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    expect(screen.getByLabelText('3 lives left')).toBeTruthy()
  })
  it('scores a right answer and reports a new best only when it is one', () => {
    const onBest = vi.fn()
    render(<WhichTest best={1} onBest={onBest} />)
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: TESTS[SITUATIONS.find(s => screen.queryByText(s.story)).test] }))
      fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    }
    expect(onBest.mock.calls).toEqual([[2]])
  })
  it('settles a guess and a chart', () => {
    render(<GuessR onBest={() => {}} />); fireEvent.click(screen.getByRole('button', { name: 'Lock it in' })); expect(screen.getByText(/It was r =/)).toBeTruthy(); cleanup()
    render(<SpotTrick onBest={() => {}} />); fireEvent.click(screen.getByRole('button', { name: TRICKS.none })); expect(screen.getByRole('button', { name: 'Next →' })).toBeTruthy()
  })
  it('goes through the mixed challenge: a miss names its lesson, five right open the hand work', () => {
    const module = MODULES[1].name, all = LESSONS.filter(l => l.module === module).flatMap(l => [...l.quiz, ...l.tasks.map(t => t.predict)])
    render(<Mixed module={module} onPass={() => {}} onOpen={() => {}} />)
    for (let i = 0; i < ASKED; i++) {
      const buttons = within(screen.getByRole('group', { name: 'Your answer' })).getAllByRole('button'), texts = buttons.map(b => b.textContent)
      const plain = o => { const { container, unmount } = render(<div>{o}</div>); const t = container.textContent; unmount(); return t }
      const item = all.find(q => q.options.length === texts.length && q.options.every(o => texts.includes(plain(o))))
      const want = i === 0 ? b => item && b.textContent !== item.options[item.answer] : b => item && b.textContent === item.options[item.answer]
      fireEvent.click(buttons.find(want) ?? buttons[0])
      fireEvent.click(screen.getByRole('button', { name: /Next question|Continue/ }))
    }
    expect(screen.getByRole('heading', { name: /of 6 right/ })).toBeTruthy()
    expect(screen.getByText('Worth another look:')).toBeTruthy()
    expect(!!screen.queryByText('Your turn, by hand')).toBe(/[56] of/.test(screen.getByRole('heading', { name: /of 6 right/ }).textContent))
  })
})
