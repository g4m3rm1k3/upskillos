// How each kind of Data Bench result is shown: tables, charts, a test with its null distribution and
// shaded p-value, ANOVA and Tukey, regression with residuals, simulations. Everything is drawn from the
// plain numbers a tool returned, so a pinned result redraws the same after a reload.
import { useState } from 'react'
import { XAxis, YAxis, padded, scale, useSvgPoint } from '../chart.jsx'
import { boxStats, histogram, mean } from '../stats.js'
import { Tex } from '../Study.jsx'
import { distribution } from './distributions.js'
import { SUMMARY_STATS, verdict } from './tools.js'

const PALETTE = ['var(--app-chart-blue)', 'var(--app-chart-orange)', 'var(--app-chart-purple)', 'var(--app-chart-green)', 'var(--app-chart-red)', 'var(--app-chart-teal)']
export const colorOf = i => PALETTE[i % PALETTE.length]

/** A number for a table: up to `d` decimals, no trailing zeros; very small or large in exponent form. */
export function num(x, d = 4) {
  if (x === null || x === undefined) return '—'
  if (typeof x !== 'number') return String(x)
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—'
  if (x !== 0 && (Math.abs(x) < 1e-4 || Math.abs(x) >= 1e7)) return x.toExponential(3).replace('e', '×10^')
  return String(Number(x.toFixed(d)))
}
export const pval = p => (!Number.isFinite(p) ? '—' : p < 0.0001 ? '< 0.0001' : num(p, 4))
// A pinned result is JSON: an open end of an interval comes back as null.
const lo = v => (v === null ? -Infinity : v)
const hi = v => (v === null ? Infinity : v)

const W = 640, H = 260, M = { l: 56, r: 18, t: 16, b: 46 }

function Frame({ children, label, height = H, svgRef, ...rest }) {
  return <svg ref={svgRef} className="sb-chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} {...rest}>{children}</svg>
}

// ── Charts ───────────────────────────────────────────────────────────────────────────────────

function Hist({ r }) {
  const h = histogram(r.values, r.bins), n = r.values.length
  const density = r.density || r.normal
  const heights = h.counts.map(c => (density ? c / (n * h.width) : c))
  const m = mean(r.values), s = Math.sqrt(r.values.reduce((a, v) => a + (v - m) ** 2, 0) / (n - 1))
  const curve = r.normal && s > 0 ? Array.from({ length: 121 }, (_, i) => { const x = h.edges[0] + (i / 120) * (h.edges[h.edges.length - 1] - h.edges[0]); return [x, Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI))] }) : []
  const top = Math.max(...heights, ...curve.map(c => c[1])) * 1.1 || 1
  const x = scale([h.edges[0], h.edges[h.edges.length - 1]], [M.l, W - M.r]), y = scale([0, top], [H - M.b, M.t])
  return <Frame label={`Histogram of ${r.name}, ${r.bins} bins`}>
    <YAxis y={y} x={M.l} lo={0} hi={top} grid width={W - M.l - M.r} label={density ? 'density' : 'count'} />
    {heights.map((v, i) => <rect key={i} className="sb-bar" x={x(h.edges[i]) + 0.5} width={Math.max(0, x(h.edges[i + 1]) - x(h.edges[i]) - 1)} y={y(v)} height={y(0) - y(v)}><title>{`${num(h.edges[i])} to ${num(h.edges[i + 1])}: ${h.counts[i]}`}</title></rect>)}
    {curve.length > 0 && <path className="sb-fit" d={curve.map(([a, b], i) => `${i ? 'L' : 'M'}${x(a)},${y(b)}`).join('')} />}
    <line className="sb-mean" x1={x(m)} x2={x(m)} y1={M.t} y2={H - M.b} /><text className="sb-tag sb-mean-text" x={x(m) + 4} y={M.t + 10}>mean {num(m, 2)}</text>
    <XAxis x={x} y={H - M.b} lo={h.edges[0]} hi={h.edges[h.edges.length - 1]} label={r.name} />
  </Frame>
}

function Boxes({ r }) {
  const all = r.series.flatMap(s => s.values), [a, b] = padded(all, 0.05)
  const rowH = 46, height = M.t + r.series.length * rowH + M.b
  const x = scale([a, b], [M.l + 60, W - M.r])
  return <Frame label={`Box plots of ${r.name}`} height={height}>
    {r.series.map((s, i) => {
      const k = boxStats(s.values), cy = M.t + i * rowH + rowH / 2
      return <g key={s.name} style={{ '--c': colorOf(i) }}>
        <text className="sb-cat" x={M.l + 52} y={cy} dy="0.32em" textAnchor="end">{s.name}</text>
        <line className="sb-whisker" x1={x(k.whiskerLow)} x2={x(k.q1)} y1={cy} y2={cy} /><line className="sb-whisker" x1={x(k.q3)} x2={x(k.whiskerHigh)} y1={cy} y2={cy} />
        <line className="sb-whisker" x1={x(k.whiskerLow)} x2={x(k.whiskerLow)} y1={cy - 8} y2={cy + 8} /><line className="sb-whisker" x1={x(k.whiskerHigh)} x2={x(k.whiskerHigh)} y1={cy - 8} y2={cy + 8} />
        <rect className="sb-box" x={x(k.q1)} y={cy - 14} width={Math.max(1, x(k.q3) - x(k.q1))} height={28} rx="3"><title>{`${s.name}: min ${num(k.min)}, Q1 ${num(k.q1)}, median ${num(k.median)}, Q3 ${num(k.q3)}, max ${num(k.max)}`}</title></rect>
        <line className="sb-median" x1={x(k.median)} x2={x(k.median)} y1={cy - 14} y2={cy + 14} />
        {k.outliers.map((o, j) => <circle key={j} className="sb-outlier" cx={x(o)} cy={cy} r="4"><title>{`outlier ${num(o)}`}</title></circle>)}
      </g>
    })}
    <XAxis x={x} y={height - M.b} lo={a} hi={b} label={r.name} />
  </Frame>
}

function Dots({ r }) {
  const all = r.series.flatMap(s => s.values), [a, b] = padded(all, 0.05)
  const x = scale([a, b], [M.l + 60, W - M.r]), cell = 9
  const stacks = r.series.map(s => { const seen = new Map(); return s.values.map(v => { const k = Math.round(x(v) / cell); const n = seen.get(k) ?? 0; seen.set(k, n + 1); return [v, n] }) })
  const rowH = Math.max(60, Math.min(140, (Math.max(...stacks.map(st => Math.max(0, ...st.map(p => p[1])))) + 2) * cell))
  const height = M.t + r.series.length * rowH + M.b
  return <Frame label={`Dot plot of ${r.name}`} height={height}>
    {r.series.map((s, i) => {
      const base = M.t + (i + 1) * rowH - 6
      return <g key={s.name} style={{ '--c': colorOf(i) }}>
        {r.series.length > 1 && <text className="sb-cat" x={M.l + 52} y={base - 4} textAnchor="end">{s.name}</text>}
        <line className="sb-baseline" x1={M.l + 60} x2={W - M.r} y1={base + 5} y2={base + 5} />
        {stacks[i].map(([v, n], j) => <circle key={j} className="sb-dot" cx={x(v)} cy={base - n * cell} r={cell / 2 - 0.5}><title>{num(v)}</title></circle>)}
        <path className="sb-mean-mark" d={`M${x(mean(s.values))},${base + 6} l-5,9 h10 z`} />
      </g>
    })}
    <XAxis x={x} y={height - M.b} lo={a} hi={b} label={r.name} />
  </Frame>
}

function Scatter({ r }) {
  const xs = r.points.map(p => p[0]), ys = r.points.map(p => p[1])
  const [x0, x1] = padded(xs), [y0, y1] = padded(ys)
  const x = scale([x0, x1], [M.l, W - M.r]), y = scale([y0, y1], [H - M.b, M.t])
  const cats = r.by ? [...new Set(r.points.map(p => p[2]))].sort() : []
  const mx = mean(xs), my = mean(ys), sxx = xs.reduce((a, v) => a + (v - mx) ** 2, 0)
  const slope = xs.reduce((a, v, i) => a + (v - mx) * (ys[i] - my), 0) / sxx, icept = my - slope * mx
  return <>
    <Frame label={`Scatter plot of ${r.y} against ${r.x}`}>
      <YAxis y={y} x={M.l} lo={y0} hi={y1} grid width={W - M.l - M.r} label={r.y} />
      {r.points.map((p, i) => <circle key={i} className="sb-point" style={{ '--c': colorOf(r.by ? cats.indexOf(p[2]) : 0) }} cx={x(p[0])} cy={y(p[1])} r="4.5"><title>{`(${num(p[0])}, ${num(p[1])})${p[2] ? ` ${p[2]}` : ''}`}</title></circle>)}
      {r.fit && sxx > 0 && <line className="sb-fit" x1={x(x0)} x2={x(x1)} y1={y(icept + slope * x0)} y2={y(icept + slope * x1)} />}
      <XAxis x={x} y={H - M.b} lo={x0} hi={x1} label={r.x} />
    </Frame>
    {cats.length > 0 && <Legend names={cats} />}
    <p className="sb-note">r = {num(r.r, 4)}{r.fit && sxx > 0 ? `; least-squares line ŷ = ${num(icept, 4)} ${slope < 0 ? '−' : '+'} ${num(Math.abs(slope), 4)}·x` : ''}</p>
  </>
}

function Legend({ names }) {
  return <ul className="sb-legend">{names.map((n, i) => <li key={n} style={{ '--c': colorOf(i) }}><i />{n}</li>)}</ul>
}

function Bars({ r }) {
  const top = Math.max(...r.heights, 0) * 1.12 || 1, bottom = Math.min(0, ...r.heights)
  const y = scale([bottom, top], [H - M.b, M.t]), band = (W - M.l - M.r) / r.labels.length
  return <Frame label={`Bar chart, ${r.name}`}>
    <YAxis y={y} x={M.l} lo={bottom} hi={top} grid width={W - M.l - M.r} />
    {r.labels.map((l, i) => <g key={l}>
      <rect className="sb-bar" style={{ '--c': colorOf(i) }} x={M.l + i * band + band * 0.15} width={band * 0.7} y={y(Math.max(0, r.heights[i]))} height={Math.abs(y(r.heights[i]) - y(0))}><title>{`${l}: ${num(r.heights[i])}`}</title></rect>
      <text className="sb-cat" x={M.l + (i + 0.5) * band} y={H - M.b + 16} textAnchor="middle">{l.length > 12 ? `${l.slice(0, 11)}…` : l}</text>
      <text className="sb-tag" x={M.l + (i + 0.5) * band} y={y(Math.max(0, r.heights[i])) - 5} textAnchor="middle">{num(r.heights[i], 2)}</text>
    </g>)}
    <line className="sb-baseline" x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} />
  </Frame>
}

function Pie({ r }) {
  const total = r.heights.reduce((a, b) => a + b, 0) || 1, cx = 160, cy = H / 2, R = 100
  let angle = -Math.PI / 2
  return <Frame label={`Pie chart of ${r.name}`}>
    {r.labels.map((l, i) => {
      const a0 = angle, a1 = angle + (2 * Math.PI * r.heights[i]) / total; angle = a1
      const large = a1 - a0 > Math.PI ? 1 : 0
      const d = r.heights[i] === total ? `M${cx},${cy - R} A${R},${R} 0 1 1 ${cx - 0.01},${cy - R} Z` : `M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 ${large} 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z`
      return <path key={l} className="sb-slice" style={{ '--c': colorOf(i) }} d={d}><title>{`${l}: ${r.heights[i]} (${num((100 * r.heights[i]) / total, 1)}%)`}</title></path>
    })}
    {r.labels.map((l, i) => <g key={l} transform={`translate(320,${40 + i * 24})`} style={{ '--c': colorOf(i) }}><rect className="sb-swatch" width="12" height="12" y="-10" rx="2" /><text className="sb-cat" x="20">{l}: {r.heights[i]} ({num((100 * r.heights[i]) / total, 1)}%)</text></g>)}
  </Frame>
}

function Line({ r }) {
  const xs = r.points.map(p => p[0]), ys = r.points.map(p => p[1])
  const [x0, x1] = padded(xs, 0.03), [y0, y1] = padded(ys)
  const x = scale([x0, x1], [M.l, W - M.r]), y = scale([y0, y1], [H - M.b, M.t])
  return <Frame label={`Line chart of ${r.y} by ${r.x}`}>
    <YAxis y={y} x={M.l} lo={y0} hi={y1} grid width={W - M.l - M.r} label={r.y} />
    <path className="sb-line" d={r.points.map((p, i) => `${i ? 'L' : 'M'}${x(p[0])},${y(p[1])}`).join('')} />
    {r.points.map((p, i) => <circle key={i} className="sb-point" cx={x(p[0])} cy={y(p[1])} r="3"><title>{`(${num(p[0])}, ${num(p[1])})`}</title></circle>)}
    <XAxis x={x} y={H - M.b} lo={x0} hi={x1} label={r.x} />
  </Frame>
}

function QQ({ r }) {
  const t = r.points.map(p => p[0]), v = r.points.map(p => p[1])
  const [x0, x1] = padded(t), [y0, y1] = padded([...v, r.mean + r.sd * x0, r.mean + r.sd * x1])
  const x = scale([x0, x1], [M.l, W - M.r]), y = scale([y0, y1], [H - M.b, M.t])
  return <>
    <Frame label={`Normal Q-Q plot of ${r.name}`}>
      <YAxis y={y} x={M.l} lo={y0} hi={y1} grid width={W - M.l - M.r} label={r.name} />
      <line className="sb-fit" x1={x(x0)} x2={x(x1)} y1={y(r.mean + r.sd * x0)} y2={y(r.mean + r.sd * x1)} />
      {r.points.map((p, i) => <circle key={i} className="sb-point" cx={x(p[0])} cy={y(p[1])} r="3.5"><title>{num(p[1])}</title></circle>)}
      <XAxis x={x} y={H - M.b} lo={x0} hi={x1} label="normal quantile (z)" />
    </Frame>
    <p className="sb-note">Points near the line: close to normal. A bow means skew; ends bending away from the line mean heavier or lighter tails than a normal.</p>
  </>
}

const CHARTS = { hist: Hist, box: Boxes, dots: Dots, scatter: Scatter, bar: Bars, pie: Pie, line: Line, qq: QQ }

// ── A distribution with a shaded region ──────────────────────────────────────────────────────

/** The curve (or bars) of a distribution with the region shaded. `onMove(which, value)` makes the cutoffs draggable. */
export function DistPicture({ name, params, region, a, b, stat, onMove, label }) {
  const d = distribution(name, params)
  const { svg, drag } = useSvgPoint()
  if (!d) return null
  // A count's bars are centred on whole numbers: half a step of room each side keeps the end bars inside the axes.
  const edge = d.discrete ? 0.5 : 0
  const loX = Math.min(d.lo, Number.isFinite(stat) ? stat - 0.5 : d.lo) - edge, hiX = Math.max(d.hi, Number.isFinite(stat) ? stat + 0.5 : d.hi) + edge
  const x = scale([loX, hiX], [M.l, W - M.r])
  const lowCut = Math.min(a, b ?? a), highCut = Math.max(a, b ?? a)
  const inside = v => (region === 'below' ? v <= a : region === 'above' ? v >= a : region === 'between' ? v >= lowCut && v <= highCut : region === 'outside' ? v <= lowCut || v >= highCut : region === 'two-tail' ? Math.abs(v) >= Math.abs(a) : false)
  let shapes, top
  if (d.discrete) {
    const ks = []; for (let k = Math.max(0, Math.ceil(loX)); k <= Math.floor(hiX); k++) ks.push(k)
    top = Math.max(...ks.map(d.pdf)) * 1.15
    const y = scale([0, top], [H - M.b, M.t]), w = Math.max(2, (x(1) - x(0)) * 0.8)
    shapes = <>{ks.map(k => <rect key={k} className={inside(k) ? 'sb-area-bar sb-in' : 'sb-area-bar'} x={x(k) - w / 2} width={w} y={y(d.pdf(k))} height={y(0) - y(d.pdf(k))}><title>{`P(X = ${k}) = ${num(d.pdf(k))}`}</title></rect>)}<YAxis y={y} x={M.l} lo={0} hi={top} width={W - M.l - M.r} grid /></>
  } else {
    const xs = Array.from({ length: 241 }, (_, i) => loX + (i / 240) * (hiX - loX))
    const ys = xs.map(v => d.pdf(v)).map(v => (Number.isFinite(v) ? v : 0))
    // The peak, leaving out the first few points: a chi-square or F with small df runs to infinity at 0.
    top = Math.max(...ys.slice(4)) * 1.15 || 1
    const y = scale([0, top], [H - M.b, M.t]), cy = v => y(Math.min(v, top))
    const area = []
    xs.forEach((v, i) => { if (inside(v)) area.push(i) })
    const runs = []; let cur = []
    area.forEach((i, j) => { if (j && i !== area[j - 1] + 1) { runs.push(cur); cur = [] } cur.push(i) }); if (cur.length) runs.push(cur)
    shapes = <>
      {runs.map((run, k) => <path key={k} className="sb-area" d={`M${x(xs[run[0]])},${y(0)} ${run.map(i => `L${x(xs[i])},${cy(ys[i])}`).join(' ')} L${x(xs[run[run.length - 1]])},${y(0)} Z`} />)}
      <path className="sb-curve" d={xs.map((v, i) => `${i ? 'L' : 'M'}${x(v)},${cy(ys[i])}`).join('')} />
    </>
  }
  const cut = (v, which) => Number.isFinite(v) && v >= loX && v <= hiX && <g className={onMove ? 'sb-cut sb-draggable' : 'sb-cut'} transform={`translate(${x(v)},0)`}
    {...(onMove ? { ...drag(p => onMove(which, d.discrete ? Math.round(x.invert(p.x)) : +x.invert(p.x).toFixed(3))), tabIndex: 0, role: 'slider', 'aria-label': `cutoff ${which}`, 'aria-valuenow': v, onKeyDown: e => { const s = d.discrete ? 1 : (hiX - loX) / 200; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); onMove(which, +(v + (e.key === 'ArrowRight' ? s : -s)).toFixed(3)) } } } : {})}>
    <line y1={M.t} y2={H - M.b} /><rect x="-7" y={M.t} width="14" height={H - M.b - M.t} fill="transparent" /><text y={H - M.b + 30} textAnchor="middle">{num(v, 3)}</text>
  </g>
  return <Frame svgRef={svg} label={label ?? `${d.label} distribution with the region shaded`}>
    {shapes}
    {Number.isFinite(stat) && <g className="sb-stat"><line x1={x(stat)} x2={x(stat)} y1={M.t} y2={H - M.b} /><text x={x(stat) + 4} y={M.t + 10}>observed {num(stat, 3)}</text></g>}
    {region !== 'two-tail' && region !== 'none' && cut(a, 'a')}
    {(region === 'between' || region === 'outside') && cut(b, 'b')}
    <XAxis x={x} y={H - M.b} lo={loX} hi={hiX} />
  </Frame>
}

const REGION_TEXT = { below: (a) => `P(X ≤ ${a})`, above: (a) => `P(X ≥ ${a})`, between: (a, b) => `P(${Math.min(a, b)} ≤ X ≤ ${Math.max(a, b)})`, outside: (a, b) => `P(X ≤ ${Math.min(a, b)} or X ≥ ${Math.max(a, b)})` }

function DistView({ r, onChange }) {
  const d = distribution(r.dist, r.params)
  const move = onChange && ((which, v) => onChange(which === 'a' ? { a: v } : { b: v }))
  return <>
    <DistPicture name={r.dist} params={r.params} region={r.region} a={r.a} b={r.b} onMove={r.mode === 'prob' ? move : null} />
    <div className="sb-big">
      {r.mode === 'value'
        ? <><span>{r.side === 'middle' ? `The middle ${r.area} lies between` : `The value with ${r.area} of the area ${r.side} it`}</span><strong>{r.cut.map(c => num(c, 4)).join(' and ')}</strong></>
        : <><span>{REGION_TEXT[r.region](num(r.a, 4), num(r.b, 4))}</span><strong>{num(r.p, 6)}</strong></>}
    </div>
    {d && <p className="sb-note">{d.label}: mean {num(d.mean, 4)}, standard deviation {num(d.sd, 4)}.{r.mode === 'prob' && onChange ? ' Drag a cutoff line, or focus it and use the arrow keys.' : ''}{d.discrete ? ' For a count, "at least" and "at most" include the value itself.' : ' For a continuous variable, P(X = a) is 0, so ≤ and < give the same area.'}</p>}
  </>
}

// ── Tests ────────────────────────────────────────────────────────────────────────────────────

const NULL_DIST = r => (r.statName === 't' ? ['t', { df: r.df }] : r.statName === 'z' ? ['normal', { mu: 0, sigma: 1 }] : r.statName === 'χ²' || r.statName === 'H' ? ['chi2', { k: r.df }] : r.statName === 'F' ? ['f', { d1: r.df[0], d2: r.df[1] }] : null)

function TestPicture({ r }) {
  const nd = NULL_DIST(r)
  if (!nd || !Number.isFinite(r.stat)) return null
  const region = r.alt === 'two-sided' ? 'two-tail' : r.alt === 'less' ? 'below' : 'above'
  return <figure className="sb-figure">
    <DistPicture name={nd[0]} params={nd[1]} region={region} a={r.stat} stat={r.stat} label={`The ${r.statName} distribution if H₀ is true, with the p-value shaded`} />
    <figcaption>If H₀ were true, the {r.statName} statistic would follow this curve{r.df !== null ? ` (df ${Array.isArray(r.df) ? r.df.map(v => num(v, 2)).join(', ') : num(r.df, 2)})` : ''}. The shaded area, {r.alt === 'two-sided' ? 'both tails as far out as' : 'the tail beyond'} the observed value, is the p-value.</figcaption>
  </figure>
}

function Alpha({ value, onChange }) {
  return <label className="sb-alpha">α <select value={value} onChange={e => onChange(Number(e.target.value))}>{[0.01, 0.05, 0.1].map(a => <option key={a} value={a}>{a}</option>)}</select></label>
}

function TestView({ r }) {
  const [alpha, setAlpha] = useState(r.alpha ?? 0.05)
  const ci = r.ci && [lo(r.ci[0]), hi(r.ci[1])]
  return <>
    {r.h0 && <div className="sb-hyp"><span><b>H₀</b> {r.h0}</span><span><b>Hₐ</b> {r.ha}</span></div>}
    <div className="sb-keys">
      <div><span>{r.statName}</span><strong>{num(r.stat, 4)}</strong></div>
      {r.df !== null && r.df !== undefined && <div><span>df</span><strong>{Array.isArray(r.df) ? r.df.map(v => num(v, 2)).join(', ') : num(r.df, 3)}</strong></div>}
      <div className={r.p < alpha ? 'sb-key-hot' : ''}><span>p-value</span><strong>{pval(r.p)}</strong></div>
      {r.estimate !== undefined && <div><span>{r.estimateName}</span><strong>{num(r.estimate, 4)}</strong></div>}
      {ci && <div className="sb-wide"><span>{Math.round(r.conf * 100)}% {r.alt === 'two-sided' ? 'interval' : 'bound'} for {r.param}</span><strong>({num(ci[0], 4)}, {num(ci[1], 4)})</strong></div>}
    </div>
    <p className="sb-verdict"><Alpha value={alpha} onChange={setAlpha} /> {verdict(r, alpha)}</p>
    {ci && r.alt === 'two-sided' && <p className="sb-note">The interval: we are {Math.round(r.conf * 100)}% confident that {r.param} is between {num(ci[0], 4)} and {num(ci[1], 4)}. "Confident" is about the method: {Math.round(r.conf * 100)}% of intervals built this way catch the true value.</p>}
    {r.warnings?.map(w => <p key={w} className="sb-warn">{w}</p>)}
    <TestPicture r={r} />
    {r.rows && <details className="sb-details"><summary>The numbers that went in</summary><table className="st-table sb-kv"><tbody>{r.rows.map(([k, v]) => <tr key={k}><th className="st-text">{k}</th><td>{num(v, 5)}</td></tr>)}</tbody></table></details>}
  </>
}

function ChiView({ r }) {
  return <>
    {r.table
      ? <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">{r.rowName ?? ''} \ {r.colName ?? ''}</th>{r.colLevels.map(c => <th key={c}>{c}</th>)}<th>total</th></tr></thead>
        <tbody>{r.table.map((row, i) => <tr key={i}><th className="st-text">{r.rowLevels[i]}</th>{row.map((v, j) => <td key={j}>{v} <span className="sb-exp">({num(r.expected[i][j], 2)})</span></td>)}<td>{row.reduce((a, b) => a + b, 0)}</td></tr>)}</tbody></table></div>
      : <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">category</th><th>observed</th><th>expected</th><th>(O − E)² / E</th></tr></thead>
        <tbody>{r.labels.map((l, i) => <tr key={l}><th className="st-text">{l}</th><td>{r.observed[i]}</td><td>{num(r.expected[i], 3)}</td><td>{num(r.contributions[i], 4)}</td></tr>)}</tbody></table></div>}
    {r.table && <p className="sb-note">Each cell: the observed count, and in brackets the count expected if the variables were independent (row total × column total ÷ grand total).</p>}
    <TestView r={r} />
  </>
}

function AnovaView({ r }) {
  const all = r.samples.flatMap(s => s.values), [a, b] = padded(all, 0.08)
  const x = scale([a, b], [M.l + 70, W - M.r]), rowH = 34, height = M.t + r.samples.length * rowH + M.b
  return <>
    <Frame label={`${r.name} by ${r.by}: each value, and each group's mean`} height={height}>
      {r.samples.map((s, i) => { const cy = M.t + i * rowH + rowH / 2; const m = mean(s.values); return <g key={s.name} style={{ '--c': colorOf(i) }}>
        <text className="sb-cat" x={M.l + 62} y={cy} dy="0.32em" textAnchor="end">{s.name}</text>
        {s.values.map((v, j) => <circle key={j} className="sb-dot sb-faint" cx={x(v)} cy={cy + ((j * 7) % 13) - 6} r="3.5" />)}
        <line className="sb-group-mean" x1={x(m)} x2={x(m)} y1={cy - 13} y2={cy + 13} />
      </g> })}
      <line className="sb-grand" x1={x(mean(all))} x2={x(mean(all))} y1={M.t} y2={height - M.b} />
      <XAxis x={x} y={height - M.b} lo={a} hi={b} label={`${r.name} (bars: group means; dashed: grand mean)`} />
    </Frame>
    <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">source</th><th>SS</th><th>df</th><th>MS</th><th>F</th><th>p</th></tr></thead>
      <tbody>{r.table.map(t => <tr key={t.source}><th className="st-text">{t.source}</th><td>{num(t.ss, 4)}</td><td>{t.df}</td><td>{num(t.ms, 4)}</td><td>{num(t.F, 4)}</td><td>{t.p === undefined ? '' : pval(t.p)}</td></tr>)}</tbody></table></div>
    <TestView r={{ ...r, alpha: r.alpha }} />
    <h4 className="sb-h4">Tukey's HSD: which pairs differ (α = {r.alpha})</h4>
    <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">group 1</th><th className="st-text">group 2</th><th>mean diff (2 − 1)</th><th>lower</th><th>upper</th><th>p adj</th><th className="st-text">reject</th></tr></thead>
      <tbody>{r.tukey.pairs.map(p => <tr key={`${p.group1}-${p.group2}`} className={p.reject ? 'st-hi' : ''}><td className="st-text">{p.group1}</td><td className="st-text">{p.group2}</td><td>{num(p.diff, 4)}</td><td>{num(p.lower, 4)}</td><td>{num(p.upper, 4)}</td><td>{pval(p.p)}</td><td className="st-text">{p.reject ? 'yes' : 'no'}</td></tr>)}</tbody></table></div>
    <p className="sb-note">A pair differs when its interval leaves out 0. Tukey's method keeps the chance of any false alarm across all {r.tukey.pairs.length} comparisons at α, which separate t tests would not.</p>
  </>
}

function RegressionView({ r }) {
  const eq = `${r.y} = ${r.coefficients.map((c, j) => (j === 0 ? num(c.coef, 4) : `${c.coef < 0 ? '−' : '+'} ${num(Math.abs(c.coef), 4)}·${c.name}`)).join(' ')}`
  const xs = r.fitted, ys = r.residuals
  const [x0, x1] = padded(xs), [y0, y1] = padded(ys.map(Math.abs).flatMap(v => [v, -v]))
  const x = scale([x0, x1], [M.l, W - M.r]), y = scale([y0, y1], [H - M.b, M.t])
  return <>
    <p className="sb-equation">{eq}</p>
    <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">term</th><th>coef</th><th>std err</th><th>t</th><th>p</th><th>{Math.round(r.conf * 100)}% lower</th><th>upper</th></tr></thead>
      <tbody>{r.coefficients.map(c => <tr key={c.name}><th className="st-text">{c.name}</th><td>{num(c.coef, 4)}</td><td>{num(c.se, 4)}</td><td>{num(c.t, 3)}</td><td>{pval(c.p)}</td><td>{num(c.lower, 4)}</td><td>{num(c.upper, 4)}</td></tr>)}</tbody></table></div>
    <div className="sb-keys">
      <div><span>R²</span><strong>{num(r.r2, 4)}</strong></div><div><span>adjusted R²</span><strong>{num(r.adjR2, 4)}</strong></div>
      <div><span>residual sd s</span><strong>{num(r.s, 4)}</strong></div><div><span>F ({r.k}, {r.dfe})</span><strong>{num(r.F, 3)}</strong></div><div><span>p (F)</span><strong>{pval(r.pF)}</strong></div><div><span>n</span><strong>{r.n}</strong></div>
    </div>
    <p className="sb-note">R² = {num(r.r2, 3)}: the model accounts for {num(100 * r.r2, 1)}% of the variation in {r.y}. Each slope is the change in {r.y} for one more unit of its x{r.k > 1 ? ', with the other predictors held fixed' : ''}; its p-value tests whether that slope is 0.</p>
    {r.atError && <p className="sb-warn">{r.atError}</p>}
    {r.prediction && <div className="sb-keys">
      <div className="sb-wide"><span>prediction at {r.xs.map((n, i) => `${n} = ${r.prediction.at[i]}`).join(', ')}</span><strong>{num(r.prediction.fit, 4)}</strong></div>
      <div className="sb-wide"><span>{Math.round(r.conf * 100)}% interval for the mean {r.y} there</span><strong>({num(r.prediction.mean[0], 4)}, {num(r.prediction.mean[1], 4)})</strong></div>
      <div className="sb-wide"><span>{Math.round(r.conf * 100)}% prediction interval for one new case</span><strong>({num(r.prediction.obs[0], 4)}, {num(r.prediction.obs[1], 4)})</strong></div>
    </div>}
    {r.k === 1 && <Scatter r={{ x: r.xs[0], y: r.y, points: r.rows.map(row => [row[1], row[0], '']), fit: true, r: Math.sign(r.coefficients[1].coef) * Math.sqrt(r.r2) }} />}
    <h4 className="sb-h4">Residuals against fitted values</h4>
    <Frame label="Residuals against fitted values">
      <YAxis y={y} x={M.l} lo={y0} hi={y1} grid width={W - M.l - M.r} label="residual" />
      <line className="sb-baseline" x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} />
      {xs.map((v, i) => <circle key={i} className="sb-point" cx={x(v)} cy={y(ys[i])} r="3.5"><title>{`fitted ${num(v)}, residual ${num(ys[i])}`}</title></circle>)}
      <XAxis x={x} y={H - M.b} lo={x0} hi={x1} label="fitted value" />
    </Frame>
    <p className="sb-note">A shapeless band around 0 is what the model assumes. A curve means a straight line is the wrong shape; a funnel means the spread changes with the fitted value.</p>
  </>
}

// ── Describe ─────────────────────────────────────────────────────────────────────────────────

function SummaryView({ r }) {
  return <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">statistic</th>{r.rows.map(row => <th key={row.label}>{row.label}</th>)}</tr></thead>
    <tbody>{SUMMARY_STATS.map(([k, label]) => <tr key={k}><th className="st-text">{label}</th>{r.rows.map(row => <td key={row.label}>{num(row.stats[k], 4)}</td>)}</tr>)}</tbody></table></div>
}

function FrequencyView({ r }) {
  let cum = 0
  const top = Math.max(...r.counts, 1)
  return <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">{r.name}{r.binned ? ' (bin)' : ''}</th><th>count</th><th>relative</th><th>cumulative</th><th className="st-text" aria-hidden="true" /></tr></thead>
    <tbody>{r.labels.map((l, i) => { cum += r.counts[i]; return <tr key={l}><th className="st-text">{l}</th><td>{r.counts[i]}</td><td>{num(r.counts[i] / r.total, 4)}</td><td>{num(cum / r.total, 4)}</td><td className="st-text"><i className="sb-inline-bar" style={{ width: `${(100 * r.counts[i]) / top}px` }} /></td></tr> })}
      <tr><th className="st-text">total</th><td>{r.total}</td><td>1</td><td /><td /></tr></tbody></table></div>
}

function CrosstabView({ r }) {
  const rowT = r.counts.map(row => row.reduce((a, b) => a + b, 0)), colT = r.colLevels.map((_, j) => r.counts.reduce((a, row) => a + row[j], 0)), total = rowT.reduce((a, b) => a + b, 0)
  return <>
    <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">{r.rowName} \ {r.colName}</th>{r.colLevels.map(c => <th key={c}>{c}</th>)}<th>total</th></tr></thead>
      <tbody>{r.counts.map((row, i) => <tr key={i}><th className="st-text">{r.rowLevels[i]}</th>{row.map((v, j) => <td key={j}>{v} <span className="sb-exp">{num((100 * v) / rowT[i], 1)}%</span></td>)}<td>{rowT[i]}</td></tr>)}
        <tr><th className="st-text">total</th>{colT.map((v, j) => <td key={j}>{v}</td>)}<td>{total}</td></tr></tbody></table></div>
    <p className="sb-note">The percentages are of each row's total: compare them down a column to see whether {r.colName} depends on {r.rowName}.</p>
  </>
}

function MatrixView({ r }) {
  return <><div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text" />{r.names.map(n => <th key={n}>{n}</th>)}</tr></thead>
    <tbody>{r.names.map((n, i) => <tr key={n}><th className="st-text">{n}</th>{r.r[i].map((v, j) => <td key={j} className="sb-corr" style={{ '--strength': `${Math.round(Math.abs(v) * 55)}%`, '--c': v < 0 ? 'var(--app-chart-red)' : 'var(--app-chart-blue)' }}>{num(v, 3)}</td>)}</tr>)}</tbody></table></div>
    <p className="sb-note">{r.n} rows with every column filled. Blue is positive, red negative; the stronger the colour, the closer |r| is to 1.</p></>
}

function PositionView({ r }) {
  return <>
    <Dots r={{ name: r.name, series: [{ name: r.name, values: r.values }] }} />
    <div className="sb-keys">
      <div><span>z-score of {r.x}</span><strong>{num(r.z, 4)}</strong></div>
      <div><span>percentile rank</span><strong>{num(100 * r.rank, 2)}%</strong></div>
      <div><span>{r.p}th percentile</span><strong>{num(r.atP, 4)}</strong></div>
      <div><span>mean, sd</span><strong>{num(r.mean, 3)}, {num(r.sd, 3)}</strong></div>
    </div>
    <p className="sb-note">{r.x} is {num(Math.abs(r.z), 2)} standard deviations {r.z >= 0 ? 'above' : 'below'} the mean; {num(100 * r.rank, 1)}% of the values are at or below it.{Math.abs(r.z) > 2 ? ' More than 2 sd from the mean is unusual.' : ''}</p>
  </>
}

// ── Simulations and planning ─────────────────────────────────────────────────────────────────

function SamplingView({ r }) {
  const ordered = [...r.stats].sort((a, b) => a - b), q = p => ordered[Math.min(ordered.length - 1, Math.floor(p * ordered.length))]
  return <>
    <Hist r={{ name: `${r.stat} of each sample (n = ${r.n})`, values: r.stats, bins: 40, normal: r.stat === 'mean' }} />
    <div className="sb-keys">
      <div><span>samples</span><strong>{r.reps}</strong></div>
      <div><span>mean of the {r.stat}s</span><strong>{num(r.mean, 4)}</strong></div>
      <div><span>population mean</span><strong>{num(r.popMean, 4)}</strong></div>
      <div><span>sd of the {r.stat}s (standard error)</span><strong>{num(r.se, 4)}</strong></div>
      {r.stat === 'mean' && <div><span>σ / √n</span><strong>{num(r.theorySe, 4)}</strong></div>}
      {r.from === 'column' && <div className="sb-wide"><span>95% bootstrap interval (2.5th to 97.5th percentile)</span><strong>({num(q(0.025), 4)}, {num(q(0.975), 4)})</strong></div>}
    </div>
    <p className="sb-note">Drawn from {r.label}. {r.stat === 'mean' ? `The central limit theorem: the means pile up in a normal shape around μ with spread σ/√n, even when the population is not normal. Make n small to see it fail, large to see it tighten.` : 'Medians vary too, and with no formula as simple as σ/√n: simulation is how you see it.'}</p>
    <h4 className="sb-h4">One of the samples</h4>
    <Hist r={{ name: 'values in one sample', values: r.example, bins: Math.min(30, Math.max(5, Math.round(Math.sqrt(r.example.length)))) }} />
  </>
}

function CoverageView({ r }) {
  const all = r.intervals.flatMap(([a, b]) => [a, b]), [a, b] = padded(all, 0.03)
  const x = scale([a, b], [M.l, W - M.r]), height = 100 * 3.2 + M.t + M.b
  return <>
    <div className="sb-big"><span>intervals that caught the true mean μ = {r.mu}</span><strong>{r.hits} of 100</strong></div>
    <Frame label={`100 confidence intervals; ${r.hits} contain the true mean`} height={height}>
      {r.intervals.map(([l, h, m], i) => { const hit = l <= r.mu && r.mu <= h; const yy = M.t + i * 3.2 + 1.6; return <g key={i} className={hit ? 'sb-ci' : 'sb-ci sb-miss'}><line x1={x(l)} x2={x(h)} y1={yy} y2={yy} /><circle cx={x(m)} cy={yy} r="1.2" /></g> })}
      <line className="sb-truth" x1={x(r.mu)} x2={x(r.mu)} y1={M.t - 4} y2={height - M.b} />
      <XAxis x={x} y={height - M.b} lo={a} hi={b} label="each sample's interval (red: missed μ)" />
    </Frame>
    <p className="sb-note">Each line is one sample's {Math.round(r.conf * 100)}% t interval (n = {r.n}). About {Math.round(r.conf * 100)} of 100 catch μ: the confidence belongs to the method, not to any one interval. Change the seed to draw another 100.</p>
  </>
}

function SizeView({ r }) {
  return <>
    <div className="sb-big"><span>sample size needed</span><strong>n = {r.n}</strong></div>
    <Tex display>{r.target === 'mean' ? `n = \\left(\\frac{z^* \\sigma}{E}\\right)^2 = \\left(\\frac{${num(r.z, 3)} \\times ${r.sigma}}{${r.E}}\\right)^2 \\;\\to\\; ${r.n}` : `n = \\frac{(z^*)^2\\, p(1-p)}{E^2} = \\frac{${num(r.z, 3)}^2 \\times ${r.p}(1-${r.p})}{${r.E}^2} \\;\\to\\; ${r.n}`}</Tex>
    <p className="sb-note">Always round up: a fraction of a person still has to be a whole one. Halving E needs four times the sample.</p>
  </>
}

/** Two-way ANOVA: a line of cell means for each level of the first factor. Parallel lines mean no interaction. */
export function InteractionPlot({ r }) {
  const all = r.cells.flat(2), [lo, hi] = padded(all, 0.1), y = scale([lo, hi], [H - M.b, M.t])
  const x = j => M.l + (j + 0.5) * (W - M.l - M.r) / r.bs.length
  return <Frame label={`Mean ${r.name}: ${r.as.map((a, i) => `${a}: ${r.bs.map((b, j) => `${b} ${num(r.means[i][j], 2)}`).join(', ')}`).join('; ')}`}>
    <YAxis y={y} x={M.l} lo={lo} hi={hi} grid width={W - M.l - M.r} label={r.name} />
    {r.as.map((a, i) => <g key={a} style={{ '--c': colorOf(i) }}>
      {r.cells[i].map((c, j) => c.map((v, k) => <circle key={`${j}-${k}`} className="sb-dot sb-faint" cx={x(j) + (i - (r.as.length - 1) / 2) * 9} cy={y(v)} r="3" />))}
      <polyline className="sb-means" points={r.means[i].map((m, j) => `${x(j)},${y(m)}`).join(' ')} />
      {r.means[i].map((m, j) => <circle key={j} className="sb-dot" cx={x(j)} cy={y(m)} r="5.5" />)}
      <text className="sb-tag sb-means-name" x={x(0) - 12} y={y(r.means[i][0])} dy="0.32em" textAnchor="end">{a}</text>
    </g>)}
    {r.bs.map((b, j) => <text key={b} className="sb-tag" x={x(j)} y={H - M.b + 18} textAnchor="middle">{b}</text>)}
  </Frame>
}
export function TwoWayTable({ r }) {
  return <div className="st-table-wrap"><table className="st-table sb-twoway"><thead><tr><th className="st-text">source</th><th>SS</th><th>df</th><th>MS</th><th>F</th><th>p</th></tr></thead>
    <tbody>{r.table.map(t => <tr key={t.source} className={t.p < 0.05 ? 'st-hi' : ''}><th className="st-text">{t.source}</th><td>{num(t.ss, 3)}</td><td>{t.df}</td><td>{t.ms === undefined ? '' : num(t.ms, 3)}</td><td>{t.F === undefined ? '' : num(t.F, 3)}</td><td>{t.p === undefined ? '' : pval(t.p)}</td></tr>)}</tbody></table></div>
}
function TwoWayView({ r }) {
  const [a, b, both] = r.table
  return <><InteractionPlot r={r} /><TwoWayTable r={r} />
    <p className="sb-verdict">{both.p < 0.05 ? `The interaction is significant (p = ${pval(both.p)}): the effect of ${r.by[0]} depends on ${r.by[1]}. Compare the cell means, not the overall averages.` : `No clear interaction (p = ${pval(both.p)}), so each factor can be read on its own: ${r.by[0]} p = ${pval(a.p)}, ${r.by[1]} p = ${pval(b.p)}.`}</p>
    <p className="sb-note">Lines that stay the same distance apart mean no interaction. Large dots are cell means, small dots the values.</p></>
}

function LogisticView({ r }) {
  const one = r.xs.length === 1, xs = r.points.map(p => p[0]), [x0, x1] = padded(xs, 0.06), [b0, b1] = r.coefficients.map(c => c.coef)
  const x = scale([x0, x1], [M.l, W - M.r]), y = scale([-0.05, 1.05], [H - M.b, M.t]), chance = v => 1 / (1 + Math.exp(-(b0 + b1 * v)))
  return <>
    {one && <Frame label={`Chance that ${r.name} as ${r.xs[0]} changes: ${num(chance(x0), 2)} at ${num(x0, 1)}, ${num(chance(x1), 2)} at ${num(x1, 1)}`}>
      <YAxis y={y} x={M.l} lo={0} hi={1} grid width={W - M.l - M.r} label={`chance of ${r.name}`} />
      {r.points.map(([a, v], i) => <circle key={i} className="sb-point" cx={x(a)} cy={y(v) + ((i * 5) % 9) - 4} r="3.5" />)}
      <path className="sb-fit" fill="none" d={Array.from({ length: 101 }, (_, i) => { const v = x0 + (x1 - x0) * i / 100; return `${i ? 'L' : 'M'}${x(v)},${y(chance(v))}` }).join('')} />
      <XAxis x={x} y={H - M.b} lo={x0} hi={x1} label={r.xs[0]} />
    </Frame>}
    <div className="sb-keys"><div><span>rows</span><strong>{r.n}</strong></div><div className={r.pModel < 0.05 ? 'sb-key-hot' : ''}><span>p, whole model</span><strong>{pval(r.pModel)}</strong></div>
      {one && <div><span>50% chance at {r.xs[0]} =</span><strong>{num(-b0 / b1, 4)}</strong></div>}<div><span>pseudo R²</span><strong>{num(r.pseudoR2, 4)}</strong></div></div>
    <div className="st-table-wrap"><table className="st-table"><thead><tr><th className="st-text">term</th><th>coefficient</th><th>SE</th><th>z</th><th>p</th><th>odds ratio</th><th>from</th><th>to</th></tr></thead>
      <tbody>{r.coefficients.map(c => <tr key={c.name}><th className="st-text">{c.name}</th><td>{num(c.coef, 4)}</td><td>{num(c.se, 4)}</td><td>{num(c.z, 3)}</td><td>{pval(c.p)}</td>{c.name === 'Intercept' ? <><td /><td /><td /></> : <><td>{num(c.odds, 4)}</td><td>{num(c.low, 4)}</td><td>{num(c.high, 4)}</td></>}</tr>)}</tbody></table></div>
    <p className="sb-note">An odds ratio of 2 means that one more unit doubles the odds of “{r.name}”. An interval that includes 1 means that the direction is not settled.</p></>
}

// ── The formula behind each tool, in general form ────────────────────────────────────────────

export const FORMULAS = {
  summary: '\\bar x = \\frac{1}{n}\\sum x_i \\qquad s = \\sqrt{\\frac{\\sum (x_i - \\bar x)^2}{n - 1}} \\qquad \\text{IQR} = Q_3 - Q_1',
  position: 'z = \\frac{x - \\bar x}{s}',
  'one-mean': 't = \\frac{\\bar x - \\mu_0}{s / \\sqrt n},\\ df = n - 1 \\qquad \\bar x \\pm t^*\\,\\frac{s}{\\sqrt n}',
  'one-prop': 'z = \\frac{\\hat p - p_0}{\\sqrt{p_0(1 - p_0)/n}} \\qquad \\hat p \\pm z^* \\sqrt{\\frac{\\hat p(1 - \\hat p)}{n}}',
  'two-means': 't = \\frac{\\bar x_1 - \\bar x_2}{\\sqrt{s_1^2/n_1 + s_2^2/n_2}}',
  paired: 't = \\frac{\\bar d}{s_d / \\sqrt n},\\ df = n - 1',
  'two-props': 'z = \\frac{\\hat p_1 - \\hat p_2}{\\sqrt{\\hat p(1 - \\hat p)(1/n_1 + 1/n_2)}},\\ \\hat p = \\frac{x_1 + x_2}{n_1 + n_2}',
  gof: '\\chi^2 = \\sum \\frac{(O - E)^2}{E},\\ df = k - 1',
  independence: '\\chi^2 = \\sum \\frac{(O - E)^2}{E},\\ E = \\frac{\\text{row} \\times \\text{column}}{\\text{total}},\\ df = (r - 1)(c - 1)',
  anova: 'F = \\frac{MS_{\\text{between}}}{MS_{\\text{within}}} = \\frac{SSB/(k - 1)}{SSW/(N - k)}',
  'two-way': 'F_{AB} = \\frac{SS_{AB} / ((a - 1)(b - 1))}{SSE / (N - ab)}',
  logistic: 'P(\\text{yes}) = \\frac{1}{1 + e^{-(b_0 + b_1 x_1 + \\dots)}}',
  shapiro: 'W = \\frac{\\left(\\sum a_i\\, x_{(i)}\\right)^2}{\\sum (x_i - \\bar x)^2}',
  'signed-rank': 'W^+ = \\sum_{d_i > 0} \\text{rank}(|d_i|)',
  'rank-sum': 'U = R_1 - \\frac{n_1(n_1 + 1)}{2}',
  kruskal: 'H = \\frac{12}{N(N + 1)} \\sum_j \\frac{R_j^2}{n_j} - 3(N + 1)',
  correlation: 'r = \\frac{\\sum (x_i - \\bar x)(y_i - \\bar y)}{\\sqrt{\\sum (x_i - \\bar x)^2 \\sum (y_i - \\bar y)^2}},\\quad t = \\frac{r\\sqrt{n - 2}}{\\sqrt{1 - r^2}}',
  regression: '\\hat y = b_0 + b_1 x_1 + \\dots + b_k x_k \\qquad R^2 = 1 - \\frac{SSE}{SST} \\qquad R^2_{adj} = 1 - (1 - R^2)\\frac{n - 1}{n - k - 1}',
  sampling: '\\text{SE}(\\bar x) = \\frac{\\sigma}{\\sqrt n}',
}

/** A result of any kind. `onChange` lets a live result edit its tool's options (dragging a cutoff). */
export function Result({ r, onChange }) {
  if (!r) return null
  if (r.error) return <p className="sb-warn" role="alert">{r.error}</p>
  switch (r.kind) {
    case 'chart': { const C = CHARTS[r.chart]; return <C r={r} /> }
    case 'dist': return <DistView r={r} onChange={onChange} />
    case 'test': return <TestView r={r} />
    case 'chi': return <ChiView r={r} />
    case 'anova': return <AnovaView r={r} />
    case 'twoway': return <TwoWayView r={r} />
    case 'logistic': return <LogisticView r={r} />
    case 'regression': return <RegressionView r={r} />
    case 'summary': return <SummaryView r={r} />
    case 'frequency': return <FrequencyView r={r} />
    case 'crosstab': return <CrosstabView r={r} />
    case 'matrix': return <MatrixView r={r} />
    case 'position': return <PositionView r={r} />
    case 'sampling': return <SamplingView r={r} />
    case 'coverage': return <CoverageView r={r} />
    case 'size': return <SizeView r={r} />
    default: return null
  }
}

