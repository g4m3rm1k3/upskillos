// Setting up an item: its name and sample size, and its characteristics, typed one at a time or
// pasted as a balloon list from a drawing or a spreadsheet.
import { useMemo, useState } from 'react'
import { ClipboardPaste, Plus, Trash2 } from 'lucide-react'
import * as M from './model.js'
import { parseBalloonList, toleranceText } from './engine/parse.js'
import { chartKindFor, CHART_NAMES } from './engine/spc.js'
import { Why } from './ui.jsx'

const EXAMPLE = `1  Bore diameter     12.000 ±0.010 mm
2  Overall length    45.00 +0.05 -0.02
3  Hole position     0.10 max
4  Slot width        8.00 ±0.03
5  Thread depth      15.0 min`

const numOrNull = t => (String(t).trim() === '' ? null : Number(String(t).replace(',', '.')))

export default function Setup({ study, item, commit }) {
  const [paste, setPaste] = useState('')
  const parsed = useMemo(() => (paste.trim() ? parseBalloonList(paste) : null), [paste])
  const set = patch => commit(M.updateItem(study, item.id, patch))
  const setChar = (c, patch) => commit(M.updateCharacteristic(study, item.id, c.id, patch))
  const n = item.sampleSize || 1
  return (
    <div className="ql-page">
      <Why id="setup" title="Setting up: what an item and a characteristic are" more={<>
        <p>An <b>item</b> is the thing you track: a part number, a product, a service. A <b>characteristic</b> is one thing you measure on it, with its tolerance — on a drawing, each balloon. Most parts have a few characteristics that matter far more than the rest (fits, seals, safety). Start with those; you do not have to chart every balloon.</p>
        <p><b>Sample size</b> decides the chart. Measuring one part at a time (or one batch, one ticket) gives an individuals chart. Measuring 2 to 9 consecutive parts each time gives an X-bar and R chart, which sees small shifts sooner because averages are steadier. Ten or more gives X-bar and S. Three to five is the classic choice for machined parts.</p>
        <p>Decimals set how readings are shown. Use one more decimal than the tolerance has, and make sure your gauge resolves at least a tenth of the tolerance.</p>
      </>}>
        <p>Name the item, choose how many parts you measure each time, and list its characteristics. The quickest way: copy the balloon list from your drawing or inspection sheet and paste it below.</p>
      </Why>

      <section className="ql-card ql-form">
        <h3>Item</h3>
        <div className="ql-form-grid">
          <label>Name <input value={item.name} onChange={e => set({ name: e.target.value })} /></label>
          <label>Part number / revision <input value={item.number} onChange={e => set({ number: e.target.value })} /></label>
          <label>Each reading is of a
            <input value={item.piece ?? 'Part'} onChange={e => set({ piece: e.target.value })} placeholder="Part, Batch, Ticket…" />
          </label>
          <label>{item.piece || 'Part'}s per sample
            <input type="number" min={1} max={25} value={n} onChange={e => set({ sampleSize: Math.max(1, Math.min(25, Number(e.target.value) || 1)) })} />
            <small>{CHART_NAMES[chartKindFor(n)]} chart</small>
          </label>
          <label className="is-wide">Notes <textarea rows={2} value={item.notes} onChange={e => set({ notes: e.target.value })} placeholder="Material, operation, machine, how often you measure…" /></label>
        </div>
      </section>

      <section className="ql-card">
        <h3>Characteristics</h3>
        {item.characteristics.length === 0 ? <p className="ql-muted">None yet. Paste a balloon list below, or add one at a time.</p> : (
          <div className="ql-grid-wrap">
            <table className="ql-table ql-chars">
              <thead><tr><th>Balloon</th><th>Name</th><th className="is-num">Nominal</th><th className="is-num">Lower limit</th><th className="is-num">Upper limit</th><th>Unit</th><th className="is-num">Decimals</th><th>Reads as</th><th /></tr></thead>
              <tbody>
                {item.characteristics.map(c => (
                  <tr key={c.id}>
                    <td><input className="is-short" value={c.balloon} aria-label="Balloon" onChange={e => setChar(c, { balloon: e.target.value })} /></td>
                    <td><input value={c.name} aria-label="Name" onChange={e => setChar(c, { name: e.target.value })} /></td>
                    {['nominal', 'lsl', 'usl'].map(k => (
                      <td key={k}><input className="is-num" inputMode="decimal" aria-label={k} defaultValue={c[k] ?? ''} key={`${c.id}-${k}-${c[k]}`} onBlur={e => { const v = numOrNull(e.target.value); if (v !== c[k] && !Number.isNaN(v)) setChar(c, { [k]: v }) }} /></td>
                    ))}
                    <td><input className="is-short" value={c.unit} aria-label="Unit" onChange={e => setChar(c, { unit: e.target.value })} /></td>
                    <td><input className="is-short is-num" type="number" min={0} max={6} value={c.decimals} aria-label="Decimals" onChange={e => setChar(c, { decimals: Math.max(0, Math.min(6, Number(e.target.value) || 0)) })} /></td>
                    <td className="ql-tol">{toleranceText(c)}</td>
                    <td><button type="button" className="ql-icon is-danger" aria-label={`Delete ${c.name}`} title="Delete (and its readings)" onClick={() => { if (window.confirm(`Delete ${c.name} and all its readings?`)) commit(M.removeCharacteristic(study, item.id, c.id)) }}><Trash2 size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button type="button" className="ql-btn" onClick={() => commit(M.addCharacteristics(study, item.id, [{ balloon: String(item.characteristics.length + 1), name: 'New characteristic' }]).study)}><Plus size={15} /> Add one</button>
      </section>

      <section className="ql-card">
        <h3><ClipboardPaste size={16} /> Paste a balloon list</h3>
        <p className="ql-muted">One characteristic per line: balloon, name, then the tolerance as the drawing writes it. Columns copied from a spreadsheet work too. Understood: <code>12.000 ±0.010</code>, <code>45.00 +0.05 -0.02</code>, <code>6.0 5.988 6.012</code>, <code>5.988 - 6.012</code>, <code>0.10 max</code>, <code>15.0 min</code>.</p>
        <textarea rows={7} className="ql-paste" value={paste} onChange={e => setPaste(e.target.value)} placeholder={EXAMPLE} aria-label="Balloon list" />
        {!paste && <button type="button" className="ql-link" onClick={() => setPaste(EXAMPLE)}>Fill in an example</button>}
        {parsed && (
          <>
            {parsed.rows.length > 0 && (
              <table className="ql-table ql-preview">
                <thead><tr><th>Balloon</th><th>Name</th><th>Tolerance</th><th className="is-num">Lower</th><th className="is-num">Upper</th></tr></thead>
                <tbody>{parsed.rows.map((r, i) => <tr key={i}><td>{r.balloon}</td><td>{r.name}</td><td>{toleranceText(r)} {r.unit}</td><td className="is-num">{r.lsl ?? '—'}</td><td className="is-num">{r.usl ?? '—'}</td></tr>)}</tbody>
              </table>
            )}
            {parsed.errors.map(e => <p key={e.lineNo} className="ql-bad">Line {e.lineNo}: {e.error} — “{e.line}”</p>)}
            <button type="button" className="ql-btn is-primary" disabled={!parsed.rows.length} onClick={() => { commit(M.addCharacteristics(study, item.id, parsed.rows).study); setPaste('') }}>
              <Plus size={15} /> Add {parsed.rows.length} characteristic{parsed.rows.length === 1 ? '' : 's'}
            </button>
          </>
        )}
      </section>

      <section className="ql-card">
        <h3>Items in this study</h3>
        <p className="ql-muted">A study can track several items, for example a part and its mating part, or each machine as its own item.</p>
        <button type="button" className="ql-btn" onClick={() => commit(M.addItem(study, { name: `Item ${study.items.length + 1}`, sampleSize: n }).study)}><Plus size={15} /> Add an item</button>
        {study.items.length > 1 && <button type="button" className="ql-btn is-danger" onClick={() => { if (window.confirm(`Delete ${item.name} and all its samples?`)) commit(M.removeItem(study, item.id)) }}><Trash2 size={15} /> Delete this item</button>}
      </section>
    </div>
  )
}
