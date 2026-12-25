// "The maths behind this": the card that finds a lesson's mathematics by experiment. It has an instrument
// to measure with, a table to fill in from the measurements, and questions past the instrument's reach.
// The rule is written down and named only after all of them are answered. Each question gives a hint after
// a wrong answer and offers the answer, with its reason, after two.
import { useState } from 'react'
import { Md } from './Lesson.jsx'
import { questionsOf, mathsRight, CODES, MESSAGE, encode, halvings, levelsOf, checksumOf, valley } from './maths.js'

const Toggle = ({ on, label, onClick }) => <button type="button" className={`fcu-m-bit${on ? ' on' : ''}`} aria-pressed={on} aria-label={label} onClick={onClick}>{on ? 1 : 0}</button>

function Slider({ label, value, min, max, step = 1, onChange, show = value }) {
  return <label className="fcu-m-slider">{label} <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} /> <strong>{show}</strong></label>
}

// ── Instruments ──

function Codes() {
  const [code, setCode] = useState('fixed')
  const sent = [...MESSAGE].map(ch => CODES[code][ch])
  return <div>
    <div className="fcu-m-row" role="group" aria-label="Code">{Object.entries({ fixed: 'Same length', short: 'Short for common' }).map(([k, label]) => <button key={k} type="button" aria-pressed={code === k} onClick={() => setCode(k)}>{label}</button>)}</div>
    <p className="fcu-muted">{Object.entries(CODES[code]).map(([ch, bits]) => `${ch} = ${bits}`).join('   ')}</p>
    <div className="fcu-m-sent" aria-label={`The message in this code: ${encode(code)}`}>{sent.map((bits, i) => <span key={i}><small>{MESSAGE[i]}</small>{[...bits].map((b, j) => <i key={j} className={b === '1' ? 'on' : ''}>{b}</i>)}</span>)}</div>
  </div>
}

function Places() {
  const [bits, setBits] = useState([0, 0, 0, 0, 0])
  const value = bits.reduce((sum, b, k) => sum + b * 2 ** k, 0)
  return <div className="fcu-m-row">
    {[4, 3, 2, 1, 0].map(k => <span key={k} className="fcu-m-wire"><small>wire {k}</small><Toggle on={!!bits[k]} label={`wire ${k}`} onClick={() => setBits(b => b.map((x, j) => j === k ? 1 - x : x))} /></span>)}
    <div className="fcu-m-lamps" role="img" aria-label={`${value} of 31 lamps lit`}>{Array.from({ length: 31 }, (_, i) => <span key={i} className={i < value ? 'on' : ''} />)}</div>
    <small className="fcu-muted">The number is how many lamps are lit. Count them.</small>
  </div>
}

function Decoder() {
  const [n, setN] = useState(3)
  const [address, setAddress] = useState([0, 0, 0, 0, 0])
  const picked = address.slice(0, n).reduce((sum, b, k) => sum + b * 2 ** k, 0)
  return <div>
    <Slider label="Address wires" value={n} min={1} max={5} onChange={setN} />
    <div className="fcu-m-row">{Array.from({ length: n }, (_, i) => n - 1 - i).map(k => <span key={k} className="fcu-m-wire"><small>a{k}</small><Toggle on={!!address[k]} label={`address wire ${k}`} onClick={() => setAddress(a => a.map((x, j) => j === k ? 1 - x : x))} /></span>)}</div>
    <div className="fcu-m-cells" aria-label={`Memory cells; cell ${picked} is picked`}>{Array.from({ length: 2 ** n }, (_, i) => <span key={i} className={i === picked ? 'on' : ''}>{i}</span>)}</div>
  </div>
}

function Wheel() {
  const [a, setA] = useState(5), [b, setB] = useState(15)
  const end = (a + b) % 16, turns = Math.floor((a + b) / 16)
  const at = (i, r) => [110 + r * Math.sin(i / 16 * 2 * Math.PI), 110 - r * Math.cos(i / 16 * 2 * Math.PI)]
  return <div className="fcu-m-split">
    <div><Slider label="Start" value={a} min={0} max={15} onChange={setA} /><Slider label="Add" value={b} min={0} max={16} onChange={setB} />
      <p role="status">Start at {a}, go {b} steps round. Read where the pointer stops.{turns ? ` It passed 0 ${turns > 1 ? `${turns} times` : 'once'}: that is the lost carry.` : ''}</p></div>
    <svg viewBox="0 0 220 220" className="fcu-m-svg" role="img" aria-label={`Wheel of 16 values, pointer from ${a} to ${end}`}>
      <circle cx="110" cy="110" r="88" className="fcu-m-track" />
      {Array.from({ length: 16 }, (_, i) => { const [x, y] = at(i, 88); return <g key={i}><circle cx={x} cy={y} r="12" className={i === end ? 'fcu-m-dot on' : i === a ? 'fcu-m-dot from' : 'fcu-m-dot'} /><text x={x} y={y + 4} textAnchor="middle">{i}</text></g> })}
      <line x1="110" y1="110" x2={at(end, 62)[0]} y2={at(end, 62)[1]} className="fcu-m-hand" /><circle cx="110" cy="110" r="4" className="fcu-m-dot on" />
    </svg>
  </div>
}

function Halving() {
  const [n, setN] = useState(8), [shown, setShown] = useState(1)
  const sizes = halvings(n)
  const pick = size => { setN(size); setShown(1) }
  return <div>
    <div className="fcu-m-row" role="group" aria-label="Items">{[8, 16, 100, 1000].map(size => <button key={size} type="button" aria-pressed={n === size} onClick={() => pick(size)}>{size} items</button>)}
      <button type="button" className="fcu-primary" disabled={shown >= sizes.length} onClick={() => setShown(s => s + 1)}>Halve</button></div>
    <div className="fcu-m-chain" aria-live="polite">{sizes.slice(0, shown).map((size, i) => <span key={i}>{i > 0 && <i aria-hidden="true">→</i>}{size}</span>)}{shown >= sizes.length && <em> one left</em>}</div>
  </div>
}

function Pairs() {
  const [n, setN] = useState(4)
  const levels = levelsOf(n)
  return <div>
    <Slider label="n" value={n} min={2} max={8} onChange={setN} />
    <div className="fcu-m-split">
      <div><small className="fcu-muted">every pair (row compares with each item before it)</small>
        <div className="fcu-m-tri" aria-label={`Triangle of pairs for ${n} items`}>{Array.from({ length: n }, (_, i) => <div key={i}><b>{i}</b>{Array.from({ length: i }, (_, j) => <span key={j} title={`${j} with ${i}`} />)}</div>)}</div></div>
      <div><small className="fcu-muted">merge sort: one row per level, each item moved once on it</small>
        <div className="fcu-m-levels" aria-label={`${levels} levels`}>{Array.from({ length: levels }, (_, lv) => { const size = 2 ** (lv + 1); return <div key={lv}>{Array.from({ length: Math.ceil(n / size) }, (_, g) => <span key={g} style={{ flexGrow: Math.min(size, n - g * size) }}>{Math.min(size, n - g * size)}</span>)}</div> })}</div></div>
    </div>
    <p className="fcu-muted">The picture has no totals on purpose: count the dots and the rows yourself. Hover a dot to see its pair.</p>
  </div>
}

function Checksum() {
  const [x, setX] = useState(10), [y, setY] = useState(20)
  const byte = (label, value, set) => <label className="fcu-m-byte">{label} <input type="number" min={0} max={255} value={value} onChange={e => set(Math.max(0, Math.min(255, Number(e.target.value) || 0)))} /></label>
  return <div>
    <div className="fcu-m-row">{byte('x', x, setX)}{byte('y', y, setY)}</div>
    <table className="fcu-m-table"><thead><tr><th>Frame</th><th>Weighted, mod 251</th><th>Plain sum, mod 251</th></tr></thead>
      <tbody>{[[x, y], [y, x]].map(f => <tr key={f.join()}><td><code>[{f.join(', ')}]</code></td><td>{checksumOf(f)}</td><td>{checksumOf(f, false)}</td></tr>)}</tbody></table>
    <p role="status">{checksumOf([x, y]) === checksumOf([y, x]) ? (x === y ? 'Same bytes: a swap changes nothing.' : 'The weighted checksum is the same both ways: this swap would get through.') : 'The weighted checksums differ: this swap is caught.'}</p>
  </div>
}

function Amdahl() {
  const [s, setS] = useState(10), [k, setK] = useState(2)
  const serial = s, split = (100 - s) / k
  return <div>
    <Slider label="Serial share" value={s} min={0} max={50} onChange={setS} show={`${s}%`} />
    <Slider label="Workers" value={k} min={1} max={100} onChange={setK} />
    <div className="fcu-m-bar" aria-label={`Serial ${serial} steps, split ${split.toFixed(2)} steps`}><span className="serial" style={{ width: `${serial}%` }}>{serial > 6 ? serial : ''}</span><span className="split" style={{ width: `${split}%` }}>{split > 6 ? +split.toFixed(2) : ''}</span></div>
    <p role="status">Serial part: <strong>{serial}</strong> steps, one worker. Split part: <strong>{+split.toFixed(2)}</strong> steps, all {k} at once. The job's time is the two added.</p>
  </div>
}

function Slope() {
  const [m, setM] = useState(0)
  const W = 300, H = 160, x = v => 20 + (v + 1.5) * 22, y = e => H - 12 - e * 2.4
  const path = Array.from({ length: 97 }, (_, i) => -1.5 + i * 0.125).map((v, i) => `${i ? 'L' : 'M'}${x(v)} ${y(valley(v))}`).join(' ')
  const left = valley(m - 0.5), right = valley(m + 0.5)
  return <div className="fcu-m-split">
    <div><Slider label="m" value={m} min={-1} max={10} onChange={setM} />
      <p>error(m − 0.5) = error({m - 0.5}) = <strong>{left}</strong><br />error(m + 0.5) = error({m + 0.5}) = <strong>{right}</strong></p>
      <p className="fcu-muted">Rise = the second minus the first. Run = 1.</p></div>
    <svg viewBox={`0 0 ${W} ${H}`} className="fcu-m-svg" role="img" aria-label={`The valley, with points at m − 0.5 and m + 0.5 for m = ${m}`}>
      <path d={path} className="fcu-m-curve" />
      <line x1={x(m - 0.5)} y1={y(left)} x2={x(m + 0.5)} y2={y(right)} className="fcu-m-hand" />
      <circle cx={x(m - 0.5)} cy={y(left)} r="4" className="fcu-m-dot from" /><circle cx={x(m + 0.5)} cy={y(right)} r="4" className="fcu-m-dot on" />
      <line x1={x(3)} y1={H - 6} x2={x(3)} y2={H - 14} className="fcu-m-track" /><text x={x(3)} y={H} textAnchor="middle" fontSize="10">3</text>
    </svg>
  </div>
}

const INSTRUMENTS = { codes: Codes, places: Places, decoder: Decoder, wheel: Wheel, halving: Halving, pairs: Pairs, checksum: Checksum, amdahl: Amdahl, slope: Slope }

// ── One answer box ──

export function Answer({ q, state, onAnswer, compact }) {
  const [given, setGiven] = useState(q.kind === 'bits' ? q.answer.map(() => null) : '')
  if (state?.done) return <span className="fcu-m-done">{q.kind === 'bits' ? q.answer.join('') : String(+(+q.answer).toFixed(4) || q.answer)}{state.shown ? ' (shown)' : ' ✓'}</span>
  const ready = q.kind === 'bits' ? given.every(v => v !== null) : String(given).trim() !== ''
  const tries = state?.tries ?? 0
  return <div className={compact ? 'fcu-m-answer compact' : 'fcu-m-answer'}>
    {q.kind === 'choice' ? <div className="fcu-ask-choices">{q.options.map(o => <button key={o} type="button" onClick={() => onAnswer(o)}>{o}</button>)}</div>
      : <form className="fcu-ask-form" onSubmit={e => { e.preventDefault(); if (ready) onAnswer(given) }}>
        {q.kind === 'number' ? <input inputMode="decimal" aria-label={compact ? `Your answer: ${q.prompt}` : 'Your answer'} value={given} onChange={e => setGiven(e.target.value)} />
          : q.labels.map((label, i) => <span key={label} className="fcu-ask-bit" role="group" aria-label={label}>{label}: {[0, 1].map(v => <button key={v} type="button" aria-pressed={given[i] === v} onClick={() => setGiven(g => g.map((x, j) => j === i ? v : x))}>{v}</button>)}</span>)}
        <button type="submit" className="fcu-primary" disabled={!ready}>Check</button>
      </form>}
    {tries > 0 && <p className="fcu-ask-no" role="status">Not yet. {q.hint}</p>}
    {tries > 1 && <button type="button" className="fcu-textlink" onClick={() => onAnswer(null, true)}>Show me the answer and why</button>}
  </div>
}

// ── The card ──

export default function Maths({ section, saved, setSaved, onFinished }) {
  const questions = questionsOf(section)
  const states = saved?.states ?? []
  const Instrument = INSTRUMENTS[section.instrument]
  const rowCount = section.table.rows.length
  const next = questions.findIndex((_, i) => !states[i]?.done)
  const finished = next === -1
  const answer = i => (value, reveal = false) => {
    const list = questions.map((_, j) => ({ tries: 0, ...states[j] }))
    if (reveal) Object.assign(list[i], { done: true, shown: true })
    else if (mathsRight(questions[i], value)) list[i].done = true
    else list[i].tries += 1
    setSaved({ states: list })
    if (list.every(s => s.done)) onFinished?.()
  }
  const rowsDone = states.slice(0, rowCount).filter(s => s?.done).length
  return <section className="fcu-card fcu-maths" aria-label={`The maths behind this: ${section.title}`}>
    <div className="fcu-card-head"><div><div className="fcu-eyebrow">The maths behind this · measure it first</div><h2>{section.title}</h2></div>
      <span className={finished ? 'fcu-source fcu-yes' : 'fcu-source'}>{finished ? '✓ Found' : `${questions.filter((_, i) => states[i]?.done).length} of ${questions.length}`}</span></div>
    <Md>{section.setup}</Md>
    <div className="fcu-m-instrument"><p className="fcu-muted">{section.explore}</p><Instrument /></div>

    <table className="fcu-m-table fcu-m-record"><thead><tr>{section.table.head.map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{section.table.rows.map((row, i) => <tr key={i} className={i === next ? 'now' : ''}><td><Md>{row.label}</Md></td>
        <td>{i <= next || next === -1 || states[i]?.done ? <Answer compact q={questions[i]} state={states[i]} onAnswer={answer(i)} /> : <span className="fcu-muted">…</span>}</td></tr>)}</tbody></table>

    {rowsDone === rowCount && section.asks.map((q, j) => {
      const i = rowCount + j
      if (i > next && next !== -1) return null
      return <div key={i} className="fcu-ask"><p className="fcu-ask-q">{q.prompt}</p>
        <Answer q={q} state={states[i]} onAnswer={answer(i)} />
        {states[i]?.done && <p className="fcu-ask-yes">{q.why}</p>}
      </div>
    })}

    {finished && <div className="fcu-m-found">
      <p><strong>What you found.</strong> {section.rule}</p>
      <Md>{section.name}</Md>
    </div>}
  </section>
}
