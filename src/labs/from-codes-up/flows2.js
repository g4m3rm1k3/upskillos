// Stage 2's fixed flow charts, in the form described in flows.js. The traces run their own small copy
// of the simulator (one tick per step, every gate reading the old values) so they match the learner's.

const show = v => JSON.stringify(v)
const G = { NOT: a => !a, AND: (a, b) => !!(a && b), OR: (a, b) => !!(a || b), NAND: (a, b) => !(a && b) }
const stepSim = (c, v) => { const n = { ...v }; for (const [w, p] of Object.entries(c)) n[w] = G[p.gate](...p.ins.map(x => v[x])); return n }
const bits = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x ? 1 : 0]))
const SR = { q: { gate: 'NAND', ins: ['notS', 'qBar'] }, qBar: { gate: 'NAND', ins: ['notR', 'q'] } }
const TWO_NOTS = { x: { gate: 'NOT', ins: ['y'] }, y: { gate: 'NOT', ins: ['x'] } }

const step = {
  title: 'step(circuit, values)',
  width: 460, height: 300,
  blocks: {
    start: { kind: 'data', box: [110, 10, 220, 40], text: 'next = a copy of values\n(inputs keep theirs)' },
    more: { kind: 'check', diamond: [220, 100, 95, 30], text: 'another gate?' },
    read: { kind: 'data', box: [100, 155, 240, 40], text: 'ins = its input wires,\nread from values (old)' },
    ans: { kind: 'data', box: [100, 225, 240, 40], text: 'next[wire] =\nGATES[gate](...ins)' },
    ret: { kind: 'done', box: [345, 82, 105, 36], text: 'return next' },
  },
  edges: {
    in: { points: [[220, 50], [220, 70]] },
    yes: { points: [[220, 130], [220, 155]], label: 'yes', at: [230, 147] },
    calc: { points: [[220, 195], [220, 225]] },
    again: { points: [[100, 245], [40, 245], [40, 100], [125, 100]], label: 'again', at: [46, 180] },
    no: { points: [[315, 100], [345, 100]], label: 'no', at: [318, 91] },
  },
  examples: [
    { label: 'SR latch, notS pulled', input: ['sr', { notS: false, notR: true, q: false, qBar: true }] },
    { label: 'two NOTs in a ring', input: ['nots', { x: true, y: true }] },
  ],
  trace([which, values]) {
    const circuit = which === 'sr' ? SR : TWO_NOTS
    const next = { ...values }
    const frames = [{ at: 'start', via: null, vars: { values: show(bits(values)), next: show(bits(next)) }, say: 'next starts as a copy. Gates will overwrite their own wires in it; input wires keep their values.' }]
    let via = 'in'
    for (const [wire, part] of Object.entries(circuit)) {
      frames.push({ at: 'more', via, vars: { wire, gate: part.gate, ins: part.ins.join(', ') }, say: `The ${part.gate} driving ${wire}, fed by ${part.ins.join(' and ')}.` })
      const ins = part.ins.map(n => values[n])
      frames.push({ at: 'read', via: 'yes', vars: { wire, ins: show(ins.map(Number)) }, say: `Read from values, the old ones: ${part.ins.map((n, i) => `${n} = ${Number(ins[i])}`).join(', ')}.${part.ins.some(n => n in circuit && next[n] !== values[n]) ? ' (next already holds a new value for one of these, but this gate must not see it.)' : ''}` })
      next[wire] = G[part.gate](...ins)
      frames.push({ at: 'ans', via: 'calc', vars: { wire, answer: Number(next[wire]), next: show(bits(next)) }, say: `${part.gate}(${ins.map(Number).join(', ')}) = ${Number(next[wire])}. Written into next, not values.` })
      via = 'again'
    }
    frames.push({ at: 'more', via, vars: { next: show(bits(next)) }, say: 'Every gate has answered.' })
    frames.push({ at: 'ret', via: 'no', vars: { values: show(bits(values)), next: show(bits(next)) }, say: 'One tick later, every gate\'s answer appears at once.' })
    return frames
  },
}

const settle = {
  title: 'settle(circuit, values, limit)',
  width: 485, height: 360,
  blocks: {
    start: { kind: 'data', box: [120, 10, 200, 36], text: 'now = values, t = 0' },
    more: { kind: 'check', diamond: [220, 95, 80, 28], text: 't < limit ?' },
    stp: { kind: 'data', box: [120, 145, 200, 36], text: 'next = step(circuit, now)' },
    same: { kind: 'check', diamond: [220, 225, 95, 30], text: 'next same as now?' },
    done: { kind: 'done', box: [345, 205, 130, 40], text: 'return\n{ values, ticks }' },
    adv: { kind: 'data', box: [120, 290, 200, 40], text: 'now = next\nt = t + 1' },
    fail: { kind: 'refuse', box: [345, 77, 125, 36], text: 'return null\n(never settled)' },
  },
  edges: {
    in: { points: [[220, 46], [220, 67]] },
    yes: { points: [[220, 123], [220, 145]], label: 'yes', at: [230, 138] },
    cmp: { points: [[220, 181], [220, 195]] },
    same: { points: [[315, 225], [345, 225]], label: 'yes', at: [318, 216] },
    diff: { points: [[220, 255], [220, 290]], label: 'no', at: [230, 276] },
    again: { points: [[120, 310], [40, 310], [40, 95], [140, 95]], label: 'again', at: [46, 200] },
    out: { points: [[300, 95], [345, 95]], label: 'no', at: [306, 86] },
  },
  examples: [
    { label: 'set the latch', input: [{ notS: false, notR: true, q: false, qBar: true }, 10] },
    { label: 'release the forbidden state', input: [{ notS: true, notR: true, q: true, qBar: true }, 4] },
  ],
  trace([values, limit]) {
    let now = values
    const frames = [{ at: 'start', via: null, vars: { now: show(bits(now)), t: 0, limit }, say: 'Start from the given values.' }]
    let via = 'in'
    for (let t = 0; ; t++) {
      frames.push({ at: 'more', via, vars: { t, limit }, say: t < limit ? `Tick ${t}.` : `${limit} ticks and still changing.` })
      if (t >= limit) { frames.push({ at: 'fail', via: 'out', vars: { result: 'null' }, say: 'Give up: this circuit may never settle.' }); break }
      const next = stepSim(SR, now)
      frames.push({ at: 'stp', via: 'yes', vars: { now: show(bits(now)), next: show(bits(next)) }, say: 'Every gate answers the current values.' })
      const same = Object.keys(now).every(k => now[k] === next[k])
      const changed = Object.keys(now).filter(k => now[k] !== next[k])
      frames.push({ at: 'same', via: 'cmp', vars: { changed: changed.join(', ') || 'nothing' }, say: same ? 'Nothing changed in this tick.' : `${changed.join(' and ')} changed.` })
      if (same) { frames.push({ at: 'done', via: 'same', vars: { values: show(bits(now)), ticks: t }, say: `Settled after ${t} tick${t === 1 ? '' : 's'}: q = ${Number(now.q)}. Nothing will change again unless an input does.` }); break }
      now = next
      frames.push({ at: 'adv', via: 'diff', vars: { now: show(bits(now)), t: t + 1 }, say: 'Keep going from the new values.' })
      via = 'again'
    }
    return frames
  },
}

const D = { notD: { gate: 'NOT', ins: ['d'] }, notS: { gate: 'NAND', ins: ['d', 'en'] }, notR: { gate: 'NAND', ins: ['notD', 'en'] }, q: { gate: 'NAND', ins: ['notS', 'qBar'] }, qBar: { gate: 'NAND', ins: ['notR', 'q'] } }

const dlatch = {
  title: 'D_LATCH, one capture',
  width: 480, height: 300,
  blocks: {
    inputs: { kind: 'data', box: [10, 120, 90, 50], text: 'd, en\n(inputs)' },
    notD: { kind: 'data', box: [140, 220, 110, 36], text: 'notD = NOT d' },
    notS: { kind: 'data', box: [140, 40, 140, 36], text: 'notS = NAND(d, en)' },
    notR: { kind: 'data', box: [140, 150, 140, 36], text: 'notR =\nNAND(notD, en)' },
    q: { kind: 'done', box: [330, 40, 140, 36], text: 'q =\nNAND(notS, qBar)' },
    qBar: { kind: 'done', box: [330, 150, 140, 36], text: 'qBar =\nNAND(notR, q)' },
  },
  edges: {
    toS: { points: [[100, 135], [120, 135], [120, 58], [140, 58]] },
    toD: { points: [[100, 160], [120, 160], [120, 238], [140, 238]] },
    toR: { points: [[195, 220], [195, 186]] },
    sq: { points: [[280, 58], [330, 58]] },
    rq: { points: [[280, 168], [330, 168]] },
    cross1: { points: [[400, 76], [400, 150]] },
    cross2: { points: [[420, 150], [420, 76]] },
  },
  examples: [
    { label: 'd = 1, en goes live', input: [true, { d: true, en: false, notD: false, notS: true, notR: true, q: false, qBar: true }] },
    { label: 'd = 0, en goes live', input: [false, { d: false, en: false, notD: true, notS: true, notR: true, q: true, qBar: false }] },
  ],
  trace([d, start]) {
    const VIA = { notS: 'toS', notR: 'toR', notD: 'toD', q: 'sq', qBar: 'rq' }
    let v = { ...start, d, en: true }
    const frames = [{ at: 'inputs', via: null, vars: bits(v), say: `The latch holds ${Number(start.q)}. d is ${Number(d)}, and now en goes live.` }]
    for (let t = 1; t <= 6; t++) {
      const n = stepSim(D, v)
      const changed = Object.keys(D).filter(k => n[k] !== v[k])
      v = n
      if (!changed.length) { frames.push({ at: 'q', via: null, vars: { tick: t, ...bits(v) }, say: `Tick ${t}: nothing changes. The latch holds ${Number(v.q)}, which is d.` }); break }
      changed.forEach(k => {
        const why = { notS: `notS = NAND(d=${Number(v.d)}, en=1) = ${Number(v.notS)}${v.notS ? '' : ': it pulls the latch\'s set input dead'}.`, notR: `notR = NAND(notD=${Number(v.notD)}, en=1) = ${Number(v.notR)}${v.notR ? '' : ': it pulls the latch\'s reset input dead'}.`, notD: `notD = ${Number(v.notD)}.`, q: `q = NAND(notS, qBar) = ${Number(v.q)}.`, qBar: `qBar = NAND(notR, q) = ${Number(v.qBar)}.` }[k]
        frames.push({ at: k, via: k === 'q' && changed.includes('qBar') ? ['sq', 'cross2'] : k === 'qBar' ? ['rq', 'cross1'] : VIA[k], vars: { tick: t, ...bits(v) }, say: `Tick ${t}: ${why}` })
      })
    }
    return frames
  },
}

const edge = {
  title: 'flipFlop: one clock cycle',
  width: 470, height: 330,
  blocks: {
    low: { kind: 'data', box: [60, 10, 340, 50], text: 'clock dead: master OPEN, follows d\nslave CLOSED, holds the output' },
    rise: { kind: 'check', diamond: [230, 110, 110, 28], text: 'rising edge' },
    high: { kind: 'data', box: [60, 165, 340, 50], text: 'clock live: master CLOSED, holds\nslave OPEN, copies master to output' },
    fall: { kind: 'check', diamond: [230, 265, 110, 28], text: 'falling edge' },
    out: { kind: 'done', box: [10, 92, 100, 36], text: 'output\nchanges' },
  },
  edges: {
    a: { points: [[230, 60], [230, 82]] },
    b: { points: [[230, 138], [230, 165]] },
    c: { points: [[230, 215], [230, 237]] },
    d: { points: [[340, 265], [440, 265], [440, 35], [400, 35]] },
    e: { points: [[120, 110], [110, 110]] },
  },
  examples: [
    { label: 'd 1 at the edge', input: [[0, 1], [1, 0]] },
    { label: 'd pulses while live', input: [[0, 0], [0, 1], [0, 0]] },
  ],
  trace(cycles) {
    let master = false, out = false
    const frames = []
    cycles.forEach(([dLow, dHigh], k) => {
      master = !!dLow
      frames.push({ at: 'low', via: k ? 'd' : null, vars: { cycle: k + 1, d: dLow, master: Number(master), output: Number(out) }, say: `Cycle ${k + 1}, clock dead. d = ${dLow}: the master follows it. The slave is closed, so the output stays ${Number(out)}.` })
      frames.push({ at: 'rise', via: 'a', vars: { cycle: k + 1, d: dLow, master: Number(master), output: Number(out) }, say: `The clock rises. At this instant the master closes on d = ${dLow}.` })
      const changed = out !== master
      out = master
      if (changed) frames.push({ at: 'out', via: 'e', vars: { output: Number(out) }, say: `The slave opens and copies the master: the output becomes ${Number(out)}.` })
      frames.push({ at: 'high', via: 'b', vars: { cycle: k + 1, d: dHigh, master: Number(master), output: Number(out) }, say: dHigh !== dLow ? `Clock live. d changes to ${dHigh}, but the master is closed and ignores it. The output stays ${Number(out)}.` : `Clock live. The output is ${Number(out)}.` })
      frames.push({ at: 'fall', via: 'c', vars: { cycle: k + 1, output: Number(out) }, say: 'The clock falls: the slave closes, holding the output, and the master opens again.' })
    })
    return frames
  },
}

export const FLOWS2 = { step, settle, dlatch, edge }
