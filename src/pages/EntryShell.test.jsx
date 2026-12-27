// @vitest-environment happy-dom
// A lab's link opens its window over the page the link was on, or over the listing when there is no such page.
import { cleanup, render, waitFor } from '@testing-library/react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const openWindow = vi.fn()
vi.mock('../components/desktop/DesktopProvider.jsx', () => ({ useDesktop: () => ({ openWindow }) }))
const { default: EntryShell } = await import('./EntryShell.jsx')

const loader = async () => ({ label: 'HTML Lab', component: () => null })
const show = () => render(
  <HashRouter>
    <Routes>
      <Route path="/html-lab" element={<Navigate to="/lab/html-lab" replace />} />
      <Route path="/lab/:labKey" element={<EntryShell paramKey="labKey" loader={loader} backTo="/labs" />} />
      <Route path="*" element={<p>a page</p>} />
    </Routes>
  </HashRouter>,
)

beforeEach(() => openWindow.mockClear())
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it.each(['#/lab/html-lab', '#/html-lab'])('stays on the site when %s is the first page', async hash => {
  window.history.replaceState(null, '', hash)
  const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
  show()
  await waitFor(() => expect(openWindow).toHaveBeenCalledOnce())
  expect(go).not.toHaveBeenCalled()
  expect(window.location.hash).toBe('#/labs')
})

it('goes back to the page the link was on', async () => {
  window.history.replaceState({ usr: null, key: 'k', idx: 1 }, '', '#/html-lab')
  const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
  show()
  await waitFor(() => expect(openWindow).toHaveBeenCalledOnce())
  expect(go).toHaveBeenCalledWith(-1)
})
