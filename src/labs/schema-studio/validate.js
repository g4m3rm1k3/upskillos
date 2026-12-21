// The design checker: everything a reviewer (or SQLite) would object to, as a list of problems
// each pointing at a table or column. 'error' = SQLite will refuse it or it is not a valid
// design; 'warning' = it works but is likely wrong; 'info' = worth a look.
import { analyzeTable } from './model.js'

const RESERVED = new Set(['add', 'all', 'alter', 'and', 'as', 'between', 'by', 'case', 'check', 'column', 'constraint', 'create', 'default', 'delete', 'distinct', 'drop', 'else', 'exists', 'foreign', 'from', 'group', 'having', 'in', 'index', 'insert', 'into', 'is', 'join', 'limit', 'not', 'null', 'on', 'or', 'order', 'primary', 'references', 'select', 'set', 'table', 'then', 'to', 'union', 'unique', 'update', 'values', 'when', 'where'])

// The family a type belongs to, for comparing an FK with the key it points at.
const family = type => {
  const t = (type || '').toUpperCase()
  if (/INT/.test(t)) return 'integer'
  if (/CHAR|TEXT|CLOB/.test(t)) return 'text'
  if (/REAL|FLOA|DOUB|DEC|NUM/.test(t)) return 'number'
  if (/DATE|TIME/.test(t)) return 'date'
  if (/BOOL/.test(t)) return 'boolean'
  if (/BLOB/.test(t)) return 'blob'
  return t
}
const style = name => (/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(name) ? 'snake_case' : /^[a-z][a-zA-Z0-9]*$/.test(name) && /[A-Z]/.test(name) ? 'camelCase' : /^[A-Z][a-zA-Z0-9]*$/.test(name) ? 'PascalCase' : null)

export function validateDesign(design) {
  const out = []
  const add = (level, text, t, c, why) => out.push({ level, text, why, tableId: t?.id ?? null, columnId: c?.id ?? null, where: t ? (c ? `${t.name}.${c.name}` : t.name) : 'design' })
  const byName = new Map()
  for (const t of design.tables) {
    const key = t.name.toLowerCase()
    if (byName.has(key)) add('error', `Two tables are named ${t.name}.`, t)
    byName.set(key, t)
  }

  for (const t of design.tables) {
    if (!t.name.trim()) add('error', 'A table has no name.', t)
    else if (RESERVED.has(t.name.toLowerCase())) add('warning', `“${t.name}” is an SQL keyword; it must be quoted everywhere it is used. Rename it (e.g. ${t.name}s).`, t)
    else if (/\s/.test(t.name)) add('warning', `“${t.name}” has a space; it must be quoted everywhere. Use an underscore.`, t)
    const pk = t.columns.filter(c => c.pk)
    if (!pk.length) add('error', 'No primary key: nothing identifies a row.', t, null, 'Mark the column (or columns) that identify a row as PK.')
    if (!t.columns.length) add('error', 'The table has no columns.', t)
    const seen = new Set()
    for (const c of t.columns) {
      const n = c.name.toLowerCase()
      if (!c.name.trim()) add('error', 'A column has no name.', t, c)
      if (seen.has(n)) add('error', `Two columns are named ${c.name}.`, t, c)
      seen.add(n)
      if (c.name && RESERVED.has(n)) add('warning', `“${c.name}” is an SQL keyword; it must be quoted. Rename it.`, t, c)
      else if (/\s/.test(c.name)) add('warning', `“${c.name}” has a space; use an underscore.`, t, c)
      if (!c.type?.trim()) add('warning', 'No data type.', t, c)
      else if (/^(VAR)?CHAR$/i.test(c.type.trim())) add('info', `${c.type} without a length. Most databases want one, e.g. ${c.type}(50).`, t, c)

      if (c.fk?.table) {
        const parent = design.tables.find(x => x.name === c.fk.table)
        const target = parent?.columns.find(x => x.name === c.fk.column)
        if (!parent) add('error', `Foreign key to a table that doesn’t exist: ${c.fk.table}.`, t, c)
        else if (!target) add('error', `Foreign key to a column that doesn’t exist: ${c.fk.table}.${c.fk.column}.`, t, c)
        else {
          const parentPk = parent.columns.filter(x => x.pk)
          const unique = (target.pk && parentPk.length === 1) || target.unique
          if (!unique) {
            if (design.foreignKeys === false) add('warning', `References ${parent.name}.${target.name}, which isn’t that table’s whole primary key or UNIQUE. Foreign key checks are off, so SQLite accepts it, but it can never be checked.`, t, c, 'A foreign key must point at a key: something that identifies exactly one row. A column shared by several rows (a group or collection ID) needs a table of its own for the key to point at.')
            else add('error', `References ${parent.name}.${target.name}, which isn’t that table’s whole primary key or UNIQUE. SQLite refuses it (“foreign key mismatch”).`, t, c, 'A foreign key must point at a key: something that identifies exactly one row.')
          }
          if (family(c.type) !== family(target.type)) add('warning', `Type ${c.type || '?'} doesn’t match ${parent.name}.${target.name} (${target.type || '?'}).`, t, c, 'A foreign key holds the same kind of value as the key it points at.')
        }
      } else if (!c.pk && /(_id|Id|ID)$/.test(c.name)) {
        const base = c.name.replace(/(_id|Id|ID)$/, '').toLowerCase()
        const guess = design.tables.find(x => x.id !== t.id && [base, `${base}s`, `${base}es`].includes(x.name.toLowerCase()))
        add('info', `Looks like a foreign key${guess ? ` to ${guess.name}` : ''}, but it isn’t one.`, t, c, 'Set its Foreign key, or drag from it to the table it points at.')
      }
    }
    const a = analyzeTable(t)
    if (a.intended) add('info', `Left in ${a.form} on purpose (${a.issues.length} repeated fact${a.issues.length === 1 ? '' : 's'}).`, t, null, 'Untick “Keep it this way” on the table to see them as warnings again.')
    else for (const i of a.issues) add('warning', i.why, t, t.columns.find(c => c.name === i.column))
    if (a.assumed) add('info', 'Functional dependencies not checked yet (badge 3NF?).', t, null, 'Enter them on the Normalization tab, or tick Reviewed.')
  }

  // One naming style for the whole design.
  const styles = new Map()
  for (const t of design.tables) for (const n of [t.name, ...t.columns.map(c => c.name)]) {
    const s = style(n)
    if (s) styles.set(s, (styles.get(s) ?? 0) + 1)
  }
  if (styles.size > 1) {
    const [main] = [...styles].sort((a, b) => b[1] - a[1])[0]
    add('info', `Names mix ${[...styles.keys()].join(', ')}. Most are ${main}; pick one style for the whole design.`)
  }

  const linked = new Set()
  for (const t of design.tables) for (const c of t.columns) if (c.fk?.table) { linked.add(t.name); linked.add(c.fk.table) }
  if (design.tables.length > 1) for (const t of design.tables) if (!linked.has(t.name)) add('info', 'Not related to any other table.', t)

  const rank = { error: 0, warning: 1, info: 2 }
  return out.sort((a, b) => rank[a.level] - rank[b.level])
}
