// Capability: can this process stay inside the tolerance? A histogram against the limits, the
// indices with their confidence intervals, expected and observed parts per million, normality.
import { useMemo } from 'react'
import { AlertTriangle } from 'lucide-react'
import { analyse, explainCapability } from './analysis.js'
import { toleranceText } from './engine/parse.js'
import { Histogram, ProbabilityPlot } from './Charts.jsx'
import { Explain, StatusChip, Why, num } from './ui.jsx'

const Row = ({ k, v, ci, help, strong }) => (
  <tr className={strong ? 'is-strong' : ''} title={help}>
    <th>{k}</th><td className="is-num">{v}</td><td className="is-num ql-muted">{ci}</td>
  </tr>
)
const ppmText = v => (v == null ? '—' : v < 1 ? '< 1' : Math.round(v).toLocaleString())

export default function CapabilityView({ study, item, char, explain, openChart }) {
  const a = useMemo(() => analyse(study, item, char), [study, item, char])
  const c = a.capability
  const d = char.decimals ?? 3
  const values = useMemo(() => (a.last ? a.last.subgroups.flat() : []), [a])
  const band = k => (k == null ? '' : k >= 1.67 ? 'is-great' : k >= 1.33 ? 'is-good' : k >= 1 ? 'is-marginal' : 'is-poor')

  return (
    <div className="ql-page">
      <Why id="capability" title="Capability: what it tells you" more={<>
        <p><b>Cp</b> = tolerance width ÷ 6σ: could the process fit if it were centred? <b>Cpk</b> = distance from the mean to the nearer limit ÷ 3σ: does it fit where it is? Both use the <i>within</i> σ, the short-term variation, so they describe what the process can do when nothing changes.</p>
        <p><b>Pp</b> and <b>Ppk</b> use the <i>overall</i> σ of all the readings, so they include drift and shifts between samples: what was actually delivered. If Ppk is much lower than Cpk, the process moves around between samples.</p>
        <p>Cpk 1.00 means the nearer limit is 3σ away (about 1,350 ppm out on that side). 1.33 (4σ) is the common minimum, 1.67 (5σ) for safety or fit-critical features. Every figure is an estimate from a sample, so it comes with a confidence interval: with 30 readings, a Cpk of 1.33 could really be anywhere from about 1.0 to 1.7.</p>
      </>}>
        <p>Capability compares the spread of the process with the tolerance. Only trust it when the control chart is stable: an unstable process has no single capability, so Cp and Cpk are withheld until the chart is clean.</p>
      </Why>

      <div className="ql-chart-head">
        <div>
          <h2><span className="ql-balloon-badge">{char.balloon}</span> <span className="ql-title">{char.name}</span> <StatusChip status={a.status} /></h2>
          <p className="ql-muted">Tolerance {toleranceText(char)} {char.unit} · {a.last?.label ?? ''} · {values.length} readings{a.stages.length > 1 ? ' (current stage only)' : ''}</p>
        </div>
      </div>

      {!c ? <div className="ql-empty">{explainCapability(a)[0]}</div> : (
        <div className={`ql-cap-work ${explain ? 'has-explain' : ''}`}>
          <div className="ql-cap-main">
            {!a.stable && (
              <div className="ql-banner is-warn"><AlertTriangle size={16} /> The chart shows signals in this stage, so Cp and Cpk are not shown. <button type="button" className="ql-link" onClick={openChart}>Open the chart</button></div>
            )}
            {c.preliminary && <div className="ql-banner"><AlertTriangle size={16} /> Preliminary: {c.subgroups} {a.kind === 'imr' ? 'readings' : 'subgroups'}. Aim for {a.kind === 'imr' ? 100 : 25} before relying on these figures.</div>}
            <div className="ql-card">
              <Histogram values={values} cap={c} decimals={d} />
              <p className="ql-legend"><i className="is-within" /> within (short-term) <i className="is-overall" /> overall (all variation) <i className="is-spec" /> tolerance</p>
            </div>
            <div className="ql-cap-grid">
              <div className="ql-card">
                <h3>Indices</h3>
                <div className="ql-big">
                  <div className={band(c.cpk)}><small>Cpk</small><b>{num(c.cpk, 2)}</b></div>
                  <div className={band(c.ppk)}><small>Ppk</small><b>{num(c.ppk, 2)}</b></div>
                </div>
                <table className="ql-kv">
                  <thead><tr><th /><th className="is-num">Value</th><th className="is-num">95% interval</th></tr></thead>
                  <tbody>
                    <Row k="Cp" v={num(c.cp, 2)} help="Potential: if the process were centred" />
                    <Row k="Cpk" v={num(c.cpk, 2)} ci={c.cpkInterval ? `${num(c.cpkInterval[0], 2)} – ${num(c.cpkInterval[1], 2)}` : ''} strong />
                    <Row k="Pp" v={num(c.pp, 2)} />
                    <Row k="Ppk" v={num(c.ppk, 2)} ci={c.ppkInterval ? `${num(c.ppkInterval[0], 2)} – ${num(c.ppkInterval[1], 2)}` : ''} strong />
                    <Row k="Mean" v={num(c.mean, d)} />
                    <Row k="σ within" v={num(c.sigmaWithin, d + 1)} help={c.withinMethod} />
                    <Row k="σ overall" v={num(c.sigmaOverall, d + 1)} />
                  </tbody>
                </table>
              </div>
              <div className="ql-card">
                <h3>Parts per million out</h3>
                <table className="ql-kv">
                  <thead><tr><th /><th className="is-num">Below</th><th className="is-num">Above</th><th className="is-num">Total</th></tr></thead>
                  <tbody>
                    <tr><th>Observed</th><td /><td /><td className="is-num">{ppmText(c.ppmObserved)}</td></tr>
                    <tr><th>Expected within</th><td className="is-num">{ppmText(c.ppmWithin?.below)}</td><td className="is-num">{ppmText(c.ppmWithin?.above)}</td><td className="is-num">{ppmText(c.ppmWithin?.total)}</td></tr>
                    <tr><th>Expected overall</th><td className="is-num">{ppmText(c.ppmOverall?.below)}</td><td className="is-num">{ppmText(c.ppmOverall?.above)}</td><td className="is-num">{ppmText(c.ppmOverall?.total)}</td></tr>
                  </tbody>
                </table>
                <h3>Normality</h3>
                <p className="ql-muted">Anderson-Darling A² = {num(c.normality?.a2, 3)}, p = {num(c.normality?.p, 3)} {c.normality?.p < 0.05 ? '— not normal' : '— consistent with normal'}</p>
                <ProbabilityPlot values={values} mean={c.mean} sd={c.sd} decimals={d} />
                <p className="ql-hint">Points along the line: normal. A curve means skew; an S-shape or a step means two populations mixed.</p>
              </div>
            </div>
          </div>
          {explain && <Explain paragraphs={explainCapability(a)} />}
        </div>
      )}
    </div>
  )
}
