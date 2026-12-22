// The UML part: a canvas and a properties panel for each kind of diagram, as Schema Studio has
// for tables. Click a shape to select it and edit it in the panel; drag actors, use cases and
// states to arrange them. Every edit goes into the document (umlEdit.js): use cases are
// stakeholders and stories, activities are process or flow steps, sequences and state
// machines are their Mermaid text, which stays editable under the canvas. Every diagram
// downloads as SVG or PNG (theme colours copied in by Schema Studio's exporter).
import { createContext, useContext, useId, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ImageDown, LayoutGrid, Maximize2, Minimize2, Plus, Trash2, ZoomIn, ZoomOut } from 'lucide-react'
import { activities, knownNames, layoutActivity, layoutSequence, layoutStates, layoutUseCases, parseSequence, parseStates, thingKey, useCases } from './uml.js'
import * as E from './umlEdit.js'
import { addRow, idOf, parseLinks, removeRow, updateRow } from './model.js'
import { downloadBlob, svgBlob, svgToPngBlob } from '../schema-studio/exportPng.js'

const safe = s => String(s || 'diagram').trim().replace(/[^\w.-]+/g, '-') || 'diagram'
const HML = ['', 'H', 'M', 'L']

// ── Canvas: drawing, selecting, dragging ────────────────────────────────────
function toSvg(svg, e) {
  const m = svg?.getScreenCTM?.()
  if (!m || !svg.createSVGPoint) return { x: e.clientX, y: e.clientY }
  const p = svg.createSVGPoint()
  p.x = e.clientX
  p.y = e.clientY
  return p.matrixTransform(m.inverse())
}

// A press on a shape: a click selects it; a drag (draggable shapes) moves it, saved on release.
function useDrag(onMove, onSelect) {
  const [drag, setDrag] = useState(null)
  const start = (e, key, x, y, canDrag = true) => {
    e.stopPropagation()
    const svg = e.currentTarget.ownerSVGElement
    const p = toSvg(svg, e)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ key, svg, x, y, dx: p.x - x, dy: p.y - y, sx: p.x, sy: p.y, moved: false, canDrag })
  }
  const move = e => {
    if (!drag?.canDrag) return
    const p = toSvg(drag.svg, e)
    setDrag(d => (d ? { ...d, x: p.x - d.dx, y: p.y - d.dy, moved: d.moved || Math.hypot(p.x - d.sx, p.y - d.sy) > 3 } : d))
  }
  const end = () => {
    if (!drag) return
    if (drag.moved) onMove(drag.key, { x: drag.x, y: drag.y })
    onSelect(drag.key)
    setDrag(null)
  }
  // Where a shape is drawn: where it is being dragged to, or its place.
  const at = (key, x, y) => (drag?.moved && drag.key === key ? { x: drag.x, y: drag.y } : { x, y })
  return { drag, start, move, end, at, select: onSelect }
}

// What a shape needs to be clickable, draggable and reachable from the keyboard.
const shape = (d, key, x, y, label, { selected, canDrag = true } = {}) => ({
  role: 'button',
  tabIndex: 0,
  'aria-label': label,
  'aria-pressed': !!selected,
  className: `rs-u-hit${selected ? ' is-sel' : ''}${canDrag ? ' is-drag' : ''}`,
  onPointerDown: e => d.start(e, key, x, y, canDrag),
  onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.select(key) } },
})

// Full screen: the studio gives the canvas and its properties the whole window (index.jsx holds it).
export const UmlView = createContext({ full: false, setFull: () => {} })
const ZOOMS = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 2.5]

function Canvas({ title, file, box, d, onBackground, children }) {
  const ref = useRef(null)
  const scroller = useRef(null)
  const markerId = useId().replace(/:/g, '')
  const { full, setFull } = useContext(UmlView)
  const [zoom, setZoom] = useState(1)
  const { x = 0, y = 0, width, height } = box
  const step = dir => setZoom(z => (dir > 0 ? ZOOMS.find(v => v > z + 0.01) ?? z : [...ZOOMS].reverse().find(v => v < z - 0.01) ?? z))
  const fit = () => {
    const el = scroller.current
    if (el) setZoom(Math.max(0.25, Math.min(3, Math.min((el.clientWidth - 4) / width, full ? (el.clientHeight - 4) / height : Infinity))))
  }
  return (
    <figure className="rs-fig rs-canvas">
      <div className="rs-fig-head">
        <figcaption>{title}</figcaption>
        <span className="rs-zoom">
          <button type="button" className="rs-icon" aria-label="Zoom out" title="Zoom out" onClick={() => step(-1)}><ZoomOut size={14} /></button>
          <button type="button" className="rs-btn-sm" title="Back to full size" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
          <button type="button" className="rs-icon" aria-label="Zoom in" title="Zoom in" onClick={() => step(1)}><ZoomIn size={14} /></button>
          <button type="button" className="rs-btn-sm" title="Fit the diagram to the space" onClick={fit}>Fit</button>
        </span>
        <button type="button" className="rs-btn-sm" aria-pressed={full} title={full ? 'Back to the studio (Esc)' : 'Give the diagram and its properties the whole window'} onClick={() => setFull(!full)}>
          {full ? <Minimize2 size={13} /> : <Maximize2 size={13} />} {full ? 'Exit full screen' : 'Full screen'}
        </button>
        <button type="button" className="rs-btn-sm" onClick={() => downloadBlob(svgBlob(ref.current), `${safe(file || title)}.svg`)}>SVG</button>
        <button type="button" className="rs-btn-sm" onClick={async () => downloadBlob(await svgToPngBlob(ref.current), `${safe(file || title)}.png`)}><ImageDown size={13} /> PNG</button>
      </div>
      <div className="rs-fig-scroll" ref={scroller}>
        <svg ref={ref} className="rs-uml" viewBox={`${x} ${y} ${width} ${height}`} width={width * zoom} height={height * zoom} role="group" aria-label={title}
          onPointerMove={d?.move} onPointerUp={d?.end} onPointerDown={() => onBackground?.()}>
          <defs>
            <marker id={`${markerId}-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path className="rs-u-head" d="M0,0 L10,5 L0,10 z" /></marker>
            <marker id={`${markerId}-o`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path className="rs-u-open" d="M0,0 L10,5 L0,10" /></marker>
          </defs>
          <rect className="rs-u-bg" x={x} y={y} width={width} height={height} />
          {children(`url(#${markerId}-a)`, `url(#${markerId}-o)`)}
        </svg>
      </div>
    </figure>
  )
}

function Actor({ x, y, name }) {
  return (
    <g className="rs-u-actor">
      <circle cx={x} cy={y - 26} r="8" />
      <path d={`M${x} ${y - 18} V${y + 4} M${x - 14} ${y - 10} H${x + 14} M${x} ${y + 4} L${x - 11} ${y + 22} M${x} ${y + 4} L${x + 11} ${y + 22}`} />
      <text x={x} y={y + 38} textAnchor="middle">{name}</text>
    </g>
  )
}

// ── Properties panel parts ──────────────────────────────────────────────────
function Props({ title, kind, children }) {
  return (
    <aside className="rs-props" aria-label="Properties">
      <div className="rs-props-head"><span>{kind}</span><b>{title}</b></div>
      {children}
    </aside>
  )
}
const Field = ({ label, children, hint }) => <label className="rs-pfield"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
const Select = ({ value, options, onChange, label }) => (
  <select aria-label={label} value={value ?? ''} onChange={e => onChange(e.target.value)}>
    {options.map(o => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o || '—'}</option>))}
  </select>
)
// A name whose change renames other things: typed freely, applied on Enter or leaving the box.
function NameInput({ value, onCommit, label }) {
  const [draft, setDraft] = useState(null)
  const commit = () => { if (draft != null && draft.trim() && draft !== value) onCommit(draft.trim()); setDraft(null) }
  return <input aria-label={label} value={draft ?? value} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } if (e.key === 'Escape') setDraft(null) }} />
}
// Text saved into Mermaid as it is typed. Mermaid drops a trailing space, so the box keeps what
// was typed while it has focus and the diagram follows each keystroke.
function LiveInput({ value, onChange, label, placeholder }) {
  const [draft, setDraft] = useState(null)
  return <input aria-label={label} placeholder={placeholder} value={draft ?? value ?? ''} onChange={e => { setDraft(e.target.value); onChange(e.target.value) }} onBlur={() => setDraft(null)} />
}
const Note = ({ children, warn }) => <p className={`rs-pnote${warn ? ' is-warn' : ''}`}>{children}</p>
const Btns = ({ children }) => <div className="rs-pbtns">{children}</div>
const Errors = ({ errors }) => (errors.length ? <ul className="rs-checks">{errors.map((e, j) => <li key={j} className="is-warn"><span className="rs-level">Line {e.line}</span><span>{e.message}</span></li>)}</ul> : null)

// A name used on a diagram: does the document know it? Offers to add it where it belongs.
function NameStatus({ doc, name, onChange }) {
  if (knownNames(doc).has(thingKey(name))) return <Note>“{name}” is named in the document: one name everywhere.</Note>
  return (
    <>
      <Note warn>“{name}” isn’t a stakeholder, persona or glossary term yet.</Note>
      <Btns>
        <button type="button" className="rs-btn-sm" onClick={() => onChange(E.actorToStakeholder(doc, name))}>Add as a stakeholder</button>
        <button type="button" className="rs-btn-sm" onClick={() => onChange(addRow(doc, 'glossary', { term: name, meaning: '', aka: '' }))}>Add to the glossary</button>
      </Btns>
    </>
  )
}

function Pills({ items, current, onPick, onAdd }) {
  return (
    <div className="rs-pills" role="tablist" aria-label="Diagrams">
      {items.map((it, i) => <button key={it.key} type="button" role="tab" aria-selected={i === current} onClick={() => onPick(i)}>{it.label}</button>)}
      {onAdd.map(a => <button key={a.label} type="button" className="rs-btn-sm" onClick={a.run}><Plus size={13} /> {a.label}</button>)}
    </div>
  )
}

// ── M1: use cases ───────────────────────────────────────────────────────────
export function UseCasesSection({ doc, onChange, go }) {
  const [sel, setSel] = useState(null) // 'a:<key>' | 'c:<US-xx>'
  const pos = doc.models.layout?.usecase || {}
  const d = useDrag((key, p) => onChange(E.setLayout(doc, 'usecase', key, p)), setSel)
  const l = layoutUseCases(useCases(doc), pos)
  const actorKey = sel?.startsWith('a:') ? sel.slice(2) : null
  const caseId = sel?.startsWith('c:') ? sel.slice(2) : null
  const actor = l.actors.find(a => a.key === actorKey)
  const story = caseId ? doc.prd.stories[E.storyIndex(doc, caseId)] : null
  const placeA = a => d.at(`a:${a.key}`, a.x, a.y)
  const placeC = c => d.at(`c:${c.id}`, c.x, c.y)

  const addActor = () => { const r = E.addActor(doc); onChange(r.doc); setSel(`a:${thingKey(r.name)}`) }
  const addCase = () => {
    const next = E.addUseCase(doc, actor?.name || l.actors[0]?.name || '')
    onChange(next)
    setSel(`c:${idOf('stories', next.prd.stories.at(-1))}`)
  }
  const sIndex = actor ? doc.stakeholders.findIndex(s => thingKey(s.name) === actor.key) : -1
  const sh = sIndex >= 0 ? doc.stakeholders[sIndex] : null
  const setSh = patch => onChange(updateRow(doc, 'stakeholders', sIndex, patch))
  const frs = caseId ? doc.prd.functional.filter(f => parseLinks(f.story).includes(caseId)) : []
  const scenarios = (story?.scenarios || []).filter(s => s.name || s.then)

  return (
    <div className="rs-umlwork">
      <div className="rs-umlmain">
        <div className="rs-tools">
          <button type="button" className="rs-btn-sm" onClick={addActor}><Plus size={13} /> Actor</button>
          <button type="button" className="rs-btn-sm" onClick={addCase}><Plus size={13} /> Use case{actor ? ` for ${actor.name}` : ''}</button>
          <button type="button" className="rs-btn-sm" title="Put every shape back where the studio would place it" onClick={() => onChange(E.clearLayout(doc, 'usecase'))}><LayoutGrid size={13} /> Tidy</button>
        </div>
        {l.cases.length || l.actors.length ? (
          <Canvas title={`Use cases: ${l.system}`} file="use-cases" box={{ x: l.minX, y: l.minY, width: l.width, height: l.height }} d={d} onBackground={() => setSel(null)}>
            {() => (
              <>
                <rect className="rs-u-boundary" x={l.box.x} y={l.box.y} width={l.box.w} height={l.box.h} rx="6" />
                <text className="rs-u-title" x={l.box.x + 12} y={l.box.y + 20}>{l.system}</text>
                {l.lines.map((ln, i) => {
                  const a = placeA(l.actors.find(x => x.key === ln.actor))
                  const c = l.cases.find(x => x.id === ln.case)
                  const cp = placeC(c)
                  const right = cp.x >= a.x
                  return <line key={i} className="rs-u-line" x1={a.x + (right ? 18 : -18)} y1={a.y} x2={cp.x + (right ? -c.rx : c.rx)} y2={cp.y} />
                })}
                {l.cases.map(c => {
                  const p = placeC(c)
                  return (
                    <g key={c.id} {...shape(d, `c:${c.id}`, c.x, c.y, `Use case ${c.id}: ${c.label}`, { selected: caseId === c.id })}>
                      <ellipse className="rs-u-case" cx={p.x} cy={p.y} rx={c.rx} ry={c.ry} />
                      <text className="rs-u-text" x={p.x} y={p.y + 4} textAnchor="middle">{c.label}</text>
                      <text className="rs-u-id" x={p.x + c.rx - 8} y={p.y - c.ry + 2} textAnchor="end">{c.id}</text>
                    </g>
                  )
                })}
                {l.actors.map(a => {
                  const p = placeA(a)
                  return (
                    <g key={a.key} {...shape(d, `a:${a.key}`, a.x, a.y, `Actor ${a.name}`, { selected: actorKey === a.key })}>
                      <rect className="rs-u-hitbox" x={p.x - 40} y={p.y - 40} width="80" height="86" />
                      <Actor x={p.x} y={p.y} name={a.name} />
                    </g>
                  )
                })}
              </>
            )}
          </Canvas>
        ) : <p className="rs-muted">Add an actor (someone who uses the product), then a use case: what they do with it.</p>}
      </div>

      {actor ? (
        <Props kind="Actor" title={actor.name}>
          <Field label="Name" hint="Renames the stakeholder and every story they play."><NameInput label="Actor name" value={actor.name} onCommit={name => { onChange(E.renameActor(doc, actor.key, name)); setSel(`a:${thingKey(name)}`) }} /></Field>
          {sh ? (
            <>
              <Field label="Type"><Select label="Actor type" value={sh.type} options={['', 'owner', 'user', 'funder', 'maintainer', 'indirect']} onChange={v => setSh({ type: v })} /></Field>
              <Field label="Goal"><input aria-label="Actor goal" value={sh.goal || ''} onChange={e => setSh({ goal: e.target.value })} /></Field>
              <div className="rs-prow">
                <Field label="Power"><Select label="Power" value={sh.power} options={HML} onChange={v => setSh({ power: v })} /></Field>
                <Field label="Interest"><Select label="Interest" value={sh.interest} options={HML} onChange={v => setSh({ interest: v })} /></Field>
              </div>
              <Note>A stakeholder in 0.2.</Note>
            </>
          ) : <NameStatus doc={doc} name={actor.name} onChange={onChange} />}
          <h4>Use cases</h4>
          {actor.cases.length
            ? <ul className="rs-plist">{actor.cases.map(id => <li key={id}><button type="button" onClick={() => setSel(`c:${id}`)}>{id} {l.cases.find(c => c.id === id)?.label}</button></li>)}</ul>
            : <Note warn>None yet: someone who uses the product does something with it.</Note>}
          <Btns>
            <button type="button" className="rs-btn-sm" onClick={addCase}><Plus size={13} /> Use case for {actor.name}</button>
            {sh && <button type="button" className="rs-btn-sm rs-danger" disabled={actor.cases.length > 0} title={actor.cases.length ? 'Move or delete their use cases first' : ''} onClick={() => { onChange(E.removeActor(doc, actor.key)); setSel(null) }}><Trash2 size={13} /> Delete actor</button>}
          </Btns>
        </Props>
      ) : story ? (
        <Props kind="Use case" title={caseId}>
          <Field label="Actor (who)"><Select label="Use case actor" value={thingKey(story.role)} options={l.actors.map(a => [a.key, a.name])} onChange={k => onChange(E.updateStory(doc, caseId, { role: l.actors.find(a => a.key === k)?.name || '' }))} /></Field>
          <Field label="I want (the use case)"><input aria-label="Use case action" value={story.action} onChange={e => onChange(E.updateStory(doc, caseId, { action: e.target.value }))} /></Field>
          <Field label="So that"><input aria-label="Use case benefit" value={story.benefit} onChange={e => onChange(E.updateStory(doc, caseId, { benefit: e.target.value }))} /></Field>
          <div className="rs-prow">
            <Field label="Priority"><Select label="Use case priority" value={story.priority} options={['', 'Must', 'Should', 'Could', 'Won’t']} onChange={v => onChange(E.updateStory(doc, caseId, { priority: v }))} /></Field>
            <Field label="Traces to"><input aria-label="Use case traces to" value={story.traces} placeholder="SR-01" onChange={e => onChange(E.updateStory(doc, caseId, { traces: e.target.value }))} /></Field>
          </div>
          <h4>Tested by</h4>
          {scenarios.length ? <ul className="rs-plist">{scenarios.map((s, i) => <li key={i}>{s.name || 'Unnamed scenario'}</li>)}</ul> : <Note warn>No scenarios yet. Write them in P4.</Note>}
          <h4>Built by</h4>
          {frs.length ? <ul className="rs-plist">{frs.map(f => <li key={f.n}>{idOf('functional', f)} {f.text}</li>)}</ul> : <Note>No functional requirement (P5) names {caseId} yet.</Note>}
          <Btns>
            <button type="button" className="rs-btn-sm" onClick={() => go?.('P4')}>Open the story in P4</button>
            <button type="button" className="rs-btn-sm rs-danger" onClick={() => { onChange(E.removeUseCase(doc, caseId)); setSel(null) }}><Trash2 size={13} /> Delete use case</button>
          </Btns>
        </Props>
      ) : (
        <Props kind="Use case diagram" title="Nothing selected">
          <Note>Click an actor or a use case to edit it here. Drag them to arrange the diagram.</Note>
          <Note>What you change here is the document: actors are stakeholders (0.2), use cases are stories (P4).</Note>
        </Props>
      )}
    </div>
  )
}

// ── M2: activities ──────────────────────────────────────────────────────────
export function ActivitiesSection({ doc, onChange }) {
  const list = activities(doc)
  const [at, setAt] = useState(0)
  const [step, setStep] = useState(null)
  // Steps are selected, not dragged: their order is their meaning.
  const d = useDrag(() => {}, setStep)
  const a = list[Math.min(at, list.length - 1)]
  const add = kind => {
    const next = kind === 'process'
      ? addRow(doc, 'brd.processes', { name: 'New process', steps: [{ text: 'First step', data: '', attrs: '', touches: [] }] })
      : addRow(doc, 'prd.flows', { name: 'New flow', steps: 'First step', failure: '' })
    onChange(next)
    const all = activities(next)
    setAt(kind === 'process' ? all.filter(x => x.ref.kind === 'process').length - 1 : all.length - 1)
    setStep(null)
  }
  const pills = <Pills items={list.map(x => ({ key: x.id, label: `${x.source} · ${x.name}` }))} current={list.indexOf(a)} onPick={i => { setAt(i); setStep(null) }} onAdd={[{ label: 'Process (B6)', run: () => add('process') }, { label: 'Flow (P7)', run: () => add('flow') }]} />
  if (!a) return <div>{pills}<p className="rs-muted">An activity diagram shows the steps of a process in order. Add a process (how the work will be done) or a flow (how someone uses the product).</p></div>
  const ref = a.ref
  const row = ref.kind === 'process' ? doc.brd.processes[ref.index] : doc.prd.flows[ref.index]
  const path = ref.kind === 'process' ? 'brd.processes' : 'prd.flows'
  const l = layoutActivity({ ...a, steps: a.steps.map(s => s || '(empty step)') })
  const cx = l.start.x
  const touches = ref.kind === 'process' && step != null ? (row.steps[step]?.touches || []).filter(t => t.thing) : []
  return (
    <div>
      {pills}
      <div className="rs-umlwork">
        <div className="rs-umlmain">
          <div className="rs-tools">
            <button type="button" className="rs-btn-sm" onClick={() => { const i = step == null ? a.steps.length : step + 1; onChange(E.addStep(doc, ref, i)); setStep(i) }}><Plus size={13} /> Step {step == null ? 'at the end' : 'after this one'}</button>
          </div>
          <Canvas title={`Activity: ${a.name}`} file={`activity-${a.name}`} box={{ width: l.width, height: l.height }} d={d} onBackground={() => setStep(null)}>
            {arrow => {
              const pts = [{ y: l.start.y + 10 }, ...l.steps.map(s => ({ top: s.y, bottom: s.y + s.h })), { top: l.end.y - 11 }]
              return (
                <>
                  <circle className="rs-u-start" cx={cx} cy={l.start.y} r="10" />
                  {pts.slice(1).map((p, i) => <line key={i} className="rs-u-line" x1={cx} y1={pts[i].bottom ?? pts[i].y} x2={cx} y2={p.top} markerEnd={arrow} />)}
                  {l.steps.map((s, i) => (
                    <g key={i} {...shape(d, i, 0, 0, `Step ${i + 1}: ${s.text}`, { selected: step === i, canDrag: false })}>
                      <rect className="rs-u-step" x={s.x} y={s.y} width={s.w} height={s.h} rx="14" />
                      <text className="rs-u-text" x={cx} y={s.y + s.h / 2 + 4} textAnchor="middle">{s.text}</text>
                    </g>
                  ))}
                  <circle className="rs-u-end-ring" cx={cx} cy={l.end.y} r="11" />
                  <circle className="rs-u-start" cx={cx} cy={l.end.y} r="6.5" />
                  {l.note && (
                    <g>
                      <path className="rs-u-notebox" d={`M${l.note.x} ${l.note.y} h${l.note.w - 10} l10 10 V${l.note.y + l.note.h} H${l.note.x} z`} />
                      {l.note.lines.map((t, i) => <text key={i} className="rs-u-small" x={l.note.x + 10} y={l.note.y + 20 + i * 16}>{t}</text>)}
                    </g>
                  )}
                </>
              )
            }}
          </Canvas>
        </div>
        {step != null && step < a.steps.length ? (
          <Props kind="Step" title={`${step + 1} of ${a.steps.length}`}>
            <Field label="What happens"><input aria-label="Step text" value={E.activitySteps(doc, ref)[step] ?? ''} onChange={e => onChange(E.renameStep(doc, ref, step, e.target.value))} /></Field>
            {touches.length > 0 && <Note>In Schema Studio this step touches {touches.map(t => `${t.thing} (${(t.crud || []).join('')})`).join(', ')}.</Note>}
            <Btns>
              <button type="button" className="rs-btn-sm" aria-label="Move step earlier" disabled={step === 0} onClick={() => { onChange(E.moveStep(doc, ref, step, step - 1)); setStep(step - 1) }}><ArrowUp size={13} /> Earlier</button>
              <button type="button" className="rs-btn-sm" aria-label="Move step later" disabled={step === a.steps.length - 1} onClick={() => { onChange(E.moveStep(doc, ref, step, step + 1)); setStep(step + 1) }}><ArrowDown size={13} /> Later</button>
              <button type="button" className="rs-btn-sm rs-danger" onClick={() => { onChange(E.removeStep(doc, ref, step)); setStep(null) }}><Trash2 size={13} /> Delete step</button>
            </Btns>
          </Props>
        ) : (
          <Props kind={ref.kind === 'process' ? 'Future process (B6)' : 'Flow (P7)'} title={a.name}>
            <Field label="Name"><input aria-label="Activity name" value={row.name} onChange={e => onChange(updateRow(doc, path, ref.index, { name: e.target.value }))} /></Field>
            {ref.kind === 'flow' && <Field label="When it fails, or there is nothing to show"><textarea aria-label="When it fails" rows={3} value={row.failure || ''} onChange={e => onChange(updateRow(doc, path, ref.index, { failure: e.target.value }))} /></Field>}
            <Note>Click a step to edit, move or delete it.</Note>
            <Btns><button type="button" className="rs-btn-sm rs-danger" onClick={() => { onChange(removeRow(doc, path, ref.index)); setAt(0) }}><Trash2 size={13} /> Delete this {ref.kind}</button></Btns>
          </Props>
        )}
      </div>
    </div>
  )
}

// ── M3 and M4: diagrams kept as Mermaid ─────────────────────────────────────
function MermaidPicker({ doc, onChange, kind, at, setAt, onPicked, children }) {
  const rows = doc.models[kind]
  const seqs = kind === 'sequences'
  const STARTER = seqs
    ? { name: 'New sequence', story: '', text: 'sequenceDiagram\n  actor User\n  participant System\n  User->>System: asks for something\n  System-->>User: the answer\n' }
    : { name: 'New state machine', entity: '', text: 'stateDiagram-v2\n  state Draft\n  state Done\n  [*] --> Draft\n  Draft --> Done : finished\n  Done --> [*]\n' }
  const i = Math.min(at, rows.length - 1)
  const r = rows[i]
  const path = `models.${kind}`
  return (
    <div>
      <Pills items={rows.map((x, k) => ({ key: k, label: x.name || (seqs ? `Sequence ${k + 1}` : `State machine ${k + 1}`) }))} current={i}
        onPick={k => { setAt(k); onPicked() }} onAdd={[{ label: seqs ? 'Sequence diagram' : 'State machine', run: () => { onChange(addRow(doc, path, STARTER)); setAt(rows.length); onPicked() } }]} />
      {!r ? <p className="rs-muted">{seqs ? 'A sequence diagram shows one story as messages between the people and parts involved.' : 'A state machine shows the states one thing moves through, and what moves it.'}</p> : (
        <>
          <div className="rs-row rs-mhead">
            <label className="rs-field"><span>Name</span><input aria-label="Diagram name" value={r.name} onChange={e => onChange(updateRow(doc, path, i, { name: e.target.value }))} /></label>
            {seqs
              ? <label className="rs-field" style={{ flexGrow: 0, flexBasis: 150 }}><span>Story it shows</span><input aria-label="Story it shows" value={r.story} placeholder="US-02" onChange={e => onChange(updateRow(doc, path, i, { story: e.target.value }))} /></label>
              : <label className="rs-field" style={{ flexGrow: 0, flexBasis: 200 }}><span>Whose life (a glossary term)</span><input aria-label="Whose life" value={r.entity} placeholder="Copy" onChange={e => onChange(updateRow(doc, path, i, { entity: e.target.value }))} /></label>}
            <button type="button" className="rs-icon rs-danger rs-model-del" aria-label="Delete this diagram" onClick={() => { onChange(removeRow(doc, path, i)); setAt(0); onPicked() }}><Trash2 size={15} /></button>
          </div>
          {children(r, i, text => onChange(updateRow(doc, path, i, { text })))}
          <details className="rs-mtext" open>
            <summary>Mermaid text: the canvas and this are the same diagram</summary>
            <textarea className="rs-code-area" aria-label={`${r.name || 'Diagram'} Mermaid`} spellCheck={false} rows={Math.max(6, String(r.text).split('\n').length + 1)} value={r.text} onChange={e => onChange(updateRow(doc, path, i, { text: e.target.value }))} />
          </details>
        </>
      )}
    </div>
  )
}

const STYLES = [['sync', 'Call (->>)'], ['reply', 'Reply (-->>)'], ['async', 'Message, no wait (-))'], ['asyncReply', 'Reply, no wait (--))'], ['open', 'Line (->)'], ['replyOpen', 'Dashed line (-->)'], ['lost', 'Lost (-x)']]
const FRAMES = ['alt', 'opt', 'loop', 'par', 'critical', 'break']
const FRAME_WORDS = { alt: 'one of several cases', opt: 'may not happen', loop: 'repeats', par: 'at the same time', critical: 'must not be interrupted', break: 'stops the rest' }
const DASHED = new Set(['reply', 'replyOpen', 'lostReply', 'asyncReply'])
const OPEN = new Set(['async', 'asyncReply', 'open', 'replyOpen'])

export function SequencesSection({ doc, onChange }) {
  const [at, setAt] = useState(0)
  const [sel, setSel] = useState(null) // 'p:<id>' | 'e:<index>'
  const d = useDrag(() => {}, setSel)
  return (
    <MermaidPicker doc={doc} onChange={onChange} kind="sequences" at={at} setAt={setAt} onPicked={() => setSel(null)}>
      {(r, _i, write) => {
        const seq = parseSequence(r.text)
        const l = layoutSequence(seq)
        const edit = (fn, ...args) => write(fn(r.text, ...args))
        const pid = sel?.startsWith('p:') ? sel.slice(2) : null
        const ei = sel?.startsWith('e:') ? +sel.slice(2) : null
        const p = seq.participants.find(x => x.id === pid)
        const ev = ei != null ? seq.events[ei] : null
        const ids = seq.participants.map(x => [x.id, x.label])
        return (
          <>
            <Errors errors={seq.errors} />
            <div className="rs-umlwork">
              <div className="rs-umlmain">
                <div className="rs-tools">
                  <button type="button" className="rs-btn-sm" onClick={() => { edit(E.seqAddParticipant, 'New actor', true); setSel(null) }}><Plus size={13} /> Actor</button>
                  <button type="button" className="rs-btn-sm" onClick={() => { edit(E.seqAddParticipant, 'New participant', false); setSel(null) }}><Plus size={13} /> Participant</button>
                  <button type="button" className="rs-btn-sm" disabled={!seq.participants.length} onClick={() => { const k = ei != null ? ei + 1 : seq.events.length; edit(E.seqAddMessage, k, pid ? { from: pid, to: seq.participants.find(x => x.id !== pid)?.id || pid } : {}); setSel(`e:${k}`) }}><Plus size={13} /> Message{ei != null ? ' after this' : ''}</button>
                </div>
                {l.cols.length ? (
                  <Canvas title={r.name || 'Sequence'} file={`sequence-${r.name}`} box={{ width: l.width, height: l.height }} d={d} onBackground={() => setSel(null)}>
                    {(arrow, open) => (
                      <>
                        {l.frames.map(f => {
                          const tab = Math.max(44, f.frame.length * 8 + 14)
                          return (
                            <g key={`f${f.i}`}>
                              <rect className="rs-u-frame" x={f.x} y={f.y} width={f.w} height={f.h} />
                              <g {...shape(d, `e:${f.i}`, 0, 0, `Frame ${f.frame} ${f.text}`, { selected: ei === f.i, canDrag: false })}>
                                <path className="rs-u-frame-tab" d={`M${f.x} ${f.y} h${tab} v12 l-6 6 H${f.x} z`} />
                                <text className="rs-u-frame-word" x={f.x + 6} y={f.y + 13}>{f.frame}</text>
                                {f.text && <text className="rs-u-small" x={f.x + tab + 8} y={f.y + 13}>[{f.text}]</text>}
                              </g>
                              {f.dividers.map(dv => (
                                <g key={dv.i} {...shape(d, `e:${dv.i}`, 0, 0, `Else ${dv.text}`, { selected: ei === dv.i, canDrag: false })}>
                                  <rect className="rs-u-hitbox" x={f.x} y={dv.y - 5} width={f.w} height={22} />
                                  <line className="rs-u-divider" x1={f.x} x2={f.x + f.w} y1={dv.y} y2={dv.y} />
                                  <text className="rs-u-small" x={f.x + 8} y={dv.y + 13}>[{dv.text || 'else'}]</text>
                                </g>
                              ))}
                            </g>
                          )
                        })}
                        {l.cols.map(c => (
                          <g key={c.id}>
                            <line className="rs-u-life" x1={c.x} x2={c.x} y1={l.top + l.headH} y2={l.lifeEnd} />
                            {[l.top, l.lifeEnd].map((y, k) => (
                              <g key={k} {...shape(d, `p:${c.id}`, 0, 0, `${c.actor ? 'Actor' : 'Participant'} ${c.label}${k ? ' (bottom)' : ''}`, { selected: pid === c.id, canDrag: false })}>
                                {c.actor ? (
                                  <><rect className="rs-u-hitbox" x={c.x - 40} y={y} width="80" height="80" /><Actor x={c.x} y={y + 30} name={c.label} /></>
                                ) : (
                                  <>
                                    <rect className="rs-u-part" x={c.x - (c.label.length * 3.4 + 16)} y={y} width={c.label.length * 6.8 + 32} height={l.headH} rx="4" />
                                    <text className="rs-u-text" x={c.x} y={y + l.headH / 2 + 4} textAnchor="middle">{c.label}</text>
                                  </>
                                )}
                              </g>
                            ))}
                          </g>
                        ))}
                        {l.items.map(e => (
                          <g key={e.i} {...shape(d, `e:${e.i}`, 0, 0, e.kind === 'note' ? `Note ${e.text}` : `Message ${e.text}`, { selected: ei === e.i, canDrag: false })}>
                            {e.kind === 'note' ? (
                              <>
                                <rect className="rs-u-notebox" x={e.x} y={e.y} width={e.w} height={e.h} />
                                <text className="rs-u-small" x={e.x + e.w / 2} y={e.y + 17} textAnchor="middle">{e.text}</text>
                              </>
                            ) : (
                              <>
                                <rect className="rs-u-hitbox" x={Math.min(e.x1, e.x2) - 4} y={e.y - 22} width={Math.abs(e.x2 - e.x1) + (e.self ? 60 : 8)} height={e.self ? 46 : 30} />
                                {e.self
                                  ? <path className={`rs-u-msg${DASHED.has(e.style) ? ' is-dashed' : ''}`} d={`M${e.x1} ${e.y} h34 v18 h-34`} markerEnd={OPEN.has(e.style) ? open : arrow} />
                                  : <line className={`rs-u-msg${DASHED.has(e.style) ? ' is-dashed' : ''}`} x1={e.x1} x2={e.x2 + (e.x2 > e.x1 ? -2 : 2)} y1={e.y} y2={e.y} markerEnd={OPEN.has(e.style) ? open : arrow} />}
                                <text className="rs-u-text" x={e.self ? e.x1 + 40 : (e.x1 + e.x2) / 2} y={e.y - 6} textAnchor={e.self ? 'start' : 'middle'}>{e.text}</text>
                              </>
                            )}
                          </g>
                        ))}
                      </>
                    )}
                  </Canvas>
                ) : <p className="rs-muted">Add an actor or a participant.</p>}
              </div>

              {p ? (
                <Props kind={p.actor ? 'Actor' : 'Participant'} title={p.label}>
                  <Field label="Name" hint="Use the name the document uses."><NameInput label="Participant name" value={p.label} onCommit={v => { const next = E.seqRenameParticipant(r.text, p.id, v); write(next); setSel(`p:${parseSequence(next).participants.find(x => x.label === v)?.id || p.id}`) }} /></Field>
                  <label className="rs-pcheck"><input type="checkbox" checked={p.actor} onChange={e => edit(E.seqSetActor, p.id, e.target.checked)} /> A person (drawn as an actor)</label>
                  <NameStatus doc={doc} name={p.label} onChange={onChange} />
                  <Btns>
                    <button type="button" className="rs-btn-sm" aria-label="Move left" onClick={() => edit(E.seqMoveParticipant, p.id, -1)}><ArrowLeft size={13} /></button>
                    <button type="button" className="rs-btn-sm" aria-label="Move right" onClick={() => edit(E.seqMoveParticipant, p.id, 1)}><ArrowRight size={13} /></button>
                    <button type="button" className="rs-btn-sm rs-danger" onClick={() => { edit(E.seqRemoveParticipant, p.id); setSel(null) }}><Trash2 size={13} /> Delete, with its messages</button>
                  </Btns>
                </Props>
              ) : ev?.kind === 'msg' ? (
                <Props kind="Message" title={`Line ${ev.line}`}>
                  <div className="rs-prow">
                    <Field label="From"><Select label="Message from" value={ev.from} options={ids} onChange={v => edit(E.seqUpdateEvent, ei, { from: v })} /></Field>
                    <Field label="To"><Select label="Message to" value={ev.to} options={ids} onChange={v => edit(E.seqUpdateEvent, ei, { to: v })} /></Field>
                  </div>
                  <Field label="What is sent"><LiveInput label="Message text" value={ev.text} onChange={v => edit(E.seqUpdateEvent, ei, { text: v })} /></Field>
                  <Field label="Kind" hint="A call waits for an answer; a reply is the answer."><Select label="Message kind" value={ev.style} options={STYLES} onChange={v => edit(E.seqUpdateEvent, ei, { style: v })} /></Field>
                  <Btns>
                    <button type="button" className="rs-btn-sm" aria-label="Move message earlier" disabled={ei === 0} onClick={() => { edit(E.seqMoveEvent, ei, -1); setSel(`e:${ei - 1}`) }}><ArrowUp size={13} /> Earlier</button>
                    <button type="button" className="rs-btn-sm" aria-label="Move message later" disabled={ei === seq.events.length - 1} onClick={() => { edit(E.seqMoveEvent, ei, 1); setSel(`e:${ei + 1}`) }}><ArrowDown size={13} /> Later</button>
                  </Btns>
                  <Note>Moving past a frame’s edge moves it into or out of the frame.</Note>
                  <Field label="Put it in a frame"><Select label="Wrap in frame" value="" options={[['', 'Choose a frame…'], ...FRAMES.map(f => [f, `${f}: ${FRAME_WORDS[f]}`])]} onChange={v => { if (v) { edit(E.seqWrapInFrame, ei, v, 'condition'); setSel(`e:${ei}`) } }} /></Field>
                  <Btns><button type="button" className="rs-btn-sm rs-danger" onClick={() => { edit(E.seqRemoveEvent, ei); setSel(null) }}><Trash2 size={13} /> Delete message</button></Btns>
                </Props>
              ) : ev?.kind === 'open' ? (
                <Props kind="Frame" title={ev.frame}>
                  <Field label="Kind"><Select label="Frame kind" value={ev.frame} options={FRAMES.map(f => [f, `${f}: ${FRAME_WORDS[f]}`])} onChange={v => edit(E.seqUpdateEvent, ei, { frame: v })} /></Field>
                  <Field label="Condition" hint="When this part happens, in a few words."><LiveInput label="Frame condition" value={ev.text} onChange={v => edit(E.seqUpdateEvent, ei, { text: v })} /></Field>
                  <Btns>
                    {ev.frame === 'alt' && <button type="button" className="rs-btn-sm" onClick={() => edit(E.seqAddElse, ei)}><Plus size={13} /> Another case (else)</button>}
                    <button type="button" className="rs-btn-sm rs-danger" onClick={() => { edit(E.seqRemoveEvent, ei); setSel(null) }}><Trash2 size={13} /> Remove frame, keep messages</button>
                  </Btns>
                </Props>
              ) : ev?.kind === 'else' || ev?.kind === 'note' ? (
                <Props kind={ev.kind === 'else' ? 'Another case' : 'Note'} title={`Line ${ev.line}`}>
                  <Field label={ev.kind === 'else' ? 'Condition' : 'Text'}><LiveInput label="Text" value={ev.text} onChange={v => edit(E.seqUpdateEvent, ei, { text: v })} /></Field>
                  <Btns><button type="button" className="rs-btn-sm rs-danger" onClick={() => { edit(E.seqRemoveEvent, ei); setSel(null) }}><Trash2 size={13} /> Delete</button></Btns>
                </Props>
              ) : (
                <Props kind="Sequence diagram" title="Nothing selected">
                  <Note>Click a participant, a message or a frame to edit it here.</Note>
                  <Note>Draw one story ({r.story || 'name it above'}): the normal case, then its limits and errors as an alt frame.</Note>
                </Props>
              )}
            </div>
          </>
        )
      }}
    </MermaidPicker>
  )
}

export function StatesSection({ doc, onChange }) {
  const [at, setAt] = useState(0)
  const [sel, setSel] = useState(null) // 's:<id>' | 't:<index>'
  const i = Math.min(at, doc.models.states.length - 1)
  const d = useDrag((key, p) => {
    if (!key.startsWith('s:') || i < 0) return
    onChange(updateRow(doc, 'models.states', i, { layout: { ...doc.models.states[i].layout, [key.slice(2)]: { x: Math.round(p.x), y: Math.round(p.y) } } }))
  }, setSel)
  return (
    <MermaidPicker doc={doc} onChange={onChange} kind="states" at={at} setAt={setAt} onPicked={() => setSel(null)}>
      {(r, _i, write) => {
        const sm = parseStates(r.text)
        const l = layoutStates(sm, r.layout || {})
        const edit = (fn, ...args) => write(fn(r.text, ...args))
        const sid = sel?.startsWith('s:') ? sel.slice(2) : null
        const ti = sel?.startsWith('t:') ? +sel.slice(2) : null
        const st = sm.states.find(x => x.id === sid)
        const tr = ti != null ? sm.transitions[ti] : null
        const opts = sm.states.map(x => [x.id, x.label])
        const node = id => l.nodes.find(n => n.id === id)
        const placed = n => (n.kind === 'state' ? d.at(`s:${n.id}`, n.cx, n.cy) : { x: n.cx, y: n.cy })
        // While a state is dragged, its arrows are drawn straight to it.
        const dragging = d.drag?.moved ? d.drag.key.slice(2) : null
        const leaving = st ? sm.transitions.map((t, k) => [t, k]).filter(([t]) => t.from === st.id && t.to !== '[*]') : []
        return (
          <>
            <Errors errors={sm.errors} />
            <div className="rs-umlwork">
              <div className="rs-umlmain">
                <div className="rs-tools">
                  <button type="button" className="rs-btn-sm" onClick={() => { const next = E.smAddState(r.text); write(next); setSel(`s:${parseStates(next).states.at(-1).id}`) }}><Plus size={13} /> State</button>
                  {st && <button type="button" className="rs-btn-sm" disabled={sm.states.length < 2} onClick={() => { edit(E.smAddTransition, st.id, sm.states.find(x => x.id !== st.id)?.id, 'event'); setSel(`t:${sm.transitions.length}`) }}><Plus size={13} /> Transition from {st.label}</button>}
                  <button type="button" className="rs-btn-sm" title="Put every state back where the studio would place it" onClick={() => onChange(updateRow(doc, 'models.states', i, { layout: {} }))}><LayoutGrid size={13} /> Tidy</button>
                </div>
                {l.nodes.length ? (
                  <Canvas title={r.name || 'State machine'} file={`states-${r.name}`} box={{ width: Math.max(l.width, ...l.nodes.map(n => placed(n).x + 120)), height: Math.max(l.height, ...l.nodes.map(n => placed(n).y + 80)) }} d={d} onBackground={() => setSel(null)}>
                    {arrow => (
                      <>
                        {l.lines.map(e => {
                          const a = node(e.from)
                          const b = node(e.to)
                          const pa = placed(a)
                          const pb = placed(b)
                          const moving = dragging && (e.from === dragging || e.to === dragging)
                          const top = pa.y - a.h / 2
                          const path = e.self ? `M${pa.x - 10} ${top} C ${pa.x - 30} ${top - 34}, ${pa.x + 30} ${top - 34}, ${pa.x + 10} ${top}` : moving ? `M${pa.x} ${pa.y} L${pb.x} ${pb.y}` : e.path
                          return (
                            <g key={e.i} {...shape(d, `t:${e.i}`, 0, 0, `Transition ${e.label || 'with no event'}`, { selected: ti === e.i, canDrag: false })}>
                              <path className="rs-u-hitline" d={path} />
                              <path className="rs-u-msg" d={path} markerEnd={arrow} />
                              {e.label && !moving && <text className="rs-u-small rs-u-label" x={e.self ? pa.x : e.labelX} y={e.self ? top - 30 : e.labelY} textAnchor="middle">{e.label}</text>}
                            </g>
                          )
                        })}
                        {l.nodes.map(n => {
                          const p = placed(n)
                          if (n.kind === 'start') return <circle key={n.id} className="rs-u-start" cx={p.x} cy={p.y} r="9" />
                          if (n.kind === 'end') return <g key={n.id}><circle className="rs-u-end-ring" cx={p.x} cy={p.y} r="11" /><circle className="rs-u-start" cx={p.x} cy={p.y} r="6.5" /></g>
                          return (
                            <g key={n.id} {...shape(d, `s:${n.id}`, n.cx, n.cy, `State ${n.label}`, { selected: sid === n.id })}>
                              <rect className="rs-u-step" x={p.x - n.w / 2} y={p.y - n.h / 2} width={n.w} height={n.h} rx="12" />
                              <text className="rs-u-text" x={p.x} y={p.y + 4} textAnchor="middle">{n.label}</text>
                            </g>
                          )
                        })}
                      </>
                    )}
                  </Canvas>
                ) : <p className="rs-muted">Add a state.</p>}
              </div>
              {st ? (
                <Props kind="State" title={st.label}>
                  <Field label="Name"><LiveInput label="State name" value={st.label} onChange={v => edit(E.smRenameState, st.id, v)} /></Field>
                  <Note>In the text it is <code>{st.id}</code>.</Note>
                  <label className="rs-pcheck"><input type="checkbox" checked={sm.transitions.some(t => t.from === '[*]' && t.to === st.id)} onChange={e => edit(E.smSetStart, st.id, e.target.checked)} /> Where it starts</label>
                  <label className="rs-pcheck"><input type="checkbox" checked={sm.transitions.some(t => t.from === st.id && t.to === '[*]')} onChange={e => edit(E.smSetEnd, st.id, e.target.checked)} /> Can end here</label>
                  <h4>Leaves by</h4>
                  {leaving.length
                    ? <ul className="rs-plist">{leaving.map(([t, k]) => <li key={k}><button type="button" onClick={() => setSel(`t:${k}`)}>{t.label || '(no event)'} → {sm.states.find(x => x.id === t.to)?.label}</button></li>)}</ul>
                    : <Note warn>No way out yet. If it is final, tick “Can end here”.</Note>}
                  <Btns><button type="button" className="rs-btn-sm rs-danger" onClick={() => { edit(E.smRemoveState, st.id); setSel(null) }}><Trash2 size={13} /> Delete state</button></Btns>
                </Props>
              ) : tr ? (
                <Props kind="Transition" title={tr.label || 'No event yet'}>
                  <div className="rs-prow">
                    <Field label="From">{tr.from === '[*]' ? <span className="rs-fixed">Start</span> : <Select label="Transition from" value={tr.from} options={opts} onChange={v => edit(E.smUpdateTransition, ti, { from: v })} />}</Field>
                    <Field label="To">{tr.to === '[*]' ? <span className="rs-fixed">End</span> : <Select label="Transition to" value={tr.to} options={opts} onChange={v => edit(E.smUpdateTransition, ti, { to: v })} />}</Field>
                  </div>
                  <Field label="Event" hint="What happens to move it: “driver leaves”."><LiveInput label="Transition event" value={tr.label} onChange={v => edit(E.smUpdateTransition, ti, { label: v })} /></Field>
                  <Btns><button type="button" className="rs-btn-sm rs-danger" onClick={() => { edit(E.smRemoveTransition, ti); setSel(null) }}><Trash2 size={13} /> Delete transition</button></Btns>
                </Props>
              ) : (
                <Props kind="State machine" title="Nothing selected">
                  <Note>Click a state or an arrow to edit it here. Drag states to arrange them.</Note>
                  <Note>Every move not drawn here is one the system must refuse: each is a rule (B6), or a CHECK in the database.</Note>
                </Props>
              )}
            </div>
          </>
        )
      }}
    </MermaidPicker>
  )
}
