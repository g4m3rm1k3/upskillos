// One project, two studios. Schema Studio keeps its document as design.docData; this studio
// reads it in and writes it back, so stakeholders, requirements, rules, processes, the
// glossary and the change log are the same rows in both.
//
// The two documents name things differently, which the guide points out:
//   Schema Studio            Requirements Studio
//   goal (G1) + objectives   business objective (BO-01), its objectives kept as success measures
//   requirement (UR-01)      stakeholder requirement (SR-01); a business requirement (BR-xx) goes back as one too
//   business rule (BR-01)    rule (RULE-01)
// Numbers carry across in order, so UR-03 becomes SR-03 and BR-02 becomes RULE-02.
import { blank, docOf, emptyDoc } from './model.js'

const lines = v => String(v ?? '').split(/\n+/).map(s => s.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean)
const join = list => list.filter(Boolean).join('\n')
// A row without the fields this studio adds, when they are empty: an unedited project goes back
// to Schema Studio exactly as it came.
const withoutBlank = (...keys) => row => Object.fromEntries(Object.entries(row).filter(([k, v]) => !keys.includes(k) || !blank(v)))

// A Schema Studio file or project ({ tables, docData }) or a bare docData.
export const isSchemaFile = data => !!data && typeof data === 'object' && (Array.isArray(data.tables) || ('stakeholders' in data && 'requirements' in data && !data.brd))
const docDataIn = data => (Array.isArray(data?.tables) ? data.docData || {} : data || {})

export function fromSchema(data) {
  const s = docDataIn(data)
  const h = s.header || {}
  const d = emptyDoc()
  const assumptions = lines(h.assumptions).map(text => ({ type: 'Assumption', text, likelihood: '', impact: '', owner: '', response: '' }))
  return docOf({
    ...d,
    header: { ...d.header, title: h.name || '', version: h.version || d.header.version, owner: h.author || '', related: 'Database design (Schema Studio)' },
    revisions: s.revisions || [],
    stakeholders: s.stakeholders || [],
    glossary: s.glossary || [],
    brd: {
      ...d.brd,
      problem: { ...d.brd.problem, today: h.scenario || '' },
      purpose: s.purpose || '',
      objectives: (s.goals || []).map((g, i) => ({ n: i + 1, text: g.text || '', baseline: '', target: '', by: '', source: '', objectives: g.objectives || [] })),
      scopeIn: lines(h.inScope).map(text => ({ text })),
      scopeOut: lines(h.outScope).map(text => ({ text, why: '' })),
      // Numbered in order by docOf, so UR-03 becomes SR-03. A business requirement written here
      // keeps its kind, and its links, through Schema Studio and back.
      needs: (s.requirements || []).map(r => ({ ...r, kind: r.kind === 'BR' ? 'BR' : 'SR', serves: r.serves ?? '' })),
      rules: (s.rules || []).map(r => ({ ...r, owner: r.owner ?? '' })),
      processes: s.processes || [],
      raid: assumptions,
    },
    schemaDoc: s,
    schemaTables: Array.isArray(data?.tables) ? data.tables : [],
  })
}

// The docData this project gives Schema Studio: what this studio edits, laid over the
// document it came from (so tables, roles, candidates and Schema Studio's own sections stay).
// An optional list goes back only if Schema Studio had it or it now has rows (Schema Studio
// fills in what is missing when it loads).
const listIf = (base, key, rows) => (key in base || rows.length ? { [key]: rows } : {})

export function toSchemaDocData(doc) {
  const base = doc.schemaDoc || {}
  const h = doc.header
  const assumptions = doc.brd.raid.filter(r => r.type === 'Assumption').map(r => r.text)
  return {
    ...base,
    header: {
      ...base.header,
      name: h.title, version: h.version, author: h.owner,
      inScope: join(doc.brd.scopeIn.map(r => r.text)),
      outScope: join(doc.brd.scopeOut.map(r => (r.why ? `${r.text}: ${r.why}` : r.text))),
      assumptions: join(assumptions),
      scenario: doc.brd.problem.today || base.header?.scenario || '',
    },
    ...listIf(base, 'revisions', doc.revisions),
    stakeholders: doc.stakeholders.map(withoutBlank('raci')),
    ...listIf(base, 'glossary', doc.glossary),
    purpose: doc.brd.purpose,
    goals: doc.brd.objectives.map(o => ({ text: o.text, objectives: o.objectives || [] })),
    // Schema Studio's IDs are positions: rows go back in this studio's order, so imported rows
    // keep their places and new ones come after them.
    requirements: doc.brd.needs.map(({ n, kind, ...r }) => withoutBlank('serves')(kind === 'BR' ? { ...r, kind } : r)),
    rules: doc.brd.rules.map(({ n, ...r }) => withoutBlank('owner')(r)),
    processes: doc.brd.processes,
  }
}

// A file Schema Studio opens as a new project, with the tables it came with.
export function toSchemaFile(doc) {
  return { tables: doc.schemaTables || [], docData: toSchemaDocData(doc) }
}

// Schema Studio projects saved in this browser (read only: this studio never writes them).
const SS = 'upskillos.schema-studio'
export function schemaProjects(store = localStorage) {
  try { return (JSON.parse(store.getItem(`${SS}.projects`)) || []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')) } catch { return [] }
}
export function loadSchemaProject(id, store = localStorage) {
  try { return JSON.parse(store.getItem(`${SS}.project.${id}`)) } catch { return null }
}

// The latest of a linked Schema Studio project, laid into this project: the rows both studios
// share come from Schema Studio (it may have renamed or added them since), and what only this
// studio holds (RACI, what a requirement serves, a rule's owner, an objective's numbers) is kept
// for the row in the same place. Everything else in this project is untouched.
export function refreshFromSchema(doc, data) {
  const next = fromSchema(data)
  const keep = (rows, old, keys) => rows.map((r, i) => (old[i] ? { ...r, ...Object.fromEntries(keys.filter(k => old[i][k] !== undefined).map(k => [k, old[i][k]])) } : r))
  const byName = new Map(doc.stakeholders.map(s => [String(s.name).trim(), s]))
  return docOf({
    ...doc,
    header: { ...doc.header, title: next.header.title || doc.header.title, version: next.header.version || doc.header.version },
    stakeholders: next.stakeholders.map(s => (byName.get(String(s.name).trim())?.raci ? { ...s, raci: byName.get(String(s.name).trim()).raci } : s)),
    glossary: next.glossary,
    revisions: next.revisions.length ? next.revisions : doc.revisions,
    brd: {
      ...doc.brd,
      purpose: next.brd.purpose || doc.brd.purpose,
      objectives: keep(next.brd.objectives, doc.brd.objectives, ['n', 'baseline', 'target', 'by', 'source']),
      needs: keep(next.brd.needs, doc.brd.needs, ['n', 'kind', 'serves']),
      rules: keep(next.brd.rules, doc.brd.rules, ['n', 'owner']),
      processes: next.brd.processes,
    },
    schemaDoc: next.schemaDoc,
    schemaTables: next.schemaTables,
  })
}
