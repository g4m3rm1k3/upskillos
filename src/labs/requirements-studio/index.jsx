// Requirements Studio: write a BRD and a PRD one section at a time, with the guide's help for
// each section beside its form and a reviewer's checks under it. The studio writes the BRD, the
// PRD and a build brief (for a developer or a coding agent) as Markdown, Word or HTML with its
// diagrams drawn in (diagrams.jsx), traces every
// objective down to its tests, and shares stakeholders, requirements, rules and processes with
// Schema Studio (interop.js). Data: model.js. Checks: checks.js. Documents: markdown.js.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { BookOpen, Boxes, ChevronLeft, ChevronRight, Copy, Database, Download, Eye, FileCode, FileJson, FileText, FolderDown, FolderOpen, PanelRightClose, Plus, Redo2, Sparkles, Trash2, Undo2 } from 'lucide-react'
import Form, { CheckList } from './Form.jsx'
import { UmlView } from './Uml.jsx'
import { GUIDE, PARTS, SECTIONS, sectionById } from './sections.js'
import { blank, docOf, docTitle, emptyDoc, getPath, storyText } from './model.js'
import { checkDoc } from './checks.js'
import { agentBrief, brdMarkdown, prdMarkdown } from './markdown.js'
import { diagramComponents, docDiagrams, docxImages, htmlDocument, renderDiagrams, withPictures } from './diagrams.jsx'
import { exampleDoc } from './example.js'
import { qualityLabDoc } from './example-quality-lab.js'
import { fromSchema, isSchemaFile, loadSchemaProject, refreshFromSchema, schemaProjects, toSchemaFile } from './interop.js'
import { createProject, deleteProject, listProjects, loadProject, openLastProject, renameProject, saveProject, setCurrentProject } from './projects.js'
import { markdownToDocx } from '../schema-studio/exportDocx.js'
import { downloadBlob, downloadPngZip } from '../schema-studio/exportPng.js'
import { useEntryLink } from '../../utils/entryLinks.js'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import './studio.css'
import DesignStudioFrame from '../DesignStudioFrame.jsx'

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

// Each diagram as a file of its own, beside the documents that link to it.
const pictureUrl = g => `diagrams/${g.key}.svg`
const wordUrl = g => `${g.key}.png`
const textBlob = (text, type) => new Blob([text], { type: `${type};charset=utf-8` })
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

function DocumentView({ doc, setStatus }) {
  const [which, setWhich] = useState('brd')
  const [busy, setBusy] = useState('')
  const d = DOCS.find(x => x.id === which)
  const md = useMemo(() => d.make(doc), [d, doc])
  const diagrams = useMemo(() => docDiagrams(doc), [doc])
  const components = useMemo(() => diagramComponents(diagrams), [diagrams])
  const name = docTitle(doc)
  const base = `${safeName(name)}-${d.file}`
  // The diagrams this document holds, drawn for the files (Word needs them as PNGs).
  const drawn = async (text, png) => {
    const mine = diagrams.filter(g => text.includes(g.mermaid))
    return renderDiagrams(mine, { png })
  }
  const run = async (what, job) => {
    setBusy(what)
    try { await job() } catch (e) { setStatus(`${what} export failed: ${e.message}`) } finally { setBusy('') }
  }
  const wordFile = async (x, text) => {
    const pics = await drawn(text, true)
    return { blob: await markdownToDocx(withPictures(text, pics, wordUrl), await docxImages(pics, wordUrl), { title: `${name}: ${x.label}` }), count: pics.length }
  }
  const word = () => run('Word', async () => {
    const { blob, count } = await wordFile(d, md)
    downloadBlob(blob, `${base}.docx`)
    setStatus(`Saved ${base}.docx with ${plural(count, 'diagram')}.`)
  })
  const html = () => run('HTML', async () => {
    const pics = await drawn(md, false)
    downloadBlob(textBlob(await htmlDocument(md, pics, `${name}: ${d.label}`), 'text/html'), `${base}.html`)
    setStatus(`Saved ${base}.html with ${plural(pics.length, 'diagram')}: open it in a browser; Print → Save as PDF makes a PDF.`)
  })
  // Everything, for keeping beside the code: each document as Word, HTML and Markdown (with
  // picture links and the Mermaid text), each diagram as SVG and PNG, and the project file.
  const all = () => run('Zip', async () => {
    const pics = await renderDiagrams(diagrams, { png: true })
    const files = []
    for (const x of DOCS) {
      const text = x.make(doc)
      const mine = pics.filter(g => text.includes(g.mermaid))
      const stem = `${safeName(name)}-${x.file}`
      files.push({ name: `${stem}.md`, blob: textBlob(withPictures(text, mine, pictureUrl, { source: true }), 'text/markdown') })
      files.push({ name: `${stem}.html`, blob: textBlob(await htmlDocument(text, mine, `${name}: ${x.label}`), 'text/html') })
      files.push({ name: `${stem}.docx`, blob: await markdownToDocx(withPictures(text, mine, wordUrl), await docxImages(mine, wordUrl), { title: `${name}: ${x.label}` }) })
    }
    for (const g of pics) files.push({ name: `diagrams/${g.key}.svg`, blob: textBlob(g.svg, 'image/svg+xml') }, { name: `diagrams/${g.key}.png`, blob: g.png })
    files.push({ name: `${safeName(name)}.requirements.json`, blob: textBlob(JSON.stringify(doc, null, 2), 'application/json') })
    await downloadPngZip(files, `${safeName(name)}-documents.zip`)
    setStatus(`Saved ${safeName(name)}-documents.zip: the BRD, PRD and build brief as Word, HTML and Markdown, ${plural(pics.length, 'diagram')} as SVG and PNG, and the project file.`)
  })
  return (
    <div className="rs-docview">
      <div className="rs-doctabs" role="tablist" aria-label="Document">
        {DOCS.map(x => <button key={x.id} type="button" role="tab" aria-selected={x.id === which} onClick={() => setWhich(x.id)}>{x.label}</button>)}
        <span className="rs-spacer" />
        <button type="button" className="rs-btn" title="Copy this document as Markdown, its diagrams as Mermaid text" onClick={() => navigator.clipboard?.writeText(md).then(() => setStatus('Copied the Markdown.'))}><Copy size={14} /> Copy</button>
        <button type="button" className="rs-btn" title="One .md file, its diagrams as Mermaid text: GitHub, VS Code and coding agents read them" onClick={() => downloadText(md, `${base}.md`)}><Download size={14} /> Markdown</button>
        <button type="button" className="rs-btn" disabled={!!busy} title="A Word file with every diagram drawn in" onClick={word}><FileText size={14} /> {busy === 'Word' ? 'Saving…' : 'Word'}</button>
        <button type="button" className="rs-btn" disabled={!!busy} title="One web page with every diagram drawn in: opens in any browser, and prints to PDF" onClick={html}><FileCode size={14} /> {busy === 'HTML' ? 'Saving…' : 'HTML'}</button>
        <button type="button" className="rs-btn rs-primary" disabled={!!busy} title="All three documents as Word, HTML and Markdown, every diagram as SVG and PNG, and the project file, in one zip" onClick={all}><FolderDown size={14} /> {busy === 'Zip' ? 'Saving…' : 'All documents (.zip)'}</button>
      </div>
      {d.hint && <p className="rs-muted rs-dochint">{d.hint}</p>}
      <article className="rs-paper rs-md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{md}</ReactMarkdown></article>
    </div>
  )
}

// Where each section lands in the documents: which one, and the headings it writes there
// ([level, start of the heading]). The preview opens that document at those headings.
const h2 = (...ps) => ps.map(p => [2, p])
const LANDS = {
  '0.1': ['brd', [[1, '']]], '0.2': ['brd', h2('3. ')], '0.3': ['brd', h2('11. ')],
  B1: ['brd', h2('1. ')], B2: ['brd', h2('2. ')], B3: ['brd', h2('4. ')], B4: ['brd', h2('5. ')], B5: ['brd', h2('6. ')],
  B6: ['brd', h2('7. ')], B7: ['brd', h2('8. ')], B8: ['brd', h2('9. ')], B9: ['brd', h2('10. ')],
  P1: ['prd', h2('1. ')], P2: ['prd', h2('2. ')], P3: ['prd', h2('3. ')], P4: ['prd', h2('4. ')], P5: ['prd', h2('5. ')],
  P6: ['prd', h2('6. ')], P7: ['prd', h2('7. ')], P8: ['prd', h2('8. ', '9. ')],
  M1: ['prd', [[3, 'Use cases']]], M2: ['prd', [[3, 'Activity:']]], M3: ['prd', [[3, 'Sequence:']]], M4: ['prd', [[3, 'State machine:']]],
  Q1: ['brief', []], Q2: ['prd', h2('11. ')], Q3: ['brd', h2('12. ')],
}
const NONE = []
const textOf = c => (Array.isArray(c) ? c.map(textOf).join('') : typeof c === 'string' || typeof c === 'number' ? String(c) : c?.props ? textOf(c.props.children) : '')

// The document as it stands, beside the form: it changes as you type, opens at the part this
// section writes, and marks it.
function Preview({ doc, sec, box }) {
  const [home, targets] = LANDS[sec] || ['brd', []]
  const [pick, setPick] = useState(null)
  useEffect(() => setPick(null), [sec])
  const which = pick || home
  const d = DOCS.find(x => x.id === which)
  const md = useMemo(() => d.make(doc), [d, doc])
  const marks = which === home ? targets : NONE
  const present = marks.some(([l, p]) => md.split('\n').some(line => line.startsWith(`${'#'.repeat(l)} ${p}`)))
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current?.querySelector('.is-here'), b = box.current
    if (!b) return
    b.scrollTop = el ? el.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 104 : 0
  }, [sec, which, present, box])
  const heading = level => function Heading({ children }) {
    const t = textOf(children)
    const here = marks.some(([l, p]) => l === level && t.startsWith(p))
    const H = `h${level}`
    return <H className={here ? 'is-here' : undefined}>{children}</H>
  }
  const diagrams = useMemo(() => docDiagrams(doc), [doc])
  const components = useMemo(() => ({ h1: heading(1), h2: heading(2), h3: heading(3), ...diagramComponents(diagrams, { source: false }) }), [marks, diagrams]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rs-preview" ref={ref}>
      <div className="rs-doctabs" role="tablist" aria-label="Preview of">
        {DOCS.map(x => <button key={x.id} type="button" role="tab" aria-selected={x.id === which} onClick={() => setPick(x.id)}>{x.label}</button>)}
      </div>
      {marks.length > 0 && !present && <p className="rs-muted rs-preview-note">This section is still empty, so the {d.label} leaves it out. Fill it in and it appears here.</p>}
      <div className="rs-md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{md}</ReactMarkdown></div>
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
  // The side panel shows the guide or a preview of the document being written.
  const [panel, setPanel] = useState('guide')
  const panelRef = useRef(null)
  // A UML canvas in full screen (Esc leaves it).
  const [full, setFull] = useState(false)
  const umlView = useMemo(() => ({ full, setFull }), [full])
  useEffect(() => {
    if (!full) return undefined
    const onKey = e => { if (e.key === 'Escape') setFull(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [full])
  const [status, setStatus] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [examplesOpen, setExamplesOpen] = useState(false)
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
    if (q.get('project') && listProjects().some(p => p.id === q.get('project'))) switchTo(q.get('project'))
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
    <DesignStudioFrame className={`rs-root${full && uml && view === 'write' ? ' is-full' : ''}${view === 'write' && help ? ` has-help${panel === 'preview' ? ' has-preview' : ''}` : ''}`}>
      <header className="rs-toolbar oc-header-gradient">
        <span className="rs-brand"><span className="rs-mark">BRD<br />PRD</span>Requirements Studio</span>
        <select className="rs-project" aria-label="Project" value={projectId} onChange={e => switchTo(e.target.value)}>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="button" className="rs-icon" title="New project" aria-label="New project" onClick={() => newProject('Untitled project', emptyDoc())}><Plus size={16} /></button>
        <button type="button" className="rs-icon rs-danger" title="Delete this project" aria-label="Delete this project" onClick={removeProject}><Trash2 size={15} /></button>
        <span className="rs-sep" />
        <button type="button" className="rs-icon" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}><Undo2 size={16} /></button>
        <button type="button" className="rs-icon" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!canRedo} onClick={redo}><Redo2 size={16} /></button>
        <div className="studio-files">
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
          <button type="button" className="rs-btn" title="Open UML Studio, to design the software these requirements need: classes and components, each linked to the stories and requirements it serves" onClick={() => openLab('uml-studio', `?req=${projectId}`)}><Boxes size={14} /> Design the software</button>
          <span className="rs-menu">
            <button type="button" className="rs-btn" aria-expanded={examplesOpen} title="Open a finished example as its own project" onClick={() => setExamplesOpen(o => !o)}><Sparkles size={14} /> Example</button>
            {examplesOpen && (
              <div className="rs-menu-pop" role="menu">
                <button type="button" role="menuitem" onClick={() => { setExamplesOpen(false); newProject('Example: Pinecrest lending system', exampleDoc()) }}>Pinecrest library: a lending system</button>
                <button type="button" role="menuitem" onClick={() => { setExamplesOpen(false); newProject('Example: Quality Lab', qualityLabDoc()) }}>Quality Lab: tracking machined parts</button>
              </div>
            )}
          </span>
        </div>
        <span className="rs-status" role="status">{status}</span>
        <div className="rs-views" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={view === 'write'} onClick={() => setView('write')}>Write</button>
          <button type="button" role="tab" aria-selected={view === 'doc'} onClick={() => setView('doc')}>Documents</button>
        </div>
        {view === 'write' && !help && (
          <span className="rs-help-open">
            <button type="button" className="rs-icon" aria-label="Show the guide" title="Guide" onClick={() => { setPanel('guide'); setHelp(true) }}><BookOpen size={15} /></button>
            <button type="button" className="rs-icon" aria-label="Show the preview" title="Preview: the document as you write it" onClick={() => { setPanel('preview'); setHelp(true) }}><Eye size={15} /></button>
          </span>
        )}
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
            <div className="rs-eyebrow">{PARTS.find(p => p.id === section.part).title}</div>
            <h2>{section.id} {section.title}</h2>
            {section.hint && <p className="rs-muted">{section.hint}</p>}
            <UmlView.Provider value={umlView}><Form section={section} doc={doc} onChange={commit} checks={checks} go={go} /></UmlView.Provider>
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

      {view === 'write' && help && (
        <aside className="rs-help" aria-label={panel === 'preview' ? 'Preview' : 'Guide'} ref={panelRef}>
          <div className="rs-help-head">
            <div className="rs-paneltabs" role="tablist" aria-label="Side panel">
              <button type="button" role="tab" aria-selected={panel === 'guide'} onClick={() => setPanel('guide')}><BookOpen size={14} /> Guide</button>
              <button type="button" role="tab" aria-selected={panel === 'preview'} title="The document as you write it" onClick={() => setPanel('preview')}><Eye size={14} /> Preview</button>
            </div>
            <button type="button" className="rs-icon" aria-label="Hide the side panel" onClick={() => setHelp(false)}><PanelRightClose size={16} /></button>
          </div>
          {panel === 'preview' ? <Preview doc={doc} sec={sec} box={panelRef} /> : <>
            <Md>{GUIDE[sec] || ''}</Md>
            {sec === '0.1' && <Md>{GUIDE.intro}</Md>}
            {sec === 'Q3' && <Md>{GUIDE.agent}</Md>}
          </>}
        </aside>
      )}
    </DesignStudioFrame>
  )
}
