// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { WhyPanel } from './panels.jsx'

afterEach(cleanup)

describe('WhyPanel', () => {
  it('shows its children when its button is pressed, and hides them again', () => {
    render(<WhyPanel tag="Why radius 1?">Because it is the simplest circle.</WhyPanel>)
    const button = screen.getByRole('button', { name: 'Why radius 1?' })
    expect(screen.queryByText(/simplest circle/)).toBeNull()
    fireEvent.click(button)
    expect(screen.getByText(/simplest circle/)).toBeTruthy()
    fireEvent.click(button)
    expect(screen.queryByText(/simplest circle/)).toBeNull()
  })

  it('shows the parts of a `why`, and the `why` inside it as a panel one level deeper', () => {
    const why = { tag: 'Why?', explanation: 'The slope is zero.', math: 'x^2', steps: [{ text: 'Differentiate.', math: '2x' }], why: { explanation: 'It is a limit.' } }
    const { container } = render(<WhyPanel why={why} />)
    fireEvent.click(screen.getByRole('button', { name: 'Why?' }))
    expect(screen.getByText('The slope is zero.')).toBeTruthy()
    expect(screen.getByText('Differentiate.')).toBeTruthy()
    expect(container.querySelectorAll('.katex-display')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'But why?' }))
    expect(screen.getByText('It is a limit.')).toBeTruthy()
  })

  it('is absent when there is nothing to explain', () => {
    const { container } = render(<WhyPanel why={null} />)
    expect(container.innerHTML).toBe('')
  })
})
