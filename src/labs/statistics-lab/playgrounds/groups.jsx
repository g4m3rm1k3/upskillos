// Playgrounds of the machine-learning module, lessons 4 and 5: a tree and a forest, and k-means.
import { useMemo, useState } from 'react'
import { XAxis, YAxis, scale } from '../chart.jsx'
import { FURNACE_NEW, FURNACE_OLD, PUMPS, bestWithin, cuts, forest, groupsOf, moveCentres, rmse, settle, startCentres, tree, withinSquares } from '../learnMaths.js'
import { fmt, mean } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout, pyList } from './common.jsx'

const slider = (label, value, set, min, max, step = 1, shown = value) => <label className="st-slider">{label} <strong>{shown}</strong>
  <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
const squares = v => { const m = mean(v); return v.reduce((s, x) => s + (x - m) ** 2, 0) }

// ---------------------------------------------------------------- Trees and forests
const BEST_CUT = Math.min(...cuts(FURNACE_OLD).map(c => c.within))
export function forestModel({ mode, cut, depth, count }) {
  const left = FURNACE_OLD.filter(p => p.x < cut).map(p => p.y), right = FURNACE_OLD.filter(p => p.x >= cut).map(p => p.y)
  const within = squares(left) + squares(right), total = squares(FURNACE_OLD.map(p => p.y))
  const trees = mode === 'forest' ? forest(FURNACE_OLD, depth, count) : [tree(FURNACE_OLD, depth)], predict = mode === 'cut' ? x => (x < cut ? mean(left) : mean(right)) : x => mean(trees.map(t => t(x)))
  const miss = rows => rmse(rows.map(p => p.y), rows.map(p => predict(p.x)))
  return { left, right, within, total, trees, predict, state: { mode, depth, count, within, best: BEST_CUT, train: miss(FURNACE_OLD), test: miss(FURNACE_NEW) } }
}
const MODES = [['cut', 'One cut, by you'], ['tree', 'A tree'], ['forest', 'A forest']]
export function ForestPlay({ tasks, solved, onSolve }) {
  const [mode, setMode] = useState('cut'), [cut, setCut] = useState(850), [depth, setDepth] = useState(2), [count, setCount] = useState(1)
  const m = useMemo(() => forestModel({ mode, cut, depth, count }), [mode, cut, depth, count]), { state } = m
  const W = 640, H = 330, L = 52, x = scale([795, 1005], [L, W - 16]), y = scale([34, 62], [H - 46, 12]), path = f => Array.from({ length: 421 }, (_, i) => { const t = 795 + i / 2; return `${i ? 'L' : 'M'}${x(t)},${y(f(t))}` }).join('')
  const model = mode === 'cut' ? 'DecisionTreeRegressor(max_depth=1)' : mode === 'tree' ? `DecisionTreeRegressor(max_depth=${depth})` : `RandomForestRegressor(n_estimators=${count}, max_depth=${depth}, random_state=0)`
  const code = `import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import root_mean_squared_error
from sklearn.tree import DecisionTreeRegressor

old_x = np.array(${pyList(FURNACE_OLD.map(p => p.x))}).reshape(-1, 1)
old_y = np.array(${pyList(FURNACE_OLD.map(p => p.y))})
new_x = np.array(${pyList(FURNACE_NEW.map(p => p.x))}).reshape(-1, 1)
new_y = np.array(${pyList(FURNACE_NEW.map(p => p.y))})

model = ${model}
model.fit(old_x, old_y)
print('miss on the old parts:', round(root_mean_squared_error(old_y, model.predict(old_x)), 2))
print('miss on the new parts:', round(root_mean_squared_error(new_y, model.predict(new_x)), 2))`
  return <Layout
    stage={<section className="st-stage">
      <div className="st-controls" role="group" aria-label="What to look at">{MODES.map(([id, name]) => <button key={id} type="button" aria-pressed={mode === id} className={mode === id ? 'st-primary' : ''} onClick={() => setMode(id)}>{name}</button>)}</div>
      <p className="st-muted">Hardness of 40 parts after hardening at different temperatures. Too cold and too hot are both soft, so a straight line is no use. {mode === 'cut' ? 'Cut the temperatures in two. Each side predicts its own average.' : mode === 'tree' ? 'A tree makes the best cut, then cuts each side again, and so on.' : 'Each thin line is a tree grown on its own resample of the parts. The thick one is their average.'}</p>
      <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Hardness against temperature with the prediction. Typical miss ${fmt(state.train)} on the old parts and ${fmt(state.test)} on new ones.`}>
        <YAxis y={y} x={L} lo={34} hi={62} grid width={W - L - 16} label="hardness" /><XAxis x={x} y={H - 46} lo={795} hi={1005} label="temperature, °C" digits={0} />
        {mode === 'cut' && FURNACE_OLD.map(p => <line key={p.x} className="st-m9-miss" x1={x(p.x)} x2={x(p.x)} y1={y(p.y)} y2={y(m.predict(p.x))} />)}
        {mode === 'forest' && m.trees.slice(0, 12).map((t, i) => <path key={i} className="st-m9-thin" d={path(t)} />)}
        <path className="st-m7-line" fill="none" d={path(m.predict)} />
        {mode === 'cut' && <line className="st-m8-cutoff" x1={x(cut)} x2={x(cut)} y1={12} y2={H - 46} />}
        {FURNACE_OLD.map(p => <circle key={p.x} className="st-m9-dot-old" cx={x(p.x)} cy={y(p.y)} r="4.5" />)}
        {mode !== 'cut' && FURNACE_NEW.map(p => <circle key={p.x} className="st-m9-dot-new st-m9-small" cx={x(p.x)} cy={y(p.y)} r="3.5" />)}
      </svg>
      <div className="st-controls st-sliders">
        {mode === 'cut' && slider('Cut at', cut, setCut, 805, 995, 1, `${cut} °C`)}
        {mode !== 'cut' && slider('Depth: cuts one after the other', depth, setDepth, 1, 10)}
        {mode === 'forest' && slider('Trees', count, setCount, 1, 60)}
      </div>
    </section>}
    code={<LiveCode code={code} note="The same parts in scikit-learn. Its forest draws its own resamples, so its misses differ a little." />}
    side={<>
      <Readout stats={mode === 'cut' ? [['left average', mean(m.left), 'fit'], ['right average', mean(m.right), 'fit'], ['squares left inside', fmt(m.within, 0), 'spread'], ['squares without a cut', fmt(m.total, 0)]] : [['miss on old parts', state.train, 'fit'], ['miss on new parts', state.test, 'spread'], ['trees', m.trees.length]]} />
      {mode === 'cut' && <Formula title="What a cut is worth" tex={`SST = SSB + SSW: \\quad ${fmt(m.total, 0)} = ${fmt(m.total - m.within, 0)} + ${fmt(m.within, 0)}`}><p className="st-muted">The sums of squares of one-way ANOVA. A tree tries every possible cut and takes the one with the smallest SSW.</p></Formula>}
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- k-means
const BEST = Array.from({ length: 8 }, (_, i) => bestWithin(PUMPS, i + 1))
export function clusterModel({ centres }) {
  const group = groupsOf(PUMPS, centres), within = withinSquares(PUMPS, centres, group), end = settle(PUMPS, centres), still = within - end.within < 1e-6
  return { group, within, state: { k: centres.length, within, still, best: BEST[centres.length - 1], best3: BEST[2] } }
}
export function ClusterPlay({ tasks, solved, onSolve }) {
  const [k, setK] = useState(2), [deal, setDeal] = useState(1), [centres, setCentres] = useState(() => startCentres(PUMPS, 2, 1))
  const m = clusterModel({ centres }), start = (n, seed) => { setK(n); setDeal(seed); setCentres(startCentres(PUMPS, n, seed)) }
  const W = 640, H = 340, L = 52, x = scale([-2, 2.2], [L, W - 16]), y = scale([-1.8, 2.4], [H - 46, 12])
  const code = `import numpy as np
from sklearn.cluster import KMeans

vibration = ${pyList(PUMPS.map(p => p.x))}
warmth = ${pyList(PUMPS.map(p => p.y))}
X = np.column_stack([vibration, warmth])
for k in range(1, 7):
    model = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)
    print(k, 'groups: squares left inside', round(model.inertia_, 1))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Fifty-three pumps, each with its vibration and its temperature (as z-scores). Nobody has told us which kinds there are. The rings are the centres: every pump belongs to the nearest one.</p>
      <svg className="st-m4-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`53 pumps in ${k} groups of ${centres.map((_, i) => m.group.filter(g => g === i).length).join(', ')}. Squares left inside: ${fmt(m.within, 1)}.`}>
        <YAxis y={y} x={L} lo={-1.8} hi={2.4} grid width={W - L - 16} label="temperature (z)" /><XAxis x={x} y={H - 46} lo={-2} hi={2.2} label="vibration (z)" />
        {PUMPS.map((p, i) => <line key={i} className="st-m9-tie" x1={x(p.x)} y1={y(p.y)} x2={x(centres[m.group[i]].x)} y2={y(centres[m.group[i]].y)} />)}
        {PUMPS.map((p, i) => <circle key={i} className={`st-m9-g${m.group[i]}`} cx={x(p.x)} cy={y(p.y)} r="5.5" />)}
        {centres.map((c, i) => <g key={i}><circle className="st-m9-centre" cx={x(c.x)} cy={y(c.y)} r="12" /><text className="st-m9-name" x={x(c.x)} y={y(c.y) + 4} textAnchor="middle">{i + 1}</text></g>)}
      </svg>
      <div className="st-controls st-sliders">
        {slider('Groups k', k, n => start(n, deal), 1, 8)}
        <button type="button" className="st-primary" disabled={m.state.still} onClick={() => setCentres(moveCentres(PUMPS, centres, m.group))}>Move each centre to its average</button>
        <button type="button" disabled={m.state.still} onClick={() => setCentres(settle(PUMPS, centres).centres)}>Until it stops</button>
        <button type="button" onClick={() => start(k, deal + 1)}>Other starting centres</button>
      </div>
      <p className="st-muted" role="status">{m.state.still ? (m.within > m.state.best * 1.05 ? 'It has stopped, but this isn\'t the best it can do. A better grouping exists, and no single step leads there.' : 'It has stopped: every centre is already the average of its group.') : 'The centres aren\'t the averages of their groups yet.'}</p>
      <p className="st-muted">The smallest sum of squares that each number of groups can reach:</p>
      <div className="st-m9-degrees st-m9-eight">{BEST.map((v, i) => <button key={i} type="button" aria-pressed={i + 1 === k} aria-label={`${i + 1} groups: ${fmt(v, 1)}`} onClick={() => start(i + 1, deal)}><span className="st-m9-pair"><i className="st-m9-new" style={{ height: `${v / BEST[0] * 84}px` }} /></span><small>{fmt(v, 0)}</small><b>{i + 1}</b></button>)}</div>
    </section>}
    code={<LiveCode code={code} note="The same pumps in scikit-learn. It tries ten starts (n_init) and keeps the best." />}
    side={<>
      <Readout stats={[['groups', k], ['squares left inside', fmt(m.within, 1), 'spread'], ['best for this k', fmt(m.state.best, 1), 'fit'], ['pumps in each', centres.map((_, i) => m.group.filter(g => g === i).length).join(', ')]]} />
      <Formula title="What it makes small" tex={'SSW = \\sum_{\\text{groups}} \\sum_{i} (x_i - \\bar x_{\\text{group}})^2'}><p className="st-muted">The SSW of ANOVA, over both measurements. In ANOVA you knew the groups. Here they are what you are looking for.</p></Formula>
      <BreakIt tasks={tasks} state={m.state} solved={solved} onSolve={onSolve} />
    </>} />
}
