// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PLANNED, SUBJECTS, UNITS } from './coursePlan.js'
import ModellingLab from './index.jsx'
import { LESSONS } from './lessons/index.js'

const ids = PLANNED.map(lesson => lesson.id)

describe('the plan of the course', () => {
  it('begins with the lessons that are written, in the same order and with the same titles', () => {
    expect(PLANNED.slice(0, LESSONS.length).map(({ id, title }) => [id, title])).toEqual(LESSONS.map(({ id, title }) => [id, title]))
  })

  it('needs nothing that is taught later, or never', () => {
    PLANNED.forEach((lesson, i) => { for (const need of lesson.needs) expect([lesson.id, need, ids.slice(0, i).includes(need)]).toEqual([lesson.id, need, true]) })
  })

  it('names each lesson once, and says what it teaches and in which subject', () => {
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    expect(new Set(PLANNED.map(lesson => lesson.title)).size).toBe(PLANNED.length)
    for (const lesson of PLANNED) {
      expect([lesson.id, lesson.what.length > 30, lesson.subjects.every(id => SUBJECTS[id])]).toEqual([lesson.id, true, true])
    }
  })
})

describe('the course map', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('shows every lesson, opens the ones that are ready, and says which come later', () => {
    render(<ModellingLab />)
    fireEvent.click(screen.getByRole('button', { name: /Course map/ }))
    expect(document.querySelectorAll('.ml-unit')).toHaveLength(UNITS.length)
    expect(document.querySelectorAll('.ml-unit li')).toHaveLength(PLANNED.length)
    expect(screen.getAllByText('Next to be written')).toHaveLength(1)
    expect(screen.getAllByText('Coming soon')).toHaveLength(PLANNED.length - LESSONS.length - 1)
    fireEvent.click(screen.getByRole('button', { name: /^Chemistry/ }))
    expect(document.querySelectorAll('.ml-unit li')).toHaveLength(PLANNED.filter(lesson => lesson.subjects.includes('chemistry')).length)
    fireEvent.click(screen.getByRole('button', { name: 'Open Heating different things' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The same heat, different warming')
  })
})
