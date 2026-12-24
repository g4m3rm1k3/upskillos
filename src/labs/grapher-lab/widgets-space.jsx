// Widgets for the 3D modules: a small SVG 3D view with the same maths the learner writes.
import { useRef, useState } from 'react'

const round = (v, d = 4) => Number(v.toPrecision(d))
const rot2 = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
const rotZ = (p, a) => { const [x, y] = rot2(p[0], p[1], a); return [x, y, p[2]] }
const rotX = (p, a) => { const [y, z] = rot2(p[1], p[2], a); return [p[0], y, z] }

const CUBE = []
for (const x of [-2, 2]) for (const y of [-2, 2]) for (const z of [-2, 2]) CUBE.push([x, y, z])
const EDGES = []
for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if ([0, 1, 2].filter(k => CUBE[i][k] !== CUBE[j][k]).length === 1) EDGES.push([CUBE[i], CUBE[j]])

const FEATURES = {
  'gr-space': [],
  'gr-rotate-z': ['turn'],
  'gr-rotate-x': ['turn', 'tilt'],
  'gr-camera': ['turn', 'tilt', 'order'],
  'gr-perspective': ['turn', 'tilt', 'distance'],
  'gr-orbit': ['turn', 'tilt', 'distance', 'drag'],
}

/** A cube and axes seen through a camera, with only the controls this step has built. */
export function SpaceView({ step }) {
  const features = FEATURES[step.id] || ['turn', 'tilt', 'distance', 'drag']
  const [turn, setTurn] = useState(features.includes('turn') ? -0.6 : 0)
  const [tilt, setTilt] = useState(features.includes('tilt') ? 0.45 : 0)
  const [tiltFirst, setTiltFirst] = useState(false)
  const [distance, setDistance] = useState(features.includes('distance') ? 9 : 0)
  const drag = useRef(null)
  const W = 420, H = 300, S = 30
  const camera = p => tiltFirst ? rotZ(rotX(p, tilt), turn) : rotX(rotZ(p, turn), tilt)
  const project = q => { const f = distance ? distance / (distance + q[1]) : 1; return [W / 2 + q[0] * S * f, H / 2 - q[2] * S * f] }
  const P = p => project(camera(p))
  const axes = [['x', [4, 0, 0]], ['y', [0, 4, 0]], ['z', [0, 0, 4]]]
  const svg = useRef(null)
  const onDown = event => { if (!features.includes('drag')) return; event.currentTarget.setPointerCapture(event.pointerId); drag.current = [event.clientX, event.clientY] }
  const onMove = event => {
    if (!drag.current) return
    const [lx, ly] = drag.current
    drag.current = [event.clientX, event.clientY]
    setTurn(v => v + (event.clientX - lx) / 100)
    setTilt(v => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, v + (event.clientY - ly) / 100)))
  }
  const key = event => {
    if (!features.includes('drag')) return
    const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key]
    if (!d) return
    event.preventDefault()
    setTurn(v => v + d[0] / 100)
    setTilt(v => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, v + d[1] / 100)))
  }
  return <div className="gr-widget">
    {features.length > 0 && <div className="gr-widget-bar">
      {features.includes('turn') && <label>turn = <strong className="gr-v-number">{round(turn, 3)}</strong><input type="range" min="-3.14" max="3.14" step="0.02" value={turn} onChange={e => setTurn(Number(e.target.value))} aria-label="Spin about the z-axis" /></label>}
      {features.includes('tilt') && <label>tilt = <strong className="gr-v-number">{round(tilt, 3)}</strong><input type="range" min="-1.57" max="1.57" step="0.02" value={tilt} onChange={e => setTilt(Number(e.target.value))} aria-label="Tilt about the x-axis" /></label>}
      {features.includes('distance') && <label>distance d = <strong className="gr-v-number">{distance || 'off'}</strong><input type="range" min="0" max="20" step="0.5" value={distance} onChange={e => setDistance(Number(e.target.value))} aria-label="Eye distance for perspective, 0 for none" /></label>}
      {features.includes('order') && <label><input type="checkbox" checked={tiltFirst} onChange={e => setTiltFirst(e.target.checked)} /> tilt first, then spin</label>}
    </div>}
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={`gr-mini-plot gr-wide ${features.includes('drag') ? 'gr-grab' : ''}`} role="img" tabIndex={features.includes('drag') ? 0 : undefined}
      aria-label={`A cube from −2 to 2 with axes, turn ${round(turn, 3)}, tilt ${round(tilt, 3)}${distance ? `, perspective distance ${distance}` : ''}${features.includes('drag') ? '. Drag or use the arrow keys to orbit.' : ''}`}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { drag.current = null }} onKeyDown={key}>
      {axes.map(([name, end]) => { const [x1, y1] = P(end.map(v => -v)), [x2, y2] = P(end), [lx, ly] = P(end.map(v => v * 1.15)); return <g key={name}><line x1={x1} y1={y1} x2={x2} y2={y2} className="gr-axis" /><text x={lx} y={ly} className="gr-svg-text gr-mid">{name}</text></g> })}
      {EDGES.map(([a, b], i) => { const [x1, y1] = P(a), [x2, y2] = P(b); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="gr-sample-line" /> })}
      {CUBE.map((p, i) => { const [x, y] = P(p); return <circle key={i} cx={x} cy={y} r={3.5} className="gr-dot" /> })}
    </svg>
    <p className="gr-muted">{features.length === 0 ? 'Looking straight along y: the four back corners hide behind the four front ones, and the cube is a square.' : features.includes('drag') ? 'Drag the picture (or focus it and use the arrow keys) to orbit. Tilt stops at straight up and straight down.' : features.includes('order') ? 'Tick the box to tilt before spinning: the floor rolls sideways instead of staying level.' : features.includes('distance') ? 'Slide d down: the near face grows and the far face shrinks. At "off" the view is orthographic again.' : 'Watch which coordinate each slider leaves alone.'}</p>
  </div>
}

/** Rotating a point in the plane by an angle. */
export function RotatePlane() {
  const [a, setA] = useState(0.7)
  const W = 300, H = 240, S = 40, X = x => W / 2 + x * S, Y = y => H / 2 - y * S
  const p = [2, 1], [qx, qy] = rot2(p[0], p[1], a)
  const [ex, ey] = rot2(1, 0, a), [fx, fy] = rot2(0, 1, a)
  return <div className="gr-widget">
    <div className="gr-widget-bar"><label>angle a = <strong className="gr-v-number">{a}</strong><input type="range" min="-3.14" max="3.14" step="0.02" value={a} onChange={e => setA(Number(e.target.value))} aria-label="Rotation angle" /></label></div>
    <svg viewBox={`0 0 ${W} ${H}`} className="gr-mini-plot" role="img" aria-label={`(2, 1) turned by ${a} lands at (${round(qx)}, ${round(qy)})`}>
      <circle cx={X(0)} cy={Y(0)} r={Math.hypot(2, 1) * S} className="gr-ring" />
      <line x1={X(-3)} x2={X(3)} y1={Y(0)} y2={Y(0)} className="gr-axis" /><line x1={X(0)} x2={X(0)} y1={Y(-2.8)} y2={Y(2.8)} className="gr-axis" />
      <line x1={X(0)} y1={Y(0)} x2={X(ex)} y2={Y(ey)} className="gr-cos" /><line x1={X(0)} y1={Y(0)} x2={X(fx)} y2={Y(fy)} className="gr-sin" />
      <circle cx={X(p[0])} cy={Y(p[1])} r={5} className="gr-dot" />
      <line x1={X(0)} y1={Y(0)} x2={X(qx)} y2={Y(qy)} className="gr-map-line" />
      <circle cx={X(qx)} cy={Y(qy)} r={6} className="gr-dot gr-dot-on" />
    </svg>
    <p className="gr-pv-step" role="status">(1, 0) → ({round(ex)}, {round(ey)}), (0, 1) → ({round(fx)}, {round(fy)}); so (2, 1) → 2·({round(ex)}, {round(ey)}) + 1·({round(fx)}, {round(fy)}) = <strong>({round(qx)}, {round(qy)})</strong></p>
    <p className="gr-muted"><span className="gr-cos-text">Blue</span>: where (1, 0) lands. <span className="gr-sin-text">Red</span>: where (0, 1) lands. The plain dot is (2, 1); the bright dot is (2, 1) turned. It stays on the circle: turning keeps the distance.</p>
  </div>
}
