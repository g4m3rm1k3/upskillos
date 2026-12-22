// A study: the items (parts, batches, services) being tracked, their characteristics, and the
// samples measured. Every function returns a new study and never changes the one it was given,
// so undo, saving and React updates stay simple.
//
// study = { id, name, template, created, updated, items: [item], samples: [sample], columnMaps }
// item = { id, name, number, notes, sampleSize, piece (what one reading is of: Part, Batch, Ticket), characteristics: [char] }
// char = { id, balloon, name, nominal, lsl, usl, unit, decimals, rules, stages: [stage] }
// stage = { id, start (sample id), label, held: null | limits }   (the first stage has start null)
// sample = { id, itemId, at (ms), by, machine, gauge, lot, values: {charId: number[]}, notes: {charId: text},
//            note, excluded: {charId: reason}, changes: [{ at, charId, k, from, to, by, why }] }
import { DEFAULT_RULES } from './engine/spc.js'

let seq = 0
export const newId = p => `${p}${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`
const stamp = s => ({ ...s, updated: Date.now() })

export function emptyStudy(name = 'Untitled study', template = 'blank') {
  const now = Date.now()
  return { id: newId('s'), name, template, created: now, updated: now, items: [], samples: [], columnMaps: {} }
}

// ── Items and characteristics ───────────────────────────────────────────────
export function addItem(study, { name = 'New item', number = '', notes = '', sampleSize = 1, piece = 'Part' } = {}) {
  const item = { id: newId('i'), name, number, notes, sampleSize, piece, characteristics: [] }
  return { study: stamp({ ...study, items: [...study.items, item] }), item }
}
export const updateItem = (study, id, patch) => stamp({ ...study, items: study.items.map(i => (i.id === id ? { ...i, ...patch } : i)) })
export function removeItem(study, id) {
  return stamp({ ...study, items: study.items.filter(i => i.id !== id), samples: study.samples.filter(s => s.itemId !== id) })
}

export function makeCharacteristic({ balloon = '', name = 'Feature', nominal = null, lsl = null, usl = null, unit = '', decimals = 3, rules = DEFAULT_RULES } = {}) {
  return { id: newId('c'), balloon: String(balloon), name, nominal, lsl, usl, unit, decimals, rules: [...rules], stages: [{ id: newId('t'), start: null, label: 'Stage 1', held: null }] }
}
export function addCharacteristics(study, itemId, list) {
  const made = list.map(makeCharacteristic)
  return { study: updateItemChars(study, itemId, cs => [...cs, ...made]), made }
}
const updateItemChars = (study, itemId, fn) => stamp({ ...study, items: study.items.map(i => (i.id === itemId ? { ...i, characteristics: fn(i.characteristics) } : i)) })
export const updateCharacteristic = (study, itemId, charId, patch) => updateItemChars(study, itemId, cs => cs.map(c => (c.id === charId ? { ...c, ...patch } : c)))
export function removeCharacteristic(study, itemId, charId) {
  const s = updateItemChars(study, itemId, cs => cs.filter(c => c.id !== charId))
  return { ...s, samples: s.samples.map(x => (x.values[charId] ? { ...x, values: omit(x.values, charId) } : x)) }
}
const omit = (o, k) => { const r = { ...o }; delete r[k]; return r }

export const itemOf = (study, id) => study.items.find(i => i.id === id) ?? null
export function charOf(study, charId) {
  for (const item of study.items) {
    const c = item.characteristics.find(x => x.id === charId)
    if (c) return { item, char: c }
  }
  return null
}

// ── Samples ─────────────────────────────────────────────────────────────────
/** Samples of an item in measuring order. */
export const samplesOf = (study, itemId) => study.samples.filter(s => s.itemId === itemId).sort((a, b) => a.at - b.at)

export function addSample(study, itemId, { at = Date.now(), by = '', machine = '', gauge = '', lot = '', values = {}, note = '', notes = {} } = {}) {
  const sample = { id: newId('m'), itemId, at, by, machine, gauge, lot, values, notes, note, excluded: {}, changes: [] }
  return { study: stamp({ ...study, samples: [...study.samples, sample] }), sample }
}
export const removeSample = (study, id) => stamp({ ...study, samples: study.samples.filter(s => s.id !== id) })
const updateSample = (study, id, fn) => stamp({ ...study, samples: study.samples.map(s => (s.id === id ? fn(s) : s)) })

/** Set reading k of a characteristic in a sample. A change to a reading already entered is logged,
 *  with who made it and why (RULE-05: the original value is never lost). */
export function setReading(study, sampleId, charId, k, value, { by = '', why = '' } = {}) {
  return updateSample(study, sampleId, s => {
    const list = [...(s.values[charId] ?? [])]
    const from = list[k] ?? null
    if (value == null) list.splice(k, 1)
    else list[k] = value
    const changes = from != null && from !== value ? [...s.changes, { at: Date.now(), charId, k, from, to: value, by, why }] : s.changes
    return { ...s, values: { ...s.values, [charId]: list.filter(v => v != null) }, changes }
  })
}
export const setSampleFields = (study, sampleId, patch) => updateSample(study, sampleId, s => ({ ...s, ...patch }))
export const setSampleNote = (study, sampleId, note) => updateSample(study, sampleId, s => ({ ...s, note }))
export const setPointNote = (study, sampleId, charId, text) => updateSample(study, sampleId, s => ({ ...s, notes: text ? { ...s.notes, [charId]: text } : omit(s.notes, charId) }))
export const setExcluded = (study, sampleId, charId, reason) => updateSample(study, sampleId, s => ({ ...s, excluded: reason ? { ...s.excluded, [charId]: reason } : omit(s.excluded, charId) }))

// ── Stages and held limits ──────────────────────────────────────────────────
/** Start a new stage at a sample (after a tool change, a new supplier, a fix): limits restart there. */
export function startStage(study, itemId, charId, sampleId, label) {
  return updateItemChars(study, itemId, cs => cs.map(c => {
    if (c.id !== charId || c.stages.some(t => t.start === sampleId)) return c
    const stages = [...c.stages, { id: newId('t'), start: sampleId, label: label || `Stage ${c.stages.length + 1}`, held: null }]
    return { ...c, stages }
  }))
}
export function removeStage(study, itemId, charId, stageId) {
  return updateItemChars(study, itemId, cs => cs.map(c => (c.id === charId ? { ...c, stages: c.stages.filter((t, i) => i === 0 || t.id !== stageId) } : c)))
}
/** Hold (freeze) a stage's limits, or release them (held = null) to recompute from its points. */
export function holdLimits(study, itemId, charId, stageId, held) {
  return updateItemChars(study, itemId, cs => cs.map(c => (c.id === charId ? { ...c, stages: c.stages.map(t => (t.id === stageId ? { ...t, held } : t)) } : c)))
}

// ── Files ───────────────────────────────────────────────────────────────────
export const FILE_KIND = 'upskillos-quality-study'
export const toFile = study => JSON.stringify({ kind: FILE_KIND, version: 1, study }, null, 1)
export function fromFile(text) {
  let data
  try { data = JSON.parse(text) } catch { throw new Error('This file is not a Quality Lab study (it is not JSON).') }
  if (data?.kind !== FILE_KIND || !data.study?.items) throw new Error('This file is not a Quality Lab study.')
  return { ...data.study, id: newId('s'), updated: Date.now() }
}
