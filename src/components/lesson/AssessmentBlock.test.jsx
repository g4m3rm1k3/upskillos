// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import AssessmentBlock from './AssessmentBlock.jsx'

// Reported by a learner: in C++ › C Foundations › Hello World every answer was marked
// wrong. The lesson stored each answer as the index of the correct option, and the
// block compared the chosen option's text with that index.
describe('AssessmentBlock', () => {
  afterEach(cleanup)
  const first = {
    id: 'exit-code',
    type: 'choice',
    text: 'What does `return 0` from main tell the operating system?',
    options: ['The program failed', 'The program succeeded', 'The program printed nothing'],
    answer: 1,
  }

  const choose = (optionText) => {
    fireEvent.click(screen.getByText(optionText))
    fireEvent.click(screen.getByRole('button', { name: /check/i }))
  }

  it('marks the option at the answer index correct', () => {
    render(<AssessmentBlock assessment={{ questions: [first] }} />)
    choose(first.options[first.answer])
    expect(screen.getByText('Correct')).toBeTruthy()
  })

  it('marks another option wrong', () => {
    render(<AssessmentBlock assessment={{ questions: [first] }} />)
    choose(first.options[(first.answer + 1) % first.options.length])
    expect(screen.getByText(/Not quite/)).toBeTruthy()
  })
})
