// The Data Bench's tools, grouped as a statistics package groups them. A tool is
//   { id, group, label, blurb, sources?, fields, defaults(table), run(table, o), python(o), excel?(table, o) }
// run returns { kind, ...plain numbers } (stored with a pinned result, so JSON-safe) or { error }.
// python gives the code that computes the same thing on data.csv; excel the spreadsheet formulas,
// with the ranges the table has when pasted at A1. Fields:
//   num / cat / any: a column picker; nums: several numeric columns; level: a value of column o[of];
//   number, int, text, select (options), check, alt, conf, alpha.
import { boxStats, correlation, histogram, mean, median, modes, quantile, seeded, normal, skew, std, sum, variance } from '../stats.js'
import { DISTRIBUTIONS, distribution, normInv, probability } from './distributions.js'
import {
  anova, chiSquareGOF, chiSquareIndependence, correlationTest, oneProportion, oneSampleT, oneSampleTStats, oneSampleZ,
  pairedT, regression, sizeForMean, sizeForProportion, tukeyHSD, twoProportion, twoSampleT, twoSampleTStats,
} from './inference.js'
import { kruskalWallis, mannWhitney, shapiroWilk, signedRank } from './ranks.js'
import { logistic, twoWayAnova } from './models.js'
import { FILE, categoryColumns, col, groupColumns, completeRows, crosstab, groups, isNumeric, levels, numbers, numericColumns, values } from './table.js'

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────
const head = (...imports) => [...new Set(['import pandas as pd', ...imports])].join('\n') + `\n\ndf = pd.read_csv('${FILE}')\n`
const q = s => JSON.stringify(String(s))
const pyNum = v => (Number.isFinite(v) ? String(v) : 'None')
const ALT_SM = { 'two-sided': 'two-sided', less: 'smaller', greater: 'larger' }
const letter = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26) } return s }
/** The cell range of a column once the table is pasted at A1 (header in row 1). */
export const range = (table, name) => { const i = table.columns.indexOf(name), L = letter(i); return `${L}2:${L}${table.rows.length + 1}` }
/** A group's value in a formula: a number as a number, text in quotes. */
const lit = (t, column, level) => (isNumeric(t, column) ? level : `"${level}"`)
const parseList = text => String(text ?? '').split(/[\s,;]+/).filter(Boolean).map(Number)
const parseGrid = text => String(text ?? '').trim().split(/\n+/).map(parseList).filter(r => r.length)
/** A formula name that statsmodels' formula language accepts for any column name. */
const term = name => (/^[A-Za-z_]\w*$/.test(name) ? name : `Q(${q(name)})`)
const need = (cond, message) => { if (!cond) throw new Error(message) }
const first = (list, i = 0) => list[Math.min(i, list.length - 1)] ?? ''

const ALT = { key: 'alt', label: 'Alternative hypothesis', type: 'alt' }
const CONF = { key: 'conf', label: 'Confidence level', type: 'conf' }

function describeNumbers(xs) {
  const b = boxStats(xs)
  return {
    count: xs.length, mean: mean(xs), std: std(xs), min: b.min, q1: b.q1, median: b.median, q3: b.q3, max: b.max,
    var: variance(xs), range: b.max - b.min, iqr: b.iqr, skew: skew(xs), se: std(xs) / Math.sqrt(xs.length), mode: modes(xs).length <= 3 ? modes(xs).join(', ') : 'several',
  }
}
export const SUMMARY_STATS = [['count', 'count'], ['mean', 'mean'], ['std', 'std (s)'], ['min', 'min'], ['q1', '25%'], ['median', '50% (median)'], ['q3', '75%'], ['max', 'max'], ['var', 'variance'], ['range', 'range'], ['iqr', 'IQR'], ['skew', 'skew'], ['se', 'standard error'], ['mode', 'mode']]

// ── The tools ────────────────────────────────────────────────────────────────────────────────
export const GROUPS = ['Describe', 'Graph', 'Distributions', 'Tests', 'Regression', 'Simulate and plan']

export const TOOLS = [
  // Describe ───────────────────────────────────────────────────────────────────────────────────
  {
    id: 'summary', group: 'Describe', label: 'Summary statistics',
    blurb: 'Count, mean, standard deviation, five-number summary, variance, IQR, skew: for any columns, and by group.',
    fields: [{ key: 'cols', label: 'Columns', type: 'nums' }, { key: 'by', label: 'Split by (optional)', type: 'cat', optional: true }],
    defaults: t => ({ cols: numericColumns(t).slice(0, 3), by: '' }),
    run(t, o) {
      need(o.cols?.length, 'Pick at least one numeric column.')
      const rows = []
      for (const c of o.cols) {
        if (o.by) for (const g of groups(t, c, o.by)) { if (g.values.length) rows.push({ label: `${c} · ${o.by} = ${g.name}`, stats: describeNumbers(g.values) }) }
        else { const xs = numbers(t, c); need(xs.length, `${c} has no numbers.`); rows.push({ label: c, stats: describeNumbers(xs) }) }
      }
      return { kind: 'summary', rows }
    },
    python: o => o.by
      ? `${head()}\n# describe() gives count, mean, std, min, quartiles and max for each group\nprint(df.groupby(${q(o.by)})[${JSON.stringify(o.cols)}].describe().T)\n\n# more statistics: pick them by name\nprint(df.groupby(${q(o.by)})[${JSON.stringify(o.cols)}].agg(['mean', 'median', 'std', 'var', 'skew']))`
      : `${head()}\n# describe() gives count, mean, std (sample, ddof=1), min, quartiles and max\nprint(df[${JSON.stringify(o.cols)}].describe())\n\n# more statistics: pick them by name\nprint(df[${JSON.stringify(o.cols)}].agg(['mean', 'median', 'std', 'var', 'skew']))\nprint('IQR:', (df[${JSON.stringify(o.cols)}].quantile(0.75) - df[${JSON.stringify(o.cols)}].quantile(0.25)).to_dict())`,
    excel: (t, o) => { const r = range(t, o.cols[0]); return [['count', `=COUNT(${r})`], ['mean', `=AVERAGE(${r})`], ['median', `=MEDIAN(${r})`], ['sample standard deviation', `=STDEV.S(${r})`], ['sample variance', `=VAR.S(${r})`], ['first quartile', `=QUARTILE.INC(${r}, 1)`], ['third quartile', `=QUARTILE.INC(${r}, 3)`], ['min / max', `=MIN(${r})  =MAX(${r})`], ['skew', `=SKEW(${r})`], ['standard error', `=STDEV.S(${r})/SQRT(COUNT(${r}))`]] },
  },
  {
    id: 'frequency', group: 'Describe', label: 'Frequency table',
    blurb: 'Counts, relative and cumulative frequencies of one column; with a second column, the two-way table.',
    fields: [{ key: 'col', label: 'Column', type: 'any' }, { key: 'col2', label: 'Against (optional)', type: 'cat', optional: true }, { key: 'bins', label: 'Bins (numbers with many values)', type: 'int', min: 2, max: 40 }],
    defaults: t => ({ col: first(categoryColumns(t)) || t.columns[0], col2: '', bins: 6 }),
    run(t, o) {
      if (o.col2) {
        const ct = crosstab(t, o.col, o.col2)
        need(ct.rowLevels.length > 1 && ct.colLevels.length > 1, 'Both columns need at least two values.')
        return { kind: 'crosstab', rowName: o.col, colName: o.col2, ...ct }
      }
      const numeric = isNumeric(t, o.col) && levels(t, o.col).length > 12
      let labels, counts
      if (numeric) {
        const xs = numbers(t, o.col), h = histogram(xs, Math.max(2, o.bins | 0))
        labels = h.counts.map((_, i) => `${+h.edges[i].toFixed(3)} – ${+h.edges[i + 1].toFixed(3)}`); counts = h.counts
      } else {
        labels = levels(t, o.col); const vs = values(t, o.col); counts = labels.map(l => vs.filter(v => v === l).length)
      }
      return { kind: 'frequency', name: o.col, binned: numeric, labels, counts, total: sum(counts) }
    },
    python: o => o.col2
      ? `${head()}\n# counts of each pair, with totals\nprint(pd.crosstab(${col(o.col)}, ${col(o.col2)}, margins=True))\n\n# each row as proportions of its total\nprint(pd.crosstab(${col(o.col)}, ${col(o.col2)}, normalize='index').round(3))`
      : `${head()}\ncounts = ${col(o.col)}.value_counts().sort_index()   # for a numeric column with many values: pd.cut(${col(o.col)}, bins=${o.bins}).value_counts().sort_index()\ntable = pd.DataFrame({'count': counts, 'relative': counts / counts.sum()})\ntable['cumulative'] = table['relative'].cumsum()\nprint(table)`,
    excel: (t, o) => [['count of one value', `=COUNTIF(${range(t, o.col)}, "value")`], ['relative frequency', `=COUNTIF(${range(t, o.col)}, "value")/COUNTA(${range(t, o.col)})`], ...(o.col2 ? [['count of a pair', `=COUNTIFS(${range(t, o.col)}, "a", ${range(t, o.col2)}, "b")`]] : [])],
  },
  {
    id: 'corrmatrix', group: 'Describe', label: 'Correlation matrix',
    blurb: "Pearson's r for every pair of numeric columns, shaded by strength.",
    fields: [{ key: 'cols', label: 'Columns', type: 'nums' }],
    defaults: t => ({ cols: numericColumns(t).slice(0, 5) }),
    run(t, o) {
      need(o.cols?.length >= 2, 'Pick two or more numeric columns.')
      const rows = completeRows(t, o.cols), cols = o.cols.map((_, j) => rows.map(r => r[j]))
      return { kind: 'matrix', names: o.cols, r: cols.map(a => cols.map(b => correlation(a, b))), n: rows.length }
    },
    python: o => `${head()}\nprint(df[${JSON.stringify(o.cols)}].corr().round(3))`,
    excel: (t, o) => [['r for one pair', `=CORREL(${range(t, o.cols[0])}, ${range(t, o.cols[1] ?? o.cols[0])})`]],
  },
  {
    id: 'position', group: 'Describe', label: 'z-scores and percentiles',
    blurb: "Where a value stands: its z-score and percentile rank, and the value at any percentile.",
    fields: [{ key: 'col', label: 'Column', type: 'num' }, { key: 'x', label: 'A value', type: 'number' }, { key: 'p', label: 'A percentile (0 to 100)', type: 'number', min: 0, max: 100 }],
    defaults: t => { const c = first(numericColumns(t)); const xs = c ? numbers(t, c) : [0]; return { col: c, x: +median(xs).toFixed(2), p: 90 } },
    run(t, o) {
      const xs = numbers(t, o.col); need(xs.length > 1, 'Pick a numeric column with two or more values.')
      need(Number.isFinite(o.x) && o.p >= 0 && o.p <= 100, 'Give a value, and a percentile from 0 to 100.')
      return { kind: 'position', name: o.col, values: xs, x: o.x, z: (o.x - mean(xs)) / std(xs), rank: xs.filter(v => v <= o.x).length / xs.length, p: o.p, atP: quantile(xs, o.p / 100), mean: mean(xs), sd: std(xs) }
    },
    python: o => `${head()}\nx = ${col(o.col)}\nz = (${o.x} - x.mean()) / x.std()          # z-score: how many standard deviations from the mean\nrank = (x <= ${o.x}).mean()                  # share of values at or below it\nprint('z =', round(z, 3), ' percentile rank =', round(100 * rank, 1))\nprint('${o.p}th percentile:', x.quantile(${o.p / 100}))\n\n# every value's z-score, as a new column\ndf['z_' + ${q(o.col)}] = (x - x.mean()) / x.std()`,
    excel: (t, o) => { const r = range(t, o.col); return [['z-score', `=STANDARDIZE(${o.x}, AVERAGE(${r}), STDEV.S(${r}))`], ['percentile rank', `=COUNTIF(${r}, "<=${o.x}")/COUNT(${r})`], [`${o.p}th percentile`, `=PERCENTILE.INC(${r}, ${o.p / 100})`]] },
  },

  // Graph ─────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'histogram', group: 'Graph', label: 'Histogram',
    blurb: 'The shape of one numeric column. Change the bins; lay a normal curve over it.',
    fields: [{ key: 'col', label: 'Column', type: 'num' }, { key: 'bins', label: 'Bins', type: 'int', min: 1, max: 60 }, { key: 'normal', label: 'Show the normal curve with this mean and sd', type: 'check' }, { key: 'density', label: 'Density scale (area 1)', type: 'check' }],
    defaults: t => ({ col: first(numericColumns(t)), bins: 10, normal: false, density: false }),
    run(t, o) { const xs = numbers(t, o.col); need(xs.length, 'Pick a numeric column.'); return { kind: 'chart', chart: 'hist', name: o.col, values: xs, bins: Math.max(1, o.bins | 0), normal: o.normal, density: o.density } },
    python: o => `${head('import matplotlib.pyplot as plt')}\nplt.hist(${col(o.col)}, bins=${o.bins}${o.density || o.normal ? ', density=True' : ''}, edgecolor='black')\n${o.normal ? `\nfrom scipy import stats\nimport numpy as np\nxs = np.linspace(${col(o.col)}.min(), ${col(o.col)}.max(), 200)\nplt.plot(xs, stats.norm.pdf(xs, ${col(o.col)}.mean(), ${col(o.col)}.std()))\n` : ''}plt.xlabel(${q(o.col)})\nplt.ylabel(${q(o.density || o.normal ? 'density' : 'count')})\nplt.title(${q(`Histogram of ${o.col}`)})\nplt.show()`,
    excel: (t, o) => [['counts per bin (type the upper bin edges in a column, then select it as bins)', `=FREQUENCY(${range(t, o.col)}, bins)`]],
  },
  {
    id: 'boxplot', group: 'Graph', label: 'Box plot',
    blurb: 'Five-number summaries side by side, outliers beyond 1.5 IQR marked. One column split by a group, or several columns.',
    fields: [{ key: 'cols', label: 'Columns', type: 'nums' }, { key: 'by', label: 'Split by (optional, uses the first column)', type: 'cat', optional: true }],
    defaults: t => ({ cols: numericColumns(t).slice(0, 1), by: first(groupColumns(t)) }),
    run(t, o) {
      need(o.cols?.length, 'Pick a numeric column.')
      const series = o.by ? groups(t, o.cols[0], o.by).filter(g => g.values.length) : o.cols.map(c => ({ name: c, values: numbers(t, c) }))
      need(series.every(s => s.values.length), 'A box needs numbers.')
      return { kind: 'chart', chart: 'box', name: o.by ? `${o.cols[0]} by ${o.by}` : o.cols.join(', '), series }
    },
    python: o => o.by
      ? `${head('import matplotlib.pyplot as plt')}\ndf.boxplot(column=${q(o.cols[0])}, by=${q(o.by)}, vert=False)\nplt.suptitle('')\nplt.title(${q(`${o.cols[0]} by ${o.by}`)})\nplt.show()`
      : `${head('import matplotlib.pyplot as plt')}\nplt.boxplot([${o.cols.map(c => `${col(c)}.dropna()`).join(', ')}], vert=False, labels=${JSON.stringify(o.cols)})\nplt.show()`,
    excel: (t, o) => [['quartiles for a box', `=QUARTILE.INC(${range(t, o.cols[0])}, 1)  =MEDIAN(${range(t, o.cols[0])})  =QUARTILE.INC(${range(t, o.cols[0])}, 3)`]],
  },
  {
    id: 'dotplot', group: 'Graph', label: 'Dot plot',
    blurb: 'Every value as a dot, stacked: small data sets, and groups compared on one axis.',
    fields: [{ key: 'col', label: 'Column', type: 'num' }, { key: 'by', label: 'Split by (optional)', type: 'cat', optional: true }],
    defaults: t => ({ col: first(numericColumns(t)), by: '' }),
    run(t, o) {
      const series = o.by ? groups(t, o.col, o.by).filter(g => g.values.length) : [{ name: o.col, values: numbers(t, o.col) }]
      need(series.length && series[0].values.length, 'Pick a numeric column.')
      return { kind: 'chart', chart: 'dots', name: o.col, series }
    },
    python: o => `${head('import matplotlib.pyplot as plt')}\n${o.by ? `for i, (name, part) in enumerate(df.groupby(${q(o.by)})):\n    plt.plot(part[${q(o.col)}], [i] * len(part), 'o', alpha=0.6, label=str(name))\nplt.legend()` : `plt.plot(${col(o.col)}, [0] * len(df), 'o', alpha=0.5)`}\nplt.xlabel(${q(o.col)})\nplt.yticks([])\nplt.show()`,
  },
  {
    id: 'scatter', group: 'Graph', label: 'Scatter plot',
    blurb: 'Two numeric columns, one dot per row; colour by a group, add the least-squares line.',
    fields: [{ key: 'x', label: 'x (horizontal)', type: 'num' }, { key: 'y', label: 'y (vertical)', type: 'num' }, { key: 'by', label: 'Colour by (optional)', type: 'cat', optional: true }, { key: 'fit', label: 'Least-squares line', type: 'check' }],
    defaults: t => { const n = numericColumns(t); return { x: first(n, 0), y: first(n, 1), by: '', fit: true } },
    run(t, o) {
      const ci = o.by ? t.columns.indexOf(o.by) : -1
      const xi = t.columns.indexOf(o.x), yi = t.columns.indexOf(o.y)
      const points = t.rows.filter(r => typeof r[xi] === 'number' && typeof r[yi] === 'number').map(r => [r[xi], r[yi], ci >= 0 ? String(r[ci]) : ''])
      need(points.length >= 2, 'The two columns need at least two rows with numbers in both.')
      return { kind: 'chart', chart: 'scatter', x: o.x, y: o.y, by: o.by, points, fit: o.fit, r: correlation(points.map(p => p[0]), points.map(p => p[1])) }
    },
    python: o => `${head('import matplotlib.pyplot as plt', ...(o.fit ? ['import numpy as np'] : []))}\n${o.by ? `for name, part in df.groupby(${q(o.by)}):\n    plt.scatter(part[${q(o.x)}], part[${q(o.y)}], label=str(name))\nplt.legend(title=${q(o.by)})` : `plt.scatter(${col(o.x)}, ${col(o.y)})`}\n${o.fit ? `\nslope, intercept = np.polyfit(${col(o.x)}, ${col(o.y)}, 1)\nxs = np.linspace(${col(o.x)}.min(), ${col(o.x)}.max(), 2)\nplt.plot(xs, intercept + slope * xs)\nprint('r =', ${col(o.x)}.corr(${col(o.y)}))\n` : ''}plt.xlabel(${q(o.x)})\nplt.ylabel(${q(o.y)})\nplt.show()`,
    excel: (t, o) => [['r', `=CORREL(${range(t, o.x)}, ${range(t, o.y)})`], ['slope', `=SLOPE(${range(t, o.y)}, ${range(t, o.x)})`], ['intercept', `=INTERCEPT(${range(t, o.y)}, ${range(t, o.x)})`]],
  },
  {
    id: 'bar', group: 'Graph', label: 'Bar chart',
    blurb: 'Counts of each category, or the mean of a numeric column in each.',
    fields: [{ key: 'cat', label: 'Categories', type: 'cat' }, { key: 'value', label: 'Bar height: mean of (optional; else counts)', type: 'num', optional: true }],
    defaults: t => ({ cat: first(groupColumns(t)), value: '' }),
    run(t, o) {
      need(o.cat, 'Pick a category column.')
      const labels = levels(t, o.cat)
      const heights = o.value ? groups(t, o.value, o.cat).map(g => mean(g.values)) : labels.map(l => values(t, o.cat).filter(v => v === l).length)
      return { kind: 'chart', chart: 'bar', name: o.value ? `mean ${o.value} by ${o.cat}` : `count by ${o.cat}`, labels, heights }
    },
    python: o => `${head('import matplotlib.pyplot as plt')}\n${o.value ? `heights = df.groupby(${q(o.cat)})[${q(o.value)}].mean()` : `heights = ${col(o.cat)}.value_counts().sort_index()`}\nplt.bar(heights.index.astype(str), heights.values)\nplt.ylabel(${q(o.value ? `mean ${o.value}` : 'count')})\nplt.show()`,
    excel: (t, o) => [[o.value ? 'mean of one category' : 'count of one category', o.value ? `=AVERAGEIF(${range(t, o.cat)}, "name", ${range(t, o.value)})` : `=COUNTIF(${range(t, o.cat)}, "name")`]],
  },
  {
    id: 'pie', group: 'Graph', label: 'Pie chart',
    blurb: 'Shares of a whole. Read the bar chart beside it: angles are harder to compare than lengths.',
    fields: [{ key: 'cat', label: 'Categories', type: 'cat' }],
    defaults: t => ({ cat: first(groupColumns(t)) }),
    run(t, o) { const labels = levels(t, o.cat), vs = values(t, o.cat); need(labels.length, 'Pick a category column.'); return { kind: 'chart', chart: 'pie', name: o.cat, labels, heights: labels.map(l => vs.filter(v => v === l).length) } },
    python: o => `${head('import matplotlib.pyplot as plt')}\ncounts = ${col(o.cat)}.value_counts().sort_index()\nplt.pie(counts.values, labels=counts.index.astype(str), autopct='%1.1f%%')\nplt.show()`,
  },
  {
    id: 'line', group: 'Graph', label: 'Line chart',
    blurb: 'A value over an ordered x, such as time: the rows sorted by x and joined.',
    fields: [{ key: 'x', label: 'x (ordered)', type: 'num' }, { key: 'y', label: 'y', type: 'num' }],
    defaults: t => { const n = numericColumns(t); return { x: first(n, 0), y: first(n, 1) } },
    run(t, o) { const pts = completeRows(t, [o.x, o.y]).sort((a, b) => a[0] - b[0]); need(pts.length >= 2, 'Two numeric columns with at least two rows.'); return { kind: 'chart', chart: 'line', x: o.x, y: o.y, points: pts } },
    python: o => `${head('import matplotlib.pyplot as plt')}\nordered = df.sort_values(${q(o.x)})\nplt.plot(ordered[${q(o.x)}], ordered[${q(o.y)}], marker='o')\nplt.xlabel(${q(o.x)})\nplt.ylabel(${q(o.y)})\nplt.show()`,
  },
  {
    id: 'qq', group: 'Graph', label: 'Normal Q–Q plot',
    blurb: 'Is it close to normal? The sorted values against normal quantiles: a straight line means yes.',
    fields: [{ key: 'col', label: 'Column', type: 'num' }],
    defaults: t => ({ col: first(numericColumns(t)) }),
    run(t, o) {
      const xs = [...numbers(t, o.col)].sort((a, b) => a - b), n = xs.length
      need(n >= 3, 'A Q–Q plot needs three or more numbers.')
      // scipy.stats.probplot's positions (Filliben's estimate).
      const m = xs.map((_, i) => (i === 0 ? 1 - 0.5 ** (1 / n) : i === n - 1 ? 0.5 ** (1 / n) : (i + 1 - 0.3175) / (n + 0.365)))
      const theory = m.map(normInv)
      return { kind: 'chart', chart: 'qq', name: o.col, points: xs.map((x, i) => [theory[i], x]), mean: mean(xs), sd: std(xs) }
    },
    python: o => `${head('import matplotlib.pyplot as plt', 'from scipy import stats')}\nstats.probplot(${col(o.col)}.dropna(), dist='norm', plot=plt)\nplt.show()`,
  },

  // Distributions ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'distribution', group: 'Distributions', label: 'Probability calculator',
    blurb: 'Normal, t, chi-square, F, binomial, Poisson, uniform: the area for any region, or the value that cuts off an area. Drag the cutoff.',
    fields: [], // drawn by its own panel: the parameters depend on the distribution
    defaults: () => ({ dist: 'normal', params: { mu: 0, sigma: 1 }, mode: 'prob', region: 'below', a: 1.96, b: 2, area: 0.95, side: 'middle' }),
    run(t, o) {
      const d = distribution(o.dist, o.params)
      need(d, 'One of the parameters is out of range.')
      if (o.mode === 'value') {
        need(o.area > 0 && o.area < 1, 'The area is a probability between 0 and 1.')
        const cut = o.side === 'below' ? [d.inv(o.area)] : o.side === 'above' ? [d.inv(1 - o.area)] : [d.inv((1 - o.area) / 2), d.inv((1 + o.area) / 2)]
        const region = o.side === 'below' ? 'below' : o.side === 'above' ? 'above' : 'between'
        return { kind: 'dist', dist: o.dist, params: o.params, mode: 'value', side: o.side, area: o.area, cut, region, a: cut[0], b: cut[1] ?? cut[0], p: probability(d, region, cut[0], cut[1] ?? cut[0]) }
      }
      need(Number.isFinite(o.a) && (o.region === 'below' || o.region === 'above' || Number.isFinite(o.b)), 'Give the cutoff values.')
      return { kind: 'dist', dist: o.dist, params: o.params, mode: 'prob', region: o.region, a: o.a, b: o.b, p: probability(d, o.region, o.a, o.b) }
    },
    python(o) {
      const f = DISTRIBUTIONS[o.dist].scipy(o.params), discrete = DISTRIBUTIONS[o.dist].discrete
      const lines = [`from scipy import stats\n`, `d = ${f}`]
      if (o.mode === 'value') {
        if (o.side === 'below') lines.push(`print(d.ppf(${o.area}))          # the value with ${o.area} of the area below it`)
        else if (o.side === 'above') lines.push(`print(d.isf(${o.area}))          # the value with ${o.area} of the area above it`)
        else lines.push(`print(d.interval(${o.area}))     # the middle ${o.area} of the area: (low, high)`)
      } else if (o.region === 'below') lines.push(`print(d.cdf(${o.a}))          # P(X ≤ ${o.a})`)
      else if (o.region === 'above') lines.push(discrete ? `print(d.sf(${o.a} - 1))      # P(X ≥ ${o.a}): sf(k) is P(X > k)` : `print(d.sf(${o.a}))           # P(X > ${o.a}) = 1 − cdf`)
      else if (o.region === 'between') lines.push(discrete ? `print(d.cdf(${Math.max(o.a, o.b)}) - d.cdf(${Math.min(o.a, o.b)} - 1))   # P(${Math.min(o.a, o.b)} ≤ X ≤ ${Math.max(o.a, o.b)})` : `print(d.cdf(${Math.max(o.a, o.b)}) - d.cdf(${Math.min(o.a, o.b)}))`)
      else lines.push(discrete ? `print(1 - (d.cdf(${Math.max(o.a, o.b)}) - d.cdf(${Math.min(o.a, o.b)} - 1)))` : `print(1 - (d.cdf(${Math.max(o.a, o.b)}) - d.cdf(${Math.min(o.a, o.b)})))`)
      if (discrete && o.mode !== 'value') lines.push(`print(d.pmf(${o.a}))          # P(X = ${o.a})`)
      lines.push(`print(d.mean(), d.std())`)
      return lines.join('\n')
    },
    excel(t, o) {
      const p = o.params, x = o.a
      const map = {
        normal: [`=NORM.DIST(${x}, ${p.mu}, ${p.sigma}, TRUE)`, `=NORM.INV(${o.area}, ${p.mu}, ${p.sigma})`],
        t: [`=T.DIST(${x}, ${p.df}, TRUE)`, `=T.INV(${o.area}, ${p.df})`],
        chi2: [`=CHISQ.DIST(${x}, ${p.k}, TRUE)`, `=CHISQ.INV.RT(${(1 - o.area).toFixed(4)}, ${p.k})`],
        f: [`=F.DIST(${x}, ${p.d1}, ${p.d2}, TRUE)`, `=F.DIST.RT(${x}, ${p.d1}, ${p.d2})   (the area above)`],
        binomial: [`=BINOM.DIST(${x}, ${Math.round(p.n)}, ${p.p}, TRUE)`, `=BINOM.DIST(${x}, ${Math.round(p.n)}, ${p.p}, FALSE)   (P(X = ${x}))`],
        poisson: [`=POISSON.DIST(${x}, ${p.lambda}, TRUE)`, `=POISSON.DIST(${x}, ${p.lambda}, FALSE)   (P(X = ${x}))`],
        uniform: [`=(${x} - ${p.a})/(${p.b} - ${p.a})`, `=${p.a} + ${o.area}*(${p.b} - ${p.a})`],
      }[o.dist]
      return [[`P(X ≤ ${x})`, map[0]], ['the other function', map[1]]]
    },
  },

  // Tests ─────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'one-mean', group: 'Tests', label: 'One mean: t test and interval',
    blurb: 'Is the mean different from a claimed value? A t test and t interval, from the data or from n, x̄ and s. Give σ for a z test.',
    sources: ['data', 'summary'],
    fields: [
      { key: 'col', label: 'Column', type: 'num', source: 'data' },
      { key: 'n', label: 'n', type: 'int', min: 2, source: 'summary' }, { key: 'mean', label: 'sample mean x̄', type: 'number', source: 'summary' }, { key: 'sd', label: 'sample sd s', type: 'number', min: 0, source: 'summary' },
      { key: 'mu0', label: 'Claimed mean μ₀', type: 'number' }, { key: 'sigma', label: 'Known σ (optional: makes it a z test)', type: 'number', optional: true }, ALT, CONF,
    ],
    defaults: t => { const c = first(numericColumns(t)); const xs = c ? numbers(t, c) : [0, 1]; return { source: 'data', col: c, n: 30, mean: 52.4, sd: 6.1, mu0: Number(mean(xs).toPrecision(1)), sigma: '', alt: 'two-sided', conf: 0.95 } },
    run(t, o) {
      const s = o.source === 'summary' ? { n: o.n, mean: o.mean, sd: o.sd } : (() => { const xs = numbers(t, o.col); need(xs.length >= 2, 'Pick a numeric column with two or more values.'); return { n: xs.length, mean: mean(xs), sd: std(xs) } })()
      need(s.n >= 2 && Number.isFinite(s.mean) && s.sd > 0 && Number.isFinite(o.mu0), 'Fill in n (2 or more), x̄, s (above 0) and μ₀.')
      if (Number.isFinite(o.sigma) && o.sigma > 0) return { kind: 'test', ...oneSampleZ(s.mean, o.sigma, s.n, o.mu0, o.alt, o.conf) }
      return { kind: 'test', ...oneSampleTStats(s, o.mu0, o.alt, o.conf) }
    },
    python(o) {
      const z = Number.isFinite(o.sigma) && o.sigma > 0
      if (o.source === 'summary') return z
        ? `from scipy import stats\nimport math\n\nn, xbar, sigma, mu0 = ${o.n}, ${o.mean}, ${o.sigma}, ${o.mu0}\nse = sigma / math.sqrt(n)\nz = (xbar - mu0) / se\np = ${o.alt === 'two-sided' ? '2 * stats.norm.sf(abs(z))' : o.alt === 'less' ? 'stats.norm.cdf(z)' : 'stats.norm.sf(z)'}\nprint('z =', z, ' p =', p)\nprint('${o.conf * 100}% interval:', stats.norm.interval(${o.conf}, loc=xbar, scale=se))`
        : `from scipy import stats\nimport math\n\nn, xbar, s, mu0 = ${o.n}, ${o.mean}, ${o.sd}, ${o.mu0}\nse = s / math.sqrt(n)\nt = (xbar - mu0) / se\np = ${o.alt === 'two-sided' ? '2 * stats.t.sf(abs(t), df=n - 1)' : o.alt === 'less' ? 'stats.t.cdf(t, df=n - 1)' : 'stats.t.sf(t, df=n - 1)'}\nprint('t =', t, ' df =', n - 1, ' p =', p)\nprint('${o.conf * 100}% interval:', stats.t.interval(${o.conf}, df=n - 1, loc=xbar, scale=se))`
      return z
        ? `${head('from statsmodels.stats.weightstats import ztest')}\n# ztest estimates σ from the data; with σ known, compute z yourself:\nimport math\nfrom scipy import stats\nx = ${col(o.col)}.dropna()\nz = (x.mean() - ${o.mu0}) / (${o.sigma} / math.sqrt(len(x)))\nprint('z =', z, ' p =', ${o.alt === 'two-sided' ? '2 * stats.norm.sf(abs(z))' : o.alt === 'less' ? 'stats.norm.cdf(z)' : 'stats.norm.sf(z)'})`
        : `${head('from scipy import stats')}\nresult = stats.ttest_1samp(${col(o.col)}.dropna(), popmean=${o.mu0}, alternative=${q(o.alt)})\nprint(result)                                   # t statistic, p-value, df\nprint(result.confidence_interval(${o.conf}))   # the t interval for μ`
    },
    excel: (t, o) => o.source === 'summary' ? [['t', `=(${o.mean} - ${o.mu0})/(${o.sd}/SQRT(${o.n}))`], ['two-sided p', `=T.DIST.2T(ABS(t), ${o.n - 1})`], ['margin of error', `=CONFIDENCE.T(${+(1 - o.conf).toFixed(4)}, ${o.sd}, ${o.n})`]]
      : [['t', `=(AVERAGE(${range(t, o.col)}) - ${o.mu0})/(STDEV.S(${range(t, o.col)})/SQRT(COUNT(${range(t, o.col)})))`], ['two-sided p', `=T.DIST.2T(ABS(t), COUNT(${range(t, o.col)}) - 1)`], ['margin of error', `=CONFIDENCE.T(${+(1 - o.conf).toFixed(4)}, STDEV.S(${range(t, o.col)}), COUNT(${range(t, o.col)}))`]],
  },
  {
    id: 'one-prop', group: 'Tests', label: 'One proportion: z test and interval',
    blurb: 'Is a proportion different from a claimed p₀? From a category in the data, or from x successes in n.',
    sources: ['data', 'summary'],
    fields: [{ key: 'col', label: 'Column', type: 'cat', source: 'data' }, { key: 'level', label: 'Counts as a success', type: 'level', of: 'col', source: 'data' },
      { key: 'x', label: 'successes x', type: 'int', min: 0, source: 'summary' }, { key: 'n', label: 'n', type: 'int', min: 1, source: 'summary' }, { key: 'p0', label: 'Claimed proportion p₀', type: 'number', min: 0, max: 1 }, ALT, CONF],
    defaults: t => { const c = first(groupColumns(t)); return { source: 'data', col: c, level: c ? first(levels(t, c)) : '', x: 58, n: 100, p0: 0.5, alt: 'two-sided', conf: 0.95 } },
    run(t, o) {
      let x = o.x, n = o.n
      if (o.source === 'data') { const vs = values(t, o.col); n = vs.length; x = vs.filter(v => v === o.level).length }
      need(n >= 1 && x >= 0 && x <= n && o.p0 > 0 && o.p0 < 1, 'Need 0 ≤ x ≤ n and p₀ between 0 and 1.')
      return { kind: 'test', ...oneProportion(x, n, o.p0, o.alt, o.conf) }
    },
    python: o => `${o.source === 'data' ? `${head('from statsmodels.stats.proportion import proportions_ztest, proportion_confint')}\nx = (${col(o.col)} == ${q(o.level)}).sum()\nn = ${col(o.col)}.notna().sum()` : `from statsmodels.stats.proportion import proportions_ztest, proportion_confint\n\nx, n = ${o.x}, ${o.n}`}\n# prop_var=p0 puts the claimed p₀ in the standard error, as the textbook test does\nz, p = proportions_ztest(x, n, value=${o.p0}, alternative=${q(ALT_SM[o.alt])}, prop_var=${o.p0})\nprint('z =', z, ' p =', p)\nprint('${o.conf * 100}% interval:', proportion_confint(x, n, alpha=${+(1 - o.conf).toFixed(4)}, method='normal'))`,
    excel: (t, o) => [['p̂', o.source === 'data' ? `=COUNTIF(${range(t, o.col)}, "${o.level}")/COUNTA(${range(t, o.col)})` : `=${o.x}/${o.n}`], ['z', `=(p̂ - ${o.p0})/SQRT(${o.p0}*(1 - ${o.p0})/n)`], ['two-sided p', '=2*(1 - NORM.S.DIST(ABS(z), TRUE))']],
  },
  {
    id: 'two-means', group: 'Tests', label: 'Two means: two-sample t test',
    blurb: "Do two independent groups differ on average? Welch's test (no equal-variance assumption) or pooled.",
    sources: ['data', 'summary'],
    fields: [
      { key: 'col', label: 'Numeric column', type: 'num', source: 'data' }, { key: 'by', label: 'Group column', type: 'cat', source: 'data' },
      { key: 'g1', label: 'Group 1', type: 'level', of: 'by', source: 'data' }, { key: 'g2', label: 'Group 2', type: 'level', of: 'by', source: 'data' },
      { key: 'n1', label: 'n₁', type: 'int', min: 2, source: 'summary' }, { key: 'm1', label: 'x̄₁', type: 'number', source: 'summary' }, { key: 's1', label: 's₁', type: 'number', min: 0, source: 'summary' },
      { key: 'n2', label: 'n₂', type: 'int', min: 2, source: 'summary' }, { key: 'm2', label: 'x̄₂', type: 'number', source: 'summary' }, { key: 's2', label: 's₂', type: 'number', min: 0, source: 'summary' },
      { key: 'pooled', label: 'Assume equal variances (pooled)', type: 'check' }, ALT, CONF,
    ],
    defaults: t => { const by = first(groupColumns(t)); const lv = by ? levels(t, by) : []; return { source: 'data', col: first(numericColumns(t)), by, g1: first(lv, 0), g2: first(lv, 1), n1: 25, m1: 31.2, s1: 4.8, n2: 22, m2: 28.6, s2: 5.5, pooled: false, alt: 'two-sided', conf: 0.95 } },
    run(t, o) {
      const opts = { equalVar: o.pooled, alt: o.alt, conf: o.conf }
      if (o.source === 'summary') {
        need(o.n1 >= 2 && o.n2 >= 2 && o.s1 > 0 && o.s2 > 0, 'Fill in both groups: n of 2 or more, s above 0.')
        return { kind: 'test', ...twoSampleTStats({ n: o.n1, mean: o.m1, sd: o.s1 }, { n: o.n2, mean: o.m2, sd: o.s2 }, opts), groupNames: ['1', '2'] }
      }
      need(o.g1 !== o.g2, 'Pick two different groups.')
      const g = groups(t, o.col, o.by), a = g.find(x => x.name === o.g1)?.values ?? [], b = g.find(x => x.name === o.g2)?.values ?? []
      need(a.length >= 2 && b.length >= 2, 'Each group needs two or more numbers.')
      return { kind: 'test', ...twoSampleT(a, b, opts), groupNames: [o.g1, o.g2], samples: [a, b] }
    },
    python: o => o.source === 'summary'
      ? `from scipy import stats\n\nresult = stats.ttest_ind_from_stats(${o.m1}, ${o.s1}, ${o.n1}, ${o.m2}, ${o.s2}, ${o.n2}, equal_var=${o.pooled ? 'True' : 'False'}, alternative=${q(o.alt)})\nprint(result)`
      : `${head('from scipy import stats')}\ng1 = df.loc[${col(o.by)} == ${q(o.g1)}, ${q(o.col)}].dropna()\ng2 = df.loc[${col(o.by)} == ${q(o.g2)}, ${q(o.col)}].dropna()\n# equal_var=False is Welch's test; scipy's default is True (pooled), so say which you mean\nresult = stats.ttest_ind(g1, g2, equal_var=${o.pooled ? 'True' : 'False'}, alternative=${q(o.alt)})\nprint(result)\nprint(result.confidence_interval(${o.conf}))   # for μ₁ − μ₂`,
    excel: (t, o) => o.source === 'summary' ? [['t (Welch)', `=(${o.m1} - ${o.m2})/SQRT(${o.s1}^2/${o.n1} + ${o.s2}^2/${o.n2})`]]
      : [['two-sided p', `=T.TEST(FILTER(${range(t, o.col)}, ${range(t, o.by)}=${lit(t, o.by, o.g1)}), FILTER(${range(t, o.col)}, ${range(t, o.by)}=${lit(t, o.by, o.g2)}), 2, ${o.pooled ? 2 : 3})`], ['(type 3 is Welch, type 2 pooled, type 1 paired)', '']],
  },
  {
    id: 'paired', group: 'Tests', label: 'Paired t test',
    blurb: 'Two measurements on the same subjects, such as before and after: a t test on the differences.',
    fields: [{ key: 'a', label: 'First measurement (e.g. after)', type: 'num' }, { key: 'b', label: 'Second measurement (e.g. before)', type: 'num' }, ALT, CONF],
    defaults: t => { const n = numericColumns(t); return { a: first(n, 1), b: first(n, 0), alt: 'two-sided', conf: 0.95 } },
    run(t, o) {
      need(o.a !== o.b, 'Pick two different columns.')
      const rows = completeRows(t, [o.a, o.b]); need(rows.length >= 2, 'Need two or more rows with both measurements.')
      return { kind: 'test', ...pairedT(rows.map(r => r[0]), rows.map(r => r[1]), o.alt, o.conf), pairs: rows }
    },
    python: o => `${head('from scipy import stats')}\nboth = df[[${q(o.a)}, ${q(o.b)}]].dropna()\nresult = stats.ttest_rel(both[${q(o.a)}], both[${q(o.b)}], alternative=${q(o.alt)})\nprint(result)\nprint(result.confidence_interval(${o.conf}))   # for the mean difference\nprint('mean difference:', (both[${q(o.a)}] - both[${q(o.b)}]).mean())`,
    excel: (t, o) => [['two-sided p', `=T.TEST(${range(t, o.a)}, ${range(t, o.b)}, 2, 1)`]],
  },
  {
    id: 'two-props', group: 'Tests', label: 'Two proportions: z test',
    blurb: 'Do two groups have different success rates? Pooled z test, with the interval for p₁ − p₂.',
    sources: ['data', 'summary'],
    fields: [
      { key: 'by', label: 'Group column', type: 'cat', source: 'data' }, { key: 'g1', label: 'Group 1', type: 'level', of: 'by', source: 'data' }, { key: 'g2', label: 'Group 2', type: 'level', of: 'by', source: 'data' },
      { key: 'col', label: 'Outcome column', type: 'cat', source: 'data' }, { key: 'level', label: 'Counts as a success', type: 'level', of: 'col', source: 'data' },
      { key: 'x1', label: 'x₁', type: 'int', min: 0, source: 'summary' }, { key: 'n1', label: 'n₁', type: 'int', min: 1, source: 'summary' }, { key: 'x2', label: 'x₂', type: 'int', min: 0, source: 'summary' }, { key: 'n2', label: 'n₂', type: 'int', min: 1, source: 'summary' }, ALT, CONF,
    ],
    defaults: t => { const cats = groupColumns(t); const by = first(cats, 0), c = first(cats, 1); return { source: 'data', by, g1: by ? first(levels(t, by), 0) : '', g2: by ? first(levels(t, by), 1) : '', col: c, level: c ? first(levels(t, c), levels(t, c).length - 1) : '', x1: 45, n1: 120, x2: 30, n2: 110, alt: 'two-sided', conf: 0.95 } },
    run(t, o) {
      let { x1, n1, x2, n2 } = o
      if (o.source === 'data') {
        need(o.g1 !== o.g2 && o.by !== o.col, 'Pick two different groups, and an outcome column other than the group column.')
        const bi = t.columns.indexOf(o.by), ci = t.columns.indexOf(o.col)
        const part = g => t.rows.filter(r => String(r[bi]) === g && r[ci] !== null)
        const a = part(o.g1), b = part(o.g2)
        n1 = a.length; n2 = b.length; x1 = a.filter(r => String(r[ci]) === o.level).length; x2 = b.filter(r => String(r[ci]) === o.level).length
      }
      need(n1 >= 1 && n2 >= 1 && x1 <= n1 && x2 <= n2 && x1 + x2 > 0 && x1 + x2 < n1 + n2, 'Need 0 ≤ x ≤ n in each group, and some successes and some failures overall.')
      return { kind: 'test', ...twoProportion(x1, n1, x2, n2, o.alt, o.conf), groupNames: o.source === 'data' ? [o.g1, o.g2] : ['1', '2'] }
    },
    python: o => `${o.source === 'data' ? `${head('from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep')}\ng1 = df[${col(o.by)} == ${q(o.g1)}]\ng2 = df[${col(o.by)} == ${q(o.g2)}]\nx1, n1 = (g1[${q(o.col)}] == ${q(o.level)}).sum(), g1[${q(o.col)}].notna().sum()\nx2, n2 = (g2[${q(o.col)}] == ${q(o.level)}).sum(), g2[${q(o.col)}].notna().sum()` : `from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep\n\nx1, n1, x2, n2 = ${o.x1}, ${o.n1}, ${o.x2}, ${o.n2}`}\nz, p = proportions_ztest([x1, x2], [n1, n2], alternative=${q(ALT_SM[o.alt])})   # pooled p̂ in the test\nprint('z =', z, ' p =', p)\nprint('interval for p1 - p2:', confint_proportions_2indep(x1, n1, x2, n2, method='wald', alpha=${+(1 - o.conf).toFixed(4)}))`,
  },
  {
    id: 'gof', group: 'Tests', label: 'Chi-square goodness of fit',
    blurb: "Do the counts of one categorical variable match expected proportions? From a column, or typed counts.",
    sources: ['data', 'summary'],
    fields: [{ key: 'col', label: 'Column', type: 'cat', source: 'data' }, { key: 'observed', label: 'Observed counts', type: 'text', source: 'summary', placeholder: '48, 35, 15, 22' },
      { key: 'expected', label: 'Expected proportions or counts (empty: all equal)', type: 'text', optional: true, placeholder: '0.4, 0.3, 0.1, 0.2' }],
    defaults: t => ({ source: 'data', col: first(groupColumns(t)), observed: '48, 35, 15, 22', expected: '' }),
    run(t, o) {
      let labels, observed
      if (o.source === 'data') { labels = levels(t, o.col); const vs = values(t, o.col); observed = labels.map(l => vs.filter(v => v === l).length) }
      else { observed = parseList(o.observed); labels = observed.map((_, i) => `category ${i + 1}`) }
      need(observed.length >= 2 && observed.every(v => Number.isFinite(v) && v >= 0), 'Need two or more counts, none negative.')
      const exp = String(o.expected ?? '').trim() ? parseList(o.expected) : observed.map(() => 1)
      need(exp.length === observed.length && exp.every(v => v > 0), `Give ${observed.length} expected values, one per category, each above 0.`)
      return { kind: 'chi', ...chiSquareGOF(observed, exp), labels, observed }
    },
    python: o => `${o.source === 'data' ? `${head('from scipy import stats', 'import numpy as np')}\nobserved = ${col(o.col)}.value_counts().sort_index()\nprint(observed)` : `from scipy import stats\nimport numpy as np\n\nobserved = np.array([${parseList(o.observed).join(', ')}])`}\n${String(o.expected ?? '').trim() ? `expected = np.array([${parseList(o.expected).join(', ')}])\nexpected = expected / expected.sum() * observed.sum()   # proportions → counts\nprint(stats.chisquare(observed, f_exp=expected))` : 'print(stats.chisquare(observed))   # all categories equally likely'}`,
    excel: () => [['p-value (select the observed counts, then the expected counts)', '=CHISQ.TEST(observed, expected)'], ['or from χ²', '=CHISQ.DIST.RT(chi2, categories - 1)']],
  },
  {
    id: 'independence', group: 'Tests', label: 'Chi-square test of independence',
    blurb: 'Are two categorical variables related? The two-way table against the counts independence predicts.',
    sources: ['data', 'summary'],
    fields: [{ key: 'row', label: 'Rows', type: 'cat', source: 'data' }, { key: 'col', label: 'Columns', type: 'cat', source: 'data' },
      { key: 'grid', label: 'Counts, one row per line', type: 'grid', source: 'summary', placeholder: '30 20 10\n15 25 30' }],
    defaults: t => { const c = groupColumns(t); return { source: 'data', row: first(c, 0), col: first(c, 1), grid: '30 20 10\n15 25 30' } },
    run(t, o) {
      let ct
      if (o.source === 'data') { need(o.row !== o.col, 'Pick two different columns.'); ct = crosstab(t, o.row, o.col) }
      else { const g = parseGrid(o.grid); ct = { counts: g, rowLevels: g.map((_, i) => `row ${i + 1}`), colLevels: (g[0] ?? []).map((_, j) => `col ${j + 1}`) } }
      const g = ct.counts
      need(g.length >= 2 && g[0]?.length >= 2 && g.every(r => r.length === g[0].length && r.every(v => Number.isFinite(v) && v >= 0)), 'Need a table of at least 2 × 2 counts, every row the same length.')
      need(g.every(r => sum(r) > 0) && g[0].every((_, j) => sum(g.map(r => r[j])) > 0), 'Every row and column needs some counts.')
      return { kind: 'chi', ...chiSquareIndependence(g), table: g, rowLevels: ct.rowLevels, colLevels: ct.colLevels, rowName: o.row, colName: o.col }
    },
    python: o => `${o.source === 'data' ? `${head('from scipy import stats')}\ntable = pd.crosstab(${col(o.row)}, ${col(o.col)})\nprint(table)` : `from scipy import stats\n\ntable = ${JSON.stringify(parseGrid(o.grid))}`}\n# correction=False: no Yates correction (scipy applies one to 2 × 2 tables by default)\nresult = stats.chi2_contingency(table, correction=False)\nprint('chi2 =', result.statistic, ' df =', result.dof, ' p =', result.pvalue)\nprint(result.expected_freq)`,
    excel: () => [['p-value (select the table of counts, then the table of expected counts)', '=CHISQ.TEST(observed, expected)'], ['an expected count', '=row total * column total / grand total']],
  },
  {
    id: 'anova', group: 'Tests', label: 'One-way ANOVA and Tukey',
    blurb: "Do three or more group means differ? The F test and its table, then Tukey's HSD for which pairs differ.",
    fields: [{ key: 'col', label: 'Numeric column', type: 'num' }, { key: 'by', label: 'Group column', type: 'cat' }, { key: 'alpha', label: 'Significance level α', type: 'alpha' }],
    defaults: t => ({ col: first(numericColumns(t)), by: first(groupColumns(t)), alpha: 0.05 }),
    run(t, o) {
      need(o.col !== o.by, 'Pick a group column other than the numeric one.')
      const g = groups(t, o.col, o.by).filter(x => x.values.length)
      need(g.length >= 2 && g.every(x => x.values.length >= 2), 'Need two or more groups, each with two or more numbers.')
      need(g.reduce((a, x) => a + x.values.length, 0) > g.length, 'Need more observations than groups.')
      return { kind: 'anova', ...anova(g), tukey: tukeyHSD(g, o.alpha), alpha: o.alpha, name: o.col, by: o.by, samples: g }
    },
    python: o => `${head('from scipy import stats', 'import statsmodels.api as sm', 'from statsmodels.formula.api import ols', 'from statsmodels.stats.multicomp import pairwise_tukeyhsd')}\nparts = [g[${q(o.col)}].dropna() for _, g in df.groupby(${q(o.by)})]\nprint(stats.f_oneway(*parts))\n\n# the ANOVA table\nmodel = ols(${q(`${term(o.col)} ~ C(${term(o.by)})`)}, data=df).fit()\nprint(sm.stats.anova_lm(model, typ=2))\n\n# which pairs differ\nboth = df[[${q(o.col)}, ${q(o.by)}]].dropna()\nprint(pairwise_tukeyhsd(both[${q(o.col)}], both[${q(o.by)}], alpha=${o.alpha}))`,
    excel: () => [['p-value from F', '=F.DIST.RT(F, k - 1, N - k)'], ['(the full table: Data Analysis → Anova: Single Factor)', '']],
  },
  {
    id: 'two-way', group: 'Tests', label: 'Two-way ANOVA with interaction',
    blurb: 'Two causes at once: does each matter, and does the effect of one depend on the other?',
    fields: [{ key: 'col', label: 'Numeric column', type: 'num' }, { key: 'a', label: 'First group column', type: 'cat' }, { key: 'b', label: 'Second group column', type: 'cat' }],
    // Start with the first pair of columns whose every combination has two or more rows, if there is one.
    defaults: t => {
      const g = groupColumns(t), pairs = g.flatMap((a, i) => g.slice(i + 1).map(b => [a, b]))
      const full = ([a, b]) => crosstab(t, a, b).counts.flat().every(n => n >= 2)
      const [a = first(g, 0), b = first(g, 1)] = pairs.find(full) ?? []
      return { col: first(numericColumns(t).filter(c => c !== a && c !== b)), a, b }
    },
    run(t, o) {
      need(new Set([o.col, o.a, o.b]).size === 3, 'Pick a numeric column and two different group columns.')
      const at = [o.a, o.b, o.col].map(c => t.columns.indexOf(c))
      const rows = t.rows.map(r => at.map(i => r[i])).filter(r => r.every(v => v !== null) && typeof r[2] === 'number').map(([a, b, v]) => [String(a), String(b), v])
      const m = twoWayAnova(rows, [o.a, o.b])
      need(m, 'Every combination of the two groups needs a value, and some need two or more. To see one that works, load “Coffee cart days” and compare weekend with promo.')
      return { kind: 'twoway', ...m, name: o.col, by: [o.a, o.b] }
    },
    python: o => `${head('import statsmodels.api as sm', 'from statsmodels.formula.api import ols')}\nmodel = ols(${q(`${term(o.col)} ~ C(${term(o.a)}) * C(${term(o.b)})`)}, data=df).fit()   # * means both, and their interaction\nprint(sm.stats.anova_lm(model, typ=2))\nprint(df.groupby([${q(o.a)}, ${q(o.b)}])[${q(o.col)}].mean().unstack())       # the cell means`,
  },
  {
    id: 'shapiro', group: 'Tests', label: 'Shapiro–Wilk: is it normal?',
    blurb: 'Could these values have come from a bell curve? Read it beside the Q–Q plot, never on its own.',
    fields: [{ key: 'col', label: 'Column', type: 'num' }],
    defaults: t => ({ col: first(numericColumns(t)) }),
    run(t, o) {
      const xs = numbers(t, o.col)
      need(xs.length >= 3 && xs.length <= 5000, 'This test needs 3 to 5,000 numbers.')
      need(new Set(xs).size > 1, 'Every value is the same, so there is no shape to test.')
      return { kind: 'test', ...shapiroWilk(xs) }
    },
    python: o => `${head('from scipy import stats')}\nprint(stats.shapiro(${col(o.col)}.dropna()))`,
  },
  {
    id: 'signed-rank', group: 'Tests', label: 'Paired, no bell curve: Wilcoxon and sign test',
    blurb: 'Two measurements on the same subjects, compared by the ranks of the differences. One wild pair cannot take over.',
    fields: [{ key: 'a', label: 'First measurement (e.g. after)', type: 'num' }, { key: 'b', label: 'Second measurement (e.g. before)', type: 'num' }, ALT],
    defaults: t => { const n = numericColumns(t); return { a: first(n, 1), b: first(n, 0), alt: 'two-sided' } },
    run(t, o) {
      need(o.a !== o.b, 'Pick two different columns.')
      const d = completeRows(t, [o.a, o.b]).map(r => r[0] - r[1])
      need(d.some(v => v !== 0), 'Need rows with both measurements, and at least one difference that is not 0.')
      return { kind: 'test', ...signedRank(d, o.alt) }
    },
    python: o => `${head('from scipy import stats')}\nboth = df[[${q(o.a)}, ${q(o.b)}]].dropna()\nd = both[${q(o.a)}] - both[${q(o.b)}]\nd = d[d != 0]                      # a difference of 0 points neither way\nties = d.abs().duplicated().any()\n# with ties the exact count does not apply: use the normal curve, half a step inwards\nif ties or len(d) < len(both) or len(d) > 50:\n    print(stats.wilcoxon(d, alternative=${q(o.alt)}, method='approx', correction=True))\nelse:\n    print(stats.wilcoxon(d, alternative=${q(o.alt)}))\nprint('sign test:', stats.binomtest(int((d > 0).sum()), len(d), 0.5, alternative=${q(o.alt)}).pvalue)`,
  },
  {
    id: 'rank-sum', group: 'Tests', label: 'Two groups, no bell curve: Mann–Whitney',
    blurb: 'Does one group tend to have larger values? It uses only the order of the values, so an outlier counts no more than any other value.',
    fields: [{ key: 'col', label: 'Numeric column', type: 'num' }, { key: 'by', label: 'Group column', type: 'cat' }, { key: 'g1', label: 'Group 1', type: 'level', of: 'by' }, { key: 'g2', label: 'Group 2', type: 'level', of: 'by' }, ALT],
    defaults: t => { const by = first(groupColumns(t)), lv = by ? levels(t, by) : []; return { col: first(numericColumns(t)), by, g1: first(lv, 0), g2: first(lv, 1), alt: 'two-sided' } },
    run(t, o) {
      need(o.g1 !== o.g2, 'Pick two different groups.')
      const g = groups(t, o.col, o.by), a = g.find(x => x.name === o.g1)?.values ?? [], b = g.find(x => x.name === o.g2)?.values ?? []
      need(a.length && b.length, 'Each group needs at least one number.')
      need(new Set([...a, ...b]).size > 1, 'Every value is the same, so there is no order to compare.')
      return { kind: 'test', ...mannWhitney(a, b, o.alt) }
    },
    python: o => `${head('from scipy import stats')}\ng1 = df.loc[${col(o.by)} == ${q(o.g1)}, ${q(o.col)}].dropna()\ng2 = df.loc[${col(o.by)} == ${q(o.g2)}, ${q(o.col)}].dropna()\nresult = stats.mannwhitneyu(g1, g2, alternative=${q(o.alt)})\nprint(result)\nprint('share of pairs that group 1 wins:', result.statistic / (len(g1) * len(g2)))`,
  },
  {
    id: 'kruskal', group: 'Tests', label: 'Three or more groups, no bell curve: Kruskal–Wallis',
    blurb: 'One-way ANOVA done on ranks: does any group tend to have larger or smaller values?',
    fields: [{ key: 'col', label: 'Numeric column', type: 'num' }, { key: 'by', label: 'Group column', type: 'cat' }],
    defaults: t => ({ col: first(numericColumns(t)), by: first(groupColumns(t)) }),
    run(t, o) {
      need(o.col !== o.by, 'Pick a group column other than the numeric one.')
      const g = groups(t, o.col, o.by).filter(x => x.values.length)
      need(g.length >= 2, 'Need two or more groups with numbers.')
      need(new Set(g.flatMap(x => x.values)).size > 1, 'Every value is the same, so there is no order to compare.')
      return { kind: 'test', ...kruskalWallis(g) }
    },
    python: o => `${head('from scipy import stats')}\nparts = [g[${q(o.col)}].dropna() for _, g in df.groupby(${q(o.by)})]\nprint(stats.kruskal(*parts))\nprint(df[${q(o.col)}].rank().groupby(df[${q(o.by)}]).mean())   # the average rank in each group`,
  },
  {
    id: 'correlation', group: 'Tests', label: 'Correlation test',
    blurb: "Is there a linear relationship? Pearson's r, its t test, and an interval for ρ.",
    fields: [{ key: 'x', label: 'x', type: 'num' }, { key: 'y', label: 'y', type: 'num' }, ALT, CONF],
    defaults: t => { const n = numericColumns(t); return { x: first(n, 0), y: first(n, 1), alt: 'two-sided', conf: 0.95 } },
    run(t, o) { need(o.x !== o.y, 'Pick two different columns.'); const rows = completeRows(t, [o.x, o.y]); need(rows.length >= 4, 'Need four or more rows with both values.'); return { kind: 'test', ...correlationTest(rows.map(r => r[0]), rows.map(r => r[1]), o.alt, o.conf), points: rows, names: [o.x, o.y] } },
    python: o => `${head('from scipy import stats')}\nboth = df[[${q(o.x)}, ${q(o.y)}]].dropna()\nresult = stats.pearsonr(both[${q(o.x)}], both[${q(o.y)}], alternative=${q(o.alt)})\nprint(result)\nprint(result.confidence_interval(${o.conf}))`,
    excel: (t, o) => [['r', `=CORREL(${range(t, o.x)}, ${range(t, o.y)})`], ['t', '=r*SQRT(n - 2)/SQRT(1 - r^2)'], ['two-sided p', '=T.DIST.2T(ABS(t), n - 2)']],
  },

  // Regression ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'regression', group: 'Regression', label: 'Linear regression',
    blurb: 'Simple or multiple: the coefficients with t tests, R² and adjusted R², the F test, residuals, and intervals for a prediction.',
    fields: [{ key: 'y', label: 'Response y', type: 'num' }, { key: 'xs', label: 'Predictors x', type: 'nums' }, { key: 'at', label: 'Predict at (one value per predictor, optional)', type: 'text', optional: true, placeholder: '20' }, CONF],
    defaults: t => { const n = numericColumns(t); return { y: n[n.length - 1] ?? '', xs: n.slice(0, 1), at: '', conf: 0.95 } },
    run(t, o) {
      need(o.xs?.length && !o.xs.includes(o.y), 'Pick a response and one or more predictors other than it.')
      const rows = completeRows(t, [o.y, ...o.xs])
      need(rows.length > o.xs.length + 1, 'Need more complete rows than coefficients.')
      const m = regression(rows.map(r => r[0]), o.xs.map((_, j) => rows.map(r => r[j + 1])), o.xs, o.conf)
      need(m, 'The predictors are collinear (one is a combination of others), so the coefficients are not determined.')
      const at = parseList(o.at)
      const prediction = at.length === o.xs.length ? { at, ...m.predict(at) } : null
      const { predict, ...plain } = m
      return { kind: 'regression', ...plain, y: o.y, xs: o.xs, rows, prediction, atError: at.length && at.length !== o.xs.length ? `Give ${o.xs.length} value${o.xs.length > 1 ? 's' : ''}, one per predictor.` : null }
    },
    python: o => `${head('from statsmodels.formula.api import ols')}\nmodel = ols(${q(`${term(o.y)} ~ ${o.xs.map(term).join(' + ')}`)}, data=df).fit()\nprint(model.summary())     # coefficients, t tests, R², adjusted R², F\n${parseList(o.at).length === o.xs.length ? `\nnew = pd.DataFrame({${o.xs.map((x, i) => `${q(x)}: [${parseList(o.at)[i]}]`).join(', ')}})\n# mean_ci: interval for the mean response; obs_ci: prediction interval for one new case\nprint(model.get_prediction(new).summary_frame(alpha=${+(1 - o.conf).toFixed(4)}))\n` : ''}\n# residuals against fitted values: look for no pattern\nimport matplotlib.pyplot as plt\nplt.scatter(model.fittedvalues, model.resid)\nplt.axhline(0)\nplt.xlabel('fitted')\nplt.ylabel('residual')\nplt.show()`,
    excel: (t, o) => [['slope, intercept and their statistics', `=LINEST(${range(t, o.y)}, ${o.xs.length === 1 ? range(t, o.xs[0]) : '(predictor columns side by side)'}, TRUE, TRUE)`], ['R²', o.xs.length === 1 ? `=RSQ(${range(t, o.y)}, ${range(t, o.xs[0])})` : 'third row, first column of LINEST'], ...(o.xs.length === 1 ? [['a prediction', `=FORECAST.LINEAR(x, ${range(t, o.y)}, ${range(t, o.xs[0])})`]] : [])],
  },
  {
    id: 'logistic', group: 'Regression', label: 'Logistic regression (yes or no)',
    blurb: 'The chance of a yes/no outcome as one or more predictors change: coefficients, odds ratios and predicted chances.',
    fields: [{ key: 'y', label: 'Outcome column', type: 'cat' }, { key: 'level', label: 'Counts as “yes”', type: 'level', of: 'y' }, { key: 'xs', label: 'Predictors x', type: 'nums' }, CONF],
    defaults: t => { const g = groupColumns(t), y = g.find(c => levels(t, c).length === 2) ?? first(g); return { y, level: y ? first(levels(t, y), 1) : '', xs: numericColumns(t).filter(c => c !== y).slice(0, 1), conf: 0.95 } },
    run(t, o) {
      need(o.y && o.xs?.length && !o.xs.includes(o.y), 'Pick an outcome, and one or more predictors other than it.')
      const at = [o.y, ...o.xs].map(c => t.columns.indexOf(c))
      const rows = t.rows.map(r => at.map(i => r[i])).filter(r => r[0] !== null && r.slice(1).every(v => typeof v === 'number'))
      const y = rows.map(r => +(String(r[0]) === o.level))
      need(y.includes(1) && y.includes(0), 'The outcome needs rows with “yes” and rows without.')
      const m = logistic(y, o.xs.map((_, j) => rows.map(r => r[j + 1])), o.xs, o.conf)
      need(m, 'No finite answer: the predictors separate the two outcomes perfectly, or one predictor repeats another.')
      return { kind: 'logistic', ...m, name: `${o.y} = ${o.level}`, xs: o.xs, points: rows.map((r, i) => [r[1], y[i]]) }
    },
    python: o => `${head('import numpy as np', 'import statsmodels.api as sm')}\nrows = df[[${[o.y, ...o.xs].map(q).join(', ')}]].dropna()\nyes = (rows[${q(o.y)}].astype(str) == ${q(o.level)}).astype(int)\nmodel = sm.Logit(yes, sm.add_constant(rows[[${o.xs.map(q).join(', ')}]])).fit(disp=0)\nprint(model.summary())\nprint(np.exp(model.params))                       # odds ratios\nprint(np.exp(model.conf_int(${+(1 - o.conf).toFixed(4)})))              # and their intervals`,
  },

  // Simulate and plan ─────────────────────────────────────────────────────────────────────────
  {
    id: 'sampling', group: 'Simulate and plan', label: 'Sampling distribution',
    blurb: 'Draw many samples and plot their means or medians: the central limit theorem, standard error, and the bootstrap.',
    fields: [{ key: 'from', label: 'Draw samples from', type: 'select', options: [['column', 'a column, with replacement (bootstrap)'], ['normal', 'a normal population'], ['skewed', 'a right-skewed population'], ['uniform', 'a flat (uniform) population']] },
      { key: 'col', label: 'Column', type: 'num', when: o => o.from === 'column' }, { key: 'stat', label: 'Statistic', type: 'select', options: [['mean', 'mean'], ['median', 'median']] },
      { key: 'n', label: 'Sample size n', type: 'int', min: 1, max: 1000 }, { key: 'reps', label: 'How many samples', type: 'int', min: 10, max: 20000 }, { key: 'seed', label: 'Seed', type: 'int', min: 0 }],
    defaults: t => ({ from: 'skewed', col: first(numericColumns(t)), stat: 'mean', n: 30, reps: 2000, seed: 1 }),
    run(t, o) {
      const rand = seeded(o.seed | 0), n = Math.max(1, o.n | 0), reps = Math.min(20000, Math.max(10, o.reps | 0))
      need(n * reps <= 2e6, `${reps} samples of ${n} is ${(n * reps).toLocaleString()} draws; keep it to 2,000,000 so the page stays quick.`)
      let draw, popMean, popSd, label
      if (o.from === 'column') {
        const xs = numbers(t, o.col); need(xs.length >= 2, 'Pick a numeric column.')
        draw = () => xs[Math.floor(rand() * xs.length)]; popMean = mean(xs); popSd = std(xs, 0); label = `resamples of ${o.col}`
      } else if (o.from === 'normal') { draw = () => normal(rand, 50, 10); popMean = 50; popSd = 10; label = 'normal population, μ = 50, σ = 10' }
      else if (o.from === 'uniform') { draw = () => rand() * 100; popMean = 50; popSd = 100 / Math.sqrt(12); label = 'uniform population from 0 to 100' }
      else { draw = () => -10 * Math.log(1 - rand()); popMean = 10; popSd = 10; label = 'right-skewed (exponential) population, μ = σ = 10' }
      const f = o.stat === 'median' ? median : mean
      const stats = Array.from({ length: reps }, () => f(Array.from({ length: n }, draw)))
      const example = Array.from({ length: Math.min(n, 400) }, draw)
      return { kind: 'sampling', from: o.from, label, stat: o.stat, n, reps, stats, example, popMean, popSd, theorySe: popSd / Math.sqrt(n), mean: mean(stats), se: std(stats) }
    },
    python: o => `${o.from === 'column' ? head('import numpy as np', 'import matplotlib.pyplot as plt') + `values = ${col(o.col)}.dropna().to_numpy()\n` : 'import numpy as np\nimport matplotlib.pyplot as plt\n\n'}rng = np.random.default_rng(${o.seed})\nstats = []\nfor _ in range(${o.reps}):\n    sample = ${o.from === 'column' ? `rng.choice(values, size=${o.n}, replace=True)` : o.from === 'normal' ? `rng.normal(50, 10, size=${o.n})` : o.from === 'uniform' ? `rng.uniform(0, 100, size=${o.n})` : `rng.exponential(10, size=${o.n})`}\n    stats.append(np.${o.stat}(sample))\n\nprint('mean of the ${o.stat}s:', np.mean(stats))\nprint('their sd (the standard error):', np.std(stats, ddof=1))\n${o.from === 'column' ? "print('95% bootstrap interval:', np.percentile(stats, [2.5, 97.5]))\n" : ''}plt.hist(stats, bins=40, edgecolor='black')\nplt.show()`,
  },
  {
    id: 'coverage', group: 'Simulate and plan', label: 'What "95% confident" means',
    blurb: 'Draw 100 samples from a known population, build each one\'s interval, and count how many catch the true mean.',
    fields: [{ key: 'n', label: 'Sample size n', type: 'int', min: 2, max: 500 }, { key: 'conf', label: 'Confidence level', type: 'conf' }, { key: 'seed', label: 'Seed', type: 'int', min: 0 }],
    defaults: () => ({ n: 15, conf: 0.95, seed: 3 }),
    run(t, o) {
      const rand = seeded(o.seed | 0), mu = 50, sigma = 10, n = Math.max(2, o.n | 0)
      const intervals = Array.from({ length: 100 }, () => {
        const xs = Array.from({ length: n }, () => normal(rand, mu, sigma))
        const r = oneSampleT(xs, mu, 'two-sided', o.conf)
        return [r.ci[0], r.ci[1], r.estimate]
      })
      return { kind: 'coverage', mu, n, conf: o.conf, intervals, hits: intervals.filter(([lo, hi]) => lo <= mu && mu <= hi).length }
    },
    python: o => `import numpy as np\nfrom scipy import stats\n\nrng = np.random.default_rng(${o.seed})\nmu, hits = 50, 0\nfor _ in range(100):\n    sample = rng.normal(mu, 10, size=${o.n})\n    low, high = stats.t.interval(${o.conf}, df=${o.n} - 1, loc=sample.mean(), scale=stats.sem(sample))\n    hits += low <= mu <= high\nprint(hits, 'of 100 intervals caught the true mean')`,
  },
  {
    id: 'size', group: 'Simulate and plan', label: 'Sample size',
    blurb: 'How many do you need for a margin of error E? For a mean (with a guess at σ) or a proportion.',
    fields: [{ key: 'target', label: 'Estimating', type: 'select', options: [['mean', 'a mean'], ['proportion', 'a proportion']] }, { key: 'E', label: 'Margin of error E', type: 'number', min: 0 },
      { key: 'sigma', label: 'σ (a guess, from a pilot or past study)', type: 'number', min: 0, when: o => o.target === 'mean' }, { key: 'p', label: 'p (a guess; 0.5 is the safe choice)', type: 'number', min: 0, max: 1, when: o => o.target === 'proportion' }, CONF],
    defaults: () => ({ target: 'proportion', E: 0.03, sigma: 10, p: 0.5, conf: 0.95 }),
    run(t, o) {
      need(o.E > 0, 'The margin of error must be above 0.')
      const z = normInv((1 + o.conf) / 2)
      if (o.target === 'mean') { need(o.sigma > 0, 'σ must be above 0.'); return { kind: 'size', target: 'mean', n: sizeForMean(o.E, o.sigma, o.conf), z, E: o.E, sigma: o.sigma, conf: o.conf } }
      need(o.p > 0 && o.p < 1, 'p is between 0 and 1.')
      return { kind: 'size', target: 'proportion', n: sizeForProportion(o.E, o.p, o.conf), z, E: o.E, p: o.p, conf: o.conf }
    },
    python: o => `import math\nfrom scipy import stats\n\nz = stats.norm.ppf(${(1 + o.conf) / 2})   # z* for ${o.conf * 100}% confidence\n${o.target === 'mean' ? `n = math.ceil((z * ${o.sigma} / ${o.E}) ** 2)` : `n = math.ceil(z ** 2 * ${o.p} * (1 - ${o.p}) / ${o.E} ** 2)`}\nprint(n)`,
    excel: (t, o) => [['n', o.target === 'mean' ? `=ROUNDUP((NORM.S.INV(${(1 + o.conf) / 2})*${o.sigma}/${o.E})^2, 0)` : `=ROUNDUP(NORM.S.INV(${(1 + o.conf) / 2})^2*${o.p}*(1 - ${o.p})/${o.E}^2, 0)`]],
  },
]

export const tool = id => TOOLS.find(t => t.id === id) ?? TOOLS[0]

/** Run a tool, turning a refusal into { error }. */
export function runTool(t, table, o) {
  try { return t.run(table, o) } catch (e) { return { error: e.message } }
}

/** Plain words for a test's result at level α. */
export function verdict(r, alpha = 0.05) {
  if (!Number.isFinite(r.p)) return ''
  const p = r.p < 0.0001 ? 'below 0.0001' : `= ${+r.p.toFixed(4)}`
  return r.p < alpha
    ? `p ${p} is below α = ${alpha}: reject H₀. The data give evidence that ${r.ha}.`
    : `p ${p} is not below α = ${alpha}: do not reject H₀. The data do not give enough evidence that ${r.ha}; that is not proof that ${r.h0}.`
}

