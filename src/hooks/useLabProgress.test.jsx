// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { draftKey, SOLVED_KEY, useLabDraft, useLabSolved } from './useLabProgress.js'
import { SYNC_KEYS } from '../context/cloudSync.js'

afterEach(() => { cleanup(); localStorage.clear() })

describe('useLabSolved', () => {
  it('keeps a solved exercise after the lab closes and opens again', () => {
    const first = renderHook(() => useLabSolved('arrays'))
    act(() => first.result.current.markSolved('memory'))
    first.unmount()
    const again = renderHook(() => useLabSolved('arrays'))
    expect(again.result.current.isSolved('memory')).toBe(true)
    expect(again.result.current.isSolved('insert')).toBe(false)
    expect(again.result.current.count).toBe(1)
  })

  it('keeps each lab separate and does not overwrite the time of a second solve', () => {
    const a = renderHook(() => useLabSolved('arrays'))
    const b = renderHook(() => useLabSolved('lists'))
    act(() => a.result.current.markSolved('memory'))
    const at = JSON.parse(localStorage.getItem(SOLVED_KEY)).arrays.memory
    act(() => b.result.current.markSolved('scan'))
    act(() => a.result.current.markSolved('memory'))
    const saved = JSON.parse(localStorage.getItem(SOLVED_KEY))
    expect(saved.arrays.memory).toBe(at)
    expect(Object.keys(saved)).toEqual(['arrays', 'lists'])
  })

  it('is backed up to the account', () => {
    expect(SYNC_KEYS).toContain(SOLVED_KEY)
  })
})

describe('useLabDraft', () => {
  it('starts from the starter code, keeps typing per exercise, and resets to the starter', () => {
    const one = renderHook(() => useLabDraft('arrays', 'memory:js', 'start'))
    expect(one.result.current[0]).toBe('start')
    act(() => one.result.current[1]('typed'))
    expect(one.result.current[0]).toBe('typed')
    const other = renderHook(() => useLabDraft('arrays', 'insert:js', 'other start'))
    expect(other.result.current[0]).toBe('other start')
    one.unmount()
    const back = renderHook(() => useLabDraft('arrays', 'memory:js', 'start'))
    expect(back.result.current[0]).toBe('typed')
    act(() => back.result.current[2]())
    expect(back.result.current[0]).toBe('start')
  })

  it('stays on this device: drafts are not in the synced keys or the signed-out wipe', () => {
    expect(SYNC_KEYS).not.toContain(draftKey('arrays'))
    expect(draftKey('arrays').startsWith('oc-')).toBe(false)
  })
})
