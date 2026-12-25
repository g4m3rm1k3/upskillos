// Lesson 1.7: a ripple-carry adder. One full adder per column, right to left, each carry out wired to
// the next column's carry in. Click a column to see inside its full adder: two half adders (XOR and
// AND, both NAND-built) and the OR joining their carries. Step mode settles one column at a time, so
// the carry visibly ripples, and the inside view follows the column being settled.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit, GateBox, OutLamp } from './logic.jsx'
import { Wire } from './schematic.jsx'

const W = 4
const colX = i => 56 + i * 122

function Inside({ a, b, cin, fns }) {
  const h1 = fns.halfAdder(a, b)
  const h2 = fns.halfAdder(h1.sum, cin)
  const carry = fns.orN(h1.carry, h2.carry)
  const v = x => !!x
  return <svg viewBox="0 0 680 200" className="fcu-schematic" role="img" aria-label={`Full adder: a ${Number(v(a))}, b ${Number(v(b))}, carry in ${Number(v(cin))}; sum ${Number(v(h2.sum))}, carry out ${Number(v(carry))}`}>
    <text x={10} y={40} className="fcu-input-label">a = {Number(v(a))}</text>
    <text x={10} y={110} className="fcu-input-label">b = {Number(v(b))}</text>
    <text x={10} y={180} className="fcu-input-label">carry in = {Number(v(cin))}</text>
    <rect x={110} y={14} width={150} height={140} rx={10} className="fcu-ha-box" /><text x={185} y={168} textAnchor="middle" className="fcu-sym-small">half adder 1</text>
    <rect x={300} y={14} width={150} height={140} rx={10} className="fcu-ha-box" /><text x={375} y={168} textAnchor="middle" className="fcu-sym-small">half adder 2</text>
    <Wire points={[[70, 36], [96, 36], [96, 34], [140, 34]]} live={v(a)} />
    <Wire points={[[96, 36], [96, 104], [140, 104]]} live={v(a)} />
    <Wire points={[[70, 106], [86, 106], [86, 50], [140, 50]]} live={v(b)} />
    <Wire points={[[86, 106], [86, 120], [140, 120]]} live={v(b)} />
    <GateBox x={140} y={26} w={70} name="XOR" value={v(h1.sum)} />
    <GateBox x={140} y={96} w={70} name="AND" value={v(h1.carry)} />
    <Wire points={[[226, 43], [330, 43]]} live={v(h1.sum)} />
    <Wire points={[[280, 43], [280, 104], [330, 104]]} live={v(h1.sum)} />
    <Wire points={[[130, 176], [290, 176], [290, 58], [330, 58]]} live={v(cin)} />
    <Wire points={[[290, 120], [330, 120]]} live={v(cin)} />
    <GateBox x={330} y={26} w={70} name="XOR" value={v(h2.sum)} />
    <GateBox x={330} y={96} w={70} name="AND" value={v(h2.carry)} />
    <Wire points={[[416, 43], [560, 43]]} live={v(h2.sum)} />
    <text x={566} y={47} className="fcu-input-label">sum = {Number(v(h2.sum))}</text>
    <Wire points={[[416, 113], [480, 113]]} live={v(h2.carry)} />
    <Wire points={[[226, 113], [240, 113], [240, 186], [470, 186], [470, 129], [480, 129]]} live={v(h1.carry)} />
    <GateBox x={480} y={104} w={56} name="OR" value={v(carry)} />
    <text x={566} y={126} className="fcu-input-label">carry out = {Number(v(carry))}</text>
  </svg>
}

export default function AdderWidget({ fns }) {
  const [a, setA] = useState([0, 1, 1, 1])
  const [b, setB] = useState([0, 0, 0, 1])
  const [pick, setPick] = useState(W - 1)
  const [mode, setMode] = useState('free')

  // ripple through the learner's fullAdder, column by column from the right
  const cols = useMemo(() => {
    const out = Array(W)
    let carry = false
    for (let i = W - 1; i >= 0; i--) {
      const r = fns.fullAdder(a[i], b[i], carry)
      out[i] = { cin: carry, sum: !!r.sum, cout: !!r.carry }
      carry = r.carry
    }
    return out
  }, [a, b, fns])
  const total = fns.addBits(a, b)

  const frames = useMemo(() => {
    const f = [{ settled: W, say: `Add ${a.join('')} (${fns.fromBits(a)}) and ${b.join('')} (${fns.fromBits(b)}). Only the rightmost column knows its carry in (0); every other column must wait for the one to its right.` }]
    for (let i = W - 1; i >= 0; i--) {
      const c = cols[i]
      f.push({ settled: i, now: i, say: `Column ${W - 1 - i} from the right: ${a[i]} + ${b[i]} + carry ${Number(c.cin)} = ${a[i] + b[i] + Number(c.cin)}: digit ${Number(c.sum)}, carry ${Number(c.cout)}.${c.cout ? ' The carry travels to the next column on the left, which can only now settle.' : ''}` })
    }
    f.push({ settled: 0, say: `Every column has settled: ${total.sum.join('')}${total.carry ? ' with a carry out of the last column, which these four wires can\'t hold' : ''}. ${fns.fromBits(a)} + ${fns.fromBits(b)} = ${fns.fromBits(a) + fns.fromBits(b)}${total.carry ? `, and four wires show ${fns.fromBits(total.sum)}` : ''}.` })
    return f
  }, [a, b, cols, total, fns])
  const steps = useSteps(frames, `${a.join('')}${b.join('')}`, 1600)
  const settled = mode === 'step' ? steps.frame.settled : 0
  const ok = i => i >= settled
  const inside = mode === 'step' && steps.frame.now !== undefined ? steps.frame.now : pick
  const flip = (setter, i) => setter(x => x.map((w, j) => (j === i ? 1 - w : w)))

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Adder widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Set the numbers</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step the carry through</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-adder-inputs">
        <div><span className="fcu-input-label">A = {fns.fromBits(a)}</span>{a.map((v, i) => <Bit key={i} small label={`A${W - 1 - i}`} value={!!v} onChange={() => flip(setA, i)} />)}</div>
        <div><span className="fcu-input-label">B = {fns.fromBits(b)}</span>{b.map((v, i) => <Bit key={i} small label={`B${W - 1 - i}`} value={!!v} onChange={() => flip(setB, i)} />)}</div>
      </div>
      <div className="fcu-hscroll fcu-chain" tabIndex={0} aria-label="Ripple-carry adder">
        <svg viewBox="0 0 560 210" width={560} height={210} style={{ width: 560, height: 210, maxWidth: 'none' }} className="fcu-schematic" role="img" aria-label={`Adder: sum ${total.sum.join('')}, carry out ${total.carry}`}>
          {cols.map((c, i) => {
            const x = colX(i)
            return <g key={i} role="button" tabIndex={0} aria-label={`Column ${W - 1 - i}: show inside its full adder`} className="fcu-clickable"
              onClick={() => setPick(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPick(i) } }}>
              <text x={x + 28} y={18} textAnchor="middle" className="fcu-input-label">a={a[i]}</text>
              <text x={x + 64} y={18} textAnchor="middle" className="fcu-input-label">b={b[i]}</text>
              <Wire points={[[x + 28, 24], [x + 28, 70]]} live={!!a[i]} />
              <Wire points={[[x + 64, 24], [x + 64, 70]]} live={!!b[i]} />
              <rect x={x} y={70} width={92} height={60} rx={10} className={`fcu-fa ${i === inside ? 'fcu-picked' : ''} ${ok(i) ? '' : 'fcu-unseen-box'}`} />
              <text x={x + 46} y={98} textAnchor="middle" className="fcu-sym-title">full adder</text>
              <text x={x + 46} y={116} textAnchor="middle" className="fcu-sym-small">column {W - 1 - i}</text>
              {/* carry in from the right */}
              <Wire points={[[x + 92 + (i === W - 1 ? 26 : 30), 100], [x + 92, 100]]} live={ok(i) && c.cin} />
              {i === W - 1 && <text x={x + 112} y={92} className="fcu-sym-small">0</text>}
              {/* sum down */}
              <Wire points={[[x + 46, 130], [x + 46, 160]]} live={ok(i) && c.sum} />
              <OutLamp x={x + 46} y={172} on={ok(i) && c.sum} label="" />
              <text x={x + 46} y={206} textAnchor="middle" className="fcu-sym-value">{ok(i) ? Number(c.sum) : '…'}</text>
            </g>
          })}
          <Wire points={[[colX(0), 100], [36, 100]]} live={ok(0) && cols[0].cout} />
          <OutLamp x={24} y={100} on={ok(0) && cols[0].cout} label="" />
          <text x={4} y={146} className="fcu-sym-small">carry out</text>
        </svg>
      </div>
      <div className="fcu-readouts">
        <div><span>addBits(A, B).sum</span><strong>{settled === 0 ? total.sum.join('') : '…'}</strong></div>
        <div><span>as a number</span><strong>{settled === 0 ? fns.fromBits(total.sum) : '…'}</strong></div>
        <div><span>carry out</span><strong className={total.carry && settled === 0 ? 'fcu-no-text' : ''}>{settled === 0 ? total.carry : '…'}</strong></div>
      </div>
    </div>
    <div className="fcu-panel">
      <h4 className="fcu-net-title">Inside column {W - 1 - inside}'s full adder</h4>
      <Inside a={a[inside]} b={b[inside]} cin={cols[inside].cin} fns={fns} />
    </div>
    {mode === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Settle a column" /></div>}
  </div>
}
