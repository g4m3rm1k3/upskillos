// Playgrounds for the two "Going further" models: two-way ANOVA (module 6) and logistic regression
// (module 5). The fits are the Data Bench's (bench/models.js). Each exports a plain model function,
// which playgrounds.test.js uses to check that every task can be solved.
import { useState } from 'react'
import { chanceAt, logistic, twoWayAnova } from '../bench/models.js'
import { InteractionPlot, TwoWayTable } from '../bench/results.jsx'
import '../bench/bench.css'
import { XAxis, YAxis, scale } from '../chart.jsx'
import { fitLine, fmt } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'
import { normalScores } from './twogroups.jsx'

const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const r2 = v => Math.round(v * 100) / 100

// ---------------------------------------------------------------- Two-way ANOVA
const TEMPS = ['20 °C', '40 °C', '60 °C']
/** Two glues at three temperatures. `glue` and `heat` move whole lines, `twist` tilts them against each other. */
export function twoWayModel({ glue, heat, twist, sd, n }) {
  const rows = ['A', 'B'].flatMap((g, i) => TEMPS.flatMap((t, j) => normalScores(n).map(z => [`Glue ${g}`, t, r2(50 + i * glue + (j - 1) * (heat + (i ? -twist : twist)) + sd * z)])))
  const m = twoWayAnova(rows, ['Glue', 'Temperature']), [a, b, ab] = m.table
  return { m, state: { pA: a.p, pB: b.p, pAB: ab.p, twist } }
}

export function TwoWayPlay({ tasks, solved, onSolve }) {
  const [glue, setGlue] = useState(1), [heat, setHeat] = useState(1), [twist, setTwist] = useState(1), [sd, setSd] = useState(2), [n, setN] = useState(4)
  const { m, state } = twoWayModel({ glue, heat, twist, sd, n }), [a, b, ab] = m.table
  const gaps = TEMPS.map((_, j) => m.means[1][j] - m.means[0][j])
  const code = `import pandas as pd
import statsmodels.api as sm
from statsmodels.formula.api import ols

df = pd.DataFrame({
    'glue': ['A'] * ${3 * n} + ['B'] * ${3 * n},
    'temp': ([20] * ${n} + [40] * ${n} + [60] * ${n}) * 2,
    'strength': ${pyList(m.cells.flat(2))},
})
print(df.groupby(['glue', 'temp'])['strength'].mean().unstack().round(2))
model = ols('strength ~ C(glue) * C(temp)', data=df).fit()
print(sm.stats.anova_lm(model, typ=2).round(4))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Joint strength for two glues at three temperatures, {n} joints in each cell. Large dots are cell means. Move the sliders and watch two things: whether the <strong>lines stay parallel</strong>, and which of the three p-values are small.</p>
      <InteractionPlot r={{ ...m, name: 'strength' }} />
      <TwoWayTable r={m} />
      <div className="st-controls st-sliders">
        {slider('Glue B is stronger by', glue, setGlue, -5, 5, 0.5, fmt(glue, 1))}
        {slider('Heat adds per step', heat, setHeat, -4, 4, 0.5, fmt(heat, 1))}
        {slider('Twist: the lines tilt against each other', twist, setTwist, -4, 4, 0.5, fmt(twist, 1))}
        {slider('Spread inside each cell (sd)', sd, setSd, 0.5, 8, 0.5, fmt(sd, 1))}
        {slider('Joints per cell n', n, setN, 2, 12)}
      </div>
    </section>}
    code={<LiveCode code={code} note="The same joints in statsmodels. The row with the colon is the interaction." />}
    side={<>
      <Readout stats={[['interaction p', fmt(ab.p, 4), 'spread'], ['glue p', fmt(a.p, 4), 'mean'], ['temperature p', fmt(b.p, 4), 'fit']]} />
      <Formula title="B minus A at each temperature" tex={gaps.map(g => fmt(g, 1)).join(' \\quad ')}>
        <p className="st-muted">{Math.max(...gaps) - Math.min(...gaps) < 0.05 ? 'The same gap everywhere: the lines are parallel, so there is no interaction.' : 'Different gaps: how much the glue matters depends on the temperature.'} Read the interaction first.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Logistic regression
export const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], CHIPPED = [0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1]
export function logisticModel({ y, cutoff, ask, showLine }) {
  const f = logistic(y, [HOURS], ['hours']), line = fitLine(HOURS, y), yes = y.filter(Boolean).length
  const lastZero = y.lastIndexOf(0), firstOne = y.indexOf(1), perfect = yes > 0 && yes < y.length && lastZero < firstOne
  const chances = f?.fitted ?? [], flagged = chances.map(p => p >= cutoff)
  return {
    f, line, chances, flagged, b: f ? f.coefficients.map(c => c.coef) : null,
    state: { fits: !!f, perfect, cutoff, showLine, linePrediction: line.intercept + line.slope * ask, early: y.some((v, i) => v && HOURS[i] < 6), missed: y.filter((v, i) => v && !flagged[i]).length, falseAlarms: y.filter((v, i) => !v && flagged[i]).length },
  }
}

export function LogisticPlay({ tasks, solved, onSolve }) {
  const [y, setY] = useState(CHIPPED), [cutoff, setCutoff] = useState(0.5), [ask, setAsk] = useState(7), [showLine, setShowLine] = useState(false)
  const m = logisticModel({ y, cutoff, ask, showLine }), { state, b } = m
  const W = 640, H = 330, L = 52, x = scale([0, 15], [L, W - 16]), py = scale([-0.3, 1.3], [H - 46, 12])
  const flip = i => setY(v => v.map((w, j) => (j === i ? 1 - w : w)))
  const chance = b && chanceAt(b[0] + b[1] * ask), curve = b && Array.from({ length: 121 }, (_, i) => { const h = i / 8; return `${i ? 'L' : 'M'}${x(h)},${py(chanceAt(b[0] + b[1] * h))}` }).join('')
  const code = `import numpy as np
import statsmodels.api as sm

hours = np.arange(1, 13)
chipped = np.array(${pyList(y)})
model = sm.Logit(chipped, sm.add_constant(hours)).fit(disp=0)
b0, b1 = model.params
print('b0 =', round(b0, 3), ' b1 =', round(b1, 3), ' odds ratio =', round(np.exp(b1), 3))
print('chance at ${ask} hours:', round(1 / (1 + np.exp(-(b0 + b1 * ${ask}))), 3))
flagged = model.predict() >= ${cutoff}
print('missed:', ((chipped == 1) & ~flagged).sum(), ' false alarms:', ((chipped == 0) & flagged).sum())`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Twelve drills. <strong>Click a dot</strong> to change it between chipped (1) and fine (0). The curve is the fitted chance of a chip. A drill is thrown away when its chance is at or above the cutoff.</p>
      <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Twelve drills by hours used, chipped or not${b ? `, with the fitted chance of a chip: ${fmt(chance)} at ${ask} hours` : '; no curve can be fitted'}.`}>
        <YAxis y={py} x={L} lo={-0.3} hi={1.3} grid width={W - L - 16} label="chance of a chip" />
        <rect className="st-m8-outside" x={L} y={12} width={W - L - 16} height={py(1) - 12} /><rect className="st-m8-outside" x={L} y={py(0)} width={W - L - 16} height={H - 46 - py(0)} />
        <text className="st-tag" x={L + 8} y={26}>impossible: above 100%</text><text className="st-tag" x={W - 24} y={H - 54} textAnchor="end">impossible: below 0%</text>
        {b && <><line className="st-m8-cutoff" x1={L} x2={W - 16} y1={py(cutoff)} y2={py(cutoff)} /><text className="st-tag" x={L + 8} y={py(cutoff) - 6}>cutoff {fmt(cutoff)}</text></>}
        {showLine && <line className="st-m8-line" x1={x(0)} x2={x(15)} y1={py(m.line.intercept)} y2={py(Math.min(1.3, m.line.intercept + m.line.slope * 15))} />}
        {curve && <path className="st-m7-line" fill="none" d={curve} />}
        <line className="st-m7-mark" x1={x(ask)} x2={x(ask)} y1={12} y2={H - 46} />
        {b && <circle className="st-m8-ask" cx={x(ask)} cy={py(chance)} r="6" />}
        {y.map((v, i) => <circle key={i} className={`st-m8-drill ${v ? 'is-bad' : ''} ${b && (v ? !m.flagged[i] : m.flagged[i]) ? 'is-wrong' : ''}`} cx={x(HOURS[i])} cy={py(v)} r="9" tabIndex={0} role="button" aria-pressed={!!v} aria-label={`${HOURS[i]} hours: ${v ? 'chipped' : 'fine'}`}
          onClick={() => flip(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(i) } }} />)}
        <XAxis x={x} y={H - 46} lo={0} hi={15} label="hours used" />
      </svg>
      {!b && <p className="sb-warn" role="status">{state.perfect ? 'No curve: the two outcomes are perfectly separated, so a steeper curve is always better and the search never ends.' : y.every(v => v === y[0]) ? 'No curve: every drill has the same outcome, so there is nothing to tell apart.' : 'No curve could be fitted to these outcomes.'}</p>}
      <div className="st-controls st-sliders">
        {slider('Cutoff', cutoff, setCutoff, 0.05, 0.95, 0.05, fmt(cutoff))}
        {slider('Hours to ask about', ask, setAsk, 0, 15, 0.5, fmt(ask, 1))}
        <label className="st-check"><input type="checkbox" checked={showLine} onChange={e => setShowLine(e.target.checked)} /> Show an ordinary straight line</label>
        <button type="button" onClick={() => setY(CHIPPED)}>Reset the drills</button>
      </div>
      <p className="st-muted">A thick ring marks a wrong call at this cutoff.</p>
    </section>}
    code={<LiveCode code={code} note="The same fit in statsmodels. With perfectly separated drills it raises an error or a warning: try it." />}
    side={<>
      <Readout stats={[[`chance at ${fmt(ask, 1)} h`, b ? fmt(chance, 3) : '—', 'fit'], ...(showLine ? [['the line says', fmt(state.linePrediction, 3), 'spread']] : []), ['50% at (hours)', b ? fmt(-b[0] / b[1]) : '—', 'mean'], ['odds ratio per hour', b ? fmt(Math.exp(b[1])) : '—'], ['chipped, missed', b ? state.missed : '—', 'spread'], ['fine, thrown away', b ? state.falseAlarms : '—']]} />
      {b && <Formula title={`The chance at ${fmt(ask, 1)} hours`} tex={`p = \\frac{1}{1 + e^{-(${fmt(b[0])} ${b[1] < 0 ? '-' : '+'} ${fmt(Math.abs(b[1]))} \\times ${fmt(ask, 1)})}} = ${fmt(chance, 3)}`}>
        <p className="st-muted">Log-odds {fmt(b[0] + b[1] * ask)}, odds {fmt(Math.exp(b[0] + b[1] * ask))}. One more hour multiplies the odds by {fmt(Math.exp(b[1]))}.</p>
      </Formula>}
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}
