// The analysis windows. Distribution and Fit Y by X draw every point with its row, so clicking a
// bar or a point, or dragging a box around points, selects those rows in every view (Shift adds,
// Ctrl/⌘ toggles; a click on empty space clears). Any Data Bench tool opens as a window too: it
// runs on the rows in use, so excluding rows recalculates it.
import { useMemo, useRef, useState } from 'react'
import { CodeView } from '../statistics-lab/Code.jsx'
import { Result } from '../statistics-lab/bench/results.jsx'
import { ToolForm, coerce, optionsFor } from '../statistics-lab/bench/fields.jsx'
import { runTool, tool as benchTool } from '../statistics-lab/bench/tools.js'
import { Explain } from '../quality-lab/ui.jsx'
import { distribution, fitYbyX } from './analyze.js'
import { liveRows, liveTable } from './model.js'
import { pythonFor } from './python.js'
import '../statistics-lab/lab.css'
import '../statistics-lab/bench/bench.css'

const modeOf = e => (e.shiftKey ? 'add' : e.ctrlKey || e.metaKey ? 'toggle' : 'replace')
const fmt = (v, d = 4) => (Number.isFinite(v) ? Number(v.toPrecision(d)).toString() : '—')
const onScale = spread => v => (Number.isFinite(v) ? v.toFixed(Math.min(8, Math.max(0, 1 - Math.floor(Math.log10(spread || 1))))) : '—')
const pv = p => (!Number.isFinite(p) ? '—' : p < 0.0001 ? '< 0.0001' : p.toFixed(4))
const HUES = ['var(--app-chart-blue)', 'var(--app-chart-teal)', 'var(--app-chart-purple)', 'var(--app-chart-red)', 'var(--app-chart-green)']
const hue = i => HUES[i % HUES.length]
const ticks = (lo, hi, n = 5) => {
  const raw = (hi - lo) / n || 1
  const p = 10 ** Math.floor(Math.log10(raw))
  const s = [1, 2, 2.5, 5, 10].map(m => m * p).find(x => x >= raw)
  const out = []
  for (let v = Math.ceil(lo / s) * s; v <= hi + s * 1e-9; v += s) out.push(Number(v.toFixed(10)))
  return out
}

/** Drag a box in an SVG to select the points inside it. pts: [{ row, x, y }] in SVG units. */
function useBrush(W, H, pts, onSelect) {
  const svg = useRef(null)
  const [box, setBox] = useState(null)
  const at = e => {
    const r = svg.current.getBoundingClientRect()
    return [((e.clientX - r.left) * W) / (r.width || W), ((e.clientY - r.top) * H) / (r.height || H)]
  }
  const down = e => {
    if (e.button !== 0 || e.target.closest?.('[data-row]')) return
    e.preventDefault()
    const p = at(e)
    setBox({ x0: p[0], y0: p[1], x1: p[0], y1: p[1], mode: modeOf(e) })
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const move = e => { if (box) { const p = at(e); setBox(b => ({ ...b, x1: p[0], y1: p[1] })) } }
  const up = () => {
    if (!box) return
    const [xa, xb] = [Math.min(box.x0, box.x1), Math.max(box.x0, box.x1)]
    const [ya, yb] = [Math.min(box.y0, box.y1), Math.max(box.y0, box.y1)]
    if (xb - xa < 3 && yb - ya < 3) { if (box.mode === 'replace') onSelect([], 'replace') }
    else onSelect(pts.filter(p => p.x >= xa && p.x <= xb && p.y >= ya && p.y <= yb).map(p => p.row), box.mode)
    setBox(null)
  }
  const rect = box && <rect className="wb-brush" x={Math.min(box.x0, box.x1)} y={Math.min(box.y0, box.y1)} width={Math.abs(box.x1 - box.x0)} height={Math.abs(box.y1 - box.y0)} />
  return { svg, handlers: { onPointerDown: down, onPointerMove: move, onPointerUp: up }, rect }
}

// ── Distribution ────────────────────────────────────────────────────────────────────────────────
function DistributionPlot({ d, sel, onSelect }) {
  const W = 560
  if (d.kind === 'nominal') {
    const NW = 420
    const H = 16 + d.levels.length * 34
    const max = Math.max(...d.levels.map(l => l.count), 1)
    return (
      <svg className="wb-plot is-bars" viewBox={`0 0 ${NW} ${H}`} role="img" aria-label={`Counts of ${d.col}`}>
        {d.levels.map((l, i) => {
          const w = ((NW - 150) * l.count) / max
          const s = l.rows.filter(r => sel.has(r)).length
          return (
            <g key={l.name} className="wb-bar" data-row onClick={e => onSelect(l.rows, modeOf(e))}>
              <title>{`${l.name}: ${l.count} (${(l.prop * 100).toFixed(1)}%)${s ? `, ${s} selected` : ''}`}</title>
              <text className="wb-tick wb-level" x={92} y={8 + i * 34 + 17} textAnchor="end">{l.name.length > 14 ? `${l.name.slice(0, 13)}…` : l.name}</text>
              <rect className="wb-bar-all" x={100} y={8 + i * 34} width={w} height={26} rx={4} />
              {s > 0 && <rect className="wb-bar-sel" x={100} y={8 + i * 34} width={((NW - 150) * s) / max} height={26} rx={4} />}
              <text className="wb-tick" x={106 + w} y={8 + i * 34 + 17}>{l.count}</text>
            </g>
          )
        })}
      </svg>
    )
  }
  if (!d.bins) return null
  const H = 300
  const P = { l: 46, r: 16, t: 12 }
  const histH = 190
  const lo = d.bins.start
  const hi = d.bins.start + d.bins.count * d.bins.width
  const x = v => P.l + ((v - lo) / (hi - lo)) * (W - P.l - P.r)
  const max = Math.max(...d.bins.rows.map(r => r.length), 1)
  const y = c => P.t + histH - (c / max) * histH
  const by = P.t + histH + 44
  return (
    <svg className="wb-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Histogram and box plot of ${d.col}`} onClick={e => { if (e.target === e.currentTarget) onSelect([], 'replace') }}>
      {ticks(0, max, 4).map(t => <g key={t}><line className="wb-grid" x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} /><text className="wb-tick" x={P.l - 6} y={y(t) + 4} textAnchor="end">{t}</text></g>)}
      {d.bins.rows.map((rows, i) => {
        const x0 = x(lo + i * d.bins.width)
        const x1 = x(lo + (i + 1) * d.bins.width)
        const s = rows.filter(r => sel.has(r)).length
        return (
          <g key={i} className="wb-bar" data-row onClick={e => rows.length && onSelect(rows, modeOf(e))}>
            <title>{`${fmt(lo + i * d.bins.width)} to ${fmt(lo + (i + 1) * d.bins.width)}: ${rows.length}${s ? `, ${s} selected` : ''}`}</title>
            <rect className="wb-bar-all" x={x0 + 0.5} width={Math.max(0, x1 - x0 - 1)} y={y(rows.length)} height={y(0) - y(rows.length)} />
            {s > 0 && <rect className="wb-bar-sel" x={x0 + 0.5} width={Math.max(0, x1 - x0 - 1)} y={y(s)} height={y(0) - y(s)} />}
          </g>
        )
      })}
      <line className="wb-axis-line" x1={P.l} x2={W - P.r} y1={y(0)} y2={y(0)} />
      {ticks(lo, hi).map(t => <text key={t} className="wb-tick" x={x(t)} y={y(0) + 15} textAnchor="middle">{fmt(t)}</text>)}
      <g className="wb-box">
        {(() => {
          const out = new Set(d.outliers)
          const inside = d.pts.filter(p => !out.has(p.row)).map(p => p.v)
          const wl = inside.length ? Math.min(...inside) : d.q1
          const wh = inside.length ? Math.max(...inside) : d.q3
          return <><line className="wb-whisk" x1={x(wl)} x2={x(d.q1)} y1={by} y2={by} /><line className="wb-whisk" x1={x(d.q3)} x2={x(wh)} y1={by} y2={by} /></>
        })()}
        <rect x={x(d.q1)} y={by - 12} width={Math.max(1, x(d.q3) - x(d.q1))} height={24} rx={3} />
        <line className="wb-median" x1={x(d.median)} x2={x(d.median)} y1={by - 12} y2={by + 12} />
        <path className="wb-mean" d={`M${x(d.mean)},${by - 7}l6,7l-6,7l-6,-7z`}><title>{`mean ${fmt(d.mean)}`}</title></path>
        {d.pts.filter(p => d.outliers.includes(p.row)).map(p => (
          <circle key={p.row} data-row className={sel.has(p.row) ? 'wb-pt is-sel' : 'wb-pt'} cx={x(p.v)} cy={by} r={4} onClick={e => onSelect([p.row], modeOf(e))}><title>{`Row ${p.row + 1}: ${p.v}`}</title></circle>
        ))}
      </g>
      <text className="wb-axis" x={W / 2} y={H - 6} textAnchor="middle">{d.col}</text>
    </svg>
  )
}

function DistributionStats({ d }) {
  if (d.kind === 'nominal') {
    return <table className="wb-stats"><thead><tr><th>Level</th><th className="is-num">Count</th><th className="is-num">Share</th></tr></thead>
      <tbody>{d.levels.map(l => <tr key={l.name}><td>{l.name}</td><td className="is-num">{l.count}</td><td className="is-num">{(l.prop * 100).toFixed(1)}%</td></tr>)}</tbody></table>
  }
  if (!d.bins) return null
  const g = onScale(d.sd)
  const rows = [['N', d.n], ['Mean', g(d.mean)], ['Std dev', fmt(d.sd)], ['Std err of mean', fmt(d.se)], [`${Math.round(d.conf * 100)}% CI for mean`, `${g(d.ci[0])} to ${g(d.ci[1])}`],
    ['Minimum', g(d.min)], ['25% (Q1)', g(d.q1)], ['Median', g(d.median)], ['75% (Q3)', g(d.q3)], ['Maximum', g(d.max)], ['Skewness', fmt(d.skew, 3)],
    ['Anderson-Darling A²', d.ad ? fmt(d.ad.a2, 4) : '—'], ['  p (normal?)', d.ad ? pv(d.ad.p) : '—']]
  return <table className="wb-stats"><tbody>{rows.map(([k, v]) => <tr key={k}><th>{k}</th><td className="is-num">{v}</td></tr>)}</tbody></table>
}

// ── Fit Y by X ──────────────────────────────────────────────────────────────────────────────────
function Bivariate({ r, sel, onSelect }) {
  const W = 560
  const H = 340
  const P = { l: 58, r: 16, t: 14, b: 40 }
  const xs = r.pts.map(p => p.x)
  const ys = r.pts.map(p => p.y)
  const pad = (a, b) => [(a - (b - a) * 0.05), (b + (b - a) * 0.05)]
  const [x0, x1] = pad(Math.min(...xs), Math.max(...xs))
  const [y0, y1] = pad(Math.min(...ys), Math.max(...ys))
  const X = v => P.l + ((v - x0) / (x1 - x0 || 1)) * (W - P.l - P.r)
  const Y = v => H - P.b - ((v - y0) / (y1 - y0 || 1)) * (H - P.t - P.b)
  const pts = r.pts.map(p => ({ row: p.row, x: X(p.x), y: Y(p.y) }))
  const brush = useBrush(W, H, pts, onSelect)
  let band = ''
  if (r.fit) {
    const n = 40
    const up = [], dn = []
    for (let i = 0; i <= n; i++) {
      const xv = x0 + ((x1 - x0) * i) / n
      const pr = r.fit.predict([xv])
      up.push(`${X(xv).toFixed(1)},${Y(pr.mean[1]).toFixed(1)}`)
      dn.unshift(`${X(xv).toFixed(1)},${Y(pr.mean[0]).toFixed(1)}`)
    }
    band = `M${up.join('L')}L${dn.join('L')}Z`
  }
  return (
    <svg ref={brush.svg} className="wb-plot is-brush" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${r.y} by ${r.x}`} {...brush.handlers}>
      {ticks(y0, y1).map(t => <g key={t}><line className="wb-grid" x1={P.l} x2={W - P.r} y1={Y(t)} y2={Y(t)} /><text className="wb-tick" x={P.l - 6} y={Y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}
      {ticks(x0, x1).map(t => <text key={t} className="wb-tick" x={X(t)} y={H - P.b + 16} textAnchor="middle">{fmt(t)}</text>)}
      {band && <path className="wb-band" d={band} />}
      {r.fit && <line className="wb-fit" x1={X(x0)} y1={Y(r.fit.intercept + r.fit.slope * x0)} x2={X(x1)} y2={Y(r.fit.intercept + r.fit.slope * x1)} />}
      {r.pts.map((p, i) => (
        <circle key={p.row} data-row className={sel.has(p.row) ? 'wb-pt is-sel' : sel.size ? 'wb-pt is-dim' : 'wb-pt'} cx={pts[i].x} cy={pts[i].y} r={sel.has(p.row) ? 4.5 : 3.5} onClick={e => onSelect([p.row], modeOf(e))}>
          <title>{`Row ${p.row + 1}: ${r.x} ${p.x}, ${r.y} ${p.y}`}</title>
        </circle>
      ))}
      {brush.rect}
      <text className="wb-axis" x={(W + P.l) / 2} y={H - 6} textAnchor="middle">{r.x}</text>
      <text className="wb-axis" x={14} y={H / 2} transform={`rotate(-90 14 ${H / 2})`} textAnchor="middle">{r.y}</text>
    </svg>
  )
}

function Oneway({ r, sel, onSelect }) {
  const W = 560
  const H = 340
  const P = { l: 58, r: 16, t: 14, b: 40 }
  const ys = r.pts.map(p => p.y)
  const span = Math.max(...ys) - Math.min(...ys) || 1
  const y0 = Math.min(...ys) - span * 0.06
  const y1 = Math.max(...ys) + span * 0.06
  const k = r.groups.length
  const slot = (W - P.l - P.r) / k
  const Y = v => H - P.b - ((v - y0) / (y1 - y0)) * (H - P.t - P.b)
  const jitter = row => ((row * 2654435761) % 1000) / 1000 - 0.5
  const pts = r.groups.flatMap((g, gi) => g.rows.map((row, j) => ({ row, x: P.l + slot * (gi + 0.5) + jitter(row) * slot * 0.45, y: Y(g.values[j]), v: g.values[j], g: g.name })))
  const brush = useBrush(W, H, pts, onSelect)
  return (
    <svg ref={brush.svg} className="wb-plot is-brush" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${r.y} by ${r.x}`} {...brush.handlers}>
      {ticks(y0, y1).map(t => <g key={t}><line className="wb-grid" x1={P.l} x2={W - P.r} y1={Y(t)} y2={Y(t)} /><text className="wb-tick" x={P.l - 6} y={Y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}
      {r.summary.map((g, gi) => {
        const cx = P.l + slot * (gi + 0.5)
        const half = g.n > 1 ? 1.96 * g.sd / Math.sqrt(g.n) : 0
        return (
          <g key={g.name}>
            <text className="wb-tick" x={cx} y={H - P.b + 16} textAnchor="middle">{g.name}</text>
            {Number.isFinite(g.mean) && <path className="wb-diamond" d={`M${cx - slot * 0.3},${Y(g.mean)}L${cx},${Y(g.mean + half)}L${cx + slot * 0.3},${Y(g.mean)}L${cx},${Y(g.mean - half)}Z`}><title>{`${g.name}: mean ${fmt(g.mean)}, n ${g.n}`}</title></path>}
            {Number.isFinite(g.mean) && <line className="wb-fit" x1={cx - slot * 0.3} x2={cx + slot * 0.3} y1={Y(g.mean)} y2={Y(g.mean)} />}
          </g>
        )
      })}
      {pts.map(p => (
        <circle key={p.row} data-row className={sel.has(p.row) ? 'wb-pt is-sel' : sel.size ? 'wb-pt is-dim' : 'wb-pt'} cx={p.x} cy={p.y} r={sel.has(p.row) ? 4.5 : 3.5} onClick={e => onSelect([p.row], modeOf(e))}>
          <title>{`Row ${p.row + 1}: ${r.x} ${p.g}, ${r.y} ${p.v}`}</title>
        </circle>
      ))}
      {brush.rect}
      <text className="wb-axis" x={(W + P.l) / 2} y={H - 6} textAnchor="middle">{r.x}</text>
      <text className="wb-axis" x={14} y={H / 2} transform={`rotate(-90 14 ${H / 2})`} textAnchor="middle">{r.y}</text>
    </svg>
  )
}

function Mosaic({ r, sel, onSelect }) {
  const W = 560
  const H = 300
  const P = { l: 16, r: 140, t: 10, b: 36 }
  const total = r.cells.flat().reduce((a, c) => a + c.length, 0) || 1
  let xAt = P.l
  return (
    <svg className="wb-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mosaic of ${r.y} by ${r.x}`}>
      {r.xLevels.map((xv, i) => {
        const colN = r.cells[i].reduce((a, c) => a + c.length, 0)
        const w = ((W - P.l - P.r) * colN) / total
        const x = xAt
        xAt += w
        let yAt = P.t
        return (
          <g key={xv}>
            {r.yLevels.map((yv, j) => {
              const rows = r.cells[i][j]
              const h = colN ? ((H - P.t - P.b) * rows.length) / colN : 0
              const y = yAt
              yAt += h
              const s = rows.filter(row => sel.has(row)).length
              return (
                <g key={yv} className="wb-bar" data-row onClick={e => rows.length && onSelect(rows, modeOf(e))}>
                  <title>{`${r.x} ${xv}, ${r.y} ${yv}: ${rows.length} (${colN ? ((rows.length / colN) * 100).toFixed(1) : 0}% of ${xv})`}</title>
                  <rect x={x + 1} y={y + 1} width={Math.max(0, w - 2)} height={Math.max(0, h - 2)} style={{ fill: hue(j) }} className="wb-mosaic" />
                  {s > 0 && <rect x={x + 1} y={y + 1} width={Math.max(0, (w - 2) * (s / rows.length))} height={Math.max(0, h - 2)} className="wb-mosaic-sel" />}
                </g>
              )
            })}
            <text className="wb-tick" x={x + w / 2} y={H - P.b + 16} textAnchor="middle">{xv}</text>
          </g>
        )
      })}
      {r.yLevels.map((yv, j) => (
        <g key={yv}><rect x={W - P.r + 14} y={P.t + j * 22} width={14} height={14} rx={3} style={{ fill: hue(j) }} /><text className="wb-tick" x={W - P.r + 34} y={P.t + j * 22 + 11}>{yv}</text></g>
      ))}
      <text className="wb-axis" x={(W - P.r) / 2} y={H - 4} textAnchor="middle">{r.x}</text>
    </svg>
  )
}

function FitTables({ r }) {
  if (r.kind === 'bivariate' && r.fit) {
    const rows = [['N', r.pts.length], ['Intercept', fmt(r.fit.intercept)], ['Slope', fmt(r.fit.slope)], ['95% CI for slope', `${fmt(r.fit.slopeCI[0])} to ${fmt(r.fit.slopeCI[1])}`], ['p (slope)', pv(r.fit.p)], ['r', fmt(r.fit.r, 3)], ['R²', fmt(r.fit.r2, 3)], ['Residual std dev', fmt(r.fit.s)]]
    return <table className="wb-stats"><tbody>{rows.map(([k, v]) => <tr key={k}><th>{k}</th><td className="is-num">{v}</td></tr>)}</tbody></table>
  }
  if (r.kind === 'oneway' && r.summary) {
    const g = onScale(Math.max(...r.summary.map(x => (Number.isFinite(x.sd) ? x.sd : 0))))
    return (
      <>
        <table className="wb-stats"><thead><tr><th>{r.x}</th><th className="is-num">N</th><th className="is-num">Mean</th><th className="is-num">Std dev</th></tr></thead>
          <tbody>{r.summary.map(x => <tr key={x.name}><td>{x.name}</td><td className="is-num">{x.n}</td><td className="is-num">{g(x.mean)}</td><td className="is-num">{fmt(x.sd, 3)}</td></tr>)}</tbody></table>
        {r.test && <table className="wb-stats"><tbody><tr><th>{r.test.title}</th><td /></tr><tr><th>t</th><td className="is-num">{fmt(r.test.stat)}</td></tr><tr><th>df</th><td className="is-num">{fmt(r.test.df)}</td></tr><tr><th>p</th><td className="is-num">{pv(r.test.p)}</td></tr><tr><th>Difference</th><td className="is-num">{fmt(r.test.estimate)} ({fmt(r.test.ci[0])} to {fmt(r.test.ci[1])})</td></tr></tbody></table>}
        {r.anova && (
          <table className="wb-stats"><thead><tr><th>Source</th><th className="is-num">DF</th><th className="is-num">Sum of squares</th><th className="is-num">Mean square</th><th className="is-num">F</th><th className="is-num">p</th></tr></thead>
            <tbody>{r.anova.table.map(t => <tr key={t.source}><td>{t.source}</td><td className="is-num">{t.df}</td><td className="is-num">{fmt(t.ss)}</td><td className="is-num">{fmt(t.ms)}</td><td className="is-num">{fmt(t.F)}</td><td className="is-num">{t.p != null ? pv(t.p) : ''}</td></tr>)}</tbody></table>
        )}
        {r.tukey && (
          <table className="wb-stats"><thead><tr><th>Tukey: pair</th><th className="is-num">Difference</th><th className="is-num">95% interval</th><th className="is-num">p</th><th /></tr></thead>
            <tbody>{r.tukey.pairs.map(p => <tr key={`${p.group1}-${p.group2}`} className={p.reject ? 'is-strong' : ''}><td>{p.group2} − {p.group1}</td><td className="is-num">{fmt(p.diff)}</td><td className="is-num">{fmt(p.lower)} to {fmt(p.upper)}</td><td className="is-num">{pv(p.p)}</td><td>{p.reject ? 'differ' : ''}</td></tr>)}</tbody></table>
        )}
      </>
    )
  }
  if (r.kind === 'contingency' && r.chi) {
    return (
      <>
        <table className="wb-stats"><thead><tr><th>{r.x} \ {r.y}</th>{r.yLevels.map(y => <th key={y} className="is-num">{y}</th>)}<th className="is-num">Total</th></tr></thead>
          <tbody>{r.xLevels.map((xv, i) => <tr key={xv}><td>{xv}</td>{r.cells[i].map((c, j) => <td key={j} className="is-num">{c.length}</td>)}<td className="is-num">{r.cells[i].reduce((a, c) => a + c.length, 0)}</td></tr>)}</tbody></table>
        <table className="wb-stats"><tbody><tr><th>χ²</th><td className="is-num">{fmt(r.chi.stat)}</td></tr><tr><th>df</th><td className="is-num">{r.chi.df}</td></tr><tr><th>p</th><td className="is-num">{pv(r.chi.p)}</td></tr></tbody></table>
      </>
    )
  }
  return null
}

// ── Windows ─────────────────────────────────────────────────────────────────────────────────────
function ColumnPick({ label, value, columns, onChange, id }) {
  return <label className="wb-pick" htmlFor={id}>{label}<select id={id} value={value} onChange={e => onChange(e.target.value)}>{columns.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
}

function Code({ code }) {
  return (
    <details className="wb-code st-lab wb-st">
      <summary>The same in Python</summary>
      <CodeView code={code} />
    </details>
  )
}

export function DistributionWindow({ w, ws, setOpts, onSelect, explain }) {
  const sel = useMemo(() => new Set(ws.selected), [ws.selected])
  const rows = useMemo(() => liveRows(ws), [ws])
  const d = useMemo(() => distribution(ws.table, rows, w.opts.col), [ws.table, rows, w.opts.col])
  return (
    <>
      <div className="wb-win-opts"><ColumnPick id={`${w.id}-col`} label="Column" value={w.opts.col} columns={ws.table.columns} onChange={col => setOpts({ col })} /></div>
      <div className="wb-win-body">
        <DistributionPlot d={d} sel={sel} onSelect={onSelect} />
        <DistributionStats d={d} />
      </div>
      {explain && <Explain paragraphs={d.explain} />}
      <Code code={pythonFor(w, ws.table)} />
    </>
  )
}

export function FitWindow({ w, ws, setOpts, onSelect, explain }) {
  const sel = useMemo(() => new Set(ws.selected), [ws.selected])
  const rows = useMemo(() => liveRows(ws), [ws])
  const r = useMemo(() => fitYbyX(ws.table, rows, w.opts.y, w.opts.x, { xAsNominal: w.opts.xAsNominal }), [ws.table, rows, w.opts])
  return (
    <>
      <div className="wb-win-opts">
        <ColumnPick id={`${w.id}-y`} label="Y, response" value={w.opts.y} columns={ws.table.columns} onChange={y => setOpts({ y })} />
        <ColumnPick id={`${w.id}-x`} label="X, factor" value={w.opts.x} columns={ws.table.columns} onChange={x => setOpts({ x })} />
        <label className="wb-check"><input type="checkbox" checked={!!w.opts.xAsNominal} onChange={e => setOpts({ xAsNominal: e.target.checked })} /> Treat X as categories</label>
        <span className="wb-kind-tag">{{ bivariate: 'Bivariate: regression', oneway: 'Oneway: compare groups', contingency: 'Contingency: chi-square', logistic: 'Logistic (later)' }[r.kind]}</span>
      </div>
      <div className="wb-win-body">
        {r.kind === 'bivariate' && r.pts?.length > 0 && <Bivariate r={r} sel={sel} onSelect={onSelect} />}
        {r.kind === 'oneway' && r.pts?.length > 0 && <Oneway r={r} sel={sel} onSelect={onSelect} />}
        {r.kind === 'contingency' && r.cells?.length > 0 && <Mosaic r={r} sel={sel} onSelect={onSelect} />}
        <div className="wb-tables"><FitTables r={r} /></div>
      </div>
      {explain && <Explain paragraphs={r.explain} />}
      <Code code={pythonFor(w, ws.table)} />
    </>
  )
}

export function ToolWindow({ w, ws, setOpts }) {
  const t = benchTool(w.opts.tool)
  const table = useMemo(() => liveTable(ws), [ws])
  const o = useMemo(() => optionsFor(t, table, w.opts.o ?? {}), [t, table, w.opts.o])
  const typed = useMemo(() => coerce(t, o), [t, o])
  const result = useMemo(() => runTool(t, table, typed), [t, table, typed])
  const set = patch => setOpts({ o: { ...o, ...patch } })
  const safe = f => { try { return f() } catch { return null } }
  const excel = (!result.error && t.excel && safe(() => t.excel(table, typed))) || []
  const code = !result.error && safe(() => t.python(typed))
  return (
    <div className="wb-tool st-lab wb-st">
      <p className="st-muted wb-blurb">{t.blurb}</p>
      <div className="wb-fields"><ToolForm t={t} o={o} table={table} set={set} idPrefix={w.id} /></div>
      <div className="wb-tool-result"><Result r={result} onChange={set} /></div>
      {code && <details className="wb-code"><summary>The same in Python{excel.length ? ' and in a spreadsheet' : ''}</summary>
        <CodeView code={code} />
        {excel.length > 0 && <table className="wb-stats"><tbody>{excel.map(([k, f]) => <tr key={k}><th>{k}</th><td><code>{f}</code></td></tr>)}</tbody></table>}
      </details>}
    </div>
  )
}
