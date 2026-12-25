// Lesson 1.5: any table becomes a circuit. The learner writes the output column; the circuit under it
// is drawn the way programmable logic chips are drawn: a pair of rails per input (plain and through
// NOT), one product line per row whose output is 1 with a dot where it takes each rail, an AND at the
// end of each line, and one OR collecting them. The output comes from the learner's fromTable; step
// mode asks each product in turn.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit, GateBox, OutLamp } from './logic.jsx'
import { Wire } from './schematic.jsx'

const NAMES = 'ABC'
const PRESETS = {
  2: [['AND', [0, 0, 0, 1]], ['OR', [0, 1, 1, 1]], ['XOR', [0, 1, 1, 0]], ['NAND', [1, 1, 1, 0]], ['all 0', [0, 0, 0, 0]]],
  3: [['majority', [0, 0, 0, 1, 0, 1, 1, 1]], ['exactly one', [0, 1, 1, 0, 1, 0, 0, 0]], ['A and (B or C)', [0, 0, 0, 0, 0, 1, 1, 1]]],
}

export default function TableWidget({ fns }) {
  const [n, setN] = useState(2)
  const [outputs, setOutputs] = useState([0, 1, 1, 0])
  const [inputs, setInputs] = useState([true, false, false])
  const [mode, setMode] = useState('free')
  const cases = fns.allCases(n)
  const ins = inputs.slice(0, n)
  const circuit = useMemo(() => fns.fromTable(outputs), [fns, outputs])
  const out = circuit(...ins)
  const products = cases.map((row, i) => ({ row, i })).filter(p => outputs[p.i] === 1)
  const live = products.map(p => fns.matchRow(p.row)(...ins))
  const rowIndex = cases.findIndex(c => c.every((v, k) => v === ins[k]))
  const same = n === 2 ? [['AND', (x, y) => fns.series(x, y)], ['OR', (x, y) => fns.parallel(x, y)], ['NAND', fns.NAND], ['XOR', fns.xorN]].filter(([, g]) => fns.sameRule(circuit, g, 2)).map(([name]) => name) : []

  const setSize = k => { setN(k); setOutputs(k === 2 ? [0, 1, 1, 0] : [0, 0, 0, 1, 0, 1, 1, 1]) }
  const flip = i => setOutputs(o => o.map((v, j) => (j === i ? 1 - v : v)))
  const term = row => row.map((v, k) => (v ? '' : 'NOT ') + NAMES[k]).join(' AND ')

  const frames = useMemo(() => {
    const f = [{ upto: 0, say: `${products.length} row${products.length === 1 ? '' : 's'} with output 1, so ${products.length} product${products.length === 1 ? '' : 's'}. Inputs now: ${ins.map((v, k) => `${NAMES[k]} = ${v ? 1 : 0}`).join(', ')}.` }]
    products.forEach((p, k) => {
      const miss = p.row.findIndex((v, j) => v !== ins[j])
      f.push({ upto: k + 1, now: k, say: `Product ${k + 1}, for row ${p.row.map(Number).join('')}: ${term(p.row)}. ${live[k] ? 'It takes every rail that is live right now, so every relay in its AND chain is pulled: live.' : `It takes the ${p.row[miss] ? '' : 'NOT '}${NAMES[miss]} rail, which is dead now (${NAMES[miss]} = ${ins[miss] ? 1 : 0}), so its AND chain is broken: dead.`}` })
    })
    f.push({ upto: products.length, now: -1, say: `The OR is live if any product is: output ${out ? 1 : 0}. The table's row ${cases[rowIndex].map(Number).join('')} says ${outputs[rowIndex]}.` })
    return f
  }, [products, live, ins, out, outputs, rowIndex, cases]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, `${outputs.join('')}${ins.join()}`, 1500)
  const upto = mode === 'step' ? steps.frame.upto : products.length
  const now = mode === 'step' ? steps.frame.now : -1

  // drawing
  const railX = j => 70 + j * 46
  const rails = Array.from({ length: 2 * n }, (_, j) => ({ k: j >> 1, inv: j % 2 === 1 }))
  const railLive = r => (r.inv ? !ins[r.k] : ins[r.k])
  const top = 104, gap = 40
  const andX = railX(2 * n - 1) + 40
  const orX = andX + 140
  const H = Math.max(top + products.length * gap + 30, 200)
  const orY = top + Math.max(0, (products.length - 1) * gap) / 2 - 2
  const shownOut = upto === products.length && (mode === 'free' || steps.i === steps.last) ? out : false

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Table to circuit widget">
      <button type="button" role="tab" aria-selected={mode === 'free'} onClick={() => setMode('free')}>Write a table</button>
      <button type="button" role="tab" aria-selected={mode === 'step'} onClick={() => setMode('step')}>Step through the products</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <div className="fcu-examples" role="radiogroup" aria-label="Number of inputs">
          {[2, 3].map(k => <button key={k} type="button" role="radio" aria-checked={n === k} className={n === k ? 'fcu-on' : ''} onClick={() => setSize(k)}>{k} inputs</button>)}
        </div>
        <div className="fcu-examples" aria-label="Load a table">
          {PRESETS[n].map(([name, col]) => <button key={name} type="button" onClick={() => setOutputs(col)}>{name}</button>)}
        </div>
      </div>
      <div className="fcu-table-circuit">
        <table className="fcu-values fcu-truth" aria-label="Truth table: click an output to change it">
          <caption>Click the outputs</caption>
          <thead><tr>{NAMES.slice(0, n).split('').map(c => <th key={c}>{c}</th>)}<th>out</th></tr></thead>
          <tbody>{cases.map((row, i) => <tr key={i} className={i === rowIndex ? 'fcu-row-now' : ''}>
            {row.map((v, k) => <td key={k}>{Number(v)}</td>)}
            <td className="fcu-out-cell"><button type="button" className={outputs[i] ? 'fcu-out-btn fcu-on' : 'fcu-out-btn'} onClick={() => flip(i)} aria-label={`Row ${row.map(Number).join('')}: output ${outputs[i]}. Click to change.`}>{outputs[i]}</button></td>
          </tr>)}</tbody>
        </table>
        <div className="fcu-hscroll fcu-chain fcu-grow" tabIndex={0} aria-label="Sum of products circuit">
          <svg viewBox={`0 0 ${orX + 130} ${H}`} width={orX + 130} height={H} style={{ width: orX + 130, height: H, maxWidth: 'none' }} className="fcu-schematic" role="img" aria-label={`Sum of products: ${products.map(p => term(p.row)).join(', or ') || 'no products'}. Output ${out ? 1 : 0}.`}>
            {rails.map((r, j) => <g key={j}>
              <text x={railX(j)} y={18} textAnchor="middle" className="fcu-input-label">{r.inv ? '' : `${NAMES[r.k]} = ${ins[r.k] ? 1 : 0}`}</text>
              {r.inv && <g><Wire points={[[railX(j - 1), 30], [railX(j - 1), 40], [railX(j), 40], [railX(j), 48]]} live={ins[r.k]} /><rect x={railX(j) - 15} y={48} width={30} height={18} rx={4} className="fcu-not-box" /><text x={railX(j)} y={61} textAnchor="middle" className="fcu-sym-small">NOT</text><text x={railX(j) + 4} y={80} className="fcu-tiny">NOT {NAMES[r.k]}</text></g>}
              <Wire points={[[railX(j), r.inv ? 66 : 30], [railX(j), H - 14]]} live={railLive(r)} />
            </g>)}
            {products.map((p, k) => {
              const y = top + k * gap
              const shown = k < upto
              return <g key={p.i} className={k === now ? 'fcu-prod-now' : ''}>
                <Wire points={[[railX(0) - 14, y], [andX, y]]} live={shown && live[k]} />
                {p.row.map((v, kk) => { const j = 2 * kk + (v ? 0 : 1); return <circle key={kk} cx={railX(j)} cy={y} r={5} className={railLive(rails[j]) ? 'fcu-dot-on' : 'fcu-dot-off'} /> })}
                <GateBox x={andX} y={y - 15} w={56} h={30} name="AND" value={live[k]} seen={shown} now={k === now} />
                <text x={railX(0) - 18} y={y + 4} textAnchor="end" className="fcu-sym-small">{p.row.map(Number).join('')}</text>
                <Wire points={[[andX + 76, y], [orX - 30, y], [orX - 30, orY + 17], [orX, orY + 17]]} live={shown && live[k]} />
              </g>
            })}
            {products.length > 0 ? <GateBox x={orX} y={orY} w={56} h={34} name="OR" value={out} seen={upto === products.length} /> : <text x={orX} y={orY + 20} className="fcu-sym-small">no products: always 0</text>}
            <Wire points={[[orX + 76, orY + 17], [orX + 96, orY + 17]]} live={shownOut} />
            <OutLamp x={orX + 110} y={orY + 17} on={shownOut} label="out" />
          </svg>
        </div>
      </div>
      <div className="fcu-toggle-row">
        {NAMES.slice(0, n).split('').map((c, k) => <Bit key={c} label={c} value={inputs[k]} onChange={v => setInputs(x => x.map((w, j) => (j === k ? v : w)))} />)}
        <span className="fcu-muted">fromTable([{outputs.join(', ')}])({ins.map(Number).join(', ')}) → <strong className={out ? 'fcu-ok-text' : ''}>{String(out)}</strong>{same.length > 0 && <> · sameRule says this is <strong>{same.join(' and ')}</strong></>}</span>
      </div>
    </div>
    {mode === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next product" /></div>}
  </div>
}
