// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import LessonPlayer from './LessonPlayer.jsx'

vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange }) => <textarea aria-label="editor" value={value} onChange={event => onChange(event.target.value)} />,
}))
vi.mock('../../../utils/useSpeech.js', () => {
  const speech = { speak: () => Promise.resolve(), stop: () => {} }
  return { useSpeech: () => speech }
})

const lesson = {
  id: 'demo-1',
  title: 'Adding',
  series: { id: 'demo', title: 'Demo' },
  checkpoints: [{ id: 'cp', label: 'First sum' }],
  segments: [
    { type: 'narration', text: 'Here is a sum.', code: 'console.log(1 + 1)' },
    { type: 'checkpoint', id: 'cp' },
    { type: 'narration', text: 'Read it again.' },
    { type: 'challenge', text: 'Challenge. Print 5.', startCode: '', hint: 'Use 2 + 3', solution: 'console.log(2 + 3)', why: 'console.log prints the value of 2 + 3.', validate: ({ logs }) => logs[0] === '5' },
  ],
}

const open = (props = {}) => render(<MemoryRouter><LessonPlayer lesson={lesson} onBack={() => {}} {...props} /></MemoryRouter>)
const press = name => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  localStorage.clear()
  // No typing animation: each step shows its code at once.
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('runs a step\'s code and walks to the end', () => {
  const onNext = vi.fn()
  open({ onNext, nextTitle: 'Loops' })
  press('Start lesson')
  expect(screen.getByText('Here is a sum.')).toBeTruthy()
  expect(screen.getByText('2')).toBeTruthy()
  press(/Next/)
  press(/Next/)

  fireEvent.change(screen.getByLabelText('editor'), { target: { value: 'console.log(4)' } })
  press('Run')
  expect(screen.getByRole('status').textContent).toContain('Try again')
  fireEvent.change(screen.getByLabelText('editor'), { target: { value: 'console.log(5)' } })
  press('Run')
  expect(screen.getByRole('status').textContent).toContain('Correct')

  press(/Next/)
  expect(screen.getByText('Lesson complete')).toBeTruthy()
  press('Next: Loops')
  expect(onNext).toHaveBeenCalled()
})

it('offers the answer, with why it works, only after a run that did not pass', () => {
  open()
  press('Start lesson')
  press(/Next/)
  press(/Next/)
  expect(screen.queryByRole('button', { name: 'Show the answer' })).toBeNull()
  fireEvent.change(screen.getByLabelText('editor'), { target: { value: 'console.log(4)' } })
  press('Run')
  press('Show the answer')
  expect(screen.getByText('console.log(2 + 3)')).toBeTruthy()
  expect(screen.getByText('console.log prints the value of 2 + 3.')).toBeTruthy()
  // Shown, not typed in for the learner.
  expect(screen.getByLabelText('editor').value).toBe('console.log(4)')
})

it('goes back over a checkpoint', () => {
  open()
  press('Start lesson')
  press(/Next/)
  expect(screen.getByText('Read it again.')).toBeTruthy()
  press('Back')
  expect(screen.getByText('Here is a sum.')).toBeTruthy()
})

it('resumes from the last checkpoint, with it marked as reached', () => {
  open()
  press('Start lesson')
  press(/Next/)
  cleanup()
  open()
  expect(screen.getByTitle('Go to: First sum (reached)')).toBeTruthy()
  press('Resume lesson')
  expect(screen.getByText('Read it again.')).toBeTruthy()
})

it('shows the three tabs and a preview in a web lesson', async () => {
  const web = { ...lesson, id: 'web-1', language: 'web', checkpoints: [], segments: [{ type: 'narration', text: 'A page.', files: { html: '<b>Hi</b>', css: 'b{}', js: '' } }] }
  open({ lesson: web })
  press('Start lesson')
  expect(screen.getByLabelText('editor').value).toBe('b{}')
  press('HTML')
  expect(screen.getByLabelText('editor').value).toBe('<b>Hi</b>')
  expect((await screen.findByTitle('Preview')).getAttribute('srcdoc')).toContain('<b>Hi</b>')
})
