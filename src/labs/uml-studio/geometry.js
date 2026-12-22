// Sizes of the boxes and where relationship lines meet them.
import { blank, enumText, memberText } from './model.js'

export const FONT = 12.5
export const LINE = 18
const textW = (s, px = FONT) => Math.ceil(String(s ?? '').length * px * 0.58)

const STEREO_WORD = { abstract: 'abstract', interface: 'interface', enumeration: 'enumeration', store: 'data store', external: 'external', component: 'component' }
export const stereoWord = n => STEREO_WORD[n.stereo] || ''

// A class: name compartment, then attributes, then operations (an enumeration: its values).
export function classBox(n) {
  const enumish = n.stereo === 'enumeration'
  const attrs = (n.attrs || []).map(a => (enumish ? enumText(a) : memberText(a, 'attrs')))
  const ops = enumish ? [] : (n.ops || []).map(o => memberText(o, 'ops'))
  const head = 30 + (n.stereo ? 15 : 0)
  const attrH = Math.max(1, attrs.length) * LINE + 10
  const opsH = enumish ? 0 : Math.max(1, ops.length) * LINE + 10
  const w = Math.max(150, textW(n.name, 14) + 36, ...attrs.map(t => textW(t) + 26), ...ops.map(t => textW(t) + 26))
  return { w, h: head + attrH + opsH, head, attrH, opsH, attrs, ops }
}

// A component: its name, what it does (wrapped), and its technology.
export function wrap(text, width) {
  const n = Math.max(8, Math.floor(width / (FONT * 0.58)))
  const out = []
  let line = ''
  for (const word of String(text || '').split(/\s+/).filter(Boolean)) {
    if ((line ? `${line} ${word}` : word).length > n && line) { out.push(line); line = word } else line = line ? `${line} ${word}` : word
  }
  if (line) out.push(line)
  return out.slice(0, 4)
}
export function componentBox(n) {
  const w = Math.max(190, Math.min(300, Math.max(textW(n.name, 14) + 70, textW(n.tech, 11) + 30)))
  const lines = wrap(n.does, w - 24)
  const h = 50 + lines.length * 16 + (blank(n.tech) ? 0 : 18) + 8
  return { w, h: Math.max(76, h), lines }
}

export const boxOf = (kind, n) => (kind === 'class' ? classBox(n) : componentBox(n))

// Where a line from the centre of a box towards (tx, ty) leaves its edge.
export function edgePoint(r, tx, ty) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2
  const dx = tx - cx, dy = ty - cy
  if (!dx && !dy) return { x: cx, y: cy }
  const sx = dx ? (r.w / 2) / Math.abs(dx) : Infinity
  const sy = dy ? (r.h / 2) / Math.abs(dy) : Infinity
  const s = Math.min(sx, sy)
  return { x: cx + dx * s, y: cy + dy * s }
}

// Every edge's path. Two edges between the same pair bow apart; an edge to itself loops.
export function routeEdges(g, rects) {
  const pairs = {}
  for (const e of g.edges) {
    const k = [e.from, e.to].sort().join('|')
    ;(pairs[k] ||= []).push(e.id)
  }
  return g.edges.map(e => {
    const a = rects[e.from], b = rects[e.to]
    if (!a || !b) return null
    if (e.from === e.to) {
      const x = a.x + a.w, y = a.y + 14
      return { e, path: `M${x} ${y} C${x + 50} ${y - 10} ${x + 50} ${y + 44} ${x} ${y + 34}`, start: { x, y }, end: { x, y: y + 34 }, mid: { x: x + 42, y: y + 17 }, ang0: Math.PI, ang1: Math.PI }
    }
    const group = pairs[[e.from, e.to].sort().join('|')]
    const k = group.indexOf(e.id) - (group.length - 1) / 2
    const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 }
    // A sideways offset for parallel edges, the same direction whichever way an edge points.
    const sign = e.from < e.to ? 1 : -1
    const len = Math.hypot(bc.x - ac.x, bc.y - ac.y) || 1
    const nx = (-(bc.y - ac.y) / len) * sign, ny = ((bc.x - ac.x) / len) * sign
    const off = k * 26
    const s = edgePoint(a, bc.x + nx * off, bc.y + ny * off)
    const t = edgePoint(b, ac.x + nx * off, ac.y + ny * off)
    const start = { x: s.x + nx * off * 0.5, y: s.y + ny * off * 0.5 }
    const end = { x: t.x + nx * off * 0.5, y: t.y + ny * off * 0.5 }
    const ang = Math.atan2(end.y - start.y, end.x - start.x)
    return { e, path: `M${start.x} ${start.y} L${end.x} ${end.y}`, start, end, mid: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }, ang0: ang + Math.PI, ang1: ang }
  }).filter(Boolean)
}

export function rectsOf(g) {
  const out = {}
  for (const n of g.nodes) {
    const b = boxOf(g.kind, n)
    out[n.id] = { x: n.x, y: n.y, w: b.w, h: b.h, box: b }
  }
  return out
}

// The drawing area: every box, with room around it, never smaller than the space given.
export function bounds(rects, min = { w: 900, h: 600 }) {
  const rs = Object.values(rects)
  if (!rs.length) return { x: 0, y: 0, w: min.w, h: min.h }
  const x = Math.min(0, ...rs.map(r => r.x)) - 40
  const y = Math.min(0, ...rs.map(r => r.y)) - 40
  const x2 = Math.max(...rs.map(r => r.x + r.w)) + 120
  const y2 = Math.max(...rs.map(r => r.y + r.h)) + 120
  return { x, y, w: Math.max(min.w, x2 - x), h: Math.max(min.h, y2 - y) }
}

// Arrange a diagram tidily: parents above children (inheritance and implements point up),
// everything else in rows by how connected it is.
export function autoLayout(g) {
  const rects = rectsOf(g)
  const up = new Set(['inheritance', 'realization'])
  const level = Object.fromEntries(g.nodes.map(n => [n.id, 0]))
  for (let pass = 0; pass < g.nodes.length; pass++) {
    let changed = false
    for (const e of g.edges) {
      if (!up.has(e.kind) || e.from === e.to) continue
      if (level[e.from] <= level[e.to]) { level[e.from] = level[e.to] + 1; changed = true }
    }
    if (!changed) break
  }
  const degree = id => g.edges.filter(e => e.from === id || e.to === id).length
  const rows = {}
  for (const n of [...g.nodes].sort((a, b) => degree(b.id) - degree(a.id))) (rows[level[n.id]] ||= []).push(n)
  const pos = {}
  let y = 40
  for (const lv of Object.keys(rows).map(Number).sort((a, b) => a - b)) {
    let x = 40, rowH = 0, count = 0
    for (const n of rows[lv]) {
      if (count === 4) { y += rowH + 90; x = 40; rowH = 0; count = 0 }
      pos[n.id] = { x, y }
      x += rects[n.id].w + 90
      rowH = Math.max(rowH, rects[n.id].h)
      count++
    }
    y += rowH + 110
  }
  return { ...g, nodes: g.nodes.map(n => ({ ...n, ...pos[n.id] })) }
}
