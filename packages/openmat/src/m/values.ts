// MATLAB values. Every numeric, logical and char array is a 2-D grid stored
// column by column (MATLAB's own order), so a column vector stays a column.

export type NumClass = 'double' | 'logical' | 'char' | 'single' | 'int8' | 'int16' | 'int32' | 'int64' | 'uint8' | 'uint16' | 'uint32' | 'uint64'

export interface Tensor {
  kind: 'tensor'
  cls: NumClass
  rows: number
  cols: number
  re: number[]
  /** Imaginary parts, present only for complex arrays. */
  im?: number[]
}

/** "double-quoted" string arrays. */
export interface StringArr { kind: 'string'; rows: number; cols: number; data: string[] }

export interface Cell { kind: 'cell'; rows: number; cols: number; data: MValue[] }

/** A struct array; a plain struct is 1x1. `keys` keeps field order. */
export interface Struct { kind: 'struct'; rows: number; cols: number; keys: string[]; data: Array<Record<string, MValue>> }

export interface FnHandle {
  kind: 'fn'
  /** For @name handles. */
  name?: string
  /** For anonymous functions. */
  params?: string[]
  body?: any
  captured?: Map<string, MValue>
  /** Source text shown when the handle is displayed. */
  text: string
  /** Native implementation (handles made by the engine itself). */
  native?: (args: MValue[], nargout: number) => MValue[]
}

/** containers.Map */
export interface MapObj { kind: 'map'; keyType: 'char' | 'double'; map: Map<string | number, MValue> }

/** A classdef object instance (value semantics). */
export interface ObjInst { kind: 'object'; className: string; props: Record<string, MValue> }

/** A value the engine passes through without understanding (symbolic expressions, tables, fit results). */
export interface Opaque { kind: 'opaque'; v: unknown; cls: string }

export type MValue = Tensor | StringArr | Cell | Struct | FnHandle | MapObj | ObjInst | Opaque

// ── constructors ────────────────────────────────────────────────────────────

export const num = (x: number): Tensor => ({ kind: 'tensor', cls: 'double', rows: 1, cols: 1, re: [x] })
export const bool = (x: boolean): Tensor => ({ kind: 'tensor', cls: 'logical', rows: 1, cols: 1, re: [x ? 1 : 0] })
export const complex = (re: number, im: number): Tensor => ({ kind: 'tensor', cls: 'double', rows: 1, cols: 1, re: [re], im: [im] })
export const empty = (cls: NumClass = 'double'): Tensor => ({ kind: 'tensor', cls, rows: 0, cols: 0, re: [] })
export const tensor = (rows: number, cols: number, re: number[], cls: NumClass = 'double', im?: number[]): Tensor =>
  ({ kind: 'tensor', cls, rows, cols, re, ...(im && im.some(v => v !== 0) ? { im } : {}) })
export const rowVec = (xs: number[], cls: NumClass = 'double'): Tensor => tensor(xs.length ? 1 : 0, xs.length, xs, cls)
export const colVec = (xs: number[], cls: NumClass = 'double'): Tensor => tensor(xs.length, xs.length ? 1 : 0, xs, cls)
export const str = (s: string): Tensor => tensor(s.length ? 1 : 0, s.length, Array.from(s, c => c.charCodeAt(0)), 'char')
export const stringScalar = (s: string): StringArr => ({ kind: 'string', rows: 1, cols: 1, data: [s] })
export const cellRow = (items: MValue[]): Cell => ({ kind: 'cell', rows: items.length ? 1 : 0, cols: items.length, data: items })
export const struct1 = (fields: Record<string, MValue>): Struct => ({ kind: 'struct', rows: 1, cols: 1, keys: Object.keys(fields), data: [fields] })

/** From a list of rows (row-major input), build a column-major tensor. */
export function fromRows(rows: number[][], cls: NumClass = 'double'): Tensor {
  const r = rows.length, c = r ? rows[0].length : 0
  const re = new Array(r * c)
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) re[j * r + i] = rows[i][j]
  return tensor(r, c, re, cls)
}

/** Max / min / text of long arrays without spreading them into arguments (which overflows the call stack). */
export function maxOf(xs: number[]): number { let m = -Infinity; for (const x of xs) if (x > m) m = x; return m }
export function minOf(xs: number[]): number { let m = Infinity; for (const x of xs) if (x < m) m = x; return m }
export function codesToString(codes: number[]): string {
  let out = ''
  for (let k = 0; k < codes.length; k += 8192) out += String.fromCharCode(...codes.slice(k, k + 8192))
  return out
}

// ── questions ───────────────────────────────────────────────────────────────

export const numel = (v: MValue): number => { const [r, c] = dims(v); return r * c }
export const dims = (v: MValue): [number, number] =>
  v.kind === 'tensor' || v.kind === 'string' || v.kind === 'cell' || v.kind === 'struct' ? [v.rows, v.cols]
    : v.kind === 'opaque' && v.cls === 'sym' && Array.isArray((v.v as any)?.items) ? [1, (v.v as any).items.length] : [1, 1]
export const isEmpty = (v: MValue) => numel(v) === 0
export const isChar = (v: MValue): boolean => v.kind === 'tensor' && v.cls === 'char'
export const isText = (v: MValue) => isChar(v) || (v.kind === 'string' && v.rows * v.cols === 1)
export const isNumeric = (v: MValue): v is Tensor => v.kind === 'tensor' && v.cls !== 'char' && v.cls !== 'logical'
export const isInt = (cls: NumClass) => cls.startsWith('int') || cls.startsWith('uint')
export const isComplex = (v: MValue) => v.kind === 'tensor' && !!v.im

export function className(v: MValue): string {
  switch (v.kind) {
    case 'tensor': return v.cls
    case 'string': return 'string'
    case 'cell': return 'cell'
    case 'struct': return 'struct'
    case 'fn': return 'function_handle'
    case 'map': return 'containers.Map'
    case 'object': return v.className
    case 'opaque': return v.cls
  }
}

// ── conversions to JS ───────────────────────────────────────────────────────

export class MError extends Error {
  identifier: string
  constructor(message: string, identifier = '') {
    super(message)
    this.identifier = identifier
  }
}

/** Text of a char row, a string scalar, or (for convenience) a number. */
export function toStr(v: MValue, what = 'argument'): string {
  if (v.kind === 'tensor' && v.cls === 'char') {
    if (v.rows <= 1) return codesToString(v.re)
    // char matrix: rows joined (rarely meaningful)
    const out: string[] = []
    for (let i = 0; i < v.rows; i++) {
      let s = ''
      for (let j = 0; j < v.cols; j++) s += String.fromCharCode(v.re[j * v.rows + i])
      out.push(s)
    }
    return out.join('\n')
  }
  if (v.kind === 'string' && v.data.length === 1) return v.data[0]
  if (v.kind === 'cell' && v.data.length === 1) return toStr(v.data[0], what)
  throw new MError(`Expected text for ${what}, got ${className(v)}.`)
}

export function toNum(v: MValue, what = 'argument'): number {
  if (v.kind === 'tensor') {
    if (v.re.length < 1) throw new MError(`Expected a number for ${what}, got an empty array.`)
    return v.re[0]
  }
  if (v.kind === 'string' && v.data.length === 1) {
    const n = Number(v.data[0])
    if (!Number.isNaN(n)) return n
  }
  throw new MError(`Expected a number for ${what}, got ${className(v)}.`)
}

export function toNums(v: MValue): number[] {
  if (v.kind === 'tensor') return v.re
  if (v.kind === 'cell') return v.data.map(x => toNum(x))
  throw new MError(`Expected numbers, got ${className(v)}.`)
}

export function isTrue(v: MValue): boolean {
  if (v.kind === 'tensor') {
    if (v.re.length === 0) return false
    for (let i = 0; i < v.re.length; i++) {
      if (Number.isNaN(v.re[i])) throw new MError('NaN cannot be converted to logical.')
      if (v.re[i] === 0 && !(v.im && v.im[i] !== 0)) return false
    }
    return true
  }
  if (v.kind === 'string') return v.data.length > 0
  throw new MError(`Conditions must be numeric or logical, got ${className(v)}.`)
}

/** Column-major element i of a tensor as a new 1x1 value. */
export function elementOf(v: Tensor, i: number): Tensor {
  const out: Tensor = { kind: 'tensor', cls: v.cls, rows: 1, cols: 1, re: [v.re[i]] }
  if (v.im && v.im[i] !== 0) out.im = [v.im[i]]
  return out
}

export function reshapeTo<T extends MValue>(v: T, rows: number, cols: number): T {
  return { ...v, rows, cols } as T
}

/** Round and saturate a value into an integer class. */
export function castNum(x: number, cls: NumClass): number {
  if (cls === 'double' || cls === 'char') return x
  if (cls === 'single') return Math.fround(x)
  if (cls === 'logical') {
    if (Number.isNaN(x)) throw new MError('NaN cannot be converted to logical.')
    return x !== 0 ? 1 : 0
  }
  const ranges: Record<string, [number, number]> = {
    int8: [-128, 127], int16: [-32768, 32767], int32: [-2147483648, 2147483647], int64: [-9223372036854775808, 9223372036854775807],
    uint8: [0, 255], uint16: [0, 65535], uint32: [0, 4294967295], uint64: [0, 18446744073709551615],
  }
  const [lo, hi] = ranges[cls]
  if (Number.isNaN(x)) return 0
  const r = Math.sign(x) * Math.round(Math.abs(x))
  return Math.min(hi, Math.max(lo, r))
}

export function cast(v: Tensor, cls: NumClass): Tensor {
  return { kind: 'tensor', cls, rows: v.rows, cols: v.cols, re: v.re.map(x => castNum(x, cls)), ...(v.im && cls === 'double' ? { im: v.im } : {}) }
}
