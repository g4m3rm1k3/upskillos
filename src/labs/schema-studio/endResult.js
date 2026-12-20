// Section 1.4 filled from the earlier sections, as starting points to edit:
//   - a draft description (what it holds, who uses it, what it replaces)
//   - questions it must answer, started from the steps that read data and the Must requirements
//   - the success checklist: each objective, Must requirement, rule and question
import { ids } from './docs.js'
import { processThings, stepAttrTarget, stepTouches, thingKey, attrList } from './mapping.js'
import { groupsOf, scratchOf } from './scratch.js'

const clean = v => String(v ?? '').trim()
const words = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const unique = list => [...new Set(list.map(clean).filter(Boolean))]

// A first paragraph for 1.4. "It replaces ____" is left for the writer: only they know.
export function descriptionDraft(design, data) {
  let holds = processThings(data).map(t => t.name)
  if (!holds.length) holds = data.candidates.filter(c => /^entity/i.test(c.decision || '')).map(c => c.candidate)
  if (!holds.length) holds = design.tables.map(t => t.name)
  let users = unique(data.roles.flatMap(r => r.for || []))
  if (!users.length) users = unique(data.roles.map(r => r.role))
  if (!users.length) users = unique(data.stakeholders.map(s => s.name))
  return [
    `The finished database holds ${holds.length ? words(unique(holds)) : '____'}.`,
    `${users.length ? words(users) : '____'} use it${data.processes.length ? ` to ${words(unique(data.processes.map(p => clean(p.name).replace(/^./, c => c.toLowerCase()))))}` : ''}.`,
    'It replaces ____.',
  ].join(' ')
}

// Where questions hide: each process step that reads data, and each Must requirement.
// [{ from: 'P1 step 5', text }] without the ones already used.
export function questionHints(data) {
  const used = new Set(data.endResult.usedHints || [])
  const out = []
  data.processes.forEach((p, pi) => (p.steps || []).forEach((st, si) => {
    const reads = stepTouches(st).filter(t => (t.crud || []).includes('R')).map(t => clean(t.thing))
    if (reads.length && clean(st.text)) out.push({ from: `${ids.process(pi)} step ${si + 1}`, text: clean(st.text), reads })
  }))
  data.requirements.forEach((r, i) => {
    if (r.priority === 'Must' && clean(r.text)) out.push({ from: ids.requirement(i), text: clean(r.text), reads: [] })
  })
  return out.filter(h => !used.has(h.from))
}

// A question started from a hint, to be rewritten in the writer's own words.
export const questionFromHint = h => `${h.reads.length ? `Which ${words(h.reads)} …` : 'What …'}? (from ${h.from}: ${h.text})`

// Checklist items for every objective, Must requirement, rule and question that has none yet.
// An item counts as present when one already starts with the same ID.
export function checklistFill(data) {
  const have = new Set(data.endResult.checklist.map(c => clean(c.text).split(/\s/)[0]))
  const items = []
  const add = (id, text) => { if (!have.has(id)) { have.add(id); items.push({ text: `${id} ${text}`, done: false }) } }
  data.goals.forEach((g, gi) => (g.objectives || []).forEach((o, oi) => { if (clean(o)) add(ids.objective(gi, oi), `is met: ${clean(o)}`) }))
  data.requirements.forEach((r, i) => { if (r.priority === 'Must' && clean(r.text)) add(ids.requirement(i), `is supported by the design: ${clean(r.text)}`) })
  data.rules.forEach((r, i) => { if (clean(r.text)) add(ids.rule(i), `is enforced${clean(r.where) ? ` (${clean(r.where)})` : ''}: ${clean(r.text)}`) })
  data.endResult.questions.forEach((q, i) => { if (clean(q)) add(ids.question(i), 'can be answered from the tables') })
  return items
}

// ── 2.2 candidates from 1.3 and Scratch ─────────────────────────────────────
// Each thing the steps touch is an Entity and each attribute listed on a step an Attribute
// (the writer already made those calls in 1.3); each Scratch group is an Entity and its items
// Attributes. The reason says where each came from. A name already listed is skipped; the
// link to a requirement or rule is left for the writer to pick.
export function candidatesFill(design, data) {
  const have = new Set(data.candidates.map(c => thingKey(c.candidate)))
  const rows = []
  const add = (candidate, decision, reason) => {
    const k = thingKey(candidate)
    if (!k || have.has(k)) return
    have.add(k)
    rows.push({ candidate: clean(candidate), decision, reason, ref: '' })
  }
  // An attribute whose name is already listed as a detail of another thing is listed again as
  // "name (Thing)"; one listed any other way (by the writer) is left alone.
  const addAttr = (name, thing, from) => {
    const reason = `Detail of ${thing} (${from})`
    if (!have.has(thingKey(name))) add(name, 'Attribute', reason)
    else {
      const same = [...data.candidates, ...rows].filter(r => thingKey(r.candidate) === thingKey(name)).map(r => String(r.reason || ''))
      const ofThing = r => thingKey((r.match(/^Detail of (.+?) \(/) || [])[1]) === thingKey(thing)
      if (same.every(r => r.startsWith('Detail of ') && !ofThing(r))) add(`${clean(name)} (${thing})`, 'Attribute', reason)
    }
  }
  const attrsOf = new Map()
  data.processes.forEach((p, pi) => (p.steps || []).forEach((st, si) => {
    const target = stepAttrTarget(st)
    if (!target) return
    const k = thingKey(target)
    if (!attrsOf.has(k)) attrsOf.set(k, [])
    attrList(st.attrs).forEach(a => attrsOf.get(k).push({ name: a, from: `${ids.process(pi)} step ${si + 1}` }))
  }))
  for (const t of processThings(data)) {
    const procs = unique(t.uses.map(u => ids.process(u.pi)))
    add(t.name, 'Entity', `Touched by ${words(procs)} (1.3)`)
    for (const a of attrsOf.get(t.key) || []) addAttr(a.name, t.name, a.from)
  }
  // Tables in the design, and their columns other than keys (those are identifiers and links).
  for (const t of design.tables) {
    add(t.name, 'Entity', 'A table in the design')
    for (const c of t.columns) if (!c.pk && !c.fk) addAttr(c.name, t.name, 'its table')
  }
  for (const g of groupsOf(scratchOf(design).items)) {
    add(g.name, 'Entity', 'A group in Scratch')
    for (const it of g.items) addAttr(it.name, g.name, 'Scratch')
  }
  return rows
}
