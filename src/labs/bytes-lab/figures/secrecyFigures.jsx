// The figures of the part on secrecy: XOR on one letter and on a message, breaking a short key, packing
// before or after scrambling, and a message changed by somebody who can't read it.
import { useEffect, useState } from 'react'
import { toHex, utf8 } from '../bits.js'
import { deflated } from '../lossless.js'
import { allKeys, LETTER, looksLikeText, noise, sameAfter, scramble } from '../secrecy.js'
import Bits from './Bits.jsx'
import { Chips, NumberBox } from './bitFigures.jsx'

const eight = n => n.toString(2).padStart(8, '0')
const shown = bytes => bytes.map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '·').join('')

export function XorTwice() {
  const [letter, setLetter] = useState('A')
  const [key, setKey] = useState(0b00110101)
  const n = utf8(letter || 'A')[0], hidden = n ^ key, back = hidden ^ key
  const row = (label, value, say, pick) => <><span>{label}</span><Bits bits={eight(value)} label={label} onPick={pick} /><em>{say}</em></>
  return <>
    <div className="bb-row"><label className="bb-field"><span>Letter</span><input value={letter} maxLength={1} onChange={e => /^[ -~]?$/.test(e.target.value) && setLetter(e.target.value)} /></label></div>
    <div className="bb-register">
      {row('The letter', n, `${letter || 'A'} = ${n}`)}
      {row('The key', key, `${key}. Click a bit to change it`, i => setKey(key ^ 128 >> i))}
      <strong>Hidden (XOR)</strong><Bits bits={eight(hidden)} label="The hidden byte" /><em>{hidden}. {hidden >= 32 && hidden < 127 ? `As a character: ${String.fromCharCode(hidden)}` : 'Not a character you can print'}</em>
      {row('The key again', key, 'the same key')}
      <strong>XOR again</strong><Bits bits={eight(back)} label="The letter again" /><em>{back} = {String.fromCharCode(back)}</em>
    </div>
    <p className="bb-say" role="status">Where the key has a 1, the bit is flipped, and then flipped back. Where it has a 0, nothing happens, twice.</p>
  </>
}

export function ScrambleText({ text: first = 'Meet me at ten', keyText = 'BIRD' }) {
  const [text, setText] = useState(first)
  const [key, setKey] = useState(keyText)
  const [tried, setTried] = useState(keyText)
  const bytes = utf8(text), k = utf8(key), hidden = scramble(bytes, k)
  return <>
    <div className="bb-row"><label className="bb-field"><span>Message</span><input className="wide" value={text} maxLength={22} onChange={e => setText(e.target.value)} /></label><label className="bb-field"><span>Key</span><input value={key} maxLength={10} onChange={e => { setKey(e.target.value); setTried(e.target.value) }} /></label></div>
    <div className="bb-stream still" role="group" aria-label="Each byte of the message with its key byte and the result">{bytes.map((b, i) => <span key={i} className={k.length && Math.floor(i / k.length) % 2 ? 'label' : 'right'}><small>{b === 32 ? '␣' : shown([b])}</small><small>{k.length ? shown([k[i % k.length]]) : '–'}</small>{toHex(hidden[i])}</span>)}</div>
    <p className="bb-quiet">Above, the message. Under it the key, which begins again and again. Then the hidden byte, in hex.</p>
    <div className="bb-row"><label className="bb-field"><span>Open it with the key</span><input value={tried} maxLength={10} onChange={e => setTried(e.target.value)} /></label></div>
    <p className="bb-say" role="status">It gives <code>{shown(scramble(hidden, utf8(tried)))}</code> {!key || tried === key ? '' : 'Where a letter of the key is right, the letters it covers are right too.'}</p>
  </>
}

const NOTE = 'The money is under the third stone on the right.'
export function TryKeys() {
  const [key, setKey] = useState(0)
  const [all, setAll] = useState(false)
  const hidden = scramble(utf8(NOTE), [87]), ranked = allKeys(hidden)
  const line = (k, score) => <tr key={k}><td>{k}</td><td>{score}</td><td><code>{shown(scramble(hidden, [k]))}</code></td></tr>
  return <>
    <p className="bb-quiet">Somebody hid a note with a key of <strong>one byte</strong>. You don't know which.</p>
    <div className="bb-row"><NumberBox label="Try the key" value={key} high={255} onChange={setKey} /><button type="button" className="bb-add" onClick={() => setAll(true)}>Try all 256 and count</button></div>
    <p className="bb-say" role="status">Key {key} gives <code>{shown(scramble(hidden, [key]))}</code> with {looksLikeText(scramble(hidden, [key]))} common characters.</p>
    {all && <div className="bb-scroll"><table className="bb-readings"><thead><tr><th>Key</th><th>Common characters</th><th>It gives</th></tr></thead><tbody>{ranked.slice(0, 5).map(r => line(r.key, r.score))}</tbody></table></div>}
  </>
}

export function KeyLength() {
  const [key, setKey] = useState('NIGHT')
  const hidden = scramble(utf8(LETTER), utf8(key)), shares = Array.from({ length: 16 }, (_, i) => sameAfter(hidden, i + 1)), top = Math.max(...shares)
  return <>
    <div className="bb-row"><label className="bb-field"><span>Key (cover it, and guess its length from the bars)</span><input value={key} maxLength={10} onChange={e => setKey(e.target.value)} /></label></div>
    <div className="bb-columns" role="img" aria-label={`Share of equal bytes: ${shares.map((s, i) => `${i + 1} apart ${(s * 100).toFixed(1)} percent`).join(', ')}`}>{shares.map((s, i) => <span key={i} className={s > top * 0.7 ? 'high' : ''}><small>{(s * 100).toFixed(0)}%</small><i style={{ height: `${s / top * 90}px` }} /><b>{i + 1}</b></span>)}</div>
    <p className="bb-quiet">Compare each hidden byte with the one 1 further on, 2 further on, and so on. How often are the two the same?</p>
    <p className="bb-say" role="status">{key.length ? <>The hidden letter has {hidden.length} bytes. The tall bars are the multiples of <strong>{key.length}</strong>, the length of the key.{key.length < 2 ? ' With one byte as the key, every distance is a multiple.' : ''}</> : 'Without a key nothing is hidden, and every distance gives about the same share.'}</p>
  </>
}

export function PackOrder() {
  const [text, setText] = useState(LETTER.slice(0, 360))
  const [kind, setKind] = useState('as long as the message')
  const [sizes, setSizes] = useState(null)
  useEffect(() => {
    let current = true
    const bytes = utf8(text), hide = b => scramble(b, kind === 'BIRD, again and again' ? utf8('BIRD') : noise(b.length || 1))
    Promise.all([deflated(bytes), deflated(hide(bytes))]).then(([packed, late]) => { if (current) setSizes([['Not packed', bytes.length], ['Pack, then scramble', hide(packed).length], ['Scramble, then pack', late.length]]) })
    return () => { current = false }
  }, [text, kind])
  const most = Math.max(1, ...(sizes ?? []).map(s => s[1]))
  return <>
    <label className="bb-field bb-tall"><span>Text</span><textarea value={text} rows={3} maxLength={800} onChange={e => setText(e.target.value)} /></label>
    <Chips label="The key" options={['as long as the message', 'BIRD, again and again']} value={kind} onChange={setKind} />
    <div className="bb-order" role="status">{sizes?.map(([name, size]) => <div key={name}><span>{name}</span><i><b style={{ width: `${size / most * 100}%` }} /></i><strong>{size} bytes</strong></div>)}</div>
  </>
}

export function Tamper() {
  const [flips, setFlips] = useState(Array(6).fill(0))
  const [guard, setGuard] = useState(false)
  const message = utf8('PAY 10'), key = noise(6, 77), hidden = scramble(message, key).map((b, i) => b ^ flips[i]), changed = flips.some(Boolean)
  const flip = (i, bit) => setFlips(flips.map((f, k) => k === i ? f ^ bit : f))
  return <>
    <p className="bb-quiet">The hidden message on its way. You are a stranger, and you don't have the key. Click a bit to flip it.</p>
    <div className="bb-tamper">{hidden.map((b, i) => <div key={i}><small>byte {i + 1}</small>{Array.from({ length: 8 }, (_, k) => 128 >> k).map(bit => <button key={bit} type="button" className={flips[i] & bit ? 'hit' : ''} aria-label={`Byte ${i + 1}, worth ${bit}, ${b & bit ? 'on' : 'off'}`} onClick={() => flip(i, bit)}>{b & bit ? 1 : 0}</button>)}</div>)}</div>
    <div className="bb-row"><button type="button" onClick={() => setFlips([0, 0, 0, 0, 8, 0])}>Flip the 8 in byte 5</button><button type="button" onClick={() => setFlips(Array(6).fill(0))} disabled={!changed}>As it was sent</button></div>
    <Chips label="It is sent" options={[{ text: 'without a check', value: false }, { text: 'with a check that needs the key', value: true }]} value={guard} onChange={setGuard} />
    <p className="bb-say" role="status">{guard && changed ? <>The receiver's program says: <strong className="bb-ok-text">the check doesn't fit, so I don't open it.</strong></> : <>The receiver opens it with the key and reads <code>{shown(scramble(hidden, key))}</code>{changed ? <strong className="bb-wrongly"> Nothing tells them that it was changed.</strong> : ''}</>}</p>
  </>
}
