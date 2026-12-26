// @vitest-environment happy-dom
// "Why it works": every number a step expects is worked out again, every step can be finished, and the
// pictures show the numbers their steps ask about.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LESSONS } from './curriculum.js'
import { WhyItWorks } from './Why.jsx'
import { PICTURES } from './playgrounds/why.jsx'
import { everySample, flagged, normalBelow } from './whyMaths.js'

const BUILT = LESSONS.filter(l => l.whyItWorks)
afterEach(cleanup)

it('covers every lesson of the modules it has reached', () => {
  const modules = new Set(BUILT.map(l => l.module))
  expect(BUILT.map(l => l.id)).toEqual(LESSONS.filter(l => modules.has(l.module)).map(l => l.id))
})

describe.each(BUILT.map(l => [l.id, l]))('%s', (id, lesson) => {
  const { steps, title, goal, end } = lesson.whyItWorks
  it('has right answers, hints and reasons', () => {
    expect(title && goal && end).toBeTruthy()
    for (const { say, see, ask } of steps) {
      expect(say && ask.q && ask.why).toBeTruthy()
      if (see) expect(PICTURES[see], see).toBeTruthy()
      if (ask.options) { expect(ask.options[ask.answer]).toBeTruthy(); expect(new Set(ask.options).size).toBe(ask.options.length) } else {
        expect(ask.hint).toBeTruthy()
        expect(Math.abs(ask.calc() - ask.answer), ask.q).toBeLessThanOrEqual((ask.tol ?? 0.005) + 1e-9)
      }
    }
  })
  it('opens step by step and finishes', () => {
    const onSolve = vi.fn()
    const { container } = render(<WhyItWorks lesson={lesson} onSolve={onSolve} />)
    steps.forEach(({ ask }, i) => {
      const items = container.querySelectorAll('.st-why-steps > li')
      expect(items).toHaveLength(i + 1)
      const last = items[i]
      if (ask.options) fireEvent.click(last.querySelectorAll('.st-option')[0])
      else {
        const input = last.querySelector('.st-turn-answer input')
        fireEvent.change(input, { target: { value: '99999' } }); fireEvent.keyDown(input, { key: 'Enter' })
        expect(container.querySelectorAll('.st-why-steps > li')).toHaveLength(i + 1)
        fireEvent.change(input, { target: { value: String(ask.answer) } }); fireEvent.keyDown(input, { key: 'Enter' })
      }
    })
    expect(screen.getByText('You worked it out.')).toBeTruthy()
    expect(onSolve).toHaveBeenCalledWith(id)
  })
})

describe('the pictures', () => {
  it('deals every sample and shows the averages the step asks for', () => {
    const { container } = render(<PICTURES.everySample />)
    fireEvent.click(screen.getByRole('button', { name: 'Deal all nine' }))
    expect(container.querySelectorAll('tbody tr')).toHaveLength(9)
    expect([...container.querySelectorAll('tfoot th')].slice(1).map(t => t.textContent)).toEqual(['1.33', '2.67'])
  })
  it('moves a point with the arrow keys', () => {
    render(<PICTURES.products />)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Point 1 at 2, 3' }), { key: 'ArrowUp' })
    expect(screen.getByRole('button', { name: 'Point 1 at 2, 3.5' })).toBeTruthy()
  })
  it('uses the right bell curve', () => {
    expect(normalBelow(1.96)).toBeCloseTo(0.975, 4)
    expect(1000 * flagged(1)).toBeCloseTo(43, 0)
    expect(1000 * flagged(2)).toBeLessThan(1)
  })
  it('checks the claim that the mean of a sample is off by σ² ÷ n on average', () => {
    const s = everySample([2, 4, 6])
    expect(s.reduce((a, x) => a + (x.mean - 4) ** 2, 0) / 9).toBeCloseTo(8 / 3 / 2, 10)
  })
})
