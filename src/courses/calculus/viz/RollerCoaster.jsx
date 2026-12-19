import { useState, useEffect, useRef } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Strong, Tag } from '../../../components/viz/PagedViz.jsx'

// The track profile h(x)
const track = x => 40 * Math.sin(x * 0.18) * Math.exp(-x * 0.015) + 10 * Math.sin(x * 0.42) + 30
const trackDx = x => {
  const dx = 0.01
  return (track(x + dx) - track(x - dx)) / (2 * dx)
}
const trackD2x = x => {
  const dx = 0.1
  return (track(x + dx) - 2 * track(x) + track(x - dx)) / (dx * dx)
}

// ── Interactive coaster canvas ────────────────────────────────────────────────
function CoasterCanvas({ xCar, onMove, C, showVel, showAcc }) {
  const ref = useRef(null)
  const roRef = useRef(null)
  const xMax = 100

  useEffect(() => {
    const draw = () => {
      const cv = ref.current; if (!cv) return
      const W = cv.offsetWidth || 500, H = 240
      cv.width = W; cv.height = H
      const ctx = cv.getContext('2d')
      const pad = { t: 16, r: 16, b: 32, l: 16 }
      const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b

      const hMin = 0, hMax = 70
      const xS = x => pad.l + (x / xMax) * iw
      const yS = h => pad.t + ih - ((h - hMin) / (hMax - hMin)) * ih

      ctx.clearRect(0, 0, W, H)

      // sky gradient feel — flat
      ctx.fillStyle = C.surface2
      ctx.fillRect(0, 0, W, H)

      // ground
      ctx.fillStyle = C.border
      ctx.fillRect(0, pad.t + ih, W, H - pad.t - ih)

      // track fill
      ctx.beginPath()
      ctx.moveTo(xS(0), yS(0))
      for (let i = 0; i <= 300; i++) {
        const x = (i / 300) * xMax
        ctx.lineTo(xS(x), yS(track(x)))
      }
      ctx.lineTo(xS(xMax), yS(0))
      ctx.closePath()
      ctx.fillStyle = C.border
      ctx.fill()

      // track line
      ctx.strokeStyle = C.hint; ctx.lineWidth = 3; ctx.beginPath()
      for (let i = 0; i <= 300; i++) {
        const x = (i / 300) * xMax
        i === 0 ? ctx.moveTo(xS(x), yS(track(x))) : ctx.lineTo(xS(x), yS(track(x)))
      }
      ctx.stroke()

      const hCar = track(xCar)
      const slope = trackDx(xCar)
      const curv = trackD2x(xCar)
      const speed = Math.sqrt(Math.max(0, 2 * 9.8 * (track(0) + 50 - hCar))) // energy conservation

      // velocity vector
      if (showVel && speed > 0.5) {
        const angle = Math.atan(slope)
        const vlen = Math.min(speed * 1.2, 60)
        const vx = Math.cos(angle) * vlen, vy = -Math.sin(angle) * vlen
        ctx.strokeStyle = C.blue; ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.moveTo(xS(xCar), yS(hCar)); ctx.lineTo(xS(xCar) + vx, yS(hCar) + vy); ctx.stroke()
        // arrowhead
        const ax = xS(xCar) + vx, ay = yS(hCar) + vy
        ctx.fillStyle = C.blue; ctx.beginPath()
        ctx.moveTo(ax, ay)
        ctx.lineTo(ax - 8 * Math.cos(angle) + 4 * Math.sin(angle), ay + 8 * Math.sin(angle) + 4 * Math.cos(angle))
        ctx.lineTo(ax - 8 * Math.cos(angle) - 4 * Math.sin(angle), ay + 8 * Math.sin(angle) - 4 * Math.cos(angle))
        ctx.fill()
        ctx.fillStyle = C.blue; ctx.font = '500 11px sans-serif'; ctx.textAlign = 'left'
        ctx.fillText(`v = ${speed.toFixed(1)} m/s`, xS(xCar) + vx + 6, yS(hCar) + vy)
      }

      // curvature / g-force vector
      if (showAcc) {
        const gForce = Math.abs(curv) * speed * speed / 9.8 + 1
        const aLen = Math.min(gForce * 12, 60)
        const aDir = curv < 0 ? -1 : 1 // concave up = push down = negative g direction feels up
        ctx.strokeStyle = C.red; ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.moveTo(xS(xCar), yS(hCar)); ctx.lineTo(xS(xCar), yS(hCar) + aLen * aDir); ctx.stroke()
        ctx.fillStyle = C.red; ctx.font = '500 11px sans-serif'; ctx.textAlign = 'left'
        ctx.fillText(`${gForce.toFixed(2)}g`, xS(xCar) + 8, yS(hCar) + aLen * aDir + 4)
      }

      // car
      const carAngle = Math.atan(slope)
      ctx.save()
      ctx.translate(xS(xCar), yS(hCar))
      ctx.rotate(-carAngle)
      ctx.fillStyle = C.amber
      ctx.fillRect(-10, -10, 20, 10)
      ctx.fillStyle = C.surface
      ctx.fillRect(-6, -16, 12, 8)
      ctx.restore()

      // height indicator
      ctx.strokeStyle = C.purple; ctx.lineWidth = 1; ctx.setLineDash([3, 3])
      ctx.beginPath(); ctx.moveTo(xS(xCar) + 14, yS(hCar)); ctx.lineTo(xS(xCar) + 14, yS(0)); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = C.purple; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'
      ctx.fillText(`h = ${hCar.toFixed(1)}m`, xS(xCar) + 18, (yS(hCar) + yS(0)) / 2)

      ctx.fillStyle = C.muted; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('← drag to move the car →', W / 2, H - 4)
    }
    draw()
    if (!roRef.current) { roRef.current = new ResizeObserver(draw); if (ref.current?.parentElement) roRef.current.observe(ref.current.parentElement) }
    return () => { if (roRef.current) { roRef.current.disconnect(); roRef.current = null } }
  }, [xCar, C, showVel, showAcc])

  const handleMove = (e) => {
    const cv = ref.current; if (!cv) return
    const rect = cv.getBoundingClientRect()
    const mx = (e.clientX - rect.left) * (cv.width / rect.width)
    const x = ((mx - 16) / (cv.width - 32)) * 100
    if (x >= 0 && x <= 100) onMove(parseFloat(x.toFixed(1)))
  }
  const handleTouch = (e) => { e.preventDefault(); handleMove(e.touches[0]) }

  return <canvas ref={ref} onMouseMove={handleMove} onClick={handleMove}
    onTouchMove={handleTouch} onTouchStart={handleTouch}
    style={{ width: '100%', height: 240, display: 'block', cursor: 'ew-resize', borderRadius: 8 }} />
}

const PAGES = [
  // page 0 — position, height, potential energy
  ({ C }) => {
    const [xCar, setXCar] = useState(15)
    const hCar = track(xCar)
    const speed = Math.sqrt(Math.max(0, 2 * 9.8 * (track(0) + 50 - hCar)))
    const slope = trackDx(xCar)

    return <>
      <Tag label="Height & speed" color="blue" />
      <Heading>Why you go fast at the bottom — conservation of energy</Heading>
      <Para>Drag the car along the track. As the car drops, <Strong>potential energy converts to kinetic energy</Strong>. The lower the car, the faster it goes. The velocity vector (blue arrow) is always tangent to the track — that's the first derivative of the track's height profile.</Para>
      <CoasterCanvas xCar={xCar} onMove={setXCar} C={C} showVel={true} showAcc={false} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 12, color: C.muted, minWidth: 60 }}>Position</span>
        <input type="range" min={0} max={100} step={0.5} value={xCar} onChange={e => setXCar(+e.target.value)} style={{ flex: 1 }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
        {[
          { l: 'Height h(x)', v: hCar.toFixed(1) + ' m', c: C.purple },
          { l: 'Speed v', v: speed.toFixed(2) + ' m/s', c: C.blue },
          { l: 'Slope dh/dx', v: slope.toFixed(3), c: C.amber },
        ].map((x, i) => <div key={i} style={{ background: C.surface2, borderRadius: 8, padding: '8px 12px' }}>
          <div style={{ fontSize: 11, color: C.hint }}>{x.l}</div>
          <div style={{ fontFamily: 'monospace', fontSize: 13, color: x.c }}>{x.v}</div>
        </div>)}
      </div>
      <AhaBox title="The velocity vector IS the first derivative">
        The track has a shape h(x). The velocity of the car is always directed along the track — tangent to the curve. The direction of that tangent is exactly dh/dx, the first derivative. When dh/dx is steep and negative (going downhill), the car is accelerating hard.
      </AhaBox>
      <Callout color="blue" title="Energy conservation gives us speed">
        At any height h, the speed v = √(2g·Δh) where Δh is how far you've dropped from the start. This isn't calculus — it's physics. But the rate of change of speed with respect to position IS calculus: dv/dx = −g/(v) · dh/dx. The steeper the slope, the faster speed changes.
      </Callout>
    </>
  },

  // page 1 — second derivative and g-forces
  ({ C }) => {
    const [xCar, setXCar] = useState(30)
    const hCar = track(xCar)
    const slope = trackDx(xCar)
    const curv = trackD2x(xCar)
    const speed = Math.sqrt(Math.max(0, 2 * 9.8 * (track(0) + 50 - hCar)))
    const gForce = (Math.abs(curv) * speed * speed / 9.8 + 1).toFixed(2)
    const concavity = curv < -0.05 ? 'concave down (hilltop) — lighter feeling' : curv > 0.05 ? 'concave up (valley) — heavier feeling' : 'nearly flat'

    return <>
      <Tag label="G-forces" color="red" />
      <Heading>The second derivative is what you feel in your stomach</Heading>
      <Para>The first derivative dh/dx is the slope — it tells you which direction you're going. The second derivative d²h/dx² is the <Strong>curvature</Strong> — it tells you how sharply the track is bending. That curvature is what creates g-forces.</Para>
      <CoasterCanvas xCar={xCar} onMove={setXCar} C={C} showVel={true} showAcc={true} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 12, color: C.muted, minWidth: 60 }}>Position</span>
        <input type="range" min={0} max={100} step={0.5} value={xCar} onChange={e => setXCar(+e.target.value)} style={{ flex: 1 }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
        {[
          { l: 'd²h/dx² (curvature)', v: curv.toFixed(3), c: Math.abs(curv) > 0.3 ? C.red : C.muted },
          { l: 'G-force on rider', v: gForce + 'g', c: +gForce > 2 ? C.red : +gForce < 0.5 ? C.blue : C.green },
          { l: 'Speed here', v: speed.toFixed(1) + ' m/s', c: C.blue },
          { l: 'Concavity', v: concavity, c: curv < 0 ? C.blue : C.red },
        ].map((x, i) => <div key={i} style={{ background: C.surface2, borderRadius: 8, padding: '8px 12px' }}>
          <div style={{ fontSize: 11, color: C.hint }}>{x.l}</div>
          <div style={{ fontFamily: 'monospace', fontSize: 11, color: x.c, lineHeight: 1.4 }}>{x.v}</div>
        </div>)}
      </div>
      <Callout color="red" title="Concave down = hilltop = lighter feeling">
        At a hilltop, d²h/dx² {'<'} 0 (concave down). The track is curving away from you. You feel lighter — the centripetal acceleration points away from the track. If you go fast enough, you lift off the seat. Airtime!
      </Callout>
      <Callout color="amber" title="Concave up = valley = heavier feeling">
        In a valley, d²h/dx² {'>'} 0 (concave up). The track is curving toward you. You're being pushed into your seat. The faster you go, the larger the centripetal force — that's why valleys feel intense at high speed. G-force = 1 + (v²·κ)/g where κ = |d²h/dx²| is curvature.
      </Callout>
      <AhaBox title="First vs second derivative — feel the difference">
        First derivative = slope = direction of travel. You feel this as the car tilting. Second derivative = curvature = how fast direction is changing. You feel this as g-force — the force pressing you into or lifting you from the seat. The second derivative is what roller coaster designers obsess over.
      </AhaBox>
    </>
  },

  // page 2 — position velocity acceleration layers
  ({ C }) => {
    const [t, setT] = useState(20)
    const tMax = 80
    const h0 = 60
    const pos = t => h0 - 0.5 * 9.8 * t * t + 15 * t  // projectile-ish going up then down
    const vel = t => -9.8 * t + 15
    const acc = () => -9.8
    const ref = useRef(null)
    const roRef = useRef(null)

    useEffect(() => {
      const draw = () => {
        const cv = ref.current; if (!cv) return
        const W = cv.offsetWidth || 500, H = 240
        cv.width = W; cv.height = H
        const ctx = cv.getContext('2d')
        const rows = 3
        const rh = (H - 12) / rows
        const pad = { l: 44, r: 16 }
        const iw = W - pad.l - pad.r

        const datasets = [
          { fn: t => Math.max(0, pos(t)), label: 'h(t) position (m)', color: C.blue, min: 0, max: 80 },
          { fn: vel, label: "v(t) = h'(t) velocity (m/s)", color: C.amber, min: -70, max: 20 },
          { fn: acc, label: "a(t) = h''(t) = −9.8 m/s²", color: C.red, min: -15, max: 5 },
        ]

        ctx.clearRect(0, 0, W, H)

        datasets.forEach(({ fn, label, color, min, max }, ri) => {
          const y0 = ri * rh + 6
          const xS = t => pad.l + (t / tMax) * iw
          const yS = v => y0 + rh - 8 - ((v - min) / (max - min)) * (rh - 16)

          // zero line
          ctx.strokeStyle = C.hint; ctx.lineWidth = 0.5
          ctx.beginPath(); ctx.moveTo(pad.l, yS(0)); ctx.lineTo(pad.l + iw, yS(0)); ctx.stroke()

          // curve
          ctx.strokeStyle = color; ctx.lineWidth = 2
          ctx.beginPath()
          for (let i = 0; i <= 200; i++) {
            const t2 = (i / 200) * tMax
            const v = typeof fn === 'function' ? fn(t2) : fn
            i === 0 ? ctx.moveTo(xS(t2), yS(v)) : ctx.lineTo(xS(t2), yS(v))
          }
          ctx.stroke()

          // current value dot
          const cv2 = typeof fn === 'function' ? fn(t / 10) : fn
          ctx.fillStyle = color; ctx.beginPath()
          ctx.arc(xS(t / 10), yS(cv2), 5, 0, Math.PI * 2); ctx.fill()

          // vertical time line
          ctx.strokeStyle = C.amber; ctx.lineWidth = 1; ctx.setLineDash([3, 3])
          ctx.beginPath(); ctx.moveTo(xS(t / 10), y0 + 6); ctx.lineTo(xS(t / 10), y0 + rh - 8); ctx.stroke()
          ctx.setLineDash([])

          // label
          ctx.fillStyle = color; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'
          ctx.fillText(label, pad.l + 4, y0 + 15)

          // value
          ctx.fillStyle = C.text; ctx.font = '500 11px sans-serif'; ctx.textAlign = 'left'
          ctx.fillText((typeof cv2 === 'number' ? cv2.toFixed(1) : cv2.toFixed(1)), xS(t / 10) + 7, yS(cv2) - 5)

          // separator
          if (ri < rows - 1) {
            ctx.strokeStyle = C.border; ctx.lineWidth = 1
            ctx.beginPath(); ctx.moveTo(0, y0 + rh); ctx.lineTo(W, y0 + rh); ctx.stroke()
          }
        })
      }
      draw()
      if (!roRef.current) { roRef.current = new ResizeObserver(draw); if (ref.current?.parentElement) roRef.current.observe(ref.current.parentElement) }
      return () => { if (roRef.current) { roRef.current.disconnect(); roRef.current = null } }
    }, [t, C])

    const p = pos(t / 10), v = vel(t / 10)

    return <>
      <Tag label="Three layers" color="purple" />
      <Heading>Position → velocity → acceleration: three stories from one object</Heading>
      <Para>A roller coaster car launches off the track into the air (let's say from a launch coaster). Three graphs — three derivatives — three completely different stories, all about the same object at the same moment.</Para>
      <canvas ref={ref} style={{ width: '100%', height: 240, display: 'block' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0 12px' }}>
        <span style={{ fontSize: 12, color: C.muted, minWidth: 40 }}>Time</span>
        <input type="range" min={0} max={tMax} step={1} value={t} onChange={e => setT(+e.target.value)} style={{ flex: 1 }} />
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: C.amber, minWidth: 48 }}>{(t / 10).toFixed(1)}s</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
        {[
          { l: 'Height h(t)', v: Math.max(0, p).toFixed(1) + ' m', c: C.blue },
          { l: 'Velocity h\'(t)', v: v.toFixed(1) + ' m/s', c: v > 0 ? C.amber : C.red },
          { l: 'Acceleration h\'\'(t)', v: '−9.8 m/s²', c: C.red },
        ].map((x, i) => <div key={i} style={{ background: C.surface2, borderRadius: 8, padding: '8px 12px' }}>
          <div style={{ fontSize: 11, color: C.hint }}>{x.l}</div>
          <div style={{ fontFamily: 'monospace', fontSize: 13, color: x.c }}>{x.v}</div>
        </div>)}
      </div>
      <AhaBox title="The derivative is the slope of the graph below it">
        Where the blue (position) curve is at its peak, the orange (velocity) curve crosses zero — because the slope of position is zero at the top. Where velocity crosses zero and goes negative, position is at maximum and starts falling. The red (acceleration) is constant at −9.8 m/s² always — gravity is steady. Each graph is the derivative of the one above.
      </AhaBox>
      <Callout color="amber" title="Where velocity = 0, position is at a maximum">
        This is calculus in action: to find the highest point of the trajectory, set h′(t) = v(t) = 0 and solve for t. That's exactly what "critical points" means — the first derivative is zero at maxima and minima.
      </Callout>
    </>
  },
]

const PAGE_LABELS = ['Height & speed', 'G-forces', 'Three layers']

export default function RollerCoaster({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
