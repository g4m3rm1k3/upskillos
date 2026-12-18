// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it } from 'vitest'
import Choices, { rightOption } from './Choices.jsx'

afterEach(cleanup)

let latest

function Editor({ question }) {
  const [value, setValue] = useState(question)
  latest = value
  return <Choices label="Options" question={value} onChange={setValue} />
}

const rightText = () => latest.options[rightOption(latest)]

it.each([
  ['by its text', { options: ['a', 'b', 'c'], answer: 'b' }],
  ['by its position', { options: ['a', 'b', 'c'], correct: 1 }],
])('keeps the right option marked %s while the options change', (_, question) => {
  render(<Editor question={question} />)
  expect(rightText()).toBe('b')

  fireEvent.change(screen.getByLabelText('Option 2'), { target: { value: 'better' } })
  expect(rightText()).toBe('better')

  fireEvent.click(screen.getByRole('button', { name: 'Move option 2 up' }))
  expect(latest.options).toEqual(['better', 'a', 'c'])
  expect(rightText()).toBe('better')

  fireEvent.click(screen.getByRole('button', { name: 'Remove option 3' }))
  expect(rightText()).toBe('better')

  fireEvent.click(screen.getByLabelText('Option 2 is right'))
  expect(rightText()).toBe('a')
})

it('asks for the right option when it has been removed', () => {
  render(<Editor question={{ options: ['a', 'b'], correct: 1 }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Remove option 2' }))
  expect(screen.getByText('Mark the right option.')).toBeTruthy()
})
