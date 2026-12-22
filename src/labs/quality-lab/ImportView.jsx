// Importing a CSV: from a CMM, a digital gauge, or a spreadsheet. Choose the file, check which
// column is which (guessed, and remembered for next time), see what will be added, import.
import { useMemo, useRef, useState } from 'react'
import { FileUp, Upload } from 'lucide-react'
import { ROLES, guessMapping, parseCsv, recordsFrom, signatureOf } from './engine/parse.js'
import { importRecords } from './importer.js'
import { rememberMapping, rememberedMapping } from './store.js'
import { sampleCmmCsv } from './templates.js'
import { Why } from './ui.jsx'

export default function ImportView({ study, item, commit, done }) {
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  const [mapping, setMapping] = useState(null)
  const [size, setSize] = useState(item.sampleSize || 1)
  const [result, setResult] = useState('')
  const [addMissing, setAddMissing] = useState(item.characteristics.length === 0)
  const fileRef = useRef(null)
  const csv = useMemo(() => (text.trim() ? parseCsv(text) : null), [text])
  const load = (t, n) => {
    setText(t); setName(n); setResult('')
    const c = parseCsv(t)
    const sig = signatureOf(c.headers)
    const saved = rememberedMapping(sig)
    setMapping(saved ? { ...saved, remembered: true } : guessMapping(c.headers, c.rows))
  }
  const preview = useMemo(() => (csv && mapping ? recordsFrom(csv, mapping) : null), [csv, mapping])
  const setRole = (role, col) => setMapping(m => {
    const roles = { ...m.roles }
    for (const k of Object.keys(roles)) if (roles[k] === col) delete roles[k]
    if (col !== '') roles[role] = Number(col)
    if (col === '') delete roles[role]
    const layout = roles.value != null ? 'long' : 'wide'
    return { ...m, roles, layout, measures: layout === 'wide' ? guessMapping(csv.headers, csv.rows).measures.filter(i => !Object.values(roles).includes(i)) : [], remembered: false }
  })
  const toggleMeasure = i => setMapping(m => ({ ...m, measures: m.measures.includes(i) ? m.measures.filter(x => x !== i) : [...m.measures, i].sort((a, b) => a - b) }))

  const run = () => {
    try {
      const out = importRecords(study, item.id, preview.records, { sampleSize: size, addMissing })
      rememberMapping(signatureOf(csv.headers), { roles: mapping.roles, layout: mapping.layout, measures: mapping.measures })
      commit(out.study)
      setResult(`Imported ${out.readings} readings as ${out.samples} samples${out.created.length ? `, and added ${out.created.length} characteristics (${out.created.map(c => c.balloon || c.name).join(', ')})` : ''}.${out.unknown.length ? ` Not imported, because ${item.name} has no such characteristic: ${out.unknown.join(', ')}.` : ''} The column matching is remembered for files with these headings.`)
      setText(''); setMapping(null)
    } catch (e) { setResult(e.message) }
  }

  const records = preview?.records ?? []
  const balloons = [...new Set(records.flatMap(r => r.readings.map(x => x.balloon || x.name)))]
  const k = t => String(t ?? '').trim().toLowerCase()
  const unknown = [...new Set(records.flatMap(r => r.readings).filter(x => !item.characteristics.some(c => (x.balloon && k(c.balloon) === k(x.balloon)) || k(c.name) === k(x.name))).map(x => x.balloon && x.balloon !== x.name ? `${x.balloon} ${x.name}` : x.name))]
  return (
    <div className="ql-page">
      <Why id="import" title="Importing files: long and wide" more={<>
        <p><b>Long</b> files have one row per reading, with a column saying which feature it is: what a CMM report or a database export looks like. <b>Wide</b> files have one row per part and one column per feature: what a hand-filled inspection spreadsheet looks like. Both work.</p>
        <p>Rows are grouped into parts by the serial number column (or the time, or the subgroup column if there is one). Parts are then grouped into samples of the size you choose, in file order. Characteristics the item does not have yet are added, with tolerances from the file when it has them.</p>
      </>}>
        <p>Bring in readings from a CMM, a digital gauge or a spreadsheet saved as CSV. Check the column matching below once; the lab remembers it for every file with the same headings.</p>
      </Why>

      <section className="ql-card ql-drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) f.text().then(t => load(t, f.name)) }}>
        <FileUp size={26} />
        <p>Drop a CSV file here, or</p>
        <div className="ql-actions">
          <button type="button" className="ql-btn is-primary" onClick={() => fileRef.current?.click()}><Upload size={15} /> Choose a file</button>
          <button type="button" className="ql-btn" onClick={() => load(sampleCmmCsv(), 'sample-cmm-export.csv')}>Try a sample CMM export</button>
        </div>
        <input ref={fileRef} type="file" accept=".csv,.txt,.tsv,text/csv" hidden onChange={e => { const f = e.target.files?.[0]; if (f) f.text().then(t => load(t, f.name)); e.target.value = '' }} />
        <details><summary>…or paste the text</summary><textarea rows={5} aria-label="CSV text" onChange={e => load(e.target.value, 'pasted')} /></details>
      </section>

      {result && <p className="ql-msg" role="status">{result} {done && <button type="button" className="ql-link" onClick={done}>See the overview</button>}</p>}

      {csv && mapping && (
        <>
          <section className="ql-card">
            <h3>Columns in {name} {mapping.remembered && <span className="ql-tag">remembered</span>}</h3>
            <p className="ql-muted">{csv.rows.length} rows · read as a <b>{mapping.layout}</b> file ({mapping.layout === 'long' ? 'one row per reading' : 'one row per part'}).</p>
            <div className="ql-grid-wrap">
              <table className="ql-table ql-map">
                <thead><tr><th>Column</th><th>First values</th><th>Is</th></tr></thead>
                <tbody>
                  {csv.headers.map((h, i) => {
                    const role = Object.entries(mapping.roles).find(([, c]) => c === i)?.[0] ?? ''
                    return (
                      <tr key={i}>
                        <td><b>{h || `(column ${i + 1})`}</b></td>
                        <td className="ql-muted">{csv.rows.slice(0, 3).map(r => r[i]).join(' · ')}</td>
                        <td>
                          <select value={role} aria-label={`What is ${h}`} onChange={e => setRole(e.target.value, e.target.value ? i : '')}>
                            <option value="">{mapping.layout === 'wide' && mapping.measures.includes(i) ? 'A characteristic (measured)' : '—'}</option>
                            {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label} — {r.hint}</option>)}
                          </select>
                          {mapping.layout === 'wide' && !role && (
                            <label className="ql-check is-inline"><input type="checkbox" checked={mapping.measures.includes(i)} onChange={() => toggleMeasure(i)} /> measured</label>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <section className="ql-card">
            <h3>What will be added</h3>
            <label className="ql-inline">Parts per sample <input type="number" min={1} max={25} value={size} onChange={e => setSize(Math.max(1, Math.min(25, Number(e.target.value) || 1)))} /></label>
            <p>{records.length} parts with {records.reduce((a, r) => a + r.readings.length, 0)} readings of {balloons.length} characteristics ({balloons.slice(0, 12).join(', ')}{balloons.length > 12 ? '…' : ''}) → about {Math.ceil(records.length / size)} samples into <b>{item.name}</b>.</p>
            {unknown.length > 0 && (
              <div className="ql-banner is-warn">
                <span>{unknown.length} characteristic{unknown.length > 1 ? 's' : ''} in the file {unknown.length > 1 ? 'are' : 'is'} not on {item.name}: {unknown.slice(0, 10).join(', ')}{unknown.length > 10 ? '…' : ''}.</span>
                <label className="ql-check"><input type="checkbox" checked={addMissing} onChange={e => setAddMissing(e.target.checked)} /> Add {unknown.length > 1 ? 'them' : 'it'} as new characteristics (otherwise {unknown.length > 1 ? 'their' : 'its'} readings are left out)</label>
              </div>
            )}
            {preview.bad.length > 0 && <p className="ql-bad">{preview.bad.length} cells are not numbers and will be skipped (first: row {preview.bad[0].row}, {preview.bad[0].column}: “{preview.bad[0].text}”).</p>}
            {mapping.layout === 'long' && mapping.roles.balloon == null && mapping.roles.name == null && <p className="ql-bad">Choose which column says the feature (Balloon or Feature).</p>}
            <button type="button" className="ql-btn is-primary" disabled={!records.length || (mapping.layout === 'long' && mapping.roles.balloon == null && mapping.roles.name == null)} onClick={run}><Upload size={15} /> Import readings</button>
          </section>
        </>
      )}
    </div>
  )
}
