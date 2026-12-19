import { useState } from 'react'
import M from '../math/M.jsx'
import { NAV_BUTTON } from './PagedViz.jsx'
import { mkBody, mkInsight, mkMbox, mkPanel, WhyPanel } from './panels.jsx'

const MUTED = { fontSize: 13, color: 'var(--app-muted)', lineHeight: 1.65 }

/**
 * A proof or a worked solution, one step at a time. `kind` says what it is, such as "Proof · Product Rule".
 * `proof` is { title, subtitle, problem, preamble, steps: [{ tag, instruction, math, note, why }] }; `why` is what WhyPanel shows.
 */
export default function SteppedProof({ kind, proof }) {
  const [index, setIndex] = useState(0)
  const step = proof.steps[index]
  const last = proof.steps.length - 1
  return (
    <div style={{ maxWidth: 740 }}>
      <div style={{ background: 'var(--app-sunk)', border: '1px solid var(--app-line)', borderRadius: 12, padding: '18px 22px', marginBottom: 16 }}>
        <div style={{ ...MUTED, fontSize: 12, fontWeight: 600 }}>{kind}</div>
        <h3 style={{ fontSize: 16, fontWeight: 500, color: 'var(--app-text)' }}>{proof.title}</h3>
        {proof.subtitle && <p style={MUTED}>{proof.subtitle}</p>}
        {proof.problem && <div style={{ ...mkMbox, background: 'var(--app-panel)' }}><M t={proof.problem} display /></div>}
        <p style={MUTED}>{proof.preamble}</p>
      </div>

      <div key={index} style={mkPanel}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--app-line)', background: 'var(--app-sunk)' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--app-accent)' }}>{step.tag}</span>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--app-muted)' }}>Step {index + 1} of {proof.steps.length}</span>
        </div>
        <div style={mkBody}>
          <p style={{ fontSize: 16, fontWeight: 500, lineHeight: 1.55, color: 'var(--app-text)' }}>{step.instruction}</p>
          <div style={{ ...mkMbox, fontSize: 18 }}><M t={step.math} display /></div>
          {step.note && <p style={mkInsight('var(--app-line-strong)')}>{step.note}</p>}
          <WhyPanel why={step.why} />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className="disabled:opacity-40"
          style={{ ...NAV_BUTTON, color: 'var(--app-text)' }}>← Previous step</button>
        <button type="button" disabled={index === last} onClick={() => setIndex(index + 1)} className="disabled:opacity-40"
          style={{ ...NAV_BUTTON, background: 'var(--app-accent)', color: 'var(--app-on-accent)' }}>Next step →</button>
      </div>
    </div>
  )
}
