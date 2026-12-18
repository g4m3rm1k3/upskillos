import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Flame,
  GitBranch,
  LifeBuoy,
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
import { createDatabase, introspectSchema, runSqlScript } from './dbEngine.js'
import { sqlFromWorkbookSheet, workbookFromSprintSheet } from './sheetBridge.js'
import { SKILLS, clearProgress, loadProgress, saveProgress } from './storage.js'
import StakeholderDesk from './StakeholderDesk.jsx'
import ErdCanvas from './ErdCanvas.jsx'
import AcidSecuritySim from './AcidSecuritySim.jsx'
import './lab.css'

export default function DatabaseDesignLab() {
  const colors = useThemeColors()
  const isDark = Boolean(colors?.isDark)

  const [store, setStore] = useState(loadProgress)
  const sprint = useMemo(() => getSprintById(store.currentSprintId), [store.currentSprintId])
  const sprintIndex = SPRINTS.findIndex((s) => s.id === sprint.id)
  const nextSprint = SPRINTS[sprintIndex + 1] || null

  const sprintState = store.sprints[sprint.id] || {}
  const askedIds = sprintState.askedIds || []
  const simFlags = sprintState.simFlags || {}
  const sqlCode = typeof sprintState.sqlDraft === 'string' ? sprintState.sqlDraft : sprint.starterSql

  const dbRef = useRef(null)
  const [dbReady, setDbReady] = useState(false)
  const [dbError, setDbError] = useState(null)
  const [schema, setSchema] = useState({ tables: [], relationships: [] })
  const [runOutput, setRunOutput] = useState(null)
  const [checkResults, setCheckResults] = useState(null)
  const [workTab, setWorkTab] = useState('sql') // 'sql' | 'erd' | 'data' | 'sheet' | 'sim'
  const [selectedTable, setSelectedTable] = useState(null)
  const [showPrimer, setShowPrimer] = useState(true)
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

  function handleSelectSprint(id) {
    setStore((prev) => ({ ...prev, currentSprintId: id }))
    setWorkTab('sql')
    setSelectedTable(null)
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
    if (!dbRef.current) return null
    if (resetBefore) {
      // Rebuild cleanly from seedSql before running full script so CREATE TABLE doesn't collide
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
    // First execute the current SQL cleanly on a fresh seeded DB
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
      // Log mistake softly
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
    setWorkTab('sql')
    await executeSql(importSql, { resetBefore: false })
  }

  async function handleAnomalyDemo(demo) {
    if (!dbRef.current) return
    const res = runSqlScript(dbRef.current, demo.sql)
    setRunOutput(res)
    setSchema(introspectSchema(dbRef.current))
    setWorkTab('sql')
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
            <small>Requirements → 3NF → Live SQL</small>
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
          <div className="db-nav-label">Iterative Sprints (Non-linear)</div>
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
            }}
          >
            <RotateCcw size={13} /> Reset All Progress
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <main className="db-main">
        <header className="db-topbar">
          <div className="db-crumb">
            <span className="db-crumb-dot" />
            <span>{sprint.company}</span>
            <span>/</span>
            <strong>Sprint {sprint.number}: {sprint.title}</strong>
          </div>
          <div className="db-topbar-actions">
            <button
              type="button"
              className="db-btn-ghost"
              onClick={() => setShowPrimer((v) => !v)}
            >
              <BookOpen size={14} /> {showPrimer ? 'Hide Lesson' : 'Show Lesson'}
            </button>
            <button
              type="button"
              className="db-btn-ghost"
              onClick={() => initSprintDb(sprint)}
              title="Reset live SQLite database to sprint starting state"
            >
              <RotateCcw size={14} /> Reset DB
            </button>
            <button
              type="button"
              className="db-btn-primary"
              disabled={!dbReady}
              onClick={handleRunBusinessTests}
            >
              <Sparkles size={14} /> Test Against Business Rules
            </button>
          </div>
        </header>

        <div className="db-body">
          {/* SPRINT HERO + BRIEFING + COLLAPSIBLE LESSON */}
          <section className="db-hero">
            <div className="db-hero-top">
              <div>
                <div className="db-eyebrow">Sprint {sprint.number} · {sprint.company}</div>
                <h1>{sprint.title}</h1>
              </div>
              {sprintState.completed && (
                <span className="db-badge-pass">
                  <CheckCircle2 size={14} />
                  {sprintState.rescued ? 'Completed (Assisted)' : 'Mastered Solo'}
                </span>
              )}
            </div>
            <p className="db-briefing">{sprint.briefing}</p>

            {showPrimer && sprint.lesson && (
              <div className="db-primer">
                <p className="db-primer-why">
                  <strong>Why this matters: </strong>
                  {sprint.lesson.why}
                </p>
                <div className="db-concept-grid">
                  {sprint.lesson.concepts.map((c) => (
                    <div key={c.term} className="db-concept-card">
                      <strong>{c.term}</strong>
                      <p>{c.definition}</p>
                      <code>{c.example}</code>
                    </div>
                  ))}
                </div>
                {sprint.lesson.antiPattern && (
                  <div className="db-antipattern">
                    <AlertTriangle size={15} className="db-ico-warn" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      <strong>Watch out: </strong>
                      {sprint.lesson.antiPattern}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {dbError && (
            <div className="db-error-card" role="alert">
              <strong>SQLite Engine Error</strong>
              <span>{dbError}</span>
            </div>
          )}

          {/* TWO-COLUMN INTERACTIVE WORKBENCH */}
          <div className="db-grid">
            {/* LEFT: STAKEHOLDER DESK + OPTIONAL ANOMALY DEMOS */}
            <section className="db-panel" aria-label="Stakeholder Desk">
              <StakeholderDesk
                sprint={sprint}
                askedIds={askedIds}
                onAskQuestion={handleAskQuestion}
                onOpenLiveSheet={() => setWorkTab('sheet')}
              />

              {sprint.anomalyDemos && (
                <div className="db-anomaly-bar">
                  <strong><Flame size={13} style={{ verticalAlign: -2 }} /> Live Anomaly Lab (Break `legacy_products`!)</strong>
                  <span className="db-muted">
                    Click to run a real update/delete on the unnormalized table and watch why 3NF exists:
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
                </div>
              )}
            </section>

            {/* RIGHT: LIVE SQL + SYNCED ERD + DATA INSPECTOR + SIMULATORS */}
            <section className="db-panel" aria-label="Live Database Workbench">
              <div className="db-subtabs" role="tablist">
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
                  aria-selected={workTab === 'erd'}
                  className={workTab === 'erd' ? 'active' : ''}
                  onClick={() => setWorkTab('erd')}
                >
                  <GitBranch size={14} /> Live ERD
                  <span className="db-count-pill">{schema.tables.length}</span>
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
                {sprintWorkbook && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={workTab === 'sheet'}
                    className={workTab === 'sheet' ? 'active' : ''}
                    onClick={() => setWorkTab('sheet')}
                  >
                    <FileSpreadsheet size={14} /> Messy Workbook
                  </button>
                )}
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

              {workTab === 'erd' && (
                <ErdCanvas
                  schema={schema}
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

              {workTab === 'data' && (
                <div className="db-inspector">
                  {schema.tables.length === 0 ? (
                    <p className="db-muted">No tables created yet. Run a CREATE TABLE statement in the SQL Console.</p>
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

              {workTab === 'sheet' && sprintWorkbook && (
                <div className="db-live-sheet-pane">
                  <div className="db-live-sheet-bar">
                    <div>
                      <strong><FileSpreadsheet size={14} style={{ verticalAlign: -2 }} /> {sprint.spreadsheet.filename}</strong>
                      <span className="db-muted"> Real Spreadsheet Lab engine — try formulas, sorting, or filters, then import into SQLite!</span>
                    </div>
                    <button
                      type="button"
                      className="db-btn-primary"
                      disabled={!dbReady}
                      onClick={handleImportSheetToSql}
                    >
                      <Upload size={13} /> Import Sheet → SQLite Staging Table
                    </button>
                  </div>
                  <div className="db-live-sheet-host">
                    <Spreadsheet key={sprint.id} book={sprintWorkbook} lesson />
                  </div>
                </div>
              )}

              {workTab === 'sim' && (
                <AcidSecuritySim simFlags={simFlags} onUpdateFlags={handleUpdateSimFlags} />
              )}
            </section>
          </div>

          {/* BUSINESS CONSEQUENCE TESTS & DESIGN DEFENSE */}
          <section className="db-tests-panel" aria-label="Business Consequence Tests">
            <div className="db-tests-head">
              <h3>
                <Sparkles size={16} /> Business Consequence Tests
              </h3>
              <div className="db-btn-row">
                <button
                  type="button"
                  className="db-btn-primary"
                  disabled={!dbReady}
                  onClick={handleRunBusinessTests}
                >
                  Run All Tests
                </button>
                {allChecksPass && nextSprint && (
                  <button
                    type="button"
                    className="db-btn-accent"
                    onClick={() => handleSelectSprint(nextSprint.id)}
                  >
                    Next: Sprint {nextSprint.number} ({nextSprint.title}) <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>

            {!checkResults ? (
              <p className="db-muted" style={{ margin: 0 }}>
                Click <strong>Run All Tests</strong> to verify your schema against real business operations (duplicate prevention, referential integrity, normalization anomalies, and report accuracy).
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

            {allChecksPass && sprint.defenseQuestion && (
              <div className="db-defense-card">
                <h4>Stakeholder Sign-Off · Defend Your Design</h4>
                <p style={{ margin: 0, fontSize: 13.2 }}>{sprint.defenseQuestion.prompt}</p>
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
          </section>
        </div>
      </main>
    </div>
  )
}
