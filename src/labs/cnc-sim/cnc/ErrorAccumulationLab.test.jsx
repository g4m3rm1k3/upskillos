// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import ErrorAccumulationLab from './ErrorAccumulationLab.jsx'

afterEach(cleanup)

const runAll = () => [1, 2, 3].forEach(n => fireEvent.click(screen.getByRole('button', { name: `Run line ${n}` })))

it('needs a prediction before it runs, then checks it', () => {
  render(<ErrorAccumulationLab />)
  expect(screen.getByRole('button', { name: 'Run line 1' }).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: '2' }))
  runAll()
  expect(screen.getByRole('status').textContent).toMatch(/^Correct/)
  expect(screen.getByRole('img', { name: /^G91/ }).getAttribute('aria-label')).toContain('10, 18, 28')
})

it('says what the answer was after a wrong prediction', () => {
  render(<ErrorAccumulationLab />)
  fireEvent.change(screen.getByLabelText('Mistake on line'), { target: { value: '0' } })
  fireEvent.click(screen.getByRole('button', { name: '1' }))
  runAll()
  expect(screen.getByRole('status').textContent).toContain('You said 1; it was 3')
})
