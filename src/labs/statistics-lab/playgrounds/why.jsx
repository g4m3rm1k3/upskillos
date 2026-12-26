// The small pictures inside "Why it works" (lessons/*Whys.js name them in `see`). Each one is for finding
// something out, so it shows the numbers the step asks about.
import { useRef, useState } from 'react'
import { avg, correlation, distances, everySample, flagged, squares, total } from '../whyMaths.js'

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

export const PICTURES = { zeroOne: ZeroOne, guess: Guess, everySample: EverySample, fences: Fences, bins: Bins, powers: Powers, products: Products, cut: Cut, biasLuck: BiasLuck }
