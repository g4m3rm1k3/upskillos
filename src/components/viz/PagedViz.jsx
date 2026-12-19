// A visualization made of short pages, and the headings, notes and boxes its pages are written with.
import { useState } from 'react'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import { chartColor, tint } from '../../utils/themeTokens.js'

const HUES = { blue: 'blue', amber: 'orange', orange: 'orange', green: 'green', red: 'red', purple: 'purple', teal: 'teal' }
/** A hue by name, or any other colour as it is. */
const toColor = color => HUES[color] ? chartColor(HUES[color]) : color

const TEXT = { fontSize: 13, color: 'var(--app-muted)', lineHeight: 1.75, marginBottom: 10 }
export const NAV_BUTTON = { fontSize: 13, padding: '7px 18px', borderRadius: 8, border: '1px solid var(--app-line)' }

/**
 * Shows one of `pages` at a time, with a button for each of `labels` and Back and Next below.
 * Each page is a component; it is given `C`, the theme's colours as useThemeColors returns them, to draw with.
 * When the lesson sets `step`, that page opens.
 */
export function PagedViz({ pages, labels = [], step = 0 }) {
  const C = useThemeColors()
  const last = pages.length - 1
  const [page, setPage] = useState(step)
  const [shownStep, setShownStep] = useState(step)
  if (step !== shownStep) {
    setShownStep(step)
    setPage(step)
  }
  const index = Math.max(0, Math.min(page, last))
  const Page = pages[index]
  return (
    <div>
      {labels.length > 1 && <Tabs tabs={labels} active={index} onChange={setPage} />}
      <div style={{ background: 'var(--app-panel)', border: '1px solid var(--app-line)', borderRadius: 12, padding: '1.25rem', marginBottom: 12 }}>
        <Page C={C} />
      </div>
      {last > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" disabled={index === 0} onClick={() => setPage(index - 1)} className="disabled:opacity-40"
            style={{ ...NAV_BUTTON, color: 'var(--app-text)' }}>← Back</button>
          <span style={{ fontSize: 12, color: 'var(--app-muted)' }}>{index + 1} / {pages.length}</span>
          <button type="button" disabled={index === last} onClick={() => setPage(index + 1)} className="disabled:opacity-40"
            style={{ ...NAV_BUTTON, background: 'var(--app-accent)', color: 'var(--app-on-accent)' }}>Next →</button>
        </div>
      )}
    </div>
  )
}

/** A row of buttons, one of them chosen. `active` is its index. */
export function Tabs({ tabs, active, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
      {tabs.map((tab, i) => (
        <button key={i} type="button" aria-pressed={i === active} onClick={() => onChange(i)}
          style={{
            fontSize: 12, padding: '5px 12px', borderRadius: 8, fontWeight: i === active ? 600 : 400,
            border: `1px solid ${i === active ? 'var(--app-accent)' : 'var(--app-line)'}`,
            background: i === active ? 'var(--app-accent-soft)' : 'transparent',
            color: i === active ? 'var(--app-text)' : 'var(--app-muted)',
          }}>{tab}</button>
      ))}
    </div>
  )
}

export function Heading({ children }) {
  return <h3 style={{ fontSize: 16, fontWeight: 500, color: 'var(--app-text)', marginBottom: 8, lineHeight: 1.4 }}>{children}</h3>
}

export function Para({ children }) {
  return <p style={TEXT}>{children}</p>
}

export function Strong({ children }) {
  return <strong style={{ fontWeight: 600, color: 'var(--app-text)' }}>{children}</strong>
}

/** A small coloured label, such as the kind of page this is. */
export function Tag({ label, color = 'blue' }) {
  return <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 500, padding: '2px 9px', borderRadius: 6, background: tint(toColor(color), 12), color: toColor(color), margin: '0 4px 10px 0' }}>{label}</span>
}

/** A remark beside the main text. */
export function Callout({ title, color = 'amber', children }) {
  return (
    <div style={{ borderLeft: `3px solid ${toColor(color)}`, background: tint(toColor(color), 8), borderRadius: '0 6px 6px 0', padding: '8px 12px', marginBottom: 10 }}>
      {title && <div style={{ fontSize: 12, fontWeight: 600, color: toColor(color), marginBottom: 4 }}>{title}</div>}
      <div style={{ fontSize: 13, color: 'var(--app-text)', lineHeight: 1.6 }}>{children}</div>
    </div>
  )
}

function Box({ title, color, children }) {
  return (
    <div style={{ background: tint(color, 8), border: `1px solid ${color}`, borderRadius: 12, padding: '1rem 1.25rem', marginBottom: 10 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 13, color: 'var(--app-text)', lineHeight: 1.65 }}>{children}</div>
    </div>
  )
}

/** The idea that the page was leading to. */
export const AhaBox = props => <Box {...props} color="var(--app-ok)" />

/** A mistake that is easy to make. */
export const WarnBox = props => <Box {...props} color="var(--app-error)" />

/** Code, or a calculation laid out by spaces and line breaks. */
export function CodeBox({ children }) {
  return <div style={{ background: 'var(--app-sunk)', borderRadius: 8, padding: '10px 14px', fontFamily: 'monospace', fontSize: 13, color: 'var(--app-text)', lineHeight: 1.9, marginBottom: 10, whiteSpace: 'pre-wrap', overflowX: 'auto' }}>{children}</div>
}

export function Columns({ count = 2, children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`, gap: 8, marginBottom: 10 }}>{children}</div>
}

/** A value with its name above it. */
export function Stat({ label, value, color = 'var(--app-text)' }) {
  return (
    <div style={{ background: 'var(--app-sunk)', borderRadius: 8, padding: '8px 12px' }}>
      <div style={{ fontSize: 11, color: 'var(--app-muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontFamily: 'monospace', fontSize: 13, color: toColor(color), lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{value}</div>
    </div>
  )
}

/** A calculation line by line: each step is { eq, why }. */
export function NumberedSteps({ steps }) {
  return (
    <ol style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
      {steps.map(({ eq, why }, i) => (
        <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--app-accent-soft)', color: 'var(--app-text)', fontSize: 11, fontWeight: 500, flexShrink: 0, marginTop: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--app-text)', background: 'var(--app-sunk)', padding: '5px 10px', borderRadius: 6, marginBottom: 3, lineHeight: 1.8 }}>{eq}</div>
            {why && <div style={{ fontSize: 12, color: 'var(--app-muted)', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{why}</div>}
          </div>
        </li>
      ))}
    </ol>
  )
}
