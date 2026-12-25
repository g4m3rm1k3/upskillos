// Lesson 0.5: a telegraph line. The circuit as a schematic (cell, key, the line as a resistance, ammeter,
// the sounder's coil, earth at both ends), a cut-away of the sounder (coil, iron core, arm, spring) with
// the magnet's pull drawn against the spring's, a graph of current against length with a draggable point,
// and a step mode that walks one press of the key event by event.
import { useMemo, useRef, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Ammeter, Cell, Coil, Ground, Resistor, Switch, Wire } from './schematic.jsx'

const VOLTS = 12, COIL = 40, PULL = 0.06, MAX_KM = 40
const fmt = a => `${(Math.round(a * 1000) / 1000).toFixed(3)} A`
// Drift speed of the drawn charge: faster for more current (seconds per dash cycle).
const speedFor = amps => Math.max(0.25, Math.min(3, 0.18 / Math.max(amps, 0.001)))

function Schematic({ km, closed, amps, flowing, magnet }) {
  const live = closed && flowing
  const s = speedFor(amps)
  return <svg viewBox="0 0 660 200" className="fcu-schematic" role="img" aria-label={`Schematic: 12 volt cell, key ${closed ? 'closed' : 'open'}, ${km} km of line, ammeter, sounder coil, earth return. Current ${live ? fmt(amps) : 'none'}.`}>
    <text x={40} y={18} className="fcu-sym-title">Sending station</text>
    <text x={620} y={18} textAnchor="end" className="fcu-sym-title">Receiving station</text>
    <Cell x={60} y={110} />
    <Wire points={[[60, 84], [60, 60], [100, 60]]} live={live} speed={s} />
    <Switch x1={100} x2={150} y={60} closed={closed} label="key" />
    <Wire points={[[150, 60], [180, 60]]} live={live} speed={s} />
    <Resistor x1={180} x2={420} y={60} label={`line: ${km} km × 10 Ω = ${km * 10} Ω`} live={live} speed={s} />
    <Wire points={[[420, 60], [446, 60]]} live={live} speed={s} />
    <Ammeter x={460} y={60} value={live ? fmt(amps) : '0 A'} />
    <Wire points={[[474, 60], [510, 60]]} live={live} speed={s} />
    <Coil x1={510} x2={590} y={60} label="sounder coil 40 Ω" magnet={magnet} />
    <Wire points={[[590, 60], [620, 60], [620, 150]]} live={live} speed={s} />
    <Ground x={620} y={160} />
    <Wire points={[[60, 136], [60, 150]]} live={live} speed={s} />
    <Ground x={60} y={160} />
    <line x1={80} y1={180} x2={600} y2={180} className="fcu-earth" />
    <text x={340} y={194} textAnchor="middle" className="fcu-sym-label">the earth carries the return half of the loop</text>
  </svg>
}

function Sounder({ amps, flowing, armDown }) {
  const pull = flowing ? amps / PULL : 0 // 1.0 = exactly the spring's force
  const angle = armDown ? 0 : -9
  return <svg viewBox="0 0 320 190" className="fcu-sounder" role="img" aria-label={`Sounder: magnet pull ${Math.round(pull * 100)}% of the spring's force; arm ${armDown ? 'down: click' : 'up'}`}>
    <text x={10} y={16} className="fcu-sym-title">Inside the sounder</text>
    {flowing && <ellipse cx={110} cy={98} rx={58} ry={30} className="fcu-field" style={{ opacity: Math.min(0.9, pull * 0.5) }} />}
    <rect x={92} y={86} width={36} height={70} className="fcu-core-iron" />
    {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={84} y={92 + i * 10} width={52} height={6} rx={3} className={flowing ? 'fcu-winding fcu-magnet' : 'fcu-winding'} />)}
    <g transform={`rotate(${angle} 40 76)`}>
      <rect x={40} y={70} width={190} height={10} rx={3} className="fcu-arm" />
      <circle cx={40} cy={75} r={6} className="fcu-pivot" />
    </g>
    <path d={`M220,${armDown ? 70 : 52} q8,-6 0,-12 q-8,-6 0,-12 q8,-6 0,-12`} className="fcu-spring" />
    <line x1={220} y1={34} x2={220} y2={22} className="fcu-spring" />
    <text x={232} y={44} className="fcu-sym-label">spring</text>
    {armDown && <text x={240} y={92} className="fcu-click">click!</text>}
    <g transform="translate(10,168)">
      <text x={0} y={0} className="fcu-sym-small">pull</text>
      <rect x={34} y={-9} width={Math.min(240, pull * 120)} height={10} rx={3} className={armDown ? 'fcu-ok-fill' : 'fcu-no-fill'} />
      <line x1={154} y1={-14} x2={154} y2={6} className="fcu-threshold" />
      <text x={158} y={16} className="fcu-sym-small">spring's force</text>
    </g>
  </svg>
}

function Graph({ fns, km, setKm }) {
  const ref = useRef(null)
  const W = 640, H = 180, L = 46, R = 14, T = 12, B = 30
  const maxA = VOLTS / COIL
  const xOf = k => L + ((W - L - R) * k) / MAX_KM
  const yOf = a => T + (H - T - B) * (1 - a / maxA)
  const pts = []
  for (let k = 0; k <= MAX_KM; k += 0.5) pts.push([xOf(k), yOf(fns.current(VOLTS, COIL + fns.wireOhms(k)))])
  const a = fns.current(VOLTS, COIL + fns.wireOhms(km))
  const drag = e => {
    const box = ref.current.getBoundingClientRect()
    const k = Math.round(((e.clientX - box.left) / box.width * W - L) / (W - L - R) * MAX_KM)
    setKm(Math.max(0, Math.min(MAX_KM, k)))
  }
  return <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="fcu-graph" role="img" aria-label={`Current against line length. At ${km} km: ${fmt(a)}.`}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag(e) }} onPointerMove={e => { if (e.buttons) drag(e) }}>
    <rect x={L} y={T} width={xOf(fns.maxKm ? fns.maxKm() : 16) - L} height={H - T - B} className="fcu-zone-ok" />
    <line x1={L} y1={yOf(PULL)} x2={W - R} y2={yOf(PULL)} className="fcu-threshold" />
    <text x={W - R} y={yOf(PULL) - 5} textAnchor="end" className="fcu-sym-small">0.06 A: the least that clicks</text>
    <line x1={L} y1={H - B} x2={W - R} y2={H - B} className="fcu-axis" />
    <line x1={L} y1={T} x2={L} y2={H - B} className="fcu-axis" />
    {[0, 10, 20, 30, 40].map(k => <text key={k} x={xOf(k)} y={H - B + 16} textAnchor="middle" className="fcu-sym-small">{k} km</text>)}
    {[0, 0.1, 0.2, 0.3].map(v => <text key={v} x={L - 6} y={yOf(v) + 4} textAnchor="end" className="fcu-sym-small">{v}</text>)}
    <polyline points={pts.map(p => p.join(',')).join(' ')} className="fcu-curve" />
    <line x1={xOf(km)} y1={T} x2={xOf(km)} y2={H - B} className="fcu-cursor" />
    <circle cx={xOf(km)} cy={yOf(a)} r={7} className={a >= PULL ? 'fcu-handle fcu-ok' : 'fcu-handle fcu-no'} />
  </svg>
}

export default function TelegraphWidget({ fns }) {
  const [km, setKm] = useState(10)
  const [mode, setMode] = useState('free')
  const [held, setHeld] = useState(false)
  const amps = fns.current(VOLTS, COIL + fns.wireOhms(km))
  const clicks = fns.sounderClicks(km)
  const frames = useMemo(() => [
    { closed: false, flowing: false, magnet: false, arm: false, say: 'Key up: there is a gap in the loop at the key, so no electrons can drift anywhere. No current.' },
    { closed: true, flowing: false, magnet: false, arm: false, say: 'Press the key: its contacts touch, and the loop is complete: cell → key → line → coil → earth → back to the cell.' },
    { closed: true, flowing: true, magnet: false, arm: false, say: `The cell's push drives a current round the whole loop at once. Resistances in series add: 40 + ${km * 10} = ${40 + km * 10} Ω. Ohm's law: 12 ÷ ${40 + km * 10} = ${fmt(amps)}.` },
    { closed: true, flowing: true, magnet: true, arm: false, say: `The current flows round and round the coil's turns, and each turn makes a magnetic field. They add up, and the iron core strengthens them: the coil is now a magnet, with a pull of ${Math.round((amps / PULL) * 100)}% of the spring's force.` },
    { closed: true, flowing: true, magnet: true, arm: clicks, say: clicks ? 'The pull beats the spring: the arm snaps down onto the core. Click!' : 'The pull is weaker than the spring: the arm stays up. The far end hears nothing.' },
    { closed: false, flowing: false, magnet: false, arm: false, say: 'Release the key: the loop opens, the current stops everywhere, the coil stops being a magnet, and the spring lifts the arm.' },
  ], [km, amps, clicks])
  const steps = useSteps(frames, `${km}`, 1400)
  const f = mode === 'step' ? steps.frame : { closed: held, flowing: held, magnet: held, arm: held && clicks }

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Telegraph widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Use the key</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step through one press</button>
    </div>
    <div className="fcu-panel">
      <label className="fcu-slider">Line length: <strong>{km} km</strong>
        <input type="range" min={0} max={MAX_KM} value={km} onChange={e => setKm(Number(e.target.value))} />
      </label>
      <Schematic km={km} closed={f.closed} amps={amps} flowing={f.flowing} magnet={f.magnet} />
    </div>
    <div className="fcu-widget-row">
      <div className="fcu-panel"><Sounder amps={amps} flowing={f.flowing} armDown={f.arm} /></div>
      <div className="fcu-panel fcu-step-panel">
        <div className="fcu-readouts">
          <div><span>total resistance</span><strong>{40 + km * 10} Ω</strong></div>
          <div><span>current</span><strong>{fmt(amps)}</strong></div>
          <div><span>sounder</span><strong className={clicks ? 'fcu-ok-text' : 'fcu-no-text'}>{clicks ? 'clicks' : 'too weak'}</strong></div>
        </div>
        {mode === 'free' ? <>
          <p className="fcu-muted">Hold the key and watch the schematic and the sounder: current flows only while the loop is closed.</p>
          <button type="button" className={held ? 'fcu-morse-key fcu-down fcu-small-key' : 'fcu-morse-key fcu-small-key'} aria-label="Telegraph key: hold to close the circuit"
            onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); setHeld(true) }} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}
            onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setHeld(true) } }} onKeyUp={() => setHeld(false)}>
            <span className="fcu-key-knob" />Hold the key</button>
        </> : <>
          <p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p>
          <StepButtons steps={steps} label="Next event" />
        </>}
      </div>
    </div>
    <div className="fcu-panel">
      <div className="fcu-eyebrow">Current for every length</div>
      <Graph fns={fns} km={km} setKm={setKm} />
      <p className="fcu-muted">Drag along the graph to change the length. Green: lengths where the sounder clicks. The curve flattens because the coil's 40 Ω is always there, and only the wire's part grows.</p>
    </div>
  </div>
}
