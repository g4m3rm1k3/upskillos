// Practice and mastery (Phase 2, item 8). Three kinds of practice, all of them doing rather than reading:
//   DRILLS    fresh questions from generators: new numbers, new circuits, new programs every time. Every
//             answer comes with the worked reasoning, and a skill is mastered after three right in a row
//             with no hint. Tally questions are answered by the lab's own compiler and processor.
//   REBUILDS  a function you built, taken out of your project: write it again from its description, and
//             the lesson's checks judge it.
//   GATES     build a circuit from as few NAND gates as you can, against the best known count.
import { runDirect } from '../grapher-lab/runner-core.js'
import { STEPS, codeOf } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'

let labSource = null
const lab = () => (labSource ??= joinFiles(referenceFiles(STEPS.length - 1)).source)
/** One call on the lab's finished machine: the value, or throws its error. */
export function onMachine(call) {
  const [r] = runDirect(lab(), [call])
  if (!r?.ok) throw new Error(r?.error ?? 'no result')
  return r.value
}

/** A small seeded random generator (mulberry32): the same seed always gives the same questions. */
export function rng(seed) {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6D2B79F5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1))
  return { next, int, pick: list => list[int(0, list.length - 1)] }
}

const bitsOf = (n, width) => Array.from({ length: width }, (_, i) => (n >> (width - 1 - i)) & 1)
const wires = width => Array.from({ length: width }, (_, i) => `wire ${width - 1 - i}`)

// ── The drills. Each gen(r) → { prompt, kind, answer, hint, why, labels?, options?, code? } ──

export const SKILLS = [
  {
    id: 'binary-read', title: 'Read a binary number', lesson: 'fcu-1-6-binary',
    gen(r) {
      const width = r.int(5, 8), n = r.int(2 ** (width - 2), 2 ** width - 1), bits = bitsOf(n, width)
      const parts = bits.map((b, i) => b ? 2 ** (width - 1 - i) : 0).filter(Boolean)
      return { prompt: `What number is **${bits.join('')}**? (The leftmost wire is wire ${width - 1}.)`, kind: 'number', answer: n,
        hint: 'Write each wire\'s worth above it: 1, 2, 4, 8, ... from the right. Add the worths of the live wires.',
        why: parts.length === 1 ? `Only one wire is live, and it is worth ${n}.` : `The live wires are worth ${parts.join(' + ')} = ${n}.` }
    },
  },
  {
    id: 'binary-write', title: 'Write a number in binary', lesson: 'fcu-1-6-binary',
    gen(r) {
      const width = r.int(5, 7), n = r.int(5, 2 ** width - 1), bits = bitsOf(n, width)
      const steps = []
      let left = n
      for (let k = width - 1; k >= 0; k--) if (left >= 2 ** k) { steps.push(`${left} − ${2 ** k} = ${left - 2 ** k} (wire ${k} live)`); left -= 2 ** k }
      return { prompt: `Set the ${width} wires to **${n}**.`, kind: 'bits', labels: wires(width), answer: bits,
        hint: `Start at the top wire, worth ${2 ** (width - 1)}. If it fits in what's left, make it live and take it away.`,
        why: `${steps.join('; ')}. So ${bits.join('')}.` }
    },
  },
  {
    id: 'add-binary', title: 'Add in binary, with carries', lesson: 'fcu-1-7-adder',
    gen(r) {
      const a = r.int(5, 40), b = r.int(5, 23), sum = (a + b) % 64
      const A = bitsOf(a, 6), B = bitsOf(b, 6)
      let carry = 0
      const cols = []
      for (let i = 5; i >= 0; i--) { const t = A[i] + B[i] + carry; cols.unshift(`${A[i]} + ${B[i]} + ${carry} = ${t}: write ${t % 2}, carry ${t >> 1}`); carry = t >> 1 }
      return { prompt: `Add **${A.join('')}** and **${B.join('')}** on 6 wires.`, kind: 'bits', labels: wires(6), answer: bitsOf(sum, 6),
        hint: 'Work from the right. Each column adds two bits and the carry from the column to its right: write the ones digit of the total, carry the twos digit.',
        why: `Column by column, right to left: ${cols.slice().reverse().join('; ')}. That is ${a} + ${b} = ${a + b}${a + b > 63 ? `, and the last carry falls off: ${sum}` : ''}.` }
    },
  },
  {
    id: 'negative', title: 'Negative numbers on 8 wires', lesson: 'fcu-2-7-alu',
    gen(r) {
      const k = r.int(2, 90), flipped = 255 - k, answer = bitsOf(256 - k, 8)
      return { prompt: `What pattern does **−${k}** have on 8 wires?`, kind: 'bits', labels: wires(8), answer,
        hint: `Write ${k} in binary, flip every wire, then add 1.`,
        why: `${k} is ${bitsOf(k, 8).join('')}. Flipped: ${bitsOf(flipped, 8).join('')} (${flipped}). Plus 1: ${answer.join('')} (${256 - k}). Adding it to anything goes round the 256-wheel to ${k} less.` }
    },
  },
  {
    id: 'truth', title: 'A circuit\'s truth table', lesson: 'fcu-1-5-tables',
    gen(r) {
      const terms = [['a AND b', (a, b) => a & b], ['a OR c', (a, b, c) => a | c], ['NOT b', (a, b) => 1 - b], ['b AND NOT c', (a, b, c) => b & (1 - c)], ['NOT a AND c', (a, b, c) => (1 - a) & c], ['a AND b AND c', (a, b, c) => a & b & c]]
      const [t1, f1] = r.pick(terms)
      let [t2, f2] = r.pick(terms)
      if (t2 === t1) [t2, f2] = terms[(terms.findIndex(t => t[0] === t1) + 1) % terms.length]
      const join = r.pick(['OR', 'AND'])
      const f = (a, b, c) => join === 'OR' ? f1(a, b, c) | f2(a, b, c) : f1(a, b, c) & f2(a, b, c)
      const rows = Array.from({ length: 8 }, (_, i) => [i >> 2 & 1, i >> 1 & 1, i & 1])
      const answer = rows.map(([a, b, c]) => f(a, b, c))
      return { prompt: `out = (**${t1}**) ${join} (**${t2}**). Fill in out for every row of a, b, c.`, kind: 'bits', labels: rows.map(x => x.join('')), answer,
        hint: `Work out each bracket for the row first, then combine them with ${join}.`,
        why: rows.map(([a, b, c], i) => `${a}${b}${c}: ${f1(a, b, c)} ${join} ${f2(a, b, c)} = ${answer[i]}`).join('; ') + '.' }
    },
  },
  {
    id: 'tally', title: 'What does this program put in out?', lesson: 'fcu-4-6-control',
    gen(r) {
      const kind = r.int(0, 3)
      let src, why
      if (kind === 0) {
        const a = r.int(3, 40), b = r.int(3, 40), c = r.int(1, Math.min(a + b, 30))
        src = `a = ${a} b = ${b}\nout = a + b - ${c}`
        why = `out = ${a} + ${b} − ${c} = ${a + b - c}.`
      } else if (kind === 1) {
        const n = r.int(2, 6), k = r.int(2, 9)
        src = `n = ${n} out = 0\nwhile n {\n  out = out + ${k}\n  n = n - 1\n}`
        why = `The loop runs while n isn't 0: n goes ${Array.from({ length: n }, (_, i) => n - i).join(', ')}, then 0. That is ${n} rounds, each adding ${k}: out = ${n} × ${k} = ${n * k}.`
      } else if (kind === 2) {
        const a = r.int(1, 30), b = r.int(1, 30)
        src = `a = ${a} b = ${b} out = 0\nif a < b {\n  out = b - a\n}`
        why = a < b ? `${a} < ${b}, so the block runs: out = ${b} − ${a} = ${b - a}.` : `${a} < ${b} is false, so the block is skipped and out stays 0.`
      } else {
        const n = r.int(3, 7)
        src = `i = 0 s = 0\nwhile i < ${n} {\n  i = i + 1\n  s = s + i\n}\nout = s`
        why = `i counts 1, 2, ..., ${n}, and s adds each one: ${Array.from({ length: n }, (_, i) => i + 1).join(' + ')} = ${n * (n + 1) / 2}. Then out = s.`
      }
      const answer = onMachine(`outOf(compile(${JSON.stringify(src)}), 5000)`)
      return { prompt: 'Trace it by hand, then answer. (Your compiler and processor give the answer it is checked against.)', code: src, kind: 'number', answer,
        hint: 'Write each variable in a column and update it line by line. For a loop, write one row per round.', why }
    },
  },
  {
    id: 'growth', title: 'How does the cost grow?', lesson: 'fcu-5-1-measure',
    gen(r) {
      const n = r.pick([100, 200, 500]), kinds = [
        ['linear', x => 3 * x + 7], ['quadratic', x => x * x / 2 + x], ['logarithmic', x => 4 * Math.round(Math.log2(x)) + 5], ['n log n', x => Math.round(x * Math.log2(x))],
      ]
      const [name, cost] = r.pick(kinds), sizes = [n, 2 * n, 4 * n], costs = sizes.map(cost)
      const ratios = [costs[1] / costs[0], costs[2] / costs[1]].map(x => x.toFixed(2))
      return { prompt: `A program's measured cost: ${sizes.map((s, i) => `n = ${s}: **${costs[i]}**`).join(', ')}. How does it grow?`, kind: 'choice', options: ['linear', 'n log n', 'quadratic', 'logarithmic'], answer: name,
        hint: 'Divide each cost by the one before it: doubling n multiplies a linear cost by about 2, n log n by a little over 2, quadratic by about 4, logarithmic by about 1.',
        why: `The doubling ratios are ${ratios.join(' and ')}: ${name}.` }
    },
  },
  {
    id: 'cache', title: 'Hits and misses', lesson: 'fcu-5-7-cache',
    gen(r) {
      const addresses = Array.from({ length: 6 }, () => r.pick([r.int(0, 15), r.int(0, 63), r.int(32, 47)]))
      const tags = [null, null, null, null]
      let hits = 0
      const steps = addresses.map(a => {
        const block = Math.floor(a / 8), line = block % 4, hit = tags[line] === block
        if (hit) hits++
        else tags[line] = block
        return `${a} → block ${block}, line ${line}: ${hit ? 'hit' : 'miss'}`
      })
      return { prompt: `A cache of 4 lines with 8-word blocks starts empty. It reads addresses **${addresses.join(', ')}**. How many hits?`, kind: 'number', answer: hits,
        hint: 'For each address: block = address ÷ 8 (rounded down), line = block mod 4. A hit if that line already holds that block.',
        why: steps.join('; ') + `. ${hits} hit${hits === 1 ? '' : 's'}.` }
    },
  },
  {
    id: 'paging', title: 'Translate an address', lesson: 'fcu-6-7-virtual',
    gen(r) {
      const frames = [r.int(0, 3), r.int(4, 7), r.int(8, 11)], pages = [0, 1, 2]
      const page = r.pick(pages), offset = r.int(0, 15), address = page * 16 + offset
      const table = pages.map(p => `page ${p} → frame ${frames[p]}`).join(', ')
      return { prompt: `Pages of 16 words. The page table says ${table}. Which physical address does virtual address **${address}** reach?`, kind: 'number', answer: frames[page] * 16 + offset,
        hint: 'page = address ÷ 16 (rounded down), offset = address mod 16. Physical = frame × 16 + offset.',
        why: `${address} = ${page} × 16 + ${offset}: page ${page}, offset ${offset}. Frame ${frames[page]}: ${frames[page]} × 16 + ${offset} = ${frames[page] * 16 + offset}.` }
    },
  },
  {
    id: 'hamming', title: 'Which bit flipped?', lesson: 'fcu-8-7-hamming',
    gen(r) {
      const d = [r.int(0, 1), r.int(0, 1), r.int(0, 1), r.int(0, 1)], flip = r.int(1, 7)
      const code = onMachine(`hammingEncode(${JSON.stringify(d)})`)
      const got = code.map((b, i) => i + 1 === flip ? 1 - b : b)
      const groups = { 1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7] }
      const fails = Object.entries(groups).filter(([, ps]) => ps.reduce((x, p) => x ^ got[p - 1], 0)).map(([g]) => g)
      return { prompt: `A Hamming word arrives as **${got.join('')}** (positions 1 to 7, left to right), with one bit flipped. Which position?`, kind: 'number', answer: flip,
        hint: 'Check group 1 (positions 1, 3, 5, 7), group 2 (2, 3, 6, 7) and group 4 (4, 5, 6, 7): a group with an odd number of 1s fails. Add up the failing groups.',
        why: `Failing groups: ${fails.join(' + ')} = ${flip}.` }
    },
  },
  {
    id: 'checksum', title: 'A weighted checksum', lesson: 'fcu-8-1-frames',
    gen(r) {
      const data = Array.from({ length: 3 }, () => r.int(10, 200))
      const answer = onMachine(`checksum(${JSON.stringify(data)})`)
      const raw = data.reduce((s, b, i) => s + b * (i + 1), 0)
      return { prompt: `What is the checksum of the frame data **[${data.join(', ')}]**? (Each byte times its position plus 1, added, mod 251.)`, kind: 'number', answer,
        hint: 'byte 0 × 1 + byte 1 × 2 + byte 2 × 3, then take away 251 until it is under 251.',
        why: `${data.map((b, i) => `${b} × ${i + 1}`).join(' + ')} = ${raw}; ${raw} mod 251 = ${answer}.` }
    },
  },
  {
    id: 'float-gap', title: 'The gap between floats', lesson: 'fcu-10-7-float',
    gen(r) {
      const bits = r.int(3, 8), exp = r.int(-3, 8), x = 2 ** exp * (1 + r.int(0, 2 ** (bits - 1) - 1) / 2 ** (bits - 1))
      const answer = 2 ** (exp - (bits - 1))
      return { prompt: `A float keeps **${bits}** significant binary digits. How far is it from **${x}** to the next number it can hold? (A fraction like 1/8 is fine.)`, kind: 'number', answer,
        hint: `Find the power of two at or below ${x}. The last of ${bits} digits is worth that power divided by 2 ${bits - 1} times.`,
        why: `2^${exp} = ${2 ** exp} ≤ ${x} < ${2 ** (exp + 1)}. The last digit is worth 2^(${exp} − ${bits - 1}) = ${answer}.` }
    },
  },
]

export const skillOf = id => SKILLS.find(s => s.id === id)
/** A fresh question for a skill. */
export const question = (skill, seed) => ({ ...skill.gen(rng(seed)), seed })

/** The streak rule: three right in a row, with no hint, masters a skill. */
export const MASTERY = 3
export function record(state = {}, { right, hinted }) {
  const streak = right && !hinted ? (state.streak ?? 0) + 1 : 0
  return { streak, done: (state.done ?? 0) + 1, right: (state.right ?? 0) + (right ? 1 : 0), mastered: state.mastered || streak >= MASTERY, at: Date.now() }
}

// ── Rebuilds: a function taken out, written again from its description ──

export const REBUILDS = ['toBits', 'fromBits', 'fullAdder', 'addBits', 'decoder', 'readRun', 'checksum', 'cacheAccess', 'translateAddress', 'hammingEncode', 'drawLine']

const defRe = name => new RegExp(`^function\\s+${name}\\s*\\(`, 'm')

/** Where a function comes from: its lesson, the piece of code that defines it, and its description. */
export function rebuildOf(name) {
  const step = STEPS.find(s => codeOf(s).some(code => defRe(name).test(code)))
  if (!step) return null
  const code = codeOf(step).find(c => defRe(name).test(c))
  const lines = code.split('\n'), at = lines.findIndex(l => defRe(name).test(l))
  let start = at
  while (start > 0 && lines[start - 1].startsWith('//')) start--
  const about = lines.slice(start, at).map(l => l.replace(/^\/\/ ?/, '')).join(' ')
  const header = lines[at].replace(/\{\s*$/, '').trim()
  return { name, step, about, header }
}

/** The project with one function's definition (and its comment) taken out. */
export function without(source, name) {
  const lines = source.split('\n'), at = lines.findIndex(l => defRe(name).test(l))
  if (at < 0) return source
  let end = at
  while (end < lines.length && lines[end] !== '}') end++
  return [...lines.slice(0, at), ...lines.slice(end + 1)].join('\n')
}

// ── Fewest gates: circuits from NAND only ──

export const TARGETS = [
  { id: 'not', title: 'NOT', inputs: ['a'], outputs: { out: ([a]) => 1 - a }, best: 1 },
  { id: 'and', title: 'AND', inputs: ['a', 'b'], outputs: { out: ([a, b]) => a & b }, best: 2 },
  { id: 'or', title: 'OR', inputs: ['a', 'b'], outputs: { out: ([a, b]) => a | b }, best: 3 },
  { id: 'xor', title: 'XOR', inputs: ['a', 'b'], outputs: { out: ([a, b]) => a ^ b }, best: 4 },
  { id: 'mux', title: 'Multiplexer: s ? b : a', inputs: ['s', 'a', 'b'], outputs: { out: ([s, a, b]) => s ? b : a }, best: 4 },
  { id: 'half', title: 'Half adder (sum and carry)', inputs: ['a', 'b'], outputs: { sum: ([a, b]) => a ^ b, carry: ([a, b]) => a & b }, best: 5 },
  { id: 'full', title: 'Full adder (sum and carry)', inputs: ['a', 'b', 'cin'], outputs: { sum: ([a, b, c]) => a ^ b ^ c, carry: ([a, b, c]) => (a & b) | (c & (a ^ b)) }, best: 9 },
]

export const rowsOf = target => Array.from({ length: 2 ** target.inputs.length }, (_, i) => target.inputs.map((_, k) => (i >> (target.inputs.length - 1 - k)) & 1))

/**
 * Evaluate a NAND netlist: gates [{ x, y }] whose inputs name an input wire or an earlier gate (g1, g2, ...),
 * for one row of input values. Returns every wire's value.
 */
export function evaluate(target, gates, row) {
  const v = Object.fromEntries(target.inputs.map((name, k) => [name, row[k]]))
  gates.forEach((g, i) => { v[`g${i + 1}`] = (v[g.x] ?? 0) & (v[g.y] ?? 0) ? 0 : 1 })
  return v
}

/** Does the netlist give the target's table on every row? */
export function solves(target, gates, wiring) {
  return rowsOf(target).every(row => {
    const v = evaluate(target, gates, row)
    return Object.entries(target.outputs).every(([name, f]) => v[wiring[name]] === f(row))
  })
}
