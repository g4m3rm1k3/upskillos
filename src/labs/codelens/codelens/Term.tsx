// A word from glossary.ts with a dotted underline: hovering it (or focusing it with Tab) shows
// what it means; clicking it opens the Words dialog at that word when there is more to read.
// The panels CodeLens draws in clip their overflow, so the hover box is drawn into document.body.
import { createContext, useContext, useId, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCodeLensTheme } from './ThemeContext'
import { glossary, splitObjectIds, type GlossaryId } from './glossary'

export interface GlossaryContextValue {
  /** The editor's language: the meanings are written for it. */
  lang?: string
  /** Opens the Words dialog at this word. */
  openWord?: (id: GlossaryId) => void
}

export const GlossaryContext = createContext<GlossaryContextValue>({})

const BOX_WIDTH = 320

export function Term({ id, children }: { id: GlossaryId; children?: ReactNode }) {
  const { theme: { ui } } = useCodeLensTheme()
  const { lang, openWord } = useContext(GlossaryContext)
  const entry = glossary(id, lang)
  const tipId = useId()
  const [at, setAt] = useState<{ x: number; y: number; above: boolean } | null>(null)
  const more = !!(entry.more || entry.example) && !!openWord

  const show = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const above = r.bottom + 160 > window.innerHeight
    setAt({ x: Math.max(8, Math.min(r.left, window.innerWidth - BOX_WIDTH - 8)), y: above ? r.top - 6 : r.bottom + 6, above })
  }
  const open = (e: MouseEvent) => {
    if (!more) return
    // The word can sit inside something clickable (a tab, a row that expands); this click is for the word.
    e.stopPropagation()
    setAt(null)
    openWord!(id)
  }

  return (
    <span
      tabIndex={0}
      aria-describedby={at ? tipId : undefined}
      onMouseEnter={e => show(e.currentTarget)}
      onMouseLeave={() => setAt(null)}
      onFocus={e => show(e.currentTarget)}
      onBlur={() => setAt(null)}
      onClick={open}
      onKeyDown={e => { if (more && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); setAt(null); openWord!(id) } }}
      style={{
        textDecoration: 'underline dotted', textUnderlineOffset: 3, textDecorationColor: 'currentColor',
        cursor: more ? 'pointer' : 'help', outlineOffset: 2,
      }}
    >
      {children ?? entry.term}
      {at && createPortal(
        <div
          id={tipId}
          role="tooltip"
          style={{
            position: 'fixed', left: at.x, top: at.y, transform: at.above ? 'translateY(-100%)' : undefined,
            zIndex: 10000, width: BOX_WIDTH, pointerEvents: 'none',
            background: ui.panelBg2, border: `1px solid ${ui.borderStrong}`, borderRadius: 8,
            padding: '8px 11px', boxShadow: '0 6px 24px rgba(0,0,0,0.55)',
            fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, lineHeight: 1.55,
            color: ui.text, textAlign: 'left', whiteSpace: 'normal', fontWeight: 400, letterSpacing: 0,
            textTransform: 'none',
          }}
        >
          <div style={{ fontWeight: 700, color: ui.accent, marginBottom: 3 }}>{entry.term}</div>
          <div>{entry.short}</div>
          {more && <div style={{ marginTop: 6, fontSize: 11, color: ui.textFaint }}>Click to read more, with an example.</div>}
        </div>,
        document.body,
      )}
    </span>
  )
}

/** Text with each object number in it (#1, #14) explained on hover. */
export function IdText({ text }: { text: string }) {
  const parts = splitObjectIds(text)
  if (parts.length === 1 && !parts[0].id) return <>{text}</>
  return <>{parts.map((part, i) => part.id ? <Term key={i} id="object-id">{part.text}</Term> : <span key={i}>{part.text}</span>)}</>
}
