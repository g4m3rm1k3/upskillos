// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getLabEntry } from '../../labs/labLoader.js'
import { useOpenLab } from './useOpenLab.js'

const navigate = vi.fn()
const openWindow = vi.fn()
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate, useInRouterContext: () => true }))
vi.mock('./DesktopProvider.jsx', () => ({ useDesktop: () => ({ openWindow }) }))
vi.mock('../../labs/labLoader.js', () => ({ getLabEntry: vi.fn() }))

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

const open = (...args) => renderHook(() => useOpenLab()).result.current(...args)

it('opens a lab in its window', async () => {
  getLabEntry.mockResolvedValue({ label: 'A lab', component: () => null })
  await open('a-lab')
  expect(openWindow).toHaveBeenCalledWith(expect.objectContaining({ id: 'a-lab', label: 'A lab' }))
  expect(navigate).not.toHaveBeenCalled()
})

it('goes to the page of a lab that has no window', async () => {
  getLabEntry.mockResolvedValue(null)
  await open('lesson-builder')
  expect(navigate).toHaveBeenCalledWith('/lesson-builder')
})

it('says so when there is no such lab', async () => {
  getLabEntry.mockResolvedValue(null)
  await expect(open('nope')).rejects.toThrow('There is no lab "nope"')
})
