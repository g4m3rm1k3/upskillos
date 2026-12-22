// A characteristic's control chart, with everything you do to it: choose which tests run, click a
// point to note what happened or exclude it, start a new stage after a change, hold the limits.
import { useMemo, useState } from 'react'
import { Flag, Lock, LockOpen, Ruler, Split, Trash2 } from 'lucide-react'
import * as M from './model.js'
import { CHART_NAMES, RULES } from './engine/spc.js'
import { analyse, explainChart } from './analysis.js'
import { toleranceText } from './engine/parse.js'
import { ControlChart } from './Charts.jsx'
import { Explain, StatusChip, Why, num } from './ui.jsx'

export default function ChartView({ study, item, char, commit, explain }) {
  const a = useMemo(() => analyse(study, item, char), [study, item, char])
  const [sel, setSel] = useState(null)
  const [showSpec, setShowSpec] = useState(false)
  const d = char.decimals ?? 3
  const selRow = a.rows.find(r => r.sample.id === sel)
  const selStage = selRow ? a.stages.find(t => t.rows.includes(selRow)) : null
  const selPoint = selStage?.points.find(p => p.row === selRow)
  const selSignals = selStage && selPoint ? selStage.signals.filter(s => selStage.points[s.at] === selPoint) : []
  const set = s => commit(s)
  const toggleRule = r => set(M.updateCharacteristic(study, item.id, char.id, { rules: char.rules.includes(r) ? char.rules.filter(x => x !== r) : [...char.rules, r].sort() }))

  if (!a.rows.length) {
    return <div className="ql-page"><div className="ql-empty">No readings for {char.name} yet. Enter a sample or import a file, and the chart appears here.</div></div>
  }
  return (
    <div className="ql-page">
      <Why id="chart" title="Control charts: what they are for" more={<>
        <p>Every process varies. Walter Shewhart’s insight (Bell Labs, 1924) was that there are two kinds of variation: <b>common cause</b>, the steady noise of the process as designed, and <b>special cause</b>, something that changed. Reacting to common-cause noise as if it were special (“that one was high, nudge the offset”) makes things worse; ignoring a special cause lets bad parts through.</p>
        <p>The control limits are drawn at ±3σ of the process’s own short-term variation, so ordinary noise almost never crosses them. They are not the tolerance. A process can be in control and still make bad parts (too wide), or out of control and still in tolerance (for now).</p>
        <p>The tests look for patterns that ordinary noise rarely makes: a point beyond the limits, nine in a row on one side (a shift), six in a row rising (wear or drift). Each test you add catches more real changes and raises more false alarms; tests 1 and 2 are a good default, and tests 3, 5 and 6 suit drifting processes.</p>
      </>}>
        <p>The chart answers one question: <b>has anything changed?</b> Points inside the limits with no pattern mean leave the process alone. A red point means something changed — find out what, and write it down on the point.</p>
      </Why>

      <div className="ql-chart-head">
        <div>
          <h2><span className="ql-balloon-badge">{char.balloon}</span> <span className="ql-title">{char.name}</span> <StatusChip status={a.status} /></h2>
          <p className="ql-muted">{CHART_NAMES[a.kind]} · {a.n === 1 ? 'single readings' : `subgroups of ${a.n}`} · tolerance {toleranceText(char)} {char.unit} · {a.rows.length} samples</p>
        </div>
        <div className="ql-chart-tools">
          <button type="button" className="ql-btn" aria-pressed={showSpec} onClick={() => setShowSpec(!showSpec)} disabled={a.kind !== 'imr'} title={a.kind === 'imr' ? 'Show the tolerance on the chart' : 'Averages are not compared with a tolerance for single parts, so the tolerance is not drawn on a mean chart'}><Ruler size={15} /> Tolerance</button>
        </div>
      </div>

      <div className="ql-rules" role="group" aria-label="Tests to run">
        <span>Tests</span>
        {Object.entries(RULES).map(([r, def]) => (
          <button type="button" key={r} className="ql-rule-btn" aria-pressed={char.rules.includes(Number(r))} title={def.text} onClick={() => toggleRule(Number(r))}>{r} · {def.short}</button>
        ))}
      </div>

      <div className={`ql-chart-work ${explain ? 'has-explain' : ''}`}>
        <div className="ql-card">
          <ControlChart a={a} sel={sel} onSelect={setSel} showSpec={showSpec && a.kind === 'imr'} />
          <div className="ql-stages">
            {a.stages.map((t, i) => (
              <div key={t.id} className="ql-stage-row">
                <b>{t.label}</b>
                <span className="ql-muted">{t.points.length} points · centre {num(t.limits?.centre, d)} · σ {num(t.limits?.sigma, d + 1)} · {t.signals.length + t.spreadSignals.length} signals</span>
                {t.held
                  ? <button type="button" className="ql-mini" onClick={() => set(M.holdLimits(study, item.id, char.id, t.id, null))} title="Recalculate the limits from this stage’s points"><LockOpen size={13} /> Release limits</button>
                  : <button type="button" className="ql-mini" disabled={!t.computed || t.subgroups.length < 2} onClick={() => set(M.holdLimits(study, item.id, char.id, t.id, t.computed))} title="Fix these limits: new points will be judged against them"><Lock size={13} /> Hold limits</button>}
                {i > 0 && <button type="button" className="ql-mini is-danger" onClick={() => set(M.removeStage(study, item.id, char.id, t.id))}><Trash2 size={13} /> Remove stage</button>}
              </div>
            ))}
          </div>
        </div>

        <div className="ql-side-col">
          {selRow ? (
            <section className="ql-card ql-point">
              <h3>Sample {a.rows.indexOf(selRow) + 1}</h3>
              <p className="ql-muted">{new Date(selRow.sample.at).toLocaleString()}{[selRow.sample.by, selRow.sample.machine, selRow.sample.gauge, selRow.sample.lot && `lot ${selRow.sample.lot}`].filter(Boolean).map(t => ` · ${t}`).join('')}</p>
              <p className="ql-values">{selRow.values.map((v, k) => <span key={k} className={(char.lsl != null && v < char.lsl) || (char.usl != null && v > char.usl) ? 'ql-bad' : ''}>{num(v, d)}</span>)}</p>
              {selSignals.length > 0 && <ul className="ql-signal-list">{selSignals.map(s => <li key={s.rule}>Test {s.rule}: {RULES[s.rule].text}.</li>)}</ul>}
              {selRow.sample.note && <p className="ql-note">Sample note: {selRow.sample.note}</p>}
              {selRow.sample.changes.filter(c => c.charId === char.id).map((c, i) => <p key={i} className="ql-note">Corrected {new Date(c.at).toLocaleDateString()}{c.by ? ` by ${c.by}` : ''}: {c.from} → {c.to ?? 'removed'}{c.why ? ` (${c.why})` : ''}</p>)}
              <label className="ql-field">What happened here?
                <textarea rows={3} value={selRow.sample.notes[char.id] ?? ''} placeholder="Tool change, new material, gauge problem, nothing found…" onChange={e => set(M.setPointNote(study, selRow.sample.id, char.id, e.target.value))} />
              </label>
              <label className="ql-check">
                <input type="checkbox" checked={selRow.excluded} onChange={e => set(M.setExcluded(study, selRow.sample.id, char.id, e.target.checked ? (selRow.sample.notes[char.id] || 'Excluded') : null))} />
                Exclude from the limits and capability
              </label>
              <p className="ql-hint">Exclude only a point you know is not the process (a measuring error, a dropped part), and say why in the note. A bad part made by the process is real data.</p>
              <button type="button" className="ql-btn" disabled={selStage?.start === selRow.sample.id || a.rows.indexOf(selRow) === 0} onClick={() => set(M.startStage(study, item.id, char.id, selRow.sample.id, window.prompt('Name the new stage (what changed?)', 'After change') || undefined))}>
                <Split size={15} /> Start a new stage here
              </button>
              <p className="ql-hint">Start a stage when the process was deliberately changed (new tool, new supplier, a fix). Limits restart from this point.</p>
            </section>
          ) : (
            <section className="ql-card ql-point is-empty"><Flag size={18} /><p>Click a point to see its readings, write what happened, exclude it, or start a new stage there.</p></section>
          )}
          {explain && <Explain paragraphs={explainChart(a)} />}
        </div>
      </div>
    </div>
  )
}
