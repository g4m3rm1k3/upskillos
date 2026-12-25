// Stage 2's memory widgets, each a circuit for SimView (Sim.jsx), which runs it through the learner's
// step function. The circuits are written out here as data, the same data the lessons have the
// learner type, so what is drawn is exactly what is simulated.
import { useState } from 'react'
import { SimView } from './Sim.jsx'

const OR_HOLD = { q: { gate: 'OR', ins: ['set', 'q'] } }
const AND_HOLD = { q: { gate: 'AND', ins: ['keep', 'q'] } }
const SR = { q: { gate: 'NAND', ins: ['notS', 'qBar'] }, qBar: { gate: 'NAND', ins: ['notR', 'q'] } }
const D = { notD: { gate: 'NOT', ins: ['d'] }, notS: { gate: 'NAND', ins: ['d', 'en'] }, notR: { gate: 'NAND', ins: ['notD', 'en'] }, q: { gate: 'NAND', ins: ['notS', 'qBar'] }, qBar: { gate: 'NAND', ins: ['notR', 'q'] } }

function latchGates(p, d, en) {
  return { [`${p}notD`]: { gate: 'NOT', ins: [d] }, [`${p}notS`]: { gate: 'NAND', ins: [d, en] }, [`${p}notR`]: { gate: 'NAND', ins: [`${p}notD`, en] }, [`${p}q`]: { gate: 'NAND', ins: [`${p}notS`, `${p}qBar`] }, [`${p}qBar`]: { gate: 'NAND', ins: [`${p}notR`, `${p}q`] } }
}
const FF = { notClk: { gate: 'NOT', ins: ['clk'] }, ...latchGates('m.', 'd', 'notClk'), ...latchGates('s.', 'm.q', 'clk') }
const power = c => Object.fromEntries(Object.keys(c).map(w => [w, !w.endsWith('q')]))

const crossLanes = (q, qBar) => ({ [`${qBar}>${q}`]: { y: 92, out: 22, back: 14 }, [`${q}>${qBar}`]: { y: 104, out: 12, back: 24 } })

function Tabs({ tabs, value, onChange, label }) {
  return <div className="fcu-tabs" role="tablist" aria-label={label}>
    {tabs.map(([id, text]) => <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)}>{text}</button>)}
  </div>
}

export function FeedbackWidget({ fns }) {
  const [which, setWhich] = useState('or')
  const or = which === 'or'
  return <div className="fcu-widget">
    <Tabs label="Feedback circuit" value={which} onChange={setWhich} tabs={[['or', 'OR fed by itself'], ['and', 'AND fed by itself']]} />
    <div className="fcu-panel">
      {or ? <SimView key="or" fns={fns} circuit={OR_HOLD} start={{ set: false, q: false }}
        controls={[{ name: 'set', kind: 'hold', label: 'hold set' }]} waves={['set', 'q']}
        layout={{ width: 380, height: 136, inputs: { set: [70, 31] }, gates: { q: [150, 20] }, lanes: { 'q>q': { y: 100, out: 20, back: 24 } }, labels: [{ x: 160, y: 124, text: 'q goes back into the OR' }] }}
        presets={[{ label: 'start again with q = 0', values: { q: false } }]}
        note="Hold set for a moment, then let go: q stays on. Nothing in this circuit can turn it off: use the button to start again." />
        : <SimView key="and" fns={fns} circuit={AND_HOLD} start={{ keep: true, q: true }}
          controls={[{ name: 'keep', kind: 'low', label: 'pull keep dead' }]} waves={['keep', 'q']}
          layout={{ width: 380, height: 130, inputs: { keep: [70, 31] }, gates: { q: [150, 20] }, lanes: { 'q>q': { y: 100, out: 20, back: 24 } } }}
          presets={[{ label: 'start again with q = 1', values: { q: true } }]}
          note="The mirror image: q starts on and holds itself on through the AND until keep is pulled dead for a moment. Then it is off for good." />}
    </div>
  </div>
}

export function SrLatchWidget({ fns }) {
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <SimView fns={fns} circuit={SR} start={{ notS: true, notR: true, q: false, qBar: true }}
        controls={[{ name: 'notS', kind: 'low', label: 'pull notS dead (set)' }, { name: 'notR', kind: 'low', label: 'pull notR dead (reset)' }]}
        waves={['notS', 'notR', 'q', 'qBar']}
        layout={{ width: 420, height: 200, inputs: { notS: [80, 31], notR: [80, 169] }, gates: { q: [170, 20], qBar: [170, 140] }, lanes: crossLanes('q', 'qBar') }}
        presets={[{ label: 'held 0', values: { q: false, qBar: true } }, { label: 'held 1', values: { q: true, qBar: false } }, { label: 'both released together (q = qBar = 1)', values: { q: true, qBar: true, notS: true, notR: true } }]}
        note="Each NAND's output is the other's input. Pull one control dead for a moment to set or reset; let go and the two gates hold each other. The last button starts it the way it is left after both controls are released at the same moment." />
    </div>
  </div>
}

export function DLatchWidget({ fns }) {
  const [clocked, setClocked] = useState(false)
  const layout = { width: 560, height: 230, inputs: { d: [70, 31], en: [70, 110] }, gates: { notD: [120, 170], notS: [260, 20], notR: [260, 130], q: [410, 20], qBar: [410, 130] }, lanes: crossLanes('q', 'qBar') }
  const start = { d: false, en: false, notD: true, notS: true, notR: true, q: false, qBar: true }
  return <div className="fcu-widget">
    <Tabs label="Enable" value={clocked ? 'clock' : 'hand'} onChange={v => setClocked(v === 'clock')} tabs={[['hand', 'Work en by hand'], ['clock', 'Let a clock drive en']]} />
    <div className="fcu-panel">
      {clocked
        ? <SimView key="clock" fns={fns} circuit={D} start={start} layout={layout} controls={[{ name: 'd', kind: 'toggle' }]} auto={{ en: t => Math.floor(t / 5) % 2 === 1 }} waves={['en', 'd', 'q']}
          note="en is now a clock: five ticks dead, five live. Change d at any time; q takes d's value only while en is live, and holds it while en is dead." />
        : <SimView key="hand" fns={fns} circuit={D} start={start} layout={layout} controls={[{ name: 'd', kind: 'toggle' }, { name: 'en', kind: 'toggle' }]} waves={['en', 'd', 'notS', 'notR', 'q']}
          note="With en dead, notS and notR both stay live and the latch holds. With en live, one of them goes dead (which one depends on d), and q follows d." />}
    </div>
  </div>
}

export function FlipFlopWidget({ fns }) {
  const layout = {
    width: 930, height: 320,
    inputs: { d: [70, 31], clk: [70, 290] },
    gates: { notClk: [120, 250], 'm.notD': [120, 170], 'm.notS': [260, 20], 'm.notR': [260, 130], 'm.q': [400, 20], 'm.qBar': [400, 130], 's.notD': [540, 170], 's.notS': [680, 20], 's.notR': [680, 130], 's.q': [820, 20], 's.qBar': [820, 130] },
    lanes: { ...crossLanes('m.q', 'm.qBar'), ...crossLanes('s.q', 's.qBar') },
    groups: [{ x: 104, y: 4, w: 400, h: 222, label: 'master latch: open while the clock is dead' }, { x: 524, y: 4, w: 400, h: 222, label: 'slave latch: open while the clock is live' }],
  }
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <SimView fns={fns} circuit={FF} start={{ ...power(FF), d: false, clk: false }} layout={layout}
        controls={[{ name: 'd', kind: 'toggle' }]} auto={{ clk: t => Math.floor(t / 7) % 2 === 1 }} waves={['clk', 'd', 'm.q', 's.q']}
        note="The clock runs by itself: seven ticks dead, seven live. Change d while the clock is live and watch: the master is closed, so s.q ignores it. s.q changes only just after the clock rises." />
    </div>
  </div>
}
