// Histograms, colormaps, t-tests and a few sparse-matrix helpers.
import { MValue, Tensor, MError, num, bool, tensor, rowVec, colVec, str, toStr, toNum, isChar, struct1, minOf, maxOf } from '../values.js'
import { T } from './numeric.js'
import type { Builtin, Interp } from '../interp.js'

// ── histograms ──────────────────────────────────────────────────────────────

/** Counts of `data` in bins [e_k, e_k+1); the last bin also takes its right edge. */
function countEdges(data: number[], edges: number[]): number[] {
  const counts = new Array(Math.max(0, edges.length - 1)).fill(0)
  for (const x of data) {
    if (!Number.isFinite(x) || x < edges[0] || x > edges[edges.length - 1]) continue
    let k = edges.findIndex((e, i) => i < edges.length - 1 && x >= e && x < edges[i + 1])
    if (k < 0) k = counts.length - 1
    counts[k]++
  }
  return counts
}

function evenEdges(data: number[], n: number): number[] {
  let lo = minOf(data), hi = maxOf(data)
  if (lo === hi) { lo -= 0.5; hi += 0.5 }
  return Array.from({ length: n + 1 }, (_, k) => lo + ((hi - lo) * k) / n)
}

function autoBins(data: number[]): number {
  // Scott's rule, as MATLAB's 'auto' does for most data
  const n = data.length
  if (n < 2) return 1
  const m = data.reduce((s, x) => s + x, 0) / n
  const sd = Math.sqrt(data.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1))
  const w = 3.5 * sd * Math.pow(n, -1 / 3)
  const range = maxOf(data) - minOf(data)
  return w > 0 ? Math.max(1, Math.min(200, Math.ceil(range / w))) : 1
}

function binsFrom(data: number[], arg: MValue | undefined): number[] {
  if (!arg || isChar(arg)) return evenEdges(data, autoBins(data))
  const t = T(arg, 'histogram')
  if (t.re.length === 1) return evenEdges(data, Math.max(1, Math.round(t.re[0])))
  return [...t.re]
}

// ── colormaps ───────────────────────────────────────────────────────────────

const ANCHORS: Record<string, number[][]> = {
  parula: [[0.2422, 0.1504, 0.6603], [0.2810, 0.3228, 0.9579], [0.1786, 0.5289, 0.9682], [0.0689, 0.6948, 0.8394], [0.2161, 0.7843, 0.5923], [0.6720, 0.7793, 0.2227], [0.9970, 0.7659, 0.2199], [0.9769, 0.9839, 0.0805]],
  viridis: [[0.267, 0.005, 0.329], [0.283, 0.141, 0.458], [0.254, 0.265, 0.530], [0.207, 0.372, 0.553], [0.164, 0.471, 0.558], [0.128, 0.567, 0.551], [0.135, 0.659, 0.518], [0.267, 0.749, 0.441], [0.478, 0.821, 0.318], [0.741, 0.873, 0.150], [0.993, 0.906, 0.144]],
  turbo: [[0.190, 0.072, 0.232], [0.276, 0.421, 0.891], [0.158, 0.736, 0.923], [0.197, 0.949, 0.595], [0.644, 0.990, 0.235], [0.926, 0.836, 0.217], [0.976, 0.502, 0.104], [0.796, 0.157, 0.012], [0.480, 0.016, 0.011]],
  jet: [[0, 0, 0.5], [0, 0, 1], [0, 0.5, 1], [0, 1, 1], [0.5, 1, 0.5], [1, 1, 0], [1, 0.5, 0], [1, 0, 0], [0.5, 0, 0]],
  hot: [[0.0416, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
  gray: [[0, 0, 0], [1, 1, 1]],
  cool: [[0, 1, 1], [1, 0, 1]],
  spring: [[1, 0, 1], [1, 1, 0]],
  summer: [[0, 0.5, 0.4], [1, 1, 0.4]],
  autumn: [[1, 0, 0], [1, 1, 0]],
  winter: [[0, 0, 1], [0, 1, 0.5]],
  bone: [[0, 0, 0], [0.32, 0.32, 0.45], [0.65, 0.78, 0.78], [1, 1, 1]],
  copper: [[0, 0, 0], [1, 0.7812, 0.4975]],
}

function makeMap(name: string, n: number): Tensor {
  const a = ANCHORS[name]
  const rows: number[][] = []
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : (i / (n - 1)) * (a.length - 1)
    const k = Math.min(a.length - 2, Math.floor(t)), f = t - k
    rows.push(a[k].map((v, c) => v + (a[k + 1][c] - v) * f))
  }
  const re = new Array(n * 3)
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) re[c * n + i] = rows[i][c]
  return tensor(n, 3, re)
}

/** Which named map a matrix came from (so colormap(parula) keeps its name for the plot). */
function mapName(t: Tensor): string {
  for (const name of Object.keys(ANCHORS)) {
    const ref = makeMap(name, t.rows)
    if (ref.re.every((v, k) => Math.abs(v - t.re[k]) < 1e-9)) return name
  }
  return 'parula'
}

// ── t-tests ─────────────────────────────────────────────────────────────────

function nameValue(args: MValue[], name: string): MValue | undefined {
  for (let k = 0; k < args.length - 1; k++) if (isChar(args[k]) && toStr(args[k]).toLowerCase() === name) return args[k + 1]
  return undefined
}

export function stats2Builtins(interp: () => Interp): Record<string, Builtin> {
  const call = (name: string, args: MValue[], nargout = 1) => interp().callFunction(name, args, nargout, interp().frame)
  const tcdf = (t: number, df: number) => toNum(call('tcdf', [num(t), num(df)])[0])
  const tinv = (p: number, df: number) => toNum(call('tinv', [num(p), num(df)])[0])

  const testResult = (t: number, df: number, diff: number, se: number, alpha: number, tail: string, extra: Record<string, MValue>, nargout: number): MValue[] => {
    let p: number
    if (tail === 'right') p = 1 - tcdf(t, df)
    else if (tail === 'left') p = tcdf(t, df)
    else p = 2 * (1 - tcdf(Math.abs(t), df))
    const q = tinv(1 - alpha / 2, df)
    const ci = tail === 'both' ? colVec([diff - q * se, diff + q * se]) : tail === 'right' ? colVec([diff - tinv(1 - alpha, df) * se, Infinity]) : colVec([-Infinity, diff + tinv(1 - alpha, df) * se])
    return [num(p < alpha ? 1 : 0), num(p), ci, struct1({ tstat: num(t), df: num(df), ...extra })].slice(0, Math.max(1, nargout))
  }

  return {
    hist: (args, nargout) => {
      const data = T(args[0], 'hist').re
      let centers: number[]
      let edges: number[]
      if (args[1] && T(args[1], 'hist').re.length > 1) {
        centers = [...T(args[1], 'hist').re]
        edges = [-Infinity, ...centers.slice(0, -1).map((c, k) => (c + centers[k + 1]) / 2), Infinity]
      } else {
        edges = evenEdges(data, args[1] ? Math.round(toNum(args[1])) : 10)
        centers = edges.slice(0, -1).map((e, k) => (e + edges[k + 1]) / 2)
      }
      const counts = countEdges(data, edges.map((e, k) => (k === 0 && e === -Infinity ? minOf(data) : k === edges.length - 1 && e === Infinity ? maxOf(data) : e)))
      if (nargout === 0) { call('bar', [rowVec(centers), rowVec(counts)], 0); return [] }
      return [rowVec(counts), rowVec(centers)].slice(0, nargout)
    },
    histogram: (args) => {
      const data = T(args[0], 'histogram').re.filter(Number.isFinite)
      const binArg = args[1] && !isChar(args[1]) ? args[1] : undefined
      const edgeArg = nameValue(args, 'binedges')
      const nArg = nameValue(args, 'numbins')
      const edges = edgeArg ? [...T(edgeArg, 'histogram').re] : binsFrom(data, nArg ?? binArg)
      const counts = countEdges(data, edges)
      const norm = nameValue(args, 'normalization')
      const how = norm ? toStr(norm).toLowerCase() : 'count'
      const widths = edges.slice(1).map((e, k) => e - edges[k])
      const n = data.length || 1
      const values = counts.map((c, k) => how === 'probability' ? c / n : how === 'pdf' ? c / (n * widths[k]) : how === 'cdf' ? counts.slice(0, k + 1).reduce((s, x) => s + x, 0) / n : how === 'countdensity' ? c / widths[k] : c)
      const centers = edges.slice(0, -1).map((e, k) => (e + edges[k + 1]) / 2)
      call('bar', [rowVec(centers), rowVec(values)], 0)
      return []
    },
    histcounts: (args, nargout) => {
      const data = T(args[0], 'histcounts').re
      const edges = binsFrom(data, args[1])
      return [rowVec(countEdges(data, edges)), rowVec(edges)].slice(0, Math.max(1, nargout))
    },
    histc: (args) => {
      const data = T(args[0], 'histc').re
      const edges = [...T(args[1], 'histc').re]
      const counts = new Array(edges.length).fill(0)
      for (const x of data) {
        if (x === edges[edges.length - 1]) { counts[edges.length - 1]++; continue }
        const k = edges.findIndex((e, i) => i < edges.length - 1 && x >= e && x < edges[i + 1])
        if (k >= 0) counts[k]++
      }
      return [rowVec(counts)]
    },

    ...Object.fromEntries(Object.keys(ANCHORS).map(name => [name, ((args: MValue[]) => [makeMap(name, args[0] ? toNum(args[0]) : 256)]) as Builtin])),
    colormap: (args) => {
      if (!args.length) return [makeMap('parula', 256)]
      const a = args[args.length - 1]
      const name = isChar(a) ? toStr(a) : a.kind === 'tensor' ? mapName(a) : 'parula'
      call('__legacy_colormap', [str(name)], 0)
      return []
    },

    ttest: (args, nargout) => {
      const x = T(args[0], 'ttest').re.filter(v => !Number.isNaN(v))
      const yArg = args[1] && !isChar(args[1]) ? T(args[1], 'ttest') : null
      let data = x, m = 0
      if (yArg && yArg.re.length === x.length && x.length > 1) data = x.map((v, k) => v - yArg.re[k])
      else if (yArg) m = yArg.re[0]
      const alpha = nameValue(args, 'alpha') ? toNum(nameValue(args, 'alpha')!) : 0.05
      const tail = nameValue(args, 'tail') ? toStr(nameValue(args, 'tail')!).toLowerCase() : 'both'
      const n = data.length
      const mean = data.reduce((s, v) => s + v, 0) / n
      const sd = Math.sqrt(data.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1))
      const se = sd / Math.sqrt(n)
      return testResult((mean - m) / se, n - 1, mean, se, alpha, tail, { sd: num(sd) }, nargout)
    },
    ttest2: (args, nargout) => {
      const x = T(args[0], 'ttest2').re.filter(v => !Number.isNaN(v))
      const y = T(args[1], 'ttest2').re.filter(v => !Number.isNaN(v))
      const alpha = nameValue(args, 'alpha') ? toNum(nameValue(args, 'alpha')!) : 0.05
      const tail = nameValue(args, 'tail') ? toStr(nameValue(args, 'tail')!).toLowerCase() : 'both'
      const unequal = nameValue(args, 'vartype') ? toStr(nameValue(args, 'vartype')!).toLowerCase() === 'unequal' : false
      const nx = x.length, ny = y.length
      const mx = x.reduce((s, v) => s + v, 0) / nx, my = y.reduce((s, v) => s + v, 0) / ny
      const vx = x.reduce((s, v) => s + (v - mx) ** 2, 0) / (nx - 1), vy = y.reduce((s, v) => s + (v - my) ** 2, 0) / (ny - 1)
      let se: number, df: number
      if (unequal) {
        se = Math.sqrt(vx / nx + vy / ny)
        df = (vx / nx + vy / ny) ** 2 / ((vx / nx) ** 2 / (nx - 1) + (vy / ny) ** 2 / (ny - 1))
      } else {
        const sp2 = ((nx - 1) * vx + (ny - 1) * vy) / (nx + ny - 2)
        se = Math.sqrt(sp2 * (1 / nx + 1 / ny))
        df = nx + ny - 2
      }
      return testResult((mx - my) / se, df, mx - my, se, alpha, tail, { sd: num(Math.sqrt(unequal ? vx : ((nx - 1) * vx + (ny - 1) * vy) / (nx + ny - 2))) }, nargout)
    },

    randsample: (args) => {
      // randsample(n, k) draws from 1:n; randsample(population, k, replace, weights)
      const popT = T(args[0], 'randsample')
      const pop = popT.re.length === 1 ? Array.from({ length: popT.re[0] }, (_, i) => i + 1) : [...popT.re]
      const k = toNum(args[1])
      const replace = args[2] ? toNum(args[2]) !== 0 : false
      const w = args[3] ? T(args[3], 'randsample').re : null
      const out: number[] = []
      if (w) {
        const total = w.reduce((s, x) => s + x, 0)
        for (let i = 0; i < k; i++) {
          let r = Math.random() * total, j = 0
          while (j < w.length - 1 && r >= w[j]) { r -= w[j]; j++ }
          out.push(pop[j])
        }
      } else if (replace) {
        for (let i = 0; i < k; i++) out.push(pop[Math.floor(Math.random() * pop.length)])
      } else {
        if (k > pop.length) throw new MError(`randsample: cannot take ${k} values without replacement from ${pop.length}. Pass true as the third input to allow repeats.`)
        const left = [...pop]
        for (let i = 0; i < k; i++) out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0])
      }
      // the result is population(indexes): a row population gives a row, like MATLAB
      return [popT.re.length > 1 && popT.rows === 1 ? rowVec(out) : colVec(out)]
    },
    datasample: (args) => {
      const data = T(args[0], 'datasample')
      const k = toNum(args[1])
      const noReplace = nameValue(args, 'replace') ? toNum(nameValue(args, 'replace')!) === 0 : false
      const left = [...data.re]
      const out: number[] = []
      for (let i = 0; i < k; i++) {
        if (noReplace) out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0])
        else out.push(data.re[Math.floor(Math.random() * data.re.length)])
      }
      return [data.rows === 1 ? rowVec(out) : colVec(out)]
    },
    randperm: (args) => {
      const n = toNum(args[0]), k = args[1] ? toNum(args[1]) : n
      const left = Array.from({ length: n }, (_, i) => i + 1)
      const out: number[] = []
      for (let i = 0; i < k; i++) out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0])
      return [rowVec(out)]
    },

    // sparse helpers (stored dense)
    spdiags: (args) => {
      const B = T(args[0], 'spdiags'), d = T(args[1], 'spdiags').re
      const m = toNum(args[2]), n = toNum(args[3])
      const re = new Array(m * n).fill(0)
      d.forEach((dk, k) => {
        for (let j = 0; j < n; j++) {
          const i = j - dk
          if (i < 0 || i >= m) continue
          const src = m >= n ? j : i
          if (src < B.rows) re[j * m + i] = B.re[k * B.rows + src]
        }
      })
      return [tensor(m, n, re)]
    },
    ilu: (args, nargout) => {
      // ILU(0): factors with the same nonzero pattern as A
      const A = T(args[0], 'ilu')
      const n = A.rows
      const a = (i: number, j: number) => A.re[j * n + i]
      const LU = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => a(i, j)))
      for (let i = 1; i < n; i++) {
        for (let k = 0; k < i; k++) {
          if (a(i, k) === 0 || LU[k][k] === 0) continue
          LU[i][k] /= LU[k][k]
          for (let j = k + 1; j < n; j++) if (a(i, j) !== 0) LU[i][j] -= LU[i][k] * LU[k][j]
        }
      }
      const L = new Array(n * n).fill(0), U = new Array(n * n).fill(0)
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (i > j) L[j * n + i] = LU[i][j]
        else { U[j * n + i] = LU[i][j]; if (i === j) L[j * n + i] = 1 }
      }
      return [tensor(n, n, L), tensor(n, n, U)].slice(0, Math.max(1, nargout))
    },
  }
}

export { bool }
