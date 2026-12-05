// executeScript: run MATLAB source (plus optional project files) and collect
// printed output, figures, workspace, controls and written files.
import { createExecutionEngine } from '../engine.js'
import { makePlotState, buildFigureFromPlotState } from '../plot.js'
import { detectMatlabCompatibilityWarnings } from '../compat.js'
import type { EngineOptions, ExecutionResult, WorkspaceEntry } from '../types.js'
import { Interp, Frame, RunError, Builtin } from './interp.js'
import { MValue, className, dims, numel } from './values.js'
import { brief, setFormat } from './display.js'
import { numericBuiltins } from './builtins/numeric.js'
import { textBuiltins } from './builtins/text.js'
import { dataBuiltins } from './builtins/data.js'
import { systemBuiltins } from './builtins/system.js'
import { extraBuiltins } from './builtins/extra.js'
import { stats2Builtins } from './builtins/stats2.js'
import { symBuiltins, SYM_AWARE, SYM_UNARY, isSym } from './sym.js'
import { makeFallback, toJS, fromJS } from './bridge.js'
import { onSingularWarning } from './ops.js'

export interface RunOptions extends EngineOptions {
  /** Other files of the project, path -> text (function files, CSV data, .mat files). */
  files?: Record<string, string>
  /** Name of the file being run, for error messages. */
  fileName?: string
  /** Code run first, silently, in the same workspace: earlier notebook cells or live-script sections.
   *  Their variables and functions are available; their output and plots are not shown. */
  preludes?: string[]
  timeLimitMs?: number
  /** Called with each piece of text as the script prints it (not for preludes), so a caller can show
   *  output while a long run is still going, or keep it if the run is stopped. */
  onOutput?: (text: string) => void
}

export interface RunResult extends ExecutionResult {
  /** Files the script created or changed (writematrix, save, fopen/fprintf). */
  files: Record<string, string>
}

/** Error thrown by executeScript; carries what was printed before it. */
export class OpenMatError extends Error {
  output: string
  line: number | null
  file: string | null
  identifier: string
  partial: RunResult | null
  constructor(message: string, info: { output: string; line: number | null; file: string | null; identifier: string; partial: RunResult | null }) {
    super(message)
    this.output = info.output
    this.line = info.line
    this.file = info.file
    this.identifier = info.identifier
    this.partial = info.partial
  }
}

export function executeScript(source: string, options: RunOptions = {}): RunResult {
  setFormat('short')
  const legacy = createExecutionEngine({ controlValues: options.controlValues ?? {}, extensions: options.extensions ?? [] })
  const mainName = options.fileName ?? 'script'
  let buf = ''
  let quiet = false
  const print = (text: string) => { buf += text; if (!quiet) options.onOutput?.(text) }
  const flushLegacy = () => {
    while (legacy.logs.length) {
      const line = legacy.logs.shift()
      if (line) print(line + '\n')
    }
  }
  const write = (s: string) => { flushLegacy(); print(s) }

  const files: Record<string, string> = { ...(options.files ?? {}) }
  const written: Record<string, string> = {}
  const norm = (p: string) => p.replace(/\\/g, '/').replace(/^\.\//, '')
  const findPath = (p: string): string | null => {
    const want = norm(p)
    if (want in files) return want
    const hit = Object.keys(files).find(k => norm(k) === want || norm(k).endsWith('/' + want))
    return hit ?? null
  }
  const fileIO = {
    read: (p: string) => { const k = findPath(p); return k == null ? null : files[k] },
    write: (p: string, text: string) => { const k = norm(p); files[k] = text; written[k] = text },
    exists: (p: string) => findPath(p) != null,
  }

  let interp!: Interp
  const getInterp = () => interp
  const sys = systemBuiltins(getInterp, write, fileIO)
  const builtins = new Map<string, Builtin>()
  const add = (table: Record<string, Builtin>) => { for (const [k, v] of Object.entries(table)) if (typeof v === 'function') builtins.set(k, v) }
  add(numericBuiltins)
  add(textBuiltins(getInterp, write, { fileWrite: sys.__fileWrite }))
  add(dataBuiltins(getInterp))
  add(sys)
  add(symBuiltins(getInterp))
  add(extraBuiltins(getInterp))
  add(stats2Builtins(getInterp))
  builtins.delete('__fileWrite')
  // functions that switch to their symbolic version when given a symbolic value
  const fallback = makeFallback(legacy.parser, getInterp)
  // colormap(name) is drawn by the older plot code; colormap(matrix) is turned into a name first
  builtins.set('__legacy_colormap', fallback('colormap')!)
  for (const [name, symName] of Object.entries(SYM_AWARE)) {
    const plain = builtins.get(name) ?? null
    const sym = builtins.get(symName)!
    builtins.set(name, (args, nargout, it) => {
      if (args.some(isSym)) return sym(args, nargout, it)
      const f = plain ?? fallback(name)
      if (!f) throw new Error(`'${name}' needs a symbolic value here.`)
      return f(args, nargout, it)
    })
  }
  for (const name of SYM_UNARY) {
    const plain = builtins.get(name)!
    const unary = builtins.get('__sym_unary')!
    builtins.set(name, (args, nargout, it) => (args.some(isSym) ? unary([{ kind: 'tensor', cls: 'char', rows: 1, cols: name.length, re: Array.from(name, c => c.charCodeAt(0)) }, ...args], 1, it) : plain(args, nargout, it)))
  }

  interp = new Interp({
    files,
    out: write,
    builtins,
    fallback,
    timeLimitMs: options.timeLimitMs,
  })
  onSingularWarning(msg => write(msg + '\n'))

  const frame = new Frame({ name: mainName, program: { body: [], functions: [], classdef: null }, fns: new Map() }, '')
  for (const entry of options.initialWorkspace ?? []) {
    try { frame.vars.set(entry.name, fromJS(entry.value)) } catch { /* skip values that cannot be restored */ }
  }

  const collect = (): RunResult => {
    flushLegacy()
    const { plotState, subplotState } = legacy
    let figureJson: string | null
    if (subplotState.active) {
      if (subplotState.current > 0) {
        subplotState.slots[subplotState.current - 1] = { ...makePlotState(), ...plotState, series: [...plotState.series] }
      }
      const panels = subplotState.slots.map((slot: any) => (slot && slot.series.length > 0 ? buildFigureFromPlotState(slot) : null))
      figureJson = JSON.stringify({ type: 'opencalc_subplots', rows: subplotState.rows, cols: subplotState.cols, panels })
    } else {
      figureJson = buildFigureFromPlotState(plotState)
    }
    const output = buf.replace(/\n+$/, '')
    return {
      output: output || (figureJson ? 'Plot rendered.' : 'No output.'),
      figureJson,
      workspace: workspaceSnapshot(frame, interp),
      plot3DRequest: legacy.getPlot3DRequest(),
      controls: legacy.getControls(),
      compatibilityWarnings: detectMatlabCompatibilityWarnings(source),
      files: written,
    }
  }

  for (const pre of options.preludes ?? []) {
    const saved = buf
    quiet = true
    try { interp.runScript(pre, frame, 'earlier cell') } catch { /* an earlier cell's error is reported when that cell runs */ }
    flushLegacy()
    quiet = false
    buf = saved
    Object.assign(legacy.plotState, makePlotState())
    Object.assign(legacy.subplotState, { active: false, rows: 1, cols: 1, current: 0, slots: [] })
  }
  setFormat('short')

  try {
    interp.runScript(source, frame, mainName)
  } catch (e) {
    onSingularWarning(null)
    const re = e instanceof RunError ? e : interp.toRunError(e)
    const place = re.place
    const fileText = place && place.file !== mainName ? (files[place.file] ?? '') : source
    const srcLine = place ? (fileText.split(/\r?\n/)[place.line - 1] ?? '').trim() : ''
    const where = place ? (place.file !== mainName ? `Line ${place.line} of ${place.file}` : `Line ${place.line}`) : ''
    const message = [where, srcLine ? `Source: ${srcLine}` : '', re.message].filter(Boolean).join('\n')
    let partial: RunResult | null = null
    try { partial = collect() } catch { partial = null }
    throw new OpenMatError(message, {
      output: partial?.output ?? buf, line: place?.line ?? null, file: place?.file ?? null, identifier: re.identifier, partial,
    })
  }
  onSingularWarning(null)

  const result = collect()
  for (const ext of options.extensions ?? []) {
    if (typeof ext?.onRun === 'function') {
      try {
        ext.onRun(result, {
          parser: legacy.parser, variables: new Set(frame.vars.keys()), logs: legacy.logs,
          plotState: legacy.plotState, subplotState: legacy.subplotState,
        })
      } catch { /* an extension must not break a run */ }
    }
  }
  return result
}

function workspaceSnapshot(frame: Frame, interp: Interp): WorkspaceEntry[] {
  return [...frame.vars.entries()]
    .filter(([name]) => !name.startsWith('__'))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, v]) => {
      const [r, c] = dims(v)
      let value: any
      try { value = workspaceValue(v) } catch { value = null }
      if (v.kind === 'fn') value = v.text
      return {
        name,
        className: className(v),
        size: [r, c] as [number, number],
        bytes: estimateBytes(v),
        preview: previewOf(v),
        value,
      }
    })
}

/** Plain value for the workspace list: vectors (row or column) are flat lists, matrices are lists of rows. */
export function workspaceValue(v: MValue): any {
  if (v.kind === 'tensor' && v.cls !== 'char' && (v.rows === 1 || v.cols === 1) && v.rows * v.cols > 1) {
    return v.re.map((x, k) => (v.im && v.im[k] !== 0 ? { re: x, im: v.im[k] } : v.cls === 'logical' ? x !== 0 : x))
  }
  return toJS(v, null)
}

function estimateBytes(v: MValue): number {
  if (v.kind === 'tensor') return numel(v) * (v.cls === 'char' ? 2 : v.cls === 'logical' || v.cls.endsWith('int8') ? 1 : 8) * (v.im ? 2 : 1)
  if (v.kind === 'cell') return v.data.reduce((s, x) => s + estimateBytes(x) + 112, 0)
  if (v.kind === 'struct') return v.data.reduce((s, d) => s + Object.values(d).reduce((t, x) => t + estimateBytes(x) + 112, 0), 0)
  if (v.kind === 'string') return v.data.reduce((s, x) => s + x.length * 2 + 136, 0)
  return 8
}

function previewOf(v: MValue): string {
  const text = brief(v)
  return text.length > 90 ? text.slice(0, 87) + '...' : text
}
