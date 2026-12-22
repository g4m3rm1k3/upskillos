// UML from the requirements. Two kinds are drawn from what the document already holds:
//   use case diagram   actors from the stories' roles (matched to stakeholders and personas),
//                      one use case per story, inside the product's boundary
//   activity diagram   one per future process (B6) and per flow (P7)
// Two are written by the learner, in Mermaid's syntax (a real standard, drawn by GitHub and
// read by coding agents), so the documents carry them as they are:
//   sequence diagram   participants and messages, with alt / opt / loop frames
//   state machine      states and the events that move between them
// Each parser returns what it understood and an error per line it did not. Layout is plain
// geometry (Uml.jsx draws it), so it is tested without a browser. Names are compared with
// Schema Studio's thingKey, so "Librarians" and "librarian" are one name in both studios.
import { thingKey } from '../schema-studio/mapping.js'
import { blank, idOf, storyText } from './model.js'

export { thingKey }
// Rough text width at the diagrams' 12px font: enough to size boxes without measuring.
export const textW = (s, px = 12) => Math.ceil(String(s ?? '').length * px * 0.56)
const clean = s => String(s ?? '').trim()

// ── Names the project knows ─────────────────────────────────────────────────
// Stakeholders, personas (and the role after a persona's comma: "Maya, librarian"), glossary
// terms, the product, and "System". Each key maps to the name as written.
export function knownNames(doc) {
  const out = new Map()
  const add = n => { const k = thingKey(n); if (k && !out.has(k)) out.set(k, clean(n)) }
  doc.stakeholders.forEach(s => add(s.name))
  doc.prd.personas.forEach(p => { add(p.name); const role = String(p.name || '').split(',')[1]; if (role) add(role) })
  doc.glossary.forEach(g => { add(g.term); String(g.aka || '').split(',').forEach(add) })
  add(doc.header.product); add(doc.header.title); add('System')
  return out
}

// ── Use cases ───────────────────────────────────────────────────────────────
const sentence = s => { const t = clean(s).replace(/^to\s+/i, ''); return t ? t[0].toUpperCase() + t.slice(1) : '' }

export function useCases(doc) {
  const names = knownNames(doc)
  const stakeholderKeys = new Set(doc.stakeholders.map(s => thingKey(s.name)))
  const actors = new Map() // key -> { key, name, known, cases: [] }
  const cases = []
  for (const s of doc.prd.stories) {
    if (blank(storyText(s)) || blank(s.role)) continue
    const key = thingKey(s.role)
    // A role matches a stakeholder or persona by name ("librarian" is the "Librarians" stakeholder).
    const match = [...doc.stakeholders.map(x => x.name), ...doc.prd.personas.flatMap(p => String(p.name || '').split(',').reverse())]
      .find(n => thingKey(n) === key)
    if (!actors.has(key)) actors.set(key, { key, name: clean(match || s.role).replace(/^./, c => c.toUpperCase()), known: names.has(key), cases: [] })
    const uc = { id: idOf('stories', s), label: sentence(s.action), actor: key }
    actors.get(key).cases.push(uc.id)
    cases.push(uc)
  }
  // Stakeholders who use the product but have no story: a gap the diagram shows.
  const users = doc.stakeholders.filter(x => x.type === 'user' && !blank(x.name) && !actors.has(thingKey(x.name)) && stakeholderKeys.has(thingKey(x.name)))
  for (const u of users) actors.set(thingKey(u.name), { key: thingKey(u.name), name: clean(u.name), known: true, cases: [] })
  return { system: clean(doc.header.product) || clean(doc.header.title) || 'System', actors: [...actors.values()], cases }
}

export function layoutUseCases(uc, pos = {}) {
  const caseW = Math.max(180, ...uc.cases.map(c => textW(c.label) + 50))
  const rowH = 54
  const top = 46
  const actorX = 60
  const boxX = 170
  const n = Math.max(uc.cases.length, 1)
  const height = top + n * rowH + 30
  // Each actor's use cases together, actors in order, so the lines don't cross.
  const order = uc.actors.map(a => a.key)
  const sorted = [...uc.cases].sort((a, b) => order.indexOf(a.actor) - order.indexOf(b.actor))
  const cases = sorted.map((c, i) => ({ ...c, x: boxX + 40 + caseW / 2, y: top + i * rowH + rowH / 2, rx: caseW / 2, ry: 20 }))
  // Each actor sits at the middle of its use cases; one with none goes below the rest.
  let spare = 0
  const actors = uc.actors.map(a => {
    const mine = cases.filter(c => c.actor === a.key)
    const y = mine.length ? mine.reduce((s, c) => s + c.y, 0) / mine.length : height + 40 + 90 * spare++
    return { ...a, x: actorX, y }
  })
  // Actors drawn at the same height are spread apart.
  actors.sort((a, b) => a.y - b.y).forEach((a, i, list) => { if (i && a.y - list[i - 1].y < 86) a.y = list[i - 1].y + 86 })
  // Where the learner dragged them (keys a:<actor> and c:<story id>).
  for (const a of actors) if (pos[`a:${a.key}`]) Object.assign(a, pos[`a:${a.key}`])
  for (const c of cases) if (pos[`c:${c.id}`]) Object.assign(c, pos[`c:${c.id}`])
  // A line from the actor's side facing the use case to the ellipse's nearer end.
  const lines = cases.map(c => {
    const a = actors.find(x => x.key === c.actor)
    const right = c.x >= a.x
    return { actor: a.key, case: c.id, x1: a.x + (right ? 18 : -18), y1: a.y, x2: c.x + (right ? -c.rx : c.rx), y2: c.y }
  })
  // The boundary holds every use case; the drawing holds everything.
  const box = cases.length
    ? { x: Math.min(...cases.map(c => c.x - c.rx)) - 30, y: Math.min(...cases.map(c => c.y - c.ry)) - 34, w: 0, h: 0 }
    : { x: boxX, y: 14, w: caseW + 80, h: height - 24 }
  if (cases.length) {
    box.w = Math.max(...cases.map(c => c.x + c.rx)) + 30 - box.x
    box.h = Math.max(...cases.map(c => c.y + c.ry)) + 22 - box.y
  }
  const minX = Math.min(box.x, ...actors.map(a => a.x - 60)) - 10
  const minY = Math.min(box.y, ...actors.map(a => a.y - 40)) - 10
  const maxX = Math.max(box.x + box.w, ...actors.map(a => a.x + 60)) + 20
  const maxY = Math.max(box.y + box.h, ...actors.map(a => a.y + 50)) + 20
  return { system: uc.system, box, actors, cases, lines, minX: Math.min(0, minX), minY: Math.min(0, minY), width: maxX - Math.min(0, minX), height: maxY - Math.min(0, minY) }
}

// Words in lines of at most n characters, for notes drawn in SVG.
export function wrap(text, n) {
  const out = []
  for (const word of String(text ?? '').split(/\s+/).filter(Boolean)) {
    if (out.length && (out.at(-1) + ' ' + word).length <= n) out[out.length - 1] += ` ${word}`
    else out.push(word)
  }
  return out
}

// ── Activities ──────────────────────────────────────────────────────────────
// One per process and per flow: { id, name, steps: [text], failure }.
export function activities(doc) {
  const out = []
  // ref: where it lives, so an edit on its diagram changes that process or flow (umlEdit.js).
  doc.brd.processes.forEach((p, i) => { if (!blank(p.name)) out.push({ id: `process-${i}`, ref: { kind: 'process', index: i }, source: 'B6', name: clean(p.name), steps: (p.steps || []).map(s => clean(s.text)), failure: '' }) })
  doc.prd.flows.forEach((f, i) => { if (!blank(f.name)) out.push({ id: `flow-${i}`, ref: { kind: 'flow', index: i }, source: 'P7', name: clean(f.name), steps: String(f.steps || '').split(/\s*(?:→|->|\n)\s*/).map(s => s.replace(/\.$/, '').trim()).filter(Boolean), failure: clean(f.failure) }) })
  return out
}

export function layoutActivity(a) {
  const w = Math.max(200, ...a.steps.map(s => textW(s) + 36))
  const cx = 20 + w / 2
  const gap = 26
  const boxH = 34
  let y = 20
  const start = { x: cx, y: y + 10 }
  y += 20 + gap
  const steps = a.steps.map(text => { const s = { text, x: cx - w / 2, y, w, h: boxH }; y += boxH + gap; return s })
  const end = { x: cx, y: y + 10 }
  const note = a.failure ? { lines: wrap(`When it fails: ${a.failure}`, 32), x: 40 + w, y: 20 + 20 + gap, w: 230 } : null
  if (note) note.h = note.lines.length * 16 + 14
  return { start, steps, end, note, width: 40 + w + (note ? 250 : 0), height: Math.max(y + 34, note ? note.y + note.h + 20 : 0) }
}

// ── Sequence diagrams (Mermaid sequenceDiagram) ─────────────────────────────
const ARROWS = [['-->>', 'reply'], ['->>', 'sync'], ['--x', 'lostReply'], ['-x', 'lost'], ['--)', 'asyncReply'], ['-)', 'async'], ['-->', 'replyOpen'], ['->', 'open']]
const ID = '[^\\s:;,>()-][^:;,>()]*?'

export function parseSequence(text) {
  const participants = []
  const byKey = new Map()
  const events = [] // { kind: 'msg'|'note'|'open'|'else'|'close', ... }
  const errors = []
  const stack = []
  const part = (name, label, actor = false, line = 0) => {
    const id = clean(name)
    if (!byKey.has(id)) { const p = { id, label: clean(label) || id, actor, line }; byKey.set(id, p); participants.push(p) }
    return byKey.get(id)
  }
  String(text ?? '').split('\n').forEach((raw, i) => {
    const line = raw.replace(/%%.*$/, '').trim()
    const n = i + 1
    let m
    if (!line || /^sequenceDiagram$/i.test(line) || /^autonumber\b/i.test(line) || /^(activate|deactivate)\s/i.test(line)) return
    if ((m = /^(participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/i.exec(line))) { const p = part(m[2], m[3], m[1].toLowerCase() === 'actor', n); if (m[3]) p.label = clean(m[3]); return }
    if ((m = /^note\s+(over|left of|right of)\s+([^:]+):\s*(.*)$/i.exec(line))) {
      const who = m[2].split(',').map(clean).filter(Boolean)
      who.forEach(w => part(w, '', false, n))
      events.push({ kind: 'note', where: m[1].toLowerCase(), who, text: m[3], line: n })
      return
    }
    if ((m = /^(alt|opt|loop|par|critical|break)\b\s*(.*)$/i.exec(line))) { stack.push(n); events.push({ kind: 'open', frame: m[1].toLowerCase(), text: m[2], line: n }); return }
    if ((m = /^(else|and|option)\b\s*(.*)$/i.exec(line))) {
      if (!stack.length) errors.push({ line: n, message: `“${m[1]}” outside an alt, par or critical frame.` })
      else events.push({ kind: 'else', text: m[2], line: n })
      return
    }
    if (/^end$/i.test(line)) {
      if (!stack.length) errors.push({ line: n, message: '“end” with no frame to close.' })
      else { stack.pop(); events.push({ kind: 'close', line: n }) }
      return
    }
    for (const [arrow, style] of ARROWS) {
      const re = new RegExp(`^(${ID})\\s*${arrow.replace(/[-)]/g, '\\$&')}\\s*([+-]?)(${ID})\\s*:\\s*(.*)$`)
      if ((m = re.exec(line))) {
        const from = part(m[1], '', false, n).id
        const to = part(m[3], '', false, n).id
        events.push({ kind: 'msg', from, to, style, text: m[4], line: n })
        return
      }
    }
    if (/(->|--)/.test(line) && !line.includes(':')) errors.push({ line: n, message: 'A message needs a colon and its text: A->>B: what is sent.' })
    else errors.push({ line: n, message: 'Not understood. A line is a participant, a message (A->>B: text), a Note, or alt / else / opt / loop / end.' })
  })
  if (stack.length) errors.push({ line: stack.at(-1), message: 'This frame is never closed with “end”.' })
  return { participants, events, errors }
}

export function layoutSequence(seq) {
  const colW = Math.max(130, ...seq.participants.map(p => textW(p.label) + 40), ...seq.events.filter(e => e.kind === 'msg' && e.from !== e.to).map(e => textW(e.text) + 30))
  const top = 16
  const headH = 34
  const cols = seq.participants.map((p, i) => ({ ...p, x: 20 + colW / 2 + i * colW }))
  const xOf = id => cols.find(c => c.id === id)?.x ?? 0
  // An actor's name hangs below its figure: start the messages under it.
  let y = top + headH + (seq.participants.some(p => p.actor) ? 46 : 26)
  const items = []
  const frames = []
  const open = []
  const left = 6
  const right = 20 + cols.length * colW - 6
  for (const [i, ev] of seq.events.entries()) {
    const e = { ...ev, i }
    if (e.kind === 'msg') {
      const self = e.from === e.to
      items.push({ ...e, x1: xOf(e.from), x2: xOf(e.to), y: y + 14, self })
      y += self ? 52 : 38
    } else if (e.kind === 'note') {
      const xs = e.who.map(xOf)
      const w = Math.max(textW(e.text) + 20, e.who.length > 1 ? Math.max(...xs) - Math.min(...xs) + 60 : 100)
      const cx = e.where === 'over' ? (Math.min(...xs) + Math.max(...xs)) / 2 : e.where === 'left of' ? xs[0] - w / 2 - 12 : xs[0] + w / 2 + 12
      items.push({ ...e, x: cx - w / 2, y: y + 2, w, h: 26 })
      y += 38
    } else if (e.kind === 'open') {
      const depth = open.length
      const f = { i, frame: e.frame, text: e.text, x: left + depth * 8, w: right - left - depth * 16, y: y + 2, dividers: [] }
      open.push(f)
      frames.push(f)
      y += 30
    } else if (e.kind === 'else') {
      const f = open.at(-1)
      if (f) f.dividers.push({ i, y: y + 4, text: e.text })
      y += 30
    } else if (e.kind === 'close') {
      const f = open.pop()
      if (f) f.h = y + 6 - f.y
      y += 14
    }
  }
  for (const f of open) f.h = y - f.y
  const bottom = y + 10
  // A message to itself writes its label to the right of its lifeline: leave room for it.
  const selfRight = Math.max(0, ...items.filter(e => e.self).map(e => e.x1 + 40 + textW(e.text) + 16))
  return { cols, items, frames, headH, top, lifeEnd: bottom + (seq.participants.some(p => p.actor) ? 10 : 0), width: Math.max(40 + cols.length * colW, selfRight), height: bottom + headH + (seq.participants.some(p => p.actor) ? 64 : 10) }
}

// ── State machines (Mermaid stateDiagram-v2) ────────────────────────────────
export function parseStates(text) {
  const states = new Map() // id -> { id, label, line }
  const transitions = []
  const errors = []
  const state = (id, n) => { const k = clean(id); if (k !== '[*]' && !states.has(k)) states.set(k, { id: k, label: k, line: n }); return k }
  String(text ?? '').split('\n').forEach((raw, i) => {
    const line = raw.replace(/%%.*$/, '').trim()
    const n = i + 1
    let m
    if (!line || /^stateDiagram(-v2)?$/i.test(line) || /^direction\s/i.test(line) || /^note\s/i.test(line) || /^end note$/i.test(line)) return
    if ((m = /^state\s+"([^"]+)"\s+as\s+([\w-]+)$/i.exec(line))) { state(m[2], n); states.get(m[2]).label = m[1]; return }
    if ((m = /^state\s+([\w-]+)$/i.exec(line))) { state(m[1], n); return }
    if ((m = /^(\[\*\]|[\w-]+)\s*-->\s*(\[\*\]|[\w-]+)\s*(?::\s*(.*))?$/.exec(line))) {
      if (m[1] === '[*]' && m[2] === '[*]') { errors.push({ line: n, message: 'A transition from [*] to [*] goes nowhere.' }); return }
      transitions.push({ from: state(m[1], n), to: state(m[2], n), label: clean(m[3]), line: n })
      return
    }
    if ((m = /^([\w-]+)\s*:\s*(.+)$/.exec(line))) { state(m[1], n); states.get(m[1]).label = clean(m[2]); return }
    if (/-->/.test(line)) errors.push({ line: n, message: 'State names are one word (use_underscores), or give a long name with: state "Out for delivery" as OutForDelivery.' })
    else errors.push({ line: n, message: 'Not understood. A line is a transition (A --> B : event), [*] --> A for the start, A --> [*] for an end, or state "Long name" as A.' })
  })
  return { states: [...states.values()], transitions, errors }
}

// States in columns by their distance from the start; back edges curve under the row.
export function layoutStates(sm, pos = {}) {
  const START = '__start'
  const END = '__end'
  const edges = sm.transitions.map((t, i) => ({ ...t, i, from: t.from === '[*]' ? START : t.from, to: t.to === '[*]' ? END : t.to }))
  const level = new Map([[START, 0]])
  const queue = [START]
  while (queue.length) {
    const s = queue.shift()
    for (const e of edges.filter(x => x.from === s && x.to !== END)) if (!level.has(e.to)) { level.set(e.to, level.get(s) + 1); queue.push(e.to) }
  }
  let maxLevel = Math.max(0, ...level.values())
  for (const s of sm.states) if (!level.has(s.id)) level.set(s.id, ++maxLevel) // unreachable: after the rest
  const hasEnd = edges.some(e => e.to === END)
  if (hasEnd) level.set(END, maxLevel + 1)
  const hasStart = edges.some(e => e.from === START)
  const nodes = [...(hasStart ? [{ id: START, kind: 'start' }] : []), ...sm.states.map(s => ({ ...s, kind: 'state' })), ...(hasEnd ? [{ id: END, kind: 'end' }] : [])]
  // Room for the widest state and the widest event written between two columns.
  const colW = Math.max(150, ...sm.states.map(s => textW(s.label) + 70), ...sm.transitions.map(t => textW(t.label, 11) + 90))
  const rowH = 80
  const byCol = new Map()
  for (const nd of nodes) { const c = level.get(nd.id); byCol.set(c, [...(byCol.get(c) || []), nd]) }
  const rows = Math.max(1, ...[...byCol.values()].map(v => v.length))
  const placed = new Map()
  for (const [c, list] of byCol) {
    list.forEach((nd, r) => {
      const w = nd.kind === 'state' ? textW(nd.label) + 34 : 22
      const h = nd.kind === 'state' ? 36 : 22
      const offset = (rows - list.length) * rowH / 2
      // The start dot's column is narrow; every other column is colW wide.
      const cx = hasStart ? (c === 0 ? 30 : 60 + (c - 1) * colW + colW / 2) : 20 + c * colW + colW / 2
      placed.set(nd.id, { ...nd, w, h, cx, cy: 40 + offset + r * rowH + 18 })
    })
  }
  for (const [id, p] of Object.entries(pos)) { const nd = placed.get(id); if (nd) { nd.cx = p.x; nd.cy = p.y } }
  const all = [...placed.values()]
  const width = Math.max(...all.map(nd => nd.cx + nd.w / 2)) + 40
  let below = Math.max(40 + rows * rowH, ...all.map(nd => nd.cy + nd.h / 2 + 30))
  const pairs = new Set(edges.map(e => `${e.from}>${e.to}`))
  const lines = edges.map(e => {
    const a = placed.get(e.from)
    const b = placed.get(e.to)
    if (!a || !b) return null
    if (a === b) return { ...e, self: true, x: a.cx, y: a.cy - a.h / 2, labelX: a.cx, labelY: a.cy - a.h / 2 - 26 }
    const back = level.get(e.to) <= level.get(e.from) && a.cy === b.cy
    if (back) {
      const depth = below
      below += 18
      return { ...e, path: `M ${a.cx} ${a.cy + a.h / 2} C ${a.cx} ${depth}, ${b.cx} ${depth}, ${b.cx} ${b.cy + b.h / 2}`, labelX: (a.cx + b.cx) / 2, labelY: depth - 8 }
    }
    // Box edge to box edge; two states that point at each other get two arcs, one each side.
    const p1 = edgePoint(a, b.cx, b.cy)
    const p2 = edgePoint(b, a.cx, a.cy)
    // (Unless the way back already curves under the row.)
    const backCurves = level.get(e.from) <= level.get(e.to) && a.cy === b.cy
    if (pairs.has(`${e.to}>${e.from}`) && !backCurves) {
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y
      const len = Math.hypot(dx, dy) || 1
      const bend = 22
      const mx = (p1.x + p2.x) / 2 - (dy / len) * bend
      const my = (p1.y + p2.y) / 2 + (dx / len) * bend
      return { ...e, path: `M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`, labelX: mx, labelY: my - 6 }
    }
    return { ...e, path: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`, labelX: (p1.x + p2.x) / 2, labelY: (p1.y + p2.y) / 2 - 7 }
  }).filter(Boolean)
  return { nodes: all, lines, width, height: below + 30 }
}

// Where the line from a box's centre towards (tx, ty) leaves the box.
function edgePoint(n, tx, ty) {
  const dx = tx - n.cx
  const dy = ty - n.cy
  if (!dx && !dy) return { x: n.cx, y: n.cy }
  const sx = dx ? (n.w / 2) / Math.abs(dx) : Infinity
  const sy = dy ? (n.h / 2) / Math.abs(dy) : Infinity
  const k = Math.min(sx, sy)
  return { x: n.cx + dx * k, y: n.cy + dy * k }
}

// ── Checks ──────────────────────────────────────────────────────────────────
const issue = (sec, level, text, ref = '') => ({ sec, level, text, ref })

export function modelChecks(doc) {
  const out = []
  const names = knownNames(doc)
  const uc = useCases(doc)
  for (const a of uc.actors) {
    if (!a.known) out.push(issue('M1', 'tip', `“${a.name}” is a story’s role but not a stakeholder or persona. Add them to 0.2 or P2, or use the name you used there.`))
    if (!a.cases.length) out.push(issue('M1', 'tip', `${a.name} uses the product but has no story (P4).`))
  }
  if (!uc.cases.length) out.push(issue('M1', 'tip', 'The use case diagram is drawn from the stories in P4: write one to see it.'))
  if (!activities(doc).length) out.push(issue('M2', 'tip', 'Activity diagrams are drawn from the processes in B6 and the flows in P7.'))

  doc.models.sequences.forEach((s, i) => {
    const name = clean(s.name) || `Sequence ${i + 1}`
    const seq = parseSequence(s.text)
    seq.errors.forEach(e => out.push(issue('M3', 'warn', `${name}, line ${e.line}: ${e.message}`)))
    seq.participants.filter(p => !names.has(thingKey(p.label)) && !names.has(thingKey(p.id))).forEach(p => out.push(issue('M3', 'tip', `${name}: “${p.label}” is not a stakeholder, persona or glossary term. One name everywhere: use the name the document uses, or add it to 0.3.`)))
    if (blank(s.story) && !blank(s.text)) out.push(issue('M3', 'tip', `${name}: which story (US) does it show?`))
  })
  doc.models.states.forEach((s, i) => {
    const name = clean(s.name) || `State machine ${i + 1}`
    const sm = parseStates(s.text)
    sm.errors.forEach(e => out.push(issue('M4', 'warn', `${name}, line ${e.line}: ${e.message}`)))
    if (!sm.states.length) return
    if (!sm.transitions.some(t => t.from === '[*]')) out.push(issue('M4', 'warn', `${name}: no start. Add [*] --> the first state.`))
    else {
      const reach = new Set()
      const walk = id => { if (reach.has(id)) return; reach.add(id); sm.transitions.filter(t => t.from === id).forEach(t => walk(t.to)) }
      walk('[*]')
      sm.states.filter(st => !reach.has(st.id)).forEach(st => out.push(issue('M4', 'warn', `${name}: nothing leads to ${st.label}.`)))
    }
    sm.states.filter(st => !sm.transitions.some(t => t.from === st.id)).forEach(st => out.push(issue('M4', 'tip', `${name}: ${st.label} has no way out. If it is final, add ${st.id} --> [*].`)))
    if (!blank(s.entity) && !names.has(thingKey(s.entity))) out.push(issue('M4', 'tip', `${name}: “${s.entity}” is not in the glossary (0.3). The thing whose life this is should be named the same everywhere.`))
  })
  return out
}

// ── Mermaid, for the documents ──────────────────────────────────────────────
const mId = s => String(s).replace(/[^A-Za-z0-9_]/g, '_')
const mText = s => String(s).replace(/"/g, '#quot;')

export function useCaseMermaid(doc) {
  const uc = useCases(doc)
  if (!uc.cases.length) return ''
  const lines = ['flowchart LR']
  for (const a of uc.actors) lines.push(`  ${mId(`actor_${a.key}`)}["👤 ${mText(a.name)}"]`)
  lines.push(`  subgraph system["${mText(uc.system)}"]`)
  for (const c of uc.cases) lines.push(`    ${mId(c.id)}(["${mText(c.label)} (${c.id})"])`)
  lines.push('  end')
  for (const c of uc.cases) lines.push(`  ${mId(`actor_${c.actor}`)} --- ${mId(c.id)}`)
  return lines.join('\n')
}

export function activityMermaid(a) {
  const lines = ['flowchart TD', '  start((" "))']
  a.steps.forEach((s, i) => lines.push(`  s${i}["${mText(s)}"]`))
  lines.push('  stop(((" ")))')
  const chain = ['start', ...a.steps.map((_, i) => `s${i}`), 'stop']
  lines.push(`  ${chain.join(' --> ')}`)
  return lines.join('\n')
}

const withHeader = (text, header) => (new RegExp(`^\\s*${header}`, 'i').test(text) ? clean(text) : `${header}\n${clean(text)}`)
export const sequenceMermaid = s => withHeader(s.text, 'sequenceDiagram')
export const stateMermaid = s => withHeader(s.text, 'stateDiagram-v2')
