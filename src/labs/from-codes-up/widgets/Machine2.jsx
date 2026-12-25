// Stage 3, the bigger machine. The processor runs on the learner's cpuStep2 (and its table EXEC2, through
// it), memory through their read2 and memory2, programs through their assembleFor and assembleWith2,
// or the lab's until the lesson passes. One step is one instruction; the message says what it read,
// wrote and decided, from the state before and after.
import { useEffect, useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { PROGRAMS2 } from '../flows5.js'

const NO_ARG = ['HALT', 'PUSH', 'POP', 'RET']
const b12 = w => w.toString(2).padStart(12, '0')
const asText = (fns, w, labels = {}) => { const { op, arg } = fns.decode2(w); return op ? (NO_ARG.includes(op) ? op : `${op} ${arg}${op !== 'LOADI' && labels[arg] ? ` (${labels[arg]})` : ''}`) : '—' }

const PROGRAMS = {
  copy: `loop:  LOAD left
       JZ done
       LOADX from   ; a = the word from points at
       STOREX to    ; the word to points at = a
       LOAD from
       ADD one
       STORE from   ; from moves on
       LOAD to
       ADD one
       STORE to     ; to moves on
       LOAD left
       SUB one
       STORE left
       JUMP loop
done:  HALT
one:   DATA 1
left:  DATA 3
from:  DATA src
to:    DATA dst
src:   DATA 11
       DATA 22
       DATA 33
dst:   DATA 0
       DATA 0
       DATA 0`,
  bigger: `       LOAD x
       SUB y        ; x - y
       JNEG ybig    ; negative: y is bigger
       LOAD x
       JUMP save
ybig:  LOAD y
save:  STORE out
       HALT
x:     DATA 30
y:     DATA 45
out:   DATA 0`,
  'double, twice': PROGRAMS2.DOUBLE,
  'a call in a call': PROGRAMS2.NESTED,
}
const START = { ptr: ['copy'], cmp: ['bigger'], stack: ['double, twice', 'a call in a call'] }
const RAW = { words: [456, 969, 714, 0], data: { 200: 1000, 201: 2000 } }

/** What the instruction at pc did, worked out from the state before (`c`) and after (`n`). */
function explain(fns, c, n) {
  const { op, arg } = fns.decode2(fns.read2(c.mem, c.pc))
  const at = k => fns.read2(c.mem, k)
  const ptr = at(arg) % 256
  const touched = { read: [], wrote: [] }
  let say
  switch (op) {
    case 'HALT': say = 'HALT: the machine stops.'; break
    case 'LOAD': touched.read = [arg]; say = `LOAD ${arg}: a = word ${arg} = ${n.a}.`; break
    case 'STORE': touched.wrote = [arg]; say = `STORE ${arg}: word ${arg} = a = ${c.a}.`; break
    case 'ADD': touched.read = [arg]; say = `ADD ${arg}: a = ${c.a} + ${at(arg)} = ${n.a}.`; break
    case 'SUB': touched.read = [arg]; say = `SUB ${arg}: a = ${c.a} − ${at(arg)} = ${n.a}${n.a >= 2048 ? `, which in 12 bits is ${b12(n.a)}: top bit 1, negative (${n.a - 4096})` : ''}.`; break
    case 'JUMP': say = `JUMP ${arg}: pc = ${arg}.`; break
    case 'JZ': say = c.a === 0 ? `JZ ${arg}: a is 0, so pc = ${arg}.` : `JZ ${arg}: a is ${c.a}, not 0: carry on.`; break
    case 'LOADI': say = `LOADI ${arg}: a = ${arg}.`; break
    case 'LOADX': touched.read = [arg, ptr]; say = `LOADX ${arg}: word ${arg} holds ${at(arg)}, the pointer. Word ${ptr} holds ${n.a}: a = ${n.a}.`; break
    case 'STOREX': touched.read = [arg]; touched.wrote = [ptr]; say = `STOREX ${arg}: word ${arg} holds ${at(arg)}, the pointer. Word ${ptr} = a = ${c.a}.`; break
    case 'JNEG': say = c.a >= 2048 ? `JNEG ${arg}: a's top bit is 1 (negative), so pc = ${arg}.` : `JNEG ${arg}: a's top bit is 0, not negative: carry on.`; break
    case 'PUSH': touched.wrote = [n.sp]; say = `PUSH: sp = ${c.sp} − 1 = ${n.sp}, word ${n.sp} = a = ${c.a}.`; break
    case 'POP': touched.read = [c.sp]; say = `POP: a = word ${c.sp} = ${n.a}, sp = ${n.sp}.`; break
    case 'CALL': touched.wrote = [n.sp]; say = `CALL ${arg}: pc had moved on to ${(c.pc + 1) % 256}; that goes on the stack at word ${n.sp}. pc = ${arg}.`; break
    case 'RET': touched.read = [c.sp]; say = `RET: word ${c.sp} holds ${n.pc}, the return address. sp = ${n.sp}, pc = ${n.pc}.`; break
    default: say = `Word ${c.pc} has opcode ${fns.read2(c.mem, c.pc) >> 8}: no entry in EXEC2, an illegal instruction. The machine stops.`
  }
  return { say, touched }
}

/** 3.6 (raw words) and 3.8–3.10 (assembly): the second machine, one instruction a step. */
export function Machine2({ fns, start, program }) {
  const textMode = typeof fns.assembleFor === 'function'
  const choices = program ? [] : START[start] ?? []
  const [text, setText] = useState(program ?? PROGRAMS[choices[0]] ?? '')
  const [raw, setRaw] = useState(() => { const m = fns.memory2(RAW.words); for (const [k, v] of Object.entries(RAW.data)) m[k] = v; return m })
  const result = textMode ? fns.assembleFor(text, fns.assembleWith2) : { words: raw }
  const ok = !result.error && result.words.length <= 256
  const startMem = useMemo(() => (!ok ? null : textMode ? fns.memory2(result.words) : raw), [ok, textMode, text, raw, fns]) // eslint-disable-line react-hooks/exhaustive-deps
  const boot = () => ({ pc: 0, a: 0, sp: 0, mem: startMem ?? fns.memory2([]), halted: false })
  const [cpu, setCpu] = useState(boot)
  const [last, setLast] = useState(null)
  const [count, setCount] = useState(0)
  const [running, setRunning] = useState(false)
  const reset = () => { setCpu(boot()); setLast(null); setCount(0); setRunning(false) }
  useEffect(reset, [startMem]) // eslint-disable-line react-hooks/exhaustive-deps
  const step = () => {
    if (cpu.halted) return
    const next = fns.cpuStep2(cpu)
    setLast(explain(fns, cpu, next)); setCpu(next); setCount(k => k + 1)
  }
  useEffect(() => {
    if (!running) return
    if (cpu.halted || count >= 2000) { setRunning(false); return }
    const t = setTimeout(step, 220)
    return () => clearTimeout(t)
  })
  const labels = textMode && ok ? Object.fromEntries(Object.entries(fns.symbols(text)).map(([k, v]) => [v, k])) : {}
  const stackTop = cpu.sp === 0 ? 256 : cpu.sp
  const shown = [...new Set([
    ...(textMode ? result.words?.map((_, i) => i) ?? [] : [0, 1, 2, 3, 200, 201, 202]),
    ...cpu.mem.map((w, i) => (w && i < stackTop ? i : -1)).filter(i => i >= 0),
  ])].sort((x, y) => x - y)
  const hit = k => (last?.touched.wrote.includes(k) ? 'fcu-row-wrote' : last?.touched.read.includes(k) ? 'fcu-row-read' : k === cpu.pc && !cpu.halted ? 'fcu-row-now' : '')
  const edit = (k, v) => setRaw(m => m.map((w, j) => (j === k ? Math.max(0, Math.min(4095, v)) : w)))
  const signed = cpu.a >= 2048 ? cpu.a - 4096 : cpu.a

  return <div className="fcu-widget">
    {textMode && choices.length > 1 && <div className="fcu-examples" aria-label="Load a program">{choices.map(p => <button key={p} type="button" className={text === PROGRAMS[p] ? 'fcu-on' : ''} onClick={() => setText(PROGRAMS[p])}>{p}</button>)}</div>}
    <div className="fcu-panel fcu-m2">
      {textMode && !program && <label className="fcu-text-field">Program
        <textarea value={text} onChange={e => setText(e.target.value)} rows={Math.min(16, text.split('\n').length + 1)} spellCheck={false} className="fcu-mono-in fcu-asm-editor" />
      </label>}
      {!ok && <p className="fcu-feedback fcu-fail" role="status">{result.error ? `Line ${result.line}: ${result.error}` : 'More than 256 words.'}</p>}
      <div className="fcu-readouts fcu-regs">
        <div><span>pc</span><strong>{cpu.pc}</strong></div>
        <div><span>a</span><strong>{cpu.a}</strong><small className="fcu-bitstr">{b12(cpu.a)}{signed < 0 ? ` · read signed, ${signed}` : ''}</small></div>
        <div><span>sp</span><strong>{cpu.sp}</strong><small>{cpu.sp === 0 ? 'stack empty' : `${256 - cpu.sp} on the stack`}</small></div>
      </div>
      <div className="fcu-m2-mem">
        <div className="fcu-memtable">
          <table className="fcu-values" aria-label="Memory: program and data">
            <caption>program and data</caption>
            <thead><tr><th>#</th><th>label</th><th>word</th><th>bits</th><th>as an instruction</th></tr></thead>
            <tbody>{shown.map(k => <tr key={k} className={hit(k)}>
              <td>{k}</td><td className="fcu-asm">{labels[k] ?? ''}</td>
              <td>{textMode ? cpu.mem[k] : <input type="number" min={0} max={4095} value={raw[k]} onChange={e => edit(k, Number(e.target.value) || 0)} className="fcu-word-in" aria-label={`word ${k}`} />}</td>
              <td className="fcu-bitstr"><b>{b12(cpu.mem[k]).slice(0, 4)}</b> {b12(cpu.mem[k]).slice(4)}</td>
              <td className="fcu-asm">{asText(fns, cpu.mem[k], labels)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <table className="fcu-values fcu-stack" aria-label="The stack, at the top of memory">
          <caption>stack (top of memory)</caption>
          <tbody>{cpu.sp === 0 ? <tr><td className="fcu-muted">empty: sp is 0, so the first push goes to 255</td></tr>
            : Array.from({ length: 256 - cpu.sp }, (_, i) => cpu.sp + i).map(k => <tr key={k} className={hit(k)}>
              <td>{k === cpu.sp ? 'sp →' : ''}</td><td>{k}</td><td>{cpu.mem[k]}</td>
            </tr>)}</tbody>
        </table>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel">
      <p className="fcu-step-say" aria-live="polite">{!ok ? 'Fix the program to run it.' : last ? last.say : `Ready: pc 0. Word 0 is ${cpu.mem[0]}, ${asText(fns, cpu.mem[0])}.`}{cpu.halted && ` Halted after ${count} instructions.`}</p>
      <div className="fcu-step-buttons">
        <button type="button" onClick={reset} aria-label="Reset the machine">⏮ Reset</button>
        <button type="button" className="fcu-primary" onClick={step} disabled={cpu.halted || !ok}>Step one instruction ▶</button>
        <button type="button" aria-pressed={running} onClick={() => setRunning(r => !r)} disabled={cpu.halted || !ok}>{running ? '❚❚ Pause' : '▶ Run'}</button>
        <span className="fcu-step-count">{count} run</span>
      </div>
    </div>
  </div>
}

export const Machine2Widget = ({ fns }) => <Machine2 fns={fns} start="raw" />
export const Machine2PtrWidget = ({ fns }) => <Machine2 fns={fns} start="ptr" />
export const Machine2CmpWidget = ({ fns }) => <Machine2 fns={fns} start="cmp" />
export const Machine2StackWidget = ({ fns }) => <Machine2 fns={fns} start="stack" />

const TWO = `      LOAD x
      ADD y
      STORE out
      HALT
x:    DATA 9
y:    DATA 6
out:  DATA 0`

/** 3.7: one text, both machines' words side by side. */
export function TwoAsmWidget({ fns }) {
  const [text, setText] = useState(TWO)
  const table = fns.symbols(text)
  const rows = []
  let address = 0
  text.split('\n').forEach((line, i) => {
    let t = fns.tokens(line)
    if (t.length && fns.labelOf(t[0]) !== null) t = t.slice(1)
    if (!t.length) return
    rows.push({ i, line, address: address++, one: fns.assembleWith(t, table), two: fns.assembleWith2(t, table), t })
  })
  const frames = [{ row: -1, say: `Pass 1 (symbols) runs once, for both machines: ${Object.entries(table).map(([k, v]) => `${k} → ${v}`).join(', ') || 'no labels'}.` },
    ...rows.map((r, k) => ({ row: k, say: `Line ${r.i + 1}, ${r.t.join(' ')}. First machine: ${r.one.error ? `refused, ${r.one.error}` : `${r.one.word}`}. Second machine: ${r.two.error ? `refused, ${r.two.error}` : `${r.two.word}`}.${!r.one.error && !r.two.error && r.t[0].toUpperCase() !== 'DATA' && r.one.word !== 0 ? ` Same opcode, ${r.one.word >> 4}: × 16 on the first, × 256 on the second.` : ''}` }))]
  const steps = useSteps(frames, text, 1400)
  const cell = (r, bitsWidth) => (r.error ? <td colSpan={2} className="fcu-err-cell">{r.error}</td> : <><td>{r.word}</td><td className="fcu-bitstr">{r.word.toString(2).padStart(bitsWidth, '0')}</td></>)

  return <div className="fcu-widget">
    <div className="fcu-panel fcu-asm-grid">
      <label className="fcu-text-field">One program
        <textarea value={text} onChange={e => setText(e.target.value)} rows={Math.max(7, text.split('\n').length + 1)} spellCheck={false} className="fcu-mono-in fcu-asm-editor" />
      </label>
      <table className="fcu-values fcu-listing" aria-label="Words for the first and second machine">
        <thead><tr><th>addr</th><th>source</th><th colSpan={2}>first machine (8 bits)</th><th colSpan={2}>second machine (12 bits)</th></tr></thead>
        <tbody>{rows.map((r, k) => <tr key={k} className={steps.frame.row === k ? 'fcu-row-now' : ''}>
          <td>{r.address}</td><td className="fcu-asm fcu-src">{r.t.join(' ')}</td>{cell(r.one, 8)}{cell(r.two, 12)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next line" /></div>
  </div>
}
