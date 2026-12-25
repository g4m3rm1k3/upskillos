// Lesson 1.6: wires that stand for numbers. A row of bit lamps with their place values, a counter, the
// decoder (3 bits in, 8 lines out, one lit) and the encoder that undoes it, all through the learner's
// fromBits, toBits, decoder and encoder. Step mode reads the bits left to right: double, then add.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit } from './logic.jsx'

export default function BinaryWidget({ fns }) {
  const [width, setWidth] = useState(4)
  const [bits, setBits] = useState([1, 1, 0, 1])
  const [dec, setDec] = useState([1, 0, 1])
  const [tab, setTab] = useState('count')
  const value = fns.fromBits(bits)
  const max = 2 ** width
  const setValue = v => setBits(fns.toBits(((v % max) + max) % max, width))
  const changeWidth = w => { setWidth(w); setBits(fns.toBits(value % 2 ** w, w)) }
  const lines = fns.decoder(dec)
  const back = fns.encoder(lines)

  const frames = useMemo(() => {
    const f = [{ i: -1, v: 0, say: `Read ${bits.join('')} from the left. Start at 0.` }]
    let v = 0
    bits.forEach((b, i) => {
      const before = v
      v = v * 2 + b
      f.push({ i, v, say: `Bit ${i + 1} is ${b}. Double what we had (${before} → ${before * 2}): every bit read so far moves one place left, worth twice as much. Add ${b}: ${v}.` })
    })
    f.push({ i: bits.length, v, say: `${bits.join('')} = ${bits.map((b, i) => (b ? 2 ** (bits.length - 1 - i) : 0)).filter(Boolean).join(' + ') || '0'} = ${v}. The same answer as adding the place values.` })
    return f
  }, [bits])
  const steps = useSteps(frames, bits.join(''), 1400)

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Binary widget">
      <button type="button" role="tab" aria-selected={tab === 'count'} onClick={() => setTab('count')}>Bits and place values</button>
      <button type="button" role="tab" aria-selected={tab === 'decode'} onClick={() => setTab('decode')}>Decoder and encoder</button>
      <button type="button" role="tab" aria-selected={tab === 'step'} onClick={() => setTab('step')}>Step through the reading</button>
    </div>
    {tab !== 'decode' && <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <label className="fcu-check">wires: <select value={width} onChange={e => changeWidth(Number(e.target.value))}>{[3, 4, 5, 6, 8].map(w => <option key={w} value={w}>{w}</option>)}</select></label>
        <button type="button" onClick={() => setValue(value - 1)} aria-label="Count down by one">− 1</button>
        <button type="button" className="fcu-primary" onClick={() => setValue(value + 1)} aria-label="Count up by one">+ 1</button>
        <label className="fcu-check">number: <input type="number" min={0} max={max - 1} value={value} onChange={e => setValue(Number(e.target.value) || 0)} style={{ width: 80 }} /></label>
      </div>
      <div className="fcu-bits" role="group" aria-label="Bits, most significant first">
        {bits.map((b, i) => {
          const place = 2 ** (bits.length - 1 - i)
          const read = tab === 'step' && i <= steps.frame.i
          return <div key={i} className={`fcu-bitcol ${read ? 'fcu-read' : ''} ${tab === 'step' && i === steps.frame.i ? 'fcu-reading' : ''}`}>
            <button type="button" className={b ? 'fcu-bitlamp fcu-on' : 'fcu-bitlamp'} aria-pressed={!!b} aria-label={`Bit worth ${place}: ${b}`}
              onClick={() => setBits(x => x.map((w, j) => (j === i ? 1 - w : w)))}>{b}</button>
            <span className="fcu-place">{place}</span>
            <span className="fcu-adds">{b ? `+${place}` : ''}</span>
          </div>
        })}
        <div className="fcu-bit-eq">= <strong>{tab === 'step' ? steps.frame.v : value}</strong></div>
      </div>
      <p className="fcu-muted">fromBits([{bits.join(', ')}]) → {value} · toBits({value}, {width}) → [{fns.toBits(value, width).join(', ')}] · {width} wires hold 0 to {max - 1}{value === max - 1 ? '; one more wraps to 0' : ''}.</p>
    </div>}
    {tab === 'decode' && <div className="fcu-panel">
      <div className="fcu-toggle-row">{dec.map((b, i) => <Bit key={i} label={'ABC'[i]} value={!!b} onChange={v => setDec(x => x.map((w, j) => (j === i ? (v ? 1 : 0) : w)))} />)}
        <span className="fcu-muted">bits {dec.join('')} spell {fns.fromBits(dec)}</span></div>
      <svg viewBox="0 0 640 210" className="fcu-schematic" role="img" aria-label={`Decoder: bits ${dec.join('')}, line ${lines.indexOf(true)} lit. Encoder gives ${back.join('')}.`}>
        <rect x={20} y={70} width={110} height={70} rx={10} className="fcu-box" /><text x={75} y={102} textAnchor="middle" className="fcu-sym-title">decoder</text><text x={75} y={122} textAnchor="middle" className="fcu-sym-small">8 products</text>
        {lines.map((on, k) => {
          const x = 170 + k * 52
          return <g key={k}>
            <line x1={130} y1={105} x2={x} y2={86} className={on ? 'fcu-wire fcu-live' : 'fcu-wire fcu-faint'} />
            <circle cx={x} cy={40} r={13} className={on ? 'fcu-lamp fcu-lit' : 'fcu-lamp'} />
            <text x={x} y={45} textAnchor="middle" className="fcu-sym-letter">{k}</text>
            <text x={x} y={74} textAnchor="middle" className="fcu-tiny">{fns.toBits(k, 3).map((v, j) => (v ? 'ABC'[j] : '¬' + 'ABC'[j])).join('')}</text>
            <line x1={x} y1={53} x2={x} y2={60} className="fcu-wire" /><line x1={x} y1={78} x2={x} y2={86} className={on ? 'fcu-wire fcu-live' : 'fcu-wire'} />
            <line x1={x} y1={86} x2={400} y2={160} className={on ? 'fcu-wire fcu-live' : 'fcu-wire fcu-faint'} />
          </g>
        })}
        <rect x={345} y={160} width={110} height={40} rx={10} className="fcu-box" /><text x={400} y={185} textAnchor="middle" className="fcu-sym-title">encoder</text>
        <text x={470} y={186} className="fcu-sym-value">→ {back.join('')}</text>
      </svg>
      <p className="fcu-muted">Each line is one product from 1.5: line 5 is A AND NOT B AND C, live only for the bits 101. Exactly one line is ever lit. decoder([{dec.join(', ')}]) → [{lines.map(Number).join(', ')}], and encoder of that → [{back.join(', ')}].</p>
    </div>}
    {tab === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Read a bit" /></div>}
  </div>
}
