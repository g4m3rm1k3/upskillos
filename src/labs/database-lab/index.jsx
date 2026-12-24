// Database Design Lab: seven sprints, each a guided walk from what a business says to a
// database that enforces it (guided/GuidedSprint.jsx, content in curriculum/guided/).
// This file holds the lab's frame (sprint list, skill mastery, progress) and its one
// in-browser SQLite database, which the stages reach through the `db` object below.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FileText, Link2, Network, RotateCcw } from 'lucide-react'
import { handSchemaToStudio } from '../db-shared/schemaHandoff.js'
import { useEntryLink } from '../../utils/entryLinks.js'
import { useOpenLab } from '../../components/desktop/useOpenLab.js'
import { documentLink } from '../schema-studio/lessons.js'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import { GUIDED_SPRINTS, getGuidedSprint } from './curriculum/guided/index.js'
import { createDatabase, introspectSchema, runQuery, runSqlScript } from '../db-shared/dbEngine.js'
import { SKILLS, clearProgress, loadProgress, saveProgress } from './storage.js'
import GuidedSprint from './guided/GuidedSprint.jsx'
import './lab.css'

// The lab's database, as the stages use it. Every call waits for the last reset to finish,
// so a click that arrives while the database is being rebuilt runs on the new one.
export function useLabDatabase() {
  const dbRef = useRef(null)
  const pending = useRef(Promise.resolve())
  const [schema, setSchema] = useState({ tables: [], relationships: [] })

  const refresh = useCallback(() => {
    if (dbRef.current) setSchema(introspectSchema(dbRef.current))
  }, [])

  const db = useMemo(() => ({
    reset(sql) {
      const job = pending.current.then(async () => {
        const next = await createDatabase()
        try { dbRef.current?.close() } catch { /* already closed */ }
        dbRef.current = next
        const res = runSqlScript(next, sql || '')
        refresh()
        return res
      })
      pending.current = job.catch(() => {})
      return job
    },
    async run(sql) {
      await pending.current
      if (!dbRef.current) return null
      const res = runSqlScript(dbRef.current, sql)
      refresh()
      return res
    },
    async query(sql, params) {
      await pending.current
      return dbRef.current ? runQuery(dbRef.current, sql, params) : null
    },
    handle: () => dbRef.current,
  }), [refresh])

  useEffect(() => () => {
    try { dbRef.current?.close() } catch { /* already closed */ }
    dbRef.current = null
  }, [])

  return { db, schema }
}

export default function DatabaseDesignLab() {
  const colors = useThemeColors()
  const isDark = Boolean(colors?.isDark)
  const [store, setStore] = useState(loadProgress)
  const [restarts, setRestarts] = useState(0)
  const { db, schema } = useLabDatabase()
  const mainRef = useRef(null)

  const sprint = getGuidedSprint(store.currentSprintId)
  const sprintIndex = GUIDED_SPRINTS.findIndex(s => s.id === sprint.id)
  const nextSprint = GUIDED_SPRINTS[sprintIndex + 1] || null
  const sprintState = store.sprints[sprint.id] || {}

  useEffect(() => { saveProgress(store) }, [store])

  const patchSprint = useCallback((id, patch) => {
    setStore(prev => ({ ...prev, sprints: { ...prev.sprints, [id]: { ...(prev.sprints[id] || {}), ...patch } } }))
  }, [])

  function selectSprint(id) {
    setStore(prev => ({ ...prev, currentSprintId: id }))
    mainRef.current?.scrollTo?.({ top: 0 })
  }

  function restartSprint() {
    if (!window.confirm(`Restart Sprint ${sprint.number}? Your answers in this sprint will be cleared.`)) return
    patchSprint(sprint.id, { guided: {}, completed: false, rescued: false })
    setRestarts(n => n + 1)
  }

  // A link to a sprint and stage (#/lab/database-lab?sprint=3&stage=5) opens it; a stage not yet
  // reached opens the furthest one reached instead, so a link never skips the work before it.
  // Opened from a section of Schema Studio's document: a way back to it (null when opened any other way).
  const [returnTo, setReturnTo] = useState(null)
  const openLab = useOpenLab()
  useEntryLink('database-lab', search => {
    const q = new URLSearchParams(search)
    setReturnTo(q.get('from') === 'schema-studio' && q.get('sec') ? q.get('sec') : null)
    const target = GUIDED_SPRINTS.find(s => String(s.number) === q.get('sprint'))
    if (!target) return
    const stage = Math.max(0, (Number(q.get('stage')) || 1) - 1)
    setStore(prev => {
      const g = prev.sprints[target.id]?.guided || {}
      return { ...prev, currentSprintId: target.id, sprints: { ...prev.sprints, [target.id]: { ...(prev.sprints[target.id] || {}), guided: { ...g, current: Math.min(stage, g.reached || 0) } } } }
    })
    setRestarts(n => n + 1)
  })
  const [copied, setCopied] = useState(false)
  // The tables built so far, opened as a new Schema Studio project: its diagram, normal-form checks
  // and design document pick up where the sprint leaves off.
  function openInSchemaStudio() {
    const search = handSchemaToStudio(schema, { name: `Database Lab · Sprint ${sprint.number}: ${sprint.title}`, sprint: sprint.number, stage: (sprintState.guided?.current ?? 0) + 1 })
    if (search) openLab('schema-studio', search)
  }

  function copyLink() {
    const stage = (sprintState.guided?.current || 0) + 1
    const url = `${window.location.origin}${window.location.pathname}#/lab/database-lab?sprint=${sprint.number}&stage=${stage}`
    navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }, () => window.prompt('Copy this link:', url))
  }

  // Done without help proves a sprint's skills; done after "Show me the answer" leaves them to prove later.
  function completeSprint() {
    setStore(prev => {
      const rescued = Boolean(prev.sprints[sprint.id]?.rescued)
      const mastery = { ...prev.mastery }
      for (const sk of sprint.skills || []) {
        if (!rescued) mastery[sk] = 'proven'
        else if (mastery[sk] !== 'proven') mastery[sk] = 'debt'
      }
      return { ...prev, mastery, sprints: { ...prev.sprints, [sprint.id]: { ...(prev.sprints[sprint.id] || {}), completed: true } } }
    })
  }

  const completedCount = GUIDED_SPRINTS.filter(s => store.sprints[s.id]?.completed).length

  return (
    <div className={`db-lab ${isDark ? 'db-dark' : ''}`} style={{ '--sprint-accent': sprint.accent }}>
      <aside className="db-sidebar" aria-label="Database Design Sprints">
        <div className="db-brand">
          <div className="db-brand-badge" aria-hidden="true">🗄️</div>
          <div>
            <strong>Database Design Lab</strong>
            <small>Requirements → tables → SQL</small>
          </div>
        </div>

        <div className="db-mastery-box">
          <div className="db-mastery-top">
            <span>Skills</span>
            <strong>{completedCount} / {GUIDED_SPRINTS.length} sprints</strong>
          </div>
          <div className="db-skill-pills">
            {SKILLS.map(sk => {
              const st = store.mastery[sk.id] || 'untested'
              return (
                <span key={sk.id} className={`db-skill-pill ${st}`} title={`${sk.label}: ${st === 'proven' ? 'completed without showing the answer' : st === 'debt' ? 'done with the answer shown: prove it on a later sprint' : 'not tested yet'}`}>
                  {sk.short}{st === 'proven' ? ' ✓' : st === 'debt' ? ' !' : ''}
                </span>
              )
            })}
          </div>
        </div>

        <nav className="db-sprint-nav">
          <div className="db-nav-label">Sprints</div>
          {GUIDED_SPRINTS.map(s => {
            const st = store.sprints[s.id] || {}
            const active = s.id === sprint.id
            const cls = ['db-sprint-btn', active ? 'active' : '', st.completed ? (st.rescued ? 'rescued' : 'done') : ''].filter(Boolean).join(' ')
            return (
              <button key={s.id} type="button" className={cls} aria-current={active ? 'page' : undefined} onClick={() => selectSprint(s.id)}>
                <span className="db-sprint-num">{st.completed ? '✓' : s.number}</span>
                <span className="db-sprint-meta">
                  <strong>{s.title}</strong>
                  <span>{s.subtitle}</span>
                </span>
              </button>
            )
          })}
        </nav>

        <div className="db-sidebar-foot">
          <button type="button" className="db-btn-ghost" style={{ width: '100%', justifyContent: 'center' }} onClick={() => { if (!window.confirm('Reset all progress? Every sprint’s answers and every skill will be cleared.')) return; setStore(clearProgress()); setRestarts(n => n + 1) }}>
            <RotateCcw size={13} /> Reset all progress
          </button>
        </div>
      </aside>

      <main className="db-main" ref={mainRef}>
        <header className="db-topbar">
          <div className="db-crumb">
            <span className="db-crumb-dot" />
            <span>Sprint {sprint.number}</span>
            <span>/</span>
            <strong>{sprint.title}</strong>
          </div>
          <div className="db-topbar-actions">
            {returnTo && (
              <button type="button" className="db-btn-ghost" title={`Back to section ${returnTo} of your design document in Schema Studio`} onClick={() => openLab('schema-studio', documentLink(returnTo))}>
                <FileText size={14} /> Back to your document ({returnTo})
              </button>
            )}
            {schema.tables.length > 0 && (
              <button type="button" className="db-btn-ghost" title="Open the tables you have built as a new Schema Studio project: diagram, normal forms and design document" onClick={openInSchemaStudio}>
                <Network size={14} /> Open in Schema Studio
              </button>
            )}
            <button type="button" className="db-btn-ghost" title="A link that opens this sprint at this stage" onClick={copyLink}>
              <Link2 size={14} /> {copied ? 'Link copied' : 'Copy link'}
            </button>
            <button type="button" className="db-btn-ghost" title="Start this sprint again from its first stage" onClick={restartSprint}>
              <RotateCcw size={14} /> Restart sprint
            </button>
          </div>
        </header>

        <div className="db-body">
          <GuidedSprint
            key={`${sprint.id}-${restarts}`}
            sprint={sprint}
            saved={sprintState.guided}
            onSave={next => patchSprint(sprint.id, { guided: next })}
            db={db}
            schema={schema}
            onComplete={completeSprint}
            onRescue={() => patchSprint(sprint.id, { rescued: true })}
            nextSprint={nextSprint}
            onNextSprint={() => nextSprint && selectSprint(nextSprint.id)}
          />
        </div>
      </main>
    </div>
  )
}
