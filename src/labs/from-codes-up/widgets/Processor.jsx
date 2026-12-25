// The processor half of stage 2: the counter, the memory, the arithmetic unit and the processor itself.
// Every value shown comes from the learner's functions (nextCount, muxBits, ramWrite, select, alu,
// decodeWord, cpuStep ...), or the lab's until the lesson passes. Each widget's step mode walks one
// clock edge, one read, one operation or one instruction in the order the hardware does it.
import { useEffect, useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Bit } from './logic.jsx'
import { Wire } from './schematic.jsx'

const Bits = ({ value, width, fns, cls = '' }) => <span className={`fcu-bitstr ${cls}`}>{fns.toBits(value, width).join('')}</span>

export function Tabs({ tabs, value, onChange, label }) {
  return <div className="fcu-tabs" role="tablist" aria-label={label}>
    {tabs.map(([id, text]) => <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)}>{text}</button>)}
  </div>
}

function Mux({ x, y, label, sel, selName }) {
  return <g className={`fcu-mux ${sel ? 'fcu-on' : ''}`}>
    <polygon points={`${x},${y} ${x + 46},${y + 14} ${x + 46},${y + 66} ${x},${y + 80}`} />
    <text x={x + 23} y={y + 44} textAnchor="middle" className="fcu-sym-small">{label}</text>
    <text x={x + 23} y={y + 98} textAnchor="middle" className="fcu-input-label">{selName}={sel ? 1 : 0}</text>
    <line x1={x + 23} y1={y + 76} x2={x + 23} y2={y + 86} className="fcu-wire" />
  </g>
}

export function CounterWidget({ fns }) {
  const W = 4
  const [value, setValue] = useState(0)
  const [load, setLoad] = useState(false)
  const [reset, setReset] = useState(false)
  const [data, setData] = useState(9)
  const [running, setRunning] = useState(false)
  const [tab, setTab] = useState('run')
  const [seen, setSeen] = useState([0])
  const ctl = { load, reset, data }
  const plus = fns.add(value, 1, W)
  const loaded = fns.fromBits(fns.muxBits(load, fns.toBits(data, W), fns.toBits(plus, W)))
  const next = fns.nextCount(value, W, ctl)
  const edge = () => { setValue(next); setSeen(s => [...s.slice(-15), next]) }
  useEffect(() => {
    if (!running || tab !== 'run') return
    const t = setTimeout(edge, 900)
    return () => clearTimeout(t)
  })

  const frames = useMemo(() => [
    { k: 0, say: `The register holds ${value} (${fns.toBits(value, W).join('')}). Its output wires feed the adder all the time.` },
    { k: 1, say: `The adder works out ${value} + 1 = ${plus}${plus === 0 ? ' (the carry falls off: it wraps)' : ''}. It offers this to the load multiplexer.` },
    { k: 2, say: `The load multiplexer: load is ${load ? 'live, so the data, ' + data + ',' : 'dead, so the adder\'s ' + plus} gets through.` },
    { k: 3, say: `The reset multiplexer: reset is ${reset ? 'live, so 0' : 'dead, so ' + loaded} gets through, and waits at the register's input.` },
    { k: 4, say: `Rising clock edge: the register takes ${next}. Until the next edge, the loop works out the value after that.` },
  ], [value, plus, load, data, reset, loaded, next, fns])
  const steps = useSteps(frames, `${value}${load}${reset}${data}`, 1200)
  const k = tab === 'step' ? steps.frame.k : 9
  const shownValue = tab === 'step' && k >= 4 ? next : value

  return <div className="fcu-widget">
    <Tabs label="Counter" value={tab} onChange={setTab} tabs={[['run', 'Run the clock'], ['step', 'Step through one edge']]} />
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        {tab === 'run' && <><button type="button" className="fcu-primary" onClick={edge}>Clock edge ▲</button>
          <button type="button" aria-pressed={running} onClick={() => setRunning(r => !r)}>{running ? '❚❚ Stop the clock' : '▶ Run the clock'}</button></>}
        <Bit label="load" value={load} onChange={setLoad} />
        <label className="fcu-check">data <input type="number" min={0} max={15} value={data} onChange={e => setData(Math.max(0, Math.min(15, Number(e.target.value) || 0)))} style={{ width: 60 }} /></label>
        <Bit label="reset" value={reset} onChange={setReset} />
      </div>
      <svg viewBox="0 0 600 240" className="fcu-schematic" role="img" aria-label={`Counter: register ${value}, adder offers ${plus}, next value ${next}`}>
        <rect x={30} y={80} width={130} height={64} rx={10} className={`fcu-box ${k === 0 || k === 4 ? 'fcu-picked-box' : ''}`} />
        <text x={95} y={102} textAnchor="middle" className="fcu-sym-title">register</text>
        <text x={95} y={128} textAnchor="middle" className="fcu-sym-value">{fns.toBits(shownValue, W).join('')} = {shownValue}</text>
        <Wire points={[[160, 100], [190, 100], [190, 42], [230, 42]]} live={k >= 1} />
        <rect x={230} y={18} width={110} height={48} rx={10} className={`fcu-box ${k === 1 ? 'fcu-picked-box' : ''}`} />
        <text x={285} y={38} textAnchor="middle" className="fcu-sym-title">adder</text>
        <text x={285} y={56} textAnchor="middle" className="fcu-sym-small">+ 1</text>
        <Wire points={[[340, 42], [380, 42], [380, 76], [392, 76]]} live={k >= 1 && !load} />
        <text x={348} y={34} className="fcu-sym-value">{k >= 1 ? plus : ''}</text>
        <Wire points={[[300, 130], [380, 130], [380, 112], [392, 112]]} live={k >= 2 && load} />
        <text x={300} y={124} className="fcu-sym-small">data {data}</text>
        <Mux x={392} y={56} label="load" sel={load} selName="load" />
        <Wire points={[[438, 94], [478, 94]]} live={k >= 2} />
        <text x={444} y={86} className="fcu-sym-value">{k >= 2 ? loaded : ''}</text>
        <Wire points={[[440, 160], [470, 160], [470, 120], [478, 120]]} live={k >= 3 && reset} />
        <text x={440} y={176} className="fcu-sym-small">0</text>
        <Mux x={478} y={64} label="reset" sel={reset} selName="reset" />
        <Wire points={[[524, 104], [560, 104], [560, 214], [12, 214], [12, 124], [30, 124]]} live={k >= 3} />
        <text x={200} y={208} className="fcu-sym-small">back to the register: taken at the next edge → {k >= 3 ? next : '…'}</text>
      </svg>
      <p className="fcu-muted">Values after each edge: <span className="fcu-seen">{seen.join(' → ')}</span></p>
    </div>
    {tab === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p>
      <StepButtons steps={steps} label="Next" />
      {steps.i === steps.last && <button type="button" onClick={() => { edge(); steps.reset() }}>Commit this edge and step the next one</button>}</div>}
  </div>
}

export function RamWidget({ fns }) {
  const [ram, setRam] = useState(() => fns.ramWrite(fns.ramWrite(fns.makeRam(8), [0, 1, 0], 42), [1, 1, 0], 200))
  const [addr, setAddr] = useState([0, 1, 0])
  const [data, setData] = useState(17)
  const [tab, setTab] = useState('use')
  const lines = fns.decoder(addr)
  const read = fns.ramRead(ram, addr, 8)
  const a = fns.fromBits(addr)

  const frames = useMemo(() => {
    const f = [{ row: -1, out: 0, say: `Address ${addr.join('')} = ${a}. The decoder lights line ${a}; every other line is dead.` }]
    let out = 0
    ram.forEach((w, k) => {
      const passed = lines[k] ? w : 0
      out = fns.select([...lines.slice(0, k + 1), ...Array(8 - k - 1).fill(false)], ram, 8)
      f.push({ row: k, out, say: lines[k] ? `Row ${k}: its line is lit, so AND passes every bit of ${w} (${fns.toBits(w, 8).join('')}). ORed into the output.` : `Row ${k}: line dead, so all eight ANDs give 0${w ? ` (the ${w} stored here is blocked)` : ''}. ORing in zeros changes nothing.` })
      void passed
    })
    f.push({ row: 8, out: read, say: `The output wires carry ${read}: the word at address ${a}.` })
    return f
  }, [ram, addr, lines, a, read, fns])
  const steps = useSteps(frames, `${ram.join()}${addr.join('')}`, 700)
  const row = tab === 'step' ? steps.frame.row : -2

  return <div className="fcu-widget">
    <Tabs label="Memory" value={tab} onChange={setTab} tabs={[['use', 'Read and write'], ['step', 'Step through a read']]} />
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <span className="fcu-input-label">address</span>
        {addr.map((b, i) => <Bit key={i} small label={`a${2 - i}`} value={!!b} onChange={v => setAddr(x => x.map((w, j) => (j === i ? Number(v) : w)))} />)}
        <span className="fcu-muted">= {a}</span>
        {tab === 'use' && <><label className="fcu-check">data <input type="number" min={0} max={255} value={data} onChange={e => setData(Math.max(0, Math.min(255, Number(e.target.value) || 0)))} style={{ width: 70 }} /></label>
          <button type="button" className="fcu-primary" onClick={() => setRam(r => fns.ramWrite(r, addr, data))}>Write (clock edge)</button>
          <button type="button" onClick={() => setRam(fns.makeRam(8))}>Clear all</button></>}
      </div>
      <table className="fcu-values fcu-ram" aria-label="Memory: decoder line, address, stored bits and value per row">
        <thead><tr><th>decoder line</th><th>address</th><th>bits</th><th>value</th><th>AND line</th></tr></thead>
        <tbody>{ram.map((w, k) => <tr key={k} className={`${lines[k] ? 'fcu-row-lit' : ''} ${row === k ? 'fcu-row-now' : ''}`}>
          <td><span className={lines[k] ? 'fcu-line-lamp fcu-on' : 'fcu-line-lamp'} aria-label={lines[k] ? 'lit' : 'dead'} /></td>
          <td>{k} <small>({fns.toBits(k, 3).join('')})</small></td>
          <td><Bits value={w} width={8} fns={fns} /></td><td>{w}</td>
          <td>{tab === 'step' && row >= k ? <Bits value={lines[k] ? w : 0} width={8} fns={fns} cls={lines[k] ? 'fcu-bit-on' : 'fcu-bit-off'} /> : '…'}</td>
        </tr>)}</tbody>
        <tfoot><tr><td colSpan={2}>OR of all rows</td><td colSpan={3}><strong>{tab === 'step' ? <><Bits value={steps.frame.out} width={8} fns={fns} /> = {steps.frame.out}</> : <><Bits value={read} width={8} fns={fns} /> = {read}</>}</strong> · ramRead(ram, [{addr.join(', ')}], 8)</td></tr></tfoot>
      </table>
    </div>
    {tab === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next row" /></div>}
  </div>
}

export function AluWidget({ fns }) {
  const [x, setX] = useState(3)
  const [y, setY] = useState(10)
  const [op, setOp] = useState('sub')
  const [tab, setTab] = useState('use')
  const r = fns.alu(op, x, y, 8)
  const inv = fns.invert(y, 8), neg = fns.negate(y, 8)
  const rows = op === 'sub'
    ? [['x', x], ['y', y], ['NOT y (invert)', inv], ['+ 1 = −y (negate)', neg], ['x + (−y)', r.value]]
    : op === 'add' ? [['x', x], ['y', y], ['x + y', r.value]] : [['x', x], ['y', y], ['x AND y', r.value]]
  const frames = useMemo(() => rows.map(([label, v], i) => ({ upto: i, say: i === 0 ? `x = ${x}, y = ${y}, operation ${op}.`
    : label.startsWith('NOT') ? `Every bit of y through NOT: ${fns.toBits(y, 8).join('')} → ${fns.toBits(inv, 8).join('')}. ${y} + ${inv} = 255.`
      : label.startsWith('+ 1') ? `Add 1: ${inv} + 1 = ${neg}. This behaves as −${y}: ${y} + ${neg} wraps to ${fns.add(y, neg, 8)}.`
        : i === rows.length - 1 ? `Result ${r.value}${op !== 'and' ? `, read signed as ${fns.toSigned(r.value, 8)}` : ''}. Flags: zero ${r.zero ? 1 : 0}, negative ${r.negative ? 1 : 0}.` : `y = ${y}.` })), [rows.map(String).join(), x, y, op, inv, neg, r, fns]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, `${x}${y}${op}`, 1300)
  const upto = tab === 'step' ? steps.frame.upto : rows.length - 1
  const num = (v, set) => <input type="number" min={0} max={255} value={v} onChange={e => set(Math.max(0, Math.min(255, Number(e.target.value) || 0)))} style={{ width: 70 }} />

  return <div className="fcu-widget">
    <Tabs label="Arithmetic unit" value={tab} onChange={setTab} tabs={[['use', 'Use the unit'], ['step', 'Step through it']]} />
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <label className="fcu-check">x {num(x, setX)}</label><label className="fcu-check">y {num(y, setY)}</label>
        <div className="fcu-examples" role="radiogroup" aria-label="Operation">{['add', 'sub', 'and'].map(o => <button key={o} type="button" role="radio" aria-checked={op === o} className={op === o ? 'fcu-on' : ''} onClick={() => setOp(o)}>{o}</button>)}</div>
      </div>
      <table className="fcu-values fcu-alu" aria-label="The operation bit by bit">
        <tbody>{rows.map(([label, v], i) => <tr key={label} className={i === upto && tab === 'step' ? 'fcu-row-now' : ''} style={{ opacity: i <= upto ? 1 : 0.25 }}>
          <th>{label}</th><td><Bits value={v} width={8} fns={fns} /></td><td>{v}</td><td className="fcu-muted">{op !== 'and' && i === rows.length - 1 ? `signed ${fns.toSigned(v, 8)}` : ''}</td>
        </tr>)}</tbody>
      </table>
      <div className="fcu-readouts">
        <div><span>result</span><strong>{r.value}</strong></div>
        <div><span>zero flag</span><strong className={r.zero ? 'fcu-ok-text' : ''}>{r.zero ? 1 : 0}</strong></div>
        <div><span>negative flag</span><strong className={r.negative ? 'fcu-no-text' : ''}>{r.negative ? 1 : 0}</strong></div>
      </div>
    </div>
    {tab === 'step' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>}
  </div>
}

const PROGRAMS = {
  'add two': [29, 62, 47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 22, 0],
  countdown: [117, 47, 31, 104, 78, 47, 82, 0, 0, 0, 0, 0, 0, 0, 1, 0],
  'multiply 6 × 7': [28, 105, 31, 61, 47, 28, 78, 44, 80, 0, 0, 0, 7, 6, 1, 0],
  'loop for ever': [80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
}
const PHASES = ['fetch', 'decode', 'execute']

/** The processor. Given `program` (16 words, e.g. from the assembler), it runs that instead of offering
 * the built-in programs. */

/**
 * The same step written two more ways, in step with the datapath: register transfers (what moves where,
 * with this instruction's numbers) and the control signals the decoder sets to make it happen.
 */
function Transfers({ cpu, phase, dec, word, fns }) {
  const m = dec.arg, v = cpu.mem[m]
  const exec = {
    HALT: [['halted ← 1', 'the clock stops']],
    LOAD: [[`a ← mem[${m}]`, `= ${v}`]],
    STORE: [[`mem[${m}] ← a`, `= ${cpu.a}`]],
    ADD: [[`a ← a + mem[${m}]`, `= ${cpu.a} + ${v} = ${fns.add(cpu.a, v, 8)}`]],
    SUB: [[`a ← a − mem[${m}]`, `= ${cpu.a} − ${v} = ${fns.alu('sub', cpu.a, v, 8).value}`]],
    JUMP: [[`pc ← ${m}`, '']],
    JZ: [[`if a = 0: pc ← ${m}`, cpu.a === 0 ? 'a is 0: jumps' : `a is ${cpu.a}: no jump`]],
    LOADI: [[`a ← ${m}`, 'the argument itself']],
  }[dec.op] ?? [['(no instruction)', 'nothing happens']]
  const rows = [
    ['fetch', [[`word ← mem[pc]`, `= mem[${cpu.pc}] = ${word}`]]],
    ['decode', [[`op ← word bits 7–4`, `= ${dec.op ?? '?'}`], [`arg ← word bits 3–0`, `= ${m}`], ['pc ← pc + 1', `= ${fns.add(cpu.pc, 1, 4)}`]]],
    ['execute', exec],
  ]
  const op = dec.op
  const signals = [
    ['memory read', [1, 0, ['LOAD', 'ADD', 'SUB'].includes(op) ? 1 : 0]],
    ['memory write', [0, 0, op === 'STORE' ? 1 : 0]],
    ['a loads', [0, 0, ['LOAD', 'ADD', 'SUB', 'LOADI'].includes(op) ? 1 : 0]],
    ['pc counts on', [0, 1, 0]],
    ['pc loads arg', [0, 0, op === 'JUMP' || (op === 'JZ' && cpu.a === 0) ? 1 : 0]],
    ['ALU does', ['—', '—', op === 'ADD' ? 'add' : op === 'SUB' ? 'sub' : op === 'JZ' ? 'zero?' : '—']],
  ]
  return <div className="fcu-transfers">
    <div><h4 className="fcu-net-title">Register transfers</h4>
      <ol className="fcu-rtl">{rows.map(([name, list], k) => <li key={name} className={!cpu.halted && k === phase ? 'fcu-now' : ''}><b>{name}</b>{list.map(([t, val], i) => <div key={i}><code>{t}</code> <span className="fcu-muted">{val}</span></div>)}</li>)}</ol>
    </div>
    <div><h4 className="fcu-net-title">Control signals</h4>
      <table className="fcu-values fcu-signals"><thead><tr><th>signal</th><th>fetch</th><th>decode</th><th>execute</th></tr></thead>
        <tbody>{signals.map(([name, vals]) => <tr key={name}><td>{name}</td>{vals.map((x, k) => <td key={k} className={[!cpu.halted && k === phase ? 'fcu-col-now' : '', x === 1 ? 'fcu-sig-on' : ''].join(' ')}>{x}</td>)}</tr>)}</tbody></table>
    </div>
  </div>
}

export function CpuWidget({ fns, program }) {
  const programs = program ? { 'your program': program } : PROGRAMS
  const [prog, setProg] = useState(Object.keys(programs)[program ? 0 : 1])
  const [cpu, setCpu] = useState({ pc: 0, a: 0, mem: [...programs[prog]], halted: false })
  const [phase, setPhase] = useState(0)
  const [running, setRunning] = useState(false)
  const [count, setCount] = useState(0)
  const word = fns.ramRead(cpu.mem, fns.toBits(cpu.pc, 4), 8)
  const dec = fns.decodeWord(word)
  const load = name => { setProg(name); setCpu({ pc: 0, a: 0, mem: [...programs[name]], halted: false }); setPhase(0); setCount(0); setRunning(false) }
  const advance = () => {
    if (cpu.halted) { setRunning(false); return }
    if (phase < 2) { setPhase(p => p + 1); return }
    setCpu(c => fns.cpuStep(c)); setPhase(0); setCount(n => n + 1)
  }
  useEffect(() => {
    if (!running) return
    if (cpu.halted || count > 400) { setRunning(false); return }
    const t = setTimeout(advance, 260)
    return () => clearTimeout(t)
  })
  const editWord = (k, v) => setCpu(c => ({ ...c, mem: c.mem.map((w, j) => (j === k ? Math.max(0, Math.min(255, v)) : w)) }))
  const say = cpu.halted ? `Halted after ${count} instructions. a = ${cpu.a}; word 15 = ${cpu.mem[15]}.`
    : phase === 0 ? `FETCH: pc = ${cpu.pc}, so the decoder lights memory line ${cpu.pc} and the read port delivers word ${cpu.pc}: ${word} (${fns.toBits(word, 8).join('')}).`
      : phase === 1 ? `DECODE: the top 4 bits ${fns.toBits(word, 8).slice(0, 4).join('')} are opcode ${fns.fromBits(fns.toBits(word, 8).slice(0, 4))}, ${dec.op ?? 'which has no name (it does nothing)'}; the low 4 bits ${fns.toBits(word, 8).slice(4).join('')} are ${dec.arg}. pc counts on to ${fns.add(cpu.pc, 1, 4)}.`
        : `EXECUTE ${dec.op} ${dec.arg}: ${({ HALT: 'stop the machine.', LOAD: `a = word ${dec.arg} (${cpu.mem[dec.arg]}).`, STORE: `word ${dec.arg} = a (${cpu.a}).`, ADD: `a = ${cpu.a} + word ${dec.arg} (${cpu.mem[dec.arg]}) through the arithmetic unit.`, SUB: `a = ${cpu.a} − word ${dec.arg} (${cpu.mem[dec.arg]}) through the arithmetic unit.`, JUMP: `pc = ${dec.arg}.`, JZ: cpu.a === 0 ? `a is 0, the zero flag is live: pc = ${dec.arg}.` : `a is ${cpu.a}: the zero flag is dead, no jump.`, LOADI: `a = ${dec.arg}.` })[dec.op] ?? 'nothing.'} Press Step to do it and fetch the next.`
  const hi = name => (!cpu.halted && ((phase === 0 && (name === 'pc' || name === 'mem')) || (phase === 1 && (name === 'ir' || name === 'pc')) || (phase === 2 && ({ LOAD: ['a', 'mem'], STORE: ['a', 'mem'], ADD: ['a', 'alu', 'mem'], SUB: ['a', 'alu', 'mem'], JUMP: ['pc'], JZ: ['pc', 'a', 'alu'], LOADI: ['a', 'ir'], HALT: [] }[dec.op] ?? []).includes(name))) ? 'fcu-dp fcu-dp-on' : 'fcu-dp')

  return <div className="fcu-widget">
    <div className="fcu-panel">
      {!program && <div className="fcu-toggle-row">
        <div className="fcu-examples" aria-label="Load a program">{Object.keys(programs).map(p => <button key={p} type="button" className={prog === p ? 'fcu-on' : ''} onClick={() => load(p)}>{p}</button>)}</div>
      </div>}
      <div className="fcu-cpu">
        <svg viewBox="0 0 330 300" className="fcu-schematic fcu-datapath" role="img" aria-label={`Processor: pc ${cpu.pc}, a ${cpu.a}, phase ${PHASES[phase]}`}>
          <g className={hi('pc')}><rect x={14} y={14} width={110} height={52} rx={9} /><text x={69} y={34} textAnchor="middle" className="fcu-sym-title">pc</text><text x={69} y={54} textAnchor="middle" className="fcu-sym-value">{cpu.pc} ({fns.toBits(cpu.pc, 4).join('')})</text></g>
          <g className={hi('mem')}><rect x={196} y={14} width={120} height={52} rx={9} /><text x={256} y={34} textAnchor="middle" className="fcu-sym-title">memory</text><text x={256} y={54} textAnchor="middle" className="fcu-sym-small">16 × 8 bits</text></g>
          <Wire points={[[124, 40], [196, 40]]} live={phase === 0 && !cpu.halted} /><text x={132} y={32} className="fcu-sym-small">address</text>
          <g className={hi('ir')}><rect x={196} y={104} width={120} height={56} rx={9} /><text x={256} y={124} textAnchor="middle" className="fcu-sym-title">decode</text><text x={256} y={146} textAnchor="middle" className="fcu-sym-value">{dec.op ?? '?'} {dec.arg}</text></g>
          <Wire points={[[256, 66], [256, 104]]} live={phase >= 0 && !cpu.halted} /><text x={262} y={90} className="fcu-sym-small">{word}</text>
          <g className={hi('a')}><rect x={14} y={194} width={110} height={52} rx={9} /><text x={69} y={214} textAnchor="middle" className="fcu-sym-title">a</text><text x={69} y={234} textAnchor="middle" className="fcu-sym-value">{cpu.a} ({fns.toBits(cpu.a, 8).join('')})</text></g>
          <g className={hi('alu')}><polygon points="150,190 230,190 216,250 164,250" /><text x={190} y={226} textAnchor="middle" className="fcu-sym-title">ALU</text></g>
          <Wire points={[[124, 220], [158, 220]]} live={hi('alu').includes('on')} />
          <Wire points={[[256, 160], [256, 205], [222, 205]]} live={hi('alu').includes('on')} />
          <Wire points={[[190, 250], [190, 262], [69, 262], [69, 246]]} live={hi('alu').includes('on')} />
          <Wire points={[[196, 132], [69, 132], [69, 66]]} live={phase === 2 && (dec.op === 'JUMP' || dec.op === 'JZ')} />
          <text x={80} y={148} className="fcu-sym-small">jump address</text>
          <text x={14} y={290} className="fcu-phase">{cpu.halted ? 'HALTED' : PHASES[phase].toUpperCase()}</text>
          <text x={150} y={290} className="fcu-sym-small">instructions run: {count}</text>
        </svg>
        <div className="fcu-memtable">
          <table className="fcu-values" aria-label="Memory: address, value, bits and what it means as an instruction">
            <thead><tr><th>#</th><th>value</th><th>bits</th><th>as an instruction</th></tr></thead>
            <tbody>{cpu.mem.map((w, k) => { const d = fns.decodeWord(w); return <tr key={k} className={k === cpu.pc && !cpu.halted ? 'fcu-row-now' : ''}>
              <td>{k}</td>
              <td><input type="number" min={0} max={255} value={w} aria-label={`word ${k}`} onChange={e => editWord(k, Number(e.target.value) || 0)} className="fcu-word-in" /></td>
              <td><span className="fcu-bitstr"><b>{fns.toBits(w, 8).slice(0, 4).join('')}</b> {fns.toBits(w, 8).slice(4).join('')}</span></td>
              <td className="fcu-asm">{d.op ? `${d.op}${d.op === 'HALT' ? '' : ' ' + d.arg}` : '—'}</td>
            </tr> })}</tbody>
          </table>
        </div>
      </div>
      <Transfers cpu={cpu} phase={phase} dec={dec} word={word} fns={fns} />
    </div>
    <div className="fcu-panel fcu-step-panel">
      <p className="fcu-step-say" aria-live="polite">{say}</p>
      <div className="fcu-step-buttons">
        <button type="button" onClick={() => load(prog)} aria-label="Reset the processor">⏮ Reset</button>
        <button type="button" className="fcu-primary" onClick={advance} disabled={cpu.halted}>Step ({PHASES[phase]}) ▶</button>
        <button type="button" onClick={() => { setCpu(c => fns.cpuStep(c)); setPhase(0); setCount(n => n + 1) }} disabled={cpu.halted}>Whole instruction ▶▶</button>
        <button type="button" aria-pressed={running} onClick={() => setRunning(r => !r)} disabled={cpu.halted}>{running ? '❚❚ Pause' : '▶ Run'}</button>
        <span className="fcu-step-count">pc {cpu.pc} · a {cpu.a}</span>
      </div>
    </div>
  </div>
}
