// @vitest-environment happy-dom
// Try it keeps its place across a reload: each finished step is saved as a solved check, and the
// sequence reopens after the steps already solved.
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TrySequence from './TrySequence.jsx'

afterEach(cleanup)

const spec = () => ({
  lead: 'Lead.',
  steps: [
    { md: 'First text.' },
    { predict: { id: 'q1', teach: 'Teach one.', prompt: 'First question?', answer: 1, explain: 'One.' } },
    { md: 'Second text.' },
    { predict: { id: 'q2', teach: 'Teach two.', prompt: 'Second question?', answer: 2, explain: 'Two.' } },
  ],
})

describe('TrySequence', () => {
  it('records a step when it is answered', () => {
    const onSolved = vi.fn()
    render(<TrySequence spec={spec()} solved={[]} onSolved={onSolved} onDone={() => {}} />)
    expect(screen.queryByText('Second text.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /show me the answer/i }))
    expect(onSolved).toHaveBeenCalledWith('q1')
    expect(screen.getByText('Second text.')).toBeTruthy()
  })
  it('reopens after the steps already solved, as after a reload', () => {
    render(<TrySequence spec={spec()} solved={['q1']} onSolved={() => {}} onDone={() => {}} />)
    expect(screen.getByText('Second text.')).toBeTruthy()
    expect(screen.getByText('Second question?')).toBeTruthy()
  })
})
