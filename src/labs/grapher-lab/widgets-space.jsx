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

const BUMP = (x, y) => 4 * Math.exp(-(x * x + y * y) / 8) - 2
const SURFACE_MODES = { 'gr-surface-grid': ['dots', 'wireframe'], 'gr-painter': ['wireframe', 'unsorted', 'sorted'] }
const MODE_NAMES = { dots: 'Grid points', wireframe: 'Wireframe', unsorted: 'Faces, unsorted', sorted: 'Faces, far to near' }

/** The bump surface as dots, net or faces, with drag to orbit. */
export function SurfaceView({ step }) {
  const modes = SURFACE_MODES[step.id] || ['dots', 'wireframe', 'unsorted', 'sorted']
  const [mode, setMode] = useState(modes[modes.length - 1])
  const [camera, setCamera] = useState({ turn: -0.6, tilt: 0.55 })
  const drag = useRef(null)
  const W = 420, H = 280, S = 19, D = 14, n = 14
  const cam = p => rotX(rotZ(p, camera.turn), camera.tilt)
  const proj = q => { const f = D / (D + q[1]); return [W / 2 + q[0] * S * f, H / 2 - 4 - q[2] * S * f] }
  const P = p => proj(cam(p))
  const grid = []
  for (let i = 0; i <= n; i++) { const row = []; for (let j = 0; j <= n; j++) { const x = -5 + 10 * i / n, y = -5 + 10 * j / n; row.push([x, y, BUMP(x, y)]) } grid.push(row) }
  const faces = []
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) faces.push([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]])
  const depth = face => face.reduce((s, p) => s + cam(p)[1], 0) / 4
  const shown = mode === 'sorted' ? faces.slice().sort((a, b) => depth(b) - depth(a)) : faces.slice().reverse()
  const move = (dx, dy) => setCamera(c => ({ turn: c.turn + dx / 100, tilt: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, c.tilt + dy / 100)) }))
  return <div className="gr-widget">
    <div className="gr-widget-bar" role="group" aria-label="How to draw the surface">
      {modes.map(m => <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>{MODE_NAMES[m]}</button>)}
    </div>
    <svg viewBox={`0 0 ${W} ${H}`} className="gr-mini-plot gr-wide gr-grab" role="img" tabIndex={0} aria-label={`The surface z = 4 e^(−(x² + y²)/8) − 2 drawn as ${MODE_NAMES[mode]}. Drag or use the arrow keys to orbit.`}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = [e.clientX, e.clientY] }}
      onPointerMove={e => { if (!drag.current) return; const [lx, ly] = drag.current; drag.current = [e.clientX, e.clientY]; move(e.clientX - lx, e.clientY - ly) }}
      onPointerUp={() => { drag.current = null }}
      onKeyDown={e => { const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (d) { e.preventDefault(); move(...d) } }}>
      {mode === 'dots' && grid.flat().map((p, i) => { const [x, y] = P(p); return <circle key={i} cx={x} cy={y} r={2.2} className="gr-dot" /> })}
      {mode === 'wireframe' && grid.map((row, i) => row.map((p, j) => { const [x1, y1] = P(p); return <g key={`${i}-${j}`}>
        {j < n && (() => { const [x2, y2] = P(grid[i][j + 1]); return <line x1={x1} y1={y1} x2={x2} y2={y2} className="gr-wire" /> })()}
        {i < n && (() => { const [x2, y2] = P(grid[i + 1][j]); return <line x1={x1} y1={y1} x2={x2} y2={y2} className="gr-wire" /> })()}
      </g> }))}
      {(mode === 'unsorted' || mode === 'sorted') && shown.map((face, i) => <polygon key={i} points={face.map(p => P(p).join(',')).join(' ')} className="gr-face" style={{ fill: `hsl(${Math.round(240 * (1 - (face.reduce((s, p) => s + p[2], 0) / 4 + 2) / 4))}, 70%, 55%)` }} />)}
    </svg>
    <p className="gr-muted">{mode === 'unsorted' ? 'Faces drawn in grid order: some far faces are painted on top of near ones. Orbit round to see the back poke through.' : mode === 'sorted' ? 'Sorted far to near: near faces always cover far ones, from any angle.' : mode === 'wireframe' ? 'A see-through net: front and back threads mix.' : 'Each dot is one grid point (x, y, f(x, y)). Drag to orbit.'}</p>
  </div>
}

/** Two arrows in the floor and their cross product. */
export function CrossProduct() {
  const [angle, setAngle] = useState(1.1)
  const [r, setR] = useState(2)
  const camera = { turn: -0.5, tilt: 0.5 }
  const W = 380, H = 260, S = 28
  const P = p => { const q = rotX(rotZ(p, camera.turn), camera.tilt); return [W / 2 + q[0] * S, H / 2 + 30 - q[2] * S] }
  const u = [2, 0, 0], v = [r * Math.cos(angle), r * Math.sin(angle), 0]
  const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const arrow = (to, cls) => { const [x1, y1] = P([0, 0, 0]), [x2, y2] = P(to); return <line x1={x1} y1={y1} x2={x2} y2={y2} className={cls} /> }
  const pg = [[0, 0, 0], u, [u[0] + v[0], u[1] + v[1], 0], v].map(p => P(p).join(',')).join(' ')
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>angle from u to v = <strong className="gr-v-number">{angle}</strong><input type="range" min="-3.14" max="3.14" step="0.02" value={angle} onChange={e => setAngle(Number(e.target.value))} aria-label="Angle from u to v" /></label>
      <label>length of v = <strong className="gr-v-number">{r}</strong><input type="range" min="0.5" max="3" step="0.1" value={r} onChange={e => setR(Number(e.target.value))} aria-label="Length of v" /></label>
    </div>
    <svg viewBox={`0 0 ${W} ${H}`} className="gr-mini-plot" role="img" aria-label={`u = (2, 0, 0), v = (${round(v[0])}, ${round(v[1])}, 0), u × v = (0, 0, ${round(c[2])})`}>
      <polygon points={pg} className="gr-band" />
      {arrow([3.2, 0, 0], 'gr-axis')}{arrow([0, 3.2, 0], 'gr-axis')}{arrow([0, 0, 3.2], 'gr-axis')}
      {arrow(u, 'gr-cos')}{arrow(v, 'gr-sin')}{arrow(c.map(x => x / 2), 'gr-cross-arrow')}
      <circle cx={P(c.map(x => x / 2))[0]} cy={P(c.map(x => x / 2))[1]} r={4} className="gr-dot gr-dot-on" />
    </svg>
    <p className="gr-pv-step" role="status"><span className="gr-cos-text">u = (2, 0, 0)</span>, <span className="gr-sin-text">v = ({round(v[0], 3)}, {round(v[1], 3)}, 0)</span>: u × v = <strong>(0, 0, {round(c[2], 3)})</strong>. Area of the shaded parallelogram = |u × v| = {round(Math.abs(c[2]), 3)}.</p>
    <p className="gr-muted">The cross product (drawn at half length) sticks straight up out of the floor. Swing v past u (negative angle) and it flips to point down: the right-hand rule.</p>
  </div>
}

/** Contours of x²/4 + y² with the gradient at a chosen point. */
export function GradientView() {
  const [x, setX] = useState(2)
  const [y, setY] = useState(1)
  const W = 400, H = 260, S = 30, X = v => W / 2 + v * S, Y = v => H / 2 - v * S
  const f = (a, b) => a * a / 4 + b * b
  const g = [x / 2, 2 * y]
  const level = f(x, y)
  const ellipse = c => { let d = ''; for (let i = 0; i <= 80; i++) { const t = 2 * Math.PI * i / 80; d += `${i ? 'L' : 'M'}${X(2 * Math.sqrt(c) * Math.cos(t)).toFixed(1)},${Y(Math.sqrt(c) * Math.sin(t)).toFixed(1)}` } return d }
  const k = 0.6
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>x = <strong className="gr-v-number">{x}</strong><input type="range" min="-5" max="5" step="0.1" value={x} onChange={e => setX(Number(e.target.value))} aria-label="x of the point" /></label>
      <label>y = <strong className="gr-v-number">{y}</strong><input type="range" min="-3.5" max="3.5" step="0.1" value={y} onChange={e => setY(Number(e.target.value))} aria-label="y of the point" /></label>
    </div>
    <svg viewBox={`0 0 ${W} ${H}`} className="gr-mini-plot gr-wide" role="img" aria-label={`Contours of x²/4 + y²; at (${x}, ${y}) the gradient is (${round(g[0], 3)}, ${round(g[1], 3)})`}>
      <line x1={0} x2={W} y1={Y(0)} y2={Y(0)} className="gr-axis" /><line x1={X(0)} x2={X(0)} y1={0} y2={H} className="gr-axis" />
      {[1, 2, 4, 6, 9].map(c => <path key={c} d={ellipse(c)} className="gr-true-curve" />)}
      {level > 0 && <path d={ellipse(level)} className="gr-sample-line" />}
      <line x1={X(x)} y1={Y(y)} x2={X(x + k * g[0])} y2={Y(y + k * g[1])} className="gr-cross-arrow" />
      <circle cx={X(x)} cy={Y(y)} r={5} className="gr-dot gr-dot-on" />
    </svg>
    <p className="gr-pv-step" role="status">f(x, y) = x²/4 + y². At ({x}, {y}): ∂f/∂x = x/2 = {round(g[0], 3)}, ∂f/∂y = 2y = {round(g[1], 3)}. The gradient arrow crosses the bright contour at a right angle.</p>
  </div>
}
