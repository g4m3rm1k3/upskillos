// Quality Lab: track what you make with control charts and capability studies, and learn why
// each figure means what it means. Studies live in IndexedDB (store.js); the model is model.js;
// every statistic is in engine/spc.js (checked against SciPy/statsmodels in spc.test.js); the
// plain-language readings are in analysis.js; the lessons are lessons.md.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, BarChart3, BookOpen, ClipboardList, Download, FilePlus2, FolderOpen, Gauge, LayoutGrid, MessageSquareText, Redo2, Settings2, Trash2, Undo2, Upload,
} from 'lucide-react'
import * as M from './model.js'
import { analyse } from './analysis.js'
import { TEMPLATES, fromTemplate } from './templates.js'
import { deleteStudy, lastStudyId, listStudies, loadStudy, saveStudy } from './store.js'
import Overview from './Overview.jsx'
import Entry from './Entry.jsx'
import ChartView from './ChartView.jsx'
import CapabilityView from './CapabilityView.jsx'
import Setup from './Setup.jsx'
import ImportView from './ImportView.jsx'
import Learn, { LESSONS } from './Learn.jsx'
import { useEntryLink } from '../../utils/entryLinks.js'
import DesignStudioFrame from '../DesignStudioFrame.jsx'
import './lab.css'

const VIEWS = [
  ['overview', 'Overview', LayoutGrid, 'Every characteristic, worst first'],
  ['entry', 'Enter readings', ClipboardList, 'Type a sample as you measure'],
  ['chart', 'Control chart', Activity, 'Has anything changed?'],
  ['capability', 'Capability', BarChart3, 'Can it stay in tolerance?'],
  ['setup', 'Setup', Settings2, 'Item, sample size, characteristics'],
  ['import', 'Import', Upload, 'CSV from a CMM or spreadsheet'],
  ['learn', 'Learn', BookOpen, 'Lessons with worked examples'],
]
const EXPLAIN = 'upskillos.quality-lab.explain'

function useHistory() {
  const [h, setH] = useState({ past: [], present: null, future: [] })
  const last = useRef(0)
  const commit = useCallback(next => {
    const now = Date.now()
    const burst = now - last.current < 800
    last.current = now
    setH(x => ({ past: burst && x.past.length ? x.past : [...x.past.slice(-60), x.present].filter(Boolean), present: next, future: [] }))
  }, [])
  const reset = useCallback(next => setH({ past: [], present: next, future: [] }), [])
  const undo = useCallback(() => setH(x => (x.past.length ? { past: x.past.slice(0, -1), present: x.past.at(-1), future: [x.present, ...x.future] } : x)), [])
  const redo = useCallback(() => setH(x => (x.future.length ? { past: [...x.past, x.present], present: x.future[0], future: x.future.slice(1) } : x)), [])
  return { study: h.present, commit, reset, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 }
}

function Mark() {
  return (
    <svg className="ql-mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" />
      <path d="M6 13H34M6 27H34" className="ql-mark-lim" />
      <path d="M6 20H34" className="ql-mark-cl" />
      <polyline points="7,22 12,17 17,21 22,18 27,23 32,11" className="ql-mark-line" />
      <circle cx="32" cy="11" r="2.6" className="ql-mark-dot" />
    </svg>
  )
}

export default function QualityLab() {
  const { study, commit, reset, undo, redo, canUndo, canRedo } = useHistory()
  const [studies, setStudies] = useState([])
  const [ready, setReady] = useState(false)
  const [view, setView] = useState('overview')
  const [itemId, setItemId] = useState(null)
  const [charId, setCharId] = useState(null)
  const [lesson, setLesson] = useState(0)
  const [showNew, setShowNew] = useState(false)
  const [explain, setExplain] = useState(() => { try { return localStorage.getItem(EXPLAIN) !== 'off' } catch { return true } })
  const [msg, setMsg] = useState('')
  const fileRef = useRef(null)
  const mainRef = useRef(null)

  const refresh = useCallback(async () => setStudies(await listStudies()), [])
  const open = useCallback((s, v) => {
    reset(s)
    setItemId(s.items[0]?.id ?? null)
    setCharId(s.items[0]?.characteristics[0]?.id ?? null)
    if (v) setView(v)
    setShowNew(false)
  }, [reset])

  useEffect(() => {
    let live = true
    ;(async () => {
      const list = await listStudies()
      if (!live) return
      setStudies(list)
      const id = lastStudyId()
      const s = (id && (await loadStudy(id))) || (list[0] && (await loadStudy(list[0].id)))
      if (live && s) open(s)
      if (live) setReady(true)
    })()
    return () => { live = false }
  }, [open])

  // Save shortly after each change.
  useEffect(() => {
    if (!study) return
    const t = setTimeout(() => { saveStudy(study).then(refresh) }, 350)
    return () => clearTimeout(t)
  }, [study, refresh])

  useEffect(() => { try { localStorage.setItem(EXPLAIN, explain ? 'on' : 'off') } catch { /* fine */ } }, [explain])
  useEffect(() => {
    const key = e => {
      if (!(e.ctrlKey || e.metaKey) || e.target.closest?.('input, textarea, select')) return
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [undo, redo])

  const item = study ? (M.itemOf(study, itemId) ?? study.items[0] ?? null) : null
  const char = item ? (item.characteristics.find(c => c.id === charId) ?? item.characteristics[0] ?? null) : null
  const statuses = useMemo(() => (item ? Object.fromEntries(item.characteristics.map(c => [c.id, analyse(study, item, c).status])) : {}), [study, item])

  const create = async (key, v) => {
    const s = fromTemplate(key)
    await saveStudy(s)
    await refresh()
    open(s, v ?? (key === 'blank' ? 'setup' : 'overview'))
  }
  const tryLesson = async t => {
    const existing = t.template !== 'blank' && studies.find(x => x.template === t.template && x.name === `${TEMPLATES[t.template].label}: example`)
    const s = existing ? await loadStudy(existing.id) : fromTemplate(t.template)
    if (!existing) { await saveStudy(s); await refresh() }
    open(s, t.view)
    if (t.char) {
      for (const it of s.items) {
        const c = it.characteristics.find(x => x.name === t.char)
        if (c) { setItemId(it.id); setCharId(c.id) }
      }
    }
  }
  useEntryLink('quality-lab', search => {
    const q = new URLSearchParams(search)
    const n = Number(q.get('lesson'))
    if (n >= 1 && n <= LESSONS.length) { setLesson(n - 1); setView('learn') }
    const t = q.get('template')
    if (t && TEMPLATES[t]) create(t, q.get('view') || undefined)
  })

  const switchStudy = async id => { const s = await loadStudy(id); if (s) open(s) }
  const remove = async () => {
    if (!study || !window.confirm(`Delete the study “${study.name}” and all its readings? Save it as a file first if you may want it back.`)) return
    await deleteStudy(study.id)
    const list = await listStudies()
    setStudies(list)
    if (list[0]) switchStudy(list[0].id)
    else { reset(null); setShowNew(true) }
  }
  const saveFile = () => {
    const blob = new Blob([M.toFile(study)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${study.name.replace(/[^\w.-]+/g, '-')}.quality.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const openFile = async file => {
    try {
      const s = M.fromFile(await file.text())
      await saveStudy(s); await refresh(); open(s, 'overview')
      setMsg(`Opened “${s.name}”.`)
    } catch (e) { setMsg(e.message) }
  }
  const openChart = id => {
    if (study) for (const it of study.items) if (it.characteristics.some(c => c.id === id)) setItemId(it.id)
    setCharId(id); setView('chart')
  }
  const needsChar = view === 'chart' || view === 'capability'
  const showing = `${view}|${study?.id}|${needsChar ? charId : ''}|${showNew}|${lesson}`
  useEffect(() => { mainRef.current?.scrollTo?.({ top: 0 }) }, [showing])
  const welcome = ready && (!study || showNew)

  return (
    <DesignStudioFrame className="ql-root">
      <aside className="ql-side">
        <div className="ql-brand"><Mark /><div>Quality Lab<small>Control charts and capability</small></div></div>
        <div className="ql-study">
          <select value={study?.id ?? ''} onChange={e => switchStudy(e.target.value)} aria-label="Study" disabled={!studies.length}>
            {!study && <option value="">No study open</option>}
            {studies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {study && <input className="ql-study-name" value={study.name} aria-label="Study name" onChange={e => commit({ ...study, name: e.target.value })} />}
          <div className="ql-study-btns">
            <button type="button" className="ql-icon" title="New study" aria-label="New study" onClick={() => setShowNew(true)}><FilePlus2 size={16} /></button>
            <button type="button" className="ql-icon" title="Open a study file" aria-label="Open a study file" onClick={() => fileRef.current?.click()}><FolderOpen size={16} /></button>
            <button type="button" className="ql-icon" title="Save as a file" aria-label="Save as a file" disabled={!study} onClick={saveFile}><Download size={16} /></button>
            <button type="button" className="ql-icon is-danger" title="Delete this study" aria-label="Delete this study" disabled={!study} onClick={remove}><Trash2 size={16} /></button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
          </div>
        </div>
        <nav className="ql-nav" aria-label="Screens">
          {VIEWS.map(([k, label, Icon, hint]) => (
            <button type="button" key={k} aria-current={view === k && !welcome ? 'page' : undefined} disabled={!study && k !== 'learn'} onClick={() => { setView(k); setShowNew(false) }} title={hint}>
              <Icon size={16} /> <span>{label}</span>
            </button>
          ))}
        </nav>
        {item && (
          <div className="ql-items">
            {study.items.length > 1 && (
              <select value={item.id} onChange={e => { setItemId(e.target.value); setCharId(null) }} aria-label="Item">
                {study.items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            )}
            <p className="ql-side-h">{study.items.length > 1 ? 'Characteristics' : item.name}{item.number ? <small> · {item.number}</small> : null}</p>
            <ul>
              {item.characteristics.map(c => (
                <li key={c.id}>
                  <button type="button" aria-current={c.id === char?.id && needsChar ? 'true' : undefined} onClick={() => { setCharId(c.id); if (!needsChar) setView('chart') }}>
                    <i className={`ql-dot is-${statuses[c.id]}`} aria-label={statuses[c.id]} />
                    <span className="ql-side-balloon">{c.balloon}</span>
                    <span className="ql-side-name">{c.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="ql-side-note"><Gauge size={14} /> Studies are kept in this browser. Save as a file to back one up or share it.</p>
      </aside>

      <main className="ql-main" ref={mainRef}>
        <header className="ql-top">
          <div className="ql-crumb">
            {welcome ? <span>Welcome</span> : (
              <>
                <span>{study?.name ?? 'Quality Lab'}</span>
                {view !== 'learn' && item && <><b>›</b><span>{item.name}</span></>}
                {needsChar && char && <><b>›</b><span>{char.balloon} {char.name}</span></>}
                <b>›</b><span className="is-view">{VIEWS.find(v => v[0] === view)?.[1]}</span>
              </>
            )}
          </div>
          <div className="ql-top-tools">
            {msg && <span className="ql-msg" role="status">{msg}</span>}
            <button type="button" className="ql-icon" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!canUndo} onClick={undo}><Undo2 size={16} /></button>
            <button type="button" className="ql-icon" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!canRedo} onClick={redo}><Redo2 size={16} /></button>
            <button type="button" className="ql-btn ql-explain-toggle" aria-pressed={explain} onClick={() => setExplain(!explain)} title="Read the results in plain sentences"><MessageSquareText size={15} /> Explain</button>
          </div>
        </header>

        {!ready ? <div className="ql-page"><p className="ql-muted">Opening…</p></div>
          : showNew || (welcome && view !== 'learn') ? <Welcome hasStudy={!!study} onCreate={create} onLearn={() => { setShowNew(false); setView('learn') }} onCancel={study ? () => setShowNew(false) : null} />
          : view === 'learn' ? <Learn index={lesson} setIndex={setLesson} onTry={tryLesson} />
          : !item ? <div className="ql-page"><div className="ql-empty">This study has no items. Add one in Setup.</div></div>
          : view === 'overview' ? <Overview study={study} openChart={openChart} />
          : view === 'entry' ? <Entry study={study} item={item} commit={commit} openChart={openChart} />
          : view === 'setup' ? <Setup study={study} item={item} commit={commit} />
          : view === 'import' ? <ImportView study={study} item={item} commit={commit} done={() => setView('overview')} />
          : !char ? <div className="ql-page"><div className="ql-empty">This item has no characteristics yet. Add them in Setup.</div></div>
          : view === 'chart' ? <ChartView key={char.id} study={study} item={item} char={char} commit={commit} explain={explain} />
          : <CapabilityView study={study} item={item} char={char} explain={explain} openChart={() => setView('chart')} />}
      </main>
    </DesignStudioFrame>
  )
}

function Welcome({ hasStudy, onCreate, onLearn, onCancel }) {
  return (
    <div className="ql-page ql-welcome">
      <p className="ql-eyebrow">Quality Lab</p>
      <h1>Know when your process changes, and whether it can hold the tolerance.</h1>
      <p className="ql-lede">Enter or import measurements of what you make. The lab draws control charts that show when something changed, works out capability (Cp, Cpk, Pp, Ppk) with honest confidence intervals, puts every characteristic on one overview with the worst first, and explains each result in plain sentences. The same methods Minitab and JMP use, checked against an independent calculation.</p>
      <div className="ql-welcome-actions">
        <button type="button" className="ql-btn is-primary" onClick={onLearn}><BookOpen size={15} /> Start with lesson 1</button>
        {onCancel && <button type="button" className="ql-btn" onClick={onCancel}>Back to my study</button>}
      </div>
      <h3 className="ql-h3">{hasStudy ? 'New study from a template' : 'Or start a study'}</h3>
      <div className="ql-templates">
        {Object.entries(TEMPLATES).map(([k, t]) => (
          <button type="button" key={k} className={`ql-template is-${k}`} onClick={() => onCreate(k)}>
            <b>{t.label}</b>
            <p>{t.blurb}</p>
            {t.teaches && <small>Shows: {t.teaches}</small>}
          </button>
        ))}
      </div>
    </div>
  )
}
