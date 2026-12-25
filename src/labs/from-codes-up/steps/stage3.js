// Stage 2, second half: a processor. Registers are now modelled by what lesson 2.4 showed they do
// (hold a number; take a new one at each clock edge), and every choice between values is a
// multiplexer built from gates, so there is still no "if" in the hardware that the learner has not
// built. A counter, a memory, an arithmetic unit, and a small processor of the lab's own design
// that runs programs the learner writes as raw numbers.

const STAGE = 'Stage 2 · Processor'

export const stage3 = [
  {
    id: 'fcu-2-5-counter', stage: STAGE, num: '2.5', minutes: 35,
    title: 'A register that adds to itself: the counter',
    makes: 'A multiplexer made of gates, and a counter that can count, load and reset',
    walk: [
      {"say": "Now a machine can start to run itself. Feed a register's output through the adder of 1.9, adding 1, and back into the register's own input.", "ask": {"kind": "choice", "prompt": "At each rising clock edge, what does the register take?", "options": ["One more than it held", "The same value again", "Zero"], "answer": "One more than it held", "hint": "Its input is its own output plus 1.", "why": "Its input is always one more than its output, so at each edge it steps up by one. That loop is a **counter**."}},
      {"say": "Between edges the adder works out the next value, glitches and all.", "ask": {"kind": "choice", "prompt": "Why must this register be an edge-triggered flip-flop, not a transparent latch?", "options": ["A transparent latch would let the value race round the loop many times in one tick", "Latches can't hold numbers"], "answer": "A transparent latch would let the value race round the loop many times in one tick", "hint": "Think back to the question at the start of 2.4.", "why": "Transparent, the new value would come straight back through the adder and add again, over and over while en is live. The edge takes exactly one step per tick."}},
      {"say": "A 4-bit counter holds 0 to 15.", "ask": {"kind": "number", "prompt": "The counter holds 15 and ticks once. What does it hold?", "answer": 0, "hint": "Lesson 1.9: 15 + 1 on 4 wires.", "why": "15 + 1 wraps to 0 on 4 wires."}},
      {"say": "A useful counter can also **load** a given number, or **reset** to 0. So its input must come from one of several places, chosen by a control wire. In gates, for each bit: (A AND select) OR (B AND NOT select). That circuit is a **multiplexer**.", "ask": {"kind": "choice", "prompt": "select is dead. Which option passes through?", "options": ["B", "A", "Neither"], "answer": "B", "hint": "With select dead, which AND can be live?", "why": "A AND dead is dead, and B AND NOT dead is B, so B passes. Exactly one AND can pass at a time. Every \"if\" inside a processor is a multiplexer."}},
      {"say": "When several controls are live at once, one must win. In our counter, reset beats load, and load beats counting.", "ask": {"kind": "number", "prompt": "The counter holds 5. At the next edge, reset is live and load is live with data 9. What does it hold?", "answer": 0, "hint": "Reset wins.", "why": "Reset wins, so it holds 0."}},
      {"say": "A counter is how a processor knows which instruction comes next. Below you build a multiplexer, then a counter that can count, load and reset."},
    ],
    board: [
      `Lesson 2.4's limit: feed a register's output through the adder of 1.9, adding 1, and back into its own input. At every rising clock edge the register takes what the adder offers, which is one more than it held. Between edges the adder works out the next value, glitches and all, and the register ignores it until the edge. That's why the register had to be edge-triggered: a transparent latch would let the value race round the loop many times in one tick.

That loop is a **counter**. It's how a processor knows which instruction is next.`,
      `A useful counter can also **load** a given number, or **reset** to 0. So the register's input has to come from one of several places, chosen by control wires. In hardware a choice is a circuit too: for each bit, AND option A with the select wire, AND option B with NOT select, and OR the two. Exactly one AND can pass. Engineers call it a **multiplexer**. Every "if" inside a processor is one of these.

Registers from here on are modelled by what 2.4 showed they do: hold a number, and take a new one at each edge. Simulating every one of their gates would work, but slowly.`,
    ],
    play: { widget: 'counter', say: 'Let the clock run and watch the register and adder pass the value round the loop. Set load or reset and see the multiplexers choose. Step one clock edge at a time.' },
    predict: { q: 'A 3-bit counter holds 6. The next two edges have no load or reset. What does it hold after each?', a: '7, then 0. 7 + 1 = 8 needs a fourth bit, and with three wires the carry falls off the end (1.9), so it wraps to 0.' },
    pieces: [
      {
        note: 'One bit\'s choice, then a whole number\'s. Bits are 1 and 0 here, as in 1.6; `bit === 1` turns one into a wire\'s live or dead.',
        code: `// mux(sel, a, b): a multiplexer for one wire: a when sel is
// live, b when it is dead. Each option is ANDed with its own
// select line (sel, NOT sel); only one AND can pass, and OR
// joins them.
function mux(sel, a, b) {
  return OR(AND(sel, a), AND(NOT(sel), b))
}

// muxBits(sel, aBits, bBits): one mux per bit, all sharing
// the select wire.
function muxBits(sel, aBits, bBits) {
  return aBits.map((bit, i) => {
    return Number(mux(sel, bit === 1, bBits[i] === 1))
  })
}`,
      },
      {
        note: 'The counter\'s next value: the adder\'s output, unless load picks the data instead, unless reset picks 0. Two multiplexers in a row; the one nearest the register wins.',
        code: `// nextCount(value, width, ctl): what the register takes at
// the next edge. ctl: { reset, load, data }. The adder always
// offers value + 1; a mux lets load swap in the data; a
// second mux lets reset swap in 0. Reset is last, so it wins.
function nextCount(value, width, ctl) {
  const plusOne = toBits(add(value, 1, width), width)
  const data = toBits(ctl.data ?? 0, width)
  const loaded = muxBits(ctl.load === true, data, plusOne)
  const zero = toBits(0, width)
  return fromBits(muxBits(ctl.reset === true, zero, loaded))
}`,
      },
    ],
    flow: { id: 'nextCount', after: 1, say: 'Step through `nextCount` for one edge: the adder\'s offer, then each multiplexer\'s choice.' },
    turn: {
      know: '`ctl ?? x` and `ctl.data ?? 0` give the right-hand value when the left is missing. A list of controls, one per clock edge, can be walked with `for (const ctl of ctls)`.',
      task: 'Run the counter: start at 0 and apply one control per clock edge.',
      needs: [
        'In **codes.js**, write `runCounter(width, ctls)`. `ctls` is a list of control objects such as `{}` or `{ load: true, data: 6 }`.',
        'Start at 0. After each edge, the value becomes `nextCount(value, width, ctl)`.',
        'Return every value, starting with the 0: one more item than there are controls.',
      ],
      hint: '`let value = 0; const seen = [value]`, then for each `ctl`: `value = nextCount(value, width, ctl); seen.push(value)`.',
      solution: `// runCounter(width, ctls): the register's value at the start
// and after each clock edge.
function runCounter(width, ctls) {
  let value = 0
  const seen = [value]
  for (const ctl of ctls) {
    value = nextCount(value, width, ctl)
    seen.push(value)
  }
  return seen
}`,
    },
    checks: [
      { call: 'mux(true, true, false)', expect: true, message: 'sel live: a gets through.' },
      { call: 'mux(false, true, false)', expect: false, message: 'sel dead: b gets through.' },
      { call: 'muxBits(false, [1, 1], [0, 1])', expect: [0, 1], message: 'Every bit takes b.' },
      { call: 'nextCount(5, 4, {})', expect: 6, message: 'No control: the adder\'s offer.' },
      { call: 'nextCount(15, 4, {})', expect: 0, message: 'Four bits wrap after 15.' },
      { call: 'nextCount(5, 4, { load: true, data: 9 })', expect: 9, message: 'Load picks the data.' },
      { call: 'nextCount(5, 4, { reset: true, load: true, data: 9 })', expect: 0, message: 'Reset wins over load.' },
      { call: 'runCounter(3, [{}, {}, { load: true, data: 6 }, {}, {}, { reset: true }])', expect: [0, 1, 2, 6, 7, 0, 0], message: 'Count, load 6, count, wrap, reset.' },
    ],
    tryIt: ['runCounter(4, Array(20).fill({}))', 'nextCount(3, 2, {})', 'muxBits(true, toBits(9, 4), toBits(6, 4))'],
    quiz: [
      { q: 'Why must the counter\'s register be edge-triggered?', options: ['Otherwise, while it is transparent, the value would race round the adder loop many times in one tick', 'Edge-triggered registers are faster', 'The adder needs it', 'It must not be'], answer: 0, why: 'A transparent latch passes d straight to q while enabled, and q feeds the adder which feeds d. An edge takes one value per tick.' },
      { q: 'How does a multiplexer make a choice without an "if"?', options: ['Each option is ANDed with its own select line, only one of which is live, and OR joins them', 'It switches a relay by hand', 'It adds the options', 'It uses a decoder'], answer: 0, why: 'AND(sel, a) is a when sel is live, else dead; AND(NOT sel, b) is the reverse. One passes, the other is dead, so OR gives the chosen one.' },
      { q: 'Why is the reset mux placed after the load mux?', options: ['The mux nearest the register has the last word, so reset wins whatever load says', 'Order doesn\'t matter', 'So load wins', 'To save gates'], answer: 0, why: 'The reset mux chooses between 0 and whatever the load mux produced. With reset live, the load mux\'s choice is thrown away.' },
    ],
    limit: 'One register holds one number. A program needs many, and a way to pick **which one** to read or write by its number. How do you build a memory with addresses?',
  },

  {
    id: 'fcu-2-6-ram', stage: STAGE, num: '2.6', minutes: 35,
    title: 'Many registers, chosen by number: memory',
    makes: 'A memory with addresses: the decoder picks which register is written, a multiplexer picks which is read',
    walk: [
      {"say": "Put many registers side by side and give each one a number, its **address**. The same data wires go to all of them.", "ask": {"kind": "choice", "prompt": "To write a number, how many registers should take the data at the next edge?", "options": ["Exactly one", "All of them", "Half of them"], "answer": "Exactly one", "hint": "You want to change one word and leave the rest alone.", "why": "Exactly one: the one at the chosen address. Every other register must keep what it has."}},
      {"say": "So you need a part that takes the address as bits and picks out one register.", "ask": {"kind": "choice", "prompt": "Which part from 1.6 lights exactly one wire, given some bits?", "options": ["The decoder", "The adder", "The encoder"], "answer": "The decoder", "hint": "Its output wires are numbered, one per possible value of the bits.", "why": "The decoder. Wire its line k to register k's load control: every register sees the data, but only one is told to take it."}},
      {"say": "Addresses are written in bits.", "ask": {"kind": "number", "prompt": "The address bits are 10. Which register takes the data?", "answer": 2, "hint": "Read 10 in binary.", "why": "10 is 2, so decoder line 2 is live and register 2 takes the data."}},
      {"say": "To read, the chosen register's number must appear on one set of output wires. AND every bit of register k with decoder line k, then OR all the registers together, bit by bit.", "ask": {"kind": "number", "prompt": "The decoder lines are [0, 1, 0, 0] and the four registers hold 5, 6, 7 and 8. What comes out?", "answer": 6, "hint": "Only register 1's bits pass their ANDs.", "why": "Every line but line 1 is dead, so every register but register 1 contributes nothing: 6 comes out."}},
      {"say": "Each extra address bit doubles the number of registers you can name.", "ask": {"kind": "number", "prompt": "How many address bits does a memory of 256 registers need?", "answer": 8, "hint": "2 to the power of what is 256?", "why": "2⁸ = 256, so 8 address bits."}},
      {"say": "This is **random-access memory**: any word can be reached in the same time, by its address. Below you build it from registers, a decoder and a wide multiplexer."},
    ],
    board: [
      `Put many registers side by side. Give each one a number, its **address**. Wire the same **data** wires to all of them. To write, you want exactly one register to take the data at the next edge, and the rest to keep what they have.

Lesson 1.6 built the part for that: a **decoder** takes the address as bits and lights exactly one of its output lines. Wire line k to register k's load control. Every register sees the data, only one is told to take it.`,
      `To read, you want the chosen register's number on a single set of output wires. That's a wide **multiplexer**: AND every bit of register k with decoder line k, and OR all the registers together, bit by bit. Every line but one is dead, so every register but one contributes nothing.

This is **random-access memory**: any word can be reached in the same time, by its address. Computers' memory is exactly this, with billions of words and the decoder split over many chips.`,
    ],
    play: { widget: 'ram', say: 'Set an address and watch the decoder light one row. Write a value, then read other addresses. Step through a read to see every row ANDed with its line and the OR collecting them.' },
    predict: { q: 'With 3 address bits, how many words can the memory have? Which line lights for address bits 101?', a: '2³ = 8 words. Bits 101 spell 5, so line 5: the decoder\'s product for row 101 (lesson 1.5) is the only one live.' },
    pieces: [
      {
        note: 'Memory as a list of numbers, one per register. Writing returns a new list, the way the registers look after the clock edge.',
        code: `// makeRam(words): that many registers, all holding 0.
function makeRam(words) {
  return Array.from({ length: words }, () => 0)
}

// ramWrite(ram, addressBits, value): every register sees the
// data; the decoder (1.6) lights one line, and only the
// register on the lit line loads it at the clock edge.
function ramWrite(ram, addressBits, value) {
  const lines = decoder(addressBits)
  return ram.map((word, k) => (lines[k] ? value : word))
}`,
      },
      {
        note: 'Reading is the wide multiplexer. Start with all bits dead, and OR in each word\'s bits ANDed with its line.',
        code: `// select(lines, words, width): a multiplexer for numbers. AND
// every bit of word k with line k, and OR all the words
// together bit by bit: only the lit line's word gets through.
function select(lines, words, width) {
  let out = toBits(0, width)
  words.forEach((word, k) => {
    const bits = toBits(word, width)
    out = out.map((o, i) => {
      return Number(OR(o === 1, AND(lines[k], bits[i] === 1)))
    })
  })
  return fromBits(out)
}`,
      },
    ],
    flow: { id: 'select', after: 1, say: 'Step through `select` reading address 2 of a four-word memory: each word is ANDed with its line, and the OR collects only the one that gets through.' },
    turn: {
      know: 'You have `decoder(bits)` from 1.6, which lights one line out of 2ⁿ, and `select(lines, words, width)`.',
      task: 'Write the memory\'s read port: given an address, the number stored there.',
      needs: [
        'In **codes.js**, write `ramRead(ram, addressBits, width)`.',
        'Light the lines with `decoder(addressBits)`.',
        'Return what `select` lets through from `ram`, with words `width` bits wide.',
      ],
      hint: '`return select(decoder(addressBits), ram, width)`.',
      solution: `// ramRead(ram, addressBits, width): the decoder lights the
// addressed line; the multiplexer passes that word.
function ramRead(ram, addressBits, width) {
  return select(decoder(addressBits), ram, width)
}`,
    },
    checks: [
      { call: 'makeRam(4)', expect: [0, 0, 0, 0], message: 'Four registers holding 0.' },
      { call: 'ramWrite([0, 0, 0, 0], [1, 0], 7)', expect: [0, 0, 7, 0], message: 'Address 10 is 2: only register 2 loads.' },
      { call: 'ramWrite([1, 2, 3, 4], [0, 0], 9)', expect: [9, 2, 3, 4], message: 'The others keep what they had.' },
      { call: 'select([false, true, false, false], [5, 6, 7, 8], 4)', expect: 6, message: 'Only line 1 is lit: word 1 gets through.' },
      { call: 'ramRead(ramWrite(makeRam(8), [1, 1, 0], 200), [1, 1, 0], 8)', expect: 200, message: 'Write to 6, read from 6.' },
      { call: 'ramRead(ramWrite(makeRam(8), [1, 1, 0], 200), [0, 0, 0], 8)', expect: 0, message: 'Address 0 was never written.' },
    ],
    tryIt: ['ramWrite(makeRam(8), toBits(5, 3), 42)', 'ramRead([10, 20, 30, 40], [1, 1], 8)', 'decoder(toBits(5, 3))'],
    quiz: [
      { q: 'When writing, why don\'t the other registers change, though they all see the data?', options: ['Only the register on the decoder\'s lit line is told to load at the edge', 'The data only reaches one register', 'They are read-only', 'The multiplexer blocks them'], answer: 0, why: 'Every register\'s input is wired to the data, but a register only takes it when its load line is live. The decoder lights one.' },
      { q: 'How does select ignore every word but the addressed one?', options: ['Their lines are dead, so ANDing their bits with the line gives dead, which adds nothing to the OR', 'It loops until it finds the address', 'It subtracts them', 'It reads them in order'], answer: 0, why: 'A dead line makes every AND dead for that word. OR with dead changes nothing. Only the lit word\'s bits survive.' },
      { q: 'Why is this called random access?', options: ['Any address can be reached directly, in the same time, by lighting its line', 'Words are stored in random order', 'It returns random values', 'It is unreliable'], answer: 0, why: 'There\'s no searching or winding through other words: the decoder goes straight to any address.' },
    ],
    limit: 'A memory can hold numbers and a counter can add 1. A processor must also **subtract**, compare, and tell when a result is zero or negative. How can an adder subtract?',
  },

  {
    id: 'fcu-2-7-alu', stage: STAGE, num: '2.7', minutes: 40,
    title: 'Subtracting with an adder: the arithmetic unit',
    makes: 'Negative numbers in two\'s complement, subtraction, and an arithmetic unit with flags',
    walk: [
      {"say": "The machine can add. Can it subtract without new hardware? Use something you already know: with 8 wires, numbers wrap round, so 255 + 1 is 0.", "ask": {"kind": "number", "prompt": "Which 8-bit number, added to 1, gives 0?", "answer": 255, "hint": "1 + ? wraps round to 0.", "why": "255 + 1 = 256, which wraps to 0. So in 8-bit arithmetic, 255 behaves exactly like −1."}},
      {"say": "The same works for any number: −x is the number that wraps x back to 0.", "ask": {"kind": "number", "prompt": "Which 8-bit number behaves like −3?", "answer": 253, "hint": "3 + ? = 256.", "why": "3 + 253 = 256, which wraps to 0, so 253 is −3. In general −x is 256 − x."}},
      {"say": "You can make 256 − x with gates. NOT every bit of x: that gives 255 − x, because each bit of x and its NOT add to 1, and eight 1s are 255. Then add 1.", "ask": {"kind": "number", "prompt": "x = 5. NOT every bit, then add 1. What number do you get?", "answer": 251, "hint": "255 − 5, plus 1.", "why": "255 − 5 = 250, plus 1 is 251, which is 256 − 5. \"Invert, then add 1\" is called **two's complement**."}},
      {"say": "So x − y is x + (−y): the same adder, with NOTs and an extra 1 in front of one input.", "ask": {"kind": "number", "prompt": "Work out 10 − 3 on 8 bits as 10 + (−3). What is the result?", "answer": 7, "hint": "−3 is 253. 10 + 253 = 263; what does that wrap to?", "why": "263 − 256 = 7. Subtraction, done by an adder."}},
      {"say": "Whether a result means a positive or a negative number is up to you: the bits are the same. The usual rule: if the top bit is 1, read it as negative, its value minus 256.", "ask": {"kind": "number", "prompt": "What is 249 read as a signed number?", "answer": -7, "hint": "249 has its top bit set, so take away 256.", "why": "249 − 256 = −7, which is 3 − 10."}},
      {"say": "The part of a processor that does arithmetic and logic is the **arithmetic logic unit**. Along with the result, it puts out **flags**: wires that say whether the result was zero, or negative.", "ask": {"kind": "choice", "prompt": "The unit works out 3 − 3. Which flag is live?", "options": ["Zero", "Negative", "Neither"], "answer": "Zero", "hint": "What is 3 − 3?", "why": "The result is 0, so the zero flag is live. Programs make their decisions from these flags."}},
      {"say": "Below you build invert, negate and subtract from the adder, then the whole arithmetic logic unit with its flags."},
    ],
    board: [
      `With 8 wires, numbers wrap: 255 + 1 is 0 (lesson 1.9). Use that. Which number, added to 1, gives 0? **255**. So in 8-bit arithmetic, 255 behaves exactly like **−1**. In general, **−x** is the number that wraps x back to 0, which is 256 − x.

You can make it with gates you have. NOT every bit of x: that gives 255 − x, because each bit of the two adds to 1, and all 1s is 255. Add 1 more and you have 256 − x. "Invert, then add 1" is called **two's complement**. Then **x − y** is just x + (−y): the same adder, with the NOTs and an extra 1 in front of one input.`,
      `Reading a result as signed or unsigned is up to you: the bits are the same. The convention: if the **top bit** is 1, read it as negative (value − 256). That splits 8 bits into −128 to 127.

The part of a processor that does arithmetic and logic on two numbers is the **arithmetic logic unit**. Along with the result it gives **flags**: wires that say whether the result was zero, or negative. Jumps in programs are decided by those flags.`,
    ],
    play: { widget: 'alu', say: 'Set two numbers and an operation. For subtraction, watch y\'s bits pass through the NOTs, gain 1, and go into the same adder. Step through it.' },
    predict: { q: 'In 8 bits, what is 3 − 10, and how should you read it?', a: '−10 is 256 − 10 = 246. 3 + 246 = 249. Its top bit is 1, so as a signed number it is 249 − 256 = **−7**. The adder never knew it was subtracting.' },
    pieces: [
      {
        note: 'Each piece is gates you\'ve built: NOT on every bit, then the adder of 1.9.',
        code: `// invert(value, width): every bit through NOT. Each bit of
// value and of the result add to 1, so together they are
// all 1s: the result is (2^width - 1) - value.
function invert(value, width) {
  const bits = toBits(value, width)
  return fromBits(bits.map(b => Number(NOT(b === 1))))
}

// negate(value, width): two's complement. Invert, then add 1:
// (2^width - 1 - value) + 1 = 2^width - value, the number
// that wraps value back round to 0. It behaves as -value.
function negate(value, width) {
  return add(invert(value, width), 1, width)
}

// subtract(x, y, width): x + (-y), on the same adder.
function subtract(x, y, width) {
  return add(x, negate(y, width), width)
}`,
      },
      {
        note: 'The arithmetic unit: one of several results, chosen by the operation, plus two flag wires.',
        code: `// alu(op, x, y, width): the arithmetic logic unit. op is
// 'add', 'sub' or 'and'. Flags: zero (every bit dead) and
// negative (the top bit is live).
function alu(op, x, y, width) {
  const xb = toBits(x, width)
  const yb = toBits(y, width)
  let value = 0
  if (op === 'add') value = add(x, y, width)
  if (op === 'sub') value = subtract(x, y, width)
  if (op === 'and') {
    value = fromBits(xb.map((b, i) => {
      return Number(AND(b === 1, yb[i] === 1))
    }))
  }
  const bits = toBits(value, width)
  return { value, zero: value === 0, negative: bits[0] === 1 }
}`,
      },
    ],
    flow: { id: 'subtract', after: 0, say: 'Step through `subtract(3, 10, 8)`: invert, add 1, add.' },
    turn: {
      know: '`2 ** 8` is 256. The top bit of `toBits(value, width)` is at position 0.',
      task: 'Read a result as a signed number.',
      needs: [
        'In **codes.js**, write `toSigned(value, width)`.',
        'If the top bit is 1, return `value - 2 ** width`.',
        'Otherwise return `value` unchanged.',
      ],
      hint: '`if (toBits(value, width)[0] === 1) return value - 2 ** width`, then `return value`.',
      solution: `// toSigned(value, width): read the bits as signed. A live
// top bit means negative: value - 2^width.
function toSigned(value, width) {
  if (toBits(value, width)[0] === 1) return value - 2 ** width
  return value
}`,
    },
    checks: [
      { call: 'invert(5, 4)', expect: 10, message: 'Inverting 4 bits of 5 (0101) flips each one: 1010, which is 10.' },
      { call: 'negate(1, 8)', expect: 255, message: '−1 is 255 in 8 bits.' },
      { call: 'add(7, negate(7, 8), 8)', expect: 0, message: 'x + (−x) wraps to 0.' },
      { call: 'subtract(10, 3, 8)', expect: 7, message: '10 − 3 = 7: add 10 to the negation of 3 (its two\'s complement), keeping 8 bits.' },
      { call: 'subtract(3, 10, 8)', expect: 249, message: '3 − 10 is 249, which is −7 read as signed.' },
      { call: 'alu("sub", 3, 3, 8)', expect: { value: 0, zero: true, negative: false }, message: 'Equal numbers: the zero flag.' },
      { call: 'alu("sub", 3, 4, 8).negative', expect: true, message: '3 − 4 is negative: the top bit is live.' },
      { call: 'alu("and", 12, 10, 4).value', expect: 8, message: '1100 AND 1010 = 1000.' },
      { call: 'toSigned(249, 8)', expect: -7, message: 'Top bit live: 249 − 256.' },
      { call: 'toSigned(100, 8)', expect: 100, message: 'Top bit dead: as it is.' },
    ],
    tryIt: ['toSigned(subtract(5, 9, 8), 8)', 'negate(128, 8)', 'alu("add", 200, 100, 8)'],
    quiz: [
      { q: 'Why does inverting x give 2^width − 1 − x?', options: ['Each bit of x and of its inverse adds to 1, so together they make all 1s', 'NOT subtracts one', 'Because of the carry', 'It doesn\'t'], answer: 0, why: 'x + invert(x) has a 1 in every place and no carries: all 1s, which is 2^width − 1.' },
      { q: 'Why does the adder not need to know it is subtracting?', options: ['−y is just another number that wraps the sum to the right answer', 'It has a subtract mode', 'The flags fix it', 'It does need to'], answer: 0, why: 'x + (2^width − y) = x − y + 2^width, and the 2^width falls off the end. Same adder, same bits.' },
      { q: 'What does the negative flag look at?', options: ['The top bit of the result', 'Whether x < y', 'The carry out', 'The bottom bit'], answer: 0, why: 'By the convention, a live top bit means the result reads as negative.' },
    ],
    limit: 'Counter, memory, arithmetic unit. Put them together so that numbers in memory say **what to do next**, and you have a processor. What would its instructions look like?',
  },

  {
    id: 'fcu-2-8-cpu', stage: STAGE, num: '2.8', minutes: 50,
    title: 'A processor: numbers that say what to do',
    makes: 'A small processor of the lab\'s own design, which fetches, decodes and executes programs you write as raw numbers',
    walk: [
      {"say": "You have memory, a counter, an adder and registers. Here is a job: add up a list of numbers stored in memory. By hand, you would set the address switches to the first word, read it, add it to a running total kept in a register, set the switches to the next word, and so on.", "ask": {"kind": "number", "prompt": "A list of 10 numbers. How many times do you set the address switches by hand?", "answer": 10, "hint": "Once per number.", "why": "10 times, and a mistake on any one spoils the total. A long list makes this hopeless."}},
      {"say": "But you built a counter in 2.5. Let it set the address: the counter feeds memory's address wires, and each clock tick it moves to the next word. The word read out goes into the adder, and the adder's result goes back into the total register, called **a** (the accumulator).", "ask": {"kind": "choice", "prompt": "Now the machine adds every word, one per tick. What can't it do?", "options": ["Anything except add every word: it can't skip a word, store the total, or stop", "Add large numbers"], "answer": "Anything except add every word: it can't skip a word, store the total, or stop", "hint": "Is anything telling the machine what to do with each word?", "why": "It does the same thing to every word for ever. To do anything else, something has to tell it what to do."}},
      {"say": "Here is the big idea. Next to each number, store a **code** saying what to do with it: one code for add, one for store, one for stop. Better still, put the code in the same word as the address it applies to. Each 8-bit word becomes an **instruction**: the top 4 bits say what to do (the **opcode**), and the low 4 bits say which address.", "ask": {"kind": "number", "prompt": "With 4 bits of opcode, how many different instructions can there be?", "answer": 16, "hint": "4 bits make how many patterns?", "why": "2⁴ = 16 instructions. Our machine uses 8 of them."}},
      {"say": "The low 4 bits name an address.", "ask": {"kind": "number", "prompt": "How many memory words can a 4-bit address name?", "answer": 16, "hint": "The same count as the opcodes.", "why": "16, so this machine's memory is 16 words."}},
      {"say": "Some opcodes: 1 is LOAD (a = that word), 2 is STORE (that word = a), 3 is ADD (a = a + that word), 0 is HALT (stop). The word 47 is 0010 1111 in bits.", "ask": {"kind": "choice", "prompt": "What does the instruction 47 do?", "options": ["STORE a into word 15", "LOAD word 15 into a", "ADD 47 to a"], "answer": "STORE a into word 15", "hint": "Top 4 bits 0010 is the opcode; low 4 bits 1111 is the address.", "why": "Opcode 0010 is 2, STORE; address 1111 is 15. So 47 means: put a into word 15."}},
      {"say": "Now the machine runs like this, once per clock cycle: **fetch** the word at the address in a counter called **pc** (the program counter), **decode** it into opcode and address, **execute** it, and move pc on by one.", "ask": {"kind": "number", "prompt": "A program: LOAD 14, ADD 15, STORE 13, HALT. Word 14 holds 20 and word 15 holds 22. What ends up in word 13?", "answer": 42, "hint": "a becomes 20, then 20 + 22, then that is stored.", "why": "LOAD makes a 20, ADD makes it 42, STORE puts 42 in word 13, HALT stops. The machine did exactly what the words said."}},
      {"say": "A counter only goes forward, so a program would run once from top to bottom. To repeat, add an instruction that changes pc: **JUMP** (opcode 5) sets pc to its address.", "ask": {"kind": "choice", "prompt": "A program's last instruction is JUMP 0. What happens?", "options": ["It runs again from the start, for ever", "It stops", "It skips word 0"], "answer": "It runs again from the start, for ever", "hint": "pc becomes 0, so what is fetched next?", "why": "pc goes back to 0 and the program starts over, for ever: a **loop**."}},
      {"say": "To stop a loop, the machine has to **decide**. **JZ** (opcode 6) jumps only if a is 0, using the zero flag from 2.7. After a SUB, a is 0 exactly when the two numbers were equal.", "ask": {"kind": "choice", "prompt": "How can a program repeat something exactly 3 times?", "options": ["Keep a count of 3 in memory, take 1 from it each time round, and JZ out of the loop when it reaches 0", "Write the instructions out 3 times", "It can't"], "answer": "Keep a count of 3 in memory, take 1 from it each time round, and JZ out of the loop when it reaches 0", "hint": "Which instruction can make a different choice depending on a value?", "why": "Subtract 1 from the count each time round; when it hits 0, JZ jumps past the loop. A JZ after a SUB is how every program decides."}},
      {"say": "One more thing to notice: the program and its data sit in the same memory, and the machine can't tell them apart.", "ask": {"kind": "choice", "prompt": "pc reaches a word that holds the number 20, meant as data. What does the machine do?", "options": ["Runs it as an instruction: 20 is 0001 0100, LOAD 4", "Skips it because it is data", "Stops"], "answer": "Runs it as an instruction: 20 is 0001 0100, LOAD 4", "hint": "What decides whether a word is run?", "why": "Only pc decides what gets run. 20 is 0001 0100: opcode 1, address 4, so it loads word 4. Programs must keep pc away from their data."}},
      {"say": "That is a **processor**: fetch, decode, execute, over and over, with a counter choosing the next instruction and jumps changing it. Every program you have ever used is this, much faster and much wider. Below you build decode, one step of the machine, and a run loop, then write programs as raw numbers."},
    ],
    board: [
      `Here is the whole machine. A **memory** of 16 words, 8 bits each. A register **a** (the accumulator) that results go into. A counter **pc** (program counter) holding the address of the next instruction. Each clock cycle does three things: **fetch** the word at address pc, **decode** it into what to do and what with, and **execute** it, which may change a, memory, or pc.

An instruction is one word. Its **top 4 bits** say what to do (the **opcode**), its **low 4 bits** an address or a small number. So 0010 1111, 47, means opcode 2 (STORE) with address 15: put a into word 15.`,
      `The opcodes: 0 HALT (stop), 1 LOAD (a = word), 2 STORE (word = a), 3 ADD (a = a + word), 4 SUB (a = a − word), 5 JUMP (pc = address), 6 JZ (jump only if a is 0), 7 LOADI (a = the number itself).

The program and its data sit in the same memory: the machine can't tell them apart, and only pc decides which words get run. A JZ after a SUB is how a program decides; a JUMP back is how it loops. Every program you've ever used is this, much faster and much wider.`,
    ],
    play: { widget: 'cpu', say: 'Load a program and step through it: each step lights fetch, decode, then execute on the machine\'s diagram. Edit any memory word as a number or as bits, and see it decoded.' },
    predict: { q: 'Memory holds 113, 18, 0 at addresses 0, 1, 2. What happens?', a: '113 is 0111 0001: LOADI 1, so a = 1. 18 is 0001 0010: LOAD 2, so a = word 2, which is 0. 0 is HALT. It stops with a = 0. Decoding every word by hand is exactly what the processor does, one at a time.' },
    pieces: [
      {
        note: '`.slice(0, 4)` takes the first four items of a list, `.slice(4)` the rest.',
        code: `// The instruction set of the lab's processor. A word's top 4
// bits are the opcode (a position in this list), its low 4
// bits an address, or for LOADI a number.
const OPS = [
  'HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'LOADI',
]

// decodeWord(word): split an 8-bit word into its opcode's name
// and its argument. Opcodes 8-15 have no name: undefined.
function decodeWord(word) {
  const bits = toBits(word, 8)
  const op = OPS[fromBits(bits.slice(0, 4))]
  return { op, arg: fromBits(bits.slice(4)) }
}`,
      },
      {
        note: 'One instruction cycle. Memory is read and written through the ports of 2.6, arithmetic goes through the unit of 2.7, and pc moves on through the 4-bit adder.',
        code: `// cpuStep(cpu): one instruction. cpu is { pc, a, mem, halted }.
// Fetch the word at pc, move pc on, decode, then execute.
function cpuStep(cpu) {
  if (cpu.halted) return cpu
  const word = ramRead(cpu.mem, toBits(cpu.pc, 4), 8) // fetch
  const { op, arg } = decodeWord(word) // decode
  const next = { ...cpu, pc: add(cpu.pc, 1, 4) }
  const at = toBits(arg, 4) // arg as an address
  const value = ramRead(cpu.mem, at, 8)
  if (op === 'HALT') next.halted = true
  if (op === 'LOAD') next.a = value
  if (op === 'STORE') next.mem = ramWrite(cpu.mem, at, cpu.a)
  if (op === 'ADD') next.a = alu('add', cpu.a, value, 8).value
  if (op === 'SUB') next.a = alu('sub', cpu.a, value, 8).value
  if (op === 'JUMP') next.pc = arg
  if (op === 'JZ' && alu('add', cpu.a, 0, 8).zero) next.pc = arg
  if (op === 'LOADI') next.a = arg
  return next
}

// runCpu(mem, limit): start at pc 0 with a = 0 and run until
// HALT, or until limit instructions (a program can loop for
// ever). steps: how many instructions ran.
function runCpu(mem, limit) {
  let cpu = { pc: 0, a: 0, mem, halted: false }
  let steps = 0
  while (!cpu.halted && steps < limit) {
    cpu = cpuStep(cpu)
    steps = steps + 1
  }
  return { ...cpu, steps }
}`,
      },
    ],
    flow: { id: 'cpuStep', after: 1, say: 'Step through `cpuStep` for the instructions of a short program: fetch, decode, execute, and where pc goes.' },
    turn: {
      know: 'An instruction is opcode × 16 + argument: LOAD 13 is 1 × 16 + 13 = 29. A memory is a list of 16 numbers; `Array(16).fill(0)` makes one of zeros, and `mem[13] = x` sets a word.',
      task: 'Write your first program, as raw numbers: add the numbers in words 13 and 14, put the sum in word 15, and stop.',
      needs: [
        'In **codes.js**, write `addTwo(x, y)`, returning a memory of 16 numbers.',
        'Words 0 to 3: LOAD 13, ADD 14, STORE 15, HALT, each as opcode × 16 + argument.',
        'Word 13 holds `x` and word 14 holds `y`. Every other word is 0.',
      ],
      hint: '`const mem = Array(16).fill(0)`; `mem[0] = 1 * 16 + 13` (LOAD 13), `mem[1] = 3 * 16 + 14` (ADD 14), `mem[2] = 2 * 16 + 15` (STORE 15), `mem[3] = 0` (HALT); then `mem[13] = x; mem[14] = y`.',
      solution: `// addTwo(x, y): a program, as raw numbers, that adds words
// 13 and 14 into word 15 and stops.
function addTwo(x, y) {
  const mem = Array(16).fill(0)
  mem[0] = 1 * 16 + 13 // LOAD 13: a = x
  mem[1] = 3 * 16 + 14 // ADD 14: a = a + y
  mem[2] = 2 * 16 + 15 // STORE 15: word 15 = a
  mem[3] = 0 * 16 + 0 // HALT
  mem[13] = x
  mem[14] = y
  return mem
}`,
    },
    checks: [
      { call: 'decodeWord(47)', expect: { op: 'STORE', arg: 15 }, message: '0010 1111: STORE 15.' },
      { call: 'decodeWord(117)', expect: { op: 'LOADI', arg: 5 }, message: '0111 0101: LOADI 5.' },
      { call: 'cpuStep({ pc: 0, a: 0, mem: [113, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], halted: false })', expect: { pc: 1, a: 1, mem: [113, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], halted: false }, message: 'LOADI 1: a becomes 1, pc moves on.' },
      { call: 'runCpu([117, 47, 31, 104, 78, 47, 82, 0, 0, 0, 0, 0, 0, 0, 1, 0], 100).mem[15]', expect: 0, message: 'The countdown program: 5 counts down to 0, then HALT.' },
      { call: 'runCpu([117, 47, 31, 104, 78, 47, 82, 0, 0, 0, 0, 0, 0, 0, 1, 0], 100).steps', expect: 30, message: 'Two set-up instructions, five rounds of the five-instruction loop, then the last LOAD, JZ and HALT: 2 + 25 + 3 = 30.' },
      { call: 'runCpu([80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 50).halted', expect: false, message: 'JUMP 0 at address 0 loops for ever: the limit stops it.' },
      { call: 'addTwo(1, 2).slice(0, 4)', expect: [29, 62, 47, 0], message: 'LOAD 13, ADD 14, STORE 15, HALT.' },
      { call: 'runCpu(addTwo(20, 22), 20).mem[15]', expect: 42, message: 'Your program adds.' },
      { call: 'runCpu(addTwo(200, 100), 20).mem[15]', expect: 44, message: '300 wraps in 8 bits.' },
    ],
    tryIt: ['runCpu(addTwo(5, 7), 20)', 'decodeWord(104)', 'runCpu([117, 47, 31, 104, 78, 47, 82, 0, 0, 0, 0, 0, 0, 0, 1, 0], 100)'],
    quiz: [
      { q: 'How does the processor know whether a word is an instruction or data?', options: ['It doesn\'t: any word pc points at is run as an instruction', 'Instructions have a marker bit', 'Data is stored separately', 'The decoder checks'], answer: 0, why: 'Program and data share one memory. Only pc decides what gets executed, which is why a stray jump into data runs garbage.' },
      { q: 'Why does cpuStep move pc on before executing?', options: ['So a JUMP or JZ can then overwrite it, and every other instruction simply moves to the next word', 'To fetch faster', 'Because pc is a counter', 'It is arbitrary'], answer: 0, why: 'Counting on first and letting the jump instructions replace the value handles both cases with no extra choice.' },
      { q: 'How does a program make a decision?', options: ['An instruction like JZ changes pc only when a flag (here, zero) is set', 'With an if instruction', 'By halting', 'By storing'], answer: 0, why: 'The countdown\'s JZ leaves the loop when a reaches 0. Every if and while in a program becomes a conditional jump.' },
    ],
    limit: 'Writing programs as numbers works, but 29, 62, 47 is hard to read and easy to get wrong. Could a program turn **text** like `LOAD 13` into those numbers for you? That\'s stage 3: the assembler.',
  },
]
