// Stage 3, second half: a bigger machine. The 16-word processor of 2.8 can't hold a list, can't take an
// address from a register and can't return from a call. Here the learner builds a second machine beside
// it: 12-bit words and 256 addresses through the same decoder, RAM and arithmetic unit; a table of what
// each instruction does; one assembler for both machines; pointers (LOADX, STOREX); a jump on the
// negative flag; and the stack, with CALL and RET. The stage gate, the largest of a list, is in 3.9.

const STAGE = 'Stage 3 · A bigger machine'

export const stage5 = [
  {
    id: 'fcu-3-6-wider', stage: STAGE, num: '3.6', minutes: 40,
    title: 'A wider word, and a table of instructions',
    makes: 'A second processor: 12-bit words, 256 addresses, and its instructions in a table',
    walk: [
      {"say": "The first machine's wall is the word: 4 bits of address reach only 16 words, for the program and its data together.", "ask": {"kind": "number", "prompt": "With 8 address bits instead, how many words can an instruction reach?", "answer": 256, "hint": "2⁸.", "why": "256 words: sixteen times as much memory."}},
      {"say": "So make the word 12 bits: the top 4 are still the opcode, and the low **8** are the address. Now the opcode is shifted 8 places left instead of 4: word = opcode × 256 + address.", "ask": {"kind": "number", "prompt": "What word is LOAD (opcode 1) with address 200?", "answer": 456, "hint": "1 × 256 + 200.", "why": "256 + 200 = 456."}},
      {"say": "Nothing new has to be invented for this. The decoder, the memory and the arithmetic unit you built all took a width, so you pass 8 and 12 where you passed 4 and 8. The new idea is in how the processor chooses what to do. It will have 15 instructions.", "ask": {"kind": "choice", "prompt": "Instead of a long chain of `if (op === ...)`, the processor keeps a table from instruction names to small functions. To add a new instruction, you…", "options": ["Add one entry to the table", "Rewrite the processor", "Add an if to every instruction"], "answer": "Add one entry to the table", "hint": "The processor looks the name up and runs what it finds.", "why": "One entry, and nothing else changes. This is a **dispatch table**, the way interpreters and emulators are built."}},
      {"say": "Four opcode bits make 16 opcodes, and 15 is left empty.", "ask": {"kind": "choice", "prompt": "The processor fetches a word with opcode 15. What should it do?", "options": ["Stop: it's an illegal instruction", "Skip it and carry on", "Treat it as HALT and say nothing"], "answer": "Stop: it's an illegal instruction", "hint": "Should a processor guess what an unknown instruction means?", "why": "It stops, as real processors do: they refuse rather than guess. Later, the operating system uses this to catch broken programs."}},
      {"say": "Below you build the second machine: 12-bit words, 256 words of memory, and a processor driven by a dispatch table."},
    ],
    board: [
      `The first machine's wall is the word: 4 bits of address reach only 16 words, and a program and its data both have to fit. Make the word wider. Twelve bits: the top 4 are still the opcode, and the low **8** are the address, which reach 2⁸ = **256** words.

Nothing new has to be invented for that. The decoder of 1.6 takes any number of address bits, the memory of 2.6 any number of words, the arithmetic unit of 2.7 any width. You pass 8 and 12 where you passed 4 and 8. That's why those functions took a width.`,
      `Four opcode bits allow 16 instructions, and this machine will use 15. Rather than a chain of \`if (op === ...)\` lines that grows with every instruction, keep **a table**: an object whose keys are instruction names and whose values are small functions that do the work. The processor fetches, decodes, moves pc on, then looks the name up and runs what it finds. Adding an instruction is adding one entry. Interpreters and emulators are built this way; engineers call it a **dispatch table**.

An opcode with nothing in the table, like 15, is an **illegal instruction**. Here the machine stops, which is what real processors do too: they refuse rather than guess.`,
    ],
    play: { widget: 'machine2', say: 'The second machine running raw numbers. Word 0 is 456: 0001 1100 1000, which is LOAD 200, an address the first machine could never reach. Step through it instruction by instruction, edit the words, and watch a, pc and memory.' },
    predict: { q: 'On the second machine, what word is STORE 202? And what instruction is the word 3000?', a: 'STORE is opcode 2: 2 × 256 + 202 = 714 (0010 1100 1010). 3000 is 1011 1011 1000: opcode 11, address 184. The opcode moved 8 places up, so it is now × 256, not × 16.' },
    pieces: [
      {
        note: 'The same functions as the first machine, with bigger widths. `ramRead` and `ramWrite` (2.6) take address bits; `toBits(address, ADDR)` makes the 8 of them.',
        code: `// The second machine: 12-bit words, the top 4 bits the
// opcode, the low 8 an address: 2 ** 8 = 256 words.
const WORD = 12 // bits in a word
const ADDR = 8 // bits in an address
const OPS2 = [
  'HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'LOADI',
  'LOADX', 'STOREX', 'JNEG', 'PUSH', 'POP', 'CALL', 'RET',
]

// decode2(word): opcode name and 8-bit argument.
function decode2(word) {
  const bits = toBits(word, WORD)
  const op = OPS2[fromBits(bits.slice(0, 4))]
  return { op, arg: fromBits(bits.slice(4)) }
}

// read2 / write2: memory through the decoder of 2.6, with
// 8 address wires. toBits keeps only the low 8 bits, the way
// an 8-wire address port only sees 8 bits.
function read2(mem, address) {
  return ramRead(mem, toBits(address, ADDR), WORD)
}
function write2(mem, address, value) {
  return ramWrite(mem, toBits(address, ADDR), value)
}

// memory2(words): 256 words, the given ones first.
function memory2(words) {
  const mem = Array(256).fill(0)
  words.forEach((word, i) => { mem[i] = word })
  return mem
}`,
      },
      {
        note: 'An object can hold functions: `EXEC2.LOAD = (cpu, arg) => { ... }` stores one under the key `"LOAD"`, and `EXEC2[op]` finds it by name. Each entry changes the processor it is given.',
        code: `// EXEC2: what each instruction does, by name. An entry gets
// the processor (pc already moved on) and the argument.
const EXEC2 = {}
EXEC2.HALT = cpu => { cpu.halted = true }
EXEC2.LOAD = (cpu, arg) => { cpu.a = read2(cpu.mem, arg) }
EXEC2.STORE = (cpu, arg) => {
  cpu.mem = write2(cpu.mem, arg, cpu.a)
}
EXEC2.ADD = (cpu, arg) => {
  cpu.a = alu('add', cpu.a, read2(cpu.mem, arg), WORD).value
}
EXEC2.SUB = (cpu, arg) => {
  cpu.a = alu('sub', cpu.a, read2(cpu.mem, arg), WORD).value
}
EXEC2.JUMP = (cpu, arg) => { cpu.pc = arg }
EXEC2.JZ = (cpu, arg) => {
  if (alu('add', cpu.a, 0, WORD).zero) cpu.pc = arg
}
EXEC2.LOADI = (cpu, arg) => { cpu.a = arg }

// cpuStep2(cpu): fetch, decode, move pc on, then look the
// instruction up in the table and run it.
function cpuStep2(cpu) {
  if (cpu.halted) return cpu
  const { op, arg } = decode2(read2(cpu.mem, cpu.pc))
  const next = { ...cpu, pc: add(cpu.pc, 1, ADDR) }
  const run = EXEC2[op]
  if (run === undefined) next.halted = true // illegal
  else run(next, arg)
  return next
}`,
      },
    ],
    flow: { id: 'cpuStep2', after: 1, say: 'Step through `cpuStep2`: the same fetch and decode as before, then one lookup in the table instead of a row of ifs.' },
    turn: {
      know: 'The processor\'s state gets a third register, **sp**. Like every register it powers on at 0 (lesson 2.4). Nothing reads it until lesson 3.10, where you build what it is for. `runCpu` (2.8) is the pattern: step until halted or a step limit, counting.',
      task: 'Run the second machine.',
      needs: [
        'In **codes.js**, write `runCpu2(mem, limit)`.',
        'Start from `{ pc: 0, a: 0, sp: 0, mem, halted: false }`.',
        'Step with `cpuStep2` until halted or `limit` steps; return the final state with `steps` added.',
      ],
      hint: 'runCpu with cpuStep2 in place of cpuStep and `sp: 0` in the start.',
      solution: `// runCpu2(mem, limit): run the second machine from address 0.
function runCpu2(mem, limit) {
  let cpu = { pc: 0, a: 0, sp: 0, mem, halted: false }
  let steps = 0
  while (!cpu.halted && steps < limit) {
    cpu = cpuStep2(cpu)
    steps = steps + 1
  }
  return { ...cpu, steps }
}`,
    },
    checks: [
      { call: 'decode2(456)', expect: { op: 'LOAD', arg: 200 }, message: '0001 1100 1000.' },
      { call: 'decode2(3840).op === undefined', expect: true, message: 'Opcode 15 has no name.' },
      { call: 'memory2([1, 2]).length', expect: 256, message: 'The bigger machine\'s memory always has 256 words, filled with 0 after the program.' },
      { call: 'read2(write2(memory2([]), 200, 4000), 200)', expect: 4000, message: 'Word 200 holds 12 bits.' },
      { call: 'cpuStep2({ pc: 0, a: 0, sp: 0, mem: memory2([7 * 256 + 9]), halted: false }).a', expect: 9, message: 'LOADI 9 through the table.' },
      { call: 'runCpu2(write2(write2(memory2([456, 969, 714, 0]), 200, 1000), 201, 2000), 50).mem[202]', expect: 3000, message: 'LOAD 200, ADD 201, STORE 202: 1000 + 2000.' },
      { call: 'runCpu2(write2(write2(memory2([456, 969, 714, 0]), 200, 1000), 201, 2000), 50).steps', expect: 4, message: 'Four instructions.' },
      { call: 'runCpu2(memory2([3840]), 10)', expect: { pc: 1, a: 0, sp: 0, mem: Array(256).fill(0).map((_, i) => (i === 0 ? 3840 : 0)), halted: true, steps: 1 }, message: 'An illegal instruction stops the machine.' },
    ],
    tryIt: ['decode2(3000)', 'Object.keys(EXEC2)', 'runCpu2(memory2([7 * 256 + 200, 5 * 256 + 0]), 20).steps'],
    quiz: [
      { q: 'Why could the decoder, memory and adder be reused for the bigger machine?', options: ['They were built for any width; only the numbers passed in changed', 'They had to be rebuilt', 'JavaScript numbers are 64 bits', 'The second machine has no decoder'], answer: 0, why: 'decoder, ramRead and add take the number of bits as a parameter. Wider hardware is more of the same parts.' },
      { q: 'What does the dispatch table replace?', options: ['A chain of if (op === ...) lines, one per instruction', 'The decoder', 'Memory', 'The clock'], answer: 0, why: 'cpuStep2 looks the instruction\'s name up and runs its entry. A new instruction is a new entry; cpuStep2 never changes.' },
      { q: 'Why does an opcode with no entry stop the machine?', options: ['Doing something made up would hide a mistake in the program', 'It can\'t be decoded', 'It is HALT', 'The table is full'], answer: 0, why: 'A word that isn\'t an instruction means pc has gone somewhere it shouldn\'t. Stopping shows where.' },
    ],
    limit: 'You have a machine with room, but writing 456 for LOAD 200 is lesson 2.8 again. The assembler you wrote knows the first machine: × 16, arguments to 15. Can the same assembler serve both machines?',
  },

  {
    id: 'fcu-3-7-two-machines', stage: STAGE, num: '3.7', minutes: 30,
    title: 'One assembler, two machines',
    makes: 'Pass 2 for the second machine, and an assembler that takes its machine as a parameter',
    walk: [
      {"say": "You now have two machines and one assembler written for the first. Look at what each pass needs to know. Pass 1 reads labels and counts the lines that make words.", "ask": {"kind": "choice", "prompt": "Does pass 1 need to know what any instruction means?", "options": ["No: it only counts lines and records labels", "Yes"], "answer": "No: it only counts lines and records labels", "hint": "What does pass 1 do with the words LOAD or JUMP?", "why": "Nothing: it only counts. So pass 1 works for any machine unchanged."}},
      {"say": "Pass 2 is where the machine shows: which names exist, whether the opcode moves × 16 or × 256, and how big an argument may be.", "ask": {"kind": "number", "prompt": "On the second machine, what is the largest argument an instruction can have?", "answer": 255, "hint": "8 bits of argument.", "why": "8 bits hold 0 to 255."}},
      {"say": "So the assembler takes pass 2 as a **parameter**: a function handed to a function. The loop over lines is written once; each machine supplies its own pass 2.", "ask": {"kind": "choice", "prompt": "What should the second machine's pass 2 say about `JUMP 300`?", "options": ["300 doesn't fit in 8 bits", "Nothing: it's fine", "It needs a label"], "answer": "300 doesn't fit in 8 bits", "hint": "Compare 300 with 255.", "why": "300 is more than 255, so it doesn't fit in 8 bits."}},
      {"say": "DATA can now hold a label as well as a number: `p: DATA list` stores **the address of** list.", "ask": {"kind": "number", "prompt": "list is at address 30. What number is stored in word p?", "answer": 30, "hint": "DATA with a label stores that label's address.", "why": "30. A number that is an address is called a **pointer**, and the next lesson puts pointers to work."}},
      {"say": "Below you write pass 2 for the second machine and make the assembler take its pass 2 as a parameter."},
    ],
    board: [
      `Look at what the two passes depend on. Pass 1, \`symbols\`, only reads labels and counts lines that make words. It never asks what a word means, so it works for **any** machine unchanged.

Pass 2 is where the machine shows: which names exist, how far the opcode moves (× 16 or × 256), how big an argument may be (15 or 255). So write a pass 2 for the second machine, and make the assembler take pass 2 as a **parameter**: a function handed to a function. The loop stays written once.`,
      `Four instructions of the second machine take no argument: HALT, and three for the stack (3.10). Their word is just the opcode in the top bits.

And DATA may now hold a label as well as a number: \`p: DATA list\` stores **the address of** \`list\`. A number that is an address is a **pointer**, and the next lesson needs them.`,
    ],
    play: { widget: 'twoasm', say: 'One program, assembled for both machines side by side. Each line gets a first-machine word (8 bits) and a second-machine word (12 bits). Type LOAD 200 and see the first machine refuse it.' },
    predict: { q: 'What words do the two machines make for "JZ 9"? And for "LOAD 100"?', a: 'JZ is opcode 6 on both. First machine: 6 × 16 + 9 = 105. Second: 6 × 256 + 9 = 1545. "LOAD 100": the first machine refuses (100 doesn\'t fit in 4 bits); the second makes 1 × 256 + 100 = 356.' },
    pieces: [
      {
        note: '`list.includes(x)` is true when `x` is in the list. argOf (3.3) gives a number or a label\'s address.',
        code: `// NO_ARG: second-machine instructions without an argument.
const NO_ARG = ['HALT', 'PUSH', 'POP', 'RET']

// assembleWith2(t, table): pass 2 for the second machine.
// As assembleWith (3.3) with its sizes changed: the opcode
// moves 8 places up (× 256), arguments have 8 bits, DATA has
// all 12, and DATA may name a label: a pointer.
function assembleWith2(t, table) {
  const name = t[0].toUpperCase()
  if (name === 'DATA') {
    const n = argOf(t[1] ?? '', table)
    if (n === null || n > 4095) return { error: 'DATA needs 0 to 4095' }
    return { word: n }
  }
  const op = OPS2.indexOf(name)
  if (op === -1) return { error: \`no instruction called \${t[0]}\` }
  if (NO_ARG.includes(name)) return { word: op * 256 }
  const arg = argOf(t[1] ?? '', table)
  if (arg === null) return { error: \`\${t[0]} needs a number or label\` }
  if (arg > 255) return { error: \`\${arg} doesn't fit in 8 bits\` }
  return { word: op * 256 + arg }
}`,
      },
    ],
    flow: { id: 'assembleFor', after: 0, say: 'Step through `assembleFor` with each pass 2: the loop is the same; only the function it calls changes, and so do the words.' },
    turn: {
      know: 'A function is a value: `assembleFor(text, assembleWith2)` passes the function itself (no brackets), and inside, `pass2(t, table)` calls whichever one was passed.',
      task: 'Write the assembler once, for any machine.',
      needs: [
        'In **codes.js**, write `assembleFor(text, pass2)`.',
        'It is `assemble` (3.3), with `pass2(t, table)` where assemble calls `assembleWith(t, table)`.',
        'Then `assembleFor(text, assembleWith)` assembles for the first machine and `assembleFor(text, assembleWith2)` for the second.',
      ],
      hint: 'Copy nothing: type assemble\'s loop again and change the one call. symbols(text) is pass 1 for both.',
      solution: `// assembleFor(text, pass2): the two-pass assembler, for the
// machine whose pass 2 is given. Pass 1 serves every machine.
function assembleFor(text, pass2) {
  const table = symbols(text)
  const lines = text.split('\\n')
  const words = []
  for (let i = 0; i < lines.length; i = i + 1) {
    let t = tokens(lines[i])
    if (t.length > 0 && labelOf(t[0]) !== null) t = t.slice(1)
    if (t.length === 0) continue
    const r = pass2(t, table)
    if (r.error) return { error: r.error, line: i + 1 }
    words.push(r.word)
  }
  return { words }
}`,
    },
    checks: [
      { call: 'assembleWith2(["LOAD", "200"], {})', expect: { word: 456 }, message: '1 × 256 + 200.' },
      { call: 'assembleWith2(["RET"], {})', expect: { word: 3584 }, message: 'RET is opcode 14, no argument.' },
      { call: 'assembleWith2(["DATA", "list"], { list: 30 })', expect: { word: 30 }, message: 'A pointer: the address of list.' },
      { call: 'assembleWith2(["JUMP", "300"], {})', expect: { error: '300 doesn\'t fit in 8 bits' }, message: '8 bits reach 255.' },
      { call: 'assembleFor("loop: LOAD 15\\nJZ done\\nJUMP loop\\ndone: HALT", assembleWith)', expect: { words: [31, 99, 80, 0] }, message: 'The first machine, as before.' },
      { call: 'assembleFor("loop: LOAD 15\\nJZ done\\nJUMP loop\\ndone: HALT", assembleWith2)', expect: { words: [271, 1539, 1280, 0] }, message: 'The same text for the second machine.' },
      { call: 'assembleFor("LOAD 100", assembleWith)', expect: { error: '100 doesn\'t fit in 4 bits', line: 1 }, message: 'Too far for the first machine.' },
      { call: 'runCpu2(memory2(assembleFor("LOAD x\\nADD x\\nSTORE out\\nHALT\\nx: DATA 1500\\nout: DATA 0", assembleWith2).words), 20).mem[5]', expect: 3000, message: 'Assembled and run on the second machine: out is word 5.' },
    ],
    tryIt: ['assembleFor("LOAD 200\\nHALT", assembleWith2)', 'assembleFor("p: DATA list\\nlist: DATA 9", assembleWith2)', 'assembleFor("PUSH", assembleWith)'],
    quiz: [
      { q: 'Why does pass 1 work for both machines unchanged?', options: ['It only finds labels and counts words; it never encodes anything', 'Both machines have 16 words', 'It is run twice', 'It doesn\'t'], answer: 0, why: 'Every line that makes a word takes one address on either machine. What the word holds is pass 2\'s business.' },
      { q: 'What does passing assembleWith2 to assembleFor do?', options: ['assembleFor calls it as pass2 for each line, so the same loop makes second-machine words', 'It runs assembleWith2 once first', 'It copies the code', 'Nothing'], answer: 0, why: 'A function is a value. The parameter pass2 holds whichever function was passed, and pass2(t, table) calls it.' },
      { q: 'What is p in "p: DATA list"?', options: ['A word holding the address of list: a pointer', 'A copy of list', 'An instruction', 'An error'], answer: 0, why: 'argOf turns the label into its address, and DATA stores that number.' },
    ],
    limit: 'A pointer is in memory. But LOAD p loads the pointer itself, the address. To get the word **at** that address, the machine needs an instruction that reads twice.',
  },

  {
    id: 'fcu-3-8-pointers', stage: STAGE, num: '3.8', minutes: 40,
    title: 'Pointers: an address that can change',
    makes: 'LOADX and STOREX, and a program that adds up a list of any length',
    walk: [
      {"say": "`LOAD 30` always means word 30: the address is fixed inside the instruction.", "ask": {"kind": "choice", "prompt": "A list sits at words 30, 31, 32 and so on. Using only LOAD, how would you add it up?", "options": ["Write a separate LOAD for each address", "One LOAD in a loop"], "answer": "Write a separate LOAD for each address", "hint": "Can one LOAD instruction read a different word each time round?", "why": "Each LOAD reads one fixed word, so you would need one per item, and a list whose length isn't known in advance couldn't be added at all."}},
      {"say": "The fix: keep the address in a memory word, p, and add an instruction that uses it. **LOADX p** reads word p to get an address, then reads the word at that address: two trips to memory.", "ask": {"kind": "number", "prompt": "p holds 31, and word 31 holds 77. What does LOADX p put in a?", "answer": 77, "hint": "First read p to find the address, then read that address.", "why": "p says 31, and word 31 holds 77, so a becomes 77."}},
      {"say": "Now the address can change while the program runs.", "ask": {"kind": "number", "prompt": "The program adds 1 to p. Which address will the next LOADX p read?", "answer": 32, "hint": "p held 31.", "why": "p now holds 32, so the next LOADX reads word 32: the next item. A loop of LOADX p, add 1 to p, walks the whole list."}},
      {"say": "This is **indirect addressing**, and p is a **pointer**. STOREX p works the same the other way: it writes a into the word whose address is in p.", "ask": {"kind": "choice", "prompt": "What makes a number a pointer?", "options": ["How it is used: as an address", "A special bit that marks it", "Being stored at a high address"], "answer": "How it is used: as an address", "hint": "Is a pointer stored any differently from any other number?", "why": "It is an ordinary number. Only LOADX and STOREX using it as an address make it a pointer. Every list, string and array in every language runs on this."}},
      {"say": "Below you add LOADX and STOREX to the processor and write a program that adds up a list of any length."},
    ],
    board: [
      `\`LOAD 30\` always means word 30: the address is fixed inside the instruction. To walk along a list you need an address that **changes as the program runs**. Keep it in a memory word, \`p\`, and add an instruction that uses it: **LOADX p** reads word p to get an address, then reads the word at that address. Two trips to memory.

Then walking a list is: LOADX p for the current item, then add 1 to p, and go round. This is **indirect addressing**, and the word p is a pointer. Every list, string and array in every language runs on it.`,
      `STOREX p is the same the other way: write a into the word whose address is in p.

The address port has 8 wires (3.6), so only the low 8 bits of the pointer get through. A pointer is an ordinary number; what makes it a pointer is how it is used.`,
    ],
    play: { widget: 'machine2ptr', say: 'A worked example: copying a 3-word list with two pointers, from and to. Step through it and watch each LOADX make two reads and each STOREX one, and the pointers move along.' },
    predict: { q: 'Word 20 holds 40, and word 40 holds 7. What is a after LOAD 20? After LOADX 20?', a: 'LOAD 20 gives 40, the pointer itself. LOADX 20 reads word 20 (40), then word 40: a = 7.' },
    pieces: [
      {
        note: 'Two reads in a row: the result of the first is the address of the second.',
        code: `// LOADX p: a = the word whose address is in word p.
EXEC2.LOADX = (cpu, arg) => {
  const address = read2(cpu.mem, arg) // read the pointer
  cpu.a = read2(cpu.mem, address) // read what it points at
}

// STOREX p: the word whose address is in word p = a.
EXEC2.STOREX = (cpu, arg) => {
  const address = read2(cpu.mem, arg)
  cpu.mem = write2(cpu.mem, address, cpu.a)
}

// runText2(text, limit): assemble for the second machine and
// run it, or give the assembler's error.
function runText2(text, limit) {
  const result = assembleFor(text, assembleWith2)
  if (result.error) return result
  return runCpu2(memory2(result.words), limit)
}

// outOf(text, limit): run a program and give the word at its
// label out, where it leaves its answer.
function outOf(text, limit) {
  const cpu = runText2(text, limit)
  if (cpu.error) return cpu
  return read2(cpu.mem, symbols(text).out)
}`,
      },
    ],
    flow: { id: 'loadx', after: 0, say: 'Step through LOADX: the first read gives an address, the second gives the value.' },
    turn: {
      know: '`list.map(n => `       DATA ${n}`).join(\'\\n\')` makes one DATA line per number. In a template string, `${...}` can hold that whole expression. Words start at 0 and labels like `list:` can stand on a line of their own, naming the next word.',
      task: 'Write a program that adds up a list, whatever its length.',
      needs: [
        'In **codes.js**, write `sumListText(list)`, returning program text.',
        'Data at the end: `out: DATA 0`, `one: DATA 1`, `left: DATA` the list\'s length, `p: DATA list`, then `list:` and one DATA line per number.',
        'Loop: if left is 0, HALT. Otherwise LOADX p, add it to out, add 1 to p, take 1 from left, and go round.',
      ],
      hint: 'loop: LOAD left / JZ done / LOADX p / ADD out / STORE out / LOAD p / ADD one / STORE p / LOAD left / SUB one / STORE left / JUMP loop / done: HALT, then the data.',
      solution: `// sumListText(list): a program that adds up the list into
// out, walking it with the pointer p.
function sumListText(list) {
  return \`loop:  LOAD left    ; items left?
       JZ done
       LOADX p      ; a = the item p points at
       ADD out
       STORE out    ; out = out + item
       LOAD p
       ADD one
       STORE p      ; p points at the next item
       LOAD left
       SUB one
       STORE left
       JUMP loop
done:  HALT
out:   DATA 0
one:   DATA 1
left:  DATA \${list.length}
p:     DATA list
list:
\${list.map(n => \`       DATA \${n}\`).join('\\n')}\`
}`,
    },
    checks: [
      { call: 'outOf("LOADX p\\nSTORE out\\nHALT\\np: DATA v\\nv: DATA 77\\nout: DATA 0", 20)', expect: 77, message: 'LOADX reads through the pointer.' },
      { call: 'outOf("LOADI 9\\nSTOREX p\\nLOAD v\\nSTORE out\\nHALT\\np: DATA v\\nv: DATA 0\\nout: DATA 0", 20)', expect: 9, message: 'STOREX writes through the pointer.' },
      { call: 'outOf(sumListText([5, 10, 20]), 500)', expect: 35, message: 'The program should leave 5 + 10 + 20 = 35 at label out.' },
      { call: 'outOf(sumListText([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), 1000)', expect: 55, message: 'Ten items: the same program, longer list.' },
      { call: 'outOf(sumListText([]), 100)', expect: 0, message: 'No items: straight to HALT.' },
      { call: 'outOf(sumListText([4000, 95]), 100)', expect: 4095, message: 'The largest 12-bit number.' },
    ],
    tryIt: ['sumListText([2, 3])', 'runText2(sumListText([1, 2, 3]), 500).steps', 'outOf("LOAD p\\nSTORE out\\nHALT\\np: DATA v\\nv: DATA 77\\nout: DATA 0", 20)'],
    quiz: [
      { q: 'How many memory reads does LOADX make, not counting the fetch?', options: ['Two: the pointer, then the word it points at', 'One', 'Three', 'None'], answer: 0, why: 'The first read\'s value is the second read\'s address.' },
      { q: 'Why can one program sum a list of any length?', options: ['The pointer moves along by 1 each time, so the same instructions reach every item', 'It is unrolled', 'The list is in a register', 'It can\'t'], answer: 0, why: 'With a fixed address you\'d need one ADD per item. A pointer turns that into a loop.' },
      { q: 'What makes the word p a pointer?', options: ['How it is used: as an address by LOADX and STOREX', 'A special bit', 'Its label', 'Its size'], answer: 0, why: 'Memory holds numbers. A number becomes an address when an instruction sends it to the address port.' },
    ],
    limit: 'Adding needs no decisions about the values. Finding the **largest** item does: is this one bigger than the best so far? JZ only knows "equal to zero". The machine needs to tell bigger from smaller.',
  },

  {
    id: 'fcu-3-9-compare', stage: STAGE, num: '3.9', minutes: 40,
    title: 'Bigger or smaller: the negative flag',
    makes: 'A jump on the negative flag, and the stage gate: the largest of a list',
    walk: [
      {"say": "The machine can test for zero with JZ. To compare x and y, subtract: x − y is negative when x is smaller. Lesson 2.7 showed a negative result has its top bit set.", "ask": {"kind": "choice", "prompt": "Is 3 − 5 negative?", "options": ["Yes", "No"], "answer": "Yes", "hint": "3 is smaller than 5.", "why": "3 − 5 is −2, which wraps to a number with its top bit set: the arithmetic unit's negative flag is live."}},
      {"say": "So one more instruction does it: **JNEG** jumps when a is negative, and otherwise carries on.", "ask": {"kind": "choice", "prompt": "`LOADI 9`, then `SUB five` (five holds 5), then `JNEG neg`. Does it jump?", "options": ["No", "Yes"], "answer": "No", "hint": "What is 9 − 5?", "why": "9 − 5 = 4, which isn't negative, so it carries on."}},
      {"say": "On 12 bits there are 4096 values, and the top bit splits them in half at 2048.", "ask": {"kind": "choice", "prompt": "Why must the numbers being compared stay below 2048?", "options": ["Bigger ones can make x − y wrap past the top bit and give the wrong sign", "The memory only holds 2048 words", "JNEG only reads 11 bits"], "answer": "Bigger ones can make x − y wrap past the top bit and give the wrong sign", "hint": "Try 3000 − 10: its top bit is set, though the answer is positive.", "why": "A big difference can land on a pattern with its top bit set, so the sign is wrong. Real processors add a carry flag for this; here, keep values under 2048."}},
      {"say": "To find the largest item of a list: start with best = the first item. For each next item, work out item − best. If it is negative, the item is smaller: skip it. Otherwise it becomes the new best.", "ask": {"kind": "number", "prompt": "The list is 3, 9, 4. What is best after looking at the second item?", "answer": 9, "hint": "9 − 3 isn't negative.", "why": "9 − 3 = 6, not negative, so best becomes 9. Then 4 − 9 is negative, so 9 stays."}},
      {"say": "That plan uses a loop, a pointer and a decision: everything the first machine lacked. Below you add JNEG, step through the plan as a flow chart, and write the largest-of-a-list program."},
    ],
    board: [
      `To compare x and y, subtract: x − y. If it is negative, x is smaller. And lesson 2.7 showed that a negative result has its **top bit** set: the arithmetic unit already reports that as the \`negative\` flag. So one more instruction: **JNEG** jumps when a is negative, otherwise carries on.

This works while the numbers are under 2048 (half of 4096). Bigger ones can make x − y wrap past the top bit, which is why real processors also have a carry flag. Here, keep values below 2048.`,
      `The largest of a list: start with \`best\` = the first item. For each item, compute item − best. Negative means smaller: skip it. Otherwise it is the new best. That is a loop, a pointer and a decision: everything the first machine was missing. Step through the plan as a flow chart, then write it.`,
    ],
    play: { widget: 'machine2cmp', say: 'A worked example: a program that keeps the bigger of two numbers. Step to the SUB and look at a\'s top bit, then watch JNEG decide. Change x and y.' },
    predict: { q: 'With 12-bit words, what is 30 − 45, and does JNEG jump?', a: '30 − 45 = −15, which in 12 bits is 4096 − 15 = 4081 = 1111 1111 0001. The top bit is 1: negative, so JNEG jumps.' },
    pieces: [
      {
        note: 'alu (2.7) gives `negative`: the top bit of the result. Adding 0 passes a through the unit to read its flags.',
        code: `// JNEG target: jump if a is negative (its top bit is set).
EXEC2.JNEG = (cpu, arg) => {
  if (alu('add', cpu.a, 0, WORD).negative) cpu.pc = arg
}`,
      },
    ],
    flow: { id: 'largest', after: 0, say: 'The largest-of-a-list plan before it is written. Step through [3, 9, 4].' },
    turn: {
      know: 'Build the program as in 3.8: a loop with a pointer p over `list:`, and a counter `left`. The answer goes in `out`, which can be `best` itself. LOADX p reads the current item; LOAD p, ADD one, STORE p moves on. The list has at least one item, all under 2048.',
      task: 'The stage gate: write a program that finds the largest number in a list.',
      needs: [
        'In **codes.js**, write `largestText(list)`, returning program text that leaves the largest item in `out`.',
        'Start with out = the first item. Then for each item: item − out; JNEG past the update if negative; otherwise out = item.',
        'End with HALT. Data: `out`, `one`, `left` (the length), `p: DATA list`, and the list.',
      ],
      hint: 'LOADX p / STORE out, then loop: LOAD left / JZ done / LOADX p / SUB out / JNEG skip / LOADX p / STORE out / skip: LOAD p / ADD one / STORE p / LOAD left / SUB one / STORE left / JUMP loop.',
      solution: `// largestText(list): a program leaving the list's largest
// item in out. Items are compared by subtracting.
function largestText(list) {
  return \`       LOADX p
       STORE out    ; best so far = the first item
loop:  LOAD left    ; items left?
       JZ done
       LOADX p
       SUB out      ; item - best
       JNEG skip    ; negative: smaller, keep best
       LOADX p
       STORE out    ; not smaller: the new best
skip:  LOAD p
       ADD one
       STORE p
       LOAD left
       SUB one
       STORE left
       JUMP loop
done:  HALT
out:   DATA 0
one:   DATA 1
left:  DATA \${list.length}
p:     DATA list
list:
\${list.map(n => \`       DATA \${n}\`).join('\\n')}\`
}`,
    },
    checks: [
      { call: 'runText2("LOADI 3\\nSUB five\\nJNEG neg\\nHALT\\nneg: LOADI 1\\nHALT\\nfive: DATA 5", 20).a', expect: 1, message: '3 − 5 is negative: JNEG jumps.' },
      { call: 'runText2("LOADI 9\\nSUB five\\nJNEG neg\\nLOADI 2\\nHALT\\nneg: LOADI 1\\nHALT\\nfive: DATA 5", 20).a', expect: 2, message: '9 − 5 is not: no jump, on to LOADI 2.' },
      { call: 'outOf(largestText([3, 9, 4]), 500)', expect: 9, message: 'The largest is in the middle.' },
      { call: 'outOf(largestText([7]), 100)', expect: 7, message: 'With one item, that item is the largest: out should be 7.' },
      { call: 'outOf(largestText([0, 2047, 5]), 500)', expect: 2047, message: 'The largest allowed value.' },
      { call: 'outOf(largestText([12, 3, 12, 1]), 500)', expect: 12, message: 'A tie keeps 12.' },
      { call: 'outOf(largestText([5, 4, 3, 2, 1, 6]), 1000)', expect: 6, message: 'The largest comes last.' },
    ],
    tryIt: ['outOf(largestText([100, 400, 250]), 500)', 'runText2(largestText([1, 2, 3]), 500).steps', 'alu("sub", 30, 45, 12)'],
    quiz: [
      { q: 'How does the machine tell that x < y?', options: ['x − y has its top bit set: the negative flag', 'It compares bit by bit with a special circuit', 'JZ', 'It can\'t'], answer: 0, why: 'Subtraction in two\'s complement (2.7) gives a result whose top bit says negative.' },
      { q: 'Why must the values stay under 2048?', options: ['A larger difference can reach the top bit by size, not by sign, and look negative', 'Memory is too small', 'DATA only holds 2047', 'JNEG is slow'], answer: 0, why: '12 bits hold −2048 to 2047 when read as signed. 3000 − 100 = 2900 would read as negative.' },
      { q: 'Why does the program start with best = the first item, not 0?', options: ['So the answer is always an item of the list', 'It is faster', '0 is not allowed', 'JNEG needs it'], answer: 0, why: 'Starting at 0 also works for these lists, but starting with a real item is right for any values the comparison can handle.' },
    ],
    limit: 'Every program so far is one block. Real programs reuse pieces: "find the largest" called from two places. CALL could jump to it, but where does it come back to? It has to remember who called, and calls can be inside calls.',
  },

  {
    id: 'fcu-3-10-stack', stage: STAGE, num: '3.10', minutes: 45,
    title: 'The stack: calling and coming back',
    makes: 'PUSH, POP, CALL and RET, with the stack at the top of memory',
    walk: [
      {"say": "A piece of code used from two places is called a **subroutine**. Jumping to it is easy.", "ask": {"kind": "choice", "prompt": "When the subroutine finishes, where must it jump back to?", "options": ["Just after whichever CALL reached it", "Always to address 0", "The end of the program"], "answer": "Just after whichever CALL reached it", "hint": "It was called from two different places.", "why": "It must go back to the place that called it this time, which can differ each time. So CALL must save the return address, and RET must jump to it."}},
      {"say": "Where to save the return address? Try one fixed memory word.", "ask": {"kind": "choice", "prompt": "Subroutine A calls subroutine B, and both CALLs save the return address in the same word. What goes wrong?", "options": ["B's CALL overwrites A's return address, so A can't get back", "Nothing", "B can't return"], "answer": "B's CALL overwrites A's return address, so A can't get back", "hint": "What is left in that word after the second CALL?", "why": "The second CALL replaces the first return address. B returns to A fine, but A has lost the address it needed."}},
      {"say": "What works is a pile where the last thing put on is the first taken off: a **stack**. Each CALL puts its return address on top; each RET takes the top one off.", "ask": {"kind": "choice", "prompt": "Calls go main → A → B. In what order do the returns happen?", "options": ["B back to A, then A back to main", "A back to main, then B back to A", "Both at once"], "answer": "B back to A, then A back to main", "hint": "The last address put on the stack comes off first.", "why": "B's return address is on top, so B returns to A first; then A's address is on top, and A returns to main. Nested calls come back in the right order by themselves."}},
      {"say": "The stack lives at the top of memory and grows **down**. A register, **sp** (the stack pointer), holds the address of the newest item. PUSH: take 1 from sp, then write there. POP: read there, then add 1 to sp.", "ask": {"kind": "number", "prompt": "sp starts at 0. On 8 address bits, which address does the first PUSH write to?", "answer": 255, "hint": "0 − 1 wraps round.", "why": "0 − 1 wraps to 255, the top of memory. Programs grow up from 0 and the stack grows down from 255."}},
      {"say": "PUSH and POP can also save a while you use it for something else.", "ask": {"kind": "number", "prompt": "`LOADI 7`, `PUSH`, `LOADI 0`, `POP`. What is in a?", "answer": 7, "hint": "POP takes back the value PUSH saved.", "why": "7 was pushed, a was set to 0, then POP brought 7 back."}},
      {"say": "Below you add PUSH, POP, CALL and RET to the processor and write a subroutine called from two places."},
    ],
    board: [
      `A piece of code used from two places is a **subroutine**. Jumping to it is easy. Coming back is the problem: the subroutine must jump back to just after **whichever** CALL reached it. So CALL must save that address, pc (already moved on), and RET must jump to it.

Where to save it? One fixed word fails as soon as a subroutine calls another: the second CALL overwrites the first return address. What works is a pile where the last thing put on is the first taken off: a **stack**. Each CALL puts its return address on top; each RET takes the top one off. Nested calls come back in the right order by themselves.`,
      `The stack lives in memory, at the top, growing **down**. The register **sp**, the stack pointer, holds the address of the newest item. PUSH: sp = sp − 1, then write there. POP: read there, then sp = sp + 1. sp powers on at 0, so the first push goes to 0 − 1, which in 8 bits wraps to **255**: the top of memory. Programs grow up from 0; the stack grows down from 255.

PUSH and POP also let a program save a: put it on the stack, use a for something else, take it back.`,
    ],
    play: { widget: 'machine2stack', say: 'A subroutine, double, called from two places. Step through and watch the stack at the top of memory: each CALL pushes where to come back to, each RET pops it. Then try the program where one subroutine calls another.' },
    predict: { q: 'sp is 0. A program does PUSH (a = 5), then CALL 20 from address 3. What is sp, and what is in words 255 and 254?', a: 'PUSH: sp = 255, word 255 = 5. CALL: pc had already moved on to 4, so sp = 254, word 254 = 4, and pc = 20. sp is 254.' },
    pieces: [
      {
        note: 'subtract and add (1.7, 2.7) at 8 bits wrap: 0 − 1 is 255, 255 + 1 is 0.',
        code: `// push2 / pop2: the stack at the top of memory, growing
// down. sp is the address of the newest item.
function push2(cpu, value) {
  cpu.sp = subtract(cpu.sp, 1, ADDR) // 0 - 1 wraps to 255
  cpu.mem = write2(cpu.mem, cpu.sp, value)
}
function pop2(cpu) {
  const value = read2(cpu.mem, cpu.sp)
  cpu.sp = add(cpu.sp, 1, ADDR)
  return value
}

// PUSH: a onto the stack. POP: the top of the stack into a.
EXEC2.PUSH = cpu => push2(cpu, cpu.a)
EXEC2.POP = cpu => { cpu.a = pop2(cpu) }`,
      },
    ],
    flow: { id: 'callRet', after: 0, say: 'Step through a call inside a call: two return addresses go on the stack and come off in the opposite order.' },
    turn: {
      know: 'When an instruction runs, `cpu.pc` already holds the address of the next instruction (cpuStep2 moved it on). That is exactly where a call must come back to.',
      task: 'Give the second machine its last two instructions: CALL and RET.',
      needs: [
        'In **codes.js**, add `EXEC2.CALL = (cpu, arg) => { ... }`: push pc, then jump to arg.',
        'Add `EXEC2.RET = cpu => { ... }`: pop the return address into pc.',
      ],
      hint: '`push2(cpu, cpu.pc)` then `cpu.pc = arg`. And `cpu.pc = pop2(cpu)`.',
      solution: `// CALL target: save where to come back to, then jump.
EXEC2.CALL = (cpu, arg) => {
  push2(cpu, cpu.pc) // pc already points past the CALL
  cpu.pc = arg
}

// RET: come back to the newest saved address.
EXEC2.RET = cpu => { cpu.pc = pop2(cpu) }`,
    },
    checks: [
      { call: 'outOf("LOADI 7\\nPUSH\\nLOADI 0\\nPOP\\nSTORE out\\nHALT\\nout: DATA 0", 20)', expect: 7, message: 'PUSH saves a; POP brings it back.' },
      { call: 'runText2("LOADI 7\\nPUSH\\nHALT", 20).sp', expect: 255, message: 'The first push goes to 255.' },
      { call: 'runText2("LOADI 7\\nPUSH\\nHALT", 20).mem[255]', expect: 7, message: 'The top of memory.' },
      { call: 'outOf("        LOAD x\\n        CALL double\\n        STORE out\\n        CALL double\\n        STORE out\\n        HALT\\ndouble: STORE tmp\\n        ADD tmp\\n        RET\\ntmp:    DATA 0\\nx:      DATA 5\\nout:    DATA 0", 50)', expect: 20, message: 'double, called from two places: 5 → 10 → 20.' },
      { call: '(r => [r.sp, r.steps])(runText2("        LOAD x\\n        CALL double\\n        STORE out\\n        CALL double\\n        STORE out\\n        HALT\\ndouble: STORE tmp\\n        ADD tmp\\n        RET\\ntmp:    DATA 0\\nx:      DATA 5\\nout:    DATA 0", 50))', expect: [0, 12], message: 'Every CALL was matched by a RET: the stack is empty again, after all 12 instructions.' },
      { call: 'outOf("       CALL outer\\n       STORE out\\n       HALT\\nouter: CALL inner\\n       ADD one\\n       RET\\ninner: LOADI 40\\n       RET\\none:   DATA 1\\nout:   DATA 0", 50)', expect: 41, message: 'A call inside a call comes back in the right order.' },
    ],
    tryIt: ['runText2("CALL f\\nHALT\\nf: RET", 10)', 'runText2("       CALL outer\\n       HALT\\nouter: CALL inner\\n       RET\\ninner: HALT", 10).mem.slice(254)', 'runText2("x: CALL x", 5).sp'],
    quiz: [
      { q: 'Why can\'t CALL save its return address in one fixed word?', options: ['A call inside the subroutine would overwrite it', 'One word is too small', 'Memory is read-only', 'It can'], answer: 0, why: 'The inner CALL writes over the outer return address, and the outer RET goes to the wrong place.' },
      { q: 'Why does the first PUSH write to word 255?', options: ['sp powers on at 0, and 0 − 1 wraps to 255 in 8 bits', '255 is reserved', 'PUSH starts at the end', 'The assembler puts it there'], answer: 0, why: 'subtract(0, 1, 8) = 255. The stack starts at the top and grows down, away from the program.' },
      { q: 'What does "x: CALL x" do, run for ever?', options: ['Pushes a return address every time until the stack runs down into the program and overwrites it', 'Nothing', 'Stops after one call', 'Returns'], answer: 0, why: 'Calls without returns pile up: a stack overflow. Here the stack eventually writes over the program itself.' },
    ],
    limit: 'You built a processor with a stack and an assembler for it, and you can write programs with loops, lists, decisions and subroutines. But every line still names a register or an address. Next: a language where you write `total = total + item` and a program writes the assembly for you.',
  },
]
