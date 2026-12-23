// Playgrounds for module 4, two populations. Each reports its state to the lesson's "predict, then break
// it" tasks. Reused, not rebuilt: the tests themselves are the Data Bench's (twoSampleTStats, pairedT,
// twoProportion in bench/inference.js), drawn with its Result, so what a learner sees here is what the
// Bench gives. New here: two dot plots whose gap you drag, the same parts analysed paired and as
// independent groups, and two defect rates with the pooled p̂.
import { useState } from 'react'
import { pairedT, twoProportion, twoSampleT, twoSampleTStats } from '../bench/inference.js'
import { normInv } from '../bench/distributions.js'
import { Result } from '../bench/results.jsx'
import '../bench/bench.css'
import { XAxis, YAxis, keyNudge, scale, useSvgPoint } from '../chart.jsx'
import { fmt, mean, std } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'

const ALTS = { 'two-sided': '≠ (two-sided)', less: '< (less)', greater: '> (greater)' }
const NUM_BOX = (label, value, set, { step = 'any', min, max } = {}) => <label className="st-num">{label}
  <input type="number" step={step} min={min} max={max} value={value} onChange={e => { const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) set(v) }} /></label>
const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const choose = (label, value, set, options) => <label>{label} <select value={value} onChange={e => set(options.find(([k]) => String(k) === e.target.value)[0])}>
  {options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>

// ---------------------------------------------------------------- Two independent means
/** n evenly spread normal scores with mean 0 and sample sd exactly 1, so a group drawn from them has the slider's x̄ and s. */
export function normalScores(n) {
  if (n < 2) return [0]
  const z = Array.from({ length: n }, (_, i) => normInv((i + 0.5) / n))
  const s = std(z)
  return z.map(v => v / s)
}
export const BASE_MEAN = 50

/** Line 1 averages 50 + diff, line 2 averages 50. Both tests, so a task can compare them. */
export function twoMeans({ diff, s1, s2, n1, n2, equalVar }) {
  const g1 = { n: n1, mean: BASE_MEAN + diff, sd: s1 }, g2 = { n: n2, mean: BASE_MEAN, sd: s2 }
  const welch = twoSampleTStats(g1, g2), pooled = twoSampleTStats(g1, g2, { equalVar: true })
  return { r: { kind: 'test', ...(equalVar ? pooled : welch) }, welch, pooled }
}

function TwoDotRows({ diff, s1, s2, n1, n2, setDiff }) {
  const { svg, drag } = useSvgPoint()
  const W = 640, H = 268, lo = 15, hi = 95, axisY = H - 46
  const x = scale([lo, hi], [70, W - 24])
  const rows = [
    { label: 'Line 1', mu: BASE_MEAN + diff, s: s1, n: n1, cls: 'st-tm-1', base: 86 },
    { label: 'Line 2', mu: BASE_MEAN, s: s2, n: n2, cls: 'st-tm-2', base: 186 },
  ]
  const r = 4.5
  const dots = row => {
    const levels = []
    return normalScores(row.n).map(z => {
      const v = Math.min(hi, Math.max(lo, row.mu + row.s * z))
      let level = 0
      while (levels[level]?.some(w => Math.abs(x(w) - x(v)) < r * 1.9)) level++
      ;(levels[level] ??= []).push(v)
      return { cx: x(v), cy: row.base - 8 - Math.min(level, 6) * r * 1.9 }
    })
  }
  const setFrom = v => setDiff(Math.max(-10, Math.min(10, Math.round((v - BASE_MEAN) * 2) / 2)))
  return <svg ref={svg} className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Two dot plots on one axis. Line 1: ${n1} values, mean ${fmt(BASE_MEAN + diff, 1)}, sd ${s1}. Line 2: ${n2} values, mean ${BASE_MEAN}, sd ${s2}.`}>
    {rows.map((row, k) => <g key={row.label} className={row.cls}>
      <line className="st-tm-base" x1={x(lo)} x2={x(hi)} y1={row.base} y2={row.base} />
      <text className="st-tm-name" x={8} y={row.base - 8}>{row.label}</text>
      {dots(row).map((d, i) => <circle key={i} className="st-tm-dot" cx={d.cx} cy={d.cy} r={r} />)}
      <line className="st-tm-mean" x1={x(row.mu)} x2={x(row.mu)} y1={row.base - 66} y2={row.base + 4} />
      <text className="st-tag st-tm-tag" x={x(row.mu)} y={row.base + 17} textAnchor="middle">x̄{k ? '₂' : '₁'} = {fmt(row.mu, 1)}</text>
      {k === 0 && <rect className="st-tm-handle" x={x(row.mu) - 9} y={row.base - 66} width={18} height={70} rx={6} tabIndex={0} role="slider"
        aria-label="Line 1 mean: drag, or use the arrow keys" aria-valuemin={BASE_MEAN - 10} aria-valuemax={BASE_MEAN + 10} aria-valuenow={BASE_MEAN + diff}
        onKeyDown={keyNudge(0.5, d => setFrom(BASE_MEAN + diff + Math.sign(d) * Math.min(Math.abs(d), 5)))} {...drag(p => setFrom(x.invert(p.x)))} />}
    </g>)}
    <XAxis x={x} y={axisY} lo={lo} hi={hi} label="cycle time (s)" />
  </svg>
}

export function TwoMeansPlay({ tasks, solved, onSolve }) {
  const [diff, setDiff] = useState(2)
  const [s1, setS1] = useState(4)
  const [s2, setS2] = useState(4)
  const [n1, setN1] = useState(10)
  const [n2, setN2] = useState(10)
  const [equalVar, setEqualVar] = useState(false)
  const { r, welch, pooled } = twoMeans({ diff, s1, s2, n1, n2, equalVar })
  const state = { diff, s1, s2, n1, n2, equalVar, t: r.stat, p: r.p, reject: r.p < 0.05, pWelch: welch.p, pPooled: pooled.p }
  const code = `from scipy import stats

# Two lines' cycle times, given as summaries: mean, sd and count for each
r = stats.ttest_ind_from_stats(mean1=${fmt(BASE_MEAN + diff, 2)}, std1=${s1}, nobs1=${n1},
                               mean2=${BASE_MEAN}, std2=${s2}, nobs2=${n2},
                               equal_var=${equalVar ? 'True' : 'False'})   # ${equalVar ? 'pooled' : "Welch's"}
print('t =', round(r.statistic, 4), ' p =', round(r.pvalue, 4))
# With raw data: stats.ttest_ind(line1, line2, equal_var=False)`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Two production lines, {n1} and {n2} cycles timed. Drag Line 1's mean (or use the sliders) and watch the test decide whether the gap between the means is bigger than the scatter within each line explains.</p>
      <TwoDotRows diff={diff} s1={s1} s2={s2} n1={n1} n2={n2} setDiff={setDiff} />
      <div className="st-controls st-sliders">
        {slider('Gap x̄₁ − x̄₂ (s)', diff, setDiff, -10, 10, 0.5, fmt(diff, 1))}
        {slider('Line 1 sd s₁', s1, setS1, 1, 12, 0.5)}
        {slider('Line 2 sd s₂', s2, setS2, 1, 12, 0.5)}
        {slider('Line 1 n₁', n1, setN1, 2, 60)}
        {slider('Line 2 n₂', n2, setN2, 2, 60)}
      </div>
      <div className="st-controls">
        {choose('Test', equalVar, setEqualVar, [[false, "Welch's (spreads may differ)"], [true, 'pooled (assumes equal spreads)']])}
      </div>
      <div className="sb-result"><Result r={r} /></div>
    </section>}
    code={<LiveCode code={code} note="The same test in scipy, from the summaries a report would give. Note equal_var: scipy pools unless you say False." />}
    side={<>
      <Readout stats={[['t', fmt(r.stat, 3), 'spread'], ['p-value', fmt(r.p, 4), 'mean'], ["p, Welch's", fmt(welch.p, 4)], ['p, pooled', fmt(pooled.p, 4)], ['df', fmt(r.df, 2)]]} />
      <Formula title="The statistic, with these numbers" tex={equalVar
        ? `t = \\frac{\\bar x_1 - \\bar x_2}{s_p\\sqrt{\\frac{1}{n_1} + \\frac{1}{n_2}}} = \\frac{${fmt(diff, 1)}}{${fmt(Math.sqrt(((n1 - 1) * s1 ** 2 + (n2 - 1) * s2 ** 2) / (n1 + n2 - 2)), 3)}\\sqrt{\\frac{1}{${n1}} + \\frac{1}{${n2}}}} = ${fmt(r.stat, 3)}`
        : `t = \\frac{\\bar x_1 - \\bar x_2}{\\sqrt{\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}}} = \\frac{${fmt(diff, 1)}}{\\sqrt{\\frac{${s1}^2}{${n1}} + \\frac{${s2}^2}{${n2}}}} = ${fmt(r.stat, 3)}`}>
        <p className="st-muted">The gap between the means, divided by how much that gap would wobble from sample to sample. {equalVar ? 'Pooled: one shared sd s_p, weighted towards the bigger group.' : "Welch's: each line keeps its own spread, and the degrees of freedom shrink to match."}</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Paired, or analysed as two groups
// Eight parts. Before = 100 + spread × BASE_Z (parts differ from each other); after = before + effect +
// noise × E. E has mean 0 and sample sd exactly 1, so the differences have mean `effect` and sd `noise`.
export const BASE_Z = [0.2, -1.1, 1.4, -0.4, 0.9, -1.6, 0.5, 0.1]
export const E = [0.5, -1.5, 1, 0, -0.5, 1.5, -1, 0]
const r2 = v => Math.round(v * 100) / 100
export function pairedData({ effect, spread, noise }) {
  const before = BASE_Z.map(z => r2(100 + spread * z))
  const after = before.map((b, i) => r2(b + effect + noise * E[i]))
  return { before, after }
}
export function pairedVsIndependent(o) {
  const { before, after } = pairedData(o)
  const paired = pairedT(after, before), independent = twoSampleT(after, before)
  return { before, after, paired, independent }
}

function PairsPicture({ before, after }) {
  const W = 640, H = 270, top = 22, bottom = H - 46
  const y = scale([40, 160], [bottom, top])
  const xb = 120, xa = 290
  const d = after.map((a, i) => a - before[i])
  const dx = scale([-10, 15], [380, W - 20]), dy = 150
  const dbar = mean(d)
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Eight parts, before and after, joined by lines. Differences (after − before): ${d.map(v => fmt(v, 2)).join(', ')}; mean difference ${fmt(dbar, 2)}.`}>
    <YAxis y={y} x={70} lo={40} hi={160} label="measurement" />
    <text className="st-pair-col" x={xb} y={bottom + 20} textAnchor="middle">before</text>
    <text className="st-pair-col" x={xa} y={bottom + 20} textAnchor="middle">after</text>
    {before.map((b, i) => <g key={i}>
      <line className="st-pair-line" x1={xb} x2={xa} y1={y(b)} y2={y(after[i])} />
      <circle className="st-pair-before" cx={xb} cy={y(b)} r={5} />
      <circle className="st-pair-after" cx={xa} cy={y(after[i])} r={5} />
    </g>)}
    <text className="st-pair-col" x={(380 + W - 20) / 2} y={top + 10} textAnchor="middle">the differences, after − before</text>
    <line className="st-pair-zero" x1={dx(0)} x2={dx(0)} y1={dy - 70} y2={dy + 6} />
    <text className="st-tag" x={dx(0)} y={dy - 74} textAnchor="middle">0: no change</text>
    {(() => { const levels = []; return d.map((v, i) => {
      let level = 0
      while (levels[level]?.some(w => Math.abs(dx(w) - dx(v)) < 9)) level++
      ;(levels[level] ??= []).push(v)
      return <circle key={i} className="st-pair-diff" cx={dx(Math.max(-10, Math.min(15, v)))} cy={dy - 6 - level * 9.5} r={4.5} />
    }) })()}
    <line className="st-tm-mean st-pair-dbar" x1={dx(dbar)} x2={dx(dbar)} y1={dy - 50} y2={dy + 6} />
    <text className="st-tag st-mean-tag" x={dx(dbar)} y={dy + 22} textAnchor="middle">d̄ = {fmt(dbar, 2)}</text>
    <XAxis x={dx} y={bottom} lo={-10} hi={15} label="after − before" count={5} />
  </svg>
}

export function PairedPlay({ tasks, solved, onSolve }) {
  const [effect, setEffect] = useState(2)
  const [spread, setSpread] = useState(15)
  const [noise, setNoise] = useState(2)
  const [analysis, setAnalysis] = useState('paired')
  const v = pairedVsIndependent({ effect, spread, noise })
  const r = { kind: 'test', ...(analysis === 'paired' ? v.paired : v.independent) }
  const state = { effect, spread, noise, analysis, pPaired: v.paired.p, pInd: v.independent.p }
  const code = `import numpy as np
from scipy import stats

before = np.array(${pyList(v.before)})
after = np.array(${pyList(v.after)})
paired = stats.ttest_rel(after, before)                        # one test on the 8 differences
independent = stats.ttest_ind(after, before, equal_var=False)  # wrongly treats them as 16 unrelated values
print('differences:', after - before)
print('paired:      t =', round(paired.statistic, 3), ' p =', round(paired.pvalue, 4))
print('independent: t =', round(independent.statistic, 3), ' p =', round(independent.pvalue, 4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Eight parts, each measured before and after a treatment. The parts differ a lot from each other; the treatment adds about the same amount to each. Analyse the very same numbers two ways.</p>
      <PairsPicture before={v.before} after={v.after} />
      <div className="st-controls st-sliders">
        {slider('Treatment effect', effect, setEffect, 0, 5, 0.5)}
        {slider('Part-to-part spread', spread, setSpread, 0, 30)}
        {slider('Noise in the change', noise, setNoise, 0.5, 6, 0.5)}
      </div>
      <div className="st-controls">
        {choose('Analyse as', analysis, setAnalysis, [['paired', 'paired (differences)'], ['independent', "two independent groups (Welch's)"]])}
      </div>
      <div className="sb-result"><Result r={r} /></div>
    </section>}
    code={<LiveCode code={code} note="Both analyses of the same eight pairs. ttest_rel pairs them by position, so the order of the lists matters." />}
    side={<>
      <Readout stats={[['p, paired', fmt(v.paired.p, 4), 'mean'], ['p, independent', fmt(v.independent.p, 4), 'spread'], ['mean difference d̄', fmt(v.paired.estimate, 2)], ['sd of the differences', fmt(std(v.after.map((a, i) => a - v.before[i])), 3)]]} />
      <Formula title="The paired statistic, with these numbers" tex={`t = \\frac{\\bar d}{s_d / \\sqrt{n}} = \\frac{${fmt(v.paired.estimate, 2)}}{${fmt(v.paired.se * Math.sqrt(8), 3)}/\\sqrt{8}} = ${fmt(v.paired.stat, 3)}`}>
        <p className="st-muted">Pairing subtracts each part from itself, so the part-to-part spread drops out. The independent test keeps it, in s₁ and s₂, and drowns the effect.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Two proportions
export function twoProps({ x1, n1, x2, n2, alt }) {
  const r = twoProportion(x1, n1, x2, n2, alt)
  const pool = (x1 + x2) / (n1 + n2)
  const low = Math.min(n1 * pool, n1 * (1 - pool), n2 * pool, n2 * (1 - pool))
  const warnings = low < 10 ? [`Under H₀ a sample expects only ${fmt(low, 1)} ${n1 * pool < n1 * (1 - pool) ? 'defects' : 'good parts'}: below 10, so the normal curve is rough. Use Fisher's exact test (stats.fisher_exact).`] : []
  return { kind: 'test', ...r, pool, warnings }
}

function RatesPicture({ x1, n1, x2, n2, pool }) {
  const W = 640, H = 150, rows = [['Line A', x1, n1, 86 - 40], ['Line B', x2, n2, 86 + 6]]
  const est = rows.map(([, x, n]) => { const p = x / n, se = Math.sqrt(p * (1 - p) / n); return [p, Math.max(0, p - 1.96 * se), Math.min(1, p + 1.96 * se)] })
  const top = Math.min(1, Math.max(0.05, ...est.map(e => e[2])) * 1.15)
  const x = scale([0, top], [90, W - 24])
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Defect rates: Line A ${fmt(est[0][0] * 100, 2)}%, Line B ${fmt(est[1][0] * 100, 2)}%, pooled ${fmt(pool * 100, 2)}%. Whiskers are each line's 95% interval.`}>
    {rows.map(([name], i) => <g key={name}>
      <text className="st-tm-name" x={8} y={rows[i][3] + 15}>{name}</text>
      <rect className={i ? 'st-rate-b' : 'st-rate-a'} x={x(0)} y={rows[i][3]} width={x(est[i][0]) - x(0)} height={22} rx={3} />
      <line className="st-rate-ci" x1={x(est[i][1])} x2={x(est[i][2])} y1={rows[i][3] + 11} y2={rows[i][3] + 11} />
      <text className="st-tag" x={x(est[i][2]) + 6} y={rows[i][3] + 15}>{fmt(est[i][0] * 100, 2)}%</text>
    </g>)}
    <line className="st-pool-line" x1={x(pool)} x2={x(pool)} y1={30} y2={124} />
    <text className="st-tag st-pool-tag" x={x(pool)} y={24} textAnchor="middle">pooled p̂ = {fmt(pool * 100, 2)}%</text>
    <XAxis x={v => x(v)} y={H - 22} lo={0} hi={top} count={5} digits={3} />
  </svg>
}

export function TwoPropsPlay({ tasks, solved, onSolve }) {
  const [o, setO] = useState({ x1: 18, n1: 300, x2: 9, n2: 300, alt: 'two-sided' })
  const set = key => v => setO(prev => ({ ...prev, [key]: v }))
  const valid = [o.x1, o.n1, o.x2, o.n2].every(Number.isInteger) && o.n1 >= 1 && o.n2 >= 1 && o.x1 >= 0 && o.x2 >= 0 && o.x1 <= o.n1 && o.x2 <= o.n2 && o.x1 + o.x2 > 0 && o.x1 + o.x2 < o.n1 + o.n2
  const r = valid ? twoProps(o) : null
  const state = { ...o, z: r?.stat ?? NaN, p: r?.p ?? NaN, reject: r ? r.p < 0.05 : false, warnings: r?.warnings.length ?? 0 }
  const tail = o.alt === 'two-sided' ? '2 * stats.norm.sf(abs(z))' : o.alt === 'less' ? 'stats.norm.cdf(z)' : 'stats.norm.sf(z)'
  const code = `import numpy as np
from scipy import stats

x1, n1 = ${o.x1}, ${o.n1}      # Line A: defects, parts inspected
x2, n2 = ${o.x2}, ${o.n2}      # Line B
p1, p2 = x1 / n1, x2 / n2
pool = (x1 + x2) / (n1 + n2)                           # one shared rate, if H0 (p1 = p2) is true
se0 = np.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2))
z = (p1 - p2) / se0
p = ${tail}
print('p1 =', round(p1, 4), ' p2 =', round(p2, 4), ' pooled =', round(pool, 4))
print('z =', round(z, 3), ' p-value =', round(p, 4))
# Small counts: stats.fisher_exact([[x1, n1 - x1], [x2, n2 - x2]], alternative='${o.alt}')`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Two lines' defect counts. H₀: both lines have the same defect rate. The dashed line is that shared rate estimated from both samples together, the <strong>pooled p̂</strong>, which the test uses for its standard error.</p>
      <div className="st-controls">
        {NUM_BOX('Line A defects x₁', o.x1, set('x1'), { step: 1, min: 0 })}{NUM_BOX('parts n₁', o.n1, set('n1'), { step: 1, min: 1 })}
        {NUM_BOX('Line B defects x₂', o.x2, set('x2'), { step: 1, min: 0 })}{NUM_BOX('parts n₂', o.n2, set('n2'), { step: 1, min: 1 })}
        {choose('Hₐ: p₁', o.alt, set('alt'), Object.entries(ALTS).map(([k, t]) => [k, `${t} p₂`]))}
      </div>
      {r ? <>
        <RatesPicture {...o} pool={r.pool} />
        <div className="sb-result"><Result r={r} /></div>
      </> : <p className="st-feedback st-bad">Counts are whole numbers, each x is at most its n, and there must be at least one defect and one good part in all.</p>}
    </section>}
    code={<LiveCode code={code} note="The two-proportion z test in scipy, built from the pooled rate, with the exact test for small counts beside it." />}
    side={<>
      <Readout stats={[['z', r ? fmt(r.stat, 3) : '—', 'spread'], ['p-value', r ? fmt(r.p, 4) : '—', 'mean'], ['p̂₁ − p̂₂', r ? fmt(r.estimate, 4) : '—'], ['pooled p̂', r ? fmt(r.pool, 4) : '—', 'median']]} />
      <Formula title="The statistic, with these numbers" tex={r
        ? `z = \\frac{\\hat p_1 - \\hat p_2}{\\sqrt{\\hat p(1 - \\hat p)\\left(\\frac{1}{n_1} + \\frac{1}{n_2}\\right)}} = \\frac{${fmt(o.x1 / o.n1, 4)} - ${fmt(o.x2 / o.n2, 4)}}{\\sqrt{${fmt(r.pool, 4)}(1 - ${fmt(r.pool, 4)})\\left(\\frac{1}{${o.n1}} + \\frac{1}{${o.n2}}\\right)}} = ${fmt(r.stat, 3)}`
        : 'z = ?'}>
        <p className="st-muted">If H₀ is true the two lines share one rate, so the test estimates it from all {valid ? o.n1 + o.n2 : 'the'} parts at once. The interval for the difference does not assume H₀, so it uses each line's own p̂.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}
