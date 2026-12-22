// The Database tab: a real SQLite database built from the design (its CREATE TABLEs and sample
// rows, then the seed script), to browse and query like a small DBMS. Queries change only this
// database; "Rebuild" starts again from the design. Seed scripts (uploaded, generated or typed)
// are saved with the design as a list, each switched on or off for the next rebuild.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Blocks, Braces, ChevronDown, ChevronUp, Database, Download, FilePlus2, Play, RotateCcw, Sprout, Table2, Trash2, Upload, Wand2 } from 'lucide-react'
import { createDatabase, introspectSchema, runSqlScript } from '../db-shared/dbEngine.js'
import { cellText, designSql, updateTable } from './model.js'
import { enabledSeedSql, generateSeed, newSeedName, seedScripts, withSeeds } from './seed.js'
import { downloadBlob, downloadText } from './exportPng.js'
import SqlEditor from './SqlEditor.jsx'
import QueryBuilder from './QueryBuilder.jsx'
import { buildQuery, emptyQuery, rowsAsJson } from './querybuild.js'

// Bytes as short hex: a 16-byte ID shows as 58b8cc04…; the full X'…' literal is its tooltip.
const blobText = v => (v.length > 8 ? `${cellText(v.slice(0, 4)).slice(2, -1)}…` : cellText(v)) + ` (${v.length} bytes)`

export const errorText = e => (e ? (typeof e === 'string' ? e : [e.title, e.hint, e.raw && e.raw !== e.title ? `SQLite said: ${e.raw}` : ''].filter(Boolean).join('\n')) : '')

const isEmpty = v => v === null || v === ''

function ResultGrid({ res }) {
  const [hideEmpty, setHideEmpty] = useState(false)
  const [copied, setCopied] = useState('')
  if (!res.columns?.length) return null
  const all = res.columns.map((_, i) => i)
  const empty = all.filter(i => res.values.every(r => isEmpty(r[i])))
  const keep = hideEmpty ? all.filter(i => !empty.includes(i)) : all
  const copy = async () => {
    const text = JSON.stringify(rowsAsJson(res.columns, res.values, keep), null, 2)
    try { await navigator.clipboard.writeText(text); setCopied(`Copied ${res.values.length} row${res.values.length === 1 ? '' : 's'} as JSON`) } catch { setCopied('The browser refused the clipboard') }
  }
  return (
    <div className="db-grid-wrap">
      <div className="db-gridbar">
        <label className="ss-flag" title="Leave out the columns where every row is empty (NULL or blank)"><input type="checkbox" checked={hideEmpty} onChange={e => setHideEmpty(e.target.checked)} /> Hide empty columns{empty.length ? ` (${empty.length})` : ''}</label>
        <button type="button" className="ss-btn-sm" onClick={copy} title="Each row as an object, {column: value}, the shown columns only"><Braces size={13} /> Copy as JSON</button>
        {copied && <span className="ss-ok" role="status">{copied}</span>}
      </div>
      <table className="db-grid">
        <thead><tr><th className="db-rownum">#</th>{keep.map(i => <th key={i}>{res.columns[i]}</th>)}</tr></thead>
        <tbody>
          {res.values.map((row, i) => (
            <tr key={i}><td className="db-rownum">{i + 1}</td>{keep.map(j => [row[j], j]).map(([v, j]) => <td key={j}>{v === null ? <em className="db-null">NULL</em> : v instanceof Uint8Array ? <span className="db-blob" title={cellText(v)}>{blobText(v)}</span> : String(v)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {res.values.length === 0 && <p className="ss-hint db-norows">No rows.</p>}
    </div>
  )
}

export default function DbView({ design, commit, commitTyping = commit }) {
  const dbRef = useRef(null)
  const [schema, setSchema] = useState({ tables: [] })
  const [built, setBuilt] = useState(null)
  const [panel, setPanel] = useState('query')
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  // The query being built by choosing (Build a query); kept while the tab is open.
  const [buildQ, setBuiltQ] = useState(() => emptyQuery(design.tables[0]?.id))
  // Build a query's results: folded away until Run, so the builder has the room.
  const [resOpen, setResOpen] = useState(false)
  const seeds = seedScripts(design)
  const [seedSel, setSeedSel] = useState(null)
  const current = seeds.find(x => x.id === seedSel) || seeds[0] || null
  const [genRows, setGenRows] = useState(10)
  const seedSql = enabledSeedSql(design)
  const buildSql = `${designSql(design, { withRows: true })}\n${seedSql}`
  const stale = built && built.sql !== buildSql

  const refresh = () => dbRef.current && setSchema(introspectSchema(dbRef.current))

  const rebuild = useCallback(async () => {
    const db = await createDatabase('', { foreignKeys: design.foreignKeys !== false })
    try { dbRef.current?.close() } catch { /* already closed */ }
    dbRef.current = db
    const steps = [['The design (tables and sample rows)', designSql(design, { withRows: true })], ['The seed scripts', enabledSeedSql(design)]]
    let error = null
    for (const [what, sql] of steps) {
      if (!sql.trim()) continue
      const r = runSqlScript(db, sql)
      if (!r.ok) { error = { what, text: errorText(r.error), failedSql: r.failedSql }; break }
    }
    setBuilt({ sql: `${designSql(design, { withRows: true })}\n${enabledSeedSql(design)}`, error, at: new Date() })
    setSchema(introspectSchema(db))
  }, [design])

  // Build on first open, and after "Save & rebuild" once the saved design has arrived.
  const rebuildNext = useRef(false)
  useEffect(() => {
    if (!dbRef.current || rebuildNext.current) { rebuildNext.current = false; rebuild() }
  }, [rebuild])
  useEffect(() => () => { try { dbRef.current?.close() } catch { /* closed */ } }, [])

  function run(sql = query) {
    const db = dbRef.current
    if (!db || !sql.trim()) return
    const t0 = performance.now()
    const r = runSqlScript(db, sql)
    // SQLite's change counter keeps the last write's count through a SELECT, so count only the writes.
    const changes = r.results.filter(x => x.isCommand && !/^\s*(SELECT|PRAGMA|WITH|EXPLAIN)\b/i.test(x.sql)).reduce((n, x) => n + x.rowCount, 0)
    setResult({ ...r, changes, ms: Math.round(performance.now() - t0), sql })
    refresh()
  }

  function browse(name) {
    const sql = `SELECT * FROM "${name.replace(/"/g, '""')}" LIMIT 200;`
    setQuery(sql)
    setPanel('query')
    run(sql)
  }

  // Copy what a table holds now into the design's sample rows, so the FD suggestions use it.
  const shown = result?.ok && result.results.at(-1)
  const shownTable = shown?.columns?.length && design.tables.find(t => /^SELECT \* FROM "?([^"\s;]+)"?/i.exec(result.sql)?.[1] === t.name)
  function useAsSampleRows() {
    const t = shownTable
    const rows = shown.values.slice(0, 50).map(r => t.columns.map(c => {
      const i = shown.columns.indexOf(c.name)
      return i < 0 ? '' : cellText(r[i])
    }))
    commit(updateTable(design, t.id, { rows }))
  }

  // Seed scripts: every change is saved with the design straight away.
  const setSeeds = (list, typing = false) => (typing ? commitTyping : commit)(withSeeds(design, list))
  const patchSeed = (id, patch, typing = false) => setSeeds(seeds.map(x => (x.id === id ? { ...x, ...patch } : x)), typing)
  function addSeed(name, sql) {
    const seed = { id: `seed-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, name: newSeedName(seeds, name), sql, on: true }
    return seed
  }
  async function uploadSeeds(files) {
    const added = []
    for (const f of files) added.push(addSeed(f.name, await f.text()))
    if (!added.length) return
    setSeeds([...seeds, ...added])
    setSeedSel(added.at(-1).id)
  }
  function generate() {
    const sql = generateSeed(design, genRows)
    const old = seeds.find(x => x.name === 'generated.sql')
    if (old) { patchSeed(old.id, { sql }); setSeedSel(old.id); return }
    const seed = addSeed('generated.sql', sql)
    setSeeds([...seeds, seed])
    setSeedSel(seed.id)
  }

  const lastWithRows = result?.results?.filter(r => r.columns?.length).at(-1)
  const buildSqlNow = panel === 'build' ? buildQuery(design, buildQ).sql : ''
  // One number from the live database (the builder's row counts); null if it can't be had.
  const countRows = useCallback(sql => {
    try { return dbRef.current?.exec(sql)?.[0]?.values?.[0]?.[0] ?? null } catch { return null }
  }, [])
  const results = (
    <div className={`db-results${result && panel === 'build' && result.sql !== buildSqlNow ? ' is-stale' : ''}`}>
      {result && !result.ok && <pre className="ss-err">{errorText(result.error)}{'\n\n'}In: {result.failedSql}</pre>}
      {result && panel === 'build' && result.sql !== buildSqlNow && <p className="db-stale">{result.sql ? 'These rows are from an earlier query, not the one above: press Run.' : ''}</p>}
      {result?.ok && panel === 'build' && <p className="ss-ok db-buildok">✓ {lastWithRows ? lastWithRows.values.length : 0} row{lastWithRows?.values.length === 1 ? '' : 's'} in {result.ms} ms</p>}
      {lastWithRows ? <ResultGrid res={lastWithRows} />
        : result?.ok && (panel === 'build'
          ? <p className="ss-hint db-norows">No rows came back. Look at the row counts on the left: an empty table, an INNER JOIN with no matches, or a condition nothing meets all return none.</p>
          : <p className="ss-hint db-norows">Done. Nothing to show: the last statement returns no rows.</p>)}
      {!result && <p className="ss-hint db-norows">{panel === 'build' ? 'Press Run to see the rows.' : 'Click a table on the left to browse it, or write a query above.'}</p>}
    </div>
  )

  return (
    <div className="db">
      <aside className="db-side">
        <div className="db-side-head"><Database size={15} /> <strong>Live database</strong></div>
        <button type="button" className={`ss-btn-sm${stale ? ' ss-primary' : ''}`} onClick={rebuild} title="Start again from the design and the seed script">
          <RotateCcw size={13} /> Rebuild database
        </button>
        <label className="ss-flag" title="On: SQLite refuses a row whose foreign key points at nothing. Off: the keys are only documented, as in databases built without checks (and in imported files, whose sample rows may point at rows not kept).">
          <input type="checkbox" checked={design.foreignKeys !== false} onChange={e => commit({ ...design, foreignKeys: e.target.checked ? undefined : false })} /> Check foreign keys
        </label>
        {stale && <p className="db-stale">The design or seed changed since this database was built.</p>}
        {built?.error && <pre className="ss-err">{built.error.what} stopped:{'\n'}{built.error.text}{'\n\n'}In: {built.error.failedSql}</pre>}
        <div className="db-tables">
          {schema.tables.map(t => (
            <button key={t.name} type="button" onClick={() => browse(t.name)} title={`Browse ${t.name}`}>
              <Table2 size={13} /> <span>{t.name}</span> <span className="db-count">{t.rowCount}</span>
            </button>
          ))}
        </div>
        <button type="button" className="ss-btn-sm" disabled={!dbRef.current} onClick={() => downloadBlob(new Blob([dbRef.current.export()], { type: 'application/vnd.sqlite3' }), 'database.sqlite')}>
          <Download size={13} /> Download .sqlite
        </button>
      </aside>

      <section className="db-main">
        <div className="ss-tabs-inline" role="tablist">
          <button type="button" role="tab" aria-selected={panel === 'query'} className={panel === 'query' ? 'is-on' : ''} onClick={() => setPanel('query')}>Query</button>
          <button type="button" role="tab" aria-selected={panel === 'build'} className={panel === 'build' ? 'is-on' : ''} onClick={() => setPanel('build')}><Blocks size={13} /> Build a query</button>
          <button type="button" role="tab" aria-selected={panel === 'seed'} className={panel === 'seed' ? 'is-on' : ''} onClick={() => setPanel('seed')}><Sprout size={13} /> Seed script</button>
        </div>

        {panel === 'query' ? (
          <div className="db-query">
            <div className="db-editor">
              <SqlEditor value={query} label="SQL query"
                placeholder={'Write SQL and press Ctrl+Enter.\n\nSELECT * FROM table_name;\nINSERT INTO … VALUES (…);\nUPDATE …;  DELETE …;'}
                onChange={setQuery}
                onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run() } }} />
              <div className="db-editor-bar">
                <button type="button" className="ss-btn-sm ss-primary" onClick={() => run()} disabled={!query.trim()}><Play size={13} /> Run (Ctrl+Enter)</button>
                {result && (result.ok
                  ? <span className="ss-ok">✓ {result.statementsRun} statement{result.statementsRun === 1 ? '' : 's'} in {result.ms} ms{result.changes ? `, ${result.changes} row${result.changes === 1 ? '' : 's'} changed` : ''}{lastWithRows ? `, ${lastWithRows.values.length} row${lastWithRows.values.length === 1 ? '' : 's'} returned` : ''}</span>
                  : <span className="ss-bad">✗ Stopped at statement {result.statementsRun + 1}</span>)}
                {shownTable && <button type="button" className="ss-btn-sm" onClick={useAsSampleRows} title="Copy these rows (up to 50) into the table's sample rows, so the Normalization tab can suggest dependencies from them"><Wand2 size={13} /> Use as sample rows of {shownTable.name}</button>}
              </div>
            </div>
            {results}
          </div>
        ) : panel === 'build' ? (
          <div className={`db-build${resOpen ? ' has-results' : ''}`}>
            <QueryBuilder design={design} q={buildQ} setQ={setBuiltQ} countRows={countRows} dbAt={built?.at} onRun={sql => { setQuery(sql); run(sql); setResOpen(true) }} onEdit={sql => { setQuery(sql); setPanel('query') }} />
            <button type="button" className="db-resbar" aria-expanded={resOpen} onClick={() => setResOpen(o => !o)}>
              {resOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />} Results
              {result?.ok && result.sql === buildSqlNow && <span className="db-rescount">{lastWithRows ? lastWithRows.values.length : 0} row{lastWithRows?.values.length === 1 ? '' : 's'}</span>}
              {result && result.sql !== buildSqlNow && <span className="db-rescount">not run since the last change</span>}
            </button>
            {resOpen && results}
          </div>
        ) : (
          <div className="db-seed">
            <div className="ss-pane-bar">
              <label className="ss-btn-sm ss-file"><Upload size={13} /> Upload .sql
                <input type="file" multiple accept=".sql,.txt,text/plain" onChange={async e => { const fs = [...(e.target.files || [])]; e.target.value = ''; await uploadSeeds(fs) }} />
              </label>
              <button type="button" className="ss-btn-sm" onClick={() => { const seed = addSeed('seed.sql', ''); setSeeds([...seeds, seed]); setSeedSel(seed.id) }}><FilePlus2 size={13} /> New script</button>
              <span className="ss-sep" />
              <label className="ss-flag">Rows per table <input type="number" min="1" max="200" className="ss-in db-num" value={genRows} onChange={e => setGenRows(Math.max(1, Math.min(200, +e.target.value || 1)))} /></label>
              <button type="button" className="ss-btn-sm" onClick={generate} title="Write INSERTs that respect keys, foreign keys, types, UNIQUE and simple CHECKs, into generated.sql"><Wand2 size={13} /> Generate seed data</button>
              <span className="ss-sep" />
              <button type="button" className="ss-btn-sm ss-primary" onClick={() => { rebuild(); setPanel('query') }}><RotateCcw size={13} /> Rebuild with these</button>
            </div>
            <p className="ss-hint db-seed-hint">Scripts that are ticked run in this order after the design’s tables and sample rows, every time the database is rebuilt. They’re saved with the design as you type (and in Save / Open, and the Docs zip).</p>
            <div className="db-seed-body">
              <ul className="db-seedlist" aria-label="Seed scripts">
                {seeds.map(x => (
                  <li key={x.id} className={current?.id === x.id ? 'is-on' : ''}>
                    <input type="checkbox" checked={x.on} title="Run this script on rebuild" aria-label={`Run ${x.name}`} onChange={e => patchSeed(x.id, { on: e.target.checked })} />
                    <button type="button" onClick={() => setSeedSel(x.id)} title={x.name}>{x.name}</button>
                  </li>
                ))}
                {!seeds.length && <li className="ss-hint">No seed scripts yet. Upload one, start a new one, or generate one.</li>}
              </ul>
              {current && (
                <div className="db-seededit">
                  <div className="ss-pane-bar">
                    <input className="ss-in db-seedname" aria-label="Script name" value={current.name} onChange={e => patchSeed(current.id, { name: e.target.value }, true)} />
                    <button type="button" className="ss-btn-sm" onClick={() => downloadText(current.sql, current.name.endsWith('.sql') ? current.name : `${current.name}.sql`, 'application/sql')}><Download size={13} /> Download</button>
                    <button type="button" className="ss-btn-sm ss-danger" onClick={() => { if (window.confirm(`Delete ${current.name}? (Undo brings it back.)`)) { setSeeds(seeds.filter(x => x.id !== current.id)); setSeedSel(null) } }}><Trash2 size={13} /> Delete</button>
                  </div>
                  <SqlEditor value={current.sql} label="Seed script" onChange={v => patchSeed(current.id, { sql: v }, true)}
                    placeholder={'INSERT INTO table_name (col_a, col_b) VALUES\n  (1, \'first\'),\n  (2, \'second\');'} />
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
