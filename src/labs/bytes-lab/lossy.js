// The rules behind the part on leaving things out: grids that work as machines, layers, the SVD, waves,
// a small JPEG, and tones that hide other tones. No React here.

export const times = (grid, values) => grid.map(row => row.reduce((sum, g, i) => sum + g * values[i], 0))
export const layerOf = (column, row) => column.map(c => row.map(r => c * r))
export const addUp = grids => grids[0].map((row, y) => row.map((_, x) => grids.reduce((sum, g) => sum + g[y][x], 0)))

/** The picture this part works on: a moon, a hill and a house. The Python in lossyTasks.js draws the same. */
export const SCENE = Array.from({ length: 64 }, (_, y) => Array.from({ length: 64 }, (_, x) => {
  if (x >= 40 && x < 54 && y >= 34 && y < 48) return x >= 44 && x < 49 && y >= 38 && y < 43 ? 245 : 70
  if (y > 46 + 5 * Math.sin(x / 9)) return 110 + (x * 5 + y * 3) % 17
  if ((x - 16) ** 2 + (y - 16) ** 2 < 64) return 235
  return 60 + y + Math.floor(x / 4)
}))
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)

/** The layers of a picture, strongest first: { strength, column, row }. One-sided Jacobi: turn pairs of
 *  columns until none leans towards another; then each column is a layer. */
export function layersOf(picture) {
  const n = picture[0].length
  const a = Array.from({ length: n }, (_, x) => picture.map(row => row[x]))        // columns
  const v = Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, k) => Number(k === x)))
  for (let sweep = 0; sweep < 30; sweep++) {
    let moved = 0
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const pp = dot(a[p], a[p]), qq = dot(a[q], a[q]), pq = dot(a[p], a[q])
      if (Math.abs(pq) <= 1e-10 * Math.sqrt(pp * qq) || Math.abs(pq) < 1e-12) continue
      moved++
      const t = (qq - pp) / (2 * pq), s = Math.sign(t || 1) / (Math.abs(t) + Math.sqrt(1 + t * t)), c = 1 / Math.sqrt(1 + s * s), z = c * s
      for (const m of [a, v]) for (let i = 0; i < m[p].length; i++) { const mp = m[p][i]; m[p][i] = c * mp - z * m[q][i]; m[q][i] = z * mp + c * m[q][i] }
    }
    if (!moved) break
  }
  return a.map((column, k) => { const strength = Math.sqrt(dot(column, column)); return { strength, column: column.map(x => strength > 1e-9 ? x / strength : 0), row: v[k] } }).sort((x, y) => y.strength - x.strength)
}
export const fromLayers = (layers, count) => layers[0].column.map((_, y) => layers[0].row.map((_, x) => layers.slice(0, count).reduce((s, l) => s + l.strength * l.column[y] * l.row[x], 0)))
export const asDots = picture => picture.map(row => row.map(v => Math.max(0, Math.min(255, Math.round(v)))))
export const meanError = (a, b) => a.reduce((s, row, y) => s + row.reduce((t, v, x) => t + Math.abs(v - b[y][x]), 0), 0) / (a.length * a[0].length)

// ── Waves ───────────────────────────────────────────────────────────────────
export const waveOf = (k, n = 8) => Array.from({ length: n }, (_, i) => Math.cos((i + 0.5) * k * Math.PI / n))
export const amountOf = (row, k) => dot(row, waveOf(k, row.length)) * (k ? 2 : 1) / row.length
export const amountsOf = row => row.map((_, k) => amountOf(row, k))
export const fromAmounts = amounts => amounts.map((_, i) => amounts.reduce((s, a, k) => s + a * Math.cos((i + 0.5) * k * Math.PI / amounts.length), 0))
const flip = g => g[0].map((_, x) => g.map(row => row[x]))
export const blockAmounts = block => flip(flip(block.map(amountsOf)).map(amountsOf))
export const blockFrom = amounts => flip(flip(amounts).map(fromAmounts)).map(fromAmounts)

/** How big the steps are for the wave k across and j down: coarser for the faster ones. */
export const stepFor = (j, k, strength) => 1 + strength * (1 + j + k)
export function squash(picture, strength) {
  const out = picture.map(row => [...row]), kept = []
  for (let by = 0; by < picture.length; by += 8) for (let bx = 0; bx < picture[0].length; bx += 8) {
    const amounts = blockAmounts(picture.slice(by, by + 8).map(row => row.slice(bx, bx + 8).map(v => v - 128)))
    const numbers = amounts.map((row, j) => row.map((a, k) => Math.round(a / stepFor(j, k, strength)) || 0))
    kept.push(numbers)
    blockFrom(numbers.map((row, j) => row.map((n, k) => n * stepFor(j, k, strength)))).forEach((row, y) => row.forEach((v, x) => { out[by + y][bx + x] = v + 128 }))
  }
  return { picture: asDots(out), numbers: kept }
}

// ── Tones that hide others: a simple rule, much rougher than the ear ─────────
export const hides = (loud, soft) => loud.loudness >= 10 * soft.loudness && Math.abs(loud.frequency - soft.frequency) <= 0.2 * loud.frequency
export const audible = tones => tones.filter(t => !tones.some(o => hides(o, t)))
