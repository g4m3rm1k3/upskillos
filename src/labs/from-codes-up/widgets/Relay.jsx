// Lesson 0.6: a relayed line. Each leg is its own loop: a cell, a switch (the sender's key on the first
// leg, a relay's contacts after that), the line, and the coil at its far end (the next relay, or the
// sounder at the very end). A dashed line joins each coil to the contacts its magnet works. Press the key
// and the signal travels leg by leg, each relay taking a moment to move; or step through every event.
import { useEffect, useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Cell, Coil, Ground, Link, Resistor, Switch, Wire } from './schematic.jsx'

const PULL = 0.06, LEG_W = 250, RELAY_MS = 450
const fmt = a => `${(Math.round(a * 1000) / 1000).toFixed(3)} A`

function Leg({ k, km, amps, powered, pulled, last, closed }) {
  const x = k * LEG_W
  const live = powered && amps > 0
  const speed = Math.max(0.25, Math.min(3, 0.18 / Math.max(amps, 0.001)))
  return <g>
    <text x={x + 12} y={16} className="fcu-sym-title">{k === 0 ? 'Sender' : `Station ${k}`}</text>
    <Cell x={x + 30} y={110} label="" />
    <Wire points={[[x + 30, 84], [x + 30, 60], [x + 50, 60]]} live={live} speed={speed} />
    <Switch x1={x + 50} x2={x + 88} y={60} closed={closed} label={k === 0 ? 'key' : 'contacts'} />
    <Wire points={[[x + 88, 60], [x + 98, 60]]} live={live} speed={speed} />
    <Resistor x1={x + 98} x2={x + 178} y={60} label={`${km} km`} live={live} speed={speed} />
    <Wire points={[[x + 178, 60], [x + 186, 60]]} live={live} speed={speed} />
    <Coil x1={x + 186} x2={x + 236} y={60} label={last ? 'sounder' : 'relay coil'} magnet={live} />
    <Wire points={[[x + 236, 60], [x + 244, 60], [x + 244, 150]]} live={live} speed={speed} />
    <Ground x={x + 244} y={160} />
    <Wire points={[[x + 30, 136], [x + 30, 150]]} live={live} speed={speed} />
    <Ground x={x + 30} y={160} />
    {!last && <Link x1={x + 211} y1={44} x2={x + LEG_W + 69} y2={44} on={pulled} />}
    <g transform={`translate(${x + 60}, 190)`}>
      <rect x={0} y={-8} width={150} height={8} rx={3} className="fcu-track" />
      <rect x={0} y={-8} width={Math.min(150, (amps / 0.3) * 150)} height={8} rx={3} className={amps >= PULL ? 'fcu-ok-fill' : amps > 0 ? 'fcu-no-fill' : 'fcu-track'} />
      <line x1={(PULL / 0.3) * 150} y1={-12} x2={(PULL / 0.3) * 150} y2={4} className="fcu-threshold" />
      <text x={0} y={14} className="fcu-sym-small">{powered ? fmt(amps) : '—'}</text>
    </g>
  </g>
}

export default function RelayWidget({ fns }) {
  const [total, setTotal] = useState(60)
  const [leg, setLeg] = useState(16)
  const [mode, setMode] = useState('free')
  const [held, setHeld] = useState(false)
  const [reached, setReached] = useState(0)
  const currents = fns.relayChain(total, leg)
  const kms = useMemo(() => { const out = []; let left = total; while (left > 0) { const k = Math.min(leg, left); out.push(k); left -= k } return out }, [total, leg])
  const arrives = fns.arrives(total, leg)

  // Free mode: while the key is held, the signal reaches one more leg each RELAY_MS, the time an arm takes to move.
  useEffect(() => {
    if (mode !== 'free') return
    if (!held) { setReached(0); return }
    if (reached >= currents.length) return
    const t = setTimeout(() => setReached(r => r + 1), reached === 0 ? 0 : RELAY_MS)
    return () => clearTimeout(t)
  }, [held, reached, currents.length, mode])

  const frames = useMemo(() => {
    const out = [{ reached: 0, closedUpTo: -1, say: `Key up. ${currents.length} leg${currents.length === 1 ? '' : 's'} of ${kms.join(', ')} km. Every leg has its own cell, and every leg is a separate loop.` }]
    currents.forEach((a, k) => {
      out.push({ reached: k + 1, closedUpTo: k, say: k === 0
        ? `Press the key: leg 1's loop closes. Its own cell drives 12 ÷ (40 + ${kms[0] * 10}) = ${fmt(a)} through ${kms[0]} km into the coil at its far end.`
        : a > 0 ? `Station ${k}'s contacts are closed, so its own fresh cell drives leg ${k + 1}: ${fmt(a)}.` : `Station ${k}'s contacts stayed open: leg ${k + 1}'s loop is broken, so no current flows on it.` })
      const lastLeg = k === currents.length - 1
      const pulled = a >= PULL
      out.push({ reached: k + 1, closedUpTo: pulled && !lastLeg ? k + 1 : k, say: lastLeg
        ? pulled ? `The sounder at the end gets ${fmt(a)}: its magnet beats the spring. Click! The message arrived.` : `The sounder at the end gets ${fmt(a)}: too weak. The message is lost.`
        : pulled ? `${fmt(a)} through station ${k + 1}'s relay coil makes a magnet strong enough to beat the spring: the arm drops and closes the contacts of the next leg.` : `${fmt(a)} is too weak to beat station ${k + 1}'s spring: the arm stays up, the contacts stay open, and everything after this point stays dead.` })
    })
    return out
  }, [currents.join(','), kms.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, `${total}:${leg}`, 1300)

  const reachedNow = mode === 'step' ? steps.frame.reached : reached
  // A leg's switch: the key for leg 1; for a later leg, the contacts worked by the coil at the end of the
  // leg before, closed once that relay's arm has had time to move (when the signal reaches this leg).
  const isClosed = k => mode === 'step' ? k <= steps.frame.closedUpTo
    : k === 0 ? held : held && reached >= k + 1 && currents[k - 1] >= PULL
  const width = currents.length * LEG_W + 10

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Relay line widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Use the key</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step through every event</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-sliders">
        <label className="fcu-slider">Whole line: <strong>{total} km</strong><input type="range" min={4} max={120} value={total} onChange={e => setTotal(Number(e.target.value))} /></label>
        <label className="fcu-slider">A station every: <strong>{leg} km</strong><input type="range" min={6} max={30} value={leg} onChange={e => setLeg(Number(e.target.value))} /></label>
        <div className="fcu-readouts">
          <div><span>legs</span><strong>{currents.length}</strong></div>
          <div><span>stations</span><strong>{Math.max(0, currents.length - 1)}</strong></div>
          <div><span>arrives?</span><strong className={arrives ? 'fcu-ok-text' : 'fcu-no-text'}>{arrives ? 'yes' : 'no'}</strong></div>
        </div>
      </div>
      <div className="fcu-hscroll fcu-chain" tabIndex={0} aria-label="Relay line schematic; scroll sideways for more stations">
        <svg viewBox={`0 0 ${width} 210`} width={width} height={210} style={{ width, height: 210, maxWidth: 'none' }} className="fcu-schematic" role="img" aria-label={`Relay line: ${currents.map((a, k) => `leg ${k + 1} ${fmt(a)}`).join(', ')}`}>
          {currents.map((a, k) => <Leg key={k} k={k} km={kms[k]} amps={a} last={k === currents.length - 1}
            powered={k < reachedNow} pulled={k < reachedNow && a >= PULL} closed={isClosed(k)} />)}
        </svg>
      </div>
      {mode === 'free' && <button type="button" className={held ? 'fcu-morse-key fcu-down fcu-small-key' : 'fcu-morse-key fcu-small-key'} aria-label="Sender's key: hold to send"
        onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); setHeld(true) }} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}
        onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setHeld(true) } }} onKeyUp={() => setHeld(false)}>
        <span className="fcu-key-knob" />Hold the key</button>}
      {mode === 'free' && <p className="fcu-muted">Each relay's arm takes a moment to move (drawn here as {RELAY_MS} ms), so the signal ripples down the line. Real relays took a few thousandths of a second.</p>}
    </div>
    {mode === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next event" /></div>}
  </div>
}
