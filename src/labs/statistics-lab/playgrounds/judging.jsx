// Playgrounds of the machine-learning module, lessons 2 and 3: folds with a leak, and judging yes/no.
import { useMemo, useState } from 'react'
import { scale } from '../chart.jsx'
import { DEGREES, PARTS, WEAR, auc, counts, foldMisses, foldsOf, noiseScore } from '../learnMaths.js'
import { fmt, mean, std } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'

const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>

// ---------------------------------------------------------------- Cross-validation
export const FOLD_CHOICES = [2, 3, 4, 5, 8, 12, 24], SENSOR_CHOICES = [5, 50, 100, 200, 500]
export function crossModel({ k, degree, deal, sensors, leak }) {
  const folds = foldsOf(WEAR.length, k, deal + 3), powers = DEGREES.map(d => ({ degree: d, misses: foldMisses(WEAR, folds, d) })).map(p => ({ ...p, average: mean(p.misses) }))
  const best = powers.reduce((a, b) => (b.average < a.average ? b : a)), now = powers[degree - 1], noise = noiseScore({ count: sensors, leak })
  return { folds, powers, now, best, noise, state: { k, degree, deal, best: best.degree, average: now.average, noise, leak } }
}
export function CrossPlay({ tasks, solved, onSolve }) {
  const [k, setK] = useState(4), [degree, setDegree] = useState(1), [deal, setDeal] = useState(1), [sensors, setSensors] = useState(5), [leak, setLeak] = useState(false)
  const m = useMemo(() => crossModel({ k, degree, deal, sensors, leak }), [k, degree, deal, sensors, leak]), top = Math.min(9, Math.max(...m.powers.map(p => p.average)))
  const code = `import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

hours = np.array(${pyList(WEAR.map(p => p.x))})
wear = np.array(${pyList(WEAR.map(p => p.y))})
X = hours.reshape(-1, 1)          # one column

model = make_pipeline(StandardScaler(), PolynomialFeatures(${degree}), LinearRegression())
folds = KFold(${k}, shuffle=True, random_state=1)
misses = -cross_val_score(model, X, wear, cv=folds, scoring='neg_root_mean_squared_error')
print('each fold:', misses.round(2))
print('average:', round(misses.mean(), 2))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">The 24 cutting tools again. Each row below is one round: the <strong>hollow</strong> tools are kept back, and the curve learns from the filled ones. Every tool is kept back exactly once.</p>
      <div className="st-m9-folds" role="img" aria-label={`${k} rounds. Misses: ${m.now.misses.map(v => fmt(v)).join(', ')}`}>{m.folds.map((pile, i) => <div key={i}><span>{WEAR.map((_, row) => <i key={row} className={pile.includes(row) ? 'is-out' : ''} />)}</span><strong>{fmt(m.now.misses[i])}</strong></div>)}</div>
      <div className="st-controls st-sliders">
        {slider('Rounds k (folds)', FOLD_CHOICES.indexOf(k), i => setK(FOLD_CHOICES[i]), 0, FOLD_CHOICES.length - 1, 1, k)}
        {slider('Highest power of hours', degree, setDegree, 1, 9)}
        <button type="button" onClick={() => setDeal(d => d + 1)}>Deal the tools again</button>
      </div>
      <p className="st-muted">The average miss for every power, over all {k} rounds:</p>
      <div className="st-m9-degrees">{m.powers.map(p => <button key={p.degree} type="button" aria-pressed={p.degree === degree} aria-label={`Power ${p.degree}: average miss ${fmt(p.average)}`} onClick={() => setDegree(p.degree)}><span className="st-m9-pair"><i className="st-m9-new" style={{ height: `${Math.min(1, p.average / top) * 84}px` }} /></span><small>{fmt(p.average, 1)}</small><b>{p.degree}</b></button>)}</div>
      <h3>And now a trap</h3>
      <p className="st-muted">Forty parts, and a lot of sensors that record <strong>nothing but noise</strong>. We keep the 5 sensors that agree best with the result, fit a regression on them, and cross-validate it. An honest R² is about 0 or below.</p>
      <div className="st-controls st-sliders">
        {slider('Sensors to choose from', SENSOR_CHOICES.indexOf(sensors), i => setSensors(SENSOR_CHOICES[i]), 0, SENSOR_CHOICES.length - 1, 1, sensors)}
        <label className="st-check"><input type="checkbox" checked={leak} onChange={e => setLeak(e.target.checked)} /> Choose the 5 on all the rows, before splitting</label>
      </div>
      <p className={`st-m9-verdict ${m.noise > 0.1 ? 'is-false' : ''}`} role="status">Cross-validated R² = <strong>{fmt(m.noise)}</strong>. {m.noise > 0.1 ? 'It looks as if the sensors could predict something. They can\'t.' : 'No use at all. That is the truth.'}</p>
    </section>}
    code={<LiveCode code={code} note="The same data in scikit-learn. It deals the folds with its own random numbers, so its misses differ a little from the picture." />}
    side={<>
      <Readout stats={[['average miss', m.now.average, 'spread'], ['best fold', Math.min(...m.now.misses)], ['worst fold', Math.max(...m.now.misses)], ['spread of the folds (s)', std(m.now.misses)], ['best power', m.best.degree, 'mean']]} />
      <Formula title={`The average of ${k} rounds`} tex={k <= 5 ? `\\frac{${m.now.misses.map(v => fmt(v)).join(' + ')}}{${k}} = ${fmt(m.now.average)}` : undefined}><p className="st-muted">Each round learns from {24 - 24 / k} tools and is judged on {24 / k}. In all, every one of the 24 has been judged by a curve that had never seen it.</p></Formula>
      <BreakIt tasks={tasks} state={m.state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Yes or no
export function verdictModel({ cutoff, missCost, checkCost }) {
  const at = t => { const c = counts(PARTS, t); return { ...c, cutoff: t, cost: c.missed * missCost + (c.alarm + c.hit) * checkCost } }
  const now = at(cutoff), all = Array.from({ length: 21 }, (_, i) => at(i / 20)), cheapest = Math.min(...all.map(c => c.cost))
  return { now, all, cheapest, state: { cutoff, missCost, checkCost, cost: now.cost, cheapest, recall: now.recall, accuracy: now.accuracy, hit: now.hit } }
}
export function VerdictPlay({ tasks, solved, onSolve }) {
  const [cutoff, setCutoff] = useState(0.5), [missCost, setMissCost] = useState(2), [checkCost, setCheckCost] = useState(1)
  const m = verdictModel({ cutoff, missCost, checkCost }), { now } = m
  const W = 640, L = 92, x = scale([0, 1], [L, W - 18]), stacks = {}
  const dots = PARTS.map(p => { const key = `${p.bad}:${Math.floor(p.p * 40 + 1e-9)}`, level = stacks[key] = (stacks[key] ?? -1) + 1; return { ...p, cx: x(Math.floor(p.p * 40 + 1e-9) / 40), cy: p.bad ? 92 - level * 13 : 222 - level * 13 } })
  const rx = scale([0, 1], [40, 210]), ry = scale([0, 1], [186, 16]), roc = [...m.all].reverse().map((c, i) => `${i ? 'L' : 'M'}${rx(c.falseRate)},${ry(c.recall)}`).join('')
  const code = `import numpy as np
from sklearn.metrics import confusion_matrix, precision_score, recall_score, roc_auc_score

bad = np.array([1] * 12 + [0] * 48)
chance = np.array(${pyList(PARTS.map(p => p.p))})
flagged = chance >= ${cutoff}
print(confusion_matrix(bad, flagged))        # rows: really good, really bad
print('recall', round(recall_score(bad, flagged), 2), ' precision', round(precision_score(bad, flagged, zero_division=0), 2))
print('AUC', round(roc_auc_score(bad, chance), 3))`
  const cell = (n, name, say, tone) => <td className={tone}><strong>{n}</strong><small>{name}<br />{say}</small></td>
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Sixty parts. A model gave each one a chance of being bad. Everything at or to the right of the cutoff is <strong>flagged</strong> and checked.</p>
      <svg className="st-m4-chart" viewBox={`0 0 ${W} 262`} role="img" aria-label={`Sixty parts by chance of being bad. At a cutoff of ${fmt(cutoff)}, ${now.hit} of 12 bad parts and ${now.alarm} of 48 good parts are flagged.`}>
        <rect className="st-m9-flagged" x={x(cutoff) - 7} y={6} width={Math.max(0, W - 10 - x(cutoff) + 7)} height={226} />
        <line className="st-m8-cutoff" x1={x(cutoff) - 7} x2={x(cutoff) - 7} y1={6} y2={232} />
        <text className="st-tag" x={8} y={82}>really bad</text><text className="st-tag" x={8} y={212}>really good</text>
        {dots.map((d, i) => { const wrong = d.bad ? d.p < cutoff : d.p >= cutoff; return <circle key={i} className={`st-m8-drill st-m9-still ${d.bad ? 'is-bad' : ''} ${wrong ? 'is-wrong' : ''}`} cx={d.cx} cy={d.cy} r="5.5" /> })}
        {[0, 0.25, 0.5, 0.75, 1].map(t => <text key={t} className="st-tag" x={x(t)} y={252} textAnchor="middle">{t}</text>)}
      </svg>
      <div className="st-controls st-sliders">
        {slider('Cutoff', cutoff, setCutoff, 0, 1, 0.05, fmt(cutoff))}
        {slider('A missed bad part costs', missCost, setMissCost, 1, 40, 1, `$${missCost}`)}
        {slider('Checking a flagged part costs', checkCost, setCheckCost, 1, 10, 1, `$${checkCost}`)}
      </div>
      <div className="st-m9-two"><table className="st-m9-confusion"><thead><tr><th /><th>flagged</th><th>let through</th></tr></thead><tbody>
        <tr><th>really bad</th>{cell(now.hit, 'caught', '', 'is-right')}{cell(now.missed, 'missed', 'Type II error', 'is-wrong')}</tr>
        <tr><th>really good</th>{cell(now.alarm, 'false alarm', 'Type I error', 'is-wrong')}{cell(now.fine, 'rightly passed', '', 'is-right')}</tr></tbody></table>
      <svg className="st-m9-roc" viewBox="0 0 224 224" role="img" aria-label={`ROC curve. AUC ${fmt(auc(PARTS))}`}><path className="st-m9-frame" d={`M${rx(0)},${ry(1)}V${ry(0)}H${rx(1)}`} /><path className="st-m9-chance" d={`M${rx(0)},${ry(0)}L${rx(1)},${ry(1)}`} /><path className="st-m7-line" fill="none" d={roc} /><circle className="st-m8-ask" cx={rx(now.falseRate)} cy={ry(now.recall)} r="6" /><text className="st-tag" x={125} y={210} textAnchor="middle">share of good parts flagged</text><text className="st-tag" transform="translate(28 101) rotate(-90)" textAnchor="middle">share of bad caught</text></svg></div>
    </section>}
    code={<LiveCode code={code} note="The same sixty parts in scikit-learn. Its table puts the good parts in the first row." />}
    side={<>
      <Readout stats={[['recall', now.recall, 'fit'], ['precision', Number.isFinite(now.precision) ? now.precision : 'none flagged', 'mean'], ['accuracy', now.accuracy], ['AUC', auc(PARTS), 'median'], ['cost', `$${now.cost}`, 'spread'], ['cheapest possible', `$${m.cheapest}`]]} />
      <Formula title="Recall and precision, with these numbers" tex={`\\frac{${now.hit}}{${now.hit} + ${now.missed}} = ${fmt(now.recall)} \\qquad ${now.hit + now.alarm ? `\\frac{${now.hit}}{${now.hit} + ${now.alarm}} = ${fmt(now.precision)}` : '\\text{none flagged}'}`}><p className="st-muted">Of the bad parts, how many are caught? Of the flagged ones, how many are bad? A thick ring marks a wrong call. AUC doesn't change with the cutoff.</p></Formula>
      <BreakIt tasks={tasks} state={m.state} solved={solved} onSolve={onSolve} />
    </>} />
}
