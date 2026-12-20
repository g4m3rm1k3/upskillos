// Schema Studio: a database design tool. Draw tables with crow's-foot relationships, edit them in
// the properties panel, give each column its functional dependency, and see which tables need
// normalizing. SQL goes out (and is tested in a real SQLite) and comes in (run by SQLite, then
// read back). PNGs of the diagram and of every 3NF table. Plan: docs/plans/schema-studio-plan.md
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Download, FileJson, FolderOpen, Image as ImageIcon, LayoutGrid, Minus, Plus, Redo2, Sparkles,
  Undo2, Upload, FilePlus2, Images,
} from 'lucide-react'
import { createDatabase, introspectSchema, runSqlScript } from '../db-shared/dbEngine.js'
import Diagram, { CARD_W } from './Diagram.jsx'
import PropertiesPanel from './PropertiesPanel.jsx'
import { applySplit, designFromSchema, designSql, emptyDesign, newColumn, newTable, splitTable, uniqueTableName, updateTable } from './model.js'
import { downloadBlob, downloadPngZip, downloadText, safeFileName, svgToPngBlob } from './exportPng.js'
import './studio.css'

const STORAGE_KEY = 'upskillos.schema-studio.v1'

function loadDesign() {
  try {
    const d = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (d && Array.isArray(d.tables)) return d
  } catch { /* nothing saved */ }
  return emptyDesign()
}

function exampleDesign() {
  const t = newTable('enrolment', 60, 60)
  const c = (name, extra) => newColumn(name, extra)
  t.columns = [
    c('student_id', { type: 'TEXT', pk: true, notNull: true }),
    c('student_name', { dependsOn: ['student_id'] }),
    c('course_code', { type: 'TEXT', pk: true, notNull: true }),
    c('course_title', { dependsOn: ['course_code'] }),
    c('lecturer_id', { dependsOn: ['course_code'] }),
    c('lecturer_name', { dependsOn: ['lecturer_id'] }),
    c('enrol_date', { type: 'DATE' }),
  ]
  t.rows = [
    ['S1', 'Ana', 'CS101', 'Intro CS', 'L1', 'Dr Lee', '2024-01-10'],
    ['S1', 'Ana', 'MATH201', 'Linear Algebra', 'L2', 'Dr Kim', '2024-01-11'],
    ['S2', 'Ben', 'CS101', 'Intro CS', 'L1', 'Dr Lee', '2024-01-10'],
  ]
  return { tables: [t] }
}

// Tables in rows of three, each row as tall as its tallest table.
function autoLayout(design) {
  const perRow = 3
  let y = 40
  const tables = []
  for (let i = 0; i < design.tables.length; i += perRow) {
    const row = design.tables.slice(i, i + perRow)
    row.forEach((t, j) => tables.push({ ...t, x: 40 + j * (CARD_W + 90), y }))
    y += Math.max(...row.map(t => 34 + t.columns.length * 24 + 8)) + 70
  }
  return { ...design, tables }
}

// Undo history. Edits within a short burst (typing a name) count as one step.
function useHistory(initial) {
  const [state, setState] = useState({ past: [], present: initial, future: [] })
  const last = useRef(0)
  const commit = useCallback((next, { merge = true } = {}) => {
    const now = Date.now()
    const burst = merge && now - last.current < 700
    last.current = now
    setState(s => (next === s.present ? s : {
      past: burst && s.past.length ? s.past : [...s.past.slice(-99), s.present],
      present: next,
      future: [],
    }))
  }, [])
  // A change shown live but not yet a step (a drag in progress).
  const preview = useCallback(next => setState(s => ({ ...s, present: next })), [])
  const undo = useCallback(() => setState(s => (s.past.length ? { past: s.past.slice(0, -1), present: s.past.at(-1), future: [s.present, ...s.future] } : s)), [])
  const redo = useCallback(() => setState(s => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)), [])
  return { design: state.present, commit, preview, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 }
}

function SqlPanel({ design, onImport }) {
  const [tab, setTab] = useState('sql')
  const [withRows, setWithRows] = useState(true)
  const [test, setTest] = useState(null)
  const [paste, setPaste] = useState('')
  const [importMsg, setImportMsg] = useState(null)
  const sql = designSql(design, { withRows })
  useEffect(() => setTest(null), [sql])

  async function runTest() {
    const db = await createDatabase()
    const r = runSqlScript(db, sql)
    db.close()
    setTest(r.ok ? { ok: true, text: `SQLite ran all ${r.statementsRun} statements without an error.` } : { ok: false, text: `${r.error}\n\nIn: ${r.failedSql}` })
  }

  async function runImport(text, mode) {
    const db = await createDatabase()
    const r = runSqlScript(db, text)
    if (!r.ok) { setImportMsg({ ok: false, text: `SQLite stopped: ${r.error}\n\nIn: ${r.failedSql}` }); db.close(); return }
    const schema = introspectSchema(db)
    db.close()
    if (!schema.tables.length) { setImportMsg({ ok: false, text: 'The script ran but made no tables. It needs CREATE TABLE statements.' }); return }
    onImport(designFromSchema(schema), mode)
    setImportMsg({ ok: true, text: `Built ${schema.tables.length} table${schema.tables.length === 1 ? '' : 's'} from the script. Set each column’s “Decided by (FD)” to check normal forms: SQL doesn’t record them.` })
  }

  return (
    <div className="ss-bottom">
      <div className="ss-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'sql'} className={tab === 'sql' ? 'is-on' : ''} onClick={() => setTab('sql')}>SQL schema</button>
        <button type="button" role="tab" aria-selected={tab === 'import'} className={tab === 'import' ? 'is-on' : ''} onClick={() => setTab('import')}>Import SQL</button>
      </div>
      {tab === 'sql' ? (
        <div className="ss-bottom-body">
          <div className="ss-bottom-bar">
            <label className="ss-flag"><input type="checkbox" checked={withRows} onChange={e => setWithRows(e.target.checked)} /> Include sample rows as INSERTs</label>
            <button type="button" className="ss-btn-sm" onClick={runTest}>Test in SQLite</button>
            <button type="button" className="ss-btn-sm" onClick={() => navigator.clipboard?.writeText(sql)}>Copy</button>
            <button type="button" className="ss-btn-sm" onClick={() => downloadText(sql, 'schema.sql', 'application/sql')}><Download size={13} /> Download .sql</button>
            {test && <span className={test.ok ? 'ss-ok' : 'ss-bad'}>{test.ok ? '✓ ' : '✗ '}{test.text.split('\n')[0]}</span>}
          </div>
          {test && !test.ok && <pre className="ss-err">{test.text}</pre>}
          <pre className="ss-code">{sql}</pre>
        </div>
      ) : (
        <div className="ss-bottom-body">
          <div className="ss-bottom-bar">
            <label className="ss-btn-sm ss-file"><Upload size={13} /> Upload .sql
              <input type="file" accept=".sql,.txt,text/plain" onChange={async e => { const f = e.target.files?.[0]; if (f) setPaste(await f.text()); e.target.value = '' }} />
            </label>
            <button type="button" className="ss-btn-sm ss-primary" disabled={!paste.trim()} onClick={() => runImport(paste, 'replace')}>Replace design</button>
            <button type="button" className="ss-btn-sm" disabled={!paste.trim()} onClick={() => runImport(paste, 'add')}>Add to design</button>
            {importMsg && <span className={importMsg.ok ? 'ss-ok' : 'ss-bad'}>{importMsg.text.split('\n')[0]}</span>}
          </div>
          {importMsg && !importMsg.ok && <pre className="ss-err">{importMsg.text}</pre>}
          <textarea className="ss-code ss-paste" value={paste} onChange={e => setPaste(e.target.value)} spellCheck={false}
            placeholder={'Paste CREATE TABLE statements here, or upload a .sql file.\n\nCREATE TABLE customer (\n  customer_id INTEGER PRIMARY KEY,\n  email TEXT NOT NULL UNIQUE\n);'} />
        </div>
      )}
    </div>
  )
}

// Rendered off-screen only while exporting: each sheet is a static diagram to turn into a PNG.
function ExportSheets({ sheets, onReady }) {
  const refs = useRef([])
  useLayoutEffect(() => { onReady(refs.current.slice(0, sheets.length)) }, [sheets, onReady])
  return (
    <div className="ss-offscreen" aria-hidden="true">
      {sheets.map((s, i) => <Diagram key={s.name} design={s.design} interactive={false} pad={24} svgRef={el => { refs.current[i] = el }} />)}
    </div>
  )
}

const atOrigin = t => ({ ...t, x: 0, y: 0 })

export default function SchemaStudio() {
  const { design, commit, preview, undo, redo, canUndo, canRedo } = useHistory(loadDesign())
  const [sel, setSel] = useState({ table: null, column: null })
  const [zoom, setZoom] = useState(1)
  const [exportJob, setExportJob] = useState(null)
  const [status, setStatus] = useState('')
  const dragBase = useRef(null)
  const openRef = useRef(null)

  useEffect(() => {
    const id = setTimeout(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(design)), 300)
    return () => clearTimeout(id)
  }, [design])

  useEffect(() => {
    const onKey = e => {
      if (!(e.ctrlKey || e.metaKey) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
      if (e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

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

  function addTable() {
    const name = uniqueTableName(design, 'new_table')
    const n = design.tables.length
    const t = newTable(name, 40 + (n % 3) * (CARD_W + 90), 40 + Math.floor(n / 3) * 260)
    commit({ ...design, tables: [...design.tables, t] }, { merge: false })
    setSel({ table: t.id, column: null })
  }

  function onImport(imported, mode) {
    if (mode === 'replace') { commit(imported, { merge: false }); setSel({ table: null, column: null }); return }
    const taken = new Set(design.tables.map(t => t.name))
    const offsetY = design.tables.length ? Math.max(...design.tables.map(t => t.y + 34 + t.columns.length * 24)) + 80 : 0
    commit({ ...design, tables: [...design.tables, ...imported.tables.filter(t => !taken.has(t.name)).map(t => ({ ...t, y: t.y + offsetY }))] }, { merge: false })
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
        { name: '00_3NF_diagram', design: autoLayout(full) },
        ...parts.map(p => ({ name: p.name, design: { tables: [atOrigin(p)] } })),
      ],
    })
  }
  const onSheetsReady = useCallback(async svgs => {
    const job = exportJob
    if (!job) return
    try {
      if (job.kind === 'diagram') {
        downloadBlob(await svgToPngBlob(svgs[0]), 'diagram.png')
        setStatus('Saved diagram.png')
      } else {
        const entries = []
        for (let i = 0; i < svgs.length; i++) entries.push({ name: `${safeFileName(job.sheets[i].name)}.png`, blob: await svgToPngBlob(svgs[i]) })
        await downloadPngZip(entries, 'tables_3NF.zip')
        setStatus(`Saved tables_3NF.zip: the 3NF diagram and ${entries.length - 1} table PNGs`)
      }
    } catch (err) {
      setStatus(`Export failed: ${err?.message || err}`)
    } finally {
      setExportJob(null)
    }
  }, [exportJob])

  async function openJson(file) {
    try {
      const d = JSON.parse(await file.text())
      if (!Array.isArray(d.tables)) throw new Error('not a Schema Studio design')
      commit(d, { merge: false })
      setSel({ table: null, column: null })
    } catch (err) {
      setStatus(`Couldn’t open ${file.name}: ${err.message}`)
    }
  }

  return (
    <div className="ss-root">
      <div className="ss-toolbar" role="toolbar" aria-label="Schema Studio">
        <button type="button" className="ss-btn ss-primary" onClick={addTable}><Plus size={14} /> Add table</button>
        <span className="ss-sep" />
        <button type="button" className="ss-btn" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)"><Undo2 size={14} /></button>
        <button type="button" className="ss-btn" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)"><Redo2 size={14} /></button>
        <button type="button" className="ss-btn" onClick={() => commit(autoLayout(design), { merge: false })} disabled={!design.tables.length}><LayoutGrid size={14} /> Arrange</button>
        <span className="ss-sep" />
        <button type="button" className="ss-btn" onClick={() => setZoom(z => Math.max(0.4, +(z - 0.1).toFixed(1)))} aria-label="Zoom out"><Minus size={14} /></button>
        <span className="ss-zoom">{Math.round(zoom * 100)}%</span>
        <button type="button" className="ss-btn" onClick={() => setZoom(z => Math.min(2, +(z + 0.1).toFixed(1)))} aria-label="Zoom in"><Plus size={14} /></button>
        <span className="ss-sep" />
        <button type="button" className="ss-btn" onClick={exportDiagram} disabled={!design.tables.length}><ImageIcon size={14} /> Diagram PNG</button>
        <button type="button" className="ss-btn" onClick={export3nf} disabled={!design.tables.length} title="A zip: the whole design in 3NF, and one PNG per 3NF table"><Images size={14} /> 3NF table PNGs</button>
        <span className="ss-sep" />
        <button type="button" className="ss-btn" onClick={() => downloadText(JSON.stringify(design, null, 2), 'design.schema.json', 'application/json')}><FileJson size={14} /> Save</button>
        <button type="button" className="ss-btn" onClick={() => openRef.current?.click()}><FolderOpen size={14} /> Open</button>
        <input ref={openRef} type="file" accept=".json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) openJson(f); e.target.value = '' }} />
        <button type="button" className="ss-btn" onClick={() => { commit(exampleDesign(), { merge: false }); setSel({ table: null, column: null }) }}><Sparkles size={14} /> Example</button>
        <button type="button" className="ss-btn" onClick={() => { if (!design.tables.length || window.confirm('Start a new, empty design? (Undo brings this one back.)')) { commit(emptyDesign(), { merge: false }); setSel({ table: null, column: null }) } }}><FilePlus2 size={14} /> New</button>
        {status && <span className="ss-status" role="status">{status}</span>}
      </div>

      <div className="ss-main">
        <div className="ss-canvas">
          <Diagram design={design} selectedTableId={sel.table} selectedColumnId={sel.column} onSelect={onSelect} onMove={onMove} zoom={zoom} minSize={{ w: 1200, h: 800 }} />
        </div>
        <PropertiesPanel design={design} selectedTableId={sel.table} selectedColumnId={sel.column} commit={commit} onSelect={onSelect} />
      </div>

      <SqlPanel design={design} onImport={onImport} />
      {exportJob && <ExportSheets sheets={exportJob.sheets} onReady={onSheetsReady} />}
    </div>
  )
}
