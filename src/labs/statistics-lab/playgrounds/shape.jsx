// Playgrounds for the shape of a distribution: histograms (and how bins can mislead), and skew.
import { useMemo, useState } from 'react'
import { column } from '../data.js'
import { fmt, histogram, mean, median, normal, seeded, skew, std } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { XAxis, YAxis, scale } from '../chart.jsx'
import { Formula, LiveCode, Readout, pyList } from './common.jsx'

const COLS = { range_km: 'range on one charge (km)', price_usd: 'price (US dollars)', weight_kg: 'weight (kg)', battery_wh: 'battery (Wh)' }

/** Separate humps: runs of equal bars that are higher than the bars either side. */
export function peaks(counts) {
  const runs = counts.filter((c, i) => i === 0 || c !== counts[i - 1])
  return runs.filter((c, i) => c > 0 && c > (runs[i - 1] ?? 0) && c > (runs[i + 1] ?? 0)).length
}

function Bars({ values, bins, start, label, lines }) {
  const W = 640, H = 280, left = 46, right = W - 16, top = 16, axisY = H - 46
  const h = histogram(values, bins, start)
  const x = scale([h.edges[0], h.edges.at(-1)], [left, right])
  const ymax = Math.max(...h.counts, 1)
  const y = scale([0, ymax], [axisY, top])
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Histogram of ${label} with ${bins} bins: counts ${h.counts.join(', ')}`}>
    <YAxis y={y} x={left} lo={0} hi={ymax} label="count" count={Math.min(5, ymax)} digits={0} grid width={right - left} />
    {h.counts.map((c, i) => <rect key={i} className="st-bar" x={x(h.edges[i])} y={y(c)} width={Math.max(0.5, x(h.edges[i + 1]) - x(h.edges[i]))} height={axisY - y(c)}><title>{`${fmt(h.edges[i])} to ${fmt(h.edges[i + 1])}: ${c}`}</title></rect>)}
    {lines?.(x, top, axisY)}
    <XAxis x={x} y={axisY} lo={h.edges[0]} hi={h.edges.at(-1)} label={label} />
  </svg>
}

// ---------------------------------------------------------------- Histograms and bins
export function HistPlay({ tasks, solved, onSolve }) {
  const [col, setCol] = useState('range_km')
  const [bins, setBins] = useState(10)
  const [shift, setShift] = useState(0)   // 0..1: how far (in bin widths) the first edge moves left
  const values = column(col)
  const lo = Math.min(...values), hi = Math.max(...values), width0 = (hi - lo) / bins
  const start = lo - shift * width0
  const h = histogram(values, bins, start)
  const p = peaks(h.counts), p0 = peaks(histogram(values, bins).counts)
  const state = { column: col, bins, shift, peaks: p, peaksUnshifted: p0, tallest: h.counts.indexOf(Math.max(...h.counts)) }
  const code = shift ? `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')
edges = np.linspace(${fmt(start, 3)}, df['${col}'].max(), ${bins + 1})   # the first edge moved left
counts, edges = np.histogram(df['${col}'], bins=edges)
print(counts)

plt.hist(df['${col}'], bins=edges, edgecolor='white')
plt.xlabel('${col}'); plt.ylabel('count')
plt.show()` : `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')
counts, edges = np.histogram(df['${col}'], bins=${bins})
print(counts)

plt.hist(df['${col}'], bins=${bins}, edgecolor='white')
plt.xlabel('${col}'); plt.ylabel('count')
plt.show()`
  return <div className="st-play">
    <div>
      <section className="st-stage">
        <p className="st-muted">The same 32 bikes every time. Only the bins change.</p>
        <Bars values={values} bins={bins} start={start} label={col} />
        <div className="st-controls">
          <label>column <select value={col} onChange={e => setCol(e.target.value)}>{Object.entries(COLS).map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></label>
          <label>bins <input type="range" min={1} max={30} value={bins} onChange={e => setBins(Number(e.target.value))} aria-label="Number of bins" /> <strong>{bins}</strong></label>
          <label>first edge <input type="range" min={0} max={0.95} step={0.05} value={shift} onChange={e => setShift(Number(e.target.value))} aria-label="Move the first bin edge left, as a share of a bin width" /> <strong>{shift ? `−${fmt(shift * width0, 1)}` : 'at the minimum'}</strong></label>
        </div>
      </section>
      <LiveCode code={code} />
    </div>
    <div className="st-play-side">
      <Readout stats={[['bins', bins], ['bin width', h.width], ['humps', p], ['tallest bar', `${fmt(h.edges[state.tallest], 1)}–${fmt(h.edges[state.tallest + 1], 1)}`]]} />
      <Formula tex={`\\text{width} = \\frac{\\max - \\min}{\\text{bins}} = \\frac{${fmt(hi - (shift ? start : lo))}}{${bins}} = ${fmt(h.width)}`}>
        <p className="st-muted">numpy and matplotlib split min to max into equal bins; a value on an edge goes in the bin to its right, except the maximum, which goes in the last bin.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </div>
  </div>
}

// ---------------------------------------------------------------- Shape and skew
const N = 120
export function draw(kind, k) {
  const rand = seeded(7)
  return Array.from({ length: N }, () => {
    const z = normal(rand)
    if (kind === 'two humps') return Number((rand() < 0.5 ? normal(rand, 35, 6) : normal(rand, 68, 6)).toFixed(1))
    // A skewing transform: k > 0 stretches the right tail, k < 0 the left; k = 0 is the bell.
    const v = Math.abs(k) < 1e-6 ? z : (Math.exp(k * z) - 1) / k
    return Number((50 + 10 * v).toFixed(1))
  })
}

export function ShapePlay({ tasks, solved, onSolve }) {
  const [kind, setKind] = useState('one hump')
  const [k, setK] = useState(0)
  const values = useMemo(() => draw(kind, k), [kind, k])
  const m = mean(values), md = median(values), sk = skew(values)
  const state = { kind, k, mean: m, median: md, skew: sk }
  const code = `import pandas as pd
import matplotlib.pyplot as plt

x = pd.Series(${pyList(values)})
print('mean   =', round(x.mean(), 2))
print('median =', round(x.median(), 2))
print('skew   =', round(x.skew(), 2))

plt.hist(x, bins=20, edgecolor='white')
plt.axvline(x.mean(), color='tab:orange', label='mean')
plt.axvline(x.median(), color='tab:purple', linestyle='--', label='median')
plt.legend()
plt.show()`
  return <div className="st-play">
    <div>
      <section className="st-stage">
        <p className="st-muted">{N} made-up measurements. Stretch one tail and watch which line follows it.</p>
        <Bars values={values} bins={20} label="value" lines={(x, top, axisY) => <>
          <line className="st-mean-line" x1={x(m)} x2={x(m)} y1={top} y2={axisY} />
          <line className="st-median-line" x1={x(md)} x2={x(md)} y1={top} y2={axisY} />
          <text className="st-tag st-mean-tag" x={x(m) + (m >= md ? 6 : -6)} y={top + 12} textAnchor={m >= md ? 'start' : 'end'}>mean {fmt(m, 1)}</text>
          <text className="st-tag st-median-tag" x={x(md) + (m >= md ? -6 : 6)} y={top + 28} textAnchor={m >= md ? 'end' : 'start'}>median {fmt(md, 1)}</text>
        </>} />
        <div className="st-controls">
          <label>shape <select value={kind} onChange={e => setKind(e.target.value)}><option>one hump</option><option>two humps</option></select></label>
          {kind === 'one hump' && <label>tail <input type="range" min={-1} max={1} step={0.05} value={k} onChange={e => setK(Number(e.target.value))} aria-label="Stretch the left tail (negative) or the right tail (positive)" /> <strong>{k > 0 ? 'right tail' : k < 0 ? 'left tail' : 'symmetric'}</strong></label>}
        </div>
      </section>
      <LiveCode code={code} />
    </div>
    <div className="st-play-side">
      <Readout stats={[['mean', m, 'mean'], ['median', md, 'median'], ['mean − median', m - md], ['skew', sk], ['std', std(values), 'spread']]} />
      <Formula tex={'\\text{skew} > 0:\\ \\text{long right tail, mean} > \\text{median}'}>
        <p className="st-muted">pandas' skew is the average cubed z-score, with a small-sample adjustment. Cubing keeps the sign, so a long right tail makes it positive.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </div>
  </div>
}

