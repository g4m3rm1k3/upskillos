// Lesson 1.2: the same two switches wired in a row and side by side. Each case the learner tries is
// written into the table; once all four are in, the two rules are named, AND and OR, after the
// learner has seen them. Step mode goes through allCases(2) and explains the path in each wiring.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit } from './logic.jsx'
import { Cell, Lamp, Switch, Wire } from './schematic.jsx'

function SeriesDrawing({ a, b, lit }) {
  return <svg viewBox="0 0 270 170" className="fcu-schematic" role="img" aria-label={`In a row: A ${a ? 'closed' : 'open'}, B ${b ? 'closed' : 'open'}, lamp ${lit ? 'lit' : 'dark'}`}>
    <text x={8} y={16} className="fcu-sym-title">In a row (series)</text>
    <Cell x={30} y={100} label="" />
    <Wire points={[[30, 74], [30, 46], [56, 46]]} live={lit} />
    <Switch x1={56} x2={96} y={46} closed={a} label="A" />
    <Wire points={[[96, 46], [124, 46]]} live={lit} />
    <Switch x1={124} x2={164} y={46} closed={b} label="B" />
    <Wire points={[[164, 46], [196, 46]]} live={lit} />
    <Lamp x={210} y={46} on={lit} r={12} />
    <Wire points={[[222, 46], [250, 46], [250, 152], [30, 152], [30, 126]]} live={lit} />
  </svg>
}

function ParallelDrawing({ a, b, lit }) {
  return <svg viewBox="0 0 270 170" className="fcu-schematic" role="img" aria-label={`Side by side: A ${a ? 'closed' : 'open'}, B ${b ? 'closed' : 'open'}, lamp ${lit ? 'lit' : 'dark'}`}>
    <text x={8} y={16} className="fcu-sym-title">Side by side (parallel)</text>
    <Cell x={30} y={100} label="" />
    <Wire points={[[30, 74], [30, 46], [70, 46]]} live={lit} />
    <Wire points={[[70, 46], [84, 46]]} live={lit && a} />
    <Switch x1={84} x2={124} y={46} closed={a} label="A" />
    <Wire points={[[124, 46], [150, 46]]} live={lit && a} />
    <Wire points={[[70, 46], [70, 104], [84, 104]]} live={lit && b} />
    <Switch x1={84} x2={124} y={104} closed={b} label="B" />
    <Wire points={[[124, 104], [150, 104], [150, 46]]} live={lit && b} />
    <Wire points={[[150, 46], [196, 46]]} live={lit} />
    <Lamp x={210} y={46} on={lit} r={12} />
    <Wire points={[[222, 46], [250, 46], [250, 152], [30, 152], [30, 126]]} live={lit} />
  </svg>
}

export default function SwitchesWidget({ fns }) {
  const [a, setA] = useState(false)
  const [b, setB] = useState(false)
  const [tried, setTried] = useState(() => new Set(['00']))
  const [mode, setMode] = useState('free')
  const cases = fns.allCases(2)

  const frames = useMemo(() => {
    const out = [{ c: [false, false], say: 'allCases(2) lists every combination of the two switches, from the patterns "00" to "11". Step through them.' }]
    cases.forEach(([x, y]) => {
      const s = fns.series(x, y), p = fns.parallel(x, y)
      const st = v => (v ? 'closed' : 'open')
      out.push({ c: [x, y], say: `A ${st(x)}, B ${st(y)}. In a row there is one path, through both: ${s ? 'both closed, so it is whole and the lamp lights' : `${!x ? 'A' : 'B'} is open, so the only path has a gap`}. Side by side there are two paths: ${p ? `${x && y ? 'both are' : x ? 'the path through A is' : 'the path through B is'} closed, so the lamp lights` : 'both have gaps, so the lamp stays dark'}.` })
    })
    out.push({ c: [true, true], say: 'In a row lit the lamp in 1 case of 4: only when A and B were both closed. Side by side lit it in 3: whenever A or B was closed.' })
    return out
  }, [cases, fns])
  const steps = useSteps(frames, 'cases', 2200)

  const [sa, sb] = mode === 'step' ? steps.frame.c : [a, b]
  const set = (na, nb) => { setA(na); setB(nb); setTried(t => new Set(t).add(`${Number(na)}${Number(nb)}`)) }
  const all = tried.size === 4
  const rowShown = c => mode === 'step' ? frames.slice(1, steps.i + 1).some(f => f.c[0] === c[0] && f.c[1] === c[1]) : tried.has(`${Number(c[0])}${Number(c[1])}`)
  const named = mode === 'step' ? steps.i === steps.last : all

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Two switches widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Flip the switches</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step through every case</button>
    </div>
    <div className="fcu-panel">
      {mode === 'free' && <div className="fcu-toggle-row"><Bit label="A" value={a} onChange={v => set(v, b)} /><Bit label="B" value={b} onChange={v => set(a, v)} /><span className="fcu-muted">1 = switch closed, 0 = open. Both circuits share these two inputs.</span></div>}
      <div className="fcu-two-up">
        <SeriesDrawing a={sa} b={sb} lit={fns.series(sa, sb)} />
        <ParallelDrawing a={sa} b={sb} lit={fns.parallel(sa, sb)} />
      </div>
      <table className="fcu-values fcu-truth" aria-label="What the lamp does in each case">
        <caption>The table you are filling in{mode === 'free' && !all ? ` (${tried.size} of 4 cases tried)` : ''}</caption>
        <thead><tr><th>A</th><th>B</th><th>in a row</th><th>side by side</th></tr></thead>
        <tbody>{cases.map(c => {
          const shown = rowShown(c)
          const here = c[0] === sa && c[1] === sb
          return <tr key={String(c)} className={here ? 'fcu-row-now' : ''}>
            <td>{Number(c[0])}</td><td>{Number(c[1])}</td>
            <td className={shown && fns.series(...c) ? 'fcu-counted' : ''}>{shown ? Number(fns.series(...c)) : '?'}</td>
            <td className={shown && fns.parallel(...c) ? 'fcu-counted' : ''}>{shown ? Number(fns.parallel(...c)) : '?'}</td>
          </tr>
        })}</tbody>
        {named && <tfoot><tr><td colSpan={2}>its name</td><td><strong>AND</strong></td><td><strong>OR</strong></td></tr></tfoot>}
      </table>
      {named ? <p className="fcu-muted">In a row needs A <strong>and</strong> B: the rule is called <strong>AND</strong>. Side by side needs A <strong>or</strong> B: <strong>OR</strong>. The names came after the table, and the table came from the wiring.</p>
        : <p className="fcu-muted">Try every case. The rows fill in as you go{mode === 'free' ? '; the names appear when all four are in' : ''}.</p>}
    </div>
    {mode === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next case" /></div>}
  </div>
}
