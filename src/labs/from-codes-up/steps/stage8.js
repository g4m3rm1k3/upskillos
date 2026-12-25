// Stage 6: Operating systems. How can many programs share one machine safely? On the learner's second
// machine: a process is a program plus its saved registers; the kernel's loop gives each a turn; a timer
// takes the processor back from programs that won't give it up; TRAP (the unused opcode 15) asks the
// kernel for services; every memory access is checked against the process's limit; and a tiny file
// system keeps data in blocks. The gate runs three programs, one hostile, and the other two finish.

const STAGE = 'Stage 6 · Operating systems'

const A = 'LOADI 1\\nSTORE x\\nTRAP 0\\nLOADI 2\\nSTORE x\\nHALT\\nx: DATA 0'
const B = 'LOADI 7\\nTRAP 0\\nLOADI 8\\nHALT'
const COUNT = 'loop:  LOAD n\\n       JZ done\\n       TRAP 1\\n       SUB one\\n       STORE n\\n       JUMP loop\\ndone:  HALT\\nn:     DATA 3\\none:   DATA 1'

export const stage8 = [
  {
    id: 'fcu-6-1-processes', stage: STAGE, num: '6.1', minutes: 40,
    title: 'Two programs, one processor: taking turns',
    makes: 'Processes with saved registers, and a kernel loop that runs them in turn',
    walk: [
      {"say": "Your processor runs one instruction at a time, from one pc. Yet a computer seems to run many programs at once.", "ask": {"kind": "choice", "prompt": "How can one processor run two programs \"at once\"?", "options": ["Run one for a while, then the other, switching quickly", "Run two instructions at the same time", "It can't"], "answer": "Run one for a while, then the other, switching quickly", "hint": "One pc can only point at one place.", "why": "It takes turns, fast enough that both seem to run."}},
      {"say": "To pause a program and resume it later, you must keep everything it was in the middle of.", "ask": {"kind": "choice", "prompt": "What must be saved when a program is paused?", "options": ["Its registers: pc, a and sp", "Only its pc", "Nothing"], "answer": "Its registers: pc, a and sp", "hint": "What would be lost if the other program ran with the same registers?", "why": "pc says where it was, a what it was working on, sp where its stack is. Restore all three and the program can't tell it was paused. Saving and loading them is a **context switch**; a program plus its saved registers is a **process**."}},
      {"say": "The program that does the switching is the **kernel**, the heart of an operating system. In this first version a program hands the processor back only when it asks, by running **TRAP**, the opcode 15 that has no instruction. `TRAP 0` means \"let someone else run\".", "ask": {"kind": "choice", "prompt": "A program loops for ever and never runs TRAP. What happens to the other programs?", "options": ["They never run again", "They run anyway"], "answer": "They never run again", "hint": "Who decides when the processor is handed back?", "why": "Only the looping program can give the processor back, and it never does. This is **cooperative** sharing, how early Windows and Macs worked, and why one stuck program could freeze them. The next lesson fixes it."}},
      {"say": "Below you make processes, run one until it traps, and write the kernel's loop that gives each process its turn."},
    ],
    board: [
      `One processor runs one instruction at a time, from one pc. To run two programs "at once", run one for a while, then **save its registers** (pc, a, sp) and **load the other's**. Saving and loading is a **context switch**, and a program plus its saved registers is a **process**. Neither program can tell it was paused: its registers come back exactly as they were.

On your machine a process is just an object: a name, a cpu state \`{ pc, a, sp, mem, halted }\`, and things the kernel keeps about it. The program that does the switching is the **kernel**, the heart of an operating system.`,
      `When does a program give the processor back? In this first version, only when it asks: it executes a **TRAP**, opcode 15, the one with no instruction. Real processors treat such words as a call into the kernel; here the kernel looks at the next word before running it, and stops the process there. \`TRAP 0\` means "I'll wait: let someone else run". This is **cooperative** sharing, and early Windows and Macs worked this way.

The kernel's loop takes, as a parameter, the function that runs a process until it gives the processor back: written once, it serves this lesson and the next.`,
    ],
    play: { widget: 'kernelCoop', say: 'Two processes taking turns, each running until its TRAP 0. Step one turn at a time and watch the saved registers. Then try the set where one program never yields.' },
    predict: { q: 'Process A: LOADI 1, STORE x, TRAP 0, LOADI 2, STORE x, HALT. Process B: LOADI 7, TRAP 0, LOADI 8, HALT. In what order do they run, turn by turn?', a: 'A runs to its TRAP 0 (two instructions), then B to its TRAP 0 (one), then A finishes, then B finishes: A, B, A, B.' },
    pieces: [
      {
        note: 'assembleOS is a pass 2 (3.7) that knows TRAP and hands every other line to assembleWith2. `fromBits(toBits(word, WORD).slice(0, 4))` is the opcode, as in decode2.',
        code: `const TRAP = 15 // the opcode with no instruction: a kernel call

// assembleOS(t, table): pass 2 for programs under the kernel.
function assembleOS(t, table) {
  if (t[0].toUpperCase() !== 'TRAP') return assembleWith2(t, table)
  const n = argOf(t[1] ?? '', table)
  if (n === null || n > 255) return { error: 'TRAP needs 0 to 255' }
  return { word: TRAP * 256 + n }
}

// makeProc(name, text, limit): a program, assembled, with its
// own saved registers. limit is used from lesson 6.4.
function makeProc(name, text, limit) {
  const r = assembleFor(text, assembleOS)
  if (r.error) throw new Error(\`\${name}, line \${r.line}: \${r.error}\`)
  const mem = memory2(r.words)
  const cpu = { pc: 0, a: 0, sp: 0, mem, halted: false }
  return { name, cpu, limit, out: [], steps: 0, fault: null }
}

// trapAt(cpu): the service number if the next word is a TRAP.
function trapAt(cpu) {
  const bits = toBits(read2(cpu.mem, cpu.pc), WORD)
  if (fromBits(bits.slice(0, 4)) !== TRAP) return null
  return fromBits(bits.slice(4))
}

// SERVICES: what the kernel does for each TRAP number.
const SERVICES = {}
SERVICES[0] = proc => proc // 0: yield, nothing to do

// service(proc): handle a TRAP the process stopped at, then
// step past it. A process not at a TRAP is left alone.
function service(proc) {
  const n = trapAt(proc.cpu)
  if (n === null || proc.cpu.halted) return proc
  const done = (SERVICES[n] ?? (p => p))(proc)
  const pc = add(done.cpu.pc, 1, ADDR)
  return { ...done, cpu: { ...done.cpu, pc } }
}

// schedule(procs, run, rounds): the kernel's loop. Each round
// every process still running gets a turn: run(proc) runs it
// until it gives the processor back. order records the turns.
function schedule(procs, run, rounds) {
  let list = procs
  const order = []
  for (let r = 0; r < rounds; r = r + 1) {
    if (list.every(p => p.cpu.halted)) break
    list = list.map(p => {
      if (p.cpu.halted) return p
      order.push(p.name)
      return service(run(p))
    })
  }
  return { procs: list, order }
}`,
      },
    ],
    flow: { id: 'schedule', after: 0, say: 'Step through the kernel loop: each process gets a turn, its TRAP is serviced, and the next is switched in.' },
    turn: {
      know: 'cpuStep2 (3.6) runs one instruction. A program that never traps would keep the processor for ever, so stop after 200 instructions: that stands for "for ever" here. Count the instructions run into `steps`.',
      task: 'Write the cooperative run: until the process traps or halts.',
      needs: [
        'In **codes.js**, write `runUntilTrap(proc)`.',
        'Step its cpu with cpuStep2 while it isn\'t halted, `trapAt(cpu)` is null, and fewer than 200 steps have run.',
        'Return a copy of the process with the new cpu and `steps` increased by the number run.',
      ],
      hint: '`let cpu = proc.cpu; let steps = 0; while (...) { cpu = cpuStep2(cpu); steps = steps + 1 }` then `return { ...proc, cpu, steps: proc.steps + steps }`.',
      solution: `// runUntilTrap(proc): run until the process asks the kernel
// for something (TRAP) or halts. 200 stands for "for ever".
function runUntilTrap(proc) {
  let cpu = proc.cpu
  let steps = 0
  while (!cpu.halted && trapAt(cpu) === null && steps < 200) {
    cpu = cpuStep2(cpu)
    steps = steps + 1
  }
  return { ...proc, cpu, steps: proc.steps + steps }
}`,
    },
    checks: [
      { call: 'trapAt(makeProc("t", "TRAP 5", 32).cpu)', expect: 5, message: 'TRAP 5 is word 3845.' },
      { call: 'runUntilTrap(makeProc("A", "' + A + '", 32)).cpu.pc', expect: 2, message: 'A stops at its TRAP, word 2.' },
      { call: 'runUntilTrap(makeProc("A", "' + A + '", 32)).steps', expect: 2, message: 'Two instructions run.' },
      { call: 'schedule([makeProc("A", "' + A + '", 32), makeProc("B", "' + B + '", 32)], runUntilTrap, 10).order', expect: ['A', 'B', 'A', 'B'], message: 'They take turns.' },
      { call: 'schedule([makeProc("A", "' + A + '", 32), makeProc("B", "' + B + '", 32)], runUntilTrap, 10).procs.map(p => p.cpu.a)', expect: [2, 8], message: 'Each finished with its own registers.' },
      { call: 'schedule([makeProc("F", "loop: JUMP loop", 32), makeProc("B", "' + B + '", 32)], runUntilTrap, 1).procs[0].steps', expect: 200, message: 'A program that never yields keeps the processor: B waits 200 instructions.' },
    ],
    tryIt: ['makeProc("A", "LOADI 1\\nTRAP 0\\nHALT", 32)', 'schedule([makeProc("A", "TRAP 0\\nTRAP 0\\nHALT", 32), makeProc("B", "TRAP 0\\nHALT", 32)], runUntilTrap, 10).order'],
    quiz: [
      { q: 'What does a context switch save and restore?', options: ['The registers: pc, a, sp (and here each process\'s memory stays its own)', 'The whole program text', 'Nothing', 'Only the output'], answer: 0, why: 'With its registers back exactly as they were, a program carries on as if never paused.' },
      { q: 'Why does the kernel check for a TRAP before running the next instruction?', options: ['A TRAP is a request to the kernel, so the process stops there and the kernel acts', 'TRAP is illegal', 'To save time', 'It doesn\'t'], answer: 0, why: 'Opcode 15 has no instruction; it is the program\'s way to call the kernel.' },
      { q: 'What goes wrong with cooperative sharing?', options: ['A program that never yields keeps the processor and everyone else waits', 'Programs run twice', 'Registers are lost', 'Nothing'], answer: 0, why: 'One buggy or greedy loop freezes the whole machine.' },
    ],
    limit: 'The kernel only gets the processor back when a program is polite. It needs a way to take it back by force.',
  },

  {
    id: 'fcu-6-2-timer', stage: STAGE, num: '6.2', minutes: 30,
    title: 'The timer: taking the processor back',
    makes: 'A time-sliced run: each turn lasts at most a fixed number of instructions',
    walk: [
      {"say": "Cooperative sharing trusts every program to give the processor back. Real machines don't trust: they have a **timer**, a counter like yours from 2.5 that counts down one per clock tick.", "ask": {"kind": "choice", "prompt": "When the timer reaches 0 it raises an **interrupt**. What does the processor do?", "options": ["Stops the program and jumps into the kernel, whether the program likes it or not", "Waits for the program to TRAP", "Halts the machine"], "answer": "Stops the program and jumps into the kernel, whether the program likes it or not", "hint": "The point is not to depend on the program.", "why": "The kernel takes control, sets the timer again, and switches to the next process."}},
      {"say": "Each turn is then at most one **time slice**.", "ask": {"kind": "choice", "prompt": "A program loops for ever. With a timer, what happens to the others?", "options": ["They still run: the loop only gets its slice each round", "They never run"], "answer": "They still run: the loop only gets its slice each round", "hint": "Who ends each turn now?", "why": "The timer ends every turn, so the loop wastes only its own slices. This is **preemptive** multitasking, and every modern operating system does it."}},
      {"say": "Two processes take turns with a slice of 3 instructions. F loops for ever; C has 5 instructions and then halts.", "ask": {"kind": "number", "prompt": "How many turns does C need to finish?", "answer": 2, "hint": "3 instructions per turn.", "why": "3 in the first turn, then the last 2: 2 turns, with F's turns in between."}},
      {"say": "Only the run function changes: instead of \"until it traps\", it is \"until it traps or its slice is used up\". `timeSlice(3)` makes such a function with 3 built in: a function that returns a function, like matchRow in 1.5. Below you write it and watch a runaway loop share the machine."},
    ],
    board: [
      `Real machines have a **timer**: a counter, built from the same flip-flops and adder as your counter in 2.5, that counts down one per clock tick. When it reaches 0 it raises an **interrupt**: the processor stops what it is doing and jumps into the kernel, whether the program likes it or not. The kernel sets the timer again and switches to the next process.

Each turn is then at most one **time slice**. A program that loops for ever still only gets its slice; the others still run. This is **preemptive** multitasking, and every modern operating system does it.`,
      `On your machine, the kernel's loop already gives turns. Only the run function changes: instead of "until it traps", it is "until it traps **or** its slice is used up". Building that function from a slice size is a function that **returns** a function, like matchRow (1.5): \`timeSlice(3)\` is a run function with 3 built in.`,
    ],
    play: { widget: 'kernelTimer', say: 'The same kernel with a timer. A program that loops for ever now gets only its slice. Change the slice size and step through the turns.' },
    predict: { q: 'With slices of 3, process F loops for ever and process C needs 5 instructions with no TRAP. What are the first four turns, and when does C finish?', a: 'F (3), C (3), F (3), C (2 more, then HALT). C finishes in its second turn; F keeps getting turns but never stops anyone.' },
    pieces: [
      {
        note: 'A summary of a schedule\'s result: each process\'s name, instructions run, and whether it halted.',
        code: `// progress(result): name, instructions run, and halted, for
// each process after schedule.
function progress(result) {
  return result.procs.map(p => [p.name, p.steps, p.cpu.halted])
}`,
      },
    ],
    flow: { id: 'timeSlice', after: 0, say: 'Step through one time slice: the timer counts each instruction, and when it reaches the slice the turn ends.' },
    turn: {
      know: 'A function can make and return another: `n => proc => ...` . The inner function can use n. It must work like runUntilTrap, with `slice` instead of 200.',
      task: 'Write the timer.',
      needs: [
        'In **codes.js**, write `timeSlice(slice)`, which returns a run function `proc => ...`.',
        'The run function steps the process until it halts, reaches a TRAP, or has run `slice` instructions.',
        'It returns the process with the new cpu and steps added.',
      ],
      hint: '`return proc => { let cpu = proc.cpu; let steps = 0; while (... && steps < slice) { ... } return { ...proc, cpu, steps: proc.steps + steps } }`.',
      solution: `// timeSlice(slice): a run function that gives the processor
// back after slice instructions at most: the timer interrupt.
function timeSlice(slice) {
  return proc => {
    let cpu = proc.cpu
    let steps = 0 // the timer, counting this turn's ticks
    while (!cpu.halted && trapAt(cpu) === null && steps < slice) {
      cpu = cpuStep2(cpu)
      steps = steps + 1
    }
    return { ...proc, cpu, steps: proc.steps + steps }
  }
}`,
    },
    checks: [
      { call: 'timeSlice(3)(makeProc("F", "loop: JUMP loop", 32)).steps', expect: 3, message: 'One slice: 3 instructions.' },
      { call: 'schedule([makeProc("F", "loop: JUMP loop", 32), makeProc("C", "LOADI 1\\nLOADI 2\\nLOADI 3\\nLOADI 4\\nHALT", 32)], timeSlice(3), 2).order', expect: ['F', 'C', 'F', 'C'], message: 'Turns alternate.' },
      { call: 'progress(schedule([makeProc("F", "loop: JUMP loop", 32), makeProc("C", "LOADI 1\\nLOADI 2\\nLOADI 3\\nLOADI 4\\nHALT", 32)], timeSlice(3), 2))', expect: [['F', 6, false], ['C', 5, true]], message: 'C finishes although F never stops.' },
      { call: 'schedule([makeProc("A", "' + A + '", 32), makeProc("B", "' + B + '", 32)], timeSlice(100), 10).order', expect: ['A', 'B', 'A', 'B'], message: 'TRAP still ends a turn early.' },
    ],
    tryIt: ['progress(schedule([makeProc("F", "loop: JUMP loop", 32), makeProc("G", "loop: JUMP loop", 32)], timeSlice(5), 3))', 'timeSlice(1)(makeProc("C", "LOADI 1\\nHALT", 32)).cpu'],
    quiz: [
      { q: 'What does the timer interrupt guarantee?', options: ['No process can keep the processor longer than one slice', 'Programs run faster', 'Programs never loop', 'Memory is safe'], answer: 0, why: 'The kernel gets control back after every slice, whatever the program does.' },
      { q: 'What is the timer made of in hardware?', options: ['A counter: flip-flops and an adder counting down each tick, like lesson 2.5', 'Software only', 'A clock in the kernel', 'The ALU'], answer: 0, why: 'When it reaches 0 it raises a signal that forces the processor into the kernel.' },
      { q: 'Why does timeSlice return a function?', options: ['The kernel loop wants a run function; timeSlice builds one with the slice size built in', 'Speed', 'To hide the slice', 'It is required by JavaScript'], answer: 0, why: 'schedule(procs, timeSlice(3), rounds) passes a ready-made run function, as assembleFor took pass 2.' },
    ],
    limit: 'Programs can share the processor. But a program still can\'t do anything outside itself: print, read, ask for anything. It needs to call the kernel with a request.',
  },

  {
    id: 'fcu-6-3-syscalls', stage: STAGE, num: '6.3', minutes: 30,
    title: 'System calls: asking the kernel',
    makes: 'Services behind TRAP: print a number, print a character, read input, and exit',
    walk: [
      {"say": "Should a program drive the screen or the disk itself?", "ask": {"kind": "choice", "prompt": "Two programs print to the screen directly, taking turns every few instructions. What happens?", "options": ["Their output gets mixed together", "Each prints cleanly"], "answer": "Their output gets mixed together", "hint": "Turns can switch in the middle of printing.", "why": "Turns can switch mid-print, so the characters interleave. And a buggy program could wreck the device for everyone."}},
      {"say": "So only the kernel touches devices, and programs **ask** it with TRAP: `TRAP 1` means \"print the number in a\", `TRAP 2` means \"I'm finished\". These are **system calls**. The kernel looks the number up in a table, like the dispatch table of 3.6.", "ask": {"kind": "choice", "prompt": "How do you add a new system call?", "options": ["Add one entry to the kernel's table", "Change the processor", "Add a new opcode"], "answer": "Add one entry to the kernel's table", "hint": "Same idea as the processor's dispatch table.", "why": "One entry, and every program can use it with a TRAP."}},
      {"say": "The kernel keeps each process's output in the process, so outputs never mix however the turns interleave.", "ask": {"kind": "choice", "prompt": "A program does `LOADI 9`, `TRAP 1`, `TRAP 2`, `LOADI 5`, `TRAP 1`. What does it print?", "options": ["9", "9 and 5", "Nothing"], "answer": "9", "hint": "What does TRAP 2 mean?", "why": "It prints 9, then TRAP 2 finishes it; the rest never runs."}},
      {"say": "Numbers are not enough: programs write **text**. `TRAP 3` prints one character, and a holds its code from the table of 1.8. The kernel adds the character to the process's text.", "ask": {"kind": "number", "prompt": "To print the letter H, what number must be in a at the TRAP 3?", "answer": 72, "hint": "Capitals start at A = 65.", "why": "H is 72. LOADI 72, TRAP 3 prints H."}},
      {"say": "Programs also **read**. `TRAP 4` takes the next number waiting in the process's input list and puts it in a. With nothing waiting, a becomes 0.", "ask": {"kind": "choice", "prompt": "The input is [7, 8]. The program is TRAP 4, TRAP 1, TRAP 4, TRAP 1, HALT. What does it print?", "options": ["7 and 8", "8 and 7", "0 and 0"], "answer": "7 and 8", "hint": "Each TRAP 4 takes the next waiting number, from the front.", "why": "The first read gives 7 and prints it, the second gives 8: an **echo**, input straight back out."}},
      {"say": "Print, write text, read, exit: with those four a program can hold a conversation, and every program you've used makes thousands of such calls. Below, exit is given, and you add print, print-a-character and read to the kernel."},
    ],
    board: [
      `A process shouldn't touch the screen or the disk itself: two programs printing at once would mix their output, and a buggy one could wreck the device. So only the kernel touches them, and programs **ask**: \`TRAP 1\` means "print the number in a", \`TRAP 2\` means "I'm finished". These are **system calls**. Every program you've used makes thousands of them.

The kernel already stops a process at a TRAP and calls \`service\`, which looks the number up in the table \`SERVICES\`. A new system call is a new entry.`,
      `The kernel keeps each process's output in the process, \`out\`, so outputs never mix, however the turns interleave.

Two more calls make a program able to talk and listen. \`TRAP 3\` prints one **character**: a holds its code, from the table of 1.8, and the kernel adds it to the process's \`text\`. \`TRAP 4\` **reads**: the next number waiting in the process's \`input\` goes into a, or 0 if nothing is waiting. A program that reads and prints in a loop is an echo, the simplest conversation.`,
    ],
    play: { widget: 'kernelSys', say: 'Two counting programs, each printing with TRAP 1, sharing the processor in slices. Their outputs stay apart. Step turn by turn.' },
    predict: { q: 'The counting program loads n (3), and while it isn\'t 0 prints it (TRAP 1), subtracts 1 and loops. What does it print?', a: '3, 2, 1. When n reaches 0, JZ jumps to HALT before printing.' },
    pieces: [
      {
        note: 'An entry gets the process and gives back a changed copy. Exit stops the process as HALT would, but through the kernel.',
        code: `// 2: exit. The kernel stops the process.
SERVICES[2] = proc => ({ ...proc, cpu: { ...proc.cpu, halted: true } })`,
      },
    ],
    flow: { id: 'service', after: 0, say: 'Step through `service` for a TRAP 1: look up the number, run the entry, step past the TRAP.' },
    turn: {
      know: '`[...proc.out, proc.cpu.a]` is the output list with a added at the end. `String.fromCharCode(code)` is the character for a code (1.8). `proc.text ?? \'\'` is the text so far, or empty text if there is none yet. `const [first = 0, ...rest] = list` takes the first item (0 if the list is empty) and the rest. Every entry returns a **copy** of the process, never changing the old one.',
      task: 'Add three system calls: print a number, print a character, and read the next input.',
      needs: [
        'In **codes.js**, add `SERVICES[1]`: the process with a appended to its `out`.',
        'Add `SERVICES[3]`: the process with the character whose code is in a added to the end of its `text`.',
        'Add `SERVICES[4]`: the first number of `proc.input` (a missing or empty list gives 0) goes into a, and the rest stays as `input`.',
      ],
      hint: 'Print: `({ ...proc, out: [...proc.out, proc.cpu.a] })`. Character: `({ ...proc, text: (proc.text ?? \'\') + String.fromCharCode(proc.cpu.a) })`. Read: `const [first = 0, ...rest] = proc.input ?? []`, then `return { ...proc, input: rest, cpu: { ...proc.cpu, a: first } }`.',
      solution: `// 1: print. The number in a goes to the process's output.
SERVICES[1] = proc => ({ ...proc, out: [...proc.out, proc.cpu.a] })

// 3: print a character. a holds its code (lesson 1.8).
SERVICES[3] = proc => ({
  ...proc,
  text: (proc.text ?? '') + String.fromCharCode(proc.cpu.a),
})

// 4: read. The next number waiting in the process's input
// goes into a; with nothing waiting, a becomes 0.
SERVICES[4] = proc => {
  const [first = 0, ...rest] = proc.input ?? []
  return { ...proc, input: rest, cpu: { ...proc.cpu, a: first } }
}`,
    },
    checks: [
      { call: 'schedule([makeProc("C", "' + COUNT + '", 32)], timeSlice(4), 50).procs[0].out', expect: [3, 2, 1], message: 'It counts down.' },
      { call: 'schedule([makeProc("P", "LOADI 9\\nTRAP 1\\nTRAP 2\\nLOADI 5\\nTRAP 1", 32)], timeSlice(10), 10).procs[0].out', expect: [9], message: 'Exit stops it before the second print.' },
      { call: 'schedule([makeProc("C", "' + COUNT + '", 32), makeProc("D", "LOADI 40\\nTRAP 1\\nLOADI 41\\nTRAP 1\\nHALT", 32)], timeSlice(2), 50).procs.map(p => p.out)', expect: [[3, 2, 1], [40, 41]], message: 'Interleaved turns, separate outputs.' },
      { call: 'schedule([makeProc("H", "LOADI 72\\nTRAP 3\\nLOADI 73\\nTRAP 3\\nTRAP 2", 32)], timeSlice(10), 10).procs[0].text', expect: 'HI', message: 'Codes 72 and 73 print H and I.' },
      { call: 'schedule([{ ...makeProc("E", "TRAP 4\\nTRAP 1\\nTRAP 4\\nTRAP 1\\nHALT", 32), input: [7, 8] }], timeSlice(10), 10).procs[0].out', expect: [7, 8], message: 'An echo: each read takes the next waiting number.' },
      { call: 'schedule([makeProc("Z", "LOADI 5\\nTRAP 4\\nTRAP 1\\nHALT", 32)], timeSlice(10), 10).procs[0].out', expect: [0], message: 'With nothing waiting, a read gives 0.' },
      { call: 'SERVICES[4]({ ...makeProc("R", "HALT", 32), input: [1, 2, 3] }).input', expect: [2, 3], message: 'A read uses up the number it took.' },
    ],
    tryIt: ['schedule([makeProc("C", "' + COUNT + '", 32)], timeSlice(4), 50).order', 'Object.keys(SERVICES)', 'schedule([makeProc("H", "LOADI 79\\nTRAP 3\\nLOADI 75\\nTRAP 3\\nHALT", 32)], timeSlice(10), 10).procs[0].text', 'schedule([{ ...makeProc("E", "TRAP 4\\nTRAP 1\\nHALT", 32), input: [42] }], timeSlice(10), 10).procs[0].out'],
    quiz: [
      { q: 'Why can\'t programs print by themselves here?', options: ['Only the kernel touches devices, so outputs don\'t mix and a bug can\'t wreck them', 'They have no instruction for it... and that is the only reason', 'Printing is slow', 'They can'], answer: 0, why: 'A system call hands the job to the one program trusted with the device.' },
      { q: 'How is a new system call added?', options: ['A new entry in SERVICES', 'A new opcode', 'Changing schedule', 'Changing cpuStep2'], answer: 0, why: 'service looks the TRAP number up in the table, as cpuStep2 looks up EXEC2.' },
      { q: 'Why do interleaved programs\' outputs stay apart?', options: ['Each process has its own out list, kept by the kernel', 'They run one after the other', 'They print at different times', 'Luck'], answer: 0, why: 'The kernel records whose turn it is when the TRAP arrives.' },
      { q: 'TRAP 3 prints a character, but a only ever holds a number. How?', options: ['The number is the character\'s code, and the kernel looks it up in the table of 1.8', 'a holds letters too', 'TRAP 3 converts the number to binary', 'It prints the number instead'], answer: 0, why: 'Text is numbers by agreement: 72 is H in the table every machine shares, so the kernel turns 72 into H.' },
    ],
    limit: 'A program can still STORE anywhere in memory, including where another program lives. The kernel must check every access.',
  },

  {
    id: 'fcu-6-4-protection', stage: STAGE, num: '6.4', minutes: 40,
    title: 'Protection: every access checked',
    makes: 'A protected time slice: an access outside the process\'s memory is a fault, not damage',
    walk: [
      {"say": "Several programs share one memory.", "ask": {"kind": "choice", "prompt": "One program has a bug and stores to a wrong address. What can happen?", "options": ["It overwrites another program's code or data", "Nothing: addresses are private"], "answer": "It overwrites another program's code or data", "hint": "Is anything stopping it?", "why": "Without a check, one wrong address can wreck any other program."}},
      {"say": "So each process gets a **limit**: it may use addresses 0 up to limit − 1, and no others. Before each instruction, work out which addresses it will touch.", "ask": {"kind": "choice", "prompt": "A process has a limit of 32 words. It runs `STORE 200`. What should happen?", "options": ["The instruction doesn't run: the process is stopped with a fault", "It stores anyway", "It stores at 200 − 32"], "answer": "The instruction doesn't run: the process is stopped with a fault", "hint": "200 is outside 0 to 31.", "why": "200 is past the limit, so the store never happens. The process stops with a **fault**, and the kernel carries on with the others."}},
      {"say": "Every kind of access must be checked: the argument for LOAD and STORE, both the pointer and its target for LOADX, the stack word for PUSH, and the target of a jump.", "ask": {"kind": "choice", "prompt": "Why check a jump's target too?", "options": ["Jumping outside would run another program's words as instructions", "Jumps are slow"], "answer": "Jumping outside would run another program's words as instructions", "hint": "What does pc do with whatever word it reaches?", "why": "pc runs any word it reaches. A jump outside would run someone else's code or data."}},
      {"say": "In hardware this check is a comparator built from the subtractor of 2.7, on every address. \"Segmentation fault\" and \"access violation\" are exactly this: the operating system stopping a program that touched memory that wasn't its own. Below you list the addresses an instruction touches and run processes with the check."},
    ],
    board: [
      `Put several programs in one memory and a single wrong address in one of them overwrites another. So each process gets a **limit**: it may use addresses 0 up to limit − 1 and no others. Before each instruction, work out which addresses it will read or write: its argument for LOAD and STORE, the pointer and its target for LOADX, the stack word for PUSH, the target for a jump. If any is at or past the limit, the instruction doesn't run. The process is stopped with a **fault**, and the kernel carries on with the others.

In hardware this check is a comparator (built from the subtractor of 2.7) on every address, in a unit called the **MMU**. It also adds a **base** to every address, so each process thinks it starts at 0. Here each process already has its own memory, so the limit is the part to build.`,
      `"Segmentation fault" and "access violation" are exactly this: a program touched memory that wasn't its own, and the operating system stopped it instead of letting it do damage.`,
    ],
    play: { widget: 'kernelProt', say: 'Three processes with 32 words each. One stores to word 200. Step until it reaches that STORE: the check stops it with a fault, and the others carry on.' },
    predict: { q: 'A process with limit 32 runs LOADI 9, then STORE 200. What happens at the STORE?', a: 'Its argument, 200, is at or past 32. The STORE doesn\'t run: the process halts with the fault "address 200 is outside its 32 words", and word 200 is untouched.' },
    pieces: [
      {
        note: 'touches looks at the next instruction without running it. Jumps count: jumping outside would fetch instructions from memory that isn\'t the program\'s.',
        code: `// touches(cpu): the addresses the next instruction will use.
function touches(cpu) {
  const { op, arg } = decode2(read2(cpu.mem, cpu.pc))
  const direct = ['LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'JNEG']
  if (direct.includes(op)) return [arg]
  if (op === 'CALL') return [arg, subtract(cpu.sp, 1, ADDR)]
  if (op === 'LOADX' || op === 'STOREX') {
    return [arg, read2(cpu.mem, arg) % 256] // pointer, target
  }
  if (op === 'PUSH') return [subtract(cpu.sp, 1, ADDR)]
  if (op === 'POP' || op === 'RET') return [cpu.sp]
  return []
}`,
      },
    ],
    flow: { id: 'protect', after: 0, say: 'Step through one protected instruction: the addresses it will use, each compared with the limit, before it may run.' },
    turn: {
      know: '`list.find(x => x >= limit)` gives the first address that is too big, or undefined. A faulted process is halted, keeps its steps, and has `fault` set to a message.',
      task: 'Write the protected time slice.',
      needs: [
        'In **codes.js**, write `protectedSlice(slice)`, returning a run function like timeSlice\'s.',
        'Before each instruction: if any address from `touches(cpu)` is at or past `proc.limit`, return the process halted, with steps so far and `fault: \`address ${bad} is outside its ${proc.limit} words\``.',
        'Otherwise step as timeSlice does.',
      ],
      hint: 'Inside the loop, first `const bad = touches(cpu).find(x => x >= proc.limit)`; `if (bad !== undefined) return { ...proc, cpu: { ...cpu, halted: true }, steps: proc.steps + steps, fault: ... }`.',
      solution: `// protectedSlice(slice): timeSlice, with every instruction's
// addresses checked against the process's limit first.
function protectedSlice(slice) {
  return proc => {
    let cpu = proc.cpu
    let steps = 0
    while (!cpu.halted && trapAt(cpu) === null && steps < slice) {
      const bad = touches(cpu).find(x => x >= proc.limit)
      if (bad !== undefined) {
        const limit = proc.limit
        const fault = \`address \${bad} is outside its \${limit} words\`
        const stopped = { ...cpu, halted: true }
        const total = proc.steps + steps
        return { ...proc, cpu: stopped, steps: total, fault }
      }
      cpu = cpuStep2(cpu)
      steps = steps + 1
    }
    return { ...proc, cpu, steps: proc.steps + steps }
  }
}`,
    },
    checks: [
      { call: 'touches(makeProc("t", "STORE 200", 32).cpu)', expect: [200], message: 'STORE 200 uses word 200.' },
      { call: 'protectedSlice(10)(makeProc("E", "LOADI 9\\nSTORE 200\\nHALT", 32)).fault', expect: 'address 200 is outside its 32 words', message: 'The stray STORE is stopped.' },
      { call: 'protectedSlice(10)(makeProc("E", "LOADI 9\\nSTORE 200\\nHALT", 32)).cpu.mem[200]', expect: 0, message: 'Word 200 was never written.' },
      { call: 'protectedSlice(10)(makeProc("E", "LOADI 9\\nSTORE 200\\nHALT", 32)).steps', expect: 1, message: 'Only the LOADI ran.' },
      { call: 'protectedSlice(10)(makeProc("J", "JUMP 100", 32)).fault', expect: 'address 100 is outside its 32 words', message: 'A jump outside is stopped too.' },
      { call: 'protectedSlice(10)(makeProc("S", "LOADI 1\\nPUSH\\nHALT", 32)).fault', expect: 'address 255 is outside its 32 words', message: 'The stack at 255 is outside 32 words too.' },
      { call: 'protectedSlice(10)(makeProc("OK", "LOADI 9\\nSTORE 20\\nHALT", 32)).fault', expect: null, message: 'Inside the limit: no fault.' },
    ],
    tryIt: ['touches(makeProc("t", "LOADX p\\np: DATA 99", 32).cpu)', 'protectedSlice(5)(makeProc("L", "LOADX p\\nHALT\\np: DATA 99", 32))'],
    quiz: [
      { q: 'Why check before the instruction runs, not after?', options: ['After a STORE, the other program\'s memory is already damaged', 'It is faster', 'Either works', 'Rules'], answer: 0, why: 'Protection means the bad access never happens.' },
      { q: 'Why does a jump outside the limit count?', options: ['The processor would fetch instructions from memory that isn\'t the program\'s', 'Jumps are slow', 'It doesn\'t matter', 'For the stack'], answer: 0, why: 'Running another program\'s words as your instructions is as bad as writing them.' },
      { q: 'What is a "segmentation fault"?', options: ['The operating system stopping a program that touched memory outside its own', 'A disk error', 'A crash of the kernel', 'A compiler error'], answer: 0, why: 'Exactly this lesson\'s fault, in real systems.' },
    ],
    limit: 'Processes are safe from each other while they run. But when one ends, its memory is gone. Data that must last needs a place that outlives programs, and a way to find it again by name.',
  },

  {
    id: 'fcu-6-5-files', stage: STAGE, num: '6.5', minutes: 35,
    title: 'Files: names for blocks on a disk',
    makes: 'A small file system: blocks, a free map and a directory',
    walk: [
      {"say": "A disk is a long row of **blocks**, each holding a few numbers (here 4), read and written a whole block at a time.", "ask": {"kind": "number", "prompt": "How many blocks does a file of 6 numbers need?", "answer": 2, "hint": "4 per block.", "why": "4 + 2: two blocks, the second half full."}},
      {"say": "A **directory** maps each file's name to the list of its blocks, in order. A **free map** records which blocks are unused. Writing a file takes free blocks; deleting marks them free again and removes the name.", "ask": {"kind": "choice", "prompt": "After a file is deleted, is its data gone from the disk?", "options": ["No: it stays until the blocks are reused", "Yes, immediately"], "answer": "No: it stays until the blocks are reused", "hint": "What does deleting actually change?", "why": "Only the free map and the directory change. That's why deleted files can sometimes be recovered."}},
      {"say": "On a disk of 16 blocks: file a (6 numbers) takes blocks 0 and 1; file b (3 numbers) takes block 2. Then a is deleted, and file c, 9 numbers, is written into the first free blocks.", "ask": {"kind": "choice", "prompt": "Which blocks does c get?", "options": ["0, 1 and 3", "3, 4 and 5", "0, 1 and 2"], "answer": "0, 1 and 3", "hint": "9 numbers need 3 blocks. Which are free, lowest first?", "why": "0 and 1 were freed by deleting a; 2 is b's; 3 is next free. A file's blocks don't have to sit together: the directory's list puts them back in order."}},
      {"say": "Below you write a disk, and functions to write, read and delete files."},
    ],
    board: [
      `A disk is a long row of **blocks**, each holding a few numbers (here 4), read and written a whole block at a time. A **file** is data spread over blocks; a **directory** maps each file's name to the list of its blocks, in order; a **free map** records which blocks are unused.

Writing a file: split its data into block-sized pieces, take that many free blocks, mark them used, put a piece in each, and record the list under the name. Reading: look the name up and join the blocks' contents back up. Deleting: mark its blocks free and remove the name. The data stays on the disk until the blocks are reused, which is why deleted files can sometimes be recovered.`,
      `The blocks of one file don't have to sit together: after files come and go, a new file takes whatever blocks are free, here and there. The directory's list puts them back in order.`,
    ],
    play: { widget: 'disk', say: 'Sixteen blocks of 4 numbers. Write files, delete one, write another and watch it take the freed blocks out of order. Step through a read: the name looked up, each block fetched.' },
    predict: { q: 'An empty disk. Write "a" with 6 numbers, then "b" with 3, delete "a", then write "c" with 9. Which blocks does c get?', a: 'a takes blocks 0 and 1 (4 + 2), b takes block 2. Deleting a frees 0 and 1. c needs 3 blocks: the first free ones are 0, 1 and 3, so c is blocks [0, 1, 3].' },
    pieces: [
      {
        note: 'The disk is an object the functions change in place, as a real disk is changed. `splice` is not needed: each block is its own list.',
        code: `// makeDisk(count): count empty blocks of 4 numbers, all free,
// and an empty directory.
function makeDisk(count) {
  return {
    blocks: Array.from({ length: count }, () => []),
    free: Array(count).fill(true),
    dir: {},
  }
}

// writeFile(disk, name, data): data in pieces of 4, each in a
// free block; the block list goes in the directory.
function writeFile(disk, name, data) {
  const need = Math.ceil(data.length / 4)
  const picked = []
  for (let k = 0; k < disk.free.length && picked.length < need; k++) {
    if (disk.free[k]) picked.push(k)
  }
  if (picked.length < need) return { error: 'the disk is full' }
  picked.forEach((k, i) => {
    disk.free[k] = false
    disk.blocks[k] = data.slice(i * 4, i * 4 + 4)
  })
  disk.dir[name] = picked
  return { blocks: picked }
}

// deleteFile(disk, name): free its blocks, forget its name.
function deleteFile(disk, name) {
  for (const k of disk.dir[name] ?? []) disk.free[k] = true
  delete disk.dir[name]
}`,
      },
    ],
    flow: { id: 'readFile', after: 0, say: 'Step through reading a file whose blocks are scattered.' },
    turn: {
      know: '`list.flatMap(k => disk.blocks[k])` joins the contents of the listed blocks into one list. A name not in the directory has no file: give null.',
      task: 'Write the read.',
      needs: [
        'In **codes.js**, write `readFile(disk, name)`.',
        'If the directory has no entry for name, return null.',
        'Otherwise return the contents of its blocks, in the directory\'s order, joined into one list.',
      ],
      hint: '`if (!(name in disk.dir)) return null` then `return disk.dir[name].flatMap(k => disk.blocks[k])`.',
      solution: `// readFile(disk, name): the file's data, block by block in
// the directory's order, or null if there is no such file.
function readFile(disk, name) {
  if (!(name in disk.dir)) return null
  return disk.dir[name].flatMap(k => disk.blocks[k])
}`,
    },
    checks: [
      { call: '(d => { writeFile(d, "a", [1, 2, 3, 4, 5, 6]); return readFile(d, "a") })(makeDisk(16))', expect: [1, 2, 3, 4, 5, 6], message: 'Written and read back.' },
      { call: '(d => readFile(d, "nope"))(makeDisk(16))', expect: null, message: 'A name that isn\'t in the directory: return null.' },
      { call: '(d => { writeFile(d, "a", [1, 2, 3, 4, 5, 6]); writeFile(d, "b", [7, 8, 9]); deleteFile(d, "a"); writeFile(d, "c", [10, 11, 12, 13, 14, 15, 16, 17, 18]); return [d.dir.c, readFile(d, "c")] })(makeDisk(16))', expect: [[0, 1, 3], [10, 11, 12, 13, 14, 15, 16, 17, 18]], message: 'Scattered blocks, read back in order.' },
      { call: '(d => { writeFile(d, "a", [1]); deleteFile(d, "a"); return [readFile(d, "a"), d.blocks[0]] })(makeDisk(4))', expect: [null, [1]], message: 'Deleted: the name is gone, the data still sits in the block.' },
    ],
    tryIt: ['(d => { writeFile(d, "big", Array(20).fill(7)); return writeFile(d, "more", [1]) })(makeDisk(5))', 'makeDisk(4)'],
    quiz: [
      { q: 'What does the directory hold?', options: ['Each file\'s name and the list of its blocks, in order', 'The files\' data', 'The free blocks', 'The programs'], answer: 0, why: 'The data is in the blocks; the directory is the index to them.' },
      { q: 'Why can a file\'s blocks be scattered?', options: ['A new file takes whatever blocks are free, and earlier deletes leave gaps', 'Disks are random', 'For speed', 'They can\'t'], answer: 0, why: 'The block list puts them back in order, wherever they are.' },
      { q: 'Why can deleted files sometimes be recovered?', options: ['Deleting only frees the blocks and removes the name; the data stays until the blocks are reused', 'Disks keep backups', 'The kernel copies them', 'They can\'t'], answer: 0, why: 'The check above shows block 0 still holding [1] after the delete.' },
    ],
    limit: 'You have every part of a small operating system: turns, a timer, system calls, protection, files. The test is to put the kernel together and let a hostile program loose on it.',
  },

  {
    id: 'fcu-6-6-gate', stage: STAGE, num: '6.6', minutes: 35,
    title: 'Gate: a kernel that survives a hostile program',
    makes: 'A kernel that runs several programs, each protected and time-sliced, and reports what each did',
    walk: [
      {"say": "Now put the kernel together: processes with 32 words each, the protected time slice, and TRAPs serviced between turns. Then test it with three programs: two honest counters that print 3, 2, 1, and one hostile program.", "ask": {"kind": "choice", "prompt": "The hostile program loops for ever. Which part stops it starving the others?", "options": ["The timer", "Protection", "System calls"], "answer": "The timer", "hint": "Which part ends a turn without the program's help?", "why": "The timer ends each of its turns, so the counters still get theirs."}},
      {"say": "Now make the hostile program write outside its memory instead.", "ask": {"kind": "choice", "prompt": "Which part stops it damaging the others?", "options": ["Protection", "The timer", "The file system"], "answer": "Protection", "hint": "Which part checks every address?", "why": "The limit check faults it before the write happens."}},
      {"say": "The test passes only if both honest programs print exactly what they would print alone: 3, 2, 1. That property, **isolation**, is the whole point of an operating system: a program can only harm itself. Below you write runAll and prove it against a spinner and a vandal."},
    ],
    board: [
      `Put the pieces together. Each program becomes a process with 32 words of memory. The kernel loop runs them with the protected time slice, servicing TRAPs between turns. At the end it reports, for each process, what it printed and whether it faulted.

Then the test: three programs. Two are honest counters that print. The third is hostile: it loops for ever, or it writes outside its memory. The timer stops the loop from starving anyone; protection stops the stray write from damaging anyone. Both honest programs must print exactly what they would print alone.`,
      `That property, **isolation**, is the whole point of an operating system: a program can only harm itself.`,
    ],
    play: { widget: 'kernelGate', say: 'Your kernel, three programs, one hostile. Step turn by turn, or run to the end. Try both hostile programs, and change the slice size.' },
    predict: { q: 'Counter C prints 3, 2, 1. Hostile H is "loop: STORE 200 / JUMP loop". With slices of 4, what does each do?', a: 'H faults at its first instruction (address 200 is outside its 32 words) and never runs again. C prints 3, 2, 1 exactly as alone.' },
    pieces: [
      {
        note: 'The hostile programs and a counter, ready to use.',
        code: `// Programs for the gate. COUNTER prints 3, 2, 1.
const COUNTER = \`loop: LOAD n
      JZ done
      TRAP 1
      SUB one
      STORE n
      JUMP loop
done: HALT
n:    DATA 3
one:  DATA 1\`
const SPINNER = 'loop: JUMP loop' // never gives up the processor
const VANDAL = 'loop: STORE 200\\nJUMP loop' // writes outside`,
      },
    ],
    flow: { id: 'runAll', after: 0, say: 'Step through the kernel on three programs: who runs, who is stopped, and why.' },
    turn: {
      know: 'programs is a list of `{ name, text }`. Every process gets a limit of 32 words. schedule (6.1) gives back `{ procs, order }`.',
      task: 'Write the kernel\'s top level.',
      needs: [
        'In **codes.js**, write `runAll(programs, slice, rounds)`.',
        'Make a process for each with `makeProc(name, text, 32)`, then `schedule` them with `protectedSlice(slice)` for `rounds` rounds.',
        'Return, for each process, `{ name, out, fault, halted }`.',
      ],
      hint: '`const procs = programs.map(p => makeProc(p.name, p.text, 32))`, then schedule, then map the result\'s procs to the four fields.',
      solution: `// runAll(programs, slice, rounds): the kernel. Each program
// is a protected, time-sliced process; report what each did.
function runAll(programs, slice, rounds) {
  const procs = programs.map(p => makeProc(p.name, p.text, 32))
  const result = schedule(procs, protectedSlice(slice), rounds)
  return result.procs.map(p => {
    const halted = p.cpu.halted
    return { name: p.name, out: p.out, fault: p.fault, halted }
  })
}`,
    },
    checks: [
      { call: 'runAll([{ name: "C", text: COUNTER }], 4, 50)', expect: [{ name: 'C', out: [3, 2, 1], fault: null, halted: true }], message: 'The counter alone.' },
      { call: 'runAll([{ name: "C", text: COUNTER }, { name: "S", text: SPINNER }, { name: "D", text: COUNTER }], 4, 30).map(p => p.out)', expect: [[3, 2, 1], [], [3, 2, 1]], message: 'The spinner never stops, but it starves no one.' },
      { call: 'runAll([{ name: "C", text: COUNTER }, { name: "V", text: VANDAL }, { name: "D", text: COUNTER }], 4, 30).map(p => [p.out, p.fault])', expect: [[[3, 2, 1], null], [[], 'address 200 is outside its 32 words'], [[3, 2, 1], null]], message: 'The vandal is stopped; the others are untouched.' },
      { call: 'runAll([{ name: "S", text: SPINNER }], 4, 5)[0].halted', expect: false, message: 'The spinner is still running when the rounds end.' },
    ],
    tryIt: ['runAll([{ name: "C", text: COUNTER }, { name: "V", text: VANDAL }], 1, 30)', 'runAll([{ name: "X", text: "LOADI 5\\nTRAP 1\\nTRAP 2" }], 4, 5)'],
    quiz: [
      { q: 'Which part stops the spinner from starving the counters?', options: ['The timer: each turn is at most one slice', 'Protection', 'System calls', 'The file system'], answer: 0, why: 'protectedSlice still counts the slice; the spinner\'s turns end on time.' },
      { q: 'Which part stops the vandal from damaging the counters?', options: ['Protection: its STORE 200 is checked and refused', 'The timer', 'TRAP', 'Nothing'], answer: 0, why: 'The fault stops it before the write happens.' },
      { q: 'What is isolation?', options: ['A program can only harm itself, never another', 'Programs never communicate', 'Programs run one at a time', 'Each has its own disk'], answer: 0, why: 'Both hostile programs ended up harming only themselves.' },
    ],
    limit: 'Programs are safe from each other, and files survive the programs. But a file written half-way when the power fails is neither the old file nor the new one. How can storage survive failure?',
  },
]
