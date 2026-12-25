import { describe, it, expect } from 'vitest'
import { SERIES } from './series'
import { SERIES_GROUPS } from './seriesGroups'

describe('course groups', () => {
  it('puts every course in exactly one group, and names no course that does not exist', () => {
    const grouped = SERIES_GROUPS.flatMap(g => g.series)
    const ids = SERIES.map(s => s.id)
    expect(grouped.filter(id => !ids.includes(id))).toEqual([])
    expect(ids.filter(id => !grouped.includes(id))).toEqual([])
    expect(new Set(grouped).size).toBe(grouped.length)
  })
})
