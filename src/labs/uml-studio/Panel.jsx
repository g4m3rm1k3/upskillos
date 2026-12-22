// The properties panel: everything about the selected element, the selected relationship, or
// (with nothing selected) the diagram. Edits go straight into the document.
import { useState } from 'react'
import { ArrowDown, ArrowLeftRight, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react'
import * as M from './model.js'
import { diagramMermaid, linksOf } from './design.js'

const MULTS = ['1', '0..1', '*', '1..*', '0..*']

const Field = ({ label, children, hint }) => <label className="us-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
const Select = ({ value, options, onChange, label }) => (
  <select aria-label={label} value={value ?? ''} onChange={e => onChange(e.target.value)}>
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
)
// Text that renames: typed freely, applied on Enter or on leaving the box.
function NameInput({ value, onCommit, label }) {
  const [draft, setDraft] = useState(null)
  const commit = () => { if (draft != null && draft.trim() && draft !== value) onCommit(draft.trim()); setDraft(null) }
  return <input aria-label={label} value={draft ?? value} onChange={e => setDraft(e.target.value)} onBlur={commit}
    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } if (e.key === 'Escape') setDraft(null) }} />
}
const Checks = ({ checks }) => (checks.length ? (
  <ul className="us-checks">{checks.map((c, i) => <li key={i} className={`is-${c.level}`}><b>{c.level === 'warn' ? 'Fix' : 'Tip'}</b><span>{c.message}</span></li>)}</ul>
) : null)

// Which requirements an element serves: chips for each, and a list to add from.
function Serves({ value, onChange, items }) {
  const links = linksOf(value)
  const known = Object.fromEntries(items.map(it => [it.id, it]))
  const free = items.filter(it => !links.includes(it.id))
  return (
    <div className="us-serves">
      <span className="us-flabel">Serves</span>
      {links.length > 0 && (
        <ul>
          {links.map(id => (
            <li key={id} className={known[id] || !items.length ? '' : 'is-bad'} title={known[id]?.text || (items.length ? 'Not in the linked requirements' : '')}>
              <b>{id}</b><span>{known[id]?.text || (items.length ? 'not in the requirements' : '')}</span>
              <button type="button" aria-label={`Remove ${id}`} onClick={() => onChange(links.filter(x => x !== id).join(', '))}>×</button>
            </li>
          ))}
        </ul>
      )}
      {items.length
        ? (
          <select aria-label="Add a requirement it serves" value="" onChange={e => e.target.value && onChange([...links, e.target.value].join(', '))}>
            <option value="">+ Add a story or requirement…</option>
            {free.map(it => <option key={it.id} value={it.id}>{it.id} {it.priority ? `(${it.priority}) ` : ''}{it.text.slice(0, 70)}</option>)}
          </select>
        )
        : <input aria-label="Serves" placeholder="US-01, FR-02" value={value || ''} onChange={e => onChange(e.target.value)} />}
      {!items.length && <small>Link a Requirements Studio project to pick from its stories and requirements.</small>}
    </div>
  )
}

function Members({ n, list, doc, gid, onChange }) {
  const enumish = n.stereo === 'enumeration'
  const title = list === 'ops' ? 'Operations' : enumish ? 'Values' : 'Attributes'
  const rows = n[list]
  const set = (i, patch) => onChange(M.updateMember(doc, gid, n.id, list, i, patch))
  return (
    <section className="us-members" aria-label={title}>
      <div className="us-members-head"><span>{title}</span>
        <button type="button" className="us-mini" onClick={() => onChange(M.addMember(doc, gid, n.id, list))}><Plus size={12} /> {list === 'ops' ? 'Operation' : enumish ? 'Value' : 'Attribute'}</button>
      </div>
      {rows.map((m, i) => (
        <div key={i} className={`us-member-row${list === 'ops' ? ' is-op' : enumish ? ' is-enum' : ''}`}>
          {!enumish && <Select label={`${title} ${i + 1} visibility`} value={m.vis} options={M.VIS.map(([v]) => [v, v])} onChange={vis => set(i, { vis })} />}
          <input aria-label={`${title} ${i + 1} name`} placeholder="name" value={m.name} onChange={e => set(i, { name: e.target.value })} />
          {list === 'attrs' && !enumish && <input aria-label={`${title} ${i + 1} type`} placeholder="Type" value={m.type} onChange={e => set(i, { type: e.target.value })} />}
          {list === 'ops' && <>
            <input aria-label={`${title} ${i + 1} parameters`} placeholder="params" value={m.params} onChange={e => set(i, { params: e.target.value })} />
            <input aria-label={`${title} ${i + 1} returns`} placeholder="returns" value={m.ret} onChange={e => set(i, { ret: e.target.value })} />
          </>}
          <span className="us-row-tools">
            <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => onChange(M.moveMember(doc, gid, n.id, list, i, i - 1))}><ArrowUp size={12} /></button>
            <button type="button" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => onChange(M.moveMember(doc, gid, n.id, list, i, i + 1))}><ArrowDown size={12} /></button>
            <button type="button" aria-label={`Remove ${m.name || 'this row'}`} onClick={() => onChange(M.removeMember(doc, gid, n.id, list, i))}><Trash2 size={12} /></button>
          </span>
        </div>
      ))}
      {!rows.length && <p className="us-hint">{list === 'ops' ? 'What does it do? A verb: renew, close, isOverdue.' : enumish ? 'The fixed list of values it can take.' : 'What does it know? A name and a type: due: Date.'}</p>}
    </section>
  )
}

export default function Panel({ doc, g, selected, onSelect, onChange, items, checks }) {
  const gid = g.id
  const node = selected?.type === 'node' && g.nodes.find(n => n.id === selected.id)
  const edge = selected?.type === 'edge' && g.edges.find(e => e.id === selected.id)
  const name = id => g.nodes.find(n => n.id === id)?.name || '?'

  if (node) {
    const isClass = g.kind === 'class'
    const set = patch => onChange(M.updateNode(doc, gid, node.id, patch))
    const rels = g.edges.filter(e => e.from === node.id || e.to === node.id)
    return (
      <aside className="us-panel" aria-label="Properties">
        <div className="us-panel-head"><span>{isClass ? (M.CLASS_STEREOS.find(s => s[0] === node.stereo)?.[1] || 'Class') : M.COMPONENT_STEREOS.find(s => s[0] === node.stereo)?.[1]}</span><b>{node.name}</b></div>
        <Field label="Name"><NameInput label="Name" value={node.name} onCommit={v => set({ name: v })} /></Field>
        <Field label="Kind"><Select label="Kind" value={node.stereo} options={isClass ? M.CLASS_STEREOS : M.COMPONENT_STEREOS} onChange={stereo => set({ stereo })} /></Field>
        {isClass
          ? <>
            <Members n={node} list="attrs" doc={doc} gid={gid} onChange={onChange} />
            {node.stereo !== 'enumeration' && <Members n={node} list="ops" doc={doc} gid={gid} onChange={onChange} />}
          </>
          : <>
            <Field label="Responsible for" hint="One sentence. If it takes an “and”, it may be two components."><textarea aria-label="Responsible for" rows={3} value={node.does} onChange={e => set({ does: e.target.value })} /></Field>
            <Field label="Technology"><input aria-label="Technology" placeholder="e.g. Web server, SQLite" value={node.tech} onChange={e => set({ tech: e.target.value })} /></Field>
          </>}
        <Serves value={node.serves} items={items} onChange={serves => set({ serves })} />
        <Field label="Notes"><textarea aria-label="Notes" rows={2} placeholder="Rules it enforces, decisions made" value={node.note} onChange={e => set({ note: e.target.value })} /></Field>
        {rels.length > 0 && (
          <div className="us-rels">
            <span className="us-flabel">Relationships</span>
            {rels.map(e => <button key={e.id} type="button" onClick={() => onSelect({ type: 'edge', id: e.id })}>{M.readEdge(g, e)}</button>)}
          </div>
        )}
        <Checks checks={checks.filter(c => c.node === node.id)} />
        <div className="us-panel-foot">
          <button type="button" className="us-btn is-danger" onClick={() => { onChange(M.removeNode(doc, gid, node.id)); onSelect(null) }}><Trash2 size={13} /> Delete {node.name}</button>
        </div>
      </aside>
    )
  }

  if (edge) {
    const kinds = M.edgeKinds(g.kind)
    const set = patch => onChange(M.updateEdge(doc, gid, edge.id, patch))
    const mults = g.kind === 'class' && !['inheritance', 'realization', 'dependency'].includes(edge.kind)
    return (
      <aside className="us-panel" aria-label="Properties">
        <div className="us-panel-head"><span>Relationship</span><b>{name(edge.from)} → {name(edge.to)}</b></div>
        <p className="us-read" aria-label="Read aloud">{M.readEdge(g, edge)}</p>
        <Field label="Kind" hint={kinds[edge.kind]?.help}>
          <Select label="Relationship kind" value={edge.kind} options={Object.entries(kinds).map(([k, v]) => [k, v.label])} onChange={kind => set({ kind })} />
        </Field>
        <Field label={g.kind === 'class' ? 'Verb' : 'What passes along it'}><input aria-label="Label" placeholder={g.kind === 'class' ? 'holds, lends, places' : 'HTTPS: orders'} value={edge.label} onChange={e => set({ label: e.target.value })} /></Field>
        {mults && (
          <div className="us-mults">
            <Field label={`How many ${name(edge.from)}`}><input aria-label={`Multiplicity at ${name(edge.from)}`} list="us-mults" value={edge.fromMult} onChange={e => set({ fromMult: e.target.value })} /></Field>
            <Field label={`How many ${name(edge.to)}`}><input aria-label={`Multiplicity at ${name(edge.to)}`} list="us-mults" value={edge.toMult} onChange={e => set({ toMult: e.target.value })} /></Field>
            <datalist id="us-mults">{MULTS.map(m => <option key={m} value={m} />)}</datalist>
          </div>
        )}
        <Checks checks={checks.filter(c => c.edge === edge.id)} />
        <div className="us-panel-foot">
          <button type="button" className="us-btn" onClick={() => onChange(M.reverseEdge(doc, gid, edge.id))}><ArrowLeftRight size={13} /> Reverse</button>
          <button type="button" className="us-btn is-danger" onClick={() => { onChange(M.removeEdge(doc, gid, edge.id)); onSelect(null) }}><Trash2 size={13} /> Delete</button>
        </div>
      </aside>
    )
  }

  const mermaid = diagramMermaid(g)
  return (
    <aside className="us-panel" aria-label="Properties">
      <div className="us-panel-head"><span>{g.kind === 'class' ? 'Class diagram' : 'Component diagram'}</span><b>{g.name}</b></div>
      <Field label="Diagram name"><NameInput label="Diagram name" value={g.name} onCommit={v => onChange(M.renameDiagram(doc, gid, v))} /></Field>
      <p className="us-hint">
        {g.kind === 'class'
          ? 'Add a class with the toolbar. Select one to edit it here; drag its ● handle onto another class to connect them.'
          : 'Add components with the toolbar. Select one to edit it here; drag its ● handle onto another to show that it uses it or sends it data.'}
      </p>
      <div className="us-stats"><span><b>{g.nodes.length}</b> {g.kind === 'class' ? 'classes' : 'components'}</span><span><b>{g.edges.length}</b> relationships</span></div>
      <Checks checks={checks.filter(c => c.gid === gid && !c.node && !c.edge)} />
      <div className="us-mermaid">
        <div className="us-members-head"><span>Mermaid</span>
          <button type="button" className="us-mini" onClick={() => navigator.clipboard?.writeText(mermaid)}><Copy size={12} /> Copy</button>
        </div>
        <pre aria-label="Mermaid text">{mermaid}</pre>
      </div>
      {doc.diagrams.length > 1 && (
        <div className="us-panel-foot">
          <button type="button" className="us-btn is-danger" onClick={() => onChange(M.removeDiagram(doc, gid))}><Trash2 size={13} /> Delete this diagram</button>
        </div>
      )}
    </aside>
  )
}
