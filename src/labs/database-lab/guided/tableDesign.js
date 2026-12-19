// The table-building stage of a guided sprint: the learner picks columns from a pool (some of
// which don't belong) and sets PK / NOT NULL / UNIQUE / FK on each. This module turns their
// picks into CREATE TABLE and checks them against the table's design, explaining every mistake
// by the requirement it breaks. No React here; GuidedTableBuilder.jsx draws it.
//
// A design:
//   { name: 'orders',
//     columns: { order_id: { type: 'INTEGER', pk: true, req: 'R6' },
//                customer_id: { type: 'INTEGER', nn: true, fk: 'customers', req: 'R9' }, ... },
//     distractors: { customer_name: { type: 'TEXT', why: '...' }, ... } }
// A built column: { name, pk, nn, unique, fk } (fk is the referenced table's name, or null).
// keys: each table's primary-key column, for writing REFERENCES ({ customers: 'customer_id' }).

export const FLAGS = [
  { key: 'pk', label: 'PK' },
  { key: 'nn', label: 'NOT NULL' },
  { key: 'unique', label: 'UNIQUE' },
]

export function newColumn(name) {
  return { name, pk: false, nn: false, unique: false, fk: null }
}

// A primary key is already required and already unique, so NOT NULL and UNIQUE on it say nothing.
export function effectiveFlags(col) {
  return col.pk
    ? { pk: true, nn: false, unique: false, fk: col.fk || null }
    : { pk: false, nn: Boolean(col.nn), unique: Boolean(col.unique), fk: col.fk || null }
}

function typeOf(design, name) {
  return design.columns[name]?.type || design.distractors?.[name]?.type || 'TEXT'
}

export function createTableSql(design, built, keys = {}) {
  if (built.length === 0) return `-- Pick columns: the CREATE TABLE for ${design.name} appears here.`
  const lines = built.map(col => {
    const f = effectiveFlags(col)
    const ref = f.fk ? ` REFERENCES ${f.fk}(${keys[f.fk] || 'id'})` : ''
    return `  ${col.name} ${typeOf(design, col.name)}${f.pk ? ' PRIMARY KEY' : ''}${f.nn ? ' NOT NULL' : ''}${f.unique ? ' UNIQUE' : ''}${ref}`
  })
  return `CREATE TABLE ${design.name} (\n${lines.join(',\n')}\n);`
}

// The correct build for a design, for tests and for checking a stage's content.
export function correctBuild(design) {
  return Object.entries(design.columns).map(([name, spec]) => ({
    ...newColumn(name), pk: Boolean(spec.pk), nn: Boolean(spec.nn), unique: Boolean(spec.unique), fk: spec.fk || null,
  }))
}

// Every problem with the built table, each { column, message }. Empty means the table is right.
export function checkTable(design, built, requirements) {
  const reqText = id => {
    const r = requirements.find(x => x.id === id)
    return r ? `${r.id}: "${r.text}"` : id
  }
  const problems = []
  const builtNames = built.map(c => c.name)

  for (const col of built) {
    const d = design.distractors?.[col.name]
    if (d) problems.push({ column: col.name, message: `${col.name} doesn't belong in ${design.name}. ${d.why}` })
  }
  for (const [name, spec] of Object.entries(design.columns)) {
    if (!builtNames.includes(name)) problems.push({ column: name, message: `Missing ${name}, which ${reqText(spec.req)} needs.` })
  }

  const pks = built.filter(c => c.pk)
  if (pks.length > 1) problems.push({ column: null, message: `${pks.map(c => c.name).join(' and ')} are both marked PK. A table has one primary key: the one column that tells rows apart.` })

  for (const col of built) {
    const spec = design.columns[col.name]
    if (!spec) continue
    const got = effectiveFlags(col)
    if (spec.pk && !got.pk) problems.push({ column: col.name, message: `${col.name} is the identifier ${reqText(spec.req)} asks for: mark it PK.` })
    if (!spec.pk && got.pk) problems.push({ column: col.name, message: `${col.name} can't be the primary key. ${spec.notPk || 'A key must never repeat and never change.'}` })
    if (spec.fk && got.fk !== spec.fk) {
      problems.push({
        column: col.name,
        message: got.fk
          ? `${col.name} points at ${got.fk}, but the value it holds identifies a row of ${spec.fk}.`
          : `${col.name} holds a ${spec.fk} identifier, but nothing makes it a real one: ${reqText(spec.req)}. Make it a foreign key to ${spec.fk}.`,
      })
    }
    if (!spec.fk && got.fk) problems.push({ column: col.name, message: `${col.name} isn't an identifier of another table, so it can't be a foreign key.` })
    if (spec.pk) continue
    if (spec.nn && !got.nn) problems.push({ column: col.name, message: `${col.name} can be left empty as built, but ${reqText(spec.req)} says every row has one: add NOT NULL.` })
    if (!spec.nn && got.nn) problems.push({ column: col.name, message: `${col.name} is NOT NULL, but ${reqText(spec.req)} says it can be missing: a row without one would be turned away.` })
    if (spec.unique && !got.unique) problems.push({ column: col.name, message: `Two rows could share a ${col.name} as built, but ${reqText(spec.req)} rules that out: add UNIQUE.` })
    if (!spec.unique && got.unique) problems.push({ column: col.name, message: `${col.name} is UNIQUE, but no requirement says two rows can't share one. Don't add rules the business never stated.` })
  }
  return problems
}
