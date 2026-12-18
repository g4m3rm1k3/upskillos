// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { rgbToHex, useAppColors } from './useAppColors.js'

const setTheme = css => {
  const style = document.getElementById('theme') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'theme' }))
  style.textContent = css
}

afterEach(() => { cleanup(); document.head.innerHTML = '' })

describe('useAppColors', () => {
  it('turns the browser\'s rgb() into hex and leaves other text alone', () => {
    expect(rgbToHex('rgb(15, 23, 42)')).toBe('#0f172a')
    expect(rgbToHex('rgba(255, 0, 8, 0.5)')).toBe('#ff0008')
    expect(rgbToHex('')).toBe('')
  })

  it('gives new colours when the theme changes', async () => {
    setTheme(':root { --app-panel: #102030; }')
    const { result } = renderHook(() => useAppColors())
    expect(result.current.panel).toBe('#102030')
    act(() => setTheme(':root { --app-panel: #fefefe; }'))
    await waitFor(() => expect(result.current.panel).toBe('#fefefe'))
  })

  it('leaves nothing behind on the page', () => {
    renderHook(() => useAppColors())
    expect(document.querySelectorAll('body > span')).toHaveLength(0)
  })
})
