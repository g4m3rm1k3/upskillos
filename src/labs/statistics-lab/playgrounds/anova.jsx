// Playgrounds for module 6, ANOVA and chi-square. Each reports its state to the lesson's "predict, then
// break it" tasks. Reused, not rebuilt: the tests are the Data Bench's (anova, tukeyHSD and
// chiSquareIndependence in bench/inference.js), drawn with its Result, so what a learner sees here is
// what the Bench gives. New here: three machines whose means you drag, with the between and within
// distances drawn and their mean squares as two bars; Tukey's intervals for four groups beside a
// false-alarm counter; and an editable two-way table with each row's mix drawn against the overall mix.
import { useState } from 'react'
import { anova, chiSquareIndependence, tukeyHSD } from '../bench/inference.js'
import { Result } from '../bench/results.jsx'
import '../bench/bench.css'
import { XAxis, keyNudge, scale, useSvgPoint } from '../chart.jsx'
import { fmt, mean } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'
import { normalScores } from './twogroups.jsx'

const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const BASE = 50
const HUES = ['var(--c-data)', 'var(--c-mean)', 'var(--c-fit)', 'var(--c-median)']
const r2 = v => Math.round(v * 100) / 100

/** A group of n values with exactly this mean and sample sd, rounded to hundredths for the code. */
const groupOf = (name, mu, sd, n) => ({ name, values: normalScores(n).map(z => r2(mu + sd * z)) })

// ---------------------------------------------------------------- One-way ANOVA
/** Machines A, B and C: A averages 50, B and C sit gapB and gapC away. */
export function anovaModel({ gapB, gapC, sd, n }) {
  const groups = [groupOf('A', BASE, sd, n), groupOf('B', BASE + gapB, sd, n), groupOf('C', BASE + gapC, sd, n)]
  const a = anova(groups)
  return { groups, a, r: { kind: 'anova', ...a, tukey: tukeyHSD(groups), alpha: 0.05, name: 'diameter', by: 'machine', samples: groups } }
}

function MachineRows({ groups, sd, setGap }) {
  const { svg, drag } = useSvgPoint()
  // The axis depends only on the spread, so it stays still while a mean is dragged.
  const W = 640, rowH = 78, top = 30, H = top + groups.length * rowH + 40, lo = BASE - 8 - 2.5 * sd, hi = BASE + 8 + 2.5 * sd
  const x = scale([lo, hi], [76, W - 24])
  const grand = mean(groups.flatMap(g => g.values))
  const clamp = v => Math.min(hi, Math.max(lo, v))
  const setFrom = (i, v) => setGap(i, Math.max(-8, Math.min(8, Math.round((v - BASE) * 2) / 2)))
  return <svg ref={svg} className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Three machines on one axis. ${groups.map(g => `${g.name}: mean ${fmt(mean(g.values), 2)}`).join('; ')}. Grand mean ${fmt(grand, 2)}. Thin lines join each part to its machine's mean (within); thick lines join each machine's mean to the grand mean (between).`}>
    <line className="st-m6-grand" x1={x(grand)} x2={x(grand)} y1={top - 4} y2={top + groups.length * rowH - 10} />
    <text className="st-tag st-m6-grand-tag" x={x(grand)} y={top - 10} textAnchor="middle">grand mean {fmt(grand, 2)}</text>
    {groups.map((g, i) => {
      const base = top + i * rowH + rowH / 2, m = mean(g.values)
      return <g key={g.name} style={{ '--g': HUES[i] }}>
        <text className="st-tm-name" x={8} y={base + 4}>Machine {g.name}</text>
        {g.values.map((v, j) => {
          const cy = base - 14 + ((j * 11) % 28)
          return <g key={j}>
            <line className="st-m6-within" x1={x(clamp(v))} x2={x(m)} y1={cy} y2={cy} />
            <circle className="st-m6-dot" cx={x(clamp(v))} cy={cy} r={4} />
          </g>
        })}
        <line className="st-m6-between" x1={x(grand)} x2={x(m)} y1={base + 22} y2={base + 22} />
        <line className="st-m6-mean" x1={x(m)} x2={x(m)} y1={base - 26} y2={base + 26} />
        {i > 0 && <rect className="st-m6-handle" x={x(m) - 9} y={base - 28} width={18} height={56} rx={6} tabIndex={0} role="slider"
          aria-label={`Machine ${g.name} mean: drag, or use the arrow keys`} aria-valuemin={BASE - 8} aria-valuemax={BASE + 8} aria-valuenow={m}
          onKeyDown={keyNudge(0.5, d => setFrom(i, m + Math.sign(d) * Math.min(Math.abs(d), 4)))} {...drag(p => setFrom(i, x.invert(p.x)))} />}
      </g>
    })}
    <XAxis x={x} y={H - 44} lo={lo} hi={hi} label="bore diameter" />
  </svg>
}

function MeanSquareBars({ msb, msw }) {
  const W = 640, H = 92, top = Math.max(msb, msw, 1e-9)
  const x = scale([0, top], [130, W - 70])
  const rows = [['MSB, between', msb, 'st-m6-msb'], ['MSW, within', msw, 'st-m6-msw']]
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mean squares: between ${fmt(msb, 3)}, within ${fmt(msw, 3)}. F is their ratio, ${fmt(msw ? msb / msw : NaN, 3)}.`}>
    {rows.map(([label, v, cls], i) => <g key={label}>
      <text className="st-tm-name" x={8} y={22 + i * 36}>{label}</text>
      <rect className={cls} x={x(0)} y={8 + i * 36} width={Math.max(1, x(v) - x(0))} height={22} rx={4} />
      <text className="st-tag" x={x(v) + 6} y={23 + i * 36}>{fmt(v, 3)}</text>
    </g>)}
  </svg>
}

export function AnovaPlay({ tasks, solved, onSolve }) {
  const [gapB, setGapB] = useState(1)
  const [gapC, setGapC] = useState(2)
  const [sd, setSd] = useState(2)
  const [n, setN] = useState(6)
  const { groups, a, r } = anovaModel({ gapB, gapC, sd, n })
  const [between, within] = a.table
  const state = { gapB, gapC, sd, n, F: a.stat, p: a.p, reject: a.p < 0.05 }
  const setGap = (i, v) => (i === 1 ? setGapB(v) : setGapC(v))
  const code = `from scipy import stats

a = ${pyList(groups[0].values)}
b = ${pyList(groups[1].values)}
c = ${pyList(groups[2].values)}
r = stats.f_oneway(a, b, c)
print('F =', round(r.statistic, 4), ' p =', round(r.pvalue, 4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Three machines, {n} parts each. Thin lines are each part's distance from its own machine's mean: the <strong>within</strong> spread. Thick lines are each machine's distance from the grand mean: the <strong>between</strong> spread. Drag machine B or C (or use the sliders) and watch F, the ratio of the two.</p>
      <MachineRows groups={groups} sd={sd} setGap={setGap} />
      <MeanSquareBars msb={between.ms} msw={within.ms} />
      <div className="st-controls st-sliders">
        {slider('Machine B gap from A', gapB, setGapB, -8, 8, 0.5, fmt(gapB, 1))}
        {slider('Machine C gap from A', gapC, setGapC, -8, 8, 0.5, fmt(gapC, 1))}
        {slider('Spread inside each machine (sd)', sd, setSd, 0.5, 6, 0.5)}
        {slider('Parts per machine n', n, setN, 2, 30)}
      </div>
      <div className="sb-result"><Result r={r} /></div>
    </section>}
    code={<LiveCode code={code} note="The same three samples in scipy. f_oneway prints F and its p-value; the table beside the picture is what statsmodels' anova_lm prints." />}
    side={<>
      <Readout stats={[['F', fmt(a.stat, 3), 'spread'], ['p-value', fmt(a.p, 4), 'mean'], ['MSB', fmt(between.ms, 3)], ['MSW', fmt(within.ms, 3)], ['df', `${between.df}, ${within.df}`]]} />
      <Formula title="The statistic, with these numbers" tex={`F = \\frac{MSB}{MSW} = \\frac{${fmt(between.ss, 3)} / ${between.df}}{${fmt(within.ss, 3)} / ${within.df}} = ${fmt(a.stat, 3)}`}>
        <p className="st-muted">Between-groups spread over within-groups spread. If the machines were really the same, both would estimate the same noise and F would be about 1.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Tukey's HSD
export const familyRisk = (k, alpha = 0.05) => 1 - (1 - alpha) ** (k * (k - 1) / 2)

/** Groups A–D: A averages 50, the others sit gaps[0..2] away. */
export function tukeyModel({ gaps, sd, n }) {
  const groups = ['A', 'B', 'C', 'D'].map((name, i) => groupOf(name, BASE + (i ? gaps[i - 1] : 0), sd, n))
  const a = anova(groups), t = tukeyHSD(groups)
  return { groups, a, t, differ: t.pairs.filter(p => p.reject).length, r: { kind: 'anova', ...a, tukey: t, alpha: 0.05, name: 'cycle time', by: 'fixture', samples: groups } }
}

function TukeyIntervals({ t }) {
  const W = 640, rowH = 30, top = 24, H = top + t.pairs.length * rowH + 40
  const reach = Math.max(2, ...t.pairs.flatMap(p => [Math.abs(p.lower), Math.abs(p.upper)])) * 1.1
  const x = scale([-reach, reach], [96, W - 24])
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tukey intervals for every pair: ${t.pairs.map(p => `${p.group2} − ${p.group1}: ${fmt(p.lower, 2)} to ${fmt(p.upper, 2)}${p.reject ? ', differs' : ''}`).join('; ')}.`}>
    <line className="st-m5-zero" x1={x(0)} x2={x(0)} y1={top - 10} y2={top + t.pairs.length * rowH} />
    <text className="st-tag" x={x(0)} y={top - 12} textAnchor="middle">0: no difference</text>
    {t.pairs.map((p, i) => {
      const cy = top + i * rowH + rowH / 2
      return <g key={`${p.group1}${p.group2}`} className={p.reject ? 'st-m6-hit' : 'st-m6-miss'}>
        <text className="st-tm-name" x={8} y={cy + 4}>{p.group2} − {p.group1}</text>
        <line className="st-m6-ci" x1={x(p.lower)} x2={x(p.upper)} y1={cy} y2={cy} />
        <circle className="st-m6-diff" cx={x(p.diff)} cy={cy} r={5} />
        <text className="st-tag" x={W - 22} y={cy + 4} textAnchor="end">{p.reject ? 'differ' : ''}</text>
      </g>
    })}
    <XAxis x={x} y={H - 34} lo={-reach} hi={reach} label="difference in means, with Tukey's 95% interval" />
  </svg>
}

function FamilyPanel({ k, setK }) {
  const m = k * (k - 1) / 2, risk = familyRisk(k)
  return <section className="st-card st-compact st-m6-family">
    <div className="st-eyebrow">Why not a t test for every pair?</div>
    {slider('Number of groups', k, setK, 2, 10)}
    <p className="st-muted">{k} groups make <strong>{m}</strong> pair{m === 1 ? '' : 's'}. If every group is really the same and each pair gets its own test at 5%, the chance of at least one false alarm is 1 − 0.95<sup>{m}</sup> = <strong>{fmt(risk * 100, 1)}%</strong>. Tukey's method keeps it at 5% for the whole family.</p>
    <div className="st-m6-riskbar" role="img" aria-label={`Separate tests: ${fmt(risk * 100, 1)}% chance of a false alarm; Tukey: 5%.`}>
      <span className="st-m6-risk-sep" style={{ width: `${risk * 100}%` }}>separate t tests {fmt(risk * 100, 0)}%</span>
      <span className="st-m6-risk-tukey" style={{ width: '5%' }} />
    </div>
  </section>
}

export function TukeyPlay({ tasks, solved, onSolve }) {
  const [gaps, setGaps] = useState([1, 2, 3])
  const [sd, setSd] = useState(2)
  const [n, setN] = useState(6)
  const [k, setK] = useState(3)
  const { groups, a, t, differ, r } = tukeyModel({ gaps, sd, n })
  const hsd = t.qcrit * Math.sqrt(a.msw / n)
  const state = { gaps, sd, n, k, family: familyRisk(k), anovaReject: a.p < 0.05, differ }
  const setGap = i => v => setGaps(g => g.map((w, j) => (j === i ? v : w)))
  const code = `import pandas as pd
from statsmodels.stats.multicomp import pairwise_tukeyhsd

times = ${pyList(groups.flatMap(g => g.values))}
fixture = ${JSON.stringify(groups.flatMap(g => g.values.map(() => g.name))).replace(/,/g, ', ')}
print(pairwise_tukeyhsd(times, fixture, alpha=0.05))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Four fixtures, {n} cycles each. Every line is one pair's difference in means with Tukey's 95% interval. A pair differs when its interval leaves out 0. With equal group sizes every interval has the same half-width, the HSD.</p>
      <TukeyIntervals t={t} />
      <div className="st-controls st-sliders">
        {slider('B gap from A', gaps[0], setGap(0), -8, 8, 0.5, fmt(gaps[0], 1))}
        {slider('C gap from A', gaps[1], setGap(1), -8, 8, 0.5, fmt(gaps[1], 1))}
        {slider('D gap from A', gaps[2], setGap(2), -8, 8, 0.5, fmt(gaps[2], 1))}
        {slider('Spread inside each fixture (sd)', sd, setSd, 0.5, 6, 0.5)}
        {slider('Cycles per fixture n', n, setN, 2, 30)}
      </div>
      <FamilyPanel k={k} setK={setK} />
      <div className="sb-result"><Result r={r} /></div>
    </section>}
    code={<LiveCode code={code} note="The same 4 fixtures in statsmodels: one column of times, one column of fixture names. Each row of the table is one interval in the picture." />}
    side={<>
      <Readout stats={[['ANOVA p', fmt(a.p, 4), 'mean'], ['pairs that differ', `${differ} of 6`, 'spread'], ['q*', fmt(t.qcrit, 3)], ['HSD', fmt(hsd, 3), 'fit'], ['MSW', fmt(a.msw, 3)]]} />
      <Formula title="The yardstick, with these numbers" tex={`HSD = q^* \\sqrt{\\frac{MSW}{n}} = ${fmt(t.qcrit, 3)} \\sqrt{\\frac{${fmt(a.msw, 3)}}{${n}}} = ${fmt(hsd, 3)}`}>
        <p className="st-muted">Any two fixtures whose means are further apart than {fmt(hsd, 2)} differ. q* is bigger than a t cutoff because it allows for picking the biggest of 6 gaps.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Chi-square
export const CHI_ROWS = ['day', 'night']
export const CHI_COLS = ['pass', 'rework', 'scrap']
export const CHI_START = [[88, 9, 3], [72, 21, 7]]

/** The test on a table, or null when a row or column is empty or a count is not a whole number ≥ 0. */
export function chiModel(table) {
  const ok = table.flat().every(v => Number.isInteger(v) && v >= 0)
    && table.every(row => row.some(v => v > 0)) && table[0].every((_, j) => table.some(row => row[j] > 0))
  if (!ok) return null
  const c = chiSquareIndependence(table)
  return { kind: 'chi', ...c, table, rowLevels: CHI_ROWS, colLevels: CHI_COLS, rowName: 'shift', colName: 'outcome' }
}

function MixBars({ table }) {
  const W = 640, rowH = 40, top = 10
  const colT = table[0].map((_, j) => table.reduce((a, row) => a + row[j], 0))
  const rows = [...table.map((row, i) => [CHI_ROWS[i], row]), ['all parts', colT]]
  const H = top + rows.length * rowH + 30
  const x = scale([0, 1], [96, W - 24])
  return <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Each shift's mix of outcomes, as shares of its parts, above the overall mix. ${rows.map(([name, row]) => { const t = row.reduce((a, b) => a + b, 0); return `${name}: ${row.map((v, j) => `${CHI_COLS[j]} ${fmt((v / t) * 100, 1)}%`).join(', ')}` }).join('; ')}.`}>
    {rows.map(([name, row], i) => {
      const total = row.reduce((a, b) => a + b, 0)
      let at = 0
      return <g key={name}>
        <text className={`st-tm-name ${i === rows.length - 1 ? 'st-m6-all' : ''}`} x={8} y={top + i * rowH + 20}>{name}</text>
        {row.map((v, j) => {
          const share = total ? v / total : 0, x0 = at
          at += share
          return <g key={j}>
            <rect className={`st-m6-cat st-m6-cat${j}`} x={x(x0)} y={top + i * rowH + 4} width={Math.max(0, x(x0 + share) - x(x0))} height={24} />
            {share > 0.06 && <text className="st-m6-cat-label" x={x(x0 + share / 2)} y={top + i * rowH + 20} textAnchor="middle">{fmt(share * 100, 0)}%</text>}
          </g>
        })}
      </g>
    })}
    <g className="st-m6-legend">{CHI_COLS.map((c, j) => <g key={c} transform={`translate(${96 + j * 110},${H - 12})`}><rect className={`st-m6-cat st-m6-cat${j}`} width={12} height={12} y={-10} rx={2} /><text className="st-tag st-m6-legend-text" x={18}>{c}</text></g>)}</g>
  </svg>
}

export function ChiPlay({ tasks, solved, onSolve }) {
  const [table, setTable] = useState(CHI_START)
  const r = chiModel(table)
  const state = { table, chi2: r?.stat ?? NaN, p: r?.p ?? NaN, reject: r ? r.p < 0.05 : false, warnings: r?.warnings.length ?? 0 }
  const setCell = (i, j) => e => {
    const v = Number(e.target.value)
    if (e.target.value !== '' && Number.isFinite(v)) setTable(t => t.map((row, a) => row.map((w, b) => (a === i && b === j ? Math.max(0, Math.round(v)) : w))))
  }
  const code = `import numpy as np
from scipy import stats

table = np.array(${JSON.stringify(table).replace(/,/g, ', ')})   # rows: day, night; columns: pass, rework, scrap
res = stats.chi2_contingency(table)
print('chi2 =', round(res.statistic, 4), ' df =', res.dof, ' p =', round(res.pvalue, 4))
print(res.expected_freq)                       # row total × column total ÷ grand total
print(((table - res.expected_freq) ** 2 / res.expected_freq).round(3))   # each cell's share of chi2`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Each part from either shift is passed, reworked or scrapped. Edit the counts. If outcome does not depend on shift, both shifts' bars look like the "all parts" bar, and χ² is near 0.</p>
      <div className="st-table-wrap"><table className="st-table st-m6-grid">
        <thead><tr><th className="st-text">shift \ outcome</th>{CHI_COLS.map(c => <th key={c}>{c}</th>)}<th>total</th></tr></thead>
        <tbody>{table.map((row, i) => <tr key={CHI_ROWS[i]}><th className="st-text">{CHI_ROWS[i]}</th>
          {row.map((v, j) => <td key={j}><input type="number" min={0} step={1} value={v} onChange={setCell(i, j)} aria-label={`${CHI_ROWS[i]} shift, ${CHI_COLS[j]}`} /></td>)}
          <td>{row.reduce((a, b) => a + b, 0)}</td></tr>)}</tbody>
      </table></div>
      <div className="st-actions"><button type="button" className="st-ghost" onClick={() => setTable(CHI_START)}>Back to the starting counts</button></div>
      {r ? <>
        <MixBars table={table} />
        <div className="sb-result"><Result r={r} /></div>
      </> : <p className="st-feedback st-bad">Counts are whole numbers of parts, and every row and column needs at least one part.</p>}
    </section>}
    code={<LiveCode code={code} note="The same table in scipy. chi2_contingency works out the expected counts from the totals; the last line prints each cell's (O − E)² ÷ E." />}
    side={<>
      <Readout stats={[['χ²', r ? fmt(r.stat, 3) : '—', 'spread'], ['p-value', r ? fmt(r.p, 4) : '—', 'mean'], ['df', r ? r.df : '—'], ['smallest expected', r ? fmt(Math.min(...r.expected.flat()), 2) : '—', 'median']]} />
      <Formula title="The statistic, with these numbers" tex={r
        ? `\\chi^2 = \\sum \\frac{(O - E)^2}{E} = ${fmt(r.stat, 3)}`
        : '\\chi^2 = ?'}>
        {r && <p className="st-muted st-m6-terms">The six terms: {table.flatMap((row, i) => row.map((o, j) => `${CHI_ROWS[i]} ${CHI_COLS[j]} ${fmt((o - r.expected[i][j]) ** 2 / r.expected[i][j], 2)}`)).join(' · ')}.</p>}
        <p className="st-muted">One term per cell. The expected count E is the row total × column total ÷ grand total: what that cell would hold if shift and outcome were unrelated.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}
