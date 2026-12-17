// Connects the tool-window rules (toolWindowState.ts) to React state and to the
// window events the rest of the app uses to open windows without importing the shell.
import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import {
  gameEventAction, initialToolWindows, toolEventAction, toolWindowsReducer,
  type ToolWindowsAction, type ToolWindowsState,
} from './toolWindowState'

type Detail = Record<string, unknown> | undefined
const detailOf = (e: Event): Detail => (e as CustomEvent).detail ?? undefined

declare global {
  interface Window { __openMathOS?: (config?: unknown) => void }
}

/**
 * Tool windows for the shell. `locationKey` changes on every navigation; it closes
 * the reference overlay, which is a lookup over the current page.
 */
export function useToolWindows(isMobile: boolean, locationKey: string) {
  const [state, dispatch] = useReducer(toolWindowsReducer, undefined, initialToolWindows)
  // Event listeners are registered once; they read the latest state through this ref.
  const stateRef = useRef<ToolWindowsState>(state)
  stateRef.current = state

  useEffect(() => {
    const onTool = (e: Event) => {
      const tool = detailOf(e)?.tool as string | undefined
      const action = toolEventAction(tool, isMobile)
      if (!action) return
      // Opening the terminal for Python also opens a Python tab in it.
      if (tool === 'python' && !stateRef.current.open.terminal) {
        window.dispatchEvent(new CustomEvent('oc-terminal-open-tab', { detail: { type: 'python' } }))
      }
      dispatch(action)
    }
    const onGame = (e: Event) => {
      const action = gameEventAction(detailOf(e)?.game as string | undefined)
      if (action) dispatch(action)
    }
    const onChat = () => dispatch({ type: 'toggle', id: 'chat' })
    const onHelp = () => dispatch({ type: 'open', id: 'help' })
    // Every reference/lookup overlay (formulas, Greek letters, game rules, …) opens through this
    // event instead of navigating, so opening one never leaves the page the learner is on.
    const onReference = (e: Event) => dispatch({ type: 'showReference', key: (detailOf(e)?.key as string) ?? null })
    const onScratch = (e: Event) => {
      if (isMobile) return
      const d = detailOf(e)
      const file = d?.filePath || d?.dir ? { filePath: d.filePath as string, dir: d.dir as string } : null
      dispatch({ type: 'openScratch', file })
    }
    const listeners: [string, (e: Event) => void][] = [
      ['oc-open-tool', onTool], ['oc-open-game', onGame], ['oc-toggle-chat', onChat],
      ['oc-toggle-help', onHelp], ['oc-open-reference', onReference], ['oc-open-scratchpad', onScratch],
    ]
    for (const [name, fn] of listeners) window.addEventListener(name, fn)
    return () => { for (const [name, fn] of listeners) window.removeEventListener(name, fn) }
  }, [isMobile])

  // Lessons open MathOS with their own context through this global.
  useEffect(() => {
    window.__openMathOS = (config) => dispatch({ type: 'openMathOs', config })
    return () => { delete window.__openMathOS }
  }, [])

  // Other components style themselves around the open chat panel.
  useEffect(() => {
    document.body.dataset.chatOpen = state.open.chat ? '1' : '0'
    return () => { delete document.body.dataset.chatOpen }
  }, [state.open.chat])

  useEffect(() => { dispatch({ type: 'showReference', key: null }) }, [locationKey])

  useEffect(() => {
    if (!state.referenceKey) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) dispatch({ type: 'showReference', key: null })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.referenceKey])

  const openGrapher = useCallback((config?: { mode?: '2d' | '3d' | 'pro' }) => dispatch({ type: 'openGrapher', config }), [])
  const grapherContext = useMemo(() => ({ openGrapher }), [openGrapher])

  return { state, dispatch: dispatch as (action: ToolWindowsAction) => void, grapherContext }
}
