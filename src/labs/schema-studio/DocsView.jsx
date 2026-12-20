// The Docs tab: the database requirements and design document, filled in with forms (no
// Markdown to type). Each section has its form, the guide's help for that section beside it
// (docGuide.md, examples from the built-in vet clinic), and a preview. Sections the design can
// answer (entities, keys, relationships, types, normalization, ERDs) are written from the design
// and only take notes. The data is saved with the design (design.docData); docs.js turns it into
// Markdown, and exportDocx.js into Word.
import { useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { AlertTriangle, ArrowDown, ArrowUp, BookOpen, Download, Eye, FileText, FolderDown, ListPlus, Plus, RotateCcw, SlidersHorizontal, Trash2, Wand2, X } from 'lucide-react'
import Diagram from './Diagram.jsx'
import DepDiagram from './DepDiagram.jsx'
import { arrange } from './layout.js'
import { GRIDS, PARTS, SECTIONS, allGridCols, designDoc, docDataOf, docDesign, docImages, docTitle, exportChecks, gridCols, ids, sectionMarkdown } from './docs.js'
import { downloadText, safeFileName } from './exportPng.js'
import guideText from './docGuide.md?raw'

// ── The guide, split into the chunk for each section ─────────────────────────
export function parseGuide(md) {
  const out = {}
  let key = null
  for (const line of md.split('\n')) {
    let m
    if (/^# /.test(line)) continue
    if (/^## How to use/.test(line)) key = 'intro'
    else if ((m = /^## Part (\d)/.exec(line))) key = `part-${m[1]}`
    else if ((m = /^### (\d\.\d) /.exec(line))) key = m[1]
    else if (/^## Reusing/.test(line)) key = 'agent'
    else if (/^## Sources/.test(line)) key = 'sources'
    if (key) out[key] = `${out[key] ?? ''}${line}\n`
  }
  return out
}
const GUIDE = parseGuide(guideText)

// ── Live images: the document's image links drawn from the design ───────────
function useLiveImages(design, details) {
  return useMemo(() => {
    const images = docImages(design)
    const map = { [images.draft]: { design } }
    if (images.finalDesign) map[images.final] = { design: arrange(images.finalDesign, { details }) }
    for (const sheets of Object.values(images.deps)) for (const sh of sheets) map[sh.path] = { table: sh.table, title: sh.title }
    return map
  }, [design, details])
}

function Md({ children, live, details }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]}
      components={{
        a: ({ href, children: c }) => <a href={href} target="_blank" rel="noreferrer">{c}</a>,
        img: ({ src, alt }) => {
          const item = live?.[src]
          if (!item) return <span className="ss-docs-missing">[image: {alt || src}]</span>
          return (
            <span className="ss-docs-img" title={`${src}: drawn from the design (a PNG in the Word file and the zip)`}>
              {item.table ? <DepDiagram table={item.table} title={item.title} /> : <Diagram design={item.design} interactive={false} details={details} pad={16} />}
            </span>
          )
        },
      }}>
      {children}
    </ReactMarkdown>
  )
}

// ── Form pieces ─────────────────────────────────────────────────────────────
function Field({ label, value, onChange, area, placeholder, rows = 3 }) {
  return (
    <label className="dv-field"><span>{label}</span>
      {area
        ? <textarea className="ss-in" rows={rows} value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input className="ss-in" value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </label>
  )
}

const move = (list, i, d) => {
  const j = i + d
  if (j < 0 || j >= list.length) return list
  const next = [...list]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

function RowTools({ list, i, onChange }) {
  return (
    <span className="dv-rowtools">
      <button type="button" className="ss-icon" aria-label="Move up" disabled={i === 0} onClick={() => onChange(move(list, i, -1))}><ArrowUp size={13} /></button>
      <button type="button" className="ss-icon" aria-label="Move down" disabled={i === list.length - 1} onClick={() => onChange(move(list, i, 1))}><ArrowDown size={13} /></button>
      <button type="button" className="ss-icon" aria-label="Delete row" onClick={() => onChange(list.filter((_, k) => k !== i))}><Trash2 size={13} /></button>
    </span>
  )
}

// The writer's own columns for one form table: rename, hide, add. Hidden columns keep their
// data, so showing one again brings it back.
function ColumnsEditor({ data, name, onChange, onClose }) {
  const cfg = data.columns[name] || {}
  const all = allGridCols(data, name)
  const shown = all.filter(c => !c.hidden).length
  const put = patch => onChange({ ...data.columns, [name]: { ...cfg, ...patch } })
  const builtIn = new Map(GRIDS[name].map(c => [c.key, c]))
  return (
    <div className="dv-colsed" role="group" aria-label="Columns">
      <div className="dv-colsed-head">
        <strong>Columns</strong>
        <span>Untick to hide (what you typed is kept). Headings you type here are used in the export too.</span>
        <button type="button" className="ss-icon" aria-label="Close columns" onClick={onClose}><X size={14} /></button>
      </div>
      {all.map(c => (
        <div key={c.key} className="dv-colsed-row">
          <input type="checkbox" checked={!c.hidden} disabled={!c.hidden && shown === 1} aria-label={`Show ${c.label}`}
            onChange={e => put({ hidden: e.target.checked ? (cfg.hidden || []).filter(k => k !== c.key) : [...(cfg.hidden || []), c.key] })} />
          {c.custom
            ? <input className="ss-in" value={c.label} aria-label="Column heading"
                onChange={e => put({ extra: cfg.extra.map(x => (x.key === c.key ? { ...x, label: e.target.value } : x)) })} />
            : <input className="ss-in" value={cfg.labels?.[c.key] ?? ''} placeholder={builtIn.get(c.key).label} aria-label="Column heading"
                onChange={e => put({ labels: { ...cfg.labels, [c.key]: e.target.value } })} />}
          {c.custom
            ? <button type="button" className="ss-icon" aria-label={`Remove column ${c.label}`} onClick={() => put({ extra: cfg.extra.filter(x => x.key !== c.key), hidden: (cfg.hidden || []).filter(k => k !== c.key) })}><Trash2 size={13} /></button>
            : <span className="dv-colsed-tag">built in</span>}
        </div>
      ))}
      <div className="dv-colsed-foot">
        <button type="button" className="ss-btn-sm" onClick={() => put({ extra: [...(cfg.extra || []), { key: `x${Date.now().toString(36)}`, label: 'New column' }] })}><Plus size={13} /> Add column</button>
        <button type="button" className="ss-btn-sm" disabled={!data.columns[name]} onClick={() => { const { [name]: _, ...rest } = data.columns; onChange(rest) }}><RotateCcw size={13} /> Reset to the template's columns</button>
      </div>
    </div>
  )
}

// A form table in the writer's columns (GRIDS in docs.js), with its Columns editor.
function DocGrid({ name, data, set, rows, onChange, idOf, addLabel, label }) {
  const [editing, setEditing] = useState(false)
  return (
    <div className="dv-docgrid">
      <div className="dv-docgrid-tools">
        <button type="button" className={`ss-btn-sm ${editing ? 'on' : ''}`} aria-expanded={editing} onClick={() => setEditing(e => !e)}><SlidersHorizontal size={13} /> Columns</button>
      </div>
      {editing && <ColumnsEditor data={data} name={name} onChange={columns => set({ columns })} onClose={() => setEditing(false)} />}
      <Grid label={label} rows={rows} onChange={onChange} idOf={idOf} addLabel={addLabel} cols={gridCols(data, name)} />
    </div>
  )
}

// An editable table: one row per item, one input (or select) per column.
function Grid({ cols, rows, onChange, idOf, addLabel = 'Add row', label }) {
  const blankRow = Object.fromEntries(cols.map(c => [c.key, c.options ? c.options[0] : '']))
  const set = (i, key, v) => onChange(rows.map((r, k) => (k === i ? { ...r, [key]: v } : r)))
  return (
    <div className="dv-grid-wrap">
      <table className="dv-grid" aria-label={label}>
        <thead><tr>{idOf && <th>ID</th>}{cols.map(c => <th key={c.key} style={c.width ? { width: c.width } : undefined}>{c.label}</th>)}<th /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {idOf && <td className="dv-id">{idOf(i)}</td>}
              {cols.map(c => (
                <td key={c.key}>
                  {c.options
                    ? <select className="ss-in" value={r[c.key] ?? ''} aria-label={c.label} onChange={e => set(i, c.key, e.target.value)}>{c.options.map(o => <option key={o} value={o}>{o || '—'}</option>)}</select>
                    : <textarea className="ss-in" rows={1} value={r[c.key] ?? ''} aria-label={c.label} placeholder={c.placeholder} onChange={e => set(i, c.key, e.target.value)} />}
                </td>
              ))}
              <td><RowTools list={rows} i={i} onChange={onChange} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="ss-btn-sm" onClick={() => onChange([...rows, blankRow])}><Plus size={13} /> {addLabel}</button>
    </div>
  )
}

// A numbered list of one-line entries.
function StringList({ items, onChange, idOf, addLabel, placeholder }) {
  return (
    <div className="dv-list">
      {items.map((x, i) => (
        <div key={i} className="dv-listrow">
          {idOf && <span className="dv-id">{idOf(i)}</span>}
          <input className="ss-in" value={x} placeholder={placeholder} onChange={e => onChange(items.map((y, k) => (k === i ? e.target.value : y)))} />
          <RowTools list={items} i={i} onChange={onChange} />
        </div>
      ))}
      <button type="button" className="ss-btn-sm" onClick={() => onChange([...items, ''])}><Plus size={13} /> {addLabel}</button>
    </div>
  )
}

function GoalsEditor({ goals, onChange }) {
  const set = (i, g) => onChange(goals.map((x, k) => (k === i ? g : x)))
  return (
    <div className="dv-nested">
      {goals.map((g, gi) => (
        <div key={gi} className="dv-card">
          <div className="dv-listrow">
            <span className="dv-id">{ids.goal(gi)}</span>
            <input className="ss-in" value={g.text} placeholder="A broad outcome, e.g. bill every visit correctly" onChange={e => set(gi, { ...g, text: e.target.value })} />
            <RowTools list={goals} i={gi} onChange={onChange} />
          </div>
          <div className="dv-indent">
            <StringList items={g.objectives || []} idOf={oi => ids.objective(gi, oi)} addLabel="Add objective" placeholder="Specific and checkable"
              onChange={objectives => set(gi, { ...g, objectives })} />
          </div>
        </div>
      ))}
      <button type="button" className="ss-btn-sm" onClick={() => onChange([...goals, { text: '', objectives: [''] }])}><Plus size={13} /> Add goal</button>
    </div>
  )
}

function ProcessesEditor({ processes, onChange }) {
  const set = (i, p) => onChange(processes.map((x, k) => (k === i ? p : x)))
  return (
    <div className="dv-nested">
      {processes.map((p, pi) => (
        <div key={pi} className="dv-card">
          <div className="dv-listrow">
            <span className="dv-id">{ids.process(pi)}</span>
            <input className="ss-in" value={p.name} placeholder="A verb phrase, e.g. record a visit" onChange={e => set(pi, { ...p, name: e.target.value })} />
            <RowTools list={processes} i={pi} onChange={onChange} />
          </div>
          <div className="dv-indent">
            <Grid label={`Steps of ${p.name || ids.process(pi)}`} rows={p.steps || []} idOf={i => `${i + 1}.`} addLabel="Add step"
              cols={[{ key: 'text', label: 'Step' }, { key: 'data', label: 'Reads / creates / changes', width: '34%', placeholder: 'e.g. creates Visit' }]}
              onChange={steps => set(pi, { ...p, steps })} />
          </div>
        </div>
      ))}
      <button type="button" className="ss-btn-sm" onClick={() => onChange([...processes, { name: '', steps: [{ text: '', data: '' }] }])}><Plus size={13} /> Add process</button>
    </div>
  )
}

// Roles × data areas, with C R U D tick boxes in each cell.
function RolesEditor({ design, data, set }) {
  const areas = data.roleAreas.length ? data.roleAreas : [...design.tables.map(t => t.name), 'Reports']
  const setAreas = next => {
    const renamed = data.roles.map(r => ({ ...r, perms: Object.fromEntries(next.map((a, i) => [a, r.perms?.[a] ?? r.perms?.[areas[i]] ?? []])) }))
    set({ roleAreas: next, roles: renamed })
  }
  const setRole = (i, r) => set({ roles: data.roles.map((x, k) => (k === i ? r : x)), roleAreas: areas })
  return (
    <div className="dv-roles">
      <div className="dv-sub">Data areas (columns): the tables, or groups of them</div>
      <StringList items={areas} onChange={setAreas} addLabel="Add area" />
      <div className="dv-grid-wrap">
        <table className="dv-grid" aria-label="Roles and permissions">
          <thead><tr><th>Role</th>{areas.map(a => <th key={a}>{a || '—'}</th>)}<th /></tr></thead>
          <tbody>
            {data.roles.map((r, i) => (
              <tr key={i}>
                <td><input className="ss-in" value={r.role} aria-label="Role" onChange={e => setRole(i, { ...r, role: e.target.value })} /></td>
                {areas.map(a => (
                  <td key={a} className="dv-crud">
                    {['C', 'R', 'U', 'D'].map(p => {
                      const on = (r.perms?.[a] || []).includes(p)
                      return (
                        <label key={p} className={on ? 'is-on' : ''} title={{ C: 'Create', R: 'Read', U: 'Update', D: 'Delete' }[p]}>
                          <input type="checkbox" checked={on} onChange={() => {
                            const cur = r.perms?.[a] || []
                            setRole(i, { ...r, perms: { ...r.perms, [a]: on ? cur.filter(x => x !== p) : [...cur, p] } })
                          }} />{p}
                        </label>
                      )
                    })}
                  </td>
                ))}
                <td><RowTools list={data.roles} i={i} onChange={roles => set({ roles, roleAreas: areas })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="ss-btn-sm" onClick={() => set({ roles: [...data.roles, { role: '', perms: {} }], roleAreas: areas })}><Plus size={13} /> Add role</button>
      </div>
    </div>
  )
}

// The form for one section.
function SectionForm({ id, design, data, set, live, details }) {
  const h = data.header
  const setH = patch => set({ header: { ...h, ...patch } })
  const notes = (
    <Field area label="Your notes for this section (added below the generated part)" value={data.notes[id]} onChange={v => set({ notes: { ...data.notes, [id]: v } })} />
  )
  const auto = SECTIONS.find(s => s.id === id)?.auto
  if (auto) {
    return (
      <>
        <p className="dv-autonote"><Wand2 size={13} /> Written from the design, so it is always current. Change it on the Diagram and Normalization tabs
          {id === '2.3' ? '; each column’s Meaning is its Description in the properties panel' : ''}.</p>
        {notes}
        <div className="dv-autoview ss-docs-preview"><Md live={live} details={details}>{sectionMarkdown(design, data, id)}</Md></div>
      </>
    )
  }
  switch (id) {
    case '0.1':
      return (
        <div className="dv-form2">
          <Field label="Name" value={h.name} onChange={v => setH({ name: v })} placeholder="Project name" />
          <Field label="Version" value={h.version} onChange={v => setH({ version: v })} />
          <Field label="Author" value={h.author} onChange={v => setH({ author: v })} />
          <Field label="Intended readers" value={h.readers} onChange={v => setH({ readers: v })} />
          <Field area label="In scope" value={h.inScope} onChange={v => setH({ inScope: v })} rows={2} />
          <Field area label="Out of scope" value={h.outScope} onChange={v => setH({ outScope: v })} rows={2} />
          <Field area label="Assumptions (one per line: A-1: …)" value={h.assumptions} onChange={v => setH({ assumptions: v })} />
          <Field label="Target DBMS" value={h.dbms} onChange={v => setH({ dbms: v })} />
          <div className="dv-span"><Field area rows={5} label="Source scenario (paste or link)" value={h.scenario} onChange={v => setH({ scenario: v })} /></div>
        </div>
      )
    case '0.2':
      return (
        <>
          <DocGrid name="stakeholders" data={data} set={set} label="Stakeholders" rows={data.stakeholders} onChange={stakeholders => set({ stakeholders })} addLabel="Add stakeholder" />
          {notes}
        </>
      )
    case '1.1':
      return (
        <>
          <Field area rows={2} label="Purpose" value={data.purpose} onChange={purpose => set({ purpose })} placeholder="The database exists to ___ for ___ so that ___." />
          <div className="dv-sub">Goals and objectives</div>
          <GoalsEditor goals={data.goals} onChange={goals => set({ goals })} />
          {notes}
        </>
      )
    case '1.2':
      return (
        <>
          <DocGrid name="requirements" data={data} set={set} label="User requirements" rows={data.requirements} idOf={ids.requirement} onChange={requirements => set({ requirements })} addLabel="Add requirement" />
          <div className="dv-sub">Roles and permissions</div>
          <RolesEditor design={design} data={data} set={set} />
          {notes}
        </>
      )
    case '1.3':
      return (
        <>
          <div className="dv-sub">Business processes</div>
          <ProcessesEditor processes={data.processes} onChange={processes => set({ processes })} />
          <div className="dv-sub">Business rules</div>
          <DocGrid name="rules" data={data} set={set} label="Business rules" rows={data.rules} idOf={ids.rule} onChange={rules => set({ rules })} addLabel="Add rule" />
          <p className="dv-autonote"><Wand2 size={13} /> The rules your constraints already enforce are listed after these automatically (C-01, C-02…).</p>
          {notes}
        </>
      )
    case '1.4':
      return (
        <>
          <Field area label="The finished database (2 to 3 sentences: what it holds, who uses it, what it replaces)" value={data.endResult.description} onChange={description => set({ endResult: { ...data.endResult, description } })} />
          <div className="dv-sub">Questions it must answer</div>
          <StringList items={data.endResult.questions} idOf={ids.question} addLabel="Add question" placeholder="A question in plain English"
            onChange={questions => set({ endResult: { ...data.endResult, questions } })} />
          <div className="dv-sub">Success checklist</div>
          <div className="dv-list">
            {data.endResult.checklist.map((c, i) => (
              <div key={i} className="dv-listrow">
                <input type="checkbox" checked={!!c.done} aria-label="Done" onChange={e => set({ endResult: { ...data.endResult, checklist: data.endResult.checklist.map((x, k) => (k === i ? { ...x, done: e.target.checked } : x)) } })} />
                <input className="ss-in" value={c.text} onChange={e => set({ endResult: { ...data.endResult, checklist: data.endResult.checklist.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) } })} />
                <RowTools list={data.endResult.checklist} i={i} onChange={checklist => set({ endResult: { ...data.endResult, checklist } })} />
              </div>
            ))}
            <button type="button" className="ss-btn-sm" onClick={() => set({ endResult: { ...data.endResult, checklist: [...data.endResult.checklist, { text: '', done: false }] } })}><Plus size={13} /> Add item</button>
          </div>
          {notes}
        </>
      )
    case '2.1': {
      const m = data.modeling
      const setM = patch => set({ modeling: { ...m, ...patch } })
      return (
        <>
          <Field label="Approaches considered" value={m.considered} onChange={v => setM({ considered: v })} placeholder="e.g. ERM, UML class diagram, dimensional model" />
          <Field label="Chosen approach" value={m.chosen} onChange={v => setM({ chosen: v })} />
          <Field area label="Reason (tied to my requirements)" value={m.reason} onChange={v => setM({ reason: v })} />
          <Field label="Notation" value={m.notation} onChange={v => setM({ notation: v })} />
          {notes}
        </>
      )
    }
    case '2.2':
      return (
        <>
          <DocGrid name="candidates" data={data} set={set} label="Candidates" rows={data.candidates} onChange={candidates => set({ candidates })} addLabel="Add candidate" />
          <button type="button" className="ss-btn-sm" onClick={() => {
            const have = new Set(data.candidates.map(c => c.candidate))
            set({ candidates: [...data.candidates, ...design.tables.filter(t => !have.has(t.name)).map(t => ({ candidate: t.name, decision: 'Entity', reason: '', ref: '' }))] })
          }}><ListPlus size={13} /> Add every table as a candidate</button>
          {notes}
        </>
      )
    case '4.2':
      return (
        <>
          <Field area rows={6} label="Process summary: the decisions that shaped the design, what changed after normalization, what you assumed" value={data.summary} onChange={summary => set({ summary })} />
          <div className="dv-sub">Decision log</div>
          <DocGrid name="decisions" data={data} set={set} label="Decisions" rows={data.decisions} onChange={decisions => set({ decisions })} addLabel="Add decision" />
          <p className="dv-autonote"><Wand2 size={13} /> Tables you kept below 3NF on purpose are added to the log automatically.</p>
          {notes}
        </>
      )
    case '4.3':
      return (
        <>
          <DocGrid name="trace" data={data} set={set} label="Traceability" rows={data.trace} onChange={trace => set({ trace })} addLabel="Add row" />
          <button type="button" className="ss-btn-sm" onClick={() => {
            const have = new Set(data.trace.map(t => t.item))
            const items = [
              ...data.goals.map((_, i) => ids.goal(i)),
              ...data.requirements.map((r, i) => (r.priority === 'Must' ? ids.requirement(i) : null)).filter(Boolean),
              ...data.rules.map((_, i) => ids.rule(i)),
              ...data.endResult.questions.map((_, i) => ids.question(i)),
            ].filter(x => !have.has(x))
            set({ trace: [...data.trace, ...items.map(item => ({ item, how: '', where: '' }))] })
          }}><ListPlus size={13} /> Add a row for every goal, Must requirement, rule and question</button>
          <Field area label="What the schema does not do by itself, and what does" value={data.schemaGaps} onChange={schemaGaps => set({ schemaGaps })} />
          <p className="dv-autonote"><Wand2 size={13} /> Rules enforced by the application are listed after this automatically.</p>
          <Field area label="Gaps and next steps" value={data.gaps} onChange={gaps => set({ gaps })} />
        </>
      )
    case 'sources':
      return <StringList items={data.sources} onChange={sources => set({ sources })} addLabel="Add source" placeholder="Author, title, link" />
    default:
      return null
  }
}

// Whether a section has anything filled in (for the dot in the section list).
function filled(id, data) {
  const any = v => (Array.isArray(v) ? v.some(any) : typeof v === 'object' && v ? Object.values(v).some(any) : !!String(v ?? '').trim())
  const h = data.header
  return ({
    '0.1': any([h.name, h.author, h.inScope]), '0.2': any(data.stakeholders), '1.1': any([data.purpose]) || any(data.goals),
    '1.2': any(data.requirements), '1.3': any(data.processes) || any(data.rules), '1.4': any(data.endResult.questions) || any([data.endResult.description]),
    '2.1': any([data.modeling.reason]), '2.2': any(data.candidates), '4.2': any([data.summary]) || any(data.decisions),
    '4.3': any(data.trace), sources: any(data.sources),
  })[id]
}

// The tables the document covers: scratch or test tables can be left out without deleting them.
function TablePicker({ design, data, set }) {
  const out = new Set(data.excludeTables || [])
  const n = design.tables.length - design.tables.filter(t => out.has(t.name)).length
  return (
    <details className="dv-tables">
      <summary>Tables in the document ({n} of {design.tables.length})</summary>
      {design.tables.map(t => (
        <label key={t.id} className="ss-flag">
          <input type="checkbox" checked={!out.has(t.name)} onChange={e => {
            const next = new Set(out)
            if (e.target.checked) next.delete(t.name); else next.add(t.name)
            set({ excludeTables: [...next] })
          }} /> {t.name}
        </label>
      ))}
    </details>
  )
}

// Shown before an export when something is missing or unchecked.
function ExportCheck({ checks, onGo, onExport, onClose }) {
  const icon = { error: '✗', warning: '⚠', info: 'ℹ' }
  return (
    <div className="dv-checks" role="dialog" aria-label="Before you export">
      <header>
        <AlertTriangle size={15} /> <strong>Before you export: {checks.length} thing{checks.length === 1 ? '' : 's'} to look at</strong>
        <button type="button" className="ss-icon" aria-label="Close" onClick={onClose}><X size={14} /></button>
      </header>
      <ul>
        {checks.map((c, i) => (
          <li key={i} className={`dv-check is-${c.level}`}>
            <span>{icon[c.level]}</span>
            {c.section ? <button type="button" onClick={() => onGo(c.section)}>{c.text}</button> : <span>{c.text}</span>}
          </li>
        ))}
      </ul>
      <footer>
        <button type="button" className="ss-btn-sm" onClick={onClose}>Go back and fix</button>
        {onExport && <button type="button" className="ss-btn-sm ss-primary" onClick={onExport}>Export anyway</button>}
      </footer>
    </div>
  )
}

export default function DocsView({ design, commitTyping, details, onExport }) {
  const data = useMemo(() => docDataOf(design), [design])
  const [sec, setSec] = useState('0.1')
  const [side, setSide] = useState('help')
  const [whole, setWhole] = useState(false)
  const [pending, setPending] = useState(null)
  const live = useLiveImages(useMemo(() => docDesign(design, data), [design, data]), details)
  const checks = useMemo(() => exportChecks(design, data), [design, data])
  // Errors and warnings stop an export to show the list; notes alone don't.
  const serious = checks.filter(c => c.level !== 'info').length
  const tryExport = kind => {
    if (serious) setPending(kind)
    else run(kind)
  }
  const run = kind => {
    setPending(null)
    if (kind === 'md') downloadText(designDoc(design, { data }), `${safeFileName(docTitle(data))}_database_design.md`, 'text/markdown')
    else onExport(kind)
  }
  const set = patch => commitTyping({ ...design, docData: { ...data, ...patch } })
  const doc = useMemo(() => (whole || side === 'preview' ? designDoc(design, { data }) : ''), [design, data, whole, side])
  const meta = SECTIONS.find(s => s.id === sec)
  const part = sec.split('.')[0]

  const toolbar = (
    <div className="ss-pane-bar">
      <strong className="dv-title"><FileText size={14} /> {docTitle(data)}</strong>
      <button type="button" className={`ss-btn-sm${whole ? ' ss-primary' : ''}`} aria-pressed={whole} onClick={() => setWhole(w => !w)}><Eye size={13} /> Whole document</button>
      <span className="ss-sep" />
      <button type="button" className="ss-btn-sm ss-primary" onClick={() => tryExport('word')} title="A Word document with the diagrams in it"><FileText size={13} /> Word (.docx)</button>
      <button type="button" className="ss-btn-sm" onClick={() => tryExport('md')}><Download size={13} /> Markdown</button>
      <button type="button" className="ss-btn-sm" onClick={() => tryExport('zip')} title="Word, Markdown, the diagrams as PNGs, schema.sql, the seed scripts and the design file"><FolderDown size={13} /> Zip with everything</button>
      {checks.length > 0 && (
        <button type="button" className="ss-btn-sm dv-checkcount" onClick={() => setPending('none')} title="What to look at before exporting">
          {serious ? `⚠ ${serious} to check` : `ℹ ${checks.length} note${checks.length === 1 ? '' : 's'}`}
        </button>
      )}
      {pending && <ExportCheck checks={checks} onClose={() => setPending(null)} onExport={pending === 'none' ? null : () => run(pending)} onGo={id => { setPending(null); setWhole(false); setSec(id) }} />}
    </div>
  )

  if (whole) {
    return (
      <div className="ss-docs">
        {toolbar}
        <div className="ss-docs-body is-preview"><article className="ss-docs-preview"><Md live={live} details={details}>{doc}</Md></article></div>
      </div>
    )
  }

  return (
    <div className="ss-docs">
      {toolbar}
      <div className="dv-body">
        <nav className="dv-nav" aria-label="Document sections">
          <TablePicker design={design} data={data} set={set} />
          {PARTS.map(p => (
            <div key={p.id}>
              <div className="dv-part">{p.title}</div>
              {SECTIONS.filter(s => s.id.split('.')[0] === p.id).map(s => (
                <button key={s.id} type="button" className={sec === s.id ? 'is-on' : ''} aria-current={sec === s.id ? 'true' : undefined} onClick={() => setSec(s.id)}>
                  <span className={`dv-dot${s.auto ? ' is-auto' : filled(s.id, data) ? ' is-done' : ''}`} title={s.auto ? 'Written from the design' : filled(s.id, data) ? 'Filled in' : 'Not started'} />
                  <span className="dv-num">{s.id}</span> {s.title}
                </button>
              ))}
            </div>
          ))}
          <div className="dv-part">Sources</div>
          <button type="button" className={sec === 'sources' ? 'is-on' : ''} onClick={() => setSec('sources')}>
            <span className={`dv-dot${filled('sources', data) ? ' is-done' : ''}`} /> Sources
          </button>
        </nav>
        <section className="dv-form" aria-label={meta?.title}>
          <h2>{sec === 'sources' ? 'Sources' : `${sec} ${meta.title}`}</h2>
          <SectionForm id={sec} design={design} data={data} set={set} live={live} details={details} />
          {sec !== 'sources' && (() => {
            const i = SECTIONS.findIndex(s => s.id === sec)
            const next = SECTIONS[i + 1]
            return next ? <button type="button" className="ss-btn-sm dv-next" onClick={() => setSec(next.id)}>Next: {next.id === 'sources' ? 'Sources' : `${next.id} ${next.title}`} →</button> : null
          })()}
        </section>
        <aside className="dv-side">
          <div className="ss-tabs-inline" role="tablist" aria-label="Side panel">
            <button type="button" role="tab" aria-selected={side === 'help'} className={side === 'help' ? 'is-on' : ''} onClick={() => setSide('help')}><BookOpen size={13} /> Guide</button>
            <button type="button" role="tab" aria-selected={side === 'preview'} className={side === 'preview' ? 'is-on' : ''} onClick={() => setSide('preview')}><Eye size={13} /> Preview</button>
          </div>
          {side === 'help' ? (
            <div className="ss-docs-preview dv-help">
              <Md>{GUIDE[sec] || GUIDE.sources || ''}</Md>
              {sec !== 'sources' && GUIDE[`part-${part}`] && (
                <details className="dv-partintro"><summary>About Part {part}</summary><Md>{GUIDE[`part-${part}`]}</Md></details>
              )}
              <details className="dv-partintro"><summary>How the document fits together</summary><Md>{GUIDE.intro}</Md></details>
              <details className="dv-partintro"><summary>Using the document to prompt an agent</summary><Md>{GUIDE.agent}</Md></details>
            </div>
          ) : (
            <div className="ss-docs-preview dv-help"><Md live={live} details={details}>{doc}</Md></div>
          )}
        </aside>
      </div>
    </div>
  )
}
