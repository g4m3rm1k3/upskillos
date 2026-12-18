// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

const progress = vi.hoisted(() => ({}))
vi.mock('../../hooks/useProgress.js', () => ({ useProgress: () => progress }))

const { default: LessonQuizBlock } = await import('./LessonQuizBlock.jsx')

const questions = [
  { id: 'q1', text: 'What is 2 + 2?', options: ['4', '22', '5'], answer: '4', explanation: 'Two more than two is four.', hints: ['Count up from 2.'] },
  { id: 'q2', type: 'input', text: 'Half of 1?', answer: '1/2' },
]

const answer = (option) => {
  fireEvent.click(screen.getAllByText(option)[0])
  fireEvent.click(screen.getAllByRole('button', { name: 'Check answer' })[0])
}

beforeEach(() => {
  Object.assign(progress, {
    setQuizScore: vi.fn(), markCheckpoint: vi.fn(), setQuizStates: vi.fn(), ensureQuizTotal: vi.fn(),
    getQuizStates: () => ({}),
  })
})
afterEach(cleanup)

it('explains the answer once it is right, and not before', () => {
  render(<LessonQuizBlock lessonId="l1" questions={questions} />)
  expect(screen.queryByText(/Two more than two/)).toBeNull()
  answer('22')
  expect(screen.getByText('Not quite')).toBeTruthy()
  expect(screen.queryByText(/Two more than two/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  answer('4')
  expect(screen.getByText(/Two more than two/)).toBeTruthy()
})

it('shows a hint before the answer', () => {
  render(<LessonQuizBlock lessonId="l1" questions={questions} />)
  fireEvent.click(screen.getAllByRole('button', { name: /Hint/ })[0])
  expect(screen.getByText('Count up from 2.')).toBeTruthy()
})

it('marks the lesson complete when every answer is right, and saves each one', () => {
  render(<LessonQuizBlock lessonId="l1" questions={questions} />)
  answer('4')
  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '0.5' } })
  expect(progress.markCheckpoint).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Check answer' }))
  expect(progress.markCheckpoint).toHaveBeenCalledWith('l1', 'quiz-passed')
  expect(progress.setQuizScore).toHaveBeenLastCalledWith('l1', 2, 2, 2)
  expect(progress.setQuizStates.mock.lastCall[1][0]).toMatchObject({ selected: '4', submitted: true, correct: true })
})

it('keeps a saved right answer right after the wording of the option changes', () => {
  progress.getQuizStates = () => ({ 0: { selected: '4, because it is two pairs', submitted: true, correct: true } })
  render(<LessonQuizBlock lessonId="l1" questions={questions} />)
  expect(screen.getByRole('button', { pressed: true }).textContent).toContain('4')
})
