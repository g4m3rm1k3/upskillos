// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ProgressProvider } from '../../context/ProgressContext.jsx'
import { MontyProvider } from './MontyContext.tsx'
import CompassPage from './CompassPage.tsx'

vi.mock('../../context/AuthContext.jsx', () => ({ useAuth: () => ({ pushNow: vi.fn() }) }))
vi.mock('../../components/desktop/useOpenLab.js', () => ({ useOpenLab: () => vi.fn() }))

const saved = () => JSON.parse(localStorage.getItem('oc-compass'))
const at = (y, m, d, h = 10) => vi.setSystemTime(new Date(y, m - 1, d, h))
const open = path => render(<MemoryRouter initialEntries={[path]}><ProgressProvider><MontyProvider><CompassPage /></MontyProvider></ProgressProvider></MemoryRouter>)

beforeEach(() => {
  localStorage.clear()
  Element.prototype.scrollIntoView = vi.fn()
  vi.useFakeTimers({ toFake: ['Date'] })
  at(2026, 12, 28) // Monday
})
afterEach(() => { cleanup(); vi.useRealTimers() })

it('turns what a learner types into a goal made of lessons, and brings up the first one', async () => {
  open('/compass?view=new')
  fireEvent.click(screen.getByRole('button', { name: 'Start this goal' }))
  expect(screen.getByRole('alert').textContent).toContain('Say what you want to be able to do.')

  fireEvent.change(screen.getByRole('textbox', { name: 'Your goal' }), { target: { value: 'Understand linear algebra' } })
  fireEvent.click(await screen.findByRole('button', { name: 'Add Linear Algebra, Course' }))
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
  const [firstChapter] = screen.getAllByRole('checkbox')
  fireEvent.click(firstChapter)
  expect(screen.getByRole('status').textContent).toContain('Monday, Wednesday and Friday: you finish')
  fireEvent.click(screen.getByRole('button', { name: 'Start this goal' }))

  const card = await screen.findByRole('article', { name: 'Understand linear algebra' })
  expect(card.textContent).toContain('Today: 1 lesson.')
  expect(within(card).getByRole('button', { name: /Start/ })).toBeTruthy()
  expect(saved().plans[0].track.steps.every(id => id.startsWith('linear-algebra::'))).toBe(true)
})

const seed = (over = {}) => localStorage.setItem('oc-compass', JSON.stringify({
  plans: [{ id: 'g', title: 'Calculus', createdAt: '2026-12-28T10:00:00', countFrom: '2026-12-28', status: 'active', actions: [], track: { sources: [{ kind: 'course', id: 'calculus' }], steps: ['calculus::ch1-limits-intro', 'calculus::ch2-000', 'calculus::ch2-001'], days: [1, 3, 5], perDay: 1 }, ...over }],
}))

it('ticks a lesson off by itself when its quiz was passed today', () => {
  seed()
  localStorage.setItem('oc-progress', JSON.stringify({ 'calculus::ch1-limits-intro': { completedAt: Date.now(), quiz: { correct: 4, attempted: 4, total: 4, attemptedAt: Date.now() } } }))
  open('/compass')
  expect(screen.getByRole('heading', { name: 'Done for today' })).toBeTruthy()
  expect(screen.getByRole('article').textContent).toContain('✓ Done for today. Next study day: Wednesday.')
  expect(screen.getByRole('progressbar', { name: 'Calculus: lessons done' }).getAttribute('aria-valuenow')).toBe('1')
})

it('lets a learner who did not finish a lesson keep the day, and take that back', () => {
  seed()
  open('/compass')
  fireEvent.click(screen.getByRole('button', { name: 'I worked on it' }))
  expect(screen.getByRole('article').textContent).toContain('✓ Done for today')
  expect(screen.getByRole('article').textContent).toContain('3 lessons left')
  fireEvent.click(screen.getByRole('button', { name: 'Worked on it today' }))
  expect(screen.getByRole('article').textContent).toContain('Today: 1 lesson.')
})

it('offers a lighter plan after missed days, says what it means, and starts clean', () => {
  seed()
  at(2027, 1, 4)
  open('/compass')
  const look = screen.getByRole('region', { name: 'It has been a few days: Calculus' })
  expect(look.textContent).toContain('you kept 0 of 3 planned days')
  fireEvent.click(within(look).getByRole('button', { name: /Make it lighter/ }))
  expect(saved().plans[0].track.days).toHaveLength(2)
  expect(saved().plans[0].reviews[0]).toMatchObject({ choice: 'lighter', kept: 0, planned: 3 })
  expect(screen.queryByRole('region', { name: /few days/ })).toBeNull()
})

it('still opens a goal from before goals had lessons, and offers to choose some', () => {
  localStorage.setItem('oc-compass', JSON.stringify({ plans: [{ id: 'old', title: 'Learn SQL', createdAt: '2026-06-01T10:00:00.000Z', status: 'active', actions: [{ id: 'a', label: 'Study session', cadence: 'weekdays', why: 'Blocks help.', calendarEventIds: ['ev-1'], log: [], status: 'active' }] }] }))
  open('/compass')
  fireEvent.click(screen.getByRole('button', { name: 'Done: Study session' }))
  expect(saved().plans[0].actions[0].log).toEqual([{ date: '2026-12-28', outcome: 'done' }])
  fireEvent.click(screen.getByRole('button', { name: 'Undo: Study session' }))
  expect(saved().plans[0].actions[0].log).toEqual([])
  expect(screen.getByRole('link', { name: 'Choose lessons for it' })).toBeTruthy()
})

it('asks before deleting a goal', () => {
  seed()
  open('/compass?view=goal&id=g')
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
  const dialog = screen.getByRole('alertdialog')
  expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Keep it' }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
  expect(saved().plans).toEqual([])
  expect(saved().deleted).toHaveProperty('g')
})

it('goes through every due card, without skipping any', () => {
  const card = n => ({ id: `c${n}`, front: `Question ${n}`, back: 'A', step: 0, dueDate: '2026-12-01T00:00:00Z', reviewCount: 0, createdAt: '' })
  localStorage.setItem('oc-compass', JSON.stringify({ flashcards: [card(1), card(2), card(3)] }))
  open('/compass?view=cards')
  const box = screen.getByRole('region', { name: 'Cards to answer' })
  for (const n of [1, 2, 3]) {
    expect(box.textContent).toContain(`Question ${n}`)
    fireEvent.click(within(box).getByRole('button', { name: /show it/ }))
    fireEvent.click(within(box).getByRole('button', { name: 'Good' }))
  }
  expect(box.textContent).toContain('Nothing to answer today')
})
