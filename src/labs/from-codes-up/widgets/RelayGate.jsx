// Lesson 1.3: relays where the switches were. The inputs are wires into the coils; the feed passes
// through the contacts. In a row, side by side, and optionally a third relay whose coil is driven by
// the output, which is what makes these circuits gates. Step mode reveals every event in the order it
// physically happens: current in a coil, the magnet pulling the arm, the contacts passing the feed.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit, OutLamp, RelayUnit, relayCoilIn, relayFeed, relayOut } from './logic.jsx'
import { Wire } from './schematic.jsx'

function Source({ x, y }) {
  return <g><circle cx={x} cy={y} r={9} className="fcu-source-dot" /><text x={x} y={y + 4} textAnchor="middle" className="fcu-sym-letter">+</text></g>
}

function InputLead({ from, label, value, live }) {
  const [x, y] = from
  return <g>
    <Wire points={[[x, y], [x, y + 18]]} live={live} />
    <text x={x} y={y + 34} textAnchor="middle" className="fcu-input-label">{label} = {value ? 1 : 0}</text>
  </g>
}

export default function RelayGateWidget({ fns }) {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  const [wiring, setWiring] = useState('row')
  const [chain, setChain] = useState(false)
  const [mode, setMode] = useState('free')
  const row = wiring === 'row'
  const afterA = fns.relay(a, true)
  const out = row ? fns.relaysInRow(a, b) : fns.relaysSideBySide(a, b)
  const chainOut = fns.relay(out, true)

  const frames = useMemo(() => {
    const live = v => (v ? 'live' : 'dead')
    const f = [{ k: 0, say: `Every arm at rest. The battery's + is wired to ${row ? 'relay A\'s pivot' : 'both pivots'}. Input A is ${live(a)}, input B is ${live(b)}.` }]
    if (row) {
      f.push({ k: 1, say: a ? 'Input A is live: current flows through coil A, and its iron core becomes a magnet.' : 'Input A is dead: no current in coil A, no magnet.' })
      f.push({ k: 2, say: a ? 'The magnet pulls A\'s arm down onto its contact. The live feed passes through to relay B\'s pivot.' : 'A\'s spring holds its arm up, off its contact. Nothing reaches relay B\'s pivot.' })
      f.push({ k: 3, say: b ? 'Input B is live: coil B becomes a magnet.' : 'Input B is dead: coil B stays unmagnetised.' })
      f.push({ k: 4, say: b ? (afterA ? 'B\'s arm comes down onto its contact and passes the feed that came through A. The output is live.' : 'B\'s arm comes down, but the feed it would pass is dead (A\'s arm is up). The output is dead.') : 'B\'s arm stays up. Whatever reached it stops here: the output is dead.' })
    } else {
      f.push({ k: 1, say: `Each coil has its own input. Coil A is ${a ? 'magnetised' : 'not magnetised'}; coil B is ${b ? 'magnetised' : 'not magnetised'}.` })
      f.push({ k: 2, say: `Arms: A ${a ? 'down, passing the battery' : 'up'}, B ${b ? 'down, passing the battery' : 'up'}. Both pivots are fed straight from the battery.` })
      f.push({ k: 4, say: out ? `The two outputs are joined, so one live branch is enough: the output is live.` : 'Neither branch passes anything: the output is dead.' })
    }
    if (chain) {
      f.push({ k: 5, say: out ? 'The output wire is the input of relay C: current flows in coil C. The gate\'s output is working another relay.' : 'The output is dead, so coil C gets nothing.' })
      f.push({ k: 6, say: out ? 'C\'s arm comes down, and C\'s own battery feed lights the lamp. A chain of gates, as deep as you like.' : 'C\'s arm stays up; the lamp stays dark.' })
    }
    return f
  }, [a, b, row, chain, out, afterA])
  const steps = useSteps(frames, `${a}${b}${wiring}${chain}`, 1300)
  const k = mode === 'step' ? steps.frame.k : 9
  const now = mode === 'step' ? steps.frame.k : -1

  // what is revealed at stage k
  const coilA = a && k >= 1, pullA = a && k >= 2
  const coilB = b && k >= (row ? 3 : 1), pullB = b && k >= (row ? 4 : 2)
  const outLive = out && k >= 4
  const coilC = out && chain && k >= 5, pullC = coilC && k >= 6

  const H = row ? 250 : 330
  const ax = 80, ay = row ? 90 : 80
  const bx = row ? 250 : 80, by = row ? 90 : 230
  const joinX = row ? 360 : 200, joinY = row ? 99 : 155
  const cx = joinX + 100, cy = joinY - 9
  const W = chain ? cx + 170 : joinX + 90

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Relay gate widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Work the inputs</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step through every event</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <Bit label="A" value={a} onChange={setA} /><Bit label="B" value={b} onChange={setB} />
        <div className="fcu-examples" role="radiogroup" aria-label="Wiring">
          <button type="button" role="radio" aria-checked={row} className={row ? 'fcu-on' : ''} onClick={() => setWiring('row')}>in a row</button>
          <button type="button" role="radio" aria-checked={!row} className={!row ? 'fcu-on' : ''} onClick={() => setWiring('side')}>side by side</button>
        </div>
        <label className="fcu-check"><input type="checkbox" checked={chain} onChange={e => setChain(e.target.checked)} /> output drives relay C</label>
      </div>
      <div className="fcu-hscroll fcu-chain" tabIndex={0} aria-label="Relay schematic">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ width: W, height: H, maxWidth: 'none' }} className="fcu-schematic" role="img"
          aria-label={`Relays ${row ? 'in a row' : 'side by side'}: A ${a ? 1 : 0}, B ${b ? 1 : 0}, output ${out ? 'live' : 'dead'}${chain ? `, relay C ${chainOut ? 'lights the lamp' : 'stays off'}` : ''}`}>
          {row ? <>
            <Source x={30} y={ay} /><Wire points={[[39, ay], relayFeed(ax, ay)]} live />
            <RelayUnit x={ax} y={ay} pulled={pullA} coilLive={coilA} feed label="relay A" now={now === 1 || now === 2} />
            <Wire points={[relayOut(ax, ay), [200, ay + 9], [200, by], relayFeed(bx, by)]} live={afterA && k >= 2} />
            <RelayUnit x={bx} y={by} pulled={pullB} coilLive={coilB} feed={afterA && k >= 2} label="relay B" now={now === 3 || now === 4} />
          </> : <>
            <Source x={22} y={(ay + by) / 2} />
            <Wire points={[[31, (ay + by) / 2], [44, (ay + by) / 2], [44, ay], relayFeed(ax, ay)]} live />
            <Wire points={[[44, (ay + by) / 2], [44, by], relayFeed(bx, by)]} live />
            <RelayUnit x={ax} y={ay} pulled={pullA} coilLive={coilA} feed label="relay A" now={now === 1 || now === 2} />
            <RelayUnit x={bx} y={by} pulled={pullB} coilLive={coilB} feed label="relay B" now={now === 1 || now === 2} />
            <Wire points={[relayOut(ax, ay), [joinX, ay + 9], [joinX, joinY]]} live={a && k >= 2} />
            <Wire points={[relayOut(bx, by), [joinX, by + 9], [joinX, joinY]]} live={b && k >= 2} />
          </>}
          <InputLead from={relayCoilIn(ax, ay)} label="input A" value={a} live={coilA} />
          <InputLead from={relayCoilIn(bx, by)} label="input B" value={b} live={coilB} />
          {!chain && <><Wire points={row ? [relayOut(bx, by), [joinX + 30, joinY]] : [[joinX, joinY], [joinX + 30, joinY]]} live={outLive} /><OutLamp x={joinX + 44} y={joinY} on={outLive} /></>}
          {chain && <>
            <Wire points={[row ? relayOut(bx, by) : [joinX, joinY], [joinX + 40, joinY], [joinX + 40, cy + 92], [relayCoilIn(cx, cy)[0], cy + 92], relayCoilIn(cx, cy)]} live={outLive} />
            <text x={joinX + 46} y={joinY - 8} className="fcu-sym-small">output → C's coil</text>
            <Source x={cx - 40} y={cy} /><Wire points={[[cx - 31, cy], relayFeed(cx, cy)]} live />
            <RelayUnit x={cx} y={cy} pulled={pullC} coilLive={coilC} feed label="relay C" now={now >= 5} />
            <Wire points={[relayOut(cx, cy), [cx + 110, cy + 9]]} live={pullC} />
            <OutLamp x={cx + 124} y={cy + 9} on={pullC} label="lamp" />
          </>}
        </svg>
      </div>
      <div className="fcu-readouts">
        <div><span>{row ? 'relaysInRow(A, B)' : 'relaysSideBySide(A, B)'}</span><strong className={out ? 'fcu-ok-text' : ''}>{String(out)}</strong></div>
        <div><span>relay(A, true)</span><strong>{String(afterA)}</strong></div>
        <div><span>{chain ? 'relay(output, true)' : 'its table'}</span><strong>{chain ? String(chainOut) : row ? 'AND' : 'OR'}</strong></div>
      </div>
    </div>
    {mode === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next event" /></div>}
  </div>
}
