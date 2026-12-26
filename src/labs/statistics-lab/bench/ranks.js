// Tests for data that need not follow a bell curve: Shapiro–Wilk (is it normal?), the sign test,
// Wilcoxon's signed-rank test, Mann–Whitney and Kruskal–Wallis. They follow scipy's conventions, as
// inference.js does, and bench.test.js checks them against scipy. A p-value is exact, counted from every
// equally likely arrangement, when there are no ties and few enough values; otherwise it uses the
// normal curve with the tie and continuity corrections.
import { chisqCdf } from '../../spreadsheet-lab/engine/functions/distributions.js'
import { median, std, sum } from '../stats.js'
import { normCdf, normInv } from './distributions.js'

const SIGN = { 'two-sided': 'is not', less: 'is below', greater: 'is above' }
const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c }

/** Rank 1 for the smallest; equal values share the average of the ranks they cover. */
export function rankAll(xs) {
  const order = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), ranks = Array(xs.length)
  for (let i = 0; i < order.length;) {
    let j = i
    while (j < order.length && order[j][0] === order[i][0]) j++
    for (let k = i; k < j; k++) ranks[order[k][1]] = (i + 1 + j) / 2
    i = j
  }
  return ranks
}
/** The sum of t³ − t over each run of t equal values: how much ties shrink a rank sum's spread. */
function tieTerm(xs) {
  const counts = new Map()
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  return sum([...counts.values()].map(t => t ** 3 - t))
}
/** p from a list of ways to get 0, 1, 2 … when every way is equally likely. */
function pFromWays(ways, stat, alt) {
  const all = sum(ways), below = sum(ways.slice(0, stat + 1)) / all, above = sum(ways.slice(stat)) / all
  return alt === 'less' ? below : alt === 'greater' ? above : Math.min(1, 2 * Math.min(below, above))
}
function pFromNormal(stat, centre, se, alt) {
  const step = alt === 'greater' ? 0.5 : alt === 'less' ? -0.5 : 0.5 * Math.sign(stat - centre)
  const z = (stat - centre - step) / se
  return alt === 'greater' ? 1 - normCdf(z) : alt === 'less' ? normCdf(z) : Math.min(1, 2 * (1 - normCdf(Math.abs(z))))
}

/** ways[w] = how many of the 2ⁿ sign patterns give positive ranks adding to w. */
export function signedRankWays(n) {
  let ways = [1]
  for (let r = 1; r <= n; r++) {
    const next = Array(ways.length + r).fill(0)
    ways.forEach((c, w) => { next[w] += c; next[w + r] += c })
    ways = next
  }
  return ways
}
/** ways[u] = how many of the ways to deal n1 + n2 ranks into two groups give group 1 exactly u wins. */
export function rankSumWays(n1, n2) {
  // table[i][u]: choose i of the ranks seen so far; each chosen rank beats the unchosen ones below it.
  const table = Array.from({ length: n1 + 1 }, () => Array(n1 * n2 + 1).fill(0))
  table[0][0] = 1
  for (let seen = 0; seen < n1 + n2; seen++) {
    for (let i = Math.min(n1, seen + 1); i >= 1; i--) {
      const wins = seen - (i - 1)
      if (wins > n2) continue
      for (let u = n1 * n2; u >= wins; u--) table[i][u] += table[i - 1][u - wins]
    }
  }
  return table[n1]
}

/** Sign test: how many differences are above 0, against a fair coin (scipy.stats.binomtest). */
export function signTest(d, alt = 'two-sided') {
  const kept = d.filter(v => v !== 0), n = kept.length, k = kept.filter(v => v > 0).length
  return { n, k, p: pFromWays(Array.from({ length: n + 1 }, (_, i) => choose(n, i)), k, alt) }
}

/** Wilcoxon's signed-rank test on differences (scipy.stats.wilcoxon). */
export function signedRank(d, alt = 'two-sided') {
  const kept = d.filter(v => v !== 0), n = kept.length, sizes = kept.map(Math.abs), ranks = rankAll(sizes)
  const plus = sum(ranks.filter((_, i) => kept[i] > 0)), minus = sum(ranks) - plus, ties = tieTerm(sizes)
  const exact = n === d.length && ties === 0 && n <= 50
  const p = exact ? pFromWays(signedRankWays(n), plus, alt)
    : pFromNormal(plus, n * (n + 1) / 4, Math.sqrt((n * (n + 1) * (2 * n + 1) - ties / 2) / 24), alt)
  const sign = signTest(d, alt)
  return {
    title: 'Wilcoxon signed-rank test', h0: 'the differences are centred on 0', ha: `their centre ${SIGN[alt]} 0`, alt,
    statName: 'W', stat: alt === 'two-sided' ? Math.min(plus, minus) : plus, df: null, p, plus, minus, exact, sign,
    estimate: median(d), estimateName: 'median difference',
    rows: [['differences used', n], ['ranks of the positive differences, W⁺', plus], ['ranks of the negative differences, W⁻', minus], ['differences above 0', sign.k], ['p-value of the sign test', sign.p]],
    warnings: [
      ...(n < d.length ? [`${d.length - n} difference${d.length - n === 1 ? ' is' : 's are'} exactly 0, and left out.`] : []),
      ...(!exact && n < 20 ? ['Ties or zeros, with few pairs: this p-value uses the normal curve and is rough.'] : []),
      ...(exact && 2 / 2 ** n > 0.05 ? [`With ${n} differences the smallest possible two-sided p is ${+(2 / 2 ** n).toFixed(4)}, so this test can never reject at 5%.`] : []),
    ],
  }
}

/** Mann–Whitney U test for two independent groups (scipy.stats.mannwhitneyu). */
export function mannWhitney(xs, ys, alt = 'two-sided') {
  const all = [...xs, ...ys], n1 = xs.length, n2 = ys.length, N = n1 + n2, ranks = rankAll(all), ties = tieTerm(all)
  const R1 = sum(ranks.slice(0, n1)), U = R1 - n1 * (n1 + 1) / 2
  const exact = ties === 0 && (n1 <= 8 || n2 <= 8)
  const p = exact ? pFromWays(rankSumWays(n1, n2), U, alt)
    : pFromNormal(U, n1 * n2 / 2, Math.sqrt(n1 * n2 / 12 * (N + 1 - ties / (N * (N - 1)))), alt)
  return {
    title: 'Mann–Whitney U test', h0: 'both groups come from the same distribution',
    ha: alt === 'two-sided' ? 'one group tends to have larger values' : `group 1 tends to have ${alt === 'greater' ? 'larger' : 'smaller'} values`, alt,
    statName: 'U', stat: U, df: null, p, exact, R1, ranks,
    estimate: U / (n1 * n2), estimateName: 'share of pairs that group 1 wins',
    rows: [['n₁', n1], ['n₂', n2], ['median 1', median(xs)], ['median 2', median(ys)], ['rank sum of group 1', R1], ['pairs n₁ × n₂', n1 * n2]],
    warnings: !exact && ties > 0 && Math.min(n1, n2) < 8 ? ['Ties, with small groups: this p-value uses the normal curve and is rough.'] : [],
  }
}

/** Kruskal–Wallis test for two or more groups (scipy.stats.kruskal). groups: [{ name, values }]. */
export function kruskalWallis(groups) {
  const all = groups.flatMap(g => g.values), N = all.length, ranks = rankAll(all)
  let at = 0
  const parts = groups.map(g => { const R = sum(ranks.slice(at, at + g.values.length)); at += g.values.length; return { name: g.name, n: g.values.length, R, meanRank: R / g.values.length, median: median(g.values) } })
  const raw = 12 / (N * (N + 1)) * sum(parts.map(g => g.R ** 2 / g.n)) - 3 * (N + 1)
  const H = raw / (1 - tieTerm(all) / (N ** 3 - N)), df = groups.length - 1
  return {
    title: 'Kruskal–Wallis test', h0: 'all the groups come from the same distribution', ha: 'at least one group tends to have larger or smaller values', alt: 'greater',
    statName: 'H', stat: H, df, p: 1 - chisqCdf(H, df), parts, ranks,
    rows: parts.flatMap(g => [[`${g.name}: median`, g.median], [`${g.name}: average rank`, g.meanRank]]),
    warnings: groups.some(g => g.values.length < 5) ? ['A group has fewer than 5 values, so the chi-square curve is a rough guide.'] : [],
  }
}

const poly = (c, x) => c.reduceRight((acc, v) => acc * x + v, 0)
/** Shapiro–Wilk test of normality (scipy.stats.shapiro), by Royston's 1995 algorithm AS R94. 3 to 5,000 values. */
export function shapiroWilk(values) {
  const x = [...values].sort((a, b) => a - b), n = x.length, half = Math.floor(n / 2)
  let a
  if (n === 3) a = [Math.SQRT1_2]
  else {
    const m = Array.from({ length: half }, (_, i) => normInv((i + 1 - 0.375) / (n + 0.25)))
    const total = 2 * sum(m.map(v => v * v)), root = Math.sqrt(total), u = 1 / Math.sqrt(n)
    const a1 = poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], u) - m[0] / root
    if (n > 5) {
      const a2 = poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], u) - m[1] / root
      const f = Math.sqrt((total - 2 * m[0] ** 2 - 2 * m[1] ** 2) / (1 - 2 * a1 ** 2 - 2 * a2 ** 2))
      a = m.map((v, i) => (i === 0 ? a1 : i === 1 ? a2 : -v / f))
    } else {
      const f = Math.sqrt((total - 2 * m[0] ** 2) / (1 - 2 * a1 ** 2))
      a = m.map((v, i) => (i === 0 ? a1 : -v / f))
    }
  }
  const W = Math.min(1, sum(a.map((c, i) => c * (x[n - 1 - i] - x[i]))) ** 2 / (std(x, 0) ** 2 * n))
  let p
  if (n === 3) p = Math.max(0, 1.90985931710274 * (Math.asin(Math.sqrt(W)) - 1.0471975511966))
  else {
    let y = Math.log(1 - W), mu, sd
    if (n <= 11) {
      const g = poly([-2.273, 0.459], n)
      y = y >= g ? Infinity : -Math.log(g - y)
      mu = poly([0.544, -0.39978, 0.025054, -6.714e-4], n); sd = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n))
    } else {
      const l = Math.log(n)
      mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], l); sd = Math.exp(poly([-0.4803, -0.082676, 0.0030302], l))
    }
    p = W === 1 ? 1 : 1 - normCdf((y - mu) / sd)
  }
  return {
    title: 'Shapiro–Wilk test of normality', h0: 'the values come from a normal distribution', ha: 'the values do not come from a normal distribution', alt: 'less',
    statName: 'W', stat: W, df: null, p, rows: [['values', n], ['mean', sum(x) / n], ['median', median(x)]],
    warnings: n < 10 ? ['With few values this test misses all but the most extreme shapes: a large p is weak evidence of normality.'] : n > 300 ? ['With this many values even harmless bends give a tiny p. Look at the Q–Q plot too.'] : [],
  }
}
