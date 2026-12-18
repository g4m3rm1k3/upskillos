import { useEffect, useRef, useState } from 'react'
import { Database, Play, RefreshCw, Table2, Upload, X } from 'lucide-react'
import { createDatabase, getSqlJs, introspectSchema, runSqlScript } from '../../database-lab/dbEngine.js'
import {
  SAMPLE_SQL_CONNECTIONS,
  loadSqlResultIntoWorkbook,
  sqlFromWorkbookSheet,
} from '../../database-lab/sheetBridge.js'

export default function SqlConnectionModal({ wb, activeSheetId, onLoadedSheet, onClose }) {
  const [connId, setConnId] = useState(SAMPLE_SQL_CONNECTIONS[0].id)
  const [query, setQuery] = useState(SAMPLE_SQL_CONNECTIONS[0].defaultQuery)
  const [targetSheet, setTargetSheet] = useState('SQL_Query')
  const [schema, setSchema] = useState({ tables: [], relationships: [] })
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('Connecting to SQLite…')
  const [ready, setReady] = useState(false)
  const dbRef = useRef(null)
  const fileRef = useRef(null)

  async function connectSample(id) {
    const sample = SAMPLE_SQL_CONNECTIONS.find((s) => s.id === id) || SAMPLE_SQL_CONNECTIONS[0]
    setConnId(sample.id)
    setQuery(sample.defaultQuery)
    setReady(false)
    setResult(null)
    setStatus(`Loading ${sample.label}…`)
    try {
      if (dbRef.current) {
        try { dbRef.current.close() } catch { /* ignore */ }
      }
      const db = await createDatabase(sample.seedSql)
      dbRef.current = db
      const sc = introspectSchema(db)
      setSchema(sc)
      setReady(true)
      setStatus(`Connected to ${sample.label} (${sc.tables.length} tables)`)
    } catch (err) {
      setStatus(`Connection failed: ${err?.message || err}`)
    }
  }

  useEffect(() => {
    connectSample(SAMPLE_SQL_CONNECTIONS[0].id)
    return () => {
      if (dbRef.current) {
        try { dbRef.current.close() } catch { /* ignore */ }
        dbRef.current = null
      }
    }
  }, [])

  async function handleUploadSqlite(file) {
    setReady(false)
    setStatus(`Opening ${file.name}…`)
    try {
      const SQL = await getSqlJs()
      const buf = await file.arrayBuffer()
      if (dbRef.current) {
        try { dbRef.current.close() } catch { /* ignore */ }
      }
      const db = new SQL.Database(new Uint8Array(buf))
      db.run('PRAGMA foreign_keys = ON;')
      dbRef.current = db
      const sc = introspectSchema(db)
      setSchema(sc)
      setConnId('custom')
      if (sc.tables[0]) {
        setQuery(`SELECT * FROM "${sc.tables[0].name}" LIMIT 100;`)
      }
      setReady(true)
      setStatus(`Connected to ${file.name} (${sc.tables.length} tables)`)
    } catch (err) {
      setStatus(`Could not open SQLite file: ${err?.message || err}`)
    }
  }

  function handleRunQuery() {
    if (!dbRef.current) return
    const res = runSqlScript(dbRef.current, query)
    setResult(res)
    setSchema(introspectSchema(dbRef.current))
    if (!res.ok) {
      setStatus(res.error?.title || 'SQL error')
    } else {
      const lastTable = [...res.results].reverse().find((r) => !r.isCommand && r.columns.length > 0)
      setStatus(
        lastTable
          ? `Query returned ${lastTable.rowCount} row${lastTable.rowCount === 1 ? '' : 's'}. Click "Load into Sheet" to spill into the workbook.`
          : `Executed ${res.statementsRun} statement(s) successfully.`,
      )
    }
  }

  function handleImportActiveSheet() {
    if (!dbRef.current || !wb) return
    const active = wb.sheet(activeSheetId) ?? wb.sheets[0]
    const tableName = (active?.name || 'sheet_data').toLowerCase().replace(/[^a-z0-9_]+/g, '_')
    const sql = sqlFromWorkbookSheet(wb, activeSheetId, tableName)
    const res = runSqlScript(dbRef.current, sql)
    setSchema(introspectSchema(dbRef.current))
    if (res.ok) {
      setQuery(`SELECT * FROM ${tableName} LIMIT 100;`)
      setResult(res)
      setStatus(`Imported sheet "${active?.name}" as SQLite table \`${tableName}\` — you can now query it with SQL!`)
    } else {
      setStatus(res.error?.raw || 'Failed to import sheet')
    }
  }

  function handleLoadToSheet() {
    if (!result?.ok) return
    const lastTable = [...result.results].reverse().find((r) => !r.isCommand && r.columns.length > 0)
    if (!lastTable) return
    const sheetId = loadSqlResultIntoWorkbook(wb, targetSheet, lastTable.columns, lastTable.values)
    onLoadedSheet?.(sheetId, targetSheet, lastTable.rowCount)
  }

  const lastTable = result?.ok
    ? [...result.results].reverse().find((r) => !r.isCommand && r.columns.length > 0)
    : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-label="SQL Data Connection"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-cyan-600 dark:text-cyan-400" />
            <div>
              <h2 className="text-sm font-bold">SQL Data Connection (SQLite)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Query a live SQLite database or your own worksheet with SQL, then load results straight into a sheet tab.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SQL Data Connection"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X size={16} />
          </button>
        </div>

        {/* Connection selector */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5 text-xs dark:border-slate-800">
          <label className="font-semibold text-slate-600 dark:text-slate-300">Database:</label>
          <select
            value={connId}
            onChange={(e) => connectSample(e.target.value)}
            className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            {SAMPLE_SQL_CONNECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
            {connId === 'custom' && <option value="custom">Uploaded SQLite File</option>}
          </select>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-slate-800"
          >
            <Upload size={13} /> Open .sqlite / .db
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".sqlite,.sqlite3,.db"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleUploadSqlite(f)
              e.target.value = ''
            }}
          />

          <button
            type="button"
            disabled={!ready}
            onClick={handleImportActiveSheet}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2.5 font-semibold text-cyan-700 hover:bg-cyan-500/20 disabled:opacity-40 dark:text-cyan-300"
            title="Copy your active worksheet into SQLite so you can run JOINs and GROUP BY on it"
          >
            <Table2 size={13} /> Import Active Sheet as Table
          </button>
        </div>

        {/* Tables strip */}
        {schema.tables.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50/70 px-4 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-950/60">
            <span className="font-semibold text-slate-500">Tables:</span>
            {schema.tables.map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => setQuery(`SELECT * FROM "${t.name}" LIMIT 100;`)}
                className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-[11px] hover:border-cyan-500 hover:text-cyan-600 dark:border-slate-700 dark:bg-slate-900 dark:hover:text-cyan-300"
                title={`Columns: ${t.columns.map((c) => c.name).join(', ')}`}
              >
                {t.name} ({t.rowCount})
              </button>
            ))}
          </div>
        )}

        {/* SQL Editor + Preview */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault()
                handleRunQuery()
              }
            }}
            spellCheck={false}
            rows={7}
            aria-label="SQL query"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!ready}
                onClick={handleRunQuery}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-cyan-500 disabled:opacity-45"
              >
                <Play size={13} /> Run Query (Ctrl+Enter)
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">{status}</span>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-500">Target sheet:</label>
              <input
                type="text"
                value={targetSheet}
                onChange={(e) => setTargetSheet(e.target.value)}
                className="h-8 w-32 rounded-md border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                disabled={!lastTable}
                onClick={handleLoadToSheet}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                <RefreshCw size={13} /> Load into Sheet
              </button>
            </div>
          </div>

          {result && !result.ok && result.error && (
            <div className="rounded-lg border border-red-400/50 bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
              <strong>{result.error.title}:</strong> {result.error.hint}
              <div className="mt-1 font-mono text-[11px] opacity-80">{result.error.raw}</div>
            </div>
          )}

          {lastTable && (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800">
                    {lastTable.columns.map((c) => (
                      <th key={c} className="border-b border-slate-200 px-2.5 py-1.5 font-semibold dark:border-slate-700">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lastTable.values.slice(0, 50).map((row, ri) => (
                    <tr key={ri} className="border-b border-slate-100 dark:border-slate-800">
                      {row.map((val, ci) => (
                        <td key={ci} className="px-2.5 py-1">
                          {val === null ? <em className="text-slate-400">NULL</em> : String(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
