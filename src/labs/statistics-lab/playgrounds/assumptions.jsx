// Playgrounds for module 7, checking assumptions. The tests are the Data Bench's (bench/ranks.js and
// bench/inference.js), so what a learner sees here is what the Bench gives. Each exports a plain model
// function, which playgrounds.test.js uses to check that every task can be solved.
import { useRef, useState } from 'react'
import { normInv } from '../bench/distributions.js'
import { oneSampleT, twoSampleT } from '../bench/inference.js'
import { mannWhitney, shapiroWilk, signedRank } from '../bench/ranks.js'
import { XAxis, YAxis, padded, scale } from '../chart.jsx'
import { fmt, histogram, mean, median, quantile, seeded, std } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { DotPlot, Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'
import { normalScores } from './twogroups.jsx'

const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const r2 = v => Math.round(v * 100) / 100
const word = (p, yes, no) => (p < 0.05 ? yes : no)

// ---------------------------------------------------------------- Q–Q plot
/** n waiting times with a right tail set by `skew`; `out` pushes the largest one further, in sds. */
export function qqModel({ skew, n, out, log }) {
  const raw = normalScores(n).map(z => r2(20 * Math.exp(skew * z)))
  if (out) raw[n - 1] = r2(raw[n - 1] + out * std(raw))
  const values = log ? raw.map(Math.log) : raw, m = mean(values), s = std(values)
  const points = values.map((v, i) => [normInv((i + 0.5) / n), v])
  return { raw, values, points, mean: m, sd: s, r: shapiroWilk(values) }
}

function QQPicture({ m, label }) {
  const W = 640, H = 330, L = 58, B = 46
  const zs = m.points.map(p => p[0]), [x0, x1] = padded(zs, 0.1), line = z => m.mean + z * m.sd
  const [y0, y1] = padded([...m.values, line(x0), line(x1)], 0.06), x = scale([x0, x1], [L, W - 18]), y = scale([y0, y1], [H - B, 14])
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Normal Q–Q plot of ${label}, ${m.points.length} points. Smallest ${fmt(m.values[0])}, the line says ${fmt(line(zs[0]))}. Largest ${fmt(m.values.at(-1))}, the line says ${fmt(line(zs.at(-1)))}.`}>
    <YAxis y={y} x={L} lo={y0} hi={y1} grid width={W - L - 18} label={label} />
    <line className="st-m7-line" x1={x(x0)} x2={x(x1)} y1={y(line(x0))} y2={y(line(x1))} />
    {m.points.map(([z, v], i) => <g key={i}><line className="st-m7-gap" x1={x(z)} x2={x(z)} y1={y(line(z))} y2={y(v)} /><circle className="st-m7-dot" cx={x(z)} cy={y(v)} r={m.points.length > 80 ? 3 : 4.5} /></g>)}
    <XAxis x={x} y={H - B} lo={x0} hi={x1} label="ideal place on a bell curve (z)" />
  </svg>
}
/** A small histogram; `marks` are [value, label] lines on top of it. */
function Bars({ values, bins, label, marks = [], height = 150 }) {
  const W = 640, B = 40, h = histogram(values, bins), top = Math.max(...h.counts) || 1, lo = h.edges[0], hi = h.edges.at(-1)
  const x = scale([lo, hi], [58, W - 18]), y = scale([0, top], [height - B, 22])
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={`Histogram of ${label}, from ${fmt(lo)} to ${fmt(hi)}${marks.map(([v, t]) => `; ${t} ${fmt(v)}`).join('')}`}>
    {h.counts.map((c, i) => <rect key={i} className="st-m7-bar" x={x(h.edges[i]) + 0.5} width={Math.max(0.5, x(h.edges[i + 1]) - x(h.edges[i]) - 1)} y={y(c)} height={y(0) - y(c)} />)}
    {marks.map(([v, t, anchor = 'middle']) => <g key={t}><line className="st-m7-mark" x1={x(v)} x2={x(v)} y1={16} y2={height - B} /><text className="st-tag" x={x(v)} y={12} textAnchor={anchor}>{t}</text></g>)}
    <XAxis x={x} y={height - B} lo={lo} hi={hi} label={label} />
  </svg>
}

export function QQPlay({ tasks, solved, onSolve }) {
  const [skew, setSkew] = useState(0.8)
  const [n, setN] = useState(30)
  const [out, setOut] = useState(0)
  const [log, setLog] = useState(false)
  const m = qqModel({ skew, n, out, log }), name = log ? 'log of minutes' : 'minutes'
  const ends = [m.values[0] - (m.mean + m.points[0][0] * m.sd), m.values.at(-1) - (m.mean + m.points.at(-1)[0] * m.sd)]
  const code = `import numpy as np
from scipy import stats

x = np.array(${pyList(m.raw)})
${log ? 'x = np.log(x)\n' : ''}n = len(x)
z = stats.norm.ppf((np.arange(1, n + 1) - 0.5) / n)
line = x.mean() + z * x.std(ddof=1)
print('largest value', round(np.sort(x)[-1], 2), ' the line says', round(line[-1], 2))
W, p = stats.shapiro(x)
print('W =', round(W, 4), ' p =', round(p, 4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">{n} waiting times. Each dot is one value, placed where a bell curve would want it. The line is a perfect bell curve; the thin lines show how far each value is from it.</p>
      <QQPicture m={m} label={name} />
      <Bars values={m.values} bins={Math.min(20, Math.max(5, Math.round(Math.sqrt(n) * 1.6)))} label={name} />
      <div className="st-controls st-sliders">
        {slider('Skew', skew, setSkew, 0.1, 1.2, 0.1, fmt(skew, 1))}
        {slider('Number of values n', n, setN, 5, 200)}
        {slider('Push the largest value out by (sd)', out, setOut, 0, 6, 0.5)}
        <label className="st-check"><input type="checkbox" checked={log} onChange={e => setLog(e.target.checked)} /> Take logs</label>
      </div>
    </section>}
    code={<LiveCode code={code} note="The same values in scipy: the ideal places, the line, and the Shapiro–Wilk test." />}
    side={<>
      <Readout stats={[['Shapiro–Wilk p', fmt(m.r.p, 4), 'mean'], ['W', fmt(m.r.stat, 4), 'spread'], ['n', n], ['verdict at 5%', word(m.r.p, 'not normal', 'no bend found')]]} />
      <Formula title="Reading the ends" tex={'\\text{ideal value} = \\bar x + z\\, s'}>
        <p className="st-muted">Left end {fmt(Math.abs(ends[0]))} {ends[0] >= 0 ? 'above' : 'below'} the line, right end {fmt(Math.abs(ends[1]))} {ends[1] >= 0 ? 'above' : 'below'} it. {ends[0] > m.sd * 0.15 && ends[1] > m.sd * 0.15 ? 'Both above: a bow, so a long tail on the right.' : 'No clear bow.'}</p>
      </Formula>
      <BreakIt tasks={tasks} state={{ skew, n, out, log, p: m.r.p }} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Signed ranks
export const SAVED = [3, 5, 8, 2, 6, -1, 4, 7]
export function signedModel(d) {
  const r = signedRank(d), t = d.length > 1 && std(d) > 0 ? oneSampleT(d, 0) : { p: NaN }
  return { r, pT: t.p, pW: r.p, pSign: r.sign.p, plus: r.plus, minus: r.minus, n: r.sign.n, negatives: d.filter(v => v < 0).length, max: Math.max(...d) }
}

/** One bar per difference, in order of size, as tall as its rank: pluses up, minuses down. */
function RankBars({ d }) {
  const W = 640, H = 190, mid = 95, order = d.filter(v => v !== 0).sort((a, b) => Math.abs(a) - Math.abs(b)), n = order.length || 1
  const sizes = order.map(Math.abs), rank = i => { const s = sizes[i]; return (sizes.indexOf(s) + sizes.lastIndexOf(s)) / 2 + 1 }
  const w = Math.min(60, (W - 90) / n), y = r => (r / n) * 68
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Ranks in order of size: ${order.map((v, i) => `${fmt(v)} has rank ${rank(i)}`).join(', ')}.`}>
    <text className="st-tm-name" x={6} y={mid - 30}>gains</text><text className="st-tm-name" x={6} y={mid + 40}>losses</text>
    <line className="st-m5-zero" x1={60} x2={W - 10} y1={mid} y2={mid} />
    {order.map((v, i) => { const r = rank(i), up = v > 0; return <g key={i}>
      <rect className={up ? 'st-m7-up' : 'st-m7-down'} x={66 + i * w} width={w - 5} y={up ? mid - y(r) : mid} height={y(r)} rx={3} />
      <text className="st-tag" x={66 + i * w + (w - 5) / 2} y={up ? mid - y(r) - 5 : mid + y(r) + 14} textAnchor="middle">{r}</text>
    </g> })}
  </svg>
}

export function SignedPlay({ tasks, solved, onSolve }) {
  const [d, setD] = useState(SAVED)
  const m = signedModel(d)
  const code = `import numpy as np
from scipy import stats

d = np.array(${pyList(d)})
d = d[d != 0]
ranks = stats.rankdata(np.abs(d))
print('W+ =', ranks[d > 0].sum(), '  W- =', ranks[d < 0].sum())
print('t test   p =', round(stats.ttest_1samp(d, 0).pvalue, 4))
print('Wilcoxon p =', round(stats.wilcoxon(d).pvalue, 4))
print('sign     p =', round(stats.binomtest(int((d > 0).sum()), len(d), 0.5).pvalue, 4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Minutes saved on each job. Drag a dot, click empty space to add one, or select one and press Delete. The bars below show what Wilcoxon sees: only the <strong>order of the sizes</strong>, gains up and losses down.</p>
      <DotPlot values={d} onChange={setD} domain={[-20, 60]} step={0.5} minCount={2} maxCount={14} label="minutes saved" flag={v => v < 0}
        marks={(x, y) => <><line className="st-m5-zero" x1={x(0)} x2={x(0)} y1={20} y2={y} /><text className="st-tag" x={x(0)} y={14} textAnchor="middle">0: no change</text></>} />
      <RankBars d={d} />
      <p className="st-m7-compare"><span className={m.pT < 0.05 ? 'is-hit' : ''}>t test p = {fmt(m.pT, 3)}</span><span className={m.pW < 0.05 ? 'is-hit' : ''}>Wilcoxon p = {fmt(m.pW, 3)}</span><span className={m.pSign < 0.05 ? 'is-hit' : ''}>sign test p = {fmt(m.pSign, 3)}</span></p>
    </section>}
    code={<LiveCode code={code} note="All three tests on the same differences. If two sizes are equal, scipy's Wilcoxon p-value can differ a little from the one above, because versions treat ties differently." />}
    side={<>
      <Readout stats={[['W⁺ gains', fmt(m.plus), 'fit'], ['W⁻ losses', fmt(m.minus), 'spread'], ['Wilcoxon p', fmt(m.pW, 4), 'mean'], ['mean', fmt(mean(d))], ['median', fmt(median(d)), 'median']]} />
      <Formula title="The check" tex={`W^+ + W^- = ${fmt(m.plus)} + ${fmt(m.minus)} = \\frac{${m.n} \\times ${m.n + 1}}{2} = ${m.n * (m.n + 1) / 2}`}>
        <p className="st-muted">With no effect, each side would hold about half: {fmt(m.n * (m.n + 1) / 4)}. A tinted p-value is below 0.05.</p>
      </Formula>
      <BreakIt tasks={tasks} state={m} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Two groups by rank
export const START_A = [21, 24, 26, 28, 30], START_B = [29, 33, 35, 38, 41]
export function rankModel(a, b) {
  const r = mannWhitney(a, b), t = twoSampleT(a, b, {})
  return { r, U: r.stat, pU: r.p, pT: t.p, nA: a.length, nB: b.length, maxB: Math.max(...b), share: r.stat / (a.length * b.length) }
}
function RankLane({ a, b, ranks }) {
  const all = [...a.map((v, i) => ({ v, g: 'A', r: ranks[i] })), ...b.map((v, i) => ({ v, g: 'B', r: ranks[a.length + i] }))].sort((p, q) => p.r - q.r)
  return <div className="st-m7-lane" role="list" aria-label="All the values in one line, smallest first">{all.map((c, i) => <span key={i} role="listitem" className={c.g === 'A' ? 'is-a' : 'is-b'}><b>{c.g}</b><small>{fmt(c.v)}</small><i>{c.r}</i></span>)}</div>
}

export function RanksPlay({ tasks, solved, onSolve }) {
  const [a, setA] = useState(START_A)
  const [b, setB] = useState(START_B)
  const m = rankModel(a, b), pairs = a.length * b.length
  const code = `import numpy as np
from scipy import stats

a = np.array(${pyList(a)})
b = np.array(${pyList(b)})
U, p = stats.mannwhitneyu(a, b)
print('A wins', U, 'of', len(a) * len(b), 'pairs   p =', round(p, 4))
print("Welch's t test p =", round(stats.ttest_ind(a, b, equal_var=False).pvalue, 4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Repair times from two teams. Drag the dots, click to add, Delete to remove. Below, every value stands in <strong>one line</strong>, with its rank underneath.</p>
      <h3 className="st-m7-team is-a">Team A</h3>
      <DotPlot values={a} onChange={setA} domain={[0, 110]} step={1} minCount={2} maxCount={8} label="minutes, team A" height={130} />
      <h3 className="st-m7-team is-b">Team B</h3>
      <div className="st-m7-b"><DotPlot values={b} onChange={setB} domain={[0, 110]} step={1} minCount={2} maxCount={8} label="minutes, team B" height={130} /></div>
      <RankLane a={a} b={b} ranks={m.r.ranks} />
      <p className="st-m7-compare"><span className={m.pT < 0.05 ? 'is-hit' : ''}>t test p = {fmt(m.pT, 3)}</span><span className={m.pU < 0.05 ? 'is-hit' : ''}>Mann–Whitney p = {fmt(m.pU, 3)}</span></p>
    </section>}
    code={<LiveCode code={code} note="Both tests on the same two groups." />}
    side={<>
      <Readout stats={[['U: pairs A wins', `${fmt(m.U)} of ${pairs}`, 'spread'], ['share', fmt(m.share), 'fit'], ['p-value', fmt(m.pU, 4), 'mean'], ['median A', fmt(median(a))], ['median B', fmt(median(b))]]} />
      <Formula title="From ranks to wins" tex={`U = R_A - \\frac{n_A(n_A + 1)}{2} = ${fmt(m.r.R1)} - ${a.length * (a.length + 1) / 2} = ${fmt(m.U)}`}>
        <p className="st-muted">If the teams were alike, A would win about {fmt(pairs / 2)} of the {pairs} pairs. A tie counts as half a win.</p>
      </Formula>
      <BreakIt tasks={tasks} state={m} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- The bootstrap
export const REPAIRS = [12, 15, 18, 20, 22, 25, 28, 35, 41, 55, 90, 240]
const STATISTICS = { mean: ['Mean', mean, 'np.mean'], median: ['Median', median, 'np.median'], sd: ['Standard deviation', std, 'lambda r: np.std(r, ddof=1)'] }
export const drawFrom = (data, rand) => data.map(() => Math.floor(rand() * data.length))
export const sampleOf = copies => Array.from({ length: copies }, () => REPAIRS).flat()
export function bootInterval(stats) { return [quantile(stats, 0.025), quantile(stats, 0.975)] }

export function BootPlay({ tasks, solved, onSolve }) {
  const [stat, setStat] = useState('mean')
  const [copies, setCopies] = useState(1)
  const [boot, setBoot] = useState([])
  const [last, setLast] = useState(null)
  const [singles, setSingles] = useState(0)
  const [seen, setSeen] = useState({})
  const rand = useRef(null)
  rand.current ??= seeded(7)
  const data = sampleOf(copies), [name, f, py] = STATISTICS[stat], real = f(data)
  const clear = () => { setBoot([]); setLast(null) }
  const one = () => { const picks = drawFrom(data, rand.current); setLast(picks); setBoot(b => [...b, f(picks.map(i => data[i]))]); setSingles(s => s + 1) }
  const many = () => { const more = Array.from({ length: 1000 }, () => f(drawFrom(data, rand.current).map(i => data[i]))); setBoot(b => [...b, ...more].slice(-10000)); setLast(null); setSeen(s => ({ ...s, [stat]: true })) }
  const times = last && REPAIRS.map((_, i) => last.filter(j => j % REPAIRS.length === i).length)
  const ready = boot.length >= 100, [lo, hi] = ready ? bootInterval(boot) : [NaN, NaN]
  const code = `import numpy as np

data = np.array(${pyList(REPAIRS)})${copies > 1 ? `\ndata = np.repeat(data, ${copies})` : ''}
statistic = ${py}
rng = np.random.default_rng(1)
boot = [statistic(rng.choice(data, size=len(data), replace=True)) for _ in range(5000)]
print('from the data:', round(statistic(data), 2))
print('standard error:', round(np.std(boot), 2))
print('95% interval:', np.percentile(boot, [2.5, 97.5]).round(1))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Twelve repair times. One resample draws {data.length} values from {copies > 1 ? `the ${data.length}` : 'them'}, putting each one back. The marks show how often each value came up in the last draw: × 0 was missed.</p>
      <div className="st-m7-data">{REPAIRS.map((v, i) => <span key={i} className={times ? (times[i] ? 'is-in' : 'is-out') : ''}><b>{v}</b><small>{times ? `× ${times[i]}` : 'min'}</small></span>)}</div>
      {last && <p>This resample's {name.toLowerCase()}: <strong>{fmt(f(last.map(i => data[i])))}</strong>. The data's own: {fmt(real)}. {times.filter(Boolean).length} of the 12 different values came up.</p>}
      <div className="st-actions"><button type="button" onClick={one}>Draw one resample</button><button type="button" className="st-primary" onClick={many}>Draw 1,000</button><button type="button" disabled={!boot.length} onClick={clear}>Clear</button></div>
      {boot.length > 0 ? <Bars values={boot} bins={boot.length < 100 ? 12 : 40} height={210} label={`${name.toLowerCase()} of each resample (${boot.length.toLocaleString()} so far)`} marks={ready ? [[lo, fmt(lo, 1), 'end'], [hi, fmt(hi, 1), 'start']] : []} />
        : <p className="st-muted">Nothing drawn yet. Start with one resample at a time.</p>}
      <div className="st-controls st-sliders">
        <label className="st-slider">Statistic <select value={stat} onChange={e => { setStat(e.target.value); clear() }} aria-label="Statistic">{Object.entries(STATISTICS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label>
        {slider('How many times the data', copies, v => { setCopies(v); clear() }, 1, 4)}
      </div>
    </section>}
    code={<LiveCode code={code} note="Five thousand resamples in NumPy. Its random numbers are different from the picture's, so the ends differ a little." />}
    side={<>
      <Readout stats={[[`${name} of the data`, fmt(real), 'mean'], ['resamples', boot.length], ['95% from', fmt(lo, 1), 'spread'], ['95% to', fmt(hi, 1), 'spread'], ['width', fmt(hi - lo, 1)], ['standard error', ready ? fmt(std(boot, 0)) : '—']]} />
      <Formula title="The percentile interval" tex={'\\left[\\hat\\theta^*_{2.5\\%},\\; \\hat\\theta^*_{97.5\\%}\\right]'}>
        <p className="st-muted">{ready ? `Cut 2.5% of the ${boot.length.toLocaleString()} results off each end. What is left runs from ${fmt(lo, 1)} to ${fmt(hi, 1)}.` : 'It appears once there are 100 resamples or more.'}{stat === 'mean' && ready ? ` For the mean you can check it: s ÷ √n = ${fmt(std(data) / Math.sqrt(data.length))}.` : ''}</p>
      </Formula>
      <BreakIt tasks={tasks} state={{ stat, copies, count: boot.length, singles, seen }} solved={solved} onSolve={onSolve} />
    </>} />
}
