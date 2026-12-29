// The figures of the part on leaving things out: a grid as a machine, a picture from layers, the strongest
// layers of a photo, a row as a mix of waves, a small JPEG, and tones that hide other tones.
import { useMemo, useState } from 'react'
import { addUp, amountsOf, asDots, audible, fromAmounts, fromLayers, hides, layerOf, layersOf, meanError, SCENE, squash, stepFor, times, waveOf } from '../lossy.js'
import { Chips, NumberBox } from './bitFigures.jsx'
import Pixels from './Pixels.jsx'
import { useSound } from './soundFigures.jsx'

const nice = (n, digits = 1) => (Math.abs(n) < 0.5 / 10 ** digits ? 0 : n).toLocaleString('en', { maximumFractionDigits: digits }).replace('-', '−')
const grid = (g, cls = '') => <div className={`bb-grid ${cls}`} style={{ gridTemplateColumns: `repeat(${g[0].length}, max-content)` }}>{g.flatMap((row, y) => row.map((v, x) => <span key={`${y} ${x}`}>{nice(v, 2)}</span>))}</div>

const MACHINES = { 'leave it': [[1, 0], [0, 1]], 'twice as wide': [[2, 0], [0, 1]], mirror: [[-1, 0], [0, 1]], 'quarter turn': [[0, -1], [1, 0]], lean: [[1, 0.5], [0, 1]], flatten: [[1, 0], [0, 0]] }
const F = [[0, 0], [0, 2], [1.2, 2], [1.2, 1.6], [0.4, 1.6], [0.4, 1.2], [0.9, 1.2], [0.9, 0.8], [0.4, 0.8], [0.4, 0]]
export function Machine() {
  const [name, setName] = useState('twice as wide')
  const [point, setPoint] = useState([1.2, 2])
  const m = MACHINES[name], to = times(m, point)
  const path = points => `${points.map(([x, y], i) => `${i ? 'L' : 'M'}${x * 34} ${-y * 34}`).join('')}Z`
  return <>
    <Chips label="Machine" options={Object.keys(MACHINES)} value={name} onChange={setName} />
    <div className="bb-side bb-machine">
      <svg viewBox="-105 -88 210 176" role="img" aria-label={`The letter F before and after the machine: ${name}`}><line className="axis" x1="-105" x2="105" y1="0" y2="0" /><line className="axis" x1="0" x2="0" y1="-88" y2="88" /><path className="before" d={path(F)} /><path className="after" d={path(F.map(p => times(m, p)))} /><circle className="p1" r="4" cx={point[0] * 34} cy={-point[1] * 34} /><circle className="p2" r="4" cx={to[0] * 34} cy={-to[1] * 34} /></svg>
      <div><Chips label="Corner" options={[{ value: '1.2,2', text: 'top right' }, { value: '0,2', text: 'top left' }, { value: '0.4,0', text: 'foot' }]} value={point.join()} onChange={v => setPoint(v.split(',').map(Number))} />
        <div className="bb-times">{grid(m)}<b>@</b>{grid(point.map(v => [v]), 'one')}<b>=</b>{grid(to.map(v => [v]), 'two')}</div>
        <p className="bb-say" role="status">{m.map((row, i) => <span key={i} className="bb-block">{i ? 'New height' : 'New place across'}: {nice(row[0], 2)} × {nice(point[0], 2)} + {nice(row[1], 2)} × {nice(point[1], 2)} = <strong>{nice(to[i], 2)}</strong></span>)}</p></div>
    </div>
  </>
}

const COLUMNS = { 'left to right': [Array(8).fill(1), [0, 1, 2, 3, 4, 5, 6, 7]], 'top to bottom': [[0, 1, 2, 3, 4, 5, 6, 7], Array(8).fill(1)], 'a cross fading': [[0, 1, 2, 3, 3, 2, 1, 0], [0, 1, 2, 3, 3, 2, 1, 0]], stripes: [Array(8).fill(1), [3, 0, 3, 0, 3, 0, 3, 0]] }
export function LayerPlay() {
  const [column, setColumn] = useState([1, 2, 3, 4, 4, 3, 2, 1])
  const [row, setRow] = useState([0, 1, 2, 3, 4, 5, 6, 7])
  const [second, setSecond] = useState(false)
  const one = layerOf(column, row), extra = layerOf([0, 0, 1, 1, 1, 1, 0, 0], [0, 0, 5, 5, 5, 5, 0, 0]), table = second ? addUp([one, extra]) : one
  const top = Math.max(1, ...table.flat()), bump = (list, set, i) => set(list.map((v, k) => k === i ? (v + 1) % 8 : v))
  return <>
    <Chips label="Start from" options={Object.keys(COLUMNS)} value={Object.keys(COLUMNS).find(k => COLUMNS[k][0].join() === column.join() && COLUMNS[k][1].join() === row.join())} onChange={k => { setColumn(COLUMNS[k][0]); setRow(COLUMNS[k][1]) }} />
    <div className="bb-layer"><span />{row.map((v, i) => <button key={i} type="button" aria-label={`Row number ${i + 1}: ${v}`} onClick={() => bump(row, setRow, i)}>{v}</button>)}
      {table.flatMap((cells, y) => [<button key={`b${y}`} type="button" aria-label={`Column number ${y + 1}: ${column[y]}`} onClick={() => bump(column, setColumn, y)}>{column[y]}</button>, ...cells.map((v, x) => { const l = Math.round(v / top * 255); return <i key={`${y} ${x}`} style={{ background: `rgb(${l},${l},${l})`, color: l > 130 ? '#111' : '#eee' }}>{v}</i> })])}</div>
    <label className="bb-field"><input type="checkbox" checked={second} onChange={e => setSecond(e.target.checked)} /><span>Add a second layer: a bright square in the middle</span></label>
    <p className="bb-say" role="status">64 numbers in the table, made from {second ? '2 × 16 = 32' : '8 + 8 = 16'}. {second ? 'No single column and row can make this table any more.' : 'Every row is the same row, only stronger or weaker.'}</p>
  </>
}

export function Strongest() {
  const layers = useMemo(() => layersOf(SCENE), []), [count, setCount] = useState(5)
  const seen = useMemo(() => fromLayers(layers, count), [layers, count]), numbers = count * 129
  return <>
    <div className="bb-row"><label className="bb-field"><span>Layers kept</span><input type="range" min="1" max="64" value={count} onChange={e => setCount(Number(e.target.value))} /></label><strong>{count}</strong><Chips label="Try" options={[1, 2, 5, 10, 20, 64]} value={count} onChange={setCount} /></div>
    <div className="bb-pair"><figure><Pixels rows={SCENE} size={228} label="The picture" /><figcaption>all 4,096 dots</figcaption></figure><figure><Pixels rows={asDots(seen)} size={228} label={`The picture from ${count} layers`} /><figcaption>{count} {count === 1 ? 'layer' : 'layers'}</figcaption></figure></div>
    <div className="bb-bars bb-strength" role="img" aria-label="The strengths of the first 24 layers, from strong to weak">{layers.slice(0, 24).map((l, i) => <i key={i} className={i < count ? 'done' : ''} style={{ height: `${Math.max(1, Math.sqrt(l.strength / layers[0].strength) * 100)}%` }} />)}</div>
    <p className="bb-say" role="status">{count} × (64 + 64 + 1) = <strong>{numbers.toLocaleString('en')}</strong> numbers for {(4096).toLocaleString('en')} dots. A dot is off by {nice(meanError(SCENE, seen), 2)} on average.{numbers > 4096 ? ' That is more numbers than dots, so nothing is gained any more.' : ''}</p>
    <p className="bb-quiet">The bars are the strengths of the first 24 layers. A bar half as high means a quarter of the strength; otherwise the weak ones would be too small to see.</p>
  </>
}

const ROWS = { 'a soft slope': [80, 90, 104, 118, 134, 148, 162, 172], 'an edge': [60, 60, 60, 60, 200, 200, 200, 200], 'all alike': Array(8).fill(130), 'fine stripes': [100, 160, 100, 160, 100, 160, 100, 160] }
const lineOf = (values, low, high) => values.map((v, i) => `${i ? 'L' : 'M'}${i * 40 + 20} ${(1 - (v - low) / (high - low)) * 100}`).join('')
export function Mix() {
  const [name, setName] = useState('a soft slope')
  const [kept, setKept] = useState(8)
  const row = ROWS[name], amounts = amountsOf(row), back = fromAmounts(amounts.map((a, k) => k < kept ? a : 0))
  return <>
    <Chips label="Eight dots" options={Object.keys(ROWS)} value={name} onChange={setName} />
    <div className="bb-waves">{amounts.map((a, k) => <div key={k} className={k < kept ? '' : 'off'}><svg viewBox="0 -4 320 108" aria-hidden="true"><path d={lineOf(waveOf(k), -1.1, 1.1)} /></svg><strong>{nice(a)}</strong><small>{k === 0 ? 'the average' : `wave ${k}`}</small></div>)}</div>
    <div className="bb-row"><label className="bb-field"><span>Keep the first</span><input type="range" min="1" max="8" value={kept} onChange={e => setKept(Number(e.target.value))} /></label><strong>{kept} of 8</strong></div>
    <div className="bb-before-after">{[['the dots', row], ['from the waves kept', back]].map(([label, values]) => <div key={label}><div>{values.map((v, i) => { const l = Math.max(0, Math.min(255, Math.round(v))); return <i key={i} style={{ background: `rgb(${l},${l},${l})`, color: l > 130 ? '#111' : '#eee' }}>{l}</i> })}</div><small>{label}</small></div>)}</div>
    <p className="bb-say" role="status">{kept === 8 ? 'With all eight waves every dot is back.' : `The biggest mistake is ${nice(Math.max(...row.map((v, i) => Math.abs(v - back[i]))))}.`} {name === 'an edge' ? 'A sharp edge needs many waves.' : name === 'a soft slope' ? 'Nearly everything is in the first two.' : name === 'fine stripes' ? 'Nearly everything is in the fast ones.' : 'One number says it all.'}</p>
  </>
}

export function SmallJpeg() {
  const [strength, setStrength] = useState(1)
  const [[x, y], setAt] = useState([44, 36])
  const { picture, numbers } = useMemo(() => squash(SCENE, strength), [strength])
  const block = numbers[Math.floor(y / 8) * 8 + Math.floor(x / 8)], left = numbers.flat(2).filter(Boolean).length
  return <>
    <div className="bb-row"><Chips label="Throw away" options={[{ value: 0, text: 'nearly nothing' }, { value: 1, text: 'a little' }, { value: 4, text: 'more' }, { value: 12, text: 'a lot' }, { value: 50, text: 'too much' }]} value={strength} onChange={setStrength} /></div>
    <div className="bb-pair"><figure><Pixels rows={SCENE} size={228} label="The picture" /><figcaption>before</figcaption></figure><figure><Pixels rows={picture} size={228} picked={[x - x % 8, y - y % 8]} pickSize={8} onPick={(a, b) => setAt([a, b])} label="The picture after" /><figcaption>after: click a block</figcaption></figure>
      <div className="bb-block-numbers"><div>{block.flatMap((row, j) => row.map((n, k) => <i key={`${j} ${k}`} className={n ? 'on' : ''}>{n}</i>))}</div><small>the 64 numbers of the block you clicked</small></div></div>
    <p className="bb-say" role="status"><strong>{left.toLocaleString('en')}</strong> of 4,096 numbers aren't zero, and a dot is off by {nice(meanError(SCENE, picture), 1)} on average. The slowest wave is stored in steps of {stepFor(0, 0, strength)}, the fastest in steps of {stepFor(7, 7, strength)}.</p>
  </>
}

const START = [{ frequency: 1000, loudness: 0.6 }, { frequency: 1100, loudness: 0.03 }, { frequency: 3000, loudness: 0.03 }, { frequency: 2200, loudness: 0.2 }]
const mixOf = tones => Array.from({ length: 22050 }, (_, i) => tones.reduce((s, t) => s + t.loudness * Math.sin(2 * Math.PI * t.frequency * i / 22050), 0) * Math.min(1, i / 400, (22050 - i) / 400))
export function Hidden() {
  const [soft, setSoft] = useState(1100)
  const [loud, setLoud] = useState(true)
  const play = useSound()
  const tones = START.map((t, i) => i === 1 ? { ...t, frequency: soft } : t).filter((_, i) => loud || i !== 0), heard = audible(tones), quiet = tones.find(t => t.frequency === soft && t.loudness === 0.03)
  const by = tones.find(t => hides(t, quiet))
  return <>
    <div className="bb-row"><NumberBox label="Move the quiet tone" value={soft} low={600} high={2900} onChange={setSoft} /><Chips label="The loud tone is" options={[{ value: true, text: 'on' }, { value: false, text: 'off' }]} value={loud} onChange={setLoud} /></div>
    <svg className="bb-wave bb-tones" viewBox="0 0 640 170" role="img" aria-label={`${tones.length} tones, ${heard.length} of them to be heard`}>
      {tones.filter(t => t.loudness >= 0.2).map(t => <path key={t.frequency} className="shade" d={`M${t.frequency * 0.8 / 5.4} 150V${150 - Math.sqrt(t.loudness / 10) * 170}H${t.frequency * 1.2 / 5.4}V150Z`} />)}
      <line className="axis" x1="0" x2="640" y1="150" y2="150" />
      {tones.map(t => <g key={t.frequency} className={heard.includes(t) ? '' : 'gone'}><line x1={t.frequency / 5.4} x2={t.frequency / 5.4} y1="150" y2={150 - Math.sqrt(t.loudness) * 170} /><text x={t.frequency / 5.4} y={t === quiet ? 142 - Math.sqrt(t.loudness) * 170 : 165} textAnchor="middle" className={t === quiet ? 'quiet' : ''}>{t.frequency}</text></g>)}
    </svg>
    <p className="bb-say" role="status">{by ? <>The quiet tone at {soft} lies in the shadow of the one at {by.frequency}. <strong>Leave it out</strong>, and few people will notice.</> : <>The quiet tone at {soft} isn't in anybody's shadow, so it has to stay.</>}</p>
    <div className="bb-row"><button type="button" onClick={() => play(mixOf(tones), 22050)}>▶ All {tones.length} tones</button><button type="button" onClick={() => play(mixOf(heard), 22050)}>▶ The {heard.length} that are kept</button><button type="button" onClick={() => play(mixOf([{ ...quiet, loudness: 0.1 }]), 22050)}>▶ The quiet one alone, louder</button></div>
  </>
}
