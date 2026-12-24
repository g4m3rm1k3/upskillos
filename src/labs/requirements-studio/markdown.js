// The documents, written from the project as Markdown: the BRD, the PRD, and the agent brief
// (the parts of both that a developer or a coding agent builds from, with the instructions
// that make them build to it). Only what was filled in is written: an empty row, column,
// field or section is left out. The headings follow the guide's templates.
import { blank, idOf, storyText } from './model.js'
import { traceability } from './checks.js'
import { activities, activityMermaid, parseSequence, parseStates, sequenceMermaid, stateMermaid, useCaseMermaid } from './uml.js'

const cell = v => (Array.isArray(v) ? v.filter(Boolean).join('; ') : String(v ?? '')).replace(/\|/g, '\\|').replace(/\n+/g, ' ')
const mdRow = cells => `| ${cells.map(cell).join(' | ')} |`

// A Markdown table of the rows with something in them, and only the columns with something in
// them. cols: [{ label, get(row) }]. keep: the columns always shown (an ID column).
export function table(cols, rows) {
  const vals = rows.map(r => cols.map(c => c.get(r)))
  const kept = vals.filter(v => v.some((x, j) => !cols[j].id && !blank(x)))
  if (!kept.length) return ''
  const show = cols.map((c, j) => j).filter(j => kept.some(v => !blank(v[j])))
  return [mdRow(show.map(j => cols[j].label)), mdRow(show.map(() => '---')), ...kept.map(v => mdRow(show.map(j => v[j])))].join('\n')
}
const col = (label, key, extra = {}) => ({ label, get: typeof key === 'function' ? key : r => r[key], ...extra })

// A section: heading and body, or nothing when the body is empty.
const section = (heading, ...parts) => {
  const body = parts.filter(p => !blank(p)).join('\n\n')
  return body ? `## ${heading}\n\n${body}` : ''
}
const labelled = (label, v) => (blank(v) ? '' : `**${label}:** ${String(v).trim()}`)
const doc = parts => `${parts.filter(p => !blank(p)).join('\n\n')}\n`

function headerBlock(d, kind) {
  const h = d.header
  const name = String(h.title || '').trim() || 'Untitled project'
  const facts = [
    ['Version', [h.version, h.status].filter(Boolean).join(', ')], ['Owner', h.owner], ['Approver', h.approver], ['Date', h.date],
    ['Related documents', h.related], kind === 'PRD' && ['Team', h.team],
  ].filter(f => f && !blank(f[1]))
  const log = table([col('Version', 'version'), col('Date', 'date'), col('By', 'by'), col('What changed', 'change')], d.revisions)
  return [`# ${name}: ${kind === 'BRD' ? 'Business Requirements Document' : 'Product Requirements Document'}`,
    facts.length ? table([col('Field', 0), col('Value', 1)], facts) : '',
    log ? `**Change log**\n\n${log}` : ''].filter(Boolean).join('\n\n')
}

const stakeholderTable = d => table([col('Stakeholder', 'name'), col('Type', 'type'), col('Goal', 'goal'), col('Power', 'power'), col('Interest', 'interest'), col('RACI', 'raci'), col('Communication', 'contact')], d.stakeholders)
const glossaryTable = d => table([col('Term', 'term'), col('What it means here', 'meaning'), col('Also called', 'aka')], d.glossary)
const rulesTable = d => table([col('ID', r => idOf('rules', r), { id: true }), col('Rule', 'text'), col('Type', 'type'), col('Enforced by', 'where'), col('Owner', 'owner')], d.brd.rules)
const idCol = list => col('ID', r => idOf(list, r), { id: true })

// The future process as a list, then each process as its activity diagram.
function processesBlock(d) {
  const ps = d.brd.processes.filter(p => !blank(p.name))
  if (!ps.length) return ''
  const pictures = activities(d).filter(a => a.ref.kind === 'process' && a.steps.some(Boolean)).map(a => `### Future process: ${a.name}\n\n${mermaid(activityMermaid(a))}`)
  return [`**Future process**\n\n${ps.map(p => `- **${p.name}:** ${(p.steps || []).map(s => s.text).filter(Boolean).join(' → ')}`).join('\n')}`, ...pictures].join('\n\n')
}

export function brdMarkdown(d) {
  const b = d.brd
  const s = b.summary
  return doc([
    headerBlock(d, 'BRD'),
    section('1. Executive summary', [s.decision, s.problem, s.proposal, s.cost, s.benefit].filter(v => !blank(v)).map(v => String(v).trim()).join(' ')),
    section('2. Problem and current state', labelled('Today', b.problem.today), labelled('Measured pain', b.problem.pain), labelled('Root cause', b.problem.cause)),
    section('3. Stakeholders', stakeholderTable(d)),
    section('4. Business objectives', b.purpose,
      table([idCol('objectives'), col('Objective', 'text'), col('Baseline', 'baseline'), col('Target', 'target'), col('By when', 'by'), col('Measured from', 'source'), col('Success measures', 'objectives')], b.objectives)),
    section('5. Scope', table([col('In scope', 'text')], b.scopeIn), table([col('Out of scope', 'text'), col('Why', 'why')], b.scopeOut)),
    section('6. Business and stakeholder requirements',
      table([idCol('needs'), col('Requirement', 'text'), col('Stakeholder', 'stakeholder'), col('Priority', 'priority'), col('Serves', 'serves'), col('Acceptance check', 'check')],
        [...b.needs].sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'BR' ? -1 : 1)))),
    section('7. Business rules and future process', rulesTable(d), processesBlock(d)),
    section('8. Transition requirements', table([idCol('transition'), col('Requirement', 'text'), col('Done when', 'done')], b.transition)),
    section('9. Assumptions, constraints, dependencies and risks',
      table([col('Type', 'type'), col('Statement', 'text'), col('Likelihood/impact', r => [r.likelihood, r.impact].filter(Boolean).join('/')), col('Owner', 'owner'), col('Response', 'response')], b.raid)),
    section('10. Options and cost-benefit',
      table([col('Option', r => (r.chosen === 'Yes' ? `**${r.name}** (recommended)` : r.name)), col('Cost', 'cost'), col('Benefit', 'benefit'), col('Net', 'net'), col('Note', 'note')], b.options), b.costNote),
    section('11. Glossary', glossaryTable(d)),
    section('12. Approval', table([col('Name', 'name'), col('Role', 'role'), col('Decision', 'decision'), col('Date', 'date')], d.approvals)),
  ])
}

function scenarioText(sc) {
  const steps = (word, text) => String(text ?? '').split('\n').map(t => t.trim()).filter(Boolean).map((t, i) => `    ${i ? 'And' : word} ${t}`)
  return [`  Scenario: ${sc.name || 'Untitled'}`, ...steps('Given', sc.given), ...steps('When', sc.when), ...steps('Then', sc.then)].join('\n')
}

export function storiesBlock(d) {
  return d.prd.stories.filter(s => !blank(storyText(s))).map(s => {
    const meta = [s.priority, blank(s.traces) ? '' : `traces to ${s.traces}`].filter(Boolean).join(', ')
    const sc = (s.scenarios || []).filter(x => !blank(x.name) || !blank(x.then))
    return [`### ${idOf('stories', s)}${meta ? ` (${meta})` : ''}`, `*${storyText(s)}*`, sc.length ? `\`\`\`gherkin\n${sc.map(scenarioText).join('\n\n')}\n\`\`\`` : ''].filter(Boolean).join('\n\n')
  }).join('\n\n')
}

const functionalTable = d => table([idCol('functional'), col('Requirement', 'text'), col('Priority', 'priority'), col('Traces to', 'traces'), col('Story', 'story')], d.prd.functional)
const nfrTable = d => table([col('Characteristic', 'characteristic', { id: true }), col('Requirement', 'text'), col('Test', 'test')], d.prd.nfr)
const nonGoals = d => d.prd.nonGoals.filter(r => !blank(r.text)).map(r => `- ${r.text}${blank(r.why) ? '' : `: ${r.why}`}`).join('\n')
const questionsTable = d => table([col('Question', 'text'), col('Owner', 'owner'), col('Needed by', 'by'), col('Answer', 'answer')], d.prd.questions)

export function prdMarkdown(d) {
  const p = d.prd
  return doc([
    headerBlock(d, 'PRD'),
    section('1. Overview and problem', p.overview, labelled('Serves', p.serves)),
    section('2. Users and personas', table([col('Persona', r => (r.primary === 'Yes' ? `${r.name} (primary)` : r.name)), col('Context', 'context'), col('Job to be done', 'job'), col('Pain today', 'pain'), col('Evidence', 'evidence')], p.personas)),
    section('3. Goals, non-goals and metrics', table([col('Kind', 'kind'), col('Metric', 'metric'), col('Baseline', 'baseline'), col('Target', 'target'), col('By when', 'by')], p.metrics), nonGoals(d) ? `**Non-goals**\n\n${nonGoals(d)}` : ''),
    section('4. User stories and acceptance criteria', storiesBlock(d)),
    section('5. Functional requirements', functionalTable(d)),
    section('6. Non-functional requirements (ISO/IEC 25010)', nfrTable(d)),
    section('7. Experience and flows', p.flows.filter(f => !blank(f.name)).map(f => [`**${f.name}:** ${String(f.steps || '').trim()}`, blank(f.failure) ? '' : `*When it fails:* ${f.failure}`].filter(Boolean).join(' ')).join('\n\n')),
    section('8. Release plan', table([col('Release', 'name'), col('Contents', 'contents'), col('Target date', 'date'), col('Ready when', 'ready')], p.releases)),
    section('9. Assumptions and open questions', questionsTable(d)),
    section('10. UML models', umlBlock(d)),
    section('11. Traceability', traceTable(d)),
  ])
}

// The UML models as Mermaid blocks: GitHub draws them, and an agent reads them as text. The
// studio draws each one in its place (diagrams.jsx), in the Documents view, Word and HTML.
function mermaid(text) { return `\`\`\`mermaid\n${text}\n\`\`\`` }
export function umlBlock(d, { activity = true } = {}) {
  const parts = []
  const uc = useCaseMermaid(d)
  if (uc) parts.push(`### Use cases\n\n${mermaid(uc)}`)
  if (activity) for (const a of activities(d)) parts.push(`### Activity: ${a.name}\n\n${mermaid(activityMermaid(a))}`)
  d.models.sequences.forEach((m, i) => {
    if (!parseSequence(m.text).events.length) return
    parts.push(`### Sequence: ${m.name || `Sequence ${i + 1}`}${blank(m.story) ? '' : ` (${m.story})`}\n\n${mermaid(sequenceMermaid(m))}`)
  })
  d.models.states.forEach((m, i) => {
    if (!parseStates(m.text).transitions.length) return
    parts.push(`### State machine: ${m.name || `State machine ${i + 1}`}${blank(m.entity) ? '' : ` (${m.entity})`}\n\n${mermaid(stateMermaid(m))}`)
  })
  return parts.join('\n\n')
}

export function traceTable(d) {
  const t = traceability(d)
  return table([col('Objective', r => `${r.id} ${r.text}`), col('Business or stakeholder need', r => r.needs.map(n => n.id).join(', ')), col('Product requirement', r => r.frs.map(f => f.id).join(', ')), col('Story', r => r.stories.map(s => s.id).join(', ')), col('Scenarios', r => (r.stories.length ? String(r.tests) : ''))], t.rows)
}

// The brief to build from: goals, non-goals, rules, stories, requirements, quality targets and
// open questions, then the instructions from the guide's "Reusing this with an AI agent".
export function agentBrief(d) {
  const p = d.prd
  const name = String(d.header.title || '').trim() || 'Untitled project'
  const openQs = p.questions.filter(q => !blank(q.text) && blank(q.answer))
  const answered = p.questions.filter(q => !blank(q.text) && !blank(q.answer))
  return doc([
    `# Build brief: ${name}`,
    '*Generated from the BRD and PRD. Build to this; where it is silent or unclear, ask.*',
    section('Overview', p.overview),
    section('Goals', table([col('Kind', 'kind'), col('Metric', 'metric'), col('Target', 'target')], p.metrics)),
    section('Non-goals: do not build these', nonGoals(d)),
    section('Business rules: enforce every one', rulesTable(d)),
    section('User stories and acceptance criteria', storiesBlock(d)),
    section('Functional requirements', functionalTable(d)),
    section('Non-functional requirements', table([col('Characteristic', 'characteristic', { id: true }), col('Requirement', 'text'), col('Test', 'test')], p.nfr.filter(r => !blank(r.text)))),
    section('Models: build to these', umlBlock(d, { activity: false })),
    section('Decisions already made', table([col('Question', 'text'), col('Answer', 'answer')], answered)),
    section('Open questions: do not guess these', table([col('Question', 'text'), col('Owner', 'owner'), col('Needed by', 'by')], openQs)),
    section('Instructions', '```text\nImplement all Must requirements (FR IDs). Do not build non-goals.\nTurn each Given/When/Then scenario into an automated test.\nEnforce every RULE and say where you enforced it.\nIf something is ambiguous, list the question instead of guessing.\n```'),
  ])
}
