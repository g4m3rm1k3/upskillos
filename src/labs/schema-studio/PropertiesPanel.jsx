// The side panel: properties of the selected table (name, normal form, columns, sample rows),
// or of the whole design when nothing is selected. Every change goes through model.js.
import { useState } from 'react'
import { FdChips } from './FdEditor.jsx'
import TypePicker from './TypePicker.jsx'
import { PK_COLOR, relColor, typeColor } from './colors.js'
import './properties.css'
import { validateDesign } from './validate.js'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Focus, Plus, Scissors, Trash2 } from 'lucide-react'
import {
  CHILD_ENDS, FK_ACTIONS, formClass, PARENT_ENDS, TYPES, addColumn, childEndOf, childEndPatch, parentEndOf, parentEndPatch, analyzeTable, applySplit, moveColumn, newColumn, removeColumn, removeTable,
  addIdKey, idStem, relationships, renameTable, splitTable, suggestFds, updateColumn, updateTable,
} from './model.js'


function Section({ title, children, defaultOpen = true, extra }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="ss-sec">
      <header className="ss-sec-head ss-pane-bar">
        <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />} {title}
        </button>
        {extra}
      </header>
      {open && <div className="ss-sec-body">{children}</div>}
    </section>
  )
}

function ColumnEditor({ design, table, col, index, open, onToggle, commit, fkColor, issue }) {
  const fkTable = design.tables.find(t => t.name === col.fk?.table)
  const set = patch => commit(updateColumn(design, table.id, col.id, patch))
  const target = col.fk?.table && `${col.fk.table}.${col.fk.column}`
  return (
    <div className={`ss-colrow${open ? ' is-open' : ''}${issue ? ' has-issue' : ''}`} id={`ss-col-${col.id}`}
      style={{ '--type-color': issue ? 'var(--app-warn)' : typeColor(col.type), '--fk-color': fkColor || 'var(--app-accent)' }}>
      <div className="ss-colrow-main">
        <button type="button" className="ss-icon" onClick={onToggle} aria-expanded={open} aria-label={open ? 'Hide column details' : 'Show column details'}>
          {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
        <input className="ss-in ss-colname" title={col.name} value={col.name} onChange={e => set({ name: e.target.value })} aria-label="Column name" />
        {target && <button type="button" className="ss-reference" onClick={onToggle} aria-expanded={open} title={`Foreign key to ${target}`}>FK → {target}</button>}
      </div>
      <div className="ss-colrow-settings">
        {col.fk && fkTable?.columns.some(c => c.name === col.fk.column)
          ? <span className="ss-in ss-fktype" title={`Foreign key: it has the type of ${col.fk.table}.${col.fk.column}. Change the type there and this follows.`}>{col.type}</span>
          : <TypePicker value={col.type} onChange={type => set({ type })} />}
        <label className="ss-flag" title="Primary key"><input type="checkbox" checked={col.pk} onChange={e => set({ pk: e.target.checked, notNull: e.target.checked || col.notNull, dependsOn: e.target.checked ? [] : col.dependsOn })} />PK</label>
        <label className="ss-flag" title="NOT NULL"><input type="checkbox" checked={col.notNull || col.pk} disabled={col.pk} onChange={e => set({ notNull: e.target.checked })} />NN</label>
        <label className="ss-flag" title="UNIQUE"><input type="checkbox" checked={col.unique} disabled={col.pk} onChange={e => set({ unique: e.target.checked })} />UQ</label>
      </div>
      {issue && <p className="ss-issue">⚠ {issue.why}</p>}
      {open && (
        <div className="ss-colrow-more">
          <label className="ss-prop"><span>Foreign key</span>
            <select className="ss-in" value={col.fk?.table || ''} onChange={e => {
              const t = design.tables.find(x => x.name === e.target.value)
              set({ fk: t ? { table: t.name, column: (t.columns.find(c => c.pk) || t.columns[0])?.name || '', onDelete: col.fk?.onDelete || '', onUpdate: col.fk?.onUpdate || '' } : null })
            }}>
              <option value="">— none —</option>
              {design.tables.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </label>
          {col.fk && !/_id$/.test(col.name) && !table.columns.some(c => c.name === `${col.name}_id`) && (
            <button type="button" className="ss-btn-sm dv-selfstart" title="A foreign key is usually named for the ID it holds" onClick={() => set({ name: `${col.name}_id` })}>Rename to {col.name}_id</button>
          )}
          {fkTable && (
            <label className="ss-prop"><span>References column</span>
              <select className="ss-in" value={col.fk.column} onChange={e => set({ fk: { ...col.fk, column: e.target.value } })}>
                {fkTable.columns.map(c => <option key={c.id} value={c.name}>{c.name}{c.pk ? ' (PK)' : ''}</option>)}
              </select>
            </label>
          )}
          {fkTable && (
            <>
              <label className="ss-prop" title={CHILD_ENDS.find(e => e.id === childEndOf(col)).note || ''}>
                <span>Each {fkTable.name} has</span>
                <select className="ss-in" value={childEndOf(col)} onChange={e => set(childEndPatch(col, e.target.value))}>
                  {CHILD_ENDS.map(o => <option key={o.id} value={o.id}>{o.label.toLowerCase()} {table.name}</option>)}
                </select>
              </label>
              <label className="ss-prop">
                <span>Each {table.name} has</span>
                <select className="ss-in" value={parentEndOf(col)} onChange={e => set(parentEndPatch(e.target.value))}>
                  {PARENT_ENDS.map(o => <option key={o.id} value={o.id}>{o.label.toLowerCase()} {fkTable.name}</option>)}
                </select>
              </label>
            </>
          )}
          {fkTable && ['onDelete', 'onUpdate'].map(k => (
            <label key={k} className="ss-prop" title={k === 'onDelete' ? 'What happens to this row when the row it points to is deleted' : 'What happens to this row when the key it points to changes'}>
              <span>{k === 'onDelete' ? 'On delete' : 'On update'}</span>
              <select className="ss-in" value={col.fk[k] || ''} onChange={e => set({ fk: { ...col.fk, [k]: e.target.value } })}>
                <option value="">NO ACTION (refuse)</option>
                {FK_ACTIONS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
          ))}
          <label className="ss-prop"><span title="What this column means. It fills the Meaning column on the Docs tab">Description</span>
            <input className="ss-in" value={col.note || ''} placeholder="What it means, e.g. the date the pet was seen" onChange={e => set({ note: e.target.value })} />
          </label>
          <label className="ss-prop"><span>Default</span>
            <input className="ss-in" value={col.default} placeholder="e.g. 0, 'new', CURRENT_TIMESTAMP" onChange={e => set({ default: e.target.value })} />
          </label>
          <label className="ss-prop"><span>Check</span>
            <input className="ss-in" value={col.check} placeholder={`e.g. ${col.name} >= 0`} onChange={e => set({ check: e.target.value })} />
          </label>
          {!col.pk && (
            <div className="ss-prop">
              <span title="Functional dependency: which column(s) decide this column's value">Decided by (FD)</span>
              <FdChips table={table} col={col} onChange={dependsOn => set({ dependsOn })} />
              <small className="ss-hint">Pick the column(s) whose value decides {col.name}. Leave empty when only the primary key decides it.</small>
            </div>
          )}
          <div className="ss-colrow-actions">
            <button type="button" className="ss-btn-sm" onClick={() => commit(moveColumn(design, table.id, col.id, -1))} disabled={index === 0}><ArrowUp size={13} /> Up</button>
            <button type="button" className="ss-btn-sm" onClick={() => commit(moveColumn(design, table.id, col.id, 1))} disabled={index === table.columns.length - 1}><ArrowDown size={13} /> Down</button>
            <button type="button" className="ss-btn-sm ss-danger" onClick={() => commit(removeColumn(design, table.id, col.id))}><Trash2 size={13} /> Delete column</button>
          </div>
        </div>
      )}
    </div>
  )
}

function RowsEditor({ design, table, commit }) {
  const setRows = rows => commit(updateTable(design, table.id, { rows }))
  return (
    <div className="ss-rows">
      {table.rows.length > 0 && (
        <div className="ss-rows-scroll">
          <table>
            <thead><tr>{table.columns.map(c => <th key={c.id} style={{ '--type-color': typeColor(c.type) }}>{c.name}</th>)}<th /></tr></thead>
            <tbody>
              {table.rows.map((r, ri) => (
                <tr key={ri}>
                  {table.columns.map((c, ci) => (
                    <td key={c.id}><input className="ss-in" value={r[ci] ?? ''} aria-label={`${c.name}, row ${ri + 1}`}
                      onChange={e => setRows(table.rows.map((row, i) => (i === ri ? row.map((v, j) => (j === ci ? e.target.value : v)) : row)))} /></td>
                  ))}
                  <td><button type="button" className="ss-icon" aria-label={`Delete row ${ri + 1}`} onClick={() => setRows(table.rows.filter((_, i) => i !== ri))}><Trash2 size={13} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button type="button" className="ss-btn-sm" onClick={() => setRows([...table.rows, table.columns.map(() => '')])}><Plus size={13} /> Add row</button>
    </div>
  )
}

// Denormalizing on purpose: a table below 3NF can be kept that way (fewer joins on reads).
// Shown only while the table is in 1NF or 2NF, since that is when there is a choice to make.
export function KeepFormToggle({ design, table, a, commit }) {
  if (a.form !== '1NF' && a.form !== '2NF') return null
  return (
    <label className="ss-flag" title="Denormalized for speed: the diagram stops marking its columns and the checker lists it as a note">
      <input type="checkbox" checked={!!table.keepForm} onChange={e => commit(updateTable(design, table.id, { keepForm: e.target.checked }))} />
      Keep it in {a.form} on purpose (denormalized)
    </label>
  )
}

function TableProps({ design, diagram, table, selectedColumnId, commit, onSelect }) {
  // Focus can change the order of the visible edges, and therefore their colours.
  const links = new Map(relationships(diagram).map((r, i) => [r.fromColumn.id, relColor(i)]))
  const tableProblems = validateDesign(design).filter(p => p.tableId === table.id)
  const [openCols, setOpenCols] = useState({})
  const a = analyzeTable(table)
  const split = a.issues.length ? splitTable(table, design.tables.map(t => t.name)) : null
  const suggestions = suggestFds(table)
  const isOpen = id => openCols[id] ?? id === selectedColumnId
  return (
    <div>
      <Section title="Table" extra={
        <button type="button" className="ss-btn-sm ss-danger" onClick={() => { commit(removeTable(design, table.id)); onSelect(null, null) }}><Trash2 size={13} /> Delete table</button>
      }>
        <label className="ss-prop"><span>Name</span>
          <input className="ss-in" value={table.name} onChange={e => commit(renameTable(design, table.id, e.target.value))} />
        </label>
        <div className={`ss-nf ss-nf-${formClass(a)}`}>
          <strong className={`ss-pill ss-pill-${formClass(a)}`}>{a.label}</strong> <span>{a.message}</span>
        </div>
        <KeepFormToggle design={design} table={table} a={a} commit={commit} />
        {!table.columns.some(c => c.pk) && (
          <button type="button" className="ss-btn-sm ss-primary" onClick={() => commit(addIdKey(design, table.id))}><Plus size={13} /> Add {idStem(table.name) || 'table'}_id as the primary key</button>
        )}
      </Section>

      {tableProblems.length > 0 && (
        <Section title={`Problems (${tableProblems.length})`}>
          <ProblemList problems={tableProblems} onSelect={onSelect} />
        </Section>
      )}
      <Section title={`Columns (${table.columns.length})`} extra={
        <button type="button" className="ss-btn-sm" onClick={() => {
          const c = newColumn(`column_${table.columns.length + 1}`)
          commit(addColumn(design, table.id, c))
          setOpenCols(o => ({ ...o, [c.id]: true }))
        }}><Plus size={13} /> Add column</button>
      }>
        {table.columns.map((c, i) => (
          <ColumnEditor key={c.id} design={design} table={table} col={c} index={i} commit={commit}
            fkColor={links.get(c.id)} issue={a.issues.find(issue => issue.column === c.name)}
            open={isOpen(c.id)} onToggle={() => setOpenCols(o => ({ ...o, [c.id]: !isOpen(c.id) }))} />
        ))}
      </Section>

      {split && (
        <Section title="Normalize to 3NF">
          <p className="ss-hint">Each determinant that breaks 2NF or 3NF becomes its own table, keyed by it. The original keeps a foreign key to it.</p>
          <ul className="ss-split">
            {split.map(t => (
              <li key={t.id}><code>{t.name}</code>({t.columns.map(c => `${c.name}${c.pk ? ' PK' : ''}${c.fk ? ' FK' : ''}`).join(', ')})</li>
            ))}
          </ul>
          <button type="button" className="ss-btn ss-primary" onClick={() => commit(applySplit(design, table.id))}><Scissors size={14} /> Apply the split</button>
        </Section>
      )}

      <Section title={`Sample rows (${table.rows.length})`} defaultOpen={table.rows.length > 0}>
        <p className="ss-hint">Real rows show the repetition a design causes, and let the studio suggest dependencies.</p>
        <RowsEditor design={design} table={table} commit={commit} />
        {suggestions.length > 0 && (
          <div className="ss-suggest">
            <strong>The rows suggest these dependencies</strong>
            <small className="ss-hint">Only a hint: a few rows can agree by chance. Use one only if it’s true of the real world.</small>
            {suggestions.map(s => {
              const col = table.columns.find(c => c.name === s.to)
              return (
                <div key={`${s.from}>${s.to}`} className="ss-suggest-row">
                  <code>{s.from} → {s.to}</code>
                  <button type="button" className="ss-btn-sm" onClick={() => commit(updateColumn(design, table.id, col.id, { dependsOn: [s.from] }))}>Use</button>
                </div>
              )
            })}
          </div>
        )}
      </Section>
    </div>
  )
}

const LEVEL_ICON = { error: '✗', warning: '⚠', info: 'ℹ' }

export function ProblemList({ problems, onSelect, showWhere = true }) {
  if (!problems.length) return <p className="ss-ok pb-none">✓ No problems found.</p>
  return (
    <ul className="pb-list">
      {problems.map((p, i) => (
        <li key={i} className={`pb pb-${p.level}`}>
          <button type="button" onClick={() => p.tableId && onSelect(p.tableId, p.columnId)} disabled={!p.tableId} title={p.why || ''}>
            <span className="pb-icon" aria-label={p.level}>{LEVEL_ICON[p.level]}</span>
            <span className="pb-text">{showWhere && <code>{p.where}</code>} {p.text}{p.why && <small>{p.why}</small>}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function DesignProps({ design, onSelect }) {
  const problems = validateDesign(design)
  const counts = ['error', 'warning', 'info'].map(l => problems.filter(p => p.level === l).length)
  return (
    <div>
      <Section title={`Problems (${counts[0]} errors, ${counts[1]} warnings, ${counts[2]} notes)`}>
        <ProblemList problems={problems} onSelect={onSelect} />
      </Section>
      <Section title="Design">
        {design.tables.length === 0 ? (
          <p className="ss-hint">No tables yet. Use <b>Add table</b>, <b>Import SQL</b>, or load the <b>Example</b>.</p>
        ) : (
          <ul className="ss-tablelist">
            {design.tables.map(t => {
              const a = analyzeTable(t)
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => onSelect(t.id, null)}>
                    <span>{t.name}</span><span className={`ss-pill ss-pill-${formClass(a)}`}>{a.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
      <Section title="How to use it">
        <ol className="ss-help">
          <li>Click a table to edit it here. Drag its header to move it.</li>
          <li>Set each column’s <b>Foreign key</b> to draw a relationship. Crow’s feet mark the “many” side; ○ means optional.</li>
          <li>Set each column’s <b>Decided by (FD)</b>. The badge on each table then says 1NF, 2NF or 3NF, and why.</li>
          <li>Use <b>Apply the split</b> to normalize a table, then export the SQL or PNGs.</li>
        </ol>
      </Section>
    </div>
  )
}

export default function PropertiesPanel({ design, diagram = design, selectedTableId, selectedColumnId, commit, onSelect, focused, onFocus }) {
  const table = design.tables.find(t => t.id === selectedTableId)
  return (
    <aside key={table?.id} className="ss-props" aria-label="Properties" style={{ '--pk-color': PK_COLOR }}>
      <div className="ss-props-title oc-header-gradient">
        <div>Properties{table && <strong title={table.name}>{table.name}</strong>}</div>
        {table && onFocus && (
          <button type="button" className={`ss-btn-sm ss-props-focus${focused ? ' ss-primary' : ''}`} aria-pressed={!!focused} onClick={onFocus}
            title="Only this table and the tables related to it, laid out on their own; Show all brings your layout back">
            <Focus size={13} /> {focused ? 'Show all tables' : 'Show only related'}
          </button>
        )}
      </div>
      <datalist id="ss-types">{TYPES.map(t => <option key={t} value={t} />)}</datalist>
      {table
        ? <TableProps design={design} diagram={diagram} table={table} selectedColumnId={selectedColumnId} commit={commit} onSelect={onSelect} />
        : <DesignProps design={design} onSelect={onSelect} />}
    </aside>
  )
}
