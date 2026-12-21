// Playgrounds for one list of numbers: the table explorer, the middle, the spread, the box plot.
// Each reports its state to the lesson's "predict, then break it" tasks.
import { useState } from 'react'
import { EBIKES, COLUMNS, column } from '../data.js'
import { boxStats, fmt, mean, median, modes, quantile, range, std, variance } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { DotPlot, Formula, LiveCode, Readout, pyList } from './common.jsx'

export const CITY_RANGES = EBIKES.filter(b => b.type === 'city').map(b => b.range_km)

function Layout({ stage, side, code }) {
  return <div className="st-play">
    <div>{stage}{code}</div>
    <div className="st-play-side">{side}</div>
  </div>
}

const NUMERIC = COLUMNS.filter(c => typeof EBIKES[0][c] === 'number')
const dtype = c => (typeof EBIKES[0][c] !== 'number' ? 'object' : EBIKES.every(b => Number.isInteger(b[c])) ? 'int64' : 'float64')

// ---------------------------------------------------------------- Data is a table
export function TablePlay({ tasks, solved, onSolve }) {
  const [col, setCol] = useState('range_km')
  const [sortDesc, setSortDesc] = useState(false)
  const rows = [...EBIKES.map((b, i) => ({ ...b, _i: i }))]
  if (sortDesc) rows.sort((a, b) => (typeof a[col] === 'number' ? b[col] - a[col] : String(a[col]).localeCompare(String(b[col]))))
  const numeric = NUMERIC.includes(col)
  const values = column(col)
  const counts = numeric ? null : Object.entries(values.reduce((m, v) => ({ ...m, [v]: (m[v] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
  const state = { column: col, dtype: dtype(col), sorted: sortDesc }
  const code = `import pandas as pd

df = pd.read_csv('ebikes.csv')
print(df.shape)            # (rows, columns)
print(df['${col}'].dtype)
${numeric ? `print(df['${col}'].describe().round(2))` : `print(df['${col}'].value_counts())`}${sortDesc ? `\nprint(df.sort_values('${col}', ascending=False).head(3))` : ''}`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">32 rows (one per bike) and 8 columns (one per thing measured). Click a column heading to choose it; click again to sort by it.</p>
      <div className="st-table-wrap"><table className="st-table">
        <thead><tr><th className="st-index">#</th>{COLUMNS.map(c => <th key={c} className={NUMERIC.includes(c) ? '' : 'st-text'} aria-pressed={c === col} tabIndex={0}
          onClick={() => (c === col ? setSortDesc(s => !s) : (setCol(c), setSortDesc(false)))}
          onKeyDown={e => { if (e.key === 'Enter') { if (c === col) setSortDesc(s => !s); else { setCol(c); setSortDesc(false) } } }}>{c}{c === col && sortDesc ? ' ▼' : ''}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r._i}><td className="st-index">{r._i}</td>{COLUMNS.map(c => <td key={c} className={NUMERIC.includes(c) ? '' : 'st-text'}>{r[c]}</td>)}</tr>)}</tbody>
      </table></div>
    </section>}
    code={<LiveCode code={code} />}
    side={<>
      <Readout stats={[['column', col], ['pandas dtype', dtype(col)], ['kind', numeric ? (col === 'gears' ? 'number (but a category?)' : 'numeric') : 'categorical'], ['distinct values', new Set(values).size]]} />
      <section className="st-card st-compact">
        {numeric
          ? <Readout stats={[['count', values.length], ['mean', mean(values), 'mean'], ['std', std(values), 'spread'], ['min', Math.min(...values)], ['25%', quantile(values, 0.25)], ['50%', median(values), 'median'], ['75%', quantile(values, 0.75)], ['max', Math.max(...values)]]} />
          : <><div className="st-eyebrow">value_counts()</div>{counts.slice(0, 8).map(([v, n]) => <div key={v} className="st-muted"><strong>{v}</strong>: {n}</div>)}{counts.length > 8 && <p className="st-muted">…and {counts.length - 8} more.</p>}</>}
      </section>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- The middle
export function CenterPlay({ tasks, solved, onSolve }) {
  const [values, setValues] = useState(CITY_RANGES)
  const m = mean(values), md = median(values), mo = modes(values)
  const state = { values, mean: m, median: md, n: values.length }
  const code = `import pandas as pd

ranges = pd.Series(${pyList(values)})
print('mean   =', round(ranges.mean(), 2))
print('median =', round(ranges.median(), 2))
print('mode   =', list(ranges.mode()))`
  const sorted = [...values].sort((a, b) => a - b), n = values.length
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">The range on one charge of the 10 city bikes, in km. Drag a dot. Click empty space to add a bike; focus a dot and press Delete to remove one.</p>
      <DotPlot values={values} onChange={setValues} domain={[0, 150]} label="range_km" minCount={1}
        marks={(x, axisY) => <>
          <line className="st-median-line" x1={x(md)} x2={x(md)} y1={18} y2={axisY} />
          <text className="st-tag st-median-tag" x={x(md)} y={12} textAnchor="middle">median {fmt(md, 1)}</text>
          <polygon className="st-mean-mark" points={`${x(m)},${axisY + 2} ${x(m) - 9},${axisY + 16} ${x(m) + 9},${axisY + 16}`} />
          <text className="st-tag st-mean-tag" x={x(m)} y={axisY + 30} textAnchor="middle">mean {fmt(m, 1)} (balance point)</text>
        </>} />
      <div className="st-controls"><button type="button" onClick={() => setValues(CITY_RANGES)}>Reset to the city bikes</button></div>
    </section>}
    code={<LiveCode code={code} />}
    side={<>
      <Readout stats={[['n', n], ['mean', m, 'mean'], ['median', md, 'median'], ['mode', mo.length === n ? 'none repeats' : mo.map(v => fmt(v)).join(', ')]]} />
      <Formula tex={`\\bar x = \\frac{${fmt(values.reduce((a, b) => a + b, 0))}}{${n}} = ${fmt(m)}`}>
        <p className="st-muted">The median is the middle value once sorted{n % 2 ? `: value number ${(n + 1) / 2}, ${fmt(sorted[(n - 1) / 2])}.` : `: the average of values ${n / 2} and ${n / 2 + 1}, (${fmt(sorted[n / 2 - 1])} + ${fmt(sorted[n / 2])}) / 2 = ${fmt(md)}.`}</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- The spread
export function SpreadPlay({ tasks, solved, onSolve }) {
  const [values, setValues] = useState([40, 44, 47, 50, 54])
  const [ddof, setDdof] = useState(1)
  const n = values.length, m = mean(values)
  const v = variance(values, ddof), s = std(values, ddof)
  const state = { values, n, range: range(values), iqr: quantile(values, 0.75) - quantile(values, 0.25), var: v, std: s, ddof, var0: variance(values, 0), var1: variance(values, 1) }
  const devs = values.map(x => x - m)
  const code = `import numpy as np
import pandas as pd

x = pd.Series(${pyList(values)})
print('range =', round(x.max() - x.min(), 2))
print('IQR   =', round(x.quantile(0.75) - x.quantile(0.25), 2))
print('variance, sample (ddof=1)     =', round(x.var(), 2))      # pandas' default
print('variance, population (ddof=0) =', round(np.var(x), 2))    # NumPy's default
print('std =', round(x.std(ddof=${ddof}), 2))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Each square's side is one value's distance from the mean. The variance is the squares' total area divided by n − ddof; the standard deviation is the side of a square with that area.</p>
      <DotPlot values={values} onChange={setValues} domain={[0, 100]} label="value" minCount={1} height={300}
        marks={(x, axisY) => <>
          {values.map((val, i) => { const side = Math.abs(x(val) - x(m)); return <rect key={i} className="st-spread-fill" x={Math.min(x(val), x(m))} y={axisY - 12 - side} width={side} height={side} /> })}
          <line className="st-mean-line" x1={x(m)} x2={x(m)} y1={10} y2={axisY} />
          <text className="st-tag st-mean-tag" x={x(m)} y={axisY + 30} textAnchor="middle">mean {fmt(m, 1)}</text>
          {Number.isFinite(s) && <line className="st-fit-line" x1={x(m - s)} x2={x(m + s)} y1={axisY - 4} y2={axisY - 4} />}
        </>} />
      <div className="st-controls">
        <label>divide by <select value={ddof} onChange={e => setDdof(Number(e.target.value))}><option value={1}>n − 1 (sample, ddof=1, pandas)</option><option value={0}>n (population, ddof=0, NumPy)</option></select></label>
        <button type="button" onClick={() => setValues([40, 44, 47, 50, 54])}>Reset</button>
      </div>
    </section>}
    code={<LiveCode code={code} />}
    side={<>
      <Readout stats={[['n', n], ['range', state.range, 'spread'], ['IQR', state.iqr, 'spread'], [`variance (ddof=${ddof})`, v, 'spread'], [`std (ddof=${ddof})`, s, 'spread'], ['mean', m, 'mean']]} />
      <Formula tex={`s^2 = \\frac{${devs.slice(0, 6).map(d => `(${fmt(d, 1)})^2`).join(' + ')}${n > 6 ? ' + \\dots' : ''}}{${n} - ${ddof}} = ${fmt(v)}`}>
        <p className="st-muted">Sample (n − 1): {fmt(state.var1)} · population (n): {fmt(state.var0)}. The gap shrinks as n grows.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- The box plot
export function BoxPlay({ tasks, solved, onSolve }) {
  const start = EBIKES.map(b => b.range_km).slice(0, 16)
  const [values, setValues] = useState(start)
  const b = boxStats(values)
  const state = { ...b, n: values.length, values }
  const code = `import pandas as pd
import matplotlib.pyplot as plt

x = pd.Series(${pyList(values)})
q1, q2, q3 = x.quantile([0.25, 0.5, 0.75])
iqr = q3 - q1
print('Q1, median, Q3 =', round(q1, 2), round(q2, 2), round(q3, 2))
print('fences =', round(q1 - 1.5 * iqr, 2), round(q3 + 1.5 * iqr, 2))
print('outliers =', list(x[(x < q1 - 1.5 * iqr) | (x > q3 + 1.5 * iqr)]))

plt.boxplot(x, vert=False)
plt.xlabel('range_km')
plt.show()`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">The range of 16 bikes. The box spans Q1 to Q3, the line inside is the median, and the whiskers reach the furthest points inside the fences (1.5 × IQR beyond the box). Points beyond a fence are drawn on their own, in red.</p>
      <DotPlot values={values} onChange={setValues} domain={[0, 140]} label="range_km" minCount={4} height={260} flag={v => v < b.lowFence || v > b.highFence}
        marks={(x, axisY) => { const top = 40, mid = 70, bottom = 100; return <>
          {Number.isFinite(b.lowFence) && <><line className="st-fence" x1={x(Math.max(0, b.lowFence))} x2={x(Math.max(0, b.lowFence))} y1={20} y2={axisY} /><line className="st-fence" x1={x(Math.min(140, b.highFence))} x2={x(Math.min(140, b.highFence))} y1={20} y2={axisY} /></>}
          <line className="st-whisker" x1={x(b.whiskerLow)} x2={x(b.q1)} y1={mid} y2={mid} /><line className="st-whisker" x1={x(b.q3)} x2={x(b.whiskerHigh)} y1={mid} y2={mid} />
          <line className="st-whisker" x1={x(b.whiskerLow)} x2={x(b.whiskerLow)} y1={mid - 10} y2={mid + 10} /><line className="st-whisker" x1={x(b.whiskerHigh)} x2={x(b.whiskerHigh)} y1={mid - 10} y2={mid + 10} />
          <rect className="st-box" x={x(b.q1)} y={top} width={Math.max(1, x(b.q3) - x(b.q1))} height={bottom - top} />
          <line className="st-median-line" x1={x(b.median)} x2={x(b.median)} y1={top} y2={bottom} />
          <text className="st-tag st-median-tag" x={x(b.median)} y={top - 6} textAnchor="middle">median {fmt(b.median, 1)}</text>
        </> }} />
      <div className="st-controls"><button type="button" onClick={() => setValues(start)}>Reset</button></div>
    </section>}
    code={<LiveCode code={code} />}
    side={<>
      <Readout stats={[['min', b.min], ['Q1', b.q1], ['median', b.median, 'median'], ['Q3', b.q3], ['max', b.max], ['IQR', b.iqr, 'spread'], ['low fence', b.lowFence], ['high fence', b.highFence], ['outliers', b.outliers.length ? b.outliers.map(v => fmt(v)).join(', ') : 'none']]} />
      <Formula tex={`\\text{fences} = Q_1 - 1.5\\,\\text{IQR},\\; Q_3 + 1.5\\,\\text{IQR} = ${fmt(b.lowFence)},\\; ${fmt(b.highFence)}`} />
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}
