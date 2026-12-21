// Playgrounds for two variables and for where data comes from: scatter and correlation, choosing a
// chart (and how an axis can lie), and sampling bias.
import { useId, useMemo, useState } from 'react'
import { EBIKES, column } from '../data.js'
import { correlation, fitLine, fmt, mean, normal, seeded, std } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { XAxis, YAxis, keyNudge, padded, scale, useSvgPoint } from '../chart.jsx'
import { Formula, LiveCode, Readout } from './common.jsx'

const X_COLS = { motor_w: 'motor power (W)', battery_wh: 'battery (Wh)', weight_kg: 'weight (kg)', price_usd: 'price (USD)' }
const Y_COLS = { range_km: 'range (km)', price_usd: 'price (USD)' }

// ---------------------------------------------------------------- Scatter plots and correlation
export function ScatterPlay({ tasks, solved, onSolve }) {
  const [xc, setXc] = useState('motor_w')
  const [yc, setYc] = useState('range_km')
  const [colour, setColour] = useState(false)
  const [moved, setMoved] = useState({})   // index -> [x, y] for points the learner dragged
  const { svg, drag } = useSvgPoint()
  const clip = `st-clip-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const base = useMemo(() => EBIKES.map(b => [b[xc], b[yc]]), [xc, yc])
  const pts = base.map((p, i) => moved[i] ?? p)
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  const r = correlation(xs, ys), line = fitLine(xs, ys)
  const state = { x: xc, y: yc, r, colour, moved: Object.keys(moved).length }
  const W = 640, H = 380, left = 60, right = W - 16, top = 16, axisY = H - 50
  const xd = padded(base.map(p => p[0]), 0.35), yd = padded(base.map(p => p[1]), 0.35)
  const x = scale(xd, [left, right]), y = scale(yd, [axisY, top])
  const battery = column('battery_wh'), bLo = Math.min(...battery), bHi = Math.max(...battery)
  const choose = setter => value => { setter(value); setMoved({}) }
  const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v))
  const code = `import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')${state.moved ? `\n# the points you dragged:\n${Object.entries(moved).map(([i, [a, b]]) => `df.loc[${i}, ['${xc}', '${yc}']] = [${fmt(a, 1)}, ${fmt(b, 1)}]`).join('\n')}` : ''}
print('r =', round(df['${xc}'].corr(df['${yc}']), 3))

plt.scatter(df['${xc}'], df['${yc}']${colour ? `, c=df['battery_wh'], cmap='viridis'` : ''})
plt.xlabel('${xc}'); plt.ylabel('${yc}')${colour ? `\nplt.colorbar(label='battery_wh')` : ''}
plt.show()`
  return <div className="st-play">
    <div>
      <section className="st-stage">
        <p className="st-muted">Each dot is a bike. Drag one to see how much a single point can move r. The green line is the least-squares fit.</p>
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Scatter plot of ${yc} against ${xc}; r = ${fmt(r, 3)}. Focus a dot and use the arrow keys to move it.`}>
          <defs><clipPath id={clip}><rect x={left} y={top} width={right - left} height={axisY - top} /></clipPath></defs>
          <YAxis y={y} x={left} lo={yd[0]} hi={yd[1]} label={yc} grid width={right - left} digits={0} />
          <XAxis x={x} y={axisY} lo={xd[0]} hi={xd[1]} label={xc} digits={0} />
          <line className="st-fit-line" x1={x(xd[0])} y1={y(line.intercept + line.slope * xd[0])} x2={x(xd[1])} y2={y(line.intercept + line.slope * xd[1])} clipPath={`url(#${clip})`} />
          {pts.map(([a, b], i) => <circle key={i} className="st-dot" cx={x(a)} cy={y(b)} r={6.5} tabIndex={0}
            style={colour ? { fill: `color-mix(in srgb, var(--c-mean) ${Math.round(100 * (battery[i] - bLo) / (bHi - bLo))}%, var(--c-data))` } : undefined}
            aria-label={`${EBIKES[i].model}: ${xc} ${fmt(a)}, ${yc} ${fmt(b)}`}
            onKeyDown={keyNudge((yd[1] - yd[0]) / 100, d => setMoved(m => ({ ...m, [i]: [a, clamp(b + d, yd)] })))}
            {...drag(p => setMoved(m => ({ ...m, [i]: [clamp(x.invert(p.x), xd), clamp(y.invert(p.y), yd)] })))}><title>{EBIKES[i].model}</title></circle>)}
        </svg>
        <div className="st-controls">
          <label>x <select value={xc} onChange={e => choose(setXc)(e.target.value)}>{Object.entries(X_COLS).filter(([c]) => c !== yc).map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></label>
          <label>y <select value={yc} onChange={e => choose(setYc)(e.target.value)}>{Object.entries(Y_COLS).filter(([c]) => c !== xc).map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></label>
          <label><input type="checkbox" checked={colour} onChange={e => setColour(e.target.checked)} /> colour by battery size</label>
          <button type="button" onClick={() => setMoved({})} disabled={!state.moved}>Put the points back</button>
        </div>
      </section>
      <LiveCode code={code} />
    </div>
    <div className="st-play-side">
      <Readout stats={[['r', fmt(r, 3), 'fit'], ['r²', fmt(r * r, 3), 'fit'], ['slope', line.slope, 'fit'], ['points moved', state.moved]]} />
      <Formula tex={'r = \\frac{1}{n-1}\\sum \\Big(\\frac{x_i-\\bar x}{s_x}\\Big)\\Big(\\frac{y_i-\\bar y}{s_y}\\Big)'}>
        <p className="st-muted">The average product of z-scores. A point far from both means, on the "wrong" side, pulls r hard.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </div>
  </div>
}

// ---------------------------------------------------------------- Choosing a chart
const TYPES = ['city', 'folding', 'mountain', 'cargo']
export const TYPE_COUNTS = TYPES.map(t => EBIKES.filter(b => b.type === t).length)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// Made-up bikes sold per month over two years: a summer peak and a slow rise.
export const SALES = Array.from({ length: 24 }, (_, i) => Math.round(110 + 2.2 * i + 34 * Math.sin(((i % 12) - 2.5) / 12 * 2 * Math.PI)))

export function ChartsPlay({ tasks, solved, onSolve }) {
  const [kind, setKind] = useState('bar')
  const [floor, setFloor] = useState(0)
  const W = 640, H = 300, left = 56, right = W - 16, top = 16, axisY = H - 46
  const series = kind === 'line' ? SALES : TYPE_COUNTS
  const maxFloor = Math.min(...series) - 1
  const lo = Math.min(floor, maxFloor), hi = Math.max(...series) * 1.08
  const y = scale([lo, hi], [axisY, top])
  // How the picture compares the 2nd category with the 1st: the drawn heights' ratio, against the true one.
  const apparent = kind === 'bar' ? (TYPE_COUNTS[1] - lo) / (TYPE_COUNTS[0] - lo) : null
  const state = { kind, floor: lo, apparent, trueRatio: TYPE_COUNTS[1] / TYPE_COUNTS[0] }
  const code = kind === 'line' ? `import matplotlib.pyplot as plt

sales = ${JSON.stringify(SALES)}   # bikes sold per month, two years
plt.plot(range(1, 25), sales, marker='o')
plt.xlabel('month'); plt.ylabel('bikes sold')
plt.ylim(${lo}, ${Math.round(hi)})${lo ? '   # the axis does not start at 0' : ''}
plt.show()` : `import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv('ebikes.csv')
counts = df['type'].value_counts()
print(counts)
${kind === 'bar' ? `counts.plot.bar()
plt.ylim(${lo}, ${fmt(hi, 1)})${lo ? '   # the axis does not start at 0' : ''}` : `counts.plot.pie(autopct='%1.0f%%')
plt.ylabel('')`}
plt.show()`
  let total = 0
  const R = 110, cx = W / 2, cy = H / 2 - 6
  const slices = TYPE_COUNTS.map((c, i) => { const a0 = total / 32 * 2 * Math.PI; total += c; const a1 = total / 32 * 2 * Math.PI; return { c, i, a0, a1 } })
  const tones = ['var(--app-chart-blue)', 'var(--app-chart-orange)', 'var(--app-chart-green)', 'var(--app-chart-purple)']
  return <div className="st-play">
    <div>
      <section className="st-stage">
        <p className="st-muted">{kind === 'line' ? 'Made-up monthly sales: a line chart shows change over time.' : 'How many bikes of each type: one categorical column, counted.'}</p>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={kind === 'pie' ? `Pie chart of bike types: ${TYPES.map((t, i) => `${t} ${TYPE_COUNTS[i]}`).join(', ')}` : kind === 'bar' ? `Bar chart of bike types, axis from ${lo}` : `Line chart of monthly sales, axis from ${lo}`}>
          {kind === 'pie' ? slices.map(({ c, i, a0, a1 }) => {
            const p = a => [cx + R * Math.sin(a), cy - R * Math.cos(a)], [x0, y0] = p(a0), [x1, y1] = p(a1), mid = p((a0 + a1) / 2)
            return <g key={i}><path d={`M${cx},${cy} L${x0},${y0} A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1} Z`} style={{ fill: tones[i], fillOpacity: 0.8, stroke: 'var(--paper)', strokeWidth: 2 }} />
              <text className="st-label" x={cx + (mid[0] - cx) * 1.32} y={cy + (mid[1] - cy) * 1.32} textAnchor="middle">{TYPES[i]} {Math.round(100 * c / 32)}%</text></g>
          }) : <>
            <YAxis y={y} x={left} lo={lo} hi={hi} label={kind === 'line' ? 'bikes sold' : 'count'} grid width={right - left} digits={0} />
            {kind === 'bar' ? TYPE_COUNTS.map((c, i) => { const bw = (right - left) / 4; return <g key={i}><rect className="st-bar" x={left + i * bw + bw * 0.18} width={bw * 0.64} y={y(c)} height={axisY - y(c)} /><text className="st-label" x={left + (i + 0.5) * bw} y={axisY + 16} textAnchor="middle">{TYPES[i]}</text><text className="st-tag" x={left + (i + 0.5) * bw} y={y(c) - 6} textAnchor="middle" style={{ fill: 'var(--ink)' }}>{c}</text></g> })
              : (() => { const x = scale([0, 23], [left + 10, right - 10]); return <><polyline points={SALES.map((s, i) => `${x(i)},${y(s)}`).join(' ')} fill="none" style={{ stroke: 'var(--c-data)', strokeWidth: 2.5 }} />{SALES.map((s, i) => <circle key={i} cx={x(i)} cy={y(s)} r={3.5} style={{ fill: 'var(--c-data)' }} />)}{SALES.map((_, i) => i % 3 === 0 && <text key={i} className="st-label" x={x(i)} y={axisY + 16} textAnchor="middle">{MONTHS[i % 12]}{i >= 12 ? ' (2)' : ''}</text>)}</> })()}
            <line x1={left} x2={right} y1={axisY} y2={axisY} style={{ stroke: 'var(--line-strong)' }} />
          </>}
        </svg>
        <div className="st-controls">
          <label>chart <select value={kind} onChange={e => { setKind(e.target.value); setFloor(0) }}><option value="bar">bar: bikes per type</option><option value="pie">pie: bikes per type</option><option value="line">line: bikes sold per month</option></select></label>
          {kind !== 'pie' && <label>axis starts at <input type="range" min={0} max={maxFloor} value={lo} onChange={e => setFloor(Number(e.target.value))} aria-label="Where the vertical axis starts" /> <strong>{lo}</strong></label>}
        </div>
      </section>
      <LiveCode code={code} />
    </div>
    <div className="st-play-side">
      <Readout stats={kind === 'bar' ? [['folding ÷ city, true', fmt(state.trueRatio)], ['folding ÷ city, as drawn', fmt(apparent), apparent < state.trueRatio - 0.05 ? 'spread' : undefined], ['axis starts at', lo]] : kind === 'line' ? [['lowest month', Math.min(...SALES)], ['highest month', Math.max(...SALES)], ['axis starts at', lo]] : TYPES.map((t, i) => [t, `${TYPE_COUNTS[i]} (${Math.round(100 * TYPE_COUNTS[i] / 32)}%)`])} />
      <Formula title="Which chart?">
        <p className="st-muted"><strong>Bar</strong>: compare counts or amounts across categories. <strong>Pie</strong>: parts of one whole, few slices (angles are harder to compare than lengths). <strong>Line</strong>: change over an ordered axis such as time. <strong>Histogram</strong>: the distribution of one numeric column. <strong>Scatter</strong>: two numeric columns.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </div>
  </div>
}

// ---------------------------------------------------------------- Samples and bias
const POP = (() => {
  const rand = seeded(2026)
  return Array.from({ length: 2000 }, () => {
    const keen = rand() < 0.2
    return { keen, km: Math.max(0, Number(normal(rand, keen ? 120 : 40, keen ? 30 : 15).toFixed(1))) }
  })
})()
export const POP_MEAN = mean(POP.map(p => p.km))
const METHODS = {
  random: { label: 'simple random sample', about: 'Every rider has the same chance of being picked.' },
  shop: { label: 'convenience: riders at a bike shop', about: 'Whoever is at the shop on Saturday. Keen riders are there far more often.' },
  online: { label: 'voluntary: an online poll', about: 'Anyone can answer; riders who ride more care more, and answer more.' },
}
export function sampleOnce(method, n, rand) {
  const weight = p => (method === 'shop' ? (p.keen ? 6 : 1) : method === 'online' ? 1 + p.km / 30 : 1)
  const pool = POP.map(p => ({ p, key: rand() ** (1 / weight(p)) }))   // weighted sampling without replacement
  pool.sort((a, b) => b.key - a.key)
  return pool.slice(0, n).map(e => e.p.km)
}

export function SamplingPlay({ tasks, solved, onSolve }) {
  const [method, setMethod] = useState('random')
  const [n, setN] = useState(30)
  const [history, setHistory] = useState({})   // `${method}:${n}` -> sample means
  const [seed, setSeed] = useState(1)
  const key = `${method}:${n}`, means = history[key] ?? []
  const drawSamples = times => {
    const rand = seeded(seed)
    const fresh = Array.from({ length: times }, () => mean(sampleOnce(method, n, rand)))
    setSeed(s => s + 1)
    setHistory(h => ({ ...h, [key]: [...(h[key] ?? []), ...fresh].slice(-200) }))
  }
  const avg = means.length ? mean(means) : NaN
  const state = { method, n, draws: means.length, avgOfMeans: avg, popMean: POP_MEAN, bias: means.length ? Math.abs(avg - POP_MEAN) : NaN, spread: means.length > 1 ? std(means) : NaN, history }
  const W = 640, H = 230, left = 24, right = W - 24, axisY = H - 46
  const x = scale([0, 160], [left, right])
  const code = `import numpy as np

rng = np.random.default_rng(1)
keen = rng.random(2000) < 0.2                      # 1 rider in 5 is a keen rider
km = np.where(keen, rng.normal(120, 30, 2000), rng.normal(40, 15, 2000)).clip(0)
print('population mean =', round(km.mean(), 1))

${method === 'random' ? `sample = rng.choice(km, size=${n}, replace=False)` : method === 'shop' ? `weights = np.where(keen, 6, 1)                     # keen riders are at the shop 6x as often
sample = rng.choice(km, size=${n}, replace=False, p=weights / weights.sum())` : `weights = 1 + km / 30                              # the more you ride, the likelier you answer
sample = rng.choice(km, size=${n}, replace=False, p=weights / weights.sum())`}
print('sample mean     =', round(sample.mean(), 1))`
  return <div className="st-play">
    <div>
      <section className="st-stage">
        <p className="st-muted">2,000 riders and how far each rides in a week (made up: 1 in 5 is a keen rider). The question: how far does a typical rider ride? Each dot below is the mean of one sample.</p>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sample means for ${METHODS[method].label}, n = ${n}: ${means.length} samples, average ${fmt(avg, 1)}; population mean ${fmt(POP_MEAN, 1)}`}>
          <line className="st-median-line" x1={x(POP_MEAN)} x2={x(POP_MEAN)} y1={14} y2={axisY} />
          <text className="st-tag st-median-tag" x={x(POP_MEAN)} y={10} textAnchor="middle">true mean {fmt(POP_MEAN, 1)}</text>
          {means.map((m, i) => <circle key={i} className="st-dot" cx={x(Math.min(160, m))} cy={axisY - 10 - (i % 12) * 11} r={4.5} style={{ cursor: 'default' }} />)}
          {means.length > 0 && <><line className="st-mean-line" x1={x(avg)} x2={x(avg)} y1={30} y2={axisY} /><text className="st-tag st-mean-tag" x={x(avg)} y={axisY + 32} textAnchor="middle">average of your samples {fmt(avg, 1)}</text></>}
          <XAxis x={x} y={axisY} lo={0} hi={160} label="" digits={0} />
        </svg>
        <div className="st-controls">
          <label>method <select value={method} onChange={e => setMethod(e.target.value)}>{Object.entries(METHODS).map(([m, d]) => <option key={m} value={m}>{d.label}</option>)}</select></label>
          <label>sample size <input type="range" min={5} max={400} step={5} value={n} onChange={e => setN(Number(e.target.value))} aria-label="Sample size" /> <strong>{n}</strong></label>
          <button type="button" className="st-primary" onClick={() => drawSamples(1)}>Draw a sample</button>
          <button type="button" onClick={() => drawSamples(20)}>Draw 20</button>
          <button type="button" className="st-ghost" onClick={() => setHistory(h => ({ ...h, [key]: [] }))} disabled={!means.length}>Clear</button>
        </div>
        <p className="st-muted">{METHODS[method].about}</p>
      </section>
      <LiveCode code={code} note="The same idea in NumPy. NumPy has its own random numbers, so its values differ from the picture's, but each method's pattern is the same." />
    </div>
    <div className="st-play-side">
      <Readout stats={[['samples drawn', means.length], ['true mean', POP_MEAN, 'median'], ['average of sample means', avg, 'mean'], ['miss (bias)', state.bias, 'spread'], ['wobble (std of means)', state.spread, 'spread']]} />
      <Formula title="Two kinds of error">
        <p className="st-muted"><strong>Wobble</strong> (sampling error): random samples land on both sides of the truth, and less far as n grows, about σ/√n. <strong>Bias</strong>: a method that favours some riders misses on the same side every time, and a bigger sample does not fix it.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </div>
  </div>
}
