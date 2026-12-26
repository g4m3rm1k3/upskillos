// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ExerciseGuide, { RunReport } from './ExerciseGuide.jsx'

afterEach(cleanup)

const guide = { need: [{ say: 'Positions start at `0`.', js: 'list[0]', python: 'items[0]' }], hints: ['First nudge', 'Second nudge'], why: 'Because it stops in time.' }
const show = props => render(<ExerciseGuide guide={guide} lang="js" answer="return arr[i]" onUseAnswer={() => {}} {...props} />)

it('teaches first, in the learner’s language, and keeps the answer shut until they have tried', () => {
  show({ lang: 'python' })
  expect(screen.getByText('items[0]')).toBeTruthy()
  expect(screen.queryByText('list[0]')).toBeNull()
  expect(screen.getByRole('button', { name: 'Answer: after your first try' }).disabled).toBe(true)
  expect(screen.queryByText('return arr[i]')).toBeNull()
})

it('gives one hint at a time', () => {
  show()
  fireEvent.click(screen.getByRole('button', { name: 'Hint 1 of 2' }))
  expect(screen.getByText('First nudge')).toBeTruthy()
  expect(screen.queryByText('Second nudge')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Hint 2 of 2' }))
  expect(screen.getByRole('button', { name: 'No more hints' }).disabled).toBe(true)
})

it('shows the answer and its reason after a try, and leaves the learner’s code alone until asked', () => {
  const use = vi.fn()
  show({ tried: true, onUseAnswer: use })
  fireEvent.click(screen.getByRole('button', { name: 'Show the answer' }))
  expect(screen.getByText('return arr[i]')).toBeTruthy()
  expect(screen.getByText('Because it stops in time.')).toBeTruthy()
  expect(use).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Put it in the editor' }))
  expect(use).toHaveBeenCalledOnce()
})

it('reports what a failing check got, and the reason only once everything passes', () => {
  const result = pass => ({ testResult: { ok: pass, checks: [{ label: 'f(2) → 4', pass, got: '5' }] }, output: ['hello'] })
  const { rerender } = render(<RunReport result={result(false)} why={guide.why} />)
  expect(screen.getByText('5')).toBeTruthy()
  expect(screen.getByText('hello')).toBeTruthy()
  expect(screen.queryByText(guide.why)).toBeNull()
  rerender(<RunReport result={result(true)} why={guide.why} />)
  expect(screen.getByText(guide.why)).toBeTruthy()
})
