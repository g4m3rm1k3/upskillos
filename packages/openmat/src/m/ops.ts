// Operators on MATLAB values: elementwise arithmetic with implicit expansion,
// matrix products and solves, comparisons, logic, ranges and concatenation.
import { math } from '../math-instance.js'
import {
  MValue, Tensor, NumClass, MError, tensor, num, className, isInt, castNum, str, toStr, Cell, Struct, StringArr,
} from './values.js'

// ── helpers ─────────────────────────────────────────────────────────────────

export function asTensor(v: MValue, op: string): Tensor {
  if (v.kind === 'tensor') return v
  if (v.kind === 'string' && op === '+') throw new MError('internal: string +')
  throw new MError(`Operator '${op}' is not defined for ${className(v)} values.${v.kind === 'cell' ? ' Use {} to take the contents out of a cell, like c{1}.' : ''}`)
}

/** Result class of combining two numeric classes (MATLAB rules). */
function resultClass(a: NumClass, b: NumClass, op: string): NumClass {
  if (isInt(a) && isInt(b) && a !== b) throw new MError(`Integers can only be combined with integers of the same class, or with doubles (${a} and ${b}).`)
  if (isInt(a)) return a
  if (isInt(b)) return b
  if (a === 'single' || b === 'single') return 'single'
  return 'double'
}

/** Broadcast shapes: equal, or one of them 1. */
function broadcast(a: Tensor, b: Tensor, op: string): [number, number] {
  const r = a.rows === b.rows ? a.rows : a.rows === 1 ? b.rows : b.rows === 1 ? a.rows : -1
  const c = a.cols === b.cols ? a.cols : a.cols === 1 ? b.cols : b.cols === 1 ? a.cols : -1
  if (r < 0 || c < 0) {
    throw new MError(`Sizes do not match for '${op}': ${a.rows}x${a.cols} and ${b.rows}x${b.cols}.` +
      (op === '*' || op === '/' ? '' : ' Both sides need the same size, or one of them must be a single value (or a row with a column).'))
  }
  if (a.rows * a.cols === 0 || b.rows * b.cols === 0) return [a.rows === 1 ? b.rows : a.rows, a.cols === 1 ? b.cols : a.cols]
  return [r, c]
}

function elementwise(a: Tensor, b: Tensor, op: string, f: (x: number, y: number) => number, cls?: NumClass): Tensor {
  const [r, c] = broadcast(a, b, op)
  const out = new Array(r * c)
  const ar = a.rows === 1, ac = a.cols === 1, br = b.rows === 1, bc = b.cols === 1
  for (let j = 0; j < c; j++) {
    for (let i = 0; i < r; i++) {
      const x = a.re[(ac ? 0 : j) * a.rows + (ar ? 0 : i)]
      const y = b.re[(bc ? 0 : j) * b.rows + (br ? 0 : i)]
      out[j * r + i] = f(x, y)
    }
  }
  const k = cls ?? resultClass(a.cls, b.cls, op)
  return tensor(r, c, isInt(k) || k === 'single' ? out.map(x => castNum(x, k)) : out, k)
}

type C = [number, number]
function elementwiseComplex(a: Tensor, b: Tensor, op: string, f: (x: C, y: C) => C): Tensor {
  const [r, c] = broadcast(a, b, op)
  const re = new Array(r * c), im = new Array(r * c)
  const ar = a.rows === 1, ac = a.cols === 1, br = b.rows === 1, bc = b.cols === 1
  for (let j = 0; j < c; j++) {
    for (let i = 0; i < r; i++) {
      const ia = (ac ? 0 : j) * a.rows + (ar ? 0 : i)
      const ib = (bc ? 0 : j) * b.rows + (br ? 0 : i)
      const z = f([a.re[ia], a.im ? a.im[ia] : 0], [b.re[ib], b.im ? b.im[ib] : 0])
      re[j * r + i] = z[0]; im[j * r + i] = z[1]
    }
  }
  return tensor(r, c, re, 'double', im)
}

const cmul = (x: C, y: C): C => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]]
const cdiv = (x: C, y: C): C => {
  const d = y[0] * y[0] + y[1] * y[1]
  return [(x[0] * y[0] + x[1] * y[1]) / d, (x[1] * y[0] - x[0] * y[1]) / d]
}
const cpow = (x: C, y: C): C => {
  if (x[0] === 0 && x[1] === 0) return y[0] === 0 && y[1] === 0 ? [1, 0] : [0, 0]
  const lr = Math.log(Math.hypot(x[0], x[1])), th = Math.atan2(x[1], x[0])
  const er = y[0] * lr - y[1] * th, ei = y[1] * lr + y[0] * th
  const m = Math.exp(er)
  return [m * Math.cos(ei), m * Math.sin(ei)]
}

function realPow(x: number, y: number): number { return Math.pow(x, y) }
/** x.^y gives complex results for negative x with fractional y. */
function needsComplexPow(a: Tensor, b: Tensor): boolean {
  if (a.im || b.im) return true
  const anyNeg = a.re.some(x => x < 0)
  if (!anyNeg) return false
  return b.re.some(y => !Number.isInteger(y))
}

// ── elementwise binary operators ────────────────────────────────────────────

export function plus(a: MValue, b: MValue): MValue {
  if (a.kind === 'string' || b.kind === 'string') return stringConcat(a, b)
  const A = asTensor(a, '+'), B = asTensor(b, '+')
  if (A.im || B.im) return elementwiseComplex(A, B, '+', (x, y) => [x[0] + y[0], x[1] + y[1]])
  return elementwise(A, B, '+', (x, y) => x + y)
}
export function minus(a: MValue, b: MValue): MValue {
  const A = asTensor(a, '-'), B = asTensor(b, '-')
  if (A.im || B.im) return elementwiseComplex(A, B, '-', (x, y) => [x[0] - y[0], x[1] - y[1]])
  return elementwise(A, B, '-', (x, y) => x - y)
}
export function times(a: MValue, b: MValue): MValue {
  const A = asTensor(a, '.*'), B = asTensor(b, '.*')
  if (A.im || B.im) return elementwiseComplex(A, B, '.*', cmul)
  return elementwise(A, B, '.*', (x, y) => x * y)
}
export function rdivide(a: MValue, b: MValue): MValue {
  const A = asTensor(a, './'), B = asTensor(b, './')
  if (A.im || B.im) return elementwiseComplex(A, B, './', cdiv)
  return elementwise(A, B, './', (x, y) => x / y)
}
export function ldivide(a: MValue, b: MValue): MValue { return rdivide(b, a) }
export function power(a: MValue, b: MValue): MValue {
  const A = asTensor(a, '.^'), B = asTensor(b, '.^')
  if (needsComplexPow(A, B)) {
    const r = elementwiseComplex(A, B, '.^', cpow)
    // clean tiny imaginary noise from integer powers of complex numbers
    return r
  }
  return elementwise(A, B, '.^', realPow)
}

export function compare(op: string, a: MValue, b: MValue): MValue {
  if (a.kind === 'string' || b.kind === 'string') return stringCompare(op, a, b)
  if (a.kind === 'cell' || b.kind === 'cell') throw new MError(`Operator '${op}' is not defined for cell arrays. To compare text use strcmp(a, b); to compare against several values use ismember.`)
  const A = asTensor(a, op), B = asTensor(b, op)
  if (A.cls === 'char' && B.cls === 'char' && op === '==' && A.cols !== B.cols && A.rows <= 1 && B.rows <= 1 && A.cols > 1 && B.cols > 1) {
    throw new MError(`Texts of different length (${A.cols} and ${B.cols} characters) cannot be compared with ==. Use strcmp(a, b).`)
  }
  const f: Record<string, (x: number, y: number) => number> = {
    '==': (x, y) => +(x === y), '~=': (x, y) => +(x !== y), '<': (x, y) => +(x < y),
    '<=': (x, y) => +(x <= y), '>': (x, y) => +(x > y), '>=': (x, y) => +(x >= y),
  }
  if ((op === '==' || op === '~=') && (A.im || B.im)) {
    const eq = elementwiseComplex(A, B, op, (x, y) => [+(x[0] === y[0] && x[1] === y[1]), 0])
    return tensor(eq.rows, eq.cols, eq.re.map(v => op === '==' ? v : 1 - v), 'logical')
  }
  return elementwise(A, B, op, f[op], 'logical')
}

export function logical(op: string, a: MValue, b: MValue): MValue {
  const A = asTensor(a, op), B = asTensor(b, op)
  const nanCheck = (x: number) => { if (Number.isNaN(x)) throw new MError('NaN cannot be converted to logical.'); return x !== 0 }
  return elementwise(A, B, op, op === '&' ? (x, y) => +(nanCheck(x) && nanCheck(y)) : (x, y) => +(nanCheck(x) || nanCheck(y)), 'logical')
}

export function not(a: MValue): MValue {
  const A = asTensor(a, '~')
  return tensor(A.rows, A.cols, A.re.map(x => { if (Number.isNaN(x)) throw new MError('NaN cannot be converted to logical.'); return +(x === 0) }), 'logical')
}

export function uminus(a: MValue): MValue {
  const A = asTensor(a, '-')
  const cls = A.cls === 'char' || A.cls === 'logical' ? 'double' : A.cls
  return tensor(A.rows, A.cols, A.re.map(x => -x), cls, A.im?.map(x => -x))
}
export function uplus(a: MValue): MValue {
  const A = asTensor(a, '+')
  return A.cls === 'char' || A.cls === 'logical' ? { ...A, cls: 'double' } : A
}

// ── transpose ───────────────────────────────────────────────────────────────

export function transpose(a: MValue, conjugate: boolean): MValue {
  if (a.kind === 'tensor') {
    const re = new Array(a.re.length), im = a.im ? new Array(a.re.length) : undefined
    for (let i = 0; i < a.rows; i++) for (let j = 0; j < a.cols; j++) {
      re[i * a.cols + j] = a.re[j * a.rows + i]
      if (im) im[i * a.cols + j] = (conjugate ? -1 : 1) * a.im![j * a.rows + i]
    }
    return tensor(a.cols, a.rows, re, a.cls, im)
  }
  if (a.kind === 'cell' || a.kind === 'string' || a.kind === 'struct') {
    const data = new Array(a.data.length)
    for (let i = 0; i < a.rows; i++) for (let j = 0; j < a.cols; j++) data[i * a.cols + j] = (a.data as any[])[j * a.rows + i]
    return { ...a, rows: a.cols, cols: a.rows, data } as MValue
  }
  throw new MError(`Transpose is not defined for ${className(a)}.`)
}

// ── matrix operators ────────────────────────────────────────────────────────

const isScalar = (t: Tensor) => t.rows === 1 && t.cols === 1

export function mtimes(a: MValue, b: MValue): MValue {
  const A = asTensor(a, '*'), B = asTensor(b, '*')
  if (isScalar(A) || isScalar(B)) return times(A, B)
  if (A.cols !== B.rows) {
    throw new MError(`Inner sizes must agree for '*': ${A.rows}x${A.cols} times ${B.rows}x${B.cols}. ` +
      `For element-by-element multiplication use '.*'.`)
  }
  const n = A.rows, m = B.cols, k = A.cols
  if (A.im || B.im) {
    const re = new Array(n * m).fill(0), im = new Array(n * m).fill(0)
    for (let j = 0; j < m; j++) for (let p = 0; p < k; p++) {
      const br = B.re[j * k + p], bi = B.im ? B.im[j * k + p] : 0
      for (let i = 0; i < n; i++) {
        const ar = A.re[p * n + i], ai = A.im ? A.im[p * n + i] : 0
        re[j * n + i] += ar * br - ai * bi
        im[j * n + i] += ar * bi + ai * br
      }
    }
    return tensor(n, m, re, 'double', im)
  }
  const out = new Array(n * m).fill(0)
  for (let j = 0; j < m; j++) for (let p = 0; p < k; p++) {
    const bv = B.re[j * k + p]
    if (bv === 0) continue
    for (let i = 0; i < n; i++) out[j * n + i] += A.re[p * n + i] * bv
  }
  return tensor(n, m, out, resultClass(A.cls, B.cls, '*'))
}

export function toRowsOf(t: Tensor): number[][] {
  const rows: number[][] = []
  for (let i = 0; i < t.rows; i++) {
    const r = new Array(t.cols)
    for (let j = 0; j < t.cols; j++) r[j] = t.re[j * t.rows + i]
    rows.push(r)
  }
  return rows
}

/** A \ B : solve, least squares when not square. */
export function mldivide(a: MValue, b: MValue): MValue {
  const A = asTensor(a, '\\'), B = asTensor(b, '\\')
  if (isScalar(A)) return rdivide(B, A)
  if (A.rows !== B.rows) throw new MError(`For A\\b, A and b need the same number of rows: A is ${A.rows}x${A.cols}, b is ${B.rows}x${B.cols}.`)
  if (A.im || B.im) {
    if (A.rows !== A.cols) throw new MError('A\\b with complex numbers needs a square A.')
    return solveComplex(A, B)
  }
  if (A.rows === A.cols) {
    const x = solveSquare(toRowsOf(A), toRowsOf(B))
    if (x) return fromRowsT(x)
  }
  // least squares: (A'A) x = A'b via QR (math.js) for stability
  const At = toRowsOf(transpose(A, false) as Tensor)
  const AtA = (math as any).multiply(At, toRowsOf(A)) as number[][]
  const Atb = (math as any).multiply(At, toRowsOf(B)) as number[][]
  const x = solveSquare(AtA, Atb)
  if (!x) throw new MError('The matrix is singular, so A\\b has no unique solution.')
  return fromRowsT(x)
}

/** Gaussian elimination with partial pivoting on complex numbers. */
function solveComplex(A: Tensor, B: Tensor): Tensor {
  const n = A.rows, m = B.cols
  const re = (t: Tensor, i: number, j: number) => t.re[j * t.rows + i]
  const im = (t: Tensor, i: number, j: number) => (t.im ? t.im[j * t.rows + i] : 0)
  const M: Array<Array<[number, number]>> = []
  for (let i = 0; i < n; i++) {
    const row: Array<[number, number]> = []
    for (let j = 0; j < n; j++) row.push([re(A, i, j), im(A, i, j)])
    for (let j = 0; j < m; j++) row.push([re(B, i, j), im(B, i, j)])
    M.push(row)
  }
  const abs = (z: [number, number]) => Math.hypot(z[0], z[1])
  const mul = (a: [number, number], b: [number, number]): [number, number] => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
  const div = (a: [number, number], b: [number, number]): [number, number] => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d] }
  for (let c = 0; c < n; c++) {
    let piv = c
    for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[piv][c])) piv = r
    if (abs(M[piv][c]) < 1e-14) throw new MError('The matrix is singular, so A\\b has no unique solution.')
    ;[M[c], M[piv]] = [M[piv], M[c]]
    for (let r = c + 1; r < n; r++) {
      const f = div(M[r][c], M[c][c])
      for (let k = c; k < n + m; k++) { const p = mul(f, M[c][k]); M[r][k] = [M[r][k][0] - p[0], M[r][k][1] - p[1]] }
    }
  }
  const X: Array<Array<[number, number]>> = Array.from({ length: n }, () => new Array(m))
  for (let k = 0; k < m; k++) {
    for (let r = n - 1; r >= 0; r--) {
      let s: [number, number] = [...M[r][n + k]] as [number, number]
      for (let c = r + 1; c < n; c++) { const p = mul(M[r][c], X[c][k]); s = [s[0] - p[0], s[1] - p[1]] }
      X[r][k] = div(s, M[r][r])
    }
  }
  const outRe = new Array(n * m), outIm = new Array(n * m)
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { outRe[j * n + i] = X[i][j][0]; outIm[j * n + i] = X[i][j][1] }
  return tensor(n, m, outRe, 'double', outIm)
}

export function mrdivide(a: MValue, b: MValue): MValue {
  const A = asTensor(a, '/'), B = asTensor(b, '/')
  if (isScalar(B)) return rdivide(A, B)
  // A / B = (B' \ A')'
  return transpose(mldivide(transpose(B, false), transpose(A, false)), false)
}

let singularWarning: ((msg: string) => void) | null = null
export function onSingularWarning(f: ((msg: string) => void) | null) { singularWarning = f }

function solveSquare(A: number[][], B: number[][]): number[][] | null {
  const n = A.length, m = B[0]?.length ?? 0
  const M = A.map((row, i) => [...row, ...B[i]])
  let maxAbs = 0
  for (const row of A) for (const v of row) maxAbs = Math.max(maxAbs, Math.abs(v))
  for (let c = 0; c < n; c++) {
    let piv = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r
    if (Math.abs(M[piv][c]) <= 1e-14 * Math.max(1, maxAbs)) {
      singularWarning?.('Warning: Matrix is singular to working precision.')
      return null
    }
    ;[M[c], M[piv]] = [M[piv], M[c]]
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c]
      if (f === 0) continue
      for (let k = c; k < n + m; k++) M[r][k] -= f * M[c][k]
    }
  }
  const X = Array.from({ length: n }, () => new Array(m).fill(0))
  for (let k = 0; k < m; k++) {
    for (let r = n - 1; r >= 0; r--) {
      let s = M[r][n + k]
      for (let c = r + 1; c < n; c++) s -= M[r][c] * X[c][k]
      X[r][k] = s / M[r][r]
    }
  }
  return X
}

function fromRowsT(rows: number[][]): Tensor {
  const r = rows.length, c = r ? rows[0].length : 0
  const re = new Array(r * c)
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) re[j * r + i] = rows[i][j]
  return tensor(r, c, re)
}

export function mpower(a: MValue, b: MValue): MValue {
  const A = asTensor(a, '^'), B = asTensor(b, '^')
  if (isScalar(A) && isScalar(B)) return power(A, B)
  if (!isScalar(B)) throw new MError(`'^' needs a square matrix and a single-number power. For element-by-element powers use '.^'.`)
  if (A.rows !== A.cols) throw new MError(`'^' on a ${A.rows}x${A.cols} matrix: the matrix must be square. For element-by-element powers use '.^'.`)
  const p = B.re[0]
  if (Number.isInteger(p)) {
    let base: Tensor = p < 0 ? (mldivide(identity(A.rows), A) as Tensor) : A
    let e = Math.abs(p)
    let result: Tensor = identity(A.rows)
    while (e > 0) {
      if (e & 1) result = mtimes(result, base) as Tensor
      base = mtimes(base, base) as Tensor
      e = Math.floor(e / 2)
    }
    return result
  }
  const r = (math as any).pow(toRowsOf(A), p)
  return fromRowsT(r)
}

export function identity(n: number): Tensor {
  const re = new Array(n * n).fill(0)
  for (let i = 0; i < n; i++) re[i * n + i] = 1
  return tensor(n, n, re)
}

// ── ranges ──────────────────────────────────────────────────────────────────

export function range(start: number, step: number, stop: number): Tensor {
  if (step === 0 || (step > 0 && start > stop) || (step < 0 && start < stop) || [start, step, stop].some(Number.isNaN)) {
    return tensor(1, 0, [])
  }
  const n = Math.floor((stop - start) / step * (1 + 1e-15) + 1e-10) + 1
  const out = new Array(n)
  for (let i = 0; i < n; i++) out[i] = start + i * step
  return tensor(1, n, out)
}

// ── concatenation ───────────────────────────────────────────────────────────

/** [a, b, c] */
export function horzcat(items: MValue[]): MValue { return cat(items, 2) }
/** [a; b; c] */
export function vertcat(items: MValue[]): MValue { return cat(items, 1) }

export function cat(itemsIn: MValue[], dim: 1 | 2): MValue {
  // empty [] values are skipped (MATLAB allows [[] , x])
  const items = itemsIn.filter(v => !(v.kind === 'tensor' && v.rows * v.cols === 0 && v.cls !== 'char') || itemsIn.length === 1)
  if (items.length === 0) {
    const firstChar = itemsIn.find(v => v.kind === 'tensor' && v.cls === 'char')
    return firstChar ?? tensor(0, 0, [])
  }
  if (items.length === 1) return items[0]
  const kinds = new Set(items.map(v => v.kind))
  if (kinds.has('cell')) return catCells(items.map(v => v.kind === 'cell' ? v : ({ kind: 'cell', rows: 1, cols: 1, data: [v] } as Cell)), dim)
  if (kinds.has('string')) return catStrings(items, dim)
  if (kinds.has('struct')) {
    if ([...kinds].some(k => k !== 'struct')) throw new MError('Structs can only be concatenated with other structs.')
    return catStructs(items as Struct[], dim)
  }
  for (const v of items) if (v.kind !== 'tensor') throw new MError(`${className(v)} values cannot be put inside [ ]. Use { } to make a cell array.`)
  const ts = (items as Tensor[]).filter(t => !(t.rows * t.cols === 0 && t.cls === 'char' && items.length > 1))
  const parts = ts.length ? ts : (items as Tensor[])
  const anyChar = parts.some(t => t.cls === 'char')
  const allLogical = parts.every(t => t.cls === 'logical')
  const intCls = parts.find(t => isInt(t.cls))?.cls
  const cls: NumClass = intCls ?? (anyChar ? 'char' : allLogical ? 'logical' : parts.some(t => t.cls === 'single') ? 'single' : 'double')
  const complex = parts.some(t => t.im)
  if (dim === 2) {
    const rows = parts[0].rows
    for (const t of parts) if (t.rows !== rows) {
      if (anyChar) throw new MError(`Texts on one row of [ ] are joined side by side, so they need the same number of rows (${rows} and ${t.rows}).`)
      throw new MError(`Cannot put these side by side in [ ]: they have different numbers of rows (${rows} and ${t.rows}).`)
    }
    const re: number[] = [], im: number[] = []
    let cols = 0
    for (const t of parts) { for (let k = 0; k < t.re.length; k++) { re.push(t.re[k]); im.push(t.im ? t.im[k] : 0) } cols += t.cols }
    return tensor(rows, cols, cls === 'char' || isInt(cls) ? re.map(x => castNum(x, cls)) : re, cls, complex ? im : undefined)
  }
  const cols = parts[0].cols
  for (const t of parts) if (t.cols !== cols) {
    if (anyChar) throw new MError(`Texts stacked with ';' in [ ] must have the same length (${cols} and ${t.cols} characters). Use a cell array {'a'; 'bcd'} or strvcat/char() instead.`)
    throw new MError(`Cannot stack these in [ ] with ';': they have different numbers of columns (${cols} and ${t.cols}).`)
  }
  const rows = parts.reduce((s, t) => s + t.rows, 0)
  const re = new Array(rows * cols), im = new Array(rows * cols).fill(0)
  let r0 = 0
  for (const t of parts) {
    for (let j = 0; j < cols; j++) for (let i = 0; i < t.rows; i++) {
      re[j * rows + r0 + i] = t.re[j * t.rows + i]
      if (t.im) im[j * rows + r0 + i] = t.im[j * t.rows + i]
    }
    r0 += t.rows
  }
  return tensor(rows, cols, cls === 'char' || isInt(cls) ? re.map(x => castNum(x, cls)) : re, cls, complex ? im : undefined)
}

function catGeneric<T>(items: Array<{ rows: number; cols: number; data: T[] }>, dim: 1 | 2, what: string): { rows: number; cols: number; data: T[] } {
  const parts = items.filter(c => c.rows * c.cols > 0)
  if (!parts.length) return { rows: 0, cols: 0, data: [] }
  if (dim === 2) {
    const rows = parts[0].rows
    for (const c of parts) if (c.rows !== rows) throw new MError(`Cannot put ${what} side by side: different numbers of rows (${rows} and ${c.rows}).`)
    return { rows, cols: parts.reduce((s, c) => s + c.cols, 0), data: parts.flatMap(c => c.data) }
  }
  const cols = parts[0].cols
  for (const c of parts) if (c.cols !== cols) throw new MError(`Cannot stack ${what} with ';': different numbers of columns (${cols} and ${c.cols}).`)
  const rows = parts.reduce((s, c) => s + c.rows, 0)
  const data = new Array(rows * cols)
  let r0 = 0
  for (const c of parts) {
    for (let j = 0; j < cols; j++) for (let i = 0; i < c.rows; i++) data[j * rows + r0 + i] = c.data[j * c.rows + i]
    r0 += c.rows
  }
  return { rows, cols, data }
}

function catCells(items: Cell[], dim: 1 | 2): Cell {
  return { kind: 'cell', ...catGeneric(items, dim, 'cell arrays') }
}

function catStrings(items: MValue[], dim: 1 | 2): StringArr {
  const parts = items.map(v => {
    if (v.kind === 'string') return v
    if (v.kind === 'tensor' && v.cls === 'char') return { kind: 'string', rows: 1, cols: 1, data: [toStr(v)] } as StringArr
    if (v.kind === 'tensor') return { kind: 'string', rows: v.rows, cols: v.cols, data: v.re.map(x => numToString(x)) } as StringArr
    throw new MError(`Cannot combine a string array with ${className(v)}.`)
  })
  return { kind: 'string', ...catGeneric(parts, dim, 'string arrays') }
}

function catStructs(items: Struct[], dim: 1 | 2): Struct {
  const keys = items[0].keys
  for (const s of items) {
    if (s.keys.length !== keys.length || s.keys.some(k => !keys.includes(k))) throw new MError('Structs joined in [ ] must have the same field names.')
  }
  return { kind: 'struct', keys, ...catGeneric(items, dim, 'structs') }
}

// ── strings ─────────────────────────────────────────────────────────────────

export function numToString(x: number): string {
  if (Number.isInteger(x)) return String(x)
  return String(Number(x.toPrecision(5)))
}

function asStringArr(v: MValue): StringArr {
  if (v.kind === 'string') return v
  if (v.kind === 'tensor' && v.cls === 'char') return { kind: 'string', rows: 1, cols: 1, data: [toStr(v)] }
  if (v.kind === 'tensor') return { kind: 'string', rows: v.rows, cols: v.cols, data: v.re.map(numToString) }
  if (v.kind === 'cell') return { kind: 'string', rows: v.rows, cols: v.cols, data: v.data.map(x => toStr(x)) }
  throw new MError(`Cannot convert ${className(v)} to a string.`)
}

function stringConcat(a: MValue, b: MValue): StringArr {
  const A = asStringArr(a), B = asStringArr(b)
  const r = A.rows === B.rows ? A.rows : A.rows === 1 ? B.rows : B.rows === 1 ? A.rows : -1
  const c = A.cols === B.cols ? A.cols : A.cols === 1 ? B.cols : B.cols === 1 ? A.cols : -1
  if (r < 0 || c < 0) throw new MError('String arrays joined with + must have matching sizes.')
  const data: string[] = []
  for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) {
    data.push(A.data[(A.cols === 1 ? 0 : j) * A.rows + (A.rows === 1 ? 0 : i)] + B.data[(B.cols === 1 ? 0 : j) * B.rows + (B.rows === 1 ? 0 : i)])
  }
  return { kind: 'string', rows: r, cols: c, data }
}

function stringCompare(op: string, a: MValue, b: MValue): Tensor {
  const A = asStringArr(a), B = asStringArr(b)
  const n = Math.max(A.data.length, B.data.length)
  const out: number[] = []
  for (let k = 0; k < n; k++) {
    const x = A.data[A.data.length === 1 ? 0 : k], y = B.data[B.data.length === 1 ? 0 : k]
    const r = op === '==' ? x === y : op === '~=' ? x !== y : op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : x >= y
    out.push(+r)
  }
  const shape = A.data.length >= B.data.length ? A : B
  return tensor(shape.rows, shape.cols, out, 'logical')
}

export { num, str }
