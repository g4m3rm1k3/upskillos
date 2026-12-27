// @vitest-environment happy-dom
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import OddsLab from './OddsLab.jsx'
import CardDiceLab from './CardDiceLab.jsx'
import { LESSONS, PROBLEM_COUNT, problemWith } from './lessons.js'
import { TABLES } from './tables.jsx'

afterEach(() => { cleanup(); localStorage.clear() })

const problem = n => within(screen.getByRole('region', { name: new RegExp(`^Problem ${n}`) }))
const answer = (box, text) => { fireEvent.change(box.getByLabelText('Your answer'), { target: { value: text } }); fireEvent.click(box.getByRole('button', { name: 'Check' })) }

describe('Probability Casino', () => {
  it('explains a known mistake, then accepts the answer, gives the reason and keeps the tick', () => {
    render(<OddsLab />)
    answer(problem(1), '1/11')
    expect(problem(1).getByText(/not equally likely/)).toBeTruthy()
    answer(problem(1), '4/36')
    expect(problem(1).getByText('✓ Right.')).toBeTruthy()
    cleanup(); render(<OddsLab />)
    expect(problem(1).getByText('✓ solved')).toBeTruthy()
    expect(screen.getByText(`1 of ${PROBLEM_COUNT} problems solved`)).toBeTruthy()
  })
  it('shows the answer only after a try, and gives no tick for it: the numbers change', () => {
    render(<OddsLab />)
    expect(problem(1).getByRole('button', { name: 'Show the answer' }).disabled).toBe(true)
    answer(problem(1), '1/2')
    fireEvent.click(problem(1).getByRole('button', { name: 'Show the answer' }))
    expect(problem(1).queryByText('✓ solved')).toBeNull()
    expect(problem(1).queryByRole('button', { name: 'Check' })).toBeNull()
    fireEvent.click(problem(1).getByRole('button', { name: 'Now try it with new numbers' }))
    const second = problemWith(LESSONS[0].problems[0], 1)
    expect(problem(1).getByText(second.ask)).toBeTruthy()
    answer(problem(1), String(second.answer))
    expect(problem(1).getByText('✓ solved')).toBeTruthy()
  })
  it('opens every lesson and every table', () => {
    render(<OddsLab />)
    for (const l of LESSONS) {
      fireEvent.click(within(screen.getByRole('navigation', { name: 'Lessons' })).getByRole('button', { name: new RegExp(l.title) }))
      expect(screen.getByRole('heading', { level: 1, name: l.title })).toBeTruthy()
    }
    fireEvent.click(screen.getByRole('button', { name: 'All the tables' }))
    for (const [name] of Object.values(TABLES)) fireEvent.click(screen.getByRole('button', { name }))
  })
  it('still gives the courses their dice and card tables', () => {
    render(<CardDiceLab />)
    fireEvent.click(screen.getByRole('button', { name: 'Roll 1,000 times' }))
    fireEvent.click(screen.getByRole('button', { name: 'A deck of cards' }))
    expect(screen.getByRole('button', { name: 'Draw a card' })).toBeTruthy()
  })
})
