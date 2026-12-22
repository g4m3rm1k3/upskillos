// Edits made on the UML canvases, written into the document. Every diagram has one source, and
// the canvas edits that source:
//   use cases       stakeholders (0.2) and stories (P4)
//   activities      a process's steps (B6) or a flow's steps (P7)
//   sequences       the diagram's Mermaid text (parsed, changed, written back)
//   state machines  the diagram's Mermaid text
// So the documents, the checks and the diagrams can never disagree. Positions dragged on a
// canvas are kept in doc.models.layout (use cases) or the diagram's own layout (states).
import { addRow, getPath, removeRow, setPath, updateRow, withStakeholders } from './model.js'
import { parseSequence, parseStates, thingKey } from './uml.js'

const clean = s => String(s ?? '').trim()
// A Mermaid id from a name: letters and digits only, words joined in CamelCase.
export const mermaidId = (label, taken = new Set()) => {
  const base = clean(label).split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'Item'
  const start = /^[A-Za-z]/.test(base) ? base : `S${base}`
  let id = start
  for (let i = 2; taken.has(id); i++) id = `${start}${i}`
  return id
}

// ── Use cases: stakeholders and stories ─────────────────────────────────────
export function addActor(doc, name = 'New actor') {
  const taken = new Set(doc.stakeholders.map(s => thingKey(s.name)))
  let n = name
  for (let i = 2; taken.has(thingKey(n)); i++) n = `${name} ${i}`
  return { doc: addRow(doc, 'stakeholders', { name: n, type: 'user', goal: '', data: '', power: '', interest: '', contact: '' }), name: n }
}

// Renames an actor everywhere: its stakeholder (and the requirements naming it) and the role of
// every story it plays.
export function renameActor(doc, key, name) {
  if (!clean(name)) return doc
  const i = doc.stakeholders.findIndex(s => thingKey(s.name) === key)
  let next = doc
  if (i >= 0) next = withStakeholders(doc, doc.stakeholders.map((s, j) => (j === i ? { ...s, name } : s)))
  return setPath(next, 'prd.stories', next.prd.stories.map(s => (thingKey(s.role) === key ? { ...s, role: name } : s)))
}

// An actor that is only a story's role becomes a stakeholder.
export function actorToStakeholder(doc, name) {
  return addRow(doc, 'stakeholders', { name, type: 'user', goal: '', data: '', power: '', interest: '', contact: '' })
}

// Removes an actor's stakeholder. Stories that name it keep their role, so an actor still played
// in a story stays on the diagram: its use cases are moved or deleted first.
export function removeActor(doc, key) {
  const i = doc.stakeholders.findIndex(s => thingKey(s.name) === key)
  return i < 0 ? doc : removeRow(doc, 'stakeholders', i)
}

export function addUseCase(doc, role = '', action = 'do something new') {
  return addRow(doc, 'prd.stories', { role, action, benefit: '', priority: '', traces: '', scenarios: [{ name: '', given: '', when: '', then: '' }] })
}
export const storyIndex = (doc, id) => doc.prd.stories.findIndex(s => `US-${String(s.n).padStart(2, '0')}` === id)
export const updateStory = (doc, id, patch) => updateRow(doc, 'prd.stories', storyIndex(doc, id), patch)
export const removeUseCase = (doc, id) => removeRow(doc, 'prd.stories', storyIndex(doc, id))

// Dragged positions, by diagram and node.
export const setLayout = (doc, diagram, node, pos) => setPath(doc, `models.layout.${diagram}`, { ...(getPath(doc, `models.layout.${diagram}`) || {}), [node]: { x: Math.round(pos.x), y: Math.round(pos.y) } })
export const clearLayout = (doc, diagram) => setPath(doc, `models.layout.${diagram}`, {})

// ── Activities: a process's steps or a flow's steps ─────────────────────────
// ref: { kind: 'process' | 'flow', index }. Steps are Schema Studio's step objects for a
// process (so what Schema Studio added to a step stays with it) and plain text for a flow.
const SPLIT = /\s*(?:→|->|\n)\s*/
export function activitySteps(doc, ref) {
  if (ref.kind === 'process') return (doc.brd.processes[ref.index]?.steps || []).map(s => s.text)
  return String(doc.prd.flows[ref.index]?.steps || '').split(SPLIT).map(s => s.trim()).filter(Boolean)
}
function writeSteps(doc, ref, fn) {
  if (ref.kind === 'process') {
    const steps = doc.brd.processes[ref.index]?.steps || []
    return updateRow(doc, 'brd.processes', ref.index, { steps: fn(steps, text => ({ text, data: '', attrs: '', touches: [] })) })
  }
  const steps = activitySteps(doc, ref)
  return updateRow(doc, 'prd.flows', ref.index, { steps: fn(steps, text => text).join(' → ') })
}
export const addStep = (doc, ref, at, text = 'New step') => writeSteps(doc, ref, (s, make) => [...s.slice(0, at), make(text), ...s.slice(at)])
export const renameStep = (doc, ref, i, text) => writeSteps(doc, ref, s => s.map((x, j) => (j !== i ? x : typeof x === 'string' ? text : { ...x, text })))
export const removeStep = (doc, ref, i) => writeSteps(doc, ref, s => s.filter((_, j) => j !== i))
export const moveStep = (doc, ref, i, j) => writeSteps(doc, ref, s => {
  if (j < 0 || j >= s.length) return s
  const out = [...s]
  ;[out[i], out[j]] = [out[j], out[i]]
  return out
})

// ── Sequence diagrams: Mermaid in, Mermaid out ──────────────────────────────
// The parse keeps every participant and event; this writes them back, indented by frame.
const STYLE_ARROW = { sync: '->>', reply: '-->>', async: '-)', asyncReply: '--)', lost: '-x', lostReply: '--x', open: '->', replyOpen: '-->' }
export function sequenceText(seq) {
  const lines = ['sequenceDiagram']
  for (const p of seq.participants) lines.push(`  ${p.actor ? 'actor' : 'participant'} ${p.id}${p.label && p.label !== p.id ? ` as ${p.label}` : ''}`)
  let depth = 1
  const pad = () => '  '.repeat(depth)
  for (const e of seq.events) {
    if (e.kind === 'msg') lines.push(`${pad()}${e.from}${STYLE_ARROW[e.style] || '->>'}${e.to}: ${clean(e.text)}`)
    else if (e.kind === 'note') lines.push(`${pad()}Note ${e.where === 'over' ? 'over' : e.where} ${e.who.join(',')}: ${clean(e.text)}`)
    else if (e.kind === 'open') { lines.push(`${pad()}${e.frame}${clean(e.text) ? ` ${clean(e.text)}` : ''}`); depth++ }
    else if (e.kind === 'else') lines.push(`${'  '.repeat(Math.max(1, depth - 1))}else${clean(e.text) ? ` ${clean(e.text)}` : ''}`)
    else if (e.kind === 'close') { depth = Math.max(1, depth - 1); lines.push(`${pad()}end`) }
  }
  return `${lines.join('\n')}\n`
}

// Each edit: the diagram's text in, its new text out.
const seqEdit = fn => (text, ...args) => { const s = parseSequence(text); return sequenceText(fn({ participants: [...s.participants], events: [...s.events] }, ...args)) }

export const seqAddParticipant = seqEdit((s, label = 'New participant', actor = false) => {
  const id = mermaidId(label, new Set(s.participants.map(p => p.id)))
  return { ...s, participants: [...s.participants, { id, label: clean(label), actor }] }
})
// A new label: the id follows when it was just the label, so the text stays readable.
export const seqRenameParticipant = seqEdit((s, id, label) => {
  const p = s.participants.find(x => x.id === id)
  if (!p || !clean(label)) return s
  const simple = /^[A-Za-z][A-Za-z0-9_]*$/.test(clean(label))
  const newId = p.label === p.id && simple ? (s.participants.some(x => x.id === clean(label) && x !== p) ? id : clean(label)) : id
  const swap = v => (v === id ? newId : v)
  return {
    participants: s.participants.map(x => (x === p ? { ...x, id: newId, label: clean(label) } : x)),
    events: s.events.map(e => (e.kind === 'msg' ? { ...e, from: swap(e.from), to: swap(e.to) } : e.kind === 'note' ? { ...e, who: e.who.map(swap) } : e)),
  }
})
export const seqSetActor = seqEdit((s, id, actor) => ({ ...s, participants: s.participants.map(p => (p.id === id ? { ...p, actor } : p)) }))
export const seqMoveParticipant = seqEdit((s, id, dir) => {
  const i = s.participants.findIndex(p => p.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= s.participants.length) return s
  const ps = [...s.participants]
  ;[ps[i], ps[j]] = [ps[j], ps[i]]
  return { ...s, participants: ps }
})
export const seqRemoveParticipant = seqEdit((s, id) => ({
  participants: s.participants.filter(p => p.id !== id),
  events: s.events.filter(e => !(e.kind === 'msg' && (e.from === id || e.to === id))).map(e => (e.kind === 'note' ? { ...e, who: e.who.filter(w => w !== id) } : e)).filter(e => e.kind !== 'note' || e.who.length),
}))
export const seqAddMessage = seqEdit((s, at, msg) => {
  const [a, b] = s.participants
  const m = { kind: 'msg', from: a?.id || 'A', to: (b || a)?.id || 'B', style: 'sync', text: 'new message', ...msg }
  const participants = [...s.participants]
  for (const id of [m.from, m.to]) if (!participants.some(p => p.id === id)) participants.push({ id, label: id, actor: false })
  const events = [...s.events]
  events.splice(at ?? events.length, 0, m)
  return { participants, events }
})
export const seqUpdateEvent = seqEdit((s, i, patch) => ({ ...s, events: s.events.map((e, j) => (j === i ? { ...e, ...patch } : e)) }))
// Moving a message past a frame's edge moves it into or out of the frame.
export const seqMoveEvent = seqEdit((s, i, dir) => {
  const j = i + dir
  if (j < 0 || j >= s.events.length) return s
  const events = [...s.events]
  ;[events[i], events[j]] = [events[j], events[i]]
  return { ...s, events }
})
// The frame an event index opens: [open, …else, close] indexes.
export function frameParts(events, open) {
  const parts = [open]
  let depth = 0
  for (let k = open + 1; k < events.length; k++) {
    const e = events[k]
    if (e.kind === 'open') depth++
    else if (e.kind === 'close') { if (!depth) { parts.push(k); break } depth-- }
    else if (e.kind === 'else' && !depth) parts.push(k)
  }
  return parts
}
// Removing a message or note removes it; removing a frame removes its edges and keeps what was inside.
export const seqRemoveEvent = seqEdit((s, i) => {
  const e = s.events[i]
  const drop = new Set(e?.kind === 'open' ? frameParts(s.events, i) : [i])
  return { ...s, events: s.events.filter((_, k) => !drop.has(k)) }
})
export const seqWrapInFrame = seqEdit((s, i, frame = 'alt', text = 'condition') => {
  const events = [...s.events]
  events.splice(i + 1, 0, { kind: 'close' })
  events.splice(i, 0, { kind: 'open', frame, text })
  return { ...s, events }
})
export const seqAddElse = seqEdit((s, open, text = 'otherwise') => {
  const parts = frameParts(s.events, open)
  const close = parts.at(-1)
  const events = [...s.events]
  events.splice(close, 0, { kind: 'else', text }, { kind: 'msg', from: s.participants[1]?.id || s.participants[0]?.id, to: s.participants[0]?.id, style: 'reply', text: 'what happens instead' })
  return { ...s, events }
})

// ── State machines: Mermaid in, Mermaid out ─────────────────────────────────
export function statesText(sm) {
  const lines = ['stateDiagram-v2']
  // Every state declared first, in order, then the transitions: the text keeps its order as it
  // is edited, and a state with no transition yet isn't lost.
  for (const st of sm.states) lines.push(st.label && st.label !== st.id ? `  state "${st.label.replace(/"/g, "'")}" as ${st.id}` : `  state ${st.id}`)
  for (const t of sm.transitions) lines.push(`  ${t.from} --> ${t.to}${clean(t.label) ? ` : ${clean(t.label)}` : ''}`)
  return `${lines.join('\n')}\n`
}
const smEdit = fn => (text, ...args) => { const s = parseStates(text); return statesText(fn({ states: [...s.states], transitions: [...s.transitions] }, ...args)) }

export const smAddState = smEdit((s, label = 'New state') => {
  const id = mermaidId(label, new Set(s.states.map(x => x.id)))
  return { ...s, states: [...s.states, { id, label: clean(label) }] }
})
export const smRenameState = smEdit((s, id, label) => (clean(label) ? { ...s, states: s.states.map(x => (x.id === id ? { ...x, label: clean(label) } : x)) } : s))
export const smRemoveState = smEdit((s, id) => ({ states: s.states.filter(x => x.id !== id), transitions: s.transitions.filter(t => t.from !== id && t.to !== id) }))
export const smAddTransition = smEdit((s, from, to, label = '') => ({ ...s, transitions: [...s.transitions, { from, to, label }] }))
export const smUpdateTransition = smEdit((s, i, patch) => ({ ...s, transitions: s.transitions.map((t, j) => (j === i ? { ...t, ...patch } : t)) }))
export const smRemoveTransition = smEdit((s, i) => ({ ...s, transitions: s.transitions.filter((_, j) => j !== i) }))
// Start: [*] --> id. End: id --> [*]. On or off.
export const smSetStart = smEdit((s, id, on) => ({ ...s, transitions: on ? (s.transitions.some(t => t.from === '[*]' && t.to === id) ? s.transitions : [{ from: '[*]', to: id, label: '' }, ...s.transitions]) : s.transitions.filter(t => !(t.from === '[*]' && t.to === id)) }))
export const smSetEnd = smEdit((s, id, on) => ({ ...s, transitions: on ? (s.transitions.some(t => t.from === id && t.to === '[*]') ? s.transitions : [...s.transitions, { from: id, to: '[*]', label: '' }]) : s.transitions.filter(t => !(t.from === id && t.to === '[*]')) }))
