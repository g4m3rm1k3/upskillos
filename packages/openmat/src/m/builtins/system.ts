// Errors, workspace commands, paths, timing, eval, and project files.
import {
  MValue, Tensor, MError, num, bool, tensor, str, toStr, toNum, className, isChar, cellRow, struct1, fromRows,
} from '../values.js'
import { setFormat } from '../display.js'
import { parse } from '../parser.js'
import { makeException, Frame } from '../interp.js'
import { formatText } from './text.js'
import type { Builtin, Interp } from '../interp.js'

/** error('msg'), error('fmt', args...), error('id:part', 'fmt', args...), error(struct) */
function errorParts(args: MValue[]): { id: string; msg: string } {
  if (args.length === 0) return { id: '', msg: '' }
  if (args[0].kind === 'struct') {
    const s = args[0].data[0]
    return { id: s.identifier ? toStr(s.identifier) : '', msg: s.message ? toStr(s.message) : '' }
  }
  const first = toStr(args[0], 'the error message')
  if (args.length > 1 && /^[A-Za-z][\w-]*(:[\w-]+)+$/.test(first)) {
    return { id: first, msg: formatText(toStr(args[1]), args.slice(2), 'error') }
  }
  return { id: '', msg: args.length > 1 ? formatText(first, args.slice(1), 'error') : formatText(first, [], 'error') }
}

// ── CSV / text files ────────────────────────────────────────────────────────

function parseNumericTable(text: string, skipRows = 0, skipCols = 0): number[][] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim() !== '')
  const sep = (l: string) => (l.includes(',') ? l.split(',') : l.includes('\t') ? l.split('\t') : l.includes(';') ? l.split(';') : l.trim().split(/\s+/))
  const rows = lines.map(sep)
  // a header row (any cell that is not a number) is skipped, like readmatrix
  const isNumRow = (r: string[]) => r.every(c => c.trim() === '' || !Number.isNaN(Number(c.trim())))
  let start = skipRows
  while (start < rows.length && !isNumRow(rows[start])) start++
  const body = rows.slice(start).map(r => r.slice(skipCols).map(c => (c.trim() === '' ? NaN : Number(c.trim()))))
  const width = Math.max(0, ...body.map(r => r.length))
  return body.map(r => [...r, ...new Array(width - r.length).fill(NaN)])
}

function csvText(t: Tensor, delim = ','): string {
  const lines: string[] = []
  for (let i = 0; i < t.rows; i++) {
    const parts: string[] = []
    for (let j = 0; j < t.cols; j++) {
      const x = t.re[j * t.rows + i]
      parts.push(Number.isInteger(x) ? String(x) : String(Number(x.toPrecision(15))))
    }
    lines.push(parts.join(delim))
  }
  return lines.join('\n') + '\n'
}

// .mat files are stored as JSON of the saved values
function serialize(v: MValue): unknown {
  switch (v.kind) {
    case 'fn': return { kind: 'fn', text: v.text }
    case 'map': return { kind: 'map', keyType: v.keyType, entries: [...v.map.entries()].map(([k, x]) => [k, serialize(x)]) }
    case 'cell': return { ...v, data: v.data.map(serialize) }
    case 'struct': return { ...v, data: v.data.map(d => Object.fromEntries(Object.entries(d).map(([k, x]) => [k, serialize(x)]))) }
    case 'object': return { ...v, props: Object.fromEntries(Object.entries(v.props).map(([k, x]) => [k, serialize(x)])) }
    case 'opaque': return { kind: 'tensor', cls: 'double', rows: 0, cols: 0, re: [] }
    default: return v
  }
}
function deserialize(x: any): MValue {
  switch (x.kind) {
    case 'cell': return { ...x, data: x.data.map(deserialize) }
    case 'struct': return { ...x, data: x.data.map((d: any) => Object.fromEntries(Object.entries(d).map(([k, y]) => [k, deserialize(y)]))) }
    case 'object': return { ...x, props: Object.fromEntries(Object.entries(x.props).map(([k, y]) => [k, deserialize(y)])) }
    case 'map': return { kind: 'map', keyType: x.keyType, map: new Map(x.entries.map(([k, y]: [any, any]) => [k, deserialize(y)])) }
    case 'fn': return { kind: 'fn', text: x.text, native: () => { throw new MError('A function handle loaded from a .mat file cannot be called.') } }
    default: return x
  }
}

export function systemBuiltins(interp: () => Interp, write: (s: string) => void, files: {
  read: (path: string) => string | null
  write: (path: string, text: string) => void
  exists: (path: string) => boolean
}): Record<string, Builtin> & { __fileWrite: (fid: number, text: string) => boolean } {
  const frame = (): Frame => {
    const f = interp().frame
    if (!f) throw new MError('No workspace is active.')
    return f
  }
  const timers: number[] = []
  let lastTic = 0
  const openFiles = new Map<number, { path: string; mode: string; text: string; pos: number }>()
  let nextFid = 3

  const needFile = (path: string, fn: string): string => {
    const text = files.read(path)
    if (text == null) throw new MError(`${fn}: cannot find the file '${path}'. Add it to the project (it must be next to the script, or give the folder, like 'data/${path.split('/').pop()}').`)
    return text
  }

  const table: Record<string, Builtin> = {
    // errors
    error: (args) => {
      const { id, msg } = errorParts(args)
      if (args.length === 0 || (args.length === 1 && args[0].kind === 'tensor' && args[0].rows * args[0].cols === 0)) return []
      throw new MError(msg, id)
    },
    warning: (args) => {
      if (args.length === 0) return []
      const first = isChar(args[0]) ? toStr(args[0]) : ''
      if (['on', 'off', 'query', 'error'].includes(first.toLowerCase())) return []
      const { msg } = errorParts(args)
      interp().lastWarning = msg
      write(`Warning: ${msg}\n`)
      return []
    },
    assert: (args) => {
      const c = args[0]
      const ok = c.kind === 'tensor' && c.re.length > 0 && c.re.every(x => x !== 0)
      if (ok) return []
      if (args.length > 1) { const { id, msg } = errorParts(args.slice(1)); throw new MError(msg, id) }
      throw new MError('Assertion failed.', 'MATLAB:assertion:failed')
    },
    MException: (args) => {
      const id = toStr(args[0])
      const msg = args.length > 1 ? formatText(toStr(args[1]), args.slice(2)) : ''
      return [makeException(msg, id, null)]
    },
    throw: (args) => { const { id, msg } = errorParts(args); throw new MError(msg, id) },
    rethrow: (args) => { const { id, msg } = errorParts(args); throw new MError(msg, id) },
    throwAsCaller: (args) => { const { id, msg } = errorParts(args); throw new MError(msg, id) },
    getReport: (args) => { const { msg } = errorParts(args); return [str(msg)] },
    lasterr: () => [str('')],
    lastwarn: () => [str(interp().lastWarning)],

    // workspace
    clear: (args) => {
      const f = frame()
      const names = args.map(a => toStr(a))
      if (names.length === 0 || names.includes('all') || names.includes('variables') || names.includes('-all')) { f.vars.clear(); return [] }
      if (names.includes('functions') || names.includes('classes') || names.includes('global')) return []
      for (const n of names) {
        if (n.includes('*')) { const re = new RegExp('^' + n.replace(/\*/g, '.*') + '$'); for (const k of [...f.vars.keys()]) if (re.test(k)) f.vars.delete(k) }
        else f.vars.delete(n)
      }
      return []
    },
    clearvars: (args) => table.clear(args, 0, interp()),
    clc: () => [],
    home: () => [],
    more: () => [],
    beep: () => [],
    diary: () => [],
    echo: () => [],
    exist: (args) => {
      const name = toStr(args[0])
      const kind = args[1] ? toStr(args[1]) : ''
      const f = interp().frame
      if ((!kind || kind === 'var') && f && interp().getVar(f, name) !== undefined) return [num(1)]
      if (kind === 'var') return [num(0)]
      if ((!kind || kind === 'file') && (files.exists(name) || files.exists(name + '.m'))) return [num(2)]
      if (kind === 'dir') return [num(0)]
      if ((!kind || kind === 'builtin') && interp().hasFunction(name, f)) return [num(5)]
      return [num(0)]
    },
    isvarname: (args) => [bool(/^[A-Za-z]\w{0,62}$/.test(toStr(args[0])))],
    who: () => {
      const f = frame()
      const names = [...f.vars.keys()].sort()
      write(names.length ? `Your variables are:\n\n${names.join('  ')}\n\n` : '')
      return []
    },
    whos: () => {
      const f = frame()
      const rows = [...f.vars.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => {
        const size = v.kind === 'tensor' || v.kind === 'cell' || v.kind === 'struct' || v.kind === 'string' ? `${v.rows}x${v.cols}` : '1x1'
        return `  ${k.padEnd(12)} ${size.padEnd(10)} ${className(v)}`
      })
      write(`  Name         Size       Class\n\n${rows.join('\n')}\n`)
      return []
    },
    inputname: () => [str('')],
    nargchk: () => [tensor(0, 0, [])],
    narginchk: (args) => {
      const f = frame()
      const n = toNum(f.vars.get('nargin') ?? num(0))
      const lo = toNum(args[0]), hi = toNum(args[1])
      if (n < lo) throw new MError('Not enough input arguments.', 'MATLAB:narginchk:notEnoughInputs')
      if (n > hi) throw new MError('Too many input arguments.', 'MATLAB:narginchk:tooManyInputs')
      return []
    },
    nargoutchk: () => [],
    validateattributes: () => [],
    eval: (args, nargout) => {
      const code = toStr(args[0], 'the code for eval')
      const f = frame()
      try {
        // an expression: return its value; otherwise run statements in the caller's workspace
        if (nargout > 0) {
          const prog = parse(`__eval_result__ = ${code};`)
          interp().execBlock(prog.body, f)
          const v = f.vars.get('__eval_result__')!
          f.vars.delete('__eval_result__')
          return [v]
        }
        interp().execBlock(parse(code).body, f)
      } catch (e) {
        if (args[1]) { interp().execBlock(parse(toStr(args[1])).body, f); return [] }
        throw e
      }
      return []
    },
    evalin: (args, nargout) => table.eval(args.slice(1), nargout, interp()),
    assignin: (args) => { interp().setVar(frame(), toStr(args[1]), args[2]); return [] },
    feval: (args, nargout) => {
      const f = args[0]
      if (f.kind === 'fn') return interp().callHandle(f, args.slice(1), nargout)
      return interp().callFunction(toStr(f), args.slice(1), nargout, interp().frame)
    },
    func2str: (args) => { const f = args[0]; if (f.kind !== 'fn') throw new MError('func2str needs a function handle.'); return [str(f.text.startsWith('@') && f.name ? f.name : f.text)] },
    str2func: (args) => {
      const text = toStr(args[0])
      if (text.startsWith('@')) {
        const prog = parse(`__h__ = ${text};`)
        const f = new Frame(frame().unit, '')
        interp().execBlock(prog.body, f)
        return [f.vars.get('__h__')!]
      }
      return [{ kind: 'fn', name: text, text: '@' + text, native: (a, n) => interp().callFunction(text, a, n, interp().frame) }]
    },
    str2num: (args, nargout) => {
      const text = toStr(args[0])
      try {
        const f = new Frame(frame().unit, '')
        interp().execBlock(parse(`__v__ = [${text}];`).body, f)
        return [f.vars.get('__v__')!, bool(true)].slice(0, Math.max(1, nargout))
      } catch { return [tensor(0, 0, []), bool(false)].slice(0, Math.max(1, nargout)) }
    },
    format: (args) => {
      const words = args.map(a => toStr(a).toLowerCase()).filter(w => w !== 'compact' && w !== 'loose')
      setFormat(words.length ? words.join('') : 'short')
      return []
    },

    // paths
    addpath: (args) => {
      for (const a of args) {
        const p = toStr(a)
        if (p.startsWith('-')) continue
        for (const part of p.split(/[;:](?![\\/])/)) interp().paths.add(part.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/$/, ''))
      }
      return []
    },
    rmpath: (args) => { for (const a of args) interp().paths.delete(toStr(a)); return [] },
    genpath: (args) => [args[0]],
    path: () => [str([...interp().paths].join(';'))],
    pwd: () => [str('/project')],
    cd: () => [],
    fullfile: (args) => [str(args.map(a => toStr(a)).filter(Boolean).join('/').replace(/\/+/g, '/'))],
    fileparts: (args, nargout) => {
      const p = toStr(args[0]).replace(/\\/g, '/')
      const slash = p.lastIndexOf('/')
      const dir = slash >= 0 ? p.slice(0, slash) : ''
      const file = p.slice(slash + 1)
      const dot = file.lastIndexOf('.')
      return [str(dir), str(dot > 0 ? file.slice(0, dot) : file), str(dot > 0 ? file.slice(dot) : '')].slice(0, Math.max(1, nargout))
    },
    filesep: () => [str('/')],
    pathsep: () => [str(';')],
    isfile: (args) => [bool(files.exists(toStr(args[0])))],
    isfolder: () => [bool(false)],
    exist_file: (args) => [bool(files.exists(toStr(args[0])))],

    // time
    tic: (args, nargout) => { lastTic = performance.now(); timers.push(lastTic); return nargout > 0 ? [num(lastTic)] : [] },
    toc: (args, nargout) => {
      const start = args[0] ? toNum(args[0]) : lastTic
      const s = (performance.now() - start) / 1000
      if (nargout > 0) return [num(s)]
      write(`Elapsed time is ${s.toFixed(6)} seconds.\n`)
      return []
    },
    pause: () => [],
    drawnow_noop: () => [],
    clock: () => { const d = new Date(); return [tensor(1, 6, [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds() + d.getMilliseconds() / 1000])] },
    now: () => [num(Date.now() / 86400000 + 719529)],
    cputime: () => [num(performance.now() / 1000)],
    rng: () => [],
    input: (args) => {
      const prompt = args[0] ? toStr(args[0]) : ''
      throw new MError(`input(${prompt ? `'${prompt}'` : ''}) waits for someone to type, which a script run here cannot do. Set the value in the code instead, like x = 5;`)
    },
    keyboard: () => [],

    // files
    readmatrix: (args) => {
      const path = toStr(args[0], 'the file name')
      const text = needFile(path, 'readmatrix')
      return [fromRows(parseNumericTable(text))]
    },
    csvread: (args) => {
      const path = toStr(args[0], 'the file name')
      const r = args[1] ? toNum(args[1]) : 0, c = args[2] ? toNum(args[2]) : 0
      return [fromRows(parseNumericTable(needFile(path, 'csvread'), r, c))]
    },
    dlmread: (args) => {
      const path = toStr(args[0], 'the file name')
      const skip = args.length > 2 ? toNum(args[2]) : 0
      return [fromRows(parseNumericTable(needFile(path, 'dlmread'), skip))]
    },
    fileread: (args) => [str(needFile(toStr(args[0]), 'fileread'))],
    writematrix: (args) => {
      const t = args[0]
      const path = args[1] ? toStr(args[1]) : 'matrix.txt'
      if (t.kind !== 'tensor') throw new MError('writematrix needs a numeric matrix.')
      files.write(path, csvText(t))
      return []
    },
    csvwrite: (args) => { files.write(toStr(args[0]), csvText(args[1] as Tensor)); return [] },
    dlmwrite: (args) => { files.write(toStr(args[0]), csvText(args[1] as Tensor, args[2] ? toStr(args[2]) : ',')); return [] },
    writecell: (args) => {
      const c = args[0]
      if (c.kind !== 'cell') throw new MError('writecell needs a cell array.')
      const lines: string[] = []
      for (let i = 0; i < c.rows; i++) {
        const parts: string[] = []
        for (let j = 0; j < c.cols; j++) { const v = c.data[j * c.rows + i]; parts.push(isChar(v) ? toStr(v) : String((v as Tensor).re?.[0] ?? '')) }
        lines.push(parts.join(','))
      }
      files.write(args[1] ? toStr(args[1]) : 'cell.txt', lines.join('\n') + '\n')
      return []
    },
    save: (args) => {
      const path0 = args[0] ? toStr(args[0]) : 'matlab.mat'
      const path = /\.\w+$/.test(path0) ? path0 : path0 + '.mat'
      const f = frame()
      const names = args.slice(1).map(a => toStr(a)).filter(n => !n.startsWith('-'))
      const chosen = names.length ? names : [...f.vars.keys()]
      const data: Record<string, unknown> = {}
      for (const n of chosen) {
        const v = interp().getVar(f, n)
        if (v === undefined) throw new MError(`save: there is no variable '${n}'.`)
        data[n] = serialize(v)
      }
      files.write(path, JSON.stringify({ openmat_mat: 1, vars: data }))
      return []
    },
    load: (args, nargout) => {
      const path0 = toStr(args[0], 'the file name')
      const path = files.exists(path0) ? path0 : files.exists(path0 + '.mat') ? path0 + '.mat' : path0
      const text = needFile(path, 'load')
      let vars: Record<string, MValue>
      if (/^\s*\{/.test(text)) {
        const parsed = JSON.parse(text)
        vars = Object.fromEntries(Object.entries(parsed.vars ?? {}).map(([k, v]) => [k, deserialize(v)]))
      } else {
        // a numeric text file loads as one matrix named after the file
        const name = path.split('/').pop()!.replace(/\.\w+$/, '').replace(/\W/g, '_')
        vars = { [name]: fromRows(parseNumericTable(text)) }
      }
      const only = args.slice(1).map(a => toStr(a))
      const picked = only.length ? Object.fromEntries(Object.entries(vars).filter(([k]) => only.includes(k))) : vars
      if (nargout > 0) return [struct1(picked)]
      const f = frame()
      for (const [k, v] of Object.entries(picked)) interp().setVar(f, k, v)
      return []
    },
    fopen: (args) => {
      const path = toStr(args[0])
      const mode = args[1] ? toStr(args[1]) : 'r'
      if (mode.startsWith('r')) {
        const text = files.read(path)
        if (text == null) return [num(-1)]
        openFiles.set(nextFid, { path, mode, text, pos: 0 })
      } else {
        openFiles.set(nextFid, { path, mode, text: mode.startsWith('a') ? (files.read(path) ?? '') : '', pos: 0 })
      }
      return [num(nextFid++)]
    },
    fclose: (args) => {
      const ids = args[0] && isChar(args[0]) && toStr(args[0]) === 'all' ? [...openFiles.keys()] : [toNum(args[0])]
      for (const id of ids) {
        const f = openFiles.get(id)
        if (f && !f.mode.startsWith('r')) files.write(f.path, f.text)
        openFiles.delete(id)
      }
      return [num(0)]
    },
    fgetl: (args) => {
      const f = openFiles.get(toNum(args[0]))
      if (!f) throw new MError('fgetl: that file is not open.')
      if (f.pos >= f.text.length) return [num(-1)]
      const end = f.text.indexOf('\n', f.pos)
      const line = f.text.slice(f.pos, end < 0 ? undefined : end).replace(/\r$/, '')
      f.pos = end < 0 ? f.text.length : end + 1
      return [str(line)]
    },
    fgets: (args) => {
      const f = openFiles.get(toNum(args[0]))
      if (!f) throw new MError('fgets: that file is not open.')
      if (f.pos >= f.text.length) return [num(-1)]
      const end = f.text.indexOf('\n', f.pos)
      const line = f.text.slice(f.pos, end < 0 ? undefined : end + 1)
      f.pos = end < 0 ? f.text.length : end + 1
      return [str(line)]
    },
    feof: (args) => { const f = openFiles.get(toNum(args[0])); return [bool(!f || f.pos >= f.text.length)] },
    frewind: (args) => { const f = openFiles.get(toNum(args[0])); if (f) f.pos = 0; return [] },
  }
  return Object.assign(table, {
    __fileWrite: (fid: number, text: string) => {
      const f = openFiles.get(fid)
      if (!f) return false
      f.text += text
      return true
    },
  })
}

export { cellRow }
