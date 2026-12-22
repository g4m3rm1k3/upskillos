// UML Studio's document: the design of a piece of software, as class and component diagrams.
// Every element can say which requirement it serves (US-xx, FR-xx from a Requirements Studio
// project), so the design traces back to the PRD.
//
// doc      = { version, title, reqProjectId, diagrams: [diagram] }
// diagram  = { id, kind: 'class' | 'component', name, nodes: [node], edges: [edge] }
// class    = { id, name, stereo: '' | 'abstract' | 'interface' | 'enumeration', attrs, ops, serves, note, x, y }
//            attrs = [{ vis, name, type }], ops = [{ vis, name, params, ret }]; an enumeration's attrs are its values
// component= { id, name, stereo: 'component' | 'store' | 'external' | 'interface', does, tech, serves, note, x, y }
// edge     = { id, from, to, kind, label, fromMult, toMult }

export const blank = v => v == null || String(v).trim() === ''

export const CLASS_STEREOS = [['', 'Class'], ['abstract', 'Abstract class'], ['interface', 'Interface'], ['enumeration', 'Enumeration']]
export const COMPONENT_STEREOS = [['component', 'Component'], ['store', 'Data store'], ['external', 'External system'], ['interface', 'Interface']]
export const VIS = [['+', '+ public'], ['-', '- private'], ['#', '# protected'], ['~', '~ package']]

// Relationships. `from` is the element the sentence starts with.
export const CLASS_EDGES = {
  association: { label: 'Association', read: 'knows about', help: 'A plain link: one object holds a reference to another. Give it a verb and how many.' },
  aggregation: { label: 'Aggregation', read: 'has', help: 'A whole and its parts, where a part can exist on its own and belong elsewhere (a team has players).' },
  composition: { label: 'Composition', read: 'is made of', help: 'A whole that owns its parts: delete the whole and the parts go too (an order and its lines).' },
  inheritance: { label: 'Inheritance', read: 'is a kind of', help: 'The first is a special case of the second, and can be used wherever the second is expected.' },
  realization: { label: 'Implements', read: 'implements', help: 'The first does what the interface promises.' },
  dependency: { label: 'Dependency', read: 'uses', help: 'The first needs the second only for a moment, as a parameter or a call, without keeping it.' },
}
export const COMPONENT_EDGES = {
  uses: { label: 'Uses', read: 'uses', help: 'The first calls the second, through what the label names. A change to the second can break the first.' },
  dataflow: { label: 'Data flow', read: 'sends', help: 'Data moves this way. Label it with what moves.' },
}
export const edgeKinds = kind => (kind === 'class' ? CLASS_EDGES : COMPONENT_EDGES)

export function emptyDoc() {
  return { version: 1, title: '', reqProjectId: '', diagrams: [newDiagram('class', 'Classes', 1), newDiagram('component', 'Components', 2)] }
}

export function newDiagram(kind, name, n) {
  return { id: `d${n}`, kind, name, nodes: [], edges: [] }
}

// A saved or imported document, with every field present.
export function docOf(saved) {
  const d = { ...emptyDoc(), ...(saved || {}) }
  d.diagrams = (Array.isArray(saved?.diagrams) ? saved.diagrams : d.diagrams).map(g => ({
    id: g.id, kind: g.kind === 'component' ? 'component' : 'class', name: g.name || '',
    nodes: (g.nodes || []).map(n => nodeOf(g.kind, n)),
    edges: (g.edges || []).map(e => ({ label: '', fromMult: '', toMult: '', ...e })),
  }))
  return d
}

function nodeOf(kind, n) {
  return kind === 'component'
    ? { stereo: 'component', does: '', tech: '', serves: '', note: '', x: 0, y: 0, ...n }
    : { stereo: '', serves: '', note: '', x: 0, y: 0, ...n, attrs: (n.attrs || []).map(a => ({ vis: '+', name: '', type: '', ...a })), ops: (n.ops || []).map(o => ({ vis: '+', name: '', params: '', ret: '', ...o })) }
}

// Ids are a letter and a number, never reused within a document.
export function nextId(doc, letter) {
  const all = doc.diagrams.flatMap(g => [g.id, ...g.nodes.map(n => n.id), ...g.edges.map(e => e.id)])
  const max = all.filter(id => id?.[0] === letter).reduce((m, id) => Math.max(m, Number(id.slice(1)) || 0), 0)
  return `${letter}${max + 1}`
}

// ── Diagrams ────────────────────────────────────────────────────────────────
export function addDiagram(doc, kind) {
  const same = doc.diagrams.filter(g => g.kind === kind).length
  const base = kind === 'class' ? 'Classes' : 'Components'
  const g = { ...newDiagram(kind, same ? `${base} ${same + 1}` : base, 0), id: nextId(doc, 'd') }
  return { ...doc, diagrams: [...doc.diagrams, g] }
}
export const removeDiagram = (doc, id) => ({ ...doc, diagrams: doc.diagrams.filter(g => g.id !== id) })
export const updateDiagram = (doc, id, fn) => ({ ...doc, diagrams: doc.diagrams.map(g => (g.id === id ? fn(g) : g)) })
export const renameDiagram = (doc, id, name) => updateDiagram(doc, id, g => ({ ...g, name }))

// ── Elements ────────────────────────────────────────────────────────────────
// A new element goes right of the rightmost one in the top row, or starts a new row.
function freeSpot(g) {
  if (!g.nodes.length) return { x: 40, y: 40 }
  const right = Math.max(...g.nodes.map(n => n.x))
  return right > 900 ? { x: 40, y: Math.max(...g.nodes.map(n => n.y)) + 220 } : { x: right + 240, y: Math.min(...g.nodes.map(n => n.y)) }
}

export function addNode(doc, gid, patch = {}) {
  const id = nextId(doc, 'n')
  const g = doc.diagrams.find(x => x.id === gid)
  const name = patch.name || (g.kind === 'class' ? `Class${id.slice(1)}` : `Component ${id.slice(1)}`)
  const node = nodeOf(g.kind, { id, name, ...freeSpot(g), ...patch })
  return { doc: updateDiagram(doc, gid, x => ({ ...x, nodes: [...x.nodes, node] })), id }
}
export const updateNode = (doc, gid, id, patch) => updateDiagram(doc, gid, g => ({ ...g, nodes: g.nodes.map(n => (n.id === id ? { ...n, ...patch } : n)) }))
export const removeNode = (doc, gid, id) => updateDiagram(doc, gid, g => ({ ...g, nodes: g.nodes.filter(n => n.id !== id), edges: g.edges.filter(e => e.from !== id && e.to !== id) }))

// Attributes and operations of a class.
export function addMember(doc, gid, id, list) {
  const blankRow = list === 'attrs' ? { vis: '-', name: '', type: '' } : { vis: '+', name: '', params: '', ret: '' }
  return updateDiagram(doc, gid, g => ({ ...g, nodes: g.nodes.map(n => (n.id === id ? { ...n, [list]: [...n[list], blankRow] } : n)) }))
}
export const updateMember = (doc, gid, id, list, i, patch) => updateDiagram(doc, gid, g => ({ ...g, nodes: g.nodes.map(n => (n.id === id ? { ...n, [list]: n[list].map((m, j) => (j === i ? { ...m, ...patch } : m)) } : n)) }))
export const removeMember = (doc, gid, id, list, i) => updateDiagram(doc, gid, g => ({ ...g, nodes: g.nodes.map(n => (n.id === id ? { ...n, [list]: n[list].filter((_, j) => j !== i) } : n)) }))
export function moveMember(doc, gid, id, list, i, j) {
  return updateDiagram(doc, gid, g => ({ ...g, nodes: g.nodes.map(n => {
    if (n.id !== id || j < 0 || j >= n[list].length) return n
    const rows = [...n[list]]
    const [row] = rows.splice(i, 1)
    rows.splice(j, 0, row)
    return { ...n, [list]: rows }
  }) }))
}

// ── Relationships ───────────────────────────────────────────────────────────
export function addEdge(doc, gid, from, to, kind) {
  const id = nextId(doc, 'e')
  const g = doc.diagrams.find(x => x.id === gid)
  const k = kind || (g.kind === 'class' ? 'association' : 'uses')
  return { doc: updateDiagram(doc, gid, x => ({ ...x, edges: [...x.edges, { id, from, to, kind: k, label: '', fromMult: '', toMult: '' }] })), id }
}
export const updateEdge = (doc, gid, id, patch) => updateDiagram(doc, gid, g => ({ ...g, edges: g.edges.map(e => (e.id === id ? { ...e, ...patch } : e)) }))
export const removeEdge = (doc, gid, id) => updateDiagram(doc, gid, g => ({ ...g, edges: g.edges.filter(e => e.id !== id) }))
export const reverseEdge = (doc, gid, id) => updateDiagram(doc, gid, g => ({ ...g, edges: g.edges.map(e => (e.id === id ? { ...e, from: e.to, to: e.from, fromMult: e.toMult, toMult: e.fromMult } : e)) }))

// ── Reading the design aloud ────────────────────────────────────────────────
// A relationship as a sentence: the quickest check that it says what you meant.
const many = m => /\*|\.\.[2-9n]|^[2-9]|\d{2,}/.test(String(m || ''))
const countOf = m => {
  const s = String(m || '').trim()
  if (!s) return ''
  if (s === '1') return 'one'
  if (s === '0..1') return 'at most one'
  if (s === '*' || s === '0..*') return 'any number of'
  if (s === '1..*') return 'one or more'
  return s
}
const plural = (name, m) => {
  if (!many(m)) return name
  if (/(s|x|z|ch|sh)$/i.test(name)) return `${name}es`
  if (/[^aeiou]y$/i.test(name)) return `${name.slice(0, -1)}ies`
  return `${name}s`
}

export function readEdge(g, e) {
  const a = g.nodes.find(n => n.id === e.from)?.name || '?'
  const b = g.nodes.find(n => n.id === e.to)?.name || '?'
  const verb = String(e.label || '').trim()
  switch (e.kind) {
    case 'inheritance': return `A ${a} is a kind of ${b}: it can be used wherever a ${b} is expected.`
    case 'realization': return `${a} implements ${b}: it does everything ${b} promises.`
    case 'dependency': return `${a} uses ${b}${verb ? ` to ${verb}` : ''}, without keeping hold of it.`
    case 'composition': return `A ${a} is made of ${countOf(e.toMult) || 'some'} ${plural(b, e.toMult || '*')}; ${many(e.toMult || '*') ? 'they' : 'it'} can’t exist without the ${a}.`
    case 'aggregation': return `A ${a} has ${countOf(e.toMult) || 'some'} ${plural(b, e.toMult || '*')}, which can exist without it.`
    case 'uses': return `${a} uses ${b}${verb ? ` through ${verb}` : ''}.`
    case 'dataflow': return `${a} sends ${verb || 'data'} to ${b}.`
    default: {
      const fwd = `Each ${a} ${verb || 'is linked to'} ${countOf(e.toMult) || 'some'} ${plural(b, e.toMult || '*')}`
      const back = e.fromMult ? `; each ${b} belongs to ${countOf(e.fromMult)} ${plural(a, e.fromMult)}` : ''
      return `${fwd}${back}.`
    }
  }
}

export const memberText = (m, list) => (list === 'ops'
  ? `${m.vis || ''}${m.name || '?'}(${m.params || ''})${blank(m.ret) ? '' : `: ${m.ret}`}`
  : `${m.vis || ''}${m.name || '?'}${blank(m.type) ? '' : `: ${m.type}`}`)
export const enumText = m => m.name || '?'

export const docTitle = doc => String(doc?.title || '').trim() || 'Untitled design'
