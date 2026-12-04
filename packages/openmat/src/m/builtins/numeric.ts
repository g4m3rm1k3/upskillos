// Numeric builtins whose result shape matters: constructors, sizes, elementwise
// math, reductions along a dimension, sorting and searching.
import {
  MValue, Tensor, NumClass, MError, num, bool, tensor, rowVec, colVec, str, toNum, toStr, numel, dims, className, isChar, isInt, cast, castNum, isNumeric, maxOf, minOf,
} from '../values.js'
import * as ops from '../ops.js'
import { asTensor, range, transpose, identity } from '../ops.js'
import { indexParen } from '../indexing.js'
import type { Builtin } from '../interp.js'

export const T = (v: MValue, fn: string): Tensor => {
  if (v.kind === 'tensor') return v
  throw new MError(`${fn} needs a numeric array, got ${className(v)}.`)
}

const one = (v: MValue): MValue[] => [v]

/** Elementwise function on real numbers; keeps shape; result double. */
function mapReal(fn: string, f: (x: number) => number, keepInt = false): Builtin {
  return (args) => {
    if (args.length < 1) throw new MError(`${fn} needs an input.`)
    const t = T(args[0], fn)
    const cls: NumClass = keepInt && (isInt(t.cls) || t.cls === 'single') ? t.cls : 'double'
    return [tensor(t.rows, t.cols, t.re.map(x => castNum(f(x), cls)), cls)]
  }
}

// complex helpers for the few functions that commonly produce complex results
function complexMap(t: Tensor, f: (re: number, im: number) => [number, number]): Tensor {
  const re: number[] = [], im: number[] = []
  t.re.forEach((x, k) => { const [a, b] = f(x, t.im ? t.im[k] : 0); re.push(a); im.push(b) })
  return tensor(t.rows, t.cols, re, 'double', im)
}

const sqrtB: Builtin = (args) => {
  const t = T(args[0], 'sqrt')
  if (!t.im && t.re.every(x => x >= 0 || Number.isNaN(x))) return [tensor(t.rows, t.cols, t.re.map(Math.sqrt))]
  return [complexMap(t, (a, b) => {
    const r = Math.hypot(a, b)
    const re = Math.sqrt((r + a) / 2)
    const im = Math.sign(b || 1) * Math.sqrt((r - a) / 2)
    return [re, b === 0 && a >= 0 ? 0 : im]
  })]
}

const absB: Builtin = (args) => {
  const t = T(args[0], 'abs')
  if (t.im) return [tensor(t.rows, t.cols, t.re.map((x, k) => Math.hypot(x, t.im![k])))]
  const cls = isInt(t.cls) || t.cls === 'single' ? t.cls : 'double'
  return [tensor(t.rows, t.cols, t.re.map(Math.abs), cls)]
}

const expB: Builtin = (args) => {
  const t = T(args[0], 'exp')
  if (!t.im) return [tensor(t.rows, t.cols, t.re.map(Math.exp))]
  return [complexMap(t, (a, b) => [Math.exp(a) * Math.cos(b), Math.exp(a) * Math.sin(b)])]
}

const logB: Builtin = (args) => {
  const t = T(args[0], 'log')
  if (!t.im && t.re.every(x => x >= 0 || Number.isNaN(x))) return [tensor(t.rows, t.cols, t.re.map(Math.log))]
  return [complexMap(t, (a, b) => [Math.log(Math.hypot(a, b)), Math.atan2(b, a)])]
}

// ── shapes ──────────────────────────────────────────────────────────────────

/** Read size arguments: f(n), f(r, c), f([r c]), plus an optional class name. */
export function sizeArgs(args: MValue[], fn: string): { rows: number; cols: number; cls: NumClass } {
  let cls: NumClass = 'double'
  const nums: number[] = []
  for (let k = 0; k < args.length; k++) {
    const a = args[k]
    if (isChar(a) || a.kind === 'string') {
      const word = toStr(a)
      if (word === 'like') { const like = args[++k]; if (like?.kind === 'tensor') cls = like.cls; continue }
      if (['double', 'single', 'logical', 'int8', 'int16', 'int32', 'int64', 'uint8', 'uint16', 'uint32', 'uint64'].includes(word)) { cls = word as NumClass; continue }
      throw new MError(`${fn}: unknown option '${word}'.`)
    }
    const t = T(a, fn)
    nums.push(...t.re)
  }
  if (nums.length === 0) return { rows: 1, cols: 1, cls }
  if (nums.some(x => !Number.isFinite(x))) throw new MError(`${fn}: sizes must be finite whole numbers.`)
  if (nums.length === 1) return { rows: Math.max(0, Math.floor(nums[0])), cols: Math.max(0, Math.floor(nums[0])), cls }
  if (nums.slice(2).some(x => x !== 1)) throw new MError(`${fn}: only 2-D arrays are supported (a third size must be 1).`)
  return { rows: Math.max(0, Math.floor(nums[0])), cols: Math.max(0, Math.floor(nums[1])), cls }
}

const filled = (fn: string, value: () => number): Builtin => (args) => {
  const { rows, cols, cls } = sizeArgs(args, fn)
  const re = new Array(rows * cols)
  for (let k = 0; k < re.length; k++) re[k] = castNum(value(), cls)
  return [tensor(rows, cols, re, cls)]
}

function randn(): number {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

const sizeB: Builtin = (args, nargout) => {
  const [r, c] = dims(args[0])
  if (args.length > 1) {
    const d = toNum(args[1], 'size dimension')
    return [num(d === 1 ? r : d === 2 ? c : 1)]
  }
  if (nargout <= 1) return [rowVec([r, c])]
  const out = [num(r), num(c)]
  for (let k = 2; k < nargout; k++) out.push(num(1))
  return out
}

const lengthB: Builtin = (args) => {
  const v = args[0]
  if (v.kind === 'map') return [num(v.map.size)]
  const [r, c] = dims(v)
  return [num(r * c === 0 ? 0 : Math.max(r, c))]
}

/** Generic reshape for any grid value. */
const reshapeB: Builtin = (args) => {
  const v = args[0]
  const n = numel(v)
  let sizes: Array<number | null> = []
  for (const a of args.slice(1)) {
    if (a.kind === 'tensor' && a.rows * a.cols === 0) sizes.push(null)
    else sizes.push(...T(a, 'reshape').re)
  }
  if (sizes.length > 2) {
    if (sizes.slice(2).some(x => x !== 1)) throw new MError('reshape: only 2-D arrays are supported.')
    sizes = sizes.slice(0, 2)
  }
  if (sizes.length === 1) throw new MError('reshape needs two sizes, like reshape(A, rows, cols).')
  let [r, c] = sizes
  if (r == null && c != null) r = n / c
  if (c == null && r != null) c = n / r
  if (r == null || c == null || !Number.isInteger(r) || !Number.isInteger(c) || r * c !== n) {
    throw new MError(`reshape needs ${n} elements to stay the same: ${sizes.map(x => x ?? '[]').join('x')} does not hold ${n}.`)
  }
  return [{ ...(v as any), rows: r, cols: c }]
}

const repmatB: Builtin = (args) => {
  const v = args[0]
  let m: number, n: number
  if (args.length === 2) {
    const t = T(args[1], 'repmat')
    m = t.re[0]; n = t.re.length > 1 ? t.re[1] : t.re[0]
  } else { m = toNum(args[1]); n = toNum(args[2]) }
  const [r, c] = dims(v)
  const R = r * m, C = c * n
  const src = (i: number, j: number) => (j % c) * r + (i % r)
  if (v.kind === 'tensor') {
    const re = new Array(R * C), im = v.im ? new Array(R * C) : undefined
    for (let j = 0; j < C; j++) for (let i = 0; i < R; i++) { re[j * R + i] = v.re[src(i, j)]; if (im) im[j * R + i] = v.im![src(i, j)] }
    return [tensor(R, C, re, v.cls, im)]
  }
  if (v.kind === 'cell' || v.kind === 'string' || v.kind === 'struct') {
    const data = new Array(R * C)
    for (let j = 0; j < C; j++) for (let i = 0; i < R; i++) data[j * R + i] = (v.data as any[])[src(i, j)]
    return [{ ...v, rows: R, cols: C, data } as MValue]
  }
  throw new MError(`repmat cannot repeat ${className(v)}.`)
}

function flipGrid(v: MValue, dim: 1 | 2): MValue {
  const [r, c] = dims(v)
  const lin: number[] = []
  for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) {
    const ii = dim === 1 ? r - 1 - i : i, jj = dim === 2 ? c - 1 - j : j
    lin.push(jj * r + ii)
  }
  return indexParen(v, [colIndex(lin)]).kind ? reshapeLike(indexParen(v, [colIndex(lin)]), r, c) : v
}
const colIndex = (lin: number[]) => tensor(lin.length, 1, lin.map(k => k + 1))
const reshapeLike = (v: MValue, r: number, c: number): MValue => ({ ...(v as any), rows: r, cols: c })

// ── reductions ──────────────────────────────────────────────────────────────

/** First dimension whose size is not 1. */
const defaultDim = (t: { rows: number; cols: number }) => (t.rows !== 1 ? 1 : 2)

function readDim(a: MValue | undefined, t: Tensor, fn: string): 1 | 2 {
  if (!a || (a.kind === 'tensor' && a.rows * a.cols === 0)) return defaultDim(t) as 1 | 2
  if (isChar(a)) {
    const w = toStr(a)
    if (w === 'all') return 0 as any
    throw new MError(`${fn}: unknown option '${w}'.`)
  }
  const d = toNum(a)
  if (d !== 1 && d !== 2) {
    if (Number.isInteger(d) && d > 2) return 3 as any
    throw new MError(`${fn}: dimension must be 1 (down columns) or 2 (across rows).`)
  }
  return d as 1 | 2
}

/** Apply `f` to each column (dim 1) or each row (dim 2). */
function reduce(t: Tensor, dim: 1 | 2 | 0 | 3, f: (xs: number[]) => number, emptyValue: number, cls: NumClass = 'double'): Tensor {
  if ((dim as number) === 3) return tensor(t.rows, t.cols, t.re.map(x => f([x])), cls)
  if (dim === 0) return tensor(1, 1, [f(t.re.length ? t.re : [])].map(x => (t.re.length ? x : emptyValue)), cls)
  if (t.rows * t.cols === 0) {
    if (t.rows === 0 && t.cols === 0) return tensor(1, 1, [emptyValue], cls)
    return dim === 1 ? tensor(1, t.cols, new Array(t.cols).fill(emptyValue), cls) : tensor(t.rows, 1, new Array(t.rows).fill(emptyValue), cls)
  }
  if (dim === 1) {
    const out: number[] = []
    for (let j = 0; j < t.cols; j++) out.push(f(t.re.slice(j * t.rows, (j + 1) * t.rows)))
    return tensor(1, t.cols, out, cls)
  }
  const out: number[] = []
  for (let i = 0; i < t.rows; i++) {
    const row: number[] = []
    for (let j = 0; j < t.cols; j++) row.push(t.re[j * t.rows + i])
    out.push(f(row))
  }
  return tensor(t.rows, 1, out, cls)
}

const sumF = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const meanF = (xs: number[]) => xs.length ? sumF(xs) / xs.length : NaN
function medianF(xs: number[]) {
  if (!xs.length || xs.some(Number.isNaN)) return NaN
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
function varF(xs: number[], w = 0) {
  if (xs.length <= 1) return xs.length ? 0 : NaN
  const m = meanF(xs)
  return xs.reduce((s, x) => s + (x - m) ** 2, 0) / (w === 1 ? xs.length : xs.length - 1)
}
function modeF(xs: number[]) {
  const counts = new Map<number, number>()
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  let best = NaN, bc = 0
  for (const [x, c] of [...counts.entries()].sort((a, b) => a[0] - b[0])) if (c > bc) { best = x; bc = c }
  return best
}

const reducer = (fn: string, f: (xs: number[]) => number, empty: number, opts: { flagArg?: boolean } = {}): Builtin => (args) => {
  const t0 = T(args[0], fn)
  const t = t0.cls === 'logical' || t0.cls === 'char' ? { ...t0, cls: 'double' as NumClass } : t0
  const omitNan = args.some(a => isChar(a) && toStr(a).toLowerCase() === 'omitnan')
  const rest = args.slice(1).filter(a => !(isChar(a) && ['omitnan', 'includenan', 'double', 'native', 'default'].includes(toStr(a).toLowerCase())))
  const g = omitNan ? (xs: number[]) => f(xs.filter(x => !Number.isNaN(x))) : f
  const dim = readDim(rest[0], t, fn)
  const cls: NumClass = isInt(t.cls) ? t.cls : 'double'
  const r = reduce(t, dim, g, empty, cls)
  return [isInt(cls) ? { ...r, re: r.re.map(x => castNum(x, cls)) } : r]
}

const varLike = (fn: string, sqrt: boolean): Builtin => (args) => {
  const t = T(args[0], fn)
  const w = args[1] && !(args[1].kind === 'tensor' && args[1].rows * args[1].cols === 0) ? toNum(args[1]) : 0
  const dim = readDim(args[2], t, fn)
  const r = reduce({ ...t, cls: 'double' }, dim, xs => { const v = varF(xs, w); return sqrt ? Math.sqrt(v) : v }, NaN)
  return [r]
}

/** max / min in all their forms. */
const extreme = (fn: 'max' | 'min'): Builtin => (args, nargout) => {
  const better = fn === 'max' ? (a: number, b: number) => a > b : (a: number, b: number) => a < b
  // max(a, b): elementwise
  if (args.length >= 2 && !(args[1].kind === 'tensor' && args[1].rows * args[1].cols === 0)) {
    const a = T(args[0], fn), b = T(args[1], fn)
    const r = a.rows === b.rows ? a.rows : a.rows === 1 ? b.rows : b.rows === 1 ? a.rows : -1
    const c = a.cols === b.cols ? a.cols : a.cols === 1 ? b.cols : b.cols === 1 ? a.cols : -1
    if (r < 0 || c < 0) throw new MError(`${fn}(a, b): sizes ${a.rows}x${a.cols} and ${b.rows}x${b.cols} do not match.`)
    const out: number[] = []
    for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) {
      const x = a.re[(a.cols === 1 ? 0 : j) * a.rows + (a.rows === 1 ? 0 : i)]
      const y = b.re[(b.cols === 1 ? 0 : j) * b.rows + (b.rows === 1 ? 0 : i)]
      out.push(Number.isNaN(x) ? y : Number.isNaN(y) ? x : better(x, y) ? x : y)
    }
    return [tensor(r, c, out)]
  }
  const t = T(args[0], fn)
  if (t.rows * t.cols === 0) return [tensor(0, 0, []), tensor(0, 0, [])]
  const dim = readDim(args[2], t, fn)
  const vals: number[] = [], idx: number[] = []
  const pick = (xs: number[]) => {
    let bi = -1
    xs.forEach((x, k) => { if (!Number.isNaN(x) && (bi < 0 || better(x, xs[bi]))) bi = k })
    if (bi < 0) bi = 0
    vals.push(xs[bi]); idx.push(bi + 1)
    return xs[bi]
  }
  const cls: NumClass = isInt(t.cls) ? t.cls : t.cls === 'logical' || t.cls === 'char' ? 'double' : t.cls
  const r = reduce(t, dim as any, pick, NaN, cls)
  const out: MValue[] = [r]
  if (nargout > 1) out.push(tensor(r.rows, r.cols, idx))
  return out
}

const cumulative = (fn: string, f: (acc: number, x: number) => number, start: number): Builtin => (args) => {
  const t = T(args[0], fn)
  const dim = readDim(args[1], t, fn)
  const re = t.re.slice()
  if (dim === 1) {
    for (let j = 0; j < t.cols; j++) { let acc = start; for (let i = 0; i < t.rows; i++) { acc = f(acc, re[j * t.rows + i]); re[j * t.rows + i] = acc } }
  } else {
    for (let i = 0; i < t.rows; i++) { let acc = start; for (let j = 0; j < t.cols; j++) { acc = f(acc, re[j * t.rows + i]); re[j * t.rows + i] = acc } }
  }
  return [tensor(t.rows, t.cols, re)]
}

const sortB: Builtin = (args, nargout) => {
  const v = args[0]
  const desc = args.slice(1).some(a => isChar(a) && toStr(a).toLowerCase() === 'descend')
  if (v.kind === 'cell' || v.kind === 'string') {
    const texts = v.kind === 'cell' ? v.data.map(x => toStr(x)) : v.data
    const order = texts.map((s, k) => k).sort((a, b) => (texts[a] < texts[b] ? -1 : texts[a] > texts[b] ? 1 : a - b))
    if (desc) order.reverse()
    const data = order.map(k => (v.data as any[])[k])
    return [{ ...v, data } as MValue, tensor(v.rows, v.cols, order.map(k => k + 1))]
  }
  const t = T(v, 'sort')
  const dimArg = args.slice(1).find(a => a.kind === 'tensor' && a.cls !== 'char')
  const dim = readDim(dimArg, t, 'sort')
  const re = t.re.slice(), idx = new Array(re.length)
  const sortRun = (pos: number[]) => {
    const vals = pos.map(p => t.re[p])
    const order = vals.map((_, k) => k).sort((a, b) => {
      const x = vals[a], y = vals[b]
      if (Number.isNaN(x) && Number.isNaN(y)) return a - b
      if (Number.isNaN(x)) return desc ? -1 : 1
      if (Number.isNaN(y)) return desc ? 1 : -1
      return desc ? (y - x) || (a - b) : (x - y) || (a - b)
    })
    order.forEach((o, k) => { re[pos[k]] = vals[o]; idx[pos[k]] = o + 1 })
  }
  if (dim === 1) for (let j = 0; j < t.cols; j++) sortRun(Array.from({ length: t.rows }, (_, i) => j * t.rows + i))
  else for (let i = 0; i < t.rows; i++) sortRun(Array.from({ length: t.cols }, (_, j) => j * t.rows + i))
  const out: MValue[] = [tensor(t.rows, t.cols, re, t.cls)]
  if (nargout > 1) out.push(tensor(t.rows, t.cols, idx))
  return out
}

const findB: Builtin = (args, nargout) => {
  const t = T(args[0], 'find')
  let limit = args[1] ? toNum(args[1]) : Infinity
  const fromEnd = args[2] && toStr(args[2]).toLowerCase() === 'last'
  let lin: number[] = []
  t.re.forEach((x, k) => { if (x !== 0 || (t.im && t.im[k] !== 0)) lin.push(k) })
  if (fromEnd) lin = lin.slice(Math.max(0, lin.length - limit))
  else if (limit < lin.length) lin = lin.slice(0, limit)
  const asRow = t.rows === 1 && t.cols !== 1
  const shape = (xs: number[]) => (asRow ? rowVec(xs) : (xs.length ? colVec(xs) : tensor(t.rows === 1 && t.cols === 1 ? 0 : 0, t.rows === 1 ? 0 : (t.cols === 1 ? 0 : 1), [])))
  if (nargout <= 1) return [lin.length || !asRow ? shape(lin.map(k => k + 1)) : tensor(1, 0, [])]
  const rowsI = lin.map(k => (k % t.rows) + 1), colsI = lin.map(k => Math.floor(k / t.rows) + 1)
  const out: MValue[] = [shape(rowsI), shape(colsI)]
  if (nargout > 2) out.push(shape(lin.map(k => t.re[k])))
  return out
}

const anyAll = (fn: 'any' | 'all'): Builtin => (args) => {
  const t = T(args[0], fn)
  const dim = readDim(args[1], t, fn)
  const f = fn === 'any' ? (xs: number[]) => +xs.some(x => x !== 0 && !Number.isNaN(x)) : (xs: number[]) => +xs.every(x => x !== 0)
  const r = reduce(t, dim, f, fn === 'all' ? 1 : 0, 'logical')
  return [r]
}

const diffB: Builtin = (args) => {
  let t = T(args[0], 'diff')
  const n = args[1] ? toNum(args[1]) : 1
  const dimGiven = args[2] ? toNum(args[2]) : null
  for (let k = 0; k < n; k++) {
    const dim = dimGiven ?? defaultDim(t)
    if (dim === 1) {
      if (t.rows < 1) break
      const re: number[] = []
      for (let j = 0; j < t.cols; j++) for (let i = 0; i < t.rows - 1; i++) re.push(t.re[j * t.rows + i + 1] - t.re[j * t.rows + i])
      // column order: rebuild properly
      const R = t.rows - 1, out = new Array(R * t.cols)
      for (let j = 0; j < t.cols; j++) for (let i = 0; i < R; i++) out[j * R + i] = t.re[j * t.rows + i + 1] - t.re[j * t.rows + i]
      t = tensor(Math.max(0, R), t.cols, out)
    } else {
      const C = t.cols - 1, out = new Array(t.rows * Math.max(0, C))
      for (let j = 0; j < C; j++) for (let i = 0; i < t.rows; i++) out[j * t.rows + i] = t.re[(j + 1) * t.rows + i] - t.re[j * t.rows + i]
      t = tensor(t.rows, Math.max(0, C), out)
    }
  }
  return [t]
}

const roundB: Builtin = (args) => {
  const t = T(args[0], 'round')
  if (args.length < 2) {
    const r = (x: number) => Math.sign(x) * Math.round(Math.abs(x))
    return [tensor(t.rows, t.cols, t.re.map(r), isInt(t.cls) ? t.cls : 'double', t.im?.map(r))]
  }
  const n = toNum(args[1])
  const sig = args[2] && toStr(args[2]).toLowerCase() === 'significant'
  return [tensor(t.rows, t.cols, t.re.map(x => {
    if (x === 0 || !Number.isFinite(x)) return x
    if (sig) { const d = n - Math.ceil(Math.log10(Math.abs(x))); const p = Math.pow(10, d); return Math.sign(x) * Math.round(Math.abs(x) * p) / p }
    const p = Math.pow(10, n)
    return Math.sign(x) * Math.round(Math.abs(x) * p) / p
  }))]
}

function binaryNumeric(fn: string, f: (x: number, y: number) => number): Builtin {
  return (args) => {
    if (args.length < 2) throw new MError(`${fn} needs two inputs.`)
    const a = T(args[0], fn), b = T(args[1], fn)
    const r = a.rows === b.rows ? a.rows : a.rows === 1 ? b.rows : b.rows === 1 ? a.rows : -1
    const c = a.cols === b.cols ? a.cols : a.cols === 1 ? b.cols : b.cols === 1 ? a.cols : -1
    if (r < 0 || c < 0) throw new MError(`${fn}: sizes ${a.rows}x${a.cols} and ${b.rows}x${b.cols} do not match.`)
    const out: number[] = []
    for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) {
      out.push(f(a.re[(a.cols === 1 ? 0 : j) * a.rows + (a.rows === 1 ? 0 : i)], b.re[(b.cols === 1 ? 0 : j) * b.rows + (b.rows === 1 ? 0 : i)]))
    }
    const cls = isInt(a.cls) ? a.cls : isInt(b.cls) ? b.cls : 'double'
    return [tensor(r, c, out.map(x => castNum(x, cls)), cls)]
  }
}

const isPred = (f: (v: MValue) => boolean): Builtin => (args) => [bool(f(args[0]))]

const castTo = (cls: NumClass): Builtin => (args) => {
  const v = args[0]
  if (v.kind === 'tensor') return [cast(v.cls === 'char' && cls === 'double' ? { ...v, cls: 'double' } : v, cls)]
  if (v.kind === 'string' && cls === 'double') return [tensor(v.rows, v.cols, v.data.map(s => { const n = Number(s.trim()); return s.trim() === '' || Number.isNaN(n) ? NaN : n }))]
  if (v.kind === 'opaque' && v.cls === 'sym') return [num(Number((v.v as any).evaluate?.() ?? NaN))]
  throw new MError(`Cannot convert ${className(v)} to ${cls}.`)
}

const linspaceB: Builtin = (args) => {
  const a = toNum(args[0]), b = toNum(args[1])
  const n = args[2] ? Math.floor(toNum(args[2])) : 100
  if (n < 1) return [tensor(1, 0, [])]
  if (n === 1) return [rowVec([b])]
  const out = new Array(n)
  for (let k = 0; k < n; k++) out[k] = a + (b - a) * k / (n - 1)
  out[n - 1] = b
  return [rowVec(out)]
}

const colonB: Builtin = (args) => {
  const a = toNum(args[0])
  if (args.length === 2) return [range(a, 1, toNum(args[1]))]
  return [range(a, toNum(args[1]), toNum(args[2]))]
}

const meshgridB: Builtin = (args, nargout) => {
  const x = T(args[0], 'meshgrid'), y = args[1] ? T(args[1], 'meshgrid') : x
  const nx = x.re.length, ny = y.re.length
  const X = new Array(ny * nx), Y = new Array(ny * nx)
  for (let j = 0; j < nx; j++) for (let i = 0; i < ny; i++) { X[j * ny + i] = x.re[j]; Y[j * ny + i] = y.re[i] }
  return [tensor(ny, nx, X), tensor(ny, nx, Y)].slice(0, Math.max(1, nargout))
}

const randiB: Builtin = (args) => {
  const lim = T(args[0], 'randi')
  const [lo, hi] = lim.re.length > 1 ? [lim.re[0], lim.re[1]] : [1, lim.re[0]]
  const { rows, cols } = sizeArgs(args.slice(1), 'randi')
  const re = new Array(rows * cols)
  for (let k = 0; k < re.length; k++) re[k] = lo + Math.floor(Math.random() * (hi - lo + 1))
  return [tensor(rows, cols, re)]
}

const eyeB: Builtin = (args) => {
  const { rows, cols } = sizeArgs(args, 'eye')
  const re = new Array(rows * cols).fill(0)
  for (let i = 0; i < Math.min(rows, cols); i++) re[i * rows + i] = 1
  return [tensor(rows, cols, re)]
}

const numelB: Builtin = (args) => [num(numel(args[0]))]

const nnzB: Builtin = (args) => [num(T(args[0], 'nnz').re.filter(x => x !== 0).length)]

const fixB = mapReal('fix', Math.trunc, true)

function gamma(x: number): number {
  if (Number.isInteger(x) && x <= 0) return Infinity
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x))
  if (Number.isInteger(x) && x < 171) { let r = 1; for (let k = 2; k < x; k++) r *= k; return r }
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
  x -= 1
  let a = c[0]
  const t = x + g + 0.5
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i)
  return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a
}

const deg = Math.PI / 180
function sinDeg(d: number) { const n = ((d % 360) + 360) % 360; if (n % 90 === 0) return [0, 1, 0, -1][n / 90]; return Math.sin(d * deg) }
function cosDeg(d: number) { const n = ((d % 360) + 360) % 360; if (n % 90 === 0) return [1, 0, -1, 0][n / 90]; return Math.cos(d * deg) }

export const numericBuiltins: Record<string, Builtin> = {
  // function forms of the operators: mldivide(A, b) is A\b, plus(a, b) is a + b, ...
  plus: (a) => [ops.plus(a[0], a[1])], minus: (a) => [ops.minus(a[0], a[1])],
  times: (a) => [ops.times(a[0], a[1])], mtimes: (a) => [ops.mtimes(a[0], a[1])],
  rdivide: (a) => [ops.rdivide(a[0], a[1])], ldivide: (a) => [ops.ldivide(a[0], a[1])],
  mrdivide: (a) => [ops.mrdivide(a[0], a[1])], mldivide: (a) => [ops.mldivide(a[0], a[1])],
  linsolve: (a) => [ops.mldivide(a[0], a[1])],
  mpower: (a) => [ops.mpower(a[0], a[1])],
  uminus: (a) => [ops.uminus(a[0])], uplus: (a) => [ops.uplus(a[0])],
  eq: (a) => [ops.compare('==', a[0], a[1])], ne: (a) => [ops.compare('~=', a[0], a[1])],
  lt: (a) => [ops.compare('<', a[0], a[1])], gt: (a) => [ops.compare('>', a[0], a[1])],
  le: (a) => [ops.compare('<=', a[0], a[1])], ge: (a) => [ops.compare('>=', a[0], a[1])],
  and: (a) => [ops.logical('&', a[0], a[1])], or: (a) => [ops.logical('|', a[0], a[1])],
  not: (a) => [ops.not(a[0])],
  xor: (a) => { const x = T(a[0], 'xor'), y = T(a[1], 'xor'); const r = ops.logical('|', x, y) as Tensor; const both = ops.logical('&', x, y) as Tensor; return [tensor(r.rows, r.cols, r.re.map((v, k) => +(v && !both.re[k])), 'logical')] },
  horzcat: (a) => [ops.horzcat(a)], vertcat: (a) => [ops.vertcat(a)],
  cat: (a) => [ops.cat(a.slice(1), toNum(a[0]) === 1 ? 1 : 2)],

  // constants
  pi: () => [num(Math.PI)],
  e: () => [num(Math.E)],
  Inf: filled('Inf', () => Infinity), inf: filled('inf', () => Infinity),
  NaN: filled('NaN', () => NaN), nan: filled('nan', () => NaN),
  eps: (args) => [num(args.length ? Math.pow(2, Math.floor(Math.log2(Math.abs(toNum(args[0]))) - 52)) : Number.EPSILON)],
  realmax: () => [num(Number.MAX_VALUE)], realmin: () => [num(2.2250738585072014e-308)],
  intmax: (args) => [num(castNum(Infinity, (args[0] ? toStr(args[0]) : 'int32') as NumClass))],
  intmin: (args) => [num(castNum(-Infinity, (args[0] ? toStr(args[0]) : 'int32') as NumClass))],
  true: filled('true', () => 1) as Builtin,
  false: filled('false', () => 0) as Builtin,
  i: () => [{ kind: 'tensor', cls: 'double', rows: 1, cols: 1, re: [0], im: [1] }],
  j: () => [{ kind: 'tensor', cls: 'double', rows: 1, cols: 1, re: [0], im: [1] }],

  // constructors
  zeros: filled('zeros', () => 0),
  ones: filled('ones', () => 1),
  rand: filled('rand', Math.random),
  randn: filled('randn', randn),
  randi: randiB,
  eye: eyeB,
  linspace: linspaceB,
  colon: colonB,
  meshgrid: meshgridB,

  // shape
  size: sizeB,
  length: lengthB,
  numel: numelB,
  ndims: () => [num(2)],
  isempty: isPred(v => (v.kind === 'map' ? v.map.size === 0 : numel(v) === 0)),
  isscalar: isPred(v => numel(v) === 1),
  isvector: isPred(v => { const [r, c] = dims(v); return (r === 1 || c === 1) && r * c >= 1 }),
  isrow: isPred(v => dims(v)[0] === 1),
  iscolumn: isPred(v => dims(v)[1] === 1),
  ismatrix: isPred(() => true),
  issquare: isPred(v => dims(v)[0] === dims(v)[1]),
  reshape: reshapeB,
  repmat: repmatB,
  fliplr: (args) => [flipGrid(args[0], 2)],
  flipud: (args) => [flipGrid(args[0], 1)],
  flip: (args) => [flipGrid(args[0], args[1] ? (toNum(args[1]) as 1 | 2) : (dims(args[0])[0] === 1 ? 2 : 1))],
  transpose: (args) => [transpose(args[0], false)],
  ctranspose: (args) => [transpose(args[0], true)],
  nnz: nnzB,
  diag: (args) => {
    const t = T(args[0], 'diag')
    const k = args[1] ? toNum(args[1]) : 0
    if (t.rows === 1 || t.cols === 1) {
      const n = t.re.length + Math.abs(k)
      const re = new Array(n * n).fill(0), im = t.im ? new Array(n * n).fill(0) : undefined
      t.re.forEach((x, i) => {
        const r = k >= 0 ? i : i - k, c = k >= 0 ? i + k : i
        re[c * n + r] = x
        if (im) im[c * n + r] = t.im![i]
      })
      return [tensor(n, n, re, t.cls === 'logical' ? 'double' : t.cls, im)]
    }
    const vals: number[] = [], ims: number[] = []
    for (let i = 0; i < t.rows; i++) {
      const j = i + k
      if (j < 0 || j >= t.cols) continue
      vals.push(t.re[j * t.rows + i]); ims.push(t.im ? t.im[j * t.rows + i] : 0)
    }
    return [tensor(vals.length, 1, vals, t.cls, t.im ? ims : undefined)]
  },

  // elementwise math
  abs: absB, sqrt: sqrtB, exp: expB, log: logB,
  log10: mapReal('log10', Math.log10), log2: mapReal('log2', Math.log2), log1p: mapReal('log1p', Math.log1p), expm1: mapReal('expm1', Math.expm1),
  sin: mapReal('sin', Math.sin), cos: mapReal('cos', Math.cos), tan: mapReal('tan', Math.tan),
  asin: mapReal('asin', Math.asin), acos: mapReal('acos', Math.acos), atan: mapReal('atan', Math.atan),
  sinh: mapReal('sinh', Math.sinh), cosh: mapReal('cosh', Math.cosh), tanh: mapReal('tanh', Math.tanh),
  asinh: mapReal('asinh', Math.asinh), acosh: mapReal('acosh', Math.acosh), atanh: mapReal('atanh', Math.atanh),
  sec: mapReal('sec', x => 1 / Math.cos(x)), csc: mapReal('csc', x => 1 / Math.sin(x)), cot: mapReal('cot', x => 1 / Math.tan(x)),
  sind: mapReal('sind', sinDeg), cosd: mapReal('cosd', cosDeg), tand: mapReal('tand', d => sinDeg(d) / cosDeg(d)),
  asind: mapReal('asind', x => Math.asin(x) / deg), acosd: mapReal('acosd', x => Math.acos(x) / deg), atand: mapReal('atand', x => Math.atan(x) / deg),
  secd: mapReal('secd', d => 1 / cosDeg(d)), cscd: mapReal('cscd', d => 1 / sinDeg(d)), cotd: mapReal('cotd', d => cosDeg(d) / sinDeg(d)),
  atan2: binaryNumeric('atan2', Math.atan2),
  atan2d: binaryNumeric('atan2d', (y, x) => Math.atan2(y, x) / deg),
  hypot: binaryNumeric('hypot', Math.hypot),
  deg2rad: mapReal('deg2rad', x => x * deg), rad2deg: mapReal('rad2deg', x => x / deg),
  floor: mapReal('floor', Math.floor, true), ceil: mapReal('ceil', Math.ceil, true), fix: fixB, round: roundB,
  sign: mapReal('sign', Math.sign, true),
  mod: binaryNumeric('mod', (x, y) => (y === 0 ? x : x - Math.floor(x / y) * y)),
  rem: binaryNumeric('rem', (x, y) => (y === 0 ? NaN : x - Math.trunc(x / y) * y)),
  power: binaryNumeric('power', Math.pow),
  nthroot: binaryNumeric('nthroot', (x, n) => (x < 0 && n % 2 === 1 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n))),
  gamma: mapReal('gamma', gamma),
  factorial: mapReal('factorial', n => (n < 0 || !Number.isInteger(n) ? NaN : Math.round(gamma(n + 1)))),
  real: (args) => { const t = T(args[0], 'real'); return [tensor(t.rows, t.cols, t.re.slice())] },
  imag: (args) => { const t = T(args[0], 'imag'); return [tensor(t.rows, t.cols, t.im ? t.im.slice() : new Array(t.re.length).fill(0))] },
  conj: (args) => { const t = T(args[0], 'conj'); return [tensor(t.rows, t.cols, t.re.slice(), t.cls, t.im?.map(x => -x))] },
  angle: (args) => { const t = T(args[0], 'angle'); return [tensor(t.rows, t.cols, t.re.map((x, k) => Math.atan2(t.im ? t.im[k] : 0, x)))] },
  complex: (args) => { const a = T(args[0], 'complex'), b = args[1] ? T(args[1], 'complex') : tensor(1, 1, [0]); return [tensor(a.rows, a.cols, a.re.slice(), 'double', a.re.map((_, k) => b.re[b.re.length === 1 ? 0 : k]))] },
  isreal: isPred(v => v.kind === 'tensor' && !v.im),
  isnan: (args) => { const t = T(args[0], 'isnan'); return [tensor(t.rows, t.cols, t.re.map(x => +Number.isNaN(x)), 'logical')] },
  isinf: (args) => { const t = T(args[0], 'isinf'); return [tensor(t.rows, t.cols, t.re.map(x => +(x === Infinity || x === -Infinity)), 'logical')] },
  isfinite: (args) => { const t = T(args[0], 'isfinite'); return [tensor(t.rows, t.cols, t.re.map(x => +Number.isFinite(x)), 'logical')] },

  // reductions
  sum: reducer('sum', sumF, 0),
  prod: reducer('prod', xs => xs.reduce((a, b) => a * b, 1), 1),
  mean: reducer('mean', meanF, NaN),
  median: reducer('median', medianF, NaN),
  mode: reducer('mode', modeF, NaN),
  var: varLike('var', false),
  std: varLike('std', true),
  max: extreme('max'),
  min: extreme('min'),
  range: reducer('range', xs => maxOf(xs) - minOf(xs), NaN),
  cumsum: cumulative('cumsum', (a, x) => a + x, 0),
  cumprod: cumulative('cumprod', (a, x) => a * x, 1),
  cummax: cumulative('cummax', (a, x) => Math.max(a, x), -Infinity),
  cummin: cumulative('cummin', (a, x) => Math.min(a, x), Infinity),
  any: anyAll('any'),
  all: anyAll('all'),
  sort: sortB,
  find: findB,
  diff: diffB,

  // classes
  double: castTo('double'), single: castTo('single'), logical: castTo('logical'),
  int8: castTo('int8'), int16: castTo('int16'), int32: castTo('int32'), int64: castTo('int64'),
  uint8: castTo('uint8'), uint16: castTo('uint16'), uint32: castTo('uint32'), uint64: castTo('uint64'),
  isnumeric: isPred(v => isNumeric(v)),
  isfloat: isPred(v => v.kind === 'tensor' && (v.cls === 'double' || v.cls === 'single')),
  isinteger: isPred(v => v.kind === 'tensor' && isInt(v.cls)),
  islogical: isPred(v => v.kind === 'tensor' && v.cls === 'logical'),
  ischar: isPred(v => isChar(v)),
  iscell: isPred(v => v.kind === 'cell'),
  isstruct: isPred(v => v.kind === 'struct'),
  isstring: isPred(v => v.kind === 'string'),
  istext: isPred(v => isChar(v) || v.kind === 'string'),
  is_function_handle: isPred(v => v.kind === 'fn'),
  isobject: isPred(v => v.kind === 'object' || v.kind === 'map'),
  class: (args) => [str(className(args[0]))],
}

export { one, identity }
