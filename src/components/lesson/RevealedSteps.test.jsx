// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import FirstPrinciplesLesson from './FirstPrinciplesLesson.jsx'
import NarrativeStory from './NarrativeStory.jsx'

afterEach(cleanup)
const press = name => fireEvent.click(screen.getByRole('button', { name }))

describe('a story told in acts', () => {
  const story = { title: 'The ladder', acts: [{ title: 'The wall', content: 'It slides.' }, { title: 'The floor', content: 'It stops.' }], resolution: 'Both rates are linked.' }

  it('shows one act at a time, then what they led to', () => {
    render(<NarrativeStory story={story} />)
    expect(screen.getByText('It slides.')).toBeTruthy()
    expect(screen.queryByText('It stops.')).toBeNull()
    press('Act 2: The floor →')
    expect(screen.getByText('It stops.')).toBeTruthy()
    expect(screen.queryByText('It slides.')).toBeNull()
    expect(screen.queryByText('Both rates are linked.')).toBeNull()
    press('See the full picture →')
    expect(screen.getByText('Both rates are linked.')).toBeTruthy()
  })

  it('opens the act before again', () => {
    render(<NarrativeStory story={story} />)
    press('Act 2: The floor →')
    press('← Review The wall')
    expect(screen.getByText('It slides.')).toBeTruthy()
    expect(screen.getByText('It stops.')).toBeTruthy()
  })
})

describe('an idea rebuilt from first principles', () => {
  const discovery = { title: 'The winch', persona: 'How fast is it rising **right now**?', steps: [{ phase: 'need', title: 'Why tools fail', content: 'r changes.' }, { phase: 'discovery', title: 'Small slices', content: 'Cut it up.' }] }

  it('formats the introduction, and marks the phase the reader is in', () => {
    render(<FirstPrinciplesLesson discovery={discovery} />)
    expect(screen.getByText('right now').tagName).toBe('STRONG')
    expect(screen.getByText('1. Need').getAttribute('aria-current')).toBe('step')
    press('Small slices →')
    expect(screen.getByText('2. Discovery').getAttribute('aria-current')).toBe('step')
    expect(screen.getByText('Cut it up.')).toBeTruthy()
  })
})
