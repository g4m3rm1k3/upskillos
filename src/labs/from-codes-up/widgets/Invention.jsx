// Stage 14, invention. The widgets run the learner's functions (randomList, nearlySorted, winRate, mean,
// benchmark, report, stdDev, shuffled, permutationTest, meanCompares, crossover, evalExpr, showExpr, grow,
// synthesize, mixedList, skipMergeSort, with insertionSort, mergeSort and comparesFor from 5.3) and step
// through every measurement one list, shuffle, size or search round at a time.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'
import { CostPlot } from './Speed.jsx'

const seedsOf = n => Array.from({ length: n }, (_, i) => i + 1)
const r2 = x => Math.round(x * 100) / 100

/** A list drawn as bars. */
function Bars({ list, max }) {
  const W = 320, H = 70, w = W / list.length
  return <svg viewBox={`0 0 ${W} ${H}`} className="fcu-schematic fcu-inv-bars" role="img" aria-label={`List of ${list.length}: ${list.slice(0, 12).join(', ')}…`}>
    {list.map((v, i) => <rect key={i} x={i * w + 0.5} y={H - (v / max) * (H - 4)} width={Math.max(1, w - 1)} height={(v / max) * (H - 4)} className="fcu-inv-bar" />)}
  </svg>
}

/** Dots for single results, with the mean and one standard deviation either side. */
function DotStrip({ rows, max, shown = Infinity }) {
  const W = 520, L = 100, R = 12, rowH = 34
  const px = v => L + (v / max) * (W - L - R)
  return <svg viewBox={`0 0 ${W} ${rows.length * rowH + 20}`} className="fcu-schematic fcu-inv-strip" role="img" aria-label={rows.map(r => `${r.name}: mean ${r2(r.mean)}, sd ${r2(r.sd)}`).join('; ')}>
    {rows.map((r, k) => { const y = 14 + k * rowH; return <g key={r.name}>
      <text x={4} y={y + 4} className="fcu-sym-small">{r.name}</text>
      <rect x={px(Math.max(0, r.mean - r.sd))} y={y - 9} width={Math.max(2, px(r.mean + r.sd) - px(Math.max(0, r.mean - r.sd)))} height={18} className={`fcu-inv-band ${r.cls}`} />
      {r.values.slice(0, shown).map((v, i) => <circle key={i} cx={px(v)} cy={y + ((i * 7) % 11) - 5} r={2.6} className={`fcu-inv-dot ${r.cls}`} />)}
      <line x1={px(r.mean)} y1={y - 12} x2={px(r.mean)} y2={y + 12} className="fcu-inv-mean" />
    </g> })}
    <text x={L} y={rows.length * rowH + 16} className="fcu-sym-small">0</text>
    <text x={W - R} y={rows.length * rowH + 16} textAnchor="end" className="fcu-sym-small">{Math.round(max).toLocaleString()} comparisons</text>
  </svg>
}

const WORK = [{ label: 'nearly sorted', input: 'near' }, { label: 'random', input: 'rand' }]

/** 14.1: seed by seed, both sorts on the same list; the tally is the learner's winRate. */
export function ClaimWidget({ fns }) {
  const [w, setW] = useState(0)
  const make = useMemo(() => (WORK[w].input === 'near' ? s => fns.nearlySorted(s, 64, 5) : s => fns.randomList(s, 64)), [fns, w])
  const seeds = seedsOf(30)
  const rate = fns.winRate(fns.insertionSort, fns.mergeSort, make, seeds)
  const frames = useMemo(() => {
    let wins = 0
    const fr = [{ list: make(1), say: `The claim: on ${WORK[w].label} lists of 64, insertion sort makes fewer comparisons than merge sort. 30 seeds.` }]
    for (const s of seeds) {
      const list = make(s), a = fns.comparesFor(fns.insertionSort, list), b = fns.comparesFor(fns.mergeSort, list)
      if (a < b) wins++
      fr.push({ list, a, b, wins, s, say: `Seed ${s}: insertion ${a}, merge ${b}. ${a < b ? 'Insertion wins.' : 'Insertion does not win.'} Tally ${wins} of ${s}.` })
    }
    fr.push({ ...fr[fr.length - 1], say: `Your winRate: ${rate}. ${rate === 1 ? 'The claim held on every list.' : rate === 0 ? 'It never held here: the claim is about nearly sorted lists only.' : 'It held sometimes.'}` })
    return fr
  }, [fns, make, w, rate])
  const steps = useSteps(frames, String(w), 300)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={WORK} value={w} onChange={setW} label="Workload" /></div>
    <div className="fcu-panel">
      <Bars list={fr.list} max={Math.max(...fr.list, 1)} />
      <table className="fcu-values"><tbody>
        <tr><th className="fcu-left">insertion sort</th><td>{fr.a ?? '—'}</td><th className="fcu-left">merge sort</th><td>{fr.b ?? '—'}</td><th className="fcu-left">wins so far</th><td>{fr.wins ?? 0} of {fr.s ?? 0}</td></tr>
      </tbody></table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next seed" /></div>
  </div>
}

/** 14.2: dots per list, mean and spread, for both sorts on one workload. */
export function BenchWidget({ fns }) {
  const [w, setW] = useState(1)
  const make = useMemo(() => (WORK[w].input === 'near' ? s => fns.nearlySorted(s, 64, 5) : s => fns.randomList(s, 64)), [fns, w])
  const seeds = seedsOf(30)
  const rows = useMemo(() => [['insertion', fns.insertionSort, 'fcu-s1'], ['merge', fns.mergeSort, 'fcu-s0']].map(([name, sort, cls]) => {
    const values = fns.benchmark(sort, make, seeds)
    return { name, cls, values, mean: fns.mean(values), sd: fns.stdDev(values), rep: fns.report(values) }
  }), [fns, make])
  const max = Math.max(...rows.flatMap(r => r.values)) * 1.05
  const frames = [{ n: 0, say: `Both sorts on the same 30 ${WORK[w].label} lists. Step to drop the measurements in.` },
    ...[1, 5, 10, 20, 30].map(n => ({ n, say: `${n} list${n > 1 ? 's' : ''} measured.${n === 30 ? ` Insertion: mean ${rows[0].rep.mean}, sd ${rows[0].rep.sd}. Merge: mean ${rows[1].rep.mean}, sd ${rows[1].rep.sd}.` : ''}` }))]
  const steps = useSteps(frames, String(w), 700)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={WORK} value={w} onChange={setW} label="Workload" /></div>
    <div className="fcu-panel">
      <DotStrip rows={rows} max={max} shown={steps.frame.n} />
      <table className="fcu-values"><caption>Your report of each</caption><thead><tr><th /><th>mean</th><th>sd</th><th>min</th><th>max</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.name}><th className="fcu-left">{r.name}</th><td>{r.rep.mean}</td><td>{r.rep.sd}</td><td>{r.rep.min}</td><td>{r.rep.max}</td></tr>)}</tbody></table>
      <p className="fcu-muted">Each dot is one list. The line is the mean; the band one standard deviation either side.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const PAIRS = [{ label: 'merge vs merge (other lists)', input: 'same' }, { label: 'insertion vs merge', input: 'diff' }]

/** 14.3: shuffles dealt one by one, then a histogram of a thousand; p from the learner's test. */
export function PermutationWidget({ fns }) {
  const [k, setK] = useState(0)
  const seeds = seedsOf(30)
  const [a, b] = useMemo(() => {
    const m = fns.benchmark(fns.mergeSort, s => fns.randomList(s, 64), seeds)
    return PAIRS[k].input === 'same' ? [m, fns.benchmark(fns.mergeSort, s => fns.randomList(s + 100, 64), seeds)] : [fns.benchmark(fns.insertionSort, s => fns.randomList(s, 64), seeds), m]
  }, [fns, k])
  const p = fns.permutationTest(a, b, 1, 1000)
  const obs = Math.abs(fns.mean(a) - fns.mean(b))
  const gaps = useMemo(() => {
    const rand = fns.seededRandom(1), pool = [...a, ...b]
    return Array.from({ length: 1000 }, () => { const s = fns.shuffled(pool, rand); return Math.abs(fns.mean(s.slice(0, a.length)) - fns.mean(s.slice(a.length))) })
  }, [fns, a, b])
  const top = Math.max(obs, ...gaps) * 1.05 || 1
  const BINS = 30, bins = Array(BINS).fill(0)
  const frames = [{ n: 0, say: `Real gap between the means: ${r2(obs)}. Now pretend the labels don't matter: pool all 60 numbers and deal them out again.` },
    ...[1, 2, 3, 4, 5].map(n => ({ n, say: `Shuffle ${n}: gap ${r2(gaps[n - 1])}${gaps[n - 1] >= obs ? ', at least the real one' : ', smaller than the real one'}.` })),
    { n: 100, say: '100 shuffles.' }, { n: 1000, say: `1000 shuffles. Your permutationTest gives p = ${p}${p < 0.01 ? ': chance almost never does this. The difference is real.' : ': chance does this often. No evidence of a difference.'}` }]
  const steps = useSteps(frames, String(k), 900)
  const n = steps.frame.n
  gaps.slice(0, n).forEach(g => { bins[Math.min(BINS - 1, Math.floor((g / top) * BINS))]++ })
  const bmax = Math.max(1, ...bins)
  const W = 520, H = 170, L = 10, B = 22
  const bx = v => L + (v / top) * (W - 2 * L)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={PAIRS} value={k} onChange={setK} label="Comparison" /></div>
    <div className="fcu-panel">
      <svg viewBox={`0 0 ${W} ${H}`} className="fcu-schematic fcu-inv-hist" role="img" aria-label={`Histogram of ${n} shuffled gaps; the real gap ${r2(obs)}; p ${p}`}>
        <line x1={L} y1={H - B} x2={W - L} y2={H - B} className="fcu-axis" />
        {bins.map((c, i) => <rect key={i} x={bx((i / BINS) * top) + 0.5} y={H - B - (c / bmax) * (H - B - 20)} width={(W - 2 * L) / BINS - 1} height={(c / bmax) * (H - B - 20)} className={(i + 1) / BINS * top > obs ? 'fcu-inv-hit' : 'fcu-inv-bin'} />)}
        <line x1={bx(obs)} y1={12} x2={bx(obs)} y2={H - B} className="fcu-inv-obs" />
        <text x={bx(obs) > W / 2 ? bx(obs) - 6 : bx(obs) + 6} y={14} textAnchor={bx(obs) > W / 2 ? 'end' : 'start'} className="fcu-sym-small">real gap {r2(obs)}</text>
        <text x={L} y={H - 6} className="fcu-sym-small">0</text><text x={W - L} y={H - 6} textAnchor="end" className="fcu-sym-small">gap {r2(top)}</text>
      </svg>
      <p className="fcu-muted">Grey: shuffled gaps. Orange: at or beyond the real gap. Shuffles so far: {n}.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const SIZES = [2, 3, 4, 5, 6, 8, 10, 12, 16]
const SEEDN = [{ label: '30 seeds', input: 30 }, { label: '100 seeds', input: 100 }]

/** 14.4: both sorts' means at each size; the learner's crossover marked. */
export function CrossoverWidget({ fns }) {
  const [k, setK] = useState(0)
  const seeds = seedsOf(SEEDN[k].input)
  const rows = useMemo(() => SIZES.map(n => [n, r2(fns.meanCompares(fns.insertionSort, n, seeds)), r2(fns.meanCompares(fns.mergeSort, n, seeds))]), [fns, k])
  const cross = fns.crossover(SIZES, seeds)
  const frames = [...rows].reverse().map(([n, i, m]) => ({ n, say: `Size ${n}: insertion ${i}, merge ${m}. ${m < i ? 'Merge lower.' : 'Merge NOT lower: the run from the top stops here.'}` }))
  frames.unshift({ n: null, say: `Walk down from 16. Your crossover says ${cross === null ? 'none' : cross}.` })
  const steps = useSteps(frames, String(k), 800)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={SEEDN} value={k} onChange={setK} label="Seeds" /></div>
    <div className="fcu-panel">
      <CostPlot series={[{ name: 'insertion', cls: 'fcu-s1', points: rows.map(r => [r[0], r[1]]) }, { name: 'merge', cls: 'fcu-s0', points: rows.map(r => [r[0], r[2]]) }]} xLabel="list size" yLabel="comparisons" />
      <table className="fcu-values fcu-wide-table"><thead><tr><th>size</th>{rows.map(r => <td key={r[0]} className={r[0] === steps.frame.n ? 'fcu-counted' : r[0] === cross ? 'fcu-row-wrote' : ''}>{r[0]}</td>)}</tr></thead>
        <tbody><tr><th>insertion</th>{rows.map(r => <td key={r[0]}>{r[1]}</td>)}</tr><tr><th>merge</th>{rows.map(r => <td key={r[0]} className={r[2] < r[1] ? '' : 'fcu-err-cell'}>{r[2]}</td>)}</tr></tbody></table>
      <p className="fcu-muted">Crossover from your function: <b>{cross ?? 'none'}</b>. Red: merge not lower at that size.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next size" /></div>
  </div>
}

/** 14.5: examples typed in; the search stepped round by round. */
export function SynthWidget({ fns }) {
  const [text, setText] = useState('1 2, 2 5, 3 10')
  const examples = text.split(',').map(p => p.trim().split(/\s+/).map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite))
  const answer = examples.length ? fns.synthesize(examples, 2) : null
  const frames = useMemo(() => {
    if (!examples.length) return [{ say: 'Type pairs like "1 2, 2 5": an input, a space, the output wanted, then a comma.' }]
    const want = JSON.stringify(examples.map(q => q[1]))
    let pool = ['x', 1, 2]
    const fr = [{ say: `Wanted outputs ${want} for inputs ${examples.map(q => q[0]).join(', ')}. Start with the leaves x, 1, 2.` }]
    for (let round = 0; round <= 2; round++) {
      const seen = new Set(), kept = []
      let found = null
      for (const e of pool) { const sig = JSON.stringify(examples.map(([x]) => fns.evalExpr(e, x))); if (seen.has(sig)) continue; seen.add(sig); kept.push(e); if (sig === want) { found = e; break } }
      fr.push({ round, pool: pool.length, kept: kept.length, sample: kept.slice(-6).map(fns.showExpr), say: `Round ${round}: ${pool.length} expressions tested; ${pool.length - kept.length} dropped for behaving like one already kept.${found ? ` ${fns.showExpr(found)} fits.` : ''}` })
      if (found || round === 2) break
      pool = [...kept, ...fns.grow(kept)]
    }
    fr.push({ ...fr[fr.length - 1], say: answer ? `Your synthesize answers ${fns.showExpr(answer)}. Check it: ${examples.map(([x, y]) => `${x} → ${fns.evalExpr(answer, x)}${fns.evalExpr(answer, x) === y ? '' : ' (wrong)'}`).join(', ')}.` : 'Your synthesize found nothing within two rounds of growth.' })
    return fr
  }, [fns, text, answer])
  const steps = useSteps(frames, text, 1000)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><label className="fcu-input-label">examples (input output, …) <input value={text} onChange={e => setText(e.target.value)} style={{ width: 200 }} /></label>
      {['1 2, 2 5, 3 10', '0 1, 1 3, 2 5', '1 1, 2 8, 3 27', '1 0, 2 3, 3 8'].map(t => <button key={t} type="button" onClick={() => setText(t)}>{t}</button>)}</div>
    <div className="fcu-panel">
      <table className="fcu-values"><tbody>
        <tr><th className="fcu-left">round</th><td>{fr.round ?? '—'}</td><th className="fcu-left">tested</th><td>{fr.pool ?? '—'}</td><th className="fcu-left">kept</th><td>{fr.kept ?? '—'}</td></tr>
      </tbody></table>
      {fr.sample && <p className="fcu-muted">Some kept: {fr.sample.map(s => <code key={s} className="fcu-inv-expr">{s}</code>)}</p>}
      <p>Answer: <b>{answer ? fns.showExpr(answer) : 'none'}</b></p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next round" /></div>
  </div>
}

const LOADS = [{ label: 'mixed', input: 'mixed' }, { label: 'random only', input: 'rand' }, { label: 'nearly sorted only', input: 'near' }]

/** 14.6: the three sorts on a workload, fairly measured; the permutation test against merge sort. */
export function InventWidget({ fns }) {
  const [w, setW] = useState(0)
  const make = useMemo(() => ({ mixed: fns.mixedList, rand: s => fns.randomList(s, 256), near: s => fns.nearlySorted(s, 256, 8) })[LOADS[w].input], [fns, w])
  const seeds = seedsOf(100)
  const rows = useMemo(() => [['skip-merge', fns.skipMergeSort, 'fcu-s2'], ['merge', fns.mergeSort, 'fcu-s0'], ['insertion', fns.insertionSort, 'fcu-s1']].map(([name, sort, cls]) => {
    const values = fns.benchmark(sort, make, seeds)
    return { name, cls, values, mean: fns.mean(values), sd: fns.stdDev(values) }
  }), [fns, make])
  const p = useMemo(() => fns.permutationTest(rows[0].values, rows[1].values, 1, 1000), [fns, rows])
  const best = [...rows].sort((a, b) => a.mean - b.mean)[0].name
  const frames = [
    { say: `100 ${LOADS[w].label} lists of 256, the same for all three sorts.` },
    { say: `Means: skip-merge ${r2(rows[0].mean)}, merge ${r2(rows[1].mean)}, insertion ${r2(rows[2].mean)}. Lowest: ${best}.` },
    { say: `Permutation test, skip-merge against merge: p = ${p}. ${p < 0.01 ? 'The gap is real.' : 'Not enough to call it real.'}` },
    { say: rows[0].mean < rows[1].mean ? `On this workload the check pays: ${r2(rows[1].mean - rows[0].mean)} fewer comparisons per list than merge sort.` : `On this workload the check costs ${r2(rows[0].mean - rows[1].mean)} extra comparisons per list: the honest trade-off.` },
  ]
  const steps = useSteps(frames, String(w), 1200)
  const max = Math.min(Math.max(...rows.flatMap(r => r.values)), rows[1].mean * 4) * 1.05
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={LOADS} value={w} onChange={setW} label="Workload" /></div>
    <div className="fcu-panel">
      <DotStrip rows={rows.map(r => ({ ...r, values: r.values.map(v => Math.min(v, max)) }))} max={max} />
      <table className="fcu-values"><caption>From your benchmark, mean, stdDev and permutationTest</caption><thead><tr><th /><th>mean</th><th>sd</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.name} className={r.name === best ? 'fcu-row-wrote' : ''}><th className="fcu-left">{r.name}</th><td>{r2(r.mean)}</td><td>{r2(r.sd)}</td></tr>)}
          <tr><th className="fcu-left">p (skip vs merge)</th><td colSpan={2} className={p < 0.01 ? '' : 'fcu-err-cell'}>{p}</td></tr></tbody></table>
      <p className="fcu-muted">Insertion sort's dots past the edge are drawn at the edge.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}
