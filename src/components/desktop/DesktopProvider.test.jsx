// @vitest-environment happy-dom
// Open windows survive a reload of the tab: the provider saves them and reopens them on mount.
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'

const entries = vi.hoisted(() => ({
  'project-studio': { label: 'Project Studio', emoji: '🛠', component: () => <p>studio body</p> },
}))
vi.mock('../../labs/labLoader.js', () => ({ getLabEntry: async (key) => entries[key] ?? null }))
vi.mock('../../games/gameLoader.js', () => ({ getGameEntry: async (key) => (key === 'snake' ? { label: 'Snake', component: () => <p>snake body</p> } : null) }))
vi.mock('../../context/ThemeContext.jsx', () => ({ useGlobalTheme: () => ({ pageEffect: 'none', taskbarStyle: 'win11' }) }))
vi.mock('./FloatingWindow.jsx', () => ({ default: ({ win }) => <section data-win={win.id} data-state={win.state}><win.Component /></section> }))
vi.mock('./Taskbar.jsx', () => ({ default: () => null }))

import DesktopProvider, { useDesktop } from './DesktopProvider.jsx'

const KEY = 'oc-open-windows-v1'
let desktop
function Grab() { desktop = useDesktop(); return null }
const mount = () => render(<DesktopProvider><Grab /></DesktopProvider>)

describe('open windows across a reload', () => {
  beforeEach(() => sessionStorage.clear())
  afterEach(cleanup)

  it('reopens the saved lab and game windows, keeping a maximized one maximized, and skips unknown ids', async () => {
    sessionStorage.setItem(KEY, JSON.stringify([{ id: 'snake', state: 'normal' }, { id: 'gone-tool', state: 'normal' }, { id: 'project-studio', state: 'maximized' }]))
    const { container } = mount()
    await waitFor(() => expect(container.querySelector('[data-win="project-studio"]')).not.toBeNull())
    expect(container.querySelector('[data-win="snake"]')).not.toBeNull()
    expect(container.querySelector('[data-win="gone-tool"]')).toBeNull()
    expect(container.querySelector('[data-win="project-studio"]').getAttribute('data-state')).toBe('maximized')
  })

  it('saves what is open, and a closed window is not reopened', async () => {
    mount()
    await waitFor(() => expect(desktop).toBeTruthy())
    await act(async () => { await new Promise((r) => setTimeout(r, 0)) }) // let the (empty) restore finish
    await act(async () => desktop.openWindow({ id: 'project-studio', label: 'Project Studio', Component: entries['project-studio'].component }))
    expect(JSON.parse(sessionStorage.getItem(KEY))).toEqual([{ id: 'project-studio', state: 'normal' }])
    await act(async () => desktop.closeWindow('project-studio'))
    expect(JSON.parse(sessionStorage.getItem(KEY))).toEqual([])
  })
})

describe('a lab that needs the Windows app', () => {
  // The popup is asked for a moment after opening: let one from an earlier test pass first.
  beforeEach(async () => { sessionStorage.clear(); await new Promise(r => setTimeout(r, 150)) })
  afterEach(() => { cleanup(); delete window.openCalcDesktop })
  const asks = async (act_) => {
    const seen = vi.fn(); window.addEventListener('oc-need-desktop-app', seen)
    try { await act_(); await new Promise(r => setTimeout(r, 150)) } finally { window.removeEventListener('oc-need-desktop-app', seen) }
    return seen.mock.calls.length
  }
  const open = async () => act(async () => desktop.openWindow({ id: 'project-studio', ...entries['project-studio'], Component: entries['project-studio'].component }))

  it('offers the app when it is opened in a browser, not when a reload puts it back', async () => {
    mount()
    await act(async () => {})
    expect(await asks(open)).toBe(1)
    expect(await asks(open)).toBe(0)
    cleanup()
    expect(await asks(async () => { mount(); await waitFor(() => expect(desktop.windows).toHaveLength(1)) })).toBe(0)
  })
  it('says nothing inside the app itself', async () => {
    window.openCalcDesktop = {}
    mount()
    await act(async () => {})
    expect(await asks(open)).toBe(0)
  })
})
