// The figures of the Bits part: patterns, worths, groups, the cut, the four operators, hex.
import { useState } from 'react'
import { toBits, toHex } from '../bits.js'
import Bits, { worthsOf } from './Bits.jsx'

const LISTS = {
  'a door': ['unlocked', 'locked'],
  'a direction': ['north', 'east', 'south', 'west'],
  'a day': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  'a month': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, Number.isFinite(value) ? Math.floor(value) : low))

export function NumberBox({ label, value, onChange, low = 0, high }) {
  return <label className="bb-field"><span>{label}</span><input type="number" min={low} max={high} value={value} onChange={e => onChange(clamp(e.target.valueAsNumber, low, high))} /></label>
}

export function Chips({ label, options, value, onChange }) {
  return <div className="bb-chips" role="group" aria-label={label}><span>{label}</span>{options.map(o => <button key={o.value ?? o} type="button" aria-pressed={value === (o.value ?? o)} onClick={() => onChange(o.value ?? o)}>{o.text ?? o}</button>)}</div>
}

export function Patterns() {
  const [thing, setThing] = useState('a day')
  const [count, setCount] = useState(1)
  const items = LISTS[thing], patterns = 2 ** count
  const without = items.length - patterns
  return <>
    <Chips label="It should stand for" options={Object.keys(LISTS)} value={thing} onChange={setThing} />
    <div className="bb-row bb-count"><button type="button" onClick={() => setCount(count - 1)} disabled={count === 1}>− Take a bit away</button><strong>{count} {count === 1 ? 'bit' : 'bits'}: {patterns} patterns</strong><button className="bb-add" type="button" onClick={() => setCount(count + 1)} disabled={count === 4}>+ Add a bit</button></div>
    <div className="bb-coverage" aria-hidden="true">
      {items.map((item, i) => <i key={item} className={i < patterns ? 'assigned' : ''} />)}
      <strong>{Math.min(patterns, items.length)} / {items.length} assigned</strong>
    </div>
    <ul className="bb-patterns">{Array.from({ length: patterns }, (_, i) => <li key={i} className={items[i] ? '' : 'spare'}><Bits bits={toBits(i, count)} /><span>{items[i] ?? 'stands for nothing'}</span></li>)}</ul>
    <p className={without > 0 ? 'bb-missing' : 'bb-covered'} role="status">{without > 0 ? `${without} of the ${items.length} have no pattern yet: ${items.slice(patterns).join(', ')}.` : without === 0 ? 'Every pattern is used, exactly once.' : `Everything has a pattern, and ${-without} ${without === -1 ? 'pattern stands' : 'patterns stand'} for nothing.`}</p>
  </>
}

export function Worths({ target = 104 }) {
  const [goal, setGoal] = useState(target)
  const [value, setValue] = useState(0)
  const worths = worthsOf(8)
  const on = worths.filter(w => value & w)
  return <>
    <div className="bb-row bb-goal"><strong>Make {goal}</strong><button type="button" onClick={() => { setGoal((goal * 7 + 45) % 255 + 1); setValue(0) }}>Another number</button><button type="button" onClick={() => setValue((value + 1) % 256)}>Add 1</button><button type="button" onClick={() => setValue(0)}>All off</button></div>
    <div className="bb-switches">
      <Bits bits={toBits(value, 8)} under={worths} onPick={i => setValue(value ^ worths[i])} label="Eight bits. Click one to switch it." />
    </div>
    <p className="bb-sum" role="status">
      <span>{on.length ? on.join(' + ') : '0'} = <strong>{value}</strong></span>
      <span className={value === goal ? 'bb-complete' : ''}>{value === goal ? '✓ That is it.' : value > goal ? `Too big by ${value - goal}.` : `Still ${goal - value} to go.`}</span>
    </p>
  </>
}

export function Groups({ number: first = 233, size: firstSize = 64 }) {
  const [number, setNumber] = useState(first)
  const [size, setSize] = useState(firstSize)
  const full = Math.floor(number / size), left = number % size
  return <>
    <div className="bb-row"><NumberBox label="Number" value={number} onChange={setNumber} high={400} />
      <Chips label="Groups of" options={[10, 16, 60, 64]} value={size} onChange={setSize} /></div>
    <div className="bb-bar" aria-hidden="true">{Array.from({ length: full }, (_, i) => <span key={i} className="full" style={{ flexGrow: size }}>{full <= 14 ? size : ''}</span>)}{left > 0 && <span className="rest" style={{ flexGrow: left }}>{left}</span>}</div>
    <p className="bb-say" role="status"><strong className="bb-left">{full}</strong> full {full === 1 ? 'group' : 'groups'} of {size}, and <strong className="bb-right">{left}</strong> left over. {full} × {size} + {left} = {number}.{size === 60 ? ` As minutes, that is ${full} h ${left} min.` : ''}</p>
  </>
}

export function Cut({ number: first = 233, width = 11, right: firstRight = 6 }) {
  const [number, setNumber] = useState(first)
  const [right, setRight] = useState(firstRight)
  const bits = toBits(number, width), at = width - right, group = 2 ** right
  const worths = worthsOf(width)
  const tones = worths.map((_, i) => i < at ? 'left' : 'right')
  const leftValue = Math.floor(number / group), rest = number % group
  return <>
    <div className="bb-row"><NumberBox label="Number" value={number} onChange={setNumber} high={2 ** width - 1} />
      <span className="bb-mover"><button type="button" onClick={() => setRight(right + 1)} disabled={right === width - 1}>◀ Move the cut</button><button type="button" onClick={() => setRight(right - 1)} disabled={right === 1}>Move the cut ▶</button></span></div>
    <Bits bits={bits} tones={tones} under={worths} cut={at} label={`${number} in bits, cut before the last ${right}`} />
    <div className="bb-two">
      <div className="left"><strong>Left: {bits.slice(0, at)} = {leftValue}</strong><span>counts groups of {group}. Its worths, {worths.slice(0, at).join(', ')}, are {worthsOf(at).join(', ')} times {group}.</span></div>
      <div className="right"><strong>Right: {bits.slice(at)} = {rest}</strong><span>is what is left over, from 0 to {group - 1}.</span></div>
    </div>
    <p className="bb-say" role="status">{leftValue} × {group} + {rest} = <strong>{number}</strong></p>
  </>
}

export function Operators({ hour: h = 14, minute: m = 35 }) {
  const [hour, setHour] = useState(h)
  const [minute, setMinute] = useState(m)
  const [step, setStep] = useState(0)
  const packed = (hour << 6) | minute
  const L = 'left', R = 'right', none = ''
  const tone = (left, right) => Array.from({ length: 11 }, (_, i) => i < 5 ? left : right)
  const steps = [
    { say: `The hour, ${hour}, sits on the right, where the minute has to go.`, rows: [['hour', hour, tone(none, L)]] },
    { say: 'hour << 6 moves it six places left. Six empty places appear on the right.', rows: [['hour', hour, tone(none, L)], ['hour << 6', hour << 6, tone(L, none)]] },
    { say: 'The minute fits exactly into the six empty places, and | puts it there.', rows: [['hour << 6', hour << 6, tone(L, none)], ['minute', minute, tone(none, R)], ['packed = both with |', packed, tone(L, R)]] },
    { say: 'Now back out. packed >> 6 moves everything six places right. The minute falls off the end, and the hour is left.', rows: [['packed', packed, tone(L, R)], ['packed >> 6', packed >> 6, tone(none, L)]] },
    { say: 'For the minute, & keeps a bit only where the mask has a 1. The hour is cleared, and the minute is left.', rows: [['packed', packed, tone(L, R)], ['mask 0b111111', 63, tone(none, none)], ['packed & mask', packed & 63, tone(none, R)]] },
  ]
  const now = steps[step]
  return <>
    <div className="bb-row"><NumberBox label="Hour" value={hour} onChange={setHour} high={23} /><NumberBox label="Minute" value={minute} onChange={setMinute} high={59} />
      <span className="bb-mover"><button type="button" onClick={() => setStep(step - 1)} disabled={step === 0}>◀ Back</button><button type="button" className="bb-primary" onClick={() => setStep(step + 1)} disabled={step === steps.length - 1}>Step ▶</button><span>{step + 1} of {steps.length}</span></span></div>
    <div className="bb-op-rows">{now.rows.map(([name, value, tones]) => <div key={name}><code>{name}</code><Bits bits={toBits(value, 11)} tones={tones} /><span>{value}</span></div>)}</div>
    <p className="bb-say" role="status">{now.say}</p>
  </>
}

export function Hex({ value: first = 233 }) {
  const [value, setValue] = useState(first)
  const bits = toBits(value, 8), hex = toHex(value)
  const halves = [value >> 4, value & 15]
  return <>
    <div className="bb-nibbles">{halves.map((half, k) => <div key={k} className={k ? 'right' : 'left'}>
      <Bits bits={bits.slice(k * 4, k * 4 + 4)} tones={Array(4).fill(k ? 'right' : 'left')} under={[8, 4, 2, 1]} onPick={i => setValue(value ^ (1 << (7 - k * 4 - i)))} label={k ? 'Right half' : 'Left half'} />
      <p>{[8, 4, 2, 1].filter(w => half & w).join(' + ') || '0'} = {half}, written <strong>{hex[k]}</strong></p></div>)}</div>
    <p className="bb-say" role="status">The byte is <strong>{hex}</strong>: {halves[0]} × 16 + {halves[1]} = {value}.</p>
    <ol className="bb-sixteen" aria-label="The sixteen patterns of four bits">{Array.from({ length: 16 }, (_, i) => <li key={i} className={`${i === halves[0] ? 'left' : ''} ${i === halves[1] ? 'right' : ''}`}><code>{toBits(i, 4)}</code><span>{i}</span><b>{toHex(i)[1]}</b></li>)}</ol>
  </>
}
