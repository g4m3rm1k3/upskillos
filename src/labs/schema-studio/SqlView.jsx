// The SQL tab: the design's CREATE TABLE script (tested in a real SQLite on request) beside
// the import box, where a pasted or uploaded script is run by SQLite and read back as a design,
// or a database file is opened and read the same way. Importing also fills in what the tables
// already say in the document (links.js fillFromDesign).
import { useEffect, useState } from 'react'
import { Database, Download, Upload } from 'lucide-react'
import { createDatabase, introspectSchema, openDatabaseFile, runSqlScript } from '../db-shared/dbEngine.js'
import { designFromSchema, designSql } from './model.js'
import { downloadText } from './exportPng.js'
import { errorText } from './DbView.jsx'
import { validateDesign } from './validate.js'
import SqlEditor from './SqlEditor.jsx'

// What an import added to the document, as a sentence ('' if nothing).
function filledText(added) {
  if (!added) return ''
  const parts = [[added.candidates, 'entity', 'entities', '2.1'], [added.glossary, 'glossary term', 'glossary terms', '0.3'], [added.rules, 'rule', 'rules', '1.3']]
    .filter(([n]) => n).map(([n, one, many, sec]) => `${n} ${n === 1 ? one : many} (${sec})`)
  return parts.length ? ` The document got ${parts.join(', ')}.` : ''
}

export default function SqlView({ design, onImport }) {
  const [withRows, setWithRows] = useState(true)
  const [test, setTest] = useState(null)
  const [paste, setPaste] = useState('')
  const [importMsg, setImportMsg] = useState(null)
  // A database file read and waiting for Replace or Add: { name, schema }.
  const [dbFile, setDbFile] = useState(null)
  const generated = designSql(design, { withRows })
  // The schema pane is editable: null means it shows the generated SQL; text means edits not yet applied.
  const [draft, setDraft] = useState(null)
  const [applyMsg, setApplyMsg] = useState(null)
  const sql = draft ?? generated
  useEffect(() => setTest(null), [sql])

  // Run the edited script in a fresh SQLite and rebuild the diagram from what it made, keeping
  // positions and FDs where names still match (mergeFromSql).
  async function applyDraft() {
    const db = await createDatabase()
    const r = runSqlScript(db, draft)
    if (!r.ok) { setApplyMsg({ ok: false, text: `SQLite stopped: ${errorText(r.error)}\n\nIn: ${r.failedSql}` }); db.close(); return }
    const schema = introspectSchema(db)
    db.close()
    onImport(designFromSchema(schema), 'merge')
    setDraft(null)
    setApplyMsg({ ok: true, text: `Applied: the diagram now has ${schema.tables.length} table${schema.tables.length === 1 ? '' : 's'}.` })
  }

  async function runTest() {
    const db = await createDatabase('', { foreignKeys: design.foreignKeys !== false })
    const r = runSqlScript(db, sql)
    db.close()
    setTest(r.ok ? { ok: true, text: `SQLite ran all ${r.statementsRun} statements without an error.` } : { ok: false, text: `${errorText(r.error)}\n\nIn: ${r.failedSql}` })
  }

  async function runImport(mode) {
    const db = await createDatabase()
    const r = runSqlScript(db, paste)
    if (!r.ok) { setImportMsg({ ok: false, text: `SQLite stopped: ${errorText(r.error)}\n\nIn: ${r.failedSql}` }); db.close(); return }
    const schema = introspectSchema(db)
    db.close()
    if (!schema.tables.length) { setImportMsg({ ok: false, text: 'The script ran but made no tables. It needs CREATE TABLE statements.' }); return }
    const added = onImport(designFromSchema(schema), mode, { fill: true })
    setImportMsg({ ok: true, text: `Built ${schema.tables.length} table${schema.tables.length === 1 ? '' : 's'}.${filledText(added)} Set each column’s “Decided by (FD)” on the Diagram tab to check normal forms: SQL doesn’t record them.` })
  }

  // A database file: read its tables, keys and up to 40 rows of each, to Replace or Add.
  async function readDbFile(file) {
    setImportMsg(null)
    try {
      const db = await openDatabaseFile(await file.arrayBuffer())
      const schema = introspectSchema(db)
      db.close()
      if (!schema.tables.length) { setImportMsg({ ok: false, text: `${file.name} has no tables.` }); return }
      setDbFile({ name: file.name, schema })
    } catch (e) {
      setImportMsg({ ok: false, text: `Couldn’t open ${file.name}: ${e.message}` })
    }
  }
  function applyDbFile(mode) {
    const { name, schema } = dbFile
    const imported = designFromSchema(schema)
    // Keys that point at something not unique, or sample rows cut short while tables are
    // linked: rebuilding with checks on would fail, so they start off (the file's own way).
    const mismatch = validateDesign(imported).some(p => /foreign key mismatch/.test(p.text))
    const cut = schema.relationships.length > 0 && schema.tables.some(t => t.rowCount > t.previewRows.length)
    if (mismatch || cut) imported.foreignKeys = false
    const added = onImport(imported, mode, { fill: true, name: name.replace(/\.[^.]+$/, '') })
    const rows = schema.tables.reduce((n, t) => n + t.rowCount, 0)
    const fkNote = imported.foreignKeys === false
      ? ` Foreign key checks are off (Database tab): ${mismatch ? 'some keys point at columns that aren’t unique, which SQLite only allows unchecked' : 'only some rows were kept, so some keys point at rows that aren’t there'}.`
      : ''
    setImportMsg({ ok: true, text: `Opened ${name}: ${schema.tables.length} tables (${rows.toLocaleString()} rows; up to 40 of each kept as sample rows).${filledText(added)}${fkNote} On the Docs tab, the “to check” list shows what the document still needs.` })
    setDbFile(null)
  }

  return (
    <div className="ss-sqlview">
      <section className="ss-pane">
        <header className="ss-pane-bar">
          <strong>SQL schema</strong>
          <label className="ss-flag"><input type="checkbox" checked={withRows} onChange={e => setWithRows(e.target.checked)} /> Include sample rows as INSERTs</label>
          <button type="button" className="ss-btn-sm" onClick={runTest}>Test in SQLite</button>
          <button type="button" className="ss-btn-sm" onClick={() => navigator.clipboard?.writeText(sql)}>Copy</button>
          <button type="button" className="ss-btn-sm" onClick={() => downloadText(sql, 'schema.sql', 'application/sql')}><Download size={13} /> Download .sql</button>
          {test && <span className={test.ok ? 'ss-ok' : 'ss-bad'}>{test.ok ? '✓ ' : '✗ '}{test.text.split('\n')[0]}</span>}
        </header>
        {draft !== null && (
          <div className="ss-draftbar">
            <span>Edited. Apply runs it in SQLite and redraws the diagram (positions and FDs are kept where names match).</span>
            <button type="button" className="ss-btn-sm ss-primary" onClick={applyDraft}>Apply to diagram</button>
            <button type="button" className="ss-btn-sm" onClick={() => { setDraft(null); setApplyMsg(null) }}>Discard edits</button>
          </div>
        )}
        {applyMsg && <p className={`ss-msg ${applyMsg.ok ? 'ss-ok' : 'ss-bad'}`}>{applyMsg.text}</p>}
        {test && !test.ok && <pre className="ss-err">{test.text}</pre>}
        <SqlEditor value={sql} label="SQL schema (editable)" onChange={v => { setDraft(v); setApplyMsg(null) }} />
      </section>
      <section className="ss-pane">
        <header className="ss-pane-bar">
          <strong>Import SQL</strong>
          <label className="ss-btn-sm ss-file"><Upload size={13} /> Upload .sql
            <input type="file" accept=".sql,.txt,text/plain" onChange={async e => { const f = e.target.files?.[0]; if (f) setPaste(await f.text()); e.target.value = '' }} />
          </label>
          <button type="button" className="ss-btn-sm ss-primary" disabled={!paste.trim()} onClick={() => runImport('replace')}>Replace design</button>
          <button type="button" className="ss-btn-sm" disabled={!paste.trim()} onClick={() => runImport('add')}>Add to design</button>
          <span className="ss-sep" />
          <label className="ss-btn-sm ss-file" title="A SQLite database file (.sqlite, .db, or another extension such as .tooldb). It is read here; the file isn't changed."><Database size={13} /> Open a database file
            <input type="file" aria-label="Open a database file" onChange={e => { const f = e.target.files?.[0]; if (f) readDbFile(f); e.target.value = '' }} />
          </label>
        </header>
        {dbFile && (
          <div className="ss-draftbar" role="group" aria-label="Database file">
            <span><b>{dbFile.name}</b>: {dbFile.schema.tables.length} tables, {dbFile.schema.relationships.length} foreign keys, {dbFile.schema.tables.filter(t => t.rowCount).length} with rows.</span>
            <button type="button" className="ss-btn-sm ss-primary" onClick={() => applyDbFile('replace')}>Replace design</button>
            <button type="button" className="ss-btn-sm" onClick={() => applyDbFile('add')}>Add to design</button>
            <button type="button" className="ss-btn-sm" onClick={() => setDbFile(null)}>Cancel</button>
          </div>
        )}
        {importMsg && <p className={`ss-msg ${importMsg.ok ? 'ss-ok' : 'ss-bad'}`}>{importMsg.text}</p>}
        <SqlEditor value={paste} onChange={setPaste} label="SQL to import"
          placeholder={'Paste CREATE TABLE statements here, or upload a .sql file.\n\nCREATE TABLE customer (\n  customer_id INTEGER PRIMARY KEY,\n  email TEXT NOT NULL UNIQUE\n);'} />
      </section>
    </div>
  )
}
