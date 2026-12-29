// The figures of the part inside the machine: a NAND to switch, circuits drawn with live wires, a column
// of an adder, a byte adder, two gates that remember, numbered cells, and a processor to step through.
import { useState } from 'react'
import { addWithGates, assemble, boot, CIRCUITS, explain, fullAdder, gate, latch, nand, needsNumber, OPS, PROGRAMS, step, wires } from '../machine.js'
import Bits from './Bits.jsx'
import { Chips, NumberBox } from './bitFigures.jsx'

const eight = n => n.toString(2).padStart(8, '0')
const Switch = ({ name, on, onFlip }) => <button type="button" className={`bb-switch ${on ? 'on' : ''}`} aria-pressed={Boolean(on)} onClick={onFlip}>{name} <b>{on ? 1 : 0}</b></button>
const Table = ({ rule, a, b, out }) => <table className="bb-readings bb-truth"><thead><tr><th>a</th><th>b</th><th>{out}</th></tr></thead><tbody>{[[0, 0], [0, 1], [1, 0], [1, 1]].map(([x, y]) => <tr key={`${x}${y}`} className={x === a && y === b ? 'at' : ''}><td>{x}</td><td>{y}</td><td><strong>{rule(x, y)}</strong></td></tr>)}</tbody></table>

export function NandGate() {
  const [a, setA] = useState(1)
  const [b, setB] = useState(1)
  const on = nand(a, b), flows = a && b
  return <div className="bb-circuit">
    <div><div className="bb-row"><Switch name="a" on={a} onFlip={() => setA(1 - a)} /><Switch name="b" on={b} onFlip={() => setB(1 - b)} /></div>
      <svg viewBox="0 0 300 235" role="img" aria-label={`Two switches in a row, ${flows ? 'both closed, so the current flows to the ground and the output is 0' : 'at least one open, so the output stays 1'}`}>
        <text x="20" y="26">power</text><path className="live" d="M80 22H150V52" /><path className="resistor" d="M150 52l-8 4 16 7-16 7 16 7-8 4" />
        <path className="live" d="M150 81V112" /><path className={on ? 'live' : ''} d="M150 97H232" /><circle className={`lamp ${on ? 'on' : ''}`} cx="248" cy="97" r="15" /><text x="236" y="136">out {on}</text>
        {[[a, 'a', 112], [b, 'b', 160]].map(([closed, name, y]) => <g key={name}><circle cx="150" cy={y} r="4" className="joint" /><path className={closed ? 'closed' : 'open'} d={closed ? `M150 ${y}V${y + 30}` : `M150 ${y}L176 ${y + 25}`} /><circle cx="150" cy={y + 30} r="4" className="joint" /><text x="112" y={y + 20}>{name}</text></g>)}
        <path className={flows ? 'flow' : ''} d="M150 142V160M150 190V212M132 212H168M139 218H161M146 224H154" /><text x="178" y="222">ground</text>
      </svg></div>
    <div><Table rule={nand} a={a} b={b} out="out" /><p className="bb-say" role="status">{flows ? 'Both are closed. The current runs down to the ground, and nothing is left for the output: 0.' : 'The way down is open somewhere. The output keeps the power: 1.'}</p></div>
  </div>
}

export function Circuit({ kind: first = 'NOT' }) {
  const [kind, setKind] = useState(first)
  const [a, setA] = useState(1)
  const [b, setB] = useState(0)
  const { gates, out, says } = CIRCUITS[kind], value = wires(kind, a, b), one = kind === 'NOT'
  const spot = { a: [30, 50], b: [30, 150] }
  for (const [id, , , x, y] of gates) spot[id] = [x + 54, y]
  const wire = (from, x, y, turn, key) => { const [sx, sy] = spot[from]; return <path key={key} className={value[from] ? 'live' : ''} d={`M${sx} ${sy}H${turn}V${y}H${x}`} /> }
  const [ox, oy] = spot[out]
  return <>
    <Chips label="Build" options={Object.keys(CIRCUITS)} value={kind} onChange={setKind} />
    <div className="bb-circuit"><div><div className="bb-row"><Switch name="a" on={a} onFlip={() => setA(1 - a)} />{!one && <Switch name="b" on={b} onFlip={() => setB(1 - b)} />}</div>
      <svg viewBox="0 0 480 190" role="img" aria-label={`${kind} made of ${gates.length} NAND ${gates.length > 1 ? 'gates' : 'gate'}. The output is ${value[out]}`}>
        <text x="8" y="54">a</text>{!one && <text x="8" y="154">b</text>}
        {gates.flatMap(([id, up, low, x, y, turn]) => [wire(up, x, y - 10, turn, `${id}u`), wire(low, x, y + 10, turn, `${id}l`)])}
        <path className={value[out] ? 'live' : ''} d={`M${ox} ${oy}H440`} />
        {gates.map(([id, , , x, y]) => <g key={id}><path className="gate" d={`M${x} ${y - 22}h22a22 22 0 0 1 0 44h-22z`} /><circle className="gate" cx={x + 49} cy={y} r="5" /><text x={x + 15} y={y + 4} className="value">{value[id]}</text></g>)}
        <circle className={`lamp ${value[out] ? 'on' : ''}`} cx="452" cy={oy} r="13" />
      </svg></div>
    {one ? <table className="bb-readings bb-truth"><thead><tr><th>a</th><th>NOT a</th></tr></thead><tbody>{[0, 1].map(x => <tr key={x} className={x === a ? 'at' : ''}><td>{x}</td><td><strong>{gate('NOT', x, x)}</strong></td></tr>)}</tbody></table> : <Table rule={(x, y) => gate(kind, x, y)} a={a} b={b} out={`a ${kind} b`} />}</div>
    <p className="bb-say">{says}</p>
    <p className="bb-quiet">Coloured wires carry a 1. Each D with a dot is one NAND, and the number in it is what it gives.</p>
  </>
}

export function OneColumn() {
  const [bits, setBits] = useState([1, 1, 0])
  const c = fullAdder(...bits), flip = i => () => setBits(bits.map((b, k) => k === i ? 1 - b : b))
  const box = (name, ins, value, say) => <div className={value ? 'on' : ''}><strong>{name}</strong><code>{ins}</code><b>{value}</b><small>{say}</small></div>
  return <>
    <div className="bb-row"><Switch name="a" on={bits[0]} onFlip={flip(0)} /><Switch name="b" on={bits[1]} onFlip={flip(1)} /><Switch name="carry in" on={bits[2]} onFlip={flip(2)} /></div>
    <div className="bb-gates">
      <div className="bb-stage"><p>First, a and b</p>{box('XOR', `${c.a}, ${c.b}`, c.half, 'exactly one of them?')}{box('AND', `${c.a}, ${c.b}`, c.both, 'both: carry')}</div>
      <div className="bb-stage"><p>Then the carry from the right</p>{box('XOR', `${c.half}, ${c.carryIn}`, c.sum, 'the sum bit')}{box('AND', `${c.half}, ${c.carryIn}`, c.late, 'both: carry')}</div>
      <div className="bb-stage"><p>A carry from either?</p>{box('OR', `${c.both}, ${c.late}`, c.carry, 'the carry out')}</div>
    </div>
    <p className="bb-say" role="status">{bits.join(' + ')} = {bits[0] + bits[1] + bits[2]}, in two bits: carry <strong>{c.carry}</strong>, sum <strong>{c.sum}</strong>.</p>
  </>
}

export function ByteAdder() {
  const [a, setA] = useState(200)
  const [b, setB] = useState(100)
  const [minus, setMinus] = useState(false)
  const { columns, value, carry } = addWithGates(a, minus ? 255 - b : b, minus ? 1 : 0), left = [...columns].reverse()
  const row = (name, key) => <tr key={name}><th scope="row">{name}</th>{left.map((c, i) => <td key={i} className={c[key] ? 'on' : ''}>{c[key]}</td>)}</tr>
  return <>
    <div className="bb-row"><NumberBox label="a" value={a} high={255} onChange={setA} /><NumberBox label="b" value={b} high={255} onChange={setB} /><Chips label="Do" options={[{ text: 'a + b', value: false }, { text: 'a − b', value: true }]} value={minus} onChange={setMinus} /></div>
    <div className="bb-scroll"><table className="bb-adder"><thead><tr><th />{left.map((_, i) => <th key={i}>{128 >> i}</th>)}</tr></thead><tbody>{row('carry in', 'carryIn')}{row('a', 'a')}{row(minus ? 'b, flipped' : 'b', 'b')}{row('sum', 'sum')}{row('carry out', 'carry')}</tbody></table></div>
    <p className="bb-say" role="status">{minus ? <>Every bit of b is flipped, and the first carry in is 1. The result is <strong>{value}</strong>{a >= b ? `, and ${a} − ${b} = ${a - b}.` : `. ${a} − ${b} is ${a - b}, below zero, and as a byte that is ${value}.`}</> : <>The byte is <strong>{value}</strong>{carry ? <>, and a carry of 1 falls out on the left. {a} + {b} = {a + b} = 256 + {value}.</> : <>. {a} + {b} = {a + b}, it fits.</>}</>}</p>
  </>
}

export function Remember() {
  const [q, setQ] = useState(0)
  const [did, setDid] = useState('')
  const { other } = latch(0, 0, q), press = (set, reset, name) => { setQ(latch(set, reset, q).q); setDid(name) }
  return <>
    <div className="bb-row"><button type="button" onClick={() => press(1, 0, 'Set')}>Press Set</button><button type="button" onClick={() => press(0, 1, 'Reset')}>Press Reset</button></div>
    <svg className="bb-loop" viewBox="0 0 440 210" role="img" aria-label={`Two NAND gates in a loop. The upper one gives ${q}, the lower one ${other}`}>
      <text x="10" y="54">not set</text><text x="10" y="164">not reset</text>
      <path className="live" d="M92 50H170M92 160H170" />
      <path className={q ? 'live' : ''} d="M224 60H400M260 60V84L140 126V140H170" /><path className={other ? 'live' : ''} d="M224 150H290M260 150V126L140 84V70H170" />
      {[[60, q], [150, other]].map(([y, v]) => <g key={y}><path className="gate" d={`M170 ${y - 22}h22a22 22 0 0 1 0 44h-22z`} /><circle className="gate" cx="219" cy={y} r="5" /><text className="value" x="185" y={y + 4}>{v}</text></g>)}
      <circle className={`lamp ${q ? 'on' : ''}`} cx="413" cy="60" r="13" /><text x="372" y="92">keeps {q}</text>
    </svg>
    <p className="bb-say" role="status">{did ? <>You pressed {did} and let go. Both inputs are 1 again, as before, and the loop still holds <strong>{q}</strong>.</> : <>Nobody is pressing anything. The loop holds <strong>{q}</strong>.</>} The output of each gate keeps the other one as it is.</p>
  </>
}

const START = [...'BYTES'].map(ch => ch.charCodeAt(0)).concat(0, 0, 0, 44, 1, 0, 0, 7, 9, 0, 0)
export function Cells() {
  const [cells, setCells] = useState(START)
  const [at, setAt] = useState(5)
  const [value, setValue] = useState(33)
  return <>
    <div className="bb-row"><span className="bb-quiet">Address wires. Click them:</span><Bits bits={at.toString(2).padStart(4, '0')} under={[8, 4, 2, 1]} onPick={i => setAt(at ^ 8 >> i)} label="The address" /><strong>address {at}</strong></div>
    <div className="bb-cells" role="group" aria-label="Sixteen cells">{cells.map((v, i) => <button key={i} type="button" aria-pressed={i === at} aria-label={`Address ${i}, holds ${v}`} onClick={() => setAt(i)}><small>{i}</small><b>{v}</b></button>)}</div>
    <div className="bb-row"><NumberBox label="Write the byte" value={value} high={255} onChange={setValue} /><button type="button" className="bb-add" onClick={() => setCells(cells.map((v, i) => i === at ? value : v))}>Write it to address {at}</button><button type="button" onClick={() => setCells(START)}>As at first</button></div>
    <p className="bb-say" role="status">Reading address {at} gives <strong>{cells[at]}</strong>{cells[at] > 32 && cells[at] < 127 ? <>. If a rule says "text", that is <strong>{String.fromCharCode(cells[at])}</strong></> : ''}. The cell itself knows nothing about rules.</p>
  </>
}

export function Processor({ program: first = 'count down' }) {
  const [name, setName] = useState(first)
  const [past, setPast] = useState(() => [boot(assemble(PROGRAMS[first]).memory)])
  const s = past.at(-1), { names, used } = assemble(PROGRAMS[name]), code = PROGRAMS[name].split('\n').filter(l => OPS.includes(l.replace(/^\w+:\s*/, '').split(' ')[0])).length * 2
  const load = n => { setName(n); setPast([boot(assemble(PROGRAMS[n]).memory)]) }
  const labels = Object.fromEntries(Object.entries(names).map(([k, v]) => [v, k]))
  const last = past.length > 1 ? past.at(-2) : null
  return <>
    <Chips label="Program" options={Object.keys(PROGRAMS)} value={name} onChange={load} />
    <div className="bb-cpu"><ol aria-label="The program, as bytes and as words">{Array.from({ length: code / 2 }, (_, i) => i * 2).map(i => <li key={i} className={!s.halted && s.at === i ? 'at' : ''}><small>{i}</small><code>{s.memory[i]} {s.memory[i + 1]}</code><span>{OPS[s.memory[i]]} {needsNumber(OPS[s.memory[i]]) ? s.memory[i + 1] : ''}</span>{labels[i] && <em>{labels[i]}</em>}</li>)}</ol>
      <div><div className="bb-vars"><span><small>next address</small>{s.at}</span><span><small>in the hand</small>{s.held}</span><span><small>printed</small>{s.printed.join(' ') || '–'}</span></div>
        <p className="bb-quiet">The rest of the memory is data:</p><div className="bb-vars">{Array.from({ length: used - code }, (_, k) => code + k).map(i => <span key={i} className={s.wrote === i ? 'wrote' : s.read === i ? 'read' : ''}><small>{i}: {labels[i]}</small>{s.memory[i]}</span>)}</div>
        <p className="bb-say" role="status">{last && <span className="bb-quiet">Done: {explain(last)}<br /></span>}{s.halted ? <strong>The program has stopped after {past.length - 1} steps.</strong> : <>Next: <strong>{explain(s)}</strong></>}</p></div></div>
    <div className="bb-row"><button type="button" disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>◀ Back</button><button type="button" className="bb-add" disabled={s.halted} onClick={() => setPast([...past, step(s)])}>One step ▶</button><button type="button" disabled={s.halted} onClick={() => { const all = [...past]; while (!all.at(-1).halted && all.length < 500) all.push(step(all.at(-1))); setPast(all) }}>Run to the end</button><button type="button" disabled={past.length < 2} onClick={() => load(name)}>From the start</button></div>
  </>
}
