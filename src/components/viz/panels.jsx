// The panels that the step-by-step calculus and geometry visualizations are built from.
import { useState } from 'react'
import { chartColor, tint } from '../../utils/themeTokens.js'
import M from '../math/M.jsx'

const LINE = '1px solid var(--app-line)'
const WHY_COLORS = ['blue', 'teal', 'green', 'orange'].map(chartColor)   // one for each level of "why?"
const WHY_LABELS = ['Why?', 'But why?', 'Prove it', 'From scratch']          // used when the panel has no title of its own
const SMALL_CAPS = { fontSize: 11, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase' }

/**
 * A button that opens a deeper explanation. `depth` is how many of these it is inside.
 * Give it either children, or `why`: { tag, explanation, math, steps: [{ text, math }], why }.
 * The `why` inside a `why` becomes a panel of its own, one level deeper.
 */
export function WhyPanel({ why, depth = 0, tag, children }) {
  const [open, setOpen] = useState(false)
  if (!why && !children) return null
  const color = WHY_COLORS[Math.min(depth, WHY_COLORS.length - 1)]
  const label = tag ?? why?.title ?? why?.tag ?? WHY_LABELS[Math.min(depth, WHY_LABELS.length - 1)]
  return (
    <div style={{ marginLeft: depth * 14, marginTop: 10 }}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: open ? tint(color, 12) : 'transparent', border: `1px solid ${color}`, borderRadius: 6, padding: '4px 12px', fontSize: 12, fontWeight: 500, textAlign: 'left', color, cursor: 'pointer' }}>
        <span aria-hidden="true" style={{ fontWeight: 700 }}>{open ? '−' : '?'}</span>
        {label}
      </button>
      {open && (
        <div style={{ marginTop: 8, padding: '12px 14px', background: 'var(--app-sunk)', borderLeft: `3px solid ${color}`, borderRadius: '0 8px 8px 0', fontSize: 13, color: 'var(--app-muted)', lineHeight: 1.65 }}>
          {why ? <WhyBody why={why} depth={depth} /> : children}
        </div>
      )}
    </div>
  )
}

function WhyBody({ why, depth }) {
  return (
    <>
      <p style={{ color: 'var(--app-text)', whiteSpace: 'pre-line' }}>{why.explanation}</p>
      {why.math && <div style={{ ...mkMbox, background: 'var(--app-panel)' }}><M t={why.math} display /></div>}
      {why.steps?.length > 0 && (
        <ol style={{ listStyle: 'decimal', paddingLeft: 22, marginTop: 8 }}>
          {why.steps.map((step, i) => (
            <li key={i} style={{ marginBottom: 8 }}>
              {step.text}
              {step.math && <div style={{ ...mkMbox, background: 'var(--app-panel)', margin: '4px 0 0' }}><M t={step.math} display /></div>}
            </li>
          ))}
        </ol>
      )}
      <WhyPanel why={why.why} depth={depth + 1} />
    </>
  )
}

/** One numbered step of a solution: a formula, and a note under it. */
export function StepBlock({ num, label, tex, note, col = 'var(--app-accent)' }) {
  return (
    <div style={{ background: 'var(--app-panel)', border: LINE, borderRadius: 10, padding: '10px 14px', marginBottom: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ minWidth: 20, height: 20, borderRadius: '50%', border: `1.5px solid ${col}`, color: 'var(--app-text)', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{num}</span>
        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--app-text)' }}>{label}</span>
      </div>
      {tex && <div style={{ ...mkMbox, border: 'none', padding: 8, margin: '0 0 5px' }}><M t={tex} display /></div>}
      {note && <div style={{ fontSize: 12, color: 'var(--app-muted)' }}>{note}</div>}
    </div>
  )
}

export const mkPanel = { background: 'var(--app-panel)', border: LINE, borderRadius: 12, overflow: 'hidden', marginBottom: 14 }
export const mkBody = { padding: '16px 20px' }
/** The box a displayed formula stands in. */
export const mkMbox = { background: 'var(--app-sunk)', border: LINE, borderRadius: 8, padding: '12px 16px', textAlign: 'center', overflowX: 'auto', margin: '10px 0' }
export const mkInsight = (col = 'var(--app-accent)') => ({ padding: '12px 14px', borderLeft: `3px solid ${col}`, background: 'var(--app-sunk)', borderRadius: '0 8px 8px 0', fontSize: 13, color: 'var(--app-muted)', lineHeight: 1.65, margin: '10px 0' })

/** The top of a panel: a small label in its own colours, and the title. */
export const mkHdr = (tag, tagStyle, title) => (
  <div style={{ padding: '10px 18px', borderBottom: LINE, background: 'var(--app-sunk)', display: 'flex', alignItems: 'center', gap: 10 }}>
    <span style={{ ...SMALL_CAPS, padding: '2px 8px', borderRadius: 4, ...tagStyle }}>{tag}</span>
    <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--app-text)' }}>{title}</span>
  </div>
)

/** Where in the course this is, such as "Geometry · Chapter 2". */
export const mkBadge = text => (
  <div style={{ ...SMALL_CAPS, display: 'inline-flex', padding: '4px 12px', borderRadius: 20, background: 'var(--app-sunk)', border: LINE, color: 'var(--app-muted)', marginBottom: 16 }}>{text}</div>
)

/** The situation that a visualization starts from. */
export const mkHook = text => (
  <div style={{ background: 'var(--app-sunk)', border: LINE, borderRadius: 10, padding: '14px 16px', marginBottom: 14 }}>
    <div style={{ ...SMALL_CAPS, color: 'var(--app-muted)', marginBottom: 5 }}>The situation</div>
    <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--app-text)', lineHeight: 1.45 }}>{text}</div>
  </div>
)

/** What the next chapter will need from this one. */
export const mkSeed = text => (
  <div style={{ background: 'var(--app-sunk)', border: LINE, borderTop: '2px solid var(--app-chart-orange)', borderRadius: '0 0 10px 10px', padding: '12px 16px', fontSize: 13, color: 'var(--app-muted)', lineHeight: 1.65 }}>{text}</div>
)
