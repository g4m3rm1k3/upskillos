// The Data Bench: the Statistics Lab's free playground. Bring a table (a built-in data set, a CSV or
// Excel file, or pasted cells), pick any tool a statistics course uses, and watch the result redraw as
// you change it. Every result shows the Python that computes it and the spreadsheet formulas, and can be
// pinned to a results log that is kept between visits. A Python workspace runs pandas on the same table
// and can send a changed df back into it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useOpenLab } from '../../../components/desktop/useOpenLab.js'
import { CodeView, Output, PyEditor } from '../Code.jsx'
import { Tex } from '../Study.jsx'
import DataGrid from './DataGrid.jsx'
import { DATASETS, dataset } from './datasets.js'
import { writeHandoff } from './handoff.js'
import { ToolForm, coerce, optionsFor } from './fields.jsx'
import { runOnData } from './python.js'
import { FORMULAS, Result } from './results.jsx'
import { FILE, fingerprint, fromCsv, toCsvText, toTsv } from './table.js'
import { GROUPS, TOOLS, runTool, tool as toolById } from './tools.js'
import './bench.css'

const KEY = 'upskillos.statistics-lab.bench.v1'
const STARTER = `import pandas as pd

df = pd.read_csv('${FILE}')
print(df.shape)
df.describe()
`

function readBench() {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s?.table?.columns) return s } catch { /* a fresh bench */ }
  return { table: dataset('ebikes').make(), datasetId: 'ebikes', toolId: 'summary', options: {}, pinned: [], code: STARTER }
}


/** Whether Python's df (CSV text) holds different columns or values from the table. */
function differs(dfCsv, table) {
  const parsed = fromCsv(dfCsv)
  return !parsed.table || JSON.stringify([parsed.table.columns, parsed.table.rows]) !== JSON.stringify([table.columns, table.rows])
}

function readFile(file) {
  if (/\.(xlsx|xlsm)$/i.test(file.name)) {
    return file.arrayBuffer().then(async buffer => {
      const { importXlsx } = await import('../../spreadsheet-lab/engine/xlsx.js')
      const { keyToPos } = await import('../../spreadsheet-lab/engine/address.js')
      const { toText, isError } = await import('../../spreadsheet-lab/engine/values.js')
      const { wb } = importXlsx(new Uint8Array(buffer))
      const sheet = wb.sheets[0]
      let maxR = 0, maxC = 0
      for (const key of sheet.cells.keys()) { const p = keyToPos(key); maxR = Math.max(maxR, p.row); maxC = Math.max(maxC, p.col) }
      const rows = Array.from({ length: maxR + 1 }, (_, r) => Array.from({ length: maxC + 1 }, (_, c) => { const v = wb.valueAt(sheet, r, c); return v === null || isError(v) ? '' : toText(v) }))
      const quote = s => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
      return fromCsv(rows.map(r => r.map(quote).join(',')).join('\n'), file.name.replace(/\.\w+$/, ''))
    })
  }
  if (/\.xls$/i.test(file.name)) return Promise.resolve({ error: 'Older .xls files cannot be read here. Save it as .xlsx or .csv first.' })
  return file.text().then(text => fromCsv(text, file.name.replace(/\.\w+$/, '')))
}

export default function Bench() {
  const [state, setState] = useState(readBench)
  const [saved, setSaved] = useState(true)
  const [filter, setFilter] = useState('')
  const [pane, setPane] = useState('python')
  const [paste, setPaste] = useState(null)
  const [notice, setNotice] = useState('')
  const [run, setRun] = useState({ running: false, result: null, where: null })
  const [showTable, setShowTable] = useState(true)
  const token = useRef(0)
  const fileInput = useRef(null)
  const openLab = useOpenLab()
  const { table } = state
  const t = toolById(state.toolId)
  const o = useMemo(() => optionsFor(t, table, state.options[t.id]), [t, table, state.options])
  const typed = useMemo(() => coerce(t, o), [t, o])
  const result = useMemo(() => runTool(t, table, typed), [t, table, typed])
  const hash = useMemo(() => fingerprint(table), [table])
  const csv = useMemo(() => toCsvText(table), [table])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); setSaved(true) } catch { setSaved(false) }
  }, [state])

  const update = fn => setState(s => fn(s))
  const setOptions = patch => update(s => ({ ...s, options: { ...s.options, [t.id]: { ...optionsFor(t, s.table, s.options[t.id]), ...patch } } }))
  const setTable = (next, note) => { update(s => ({ ...s, table: next })); if (note) setNotice(note) }
  const pickTool = id => { update(s => ({ ...s, toolId: id })); setRun({ running: false, result: null, where: null }) }

  async function runCode(code, where, pullDf = false) {
    const my = ++token.current
    setRun({ running: true, result: null, where })
    const r = await runOnData(code, csv, { pullDf })
    if (my === token.current) setRun({ running: false, result: r, where })
  }
  function takeDf() {
    const parsed = fromCsv(run.result.df, table.name)
    if (parsed.error) { setNotice(parsed.error); return }
    setTable(parsed.table, `The table is now Python's df: ${parsed.table.rows.length} rows × ${parsed.table.columns.length} columns.`)
    setRun(r => ({ ...r, result: { ...r.result, df: null } }))
  }
  function loadDataset(id) {
    const d = dataset(id)
    if (!window.confirm(`Replace the table with "${d.label}"? Pinned results keep their numbers.`)) return
    update(s => ({ ...s, table: d.make(), datasetId: id }))
    setNotice(`Loaded "${d.label}": ${d.about}`)
  }
  async function importFile(file) {
    if (!file) return
    try {
      const parsed = await readFile(file)
      if (parsed.error) { setNotice(parsed.error); return }
      update(s => ({ ...s, table: parsed.table, datasetId: null }))
      setNotice(`Opened ${file.name}: ${parsed.table.rows.length} rows × ${parsed.table.columns.length} columns. Check the # and Aa marks: a column of numbers marked Aa has some text in it.`)
    } catch (e) { setNotice(`Could not read ${file.name}: ${e.message}`) }
  }
  function usePaste() {
    const parsed = fromCsv(paste, 'pasted data')
    if (parsed.error) { setNotice(parsed.error); return }
    update(s => ({ ...s, table: parsed.table, datasetId: null })); setPaste(null)
    setNotice(`Pasted ${parsed.table.rows.length} rows × ${parsed.table.columns.length} columns.`)
  }
  const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => setNotice(`Copied ${what}.`), () => setNotice('The browser did not allow copying.'))
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${(table.name || 'data').replace(/[^\w-]+/g, '_')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
  function toSpreadsheet() {
    try { writeHandoff(table, excel, excel ? t.label : null) } catch { setNotice('Browser storage is full, so the table cannot be handed over. Use "Copy for a spreadsheet" instead.'); return }
    openLab('spreadsheet-lab', `?from=statistics-bench&at=${Date.now()}`).catch(e => setNotice(e.message))
  }
  function pin() {
    if (result.error) return
    const card = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, toolId: t.id, label: t.label, opts: o, result, hash, dataName: table.name, at: new Date().toISOString() }
    update(s => ({ ...s, pinned: [card, ...s.pinned] }))
    setNotice(`Pinned "${t.label}" to your results below.`)
  }

  const q = filter.trim().toLowerCase()
  const visible = TOOLS.filter(x => !q || `${x.label} ${x.blurb} ${x.group}`.toLowerCase().includes(q))
  const code = result.error ? null : t.python(typed)
  const excel = !result.error && t.excel ? t.excel(table, typed) : null

  return <div className="sb-bench">
    <header className="sb-head">
      <div className="st-eyebrow">Data Bench</div>
      <h1>Your data. Every tool.</h1>
      <p>Bring a table, pick a tool, and change anything: the result redraws as you go. Each result shows the Python that computes it and the spreadsheet formulas, so you can check it and use it in your own work.</p>
    </header>
    {!saved && <p role="status" className="sb-warn">Browser storage is full or unavailable: the bench works, but will not be kept after this window closes. Unpin some results to make room.</p>}
    {notice && <p role="status" className="sb-notice">{notice} <button type="button" className="sb-icon" aria-label="Dismiss" onClick={() => setNotice('')}>×</button></p>}

    <section className="st-card sb-data">
      <div className="sb-data-bar">
        <div className="sb-field"><label htmlFor="sb-dataset">Start from</label>
          <select id="sb-dataset" value="" onChange={e => e.target.value && loadDataset(e.target.value)}><option value="">a data set…</option>{DATASETS.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}</select></div>
        <button type="button" onClick={() => fileInput.current?.click()}>Open a file (.csv, .xlsx)</button>
        <input ref={fileInput} type="file" accept=".csv,.tsv,.txt,.xlsx,.xlsm,.xls" hidden onChange={e => { importFile(e.target.files?.[0]); e.target.value = '' }} />
        <button type="button" onClick={() => setPaste('')}>Paste cells</button>
        <span className="sb-spacer" />
        <button type="button" onClick={() => copy(toTsv(table), 'the table: paste it at cell A1 of any spreadsheet')}>Copy for a spreadsheet</button>
        <button type="button" onClick={download}>Download CSV</button>
        <button type="button" onClick={toSpreadsheet}>Open in Spreadsheet Lab</button>
        <button type="button" className="st-ghost" aria-expanded={showTable} onClick={() => setShowTable(!showTable)}>{showTable ? 'Hide the table' : 'Show the table'}</button>
      </div>
      <p className="sb-data-name"><strong>{table.name}</strong>{state.datasetId ? ` · ${dataset(state.datasetId).about}` : ''} Python reads it as <code>{FILE}</code>.</p>
      {paste !== null && <div className="sb-paste">
        <label htmlFor="sb-paste">Paste cells copied from a spreadsheet, or CSV text. The first row is the column names.</label>
        <textarea id="sb-paste" rows={6} value={paste} onChange={e => setPaste(e.target.value)} placeholder={'x\ty\n1\t2.5\n2\t3.1'} />
        <div className="st-actions"><button type="button" className="st-primary" onClick={usePaste} disabled={!paste.trim()}>Use these cells</button><button type="button" className="st-ghost" onClick={() => setPaste(null)}>Cancel</button></div>
      </div>}
      {showTable && <DataGrid table={table} onChange={next => setTable(next)} />}
    </section>

    <div className="sb-work">
      <nav className="sb-tools" aria-label="Tools">
        <input type="search" className="sb-search" placeholder="Find a tool…" aria-label="Find a tool" value={filter} onChange={e => setFilter(e.target.value)} />
        {GROUPS.map(g => { const items = visible.filter(x => x.group === g); return items.length > 0 && <div key={g} className="sb-group">
          <div className="sb-group-name">{g}</div>
          <ul>{items.map(x => <li key={x.id}><button type="button" aria-current={x.id === t.id ? 'true' : undefined} onClick={() => pickTool(x.id)}>{x.label}</button></li>)}</ul>
        </div> })}
        {!visible.length && <p className="st-muted">No tool matches "{filter}".</p>}
      </nav>

      <section className="st-card sb-panel" aria-labelledby="sb-tool-title">
        <div className="sb-panel-head">
          <div><div className="st-eyebrow">{t.group}</div><h2 id="sb-tool-title">{t.label}</h2><p className="st-muted">{t.blurb}</p></div>
          <button type="button" className="st-primary" disabled={Boolean(result.error)} onClick={pin}>Pin this result</button>
        </div>
        <ToolForm t={t} o={o} table={table} set={setOptions} />
        <div className="sb-result" aria-live="polite"><Result r={result} onChange={patch => setOptions(patch)} /></div>
        {!result.error && <>
          <div className="st-tabs sb-panes" role="tablist" aria-label="Check it another way">
            {[['python', 'Python'], ['sheet', 'Spreadsheet'], ['formula', 'Formula']].filter(([k]) => k !== 'sheet' || excel).filter(([k]) => k !== 'formula' || FORMULAS[t.id]).map(([k, l]) =>
              <button key={k} type="button" role="tab" aria-selected={pane === k} onClick={() => setPane(k)}>{l}</button>)}
          </div>
          {pane === 'python' && <div>
            <CodeView code={code} label={`Python for ${t.label}`} />
            <div className="st-actions">
              <button type="button" className="st-primary" disabled={run.running} onClick={() => runCode(code, 'tool')}>▶ {run.running && run.where === 'tool' ? 'Running…' : 'Run it in Python'}</button>
              <button type="button" onClick={() => copy(code, 'the Python')}>Copy</button>
              <button type="button" onClick={() => { update(s => ({ ...s, code })); document.getElementById('sb-workspace')?.scrollIntoView({ behavior: 'smooth' }) }}>Edit it in the workspace</button>
            </div>
            {run.where === 'tool' && <Output result={run.result} running={run.running} />}
          </div>}
          {pane === 'sheet' && excel && <div>
            <p className="st-muted">With the table pasted at cell A1 (use "Copy for a spreadsheet" above), these work as written in Excel, Google Sheets and the Spreadsheet Lab. A formula with a name in it, such as t or n, needs that value put in first.</p>
            <div className="st-actions"><button type="button" className="st-primary" onClick={toSpreadsheet}>Open the table and these formulas in Spreadsheet Lab</button></div>
            <table className="st-table sb-kv"><tbody>{excel.map(([label, f]) => <tr key={label}><th className="st-text">{label}</th><td className="st-text"><code>{f}</code></td><td>{f.startsWith('=') && <button type="button" className="sb-icon" aria-label={`Copy ${label}`} onClick={() => copy(f, 'the formula')}>⧉</button>}</td></tr>)}</tbody></table>
          </div>}
          {pane === 'formula' && FORMULAS[t.id] && <div className="sb-formula"><Tex display>{FORMULAS[t.id]}</Tex></div>}
        </>}
      </section>
    </div>

    <section className="st-card" id="sb-workspace">
      <div className="st-section-title"><div><div className="st-eyebrow">Python workspace</div><h2>Anything the tools don't do</h2></div><span className="st-badge">pandas · scipy · statsmodels</span></div>
      <p className="st-muted">The table is in {FILE}. Compute a new column (<code>df['ratio'] = df['a'] / df['b']</code>), filter rows, reshape: then send <code>df</code> back to the table and every tool can use it.</p>
      <div className="st-workbench">
        <div>
          <PyEditor label="Workspace" code={state.code ?? STARTER} onChange={c => update(s => ({ ...s, code: c }))} onRun={() => runCode(state.code ?? STARTER, 'workspace', true)} disabled={run.running} />
          <div className="st-actions">
            <button type="button" className="st-primary" disabled={run.running} onClick={() => runCode(state.code ?? STARTER, 'workspace', true)}>▶ {run.running && run.where === 'workspace' ? 'Running…' : 'Run'}</button>
            <button type="button" className="st-ghost" onClick={() => update(s => ({ ...s, code: STARTER }))}>Start again</button>
          </div>
        </div>
        <div>
          <Output result={run.where === 'workspace' ? run.result : null} running={run.running && run.where === 'workspace'} empty="Run the code: it prints and draws here." />
          {run.where === 'workspace' && run.result?.df && differs(run.result.df, table) && <div className="sb-notice">
            Your <code>df</code> is not the table any more. <button type="button" className="st-primary" onClick={takeDf}>Make it the table</button>
          </div>}
        </div>
      </div>
    </section>

    <section className="sb-pinned" aria-labelledby="sb-pinned-title">
      <div className="st-section-title"><div><div className="st-eyebrow">Results</div><h2 id="sb-pinned-title">Pinned results</h2></div>
        {state.pinned.length > 0 && <button type="button" className="st-ghost" onClick={() => { if (window.confirm('Remove every pinned result?')) update(s => ({ ...s, pinned: [] })) }}>Clear all</button>}</div>
      {!state.pinned.length && <p className="st-muted">Pin a result to keep it here, with the settings that made it: a record of an analysis, kept between visits.</p>}
      {state.pinned.map(card => <article key={card.id} className="st-card sb-card">
        <header>
          <div><h3>{card.label}</h3><p className="st-muted">{card.dataName} · {new Date(card.at).toLocaleString()}{card.hash !== hash ? ' · the table has changed since' : ''}</p></div>
          <div className="st-actions">
            <button type="button" onClick={() => { update(s => ({ ...s, toolId: card.toolId, options: { ...s.options, [card.toolId]: card.opts } })); document.querySelector('.sb-panel')?.scrollIntoView({ behavior: 'smooth' }) }}>Open these settings</button>
            <button type="button" className="st-ghost" aria-label={`Remove ${card.label}`} onClick={() => update(s => ({ ...s, pinned: s.pinned.filter(c => c.id !== card.id) }))}>Remove</button>
          </div>
        </header>
        <Result r={card.result} />
      </article>)}
    </section>
  </div>
}
