// The figures of the part on files: byte order, three ways to lay out a list, a file to recognise, Base64,
// and a text read in pieces.
import { useState } from 'react'
import { toHex, utf8 } from '../bits.js'
import { ALPHABET, fromBytes, KINDS, LAYOUTS, MYSTERIES, readInPieces, sixes, toBytes } from '../files.js'
import Bits from './Bits.jsx'
import { Chips, NumberBox } from './bitFigures.jsx'

const ORDERS = [{ value: 'big', text: 'big part first' }, { value: 'little', text: 'small part first' }]
const show = byte => byte > 32 && byte < 127 ? String.fromCharCode(byte) : '·'

/** A row of bytes, each with a small caption. `cells`: [{ byte, small, role }]. */
export function ByteRow({ cells, label }) {
  return <div className="bb-stream still" role="group" aria-label={label}>{cells.map((c, i) => <span key={i} className={c.role ?? ''}><small>{c.small}</small>{c.byte}</span>)}</div>
}

export function ByteOrder({ number: first = 1000 }) {
  const [number, setNumber] = useState(first)
  const [writer, setWriter] = useState('big')
  const [reader, setReader] = useState('little')
  const bytes = toBytes(number, 4, writer), got = fromBytes(bytes, reader)
  const worth = i => { const p = reader === 'big' ? 3 - i : i; return ['× 1', '× 256', '× 65,536', '× 16,777,216'][p] }
  return <>
    <div className="bb-row"><NumberBox label="The writer has" value={number} high={4294967295} onChange={setNumber} /><Chips label="Writes" options={ORDERS} value={writer} onChange={setWriter} /></div>
    <p className="bb-quiet">In the file, with what the reader takes each byte to be worth:</p>
    <ByteRow label="The four bytes in the file" cells={bytes.map((byte, i) => ({ byte, small: worth(i), role: byte ? 'right' : '' }))} />
    <Chips label="Reads" options={ORDERS} value={reader} onChange={setReader} />
    <p className="bb-say" role="status">The reader gets <strong>{got.toLocaleString('en')}</strong>. {got === number ? (writer === reader ? 'They agree, so it is the same number.' : 'They don\'t agree, but this number reads the same both ways.') : 'Every byte arrived undamaged, and the number is wrong: they don\'t agree on the order.'}</p>
  </>
}

export function Layout({ names: first = 'Ana;Zoë;Lee, Jr' }) {
  const [text, setText] = useState(first)
  const [way, setWay] = useState('a comma between')
  const names = text.split(';').map(n => n.trim()).filter(Boolean).slice(0, 5).map(n => n.slice(0, 20))
  const parts = LAYOUTS[way].write(names), got = LAYOUTS[way].read(parts.flatMap(p => p.bytes)), same = got.join(';') === names.join(';')
  return <>
    <div className="bb-row"><label className="bb-field"><span>Names, with ; between</span><input className="wide" value={text} maxLength={60} onChange={e => setText(e.target.value)} /></label></div>
    <Chips label="Lay them out with" options={Object.keys(LAYOUTS)} value={way} onChange={setWay} />
    <ByteRow label="The bytes in the file" cells={parts.flatMap(p => p.bytes.map(byte => ({ byte, small: p.role === 'label' ? (byte === 44 ? ',' : 'length') : byte ? show(byte) : 'filler', role: p.role })))} />
    <p className="bb-say" role="status">The reader finds {got.length} {got.length === 1 ? 'name' : 'names'}: {got.map((n, i) => <span key={i}>{i ? ' | ' : ''}<strong>{n}</strong></span>)}. {same ? 'Right.' : <span className="bb-wrongly">That isn't what was written.</span>}</p>
    <p className="bb-quiet">{LAYOUTS[way].about}</p>
  </>
}

export function Mystery() {
  const [at, setAt] = useState(0)
  const [tried, setTried] = useState([])
  const file = MYSTERIES[at], found = tried.includes(file.kind)
  const wrong = tried.filter(t => t !== file.kind).at(-1)
  return <>
    <div className="bb-row"><Chips label="File" options={MYSTERIES.map((_, i) => ({ value: i, text: `unknown-${i + 1}` }))} value={at} onChange={i => { setAt(i); setTried([]) }} /></div>
    <div className="bb-dump" role="group" aria-label="The first 24 bytes, in hex and as characters">{[0, 8, 16].map(from => <div key={from}><small>{from}</small><code>{file.bytes.slice(from, from + 8).map(toHex).join(' ')}</code><code>{file.bytes.slice(from, from + 8).map(show).join('')}</code></div>)}</div>
    <Chips label="It is a" options={KINDS} value={found ? file.kind : undefined} onChange={k => setTried([...tried, k])} />
    <p className="bb-say" role="status">{found ? <><strong>Yes, a {file.kind}.</strong> {file.reads}</> : wrong ? `Not a ${wrong}. Look at the first bytes, and at the characters on the right.` : 'What is it? The left column counts the bytes from 0.'}</p>
  </>
}

export function Sixes({ text: first = 'Hi!' }) {
  const [text, setText] = useState(first)
  const [picked, setPicked] = useState(0)
  const bytes = utf8(text).slice(0, 3), { bits, slots, text: out } = sixes(bytes)
  const at = Math.min(picked, slots.length - 1), value = parseInt(slots[at] ?? '0', 2)
  return <>
    <div className="bb-row"><label className="bb-field"><span>Up to three bytes</span><input value={text} maxLength={3} onChange={e => setText(e.target.value)} /></label><Chips label="Try" options={['Hi!', 'Hi', 'H']} value={text} onChange={setText} /></div>
    {bytes.length > 0 && <>
      <div className="bb-slots bb-tight">{bytes.map((b, i) => <div key={i}><Bits bits={bits.slice(i * 8, i * 8 + 8)} label={`Byte ${b}`} /><span>byte {b}</span></div>)}</div>
      <p className="bb-quiet">The same bits, cut every six:</p>
      <div className="bb-slots bb-tight">{slots.map((s, i) => <div key={i}><Bits bits={s} tones={Array(6).fill(i === at ? 'label' : 'right').map((t, k) => i * 6 + k < bits.length ? t : '')} label={`Slot ${i + 1}`} /><button type="button" aria-pressed={i === at} onClick={() => setPicked(i)}>{parseInt(s, 2)} → {ALPHABET[parseInt(s, 2)]}</button></div>)}</div>
      <p className="bb-say" role="status">Slot {at + 1} is {value}. {value < 26 ? `0 to 25 are the capitals, so ${value} is ${ALPHABET[value]}.` : value < 52 ? `26 to 51 are the small letters: ${value} − 26 = ${value - 26}, counted from a = 0, is ${ALPHABET[value]}.` : value < 62 ? `52 to 61 are the digits: ${value} − 52 = ${ALPHABET[value]}.` : `62 is + and 63 is /.`} The whole text: <strong>{out}</strong>{out.includes('=') ? '. The grey zeros only fill up the last slot, and each = says that one byte is missing.' : ''}</p>
    </>}
  </>
}

export function Pieces({ text: first = 'né 5€!', size: start = 2 }) {
  const [text, setText] = useState(first)
  const [size, setSize] = useState(start)
  const [keep, setKeep] = useState(false)
  const bytes = utf8(text), steps = readInPieces(bytes, size, keep), got = steps.map(s => s.text).join('')
  return <>
    <div className="bb-row"><label className="bb-field"><span>Text</span><input className="wide" value={text} maxLength={12} onChange={e => setText(e.target.value)} /></label><NumberBox label="Bytes in a piece" value={size} low={1} high={8} onChange={setSize} /></div>
    <Chips label="The start of a character that is cut in half is" options={[{ value: false, text: 'decoded at once' }, { value: true, text: 'kept for the next piece' }]} value={keep} onChange={setKeep} />
    <div className="bb-scroll"><table className="bb-readings"><thead><tr><th>Read</th><th>Bytes</th><th>Text it gives</th><th>Kept back</th></tr></thead><tbody>{steps.map((s, i) => <tr key={i}><td>{i + 1}</td><td><code>{s.piece.join(' ')}</code></td><td>{s.text ? <code>{s.text}</code> : 'nothing yet'}</td><td>{s.left.length ? <code>{s.left.join(' ')}</code> : '–'}</td></tr>)}</tbody></table></div>
    <p className="bb-say" role="status">Together: <strong>{got}</strong>. {got === text ? 'Nothing is lost.' : 'A � is a byte that made no sense on its own.'}</p>
  </>
}
