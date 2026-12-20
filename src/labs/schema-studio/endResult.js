// Section 1.4 filled from the earlier sections, as starting points to edit:
//   - a draft description (what it holds, who uses it, what it replaces)
//   - questions it must answer, started from the steps that read data and the Must requirements
//   - the success checklist: each objective, Must requirement, rule and question
import { ids } from './docs.js'
import { processThings, stepTouches } from './mapping.js'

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
