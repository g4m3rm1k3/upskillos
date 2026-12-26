import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import FloatingWindow from './FloatingWindow.jsx'
import { getLabEntry } from '../../labs/labLoader.js'
import { getGameEntry } from '../../games/gameLoader.js'
import { useGlobalTheme } from '../../context/ThemeContext.jsx'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Taskbar from './Taskbar.jsx'
import { LABS } from '../../labs/labRegistryLoader.js'
import { askForDesktopApp, onDesktopApp } from '../desktop-app/desktopApp.js'
import { readWindowPrefs, writeWindowPrefs } from './windowPrefs.js'

const DesktopContext = createContext(null)
export const useDesktop = () => useContext(DesktopContext)

const BASE_Z = 1700

// The windows open in this browser tab, so a reload puts them back. A link to a lab opens it as a
// window and leaves the address on the page underneath, so without this a reload lost every open
// lab (and the learner's place in it). Session storage: a new tab or a new visit starts clean.
const OPEN_KEY = 'oc-open-windows-v1'

function readOpen() {
  try {
    const list = JSON.parse(sessionStorage.getItem(OPEN_KEY) || '[]')
    return Array.isArray(list) ? list.filter(w => typeof w?.id === 'string') : []
  } catch { return [] }
}

// A window's id is the key of the lab or game it shows. Anything else (a tool window opened with
// its own id) isn't reopened.
async function entryFor(id) {
  return (await getLabEntry(id).catch(() => null)) ?? (await getGameEntry(id).catch(() => null))
}

export default function DesktopProvider({ children }) {
  const [windows, setWindows] = useState([])
  const [focusOrder, setFocusOrder] = useState([])
  const { pageEffect } = useGlobalTheme()
  const reduceMotion = useReducedMotion()
  const [style, setStyleState] = useState(
    () => localStorage.getItem('oc-desktop-style') || 'taskbar'
  )

  // AppShell keeps content clear of the Taskbar with --dock-space (index.css):
  // regular routes pad <main> by it, full-screen routes subtract it from 100vh.
  // Body padding is not needed and caused every full-screen lab to be scrollable by 44px.

  const openIds = useRef([])
  openIds.current = windows.map(w => w.id)

  // `reopened`: put back after a reload, so nobody just asked for it.
  const openWindow = useCallback(({ reopened = false, ...config }) => {
    // A lab that needs the Windows app (meta.js desktopApp) offers it as it opens in a browser.
    // Just after, not at once: the new window takes the focus first, so the popup keeps it, and closing
    // the popup gives it back to the window.
    const needs = LABS.find(lab => lab.key === config.id)?.desktopApp
    if (needs && !reopened && !onDesktopApp() && !openIds.current.includes(config.id)) setTimeout(() => askForDesktopApp(needs), 100)
    setWindows(prev => {
      const exists = prev.find(w => w.id === config.id)
      if (exists) {
        return prev.map(w => w.id === config.id
          ? { ...w, state: w.state === 'minimized' ? (w.restoreTo ?? 'normal') : w.state }
          : w
        )
      }
      // A caller that left out the size gets the lab's own (meta.js width/height): opening Database
      // Design Lab from the Start menu used the small default while its meta asked for 1440 × 920.
      const meta = LABS.find(lab => lab.key === config.id)
      const prefs = readWindowPrefs(config.id)
      return [...prev, {
        width: meta?.width, height: meta?.height, ...config,
        saved: prefs?.w && prefs?.h ? { w: prefs.w, h: prefs.h } : null,
        state: prefs?.maximized ? 'maximized' : 'normal',
        offset: prev.length,
      }]
    })
    setFocusOrder(prev => [...prev.filter(id => id !== config.id), config.id])
  }, [])

  const closeWindow = useCallback((id) => {
    setWindows(prev => prev.filter(w => w.id !== id))
    setFocusOrder(prev => prev.filter(fid => fid !== id))
  }, [])

  const minimizeWindow = useCallback((id) => {
    // Remembers how it was, so a maximized window comes back maximized.
    setWindows(prev => prev.map(w => w.id === id && w.state !== 'minimized' ? { ...w, state: 'minimized', restoreTo: w.state } : w))
  }, [])

  const toggleMaximize = useCallback((id) => {
    setWindows(prev => prev.map(w => {
      if (w.id !== id) return w
      const state = w.state === 'maximized' ? 'normal' : 'maximized'
      writeWindowPrefs(id, { maximized: state === 'maximized' })
      return { ...w, state }
    }))
  }, [])

  const focusWindow = useCallback((id) => {
    setWindows(prev => prev.map(w =>
      w.id === id && w.state === 'minimized' ? { ...w, state: w.restoreTo ?? 'normal' } : w
    ))
    setFocusOrder(prev => [...prev.filter(fid => fid !== id), id])
  }, [])

  // Reopen the windows this tab had before a reload, in the order they were focused. Until that's
  // done, the empty starting list must not overwrite what was saved.
  const restored = useRef(false)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      for (const saved of readOpen()) {
        const entry = await entryFor(saved.id)
        if (cancelled) return
        if (!entry?.component) continue
        openWindow({ id: saved.id, label: entry.label, emoji: entry.emoji, Component: entry.component, width: entry.width, height: entry.height, backTo: '/', reopened: true })
        if (saved.state === 'maximized' || saved.state === 'minimized') {
          setWindows(prev => prev.map(w => w.id === saved.id ? { ...w, state: saved.state } : w))
        }
      }
      restored.current = true
    })()
    // A cancelled run (React's dev double-mount) leaves `restored` false, so the saved list stays
    // put for the run that replaces it.
    return () => { cancelled = true }
  }, [openWindow])

  useEffect(() => {
    if (!restored.current) return
    const byFocus = [...windows].sort((a, b) => focusOrder.indexOf(a.id) - focusOrder.indexOf(b.id))
    try { sessionStorage.setItem(OPEN_KEY, JSON.stringify(byFocus.map(w => ({ id: w.id, state: w.state })))) } catch {}
  }, [windows, focusOrder])

  const setStyle = useCallback((value) => {
    setStyleState(value)
    localStorage.setItem('oc-desktop-style', value)
  }, [])

  const value = useMemo(() => ({
    windows,
    openWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    focusWindow,
    desktopStyle: style,
    setDesktopStyle: setStyle,
  }), [windows, openWindow, closeWindow, minimizeWindow, toggleMaximize, focusWindow, style, setStyle])

  // A maximized window sits above the page's own bars (1800). Every window focused after it, maximized
  // or not, goes above it too: otherwise a window opened from a maximized one (Game Studio opening
  // Sprite Forge) opened behind it, out of sight.
  const firstMaximized = Math.min(...windows.filter(w => w.state === 'maximized').map(w => focusOrder.indexOf(w.id)).filter(i => i >= 0))
  const zOf = (w) => {
    const order = focusOrder.indexOf(w.id)
    return (order >= firstMaximized ? 1800 : BASE_Z) + order
  }
  // A maximized window hides the page and every window below it (not the dock: it stops above it). Those are made inert,
  // so Tab can't reach controls the learner can't see and a screen reader doesn't read them.
  const topMaximized = Math.max(-1, ...windows.filter(w => w.state === 'maximized').map(w => focusOrder.indexOf(w.id)))
  const covered = (w) => topMaximized >= 0 && focusOrder.indexOf(w.id) < topMaximized
  const inert = (hidden) => (hidden ? { inert: '' } : {})

  return (
    <DesktopContext.Provider value={value}>
      <div style={{ display: 'contents' }} {...inert(topMaximized >= 0)}>{children}</div>
      <AnimatePresence>
        {/* A minimized window stays mounted, only hidden: minimizing must not throw away its work (an
            unsaved project, a running game), as closing does. */}
        {windows
          .map(w => {
            const exit = !reduceMotion && pageEffect === 'fire' ? {
              opacity: 0,
              filter: 'sepia(1) hue-rotate(-30deg) saturate(5) blur(10px) brightness(2) contrast(1.5)',
              scale: 0.9,
              y: -30,
              transition: { duration: 0.5 }
            } : {
              opacity: 0,
              transition: { duration: 0 }
            }

            return (
              <motion.div
                key={w.id}
                {...inert(covered(w))}
                initial={false}
                animate={{ opacity: 1, scale: 1, filter: 'sepia(0) hue-rotate(0deg) saturate(1) blur(0px) brightness(1) contrast(1)', y: 0 }}
                exit={exit}
                style={{
                  position: 'fixed',
                  inset: 0,
                  pointerEvents: 'none',
                  zIndex: zOf(w),
                  display: w.state === 'minimized' ? 'none' : undefined,
                }}
              >
                <FloatingWindow
                  win={w}
                  zIndex={zOf(w)}
                  onClose={() => closeWindow(w.id)}
                  onMinimize={() => minimizeWindow(w.id)}
                  onMaximize={() => toggleMaximize(w.id)}
                  onFocus={() => focusWindow(w.id)}
                />
              </motion.div>
            )
          })}
      </AnimatePresence>
      <Taskbar
        windows={windows}
        desktopStyle={style}
        onFocus={focusWindow}
        onClose={closeWindow}
      />
    </DesktopContext.Provider>
  )
}
