// Lesson 1.4: the break-contact relay. First as devices: one break relay (NOT) and two side by side
// (NAND), worked by the learner's inputs. Then the gates built from NAND alone, drawn as networks of
// NAND boxes (each one a pair of break relays the learner has just seen), stepped one NAND at a time.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit, GateBox, OutLamp, RelayUnit, relayCoilIn, relayFeed, relayOut } from './logic.jsx'
import { Wire } from './schematic.jsx'

const NETS = {
  notN: { title: 'notN(a) = NAND(a, a)', inputs: ['a'], nodes: [{ id: 'n1', ins: ['a', 'a'], col: 0, y: 60 }] },
  andN: { title: 'andN(a, b) = notN(NAND(a, b))', inputs: ['a', 'b'], nodes: [{ id: 'n1', ins: ['a', 'b'], col: 0, y: 70 }, { id: 'n2', ins: ['n1', 'n1'], col: 1, y: 70 }] },
  orN: { title: 'orN(a, b) = NAND(notN(a), notN(b))', inputs: ['a', 'b'], nodes: [{ id: 'na', ins: ['a', 'a'], col: 0, y: 20 }, { id: 'nb', ins: ['b', 'b'], col: 0, y: 130 }, { id: 'n3', ins: ['na', 'nb'], col: 1, y: 75 }] },
  xorN: { title: 'xorN(a, b): four NANDs', inputs: ['a', 'b'], nodes: [{ id: 'n', ins: ['a', 'b'], col: 0, y: 75 }, { id: 'p', ins: ['a', 'n'], col: 1, y: 20 }, { id: 'q', ins: ['b', 'n'], col: 1, y: 130 }, { id: 'out', ins: ['p', 'q'], col: 2, y: 75 }] },
}
const IN_Y = { a: 37, b: 147 }
const colX = c => 110 + c * 150

function Relays({ a, b, fns }) {
  const notOut = fns.NOT(a), nandOut = fns.NAND(a, b)
  const ax = 330, ay = 70, by = 210
  return <svg viewBox="0 0 640 320" className="fcu-schematic" role="img" aria-label={`NOT relay: input ${a ? 1 : 0}, output ${notOut ? 1 : 0}. NAND relays: inputs ${a ? 1 : 0}, ${b ? 1 : 0}, output ${nandOut ? 1 : 0}.`}>
    <text x={10} y={18} className="fcu-sym-title">NOT: one break relay</text>
    <circle cx={30} cy={110} r={9} className="fcu-source-dot" /><text x={30} y={114} textAnchor="middle" className="fcu-sym-letter">+</text>
    <Wire points={[[39, 110], relayFeed(80, 110)]} live />
    <RelayUnit x={80} y={110} pulled={a} kind="break" feed />
    <Wire points={[relayCoilIn(80, 110), [88, 200]]} live={a} />
    <text x={88} y={216} textAnchor="middle" className="fcu-input-label">input a = {a ? 1 : 0}</text>
    <Wire points={[relayOut(80, 110, 'break'), [205, 99]]} live={notOut} />
    <OutLamp x={218} y={99} on={notOut} label={`NOT a = ${notOut ? 1 : 0}`} />

    <text x={290} y={18} className="fcu-sym-title">NAND: two break relays side by side</text>
    <circle cx={272} cy={140} r={9} className="fcu-source-dot" /><text x={272} y={144} textAnchor="middle" className="fcu-sym-letter">+</text>
    <Wire points={[[281, 140], [294, 140], [294, ay], relayFeed(ax, ay)]} live />
    <Wire points={[[294, 140], [294, by], relayFeed(ax, by)]} live />
    <RelayUnit x={ax} y={ay} pulled={a} kind="break" feed />
    <RelayUnit x={ax} y={by} pulled={b} kind="break" feed />
    <Wire points={[relayCoilIn(ax, ay), [ax + 8, ay + 84]]} live={a} />
    <text x={ax + 16} y={ay + 90} className="fcu-input-label">a = {a ? 1 : 0}</text>
    <Wire points={[relayCoilIn(ax, by), [ax + 8, by + 84]]} live={b} />
    <text x={ax + 16} y={by + 90} className="fcu-input-label">b = {b ? 1 : 0}</text>
    <Wire points={[relayOut(ax, ay, 'break'), [460, ay - 11], [460, 140]]} live={!a} />
    <Wire points={[relayOut(ax, by, 'break'), [460, by - 11], [460, 140]]} live={!b} />
    <Wire points={[[460, 140], [540, 140]]} live={nandOut} />
    <OutLamp x={554} y={140} on={nandOut} label={`NAND = ${nandOut ? 1 : 0}`} />
  </svg>
}

function Network({ net, vals, upto, now }) {
  const width = colX(Math.max(...net.nodes.map(n => n.col))) + 150
  const outPt = id => (id in IN_Y ? [56, IN_Y[id]] : (() => { const n = net.nodes.find(m => m.id === id); return [colX(n.col) + 70, n.y + 17] })())
  const known = id => id in IN_Y || net.nodes.findIndex(n => n.id === id) < upto
  return <svg viewBox={`0 0 ${width} 190`} className="fcu-schematic" role="img" aria-label={`${net.title}, NAND outputs: ${net.nodes.slice(0, upto).map(n => `${n.id} ${vals[n.id] ? 1 : 0}`).join(', ')}`}>
    {net.inputs.map(id => <g key={id}><text x={14} y={IN_Y[id] + 5} className="fcu-input-label">{id} = {vals[id] ? 1 : 0}</text><circle cx={56} cy={IN_Y[id]} r={4} className={vals[id] ? 'fcu-dot-on' : 'fcu-terminal'} /></g>)}
    {net.nodes.map(n => n.ins.map((src, k) => {
      const [sx, sy] = outPt(src), tx = colX(n.col), ty = n.y + (k ? 25 : 9), mx = tx - 22 - k * 6
      return <Wire key={n.id + k} points={[[sx, sy], [mx, sy], [mx, ty], [tx, ty]]} live={known(src) && vals[src]} />
    }))}
    {net.nodes.map((n, i) => <GateBox key={n.id} x={colX(n.col)} y={n.y} name={`NAND ${n.id}`} value={vals[n.id]} seen={i < upto} now={i === now} w={70} />)}
  </svg>
}

export default function NandWidget({ fns }) {
  const [a, setA] = useState(true)
  const [b, setB] = useState(true)
  const [tab, setTab] = useState('relays')
  const [gate, setGate] = useState('xorN')
  const net = NETS[gate]
  const vals = useMemo(() => {
    const v = { a, b }
    for (const n of net.nodes) v[n.id] = fns.NAND(v[n.ins[0]], v[n.ins[1]])
    return v
  }, [a, b, net, fns])
  const last = net.nodes[net.nodes.length - 1].id
  const learner = net.inputs.length === 1 ? fns[gate](a) : fns[gate](a, b)

  const frames = useMemo(() => {
    const f = [{ upto: 0, now: -1, say: `${net.title}. Inputs: ${net.inputs.map(id => `${id} = ${vals[id] ? 1 : 0}`).join(', ')}. Each NAND box is two break relays side by side; each settles once its inputs have.` }]
    net.nodes.forEach((n, i) => {
      const [x, y] = n.ins.map(s => vals[s])
      const arms = `its arms: ${x ? 'pulled' : 'up'} and ${y ? 'pulled' : 'up'}`
      f.push({ upto: i + 1, now: i, say: `NAND ${n.id} gets ${n.ins[0]} = ${x ? 1 : 0} and ${n.ins[1]} = ${y ? 1 : 0}${n.ins[0] === n.ins[1] ? ' (one wire to both inputs)' : ''}, ${arms}. ${vals[n.id] ? 'At least one arm is up and touches its top contact, so the output is live: 1.' : 'Both arms are pulled away from their top contacts, so the output is dead: 0.'}` })
    })
    f.push({ upto: net.nodes.length, now: -1, say: `The output is ${vals[last] ? 1 : 0}, made from NAND alone. Your ${gate} gives ${learner ? 1 : 0}.` })
    return f
  }, [net, vals, last, gate, learner])
  const steps = useSteps(frames, `${gate}${a}${b}`, 1500)
  const upto = tab === 'step' ? steps.frame.upto : net.nodes.length
  const now = tab === 'step' ? steps.frame.now : -1

  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="NAND widget">
      <button type="button" role="tab" aria-selected={tab === 'relays'} onClick={() => setTab('relays')}>NOT and NAND as relays</button>
      <button type="button" role="tab" aria-selected={tab === 'nand'} onClick={() => setTab('nand')}>Gates from NAND alone</button>
      <button type="button" role="tab" aria-selected={tab === 'step'} onClick={() => setTab('step')}>Step one NAND at a time</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <Bit label="a" value={a} onChange={setA} /><Bit label="b" value={b} onChange={setB} />
        {tab !== 'relays' && <div className="fcu-examples" role="radiogroup" aria-label="Gate built from NAND">
          {Object.keys(NETS).map(g => <button key={g} type="button" role="radio" aria-checked={gate === g} className={gate === g ? 'fcu-on' : ''} onClick={() => setGate(g)}>{g}</button>)}
        </div>}
      </div>
      {tab === 'relays' ? <>
        <Relays a={a} b={b} fns={fns} />
        <p className="fcu-muted">Break contacts sit above the arm: the spring holds the arm against them, and the coil pulls it away. NAND's output goes dead only when both arms are pulled.</p>
      </> : <>
        <h4 className="fcu-net-title"><code>{net.title}</code></h4>
        <Network net={net} vals={vals} upto={upto} now={now} />
        <div className="fcu-readouts">
          <div><span>NAND network gives</span><strong>{upto === net.nodes.length ? (vals[last] ? 1 : 0) : '…'}</strong></div>
          <div><span>your {gate}(…)</span><strong className={learner === vals[last] ? 'fcu-ok-text' : 'fcu-no-text'}>{learner ? 1 : 0}</strong></div>
          <div><span>NANDs used</span><strong>{net.nodes.length}</strong></div>
        </div>
      </>}
    </div>
    {tab === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next NAND" /></div>}
  </div>
}
