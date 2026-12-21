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
import { DISTRIBUTIONS } from './distributions.js'
import { writeHandoff } from './handoff.js'
import { runOnData } from './python.js'
import { FORMULAS, Result } from './results.jsx'
import { FILE, categoryColumns, fingerprint, fromCsv, groupColumns, levels, numericColumns, toCsvText, toTsv } from './table.js'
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

const ALTS = [['two-sided', 'two-sided (≠)'], ['less', 'less than (<)'], ['greater', 'greater than (>)']]
const NUMBER_TYPES = new Set(['number', 'int', 'conf', 'alpha'])

/** The tool's options for this table: saved ones where they still fit, defaults elsewhere. */
function optionsFor(t, table, saved = {}) {
  const base = t.defaults(table), out = { ...base, ...saved }
  for (const f of t.fields) {
    const v = out[f.key]
    if (['num', 'cat', 'any'].includes(f.type) && v && !table.columns.includes(v)) out[f.key] = base[f.key]
    if (f.type === 'nums') out[f.key] = (Array.isArray(v) ? v : []).filter(c => table.columns.includes(c))
    if (f.type === 'level' && out[f.of] && !levels(table, out[f.of]).includes(v)) out[f.key] = base[f.key] && levels(table, out[f.of]).includes(base[f.key]) ? base[f.key] : levels(table, out[f.of])[0] ?? ''
  }
  if (t.id === 'distribution' && !DISTRIBUTIONS[out.dist]) return base
  return out
}

/** Typed numbers from the form's text: '' in an optional field becomes NaN, meaning "not given". */
function coerce(t, o) {
  const out = { ...o }
  for (const f of t.fields) if (NUMBER_TYPES.has(f.type)) out[f.key] = out[f.key] === '' || out[f.key] === null || out[f.key] === undefined ? NaN : Number(out[f.key])
  if (t.id === 'distribution') {
    out.params = Object.fromEntries(Object.entries(o.params ?? {}).map(([k, v]) => [k, Number(v)]))
    for (const k of ['a', 'b', 'area']) out[k] = Number(o[k])
  }
  return out
}

function Field({ f, o, table, set }) {
  const v = o[f.key]
  const id = `sb-f-${f.key}`
  const columnsFor = { num: numericColumns(table), cat: categoryColumns(table), any: table.columns }[f.type]
  let control
  if (columnsFor) {
    const preferred = f.type === 'cat' ? [...groupColumns(table), ...columnsFor.filter(c => !groupColumns(table).includes(c))] : columnsFor
    control = <select id={id} value={v ?? ''} onChange={e => set({ [f.key]: e.target.value })}>
      {(f.optional || !v) && <option value="">{f.optional ? '(none)' : 'choose a column'}</option>}
      {preferred.map(c => <option key={c} value={c}>{c}</option>)}
    </select>
  } else if (f.type === 'nums') {
    const cols = numericColumns(table)
    return <fieldset className="sb-field sb-span"><legend>{f.label}</legend><div className="sb-chips">{cols.map(c => <label key={c} className="sb-chip"><input type="checkbox" checked={(v ?? []).includes(c)} onChange={e => set({ [f.key]: e.target.checked ? [...(v ?? []), c] : (v ?? []).filter(x => x !== c) })} />{c}</label>)}{!cols.length && <span className="st-muted">The table has no numeric columns.</span>}</div></fieldset>
  } else if (f.type === 'level') {
    control = <select id={id} value={v ?? ''} onChange={e => set({ [f.key]: e.target.value })}>{(o[f.of] ? levels(table, o[f.of]) : []).map(l => <option key={l} value={l}>{l}</option>)}</select>
  } else if (f.type === 'alt') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: e.target.value })}>{ALTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
  } else if (f.type === 'conf') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: Number(e.target.value) })}>{[0.8, 0.9, 0.95, 0.98, 0.99].map(c => <option key={c} value={c}>{Math.round(c * 100)}%</option>)}</select>
  } else if (f.type === 'alpha') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: Number(e.target.value) })}>{[0.01, 0.05, 0.1].map(c => <option key={c} value={c}>{c}</option>)}</select>
  } else if (f.type === 'select') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: e.target.value })}>{f.options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
  } else if (f.type === 'check') {
    return <label className="sb-field sb-check"><input type="checkbox" checked={Boolean(v)} onChange={e => set({ [f.key]: e.target.checked })} />{f.label}</label>
  } else if (f.type === 'grid') {
    return <div className="sb-field sb-span"><label htmlFor={id}>{f.label}</label><textarea id={id} rows={4} value={v ?? ''} placeholder={f.placeholder} onChange={e => set({ [f.key]: e.target.value })} /></div>
  } else {
    control = <input id={id} type={f.type === 'text' ? 'text' : 'number'} inputMode={f.type === 'text' ? undefined : 'decimal'} step={f.type === 'int' ? 1 : 'any'} min={f.min} max={f.max} value={v ?? ''} placeholder={f.placeholder ?? (f.optional ? 'optional' : '')} onChange={e => set({ [f.key]: e.target.value })} />
  }
  return <div className={`sb-field ${f.type === 'text' ? 'sb-span' : ''}`}><label htmlFor={id}>{f.label}</label>{control}</div>
}

function DistFields({ o, set }) {
  const def = DISTRIBUTIONS[o.dist]
  const pick = dist => set({ dist, params: Object.fromEntries(DISTRIBUTIONS[dist].params.map(p => [p.key, p.value])), ...(DISTRIBUTIONS[dist].discrete ? { a: 4, b: 8 } : dist === 'normal' ? { a: 1.96, b: -1.96 } : { a: 2, b: 1 }) })
  return <>
    <div className="sb-field"><label htmlFor="sb-dist">Distribution</label><select id="sb-dist" value={o.dist} onChange={e => pick(e.target.value)}>{Object.entries(DISTRIBUTIONS).map(([k, d]) => <option key={k} value={k}>{d.label}</option>)}</select></div>
    {def.params.map(p => <div key={p.key} className="sb-field"><label htmlFor={`sb-p-${p.key}`}>{p.label}</label><input id={`sb-p-${p.key}`} type="number" step={p.step ?? 'any'} min={p.min} max={p.max} value={o.params[p.key] ?? ''} onChange={e => set({ params: { ...o.params, [p.key]: e.target.value } })} /></div>)}
    <div className="sb-field"><label htmlFor="sb-mode">I want</label><select id="sb-mode" value={o.mode} onChange={e => set({ mode: e.target.value })}><option value="prob">a probability (area)</option><option value="value">a value (cutoff) for an area</option></select></div>
    {o.mode === 'prob' ? <>
      <div className="sb-field"><label htmlFor="sb-region">Region</label><select id="sb-region" value={o.region} onChange={e => set({ region: e.target.value })}>
        <option value="below">{def.discrete ? 'at most a: P(X ≤ a)' : 'below a: P(X ≤ a)'}</option><option value="above">{def.discrete ? 'at least a: P(X ≥ a)' : 'above a: P(X ≥ a)'}</option>
        <option value="between">between a and b</option><option value="outside">outside a and b (both tails)</option></select></div>
      <div className="sb-field"><label htmlFor="sb-a">a</label><input id="sb-a" type="number" step="any" value={o.a} onChange={e => set({ a: e.target.value })} /></div>
      {(o.region === 'between' || o.region === 'outside') && <div className="sb-field"><label htmlFor="sb-b">b</label><input id="sb-b" type="number" step="any" value={o.b} onChange={e => set({ b: e.target.value })} /></div>}
    </> : <>
      <div className="sb-field"><label htmlFor="sb-side">Area</label><select id="sb-side" value={o.side} onChange={e => set({ side: e.target.value })}><option value="below">below the value</option><option value="above">above the value</option><option value="middle">in the middle (two cutoffs)</option></select></div>
      <div className="sb-field"><label htmlFor="sb-area">Area (probability)</label><input id="sb-area" type="number" step="any" min="0" max="1" value={o.area} onChange={e => set({ area: e.target.value })} /></div>
    </>}
  </>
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
  const fields = t.fields.filter(f => (!f.source || f.source === (o.source ?? 'data')) && (!f.when || f.when(o)))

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
        {t.sources && <div className="sb-source" role="radiogroup" aria-label="Input">
          {[['data', 'From the table'], ['summary', 'From summary numbers']].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={(o.source ?? 'data') === k} onClick={() => setOptions({ source: k })}>{l}</button>)}
        </div>}
        <div className="sb-form">{t.id === 'distribution' ? <DistFields o={o} set={setOptions} /> : fields.map(f => <Field key={f.key} f={f} o={o} table={table} set={setOptions} />)}</div>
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
