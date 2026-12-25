// Break it, fix it: one planted fault per layer. Each fault takes the lab's own version of one part and
// changes one small thing in it (`breaks`: the text and what it becomes). The learner sees the symptom,
// probes the broken machine with calls whose answers they can work out by hand, names the broken part,
// then reads its code and repairs it. A repair passes when every check gives what the working machine gives.
import { STEPS } from './curriculum.js'
import { referenceFiles, statements } from './project.js'

/** A statement that defines `name` (a function, or an assignment such as EXEC2.JZ = ...), with its comments. */
export function findStatement(text, name) {
  const esc = name.replace(/[.$]/g, m => `\\${m}`)
  const def = new RegExp(`^(?:function\\s+${esc}\\s*\\(|${esc}\\s*=)`, 'm')
  return statements(text).find(s => def.test(s)) ?? null
}

let labFiles = null
const lab = () => (labFiles ??= referenceFiles(STEPS.length - 1))

/** The lab's working part, and the faulty one made from it. */
export function partsOf(fault) {
  const working = Object.values(lab()).map(t => findStatement(t, fault.culprit)).find(Boolean)
  const [from, to] = fault.breaks
  return { working, faulty: working?.includes(from) ? working.replace(from, to) : null }
}

/** A Tally program's answer on the machine, or its error: one call the checker can compare. */
const tally = src => `(() => { try { return outOf(compile(${JSON.stringify(src)}), 2000) } catch (e) { return 'error: ' + e.message } })()`

export const FAULTS = [
  { id: 'fault:scanner', layer: 'Scanner', title: 'Two-digit numbers break',
    story: 'Programs with small numbers work. Then someone writes 12.',
    symptoms: [tally('out = 7 + 1'), tally('out = 12 + 1')],
    suspects: ['scan', 'readRun', 'parseTerm', 'parseExpr', 'compileExpr'], culprit: 'readRun',
    nearly: { scan: 'scan does give the wrong tokens, but it asks readRun where each number ends and trusts the answer. Probe readRun itself.' },
    probes: ['scan("12 + 1")', 'readRun("12 + 1", 0)', 'readRun("abc1 + 2", 0)', 'kindOf("2")'],
    breaks: ["const goesOn = k === 'digit' || inName", 'const goesOn = inName'],
    checks: ['readRun("12 + 1", 0)', 'readRun("x2 = 5", 0)', 'scan("12+345").length', tally('out = 12 + 30')],
    hint: 'Which characters may carry on a run that started with a digit?',
    lesson: 'A run carries on while the next character could belong to it. Digits belong to numbers and to names; the fault let only letters continue, so every number ended after its first digit and the parser met a second number where it wanted + or -.' },
  { id: 'fault:parser', layer: 'Parser', title: 'Subtraction twice goes wrong',
    story: 'One subtraction is right. Two in a row are not.',
    symptoms: [tally('out = 10 - 3'), tally('out = 10 - 3 - 2')],
    suspects: ['scan', 'parseExpr', 'compileExpr', 'alu'], culprit: 'parseExpr',
    probes: ['parseExpr(parserOf("10 - 3 - 2"))', 'evaluate(parseExpr(parserOf("10 - 3 - 2")), {})', 'compile("out = 10 - 3 - 2")'],
    breaks: ['const right = parseTerm(p)', 'const right = parseExpr(p)'],
    checks: ['evaluate(parseExpr(parserOf("9 - 4 - 1")), {})', 'parseExpr(parserOf("1 - 2 - 3"))', tally('out = 10 - 3 - 2'), tally('out = 20 - 5 + 1')],
    hint: 'Draw the tree for 10 - 3 - 2 that gives 5, then the one that gives 9. Which side holds the deeper branch?',
    lesson: '10 - 3 - 2 means (10 - 3) - 2: the tree so far becomes the left side of the next operator, and the right side is one term. Parsing a whole expression on the right built 10 - (3 - 2) = 9 instead. + hides this: (a + b) + c and a + (b + c) are the same.' },
  { id: 'fault:compiler', layer: 'Compiler', title: 'Subtraction comes out negative',
    story: 'Addition is right. 10 - 3 gives a strange large number.',
    symptoms: [tally('out = 5 + 3'), tally('out = 10 - 3')],
    suspects: ['parseExpr', 'compileExpr', 'assembleWith2', 'alu'], culprit: 'compileExpr',
    probes: ['parseProgram("out = 10 - 3")', 'compile("out = 10 - 3")', 'alu("sub", 10, 3, 12)'],
    breaks: ['...compileExpr(node.right, ctx, depth + 1),\n    `STORE ${temp}`,\n    ...compileExpr(node.left, ctx, depth + 1),', '...compileExpr(node.left, ctx, depth + 1),\n    `STORE ${temp}`,\n    ...compileExpr(node.right, ctx, depth + 1),'],
    checks: [tally('out = 10 - 3'), tally('out = 100 - 1 - 1'), 'compile("out = 9 - 2")', tally('out = (8 - 5) + 1')],
    hint: 'Read the assembly for 10 - 3. Which number ends up in a, and which is parked in _t0 and subtracted?',
    lesson: 'SUB t means a - t. So the left operand must be in a and the right one parked. The fault parked the left one, computing 3 - 10 = -7, which in 12 bits is 4089. Addition gave no sign: a + b = b + a.' },
  { id: 'fault:assembler', layer: 'Assembler', title: 'Big numbers shrink',
    story: 'Small numbers work. 200 turns into something else.',
    symptoms: [tally('out = 100 + 20'), tally('out = 200 + 1')],
    suspects: ['compileExpr', 'assembleWith2', 'decode2', 'cpuStep2'], culprit: 'assembleWith2',
    probes: ['compile("out = 200 + 1")', 'assembleWith2(["LOADI", "200"], {})', 'decode2(1992)'],
    breaks: ['return { word: op * 256 + arg }', 'return { word: op * 256 + (arg % 128) }'],
    checks: ['assembleWith2(["LOADI", "200"], {})', 'assembleWith2(["LOADI", "5"], {})', tally('out = 200 + 1'), tally('out = 255 + 0')],
    hint: 'LOADI 200 should be 7 × 256 + 200. Work out the word, then compare with what assembleWith2 gives.',
    lesson: 'The argument has 8 bits, 0 to 255. Taking it % 128 kept only the low 7 bits, so 200 (11001000) lost its top bit and became 72. Every argument under 128 still worked, which is why small programs passed.' },
  { id: 'fault:cpu', layer: 'Processor', title: 'Loops never run',
    story: 'Straight-line programs work. Every while loop is skipped.',
    symptoms: [tally('out = 2 + 2'), tally('n = 3 out = 0 while n { out = out + 1 n = n - 1 }')],
    suspects: ['jumpIfFalse', 'EXEC2.JZ', 'alu', 'cpuStep2'], culprit: 'EXEC2.JZ',
    nearly: { jumpIfFalse: 'Look at the assembly: compile("n = 1 while n { n = n - 1 }") has the JZ in the right place. The compiler asked for the right jump; does the processor do it?' },
    probes: ['compile("n = 1 while n { n = n - 1 }")', '(c => { EXEC2.JZ(c, 9); return c.pc })({ pc: 3, a: 5, sp: 0, mem: [] })', 'alu("add", 5, 0, 12)'],
    breaks: ["if (alu('add', cpu.a, 0, WORD).zero) cpu.pc = arg", "if (!alu('add', cpu.a, 0, WORD).zero) cpu.pc = arg"],
    checks: ['(c => { EXEC2.JZ(c, 9); return c.pc })({ pc: 3, a: 5, sp: 0, mem: [] })', '(c => { EXEC2.JZ(c, 9); return c.pc })({ pc: 3, a: 0, sp: 0, mem: [] })', tally('n = 3 out = 0 while n { out = out + 1 n = n - 1 }')],
    hint: 'JZ means jump if zero. With a = 5, should pc change?',
    lesson: 'A while loop tests at the top and jumps out with JZ when the condition is 0. The fault jumped when a was not zero, so every true condition left the loop at once. A loop that should run zero times would have run forever.' },
  { id: 'fault:alu', layer: 'ALU', title: '< is right only half the time',
    story: 'if 4 < 5 works. if 3 < 5 doesn\'t.',
    symptoms: [tally('out = 0 if 4 < 5 { out = 1 }'), tally('out = 0 if 3 < 5 { out = 1 }')],
    suspects: ['jumpIfFalse', 'alu', 'toBits', 'add'], culprit: 'alu',
    probes: ['alu("sub", 4, 5, 12)', 'alu("sub", 3, 5, 12)', 'toBits(4094, 12)'],
    breaks: ['negative: bits[0] === 1', 'negative: bits[bits.length - 1] === 1'],
    checks: ['alu("sub", 3, 5, 12)', 'alu("sub", 4, 5, 12)', 'alu("add", 6, 0, 12)', tally('out = 0 if 3 < 5 { out = 1 }')],
    hint: 'a < b is tested as a - b < 0. In two\'s complement, which bit says a number is negative?',
    lesson: 'The sign of a two\'s-complement number is its top bit, bits[0]. The fault read the last bit, which only says odd or even: 4 - 5 = 4095 is odd and looked negative, 3 - 5 = 4094 is even and didn\'t.' },
  { id: 'fault:carry', layer: 'Adder', title: '7 + 1 gives 6',
    story: '2 + 5 is right. 7 + 1 is not.',
    symptoms: ['add(2, 5, 4)', 'add(7, 1, 4)'],
    suspects: ['addBits', 'fullAdder', 'halfAdder', 'xorN', 'orN'], culprit: 'fullAdder',
    probes: ['fullAdder(1, 1, 0)', 'halfAdder(1, 1)', 'orN(1, 0)', 'addBits([0, 1, 1, 1], [0, 0, 0, 1])'],
    breaks: ['carry: orN(first.carry, second.carry)', 'carry: andN(first.carry, second.carry)'],
    checks: ['fullAdder(1, 1, 0)', 'fullAdder(0, 1, 1)', 'fullAdder(1, 1, 1)', 'add(7, 1, 4)'],
    hint: 'A full adder is two half adders. Can both of them carry at once? Then how should their carries be joined?',
    lesson: 'At most one of the two half adders carries, so the column carries when either does: OR. AND needs both, which never happens, so every carry was lost. 2 + 5 has no carries at all, which is why it passed.' },
  { id: 'fault:order', layer: 'Adder', title: 'Some sums come out mirrored',
    story: '6 + 0 is 6 and 9 + 0 is 9. 1 + 0 is 8.',
    symptoms: ['add(6, 0, 4)', 'add(9, 0, 4)', 'add(1, 0, 4)', 'add(3, 0, 4)'],
    suspects: ['add', 'addBits', 'fullAdder', 'toBits', 'fromBits'], culprit: 'addBits',
    nearly: { add: 'add only converts to bits, calls addBits and converts back. Probe toBits, addBits and fromBits one at a time.' },
    probes: ['toBits(3, 4)', 'addBits([0, 0, 1, 1], [0, 0, 0, 0])', 'fromBits([0, 0, 1, 1])'],
    breaks: ['sum.unshift(Number(column.sum))', 'sum.push(Number(column.sum))'],
    checks: ['addBits([0, 0, 1, 1], [0, 0, 0, 0])', 'add(3, 4, 4)', 'add(1, 0, 4)', 'add(9, 6, 4)'],
    hint: 'The columns are added right to left. Where should each new sum bit go in the list?',
    lesson: 'addBits works from the rightmost column, so each new bit belongs in front of the ones already found (unshift). push put it at the back, mirroring the answer. 0110 and 1001 read the same both ways, which is why 6 and 9 looked right.' },
  { id: 'fault:nand', layer: 'Gates', title: 'Wrong gates, right sums',
    story: 'Single gates give wrong answers, yet add still gets every sum right. Find the broken part anyway.',
    symptoms: ['xorN(1, 0)', 'halfAdder(1, 0)', 'add(2, 3, 4)'],
    suspects: ['halfAdder', 'xorN', 'andN', 'NAND', 'breakRelay'], culprit: 'NAND',
    nearly: { xorN: 'xorN is four NANDs. If NAND is right, xorN is right. Probe NAND for all four inputs.' },
    probes: ['NAND(0, 0)', 'NAND(1, 0)', 'NAND(1, 1)', 'breakRelay(1, true)'],
    breaks: ['return parallel(breakRelay(a, true), breakRelay(b, true))', 'return series(breakRelay(a, true), breakRelay(b, true))'],
    checks: ['NAND(0, 0)', 'NAND(1, 0)', 'NAND(0, 1)', 'NAND(1, 1)', 'add(2, 3, 4)'],
    hint: 'Write NAND\'s table, then the table of the faulty part. Two break contacts in a row, or side by side?',
    lesson: 'NAND is dead only when both arms are pulled, so its two break contacts must be side by side: either closed one keeps the output live. In a row, either open one kills it: that is NOR, and every gate built on NAND turned into its opposite. Sums survived because a full adder is self-dual: flip every input and output bit and its table is unchanged, so the same circuit built from NOR still adds. A test that only checked sums would never have found this.' },
  { id: 'fault:ram', layer: 'Memory', title: 'Programs stop at their first STORE',
    story: 'A program that never stores works. Any STORE wipes everything.',
    symptoms: [tally('out = 4'), tally('a = 4 out = a + 1')],
    suspects: ['ramWrite', 'ramRead', 'decoder', 'select'], culprit: 'ramWrite',
    probes: ['ramWrite([1, 2, 3, 4], [0, 1], 9)', 'ramRead([1, 2, 3, 4], [1, 0], 8)', 'decoder([0, 1])'],
    breaks: ['(lines[k] ? value : word)', '(lines[k] ? value : 0)'],
    checks: ['ramWrite([1, 2, 3, 4], [0, 1], 9)', 'ramWrite([5, 6], [1], 0)', tally('a = 4 out = a + 1')],
    hint: 'After writing 9 to address 1, what should addresses 0, 2 and 3 hold?',
    lesson: 'Only the register on the decoder\'s lit line loads the new value; every other register keeps its own word. The fault set them to 0, so the first STORE wiped the program too, and the processor fetched a 0: HALT. (out = 4 stores too, but out was the last word written.)' },
]
