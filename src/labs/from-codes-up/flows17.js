// Flow charts for the "going deeper" lessons (steps/deeper.js), in the form described in flows.js. Each
// trace re-does the lesson's function step by step, so the values match what the learner's code gives.
import { loopChart } from './flows7.js'

/**
 * A straight chart with no loop: boxes and questions one under another. A question's "yes" leaves to the
 * right, to its exit box; "no" carries on down. The edge into item i is `e<i>`, a question's exit `x<i>`.
 */
function chain(title, items) {
  const blocks = {}, edges = {}
  let y = 10, prevBottom = null, prevAsk = false
  items.forEach((item, i) => {
    const h = item.tall ? 56 : 44
    if (prevBottom !== null) edges[`e${i}`] = { points: [[200, prevBottom], [200, y]], ...(prevAsk ? { label: 'no', at: [208, prevBottom + 14] } : {}) }
    if (item.exit) {
      blocks[item.id] = { kind: 'check', diamond: [200, y + 26, 120, 26], text: item.text }
      blocks[item.exit.id] = { kind: item.exit.kind ?? 'done', box: [350, y + 8, 120, 36], text: item.exit.text }
      edges[`x${i}`] = { points: [[320, y + 26], [350, y + 26]], label: 'yes', at: [324, y + 18] }
      prevBottom = y + 52
    } else {
      blocks[item.id] = { kind: item.kind ?? 'data', box: [70, y, 260, h], text: item.text }
      prevBottom = y + h
    }
    prevAsk = Boolean(item.exit)
    y = prevBottom + 26
  })
  return { title, width: 480, height: prevBottom + 10, blocks, edges }
}

// ── 1.11 cmosNand ──

const cmosNand = {
  ...chain('cmosNand(a, b)', [
    { id: 'nets', text: 'up = pSwitch(a) || pSwitch(b)\ndown = nSwitch(a) && nSwitch(b)' },
    { id: 'both', text: 'up and down?', exit: { id: 'short', text: "'short'", kind: 'refuse' } },
    { id: 'up', text: 'up?', exit: { id: 'one', text: 'output 1' } },
    { id: 'down', text: 'down?', exit: { id: 'zero', text: 'output 0' } },
    { id: 'float', text: "'float'", kind: 'refuse' },
  ]),
  examples: [{ label: 'a 1, b 1', input: [1, 1] }, { label: 'a 0, b 1', input: [0, 1] }, { label: 'a 0, b 0', input: [0, 0] }],
  trace([a, b]) {
    const up = a === 0 || b === 0, down = a === 1 && b === 1
    const vars = { a, b, up, down }
    const frames = [{ at: 'nets', via: null, vars, say: `p-switches close on 0: ${a === 0 || b === 0 ? 'at least one does, so the output is joined to live' : 'neither does'}. n-switches close on 1: ${down ? 'both do, so the output is joined to ground' : 'not both, so there is no path to ground'}.` }]
    frames.push({ at: 'both', via: 'e1', vars, say: up && down ? 'Both conduct: a short.' : 'Not both: no short.' })
    frames.push({ at: 'up', via: 'e2', vars, say: up ? 'The pull-up conducts.' : 'The pull-up is open.' })
    if (up) { frames.push({ at: 'one', via: 'x2', vars: { ...vars, output: 1 }, say: 'The output is joined to live: 1.' }); return frames }
    frames.push({ at: 'down', via: 'e3', vars, say: 'The pull-down conducts.' })
    frames.push({ at: 'zero', via: 'x3', vars: { ...vars, output: 0 }, say: 'The output is joined to ground: 0. Only a = b = 1 gets here: NAND.' })
    return frames
  },
}

// ── 2.9 arrivals ──

const ripple = n => {
  const gates = {}
  for (let i = 0; i < n; i++) {
    const from = [`a${i}`, `b${i}`, i === 0 ? 'cin' : `c${i}`]
    gates[`s${i}`] = { delay: 2, from }
    gates[`c${i + 1}`] = { delay: 2, from }
  }
  return gates
}

const arrivals = {
  ...loopChart('arrivals(gates, clkToQ)', 'time = {}', 'another gate\nnot yet timed?', [
    { id: 'inputs', text: 'each input\'s time:\na register output → clkToQ' },
    { id: 'set', text: 'time[g] = delay +\nthe latest input time' },
  ], 'return time'),
  examples: [{ label: '3-bit ripple, clkToQ 1', input: [3, 1] }, { label: '2-bit ripple, clkToQ 0', input: [2, 0] }],
  trace([n, clkToQ]) {
    const gates = ripple(n), time = {}
    const t = name => name in gates ? time[name] : clkToQ
    const frames = [{ at: 'init', via: null, vars: { clkToQ, gates: Object.keys(gates).join(' ') }, say: 'No gate has a time yet. Gates are taken in order, so a gate\'s inputs are always timed before it.' }]
    let via = 'a'
    for (const [name, g] of Object.entries(gates)) {
      frames.push({ at: 'cond', via, vars: { gate: name }, say: `${name} reads ${g.from.join(', ')}.` })
      frames.push({ at: 'inputs', via: 'y', vars: Object.fromEntries(g.from.map(f => [f, t(f)])), say: g.from.map(f => `${f} ${f in gates ? 'settles' : 'is a register output, settled'} at ${t(f)}`).join('; ') + '.' })
      const latest = Math.max(...g.from.map(t))
      time[name] = g.delay + latest
      frames.push({ at: 'set', via: 'e0', vars: { [name]: time[name] }, say: `${name} = ${g.delay} + ${latest} = ${time[name]}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Every gate is timed.' })
    frames.push({ at: 'done', via: 'n', vars: time, say: `The last gates settle at ${Math.max(...Object.values(time))}. Add the setup time for the shortest clock period.` })
    return frames
  },
}

// ── 4.7 runTuring ──

const INCREMENT = { start: { 0: ['0', 1, 'start'], 1: ['1', 1, 'start'], _: ['_', -1, 'carry'] }, carry: { 1: ['0', -1, 'carry'], 0: ['1', 1, 'halt'], _: ['1', 1, 'halt'] } }
const FLIP = { start: { 0: ['1', 1, 'start'], 1: ['0', 1, 'start'], _: ['_', 1, 'halt'] } }

const runTuring = {
  ...loopChart('runTuring(rules, tape)', "state = 'start'\nhead = 0, steps = 0", "not 'halt' and\nsteps < limit?", [
    { id: 'read', text: 'symbol = cells[head] (or _)\n[write, move, next] = rule' },
    { id: 'write', text: 'cells[head] = write\nhead += move, state = next' },
  ], 'return the tape'),
  examples: [{ label: 'INCREMENT, 1011', input: ['INCREMENT', '1011'] }, { label: 'INCREMENT, 11', input: ['INCREMENT', '11'] }, { label: 'FLIP, 10', input: ['FLIP', '10'] }],
  trace([name, tape]) {
    const rules = name === 'FLIP' ? FLIP : INCREMENT
    const cells = [...tape], show = () => cells.map((c, i) => i === head ? `[${c}]` : c).join('')
    let state = 'start', head = 0, steps = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { tape: show(), state }, say: `The tape holds ${tape}; the head is on the first cell (in brackets).` }]
    while (state !== 'halt') {
      frames.push({ at: 'cond', via, vars: { state, steps }, say: `State ${state}: not halted, keep going.` })
      const symbol = cells[head] ?? '_'
      const [write, move, next] = rules[state][symbol]
      frames.push({ at: 'read', via: 'y', vars: { tape: show(), symbol, rule: `[${write}, ${move}, ${next}]` }, say: `In ${state}, reading ${symbol}: write ${write}, move ${move > 0 ? 'right' : 'left'}, go to ${next}.` })
      cells[head] = write
      head += move
      if (head < 0) { cells.unshift('_'); head = 0 }
      state = next
      steps += 1
      if (head >= cells.length) cells.push('_')
      frames.push({ at: 'write', via: 'e0', vars: { tape: show(), state, steps }, say: `Wrote ${write}; the head is now on ${cells[head]}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: { state, steps }, say: 'State halt: stop.' })
    frames.push({ at: 'done', via: 'n', vars: { tape: cells.join('').replace(/^_+|_+$/g, ''), steps }, say: `Halted after ${steps} steps with ${cells.join('').replace(/^_+|_+$/g, '')} on the tape.` })
    return frames
  },
}

// ── 5.7 cacheAccess ──

const cacheAccess = {
  ...chain('cacheAccess(cache, address)', [
    { id: 'split', text: 'block = ⌊address ÷ blockSize⌋\nline = block mod lines' },
    { id: 'tag', text: 'tags[line] = block?', exit: { id: 'hit', text: 'hit' } },
    { id: 'miss', text: 'miss: tags[line] = block\n(the old block is pushed out)', kind: 'refuse' },
  ]),
  examples: [{ label: '0, 1, 8, 0, 40', input: [0, 1, 8, 0, 40] }, { label: '0, 32, 0', input: [0, 32, 0] }],
  trace(addresses) {
    const tags = [null, null, null, null], frames = []
    for (const address of addresses) {
      const block = Math.floor(address / 8), line = block % 4
      frames.push({ at: 'split', via: null, vars: { address, block, line, tags: JSON.stringify(tags) }, say: `Address ${address}: block ${address} ÷ 8 = ${block}, line ${block} mod 4 = ${line}.` })
      const hit = tags[line] === block
      frames.push({ at: 'tag', via: 'e1', vars: { 'tags[line]': tags[line], block }, say: hit ? `Line ${line} already holds block ${block}.` : `Line ${line} holds ${tags[line] === null ? 'nothing' : `block ${tags[line]}`}, not block ${block}.` })
      if (hit) frames.push({ at: 'hit', via: 'x1', vars: { result: 'hit' }, say: 'A hit: answered from the cache.' })
      else { tags[line] = block; frames.push({ at: 'miss', via: 'e2', vars: { result: 'miss', tags: JSON.stringify(tags) }, say: `A miss: block ${block} (addresses ${block * 8} to ${block * 8 + 7}) is fetched into line ${line}.` }) }
    }
    return frames
  },
}

// ── 6.7 translateAddress ──

const translateAddress = {
  ...chain('translateAddress(table, address, size, writing)', [
    { id: 'split', text: 'page = ⌊address ÷ size⌋\noffset = address mod size' },
    { id: 'none', text: 'no entry\nfor the page?', exit: { id: 'pf', text: 'page fault', kind: 'refuse' } },
    { id: 'ro', text: 'writing a\nread-only page?', exit: { id: 'pr', text: 'protection fault', kind: 'refuse' } },
    { id: 'phys', text: 'physical =\nframe × size + offset', kind: 'done' },
  ]),
  examples: [{ label: 'read 37', input: [37, false] }, { label: 'read 20', input: [20, false] }, { label: 'write 5', input: [5, true] }],
  trace([address, writing]) {
    const table = { 0: { frame: 3, write: false }, 2: { frame: 5, write: true } }
    const page = Math.floor(address / 16), offset = address % 16, entry = table[page]
    const frames = [{ at: 'split', via: null, vars: { address, page, offset, writing }, say: `${address} = ${page} × 16 + ${offset}: page ${page}, offset ${offset}. (Table: page 0 → frame 3, read-only; page 2 → frame 5.)` }]
    frames.push({ at: 'none', via: 'e1', vars: { entry: entry ? JSON.stringify(entry) : 'none' }, say: entry ? `Page ${page} is in frame ${entry.frame}.` : `Page ${page} has no entry.` })
    if (!entry) { frames.push({ at: 'pf', via: 'x1', vars: { fault: 'page' }, say: 'Page fault: the kernel runs, brings the page in, and the access is tried again.' }); return frames }
    frames.push({ at: 'ro', via: 'e2', vars: { writing, 'entry.write': entry.write }, say: writing && !entry.write ? 'A write to a read-only page.' : writing ? 'A write, and the page allows it.' : 'A read: always allowed.' })
    if (writing && !entry.write) { frames.push({ at: 'pr', via: 'x2', vars: { fault: 'protection' }, say: 'Protection fault: the kernel stops the program.' }); return frames }
    frames.push({ at: 'phys', via: 'e3', vars: { physical: entry.frame * 16 + offset }, say: `${entry.frame} × 16 + ${offset} = ${entry.frame * 16 + offset}.` })
    return frames
  },
}

// ── 8.7 syndrome ──

const GROUPS = { 1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7] }
const syndrome = {
  ...loopChart('syndrome(c)', 's = 0', 'another group:\n1, 2, then 4?', [
    { id: 'xor', text: 'parity = XOR of the\nbits in the group' },
    { id: 'add', text: 'odd (1): s = s + group\neven (0): s stays' },
  ], 'return s'),
  examples: [{ label: 'bit 6 flipped', input: [0, 1, 1, 0, 0, 0, 1] }, { label: 'no damage', input: [0, 1, 1, 0, 0, 1, 1] }, { label: 'bit 3 flipped', input: [0, 1, 0, 0, 0, 1, 1] }],
  trace(c) {
    const frames = [{ at: 'init', via: null, vars: { c: c.join('') }, say: 'Each group is checked again, its own check bit included. An undamaged group has an even number of 1s.' }]
    let s = 0, via = 'a'
    for (const [g, positions] of Object.entries(GROUPS)) {
      frames.push({ at: 'cond', via, vars: { group: g }, say: `Group ${g}: positions ${positions.join(', ')}.` })
      const bits = positions.map(k => c[k - 1]), parity = bits.reduce((x, y) => x ^ y)
      frames.push({ at: 'xor', via: 'y', vars: { bits: bits.join(' '), parity }, say: `${bits.join(' ^ ')} = ${parity}: ${parity ? 'an odd number of 1s, so this group fails' : 'even, so it passes'}.` })
      if (parity) s += Number(g)
      frames.push({ at: 'add', via: 'e0', vars: { s }, say: parity ? `s = ${s}.` : `s stays ${s}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'All three groups checked.' })
    frames.push({ at: 'done', via: 'n', vars: { s }, say: s ? `The failing groups add to ${s}: bit ${s} is the damaged one.` : 'No group fails: no damage.' })
    return frames
  },
}

// ── 10.7 roundTo ──

const roundTo = {
  ...chain('roundTo(x, bits)', [
    { id: 'zero', text: 'x = 0?', exit: { id: 'z', text: 'return 0' } },
    { id: 'exp', text: 'exp = ⌊log₂ |x|⌋\n(where the point goes)' },
    { id: 'scale', text: 'scale = 2^(bits − 1 − exp)' },
    { id: 'round', text: 'return round(x × scale)\n÷ scale', kind: 'done' },
  ]),
  examples: [{ label: '0.1, 4 digits', input: [0.1, 4] }, { label: '6.5, 2 digits', input: [6.5, 2] }, { label: '0', input: [0, 4] }],
  trace([x, bits]) {
    const frames = [{ at: 'zero', via: null, vars: { x, bits }, say: x === 0 ? 'Zero has no leading 1 to scale by.' : `${x} is not 0.` }]
    if (x === 0) { frames.push({ at: 'z', via: 'x0', vars: { result: 0 }, say: 'Zero is held exactly.' }); return frames }
    const exp = Math.floor(Math.log2(Math.abs(x))), scale = 2 ** (bits - 1 - exp), result = Math.round(x * scale) / scale
    frames.push({ at: 'exp', via: 'e1', vars: { exp }, say: `2^${exp} = ${2 ** exp} ≤ ${x} < ${2 ** (exp + 1)}: the leading 1 is worth 2^${exp}.` })
    frames.push({ at: 'scale', via: 'e2', vars: { scale }, say: `Multiplying by ${scale} puts the ${bits} digits to keep in front of the point.` })
    frames.push({ at: 'round', via: 'e3', vars: { 'x × scale': x * scale, rounded: Math.round(x * scale), result }, say: `${x} × ${scale} = ${x * scale}, rounded to ${Math.round(x * scale)}, ÷ ${scale} = ${result}.` })
    return frames
  },
}

// ── 10.8 drawLine ──

const drawLine = {
  ...loopChart('drawLine(x0, y0, x1, y1)', 'n = the longer distance\ni = 0', 'i ≤ n ?', [
    { id: 'pt', text: 't = i / n; x, y = start +\nt × change, each rounded' },
    { id: 'plot', text: 'plotPixel(x, y)\ni = i + 1' },
  ], 'done'),
  examples: [{ label: '(0, 0) to (6, 2)', input: [0, 0, 6, 2] }, { label: '(0, 0) to (2, 4)', input: [0, 0, 2, 4] }],
  trace([x0, y0, x1, y1]) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), lit = []
    const frames = [{ at: 'init', via: null, vars: { n }, say: `x changes by ${Math.abs(x1 - x0)}, y by ${Math.abs(y1 - y0)}: ${n} steps along ${Math.abs(x1 - x0) >= Math.abs(y1 - y0) ? 'x' : 'y'}, ${n + 1} pixels.` }]
    let via = 'a'
    for (let i = 0; i <= n; i++) {
      frames.push({ at: 'cond', via, vars: { i, n }, say: `${i} ≤ ${n}: another pixel.` })
      const t = n === 0 ? 0 : i / n, ex = x0 + (x1 - x0) * t, ey = y0 + (y1 - y0) * t
      const x = Math.round(ex), y = Math.round(ey)
      frames.push({ at: 'pt', via: 'y', vars: { t: +t.toFixed(3), x: `${+ex.toFixed(3)} → ${x}`, y: `${+ey.toFixed(3)} → ${y}` }, say: `${i}/${n} of the way: (${+ex.toFixed(2)}, ${+ey.toFixed(2)}), rounded to pixel (${x}, ${y}).` })
      lit.push(`(${x},${y})`)
      frames.push({ at: 'plot', via: 'e0', vars: { lit: lit.join(' ') }, say: `Pixel (${x}, ${y}) lit.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: { i: n + 1, n }, say: `${n + 1} > ${n}: every step done.` })
    frames.push({ at: 'done', via: 'n', vars: { pixels: n + 1 }, say: `${n + 1} pixels, one per step, with no gaps.` })
    return frames
  },
}

export const FLOWS17 = { cmosNand, arrivals, runTuring, cacheAccess, translateAddress, syndrome, roundTo, drawLine }
