import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Flame,
  GitBranch,
  LifeBuoy,
  Maximize2,
  Minimize2,
  PhoneCall,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Table2,
  Terminal,
  Upload,
  Wand2,
  XCircle,
} from 'lucide-react'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import { Spreadsheet } from '../spreadsheet-lab/SpreadsheetLab.jsx'
import { SPRINTS, getSprintById } from './curriculum/sprints.js'
import { LESSONS } from './curriculum/lessons.js'
import { createDatabase, introspectSchema, runSqlScript } from './dbEngine.js'
import { sqlFromWorkbookSheet, workbookFromSprintSheet } from './sheetBridge.js'
import { SKILLS, clearProgress, loadProgress, saveProgress } from './storage.js'
import LessonView from './LessonView.jsx'
import StakeholderDesk from './StakeholderDesk.jsx'
import ErdCanvas from './ErdCanvas.jsx'
import AcidSecuritySim from './AcidSecuritySim.jsx'
import './lab.css'

const STEPS = [
  { id: 'learn', num: 1, label: 'Learn', icon: BookOpen },
  { id: 'investigate', num: 2, label: 'Investigate', icon: PhoneCall },
  { id: 'build', num: 3, label: 'Design & Build', icon: GitBranch },
  { id: 'test', num: 4, label: 'Test & Defend', icon: Sparkles },
]

export default function DatabaseDesignLab() {
  const colors = useThemeColors()
  const isDark = Boolean(colors?.isDark)

  const [store, setStore] = useState(loadProgress)
  const sprint = useMemo(() => getSprintById(store.currentSprintId), [store.currentSprintId])
  const lesson = LESSONS[sprint.id]
  const sprintIndex = SPRINTS.findIndex((s) => s.id === sprint.id)
  const nextSprint = SPRINTS[sprintIndex + 1] || null

  const sprintState = store.sprints[sprint.id] || {}
  const askedIds = sprintState.askedIds || []
  const simFlags = sprintState.simFlags || {}
  const sqlCode = typeof sprintState.sqlDraft === 'string' ? sprintState.sqlDraft : sprint.starterSql

  const dbRef = useRef(null)
  const mainRef = useRef(null)
  const [dbReady, setDbReady] = useState(false)
  const [dbError, setDbError] = useState(null)
  const [schema, setSchema] = useState({ tables: [], relationships: [] })
  const [runOutput, setRunOutput] = useState(null)
  const [checkResults, setCheckResults] = useState(null)

  // 4-step guided flow: 'learn' | 'investigate' | 'build' | 'test'
  const [step, setStep] = useState('learn')
  // Inside Step 3 ('build'): 'erd' | 'sql' | 'data' | 'sim'
  const [workTab, setWorkTab] = useState(lesson?.defaultBuildMode === 'sql' ? 'sql' : 'erd')
  const [selectedTable, setSelectedTable] = useState(null)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [rescueNote, setRescueNote] = useState(null)
  const [defenseChoice, setDefenseChoice] = useState(null)

  const sprintWorkbook = useMemo(
    () => (sprint.spreadsheet ? workbookFromSprintSheet(sprint.spreadsheet) : null),
    [sprint],
  )

  useEffect(() => {
    saveProgress(store)
  }, [store])

  const patchSprint = useCallback((sprintId, updater) => {
    setStore((prev) => {
      const cur = prev.sprints[sprintId] || {}
      const next = typeof updater === 'function' ? updater(cur) : { ...cur, ...updater }
      return { ...prev, sprints: { ...prev.sprints, [sprintId]: next } }
    })
  }, [])

  const initSprintDb = useCallback(async (targetSprint) => {
    setDbReady(false)
    setDbError(null)
    setRunOutput(null)
    setCheckResults(null)
    setRescueNote(null)
    setDefenseChoice(null)
    try {
      if (dbRef.current) {
        try { dbRef.current.close() } catch { /* ignore */ }
        dbRef.current = null
      }
      const db = await createDatabase(targetSprint.seedSql || '')
      dbRef.current = db
      setSchema(introspectSchema(db))
      setDbReady(true)
    } catch (err) {
      setDbError(err?.message || 'Failed to initialize SQLite engine')
    }
  }, [])

  useEffect(() => {
    initSprintDb(sprint)
    return () => {
      if (dbRef.current) {
        try { dbRef.current.close() } catch { /* ignore */ }
        dbRef.current = null
      }
    }
  }, [sprint, initSprintDb])

  function goStep(nextStep) {
    setStep(nextStep)
    setSheetExpanded(false)
    mainRef.current?.scrollTo?.({ top: 0 })
    if (nextStep === 'test') {
      handleRunBusinessTests()
    }
  }

  function handleSelectSprint(id) {
    const nextLesson = LESSONS[id]
    setStore((prev) => ({ ...prev, currentSprintId: id }))
    setStep('learn')
    setWorkTab(nextLesson?.defaultBuildMode === 'sql' ? 'sql' : 'erd')
    setSelectedTable(null)
    setSheetExpanded(false)
    mainRef.current?.scrollTo?.({ top: 0 })
  }

  function handleSqlChange(val) {
    patchSprint(sprint.id, { sqlDraft: val })
  }

  function handleAskQuestion(q) {
    if (askedIds.includes(q.id)) return
    patchSprint(sprint.id, (cur) => ({
      ...cur,
      askedIds: [...(cur.askedIds || []), q.id],
    }))
    if (q.quality === 'high') {
      setStore((prev) => ({
        ...prev,
        mastery: {
          ...prev.mastery,
          requirements: prev.mastery.requirements === 'untested' ? 'proven' : prev.mastery.requirements,
        },
      }))
    }
  }

  function executeSql(codeToRun, { resetBefore = false } = {}) {
    if (!dbRef.current) return Promise.resolve(null)
    if (resetBefore) {
      const runFresh = async () => {
        const db = await createDatabase(sprint.seedSql || '')
        if (dbRef.current) {
          try { dbRef.current.close() } catch { /* ignore */ }
        }
        dbRef.current = db
        const res = runSqlScript(db, codeToRun)
        setRunOutput(res)
        setSchema(introspectSchema(db))
        return res
      }
      return runFresh()
    }
    const res = runSqlScript(dbRef.current, codeToRun)
    setRunOutput(res)
    setSchema(introspectSchema(dbRef.current))
    return Promise.resolve(res)
  }

  async function handleRunSql() {
    await executeSql(sqlCode, { resetBefore: true })
  }

  async function handleRunBusinessTests() {
    if (!dbRef.current) return
    const execRes = await executeSql(sqlCode, { resetBefore: true })
    if (!dbRef.current) return
    const checks = await sprint.checks(dbRef.current, { askedIds, simFlags })
    setCheckResults(checks)

    const allPassed = checks.length > 0 && checks.every((c) => c.pass)
    if (allPassed) {
      const wasRescued = Boolean(sprintState.rescued)
      setStore((prev) => {
        const nextMastery = { ...prev.mastery }
        for (const sk of sprint.skills || []) {
          if (wasRescued) {
            if (nextMastery[sk] !== 'proven') nextMastery[sk] = 'debt'
          } else {
            nextMastery[sk] = 'proven'
          }
        }
        return {
          ...prev,
          mastery: nextMastery,
          sprints: {
            ...prev.sprints,
            [sprint.id]: {
              ...(prev.sprints[sprint.id] || {}),
              completed: true,
              checksPassed: checks.length,
            },
          },
        }
      })
    } else if (execRes && !execRes.ok) {
      setStore((prev) => ({
        ...prev,
        mistakes: [
          { sprintId: sprint.id, message: execRes.error?.title || 'SQL error', at: Date.now() },
          ...(prev.mistakes || []).slice(0, 19),
        ],
      }))
    }
  }

  async function handleRescue() {
    patchSprint(sprint.id, { sqlDraft: sprint.rescueSql, rescued: true })
    setRescueNote(sprint.rescueExplanation)
    setStore((prev) => {
      const nextMastery = { ...prev.mastery }
      for (const sk of sprint.skills || []) {
        if (nextMastery[sk] !== 'proven') nextMastery[sk] = 'debt'
      }
      return { ...prev, mastery: nextMastery }
    })
    setWorkTab('sql')
    await executeSql(sprint.rescueSql, { resetBefore: true })
  }

  const canDelegate = useMemo(() => {
    if (!sprint.delegateBoilerplate) return false
    return sprint.delegateBoilerplate.requiredSkills.every(
      (sk) => store.mastery[sk] === 'proven',
    )
  }, [sprint, store.mastery])

  function handleDelegateBoilerplate() {
    if (!sprint.delegateBoilerplate) return
    patchSprint(sprint.id, { sqlDraft: sprint.delegateBoilerplate.sql })
    setWorkTab('sql')
  }

  async function handleRunGeneratedSql(generatedSql) {
    const merged = `${sqlCode.trim()}\n\n${generatedSql}\n`
    patchSprint(sprint.id, { sqlDraft: merged })
    await executeSql(generatedSql, { resetBefore: false })
  }

  async function handleImportSheetToSql() {
    if (!sprintWorkbook) return
    const stagingName = `staging_${sprint.id.replace('-', '_')}`
    const importSql = sqlFromWorkbookSheet(sprintWorkbook, sprintWorkbook.sheets[0]?.id, stagingName)
    const merged = `${sqlCode.trim()}\n\n${importSql}\n`
    patchSprint(sprint.id, { sqlDraft: merged })
    setStep('build')
    setWorkTab('sql')
    setSheetExpanded(false)
    await executeSql(importSql, { resetBefore: false })
  }

  async function handleAnomalyDemo(demo) {
    if (!dbRef.current) return
    const res = runSqlScript(dbRef.current, demo.sql)
    setRunOutput(res)
    setSchema(introspectSchema(dbRef.current))
  }

  function handleUpdateSimFlags(patch) {
    patchSprint(sprint.id, (cur) => ({
      ...cur,
      simFlags: { ...(cur.simFlags || {}), ...patch },
    }))
  }

  const completedCount = SPRINTS.filter((s) => store.sprints[s.id]?.completed).length
  const allChecksPass = Boolean(checkResults && checkResults.length > 0 && checkResults.every((c) => c.pass))

  return (
    <div
      className={`db-lab ${isDark ? 'db-dark' : ''}`}
      style={{ '--sprint-accent': sprint.accent }}
    >
      {/* SIDEBAR */}
      <aside className="db-sidebar" aria-label="Database Design Sprints">
        <div className="db-brand">
          <div className="db-brand-badge" aria-hidden="true">🗄️</div>
          <div>
            <strong>Database Design Lab</strong>
            <small>Zero Experience → 3NF → Live SQL</small>
          </div>
        </div>

        <div className="db-mastery-box">
          <div className="db-mastery-top">
            <span>Skill Mastery</span>
            <strong>{completedCount} / {SPRINTS.length} sprints</strong>
          </div>
          <div className="db-skill-pills">
            {SKILLS.map((sk) => {
              const st = store.mastery[sk.id] || 'untested'
              return (
                <span
                  key={sk.id}
                  className={`db-skill-pill ${st}`}
                  title={`${sk.label}: ${st === 'proven' ? 'Proven solo' : st === 'debt' ? 'Rescued — prove solo on a later sprint!' : 'Not tested yet'}`}
                >
                  {sk.short}{st === 'proven' ? ' ✓' : st === 'debt' ? ' !' : ''}
                </span>
              )
            })}
          </div>
        </div>

        <nav className="db-sprint-nav">
          <div className="db-nav-label">Iterative Sprints (Jump Anywhere)</div>
          {SPRINTS.map((s) => {
            const st = store.sprints[s.id] || {}
            const active = s.id === sprint.id
            const cls = [
              'db-sprint-btn',
              active ? 'active' : '',
              st.completed ? (st.rescued ? 'rescued' : 'done') : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={s.id}
                type="button"
                className={cls}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectSprint(s.id)}
              >
                <span className="db-sprint-num">
                  {st.completed ? '✓' : s.number}
                </span>
                <span className="db-sprint-meta">
                  <strong>{s.title}</strong>
                  <span>{s.subtitle}</span>
                </span>
              </button>
            )
          })}
        </nav>

        <div className="db-sidebar-foot">
          <button
            type="button"
            className="db-btn-ghost"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => {
              setStore(clearProgress())
              setStep('learn')
            }}
          >
            <RotateCcw size={13} /> Reset All Progress
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <main className="db-main" ref={mainRef}>
        {/* STICKY TOPBAR + 4-STEP GUIDED STEPPER */}
        <header className="db-topbar">
          <div className="db-crumb">
            <span className="db-crumb-dot" />
            <span>Sprint {sprint.number}</span>
            <span>/</span>
            <strong>{sprint.title}</strong>
          </div>

          <nav className="db-stepper" aria-label="Sprint workflow steps">
            {STEPS.map((st) => {
              const Icon = st.icon
              const isActive = step === st.id
              return (
                <button
                  key={st.id}
                  type="button"
                  className={`db-step-pill ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => goStep(st.id)}
                >
                  <span className="db-step-num">{st.num}</span>
                  <Icon size={13} />
                  <span>{st.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="db-topbar-actions">
            <button
              type="button"
              className="db-btn-ghost"
              onClick={() => initSprintDb(sprint)}
              title="Reset live SQLite database to sprint starting state"
            >
              <RotateCcw size={14} /> Reset DB
            </button>
          </div>
        </header>

        <div className="db-body">
          {dbError && (
            <div className="db-error-card" role="alert">
              <strong>SQLite Engine Error</strong>
              <span>{dbError}</span>
            </div>
          )}

          {/* =============================================================== */}
          {/* STEP 1: LEARN (Zero-prerequisite lesson, diagrams & warm-ups)   */}
          {/* =============================================================== */}
          {step === 'learn' && (
            <LessonView
              key={sprint.id}
              sprint={sprint}
              lesson={lesson}
              onContinue={() => goStep('investigate')}
            />
          )}

          {/* =============================================================== */}
          {/* STEP 2: INVESTIGATE (Full-width Stakeholder + Full-size Sheet)  */}
          {/* =============================================================== */}
          {step === 'investigate' && (
            <div className="db-stage-stack">
              <section className="db-hero">
                <div className="db-eyebrow">Step 2 · Investigate {sprint.company}</div>
                <h1>Gather Requirements Before Designing</h1>
                <p className="db-briefing">{sprint.briefing}</p>
              </section>

              {/* Stakeholder Call & Requirements Board */}
              <section className="db-panel" aria-label="Stakeholder Desk">
                <StakeholderDesk
                  sprint={sprint}
                  askedIds={askedIds}
                  onAskQuestion={handleAskQuestion}
                />

                {sprint.anomalyDemos && (
                  <div className="db-anomaly-bar">
                    <strong>
                      <Flame size={13} style={{ verticalAlign: -2 }} /> Live Anomaly Lab — Watch `legacy_products` Break!
                    </strong>
                    <span className="db-muted">
                      Click a button below to run a real update/delete on the unnormalized table and see the corruption right here:
                    </span>
                    <div className="db-anomaly-btns">
                      {sprint.anomalyDemos.map((demo) => (
                        <button
                          key={demo.id}
                          type="button"
                          className="db-btn-warn"
                          disabled={!dbReady}
                          onClick={() => handleAnomalyDemo(demo)}
                          title={demo.description}
                        >
                          <Flame size={13} /> {demo.label}
                        </button>
                      ))}
                    </div>
                    {runOutput && runOutput.results?.length > 0 && (
                      <div className="db-results-stack" style={{ marginTop: 8 }}>
                        {runOutput.results
                          .filter((r) => !r.isCommand && r.columns.length > 0)
                          .map((r, idx) => (
                            <div key={idx} className="db-result-block">
                              <div className="db-result-meta">
                                <span>Live Result ({r.rowCount} rows)</span>
                              </div>
                              <div className="db-table-scroll">
                                <table className="db-result-table">
                                  <thead>
                                    <tr>{r.columns.map((c) => <th key={c}>{c}</th>)}</tr>
                                  </thead>
                                  <tbody>
                                    {r.values.map((row, ri) => (
                                      <tr key={ri}>
                                        {row.map((val, ci) => (
                                          <td key={ci}>{val === null ? 'NULL' : String(val)}</td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Full-Width Interactive Spreadsheet Lab Workbook */}
              {sprintWorkbook && (
                <section
                  className={`db-panel ${sheetExpanded ? 'db-sheet-fullscreen' : ''}`}
                  aria-label="Messy Spreadsheet Workbook"
                >
                  <div className="db-live-sheet-bar">
                    <div>
                      <strong>
                        <FileSpreadsheet size={15} style={{ verticalAlign: -3 }} /> {sprint.spreadsheet.filename}
                      </strong>
                      <span className="db-muted">
                        {' '}Full interactive Spreadsheet Lab — inspect the highlighted amber defects, test formulas or filters, or import straight into SQLite!
                      </span>
                    </div>
                    <div className="db-btn-row">
                      <button
                        type="button"
                        className="db-btn-ghost"
                        onClick={() => setSheetExpanded((v) => !v)}
                      >
                        {sheetExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                        {sheetExpanded ? 'Exit Fullscreen' : 'Fullscreen Sheet'}
                      </button>
                      <button
                        type="button"
                        className="db-btn-accent"
                        disabled={!dbReady}
                        onClick={handleImportSheetToSql}
                      >
                        <Upload size={13} /> Import Sheet → SQLite Staging Table
                      </button>
                    </div>
                  </div>
                  <div className={`db-live-sheet-host ${sheetExpanded ? 'expanded' : ''}`}>
                    <Spreadsheet key={sprint.id} book={sprintWorkbook} lesson />
                  </div>
                </section>
              )}

              <footer className="db-lesson-footer">
                <button type="button" className="db-btn-ghost" onClick={() => goStep('learn')}>
                  <ArrowLeft size={14} /> Back to Lesson
                </button>
                <button type="button" className="db-btn-primary db-btn-lg" onClick={() => goStep('build')}>
                  Continue to Step 3: Design & Build <ArrowRight size={15} />
                </button>
              </footer>
            </div>
          )}

          {/* =============================================================== */}
          {/* STEP 3: DESIGN & BUILD (Visual ERD Builder First + SQL Console) */}
          {/* =============================================================== */}
          {step === 'build' && (
            <div className="db-stage-stack">
              {lesson?.buildGuide && (
                <section className="db-guide-banner">
                  <strong>Step 3 · Your Build Checklist</strong>
                  <ol>
                    {lesson.buildGuide.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ol>
                </section>
              )}

              <section className="db-panel" aria-label="Live Database Workbench">
                <div className="db-subtabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'erd'}
                    className={workTab === 'erd' ? 'active' : ''}
                    onClick={() => setWorkTab('erd')}
                  >
                    <GitBranch size={14} /> Visual ERD & Table Builder
                    <span className="db-count-pill">{schema.tables.length}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'sql'}
                    className={workTab === 'sql' ? 'active' : ''}
                    onClick={() => setWorkTab('sql')}
                  >
                    <Terminal size={14} /> SQL Console
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'data'}
                    className={workTab === 'data' ? 'active' : ''}
                    onClick={() => setWorkTab('data')}
                  >
                    <Table2 size={14} /> Data Inspector
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'sim'}
                    className={workTab === 'sim' ? 'active' : ''}
                    onClick={() => setWorkTab('sim')}
                  >
                    <Shield size={14} /> ACID & Security Sim
                  </button>
                </div>

                {workTab === 'erd' && (
                  <ErdCanvas
                    key={sprint.id}
                    schema={schema}
                    defaultBuilderOpen={schema.tables.length === 0}
                    savedPositions={store.erdPositions?.[sprint.id]}
                    onSavePositions={(nextPos) =>
                      setStore((prev) => ({
                        ...prev,
                        erdPositions: { ...prev.erdPositions, [sprint.id]: nextPos },
                      }))
                    }
                    onRunGeneratedSql={handleRunGeneratedSql}
                    selectedTable={selectedTable}
                    onSelectTable={(name) => setSelectedTable(name)}
                  />
                )}

                {workTab === 'sql' && (
                  <div className="db-sql-pane">
                    <div className="db-sql-toolbar">
                      <div className="db-btn-row">
                        <button
                          type="button"
                          className="db-btn-primary"
                          disabled={!dbReady}
                          onClick={handleRunSql}
                        >
                          <Play size={13} /> Run SQL (Ctrl+Enter)
                        </button>
                        {sprint.delegateBoilerplate && (
                          <button
                            type="button"
                            className="db-btn-accent"
                            disabled={!canDelegate}
                            onClick={handleDelegateBoilerplate}
                            title={
                              canDelegate
                                ? sprint.delegateBoilerplate.description
                                : 'Prove PK & FK skills solo in Sprints 1–2 to unlock Boilerplate Delegation!'
                            }
                          >
                            <Wand2 size={13} /> {sprint.delegateBoilerplate.label}
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        className="db-btn-warn"
                        onClick={handleRescue}
                        title="Fill in this sprint's working SQL with an explanation — marks this skill for a solo retry later"
                      >
                        <LifeBuoy size={13} /> Stuck? Fill This Piece
                      </button>
                    </div>

                    <textarea
                      className="db-sql-editor"
                      value={sqlCode}
                      onChange={(e) => handleSqlChange(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault()
                          handleRunSql()
                        }
                      }}
                      spellCheck={false}
                      aria-label="SQL Editor"
                    />

                    {rescueNote && (
                      <div className="db-rescue-banner">
                        <strong><LifeBuoy size={14} style={{ verticalAlign: -2 }} /> Pair-Program Rescue applied: </strong>
                        {rescueNote}{' '}
                        <em>(Marked as skill debt — you’ll get a chance to prove it solo in a later sprint!)</em>
                      </div>
                    )}

                    {runOutput && !runOutput.ok && runOutput.error && (
                      <div className="db-error-card" role="alert">
                        <strong>{runOutput.error.title}</strong>
                        <span>{runOutput.error.hint}</span>
                        <code>{runOutput.error.raw}</code>
                      </div>
                    )}

                    {runOutput && runOutput.results?.length > 0 && (
                      <div className="db-results-stack">
                        {runOutput.results.map((r, idx) => (
                          <div key={idx} className="db-result-block">
                            <div className="db-result-meta">
                              <span>{r.sql.split('\n')[0].slice(0, 72)}</span>
                              <span>
                                {r.isCommand
                                  ? `OK (${r.rowCount} row${r.rowCount === 1 ? '' : 's'} affected)`
                                  : `${r.rowCount} row${r.rowCount === 1 ? '' : 's'}`}
                              </span>
                            </div>
                            {!r.isCommand && r.columns.length > 0 && (
                              <div className="db-table-scroll">
                                <table className="db-result-table">
                                  <thead>
                                    <tr>
                                      {r.columns.map((c) => <th key={c}>{c}</th>)}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {r.values.length === 0 ? (
                                      <tr>
                                        <td colSpan={r.columns.length} className="db-muted">
                                          (0 rows returned)
                                        </td>
                                      </tr>
                                    ) : (
                                      r.values.map((row, ri) => (
                                        <tr key={ri}>
                                          {row.map((val, ci) => (
                                            <td key={ci}>
                                              {val === null ? <em className="db-null-cell">NULL</em> : String(val)}
                                            </td>
                                          ))}
                                        </tr>
                                      ))
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {workTab === 'data' && (
                  <div className="db-inspector">
                    {schema.tables.length === 0 ? (
                      <p className="db-muted">No tables created yet. Use the Visual Table Builder or SQL Console.</p>
                    ) : (
                      schema.tables.map((t) => (
                        <div key={t.name} className="db-inspector-card">
                          <div className="db-inspector-head">
                            <strong><Database size={13} style={{ verticalAlign: -2 }} /> {t.name}</strong>
                            <span>{t.rowCount} row{t.rowCount === 1 ? '' : 's'}</span>
                          </div>
                          <div className="db-table-scroll">
                            <table className="db-result-table">
                              <thead>
                                <tr>
                                  {t.previewCols.map((c) => <th key={c}>{c}</th>)}
                                </tr>
                              </thead>
                              <tbody>
                                {t.previewRows.length === 0 ? (
                                  <tr>
                                    <td colSpan={Math.max(1, t.previewCols.length)} className="db-muted">
                                      (empty table)
                                    </td>
                                  </tr>
                                ) : (
                                  t.previewRows.map((row, ri) => (
                                    <tr key={ri}>
                                      {row.map((val, ci) => (
                                        <td key={ci}>
                                          {val === null ? <em className="db-null-cell">NULL</em> : String(val)}
                                        </td>
                                      ))}
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {workTab === 'sim' && (
                  <AcidSecuritySim simFlags={simFlags} onUpdateFlags={handleUpdateSimFlags} />
                )}
              </section>

              <footer className="db-lesson-footer">
                <button type="button" className="db-btn-ghost" onClick={() => goStep('investigate')}>
                  <ArrowLeft size={14} /> Back to Investigate
                </button>
                <button type="button" className="db-btn-primary db-btn-lg" onClick={() => goStep('test')}>
                  Step 4: Test Against Business Rules <ArrowRight size={15} />
                </button>
              </footer>
            </div>
          )}

          {/* =============================================================== */}
          {/* STEP 4: TEST & DEFEND (Business Consequence Audit + Sign-Off)   */}
          {/* =============================================================== */}
          {step === 'test' && (
            <div className="db-stage-stack">
              <section className="db-tests-panel" aria-label="Business Consequence Tests">
                <div className="db-tests-head">
                  <div>
                    <div className="db-eyebrow">Step 4 · Business Consequence Audit</div>
                    <h3 style={{ marginTop: 4 }}>
                      <Sparkles size={16} /> Does Your Database Protect {sprint.company}?
                    </h3>
                  </div>
                  <div className="db-btn-row">
                    <button
                      type="button"
                      className="db-btn-ghost"
                      onClick={() => goStep('build')}
                    >
                      <ArrowLeft size={14} /> Back to Design & Build
                    </button>
                    <button
                      type="button"
                      className="db-btn-primary"
                      disabled={!dbReady}
                      onClick={handleRunBusinessTests}
                    >
                      Re-run All Tests
                    </button>
                  </div>
                </div>

                {!checkResults ? (
                  <p className="db-muted" style={{ margin: 0 }}>
                    Running real business operations against your database…
                  </p>
                ) : (
                  <div className="db-checks-list">
                    {checkResults.map((c) => (
                      <div key={c.id} className={`db-check-row ${c.pass ? 'pass' : 'fail'}`}>
                        {c.pass ? (
                          <CheckCircle2 size={16} className="db-ico-ok" style={{ flexShrink: 0, marginTop: 2 }} />
                        ) : (
                          <XCircle size={16} style={{ color: 'var(--err)', flexShrink: 0, marginTop: 2 }} />
                        )}
                        <div>
                          <strong>{c.label}</strong>
                          <span>{c.businessImpact}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!allChecksPass && checkResults && (
                  <div className="db-btn-row" style={{ marginTop: 4 }}>
                    <button type="button" className="db-btn-accent" onClick={() => goStep('build')}>
                      Fix in Step 3: Design & Build
                    </button>
                    <button type="button" className="db-btn-warn" onClick={() => { handleRescue(); goStep('build') }}>
                      <LifeBuoy size={13} /> Stuck? Fill This Piece & Explain
                    </button>
                  </div>
                )}

                {allChecksPass && sprint.defenseQuestion && (
                  <div className="db-defense-card">
                    <h4>Stakeholder Sign-Off · Defend Your Design</h4>
                    <p style={{ margin: 0, fontSize: 13.5 }}>{sprint.defenseQuestion.prompt}</p>
                    <div className="db-defense-options">
                      {sprint.defenseQuestion.options.map((opt, idx) => {
                        const picked = defenseChoice === idx
                        return (
                          <button
                            key={idx}
                            type="button"
                            className={`db-defense-opt ${picked ? (opt.correct ? 'correct' : 'wrong') : ''}`}
                            onClick={() => setDefenseChoice(idx)}
                          >
                            {opt.text}
                          </button>
                        )
                      })}
                    </div>
                    {defenseChoice !== null && (
                      <p
                        className={
                          sprint.defenseQuestion.options[defenseChoice].correct
                            ? 'db-text-ok'
                            : 'db-text-err'
                        }
                        style={{ margin: 0 }}
                      >
                        {sprint.defenseQuestion.options[defenseChoice].feedback}
                      </p>
                    )}
                  </div>
                )}

                {allChecksPass && nextSprint && (
                  <footer className="db-lesson-footer" style={{ marginTop: 6 }}>
                    <div>
                      <strong>Sprint {sprint.number} Complete!</strong>
                      <span className="db-muted" style={{ display: 'block' }}>
                        Up next: {nextSprint.title} — {nextSprint.subtitle}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="db-btn-primary db-btn-lg"
                      onClick={() => handleSelectSprint(nextSprint.id)}
                    >
                      Start Sprint {nextSprint.number} <ArrowRight size={15} />
                    </button>
                  </footer>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
