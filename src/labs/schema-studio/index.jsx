// Schema Studio: a database design tool. Draw tables with crow's-foot relationships, edit them in
// the properties panel, give each column its functional dependency, and see which tables need
// normalizing. SQL goes out (and is tested in a real SQLite) and comes in (run by SQLite, then
// read back). PNGs of the diagram and of every 3NF table. Plan: docs/plans/schema-studio-plan.md
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  FileJson, Focus, FolderOpen, Image as ImageIcon, LayoutGrid, Minus, Plus, Redo2, Sparkles,
  Undo2, FilePlus2, Images, Maximize, ClipboardList, ArrowLeft,
} from 'lucide-react'
import { takeSchemaHandoff } from '../db-shared/schemaHandoff.js'
import Diagram, { CARD_W, designBounds } from './Diagram.jsx'
import PropertiesPanel from './PropertiesPanel.jsx'
import SqlView from './SqlView.jsx'
import DbView from './DbView.jsx'
import NormalizeView, { stepSheets } from './NormalizeView.jsx'
import DepDiagram from './DepDiagram.jsx'
import { designDoc, docDataOf, docDesign, docImages, docTitle } from './docs.js'
import { seedScripts } from './seed.js'
import DocsView from './DocsView.jsx'
import { useEntryLink } from '../../utils/entryLinks.js'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import { designFromSchema, designSql, applySplit, childEndPatch, linkColumns, emptyDesign, mergeFromSql, parentEndPatch, renameTable, updateColumn, newTable, splitTable, uniqueTableName, updateTable, tidyDesign } from './model.js'
import { exampleDesign } from './examples.js'
import { createProject, deleteProject, keepVersion, listProjects, listVersions, loadProject, openLastProject, renameProject, saveProject, setCurrentProject } from './projects.js'
import ProjectMenu from './ProjectMenu.jsx'
import ScratchView from './ScratchView.jsx'
import { pendingCount } from './scratch.js'
import { fillFromDesign, syncDesign } from './links.js'
import { arrange, focusDesign } from './layout.js'
import { validateDesign } from './validate.js'
import { downloadBlob, downloadPngZip, downloadText, safeFileName, svgBlob, svgSize, svgText, svgToPngBlob } from './exportPng.js'
import './studio.css'
import DesignStudioFrame from '../DesignStudioFrame.jsx'

const STORAGE_KEY = 'upskillos.schema-studio.v1'

const VIEWS = [
  { id: 'scratch', label: 'Scratch' },
  { id: 'diagram', label: 'Diagram' },
  { id: 'normalize', label: 'Normalization' },
  { id: 'sql', label: 'SQL' },
  { id: 'database', label: 'Database' },
  { id: 'docs', label: 'Docs' },
]


// Undo history. Edits within a short burst (typing a name) count as one step.
function useHistory(initial) {
  const [state, setState] = useState(() => ({ past: [], present: syncDesign(null, tidyDesign(initial)), future: [] }))
  const last = useRef(0)
  const commit = useCallback((next, { merge = true } = {}) => {
    const now = Date.now()
    const burst = merge && now - last.current < 700
    last.current = now
    // Every edit, wherever it was made, keeps the design, the document and Scratch in step (links.js).
    setState(s => {
      const n = syncDesign(s.present, tidyDesign(next))
      return n === s.present ? s : {
        past: burst && s.past.length ? s.past : [...s.past.slice(-99), s.present],
        present: n,
        future: [],
      }
    })
  }, [])
  // A change shown live but not yet a step (a drag in progress).
  const preview = useCallback(next => setState(s => ({ ...s, present: next })), [])
  const undo = useCallback(() => setState(s => (s.past.length ? { past: s.past.slice(0, -1), present: s.past.at(-1), future: [s.present, ...s.future] } : s)), [])
  const redo = useCallback(() => setState(s => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)), [])
  // Another project: its own design, with no undo steps from the last one.
  const reset = useCallback(next => setState({ past: [], present: syncDesign(null, tidyDesign(next)), future: [] }), [])
  return { design: state.present, commit, preview, undo, redo, reset, canUndo: state.past.length > 0, canRedo: state.future.length > 0 }
}

// Rendered off-screen only while exporting: each sheet is a static diagram to turn into a PNG,
// in the light theme's colours (app-paper), as it goes on white paper.
function ExportSheets({ sheets, details, nf, onReady }) {
  const refs = useRef([])
  useLayoutEffect(() => { onReady(refs.current.slice(0, sheets.length)) }, [sheets, onReady])
  return (
    <div className="ss-offscreen app-paper" aria-hidden="true">
      {sheets.map((s, i) => (s.table
        ? <DepDiagram key={s.name} table={s.table} title={s.title} svgRef={el => { refs.current[i] = el }} />
        : <Diagram key={s.name} design={s.design} interactive={false} details={details} nf={nf} pad={24} svgRef={el => { refs.current[i] = el }} />))}
    </div>
  )
}

const atOrigin = t => ({ ...t, x: 0, y: 0 })

export default function SchemaStudio() {
  const [first] = useState(() => openLastProject(emptyDesign, { nameOf: d => docDataOf(d).header.name || 'My project' }))
  const [projectId, setProjectId] = useState(first.id)
  const openLab = useOpenLab()
  const { design, commit, preview, undo, redo, reset, canUndo, canRedo } = useHistory(first.design)
  const [sel, setSel] = useState({ table: null, column: null })
  const [view, setView] = useState('diagram')
  // A link into the document (?view=docs&sec=1.2, a lesson's "Back to your document") opens that section.
  const [docsAt, setDocsAt] = useState(null)
  // Opened from the Database Design Lab with its tables (?import=handoff): those tables become a new
  // project, and a button leads back to the sprint.
  const [fromDbLab, setFromDbLab] = useState(null)
  useEntryLink('schema-studio', search => {
    const q = new URLSearchParams(search)
    if (q.get('import') === 'handoff') {
      const handoff = takeSchemaHandoff()
      if (!handoff) return
      const { design: d } = fillFromDesign({ ...emptyDesign(), ...designFromSchema(handoff.schema) }, { name: handoff.name })
      newProject(handoff.name, d)
      setFromDbLab(`?sprint=${q.get('sprint') || handoff.sprint}&stage=${q.get('stage') || handoff.stage || 1}`)
      setStatus(`Opened ${handoff.schema.tables.length} table${handoff.schema.tables.length === 1 ? '' : 's'} from the Database Design Lab as the project “${handoff.name}”. The lab's own database is unchanged.`)
      return
    }
    if (q.get('view') !== 'docs') return
    setView('docs')
    setDocsAt({ sec: q.get('sec') })
  })
  // The Database tab keeps its live database while you look at other tabs, once opened.
  const [dbOpened, setDbOpened] = useState(false)
  useEffect(() => { if (view === 'database') setDbOpened(true) }, [view])
  const [zoom, setZoom] = useState(1)
  // Focus: only the selected table and its neighbours (depth steps away), laid out on their own.
  const [focus, setFocus] = useState(false)
  const [depth, setDepth] = useState(99)
  const [focusDir, setFocusDir] = useState('up')
  const [keysOnly, setKeysOnly] = useState(false)
  const focused = focus && sel.table && design.tables.some(t => t.id === sel.table)
  const [details, setDetails] = useState(() => localStorage.getItem(`${STORAGE_KEY}.details`) !== 'off')
  const shown = useMemo(() => (focused ? focusDesign(design, sel.table, depth, { details, dir: focusDir, keysOnly }) : design), [focused, design, sel.table, depth, details, focusDir, keysOnly])
  // Normal-form marks: the badge on each table and the 2NF/3NF mark on each column breaking it.
  const [nf, setNf] = useState(() => localStorage.getItem(`${STORAGE_KEY}.nf`) !== 'off')
  useEffect(() => { localStorage.setItem(`${STORAGE_KEY}.nf`, nf ? 'on' : 'off') }, [nf])
  const canvasRef = useRef(null)
  const zoomAnchor = useRef(null)
  const [exportJob, setExportJob] = useState(null)
  const [status, setStatus] = useState('')
  const dragBase = useRef(null)
  const openRef = useRef(null)

  useEffect(() => { localStorage.setItem(`${STORAGE_KEY}.details`, details ? 'on' : 'off') }, [details])

  useEffect(() => {
    const id = setTimeout(() => {
      try { saveProject(projectId, design) } catch { setStatus('Browser storage is full: this project isn’t being saved. Use Save to keep it as a file.') }
      keepVersion(projectId, design)
    }, 300)
    return () => clearTimeout(id)
  }, [design, projectId])
  // A copy of each project as it was when opened, kept among its earlier versions.
  const opened = useRef(new Set())
  useEffect(() => {
    if (opened.current.has(projectId)) return
    opened.current.add(projectId)
    keepVersion(projectId, design, { force: true })
  }, [projectId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = e => {
      if (!(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
      if (e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  // Zoom only the diagram, keeping the point under the cursor (or the view's centre) still.
  const zoomBy = useCallback((factor, at) => {
    const el = canvasRef.current
    setZoom(z => {
      const next = Math.min(2.5, Math.max(0.25, +(z * factor).toFixed(3)))
      if (el) {
        const mx = at?.x ?? el.clientWidth / 2
        const my = at?.y ?? el.clientHeight / 2
        zoomAnchor.current = { mx, my, cx: (el.scrollLeft + mx) / z, cy: (el.scrollTop + my) / z }
      }
      return next
    })
  }, [])
  useLayoutEffect(() => {
    const el = canvasRef.current
    const a = zoomAnchor.current
    if (!el || !a) return
    el.scrollLeft = a.cx * zoom - a.mx
    el.scrollTop = a.cy * zoom - a.my
    zoomAnchor.current = null
  }, [zoom])
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    // Not passive: Ctrl + wheel would otherwise zoom the whole app.
    const onWheel = e => {
      if (!(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomBy(Math.exp(-e.deltaY * 0.0015), { x: e.clientX - r.left, y: e.clientY - r.top })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [view, zoomBy])
  function fit() {
    const el = canvasRef.current
    if (!el || !shown.tables.length) return
    const b = designBounds(shown.tables)
    zoomAnchor.current = null
    setZoom(Math.min(2.5, Math.max(0.25, +Math.min(el.clientWidth / b.w, el.clientHeight / b.h).toFixed(3))))
    requestAnimationFrame(() => { el.scrollLeft = 0; el.scrollTop = 0 })
  }

  // A new focus starts at the top left, where its layout begins.
  // A new focus scrolls to the chosen table (its parents are laid out before it, so it can sit far right).
  useEffect(() => {
    if (!focused) return
    const t = shown.tables.find(x => x.id === sel.table)
    const el = canvasRef.current
    if (!t || !el?.scrollTo) return
    el.scrollTo(Math.max(0, t.x * zoom - el.clientWidth / 3), Math.max(0, t.y * zoom - 60))
  }, [focused, sel.table, focusDir, depth, keysOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  const onSelect = useCallback((table, column) => {
    setSel({ table, column })
    if (column) setTimeout(() => document.getElementById(`ss-col-${column}`)?.scrollIntoView({ block: 'nearest' }), 0)
  }, [])

  function onMove(id, x, y, done) {
    if (done) {
      if (dragBase.current) { const moved = design; preview(dragBase.current); commit(moved, { merge: false }) }
      dragBase.current = null
      return
    }
    if (!dragBase.current) dragBase.current = design
    preview(updateTable(design, id, { x: Math.max(0, x), y: Math.max(0, y) }))
  }

  // Edits made on the diagram itself go through the same model functions as the panel's.
  function onRename(target, value) {
    if (target.kind === 'table') commit(renameTable(design, target.tableId, value), { merge: false })
    else commit(updateColumn(design, target.tableId, target.colId, target.kind === 'type' ? { type: value.toUpperCase() } : { name: value }), { merge: false })
  }
  function onLink(fromTableId, fromColId, toTableId, toColId) {
    const r = linkColumns(design, fromTableId, fromColId, toTableId, toColId)
    setStatus(r.error ?? r.message)
    if (r.design) commit(r.design, { merge: false })
  }
  function onSetEnd(rel, which, id) {
    const patch = which === 'child' ? childEndPatch(rel.fromColumn, id) : parentEndPatch(id)
    commit(updateColumn(design, rel.from.id, rel.fromColumn.id, patch), { merge: false })
    setSel({ table: rel.from.id, column: rel.fromColumn.id })
  }

  function addTable() {
    const name = uniqueTableName(design, 'new_table')
    const n = design.tables.length
    const t = newTable(name, 40 + (n % 3) * (CARD_W + 90), 40 + Math.floor(n / 3) * 260)
    commit({ ...design, tables: [...design.tables, t] }, { merge: false })
    setSel({ table: t.id, column: null })
  }

  // SQL (or a database file) replaces or merges the tables; the document, Scratch and the rest
  // are kept. With fill, what the tables already say goes into the document too (links.js):
  // returns what was added there.
  function onImport(imported, mode, { fill = false, name = '' } = {}) {
    keepVersion(projectId, design, { force: true })
    let next
    if (mode === 'replace') { next = { ...design, ...imported, foreignKeys: imported.foreignKeys }; setSel({ table: null, column: null }) }
    else if (mode === 'merge') next = mergeFromSql(design, imported)
    else {
      const taken = new Set(design.tables.map(t => t.name))
      const offsetY = design.tables.length ? Math.max(...design.tables.map(t => t.y + 34 + t.columns.length * 24)) + 80 : 0
      next = { ...design, tables: [...design.tables, ...imported.tables.filter(t => !taken.has(t.name)).map(t => ({ ...t, y: t.y + offsetY }))] }
      if (imported.foreignKeys === false) next.foreignKeys = false
    }
    let added = null
    if (fill) ({ design: next, added } = fillFromDesign(next, { name }))
    commit(next, { merge: false })
    return added
  }

  // ── exports ──
  function exportDiagram() {
    if (!design.tables.length) return
    setExportJob({ kind: 'diagram', sheets: [{ name: 'diagram', design }] })
  }
  function export3nf() {
    if (!design.tables.length) return
    const names = design.tables.map(t => t.name)
    const parts = design.tables.flatMap(t => splitTable(t, names))
    let full = design
    for (const t of design.tables) full = applySplit(full, t.id)
    setExportJob({
      kind: 'zip',
      sheets: [
        { name: '00_3NF_diagram', design: arrange(full, { details }) },
        ...parts.map(p => ({ name: `tables/${p.name}`, design: { tables: [atOrigin(p)] } })),
        // Each table's 1NF → 2NF → 3NF dependency diagrams, in a folder per table.
        ...design.tables.flatMap(t => stepSheets(t, names.filter(n => n !== t.name))
          .map(sh => ({ ...sh, name: `dependency-diagrams/${t.name}/${sh.name}` }))),
      ],
    })
  }
  // The design document: a Markdown write-up with its images, the SQL and the design file.
  // The document is the one on the Docs tab (refreshed from the design) when there is one.
  // The design document (Docs tab): 'word' saves the .docx alone, 'html' one web page with the
  // diagrams in it, 'md' the Markdown with its images, 'zip' everything.
  function exportDocs(kind = 'zip') {
    if (!design.tables.length) {
      // No tables yet means no diagrams: the Markdown is the whole document.
      const data = docDataOf(design)
      const base = `${safeFileName(docTitle(data))}_database_design`
      if (kind === 'md') downloadText(designDoc(design, { data }), `${base}.md`)
      if (kind === 'html') import('./exportHtml.jsx').then(async ({ markdownToHtml }) => downloadBlob(new Blob([await markdownToHtml(designDoc(design, { data }), { title: docTitle(data) })], { type: 'text/html;charset=utf-8' }), `${base}.html`))
      return
    }
    const data = docDataOf(design)
    const title = docTitle(data)
    const dd = docDesign(design, data)
    const doc = designDoc(design, { data })
    const images = docImages(dd)
    const sheets = [
      { name: images.draft, design: dd },
      ...(images.finalDesign ? [{ name: images.final, design: arrange(images.finalDesign, { details }) }] : []),
      ...Object.values(images.deps).flat().map(sh => ({ ...sh, name: sh.path })),
    ]
    const text = (name, body) => ({ name, blob: new Blob([body], { type: 'text/plain' }) })
    const base = `${safeFileName(title)}_database_design`
    setExportJob({
      kind: 'docs', mode: kind, sheets, base, doc, title,
      files: [
        text(`${base}.md`, doc),
        ...seedScripts(design).map(x => text(`seeds/${safeFileName(x.name.replace(/\.sql$/i, ''))}.sql`, x.sql)),
        text('schema.sql', designSql(dd, { withRows: true })),
        ...(images.finalDesign ? [text('schema_3nf.sql', designSql(images.finalDesign, { withRows: true }))] : []),
        text('design.schema.json', JSON.stringify(design, null, 2)),
      ],
    })
  }
  // One download per export: React can run the ready effect twice (in development, or when the
  // sheets re-render), and a second download without a click makes Chrome ask for permission.
  const doneJobs = useRef(new WeakSet())
  const onSheetsReady = useCallback(async svgs => {
    const job = exportJob
    if (!job || doneJobs.current.has(job)) return
    doneJobs.current.add(job)
    try {
      if (job.kind === 'docs') {
        // One web page with every diagram inside it as an SVG: opens anywhere, prints to PDF.
        const html = async () => {
          const { markdownToHtml } = await import('./exportHtml.jsx')
          const pictures = {}
          svgs.forEach((svg, i) => { pictures[job.sheets[i].name] = svgText(svg) })
          return new Blob([await markdownToHtml(job.doc, { title: job.title, svgs: pictures })], { type: 'text/html;charset=utf-8' })
        }
        if (job.mode === 'html') {
          downloadBlob(await html(), `${job.base}.html`)
          setStatus(`Saved ${job.base}.html with ${svgs.length} diagrams: open it in a browser; Print → Save as PDF makes a PDF.`)
          return
        }
        // Each diagram as a high-resolution PNG (zoomable in Word), laid out at its drawn size,
        // and as an SVG for the zip.
        const pngs = []
        const svgFiles = []
        for (let i = 0; i < svgs.length; i++) {
          const blob = await svgToPngBlob(svgs[i])
          pngs.push({ name: job.sheets[i].name, blob, ...svgSize(svgs[i]) })
          svgFiles.push({ name: job.sheets[i].name.replace(/\.png$/, '.svg'), blob: svgBlob(svgs[i]) })
        }
        const images = {}
        for (const p of pngs) images[p.name] = { data: new Uint8Array(await p.blob.arrayBuffer()), width: p.width, height: p.height }
        if (job.mode === 'md') {
          // The Markdown with the images it links to, so the diagrams show wherever it's opened.
          await downloadPngZip([job.files[0], ...pngs], `${job.base}_markdown.zip`)
          setStatus(`Saved ${job.base}_markdown.zip: the Markdown and its ${pngs.length} diagrams (keep them together).`)
          return
        }
        const { markdownToDocx } = await import('./exportDocx.js')
        const docx = await markdownToDocx(job.doc, images, { title: job.title })
        if (job.mode === 'word') {
          downloadBlob(docx, `${job.base}.docx`)
          setStatus(`Saved ${job.base}.docx with ${pngs.length} diagrams.`)
        } else {
          await downloadPngZip([{ name: `${job.base}.docx`, blob: docx }, { name: `${job.base}.html`, blob: await html() }, ...job.files, ...pngs, ...svgFiles], `${job.base}.zip`)
          setStatus(`Saved ${job.base}.zip: Word, HTML, Markdown, schema.sql, seed scripts and ${pngs.length} diagrams as PNG and SVG.`)
        }
      } else if (job.kind === 'diagram') {
        downloadBlob(await svgToPngBlob(svgs[0]), 'diagram.png')
        setStatus('Saved diagram.png')
      } else {
        const entries = []
        for (let i = 0; i < svgs.length; i++) {
          const base = job.sheets[i].name.split('/').map(safeFileName).join('/')
          entries.push({ name: `${base}.png`, blob: await svgToPngBlob(svgs[i]) }, { name: `${base}.svg`, blob: svgBlob(svgs[i]) })
        }
        await downloadPngZip(entries, 'tables_3NF.zip')
        setStatus(`Saved tables_3NF.zip: the 3NF diagram, each 3NF table, and each table’s dependency diagrams (${entries.length / 2} as PNG and SVG)`)
      }
    } catch (err) {
      setStatus(`Export failed: ${err?.message || err}`)
    } finally {
      setExportJob(null)
    }
  }, [exportJob])

  // ── projects ──
  const [projects, setProjects] = useState(() => listProjects())
  const refreshProjects = () => setProjects(listProjects())
  function switchTo(id) {
    if (id !== projectId) {
      try { saveProject(projectId, design) } catch { /* storage full: reported by the autosave */ }
    }
    const next = loadProject(id) || emptyDesign()
    setCurrentProject(id)
    setProjectId(id)
    reset(next)
    setSel({ table: null, column: null })
    refreshProjects()
  }
  const newProject = (name, d) => switchTo(createProject(name, d))
  function removeProject(id) {
    const p = projects.find(x => x.id === id)
    if (!window.confirm(`Delete the project “${p?.name}”? This can’t be undone (Save it as a file first to keep a copy).`)) return
    deleteProject(id)
    const rest = listProjects()
    if (id === projectId) {
      if (rest.length) switchTo(rest[0].id)
      else newProject('Untitled project', emptyDesign())
    }
    refreshProjects()
  }
  const projectName = projects.find(p => p.id === projectId)?.name || 'Project'

  async function openJson(file) {
    try {
      const d = JSON.parse(await file.text())
      if (!Array.isArray(d.tables)) throw new Error('not a Schema Studio design')
      const name = docDataOf(d).header.name || file.name.replace(/(\.schema)?\.json$/i, '')
      switchTo(createProject(name, d))
      setStatus(`Opened ${file.name} as the project “${name}”.`)
    } catch (err) {
      setStatus(`Couldn’t open ${file.name}: ${err.message}`)
    }
  }

  return (
    <DesignStudioFrame className="ss-root">
      <div className="ss-toolbar" role="toolbar" aria-label="Schema Studio">
        <div className="ss-views" role="tablist" aria-label="View">
          {VIEWS.map(v => (
            <button key={v.id} type="button" role="tab" aria-selected={view === v.id} className={view === v.id ? 'is-on' : ''} onClick={() => setView(v.id)}>
              {v.label}{v.id === 'scratch' && pendingCount(design) > 0 && <span className="sc-tabcount" title={`${pendingCount(design)} data item${pendingCount(design) === 1 ? '' : 's'} not yet in a table`}>{pendingCount(design)}</span>}
            </button>
          ))}
        </div>
        <div className="studio-files">
          <ProjectMenu projects={projects} currentId={projectId} name={projectName} onSwitch={switchTo} onDelete={removeProject}
            onRename={name => { renameProject(projectId, name); refreshProjects() }}
            getVersions={() => listVersions(projectId)} onRestore={v => newProject(`${projectName} (as at ${new Date(v.at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })})`, v.design)} onOpen={refreshProjects} onNew={() => newProject('Untitled project', emptyDesign())} />
          <button type="button" className="ss-btn" title="Save this project (tables, sample rows, seed scripts and the document) as a file" onClick={() => downloadText(JSON.stringify(design, null, 2), `${safeFileName(projectName)}.schema.json`, 'application/json')}><FileJson size={14} /> Save</button>
          <button type="button" className="ss-btn" title="Open a saved .schema.json file as a new project" onClick={() => openRef.current?.click()}><FolderOpen size={14} /> Open</button>
          <input ref={openRef} type="file" accept=".json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) openJson(f); e.target.value = '' }} />
          {fromDbLab && <button type="button" className="ss-btn" title="Back to your sprint in the Database Design Lab" onClick={() => openLab('database-lab', fromDbLab)}><ArrowLeft size={14} /> Database Lab</button>}
          <button type="button" className="ss-btn" title="Open the vet clinic example as its own project" onClick={() => newProject('Example: Riverbend Vet Clinic', exampleDesign())}><Sparkles size={14} /> Example</button>
          <button type="button" className="ss-btn" title="Requirements Studio: the BRD, PRD and UML this database is built for. It opens with this project's stakeholders, requirements, rules and processes." onClick={() => openLab('requirements-studio', `?schema=${projectId}`)}><ClipboardList size={14} /> Requirements</button>
          <button type="button" className="ss-btn" title="Start a new, empty project (this one stays in Projects)" onClick={() => newProject('Untitled project', emptyDesign())}><FilePlus2 size={14} /> New</button>
          {status && <span className="ss-status" role="status">{status}</span>}
        </div>
        <div className="studio-tools">
          <button type="button" className="ss-btn ss-primary" onClick={addTable}><Plus size={14} /> Add table</button>
          <span className="ss-sep" />
          <button type="button" className="ss-btn" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)"><Undo2 size={14} /></button>
          <button type="button" className="ss-btn" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)"><Redo2 size={14} /></button>
          <button type="button" className="ss-btn" onClick={() => commit(arrange(design, { details }), { merge: false })} disabled={!design.tables.length}><LayoutGrid size={14} /> Arrange</button>
          {(() => {
            const pr = validateDesign(design)
            const errors = pr.filter(p => p.level === 'error').length
            const warnings = pr.filter(p => p.level === 'warning').length
            return (
              <button type="button" className={`ss-btn ss-check${errors ? ' has-errors' : warnings ? ' has-warnings' : ''}`}
                onClick={() => { setView('diagram'); setSel({ table: null, column: null }) }} title={`Check the design: ${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}. Click for the Problems list.`}>
                {errors || warnings ? `✗ ${errors}  ⚠ ${warnings}` : '✓ Check'}
              </button>
            )
          })()}
          <label className="ss-toggle" title="Show NOT NULL, UNIQUE, DEFAULT and CHECK under each column">
            <input type="checkbox" checked={details} onChange={e => setDetails(e.target.checked)} /> Constraints
          </label>
          <label className="ss-toggle" title="Show each table’s normal form and mark the columns that break 2NF or 3NF (also in the PNGs)">
            <input type="checkbox" checked={nf} onChange={e => setNf(e.target.checked)} /> Normal forms
          </label>
          <span className="ss-sep" />
          <button type="button" className="ss-btn" onClick={exportDiagram} disabled={!design.tables.length} title="Save the diagram as a PNG"><ImageIcon size={14} /> PNG</button>
          <button type="button" className="ss-btn" onClick={export3nf} disabled={!design.tables.length} title="A zip: the whole design in 3NF, one PNG per 3NF table, and every table’s 1NF → 2NF → 3NF dependency diagrams"><Images size={14} /> 3NF PNGs</button>
        </div>
      </div>

      {view === 'diagram' && (
        <div className="ss-main">
          <div className="ss-canvas-wrap">
            <div className="ss-canvas" ref={canvasRef}>
              <Diagram design={shown} selectedTableId={sel.table} selectedColumnId={sel.column} onSelect={onSelect} onMove={focused ? undefined : onMove} onRename={onRename} onSetEnd={onSetEnd} onLink={onLink} zoom={zoom} details={details} nf={nf} minSize={{ w: 1200, h: 800 }} />
            </div>
            {!design.tables.length && (
              <div className="studio-start">
                <LayoutGrid size={28} aria-hidden="true" />
                <b>What will your database store?</b>
                <span>Start with one table, like Customers. Add columns for the details you need to keep.</span>
                <button type="button" onClick={addTable}><Plus size={16} /> Create first table</button>
              </div>
            )}
            <div className="ss-zoombar" aria-label="Diagram zoom">
              <button type="button" className="ss-btn" onClick={() => zoomBy(1 / 1.15)} aria-label="Zoom out"><Minus size={14} /></button>
              <button type="button" className="ss-zoom" onClick={() => setZoom(1)} title="Back to 100%">{Math.round(zoom * 100)}%</button>
              <button type="button" className="ss-btn" onClick={() => zoomBy(1.15)} aria-label="Zoom in"><Plus size={14} /></button>
              <button type="button" className="ss-btn" onClick={fit} title="Fit the whole design" aria-label="Fit to view"><Maximize size={14} /></button>
              <span className="ss-sep" />
              <button type="button" className={`ss-btn${focus ? ' ss-primary' : ''}`} aria-pressed={focus} onClick={() => setFocus(f => !f)}
                title="Show only the selected table and the tables related to it, laid out on their own. Your own layout comes back when you turn it off. Click a table to move the focus there.">
                <Focus size={14} /> {focus ? 'Show all' : 'Show only related'}
              </button>
              {focus && (
                <>
                  <select className="ss-in ss-depth" value={focusDir} aria-label="Which related tables" onChange={e => setFocusDir(e.target.value)}
                    title="Parents: the tables it points at, and theirs. Children: the tables that point at it. Both: either way.">
                    <option value="up">its parents</option><option value="down">its children</option><option value="both">parents and children</option>
                  </select>
                  <select className="ss-in ss-depth" value={depth} aria-label="Steps away" onChange={e => setDepth(+e.target.value)}>
                    <option value={1}>1 step</option><option value={2}>2 steps</option><option value={3}>3 steps</option><option value={99}>all the way</option>
                  </select>
                  <label className="ss-flag" title="The other tables show only their keys and foreign keys: the columns that link them"><input type="checkbox" checked={keysOnly} onChange={e => setKeysOnly(e.target.checked)} /> Keys only</label>
                  <span className="ss-hint">{focused ? `${shown.tables.length} of ${design.tables.length} tables` : 'Click a table'}</span>
                </>
              )}
              <span className="ss-zoomhint">Ctrl + wheel to zoom</span>
            </div>
          </div>
          <PropertiesPanel design={design} diagram={shown} selectedTableId={sel.table} selectedColumnId={sel.column} commit={commit} onSelect={onSelect} focused={focused} onFocus={() => setFocus(f => !f)} />
        </div>
      )}
      {view === 'scratch' && <ScratchView design={design} commit={c => commit(c, { merge: false })} commitTyping={commit} />}
      {view === 'docs' && <DocsView projectId={projectId} design={design} commitTyping={commit} details={details} onExport={exportDocs} openAt={docsAt} />}
      {view === 'sql' && <SqlView design={design} onImport={onImport} />}
      {dbOpened && <div className="ss-dbhost" style={view === 'database' ? undefined : { display: 'none' }}><DbView key={projectId} design={design} commit={c => commit(c, { merge: false })} commitTyping={commit} /></div>}
      {view === 'normalize' && <NormalizeView design={design} commit={c => commit(c, { merge: false })} selectedTableId={sel.table} onSelect={onSelect} />}
      {exportJob && <ExportSheets sheets={exportJob.sheets} details={details} nf={nf} onReady={onSheetsReady} />}
    </DesignStudioFrame>
  )
}
