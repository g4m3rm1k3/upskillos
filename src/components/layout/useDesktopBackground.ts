// State behind the desktop (home) screen's background: which background is
// shown, its right-click menu, and the one-time hint that the menu exists.
import { useCallback, useEffect, useState } from 'react'

export type DesktopMode = 'home' | 'graph'

const MODE_KEY = 'oc-desktop-mode'
const HINT_KEY = 'oc-desktop-hint-seen'

export function useDesktopBackground() {
  const [mode, setModeState] = useState<DesktopMode>(() => (localStorage.getItem(MODE_KEY) as DesktopMode) || 'home')
  const setMode = useCallback((next: DesktopMode) => {
    setModeState(next)
    localStorage.setItem(MODE_KEY, next)
  }, [])

  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  useEffect(() => {
    if (!menu) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  // Dismissed for good by its close button or by discovering the menu.
  const [showHint, setShowHint] = useState(() => !localStorage.getItem(HINT_KEY))
  const dismissHint = useCallback(() => {
    setShowHint(false)
    localStorage.setItem(HINT_KEY, '1')
  }, [])

  const openMenu = useCallback((x: number, y: number) => {
    setMenu({ x, y })
    if (showHint) dismissHint()
  }, [showHint, dismissHint])

  // The node picked on the codebase-graph background, shown in a side panel.
  const [selectedNode, setSelectedNode] = useState<unknown>(null)

  return { mode, setMode, menu, openMenu, closeMenu: () => setMenu(null), showHint, dismissHint, selectedNode, setSelectedNode }
}
