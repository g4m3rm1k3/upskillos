// One section's form, drawn from its field list in sections.js. Grids edit lists of rows;
// numbered lists show each row's stable ID; link cells say which IDs they name and flag
// unknown ones; stakeholder cells offer the names from 0.2.
import { useId } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { addRow, getPath, idOf, linkTargets, moveRow, parseLinks, removeRow, setPath, stakeholderNames, updateRow, withStakeholders } from './model.js'
import { traceability } from './checks.js'
import { ActivitiesSection, SequencesSection, StatesSection, UseCasesSection } from './Uml.jsx'

// ── Cells ───────────────────────────────────────────────────────────────────
function Choice({ value, options, other, onChange, label }) {
  const v = value ?? ''
  const known = options.includes(v)
  return (
    <span className="rs-choice">
      <select aria-label={label} value={known ? v : '__other'} onChange={e => onChange(e.target.value === '__other' ? (known ? ' ' : v) : e.target.value)}>
        {options.map(o => <option key={o} value={o}>{o || '—'}</option>)}
        {(other || !known) && <option value="__other">Other…</option>}
      </select>
      {!known && <input aria-label={`${label} (your own)`} value={v.trim() ? v : ''} onChange={e => onChange(e.target.value)} autoFocus />}
    </span>
  )
}

// A cell that names IDs: what it links to, and which names are unknown.
function LinkNote({ value, known }) {
  const ids = parseLinks(value)
  if (!ids.length) return null
  return (
    <span className="rs-links">
      {ids.map(id => <span key={id} className={known.has(id) ? 'rs-chip' : 'rs-chip is-bad'} title={known.get(id) || 'Not in the document'}>{id}</span>)}
    </span>
  )
}

function Cell({ col, row, onChange, ctx, label }) {
  const v = row[col.key]
  if (col.readOnly) return <span className="rs-fixed">{v}</span>
  // A term Schema Studio linked to a table or column is that table's name: one name everywhere,
  // so it is renamed in Schema Studio (which would put the table's name back here otherwise).
  if (col.linked && row.link) return <span className="rs-fixed rs-linked" title="Named after a table or column in the database design. Rename it in Schema Studio.">{v}<span className="rs-from">database design</span></span>
  if (col.options) return <Choice value={v} options={col.options} other={col.other} onChange={x => onChange({ [col.key]: x })} label={label} />
  if (col.lines) {
    return <textarea aria-label={label} rows={Math.max(1, (v || []).length)} value={(v || []).join('\n')} onChange={e => onChange({ [col.key]: e.target.value.split('\n') })} onBlur={e => onChange({ [col.key]: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })} />
  }
  if (col.steps) {
    // Steps are Schema Studio's step objects: editing the text keeps what Schema Studio added to each.
    const steps = v || []
    const write = text => onChange({ [col.key]: text.split('\n').map((t, i) => ({ data: '', attrs: '', touches: [], ...steps[i], text: t })) })
    return <textarea aria-label={label} rows={Math.max(2, steps.length)} value={steps.map(s => s.text).join('\n')} onChange={e => write(e.target.value)} />
  }
  if (col.area) return <textarea aria-label={label} rows={2} value={v ?? ''} onChange={e => onChange({ [col.key]: e.target.value })} />
  const listId = col.pick ? ctx.pickId : undefined
  return (
    <>
      <input aria-label={label} value={v ?? ''} list={listId} placeholder={col.link ? col.link.split(' ').map(p => `${p}-01`).slice(0, 2).join(', ') : ''} onChange={e => onChange({ [col.key]: e.target.value })} />
      {col.link && <LinkNote value={v} known={ctx.known} />}
      {col.auto && row.auto && <span className="rs-from" title="Schema Studio wrote this rule from a constraint in the design, and rewrites it when the design changes, until you edit it.">{row.edited || (row.generated !== undefined && row.text !== row.generated) ? 'from the design, reworded' : 'from the database design'}</span>}
    </>
  )
}

// ── Grid ────────────────────────────────────────────────────────────────────
export function Grid({ field, doc, onChange, ctx }) {
  const rows = getPath(doc, field.path) || []
  const set = next => onChange(field.path === 'stakeholders' ? withStakeholders(doc, getPath(next, 'stakeholders')) : next)
  return (
    <fieldset className="rs-grid">
      <legend>{field.label}</legend>
      <div className="rs-grid-scroll">
        <table>
          <thead>
            <tr>
              {field.numbered && <th style={{ width: 70 }}>ID</th>}
              {field.cols.map(c => <th key={c.key} style={{ width: c.width }} title={c.title}>{c.label}</th>)}
              {!field.fixed && <th style={{ width: 84 }}><span className="rs-sr">Row actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={field.numbered ? idOf(field.numbered, r) : i}>
                {field.numbered && <td className="rs-id">{idOf(field.numbered, r)}</td>}
                {field.cols.map(c => (
                  <td key={c.key}>
                    <Cell col={c} row={r} ctx={ctx} label={`${c.label}, row ${i + 1}`} onChange={patch => set(updateRow(doc, field.path, i, patch))} />
                  </td>
                ))}
                {!field.fixed && (
                  <td className="rs-rowact">
                    <button type="button" className="rs-icon" aria-label={`Move row ${i + 1} up`} disabled={i === 0} onClick={() => set(moveRow(doc, field.path, i, i - 1))}><ArrowUp size={14} /></button>
                    <button type="button" className="rs-icon" aria-label={`Move row ${i + 1} down`} disabled={i === rows.length - 1} onClick={() => set(moveRow(doc, field.path, i, i + 1))}><ArrowDown size={14} /></button>
                    <button type="button" className="rs-icon rs-danger" aria-label={`Delete row ${i + 1}`} onClick={() => set(removeRow(doc, field.path, i))}><Trash2 size={14} /></button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!field.fixed && (
        <button type="button" className="rs-btn rs-add" onClick={() => set(addRow(doc, field.path, { ...Object.fromEntries(field.cols.map(c => [c.key, c.lines || c.steps ? [] : ''])), ...field.seed }))}>
          <Plus size={14} /> {field.add || 'Add a row'}
        </button>
      )}
    </fieldset>
  )
}

// ── Stories ─────────────────────────────────────────────────────────────────
const SCENARIO_HINTS = ['The normal case', 'A limit', 'An error']

function Stories({ doc, onChange, ctx }) {
  const path = 'prd.stories'
  const stories = doc.prd.stories
  const set = (i, patch) => onChange(updateRow(doc, path, i, patch))
  const setScenario = (i, j, patch) => set(i, { scenarios: stories[i].scenarios.map((sc, k) => (k === j ? { ...sc, ...patch } : sc)) })
  return (
    <div className="rs-stories">
      {stories.map((s, i) => {
        const id = idOf('stories', s)
        return (
          <article key={id} className="rs-story" aria-label={`Story ${id}`}>
            <header>
              <span className="rs-id">{id}</span>
              <span className="rs-story-line">
                As a <input aria-label={`${id} role`} value={s.role} placeholder="librarian" onChange={e => set(i, { role: e.target.value })} />,
                I want <input aria-label={`${id} action`} className="is-wide" value={s.action} placeholder="to lend a copy by scanning it" onChange={e => set(i, { action: e.target.value })} />
                so that <input aria-label={`${id} benefit`} className="is-wide" value={s.benefit} placeholder="the queue keeps moving" onChange={e => set(i, { benefit: e.target.value })} />.
              </span>
              <span className="rs-rowact">
                <button type="button" className="rs-icon" aria-label={`Move ${id} up`} disabled={i === 0} onClick={() => onChange(moveRow(doc, path, i, i - 1))}><ArrowUp size={14} /></button>
                <button type="button" className="rs-icon" aria-label={`Move ${id} down`} disabled={i === stories.length - 1} onClick={() => onChange(moveRow(doc, path, i, i + 1))}><ArrowDown size={14} /></button>
                <button type="button" className="rs-icon rs-danger" aria-label={`Delete ${id}`} onClick={() => onChange(removeRow(doc, path, i))}><Trash2 size={14} /></button>
              </span>
            </header>
            <div className="rs-story-meta">
              <label>Priority <Choice label={`${id} priority`} value={s.priority} options={['', 'Must', 'Should', 'Could', 'Won’t']} onChange={v => set(i, { priority: v })} /></label>
              <label>Traces to <input aria-label={`${id} traces to`} value={s.traces} placeholder="SR-01, RULE-01" onChange={e => set(i, { traces: e.target.value })} /></label>
              <LinkNote value={s.traces} known={ctx.known} />
            </div>
            {(s.scenarios || []).map((sc, j) => (
              <div key={j} className="rs-scenario">
                <div className="rs-scenario-head">
                  <span>Scenario</span>
                  <input aria-label={`${id} scenario ${j + 1} name`} value={sc.name} placeholder={SCENARIO_HINTS[j] || 'Another case'} onChange={e => setScenario(i, j, { name: e.target.value })} />
                  <button type="button" className="rs-icon rs-danger" aria-label={`Delete scenario ${j + 1} of ${id}`} onClick={() => set(i, { scenarios: s.scenarios.filter((_, k) => k !== j) })}><Trash2 size={14} /></button>
                </div>
                {['given', 'when', 'then'].map(k => (
                  <label key={k} className="rs-gwt">
                    <span>{k[0].toUpperCase() + k.slice(1)}</span>
                    <textarea aria-label={`${id} scenario ${j + 1} ${k}`} rows={Math.max(1, String(sc[k] || '').split('\n').length)} value={sc[k]} placeholder={k === 'then' ? 'A result you can check. Each extra line becomes an And.' : ''} onChange={e => setScenario(i, j, { [k]: e.target.value })} />
                  </label>
                ))}
              </div>
            ))}
            <button type="button" className="rs-btn-sm" onClick={() => set(i, { scenarios: [...(s.scenarios || []), { name: '', given: '', when: '', then: '' }] })}><Plus size={13} /> Add a scenario</button>
          </article>
        )
      })}
      <button type="button" className="rs-btn rs-add" onClick={() => onChange(addRow(doc, path, { role: '', action: '', benefit: '', priority: '', traces: '', scenarios: [{ name: '', given: '', when: '', then: '' }] }))}>
        <Plus size={14} /> Add a story
      </button>
    </div>
  )
}

// ── Review: every check, and the trace ──────────────────────────────────────
export function CheckList({ checks, onGo, empty = 'Nothing to flag here.' }) {
  if (!checks.length) return <p className="rs-ok">{empty}</p>
  return (
    <ul className="rs-checks">
      {checks.map((c, i) => (
        <li key={i} className={`is-${c.level}`}>
          <span className="rs-level">{c.level === 'warn' ? 'Fix' : 'Tip'}</span>
          <span>{c.text}</span>
          {onGo && <button type="button" className="rs-btn-sm" onClick={() => onGo(c.sec)}>{c.sec}</button>}
        </li>
      ))}
    </ul>
  )
}

function AllChecks({ ctx }) {
  const warns = ctx.checks.filter(c => c.level === 'warn').length
  return (
    <div>
      <p className="rs-lede">{warns ? `${warns} thing${warns > 1 ? 's' : ''} a reviewer would send back, and ${ctx.checks.length - warns} tip${ctx.checks.length - warns === 1 ? '' : 's'}.` : 'Nothing a reviewer would send back.'} Necessary and feasible are yours to judge: the studio can’t.</p>
      <CheckList checks={ctx.checks} onGo={ctx.go} empty="Every check passes." />
    </div>
  )
}

const ids = list => (list.length ? list.map(x => x.id).join(', ') : '—')
function Trace({ doc, ctx }) {
  const t = traceability(doc)
  const gaps = [...t.gaps.objectives, ...t.gaps.needs, ...t.gaps.untested]
  const orphans = [...t.orphans.needs, ...t.orphans.frs, ...t.orphans.stories]
  return (
    <div>
      <p className="rs-lede">Each objective, traced down to the scenarios that test it. A gap means missing work; an orphan means extra work.</p>
      {t.rows.length ? (
        <div className="rs-grid-scroll">
          <table className="rs-trace">
            <thead><tr><th>Objective</th><th>Business or stakeholder need</th><th>Product requirement</th><th>Story</th><th>Scenarios</th></tr></thead>
            <tbody>
              {t.rows.map(r => (
                <tr key={r.id}>
                  <td><b>{r.id}</b> {r.text}</td>
                  <td className={r.needs.length ? '' : 'is-gap'}>{ids(r.needs)}</td>
                  <td className={r.frs.length ? '' : 'is-gap'}>{ids(r.frs)}</td>
                  <td className={r.stories.length ? '' : 'is-gap'}>{ids(r.stories)}</td>
                  <td className={r.tests ? '' : 'is-gap'}>{r.tests || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="rs-muted">Add objectives in B3 to trace them.</p>}
      <div className="rs-trace-lists">
        <div><h4>Gaps</h4>{gaps.length ? <p>{gaps.join(', ')}</p> : <p className="rs-ok">None.</p>}</div>
        <div><h4>Orphans</h4>{orphans.length ? <p>{orphans.join(', ')}</p> : <p className="rs-ok">None.</p>}</div>
      </div>
      <CheckList checks={ctx.checks.filter(c => c.sec === 'Q2')} empty="" />
    </div>
  )
}

// ── A section ───────────────────────────────────────────────────────────────
function Field({ field, doc, onChange, ctx }) {
  switch (field.kind) {
    case 'row': return <div className="rs-row">{field.fields.map(f => <Field key={f.path} field={f} doc={doc} onChange={onChange} ctx={ctx} />)}</div>
    case 'grid': return <Grid field={field} doc={doc} onChange={onChange} ctx={ctx} />
    case 'stories': return <Stories doc={doc} onChange={onChange} ctx={ctx} />
    case 'checks': return <AllChecks ctx={ctx} />
    case 'trace': return <Trace doc={doc} ctx={ctx} />
    case 'usecases': return <UseCasesSection doc={doc} onChange={onChange} go={ctx.go} />
    case 'activities': return <ActivitiesSection doc={doc} onChange={onChange} />
    case 'sequences': return <SequencesSection doc={doc} onChange={onChange} />
    case 'states': return <StatesSection doc={doc} onChange={onChange} />
    default: {
      const v = getPath(doc, field.path) ?? ''
      const set = x => onChange(setPath(doc, field.path, x))
      return (
        <label className="rs-field" style={{ flexBasis: field.width, flexGrow: field.width ? 0 : 1 }}>
          <span>{field.label}</span>
          {field.kind === 'area'
            ? <textarea rows={field.rows || 3} value={v} placeholder={field.placeholder} onChange={e => set(e.target.value)} />
            : field.options
              ? <Choice label={field.label} value={v} options={field.options} onChange={set} />
              : <input type={field.type || 'text'} value={v} placeholder={field.placeholder} onChange={e => set(e.target.value)} />}
          {field.link && <LinkNote value={v} known={ctx.known} />}
        </label>
      )
    }
  }
}

export default function Form({ section, doc, onChange, checks, go }) {
  const pickId = useId()
  const termsId = useId()
  const known = new Map(linkTargets(doc).map(t => [t.id, t.text]))
  const ctx = { known, pickId, termsId, checks, go }
  return (
    <div className="rs-form">
      <datalist id={pickId}>{stakeholderNames(doc).map(n => <option key={n} value={n} />)}</datalist>
      <datalist id={termsId}>{doc.glossary.map(g => String(g.term || '').trim()).filter(Boolean).map(n => <option key={n} value={n} />)}</datalist>
      {section.fields.map((f, i) => <Field key={f.path || `${f.kind}${i}`} field={f} doc={doc} onChange={onChange} ctx={ctx} />)}
    </div>
  )
}

