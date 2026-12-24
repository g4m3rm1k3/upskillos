// The Docs tab: the database requirements and design document, filled in with forms (no
// Markdown to type). Each section has its form, the guide's help for that section beside it
// (docGuide.md, examples from the built-in vet clinic), and a preview. Sections the design can
// answer (entities, keys, relationships, types, normalization, ERDs) are written from the design
// and only take notes. The data is saved with the design (design.docData); docs.js turns it into
// Markdown, and exportDocx.js into Word.
import { useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { AlertTriangle, ArrowDown, ArrowUp, BookOpen, Check, Compass, Download, Eye, FileCode, FileText, FolderDown, Link2, ListPlus, Plus, RotateCcw, SlidersHorizontal, Table2, Trash2, Wand2, X } from 'lucide-react'
import Diagram from './Diagram.jsx'
import DepDiagram from './DepDiagram.jsx'
import { arrange } from './layout.js'
import { pasteIntoGrid, GRIDS, PARTS, SECTIONS, allGridCols, stakeholderNames, withStakeholders, deleteMap, designDoc, docDataOf, docDesign, docImages, docTitle, exportChecks, gridCols, ids, isExcluded, linkTargets, moveMap, parseLinks, relink, sectionMarkdown } from './docs.js'
import { listProjects, loadProject } from './projects.js'
import guideText from './docGuide.md?raw'
import { SECTION_LESSONS, lessonLink } from './lessons.js'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import { CRUD, attrList, closeTo, impliedCrud, mappingIssues, processThings, renameThing, stepAttrTarget, stepTouches, thingKey } from './mapping.js'
import { groupsOf, rolesToScratch, scratchOf, sendToScratch } from './scratch.js'
import { fillFromDesign } from './links.js'
import TableWalk from './TableWalk.jsx'
import { WALK_HELP, walkTables } from './walk.js'
import { candidatesFill, checklistFill, descriptionDraft, questionFromHint, questionHints, traceFill } from './endResult.js'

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
    else if (/^## Further reading/.test(line)) key = 'reading'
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

const textOf = c => (Array.isArray(c) ? c.map(textOf).join('') : typeof c === 'string' || typeof c === 'number' ? String(c) : c?.props ? textOf(c.props.children) : '')
function headingSection(c) {
  const t = textOf(c)
  const m = /^(\d\.\d)\s/.exec(t)
  return m ? m[1] : undefined
}

// Section numbers to jump to in a preview of the whole document.
function JumpBar({ data, root, current }) {
  return (
    <div className="dv-jump" aria-label="Jump to a section">
      {SECTIONS.filter(s => !isExcluded(data, s.id)).map(s => (
        <button key={s.id} type="button" title={s.title} className={current === s.id ? 'is-on' : ''}
          onClick={() => root.current?.querySelector(`[data-sec="${s.id}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>
          {s.id}
        </button>
      ))}
    </div>
  )
}

// In the guide, a paragraph that opens in bold is marked by what it is (What it is, Your
// turn, Watch out, Example…), so each kind can be styled.
function guideKind(c) {
  const first = Array.isArray(c) ? c[0] : c
  if (!first || first.type !== 'strong') return undefined
  const t = textOf(first).toLowerCase()
  return t.startsWith('your turn') ? 'turn' : t.startsWith('watch out') ? 'watch' : /^(worked )?example/.test(t) ? 'example' : 'lead'
}

function Md({ children, live, details, guide }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]}
      components={{
        ...(guide ? { p: ({ children: c }) => <p data-kind={guideKind(c)}>{c}</p> } : {}),
        a: ({ href, children: c }) => <a href={href} target="_blank" rel="noreferrer">{c}</a>,
        h2: ({ children: c }) => <h2 data-sec={headingSection(c)}>{c}</h2>,
        h3: ({ children: c }) => <h3 data-sec={headingSection(c)}>{c}</h3>,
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

// onMap (for items other tables link to): (new list, old index -> new index or -1), so the
// links to them can be renumbered in the same step.
function RowTools({ list, i, onChange, onMap }) {
  const go = (next, map) => (onMap ? onMap(next, map) : onChange(next))
  return (
    <span className="dv-rowtools">
      <button type="button" className="ss-icon" aria-label="Move up" disabled={i === 0} onClick={() => go(move(list, i, -1), moveMap(list.length, i, i - 1))}><ArrowUp size={13} /></button>
      <button type="button" className="ss-icon" aria-label="Move down" disabled={i === list.length - 1} onClick={() => go(move(list, i, 1), moveMap(list.length, i, i + 1))}><ArrowDown size={13} /></button>
      <button type="button" className="ss-icon" aria-label="Delete row" onClick={() => go(list.filter((_, k) => k !== i), deleteMap(list.length, i))}><Trash2 size={13} /></button>
    </span>
  )
}

// A cell that names one stakeholder from 0.2. A name that isn't there (deleted, or typed
// before this was a list) stays, in red, until it's changed.
function PickCell({ value, onChange, options, label }) {
  const v = String(value ?? '').trim()
  const bad = v && !options.includes(v)
  return (
    <select className={`ss-in${bad ? ' dv-bad' : ''}`} value={v} aria-label={label} title={bad ? `“${v}” isn’t in 0.2 Stakeholders` : undefined} onChange={e => onChange(e.target.value)}>
      <option value="">{options.length ? '—' : 'Add stakeholders in 0.2 first'}</option>
      {bad && <option value={v}>{v} (not in 0.2)</option>}
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

// A cell that links to goals, objectives, requirements, rules and questions: only IDs that
// exist can be picked; one that no longer exists shows in red.
function LinkCell({ value, onChange, targets, label }) {
  const chosen = parseLinks(value)
  const byId = new Map(targets.map(t => [t.id, t]))
  const left = targets.filter(t => !chosen.includes(t.id))
  const kinds = [...new Set(left.map(t => t.kind))]
  const short = s => (s.length > 70 ? `${s.slice(0, 68)}…` : s)
  return (
    <div className="dv-links">
      {chosen.map(id => {
        const t = byId.get(id)
        return (
          <span key={id} className={`dv-chip${t ? '' : ' is-bad'}`} title={t ? `${id}: ${t.text}` : `${id} isn’t in the document`}>
            {id}
            <button type="button" aria-label={`Remove link ${id}`} onClick={() => onChange(chosen.filter(x => x !== id).join(', '))}><X size={11} /></button>
          </span>
        )
      })}
      {left.length > 0 && (
        <select className="ss-in dv-linkadd" value="" aria-label={`Add a link: ${label}`} onChange={e => e.target.value && onChange([...chosen, e.target.value].join(', '))}>
          <option value="">+ link</option>
          {kinds.map(k => (
            <optgroup key={k} label={k}>
              {left.filter(t => t.kind === k).map(t => <option key={t.id} value={t.id}>{t.id}: {short(t.text)}</option>)}
            </optgroup>
          ))}
        </select>
      )}
      {!targets.length && !chosen.length && <span className="dv-muted">Nothing to link yet</span>}
    </div>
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
          {c.custom && (
            <select className="ss-in dv-coltype" value={c.link ? 'link' : c.pick ? c.pick : 'text'} aria-label="Column type"
              onChange={e => put({ extra: cfg.extra.map(x => (x.key === c.key ? { ...x, link: e.target.value === 'link', pick: e.target.value === 'stakeholders' ? 'stakeholders' : undefined } : x)) })}>
              <option value="text">Text</option>
              <option value="link">Links to items</option>
              <option value="stakeholders">A stakeholder (from 0.2)</option>
            </select>
          )}
          {c.custom
            ? <button type="button" className="ss-icon" aria-label={`Remove column ${c.label}`} onClick={() => put({ extra: cfg.extra.filter(x => x.key !== c.key), hidden: (cfg.hidden || []).filter(k => k !== c.key) })}><Trash2 size={13} /></button>
            : <span className="dv-colsed-tag">{c.link ? 'links' : c.pick ? 'list' : 'built in'}</span>}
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
function DocGrid({ name, data, set, rows, onChange, onMap, idOf, addLabel, label }) {
  const [editing, setEditing] = useState(false)
  return (
    <div className="dv-docgrid">
      <div className="dv-docgrid-tools">
        <button type="button" className={`ss-btn-sm ${editing ? 'on' : ''}`} aria-expanded={editing} onClick={() => setEditing(e => !e)}><SlidersHorizontal size={13} /> Columns</button>
      </div>
      {editing && <ColumnsEditor data={data} name={name} onChange={columns => set({ columns })} onClose={() => setEditing(false)} />}
      <Grid label={label} rows={rows} onChange={onChange} onMap={onMap} idOf={idOf} addLabel={addLabel} cols={gridCols(data, name)} targets={linkTargets(data)} picks={{ stakeholders: stakeholderNames(data) }} />
    </div>
  )
}

// An editable table: one row per item, one input (or select) per column.
function Grid({ cols, rows, onChange, onMap, idOf, addLabel = 'Add row', label, targets = [], picks = {} }) {
  const blankRow = Object.fromEntries(cols.map(c => [c.key, c.options ? c.options[0] : '']))
  const set = (i, key, v) => onChange(rows.map((r, k) => (k === i ? { ...r, [key]: v } : r)))
  return (
    <div className="dv-grid-wrap">
      <table className="dv-grid" aria-label={label}>
        <thead><tr>{idOf && <th>ID</th>}{cols.map(c => <th key={c.key} style={c.width ? { width: c.width } : undefined}>{c.label}</th>)}<th /></tr></thead>
        <tbody onPaste={e => {
          // Rows copied from a spreadsheet or a document (tab-separated) fill the table.
          const text = e.clipboardData?.getData('text/plain') || ''
          const td = e.target.closest?.('td[data-col]')
          if (!td || !text.includes('\t')) return
          e.preventDefault()
          onChange(pasteIntoGrid(rows, cols, Number(td.dataset.row), Number(td.dataset.col), text, { numbered: !!idOf, blankRow }))
        }}>
          {rows.map((r, i) => (
            <tr key={i}>
              {idOf && <td className="dv-id">{idOf(i)}</td>}
              {cols.map((c, ci) => (
                <td key={c.key} data-row={i} data-col={ci}>
                  {c.link
                    ? <LinkCell value={r[c.key]} targets={targets} label={c.label} onChange={v => set(i, c.key, v)} />
                    : c.pick
                    ? <PickCell value={r[c.key]} options={picks[c.pick] || []} label={c.label} onChange={v => set(i, c.key, v)} />
                    : c.options && c.other
                    ? <ChoiceCell value={r[c.key]} options={c.options} label={c.label} onChange={v => set(i, c.key, v)} />
                    : c.options
                    ? <select className="ss-in" value={r[c.key] ?? ''} aria-label={c.label} onChange={e => set(i, c.key, e.target.value)}>{c.options.map(o => <option key={o} value={o}>{o || '—'}</option>)}</select>
                    : <textarea className="ss-in" rows={1} value={r[c.key] ?? ''} aria-label={c.label} placeholder={c.placeholder} onChange={e => set(i, c.key, e.target.value)} />}
                </td>
              ))}
              <td>
                {(r.link || (r.auto && !r.edited)) && (
                  <span className="dv-linked" title={r.link ? 'Linked to the design: rename it here or on the diagram and both change.' : 'Written from the design: it follows the constraint until you edit the text.'}
                    aria-label={r.link ? 'Linked to the design' : 'Written from the design'}><Link2 size={12} /></span>
                )}
                <RowTools list={rows} i={i} onChange={onChange} onMap={onMap} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sc-tools">
        <button type="button" className="ss-btn-sm" onClick={() => onChange([...rows, blankRow])}><Plus size={13} /> {addLabel}</button>
        <span className="dv-muted dv-pastehint">Rows copied from a spreadsheet or document can be pasted into any cell.</span>
      </div>
    </div>
  )
}

// A numbered list of one-line entries.
function StringList({ items, onChange, onMap, idOf, addLabel, placeholder }) {
  return (
    <div className="dv-list">
      {items.map((x, i) => (
        <div key={i} className="dv-listrow">
          {idOf && <span className="dv-id">{idOf(i)}</span>}
          <input className="ss-in" value={x} placeholder={placeholder} onChange={e => onChange(items.map((y, k) => (k === i ? e.target.value : y)))} />
          <RowTools list={items} i={i} onChange={onChange} onMap={onMap} />
        </div>
      ))}
      <button type="button" className="ss-btn-sm" onClick={() => onChange([...items, ''])}><Plus size={13} /> {addLabel}</button>
    </div>
  )
}

function GoalsEditor({ goals, onChange, onMap, onObjectivesMap }) {
  const set = (i, g) => onChange(goals.map((x, k) => (k === i ? g : x)))
  return (
    <div className="dv-nested">
      {goals.map((g, gi) => (
        <div key={gi} className="dv-card">
          <div className="dv-listrow">
            <span className="dv-id">{ids.goal(gi)}</span>
            <input className="ss-in" value={g.text} placeholder="A broad outcome, e.g. bill every visit correctly" onChange={e => set(gi, { ...g, text: e.target.value })} />
            <RowTools list={goals} i={gi} onChange={onChange} onMap={onMap} />
          </div>
          <div className="dv-indent">
            <StringList items={g.objectives || []} idOf={oi => ids.objective(gi, oi)} addLabel="Add objective" placeholder="Specific and checkable"
              onChange={objectives => set(gi, { ...g, objectives })} onMap={onObjectivesMap(gi)} />
          </div>
        </div>
      ))}
      <button type="button" className="ss-btn-sm" onClick={() => onChange([...goals, { text: '', objectives: [''] }])}><Plus size={13} /> Add goal</button>
    </div>
  )
}

// The business processes. Each step names the things it touches, with C R U D, the attributes
// it handles (which can go to Scratch), and a free note. The map is checked as you type.
function ProcessesEditor({ design, data, set, commitDesign }) {
  const processes = data.processes
  const onChange = next => set({ processes: next })
  const [sent, setSent] = useState(null) // { key: 'pi.si', text }
  const setP = (i, p) => onChange(processes.map((x, k) => (k === i ? p : x)))
  const setStep = (pi, si, st) => setP(pi, { ...processes[pi], steps: processes[pi].steps.map((x, k) => (k === si ? st : x)) })
  const issues = useMemo(() => mappingIssues(docDesign(design, data), data), [design, data])
  // Names to pick a thing from: things already used, Scratch groups, tables, 2.2 entities
  // (one per row: an "Entities" row names several).
  const suggestions = useMemo(() => {
    const seen = new Set()
    const out = []
    const add = n => { const k = thingKey(n); if (k && !seen.has(k)) { seen.add(k); out.push(String(n).trim()) } }
    processThings(data).forEach(t => add(t.name))
    groupsOf(scratchOf(design).items).forEach(g => add(g.name))
    design.tables.forEach(t => add(t.name))
    data.candidates.filter(c => /^entity/i.test(c.decision || '')).forEach(c => add(c.candidate))
    return out
  }, [design, data])
  const general = issues.filter(x => x.process == null)
  const send = (pi, si, st, target) => {
    const from = `${ids.process(pi)} step ${si + 1}`
    const res = sendToScratch(design, attrList(st.attrs).map(name => ({ name, group: target, from })))
    if (res.added) commitDesign(res.design)
    setSent({ key: `${pi}.${si}`, text: `${res.added} sent to Scratch${res.skipped ? `, ${res.skipped} already there` : ''}` })
  }
  return (
    <div className="dv-nested">
      {general.length > 0 && (
        <div className="dv-mapissues" role="status">
          <div className="dv-sub">Data map ({general.length})</div>
          <ul>{general.map((x, k) => <li key={k} data-level={x.level}>{x.text}</li>)}</ul>
        </div>
      )}
      {processes.map((p, pi) => (
        <div key={pi} className="dv-card">
          <div className="dv-listrow">
            <span className="dv-id">{ids.process(pi)}</span>
            <input className="ss-in" value={p.name} placeholder="A verb phrase, e.g. record a visit" onChange={e => setP(pi, { ...p, name: e.target.value })} />
            <RowTools list={processes} i={pi} onChange={onChange} />
          </div>
          <div className="dv-indent dv-steps">
            {(p.steps || []).map((st, si) => {
              const touches = st.touches || []
              const setT = next => setStep(pi, si, { ...st, touches: next })
              const names = stepTouches(st).map(t => t.thing.trim())
              const target = stepAttrTarget(st)
              const own = issues.filter(x => x.process === pi && x.step === si)
              const key = `${pi}.${si}`
              return (
                <div key={si} className="dv-step" aria-label={`${ids.process(pi)} step ${si + 1}`}>
                  <div className="dv-listrow">
                    <span className="dv-id">{si + 1}.</span>
                    <textarea className="ss-in dv-steptext" rows={1} value={st.text} placeholder="Who does what, e.g. the receptionist records the owner"
                      onChange={e => setStep(pi, si, { ...st, text: e.target.value })} />
                    <RowTools list={p.steps} i={si} onChange={steps => setP(pi, { ...p, steps })} />
                  </div>
                  <div className="dv-steprow">
                    <span className="dv-muted">Touches</span>
                    <div className="dv-touches">
                      {touches.map((t, ti) => (
                        <span key={ti} className="dv-touch">
                          <ThingPick value={t.thing} options={suggestions}
                            onPick={name => setT(touches.map((x, k) => (k === ti ? { ...x, thing: name } : x)))}
                            onRename={name => set(renameThing(data, t.thing, name))} />
                          <CrudCell value={t.crud} label={`${ids.process(pi)} step ${si + 1} on ${t.thing || 'thing'}`}
                            onChange={v => setT(touches.map((x, k) => (k === ti ? { ...x, crud: v } : x)))} />
                          <button type="button" className="dv-touchx" aria-label={`Remove ${t.thing || 'thing'}`} onClick={() => setT(touches.filter((_, k) => k !== ti))}><X size={12} /></button>
                        </span>
                      ))}
                      <ThingAdder options={suggestions.filter(n => !touches.some(t => thingKey(t.thing) === thingKey(n)))} known={suggestions} onAdd={name => setT([...touches, { thing: name, crud: CRUD.filter(L => impliedCrud(st.text).has(L)) }])} />
                    </div>
                  </div>
                  <div className="dv-steprow">
                    <span className="dv-muted">Attributes</span>
                    <input className="ss-in" value={st.attrs || ''} placeholder="The details it handles, e.g. owner name, phone" onChange={e => setStep(pi, si, { ...st, attrs: e.target.value })} />
                    {names.length > 1 && (
                      <select className="ss-in dv-attrsfor" value={target} aria-label="Attributes belong to" onChange={e => setStep(pi, si, { ...st, attrsFor: e.target.value })}>
                        {names.map(n => <option key={n} value={n}>of {n}</option>)}
                      </select>
                    )}
                    <button type="button" className="ss-btn-sm" disabled={!attrList(st.attrs).length}
                      title={target ? `Adds each attribute to Scratch in the group ${target}` : 'Adds each attribute to Scratch, unsorted'}
                      onClick={() => send(pi, si, st, target)}><ListPlus size={13} /> Send to Scratch</button>
                    {sent?.key === key && <span className="dv-muted" role="status">{sent.text}</span>}
                  </div>
                  <div className="dv-steprow">
                    <span className="dv-muted">Note</span>
                    <input className="ss-in" value={st.data || ''} placeholder="Anything else, e.g. search by phone first" onChange={e => setStep(pi, si, { ...st, data: e.target.value })} />
                  </div>
                  {own.length > 0 && <ul className="dv-stepissues">{own.map((x, k) => <li key={k} data-level={x.level}>{x.text}</li>)}</ul>}
                </div>
              )
            })}
            <button type="button" className="ss-btn-sm dv-selfstart" onClick={() => setP(pi, { ...p, steps: [...(p.steps || []), newStep()] })}><Plus size={13} /> Add step</button>
          </div>
        </div>
      ))}
      <button type="button" className="ss-btn-sm" onClick={() => onChange([...processes, { name: '', steps: [newStep()] }])}><Plus size={13} /> Add process</button>
    </div>
  )
}
const newStep = () => ({ text: '', data: '', touches: [], attrs: '' })

// A typed name, with a hint when it is one or two letters off a thing that already exists.
function NewThing({ known, initial = '', label, onDone, onCancel }) {
  const [v, setV] = useState(initial)
  const near = v.trim() ? closeTo(v, known) : ''
  const done = name => (String(name).trim() ? onDone(String(name).trim()) : onCancel())
  return (
    <span className="dv-touchadd">
      <input className="ss-in" autoFocus value={v} placeholder="New thing, e.g. Customer" aria-label={label}
        onChange={e => setV(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); done(v) } else if (e.key === 'Escape') onCancel() }} />
      <button type="button" className="ss-btn-sm" aria-label="Done" disabled={!v.trim()} onClick={() => done(v)}><Plus size={13} /></button>
      <button type="button" className="ss-icon" aria-label="Cancel" onClick={onCancel}><X size={12} /></button>
      {near && <button type="button" className="ss-btn-sm dv-didyou" onClick={() => done(near)}>Did you mean {near}?</button>}
    </span>
  )
}

// A list to choose from, plus "Other…" to type your own. A value not on the list shows as
// typed text, with a button back to the list.
function ChoiceCell({ value, options, label, onChange }) {
  const v = value ?? ''
  const [typing, setTyping] = useState(false)
  if (typing || (v && !options.includes(v))) {
    return (
      <span className="dv-choice">
        <textarea className="ss-in" rows={1} autoFocus={typing} value={v} aria-label={label} placeholder="Your own" onChange={e => onChange(e.target.value)}
          onBlur={() => setTyping(false)} />
        <button type="button" className="ss-icon" title="Choose from the list" aria-label={`Choose ${label} from the list`} onMouseDown={e => e.preventDefault()}
          onClick={() => { setTyping(false); onChange('') }}><ListPlus size={13} /></button>
      </span>
    )
  }
  return (
    <select className="ss-in" value={v} aria-label={label} onChange={e => (e.target.value === '::other' ? setTyping(true) : onChange(e.target.value))}>
      <option value="">—</option>
      {options.filter(Boolean).map(o => <option key={o} value={o}>{o}</option>)}
      <option value="::other">Other…</option>
    </select>
  )
}

// A thing a step touches: chosen from the things that exist; "Rename everywhere…" fixes a
// spelling in every step at once.
function ThingPick({ value, options, onPick, onRename }) {
  const [renaming, setRenaming] = useState(false)
  if (renaming) return <NewThing known={options.filter(n => thingKey(n) !== thingKey(value))} initial={value} label={`Rename ${value} everywhere`}
    onDone={n => { onRename(n); setRenaming(false) }} onCancel={() => setRenaming(false)} />
  const list = options.some(n => thingKey(n) === thingKey(value)) ? options : [value, ...options]
  const cur = list.find(n => thingKey(n) === thingKey(value)) ?? value
  return (
    <select className="ss-in dv-thingpick" value={cur} aria-label="Thing" onChange={e => (e.target.value === '::rename' ? setRenaming(true) : onPick(e.target.value))}>
      {list.map(n => <option key={n} value={n}>{n}</option>)}
      <option value={'::rename'}>Rename everywhere…</option>
    </select>
  )
}

// Adds a thing to a step: one that exists, or a new one.
function ThingAdder({ options, known, onAdd }) {
  const [typing, setTyping] = useState(false)
  if (typing || !options.length) {
    return typing
      ? <NewThing known={known} label="Add a thing" onDone={n => { onAdd(n); setTyping(false) }} onCancel={() => setTyping(false)} />
      : <button type="button" className="ss-btn-sm" onClick={() => setTyping(true)}><Plus size={13} /> New thing</button>
  }
  return (
    <select className="ss-in dv-thingadd" value="" aria-label="Add a thing" onChange={e => (e.target.value === '::new' ? setTyping(true) : e.target.value && onAdd(e.target.value))}>
      <option value="">+ thing</option>
      {options.map(n => <option key={n} value={n}>{n}</option>)}
      <option value={'::new'}>New thing…</option>
    </select>
  )
}

// ── Roles and permissions ───────────────────────────────────────────────────
const CRUD_NAMES = { C: 'Create', R: 'Read', U: 'Update', D: 'Delete' }
const PRESETS = [['', 'none'], ['R', 'read only'], ['CRU', 'all but delete'], ['CRUD', 'everything']]

// One role's rights on one data area: four letter buttons, and presets to set them at once.
function CrudCell({ value, onChange, label }) {
  const cur = value || []
  return (
    <span className="dv-crudcell" role="group" aria-label={label}>
      {['C', 'R', 'U', 'D'].map(p => {
        const on = cur.includes(p)
        return (
          <button key={p} type="button" className={on ? 'is-on' : ''} aria-pressed={on} title={`${CRUD_NAMES[p]}: ${on ? 'yes' : 'no'}`}
            onClick={() => onChange(on ? cur.filter(x => x !== p) : ['C', 'R', 'U', 'D'].filter(x => x === p || cur.includes(x)))}>{p}</button>
        )
      })}
      <select className="dv-preset" value="-" aria-label={`Set ${label}`} title="Set all four" onChange={e => e.target.value !== '-' && onChange(e.target.value ? e.target.value.split('') : [])}>
        <option value="-">▾</option>
        {PRESETS.map(([v, t]) => <option key={t} value={v}>{t}</option>)}
      </select>
    </span>
  )
}

// Several stakeholders from 0.2, as chips. A name no longer in 0.2 shows in red.
function MultiPick({ values, options, onChange, label, empty = 'Add stakeholders in 0.2 first' }) {
  const cur = values || []
  const left = options.filter(o => !cur.includes(o))
  return (
    <div className="dv-links">
      {cur.map(v => (
        <span key={v} className={`dv-chip${options.includes(v) ? '' : ' is-bad'}`} title={options.includes(v) ? v : `“${v}” isn’t in 0.2`}>
          {v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(cur.filter(x => x !== v))}><X size={11} /></button>
        </span>
      ))}
      {left.length > 0
        ? <select className="ss-in dv-linkadd" value="" aria-label={label} onChange={e => e.target.value && onChange([...cur, e.target.value])}>
            <option value="">+ for</option>
            {left.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        : !options.length && <span className="dv-muted">{empty}</span>}
    </div>
  )
}

// Roles × data areas. Two views of the same data: a grid (the role column stays put while
// the areas scroll) and one card per role with its areas listed down the page.
function RolesEditor({ design, data, set, commitDesign }) {
  const [view, setView] = useState('grid')
  const [sent, setSent] = useState('')
  const areas = data.roleAreas.length ? data.roleAreas : [...design.tables.map(t => t.name), 'Reports']
  const names = stakeholderNames(data)
  const setAreas = next => {
    const renamed = data.roles.map(r => ({ ...r, perms: Object.fromEntries(next.map((a, i) => [a, r.perms?.[a] ?? r.perms?.[areas[i]] ?? []])) }))
    set({ roleAreas: next, roles: renamed })
  }
  const setRole = (i, r) => set({ roles: data.roles.map((x, k) => (k === i ? r : x)), roleAreas: areas })
  const setPerm = (i, a, v) => setRole(i, { ...data.roles[i], perms: { ...data.roles[i].perms, [a]: v } })
  const served = new Set(data.roles.flatMap(r => r.for || []))
  const unserved = names.filter(n => !served.has(n))
  const missingTables = design.tables.map(t => t.name).filter(n => !areas.includes(n))
  const roleName = (r, i) => (
    <input className="ss-in" value={r.role} placeholder="e.g. receptionist" aria-label="Role" onChange={e => setRole(i, { ...r, role: e.target.value })} />
  )
  const forPick = (r, i) => (
    <MultiPick values={r.for} options={names} label={`Who the role ${r.role || i + 1} is for`} onChange={v => setRole(i, { ...r, for: v })} />
  )
  return (
    <div className="dv-roles">
      <div className="dv-sub">Data areas: the tables, or groups of them</div>
      <StringList items={areas} onChange={setAreas} addLabel="Add area" />
      {missingTables.length > 0 && (
        <button type="button" className="ss-btn-sm dv-selfstart" onClick={() => setAreas([...areas, ...missingTables])}><ListPlus size={13} /> Add every table as an area ({missingTables.length})</button>
      )}
      <div className="dv-rolesbar">
        <div className="dv-sub">Roles: the kinds of access the system gives, and who each is for</div>
        <span className="dv-seg" role="tablist" aria-label="Roles view">
          <button type="button" role="tab" aria-selected={view === 'grid'} className={view === 'grid' ? 'is-on' : ''} onClick={() => setView('grid')}>Grid</button>
          <button type="button" role="tab" aria-selected={view === 'cards'} className={view === 'cards' ? 'is-on' : ''} onClick={() => setView('cards')}>By role</button>
        </span>
      </div>
      {view === 'grid' ? (
        <div className="dv-grid-wrap">
          <table className="dv-grid dv-rolegrid" aria-label="Roles and permissions">
            <thead><tr><th className="dv-stick">Role and who it’s for</th>{areas.map(a => <th key={a}>{a || '—'}</th>)}<th /></tr></thead>
            <tbody>
              {data.roles.map((r, i) => (
                <tr key={i}>
                  <td className="dv-stick">{roleName(r, i)}{forPick(r, i)}</td>
                  {areas.map(a => <td key={a}><CrudCell value={r.perms?.[a]} label={`${r.role || 'role'} on ${a}`} onChange={v => setPerm(i, a, v)} /></td>)}
                  <td><RowTools list={data.roles} i={i} onChange={roles => set({ roles, roleAreas: areas })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="dv-rolecards">
          {data.roles.map((r, i) => (
            <div key={i} className="dv-card dv-rolecard" aria-label={`Role ${r.role || i + 1}`}>
              <div className="dv-listrow">{roleName(r, i)}<RowTools list={data.roles} i={i} onChange={roles => set({ roles, roleAreas: areas })} /></div>
              <div className="dv-rolefor"><span className="dv-muted">For</span>{forPick(r, i)}</div>
              <div className="dv-roleareas">
                {areas.map(a => (
                  <div key={a} className="dv-rolearea"><span>{a || '—'}</span><CrudCell value={r.perms?.[a]} label={`${r.role || 'role'} on ${a}`} onChange={v => setPerm(i, a, v)} /></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="sc-tools">
        <button type="button" className="ss-btn-sm" onClick={() => set({ roles: [...data.roles, { role: '', for: [], perms: {} }], roleAreas: areas })}><Plus size={13} /> Add role</button>
        {unserved.length > 0 && (
          <button type="button" className="ss-btn-sm" title={`Starts a role for: ${unserved.join(', ')}. Merge or delete the ones that don’t log in.`}
            onClick={() => set({ roles: [...data.roles, ...unserved.map(n => ({ role: n, for: [n], perms: {} }))], roleAreas: areas })}>
            <ListPlus size={13} /> Add a role for each stakeholder without one ({unserved.length})
          </button>
        )}
        {data.roles.some(r => String(r.role || '').trim()) && (
          <button type="button" className="ss-btn-sm" title="Adds a Role group to Scratch (role name, with your roles listed), and your roles as rows of the Scratch sheet if it is empty"
            onClick={() => {
              const res = rolesToScratch(design, data.roles)
              if (res.added || res.rows) commitDesign(res.design)
              setSent([res.added ? 'Role group added to Scratch' : 'Role group already in Scratch', res.rows ? `${res.rows} roles put in the Scratch sheet` : ''].filter(Boolean).join('; '))
            }}>
            <ListPlus size={13} /> Send roles to Scratch
          </button>
        )}
        {sent && <span className="dv-muted" role="status">{sent}</span>}
      </div>
    </div>
  )
}

// The form for one section.
function SectionForm({ id, design, data, set, live, details, commitDesign }) {
  const h = data.header
  // Moving or deleting an item others link to renumbers those links in the same step.
  const moved = (kind, patchOf, opts) => (list, map) => set(relink({ ...data, ...patchOf(list) }, kind, map, opts))
  const setH = patch => set({ header: { ...h, ...patch } })
  const notes = (
    <Field area label="Your notes for this section (added below the generated part)" value={data.notes[id]} onChange={v => set({ notes: { ...data.notes, [id]: v } })} />
  )
  const auto = SECTIONS.find(s => s.id === id)?.auto
  if (auto) {
    return (
      <>
        <p className="dv-autonote"><Wand2 size={13} /> Written from the design, so it is always current. Change it on the Diagram and Normalization tabs
          {id === '2.2' ? '; each column’s Meaning is its Description in the properties panel' : ''}.</p>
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
          <Field label="Owner" value={h.author} onChange={v => setH({ author: v })} />
          <Field label="Intended readers" value={h.readers} onChange={v => setH({ readers: v })} />
          <Field area label="In scope" value={h.inScope} onChange={v => setH({ inScope: v })} rows={2} />
          <Field area label="Out of scope" value={h.outScope} onChange={v => setH({ outScope: v })} rows={2} />
          <Field area label="Assumptions (one per line: A-1: …)" value={h.assumptions} onChange={v => setH({ assumptions: v })} />
          <Field label="Database engine" value={h.dbms} onChange={v => setH({ dbms: v })} placeholder="SQLite, SQL Server, PostgreSQL…" />
          <div className="dv-span"><Field area rows={5} label="Original request (optional): what you were asked for, in their words" value={h.scenario} onChange={v => setH({ scenario: v })}
            placeholder="The request, interview or meeting notes, an email or a ticket. Paste the text, or say where it’s kept. Leave blank if there isn’t one." /></div>
          <div className="dv-span">
            <DocGrid name="revisions" data={data} set={set} label="Revision history" rows={data.revisions} onChange={revisions => set({ revisions })} addLabel="Add revision" />
          </div>
          <div className="dv-span">{notes}</div>
        </div>
      )
    case '0.2':
      return (
        <>
          <DocGrid name="stakeholders" data={data} set={set} label="Stakeholders" rows={data.stakeholders} onChange={stakeholders => set(withStakeholders(data, stakeholders))} addLabel="Add stakeholder" />
          {notes}
        </>
      )
    case '0.3':
      return (
        <>
          <DocGrid name="glossary" data={data} set={set} label="Glossary" rows={data.glossary} onChange={glossary => set({ glossary })} addLabel="Add term" />
          {notes}
        </>
      )
    case '1.1':
      return (
        <>
          <Field area rows={2} label="Purpose" value={data.purpose} onChange={purpose => set({ purpose })} placeholder="The database exists to ___ for ___ so that ___." />
          <div className="dv-sub">Goals and objectives</div>
          <GoalsEditor goals={data.goals} onChange={goals => set({ goals })} onMap={moved('goal', goals => ({ goals }))}
            onObjectivesMap={gi => moved('objective', objectives => ({ goals: data.goals.map((g, k) => (k === gi ? { ...g, objectives } : g)) }), { goal: gi })} />
          {notes}
        </>
      )
    case '1.2':
      return (
        <>
          <DocGrid name="requirements" data={data} set={set} label="User requirements" rows={data.requirements} idOf={ids.requirement} onChange={requirements => set({ requirements })} onMap={moved('requirement', requirements => ({ requirements }))} addLabel="Add requirement" />
          <div className="dv-sub">Roles and permissions</div>
          <RolesEditor design={design} data={data} set={set} commitDesign={commitDesign} />
          {notes}
        </>
      )
    case '1.3':
      return (
        <>
          <div className="dv-sub">Business processes</div>
          <ProcessesEditor design={design} data={data} set={set} commitDesign={commitDesign} />
          <div className="dv-sub">Business rules</div>
          <DocGrid name="rules" data={data} set={set} label="Business rules" rows={data.rules} idOf={ids.rule} onChange={rules => set({ rules })} onMap={moved('rule', rules => ({ rules }))} addLabel="Add rule" />
          <p className="dv-autonote"><Wand2 size={13} /> The rules your constraints already enforce are listed after these automatically (C-01, C-02…).</p>
          {notes}
        </>
      )
    case '1.4': {
      const er = data.endResult
      const setER = patch => set({ endResult: { ...er, ...patch } })
      const hints = questionHints(data)
      const fill = checklistFill(data)
      return (
        <>
          <Field area label="The finished database (2 to 3 sentences: what it holds, who uses it, what it replaces)" value={er.description} onChange={description => setER({ description })} />
          <button type="button" className="ss-btn-sm dv-selfstart" title="Writes a first draft from 1.2 roles, 1.3 processes and the things they touch, to edit"
            onClick={() => (!String(er.description || '').trim() || window.confirm('Replace your description with a fresh draft?')) && setER({ description: descriptionDraft(design, data) })}>
            <Wand2 size={13} /> Draft from earlier sections
          </button>
          <div className="dv-sub">Questions it must answer</div>
          <StringList items={er.questions} idOf={ids.question} addLabel="Add question" placeholder="A question in plain English"
            onChange={questions => setER({ questions })} onMap={moved('question', questions => ({ endResult: { ...er, questions } }))} />
          {hints.length > 0 && (
            <details className="dv-hints">
              <summary>Where questions hide <span className="sc-count">{hints.length}</span> <span className="dv-muted">steps that read data, and Must requirements</span></summary>
              <ul>
                {hints.map(h => (
                  <li key={h.from}>
                    <span><strong>{h.from}</strong> {h.text}{h.reads.length > 0 && <span className="dv-muted"> (reads {h.reads.join(', ')})</span>}</span>
                    <button type="button" className="ss-btn-sm" title="Adds a question started from this, to rewrite in your own words"
                      onClick={() => setER({ questions: [...er.questions, questionFromHint(h)], usedHints: [...(er.usedHints || []), h.from] })}><Plus size={13} /> Start a question</button>
                    <button type="button" className="ss-icon" aria-label={`Skip ${h.from}`} title="No question here" onClick={() => setER({ usedHints: [...(er.usedHints || []), h.from] })}><X size={12} /></button>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className="dv-sub">Success checklist</div>
          <div className="dv-list">
            {data.endResult.checklist.map((c, i) => (
              <div key={i} className="dv-listrow">
                <input type="checkbox" checked={!!c.done} aria-label="Done" onChange={e => set({ endResult: { ...data.endResult, checklist: data.endResult.checklist.map((x, k) => (k === i ? { ...x, done: e.target.checked } : x)) } })} />
                <input className="ss-in" value={c.text} onChange={e => set({ endResult: { ...data.endResult, checklist: data.endResult.checklist.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) } })} />
                <RowTools list={data.endResult.checklist} i={i} onChange={checklist => set({ endResult: { ...data.endResult, checklist } })} />
              </div>
            ))}
            <div className="sc-tools">
              <button type="button" className="ss-btn-sm" onClick={() => setER({ checklist: [...er.checklist, { text: '', done: false }] })}><Plus size={13} /> Add item</button>
              <button type="button" className="ss-btn-sm" disabled={!fill.length} title="One item for each objective, Must requirement, rule and question not on the list yet"
                onClick={() => setER({ checklist: [...er.checklist, ...fill] })}><Wand2 size={13} /> Fill from earlier sections{fill.length ? ` (${fill.length})` : ''}</button>
            </div>
          </div>
          {notes}
        </>
      )
    }
    case '2.1':
      return (
        <>
          <DocGrid name="candidates" data={data} set={set} label="Candidates" rows={data.candidates} onChange={candidates => set({ candidates })} addLabel="Add candidate" />
          <div className="sc-tools">
            {(() => {
              const fill = candidatesFill(design, data)
              return (
                <button type="button" className="ss-btn-sm ss-primary" disabled={!fill.length} title="Each thing your 1.3 steps touch, each Scratch group and each table as an Entity, each attribute and column as an Attribute, with where it came from as the reason. Ones already listed are skipped."
                  onClick={() => set({ candidates: [...data.candidates, ...fill] })}><Wand2 size={13} /> Fill from 1.3, Scratch and tables{fill.length ? ` (${fill.length})` : ''}</button>
              )
            })()}
            <button type="button" className="ss-btn-sm" onClick={() => {
              const have = new Set(data.candidates.map(c => thingKey(c.candidate)))
              set({ candidates: [...data.candidates, ...design.tables.filter(t => !have.has(thingKey(t.name))).map(t => ({ candidate: t.name, decision: 'Entity', reason: '', ref: '' }))] })
            }}><ListPlus size={13} /> Add every table as a candidate</button>
          </div>
          {notes}
        </>
      )
    case '4.1':
      return (
        <>
          <DocGrid name="decisions" data={data} set={set} label="Decisions" rows={data.decisions} onChange={decisions => set({ decisions })} addLabel="Add decision" />
          <p className="dv-autonote"><Wand2 size={13} /> Tables you kept below 3NF on purpose are added to the log automatically.</p>
          {notes}
        </>
      )
    case '4.2':
      return (
        <>
          <DocGrid name="trace" data={data} set={set} label="Traceability" rows={data.trace} onChange={trace => set({ trace })} addLabel="Add row" />
          <TraceFill design={design} data={data} set={set} />
          <Field area label="What the schema does not do by itself, and what does" value={data.schemaGaps} onChange={schemaGaps => set({ schemaGaps })} />
          <p className="dv-autonote"><Wand2 size={13} /> Rules enforced by the application are listed after this automatically.</p>
          <Field area label="Gaps and next steps" value={data.gaps} onChange={gaps => set({ gaps })} />
        </>
      )
    default:
      return null
  }
}

// 4.2: a row per goal, Must requirement, rule and question, with the tables and columns each
// names. Only empty cells are filled; "How" stays the writer's except a rule's "Enforced by".
function TraceFill({ design, data, set }) {
  const fill = traceFill(design, data)
  const n = fill.added + fill.filled
  return (
    <div className="sc-tools">
      <button type="button" className="ss-btn-sm ss-primary" disabled={!n}
        title="Adds a row for every goal, Must requirement, rule and question, fills Where with the tables and columns each one names (or whose 2.1 candidate traces to it), and a rule's How with its Enforced by choice. Cells you typed in are kept. Check each Where; write each How in your own words."
        onClick={() => set({ trace: fill.trace })}><Wand2 size={13} /> Fill from the requirements, rules, questions and tables{n ? ` (${n})` : ''}</button>
    </div>
  )
}

// Whether a section has anything filled in (for the dot in the section list).
function filled(id, data) {
  const any = v => (Array.isArray(v) ? v.some(any) : typeof v === 'object' && v ? Object.values(v).some(any) : !!String(v ?? '').trim())
  const h = data.header
  return ({
    '0.1': any([h.name, h.author, h.inScope]), '0.2': any(data.stakeholders), '0.3': any(data.glossary), '1.1': any([data.purpose]) || any(data.goals),
    '1.2': any(data.requirements), '1.3': any(data.processes) || any(data.rules), '1.4': any(data.endResult.questions) || any([data.endResult.description]),
    '2.1': any(data.candidates), '4.1': any(data.decisions), '4.2': any(data.trace),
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

// Shown before an export when something is missing or unchecked: a dialog in the middle of the
// screen, over a dimmed backdrop, so it is seen wherever the document is scrolled to.
function ExportCheck({ checks, onGo, onExport, onClose }) {
  const icon = { error: '✗', warning: '⚠', info: 'ℹ' }
  const back = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    back.current?.focus()
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close.current() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  return (
    <div className="dv-checks-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="dv-checks" role="dialog" aria-modal="true" aria-label="Before you export">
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
        <button type="button" className="ss-btn-sm" ref={back} onClick={onClose}>Go back and fix</button>
        {onExport && <button type="button" className="ss-btn-sm ss-primary" onClick={onExport}>Export anyway</button>}
      </footer>
    </div>
    </div>
  )
}

// Recovery: the document (and Scratch items) from another project, such as an older copy
// opened from a saved file, put into this one. This project's tables stay as they are.
function TakeDocument({ design, projectId, commit }) {
  const others = listProjects().filter(p => p.id !== projectId)
  if (!others.length) return null
  return (
    <select className="ss-in dv-take" value="" aria-label="Take the document from another project"
      title="Copies another project's document (every section) and its Scratch items into this one. Your tables here are not changed."
      onChange={e => {
        const p = others.find(x => x.id === e.target.value)
        const from = p && loadProject(p.id)
        if (!from) return
        if (!window.confirm(`Replace this project’s document with the one from “${p.name}”? Its Scratch items are added too. Your tables here stay as they are. (Undo puts it back.)`)) return
        const have = new Set((design.scratch?.items || []).map(i => i.id))
        const items = [...(design.scratch?.items || []), ...((from.scratch?.items) || []).filter(i => !have.has(i.id)).map(i => ({ ...i, tableId: '' }))]
        commit({ ...design, docData: from.docData || {}, scratch: { ...(from.scratch || {}), ...(design.scratch || {}), items } }, { merge: false })
      }}>
      <option value="">Take document from…</option>
      {others.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  )
}

// The first line of a section's guide ("What it is. …"), for the guided walk's step card.
export const whatItIs = text => (/\*\*What it is\.\*\*\s*(.+)/.exec(text || '') || [])[1]?.trim() ?? ''

// Guided: the document one section at a time. Each step says what the section is, offers its lesson
// first (it opens beside the document and brings you back), and moves on when you are ready. The same
// forms as the plain view: guided only adds the walk.
function GuidedStep({ sec, data, steps, onGo, onGuide, openLesson }) {
  const at = steps.findIndex(s => s.id === sec)
  const meta = steps[at]
  if (!meta) return null
  const next = steps[at + 1], prev = steps[at - 1]
  const done = meta.auto || filled(sec, data)
  const lessons = SECTION_LESSONS[sec] || []
  return (
    <div className="dv-guided" aria-label="Guided step">
      <div className="dv-guided-head">
        <span className="dv-guided-step">Step {at + 1} of {steps.length}</span>
        <span className={`dv-guided-state${done ? ' is-done' : ''}`}>{meta.auto ? 'Written from your design' : done ? <><Check size={12} /> Started</> : 'Not started'}</span>
      </div>
      <p className="dv-guided-what">{whatItIs(GUIDE[sec]) || meta.title}</p>
      {meta.auto && <p className="dv-guided-note">Build it on the Diagram and Normalization tabs; this section fills itself in. Check it here, and add your notes.</p>}
      <div className="dv-guided-actions">
        {lessons.map(l => (
          <button key={l.sprint} type="button" className="ss-btn-sm ss-primary" onClick={() => openLesson(l.sprint)}><BookOpen size={13} /> Learn it first: Sprint {l.sprint}, {l.title}</button>
        ))}
        <button type="button" className="ss-btn-sm" onClick={onGuide}>How to write it</button>
        <span className="ss-sep" />
        {prev && <button type="button" className="ss-btn-sm" onClick={() => onGo(prev.id)}>← {prev.id}</button>}
        {next ? <button type="button" className="ss-btn-sm" onClick={() => onGo(next.id)}>I’m done: {next.id} {next.title} →</button>
          : <span className="dv-guided-note">Last step: run the export check, then export.</span>}
      </div>
    </div>
  )
}

export default function DocsView({ design, commitTyping, details, onExport, projectId, openAt }) {
  const data = useMemo(() => docDataOf(design), [design])
  const [sec, setSec] = useState(() => openAt?.sec && SECTIONS.some(s => s.id === openAt.sec) ? openAt.sec : '0.1')
  // A link back from a lesson ("Back to your document") opens its section.
  useEffect(() => { if (openAt?.sec && SECTIONS.some(s => s.id === openAt.sec)) setSec(openAt.sec) }, [openAt])
  const openLab = useOpenLab()
  // Guided walk on or off (the same for every project, kept in this browser).
  const [guided, setGuided] = useState(() => localStorage.getItem('schema-studio.guided') === 'on')
  useEffect(() => { localStorage.setItem('schema-studio.guided', guided ? 'on' : 'off') }, [guided])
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
    onExport(kind)
  }
  const set = patch => commitTyping({ ...design, docData: { ...data, ...patch } })
  const [filledMsg, setFilledMsg] = useState('')
  // The table walk: one table at a time, its meaning and reason (0.3 and 2.1).
  const [walk, setWalk] = useState(false)
  const toExplain = useMemo(() => walkTables(design).filter(x => !x.done).length, [design])
  const fill = () => {
    const { design: next, added } = fillFromDesign(design)
    const n = added.candidates + added.glossary + added.rules
    if (n) commitTyping(next)
    setFilledMsg(n ? `Added ${[[added.candidates, '2.1'], [added.glossary, '0.3'], [added.rules, '1.3']].filter(([k]) => k).map(([k, sec]) => `${k} in ${sec}`).join(', ')}.` : 'Nothing to add: the document already has every table and rule.')
  }
  const doc = useMemo(() => (whole || side === 'preview' ? designDoc(design, { data }) : ''), [design, data, whole, side])
  const meta = SECTIONS.find(s => s.id === sec)
  const part = sec.split('.')[0]
  const toggleSection = id => {
    const out = new Set(data.excludeSections || [])
    if (out.has(id)) out.delete(id); else out.add(id)
    set({ excludeSections: [...out] })
  }
  const include = id => (
    <input type="checkbox" className="dv-incl" checked={!isExcluded(data, id)} onChange={() => toggleSection(id)}
      title={isExcluded(data, id) ? 'Left out of the document: tick to put it back' : 'In the document: untick to leave it out'} aria-label={`Include ${id} in the document`} />
  )
  // The preview follows the section being edited.
  const previewRef = useRef(null)
  useEffect(() => {
    if (side === 'preview') previewRef.current?.querySelector(`[data-sec="${sec}"]`)?.scrollIntoView({ block: 'start' })
  }, [side, sec])

  const toolbar = (
    <div className="ss-pane-bar">
      <strong className="dv-title"><FileText size={14} /> {docTitle(data)}</strong>
      <button type="button" className={`ss-btn-sm${guided ? ' ss-primary' : ''}`} aria-pressed={guided} onClick={() => { setGuided(g => !g); setWhole(false) }}
        title="Walk through the document one section at a time, with the lesson for each section first"><Compass size={13} /> Guided</button>
      <button type="button" className={`ss-btn-sm${walk ? ' ss-primary' : ''}`} aria-pressed={walk} disabled={!design.tables.length} onClick={() => { setWalk(w => !w); setWhole(false) }}
        title="Go through the tables one at a time: what each holds, how it’s linked, and in your words what one row is and why it’s there (0.3 and 2.1)"><Table2 size={13} /> Tables, one at a time{toExplain > 0 && <span className="dv-walk-badge">{toExplain}</span>}</button>
      <button type="button" className={`ss-btn-sm${whole ? ' ss-primary' : ''}`} aria-pressed={whole} onClick={() => setWhole(w => !w)}><Eye size={13} /> Whole document</button>
      <TakeDocument design={design} projectId={projectId} commit={commitTyping} />
      <button type="button" className="ss-btn-sm" disabled={!design.tables.length} onClick={fill}
        title="Put what the tables already say into the document: an entity per table (2.1), a glossary term per table (0.3), a rule per foreign key, UNIQUE and CHECK (1.3). Rows already there are kept; the new ones follow the design as it changes."><Wand2 size={13} /> Fill from the design</button>
      {filledMsg && <span className="ss-ok" role="status">{filledMsg}</span>}
      <span className="ss-sep" />
      <button type="button" className="ss-btn-sm ss-primary" onClick={() => tryExport('word')} title="A Word document with the diagrams in it"><FileText size={13} /> Word (.docx)</button>
      <button type="button" className="ss-btn-sm" onClick={() => tryExport('html')} title="One web page with the diagrams in it: opens in any browser, and prints to PDF"><FileCode size={13} /> HTML</button>
      <button type="button" className="ss-btn-sm" onClick={() => tryExport('md')}><Download size={13} /> Markdown with images</button>
      <button type="button" className="ss-btn-sm" onClick={() => tryExport('zip')} title="Word, HTML, Markdown, the diagrams as PNG and SVG, schema.sql, the seed scripts and the design file"><FolderDown size={13} /> Zip with everything</button>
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
        <div className="ss-docs-body is-preview"><article className="ss-docs-preview" ref={previewRef}><JumpBar data={data} root={previewRef} /><Md live={live} details={details}>{doc}</Md></article></div>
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
                <div key={s.id} className={`dv-navrow${isExcluded(data, s.id) ? ' is-out' : ''}`}>
                  <button type="button" className={sec === s.id && !walk ? 'is-on' : ''} aria-current={sec === s.id && !walk ? 'true' : undefined} onClick={() => { setSec(s.id); setWalk(false) }}>
                    <span className={`dv-dot${s.auto ? ' is-auto' : filled(s.id, data) ? ' is-done' : ''}`} title={s.auto ? 'Written from the design' : filled(s.id, data) ? 'Filled in' : 'Not started'} />
                    <span className="dv-num">{s.id}</span> {s.title}
                  </button>
                  {include(s.id)}
                </div>
              ))}
            </div>
          ))}
        </nav>
        {walk ? (
        <section className="dv-form" aria-label="Tables, one at a time">
          <TableWalk design={design} commitTyping={commitTyping} onClose={() => setWalk(false)} onDone={() => { setWalk(false); setSec('1.3') }} />
        </section>
        ) : (
        <section className="dv-form" aria-label={meta?.title}>
          <h2>{`${sec} ${meta.title}`}</h2>
          {isExcluded(data, sec) && (
            <p className="dv-outnote">This section is left out of the document. Its answers are kept. <button type="button" className="ss-btn-sm" onClick={() => toggleSection(sec)}>Put it back</button></p>
          )}
          {guided && (
            <GuidedStep sec={sec} data={data} steps={SECTIONS.filter(s => !isExcluded(data, s.id))} onGo={setSec} onGuide={() => setSide('help')}
              openLesson={n => openLab('database-lab', lessonLink(n, sec))} />
          )}
          <SectionForm id={sec} design={design} data={data} set={set} live={live} details={details} commitDesign={commitTyping} />
          {(() => {
            const i = SECTIONS.findIndex(s => s.id === sec)
            const next = SECTIONS[i + 1]
            return next ? <button type="button" className="ss-btn-sm dv-next" onClick={() => setSec(next.id)}>Next: {`${next.id} ${next.title}`} →</button> : null
          })()}
        </section>
        )}
        <aside className="dv-side">
          <div className="ss-tabs-inline" role="tablist" aria-label="Side panel">
            <button type="button" role="tab" aria-selected={side === 'help'} className={side === 'help' ? 'is-on' : ''} onClick={() => setSide('help')}><BookOpen size={13} /> Guide</button>
            <button type="button" role="tab" aria-selected={side === 'preview'} className={side === 'preview' ? 'is-on' : ''} onClick={() => setSide('preview')}><Eye size={13} /> Preview</button>
          </div>
          {side === 'help' && walk ? (
            <div className="ss-docs-preview dv-help"><Md guide>{WALK_HELP}</Md></div>
          ) : side === 'help' ? (
            <div className="ss-docs-preview dv-help">
              {SECTION_LESSONS[sec] && (
                <div className="dv-learn" aria-label="Lessons for this section">
                  <strong>Learn this section</strong>
                  <span>A lesson opens beside your document; it brings you back here.</span>
                  {SECTION_LESSONS[sec].map(l => (
                    <button key={l.sprint} type="button" className="ss-btn-sm" onClick={() => openLab('database-lab', lessonLink(l.sprint, sec))}>
                      <BookOpen size={13} /> Sprint {l.sprint}: {l.title}
                    </button>
                  ))}
                </div>
              )}
              <Md guide>{GUIDE[sec] || ''}</Md>
              {GUIDE[`part-${part}`] && (
                <details className="dv-partintro"><summary>About Part {part}</summary><Md guide>{GUIDE[`part-${part}`]}</Md></details>
              )}
              <details className="dv-partintro"><summary>How the document fits together</summary><Md guide>{GUIDE.intro}</Md></details>
            </div>
          ) : (
            <div className="ss-docs-preview dv-help" ref={previewRef}><JumpBar data={data} root={previewRef} current={sec} /><Md live={live} details={details}>{doc}</Md></div>
          )}
        </aside>
      </div>
    </div>
  )
}
