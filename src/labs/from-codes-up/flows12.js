// Flow charts for stage 10 (geometry and physics), in the form described in flows.js.
import { loopChart } from './flows7.js'

const r6 = x => Math.round(x * 1e6) / 1e6
const dotOf = (a, b) => a[0] * b[0] + a[1] * b[1]
const crossOf = (a, b) => a[0] * b[1] - a[1] * b[0]
const fmt = v => `[${v.map(r6).join(', ')}]`

/** A straight chart: boxes down the middle; a diamond may send "yes" to a box on the right. */
function chain(title, items) {
  const blocks = {}, edges = {}
  let y = 10, prev = null
  items.forEach((it, i) => {
    if (it.diamond) {
      blocks[it.id] = { kind: 'check', diamond: [220, y + 26, 120, 26], text: it.text }
      blocks[it.exit.id] = { kind: it.exit.kind ?? 'refuse', box: [356, y + 8, 120, 36], text: it.exit.text }
      edges[`x${i}`] = { points: [[340, y + 26], [356, y + 26]], label: 'yes', at: [338, y + 16] }
      if (prev) edges[`e${i}`] = { points: [[220, prev], [220, y]], ...(it.after ? { label: it.after, at: [228, prev + 14] } : {}) }
      prev = y + 52
      y += 80
    } else {
      blocks[it.id] = { kind: it.kind ?? 'data', box: [90, y, 260, 40], text: it.text }
      if (prev) edges[`e${i}`] = { points: [[220, prev], [220, y]], ...(it.after ? { label: it.after, at: [228, prev + 14] } : {}) }
      prev = y + 40
      y += 64
    }
  })
  return { title, width: 480, height: y, blocks, edges }
}

const dot = {
  ...chain('dot(a, b)', [
    { id: 'x', text: 'x parts: a[0] × b[0]' },
    { id: 'y', text: 'y parts: a[1] × b[1]' },
    { id: 'sum', kind: 'done', text: 'return their sum' },
  ]),
  examples: [{ label: '[3, 4] · [4, −3]', input: [[3, 4], [4, -3]] }, { label: '[3, 4] · [3, 4]', input: [[3, 4], [3, 4]] }, { label: '[2, 1] · [−1, −3]', input: [[2, 1], [-1, -3]] }],
  trace([a, b]) {
    const x = a[0] * b[0], y = a[1] * b[1], s = x + y
    return [
      { at: 'x', via: null, vars: { x }, say: `${a[0]} × ${b[0]} = ${x}.` },
      { at: 'y', via: 'e1', vars: { x, y }, say: `${a[1]} × ${b[1]} = ${y}.` },
      { at: 'sum', via: 'e2', vars: { dot: s, angle: `${r6((Math.acos(s / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI)}°` }, say: s === 0 ? 'Zero: at right angles.' : s > 0 ? 'Positive: they point roughly the same way.' : 'Negative: they point apart.' },
    ]
  },
}

const compose = {
  ...loopChart('compose(m1, m2)', 'result: an empty 2 × 2', 'another entry\n[i][j]?', [
    { id: 'row', text: 'row i of m1,\ncolumn j of m2' },
    { id: 'put', text: 'result[i][j] =\ntheir dot product' },
  ], 'return result'),
  examples: [{ label: 'stretch(2,1) after turn 90°', input: [[[2, 0], [0, 1]], [[0, -1], [1, 0]]] }, { label: 'turn 90° after stretch(2,1)', input: [[[0, -1], [1, 0]], [[2, 0], [0, 1]]] }],
  trace([m1, m2]) {
    const res = [[0, 0], [0, 0]]
    const frames = [{ at: 'init', via: null, vars: { m1: JSON.stringify(m1), m2: JSON.stringify(m2) }, say: 'm2 acts first, then m1.' }]
    let via = 'a'
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const row = m1[i], col = [m2[0][j], m2[1][j]]
      frames.push({ at: 'cond', via, vars: { i, j }, say: `Entry [${i}][${j}].` })
      frames.push({ at: 'row', via: 'y', vars: { row: fmt(row), column: fmt(col) }, say: `Row ${i} of m1 is ${fmt(row)}; column ${j} of m2 is ${fmt(col)}.` })
      res[i][j] = dotOf(row, col)
      frames.push({ at: 'put', via: 'e0', vars: { result: JSON.stringify(res) }, say: `${row[0]} × ${col[0]} + ${row[1]} × ${col[1]} = ${res[i][j]}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'All four entries.' })
    frames.push({ at: 'done', via: 'n', vars: { result: JSON.stringify(res), '[1, 0] goes to': fmt([res[0][0], res[1][0]]) }, say: `[1, 0] lands on the first column: ${fmt([res[0][0], res[1][0]])}.` })
    return frames
  },
}

const hitSegment = {
  ...chain('hitSegment(origin, dir, a, b)', [
    { id: 'ew', text: 'e = b − a,  w = a − origin' },
    { id: 'den', text: 'den = cross(dir, e)' },
    { id: 'par', text: 'den = 0?', diamond: true, exit: { id: 'nullP', text: 'null:\nparallel' } },
    { id: 'tu', text: 't = cross(w, e) / den\nu = cross(w, dir) / den', after: 'no' },
    { id: 'miss', text: 't < 0 or u outside\n0 to 1?', diamond: true, exit: { id: 'nullM', text: 'null:\na miss' } },
    { id: 'hit', kind: 'done', text: 'return t', after: 'no' },
  ]),
  examples: [{ label: 'ray right at x = 3', input: [[0, 1], [1, 0], [3, 0], [3, 4]] }, { label: 'ray left (behind)', input: [[0, 1], [-1, 0], [3, 0], [3, 4]] }, { label: 'parallel', input: [[0, 0], [1, 1], [0, 1], [2, 3]] }],
  trace([o, d, a, b]) {
    const e = [b[0] - a[0], b[1] - a[1]], w = [a[0] - o[0], a[1] - o[1]], den = crossOf(d, e)
    const frames = [{ at: 'ew', via: null, vars: { e: fmt(e), w: fmt(w) }, say: 'e runs along the segment; w goes from the ray\'s start to the segment\'s start.' }]
    frames.push({ at: 'den', via: 'e1', vars: { den }, say: `cross(${fmt(d)}, ${fmt(e)}) = ${den}.` })
    frames.push({ at: 'par', via: 'e2', vars: {}, say: den === 0 ? 'Zero: the ray and the segment are parallel.' : 'Not parallel.' })
    if (den === 0) { frames.push({ at: 'nullP', via: 'x2', vars: { result: 'null' }, say: 'No single meeting point.' }); return frames }
    const t = crossOf(w, e) / den, u = crossOf(w, d) / den
    frames.push({ at: 'tu', via: 'e3', vars: { t: r6(t), u: r6(u) }, say: `t = ${r6(t)} steps along the ray; u = ${r6(u)} of the way along the segment.` })
    const miss = t < 0 || u < 0 || u > 1
    frames.push({ at: 'miss', via: 'e4', vars: {}, say: t < 0 ? 't is negative: behind the start.' : u < 0 || u > 1 ? 'u is outside 0 to 1: past an end of the segment.' : 'Both in range.' })
    if (miss) { frames.push({ at: 'nullM', via: 'x4', vars: { result: 'null' }, say: 'The lines cross, but not on both pieces.' }); return frames }
    frames.push({ at: 'hit', via: 'e5', vars: { t: r6(t), point: fmt([o[0] + t * d[0], o[1] + t * d[1]]) }, say: `A hit at ${fmt([o[0] + t * d[0], o[1] + t * d[1]])}.` })
    return frames
  },
}

const euler = {
  ...loopChart('simulate with eulerStep', 'p, v at the start', 'another step?', [
    { id: 'pos', text: 'p = p + v × dt\n(v from the step\'s start)' },
    { id: 'vel', text: 'v = v + a × dt' },
  ], 'compare with\nthe exact p'),
  examples: [{ label: 'thrown up, dt 0.25', input: 0.25 }, { label: 'dt 0.1', input: 0.1 }],
  trace(dt) {
    let p = [0, 0], v = [10, 10], t = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { p: fmt(p), v: fmt(v), dt }, say: 'Thrown at [10, 10] with gravity [0, −10].' }]
    for (let k = 0; k < Math.round(1 / dt); k++) {
      frames.push({ at: 'cond', via, vars: { t: r6(t) }, say: `t = ${r6(t)} s.` })
      p = [p[0] + v[0] * dt, p[1] + v[1] * dt]
      frames.push({ at: 'pos', via: 'y', vars: { p: fmt(p) }, say: `Moved by v × dt with the old v, ${fmt(v)}.` })
      v = [v[0], v[1] - 10 * dt]; t += dt
      const exact = 10 * t - 5 * t * t
      frames.push({ at: 'vel', via: 'e0', vars: { v: fmt(v), 'exact y': r6(exact), error: r6(p[1] - exact) }, say: `The true height now is ${r6(exact)}: Euler is ${r6(p[1] - exact)} too high.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { y: r6(p[1]), exact: 5, error: r6(p[1] - 5) }, say: `After 1 s the error is ${r6(p[1] - 5)}. Halve dt and it halves.` })
    return frames
  },
}

const collide = {
  ...chain('collide(a, b)', [
    { id: 'n', text: 'n = unit arrow from a to b' },
    { id: 'parts', text: 'va = a.v · n,  vb = b.v · n' },
    { id: 'apart', text: 'va − vb ≤ 0?\n(not approaching)', diamond: true, exit: { id: 'same', text: 'return them\nunchanged', kind: 'done' } },
    { id: 'swap', text: 'a.v += (vb − va) n\nb.v += (va − vb) n', after: 'no' },
    { id: 'out', kind: 'done', text: 'return [a, b]' },
  ]),
  examples: [{ label: 'head on', input: [[0, 0], [1, 0], [1, 0], [0, 0]] }, { label: 'at 45°', input: [[0, 0], [1, 0], [1, 1], [0, 0]] }, { label: 'moving apart', input: [[0, 0], [-1, 0], [1, 0], [1, 0]] }],
  trace([ap, av, bp, bv]) {
    const d = [bp[0] - ap[0], bp[1] - ap[1]], L = Math.hypot(...d), n = [d[0] / L, d[1] / L]
    const va = dotOf(av, n), vb = dotOf(bv, n)
    const frames = [{ at: 'n', via: null, vars: { n: fmt(n) }, say: `From a to b is ${fmt(d)}; divided by its length ${r6(L)}.` }]
    frames.push({ at: 'parts', via: 'e1', vars: { va: r6(va), vb: r6(vb) }, say: `Along the normal: a moves ${r6(va)}, b moves ${r6(vb)}.` })
    frames.push({ at: 'apart', via: 'e2', vars: { 'va − vb': r6(va - vb) }, say: va - vb <= 0 ? 'They are not closing in.' : 'They are closing in.' })
    if (va - vb <= 0) { frames.push({ at: 'same', via: 'x2', vars: {}, say: 'No push.' }); return frames }
    const na = [r6(av[0] + (vb - va) * n[0]), r6(av[1] + (vb - va) * n[1])], nb = [r6(bv[0] + (va - vb) * n[0]), r6(bv[1] + (va - vb) * n[1])]
    frames.push({ at: 'swap', via: 'e3', vars: { 'a.v': fmt(na), 'b.v': fmt(nb) }, say: 'The normal parts swap; the sideways parts stay.' })
    frames.push({ at: 'out', via: 'e4', vars: { 'momentum before': fmt([av[0] + bv[0], av[1] + bv[1]]), after: fmt([na[0] + nb[0], na[1] + nb[1]]) }, say: 'Momentum is the same before and after.' })
    return frames
  },
}

const symplectic = {
  ...loopChart('symplecticStep, repeated', 'p, v at the start', 'another step?', [
    { id: 'vel', text: 'v = v + a × dt\n(first)' },
    { id: 'pos', text: 'p = p + v × dt\n(with the NEW v)' },
  ], 'compare the\nenergies'),
  examples: [{ label: 'dropped from 5 m, dt 0.1', input: 0.1 }, { label: 'dt 0.25', input: 0.25 }],
  trace(dt) {
    let s = { p: [0, 5], v: [0, 0] }, e = { p: [0, 5], v: [0, 0] }, via = 'a'
    const en = q => r6(q.v[1] ** 2 / 2 + 10 * q.p[1])
    const frames = [{ at: 'init', via: null, vars: { energy: en(s) }, say: 'Dropped from 5 m: energy 50 per kilogram.' }]
    for (let k = 0; k < 6; k++) {
      frames.push({ at: 'cond', via, vars: { step: k + 1 }, say: `Step ${k + 1}.` })
      const v = [0, s.v[1] - 10 * dt]
      frames.push({ at: 'vel', via: 'y', vars: { v: r6(v[1]) }, say: 'The speed changes first.' })
      s = { v, p: [0, s.p[1] + v[1] * dt] }
      if (s.p[1] < 0 && s.v[1] < 0) s = { p: [0, -s.p[1]], v: [0, -s.v[1]] }
      e = { p: [0, e.p[1] + e.v[1] * dt], v: [0, e.v[1] - 10 * dt] }
      if (e.p[1] < 0 && e.v[1] < 0) e = { p: [0, -e.p[1]], v: [0, -e.v[1]] }
      frames.push({ at: 'pos', via: 'e0', vars: { height: r6(s.p[1]), 'energy (this step)': en(s), 'energy (Euler)': en(e) }, say: `This step: ${en(s)}. Euler, same dt: ${en(e)}.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: {}, say: 'The velocity-first energy wobbles around 50; Euler\'s keeps climbing. The drift function measures it over ten seconds.' })
    return frames
  },
}

export const FLOWS12 = { dot, compose, hitSegment, euler, collide, symplectic }
