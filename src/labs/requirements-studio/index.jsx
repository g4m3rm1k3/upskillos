// Requirements Studio: write a BRD and a PRD one section at a time, with the guide's help for
// each section beside its form and a reviewer's checks under it. The studio writes the BRD, the
// PRD and a build brief (for a developer or a coding agent) as Markdown or Word, traces every
// objective down to its tests, and shares stakeholders, requirements, rules and processes with
// Schema Studio (interop.js). Data: model.js. Checks: checks.js. Documents: markdown.js.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { BookOpen, ChevronLeft, ChevronRight, Copy, Database, Download, FileJson, FileText, FolderOpen, PanelRightClose, PanelRightOpen, Plus, Redo2, Sparkles, Trash2, Undo2 } from 'lucide-react'
import Form, { CheckList } from './Form.jsx'
import { GUIDE, PARTS, SECTIONS, sectionById } from './sections.js'
import { blank, docOf, docTitle, emptyDoc, getPath, storyText } from './model.js'
import { checkDoc } from './checks.js'
import { agentBrief, brdMarkdown, prdMarkdown } from './markdown.js'
import { exampleDoc } from './example.js'
import { fromSchema, isSchemaFile, loadSchemaProject, refreshFromSchema, schemaProjects, toSchemaFile } from './interop.js'
import { createProject, deleteProject, listProjects, loadProject, openLastProject, renameProject, saveProject, setCurrentProject } from './projects.js'
import { markdownToDocx } from '../schema-studio/exportDocx.js'
import { downloadBlob } from '../schema-studio/exportPng.js'
import { useEntryLink } from '../../utils/entryLinks.js'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import './studio.css'

const safeName = s => String(s || 'requirements').trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'requirements'
const downloadText = (text, name, type = 'text/markdown') => downloadBlob(new Blob([text], { type }), name)

// Undo history: edits within a short burst (typing a word) are one step.
function useHistory(initial) {
  const [s, setS] = useState({ past: [], present: initial, future: [] })
  const last = useRef(0)
  const commit = useCallback(next => {
    const now = Date.now()
    const burst = now - last.current < 700
    last.current = now
    setS(h => (next === h.present ? h : { past: burst && h.past.length ? h.past : [...h.past.slice(-99), h.present], present: next, future: [] }))
  }, [])
  const undo = useCallback(() => setS(h => (h.past.length ? { past: h.past.slice(0, -1), present: h.past.at(-1), future: [h.present, ...h.future] } : h)), [])
  const redo = useCallback(() => setS(h => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h)), [])
  const reset = useCallback(next => setS({ past: [], present: next, future: [] }), [])
  return { doc: s.present, commit, undo, redo, reset, canUndo: s.past.length > 0, canRedo: s.future.length > 0 }
}

// Has the writer put anything in this section yet?
function sectionFilled(section, doc) {
  const paths = []
  const walk = fs => fs.forEach(f => (f.kind === 'row' ? walk(f.fields) : f.path && paths.push(f)))
  walk(section.fields)
  if (section.fields.some(f => f.kind === 'stories')) return doc.prd.stories.some(s => !blank(storyText(s)))
  const model = section.fields.find(f => f.kind === 'sequences' || f.kind === 'states')
  if (model) return doc.models[model.kind].some(m => !blank(m.text))
  return paths.some(f => {
    const v = getPath(doc, f.path)
    if (!Array.isArray(v)) return !blank(v)
    const keys = (f.cols || []).filter(c => !c.readOnly).map(c => c.key)
    return v.some(r => keys.some(k => !blank(r[k])))
  })
}

// Drawn for you (M1, M2) or written by the studio (Q1, Q2): not counted as sections to start.
const counted = s => !['M1', 'M2', 'Q1', 'Q2'].includes(s.id)

const DOCS = [
  { id: 'brd', label: 'BRD', make: brdMarkdown, file: 'BRD' },
  { id: 'prd', label: 'PRD', make: prdMarkdown, file: 'PRD' },
  { id: 'brief', label: 'Build brief', make: agentBrief, file: 'build-brief', hint: 'What a developer or a coding agent builds from.' },
]

function DocumentView({ doc, setStatus }) {
  const [which, setWhich] = useState('brd')
  const d = DOCS.find(x => x.id === which)
  const md = useMemo(() => d.make(doc), [d, doc])
  const base = `${safeName(docTitle(doc))}-${d.file}`
  const word = async () => {
    try { downloadBlob(await markdownToDocx(md, {}, { title: `${docTitle(doc)}: ${d.label}` }), `${base}.docx`) } catch (e) { setStatus(`Word export failed: ${e.message}`) }
  }
  return (
    <div className="rs-docview">
      <div className="rs-doctabs" role="tablist" aria-label="Document">
        {DOCS.map(x => <button key={x.id} type="button" role="tab" aria-selected={x.id === which} onClick={() => setWhich(x.id)}>{x.label}</button>)}
        <span className="rs-spacer" />
        <button type="button" className="rs-btn" onClick={() => navigator.clipboard?.writeText(md).then(() => setStatus('Copied the Markdown.'))}><Copy size={14} /> Copy</button>
        <button type="button" className="rs-btn" onClick={() => downloadText(md, `${base}.md`)}><Download size={14} /> Markdown</button>
        <button type="button" className="rs-btn" onClick={word}><FileText size={14} /> Word</button>
      </div>
      {d.hint && <p className="rs-muted rs-dochint">{d.hint}</p>}
      <article className="rs-paper rs-md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{md}</ReactMarkdown></article>
    </div>
  )
}

function Md({ children }) {
  return <div className="rs-md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({ href, children: c }) => <a href={href} target="_blank" rel="noreferrer">{c}</a> }}>{children}</ReactMarkdown></div>
}

export default function RequirementsStudio() {
  const [first] = useState(() => openLastProject(emptyDoc))
  const [projectId, setProjectId] = useState(first.id)
  const [projects, setProjects] = useState(() => listProjects())
  const { doc, commit, undo, redo, reset, canUndo, canRedo } = useHistory(docOf(first.doc))
  const [sec, setSec] = useState('0.1')
  const [view, setView] = useState('write')
  // The guide beside the forms; on the UML canvases it starts closed, so the canvas has room.
  // Each remembers its own choice.
  const [helpForms, setHelpForms] = useState(true)
  const [helpUml, setHelpUml] = useState(false)
  const [status, setStatus] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const openRef = useRef(null)
  const mainRef = useRef(null)

  const checks = useMemo(() => checkDoc(doc), [doc])
  const bySec = useMemo(() => {
    const out = {}
    for (const c of checks) (out[c.sec] ||= []).push(c)
    return out
  }, [checks])

  // Saved a moment after each change; the project takes the document's title.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        saveProject(projectId, doc)
        const title = String(doc.header.title || '').trim()
        if (title && listProjects().find(p => p.id === projectId)?.name !== title) renameProject(projectId, title)
        setProjects(listProjects())
      } catch { setStatus('Browser storage is full: this project isn’t being saved. Use Save to keep it as a file.') }
    }, 300)
    return () => clearTimeout(id)
  }, [doc, projectId])

  useEffect(() => {
    const onKey = e => {
      if (!(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
      if (e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  useEffect(() => { if (!status) return undefined; const t = setTimeout(() => setStatus(''), 6000); return () => clearTimeout(t) }, [status])

  const go = useCallback(id => { setSec(id); setView('write'); mainRef.current?.scrollTo?.({ top: 0 }) }, [])
  // A link into the studio (?sec=B5, ?view=doc) opens that section or the documents.
  useEntryLink('requirements-studio', search => {
    const q = new URLSearchParams(search)
    if (q.get('schema')) openLinked(q.get('schema'))
    if (sectionById(q.get('sec'))) go(q.get('sec'))
    if (q.get('view') === 'doc') setView('doc')
  })
  const openLab = useOpenLab()
  const switchTo = id => { setProjectId(id); setCurrentProject(id); reset(docOf(loadProject(id))); setProjects(listProjects()) }
  const newProject = (name, next) => {
    const id = createProject(name, next)
    setProjectId(id)
    reset(docOf(next))
    setProjects(listProjects())
    setSec('0.1')
  }
  const fromSchemaData = (data, name, schemaId = '') => {
    const next = { ...fromSchema(data), schemaProjectId: schemaId, schemaSyncedAt: schemaId ? new Date().toISOString() : '' }
    newProject(docTitle(next) === 'Untitled project' ? name : docTitle(next), next)
    setStatus('Opened from Schema Studio: its requirements are SR-xx here, its business rules RULE-xx.')
  }
  // Opened from a Schema Studio project (its Requirements button): the project linked to it,
  // or a new one made from it.
  const openLinked = schemaId => {
    const linked = listProjects().find(p => loadProject(p.id)?.schemaProjectId === schemaId)
    if (linked) { if (linked.id !== projectId) switchTo(linked.id); return }
    const data = loadSchemaProject(schemaId)
    const meta = schemaProjects().find(p => p.id === schemaId)
    if (data) fromSchemaData(data, meta?.name || 'From Schema Studio', schemaId)
  }
  const linkedMeta = doc.schemaProjectId ? schemaProjects().find(p => p.id === doc.schemaProjectId) : null
  const stale = !!linkedMeta && (linkedMeta.updatedAt || '') > (doc.schemaSyncedAt || '')
  const updateFromSchema = () => {
    const data = loadSchemaProject(doc.schemaProjectId)
    if (!data) { setStatus('That Schema Studio project is no longer in this browser.'); return }
    commit({ ...refreshFromSchema(doc, data), schemaSyncedAt: new Date().toISOString() })
    setStatus(`Updated from “${linkedMeta?.name || 'Schema Studio'}”: stakeholders, requirements, rules, processes and glossary.`)
  }
  const openFile = async file => {
    try {
      const data = JSON.parse(await file.text())
      if (isSchemaFile(data)) fromSchemaData(data, file.name.replace(/\.(schema\.)?json$/, ''))
      else if (data?.kind === 'requirements-studio') newProject(docTitle(data), docOf(data))
      else setStatus('That file is neither a Requirements Studio nor a Schema Studio file.')
    } catch { setStatus('That file isn’t valid JSON.') }
  }
  const removeProject = () => {
    if (!window.confirm(`Delete “${docTitle(doc)}” from this browser? Save it as a file first if you may want it.`)) return
    deleteProject(projectId)
    const rest = listProjects()
    if (rest.length) switchTo(rest[0].id)
    else newProject('My project', emptyDoc())
  }

  const section = sectionById(sec)
  const uml = section.part === 'M'
  const help = uml ? helpUml : helpForms
  const setHelp = uml ? setHelpUml : setHelpForms
  const index = SECTIONS.findIndex(s => s.id === sec)
  const filled = SECTIONS.filter(s => counted(s) && sectionFilled(s, doc)).length
  const writable = SECTIONS.filter(counted).length
  const warns = checks.filter(c => c.level === 'warn').length
  const here = ['Q1', 'Q2'].includes(sec) ? [] : bySec[sec] || []

  return (
    <div className={`rs-root${view === 'write' && help ? ' has-help' : ''}`}>
      <header className="rs-toolbar">
        <span className="rs-brand"><span className="rs-mark">BRD<br />PRD</span>Requirements Studio</span>
        <select className="rs-project" aria-label="Project" value={projectId} onChange={e => switchTo(e.target.value)}>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="button" className="rs-icon" title="New project" aria-label="New project" onClick={() => newProject('Untitled project', emptyDoc())}><Plus size={16} /></button>
        <button type="button" className="rs-icon rs-danger" title="Delete this project" aria-label="Delete this project" onClick={removeProject}><Trash2 size={15} /></button>
        <span className="rs-sep" />
        <button type="button" className="rs-icon" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}><Undo2 size={16} /></button>
        <button type="button" className="rs-icon" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!canRedo} onClick={redo}><Redo2 size={16} /></button>
        <span className="rs-sep" />
        <button type="button" className="rs-btn" title="Save this project as a file" onClick={() => downloadText(JSON.stringify(doc, null, 2), `${safeName(docTitle(doc))}.requirements.json`, 'application/json')}><FileJson size={14} /> Save</button>
        <button type="button" className="rs-btn" title="Open a Requirements Studio or Schema Studio file as a new project" onClick={() => openRef.current?.click()}><FolderOpen size={14} /> Open</button>
        <input ref={openRef} type="file" accept=".json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
        <span className="rs-menu">
          <button type="button" className="rs-btn" aria-expanded={importOpen} onClick={() => setImportOpen(o => !o)}><FileJson size={14} /> Schema Studio file</button>
          {importOpen && (
            <div className="rs-menu-pop" role="menu">
              <button type="button" role="menuitem" onClick={() => { setImportOpen(false); downloadText(JSON.stringify(toSchemaFile(doc), null, 2), `${safeName(docTitle(doc))}.schema.json`, 'application/json'); setStatus('Saved a .schema.json: open it in Schema Studio to design the database.') }}>
                Save for Schema Studio (.schema.json)
              </button>
              {linkedMeta && <button type="button" role="menuitem" onClick={() => { setImportOpen(false); updateFromSchema() }}>Update from “{linkedMeta.name}”</button>}
              <div className="rs-menu-label">Open one of your Schema Studio projects</div>
              {schemaProjects().map(p => (
                <button key={p.id} type="button" role="menuitem" onClick={() => { setImportOpen(false); openLinked(p.id) }}>{p.name}</button>
              ))}
              {!schemaProjects().length && <div className="rs-menu-label is-empty">None in this browser yet.</div>}
            </div>
          )}
        </span>
        <button type="button" className="rs-btn" title="Open Schema Studio, to design the database these requirements need" onClick={() => openLab('schema-studio', '?view=docs')}><Database size={14} /> Design the database</button>
        <button type="button" className="rs-btn" title="Open the Pinecrest library example as its own project" onClick={() => newProject('Example: Pinecrest lending system', exampleDoc())}><Sparkles size={14} /> Example</button>
        <span className="rs-status" role="status">{status}</span>
        <div className="rs-views" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={view === 'write'} onClick={() => setView('write')}>Write</button>
          <button type="button" role="tab" aria-selected={view === 'doc'} onClick={() => setView('doc')}>Documents</button>
        </div>
      </header>

      <nav className="rs-side" aria-label="Sections">
        <div className="rs-progress">
          <div><span>Sections started</span><strong>{filled}/{writable}</strong></div>
          <div className="rs-bar"><i style={{ width: `${(filled / writable) * 100}%` }} /></div>
          <small>{warns ? `${warns} thing${warns > 1 ? 's' : ''} to fix before review` : 'Nothing to fix'}</small>
        </div>
        {PARTS.map(part => (
          <div key={part.id} className="rs-part">
            <div className="rs-part-head"><b>{part.title}</b><span>{part.sub}</span></div>
            <ol>
              {SECTIONS.filter(s => s.part === part.id).map(s => {
                const n = (bySec[s.id] || []).filter(c => c.level === 'warn').length
                const done = counted(s) && sectionFilled(s, doc)
                return (
                  <li key={s.id}>
                    <button type="button" aria-current={s.id === sec && view === 'write' ? 'step' : undefined} onClick={() => go(s.id)}>
                      <span className={`rs-num${done ? ' is-done' : ''}`}>{s.id}</span>
                      <span className="rs-name">{s.title}</span>
                      {n > 0 && <span className="rs-count" title={`${n} to fix`}>{n}</span>}
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </nav>

      <main className="rs-main" ref={mainRef}>
        {view === 'doc' ? <DocumentView doc={doc} setStatus={setStatus} /> : (
          <div className="rs-content">
            {stale && (
              <div className="rs-banner" role="status">
                <span>The database design “{linkedMeta.name}” has changed in Schema Studio since this project last took its rows.</span>
                <button type="button" className="rs-btn-sm" onClick={updateFromSchema}>Update from Schema Studio</button>
              </div>
            )}
            <div className="rs-eyebrow">{PARTS.find(p => p.id === section.part).title} · {section.id}</div>
            <h2>{section.id} {section.title}</h2>
            {section.hint && <p className="rs-muted">{section.hint}</p>}
            <Form section={section} doc={doc} onChange={commit} checks={checks} go={go} />
            {here.length > 0 && (
              <section className="rs-review" aria-label="Review of this section">
                <h3>A reviewer would say</h3>
                <CheckList checks={here} />
              </section>
            )}
            <div className="rs-pager">
              <button type="button" className="rs-btn" disabled={index === 0} onClick={() => go(SECTIONS[index - 1].id)}><ChevronLeft size={14} /> {index > 0 ? `${SECTIONS[index - 1].id} ${SECTIONS[index - 1].title}` : ''}</button>
              {index < SECTIONS.length - 1
                ? <button type="button" className="rs-btn rs-primary" onClick={() => go(SECTIONS[index + 1].id)}>{SECTIONS[index + 1].id} {SECTIONS[index + 1].title} <ChevronRight size={14} /></button>
                : <button type="button" className="rs-btn rs-primary" onClick={() => setView('doc')}>See the documents <ChevronRight size={14} /></button>}
            </div>
          </div>
        )}
      </main>

      {view === 'write' && (help ? (
        <aside className="rs-help" aria-label="Guide">
          <div className="rs-help-head">
            <BookOpen size={15} /> <b>Guide</b>
            <button type="button" className="rs-icon" aria-label="Hide the guide" onClick={() => setHelp(false)}><PanelRightClose size={16} /></button>
          </div>
          <Md>{GUIDE[sec] || ''}</Md>
          {sec === '0.1' && <Md>{GUIDE.intro}</Md>}
          {sec === 'Q3' && <Md>{GUIDE.agent}</Md>}
        </aside>
      ) : (
        <button type="button" className="rs-help-open rs-icon" aria-label="Show the guide" onClick={() => setHelp(true)}><PanelRightOpen size={16} /></button>
      ))}
    </div>
  )
}
