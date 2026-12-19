// Curves given by an equation F(x, y) = 0, for ImplicitCurveExplorer.
const { cos, sin, atan2, PI } = Math

/** A point of the curve at each `u` from 0 to 1, and the partial derivatives of F. */
export const CURVES = [
  {
    name: 'Circle', equation: 'x² + y² = 25', halfHeight: 6.4,
    at: u => [5 * cos(2 * PI * u), 5 * sin(2 * PI * u)],
    fx: x => 2 * x, fy: (x, y) => 2 * y,
    marks: [{ label: '(3, 4)', u: atan2(4, 3) / (2 * PI) }, { label: '(0, 5)', u: 0.25 }, { label: '(5, 0)', u: 0 }],
  },
  {
    name: 'Ellipse', equation: 'x²/4 + y² = 1', halfHeight: 1.5,
    at: u => [2 * cos(2 * PI * u), sin(2 * PI * u)],
    fx: x => x / 2, fy: (x, y) => 2 * y,
    marks: [{ label: '(0, 1)', u: 0.25 }, { label: '(2, 0)', u: 0 }],
  },
  {
    name: 'Folium', equation: 'x³ + y³ = 6xy', halfHeight: 5,
    // With x = r cos θ and y = r sin θ the equation gives r. At θ = −45° and 135° the curve runs off to infinity.
    at: u => {
      const angle = -PI / 4 + 0.05 + u * (PI - 0.1)
      const r = 6 * cos(angle) * sin(angle) / (cos(angle) ** 3 + sin(angle) ** 3)
      return [r * cos(angle), r * sin(angle)]
    },
    fx: (x, y) => 3 * x * x - 6 * y, fy: (x, y) => 3 * y * y - 6 * x,
    marks: [{ label: '(3, 3)', u: 0.5 }, { label: '(0, 0)', u: (PI / 4 - 0.05) / (PI - 0.1) }],
  },
  {
    name: 'Lemniscate', equation: '(x² + y²)² = x² − y²', halfHeight: 0.8,
    at: u => {
      const t = 2 * PI * u, scale = 1 + sin(t) ** 2
      return [cos(t) / scale, sin(t) * cos(t) / scale]
    },
    fx: (x, y) => 4 * x * (x * x + y * y) - 2 * x, fy: (x, y) => 4 * y * (x * x + y * y) + 2 * y,
    marks: [{ label: '(1, 0)', u: 0 }, { label: '(0, 0)', u: 0.25 }],
  },
]

const isZero = value => Math.abs(value) < 1e-9

/**
 * The tangent at a point: its slope −Fx/Fy, and the direction it runs in.
 * Where Fy = 0 it is vertical; where Fx = 0 as well, the equation does not settle one tangent.
 */
export function tangentAt(curve, [x, y]) {
  const fx = curve.fx(x, y), fy = curve.fy(x, y)
  if (isZero(fx) && isZero(fy)) return { fx, fy, kind: 'none' }
  const length = Math.hypot(fx, fy)
  const direction = [fy / length, -fx / length]
  return isZero(fy) ? { fx, fy, kind: 'vertical', direction } : { fx, fy, kind: 'slope', slope: -fx / fy, direction }
}

/** The `u` whose point lies nearest to [x, y]. */
export function nearestU(curve, [x, y], samples = 2000) {
  let best = 0, bestDistance = Infinity
  for (let i = 0; i <= samples; i++) {
    const [px, py] = curve.at(i / samples)
    const distance = Math.hypot(px - x, py - y)
    if (distance < bestDistance) [best, bestDistance] = [i / samples, distance]
  }
  return best
}
