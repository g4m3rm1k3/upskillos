// Stage 10, geometry and physics. Every number shown comes from the learner's functions (plus, minus,
// scale, norm, dot, angleOf, apply, rotation, scaling, compose, cross, hitSegment, inside, eulerStep,
// exactAt, collide, momentum, kinetic, symplecticStep, energy, floor, drift). Points can be dragged, or
// set exactly with the number fields beside the drawing.
import { useMemo, useRef, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'
import { CostPlot } from './Speed.jsx'

const U = 28, C = 200 // pixels per unit, centre of the drawing
const sx = x => C + x * U, sy = y => C - y * U
const r2 = x => Math.round(x * 100) / 100

/** Pointer dragging in world units, snapped to `snap`. */
function useDrag(onMove, snap = 1) {
  const svg = useRef(null)
  const which = useRef(null)
  const toWorld = e => {
    const pt = svg.current.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY
    const p = pt.matrixTransform(svg.current.getScreenCTM().inverse())
    return [Math.round(((p.x - C) / U) / snap) * snap, Math.round(((C - p.y) / U) / snap) * snap]
  }
  return {
    svg,
    start: id => e => { which.current = id; e.currentTarget.setPointerCapture?.(e.pointerId) },
    move: e => { if (which.current !== null) onMove(which.current, toWorld(e)) },
    end: () => { which.current = null },
  }
}

function Grid({ n = 6 }) {
  const lines = []
  for (let k = -n; k <= n; k++) lines.push(<line key={`v${k}`} x1={sx(k)} y1={sy(-n)} x2={sx(k)} y2={sy(n)} className={k === 0 ? 'fcu-axis' : 'fcu-grid'} />, <line key={`h${k}`} x1={sx(-n)} y1={sy(k)} x2={sx(n)} y2={sy(k)} className={k === 0 ? 'fcu-axis' : 'fcu-grid'} />)
  return <g>{lines}</g>
}
function Arrow({ from = [0, 0], to, cls, label }) {
  const [x1, y1, x2, y2] = [sx(from[0]), sy(from[1]), sx(to[0]), sy(to[1])]
  const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L
  return <g className={`fcu-vec ${cls}`}>
    <line x1={x1} y1={y1} x2={x2 - ux * 6} y2={y2 - uy * 6} />
    <polygon points={`${x2},${y2} ${x2 - ux * 11 - uy * 5},${y2 - uy * 11 + ux * 5} ${x2 - ux * 11 + uy * 5},${y2 - uy * 11 - ux * 5}`} />
    {label && <text x={x2 + 8} y={y2 - 6} className="fcu-sym-small">{label}</text>}
  </g>
}
function PointFields({ label, p, set }) {
  return <span className="fcu-point-fields"><span className="fcu-input-label">{label}</span>
    {[0, 1].map(k => <input key={k} type="number" step={1} value={p[k]} aria-label={`${label} ${k ? 'y' : 'x'}`} onChange={e => set(k ? [p[0], Number(e.target.value)] : [Number(e.target.value), p[1]])} style={{ width: 54 }} />)}
  </span>
}

/** 10.1: two draggable arrows, their sum, the dot product and the angle. */
export function VectorsWidget({ fns }) {
  const [a, setA] = useState([3, 4])
  const [b, setB] = useState([4, -3])
  const drag = useDrag((id, p) => (id === 'a' ? setA(p) : setB(p)))
  const d = fns.dot(a, b), s = fns.plus(a, b)
  const ang = fns.norm(a) && fns.norm(b) ? fns.angleOf(a, b) : null
  const frames = [
    { say: `a = [${a}], b = [${b}]. Drag the tips, or type the numbers.` },
    { say: `x parts: ${a[0]} × ${b[0]} = ${a[0] * b[0]}.`, hl: 0 },
    { say: `y parts: ${a[1]} × ${b[1]} = ${a[1] * b[1]}.`, hl: 1 },
    { say: `a · b = ${a[0] * b[0]} + ${a[1] * b[1]} = ${d}: ${d === 0 ? 'right angles' : d > 0 ? 'they agree (under 90°)' : 'they point apart (over 90°)'}${ang !== null ? `; angleOf gives ${ang}°` : ''}.` },
  ]
  const steps = useSteps(frames, `${a}-${b}`, 1000)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><PointFields label="a" p={a} set={setA} /><PointFields label="b" p={b} set={setB} /></div>
    <div className="fcu-panel fcu-geo">
      <svg ref={drag.svg} viewBox="0 0 400 400" className="fcu-schematic fcu-geo-svg" onPointerMove={drag.move} onPointerUp={drag.end} role="img" aria-label={`a [${a}], b [${b}], sum [${s}], dot ${d}`}>
        <Grid />
        <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(s[0])} y2={sy(s[1])} className="fcu-vec-guide" /><line x1={sx(b[0])} y1={sy(b[1])} x2={sx(s[0])} y2={sy(s[1])} className="fcu-vec-guide" />
        <Arrow to={s} cls="fcu-v-sum" label="a + b" />
        <Arrow to={a} cls={`fcu-v-a ${steps.frame.hl !== undefined ? 'fcu-hl-x' : ''}`} label="a" />
        <Arrow to={b} cls="fcu-v-b" label="b" />
        {[['a', a], ['b', b]].map(([id, p]) => <circle key={id} cx={sx(p[0])} cy={sy(p[1])} r={9} className="fcu-handle" onPointerDown={drag.start(id)} />)}
      </svg>
      <table className="fcu-values"><tbody>
        <tr><th>|a|</th><td>{r2(fns.norm(a))}</td></tr><tr><th>|b|</th><td>{r2(fns.norm(b))}</td></tr>
        <tr><th>a + b</th><td>[{s.join(', ')}]</td></tr>
        <tr className={steps.frame.hl === 0 ? 'fcu-row-now' : ''}><th>x parts</th><td>{a[0] * b[0]}</td></tr>
        <tr className={steps.frame.hl === 1 ? 'fcu-row-now' : ''}><th>y parts</th><td>{a[1] * b[1]}</td></tr>
        <tr><th>a · b</th><td><b>{d}</b></td></tr><tr><th>angle</th><td>{ang === null ? '—' : `${ang}°`}</td></tr>
      </tbody></table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const HOUSE = [[0, 0], [3, 0], [3, 2], [1.5, 3.5], [0, 2]]

/** 10.2: a shape under a rotation and a stretch, composed in either order. */
export function TransformsWidget({ fns }) {
  const [deg, setDeg] = useState(90)
  const [st, setSt] = useState([2, 1])
  const [order, setOrder] = useState(0)
  const R = fns.rotation(deg), S = fns.scaling(st[0], st[1])
  const M = order === 0 ? fns.compose(S, R) : fns.compose(R, S)
  const img = HOUSE.map(p => fns.apply(M, p))
  const corner = HOUSE[3], out = fns.apply(M, corner)
  const frames = [
    { say: `${order === 0 ? 'Rotate, then stretch' : 'Stretch, then rotate'}: one matrix, compose(${order === 0 ? 'stretch, rotate' : 'rotate, stretch'}).` },
    { say: `The roof corner [${corner}]: row 0 [${M[0].map(r2)}] · [${corner}] = ${r2(out[0])}.`, hl: 0 },
    { say: `Row 1 [${M[1].map(r2)}] · [${corner}] = ${r2(out[1])}. The corner lands on [${out.map(r2)}].`, hl: 1 },
  ]
  const steps = useSteps(frames, `${deg}-${st}-${order}`, 1100)
  const path = pts => pts.map(p => `${sx(p[0])},${sy(p[1])}`).join(' ')
  const Mat = ({ m, name }) => <table className="fcu-values fcu-matrix"><caption>{name}</caption><tbody>{m.map((row, i) => <tr key={i} className={name === 'composed' && steps.frame.hl === i ? 'fcu-row-now' : ''}>{row.map((v, j) => <td key={j}>{r2(v)}</td>)}</tr>)}</tbody></table>
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">rotate <input type="range" min={-180} max={180} step={15} value={deg} onChange={e => setDeg(Number(e.target.value))} /> {deg}°</label>
      <label className="fcu-input-label">stretch x <input type="number" step={0.5} value={st[0]} onChange={e => setSt([Number(e.target.value), st[1]])} style={{ width: 54 }} /></label>
      <label className="fcu-input-label">y <input type="number" step={0.5} value={st[1]} onChange={e => setSt([st[0], Number(e.target.value)])} style={{ width: 54 }} /></label>
      <Examples examples={[{ label: 'rotate, then stretch', input: 0 }, { label: 'stretch, then rotate', input: 1 }]} value={order} onChange={setOrder} label="Order" />
    </div>
    <div className="fcu-panel fcu-geo">
      <svg viewBox="0 0 400 400" className="fcu-schematic fcu-geo-svg" role="img" aria-label={`The house transformed: corners ${img.map(p => `[${p.map(r2)}]`).join(' ')}`}>
        <Grid />
        <polygon points={path(HOUSE)} className="fcu-shape-before" />
        <polygon points={path(img)} className="fcu-shape-after" />
        <circle cx={sx(corner[0])} cy={sy(corner[1])} r={4} className="fcu-pt-before" />
        <circle cx={sx(out[0])} cy={sy(out[1])} r={5} className={`fcu-pt-after ${steps.frame.hl !== undefined ? 'fcu-now' : ''}`} />
      </svg>
      <div className="fcu-matrices"><Mat m={R} name="rotation" /><Mat m={S} name="scaling" /><Mat m={M} name="composed" /></div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const POLY = [[-3, -2], [2, -3], [4, 1], [0, 4], [-4, 2]]

/** 10.3: a ray against a polygon; each edge's t; the inside test by counting. */
export function RayHitWidget({ fns }) {
  const [o, setO] = useState([-1, 0])
  const [deg, setDeg] = useState(20)
  const drag = useDrag((_, p) => setO(p), 0.5)
  const dir = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  const hits = POLY.map((a, i) => { const b = POLY[(i + 1) % POLY.length]; return { a, b, t: fns.hitSegment(o, dir, a, b) } })
  const ins = fns.inside(POLY, o)
  const frames = [{ say: `The ray starts at [${o}] and points ${deg}°. Test each of the ${POLY.length} edges.`, k: -1 }, ...hits.map((h, k) => ({ k, say: `Edge ${k}, [${h.a}] to [${h.b}]: ${h.t === null ? 'no hit (parallel, behind, or past an end)' : `hit at t = ${r2(h.t)}`}.` })), { k: -1, say: `${hits.filter(h => h.t !== null).length} hit${hits.filter(h => h.t !== null).length === 1 ? '' : 's'} along this ray. A ray to the right crosses an odd number of edges, so inside is ${ins}.` }]
  const steps = useSteps(frames, `${o}-${deg}`, 800)
  const far = 20
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><PointFields label="start" p={o} set={setO} /><label className="fcu-input-label">direction <input type="range" min={0} max={355} step={5} value={deg} onChange={e => setDeg(Number(e.target.value))} /> {deg}°</label></div>
    <div className="fcu-panel fcu-geo">
      <svg ref={drag.svg} viewBox="0 0 400 400" className="fcu-schematic fcu-geo-svg" onPointerMove={drag.move} onPointerUp={drag.end} role="img" aria-label={`Ray from [${o}], ${hits.filter(h => h.t !== null).length} hits; inside ${ins}`}>
        <Grid />
        <polygon points={POLY.map(p => `${sx(p[0])},${sy(p[1])}`).join(' ')} className={`fcu-shape-after ${ins ? 'fcu-inside' : ''}`} />
        {hits.map((h, k) => <line key={k} x1={sx(h.a[0])} y1={sy(h.a[1])} x2={sx(h.b[0])} y2={sy(h.b[1])} className={`fcu-edge ${steps.frame.k === k ? 'fcu-now' : ''}`} />)}
        <line x1={sx(o[0])} y1={sy(o[1])} x2={sx(o[0] + dir[0] * far)} y2={sy(o[1] + dir[1] * far)} className="fcu-ray" />
        {hits.filter(h => h.t !== null).map((h, k) => { const p = [o[0] + dir[0] * h.t, o[1] + dir[1] * h.t]; return <g key={k}><circle cx={sx(p[0])} cy={sy(p[1])} r={5} className="fcu-hit-pt" /><text x={sx(p[0]) + 7} y={sy(p[1]) - 7} className="fcu-sym-small">t={r2(h.t)}</text></g> })}
        <circle cx={sx(o[0])} cy={sy(o[1])} r={9} className="fcu-handle" onPointerDown={drag.start('o')} />
      </svg>
      <table className="fcu-values"><thead><tr><th>edge</th><th>t</th></tr></thead><tbody>{hits.map((h, k) => <tr key={k} className={steps.frame.k === k ? 'fcu-row-now' : ''}><td>{k}</td><td>{h.t === null ? 'miss' : r2(h.t)}</td></tr>)}<tr><th>inside</th><td><b>{String(ins)}</b></td></tr></tbody></table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next edge" /></div>
  </div>
}

const DTS = [0.5, 0.25, 0.1, 0.05]

/** 10.4: the exact parabola against Euler steps. */
export function MotionWidget({ fns }) {
  const [di, setDi] = useState(1)
  const dt = DTS[di], start = { p: [0, 0], v: [5, 10] }, g = [0, -10], T = 2
  const pts = useMemo(() => { const out = [start]; let s = start; for (let k = 0; k < Math.round(T / dt); k++) { s = fns.eulerStep(s, g, dt); out.push(s) } return out }, [fns, dt])
  const exact = Array.from({ length: 41 }, (_, k) => fns.exactAt(start, g, (k * T) / 40))
  const X = x => 30 + x * 34, Y = y => 220 - y * 30
  const frames = pts.map((s, k) => { const e = fns.exactAt(start, g, k * dt); return { k, say: k === 0 ? `Thrown at [5, 10]. dt = ${dt}: ${Math.round(T / dt)} steps to 2 s.` : `t = ${r2(k * dt)}: Euler height ${r2(s.p[1])}, exact ${r2(e[1])}, error ${r2(s.p[1] - e[1])}.` } })
  const steps = useSteps(frames, String(dt), 350)
  const errAt1 = useMemo(() => DTS.map(d => [d, r2(Math.abs(fns.simulate(start, g, d, Math.round(1 / d)).p[1] - fns.exactAt(start, g, 1)[1]))]), [fns])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={DTS.map(d => ({ label: `dt ${d}`, input: d }))} value={di} onChange={setDi} label="Time step" /></div>
    <div className="fcu-panel fcu-geo">
      <svg viewBox="0 0 400 240" className="fcu-schematic fcu-geo-svg" role="img" aria-label={`Euler path against the exact parabola, dt ${dt}`}>
        <line x1={20} y1={Y(0)} x2={390} y2={Y(0)} className="fcu-axis" />
        <polyline points={exact.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')} className="fcu-exact" />
        <polyline points={pts.map(s => `${X(s.p[0])},${Y(s.p[1])}`).join(' ')} className="fcu-euler" />
        {pts.map((s, k) => <circle key={k} cx={X(s.p[0])} cy={Y(s.p[1])} r={k === steps.frame.k ? 6 : 3.5} className={`fcu-euler-pt ${k === steps.frame.k ? 'fcu-now' : ''}`} />)}
        <text x={30} y={16} className="fcu-series-label fcu-s0">■ exact</text><text x={110} y={16} className="fcu-series-label fcu-s1">■ Euler</text>
      </svg>
      <table className="fcu-values"><caption>Error at 1 s</caption><thead><tr><th>dt</th><th>error</th></tr></thead><tbody>{errAt1.map(([d, e]) => <tr key={d} className={d === dt ? 'fcu-row-now' : ''}><td>{d}</td><td>{e}</td></tr>)}</tbody></table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next step" /></div>
  </div>
}

/** 10.5: two balls; velocities in, the normal split, the swap, the totals. */
export function CollideWidget({ fns }) {
  const [va, setVa] = useState([2, 0])
  const [vb, setVb] = useState([-1, 0])
  const [ang, setAng] = useState(30)
  const a = { p: [-1, 0], v: va }, bp = [-1 + 2 * Math.cos((ang * Math.PI) / 180), 2 * Math.sin((ang * Math.PI) / 180)].map(r2), b = { p: bp, v: vb }
  const [na, nb] = fns.collide(a, b)
  const d = fns.minus(b.p, a.p), n = fns.scale(d, 1 / fns.norm(d))
  const frames = [
    { ph: 0, say: 'Two equal balls touching. Their velocities are the arrows.' },
    { ph: 1, say: `The normal runs from a's centre to b's: [${n.map(r2)}].` },
    { ph: 2, say: `Along it, a moves ${r2(fns.dot(va, n))} and b moves ${r2(fns.dot(vb, n))}. ${fns.dot(va, n) - fns.dot(vb, n) <= 0 ? 'They are not closing in: no bounce.' : 'They are closing in.'}` },
    { ph: 3, say: `They swap those parts. After: a [${na.v.map(r2)}], b [${nb.v.map(r2)}]. Momentum [${fns.momentum([a, b])}] → [${fns.momentum([na, nb])}], energy ${r2(fns.kinetic([a, b]))} → ${r2(fns.kinetic([na, nb]))}.` },
  ]
  const steps = useSteps(frames, `${va}-${vb}-${ang}`, 1200)
  const ph = steps.frame.ph
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><PointFields label="a.v" p={va} set={setVa} /><PointFields label="b.v" p={vb} set={setVb} /><label className="fcu-input-label">b at <input type="range" min={-80} max={80} step={5} value={ang} onChange={e => setAng(Number(e.target.value))} /> {ang}°</label></div>
    <div className="fcu-panel fcu-geo">
      <svg viewBox="0 0 400 400" className="fcu-schematic fcu-geo-svg" role="img" aria-label={`Collision: after, a ${na.v.map(r2)}, b ${nb.v.map(r2)}`}>
        <Grid />
        {[a, b].map((x, k) => <circle key={k} cx={sx(x.p[0])} cy={sy(x.p[1])} r={U} className={`fcu-ball ${k ? 'fcu-ball-b' : ''}`} />)}
        {ph >= 1 && <line x1={sx(a.p[0] - n[0] * 3)} y1={sy(a.p[1] - n[1] * 3)} x2={sx(b.p[0] + n[0] * 3)} y2={sy(b.p[1] + n[1] * 3)} className="fcu-normal" />}
        <Arrow from={a.p} to={fns.plus(a.p, va)} cls={`fcu-v-a ${ph >= 3 ? 'fcu-faded' : ''}`} label={ph >= 3 ? '' : 'a.v'} />
        <Arrow from={b.p} to={fns.plus(b.p, vb)} cls={`fcu-v-b ${ph >= 3 ? 'fcu-faded' : ''}`} label={ph >= 3 ? '' : 'b.v'} />
        {ph >= 3 && <><Arrow from={a.p} to={fns.plus(a.p, na.v)} cls="fcu-v-a" label="a after" /><Arrow from={b.p} to={fns.plus(b.p, nb.v)} cls="fcu-v-b" label="b after" /></>}
      </svg>
      <table className="fcu-values"><thead><tr><th></th><th>before</th><th>after</th></tr></thead><tbody>
        <tr><th>a.v</th><td>[{va.join(', ')}]</td><td>[{na.v.map(r2).join(', ')}]</td></tr>
        <tr><th>b.v</th><td>[{vb.join(', ')}]</td><td>[{nb.v.map(r2).join(', ')}]</td></tr>
        <tr><th>momentum</th><td>[{fns.momentum([a, b]).join(', ')}]</td><td>[{fns.momentum([na, nb]).join(', ')}]</td></tr>
        <tr><th>energy</th><td>{r2(fns.kinetic([a, b]))}</td><td>{r2(fns.kinetic([na, nb]))}</td></tr>
      </tbody></table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

/** 10.6: the same ball under both steps, side by side, with the energy drift. */
export function SceneWidget({ fns }) {
  const [di, setDi] = useState(0)
  const dt = [0.01, 0.02, 0.005][di]
  const sim = useMemo(() => {
    let e = { p: [1, 5], v: [3, 0] }, s = e
    const e0 = fns.energy(e, 10), out = [], every = Math.round(0.1 / dt)
    for (let k = 0; k <= Math.round(10 / dt); k++) {
      if (k % every === 0) out.push({ t: r2(k * dt), e, s, de: r2(((fns.energy(e, 10) - e0) / e0) * 100), ds: r2(((fns.energy(s, 10) - e0) / e0) * 100) })
      e = fns.floor(fns.eulerStep(e, [0, -10], dt)); s = fns.floor(fns.symplecticStep(s, [0, -10], dt))
    }
    return out
  }, [fns, dt])
  const frames = sim.map(f => ({ ...f, say: `t = ${f.t} s. Energy drift: Euler ${f.de}%, velocity-first ${f.ds}%.` }))
  const steps = useSteps(frames, String(dt), 60)
  const fr = steps.frame
  const X = x => 20 + x * 26, Y = y => 222 - y * 20
  const series = [{ name: 'Euler', cls: 'fcu-s0', points: sim.filter((_, k) => k % 10 === 0).map(f => [f.t, Math.abs(f.de)]) }, { name: 'velocity first', cls: 'fcu-s1', points: sim.filter((_, k) => k % 10 === 0).map(f => [f.t, Math.abs(f.ds)]) }]
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={[0.01, 0.02, 0.005].map(d => ({ label: `dt ${d}`, input: d }))} value={di} onChange={setDi} label="Time step" />
      <span className="fcu-muted">drift over 10 s: Euler {fns.drift(fns.eulerStep, dt, 10)}%, velocity first {fns.drift(fns.symplecticStep, dt, 10)}%</span></div>
    <div className="fcu-panel">
      <svg viewBox="0 0 300 236" className="fcu-schematic fcu-scene" role="img" aria-label={`Two balls at ${fr.t} seconds`}>
        <rect x={X(0)} y={Y(10)} width={X(10) - X(0)} height={Y(0) - Y(10)} className="fcu-box" />
        <circle cx={X(fr.e.p[0])} cy={Y(fr.e.p[1])} r={6} className="fcu-ball fcu-ball-e" />
        <circle cx={X(fr.s.p[0])} cy={Y(fr.s.p[1])} r={6} className="fcu-ball fcu-ball-b" />
        <line x1={X(0)} y1={Y(5)} x2={X(10)} y2={Y(5)} className="fcu-start-height" />
        <text x={X(0) + 4} y={Y(5) - 4} className="fcu-sym-small">start height</text>
      </svg>
      <p className="fcu-muted"><span className="fcu-key-e">●</span> Euler (eulerStep) · <span className="fcu-key-s">●</span> velocity first (symplecticStep) · both start together at [1, 5]</p>
      <CostPlot series={series} xLabel="seconds" yLabel="energy drift %" />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next 0.1 s" /></div>
  </div>
}
