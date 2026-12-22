// What the design says, written out: Mermaid for each diagram, the design document in
// Markdown, its trace to the requirements, and a reviewer's checks.
import { blank, docTitle, enumText, memberText, readEdge } from './model.js'
import { docOf as reqDocOf, idOf, storyText } from '../requirements-studio/model.js'
import { listProjects as reqProjects, loadProject as loadReq } from '../requirements-studio/projects.js'
import { thingKey } from '../schema-studio/mapping.js'

// ── The requirements this design serves (a Requirements Studio project, read only) ──
export { reqProjects }
export function loadRequirements(id) {
  const saved = id && loadReq(id)
  return saved ? reqDocOf(saved) : null
}
// The ids a design element can serve: the PRD's stories and functional requirements.
export function requirementItems(req) {
  if (!req) return []
  const stories = req.prd.stories.filter(s => !blank(s.role) || !blank(s.action)).map(s => ({ id: idOf('stories', s), text: storyText(s), priority: s.priority || '', kind: 'story' }))
  const frs = req.prd.functional.filter(f => !blank(f.text)).map(f => ({ id: idOf('functional', f), text: String(f.text).trim(), priority: f.priority || '', kind: 'requirement' }))
  return [...stories, ...frs]
}
// Names the requirements already use: glossary terms, stakeholders, personas.
export function requirementNames(req) {
  if (!req) return new Set()
  const names = [...req.glossary.map(g => g.term), ...String(req.glossary.map(g => g.aka).join(',')).split(/[,;/]/), ...req.stakeholders.map(s => s.name), ...req.prd.personas.map(p => p.name)]
  return new Set(names.filter(n => !blank(n)).map(n => thingKey(n)))
}

export const LINK_RE = /\b(?:US|FR)-\d+\b/g
export const linksOf = v => [...new Set(String(v ?? '').match(LINK_RE) || [])]

// ── Mermaid ─────────────────────────────────────────────────────────────────
export const mermaidId = s => String(s || 'x').split(/[^\w]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('') || 'x'
const q = s => `"${String(s).replace(/"/g, "'")}"`

export function classMermaid(g) {
  const name = id => g.nodes.find(n => n.id === id)
  const ids = Object.fromEntries(g.nodes.map(n => [n.id, uniqueId(g, n)]))
  const out = ['classDiagram']
  for (const n of g.nodes) {
    const id = ids[n.id]
    const head = id === n.name ? `class ${id}` : `class ${id}[${q(n.name)}]`
    const body = []
    if (n.stereo) body.push(`<<${n.stereo}>>`)
    if (n.stereo === 'enumeration') for (const a of n.attrs) body.push(enumText(a))
    else {
      for (const a of n.attrs) body.push(`${a.vis || ''}${a.name || '?'}${blank(a.type) ? '' : `: ${a.type}`}`)
      for (const o of n.ops) body.push(`${o.vis || ''}${o.name || '?'}(${o.params || ''})${blank(o.ret) ? '' : ` ${o.ret}`}`)
    }
    out.push(body.length ? `  ${head} {\n${body.map(b => `    ${b}`).join('\n')}\n  }` : `  ${head}`)
  }
  const ARROW = { association: '-->', aggregation: 'o--', composition: '*--', dependency: '..>' }
  for (const e of g.edges) {
    if (!name(e.from) || !name(e.to)) continue
    const a = ids[e.from], b = ids[e.to]
    const m1 = blank(e.fromMult) ? '' : ` ${q(e.fromMult)}`, m2 = blank(e.toMult) ? '' : `${q(e.toMult)} `
    const label = blank(e.label) ? '' : ` : ${e.label}`
    // Inheritance and implements are written parent first, as Mermaid reads them.
    if (e.kind === 'inheritance' || e.kind === 'realization') out.push(`  ${b} <|${e.kind === 'inheritance' ? '--' : '..'} ${a}${label}`)
    else out.push(`  ${a}${m1} ${ARROW[e.kind] || '-->'} ${m2}${b}${label}`)
  }
  return out.join('\n')
}

function uniqueId(g, n) {
  const base = mermaidId(n.name)
  const same = g.nodes.filter(x => mermaidId(x.name) === base)
  return same.length > 1 ? `${base}${same.indexOf(n) + 1}` : base
}

const SHAPE = { component: (id, l) => `${id}[${q(l)}]`, store: (id, l) => `${id}[(${q(l)})]`, external: (id, l) => `${id}{{${q(l)}}}`, interface: (id, l) => `${id}((${q(l)}))` }
export function componentMermaid(g) {
  const ids = Object.fromEntries(g.nodes.map(n => [n.id, uniqueId(g, n)]))
  const out = ['flowchart LR']
  for (const n of g.nodes) out.push(`  ${(SHAPE[n.stereo] || SHAPE.component)(ids[n.id], n.name)}`)
  for (const e of g.edges) {
    if (!ids[e.from] || !ids[e.to]) continue
    const arrow = e.kind === 'dataflow' ? '-->' : '-.->'
    out.push(`  ${ids[e.from]} ${arrow}${blank(e.label) ? '' : `|${q(e.label)}|`} ${ids[e.to]}`)
  }
  return out.join('\n')
}
export const diagramMermaid = g => (g.kind === 'class' ? classMermaid(g) : componentMermaid(g))

// ── The design document ─────────────────────────────────────────────────────
const cell = v => String(v ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ').trim()
function table(head, rows) {
  if (!rows.length) return ''
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)].join('\n')
}
const STEREO = { '': 'Class', abstract: 'Abstract class', interface: 'Interface', enumeration: 'Enumeration', component: 'Component', store: 'Data store', external: 'External system' }

// With images, each diagram is a picture link (diagram-<id>.png) instead of Mermaid: for Word.
export function designMarkdown(doc, req, { images = false } = {}) {
  const parts = [`# ${docTitle(doc)}: Design`]
  if (req) parts.push(`Built to the requirements in **${String(req.header?.title || '').trim() || 'the PRD'}**. Each element says which stories (US) and requirements (FR) it serves.`)
  for (const g of doc.diagrams) {
    if (!g.nodes.length) continue
    parts.push(`## ${g.name || (g.kind === 'class' ? 'Classes' : 'Components')}`)
    parts.push(images ? `![${g.name}](diagram-${g.id}.png)` : `\`\`\`mermaid\n${diagramMermaid(g)}\n\`\`\``)
    if (g.kind === 'class') {
      parts.push(table(['Class', 'Kind', 'Attributes', 'Operations', 'Serves', 'Notes'], g.nodes.map(n => [
        n.name, STEREO[n.stereo] || 'Class',
        n.stereo === 'enumeration' ? n.attrs.map(enumText).join(', ') : n.attrs.map(a => memberText(a, 'attrs')).join('; '),
        n.ops.map(o => memberText(o, 'ops')).join('; '), n.serves, n.note,
      ])))
    } else {
      parts.push(table(['Component', 'Kind', 'Responsibility', 'Technology', 'Serves', 'Notes'], g.nodes.map(n => [n.name, STEREO[n.stereo] || 'Component', n.does, n.tech, n.serves, n.note])))
    }
    if (g.edges.length) parts.push(`**Relationships**\n\n${g.edges.map(e => `- ${readEdge(g, e)}`).join('\n')}`)
  }
  const tr = trace(doc, req)
  if (tr.rows.length) {
    parts.push('## Traceability')
    parts.push(table(['Requirement', 'Priority', 'What it says', 'Served by'], tr.rows.map(r => [r.id, r.priority, r.text, r.by.join(', ') || '**nothing yet**'])))
  }
  return `${parts.filter(Boolean).join('\n\n')}\n`
}

// Each requirement and the elements that serve it.
export function trace(doc, req) {
  const items = requirementItems(req)
  const by = {}
  for (const g of doc.diagrams) for (const n of g.nodes) for (const id of linksOf(n.serves)) (by[id] ||= []).push(n.name)
  return { rows: items.map(it => ({ ...it, by: [...new Set(by[it.id] || [])] })), unknown: Object.keys(by).filter(id => !items.some(it => it.id === id)) }
}

// ── A reviewer's checks ─────────────────────────────────────────────────────
// Each: { level: 'warn' | 'tip', gid, node?, edge?, message }.
export function checkDesign(doc, req) {
  const out = []
  const known = req ? new Set(requirementItems(req).map(it => it.id)) : null
  const names = requirementNames(req)
  for (const g of doc.diagrams) {
    const add = (level, message, at = {}) => out.push({ level, gid: g.id, ...at, message })
    const seen = {}
    for (const n of g.nodes) {
      const key = thingKey(n.name)
      if (blank(n.name)) add('warn', 'An element has no name.', { node: n.id })
      else if (seen[key]) add('warn', `Two elements are called “${n.name}”. Give each thing one name, and each name one thing.`, { node: n.id })
      seen[key] = true
      if (g.kind === 'class') {
        if (n.stereo === 'enumeration' && !n.attrs.length) add('warn', `${n.name} is an enumeration with no values.`, { node: n.id })
        else if (n.stereo === 'interface' && !n.ops.length) add('tip', `${n.name} is an interface with no operations: what does it promise?`, { node: n.id })
        else if (n.stereo !== 'interface' && n.stereo !== 'enumeration' && !n.attrs.length && !n.ops.length) add('tip', `${n.name} has no attributes or operations yet: what does it know, and what does it do?`, { node: n.id })
        const unnamed = [...n.attrs, ...n.ops].filter(m => blank(m.name)).length
        if (unnamed) add('warn', `${n.name} has ${unnamed} member${unnamed > 1 ? 's' : ''} without a name.`, { node: n.id })
        if (n.stereo !== 'enumeration' && n.attrs.some(a => !blank(a.name) && blank(a.type))) add('tip', `${n.name}: give each attribute a type, so a builder knows what it holds.`, { node: n.id })
      } else if (blank(n.does)) add('tip', `${n.name}: say what it is responsible for, in one sentence.`, { node: n.id })
      if (!g.edges.some(e => e.from === n.id || e.to === n.id) && g.nodes.length > 1) add('tip', `${n.name} isn’t connected to anything. Is something missing, or does it belong in another diagram?`, { node: n.id })
      if (known) {
        const links = linksOf(n.serves)
        const bad = links.filter(id => !known.has(id))
        if (bad.length) add('warn', `${n.name} serves ${bad.join(', ')}, which ${bad.length > 1 ? 'are' : 'is'} not in the requirements.`, { node: n.id })
        if (!links.length && g.kind === 'class' && n.stereo !== 'enumeration') add('tip', `${n.name} doesn’t say which requirement it serves. If none, is it needed?`, { node: n.id })
        if (names.size && g.kind === 'class' && !blank(n.name) && !names.has(key) && !['interface', 'enumeration'].includes(n.stereo) && !g.edges.some(e => e.kind === 'realization' && e.from === n.id)) add('tip', `“${n.name}” isn’t a term in the requirements’ glossary. Use the business’s word, or add it to the glossary.`, { node: n.id })
      }
    }
    const nodeName = id => g.nodes.find(n => n.id === id)?.name || '?'
    for (const e of g.edges) {
      const at = { edge: e.id }
      if (e.kind === 'composition' && !blank(e.fromMult) && !['1', '0..1'].includes(String(e.fromMult).trim())) add('warn', `${nodeName(e.from)} is made of ${nodeName(e.to)}, but a part belongs to one whole at a time: the whole’s end should be 1 or 0..1, not ${e.fromMult}.`, at)
      if (e.kind === 'realization' && g.nodes.find(n => n.id === e.to)?.stereo !== 'interface') add('tip', `${nodeName(e.from)} implements ${nodeName(e.to)}, which isn’t an interface. Mark it as one, or use inheritance.`, at)
      if (e.kind === 'inheritance' && g.nodes.find(n => n.id === e.to)?.stereo === 'interface') add('tip', `${nodeName(e.to)} is an interface: ${nodeName(e.from)} implements it rather than inheriting from it.`, at)
      if (e.kind === 'association' && blank(e.label) && blank(e.toMult)) add('tip', `${nodeName(e.from)} → ${nodeName(e.to)}: name the link with a verb and say how many, so it reads as a sentence.`, at)
      if (e.kind === 'dataflow' && blank(e.label)) add('tip', `${nodeName(e.from)} → ${nodeName(e.to)}: label what data moves.`, at)
    }
    // A class can't be a kind of itself, however far round.
    const parents = {}
    for (const e of g.edges) if (e.kind === 'inheritance') (parents[e.from] ||= []).push(e.to)
    for (const n of g.nodes) {
      const seenUp = new Set()
      const stack = [...(parents[n.id] || [])]
      while (stack.length) {
        const p = stack.pop()
        if (p === n.id) { add('warn', `${n.name} inherits from itself, through a loop of inheritance.`, { node: n.id }); break }
        if (seenUp.has(p)) continue
        seenUp.add(p)
        stack.push(...(parents[p] || []))
      }
    }
  }
  if (req) {
    for (const r of trace(doc, req).rows) {
      if (!r.by.length && r.kind === 'requirement' && /must/i.test(r.priority)) out.push({ level: 'warn', gid: null, message: `${r.id} is a Must, and nothing in the design serves it: “${r.text}”` })
    }
  }
  return out
}
