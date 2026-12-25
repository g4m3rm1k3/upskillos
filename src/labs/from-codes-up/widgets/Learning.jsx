// Stage 12, learning. The widgets run the learner's functions (lineAt, lineError, nudge, slopeAt,
// descentStep, fire, perceptronStep, makeNet, forward, lossAt, backprop, trainNet, makeClusters, scoreOf,
// knn, probability, classifier, trainLogistic) and step through the same work one candidate, step,
// example or pass at a time.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'

const PTS = [[0, 1], [1, 3], [2, 5], [3, 7]]
const XOR = [[[0, 0], 0], [[0, 1], 1], [[1, 0], 1], [[1, 1], 0]]
const TABLES = {
  AND: [[[0, 0], 0], [[0, 1], 0], [[1, 0], 0], [[1, 1], 1]],
  OR: [[[0, 0], 0], [[0, 1], 1], [[1, 0], 1], [[1, 1], 1]],
  XOR,
}
const r2 = x => Math.round(x * 100) / 100
const r4 = x => Math.round(x * 1e4) / 1e4
const pct = x => `${Math.round(x * 100)}%`

/** World-to-pixel maps for a plot box with a small margin. */
function plane([x0, x1, y0, y1], W, H, M = 26) {
  return {
    W, H, M,
    sx: x => M + ((x - x0) / (x1 - x0)) * (W - 2 * M),
    sy: y => H - M - ((y - y0) / (y1 - y0)) * (H - 2 * M),
    box: [x0, x1, y0, y1],
  }
}

/** Axes with a few ticks, and a clip region for everything drawn inside. */
function Axes({ p, id, xt = [], yt = [] }) {
  const [x0, x1, y0, y1] = p.box
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1)
  return <g>
    <defs><clipPath id={id}><rect x={p.M} y={p.M} width={p.W - 2 * p.M} height={p.H - 2 * p.M} /></clipPath></defs>
    <rect x={p.M} y={p.M} width={p.W - 2 * p.M} height={p.H - 2 * p.M} className="fcu-plot-bg" />
    <line x1={p.sx(x0)} y1={p.sy(ay)} x2={p.sx(x1)} y2={p.sy(ay)} className="fcu-axis" />
    <line x1={p.sx(ax)} y1={p.sy(y0)} x2={p.sx(ax)} y2={p.sy(y1)} className="fcu-axis" />
    {xt.map(t => <text key={`x${t}`} x={p.sx(t)} y={p.sy(ay) + 14} textAnchor="middle" className="fcu-sym-small">{t}</text>)}
    {yt.map(t => <text key={`y${t}`} x={p.sx(ax) - 5} y={p.sy(t) + 4} textAnchor="end" className="fcu-sym-small">{t}</text>)}
  </g>
}

/** The line w0·x + w1·y + b = 0 across the box. */
function Boundary({ p, w, b, cls = 'fcu-boundary' }) {
  const [x0, x1, y0, y1] = p.box
  if (Math.abs(w[1]) > 1e-9) {
    const y = x => -(w[0] * x + b) / w[1]
    return <line x1={p.sx(x0)} y1={p.sy(y(x0))} x2={p.sx(x1)} y2={p.sy(y(x1))} className={cls} />
  }
  if (Math.abs(w[0]) > 1e-9) { const x = -b / w[0]; return <line x1={p.sx(x)} y1={p.sy(y0)} x2={p.sx(x)} y2={p.sy(y1)} className={cls} /> }
  return null
}

/** A curve plot: x against y, with a dot at the current point. */
function Curve({ pts, at, xLabel, yLabel, log = false }) {
  const f = log ? y => Math.log10(Math.max(y, 1e-6)) : y => y
  const ys = pts.map(q => f(q[1])), xs = pts.map(q => q[0])
  const lo = Math.min(...ys), hi = Math.max(...ys, lo + 1e-9)
  const p = plane([Math.min(...xs), Math.max(...xs), lo, hi], 300, 190, 44)
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${p.sx(q[0])},${p.sy(f(q[1]))}`).join(' ')
  const yt = log ? [...new Set([Math.ceil(lo), Math.floor(hi)])] : [r2(lo), r2(hi)]
  return <svg viewBox="0 0 300 190" className="fcu-schematic fcu-curve-svg" role="img" aria-label={`${yLabel} against ${xLabel}`}>
    <rect x={44} y={44} width={212} height={102} className="fcu-plot-bg" />
    <path d={d} className="fcu-curve-line" />
    {at && <circle cx={p.sx(at[0])} cy={p.sy(f(at[1]))} r={5} className="fcu-curve-dot" />}
    {yt.map(t => <text key={t} x={40} y={p.sy(t) + 4} textAnchor="end" className="fcu-sym-small">{log ? `10^${t}` : t}</text>)}
    <text x={44} y={p.sy(lo) + 16} className="fcu-sym-small">{r2(Math.min(...xs))}</text>
    <text x={256} y={p.sy(lo) + 16} textAnchor="end" className="fcu-sym-small">{r2(Math.max(...xs))}</text>
    <text x={150} y={186} textAnchor="middle" className="fcu-sym-small">{xLabel}</text>
    <text x={44} y={30} className="fcu-sym-small">{yLabel}{log ? ' (log scale)' : ''} ↑</text>
  </svg>
}

/** Points with a line and each miss drawn. */
function LinePlot({ fns, m, b, id }) {
  const p = plane([-0.5, 4, -1, 9], 300, 260)
  return <svg viewBox="0 0 300 260" className="fcu-schematic fcu-learn-svg" role="img" aria-label={`The line y = ${r2(m)}x + ${r2(b)} through four points`}>
    <Axes p={p} id={id} xt={[0, 1, 2, 3, 4]} yt={[0, 4, 8]} />
    <g clipPath={`url(#${id})`}>
      {PTS.map(([x, y]) => { const pred = fns.lineAt(m, b, x); return <line key={x} x1={p.sx(x)} y1={p.sy(y)} x2={p.sx(x)} y2={p.sy(pred)} className="fcu-miss" /> })}
      <line x1={p.sx(-0.5)} y1={p.sy(fns.lineAt(m, b, -0.5))} x2={p.sx(4)} y2={p.sy(fns.lineAt(m, b, 4))} className="fcu-fit-line" />
      {PTS.map(([x, y]) => <circle key={x} cx={p.sx(x)} cy={p.sy(y)} r={5} className="fcu-dot-1" />)}
    </g>
  </svg>
}

/** 12.1: sliders for m and b, the misses and their squares, and a nudge stepped. */
export function FitWidget({ fns }) {
  const [m, setM] = useState(0)
  const [b, setB] = useState(1)
  const [h, setH] = useState(0.5)
  const misses = PTS.map(([x, y]) => fns.lineAt(m, b, x) - y)
  const e = fns.lineError(m, b, PTS)
  const next = fns.nudge(m, b, PTS, h)
  const frames = [
    { say: `y = ${r2(m)}x + ${r2(b)}. Misses ${misses.map(r2).join(', ')}; squared ${misses.map(q => r2(q * q)).join(', ')}; mean ${r2(e)}.` },
    { say: `Candidate m − h = ${r2(m - h)}: error ${r2(fns.lineError(m - h, b, PTS))}.`, c: m - h },
    { say: `Candidate m + h = ${r2(m + h)}: error ${r2(fns.lineError(m + h, b, PTS))}.`, c: m + h },
    { say: next === m ? `Neither beats ${r2(e)}: your nudge keeps m = ${r2(m)}.` : `Your nudge picks m = ${r2(next)} (error ${r2(fns.lineError(next, b, PTS))}). Press Apply.`, c: next },
  ]
  const steps = useSteps(frames, `${m}-${b}-${h}`, 900)
  const curve = useMemo(() => Array.from({ length: 41 }, (_, i) => { const q = -1 + i * 0.125; return [q, fns.lineError(q, b, PTS)] }), [fns, b])
  const shownM = steps.frame.c ?? m
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">slope m <input type="range" min={-1} max={4} step={0.25} value={m} onChange={ev => setM(Number(ev.target.value))} /> {r2(m)}</label>
      <label className="fcu-input-label">intercept b <input type="range" min={-2} max={4} step={0.25} value={b} onChange={ev => setB(Number(ev.target.value))} /> {r2(b)}</label>
      <label className="fcu-input-label">h <select value={h} onChange={ev => setH(Number(ev.target.value))}>{[0.125, 0.25, 0.5, 1].map(v => <option key={v} value={v}>{v}</option>)}</select></label>
      <button type="button" className="fcu-primary" onClick={() => setM(next)} disabled={next === m}>Apply nudge</button>
    </div>
    <div className="fcu-panel fcu-learn">
      <LinePlot fns={fns} m={shownM} b={b} id="fcu-fit-clip" />
      <div>
        <Curve pts={curve} at={[shownM, fns.lineError(shownM, b, PTS)]} xLabel="slope m (b held)" yLabel="error" />
        <table className="fcu-values"><thead><tr><th>x</th>{PTS.map(q => <th key={q[0]}>{q[0]}</th>)}</tr></thead>
          <tbody><tr><th>miss</th>{misses.map((q, i) => <td key={i}>{r2(q)}</td>)}</tr><tr><th>squared</th>{misses.map((q, i) => <td key={i}>{r2(q * q)}</td>)}</tr><tr><th>error</th><td colSpan={4}><b>{r2(e)}</b></td></tr></tbody></table>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const RATES = [{ label: '0.01', input: 0.01 }, { label: '0.05', input: 0.05 }, { label: '0.2', input: 0.2 }, { label: '0.3', input: 0.3 }]

/** 12.2: descent from [0, 0] at a chosen rate, step by step. */
export function DescentWidget({ fns }) {
  const [which, setWhich] = useState(1)
  const rate = RATES[which].input
  const path = useMemo(() => {
    const out = [[0, 0]]
    for (let i = 0; i < 30; i++) out.push(fns.descentStep(...out[out.length - 1], PTS, rate))
    return out
  }, [fns, rate])
  const errs = path.map(([m, b]) => fns.lineError(m, b, PTS))
  const frames = path.map(([m, b], i) => {
    if (i === 0) return { i, say: `Start at m = 0, b = 0: error ${r2(errs[0])}. Rate ${rate}.` }
    const [pm, pb] = path[i - 1]
    const gm = fns.slopeAt(q => fns.lineError(q, pb, PTS), pm), gb = fns.slopeAt(q => fns.lineError(pm, q, PTS), pb)
    return { i, say: `Step ${i}: slopes ${r4(gm)} (m) and ${r4(gb)} (b); m = ${r4(pm)} − ${rate} × ${r4(gm)} = ${r4(m)}, b = ${r4(b)}. Error ${r4(errs[i])}${errs[i] > errs[i - 1] ? ': it went UP, the step overshot' : ''}.` }
  })
  const steps = useSteps(frames, String(which), 450)
  const [m, b] = path[steps.i]
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><span className="fcu-input-label">rate</span><Examples examples={RATES} value={which} onChange={setWhich} label="Rate" /></div>
    <div className="fcu-panel fcu-learn">
      <LinePlot fns={fns} m={m} b={b} id="fcu-desc-clip" />
      <div>
        <Curve pts={errs.map((e, i) => [i, e])} at={[steps.i, errs[steps.i]]} xLabel="step" yLabel="error" log />
        <p className="fcu-muted">m = <b>{r4(m)}</b>, b = <b>{r4(b)}</b>, error <b>{r4(errs[steps.i])}</b>. The best line is m = 2, b = 1.</p>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next step" /></div>
  </div>
}

const TABLE_EX = ['AND', 'OR', 'XOR'].map(k => ({ label: k, input: k }))

/** 12.3: the perceptron rule example by example on a truth table, the line swinging. */
export function NeuronWidget({ fns }) {
  const [which, setWhich] = useState(0)
  const rows = TABLES[TABLE_EX[which].input]
  const frames = useMemo(() => {
    let w = [0, 0], bias = 0
    const fr = [{ w, bias, say: 'Weights [0, 0], bias 0: the neuron says 0 everywhere.' }]
    for (let e = 0; e < 6; e++) {
      let wrong = 0
      rows.forEach(([x, want], k) => {
        const said = fns.fire(w, bias, x)
        if (said !== want) wrong++
        const next = fns.perceptronStep(w, bias, x, want)
        fr.push({ w: next.w, bias: next.bias, hot: k, said, want, say: `Pass ${e + 1}, input (${x}): total ${w[0] * x[0] + w[1] * x[1] + bias}, says ${said}, wants ${want}. ${said === want ? 'Right: no change.' : `Wrong: weights [${next.w}], bias ${next.bias}.`}${k === 3 ? ` ${wrong} mistake${wrong === 1 ? '' : 's'} this pass.` : ''}` })
        w = next.w; bias = next.bias
      })
    }
    return fr
  }, [fns, rows])
  const steps = useSteps(frames, String(which), 600)
  const fr = steps.frame
  const p = plane([-0.5, 1.5, -0.5, 1.5], 260, 260)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={TABLE_EX} value={which} onChange={setWhich} label="Truth table" /></div>
    <div className="fcu-panel fcu-learn">
      <svg viewBox="0 0 260 260" className="fcu-schematic fcu-learn-svg fcu-learn-small" role="img" aria-label={`Weights ${fr.w}, bias ${fr.bias}`}>
        <Axes p={p} id="fcu-neuron-clip" xt={[0, 1]} yt={[1]} />
        <g clipPath="url(#fcu-neuron-clip)"><Boundary p={p} w={fr.w} b={fr.bias} /></g>
        {rows.map(([x, want], k) => { const said = fns.fire(fr.w, fr.bias, x); return <g key={k}>
          <circle cx={p.sx(x[0])} cy={p.sy(x[1])} r={11} className={`${want ? 'fcu-dot-1' : 'fcu-dot-0'} ${said !== want ? 'fcu-dot-wrong' : ''} ${fr.hot === k ? 'fcu-dot-now' : ''}`} />
          <text x={p.sx(x[0])} y={p.sy(x[1]) + 4} textAnchor="middle" className="fcu-dot-label">{want}</text>
        </g> })}
      </svg>
      <div>
        <table className="fcu-values"><thead><tr><th>input</th><th>wants</th><th>says now</th></tr></thead>
          <tbody>{rows.map(([x, want], k) => { const said = fns.fire(fr.w, fr.bias, x); return <tr key={k} className={fr.hot === k ? 'fcu-row-wrote' : ''}><td>({x.join(', ')})</td><td>{want}</td><td className={said !== want ? 'fcu-err-cell' : ''}>{said}</td></tr> })}</tbody></table>
        <p className="fcu-muted">w = [{fr.w.join(', ')}], bias {fr.bias}. The line is where w·x + bias = 0; red rings are inputs it gets wrong.</p>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next example" /></div>
  </div>
}

/** The 2-2-1 network drawn with its values and weights. */
function NetDrawing({ net, x, act, hot }) {
  const pos = { x0: [50, 70], x1: [50, 190], h0: [190, 70], h1: [190, 190], out: [330, 130] }
  const edge = (a, b, wt, label) => { const [x1, y1] = pos[a], [x2, y2] = pos[b]; return <g key={a + b}>
    <line x1={x1} y1={y1} x2={x2} y2={y2} className={`fcu-net-edge ${wt >= 0 ? 'fcu-net-pos' : 'fcu-net-neg'} ${hot?.includes(b) ? 'fcu-net-hot' : ''}`} style={{ strokeWidth: 1 + Math.min(6, Math.abs(wt) * 1.5) }} />
    {(() => { const t = a.startsWith('x') ? 0.32 : 0.5; return <text x={x1 + (x2 - x1) * t} y={y1 + (y2 - y1) * t - 7} textAnchor="middle" className="fcu-sym-small fcu-net-w">{label}{r2(wt)}</text> })()}
  </g> }
  const node = (k, val, sub) => <g key={k}><circle cx={pos[k][0]} cy={pos[k][1]} r={26} className={`fcu-net-node ${hot?.includes(k) ? 'fcu-net-hot' : ''}`} /><text x={pos[k][0]} y={pos[k][1] - 2} textAnchor="middle" className="fcu-sym-small">{k}</text><text x={pos[k][0]} y={pos[k][1] + 13} textAnchor="middle" className="fcu-net-val">{val}</text>{sub && <text x={pos[k][0]} y={pos[k][1] + 42} textAnchor="middle" className="fcu-sym-small">{sub}</text>}</g>
  return <svg viewBox="0 0 380 250" className="fcu-schematic fcu-net-svg" role="img" aria-label="Network: two inputs, two hidden neurons, one output, with weights">
    {[0, 1].flatMap(j => [0, 1].map(i => edge(`x${i}`, `h${j}`, net.w[j][i], '')))}
    {[0, 1].map(j => edge(`h${j}`, 'out', net.v[j], ''))}
    {node('x0', x[0])}{node('x1', x[1])}
    {node('h0', act ? r2(act.h[0]) : '?', `bias ${r2(net.wb[0])}`)}{node('h1', act ? r2(act.h[1]) : '?', `bias ${r2(net.wb[1])}`)}
    {node('out', act ? r2(act.out) : '?', `bias ${r2(net.vb)}`)}
  </svg>
}

/** 12.4: forward and backward through the network on one example; then training on XOR. */
export function BackpropWidget({ fns }) {
  const [seed, setSeed] = useState(1)
  const [ex, setEx] = useState(2)
  const [epochs, setEpochs] = useState(0)
  const RATE = 2
  const net = useMemo(() => fns.trainNet(fns.makeNet(seed), XOR, RATE, epochs), [fns, seed, epochs])
  const [x, want] = XOR[ex]
  const frames = useMemo(() => {
    const act = fns.forward(net, x)
    const after = fns.backprop(structuredClone(net), x, want, RATE)
    const dOut = (net.vb - after.vb) / RATE, dH = net.wb.map((q, j) => (q - after.wb[j]) / RATE)
    return [
      { net, act: null, say: `Example (${x}), wants ${want}. ${epochs} passes of training so far.` },
      { net, act: { h: act.h, out: act.out }, hot: ['h0', 'h1'], say: `Forward, hidden: h0 = sigmoid(${r2(net.w[0][0])}×${x[0]} + ${r2(net.w[0][1])}×${x[1]} + ${r2(net.wb[0])}) = ${r2(act.h[0])}; h1 = ${r2(act.h[1])}.` },
      { net, act, hot: ['out'], say: `Forward, output: ${r4(act.out)}. Error (out − want)²/2 = ${r4(fns.lossAt(net, x, want))}.` },
      { net, act, hot: ['out'], say: `Backward: your backprop moved the output bias by ${r4(after.vb - net.vb)}, so dOut = ${r4(dOut)} = (${r4(act.out)} − ${want}) × ${r4(act.out)} × ${r4(1 - act.out)}.` },
      { net: { ...net, v: after.v, vb: after.vb }, act, hot: ['h0', 'h1', 'out'], say: `Output weights: each moved by −${RATE} × dOut × the hidden value it carried: v = [${after.v.map(r2)}].` },
      { net: after, act, hot: ['h0', 'h1'], say: `Hidden blame dH = [${dH.map(r4)}] (dOut × old v[j] × h[j](1 − h[j])); hidden weights moved by −${RATE} × dH[j] × x[i]. Error on this example now ${r4(fns.lossAt(after, x, want))}.` },
    ]
  }, [fns, net, x, want, epochs])
  const steps = useSteps(frames, `${seed}-${ex}-${epochs}`, 1100)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">seed <input type="number" min={1} value={seed} onChange={ev => { setSeed(Math.max(1, Number(ev.target.value) || 1)); setEpochs(0) }} style={{ width: 60 }} /></label>
      <span className="fcu-input-label">example</span>
      <Examples examples={XOR.map(([q, y]) => ({ label: `(${q}) → ${y}`, input: q }))} value={ex} onChange={setEx} label="Example" />
    </div>
    <div className="fcu-toggle-row">
      <button type="button" className="fcu-primary" onClick={() => setEpochs(e => e + 250)}>Train 250 passes</button>
      <button type="button" onClick={() => setEpochs(e => e + 1000)}>Train 1000</button>
      <button type="button" onClick={() => setEpochs(0)}>Reset weights</button>
      <span className="fcu-muted">passes: <b>{epochs}</b></span>
    </div>
    <div className="fcu-panel fcu-learn">
      <NetDrawing net={fr.net} x={x} act={fr.act} hot={fr.hot} />
      <table className="fcu-values"><caption>All four XOR inputs now</caption><thead><tr><th>input</th><th>wants</th><th>out</th></tr></thead>
        <tbody>{XOR.map(([q, y], k) => { const o = fns.forward(net, q).out; return <tr key={k} className={k === ex ? 'fcu-row-wrote' : ''}><td>({q.join(', ')})</td><td>{y}</td><td className={Math.round(o) !== y ? 'fcu-err-cell' : ''}>{r2(o)}</td></tr> })}</tbody></table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

/** Scatter of labelled points: training filled, test hollow. */
function Scatter({ p, train, test, id, children, hot }) {
  return <>
    <g clipPath={`url(#${id})`}>{children}</g>
    {train.map(([q, l], i) => <circle key={`a${i}`} cx={p.sx(q[0])} cy={p.sy(q[1])} r={3.6} className={l ? 'fcu-dot-1' : 'fcu-dot-0'} />)}
    {test.map(([q, l], i) => <circle key={`b${i}`} cx={p.sx(q[0])} cy={p.sy(q[1])} r={3.6} className={`fcu-dot-hollow ${l ? 'fcu-hollow-1' : 'fcu-hollow-0'} ${hot === i ? 'fcu-dot-now' : ''}`} />)}
  </>
}

const KS = [1, 3, 7, 15, 31]

/** 12.5: knn regions for a chosen k, the vote for one test point, and every k scored. */
export function OverfitWidget({ fns }) {
  const [train, test] = useMemo(() => { const d = fns.makeClusters(7, 200, 5); return [d.slice(0, 100), d.slice(100)] }, [fns])
  const [kI, setKI] = useState(0)
  const k = KS[kI]
  const model = useMemo(() => fns.knn(train, k), [fns, train, k])
  const p = plane([-10, 10, -9, 9], 340, 310, 14)
  const cells = useMemo(() => { const out = [], n = 34; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -10 + (i + 0.5) * (20 / n), y = -9 + (j + 0.5) * (18 / n); out.push([x, y, model([x, y]), 20 / n, 18 / n]) } return out }, [model])
  const scores = useMemo(() => KS.map(q => { const md = fns.knn(train, q); return [q, fns.scoreOf(md, train), fns.scoreOf(md, test)] }), [fns, train, test])
  const [pick, setPick] = useState(() => Math.max(0, test.findIndex(([q, l]) => fns.knn(train, 1)(q) !== l)))
  const [q, label] = test[pick]
  const near = train.map(([t, l]) => [Math.hypot(t[0] - q[0], t[1] - q[1]), l, t]).sort((a, b) => a[0] - b[0]).slice(0, k)
  const ones = near.filter(n => n[1] === 1).length, ans = model(q)
  const frames = [
    { show: 0, say: `Test point ${pick + 1} at (${q}), true label ${label}. The model never saw it.` },
    { show: 1, say: `Its ${k} nearest training point${k > 1 ? 's' : ''}: ${ones} labelled 1, ${k - ones} labelled 0.` },
    { show: 1, say: `Your knn answers ${ans}: ${ans === label ? 'right' : `wrong${k === 1 ? ': it copied one stray neighbour' : ''}`}. Train ${pct(scores[kI][1])}, test ${pct(scores[kI][2])} for k = ${k}.` },
  ]
  const steps = useSteps(frames, `${k}-${pick}`, 1000)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><span className="fcu-input-label">k</span><Examples examples={KS.map(v => ({ label: String(v), input: v }))} value={kI} onChange={setKI} label="k" />
      <button type="button" onClick={() => setPick(i => (i + 1) % test.length)}>next test point</button></div>
    <div className="fcu-panel fcu-learn">
      <svg viewBox="0 0 340 310" className="fcu-schematic fcu-learn-svg" role="img" aria-label={`knn regions for k = ${k}; train ${pct(scores[kI][1])}, test ${pct(scores[kI][2])}`}>
        <Axes p={p} id="fcu-knn-clip" />
        <Scatter p={p} train={train} test={test} id="fcu-knn-clip" hot={pick}>
          {cells.map(([x, y, c, w, h], i) => <rect key={i} x={p.sx(x - w / 2)} y={p.sy(y + h / 2)} width={p.sx(w) - p.sx(0) + 0.5} height={p.sy(0) - p.sy(h) + 0.5} className={c ? 'fcu-region-1' : 'fcu-region-0'} />)}
          {steps.frame.show ? near.map(([, , t], i) => <line key={i} x1={p.sx(q[0])} y1={p.sy(q[1])} x2={p.sx(t[0])} y2={p.sy(t[1])} className="fcu-near-line" />) : null}
        </Scatter>
      </svg>
      <div>
        <table className="fcu-values"><caption>From your knn and scoreOf</caption><thead><tr><th>k</th><th>train</th><th>test</th></tr></thead>
          <tbody>{scores.map(([kk, a, b2], i) => <tr key={kk} className={i === kI ? 'fcu-row-wrote' : ''}><td>{kk}</td><td>{pct(a)}</td><td>{pct(b2)}</td></tr>)}</tbody></table>
        <p className="fcu-muted">Filled: training points. Hollow: test points. Shading: what knn answers there (blue 1, orange 0).</p>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

/** 12.6: a sigmoid neuron trained pass by pass; boundary, chance shading and both scores. */
export function ClassifyWidget({ fns }) {
  const [spread, setSpread] = useState(2)
  const [train, test] = useMemo(() => { const d = fns.makeClusters(11, 200, spread); return [d.slice(0, 100), d.slice(100)] }, [fns, spread])
  const frames = useMemo(() => Array.from({ length: 21 }, (_, e) => {
    const model = fns.trainLogistic(train, 0.1, e)
    const tr = fns.scoreOf(fns.classifier(model), train), te = fns.scoreOf(fns.classifier(model), test)
    return { model, tr, te, say: e === 0 ? 'No training: w = [0, 0], b = 0, every chance 0.5, every answer 0. Half right by luck.' : `After ${e} pass${e > 1 ? 'es' : ''}: w = [${model.w.map(r2)}], b = ${r2(model.b)}. Train ${pct(tr)}, test ${pct(te)}${te > 0.95 ? ': above 95% on unseen points' : ''}.` }
  }), [fns, train, test])
  const steps = useSteps(frames, String(spread), 500)
  const fr = steps.frame
  const p = plane([-7, 7, -6, 6], 340, 300, 14)
  const shade = useMemo(() => { const out = [], n = 28; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -7 + (i + 0.5) * (14 / n), y = -6 + (j + 0.5) * (12 / n); out.push([x, y, fns.probability(fr.model, [x, y]), 14 / n, 12 / n]) } return out }, [fns, fr.model])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><label className="fcu-input-label">spread <input type="range" min={1} max={5} step={0.5} value={spread} onChange={ev => setSpread(Number(ev.target.value))} /> {spread}</label>
      <span className="fcu-muted">2 is the gate's data; bigger spreads overlap more</span></div>
    <div className="fcu-panel fcu-learn">
      <svg viewBox="0 0 340 300" className="fcu-schematic fcu-learn-svg" role="img" aria-label={`Classifier after training: train ${pct(fr.tr)}, test ${pct(fr.te)}`}>
        <Axes p={p} id="fcu-cls-clip" />
        <Scatter p={p} train={train} test={test} id="fcu-cls-clip">
          {shade.map(([x, y, pr, w, h], i) => <rect key={i} x={p.sx(x - w / 2)} y={p.sy(y + h / 2)} width={p.sx(w) - p.sx(0) + 0.5} height={p.sy(0) - p.sy(h) + 0.5} className={pr > 0.5 ? 'fcu-region-1' : 'fcu-region-0'} style={{ opacity: 0.25 + Math.abs(pr - 0.5) * 1.3 }} />)}
          <Boundary p={p} w={fr.model.w} b={fr.model.b} />
        </Scatter>
      </svg>
      <div>
        <table className="fcu-values"><caption>From your trainLogistic and scoreOf</caption><tbody>
          <tr><th className="fcu-left">train (seen)</th><td>{pct(fr.tr)}</td></tr>
          <tr><th className="fcu-left">test (unseen)</th><td className={fr.te > 0.95 ? '' : 'fcu-err-cell'}>{pct(fr.te)}</td></tr>
        </tbody></table>
        <p className="fcu-muted">Shading: the neuron's chance of 1 (deeper is surer). The line: chance exactly 0.5.</p>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next pass" /></div>
  </div>
}
