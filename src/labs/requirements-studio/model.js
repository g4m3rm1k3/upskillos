// The requirements document: one project holds a BRD (why the business needs a change) and a
// PRD (what the product will do), and the shared front matter (header, stakeholders,
// glossary). Rows that Schema Studio also has (stakeholders, requirements, rules, processes,
// glossary, revisions) use Schema Studio's field names, so one project moves between the two
// studios (interop.js) without anything being renamed.
//
// IDs are stable: each numbered row keeps the number `n` it was given when it was added, and a
// number is never reused. Moving a row keeps its ID; deleting one leaves a gap, as a real
// requirements baseline does. Links ("BO-01, RULE-02") therefore never need rewriting.

export const pad2 = n => String(n).padStart(2, '0')
export const blank = v => v == null || (Array.isArray(v) ? v.every(blank) : String(v).trim() === '')

// The nine product quality characteristics of ISO/IEC 25010:2023, for P6.
export const QUALITIES = [
  'Functional suitability', 'Performance efficiency', 'Compatibility', 'Interaction capability (usability, accessibility)',
  'Reliability', 'Security (and privacy)', 'Maintainability', 'Flexibility', 'Safety',
]

export function emptyDoc() {
  return {
    kind: 'requirements-studio',
    version: 1,
    header: { title: '', product: '', version: '0.1', status: 'Draft', owner: '', approver: '', date: '', related: '', team: '' },
    revisions: [],
    stakeholders: [],
    glossary: [],
    brd: {
      summary: { problem: '', proposal: '', cost: '', benefit: '', decision: '' },
      problem: { today: '', pain: '', cause: '' },
      purpose: '',
      objectives: [],
      scopeIn: [],
      scopeOut: [],
      needs: [],
      rules: [],
      processes: [],
      transition: [],
      raid: [],
      options: [],
      costNote: '',
    },
    prd: {
      overview: '',
      serves: '',
      personas: [],
      metrics: [],
      nonGoals: [],
      stories: [],
      functional: [],
      nfr: QUALITIES.map(characteristic => ({ characteristic, text: '', test: '' })),
      flows: [],
      releases: [],
      questions: [],
    },
    // UML written by the learner, in Mermaid syntax (uml.js). Use case and activity diagrams are
    // drawn from the stories, processes and flows, so they are not stored.
    models: { sequences: [], states: [] },
    approvals: [],
    notes: {},
    // The Schema Studio document this project came from, kept so saving back changes only what
    // this studio edits (interop.js).
    schemaDoc: null,
    schemaTables: [],
    // The Schema Studio project (in this browser) this one is linked to, and when it last took
    // that project's rows (interop.js refreshFromSchema).
    schemaProjectId: '',
    schemaSyncedAt: '',
  }
}

// ── Numbered rows ───────────────────────────────────────────────────────────
// Where each numbered list lives and its prefix. needs carry two kinds, numbered apart.
export const NUMBERED = {
  objectives: { path: 'brd.objectives', prefix: 'BO' },
  needs: { path: 'brd.needs', prefix: row => row.kind === 'BR' ? 'BR' : 'SR', group: row => row.kind === 'BR' ? 'BR' : 'SR' },
  rules: { path: 'brd.rules', prefix: 'RULE' },
  transition: { path: 'brd.transition', prefix: 'TR' },
  stories: { path: 'prd.stories', prefix: 'US' },
  functional: { path: 'prd.functional', prefix: 'FR' },
}
const prefixOf = (spec, row) => (typeof spec.prefix === 'function' ? spec.prefix(row) : spec.prefix)
const groupOf = (spec, row) => (spec.group ? spec.group(row) : '')

export const idOf = (list, row) => `${prefixOf(NUMBERED[list], row)}-${pad2(row.n)}`

// The next free number in a list (within the row's group, for needs).
export function nextN(rows, list, row = {}) {
  const spec = NUMBERED[list]
  const g = groupOf(spec, row)
  return rows.filter(r => groupOf(spec, r) === g).reduce((m, r) => Math.max(m, +r.n || 0), 0) + 1
}

// Gives every numbered row without a number the next free one, in order (a file from before
// numbers, or rows imported from Schema Studio, whose IDs were positions).
export function numberRows(rows, list) {
  const spec = NUMBERED[list]
  const used = new Set()
  const max = {}
  // Rows keep a valid number that no earlier row has (a duplicate, from two files merged by
  // hand, gets a new one).
  const kept = (rows || []).map(r => {
    const g = groupOf(spec, r)
    const ok = Number.isInteger(r.n) && r.n > 0 && !used.has(`${g}:${r.n}`)
    if (ok) { used.add(`${g}:${r.n}`); max[g] = Math.max(max[g] || 0, r.n) }
    return ok
  })
  return (rows || []).map((r, i) => {
    if (kept[i]) return r
    const g = groupOf(spec, r)
    max[g] = (max[g] || 0) + 1
    return { ...r, n: max[g] }
  })
}

// ── Paths ───────────────────────────────────────────────────────────────────
export const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)
export function setPath(obj, path, value) {
  const [k, ...rest] = path.split('.')
  return { ...obj, [k]: rest.length ? setPath(obj?.[k] ?? {}, rest.join('.'), value) : value }
}
const listName = path => Object.keys(NUMBERED).find(k => NUMBERED[k].path === path)

// A row added to the list at path, numbered if the list is numbered.
export function addRow(doc, path, row = {}) {
  const rows = getPath(doc, path) || []
  const list = listName(path)
  return setPath(doc, path, [...rows, list ? { ...row, n: nextN(rows, list, row) } : row])
}

// A field of one row changed. Changing a need's kind (BR ⇄ SR) gives it a number in its new group.
export function updateRow(doc, path, i, patch) {
  const rows = getPath(doc, path) || []
  const list = listName(path)
  let next = { ...rows[i], ...patch }
  if (list === 'needs' && 'kind' in patch && patch.kind !== rows[i].kind) next = { ...next, n: nextN(rows.filter((_, j) => j !== i), list, next) }
  return setPath(doc, path, rows.map((r, j) => (j === i ? next : r)))
}

export const removeRow = (doc, path, i) => setPath(doc, path, (getPath(doc, path) || []).filter((_, j) => j !== i))
export function moveRow(doc, path, i, j) {
  const rows = [...(getPath(doc, path) || [])]
  if (j < 0 || j >= rows.length) return doc
  ;[rows[i], rows[j]] = [rows[j], rows[i]]
  return setPath(doc, path, rows)
}

// ── Loading ─────────────────────────────────────────────────────────────────
// A saved project with any fields a later version added, and every row numbered.
export function docOf(saved) {
  const d = emptyDoc()
  const s = saved && typeof saved === 'object' ? saved : {}
  const out = {
    ...d, ...s,
    header: { ...d.header, ...s.header },
    brd: { ...d.brd, ...s.brd, summary: { ...d.brd.summary, ...s.brd?.summary }, problem: { ...d.brd.problem, ...s.brd?.problem } },
    prd: { ...d.prd, ...s.prd },
    models: { ...d.models, ...s.models },
    notes: { ...s.notes },
  }
  // P6 always has its nine rows, in order; a saved one keeps what was written in it.
  const nfr = Array.isArray(s.prd?.nfr) ? s.prd.nfr : []
  out.prd.nfr = QUALITIES.map(c => ({ characteristic: c, text: '', test: '', ...nfr.find(r => r.characteristic === c) }))
  let numbered = out
  for (const [list, spec] of Object.entries(NUMBERED)) numbered = setPath(numbered, spec.path, numberRows(getPath(numbered, spec.path), list))
  return numbered
}

// ── IDs and links ───────────────────────────────────────────────────────────
export const ID_RE = /\b(?:BO|BR|SR|RULE|TR|US|FR)-\d+\b/g
export const parseLinks = v => [...new Set(String(v ?? '').match(ID_RE) || [])]

// Every item a link can name: { id, text, list, row }.
export function linkTargets(doc) {
  const out = []
  for (const [list, spec] of Object.entries(NUMBERED)) {
    for (const row of getPath(doc, spec.path) || []) {
      const text = list === 'stories' ? storyText(row) : row.text
      if (!blank(text)) out.push({ id: idOf(list, row), text: String(text).trim(), list, row })
    }
  }
  return out
}

export const storyText = s => (blank(s.role) && blank(s.action) ? '' : `As a ${s.role || '___'}, I want ${s.action || '___'} so that ${s.benefit || '___'}.`)

export const stakeholderNames = doc => [...new Set(doc.stakeholders.map(s => String(s.name ?? '').trim()).filter(Boolean))]

// The stakeholders list after an edit: a renamed stakeholder is renamed in every row that
// named it (needs and personas), as Schema Studio does.
export function withStakeholders(doc, next) {
  const renames = new Map()
  if (doc.stakeholders.length === next.length) {
    doc.stakeholders.forEach((p, i) => {
      const a = String(p.name ?? '').trim()
      const b = String(next[i].name ?? '').trim()
      if (a && b && a !== b) renames.set(a, b)
    })
  }
  let out = { ...doc, stakeholders: next }
  if (renames.size) {
    out = setPath(out, 'brd.needs', doc.brd.needs.map(r => (renames.has(r.stakeholder) ? { ...r, stakeholder: renames.get(r.stakeholder) } : r)))
  }
  return out
}

export const docTitle = doc => String(doc?.header?.title || '').trim() || 'Untitled project'
