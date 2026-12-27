// @vitest-environment happy-dom
import React from 'react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'

vi.mock('../desktop/DesktopProvider.jsx', () => ({ useDesktop: () => ({ windows: [], openWindow: vi.fn() }) }))

import ExploreHost from './ExploreHost.jsx'

const Where = () => <output data-testid="where">{useLocation().pathname}</output>
const show = () => render(<MemoryRouter initialEntries={['/about']}><input aria-label="other" /><Where /><ExploreHost /></MemoryRouter>)
const open = detail => act(() => { window.dispatchEvent(new CustomEvent('oc-open-explore', { detail })) })
const box = () => screen.findByRole('textbox', { name: 'Search everything' })

beforeAll(() => import('./ExplorePanel.jsx'), 60_000) // it loads every registry
beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('Explore', () => {
  it('opens with Ctrl+K, but not while someone is typing', async () => {
    show()
    fireEvent.keyDown(screen.getByLabelText('other'), { key: 'k', ctrlKey: true })
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true })
    expect(await box()).toBeTruthy()
  })

  it('opens the best match on Enter and closes', async () => {
    show()
    open({ tab: 'all', query: 'calendar' })
    fireEvent.submit((await box()).closest('form'))
    expect(screen.getByTestId('where').textContent).toBe('/calendar')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens a reference over the page', async () => {
    const opened = vi.fn()
    window.addEventListener('oc-open-reference', opened)
    show()
    open({ tab: 'reference' })
    fireEvent.click(await screen.findByRole('button', { name: /^.*Greek/ }))
    expect(opened.mock.calls[0][0].detail.key).toBe('greek-letters')
    expect(screen.getByTestId('where').textContent).toBe('/about')
    window.removeEventListener('oc-open-reference', opened)
  })

  it('says so when nothing matches, and offers everything again', async () => {
    show()
    open({ query: 'zzzzqqqq' })
    await box()
    expect(screen.getByText(/Nothing found/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show everything' }))
    expect(screen.getByRole('heading', { name: 'Apps and pages' })).toBeTruthy()
  })

  it('shows what was added, and remembers it was seen', async () => {
    show()
    open({ tab: 'new' })
    await box()
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(1)
    expect(localStorage.getItem('oc-whatsnew-seen')).toBeTruthy()
  })
})
