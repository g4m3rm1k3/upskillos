// The page to open with a question from anywhere: take one character apart, or read the same bytes
// under every rule that fits them.
import { useState } from 'react'
import { parseBytes, readings, toBits, toHex } from './bits.js'
import Bits, { worthsOf } from './figures/Bits.jsx'
import { Chips } from './figures/bitFigures.jsx'
import { TakeApart } from './figures/textFigures.jsx'

const EXAMPLES = [['E9', 'one byte'], ['C3 A9', 'two bytes'], ['68 69', 'two more'], ['1E 90 FF', 'three'], ['F0 9F 98 80', 'four']]

function ReadBytes() {
  const [text, setText] = useState('C3 A9')
  const [base, setBase] = useState(16)
  const bytes = parseBytes(text, base)
  const change = next => { setBase(next); if (bytes) setText(bytes.map(b => next === 16 ? toHex(b) : b).join(' ')) }
  return <section className="bb-card">
    <h2>Read the same bytes under different rules</h2>
    <p>Type one to four bytes. Nothing about them changes from row to row. Only the agreement does.</p>
    <div className="bb-row"><label className="bb-field"><span>Bytes</span><input className="wide" value={text} spellCheck={false} onChange={e => setText(e.target.value)} /></label><Chips label="Typed in" options={[{ value: 16, text: 'hex' }, { value: 10, text: 'decimal' }]} value={base} onChange={change} /></div>
    <div className="bb-chips"><span>Try</span>{EXAMPLES.map(([hex, name]) => <button key={hex} type="button" onClick={() => { setBase(16); setText(hex) }}>{hex} <small>{name}</small></button>)}</div>
    {bytes ? <>
      <div className="bb-slots">{bytes.map((b, i) => <div key={i}><Bits bits={toBits(b, 8)} under={worthsOf(8)} label={`Byte ${i + 1}`} /><strong>{b}</strong><span>in hex {toHex(b)}</span></div>)}</div>
      <table className="bb-readings"><thead><tr><th>If you agree that it is…</th><th>it says</th><th>because</th></tr></thead>
        <tbody>{readings(bytes).map(r => <tr key={r.rule}><th scope="row">{r.rule}</th><td>{r.colour && <i style={{ background: r.colour }} aria-hidden="true" />}{r.value}</td><td>{r.how}</td></tr>)}</tbody></table>
    </> : <p className="bb-no" role="status">{base === 16 ? 'Type one to four bytes in hex, with a space between them, such as C3 A9.' : 'Type one to four numbers from 0 to 255, with a space between them.'}</p>}
  </section>
}

export default function Inspector({ character }) {
  return <article className="bb-page">
    <header><p className="bb-eyebrow">Look anything up</p><h1>What does this bit stand for?</h1><p>Bring a character or some bytes from a lesson, a file or an error message, and follow them all the way down.</p></header>
    <section className="bb-card"><h2>Take a character apart</h2><TakeApart key={character} character={character} /></section>
    <ReadBytes />
  </article>
}
