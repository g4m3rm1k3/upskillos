// Schema Studio's design as data, and everything computed from it: the SQL script, the
// normal form of each table, and the 3NF split. The UI only edits a design through the
// functions here, so every rule lives in one place and is tested in model.test.js.
//
// design  = { tables: [table] }
// table   = { id, name, x, y, columns: [column], rows: [[cell]] }   rows follow column order
// column  = { id, name, type, pk, notNull, unique, check, default, fk: {table, column} | null,
//             dependsOn: [columnName] }   dependsOn empty = decided by the primary key
import { closure } from '../db-shared/fd.js'

export const FK_ACTIONS = ['CASCADE', 'SET NULL', 'SET DEFAULT', 'RESTRICT']

export const TYPES = ['INTEGER', 'TEXT', 'REAL', 'NUMERIC', 'BOOLEAN', 'DATE', 'DATETIME', 'BLOB', 'VARCHAR(255)', 'DECIMAL(10,2)']

let seq = 0
export const newId = prefix => `${prefix}${Date.now().toString(36)}${(seq++).toString(36)}`

export function newColumn(name = 'column', extra = {}) {
  return { id: newId('c'), name, type: 'TEXT', pk: false, notNull: false, unique: false, check: '', default: '', fk: null, dependsOn: [], ...extra }
}

export function newTable(name, x = 40, y = 40) {
  return {
    id: newId('t'), name, x, y,
    columns: [newColumn(`${name}_id`, { type: 'INTEGER', pk: true, notNull: true })],
    rows: [],
  }
}

export const emptyDesign = () => ({ tables: [] })

export function uniqueTableName(design, base = 'table') {
  const names = new Set(design.tables.map(t => t.name))
  if (!names.has(base)) return base
  let i = 2
  while (names.has(`${base}_${i}`)) i++
  return `${base}_${i}`
}

// ── edits (each returns a new design) ────────────────────────────────────────

export const updateTable = (design, id, patch) => ({
  ...design,
  tables: design.tables.map(t => (t.id === id ? { ...t, ...patch } : t)),
})

// Renaming a table or column also renames every reference to it, so FKs and FDs never dangle.
// A table's name as the start of its ID column: "Order Line" → order_line.
export const idStem = name => String(name ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

// Renames a table. Its ID column, if named for the old name (new_table_id, or the only key
// ending in _id while the name was blank), is renamed to <new name>_id, and so are the foreign
// keys in other tables that reference it under that same name.
export function renameTable(design, id, name) {
  const table = design.tables.find(t => t.id === id)
  const renamed = renameTableOnly(design, id, name)
  const oldStem = idStem(table?.name)
  const newStem = idStem(name)
  if (!table || !newStem || oldStem === newStem) return renamed
  const pks = table.columns.filter(c => c.pk)
  const idCol = oldStem ? table.columns.find(c => c.name === `${oldStem}_id`) : (pks.length === 1 && /_id$/.test(pks[0].name) ? pks[0] : null)
  const to = `${newStem}_id`
  if (!idCol || table.columns.some(c => c.name === to)) return renamed
  let d = updateColumn(renamed, id, idCol.id, { name: to })
  for (const t of d.tables) {
    for (const c of t.columns) {
      if (t.id !== id && c.fk?.table === name && c.fk.column === to && c.name === idCol.name && !t.columns.some(x => x.name === to)) d = updateColumn(d, t.id, c.id, { name: to })
    }
  }
  return d
}

function renameTableOnly(design, id, name) {
  const old = design.tables.find(t => t.id === id)?.name
  return {
    ...design,
    tables: design.tables.map(t => ({
      ...t,
      name: t.id === id ? name : t.name,
      columns: t.columns.map(c => (c.fk?.table === old ? { ...c, fk: { ...c.fk, table: name } } : c)),
    })),
  }
}

export function removeTable(design, id) {
  const name = design.tables.find(t => t.id === id)?.name
  return {
    ...design,
    tables: design.tables.filter(t => t.id !== id).map(t => ({
      ...t,
      columns: t.columns.map(c => (c.fk?.table === name ? { ...c, fk: null } : c)),
    })),
  }
}

export function addColumn(design, tableId, column = newColumn()) {
  return {
    ...design,
    tables: design.tables.map(t => (t.id === tableId
      ? { ...t, columns: [...t.columns, column], rows: t.rows.map(r => [...r, '']) }
      : t)),
  }
}

export function updateColumn(design, tableId, colId, patch) {
  const table = design.tables.find(t => t.id === tableId)
  const old = table?.columns.find(c => c.id === colId)
  if (!old) return design
  const renamed = patch.name !== undefined && patch.name !== old.name
  // A TEXT column made the primary key becomes INTEGER when its values are empty or whole numbers.
  if (patch.pk && !old.pk && patch.type === undefined && old.type === 'TEXT') {
    const k = table.columns.indexOf(old)
    if (table.rows.every(r => /^\d*$/.test(String(r[k] ?? '').trim()))) patch = { ...patch, type: 'INTEGER' }
  }
  return updateColumnIn(design, table, old, patch, renamed)
}

// Every foreign key has the type of the column it references: set when the link is made, and
// followed when that column's type changes. Returns the design unchanged when all match.
export function fkTypesMatch(design) {
  const typeOf = new Map(design.tables.flatMap(t => t.columns.map(c => [`${t.name}.${c.name}`, c.type])))
  let changed = false
  const tables = design.tables.map(t => {
    let tc = false
    const columns = t.columns.map(c => {
      const want = c.fk ? typeOf.get(`${c.fk.table}.${c.fk.column}`) : undefined
      if (!want || want === c.type) return c
      tc = true
      return { ...c, type: want }
    })
    if (!tc) return t
    changed = true
    return { ...t, columns }
  })
  return changed ? { ...design, tables } : design
}

// A table with no primary key gets <table>_id, INTEGER, first, numbered 1, 2… in its rows.
export function addIdKey(design, tableId) {
  const t = design.tables.find(x => x.id === tableId)
  if (!t || t.columns.some(c => c.pk)) return design
  let name = `${idStem(t.name) || 'table'}_id`
  for (let n = 2; t.columns.some(c => c.name === name); n++) name = `${idStem(t.name)}_id_${n}`
  return updateTable(design, tableId, { columns: [newColumn(name, { type: 'INTEGER', pk: true, notNull: true }), ...t.columns], rows: t.rows.map((r, i) => [String(i + 1), ...r]) })
}

// The rules kept on every change: foreign key types match, keys in order.
export const tidyDesign = design => keysInOrder(fkTypesMatch(design))

// Column order in every table: primary key columns first, then the other columns, then
// foreign keys last (a column that is both, as in a junction table, counts as primary key).
// Order within each block is kept, and the sample rows move with their columns. Tables
// already in order are returned as they are, so a design already in order is unchanged.
const keyRank = c => (c.pk ? 0 : c.fk ? 2 : 1)
export function keysInOrder(design) {
  let changed = false
  const tables = design.tables.map(t => {
    const order = t.columns.map((c, k) => k).sort((x, y) => keyRank(t.columns[x]) - keyRank(t.columns[y]) || x - y)
    if (order.every((k, i) => k === i)) return t
    changed = true
    return { ...t, columns: order.map(k => t.columns[k]), rows: t.rows.map(r => order.map(k => r[k] ?? '')) }
  })
  return changed ? { ...design, tables } : design
}

function updateColumnIn(design, table, old, patch, renamed) {
  const tableId = table.id
  const colId = old.id
  return {
    ...design,
    tables: design.tables.map(t => ({
      ...t,
      columns: t.columns.map(c => {
        let next = c
        if (t.id === tableId && c.id === colId) next = { ...c, ...patch }
        if (renamed && t.id === tableId && c.dependsOn.includes(old.name)) {
          next = { ...next, dependsOn: next.dependsOn.map(d => (d === old.name ? patch.name : d)) }
        }
        if (renamed && c.fk?.table === table.name && c.fk.column === old.name) {
          next = { ...next, fk: { ...next.fk, column: patch.name } }
        }
        return next
      }),
    })),
  }
}

export function removeColumn(design, tableId, colId) {
  const table = design.tables.find(t => t.id === tableId)
  const idx = table.columns.findIndex(c => c.id === colId)
  const name = table.columns[idx]?.name
  return {
    ...design,
    tables: design.tables.map(t => {
      const columns = t.columns
        .filter(c => !(t.id === tableId && c.id === colId))
        .map(c => {
          let next = c
          if (t.id === tableId && c.dependsOn.includes(name)) next = { ...next, dependsOn: c.dependsOn.filter(d => d !== name) }
          if (c.fk?.table === table.name && c.fk.column === name) next = { ...next, fk: null }
          return next
        })
      return t.id === tableId ? { ...t, columns, rows: t.rows.map(r => r.filter((_, i) => i !== idx)) } : { ...t, columns }
    }),
  }
}

export function moveColumn(design, tableId, colId, delta) {
  const table = design.tables.find(t => t.id === tableId)
  const i = table.columns.findIndex(c => c.id === colId)
  const j = i + delta
  if (j < 0 || j >= table.columns.length) return design
  const swap = arr => { const a = [...arr]; [a[i], a[j]] = [a[j], a[i]]; return a }
  return updateTable(design, tableId, { columns: swap(table.columns), rows: table.rows.map(swap) })
}

// ── relationships ────────────────────────────────────────────────────────────

// One per FK column. `many` is false when the FK column is itself unique (or the whole PK):
// then each parent has at most one child, a 1 : 1. `optional` is a nullable FK: a child may
// have no parent.
export function relationships(design) {
  const rels = []
  for (const t of design.tables) {
    const pkCols = t.columns.filter(c => c.pk)
    for (const c of t.columns) {
      if (!c.fk?.table) continue
      const target = design.tables.find(x => x.name === c.fk.table)
      if (!target) continue
      const soleKey = c.pk && pkCols.length === 1
      rels.push({
        id: `${t.id}.${c.id}`,
        from: t, fromColumn: c,
        to: target, toColumn: target.columns.find(x => x.name === c.fk.column) || target.columns.find(x => x.pk),
        many: !(c.unique || soleKey),
        optional: !c.notNull && !c.pk,
        childRequired: !!c.fk.childRequired,
      })
    }
  }
  return rels
}

// The symbol at each end of a relationship, and the column properties behind it.
// Child (FK) end: how many children a parent has. "many" is the FK column not being UNIQUE;
// "at least one" can't be enforced by a plain FK in SQL, so it is kept as a documented rule.
// Parent end: whether a child must have a parent, which is the FK column's NOT NULL.
export const CHILD_ENDS = [
  { id: 'zero-many', label: 'Zero or many', many: true, min: 0 },
  { id: 'one-many', label: 'One or many', many: true, min: 1, note: 'SQL can’t enforce “at least one” with a foreign key; it’s recorded as a rule.' },
  { id: 'zero-one', label: 'Zero or one', many: false, min: 0, note: 'Makes the FK column UNIQUE (a 1 : 1).' },
  { id: 'one-one', label: 'Exactly one', many: false, min: 1, note: 'UNIQUE FK; “at least one” is recorded as a rule.' },
]
export const PARENT_ENDS = [
  { id: 'one', label: 'Exactly one', optional: false, note: 'The FK column is NOT NULL.' },
  { id: 'zero-one', label: 'Zero or one', optional: true, note: 'The FK column may be NULL.' },
]
export const childEndOf = c => CHILD_ENDS.find(e => e.many === !c.unique && e.min === (c.fk?.childRequired ? 1 : 0)).id
export const parentEndOf = c => (c.notNull || c.pk ? 'one' : 'zero-one')
export function childEndPatch(c, id) {
  const e = CHILD_ENDS.find(x => x.id === id)
  return { unique: !e.many, fk: { ...c.fk, childRequired: e.min === 1 } }
}
export const parentEndPatch = id => ({ notNull: !PARENT_ENDS.find(x => x.id === id).optional })

// ── SQL out ──────────────────────────────────────────────────────────────────

// SQLite's keywords: a table or column named one (an "Update" column, say) must be quoted.
const KEYWORDS = new Set(('ABORT ACTION ADD AFTER ALL ALTER ALWAYS ANALYZE AND AS ASC ATTACH AUTOINCREMENT BEFORE BEGIN BETWEEN BY CASCADE CASE CAST CHECK COLLATE COLUMN COMMIT CONFLICT CONSTRAINT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP DATABASE DEFAULT DEFERRABLE DEFERRED DELETE DESC DETACH DISTINCT DO DROP EACH ELSE END ESCAPE EXCEPT EXCLUDE EXCLUSIVE EXISTS EXPLAIN FAIL FILTER FIRST FOLLOWING FOR FOREIGN FROM FULL GENERATED GLOB GROUP GROUPS HAVING IF IGNORE IMMEDIATE IN INDEX INDEXED INITIALLY INNER INSERT INSTEAD INTERSECT INTO IS ISNULL JOIN KEY LAST LEFT LIKE LIMIT MATCH MATERIALIZED NATURAL NO NOT NOTHING NOTNULL NULL NULLS OF OFFSET ON OR ORDER OTHERS OUTER OVER PARTITION PLAN PRAGMA PRECEDING PRIMARY QUERY RAISE RANGE RECURSIVE REFERENCES REGEXP REINDEX RELEASE RENAME REPLACE RESTRICT RETURNING RIGHT ROLLBACK ROW ROWS SAVEPOINT SELECT SET TABLE TEMP TEMPORARY THEN TIES TO TRANSACTION TRIGGER UNBOUNDED UNION UNIQUE UPDATE USING VACUUM VALUES VIEW VIRTUAL WHEN WHERE WINDOW WITH WITHOUT').split(' '))
export const quoteId = name => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !KEYWORDS.has(String(name).toUpperCase()) ? name : `"${String(name).replace(/"/g, '""')}"`)

export function sqlValue(v, type) {
  if (v === '' || v === null || v === undefined) return 'NULL'
  if (/^(NULL)$/i.test(v)) return 'NULL'
  if (/^X'(?:[0-9a-f]{2})*'$/i.test(v)) return v
  if (/INT|REAL|NUM|DEC|FLOAT|DOUBLE/i.test(type) && /^-?\d+(\.\d+)?$/.test(String(v))) return String(v)
  return `'${String(v).replace(/'/g, "''")}'`
}

function defaultSql(v, type) {
  if (/^(CURRENT_TIMESTAMP|CURRENT_DATE|CURRENT_TIME|NULL|TRUE|FALSE)$/i.test(v) || /^\(.*\)$/.test(v)) return v
  return sqlValue(v, type)
}

// Parents before children, so the script runs top to bottom with foreign keys on.
export function orderedTables(design) {
  const out = []
  const seen = new Set()
  const visit = (t, path = new Set()) => {
    if (seen.has(t.id) || path.has(t.id)) return
    path.add(t.id)
    for (const c of t.columns) {
      const parent = c.fk && design.tables.find(x => x.name === c.fk.table && x.id !== t.id)
      if (parent) visit(parent, path)
    }
    seen.add(t.id)
    out.push(t)
  }
  design.tables.forEach(t => visit(t))
  return out
}

export function tableSql(t) {
  const pkCols = t.columns.filter(c => c.pk)
  const inlinePk = pkCols.length === 1
  const lines = t.columns.filter(c => c.name.trim()).map(c => {
    const parts = [`  ${quoteId(c.name)}`, c.type || 'TEXT']
    if (c.pk && inlinePk) parts.push('PRIMARY KEY')
    if (c.notNull && !(c.pk && inlinePk)) parts.push('NOT NULL')
    if (c.unique && !c.pk) parts.push('UNIQUE')
    if (c.default !== '' && c.default !== undefined) parts.push(`DEFAULT ${defaultSql(c.default, c.type)}`)
    if (c.check?.trim()) parts.push(`CHECK (${c.check.trim()})`)
    if (c.fk?.table) {
      parts.push(`REFERENCES ${quoteId(c.fk.table)}(${quoteId(c.fk.column)})`)
      if (c.fk.onDelete) parts.push(`ON DELETE ${c.fk.onDelete}`)
      if (c.fk.onUpdate) parts.push(`ON UPDATE ${c.fk.onUpdate}`)
    }
    return parts.join(' ')
  })
  if (pkCols.length > 1) lines.push(`  PRIMARY KEY (${pkCols.map(c => quoteId(c.name)).join(', ')})`)
  return `CREATE TABLE ${quoteId(t.name)} (\n${lines.join(',\n')}\n);`
}

export function insertSql(t) {
  if (!t.rows.length) return ''
  const cols = t.columns.map(c => quoteId(c.name)).join(', ')
  const values = t.rows.map(r => `  (${t.columns.map((c, i) => sqlValue(r[i], c.type)).join(', ')})`)
  return `INSERT INTO ${quoteId(t.name)} (${cols}) VALUES\n${values.join(',\n')};`
}

export function designSql(design, { withRows = true } = {}) {
  const tables = orderedTables(design)
  // A design can switch foreign key checks off (design.foreignKeys === false), as databases
  // like Mastercam's tool libraries are built: the keys are documented but never checked.
  const parts = [`PRAGMA foreign_keys = ${design.foreignKeys === false ? 'OFF' : 'ON'};`, ...tables.map(tableSql)]
  if (withRows) parts.push(...tables.map(insertSql).filter(Boolean))
  return parts.join('\n\n') + '\n'
}

// ── SQL in ───────────────────────────────────────────────────────────────────

// From dbEngine's introspectSchema. The script was run by real SQLite, so the design is
// exactly what SQLite understood. CHECK constraints are read back from each table's SQL.
export function designFromSchema(schema) {
  const perRow = Math.max(2, Math.ceil(Math.sqrt(schema.tables.length || 1)))
  return {
    tables: schema.tables.map((t, i) => ({
      id: newId('t'),
      name: t.name,
      x: 40 + (i % perRow) * 320,
      y: 40 + Math.floor(i / perRow) * 280,
      columns: t.columns.map(c => newColumn(c.name, {
        type: c.type || 'TEXT',
        pk: c.pk > 0,
        notNull: c.notNull || c.pk > 0,
        unique: c.unique && !(c.pk > 0),
        default: c.defaultValue === null || c.defaultValue === undefined ? '' : String(c.defaultValue).replace(/^'(.*)'$/, '$1'),
        check: checkFor(t.createSql, c.name),
        fk: c.fk ? {
          table: c.fk.table, column: c.fk.column,
          onDelete: c.fk.onDelete === 'NO ACTION' ? '' : c.fk.onDelete || '',
          onUpdate: c.fk.onUpdate === 'NO ACTION' ? '' : c.fk.onUpdate || '',
        } : null,
      })),
      rows: (t.previewRows || []).map(r => r.map(cellText)),
    })),
  }
}

// A value read from SQLite as sample-row text. A BLOB (bytes, e.g. a 16-byte ID) becomes a
// SQL hex literal, X'0a1b…', which sqlValue writes back unquoted, so it round-trips.
export function cellText(v) {
  if (v === null || v === undefined) return ''
  if (v instanceof Uint8Array) return `X'${Array.from(v, b => b.toString(16).padStart(2, '0')).join('')}'`
  return String(v)
}

// The parts of a CREATE TABLE's body, split at its top-level commas (not those inside
// brackets, quotes or a CHECK's own parentheses).
function bodyParts(createSql = '') {
  const open = createSql.indexOf('(')
  if (open < 0) return []
  const parts = []
  let depth = 0
  let cur = ''
  let quote = null
  for (let i = open + 1; i < createSql.length; i++) {
    const ch = createSql[i]
    if (quote) { cur += ch; if (ch === quote) quote = null; continue }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; cur += ch; continue }
    if (ch === '[') { quote = ']'; cur += ch; continue }
    if (ch === '(') depth++
    if (ch === ')') { if (depth === 0) break; depth-- }
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; continue }
    cur += ch
  }
  if (cur.trim()) parts.push(cur.trim())
  return parts
}
const unquote = n => n.replace(/^["`[]|["`\]]$/g, '')

// The CHECK on a column's own definition, e.g. `price REAL CHECK (price >= 0)`, wherever it
// sits in the statement (one line or many).
function checkFor(createSql = '', colName) {
  const def = bodyParts(createSql).find(p => {
    const m = /^("[^"]*"|`[^`]*`|\[[^\]]*\]|[^\s(]+)/.exec(p)
    return m && unquote(m[1]).toLowerCase() === String(colName).toLowerCase()
  })
  if (!def) return ''
  const at = def.search(/\bCHECK\s*\(/i)
  if (at < 0) return ''
  let depth = 0
  const start = def.indexOf('(', at)
  for (let i = start; i < def.length; i++) {
    if (def[i] === '(') depth++
    if (def[i] === ')' && --depth === 0) return def.slice(start + 1, i).trim()
  }
  return ''
}

// ── normalization ────────────────────────────────────────────────────────────

// A table's functional dependencies: each non-key column is decided by its dependsOn (or the
// key); a UNIQUE NOT NULL column, like the key, decides every column (it is a candidate key).
export function tableFds(t) {
  const names = t.columns.map(c => c.name)
  const key = t.columns.filter(c => c.pk).map(c => c.name)
  const fds = []
  for (const c of t.columns) {
    if (c.pk) continue
    const det = c.dependsOn.filter(d => names.includes(d) && d !== c.name)
    fds.push({ from: det.length ? det : key, to: [c.name] })
  }
  for (const c of t.columns) {
    if (c.unique && c.notNull && !c.pk) fds.push({ from: [c.name], to: names.filter(n => n !== c.name) })
  }
  if (key.length) fds.push({ from: key, to: names.filter(n => !key.includes(n)) })
  return fds
}

const label = cols => (cols.length === 1 ? cols[0] : `(${cols.join(', ')})`)

// Each non-key column's verdict:
//   whole  — decided by the key, or by another candidate key: fine
//   part   — decided by part of a composite key: breaks 2NF
//   nonkey — decided by a column that isn't a key: breaks 3NF (key → X → column)
export function analyzeTable(t) {
  const names = t.columns.map(c => c.name)
  const key = t.columns.filter(c => c.pk).map(c => c.name)
  if (!key.length) {
    return { form: 'none', key, issues: [], label: 'no key', assumed: false, message: 'No primary key: nothing identifies a row, so the table isn’t even in 1NF. Mark the column(s) that identify a row as PK.' }
  }
  const fds = tableFds(t)
  const issues = []
  for (const c of t.columns) {
    if (c.pk) continue
    const det = c.dependsOn.filter(d => names.includes(d) && d !== c.name)
    if (!det.length) continue
    const decided = closure(det, fds)
    if (names.every(n => decided.has(n))) continue
    if (det.every(d => key.includes(d))) {
      issues.push({ column: c.name, verdict: 'part', det, why: `${c.name} is decided by ${label(det)}, which is only part of the key ${label(key)}. It repeats on every row that shares ${label(det)} (breaks 2NF).` })
    } else {
      issues.push({ column: c.name, verdict: 'nonkey', det, why: `${c.name} is decided by ${label(det)}, which isn’t a key: ${label(key)} → ${label(det)} → ${c.name}. It repeats on every row with the same ${label(det)} (breaks 3NF).` })
    }
  }
  const form = issues.some(i => i.verdict === 'part') ? '1NF' : issues.length ? '2NF' : '3NF'
  // With no FD entered, "3NF" only means "nobody has said otherwise": the studio has assumed
  // the key decides every column. Say so, unless the table is marked reviewed (or can't be
  // anything else: one non-key column and a one-column key).
  const nonKey = t.columns.filter(c => !c.pk).length
  const assumed = form === '3NF' && !t.fdReviewed && !t.columns.some(c => c.dependsOn.length) && (nonKey >= 2 || key.length > 1)
  // A table can be left below 3NF on purpose (denormalized, usually so reads skip a join).
  // Its issues stay listed for teaching, but they are a choice now, not a mistake.
  const intended = !!t.keepForm && (form === '1NF' || form === '2NF')
  if (intended) {
    return {
      form, key, issues, assumed: false, intended, label: `${form} ✓`,
      message: `Left in ${form} on purpose (denormalized). Reads skip a join, but every copy of a repeated value must be changed together, or the copies disagree.`,
    }
  }
  const message = assumed
    ? 'Not checked yet: no functional dependencies are entered, so this assumes the key decides every column. Enter them on the Normalization tab (or tick “Reviewed” if the key really does decide everything).'
    : form === '3NF'
      ? 'In 3NF: every non-key column is decided by the key, the whole key, and nothing but the key.'
      : form === '1NF'
        ? 'In 1NF only: some columns depend on part of the composite key. Split them out (see the 3NF split).'
        : 'In 2NF but not 3NF: some columns depend on another non-key column. Split them out (see the 3NF split).'
  return { form, key, issues, message, assumed, label: assumed ? '3NF?' : form }
}

// The badge style for an analysis: ok, warn, bad, or unknown (not checked yet).
export const formClass = a => (a.assumed ? 'unknown' : a.form === '3NF' || a.intended ? 'ok' : a.form === 'none' ? 'bad' : 'warn')

function tableNameFor(det, taken) {
  const base = det.length === 1 ? det[0].replace(/_(id|code|no|num|ref|key)$/i, '').replace(/(?<=[a-z])(Id|ID|Code|No|Num|Ref|Key)$/, '') || det[0] : det.join('_')
  let name = base === det[0] ? `${base}_info` : base
  let i = 2
  while (taken.has(name)) name = `${base}_${i++}`
  taken.add(name)
  return name
}

// The 3NF split of one table: one table per determinant that breaks 2NF/3NF, keyed by it and
// holding the columns it decides; the original keeps the key, the columns the key decides,
// and each determinant as a foreign key. Applied repeatedly until nothing breaks (a split-off
// table can itself hold a transitive dependency, e.g. course_code → lecturer_id → lecturer_name).
// upTo '2NF' splits only on partial dependencies, leaving transitive ones in place: the middle
// step of the 1NF → 2NF → 3NF sequence.
export function splitTable(t, allNames = [], { upTo = '3NF' } = {}) {
  const taken = new Set(allNames)
  taken.add(t.name)
  const out = []
  const queue = [t]
  while (queue.length) {
    const cur = queue.shift()
    const issues = analyzeTable(cur).issues.filter(i => upTo === '3NF' || i.verdict === 'part')
    if (!issues.length) { out.push(cur); continue }
    // Split on the first determinant only, then re-check: later determinants may live in the new table.
    const det = issues[0].det
    const detKey = det.join(',')
    const moved = issues.filter(i => i.det.join(',') === detKey).map(i => i.column)
    // Columns that depend on a moved column travel with it.
    let grew = true
    while (grew) {
      grew = false
      for (const c of cur.columns) {
        if (!moved.includes(c.name) && !c.pk && !det.includes(c.name) && c.dependsOn.length && c.dependsOn.every(d => moved.includes(d) || det.includes(d)) && c.dependsOn.some(d => moved.includes(d))) {
          moved.push(c.name); grew = true
        }
      }
    }
    const name = tableNameFor(det, taken)
    const detCols = det.map(d => cur.columns.find(c => c.name === d))
    const childCols = [
      ...detCols.map(c => ({ ...c, id: newId('c'), pk: true, notNull: true, unique: false, fk: c.fk, dependsOn: [] })),
      ...cur.columns.filter(c => moved.includes(c.name)).map(c => ({
        ...c, id: newId('c'),
        dependsOn: c.dependsOn.filter(d => !det.includes(d)),
      })),
    ]
    const idx = cols => cols.map(c => cur.columns.findIndex(x => x.id === c.id))
    const childIdx = idx([...detCols, ...cur.columns.filter(c => moved.includes(c.name))])
    const seenRows = new Set()
    const childRows = []
    for (const r of cur.rows) {
      const row = childIdx.map(i => r[i] ?? '')
      const k = JSON.stringify(row.slice(0, det.length))
      if (!seenRows.has(k)) { seenRows.add(k); childRows.push(row) }
    }
    const child = { id: newId('t'), name, x: cur.x, y: cur.y, columns: childCols, rows: childRows, fdReviewed: true }
    const keepCols = cur.columns.filter(c => !moved.includes(c.name)).map(c => (
      det.length === 1 && c.name === det[0] ? { ...c, fk: { table: name, column: det[0] } } : c
    ))
    const keepIdx = idx(keepCols.map(c => cur.columns.find(x => x.name === c.name)))
    const parent = { ...cur, columns: keepCols, rows: cur.rows.map(r => keepIdx.map(i => r[i] ?? '')), fdReviewed: true }
    queue.push(parent, child)
  }
  return out
}

// Replace a table with its 3NF split, placed to its right.
export function applySplit(design, tableId) {
  const t = design.tables.find(x => x.id === tableId)
  const split = splitTable(t, design.tables.map(x => x.name))
  // The table that kept the original id (and name) stays where it was; the new ones go to its right.
  const parts = [...split.filter(p => p.id === t.id), ...split.filter(p => p.id !== t.id)]
  const placed = parts.map((p, i) => (i === 0 ? { ...p, x: t.x, y: t.y } : { ...p, x: t.x + 320 * i, y: t.y + 40 * i }))
  const at = design.tables.findIndex(x => x.id === tableId)
  const tables = [...design.tables]
  tables.splice(at, 1, ...placed)
  return { ...design, tables }
}

// ── suggesting FDs from sample rows ──────────────────────────────────────────

// Single columns X that decide a non-key column Y in every sample row (no two rows agree on X
// but differ on Y). Only a hint: a few rows can make a rule look true by chance.
export function suggestFds(t) {
  if (t.rows.length < 2) return []
  const out = []
  const keyNames = t.columns.filter(c => c.pk).map(c => c.name)
  t.columns.forEach((y, yi) => {
    if (y.pk || y.dependsOn.length) return
    t.columns.forEach((x, xi) => {
      if (xi === yi || x.pk && keyNames.length === 1) return
      const seen = new Map()
      let holds = true
      let repeats = false
      for (const r of t.rows) {
        const xv = r[xi] ?? ''
        if (seen.has(xv)) { repeats = true; if (seen.get(xv) !== (r[yi] ?? '')) { holds = false; break } } else seen.set(xv, r[yi] ?? '')
      }
      // Without a repeated X value, the rows say nothing about X → Y.
      if (holds && repeats) out.push({ from: x.name, to: y.name })
    })
  })
  return out
}

// suggestFds as groups to accept: [{ from, also: [column], to: [column] }], biggest first.
//   - Columns already decided are left out.
//   - Two columns that decide each other (a description and a part number) are one group: the
//     likelier key leads (a name like *_id, *_number, *_code, *_part), the other is in `also`.
//   - A dependency true only through another column (part → maker → maker's phone) is left
//     out, so accepting a group never hides the next table to split off.
const KEYISH = /(^|_)(id|no|num|number|code|sku|part|key)$/i
export function suggestionGroups(t) {
  const fds = suggestFds(t)
  const has = new Set(fds.map(f => `${f.from}>${f.to}`))
  const h = (a, b) => has.has(`${a}>${b}`)
  const at = new Map(t.columns.map((c, i) => [c.name, i]))
  const decided = new Set(t.columns.filter(c => c.dependsOn.length).map(c => c.name))
  const cols = [...at.keys()]
  // Through another column M (not one that A or C stands in for).
  const through = (A, C) => cols.some(M => M !== A && M !== C && h(A, M) && h(M, C) && !h(M, A) && (!h(C, M) || at.get(M) < at.get(C)))
  const groups = new Map()
  for (const f of fds) {
    if (decided.has(f.to) || through(f.from, f.to)) continue
    if (!groups.has(f.from)) groups.set(f.from, [])
    groups.get(f.from).push(f.to)
  }
  // Merge groups whose leads decide each other.
  const lead = (a, b) => (KEYISH.test(a) !== KEYISH.test(b) ? (KEYISH.test(a) ? a : b) : at.get(a) <= at.get(b) ? a : b)
  const out = []
  const done = new Set()
  for (const from of groups.keys()) {
    if (done.has(from)) continue
    const twins = [...groups.keys()].filter(x => x !== from && !done.has(x) && h(from, x) && h(x, from))
    let main = from
    for (const x of twins) main = lead(main, x)
    const also = [from, ...twins].filter(x => x !== main)
    ;[from, ...twins].forEach(x => done.add(x))
    const to = [...new Set([from, ...twins].flatMap(x => groups.get(x)))].filter(x => x !== main && !also.includes(x))
    if (to.length || also.length) out.push({ from: main, also, to: [...also, ...to] })
  }
  return out.sort((a, b) => b.to.length - a.to.length)
}

// The normalization sequence of one table: the table as it is (1NF, given a key), then without
// partial dependencies (2NF), then without transitive ones (3NF). The 3NF tables are made from
// the 2NF ones, so the names carry through the steps.
export function normalizationSteps(t, allNames = []) {
  const taken = [...allNames, t.name]
  const twoNF = splitTable(t, taken, { upTo: '2NF' })
  const threeNF = twoNF.flatMap(x => splitTable(x, [...taken, ...twoNF.map(y => y.name)]))
  return { start: t, twoNF, threeNF }
}

// Every dependency of a table, for its dependency diagram: kind 'full' (from the primary key),
// 'partial' (from part of it), 'transitive' (from a non-key column) or 'candidate' (from another
// candidate key, which is allowed). One entry per determinant, listing what it decides.
export function dependencyGroups(t) {
  const key = t.columns.filter(c => c.pk).map(c => c.name)
  const names = t.columns.map(c => c.name)
  const verdict = Object.fromEntries(analyzeTable(t).issues.map(i => [i.column, i.verdict]))
  const groups = new Map()
  for (const c of t.columns) {
    if (c.pk) continue
    const det = c.dependsOn.filter(d => names.includes(d) && d !== c.name)
    const from = det.length ? det : key
    if (!from.length) continue
    const isKey = from.length === key.length && from.every(d => key.includes(d))
    const kind = verdict[c.name] === 'part' ? 'partial' : verdict[c.name] === 'nonkey' ? 'transitive' : isKey ? 'full' : 'candidate'
    const id = `${kind}|${from.join(',')}`
    if (!groups.has(id)) groups.set(id, { kind, from, to: [] })
    groups.get(id).to.push(c.name)
  }
  return [...groups.values()]
}

// A design rebuilt from SQL (designFromSchema) knows nothing SQL can't say: where tables sit,
// and each column's FD. Carry those over from the current design wherever the table and
// column names still match, keeping their ids so selection and undo stay steady.
// Only the tables (and what the SQL brought with them) change: the document, Scratch and
// everything else in the project are kept.
export function mergeFromSql(current, fromSql) {
  return {
    ...current,
    ...fromSql,
    tables: fromSql.tables.map(t => {
      const old = current.tables.find(x => x.name === t.name)
      if (!old) return t
      const names = t.columns.map(c => c.name)
      return {
        ...t,
        id: old.id, x: old.x, y: old.y, fdReviewed: old.fdReviewed, keepForm: old.keepForm,
        // SQL without INSERTs for this table keeps the sample rows it had, column by column.
        rows: t.rows.length ? t.rows : old.rows.map(r => t.columns.map(c => {
          const i = old.columns.findIndex(x => x.name === c.name)
          return i < 0 ? '' : r[i] ?? ''
        })),
        columns: t.columns.map(c => {
          const oc = old.columns.find(x => x.name === c.name)
          if (!oc) return c
          // "At least one child" isn't SQL, so it survives only from the design.
          const fk = c.fk && oc.fk?.table === c.fk.table ? { ...c.fk, childRequired: !!oc.fk.childRequired } : c.fk
          return { ...c, id: oc.id, fk, note: oc.note, dependsOn: oc.dependsOn.filter(d => names.includes(d)) }
        }),
      }
    }),
  }
}

// Drag-to-connect: a column dragged onto another table (or one of its columns) becomes a
// foreign key, whichever way round makes sense:
//   onto a key column (sole PK or UNIQUE)     → the dragged column references it
//   dragged a key column onto a plain column  → that column references the dragged key
//   dragged a key column onto a table         → the table gets a column referencing it
//                                               (an existing one of the same name is used)
//   dragged a plain column onto a table       → it references that table's primary key
// The FK column takes the key's type. Returns { design, message } or { error }.
export function linkColumns(design, fromTableId, fromColId, toTableId, toColId = null) {
  const src = design.tables.find(t => t.id === fromTableId)
  const dst = design.tables.find(t => t.id === toTableId)
  const s = src?.columns.find(c => c.id === fromColId)
  if (!src || !dst || !s) return { error: 'Drop it on a table.' }
  const isKey = (t, c) => !!c && ((c.pk && t.columns.filter(x => x.pk).length === 1) || c.unique)
  const link = (d, child, col, parent, key) => ({
    design: updateColumn(d, child.id, col.id, { fk: { ...(col.fk || {}), table: parent.name, column: key.name, onDelete: col.fk?.onDelete || '', onUpdate: col.fk?.onUpdate || '' }, type: key.type }),
    message: `${child.name}.${col.name} now references ${parent.name}.${key.name}.`,
  })
  if (toColId) {
    const d = dst.columns.find(c => c.id === toColId)
    if (d === s) return { error: 'Drop it on another column.' }
    if (isKey(dst, d)) return link(design, src, s, dst, d)
    if (isKey(src, s)) return link(design, dst, d, src, s)
    return { error: `Neither ${src.name}.${s.name} nor ${dst.name}.${d.name} is a key. A foreign key points at a primary key or a UNIQUE column.` }
  }
  if (isKey(src, s)) {
    if (dst.id === src.id) return { error: 'Drop the key on another table, or on a column of this one.' }
    const same = dst.columns.find(c => c.name === s.name)
    if (same) return link(design, dst, same, src, s)
    const col = newColumn(s.name, { type: s.type, notNull: true })
    const added = addColumn(design, dst.id, col)
    const r = link(added, dst, col, src, s)
    return { design: r.design, message: `Added ${dst.name}.${s.name}, referencing ${src.name}.${s.name}.` }
  }
  const pk = dst.columns.filter(c => c.pk)
  if (pk.length !== 1) return { error: `${dst.name} has ${pk.length ? 'a composite' : 'no'} primary key; drop on the exact column to reference.` }
  return link(design, src, s, dst, pk[0])
}
