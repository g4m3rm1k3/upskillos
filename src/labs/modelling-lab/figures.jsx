import { useEffect, useRef, useState } from 'react'
import { COOLING_FIGURES } from './coolingFigures.jsx'
import { FLOW_FIGURES } from './flowFigures.jsx'
import { HEAT_FIGURES } from './heatFigures.jsx'
import { MATERIAL_FIGURES } from './materialFigures.jsx'
import { STEP_FIGURES } from './stepFigures.jsx'

const minus = (value) => String(value).replace('-', '−')

/** A tube between two marks: slide the liquid and see how its length becomes a temperature. */
function Column() {
  const ice = 40, boil = 240
  const [length, setLength] = useState(90)
  const degrees = (length - ice) / 2, y = (mm) => 290 - mm
  return (
    <figure className="ml-figure">
      <div className="ml-figure-row">
        <svg viewBox="0 0 260 320" role="img" aria-label={`The column is ${length} millimetres long, which is ${degrees} degrees Celsius`}>
          <rect x="112" y="24" width="16" height="270" rx="8" className="tube" />
          <rect x="115" y={y(length)} width="10" height={length} className="liquid" />
          <circle cx="120" cy="298" r="16" className="liquid" />
          {Array.from({ length: 11 }, (_, i) => <line key={i} x1="130" x2={i % 10 ? 138 : 150} y1={y(ice + i * 20)} y2={y(ice + i * 20)} className="tick" />)}
          <text x="156" y={y(ice) + 5}>0 °C · 40 mm</text><text x="156" y={y(boil) + 5}>100 °C · 240 mm</text>
          <line x1="78" x2="110" y1={y(length)} y2={y(length)} className="pointer" /><text x="72" y={y(length) + 5} textAnchor="end">{length} mm</text>
        </svg>
        <div className="ml-figure-side">
          <label>Length of the column: <strong>{length} mm</strong><input type="range" min="20" max="250" step="2" value={length} onChange={(event) => setLength(Number(event.target.value))} /></label>
          <p>{length} − 40 = <strong>{minus(length - ice)}</strong> mm {length < ice ? 'from the ice mark (below it)' : 'above the ice mark'}</p>
          <p>{minus(length - ice)} ÷ 2 = <strong>{minus(degrees)} °C</strong></p>
        </div>
      </div>
      <figcaption>Slide the column to the ice mark, and to the boiling mark. Then below the ice mark: the same working gives a number below zero.</figcaption>
    </figure>
  )
}

const DOTS = Array.from({ length: 26 }, (_, i) => {
  const angle = (i * 137.5 * Math.PI) / 180, pace = 0.45 + ((i * 7) % 26) / 23
  return { x: 16 + ((i * 61) % 330), y: 14 + ((i * 37) % 170), dx: Math.cos(angle) * pace, dy: Math.sin(angle) * pace }
})

/** Particles of a gas. Their pace goes with the square root of the kelvin temperature. */
function Particles() {
  const [celsius, setCelsius] = useState(20)
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const circles = useRef([]), dots = useRef(DOTS.map(d => ({ ...d }))), pace = useRef(1)
  useEffect(() => { pace.current = Math.sqrt((celsius + 273) / 293) }, [celsius])
  useEffect(() => {
    if (!playing) return undefined
    let frame, last = performance.now()
    const tick = (now) => {
      const time = Math.min(40, now - last) * 0.09 * pace.current
      last = now
      dots.current.forEach((d, i) => {
        d.x += d.dx * time; d.y += d.dy * time
        if (d.x < 7 || d.x > 353) { d.dx = -d.dx; d.x = Math.min(353, Math.max(7, d.x)) }
        if (d.y < 7 || d.y > 193) { d.dy = -d.dy; d.y = Math.min(193, Math.max(7, d.y)) }
        circles.current[i]?.setAttribute('cx', d.x); circles.current[i]?.setAttribute('cy', d.y)
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])
  return (
    <figure className="ml-figure">
      <div className="ml-figure-row">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Particles of a gas at ${celsius} degrees Celsius: the hotter, the faster`}>
          <rect x="1" y="1" width="358" height="198" rx="8" className="box" />
          {DOTS.map((d, i) => <circle key={i} ref={(el) => { circles.current[i] = el }} cx={d.x} cy={d.y} r="5" className="liquid" />)}
        </svg>
        <div className="ml-figure-side">
          <label>Temperature: <strong>{minus(celsius)} °C</strong><input type="range" min="-270" max="500" step="10" value={celsius} onChange={(event) => setCelsius(Number(event.target.value))} /></label>
          <button type="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
        </div>
      </div>
      <figcaption>Pick one fast particle and one slow one. Warm the gas and cool it: both change, but the fast one stays faster. (Real particles also bump into each other, which this picture leaves out.)</figcaption>
    </figure>
  )
}

/** Pressure against temperature for one sealed bottle, with the line continued to where it runs out. */
function Gas() {
  const [t, setT] = useState(100)
  const x = (c) => 40 + (c + 300) * 0.8, y = (p) => 190 - p * 1.1, p = Math.max(0, 100 + t * 0.366)
  return (
    <figure className="ml-figure">
      <div className="ml-figure-row">
        <svg viewBox="0 0 380 235" role="img" aria-label={`At ${t} degrees Celsius the pressure is ${p.toFixed(1)} kilopascals`}>
          <line x1="40" x2="370" y1="190" y2="190" className="tick" /><line x1={x(0)} x2={x(0)} y1="20" y2="190" className="tick faint" />
          <line x1={x(-273)} y1={y(0)} x2={x(-50)} y2={y(81.7)} className="fit guess" /><line x1={x(-50)} y1={y(81.7)} x2={x(100)} y2={y(136.6)} className="fit" />
          {[[-50, 81.7], [0, 100], [50, 118.3], [100, 136.6]].map(([c, v]) => <circle key={c} cx={x(c)} cy={y(v)} r="4" className="measured" />)}
          <circle cx={x(t)} cy={y(p)} r="7" className="now" />
          {[-273, -200, -100, 0, 100].map(c => <text key={c} x={x(c)} y="208" textAnchor="middle">{minus(c)}</text>)}
          <text x="205" y="228" textAnchor="middle">temperature in °C</text><text x="44" y="16">pressure in kPa</text>
        </svg>
        <div className="ml-figure-side">
          <label>Temperature: <strong>{minus(t)} °C</strong><input type="range" min="-273" max="100" value={t} onChange={(event) => setT(Number(event.target.value))} /></label>
          <p>Pressure: <strong>{p.toFixed(1)} kPa</strong></p>
        </div>
      </div>
      <figcaption>The dots are measurements. The dashed part is the line continued, where nobody measured this bottle.</figcaption>
    </figure>
  )
}

export const FIGURES = { column: Column, particles: Particles, gas: Gas, ...HEAT_FIGURES, ...MATERIAL_FIGURES, ...FLOW_FIGURES, ...COOLING_FIGURES, ...STEP_FIGURES }
