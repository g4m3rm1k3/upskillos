// @vitest-environment happy-dom
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../hooks/useProgress.js', () => ({
  useProgress: () => ({ getLessonProgress: () => ({ status: 'not-started' }) }),
}))

const openPin = vi.fn()
vi.mock('../../hooks/usePinLauncher.js', () => ({ usePinLauncher: () => ({ openPin }) }))

import { PATHS } from '../../paths/learningPaths.ts'
import SpotlightGrid from './SpotlightGrid.jsx'
import { SPOTLIGHT } from '../../data/spotlight.js'
import { resolveEntry } from './TopicTable.jsx'
import { TOPICS, TOPIC_ORDER } from '../../data/topicGroups.js'

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Spotlight', () => {
  it('every entry is a real app in its registry (a renamed key would silently vanish)', () => {
    for (const item of SPOTLIGHT) {
      expect(resolveEntry({ kind: item.kind, key: item.key }), `${item.kind}:${item.key}`).not.toBeNull()
      expect(item.highlights.length, item.key).toBeGreaterThan(0)
    }
  })

  it('leads with the apps chosen for it, in order', () => {
    expect(SPOTLIGHT.map(i => i.key)).toEqual(['lesson-engine', 'grapher-lab', 'codelens', 'openmat', 'calculus', 'linear-algebra', 'linear-algebra-lab', 'html-lab', 'notebook-lab', 'bytes-lab', 'ml-foundations', 'ml-lab',
      'qmaze-lab', 'neural-net-lab', 'mesh-lab', 'code-typing', 'project-studio', 'dsa-patterns', 'dynamic-programming', 'game-studio', 'backend-lab', 'physics'])
  })

  it('is the first category on the Home page', () => {
    expect(TOPIC_ORDER[0]).toBe('spotlight')
    expect(TOPICS.spotlight.subtopics.featured.items.map(i => i.key)).toEqual(SPOTLIGHT.map(i => i.key))
  })

  it('groups paths and featured items under their subjects without duplicates', () => {
    render(<MemoryRouter><SpotlightGrid /></MemoryRouter>)
    for (const path of PATHS) {
      const subject = screen.getByRole('region', { name: TOPICS[path.topic].label })
      expect(within(subject).getByText(path.title).closest('a').getAttribute('href')).toBe('/paths/' + path.id)
    }
    const maths = within(screen.getByRole('region', { name: 'Mathematics' }))
    for (const name of ['Learning paths', 'Courses', 'Labs & tools']) {
      expect(maths.getByRole('heading', { name })).toBeTruthy()
    }
    expect(maths.getByRole('button', { name: /Open Calculus/i })).toBeTruthy()
    const jump = screen.getByRole('combobox', { name: 'Jump to subject' })
    fireEvent.change(jump, { target: { value: 'mathematics' } })
    expect(document.activeElement.id).toBe('spotlight-mathematics')
    expect(screen.getAllByRole('article')).toHaveLength(SPOTLIGHT.length)
    expect(screen.getAllByRole('link')).toHaveLength(PATHS.length)
  })

  it('renders every app with its description and opens it', () => {
    render(<MemoryRouter><SpotlightGrid /></MemoryRouter>)
    for (const item of SPOTLIGHT) expect(screen.getByText(item.headline)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Open CodeLens/ }))
    expect(openPin).toHaveBeenCalledWith(expect.objectContaining({ id: 'codelens', labKey: 'codelens' }))
  })

  it.each([
    ['ML Foundations Lab', 'ml-foundations'],
    ['Linear Algebra Lab', 'linear-algebra-lab'],
    ['Dynamic Programming Lab', 'dynamic-programming'],
  ])('opens %s from its Spotlight card', (label, labKey) => {
    render(<MemoryRouter><SpotlightGrid /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: `Open ${label}` }))
    expect(openPin).toHaveBeenCalledWith(expect.objectContaining({ id: labKey, labKey }))
  })
})
