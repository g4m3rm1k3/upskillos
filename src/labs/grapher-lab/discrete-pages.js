// The logic behind the calculator's Logic and Networks pages (1.7 and 1.8): examples, a reader for
// typed edges, and the programs that run in the sandbox. As on the other workshop pages, every truth
// value, distance, tree and colour comes from the learner's own functions (parseLogic, evalLogic,
// logicKind, equivalent, counterexample; graphFrom, bfs, dijkstra, kruskal, colourGraph, …), built in
// Modules 38 and 45; this file only lays out and draws what they return.

// ── Logic ─────────────────────────────────────────────────────────────────────────────────

export const LOGIC_START = { formulas: 'p -> q\np', conclusion: 'q' }

export const LOGIC_EXAMPLES = [
  { label: 'Modus ponens', formulas: 'p -> q\np', conclusion: 'q', note: 'If p then q; p; so q. Valid: no row makes both premises true and q false.' },
  { label: 'Affirming the consequent', formulas: 'p -> q\nq', conclusion: 'p', note: 'If it rained, the grass is wet; the grass is wet; so it rained? Invalid: the row with p false and q true (a sprinkler) is a counterexample.' },
  { label: 'Chain', formulas: 'p -> q\nq -> r\np', conclusion: 'r', note: 'Three letters, eight rows. Still valid: implications chain.' },
  { label: 'De Morgan', formulas: 'not (p and q)\nnot p or not q', conclusion: '', note: 'Two formulas and no conclusion: the page tests whether they are equivalent. These agree in every row.' },
  { label: 'Converse', formulas: 'p -> q\nq -> p', conclusion: '', note: 'An implication and its converse are not equivalent: they differ in two rows. Change the second to not q -> not p (the contrapositive) and they agree.' },
]

const MAX_LETTERS = 6

/** One sandbox expression that builds the whole Logic page from the learner's functions. */
export function logicCall({ formulas, conclusion }) {
  const texts = String(formulas || '').split('\n').map(s => s.trim()).filter(Boolean)
  const goal = String(conclusion || '').trim()
  return `(() => {
  const texts = ${JSON.stringify(texts)}
  const goal = ${JSON.stringify(goal)}
  const all = goal ? [...texts, goal] : texts
  const errors = []
  const trees = all.map((text, i) => { try { return parseLogic(text) } catch (e) { errors.push({ at: i, message: e.message }); return null } })
  if (errors.length || !all.length) return { errors, count: texts.length }
  const names = [...new Set(trees.flatMap(t => logicNames(t)))].sort()
  if (names.length > ${MAX_LETTERS}) return { errors: [{ at: -1, message: 'Use at most ${MAX_LETTERS} letters: that is already ${2 ** MAX_LETTERS} rows.' }], count: texts.length }
  const rows = truthRows(names).map(row => ({ letters: names.map(n => row[n]), values: trees.map(t => evalLogic(t, row)) }))
  return {
    errors, names, rows, count: texts.length,
    kinds: all.map(text => logicKind(text)),
    valid: goal ? counterexample(texts, goal) === null : null,
    equivalent: !goal && texts.length === 2 ? equivalent(texts[0], texts[1]) : null,
  }
})()`
}

// ── Networks ──────────────────────────────────────────────────────────────────────────────

const CITY = 'A-B 4\nA-C 1\nC-B 2\nB-D 5\nC-D 8\nD-E 3\nB-E 9\nE-F 2\nD-F 6'
export const NETWORK_START = { text: CITY, start: 'A', mode: 'dijkstra' }

export const NETWORK_MODES = [
  ['dijkstra', 'Shortest distances'],
  ['bfs', 'Fewest hops'],
  ['kruskal', 'Cheapest network'],
  ['colour', 'Colouring'],
  ['degree', 'Degrees and Euler'],
]

export const NETWORK_EXAMPLES = [
  { label: 'City roads', setup: { text: CITY, start: 'A', mode: 'dijkstra' }, note: 'Road lengths on the edges. The blue roads are the shortest routes out of the start; the direct road A–B (4) loses to A–C–B (3).' },
  { label: 'Königsberg', setup: { text: 'N-I\nN-I\nS-I\nS-I\nN-E\nS-E\nI-E', start: 'N', mode: 'degree' }, note: 'Two banks (N, S) and two islands (I, E) joined by seven bridges. All four have odd degree, so no walk crosses every bridge exactly once.' },
  { label: 'Odd cycle', setup: { text: 'A-B\nB-C\nC-D\nD-E\nE-A', start: 'A', mode: 'colour' }, note: 'Five nodes in a ring need three colours; add a sixth node to the ring and two will do.' },
  { label: 'Islands', setup: { text: 'A-B 2\nB-C 1\nA-C 4\nD-E 3\nF', start: 'A', mode: 'kruskal' }, note: 'Three separate pieces: Kruskal returns a cheapest tree for each, a spanning forest, and the far nodes have no distance.' },
]

const PART = /^([A-Za-z0-9_]+)(?:\s*-\s*([A-Za-z0-9_]+)(?:\s+(-?\d+(?:\.\d+)?))?)?$/

/** Read edges typed one per line or separated by commas. Returns tidy text for graphFrom and any problems. */
export function readNetwork(text) {
  const parts = [], errors = [], nodes = new Set()
  let negative = false
  String(text || '').split('\n').forEach((line, i) => {
    for (const raw of line.split(',').map(s => s.trim()).filter(Boolean)) {
      const m = raw.match(PART)
      if (!m) { errors.push({ line: i + 1, message: `"${raw}" is not an edge: write A-B, or A-B 4 for a length of 4.` }); continue }
      if (m[2] !== undefined && m[1] === m[2]) { errors.push({ line: i + 1, message: `${raw}: an edge joins two different nodes.` }); continue }
      nodes.add(m[1])
      if (m[2] !== undefined) nodes.add(m[2])
      if (m[3] !== undefined && Number(m[3]) < 0) negative = true
      parts.push(m[2] === undefined ? m[1] : `${m[1]}-${m[2]}${m[3] === undefined ? '' : ' ' + Number(m[3])}`)
    }
  })
  if (nodes.size > 20) errors.push({ line: 0, message: 'Keep it to 20 nodes so the drawing stays readable.' })
  return { text: parts.join(', '), nodes: [...nodes], errors, negative }
}

/** What the Networks page reads back, all computed by the learner's graph functions. */
export function networkCall(text, start) {
  return `(() => {
  const g = graphFrom(${JSON.stringify(text)})
  const start = g.nodes.includes(${JSON.stringify(start)}) ? ${JSON.stringify(start)} : g.nodes[0]
  const finite = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Number.isFinite(v) ? v : null]))
  const tree = kruskal(g)
  const colour = colourGraph(g)
  return {
    nodes: g.nodes, edges: g.edges.length, start,
    degrees: degrees(g), pieces: components(g), euler: eulerKind(g),
    hops: bfs(g, start), dist: finite(dijkstra(g, start)),
    tree: tree.map(e => e.a + '-' + e.b + (g.edges.some(x => x.weight !== 1) ? ' ' + e.weight : '')), treeWeight: tree.reduce((s, e) => s + e.weight, 0),
    colour, colours: new Set(Object.values(colour)).size,
  }
})()`
}

/** The picture program: nodes on a circle, coloured and labelled by what the chosen mode found. */
export function networkPicture(text, start, mode) {
  return `const g = graphFrom(${JSON.stringify(text)})
const start = g.nodes.includes(${JSON.stringify(start)}) ? ${JSON.stringify(start)} : g.nodes[0]
const mode = ${JSON.stringify(mode)}
// Layout: start on a circle, then let edges pull like springs and nodes push apart (Fruchterman–Reingold).
const n = g.nodes.length
const pos = g.nodes.map((v, i) => [Math.cos(2 * Math.PI * i / Math.max(n, 1) - Math.PI / 2), Math.sin(2 * Math.PI * i / Math.max(n, 1) - Math.PI / 2)])
const index = Object.fromEntries(g.nodes.map((v, i) => [v, i]))
const links = [...new Set(g.edges.map(e => [index[e.a], index[e.b]].sort((a, b) => a - b).join(',')))].map(s => s.split(',').map(Number))
const spring = 1.6 / Math.sqrt(Math.max(n, 1))
for (let step = 0; step < 300; step++) {
  const heat = 0.12 * (1 - step / 300)
  const move = pos.map(p => [-p[0] * spring * 0.5, -p[1] * spring * 0.5])
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1], d = Math.hypot(dx, dy) || 0.01, f = spring * spring / d
    move[i][0] += dx / d * f; move[i][1] += dy / d * f; move[j][0] -= dx / d * f; move[j][1] -= dy / d * f
  }
  for (const [i, j] of links) {
    const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1], d = Math.hypot(dx, dy) || 0.01, f = d * d / spring
    move[i][0] -= dx / d * f; move[i][1] -= dy / d * f; move[j][0] += dx / d * f; move[j][1] += dy / d * f
  }
  pos.forEach((p, i) => { const m = Math.hypot(move[i][0], move[i][1]) || 1, s = Math.min(m, heat) / m; p[0] += move[i][0] * s; p[1] += move[i][1] * s })
}
const xs = pos.map(p => p[0]), ys = pos.map(p => p[1])
const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
// Fill the canvas (stretching one way by at most 2.5 times), then nudge apart any name pills that overlap.
const padX = 100, padY = 52
let sx = (view.width - 2 * padX) / Math.max(x1 - x0, 1e-9), sy = (view.height - 2 * padY) / Math.max(y1 - y0, 1e-9)
sx = Math.min(sx, 2.5 * sy); sy = Math.min(sy, 2.5 * sx)
ctx.font = 'bold 13px sans-serif'
const width = g.nodes.map(v => Math.max(34, ctx.measureText(String(v)).width + 18))
const px = pos.map(p => [view.width / 2 + (p[0] - (x0 + x1) / 2) * sx, view.height / 2 + (p[1] - (y0 + y1) / 2) * sy])
for (let round = 0; round < 60; round++) {
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = px[j][0] - px[i][0], dy = px[j][1] - px[i][1]
    const ox = (width[i] + width[j]) / 2 + 10 - Math.abs(dx), oy = 44 - Math.abs(dy)
    if (ox <= 0 || oy <= 0) continue
    if (oy < ox) { const s = (dy < 0 ? -1 : 1) * oy / 2; px[i][1] -= s; px[j][1] += s } else { const s = (dx < 0 ? -1 : 1) * ox / 2; px[i][0] -= s; px[j][0] += s }
  }
  px.forEach((p, i) => { p[0] = Math.min(view.width - width[i] / 2 - 6, Math.max(width[i] / 2 + 6, p[0])); p[1] = Math.min(view.height - 24, Math.max(24, p[1])) })
}
const at = {}
g.nodes.forEach((v, i) => { at[v] = px[i] })
const cx = px.reduce((s, p) => s + p[0], 0) / Math.max(n, 1), cy = px.reduce((s, p) => s + p[1], 0) / Math.max(n, 1)
const plain = colors.grid, strong = colors.curves[0]
let edgeColour = () => plain, fill = () => colors.ink, note = () => ''
if (mode === 'dijkstra' && start !== undefined) {
  const d = dijkstra(g, start)
  const used = new Set(g.nodes.filter(v => v !== start && Number.isFinite(d[v])).map(v => {
    const e = g.edges.find(e => (e.b === v && Math.abs(d[e.a] + e.weight - d[v]) < 1e-9) || (e.a === v && Math.abs(d[e.b] + e.weight - d[v]) < 1e-9))
    return e
  }))
  edgeColour = e => (used.has(e) ? strong : plain)
  fill = v => (v === start ? colors.curves[1] : Number.isFinite(d[v]) ? colors.ink : plain)
  note = v => (Number.isFinite(d[v]) ? String(Number(d[v].toPrecision(6))) : '∞')
}
if (mode === 'bfs' && start !== undefined) {
  const h = bfs(g, start)
  fill = v => (v in h ? colors.curves[h[v] % colors.curves.length] : plain)
  note = v => (v in h ? h[v] + (h[v] === 1 ? ' hop' : ' hops') : 'unreachable')
  edgeColour = e => (e.a in h && e.b in h && Math.abs(h[e.a] - h[e.b]) === 1 ? strong : plain)
}
if (mode === 'kruskal') {
  const tree = new Set(kruskal(g))
  edgeColour = e => (tree.has(e) ? colors.curves[2] : plain)
}
if (mode === 'colour') {
  const c = colourGraph(g)
  fill = v => colors.curves[c[v] % colors.curves.length]
  note = v => 'colour ' + c[v]
}
if (mode === 'degree') {
  const d = degrees(g)
  fill = v => (d[v] % 2 ? colors.curves[1] : colors.curves[2])
  note = v => 'degree ' + d[v]
}
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, view.width, view.height)
ctx.textAlign = 'center'
ctx.textBaseline = 'middle'
const pairs = {}, total = {}
const keyOf = e => [e.a, e.b].sort().join('|')
g.edges.forEach(e => { total[keyOf(e)] = (total[keyOf(e)] || 0) + 1 })
g.edges.forEach(e => {
  const key = keyOf(e)
  const k = pairs[key] = (pairs[key] || 0) + 1
  const [x1, y1] = at[e.a], [x2, y2] = at[e.b]
  const bend = (k - (total[key] + 1) / 2) * 36
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const mx = (x1 + x2) / 2 - (y2 - y1) / len * bend, my = (y1 + y2) / 2 + (x2 - x1) / len * bend
  ctx.strokeStyle = edgeColour(e)
  ctx.lineWidth = edgeColour(e) === plain ? 2 : 5
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke()
  if (e.weight !== 1) {
    const lx = (x1 + 2 * mx + x2) / 4, ly = (y1 + 2 * my + y2) / 4
    ctx.fillStyle = colors.bg
    ctx.fillRect(lx - 12, ly - 9, 24, 18)
    ctx.fillStyle = colors.text
    ctx.font = '13px sans-serif'
    ctx.fillText(String(e.weight), lx, ly)
  }
})
// Nodes are pills wide enough for their names; a note goes on the side facing away from the middle.
g.nodes.forEach(v => {
  const [x, y] = at[v]
  ctx.font = 'bold 13px sans-serif'
  const w = Math.max(34, ctx.measureText(String(v)).width + 18), h = 34, rr = h / 2
  ctx.fillStyle = fill(v)
  ctx.beginPath(); ctx.arc(x - w / 2 + rr, y, rr, Math.PI / 2, 3 * Math.PI / 2); ctx.arc(x + w / 2 - rr, y, rr, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill()
  ctx.fillStyle = colors.bg
  ctx.textAlign = 'center'
  ctx.fillText(String(v), x, y + 1)
  const words = note(v)
  if (words) {
    const dx = x - cx, dy = y - cy
    ctx.fillStyle = colors.text
    ctx.font = '12px sans-serif'
    if (Math.abs(dx) > Math.abs(dy) * 0.8) { ctx.textAlign = dx < 0 ? 'right' : 'left'; ctx.fillText(words, x + (dx < 0 ? -1 : 1) * (w / 2 + 8), y) }
    else { ctx.textAlign = 'center'; ctx.fillText(words, x, y + (dy < 0 ? -1 : 1) * 29) }
  }
})`
}
