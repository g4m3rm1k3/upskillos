// The Docs tab: the design document (docs.js), edited in the app with the same pieces as the
// app's other Markdown editors (Monaco, the shared Markdown toolbar, a react-markdown preview).
// It is saved with the design. Generated parts sit between "auto" markers and "Refresh from
// design" rewrites only those; the preview draws the document's images live from the design.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import { Download, FileText, FolderDown, RefreshCw, RotateCcw } from 'lucide-react'
import MarkdownToolbar from '../../components/markdown-toolbar/MarkdownToolbar.jsx'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import Diagram from './Diagram.jsx'
import DepDiagram from './DepDiagram.jsx'
import { arrange } from './layout.js'
import { designDoc, docImages, docTitle, refreshDoc, stripMarkers } from './docs.js'
import { downloadText, safeFileName } from './exportPng.js'

// The document's image links, drawn from the design instead of from files.
function useLiveImages(design, details) {
  return useMemo(() => {
    const images = docImages(design)
    const map = { [images.draft]: { design } }
    if (images.finalDesign) map[images.final] = { design: arrange(images.finalDesign, { details }) }
    for (const sheets of Object.values(images.deps)) for (const sh of sheets) map[sh.path] = { table: sh.table, title: sh.title }
    return map
  }, [design, details])
}

function LiveImage({ src, alt, live, details }) {
  const item = live[src]
  if (!item) return <span className="ss-docs-missing">[image: {alt || src}]</span>
  return (
    <span className="ss-docs-img" title={`${src} (drawn from the design; the Docs zip has it as a PNG)`}>
      {item.table ? <DepDiagram table={item.table} title={item.title} /> : <Diagram design={item.design} interactive={false} details={details} pad={16} />}
    </span>
  )
}

export default function DocsView({ design, commit, commitTyping, details, onExportZip }) {
  const C = useThemeColors()
  const [text, setText] = useState(design.doc ?? '')
  const [editorKey, setEditorKey] = useState(0)
  const [mode, setMode] = useState('split')
  const [title, setTitle] = useState('Database')
  const editorRef = useRef(null)
  const latest = useRef(design)
  latest.current = design
  const committed = useRef(design.doc ?? '')

  // Undo, Open, or another tab changed the saved document: show that one.
  useEffect(() => {
    const saved = design.doc ?? ''
    if (saved !== committed.current) {
      committed.current = saved
      setText(saved)
      setEditorKey(k => k + 1)
    }
  }, [design.doc])

  // Typing is saved into the design a moment after it stops.
  useEffect(() => {
    if (text === committed.current) return
    const id = setTimeout(() => {
      committed.current = text
      commitTyping({ ...latest.current, doc: text })
    }, 400)
    return () => clearTimeout(id)
  }, [text, commitTyping])

  // Leaving the tab mid-burst still saves the last keystrokes.
  const textRef = useRef(text)
  textRef.current = text
  useEffect(() => () => {
    if (textRef.current !== committed.current) commitTyping({ ...latest.current, doc: textRef.current })
  }, [commitTyping])

  function replaceAll(next) {
    committed.current = next
    setText(next)
    setEditorKey(k => k + 1)
    commit({ ...latest.current, doc: next })
  }

  const shown = useDeferredValue(text)
  const live = useLiveImages(design, details)
  const outOfDate = useMemo(() => !!shown && refreshDoc(shown, design) !== shown, [shown, design])

  const insert = btn => {
    const ed = editorRef.current
    if (!ed) return
    if (btn.plain != null) ed.trigger('keyboard', 'type', { text: btn.plain })
    else if (btn.snippet) ed.trigger('keyboard', 'editor.action.insertSnippet', { snippet: btn.snippet })
    ed.focus()
  }

  if (!design.doc) {
    return (
      <div className="ss-docs-start">
        <FileText size={28} />
        <h2>Database requirements and design document</h2>
        <p>
          Starts from a template with everything the design can answer already written: the tables, keys, relationships, types,
          the rules your constraints enforce, the normalization proof, and the ERDs. The rest (stakeholders, requirements,
          decisions) is left for you to fill in here. It is saved with the design, and “Refresh from design” keeps the generated parts current.
        </p>
        <label className="ss-prop"><span>Project name</span>
          <input className="ss-in" value={title} onChange={e => setTitle(e.target.value)} />
        </label>
        <button type="button" className="ss-btn ss-primary" disabled={!design.tables.length} onClick={() => replaceAll(designDoc(design, { title: title.trim() || 'Database' }))}>
          <FileText size={14} /> Start the document
        </button>
        {!design.tables.length && <p className="ss-hint">Add a table first.</p>}
      </div>
    )
  }

  return (
    <div className="ss-docs">
      <div className="ss-pane-bar">
        <div className="ss-tabs-inline" role="tablist" aria-label="Docs view">
          {[['edit', 'Edit'], ['split', 'Split'], ['preview', 'Preview']].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id} className={mode === id ? 'is-on' : ''} onClick={() => setMode(id)}>{label}</button>
          ))}
        </div>
        <button type="button" className={`ss-btn-sm${outOfDate ? ' ss-primary' : ''}`} onClick={() => replaceAll(refreshDoc(text, design))}
          title="Rewrite the generated parts (between the auto markers) from the design; your own writing is kept">
          <RefreshCw size={13} /> Refresh from design
        </button>
        {outOfDate && <span className="ss-hint">The design has changed since the generated parts were written.</span>}
        <span className="ss-sep" />
        <button type="button" className="ss-btn-sm" onClick={() => downloadText(stripMarkers(text), `${safeFileName(docTitle(text))}_database_design.md`, 'text/markdown')}><Download size={13} /> .md</button>
        <button type="button" className="ss-btn-sm" onClick={() => onExportZip(text)} title="The document with its images as PNGs, schema.sql, the seed scripts and the design file"><FolderDown size={13} /> Zip with images</button>
        <span className="ss-sep" />
        <button type="button" className="ss-btn-sm ss-danger" onClick={() => {
          if (window.confirm('Replace the whole document with a fresh template? Everything you wrote is lost (Undo brings it back).')) replaceAll(designDoc(design, { title: docTitle(text) }))
        }}><RotateCcw size={13} /> Start over</button>
      </div>
      <div className={`ss-docs-body is-${mode}`}>
        {mode !== 'preview' && (
          <div className="ss-docs-edit">
            <MarkdownToolbar onInsert={insert} />
            <div className="ss-docs-monaco">
              <Editor key={editorKey} defaultValue={text} language="markdown" theme={C.isDark ? 'vs-dark' : 'vs'}
                onChange={v => setText(v ?? '')} onMount={ed => { editorRef.current = ed }}
                options={{ fontSize: 13, minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false, automaticLayout: true, padding: { top: 10, bottom: 10 } }} />
            </div>
          </div>
        )}
        {mode !== 'edit' && (
          <article className="ss-docs-preview">
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}
              components={{ img: ({ src, alt }) => <LiveImage src={src} alt={alt} live={live} details={details} /> }}>
              {shown}
            </ReactMarkdown>
          </article>
        )}
      </div>
    </div>
  )
}
