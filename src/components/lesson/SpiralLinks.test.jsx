// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SpiralLinks from './SpiralLinks.jsx'
import helloWorld from '../../courses/cpp-from-scratch/1-foundations/001-types-and-variables.js'
import LESSON_IDS from '../../data/lessonIds.json'

const draw = (spiral) => render(<MemoryRouter><SpiralLinks spiral={spiral} /></MemoryRouter>)

describe('SpiralLinks', () => {
  afterEach(cleanup)

  // These cards were drawn blank: the lesson lists advice as plain text.
  it('shows the advice a C++ lesson gives', () => {
    draw(helloWorld.spiral)
    expect(screen.getByText('If you get stuck')).toBeTruthy()
    expect(screen.getByText(/Compile errors in real C\+\+ are informative/)).toBeTruthy()
  })

  it('links to a lesson named by id', () => {
    const [key, id] = Object.entries(LESSON_IDS)[0]
    draw({ recoveryPoints: [{ lessonId: id, label: 'Earlier', note: 'Start here' }] })
    expect(screen.getByRole('link', { name: 'Earlier' }).getAttribute('href')).toBe(`/chapter/${key}`)
  })

  it('draws nothing when there is nothing to show', () => {
    expect(draw(undefined).container.innerHTML).toBe('')
    cleanup()
    expect(draw({ recoveryPoints: [], futureLinks: [] }).container.innerHTML).toBe('')
  })
})
