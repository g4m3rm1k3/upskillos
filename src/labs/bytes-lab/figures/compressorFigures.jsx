// The figures of the part on a compressor of one's own: a score board, and a workbench for guesses.
import { useEffect, useMemo, useState } from 'react'
import { DATA, GUESS, misses, packedBits, weissman } from '../compressor.js'
import { deflated } from '../lossless.js'
import { Chips, NumberBox } from './bitFigures.jsx'

const nice = (n, digits = 2) => n.toLocaleString('en', { maximumFractionDigits: digits })
const UNITS = { milliseconds: 1, microseconds: 1000 }
export function ScoreBoard() {
  const [ratio, setRatio] = useState(4)
  const [time, setTime] = useState(100)
  const [unit, setUnit] = useState('milliseconds')
  const rows = [['the standard', 3, 20], ['fast and simple', 2.2, 5], ['slow and thorough', 3.8, 400], ['yours', ratio, time]]
  return <>
    <div className="bb-row"><NumberBox label="Yours: ratio" value={ratio} low={1} high={20} onChange={setRatio} /><NumberBox label="time in milliseconds" value={time} low={2} high={5000} onChange={setTime} /><Chips label="Work out the score with" options={Object.keys(UNITS)} value={unit} onChange={setUnit} /></div>
    <div className="bb-scroll"><table className="bb-readings"><thead><tr><th>Compressor</th><th>Ratio</th><th>Time</th><th>Score</th></tr></thead><tbody>{rows.map(([name, r, t]) => <tr key={name}><td>{name}</td><td>{nice(r)}</td><td>{nice(t * UNITS[unit])} {unit === 'milliseconds' ? 'ms' : 'µs'}</td><td><strong>{nice(weissman(r, t * UNITS[unit], 3, 20 * UNITS[unit]))}</strong></td></tr>)}</tbody></table></div>
  </>
}

const SHOW = 64
export function Workbench({ data: first = 'temperatures' }) {
  const [data, setData] = useState(first)
  const [guess, setGuess] = useState('always 0')
  const values = DATA[data], errors = useMemo(() => misses(values, guess), [values, guess])
  const { groups, bits } = useMemo(() => packedBits(values, guess), [values, guess])
  const [zip, setZip] = useState(null)
  useEffect(() => { let live = true; setZip(null); deflated(values.flatMap(v => [v >> 8, v & 255])).then(z => { if (live) setZip(z.length) }).catch(() => {}); return () => { live = false } }, [values])
  const part = errors.slice(200, 200 + SHOW), top = Math.max(1, ...part.map(Math.abs)), mine = Math.ceil(bits / 8)
  return <>
    <Chips label="Data" options={Object.keys(DATA)} value={data} onChange={setData} />
    <Chips label="Guess that the next one is" options={Object.keys(GUESS)} value={guess} onChange={setGuess} />
    <div className="bb-errors" role="img" aria-label={`${SHOW} of the errors, the biggest is ${top}`}>{part.map((e, i) => <span key={i}><i style={e >= 0 ? { height: `${e / top * 48}%`, bottom: '50%' } : { height: `${-e / top * 48}%`, top: '50%' }} /></span>)}</div>
    <p className="bb-quiet">{SHOW} of the 1,000 errors. The tallest stands for {top.toLocaleString('en')}. A group of 16 needs {Math.min(...groups.slice(1).map(g => g.width))} to {Math.max(...groups.slice(1).map(g => g.width))} bits for each number.</p>
    <div className="bb-sizes" role="status">{[['As it is, 2 bytes each', 2000], ['ZIP', zip], ['Your guess, errors packed in groups', mine]].map(([label, size]) => <div key={label}><span>{label}</span><i style={{ width: `${Math.min(100, (size ?? 0) / 4000 * 100)}%` }} className={size === null ? '' : size < 2000 ? 'less' : size > 2000 ? 'more' : ''} /><strong>{size === null ? '…' : `${size.toLocaleString('en')} bytes`}</strong></div>)}</div>
  </>
}
