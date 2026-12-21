// One project, many views: the tables, the document and Scratch name the same things, so they
// are kept in step here. Start from any of them (a database, SQL, the document, Scratch) and
// the others follow.
//
// Links. A document row that stands for a table or column carries its id:
//   glossary row   { term, …, link: { t, c? } }     the term is that table's (or column's) name
//   2.1 candidate  { candidate, …, link: { t } }    the candidate is that table
//   process touch  { thing, crud, tableId }        the step touches that table
//   1.3 rule       { text, type, where, auto: { kind, t, c } }   a rule the design enforces
// A linked name and its table's name are one name: rename either and the other follows. A row
// whose name matches a table (thingKey: "Owners" is owner) is linked to it as soon as both
// exist; a linked row cleared to blank lets go. Rules from the design are rewritten from it
// until their text is edited (then `edited`), and go when their constraint goes.
// Scratch items made into columns carry { tableId, colId } and follow that column's name.
//
// syncDesign(prev, next) runs on every edit (index.jsx's commit): it returns `next` itself
// when nothing needs changing, so an edit that touches no names costs one pass and no copy.
import { relationships, renameTable, updateColumn } from './model.js'
import { docDataOf, emptyDocData } from './docs.js'
import { thingKey } from './mapping.js'

const blank = v => v == null || String(v).trim() === ''
const byId = design => new Map((design?.tables || []).map(t => [t.id, t]))
const colOf = (tables, l) => tables.get(l?.t)?.columns.find(c => c.id === l.c)
// A link's table or column name, or undefined if it's gone.
const nameOf = (tables, l) => (l?.c ? colOf(tables, l)?.name : tables.get(l?.t)?.name)

// Where a name lives: { t } for a table; { t, c } for a column, when only one table has it.
function findByName(design, name) {
  const k = thingKey(name)
  if (!k) return null
  const t = design.tables.find(x => thingKey(x.name) === k)
  if (t) return { t: t.id }
  const hits = design.tables.flatMap(x => x.columns.filter(c => thingKey(c.name) === k).map(c => ({ t: x.id, c: c.id })))
  return hits.length === 1 ? hits[0] : null
}

// ── Rules the design enforces ────────────────────────────────────────────────
// One per foreign key, UNIQUE column and CHECK: { key, text, type, where, auto }.
export function designRules(design) {
  const out = []
  const tables = byId(design)
  for (const r of relationships(design)) {
    out.push({
      auto: { kind: 'fk', t: r.from.id, c: r.fromColumn.id },
      type: !r.many ? 'One-to-one' : r.optional ? 'Optional one-to-many' : 'Mandatory one-to-many',
      where: 'Foreign key',
    })
  }
  for (const t of design.tables) {
    const pks = t.columns.filter(c => c.pk)
    for (const c of t.columns) {
      if (c.unique && !(c.pk && pks.length === 1)) out.push({ auto: { kind: 'unique', t: t.id, c: c.id }, type: 'Uniqueness', where: 'UNIQUE constraint' })
      if (!blank(c.check)) out.push({ auto: { kind: 'check', t: t.id, c: c.id }, type: 'Validation', where: 'CHECK constraint' })
    }
  }
  return out.map(r => { const text = ruleText(tables, r.auto, design); return { ...r, text, generated: text } }).filter(r => r.text)
}

const autoKey = a => `${a.kind}:${a.t}:${a.c}`

// The rule's sentence, from the design as it is now ('' when its constraint is gone).
function ruleText(tables, a, design) {
  const t = tables.get(a.t)
  const c = t?.columns.find(x => x.id === a.c)
  if (!c) return ''
  if (a.kind === 'fk') {
    if (!c.fk) return ''
    const parent = design.tables.find(x => x.name === c.fk.table)
    if (!parent) return ''
    const soleKey = c.pk && t.columns.filter(x => x.pk).length === 1
    // Its whole key is the parent's key: a subtype, one table per kind of thing.
    if (soleKey) return `Every ${t.name} is also a ${parent.name}: it shares that row’s key, so it adds columns only that kind has (${t.name}.${c.name} → ${parent.name}.${c.fk.column}).`
    const one = c.unique
    const must = c.notNull || c.pk
    const many = one ? `each ${parent.name} has at most one ${t.name}` : `each ${parent.name} can have many ${t.name} rows`
    return `Each ${t.name} ${must ? 'must belong to' : 'may belong to'} one ${parent.name}; ${many} (${t.name}.${c.name} → ${parent.name}.${c.fk.column}).`
  }
  if (a.kind === 'unique') return c.unique ? `No two ${t.name} rows have the same ${c.name}.` : ''
  if (a.kind === 'check') return blank(c.check) ? '' : `Every ${t.name}.${c.name} must satisfy ${String(c.check).trim()}.`
  return ''
}

// ── Starting from a design: what it already says, in the document ────────────
// Adds what's missing (never touches a row already there):
//   2.1  one candidate per table: an entity (a junction when its key is made of foreign keys)
//   0.3  one glossary term per table, its meaning left for you to write
//   1.3  one rule per foreign key, UNIQUE column and CHECK, with where it's enforced
//   0.1  the name, if blank (the file's name)
// Returns { design, added: { candidates, glossary, rules } }.
export function fillFromDesign(design, { name } = {}) {
  const data = docDataOf(design)
  const tables = design.tables
  const linkedT = rows => new Set(rows.map(r => r.link?.t).filter(Boolean))
  const hasCand = linkedT(data.candidates)
  const candidates = tables.filter(t => !hasCand.has(t.id) && !data.candidates.some(r => thingKey(r.candidate) === thingKey(t.name)))
    .map(t => ({ ref: '', candidate: t.name, decision: isJunction(t) ? 'Entity (junction)' : 'Entity', reason: '', link: { t: t.id } }))
  const hasTerm = new Set(data.glossary.filter(r => r.link && !r.link.c).map(r => r.link.t))
  const glossary = tables.filter(t => !hasTerm.has(t.id) && !data.glossary.some(r => thingKey(r.term) === thingKey(t.name)))
    .map(t => ({ term: t.name, meaning: '', aka: '', link: { t: t.id } }))
  const haveRule = new Set(data.rules.filter(r => r.auto).map(r => autoKey(r.auto)))
  const rules = designRules(design).filter(r => !haveRule.has(autoKey(r.auto)))
  const header = blank(data.header.name) && !blank(name) ? { ...data.header, name: String(name).trim() } : data.header
  const docData = {
    ...(design.docData || {}),
    header,
    candidates: [...data.candidates, ...candidates],
    glossary: [...data.glossary, ...glossary],
    rules: [...data.rules, ...rules],
  }
  return { design: { ...design, docData }, added: { candidates: candidates.length, glossary: glossary.length, rules: rules.length } }
}

// A junction table: its primary key is two or more columns, all of them foreign keys.
const isJunction = t => { const pk = t.columns.filter(c => c.pk); return pk.length > 1 && pk.every(c => c.fk) }

// ── Keeping everything in step ───────────────────────────────────────────────
export function syncDesign(prev, next) {
  if (!next) return next
  let design = next
  const before = byId(prev)
  // 1. Names typed in the document rename the design (a linked row changed while its table
  //    didn't). Done first, so the rest sees the new names.
  design = docRenames(before, design)
  // 2. The design's renames reach every name-only reference (tables left out, 4.2's
  //    "Tables and columns", Scratch items in columns).
  design = designRenames(before, design)
  // 3. Links: follow the design, let go of what's gone, link what newly matches; and the
  //    rules the design enforces are rewritten from it.
  design = relinkDoc(design)
  return design
}

// Linked rows whose text no longer matches their table, where the table kept its name: the
// row was edited, so the table takes the row's name. Returns the design (same if none).
function docRenames(before, design) {
  if (!design.docData) return design
  const data = design.docData
  const now = byId(design)
  const wants = [] // [{ l, name }]
  const check = (l, text) => {
    if (!l || blank(text)) return
    const cur = nameOf(now, l)
    const old = nameOf(before, l)
    if (cur === undefined || old === undefined || cur !== old) return
    if (thingKey(text) !== thingKey(cur)) wants.push({ l, name: String(text).trim() })
  }
  ;(data.glossary || []).forEach(r => check(r.link, r.term))
  ;(data.candidates || []).forEach(r => check(r.link, r.candidate))
  ;(data.processes || []).forEach(p => (p.steps || []).forEach(st => (st.touches || []).forEach(t => check(t.tableId ? { t: t.tableId } : null, t.thing))))
  if (!wants.length) return design
  let d = design
  const done = new Set()
  for (const w of wants) {
    const k = w.l.c ? `${w.l.t}.${w.l.c}` : w.l.t
    if (done.has(k)) continue
    done.add(k)
    d = w.l.c ? updateColumn(d, w.l.t, w.l.c, { name: w.name }) : renameTable(d, w.l.t, w.name)
  }
  return d
}

// The design's renames, in references that hold only a name.
function designRenames(before, design) {
  const tRen = new Map() // old name → new name
  const cRen = new Map() // "table.col" (old) → "table.col" (new); colId → new name
  const colName = new Map()
  for (const t of design.tables) {
    const o = before.get(t.id)
    if (!o) continue
    if (o.name !== t.name) tRen.set(o.name, t.name)
    for (const c of t.columns) {
      const oc = o.columns.find(x => x.id === c.id)
      if (oc && (oc.name !== c.name || o.name !== t.name)) { cRen.set(`${o.name}.${oc.name}`, `${t.name}.${c.name}`); if (oc.name !== c.name) colName.set(c.id, c.name) }
    }
  }
  if (!tRen.size && !cRen.size) return design
  let d = design
  if (d.docData) {
    const data = d.docData
    const patch = {}
    if ((data.excludeTables || []).some(n => tRen.has(n))) patch.excludeTables = data.excludeTables.map(n => tRen.get(n) ?? n)
    if ((data.trace || []).length) {
      const trace = data.trace.map(r => {
        const where = renameInList(r.where, tRen, cRen)
        return where === r.where ? r : { ...r, where }
      })
      if (trace.some((r, i) => r !== data.trace[i])) patch.trace = trace
    }
    if (Object.keys(patch).length) d = { ...d, docData: { ...data, ...patch } }
  }
  const items = d.scratch?.items
  if (items?.some(i => colName.has(i.colId))) d = { ...d, scratch: { ...d.scratch, items: items.map(i => (colName.has(i.colId) ? { ...i, name: colName.get(i.colId) } : i)) } }
  return d
}

// "owner, pet.name; visit" with each table or table.column renamed.
function renameInList(text, tRen, cRen) {
  if (blank(text)) return text
  return String(text).replace(/[^\s,;]+/g, tok => {
    const m = /^(.*?)([.)]?)$/.exec(tok)
    const core = m[1]
    if (cRen.has(core)) return cRen.get(core) + m[2]
    if (tRen.has(core)) return tRen.get(core) + m[2]
    return tok
  })
}

// Links follow the design: names copied in, gone links dropped, new matches linked, and
// design rules rewritten (or removed with their constraint). Scratch items in a deleted
// column go back to the list.
function relinkDoc(design) {
  let d = design
  const tables = byId(d)
  const items = d.scratch?.items
  if (items?.some(i => i.colId && i.tableId && !colOf(tables, { t: i.tableId, c: i.colId }))) {
    d = { ...d, scratch: { ...d.scratch, items: items.map(i => (i.colId && i.tableId && !colOf(tables, { t: i.tableId, c: i.colId }) ? { ...i, tableId: '', colId: '' } : i)) } }
  }
  if (!d.docData) return d
  const data = d.docData
  const patch = {}

  // Glossary terms and 2.1 candidates.
  const follow = (rows, field, ok = () => true) => {
    let changed = false
    const out = (rows || []).map(r => {
      if (r.link) {
        const name = nameOf(tables, r.link)
        if (name === undefined || blank(r[field])) { changed = true; const { link, ...rest } = r; return rest } // eslint-disable-line no-unused-vars
        if (r[field] !== name && thingKey(r[field]) !== thingKey(name)) { changed = true; return { ...r, [field]: name } }
        return r
      }
      const hit = !blank(r[field]) && ok(r) && findByName(d, r[field])
      if (hit && (field === 'term' || !hit.c)) { changed = true; return { ...r, link: hit } }
      return r
    })
    return changed ? out : null
  }
  const g = follow(data.glossary, 'term'); if (g) patch.glossary = g
  const c = follow(data.candidates, 'candidate', r => blank(r.decision) || /^entit/i.test(r.decision)); if (c) patch.candidates = c

  // Things the process steps touch.
  if ((data.processes || []).length) {
    let changed = false
    const processes = data.processes.map(p => {
      let pc = false
      const steps = (p.steps || []).map(st => {
        let sc = false
        const touches = (st.touches || []).map(t => {
          if (t.tableId) {
            const tb = tables.get(t.tableId)
            if (!tb || blank(t.thing)) { sc = true; const { tableId, ...rest } = t; return rest } // eslint-disable-line no-unused-vars
            if (thingKey(t.thing) !== thingKey(tb.name)) {
              sc = true
              const attrsFor = thingKey(st.attrsFor) === thingKey(t.thing) ? tb.name : null
              if (attrsFor) st = { ...st, attrsFor }
              return { ...t, thing: tb.name }
            }
            return t
          }
          const hit = !blank(t.thing) && findByName(d, t.thing)
          if (hit && !hit.c) { sc = true; return { ...t, tableId: hit.t } }
          return t
        })
        if (!sc) return st
        pc = true
        return { ...st, touches }
      })
      if (!pc) return p
      changed = true
      return { ...p, steps }
    })
    if (changed) patch.processes = processes
  }

  // Rules the design enforces.
  if ((data.rules || []).some(r => r.auto)) {
    let changed = false
    const rules = []
    for (const r of data.rules) {
      if (!r.auto) { rules.push(r); continue }
      const text = ruleText(tables, r.auto, d)
      if (!text) {
        changed = true
        if (r.edited) { const { auto, ...rest } = r; rules.push(rest) } // eslint-disable-line no-unused-vars
        continue
      }
      if (r.edited || r.text === text) { rules.push(r); continue }
      if (r.generated !== undefined && r.text !== r.generated) { changed = true; rules.push({ ...r, edited: true }); continue }
      changed = true
      rules.push({ ...r, text, generated: text })
    }
    if (changed) patch.rules = rules
  }

  return Object.keys(patch).length ? { ...d, docData: { ...data, ...patch } } : d
}

// The document's rows that stand for a table or column, for showing a link (DocsView).
export const linkedName = (design, l) => nameOf(byId(design), l)

// ── The document, not yet in the design ─────────────────────────────────────
// Things the document names that no table is: 2.1 entities, the things process steps touch,
// and step attributes that aren't columns of their table (or in Scratch already).
// Returns { things: [{ name, from }], attrs: [{ name, group, from }] }.
export function docOnly(design) {
  const data = { ...emptyDocData(), ...(design.docData || {}) }
  const tableKeys = new Set(design.tables.map(t => thingKey(t.name)))
  const scratchKeys = new Set((design.scratch?.items || []).map(i => `${thingKey(i.name)}|${thingKey(i.group)}`))
  const groupKeys = new Set((design.scratch?.items || []).map(i => thingKey(i.group)).filter(Boolean))
  const seen = new Set()
  const things = []
  const add = (name, from) => {
    const k = thingKey(name)
    if (!k || tableKeys.has(k) || seen.has(k)) return
    seen.add(k)
    things.push({ name: String(name).trim(), from, inScratch: groupKeys.has(k) })
  }
  data.candidates.forEach((r, i) => { if (/^entit/i.test(r.decision || '')) add(r.candidate, `2.1 row ${i + 1}`) })
  ;(data.processes || []).forEach((p, pi) => (p.steps || []).forEach((st, si) => (st.touches || []).forEach(t => add(t.thing, `P${pi + 1} step ${si + 1}`))))
  const attrs = []
  const seenA = new Set()
  ;(data.processes || []).forEach((p, pi) => (p.steps || []).forEach((st, si) => {
    const target = String(st.attrsFor || (st.touches || []).find(t => (t.crud || []).includes('C'))?.thing || (st.touches || [])[0]?.thing || '').trim()
    const table = design.tables.find(t => thingKey(t.name) === thingKey(target))
    const cols = new Set((table?.columns || []).map(c => thingKey(c.name)))
    String(st.attrs ?? '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).forEach(name => {
      const k = `${thingKey(name)}|${thingKey(target)}`
      if (cols.has(thingKey(name)) || scratchKeys.has(k) || seenA.has(k)) return
      seenA.add(k)
      attrs.push({ name, group: target, from: `P${pi + 1} step ${si + 1}` })
    })
  }))
  return { things, attrs }
}
