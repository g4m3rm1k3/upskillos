// The small pictures inside "Why it works" (lessons/*Whys.js name them in `see`). Each one is for finding
// something out, so it shows the numbers the step asks about.
import { Optimism } from './learning.jsx'
import { useRef, useState } from 'react'
import { DISTRIBUTIONS } from '../bench/distributions.js'
import { signedRankWays } from '../bench/ranks.js'
import { afterFlag, anova, arrangements, atLeast, avg, choose, correlation, diceTotals, distances, everyDraw, everySample, flagged, line, normalBelow, squares, total } from '../whyMaths.js'

const show = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('en-US', { maximumFractionDigits: d }).replace('-', '−')
const Slider = ({ label, value, onChange, ...rest }) => <label className="st-why-slider"><span>{label}</span><input type="range" value={value} onChange={e => onChange(Number(e.target.value))} {...rest} /></label>

function ZeroOne() {
  const [parts, setParts] = useState([1, 0, 1, 1, 0, 1, 0, 1])
  const ones = total(parts)
  return <div><div className="st-why-parts">{parts.map((v, i) => <button key={i} type="button" aria-pressed={!!v} aria-label={`Part ${i + 1}: ${v ? 'pass' : 'fail'}`} onClick={() => setParts(p => p.map((x, j) => (j === i ? 1 - x : x)))}><b>{v}</b><small>{v ? 'pass' : 'fail'}</small></button>)}</div>
    <p className="st-why-read">total {ones} ÷ 8 parts = mean <b>{show(ones / 8, 3)}</b> = <b>{show(ones / 8 * 100, 1)}%</b> passed</p></div>
}

function Guess({ cost }) {
  const data = [2, 3, 10], f = cost === 'squared' ? m => squares(data, m) : m => distances(data, m)
  const [m, setM] = useState(8)
  const [best, setBest] = useState(f(8))
  const top = cost === 'squared' ? 190 : 24
  const x = v => 20 + v * 36, y = v => 118 - Math.min(1, v / top) * 100
  const path = Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${x(i / 10)},${y(f(i / 10))}`).join(' ')
  const move = v => { setM(v); setBest(b => Math.min(b, f(v))) }
  return <div><svg viewBox="0 0 470 210" role="img" aria-label={`Guess ${m}: the ${cost} misses add up to ${show(f(m))}`}>
    <path d={path} fill="none" className="st-why-curve" /><circle cx={x(m)} cy={y(f(m))} r="6" className="st-why-dot-on" />
    <line x1="20" x2="452" y1="180" y2="180" className="st-why-axis" />{[0, 2, 4, 6, 8, 10, 12].map(v => <text key={v} x={x(v)} y="198" textAnchor="middle">{v}</text>)}
    <line x1={x(m)} x2={x(m)} y1="130" y2="180" className="st-why-guess" />
    {data.map((v, i) => <g key={v}><line x1={x(v)} x2={x(m)} y1={140 + i * 13} y2={140 + i * 13} className="st-why-miss" /><circle cx={x(v)} cy={140 + i * 13} r="6" className="st-why-dot" /></g>)}
  </svg><Slider label={`Your guess: ${show(m, 1)}`} value={m} min={0} max={12} step={0.5} onChange={move} />
    <p className="st-why-read">{data.map(v => (cost === 'squared' ? show((v - m) ** 2) : show(Math.abs(v - m)))).join(' + ')} = <b>{show(f(m))}</b> <small>your lowest so far: {show(best)}</small></p></div>
}

function EverySample() {
  const all = everySample([2, 4, 6])
  const [n, setN] = useState(0)
  const seen = all.slice(0, n)
  const foot = key => (n ? show(avg(seen.map(s => s[key]))) : '–')
  return <div><div className="st-why-buttons"><button type="button" disabled={n >= 9} onClick={() => setN(n + 1)}>Deal one sample</button><button type="button" disabled={n >= 9} onClick={() => setN(9)}>Deal all nine</button><button type="button" disabled={!n} onClick={() => setN(0)}>Start again</button></div>
    <div className="st-xr-scroll"><table className="st-why-table"><thead><tr><th>sample</th><th>its mean</th><th>squared distances</th><th>÷ n</th><th>÷ (n − 1)</th></tr></thead>
      <tbody>{seen.map((s, i) => <tr key={i}><td>{s.values.join(', ')}</td><td>{show(s.mean)}</td><td>{show(s.ss)}</td><td>{show(s.overN)}</td><td>{show(s.overN1)}</td></tr>)}</tbody>
      <tfoot><tr><th colSpan="3">average of {n} sample{n === 1 ? '' : 's'} (the truth is 2.67)</th><th>{foot('overN')}</th><th>{foot('overN1')}</th></tr></tfoot></table></div></div>
}

function Fences() {
  const [k, setK] = useState(1)
  const x = z => 235 + z * 48, h = z => 118 - Math.exp(-z * z / 2) * 95, fence = 0.6745 + k * 1.349
  const area = (a, b) => { const p = Array.from({ length: 41 }, (_, i) => a + (b - a) * i / 40); return `M${x(a)},118 ${p.map(z => `L${x(z)},${h(z)}`).join(' ')} L${x(b)},118Z` }
  return <div><svg viewBox="0 0 470 185" role="img" aria-label={`Fences at ${k} box-widths flag ${show(1000 * flagged(k), 1)} in 1,000 ordinary values`}>
    <path d={area(-4.8, 4.8)} className="st-why-bell" /><path d={area(-4.8, -fence)} className="st-why-out" /><path d={area(fence, 4.8)} className="st-why-out" />
    <rect x={x(-0.6745)} y="132" width={x(0.6745) - x(-0.6745)} height="26" className="st-why-box" /><line x1={x(0)} x2={x(0)} y1="132" y2="158" className="st-why-guess" />
    <line x1={x(-fence)} x2={x(-0.6745)} y1="145" y2="145" className="st-why-axis" /><line x1={x(0.6745)} x2={x(fence)} y1="145" y2="145" className="st-why-axis" />
    {[-fence, fence].map(z => <line key={z} x1={x(z)} x2={x(z)} y1="24" y2="165" className="st-why-fence" />)}<text x={x(fence)} y="180" textAnchor="middle">fence</text><text x={x(-fence)} y="180" textAnchor="middle">fence</text>
  </svg><Slider label={`Fence at ${show(k)} box-widths`} value={k} min={0.5} max={2.5} step={0.25} onChange={setK} />
    <p className="st-why-read">flags <b>{show(1000 * flagged(k), 1)}</b> in every 1,000 ordinary values</p></div>
}

function Bins() {
  const [area, setArea] = useState(false)
  const bars = [{ from: 0, to: 10 }, { from: 10, to: 50 }], x = v => 40 + v * 8
  const height = b => (area ? 20 / (b.to - b.from) / 2 : 0.8) * 110
  return <div><div className="st-why-buttons" role="group" aria-label="What the height shows"><button type="button" aria-pressed={!area} onClick={() => setArea(false)}>Height = count</button><button type="button" aria-pressed={area} onClick={() => setArea(true)}>Height = count ÷ width</button></div>
    <svg viewBox="0 0 470 165" role="img" aria-label={area ? 'The 0 to 10 bar is four times as tall as the 10 to 50 bar, and both have the same area' : 'Both bars are equally tall, so the wide one has four times the area'}>
      {bars.map(b => <g key={b.from}><rect x={x(b.from)} width={x(b.to) - x(b.from)} y={135 - height(b)} height={height(b)} className="st-why-bar" /><text x={(x(b.from) + x(b.to)) / 2} y={128 - height(b)} textAnchor="middle">20 trips</text></g>)}
      <line x1="40" x2="440" y1="135" y2="135" className="st-why-axis" />{[0, 10, 20, 30, 40, 50].map(v => <text key={v} x={x(v)} y="153" textAnchor="middle">{v} km</text>)}</svg>
    <p className="st-why-read">{area ? 'Same number of trips, same amount of ink.' : 'Same number of trips, but the long trips get 4 times the ink.'}</p></div>
}

function Powers() {
  const [p, setP] = useState(1), [flip, setFlip] = useState(false)
  const d = [-2, -1, -1, 0, 4].map(v => (flip && v ? -v : v)), out = d.map(v => v ** p)
  return <div><div className="st-why-buttons"><span role="group" aria-label="Power">{[1, 2, 3].map(k => <button key={k} type="button" aria-pressed={p === k} onClick={() => setP(k)}>power {k}</button>)}</span><button type="button" aria-pressed={flip} onClick={() => setFlip(!flip)}>Flip the data</button></div>
    <div className="st-xr-scroll"><table className="st-why-table"><tbody><tr><th>distance</th>{d.map((v, i) => <td key={i}>{show(v)}</td>)}<th>total</th></tr><tr><th>to the power {p}</th>{out.map((v, i) => <td key={i} className={v > 0 ? 'is-plus' : v < 0 ? 'is-minus' : ''}>{show(v)}</td>)}<th>{show(total(out))}</th></tr></tbody></table></div></div>
}

function Products() {
  const [pts, setPts] = useState([[2, 3], [4, 4], [6, 5], [8, 8]])
  const svg = useRef(null), held = useRef(null)
  const mx = avg(pts.map(p => p[0])), my = avg(pts.map(p => p[1])), x = v => 30 + v * 40, y = v => 230 - v * 22
  const set = (i, a, b) => setPts(ps => ps.map((p, j) => (j === i ? [Math.min(10, Math.max(0, a)), Math.min(10, Math.max(0, b))] : p)))
  const drag = e => {
    if (held.current === null) return
    const box = svg.current.getBoundingClientRect(), s = 470 / box.width
    set(held.current, Math.round(((e.clientX - box.left) * s - 30) / 20) / 2, Math.round((230 - (e.clientY - box.top) * s) / 11) / 2)
  }
  const keys = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] }
  const products = pts.map(([a, b]) => (a - mx) * (b - my)), r = correlation(pts)
  return <div><svg ref={svg} viewBox="0 0 470 240" style={{ touchAction: 'none' }} onPointerMove={drag} onPointerUp={() => { held.current = null }} onPointerLeave={() => { held.current = null }} role="group" aria-label="Four points. Drag one, or focus it and use the arrow keys.">
    <line x1={x(mx)} x2={x(mx)} y1="6" y2="234" className="st-why-guess" /><line x1="24" x2="440" y1={y(my)} y2={y(my)} className="st-why-guess" />
    {pts.map(([a, b], i) => <rect key={i} x={Math.min(x(a), x(mx))} y={Math.min(y(b), y(my))} width={Math.abs(x(a) - x(mx))} height={Math.abs(y(b) - y(my))} className={products[i] >= 0 ? 'st-why-plus' : 'st-why-minus'} />)}
    {pts.map(([a, b], i) => <circle key={i} cx={x(a)} cy={y(b)} r="9" className="st-why-dot" style={{ cursor: 'grab' }} tabIndex={0} role="button" aria-label={`Point ${i + 1} at ${a}, ${b}`} onPointerDown={() => { held.current = i }} onKeyDown={e => { const k = keys[e.key]; if (k) { e.preventDefault(); set(i, a + k[0], b + k[1]) } }} />)}
  </svg><p className="st-why-read">{products.map(v => show(v)).join(' + ').replaceAll('+ −', '− ')} = <b>{show(total(products))}</b> &nbsp; r = <b>{Number.isFinite(r) ? show(r) : 'not defined'}</b></p></div>
}

function Cut() {
  const [c, setC] = useState(0)
  const top = 56, w = v => (v - c) / (top - c) * 380
  return <div><svg viewBox="0 0 470 125" role="img" aria-label={`With the axis starting at ${c}, B looks ${show((54 - c) / (50 - c))} times as long as A`}>
    {[['A', 50, 14], ['B', 54, 56]].map(([k, v, at]) => <g key={k}><text x="12" y={at + 20}>{k}</text><rect x="30" y={at} height="30" width={w(v)} className="st-why-bar" /><text x={34 + w(v)} y={at + 20}>{v}</text></g>)}
    <line x1="30" x2="30" y1="8" y2="96" className="st-why-axis" /><text x="30" y="114">{c}</text></svg>
    <Slider label={`The axis starts at ${c}`} value={c} min={0} max={49} step={1} onChange={setC} />
    <p className="st-why-read">B looks <b>{show((54 - c) / (50 - c))}</b> times as long as A. The truth is 1.08.</p></div>
}

function BiasLuck() {
  const [e, setE] = useState(1)
  const n = Math.round(10 ** e), luck = 10 / Math.sqrt(n)
  return <div><Slider label={`Parts weighed: ${n.toLocaleString('en-US')}`} value={e} min={0.5} max={4} step={0.25} onChange={setE} />
    <div className="st-why-errors">{[['luck', luck, 'st-why-bar'], ['the scale', 2, 'st-why-minus']].map(([name, v, c]) => <div key={name}><span>{name}</span><svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><rect width={Math.max(1, v / 6 * 300)} height="20" className={c} /></svg><b>{show(v)} g</b></div>)}</div>
    <p className="st-why-read">typically off by <b>{show(Math.hypot(2, luck))} g</b> in all <small>(the two combine as √(luck² + bias²))</small></p></div>
}

function Dice() {
  const [on, setOn] = useState([false, false])
  const names = ['first die is 6', 'second die is 6'], counts = on.filter(Boolean).length
  return <div><div className="st-why-buttons" role="group" aria-label="Events to colour">{names.map((n, i) => <button key={n} type="button" aria-pressed={on[i]} onClick={() => setOn(o => o.map((v, j) => (j === i ? !v : v)))}>{n}</button>)}</div>
    <div className="st-why-dice" role="img" aria-label="The 36 throws of two dice, one square each">{Array.from({ length: 36 }, (_, i) => {
      const a = Math.floor(i / 6) + 1, b = i % 6 + 1, hits = Number(on[0] && a === 6) + Number(on[1] && b === 6)
      return <span key={i} className={hits === 2 ? 'is-both' : hits ? 'is-one' : ''}>{a},{b}</span>
    })}</div>
    <p className="st-why-read">{counts === 2 ? 'The red square belongs to both events.' : counts ? 'This event has 6 squares.' : 'Turn on an event to colour its squares.'}</p></div>
}

function Flags() {
  const [bad, setBad] = useState(2)
  const piles = [['defective', bad * 9, 'st-why-minus'], ['good', 100 - bad, 'st-why-plus']]
  return <div><Slider label={`${bad}% are defective`} value={bad} min={1} max={50} step={1} onChange={setBad} />
    <div className="st-why-errors">{piles.map(([name, v, c]) => <div key={name}><span>{name}</span><svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><rect width={v / 450 * 300} height="20" className={c} /></svg><b>{show(v)}</b></div>)}</div>
    <p className="st-why-read">of the {show(piles[0][1] + piles[1][1])} flagged parts, <b>{show(100 * afterFlag(bad / 100, 0.9, 0.1), 1)}%</b> are defective <small>(1,000 parts, camera unchanged)</small></p></div>
}

function Teams() {
  const [sorted, setSorted] = useState(false)
  const all = arrangements(['A', 'B', 'C', 'D'], 3).map(o => o.join(''))
  const teams = ['ABC', 'ABD', 'ACD', 'BCD'].map(k => [k, all.filter(o => [...o].sort().join('') === k)])
  return <div><div className="st-why-buttons"><button type="button" aria-pressed={sorted} onClick={() => setSorted(!sorted)}>Sort into teams</button></div>
    {sorted ? <div className="st-xr-scroll"><table className="st-why-table"><tbody>{teams.map(([k, orders]) => <tr key={k}><th>team {k}</th>{orders.map(o => <td key={o}>{o}</td>)}</tr>)}</tbody></table></div>
      : <div className="st-why-chips">{all.map(o => <span key={o}>{o}</span>)}</div>}</div>
}

function Sequences() {
  const [k, setK] = useState(null)
  const all = Array.from({ length: 8 }, (_, i) => [4, 2, 1].map(b => Number((i & b) > 0)))
  const seen = all.filter(s => k === null || total(s) === k)
  return <div><div className="st-why-buttons" role="group" aria-label="Which sequences to show"><button type="button" aria-pressed={k === null} onClick={() => setK(null)}>all eight</button>{[0, 1, 2, 3].map(n => <button key={n} type="button" aria-pressed={k === n} onClick={() => setK(n)}>{n} bad</button>)}</div>
    <div className="st-xr-scroll"><table className="st-why-table"><thead><tr><th>sequence</th><th>multiply</th><th>chance</th></tr></thead><tbody>{seen.map(s => <tr key={s.join('')}><td>{s.map(v => (v ? 'bad' : 'good')).join(', ')}</td><td>{s.map(v => (v ? '0.1' : '0.9')).join(' × ')}</td><td>{show(s.reduce((a, v) => a * (v ? 0.1 : 0.9), 1), 3)}</td></tr>)}</tbody></table></div></div>
}

function Slices() {
  const [i, setI] = useState(0)
  const sides = [2, 3, 4, 6, 10, 20, 50, 100, 300], n = sides[i] ** 2, side = Math.min(50, sides[i])
  return <div><Slider label={`Squares: ${n.toLocaleString('en-US')}`} value={i} min={0} max={sides.length - 1} step={1} onChange={setI} />
    <svg viewBox="0 0 470 130" role="img" aria-label={`A panel cut into ${n} squares`}><rect x="175" y="5" width="120" height="120" className="st-why-box" />
      {Array.from({ length: side - 1 }, (_, i) => (i + 1) * 120 / side).map(d => <g key={d}><line x1={175 + d} x2={175 + d} y1="5" y2="125" className="st-why-grid" /><line x1="175" x2="295" y1={5 + d} y2={5 + d} className="st-why-grid" /></g>)}</svg>
    <p className="st-why-read">each square is clean with chance 1 − 2/{n.toLocaleString('en-US')}, so all of them are clean with chance <b>{show((1 - 2 / n) ** n, 4)}</b></p></div>
}

function Stretch() {
  const [mu, setMu] = useState(500), [sd, setSd] = useState(4), [z, setZ] = useState(1.5)
  const x = v => 20 + (v - 460) * 5.375, h = v => 140 - Math.exp(-(((v - mu) / sd) ** 2) / 2) * 230 / sd
  const cut = mu + z * sd
  const area = (a, b) => `M${x(a)},140 ${Array.from({ length: 81 }, (_, i) => a + (b - a) * i / 80).map(v => `L${x(v)},${h(v)}`).join(' ')} L${x(b)},140Z`
  const lo = Math.max(460, mu - 4.2 * sd), hi = Math.min(540, mu + 4.2 * sd)
  return <div><svg viewBox="0 0 470 165" role="img" aria-label={`Mean ${mu}, standard deviation ${sd}: the line is at ${show(cut)} ml`}>
    <path d={area(lo, hi)} className="st-why-bell" /><path d={area(cut, Math.max(cut, hi))} className="st-why-out" /><line x1={x(cut)} x2={x(cut)} y1="14" y2="140" className="st-why-fence" />
    <line x1="20" x2="450" y1="140" y2="140" className="st-why-axis" />{[460, 480, 500, 520, 540].map(v => <text key={v} x={x(v)} y="158" textAnchor="middle">{v}</text>)}</svg>
    <Slider label={`Mean: ${mu} ml`} value={mu} min={490} max={510} step={1} onChange={setMu} /><Slider label={`Std deviation: ${sd} ml`} value={sd} min={2} max={8} step={0.5} onChange={setSd} /><Slider label={`z: ${show(z)}`} value={z} min={0} max={3} step={0.25} onChange={setZ} />
    <p className="st-why-read">the line is at {show(cut)} ml, with <b>{show(100 * (1 - normalBelow(z)), 1)}%</b> above it</p></div>
}

function Tails() {
  const [df, setDf] = useState(2)
  const t = DISTRIBUTIONS.t.make({ df }), z = DISTRIBUTIONS.normal.make({ mu: 0, sigma: 1 })
  const x = v => 235 + v * 42, y = p => 140 - p * 300
  const curve = (d, a = -5.2, b = 5.2) => Array.from({ length: 101 }, (_, i) => a + (b - a) * i / 100).map(v => `L${x(v)},${y(d.pdf(v))}`).join(' ')
  return <div><svg viewBox="0 0 470 165" role="img" aria-label={`The t curve with ${df} degrees of freedom, against the normal curve`}>
    <path d={`M${x(-5.2)},140 ${curve(t, -5.2, -1.96)} L${x(-1.96)},140Z M${x(1.96)},140 ${curve(t, 1.96, 5.2)} L${x(5.2)},140Z`} className="st-why-out" />
    <path d={curve(z).replace('L', 'M')} fill="none" className="st-why-guess" /><path d={curve(t).replace('L', 'M')} fill="none" className="st-why-curve" />
    <line x1="16" x2="454" y1="140" y2="140" className="st-why-axis" />{[-1.96, 0, 1.96].map(v => <text key={v} x={x(v)} y="158" textAnchor="middle">{show(v)}</text>)}</svg>
    <Slider label={`Degrees of freedom: ${df}`} value={df} min={1} max={100} step={1} onChange={setDf} />
    <p className="st-why-read">t lands beyond ±1.96 <b>{show(200 * t.cdf(-1.96), 1)}%</b> of the time <small>(z, the dashed curve: 5%)</small></p></div>
}

function DiceMean() {
  const [n, setN] = useState(1)
  const chances = diceTotals(n), top = Math.max(...chances), step = 380 / (5 * n), x = i => 45 + i * step
  return <div><svg viewBox="0 0 470 165" role="img" aria-label={`The average of ${n} dice: its spread is ${show(1.7078 / Math.sqrt(n))}`}>
    {chances.map((c, i) => <rect key={i} x={x(i) - step * 0.42} width={step * 0.84} y={140 - c / top * 115} height={c / top * 115} className="st-why-bar" />)}
    <line x1="14" x2="456" y1="140" y2="140" className="st-why-axis" />{[1, 2, 3, 4, 5, 6].map(v => <text key={v} x={45 + (v - 1) * 76} y="158" textAnchor="middle">{v}</text>)}</svg>
    <Slider label={`Dice averaged: ${n}`} value={n} min={1} max={16} step={1} onChange={setN} />
    <p className="st-why-read">spread (standard deviation) of the average: <b>{show(1.7078 / Math.sqrt(n))}</b></p></div>
}

function Reach() {
  const [m, setM] = useState(503)
  const x = v => 235 + (v - 500) * 32, hit = Math.abs(m - 500) <= 2
  return <div><svg viewBox="0 0 470 120" role="img" aria-label={`A sample mean of ${m}, with a bar from ${m - 2} to ${m + 2}`}>
    <line x1={x(500)} x2={x(500)} y1="10" y2="88" className="st-why-guess" /><rect x={x(m - 2)} y="40" width="128" height="16" rx="4" className={hit ? 'st-why-plus' : 'st-why-minus'} /><circle cx={x(m)} cy="48" r="7" className="st-why-dot" />
    <line x1="16" x2="454" y1="88" y2="88" className="st-why-axis" />{[494, 496, 498, 500, 502, 504, 506].map(v => <text key={v} x={x(v)} y="107" textAnchor="middle">{v}</text>)}</svg>
    <Slider label={`Sample mean: ${show(m, 1)}`} value={m} min={496} max={504} step={0.5} onChange={setM} />
    <p className="st-why-read">{show(Math.abs(m - 500), 1)} g from the truth: the bar {hit ? <b>covers it</b> : <b>misses it</b>}</p></div>
}

function CoinRule({ fair = false }) {
  const [cut, setCut] = useState(6), [heads, setHeads] = useState(50)
  const p = heads / 100, chances = Array.from({ length: 11 }, (_, k) => choose(10, k) * p ** k * (1 - p) ** (10 - k)), x = k => 35 + k * 40
  return <div><svg viewBox="0 0 470 165" role="img" aria-label={`${cut} or more heads in 10 has chance ${show(atLeast(cut, 10, p), 3)}`}>
    {chances.map((c, k) => <rect key={k} x={x(k) - 16} width="32" y={140 - c * 290} height={c * 290} className={k >= cut ? 'st-why-out' : 'st-why-bar'} />)}
    <line x1="14" x2="456" y1="140" y2="140" className="st-why-axis" />{chances.map((_, k) => <text key={k} x={x(k)} y="158" textAnchor="middle">{k}</text>)}</svg>
    <Slider label={`Cutoff: ${cut} heads`} value={cut} min={1} max={10} step={1} onChange={setCut} />
    {!fair && <Slider label={`Coin lands heads ${heads}%`} value={heads} min={50} max={90} step={5} onChange={setHeads} />}
    <p className="st-why-read">{cut} or more heads: chance <b>{show(atLeast(cut, 10, p), 3)}</b></p></div>
}

function Pairs() {
  const [joined, setJoined] = useState(false)
  const y = v => 160 - v * 4.4
  return <div><div className="st-why-buttons"><button type="button" aria-pressed={joined} onClick={() => setJoined(!joined)}>Join each part to itself</button></div>
    <svg viewBox="0 0 470 185" role="img" aria-label="Three parts before (10, 20, 30) and after (12, 23, 31)">
      {[[10, 12], [20, 23], [30, 31]].map(([a, b]) => <g key={a}>{joined && <><line x1="130" x2="340" y1={y(a)} y2={y(b)} className="st-why-miss" /><text x="235" y={y((a + b) / 2) - 7} textAnchor="middle">+{b - a}</text></>}
        <circle cx="130" cy={y(a)} r="7" className="st-why-dot" /><circle cx="340" cy={y(b)} r="7" className="st-why-dot-on" /><text x="112" y={y(a) + 4} textAnchor="end">{a}</text><text x="358" y={y(b) + 4}>{b}</text></g>)}
      <text x="130" y="178" textAnchor="middle">before</text><text x="340" y="178" textAnchor="middle">after</text></svg></div>
}

function Fit() {
  const pts = [[1, 2], [2, 3], [3, 7]]
  const [slope, setSlope] = useState(0)
  const x = v => 60 + v * 90, y = v => 190 - v * 21, at = v => 4 + slope * (v - 2), sse = total(pts.map(([a, b]) => (b - at(a)) ** 2))
  return <div><svg viewBox="0 0 470 205" role="img" aria-label={`A line with slope ${slope}: the squared misses add up to ${show(sse, 3)}`}>
    <line x1={x(0.6)} x2={x(3.4)} y1={y(at(0.6))} y2={y(at(3.4))} className="st-why-curve" />
    {pts.map(([a, b]) => <g key={a}><line x1={x(a)} x2={x(a)} y1={y(b)} y2={y(at(a))} className="st-why-miss" /><circle cx={x(a)} cy={y(b)} r="7" className="st-why-dot" /></g>)}
    <circle cx={x(2)} cy={y(4)} r="5" className="st-why-dot-on" /><text x={x(2) + 12} y={y(4) + 14}>middle (2, 4)</text></svg>
    <Slider label={`Slope: ${show(slope)}`} value={slope} min={0} max={4} step={0.25} onChange={setSlope} />
    <p className="st-why-read">{pts.map(([a, b]) => show((b - at(a)) ** 2, 3)).join(' + ')} = <b>{show(sse, 3)}</b> squared misses</p></div>
}

function Lever() {
  const start = [[1, 6], [2, 5], [3, 7], [4, 6], [10, 8]]
  const [who, setWho] = useState(4), [lift, setLift] = useState(0)
  const pts = start.map(([a, b], i) => [a, i === who ? b + lift : b]), before = line(start), now = line(pts), at = start[who][0]
  const x = v => 25 + v * 39, y = v => 185 - v * 9
  return <div><div className="st-why-buttons" role="group" aria-label="Which point to lift">{[[4, 'the far point (x = 10)'], [3, 'a middle point (x = 4)']].map(([i, name]) => <button key={i} type="button" aria-pressed={who === i} onClick={() => { setWho(i); setLift(0) }}>{name}</button>)}</div>
    <svg viewBox="0 0 470 195" role="img" aria-label={`Lifting the point at x = ${at} by ${lift} raises the line there by ${show(now.at(at) - before.at(at))}`}>
      <line x1={x(0)} x2={x(11)} y1={y(before.at(0))} y2={y(before.at(11))} className="st-why-guess" /><line x1={x(0)} x2={x(11)} y1={y(now.at(0))} y2={y(now.at(11))} className="st-why-curve" />
      {pts.map(([a, b], i) => <circle key={a} cx={x(a)} cy={y(b)} r="7" className={i === who ? 'st-why-dot-on' : 'st-why-dot'} />)}</svg>
    <Slider label={`Lift: ${lift}`} value={lift} min={0} max={10} step={1} onChange={setLift} />
    <p className="st-why-read">the line at x = {at} rises by <b>{show(now.at(at) - before.at(at))}</b></p></div>
}

function Groups() {
  const [apart, setApart] = useState(1), [noise, setNoise] = useState(1)
  const groups = [-2, -1, 3].map(d => [-1, 0, 1].map(e => 5 + d * apart + e * noise)), { F } = anova(groups)
  const x = v => 40 + v * 34
  return <div><svg viewBox="0 0 470 130" role="img" aria-label={`Three machines, F is ${show(F)}`}>
    {groups.map((g, i) => <g key={i}><text x="8" y={29 + i * 36}>{'ABC'[i]}</text><line x1={x(avg(g))} x2={x(avg(g))} y1={12 + i * 36} y2={38 + i * 36} className="st-why-guess" />{g.map((v, j) => <circle key={j} cx={x(v)} cy={25 + i * 36} r="6" className="st-why-dot" />)}</g>)}
    <line x1="24" x2="456" y1="120" y2="120" className="st-why-axis" /></svg>
    <Slider label={`Means apart: × ${show(apart)}`} value={apart} min={0} max={1.5} step={0.25} onChange={setApart} /><Slider label={`Scatter: × ${show(noise)}`} value={noise} min={0.5} max={2} step={0.5} onChange={setNoise} />
    <p className="st-why-read">MSB {show(21 * apart ** 2)} ÷ MSW {show(noise ** 2)} = F <b>{show(F)}</b></p></div>
}

function Alarms() {
  const [k, setK] = useState(2)
  const pairs = choose(k, 2), risk = 1 - 0.95 ** pairs
  const dots = Array.from({ length: k }, (_, i) => { const a = 2 * Math.PI * i / k - Math.PI / 2; return [235 + 70 * Math.cos(a), 85 + 70 * Math.sin(a)] })
  return <div><svg viewBox="0 0 470 170" role="img" aria-label={`${k} groups make ${pairs} pairs`}>
    {dots.flatMap(([a, b], i) => dots.slice(i + 1).map(([c, d], j) => <line key={`${i}-${j}`} x1={a} y1={b} x2={c} y2={d} className="st-why-axis" />))}{dots.map(([a, b], i) => <circle key={i} cx={a} cy={b} r="8" className="st-why-dot" />)}</svg>
    <Slider label={`Groups: ${k}`} value={k} min={2} max={10} step={1} onChange={setK} />
    <p className="st-why-read">{pairs} pair{pairs === 1 ? '' : 's'}: at least one false alarm <b>{show(100 * risk, 1)}%</b> of the time</p></div>
}

function FillTable() {
  const [ok, setOk] = useState(60), [rework, setRework] = useState(20)
  const day = [ok, rework, 100 - ok - rework], columns = [120, 50, 30], night = columns.map((c, i) => c - day[i])
  const possible = [...day, ...night].every(v => v >= 0)
  const row = (name, cells, sum, free) => <tr><th>{name}</th>{cells.map((v, i) => <td key={i} className={i < free ? 'is-plus' : v < 0 ? 'is-minus' : ''}>{show(v)}</td>)}<th>{sum}</th></tr>
  return <div><div className="st-xr-scroll"><table className="st-why-table"><thead><tr><th></th><th>pass</th><th>rework</th><th>scrap</th><th>total</th></tr></thead><tbody>{row('day', day, 100, 2)}{row('night', night, 100, 0)}</tbody><tfoot>{row('total', columns, 200, 0)}</tfoot></table></div>
    <Slider label={`Day, pass: ${ok}`} value={ok} min={40} max={80} step={1} onChange={setOk} /><Slider label={`Day, rework: ${rework}`} value={rework} min={0} max={50} step={1} onChange={setRework} />
    <p className="st-why-read">{possible ? 'You chose the two coloured counts. Everything else had to follow.' : 'A count went below zero, so these two choices do not fit the totals.'}</p></div>
}

/** The bell curve cut into n slices of equal area, with a dot at the middle of each. */
function Slices5() {
  const [n, setN] = useState(5)
  const x = z => 235 + z * 70, y = z => 118 - 95 * Math.exp(-z * z / 2), inv = DISTRIBUTIONS.normal.make({ mu: 0, sigma: 1 }).inv
  const path = Array.from({ length: 81 }, (_, i) => { const z = -3.2 + i * 0.08; return `${i ? 'L' : 'M'}${x(z)},${y(z)}` }).join('')
  const dots = Array.from({ length: n }, (_, i) => inv((i + 0.5) / n)), cuts = Array.from({ length: n - 1 }, (_, i) => inv((i + 1) / n))
  return <div><svg viewBox="0 0 470 150" role="img" aria-label={`${n} slices with middles at ${dots.map(z => show(z)).join(', ')}`}>
    <path d={`${path}L${x(3.2)},118L${x(-3.2)},118Z`} className="st-why-bell" />{cuts.map((z, i) => <line key={i} x1={x(z)} x2={x(z)} y1={y(z)} y2="118" className="st-why-guess" />)}
    <line x1="10" x2="460" y1="118" y2="118" className="st-why-axis" />{dots.map((z, i) => <circle key={i} cx={x(z)} cy="118" r={n > 12 ? 4 : 6} className="st-why-dot" />)}{[-3, -2, -1, 0, 1, 2, 3].map(z => <text key={z} x={x(z)} y="143" textAnchor="middle">{show(z)}</text>)}</svg>
    <Slider label={`Slices: ${n}`} value={n} min={3} max={20} step={1} onChange={setN} />
    <p className="st-why-read">each slice holds <b>{show(100 / n, 1)}%</b>; the last two dots are <b>{show(dots[n - 1] - dots[n - 2])}</b> apart, the middle ones <b>{show(dots[Math.floor(n / 2)] - dots[Math.floor(n / 2) - 1])}</b></p></div>
}

/** Every pattern of signs, by the sum of the ranks that got a minus. */
function SignSums() {
  const [n, setN] = useState(5), [cut, setCut] = useState(2)
  const ways = signedRankWays(n), all = 2 ** n, top = Math.max(...ways), w = 440 / ways.length, hit = total(ways.slice(0, cut + 1)), step = Math.ceil(ways.length / 12)
  return <div><svg viewBox="0 0 470 165" role="img" aria-label={`${all} patterns; ${hit} of them have a sum of ${cut} or less`}>
    {ways.map((c, i) => <rect key={i} x={15 + i * w + 0.5} width={Math.max(1, w - 1.5)} y={138 - c / top * 125} height={c / top * 125} className={i <= cut ? 'st-why-out' : 'st-why-bar'} />)}
    <line x1="10" x2="460" y1="138" y2="138" className="st-why-axis" />{ways.map((_, i) => i % step === 0 && <text key={i} x={15 + (i + 0.5) * w} y="157" textAnchor="middle">{i}</text>)}</svg>
    <Slider label={`Pairs: ${n}`} value={n} min={3} max={12} step={1} onChange={setN} /><Slider label={`Sum of ${cut} or less`} value={cut} min={0} max={10} step={1} onChange={setCut} />
    <p className="st-why-read"><b>{hit}</b> of {all.toLocaleString('en-US')} patterns: a one-sided chance of <b>{show(hit / all, 3)}</b></p></div>
}

/** Every A against every B: a filled square is a win for A. */
function Wins() {
  const [a, setA] = useState([3, 8]), b = [5, 6, 9], wins = a.flatMap(x => b.filter(y => x > y)).length
  return <div><table className="st-why-table st-why-wins"><thead><tr><th>A wins?</th>{b.map(y => <th key={y}>B = {y}</th>)}</tr></thead>
    <tbody>{a.map((x, i) => <tr key={i}><th>A = {show(x)}</th>{b.map(y => <td key={y} className={x > y ? 'is-win' : ''}>{x > y ? 'win' : 'no'}</td>)}</tr>)}</tbody></table>
    {a.map((x, i) => <Slider key={i} label={`A’s ${i ? 'larger' : 'smaller'} value: ${show(x)}`} value={x} min={i ? 5.5 : 0.5} max={i ? 11.5 : 4.5} step={1} onChange={v => setA(l => l.map((w, j) => (j === i ? v : w)))} />)}
    <p className="st-why-read">A wins <b>{wins}</b> of 6 pairs, so U = <b>{wins}</b></p></div>
}

/** All 27 resamples of three values, counted by their mean or median. */
function Resamples() {
  const [third, setThird] = useState(9), [stat, setStat] = useState('median')
  const all = everyDraw([2, 4, third], 3), f = stat === 'mean' ? avg : r => [...r].sort((p, q) => p - q)[1], counts = new Map()
  for (const v of all.map(f)) { const k = show(v, 1); counts.set(k, [(counts.get(k)?.[0] ?? 0) + 1, v]) }
  const x = v => 30 + v * 20, middle = avg(all.map(f))
  return <div><div className="st-why-buttons">{['median', 'mean'].map(s => <button key={s} type="button" aria-pressed={stat === s} onClick={() => setStat(s)}>{s}</button>)}</div>
    <svg viewBox="0 0 470 160" role="img" aria-label={`The ${stat} of all 27 resamples: ${[...counts].sort((p, q) => p[1][1] - q[1][1]).map(([k, [c]]) => `${k} comes up ${c} times`).join(', ')}`}>
      {[...counts].map(([k, [c, v]]) => <g key={k}><rect x={x(v) - 6} width="12" y={132 - c * 8.5} height={c * 8.5} className="st-why-bar" />{stat === 'median' && <text x={x(v)} y={126 - c * 8.5} textAnchor="middle">{c}</text>}</g>)}
      <line x1="20" x2="460" y1="132" y2="132" className="st-why-axis" />{[0, 5, 10, 15, 20].map(v => <text key={v} x={x(v)} y="152" textAnchor="middle">{v}</text>)}</svg>
    <Slider label={`The values: 2, 4 and ${third}`} value={third} min={5} max={20} step={1} onChange={setThird} />
    <p className="st-why-read">27 resamples; their {stat}s run from <b>{show(Math.min(...all.map(f)), 1)}</b> to <b>{show(Math.max(...all.map(f)), 1)}</b>, and average {show(middle)}</p></div>
}

/** Two lines of cell means: the twist tilts them against each other and leaves every average alone. */
function Crossing() {
  const [twist, setTwist] = useState(-2)
  const m = [[13 + twist, 13 - twist], [17 - twist, 17 + twist]], names = ['low speed', 'high speed'], x = j => 150 + j * 170, y = v => 150 - (v - 8) * 9.5
  return <div><svg viewBox="0 0 470 185" role="img" aria-label={`Low speed: steel ${show(m[0][0])}, brass ${show(m[0][1])}. High speed: steel ${show(m[1][0])}, brass ${show(m[1][1])}.`}>
    {m.map((r, i) => <g key={i}><line x1={x(0)} x2={x(1)} y1={y(r[0])} y2={y(r[1])} className="st-why-lines" style={{ stroke: i ? 'var(--c-data)' : 'var(--c-mean)' }} />{r.map((v, j) => <g key={j}><circle cx={x(j)} cy={y(v)} r="6" className={i ? 'st-why-dot' : 'st-why-dot-on'} /><text x={x(j) + (j ? 12 : -12)} y={y(v) + 4} textAnchor={j ? 'start' : 'end'}>{show(v)}</text></g>)}<text x="8" y={24 + (1 - i) * 22} className={`st-why-key ${i ? 'st-why-key-high' : 'st-why-key-low'}`}>● {names[i]}</text></g>)}
    <text x={x(0)} y="178" textAnchor="middle">steel</text><text x={x(1)} y="178" textAnchor="middle">brass</text></svg>
    <Slider label={`Twist: ${show(twist)}`} value={twist} min={-4} max={4} step={0.5} onChange={setTwist} />
    <p className="st-why-read">row averages <b>{show(avg(m[0]))}</b> and <b>{show(avg(m[1]))}</b>; column averages <b>{show((m[0][0] + m[1][0]) / 2)}</b> and <b>{show((m[0][1] + m[1][1]) / 2)}</b></p></div>
}

/** One chance on three scales: 0 to 1, 0 upwards, and both ways from 0. */
function Odds() {
  const [p, setP] = useState(80)
  const q = p / 100, odds = q / (1 - q), log = Math.log(odds), at = (v, lo, hi) => 120 + 320 * (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)
  const rows = [['chance', q, 0, 1, [0, 0.5, 1]], ['odds', odds, 0, 20, [0, 1, 5, 10, 20]], ['log-odds', log, -5, 5, [-4, -2, 0, 2, 4]]]
  return <div><svg viewBox="0 0 470 185" role="img" aria-label={`Chance ${show(q)}, odds ${show(odds)}, log-odds ${show(log)}`}>
    {rows.map(([name, v, lo, hi, marks], i) => <g key={name}><text x="8" y={34 + i * 58}>{name}</text><line x1="120" x2="440" y1={30 + i * 58} y2={30 + i * 58} className="st-why-axis" />
      {marks.map(t => <text key={t} x={at(t, lo, hi)} y={52 + i * 58} textAnchor="middle">{show(t)}</text>)}<circle cx={at(v, lo, hi)} cy={30 + i * 58} r="8" className="st-why-dot-on st-why-dot" /></g>)}</svg>
    <Slider label={`Chance: ${p}%`} value={p} min={1} max={99} step={1} onChange={setP} />
    <p className="st-why-read">odds <b>{show(odds)}</b>, log-odds <b>{show(log)}</b>{odds > 20 && <small>(off the end of the odds scale)</small>}</p></div>
}

export const PICTURES = { zeroOne: ZeroOne, guess: Guess, everySample: EverySample, fences: Fences, bins: Bins, powers: Powers, products: Products, cut: Cut, biasLuck: BiasLuck, dice: Dice, flags: Flags, teams: Teams, sequences: Sequences, slices: Slices, stretch: Stretch, tails: Tails, diceMean: DiceMean, reach: Reach, coinRule: CoinRule, pairs: Pairs, fit: Fit, lever: Lever, groups: Groups, alarms: Alarms, fillTable: FillTable, slices5: Slices5, signSums: SignSums, wins: Wins, resamples: Resamples, crossing: Crossing, odds: Odds, optimism: Optimism }
