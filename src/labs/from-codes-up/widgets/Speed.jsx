// Stage 5, speed. Every count plotted comes from the learner's functions (stepsFor, measure, ratios,
// linearSearch, binarySearch, looksFor, insertionSort, mergeSort, comparesFor, hash, put, get, collect,
// hasDuplicateSlow/Fast, looksOf), or the lab's until the lesson passes. The step modes walk one small
// example in the order the algorithm does its work.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Tabs } from './Processor.jsx'

/** A line chart of cost against size, one line per series, with the values labelled. */
export function CostPlot({ series, xLabel, yLabel, upTo = Infinity }) {
  const W = 520, H = 240, L = 58, B = 34, T = 30, R = 16
  const xs = series[0].points.map(p => p[0])
  const maxX = Math.max(...xs), maxY = Math.max(1, ...series.flatMap(s => s.points.map(p => p[1])))
  const px = x => L + (x / maxX) * (W - L - R), py = y => H - B - (y / maxY) * (H - B - T)
  return <svg viewBox={`0 0 ${W} ${H}`} className="fcu-schematic fcu-plot" role="img" aria-label={`${yLabel} against ${xLabel}: ${series.map(s => `${s.name} ${s.points.map(p => p[1]).join(', ')}`).join('; ')}`}>
    <line x1={L} y1={H - B} x2={W - R} y2={H - B} className="fcu-axis" /><line x1={L} y1={T} x2={L} y2={H - B} className="fcu-axis" />
    {[0, 0.5, 1].map(f => <text key={f} x={L - 6} y={py(maxY * f) + 4} textAnchor="end" className="fcu-sym-small">{Math.round(maxY * f).toLocaleString()}</text>)}
    {xs.filter((x, i) => i === xs.length - 1 || px(xs[i + 1]) - px(x) > 24).map(x => <text key={x} x={px(x)} y={H - B + 16} textAnchor="middle" className="fcu-sym-small">{x}</text>)}
    <text x={(L + W) / 2} y={H - 2} textAnchor="middle" className="fcu-sym-small">{xLabel}</text>
    <text x={L} y={14} className="fcu-sym-small">{yLabel} ↑</text>
    {series.map(s => {
      const pts = s.points.filter((_, i) => i <= upTo)
      return <g key={s.name} className={`fcu-series ${s.cls}`}>
        <polyline points={pts.map(p => `${px(p[0])},${py(p[1])}`).join(' ')} />
        {pts.map(p => <circle key={p[0]} cx={px(p[0])} cy={py(p[1])} r={3.5} />)}
      </g>
    })}
    {series.map((s, i) => <text key={s.name} x={L + 130 + i * 150} y={14} className={`fcu-series-label ${s.cls}`}>■ {s.name}</text>)}
  </svg>
}

const SIZES = [1, 2, 4, 8, 16, 32, 64]

/** 5.1: the compiled sum's instruction count at each size, and the doubling ratios. */
export function CostWidget({ fns }) {
  const rows = useMemo(() => fns.measure(SIZES, fns.stepsFor), [fns])
  const r = fns.ratios(rows)
  const frames = rows.map((row, i) => ({ say: `n = ${row.n}: the machine ran ${row.cost} instructions${i ? `, ${r[i - 1]} times as many as at n = ${rows[i - 1].n}` : ''}.${i === rows.length - 1 ? ' The ratios approach 2: the cost grows in step with n (13 per round, plus 7 once).' : ''}` }))
  const steps = useSteps(frames, 'cost', 1100)
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <CostPlot series={[{ name: 'instructions run', cls: 'fcu-s0', points: rows.map(x => [x.n, x.cost]) }]} xLabel="n" yLabel="instructions" upTo={steps.i} />
      <table className="fcu-values fcu-wide-table" aria-label="Measurements">
        <thead><tr><th>n</th>{rows.map(x => <td key={x.n}>{x.n}</td>)}</tr></thead>
        <tbody><tr><th>cost</th>{rows.map((x, i) => <td key={x.n} className={i === steps.i ? 'fcu-counted' : ''}>{i <= steps.i ? x.cost : ''}</td>)}</tr>
          <tr><th>ratio</th><td />{r.map((v, i) => <td key={i}>{i + 1 <= steps.i ? v : ''}</td>)}</tr></tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next size" /></div>
  </div>
}

/** 5.2: both searches on 32 sorted numbers, and their worst cases up to 1024. */
export function SearchWidget({ fns }) {
  const [tab, setTab] = useState('binary')
  const [target, setTarget] = useState(46)
  const list = fns.evens(32)
  const frames = useMemo(() => {
    const f = []
    if (tab === 'linear') {
      for (let i = 0; i < list.length; i += 1) { f.push({ at: i, lo: 0, hi: 31, say: `Look ${i + 1}: position ${i} holds ${list[i]}.${list[i] === target ? ' Found.' : ''}` }); if (list[i] === target) break }
    } else {
      let lo = 0, hi = list.length - 1
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2)
        f.push({ at: mid, lo, hi, say: `Range ${lo}..${hi} (${hi - lo + 1} items). The middle, ${mid}, holds ${list[mid]}${list[mid] === target ? ': found.' : list[mid] < target ? `, smaller than ${target}: drop the left half.` : `, bigger than ${target}: drop the right half.`}` })
        if (list[mid] === target) break
        if (list[mid] < target) lo = mid + 1; else hi = mid - 1
      }
    }
    const looks = fns.looksFor(tab === 'linear' ? fns.linearSearch : fns.binarySearch, list, target)
    const pos = (tab === 'linear' ? fns.linearSearch : fns.binarySearch)(list, target, { looks: 0 })
    f.push({ at: pos, lo: 0, hi: -1, say: `Your ${tab}Search gives ${pos} after ${looks} looks.` })
    return f
  }, [tab, target, fns]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, tab + target, 900)
  const sizes = [64, 128, 256, 512, 1024]
  const series = [
    { name: 'linear', cls: 'fcu-s1', points: sizes.map(n => [n, fns.looksFor(fns.linearSearch, fns.evens(n), -1)]) },
    { name: 'binary', cls: 'fcu-s0', points: sizes.map(n => [n, fns.looksFor(fns.binarySearch, fns.evens(n), -1)]) },
  ]
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <Tabs tabs={[['linear', 'Linear search'], ['binary', 'Binary search']]} value={tab} onChange={setTab} label="Search" />
      <label className="fcu-check">target <input type="number" value={target} onChange={e => setTarget(Number(e.target.value) || 0)} style={{ width: 70 }} /></label>
    </div>
    <div className="fcu-panel">
      <div className="fcu-cells" aria-label="The sorted list">{list.map((v, i) => <span key={i} className={`fcu-cell ${i === fr.at ? 'fcu-cell-now' : ''} ${i >= fr.lo && i <= fr.hi ? 'fcu-cell-range' : ''} ${tab === 'linear' && i < fr.at && fr.hi >= 0 ? 'fcu-cell-done' : ''}`}><b>{v}</b><small>{i}</small></span>)}</div>
      <p className="fcu-input-label">worst case (target missing), looks against list length</p>
      <CostPlot series={series} xLabel="list length" yLabel="looks" />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next look" /></div>
  </div>
}

const BARS = [7, 3, 10, 1, 12, 5, 9, 2, 11, 4, 8, 6]

/** 5.3: insertion sort and merge sort on twelve bars, and their comparisons up to 256. */
export function SortWidget({ fns }) {
  const [tab, setTab] = useState('insertion')
  const frames = useMemo(() => {
    const f = [{ a: [...BARS], hot: [], say: 'Twelve bars, out of order.' }]
    let compares = 0
    if (tab === 'insertion') {
      const a = [...BARS]
      for (let i = 1; i < a.length; i += 1) {
        let j = i
        while (j > 0) {
          compares += 1
          if (a[j - 1] <= a[j]) { f.push({ a: [...a], hot: [j - 1, j], say: `Compare ${a[j - 1]} and ${a[j]}: in order, stop. (${compares} comparisons)` }); break }
          ;[a[j - 1], a[j]] = [a[j], a[j - 1]]
          f.push({ a: [...a], hot: [j - 1, j], say: `${a[j]} > ${a[j - 1]}: swap, sliding ${a[j - 1]} left. (${compares} comparisons)` })
          j -= 1
        }
      }
    } else {
      const a = [...BARS]
      const sort = (lo, hi) => {
        if (hi - lo <= 1) return
        const mid = Math.floor((lo + hi) / 2)
        sort(lo, mid); sort(mid, hi)
        const L = a.slice(lo, mid), Rr = a.slice(mid, hi), out = []
        let i = 0, j = 0, c = 0
        while (i < L.length && j < Rr.length) { c += 1; out.push(L[i] <= Rr[j] ? L[i++] : Rr[j++]) }
        out.push(...L.slice(i), ...Rr.slice(j))
        a.splice(lo, hi - lo, ...out)
        compares += c
        f.push({ a: [...a], hot: Array.from({ length: hi - lo }, (_, k) => lo + k), say: `Merge [${L.join(', ')}] and [${Rr.join(', ')}] → [${out.join(', ')}]: ${c} comparison${c === 1 ? '' : 's'}. (${compares} so far)` })
      }
      sort(0, a.length)
    }
    const yours = fns.comparesFor(tab === 'insertion' ? fns.insertionSort : fns.mergeSort, BARS)
    f.push({ a: f[f.length - 1].a, hot: [], say: `Sorted. Your ${tab === 'insertion' ? 'insertionSort' : 'mergeSort'} counts ${yours} comparisons on these bars.` })
    return f
  }, [tab, fns])
  const steps = useSteps(frames, tab, 600)
  const sizes = [16, 32, 64, 128, 256]
  const series = [
    { name: 'insertion sort', cls: 'fcu-s1', points: sizes.map(n => [n, fns.comparesFor(fns.insertionSort, fns.reversed(n))]) },
    { name: 'merge sort', cls: 'fcu-s0', points: sizes.map(n => [n, fns.comparesFor(fns.mergeSort, fns.reversed(n))]) },
  ]
  const fr = steps.frame
  return <div className="fcu-widget">
    <Tabs tabs={[['insertion', 'Insertion sort'], ['merge', 'Merge sort']]} value={tab} onChange={setTab} label="Sort" />
    <div className="fcu-panel">
      <svg viewBox="0 0 480 150" className="fcu-schematic fcu-bars" role="img" aria-label={`Bars: ${fr.a.join(', ')}`}>
        {fr.a.map((v, i) => <g key={i} className={fr.hot.includes(i) ? 'fcu-bar-hot' : 'fcu-bar'}><rect x={14 + i * 38} y={136 - v * 10} width={30} height={v * 10} rx={3} /><text x={29 + i * 38} y={130 - v * 10} textAnchor="middle" className="fcu-sym-small">{v}</text></g>)}
      </svg>
      <p className="fcu-input-label">comparisons on a reversed list, against its length</p>
      <CostPlot series={series} xLabel="list length" yLabel="comparisons" />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

/** 5.4: eight buckets, words put in, and one lookup stepped through. */
export function HashWidget({ fns }) {
  const [words, setWords] = useState(['ant', 'bee', 'cat', 'dog', 'eel', 'fox', 'gnu', 'hen'])
  const [word, setWord] = useState('cat')
  const [extra, setExtra] = useState('')
  const table = useMemo(() => { const t = fns.makeTable(8); words.forEach((w, i) => fns.put(t, w, i)); return t }, [words, fns])
  const h = fns.hash(word, 8)
  const frames = useMemo(() => {
    const f = [{ part: 'hash', say: `hash("${word}", 8): start at 0.` }]
    let x = 0
    for (const ch of word) { const before = x; x = (x * 31 + ch.charCodeAt(0)) % 8; f.push({ part: 'hash', say: `"${ch}" is ${ch.charCodeAt(0)}: (${before} × 31 + ${ch.charCodeAt(0)}) mod 8 = ${x}.` }) }
    const bucket = table[h]
    bucket.forEach((e, k) => f.push({ part: 'look', k, say: `Bucket ${h}, entry ${k}: "${e.key}"${e.key === word ? ' — a match.' : ', not it.'}` }))
    const c = { looks: 0 }
    const v = fns.get(table, word, c)
    f.push({ part: 'done', say: `Your get gives ${v === undefined ? 'undefined (not there)' : v} after ${c.looks} look${c.looks === 1 ? '' : 's'}, out of ${words.length} words in the table.` })
    return f
  }, [word, table, h, fns, words.length])
  const steps = useSteps(frames, word + words.join(), 900)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <label className="fcu-check">look up <input type="text" value={word} onChange={e => setWord(e.target.value)} style={{ width: 110 }} spellCheck={false} /></label>
        <label className="fcu-check">add a word <input type="text" value={extra} onChange={e => setExtra(e.target.value)} style={{ width: 110 }} spellCheck={false} /></label>
        <button type="button" onClick={() => { if (extra) { setWords(w => [...w, extra]); setExtra('') } }}>Put</button>
      </div>
      <table className="fcu-values fcu-wide-table" aria-label="The buckets">
        <tbody>{table.map((bucket, k) => <tr key={k} className={k === h && fr.part !== 'hash' ? 'fcu-row-now' : ''}><th>bucket {k}</th>
          <td className="fcu-left fcu-token-row">{bucket.length ? bucket.map((e, j) => <span key={e.key} className={`fcu-token ${k === h && fr.part === 'look' && fr.k === j ? 'fcu-token-kept' : ''}`}>{e.key}</span>) : <span className="fcu-muted">empty</span>}{bucket.length > 1 && <small className="fcu-muted"> collision</small>}</td></tr>)}</tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const HEAP0 = { refs: [[1], [2], [], [4], [3], [6], []], roots: [0, 5] }
const POS = [[60, 50], [170, 50], [280, 50], [110, 150], [230, 150], [380, 50], [380, 150]]

/** 5.5: a heap of seven cells; roots and pointers can be changed; mark then sweep. */
export function GcWidget({ fns }) {
  const [roots, setRoots] = useState(HEAP0.roots)
  const [cut, setCut] = useState([])
  const refs = HEAP0.refs.map((rs, k) => rs.filter(r => !cut.includes(`${k}>${r}`)))
  const heap = { cells: refs.map((r, k) => ({ value: k, refs: r })), roots }
  const result = fns.collect(heap)
  const frames = useMemo(() => {
    const marked = refs.map(() => false), todo = [...roots], f = [{ marked: [...marked], swept: false, say: `Roots: ${roots.join(', ') || 'none'}. Nothing marked yet.` }]
    while (todo.length) {
      const k = todo.pop()
      if (marked[k]) { f.push({ marked: [...marked], now: k, swept: false, say: `Cell ${k} is already marked: skip.` }); continue }
      marked[k] = true; todo.push(...refs[k])
      f.push({ marked: [...marked], now: k, swept: false, say: `Mark cell ${k}${refs[k].length ? `; follow its pointers to ${refs[k].join(', ')}` : ''}.` })
    }
    f.push({ marked, swept: true, say: `Sweep: your collect frees ${result.free.length ? result.free.join(', ') : 'nothing'}.` })
    return f
  }, [roots.join(), cut.join(), result.free.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, roots.join() + cut.join(), 900)
  const fr = steps.frame
  const allEdges = HEAP0.refs.flatMap((rs, k) => rs.map(r => `${k}>${r}`))
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <span className="fcu-input-label">roots</span>{POS.map((_, k) => <label key={k} className="fcu-check"><input type="checkbox" checked={roots.includes(k)} onChange={() => setRoots(r => (r.includes(k) ? r.filter(x => x !== k) : [...r, k]))} />{k}</label>)}
      </div>
      <div className="fcu-toggle-row">
        <span className="fcu-input-label">pointers</span>{allEdges.map(e => <label key={e} className="fcu-check"><input type="checkbox" checked={!cut.includes(e)} onChange={() => setCut(c => (c.includes(e) ? c.filter(x => x !== e) : [...c, e]))} />{e.replace('>', '→')}</label>)}
      </div>
      <svg viewBox="0 0 440 200" className="fcu-schematic" role="img" aria-label={`Heap: freed ${result.free.join(', ') || 'nothing'}`}>
        <defs><marker id="fcu-gc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" className="fcu-gc-head" /></marker></defs>
        {refs.flatMap((rs, k) => rs.map(r => { const [x1, y1] = POS[k], [x2, y2] = POS[r]; const d = Math.hypot(x2 - x1, y2 - y1) || 1; const off = refs[r].includes(k) ? 6 : 0; return <line key={`${k}>${r}`} x1={x1 + (x2 - x1) * 24 / d + off * (y2 - y1) / d} y1={y1 + (y2 - y1) * 24 / d - off * (x2 - x1) / d} x2={x2 - (x2 - x1) * 26 / d + off * (y2 - y1) / d} y2={y2 - (y2 - y1) * 26 / d - off * (x2 - x1) / d} className="fcu-gc-edge" markerEnd="url(#fcu-gc-arrow)" /> }))}
        {POS.map(([x, y], k) => <g key={k} className={`fcu-gc-cell ${fr.marked[k] ? 'fcu-gc-marked' : ''} ${fr.swept && !fr.marked[k] ? 'fcu-gc-free' : ''} ${fr.now === k ? 'fcu-now' : ''}`}>
          <circle cx={x} cy={y} r={22} /><text x={x} y={y + 5} textAnchor="middle">{k}</text>
          {roots.includes(k) && <text x={x} y={y - 28} textAnchor="middle" className="fcu-sym-small">root</text>}
          {fr.swept && !fr.marked[k] && <text x={x} y={y + 38} textAnchor="middle" className="fcu-sym-small">freed</text>}
        </g>)}
      </svg>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const SMALL = [3, 1, 4, 5, 9, 2, 6, 5]

/** 5.6: the slow and fast duplicate checks, counted and stepped. */
export function DupesWidget({ fns }) {
  const [tab, setTab] = useState('fast')
  const frames = useMemo(() => {
    const f = []
    if (tab === 'slow') {
      outer: for (let i = 0; i < SMALL.length; i += 1) for (let j = i + 1; j < SMALL.length; j += 1) { f.push({ hot: [i, j], say: `Compare ${SMALL[i]} (position ${i}) with ${SMALL[j]} (position ${j}): ${SMALL[i] === SMALL[j] ? 'the same — a repeat.' : 'different.'} (${f.length + 1} comparisons)` }); if (SMALL[i] === SMALL[j]) break outer }
    } else {
      const seen = []
      for (let i = 0; i < SMALL.length; i += 1) { const hit = seen.includes(SMALL[i]); f.push({ hot: [i], say: `${SMALL[i]}: ${hit ? 'already in the table — a repeat.' : 'not in the table yet; put it in.'} Seen: ${seen.join(', ') || 'nothing'}.` }); if (hit) break; seen.push(SMALL[i]) }
    }
    f.push({ hot: [], say: `Your ${tab === 'slow' ? 'hasDuplicateSlow' : 'hasDuplicateFast'} says ${String((tab === 'slow' ? fns.hasDuplicateSlow : fns.hasDuplicateFast)(SMALL, { looks: 0 }))}, with ${fns.looksOf(tab === 'slow' ? fns.hasDuplicateSlow : fns.hasDuplicateFast, SMALL)} looks.` })
    return f
  }, [tab, fns])
  const steps = useSteps(frames, tab, 700)
  const sizes = [250, 500, 1000, 1500, 2000]
  const series = useMemo(() => {
    const list = n => Array.from({ length: n }, (_, i) => i)
    return [
      { name: 'slow: every pair', cls: 'fcu-s1', points: sizes.map(n => [n, fns.looksOf(fns.hasDuplicateSlow, list(n))]) },
      { name: 'fast: hash table', cls: 'fcu-s0', points: sizes.map(n => [n, fns.looksOf(fns.hasDuplicateFast, list(n))]) },
    ]
  }, [fns]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="fcu-widget">
    <Tabs tabs={[['slow', 'Slow: every pair'], ['fast', 'Fast: hash table']]} value={tab} onChange={setTab} label="Method" />
    <div className="fcu-panel">
      <div className="fcu-cells">{SMALL.map((v, i) => <span key={i} className={`fcu-cell ${steps.frame.hot.includes(i) ? 'fcu-cell-now' : ''}`}><b>{v}</b><small>{i}</small></span>)}</div>
      <p className="fcu-input-label">looks for lists with no repeats, against length</p>
      <CostPlot series={series} xLabel="list length" yLabel="looks" />
      <p className="fcu-muted">At 2000 items: slow {series[0].points.at(-1)[1].toLocaleString()} looks, fast {series[1].points.at(-1)[1].toLocaleString()}.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}
