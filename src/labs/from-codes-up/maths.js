// The maths behind this machine. Nine lessons already lean on a piece of mathematics: a logarithm, a
// weighted average, a remainder, a slope. Each one gets a short section that finds the maths by experiment
// before giving it a name. The learner works with a small instrument (Maths.jsx draws it), fills in a table
// of measurements, and then answers questions about sizes the instrument can't reach. Only then is the rule
// written down and named.
//
// Every answer here is checked in maths.test.js by computing it a second way, so a typo in a table can't
// teach a wrong number.

/**
 * A question: { kind: 'number' | 'choice' | 'bits' | 'hex', prompt, answer, hint, why, within?, options?, labels? }.
 * `within` is how far a number answer may be from the exact value (for rounding); 0 if left out.
 */

export const MATHS = [
  {
    lesson: 'fcu-0-4-shorter',
    title: 'How short, on average?',
    setup: 'The message **AAAABBCD** uses A half the time, B a quarter, and C and D an eighth each. Here are two ways to code it. Before anyone says "average", count what each one costs.',
    instrument: 'codes',
    explore: 'Pick a code and the message is sent in it. Count the signals it takes.',
    table: {
      head: ['What to measure', 'Your count'],
      rows: [
        { label: 'Same length for every letter (A=00 B=01 C=10 D=11): signals for the whole message', answer: 16, hint: '8 letters, 2 signals each.' },
        { label: 'Short codes for common letters (A=0 B=10 C=110 D=111): signals for the whole message', answer: 14, hint: 'Four A\'s at 1, two B\'s at 2, one C at 3, one D at 3.' },
        { label: 'The short code: signals per letter (the whole count ÷ 8 letters)', answer: 1.75, hint: '14 ÷ 8.' },
      ],
    },
    asks: [
      { kind: 'number', prompt: 'Now without the message. A is 1/2 of all letters and costs 1 signal; B is 1/4 and costs 2; C and D are 1/8 each and cost 3. Multiply each share by its cost and add them all.', answer: 1.75, hint: '1/2 × 1 + 1/4 × 2 + 1/8 × 3 + 1/8 × 3.', why: '0.5 + 0.5 + 0.375 + 0.375 = 1.75: the same number as counting the message and dividing. Share × cost, added up, is the count per letter of any long message with those shares.' },
      { kind: 'choice', prompt: 'Look at the short code\'s lengths: share 1/2 got 1 signal, 1/4 got 2, 1/8 got 3. Which rule made them?', options: ['Halve 1 until you reach the share; count the halvings', 'Length = share × 8', 'Length = 1 ÷ share'], answer: 'Halve 1 until you reach the share; count the halvings', hint: 'Halve 1 once: 1/2. Twice: 1/4. Three times: 1/8.', why: 'One halving reaches 1/2, two reach 1/4, three reach 1/8, and those are the lengths. A letter twice as rare gets one signal more.' },
      { kind: 'number', prompt: 'A fifth letter E appears in 1/16 of messages. By the same rule, how many signals should its code have?', answer: 4, hint: 'How many halvings of 1 reach 1/16?', why: '1 → 1/2 → 1/4 → 1/8 → 1/16 is four halvings, so 4 signals.' },
    ],
    rule: 'Share × cost, added over every letter, gives the cost per letter of a long message. The best length for a letter is the number of halvings that turn 1 into its share.',
    name: `**What it's called.** Share × value, summed, is a **weighted average**. In probability it is the **expected value**. Counting halvings from 1 down to p is **log₂(1/p)**. Put the two together, adding p × log₂(1/p) over every letter, and you get the **entropy** of the message, in bits per letter. Claude Shannon proved in 1948 that no prefix-free code can average fewer signals than that. Here the entropy is exactly 1.75, so the short code you counted can't be beaten.`,
  },
  {
    lesson: 'fcu-1-6-binary',
    title: 'What is each wire worth?',
    setup: 'Five wires stand for one number. Before any rule for reading them, find out what each wire adds on its own.',
    instrument: 'places',
    explore: 'Turn wires on and off. Each setting lights a number of lamps: that is the number the wires stand for. Try one wire at a time.',
    table: {
      head: ['Live wires', 'The number'],
      rows: [
        { label: 'only wire 0', answer: 1 },
        { label: 'only wire 1', answer: 2 },
        { label: 'only wire 2', answer: 4 },
        { label: 'only wire 3', answer: 8 },
        { label: 'only wire 4', answer: 16 },
      ],
    },
    asks: [
      { kind: 'choice', prompt: 'How does each wire\'s worth follow from the one before it?', options: ['It doubles', 'It adds 2', 'It adds 1'], answer: 'It doubles', hint: 'Look down your column: 1, 2, 4, 8, 16.', why: 'Each is twice the last. Wire k is worth 1 doubled k times.' },
      { kind: 'number', prompt: 'All five wires live. What number is that?', answer: 31, hint: 'Add your column.', why: '1 + 2 + 4 + 8 + 16 = 31. That is one less than 32, the next wire\'s worth.' },
      { kind: 'number', prompt: 'With 8 wires, all live?', answer: 255, hint: 'One less than the worth of a ninth wire.', why: 'Wire 8 would be worth 256, and all the wires below it add up to one less: 255. That is why one byte holds 0 to 255.' },
      { kind: 'number', prompt: 'Which number is 10110? (Wire 4 is the leftmost.)', answer: 22, hint: 'Live wires 4, 2 and 1.', why: '16 + 4 + 2 = 22. Each live wire adds its worth, and the dead wires add nothing.' },
    ],
    rule: 'Wire k is worth 1 doubled k times, and a number is the sum of its live wires\' worths. All n wires live make one less than the worth of wire n.',
    name: `**What it's called.** "1 doubled k times" is **2ᵏ**, a **power of two**. Giving each position a worth that grows by the same factor is **place value**, and the factor is the **base**: base 2 here. Decimal does the same with ×10, so in 352 the 3 is worth 300. All n wires live is 2ⁿ − 1. That is also why \`fromBits\` doubles and adds: doubling the running total moves every wire it has already read up one place.`,
  },
  {
    lesson: 'fcu-2-6-ram',
    title: 'How many wires pick one cell out of 256?',
    setup: 'The decoder lights exactly one cell for each address. How many address wires does a memory of 256 cells need? Measure small memories first.',
    instrument: 'decoder',
    explore: 'Choose how many address wires there are, then try every setting of them. Count the cells they can reach.',
    table: {
      head: ['Address wires', 'Cells they can pick'],
      rows: [
        { label: '1', answer: 2 },
        { label: '2', answer: 4 },
        { label: '3', answer: 8 },
        { label: '4', answer: 16 },
        { label: '5', answer: 32 },
      ],
    },
    asks: [
      { kind: 'number', prompt: 'One more address wire: what happens to the number of cells? (Give the factor.)', answer: 2, hint: 'Compare each row with the one above it.', why: 'Every old address can now be followed by the new wire dead or live: twice as many.' },
      { kind: 'number', prompt: 'How many cells can 8 address wires pick?', answer: 256, hint: 'Keep doubling past 32: 64, ...', why: '32 → 64 → 128 → 256 for wires 6, 7 and 8.' },
      { kind: 'number', prompt: 'Now go the other way. A memory has 1024 cells. How many address wires does it need?', answer: 10, hint: 'How many doublings of 1 make 1024?', why: '256 needs 8 wires, 512 needs 9, and 1024 needs 10.' },
      { kind: 'number', prompt: 'A memory of 1000 cells (not a power of two). How many address wires?', answer: 10, hint: 'Is 9 wires enough? 9 wires reach 512.', why: '9 wires pick only 512 cells, too few. 10 pick 1024, so 24 addresses go unused. You round up.' },
      { kind: 'number', prompt: 'Your machine\'s memory has 256 words. How many bits does an address in an instruction need?', answer: 8, hint: 'Your table, read the other way.', why: '256 = 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2, eight doublings, so eight bits. That is why the argument part of an instruction word is 8 bits.' },
    ],
    rule: 'n wires pick 1 doubled n times cells. Going the other way, N cells need as many wires as it takes doublings of 1 to reach N, rounded up.',
    name: `**What it's called.** The question "how many doublings of 1 reach N?" is the **logarithm base 2**, written **log₂ N**. Doubling and taking log₂ undo each other: 2⁸ = 256 and log₂ 256 = 8. When N isn't a power of two you round up, and the rounded-up value is written ⌈log₂ N⌉. \`Math.log2\`, used in the encoder of 1.6, is this function.`,
  },
  {
    lesson: 'fcu-2-7-alu',
    title: 'Why does adding 15 take away 1?',
    setup: 'Four wires hold 0 to 15. Add past 15 and the carry out of the top wire has nowhere to go, so it is lost. Count what that does.',
    instrument: 'wheel',
    explore: 'The sixteen values sit around a wheel. Pick a start and an amount to add, and watch the pointer go round.',
    table: {
      head: ['Sum on 4 wires', 'Where it lands'],
      rows: [
        { label: '5 + 15', answer: 4, hint: 'Go 15 steps round from 5.' },
        { label: '5 + 14', answer: 3 },
        { label: '9 + 13', answer: 6 },
        { label: '0 + 16', answer: 0, hint: '16 steps is once all the way round.' },
      ],
    },
    asks: [
      { kind: 'number', prompt: 'On 4 wires, what do you add to take away 3?', answer: 13, hint: 'Adding 16 goes all the way round. Adding 3 fewer than 16 stops 3 short.', why: '16 − 3 = 13. Thirteen steps round is three steps short of a full turn, which lands 3 back.' },
      { kind: 'bits', prompt: 'A shortcut that needs no subtraction. 3 is 0011. Flip every wire.', labels: ['wire 3', 'wire 2', 'wire 1', 'wire 0'], answer: [1, 1, 0, 0], hint: 'Every 0 becomes 1, every 1 becomes 0.', why: '0011 flipped is 1100.' },
      { kind: 'number', prompt: '1100 is 12. Add 1 to it. What do you get?', answer: 13, hint: '12 + 1.', why: '13, the number you found on the wheel. Flipping every wire gives 15 − x, and adding 1 gives 16 − x. The adder already has a carry-in to add that 1.' },
      { kind: 'number', prompt: 'With 8 wires the wheel has 256 places. What do you add to take away 3?', answer: 253, hint: 'A full turn is now 256.', why: '256 − 3 = 253. Flipping 00000011 gives 11111100, which is 252, and adding 1 gives 253.' },
    ],
    rule: 'On n wires every sum goes round a wheel of 2ⁿ places. Taking away x is the same as adding 2ⁿ − x, and that number is x with every wire flipped, plus 1.',
    name: `**What it's called.** Arithmetic on a wheel, where a full turn counts as nothing, is **modular arithmetic**, here **mod 16** (or mod 2ⁿ). Clock time works the same way, mod 12. Writing −x as 2ⁿ − x is **two's complement**, and "flip every bit, add one" is how it is computed. That is why the arithmetic unit you're building needs no subtractor: it flips b and sets the carry-in to 1.`,
  },
  {
    lesson: 'fcu-5-2-search',
    title: 'How many halvings find one item in n?',
    setup: 'Each comparison in a binary search throws away half of what is left. How many comparisons does a list of n items take, at most?',
    instrument: 'halving',
    explore: 'Pick a size and halve it until one item is left. When a size is odd, the bigger half is kept, which is the worst case.',
    table: {
      head: ['Items', 'Halvings to reach 1'],
      rows: [
        { label: '8', answer: 3 },
        { label: '16', answer: 4 },
        { label: '100', answer: 7 },
        { label: '1000', answer: 10 },
      ],
    },
    asks: [
      { kind: 'number', prompt: 'Double the list to 2000. How many more halvings than for 1000?', answer: 1, hint: 'What does the first halving of 2000 leave?', why: 'One halving turns 2000 into 1000, and from there it is the same as before. Doubling the input adds one step.' },
      { kind: 'number', prompt: 'A million items (1,000,000). How many halvings?', answer: 20, hint: '1000 took 10. A million is 1000 × 1000.', why: 'Ten halvings bring a million down to about a thousand, and ten more bring that to 1. 2²⁰ = 1,048,576 is the first power of two at least a million.' },
      { kind: 'choice', prompt: 'Which earlier question is this the same as?', options: ['How many address wires pick one cell out of n', 'How many pairs n items make', 'How many bits a checksum needs'], answer: 'How many address wires pick one cell out of n', hint: 'Each comparison answers one yes-or-no question.', why: 'Each comparison settles one bit of the position, like one address wire. Halving n down to 1 takes as many steps as doubling 1 up to n.' },
    ],
    rule: 'Halving n down to 1 takes as many steps as doubling 1 up to n, rounded up. Doubling the input adds one step.',
    name: `**What it's called.** This is **log₂ n** again, the logarithm from 2.6, and binary search is **O(log n)**. A cost that grows by one step each time the input doubles is **logarithmic**. That is why the doubling ratio in 5.1 came out close to 1.`,
  },
  {
    lesson: 'fcu-5-3-sort',
    title: 'Pairs against levels',
    setup: 'A sort that compares every item with every other does one comparison for each pair. Merge sort splits the list in half again and again and merges each level. Count both.',
    instrument: 'pairs',
    explore: 'Choose n. The left side draws one dot for each pair. The right side draws merge sort\'s levels, with every item moved once on each level.',
    table: {
      head: ['What to count', 'Your count'],
      rows: [
        { label: 'pairs of 4 items', answer: 6, hint: 'Count the dots.' },
        { label: 'pairs of 8 items', answer: 28 },
        { label: 'pairs of 16 items (past the picture: each new item pairs with every item before it)', answer: 120, hint: '1 + 2 + 3 + ... + 15.' },
        { label: 'merge levels for 8 items', answer: 3 },
      ],
    },
    asks: [
      { kind: 'number', prompt: 'Pair the sum 1 + 2 + ... + 15 from both ends: 1 + 15, 2 + 14, and so on. Each pair makes 16. How many such pairs are there? (Count 8 on its own as half a pair.)', answer: 7.5, hint: '15 numbers, two to a pair.', why: '15 numbers make 7.5 pairs of 16, and 7.5 × 16 = 120. In general n items give n(n − 1) / 2 pairs.' },
      { kind: 'number', prompt: 'n = 1024. How many pairs? (1024 × 1023 / 2)', answer: 523776, hint: '1024 × 1023 = 1,047,552, then halve it.', why: '523,776 comparisons, about half of 1024².' },
      { kind: 'number', prompt: 'Merge sort on 1024 items: how many levels?', answer: 10, hint: 'How many halvings take 1024 down to 1?', why: 'log₂ 1024 = 10.' },
      { kind: 'number', prompt: 'Each level moves all 1024 items. How many moves in all?', answer: 10240, hint: 'Levels × items.', why: '10 × 1024 = 10,240, about fifty times fewer than 523,776.' },
    ],
    rule: 'n items make n(n − 1) / 2 pairs, which is about n² / 2. Merge sort does about n moves on each of its log₂ n levels.',
    name: `**What it's called.** Pairing a sum from both ends is the **arithmetic series** trick, often credited to the young Gauss. Comparing every pair is **O(n²)**, **quadratic**. Merge sort is **O(n log n)**. The gap between them grows without limit: at a million items it is about fifty thousand times.`,
  },
  {
    lesson: 'fcu-8-1-frames',
    title: 'When does a weighted checksum miss a swap?',
    setup: 'The checksum weights each byte by its position, then keeps the remainder after dividing by 251. Swaps are what the weights are there to catch. Find the swap they miss.',
    instrument: 'checksum',
    explore: 'Set two bytes and compare the checksum of [x, y] with the checksum of [y, x], weighted and plain.',
    table: {
      head: ['Frame', 'Checksum'],
      rows: [
        { label: 'plain sum of [10, 20]', answer: 30 },
        { label: 'weighted [10, 20]: 10 × 1 + 20 × 2', answer: 50 },
        { label: 'weighted [20, 10]', answer: 40 },
        { label: 'weighted [10, 20] minus weighted [20, 10]', answer: 10, hint: '50 − 40.' },
      ],
    },
    asks: [
      { kind: 'choice', prompt: 'Try other pairs. The weighted [x, y] minus the weighted [y, x] always equals what?', options: ['y − x', 'x + y', 'x × y'], answer: 'y − x', hint: '(x + 2y) − (y + 2x).', why: '(x + 2y) − (y + 2x) = y − x. The two checksums differ by exactly the gap between the bytes.' },
      { kind: 'number', prompt: 'Weighted checksum of [3, 254]: (3 + 254 × 2) mod 251. What is it?', answer: 9, hint: '3 + 508 = 511. Take away 251 until you are under 251.', why: '511 − 251 − 251 = 9.' },
      { kind: 'number', prompt: 'And of [254, 3]?', answer: 9, hint: '254 + 3 × 2 = 260.', why: '260 − 251 = 9: the same checksum, so the swap gets through.' },
      { kind: 'choice', prompt: 'So when does the weighted checksum miss a swap?', options: ['When the two bytes differ by 251', 'When the two bytes are both even', 'When either byte is 0'], answer: 'When the two bytes differ by 251', hint: 'The checksums differ by y − x, and then the remainder is taken.', why: 'The difference y − x vanishes from the remainder only if it is a whole number of 251s. Bytes go up to 255, so the only such pairs are 0 and 251, 1 and 252, ..., 4 and 255. Five pairs (ten swaps), out of 65,536.' },
    ],
    rule: 'Two numbers leave the same remainder exactly when their difference is a whole number of the divisor. A swap shifts the checksum by y − x, so it is missed only when y − x is a multiple of 251.',
    name: `**What it's called.** "Leave the same remainder" is **congruence**: 511 ≡ 260 (mod 251). It is the wheel of 2.7 again, with 251 places instead of 16. A prime modulus helps when the weights go higher: a byte change of d at position p shifts the sum by p × d, and with a prime modulus that is a multiple of 251 only when d is. This is how CRCs, ISBN check digits and card numbers are built.`,
  },
  {
    lesson: 'fcu-11-4-speedup',
    title: 'How fast can more workers make it?',
    setup: 'A job is 100 steps long. A share s of it must be done one step at a time; the rest splits evenly over k workers. Measure the time before taking any formula on trust.',
    instrument: 'amdahl',
    explore: 'Set the serial share and the number of workers. The bar shows the serial part (one worker) and the split part (all at once).',
    table: {
      head: ['Serial share 10%: workers', 'Time in steps'],
      rows: [
        { label: '1', answer: 100 },
        { label: '2', answer: 55, hint: '10 steps alone, then 90 split over 2.' },
        { label: '10', answer: 19 },
        { label: '90', answer: 11 },
      ],
    },
    asks: [
      { kind: 'number', prompt: 'Speedup is one worker\'s time divided by the new time. With 10 workers, what is it? (one decimal place)', answer: 100 / 19, within: 0.05, hint: '100 ÷ 19.', why: '100 ÷ 19 ≈ 5.3. Ten workers, but only about five times faster.' },
      { kind: 'number', prompt: 'A million workers. Roughly how many steps does the job take, to the nearest whole step?', answer: 10, hint: 'The 90 split steps become almost nothing. What is left?', why: '10 + 90 / 1,000,000 ≈ 10 steps. The serial part doesn\'t shrink.' },
      { kind: 'number', prompt: 'So with a serial share of 10%, what speedup can never be passed, however many workers?', answer: 10, hint: '100 ÷ the part that can\'t split.', why: '100 ÷ 10 = 10. If the serial share were 1%, the limit would be 100.' },
    ],
    rule: 'Time = serial part + split part ÷ workers. As the workers grow, the time falls toward the serial part, so the speedup can never pass 1 ÷ the serial share.',
    name: `**What it's called.** Speedup = 1 / (s + (1 − s) / k) is **Amdahl's law** (Gene Amdahl, 1967). As k grows it **tends to a limit** of 1 / s, and the limit is reached only "at infinity". That is the first idea of a **limit** in calculus, met here as a number you watched stop moving.`,
  },
  {
    lesson: 'fcu-12-2-descent',
    title: 'Measuring a slope',
    setup: 'The error of a line, as m changes and b is fixed, is the valley error(m) = (m − 3)² + 1. Find its slope at several places by measuring, before any rule.',
    instrument: 'slope',
    explore: 'Move m. The instrument reads the error half a step to each side, at m − 0.5 and m + 0.5. The slope is the rise between them divided by the run, which is 1.',
    table: {
      head: ['At m', 'Slope (rise ÷ run)'],
      rows: [
        { label: '0', answer: -6, hint: 'error(0.5) − error(−0.5), divided by 1.' },
        { label: '1', answer: -4 },
        { label: '3', answer: 0 },
        { label: '5', answer: 4 },
      ],
    },
    asks: [
      { kind: 'choice', prompt: 'Which rule fits every row of your table?', options: ['slope = 2 × (m − 3)', 'slope = m − 3', 'slope = (m − 3)²'], answer: 'slope = 2 × (m − 3)', hint: 'Try m = 5: the slope you measured was 4.', why: 'At m = 0 it gives −6, at 1 −4, at 3 0, at 5 4: every row. For a curve like this, the rise over a step centred on m is the exact slope, however small the step.' },
      { kind: 'number', prompt: 'Predict the slope at m = 10, then check it with the instrument.', answer: 14, hint: '2 × (10 − 3).', why: '2 × 7 = 14. Far from the bottom the valley is steep.' },
      { kind: 'number', prompt: 'One step of gradient descent from m = 5 with rate 0.25: m − rate × slope. What is the new m?', answer: 4, hint: 'The slope at 5 is 4.', why: '5 − 0.25 × 4 = 4. Then the slope at 4 is 2, so the next step is half as long, and the steps shrink as the valley flattens.' },
    ],
    rule: 'The slope of (m − 3)² + 1 at any m is 2 × (m − 3). It is negative left of the bottom, zero at the bottom, and positive right of it, so stepping against it always goes downhill.',
    name: `**What it's called.** The slope at a single point is the **derivative**, here d/dm [(m − 3)² + 1] = 2(m − 3). The pattern you found, where a square's slope is twice the thing squared, is the **power rule**. Measuring with a small step on each side is a **central difference**. For a square it is exact; for other curves it gets closer as the step shrinks, and the value it approaches is the derivative. That is calculus's definition, found here by measuring.`,
  },
]

export const mathsFor = lessonId => MATHS.find(m => m.lesson === lessonId) ?? null

/** Every question of a section in the order it is asked: the table's rows, then the questions. */
export function questionsOf(section) {
  const rows = section.table.rows.map(row => ({ kind: 'number', prompt: row.label, answer: row.answer, hint: row.hint ?? 'Use the instrument above, or work it out.', row: true }))
  return [...rows, ...section.asks]
}

// Bytes typed in hex: 'c3a9', 'C3 A9' and '0xC3, 0xA9' are the same answer.
const hexDigits = text => String(text ?? '').toUpperCase().replace(/0X/g, '').replace(/[\s,]+/g, '')

/** Does `given` answer `q`? Numbers accept 1/2-style fractions and commas; `within` allows rounding. */
export function mathsRight(q, given) {
  if (q.kind === 'bits') return Array.isArray(given) && q.answer.every((v, i) => Number(given[i]) === v)
  if (q.kind === 'choice') return given === q.answer
  if (q.kind === 'hex') return hexDigits(given) === hexDigits(q.answer)
  const text = String(given ?? '').replace(/,/g, '').replace(/\s+/g, '').replace(/^−/, '-')
  if (!text) return false
  const fraction = text.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/)
  const value = fraction ? Number(fraction[1]) / Number(fraction[2]) : Number(text)
  return Number.isFinite(value) && Math.abs(value - q.answer) <= (q.within ?? 1e-9)
}

// ── The instruments' arithmetic: Maths.jsx draws it, and maths.test.js checks the tables against it ──

export const CODES = {
  fixed: { A: '00', B: '01', C: '10', D: '11' },
  short: { A: '0', B: '10', C: '110', D: '111' },
}
export const MESSAGE = 'AAAABBCD'
export const encode = (code, message = MESSAGE) => [...message].map(ch => CODES[code][ch]).join('')

/** The sizes binary search leaves, keeping the bigger half each time: [n, ..., 1]. */
export function halvings(n) {
  const sizes = [n]
  while (sizes.at(-1) > 1) sizes.push(Math.ceil(sizes.at(-1) / 2))
  return sizes
}

export const pairsOf = n => n * (n - 1) / 2
export const levelsOf = n => Math.ceil(Math.log2(n))
export const wheelAdd = (a, b, size = 16) => (a + b) % size
export const checksumOf = (bytes, weighted = true) => bytes.reduce((sum, byte, i) => (sum + byte * (weighted ? i + 1 : 1)) % 251, 0)
export const jobTime = (serialShare, workers, total = 100) => total * serialShare + total * (1 - serialShare) / workers
export const valley = m => (m - 3) ** 2 + 1
export const slopeAt = (m, h = 0.5) => (valley(m + h) - valley(m - h)) / (2 * h)
