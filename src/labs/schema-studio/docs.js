// The design written up as a Markdown document: a database requirements and design template
// with every part the design can answer filled in (tables, keys, relationships, types, rules
// the constraints enforce, the normalization proof, ERDs as images and as Mermaid text) and
// the parts only a person can answer (stakeholders, requirements, decisions) left blank.
// Meant to be handed to a developer or an agent along with schema.sql.
import { analyzeTable, applySplit, dependencyGroups, relationships, splitTable } from './model.js'
import { stepSheets } from './NormalizeView.jsx'
import { safeFileName } from './exportPng.js'

const cell = v => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const row = cells => `| ${cells.map(cell).join(' | ')} |`
const table = (head, rows) => [row(head), row(head.map(() => '---')), ...(rows.length ? rows : [head.map(() => '')]).map(row)].join('\n')
const list = names => (!names.length ? '' : names.length === 1 ? names[0] : `(${names.join(', ')})`)

// The image files the document links to; the export renders exactly these.
export function docImages(design) {
  const names = design.tables.map(t => t.name)
  let final = design
  for (const t of design.tables) final = applySplit(final, t.id)
  const changed = design.tables.some(t => analyzeTable(t).issues.length && !t.keepForm)
  return {
    draft: 'images/erd_draft.png',
    final: changed ? 'images/erd_3nf.png' : 'images/erd_draft.png',
    finalDesign: changed ? final : null,
    deps: Object.fromEntries(design.tables.map(t => [t.name, stepSheets(t, names.filter(n => n !== t.name))
      .map(sh => ({ ...sh, path: `images/dependency/${safeFileName(t.name)}/${safeFileName(sh.name)}.png` }))])),
  }
}

// What each end of a relationship means, in words.
function childWords(r) {
  if (r.many) return r.fromColumn.fk?.childRequired ? 'one or many' : 'zero or many'
  return r.fromColumn.fk?.childRequired ? 'exactly one' : 'zero or one'
}
const parentWords = r => (r.optional ? 'zero or one' : 'exactly one')

export function mermaidErd(design) {
  const id = s => String(s).replace(/[^A-Za-z0-9_]/g, '_')
  const type = s => (String(s || 'TEXT').replace(/[^A-Za-z0-9]+/g, '_').replace(/_+$/, '') || 'TEXT')
  const lines = ['erDiagram']
  for (const t of design.tables) {
    lines.push(`  ${id(t.name)} {`)
    for (const c of t.columns) {
      const keys = [c.pk && 'PK', c.fk?.table && 'FK', c.unique && !c.pk && 'UK'].filter(Boolean).join(', ')
      lines.push(`    ${type(c.type)} ${id(c.name)}${keys ? ` ${keys}` : ''}`)
    }
    lines.push('  }')
  }
  for (const r of relationships(design)) {
    const left = r.optional ? '|o' : '||'
    const right = r.many ? (r.fromColumn.fk?.childRequired ? '|{' : 'o{') : (r.fromColumn.fk?.childRequired ? '||' : 'o|')
    lines.push(`  ${id(r.to.name)} ${left}--${right} ${id(r.from.name)} : "${r.fromColumn.name}"`)
  }
  return lines.join('\n')
}

// Rules the schema itself enforces, worded as business rules.
function enforcedRules(design) {
  const out = []
  for (const t of design.tables) {
    for (const c of t.columns) {
      if (c.check?.trim()) out.push([`${t.name}.${c.name} must satisfy ${c.check.trim()}`, 'Validation', `CHECK constraint on ${t.name}.${c.name}`])
      if (c.unique && !c.pk) out.push([`No two ${t.name} rows share a ${c.name}`, 'Uniqueness', `UNIQUE on ${t.name}.${c.name}`])
      if (c.fk?.table) {
        if (c.notNull || c.pk) out.push([`Every ${t.name} belongs to a ${c.fk.table}`, 'Relationship', `NOT NULL foreign key ${t.name}.${c.name}`])
        if (c.fk.onDelete) out.push([`Deleting a ${c.fk.table} ${c.fk.onDelete === 'CASCADE' ? 'deletes' : c.fk.onDelete === 'SET NULL' ? 'clears the link on' : 'is blocked while it has'} its ${t.name} rows`, 'Relationship', `ON DELETE ${c.fk.onDelete} on ${t.name}.${c.name}`])
        if (c.fk.childRequired) out.push([`Every ${c.fk.table} has at least one ${t.name}`, 'Relationship', 'Application or trigger (a foreign key can’t enforce “at least one”)'])
      }
    }
  }
  return out.map((r, i) => [`BR-${String(i + 1).padStart(2, '0')}`, ...r])
}

function normalizationBlock(t, images) {
  const a = analyzeTable(t)
  const groups = dependencyGroups(t)
  const partial = a.issues.filter(i => i.verdict === 'part')
  const transitive = a.issues.filter(i => i.verdict === 'nonkey')
  const lines = [`#### ${t.name}`, '', `- Table: ${t.name}`, `- Primary key: ${a.key.length ? list(a.key) : '(none)'}`]
  lines.push(`- Dependencies (determinant → dependents)${a.assumed ? ', assumed: none were entered, so the key is taken to decide every column' : ''}:`)
  for (const g of groups) lines.push(`  - ${list(g.from)} → ${g.to.join(', ')} (${g.kind})`)
  if (!groups.length) lines.push('  - (none)')
  lines.push('- Dependency diagrams:')
  for (const sh of images.deps[t.name] || []) lines.push(`  - ${sh.title}: ![${sh.title}](${sh.path})`)
  lines.push(`- 1NF? ${a.form === 'none' ? 'No: there is no primary key, so nothing identifies a row.' : `Yes: one value per cell, and ${list(a.key)} identifies each row.`}`)
  if (a.form !== 'none') {
    const said = kind => groups.filter(g => g.kind === kind).map(g => `${list(g.from)} → ${g.to.join(', ')}`).join('; ')
    lines.push(`- 2NF? ${partial.length ? `No: partial dependencies on part of the key ${list(a.key)}: ${said('partial')}. Those values repeat on every row sharing that part of the key.` : a.key.length > 1 ? 'Yes: every non-key column needs the whole key.' : 'Yes: the key is one column, so nothing can depend on part of it.'}`)
    lines.push(`- 3NF? ${transitive.length ? `No${partial.length ? ' (it isn’t in 2NF either)' : ''}: transitive dependencies through non-key columns: ${said('transitive')}. Those values repeat on every row with the same determinant.` : partial.length ? 'No: it isn’t in 2NF, and 3NF requires 2NF. No transitive dependencies.' : 'Yes: no non-key column is decided by another non-key column.'}`)
  }
  if (a.intended) lines.push(`- Kept in ${a.form} on purpose (denormalized). Reason: ____`)
  else if (a.issues.length) {
    const parts = splitTable(t, [])
    lines.push(`- Split into: ${parts.map(p => `${p.name}(${p.columns.map(c => `${c.name}${c.pk ? ' PK' : ''}${c.fk ? ' FK' : ''}`).join(', ')})`).join('; ')}`)
  }
  return lines.join('\n')
}

// Generated parts sit between markers, so "Refresh from design" can rewrite them and leave
// everything the person wrote alone. The markers are HTML comments: invisible when rendered.
const AUTO_RE = /<!-- auto:([\w-]+)[^>]*-->[\s\S]*?<!-- \/auto:\1 -->/g
const auto = (name, ...parts) => `<!-- auto:${name} (Schema Studio refreshes this part from the design: edit outside it) -->\n\n${parts.join('\n\n')}\n\n<!-- /auto:${name} -->`

// Every generated block of a design's document, by name.
function autoBlocks(design, images) {
  const rels = relationships(design)
  const nfs = design.tables.map(t => [t, analyzeTable(t)])
  const rules = enforcedRules(design)
  const glance = tables => table(['Table', 'Columns'], tables.map(t => [t.name.toUpperCase(), t.columns.map(c => `${c.name}${c.pk ? ' (PK)' : ''}${c.fk?.table ? ' (FK)' : ''}`).join(', ')]))
  const splits = nfs.filter(([t, a]) => a.issues.length && !t.keepForm)
  return {
    rules: auto('rules', 'Rules the schema already enforces (add the rest below this part):', table(['ID', 'Rule (always true or false)', 'Type', 'Enforced where: constraint, trigger, or application'], rules)),
    entities: auto('entities', ...design.tables.flatMap(t => {
      const key = t.columns.filter(c => c.pk).map(c => c.name)
      return [`Entity: ${t.name}. Identifier: ${key.length ? list(key) : '(none)'}`, table(['Attribute', 'Meaning', 'Example', 'Required?', 'Notes: identifier, composite, multi-valued, derived'],
        t.columns.map((c, i) => [c.name, c.note || '', t.rows[0]?.[i] ?? '', c.pk || c.notNull ? 'Yes' : 'No',
          [c.pk && 'identifier', c.fk?.table && `refers to ${c.fk.table}.${c.fk.column}`].filter(Boolean).join('; ')]))]
    }), 'Relationships in words (one sentence each, both directions):',
    rels.map(r => `- Each ${r.to.name} has ${childWords(r)} ${r.from.name}; each ${r.from.name} belongs to ${parentWords(r)} ${r.to.name} (through ${r.fromColumn.name}).`).join('\n') || '- (none yet)'),
    'erd-draft': auto('erd-draft', `![Draft ERD](${images.draft})`, 'Mermaid text of the same diagram (renders on GitHub and in most Markdown viewers):', '```mermaid\n' + mermaidErd(design) + '\n```'),
    keys: auto('keys', 'At a glance:', glance(design.tables), table(['Table', 'Primary key', 'Foreign keys and what they point to', 'Other unique columns'], design.tables.map(t => [t.name,
      list(t.columns.filter(c => c.pk).map(c => c.name)) || '(none)',
      t.columns.filter(c => c.fk?.table).map(c => `${c.name} → ${c.fk.table}.${c.fk.column}`).join('; '),
      t.columns.filter(c => c.unique && !c.pk).map(c => c.name).join(', ')]))),
    relationships: auto('relationships', table(['Relationship', 'Reading A to B', 'Reading B to A', 'Type', 'How it is built'], rels.map(r => [
      `${r.to.name} – ${r.from.name}`, `Each ${r.to.name} has ${childWords(r)} ${r.from.name}`, `Each ${r.from.name} belongs to ${parentWords(r)} ${r.to.name}`,
      r.many ? '1 : M' : '1 : 1', `FK ${r.from.name}.${r.fromColumn.name} → ${r.to.name}.${r.toColumn?.name}${r.many ? '' : ' (UNIQUE)'}${r.fromColumn.fk?.onDelete ? `, ON DELETE ${r.fromColumn.fk.onDelete}` : ''}`]))),
    types: auto('types', table(['Table', 'Column', 'Type and size', 'Null?', 'Constraint or default'], design.tables.flatMap(t => t.columns.map(c => [
      t.name, c.name, c.type, c.pk || c.notNull ? 'NOT NULL' : 'NULL',
      [c.pk && 'PRIMARY KEY', c.unique && !c.pk && 'UNIQUE', c.default !== '' && c.default != null && `DEFAULT ${c.default}`, c.check?.trim() && `CHECK (${c.check.trim()})`, c.fk?.table && `REFERENCES ${c.fk.table}(${c.fk.column})`].filter(Boolean).join(', ')])))),
    normalization: auto('normalization', ...design.tables.map(t => normalizationBlock(t, images)),
      'Proof summary:', table(['Table', 'Primary key', 'Dependencies found', '1NF', '2NF', '3NF', 'Verdict'], nfs.map(([t, a]) => {
        const n = a.form === 'none' ? 0 : a.form === '1NF' ? 1 : a.form === '2NF' ? 2 : 3
        return [t.name, list(a.key) || '(none)', dependencyGroups(t).map(g => `${list(g.from)} → ${g.to.join(', ')}`).join('; '),
          n >= 1 ? 'Yes' : 'No', n >= 2 ? 'Yes' : 'No', n >= 3 ? 'Yes' : 'No',
          a.intended ? `${a.form}, kept on purpose` : a.assumed ? '3NF assumed (dependencies not reviewed)' : n === 3 ? '3NF' : `${a.form}: split`]
      }))),
    final: auto('final', `![Final ERD](${images.final})`, 'What changed from the draft ERD, and why:', splits.length
      ? splits.map(([t, a]) => `- ${t.name} was split to remove ${a.issues.length} ${a.form === '1NF' ? 'partial/transitive' : 'transitive'} dependenc${a.issues.length === 1 ? 'y' : 'ies'}: ${splitTable(t, []).map(x => x.name).join(', ')}.`).join('\n')
      : '- Nothing: every table was already in 3NF (or kept below it on purpose).',
    ...(images.finalDesign ? ['Final tables:', glance(images.finalDesign.tables), '```mermaid\n' + mermaidErd(images.finalDesign) + '\n```'] : [])),
    gaps: auto('gaps', rules.filter(r => /Application/.test(r[3])).map(r => `- ${r[0]}: ${r[1]} (application or trigger)`).join('\n') || '- (nothing the schema leaves to the application yet)'),
  }
}

export function designDoc(design, { title = 'Database', date = new Date().toISOString().slice(0, 10) } = {}) {
  const images = docImages(design)
  const A = autoBlocks(design, images)
  const ents = design.tables.map(t => t.name)
  const nfs = design.tables.map(t => [t, analyzeTable(t)])
  const rules = enforcedRules(design)
  const s = []
  const p = (...x) => x.forEach(v => s.push(v, ''))

  p(`# ${title}: Database Requirements and Design`)
  p('> Started by Schema Studio on ' + date + '. The parts between “auto” markers (tables, keys, relationships, types, enforced rules, normalization, ERDs) come from the design, and “Refresh from design” updates them. Everything else is yours: fill in the ____ and the empty rows. `schema.sql` beside this file builds the database.')

  p('## 0. Project header and stakeholders', '### 0.1 Header')
  p([`- Name: ${title}`, `- Version and date: 1.0, ${date}`, '- Author:', '- Intended readers:', '- In scope:', '- Out of scope:', '- Assumptions (A-1, A-2, ...):',
    '- Target DBMS: SQLite (schema.sql is standard SQL; check types and AUTOINCREMENT for another DBMS)', '- Source scenario (paste or link):'].join('\n'))
  p('### 0.2 Stakeholders', table(['Stakeholder', 'Type', 'Goal', 'What they do with the data', 'Power H/M/L', 'Interest H/M/L', 'How I will hear from them'], []))

  p('## 1. Requirement gathering', '### 1.1 Purpose, goals, and objectives', 'Purpose: The database exists to ___ for ___ so that ___.')
  p('- G1: [broad outcome]\n  - O1.1: [specific, measurable, time-based step]\n- G2: [broad outcome]\n  - O2.1:')
  p('### 1.2 User requirements', table(['ID', 'Type F or NF', 'Requirement: [Stakeholder] needs to ___ so that ___', 'Stakeholder', 'Priority Must, Should, Could', 'Check that proves it'], [['UR-01', '', '', '', '', '']]))
  p('Roles and permissions (C = create, R = read, U = update, D = delete):', table(['Role', ...ents, 'Reports'], []))
  p('### 1.3 Business processes and restrictions', 'Process P1: [verb phrase]\n1. [Step] (reads / creates / changes: [data])\n2. ')
  p(A.rules, table(['ID', 'Rule (always true or false)', 'Type', 'Enforced where: constraint, trigger, or application'], [[`BR-${String(rules.length + 1).padStart(2, '0')}`, '', '', '']]))
  p('### 1.4 End result', 'The finished database (2 to 3 sentences: what it holds, who uses it, what it replaces):', 'Questions it must answer:\n- Q1:\n- Q2:', 'Success checklist:\n- [ ] [Must requirement or goal met]')

  p('## 2. Conceptual design', '### 2.1 Modeling approach')
  p('- Approaches considered:\n- Chosen approach: Entity-relationship model, normalized to 3NF\n- Reason (tied to my requirements):\n- Notation: Crow’s foot')
  p('### 2.2 What is in the model and what is left out', table(['Candidate', 'Decision: entity, attribute, or left out', 'Reason', 'Requirement or rule'], ents.map(n => [n, 'Entity', '', ''])))
  p('### 2.3 Data sets: entities and attributes', 'Each column’s Meaning comes from its Description in the properties panel.', A.entities)

  p('## 3. Design revision', '### 3.1 Draft ERD', A['erd-draft'])
  p('### 3.2 Primary and foreign keys', A.keys)
  p('### 3.3 Table relationships', A.relationships)
  p('### 3.4 Data types and sizes', A.types)
  p('### 3.5 Normalization', A.normalization)

  p('## 4. Design finalization', '### 4.1 Final ERD', A.final)
  p('### 4.2 Process summary', 'In a few paragraphs: the decisions that shaped the design, what changed after normalization, and what I assumed.')
  p(table(['Decision', 'Options', 'Choice', 'Reason'], nfs.filter(([, a]) => a.intended).map(([t, a]) => [`Normal form of ${t.name}`, '3NF, or keep denormalized', `Keep in ${a.form}`, '____'])))
  p('### 4.3 How the design achieves the end result', table(['Item (G, UR, BR, or Q)', 'How the design meets it', 'Where: tables and columns'], rules.map(r => [r[0], r[3], ''])))
  p('What the schema does not do by itself, and what does:', A.gaps)
  p('Gaps and next steps:', '## Sources')
  return s.join('\n')
}

// The document with its generated parts brought up to date with the design. Parts the person
// deleted stay deleted; everything outside the markers is kept exactly.
export function refreshDoc(doc, design) {
  const A = autoBlocks(design, docImages(design))
  return doc.replace(AUTO_RE, (whole, name) => A[name] ?? whole)
}

// The title the document gives itself (its first heading, before the colon), for file names.
export const docTitle = doc => (/^#\s+(.+?)(:|$)/m.exec(doc || '')?.[1] || 'Database').trim()

// Markdown for a file: the markers are only for the studio.
export const stripMarkers = doc => doc.replace(/\n?<!-- \/?auto:[^>]*-->\n?/g, '\n').replace(/\n{3,}/g, '\n\n')
