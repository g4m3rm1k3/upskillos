// Build a query by choosing: a table, the joins its foreign keys allow, columns, conditions, order.
// The query is kept by ids (tables, columns, relationships), so renames carry through, and the SQL
// is written from it each time, a clause per line, each with a sentence saying what it does.
//
// q = { nodes: [{ id, tableId, join?: { from, relId, dir: 'out'|'in', kind: 'INNER'|'LEFT' } }],
//       fields: [{ node, col }], where: [{ id, node, col, op, value }], order: [{ node, col, desc }],
//       limit, distinct }
// The first node is the FROM table; each other node is a table joined to an earlier one.
import { cellText, quoteId, relationships, sqlValue } from './model.js'

export const OPS = ['=', '<>', '<', '<=', '>', '>=', 'LIKE', 'IS NULL', 'IS NOT NULL']
const NO_VALUE = new Set(['IS NULL', 'IS NOT NULL'])
const OP_WORDS = { '=': 'is', '<>': 'is not', '<': 'is less than', '<=': 'is at most', '>': 'is more than', '>=': 'is at least', LIKE: 'matches', 'IS NULL': 'is empty', 'IS NOT NULL': 'is not empty' }

export const emptyQuery = tableId => ({ nodes: tableId ? [{ id: 'n0', tableId }] : [], fields: [], where: [], order: [], limit: 100, distinct: false })

let seq = 0
const newId = p => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`

// The tables in the query, each with its alias (its name, or name_2 when it comes in again) and
// how it was joined. Nodes whose table or link is gone are dropped, with what was joined to them.
export function queryNodes(design, q) {
  const tables = new Map(design.tables.map(t => [t.id, t]))
  const rels = new Map(relationships(design).map(r => [r.id, r]))
  const out = []
  const seen = new Map()
  for (const n of q.nodes || []) {
    const table = tables.get(n.tableId)
    if (!table) continue
    let join = null
    if (n.join) {
      const from = out.find(x => x.id === n.join.from)
      const rel = rels.get(n.join.relId)
      if (!from || !rel) continue
      join = { ...n.join, rel, fromNode: from }
    } else if (out.length) continue
    const k = (seen.get(table.name) || 0) + 1
    seen.set(table.name, k)
    out.push({ id: n.id, table, alias: k === 1 ? table.name : `${table.name}_${k}`, join })
  }
  // Tree order: each table straight after the table it hangs off (and after that table's earlier
  // joins), so the joins from one table sit together. Names stay as first given.
  const kids = new Map(out.map(n => [n.id, []]))
  for (const n of out) if (n.join) kids.get(n.join.from).push(n)
  const tree = []
  const walk = (n, depth) => { tree.push({ ...n, depth }); kids.get(n.id).forEach(k => walk(k, depth + 1)) }
  if (out.length) walk(out[0], 0)
  // fromNode points at the tree copies.
  const byId = new Map(tree.map(n => [n.id, n]))
  for (const n of tree) if (n.join) n.join = { ...n.join, fromNode: byId.get(n.join.from) }
  return tree
}

// Every join the query could take next: from each table already in it, along each foreign key
// it has (out: to the table it points at) and each foreign key pointing at it (in: its children).
export function joinOptions(design, q) {
  const nodes = queryNodes(design, q)
  const rels = relationships(design)
  const opts = []
  for (const n of nodes) {
    for (const r of rels) {
      if (r.from.id === n.table.id) opts.push({ from: n.id, relId: r.id, dir: 'out', label: `${n.alias} → ${r.to.name}`, how: `${n.alias}.${r.fromColumn.name} points at ${r.to.name}.${r.toColumn?.name}` })
      // A table that points at itself has both: up to its parent row, and down to its child rows.
      if (r.to.id === n.table.id) {
        opts.push({ from: n.id, relId: r.id, dir: 'in', label: `${n.alias} ← ${r.from.name}`, how: `${r.from.name}.${r.fromColumn.name} points at ${n.alias}.${r.toColumn?.name}` })
      }
    }
  }
  // The link a table was joined by, taken the other way, only leads back to the table it came from.
  // A link a table has already taken would only repeat that join: every row twice over.
  const taken = new Set(nodes.filter(n => n.join).map(n => `${n.join.from}|${n.join.relId}|${n.join.dir}`))
  return opts.filter(o => {
    const n = nodes.find(x => x.id === o.from)
    if (n.join && o.relId === n.join.relId && o.dir !== n.join.dir) return false
    return !taken.has(`${o.from}|${o.relId}|${o.dir}`)
  })
}

export function addJoin(design, q, opt, kind = 'INNER') {
  const rel = relationships(design).find(r => r.id === opt.relId)
  if (!rel) return q
  const tableId = opt.dir === 'out' ? rel.to.id : rel.from.id
  return { ...q, nodes: [...q.nodes, { id: newId('n'), tableId, join: { from: opt.from, relId: opt.relId, dir: opt.dir, kind } }] }
}

// Takes a table out of the query, with every table joined through it and what used them.
export function removeNode(q, id) {
  const gone = new Set([id])
  for (const n of q.nodes) if (n.join && gone.has(n.join.from)) gone.add(n.id)
  const keep = x => !gone.has(x.node)
  return { ...q, nodes: q.nodes.filter(n => !gone.has(n.id)), fields: q.fields.filter(keep), where: q.where.filter(keep), order: q.order.filter(keep) }
}

export const addCondition = (q, node, col) => ({ ...q, where: [...q.where, { id: newId('w'), node, col, op: '=', value: '' }] })

// The SQL, and a line per clause with what it does: { sql, lines: [{ sql, why }] }.
export function buildQuery(design, q) {
  const nodes = queryNodes(design, q)
  if (!nodes.length) return { sql: '', lines: [] }
  const byId = new Map(nodes.map(n => [n.id, n]))
  const many = nodes.length > 1
  const colOf = (nodeId, colId) => { const n = byId.get(nodeId); const c = n?.table.columns.find(x => x.id === colId); return n && c ? { n, c } : null }
  const ref = ({ n, c }) => (many ? `${quoteId(n.alias)}.${quoteId(c.name)}` : quoteId(c.name))
  const said = ({ n, c }) => (many ? `${n.alias}.${c.name}` : c.name)
  const lines = []

  const fields = q.fields.map(f => colOf(f.node, f.col)).filter(Boolean)
  const distinct = q.distinct ? 'DISTINCT ' : ''
  lines.push(fields.length
    ? { clause: 'select', sql: `SELECT ${distinct}${fields.map(ref).join(', ')}`, why: `Show ${fields.length === 1 ? 'this column' : `these ${fields.length} columns`}${q.distinct ? ', and each different row only once (DISTINCT)' : ''}.` }
    : { clause: 'select', sql: `SELECT ${distinct}*`, why: `Show every column${many ? ' of every table in the query' : ''} (*). Tick columns below to choose.` })

  const base = nodes[0]
  const as = n => (n.alias === n.table.name ? quoteId(n.table.name) : `${quoteId(n.table.name)} AS ${quoteId(n.alias)}`)
  lines.push({ clause: 'from', node: base.id, sql: `FROM ${as(base)}`, why: `Start with the rows of ${base.table.name}.` })

  for (const n of nodes.slice(1)) {
    const { rel, fromNode: a, dir, kind } = n.join
    const [child, parent] = dir === 'out' ? [a, n] : [n, a]
    const on = `${quoteId(child.alias)}.${quoteId(rel.fromColumn.name)} = ${quoteId(parent.alias)}.${quoteId(rel.toColumn?.name ?? '')}`
    const left = kind === 'LEFT'
    const why = dir === 'out'
      ? `Each ${a.alias} row meets the ${n.alias} row its ${rel.fromColumn.name} points at. ${left ? `A ${a.alias} row whose ${rel.fromColumn.name} is empty or points at nothing is kept, with empty (NULL) ${n.alias} columns (LEFT JOIN).` : `A ${a.alias} row with no match is dropped (INNER JOIN).`}`
      : !rel.many
        ? `Each ${a.alias} row meets its ${n.alias} row, if it has one: a 1 : 1 link, so no row repeats. ${left ? `A ${a.alias} row without one is kept, with empty (NULL) ${n.alias} columns (LEFT JOIN).` : `A ${a.alias} row without one is dropped (INNER JOIN).`}`
      : `Each ${a.alias} row meets every ${n.alias} row that points at it, so a ${a.alias} row shows once per ${n.alias} row. ${left ? `A ${a.alias} row with none is kept, with empty (NULL) ${n.alias} columns (LEFT JOIN).` : `A ${a.alias} row with none is dropped (INNER JOIN).`}`
    lines.push({ clause: 'join', node: n.id, sql: `${kind} JOIN ${as(n)} ON ${on}`, why })
  }

  const conds = q.where.map(w => ({ w, x: colOf(w.node, w.col) })).filter(({ w, x }) => x && (NO_VALUE.has(w.op) || String(w.value ?? '') !== ''))
  conds.forEach(({ w, x }, i) => {
    const value = NO_VALUE.has(w.op) ? '' : ` ${w.op === 'LIKE' ? `'${String(w.value).replace(/'/g, "''")}'` : sqlValue(String(w.value).trim(), x.c.type)}`
    const text = `${ref(x)} ${w.op}${value}`
    const shown = NO_VALUE.has(w.op) ? '' : ` ${w.value}`
    lines.push(i === 0
      ? { clause: 'where', sql: `WHERE ${text}`, why: `Keep only the rows where ${said(x)} ${OP_WORDS[w.op]}${shown}.${w.op === 'LIKE' ? ' In LIKE, % stands for any run of characters and _ for one.' : ''}` }
      : { clause: 'where', sql: `  AND ${text}`, why: `…and where ${said(x)} ${OP_WORDS[w.op]}${shown}: every condition must hold.` })
  })

  const order = q.order.map(o => ({ o, x: colOf(o.node, o.col) })).filter(({ x }) => x)
  if (order.length) {
    lines.push({ clause: 'order', sql: `ORDER BY ${order.map(({ o, x }) => `${ref(x)}${o.desc ? ' DESC' : ''}`).join(', ')}`, why: `Sort by ${order.map(({ o, x }) => `${said(x)} (${o.desc ? 'largest first' : 'smallest first'})`).join(', then ')}. Without ORDER BY, rows come in no promised order.` })
  }
  const limit = Number(q.limit)
  if (limit > 0) lines.push({ clause: 'limit', sql: `LIMIT ${Math.floor(limit)}`, why: `Stop after ${Math.floor(limit)} rows.` })

  return { sql: `${lines.map(l => l.sql).join('\n')};`, lines }
}

// ── Examples: queries worth learning, made from the table you start at ───────────
// Each is { id, title, teaches, q }. They work on any design: what they join and show is
// worked out from its keys.
const NAMEISH = /^(name|title|label|description|code)$/i
export function nameColumn(table) {
  const plain = table.columns.filter(c => !c.pk && !c.fk)
  return plain.find(c => NAMEISH.test(c.name)) || plain.find(c => /name|title|desc|code|label/i.test(c.name))
    || plain.find(c => /CHAR|TEXT|CLOB|STRING/i.test(c.type || '')) || null
}

export function queryRecipes(design, tableId) {
  const start = design.tables.find(t => t.id === tableId)
  if (!start) return []
  const rels = relationships(design)
  const out = []
  const base = emptyQuery(start.id)
  const pk = start.columns.filter(c => c.pk)
  const field = (node, c) => (c ? [{ node, col: c.id }] : [])

  // 1. A subtype as one complete record: up the chain while the whole key is also a foreign key.
  {
    let q = base, node = 'n0', table = start
    const chain = []
    for (let guard = 0; guard < 10; guard++) {
      const key = table.columns.filter(c => c.pk)
      const r = key.length === 1 && key[0].fk && rels.find(x => x.from.id === table.id && x.fromColumn.id === key[0].id && x.to.id !== table.id)
      if (!r || chain.includes(r.to.id)) break
      q = addJoin(design, q, { from: node, relId: r.id, dir: 'out' })
      node = q.nodes.at(-1).id
      table = r.to
      chain.push(table.id)
    }
    if (chain.length) {
      const names = chain.map(id => design.tables.find(t => t.id === id).name)
      // Every column once: the shared key only from the first table.
      const fields = q.nodes.flatMap((n, i) => design.tables.find(t => t.id === n.tableId).columns.filter(c => i === 0 || !c.pk).map(c => ({ node: n.id, col: c.id })))
      out.push({ id: 'whole', title: `Every ${start.name} as one complete record`, teaches: `${start.name} is a kind of ${names.join(', which is a kind of ')}. Its columns are split across ${chain.length + 1} tables that share one key; joining them up the chain puts each ${start.name} back together as one row, with every column it has. Empty columns are the ones this kind doesn’t use: tick “Hide empty columns” under the results.`, q: { ...q, fields } })
    }
  }

  // 2. The names behind its links (each lookup it points at), with LEFT so no row is lost.
  {
    const links = rels.filter(r => r.from.id === start.id && r.to.id !== start.id && !(r.fromColumn.pk && pk.length === 1) && nameColumn(r.to))
    if (links.length) {
      let q = base
      const fields = [...pk.map(c => ({ node: 'n0', col: c.id })), ...field('n0', nameColumn(start))]
      for (const r of links.slice(0, 4)) {
        q = addJoin(design, q, { from: 'n0', relId: r.id, dir: 'out' }, 'LEFT')
        fields.push({ node: q.nodes.at(-1).id, col: nameColumn(r.to).id })
      }
      out.push({ id: 'lookups', title: `Each ${start.name} with the names its links point at`, teaches: `A foreign key holds an ID, which means nothing to a reader. Joining to the table it points at swaps the ID for a name. LEFT JOIN, so a ${start.name} whose link is empty (or points at nothing) still shows, with an empty name; switch one to INNER and watch those rows disappear.`, q: { ...q, fields } })
    }
  }

  // 3. Each row with its child rows: the fan-out.
  const kids = rels.filter(r => r.to.id === start.id && r.from.id !== start.id && r.many)
  if (kids.length) {
    const r = kids[0]
    const q = addJoin(design, base, { from: 'n0', relId: r.id, dir: 'in' })
    const n1 = q.nodes.at(-1).id
    const kidKey = r.from.columns.filter(c => c.pk)
    out.push({ id: 'children', title: `Each ${start.name} with its ${r.from.name} rows`, teaches: `One ${start.name} can have many ${r.from.name} rows, so the join repeats the ${start.name} once for each. That’s not a mistake: it’s how one-to-many looks as rows. Count how often the same ${start.name} appears.`,
      q: { ...q, fields: [...pk.map(c => ({ node: 'n0', col: c.id })), ...field('n0', nameColumn(start)), ...kidKey.map(c => ({ node: n1, col: c.id })), ...field(n1, nameColumn(r.from))], order: pk.slice(0, 1).map(c => ({ node: 'n0', col: c.id, desc: false })) } })

    // 4. Rows nothing points at: LEFT JOIN, then keep the rows that found no match.
    const kidCol = r.fromColumn
    out.push({ id: 'orphans', title: `${start.name} rows that no ${r.from.name} points at`, teaches: `LEFT JOIN keeps every ${start.name}; where no ${r.from.name} matched, the ${r.from.name} columns are empty (NULL). Keeping only those rows finds the ones nothing uses. This pattern (LEFT JOIN … WHERE … IS NULL) answers “which X have no Y?”.`,
      q: { ...q, nodes: q.nodes.map(n => (n.join ? { ...n, join: { ...n.join, kind: 'LEFT' } } : n)), fields: [...pk.map(c => ({ node: 'n0', col: c.id })), ...field('n0', nameColumn(start))], where: [{ id: 'w0', node: n1, col: kidCol.id, op: 'IS NULL', value: '' }] } })
  }

  // 5. Find by text.
  const nc = nameColumn(start)
  if (nc) {
    out.push({ id: 'find', title: `Find ${start.name} rows by ${nc.name}`, teaches: `WHERE keeps only the rows that pass. LIKE compares text with a pattern: % is any run of characters, so %a% finds every ${nc.name} with an “a” in it. Change the value and run again.`,
      q: { ...base, fields: [...pk.map(c => ({ node: 'n0', col: c.id })), { node: 'n0', col: nc.id }], where: [{ id: 'w0', node: 'n0', col: nc.id, op: 'LIKE', value: '%a%' }], order: [{ node: 'n0', col: nc.id, desc: false }] } })
  }
  return out
}

// The rows as JSON objects, one per row (BLOBs as their hex), only the columns given.
export function rowsAsJson(columns, values, keep = columns.map((_, i) => i)) {
  const names = keep.map(i => columns[i])
  // Two columns with one name (a.ID and b.ID) get .2, .3 so neither is lost.
  const seen = new Map()
  const keys = names.map(n => { const k = (seen.get(n) || 0) + 1; seen.set(n, k); return k === 1 ? n : `${n}.${k}` })
  return values.map(r => Object.fromEntries(keep.map((i, k) => [keys[k], r[i] instanceof Uint8Array ? cellText(r[i]) : r[i]])))
}

// ── Seeing what a query does ─────────────────────────────────────────────────
// What one row of the result is, in words: "one supplier, with one of its stock_item rows, …".
export function rowMeaning(design, q) {
  const { start, parts } = rowParts(design, q)
  if (!start) return ''
  return `One row of the result is one ${start}${parts.length ? `, with ${parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`}` : ''}.`
}

// The same, in pieces: { start, parts }, for showing as a list when there are many joins.
export function rowParts(design, q) {
  const nodes = queryNodes(design, q)
  if (!nodes.length) return { start: '', parts: [] }
  const parts = nodes.slice(1).map(n => {
    const { rel, fromNode: a, dir, kind } = n.join
    const opt = kind === 'LEFT' ? ' (or none)' : ''
    if (dir === 'out') return `the ${n.alias} its ${a.alias}.${rel.fromColumn.name} points at${opt}`
    if (!rel.many) return `its ${n.alias} row${opt}`
    return `one of ${a.alias === nodes[0].alias ? 'its' : `that ${a.alias}’s`} ${n.alias} rows${opt}`
  })
  return { start: nodes[0].alias, parts }
}

// The SQL to count the rows after the FROM and after each join (before WHERE and LIMIT), so the
// count can be shown beside each step: where rows multiply, or drop, is where a query goes wrong.
export function stepCountSql(design, q) {
  const nodes = queryNodes(design, q)
  return nodes.map((_, k) => {
    const part = { ...q, nodes: q.nodes.filter(n => nodes.slice(0, k + 1).some(x => x.id === n.id)), fields: [], where: [], order: [], limit: 0, distinct: false }
    return `SELECT COUNT(*) FROM (${buildQuery(design, part).sql.replace(/;$/, '')})`
  })
}

// Mistakes the builder can't stop (each is valid SQL) but can point out.
// Returns [{ kind, text }].
export function queryWarnings(design, q) {
  const nodes = queryNodes(design, q)
  const warn = []
  // The same link taken twice from the same table.
  const seen = new Map()
  for (const n of nodes.slice(1)) {
    const k = `${n.join.from}|${n.join.relId}|${n.join.dir}`
    if (seen.has(k)) {
      const first = seen.get(k)
      warn.push({ kind: 'twice', text: `${n.alias} is joined the same way as ${first.alias}. Every ${n.join.fromNode.alias} row meets each of its ${first.table.name} rows once for every one of them: with 3, that’s 3 × 3 = 9 rows. Take one out, unless you want every pair (then add a condition, such as ${first.alias}.${first.table.columns.find(c => c.pk)?.name ?? 'id'} < ${n.alias}.${n.table.columns.find(c => c.pk)?.name ?? 'id'}).` })
    } else seen.set(k, n)
  }
  // Two one-to-many joins on separate branches multiply each other.
  const fans = nodes.slice(1).filter(n => n.join.dir === 'in' && n.join.rel.many)
  const branches = fans.filter((n, i) => fans.some((m, j) => j < i && !isUnder(nodes, n, m) && !isUnder(nodes, m, n) && `${m.join.from}|${m.join.relId}|${m.join.dir}` !== `${n.join.from}|${n.join.relId}|${n.join.dir}`))
  if (branches.length) {
    const [a, b] = [fans[0], branches[0]]
    warn.push({ kind: 'fan', text: `${a.alias} and ${b.alias} both bring in many rows, on separate branches, so they multiply: each ${a.alias} row is paired with each ${b.alias} row. A count of either will be too high. To see both, query them one at a time.` })
  }
  // A WHERE on a LEFT-joined table that rows with no match can’t pass: the LEFT does nothing.
  for (const w of q.where || []) {
    const n = nodes.find(x => x.id === w.node)
    if (n?.join?.kind === 'LEFT' && w.op !== 'IS NULL' && (w.op === 'IS NOT NULL' || String(w.value ?? '') !== '')) {
      warn.push({ kind: 'leftwhere', text: `The condition on ${n.alias} drops the rows the LEFT JOIN kept: where nothing matched, ${n.alias}’s columns are NULL, and NULL passes no comparison. So this LEFT JOIN works like an INNER JOIN. If that’s what you want, make it INNER; if not, test with IS NULL too.` })
      break
    }
  }
  return warn
}
const isUnder = (nodes, n, m) => { for (let x = n; x?.join; x = nodes.find(y => y.id === x.join.from)) if (x.join.from === m.id) return true; return false }

// Colours: the tables in a query take the studio's theme colours (colors.js).
export { tableColor } from './colors.js'
