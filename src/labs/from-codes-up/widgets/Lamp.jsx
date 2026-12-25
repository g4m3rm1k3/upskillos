// Lesson 0.1: one lamp. How many patterns n slots give, which letters they can carry, and a message sent
// slot by slot: the sender's lamp, the timing diagram of the whole message, and the receiver, who counts
// slots and looks a letter up each time a full pattern has arrived.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

function BigLamp({ on }) {
  return <svg viewBox="0 0 120 120" className="fcu-biglamp" role="img" aria-label={on ? 'Lamp on' : 'Lamp off'}>
    {on && <circle cx="60" cy="56" r="54" className="fcu-glow" />}
    <circle cx="60" cy="56" r="30" className={on ? 'fcu-lamp fcu-lit' : 'fcu-lamp'} />
    <rect x="46" y="88" width="28" height="18" rx="3" className="fcu-lamp-base" />
  </svg>
}

/** A timing diagram: one row, high for lamp on, low for off, one column per slot. */
function Timing({ bits, at, letters, slots }) {
  const w = 26, h = 44, top = 20
  const width = Math.max(bits.length * w + 10, 200)
  let d = ''
  ;[...bits].forEach((b, i) => {
    const x = 5 + i * w, y = top + (b === '1' ? 0 : h)
    d += i === 0 ? `M${x},${y}` : ` L${x},${y}`
    d += ` L${x + w},${y}`
  })
  return <div className="fcu-hscroll"><svg viewBox={`0 0 ${width} ${top + h + 34}`} width={width} className="fcu-timing" role="img" aria-label="Timing diagram of the message: high is lamp on, low is off">
    {letters.map((l, k) => <g key={k}>
      <rect x={5 + k * slots * w} y={top - 14} width={slots * w} height={h + 30} className={k % 2 ? 'fcu-band fcu-alt' : 'fcu-band'} />
      <text x={5 + k * slots * w + (slots * w) / 2} y={top + h + 28} textAnchor="middle" className="fcu-sym-label">{l}</text>
    </g>)}
    {at >= 0 && <rect x={5 + at * w} y={top - 6} width={w} height={h + 12} className="fcu-now-slot" />}
    <path d={d} className="fcu-trace" />
    <text x={2} y={top - 4} className="fcu-sym-small">on</text>
  </svg></div>
}

export default function LampWidget({ fns }) {
  const [n, setN] = useState(3)
  const [word, setWord] = useState('HI')
  const list = useMemo(() => fns.patterns(n), [fns, n])
  const need = fns.slotsNeeded(26)
  const code = useMemo(() => fns.makeCode(ALPHABET), [fns])
  const letters = word.toUpperCase().split('').filter(ch => code[ch])
  const slots = need
  const bits = letters.map(l => code[l]).join('')
  const frames = useMemo(() => {
    const out = [{ at: -1, say: `Press Step to send "${letters.join('')}". Every letter takes ${slots} slots.`, got: '', text: '' }]
    let text = ''
    letters.forEach((letter, k) => {
      for (let s = 0; s < slots; s++) {
        const bit = code[letter][s]
        const got = code[letter].slice(0, s + 1)
        const complete = s === slots - 1
        if (complete) text += letter
        out.push({ at: k * slots + s, say: `Slot ${s + 1} of ${letter}: lamp ${bit === '1' ? 'ON' : 'off'}. ${complete ? `The receiver now has all ${slots} slots, ${got}, and looks it up: ${letter}.` : `The receiver has ${got} so far: not a whole letter yet.`}`, got, text, bit })
      }
    })
    return out
  }, [letters.join(''), code, slots]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, bits, 450)
  const frame = steps.frame

  return <div className="fcu-widget fcu-lampw">
    <div className="fcu-widget-row">
      <div className="fcu-panel">
        <label className="fcu-slider">Slots per letter: <strong>{n}</strong>
          <input type="range" min={1} max={6} value={n} onChange={e => setN(Number(e.target.value))} />
        </label>
        <p className="fcu-big-num"><code>patterns({n}).length</code> = <strong>{list.length}</strong></p>
        <div className="fcu-meter-bar" aria-label={`${list.length} patterns for 26 letters`}>
          <i style={{ width: `${Math.min(100, (list.length / 26) * 100)}%` }} className={list.length >= 26 ? 'fcu-ok-fill' : 'fcu-no-fill'} />
          <span>{list.length >= 26 ? `enough for 26 letters (${list.length - 26} spare)` : `${26 - list.length} letters have no pattern`}</span>
        </div>
        <p className="fcu-muted">Fewest slots for 26 letters: <code>slotsNeeded(26)</code> = <strong>{need}</strong></p>
      </div>
      <div className="fcu-panel fcu-pattern-grid" aria-label={`All ${list.length} patterns of ${n} slots`}>
        {list.map((p, i) => <div key={p} className={i < 26 ? 'fcu-pat' : 'fcu-pat fcu-spare'}>
          <span className="fcu-dots">{p.split('').map((b, j) => <i key={j} className={b === '1' ? 'fcu-on' : ''} />)}</span>
          <span>{i < 26 ? ALPHABET[i] : 'spare'}</span>
        </div>)}
        {list.length < 26 && <div className="fcu-pat fcu-missing">{ALPHABET.slice(list.length)}<span>no pattern</span></div>}
      </div>
    </div>
    <div className="fcu-panel fcu-send">
      <div className="fcu-send-head">
        <label>Send a word: <input value={word} onChange={e => setWord(e.target.value.replace(/[^a-z]/gi, '').slice(0, 8))} aria-label="Word to send" /></label>
        <span className="fcu-muted">With the {slots}-slot code from <code>makeCode</code>: {letters.map(l => `${l} = ${code[l]}`).join(', ')}</span>
      </div>
      <div className="fcu-send-body">
        <BigLamp on={frame.bit === '1'} />
        <div className="fcu-send-right">
          <Timing bits={bits} at={frame.at} letters={letters} slots={slots} />
          <div className="fcu-receiver"><span>Receiver has: <code>{frame.got || '—'}</code></span><span>Message so far: <strong>{frame.text || '—'}</strong></span></div>
        </div>
      </div>
      <div className="fcu-step-panel">
        <p className="fcu-step-say" aria-live="polite">{frame.say}</p>
        <StepButtons steps={steps} label="Next slot" />
      </div>
    </div>
  </div>
}
