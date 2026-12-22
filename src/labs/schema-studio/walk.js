// The table walk: one table at a time, in the order a database is learned (tables that point at
// nothing first, then what hangs off them). For each table it shows what the design already says
// (columns, sample rows, who it points at, the pattern its keys make) and asks the two questions
// only a person can answer: what one row is (0.3 Glossary) and why the table exists (2.1).
// Answers go straight into the document rows linked to the table, so they follow its renames.
import { docDataOf } from './docs.js'
import { relationships } from './model.js'

const blank = v => v == null || String(v).trim() === ''

// The glossary row and the 2.1 row linked to a table (or undefined).
const termRow = (data, id) => data.glossary.find(r => r.link?.t === id && !r.link.c)
const candRow = (data, id) => data.candidates.find(r => r.link?.t === id)

// How deep a table sits: 0 for one that points at no other table, else one more than the deepest
// table it points at. A loop of foreign keys stops counting where it comes back round.
function depths(design) {
  const parents = new Map(design.tables.map(t => [t.id, []]))
  for (const r of relationships(design)) if (r.from.id !== r.to.id) parents.get(r.from.id).push(r.to.id)
  const memo = new Map()
  const depth = (id, seen) => {
    if (memo.has(id)) return memo.get(id)
    if (seen.has(id)) return 0
    seen.add(id)
    const d = parents.get(id).reduce((m, p) => Math.max(m, depth(p, seen) + 1), 0)
    seen.delete(id)
    memo.set(id, d)
    return d
  }
  for (const t of design.tables) depth(t.id, new Set())
  return memo
}

// Every table the document covers, in walking order, with its answers so far.
// Returns [{ table, depth, meaning, reason, aka, done }].
export function walkTables(design) {
  const data = docDataOf(design)
  const out = new Set(data.excludeTables || [])
  const depth = depths(design)
  return design.tables
    .map((table, i) => ({ table, i, depth: depth.get(table.id) ?? 0 }))
    .filter(x => !out.has(x.table.name))
    .sort((a, b) => a.depth - b.depth || a.i - b.i)
    .map(({ table, depth }) => {
      const meaning = termRow(data, table.id)?.meaning ?? ''
      const reason = candRow(data, table.id)?.reason ?? ''
      const aka = termRow(data, table.id)?.aka ?? ''
      return { table, depth, meaning, reason, aka, done: !blank(meaning) && !blank(reason) }
    })
}

// What the keys and links of a table suggest, in plain words: the patterns worth learning to spot.
export function tableClues(design, table) {
  const rels = relationships(design)
  const out = rels.filter(r => r.from.id === table.id && r.to.id !== table.id)
  const into = rels.filter(r => r.to.id === table.id && r.from.id !== table.id)
  const self = rels.filter(r => r.from.id === table.id && r.to.id === table.id)
  const pk = table.columns.filter(c => c.pk)
  const clues = []
  const names = list => [...new Set(list)].join(', ')
  if (!pk.length) clues.push({ kind: 'nokey', text: 'It has no primary key, so nothing stops two rows being exactly the same. Ask what makes one row different from another.' })
  if (pk.length === 1 && pk[0].fk) {
    clues.push({ kind: 'subtype', text: `Its key is also a key of ${pk[0].fk.table}, so each row adds detail to one ${pk[0].fk.table} row. That’s a subtype: a ${pk[0].fk.table} of one particular kind, with the columns only that kind has.` })
  } else if (pk.length > 1 && pk.every(c => c.fk)) {
    clues.push({ kind: 'junction', text: `Its key is made of keys from ${names(pk.map(c => c.fk.table))}. Each row pairs them up: a junction, which is how a many-to-many relationship is stored.` })
  } else if (pk.length > 1) {
    clues.push({ kind: 'composite', text: `Its key is ${pk.length} columns together (${pk.map(c => c.name).join(', ')}): only that combination is unique. Ask why one column alone isn’t enough.` })
  }
  const parents = out.filter(r => !(r.fromColumn.pk && pk.length === 1))
  if (parents.length) {
    // Must (the link can't be empty) or may (it can): what a row needs before it can exist.
    const each = parents.map(r => `${r.optional ? 'may' : 'must'} belong to one ${r.to.name} (through ${r.fromColumn.name})`)
    const list = each.length === 1 ? each[0] : `${each.slice(0, -1).join(', ')} and ${each.at(-1)}`
    clues.push({ kind: 'child', text: `Each row ${list}.${parents.some(r => r.optional) ? ' “May” means the link can be empty: the row can exist without it.' : ''}` })
  }
  if (!out.length && into.length && table.columns.length <= 3) {
    clues.push({ kind: 'lookup', text: `A short table that points at nothing, and ${names(into.map(r => r.from.name))} point${into.length === 1 ? 's' : ''} at it: probably a lookup, a list of allowed values with a name for each.` })
  } else if (into.length) {
    const kids = [...new Set(into.map(r => r.from.name))]
    clues.push({ kind: 'parent', text: `${kids.length} table${kids.length === 1 ? ' points' : 's point'} at it (${kids.slice(0, 6).join(', ')}${kids.length > 6 ? '…' : ''}): other things hang off it.` })
  }
  if (self.length) clues.push({ kind: 'tree', text: `It points at itself through ${names(self.map(r => r.fromColumn.name))}: a row can belong to another row of the same table, like a tree or a list of parts inside parts.` })
  if (!out.length && !into.length && !self.length) clues.push({ kind: 'alone', text: 'No other table points at it and it points at none: it stands alone. Ask what it’s used with.' })
  if (!table.rows?.length) clues.push({ kind: 'norows', text: 'It has no sample rows: read the column names, or add a few made-up rows on the Database tab.' })
  return clues
}

// Writes one answer for a table: 'meaning' or 'aka' into its 0.3 row, 'reason' into its 2.1 row.
// A missing row is added, linked to the table, so a project started anywhere can be walked.
export function setTableAnswer(design, tableId, field, value) {
  const table = design.tables.find(t => t.id === tableId)
  if (!table) return design
  const data = docDataOf(design)
  let { glossary, candidates } = data
  if (field === 'meaning' || field === 'aka') {
    glossary = termRow(data, tableId)
      ? glossary.map(r => (r.link?.t === tableId && !r.link.c ? { ...r, [field]: value } : r))
      : [...glossary, { term: table.name, meaning: '', aka: '', [field]: value, link: { t: tableId } }]
  } else if (field === 'reason') {
    const pk = table.columns.filter(c => c.pk)
    candidates = candRow(data, tableId)
      ? candidates.map(r => (r.link?.t === tableId ? { ...r, reason: value } : r))
      : [...candidates, { ref: '', candidate: table.name, decision: pk.length > 1 && pk.every(c => c.fk) ? 'Entity (junction)' : 'Entity', reason: value, link: { t: tableId } }]
  } else return design
  return { ...design, docData: { ...(design.docData || {}), glossary, candidates } }
}

// The side panel while walking: how to read a table, and the patterns the clues name.
export const WALK_HELP = `## Reading a table

**What it is.** Going through a database one table at a time and writing, in your own words, what one row is and why the table is there.

**Why it matters.** Column names are written for the program, not for people. Until someone says what a row *is*, every query is a guess. Your answers become 0.3 Glossary (the meaning) and 2.1 (the reason).

**How to do it.**

1. Start with the tables that point at nothing: everything else is described in terms of them.
2. Read the key first. It says what makes one row different from another.
3. Read the arrows (→). Each one says the row belongs to a row of another table.
4. Look at two or three sample rows and say one of them out loud: “this row is …”.
5. Then ask what the database couldn’t record without the table.

**The patterns the clues name.**

| Pattern | How to spot it | What it means |
|---|---|---|
| Lookup | Few columns, points at nothing, others point at it | A list of allowed values, each with a name |
| Subtype | Its whole key is also a key of another table | One kind of the other thing, with the columns only that kind has |
| Junction | Its key is two or more keys from other tables | A pairing: how many-to-many is stored |
| Composite key | Two or more columns together are the key | Only the combination is unique: ask why |
| Tree | It points at itself | Rows inside rows: parts of parts, folders in folders |
| No key | No primary key | Nothing stops duplicates: ask what makes a row unique |

**A good answer** is one sentence a new teammate could check against a row: “one cutting tool in the library, with its sizes”, not “tool data”.
`
