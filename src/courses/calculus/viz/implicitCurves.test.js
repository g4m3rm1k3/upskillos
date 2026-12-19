import { describe, expect, it } from 'vitest'
import { CURVES, nearestU, tangentAt } from './implicitCurves.js'

const F = {
  Circle: (x, y) => x * x + y * y - 25,
  Ellipse: (x, y) => x * x / 4 + y * y - 1,
  Folium: (x, y) => x ** 3 + y ** 3 - 6 * x * y,
  Lemniscate: (x, y) => (x * x + y * y) ** 2 - x * x + y * y,
}
const curve = name => CURVES.find(c => c.name === name)

describe.each(CURVES)('$name', c => {
  const inside = [0.03, 0.11, 0.3, 0.42, 0.6, 0.77, 0.9]

  it('draws points that satisfy its equation', () => {
    for (const u of inside) {
      const [x, y] = c.at(u)
      expect(Math.abs(F[c.name](x, y)) / (1 + Math.abs(x) ** 3)).toBeLessThan(1e-9)
    }
  })

  it('has a tangent that points along the curve', () => {
    for (const u of inside) {
      const [a, b] = [c.at(u - 1e-5), c.at(u + 1e-5)]
      const run = b[0] - a[0], rise = b[1] - a[1]
      const { direction } = tangentAt(c, c.at(u))
      expect(Math.abs(run * direction[1] - rise * direction[0]) / Math.hypot(run, rise)).toBeLessThan(1e-4)
    }
  })

  it('puts its marks where their labels say', () => {
    for (const { label, u } of c.marks) {
      const [x, y] = label.match(/-?\d+/g).map(Number), point = c.at(u)
      expect(Math.hypot(point[0] - x, point[1] - y)).toBeLessThan(1e-9)
    }
  })
})

it('gives the slopes the lesson works out', () => {
  expect(tangentAt(curve('Circle'), [3, 4]).slope).toBeCloseTo(-0.75)
  expect(tangentAt(curve('Circle'), [0, 5]).slope).toBeCloseTo(0)
  expect(tangentAt(curve('Circle'), [5, 0]).kind).toBe('vertical')
  expect(tangentAt(curve('Folium'), [3, 3]).slope).toBeCloseTo(-1)
  expect(tangentAt(curve('Folium'), [0, 0]).kind).toBe('none')
})

it('finds the point nearest to the pointer', () => {
  const [x, y] = curve('Circle').at(nearestU(curve('Circle'), [6, 8]))
  expect(x).toBeCloseTo(3, 1)
  expect(y).toBeCloseTo(4, 1)
})
