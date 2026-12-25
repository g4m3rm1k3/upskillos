// Lessons 1.7 and 1.8: bytes in hex, and text as codes. HexWidget shows a byte as two groups of four bits,
// each one hex digit, and any number written in bases 2, 8, 10 and 16 with each place's worth; it calls
// the learner's fromBits, toBits, toBase, fromBase and bitsToHex. AsciiWidget shows typed text as codes in
// decimal, hex and bits, marks the bit worth 32, and lays out the printable table by hex row; it calls
// textToCodes, codesToText, upperCase and toBase.
import { useState } from 'react'

const BASES = [2, 8, 10, 16]
const widthFor = (value, base) => Math.max(1, Math.ceil(Math.log(value + 1) / Math.log(base)))

export default function HexWidget({ fns }) {
  const [tab, setTab] = useState('byte')
  const [bits, setBits] = useState([1, 0, 1, 1, 0, 1, 1, 0])
  const [number, setNumber] = useState(182)
  const [base, setBase] = useState(16)
  const value = fns.fromBits(bits)
  const setValue = v => setBits(fns.toBits(((v % 256) + 256) % 256, 8))
  const hex = fns.bitsToHex(bits)
  const digits = fns.toBase(number, base, widthFor(number, base))

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Hexadecimal widget">
      <button type="button" role="tab" aria-selected={tab === 'byte'} onClick={() => setTab('byte')}>A byte, four bits at a time</button>
      <button type="button" role="tab" aria-selected={tab === 'bases'} onClick={() => setTab('bases')}>One number, four bases</button>
    </div>
    {tab === 'byte' && <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <button type="button" onClick={() => setValue(value - 1)} aria-label="Count down by one">− 1</button>
        <button type="button" className="fcu-primary" onClick={() => setValue(value + 1)} aria-label="Count up by one">+ 1</button>
        <label className="fcu-check">number: <input type="number" min={0} max={255} value={value} onChange={e => setValue(Number(e.target.value) || 0)} style={{ width: 80 }} /></label>
      </div>
      <div className="fcu-hex-groups" role="group" aria-label="The byte as two groups of four bits">
        {[0, 4].map(start => {
          const group = bits.slice(start, start + 4)
          return <div key={start} className="fcu-hex-group">
            <div className="fcu-bits">
              {group.map((b, j) => {
                const i = start + j
                return <div key={i} className="fcu-bitcol">
                  <button type="button" className={b ? 'fcu-bitlamp fcu-on' : 'fcu-bitlamp'} aria-pressed={!!b} aria-label={`Bit worth ${2 ** (3 - j)} in group ${start ? 2 : 1}: ${b}`}
                    onClick={() => setBits(x => x.map((w, k) => (k === i ? 1 - w : w)))}>{b}</button>
                  <span className="fcu-place">{2 ** (3 - j)}</span>
                </div>
              })}
            </div>
            <div className="fcu-hex-digit" aria-label={`Group ${start ? 2 : 1} is ${fns.fromBits(group)}, hex digit ${fns.bitsToHex(group)}`}>
              <strong>{fns.bitsToHex(group)}</strong><span>= {fns.fromBits(group)}</span>
            </div>
          </div>
        })}
        <div className="fcu-bit-eq">= <strong>{hex}</strong> in hex = <strong>{value}</strong></div>
      </div>
      <p className="fcu-muted">{bits.join('')} → bitsToHex gives {hex}. As a number: {hex[0]} sixteens and {hex[1]} ones = {fns.fromBase(hex[0], 16)} × 16 + {fns.fromBase(hex[1], 16)} = {value}.</p>
    </div>}
    {tab === 'bases' && <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <label className="fcu-check">number: <input type="number" min={0} max={65535} value={number} onChange={e => setNumber(Math.min(65535, Math.max(0, Number(e.target.value) || 0)))} style={{ width: 90 }} /></label>
        <span className="fcu-muted">show the places for base</span>
        {BASES.map(b => <button key={b} type="button" aria-pressed={base === b} className={base === b ? 'fcu-primary' : ''} onClick={() => setBase(b)}>{b}</button>)}
      </div>
      <table className="fcu-values fcu-truth" aria-label={`${number} written in four bases`}>
        <thead><tr><th>base</th><th>written</th><th>read back with fromBase</th></tr></thead>
        <tbody>{BASES.map(b => {
          const text = fns.toBase(number, b, widthFor(number, b))
          return <tr key={b} className={b === base ? 'fcu-row-now' : ''}><td>{b}</td><td><code>{text}</code></td><td>{fns.fromBase(text, b)}</td></tr>
        })}</tbody>
      </table>
      <div className="fcu-places" role="group" aria-label={`The places of ${digits} in base ${base}`}>
        {[...digits].map((d, i) => {
          const place = base ** (digits.length - 1 - i)
          const worth = fns.fromBase(d, base)
          return <div key={i} className="fcu-place-col">
            <span className="fcu-place-digit" aria-hidden="true">{d}</span>
            <span className="fcu-place">×{place}</span>
            <span className="fcu-adds">{worth ? `+${worth * place}` : ''}</span>
          </div>
        })}
        <div className="fcu-bit-eq">= <strong>{number}</strong></div>
      </div>
      <p className="fcu-muted">In base {base} each place is worth {base} times the one to its right. toBase({number}, {base}, {digits.length}) → '{digits}'.</p>
    </div>}
  </div>
}

const TABLE_ROWS = [2, 3, 4, 5, 6, 7]
const shown = c => (c === 32 ? '␠' : c === 127 ? '␡' : String.fromCharCode(c))

export function AsciiWidget({ fns }) {
  const [text, setText] = useState('Hi, Code 2!')
  const codes = fns.textToCodes(text)
  const add = c => setText(t => (t + String.fromCharCode(c)).slice(0, 24))

  return <div className="fcu-widget">
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <label className="fcu-check">text: <input value={text} maxLength={24} onChange={e => setText(e.target.value)} style={{ width: 220 }} /></label>
        <button type="button" onClick={() => setText(fns.upperCase(text))}>upperCase</button>
        <button type="button" onClick={() => setText('')}>Clear</button>
      </div>
      <div className="fcu-cells fcu-ascii-codes" role="list" aria-label="Each character and its code">
        {codes.map((c, i) => {
          const bits = fns.toBase(c, 2, 7)
          return <div key={i} role="listitem" className="fcu-cell fcu-cell-range" aria-label={`${shown(c)}: code ${c}, hex ${fns.toBase(c, 16, 2)}, bits ${bits}`}>
            <b>{shown(c)}</b><small>{c}</small><small>{fns.toBase(c, 16, 2)}</small>
            <small className="fcu-ascii-bits">{bits.slice(0, 1)}<mark className={bits[1] === '1' ? 'fcu-on' : ''}>{bits[1]}</mark>{bits.slice(2)}</small>
          </div>
        })}
        {!codes.length && <p className="fcu-muted">No text: no codes. Type above, or click the table.</p>}
      </div>
      <p className="fcu-muted">textToCodes → [{codes.join(', ')}] · codesToText of those → "{fns.codesToText(codes)}". The marked bit is worth 32: on for small letters, off for capitals.</p>
      <div className="fcu-hscroll" tabIndex={0} aria-label="Table of codes; scrolls sideways in a narrow window">
      <table className="fcu-values fcu-truth fcu-ascii-table" aria-label="The printable codes, 32 to 127, by hex row and column">
        <thead><tr><th>hex</th>{Array.from({ length: 16 }, (_, k) => <th key={k}>{fns.toBase(k, 16, 1)}</th>)}</tr></thead>
        <tbody>{TABLE_ROWS.map(r => <tr key={r}><th>{r}_</th>{Array.from({ length: 16 }, (_, k) => {
          const c = r * 16 + k
          return <td key={k}>{c === 127 ? <span className="fcu-muted">␡</span> : <button type="button" className="fcu-ascii-key" aria-label={`Add ${shown(c)}, code ${c}`} onClick={() => add(c)}>{shown(c)}</button>}</td>
        })}</tr>)}</tbody>
      </table>
      </div>
      <p className="fcu-muted">Row 3 starts the digits (30 is the character 0, code 48), row 4 the capitals (41 is A, 65), row 6 the small letters (61 is a, 97): two rows, 32, below and above.</p>
    </div>
  </div>
}
