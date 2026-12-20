// The Projects menu: which project is open, the others to switch to, and rename / new / delete.
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, FolderKanban, Plus, Trash2 } from 'lucide-react'

const when = iso => {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString()
}

export default function ProjectMenu({ projects, currentId, name, onSwitch, onRename, onNew, onDelete, onOpen, getVersions, onRestore }) {
  const [open, setOpen] = useState(false)
  const [versions, setVersions] = useState([])
  const [draft, setDraft] = useState(name)
  const ref = useRef(null)
  useEffect(() => setDraft(name), [name])
  useEffect(() => {
    if (!open) return
    const close = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  const commitName = () => { const n = draft.trim(); if (n && n !== name) onRename(n); else setDraft(name) }

  return (
    <div className="pm" ref={ref}>
      <button type="button" className="ss-btn pm-button" aria-haspopup="menu" aria-expanded={open} title="Switch, rename or start projects"
        onClick={() => { if (!open) { onOpen?.(); setVersions(getVersions?.() || []) } setOpen(o => !o) }}>
        <FolderKanban size={14} /> <span className="pm-name">{name}</span> <ChevronDown size={13} />
      </button>
      {open && (
        <div className="pm-panel" role="menu" aria-label="Projects">
          <label className="pm-rename"><span>This project’s name</span>
            <input className="ss-in" value={draft} onChange={e => setDraft(e.target.value)} onBlur={commitName}
              onKeyDown={e => { if (e.key === 'Enter') { commitName(); e.currentTarget.blur() } if (e.key === 'Escape') setDraft(name) }} />
          </label>
          <div className="pm-head">Projects ({projects.length})</div>
          <ul>
            {projects.map(p => (
              <li key={p.id} className={p.id === currentId ? 'is-on' : ''}>
                <button type="button" role="menuitem" onClick={() => { setOpen(false); if (p.id !== currentId) onSwitch(p.id) }}>
                  <span className="pm-pname">{p.name}</span> <span className="pm-when">{p.id === currentId ? 'open' : when(p.updatedAt)}</span>
                </button>
                <button type="button" className="ss-icon" aria-label={`Delete ${p.name}`} title="Delete this project" onClick={() => onDelete(p.id)}><Trash2 size={13} /></button>
              </li>
            ))}
          </ul>
          <button type="button" className="ss-btn-sm" onClick={() => { setOpen(false); onNew() }}><Plus size={13} /> New project</button>
          {versions.length > 0 && onRestore && (
            <details className="pm-versions">
              <summary>Earlier versions of this project ({versions.length})</summary>
              <p className="ss-hint">Kept automatically. Opening one makes a copy as a new project; this one isn’t changed.</p>
              <ul>
                {versions.map(v => (
                  <li key={v.at}>
                    <button type="button" role="menuitem" onClick={() => { setOpen(false); onRestore(v) }}>
                      <span className="pm-pname">{new Date(v.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                      <span className="pm-when">{v.design.tables?.length || 0} tables{v.design.docData ? ', document' : ''}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p className="ss-hint">Projects are kept in this browser. Use Save to keep a copy as a file, or to move a project to another computer.</p>
        </div>
      )}
    </div>
  )
}
