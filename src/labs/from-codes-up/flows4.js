// Flow charts for stage 3 (assembly), in the form described in flows.js.

const OPS = ['HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'LOADI']
const bits8 = w => w.toString(2).padStart(8, '0').replace(/(....)/, '$1 ')
const tokens = line => line.split(';')[0].split(' ').filter(w => w !== '')
const num = text => (/^[0-9]+$/.test(text) ? Number(text) : null)
const q = text => JSON.stringify(text)

const parseNumber = {
  title: 'parseNumber(text)',
  width: 460, height: 350,
  blocks: {
    empty: { kind: 'check', diamond: [230, 30, 80, 22], text: 'text empty?' },
    nullA: { kind: 'refuse', box: [350, 12, 100, 36], text: 'return null' },
    start: { kind: 'data', box: [150, 75, 160, 32], text: 'value = 0' },
    more: { kind: 'check', diamond: [230, 145, 85, 24], text: 'another\ncharacter?' },
    done: { kind: 'done', box: [350, 127, 100, 36], text: 'return value' },
    digit: { kind: 'data', box: [130, 190, 200, 32], text: 'digit = position of ch' },
    bad: { kind: 'check', diamond: [230, 260, 80, 22], text: 'digit is -1?' },
    nullB: { kind: 'refuse', box: [350, 242, 100, 36], text: 'return null' },
    times: { kind: 'data', box: [130, 300, 200, 36], text: 'value = value × 10\n+ digit' },
  },
  edges: {
    ey: { points: [[310, 30], [350, 30]], label: 'yes', at: [316, 22] },
    en: { points: [[230, 52], [230, 75]], label: 'no', at: [238, 68] },
    s: { points: [[230, 107], [230, 121]] },
    mn: { points: [[315, 145], [350, 145]], label: 'no', at: [320, 137] },
    my: { points: [[230, 169], [230, 190]], label: 'yes', at: [238, 184] },
    d: { points: [[230, 222], [230, 238]] },
    by: { points: [[310, 260], [350, 260]], label: 'yes', at: [316, 252] },
    bn: { points: [[230, 282], [230, 300]], label: 'no', at: [238, 295] },
    again: { points: [[130, 318], [40, 318], [40, 145], [145, 145]], label: 'again', at: [46, 235] },
  },
  examples: [
    { label: '"407"', input: '407' },
    { label: '"4x"', input: '4x' },
    { label: '""', input: '' },
  ],
  trace(text) {
    const frames = [{ at: 'empty', via: null, vars: { text: q(text) }, say: `The text is ${text.length} character${text.length === 1 ? '' : 's'} long.` }]
    if (text.length === 0) {
      frames.push({ at: 'nullA', via: 'ey', vars: { result: 'null' }, say: 'No digits at all: not a number.' })
      return frames
    }
    let value = 0
    frames.push({ at: 'start', via: 'en', vars: { value }, say: 'Nothing read yet: 0.' })
    let via = 's'
    for (const ch of text) {
      frames.push({ at: 'more', via, vars: { ch: q(ch), value }, say: `Next character: ${q(ch)}.` })
      const digit = '0123456789'.indexOf(ch)
      frames.push({ at: 'digit', via: 'my', vars: { ch: q(ch), digit }, say: digit === -1 ? `${q(ch)} is not in "0123456789": -1.` : `${q(ch)} is at position ${digit} of "0123456789", so it is worth ${digit}.` })
      frames.push({ at: 'bad', via: 'd', vars: { digit }, say: digit === -1 ? 'Not a digit.' : 'A digit.' })
      if (digit === -1) {
        frames.push({ at: 'nullB', via: 'by', vars: { result: 'null' }, say: `${q(text)} is not a whole number. Better to say so than guess ${value}.` })
        return frames
      }
      const before = value
      value = value * 10 + digit
      frames.push({ at: 'times', via: 'bn', vars: { value: `${before} × 10 + ${digit} = ${value}` }, say: `Every digit so far moves one place left (× 10), and ${digit} goes in the ones place.` })
      via = 'again'
    }
    frames.push({ at: 'more', via, vars: { value }, say: 'No characters left.' })
    frames.push({ at: 'done', via: 'mn', vars: { result: value }, say: `${q(text)} is the number ${value}.` })
    return frames
  },
}

const assembleLine = {
  title: 'assembleLine(line)',
  width: 500, height: 480,
  blocks: {
    tok: { kind: 'data', box: [100, 10, 200, 32], text: 't = tokens(line)' },
    empty: { kind: 'check', diamond: [200, 80, 90, 22], text: 'no tokens?' },
    blank: { kind: 'done', box: [370, 62, 122, 36], text: 'return null' },
    op: { kind: 'check', diamond: [200, 145, 118, 26], text: 'op = opcodeOf(t[0])\nop is -1?' },
    noOp: { kind: 'refuse', box: [370, 127, 122, 36], text: 'error: no such\ninstruction' },
    halt: { kind: 'check', diamond: [200, 210, 90, 22], text: 'op is HALT (0)?' },
    zero: { kind: 'done', box: [370, 192, 122, 36], text: '{ word: 0 }' },
    arg: { kind: 'data', box: [100, 250, 200, 32], text: 'arg = parseNumber(t[1])' },
    nul: { kind: 'check', diamond: [200, 320, 90, 22], text: 'arg is null?' },
    noArg: { kind: 'refuse', box: [370, 302, 122, 36], text: 'error: needs\na number' },
    big: { kind: 'check', diamond: [200, 385, 90, 22], text: 'arg > 15?' },
    tooBig: { kind: 'refuse', box: [370, 367, 122, 36], text: 'error: doesn\'t\nfit in 4 bits' },
    word: { kind: 'done', box: [100, 430, 200, 36], text: '{ word: op × 16 + arg }' },
  },
  edges: {
    a: { points: [[200, 42], [200, 58]] },
    ey: { points: [[290, 80], [370, 80]], label: 'yes', at: [300, 72] },
    en: { points: [[200, 102], [200, 121]], label: 'no', at: [208, 115] },
    oy: { points: [[318, 145], [370, 145]], label: 'yes', at: [326, 137] },
    on: { points: [[200, 171], [200, 188]], label: 'no', at: [208, 184] },
    hy: { points: [[290, 210], [370, 210]], label: 'yes', at: [300, 202] },
    hn: { points: [[200, 232], [200, 250]], label: 'no', at: [208, 245] },
    b: { points: [[200, 282], [200, 298]] },
    ny: { points: [[290, 320], [370, 320]], label: 'yes', at: [300, 312] },
    nn: { points: [[200, 342], [200, 363]], label: 'no', at: [208, 356] },
    gy: { points: [[290, 385], [370, 385]], label: 'yes', at: [300, 377] },
    gn: { points: [[200, 407], [200, 430]], label: 'no', at: [208, 422] },
  },
  examples: [
    { label: 'STORE 15 ; save', input: 'STORE 15 ; save' },
    { label: 'LOD 3', input: 'LOD 3' },
    { label: 'HALT', input: 'HALT' },
    { label: 'ADD', input: 'ADD' },
    { label: 'JUMP 16', input: 'JUMP 16' },
  ],
  trace(line) {
    const t = tokens(line)
    const frames = [{ at: 'tok', via: null, vars: { line: q(line), t: JSON.stringify(t) }, say: `Comment cut off, split at spaces: ${t.length} token${t.length === 1 ? '' : 's'}.` }]
    frames.push({ at: 'empty', via: 'a', vars: { count: t.length }, say: t.length ? 'There is something to assemble.' : 'Nothing here.' })
    if (!t.length) return [...frames, { at: 'blank', via: 'ey', vars: { result: 'null' }, say: 'A blank or comment line makes no word.' }]
    const op = OPS.indexOf(t[0].toUpperCase())
    frames.push({ at: 'op', via: 'en', vars: { name: q(t[0]), op }, say: op === -1 ? `${q(t[0])} is nowhere in OPS.` : `${t[0].toUpperCase()} is at position ${op} of OPS: its opcode is ${op}.` })
    if (op === -1) return [...frames, { at: 'noOp', via: 'oy', vars: { error: `no instruction called ${t[0]}` }, say: 'Stop and say why. A guess would run the wrong instruction.' }]
    frames.push({ at: 'halt', via: 'on', vars: { op }, say: op === 0 ? 'HALT takes no argument.' : 'This instruction needs an argument.' })
    if (op === 0) return [...frames, { at: 'zero', via: 'hy', vars: { word: `0 (${bits8(0)})` }, say: 'The word 0: every bit dead.' }]
    const arg = num(t[1] ?? '')
    frames.push({ at: 'arg', via: 'hn', vars: { text: q(t[1] ?? ''), arg: arg ?? 'null' }, say: arg === null ? 'No number after the name.' : `Read digit by digit: ${arg}.` })
    frames.push({ at: 'nul', via: 'b', vars: { arg: arg ?? 'null' }, say: arg === null ? 'Missing.' : 'Got a number.' })
    if (arg === null) return [...frames, { at: 'noArg', via: 'ny', vars: { error: `${t[0]} needs a number` }, say: 'Stop and say why.' }]
    frames.push({ at: 'big', via: 'nn', vars: { arg, bits: arg.toString(2) }, say: arg > 15 ? `${arg} is ${arg.toString(2)}: ${arg.toString(2).length} bits, one too many for the low half.` : `${arg} is ${arg.toString(2).padStart(4, '0')}: it fits in 4 bits.` })
    if (arg > 15) return [...frames, { at: 'tooBig', via: 'gy', vars: { error: `${arg} doesn't fit in 4 bits` }, say: 'Stop and say why.' }]
    const word = op * 16 + arg
    frames.push({ at: 'word', via: 'gn', vars: { word: `${op} × 16 + ${arg} = ${word}`, bits: bits8(word) }, say: `× 16 moves ${op} into the top 4 bits; ${arg} fills the low 4.` })
    return frames
  },
}

const twoPass = {
  title: 'assemble(text): two passes',
  width: 600, height: 370,
  blocks: {
    p1: { kind: 'data', box: [30, 10, 200, 36], text: 'PASS 1\naddress = 0, table = {}' },
    more1: { kind: 'check', diamond: [130, 90, 80, 22], text: 'another line?' },
    lab: { kind: 'check', diamond: [130, 155, 80, 22], text: 'label first?' },
    put: { kind: 'data', box: [30, 195, 200, 36], text: 'table[label] = address' },
    inst: { kind: 'check', diamond: [130, 275, 85, 22], text: 'a word left?' },
    inc: { kind: 'data', box: [30, 320, 200, 36], text: 'address = address + 1' },
    p2: { kind: 'data', box: [290, 110, 180, 36], text: 'PASS 2\nwords = []' },
    more2: { kind: 'check', diamond: [380, 185, 80, 22], text: 'another word?' },
    asm: { kind: 'data', box: [290, 230, 180, 40], text: 'drop the label;\nassembleWith(t, table)' },
    push: { kind: 'data', box: [290, 290, 180, 36], text: 'words.push(word)' },
    done: { kind: 'done', box: [490, 167, 100, 36], text: 'return\n{ words }' },
  },
  edges: {
    a: { points: [[130, 46], [130, 68]] },
    m1y: { points: [[130, 112], [130, 133]], label: 'yes', at: [138, 126] },
    ly: { points: [[130, 177], [130, 195]], label: 'yes', at: [138, 190] },
    pi: { points: [[130, 231], [130, 253]] },
    ln: { points: [[210, 155], [240, 155], [240, 242], [130, 242], [130, 253]], label: 'no', at: [216, 147] },
    iy: { points: [[130, 297], [130, 320]], label: 'yes', at: [138, 312] },
    back: { points: [[30, 338], [15, 338], [15, 90], [50, 90]], label: 'next', at: [18, 82] },
    iN: { points: [[45, 275], [15, 275], [15, 90], [50, 90]], label: 'no', at: [22, 268] },
    m1n: { points: [[210, 90], [380, 90], [380, 110]], label: 'no: table done', at: [250, 82] },
    b: { points: [[380, 146], [380, 163]] },
    m2y: { points: [[380, 207], [380, 230]], label: 'yes', at: [388, 222] },
    c: { points: [[380, 270], [380, 290]] },
    again: { points: [[290, 308], [270, 308], [270, 185], [300, 185]], label: 'next', at: [236, 262] },
    m2n: { points: [[460, 185], [490, 185]], label: 'no', at: [462, 177] },
  },
  examples: [
    { label: 'jump forward', input: 'loop: LOAD 15\nJZ done\nJUMP loop\ndone: HALT' },
    { label: 'with a comment', input: 'start: LOADI 2\n; go round\nback: JUMP start' },
  ],
  trace(text) {
    const lines = text.split('\n')
    const table = {}
    let address = 0
    const show = () => JSON.stringify(table).replace(/"/g, '')
    const frames = [{ at: 'p1', via: null, vars: { lines: lines.length }, say: 'Pass 1 only counts. It assembles nothing, so it never needs an address it hasn\'t seen.' }]
    let via = 'a'
    for (const line of lines) {
      frames.push({ at: 'more1', via, vars: { line: q(line), address }, say: `Line ${q(line)}.` })
      let t = tokens(line)
      const label = t.length && t[0].endsWith(':') ? t[0].slice(0, -1) : null
      frames.push({ at: 'lab', via: 'm1y', vars: { first: q(t[0] ?? '') }, say: label ? `It starts with ${q(t[0])}: a label.` : 'No label.' })
      if (label) {
        table[label] = address
        t = t.slice(1)
        frames.push({ at: 'put', via: 'ly', vars: { table: show() }, say: `${label} names address ${address}, the address this line's word will have.` })
      }
      frames.push({ at: 'inst', via: label ? 'pi' : 'ln', vars: { rest: JSON.stringify(t) }, say: t.length ? 'An instruction or DATA follows: it will take a word.' : 'Nothing makes a word here: no address used.' })
      if (t.length) {
        address += 1
        frames.push({ at: 'inc', via: 'iy', vars: { address }, say: `The next word will be at ${address}.` })
        via = 'back'
      } else via = 'iN'
    }
    frames.push({ at: 'more1', via, vars: { table: show() }, say: 'Every line counted. The table knows every label, even ones used before they appear.' })
    frames.push({ at: 'p2', via: 'm1n', vars: { table: show() }, say: 'Pass 2 assembles, looking names up in the table.' })
    const words = []
    via = 'b'
    for (const line of lines) {
      let t = tokens(line)
      if (t.length && t[0].endsWith(':')) t = t.slice(1)
      if (!t.length) continue
      frames.push({ at: 'more2', via, vars: { line: q(line) }, say: `Line ${q(line)} makes word ${words.length}.` })
      const op = OPS.indexOf(t[0].toUpperCase())
      const raw = t[1] ?? ''
      const arg = num(raw) ?? table[raw] ?? 0
      const word = t[0].toUpperCase() === 'DATA' ? arg : op === 0 ? 0 : op * 16 + arg
      const how = num(raw) === null && raw in table ? `${raw} is ${table[raw]} in the table, so ` : ''
      frames.push({ at: 'asm', via: 'm2y', vars: { t: JSON.stringify(t), word }, say: `${how}${t.join(' ')} → ${word} (${bits8(word)}).` })
      words.push(word)
      frames.push({ at: 'push', via: 'c', vars: { words: JSON.stringify(words) }, say: `Word ${words.length - 1} done.` })
      via = 'again'
    }
    frames.push({ at: 'more2', via, vars: { words: JSON.stringify(words) }, say: 'No lines left.' })
    frames.push({ at: 'done', via: 'm2n', vars: { words: JSON.stringify(words) }, say: `${words.length} words, ready for memory.` })
    return frames
  },
}

const disassemble = {
  title: 'disassemble(word)',
  width: 480, height: 320,
  blocks: {
    dec: { kind: 'data', box: [120, 10, 240, 40], text: 'decodeWord(word): op is the\ntop half\'s name, arg the low' },
    named: { kind: 'check', diamond: [240, 95, 90, 24], text: 'op has a name?' },
    dataA: { kind: 'done', box: [370, 77, 100, 36], text: 'DATA word' },
    halt: { kind: 'check', diamond: [240, 162, 80, 22], text: 'op is HALT?' },
    inst: { kind: 'done', box: [370, 144, 100, 36], text: 'op arg' },
    zero: { kind: 'check', diamond: [240, 227, 80, 22], text: 'word is 0?' },
    dataB: { kind: 'done', box: [370, 209, 100, 36], text: 'DATA word' },
    stop: { kind: 'done', box: [190, 270, 100, 36], text: 'HALT' },
  },
  edges: {
    a: { points: [[240, 50], [240, 71]] },
    nn: { points: [[330, 95], [370, 95]], label: 'no', at: [336, 87] },
    ny: { points: [[240, 119], [240, 140]], label: 'yes', at: [248, 134] },
    hn: { points: [[320, 162], [370, 162]], label: 'no', at: [326, 154] },
    hy: { points: [[240, 184], [240, 205]], label: 'yes', at: [248, 199] },
    zn: { points: [[320, 227], [370, 227]], label: 'no', at: [326, 219] },
    zy: { points: [[240, 249], [240, 270]], label: 'yes', at: [248, 264] },
  },
  examples: [
    { label: '82', input: 82 },
    { label: '200', input: 200 },
    { label: '5', input: 5 },
    { label: '0', input: 0 },
  ],
  trace(word) {
    const hi = word >> 4, lo = word & 15, op = OPS[hi]
    const frames = [{ at: 'dec', via: null, vars: { word: `${word} (${bits8(word)})`, top: hi, low: lo }, say: `Top half ${hi}, low half ${lo}.` }]
    frames.push({ at: 'named', via: 'a', vars: { op: op ?? 'undefined' }, say: op ? `Opcode ${hi} is ${op}.` : `Opcode ${hi}: OPS has only 8 names, 0 to 7.` })
    if (!op) return [...frames, { at: 'dataA', via: 'nn', vars: { text: `DATA ${word}` }, say: 'Not an instruction. DATA keeps the number, and assembles back to the same word.' }]
    frames.push({ at: 'halt', via: 'ny', vars: { op }, say: op === 'HALT' ? 'HALT: the assembler only ever makes it as the word 0.' : `${op} takes an argument.` })
    if (op !== 'HALT') return [...frames, { at: 'inst', via: 'hn', vars: { text: `${op} ${lo}` }, say: `${op} ${lo}. A label it once had is gone: only the number reached memory.` }]
    frames.push({ at: 'zero', via: 'hy', vars: { word }, say: word === 0 ? 'Every bit dead.' : `HALT with argument ${lo}: nothing the assembler writes.` })
    if (word !== 0) return [...frames, { at: 'dataB', via: 'zn', vars: { text: `DATA ${word}` }, say: 'Written as DATA, so the round trip gives the same word.' }]
    return [...frames, { at: 'stop', via: 'zy', vars: { text: 'HALT' }, say: 'HALT.' }]
  },
}

const multiply = {
  title: 'the multiply loop',
  width: 460, height: 260,
  blocks: {
    init: { kind: 'data', box: [110, 10, 240, 36], text: 'result (word 15) = 0\ncount = y' },
    zero: { kind: 'check', diamond: [230, 95, 90, 24], text: 'count is 0?\n(JZ done)' },
    stop: { kind: 'done', box: [360, 77, 90, 36], text: 'HALT' },
    add: { kind: 'data', box: [90, 140, 280, 40], text: 'result = result + x\nLOAD 15, ADD x, STORE 15' },
    sub: { kind: 'data', box: [90, 200, 280, 40], text: 'count = count − 1\nLOAD count, SUB one, STORE count' },
  },
  edges: {
    a: { points: [[230, 46], [230, 71]] },
    zy: { points: [[320, 95], [360, 95]], label: 'yes', at: [326, 87] },
    zn: { points: [[230, 119], [230, 140]], label: 'no', at: [238, 134] },
    b: { points: [[230, 180], [230, 200]] },
    back: { points: [[90, 220], [40, 220], [40, 95], [140, 95]], label: 'JUMP loop', at: [46, 132] },
  },
  examples: [
    { label: '3 × 2', input: [3, 2] },
    { label: '6 × 7', input: [6, 7] },
    { label: '9 × 0', input: [9, 0] },
  ],
  trace([x, y]) {
    let result = 0, count = y, via = 'a', steps = 0
    const frames = [{ at: 'init', via: null, vars: { x, y, result, count }, say: `Word 15 starts at 0. count is a DATA word holding ${y}.` }]
    while (true) {
      frames.push({ at: 'zero', via, vars: { count, result }, say: `LOAD count puts ${count} in a; JZ jumps only if a is 0.` })
      steps += 2
      if (count === 0) break
      result = (result + x) % 256
      frames.push({ at: 'add', via: 'zn', vars: { result }, say: `Through a: ${result - x} + ${x} = ${result}.` })
      count -= 1
      frames.push({ at: 'sub', via: 'b', vars: { count }, say: `Through a again: one add fewer to go, ${count} left.` })
      steps += 7
      via = 'back'
    }
    frames.push({ at: 'stop', via: 'zy', vars: { result, steps: steps + 1 }, say: `${x} × ${y} = ${result}, in ${steps + 1} instructions.` })
    return frames
  },
}

export const FLOWS4 = { parseNumber, assembleLine, twoPass, disassemble, multiply }
