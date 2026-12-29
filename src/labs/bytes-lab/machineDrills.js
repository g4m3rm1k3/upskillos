// Practice for the part inside the machine. See drills.js for what make() returns.
import { addWithGates, gate, nand, OPS, runAll } from './machine.js'
const four = v => v.toString(2).padStart(4, '0')
export const MACHINE_DRILLS = {
  truth: {
    title: 'How often is it 1?',
    make(pick) {
      const names = ['AND', 'OR', 'XOR', 'NAND'], rule = n => n === 'NAND' ? nand : (a, b) => gate(n, a, b)
      const inner = names[pick(0, 3)], outer = names[pick(0, 3)], turn = pick(0, 1)
      const rows = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => { const first = turn ? 1 - a : a, i = rule(inner)(a, b); return [a, b, first, i, rule(outer)(first, i)] })
      const text = `(${turn ? 'NOT a' : 'a'}) ${outer} (a ${inner} b)`
      return { q: `\`${text}\`. Two switches have four settings: 00, 01, 10, 11. **For how many** of them is the result 1?`, answer: rows.filter(r => r[4]).length, hint: 'Write four lines. Work out the right bracket first, then the left one, then join them.', why: `${rows.map(r => `${r[0]}${r[1]}: ${r[2]} ${outer} ${r[3]} = ${r[4]}`).join('. ')}.` }
    },
  },
  gateadd: {
    title: 'Add column by column',
    make(pick) {
      const a = pick(1, 15), b = pick(1, 15), columns = addWithGates(a, b).columns.slice(0, 4), carries = columns.filter(c => c.carry).length, kept = (a + b) % 16
      return pick(0, 1)
        ? { q: `An adder has only **four** columns. It adds \`${four(a)}\` and \`${four(b)}\`. Which **number** do its four sum bits show?`, answer: kept, hint: 'Begin on the right. A carry out of the last column is lost, and it was worth 16.', why: `${a} + ${b} = ${a + b}${a + b > 15 ? `, and without the lost 16 that is ${kept}` : ', which fits'}: \`${four(kept)}\`.` }
        : { q: `Add \`${four(a)}\` and \`${four(b)}\` in four columns. **How many** of the columns send a carry to the left?`, answer: carries, hint: 'A column sends a carry if at least two of its three inputs are 1. The carry from the right is one of them.', why: `From the right, the columns send ${columns.map(c => c.carry).join(', ')}. That is ${carries}.` }
    },
  },
  cellmath: {
    title: 'Which address?',
    make(pick) {
      const kind = pick(0, 1), start = pick(10, 90) * 10, size = [2, 4, 8, 3][pick(0, 3)], i = pick(2, 12), n = pick(4, 12)
      return kind
        ? { q: `A list begins at address **${start}**. Each entry takes **${size} bytes**. At which address does entry number **${i}** begin? The first one is number 0.`, answer: start + i * size, hint: 'How many bytes come before it?', why: `${i} entries come before it, with ${i} × ${size} = ${i * size} bytes. ${start} + ${i * size} = ${start + i * size}.` }
        : { q: `A memory has **${n} address wires**. How many cells can it tell apart?`, answer: 2 ** n, hint: 'Each wire is a bit.', why: `${n} bits have 2 multiplied ${n} times patterns: ${2 ** n}.` }
    },
  },
  runit: {
    title: 'Be the processor',
    make(pick) {
      if (pick(0, 1)) {
        const by = pick(1, 4), times = pick(2, 9)
        return { q: `Address 20 holds **${by}**.\n\n\`\`\`\n0  SET ${by * times}\n2  PRINT\n4  SUB 20\n6  JUMPNZ 2\n8  HALT\n\`\`\`\n\nHow many numbers are printed?`, answer: times, hint: 'What is in the hand each time it prints? When does it not jump back?', why: `It prints ${Array.from({ length: times }, (_, i) => by * (times - i)).join(', ')}. Then the hand holds 0, and it doesn't jump. That is ${times}.` }
      }
      const a = pick(2, 60), x = pick(2, 60), y = pick(2, 30), memory = Array(32).fill(0)
      const lines = [['SET', a], ['ADD', 20], ['STORE', 21], ['ADD', 21], ['SUB', 22], ['PRINT', 0], ['HALT', 0]]
      lines.forEach(([op, n], i) => { memory[i * 2] = OPS.indexOf(op); memory[i * 2 + 1] = n }); memory[20] = x; memory[22] = y
      const out = runAll(memory).printed[0]
      return { q: `Address 20 holds **${x}**, address 21 holds **0**, and address 22 holds **${y}**.\n\n\`\`\`\nSET ${a}\nADD 20\nSTORE 21\nADD 21\nSUB 22\nPRINT\n\`\`\`\n\nWhat is printed?`, answer: out, hint: 'SET takes the number itself. The others take what is **at** that address. STORE changes address 21.', why: `${a} + ${x} = ${a + x}, and that is stored at 21 too. ${a + x} + ${a + x} = ${2 * (a + x)}, and ${2 * (a + x)} − ${y} = ${out}.` }
    },
  },
}
