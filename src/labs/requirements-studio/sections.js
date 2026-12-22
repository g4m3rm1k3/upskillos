// The document's sections in writing order, and the form each one shows. The forms are data:
// Form.jsx draws them, so a section changes here, not in the component.
import guideText from './guide.md?raw'

const HML = ['', 'H', 'M', 'L']
const MOSCOW = ['', 'Must', 'Should', 'Could', 'Won’t']
// Schema Studio's rule types and enforcement points, so a rule reads the same in both studios.
const RULE_TYPES = ['', 'Validation', 'Uniqueness', 'Mandatory one-to-many', 'Optional one-to-many', 'Many-to-many', 'One-to-one', 'Business process', 'Security']
const RULE_WHERE = ['', 'Application', 'CHECK constraint', 'Foreign key', 'NOT NULL', 'UNIQUE constraint', 'Primary key', 'Trigger', 'Report or manual check']

export const PARTS = [
  { id: '0', title: 'Start', sub: 'Both documents' },
  { id: 'B', title: 'BRD', sub: 'Why, and is it worth it?' },
  { id: 'P', title: 'PRD', sub: 'What we build, and how we know' },
  { id: 'M', title: 'UML', sub: 'The words, drawn' },
  { id: 'Q', title: 'Review', sub: 'Quality, tracing, sign-off' },
]

export const SECTIONS = [
  { id: '0.1', part: '0', title: 'Header and document control', fields: [
    { kind: 'row', fields: [
      { kind: 'text', path: 'header.title', label: 'Title', placeholder: 'Pinecrest lending system' },
      { kind: 'text', path: 'header.version', label: 'Version', width: 90 },
      { kind: 'text', path: 'header.status', label: 'Status', options: ['Draft', 'In review', 'Approved', 'Baselined'], width: 130 },
    ] },
    { kind: 'row', fields: [
      { kind: 'text', path: 'header.owner', label: 'Owner (one person)', placeholder: 'Project lead' },
      { kind: 'text', path: 'header.approver', label: 'Final approver (one person)', placeholder: 'Library director' },
      { kind: 'text', path: 'header.date', label: 'Date', type: 'date', width: 160 },
    ] },
    { kind: 'row', fields: [
      { kind: 'text', path: 'header.related', label: 'Related documents', placeholder: 'PRD, database design' },
      { kind: 'text', path: 'header.team', label: 'Team (PRD)', placeholder: 'Who builds and tests it' },
    ] },
    { kind: 'grid', path: 'revisions', label: 'Change log', add: 'Add a version', cols: [
      { key: 'version', label: 'Version', width: 80 }, { key: 'date', label: 'Date', width: 120 }, { key: 'by', label: 'By', width: 140 }, { key: 'change', label: 'What changed' }] },
  ] },
  { id: '0.2', part: '0', title: 'Stakeholders', fields: [
    { kind: 'grid', path: 'stakeholders', label: 'Stakeholders', add: 'Add a stakeholder', cols: [
      { key: 'name', label: 'Stakeholder', width: 160 },
      { key: 'type', label: 'Type', options: ['', 'owner', 'user', 'funder', 'maintainer', 'indirect'], other: true, width: 110 },
      { key: 'goal', label: 'Goal' },
      { key: 'power', label: 'Power', options: HML, width: 64 },
      { key: 'interest', label: 'Interest', options: HML, width: 64 },
      { key: 'raci', label: 'RACI', options: ['', 'R', 'A', 'C', 'I'], width: 64, title: 'Responsible, Accountable, Consulted or Informed, for signing off the scope' },
      { key: 'contact', label: 'How I will hear from them', width: 170 }] },
  ] },
  { id: '0.3', part: '0', title: 'Glossary', fields: [
    { kind: 'grid', path: 'glossary', label: 'Terms', add: 'Add a term', cols: [
      { key: 'term', label: 'Term', width: 160, linked: true }, { key: 'meaning', label: 'What it means here' }, { key: 'aka', label: 'Also called', width: 160 }] },
  ] },

  { id: 'B1', part: 'B', title: 'Executive summary', hint: 'Write this last. One sentence each.', fields: [
    { kind: 'area', path: 'brd.summary.decision', label: 'Decision needed, and by when', rows: 2, placeholder: 'We ask the director to approve … by January 29, 2027.' },
    { kind: 'area', path: 'brd.summary.problem', label: 'Problem', rows: 2 },
    { kind: 'area', path: 'brd.summary.proposal', label: 'Proposal', rows: 2 },
    { kind: 'row', fields: [
      { kind: 'area', path: 'brd.summary.cost', label: 'Cost', rows: 2 },
      { kind: 'area', path: 'brd.summary.benefit', label: 'Benefit', rows: 2 },
    ] },
  ] },
  { id: 'B2', part: 'B', title: 'Problem and current state', fields: [
    { kind: 'area', path: 'brd.problem.today', label: 'Today’s process', rows: 3 },
    { kind: 'area', path: 'brd.problem.pain', label: 'Measured pain (or how you will measure it)', rows: 3, placeholder: 'About 14% of loans are overdue…' },
    { kind: 'area', path: 'brd.problem.cause', label: 'Root cause (not a missing feature)', rows: 2 },
  ] },
  { id: 'B3', part: 'B', title: 'Business objectives', fields: [
    { kind: 'area', path: 'brd.purpose', label: 'Purpose, in one sentence', rows: 2 },
    { kind: 'grid', path: 'brd.objectives', numbered: 'objectives', label: 'Objectives (SMART)', add: 'Add an objective', cols: [
      { key: 'text', label: 'Objective (an outcome)' }, { key: 'baseline', label: 'Baseline', width: 90 }, { key: 'target', label: 'Target', width: 100 },
      { key: 'by', label: 'By when', width: 130 }, { key: 'source', label: 'Measured from', width: 120 },
      { key: 'objectives', label: 'Success measures', lines: true, width: 170, title: 'One per line. Schema Studio calls these objectives.' }] },
  ] },
  { id: 'B4', part: 'B', title: 'Scope', fields: [
    { kind: 'grid', path: 'brd.scopeIn', label: 'In scope', add: 'Add', cols: [{ key: 'text', label: 'In scope' }] },
    { kind: 'grid', path: 'brd.scopeOut', label: 'Out of scope, and why', add: 'Add', cols: [{ key: 'text', label: 'Out of scope' }, { key: 'why', label: 'Why' }] },
  ] },
  { id: 'B5', part: 'B', title: 'Business and stakeholder requirements', fields: [
    { kind: 'grid', path: 'brd.needs', numbered: 'needs', label: 'Requirements', add: 'Add a requirement', seed: { kind: 'SR', type: 'F' }, cols: [
      { key: 'kind', label: 'BR / SR', options: ['BR', 'SR'], width: 70, title: 'BR: the business needs. SR: a stakeholder needs.' },
      { key: 'text', label: 'The business needs to… / [Role] needs to…' },
      { key: 'stakeholder', label: 'Stakeholder', pick: 'stakeholders', width: 140 },
      { key: 'priority', label: 'Priority', options: MOSCOW, width: 90 },
      { key: 'serves', label: 'Serves', link: 'BO', width: 110 },
      { key: 'check', label: 'Check that proves it', width: 170 }] },
  ] },
  { id: 'B6', part: 'B', title: 'Business rules and processes', fields: [
    { kind: 'grid', path: 'brd.rules', numbered: 'rules', label: 'Rules', add: 'Add a rule', cols: [
      { key: 'text', label: 'Rule (always true, whatever the software)', auto: true }, { key: 'type', label: 'Type', options: RULE_TYPES, other: true, width: 150 },
      { key: 'where', label: 'Enforced where', options: RULE_WHERE, other: true, width: 150 }, { key: 'owner', label: 'Owner (can change it)', width: 140 }] },
    { kind: 'grid', path: 'brd.processes', label: 'Future process', add: 'Add a process', cols: [
      { key: 'name', label: 'Process', width: 180 }, { key: 'steps', label: 'Steps, one per line', steps: true }] },
  ] },
  { id: 'B7', part: 'B', title: 'Transition requirements', fields: [
    { kind: 'grid', path: 'brd.transition', numbered: 'transition', label: 'Transition', add: 'Add a requirement', cols: [
      { key: 'text', label: 'Requirement (data, training, parallel running, cutover, fallback)' }, { key: 'done', label: 'Done when' }] },
  ] },
  { id: 'B8', part: 'B', title: 'Assumptions, constraints, dependencies, risks', fields: [
    { kind: 'grid', path: 'brd.raid', label: 'Items', add: 'Add an item', seed: { type: 'Risk' }, cols: [
      { key: 'type', label: 'Type', options: ['Assumption', 'Constraint', 'Dependency', 'Risk'], width: 120 }, { key: 'text', label: 'Statement' },
      { key: 'likelihood', label: 'Likelihood', options: HML, width: 64 }, { key: 'impact', label: 'Impact', options: HML, width: 64 },
      { key: 'owner', label: 'Owner', width: 130 }, { key: 'response', label: 'Response' }] },
  ] },
  { id: 'B9', part: 'B', title: 'Options and cost-benefit', fields: [
    { kind: 'grid', path: 'brd.options', label: 'Options, over the same period', add: 'Add an option', cols: [
      { key: 'name', label: 'Option (include do nothing)' }, { key: 'cost', label: 'Cost', width: 90 }, { key: 'benefit', label: 'Benefit', width: 90 },
      { key: 'net', label: 'Net', width: 90 }, { key: 'note', label: 'Note', width: 150 }, { key: 'chosen', label: 'Chosen', options: ['', 'Yes'], width: 74 }] },
    { kind: 'area', path: 'brd.costNote', label: 'Recommendation, and how the numbers were calculated', rows: 3 },
  ] },

  { id: 'P1', part: 'P', title: 'Overview and problem', fields: [
    { kind: 'area', path: 'prd.overview', label: 'Who has what problem, and why now (three sentences)', rows: 4 },
    { kind: 'text', path: 'prd.serves', label: 'Serves (business objectives)', link: 'BO', placeholder: 'BO-01, BO-02' },
  ] },
  { id: 'P2', part: 'P', title: 'Users and personas', fields: [
    { kind: 'grid', path: 'prd.personas', label: 'Personas', add: 'Add a persona', cols: [
      { key: 'name', label: 'Persona', width: 150 }, { key: 'primary', label: 'Primary', options: ['', 'Yes'], width: 74 }, { key: 'context', label: 'Context' },
      { key: 'job', label: 'Job to be done' }, { key: 'pain', label: 'Pain today' }, { key: 'evidence', label: 'Evidence', options: ['', 'Interview', 'Observation', 'Data', 'Guess'], width: 110 }] },
  ] },
  { id: 'P3', part: 'P', title: 'Goals, non-goals and metrics', fields: [
    { kind: 'grid', path: 'prd.metrics', label: 'Metrics', add: 'Add a metric', seed: { kind: 'Supporting' }, cols: [
      { key: 'kind', label: 'Kind', options: ['Main', 'Supporting', 'Guardrail'], width: 110 }, { key: 'metric', label: 'Metric' },
      { key: 'baseline', label: 'Baseline', width: 100 }, { key: 'target', label: 'Target', width: 140 }, { key: 'by', label: 'By when', width: 140 }] },
    { kind: 'grid', path: 'prd.nonGoals', label: 'Non-goals for this release', add: 'Add a non-goal', cols: [{ key: 'text', label: 'Non-goal' }, { key: 'why', label: 'Why not now' }] },
  ] },
  { id: 'P4', part: 'P', title: 'User stories and acceptance criteria', fields: [{ kind: 'stories' }] },
  { id: 'P5', part: 'P', title: 'Functional requirements', fields: [
    { kind: 'grid', path: 'prd.functional', numbered: 'functional', label: 'Requirements', add: 'Add a requirement', cols: [
      { key: 'text', label: 'The system shall… / When [event], the system shall…' }, { key: 'priority', label: 'Priority', options: MOSCOW, width: 90 },
      { key: 'traces', label: 'Traces to', link: 'BR SR RULE BO', width: 130 }, { key: 'story', label: 'Story', link: 'US', width: 90 }] },
  ] },
  { id: 'P6', part: 'P', title: 'Non-functional requirements', fields: [
    { kind: 'grid', path: 'prd.nfr', fixed: true, label: 'The nine ISO/IEC 25010 characteristics', cols: [
      { key: 'characteristic', label: 'Characteristic', readOnly: true, width: 200 }, { key: 'text', label: 'Requirement with a number, or “Not applicable: why”' }, { key: 'test', label: 'How to test', width: 200 }] },
  ] },
  { id: 'P7', part: 'P', title: 'Experience and flows', fields: [
    { kind: 'grid', path: 'prd.flows', label: 'Flows', add: 'Add a flow', cols: [
      { key: 'name', label: 'Main job', width: 170 }, { key: 'steps', label: 'Steps (a → b → c)', area: true }, { key: 'failure', label: 'When it fails, or there is nothing to show', area: true }] },
  ] },
  { id: 'P8', part: 'P', title: 'Release plan and open questions', fields: [
    { kind: 'grid', path: 'prd.releases', label: 'Releases', add: 'Add a release', cols: [
      { key: 'name', label: 'Release', width: 170 }, { key: 'contents', label: 'Contents (FR IDs)' }, { key: 'date', label: 'Target date', width: 120 }, { key: 'ready', label: 'Ready when' }] },
    { kind: 'grid', path: 'prd.questions', label: 'Open questions', add: 'Add a question', cols: [
      { key: 'text', label: 'Question' }, { key: 'owner', label: 'Owner', width: 130 }, { key: 'by', label: 'Needed by', width: 130 }, { key: 'answer', label: 'Answer (once decided)' }] },
  ] },

  { id: 'M1', part: 'M', title: 'Use case diagram', hint: 'Actors are stakeholders (0.2); use cases are stories (P4). Edit either here or there.', fields: [{ kind: 'usecases' }] },
  { id: 'M2', part: 'M', title: 'Activity diagrams', hint: 'Each is a future process (B6) or a flow (P7). Edit either here or there.', fields: [{ kind: 'activities' }] },
  { id: 'M3', part: 'M', title: 'Sequence diagrams', fields: [{ kind: 'sequences' }] },
  { id: 'M4', part: 'M', title: 'State machines', fields: [{ kind: 'states' }] },

  { id: 'Q1', part: 'Q', title: 'Quality checks', fields: [{ kind: 'checks' }] },
  { id: 'Q2', part: 'Q', title: 'Traceability', fields: [{ kind: 'trace' }] },
  { id: 'Q3', part: 'Q', title: 'Review and sign-off', fields: [
    { kind: 'grid', path: 'approvals', label: 'Decisions', add: 'Add a decision', cols: [
      { key: 'name', label: 'Name', width: 170 }, { key: 'role', label: 'Role', width: 150 },
      { key: 'decision', label: 'Decision', options: ['', 'Pending', 'Approved', 'Approved with changes', 'Rejected'], width: 190 }, { key: 'date', label: 'Date', width: 130 }] },
  ] },
]

export const sectionById = id => SECTIONS.find(s => s.id === id)

// ── The guide, split into each section's help ───────────────────────────────
export function parseGuide(md) {
  const out = {}
  let key = null
  const H3 = { 'Test each requirement': 'Q1', Traceability: 'Q2', 'Review and sign-off': 'Q3', 'Reusing this with an AI agent': 'agent' }
  const H2 = { 'How to use this guide': 'intro', 'The running example': 'example', Sources: 'sources' }
  for (const line of md.split('\n')) {
    let m
    if (/^# /.test(line)) continue
    if ((m = /^## (.+)$/.exec(line))) key = H2[m[1]] ?? (/^Part (\d)/.exec(m[1]) ? `part${'BPMQ'[+/^Part (\d)/.exec(m[1])[1] - 1]}` : key)
    else if ((m = /^### (0\.\d) /.exec(line)) || (m = /^### ([BPM]\d)\. /.exec(line))) key = m[1]
    else if ((m = /^### (.+)$/.exec(line)) && H3[m[1]]) key = H3[m[1]]
    if (key) out[key] = `${out[key] ?? ''}${line}\n`
  }
  return out
}
export const GUIDE = parseGuide(guideText)
