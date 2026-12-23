// Playgrounds for module 2, probability and distributions. Each reports its state to the lesson's
// "predict, then break it" tasks. Reused, not rebuilt: the dice come from the Book of Nature lab's
// seeded chance helpers, and the distributions (numerics checked against scipy.stats) and their
// shaded picture are the Data Bench's own.
import { useState } from 'react'
import { PAIRS, die, random } from '../../book-of-nature/chance.js'
import { DISTRIBUTIONS, distribution, probability } from '../bench/distributions.js'
import { DistPicture } from '../bench/results.jsx'
import '../bench/bench.css'
import { fmt } from '../stats.js'
import { BreakIt } from '../Study.jsx'
import { Formula, Layout, LiveCode, Readout } from './common.jsx'

const pct = p => `${fmt(p * 100, 2)}%`
const frac = (k, n) => `${k}/${n}`

// ---------------------------------------------------------------- Two dice: the rules of probability
export const EVENTS = {
  sum7: ['the total is 7', (a, b) => a + b === 7],
  doubles: ['a double (both the same)', (a, b) => a === b],
  six: ['at least one six', (a, b) => a === 6 || b === 6],
  noSix: ['no six at all', (a, b) => a !== 6 && b !== 6],
  firstSix: ['the first die is a six', a => a === 6],
  firstEven: ['the first die is even', a => a % 2 === 0],
  secondEven: ['the second die is even', (a, b) => b % 2 === 0],
  big: ['the total is 10 or more', (a, b) => a + b >= 10],
}
export function diceState(a, b) {
  const A = PAIRS.filter(([x, y]) => EVENTS[a][1](x, y)).length
  const B = PAIRS.filter(([x, y]) => EVENTS[b][1](x, y)).length
  const both = PAIRS.filter(([x, y]) => EVENTS[a][1](x, y) && EVENTS[b][1](x, y)).length
  const either = PAIRS.filter(([x, y]) => EVENTS[a][1](x, y) || EVENTS[b][1](x, y)).length
  return { A, B, both, either, pA: A / 36, pB: B / 36, pAnd: both / 36, pOr: either / 36, disjoint: both === 0, independent: Math.abs(both / 36 - (A / 36) * (B / 36)) < 1e-12 }
}

export function DicePlay({ tasks, solved, onSolve }) {
  const [a, setA] = useState('sum7')
  const [b, setB] = useState('doubles')
  const [n, setN] = useState(0)
  const s = diceState(a, b)
  // The first n throws of a fixed seed: the same experiment every time, so it can be discussed.
  const next = random(2024)
  let hits = 0
  for (let i = 0; i < n; i++) { const x = die(next), y = die(next); if (EVENTS[a][1](x, y)) hits++ }
  const freqA = n ? hits / n : NaN
  const state = { a, b, ...s, n, freqA }
  const cell = 34, pad = 34
  const code = `from itertools import product
import numpy as np

outcomes = list(product(range(1, 7), repeat=2))   # all 36 (first, second) pairs
A = [o for o in outcomes if ${pyEvent(a)}]   # ${EVENTS[a][0]}
B = [o for o in outcomes if ${pyEvent(b)}]   # ${EVENTS[b][0]}
both = [o for o in A if o in B]
print('P(A) =', len(A), '/ 36 =', round(len(A) / 36, 4))
print('P(B) =', len(B), '/ 36 =', round(len(B) / 36, 4))
print('P(A and B) =', len(both), '/ 36')
print('P(A or B) =', round((len(A) + len(B) - len(both)) / 36, 4))

# Throw for real: the share of throws where A happens settles near P(A)
rng = np.random.default_rng(1)
first, second = rng.integers(1, 7, 10000), rng.integers(1, 7, 10000)
print('share of 10,000 throws:', np.mean([${pyEvent(a).replace(/o\[0\]/g, 'f').replace(/o\[1\]/g, 's')} for f, s in zip(first, second)]))`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">All 36 ways two dice can land. A square is filled if event A happens, outlined if B happens. Probability here is just counting: squares in the event ÷ 36.</p>
      <div className="st-controls">
        <label>Event A <select value={a} onChange={e => setA(e.target.value)}>{Object.entries(EVENTS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label>
        <label>Event B <select value={b} onChange={e => setB(e.target.value)}>{Object.entries(EVENTS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label>
      </div>
      <svg viewBox={`0 0 ${pad + cell * 6 + 8} ${pad + cell * 6 + 8}`} className="st-dice-grid" role="img" aria-label={`The 36 outcomes of two dice. Event A, ${EVENTS[a][0]}: ${s.A} outcomes. Event B, ${EVENTS[b][0]}: ${s.B} outcomes. Both: ${s.both}.`}>
        {[1, 2, 3, 4, 5, 6].map(i => <g key={i}>
          <text x={pad + (i - 0.5) * cell} y={pad - 10} textAnchor="middle" className="st-tag">{i}</text>
          <text x={pad - 12} y={pad + (i - 0.5) * cell + 4} textAnchor="middle" className="st-tag">{i}</text>
        </g>)}
        <text x={pad + 3 * cell} y={11} textAnchor="middle" className="st-tag">second die</text>
        <text x={10} y={pad + 3 * cell} textAnchor="middle" className="st-tag" transform={`rotate(-90 10 ${pad + 3 * cell})`}>first die</text>
        {PAIRS.map(([x, y]) => {
          const inA = EVENTS[a][1](x, y), inB = EVENTS[b][1](x, y)
          return <rect key={`${x}${y}`} x={pad + (y - 1) * cell + 2} y={pad + (x - 1) * cell + 2} width={cell - 4} height={cell - 4} rx="5"
            className={`st-die-cell${inA ? ' is-a' : ''}${inB ? ' is-b' : ''}`}><title>{`(${x}, ${y})${inA ? ' · A' : ''}${inB ? ' · B' : ''}`}</title></rect>
        })}
      </svg>
      <div className="st-controls">
        {[10, 100, 1000].map(k => <button key={k} type="button" onClick={() => setN(n + k)}>Throw {k}</button>)}
        <button type="button" onClick={() => setN(0)} disabled={!n}>Start again</button>
        <span className="st-muted" role="status">{n ? `A happened in ${hits} of ${n} throws: ${fmt(freqA, 3)} (exact: ${fmt(s.pA, 3)})` : 'No throws yet.'}</span>
      </div>
    </section>}
    code={<LiveCode code={code} note="The same counting in Python: list the 36 outcomes, keep the ones in each event, divide by 36. Then a simulation of 10,000 throws." />}
    side={<>
      <Readout stats={[['P(A)', frac(s.A, 36), 'mean'], ['P(B)', frac(s.B, 36), 'median'], ['P(A and B)', frac(s.both, 36)], ['P(A or B)', frac(s.either, 36)], ['P(not A)', frac(36 - s.A, 36)], ['P(A) × P(B)', fmt(s.pA * s.pB, 4)]]} />
      <Formula title="The addition rule, with these events" tex={`P(A \\text{ or } B) = \\tfrac{${s.A}}{36} + \\tfrac{${s.B}}{36} - \\tfrac{${s.both}}{36} = \\tfrac{${s.either}}{36}`}>
        <p className="st-muted">{s.disjoint ? 'A and B never happen together (disjoint), so nothing is subtracted.' : `The ${s.both} squares in both events would be counted twice, so they are subtracted once.`} {s.independent ? 'A and B are independent: P(A and B) equals P(A) × P(B).' : 'A and B are not independent: knowing one changes the chance of the other.'}</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}
// Each event as a Python condition on one outcome o = (first, second).
const PY_EVENTS = { sum7: 'o[0] + o[1] == 7', doubles: 'o[0] == o[1]', six: '(o[0] == 6 or o[1] == 6)', noSix: '(o[0] != 6 and o[1] != 6)', firstSix: 'o[0] == 6', firstEven: 'o[0] % 2 == 0', secondEven: 'o[1] % 2 == 0', big: 'o[0] + o[1] >= 10' }
const pyEvent = k => PY_EVENTS[k]

// ---------------------------------------------------------------- A test for a rare defect: Bayes
export function bayes(base, sens, fa) {
  const tp = base * sens, fp = (1 - base) * fa
  return { tp, fp, flagged: tp + fp, ppv: tp / (tp + fp) }
}

export function BayesPlay({ tasks, solved, onSolve }) {
  const [base, setBase] = useState(1)      // % of parts defective
  const [sens, setSens] = useState(95)     // % of defective parts the test flags
  const [fa, setFa] = useState(4)          // % of good parts the test flags anyway
  const r = bayes(base / 100, sens / 100, fa / 100)
  const N = 1000
  const D = Math.round(N * base / 100), TP = Math.round(D * sens / 100), FN = D - TP, FP = Math.round((N - D) * fa / 100), TN = N - D - FP
  const kinds = [...Array(TP).fill('tp'), ...Array(FN).fill('fn'), ...Array(FP).fill('fp'), ...Array(TN).fill('tn')]
  const state = { base, sens, fa, ppv: r.ppv, flagged: r.flagged }
  const code = `defect_rate = ${base / 100}        # share of parts that are defective
catch_rate = ${sens / 100}         # share of defective parts the test flags
false_alarm_rate = ${fa / 100}   # share of good parts the test flags anyway

flagged_defective = defect_rate * catch_rate
flagged_good = (1 - defect_rate) * false_alarm_rate
p_defect_given_flag = flagged_defective / (flagged_defective + flagged_good)
print('share of parts flagged:', round(flagged_defective + flagged_good, 4))
print('P(defective | flagged):', round(p_defect_given_flag, 4))`
  const slider = (label, value, set, min, max, step) => <label className="st-slider">{label} <strong>{value}%</strong>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} aria-label={label} /></label>
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">1,000 parts go through an automatic inspection. Each square is a part. Filled red: defective and flagged. Red outline: defective but missed. Purple: good but flagged anyway (a false alarm). Grey: good and passed.</p>
      <div className="st-controls st-sliders">
        {slider('Parts that are defective', base, setBase, 0.5, 20, 0.5)}
        {slider('Defects the test catches', sens, setSens, 50, 100, 1)}
        {slider('Good parts flagged anyway', fa, setFa, 0, 20, 0.5)}
      </div>
      <svg viewBox="0 0 402 252" className="st-bayes-grid" role="img" aria-label={`Of 1,000 parts: ${TP} defective and flagged, ${FN} defective and missed, ${FP} good but flagged, ${TN} good and passed.`}>
        {kinds.map((k, i) => <rect key={i} x={2 + (i % 40) * 10} y={2 + Math.floor(i / 40) * 10} width="8" height="8" rx="1.5" className={`st-part is-${k}`} />)}
      </svg>
      <table className="st-table st-two-way"><thead><tr><th></th><th>flagged</th><th>passed</th><th>total</th></tr></thead>
        <tbody>
          <tr><th>defective</th><td>{TP}</td><td>{FN}</td><td>{D}</td></tr>
          <tr><th>good</th><td>{FP}</td><td>{TN}</td><td>{N - D}</td></tr>
          <tr><th>total</th><td><strong>{TP + FP}</strong></td><td>{FN + TN}</td><td>{N}</td></tr>
        </tbody></table>
    </section>}
    code={<LiveCode code={code} note="The same reasoning in Python, with the exact rates rather than counts of 1,000 parts." />}
    side={<>
      <Readout stats={[['flagged', pct(r.flagged)], ['P(defective | flagged)', pct(r.ppv), 'mean'], ['flags that are false alarms', pct(1 - r.ppv), 'spread']]} />
      <Formula title="Bayes' theorem, with these numbers" tex={`P(D \\mid F) = \\frac{${fmt(base / 100, 4)} \\times ${fmt(sens / 100, 2)}}{${fmt(base / 100, 4)} \\times ${fmt(sens / 100, 2)} + ${fmt(1 - base / 100, 4)} \\times ${fmt(fa / 100, 3)}} = ${fmt(r.ppv, 3)}`}>
        <p className="st-muted">In words: of all the flagged parts, what share are really defective? Count the flagged defective parts, and divide by every flagged part.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- Counting orders and choices
export const factorial = k => (k <= 1 ? 1 : k * factorial(k - 1))
export const perms = (n, k) => factorial(n) / factorial(n - k)
export const combs = (n, k) => perms(n, k) / factorial(k)
const NAMES = 'ABCDEFGH'.split('')
function arrangements(items, k, ordered) {
  if (k === 0) return [[]]
  const out = []
  items.forEach((x, i) => {
    const rest = ordered ? items.filter((_, j) => j !== i) : items.slice(i + 1)
    for (const tail of arrangements(rest, k - 1, ordered)) out.push([x, ...tail])
  })
  return out
}

export function CountPlay({ tasks, solved, onSolve }) {
  const [n, setN] = useState(5)
  const [k, setK] = useState(2)
  const [ordered, setOrdered] = useState(false)
  const kk = Math.min(k, n)
  const P = perms(n, kk), C = combs(n, kk), count = ordered ? P : C
  const items = NAMES.slice(0, n)
  const listed = count <= 120 ? arrangements(items, kk, ordered) : null
  const state = { n, k: kk, ordered, count, perms: P, combs: C }
  const code = `from itertools import combinations, permutations
from math import comb, perm

items = ${JSON.stringify(items)}
print(len(list(${ordered ? 'permutations' : 'combinations'}(items, ${kk}))))   # list them all and count
print(${ordered ? 'perm' : 'comb'}(${n}, ${kk}))                                  # or use the formula`
  return <Layout
    stage={<section className="st-stage">
      <p className="st-muted">Pick {kk} of {n} machines, A to {NAMES[n - 1]}. When <strong>order matters</strong> (a first and a second shift, say), AB and BA are different. When it doesn't (just "who is in the team"), they are the same choice.</p>
      <div className="st-controls st-sliders">
        <label className="st-slider">items n <strong>{n}</strong><input type="range" min="2" max="8" value={n} onChange={e => setN(Number(e.target.value))} aria-label="items n" /></label>
        <label className="st-slider">chosen k <strong>{kk}</strong><input type="range" min="1" max={n} value={kk} onChange={e => setK(Number(e.target.value))} aria-label="chosen k" /></label>
        <label><input type="checkbox" checked={ordered} onChange={e => setOrdered(e.target.checked)} /> order matters</label>
      </div>
      <div className="st-arrangements" aria-label={`${count} ${ordered ? 'orders' : 'choices'}`}>
        {listed ? listed.map(x => <span key={x.join('')}>{x.join('')}</span>) : <p className="st-muted">{count.toLocaleString()} is too many to list: that is why we count with a formula.</p>}
      </div>
    </section>}
    code={<LiveCode code={code} note="Python can list them and count, or use the formula directly." />}
    side={<>
      <Readout stats={[['orders (permutations)', P.toLocaleString(), ordered ? 'mean' : undefined], ['choices (combinations)', C.toLocaleString(), ordered ? undefined : 'mean'], [`${kk}! (ways to order ${kk})`, factorial(kk)]]} />
      <Formula title="The formula, with these numbers" tex={ordered
        ? `{}_{${n}}P_{${kk}} = \\frac{${n}!}{(${n}-${kk})!} = ${P}`
        : `\\binom{${n}}{${kk}} = \\frac{${n}!}{${kk}!\\,(${n}-${kk})!} = \\frac{${P}}{${factorial(kk)}} = ${C}`}>
        <p className="st-muted">{n}! ("{n} factorial") means {Array.from({ length: n }, (_, i) => n - i).join(' × ')}. Every choice of {kk} can be put in order {factorial(kk)} ways, so there are {factorial(kk)} times as many orders as choices.</p>
      </Formula>
      <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
    </>} />
}

// ---------------------------------------------------------------- A distribution with a shaded area
const REGIONS = { below: 'at or below a', above: 'at or above a', between: 'between a and b', outside: 'outside a and b' }
const SCIPY = { normal: 'norm', t: 't', chi2: 'chi2', f: 'f', binomial: 'binom', poisson: 'poisson', uniform: 'uniform' }

function scipyCode(name, params, region, a, b) {
  const frozen = DISTRIBUTIONS[name].scipy(params)
  const disc = DISTRIBUTIONS[name].discrete
  const lo = Math.min(a, b), hi = Math.max(a, b)
  const line = {
    below: `d.cdf(${a})`,
    above: disc ? `d.sf(${a} - 1)   # sf is 1 - cdf; P(X >= a) = 1 - P(X <= a - 1)` : `d.sf(${a})   # sf is 1 - cdf`,
    between: disc ? `d.cdf(${hi}) - d.cdf(${lo} - 1)` : `d.cdf(${hi}) - d.cdf(${lo})`,
    outside: disc ? `1 - (d.cdf(${hi}) - d.cdf(${lo} - 1))` : `1 - (d.cdf(${hi}) - d.cdf(${lo}))`,
  }[region]
  return `from scipy import stats

d = ${frozen}
print('probability:', round(${line.split('   #')[0]}, 4))${line.includes('#') ? `   #${line.split('   #')[1]}` : ''}
print('mean:', round(d.mean(), 4), ' standard deviation:', round(d.std(), 4))`
}

/** A playground over the Data Bench's distributions; `names` limits the choice, `start` sets the first view. */
export function makeDistPlay({ names, start }) {
  return function DistPlay({ tasks, solved, onSolve }) {
    const [name, setName] = useState(start.name)
    const [params, setParams] = useState(start.params)
    const [region, setRegion] = useState(start.region)
    const [a, setA] = useState(start.a)
    const [b, setB] = useState(start.b)
    const def = DISTRIBUTIONS[name]
    const d = distribution(name, params)
    const p = d ? probability(d, region, a, b) : NaN
    const z = name === 'normal' ? (a - params.mu) / params.sigma : NaN
    const std = distribution('normal', { mu: 0, sigma: 1 })
    const pNormal = probability(std, region, a, b)
    const state = { name, params, region, a, b, p, mean: d?.mean, sd: d?.sd, z }
    const choose = next => {
      setName(next)
      const ps = Object.fromEntries(DISTRIBUTIONS[next].params.map(q => [q.key, q.value]))
      setParams(ps)
      const fresh = distribution(next, ps)
      if (fresh) { setA(+fresh.inv(0.9).toFixed(3)); setB(+fresh.inv(0.1).toFixed(3)) }
    }
    const setParam = (key, v) => setParams(ps => ({ ...ps, [key]: v }))
    const num = (label, value, set, step = 'any', key = label) => <label key={key} className="st-num">{label}<input type="number" step={step} value={value} onChange={e => { const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) set(v) }} /></label>
    return <Layout
      stage={<section className="st-stage">
        <div className="st-controls">
          {names.length > 1 && <label>Distribution <select value={name} onChange={e => choose(e.target.value)}>{names.map(k => <option key={k} value={k}>{DISTRIBUTIONS[k].label}</option>)}</select></label>}
          {def.params.map(q => num(q.label, params[q.key], v => setParam(q.key, v), q.step ?? 'any', q.key))}
        </div>
        <div className="st-controls">
          <label>Shade <select value={region} onChange={e => setRegion(e.target.value)}>{Object.entries(REGIONS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          {num('a', a, setA)}
          {(region === 'between' || region === 'outside') && num('b', b, setB)}
        </div>
        {d ? <DistPicture name={name} params={params} region={region} a={a} b={b} onMove={(which, v) => (which === 'a' ? setA(v) : setB(v))}
          label={`${def.label} distribution, shaded ${REGIONS[region].replace('a', String(a)).replace('b', String(b))}: probability ${fmt(p, 4)}`} />
          : <p className="st-feedback st-bad">These settings don't make a distribution: {def.params.map(q => q.label).join(', ')} must be in range.</p>}
        <p className="st-muted">Drag the cutoff lines, or type a and b. The shaded area is the probability.</p>
      </section>}
      code={<LiveCode code={scipyCode(name, params, region, a, b)} note="scipy.stats has every distribution of the course: cdf gives the area to the left, sf the area to the right." />}
      side={<>
        <Readout stats={[['shaded probability', fmt(p, 4), 'mean'], ['mean', d ? fmt(d.mean, 3) : '—'], ['standard deviation', d ? fmt(d.sd, 3) : '—', 'spread'],
          ...(name === 'normal' ? [['z of a', fmt(z, 3), 'median']] : []),
          ...(name === 't' ? [['same area, normal curve', fmt(pNormal, 4), 'median']] : [])]} />
        {name === 'normal' && <Formula title="The z-score of a" tex={`z = \\frac{a - \\mu}{\\sigma} = \\frac{${fmt(a, 4)} - ${fmt(params.mu, 4)}}{${fmt(params.sigma, 4)}} = ${fmt(z, 3)}`}>
          <p className="st-muted">How many standard deviations a is from the mean. Every normal curve becomes the same standard curve once you measure in z.</p></Formula>}
        {name === 't' && <p className="st-muted">The t curve has heavier tails than the normal: the same cutoff leaves more area beyond it. With more degrees of freedom the two become the same.</p>}
        <BreakIt tasks={tasks} state={state} solved={solved} onSolve={onSolve} />
      </>} />
  }
}

export const DiscretePlay = makeDistPlay({ names: ['binomial', 'poisson', 'uniform'], start: { name: 'binomial', params: { n: 3, p: 0.1 }, region: 'between', a: 1, b: 1 } })
export const NormalPlay = makeDistPlay({ names: ['normal'], start: { name: 'normal', params: { mu: 0, sigma: 1 }, region: 'below', a: 1, b: -1 } })
export const FamilyPlay = makeDistPlay({ names: ['t', 'chi2', 'f', 'normal'], start: { name: 't', params: { df: 4 }, region: 'above', a: 2, b: -2 } })
