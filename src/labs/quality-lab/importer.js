// Put imported records into a study: match each reading to a characteristic (by balloon, then by
// name), create the missing ones or leave them out, and group part records into samples.
import { addCharacteristics, addSample, itemOf, samplesOf } from './model.js'

const key = t => String(t ?? '').trim().toLowerCase()

/**
 * records: from recordsFrom(). sampleSize: parts per sample when the file has no subgroup column.
 * addMissing: create characteristics the item does not have (otherwise their readings are left out
 * and listed in `unknown`, so a typo in a file never makes a stray characteristic).
 * Returns { study, created: [char], unknown: [name], samples, readings }.
 */
export function importRecords(study, itemId, records, { sampleSize = 1, addMissing = true } = {}) {
  let s = study
  const item = itemOf(s, itemId)
  if (!item) throw new Error('Choose an item to import into.')
  const chars = [...item.characteristics]
  const find = r => chars.find(c => r.balloon && key(c.balloon) === key(r.balloon)) ?? chars.find(c => key(c.name) === key(r.name))
  // Characteristics the file mentions that the item does not have yet: take their limits from the file.
  const missing = new Map()
  for (const rec of records) {
    for (const r of rec.readings) {
      if (find(r) || missing.has(key(r.balloon || r.name))) continue
      missing.set(key(r.balloon || r.name), { balloon: r.balloon, name: r.name || r.balloon, nominal: r.nominal ?? null, lsl: r.lsl ?? null, usl: r.usl ?? null, decimals: r.decimals || 3 })
    }
  }
  let created = []
  const unknown = addMissing ? [] : [...missing.values()].map(m => (m.balloon && m.balloon !== m.name ? `${m.balloon} ${m.name}` : m.name))
  if (missing.size && addMissing) {
    const out = addCharacteristics(s, itemId, [...missing.values()])
    s = out.study
    created = out.made
    chars.push(...created)
  }
  // Group: by the file's subgroup column when there is one, else consecutive runs of sampleSize.
  const groups = []
  if (records.some(r => r.group)) {
    const at = new Map()
    for (const rec of records) {
      const g = rec.group ?? rec.key
      if (!at.has(g)) { at.set(g, groups.length); groups.push([]) }
      groups[at.get(g)].push(rec)
    }
  } else {
    for (let i = 0; i < records.length; i += sampleSize) groups.push(records.slice(i, i + sampleSize))
  }
  const before = samplesOf(s, itemId)
  let clock = Math.max(Date.now(), ...before.map(x => x.at + 60e3))
  let readings = 0
  let made = 0
  for (const group of groups) {
    const values = {}
    for (const rec of group) {
      for (const r of rec.readings) {
        const c = find(r)
        if (!c) continue
        ;(values[c.id] ??= []).push(r.value)
        readings++
      }
    }
    if (!Object.keys(values).length) continue
    const time = group.map(r => r.time).find(t => t != null)
    const at = time ?? (clock += 60e3)
    made++
    const first = field => group.find(r => r[field])?.[field] ?? ''
    s = addSample(s, itemId, { at, by: first('by'), machine: first('machine'), gauge: first('gauge'), lot: first('lot'), values, note: '' }).study
  }
  return { study: s, created, unknown, samples: made, readings }
}
