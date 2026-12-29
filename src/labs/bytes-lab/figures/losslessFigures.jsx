// The figures of the part on lossless compression: runs, more long files than short ones, surprise,
// Huffman's joins, pointing back, a guessed picture, and what packing does to different data.
import { useEffect, useMemo, useState } from 'react'
import { utf8 } from '../bits.js'
import { layOut } from '../pictures.js'
import { countOf, deflated, entropy, entropyAfter, errorsOf, filesOf, GUESSES, huffman, pointBack, runs, shorterThan, SKY, surprise } from '../lossless.js'
import { Chips, NumberBox } from './bitFigures.jsx'
import Pixels from './Pixels.jsx'
import { Stepper } from './solvingFigures.jsx'

const nice = (n, digits = 2) => n.toLocaleString('en', { maximumFractionDigits: digits })
const seen = c => c === ' ' ? '␣' : c === '\n' ? '↵' : c

const SMALL = ['0000000000000000', '0000001111000000', '0000111111110000', '0001111111111000', '0001111111111000', '0000111111110000', '0000001111000000', '0000000000000000'].join('')
const CHECKS = Array.from({ length: 128 }, (_, i) => (i + Math.floor(i / 16)) % 2).join('')
export function Runs({ start = 'AAAABBBCCD' }) {
  const [what, setWhat] = useState('text')
  const [text, setText] = useState(start)
  const items = [...(what === 'text' ? text : what === 'a disc' ? SMALL : CHECKS)], found = runs(items)
  return <>
    <div className="bb-row"><Chips label="Data" options={['text', 'a disc', 'a fine chess board']} value={what} onChange={setWhat} />{what === 'text' && <label className="bb-field"><span>Text</span><input className="wide" value={text} maxLength={40} onChange={e => setText(e.target.value)} /></label>}</div>
    {what !== 'text' && <Pixels rows={layOut(items, 16).map(r => r.map(v => v === '1' ? 255 : 30))} size={224} label={what} />}
    <div className="bb-stream still">{found.slice(0, 36).map((r, i) => <span key={i} className={r.count > 1 ? 'right' : ''}>{r.count} × {seen(r.item)}</span>)}{found.length > 36 && <em>and {found.length - 36} more</em>}</div>
    <p className="bb-say" role="status">{items.length} {what === 'text' ? 'characters' : 'dots'}, one byte each: <strong>{items.length}</strong> bytes. {found.length} runs of 2 bytes: <strong>{found.length * 2}</strong> bytes. {found.length * 2 < items.length ? `That is ${nice(items.length / (found.length * 2), 1)} times smaller.` : found.length * 2 === items.length ? 'Nothing gained.' : 'It got bigger!'}</p>
  </>
}

export function MoreLong({ bits: first = 3 }) {
  const [bits, setBits] = useState(first)
  const long = filesOf(bits), short = shorterThan(bits)
  return <>
    <Chips label="Files of exactly" options={[1, 2, 3, 4].map(v => ({ value: v, text: `${v} ${v === 1 ? 'bit' : 'bits'}` }))} value={bits} onChange={setBits} />
    <div className="bb-pairs">{long.map((f, i) => <div key={f} className={i < short.length ? '' : 'left-out'}><code>{f}</code><span aria-hidden="true">→</span><code>{i < short.length ? short[i] || 'empty' : 'nothing left'}</code></div>)}</div>
    <p className="bb-say" role="status">There are <strong>{long.length}</strong> files of {bits} {bits === 1 ? 'bit' : 'bits'}, and <strong>{short.length}</strong> shorter {short.length === 1 ? 'one' : 'ones'}, with the empty file. However you pair them, at least one finds no shorter file that isn't taken.</p>
  </>
}

const TEXTS = { 'the lesson\'s': 'AAAABBCD', English: 'the cat sat on the mat and looked at the rat', 'all the same': 'AAAAAAAAAAAA', 'by turns': 'abababababababab' }
export function Surprise() {
  const [text, setText] = useState(TEXTS['the lesson\'s'])
  const items = [...text], counts = countOf(items), each = items.length ? entropy(items) : 0
  return <>
    <Chips label="Try" options={Object.keys(TEXTS)} value={Object.keys(TEXTS).find(k => TEXTS[k] === text)} onChange={k => setText(TEXTS[k])} />
    <div className="bb-row"><label className="bb-field"><span>Text</span><input className="wide" value={text} maxLength={60} onChange={e => setText(e.target.value)} /></label></div>
    {items.length > 0 && <>
      <div className="bb-scroll bb-short"><table className="bb-readings"><thead><tr><th>Character</th><th>How often</th><th>One in</th><th>Bits each time</th><th>Bits in all</th></tr></thead><tbody>{counts.map(({ item, count }) => <tr key={item}><td><code>{seen(item)}</code></td><td>{count}</td><td>{nice(items.length / count)}</td><td>{nice(surprise(count, items.length))}</td><td>{nice(count * surprise(count, items.length))}</td></tr>)}</tbody></table></div>
      <p className="bb-say" role="status">On average <strong>{nice(each)}</strong> bits for a character, and <strong>{nice(each * items.length, 1)}</strong> bits for all {items.length}. With 8 bits each it is {items.length * 8}.</p>
      <p className="bb-quiet">If the reader also uses the character before to guess the next: {nice(entropyAfter(items))} bits on average. (For a short text that is too good to be true. The table of guesses would have to be sent as well.)</p>
    </>}
  </>
}

export function Joining({ text: first = 'AAAAAAAABBBCCD' }) {
  const [text, setText] = useState(first)
  const [at, setAt] = useState(0)
  const items = [...text].slice(0, 40), { joins, codes, bits } = useMemo(() => items.length ? huffman(items) : { joins: [], codes: new Map(), bits: 0 }, [text])   // eslint-disable-line react-hooks/exhaustive-deps
  const i = Math.min(at, joins.length - 1), join = joins[i], last = i === joins.length - 1
  return <>
    <div className="bb-row"><label className="bb-field"><span>Text</span><input className="wide" value={text} maxLength={40} onChange={e => { setText(e.target.value); setAt(0) }} /></label></div>
    {join && <>
      <div className="bb-groups">{join.groups.map(g => <div key={g.members.join('')} className={join.joined?.join('') === g.members.join('') ? 'on' : ''}><strong>{g.count}</strong>{g.members.map(m => <span key={m}><b>{seen(m)}</b><code>{(last ? codes : join.codes).get(m) || '–'}</code></span>)}</div>)}</div>
      <p className="bb-say" role="status">{join.says}{last ? ` One group is left, so the codes are ready: ${bits} bits for the text, and ${items.length * 8} with 8 bits each.` : ''}</p>
      <Stepper at={i} count={joins.length} onChange={setAt} />
      {last && <p className="bb-coded" aria-label="The text in its codes">{items.map((c, k) => <span key={k}><small>{seen(c)}</small>{codes.get(c)}</span>)}</p>}
    </>}
  </>
}

const REPEATS = { 'a rhyme': 'the cat sat on the mat. the cat sat on the hat.', 'by turns': 'abababababab', 'no repeats': 'quick brown fx' }
export function PointBack() {
  const [text, setText] = useState(REPEATS['a rhyme'])
  const [at, setAt] = useState(0)
  const items = useMemo(() => pointBack(text), [text]), i = Math.min(at, items.length - 1), it = items[i]
  return <>
    <Chips label="Try" options={Object.keys(REPEATS)} value={Object.keys(REPEATS).find(k => REPEATS[k] === text)} onChange={k => { setText(REPEATS[k]); setAt(0) }} />
    <div className="bb-row"><label className="bb-field"><span>Text</span><input className="wide" value={text} maxLength={60} onChange={e => { setText(e.target.value); setAt(0) }} /></label></div>
    {it && <>
      <p className="bb-tape bb-long" aria-hidden="true">{[...text].map((c, k) => { const from = it.at - it.back; return <span key={k} className={`${k >= from && k < from + it.length && it.length ? 'from' : ''} ${k >= it.at && k < it.at + it.length ? 'copy' : ''} ${k === it.at + it.length ? 'at' : ''} ${k > it.at + it.length ? 'past' : ''}`}>{c}</span> })}</p>
      <p className="bb-say" role="status"><strong>({it.back}, {it.length}, "{seen(it.next)}")</strong> {it.length ? <>Go back {it.back}, copy {it.length}, then add "{seen(it.next)}".{it.length > it.back ? ' More is copied than there is to copy! It works, because each copied character is there for the next one.' : ''}</> : <>"{seen(it.next)}" hasn't been seen before, so it is written as it is.</>}</p>
      <Stepper at={i} count={items.length} onChange={setAt} label="Item" />
      <p className="bb-quiet">{text.length} characters become {items.length} items. With one byte for each of the three parts that is {items.length * 3} bytes{items.length * 3 < text.length ? '.' : ', which isn\'t smaller. A longer text has more to point back at.'}</p>
    </>}
  </>
}

export function Guess() {
  const [guess, setGuess] = useState('like the left one')
  const [[x, y], setAt] = useState([20, 12])
  const errors = useMemo(() => errorsOf(SKY, guess), [guess])
  const shown = useMemo(() => guess === 'no guess' ? errors : errors.map(r => r.map(v => Math.max(0, Math.min(255, 128 + 6 * (v > 127 ? v - 256 : v))))), [errors, guess])
  const g = GUESSES[guess](SKY, x, y), e = SKY[y][x] - g
  return <>
    <Chips label="Guess that a dot is" options={Object.keys(GUESSES)} value={guess} onChange={setGuess} />
    <div className="bb-pair"><figure><Pixels rows={SKY} size={228} picked={[x, y]} onPick={(a, b) => setAt([a, b])} label="The picture" /><figcaption>the picture: click a dot</figcaption></figure>
      <figure><Pixels rows={shown} size={228} picked={[x, y]} label="How far off each guess is" /><figcaption>{guess === 'no guess' ? 'what is stored: the same' : 'what is stored: how far off (grey is 0)'}</figcaption></figure></div>
    <div className="bb-row"><NumberBox label="Column" value={x} high={47} onChange={v => setAt([v, y])} /><NumberBox label="Row" value={y} high={47} onChange={v => setAt([x, v])} /></div>
    <p className="bb-say" role="status">The dot is {SKY[y][x]}. The guess is {g}, so {String(e).replace('-', '−')} is stored. {countOf(errors.flat()).length} different values are stored in all, and they need at least <strong>{nice(entropy(errors.flat()))}</strong> bits a dot on average.</p>
  </>
}

const scramble = Array.from({ length: 2304 }, (_, i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return Math.floor((s - Math.floor(s)) * 256) })
const SOURCES = {
  'a text that repeats': () => utf8('the cat sat on the mat. '.repeat(96)),
  'ordinary text': () => utf8('A computer keeps nothing but bits. What they stand for is decided by whoever reads them, and a reader who follows another rule gets another meaning from the same bits. So a file begins with a few bytes that say what it is, how long it is, and how the rest should be read. Without them the letters are still there, but nobody can tell where one ends and the next begins. '.repeat(1)),
  'a soft picture': () => SKY.flat(),
  'the errors of guessing it': () => errorsOf(SKY, 'like the left one').flat(),
  'pure noise': () => scramble,
}
export function Squeeze() {
  const [name, setName] = useState('a text that repeats')
  const bytes = useMemo(() => SOURCES[name](), [name])
  const [packed, setPacked] = useState(null)
  useEffect(() => {
    let live = true
    setPacked(null)
    deflated(bytes).then(async once => { const twice = await deflated(once); if (live) setPacked([once.length, twice.length]) }).catch(() => { if (live) setPacked('no') })
    return () => { live = false }
  }, [bytes])
  const rows = [['As it is', bytes.length], ['Runs: 2 bytes each', runs(bytes).length * 2], ['Huffman alone, without its table', Math.ceil(huffman(bytes).bits / 8)], ['The ZIP method: LZ77, then Huffman', packed?.[0]], ['The ZIP method a second time', packed?.[1]]]
  return <>
    <Chips label="Data" options={Object.keys(SOURCES)} value={name} onChange={setName} />
    <div className="bb-sizes" role="status">{rows.map(([label, size]) => <div key={label}><span>{label}</span><i style={{ width: `${Math.min(100, (Number(size) || 0) / (bytes.length * 2) * 100)}%` }} className={size < bytes.length ? 'less' : size > bytes.length ? 'more' : ''} /><strong>{size === undefined ? (packed === 'no' ? 'not possible here' : '…') : `${nice(size)} bytes`}</strong></div>)}</div>
    {Array.isArray(packed) && <p className="bb-say">{packed[0] >= bytes.length ? 'There is no pattern to find. The packed version is even a little bigger.' : packed[1] < packed[0] ? 'The second time found a little more. That is rare: this text repeats so often that even the list of pointers repeats.' : 'The second time gains nothing. The first one left no pattern behind.'}</p>}
  </>
}
