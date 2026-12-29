// The rules behind the part inside the machine: gates made of NAND, an adder made of gates, a loop of two
// gates that remembers, and a tiny processor whose program lies in the same memory as its data. No React.
export const nand = (a, b) => a && b ? 0 : 1

/** Circuits as they are drawn. A gate is [name, upper input, lower input, x, y, where its wires turn]. */
export const CIRCUITS = {
  NOT: { gates: [['p', 'a', 'a', 200, 60, 150]], out: 'p', says: 'Both inputs get the same switch. NAND is 0 only if both are 1, so 1 gives 0 and 0 gives 1.' },
  AND: { gates: [['p', 'a', 'b', 170, 100, 110], ['q', 'p', 'p', 320, 100, 280]], out: 'q', says: 'NAND is AND the wrong way round. So turn it round once more, with a NOT.' },
  OR: { gates: [['p', 'a', 'a', 170, 60, 120], ['q', 'b', 'b', 170, 140, 120], ['r', 'p', 'q', 320, 100, 270]], out: 'r', says: 'Turn both round first. The last NAND is 0 only if both of these are 1, so only if both switches were off.' },
  XOR: { gates: [['p', 'a', 'b', 120, 100, 80], ['q', 'a', 'p', 245, 60, 205], ['r', 'p', 'b', 245, 140, 205], ['s', 'q', 'r', 370, 100, 340]], out: 's', says: 'Four of them. The first one notices "both on". It then keeps the other two from passing on their switch.' },
}
export function wires(name, a, b) {
  const value = { a, b }
  for (const [id, one, two] of CIRCUITS[name].gates) value[id] = nand(value[one], value[two])
  return value
}
export const gate = (name, a, b) => wires(name, a, b)[CIRCUITS[name].out]

/** One column of an addition, with every wire on the way. */
export function fullAdder(a, b, carryIn) {
  const half = gate('XOR', a, b), both = gate('AND', a, b), sum = gate('XOR', half, carryIn), late = gate('AND', half, carryIn)
  return { a, b, carryIn, half, both, late, sum, carry: gate('OR', both, late) }
}
/** Two bytes through eight columns. columns[0] is the one worth 1. */
export function addWithGates(a, b, carry = 0) {
  const columns = []
  for (let i = 0; i < 8; i++) { const c = fullAdder(a >> i & 1, b >> i & 1, carry); columns.push(c); carry = c.carry }
  return { columns, value: columns.reduce((sum, c, i) => sum + c.sum * 2 ** i, 0), carry }
}

/** Two NANDs, each fed by the other's output. set and reset are 1 while their button is held. */
export function latch(set, reset, q) {
  let other = nand(nand(reset, reset), q)
  for (let i = 0; i < 4; i++) { q = nand(nand(set, set), other); other = nand(nand(reset, reset), q) }
  return { q, other }
}

// ── The processor ───────────────────────────────────────────────────────────
export const OPS = ['HALT', 'SET', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMPNZ', 'PRINT']
const NEEDS = ['SET', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMPNZ']
export const needsNumber = op => NEEDS.includes(op)
/** Text to bytes: "name: ADD total" on each line. A name stands for the address of its line. */
export function assemble(text, size = 32) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [, name, rest] = l.match(/^(?:(\w+):)?\s*(.*)$/); return { name, words: rest.split(/\s+/) } })
  const names = {}
  let at = 0
  for (const { name, words } of lines) { if (name) names[name] = at; at += OPS.includes(words[0]) ? 2 : 1 }
  const valueOf = word => word in names ? names[word] : Number(word)
  const bytes = lines.flatMap(({ words: [op, arg] }) => OPS.includes(op) ? [OPS.indexOf(op), arg === undefined ? 0 : valueOf(arg)] : [valueOf(op)])
  return { memory: [...bytes, ...Array(Math.max(0, size - bytes.length)).fill(0)], names, used: bytes.length }
}
export const boot = memory => ({ memory, at: 0, held: 0, printed: [], halted: false, wrote: null, read: null })
export function step(s) {
  if (s.halted) return s
  const op = OPS[s.memory[s.at]], n = s.memory[s.at + 1], next = { ...s, at: s.at + 2, wrote: null, read: null }
  if (op === undefined || op === 'HALT' || s.at + 2 > s.memory.length) return { ...s, halted: true, wrote: null, read: null }
  if (op === 'SET') next.held = n
  if (['LOAD', 'ADD', 'SUB'].includes(op)) { next.read = n; next.held = ((op === 'LOAD' ? 0 : s.held) + (op === 'SUB' ? -1 : 1) * s.memory[n] + 256) % 256 }
  if (op === 'STORE') { next.memory = s.memory.map((v, i) => i === n ? s.held : v); next.wrote = n }
  if (op === 'JUMPNZ' && s.held !== 0) next.at = n
  if (op === 'PRINT') next.printed = [...s.printed, s.held]
  return next
}
export function explain(s) {
  const op = OPS[s.memory[s.at]], n = s.memory[s.at + 1]
  return { SET: `Put the number ${n} into the hand.`, LOAD: `Copy what is at address ${n} (${s.memory[n]}) into the hand.`, STORE: `Copy the hand (${s.held}) to address ${n}.`, ADD: `Add what is at address ${n} (${s.memory[n]}) to the hand.`, SUB: `Take what is at address ${n} (${s.memory[n]}) away from the hand.`,
    JUMPNZ: s.held ? `The hand holds ${s.held}, not 0, so go on at address ${n}.` : 'The hand holds 0, so don\'t jump. Go on with the next one.', PRINT: `Print the hand (${s.held}).` }[op] ?? 'Stop.'
}
export const PROGRAMS = {
  'add two numbers': 'LOAD a\nADD b\nPRINT\nHALT\na: 20\nb: 22',
  'count down': 'SET 3\nagain: PRINT\nSUB one\nJUMPNZ again\nHALT\none: 1',
  'multiply 6 by 4': 'again: LOAD total\nADD a\nSTORE total\nLOAD b\nSUB one\nSTORE b\nJUMPNZ again\nLOAD total\nPRINT\nHALT\na: 6\nb: 4\none: 1\ntotal: 0',
}
export function runAll(memory, most = 10000) { let s = boot(memory); for (let i = 0; i < most && !s.halted; i++) s = step(s); return s }
