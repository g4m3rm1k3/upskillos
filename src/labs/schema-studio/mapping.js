// The data map of the business processes (section 1.3): each step names the things it touches
// (an entity: Customer, Order…) with C R U D, so the document can show a process × thing CRUD
// table and check the map:
//   - a thing nothing creates (how does its data get in?)
//   - a thing created but never read or changed (why store it?)
//   - a step that uses a thing its own process only creates later
//   - a table no process touches (a note)
//   - hints: a step whose words don't match its letters, a step touching many things, a thing
//     that looks like an attribute.
// step = { text, data (a free note), touches: [{ thing, crud: ['C','R','U','D'] }], attrs, attrsFor }
export const CRUD = ['C', 'R', 'U', 'D']
const WORD = { C: 'creates', R: 'reads', U: 'changes', D: 'deletes' }
const pid = i => `P${i + 1}`

// One key per thing however it's written: "Menu items", "menu_item" and "MenuItem" are one.
export function thingKey(name) {
  let k = String(name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
  if (k.length > 3 && k.endsWith('s') && !k.endsWith('ss')) k = k.slice(0, -1)
  return k
}

export const stepTouches = st => (st?.touches || []).filter(t => String(t.thing ?? '').trim())
export const crudWords = crud => CRUD.filter(x => (crud || []).includes(x)).map(x => WORD[x]).join(' and ')

// Every thing the processes touch, in the order first named: [{ key, name, uses: [{ pi, si, crud }] }].
export function processThings(data) {
  const map = new Map()
  ;(data.processes || []).forEach((p, pi) => (p.steps || []).forEach((st, si) => stepTouches(st).forEach(t => {
    const key = thingKey(t.thing)
    if (!map.has(key)) map.set(key, { key, name: String(t.thing).trim(), uses: [] })
    map.get(key).uses.push({ pi, si, crud: t.crud || [] })
  })))
  return [...map.values()]
}

// The process × thing table: { things: [name], rows: [{ process, cells: ['CR', '', …] }] }.
export function crudMatrix(data) {
  const things = processThings(data)
  const rows = (data.processes || []).map((p, pi) => ({
    process: `${pid(pi)} ${String(p.name || '').trim()}`.trim(),
    cells: things.map(t => CRUD.filter(x => t.uses.some(u => u.pi === pi && u.crud.includes(x))).join('')),
  }))
  return { things: things.map(t => t.name), rows }
}

// What a step's words suggest it does. "add … to" and "mark" are changes, not creates.
const VERBS = {
  U: /\b(updat(?:e|es|ed)|chang(?:e|es|ed)|edit(?:s|ed)?|mark(?:s|ed)?|adjust(?:s|ed)?|add(?:s|ed)?\s+(?:\S+\s+){0,3}to)\b/gi,
  C: /\b(creat(?:e|es|ed)|add(?:s|ed)?|insert(?:s|ed)?|record(?:s|ed)?|register(?:s|ed)?|enter(?:s|ed)?|plac(?:e|es|ed)|open(?:s|ed)?|new)\b/i,
  R: /\b(look(?:s|ed)? up|find(?:s)?|view(?:s)?|list(?:s)?|read(?:s)?|search(?:es)?|check(?:s)?|see(?:s)?|print(?:s)?|show(?:s)?|pick(?:s)?)\b/i,
  D: /\b(delet(?:e|es|ed)|remov(?:e|es|ed)|cancel(?:s|led)?)\b/i,
}
export function impliedCrud(text) {
  const out = new Set()
  let t = String(text ?? '')
  if (VERBS.U.test(t)) { out.add('U'); t = t.replace(VERBS.U, ' ') }
  VERBS.U.lastIndex = 0
  for (const L of ['C', 'R', 'D']) if (VERBS[L].test(t)) out.add(L)
  return out
}

// The map's problems. Each: { level, text, section: '1.3', process?, step? } (process and step
// set when it belongs to one step, so the form can show it there).
export function mappingIssues(design, data) {
  const out = []
  const add = (level, text, where = {}) => out.push({ level, text, section: '1.3', ...where })
  const things = processThings(data)
  if (!things.length) return out
  // Two spellings of one thing split its uses, so check those first.
  things.forEach((t, i) => {
    const twin = closeTo(t.name, things.slice(0, i).map(x => x.name))
    if (twin) add('warning', `“${t.name}” and “${twin}” look like the same thing spelled two ways. Pick one, or use Rename everywhere on the one that’s wrong.`)
  })
  for (const t of things) {
    const has = L => t.uses.some(u => u.crud.includes(L))
    if (!has('C')) add('warning', `Nothing creates ${t.name}: how does its data get in? Add the process (or step) that creates it.`)
    else if (!has('R') && !has('U') && !has('D')) add('warning', `${t.name} is created but never read or changed: why store it?`)
  }
  // Columns and Scratch items, to spot an attribute picked as a thing.
  const tableKeys = new Set(design.tables.map(t => thingKey(t.name)))
  const attrKeys = new Set([
    ...design.tables.flatMap(t => t.columns.map(c => thingKey(c.name))),
    ...((design.scratch?.items) || []).map(i => thingKey(i.name)),
  ])
  ;(data.processes || []).forEach((p, pi) => {
    const steps = p.steps || []
    const firstC = new Map()
    steps.forEach((st, si) => stepTouches(st).forEach(t => {
      const k = thingKey(t.thing)
      if ((t.crud || []).includes('C') && !firstC.has(k)) firstC.set(k, si)
    }))
    steps.forEach((st, si) => {
      const where = { process: pi, step: si }
      const ts = stepTouches(st)
      for (const t of ts) {
        const k = thingKey(t.thing)
        const c = firstC.get(k)
        if (c != null && si < c && (t.crud || []).some(x => x !== 'C')) add('warning', `${pid(pi)} step ${si + 1} uses ${t.thing.trim()} before step ${c + 1} creates it.`, where)
        if (!tableKeys.has(k) && attrKeys.has(k)) add('info', `${pid(pi)} step ${si + 1}: “${t.thing.trim()}” looks like an attribute, not a thing. Pick the thing it describes and list it under Attributes.`, where)
        if (!(t.crud || []).length) add('info', `${pid(pi)} step ${si + 1}: ${t.thing.trim()} has no C, R, U or D ticked.`, where)
      }
      if (ts.length > 3) add('info', `${pid(pi)} step ${si + 1} touches ${ts.length} things; consider splitting it into smaller steps.`, where)
      if (ts.length) {
        const marked = new Set(ts.flatMap(t => t.crud || []))
        const missing = [...impliedCrud(st.text)].filter(L => !marked.has(L))
        if (missing.length) add('info', `${pid(pi)} step ${si + 1} sounds like it ${missing.map(L => WORD[L]).join(' and ')} something, but no thing is marked ${missing.join(' or ')}.`, where)
      }
    })
  })
  const used = new Set(things.map(t => t.key))
  const untouched = design.tables.filter(t => !used.has(thingKey(t.name))).map(t => t.name)
  if (untouched.length) add('info', `No process touches ${untouched.length === 1 ? 'the table' : 'the tables'} ${untouched.join(', ')}.`)
  return out
}

// A step's attributes as a list: "first name, last name; phone" → three names.
export const attrList = s => String(s ?? '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean)

// ── Spellings ───────────────────────────────────────────────────────────────
// Edits (insert, delete, change a letter) to turn a into b.
function editDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
// The name in `names` that `name` is probably a misspelling of (one or two letters off, and
// not the same thing), or ''. Short names are left alone: Pet and Vet are both real.
export function closeTo(name, names) {
  const k = thingKey(name)
  if (k.length < 4) return ''
  let best = ''
  let bestD = 3
  for (const n of names) {
    const nk = thingKey(n)
    if (!nk || nk === k || nk.length < 4) continue
    const d = editDistance(k, nk)
    if (d < bestD && d <= (Math.min(k.length, nk.length) >= 7 ? 2 : 1)) { best = String(n).trim(); bestD = d }
  }
  return best
}

// Renames a thing in every step (and each step's "attributes of"). A step that then names the
// same thing twice keeps one, with the letters of both.
export function renameThing(data, from, to) {
  const k = thingKey(from)
  const name = String(to).trim()
  const processes = (data.processes || []).map(p => ({
    ...p,
    steps: (p.steps || []).map(st => {
      const merged = []
      for (const t of st.touches || []) {
        const next = thingKey(t.thing) === k ? { ...t, thing: name } : t
        const same = merged.find(m => thingKey(m.thing) === thingKey(next.thing) && thingKey(next.thing))
        if (same) same.crud = CRUD.filter(L => (same.crud || []).includes(L) || (next.crud || []).includes(L))
        else merged.push({ ...next })
      }
      return { ...st, touches: merged, ...(thingKey(st.attrsFor) === k ? { attrsFor: name } : {}) }
    }),
  }))
  return { ...data, processes }
}

// The thing a step's attributes belong to: the one picked, else the one it creates, else the first.
export function stepAttrTarget(st) {
  const ts = stepTouches(st)
  const names = ts.map(t => t.thing.trim())
  if (names.includes(st.attrsFor)) return st.attrsFor
  return ts.find(t => (t.crud || []).includes('C'))?.thing.trim() || names[0] || ''
}
