// @vitest-environment happy-dom
// The drills page (with Python stood in for) and what counts as mastering a lesson.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LESSONS } from './curriculum.js'
import { DRILLS } from './lessons/drills/index.js'
import { Drills } from './Drills.jsx'
import { Predict } from './Study.jsx'
import { isMastered, masteryOf, workOf } from './mastery.js'
import { runPython } from './python.js'

vi.mock('./python.js', async original => ({ ...await original(), runPython: vi.fn() }))
vi.mock('./Code.jsx', async original => ({ ...await original(), PyEditor: ({ label, code, onChange }) => <textarea aria-label={label} value={code} onChange={e => onChange(e.target.value)} /> }))
afterEach(cleanup)
const lesson = LESSONS[1], drills = DRILLS[lesson.id]

describe('mastery', () => {
  it('goes from nothing to mastered, one kind of work at a time', () => {
    const store = { quiz: { [lesson.id]: lesson.quiz.map((_, i) => i) }, hand: [lesson.id], maths: [lesson.id], tasks: lesson.tasks.map(t => t.id), drills: [0, 1, 2].map(i => `${lesson.id}:${i}`), done: { [lesson.id]: { at: 'x' } } }
    expect(masteryOf(lesson, {})).toBe(0)
    expect(masteryOf(lesson, { hand: [lesson.id] })).toBeCloseTo(1 / 6)
    expect(masteryOf(lesson, store)).toBe(1)
    expect(isMastered(lesson, store)).toBe(true)
    for (const key of Object.keys(store)) expect(isMastered(lesson, { ...store, [key]: undefined }), key).toBe(false)
  })
  it('has all six kinds of work in every lesson', () => { for (const l of LESSONS) expect(workOf(l, {}).map(w => w.key), l.id).toEqual(['quiz', 'hand', 'maths', 'tasks', 'drills', 'done']) })
})

describe('the drills page', () => {
  it('checks, says what is wrong, then solves and goes on to the next', async () => {
    const onSolve = vi.fn(), onDraft = vi.fn()
    render(<Drills lesson={lesson} onSolve={onSolve} onDraft={onDraft} />)
    expect(screen.getByRole('heading', { name: drills[0].title })).toBeTruthy()
    runPython.mockResolvedValueOnce({ ok: true, output: '', checks: [{ name: 'average', pass: false, message: 'it is still None.' }] })
    fireEvent.click(screen.getByRole('button', { name: /Check/ }))
    await waitFor(() => expect(screen.getByText(/still None/)).toBeTruthy())
    expect(onSolve).not.toHaveBeenCalled()
    expect(runPython.mock.calls[0][1].drill.others).toHaveLength(3)
    fireEvent.change(screen.getByLabelText('Your code'), { target: { value: 'average = 1' } })
    expect(onDraft).toHaveBeenCalledWith(`${lesson.id}:0`, 'average = 1')
    runPython.mockResolvedValueOnce({ ok: true, output: '', checks: [{ name: 'average', pass: true }] })
    fireEvent.click(screen.getByRole('button', { name: /Check/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Next drill/ }))
    expect(onSolve).toHaveBeenCalledWith(`${lesson.id}:0`)
    expect(screen.getByRole('heading', { name: new RegExp(drills[1].title) })).toBeTruthy()
  })
  it('opens at the first drill not solved yet', () => {
    render(<Drills lesson={lesson} solved={[`${lesson.id}:0`]} onSolve={() => {}} onDraft={() => {}} />)
    expect(screen.getByRole('button', { name: new RegExp(drills[1].title), pressed: true })).toBeTruthy()
  })
})

it('shows the answer to a prediction only after a guess', () => {
  render(<Predict item={{ question: 'Which is larger?', answer: 'The mean.' }} />)
  const compare = screen.getByRole('button', { name: 'Compare' })
  expect(compare.disabled).toBe(true)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'the mean' } })
  fireEvent.click(compare)
  expect(screen.getByText('The mean.')).toBeTruthy()
})
