// The figures of the Text part: the ASCII list, a stream of labelled bytes, one character taken apart,
// and text read by the wrong rule.
import { useState } from 'react'
import { explainBit, labelMeaning, labelOf, readLatin1, readUtf8, showByteAscii, takeApart, toBits, toHex, utf8 } from '../bits.js'
import Bits, { worthsOf } from './Bits.jsx'
import { Chips } from './bitFigures.jsx'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export function Ascii({ value: first = 104 }) {
  const [value, setValue] = useState(first)
  const [before, setBefore] = useState(null)
  const pick = next => { if (next !== value) { setBefore(value); setValue(next) } }
  const bits = toBits(value, 7), row = value & 31, column = value >> 5
  const changed = before === null ? [] : [...bits].map((b, i) => b !== toBits(before, 7)[i])
  const name = n => showByteAscii(n)
  return <>
    <div className="bb-ascii" role="group" aria-label="The ASCII list, in four columns of 32">{Array.from({ length: 32 }, (_, r) => Array.from({ length: 4 }, (_, c) => {
      const n = c * 32 + r, long = name(n).length > 1
      return <button key={n} type="button" aria-pressed={n === value} aria-label={`${n}: ${name(n)}`} className={long ? 'long' : ''} title={name(n)} onClick={() => pick(n)}><small>{n}</small>{long ? (n === 32 ? 'space' : n === 10 ? 'new line' : n === 9 ? 'tab' : '·') : name(n)}</button>
    }))}</div>
    <Bits bits={bits} tones={[...bits].map((_, i) => i < 2 ? 'left' : 'right')} under={worthsOf(7)} cut={2} label={`${value} in seven bits`} />
    <p className="bb-say" role="status"><strong>{name(value)}</strong> is number {value}: column {column}, row {row}.{changed.some(Boolean) && <> From {name(before)} ({before}), {plural(changed.filter(Boolean).length, 'bit')} changed: worth {worthsOf(7).filter((_, i) => changed[i]).join(', ')}.</>}</p>
  </>
}

export function Stream({ text: first = 'né 5€!' }) {
  const [text, setText] = useState(first)
  const [at, setAt] = useState(1)
  const [dropped, setDropped] = useState(false)
  const bytes = utf8(text), here = Math.min(at, bytes.length - 1), byte = bytes[here] ?? 0, label = labelOf(byte)
  const next = bytes.findIndex((b, i) => i >= here && labelOf(b) !== '10')
  const drop = () => { let to = here; while (bytes.length > 1 && to === here) to = Math.floor(Math.random() * bytes.length); setAt(to); setDropped(true) }
  return <>
    <div className="bb-row"><label className="bb-field"><span>Text</span><input value={text} maxLength={8} onChange={e => { setText(e.target.value); setAt(0); setDropped(false) }} /></label><button type="button" onClick={drop} disabled={bytes.length < 2}>Drop in at a random byte</button></div>
    {bytes.length === 0 ? <p className="bb-say">Type something to see its bytes.</p> : <>
      <div className="bb-stream">{bytes.map((b, i) => { const l = labelOf(b); return <button key={i} type="button" aria-pressed={i === here} aria-label={`Byte ${i + 1}: ${b}`} onClick={() => { setAt(i); setDropped(false) }}><span className="bb-tag">{l}</span><span>{toBits(b, 8).slice(l.length)}</span><small>{b}</small></button> })}</div>
      <p className="bb-say" role="status">Byte {here + 1} is <code>{toBits(byte, 8)}</code>. Its label is <strong className="bb-tag">{label}</strong>: {labelMeaning(label)}.{dropped && (label === '10' ? next < 0 ? ' No later character starts in this text, so the reader stops here.' : ` You landed inside a character. Skip to the next byte that doesn't start with 10: byte ${next + 1}.` : ' You landed at the start of a character, so reading can begin here.')}</p>
    </>}
  </>
}

/** One character on every level: the list, the number, the slots, the bytes. Any bit can be asked what it stands for. */
export function TakeApart({ character: first = 'é', onCharacter }) {
  const [character, setCharacter] = useState(first)
  const [picked, setPicked] = useState(null)
  const choose = text => { const last = [...text].at(-1); if (!last) return; setCharacter(last); setPicked(null); onCharacter?.(last) }
  const parts = takeApart(character)
  const n = parts.bytes.length
  const told = picked && explainBit(parts, picked[0], picked[1])
  return <div className="bb-apart">
    <div className="bb-row"><label className="bb-field"><span>Character</span><input value={character} onChange={e => choose(e.target.value)} onFocus={e => e.target.select()} /></label>
      <Chips label="Try" options={['h', 'é', 'Σ', '€', '😀']} value={character} onChange={choose} /></div>
    <ol>
      <li><h4>The character</h4><p className="bb-big">{showByteAscii(parts.number) ?? character}</p><p>What a person means. It isn't in the file.</p></li>
      <li><h4>Its number</h4><p className="bb-big">{parts.number.toLocaleString('en')}</p><p>Its line on Unicode, the list everybody agreed on.</p></li>
      <li><h4>The number, cut into {plural(n, 'slot')}</h4>
        <div className="bb-slots">{parts.bytes.map((b, i) => <div key={i}><Bits bits={b.data} tones={Array(b.data.length).fill(i === n - 1 ? 'right' : 'left')} /><strong>{b.slot}</strong><span>{b.worth === 1 ? (n === 1 ? 'the whole number' : 'left over') : `${b.slot === 1 ? 'group' : 'groups'} of ${b.worth.toLocaleString('en')}`}</span></div>)}</div>
        <p>{parts.bytes.map(b => b.worth === 1 ? b.slot : `${b.slot} × ${b.worth.toLocaleString('en')}`).join(' + ')} = {parts.number.toLocaleString('en')}</p></li>
      <li><h4>The {plural(n, 'byte')} in the file</h4>
        <div className="bb-slots">{parts.bytes.map((b, i) => <div key={i}><Bits bits={b.label + b.data} tones={Array.from({ length: 8 }, (_, k) => k < b.label.length ? 'label' : i === n - 1 ? 'right' : 'left')} under={worthsOf(8)} onPick={k => setPicked([i, k])} picked={picked?.[0] === i ? picked[1] : -1} label={`Byte ${i + 1}`} /><strong>{b.value}</strong><span>in hex {b.hex}</span></div>)}</div>
        <p className="bb-say" role="status">{told ? <><strong>{told.role === 'label' ? 'Label.' : 'Part of the number.'}</strong> {told.text}</> : 'Click any bit to ask what it stands for.'}</p></li>
    </ol>
  </div>
}

const RULES = [{ value: 'utf-8', text: 'UTF-8' }, { value: 'latin-1', text: 'Latin-1' }]
export function Garble({ text: first = 'café', written: w = 'utf-8', read: r = 'latin-1' }) {
  const [text, setText] = useState(first)
  const [written, setWritten] = useState(w)
  const [read, setRead] = useState(r)
  const lost = written === 'latin-1' ? [...text].filter(c => c.codePointAt(0) > 255) : []
  const bytes = lost.length ? [] : written === 'utf-8' ? utf8(text) : [...text].map(c => c.codePointAt(0))
  const shown = read === 'utf-8' ? readUtf8(bytes) : readLatin1(bytes)
  return <>
    <div className="bb-row"><label className="bb-field"><span>Text</span><input value={text} maxLength={14} onChange={e => setText(e.target.value)} /></label><Chips label="Written as" options={RULES} value={written} onChange={setWritten} /><Chips label="Read as" options={RULES} value={read} onChange={setRead} /></div>
    {lost.length ? <p className="bb-say" role="status">Latin-1 has only 256 characters, and {lost[0]} isn't one of them, so this text can't be written that way.</p> : <>
      <div className="bb-stream still" aria-label="Bytes in the file">{bytes.map((b, i) => <span key={i}><b>{b}</b><small>{toHex(b)}</small></span>)}</div>
      <p className="bb-big" role="status">{shown || ' '}</p>
      <p className="bb-say">{shown === text ? (written === read ? 'The reader used the same rule as the writer.' : 'Different rules, but for these bytes they agree. Only plain ASCII characters are safe like this.') : shown.includes('\uFFFD') ? 'The labels don\'t fit together, so the reader shows � where it can\'t go on.' : 'No error, and the wrong text. Every byte became a character of its own.'}</p>
    </>}
  </>
}
