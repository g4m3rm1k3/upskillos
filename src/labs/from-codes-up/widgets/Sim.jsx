// A live gate-level simulator view for stage 2's widgets. It runs a circuit through the learner's own
// step function (or the lab's, until the lesson passes): playing, one tick every TICK_MS; or paused,
// one tick per press, with Back undoing a tick and a sentence saying which wires changed and why.
// The circuit is drawn from a layout: a box per gate at a given position, input pins on the left,
// and wires routed forward with an elbow, or backward (feedback) along a lane the layout names.
import { useEffect, useMemo, useRef, useState } from 'react'
import { StepButtons } from '../steps.jsx'
import { WaveRow } from './logic.jsx'
import { Wire } from './schematic.jsx'

const TICK_MS = 420, GW = 74, GH = 38, SHOWN = 22

const pinY = (part, k) => (part.ins.length === 1 ? GH / 2 : k === 0 ? 11 : GH - 11)

function route(from, to, lane) {
  const [sx, sy] = from, [tx, ty] = to
  if (tx > sx + 18) { const mx = Math.max(sx + 10, tx - 14); return [[sx, sy], [mx, sy], [mx, ty], [tx, ty]] }
  const y = typeof lane === 'object' ? lane.y : lane ?? Math.max(sy, ty) + 30
  const out = typeof lane === 'object' ? lane.out ?? 12 : 12, back = typeof lane === 'object' ? lane.back ?? 14 : 14
  return [[sx, sy], [sx + out, sy], [sx + out, y], [tx - back, y], [tx - back, ty], [tx, ty]]
}

/**
 * circuit: { wire: { gate, ins } }. layout: { gates: { wire: [x, y] }, inputs: { name: [x, y] },
 * lanes: { 'src>dst': y }, width, height, labels: [{ x, y, text }], groups: [{ x, y, w, h, label }] }.
 * controls: [{ name, kind: 'hold' | 'toggle', label }]. waves: wires shown in the timing diagram.
 * start: values at tick 0. auto: { name: fn(tick) } inputs driven by the widget (a clock).
 */
export function SimView({ fns, circuit, layout, controls, waves, start, auto = {}, note, presets = [] }) {
  const [history, setHistory] = useState([start])
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState({})
  const inputsRef = useRef({})
  const now = history[history.length - 1]
  const tick = history.length - 1

  const desired = t => {
    const v = {}
    for (const c of controls) v[c.name] = c.kind === 'hold' ? !!held[c.name] : c.kind === 'low' ? !held[c.name] : inputsRef.current[c.name] ?? !!start[c.name]
    for (const [name, f] of Object.entries(auto)) v[name] = f(t)
    return v
  }
  const advance = () => setHistory(h => {
    const cur = h[h.length - 1]
    const withInputs = { ...cur, ...desired(h.length - 1) }
    const next = fns.step(circuit, withInputs)
    const out = [...h.slice(0, -1), withInputs, { ...next, ...desired(h.length) }]
    return out.length > 400 ? out.slice(-400) : out
  })
  useEffect(() => {
    if (!playing) return
    const t = setInterval(advance, TICK_MS)
    return () => clearInterval(t)
  }) // re-armed each render so it sees the latest inputs and functions

  const setInput = (name, value) => {
    inputsRef.current[name] = value
    setHistory(h => [...h.slice(0, -1), { ...h[h.length - 1], [name]: value }])
  }
  const press = (c, down) => {
    setHeld(h => ({ ...h, [c.name]: down }))
    if (!playing) setInput(c.name, c.kind === 'low' ? !down : down)
  }
  const reset = (values = start) => { inputsRef.current = {}; setHeld({}); setHistory([values]) }

  const prev = history.length > 1 ? history[history.length - 2] : null
  const changed = prev ? Object.keys(circuit).filter(w => prev[w] !== now[w]) : []
  const why = prev && changed.length
    ? `Tick ${tick}: ${changed.map(w => { const p = circuit[w]; return `${w} became ${Number(now[w])}, because ${p.gate}(${p.ins.map(i => `${i}=${Number(prev[i])}`).join(', ')}) at tick ${tick - 1} is ${Number(now[w])}` }).join('; ')}.`
    : prev ? `Tick ${tick}: no gate's output changed. Every gate's answer agrees with what its output already shows: the circuit is at rest.` : 'Tick 0. Press Step to move one tick: every gate answers the values shown now, and its answer appears at the next tick.'

  const steps = {
    i: tick, last: playing ? tick : tick + 1, playing,
    next: advance,
    back: () => setHistory(h => (h.length > 1 ? h.slice(0, -1) : h)),
    reset: () => reset(),
    play: () => setPlaying(p => !p),
  }

  const outPt = w => (w in layout.gates ? [layout.gates[w][0] + GW, layout.gates[w][1] + GH / 2] : layout.inputs[w] ? [layout.inputs[w][0] + 10, layout.inputs[w][1]] : null)
  const recent = history.slice(-SHOWN)
  const firstTick = tick - recent.length + 1
  const tw = 24, x0 = 92
  const diagramW = x0 + SHOWN * tw + 16

  return <div className="fcu-sim">
    <div className="fcu-toggle-row">
      {controls.map(c => c.kind === 'hold' || c.kind === 'low'
        ? <button key={c.name} type="button" className={held[c.name] ? 'fcu-hold fcu-on' : 'fcu-hold'} aria-pressed={!!held[c.name]}
            onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); press(c, true) }}
            onPointerUp={() => press(c, false)} onPointerCancel={() => press(c, false)}
            onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(c, true) } }}
            onKeyUp={() => press(c, false)}>
            {c.label ?? `hold ${c.name}`} <span className="fcu-bit-val">{Number(!!now[c.name])}</span></button>
        : <button key={c.name} type="button" className={now[c.name] ? 'fcu-bit fcu-on' : 'fcu-bit'} aria-pressed={!!now[c.name]} onClick={() => setInput(c.name, !now[c.name])} aria-label={`${c.label ?? c.name}: ${Number(now[c.name])}`}>
            <span className="fcu-bit-name">{c.label ?? c.name}</span><span className="fcu-bit-val">{Number(now[c.name])}</span></button>)}
      {presets.map(p => <button key={p.label} type="button" onClick={() => reset({ ...start, ...p.values })}>{p.label}</button>)}
      <span className="fcu-sim-tick">tick {tick}{playing ? ' · running' : ' · paused'}</span>
    </div>
    <div className="fcu-hscroll fcu-chain" tabIndex={0} aria-label="Circuit">
      <svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} style={{ width: layout.width, height: layout.height, maxWidth: 'none' }} className="fcu-schematic" role="img"
        aria-label={`Circuit at tick ${tick}: ${Object.keys(circuit).map(w => `${w} ${Number(now[w])}`).join(', ')}`}>
        {(layout.groups ?? []).map(g => <g key={g.label}><rect x={g.x} y={g.y} width={g.w} height={g.h} rx={12} className="fcu-ha-box" /><text x={g.x + 8} y={g.y + g.h - 8} className="fcu-sym-small">{g.label}</text></g>)}
        {Object.entries(circuit).map(([w, part]) => part.ins.map((src, k) => {
          const from = outPt(src); if (!from) return null
          const [gx, gy] = layout.gates[w]
          return <Wire key={w + k} points={route(from, [gx, gy + pinY(part, k)], layout.lanes?.[`${src}>${w}`])} live={!!now[src]} />
        }))}
        {Object.entries(layout.inputs).map(([name, [x, y]]) => <g key={name}>
          <circle cx={x + 10} cy={y} r={5} className={now[name] ? 'fcu-dot-on' : 'fcu-dot-off'} />
          <text x={x} y={y + 4} textAnchor="end" className="fcu-input-label">{name} {Number(!!now[name])}</text>
        </g>)}
        {Object.entries(circuit).map(([w, part]) => {
          const [x, y] = layout.gates[w]
          const ch = changed.includes(w)
          return <g key={w} className={`fcu-gate ${now[w] ? 'fcu-on' : ''} ${ch && !playing ? 'fcu-now' : ''}`}>
            <rect x={x} y={y} width={GW} height={GH} rx={8} />
            <text x={x + GW / 2} y={y + 15} textAnchor="middle">{part.gate}</text>
            <text x={x + GW / 2} y={y + 30} textAnchor="middle" className="fcu-gate-wire">{w}</text>
            <text x={x + GW + 5} y={y + GH / 2 - 6} className="fcu-gate-val">{Number(!!now[w])}</text>
          </g>
        })}
        {(layout.labels ?? []).map((l, i) => <text key={i} x={l.x} y={l.y} className="fcu-sym-small">{l.text}</text>)}
      </svg>
    </div>
    <div className="fcu-hscroll">
      <svg viewBox={`0 0 ${diagramW} ${waves.length * 46 + 26}`} width={diagramW} height={waves.length * 46 + 26} style={{ width: diagramW, height: waves.length * 46 + 26, maxWidth: 'none' }} className="fcu-schematic fcu-timing" role="img" aria-label={`Timing diagram of ${waves.join(', ')} over the last ${recent.length} ticks`}>
        {recent.map((_, t) => <rect key={t} x={x0 + t * tw} y={4} width={tw} height={waves.length * 46} className={(firstTick + t) % 2 ? 'fcu-band fcu-alt' : 'fcu-band'} />)}
        {waves.map((w, k) => <WaveRow key={w} values={recent.map(v => !!v[w])} label={w} y={12 + k * 46} x0={x0} tick={tw} h={22} cursor={recent.length - 1} />)}
        <text x={x0} y={waves.length * 46 + 20} className="fcu-sym-small">tick {Math.max(0, firstTick)}</text>
        <text x={x0 + (recent.length - 1) * tw} y={waves.length * 46 + 20} className="fcu-sym-small">{tick}</text>
      </svg>
    </div>
    {note && <p className="fcu-muted">{note}</p>}
    <div className="fcu-step-panel">
      <p className="fcu-step-say" aria-live="polite">{playing ? 'Running: one tick every moment. Pause to step one tick at a time and see why each wire changed.' : why}</p>
      <StepButtons steps={steps} label="One tick" />
    </div>
  </div>
}

/** A gate box layout helper: columns and rows to coordinates. */
export const at = (col, row, x0 = 110, y0 = 20, dx = 150, dy = 62) => [x0 + col * dx, y0 + row * dy]
export const useStable = v => useMemo(() => v, []) // eslint-disable-line react-hooks/exhaustive-deps
