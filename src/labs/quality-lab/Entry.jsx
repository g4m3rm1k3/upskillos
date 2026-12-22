// Entering a sample: one column per part in the sample, one row per characteristic. Enter moves
// on in the order you measure; a reading that looks like a slip asks once before it is kept; a
// reading out of tolerance is marked at once. Editing a saved sample records each correction.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, Pencil, Save, Trash2, X } from 'lucide-react'
import * as M from './model.js'
import { toleranceText } from './engine/parse.js'
import { Why, guard, readNumber } from './ui.jsx'

const pad = n => String(n).padStart(2, '0')
const localTime = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` }
const blankDraft = (item, keep = {}) => ({ at: localTime(Date.now()), by: keep.by ?? '', machine: keep.machine ?? '', gauge: keep.gauge ?? '', lot: keep.lot ?? '', note: '', fixBy: '', why: '', values: Object.fromEntries(item.characteristics.map(c => [c.id, Array(item.sampleSize || 1).fill('')])) })

export default function Entry({ study, item, commit, openChart }) {
  const chars = item.characteristics
  const n = Math.max(1, item.sampleSize || 1)
  const [draft, setDraft] = useState(() => blankDraft(item))
  const [editing, setEditing] = useState(null) // sample id
  const [order, setOrder] = useState('down') // down: all features of a part, then the next part
  const [confirmed, setConfirmed] = useState({})
  const [msg, setMsg] = useState('')
  const refs = useRef({})
  const samples = useMemo(() => M.samplesOf(study, item.id), [study, item.id])

  useEffect(() => { setDraft(blankDraft(item, draft)); setEditing(null) }, [item.id, n, chars.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const cell = (r, c) => draft.values[chars[r]?.id]?.[c] ?? ''
  const focus = (r, c) => refs.current[`${r}:${c}`]?.focus()
  const next = (r, c) => {
    if (order === 'down') return r + 1 < chars.length ? [r + 1, c] : c + 1 < n ? [0, c + 1] : null
    return c + 1 < n ? [r, c + 1] : r + 1 < chars.length ? [r + 1, 0] : null
  }
  const set = (r, c, text) => {
    const id = chars[r].id
    setDraft(d => ({ ...d, values: { ...d.values, [id]: (d.values[id] ?? Array(n).fill('')).map((v, k) => (k === c ? text : v)) } }))
    setConfirmed(x => { const y = { ...x }; delete y[`${r}:${c}`]; return y })
  }
  const onKey = (e, r, c) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); return }
    if (e.key === 'Enter') {
      e.preventDefault()
      const g = guard(chars[r], readNumber(cell(r, c)))
      if (g?.level === 'suspect' && !confirmed[`${r}:${c}`]) { setConfirmed(x => ({ ...x, [`${r}:${c}`]: 'asked' })); return }
      if (g?.level === 'suspect') setConfirmed(x => ({ ...x, [`${r}:${c}`]: 'yes' }))
      const to = next(r, c)
      if (to) focus(...to)
      else refs.current.save?.focus()
    }
    if (e.key === 'ArrowDown' && r + 1 < chars.length) { e.preventDefault(); focus(r + 1, c) }
    if (e.key === 'ArrowUp' && r > 0) { e.preventDefault(); focus(r - 1, c) }
  }

  const problems = []
  chars.forEach((ch, r) => { for (let c = 0; c < n; c++) {
    const v = readNumber(cell(r, c))
    if (Number.isNaN(v)) problems.push(`${ch.balloon || ch.name}, part ${c + 1}: not a number`)
  } })

  function save() {
    if (problems.length) { setMsg(`Fix first: ${problems[0]}`); return }
    const values = {}
    for (const ch of chars) {
      const list = (draft.values[ch.id] ?? []).map(readNumber).filter(v => v != null)
      if (list.length) values[ch.id] = list
    }
    if (!Object.keys(values).length) { setMsg('Nothing to save: enter at least one reading.'); return }
    const at = Date.parse(draft.at) || Date.now()
    let s = study
    if (editing && (!draft.fixBy.trim() || !draft.why.trim())) { setMsg('Say who is correcting this sample and why: the original readings are kept with your reason.'); return }
    const fields = { by: draft.by, machine: draft.machine, gauge: draft.gauge, lot: draft.lot }
    if (editing) {
      const old = s.samples.find(x => x.id === editing)
      for (const ch of chars) {
        const before = old.values[ch.id] ?? []
        const after = values[ch.id] ?? []
        for (let k = Math.max(before.length, after.length) - 1; k >= 0; k--) if (before[k] !== after[k]) s = M.setReading(s, editing, ch.id, k, after[k] ?? null, { by: draft.fixBy.trim(), why: draft.why.trim() })
      }
      s = M.setSampleNote(s, editing, draft.note)
      s = M.setSampleFields(s, editing, { at, ...fields })
      setMsg('Sample corrected. Each changed reading is kept in its history.')
    } else {
      s = M.addSample(s, item.id, { at, ...fields, values, note: draft.note }).study
      const outs = chars.filter(ch => (values[ch.id] ?? []).some(v => guard(ch, v)?.level === 'out'))
      setMsg(outs.length ? `Saved. Out of tolerance: ${outs.map(o => o.balloon || o.name).join(', ')} — set those parts aside and look at the chart.` : 'Saved. Everything is in tolerance.')
    }
    commit(s)
    setDraft(blankDraft(item, draft))
    setEditing(null)
    setConfirmed({})
    setTimeout(() => focus(0, 0), 0)
  }
  const edit = sm => {
    setEditing(sm.id)
    setDraft({ at: localTime(sm.at), by: sm.by, machine: sm.machine ?? '', gauge: sm.gauge ?? '', lot: sm.lot ?? '', note: sm.note, fixBy: '', why: '', values: Object.fromEntries(chars.map(c => [c.id, Array.from({ length: n }, (_, k) => (sm.values[c.id]?.[k] ?? '') === '' ? '' : String(sm.values[c.id][k]))])) })
    setMsg('Editing a saved sample. Changes are recorded as corrections.')
  }

  if (!chars.length) return <div className="ql-page"><div className="ql-empty">This item has no characteristics yet. Add them in Setup (paste a balloon list).</div></div>

  return (
    <div className="ql-page">
      <Why id="entry" title="Entering readings: why it is set up like this" more={<>
        <p>Each column is one part (or one reading) of the sample, each row one characteristic. Enter moves down the column, the order most people measure in: every feature of part 1, then part 2. Switch to “across” if you measure one feature on all the parts first.</p>
        <p>A <b>sample</b> (subgroup) is a few parts made close together in time. What differs <i>inside</i> a sample is short-term noise; what differs <i>between</i> samples is the process moving. The control chart compares the two, so keep the parts of one sample consecutive and do not mix machines in one sample.</p>
        <p>Machine, gauge and lot are kept with each sample, so that later you can ask whether two machines, two gauges or two material lots really differ. They stay filled in from one sample to the next.</p>
        <p>Correcting a saved sample asks who you are and why: the original reading is kept beside the new one, because a quality record that can change silently is not a record.</p>
        <p>A typed reading that is wildly far from the tolerance (a decimal slip, a missed digit) is held until you press Enter a second time. A reading that is merely out of tolerance is kept and marked red: that is real information, not a typo.</p>
      </>}>
        <p>Type each reading as you measure it. Press <kbd>Enter</kbd> to move on and <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to save the sample. Out-of-tolerance readings turn red straight away; a reading that looks like a typo asks you to confirm.</p>
      </Why>

      <div className="ql-entry-head">
        <label>When <input type="datetime-local" value={draft.at} onChange={e => setDraft(d => ({ ...d, at: e.target.value }))} /></label>
        <label>By <input value={draft.by} placeholder="Name or shift" onChange={e => setDraft(d => ({ ...d, by: e.target.value }))} /></label>
        <label>Machine <input value={draft.machine} placeholder="Machine or line" onChange={e => setDraft(d => ({ ...d, machine: e.target.value }))} /></label>
        <label>Gauge <input value={draft.gauge} placeholder="Gauge or CMM" onChange={e => setDraft(d => ({ ...d, gauge: e.target.value }))} /></label>
        <label>Lot <input value={draft.lot} placeholder="Material lot" onChange={e => setDraft(d => ({ ...d, lot: e.target.value }))} /></label>
        <label className="is-wide">Note <input value={draft.note} placeholder="Anything that happened: tool change, new material, setup…" onChange={e => setDraft(d => ({ ...d, note: e.target.value }))} /></label>
        <div className="ql-seg" role="group" aria-label="Enter moves">
          <button type="button" aria-pressed={order === 'down'} onClick={() => setOrder('down')} title="All features of a part, then the next part"><ArrowDown size={14} /> Down</button>
          <button type="button" aria-pressed={order === 'across'} onClick={() => setOrder('across')} title="One feature on every part, then the next feature"><ArrowRight size={14} /> Across</button>
        </div>
      </div>

      {editing && (
        <div className="ql-entry-head ql-correct">
          <label>Corrected by <input value={draft.fixBy} placeholder="Your name" onChange={e => setDraft(d => ({ ...d, fixBy: e.target.value }))} /></label>
          <label className="is-wide">Why <input value={draft.why} placeholder="Misread the gauge, typed in the wrong row…" onChange={e => setDraft(d => ({ ...d, why: e.target.value }))} /></label>
        </div>
      )}
      <div className="ql-grid-wrap">
        <table className="ql-entry">
          <thead>
            <tr><th>Balloon</th><th>Characteristic</th><th>Tolerance</th>{Array.from({ length: n }, (_, c) => <th key={c} className="is-num">{n === 1 ? 'Reading' : `${item.piece || 'Part'} ${c + 1}`}</th>)}</tr>
          </thead>
          <tbody>
            {chars.map((ch, r) => (
              <tr key={ch.id}>
                <td className="ql-balloon"><span>{ch.balloon}</span></td>
                <td><button type="button" className="ql-link" onClick={() => openChart(ch.id)} title="Open its chart">{ch.name}</button></td>
                <td className="ql-tol">{toleranceText(ch)} {ch.unit}</td>
                {Array.from({ length: n }, (_, c) => {
                  const g = guard(ch, readNumber(cell(r, c)))
                  const asked = confirmed[`${r}:${c}`]
                  const cls = g?.level === 'out' ? 'is-out' : g?.level === 'suspect' ? (asked === 'yes' ? 'is-kept' : asked ? 'is-suspect' : 'is-odd') : ''
                  return (
                    <td key={c} className={`ql-cell ${cls}`}>
                      <input ref={el => { refs.current[`${r}:${c}`] = el }} inputMode="decimal" aria-label={`${ch.name}, ${n === 1 ? 'reading' : `${(item.piece || 'part').toLowerCase()} ${c + 1}`}`}
                        value={cell(r, c)} onChange={e => set(r, c, e.target.value)} onKeyDown={e => onKey(e, r, c)} />
                      {g && (cls === 'is-out' || asked === 'asked') && <span className="ql-cell-msg" role="status">{g.text}</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ql-actions">
        <button type="button" ref={el => { refs.current.save = el }} className="ql-btn is-primary" onClick={save}><Save size={15} /> {editing ? 'Save corrections' : 'Save sample'}</button>
        {editing && <button type="button" className="ql-btn" onClick={() => { setEditing(null); setDraft(blankDraft(item, draft)); setMsg('') }}><X size={15} /> Stop editing</button>}
        {msg && <span className="ql-msg" role="status">{msg}</span>}
      </div>

      <h3 className="ql-h3">Recent samples</h3>
      {samples.length === 0 ? <p className="ql-muted">None yet. Your first sample will appear here.</p> : (
        <table className="ql-table">
          <thead><tr><th>#</th><th>When</th><th>By</th><th>Machine · lot</th><th className="is-num">Readings</th><th className="is-num">Out of tolerance</th><th>Note</th><th /></tr></thead>
          <tbody>
            {samples.slice(-12).reverse().map(sm => {
              const idx = samples.indexOf(sm)
              const count = Object.values(sm.values).reduce((a, v) => a + v.length, 0)
              const out = chars.reduce((a, ch) => a + (sm.values[ch.id] ?? []).filter(v => guard(ch, v)?.level === 'out').length, 0)
              return (
                <tr key={sm.id} className={editing === sm.id ? 'is-sel' : ''}>
                  <td>{idx + 1}</td>
                  <td>{new Date(sm.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>{sm.by}</td>
                  <td className="ql-muted">{[sm.machine, sm.lot].filter(Boolean).join(' · ')}</td>
                  <td className="is-num">{count}</td>
                  <td className={`is-num ${out ? 'ql-bad' : ''}`}>{out || ''}</td>
                  <td className="ql-note-cell">{sm.note}{sm.changes.length ? <em> · {sm.changes.length} correction{sm.changes.length > 1 ? 's' : ''}</em> : ''}</td>
                  <td className="ql-row-actions">
                    <button type="button" className="ql-icon" title="Edit this sample" aria-label={`Edit sample ${idx + 1}`} onClick={() => edit(sm)}><Pencil size={14} /></button>
                    <button type="button" className="ql-icon is-danger" title="Delete this sample" aria-label={`Delete sample ${idx + 1}`} onClick={() => { if (window.confirm(`Delete sample ${idx + 1}? This removes all its readings.`)) commit(M.removeSample(study, sm.id)) }}><Trash2 size={14} /></button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
