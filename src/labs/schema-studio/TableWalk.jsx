// The table walk on the Docs tab: one table at a time, what the design already says about it, and
// the two questions only you can answer. Answers are the 0.3 and 2.1 rows linked to the table.
import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, KeyRound, Lightbulb, Link2, X } from 'lucide-react'
import { setTableAnswer, tableClues, walkTables } from './walk.js'
import { relationships } from './model.js'
import { PK_COLOR, relColor, typeColor } from './colors.js'
import ColorKey from './ColorKey.jsx'

const SHOW_COLS = 12
const short = v => { const s = String(v ?? ''); return s.length > 28 ? `${s.slice(0, 26)}…` : s }

export default function TableWalk({ design, commitTyping, onClose, onDone }) {
  const list = useMemo(() => walkTables(design), [design])
  const [at, setAt] = useState(() => (list.find(x => !x.done) || list[0])?.table.id)
  const [allCols, setAllCols] = useState(false)
  const i = Math.max(0, list.findIndex(x => x.table.id === at))
  const cur = list[i]
  const done = list.filter(x => x.done).length
  const clues = useMemo(() => (cur ? tableClues(design, cur.table) : []), [design, cur])
  const fkColor = useMemo(() => new Map(relationships(design).map((r, i) => [r.fromColumn.id, relColor(i)])), [design])
  if (!cur) return <p className="dv-walk-empty">No tables yet. Make some on the Diagram tab, or open a database file on the SQL tab.</p>

  const t = cur.table
  const go = id => { setAt(id); setAllCols(false) }
  const nextOpen = list.slice(i + 1).find(x => !x.done) || list.slice(0, i).find(x => !x.done)
  const answer = (field, value) => commitTyping(setTableAnswer(design, t.id, field, value))
  const cols = allCols ? t.columns : t.columns.slice(0, SHOW_COLS)
  const rows = (t.rows || []).slice(0, 3)

  return (
    <div className="dv-walk" aria-label="Tables, one at a time">
      <div className="dv-walk-head">
        <span className="dv-guided-step">Table {i + 1} of {list.length}</span>
        <span className="dv-walk-bar" aria-hidden="true"><span style={{ width: `${(100 * done) / list.length}%` }} /></span>
        <span className="dv-walk-count">{done} explained</span>
        <select className="ss-in dv-walk-pick" aria-label="Go to a table" value={t.id} onChange={e => go(e.target.value)}>
          {list.map((x, k) => <option key={x.table.id} value={x.table.id}>{x.done ? '✓ ' : ''}{k + 1}. {x.table.name}</option>)}
        </select>
        <button type="button" className="ss-btn-sm" onClick={onClose} title="Back to the sections"><X size={13} /> Close</button>
      </div>

      {done === 0 && i === 0 && (
        <p className="dv-walk-intro">Read a database one table at a time, starting with the tables that point at nothing. For each one, look at what it holds and how it’s linked, then say in your own words what one row is and why it’s there. Your answers go into 0.3 Glossary and 2.1.</p>
      )}

      <h3 className="dv-walk-name">{t.name}{cur.done && <Check size={15} className="dv-walk-ok" aria-label="Explained" />}</h3>

      {clues.length > 0 && (
        <ul className="dv-walk-clues" aria-label="What the keys say">
          {clues.map(c => <li key={c.kind}><Lightbulb size={13} /> {c.text}</li>)}
        </ul>
      )}

      <ColorKey />
      <div className="dv-walk-cols" aria-label="Columns">
        {cols.map(c => (
          <span key={c.id} className={`dv-walk-col${c.pk ? ' is-pk' : ''}${c.fk ? ' is-fk' : ''}`} title={c.note || undefined} style={{ '--kc': c.fk ? fkColor.get(c.id) : c.pk ? PK_COLOR : undefined }}>
            {c.pk && <KeyRound size={11} aria-label="Primary key" style={{ color: PK_COLOR }} />}{c.fk && <Link2 size={11} aria-label="Foreign key" style={{ color: fkColor.get(c.id) }} />}
            <b>{c.name}</b> <em style={{ color: typeColor(c.type) }}>{c.type}</em>{c.fk && <span className="dv-walk-to" style={{ color: fkColor.get(c.id) }}>→ {c.fk.table}</span>}
          </span>
        ))}
        {t.columns.length > SHOW_COLS && (
          <button type="button" className="ss-btn-sm" onClick={() => setAllCols(v => !v)}>{allCols ? 'Fewer' : `All ${t.columns.length} columns`}</button>
        )}
      </div>

      {rows.length > 0 && (
        <div className="dv-walk-rows">
          <table aria-label="Sample rows">
            <thead><tr>{cols.map(c => <th key={c.id}>{c.name}</th>)}</tr></thead>
            <tbody>{rows.map((r, k) => <tr key={k}>{cols.map(c => { const v = r[t.columns.indexOf(c)]; return <td key={c.id} title={String(v ?? '')}>{short(v)}</td> })}</tr>)}</tbody>
          </table>
          {t.rows.length > 3 && <span className="dv-walk-more">and {t.rows.length - 3} more rows</span>}
        </div>
      )}

      <label className="dv-walk-q">
        <span>In plain words, one row of <b>{t.name}</b> is…</span>
        <textarea className="ss-in" rows={2} value={cur.meaning} placeholder="e.g. one tool in the library, with its sizes" onChange={e => answer('meaning', e.target.value)} />
      </label>
      <label className="dv-walk-q dv-walk-aka">
        <span>Other names people use for it (optional)</span>
        <input className="ss-in" value={cur.aka} onChange={e => answer('aka', e.target.value)} />
      </label>
      <label className="dv-walk-q">
        <span>Why does the database need <b>{t.name}</b>? What couldn’t it record without it?</span>
        <textarea className="ss-in" rows={2} value={cur.reason} placeholder="e.g. programs pick their tools from it, so each tool is stored once" onChange={e => answer('reason', e.target.value)} />
      </label>

      <div className="dv-guided-actions">
        <button type="button" className="ss-btn-sm" disabled={i === 0} onClick={() => go(list[i - 1].table.id)}><ArrowLeft size={13} /> Previous</button>
        <button type="button" className="ss-btn-sm" disabled={i === list.length - 1} onClick={() => go(list[i + 1].table.id)}>Next <ArrowRight size={13} /></button>
        <span className="ss-sep" />
        {nextOpen
          ? <button type="button" className="ss-btn-sm ss-primary" onClick={() => go(nextOpen.table.id)}>Next table to explain: {nextOpen.table.name} <ArrowRight size={13} /></button>
          : <button type="button" className="ss-btn-sm ss-primary" onClick={onDone}>Every table is explained. Next: the rules in 1.3 <ArrowRight size={13} /></button>}
      </div>
    </div>
  )
}
