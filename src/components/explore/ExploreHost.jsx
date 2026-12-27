// Opens Explore: from its button, from Ctrl+K, from any 'oc-open-explore' event ({ tab, query }), and by
// itself about once a week when something was added. The panel is loaded only when it opens.
import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { newsIsDue } from '../../data/whatsNewSeen.js'
import { TOUR_SEEN_KEY } from '../../context/TourContext.jsx'
import { useDesktop } from '../desktop/DesktopProvider.jsx'

const ExplorePanel = lazy(() => import('./ExplorePanel.jsx'))

const isTyping = el => Boolean(el?.closest?.('input, textarea, select, [contenteditable="true"], .monaco-editor, .xterm'))
const tourSeen = () => { try { return Boolean(localStorage.getItem(TOUR_SEEN_KEY)) } catch { return false } }

export default function ExploreHost() {
  const [view, setView] = useState(null) // { tab, query } while open
  const { pathname } = useLocation()
  const desktop = useDesktop()
  const busy = pathname !== '/' || (desktop?.windows ?? []).some(w => w.state !== 'minimized')

  useEffect(() => {
    const onOpen = e => setView({ tab: e.detail?.tab ?? 'all', query: e.detail?.query ?? '', at: Date.now() })
    const onKey = e => {
      // Editors use Ctrl+K themselves.
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k' || isTyping(e.target)) return
      e.preventDefault()
      setView(v => (v ? null : { tab: 'all', query: '', at: Date.now() }))
    }
    window.addEventListener('oc-open-explore', onOpen)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('oc-open-explore', onOpen)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  // Only on the home page with nothing open, and never before the welcome was seen.
  useEffect(() => {
    if (busy || !tourSeen() || !newsIsDue()) return undefined
    const t = setTimeout(() => setView(v => v ?? { tab: 'new', query: '', at: Date.now() }), 1500)
    return () => clearTimeout(t)
  }, [busy])

  if (!view) return null
  return (
    <Suspense fallback={null}>
      <ExplorePanel key={view.at} initialTab={view.tab} initialQuery={view.query} onClose={() => setView(null)} />
    </Suspense>
  )
}
