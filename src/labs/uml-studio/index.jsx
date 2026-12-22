// UML Studio: design software as class and component diagrams, each element linked to the
// requirement it serves in a Requirements Studio project. A canvas and a properties panel, as
// Schema Studio has; a reviewer's checks; and a design document (Markdown with Mermaid, or Word
// with pictures) to hand to a developer or a coding agent. Model: model.js. Drawing: Canvas.jsx,
// geometry.js. Document, trace and checks: design.js. Lessons: guide.md.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  BookOpen, Boxes, CircleCheck, ClipboardList, Copy, Database, Download, FileJson, FileText, FolderOpen, Globe2, ImageDown, LayoutGrid,
  ListChecks, Maximize2, Minimize2, PenTool, Plus, Redo2, Sparkles, SquareDashed, Trash2, Undo2, ZoomIn, ZoomOut,
} from 'lucide-react'
import * as M from './model.js'
import Canvas from './Canvas.jsx'
import Panel from './Panel.jsx'
import { autoLayout, bounds, rectsOf } from './geometry.js'
import { checkDesign, designMarkdown, diagramMermaid, loadRequirements, reqProjects, requirementItems, trace } from './design.js'
import { exampleDesign } from './example.js'
import { qualityLabDesign } from './example-quality-lab.js'
import { qualityLabDoc } from '../requirements-studio/example-quality-lab.js'
import guideText from './guide.md?raw'
import { createProject as createReqProject, projectStore } from '../requirements-studio/projects.js'
import { exampleDoc as exampleRequirements } from '../requirements-studio/example.js'
import { markdownToDocx } from '../schema-studio/exportDocx.js'
import { downloadBlob, svgBlob, svgToPngBlob } from '../schema-studio/exportPng.js'
import { useEntryLink } from '../../utils/entryLinks.js'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import './studio.css'
import DesignStudioFrame from '../DesignStudioFrame.jsx'

const P = projectStore('upskillos.uml-studio', 'u')

const safeName = s => String(s || 'design').trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'design'
const downloadText = (text, name, type = 'text/markdown') => downloadBlob(new Blob([text], { type }), name)
const ZOOMS = [0.33, 0.5, 0.67, 0.8, 1, 1.25, 1.5, 2]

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

// The guide, split at its "## " headings.
const GUIDE = guideText.split(/^## /m).filter(s => s.trim()).map(s => {
  const [title, ...rest] = s.split('\n')
  return { title: title.trim(), body: rest.join('\n').trim() }
})

const ADD = {
  class: [['', 'Class', Boxes], ['interface', 'Interface', SquareDashed], ['enumeration', 'Enumeration', ListChecks]],
  component: [['component', 'Component', Boxes], ['store', 'Data store', Database], ['external', 'External system', Globe2]],
}

function Md({ children, components }) {
  return <div className="us-md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{children}</ReactMarkdown></div>
}

export default function UmlStudio() {
  const [first] = useState(() => P.openLastProject(M.emptyDoc))
  const [projectId, setProjectId] = useState(first.id)
  const [list, setList] = useState(() => P.listProjects())
  const { doc, commit, undo, redo, reset, canUndo, canRedo } = useHistory(M.docOf(first.doc))
  const [gid, setGid] = useState(() => M.docOf(first.doc).diagrams[0]?.id)
  const [selected, setSelected] = useState(null)
  const [view, setView] = useState('design')
  const [zoom, setZoom] = useState(1)
  const [full, setFull] = useState(false)
  const [status, setStatus] = useState('')
  const [examplesOpen, setExamplesOpen] = useState(false)
  const [reqList, setReqList] = useState(() => reqProjects())
  const scroller = useRef(null)
  const svgRef = useRef(null)
  const openRef = useRef(null)
  const docSvgs = useRef({})
  const [size, setSize] = useState({ w: 900, h: 600 })
  const openLab = useOpenLab()

  const g = doc.diagrams.find(x => x.id === gid) || doc.diagrams[0]
  const req = useMemo(() => loadRequirements(doc.reqProjectId), [doc.reqProjectId, reqList]) // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => requirementItems(req), [req])
  const checks = useMemo(() => checkDesign(doc, req), [doc, req])
  const tr = useMemo(() => trace(doc, req), [doc, req])
  const warned = useMemo(() => new Set(checks.filter(c => c.level === 'warn' && c.gid === g?.id && c.node).map(c => c.node)), [checks, g])
  const warns = checks.filter(c => c.level === 'warn').length

  // Saved a moment after each change; the project takes the design's title.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        P.saveProject(projectId, doc)
        const title = String(doc.title || '').trim()
        if (title && P.listProjects().find(p => p.id === projectId)?.name !== title) P.renameProject(projectId, title)
        setList(P.listProjects())
      } catch { setStatus('Browser storage is full: this design isn’t being saved. Use Save to keep it as a file.') }
    }, 300)
    return () => clearTimeout(t)
  }, [doc, projectId])
  useEffect(() => { if (!status) return undefined; const t = setTimeout(() => setStatus(''), 6000); return () => clearTimeout(t) }, [status])

  // The canvas fills the space it is given.
  useEffect(() => {
    const el = scroller.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [view, full])

  const open = (id, next) => {
    setProjectId(id); P.setCurrentProject(id); reset(next); setList(P.listProjects())
    setGid(next.diagrams[0]?.id); setSelected(null); setView('design')
  }
  const switchTo = id => open(id, M.docOf(P.loadProject(id)))
  const newProject = (name, next) => open(P.createProject(name, next), M.docOf(next))
  const removeProject = () => {
    if (!window.confirm(`Delete “${list.find(p => p.id === projectId)?.name}”? This can’t be undone.`)) return
    P.deleteProject(projectId)
    const rest = P.listProjects()
    if (rest.length) switchTo(rest[0].id)
    else newProject('My design', M.emptyDoc())
  }
  // The example opens with Requirements Studio's example as its requirements.
  const EXAMPLES = {
    pinecrest: { req: 'Example: Pinecrest lending system', makeReq: exampleRequirements, name: 'Example: Pinecrest design', make: exampleDesign },
    quality: { req: 'Example: Quality Lab', makeReq: qualityLabDoc, name: 'Example: Quality Lab design', make: qualityLabDesign },
  }
  const openExample = key => {
    const x = EXAMPLES[key]
    setExamplesOpen(false)
    let reqId = reqProjects().find(p => p.name === x.req)?.id
    if (!reqId) reqId = createReqProject(x.req, x.makeReq())
    setReqList(reqProjects())
    newProject(x.name, { ...x.make(), reqProjectId: reqId })
  }
  const linkTo = reqId => {
    const r = loadRequirements(reqId)
    commit({ ...doc, reqProjectId: reqId, title: doc.title || String(r?.header?.title || '').trim() })
  }
  // ?req=<id> opens the design built to that Requirements Studio project, or starts one.
  useEntryLink('uml-studio', search => {
    const q = new URLSearchParams(search)
    const reqId = q.get('req')
    if (!reqId) return
    setReqList(reqProjects())
    const mine = P.listProjects().find(p => P.loadProject(p.id)?.reqProjectId === reqId)
    if (mine) { switchTo(mine.id); return }
    const r = loadRequirements(reqId)
    const title = String(r?.header?.title || '').trim()
    newProject(title ? `${title}: design` : 'New design', { ...M.emptyDoc(), title, reqProjectId: reqId })
  })

  const openFile = async file => {
    try {
      const data = JSON.parse(await file.text())
      if (!Array.isArray(data?.diagrams)) throw new Error('This isn’t a UML Studio file.')
      newProject(data.title || file.name.replace(/\.json$/i, ''), M.docOf(data))
    } catch (e) { setStatus(e.message) }
  }

  const select = useCallback(s => setSelected(s), [])
  const addNode = (stereo, label) => {
    const base = g.kind === 'class' ? (stereo === 'interface' ? 'NewInterface' : stereo === 'enumeration' ? 'NewEnum' : 'NewClass') : `New ${label.toLowerCase()}`
    const taken = new Set(g.nodes.map(n => n.name))
    let name = base
    for (let i = 2; taken.has(name); i++) name = g.kind === 'class' ? `${base}${i}` : `${base} ${i}`
    const r = M.addNode(doc, g.id, { stereo, name })
    commit(r.doc)
    setSelected({ type: 'node', id: r.id })
  }
  const connect = (from, to) => {
    const r = M.addEdge(doc, g.id, from, to)
    commit(r.doc)
    setSelected({ type: 'edge', id: r.id })
  }
  const minSize = { w: size.w / zoom, h: size.h / zoom }
  const fit = () => {
    const b = bounds(rectsOf(g), { w: 0, h: 0 })
    setZoom(Math.max(0.25, Math.min(2, (size.w - 8) / b.w, (size.h - 8) / b.h)))
  }
  // Opening a diagram larger than the space shows all of it.
  useEffect(() => {
    if (!g || size.w < 50) return
    const b = bounds(rectsOf(g), { w: 0, h: 0 })
    setZoom(b.w > size.w || b.h > size.h ? Math.max(0.33, Math.min((size.w - 8) / b.w, (size.h - 8) / b.h)) : 1)
  }, [g?.id, projectId, size.w > 50]) // eslint-disable-line react-hooks/exhaustive-deps
  const step = dir => setZoom(z => (dir > 0 ? ZOOMS.find(v => v > z + 0.01) ?? z : [...ZOOMS].reverse().find(v => v < z - 0.01) ?? z))

  useEffect(() => {
    const onKey = e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)
      if (e.key === 'Escape' && full) setFull(false)
      if (typing) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected && view === 'design') {
        e.preventDefault()
        commit(selected.type === 'node' ? M.removeNode(doc, g.id, selected.id) : M.removeEdge(doc, g.id, selected.id))
        setSelected(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, selected, view, doc, g, commit, full])

  const md = useMemo(() => designMarkdown(doc, req), [doc, req])
  const word = async () => {
    try {
      const images = {}
      for (const d of doc.diagrams) {
        const svg = docSvgs.current[d.id]
        if (!svg || !d.nodes.length) continue
        const blob = await svgToPngBlob(svg)
        const bmp = { data: new Uint8Array(await blob.arrayBuffer()), width: svg.viewBox.baseVal.width, height: svg.viewBox.baseVal.height }
        images[`diagram-${d.id}.png`] = bmp
      }
      downloadBlob(await markdownToDocx(designMarkdown(doc, req, { images: true }), images, { title: `${M.docTitle(doc)}: Design` }), `${safeName(M.docTitle(doc))}-design.docx`)
    } catch (e) { setStatus(`Word export failed: ${e.message}`) }
  }

  // In the document, each diagram's Mermaid block shows as the drawing itself.
  const docComponents = {
    pre: ({ children }) => {
      const code = Array.isArray(children) ? children[0] : children
      if (!/language-mermaid/.test(code?.props?.className || '')) return <pre>{children}</pre>
      const text = String(code.props.children ?? '').trim()
      const d = doc.diagrams.find(x => x.nodes.length && diagramMermaid(x).trim() === text)
      if (!d) return <pre>{children}</pre>
      return (
        <figure className="us-docfig">
          <Canvas g={d} selected={null} onSelect={() => {}} onMove={() => {}} onConnect={() => {}} zoom={1} minSize={{ w: 0, h: 0 }} svgRef={{ set current(el) { if (el) docSvgs.current[d.id] = el }, get current() { return docSvgs.current[d.id] } }} />
          <details><summary>Mermaid</summary><pre>{children}</pre></details>
        </figure>
      )
    },
  }

  const [firstType, firstLabel] = ADD[g?.kind ?? 'class'][0]
  const linked = reqList.find(p => p.id === doc.reqProjectId)
  return (
    <DesignStudioFrame className={`us-root${full ? ' is-full' : ''}`}>
      <nav className="us-side" aria-label="Design">
        <div className="us-brand">
          <span className="us-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>UML Studio<small>Design what you’ll build</small></span>
        </div>
        <div className="us-proj">
          <select aria-label="Design" value={projectId} onChange={e => switchTo(e.target.value)}>
            {list.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button type="button" className="us-icon" aria-label="New design" title="New design" onClick={() => newProject('Untitled design', M.emptyDoc())}><Plus size={15} /></button>
          <button type="button" className="us-icon is-danger" aria-label="Delete this design" title="Delete this design" onClick={removeProject}><Trash2 size={14} /></button>
        </div>
        <label className="us-title"><span>Title</span>
          <input aria-label="Design title" placeholder="What are you designing?" value={doc.title} onChange={e => commit({ ...doc, title: e.target.value })} />
        </label>

        <div className="us-side-head">Diagrams</div>
        <ol className="us-diagrams">
          {doc.diagrams.map(d => (
            <li key={d.id}>
              <button type="button" aria-current={d.id === g?.id && view === 'design' ? 'page' : undefined} onClick={() => { setGid(d.id); setSelected(null); setView('design') }}>
                {d.kind === 'class' ? <Boxes size={15} /> : <LayoutGrid size={15} />}
                <span>{d.name || 'Untitled'}<small>{d.kind === 'class' ? 'Class diagram' : 'Component diagram'} · {d.nodes.length}</small></span>
              </button>
            </li>
          ))}
        </ol>
        <div className="us-side-add">
          <button type="button" className="us-mini" onClick={() => { const next = M.addDiagram(doc, 'class'); commit(next); setGid(next.diagrams.at(-1).id); setView('design') }}><Plus size={12} /> Class diagram</button>
          <button type="button" className="us-mini" onClick={() => { const next = M.addDiagram(doc, 'component'); commit(next); setGid(next.diagrams.at(-1).id); setView('design') }}><Plus size={12} /> Component diagram</button>
        </div>

        <div className="us-side-head">Built to</div>
        <div className="us-req">
          <select aria-label="Requirements project" value={doc.reqProjectId} onFocus={() => setReqList(reqProjects())} onChange={e => linkTo(e.target.value)}>
            <option value="">No requirements linked</option>
            {reqList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {linked
            ? <button type="button" className="us-mini" onClick={() => openLab('requirements-studio', `?project=${doc.reqProjectId}`)}><ClipboardList size={12} /> Open in Requirements Studio</button>
            : <p className="us-hint">Link the Requirements Studio project this design is built to. Each element can then say which story or requirement it serves.</p>}
        </div>
        {tr.rows.length > 0 && (
          <ul className="us-trace" aria-label="Requirements served">
            {tr.rows.map(r => (
              <li key={r.id} className={r.by.length ? 'is-served' : /must/i.test(r.priority) ? 'is-gap' : ''} title={`${r.text}${r.by.length ? `\nServed by ${r.by.join(', ')}` : '\nNothing serves this yet'}`}>
                <i /><b>{r.id}</b><span>{r.text}</span>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="us-work">
        <header className="us-top oc-header-gradient">
          <div className="us-views" role="tablist" aria-label="View">
            <button type="button" role="tab" aria-selected={view === 'design'} onClick={() => setView('design')}><PenTool size={14} /> Design</button>
            <button type="button" role="tab" aria-selected={view === 'doc'} onClick={() => setView('doc')}><FileText size={14} /> Document</button>
            <button type="button" role="tab" aria-selected={view === 'checks'} onClick={() => setView('checks')}><CircleCheck size={14} /> Checks{warns > 0 && <em>{warns}</em>}</button>
            <button type="button" role="tab" aria-selected={view === 'guide'} onClick={() => setView('guide')}><BookOpen size={14} /> Guide</button>
          </div>
          <span className="us-status" role="status">{status}</span>
          <button type="button" className="us-icon" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}><Undo2 size={16} /></button>
          <button type="button" className="us-icon" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!canRedo} onClick={redo}><Redo2 size={16} /></button>
          <button type="button" className="us-btn" title="Save this design as a file" onClick={() => downloadText(JSON.stringify(doc, null, 2), `${safeName(M.docTitle(doc))}.uml.json`, 'application/json')}><FileJson size={14} /> Save</button>
          <button type="button" className="us-btn" title="Open a UML Studio file as a new design" onClick={() => openRef.current?.click()}><FolderOpen size={14} /> Open</button>
          <input ref={openRef} type="file" accept=".json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
          <span className="us-menu">
            <button type="button" className="us-btn" aria-expanded={examplesOpen} title="Open a finished design, with its requirements" onClick={() => setExamplesOpen(o => !o)}><Sparkles size={14} /> Example</button>
            {examplesOpen && (
              <div className="us-menu-pop" role="menu">
                <button type="button" role="menuitem" onClick={() => openExample('pinecrest')}>Pinecrest library: a lending system</button>
                <button type="button" role="menuitem" onClick={() => openExample('quality')}>Quality Lab: tracking machined parts</button>
              </div>
            )}
          </span>
        </header>

        {view === 'design' && g && (
          <div className="us-design">
            <div className="us-stage">
              <div className="us-tools">
                {ADD[g.kind].map(([stereo, label, Icon]) => <button key={label} type="button" className="us-btn" onClick={() => addNode(stereo, label)}><Icon size={14} /> {label}</button>)}
                <span className="us-sep" />
                <button type="button" className="us-btn" title="Arrange tidily: parents above children" onClick={() => commit(M.updateDiagram(doc, g.id, autoLayout))}><LayoutGrid size={14} /> Tidy</button>
                <span className="us-grow" />
                <button type="button" className="us-icon" aria-label="Zoom out" onClick={() => step(-1)}><ZoomOut size={15} /></button>
                <button type="button" className="us-btn us-pct" title="Back to 100%" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
                <button type="button" className="us-icon" aria-label="Zoom in" onClick={() => step(1)}><ZoomIn size={15} /></button>
                <button type="button" className="us-btn" title="Fit the diagram to the space" onClick={fit}>Fit</button>
                <button type="button" className="us-icon" aria-pressed={full} aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Back (Esc)' : 'Full screen: give the diagram the whole window'} onClick={() => setFull(f => !f)}>{full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
                <button type="button" className="us-btn" onClick={() => downloadBlob(svgBlob(svgRef.current), `${safeName(g.name)}.svg`)}>SVG</button>
                <button type="button" className="us-btn" onClick={async () => downloadBlob(await svgToPngBlob(svgRef.current), `${safeName(g.name)}.png`)}><ImageDown size={14} /> PNG</button>
              </div>
              <div className="us-scroll" ref={scroller}>
                <Canvas g={g} selected={selected} onSelect={select} zoom={zoom} warned={warned} svgRef={svgRef} minSize={minSize}
                  onMove={(id, x, y) => commit(M.updateNode(doc, g.id, id, { x, y }))} onConnect={connect} />
                {!g.nodes.length && (
                  <div className="studio-start">
                    <Boxes size={28} aria-hidden="true" />
                    <b>{g.kind === 'class' ? 'What does your app track?' : 'What are the separate parts of the system?'}</b>
                    <span>{g.kind === 'class' ? 'Start with a noun from your requirements, like Book or Member.' : 'Start with a service or application, then connect it to the parts it uses.'}</span>
                    <button type="button" onClick={() => addNode(firstType, firstLabel)}><Plus size={16} /> Add first {g.kind}</button>
                  </div>
                )}
              </div>
            </div>
            <Panel doc={doc} g={g} selected={selected} onSelect={select} onChange={commit} items={items} checks={checks} />
          </div>
        )}

        {view === 'doc' && (
          <div className="us-page">
            <div className="us-doc-tools">
              <button type="button" className="us-btn" onClick={() => navigator.clipboard?.writeText(md).then(() => setStatus('Copied the Markdown.'))}><Copy size={14} /> Copy</button>
              <button type="button" className="us-btn" onClick={() => downloadText(md, `${safeName(M.docTitle(doc))}-design.md`)}><Download size={14} /> Markdown</button>
              <button type="button" className="us-btn" onClick={word}><FileText size={14} /> Word</button>
            </div>
            <article className="us-paper"><Md components={docComponents}>{md}</Md></article>
          </div>
        )}

        {view === 'checks' && (
          <div className="us-page">
            <h1 className="us-h1">Checks</h1>
            <p className="us-lead">What a reviewer would raise. Fix the warnings; consider the tips. Click one to go to it.</p>
            {!checks.length && <p className="us-ok">Nothing to raise.</p>}
            <ul className="us-checklist">
              {checks.map((c, i) => {
                const d = doc.diagrams.find(x => x.id === c.gid)
                return (
                  <li key={i} className={`is-${c.level}`}>
                    <button type="button" disabled={!d} onClick={() => { setGid(d.id); setSelected(c.node ? { type: 'node', id: c.node } : c.edge ? { type: 'edge', id: c.edge } : null); setView('design') }}>
                      <b>{c.level === 'warn' ? 'Fix' : 'Tip'}</b><span>{c.message}</span>{d && <small>{d.name}</small>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {view === 'guide' && (
          <div className="us-page us-guide">
            <nav className="us-toc" aria-label="Guide contents">
              {GUIDE.map((s, i) => <button key={i} type="button" onClick={() => document.getElementById(`us-g${i}`)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })}>{s.title}</button>)}
            </nav>
            <article className="us-paper">
              {GUIDE.map((s, i) => <section key={i} id={`us-g${i}`}><h2>{s.title}</h2><Md>{s.body}</Md></section>)}
            </article>
          </div>
        )}
      </div>
    </DesignStudioFrame>
  )
}
