// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import SteppedProof from './SteppedProof.jsx'

afterEach(cleanup)

it('shows one step of a proof at a time, and closes its explanations when the step changes', () => {
  const steps = [
    { tag: 'Definition', instruction: 'Write the limit.', math: 'a', why: { tag: 'Why a limit?', explanation: 'A slope needs two points.' } },
    { tag: 'Algebra', instruction: 'Cancel h.', math: 'b', why: { tag: 'Why cancel?', explanation: 'h is not zero.' } },
  ]
  render(<SteppedProof kind="Proof" proof={{ title: 'A rule', preamble: 'From the definition.', steps }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Why a limit?' }))
  expect(screen.getByText('A slope needs two points.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Next step →' }))
  expect(screen.getByText('Cancel h.')).toBeTruthy()
  expect(screen.getByText('Step 2 of 2')).toBeTruthy()
  expect(screen.queryByText('h is not zero.')).toBeNull()
  expect(screen.getByRole('button', { name: 'Next step →' }).disabled).toBe(true)
})
