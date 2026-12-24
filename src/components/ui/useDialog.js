// What every modal dialog needs, in one place: spread the returned props on the dialog's panel.
//
//   const dialog = useDialog({ open, onClose, label: 'Sign in' })
//   return open && <div className="backdrop"><div {...dialog}>…</div></div>
//
// While open:
//   - focus moves into the panel (to an element marked data-autofocus, else its first control),
//   - Tab and Shift+Tab cycle through the panel's controls and never reach the page behind it,
//   - Escape calls onClose,
//   - when it closes, focus goes back to whatever had it before (usually the button that opened it).
// Dialogs can open over dialogs: only the top one answers Tab and Escape.
import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, iframe, [contenteditable="true"], [tabindex]:not([tabindex="-1"])'
const stack = []

export function focusableIn(el) {
  return [...el.querySelectorAll(FOCUSABLE)].filter(n => !n.disabled && !n.closest('[inert]') && n.getClientRects().length > 0)
}

/**
 * @param {{ open?: boolean, onClose?: () => void, label?: string, ref?: import('react').RefObject<any> }} [options]
 */
export function useDialog({ open = true, onClose, label, ref: given } = {}) {
  const own = useRef(null)
  const ref = given ?? own
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return undefined
    const panel = ref.current
    if (!panel) return undefined
    const token = {}
    stack.push(token)
    const before = document.activeElement
    if (!panel.contains(document.activeElement)) {
      const first = panel.querySelector('[data-autofocus]') || focusableIn(panel)[0] || panel
      first.focus({ preventScroll: true })
    }
    const onKey = (e) => {
      if (stack.at(-1) !== token) return
      if (e.key === 'Escape' && closeRef.current) {
        e.preventDefault()
        e.stopPropagation()
        closeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusableIn(panel)
      if (!list.length) { e.preventDefault(); panel.focus({ preventScroll: true }); return }
      const first = list[0], last = list.at(-1), here = document.activeElement
      const outside = !panel.contains(here)
      if (e.shiftKey && (here === first || here === panel || outside)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (here === last || outside)) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      stack.splice(stack.indexOf(token), 1)
      if (before && typeof before.focus === 'function' && document.contains(before)) before.focus({ preventScroll: true })
    }
  }, [open])

  return { ref, role: 'dialog', 'aria-modal': true, 'aria-label': label, tabIndex: -1 }
}
