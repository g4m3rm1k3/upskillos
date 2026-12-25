// Flow charts for the processor half of stage 2, in the form described in flows.js.

const bitsOf = (v, w) => Array.from({ length: w }, (_, i) => (v >> (w - 1 - i)) & 1)
const str = (v, w) => bitsOf(v, w).join('')
const OPS = ['HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'LOADI']

const nextCount = {
  title: 'nextCount(value, width, ctl)',
  width: 460, height: 330,
  blocks: {
    plus: { kind: 'data', box: [110, 10, 240, 40], text: 'plusOne = value + 1\n(the adder, 1.9)' },
    load: { kind: 'check', diamond: [230, 105, 110, 30], text: 'load mux:\nload live?' },
    data: { kind: 'data', box: [20, 150, 160, 36], text: 'loaded = data' },
    keep: { kind: 'data', box: [280, 150, 160, 36], text: 'loaded = plusOne' },
    reset: { kind: 'check', diamond: [230, 235, 110, 30], text: 'reset mux:\nreset live?' },
    zero: { kind: 'done', box: [20, 280, 160, 36], text: 'return 0' },
    out: { kind: 'done', box: [280, 280, 160, 36], text: 'return loaded' },
  },
  edges: {
    a: { points: [[230, 50], [230, 75]] },
    l: { points: [[120, 105], [100, 105], [100, 150]], label: 'yes', at: [72, 128] },
    k: { points: [[340, 105], [360, 105], [360, 150]], label: 'no', at: [368, 128] },
    ld: { points: [[100, 186], [100, 205], [230, 205]] },
    kd: { points: [[360, 186], [360, 205], [230, 205]] },
    z: { points: [[120, 235], [100, 235], [100, 280]], label: 'yes', at: [72, 258] },
    o: { points: [[340, 235], [360, 235], [360, 280]], label: 'no', at: [368, 258] },
  },
  examples: [
    { label: '5, no control', input: [5, 4, {}] },
    { label: '5, load 9', input: [5, 4, { load: true, data: 9 }] },
    { label: '15, wraps', input: [15, 4, {}] },
    { label: 'reset and load', input: [5, 4, { reset: true, load: true, data: 9 }] },
  ],
  trace([value, width, ctl]) {
    const plus = (value + 1) % 2 ** width
    const loaded = ctl.load ? ctl.data : plus
    const frames = [{ at: 'plus', via: null, vars: { value: `${value} (${str(value, width)})`, plusOne: `${plus} (${str(plus, width)})` }, say: plus === 0 ? `${value} + 1 needs a ${width + 1}th bit: it wraps to 0.` : `The adder always offers ${plus}.` }]
    frames.push({ at: 'load', via: 'a', vars: { load: String(!!ctl.load), data: ctl.data ?? 0 }, say: `The load mux: each bit is AND(load, data bit) OR AND(NOT load, plusOne bit). load is ${ctl.load ? 'live' : 'dead'}.` })
    frames.push(ctl.load ? { at: 'data', via: 'l', vars: { loaded }, say: `The data, ${ctl.data}, gets through; plusOne's ANDs are all dead.` } : { at: 'keep', via: 'k', vars: { loaded }, say: 'plusOne gets through; the data\'s ANDs are all dead.' })
    frames.push({ at: 'reset', via: ctl.load ? 'ld' : 'kd', vars: { reset: String(!!ctl.reset), loaded }, say: `The reset mux chooses between 0 and ${loaded}. reset is ${ctl.reset ? 'live' : 'dead'}.` })
    frames.push(ctl.reset ? { at: 'zero', via: 'z', vars: { result: 0 }, say: 'Reset wins: the register takes 0 at the edge.' } : { at: 'out', via: 'o', vars: { result: loaded }, say: `The register takes ${loaded} at the edge.` })
    return frames
  },
}

const select = {
  title: 'select(lines, words, width)',
  width: 460, height: 300,
  blocks: {
    start: { kind: 'data', box: [110, 10, 240, 36], text: 'out = all bits dead' },
    more: { kind: 'check', diamond: [230, 100, 95, 30], text: 'another word?' },
    and: { kind: 'check', diamond: [230, 175, 120, 32], text: 'AND each bit with\nthis word\'s line' },
    or: { kind: 'data', box: [110, 235, 240, 40], text: 'out = out OR\n(those ANDed bits)' },
    ret: { kind: 'done', box: [350, 82, 100, 36], text: 'return out' },
  },
  edges: {
    in: { points: [[230, 46], [230, 70]] },
    yes: { points: [[230, 130], [230, 143]], label: 'yes', at: [240, 140] },
    o: { points: [[230, 207], [230, 235]] },
    again: { points: [[110, 255], [40, 255], [40, 100], [135, 100]], label: 'again', at: [46, 180] },
    no: { points: [[325, 100], [350, 100]], label: 'no', at: [326, 91] },
  },
  examples: [
    { label: 'read address 2', input: [[5, 6, 7, 8], 2] },
    { label: 'read address 0', input: [[9, 3, 12, 1], 0] },
  ],
  trace([words, address]) {
    let out = 0
    const frames = [{ at: 'start', via: null, vars: { words: JSON.stringify(words), address, out: '0000' }, say: `The decoder has lit line ${address} and no other.` }]
    let via = 'in'
    words.forEach((w, k) => {
      const lit = k === address
      frames.push({ at: 'more', via, vars: { k, word: `${w} (${str(w, 4)})`, line: lit ? 'lit' : 'dead' }, say: `Word ${k}: ${w}. Its line is ${lit ? 'lit' : 'dead'}.` })
      const anded = lit ? w : 0
      frames.push({ at: 'and', via: 'yes', vars: { k, anded: str(anded, 4) }, say: lit ? 'AND with a live line: every bit passes unchanged.' : 'AND with a dead line: every bit comes out dead.' })
      out |= anded
      frames.push({ at: 'or', via: 'o', vars: { out: str(out, 4) }, say: lit ? 'ORed in: out now holds this word.' : 'ORing in dead bits changes nothing.' })
      via = 'again'
    })
    frames.push({ at: 'more', via, vars: { out: str(out, 4) }, say: 'Every word has been offered.' })
    frames.push({ at: 'ret', via: 'no', vars: { result: out }, say: `Only word ${address} got through: ${out}.` })
    return frames
  },
}

const subtract = {
  title: 'subtract(x, y, width)',
  width: 440, height: 300,
  blocks: {
    ins: { kind: 'data', box: [110, 10, 220, 36], text: 'x, y' },
    inv: { kind: 'data', box: [90, 80, 260, 40], text: 'invert(y): every bit\nthrough NOT' },
    one: { kind: 'data', box: [90, 150, 260, 40], text: 'negate: add 1\n(now it behaves as -y)' },
    add: { kind: 'data', box: [90, 220, 260, 40], text: 'add(x, -y): the same\nadder as always' },
  },
  edges: {
    a: { points: [[220, 46], [220, 80]] },
    b: { points: [[220, 120], [220, 150]] },
    c: { points: [[220, 190], [220, 220]] },
  },
  examples: [{ label: '3 − 10', input: [3, 10] }, { label: '10 − 3', input: [10, 3] }, { label: '7 − 7', input: [7, 7] }],
  trace([x, y]) {
    const w = 8, inv = 255 - y, neg = (inv + 1) % 256, r = (x + neg) % 256
    const signed = r >= 128 ? r - 256 : r
    return [
      { at: 'ins', via: null, vars: { x: `${x} (${str(x, w)})`, y: `${y} (${str(y, w)})` }, say: `${x} − ${y}, in ${w} bits.` },
      { at: 'inv', via: 'a', vars: { y: str(y, w), inverted: `${str(inv, w)} = ${inv}` }, say: `Each bit flipped: ${y} + ${inv} = 255, all 1s.` },
      { at: 'one', via: 'b', vars: { negY: `${str(neg, w)} = ${neg}` }, say: `${inv} + 1 = ${neg}. Check: ${y} + ${neg} = ${y + neg}, which wraps to ${(y + neg) % 256}. So ${neg} behaves as −${y}.` },
      { at: 'add', via: 'c', vars: { sum: `${x} + ${neg} = ${x + neg}`, result: `${r} (${str(r, w)})`, signed }, say: x + neg >= 256 ? `${x + neg} doesn't fit in 8 bits: the carry falls off, leaving ${r}. That is ${x} − ${y}.` : `${r}, whose top bit is ${r >= 128 ? '1: read as signed it is ' + signed : '0: it is ' + r}.` },
    ]
  },
}

const cpuStep = {
  title: 'cpuStep(cpu)',
  width: 480, height: 400,
  blocks: {
    halt: { kind: 'check', diamond: [240, 30, 90, 24], text: 'halted?' },
    fetch: { kind: 'data', box: [120, 75, 240, 36], text: 'FETCH: word = mem[pc]' },
    decode: { kind: 'data', box: [120, 135, 240, 40], text: 'DECODE: op = top 4 bits\narg = low 4 bits' },
    pc: { kind: 'data', box: [120, 200, 240, 36], text: 'pc = pc + 1' },
    exec: { kind: 'check', diamond: [240, 290, 120, 32], text: 'EXECUTE:\nwhich op?' },
    data: { kind: 'data', box: [10, 340, 200, 40], text: 'LOAD / STORE / ADD /\nSUB / LOADI: a or mem' },
    jump: { kind: 'data', box: [270, 340, 200, 40], text: 'JUMP / JZ:\npc = arg (JZ: if a is 0)' },
    stop: { kind: 'refuse', box: [370, 12, 100, 36], text: 'HALT: stop' },
  },
  edges: {
    no: { points: [[240, 54], [240, 75]], label: 'no', at: [248, 68] },
    d: { points: [[240, 111], [240, 135]] },
    p: { points: [[240, 175], [240, 200]] },
    e: { points: [[240, 236], [240, 258]] },
    toData: { points: [[120, 290], [110, 290], [110, 340]] },
    toJump: { points: [[360, 290], [370, 290], [370, 340]] },
    toStop: { points: [[360, 290], [460, 290], [460, 48]] },
  },
  examples: [
    { label: 'add two numbers', input: [29, 62, 47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 22, 0] },
    { label: 'countdown from 2', input: [114, 47, 31, 104, 78, 47, 82, 0, 0, 0, 0, 0, 0, 0, 1, 0] },
  ],
  trace(mem0) {
    let cpu = { pc: 0, a: 0, mem: [...mem0], halted: false }
    const frames = []
    for (let n = 0; n < 30; n++) {
      const word = cpu.mem[cpu.pc]
      const op = OPS[word >> 4], arg = word & 15
      const v = extra => ({ pc: cpu.pc, a: cpu.a, ...extra })
      frames.push({ at: 'halt', via: null, vars: v({}), say: n === 0 ? 'Start: pc = 0, a = 0.' : `Next instruction, at address ${cpu.pc}.` })
      frames.push({ at: 'fetch', via: 'no', vars: v({ word: `${word} (${str(word, 8)})` }), say: `Read word ${cpu.pc} through the memory's read port: ${word}.` })
      frames.push({ at: 'decode', via: 'd', vars: v({ op: `${str(word >> 4, 4)} = ${op ?? '?'}`, arg: `${str(arg, 4)} = ${arg}` }), say: `${str(word, 8)} splits into ${str(word >> 4, 4)} (opcode ${word >> 4}: ${op ?? 'no such opcode'}) and ${str(arg, 4)} (${arg}).` })
      const pc1 = (cpu.pc + 1) % 16
      frames.push({ at: 'pc', via: 'p', vars: v({ 'pc next': pc1 }), say: `pc counts on to ${pc1}, ready for the next fetch.` })
      frames.push({ at: 'exec', via: 'e', vars: v({ op }), say: `Execute ${op} ${arg}.` })
      const next = { ...cpu, pc: pc1, mem: [...cpu.mem] }
      let say = '', at = 'data', via = 'toData'
      if (op === 'HALT') { next.halted = true; at = 'stop'; via = 'toStop'; say = 'HALT: the machine stops.' }
      else if (op === 'LOAD') { next.a = cpu.mem[arg]; say = `a = word ${arg} = ${next.a}.` }
      else if (op === 'STORE') { next.mem[arg] = cpu.a; say = `Word ${arg} = a = ${cpu.a}.` }
      else if (op === 'ADD') { next.a = (cpu.a + cpu.mem[arg]) % 256; say = `a = ${cpu.a} + word ${arg} (${cpu.mem[arg]}) = ${next.a}.` }
      else if (op === 'SUB') { next.a = (cpu.a - cpu.mem[arg] + 256) % 256; say = `a = ${cpu.a} − word ${arg} (${cpu.mem[arg]}) = ${next.a}.` }
      else if (op === 'LOADI') { next.a = arg; say = `a = ${arg}, the number in the instruction itself.` }
      else if (op === 'JUMP') { next.pc = arg; at = 'jump'; via = 'toJump'; say = `pc = ${arg}: the next instruction comes from there.` }
      else if (op === 'JZ') { at = 'jump'; via = 'toJump'; if (cpu.a === 0) { next.pc = arg; say = `a is 0, so the zero flag is live: pc = ${arg}.` } else say = `a is ${cpu.a}, not 0: no jump, pc stays ${pc1}.` }
      cpu = next
      frames.push({ at, via, vars: { pc: cpu.pc, a: cpu.a }, say })
      if (cpu.halted) break
    }
    return frames
  },
}

export const FLOWS3 = { nextCount, select, subtract, cpuStep }
