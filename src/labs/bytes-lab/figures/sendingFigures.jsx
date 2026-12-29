// The figures of the part on sending: a network that loses and reorders, two checks compared, a word that
// repairs itself, messages running together, and the layers of a request.
import { useState } from 'react'
import { readUtf8, utf8 } from '../bits.js'
import { crc32, crcSteps, DAMAGE, framed, GROUPS, inspect, LAYERS, packetsOf, protect, received, PATTERN, sumCheck, takeWhole, trip } from '../sending.js'
import Bits from './Bits.jsx'
import { Chips, NumberBox } from './bitFigures.jsx'
import { ByteRow } from './fileFigures.jsx'
import { Stepper } from './solvingFigures.jsx'

const char = b => b > 32 && b < 127 ? String.fromCharCode(b) : b === 32 ? '␣' : '·'
export function Network({ text: first = 'Packets take their own way.' }) {
  const [text, setText] = useState(first)
  const [size, setSize] = useState(6)
  const [trouble, setTrouble] = useState([])
  const has = t => trouble.includes(t), toggle = t => setTrouble(has(t) ? trouble.filter(x => x !== t) : [...trouble, t])
  let sent = packetsOf(utf8(text), size)
  if (has('mix')) sent = [...sent.filter((_, i) => i % 2), ...sent.filter((_, i) => i % 2 === 0)]
  if (has('damage')) sent = sent.map((p, i) => i === 0 ? { ...p, data: p.data.map((b, k) => k ? b : b ^ 1) } : p)
  if (has('lose')) sent = sent.filter((_, i) => i !== 1)
  if (has('twice') && sent.length) sent = [...sent, sent[0]]
  const { missing, damaged, bytes } = received(sent)
  return <>
    <div className="bb-row"><label className="bb-field"><span>Message</span><input className="wide" value={text} maxLength={40} onChange={e => setText(e.target.value)} /></label><NumberBox label="Bytes in a packet" value={size} low={2} high={20} onChange={setSize} /></div>
    <div className="bb-chips" role="group" aria-label="What the network does"><span>The network</span>{[['mix', 'mixes them up'], ['lose', 'loses one'], ['damage', 'damages one'], ['twice', 'brings one twice']].map(([id, label]) => <button key={id} type="button" aria-pressed={has(id)} onClick={() => toggle(id)}>{label}</button>)}</div>
    <div className="bb-packets">{sent.map((p, i) => <div key={i} className={damaged.includes(p.number) && sumCheck(p.data) !== p.check ? 'bad' : ''}><span><small>number</small>{p.number}</span><span><small>of</small>{p.of}</span><span><small>length</small>{p.data.length}</span><span><small>check</small>{p.check}</span><code>{p.data.map(char).join('')}</code></div>)}</div>
    <p className="bb-say" role="status">{!sent.length ? 'No message, no packets.' : bytes ? <>All there. In the order of their numbers: <strong>{readUtf8(bytes)}</strong></> : <>{damaged.length > 0 && `Packet ${[...new Set(damaged)].join(', ')} doesn't match its check and is thrown away. `}Still missing: <strong>number {missing.join(' and ')}</strong>. The receiver asks for {missing.length === 1 ? 'it' : 'them'} again.</>}</p>
  </>
}

export function Checks({ text: first = 'PAY 19 TO ANA' }) {
  const [text, setText] = useState(first)
  const [damage, setDamage] = useState('two bytes change places')
  const sent = utf8(text), got = sent.length > 5 ? DAMAGE[damage](sent) : sent, same = got.every((b, i) => b === sent[i])
  const rows = [['Sum of the bytes, % 256', sumCheck(sent), sumCheck(got)], ['CRC-32', crc32(sent).toString(16).toUpperCase().padStart(8, '0'), crc32(got).toString(16).toUpperCase().padStart(8, '0')]]
  return <>
    <div className="bb-row"><label className="bb-field"><span>Message</span><input className="wide" value={text} maxLength={30} onChange={e => setText(e.target.value)} /></label></div>
    <Chips label="On the way" options={Object.keys(DAMAGE)} value={damage} onChange={setDamage} />
    <p className="bb-say">It arrives as <code>{readUtf8(got)}</code></p>
    <div className="bb-scroll"><table className="bb-readings"><thead><tr><th>Check</th><th>Sent with it</th><th>Worked out again</th><th>The reader says</th></tr></thead><tbody>{rows.map(([name, a, b]) => <tr key={name}><td>{name}</td><td><code>{a}</code></td><td><code>{b}</code></td><td>{a !== b ? <strong className="bb-ok-text">damaged</strong> : same ? 'fine' : <strong className="bb-wrongly">fine (but it isn't!)</strong>}</td></tr>)}</tbody></table></div>
  </>
}

const eight = n => n.toString(2).padStart(8, '0')
export function CrcSteps({ text: first = 'AB' }) {
  const [text, setText] = useState(first)
  const [at, setAt] = useState(0)
  const bytes = utf8(text).slice(0, 4), all = crcSteps(bytes), steps = all.slice(1), i = Math.min(at, steps.length - 1), step = steps[i], before = all[i]
  return <>
    <div className="bb-row"><label className="bb-field"><span>Message</span><input value={text} maxLength={4} onChange={e => { setText(e.target.value); setAt(0) }} /></label><span className="bb-quiet">{bytes.map((b, k) => <span key={k} className={k === step.byte ? 'bb-now' : ''}> <code>{char(b)} = {eight(b)}</code></span>)}</span></div>
    {!step ? <p className="bb-say">No message, no steps.</p> : <><div className="bb-register">
      <span>Before</span><Bits bits={eight(before.crc)} label="The register before this step" /><em>{step.did === 'mix' ? '' : `a ${before.crc & 1} falls out on the right`}</em>
      {step.did === 'mix' && <><span>XOR the byte</span><Bits bits={eight(bytes[step.byte])} label="The byte" /><em>the next byte is mixed in</em></>}
      {(step.did === 'move' || step.did === 'pattern') && <><span>Moved right</span><Bits bits={eight(before.crc >> 1)} label="Moved one place to the right" /><em>a 0 comes in on the left</em></>}
      {step.did === 'pattern' && <><span>XOR the pattern</span><Bits bits={eight(PATTERN)} label="The pattern" /><em>because a 1 fell out</em></>}
      <strong>Register</strong><Bits bits={eight(step.crc)} label="The register now" /><em>{step.crc}</em>
    </div>
    <p className="bb-say" role="status">{step.did === 'mix' ? `Byte ${step.byte + 1} goes in. Now come eight moves.` : step.did === 'move' ? 'A 0 fell out, so moving is all.' : 'A 1 fell out, so the pattern is mixed in: several bits change at once.'}{i === steps.length - 1 ? <> That was the last one. The check for this message is <strong>{step.crc}</strong>.</> : ''}</p>
    <Stepper at={i} count={steps.length} onChange={setAt} /></>}
  </>
}

const amount = s => s < 1 ? `${+(s * 1000).toPrecision(3)} ms` : `${+s.toPrecision(3)} s`
const THINGS = [['a click in a game', 100], ['a small icon', 5000], ['a photo', 3000000], ['a film', 2000000000]]
export function Trip() {
  const [size, setSize] = useState(3000000)
  const [megabits, setMegabits] = useState(100)
  const [delay, setDelay] = useState(50)
  const { waiting, sending } = trip(size, megabits, delay), share = waiting / (waiting + sending) * 100
  return <>
    <Chips label="Send" options={THINGS.map(([text, value]) => ({ text, value }))} value={size} onChange={setSize} />
    <div className="bb-row"><Chips label="Megabits a second" options={[10, 100, 1000]} value={megabits} onChange={setMegabits} /><Chips label="Delay in ms" options={[5, 50, 300]} value={delay} onChange={setDelay} /></div>
    <div className="bb-trip" role="img" aria-label={`Waiting ${amount(waiting)}, sending ${amount(sending)}`}><i style={{ width: `${share}%` }} /><i style={{ width: `${100 - share}%` }} /></div>
    <p className="bb-say" role="status">{size.toLocaleString('en')} bytes are {(size * 8).toLocaleString('en')} bits. <span className="bb-key wait">Waiting {amount(waiting)}</span> <span className="bb-key send">Sending {amount(sending)}</span> Together <strong>{amount(waiting + sending)}</strong>. {share > 90 ? 'Nearly all of it is waiting. A faster line would hardly help.' : share < 10 ? 'Nearly all of it is sending. A faster line helps.' : 'Both count.'}</p>
  </>
}

export function Repair() {
  const [data, setData] = useState([1, 0, 1, 1])
  const [flipped, setFlipped] = useState(0)
  const word = protect(data), got = word.map((b, i) => i + 1 === flipped ? 1 - b : b), { failing, place } = inspect(got)
  const isCheck = p => p in GROUPS
  return <>
    <div className="bb-row"><span className="bb-quiet">Four bits of data. Click to change them:</span><Bits bits={data.join('')} onPick={i => { setData(data.map((b, k) => k === i ? 1 - b : b)); setFlipped(0) }} label="The data" /></div>
    <p className="bb-quiet">With three check bits, as it arrives. Click a bit to damage it:</p>
    <div className="bb-word">{got.map((b, i) => <button key={i} type="button" className={`${isCheck(i + 1) ? 'check' : ''} ${flipped === i + 1 ? 'hit' : ''}`} aria-label={`Place ${i + 1}, ${isCheck(i + 1) ? 'check' : 'data'}, ${b}`} onClick={() => setFlipped(flipped === i + 1 ? 0 : i + 1)}><small>{i + 1}</small><b>{b}</b><small>{isCheck(i + 1) ? 'check' : 'data'}</small></button>)}</div>
    <div className="bb-checks">{Object.entries(GROUPS).map(([p, group]) => { const bad = failing.includes(Number(p)); return <div key={p} className={bad ? 'bad' : ''}><strong>Check {p}</strong><div className="bb-mini">{got.map((b, i) => <i key={i} className={group.includes(i + 1) ? 'in' : ''}>{group.includes(i + 1) ? b : ''}</i>)}</div><span>{group.reduce((s, q) => s + got[q - 1], 0) === 1 ? '1 one' : `${group.reduce((s, q) => s + got[q - 1], 0)} ones`}: {bad ? 'odd, so it fails' : 'even, fine'}</span></div> })}</div>
    <p className="bb-say" role="status">{failing.length ? <>The checks that fail are {failing.join(' and ')}. {failing.length > 1 ? `${failing.join(' + ')} = ` : 'So it is '}<strong>place {place}</strong>. Flip it back, and the word is right again.</> : 'Every check is fine, so nothing was damaged.'}</p>
  </>
}

const MESSAGES = ['HI', 'BYE', 'OK GO']
export function Borders() {
  const [way, setWay] = useState('nothing between')
  const [size, setSize] = useState(3)
  const [come, setCome] = useState(1)
  const list = MESSAGES.map(m => utf8(m)), stream = way === 'nothing between' ? list.flat() : framed(list)
  const total = Math.ceil(stream.length / size), now = Math.min(come, total), have = stream.slice(0, now * size), { messages, rest } = takeWhole(have)
  const lengths = new Set(); if (way !== 'nothing between') { let at = 0; for (const m of list) { lengths.add(at); at += m.length + 1 } }
  return <>
    <p className="bb-quiet">Three messages are sent: {MESSAGES.map(m => `"${m}"`).join(', ')}.</p>
    <div className="bb-row"><Chips label="Sent with" options={['nothing between', 'the length in front']} value={way} onChange={w => { setWay(w); setCome(1) }} /><NumberBox label="Bytes that arrive at a time" value={size} low={1} high={8} onChange={setSize} /></div>
    <ByteRow label="What has arrived" cells={have.map((byte, i) => ({ byte, small: lengths.has(i) ? 'length' : char(byte), role: lengths.has(i) ? 'label' : 'right' }))} />
    <div className="bb-row"><button type="button" onClick={() => setCome(1)} disabled={now <= 1}>◀ From the start</button><button type="button" className="bb-add" onClick={() => setCome(now + 1)} disabled={now >= total}>The next bytes arrive ▶</button><strong>{have.length} of {stream.length} bytes</strong></div>
    <p className="bb-say" role="status">{way === 'nothing between' ? <>The receiver has <strong>{readUtf8(have)}</strong>. Where does one message end? Nothing in the bytes says so.</> : <>Whole messages: <strong>{messages.length ? messages.map(m => `"${readUtf8(m)}"`).join(', ') : 'none yet'}</strong>. {rest.length ? `Waiting: ${rest.length} ${rest.length === 1 ? 'byte' : 'bytes'} of a message that needs ${rest[0] + 1} with its length.` : 'Nothing is left over.'}</>}</p>
  </>
}

export function Envelopes() {
  const [at, setAt] = useState('tcp')
  const picked = LAYERS.find(l => l.id === at), total = LAYERS.reduce((s, l) => s + l.bytes, 0)
  const nest = i => i < 0 ? null : <div className={`bb-envelope ${LAYERS[i].id === at ? 'on' : ''}`}><button type="button" aria-pressed={LAYERS[i].id === at} onClick={() => setAt(LAYERS[i].id)}><strong>{LAYERS[i].name}</strong> <span>{LAYERS[i].adds}</span></button>{nest(i - 1)}</div>
  return <>
    {nest(LAYERS.length - 1)}
    <p className="bb-say" role="status"><strong>{picked.name}: {picked.asks}</strong> {picked.says}</p>
    <p className="bb-quiet">For these {LAYERS[0].bytes} bytes of question, {total - LAYERS[0].bytes} more travel as envelopes ({picked.name}: {picked.bytes}). For a big file they hardly count.</p>
  </>
}
