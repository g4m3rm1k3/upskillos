// Which tool, game and panel windows the app shell has open, and how each
// request changes that. No React here: a reducer and plain functions, tested
// in toolWindowState.test.ts. useToolWindows connects it to React and to the
// window events other parts of the app send ('oc-open-tool', 'oc-open-game', …).

export const WINDOW_IDS = [
  'grapher2d', 'grapher3d', 'grapherJsx', 'scratch', 'terminal', 'help', 'chat', 'mathOs',
  'calculator', 'sigma', 'polynomial', 'linearAlgebra', 'matrixReducer', 'compassQuick',
  'pool', 'basketball', 'golf', 'football', 'chemistry', 'physics', 'grapherCalc',
] as const
export type WindowId = typeof WINDOW_IDS[number]

export const GRAPHERS = ['grapher2d', 'grapher3d', 'grapherJsx'] as const
export type GrapherId = typeof GRAPHERS[number]

export interface ScratchFile { filePath?: string; dir?: string }

export interface ToolWindowsState {
  open: Record<WindowId, boolean>
  /** Passed to the grapher a lesson opened, until that grapher closes. */
  grapherConfig: unknown
  /** The file the scratchpad should open, if a page asked for one. */
  scratchFile: ScratchFile | null
  /** The scratchpad docked to one side of the page, and its width. */
  scratchSnap: 'left' | 'right' | null
  scratchSnapWidth: number
  /** The lesson context passed to MathOS when a lesson opened it. */
  mathOsConfig: unknown
  /** The reference overlay shown over the page ('greek-letters', 'game-rules', …). */
  referenceKey: string | null
}

export type ToolWindowsAction =
  | { type: 'open'; id: WindowId }
  | { type: 'close'; id: WindowId }
  | { type: 'toggle'; id: WindowId }
  | { type: 'openGrapher'; config?: { mode?: '2d' | '3d' | 'pro' } & Record<string, unknown> }
  | { type: 'switchGrapher'; from: GrapherId; to: GrapherId }
  | { type: 'closeGrapher'; id: GrapherId }
  | { type: 'closeGraphersAndTerminal' }
  | { type: 'openScratch'; file?: ScratchFile | null }
  | { type: 'closeScratch' }
  | { type: 'snapScratch'; side: 'left' | 'right' | null; width?: number }
  | { type: 'openMathOs'; config?: unknown }
  | { type: 'showReference'; key: string | null }

export function initialToolWindows(): ToolWindowsState {
  return {
    open: Object.fromEntries(WINDOW_IDS.map(id => [id, false])) as Record<WindowId, boolean>,
    grapherConfig: null,
    scratchFile: null,
    scratchSnap: null,
    scratchSnapWidth: 680,
    mathOsConfig: null,
    referenceKey: null,
  }
}

const withOpen = (state: ToolWindowsState, changes: Partial<Record<WindowId, boolean>>): ToolWindowsState =>
  ({ ...state, open: { ...state.open, ...changes } })

function apply(state: ToolWindowsState, action: ToolWindowsAction): ToolWindowsState {
  switch (action.type) {
    case 'open': return withOpen(state, { [action.id]: true })
    case 'close': return withOpen(state, { [action.id]: false })
    case 'toggle': return withOpen(state, { [action.id]: !state.open[action.id] })
    case 'openGrapher': {
      // A lesson asks for a grapher: show only the one for its mode ('pro', the JSXGraph one, by default).
      const mode = action.config?.mode ?? 'pro'
      const id: GrapherId = mode === '2d' ? 'grapher2d' : mode === '3d' ? 'grapher3d' : 'grapherJsx'
      return { ...withOpen(state, { grapher2d: false, grapher3d: false, grapherJsx: false, [id]: true }), grapherConfig: action.config }
    }
    case 'switchGrapher': return withOpen(state, { [action.from]: false, [action.to]: true })
    case 'closeGrapher': return { ...withOpen(state, { [action.id]: false }), grapherConfig: null }
    case 'closeGraphersAndTerminal': return withOpen(state, { grapher2d: false, grapher3d: false, grapherJsx: false, terminal: false })
    case 'openScratch': return { ...withOpen(state, { scratch: true }), scratchFile: action.file ?? state.scratchFile }
    case 'closeScratch': return { ...withOpen(state, { scratch: false }), scratchFile: null }
    case 'snapScratch': return { ...state, scratchSnap: action.side, scratchSnapWidth: action.width || state.scratchSnapWidth }
    case 'openMathOs': return { ...withOpen(state, { mathOs: true }), mathOsConfig: action.config || null }
    case 'showReference': return { ...state, referenceKey: action.key }
  }
}

export function toolWindowsReducer(state: ToolWindowsState, action: ToolWindowsAction): ToolWindowsState {
  const next = apply(state, action)
  // A closed scratchpad is never docked.
  return !next.open.scratch && next.scratchSnap !== null ? { ...next, scratchSnap: null } : next
}

/** The tool names pages send in 'oc-open-tool' events, and the window each one toggles. */
const TOOL_WINDOWS: Record<string, WindowId> = {
  'math-os': 'mathOs',
  calculator: 'calculator',
  sigma: 'sigma',
  polynomial: 'polynomial',
  'linear-algebra': 'linearAlgebra',
  python: 'terminal',
  terminal: 'terminal',
  javascript: 'terminal',
  scratchpad: 'scratch',
  grapher: 'grapher2d',
  'grapher-3d': 'grapher3d',
  jsxgraph: 'grapherJsx',
  'matrix-reducer': 'matrixReducer',
  'grapher-calc': 'grapherCalc',
  'compass-quick': 'compassQuick',
}

/** The action for an 'oc-open-tool' event, or null when the tool is unknown or not offered here. */
export function toolEventAction(tool: string | undefined, isMobile: boolean): ToolWindowsAction | null {
  const id = tool ? TOOL_WINDOWS[tool] : undefined
  if (!id) return null
  if (id === 'scratch' && isMobile) return null // the scratchpad is desktop-only
  return { type: 'toggle', id }
}

/** The games and labs pages open with 'oc-open-game', and the window each one opens. */
const GAME_WINDOWS: Record<string, WindowId> = {
  basketball: 'basketball',
  pool: 'pool',
  golf: 'golf',
  football: 'football',
  chemistry: 'chemistry',
  physics: 'physics',
}

/** The action for an 'oc-open-game' event, or null when the game is unknown. */
export function gameEventAction(game: string | undefined): ToolWindowsAction | null {
  const id = game ? GAME_WINDOWS[game] : undefined
  return id ? { type: 'open', id } : null
}
