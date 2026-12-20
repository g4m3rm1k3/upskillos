import { describe, expect, it } from 'vitest'
import { pngScale } from './exportPng.js'

describe('PNG scale', () => {
  it('draws small diagrams at 6x and big ones up to about 8000 px, never below 2x', () => {
    expect(pngScale(400, 200)).toBe(6)
    expect(Math.round(2400 * pngScale(2400, 1600))).toBe(8000)
    expect(pngScale(9000, 9000)).toBe(2)
    // Under 64 million pixels in all.
    const s = pngScale(3000, 3000)
    expect(3000 * s * 3000 * s).toBeLessThanOrEqual(64e6 + 1)
  })
})
