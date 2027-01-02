// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { useThemeColors } from './useThemeColors.js'

afterEach(() => { cleanup(); document.documentElement.classList.remove('dark') })

describe('useThemeColors', () => {
  it('returns the same object on every render, so effects that depend on it do not run again', () => {
    const { result, rerender } = renderHook(() => useThemeColors())
    const first = result.current
    rerender()
    expect(result.current).toBe(first)
  })

  it('switches colours when the theme changes', async () => {
    const { result } = renderHook(() => useThemeColors())
    expect(result.current.dark).toBe(false)
    act(() => document.documentElement.classList.add('dark'))
    await waitFor(() => expect(result.current.dark).toBe(true))
    expect(result.current.surface).not.toBe('#ffffff')
  })
})
