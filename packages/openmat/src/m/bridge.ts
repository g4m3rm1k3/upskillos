// Bridge between MATLAB values and the plain JavaScript values used by the
// older engine's library (plotting, solvers, statistics) and by math.js.
import { math } from '../math-instance.js'
import {
  MValue, Tensor, MError, num, bool, str, tensor, toStr, isChar, cellRow, colVec, codesToString,
} from './values.js'
import type { Builtin, Interp } from './interp.js'

const isMathComplex = (x: any) => x && typeof x === 'object' && typeof x.re === 'number' && typeof x.im === 'number'

/** MATLAB value -> plain JS (row vectors flat, columns and matrices as rows). */
export function toJS(v: MValue, interp: Interp | null = null): any {
  switch (v.kind) {
    case 'tensor': {
      if (v.cls === 'char') return v.rows <= 1 ? toStr(v) : Array.from({ length: v.rows }, (_, i) => codesToString(Array.from({ length: v.cols }, (_, j) => v.re[j * v.rows + i])))
      const el = (k: number) => {
        if (v.im && v.im[k] !== 0) return math.complex(v.re[k], v.im[k])
        return v.cls === 'logical' ? v.re[k] !== 0 : v.re[k]
      }
      const n = v.rows * v.cols
      if (n === 0) return []
      if (n === 1) return el(0)
      if (v.rows === 1) return Array.from({ length: v.cols }, (_, j) => el(j))
      return Array.from({ length: v.rows }, (_, i) => Array.from({ length: v.cols }, (_, j) => el(j * v.rows + i)))
    }
    case 'string': return v.data.length === 1 ? v.data[0] : [...v.data]
    case 'cell': return v.data.map(x => toJS(x, interp))
    case 'struct': {
      const one = (d: Record<string, MValue>) => Object.fromEntries(Object.entries(d).map(([k, x]) => [k, toJS(x, interp)]))
      return v.data.length === 1 ? one(v.data[0]) : v.data.map(one)
    }
    case 'fn': {
      if (!interp) return v.text
      const f = (...args: any[]) => {
        const r = interp.callHandle(v, args.map(a => fromJS(a, true)), 1)
        return r.length ? toJS(r[0], interp) : undefined
      }
      return f
    }
    case 'opaque': return v.v
    case 'map': return Object.fromEntries([...v.map.entries()].map(([k, x]) => [String(k), toJS(x, interp)]))
    case 'object': return Object.fromEntries(Object.entries(v.props).map(([k, x]) => [k, toJS(x, interp)]))
  }
}

/** Plain JS -> MATLAB value. `columnVectors` turns flat arrays into columns (solver state vectors). */
export function fromJS(x: any, columnVectors = false): MValue {
  if (x == null) return tensor(0, 0, [])
  if (typeof x === 'number') return num(x)
  if (typeof x === 'bigint') return num(Number(x))
  if (typeof x === 'boolean') return bool(x)
  if (typeof x === 'string') return str(x)
  if (isMathComplex(x)) return { kind: 'tensor', cls: 'double', rows: 1, cols: 1, re: [x.re], ...(x.im !== 0 ? { im: [x.im] } : {}) }
  if (x && typeof x === 'object' && typeof x.toArray === 'function' && typeof x.size === 'function') return fromJS(x.toArray(), columnVectors)
  if (typeof x === 'function') {
    return { kind: 'fn', text: '@(...) <function>', native: (args) => [fromJS(x(...args.map(a => toJS(a))))] }
  }
  if (Array.isArray(x)) {
    if (x.length === 0) return tensor(0, 0, [])
    if (x.every(r => Array.isArray(r))) {
      const rows = x.length, cols = (x[0] as any[]).length
      if (x.every(r => r.length === cols) && x.every(r => r.every((e: any) => typeof e === 'number' || typeof e === 'boolean' || isMathComplex(e)))) {
        const re = new Array(rows * cols), im = new Array(rows * cols).fill(0)
        let logical = true
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
          const e = x[i][j]
          if (typeof e !== 'boolean') logical = false
          if (isMathComplex(e)) { re[j * rows + i] = e.re; im[j * rows + i] = e.im } else re[j * rows + i] = Number(e)
        }
        return tensor(rows, cols, re, logical ? 'logical' : 'double', im)
      }
      if (x.every(r => r.every((e: any) => typeof e === 'string'))) {
        const flat = x.flat()
        return { kind: 'cell', rows, cols, data: flat.map((s: string) => str(s)) }
      }
      return cellRow(x.map(r => fromJS(r, columnVectors)))
    }
    if (x.every(e => typeof e === 'number' || typeof e === 'boolean' || isMathComplex(e))) {
      const re = x.map(e => (isMathComplex(e) ? e.re : Number(e)))
      const im = x.map(e => (isMathComplex(e) ? e.im : 0))
      const logical = x.every(e => typeof e === 'boolean')
      return columnVectors ? tensor(x.length, 1, re, 'double', im) : tensor(1, x.length, re, logical ? 'logical' : 'double', im)
    }
    return cellRow(x.map(e => fromJS(e, columnVectors)))
  }
  if (typeof x === 'object') {
    if ('__sym' in x) return { kind: 'opaque', v: x, cls: 'sym' }
    if ('__multi' in x) return fromJS((x as any).__multi[0], columnVectors)
    const keys = Object.keys(x)
    if (keys.length && keys.every(k => /^[A-Za-z]\w*$/.test(k)) && Object.getPrototypeOf(x) === Object.prototype) {
      return { kind: 'struct', rows: 1, cols: 1, keys, data: [Object.fromEntries(keys.map(k => [k, fromJS(x[k])]))] }
    }
    return { kind: 'opaque', v: x, cls: x.constructor?.name ?? 'object' }
  }
  return { kind: 'opaque', v: x, cls: typeof x }
}

/** Graphics and other commands whose return value should not print as `ans`. */
const QUIET = new Set([
  'plot', 'plot3', 'figure', 'subplot', 'hold', 'grid', 'axis', 'xlabel', 'ylabel', 'zlabel', 'title', 'legend', 'xlim', 'ylim', 'zlim',
  'colorbar', 'colormap', 'surf', 'surfc', 'mesh', 'contour', 'contourf', 'bar', 'hist', 'histogram', 'scatter', 'scatter3', 'stem', 'stairs',
  'area', 'fill', 'pie', 'polarplot', 'quiver', 'errorbar', 'loglog', 'semilogx', 'semilogy', 'text', 'xline', 'yline', 'sgtitle', 'shading',
  'view', 'lighting', 'camlight', 'close', 'clf', 'drawnow', 'set', 'saveas', 'print', 'imagesc', 'animate', 'plottext', 'line', 'patch',
  'box', 'pkg', 'help', 'disp', 'printf', 'plotResiduals', 'slider', 'openmat_slider', 'openmat_dropdown',
])

/** Results whose first output is a time vector MATLAB returns as a column. */
const ODE = new Set(['ode45', 'ode23', 'ode15s', 'ode23s', 'ode113'])

/** Functions whose single output MATLAB returns as a column (eigenvalues, roots, singular values). */
const COLUMN_RESULT = new Set(['eig', 'roots', 'svd', 'eigs', 'lsqminnorm', 'lsqr', 'regress'])

export function makeFallback(legacyParser: any, interp: () => Interp): (name: string) => Builtin | null {
  const cache = new Map<string, Builtin | null>()
  return (name: string) => {
    if (cache.has(name)) return cache.get(name)!
    let fn: any = null
    try { fn = legacyParser.get(name) } catch { fn = null }
    if (typeof fn !== 'function') {
      const m = (math as any)[name]
      fn = typeof m === 'function' && !name.startsWith('_') && /^[a-z]\w*$/i.test(name) ? m : null
    }
    if (!fn) { cache.set(name, null); return null }
    const b: Builtin = (args, nargout) => {
      const js = args.map(a => toJS(a, interp()))
      legacyParser.__nargout = Math.max(1, nargout)
      let r: any
      try { r = fn(...js) } catch (e: any) {
        throw new MError(friendlyLibraryError(name, e?.message ?? String(e)))
      } finally { legacyParser.__nargout = 1 }
      if (r === undefined || r === null) return []
      if (nargout === 0 && QUIET.has(name)) return []
      if (r && typeof r === 'object' && '__multi' in r) {
        const outs = (r.__multi as any[]).map(x => fromJS(x))
        if (ODE.has(name) && outs[0]?.kind === 'tensor') outs[0] = colVec((outs[0] as Tensor).re)
        if (nargout <= 1 && COLUMN_RESULT.has(name) && outs[0]?.kind === 'tensor' && outs[0].rows === 1 && outs[0].cols > 1) outs[0] = { ...outs[0], rows: outs[0].cols, cols: 1 }
        return nargout <= 1 ? [outs[0]] : outs
      }
      const out = fromJS(r)
      if (COLUMN_RESULT.has(name) && out.kind === 'tensor' && out.rows === 1 && out.cols > 1) return [{ ...out, rows: out.cols, cols: 1 }]
      return [out]
    }
    cache.set(name, b)
    return b
  }
}

function friendlyLibraryError(name: string, msg: string): string {
  if (/Unexpected type of argument/.test(msg)) return `${name}: one of the inputs has a type it does not accept. (${msg.replace(/\s*\(expected:.*$/, '')})`
  if (/Dimension mismatch/i.test(msg)) return `${name}: the input sizes do not match. ${msg}`
  return msg.startsWith(name) ? msg : `${name}: ${msg}`
}

export { isChar }
