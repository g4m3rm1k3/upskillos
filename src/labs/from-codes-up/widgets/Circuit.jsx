// Lesson 1.1: one loop. A battery, switch A, a lamp, switch B and a stretch of wire that can be cut.
// Click any switch or the wire to change it; the loop's answer comes from the learner's loopClosed and
// firstGap (or the lab's, until the lesson passes). Step mode walks round the loop part by part,
// exactly as loopClosed does, and stops at the first gap.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Cell, Lamp, Switch, Wire } from './schematic.jsx'

const SPOTS = [
  { at: [30, 104, 60, 74] },   // battery
  { at: [128, 18, 76, 52] },   // switch A
  { at: [304, 22, 52, 56] },   // lamp
  { at: [318, 196, 76, 52] },  // switch B
  { at: [176, 208, 92, 40] },  // the wire
]

function Clickable({ label, onClick, children }) {
  return <g role="button" tabIndex={0} aria-label={label} className="fcu-clickable" onClick={onClick}
    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } }}>{children}</g>
}

export default function CircuitWidget({ fns }) {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  const [cut, setCut] = useState(false)
  const [mode, setMode] = useState('free')
  const parts = useMemo(() => [
    { kind: 'battery', name: 'battery' },
    { kind: 'switch', closed: a, name: 'switch A' },
    { kind: 'lamp', name: 'lamp' },
    { kind: 'switch', closed: b, name: 'switch B' },
    cut ? { kind: 'cut', name: 'wire (cut)' } : { kind: 'wire', name: 'wire' },
  ], [a, b, cut])
  const closed = fns.loopClosed(parts)
  const lit = fns.lampLit(parts)
  const gap = fns.firstGap(parts)

  const frames = useMemo(() => {
    const out = [{ part: -1, say: 'loopClosed visits the parts in order round the loop. For current to flow, every one must conduct.' }]
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]
      const ok = fns.conducts(p)
      const why = p.kind === 'switch' ? (p.closed ? 'closed: its two contacts are pressed together, metal on metal' : 'open: its contacts are lifted apart, and air has no free electrons')
        : p.kind === 'cut' ? 'cut: there is air between the two ends' : p.kind === 'battery' ? 'the battery: its metal plates and the chemicals between them make a path' : `a ${p.kind}: a metal path`
      out.push({ part: i, ok, say: `Part ${i}, the ${p.name}: ${why}. conducts → ${ok}.` })
      if (!ok) {
        out.push({ part: i, ok, done: true, say: `A gap at part ${i}. The ring of electrons can't move anywhere, so loopClosed returns false at once and the lamp stays dark. The parts after it don't matter.` })
        return out
      }
    }
    out.push({ part: -1, done: true, say: 'Every part conducts: the ring is whole, electrons drift all the way round, and the lamp\'s thin wire heats up and glows.' })
    return out
  }, [parts, fns])
  const steps = useSteps(frames, `${a}${b}${cut}`, 1200)
  const ring = mode === 'step' && steps.frame.part >= 0 ? SPOTS[steps.frame.part].at : null
  const showLive = mode === 'step' ? (steps.frame.done && closed) : closed

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Circuit widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Work the circuit</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step round the loop</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <button type="button" aria-pressed={a} onClick={() => setA(!a)}>Switch A: <strong>{a ? 'closed' : 'open'}</strong></button>
        <button type="button" aria-pressed={b} onClick={() => setB(!b)}>Switch B: <strong>{b ? 'closed' : 'open'}</strong></button>
        <button type="button" aria-pressed={cut} onClick={() => setCut(!cut)}>Wire: <strong>{cut ? 'cut' : 'whole'}</strong></button>
      </div>
      <svg viewBox="0 0 540 262" className="fcu-schematic fcu-circuit" role="img" aria-label={`Loop: switch A ${a ? 'closed' : 'open'}, switch B ${b ? 'closed' : 'open'}, wire ${cut ? 'cut' : 'whole'}. Lamp ${lit ? 'lit' : 'dark'}.`}>
        {ring && <rect x={ring[0]} y={ring[1]} width={ring[2]} height={ring[3]} rx={10} className={steps.frame.ok ? 'fcu-part-ring' : 'fcu-part-ring fcu-bad'} />}
        <Cell x={60} y={140} label="" />
        <text x={92} y={150} className="fcu-sym-label">0 · battery</text>
        <Wire points={[[60, 114], [60, 50], [140, 50]]} live={showLive} />
        <Clickable label={`Switch A, ${a ? 'closed' : 'open'}: click to change`} onClick={() => setA(!a)}>
          <rect x={132} y={22} width={68} height={44} className="fcu-hit" />
          <Switch x1={140} x2={192} y={50} closed={a} label="1 · A" />
        </Clickable>
        <Wire points={[[192, 50], [316, 50]]} live={showLive} />
        <Lamp x={330} y={50} on={lit && (mode === 'free' || steps.frame.done)} />
        <Wire points={[[344, 50], [480, 50], [480, 230], [382, 230]]} live={showLive} />
        <Clickable label={`Switch B, ${b ? 'closed' : 'open'}: click to change`} onClick={() => setB(!b)}>
          <rect x={322} y={200} width={68} height={46} className="fcu-hit" />
          <Switch x1={330} x2={382} y={230} closed={b} label="3 · B" />
        </Clickable>
        <Wire points={[[330, 230], [262, 230]]} live={showLive} />
        <Clickable label={`The wire, ${cut ? 'cut' : 'whole'}: click to ${cut ? 'join' : 'cut'} it`} onClick={() => setCut(!cut)}>
          <rect x={178} y={212} width={88} height={36} className="fcu-hit" />
          {cut ? <><Wire points={[[262, 230], [228, 230]]} /><Wire points={[[214, 230], [182, 230]]} /><text x={221} y={222} textAnchor="middle" className="fcu-sym-small">4 · wire ✂ cut</text></>
            : <><Wire points={[[262, 230], [182, 230]]} live={showLive} /><text x={221} y={222} textAnchor="middle" className="fcu-sym-small">4 · wire ✂</text></>}
        </Clickable>
        <Wire points={[[182, 230], [60, 230], [60, 166]]} live={showLive} />
        <text x={330} y={90} textAnchor="middle" className="fcu-sym-label">2 · lamp</text>
      </svg>
      <div className="fcu-readouts">
        <div><span>loopClosed(parts)</span><strong className={closed ? 'fcu-ok-text' : 'fcu-no-text'}>{String(closed)}</strong></div>
        <div><span>firstGap(parts)</span><strong>{gap}{gap >= 0 ? ` (${parts[gap].name})` : ''}</strong></div>
        <div><span>lamp</span><strong className={lit ? 'fcu-ok-text' : ''}>{lit ? 'lit' : 'dark'}</strong></div>
      </div>
      <p className="fcu-muted fcu-parts-line">parts = [{parts.map((p, i) => <span key={i}>{i ? ', ' : ''}<code className={fns.conducts(p) ? 'fcu-bit-on' : 'fcu-no-text'}>{p.name}</code></span>)}] · the number before each name in the drawing is that part's position.</p>
    </div>
    {mode === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next part" /></div>}
  </div>
}
