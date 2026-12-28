// The figures of the Numbers part: two bytes added in columns, a byte below zero, flags, a binary point,
// a fraction doubled bit by bit, and the 64 bits of a floating-point number.
import { useState } from 'react'
import { toBits } from '../bits.js'
import { addColumns, doublings, exactly, minus, readNumber, signed, takeFloat } from '../numbers.js'
import Bits, { worthsOf } from './Bits.jsx'
import { Chips, NumberBox } from './bitFigures.jsx'

export function AddBytes({ a: firstA = 200, b: firstB = 100, signed: below = false }) {
  const [a, setA] = useState(firstA)
  const [b, setB] = useState(firstB)
  const [done, setDone] = useState(0)
  const { carry, sum, lost, kept } = addColumns(a, b)
  const low = below ? -128 : 0, high = below ? 127 : 255
  const read = byte => below ? `${byte}, read as ${minus(signed(byte))}` : String(byte)
  const change = set => value => { set((value + 256) % 256); setDone(0) }
  const column = done - 1
  const digits = column < 0 ? null : [(a >> column) & 1, (b >> column) & 1, carry[column]]
  const row = (name, cells, after = '', extra = '') => <tr><th scope="row">{name}</th>{cells.map((cell, i) => <td key={i} className={`${8 - i === column ? 'now' : ''} ${i === 0 ? 'ninth' : ''} ${extra}`}>{cell}</td>)}<td className="value">{after}</td></tr>
  const bitsOf = byte => ['', ...toBits(byte, 8)]
  const left = i => 8 - i   // the table's column i, counted from the right
  return <>
    <div className="bb-row"><NumberBox label="First" low={low} high={high} value={below ? signed(a) : a} onChange={change(setA)} /><NumberBox label="Second" low={low} high={high} value={below ? signed(b) : b} onChange={change(setB)} />
      <span className="bb-mover"><button type="button" onClick={() => setDone(done - 1)} disabled={!done}>◀ Back</button><button type="button" className="bb-primary" onClick={() => setDone(done + 1)} disabled={done === 8}>Add a column ▶</button><button type="button" onClick={() => setDone(8)} disabled={done === 8}>To the end</button></span></div>
    <div className="bb-scroll"><table className="bb-columns"><tbody>
      {row('carried', Array.from({ length: 9 }, (_, i) => left(i) > 0 && left(i) <= done && carry[left(i)] ? 1 : ''), '', 'carry')}
      {row('first', bitsOf(a), read(a))}
      {row('second', bitsOf(b), read(b))}
      {row('kept', Array.from({ length: 9 }, (_, i) => i === 0 ? (done === 8 && lost ? '✗' : '') : left(i) < done ? sum[left(i)] : '·'), done === 8 ? read(kept) : '', 'sum')}
    </tbody></table></div>
    <p className="bb-say" role="status">{!digits ? 'Start at the right, as you do on paper.' : done < 8 || !lost
      ? `Worth ${2 ** column}: ${digits.join(' + ')} = ${digits[0] + digits[1] + digits[2]}. Write ${sum[column]}${carry[column + 1] ? ' and carry 1 to the left.' : ', and nothing is carried.'}${done === 8 ? ' No bit was lost.' : ''}`
      : `The last column carries a 1, and there is no ninth place for it. It was worth 256, so the byte holds ${a + b} − 256 = ${kept}${below ? `, which this agreement reads as ${minus(signed(kept))}` : ''}.`}</p>
  </>
}

export function SignedByte({ value: first = 251 }) {
  const [value, setValue] = useState(first)
  const worths = [-128, 64, 32, 16, 8, 4, 2, 1]
  const on = worths.filter(w => value & Math.abs(w))
  return <>
    <div className="bb-row"><button type="button" onClick={() => setValue((value + 255) % 256)}>Take 1 away</button><button type="button" onClick={() => setValue((value + 1) % 256)}>Add 1</button><button type="button" onClick={() => setValue(255 - value)}>Flip every bit</button><button type="button" onClick={() => setValue(0)}>All off</button></div>
    <div className="bb-switches"><Bits bits={toBits(value, 8)} under={worths.map(minus)} tones={['label']} onPick={i => setValue(value ^ (128 >> i))} label="Eight bits. The left one is worth minus 128." /></div>
    <p className="bb-sum" role="status"><span>{on.length ? on.map(minus).join(' + ') : '0'} = <strong>{minus(signed(value))}</strong></span><span>Read without a minus, the same bits are {value}.</span></p>
  </>
}

const SETTINGS = [['WIFI', 8], ['BLUETOOTH', 4], ['SOUND', 2], ['DARK', 1]]
const OPERATIONS = {
  on: { text: 'Switch on', code: flag => `settings | ${flag}`, run: (s, f) => s | f, mask: f => f, say: 'With | a 1 in the mask gives 1, whatever was there. A 0 in the mask changes nothing.' },
  off: { text: 'Switch off', code: flag => `settings & (15 - ${flag})`, run: (s, f) => s & (15 - f), mask: f => 15 - f, say: 'With & a 0 in the mask gives 0, whatever was there. A 1 in the mask changes nothing. So the mask is on everywhere except at this flag.' },
  flip: { text: 'Flip', code: flag => `settings ^ ${flag}`, run: (s, f) => s ^ f, mask: f => f, say: 'With ^ a 1 in the mask turns the bit over. A 0 in the mask changes nothing.' },
  ask: { text: 'Ask', code: flag => `settings & ${flag}`, run: (s, f) => s & f, mask: f => f, say: 'With & only the place where the mask has a 1 can survive. So the answer is 0 when the flag is off, and the flag\'s worth when it is on.' },
}
export function Flags({ value: first = 10 }) {
  const [settings, setSettings] = useState(first)
  const [flag, setFlag] = useState('BLUETOOTH')
  const [kind, setKind] = useState('on')
  const worth = Object.fromEntries(SETTINGS)[flag], operation = OPERATIONS[kind]
  const result = operation.run(settings, worth), at = SETTINGS.findIndex(([name]) => name === flag)
  const tones = SETTINGS.map((_, i) => i === at ? 'right' : '')
  const rows = [['settings', settings], ['mask', operation.mask(worth)], [operation.code(flag), result]]
  return <>
    <div className="bb-row"><Chips label="Flag" options={SETTINGS.map(([name]) => name)} value={flag} onChange={setFlag} /><Chips label="Do" options={Object.entries(OPERATIONS).map(([value, { text }]) => ({ value, text }))} value={kind} onChange={setKind} /></div>
    <div className="bb-flag-names">{SETTINGS.map(([name, w]) => <label key={name}><input type="checkbox" checked={Boolean(settings & w)} onChange={() => setSettings(settings ^ w)} /> {name} <small>{w}</small></label>)}</div>
    <div className="bb-op-rows wide">{rows.map(([name, value], i) => <div key={i}><code>{name}</code><Bits bits={toBits(value, 4)} tones={tones} under={i ? undefined : [8, 4, 2, 1]} /><span>{value}</span></div>)}</div>
    <p className="bb-say" role="status">{operation.say}</p>
    {kind !== 'ask' && <button type="button" onClick={() => setSettings(result)} disabled={result === settings}>{result === settings ? 'The settings would stay the same' : 'Keep the result as the new settings'}</button>}
  </>
}

const POINT = [[4, '4'], [2, '2'], [1, '1'], [0.5, '1/2'], [0.25, '1/4'], [0.125, '1/8'], [0.0625, '1/16']]
export function Point({ target = 5.75 }) {
  const [goal, setGoal] = useState(target)
  const [value, setValue] = useState(0)
  const bits = toBits(value * 16, 7), on = POINT.filter(([w]) => (value * 16) & (w * 16))
  const goals = [5.75, 0.375, 6.5, 3.0625, 0.8]
  return <>
    <div className="bb-row bb-goal"><strong>Make {goal}</strong><Chips label="Try" options={goals.map(g => ({ value: g, text: String(g) }))} value={goal} onChange={g => { setGoal(g); setValue(0) }} /><button type="button" onClick={() => setValue(0)}>All off</button></div>
    <div className="bb-point"><Bits bits={bits} under={POINT.map(([, name]) => name)} tones={POINT.map((_, i) => i < 3 ? 'left' : 'right')} cut={3} onPick={i => setValue(((value * 16) ^ (POINT[i][0] * 16)) / 16)} label="Three bits before the point and four after it" /></div>
    <p className="bb-sum" role="status"><span>{on.map(([, name]) => name).join(' + ') || '0'} = <strong>{value}</strong></span><span className={value === goal ? 'bb-complete' : ''}>{value === goal ? `✓ ${goal} is ${bits.slice(0, 3)}.${bits.slice(3)} in bits.` : value > goal ? 'Too big.' : `Still ${Number((goal - value).toFixed(4))} to go.`}{goal === 0.8 && value === 0.75 ? ' The next worth, 1/16, is already too much. No choice here makes 0.8.' : ''}</span></p>
  </>
}

const FRACTIONS = [[75, 100, '0.75'], [625, 1000, '0.625'], [1, 10, '0.1'], [2, 10, '0.2'], [3, 10, '0.3'], [1, 3, 'one third']]
export function Doubling({ start = '0.1' }) {
  const [name, setName] = useState(start)
  const [shown, setShown] = useState(1)
  const [top, bottom] = FRACTIONS.find(f => f[2] === name)
  const { steps, ends, repeats, next } = doublings(top, bottom)
  const show = n => bottom === 3 ? (n % 3 ? `${n}/3` : String(n / 3)) : String(n / bottom)
  const all = shown === steps.length
  return <>
    <div className="bb-row"><Chips label="Number" options={FRACTIONS.map(f => f[2])} value={name} onChange={n => { setName(n); setShown(1) }} />
      <span className="bb-mover"><button type="button" onClick={() => setShown(shown - 1)} disabled={shown === 1}>◀ Back</button><button type="button" className="bb-primary" onClick={() => setShown(shown + 1)} disabled={all}>Double again ▶</button></span></div>
    <table className="bb-readings bb-doubling"><thead><tr><th>What is left</th><th>Doubled</th><th>Next bit</th></tr></thead>
      <tbody>{steps.slice(0, shown).map((s, i) => <tr key={i} className={all && repeats === i ? 'again' : ''}><td>{show(s.left)}</td><td>{show(s.twice)}</td><td><strong>{s.bit}</strong> {s.bit ? `it reached 1, so take 1 away: ${show(s.twice - bottom)} is left` : 'it is still below 1'}</td></tr>)}</tbody></table>
    <p className="bb-say" role="status">So far: <strong>0.{steps.slice(0, shown).map(s => s.bit).join('')}</strong>{all && (ends ? '. Nothing is left, so it ends here, exactly.' : `… and ${show(next)} is left. That is where the marked line started, so the same bits come round again, for ever.`)}</p>
  </>
}

export function FloatSlots({ value: first = '6.5' }) {
  const [text, setText] = useState(first)
  const sum = text === '0.1 + 0.2'
  const number = sum ? 0.1 + 0.2 : readNumber(text)
  const fits = Number.isFinite(number) && (number === 0 || (Math.abs(number) >= 1e-9 && Math.abs(number) < 1e15))
  const parts = fits ? takeFloat(number) : null
  const lastOn = parts ? parts.after.lastIndexOf('1') + 1 : 0
  return <>
    <div className="bb-row"><label className="bb-field"><span>Number</span><input className="wide" value={text} onChange={e => setText(e.target.value)} /></label><Chips label="Try" options={['6.5', '-5', '40', '0.75', '0.1', '0.2', '0.3', '0.1 + 0.2']} value={text} onChange={setText} /></div>
    {!parts ? <p className="bb-say" role="status">Type a number such as 6.5 or −0.25.</p> : <>
      <div className="bb-float">
        <div><span className="bb-tag">sign</span><code>{parts.sign}</code><span>{parts.sign === '1' ? 'below zero' : 'not below zero'}</span></div>
        <div><span className="bb-left">places moved, plus 1023</span><code>{parts.exponent}</code><span>{number === 0 ? 'all off: the pattern set aside for zero' : `${parts.stored} − 1023 = ${minus(parts.moved)}`}</span></div>
        <div className="long"><span className="bb-right">the 52 bits after the point</span><code>{parts.after.match(/.{4}/g).join(' ')}</code><span>{number === 0 ? '' : lastOn === 52 ? 'every place is in use' : `${lastOn} in use, and the rest are zeros`}</span></div>
      </div>
      <p className="bb-say" role="status">{number === 0 ? 'Zero has no 1 to start from, so it has a pattern of its own.' : <>Read back: {parts.sign === '1' ? '−' : ''}1.{lastOn ? parts.after.slice(0, Math.min(lastOn, 12)) : '0'}{lastOn > 12 ? '…' : ''} in bits, with the point moved {Math.abs(parts.moved)} {Math.abs(parts.moved) === 1 ? 'place' : 'places'} to the {parts.moved < 0 ? 'left' : 'right'}.</>}</p>
      <p className="bb-say">Exactly this number is stored:</p><p className="bb-exact"><code>{minus(exactly(number))}</code></p>
    </>}
  </>
}
