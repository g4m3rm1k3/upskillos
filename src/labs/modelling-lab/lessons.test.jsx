// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import ModellingLab from './index.jsx'
import { LESSONS } from './lessons/index.js'
import { readProgress, saveOpen, saveProgress } from './progress.js'

const go = (name) => fireEvent.click(screen.getAllByRole('button', { name })[0])
const title = () => screen.getByRole('heading', { level: 1 }).textContent
const pick = (id) => fireEvent.change(screen.getByRole('combobox', { name: 'Lesson' }), { target: { value: id } })

describe('going from lesson to lesson', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('begins with lesson 1, and remembers the lesson and the place in each', () => {
    render(<ModellingLab />)
    expect(title()).toBe('Your hand is a bad thermometer')
    go(/Turning a length/)
    pick('heat')
    expect(title()).toBe('A cup and a bath')
    go(/How fast does it come/)
    cleanup(); render(<ModellingLab />)
    expect(title()).toBe('How fast does it come?')
    pick('temperature')
    expect(title()).toBe('Turning a length into a number')
  })

  it('leads from the end of lesson 1 into lesson 2', () => {
    saveProgress('temperature', { at: 'set' }); render(<ModellingLab />)
    go('Go to Lesson 2: Heat and energy')
    expect(title()).toBe('A cup and a bath')
  })

  it('has the test on lesson 1 inside lesson 2, and keeps its result with lesson 1', () => {
    saveOpen('heat'); render(<ModellingLab />)
    go(/Test on Temperature/)
    expect(title()).toBe('Test on the last lesson: Temperature')
    go('Start the test')
    expect(screen.getByRole('combobox', { name: 'Lesson' }).disabled).toBe(true)
    LESSONS[0].steps.flatMap(step => step.problems).forEach(() => {
      const radio = document.querySelector('.ml-problem input[type=radio]')
      if (radio) fireEvent.click(radio); else fireEvent.change(screen.getByRole('textbox'), { target: { value: '99999' } })
      fireEvent.submit(document.querySelector('.ml-problem form'))
    })
    expect(readProgress('temperature').missed.length).toBeGreaterThan(5)
    expect(readProgress('heat').missed).toEqual([])
  })

  it('finds the words of both lessons, and goes back to where one was taught', () => {
    saveOpen('heat'); render(<ModellingLab />)
    go(/Glossary/)
    const panel = screen.getByRole('complementary', { name: 'Glossary' })
    fireEvent.change(within(panel).getByRole('searchbox'), { target: { value: 'kilopascal' } })
    fireEvent.click(within(panel).getByRole('button', { name: /Taught in/ }))
    expect(title()).toBe('How cold can it get?')
  })

  it('draws every figure that a step asks for', () => {
    for (const lesson of LESSONS) for (const step of lesson.steps.filter(s => s.figure)) {
      saveOpen(lesson.id); saveProgress(lesson.id, { at: step.id }); render(<ModellingLab />)
      expect([step.id, Boolean(document.querySelector('.ml-figure svg'))]).toEqual([step.id, true])
      cleanup()
    }
  })
})
