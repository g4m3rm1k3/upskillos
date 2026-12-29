// Playgrounds for the machine-learning module. Each exports a plain model function, which
// playgrounds.test.js uses to check that every task can be solved.
import { useState } from 'react'
import { XAxis, YAxis, scale } from '../chart.jsx'
import { DEGREES, WEAR, judge, shuffled } from '../learnMaths.js'
import { fmt } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'

const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const clip = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** Bars for a few numbers side by side, tallest at the top; `mark` is the index to point out. */
function DegreeBars({ rows, chosen, onPick, top }) {
  return <div className="st-m9-degrees" role="group" aria-label="Typical miss for each number of bends">{rows.map(r => <button key={r.degree} type="button" aria-pressed={r.degree === chosen} aria-label={`Power ${r.degree}: ${fmt(r.train)} on the old rows, ${fmt(r.test)} on the new rows`} onClick={() => onPick(r.degree)}>
    <span className="st-m9-pair"><i className="st-m9-old" style={{ height: `${clip(r.train / top, 0, 1) * 84}px` }} /><i className="st-m9-new" style={{ height: `${clip(r.test / top, 0, 1) * 84}px` }} /></span>
    <small>{r.test > top ? `${fmt(r.test, 0)}↑` : fmt(r.test, 1)}</small><b>{r.degree}</b></button>)}</div>
}

// ---------------------------------------------------------------- Old rows, new rows
export function holdoutModel({ degree, split, keep }) {
  const order = shuffled(WEAR.length, split), train = order.slice(0, keep).sort((a, b) => a - b), test = order.slice(keep).sort((a, b) => a - b)
  const rows = DEGREES.map(d => ({ degree: d, ...judge(WEAR, train, test, d) })), best = rows.reduce((a, b) => (b.test < a.test ? b : a)), now = rows[degree - 1]
  return { train, test, rows, now, best, state: { degree, split, keep, train: now.train, test: now.test, best: best.degree } }
}
export function HoldoutPlay({ tasks, solved, onSolve }) {
  const [degree, setDegree] = useState(2), [split, setSplit] = useState(2), [keep, setKeep] = useState(16)
  const m = holdoutModel({ degree, split, keep }), { state, now } = m
  const W = 640, H = 320, L = 52, lo = 15, hi = 75, x = scale([0, 12], [L, W - 16]), y = scale([lo, hi], [H - 46, 12])
  const curve = Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${x(i / 10)},${y(clip(now.f(i / 10), lo - 5, hi + 5))}`).join('')
  const code = `import numpy as np
from sklearn.metrics import root_mean_squared_error

old_x = np.array(${pyList(m.train.map(i => WEAR[i].x))})
old_y = np.array(${pyList(m.train.map(i => WEAR[i].y))})
new_x = np.array(${pyList(m.test.map(i => WEAR[i].x))})
new_y = np.array(${pyList(m.test.map(i => WEAR[i].y))})

curve = np.polyfit(old_x, old_y, ${degree})          # it sees the old rows only
print('miss on the old rows:', round(root_mean_squared_error(old_y, np.polyval(curve, old_x)), 2))
print('miss on the new rows:', round(root_mean_squared_error(new_y, np.polyval(curve, new_x)), 2))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Wear on 24 cutting tools. The curve is fitted to the <strong>filled</strong> dots only. The <strong>hollow</strong> ones are kept back, and stand in for tools you will meet next month.</p>
      <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tool wear against hours, with a curve of power ${degree}. Typical miss ${fmt(now.train)} on the old tools and ${fmt(now.test)} on the new ones.`}>
        <defs><clipPath id="st-m9-clip"><rect x={L} y={12} width={W - L - 16} height={H - 58} /></clipPath></defs>
        <YAxis y={y} x={L} lo={lo} hi={hi} grid width={W - L - 16} label="wear, µm" /><XAxis x={x} y={H - 46} lo={0} hi={12} label="hours used" />
        <g clipPath="url(#st-m9-clip)"><path className="st-m7-line" fill="none" d={curve} />{m.test.map(i => <line key={i} className="st-m9-miss" x1={x(WEAR[i].x)} x2={x(WEAR[i].x)} y1={y(WEAR[i].y)} y2={y(clip(now.f(WEAR[i].x), lo - 5, hi + 5))} />)}</g>
        {m.train.map(i => <circle key={i} className="st-m9-dot-old" cx={x(WEAR[i].x)} cy={y(WEAR[i].y)} r="6" />)}{m.test.map(i => <circle key={i} className="st-m9-dot-new" cx={x(WEAR[i].x)} cy={y(WEAR[i].y)} r="6" />)}
      </svg>
      <div className="st-controls st-sliders">
        {slider('Highest power of hours (how much it may bend)', degree, setDegree, 1, 9)}
        {slider('Tools to learn from', keep, setKeep, 12, 20, 1, `${keep} of 24`)}
        <button type="button" onClick={() => setSplit(s => s + 1)}>Deal the tools again</button>
      </div>
      <p className="st-muted">Typical miss for every power, with these tools kept back. <span className="st-m9-key st-m9-old" /> old rows <span className="st-m9-key st-m9-new" /> new rows (with its number)</p>
      <DegreeBars rows={m.rows} chosen={degree} onPick={setDegree} top={9} />
    </section>}
    code={<LiveCode code={code} note="The same tools and the same curve in NumPy, judged by scikit-learn." />}
    side={<>
      <Readout stats={[['miss on old rows', now.train, 'fit'], ['miss on new rows', now.test, 'spread'], ['new ÷ old', now.test / now.train], ['best power, this deal', m.best.degree, 'mean']]} />
      <Formula title="What the two numbers say">
        <p className="st-muted">{now.test > 1.8 * now.train ? 'Far better on old rows than on new ones: the curve has learned the luck of these tools. That is overfitting.' : now.train > 4 ? 'Bad on both: the curve can\'t bend enough. That is underfitting.' : 'Close together: what the curve learned also holds for tools it has never seen.'}</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

/** For the maths steps: average squared miss on old and new rows, for k coefficients and n rows, when luck has variance 4. */
export function Optimism() {
  const [k, setK] = useState(1), [n, setN] = useState(20), was = 4 * (n - k) / n, will = 4 * (n + k) / n
  return <div className="st-m9-optimism"><div className="st-controls st-sliders">{slider('Coefficients k', k, setK, 1, 20)}{slider('Rows n', n, setN, 20, 200, 20)}</div>
    {[['on the old rows', was, 'st-m9-old'], ['the luck itself, σ²', 4, 'st-m9-luck'], ['on new rows', will, 'st-m9-new']].map(([name, v, tone]) => <div key={name}><span>{name}</span><i className={tone} style={{ width: `${v / 8 * 60}%` }} /><strong>{fmt(v)}</strong></div>)}</div>
}
