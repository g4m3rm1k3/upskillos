import { describe, expect, it } from 'vitest'
import {
  gameEventAction, initialToolWindows, toolEventAction, toolWindowsReducer as reduce,
  type ToolWindowsAction, type ToolWindowsState, type WindowId,
} from './toolWindowState'

const run = (...actions: ToolWindowsAction[]): ToolWindowsState => actions.reduce(reduce, initialToolWindows())
const openIds = (s: ToolWindowsState) => (Object.keys(s.open) as WindowId[]).filter(id => s.open[id])

describe('tool windows', () => {
  it('start with everything closed', () => {
    expect(openIds(initialToolWindows())).toEqual([])
  })

  it('toggle, open and close one window without touching the others', () => {
    expect(openIds(run({ type: 'toggle', id: 'calculator' }, { type: 'open', id: 'help' }))).toEqual(['help', 'calculator'])
    expect(openIds(run({ type: 'open', id: 'help' }, { type: 'toggle', id: 'help' }))).toEqual([])
  })

  describe('graphers', () => {
    it('a lesson opens only the grapher for its mode, with its settings', () => {
      const s = run({ type: 'toggle', id: 'grapher2d' }, { type: 'openGrapher', config: { mode: '3d', fn: 'x^2' } })
      expect(openIds(s)).toEqual(['grapher3d'])
      expect(s.grapherConfig).toEqual({ mode: '3d', fn: 'x^2' })
    })
    it('the JSXGraph grapher is the default', () => {
      expect(openIds(run({ type: 'openGrapher' }))).toEqual(['grapherJsx'])
    })
    it('switching hands over from one grapher to another', () => {
      expect(openIds(run({ type: 'open', id: 'grapher2d' }, { type: 'switchGrapher', from: 'grapher2d', to: 'grapher3d' }))).toEqual(['grapher3d'])
    })
    it('closing a grapher forgets the lesson settings', () => {
      const s = run({ type: 'openGrapher', config: { mode: '2d' } }, { type: 'closeGrapher', id: 'grapher2d' })
      expect(openIds(s)).toEqual([])
      expect(s.grapherConfig).toBeNull()
    })
    it('the narrow-screen backdrop closes the graphers and the terminal only', () => {
      const s = run({ type: 'open', id: 'grapher2d' }, { type: 'open', id: 'terminal' }, { type: 'open', id: 'help' }, { type: 'closeGraphersAndTerminal' })
      expect(openIds(s)).toEqual(['help'])
    })
  })

  describe('scratchpad', () => {
    it('opens with a requested file and keeps it until closed', () => {
      const s = run({ type: 'openScratch', file: { filePath: 'a.py' } }, { type: 'openScratch' })
      expect(s.open.scratch).toBe(true)
      expect(s.scratchFile).toEqual({ filePath: 'a.py' })
      expect(run({ type: 'openScratch', file: { filePath: 'a.py' } }, { type: 'closeScratch' }).scratchFile).toBeNull()
    })
    it('docks to a side, keeping its last width when none is given', () => {
      const s = run({ type: 'openScratch' }, { type: 'snapScratch', side: 'right', width: 500 }, { type: 'snapScratch', side: 'left' })
      expect([s.scratchSnap, s.scratchSnapWidth]).toEqual(['left', 500])
    })
    it('is never docked once closed, however it was closed', () => {
      const docked: ToolWindowsAction[] = [{ type: 'openScratch' }, { type: 'snapScratch', side: 'right' }]
      expect(run(...docked, { type: 'closeScratch' }).scratchSnap).toBeNull()
      expect(run(...docked, { type: 'toggle', id: 'scratch' }).scratchSnap).toBeNull()
    })
  })

  it('MathOS keeps the lesson context it was opened with', () => {
    const s = run({ type: 'openMathOs', config: { lesson: 'x' } })
    expect([s.open.mathOs, s.mathOsConfig]).toEqual([true, { lesson: 'x' }])
    expect(run({ type: 'openMathOs' }).mathOsConfig).toBeNull()
  })

  it('shows and hides a reference overlay', () => {
    expect(run({ type: 'showReference', key: 'greek-letters' }).referenceKey).toBe('greek-letters')
    expect(run({ type: 'showReference', key: 'greek-letters' }, { type: 'showReference', key: null }).referenceKey).toBeNull()
  })
})

describe('window events', () => {
  it('every tool the top bar sends maps to a window', () => {
    const tools = ['calculator', 'compass-quick', 'grapher', 'grapher-3d', 'javascript', 'jsxgraph', 'linear-algebra',
      'math-os', 'matrix-reducer', 'polynomial', 'python', 'scratchpad', 'sigma', 'terminal']
    for (const tool of tools) expect(toolEventAction(tool, false), tool).not.toBeNull()
  })
  it('python, javascript and terminal all toggle the terminal', () => {
    for (const tool of ['python', 'javascript', 'terminal']) expect(toolEventAction(tool, false)).toEqual({ type: 'toggle', id: 'terminal' })
  })
  it('the scratchpad is not offered on phones', () => {
    expect(toolEventAction('scratchpad', true)).toBeNull()
    expect(toolEventAction('scratchpad', false)).toEqual({ type: 'toggle', id: 'scratch' })
  })
  it('unknown tools and games do nothing', () => {
    expect(toolEventAction('nope', false)).toBeNull()
    expect(toolEventAction(undefined, false)).toBeNull()
    expect(gameEventAction('nope')).toBeNull()
  })
  it('games open their window', () => {
    for (const game of ['basketball', 'pool', 'golf', 'football', 'chemistry', 'physics']) {
      expect(gameEventAction(game)?.type, game).toBe('open')
    }
  })
})
