import { expect, it } from 'vitest'
import { cncPalette, mix } from './useCncTheme.js'

it('mixes two hex colours', () => {
  expect(mix('#ff0000', '#ffffff', 0.5)).toBe('#ff8080')
  expect(mix('#123456', '#ffffff', 1)).toBe('#123456')
})

it('gives every name a hex value, because canvases and 3D scenes cannot read CSS names', () => {
  const app = new Proxy({}, { get: () => '#336699' })
  for (const [name, value] of Object.entries(cncPalette(app))) expect(value, name).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/)
})
