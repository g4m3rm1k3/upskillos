// Lesson 1.7: a ripple-carry adder. One full adder per column, right to left, each carry out wired to
// the next column's carry in. Click a column to see inside its full adder: two half adders (XOR and
// AND, both NAND-built) and the OR joining their carries. Step mode settles one column at a time, so
// the carry visibly ripples, and the inside view follows the column being settled. "Every view at once"
// shows one full adder six ways (schematic, truth table, algebra, JavaScript, arithmetic, timing), all
// driven by the same three inputs; the truth table's outputs are the learner's to fill in.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit, GateBox, OutLamp, WaveRow } from './logic.jsx'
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


const ROWS = [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n >> 2 & 1, n >> 1 & 1, n & 1])
const B = x => Number(!!x)

/** One full adder, six views, one state. Any view that can set the inputs does. */
export function LinkedFullAdder({ fns }) {
  const [inp, setInp] = useState([1, 1, 0])
  const [history, setHistory] = useState([[0, 0, 0], [1, 1, 0]])
  const [filled, setFilled] = useState({}) // "abc" → [sum, carry] as the learner wrote them, '?' unset
  const set = next => { setInp(next); setHistory(h => [...h, next].slice(-14)) }
  const [a, b, c] = inp
  const r = fns.fullAdder(a, b, c), sum = B(r.sum), carry = B(r.carry)
  const out = row => { const o = fns.fullAdder(...row); return [B(o.sum), B(o.carry)] }
  const cycle = (key, k) => setFilled(f => { const cur = f[key] ?? ['?', '?']; const next = cur.map((v, j) => j === k ? (v === '?' ? 0 : v === 0 ? 1 : '?') : v); return { ...f, [key]: next } })
  const rightCount = ROWS.filter(row => { const f = filled[row.join('')]; const o = out(row); return f && f[0] === o[0] && f[1] === o[1] }).length
  return <div className="fcu-panel fcu-linked">
    <p className="fcu-muted">One full adder, six ways of writing it down. They all show the same three inputs: change them from the switches, by clicking a row of the table, or by clicking a moment in the timing diagram.</p>
    <div className="fcu-linked-grid">
      <section aria-label="Schematic"><h4 className="fcu-net-title">Schematic</h4>
        <div className="fcu-adder-inputs">{['a', 'b', 'carry in'].map((n, i) => <Bit key={n} small label={n} value={!!inp[i]} onChange={() => set(inp.map((v, j) => j === i ? 1 - v : v))} />)}</div>
        <Inside a={a} b={b} cin={c} fns={fns} />
      </section>
      <section aria-label="Truth table"><h4 className="fcu-net-title">Truth table · you fill in the outputs</h4>
        <table className="fcu-values fcu-linked-table"><thead><tr><th>a</th><th>b</th><th>carry in</th><th>sum</th><th>carry out</th><th /></tr></thead>
          <tbody>{ROWS.map(row => {
            const key = row.join(''), f = filled[key] ?? ['?', '?'], o = out(row), now = key === inp.join('')
            const done = f[0] !== '?' && f[1] !== '?', right = done && f[0] === o[0] && f[1] === o[1]
            return <tr key={key} className={now ? 'fcu-row-now' : ''}>
              {row.map((v, i) => <td key={i}><button type="button" className="fcu-cellbtn" aria-label={`set the inputs to ${row.join(', ')}`} onClick={() => set(row)}>{v}</button></td>)}
              {[0, 1].map(k => <td key={k}><button type="button" className="fcu-cellbtn fcu-fill" aria-label={`your ${k ? 'carry out' : 'sum'} for ${row.join(', ')}: ${f[k]}`} onClick={() => cycle(key, k)}>{f[k]}</button></td>)}
              <td>{done ? (right ? '✓' : now ? `✗ your fullAdder gives ${o.join(', ')}` : '✗') : ''}</td>
            </tr>
          })}</tbody></table>
        <p className="fcu-muted">{rightCount === 8 ? '✓ Your table matches your fullAdder in every row.' : `${rightCount} of 8 rows right. Work each out by counting the 1s, then click its inputs to compare.`}</p>
      </section>
      <section aria-label="Boolean algebra"><h4 className="fcu-net-title">Boolean algebra</h4>
        <p className="fcu-algebra">sum = a ⊕ b ⊕ c<br /><span>= {a} ⊕ {b} ⊕ {c} = <b>{sum}</b></span></p>
        <p className="fcu-algebra">carry = a·b + c·(a ⊕ b)<br /><span>= {a}·{b} + {c}·({a} ⊕ {b}) = {a & b} + {c & (a ^ b)} = <b>{carry}</b></span></p>
        <p className="fcu-muted">⊕ is XOR, · is AND, + is OR. The first half adder gives a ⊕ b and a·b; the second adds c.</p>
      </section>
      <section aria-label="JavaScript"><h4 className="fcu-net-title">JavaScript: your function</h4>
        <pre className="fcu-trace-asm">fullAdder({a}, {b}, {c})<br />→ {'{'} sum: {String(!!r.sum)}, carry: {String(!!r.carry)} {'}'}<br /><br />{a} ^ {b} ^ {c}  → {a ^ b ^ c}</pre>
        <h4 className="fcu-net-title">Arithmetic</h4>
        <p className="fcu-algebra">{a} + {b} + {c} = {a + b + c} = <b>{carry}{sum}</b>₂<br /><span>carry is the 2s digit, sum the 1s digit</span></p>
      </section>
      <section aria-label="Timing diagram" className="fcu-linked-wide"><h4 className="fcu-net-title">Timing diagram · click a moment to go back to it</h4>
        <svg viewBox={`0 0 ${110 + 14 * 30} 200`} className="fcu-schematic fcu-linked-wave" role="img" aria-label="The inputs and outputs over the last changes">
          {[['a', 0], ['b', 1], ['carry in', 2]].map(([name, i], k) => <WaveRow key={name} label={name} y={10 + k * 36} x0={100} tick={30} h={20} values={history.map(h => !!h[i])} cursor={history.length - 1} />)}
          <WaveRow label="sum" y={10 + 3 * 36} x0={100} tick={30} h={20} values={history.map(h => !!fns.fullAdder(...h).sum)} cursor={history.length - 1} />
          <WaveRow label="carry out" y={10 + 4 * 36} x0={100} tick={30} h={20} values={history.map(h => !!fns.fullAdder(...h).carry)} cursor={history.length - 1} />
          {history.map((h, t) => <rect key={t} x={100 + t * 30} y={0} width={30} height={200} className="fcu-wave-hit" role="button" tabIndex={0} aria-label={`go back to a ${h[0]}, b ${h[1]}, carry in ${h[2]}`}
            onClick={() => set(h)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(h) } }} />)}
        </svg>
      </section>
    </div>
  </div>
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
      <button type="button" role="tab" aria-selected={mode === 'linked'} onClick={() => setMode('linked')}>Every view at once</button>
    </div>
    {mode === 'linked' ? <LinkedFullAdder fns={fns} /> : <>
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
    </>}
  </div>
}
