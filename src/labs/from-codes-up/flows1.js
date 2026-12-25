// Stage 1's fixed flow charts, in the same form as flows.js (see the comment there). Each trace re-does
// the reference function's work, including the device underneath it: where a gate's code hides a
// relay, the chart shows the arm moving, so nothing is stepped over as a word.

const show = v => JSON.stringify(v)
const bit = v => (v ? 1 : 0)
const partName = p => p.name || p.kind
const conducts = p => (p.kind === 'switch' ? p.closed : p.kind !== 'cut')

const loop = {
  title: 'loopClosed(parts)',
  width: 470, height: 300,
  blocks: {
    start: { kind: 'data', box: [110, 10, 200, 36], text: 'start at the first part' },
    more: { kind: 'check', diamond: [210, 98, 100, 30], text: 'another part?' },
    test: { kind: 'check', diamond: [210, 180, 100, 30], text: 'conducts(part)?' },
    gap: { kind: 'refuse', box: [345, 162, 115, 36], text: 'return false\n(a gap)' },
    next: { kind: 'data', box: [110, 240, 200, 36], text: 'move to the next part' },
    ret: { kind: 'done', box: [345, 80, 115, 36], text: 'return true' },
  },
  edges: {
    in: { points: [[210, 46], [210, 68]] },
    yes: { points: [[210, 128], [210, 150]], label: 'yes', at: [220, 142] },
    noConduct: { points: [[310, 180], [345, 180]], label: 'no', at: [316, 171] },
    ok: { points: [[210, 210], [210, 240]], label: 'yes', at: [220, 228] },
    again: { points: [[110, 258], [40, 258], [40, 98], [110, 98]], label: 'again', at: [46, 180] },
    done: { points: [[310, 98], [345, 98]], label: 'no', at: [316, 89] },
  },
  examples: [
    { label: 'all closed', input: [{ kind: 'battery' }, { kind: 'switch', closed: true, name: 'switch A' }, { kind: 'lamp' }] },
    { label: 'B open', input: [{ kind: 'battery' }, { kind: 'switch', closed: true, name: 'switch A' }, { kind: 'lamp' }, { kind: 'switch', closed: false, name: 'switch B' }] },
    { label: 'cut wire', input: [{ kind: 'battery' }, { kind: 'cut', name: 'cut wire' }, { kind: 'lamp' }] },
  ],
  trace(parts) {
    const frames = [{ at: 'start', via: null, vars: { parts: parts.map(partName).join(', ') }, say: `${parts.length} parts in the loop. Every one must conduct.` }]
    let via = 'in'
    for (let i = 0; i <= parts.length; i++) {
      if (i === parts.length) {
        frames.push({ at: 'more', via, vars: { checked: i }, say: 'Every part has been checked.' })
        frames.push({ at: 'ret', via: 'done', vars: { checked: i, result: 'true' }, say: 'Every part conducts: the whole ring of electrons can move, and the lamp lights.' })
        break
      }
      const p = parts[i]
      frames.push({ at: 'more', via, vars: { i, part: partName(p) }, say: `Part ${i}: the ${partName(p)}.` })
      const ok = conducts(p)
      const why = p.kind === 'switch' ? (p.closed ? 'closed: metal touches metal' : 'open: a gap of air') : p.kind === 'cut' ? 'cut: air between the ends' : 'a metal path'
      frames.push({ at: 'test', via: 'yes', vars: { i, part: partName(p), conducts: String(ok) }, say: `The ${partName(p)} is ${why}.` })
      if (!ok) {
        frames.push({ at: 'gap', via: 'noConduct', vars: { i, result: 'false' }, say: 'One gap stops the whole ring. No need to look at the rest.' })
        break
      }
      frames.push({ at: 'next', via: 'ok', vars: { i, part: partName(p) }, say: 'This part conducts. On to the next.' })
      via = 'again'
    }
    return frames
  },
}

const RULES = {
  series: (a, b) => a && b,
  parallel: (a, b) => a || b,
}

const table = {
  title: 'truthTable(rule, n)',
  width: 460, height: 300,
  blocks: {
    start: { kind: 'data', box: [110, 10, 200, 36], text: 'rows = []' },
    more: { kind: 'check', diamond: [210, 100, 115, 34], text: 'another case in\nallCases(n)?' },
    ask: { kind: 'data', box: [110, 160, 200, 36], text: 'out = rule(...inputs)' },
    push: { kind: 'data', box: [110, 230, 200, 44], text: 'rows gets\n[...inputs, out] as 1, 0' },
    ret: { kind: 'done', box: [345, 82, 105, 36], text: 'return rows' },
  },
  edges: {
    in: { points: [[210, 46], [210, 66]] },
    yes: { points: [[210, 134], [210, 160]], label: 'yes', at: [220, 152] },
    rec: { points: [[210, 196], [210, 230]] },
    again: { points: [[110, 252], [40, 252], [40, 100], [95, 100]], label: 'again', at: [46, 180] },
    no: { points: [[325, 100], [345, 100]], label: 'no', at: [322, 90] },
  },
  examples: [{ label: 'series, 2', input: 'series' }, { label: 'parallel, 2', input: 'parallel' }],
  trace(name) {
    const rule = RULES[name]
    const rows = []
    const frames = [{ at: 'start', via: null, vars: { rule: name, n: 2, rows: '[]' }, say: `Ask ${name} about every case of 2 switches.` }]
    let via = 'in'
    for (const inputs of [[false, false], [false, true], [true, false], [true, true]]) {
      frames.push({ at: 'more', via, vars: { inputs: show(inputs), rows: show(rows) }, say: `Case A ${inputs[0] ? 'closed' : 'open'}, B ${inputs[1] ? 'closed' : 'open'}.` })
      const out = rule(...inputs)
      frames.push({ at: 'ask', via: 'yes', vars: { inputs: show(inputs), out: String(out) }, say: name === 'series' ? (out ? 'Both closed: the one path is whole.' : 'The one path through both has a gap.') : (out ? 'At least one branch is closed.' : 'Both branches have a gap.') })
      rows.push([...inputs, out].map(Number))
      frames.push({ at: 'push', via: 'rec', vars: { rows: show(rows) }, say: `Row ${show(rows[rows.length - 1])}.` })
      via = 'again'
    }
    frames.push({ at: 'more', via, vars: { rows: show(rows) }, say: 'All four cases asked.' })
    frames.push({ at: 'ret', via: 'no', vars: { rows: show(rows) }, say: name === 'series' ? 'Lit in one row only: both closed. This rule gets the name AND.' : 'Lit in three rows: either closed. This rule gets the name OR.' })
    return frames
  },
}

const allOn = {
  title: 'allOn(inputs)',
  width: 480, height: 340,
  blocks: {
    start: { kind: 'data', box: [120, 10, 200, 40], text: 'feed = true\n(the battery)' },
    more: { kind: 'check', diamond: [220, 100, 100, 30], text: 'another relay?' },
    coil: { kind: 'check', diamond: [220, 180, 100, 30], text: 'its input x live?' },
    down: { kind: 'data', box: [20, 225, 170, 44], text: 'arm pulled down:\ncontacts pass the feed' },
    up: { kind: 'refuse', box: [250, 225, 170, 44], text: 'arm stays up:\nfeed = false' },
    next: { kind: 'data', box: [120, 290, 200, 36], text: 'feed goes to the next' },
    ret: { kind: 'done', box: [355, 82, 115, 36], text: 'return feed' },
  },
  edges: {
    in: { points: [[220, 50], [220, 70]] },
    yes: { points: [[220, 130], [220, 150]], label: 'yes', at: [230, 143] },
    live: { points: [[120, 180], [105, 180], [105, 225]], label: 'yes', at: [80, 200] },
    dead: { points: [[320, 180], [335, 180], [335, 225]], label: 'no', at: [342, 200] },
    passed: { points: [[105, 269], [105, 280], [190, 280], [190, 290]] },
    cut: { points: [[335, 269], [335, 280], [250, 280], [250, 290]] },
    again: { points: [[120, 308], [10, 308], [10, 100], [120, 100]], label: 'again', at: [14, 90] },
    done: { points: [[320, 100], [355, 100]], label: 'no', at: [326, 91] },
  },
  examples: [{ label: '1, 1, 1', input: [true, true, true] }, { label: '1, 0, 1', input: [true, false, true] }, { label: 'none', input: [] }],
  trace(inputs) {
    let feed = true
    const frames = [{ at: 'start', via: null, vars: { inputs: show(inputs.map(bit)), feed: 'true' }, say: 'The battery feeds the first relay\'s contacts.' }]
    let via = 'in'
    inputs.forEach((x, k) => {
      frames.push({ at: 'more', via, vars: { relay: k + 1, x: bit(x), feed: String(feed) }, say: `Relay ${k + 1}: its contacts get ${feed ? 'a live' : 'a dead'} feed.` })
      frames.push({ at: 'coil', via: 'yes', vars: { relay: k + 1, x: bit(x), feed: String(feed) }, say: x ? 'Its input wire is live: current in the coil, a magnet.' : 'Its input wire is dead: no magnet, the spring holds the arm.' })
      if (x) {
        frames.push({ at: 'down', via: 'live', vars: { relay: k + 1, feed: String(feed) }, say: feed ? 'The contacts close, and the live feed passes through.' : 'The contacts close, but the feed they pass was already dead.' })
        frames.push({ at: 'next', via: 'passed', vars: { feed: String(feed) }, say: `relay(${bit(x)}, ${feed}) is ${feed}.` })
      } else {
        feed = false
        frames.push({ at: 'up', via: 'dead', vars: { relay: k + 1, feed: 'false' }, say: 'The contacts stay open: everything after this relay is dead.' })
        frames.push({ at: 'next', via: 'cut', vars: { feed: 'false' }, say: `relay(0, …) is false.` })
      }
      via = 'again'
    })
    frames.push({ at: 'more', via, vars: { feed: String(feed) }, say: inputs.length ? 'No more relays.' : 'No relays at all: the battery is wired straight to the output.' })
    frames.push({ at: 'ret', via: 'done', vars: { result: String(feed) }, say: feed ? 'The feed got all the way through.' : 'The output is dead.' })
    return frames
  },
}

const nand = (a, b) => !(a && b)

const xor = {
  title: 'xorN(a, b)',
  width: 460, height: 330,
  blocks: {
    ins: { kind: 'data', box: [160, 10, 140, 34], text: 'inputs a, b' },
    n: { kind: 'data', box: [140, 80, 180, 40], text: 'n = NAND(a, b)\ndead only if both live' },
    p: { kind: 'data', box: [20, 160, 180, 34], text: 'p = NAND(a, n)' },
    q: { kind: 'data', box: [260, 160, 180, 34], text: 'q = NAND(b, n)' },
    out: { kind: 'data', box: [140, 230, 180, 34], text: 'NAND(p, q)' },
    ret: { kind: 'done', box: [160, 290, 140, 32], text: 'return it' },
  },
  edges: {
    toN: { points: [[230, 44], [230, 80]] },
    toP: { points: [[190, 120], [190, 140], [110, 140], [110, 160]] },
    toQ: { points: [[270, 120], [270, 140], [350, 140], [350, 160]] },
    pOut: { points: [[110, 194], [110, 212], [200, 212], [200, 230]] },
    qOut: { points: [[350, 194], [350, 212], [260, 212], [260, 230]] },
    fin: { points: [[230, 264], [230, 290]] },
  },
  examples: [{ label: 'a=1, b=0', input: [1, 0] }, { label: 'a=1, b=1', input: [1, 1] }, { label: 'a=0, b=0', input: [0, 0] }],
  trace([a, b]) {
    const n = nand(a, b), p = nand(a, n), q = nand(b, n), out = nand(p, q)
    const arms = (x, y) => `arms: ${x ? 'pulled' : 'up'}, ${y ? 'pulled' : 'up'}`
    return [
      { at: 'ins', via: null, vars: { a, b }, say: `Input wires: a ${a ? 'live' : 'dead'}, b ${b ? 'live' : 'dead'}.` },
      { at: 'n', via: 'toN', vars: { a, b, n: bit(n) }, say: `First NAND, ${arms(a, b)}. ${n ? 'At least one arm is up, so its top contacts pass the battery: n is live.' : 'Both arms pulled away from their top contacts: n is dead.'}` },
      { at: 'p', via: 'toP', vars: { a, n: bit(n), p: bit(p) }, say: `n's wire splits: one branch to this NAND with a. ${arms(a, n)}: p is ${p ? 'live' : 'dead'}.` },
      { at: 'q', via: 'toQ', vars: { b, n: bit(n), q: bit(q) }, say: `The other branch, with b. ${arms(b, n)}: q is ${q ? 'live' : 'dead'}.` },
      { at: 'out', via: ['pOut', 'qOut'], vars: { p: bit(p), q: bit(q), out: bit(out) }, say: `Last NAND, ${arms(p, q)}: the output is ${out ? 'live' : 'dead'}.` },
      { at: 'ret', via: 'fin', vars: { a, b, result: bit(out) }, say: out ? 'Exactly one input was live: XOR is 1.' : (a ? 'Both inputs live: XOR is 0.' : 'Both inputs dead: XOR is 0.') },
    ]
  },
}

const casesOf = n => Array.from({ length: 2 ** n }, (_, k) => Array.from({ length: n }, (_, i) => Boolean((k >> (n - 1 - i)) & 1)))

const fromTable = {
  title: 'fromTable(outputs) run on inputs',
  width: 480, height: 330,
  blocks: {
    start: { kind: 'data', box: [120, 10, 220, 44], text: 'products: one per row\nwhose output is 1\nout = false' },
    more: { kind: 'check', diamond: [230, 110, 110, 30], text: 'another product?' },
    match: { kind: 'check', diamond: [230, 190, 110, 32], text: 'inputs match\nits row?' },
    hit: { kind: 'data', box: [20, 240, 175, 40], text: 'product live:\nout = OR(out, live)' },
    miss: { kind: 'data', box: [270, 240, 175, 40], text: 'product dead:\nout unchanged' },
    ret: { kind: 'done', box: [365, 92, 105, 36], text: 'return out' },
  },
  edges: {
    in: { points: [[230, 54], [230, 80]] },
    yes: { points: [[230, 140], [230, 158]], label: 'yes', at: [240, 152] },
    hitE: { points: [[120, 190], [105, 190], [105, 240]], label: 'yes', at: [80, 212] },
    missE: { points: [[340, 190], [355, 190], [355, 240]], label: 'no', at: [362, 212] },
    hitBack: { points: [[105, 280], [105, 305], [12, 305], [12, 110], [120, 110]], label: 'again', at: [16, 100] },
    missBack: { points: [[355, 280], [355, 305], [12, 305]] },
    done: { points: [[340, 110], [365, 110]], label: 'no', at: [344, 101] },
  },
  examples: [
    { label: 'XOR 0110 on 1, 0', input: [[0, 1, 1, 0], [1, 0]] },
    { label: 'XOR 0110 on 1, 1', input: [[0, 1, 1, 0], [1, 1]] },
    { label: 'majority on 1, 0, 1', input: [[0, 0, 0, 1, 0, 1, 1, 1], [1, 0, 1]] },
  ],
  trace([outputs, inputs]) {
    const n = Math.log2(outputs.length)
    const rows = casesOf(n).filter((_, i) => outputs[i] === 1)
    const term = row => row.map((v, i) => (v ? '' : 'NOT ') + 'ABC'[i]).join(' AND ')
    let out = false
    const frames = [{ at: 'start', via: null, vars: { outputs: show(outputs), inputs: show(inputs), products: rows.length }, say: `${rows.length} row${rows.length === 1 ? '' : 's'} with output 1: ${rows.map(r => show(r.map(bit))).join(', ') || 'none'}.` }]
    let via = 'in'
    rows.forEach(row => {
      frames.push({ at: 'more', via, vars: { row: show(row.map(bit)), product: term(row), out: String(out) }, say: `Product for row ${show(row.map(bit))}: ${term(row)}.` })
      const live = row.every((v, i) => v === Boolean(inputs[i]))
      const firstMiss = row.findIndex((v, i) => v !== Boolean(inputs[i]))
      frames.push({ at: 'match', via: 'yes', vars: { row: show(row.map(bit)), inputs: show(inputs), live: String(live) }, say: live ? 'Every input matches: each AND in the chain passes the feed.' : `Input ${'ABC'[firstMiss]} is ${inputs[firstMiss]} but the row wants ${bit(row[firstMiss])}: that relay's contacts are open, so the chain is dead.` })
      if (live) out = true
      frames.push(live ? { at: 'hit', via: 'hitE', vars: { out: 'true' }, say: 'The OR gets a live input: its output is live.' } : { at: 'miss', via: 'missE', vars: { out: String(out) }, say: 'A dead input doesn\'t change an OR.' })
      via = live ? 'hitBack' : 'missBack'
    })
    frames.push({ at: 'more', via, vars: { out: String(out) }, say: rows.length ? 'Every product has been asked.' : 'There are no products.' })
    frames.push({ at: 'ret', via: 'done', vars: { result: String(out) }, say: `Table row ${show(inputs)} says ${outputs[inputs.reduce((v, b) => v * 2 + b, 0)]}, and the circuit gives ${bit(out)}.` })
    return frames
  },
}

const fromBits = {
  title: 'fromBits(bits)',
  width: 440, height: 280,
  blocks: {
    start: { kind: 'data', box: [110, 10, 200, 36], text: 'value = 0' },
    more: { kind: 'check', diamond: [210, 100, 95, 30], text: 'another bit?' },
    step: { kind: 'data', box: [100, 165, 220, 44], text: 'value = value × 2 + bit\n(shift left, add)' },
    ret: { kind: 'done', box: [330, 82, 100, 36], text: 'return value' },
  },
  edges: {
    in: { points: [[210, 46], [210, 70]] },
    yes: { points: [[210, 130], [210, 165]], label: 'yes', at: [220, 152] },
    again: { points: [[100, 187], [40, 187], [40, 100], [115, 100]], label: 'again', at: [46, 150] },
    no: { points: [[305, 100], [330, 100]], label: 'no', at: [306, 91] },
  },
  examples: [{ label: '1101', input: [1, 1, 0, 1] }, { label: '100000', input: [1, 0, 0, 0, 0, 0] }, { label: '0110', input: [0, 1, 1, 0] }],
  trace(bits) {
    let value = 0
    const frames = [{ at: 'start', via: null, vars: { bits: bits.join(''), value }, say: 'Nothing read yet: 0.' }]
    let via = 'in'
    bits.forEach((b, i) => {
      frames.push({ at: 'more', via, vars: { read: bits.slice(0, i).join('') || '—', next: b, value }, say: `Next bit: ${b}.` })
      const before = value
      value = value * 2 + b
      frames.push({ at: 'step', via: 'yes', vars: { read: bits.slice(0, i + 1).join(''), value }, say: `${before} × 2 + ${b} = ${value}. In binary, ${bits.slice(0, i + 1).join('')}: every bit read so far moved one place left.` })
      via = 'again'
    })
    frames.push({ at: 'more', via, vars: { value }, say: 'Every bit read.' })
    frames.push({ at: 'ret', via: 'no', vars: { result: value }, say: `${bits.join('')} is ${bits.map((b, i) => (b ? 2 ** (bits.length - 1 - i) : 0)).filter(Boolean).join(' + ') || 0} = ${value}.` })
    return frames
  },
}

const ripple = {
  title: 'addBits(aBits, bBits)',
  width: 470, height: 300,
  blocks: {
    start: { kind: 'data', box: [110, 10, 220, 44], text: 'sum = [], carry = 0\nstart at the right column' },
    more: { kind: 'check', diamond: [220, 110, 95, 30], text: 'a column left?' },
    fa: { kind: 'data', box: [100, 165, 240, 40], text: 'fullAdder(a[i], b[i], carry)\ndigit, carry out' },
    rec: { kind: 'data', box: [100, 232, 240, 44], text: 'digit goes in front of sum\ncarry = carry out; move left' },
    ret: { kind: 'done', box: [345, 92, 115, 36], text: 'return sum, carry' },
  },
  edges: {
    in: { points: [[220, 54], [220, 80]] },
    yes: { points: [[220, 140], [220, 165]], label: 'yes', at: [230, 157] },
    rec: { points: [[220, 205], [220, 232]] },
    again: { points: [[100, 254], [40, 254], [40, 110], [125, 110]], label: 'again', at: [46, 180] },
    no: { points: [[315, 110], [345, 110]], label: 'no', at: [318, 101] },
  },
  examples: [{ label: '0111 + 0001', input: [[0, 1, 1, 1], [0, 0, 0, 1]] }, { label: '0101 + 0011', input: [[0, 1, 0, 1], [0, 0, 1, 1]] }, { label: '1111 + 0001', input: [[1, 1, 1, 1], [0, 0, 0, 1]] }],
  trace([a, b]) {
    const sum = []
    let carry = 0
    const frames = [{ at: 'start', via: null, vars: { a: a.join(''), b: b.join(''), sum: '—', carry }, say: 'Nothing carries into the rightmost column.' }]
    let via = 'in'
    for (let i = a.length - 1; i >= 0; i--) {
      frames.push({ at: 'more', via, vars: { column: i, a: a[i], b: b[i], carry }, say: `Column ${i}: ${a[i]} + ${b[i]} + carry ${carry}.` })
      const total = a[i] + b[i] + carry
      const digit = total % 2, out = total >> 1
      frames.push({ at: 'fa', via: 'yes', vars: { column: i, total, digit, carryOut: out }, say: `${a[i]} + ${b[i]} + ${carry} = ${total}, which is ${out}${digit} in binary: digit ${digit}, carry ${out}.` })
      sum.unshift(digit)
      carry = out
      frames.push({ at: 'rec', via: 'rec', vars: { sum: sum.join(''), carry }, say: carry ? 'The carry goes into the next column to the left.' : 'Nothing carries.' })
      via = 'again'
    }
    frames.push({ at: 'more', via, vars: { sum: sum.join(''), carry }, say: 'No columns left.' })
    frames.push({ at: 'ret', via: 'no', vars: { sum: sum.join(''), carry }, say: carry ? `Sum ${sum.join('')} with a carry out of the last column: the true answer needs one more wire.` : `Sum ${sum.join('')}.` })
    return frames
  },
}

const glitch = {
  title: 'andWave(a, notWave(a, d), 0)',
  width: 470, height: 330,
  blocks: {
    tick: { kind: 'data', box: [120, 10, 220, 36], text: 'next tick t' },
    a: { kind: 'data', box: [20, 80, 190, 40], text: 'A at tick t\n(the input now)' },
    not: { kind: 'data', box: [250, 80, 200, 40], text: 'NOT A at tick t:\nits answer to tick t − d' },
    both: { kind: 'check', diamond: [235, 180, 110, 32], text: 'AND: both inputs\nlive?' },
    lit: { kind: 'refuse', box: [30, 240, 170, 40], text: 'output live\n(a glitch)' },
    dark: { kind: 'done', box: [270, 240, 170, 40], text: 'output dead\n(as it should be)' },
  },
  edges: {
    toA: { points: [[180, 46], [180, 62], [115, 62], [115, 80]] },
    toNot: { points: [[280, 46], [280, 62], [350, 62], [350, 80]] },
    aIn: { points: [[115, 120], [115, 180], [125, 180]] },
    notIn: { points: [[350, 120], [350, 180], [345, 180]] },
    yes: { points: [[235, 212], [235, 225], [115, 225], [115, 240]], label: 'yes', at: [150, 220] },
    no: { points: [[235, 212], [235, 225], [355, 225], [355, 240]], label: 'no', at: [300, 220] },
    nextLit: { points: [[30, 260], [8, 260], [8, 28], [120, 28]] },
    nextDark: { points: [[440, 260], [462, 260], [462, 28], [340, 28]] },
  },
  examples: [{ label: 'NOT delay 2', input: 2 }, { label: 'NOT delay 1', input: 1 }, { label: 'NOT delay 0', input: 0 }],
  trace(d) {
    const T = 8, ON = 3
    const a = Array.from({ length: T }, (_, t) => t >= ON)
    const notA = a.map((_, t) => !a[Math.max(0, t - d)])
    const frames = []
    let via = null
    for (let t = 0; t < T; t++) {
      const out = a[t] && notA[t]
      frames.push({ at: 'tick', via, vars: { t, d }, say: t === ON ? `Tick ${t}: A switches on.` : `Tick ${t}.` })
      frames.push({ at: 'a', via: 'toA', vars: { t, A: bit(a[t]) }, say: `A is ${a[t] ? 'live' : 'dead'}.` })
      const seen = Math.max(0, t - d)
      frames.push({ at: 'not', via: 'toNot', vars: { t, A: bit(a[t]), 'NOT A': bit(notA[t]) }, say: d === 0 ? `The NOT answers at once: ${bit(notA[t])}.` : `The NOT's arm shows its answer to tick ${seen}, when A was ${bit(a[seen])}: ${bit(notA[t])}.${a[t] && notA[t] ? ' Its arm hasn\'t moved yet.' : ''}` })
      frames.push({ at: 'both', via: ['aIn', 'notIn'], vars: { A: bit(a[t]), 'NOT A': bit(notA[t]) }, say: out ? 'Both of AND\'s inputs are live.' : 'At least one of AND\'s inputs is dead.' })
      frames.push(out ? { at: 'lit', via: 'yes', vars: { t, out: 1 }, say: 'The output flashes on: A AND NOT A is live, which logic says can never happen.' } : { at: 'dark', via: 'no', vars: { t, out: 0 }, say: 'Output dead.' })
      via = out ? 'nextLit' : 'nextDark'
    }
    return frames
  },
}

const HEX = '0123456789ABCDEF'

const fromBase = {
  title: 'fromBase(text, base)',
  width: 440, height: 280,
  blocks: {
    start: { kind: 'data', box: [110, 10, 200, 36], text: 'value = 0' },
    more: { kind: 'check', diamond: [210, 100, 95, 30], text: 'another digit?' },
    step: { kind: 'data', box: [90, 165, 240, 44], text: 'd = DIGITS.indexOf(digit)\nvalue = value × base + d' },
    ret: { kind: 'done', box: [330, 82, 100, 36], text: 'return value' },
  },
  edges: {
    in: { points: [[210, 46], [210, 70]] },
    yes: { points: [[210, 130], [210, 165]], label: 'yes', at: [220, 152] },
    again: { points: [[90, 187], [40, 187], [40, 100], [115, 100]], label: 'again', at: [46, 150] },
    no: { points: [[305, 100], [330, 100]], label: 'no', at: [306, 91] },
  },
  examples: [{ label: "'B6', 16", input: ['B6', 16] }, { label: "'407', 10", input: ['407', 10] }, { label: "'1101', 2", input: ['1101', 2] }, { label: "'FFF', 16", input: ['FFF', 16] }],
  trace([text, base]) {
    let value = 0
    const frames = [{ at: 'start', via: null, vars: { text, base, value }, say: `Read ${text} in base ${base}. Nothing read yet: 0.` }]
    let via = 'in'
    ;[...text.toUpperCase()].forEach((ch, i) => {
      frames.push({ at: 'more', via, vars: { read: text.slice(0, i) || '—', next: ch, value }, say: `Next digit: ${ch}.` })
      const d = HEX.indexOf(ch), before = value
      value = value * base + d
      frames.push({ at: 'step', via: 'yes', vars: { digit: ch, d, value }, say: `${ch} is worth ${d}. ${before} × ${base} + ${d} = ${value}: every digit read so far moved up one place, worth ${base} times more.` })
      via = 'again'
    })
    frames.push({ at: 'more', via, vars: { value }, say: 'Every digit read.' })
    frames.push({ at: 'ret', via: 'no', vars: { result: value }, say: `${text} in base ${base} is ${value}.` })
    return frames
  },
}

const upperCase = {
  title: 'upperCase(text)',
  width: 480, height: 300,
  blocks: {
    start: { kind: 'data', box: [130, 10, 220, 36], text: 'codes = textToCodes(text)' },
    more: { kind: 'check', diamond: [240, 95, 90, 28], text: 'another code c?' },
    small: { kind: 'check', diamond: [240, 175, 90, 28], text: 'c from 97 to 122?' },
    sub: { kind: 'data', box: [140, 240, 200, 40], text: 'c = c − 32\n(clear the 32 bit)' },
    ret: { kind: 'done', box: [345, 77, 130, 36], text: 'codesToText(codes)' },
  },
  edges: {
    in: { points: [[240, 46], [240, 67]] },
    yes: { points: [[240, 123], [240, 147]], label: 'yes', at: [250, 139] },
    lower: { points: [[240, 203], [240, 240]], label: 'yes', at: [250, 225] },
    again: { points: [[140, 260], [40, 260], [40, 95], [150, 95]], label: 'next', at: [46, 190] },
    keep: { points: [[150, 175], [90, 175], [90, 95]], label: 'no: keep', at: [94, 168] },
    no: { points: [[330, 95], [345, 95]], label: 'no', at: [331, 86] },
  },
  examples: [{ label: "'Hi, b2'", input: 'Hi, b2' }, { label: "'abc'", input: 'abc' }, { label: "'OK!'", input: 'OK!' }],
  trace(text) {
    const codes = [...text].map(ch => ch.charCodeAt(0))
    const frames = [{ at: 'start', via: null, vars: { text, codes: codes.join(', ') }, say: `${text} as codes: ${codes.join(', ')}.` }]
    let via = 'in'
    codes.forEach((c, i) => {
      const ch = String.fromCharCode(c)
      frames.push({ at: 'more', via, vars: { i, c, char: ch }, say: `Code ${c}, the character ${ch}.` })
      const lower = c >= 97 && c <= 122
      frames.push({ at: 'small', via: 'yes', vars: { c, char: ch }, say: lower ? `${c} is a small letter (97 to 122).` : `${c} is not a small letter: it stays.` })
      if (lower) {
        codes[i] = c - 32
        frames.push({ at: 'sub', via: 'lower', vars: { c: codes[i], char: String.fromCharCode(c - 32) }, say: `${c} − 32 = ${c - 32}: ${ch} becomes ${String.fromCharCode(c - 32)}.` })
        via = 'again'
      } else via = 'keep'
    })
    frames.push({ at: 'more', via, vars: { codes: codes.join(', ') }, say: 'Every code looked at.' })
    frames.push({ at: 'ret', via: 'no', vars: { result: String.fromCharCode(...codes) }, say: `The codes ${codes.join(', ')} read back as ${String.fromCharCode(...codes)}.` })
    return frames
  },
}

export const FLOWS1 = { loop, table, allOn, xor, fromTable, fromBits, fromBase, upperCase, ripple, glitch }
