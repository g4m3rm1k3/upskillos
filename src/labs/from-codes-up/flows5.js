// Flow charts for stage 3's second half (the bigger machine), in the form described in flows.js.

const OPS1 = ['HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'LOADI']
const OPS2 = [...OPS1, 'LOADX', 'STOREX', 'JNEG', 'PUSH', 'POP', 'CALL', 'RET']
const NO_ARG = ['HALT', 'PUSH', 'POP', 'RET']
const b12 = w => w.toString(2).padStart(12, '0').replace(/^(....)/, '$1 ')
const tokens = line => line.split(';')[0].split(' ').filter(w => w !== '')
const num = text => (/^[0-9]+$/.test(text) ? Number(text) : null)

/** A small two-pass assembler for either machine, to drive the traces. */
function pass1(text) {
  const table = {}
  let address = 0
  for (const line of text.split('\n')) {
    let t = tokens(line)
    if (t.length && t[0].endsWith(':')) { table[t[0].slice(0, -1)] = address; t = t.slice(1) }
    if (t.length) address += 1
  }
  return table
}
function pass2For(machine) {
  const ops = machine === 1 ? OPS1 : OPS2, shift = machine === 1 ? 16 : 256, max = machine === 1 ? 15 : 255
  return (t, table) => {
    const name = t[0].toUpperCase()
    const arg = num(t[1] ?? '') ?? table[t[1]] ?? null
    if (name === 'DATA') return { word: arg ?? 0 }
    const op = ops.indexOf(name)
    if (op === -1) return { error: `no instruction called ${t[0]}` }
    if (op === 0 || (machine === 2 && NO_ARG.includes(name))) return { word: op * shift }
    if (arg === null) return { error: `${t[0]} needs a number or label` }
    if (arg > max) return { error: `${arg} doesn't fit in ${machine === 1 ? 4 : 8} bits` }
    return { word: op * shift + arg }
  }
}
function words2(text) {
  const table = pass1(text), p2 = pass2For(2), out = []
  for (const line of text.split('\n')) {
    let t = tokens(line)
    if (t.length && t[0].endsWith(':')) t = t.slice(1)
    if (t.length) out.push(p2(t, table).word)
  }
  return out
}
/** One instruction of the second machine; returns the new state. */
function step2(cpu) {
  const word = cpu.mem[cpu.pc], op = OPS2[word >> 8], arg = word & 255
  const c = { ...cpu, mem: [...cpu.mem], pc: (cpu.pc + 1) & 255 }
  const push = v => { c.sp = (c.sp + 255) & 255; c.mem[c.sp] = v }
  const pop = () => { const v = c.mem[c.sp]; c.sp = (c.sp + 1) & 255; return v }
  if (op === 'HALT' || op === undefined) c.halted = true
  if (op === 'LOAD') c.a = c.mem[arg]
  if (op === 'STORE') c.mem[arg] = c.a
  if (op === 'ADD') c.a = (c.a + c.mem[arg]) & 4095
  if (op === 'SUB') c.a = (c.a - c.mem[arg] + 4096) & 4095
  if (op === 'JUMP') c.pc = arg
  if (op === 'JZ' && c.a === 0) c.pc = arg
  if (op === 'LOADI') c.a = arg
  if (op === 'LOADX') c.a = c.mem[c.mem[arg] & 255]
  if (op === 'STOREX') c.mem[c.mem[arg] & 255] = c.a
  if (op === 'JNEG' && c.a >= 2048) c.pc = arg
  if (op === 'PUSH') push(c.a)
  if (op === 'POP') c.a = pop()
  if (op === 'CALL') { push(c.pc); c.pc = arg }
  if (op === 'RET') c.pc = pop()
  return { cpu: c, op, arg, word }
}
const boot = words => ({ pc: 0, a: 0, sp: 0, mem: Array.from({ length: 256 }, (_, i) => words[i] ?? 0), halted: false })
const stackOf = cpu => (cpu.sp === 0 ? 'empty' : cpu.mem.slice(cpu.sp).map((v, i) => `${cpu.sp + i}:${v}`).join(' '))

const cpuStep2 = {
  title: 'cpuStep2(cpu)',
  width: 480, height: 370,
  blocks: {
    halt: { kind: 'check', diamond: [240, 30, 90, 22], text: 'halted?' },
    same: { kind: 'done', box: [370, 12, 100, 36], text: 'return cpu' },
    fetch: { kind: 'data', box: [110, 75, 260, 36], text: 'FETCH: read2(mem, pc)' },
    decode: { kind: 'data', box: [110, 135, 260, 36], text: 'DECODE: op, arg = decode2(word)' },
    pc: { kind: 'data', box: [110, 195, 260, 36], text: 'pc = pc + 1 (8 bits)' },
    look: { kind: 'check', diamond: [240, 282, 110, 28], text: 'run = EXEC2[op]\nis there one?' },
    illegal: { kind: 'refuse', box: [10, 322, 150, 36], text: 'illegal: halt' },
    run: { kind: 'done', box: [320, 322, 150, 36], text: 'run(next, arg)' },
  },
  edges: {
    hy: { points: [[330, 30], [370, 30]], label: 'yes', at: [336, 22] },
    hn: { points: [[240, 52], [240, 75]], label: 'no', at: [248, 68] },
    d: { points: [[240, 111], [240, 135]] },
    p: { points: [[240, 171], [240, 195]] },
    e: { points: [[240, 231], [240, 254]] },
    ly: { points: [[350, 282], [395, 282], [395, 322]], label: 'yes', at: [356, 274] },
    ln: { points: [[130, 282], [85, 282], [85, 322]], label: 'no', at: [104, 274] },
  },
  examples: [
    { label: 'add 1000 + 2000', input: [[456, 969, 714, 0], { 200: 1000, 201: 2000 }] },
    { label: 'an illegal word', input: [[7 * 256 + 5, 3840], {}] },
  ],
  trace([words, data]) {
    let cpu = boot(words)
    for (const [k, v] of Object.entries(data)) cpu.mem[k] = v
    const frames = []
    for (let n = 0; n < 6; n += 1) {
      frames.push({ at: 'halt', via: n === 0 ? null : 'ly', vars: { pc: cpu.pc, a: cpu.a }, say: n === 0 ? 'The machine powers on: pc 0, a 0.' : 'Next instruction.' })
      const s = step2(cpu)
      frames.push({ at: 'fetch', via: 'hn', vars: { pc: cpu.pc, word: `${s.word} (${b12(s.word)})` }, say: `Address ${cpu.pc} goes through 8 wires to the decoder; word ${cpu.pc} comes out: ${s.word}.` })
      frames.push({ at: 'decode', via: 'd', vars: { op: s.op ?? 'undefined', arg: s.arg }, say: `Top 4 bits ${s.word >> 8}${s.op ? ` = ${s.op}` : ': no name'}; low 8 bits ${s.arg}.` })
      frames.push({ at: 'pc', via: 'p', vars: { pc: (cpu.pc + 1) & 255 }, say: 'pc moves on before the instruction runs, so a jump can overwrite it.' })
      frames.push({ at: 'look', via: 'e', vars: { op: s.op ?? 'undefined' }, say: s.op ? `EXEC2 has an entry under "${s.op}".` : 'Nothing in the table under that name.' })
      cpu = s.cpu
      if (!s.op) { frames.push({ at: 'illegal', via: 'ln', vars: { halted: 'true' }, say: 'An illegal instruction: the machine stops rather than guess.' }); break }
      frames.push({ at: 'run', via: 'ly', vars: { a: cpu.a, pc: cpu.pc, ...(s.op === 'STORE' ? { [`mem[${s.arg}]`]: cpu.mem[s.arg] } : {}) }, say: s.op === 'HALT' ? 'HALT\'s entry sets halted.' : `${s.op} ${s.arg} runs: a = ${cpu.a}, pc = ${cpu.pc}.` })
      if (cpu.halted) { frames.push({ at: 'halt', via: 'ly', vars: { halted: 'true' }, say: 'Halted: further steps change nothing.' }, { at: 'same', via: 'hy', vars: {}, say: 'Done.' }); break }
    }
    return frames
  },
}

const assembleFor = {
  title: 'assembleFor(text, pass2)',
  width: 500, height: 380,
  blocks: {
    sym: { kind: 'data', box: [130, 10, 240, 40], text: 'table = symbols(text)\n(pass 1: any machine)' },
    more: { kind: 'check', diamond: [250, 95, 85, 22], text: 'another line?' },
    done: { kind: 'done', box: [380, 77, 110, 36], text: 'return\n{ words }' },
    strip: { kind: 'data', box: [130, 140, 240, 32], text: 't = tokens, label dropped' },
    call: { kind: 'data', box: [130, 195, 240, 40], text: 'r = pass2(t, table)\nwhichever pass 2 was given' },
    err: { kind: 'check', diamond: [250, 282, 70, 22], text: 'r.error?' },
    fail: { kind: 'refuse', box: [380, 264, 110, 36], text: 'return\n{ error, line }' },
    push: { kind: 'data', box: [130, 330, 240, 32], text: 'words.push(r.word)' },
  },
  edges: {
    a: { points: [[250, 50], [250, 73]] },
    mn: { points: [[335, 95], [380, 95]], label: 'no', at: [340, 87] },
    my: { points: [[250, 117], [250, 140]], label: 'yes', at: [258, 132] },
    s: { points: [[250, 172], [250, 195]] },
    c: { points: [[250, 235], [250, 260]] },
    ey: { points: [[320, 282], [380, 282]], label: 'yes', at: [326, 274] },
    en: { points: [[250, 304], [250, 330]], label: 'no', at: [258, 322] },
    back: { points: [[130, 346], [60, 346], [60, 95], [165, 95]], label: 'next', at: [64, 220] },
  },
  examples: [
    { label: 'first machine', input: ['LOAD x\nADD x\nHALT\nx: DATA 9', 1] },
    { label: 'second machine', input: ['LOAD x\nADD x\nHALT\nx: DATA 9', 2] },
    { label: 'LOAD 100, first', input: ['LOAD 100\nHALT', 1] },
  ],
  trace([text, machine]) {
    const table = pass1(text), p2 = pass2For(machine), words = []
    const name = machine === 1 ? 'assembleWith' : 'assembleWith2'
    const frames = [{ at: 'sym', via: null, vars: { pass2: name, table: JSON.stringify(table).replace(/"/g, '') }, say: `Pass 1 is the same for every machine. pass2 holds ${name}.` }]
    let via = 'a'
    const lines = text.split('\n')
    for (let i = 0; i < lines.length; i += 1) {
      let t = tokens(lines[i])
      if (t.length && t[0].endsWith(':')) t = t.slice(1)
      if (!t.length) continue
      frames.push({ at: 'more', via, vars: { line: `${i + 1}: ${lines[i]}` }, say: `Line ${i + 1}.` })
      frames.push({ at: 'strip', via: 'my', vars: { t: JSON.stringify(t) }, say: 'Tokens, without the label.' })
      const r = p2(t, table)
      frames.push({ at: 'call', via: 's', vars: { pass2: name, r: JSON.stringify(r) }, say: r.error ? `${name} refuses: ${r.error}.` : `${name} makes ${r.word}${machine === 1 ? ` (opcode × 16 + arg)` : ` (opcode × 256 + arg)`}.` })
      frames.push({ at: 'err', via: 'c', vars: {}, say: r.error ? 'An error.' : 'No error.' })
      if (r.error) { frames.push({ at: 'fail', via: 'ey', vars: { error: r.error, line: i + 1 }, say: 'The other machine might accept this line; this one can\'t.' }); return frames }
      words.push(r.word)
      frames.push({ at: 'push', via: 'en', vars: { words: JSON.stringify(words) }, say: `Word ${words.length - 1}.` })
      via = 'back'
    }
    frames.push({ at: 'more', via, vars: {}, say: 'No lines left.' })
    frames.push({ at: 'done', via: 'mn', vars: { words: JSON.stringify(words) }, say: `${words.length} words for the ${machine === 1 ? 'first' : 'second'} machine.` })
    return frames
  },
}

const loadx = {
  title: 'EXEC2.LOADX(cpu, p)',
  width: 440, height: 300,
  blocks: {
    dec: { kind: 'data', box: [90, 10, 260, 36], text: 'decoded: LOADX p' },
    r1: { kind: 'data', box: [90, 80, 260, 40], text: 'address = read2(mem, p)\nfirst read: the pointer' },
    port: { kind: 'check', box: [90, 155, 260, 40], text: 'only the low 8 bits reach\nthe 8-wire address port' },
    r2: { kind: 'done', box: [90, 230, 260, 40], text: 'a = read2(mem, address)\nsecond read: the value' },
  },
  edges: {
    a: { points: [[220, 46], [220, 80]] },
    b: { points: [[220, 120], [220, 155]] },
    c: { points: [[220, 195], [220, 230]] },
  },
  examples: [
    { label: 'p → 40 → 7', input: [20, 40, 7] },
    { label: 'pointer 300', input: [30, 300, 5] },
  ],
  trace([p, ptr, val]) {
    const address = ptr & 255
    return [
      { at: 'dec', via: null, vars: { p, [`mem[${p}]`]: ptr, [`mem[${address}]`]: val }, say: `LOADX ${p}: word ${p} holds ${ptr}.` },
      { at: 'r1', via: 'a', vars: { address: ptr }, say: `First trip to memory: word ${p} is ${ptr}. LOAD ${p} would stop here, with a = ${ptr}.` },
      { at: 'port', via: 'b', vars: { bits: b12(ptr), address }, say: ptr > 255 ? `${ptr} is ${b12(ptr)}: the top 4 bits have no wire to go to. The address is ${address}.` : `${ptr} fits in 8 bits: the address is ${address}.` },
      { at: 'r2', via: 'c', vars: { a: val }, say: `Second trip: word ${address} is ${val}. a = ${val}.` },
    ]
  },
}

const largest = {
  title: 'the largest of a list',
  width: 480, height: 400,
  blocks: {
    init: { kind: 'data', box: [120, 10, 240, 40], text: 'out = the first item\nLOADX p, STORE out' },
    more: { kind: 'check', diamond: [240, 95, 90, 26], text: 'left is 0?\n(JZ done)' },
    stop: { kind: 'done', box: [380, 77, 90, 36], text: 'HALT' },
    sub: { kind: 'data', box: [120, 145, 240, 40], text: 'a = item − out\nLOADX p, SUB out' },
    neg: { kind: 'check', diamond: [240, 235, 90, 26], text: 'a negative?\n(JNEG skip)' },
    upd: { kind: 'data', box: [120, 285, 240, 32], text: 'out = item' },
    next: { kind: 'data', box: [120, 340, 240, 40], text: 'skip: p = p + 1\nleft = left − 1' },
  },
  edges: {
    a: { points: [[240, 50], [240, 69]] },
    my: { points: [[330, 95], [380, 95]], label: 'yes', at: [336, 87] },
    mn: { points: [[240, 121], [240, 145]], label: 'no', at: [248, 138] },
    s: { points: [[240, 185], [240, 209]] },
    nn: { points: [[240, 261], [240, 285]], label: 'no', at: [248, 278] },
    ny: { points: [[150, 235], [90, 235], [90, 352], [120, 352]], label: 'yes', at: [96, 228] },
    u: { points: [[240, 317], [240, 340]] },
    back: { points: [[120, 372], [40, 372], [40, 95], [150, 95]], label: 'JUMP loop', at: [44, 160] },
  },
  examples: [
    { label: '[3, 9, 4]', input: [3, 9, 4] },
    { label: '[12, 3, 12]', input: [12, 3, 12] },
  ],
  trace(list) {
    let out = list[0], via = 'a'
    const frames = [{ at: 'init', via: null, vars: { list: JSON.stringify(list), out }, say: `p points at the first item, ${out}: the best so far.` }]
    for (let k = 0; k <= list.length; k += 1) {
      const left = list.length - k
      frames.push({ at: 'more', via, vars: { left, out }, say: left ? `${left} item${left === 1 ? '' : 's'} left.` : 'None left.' })
      if (!left) break
      const item = list[k], diff = item - out
      frames.push({ at: 'sub', via: 'mn', vars: { item, a: diff < 0 ? `${diff} (${b12(diff + 4096)})` : `${diff} (${b12(diff)})` }, say: `${item} − ${out} = ${diff}.` })
      frames.push({ at: 'neg', via: 's', vars: { topBit: diff < 0 ? 1 : 0 }, say: diff < 0 ? 'Top bit 1: negative. This item is smaller.' : 'Top bit 0: not negative. This item is at least as big.' })
      if (diff < 0) frames.push({ at: 'next', via: 'ny', vars: { out }, say: 'JNEG jumps to skip: out stays.' })
      else {
        out = item
        frames.push({ at: 'upd', via: 'nn', vars: { out }, say: `${item} is the new best.` })
        frames.push({ at: 'next', via: 'u', vars: { out }, say: 'On to the next item.' })
      }
      via = 'back'
    }
    frames.push({ at: 'stop', via: 'my', vars: { out }, say: `The largest is ${out}.` })
    return frames
  },
}

const NESTED = '       CALL outer\n       STORE out\n       HALT\nouter: CALL inner\n       ADD one\n       RET\ninner: LOADI 40\n       RET\none:   DATA 1\nout:   DATA 0'
const DOUBLE = '        LOAD x\n        CALL double\n        STORE out\n        CALL double\n        STORE out\n        HALT\ndouble: STORE tmp\n        ADD tmp\n        RET\ntmp:    DATA 0\nx:      DATA 5\nout:    DATA 0'

const callRet = {
  title: 'CALL and RET',
  width: 480, height: 340,
  blocks: {
    call: { kind: 'data', box: [120, 10, 240, 40], text: 'CALL: push pc\nsp = sp − 1, mem[sp] = pc' },
    jump: { kind: 'data', box: [120, 80, 240, 32], text: 'pc = the subroutine' },
    body: { kind: 'check', box: [120, 145, 240, 40], text: 'run instructions\n(maybe another CALL)' },
    ret: { kind: 'data', box: [120, 215, 240, 40], text: 'RET: pc = pop\nmem[sp], then sp = sp + 1' },
    cont: { kind: 'done', box: [120, 290, 240, 32], text: 'back just after the CALL' },
  },
  edges: {
    a: { points: [[240, 50], [240, 80]] },
    b: { points: [[240, 112], [240, 145]] },
    c: { points: [[240, 185], [240, 215]] },
    d: { points: [[240, 255], [240, 290]] },
    nest: { points: [[120, 165], [60, 165], [60, 30], [120, 30]], label: 'CALL', at: [64, 100] },
    back: { points: [[360, 306], [420, 306], [420, 165], [360, 165]], label: 'caller goes on', at: [366, 240] },
  },
  examples: [
    { label: 'a call in a call', input: NESTED },
    { label: 'double, twice', input: DOUBLE },
  ],
  trace(text) {
    let cpu = boot(words2(text)), prev = null
    const frames = []
    for (let n = 0; n < 40 && !cpu.halted; n += 1) {
      const pc = cpu.pc
      const s = step2(cpu)
      cpu = s.cpu
      const into = prev === 'jump' ? 'b' : prev === 'cont' ? 'back' : null
      const vars = { pc: `${pc} → ${cpu.pc}`, sp: cpu.sp, stack: stackOf(cpu) }
      if (s.op === 'CALL') {
        frames.push({ at: 'call', via: prev === null ? null : [into, 'nest'].filter(Boolean), vars, say: `CALL ${s.arg} at ${pc}: pc is already ${pc + 1}, so ${pc + 1} goes on the stack at word ${cpu.sp}.` })
        frames.push({ at: 'jump', via: 'a', vars, say: `pc = ${s.arg}. The stack now holds ${(256 - cpu.sp) % 256} return address${cpu.sp === 255 ? '' : 'es'}.` })
        prev = 'jump'
      } else if (s.op === 'RET') {
        frames.push({ at: 'ret', via: [into, 'c'].filter(Boolean), vars, say: `RET: the newest saved address, ${cpu.pc}, comes off the stack.` })
        frames.push({ at: 'cont', via: 'd', vars, say: `Back at ${cpu.pc}, just after the CALL that came here. Stack: ${stackOf(cpu)}.` })
        prev = 'cont'
      } else {
        frames.push({ at: 'body', via: into, vars: { ...vars, a: cpu.a }, say: s.op === 'HALT' ? `HALT. sp is ${cpu.sp}: every CALL was matched by a RET.` : `${s.op}${NO_ARG.includes(s.op) ? '' : ' ' + s.arg}: a = ${cpu.a}.` })
        prev = 'body'
      }
    }
    return frames
  },
}

export const FLOWS5 = { cpuStep2, assembleFor, loadx, largest, callRet }
export const PROGRAMS2 = { NESTED, DOUBLE }
export const SIM2 = { pass1, pass2For, tokens, step2, boot, OPS2 }
