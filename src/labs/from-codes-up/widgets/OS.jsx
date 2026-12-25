// Stage 6, operating systems. The kernel widgets run the learner's own kernel: makeProc, the run function
// of the lesson (runUntilTrap, timeSlice, protectedSlice), service, trapAt, touches; and the disk widget
// calls makeDisk, writeFile, deleteFile and readFile. Each turn is replayed one instruction at a time
// with cpuStep2, so the step mode shows what ran, why the turn ended, and what the kernel did next.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'

const NO_ARG = ['HALT', 'PUSH', 'POP', 'RET']
const COUNTER = 'loop: LOAD n\nJZ done\nTRAP 1\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 3\none: DATA 1'
const COUNT9 = COUNTER.replace('n: DATA 3', 'n: DATA 9')
const P = {
  A: { name: 'A', text: 'LOADI 1\nSTORE x\nTRAP 0\nLOADI 2\nSTORE x\nHALT\nx: DATA 0' },
  B: { name: 'B', text: 'LOADI 7\nTRAP 0\nLOADI 8\nHALT' },
  F: { name: 'F', text: 'loop: JUMP loop' },
  C5: { name: 'C', text: 'LOADI 1\nLOADI 2\nLOADI 3\nLOADI 4\nHALT' },
  C: { name: 'C', text: COUNTER },
  C9: { name: 'C', text: COUNT9 },
  D: { name: 'D', text: 'LOADI 40\nTRAP 1\nLOADI 41\nTRAP 1\nTRAP 2\nLOADI 99\nTRAP 1' },
  D3: { name: 'D', text: COUNTER },
  V: { name: 'V', text: 'LOADI 9\nSTORE 200\nHALT' },
  S: { name: 'S', text: 'loop: JUMP loop' },
  VL: { name: 'V', text: 'loop: STORE 200\nJUMP loop' },
  OK: { name: 'E', text: 'LOADI 5\nSTORE 20\nLOADX p\nTRAP 1\nHALT\np: DATA 20' },
  X: { name: 'X', text: 'LOADI 1\nPUSH\nHALT' },
}
const SETS = {
  coop: [{ label: 'A and B take turns', input: [P.A, P.B] }, { label: 'a spinner and B', input: [P.F, P.B] }],
  timer: [{ label: 'a spinner and C', input: [P.F, P.C5] }, { label: 'A and B', input: [P.A, P.B] }],
  sys: [{ label: 'a counter and D', input: [P.C, P.D] }, { label: 'two counters', input: [P.C9, P.D3] }],
  prot: [{ label: 'C, a stray STORE, E', input: [P.C, P.V, P.OK] }, { label: 'a stack outside', input: [P.C, P.X] }],
  gate: [{ label: 'counter, spinner, counter', input: [P.C, P.S, P.D3] }, { label: 'counter, vandal, counter', input: [P.C, P.VL, P.D3] }],
}
const SAYS = { 0: 'yield: nothing to do', 1: 'print: a goes to its output', 2: 'exit: the kernel stops it' }

/** The program's instruction lines, one per address. */
function sourceRows(text) {
  return text.split('\n').map(l => l.split(';')[0].trim().replace(/\s+/g, ' ')).filter(l => l !== '' && !/^\S+:$/.test(l))
}

/** The next instruction, as text. */
function describe(fns, cpu) {
  const t = fns.trapAt(cpu)
  if (t !== null) return `TRAP ${t}`
  const { op, arg } = fns.decode2(fns.read2(cpu.mem, cpu.pc))
  if (op === undefined) return `word ${fns.read2(cpu.mem, cpu.pc)}`
  return NO_ARG.includes(op) ? op : `${op} ${arg}`
}

/** Every step of the kernel on these programs, as frames: one per switch, instruction, turn end and service. */
function kernelFrames(fns, programs, mode, slice) {
  let procs = programs.map(p => fns.makeProc(p.name, p.text, 32))
  const rows = programs.map(p => sourceRows(p.text))
  const run = mode === 'coop' ? fns.runUntilTrap : mode === 'timer' || mode === 'sys' ? fns.timeSlice(slice) : fns.protectedSlice(slice)
  const order = [], frames = [], seen = procs.map(() => new Set()), looping = procs.map(() => false)
  const snap = (cur, say, extra = {}) => frames.push({ procs, cur, order: [...order], say, ...extra })
  const set = (k, p) => { procs = procs.map((q, j) => (j === k ? p : q)) }
  snap(-1, `${procs.length} processes, each with its own memory and saved registers, all at pc 0. Nothing has run yet.`)
  for (let r = 0; r < 40 && frames.length < 500; r += 1) {
    if (procs.every(p => p.cpu.halted)) break
    for (let k = 0; k < procs.length; k += 1) {
      const p = procs[k]
      if (p.cpu.halted) continue
      order.push(p.name)
      snap(k, `Round ${r + 1}: the kernel switches to ${p.name}, loading its saved registers: pc ${p.cpu.pc}, a ${p.cpu.a}, sp ${p.cpu.sp}.`, { line: p.cpu.pc })
      const after = run(p)
      const n = after.steps - p.steps, shown = n <= 10 ? n : 5
      let cpu = p.cpu
      for (let j = 0; j < n; j += 1) {
        const at = cpu.pc, src = rows[k][at]?.replace(/^\S+:\s*/, '')
        const ins = src && !src.startsWith('DATA') ? src : describe(fns, cpu)
        const uses = fns.touches && mode !== 'coop' && mode !== 'timer' && mode !== 'sys' ? fns.touches(cpu) : null
        cpu = fns.cpuStep2(cpu)
        if (j < shown) {
          set(k, { ...p, cpu, steps: p.steps + j + 1 })
          snap(k, `${p.name} runs ${ins}${uses && uses.length ? `: it uses ${uses.join(' and ')}, inside its ${p.limit} words, so the check lets it run` : ''}.${mode !== 'coop' ? ` The timer has counted ${j + 1} of ${slice}.` : ''}`, { line: at })
        }
      }
      set(k, after)
      if (n > shown) snap(k, `… and ${n - shown} more instructions, the same loop again and again.`, { line: after.cpu.pc })
      const t = fns.trapAt(after.cpu)
      if (after.fault) snap(k, `Fault: ${after.fault}. The instruction never ran, so nothing outside ${p.name} changed. ${p.name} is stopped; the others carry on.`, { line: after.cpu.pc, err: true })
      else if (after.cpu.halted) snap(k, `${p.name} halted.`, { line: after.cpu.pc })
      else if (t !== null) snap(k, `${p.name} reached TRAP ${t}: it hands the processor to the kernel.`, { line: after.cpu.pc })
      else if (mode === 'coop') snap(k, `${p.name} ran 200 instructions without a TRAP. It never gives the processor back: in a real cooperative system everyone else would wait for ever. (The lab stops it at 200.)`, { line: after.cpu.pc })
      else snap(k, `The timer reaches ${slice} and interrupts. The kernel saves ${p.name}'s registers (pc ${after.cpu.pc}, a ${after.cpu.a}) for its next turn.`, { line: after.cpu.pc })
      if (t !== null && !after.cpu.halted) {
        const done = fns.service(after)
        set(k, done)
        snap(k, `The kernel services TRAP ${t}: ${SAYS[t] && (t !== 1 || done.out.length > after.out.length) ? SAYS[t] : 'there is no such service yet, so nothing happens'}${t === 1 && done.out.length > after.out.length ? ` (${after.cpu.a})` : ''}. pc steps past the TRAP to ${done.cpu.pc}.`, { line: done.cpu.pc })
      }
      const q = procs[k]
      if (!q.cpu.halted) {
        const key = `${q.cpu.pc},${q.cpu.a},${q.cpu.sp},${q.out.length},${q.cpu.mem.join(',')}`
        if (seen[k].has(key)) looping[k] = true
        seen[k].add(key)
      }
    }
    const running = procs.map((p, k) => [p, k]).filter(([p]) => !p.cpu.halted)
    if (running.length && running.every(([, k]) => looping[k])) {
      snap(-1, `Only ${running.map(([p]) => p.name).join(' and ')} ${running.length === 1 ? 'is' : 'are'} left, going round the same loop for ever, so the lab stops here. A real kernel would keep giving ${running.length === 1 ? 'it' : 'them'} turns, and nobody else would mind.`)
      return frames
    }
  }
  const all = procs.every(p => p.cpu.halted)
  snap(-1, all ? `Every process has finished: ${procs.map(p => `${p.name} ${p.fault ? 'faulted' : `ran ${p.steps}`}`).join(', ')}.` : 'The lab stops after 40 rounds.')
  return frames
}

function ProcColumn({ proc, rows, now, frame, showOut }) {
  const status = proc.fault ? 'fault' : proc.cpu.halted ? 'halted' : now ? 'running' : 'waiting'
  return <div className={`fcu-proc ${now ? 'fcu-proc-now' : ''} fcu-proc-${status}`}>
    <div className="fcu-proc-head"><b>{proc.name}</b><span className="fcu-proc-status">{status}</span></div>
    <table className="fcu-values fcu-proc-regs"><tbody>
      <tr><th>pc</th><th>a</th><th>sp</th><th>steps</th></tr>
      <tr><td>{proc.cpu.pc}</td><td>{proc.cpu.a}</td><td>{proc.cpu.sp}</td><td>{proc.steps}</td></tr>
    </tbody></table>
    {showOut && <p className="fcu-proc-out">out: <b>{proc.out.length ? proc.out.join(', ') : '—'}</b></p>}
    {proc.fault && <p className="fcu-proc-fault-msg">{proc.fault}</p>}
    <table className="fcu-values fcu-proc-code" aria-label={`${proc.name}'s program`}><tbody>
      {rows.map((text, addr) => <tr key={addr} className={addr !== proc.cpu.pc ? '' : proc.fault ? 'fcu-row-err' : proc.cpu.halted ? '' : now ? 'fcu-row-now' : 'fcu-row-read'}><td>{addr}</td><td className="fcu-left">{text}</td></tr>)}
    </tbody></table>
  </div>
}

function KernelWidget({ fns, mode }) {
  const sets = SETS[mode]
  const [which, setWhich] = useState(0)
  const [slice, setSlice] = useState(mode === 'gate' || mode === 'sys' ? 4 : 3)
  const programs = sets[which].input
  const frames = useMemo(() => kernelFrames(fns, programs, mode, slice), [fns, programs, mode, slice])
  const steps = useSteps(frames, `${which}-${slice}`, 700)
  const fr = steps.frame
  const rows = useMemo(() => programs.map(p => sourceRows(p.text)), [programs])
  const showOut = mode === 'sys' || mode === 'prot' || mode === 'gate'
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <Examples examples={sets} value={which} onChange={setWhich} label="Programs" />
      {mode !== 'coop' && <label className="fcu-check">time slice <input type="number" min={1} max={12} value={slice} onChange={e => setSlice(Math.max(1, Math.min(12, Number(e.target.value) || 1)))} style={{ width: 56 }} /> instructions</label>}
    </div>
    <div className="fcu-panel">
      <div className="fcu-timeline" aria-label="Turns so far">
        <span className="fcu-input-label">turns</span>
        {fr.order.length ? fr.order.map((n, i) => <span key={i} className={`fcu-token ${i === fr.order.length - 1 && fr.cur >= 0 ? 'fcu-token-kept' : ''}`}>{n}</span>) : <span className="fcu-muted">none yet</span>}
      </div>
      <div className="fcu-procs">
        {fr.procs.map((p, k) => <ProcColumn key={k} proc={p} rows={rows[k]} now={k === fr.cur} frame={fr} showOut={showOut} />)}
      </div>
      {mode === 'prot' || mode === 'gate' ? <p className="fcu-muted">Each process may use addresses 0 to 31. The highlighted row is its saved pc: where it carries on next turn.</p> : <p className="fcu-muted">The highlighted row is each process's saved pc: where it carries on when it next gets a turn.</p>}
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

export const KernelCoopWidget = props => <KernelWidget {...props} mode="coop" />
export const KernelTimerWidget = props => <KernelWidget {...props} mode="timer" />
export const KernelSysWidget = props => <KernelWidget {...props} mode="sys" />
export const KernelProtWidget = props => <KernelWidget {...props} mode="prot" />
export const KernelGateWidget = props => <KernelWidget {...props} mode="gate" />

const range = (from, n) => Array.from({ length: n }, (_, i) => from + i)

/** 6.5: a 16-block disk; write, delete and read files and watch the blocks and directory. */
export function DiskWidget({ fns }) {
  const [disk, setDisk] = useState(() => fns.makeDisk(16))
  const [name, setName] = useState('notes')
  const [size, setSize] = useState(6)
  const [msg, setMsg] = useState('An empty disk: 16 blocks of 4 numbers, all free, and nothing in the directory.')
  const [reading, setReading] = useState('')
  const names = Object.keys(disk.dir)
  const owner = {}
  names.forEach((n, i) => (disk.dir[n] ?? []).forEach(k => { owner[k] = i }))
  const counter = useMemo(() => ({ n: 100 }), [])
  const change = (f, say) => { const d = structuredClone(disk); const said = f(d); setDisk(d); setMsg(said ?? say); setReading('') }
  const write = () => {
    const n = name.trim()
    if (!n) { setMsg('Give the file a name.'); return }
    const data = range(counter.n, size)
    counter.n += size
    change(d => {
      if (n in d.dir) fns.deleteFile(d, n)
      const r = fns.writeFile(d, n, data)
      return r.error ? `Can't write "${n}": ${r.error}.` : `"${n}" (${size} numbers) went into the first ${r.blocks.length} free block${r.blocks.length === 1 ? '' : 's'}: ${r.blocks.join(', ')}.`
    })
  }
  const replay = () => {
    const d = fns.makeDisk(16)
    fns.writeFile(d, 'a', [1, 2, 3, 4, 5, 6]); fns.writeFile(d, 'b', [7, 8, 9]); fns.deleteFile(d, 'a'); fns.writeFile(d, 'c', range(10, 9))
    setDisk(d); setReading(''); setMsg('The prediction: a (6 numbers) took 0 and 1, b took 2; deleting a freed 0 and 1; c (9 numbers) took 0, 1 and the next free block, 3.')
  }
  const frames = useMemo(() => {
    if (!reading) return [{ say: msg, hot: [], data: null }]
    const list = disk.dir[reading]
    const fr = [{ say: `readFile looks "${reading}" up in the directory: blocks ${list.join(', ')}, in that order.`, hot: [], row: reading, data: [] }]
    const data = []
    list.forEach(k => { data.push(...disk.blocks[k]); fr.push({ say: `Read block ${k}: ${JSON.stringify(disk.blocks[k])}. The data so far: ${JSON.stringify(data)}.`, hot: [k], row: reading, data: [...data] }) })
    fr.push({ say: `Done: ${JSON.stringify(fns.readFile(disk, reading))}, the file in order, whatever order its blocks sit in.`, hot: list, row: reading, data })
    return fr
  }, [reading, disk, msg, fns])
  const steps = useSteps(frames, reading + names.join(), 900)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">name <input type="text" value={name} onChange={e => setName(e.target.value)} style={{ width: 100 }} spellCheck={false} /></label>
      <label className="fcu-input-label">numbers <input type="number" min={1} max={40} value={size} onChange={e => setSize(Math.max(1, Math.min(40, Number(e.target.value) || 1)))} style={{ width: 60 }} /></label>
      <button type="button" className="fcu-primary" onClick={write}>Write file</button>
      <button type="button" onClick={replay}>Replay the prediction</button>
      <button type="button" onClick={() => { setDisk(fns.makeDisk(16)); setReading(''); setMsg('Wiped: a fresh, empty disk.') }}>Empty disk</button>
    </div>
    <div className="fcu-panel fcu-disk">
      <div className="fcu-disk-blocks" aria-label="The disk's blocks">
        {disk.blocks.map((b, k) => <div key={k} className={`fcu-block ${owner[k] !== undefined ? `fcu-file-${owner[k] % 6}` : 'fcu-block-free'} ${fr.hot.includes(k) ? 'fcu-block-hot' : ''}`}>
          <small>block {k} · {owner[k] !== undefined ? names[owner[k]] : 'free'}</small>
          <b>{b.length ? b.join(' ') : '—'}</b>
        </div>)}
      </div>
      <table className="fcu-values fcu-disk-dir"><caption>Directory</caption>
        <thead><tr><th>name</th><th>blocks</th><th></th></tr></thead>
        <tbody>{names.length ? names.map((n, i) => <tr key={n} className={fr.row === n ? 'fcu-row-now' : ''}>
          <td className={`fcu-left fcu-file-name fcu-file-${i % 6}`}>{n}</td><td>{disk.dir[n].join(', ')}</td>
          <td className="fcu-disk-acts"><button type="button" className="fcu-link-btn" onClick={() => setReading(n)}>read</button> <button type="button" className="fcu-link-btn" onClick={() => change(d => { fns.deleteFile(d, n) }, `Deleted "${n}": blocks ${disk.dir[n].join(', ')} are free again, and its name is gone. The numbers are still in the blocks until another file reuses them.`)}>delete</button></td>
        </tr>) : <tr><td colSpan={3} className="fcu-muted">no files</td></tr>}</tbody>
      </table>
      <p className="fcu-muted">Free map: {disk.free.map((f, k) => (f ? k : null)).filter(k => k !== null).join(', ') || 'none'}{fr.data ? ` · read so far: ${JSON.stringify(fr.data)}` : ''}</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next block" /></div>
  </div>
}
