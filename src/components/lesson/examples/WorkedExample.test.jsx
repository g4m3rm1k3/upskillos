// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WorkedExample from './WorkedExample.jsx'

vi.mock('../../viz/VizFrame.jsx', () => ({
  default: ({ id, initialProps }) => <div data-testid="viz">{id} at {initialProps.currentStep}</div>,
}))

afterEach(cleanup)
const press = name => fireEvent.click(screen.getByRole('button', { name }))

describe('WorkedExample', () => {
  it('asks first and shows a written solution when asked', () => {
    render(<WorkedExample number={1} example={{ title: 'Interlock', problem: 'When does it start?', solution: 'Door = 1\nStart = 1' }} />)
    expect(screen.queryByText(/Start = 1/)).toBeNull()
    press('Show the solution')
    expect(screen.getByText(/Start = 1/).querySelectorAll('br')).toHaveLength(1)
  })

  it('shows an example with nothing to ask at once, and its code as code', () => {
    const { container } = render(<WorkedExample number={1} example={{ title: 'Branch', code: 'git switch -c x\n# new branch', language: 'bash' }} />)
    expect(container.querySelector('pre').textContent).toContain('git switch -c x\n# new branch')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('goes through steps in order, with a hint for the hidden one, and ends on the result', () => {
    const steps = [
      { expression: 'x = 1', annotation: 'First reason.', hint: 'Look left.' },
      { expression: 'One fact per table', annotation: 'Second reason.' },
    ]
    render(<WorkedExample number={1} example={{ title: 'Steps', problem: 'Find x.', steps, answer: 'x is one.', visualizationId: 'Pic' }} />)
    expect(screen.queryByText('First reason.')).toBeNull()
    press('Give me a hint')
    expect(screen.getByText('Look left.')).toBeTruthy()
    press('Show step 1')
    expect(screen.getByText('First reason.')).toBeTruthy()
    expect(screen.queryByText('Look left.')).toBeNull()
    expect(screen.queryByText('x is one.')).toBeNull()
    press('Show step 2')
    expect(screen.getByText('One fact per table')).toBeTruthy()
    expect(screen.getByText('x is one.')).toBeTruthy()
    expect(screen.getByTestId('viz').textContent).toBe('Pic at 1')
    press('Start again')
    expect(screen.getByText('0 of 2 steps shown')).toBeTruthy()
  })
})
