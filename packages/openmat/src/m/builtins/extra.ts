// More MATLAB functions used by engineering and lesson code: integration,
// set operations, random numbers from distributions, sparse (stored dense),
// iterative solvers, and a few plotting helpers built on existing plot calls.
import {
  MValue, Tensor, MError, num, tensor, rowVec, colVec, str, toStr, toNum, isChar, className, maxOf,
} from '../values.js'
import { mldivide, mtimes, transpose, toRowsOf } from '../ops.js'
import { T, sizeArgs } from './numeric.js'
import type { Builtin, Interp } from '../interp.js'

function randn(): number {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
function gammaRand(k: number): number {
  // Marsaglia and Tsang
  if (k < 1) return gammaRand(k + 1) * Math.pow(Math.random(), 1 / k)
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d)
  while (true) {
    let x: number, v: number
    do { x = randn(); v = 1 + c * x } while (v <= 0)
    v = v * v * v
    const u = Math.random()
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v
  }
}

/** f(params..., sizes...) : the first `np` arguments are parameters (scalars or arrays), the rest a size. */
function randFrom(fn: string, np: number, draw: (...p: number[]) => number): Builtin {
  return (args) => {
    const params = args.slice(0, np).map(a => T(a, fn))
    let rows: number, cols: number
    if (args.length > np) ({ rows, cols } = sizeArgs(args.slice(np), fn))
    else {
      const big = params.find(p => p.re.length > 1)
      rows = big ? big.rows : 1; cols = big ? big.cols : 1
    }
    const re = new Array(rows * cols)
    for (let k = 0; k < re.length; k++) re[k] = draw(...params.map(p => p.re[p.re.length === 1 ? 0 : k]))
    return [tensor(rows, cols, re)]
  }
}

function setResult(vals: number[], likeRow: boolean, cls: Tensor['cls'] = 'double'): Tensor {
  return likeRow ? rowVec(vals, cls) : colVec(vals, cls)
}

function setOp(fn: string, keep: (inA: boolean, inB: boolean) => boolean): Builtin {
  return (args, nargout) => {
    const [a, b] = args
    const textA = a.kind === 'cell' || isChar(a), textB = b.kind === 'cell' || isChar(b)
    if (textA || textB) {
      const la = a.kind === 'cell' ? a.data.map(x => toStr(x)) : [toStr(a)]
      const lb = b.kind === 'cell' ? b.data.map(x => toStr(x)) : [toStr(b)]
      const all = [...new Set([...la, ...lb])].sort()
      const out = all.filter(x => keep(la.includes(x), lb.includes(x)))
      return [{ kind: 'cell', rows: 1, cols: out.length, data: out.map(x => str(x)) }]
    }
    const A = T(a, fn), B = T(b, fn)
    const all = [...new Set([...A.re, ...B.re])].sort((x, y) => x - y)
    const out = all.filter(x => keep(A.re.includes(x), B.re.includes(x)))
    const likeRow = (A.rows === 1 || A.re.length === 0) && (B.rows === 1 || B.re.length === 0 || fn !== 'union')
    const res: MValue[] = [setResult(out, likeRow)]
    if (nargout > 1) res.push(setResult(out.map(x => A.re.indexOf(x) + 1), false))
    if (nargout > 2) res.push(setResult(out.map(x => B.re.indexOf(x) + 1), false))
    return res
  }
}

function cumtrapzB(args: MValue[]): MValue[] {
  const yv = T(args.length > 1 ? args[1] : args[0], 'cumtrapz')
  const xv = args.length > 1 ? T(args[0], 'cumtrapz') : null
  const n = yv.re.length
  if (xv && xv.re.length !== n && xv.re.length !== 1) throw new MError(`cumtrapz: x has ${xv.re.length} values but y has ${n}.`)
  const out = new Array(n).fill(0)
  for (let k = 1; k < n; k++) {
    const dx = xv ? (xv.re.length === 1 ? xv.re[0] : xv.re[k] - xv.re[k - 1]) : 1
    out[k] = out[k - 1] + dx * (yv.re[k] + yv.re[k - 1]) / 2
  }
  return [tensor(yv.rows, yv.cols, out)]
}

function polyFromRoots(roots: Array<[number, number]>): number[] {
  // coefficients of prod (x - r), complex arithmetic, real parts returned
  let re = [1], im = [0]
  for (const [rr, ri] of roots) {
    const nre = new Array(re.length + 1).fill(0), nim = new Array(re.length + 1).fill(0)
    for (let k = 0; k < re.length; k++) {
      nre[k] += re[k]; nim[k] += im[k]
      nre[k + 1] -= re[k] * rr - im[k] * ri
      nim[k + 1] -= re[k] * ri + im[k] * rr
    }
    re = nre; im = nim
  }
  return re.map(x => (Math.abs(x) < 1e-12 ? 0 : x))
}

/** Conjugate gradient for symmetric positive definite A. */
function pcgB(args: MValue[], nargout: number): MValue[] {
  const A = T(args[0], 'pcg'), b = T(args[1], 'pcg')
  const tol = args[2] && args[2].kind === 'tensor' && args[2].re.length ? toNum(args[2]) : 1e-6
  const maxit = args[3] && args[3].kind === 'tensor' && args[3].re.length ? toNum(args[3]) : Math.min(A.rows, 20)
  const n = A.rows
  const mv = (x: number[]) => { const y = new Array(n).fill(0); for (let j = 0; j < n; j++) { const xj = x[j]; if (xj) for (let i = 0; i < n; i++) y[i] += A.re[j * n + i] * xj } return y }
  const dot = (x: number[], y: number[]) => x.reduce((s, v, i) => s + v * y[i], 0)
  let x = args[5] && args[5].kind === 'tensor' && args[5].re.length === n ? [...args[5].re] : new Array(n).fill(0)
  let r = b.re.map((v, i) => v - mv(x)[i])
  let p = [...r]
  let rs = dot(r, r)
  const nb = Math.sqrt(dot(b.re, b.re)) || 1
  let it = 0, flag = 1
  for (; it < maxit; it++) {
    if (Math.sqrt(rs) / nb <= tol) { flag = 0; break }
    const Ap = mv(p)
    const alpha = rs / dot(p, Ap)
    x = x.map((v, i) => v + alpha * p[i])
    r = r.map((v, i) => v - alpha * Ap[i])
    const rsNew = dot(r, r)
    p = r.map((v, i) => v + (rsNew / rs) * p[i])
    rs = rsNew
  }
  if (Math.sqrt(rs) / nb <= tol) flag = 0
  return [colVec(x), num(flag), num(Math.sqrt(rs) / nb), num(it), colVec([])].slice(0, Math.max(1, nargout))
}

/** GMRES without restarts (restart argument accepted and ignored beyond the iteration limit). */
function gmresB(args: MValue[], nargout: number): MValue[] {
  const A = T(args[0], 'gmres'), b = T(args[1], 'gmres')
  const n = A.rows
  const tol = args[3] && args[3].kind === 'tensor' && args[3].re.length ? toNum(args[3]) : 1e-6
  const maxit = args[4] && args[4].kind === 'tensor' && args[4].re.length ? toNum(args[4]) : Math.min(n, 10)
  const restart = args[2] && args[2].kind === 'tensor' && args[2].re.length ? toNum(args[2]) : n
  const m = Math.min(n, Math.max(1, restart * maxit), n)
  const mv = (x: number[]) => { const y = new Array(n).fill(0); for (let j = 0; j < n; j++) { const xj = x[j]; if (xj) for (let i = 0; i < n; i++) y[i] += A.re[j * n + i] * xj } return y }
  const norm = (x: number[]) => Math.sqrt(x.reduce((s, v) => s + v * v, 0))
  const beta = norm(b.re) || 1
  const Q: number[][] = [b.re.map(v => v / beta)]
  const H: number[][] = Array.from({ length: m + 1 }, () => new Array(m).fill(0))
  const cs: number[] = [], sn: number[] = []
  const g = new Array(m + 1).fill(0); g[0] = beta
  let k = 0, flag = 1
  for (; k < m; k++) {
    let w = mv(Q[k])
    for (let j = 0; j <= k; j++) { const h = w.reduce((s, v, i) => s + v * Q[j][i], 0); H[j][k] = h; w = w.map((v, i) => v - h * Q[j][i]) }
    H[k + 1][k] = norm(w)
    Q.push(H[k + 1][k] > 1e-14 ? w.map(v => v / H[k + 1][k]) : w)
    for (let j = 0; j < k; j++) { const t = cs[j] * H[j][k] + sn[j] * H[j + 1][k]; H[j + 1][k] = -sn[j] * H[j][k] + cs[j] * H[j + 1][k]; H[j][k] = t }
    const d = Math.hypot(H[k][k], H[k + 1][k]) || 1
    cs[k] = H[k][k] / d; sn[k] = H[k + 1][k] / d
    H[k][k] = d; H[k + 1][k] = 0
    g[k + 1] = -sn[k] * g[k]; g[k] = cs[k] * g[k]
    if (Math.abs(g[k + 1]) / beta <= tol) { k++; flag = 0; break }
  }
  const y = new Array(k).fill(0)
  for (let i = k - 1; i >= 0; i--) { let s = g[i]; for (let j = i + 1; j < k; j++) s -= H[i][j] * y[j]; y[i] = s / H[i][i] }
  const x = new Array(n).fill(0)
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) x[i] += y[j] * Q[j][i]
  const r = mv(x).map((v, i) => b.re[i] - v)
  const relres = norm(r) / beta
  if (relres <= tol) flag = 0
  return [colVec(x), num(flag), num(relres), rowVec([1, k]), colVec([])].slice(0, Math.max(1, nargout))
}

export function extraBuiltins(interp: () => Interp): Record<string, Builtin> {
  const call = (name: string, args: MValue[], nargout = 0) => interp().callFunction(name, args, nargout, interp().frame)
  return {
    cumtrapz: cumtrapzB,
    rms: (args) => {
      const t = T(args[0], 'rms')
      const dim = args[1] ? toNum(args[1]) : (t.rows !== 1 ? 1 : 2)
      const sq = tensor(t.rows, t.cols, t.re.map(x => x * x))
      const m = call('mean', [sq, num(dim)], 1)[0] as Tensor
      return [tensor(m.rows, m.cols, m.re.map(Math.sqrt))]
    },
    poly: (args) => {
      const t = T(args[0], 'poly')
      let roots: Array<[number, number]>
      if (t.rows === t.cols && t.rows > 1) {
        const ev = call('eig', [t], 1)[0] as Tensor
        roots = ev.re.map((x, k) => [x, ev.im ? ev.im[k] : 0])
      } else roots = t.re.map((x, k) => [x, t.im ? t.im[k] : 0])
      return [rowVec(polyFromRoots(roots))]
    },
    setdiff: setOp('setdiff', (a, b) => a && !b),
    intersect: setOp('intersect', (a, b) => a && b),
    union: setOp('union', (a, b) => a || b),
    setxor: setOp('setxor', (a, b) => a !== b),

    normrnd: randFrom('normrnd', 2, (mu, s) => mu + s * randn()),
    unifrnd: randFrom('unifrnd', 2, (a, b) => a + (b - a) * Math.random()),
    exprnd: randFrom('exprnd', 1, mu => -mu * Math.log(1 - Math.random())),
    poissrnd: randFrom('poissrnd', 1, lam => { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= Math.random() } while (p > L); return k - 1 }),
    binornd: randFrom('binornd', 2, (n, p) => { let c = 0; for (let i = 0; i < n; i++) if (Math.random() < p) c++; return c }),
    trnd: randFrom('trnd', 1, nu => randn() / Math.sqrt(gammaRand(nu / 2) * 2 / nu)),
    chi2rnd: randFrom('chi2rnd', 1, nu => 2 * gammaRand(nu / 2)),
    gamrnd: randFrom('gamrnd', 2, (a, b) => b * gammaRand(a)),

    // sparse matrices are stored dense here; results are the same, only memory differs
    sparse: (args) => {
      if (args.length === 1) return [args[0]]
      if (args.length === 2) return [tensor(toNum(args[0]), toNum(args[1]), new Array(toNum(args[0]) * toNum(args[1])).fill(0))]
      const I = T(args[0], 'sparse').re, J = T(args[1], 'sparse').re, V = T(args[2], 'sparse').re
      const m = args[3] ? toNum(args[3]) : maxOf(I), n = args[4] ? toNum(args[4]) : maxOf(J)
      const re = new Array(m * n).fill(0)
      I.forEach((i, k) => { re[(J[k] - 1) * m + (i - 1)] += V[V.length === 1 ? 0 : k] })
      return [tensor(m, n, re)]
    },
    speye: (args) => call('eye', args, 1),
    spzeros: (args) => call('zeros', args, 1),
    full: (args) => [args[0]],
    issparse: () => [{ kind: 'tensor', cls: 'logical', rows: 1, cols: 1, re: [0] }],
    amd: (args) => [rowVec(Array.from({ length: T(args[0], 'amd').rows }, (_, k) => k + 1))],
    symamd: (args) => [rowVec(Array.from({ length: T(args[0], 'symamd').rows }, (_, k) => k + 1))],
    colamd: (args) => [rowVec(Array.from({ length: T(args[0], 'colamd').cols }, (_, k) => k + 1))],
    pcg: pcgB,
    gmres: gmresB,

    // plotting helpers built on the existing plot functions
    stairs: (args) => {
      const hasX = args.length > 1 && args[1].kind === 'tensor' && args[1].cls !== 'char'
      const y = T(hasX ? args[1] : args[0], 'stairs')
      const x = hasX ? T(args[0], 'stairs') : rowVec(y.re.map((_, k) => k + 1))
      const xs: number[] = [], ys: number[] = []
      for (let k = 0; k < y.re.length; k++) {
        xs.push(x.re[k]); ys.push(y.re[k])
        if (k + 1 < y.re.length) { xs.push(x.re[k + 1]); ys.push(y.re[k]) }
      }
      call('plot', [rowVec(xs), rowVec(ys), ...args.slice(hasX ? 2 : 1)])
      return []
    },
    yyaxis: () => [],
    patch: (args) => { call('fill', args); return [] },
    rectangle: (args) => {
      let pos = [0, 0, 1, 1]
      const rest: MValue[] = []
      for (let k = 0; k < args.length; k++) {
        if (isChar(args[k]) && toStr(args[k]).toLowerCase() === 'position') { pos = T(args[k + 1], 'rectangle').re; k++ }
        else if (isChar(args[k]) && toStr(args[k]).toLowerCase() === 'edgecolor') { rest.push(args[k + 1]); k++ }
        else if (isChar(args[k])) k++
      }
      const [x, y, w, h] = pos
      call('plot', [rowVec([x, x + w, x + w, x, x]), rowVec([y, y, y + h, y + h, y]), ...rest.slice(0, 1).filter(r => isChar(r))])
      return []
    },
    quiver3: (args) => {
      const [x, y, z, u, v, w] = args.slice(0, 6).map(a => T(a, 'quiver3').re)
      const xs: number[] = [], ys: number[] = [], zs: number[] = []
      for (let k = 0; k < x.length; k++) { xs.push(x[k], x[k] + u[k]); ys.push(y[k], y[k] + v[k]); zs.push(z[k], z[k] + w[k]) }
      call('plot3', [rowVec(xs), rowVec(ys), rowVec(zs), ...args.slice(6).filter(a => isChar(a)).slice(0, 1)])
      return []
    },
    sphere: (args, nargout) => {
      const n = args[0] ? toNum(args[0]) : 20
      const X: number[] = [], Y: number[] = [], Z: number[] = []
      const N = n + 1
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const theta = -Math.PI + (2 * Math.PI * j) / n, phi = -Math.PI / 2 + (Math.PI * i) / n
        X[j * N + i] = Math.cos(phi) * Math.cos(theta); Y[j * N + i] = Math.cos(phi) * Math.sin(theta); Z[j * N + i] = Math.sin(phi)
      }
      const out = [tensor(N, N, X), tensor(N, N, Y), tensor(N, N, Z)]
      if (nargout === 0) { call('surf', out); return [] }
      return out
    },
  }
}

export { mldivide, mtimes, transpose, toRowsOf, className }
