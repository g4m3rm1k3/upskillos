// A button that says what it opens, and a menu whose items each say what they do.
// Used for References and Tools in the top bar.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { GLASS_META } from '../../styles/courseColors.js'
import { focusableIn } from './useDialog.js'

/**
 * @param {{ label: string, emoji: string, more: string, title: string, tour?: string, className?: string,
 *   items: { key: string, label: string, desc: string, emoji?: string, glyph?: string, icon?: any, color?: string }[],
 *   onPick: (item: any) => void }} props
 */
export default function LabelledMenu({ label, emoji, more, title, items, onPick, tour, className = 'hidden lg:flex' }) {
  const [place, setPlace] = useState(null) // where the menu hangs, while it is open
  const button = useRef(null)
  const panel = useRef(null)

  const close = () => { setPlace(null); button.current?.focus({ preventScroll: true }) }
  const toggle = () => {
    if (place) { setPlace(null); return }
    const r = button.current.getBoundingClientRect()
    setPlace({ right: Math.max(8, Math.round(window.innerWidth - r.right)), top: Math.round(r.bottom + 8) })
  }

  useEffect(() => {
    if (!place) return undefined
    focusableIn(panel.current)[0]?.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape') { close(); return }
      const step = { ArrowRight: 1, ArrowDown: 2, ArrowLeft: -1, ArrowUp: -2 }[e.key]
      if (!step) return
      const list = focusableIn(panel.current)
      const to = list[list.indexOf(document.activeElement) + step]
      if (to) { e.preventDefault(); to.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [place])

  return (
    <>
      <button
        ref={button}
        onClick={toggle}
        data-tour={tour}
        aria-haspopup="true"
        aria-expanded={Boolean(place)}
        data-hint={label}
        data-hint-more={more}
        className={`${className} items-center gap-1.5 h-8 px-2.5 rounded-lg text-sm font-semibold text-app-text border border-app-line hover:bg-app-sunk hover:border-app-accent transition-colors`}
      >
        <span aria-hidden="true" className="text-[15px] leading-none">{emoji}</span>
        {label}
      </button>

      {place && createPortal(
        <>
          <div className="fixed inset-0 z-[9970]" onClick={() => setPlace(null)} />
          <div
            ref={panel}
            role="group"
            aria-label={label}
            className="fixed z-[9971] w-[40rem] max-w-[calc(100vw-16px)] max-h-[calc(100vh-80px)] overflow-y-auto p-3 bg-app-panel border border-app-line-strong rounded-2xl shadow-2xl"
            style={place}
          >
            <div className="text-sm font-bold text-app-text px-1 mb-2">{title}</div>
            <div className="grid grid-cols-2 gap-2">
              {items.map((item) => {
                const meta = GLASS_META[item.color] ?? GLASS_META.indigo
                const Icon = item.icon
                return (
                  <button
                    key={item.key}
                    onClick={() => { setPlace(null); onPick(item) }}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl text-left bg-app-sunk border border-app-line hover:border-app-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-app-accent transition-colors"
                  >
                    <span aria-hidden="true" className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-base text-white bg-gradient-to-br ${meta.header}`}>
                      {Icon ? <Icon className="w-4 h-4" /> : item.emoji ?? <span className="text-xs font-bold">{item.glyph}</span>}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold leading-tight text-app-text">{item.label}</span>
                      <span className="block text-xs leading-snug text-app-muted mt-0.5">{item.desc}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  )
}
