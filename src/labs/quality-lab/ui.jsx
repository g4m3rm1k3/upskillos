// Small shared pieces: the "why this screen" box every screen opens with, the explain panel,
// status chips, and number formatting.
import { useState } from 'react'
import { ChevronDown, ChevronRight, Lightbulb, MessageSquareText } from 'lucide-react'
import { STATUS } from './analysis.js'

export const num = (v, d = 3) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d))

const SEEN = 'upskillos.quality-lab.why-closed'
const closedSet = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')) } catch { return new Set() } }

/** The purpose of a screen, in two or three sentences, with more for anyone who wants it. Folds away. */
export function Why({ id, title, children, more }) {
  const [open, setOpen] = useState(() => !closedSet().has(id))
  const [deep, setDeep] = useState(false)
  const toggle = () => {
    const s = closedSet()
    if (open) s.add(id); else s.delete(id)
    try { localStorage.setItem(SEEN, JSON.stringify([...s])) } catch { /* fine */ }
    setOpen(!open)
  }
  return (
    <section className={`ql-why ${open ? 'is-open' : ''}`}>
      <button type="button" className="ql-why-head" onClick={toggle} aria-expanded={open}>
        <Lightbulb size={15} /> <span>{title}</span> {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
      </button>
      {open && (
        <div className="ql-why-body">
          {children}
          {more && (
            <>
              <button type="button" className="ql-link" onClick={() => setDeep(!deep)}>{deep ? 'Less' : 'Tell me more'}</button>
              {deep && <div className="ql-why-more">{more}</div>}
            </>
          )}
        </div>
      )}
    </section>
  )
}

/** The plain-language reading of a result. */
export function Explain({ title = 'What this says', paragraphs }) {
  return (
    <aside className="ql-explain" aria-label={title}>
      <h3><MessageSquareText size={15} /> {title}</h3>
      {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
    </aside>
  )
}

export function StatusChip({ status }) {
  return <span className={`ql-status is-${status}`} title={STATUS[status].text}>{STATUS[status].label}</span>
}

/** Read a cell as a number; "" → null; anything else unreadable → NaN. */
export function readNumber(text) {
  const t = String(text ?? '').trim().replace(/^[Ø⌀]/, '').replace(/−/g, '-')
  if (t === '') return null
  const v = Number(/^[+-]?\d+,\d+$/.test(t) ? t.replace(',', '.') : t)
  return Number.isFinite(v) ? v : NaN
}

/**
 * The typo guard: a reading more than 10 tolerance widths from nominal is probably a slip. Returns null (fine),
 * { level: 'out', text } (believable but out of tolerance) or { level: 'suspect', text } (confirm first).
 */
export function guard(char, v) {
  if (v == null || Number.isNaN(v)) return Number.isNaN(v) ? { level: 'suspect', text: 'Not a number' } : null
  const { lsl, usl, nominal } = char
  const centre = nominal ?? (lsl != null && usl != null ? (lsl + usl) / 2 : (usl ?? lsl ?? 0))
  const width = lsl != null && usl != null ? usl - lsl : Math.abs(usl ?? lsl ?? centre) || 1
  const inside = x => (lsl == null || x >= lsl) && (usl == null || x <= usl)
  if (Math.abs(v - centre) > 10 * width) {
    for (const f of [10, 0.1, 100, 0.01]) {
      const w = Number((v * f).toPrecision(12))
      if (inside(w)) return { level: 'suspect', text: `Far from the tolerance — a misplaced decimal point? ${w} would fit. Press Enter again to keep ${v}.` }
    }
    return { level: 'suspect', text: `Far from the tolerance. Press Enter again to keep ${v}.` }
  }
  if (lsl != null && v < lsl) return { level: 'out', text: `Out of tolerance: ${Number((lsl - v).toPrecision(6))} below the lower limit` }
  if (usl != null && v > usl) return { level: 'out', text: `Out of tolerance: ${Number((v - usl).toPrecision(6))} above the upper limit` }
  return null
}
