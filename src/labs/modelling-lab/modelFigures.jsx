import { useState } from 'react'
import { KEPT_BACK, READINGS, RULE, predict } from './lessons/bottle.js'

const W = 460, H = 300, LEFT = 52, BOTTOM = 40
const minus = (value) => String(value).replace('-', '−')

/** Axes with their numbers and units. `children` gets the functions that place a point. */
function Graph({ xs, ys, xName = 'temperature in °C', yName = 'pressure in kPa', label, height = H, onPick, children }) {
  const x = (v) => LEFT + ((v - xs[0]) / (xs.at(-1) - xs[0])) * (W - LEFT - 16), y = (v) => height - BOTTOM - ((v - ys[0]) / (ys.at(-1) - ys[0])) * (height - BOTTOM - 28)
  const click = (event) => {
    const box = event.currentTarget.getBoundingClientRect(), px = ((event.clientX - box.left) / box.width) * W, py = ((event.clientY - box.top) / box.height) * height
    onPick(xs[0] + ((px - LEFT) / (W - LEFT - 16)) * (xs.at(-1) - xs[0]), ys[0] + ((height - BOTTOM - py) / (height - BOTTOM - 28)) * (ys.at(-1) - ys[0]))
  }
  return (
    <svg className="ml-graph" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} onClick={onPick ? click : undefined} style={onPick && { cursor: 'crosshair' }}>
      {xs.map(v => <g key={v}><line x1={x(v)} x2={x(v)} y1={y(ys[0])} y2={y(ys.at(-1))} className="grid" /><text x={x(v)} y={height - BOTTOM + 16} textAnchor="middle">{minus(v)}</text></g>)}
      {ys.map(v => <g key={v}><line x1={x(xs[0])} x2={x(xs.at(-1))} y1={y(v)} y2={y(v)} className="grid" /><text x={LEFT - 7} y={y(v) + 4} textAnchor="end">{minus(v)}</text></g>)}
      <line x1={LEFT} x2={W - 16} y1={y(ys[0])} y2={y(ys[0])} className="tick" /><line x1={LEFT} x2={LEFT} y1={y(ys[0])} y2={y(ys.at(-1))} className="tick" />
      <text x={(W + LEFT) / 2} y={height - 6} textAnchor="middle">{xName}</text><text x="6" y="15">{yName}</text>
      {children(x, y)}
    </svg>
  )
}
const XS = [0, 20, 40, 60, 80, 100], YS = [80, 90, 100, 110, 120, 130]

/** Put the five readings on the graph yourself. */
export function Place() {
  const [placed, setPlaced] = useState(0)
  const [at, setAt] = useState([50, 85])
  const [say, setSay] = useState(null)
  const next = READINGS[placed]
  const put = () => {
    const across = Math.abs(at[0] - next[0]) <= 1.5, up = Math.abs(at[1] - next[1]) <= 0.8
    if (across && up) { setPlaced(placed + 1); setSay(null); return }
    setSay(!across && !up ? `First go ${next[0]} to the right, then up to ${next[1]}.` : across ? `${next[0]} °C is right. Now the height: ${next[1]} kPa is ${at[1] > next[1] ? 'lower' : 'higher'}.` : `The height is right. But this reading was at ${next[0]} °C, further to the ${at[0] > next[0] ? 'left' : 'right'}.`)
  }
  const move = (i, value) => { setAt(at.map((v, k) => (k === i ? value : v))); setSay(null) }
  return (
    <figure className="ml-figure">
      <div className="ml-figure-row">
        <Graph xs={XS} ys={YS} label={`A graph with ${placed} of 5 readings on it`} onPick={next && ((a, b) => { setAt([Math.round(Math.min(100, Math.max(0, a))), Math.round(Math.min(130, Math.max(80, b)) * 2) / 2]); setSay(null) })}>
          {(x, y) => <>
            {READINGS.slice(0, placed).map(([t, p]) => <circle key={t} cx={x(t)} cy={y(p)} r="5" className="measured" />)}
            {next && <><line x1={x(at[0])} x2={x(at[0])} y1={y(80)} y2={y(at[1])} className="pointer" strokeDasharray="4 4" /><line x1={x(0)} x2={x(at[0])} y1={y(at[1])} y2={y(at[1])} className="pointer" strokeDasharray="4 4" /><circle cx={x(at[0])} cy={y(at[1])} r="6" className="now" /></>}
          </>}
        </Graph>
        <div className="ml-figure-side">
          {next ? <>
            <p>Reading {placed + 1} of 5: <strong>{next[0]} °C, {next[1].toFixed(1)} kPa</strong></p>
            <label>To the right: <strong>{at[0]} °C</strong><input type="range" min="0" max="100" value={at[0]} onChange={(event) => move(0, Number(event.target.value))} /></label>
            <label>Up: <strong>{at[1].toFixed(1)} kPa</strong><input type="range" min="80" max="130" step="0.5" value={at[1]} onChange={(event) => move(1, Number(event.target.value))} /></label>
            <button type="button" className="ml-primary" onClick={put}>Put the dot here</button>
            <div role="status">{say && <p className="ml-say bad">{say}</p>}</div>
          </> : <><p className="ml-say ok">All five are on the graph. Do they bend, or do they lie on a straight line?</p><button type="button" onClick={() => setPlaced(0)}>Start again</button></>}
        </div>
      </div>
      <figcaption>Click on the graph, or use the sliders. Close is good enough: a dot has a size too.</figcaption>
    </figure>
  )
}

const Dots = ({ x, y, points = READINGS }) => points.map(([t, p]) => <circle key={t} cx={x(t)} cy={y(p)} r="5" className="measured" />)
const Misses = ({ x, y, rule }) => READINGS.map(([t, p]) => <line key={t} x1={x(t)} x2={x(t)} y1={y(p)} y2={y(predict(t, rule))} className="miss" />)

/** Two sliders, one line: keep all the misses small. */
export function Fit() {
  const [start, setStart] = useState(86), [slope, setSlope] = useState(0.2)
  const rule = { start, slope }, worst = Math.max(...READINGS.map(([t, p]) => Math.abs(p - predict(t, rule))))
  // The line stops at the edge of the graph.
  const end = slope > 0 ? Math.min(100, (130 - start) / slope) : 100
  return (
    <figure className="ml-figure">
      <div className="ml-figure-row">
        <Graph xs={XS} ys={YS} label={`The line starts at ${start} and rises by ${slope} for each degree. The biggest miss is ${worst.toFixed(1)}`}>
          {(x, y) => <><Misses x={x} y={y} rule={rule} /><line x1={x(0)} y1={y(start)} x2={x(end)} y2={y(predict(end, rule))} className="fit" /><Dots x={x} y={y} /></>}
        </Graph>
        <div className="ml-figure-side">
          <label>Starting value: <strong>{start.toFixed(1)} kPa</strong><input type="range" min="80" max="100" step="0.1" value={start} onChange={(event) => setStart(Number(event.target.value))} /></label>
          <label>Slope: <strong>{slope.toFixed(3)} kPa for each degree</strong><input type="range" min="0" max="0.6" step="0.001" value={slope} onChange={(event) => setSlope(Number(event.target.value))} /></label>
          <p>Biggest miss: <strong>{worst.toFixed(1)} kPa</strong></p>
          {worst <= 0.7 && <p className="ml-say ok">That's a good line. Compare your two numbers with the ones you're about to work out.</p>}
        </div>
      </div>
      <figcaption>One slider moves the whole line up and down. The other one tilts it. Try to get the biggest miss below 0.7 kPa.</figcaption>
    </figure>
  )
}

/** The model with the reading it hadn't seen, and the misses by themselves. */
export function Check() {
  const [seen, setSeen] = useState(false)
  const all = seen ? [...READINGS, KEPT_BACK] : READINGS
  return (
    <figure className="ml-figure">
      <div className="ml-figure-row">
        <Graph xs={XS} ys={YS} label="The model's line with the readings">
          {(x, y) => <><line x1={x(0)} y1={y(predict(0))} x2={x(100)} y2={y(predict(100))} className="fit" /><Dots x={x} y={y} />{seen && <circle cx={x(KEPT_BACK[0])} cy={y(KEPT_BACK[1])} r="7" className="now" />}</>}
        </Graph>
        <Graph xs={XS} ys={[-2, -1, 0, 1, 2]} yName="miss in kPa" height={200} label="The misses of each reading, some above zero and some below">
          {(x, y) => <><line x1={x(0)} x2={x(100)} y1={y(0)} y2={y(0)} className="fit" />{all.map(([t, p]) => <g key={t}><line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(p - predict(t))} className="miss" /><circle cx={x(t)} cy={y(p - predict(t))} r="5" className={t === KEPT_BACK[0] ? 'now' : 'measured'} /></g>)}</>}
        </Graph>
      </div>
      <button type="button" onClick={() => setSeen(!seen)}>{seen ? 'Take the new reading away' : 'Show the reading at 85 °C'}</button>
      <figcaption>Above: the model and the readings. Below: only the misses, measured minus predicted, so that you can see whether they have a pattern.</figcaption>
    </figure>
  )
}

/** The same line, followed far past the measurements. */
export function Limits() {
  const [t, setT] = useState(40)
  const p = predict(t), inside = t >= 10 && t <= 85
  return (
    <figure className="ml-figure">
      <div className="ml-figure-row">
        <Graph xs={[-300, -200, -100, 0, 100]} ys={[0, 50, 100, 150]} label={`At ${t} degrees the model says ${p.toFixed(1)} kilopascals`}>
          {(x, y) => <><rect x={x(10)} width={x(85) - x(10)} y={y(150)} height={y(0) - y(150)} className="measuredzone" /><line x1={x(-RULE.start / RULE.slope)} y1={y(0)} x2={x(10)} y2={y(predict(10))} className="fit guess" /><line x1={x(10)} y1={y(predict(10))} x2={x(85)} y2={y(predict(85))} className="fit" /><line x1={x(85)} y1={y(predict(85))} x2={x(100)} y2={y(predict(100))} className="fit guess" /><circle cx={x(t)} cy={y(p)} r="7" className="now" /></>}
        </Graph>
        <div className="ml-figure-side">
          <label>Temperature: <strong>{minus(t)} °C</strong><input type="range" min="-276" max="100" value={t} onChange={(event) => setT(Number(event.target.value))} /></label>
          <p>The model says: <strong>{Math.max(0, p).toFixed(1)} kPa</strong></p>
          <p className={`ml-say ${inside ? 'ok' : 'bad'}`}>{inside ? 'We measured here. You can rely on it.' : t < -190 ? 'Nobody measured here, and air turns liquid around here. The line isn\'t true any more.' : 'Nobody measured here. It\'s a guess, and it gets weaker the further you go.'}</p>
        </div>
      </div>
      <figcaption>The green band is where the readings were taken. The dashed line is extrapolation.</figcaption>
    </figure>
  )
}
