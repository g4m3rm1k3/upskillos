// The SQL tab: the design's CREATE TABLE script (tested in a real SQLite on request) beside
// the import box, where a pasted or uploaded script is run by SQLite and read back as a design.
import { useEffect, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { createDatabase, introspectSchema, runSqlScript } from '../db-shared/dbEngine.js'
import { designFromSchema, designSql } from './model.js'
import { downloadText } from './exportPng.js'

export default function SqlView({ design, onImport }) {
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

  async function runImport(mode) {
    const db = await createDatabase()
    const r = runSqlScript(db, paste)
    if (!r.ok) { setImportMsg({ ok: false, text: `SQLite stopped: ${r.error}\n\nIn: ${r.failedSql}` }); db.close(); return }
    const schema = introspectSchema(db)
    db.close()
    if (!schema.tables.length) { setImportMsg({ ok: false, text: 'The script ran but made no tables. It needs CREATE TABLE statements.' }); return }
    onImport(designFromSchema(schema), mode)
    setImportMsg({ ok: true, text: `Built ${schema.tables.length} table${schema.tables.length === 1 ? '' : 's'}. Set each column’s “Decided by (FD)” on the Diagram tab to check normal forms: SQL doesn’t record them.` })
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
        {test && !test.ok && <pre className="ss-err">{test.text}</pre>}
        <pre className="ss-code">{sql}</pre>
      </section>
      <section className="ss-pane">
        <header className="ss-pane-bar">
          <strong>Import SQL</strong>
          <label className="ss-btn-sm ss-file"><Upload size={13} /> Upload .sql
            <input type="file" accept=".sql,.txt,text/plain" onChange={async e => { const f = e.target.files?.[0]; if (f) setPaste(await f.text()); e.target.value = '' }} />
          </label>
          <button type="button" className="ss-btn-sm ss-primary" disabled={!paste.trim()} onClick={() => runImport('replace')}>Replace design</button>
          <button type="button" className="ss-btn-sm" disabled={!paste.trim()} onClick={() => runImport('add')}>Add to design</button>
        </header>
        {importMsg && <p className={`ss-msg ${importMsg.ok ? 'ss-ok' : 'ss-bad'}`}>{importMsg.text}</p>}
        <textarea className="ss-code ss-paste" value={paste} onChange={e => setPaste(e.target.value)} spellCheck={false} aria-label="SQL to import"
          placeholder={'Paste CREATE TABLE statements here, or upload a .sql file.\n\nCREATE TABLE customer (\n  customer_id INTEGER PRIMARY KEY,\n  email TEXT NOT NULL UNIQUE\n);'} />
      </section>
    </div>
  )
}
