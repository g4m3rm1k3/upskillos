// Names an icon at once when the mouse or the keyboard reaches it. A browser's own title takes a second to
// appear and never does for the keyboard. Put data-hint="Name" on a button, and data-hint-more="What it does"
// when the name isn't enough. The button still needs an aria-label or text of its own.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

const WIDTH = 240

export default function HintLayer() {
  const [hint, setHint] = useState(null)

  useEffect(() => {
    let timer
    const hide = () => { clearTimeout(timer); setHint(null) }
    const show = el => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!el.isConnected) return
        const r = el.getBoundingClientRect()
        const above = r.top > window.innerHeight / 2
        setHint({
          name: el.dataset.hint, more: el.dataset.hintMore,
          left: Math.min(Math.max(r.left + r.width / 2 - WIDTH / 2, 8), window.innerWidth - WIDTH - 8),
          ...(above ? { bottom: window.innerHeight - r.top + 12 } : { top: r.bottom + 10 }),
        })
      }, 120)
    }
    const over = e => { const el = e.target.closest?.('[data-hint]'); if (el && e.pointerType !== 'touch') show(el); else hide() }
    const focus = e => { const el = e.target.closest?.('[data-hint]'); if (el?.matches(':focus-visible')) show(el); else hide() }
    document.addEventListener('pointerover', over)
    document.addEventListener('focusin', focus)
    document.addEventListener('pointerdown', hide)
    document.addEventListener('keydown', hide)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('pointerdown', hide)
      document.removeEventListener('keydown', hide)
    }
  }, [])

  if (!hint) return null
  const { name, more, ...place } = hint
  return createPortal(
    <div aria-hidden="true" className="fixed z-[9980] pointer-events-none flex justify-center" style={{ width: WIDTH, ...place }}>
      <div className="px-3 py-2 rounded-lg bg-app-panel text-app-text border border-app-line-strong shadow-xl text-center">
        <div className="text-xs font-bold">{name}</div>
        {more && <div className="text-[11px] leading-snug text-app-muted mt-0.5">{more}</div>}
      </div>
    </div>,
    document.body,
  )
}
