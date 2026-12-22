// The pictures: a control chart (both panels, every stage), a small sparkline for tiles, a
// capability histogram with its two normal curves, and a normal probability plot. Plain SVG in
// theme colours, so they print and export as they look.
import { useMemo } from 'react'
import { normInv } from '../spreadsheet-lab/engine/functions/distributions.js'
import { RULES } from './engine/spc.js'

const W = 960
const PAD = { l: 64, r: 92, t: 18, b: 8 }
const niceStep = span => {
  const raw = span / 5
  const p = 10 ** Math.floor(Math.log10(raw || 1))
  return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw) ?? raw
}
const ticks = (lo, hi) => {
  const s = niceStep(hi - lo)
  const out = []
  for (let v = Math.ceil(lo / s) * s; v <= hi + s * 1e-9; v += s) out.push(Number(v.toFixed(10)))
  return out
}
const fmt = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : '')

/** One panel of a control chart: points, centre and limits per point, zones, signals. */
function Panel({ a, which, height, top, x, sel, onSelect, showSpec }) {
  const d = a.char.decimals ?? 3
  const pts = a.stages.flatMap(t => t.points.map((p, j) => ({ p, stage: t, j })))
  const val = ({ p }) => (which === 'loc' ? p.value : p.spreadValue)
  const lim = ({ p }) => (which === 'loc' ? p : p.spread)
  const ys = pts.flatMap(q => [val(q), lim(q).lower, lim(q).upper, lim(q).centre]).filter(Number.isFinite)
  if (showSpec) for (const v of [a.char.lsl, a.char.usl]) if (v != null) ys.push(v)
  if (!ys.length) return null
  let lo = Math.min(...ys)
  let hi = Math.max(...ys)
  const padY = (hi - lo || Math.abs(hi) || 1) * 0.08
  lo -= padY; hi += padY
  if (which === 'spread') lo = Math.max(0, lo)
  const y = v => top + PAD.t + (1 - (v - lo) / (hi - lo)) * (height - PAD.t - PAD.b)
  const signalAt = new Map()
  for (const t of a.stages) for (const s of which === 'loc' ? t.signals : t.spreadSignals) {
    const k = `${t.id}:${s.at}`
    signalAt.set(k, [...(signalAt.get(k) ?? []), s.rule])
  }
  // Limits are drawn as steps, so unequal subgroups show their own limits.
  const step = key => {
    let path = ''
    a.stages.forEach(t => t.points.forEach((p, j) => {
      const L = which === 'loc' ? p : p.spread
      const v = L[key]
      if (!Number.isFinite(v)) return
      const gi = pts.findIndex(q => q.p === p)
      const x0 = x(gi) - (j === 0 ? 0 : x.step / 2)
      const x1 = x(gi) + (j === t.points.length - 1 ? 0 : x.step / 2)
      path += `${j === 0 ? 'M' : 'L'}${x0.toFixed(1)},${y(v).toFixed(1)}L${x1.toFixed(1)},${y(v).toFixed(1)}`
    }))
    return path
  }
  const zone = (k) => {
    if (which !== 'loc') return ''
    let path = ''
    a.stages.forEach(t => {
      if (!t.points.length) return
      const first = pts.findIndex(q => q.p === t.points[0])
      const x0 = x(first)
      const x1 = x(first + t.points.length - 1)
      const p = t.points[0]
      path += `M${x0},${y(p.centre + k * p.sigma)}H${x1}V${y(p.centre - k * p.sigma)}H${x0}Z`
    })
    return path
  }
  const lastStage = a.stages[a.stages.length - 1]
  const lastP = lastStage?.points.at(-1)
  const lastL = lastP ? (which === 'loc' ? lastP : lastP.spread) : null
  const label = which === 'loc' ? (a.kind === 'imr' ? 'Individual' : 'Mean') : a.kind === 'imr' ? 'Moving range' : a.kind === 'xbars' ? 'Std dev' : 'Range'
  const line = pts.reduce((path, q, i) => {
    const v = val(q)
    if (!Number.isFinite(v)) return path
    const prev = pts[i - 1]
    const join = prev && prev.stage === q.stage && Number.isFinite(val(prev))
    return `${path}${join ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`
  }, '')
  return (
    <g className={`ql-panel is-${which}`}>
      <path className="ql-zone2" d={zone(2)} />
      <path className="ql-zone1" d={zone(1)} />
      {ticks(lo, hi).map(t => (
        <g key={t}>
          <line className="ql-grid" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
          <text className="ql-tick" x={PAD.l - 8} y={y(t) + 4} textAnchor="end">{fmt(t, which === 'loc' ? d : d)}</text>
        </g>
      ))}
      <text className="ql-axis" x={14} y={top + height / 2} transform={`rotate(-90 14 ${top + height / 2})`} textAnchor="middle">{label}</text>
      {showSpec && [['LSL', a.char.lsl], ['USL', a.char.usl]].map(([k, v]) => v != null && (
        <g key={k}>
          <line className="ql-spec" x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} />
          <text className="ql-spec-label" x={W - PAD.r + 6} y={y(v) + 4}>{k} {fmt(v, d)}</text>
        </g>
      ))}
      <path className="ql-limit" d={step('upper')} />
      <path className="ql-limit" d={step('lower')} />
      <path className="ql-centre" d={step('centre')} />
      {lastL && (
        <g className="ql-limit-labels">
          {[['UCL', lastL.upper], ['CL', lastL.centre], ['LCL', lastL.lower]].map(([k, v]) => Number.isFinite(v) && !(which === 'spread' && k === 'LCL' && v === 0) && (
            <text key={k} x={W - PAD.r + 6} y={y(v) + 4} className={k === 'CL' ? 'is-centre' : ''}>{k} {fmt(v, which === 'loc' ? d : d + 1)}</text>
          ))}
        </g>
      )}
      <path className="ql-line" d={line} />
      {pts.map((q, i) => {
        const v = val(q)
        if (!Number.isFinite(v)) return null
        const rules = signalAt.get(`${q.stage.id}:${q.j}`)
        const noted = q.p.row.sample.notes[a.char.id] || q.p.row.sample.note
        const isSel = sel === q.p.row.sample.id
        const cls = ['ql-pt', rules && 'is-signal', q.p.excluded && 'is-excluded', isSel && 'is-sel'].filter(Boolean).join(' ')
        const tip = `Sample ${q.p.index + 1} · ${new Date(q.p.row.sample.at).toLocaleString()}\n${label}: ${fmt(v, d + (which === 'loc' ? 0 : 1))}${rules ? `\nFails ${rules.map(r => `test ${r}: ${RULES[r].short}`).join('; ')}` : ''}${q.p.excluded ? `\nExcluded: ${q.p.row.sample.excluded[a.char.id]}` : ''}${noted ? `\nNote: ${q.p.row.sample.notes[a.char.id] || q.p.row.sample.note}` : ''}`
        return (
          <g key={i} className={cls} onClick={() => onSelect?.(q.p.row.sample.id)} data-sample={q.p.row.sample.id}>
            <title>{tip}</title>
            <circle cx={x(i)} cy={y(v)} r={isSel ? 6 : 4} />
            {q.p.excluded && <path className="ql-x" d={`M${x(i) - 3},${y(v) - 3}l6,6m0,-6l-6,6`} />}
            {rules && <text className="ql-rule" x={x(i)} y={y(v) - 9} textAnchor="middle">{[...new Set(rules)].join(',')}</text>}
            {noted && which === 'loc' && <path className="ql-flag" d={`M${x(i)},${top + height - 4}v-10l7,3l-7,3`} />}
          </g>
        )
      })}
    </g>
  )
}

/** Both panels of a control chart with stage labels along the top. */
export function ControlChart({ a, sel, onSelect, showSpec }) {
  const count = a.stages.reduce((n, t) => n + t.points.length, 0)
  if (!count) return <div className="ql-empty">No points to draw yet.</div>
  const inner = W - PAD.l - PAD.r
  const stepW = count > 1 ? inner / (count - 1 + 1) : inner
  const x = i => PAD.l + stepW / 2 + i * stepW
  x.step = stepW
  const H1 = 300
  const H2 = 170
  let offset = 0
  const dividers = a.stages.map(t => {
    const at = offset
    offset += t.points.length
    return { t, at }
  })
  const every = Math.max(1, Math.ceil(count / 16))
  return (
    <svg className="ql-chart" viewBox={`0 0 ${W} ${H1 + H2 + 52}`} role="img" aria-label={`Control chart of ${a.char.name}`}>
      {dividers.map(({ t, at }) => (
        <g key={t.id} className="ql-stage">
          {at > 0 && <line x1={x(at) - stepW / 2} x2={x(at) - stepW / 2} y1={6} y2={H1 + H2 + 10} />}
          <text x={(at > 0 ? x(at) - stepW / 2 : PAD.l) + 6} y={12}>{t.label}{t.held ? ' · limits held' : ''}</text>
        </g>
      ))}
      <Panel a={a} which="loc" height={H1} top={4} x={x} sel={sel} onSelect={onSelect} showSpec={showSpec} />
      <Panel a={a} which="spread" height={H2} top={H1 + 8} x={x} sel={sel} onSelect={onSelect} />
      {Array.from({ length: count }, (_, i) => i).filter(i => i % every === 0).map(i => (
        <text key={i} className="ql-tick" x={x(i)} y={H1 + H2 + 30} textAnchor="middle">{i + 1}</text>
      ))}
      <text className="ql-axis" x={PAD.l + inner / 2} y={H1 + H2 + 48} textAnchor="middle">Sample</text>
    </svg>
  )
}

/** A tile's small chart: the latest points against the latest limits. */
export function Sparkline({ a, width = 220, height = 54 }) {
  const t = a.last
  if (!t?.points.length) return <svg className="ql-spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" />
  const pts = t.points.slice(-25)
  const L = pts.at(-1)
  const vs = pts.map(p => p.value).concat([L.upper, L.lower])
  const lo = Math.min(...vs)
  const hi = Math.max(...vs)
  const y = v => 4 + (1 - (v - lo) / (hi - lo || 1)) * (height - 8)
  const x = i => 4 + (i * (width - 8)) / Math.max(1, pts.length - 1)
  const off = new Set(t.signals.map(s => s.at - (t.points.length - pts.length)))
  return (
    <svg className="ql-spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <rect className="ql-spark-band" x={0} width={width} y={y(L.upper)} height={Math.max(0, y(L.lower) - y(L.upper))} />
      <line className="ql-centre" x1={0} x2={width} y1={y(L.centre)} y2={y(L.centre)} />
      <polyline className="ql-line" points={pts.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} />
      {pts.map((p, i) => <circle key={i} className={off.has(i) ? 'is-signal' : p.excluded ? 'is-excluded' : ''} cx={x(i)} cy={y(p.value)} r={off.has(i) ? 2.8 : 1.8} />)}
    </svg>
  )
}

const pdf = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI))

/** Histogram of the readings with spec limits and the within (solid) and overall (dashed) normal curves. */
export function Histogram({ values, cap, decimals = 3 }) {
  const view = useMemo(() => {
    if (!values.length) return null
    const marks = [cap.lsl, cap.usl].filter(v => v != null)
    const s = cap.sigmaOverall || 1e-9
    // Bin width from the data's own spread, so a narrow process inside a wide tolerance still shows its shape.
    const dmin = Math.min(...values)
    const dmax = Math.max(...values)
    const per = Math.min(30, Math.max(6, Math.round(Math.sqrt(values.length) * 1.3)))
    const w = (dmax - dmin || s) / per
    let lo = Math.min(dmin, ...marks, cap.mean - 3.5 * s)
    let hi = Math.max(dmax, ...marks, cap.mean + 3.5 * s)
    lo = dmin - Math.ceil((dmin - lo) / w + 0.5) * w
    hi = dmin + Math.ceil((hi - dmin) / w + 0.5) * w
    const bins = Math.max(1, Math.min(400, Math.round((hi - lo) / w)))
    const counts = Array(bins).fill(0)
    for (const v of values) counts[Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)))]++
    return { lo, hi, w, counts }
  }, [values, cap])
  if (!view) return null
  const Wd = 720
  const Hd = 280
  const P = { l: 16, r: 16, t: 30, b: 34 }
  const x = v => P.l + ((v - view.lo) / (view.hi - view.lo)) * (Wd - P.l - P.r)
  const scale = values.length * view.w
  const peak = Math.max(...view.counts, scale * pdf(cap.mean, cap.mean, Math.min(cap.sigmaWithin || Infinity, cap.sigmaOverall)))
  const y = c => Hd - P.b - (c / peak) * (Hd - P.t - P.b)
  const curve = sig => {
    if (!(sig > 0)) return ''
    let d = ''
    for (let i = 0; i <= 120; i++) {
      const v = view.lo + (i / 120) * (view.hi - view.lo)
      d += `${i ? 'L' : 'M'}${x(v).toFixed(1)},${y(scale * pdf(v, cap.mean, sig)).toFixed(1)}`
    }
    return d
  }
  const lines = [['LSL', cap.lsl, 'ql-spec'], ['Target', cap.target, 'ql-target'], ['USL', cap.usl, 'ql-spec']].filter(([, v]) => v != null)
  return (
    <svg className="ql-hist" viewBox={`0 0 ${Wd} ${Hd}`} role="img" aria-label="Histogram of the readings with the specification limits">
      {view.counts.map((c, i) => {
        const x0 = x(view.lo + i * view.w)
        const x1 = x(view.lo + (i + 1) * view.w)
        const outside = (cap.lsl != null && view.lo + (i + 0.5) * view.w < cap.lsl) || (cap.usl != null && view.lo + (i + 0.5) * view.w > cap.usl)
        return <rect key={i} className={outside ? 'ql-bar is-out' : 'ql-bar'} x={x0 + 0.5} width={Math.max(0, x1 - x0 - 1)} y={y(c)} height={Hd - P.b - y(c)}><title>{`${fmt(view.lo + i * view.w, decimals)} to ${fmt(view.lo + (i + 1) * view.w, decimals)}: ${c}`}</title></rect>
      })}
      <path className="ql-curve is-overall" d={curve(cap.sigmaOverall)} />
      {cap.cpk != null && <path className="ql-curve is-within" d={curve(cap.sigmaWithin)} />}
      {lines.map(([k, v, cls]) => (
        <g key={k}>
          <line className={cls} x1={x(v)} x2={x(v)} y1={P.t - 8} y2={Hd - P.b} />
          <text className={`${cls}-label`} x={x(v)} y={P.t - 12} textAnchor="middle">{k} {fmt(v, decimals)}</text>
        </g>
      ))}
      <line className="ql-grid" x1={P.l} x2={Wd - P.r} y1={Hd - P.b} y2={Hd - P.b} />
      {ticks(view.lo, view.hi).map(t => <text key={t} className="ql-tick" x={x(t)} y={Hd - P.b + 16} textAnchor="middle">{fmt(t, decimals)}</text>)}
    </svg>
  )
}

/** Normal probability plot: sorted readings against normal scores. A straight line means normal. */
export function ProbabilityPlot({ values, mean, sd, decimals = 3 }) {
  const sorted = useMemo(() => [...values].sort((a, b) => a - b), [values])
  if (sorted.length < 3 || !(sd > 0)) return null
  const n = sorted.length
  const zs = sorted.map((_, i) => normInv((i + 1 - 0.375) / (n + 0.25)))
  const Wd = 340
  const Hd = 280
  const P = { l: 50, r: 12, t: 12, b: 30 }
  const lo = Math.min(sorted[0], mean - 3 * sd)
  const hi = Math.max(sorted[n - 1], mean + 3 * sd)
  const x = v => P.l + ((v - lo) / (hi - lo)) * (Wd - P.l - P.r)
  const y = z => P.t + (1 - (z + 3.2) / 6.4) * (Hd - P.t - P.b)
  const pcts = [[1, -2.326], [5, -1.645], [25, -0.674], [50, 0], [75, 0.674], [95, 1.645], [99, 2.326]]
  return (
    <svg className="ql-prob" viewBox={`0 0 ${Wd} ${Hd}`} role="img" aria-label="Normal probability plot">
      {pcts.map(([p, z]) => (
        <g key={p}>
          <line className="ql-grid" x1={P.l} x2={Wd - P.r} y1={y(z)} y2={y(z)} />
          <text className="ql-tick" x={P.l - 6} y={y(z) + 4} textAnchor="end">{p}%</text>
        </g>
      ))}
      <line className="ql-centre" x1={x(mean - 3.2 * sd)} y1={y(-3.2)} x2={x(mean + 3.2 * sd)} y2={y(3.2)} />
      {sorted.map((v, i) => <circle key={i} className="ql-prob-pt" cx={x(v)} cy={y(zs[i])} r={2.2} />)}
      {ticks(lo, hi).filter((_, i, all) => all.length < 7 || i % 2 === 0).map(t => <text key={t} className="ql-tick" x={x(t)} y={Hd - 10} textAnchor="middle">{fmt(t, decimals)}</text>)}
    </svg>
  )
}
