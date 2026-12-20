// Entering functional dependencies. FdChips is one column's "Decided by" picker (used in the
// properties panel too); FdEditor is the whole table at once, one row per column, with the
// dependencies the sample rows suggest and a "Reviewed" tick for tables where the key really
// does decide everything.
import { Check } from 'lucide-react'
import { analyzeTable, suggestFds, updateColumn, updateTable } from './model.js'

export function FdChips({ table, col, onChange }) {
  const others = table.columns.filter(c => c.id !== col.id)
  return (
    <div className="ss-chips">
      <span className={`ss-chip-note${col.dependsOn.length ? '' : ' is-on'}`}>{col.dependsOn.length ? '' : 'the primary key'}</span>
      {others.map(o => {
        const on = col.dependsOn.includes(o.name)
        return (
          <button type="button" key={o.id} className={`ss-chip${on ? ' is-on' : ''}${o.pk ? ' is-key' : ''}`} aria-pressed={on}
            onClick={() => onChange(on ? col.dependsOn.filter(d => d !== o.name) : [...col.dependsOn, o.name])}>
            {o.name}
          </button>
        )
      })}
    </div>
  )
}

export default function FdEditor({ design, table, commit }) {
  const a = analyzeTable(table)
  const suggestions = suggestFds(table)
  const setDeps = (col, dependsOn) => commit(updateColumn(design, table.id, col.id, { dependsOn }))
  const accept = list => {
    let d = design
    for (const s of list) {
      const col = table.columns.find(c => c.name === s.to)
      if (col) d = updateColumn(d, table.id, col.id, { dependsOn: [s.from] })
    }
    commit(d)
  }
  return (
    <section className="nv-step fd-editor">
      <h3><span className="nv-num">0</span> Functional dependencies: what decides each column?</h3>
      <p>
        For each column, ask: <i>if I know which value, do I know this one?</i> Click the column(s) that decide it.
        Leave a row empty when only the key <code>{a.key.join(', ') || '(no key)'}</code> decides it.
        Key columns are outlined.
      </p>
      <div className="fd-grid" role="table" aria-label={`Functional dependencies of ${table.name}`}>
        {table.columns.filter(c => !c.pk).map(c => {
          const issue = a.issues.find(i => i.column === c.name)
          return (
            <div key={c.id} className={`fd-row${issue ? ' has-issue' : ''}`} role="row">
              <div className="fd-col" role="cell"><code>{c.name}</code> <span className="fd-arrow">← decided by</span></div>
              <div role="cell"><FdChips table={table} col={c} onChange={deps => setDeps(c, deps)} /></div>
              {issue && <div className="fd-why" role="cell">{issue.verdict === 'part' ? 'Partial (breaks 2NF)' : 'Transitive (breaks 3NF)'}</div>}
            </div>
          )
        })}
      </div>
      {suggestions.length > 0 && (
        <div className="ss-suggest">
          <strong>The sample rows suggest {suggestions.length} dependenc{suggestions.length === 1 ? 'y' : 'ies'}</strong>
          <small className="ss-hint">In every row, equal values on the left come with equal values on the right. Rows can agree by chance, so accept only what is true of the real world.</small>
          <div className="fd-suggest-list">
            {suggestions.map(s => (
              <button key={`${s.from}>${s.to}`} type="button" className="ss-btn-sm" onClick={() => accept([s])} title="Accept this dependency">
                <code>{s.from} → {s.to}</code>
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="ss-flag fd-reviewed">
        <input type="checkbox" checked={!!table.fdReviewed} onChange={e => commit(updateTable(design, table.id, { fdReviewed: e.target.checked }))} />
        <Check size={13} /> Reviewed: I’ve checked every column’s dependency{a.assumed ? ' (until then the badge shows 3NF?)' : ''}
      </label>
    </section>
  )
}
