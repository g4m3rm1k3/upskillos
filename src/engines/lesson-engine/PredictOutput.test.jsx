// @vitest-environment happy-dom
// An ```output fence in a lesson hides the example's output until the learner has predicted it.
import React from 'react'
import ReactMarkdown from 'react-markdown'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LessonPre } from './PredictOutput.tsx'

const lesson = (md) => render(<ReactMarkdown components={{ pre: LessonPre }}>{md}</ReactMarkdown>)
const md = 'Run it.\n\n```output\n1 2 3\nDone\n```\n\nAnd a table:\n\n```text\n==   equal to\n```\n'

afterEach(cleanup)

describe('output blocks', () => {
  it('hide the output until the learner reveals it', () => {
    lesson(md)
    expect(screen.queryByText(/1 2 3/)).toBeNull()
    expect(screen.getByText(/What will this print/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Reveal/ }))
    expect(screen.getByLabelText('Actual output').textContent).toBe('1 2 3\nDone')
  })

  it('say so when the prediction is exactly right, ignoring trailing spaces', () => {
    lesson(md)
    fireEvent.change(screen.getByLabelText('Your prediction'), { target: { value: '1 2 3  \nDone\n' } })
    fireEvent.click(screen.getByRole('button', { name: /Reveal/ }))
    expect(screen.getByText('Exactly right.')).toBeTruthy()
  })

  it('ask the learner to find the difference when it is wrong', () => {
    lesson(md)
    fireEvent.change(screen.getByLabelText('Your prediction'), { target: { value: '1 2 3' } })
    fireEvent.click(screen.getByRole('button', { name: /Reveal/ }))
    expect(screen.getByText(/find where your prediction differs/)).toBeTruthy()
  })

  it('leave every other block as it was', () => {
    lesson(md)
    expect(screen.getByText(/equal to/)).toBeTruthy()
  })
})
