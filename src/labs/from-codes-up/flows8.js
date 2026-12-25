// Flow charts for stage 6 (operating systems), in the form described in flows.js. The traces run a
// small copy of the lesson's kernel: the second machine's stepper from flows5, TRAP as opcode 15, the
// same time slice, protection check and services as the reference code.
import { SIM2 } from './flows5.js'
import { loopChart } from './flows7.js'

const { pass1, pass2For, tokens, step2, boot } = SIM2
const p2 = pass2For(2)

/** The program's words, with TRAP n as 15 × 256 + n. */
function osWords(text) {
  const table = pass1(text), out = []
  for (const line of text.split('\n')) {
    let t = tokens(line)
    if (t.length && t[0].endsWith(':')) t = t.slice(1)
    if (!t.length) continue
    if (t[0].toUpperCase() === 'TRAP') out.push(15 * 256 + Number(t[1] ?? 0))
    else out.push(p2(t, table).word)
  }
  return out
}
const proc = (name, text) => ({ name, cpu: boot(osWords(text)), limit: 32, out: [], steps: 0, fault: null })
const trapOf = cpu => (cpu.mem[cpu.pc] >> 8 === 15 ? cpu.mem[cpu.pc] & 255 : null)
const NAMES = ['HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'LOADI', 'LOADX', 'STOREX', 'JNEG', 'PUSH', 'POP', 'CALL', 'RET', 'TRAP']
const instr = cpu => { const w = cpu.mem[cpu.pc], op = NAMES[w >> 8]; return ['HALT', 'PUSH', 'POP', 'RET'].includes(op) ? op : `${op} ${w & 255}` }

/** touches, as in lesson 6.4. */
function touches(cpu) {
  const w = cpu.mem[cpu.pc], op = NAMES[w >> 8], arg = w & 255
  if (['LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'JNEG'].includes(op)) return [arg]
  if (op === 'CALL') return [arg, (cpu.sp + 255) & 255]
  if (op === 'LOADX' || op === 'STOREX') return [arg, cpu.mem[arg] & 255]
  if (op === 'PUSH') return [(cpu.sp + 255) & 255]
  if (op === 'POP' || op === 'RET') return [cpu.sp]
  return []
}

/** One turn: runs like runUntilTrap / timeSlice / protectedSlice; reports why it ended. */
function turn(p, slice, protect) {
  let cpu = p.cpu, steps = 0
  const ran = []
  while (!cpu.halted && trapOf(cpu) === null && steps < slice) {
    const bad = protect ? touches(cpu).find(x => x >= p.limit) : undefined
    if (bad !== undefined) return { p: { ...p, cpu: { ...cpu, halted: true }, steps: p.steps + steps, fault: `address ${bad} is outside its ${p.limit} words` }, ran, why: 'fault', bad }
    ran.push(instr(cpu))
    cpu = step2(cpu).cpu
    steps += 1
  }
  const why = cpu.halted ? 'halt' : trapOf(cpu) !== null ? 'trap' : 'slice'
  return { p: { ...p, cpu, steps: p.steps + steps }, ran, why }
}
/** service, with print (1) and exit (2). */
function service(p) {
  const n = trapOf(p.cpu)
  if (n === null || p.cpu.halted) return { p, n }
  let q = p
  if (n === 1) q = { ...p, out: [...p.out, p.cpu.a] }
  if (n === 2) q = { ...p, cpu: { ...p.cpu, halted: true } }
  return { p: { ...q, cpu: { ...q.cpu, pc: (q.cpu.pc + 1) & 255 } }, n }
}
const WHY = { trap: 'it reached a TRAP', slice: 'its slice is used up: the timer interrupts', halt: 'it halted', fault: 'it faulted' }

const PA = 'LOADI 1\nSTORE x\nTRAP 0\nLOADI 2\nSTORE x\nHALT\nx: DATA 0'
const PB = 'LOADI 7\nTRAP 0\nLOADI 8\nHALT'
const COUNTER = 'loop: LOAD n\nJZ done\nTRAP 1\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 3\none: DATA 1'

const schedule = {
  ...loopChart('schedule(procs, run, rounds)', 'list = procs, order = []', 'another process\nthis round?', [
    { id: 'dead', text: 'has it halted?', diamond: true, exit: { id: 'skip', text: 'skip it', kind: 'data' } },
    { id: 'run', text: 'order gets its name\nrun(p): until it gives back', after: 'no' },
    { id: 'svc', text: 'service(p): handle a TRAP\nand step past it' },
  ], 'next round, until\nall have halted'),
  examples: [{ label: 'A and B (cooperative)', input: [['A', PA], ['B', PB]] }, { label: 'B and a spinner', input: [['B', PB], ['F', 'loop: JUMP loop']] }],
  trace(programs) {
    let list = programs.map(([n, t]) => proc(n, t))
    const order = []
    const frames = [{ at: 'init', via: null, vars: { procs: list.map(p => p.name).join(', ') }, say: 'Each process has its own saved registers, all starting at pc 0.' }]
    let via = 'a'
    for (let r = 0; r < 4 && !list.every(p => p.cpu.halted); r += 1) {
      for (let k = 0; k < list.length; k += 1) {
        const p = list[k]
        frames.push({ at: 'cond', via, vars: { round: r + 1, process: p.name }, say: `Round ${r + 1}: ${p.name}'s turn comes up.` })
        frames.push({ at: 'dead', via: 'y', vars: { halted: p.cpu.halted }, say: p.cpu.halted ? `${p.name} has halted.` : `${p.name} is still running.` })
        if (p.cpu.halted) { frames.push({ at: 'skip', via: 'x0', vars: {}, say: 'A halted process gets no more turns.' }); via = 'back'; continue }
        order.push(p.name)
        const t = turn(p, 200, false)
        frames.push({ at: 'run', via: 'e0', vars: { switched_in: `pc ${p.cpu.pc}, a ${p.cpu.a}`, ran: t.ran.length > 6 ? `${t.ran.slice(0, 3).join(', ')} … (${t.ran.length})` : t.ran.join(', ') || 'nothing', order: order.join(' ') }, say: t.ran.length >= 200 ? `${p.name} never yields: it keeps the processor for 200 instructions ("for ever") while the others wait.` : `${p.name} is switched in with its saved registers and runs ${t.ran.length} instruction${t.ran.length === 1 ? '' : 's'} until ${WHY[t.why]}.` })
        const s = service(t.p)
        list = list.map((q, j) => (j === k ? s.p : q))
        frames.push({ at: 'svc', via: 'e1', vars: { saved: `pc ${s.p.cpu.pc}, a ${s.p.cpu.a}` }, say: s.n === null ? 'No TRAP to handle. Its registers are saved for its next turn.' : `TRAP ${s.n}: ${s.n === 0 ? 'yield, nothing to do' : 'serviced'}; pc steps past it, and the registers are saved.` })
        via = 'back'
      }
    }
    frames.push({ at: 'done', via: 'n', vars: { order: order.join(' '), a: list.map(p => `${p.name}=${p.cpu.a}`).join(' ') }, say: list.every(p => p.cpu.halted) ? 'All have halted, each with its own registers.' : 'The rounds ran out with a process still running.' })
    return frames
  },
}

const timeSlice = {
  ...loopChart('timeSlice(slice)(proc)', 'cpu = proc.cpu\nsteps = 0 (the timer)', 'not halted, no TRAP,\nsteps < slice?', [
    { id: 'step', text: 'cpu = cpuStep2(cpu)\none instruction' },
    { id: 'tick', text: 'steps = steps + 1\nthe timer counts it' },
  ], 'return proc with\nthe new cpu, steps'),
  examples: [{ label: 'spinner, slice 3', input: ['loop: JUMP loop', 3] }, { label: '5 instructions, slice 3', input: ['LOADI 1\nLOADI 2\nLOADI 3\nLOADI 4\nHALT', 3] }, { label: 'TRAP first, slice 5', input: [PB, 5] }],
  trace([text, slice]) {
    const p = proc('P', text)
    const frames = [{ at: 'init', via: null, vars: { slice, pc: 0 }, say: `The timer is set to ${slice}.` }]
    const t = turn(p, slice, false)
    let cpu = p.cpu, via = 'a'
    t.ran.forEach((ins, i) => {
      frames.push({ at: 'cond', via, vars: { steps: i, pc: cpu.pc }, say: `${i} of ${slice} used; the next word isn't a TRAP.` })
      cpu = step2(cpu).cpu
      frames.push({ at: 'step', via: 'y', vars: { ran: ins, pc: cpu.pc, a: cpu.a }, say: `${ins} runs.` })
      frames.push({ at: 'tick', via: 'e0', vars: { steps: i + 1 }, say: `The timer has counted ${i + 1}.` })
      via = 'back'
    })
    frames.push({ at: 'cond', via, vars: { steps: t.ran.length }, say: `Stop: ${WHY[t.why]}.` })
    frames.push({ at: 'done', via: 'n', vars: { steps: t.ran.length, pc: t.p.cpu.pc }, say: t.why === 'slice' ? 'The kernel has the processor back, whatever the program wanted.' : 'The turn ended early, before the timer ran out.' })
    return frames
  },
}

const service_ = {
  title: 'service(proc)',
  width: 480, height: 400,
  blocks: {
    look: { kind: 'data', box: [110, 10, 260, 40], text: 'n = trapAt(cpu)' },
    q: { kind: 'check', diamond: [240, 100, 110, 26], text: 'n is null, or\nthe process halted?' },
    same: { kind: 'done', box: [372, 82, 104, 36], text: 'return proc\nunchanged' },
    entry: { kind: 'data', box: [110, 160, 260, 40], text: 'entry = SERVICES[n]\n(none: do nothing)' },
    call: { kind: 'data', box: [110, 230, 260, 40], text: 'done = entry(proc)' },
    past: { kind: 'data', box: [110, 300, 260, 40], text: 'pc = pc + 1\n(past the TRAP)' },
    done: { kind: 'done', box: [150, 360, 180, 34], text: 'return done, new pc' },
  },
  edges: {
    a: { points: [[240, 50], [240, 74]] },
    yes: { points: [[350, 100], [372, 100]], label: 'yes', at: [352, 92] },
    no: { points: [[240, 126], [240, 160]], label: 'no', at: [248, 144] },
    b: { points: [[240, 200], [240, 230]] },
    c: { points: [[240, 270], [240, 300]] },
    d: { points: [[240, 340], [240, 360]] },
  },
  examples: [{ label: 'TRAP 1 with a = 7', input: 'LOADI 7\nTRAP 1\nHALT' }, { label: 'TRAP 2', input: 'TRAP 2\nHALT' }, { label: 'TRAP 9 (no such)', input: 'TRAP 9\nHALT' }, { label: 'not at a TRAP', input: 'HALT' }],
  trace(text) {
    const t = turn(proc('P', text), 200, false), p = t.p, n = trapOf(p.cpu)
    const frames = [{ at: 'look', via: null, vars: { pc: p.cpu.pc, word: p.cpu.mem[p.cpu.pc], n: n ?? 'null' }, say: n === null ? 'The process stopped without a TRAP.' : `The next word, ${p.cpu.mem[p.cpu.pc]}, is 15 × 256 + ${n}: TRAP ${n}.` }]
    frames.push({ at: 'q', via: 'a', vars: { halted: p.cpu.halted }, say: n === null || p.cpu.halted ? 'Nothing for the kernel to do.' : 'A request.' })
    if (n === null || p.cpu.halted) { frames.push({ at: 'same', via: 'yes', vars: {}, say: 'Returned as it was.' }); return frames }
    frames.push({ at: 'entry', via: 'no', vars: { entry: n === 0 ? 'yield' : n === 1 ? 'print' : n === 2 ? 'exit' : 'none' }, say: n > 2 ? `SERVICES has no entry ${n}: the kernel does nothing.` : `SERVICES[${n}] is ${['yield', 'print', 'exit'][n]}.` })
    const s = service(p)
    frames.push({ at: 'call', via: 'b', vars: { out: JSON.stringify(s.p.out), halted: s.p.cpu.halted }, say: n === 1 ? `a (${p.cpu.a}) goes to the process's own output.` : n === 2 ? 'The process is stopped.' : 'Nothing changes.' })
    frames.push({ at: 'past', via: 'c', vars: { pc: s.p.cpu.pc }, say: `pc moves from ${p.cpu.pc} to ${s.p.cpu.pc}, so the TRAP isn't served twice.` })
    frames.push({ at: 'done', via: 'd', vars: {}, say: 'Back to the kernel loop.' })
    return frames
  },
}

const protect = {
  ...loopChart('protectedSlice(slice)(proc)', 'cpu = proc.cpu\nsteps = 0', 'not halted, no TRAP,\nsteps < slice?', [
    { id: 'touch', text: 'addrs = touches(cpu)\nbefore it runs' },
    { id: 'bad', text: 'an addr ≥ limit?', diamond: true, exit: { id: 'fault', text: 'halt: fault', kind: 'refuse' } },
    { id: 'step', text: 'cpuStep2(cpu)\nsteps = steps + 1', after: 'no' },
  ], 'return proc'),
  examples: [{ label: 'STORE 200', input: 'LOADI 9\nSTORE 200\nHALT' }, { label: 'STORE 20', input: 'LOADI 9\nSTORE 20\nHALT' }, { label: 'pointer to 99', input: 'LOADX p\nHALT\np: DATA 99' }],
  trace(text) {
    const p = proc('P', text)
    const frames = [{ at: 'init', via: null, vars: { limit: p.limit }, say: `This process may use addresses 0 to ${p.limit - 1}.` }]
    let cpu = p.cpu, via = 'a', steps = 0
    while (true) {
      const go = !cpu.halted && trapOf(cpu) === null && steps < 10
      frames.push({ at: 'cond', via, vars: { pc: cpu.pc, steps }, say: go ? `Next: ${instr(cpu)}.` : cpu.halted ? 'Halted.' : 'Slice over.' })
      if (!go) break
      const addrs = touches(cpu), bad = addrs.find(x => x >= p.limit)
      frames.push({ at: 'touch', via: 'y', vars: { instruction: instr(cpu), addrs: addrs.join(', ') || 'none' }, say: addrs.length ? `${instr(cpu)} will use ${addrs.join(' and ')}.` : `${instr(cpu)} uses no memory address.` })
      frames.push({ at: 'bad', via: 'e0', vars: { limit: p.limit }, say: bad !== undefined ? `${bad} ≥ ${p.limit}: outside.` : 'All inside.' })
      if (bad !== undefined) { frames.push({ at: 'fault', via: 'x1', vars: { fault: `address ${bad} is outside its ${p.limit} words`, [`word ${bad}`]: cpu.mem[bad] }, say: `The instruction never runs: word ${bad} is untouched, and the process stops.` }); return frames }
      cpu = step2(cpu).cpu
      steps += 1
      frames.push({ at: 'step', via: 'e1', vars: { pc: cpu.pc, a: cpu.a, steps }, say: 'Safe, so it runs.' })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { steps }, say: 'Every access was inside: no fault.' })
    return frames
  },
}

/** The predict scenario's disk: a (6), b (3), delete a, c (9). */
function diskAfter() {
  const blocks = Array.from({ length: 16 }, () => []), free = Array(16).fill(true), dir = {}
  const write = (name, data) => {
    const picked = []
    for (let k = 0; k < 16 && picked.length < Math.ceil(data.length / 4); k++) if (free[k]) picked.push(k)
    picked.forEach((k, i) => { free[k] = false; blocks[k] = data.slice(i * 4, i * 4 + 4) })
    dir[name] = picked
  }
  write('a', [1, 2, 3, 4, 5, 6]); write('b', [7, 8, 9])
  for (const k of dir.a) free[k] = true
  delete dir.a
  write('c', [10, 11, 12, 13, 14, 15, 16, 17, 18])
  return { blocks, dir }
}
const readFile = {
  ...loopChart('readFile(disk, name)', 'list = disk.dir[name]\n(no entry: return null)', 'another block\nin the list?', [
    { id: 'fetch', text: 'read block k\nfrom the disk' },
    { id: 'join', text: 'data gets its numbers' },
  ], 'return data'),
  examples: [{ label: 'c (scattered)', input: 'c' }, { label: 'b', input: 'b' }, { label: 'a (deleted)', input: 'a' }],
  trace(name) {
    const disk = diskAfter(), list = disk.dir[name]
    if (!list) return [{ at: 'init', via: null, vars: { directory: Object.keys(disk.dir).join(', '), [name]: 'no entry' }, say: `"${name}" isn't in the directory.` }, { at: 'done', via: null, vars: { result: 'null' }, say: 'readFile returns null at once. The old blocks may still hold the data, but nothing names them any more.' }]
    const frames = [{ at: 'init', via: null, vars: { [name]: `blocks ${list.join(', ')}` }, say: `The directory says "${name}" lives in blocks ${list.join(', ')}, in that order.` }]
    const data = []
    let via = 'a'
    for (const k of list) {
      frames.push({ at: 'cond', via, vars: { k }, say: `Next: block ${k}.` })
      frames.push({ at: 'fetch', via: 'y', vars: { [`block ${k}`]: JSON.stringify(disk.blocks[k]) }, say: `The disk reads all of block ${k} at once.` })
      data.push(...disk.blocks[k])
      frames.push({ at: 'join', via: 'e0', vars: { data: JSON.stringify(data) }, say: 'Its numbers go on the end.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'No blocks left.' })
    frames.push({ at: 'done', via: 'n', vars: { data: JSON.stringify(data) }, say: 'The file in order, though its blocks were scattered.' })
    return frames
  },
}

const runAll = {
  title: 'runAll(programs, slice, rounds)',
  width: 480, height: 236,
  blocks: {
    make: { kind: 'data', box: [90, 10, 300, 44], text: 'procs = each program as\nmakeProc(name, text, 32)' },
    sched: { kind: 'check', box: [90, 90, 300, 54], text: 'schedule(procs,\nprotectedSlice(slice), rounds)' },
    report: { kind: 'done', box: [90, 180, 300, 44], text: 'for each: name, out,\nfault, halted' },
  },
  edges: {
    a: { points: [[240, 54], [240, 90]] },
    turn: { points: [[390, 105], [440, 105], [440, 130], [390, 130]], label: 'a turn', at: [400, 98] },
    b: { points: [[240, 144], [240, 180]] },
  },
  examples: [{ label: 'counter, spinner, counter', input: 'loop: JUMP loop' }, { label: 'counter, vandal, counter', input: 'loop: STORE 200\nJUMP loop' }],
  trace(hostile) {
    let list = [proc('C', COUNTER), proc('H', hostile), proc('D', COUNTER)]
    const frames = [{ at: 'make', via: null, vars: { procs: 'C, H, D', limit: 32 }, say: 'Three processes, 32 words each. H is hostile.' }]
    let via = 'a'
    for (let r = 0; r < 12 && !list.every(p => p.cpu.halted || p.name === 'H'); r += 1) {
      list = list.map(p => {
        if (p.cpu.halted) return p
        const t = turn(p, 4, true), s = service(t.p)
        frames.push({ at: 'sched', via, vars: { round: r + 1, turn: p.name, ran: t.ran.join(', ') || 'nothing', out: JSON.stringify(s.p.out) }, say: t.why === 'fault' ? `${p.name}: ${t.p.fault}. Stopped before the write.` : `${p.name} runs until ${WHY[t.why]}${s.n === 1 ? `, and prints ${t.p.cpu.a}` : ''}.` })
        via = 'turn'
        return s.p
      })
    }
    frames.push({ at: 'report', via: 'b', vars: { C: JSON.stringify(list[0].out), H: list[1].fault ?? 'still spinning', D: JSON.stringify(list[2].out) }, say: 'Both counters printed 3, 2, 1, exactly as alone. The hostile program only harmed itself.' })
    return frames
  },
}

export const FLOWS8 = { schedule, timeSlice, service: service_, protect, readFile, runAll }
