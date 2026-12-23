// Playgrounds for module 3, confidence intervals and tests. Each reports its state to the lesson's
// "predict, then break it" tasks. Reused, not rebuilt: the sampling-distribution and coverage
// simulations, the one-mean and one-proportion tests and how a result is drawn are the Data Bench's own
// (bench/tools.js, bench/inference.js, bench/results.jsx), so a fix there helps both. New here: the
// filler test with its p-value or rejection region, and the two-curve picture of α, β and power.
import { useState } from 'react'
import { tool } from '../bench/tools.js'
import { oneProportion, oneSampleTStats, oneSampleZ } from '../bench/inference.js'
import { normCdf, normInv } from '../bench/distributions.js'
import { DistPicture, Result } from '../bench/results.jsx'
import '../bench/bench.css'
import { XAxis, scale } from '../chart.jsx'
import { fmt } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout } from './common.jsx'

const ALTS = { less: '< (less)', greater: '> (greater)', 'two-sided': '≠ (two-sided)' }
const SIGN = { less: '<', greater: '>', 'two-sided': '\\ne' }
const NUM_BOX = (label, value, set, { step = 'any', min, max } = {}) => <label className="st-num">{label}
  <input type="number" step={step} min={min} max={max} value={value} onChange={e => { const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) set(v) }} /></label>
const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const choose = (label, value, set, options) => <label>{label} <select value={value} onChange={e => set(options.find(([k]) => String(k) === e.target.value)[0])}>
  {options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>

// ---------------------------------------------------------------- Sample means pile into a bell
export const POPULATIONS = [['skewed', 'right-skewed (repair times)'], ['normal', 'normal'], ['uniform', 'flat (uniform)']]
export const sampling = o => tool('sampling').run(null, { ...o, reps: 2000 })

export function CltPlay({ tasks, solved, onSolve }) {
  const [from, setFrom] = useState('skewed')
  const [stat, setStat] = useState('mean')
  const [n, setN] = useState(5)
  const [seed, setSeed] = useState(1)
  const o = { from, stat, n, seed }
  const r = sampling(o)
  const state = { from, stat, n, se: r.se, theorySe: r.theorySe }
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">2,000 samples of size n are drawn from a population, and each sample's {stat} is worked out. The top chart is those 2,000 {stat}s: the <strong>sampling distribution</strong>. The bottom one is a single sample, for comparison.</p>
      <div className="st-controls st-sliders">
        {choose('Population', from, setFrom, POPULATIONS)}
        {choose('Statistic', stat, setStat, [['mean', 'mean'], ['median', 'median']])}
        {slider('Sample size n', n, setN, 1, 100)}
        <button type="button" onClick={() => setSeed(seed + 1)}>Draw 2,000 new samples</button>
      </div>
      <div className="sb-result"><Result r={r} /></div>
    </section>}
    code={<LiveCode code={tool('sampling').python({ ...o, reps: 2000 })} note="The same simulation in NumPy: draw many samples, keep each one's statistic, and look at their spread." />}
    side={<>
      <Readout stats={[[`sd of the ${stat}s`, fmt(r.se, 3), 'spread'], ['σ / √n', fmt(r.theorySe, 3), 'mean'], [`mean of the ${stat}s`, fmt(r.mean, 3)], ['population mean μ', fmt(r.popMean, 3)]]} />
      <Formula title="The standard error, with these numbers" tex={`\\frac{\\sigma}{\\sqrt{n}} = \\frac{${fmt(r.popSd, 3)}}{\\sqrt{${n}}} = ${fmt(r.theorySe, 3)}`}>
        <p className="st-muted">The spread of the population (σ) divided by the square root of the sample size. {stat === 'mean' ? 'The simulated spread of the means should be close to it.' : 'That formula is for means: watch the medians spread more.'}</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- 100 intervals, some missing
export const coverage = o => {
  const r = tool('coverage').run(null, o)
  return { ...r, width: r.intervals.reduce((a, [lo, hi]) => a + hi - lo, 0) / r.intervals.length }
}

export function CoveragePlay({ tasks, solved, onSolve }) {
  const [n, setN] = useState(15)
  const [conf, setConf] = useState(0.95)
  const [seed, setSeed] = useState(3)
  const r = coverage({ n, conf, seed })
  const state = { n, conf, seed, hits: r.hits, width: r.width }
  const zStar = normInv((1 + conf) / 2)
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">A population with a known mean μ = 50 and σ = 10. Draw 100 samples of size n, and build each one's {Math.round(conf * 100)}% t interval. Each horizontal line is one interval; red ones missed μ.</p>
      <div className="st-controls st-sliders">
        {slider('Sample size n', n, setN, 2, 200)}
        {choose('Confidence', conf, setConf, [[0.8, '80%'], [0.9, '90%'], [0.95, '95%'], [0.99, '99%']])}
        <button type="button" onClick={() => setSeed(seed + 1)}>Draw 100 new samples</button>
      </div>
      <div className="sb-result"><Result r={r} /></div>
    </section>}
    code={<LiveCode code={tool('coverage').python({ n, conf, seed })} note="The same experiment in Python: 100 samples, 100 intervals, count the ones that catch the true mean." />}
    side={<>
      <Readout stats={[['caught μ', `${r.hits} of 100`, 'fit'], ['average width', fmt(r.width, 2), 'spread'], ['sample size', n]]} />
      <Formula title="Each interval" tex={`\\bar x \\pm t^*_{${n - 1}} \\frac{s}{\\sqrt{${n}}}`}>
        <p className="st-muted">Each sample has its own x̄ and its own s, so each interval sits in a different place and has a different width. For large n, t* is close to z* = {fmt(zStar, 3)}.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- A test: the filler, z, and its p-value
export const FILLER = { mu0: 500, sigma: 4 }
export function fillerTest(xbar, n, alt, alpha) {
  const r = oneSampleZ(xbar, FILLER.sigma, n, FILLER.mu0, alt, 1 - alpha)
  const zc = alt === 'two-sided' ? normInv(1 - alpha / 2) : normInv(1 - alpha)
  return { ...r, z: r.stat, zc, reject: r.p < alpha }
}

export function PValuePlay({ tasks, solved, onSolve }) {
  const [xbar, setXbar] = useState(498.2)
  const [n, setN] = useState(16)
  const [alt, setAlt] = useState('less')
  const [alpha, setAlpha] = useState(0.05)
  const [show, setShow] = useState('p')
  const r = fillerTest(xbar, n, alt, alpha)
  const state = { xbar, n, alt, alpha, z: r.z, p: r.p, reject: r.reject }
  const pRegion = alt === 'two-sided' ? 'two-tail' : alt === 'less' ? 'below' : 'above'
  const rej = alt === 'two-sided' ? { region: 'outside', a: -r.zc, b: r.zc } : alt === 'less' ? { region: 'below', a: -r.zc } : { region: 'above', a: r.zc }
  const pic = show === 'p' ? { region: pRegion, a: r.z } : rej
  const tail = alt === 'two-sided' ? `2 * stats.norm.sf(abs(z))   # both tails` : alt === 'less' ? 'stats.norm.cdf(z)           # the left tail' : 'stats.norm.sf(z)            # the right tail'
  const code = `import numpy as np
from scipy import stats

mu0, sigma = 500, 4          # H0: the filler averages 500 g; sigma known
n, xbar = ${n}, ${xbar}
z = (xbar - mu0) / (sigma / np.sqrt(n))
p = ${tail}
print('z =', round(z, 3), ' p-value =', round(p, 4))
print('reject H0 at alpha = ${alpha}?', p < ${alpha})`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">H₀: the filler averages μ = 500 g (σ = 4 g). A carton of n packs is weighed. The curve is where the z statistic would fall <strong>if H₀ were true</strong>; the red line is where it actually fell.</p>
      <div className="st-controls st-sliders">
        {slider('Sample mean x̄ (g)', xbar, setXbar, 494, 506, 0.1, fmt(xbar, 1))}
        {NUM_BOX('x̄', xbar, setXbar, { step: 0.1 })}
        {slider('Packs n', n, setN, 1, 200)}
      </div>
      <div className="st-controls">
        {choose('Hₐ: μ', alt, setAlt, Object.entries(ALTS).map(([k, t]) => [k, `${t} 500`]))}
        {choose('α', alpha, setAlpha, [[0.01, '0.01'], [0.05, '0.05'], [0.1, '0.10']])}
        {choose('Shade', show, setShow, [['p', 'the p-value'], ['reject', 'the rejection region (α)']])}
      </div>
      <DistPicture name="normal" params={{ mu: 0, sigma: 1 }} region={pic.region} a={pic.a} b={pic.b} stat={r.z}
        label={`Standard normal curve. Observed z = ${fmt(r.z, 2)}. ${show === 'p' ? `Shaded: the p-value, ${fmt(r.p, 4)}.` : `Shaded: the rejection region, area ${alpha}.`}`} />
      <p className={`st-feedback ${r.reject ? 'st-good' : ''}`} role="status">{r.reject
        ? `p = ${fmt(r.p, 4)} is below α = ${alpha}: reject H₀. A carton like this would be rare if the filler were on target.`
        : `p = ${fmt(r.p, 4)} is not below α = ${alpha}: fail to reject H₀. A carton like this is quite possible from a filler on target.`}</p>
    </section>}
    code={<LiveCode code={code} note="The test in scipy: the z statistic, then the tail area beyond it." />}
    side={<>
      <Readout stats={[['z', fmt(r.z, 3), 'spread'], ['p-value', fmt(r.p, 4), 'mean'], ['standard error', fmt(r.se, 3)], [alt === 'two-sided' ? 'reject if |z| >' : 'reject if z is beyond', `${alt === 'less' ? '−' : ''}${fmt(r.zc, 3)}`, 'median']]} />
      <Formula title="The test statistic, with these numbers" tex={`z = \\frac{\\bar x - \\mu_0}{\\sigma/\\sqrt{n}} = \\frac{${fmt(xbar, 2)} - 500}{4/\\sqrt{${n}}} = ${fmt(r.z, 3)}`}>
        <p className="st-muted">H₀: μ = 500, Hₐ: μ {SIGN[alt] === '\\ne' ? '≠' : SIGN[alt]} 500. The p-value is the shaded area {alt === 'two-sided' ? 'in both tails, beyond ±|z|' : 'beyond z'}. Switch the shading to see the rejection region: the test rejects exactly when the red line lands in it.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- α, β and power: two curves
/** The one-sided "less" carton test: H₀ μ = 500, σ = 4. */
export function power({ n, mu1, alpha }) {
  const se = FILLER.sigma / Math.sqrt(n), cut = FILLER.mu0 + normInv(alpha) * se
  const pw = normCdf((cut - mu1) / se)
  return { se, cut, power: pw, beta: 1 - pw }
}

function TwoCurves({ n, mu1, alpha, r }) {
  const W = 640, H = 260, M = { l: 36, r: 36, t: 18, b: 46 }
  const lo = Math.min(mu1, 500) - 4 * r.se, hi = Math.max(mu1, 500) + 4 * r.se
  const x = scale([lo, hi], [M.l, W - M.r])
  const peak = 1 / (r.se * Math.sqrt(2 * Math.PI))
  const y = v => H - M.b - (v / (peak * 1.12)) * (H - M.b - M.t)
  const pdf = (v, mu) => Math.exp(-0.5 * ((v - mu) / r.se) ** 2) / (r.se * Math.sqrt(2 * Math.PI))
  const xs = Array.from({ length: 241 }, (_, i) => lo + (i / 240) * (hi - lo))
  const curve = mu => xs.map((v, i) => `${i ? 'L' : 'M'}${x(v)},${y(pdf(v, mu))}`).join('')
  const area = (mu, keep) => { const part = xs.filter(keep); if (part.length < 2) return ''; return `M${x(part[0])},${y(0)} ${part.map(v => `L${x(v)},${y(pdf(v, mu))}`).join(' ')} L${x(part.at(-1))},${y(0)} Z` }
  const cutIn = r.cut >= lo && r.cut <= hi
  return <svg className="sb-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Two curves for the carton mean, n = ${n}. If H₀ is true, centred on 500; in truth, centred on ${mu1}. Cutoff ${fmt(r.cut, 3)}: α = ${alpha} shaded under the H₀ curve, β = ${fmt(r.beta, 3)} under the true curve.`}>
    <path className="st-power-beta" d={area(mu1, v => v >= r.cut)} />
    <path className="st-power-alpha" d={area(500, v => v <= r.cut)} />
    <path className="st-power-null" d={curve(500)} />
    {mu1 !== 500 && <path className="st-power-true" d={curve(mu1)} />}
    {cutIn && <g className="sb-cut"><line x1={x(r.cut)} x2={x(r.cut)} y1={M.t} y2={H - M.b} /><text x={x(r.cut)} y={H - M.b - 8} textAnchor="end" dx="-5">reject ← {fmt(r.cut, 2)}</text></g>}
    <text className="st-tag st-power-null-tag" x={x(500)} y={y(peak) - 6} textAnchor="middle">if H₀: μ = 500</text>
    {mu1 !== 500 && <text className="st-tag st-power-true-tag" x={x(mu1)} y={y(peak) - 6} textAnchor="middle">truth: μ = {mu1}</text>}
    <XAxis x={x} y={H - M.b} lo={lo} hi={hi} label="carton mean x̄ (g)" />
  </svg>
}

export function PowerPlay({ tasks, solved, onSolve }) {
  const [n, setN] = useState(16)
  const [mu1, setMu1] = useState(498)
  const [alpha, setAlpha] = useState(0.05)
  const r = power({ n, mu1, alpha })
  const state = { n, mu1, alpha, power: r.power, beta: r.beta, cut: r.cut }
  const code = `import numpy as np
from scipy import stats

mu0, sigma, n, alpha = 500, 4, ${n}, ${alpha}
true_mean = ${mu1}
se = sigma / np.sqrt(n)
cutoff = mu0 + stats.norm.ppf(alpha) * se          # reject H0 when x-bar is below this
power = stats.norm(true_mean, se).cdf(cutoff)      # chance x-bar lands in the rejection region
print('cutoff', round(cutoff, 3), ' beta', round(1 - power, 4), ' power', round(power, 4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">The carton test: H₀ μ = 500 against Hₐ μ &lt; 500, σ = 4. The blue curve is where carton means fall if H₀ is true; its red tail beyond the cutoff is <strong>α</strong>, the false alarms. The orange curve is where they really fall; its shaded part on the wrong side of the cutoff is <strong>β</strong>, the misses.</p>
      <div className="st-controls st-sliders">
        {slider('Packs n', n, setN, 1, 200)}
        {slider('True mean (g)', mu1, setMu1, 495, 501, 0.5)}
        {choose('α', alpha, setAlpha, [[0.01, '0.01'], [0.05, '0.05'], [0.1, '0.10']])}
      </div>
      <TwoCurves n={n} mu1={mu1} alpha={alpha} r={r} />
      <table className="st-table st-two-way"><thead><tr><th></th><th>H₀ true (μ = 500)</th><th>H₀ false (μ = {mu1})</th></tr></thead>
        <tbody>
          <tr><th>reject H₀</th><td>Type I error: α = {alpha}</td><td>right: power = {fmt(r.power, 3)}</td></tr>
          <tr><th>don't reject</th><td>right: {fmt(1 - alpha, 2)}</td><td>Type II error: β = {fmt(r.beta, 3)}</td></tr>
        </tbody></table>
    </section>}
    code={<LiveCode code={code} note="The same power calculation in scipy: β is an area under the true curve." />}
    side={<>
      <Readout stats={[['power', fmt(r.power, 3), 'fit'], ['β (misses)', fmt(r.beta, 3), 'mean'], ['α (false alarms)', alpha, 'spread'], ['cutoff (g)', fmt(r.cut, 3)]]} />
      <Formula title="Power, with these numbers" tex={`1 - \\beta = P\\!\\left(Z < \\frac{${fmt(r.cut, 3)} - ${mu1}}{4/\\sqrt{${n}}}\\right) = ${fmt(r.power, 3)}`}>
        <p className="st-muted">The cutoff comes from α and the H₀ curve. Power is how much of the <em>true</em> curve lies beyond it. More packs make both curves narrower, so they overlap less.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- One mean or one proportion, start to finish
export function oneTest(o) {
  if (o.kind === 'mean') return { kind: 'test', ...oneSampleTStats({ n: o.n, mean: o.xbar, sd: o.s }, o.mu0, o.alt, o.conf) }
  return { kind: 'test', ...oneProportion(o.x, o.n, o.p0, o.alt, o.conf) }
}

function oneTestCode(o) {
  if (o.kind === 'mean') return `import numpy as np
from scipy import stats

n, xbar, s, mu0 = ${o.n}, ${o.xbar}, ${o.s}, ${o.mu0}
se = s / np.sqrt(n)
t = (xbar - mu0) / se
d = stats.t(df=n - 1)
p = ${o.alt === 'two-sided' ? '2 * d.sf(abs(t))' : o.alt === 'less' ? 'd.cdf(t)' : 'd.sf(t)'}
low, high = ${o.alt === 'two-sided' ? `stats.t.interval(${o.conf}, df=n - 1, loc=xbar, scale=se)` : o.alt === 'less' ? `-np.inf, xbar + d.ppf(${o.conf}) * se` : `xbar - d.ppf(${o.conf}) * se, np.inf`}
print('t =', round(t, 4), ' df =', n - 1, ' p =', round(p, 4))
print('${Math.round(o.conf * 100)}% interval:', low, high)
# With the raw data instead: stats.ttest_1samp(data, popmean=${o.mu0}, alternative='${o.alt}')`
  return `import numpy as np
from scipy import stats

x, n, p0 = ${o.x}, ${o.n}, ${o.p0}
p_hat = x / n
z = (p_hat - p0) / np.sqrt(p0 * (1 - p0) / n)     # standard error from the claim p0
p = ${o.alt === 'two-sided' ? '2 * stats.norm.sf(abs(z))' : o.alt === 'less' ? 'stats.norm.cdf(z)' : 'stats.norm.sf(z)'}
print('p-hat =', round(p_hat, 4), ' z =', round(z, 4), ' p =', round(p, 4))
print('conditions: n*p0 =', n * p0, ' n*(1 - p0) =', n * (1 - p0), '(both should be 10 or more)')
# The exact test, safe for small samples too:
print(stats.binomtest(x, n, p0, alternative='${o.alt}').pvalue)`
}

export function OneTestPlay({ tasks, solved, onSolve }) {
  const [o, setO] = useState({ kind: 'mean', n: 9, xbar: 62, s: 2.739, mu0: 60, x: 236, p0: 0.9, alt: 'two-sided', conf: 0.95 })
  const set = key => v => setO(prev => ({ ...prev, [key]: v }))
  const switchKind = kind => setO(prev => (kind === 'mean' ? { ...prev, kind, n: 9 } : { ...prev, kind, n: 250 }))
  const valid = o.n >= (o.kind === 'mean' ? 2 : 1) && Number.isInteger(o.n) && (o.kind === 'mean' ? o.s > 0 : o.p0 > 0 && o.p0 < 1 && o.x >= 0 && o.x <= o.n && Number.isInteger(o.x))
  const r = valid ? oneTest(o) : null
  const state = { ...o, p: r?.p ?? NaN, ci: r?.ci ?? [NaN, NaN], target: o.kind === 'mean' ? o.mu0 : o.p0, warnings: r?.warnings?.length ?? 0 }
  return <Layout
    stage={<section className="st-stage">
      <div className="st-controls">
        {choose('Test', o.kind, switchKind, [['mean', 'one mean (t test)'], ['proportion', 'one proportion (z test)']])}
        {choose('Hₐ', o.alt, set('alt'), Object.entries(ALTS))}
        {choose('Confidence', o.conf, set('conf'), [[0.9, '90%'], [0.95, '95%'], [0.99, '99%']])}
      </div>
      <div className="st-controls">
        {o.kind === 'mean' ? <>
          {NUM_BOX('n', o.n, set('n'), { step: 1, min: 2 })}{NUM_BOX('sample mean x̄', o.xbar, set('xbar'))}{NUM_BOX('sample sd s', o.s, set('s'), { min: 0 })}{NUM_BOX('claimed μ₀', o.mu0, set('mu0'))}
        </> : <>
          {NUM_BOX('successes x', o.x, set('x'), { step: 1, min: 0 })}{NUM_BOX('n', o.n, set('n'), { step: 1, min: 1 })}{NUM_BOX('claimed p₀', o.p0, set('p0'), { step: 0.01, min: 0, max: 1 })}
        </>}
      </div>
      {r ? <div className="sb-result"><Result r={r} /></div>
        : <p className="st-feedback st-bad">{o.kind === 'mean' ? 'n must be a whole number of at least 2, and s above 0.' : 'x and n are whole numbers with x ≤ n, and p₀ is between 0 and 1.'}</p>}
    </section>}
    code={<LiveCode code={oneTestCode(o)} note={o.kind === 'mean' ? 'The t test from a summary (n, x̄, s), as a textbook gives it. With the raw data, ttest_1samp does it in one call.' : 'The z test for a proportion, with the exact binomial test beside it.'} />}
    side={<>
      <Readout stats={[[r?.statName ?? 'statistic', r ? fmt(r.stat, 3) : '—', 'spread'], ['p-value', r ? fmt(r.p, 4) : '—', 'mean'], [`${Math.round(o.conf * 100)}% ${o.alt === 'two-sided' ? 'interval' : 'bound'}`, r ? `${fmt(r.ci[0], 3)} to ${fmt(r.ci[1], 3)}` : '—', 'median']]} />
      <Formula title="The statistic, with these numbers" tex={o.kind === 'mean'
        ? `t = \\frac{${o.xbar} - ${o.mu0}}{${o.s}/\\sqrt{${o.n}}} = ${r ? fmt(r.stat, 3) : '?'}, \\quad df = ${o.n - 1}`
        : `z = \\frac{${fmt(o.x / o.n, 4)} - ${o.p0}}{\\sqrt{${o.p0}(1 - ${o.p0})/${o.n}}} = ${r ? fmt(r.stat, 3) : '?'}`}>
        <p className="st-muted">{o.kind === 'mean' ? 'σ is unknown, so the sample sd s stands in for it and the t curve (df = n − 1) replaces the normal.' : `The standard error uses the claimed p₀. Conditions: n·p₀ = ${fmt(o.n * o.p0, 1)} and n·(1 − p₀) = ${fmt(o.n * (1 - o.p0), 1)}, both should be at least 10.`}</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}
