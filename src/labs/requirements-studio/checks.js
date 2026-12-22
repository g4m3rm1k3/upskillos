// What a reviewer would say about the document, section by section: the quality checks of
// Part 3 (necessary, unambiguous, singular, verifiable, free of design), each section's
// "Watch out", and traceability gaps and orphans. Nothing here blocks saving or export: it is
// advice, shown beside the section it is about.
import { modelChecks } from './uml.js'
import { blank, idOf, linkTargets, parseLinks, storyText } from './model.js'

// level: 'warn' (a reviewer would send it back) or 'tip' (worth a look).
const issue = (sec, level, text, ref = '') => ({ sec, level, text, ref })

const VAGUE = /\b(fast|faster|quick(ly)?|easy|easily|user[- ]friendly|simple|intuitive|secure|robust|flexible|efficient(ly)?|seamless(ly)?|modern|scalable|reliable|as (appropriate|needed|required)|etc\.?|and\/or)\b/i
const DESIGN = /\b(drop-?down|pop-?up|button|checkbox|screen|page|click|modal|menu|database|table|column|sql|app)\b/i
const ACTIVITY = /^\s*(launch|build|implement|deploy|create|develop|install|buy|roll out|deliver)\b/i
const NA = /^\s*(n\/a|not applicable)\b/i
const hasNumber = s => /\d/.test(String(s))

// Wording checks for one requirement's text.
function wording(sec, ref, text, { design = false, shall = false } = {}) {
  const out = []
  const t = String(text ?? '')
  const vague = VAGUE.exec(t)
  if (vague && !hasNumber(t)) out.push(issue(sec, 'warn', `Unambiguous: “${vague[0]}” has no number or test. Say how much, or how it is checked.`, ref))
  // The “and” that closes a list (“time, operator and machine”) is one requirement, not two.
  const unlisted = t.replace(/,[^,.;]*?\band\b/gi, ',')
  if (/\band\b/i.test(unlisted) && !/\bbetween\b/i.test(t)) out.push(issue(sec, 'tip', 'Singular: “and” may hide two requirements. Split it if each half could pass or fail alone.', ref))
  if (design) {
    const d = DESIGN.exec(t)
    if (d) out.push(issue(sec, 'warn', `Free of design: “${d[0]}” says how. State the need behind it.`, ref))
  }
  if (shall && !/\b(shall|must)\b/i.test(t)) out.push(issue(sec, 'tip', 'Write it as “The system shall…”, or “When [event], the system shall [response]”.', ref))
  return out
}

// ── Traceability ────────────────────────────────────────────────────────────
// For each objective: the needs that serve it, the product requirements that trace to those
// needs (or to the objective), the stories behind those, and how many scenarios test them.
export function traceability(doc) {
  const needs = doc.brd.needs.filter(r => !blank(r.text)).map(r => ({ id: idOf('needs', r), row: r, links: parseLinks(r.serves) }))
  const frs = doc.prd.functional.filter(r => !blank(r.text)).map(r => ({ id: idOf('functional', r), row: r, links: parseLinks(r.traces), stories: parseLinks(r.story) }))
  const stories = doc.prd.stories.filter(s => !blank(storyText(s))).map(s => ({ id: idOf('stories', s), row: s, links: parseLinks(s.traces) }))
  const storyById = new Map(stories.map(s => [s.id, s]))
  const scenarios = s => (s?.row.scenarios || []).filter(sc => !blank(sc.then)).length

  const rows = doc.brd.objectives.filter(o => !blank(o.text)).map(o => {
    const id = idOf('objectives', o)
    const ns = needs.filter(n => n.links.includes(id))
    const needIds = new Set(ns.map(n => n.id))
    const fs = frs.filter(f => f.links.includes(id) || f.links.some(l => needIds.has(l)))
    const ss = [...new Set(fs.flatMap(f => f.stories))].map(sid => storyById.get(sid)).filter(Boolean)
    return { id, text: o.text, needs: ns, frs: fs, stories: ss, tests: ss.reduce((n, s) => n + scenarios(s), 0) }
  })

  const objectiveIds = new Set(rows.map(r => r.id))
  const needIds = new Set(needs.map(n => n.id))
  const tracedNeeds = new Set(frs.flatMap(f => f.links))
  const usedStories = new Set(frs.flatMap(f => f.stories))
  return {
    rows,
    // Gaps: work that is missing.
    gaps: {
      objectives: rows.filter(r => !r.needs.length && !r.frs.length).map(r => r.id),
      needs: needs.filter(n => n.row.priority !== 'Won’t' && !tracedNeeds.has(n.id)).map(n => n.id),
      untested: frs.filter(f => f.row.priority === 'Must' && !f.stories.some(sid => scenarios(storyById.get(sid)))).map(f => f.id),
    },
    // Orphans: work that serves nothing.
    orphans: {
      needs: needs.filter(n => !n.links.some(l => objectiveIds.has(l))).map(n => n.id),
      frs: frs.filter(f => !f.links.some(l => needIds.has(l) || objectiveIds.has(l) || l.startsWith('RULE-'))).map(f => f.id),
      stories: stories.filter(s => !usedStories.has(s.id)).map(s => s.id),
    },
  }
}

// ── All checks ──────────────────────────────────────────────────────────────
export function checkDoc(doc) {
  const out = []
  const { header: h, brd: b, prd: p } = doc
  const known = new Set(linkTargets(doc).map(t => t.id))
  const unknownLinks = (sec, ref, v) => {
    const bad = parseLinks(v).filter(id => !known.has(id))
    if (bad.length) out.push(issue(sec, 'warn', `Links to ${bad.join(', ')}, which ${bad.length > 1 ? 'are' : 'is'} not in the document.`, ref))
  }

  // 0.1
  if (blank(h.title)) out.push(issue('0.1', 'warn', 'Give the document a title.'))
  if (blank(h.owner) || blank(h.approver)) out.push(issue('0.1', 'warn', 'Name one owner and one approver, so readers can tell a draft from a decision.'))
  if (/,|\band\b|\//.test(h.approver)) out.push(issue('0.1', 'tip', 'Several approvers usually means nobody decides. Name the one who has the final say.'))

  // 0.2
  if (!doc.stakeholders.some(s => !blank(s.name))) out.push(issue('0.2', 'warn', 'List the stakeholders: everyone who affects the project or is affected by it.'))
  else {
    if (!doc.stakeholders.some(s => s.raci === 'A')) out.push(issue('0.2', 'tip', 'Mark one stakeholder Accountable (A) for signing off the scope.'))
    if (doc.stakeholders.filter(s => s.raci === 'A').length > 1) out.push(issue('0.2', 'warn', 'More than one stakeholder is Accountable. One person decides.'))
    if (!doc.stakeholders.some(s => /fund|pay|owner|director|sponsor/i.test(`${s.type} ${s.name} ${s.goal}`))) out.push(issue('0.2', 'tip', 'Who pays for this, or approves it? Funders count as stakeholders too.'))
  }

  // B1
  const sum = b.summary
  const missing = ['problem', 'proposal', 'cost', 'benefit', 'decision'].filter(k => blank(sum[k]))
  if (missing.length && missing.length < 5) out.push(issue('B1', 'warn', `The summary has no ${missing.join(', ')}. An approver who reads only this needs all five.`))
  if (missing.length === 5) out.push(issue('B1', 'tip', 'Write the summary last, once the rest is filled in.'))

  // B2
  if (blank(b.problem.pain)) out.push(issue('B2', 'warn', 'Measure the pain: how often it goes wrong and what it costs. If there is no number yet, say how you will get one.'))
  else if (!hasNumber(b.problem.pain) && !/measure|count|log|sample|survey/i.test(b.problem.pain)) out.push(issue('B2', 'tip', 'The pain has no number. Add one, or how you will measure it.'))
  if (/\b(we don.?t have|there is no|lack of|need an?|no (app|system|software|tool))\b/i.test(b.problem.cause)) out.push(issue('B2', 'warn', 'The cause reads like a missing feature, which is a solution in disguise. What goes wrong because of it?'))

  // B3
  const objectives = b.objectives.filter(o => !blank(o.text))
  if (!objectives.length) out.push(issue('B3', 'warn', 'Add at least one business objective. Every requirement traces to one.'))
  for (const o of objectives) {
    const id = idOf('objectives', o)
    const gaps = [['baseline', o.baseline], ['target', o.target], ['date', o.by], ['source', o.source]].filter(([, v]) => blank(v)).map(([k]) => k)
    if (gaps.length) out.push(issue('B3', 'warn', `${id} has no ${gaps.join(', ')}. A SMART objective has all four.`, id))
    if (ACTIVITY.test(o.text)) out.push(issue('B3', 'warn', `${id} is an activity, not an outcome. What number moves if it works?`, id))
  }

  // B4
  if (!b.scopeIn.some(r => !blank(r.text))) out.push(issue('B4', 'warn', 'List what is in scope.'))
  if (!b.scopeOut.some(r => !blank(r.text))) out.push(issue('B4', 'warn', 'The out-of-scope list is empty. It is your main defense against scope creep.'))
  b.scopeOut.filter(r => !blank(r.text) && blank(r.why)).forEach(r => out.push(issue('B4', 'tip', `Say why “${r.text}” is out of scope.`)))

  // B5
  const needs = b.needs.filter(r => !blank(r.text))
  if (!needs.length) out.push(issue('B5', 'warn', 'Add the business and stakeholder requirements.'))
  for (const r of needs) {
    const id = idOf('needs', r)
    out.push(...wording('B5', id, r.text, { design: true }))
    if (blank(r.priority)) out.push(issue('B5', 'tip', `Give ${id} a priority.`, id))
    if (!parseLinks(r.serves).some(l => l.startsWith('BO-'))) out.push(issue('B5', 'warn', `${id} serves no objective (BO). Which objective suffers if you delete it?`, id))
    unknownLinks('B5', id, r.serves)
    if (r.kind === 'SR' && blank(r.stakeholder)) out.push(issue('B5', 'tip', `${id} is a stakeholder requirement: name the stakeholder.`, id))
  }

  // B6
  for (const r of b.rules.filter(r => !blank(r.text))) {
    const id = idOf('rules', r)
    if (blank(r.owner)) out.push(issue('B6', 'tip', `Who can change ${id}? Name its owner.`, id))
  }
  if (!b.rules.some(r => !blank(r.text))) out.push(issue('B6', 'tip', 'Listen for always, never, only, at most and each: those are rules. Unwritten rules become defects.'))

  // B7
  for (const r of b.transition.filter(r => !blank(r.text))) if (blank(r.done)) out.push(issue('B7', 'warn', `${idOf('transition', r)} has no “done when”.`, idOf('transition', r)))
  if (!b.transition.some(r => !blank(r.text))) out.push(issue('B7', 'tip', 'What must happen once, only because you are changing? Data, training, parallel running, cutover, fallback.'))

  // B8
  for (const r of b.raid.filter(r => !blank(r.text))) {
    if (blank(r.owner)) out.push(issue('B8', 'warn', `“${r.text}” has no owner. A risk with no owner is only a worry.`))
    if (r.type === 'Risk' && (blank(r.likelihood) || blank(r.impact))) out.push(issue('B8', 'tip', `Rate the likelihood and impact of “${r.text}”.`))
    if (r.type === 'Risk' && blank(r.response)) out.push(issue('B8', 'warn', `“${r.text}” has no response.`))
  }

  // B9
  const options = b.options.filter(o => !blank(o.name))
  if (options.length && !options.some(o => /do nothing|status quo|no change/i.test(o.name))) out.push(issue('B9', 'warn', 'Include “do nothing” as an option. Approvers fund a choice, not a single idea.'))
  if (options.length && blank(b.costNote)) out.push(issue('B9', 'tip', 'Show how you got each number, and include ongoing costs such as hosting and support.'))

  // P1
  if (blank(p.overview)) out.push(issue('P1', 'warn', 'Explain the product to a new developer in three sentences.'))
  if (!parseLinks(p.serves).some(l => l.startsWith('BO-')) && objectives.length) out.push(issue('P1', 'tip', 'Say which business objectives (BO) the product serves.'))

  // P2
  const personas = p.personas.filter(x => !blank(x.name))
  if (!personas.length) out.push(issue('P2', 'warn', 'Describe the people who use the product. “The user” hides conflicting needs.'))
  else if (personas.filter(x => x.primary === 'Yes').length !== 1) out.push(issue('P2', 'tip', 'Name exactly one primary persona: whose need wins when two conflict.'))
  personas.filter(x => blank(x.job)).forEach(x => out.push(issue('P2', 'warn', `${x.name} has no job to be done. A persona is built around a task.`)))

  // P3
  const metrics = p.metrics.filter(m => !blank(m.metric))
  if (!metrics.some(m => m.kind === 'Main')) out.push(issue('P3', 'warn', 'Pick one main metric.'))
  if (metrics.filter(m => m.kind === 'Main').length > 1) out.push(issue('P3', 'tip', 'More than one main metric. Choose the one that shows the release worked.'))
  if (metrics.length && !metrics.some(m => m.kind === 'Guardrail')) out.push(issue('P3', 'tip', 'Add a guardrail: a number that must not get worse.'))
  if (!p.nonGoals.some(r => !blank(r.text))) out.push(issue('P3', 'warn', 'List the non-goals. They end arguments early.'))
  metrics.filter(m => /\b(features?|page ?views|downloads|tickets closed)\b/i.test(m.metric)).forEach(m => out.push(issue('P3', 'tip', `“${m.metric}” counts output, not behavior.`)))

  // P4
  const stories = p.stories.filter(s => !blank(storyText(s)))
  if (!stories.length) out.push(issue('P4', 'warn', 'Write the user stories, with acceptance criteria.'))
  for (const s of stories) {
    const id = idOf('stories', s)
    if (blank(s.role) || blank(s.action) || blank(s.benefit)) out.push(issue('P4', 'warn', `${id} needs all three parts: role, action and benefit.`, id))
    const sc = (s.scenarios || []).filter(x => !blank(x.then))
    if (!sc.length) out.push(issue('P4', 'warn', `${id} has no scenario with a Then. The criteria become your tests.`, id))
    else if (sc.length < 2) out.push(issue('P4', 'tip', `${id} has one scenario. Cover the limits and the errors too.`, id))
    ;(s.scenarios || []).filter(x => !blank(x.name) && (blank(x.given) || blank(x.when) || blank(x.then))).forEach(x => out.push(issue('P4', 'tip', `${id}, “${x.name}”: fill in Given, When and Then.`, id)))
    unknownLinks('P4', id, s.traces)
  }

  // P5
  const frs = p.functional.filter(r => !blank(r.text))
  if (!frs.length) out.push(issue('P5', 'warn', 'List the functional requirements.'))
  for (const r of frs) {
    const id = idOf('functional', r)
    out.push(...wording('P5', id, r.text, { shall: true }))
    if (blank(r.priority)) out.push(issue('P5', 'tip', `Give ${id} a priority.`, id))
    if (blank(r.traces)) out.push(issue('P5', 'warn', `${id} traces to nothing. Name the need, rule or objective behind it.`, id))
    unknownLinks('P5', id, r.traces)
    unknownLinks('P5', id, r.story)
  }
  const ranked = frs.filter(r => r.priority && r.priority !== 'Won’t')
  const musts = ranked.filter(r => r.priority === 'Must').length
  if (ranked.length >= 4 && musts / ranked.length > 0.6) out.push(issue('P5', 'tip', `${musts} of ${ranked.length} are Musts. Keep Musts to about 60% of the effort: which could you drop and still launch?`))

  // P6
  for (const r of p.nfr) {
    if (blank(r.text)) { out.push(issue('P6', 'warn', `${r.characteristic}: give a number and a test, or write “Not applicable” and why.`)); continue }
    if (NA.test(r.text)) { if (r.text.trim().length < 18) out.push(issue('P6', 'tip', `${r.characteristic}: say why it does not apply.`)); continue }
    out.push(...wording('P6', r.characteristic, r.text).filter(x => x.level === 'warn'))
    if (blank(r.test)) out.push(issue('P6', 'warn', `${r.characteristic}: how will you test it?`))
  }

  // P7
  if (!p.flows.some(f => !blank(f.name))) out.push(issue('P7', 'tip', 'Draft one flow for each main job. A flow exposes missing steps that a list hides.'))
  p.flows.filter(f => !blank(f.name) && blank(f.failure)).forEach(f => out.push(issue('P7', 'warn', `“${f.name}”: what does the user see when it fails, or there is nothing to show?`)))

  // P8
  p.releases.filter(r => !blank(r.name) && blank(r.ready)).forEach(r => out.push(issue('P8', 'warn', `${r.name} has no exit test (“ready when”).`)))
  p.questions.filter(q => !blank(q.text) && blank(q.answer) && (blank(q.owner) || blank(q.by))).forEach(q => out.push(issue('P8', 'warn', `“${q.text}” needs an owner and a date.`)))

  // M1-M4: the UML models
  out.push(...modelChecks(doc))
  doc.models.sequences.forEach(m => unknownLinks('M3', m.name, m.story))

  // Q2: traceability
  const t = traceability(doc)
  if (t.gaps.objectives.length) out.push(issue('Q2', 'warn', `Gap: ${t.gaps.objectives.join(', ')} ${t.gaps.objectives.length > 1 ? 'have' : 'has'} nothing serving ${t.gaps.objectives.length > 1 ? 'them' : 'it'}.`))
  if (t.gaps.needs.length) out.push(issue('Q2', 'warn', `Gap: no product requirement traces to ${t.gaps.needs.join(', ')}.`))
  if (t.gaps.untested.length) out.push(issue('Q2', 'warn', `Gap: Must ${t.gaps.untested.join(', ')} ${t.gaps.untested.length > 1 ? 'have' : 'has'} no story with a scenario to test ${t.gaps.untested.length > 1 ? 'them' : 'it'}.`))
  if (t.orphans.needs.length) out.push(issue('Q2', 'tip', `Orphan: ${t.orphans.needs.join(', ')} serve${t.orphans.needs.length > 1 ? '' : 's'} no objective.`))
  if (t.orphans.frs.length) out.push(issue('Q2', 'tip', `Orphan: ${t.orphans.frs.join(', ')} trace${t.orphans.frs.length > 1 ? '' : 's'} to no need, rule or objective.`))
  if (t.orphans.stories.length) out.push(issue('Q2', 'tip', `Orphan: no requirement names ${t.orphans.stories.join(', ')}.`))

  // Q3
  if (!doc.approvals.some(a => a.decision && a.decision !== 'Pending')) out.push(issue('Q3', 'tip', 'Record each decision with a name and date. Sign-off by email silence is not sign-off.'))

  return out
}

// Checks grouped by section id.
export function checksBySection(doc) {
  const out = {}
  for (const c of checkDoc(doc)) (out[c.sec] ||= []).push(c)
  return out
}
