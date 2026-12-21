// The design document: a database requirements and design write-up. The parts only a person
// can answer (stakeholders, requirements, rules, decisions) come from the forms on the Docs tab
// (design.docData); the parts the design can answer (entities, keys, relationships, types, the
// rules the constraints enforce, the normalization proof, ERDs as images) are
// generated from the design every time, so they never go stale. Output is Markdown, which the
// Docs tab previews and exportDocx turns into Word.
import { analyzeTable, applySplit, dependencyGroups, relationships, splitTable } from './model.js'
import { crudMatrix, crudWords, mappingIssues, stepTouches } from './mapping.js'
import { validateDesign } from './validate.js'
import { stepSheets } from './NormalizeView.jsx'
import { safeFileName } from './exportPng.js'

const cell = v => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const row = cells => `| ${cells.map(cell).join(' | ')} |`
// A row with nothing typed in it (apart from its generated ID) is left out, and so is a table
// with no rows left: the document shows only what was filled in.
const emptyRow = cells => cells.every((v, i) => String(v ?? '').trim() === '' || (i === 0 && /^[A-Z]{1,2}-?\d+(\.\d+)?$/.test(String(v))))
// A Markdown table of the rows with something in them, and only the columns with something in
// them: an empty row or an empty column is left out of the report.
const table = (head, rows) => {
  const kept = rows.filter(r => !emptyRow(r))
  const cols = head.map((_, j) => j).filter(j => kept.some(r => !blank(r[j])))
  const pick = r => cols.map(j => r[j])
  return kept.length ? [row(pick(head)), row(cols.map(() => '---')), ...kept.map(r => row(pick(r)))].join('\n') : ''
}
const list = names => (!names.length ? '' : names.length === 1 ? names[0] : `(${names.join(', ')})`)

// The image files the document links to; the export renders exactly these.
export function docImages(design) {
  const names = design.tables.map(t => t.name)
  let final = design
  for (const t of design.tables) final = applySplit(final, t.id)
  const changed = design.tables.some(t => analyzeTable(t).issues.length && !t.keepForm)
  return {
    draft: 'images/erd_draft.png',
    final: changed ? 'images/erd_3nf.png' : 'images/erd_draft.png',
    finalDesign: changed ? final : null,
    deps: Object.fromEntries(design.tables.map(t => [t.name, stepSheets(t, names.filter(n => n !== t.name))
      .map(sh => ({ ...sh, path: `images/dependency/${safeFileName(t.name)}/${safeFileName(sh.name)}.png` }))])),
  }
}

// What each end of a relationship means, in words.
function childWords(r) {
  if (r.many) return r.fromColumn.fk?.childRequired ? 'one or many' : 'zero or many'
  return r.fromColumn.fk?.childRequired ? 'exactly one' : 'zero or one'
}
const parentWords = r => (r.optional ? 'zero or one' : 'exactly one')

export function mermaidErd(design) {
  const id = s => String(s).replace(/[^A-Za-z0-9_]/g, '_')
  const type = s => (String(s || 'TEXT').replace(/[^A-Za-z0-9]+/g, '_').replace(/_+$/, '') || 'TEXT')
  const lines = ['erDiagram']
  for (const t of design.tables) {
    lines.push(`  ${id(t.name)} {`)
    for (const c of t.columns) {
      const keys = [c.pk && 'PK', c.fk?.table && 'FK', c.unique && !c.pk && 'UK'].filter(Boolean).join(', ')
      lines.push(`    ${type(c.type)} ${id(c.name)}${keys ? ` ${keys}` : ''}`)
    }
    lines.push('  }')
  }
  for (const r of relationships(design)) {
    const left = r.optional ? '|o' : '||'
    const right = r.many ? (r.fromColumn.fk?.childRequired ? '|{' : 'o{') : (r.fromColumn.fk?.childRequired ? '||' : 'o|')
    lines.push(`  ${id(r.to.name)} ${left}--${right} ${id(r.from.name)} : "${r.fromColumn.name}"`)
  }
  return lines.join('\n')
}

// Rules the schema itself enforces, worded as business rules.
function enforcedRules(design) {
  const out = []
  for (const t of design.tables) {
    for (const c of t.columns) {
      if (c.check?.trim()) out.push([`${t.name}.${c.name} must satisfy ${c.check.trim()}`, 'Validation', `CHECK constraint on ${t.name}.${c.name}`])
      if (c.unique && !c.pk) out.push([`No two ${t.name} rows share a ${c.name}`, 'Uniqueness', `UNIQUE on ${t.name}.${c.name}`])
      if (c.fk?.table) {
        if (c.notNull || c.pk) out.push([`Every ${t.name} belongs to a ${c.fk.table}`, 'Relationship', `NOT NULL foreign key ${t.name}.${c.name}`])
        if (c.fk.onDelete) out.push([`Deleting a ${c.fk.table} ${c.fk.onDelete === 'CASCADE' ? 'deletes' : c.fk.onDelete === 'SET NULL' ? 'clears the link on' : 'is blocked while it has'} its ${t.name} rows`, 'Relationship', `ON DELETE ${c.fk.onDelete} on ${t.name}.${c.name}`])
        if (c.fk.childRequired) out.push([`Every ${c.fk.table} has at least one ${t.name}`, 'Relationship', 'Application or trigger (a foreign key can’t enforce “at least one”)'])
      }
    }
  }
  return out.map((r, i) => [`C-${String(i + 1).padStart(2, '0')}`, ...r])
}

function normalizationBlock(t, images) {
  const a = analyzeTable(t)
  const groups = dependencyGroups(t)
  const partial = a.issues.filter(i => i.verdict === 'part')
  const transitive = a.issues.filter(i => i.verdict === 'nonkey')
  const lines = [`#### ${t.name}`, '', `- Table: ${t.name}`, `- Primary key: ${a.key.length ? list(a.key) : 'none'}`]
  lines.push(`- Functional dependencies (determinant → dependents)${a.assumed ? ', assumed: the primary key determines every column' : ''}:`)
  for (const g of groups) lines.push(`  - ${list(g.from)} → ${g.to.join(', ')} (${g.kind})`)
  if (!groups.length) lines.push('  - None')
  // Each dependency diagram on its own line, centered in Word, with a caption under it.
  for (const sh of images.deps[t.name] || []) lines.push('', `![${sh.title}](${sh.path})`, '', `*Dependency diagram: ${sh.title}*`, '')
  lines.push(`- 1NF: ${a.form === 'none' ? 'No. There is no primary key, so no column identifies a row.' : `Yes. Each cell holds one value, and ${list(a.key)} identifies each row.`}`)
  if (a.form !== 'none') {
    const said = kind => groups.filter(g => g.kind === kind).map(g => `${list(g.from)} → ${g.to.join(', ')}`).join('; ')
    lines.push(`- 2NF: ${partial.length ? `No. Partial dependencies on part of the key ${list(a.key)}: ${said('partial')}.` : a.key.length > 1 ? 'Yes. Every non-key column depends on the whole key.' : 'Yes. The key is a single column, so no partial dependency is possible.'}`)
    lines.push(`- 3NF: ${transitive.length ? `No. Transitive dependencies through non-key columns: ${said('transitive')}.` : partial.length ? 'No. The table is not in 2NF, which 3NF requires.' : 'Yes. No non-key column depends on another non-key column.'}`)
  }
  if (a.intended) lines.push(`- Denormalized by design: kept in ${a.form}.`)
  else if (a.issues.length) {
    const parts = splitTable(t, [])
    lines.push(`- Split into: ${parts.map(p => `${p.name}(${p.columns.map(c => `${c.name}${c.pk ? ' PK' : ''}${c.fk ? ' FK' : ''}`).join(', ')})`).join('; ')}`)
  }
  return lines.join('\n')
}

export const pad2 = n => String(n).padStart(2, '0')
const blank = v => (v == null || String(v).trim() === '')
const orBlank = (v, hint = '____') => (blank(v) ? hint : String(v).trim())

// ── The document's data, as the forms edit it ───────────────────────────────
export function emptyDocData() {
  return {
    header: { name: '', version: '1.0', author: '', readers: '', inScope: '', outScope: '', assumptions: '', dbms: 'SQLite', scenario: '' },
    revisions: [],
    stakeholders: [],
    glossary: [],
    purpose: '',
    goals: [],
    requirements: [],
    roleAreas: [],
    roles: [],
    processes: [],
    rules: [],
    endResult: { description: '', questions: [], checklist: [] },
    candidates: [],
    decisions: [],
    trace: [],
    schemaGaps: '',
    gaps: '',
    notes: {},
    excludeTables: [],
    excludeSections: [],
    // Per table (GRIDS name): { labels: {key: heading}, hidden: [key], extra: [{key, label}] }
    columns: {},
  }
}

// The form tables whose columns the writer can rename, hide, and add to. label: the form's
// heading; doc: the document's heading when it differs. A renamed heading is used in both.
const HML = ['H', 'M', 'L']
// What kind of rule (1.3), and where it is enforced. Lists to choose from; "Other…" types your own.
export const RULE_TYPES = ['Mandatory one-to-many', 'Optional one-to-many', 'Many-to-many', 'One-to-one', 'Uniqueness', 'Validation', 'Business process', 'Security']
export const RULE_WHERE = ['Primary key', 'Foreign key', 'NOT NULL', 'UNIQUE constraint', 'CHECK constraint', 'Trigger', 'Application', 'Report or manual check']
export const GRIDS = {
  stakeholders: [{ key: 'name', label: 'Stakeholder' }, { key: 'type', label: 'Type' }, { key: 'goal', label: 'Goal' }, { key: 'data', label: 'What they do with the data', doc: 'Use of the data' },
    { key: 'power', label: 'Power', doc: 'Power H/M/L', options: HML, width: 70 }, { key: 'interest', label: 'Interest', doc: 'Interest H/M/L', options: HML, width: 70 }, { key: 'contact', label: 'How I will hear from them', doc: 'Communication' }],
  requirements: [{ key: 'type', label: 'F / NF', doc: 'Type', options: ['F', 'NF'], width: 70 }, { key: 'text', label: 'Requirement: [stakeholder] needs to ___ so that ___', doc: 'Requirement' },
    { key: 'stakeholder', label: 'Stakeholder', width: '14%', pick: 'stakeholders' }, { key: 'priority', label: 'Priority', options: ['Must', 'Should', 'Could', 'Won’t'], width: 90 }, { key: 'check', label: 'Check that proves it', doc: 'Acceptance check' }],
  rules: [{ key: 'text', label: 'Rule (always true or false)', doc: 'Rule' }, { key: 'type', label: 'Type', width: '18%', options: ['', ...RULE_TYPES], other: true },
    { key: 'where', label: 'Enforced where: constraint, trigger, or application', doc: 'Enforced by', width: '30%', options: ['', ...RULE_WHERE], other: true }],
  candidates: [{ key: 'candidate', label: 'Candidate' }, { key: 'decision', label: 'Decision', doc: 'Decision', options: ['Entity', 'Entity (junction)', 'Attribute', 'Left out', 'Entities'], width: 150 },
    { key: 'reason', label: 'Reason' }, { key: 'ref', label: 'Requirement or rule', doc: 'Traces to', width: '20%', link: true }],
  revisions: [{ key: 'version', label: 'Version', width: 80 }, { key: 'date', label: 'Date', width: 110 }, { key: 'by', label: 'By', width: '16%' }, { key: 'change', label: 'What changed' }],
  glossary: [{ key: 'term', label: 'Term', width: '20%' }, { key: 'meaning', label: 'What it means here' }, { key: 'aka', label: 'Also called', doc: 'Also called', width: '22%' }],
  decisions: [{ key: 'decision', label: 'Decision' }, { key: 'options', label: 'Options' }, { key: 'choice', label: 'Choice' }, { key: 'reason', label: 'Reason' }],
  trace: [{ key: 'item', label: 'Item (G, UR, BR, or Q)', doc: 'Item', width: '22%', link: true }, { key: 'how', label: 'How the design meets it', doc: 'How the design satisfies it' }, { key: 'where', label: 'Where: tables and columns', doc: 'Tables and columns' }],
}
// Columns whose cells pick a stakeholder from 0.2 (pick: 'stakeholders'): the names offered.
export const stakeholderNames = data => [...new Set(data.stakeholders.map(s => String(s.name ?? '').trim()).filter(Boolean))]

// The stakeholders list after an edit in 0.2: a renamed stakeholder is renamed in every
// stakeholder cell that named it (a rename to blank is ignored, so clearing a name to retype
// it keeps what it was).
export function withStakeholders(data, next) {
  const renames = new Map()
  if (data.stakeholders.length === next.length) {
    data.stakeholders.forEach((p, i) => {
      const a = String(p.name ?? '').trim()
      const b = String(next[i].name ?? '').trim()
      if (a && b && a !== b) renames.set(a, b)
    })
  }
  const out = { ...data, stakeholders: next }
  if (!renames.size) return out
  // Roles list who they are for.
  out.roles = data.roles.map(r => (Array.isArray(r.for) && r.for.some(n => renames.has(n)) ? { ...r, for: r.for.map(n => renames.get(n) ?? n) } : r))
  for (const name of Object.keys(GRIDS)) {
    const cols = allGridCols(data, name).filter(c => c.pick === 'stakeholders')
    if (!cols.length || name === 'stakeholders') continue
    out[name] = (data[name] || []).map(r => {
      let row = r
      for (const c of cols) { const v = String(r[c.key] ?? '').trim(); if (renames.has(v)) row = { ...row, [c.key]: renames.get(v) } }
      return row
    })
  }
  return out
}

// The section each form table is in.
export const GRID_SECTION = { revisions: '0.1', stakeholders: '0.2', glossary: '0.3', requirements: '1.2', rules: '1.3', candidates: '2.1', decisions: '4.1', trace: '4.2' }

// ── Links: cells that name goals, objectives, requirements, rules, and questions ──
// A link cell holds IDs ("UR-01, BR-03"). IDs are positions, so moving or deleting an item
// renumbers the links to it (relink). Only items with text in an included section are real.
const ID_RE = /\b(?:G\d+|O\d+\.\d+|UR-\d+|BR-\d+|Q\d+)\b/g
export const parseLinks = v => [...new Set(String(v ?? '').match(ID_RE) || [])]
export const isExcluded = (data, id) => (data?.excludeSections || []).includes(id)

export function linkTargets(data) {
  const out = []
  const add = (section, kind, id, text) => { if (!blank(text) && !isExcluded(data, section)) out.push({ id, text: String(text).trim(), kind, section }) }
  data.goals.forEach((g, gi) => {
    add('1.1', 'Goals', ids.goal(gi), g.text)
    ;(g.objectives || []).forEach((o, oi) => add('1.1', 'Objectives', ids.objective(gi, oi), o))
  })
  data.requirements.forEach((r, i) => add('1.2', 'Requirements', ids.requirement(i), r.text))
  data.rules.forEach((r, i) => add('1.3', 'Business rules', ids.rule(i), r.text))
  data.endResult.questions.forEach((q, i) => add('1.4', 'Questions', ids.question(i), q))
  return out
}

// Every link cell the document shows: { grid, section, col, row, ids }.
export function linkCells(data) {
  const out = []
  for (const name of Object.keys(GRIDS)) {
    if (isExcluded(data, GRID_SECTION[name])) continue
    const cols = gridCols(data, name).filter(c => c.link)
    ;(data[name] || []).forEach((r, row) => cols.forEach(col => { const l = parseLinks(r[col.key]); if (l.length) out.push({ grid: name, section: GRID_SECTION[name], col, row, ids: l }) }))
  }
  return out
}

// After items of one kind are moved or deleted: map[old index] = new index, or -1 if deleted.
// kind: 'goal' | 'requirement' | 'rule' | 'question' | 'objective' (with goal: its goal's index).
// Returns the data with every link cell (shown or hidden) rewritten.
export function relink(data, kind, map, { goal } = {}) {
  const from = {
    goal: id => (/^G(\d+)$/.exec(id) || /^O(\d+)\.(\d+)$/.exec(id)),
    requirement: id => /^UR-(\d+)$/.exec(id),
    rule: id => /^BR-(\d+)$/.exec(id),
    question: id => /^Q(\d+)$/.exec(id),
    objective: id => { const m = /^O(\d+)\.(\d+)$/.exec(id); return m && +m[1] === goal + 1 ? [m[0], m[2]] : null },
  }[kind]
  const to = (id, n) => {
    switch (kind) {
      case 'goal': return id.startsWith('G') ? ids.goal(n) : ids.objective(n, +/\.(\d+)$/.exec(id)[1] - 1)
      case 'requirement': return ids.requirement(n)
      case 'rule': return ids.rule(n)
      case 'question': return ids.question(n)
      default: return ids.objective(goal, n)
    }
  }
  const swap = id => {
    const m = from(id)
    if (!m) return id
    const n = map[+m[1] - 1]
    return n == null ? id : n < 0 ? null : to(id, n)
  }
  const out = { ...data }
  for (const name of Object.keys(GRIDS)) {
    const cols = allGridCols(data, name).filter(c => c.link)
    if (!cols.length) continue
    out[name] = (data[name] || []).map(r => {
      let next = r
      for (const c of cols) {
        const l = parseLinks(r[c.key])
        const m = l.map(swap).filter(Boolean)
        if (m.join() !== l.join()) next = { ...next, [c.key]: m.join(', ') }
      }
      return next
    })
  }
  return out
}

// The index map for a move or a delete in a list of n items.
export const moveMap = (n, i, j) => Array.from({ length: n }, (_, k) => (k === i ? j : k === j ? i : k))
export const deleteMap = (n, i) => Array.from({ length: n }, (_, k) => (k === i ? -1 : k > i ? k - 1 : k))

// Every column of a table, built-in then added, with the writer's headings applied.
export function allGridCols(data, name) {
  const cfg = data?.columns?.[name] || {}
  const hidden = new Set(cfg.hidden || [])
  return [...GRIDS[name], ...(cfg.extra || []).map(c => ({ ...c, custom: true }))].map(c => {
    const own = cfg.labels?.[c.key]
    return { ...c, label: blank(own) ? c.label : own, doc: blank(own) ? (c.doc ?? c.label) : own, hidden: hidden.has(c.key) }
  })
}
export const gridCols = (data, name) => allGridCols(data, name).filter(c => !c.hidden)

// A form table as Markdown, in the writer's columns.
function gridTable(data, name, rows, idOf) {
  const cols = gridCols(data, name)
  return table([...(idOf ? ['ID'] : []), ...cols.map(c => c.doc)], rows.map((r, i) => [...(idOf ? [idOf(i)] : []), ...cols.map(c => r[c.key])]))
}

// A saved document with any fields a later version added.
export function docDataOf(design) {
  const d = emptyDocData()
  const saved = design.docData || {}
  return { ...d, ...saved, header: { ...d.header, ...saved.header }, endResult: { ...d.endResult, ...saved.endResult }, notes: { ...saved.notes }, columns: { ...saved.columns } }
}

// The design as the document sees it: without the tables left out of the document.
export function docDesign(design, data) {
  const out = new Set(data?.excludeTables || [])
  return out.size ? { ...design, tables: design.tables.filter(t => !out.has(t.name)) } : design
}

export const docTitle = data => orBlank(data?.header?.name, 'Database')

// The sections, in order, with the part each belongs to. auto: written from the design.
export const PARTS = [
  { id: '0', title: '0. Overview' },
  { id: '1', title: '1. Requirements' },
  { id: '2', title: '2. Data model' },
  { id: '3', title: '3. Schema' },
  { id: '4', title: '4. Decisions and traceability' },
]
export const SECTIONS = [
  { id: '0.1', title: 'Project header' },
  { id: '0.2', title: 'Stakeholders' },
  { id: '0.3', title: 'Glossary' },
  { id: '1.1', title: 'Purpose, goals, and objectives' },
  { id: '1.2', title: 'Requirements and roles' },
  { id: '1.3', title: 'Business processes and rules' },
  { id: '1.4', title: 'Questions the database must answer' },
  { id: '2.1', title: 'What is in the model and what is left out' },
  { id: '2.2', title: 'Entities and attributes', auto: true },
  { id: '3.1', title: 'ERD', auto: true },
  { id: '3.2', title: 'Primary and foreign keys', auto: true },
  { id: '3.3', title: 'Table relationships', auto: true },
  { id: '3.4', title: 'Data types and sizes', auto: true },
  { id: '3.5', title: 'Normalization', auto: true },
  { id: '4.1', title: 'Decision log' },
  { id: '4.2', title: 'Traceability: how the design meets the requirements' },
]

// IDs the forms show beside each row.
export const ids = {
  stakeholder: () => '',
  goal: i => `G${i + 1}`,
  objective: (g, i) => `O${g + 1}.${i + 1}`,
  requirement: i => `UR-${pad2(i + 1)}`,
  process: i => `P${i + 1}`,
  rule: i => `BR-${pad2(i + 1)}`,
  question: i => `Q${i + 1}`,
}

const CRUD = ['C', 'R', 'U', 'D']
export const permText = v => (Array.isArray(v) ? (v.length === 4 ? 'all' : v.length ? CRUD.filter(x => v.includes(x)).join(' ') : 'none') : orBlank(v, ''))

// Markdown for one section (without its heading).
function sectionBody(id, design, data, ctx) {
  const { images, rels, nfs, rules } = ctx
  const h = data.header
  const notes = blank(data.notes[id]) ? [] : [data.notes[id].trim()]
  const lines = text => String(text || '').split('\n').map(x => x.trim()).filter(Boolean)
  const glance = tables => table(['Table', 'Columns'], tables.map(t => [t.name.toUpperCase(), t.columns.map(c => `${c.name}${c.pk ? ' (PK)' : ''}${c.fk?.table ? ' (FK)' : ''}`).join(', ')]))
  switch (id) {
    case '0.1': {
      const as = lines(h.assumptions)
      const field = (label, v) => (blank(v) ? null : `- ${label}: ${String(v).trim()}`)
      const sc = lines(h.scenario)
      return [[
        field('Name', h.name), `- Version and date: ${[h.version, ctx.date].filter(x => !blank(x)).join(', ')}`, field('Owner', h.author),
        field('Intended readers', h.readers), field('In scope', h.inScope), field('Out of scope', h.outScope),
        as.length ? `- Assumptions:\n${as.map(a => `  - ${a}`).join('\n')}` : null,
        field('Database engine', h.dbms), sc.length === 1 ? field('Original request', sc[0]) : sc.length ? '- Original request:' : null,
      ].filter(Boolean).join('\n'), ...(sc.length > 1 ? [sc.map(x => `> ${x}`).join('\n>\n')] : []),
      ...(data.revisions.some(r => !blank(r.change)) ? ['Revision history:', gridTable(data, 'revisions', data.revisions.filter(r => !blank(r.change)))] : []), ...notes]
    }
    case '0.2':
      return [gridTable(data, 'stakeholders', data.stakeholders), ...notes]
    case '0.3':
      return [gridTable(data, 'glossary', data.glossary.filter(g => !blank(g.term))), ...notes]
    case '1.1':
      return [blank(data.purpose) ? '' : `Purpose: ${data.purpose.trim()}`,
        data.goals.filter(g => !blank(g.text)).map((g, gi) => [`- ${ids.goal(gi)}: ${g.text.trim()}`, ...(g.objectives || []).filter(o => !blank(o)).map((o, oi) => `  - ${ids.objective(gi, oi)}: ${o.trim()}`)].join('\n')).join('\n'), ...notes]
    case '1.2': {
      const areas = data.roleAreas.length ? data.roleAreas : [...design.tables.map(t => t.name), 'Reports']
      return [gridTable(data, 'requirements', data.requirements, ids.requirement),
      ...(data.roles.length ? ['Roles and permissions (C = create, R = read, U = update, D = delete):', data.roles.some(r => r.for?.length)
        ? table(['Role', 'For', ...areas], data.roles.map(r => [r.role, (r.for || []).join(', '), ...areas.map(a => permText(r.perms?.[a]))]))
        : table(['Role', ...areas], data.roles.map(r => [r.role, ...areas.map(a => permText(r.perms?.[a]))]))] : []), ...notes]
    }
    case '1.3': {
      // Each step: its words, then the things it touches (creates Owner; reads Pet), then its note.
      const stepLine = (st, si) => {
        const touched = stepTouches(st).map(t => `${crudWords(t.crud) || 'touches'} ${t.thing.trim()}`).join('; ')
        const note = blank(st.data) ? '' : st.data.trim()
        return `${si + 1}. ${st.text.trim()}${touched ? ` *(${touched})*${note ? ` — ${note}` : ''}` : note ? ` *(${note})*` : ''}`
      }
      const m = crudMatrix(data)
      return [
        ...data.processes.map((p, pi) => [`Process ${ids.process(pi)}${blank(p.name) ? '' : `: ${p.name.trim()}`}`, ...(p.steps || []).filter(st => !blank(st.text)).map(stepLine)].join('\n')),
        ...(m.things.length ? ['Data access by process (C = create, R = read, U = update, D = delete):', table(['Process', ...m.things], m.rows.map(r => [r.process, ...r.cells]))] : []),
        ...(data.rules.length ? ['Business rules:', gridTable(data, 'rules', data.rules, ids.rule)] : []),
        ...(rules.length ? ['Rules enforced by schema constraints:', table(['ID', 'Rule', 'Type', 'Enforced by'], rules)] : []), ...notes]
    }
    case '1.4':
      const qs = data.endResult.questions.map((q, i) => [i, q]).filter(([, q]) => !blank(q))
      const cl = data.endResult.checklist.filter(c => !blank(c.text))
      return [orBlank(data.endResult.description, ''),
        ...(qs.length ? ['Questions the database must answer:', qs.map(([i, q]) => `- ${ids.question(i)}: ${q.trim()}`).join('\n')] : []),
        ...(cl.length ? ['Success checklist:', cl.map(c => `- [${c.done ? 'x' : ' '}] ${c.text.trim()}`).join('\n')] : []), ...notes]
    case '2.1':
      return [gridTable(data, 'candidates', data.candidates), ...notes]
    case '2.2':
      return [...design.tables.flatMap(t => {
        const key = t.columns.filter(c => c.pk).map(c => c.name)
        return [`Entity: ${t.name}. Identifier: ${key.length ? list(key) : 'none'}`, table(['Attribute', 'Meaning', 'Example', 'Required', 'Notes'],
          t.columns.map((c, i) => [c.name, c.note || '', t.rows[0]?.[i] ?? '', c.pk || c.notNull ? 'Yes' : 'No',
            [c.pk && 'identifier', c.fk?.table && `refers to ${c.fk.table}.${c.fk.column}`].filter(Boolean).join('; ')]))]
      }), ...(rels.length ? ['Relationships:',
        rels.map(r => `- Each ${r.to.name} has ${childWords(r)} ${r.from.name}; each ${r.from.name} belongs to ${parentWords(r)} ${r.to.name} (through ${r.fromColumn.name}).`).join('\n')] : []), ...notes]
    case '3.1':
      return [`![ERD](${images.draft})`, 'Tables and columns:', glance(design.tables), ...notes]
    case '3.2':
      return [table(['Table', 'Primary key', 'Foreign keys and what they point to', 'Other unique columns'], design.tables.map(t => [t.name,
        list(t.columns.filter(c => c.pk).map(c => c.name)) || 'None',
        t.columns.filter(c => c.fk?.table).map(c => `${c.name} → ${c.fk.table}.${c.fk.column}`).join('; '),
        t.columns.filter(c => c.unique && !c.pk).map(c => c.name).join(', ')])), ...notes]
    case '3.3':
      return [table(['Relationship', 'Reading A to B', 'Reading B to A', 'Type', 'How it is built'], rels.map(r => [
        `${r.to.name} – ${r.from.name}`, `Each ${r.to.name} has ${childWords(r)} ${r.from.name}`, `Each ${r.from.name} belongs to ${parentWords(r)} ${r.to.name}`,
        r.many ? '1 : M' : '1 : 1', `FK ${r.from.name}.${r.fromColumn.name} → ${r.to.name}.${r.toColumn?.name}${r.many ? '' : ' (UNIQUE)'}${r.fromColumn.fk?.onDelete ? `, ON DELETE ${r.fromColumn.fk.onDelete}` : ''}`])), ...notes]
    case '3.4':
      // Keys and uniqueness are in 3.2; this table is only about each column's values.
      return [table(['Table', 'Column', 'Type and size', 'Null?', 'Default or check'], design.tables.flatMap(t => t.columns.map(c => [
        t.name, c.name, c.type, c.pk || c.notNull ? 'NOT NULL' : 'NULL',
        [c.default !== '' && c.default != null && `DEFAULT ${c.default}`, c.check?.trim() && `CHECK (${c.check.trim()})`].filter(Boolean).join(', ')]))), ...notes]
    case '3.5':
      return [...design.tables.map(t => normalizationBlock(t, images)), 'Normalization summary:',
        table(['Table', 'Primary key', 'Dependencies found', '1NF', '2NF', '3NF', 'Verdict'], nfs.map(([t, a]) => {
          const n = a.form === 'none' ? 0 : a.form === '1NF' ? 1 : a.form === '2NF' ? 2 : 3
          return [t.name, list(a.key) || 'None', dependencyGroups(t).map(g => `${list(g.from)} → ${g.to.join(', ')}`).join('; '),
            n >= 1 ? 'Yes' : 'No', n >= 2 ? 'Yes' : 'No', n >= 3 ? 'Yes' : 'No',
            a.intended ? `${a.form} (denormalized by design)` : a.assumed ? '3NF (assumed)' : n === 3 ? '3NF' : `${a.form}; split`]
        })), ...(() => {
          // Tables still below 3NF: the ERD with their splits applied, so the reader sees the schema to build.
          const splits = nfs.filter(([t, a]) => a.issues.length && !t.keepForm)
          if (!splits.length || !images.finalDesign) return []
          return ['After splitting:', `![ERD after normalization](${images.final})`,
            splits.map(([t, a]) => `- ${t.name} splits into ${splitTable(t, []).map(x => x.name).join(', ')} to remove ${a.issues.length} ${a.form === '1NF' ? 'partial/transitive' : 'transitive'} dependenc${a.issues.length === 1 ? 'y' : 'ies'}.`).join('\n'),
            'Tables and columns after splitting:', glance(images.finalDesign.tables)]
        })(), ...notes]
    case '4.1': {
      const kept = nfs.filter(([, a]) => a.intended).map(([t, a]) => ({ decision: `Normal form of ${t.name}`, options: '3NF, or keep denormalized', choice: `Keep in ${a.form}`, reason: '' }))
      return [gridTable(data, 'decisions', [...data.decisions, ...kept]), ...notes]
    }
    case '4.2': {
      const appRules = [...data.rules.map((r, i) => [ids.rule(i), r.text, r.where]).filter(r => /app|trigger|code/i.test(r[2] || '')),
        ...rules.filter(r => /Application/.test(r[3])).map(r => [r[0], r[1], r[3]])]
      const beyond = [orBlank(data.schemaGaps, ''), appRules.map(r => `- ${r[0]}: ${r[1]} (${r[2] || 'application'})`).join('\n')].filter(Boolean).join('\n\n')
      return [gridTable(data, 'trace', data.trace.filter(x => !blank(x.item) || !blank(x.how))),
        ...(beyond ? ['Rules enforced outside the schema:', beyond] : []),
        ...(blank(data.gaps) ? [] : ['Gaps and next steps:', data.gaps.trim()]), ...notes]
    }
    default:
      return []
  }
}

function context(design, date) {
  return {
    images: docImages(design),
    rels: relationships(design),
    nfs: design.tables.map(t => [t, analyzeTable(t)]),
    rules: enforcedRules(design),
    date,
  }
}

// One section as Markdown, for the Docs tab's view of a generated section.
export function sectionMarkdown(design, data, id, { date = new Date().toISOString().slice(0, 10) } = {}) {
  const d = docDesign(design, data)
  return sectionBody(id, d, data, context(d, date)).filter(Boolean).join('\n\n')
}

export function designDoc(design, { data = docDataOf(design), date = new Date().toISOString().slice(0, 10) } = {}) {
  design = docDesign(design, data)
  const ctx = context(design, date)
  const out = [`# ${docTitle(data)}: Database Requirements and Design`]
  let part = null
  for (const sec of SECTIONS) {
    if (isExcluded(data, sec.id)) continue
    const p = sec.id.split('.')[0]
    if (p !== part) { part = p; out.push(`## ${PARTS.find(x => x.id === p).title}`) }
    out.push(`### ${sec.id} ${sec.title}`)
    out.push(...sectionBody(sec.id, design, data, ctx).filter(Boolean))
  }
  return out.join('\n\n') + '\n'
}

// What to look at before exporting: design errors, tables not verified, sections not filled.
// Each item: { level: 'error' | 'warning' | 'info', text, section?, tableId? }.
export function exportChecks(design, data) {
  const d = docDesign(design, data)
  const out = []
  const add = (level, text, where = {}) => out.push({ level, text, ...where })
  for (const p of validateDesign(d)) if (p.level === 'error') add('error', `${p.where ? `${p.where}: ` : ''}${p.text}`, { tableId: p.tableId })
  for (const t of d.tables) {
    const a = analyzeTable(t)
    if (a.assumed) add('warning', `${t.name}: functional dependencies not reviewed (3NF?). Its normalization proof is an assumption.`, { tableId: t.id, section: '3.5' })
    else if ((a.form === '1NF' || a.form === '2NF') && !a.intended) add('info', `${t.name} is in ${a.form}. The document shows it split under 3.5; apply the split if the design should match.`, { tableId: t.id, section: '3.5' })
  }
  // Rows filled from the design (links.js) that still need your words.
  const tableIds = new Set(d.tables.map(t => t.id))
  if (!isExcluded(data, '0.3')) {
    const terms = data.glossary.filter(r => r.link && tableIds.has(r.link.t) && blank(r.meaning) && !blank(r.term)).map(r => r.term.trim())
    if (terms.length) add('warning', `0.3: ${terms.length} term${terms.length === 1 ? ' has' : 's have'} no meaning yet: ${terms.slice(0, 8).join(', ')}${terms.length > 8 ? '…' : ''}.`, { section: '0.3' })
  }
  if (!isExcluded(data, '2.1')) {
    const why = data.candidates.filter(r => r.link && tableIds.has(r.link.t) && blank(r.reason) && !blank(r.candidate)).map(r => r.candidate.trim())
    if (why.length) add('warning', `2.1: ${why.length} entit${why.length === 1 ? 'y has' : 'ies have'} no reason yet: ${why.slice(0, 8).join(', ')}${why.length > 8 ? '…' : ''}.`, { section: '2.1' })
  }
  const noNote = d.tables.reduce((n, t) => n + t.columns.filter(c => blank(c.note)).length, 0)
  if (noNote) add('info', `${noNote} column${noNote === 1 ? ' has' : 's have'} no Description, so 2.2’s Meaning is empty for ${noNote === 1 ? 'it' : 'them'}.`, { section: '2.2' })
  const sectionFilled = {
    '0.1': !blank(data.header.name), '0.2': data.stakeholders.length > 0, '1.1': !blank(data.purpose) && data.goals.length > 0,
    '1.2': data.requirements.some(r => !blank(r.text)), '1.3': data.rules.some(r => !blank(r.text)) || data.processes.length > 0,
    '1.4': data.endResult.questions.some(q => !blank(q)), '2.1': data.candidates.length > 0,
    '4.2': data.trace.some(x => !blank(x.how)),
  }
  for (const sec of SECTIONS) if (sectionFilled[sec.id] === false && !isExcluded(data, sec.id)) add('warning', `${sec.id} ${sec.title} is empty.`, { section: sec.id })
  if (!isExcluded(data, '1.3')) data.rules.forEach((r, i) => { if (!blank(r.text) && blank(r.where)) add('warning', `${ids.rule(i)} has no enforcement point.`, { section: '1.3' }) })
  // Links: none to an item that isn't in the document, and every goal, requirement, rule and
  // question linked from somewhere (2.1, 4.2, or a links column of your own).
  const targets = linkTargets(data)
  const real = new Set(targets.map(t => t.id))
  const linked = new Set()
  for (const cell of linkCells(data)) {
    for (const id of cell.ids) {
      linked.add(id)
      if (!real.has(id)) add('warning', `${cell.section}: row ${cell.row + 1} links to ${id}, which isn’t in the document.`, { section: cell.section })
    }
  }
  // Stakeholder cells name someone in 0.2.
  if (!isExcluded(data, '0.2')) {
    const names = new Set(stakeholderNames(data))
    for (const name of Object.keys(GRIDS)) {
      if (isExcluded(data, GRID_SECTION[name])) continue
      for (const c of gridCols(data, name).filter(x => x.pick === 'stakeholders')) {
        ;(data[name] || []).forEach((r, i) => {
          const v = String(r[c.key] ?? '').trim()
          if (v && !names.has(v)) add('warning', `${GRID_SECTION[name]}: row ${i + 1} names the stakeholder “${v}”, who isn’t in 0.2.`, { section: GRID_SECTION[name] })
        })
      }
    }
  }
  // Roles are for stakeholders in 0.2; a stakeholder with no role is fine (they may never
  // log in), so that is only a note.
  if (!isExcluded(data, '0.2') && !isExcluded(data, '1.2') && data.roles.length) {
    const names = stakeholderNames(data)
    const known = new Set(names)
    const served = new Set()
    data.roles.forEach((r, i) => (r.for || []).forEach(n => {
      served.add(n)
      if (!known.has(n)) add('warning', `1.2: the role “${r.role || `row ${i + 1}`}” is for “${n}”, who isn’t in 0.2.`, { section: '1.2' })
    }))
    const none = names.filter(n => !served.has(n))
    if (none.length) add('info', `No role is for ${none.join(', ')}. That’s fine if they never use the database directly.`, { section: '1.2' })
  }
  // The processes' data map (1.3).
  if (!isExcluded(data, '1.3')) for (const m of mappingIssues(d, data)) add(m.level, `1.3: ${m.text}`, { section: '1.3' })
  for (const t of targets) {
    if (t.kind !== 'Objectives' && !linked.has(t.id)) add('warning', `${t.id} isn’t linked from any table (2.1, 4.2, or a links column).`, { section: isExcluded(data, '4.2') ? t.section : '4.2' })
  }
  const rank = { error: 0, warning: 1, info: 2 }
  return out.sort((a, b) => rank[a.level] - rank[b.level])
}

// ── Pasting rows into a form table ──────────────────────────────────────────
// Text copied from a spreadsheet, a document or a chat (tab-separated) written into the rows
// from row r, column c, adding rows as needed. A first column of IDs (BR-04, UR-01, Q2…) is
// dropped when the table numbers its own rows. Text that wrapped when it was copied (a row
// short of cells, then the lines that complete it) is joined back into one row.
const ID_CELL = /^(?:[A-Z]{1,3}-?\d+(?:\.\d+)?|G\d+|O\d+\.\d+|Q\d+|P\d+)$/i
export function pasteIntoGrid(rows, cols, r, c, text, { numbered = false, blankRow = {} } = {}) {
  let cells = parseDelimitedRows(text)
  if (!cells.length) return rows
  const width = cells[0].length
  const joined = []
  for (const line of cells) {
    const prev = joined.at(-1)
    // Joins the row above while that row is still short of cells, or when it is a lone line of
    // text (no tabs) that isn't an ID: both are text that wrapped when it was copied.
    const lone = width > 1 && line.length === 1 && !ID_CELL.test(line[0])
    if (prev && (prev.length < width || lone)) {
      prev[prev.length - 1] = `${prev[prev.length - 1]} ${line[0]}`.replace(/\s+/g, ' ').trim()
      prev.push(...line.slice(1))
    } else joined.push([...line])
  }
  cells = joined
  if (numbered && cells.every(l => ID_CELL.test(String(l[0] ?? '').trim()))) cells = cells.map(l => l.slice(1))
  const out = rows.map(x => ({ ...x }))
  cells.forEach((line, k) => {
    const i = r + k
    if (!out[i]) out[i] = { ...blankRow }
    line.forEach((v, j) => { const col = cols[c + j]; if (col) out[i][col.key] = v })
  })
  return out
}
function parseDelimitedRows(text) {
  const src = String(text ?? '').replace(/\r\n?/g, '\n').replace(/\n+$/, '')
  return src ? src.split('\n').map(l => l.split('\t').map(x => x.trim())) : []
}
