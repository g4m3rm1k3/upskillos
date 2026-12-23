// Statistics Workbench: one data table and the analyses open on it, linked the way JMP links them:
// select rows anywhere (a bar, a point, a box dragged round points, the table) and every view shows
// them; exclude rows and every analysis recalculates without them. Distribution and Fit Y by X are
// the workbench's own (analyze.js); every Data Bench tool opens here too, on the same table. The
// table goes to the Spreadsheet Lab through the Bench's handoff. Lessons are lessons.md, read with
// the Quality Lab's reader. The plan is docs/plans/statistics-workbench-plan.md.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChart3, BookOpen, ChevronDown, ClipboardPaste, Download, Eraser, EyeOff, FlipVertical2, FolderOpen, MessageSquareText, Redo2, ScatterChart, Sheet, Table2, Undo2, Wrench, X,
} from 'lucide-react'
import * as M from './model.js'
import { DATASETS, dataset } from './datasets.js'
import Table from './Table.jsx'
import { DistributionWindow, FitWindow, ToolWindow } from './Views.jsx'
import { GROUPS, TOOLS, tool as benchTool } from '../statistics-lab/bench/tools.js'
import { fromCsv, toCsvText } from '../statistics-lab/bench/table.js'
import { writeHandoff } from '../statistics-lab/bench/handoff.js'
import { LessonReader, parseLessons } from '../quality-lab/Learn.jsx'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import { useEntryLink } from '../../utils/entryLinks.js'
import DesignStudioFrame from '../DesignStudioFrame.jsx'
import lessonText from './lessons.md?raw'
import '../quality-lab/lab.css'
import './workbench.css'

export const LESSONS = parseLessons(lessonText)
const STORE = 'upskillos.stats-workbench.v1'
const EXPLAIN = 'upskillos.stats-workbench.explain'

const fresh = id => { const d = dataset(id); return M.workspace(d.make(), d.id) }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE))
    if (s?.table?.columns && Array.isArray(s.table.rows)) return { selected: [], excluded: [], windows: [], ...s }
  } catch { /* start fresh */ }
  return withStarters(fresh('caps'))
}
/** A first look at a data set: its own starting windows, or the distribution of its first measured
 *  column and one comparison. */
function withStarters(ws) {
  let next = ws
  const own = DATASETS.find(d => d.id === ws.source)?.starters
  if (own) { for (const [type, opts] of [...own].reverse()) next = M.openWindow(next, type, opts).ws; return next }
  const fit = M.defaultsFor(ws.table, 'fit')
  if (fit.y !== fit.x) next = M.openWindow(next, 'fit', fit).ws
  next = M.openWindow(next, 'distribution', M.defaultsFor(ws.table, 'distribution')).ws
  return next
}

/** Undo history for the table, row exclusions and windows. Selection changes replace the present
 *  without a step of their own: undo is for what you changed, not for what you looked at. */
function useHistory() {
  const [h, setH] = useState(() => ({ past: [], present: load(), future: [] }))
  const commit = useCallback((next, undoable = true) => setH(x => (undoable
    ? { past: [...x.past.slice(-60), x.present], present: next, future: [] }
    : { ...x, present: next })), [])
  const undo = useCallback(() => setH(x => (x.past.length ? { past: x.past.slice(0, -1), present: x.past.at(-1), future: [x.present, ...x.future] } : x)), [])
  const redo = useCallback(() => setH(x => (x.future.length ? { past: [...x.past, x.present], present: x.future[0], future: x.future.slice(1) } : x)), [])
  return { ws: h.present, commit, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 }
}

function Mark() {
  return (
    <svg className="ql-mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" />
      <path d="M7 31V22h5v9M14 31V14h5v17M21 31V18h5v13" className="wb-mark-bars" />
      <circle cx="30" cy="12" r="2.2" className="ql-mark-dot" /><circle cx="33" cy="19" r="2.2" className="ql-mark-dot" /><circle cx="27" cy="17" r="2.2" className="ql-mark-dot" />
    </svg>
  )
}

const TYPE = { distribution: ['Distribution', BarChart3], fit: ['Fit Y by X', ScatterChart], tool: ['Data Bench tool', Wrench] }
const titleOf = w => (w.type === 'distribution' ? `Distribution of ${w.opts.col}`
  : w.type === 'fit' ? `${w.opts.y} by ${w.opts.x}`
  : benchTool(w.opts.tool).label)

const describeTry = t => {
  const d = dataset(t.data)
  const what = t.open === 'distribution' ? `the distribution of ${t.col}` : t.open === 'fit' ? `${t.y} by ${t.x}` : t.open === 'tool' ? benchTool(t.tool).label : 'the table'
  return `Load ${d.label} and open ${what}. It replaces the table you have open, so send yours to the Spreadsheet Lab or save it as CSV first if you want to keep it.`
}

export default function StatsWorkbench() {
  const { ws, commit, undo, redo, canUndo, canRedo } = useHistory()
  const [view, setView] = useState('work')
  const [lesson, setLesson] = useState(0)
  const [explain, setExplain] = useState(() => { try { return localStorage.getItem(EXPLAIN) !== 'off' } catch { return true } })
  const [msg, setMsg] = useState('')
  const [paste, setPaste] = useState(null)
  const [openGroup, setOpenGroup] = useState(null)
  const fileRef = useRef(null)
  const panesRef = useRef(null)
  const openLab = useOpenLab()

  useEffect(() => {
    const t = setTimeout(() => {
      try { localStorage.setItem(STORE, JSON.stringify({ ...ws, selected: [] })) } catch { setMsg('This table is too large to keep in the browser between visits: save it as CSV.') }
    }, 400)
    return () => clearTimeout(t)
  }, [ws])
  useEffect(() => { try { localStorage.setItem(EXPLAIN, explain ? 'on' : 'off') } catch { /* fine */ } }, [explain])
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(''), 6000); return () => clearTimeout(t) }, [msg])
  useEffect(() => {
    const key = e => {
      if (e.target.closest?.('input, textarea, select')) return
      if (e.key === 'Escape' && ws.selected.length) commit(M.clearSelection(ws), false)
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [ws, commit, undo, redo])

  const onSelect = useCallback((rows, mode) => commit(M.select(ws, rows, mode), false), [ws, commit])
  const open = (type, opts) => {
    const { ws: next } = M.openWindow(ws, type, opts ?? M.defaultsFor(ws.table, type))
    commit(next)
    setView('work')
    panesRef.current?.scrollTo?.({ top: 0, behavior: 'smooth' }) // the new window is the first
  }
  const replaceWith = (table, source, note) => {
    commit(withStarters(M.replaceTable({ ...ws, windows: [] }, table, source)))
    setView('work')
    if (note) setMsg(note)
  }
  const loadData = id => { const d = dataset(id); replaceWith(d.make(), d.id, `Loaded ${d.label}.`) }
  const openFile = async file => {
    const r = fromCsv(await file.text(), file.name.replace(/\.[^.]+$/, ''))
    if (r.error) setMsg(r.error)
    else replaceWith(r.table, 'file', `Opened ${file.name}: ${r.table.rows.length} rows, ${r.table.columns.length} columns.`)
  }
  const applyPaste = () => {
    const text = paste.includes('\t') ? paste.split('\n').map(l => l.split('\t').map(c => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n') : paste
    const r = fromCsv(text, 'pasted data')
    if (r.error) { setMsg(r.error); return }
    setPaste(null)
    replaceWith(r.table, 'paste', `Pasted ${r.table.rows.length} rows, ${r.table.columns.length} columns.`)
  }
  const saveCsv = () => {
    const blob = new Blob([toCsvText(ws.table)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(ws.table.name || 'data').replace(/[^\w.-]+/g, '-')}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const toSheet = () => {
    const live = M.liveTable(ws)
    writeHandoff(live, [], 'Statistics Workbench')
    openLab('spreadsheet-lab', `?from=statistics-bench&at=${Date.now()}`).catch(e => setMsg(e.message))
    setMsg(`Sent ${live.rows.length} rows to the Spreadsheet Lab${ws.excluded.length ? ` (the ${ws.excluded.length} excluded rows stay here)` : ''}.`)
  }
  const tryLesson = t => {
    const d = dataset(t.data)
    let next = M.workspace(d.make(), d.id)
    if (t.open === 'distribution') next = M.openWindow(next, 'distribution', { col: t.col }).ws
    if (t.open === 'fit') next = M.openWindow(next, 'fit', { y: t.y, x: t.x, xAsNominal: t.nominal === 'yes' }).ws
    if (t.open === 'tool') next = M.openWindow(next, 'tool', { tool: t.tool, o: M.toolStart(next.table, benchTool(t.tool)) }).ws
    commit(next)
    setView('work')
  }
  useEntryLink('stats-workbench', search => {
    const n = Number(new URLSearchParams(search).get('lesson'))
    if (n >= 1 && n <= LESSONS.length) { setLesson(n - 1); setView('learn') }
  })

  const toolsBy = useMemo(() => Object.fromEntries(GROUPS.map(g => [g, TOOLS.filter(t => t.group === g)])), [])
  const n = ws.table.rows.length
  const hasSel = ws.selected.length > 0
  return (
    <DesignStudioFrame className="ql-root wb-root">
      <aside className="ql-side">
        <div className="ql-brand"><Mark /><div>Statistics Workbench<small>Explore, compare, model</small></div></div>
        <section className="wb-data" aria-label="Data">
          <p className="ql-side-h">Data</p>
          <select value={DATASETS.some(d => d.id === ws.source) ? ws.source : ''} onChange={e => e.target.value && loadData(e.target.value)} aria-label="Data set">
            {!DATASETS.some(d => d.id === ws.source) && <option value="">{ws.table.name || 'My data'}</option>}
            {DATASETS.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
          {DATASETS.find(d => d.id === ws.source)?.about && <p className="wb-about">{dataset(ws.source).about}</p>}
          <div className="wb-data-btns">
            <button type="button" className="ql-btn" onClick={() => fileRef.current?.click()}><FolderOpen size={15} /> Open CSV</button>
            <button type="button" className="ql-btn" onClick={() => { setPaste(''); setView('work') }}><ClipboardPaste size={15} /> Paste</button>
            <button type="button" className="ql-btn" onClick={saveCsv}><Download size={15} /> Save CSV</button>
            <button type="button" className="ql-btn" onClick={toSheet} title="Open the rows in use in the Spreadsheet Lab"><Sheet size={15} /> To spreadsheet</button>
            <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv" hidden onChange={e => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
          </div>
        </section>
        <nav className="ql-nav wb-analyze" aria-label="Analyses">
          <p className="ql-side-h">Analyze</p>
          <button type="button" onClick={() => open('distribution')} title="One column: its shape, centre and spread"><BarChart3 size={16} /> <span>Distribution</span></button>
          <button type="button" onClick={() => open('fit')} title="One column against another: regression, group comparison or a contingency table"><ScatterChart size={16} /> <span>Fit Y by X</span></button>
          <p className="ql-side-h wb-tools-h">Data Bench tools</p>
          {GROUPS.map(g => (
            <div key={g} className="wb-group">
              <button type="button" className="wb-group-h" aria-expanded={openGroup === g} onClick={() => setOpenGroup(openGroup === g ? null : g)}>
                <ChevronDown size={14} className="wb-chev" /> <span>{g}</span><small>{toolsBy[g].length}</small>
              </button>
              {openGroup === g && (
                <ul>{toolsBy[g].map(t => <li key={t.id}><button type="button" onClick={() => open('tool', { tool: t.id, o: M.toolStart(ws.table, t) })} title={t.blurb}>{t.label}</button></li>)}</ul>
              )}
            </div>
          ))}
          <p className="ql-side-h wb-tools-h">Learn</p>
          <button type="button" aria-current={view === 'learn' ? 'page' : undefined} onClick={() => setView(view === 'learn' ? 'work' : 'learn')}><BookOpen size={16} /> <span>Lessons</span></button>
        </nav>
        <p className="ql-side-note"><Table2 size={14} /> The table is kept in this browser. Save it as CSV to keep a copy.</p>
      </aside>
      <main className="ql-main wb-main">
        <header className="ql-top">
          <div className="ql-crumb">
            <span>{ws.table.name || 'My data'}</span><b>›</b>
            <span className="is-view">{view === 'learn' ? 'Lessons' : `${n} rows · ${ws.table.columns.length} columns`}</span>
          </div>
          <div className="ql-top-tools">
            {msg && <span className="ql-msg" role="status">{msg}</span>}
            {view === 'work' && (
              <div className="wb-rowstate" role="group" aria-label="Row states">
                <span className={hasSel ? 'wb-selcount is-on' : 'wb-selcount'}>{ws.selected.length} selected</span>
                <button type="button" className="ql-icon" title="Clear the selection (Esc)" aria-label="Clear the selection" disabled={!hasSel} onClick={() => commit(M.clearSelection(ws), false)}><Eraser size={16} /></button>
                <button type="button" className="ql-icon" title="Invert the selection" aria-label="Invert the selection" onClick={() => commit(M.invertSelection(ws), false)}><FlipVertical2 size={16} /></button>
                <button type="button" className="ql-btn" title="Leave the selected rows out of every analysis" disabled={!hasSel} onClick={() => commit(M.excludeSelected(ws))}><EyeOff size={15} /> Exclude</button>
                <button type="button" className="ql-btn" title="Bring every excluded row back" disabled={!ws.excluded.length} onClick={() => commit(M.includeAll(ws))}>Include all{ws.excluded.length ? ` (${ws.excluded.length})` : ''}</button>
              </div>
            )}
            <button type="button" className="ql-icon" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!canUndo} onClick={undo}><Undo2 size={16} /></button>
            <button type="button" className="ql-icon" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!canRedo} onClick={redo}><Redo2 size={16} /></button>
            <button type="button" className="ql-btn ql-explain-toggle" aria-pressed={explain} onClick={() => setExplain(!explain)} title="Read the results in plain sentences"><MessageSquareText size={15} /> Explain</button>
          </div>
        </header>
        {view === 'learn'
          ? <div className="wb-learn"><LessonReader lessons={LESSONS} index={lesson} setIndex={setLesson} onTry={tryLesson} describeTry={describeTry} /></div>
          : (
            <div className="wb-work">
              <section className="wb-table-pane" aria-label="Data table">
                <Table ws={ws} onSelect={onSelect}
                  onCell={(row, col, v) => commit(M.setCell(ws, row, col, v))}
                  onMatch={(col, row) => commit(M.selectMatching(ws, col, row), false)} />
                <p className="wb-hint">Click a row number to select it; Shift for a range, Ctrl to add one. Alt-click a cell to select every row with that value. Double-click a cell to edit it.</p>
              </section>
              <section className="wb-windows" aria-label="Analyses" ref={panesRef}>
                {paste !== null && (
                  <div className="ql-card wb-paste">
                    <h3 className="ql-h3">Paste a table</h3>
                    <p className="ql-muted">Copy cells from a spreadsheet, or CSV text, with the column names in the first row.</p>
                    <textarea rows={8} value={paste} onChange={e => setPaste(e.target.value)} aria-label="Table to paste" autoFocus />
                    <div className="wb-paste-btns">
                      <button type="button" className="ql-btn is-primary" disabled={!paste.trim()} onClick={applyPaste}>Use this table</button>
                      <button type="button" className="ql-btn" onClick={() => setPaste(null)}>Cancel</button>
                    </div>
                  </div>
                )}
                {!ws.windows.length && paste === null && (
                  <div className="ql-empty wb-empty">
                    <b>No analyses open.</b>
                    <p>Pick one under Analyze, or start with these:</p>
                    <div className="wb-empty-btns">
                      <button type="button" className="ql-btn is-primary" onClick={() => open('distribution')}><BarChart3 size={15} /> Distribution</button>
                      <button type="button" className="ql-btn" onClick={() => open('fit')}><ScatterChart size={15} /> Fit Y by X</button>
                    </div>
                  </div>
                )}
                {ws.windows.map(w => {
                  const [kind, Icon] = TYPE[w.type]
                  const setOpts = opts => commit(M.updateWindow(ws, w.id, opts))
                  return (
                    <article key={w.id} className="wb-win" aria-label={titleOf(w)}>
                      <header className="wb-win-h">
                        <Icon size={16} aria-hidden="true" />
                        <div><small>{kind}</small><h2>{titleOf(w)}</h2></div>
                        <button type="button" className="ql-icon" title="Close this analysis" aria-label={`Close ${titleOf(w)}`} onClick={() => commit(M.closeWindow(ws, w.id))}><X size={16} /></button>
                      </header>
                      {w.type === 'distribution' && <DistributionWindow w={w} ws={ws} setOpts={setOpts} onSelect={onSelect} explain={explain} />}
                      {w.type === 'fit' && <FitWindow w={w} ws={ws} setOpts={setOpts} onSelect={onSelect} explain={explain} />}
                      {w.type === 'tool' && <ToolWindow w={w} ws={ws} setOpts={setOpts} />}
                    </article>
                  )
                })}
              </section>
            </div>
          )}
      </main>
    </DesignStudioFrame>
  )
}
