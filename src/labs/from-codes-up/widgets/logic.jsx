// Shared drawings for stage 1's widgets. A relay is drawn as the device it is: a coil with its iron
// core, an arm on a pivot held up by a spring, and contacts either under the tip of the arm ("make":
// closed when pulled) or above it ("break": closed at rest). A gate box is used only for devices the
// learner has already built and stepped through as relays. Every live wire uses the drifting dashes.
import { Coil, Wire } from './schematic.jsx'

/** An input wire the learner switches on and off: a labelled button showing its state. */
export function Bit({ label, value, onChange, disabled = false, small = false }) {
  return <button type="button" className={`fcu-bit ${value ? 'fcu-on' : ''} ${small ? 'fcu-bit-small' : ''}`} aria-pressed={!!value} disabled={disabled}
    onClick={() => onChange(!value)} aria-label={`${label}: ${value ? 'live (1)' : 'dead (0)'}`}>
    <span className="fcu-bit-name">{label}</span><span className="fcu-bit-val">{value ? 1 : 0}</span>
  </button>
}

/** Where a relay drawn at (x, y) puts out its output wire. */
export const relayOut = (x, y, kind = 'make') => [x + 92, kind === 'make' ? y + 9 : y - 11]
/** Where its feed wire comes in, and where its coil's input lead starts. */
export const relayFeed = (x, y) => [x - 18, y]
export const relayCoilIn = (x, y) => [x + 8, y + 74]

/**
 * A relay. (x, y) is the arm's pivot. pulled: the coil's magnet has pulled the arm down.
 * kind: 'make' (contact under the tip) or 'break' (contact above it). feed: the wire into the pivot is live.
 * coilLive: current flows in the coil (normally the same as pulled; differs only while the arm is moving).
 */
export function RelayUnit({ x, y, pulled, kind = 'make', feed, coilLive = pulled, label, now = false }) {
  const tip = pulled ? [x + 66, y + 9] : [x + 66, y - 11]
  const closed = kind === 'make' ? pulled : !pulled
  const out = feed && closed
  const ty = kind === 'make' ? y + 9 : y - 11
  return <g className={now ? 'fcu-relay fcu-relay-now' : 'fcu-relay'}>
    {now && <rect x={x - 26} y={y - 46} width={132} height={130} rx={10} className="fcu-relay-ring" />}
    {label && <text x={x + 34} y={y - 34} textAnchor="middle" className="fcu-sym-title">{label}</text>}
    {/* feed into the pivot */}
    <Wire points={[relayFeed(x, y), [x, y]]} live={feed} />
    {/* the spring holding the arm up, hung from a fixed bracket */}
    <line x1={x + 30} y1={y - 30} x2={x + 50} y2={y - 30} className="fcu-bracket" />
    <polyline className="fcu-spring" points={springPoints(x + 40, y - 30, pulled ? y + 1 : y - 7)} />
    {/* the arm on its pivot; it conducts the feed to whichever contact it touches */}
    <line x1={x} y1={y} x2={tip[0]} y2={tip[1]} className={feed ? 'fcu-relay-arm fcu-live-arm' : 'fcu-relay-arm'} />
    <circle cx={x} cy={y} r={4} className="fcu-pivot" />
    {/* the contact: under the tip (make) or above it (break) */}
    <circle cx={x + 70} cy={ty} r={3.5} className={closed ? 'fcu-terminal fcu-touch' : 'fcu-terminal'} />
    <Wire points={[[x + 73, ty], relayOut(x, y, kind)]} live={out} />
    <text x={x + 76} y={kind === 'make' ? ty + 16 : ty - 7} className="fcu-sym-small">{kind}</text>
    {/* the coil and its core under the arm */}
    <Coil x1={x + 8} x2={x + 58} y={y + 40} magnet={coilLive} />
    <Wire points={[[x + 8, y + 40], relayCoilIn(x, y)]} live={coilLive} />
    <Wire points={[[x + 58, y + 40], [x + 58, y + 60]]} live={coilLive} />
    <line x1={x + 50} y1={y + 60} x2={x + 66} y2={y + 60} className="fcu-gnd" />
    <line x1={x + 54} y1={y + 64} x2={x + 62} y2={y + 64} className="fcu-gnd" />
  </g>
}

function springPoints(cx, top, bottom) {
  const n = 6, pts = [[cx, top]]
  for (let i = 1; i < n; i++) pts.push([cx + (i % 2 ? -5 : 5), top + ((bottom - top) * i) / n])
  pts.push([cx, bottom])
  return pts.map(p => p.join(',')).join(' ')
}

/** A gate already built from relays, drawn as a labelled box with its output value. */
export function GateBox({ x, y, w = 70, h = 34, name, value, now = false, seen = true }) {
  return <g className={`fcu-gate ${value ? 'fcu-on' : ''} ${now ? 'fcu-now' : ''} ${seen ? '' : 'fcu-unseen'}`}>
    <rect x={x} y={y} width={w} height={h} rx={8} />
    <text x={x + w / 2} y={y + h / 2 + 1} textAnchor="middle" dominantBaseline="middle">{name}</text>
    {seen && <text x={x + w + 5} y={y + h / 2 - 6} className="fcu-gate-val">{value ? 1 : 0}</text>}
  </g>
}

/** A wave drawn as a timing-diagram trace: high when true. cursor: the tick being looked at. */
export function WaveRow({ values, label, y, x0 = 90, tick = 26, h = 26, cursor = -1, warn = [] }) {
  let d = ''
  values.forEach((v, t) => {
    const yy = v ? y : y + h
    d += t === 0 ? `M${x0},${yy}` : ` L${x0 + t * tick},${yy}`
    d += ` L${x0 + (t + 1) * tick},${yy}`
  })
  return <g>
    <text x={x0 - 10} y={y + h / 2 + 4} textAnchor="end" className="fcu-wave-label">{label}</text>
    {values.map((v, t) => warn[t] && <rect key={t} x={x0 + t * tick} y={y - 4} width={tick} height={h + 8} className="fcu-glitch-band" />)}
    <path d={d} className="fcu-trace" />
    {cursor >= 0 && cursor < values.length && <circle cx={x0 + cursor * tick + tick / 2} cy={values[cursor] ? y : y + h} r={4.5} className="fcu-wave-dot" />}
  </g>
}

/** A small lamp that lights for a live output. */
export function OutLamp({ x, y, on, label = 'output' }) {
  return <g className="fcu-sym">
    {on && <circle cx={x} cy={y} r={24} className="fcu-glow" />}
    <circle cx={x} cy={y} r={11} className={on ? 'fcu-lamp fcu-lit' : 'fcu-lamp'} />
    <line x1={x - 7} y1={y - 7} x2={x + 7} y2={y + 7} /><line x1={x - 7} y1={y + 7} x2={x + 7} y2={y - 7} />
    <text x={x} y={y + 28} textAnchor="middle" className="fcu-sym-label">{label}</text>
  </g>
}
