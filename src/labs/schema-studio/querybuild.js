// Build a query by choosing: a table, the joins its foreign keys allow, columns, conditions, order.
// The query is kept by ids (tables, columns, relationships), so renames carry through, and the SQL
// is written from it each time, a clause per line, each with a sentence saying what it does.
//
// q = { nodes: [{ id, tableId, join?: { from, relId, dir: 'out'|'in', kind: 'INNER'|'LEFT' } }],
//       fields: [{ node, col }], where: [{ id, node, col, op, value }], order: [{ node, col, desc }],
//       limit, distinct }
// The first node is the FROM table; each other node is a table joined to an earlier one.
import { quoteId, relationships, sqlValue } from './model.js'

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
  return out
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
  return opts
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
    ? { sql: `SELECT ${distinct}${fields.map(ref).join(', ')}`, why: `Show ${fields.length === 1 ? 'this column' : `these ${fields.length} columns`}${q.distinct ? ', and each different row only once (DISTINCT)' : ''}.` }
    : { sql: `SELECT ${distinct}*`, why: `Show every column${many ? ' of every table in the query' : ''} (*). Tick columns below to choose.` })

  const base = nodes[0]
  const as = n => (n.alias === n.table.name ? quoteId(n.table.name) : `${quoteId(n.table.name)} AS ${quoteId(n.alias)}`)
  lines.push({ sql: `FROM ${as(base)}`, why: `Start with the rows of ${base.table.name}.` })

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
    lines.push({ sql: `${kind} JOIN ${as(n)} ON ${on}`, why })
  }

  const conds = q.where.map(w => ({ w, x: colOf(w.node, w.col) })).filter(({ w, x }) => x && (NO_VALUE.has(w.op) || String(w.value ?? '') !== ''))
  conds.forEach(({ w, x }, i) => {
    const value = NO_VALUE.has(w.op) ? '' : ` ${w.op === 'LIKE' ? `'${String(w.value).replace(/'/g, "''")}'` : sqlValue(String(w.value).trim(), x.c.type)}`
    const text = `${ref(x)} ${w.op}${value}`
    const shown = NO_VALUE.has(w.op) ? '' : ` ${w.value}`
    lines.push(i === 0
      ? { sql: `WHERE ${text}`, why: `Keep only the rows where ${said(x)} ${OP_WORDS[w.op]}${shown}.${w.op === 'LIKE' ? ' In LIKE, % stands for any run of characters and _ for one.' : ''}` }
      : { sql: `  AND ${text}`, why: `…and where ${said(x)} ${OP_WORDS[w.op]}${shown}: every condition must hold.` })
  })

  const order = q.order.map(o => ({ o, x: colOf(o.node, o.col) })).filter(({ x }) => x)
  if (order.length) {
    lines.push({ sql: `ORDER BY ${order.map(({ o, x }) => `${ref(x)}${o.desc ? ' DESC' : ''}`).join(', ')}`, why: `Sort by ${order.map(({ o, x }) => `${said(x)} (${o.desc ? 'largest first' : 'smallest first'})`).join(', then ')}. Without ORDER BY, rows come in no promised order.` })
  }
  const limit = Number(q.limit)
  if (limit > 0) lines.push({ sql: `LIMIT ${Math.floor(limit)}`, why: `Stop after ${Math.floor(limit)} rows.` })

  return { sql: `${lines.map(l => l.sql).join('\n')};`, lines }
}
