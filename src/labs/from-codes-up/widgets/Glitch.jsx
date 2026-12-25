// Lesson 1.10: delays and the glitch. A timing diagram of A, NOT A (late by the NOT's delay) and
// A AND NOT A, from the learner's notWave and andWave. Beside it, the NOT relay itself at the chosen
// tick: its coil follows A at once, but its arm is still where A was some ticks ago. Step mode moves
// one tick at a time and says what each part is doing.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { RelayUnit, WaveRow, relayFeed, relayOut } from './logic.jsx'
import { Wire } from './schematic.jsx'

const T = 12, ON = 4, TICK = 34, X0 = 100

export default function GlitchWidget({ fns }) {
  const [d, setD] = useState(2)
  const [andD, setAndD] = useState(0)
  const [cursor, setCursor] = useState(ON)
  const [mode, setMode] = useState('free')
  const a = useMemo(() => Array.from({ length: T }, (_, t) => t >= ON), [])
  const notA = fns.notWave(a, d)
  const out = fns.andWave(a, notA, andD)
  const glitch = out.filter(Boolean).length
  const ideal = a.map(() => false)

  const frames = useMemo(() => Array.from({ length: T }, (_, t) => {
    const armSeen = a[Math.max(0, t - d)]
    let say = `Tick ${t}. A is ${a[t] ? 'live' : 'dead'}.`
    if (a[t] && !armSeen) say += ` Coil live, but the NOT's arm is still up (it shows A from tick ${Math.max(0, t - d)}), so NOT A is still live.`
    else if (a[t]) say += ' The NOT\'s arm has been pulled down: NOT A is dead.'
    else say += ' The NOT\'s arm rests against its top contact: NOT A is live.'
    say += out[t] ? ` AND sees two live inputs${andD ? ` (${andD} tick${andD === 1 ? '' : 's'} ago)` : ''}: the output is live, a glitch.` : ' The AND\'s output is dead.'
    return { t, say }
  }), [a, d, andD, out])
  const steps = useSteps(frames, `${d}:${andD}`, 900)
  const tick = mode === 'step' ? steps.frame.t : cursor
  const coil = a[tick]
  const arm = a[Math.max(0, tick - d)]

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Glitch widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Set the delays</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step tick by tick</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-sliders">
        <label className="fcu-slider">NOT gate's delay: <strong>{d} tick{d === 1 ? '' : 's'}</strong><input type="range" min={0} max={5} value={d} onChange={e => setD(Number(e.target.value))} /></label>
        <label className="fcu-slider">AND gate's delay: <strong>{andD} tick{andD === 1 ? '' : 's'}</strong><input type="range" min={0} max={3} value={andD} onChange={e => setAndD(Number(e.target.value))} /></label>
      </div>
      <div className="fcu-readouts fcu-mb">
          <div><span>glitch ticks</span><strong className={glitch ? 'fcu-no-text' : 'fcu-ok-text'}>{glitch}</strong></div>
          <div><span>glitchLength({d})</span><strong>{fns.glitchLength(d)}</strong></div>
          <div><span>tick</span><strong>{tick}</strong></div>
      </div>
      <div className="fcu-glitch-row">
        <div className="fcu-hscroll fcu-chain fcu-grow">
          <svg viewBox={`0 0 ${X0 + T * TICK + 20} 260`} width={X0 + T * TICK + 20} height={260} style={{ width: X0 + T * TICK + 20, height: 260, maxWidth: 'none' }} className="fcu-schematic fcu-timing" role="img"
            aria-label={`Timing diagram: A switches on at tick ${ON}; NOT A falls ${d} ticks later; the output is live for ${glitch} ticks.`}
            onClick={e => { if (mode !== 'free') return; const r = e.currentTarget.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * (X0 + T * TICK + 20); const t = Math.floor((x - X0) / TICK); if (t >= 0 && t < T) setCursor(t) }}>
            {Array.from({ length: T }, (_, t) => <g key={t}>
              <rect x={X0 + t * TICK} y={8} width={TICK} height={232} className={t % 2 ? 'fcu-band fcu-alt' : 'fcu-band'} />
              <text x={X0 + t * TICK + TICK / 2} y={254} textAnchor="middle" className="fcu-sym-small">{t}</text>
            </g>)}
            <rect x={X0 + tick * TICK} y={8} width={TICK} height={232} className="fcu-now-slot" />
            <WaveRow values={a} label="A" y={22} x0={X0} tick={TICK} cursor={tick} />
            <WaveRow values={notA} label="NOT A" y={78} x0={X0} tick={TICK} cursor={tick} />
            <WaveRow values={out} label="A AND NOT A" y={134} x0={X0} tick={TICK} cursor={tick} warn={out} />
            <WaveRow values={ideal} label="logic says" y={190} x0={X0} tick={TICK} />
          </svg>
        </div>
        <div className="fcu-relay-at">
          <svg viewBox="0 0 200 170" className="fcu-schematic" role="img" aria-label={`The NOT relay at tick ${tick}: coil ${coil ? 'live' : 'dead'}, arm ${arm ? 'pulled' : 'up'}`}>
            <text x={8} y={16} className="fcu-sym-title">The NOT relay, tick {tick}</text>
            <circle cx={22} cy={70} r={8} className="fcu-source-dot" /><text x={22} y={74} textAnchor="middle" className="fcu-sym-letter">+</text>
            <Wire points={[[30, 70], relayFeed(60, 70)]} live />
            <RelayUnit x={60} y={70} pulled={arm} coilLive={coil} kind="break" feed />
            <Wire points={[relayOut(60, 70, 'break'), [184, 59]]} live={!arm} />
            <text x={12} y={164} className="fcu-sym-small">{coil && !arm ? 'arm still moving' : coil ? 'arm pulled' : 'arm at rest'}</text>
          </svg>
        </div>
      </div>
      <p className="fcu-muted">{mode === 'free' ? 'Click a tick in the diagram to look at it. ' : ''}The red band is the glitch: an output that logic says can never be live. It lasts as long as the NOT is late; the AND's own delay only shifts it.</p>
    </div>
    {mode === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next tick" /></div>}
  </div>
}
