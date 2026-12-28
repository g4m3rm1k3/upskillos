// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { countIds, newId, useKeepModel, withSavedModel } from './savedModel.js'

const example = { features: [{ id: 1, entities: [{ id: 10 }], constraints: [{ id: 21 }] }, { id: 2 }], activeFeatureId: 2 }

describe('the saved CAD model', () => {
  beforeEach(() => localStorage.clear())

  it('opens the example part until something changes, then opens what was left', () => {
    const { rerender } = renderHook(({ features }) => useKeepModel(features), { initialProps: { features: example.features } })
    expect(withSavedModel(example)).toBe(example)
    act(() => rerender({ features: [{ id: 7 }] }))
    expect(withSavedModel(example)).toMatchObject({ features: [{ id: 7 }], activeFeatureId: 7 })
    act(() => rerender({ features: [] }))
    expect(withSavedModel(example)).toMatchObject({ features: [], activeFeatureId: null })
  })

  it('never gives out an id the model already uses', () => {
    countIds(example.features)
    expect(newId()).toBeGreaterThan(21)
    countIds([{ id: 500 }])
    expect(newId()).toBe(501)
  })
})
