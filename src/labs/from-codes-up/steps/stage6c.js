// Stage 4, last part: a screen and a keyboard. Neither needs a new instruction: both are memory. The
// display reads 16 words, one row of 12 pixels each, over and over; the keyboard writes the code of the
// key held down into one word. So drawing and reading keys are ordinary Tally 2 with list items, and the
// first program to use the screen is a graphing calculator the learner writes in their own language.

const STAGE = 'Stage 4 · A screen and a keyboard'

export const stage6c = [
  {
    id: 'fcu-4-15-screen', stage: STAGE, num: '4.15', minutes: 35,
    title: 'A screen is memory',
    makes: 'A screen of 16 rows of 12 pixels in words 224 to 239, drawn by a program and read back as rows',
    walk: [
      {"say": "Your machine's answers sit in memory where nobody can see them. A screen fixes that, and it needs no new instruction. The display hardware reads a block of memory over and over, many times a second, and lights one dot, a **pixel**, for every bit that is 1.", "ask": {"kind": "number", "prompt": "A word has 12 bits. If one word is one row of the screen, how many pixels wide is it?", "answer": 12, "hint": "One pixel per bit.", "why": "12 bits, 12 pixels."}},
      {"say": "Give the screen 16 rows: 16 words in a row of memory. Here they are words 224 to 239, so row 0 is word 224 and row y is word 224 + y.", "ask": {"kind": "number", "prompt": "Which word holds row 3?", "answer": 227, "hint": "224 + y.", "why": "224 + 3 = 227. Writing that word changes what row 3 shows."}},
      {"say": "Inside a row, the leftmost pixel is the top bit, worth 2048, and the rightmost is the bit worth 1, as in 1.6. So a row's number is the sum of its lit pixels' values.", "ask": {"kind": "number", "prompt": "Which number lights every pixel of a row?", "answer": 4095, "hint": "All 12 bits are 1.", "why": "2048 + 1024 + … + 1 = 4095."}},
      {"say": "Writing to the screen is just storing into those words. Tally 2 gets a list called screen whose 16 items are exactly words 224 to 239, so `screen[3] = 2048` lights the leftmost pixel of row 3.", "ask": {"kind": "choice", "prompt": "screen[0] = 1. Which pixel lights?", "options": ["The rightmost of row 0", "The leftmost of row 0", "Row 1"], "answer": "The rightmost of row 0", "hint": "The bit worth 1 is on the right.", "why": "1 is only the last bit: the rightmost pixel."}},
      {"say": "The program must end before word 224, and the stack grows down from 255, so it has the 15 words from 241 up. A program that recursed deeper would push onto the key word and then the screen, and you would **see** the stack drawn as dots. Below, the lab places the screen and runs programs; your turn is reading the screen back as rows."},
    ],
    board: [
      `A display doesn't need a new instruction: it reads a block of memory over and over and lights a **pixel** for every bit that is 1. This is **memory-mapped** output. Here the screen is 16 words, 224 to 239: row y is word 224 + y, and each word's 12 bits are its 12 pixels, the top bit (worth 2048) on the left.

In Tally 2 the screen is a list called \`screen\` placed exactly on those words, so \`screen[y] = n\` draws row y. Nothing else in the compiler changes.`,
      `The layout of memory now matters: the program and its data from 0 up, the screen at 224, a key word at 240 (next lesson), and the stack from 255 down, 15 words. placeDevices pads the program with empty words so the screen list lands on 224, or refuses if the program is too big.`,
    ],
    play: { widget: 'devices', say: 'Write numbers into screen[y] and run: every 1 bit is a lit pixel. Try 4095, 2048 and 1, or a loop that fills rows.' },
    predict: { q: 'screen[5] = 2048 + 1. What does row 5 look like?', a: 'Its leftmost and rightmost pixels lit, the ten between dark: #..........#.' },
    pieces: [
      {
        note: 'DEVICES is Tally text added to the end of every program, so the screen and key lists are the last data compiled. placeDevices then adds empty DATA words before the screen until it sits at 224.',
        code: `const SCREEN = 224 // row y of the screen is word 224 + y
const SCREEN_ROWS = 16
const KEY = 240 // the code of the key held down, or 0

// DEVICES: Tally that makes the lists screen and key. Added
// after every program, so they are the last data words.
const DEVICES = '\\nscreen = [' + Array(SCREEN_ROWS).fill(0).join(', ') +
  ']\\nkey = [0]'

// placeDevices(asm): pad with empty words so screen starts
// at word 224, or refuse if the program reaches past it.
function placeDevices(asm) {
  const at = symbols(asm).screen
  if (at > SCREEN) {
    throw new Error(at + ' words: the program runs into the screen')
  }
  const lines = asm.split('\\n')
  const i = lines.findIndex(line => line.startsWith('screen:'))
  const pad = Array(SCREEN - at).fill('DATA 0')
  return [...lines.slice(0, i), ...pad, ...lines.slice(i)]
    .join('\\n')
}`,
      },
      {
        note: '`keys` is a list of `{ at, code }`: from step `at`, the key word holds `code` (0 means no key). Every step, the keyboard writes the key word before the processor runs. `limit` stops a program that never halts, such as one still waiting for a key.',
        code: `// runDevices(source, library, keys, limit): compile with
// the screen and key, run at most limit steps, and let the
// keyboard write word 240 before every step.
function runDevices(source, library = '', keys = [], limit = 20000) {
  const asm = placeDevices(compile2(source + DEVICES, library))
  const r = assembleFor(asm, assembleWith2)
  if (r.error) throw new Error('line ' + r.line + ': ' + r.error)
  const mem = memory2(r.words)
  let cpu = { pc: 0, a: 0, sp: 0, mem, halted: false }
  let steps = 0
  while (!cpu.halted && steps < limit) {
    const held = keys.filter(k => k.at <= steps)
    cpu.mem[KEY] = held.length ? held[held.length - 1].code : 0
    cpu = cpuStep2(cpu)
    steps = steps + 1
  }
  return { mem: cpu.mem, steps, halted: cpu.halted }
}`,
      },
    ],
    flow: { id: 'readScreen', after: 1, say: 'Step through `readScreen`: each row is one word, turned into 12 bits and then into dots.' },
    turn: {
      know: '`toBits(value, WORD)` (1.6) gives a word\'s 12 bits, top bit first. `bits.map(b => (b ? \'#\' : \'.\')).join(\'\')` turns them into a row of dots. Row y is `mem[SCREEN + y]`.',
      task: 'Read the screen back as rows of dots, the way the display sees it.',
      needs: [
        'In **codes.js**, write `readScreen(mem)`, returning 16 strings of 12 characters.',
        'Row y comes from word `SCREEN + y`: `#` for a 1 bit, `.` for a 0 bit, top bit on the left.',
      ],
      hint: 'A loop for y from 0 to SCREEN_ROWS − 1: `const bits = toBits(mem[SCREEN + y], WORD)`, then push the dots.',
      solution: `// readScreen(mem): the 16 rows the display shows, # for a
// lit pixel, top bit on the left.
function readScreen(mem) {
  const rows = []
  for (let y = 0; y < SCREEN_ROWS; y = y + 1) {
    const bits = toBits(mem[SCREEN + y], WORD)
    rows.push(bits.map(b => (b ? '#' : '.')).join(''))
  }
  return rows
}`,
    },
    checks: [
      { call: 'readScreen(Array(256).fill(0)).length', expect: 16, message: 'Sixteen rows.' },
      { call: '(m => { m[224] = 2048; m[239] = 1; return readScreen(m) })(Array(256).fill(0)).filter((_, y) => y === 0 || y === 15)', expect: ['#...........', '...........#'], message: '2048 is the leftmost pixel, 1 the rightmost.' },
      { call: 'readScreen(runDevices("screen[3] = 4095").mem)[3]', expect: '############', message: 'A program lit a whole row.' },
      { call: 'readScreen(runDevices("screen[5] = 2048 + 1").mem)[5]', expect: '#..........#', message: 'Both ends of row 5.' },
      { call: 'readScreen(runDevices("y = 0 while y < 16 { screen[y] = 2048 y = y + 1 }").mem).every(r => r === "#...........")', expect: true, message: 'A loop drew a line down the left edge.' },
      { call: '(() => { const a = compile2("x = 1" + DEVICES); return symbols(placeDevices(a)).screen })()', expect: 224, message: 'However short the program, the screen lands on word 224.' },
    ],
    tryIt: ['readScreen(runDevices("screen[0] = 2730 screen[1] = 1365").mem)', 'runDevices("screen[7] = 4095").steps', 'placeDevices(compile2("a = 1" + DEVICES)).split("\\n").length'],
    quiz: [
      { q: 'How does the screen show what the program draws, with no new instruction?', options: ['The display keeps reading words 224 to 239 and lights a pixel for every 1 bit', 'The processor sends each pixel', 'A special DRAW instruction', 'The compiler draws it'], answer: 0, why: 'Memory-mapped: the program only stores into memory; the display hardware does the rest.' },
      { q: 'Why does 2048 light the leftmost pixel?', options: ['It is the top bit of a 12-bit word, and the top bit is drawn on the left', 'It is the largest number', 'Because rows are reversed', 'It lights every pixel'], answer: 0, why: '2048 = 2¹¹, the top bit. Left to right the bits are worth 2048 down to 1.' },
      { q: 'What would happen if the stack grew past word 241?', options: ['It would overwrite the key word and then the screen: you would see it as dots', 'The machine would stop', 'Nothing', 'The compiler would refuse'], answer: 0, why: 'The stack is just memory below 255. Nothing stops it running into the screen.' },
    ],
    limit: 'Writing whole rows is easy, but drawing means lighting **one** pixel at (x, y) without disturbing the others in its row.',
  },

  {
    id: 'fcu-4-16-plot', stage: STAGE, num: '4.16', minutes: 40,
    title: 'Drawing one point, in Tally',
    makes: 'plot(x, y) written in Tally: the bit for column x, a test for whether it is already lit, and a picture drawn point by point',
    walk: [
      {"say": "To light pixel x of a row, add that pixel's bit to the row's number. Column 0 is worth 2048, column 11 is worth 1: column x is worth 2 to the power 11 − x.", "ask": {"kind": "number", "prompt": "What is column 9 worth?", "answer": 4, "hint": "2 to the power 11 − 9.", "why": "2² = 4. Start at 1 and double 11 − x times."}},
      {"say": "Tally has no powers, but doubling is adding a number to itself: start b = 1 and do b = b + b, (11 − x) times.", "ask": {"kind": "number", "prompt": "Column 8: start at 1 and double 3 times. What is b?", "answer": 8, "hint": "1, 2, 4, 8.", "why": "8 = 2³, column 8's bit."}},
      {"say": "Adding the bit twice would be wrong: a lit pixel plus its bit again carries into the next pixel. So first test whether pixel x is lit. Doubling the row x times moves pixel x up to the top bit, and `r < 0` tests the top bit (4.13).", "ask": {"kind": "choice", "prompt": "Row 4 is #........... (2048) and you plot x = 0 again. Without the test, what would adding 2048 give?", "options": ["4096, which wraps to 0: the pixel goes dark", "Nothing changes", "Two pixels lit"], "answer": "4096, which wraps to 0: the pixel goes dark", "hint": "12 bits hold up to 4095.", "why": "2048 + 2048 = 4096 wraps to 0. The test stops a second add."}},
      {"say": "So plot(x, y): work out the bit b; copy the row into r and double it x times; if r < 0 the pixel is already lit, so stop; otherwise screen[y] = screen[y] + b. Everything in it is from Tally 2: no new instruction, no new compiler part.", "ask": {"kind": "number", "prompt": "plot(0, 0), plot(11, 0), plot(0, 0). What number is row 0 then?", "answer": 2049, "hint": "The third plot finds the pixel lit and adds nothing.", "why": "2048 + 1 = 2049, and the repeat changes nothing."}},
      {"say": "Below, your turn is plot itself, written in Tally inside a JavaScript function, so later programs can include it."},
    ],
    board: [
      `Lighting pixel x of row y means adding x's bit to word 224 + y. Column x is worth 2^(11 − x): start at 1 and double (11 − x) times, b = b + b, since Tally has no powers.

Adding a bit that is already 1 would carry into the next pixel (or wrap a whole row dark), so plot tests first. Doubling a copy of the row x times moves pixel x to the top bit, and \`r < 0\` reads the top bit, the trick from mul in 4.13. Only when it is 0 does plot add b.`,
      `This is a **driver**: a small piece of code that knows how a device is laid out, so the rest of the program can say "plot(3, 5)" and never think about words and bits again. Real systems are full of them.`,
    ],
    play: { widget: 'devices', say: 'With your plot, draw a shape point by point. Plot the same point twice and check that it stays lit.' },
    predict: { q: 'plot(11, 2). What is row 2\'s number afterwards, if it was 0?', a: '1: column 11 is worth 2⁰. b stays 1 because 11 − 11 = 0 doublings.' },
    pieces: [
      {
        note: '`lit(rows)` counts lit pixels, useful for checks: a plot that adds twice would change the count wrongly.',
        code: `// lit(rows): how many pixels are lit on the screen.
function lit(rows) {
  return rows.join('').split('').filter(c => c === '#').length
}`,
      },
    ],
    flow: { id: 'plotTally', after: 0, say: 'Step through plot: the bit for x, the copy of the row doubled until x is on top, the test, the add.' },
    turn: {
      know: 'Tally 2 has `while n { … n = n - 1 }` for counting down, list items `screen[y]`, and `r < 0` for "top bit is 1". `11 - x` doublings make column x\'s bit. Write the Tally between backquotes inside a JavaScript function.',
      task: 'Write plot in Tally.',
      needs: [
        'In **codes.js**, write `function plotTally()` that returns the Tally text of `fn plot(x, y) { … }`.',
        'b = 1, then double it (11 − x) times. r = screen[y], then double it x times.',
        'If r < 0, return 0 (already lit). Otherwise screen[y] = screen[y] + b, and return 0.',
      ],
      hint: 'Two counting loops: `n = 11 - x while n { b = b + b  n = n - 1 }` and `m = x while m { r = r + r  m = m - 1 }`, then `if r < 0 { return 0 }`.',
      solution: `// plotTally(): Tally for plot(x, y), which lights pixel x of
// row y unless it is already lit.
function plotTally() {
  return \`
fn plot(x, y) {
  b = 1
  n = 11 - x
  while n {
    b = b + b
    n = n - 1
  }
  r = screen[y]
  m = x
  while m {
    r = r + r
    m = m - 1
  }
  if r < 0 { return 0 }
  screen[y] = screen[y] + b
  return 0
}\`
}`,
    },
    checks: [
      { call: 'readScreen(runDevices(plotTally() + " plot(0, 0) plot(11, 15)").mem).filter((_, y) => y === 0 || y === 15)', expect: ['#...........', '...........#'], message: 'The corners: column 0 is the top bit, column 11 the bottom.' },
      { call: 'readScreen(runDevices(plotTally() + " plot(9, 4)").mem)[4]', expect: '.........#..', message: 'Column 9 is worth 4.' },
      { call: 'runDevices(plotTally() + " plot(0, 0) plot(11, 0) plot(0, 0)").mem[224]', expect: 2049, message: 'Plotting a lit pixel again changes nothing.' },
      { call: 'lit(readScreen(runDevices(plotTally() + " i = 0 while i < 12 { plot(i, i) plot(i, i) i = i + 1 }").mem))', expect: 12, message: 'A diagonal of 12 points, each plotted twice, lights exactly 12.' },
      { call: 'readScreen(runDevices(plotTally() + " x = 0 while x < 12 { plot(x, 7) x = x + 1 }").mem)[7]', expect: '############', message: 'A whole row, one point at a time.' },
    ],
    tryIt: ['readScreen(runDevices(plotTally() + " plot(5, 5) plot(6, 6) plot(5, 6)").mem)', 'runDevices(plotTally() + " plot(3, 3)").steps'],
    quiz: [
      { q: 'Why does plot test the pixel before adding its bit?', options: ['Adding a bit that is already 1 carries into the next pixel, or wraps the row', 'To save time', 'The screen needs it', 'Tally requires it'], answer: 0, why: 'Binary addition carries: 1 + 1 in a column is 0 carry 1. Lighting must not change other pixels.' },
      { q: 'How does doubling the row x times test pixel x?', options: ['Each doubling moves every bit one place left, so after x of them pixel x is the top bit, which < 0 reads', 'It multiplies the pixel', 'It clears the row', 'It counts the lit pixels'], answer: 0, why: 'The same move as mul: shift left with r + r, then read the sign.' },
      { q: 'What does plot being a driver buy the programs that use it?', options: ['They say plot(x, y) and never deal with words and bits', 'They run faster', 'They need no compiler', 'Nothing'], answer: 0, why: 'The knowledge of the device lives in one place.' },
    ],
    limit: 'The machine can show. It still can\'t listen: a keyboard must get a key press into memory.',
  },

  {
    id: 'fcu-4-17-keyboard', stage: STAGE, num: '4.17', minutes: 40,
    title: 'A keyboard is memory too',
    makes: 'A key word the keyboard writes, and a Tally program that reads a typed line into text, one press at a time',
    walk: [
      {"say": "Input works the same way as the screen, backwards. The keyboard hardware writes the code of the key being held down (1.8's table) into one word, here word 240, and 0 when no key is down. The program reads that word.", "ask": {"kind": "number", "prompt": "You hold down H. What does word 240 hold?", "answer": 72, "hint": "Capital H in the table.", "why": "72, for as long as H is held."}},
      {"say": "The program has to keep looking, because a key can arrive at any moment. Reading a word again and again until it changes is **polling**.", "ask": {"kind": "choice", "prompt": "A program waits with while key[0] < 1 { }. What is it doing?", "options": ["Reading the key word over and over until a key is down", "Sleeping", "Typing a key"], "answer": "Reading the key word over and over until a key is down", "hint": "key[0] < 1 means 0: no key.", "why": "The loop body is empty: it just re-reads word 240 until it isn't 0."}},
      {"say": "A press lasts thousands of instructions. A program that reads the word every round would see one press of H as HHHHHH…", "ask": {"kind": "choice", "prompt": "How does a program count each press once?", "options": ["Wait for the key to be released before waiting for the next press", "Read faster", "Ignore every second H"], "answer": "Wait for the key to be released before waiting for the next press", "hint": "What happens between two presses?", "why": "First wait while key[0] is not 0 (the last press is still held), then wait while it is 0, then read: one character per press."}},
      {"say": "The line ends at **Enter**, code 10 (the newline of 1.8). So: c = 0, and while c - 10 isn't 0: wait for release, wait for a press, c = key[0], and if it isn't 10, put it in the text and move on.", "ask": {"kind": "number", "prompt": "You type H, I, Enter. How many characters go into the text?", "answer": 2, "hint": "Enter ends the line and isn't stored.", "why": "H and I: Enter stops the loop."}},
      {"say": "Below, typing(text) turns text into key events, each key held a while and then released; your turn is the reading program, in Tally."},
    ],
    board: [
      `The keyboard is memory-mapped too, the other way round: while a key is held, the keyboard writes its code (1.8) into word 240, and 0 when nothing is held. In Tally 2 that word is \`key[0]\`. A program learns about a key by reading the word again and again, **polling**, with an empty loop like \`while key[0] < 1 { }\`.

A press lasts far longer than one loop round, so reading a line needs two waits per character: wait until the previous key is **released** (\`while key[0] { }\`), then wait for the next **press** (\`while key[0] < 1 { }\`), then read it.`,
      `The line ends at Enter, code 10. Real systems mostly use **interrupts** instead of polling (stage 6 has a timer that interrupts): the keyboard taps the processor on the shoulder, so it doesn't spend its time asking. Polling is the simplest honest version.`,
    ],
    play: { widget: 'devices', say: 'Type a line in the keys box and run your program: the keyboard holds each key for a while and then lets go, and your program reads them into text.' },
    predict: { q: 'What goes wrong if the program leaves out the wait for release?', a: 'One press is read many times: the key is still down on the next round, so the text fills with the same letter until it runs out of room.' },
    pieces: [
      {
        note: 'typing turns text into key events. Enter is code 10 in the table, the same as the newline character "\\n". readOut runs a program and reads back its list out.',
        code: `// typing(text): key events for runDevices: each key held
// for 100 steps, then 100 steps with nothing held.
function typing(text) {
  const events = [{ at: 0, code: 0 }]
  textToCodes(text).forEach((code, i) => {
    events.push({ at: 100 + i * 200, code })
    events.push({ at: 200 + i * 200, code: 0 })
  })
  return events
}

// readOut(source, keys): run with those keys; the text the
// program left in its list out, up to a space or the 0.
function readOut(source, keys) {
  const at = symbols(placeDevices(compile2(source + DEVICES))).out
  const mem = runDevices(source, '', keys).mem
  const codes = []
  for (let i = at; mem[i] !== 0 && mem[i] !== 32; i = i + 1) {
    codes.push(mem[i])
  }
  return codesToText(codes)
}`,
      },
    ],
    flow: { id: 'readLineTally', after: 0, say: 'Step through the reading loop: wait for release, wait for a press, read, store, until Enter.' },
    turn: {
      know: '`key[0]` is word 240. `while key[0] { }` waits while a key is held; `while key[0] < 1 { }` waits while none is. `c - 10` is 0 only for Enter. Make the text with room to spare: `out = "        "` is 8 spaces and a 0.',
      task: 'Read a typed line into text, one character per press, stopping at Enter.',
      needs: [
        'In **codes.js**, write `function readLineTally()` returning Tally text.',
        'It makes `out = "        "`, i = 0 and c = 0, then while `c - 10`: wait for release, wait for a press, `c = key[0]`, and if `c - 10` isn\'t 0, `out[i] = c` and `i = i + 1`.',
      ],
      hint: 'The body of the outer while has three parts: two empty waiting loops, `c = key[0]`, and an `if c - 10 { out[i] = c  i = i + 1 }`.',
      solution: `// readLineTally(): Tally that reads keys into out until
// Enter (code 10), one character per press.
function readLineTally() {
  return \`
out = "        "
i = 0
c = 0
while c - 10 {
  while key[0] { }
  while key[0] < 1 { }
  c = key[0]
  if c - 10 {
    out[i] = c
    i = i + 1
  }
}\`
}`,
    },
    checks: [
      { call: 'typing("Hi").map(e => e.code)', expect: [0, 72, 0, 105, 0], message: 'Each key, then a release.' },
      { call: 'readOut(readLineTally(), typing("HI\\n"))', expect: 'HI', message: 'Two presses, two characters, then Enter.' },
      { call: 'readOut(readLineTally(), typing("TALLY\\n"))', expect: 'TALLY', message: 'Every press read exactly once.' },
      { call: 'runDevices(readLineTally(), "", typing("OK\\n")).halted', expect: true, message: 'Enter ends the program.' },
      { call: 'runDevices(readLineTally(), "", typing("A"), 3000).halted', expect: false, message: 'Without Enter it keeps waiting: polling never gives up.' },
    ],
    tryIt: ['typing("ok\\n")', 'readOut(readLineTally(), typing("Code\\n"))', 'runDevices(readLineTally(), "", typing("Code\\n")).steps'],
    quiz: [
      { q: 'What is polling?', options: ['Reading a device\'s word over and over until it changes', 'Sending keys to the screen', 'A kind of interrupt', 'Counting presses'], answer: 0, why: 'The program keeps asking. Simple, but it spends all its time asking.' },
      { q: 'Why wait for the key to be released first?', options: ['A press lasts many loop rounds, so otherwise one press is read many times', 'To save memory', 'Because Enter needs it', 'To let the screen update'], answer: 0, why: 'Release, then press, then read: exactly one character per press.' },
      { q: 'How does the keyboard get a key into the program?', options: ['It writes the key\'s code into word 240, which the program reads as key[0]', 'Through a new instruction', 'The compiler inserts it', 'Through the stack'], answer: 0, why: 'Memory-mapped input: the same idea as the screen, the other way.' },
    ],
    limit: 'Screen and keyboard work. Now the first real program to use the screen: draw the graph of a function you choose.',
  },

  {
    id: 'fcu-4-18-graph', stage: STAGE, num: '4.18', minutes: 45,
    title: 'Gate: a graphing calculator on your own machine',
    makes: 'A Tally program that draws y = f(x) for any expression f, compiled with your library and drawn by your plot on your screen',
    walk: [
      {"say": "A graph shows y = f(x): for each x across the screen, work out y and light the pixel at that height. The screen is 12 wide, so x runs from 0 to 11.", "ask": {"kind": "number", "prompt": "f(x) = x * x / 9. What is y at x = 6?", "answer": 4, "hint": "36 / 9.", "why": "36 / 9 = 4."}},
      {"say": "Screens count rows from the **top**, but graphs count height from the **bottom**. With 16 rows, height y is row 15 − y.", "ask": {"kind": "number", "prompt": "Height 4 is which row?", "answer": 11, "hint": "15 − y.", "why": "15 − 4 = 11: four rows up from the bottom row, 15."}},
      {"say": "A value of 16 or more is off the top of the screen, so plot only when y < 16. Keep f from going below 0: in 12 bits −1 is 4095, which < reads as negative, so it would pass the test.", "ask": {"kind": "choice", "prompt": "f(x) = x * x. At x = 5, y = 25. What should happen?", "options": ["Nothing: 25 is off the top", "Plot at row −10", "Plot at row 15"], "answer": "Nothing: 25 is off the top", "hint": "Is 25 < 16?", "why": "Off the screen, so no point. Only x from 0 to 3 fit for x * x."}},
      {"say": "So the program is: your plot, then x = 0; while x < 12: y = f(x); if y < 16, plot(x, 15 − y); x = x + 1. With * and / it needs your library too, and the checks compare your screen with the graph worked out in JavaScript.", "ask": {"kind": "number", "prompt": "f(x) = 15 - x. Which row does the point at x = 0 land on?", "answer": 0, "hint": "y = 15, row 15 − 15.", "why": "Row 0, the top: the line starts top left and falls to the right."}},
      {"say": "Every layer is yours: your expression, parsed by your parser, multiplied by your library, compiled by your compiler, assembled by your assembler, run on your processor, drawn by your plot onto memory your screen shows."},
    ],
    board: [
      `A graphing calculator, the first real program for the screen: for x from 0 to 11, y = f(x), and if y < 16 light the pixel at column x, row 15 − y (screens count rows from the top, graphs count height from the bottom). f is any Tally 2 expression in x, so \`x * x / 9\` uses mul and div from your library.

The program only has to fit below word 224: plot, mul and div and the loop together come to about 210 words. The checks run it for several functions and compare the screen with the same graph worked out in JavaScript.`,
      `Two honest limits, both from 12 bits: results must stay from 0 to 2047 (< reads bigger ones as negative, 4.13), and the stack has 15 words. Wider words and more memory are what a next machine would add.`,
    ],
    play: { widget: 'devices', say: 'Type a function of x and draw it on your machine\'s screen. Try x * x / 9, 15 - x, x / 2 + 3, and your own.' },
    predict: { q: 'What does y = x / 2 + 3 look like?', a: 'A shallow staircase: two columns at each height, starting at height 3 (row 12) on the left and reaching height 8 (row 7) at x = 10 and 11.' },
    pieces: [
      {
        note: 'graphRows works out in JavaScript what the screen should show, from a JavaScript version of f, so the checks don\'t trust the machine to check itself.',
        code: `// graphRows(f): the rows a graph of y = f(x) should light,
// worked out in JavaScript. f is a JavaScript function.
function graphRows(f) {
  const rows = Array.from({ length: SCREEN_ROWS },
    () => Array(12).fill('.'))
  for (let x = 0; x < 12; x = x + 1) {
    const y = f(x)
    if (y < SCREEN_ROWS) rows[SCREEN_ROWS - 1 - y][x] = '#'
  }
  return rows.map(row => row.join(''))
}`,
      },
    ],
    flow: { id: 'graphTally', after: 0, say: 'Step through the graph loop for a function: work out y, check it fits, plot it at row 15 − y.' },
    turn: {
      know: '`plotTally()` gives your plot. The expression f is Tally text such as \'x * x / 9\'; put it into the program with JavaScript\'s + between strings. Row 15 − y turns height into a screen row.',
      task: 'Write the graphing calculator.',
      needs: [
        'In **codes.js**, write `graphProgram(f)` returning Tally text: `plotTally()`, then x = 0, and while x < 12: y = (f), if y < 16 { plot(x, 15 - y) }, x = x + 1.',
      ],
      hint: '`return plotTally() + \'\\nx = 0\\nwhile x < 12 {\\n  y = \' + f + \'\\n  if y < 16 { plot(x, 15 - y) }\\n  x = x + 1\\n}\'`.',
      solution: `// graphProgram(f): Tally that draws y = f(x) for x from 0
// to 11, height counted from the bottom row.
function graphProgram(f) {
  return plotTally() + \`
x = 0
while x < 12 {
  y = \` + f + \`
  if y < 16 { plot(x, 15 - y) }
  x = x + 1
}\`
}`,
    },
    checks: [
      { call: 'readScreen(runDevices(graphProgram("x"), library()).mem)', expect: ['............', '............', '............', '............', '...........#', '..........#.', '.........#..', '........#...', '.......#....', '......#.....', '.....#......', '....#.......', '...#........', '..#.........', '.#..........', '#...........'], message: 'y = x: a diagonal rising to the right.' },
      { call: 'JSON.stringify(readScreen(runDevices(graphProgram("15 - x"), library()).mem)) === JSON.stringify(graphRows(x => 15 - x))', expect: true, message: 'y = 15 - x: falling from the top left.' },
      { call: 'JSON.stringify(readScreen(runDevices(graphProgram("x * x / 9"), library()).mem)) === JSON.stringify(graphRows(x => Math.floor(x * x / 9)))', expect: true, message: 'A parabola, through your mul and div.' },
      { call: 'JSON.stringify(readScreen(runDevices(graphProgram("x / 2 + 3"), library()).mem)) === JSON.stringify(graphRows(x => Math.floor(x / 2) + 3))', expect: true, message: 'A staircase: division drops the remainder.' },
      { call: 'lit(readScreen(runDevices(graphProgram("x * x"), library()).mem))', expect: 4, message: 'Only x = 0 to 3 fit under 16: the rest are skipped, not wrapped.' },
    ],
    tryIt: ['readScreen(runDevices(graphProgram("x * 3 / 2"), library()).mem)', 'readScreen(runDevices(graphProgram("12 - x / 3"), library()).mem)', 'graphRows(x => x % 4)'],
    quiz: [
      { q: 'Why plot at row 15 − y?', options: ['Screens count rows from the top, graphs count height from the bottom', 'To flip the x axis', 'Because of the stack', 'To save words'], answer: 0, why: 'Height 0 is the bottom row, 15; height 15 is the top row, 0.' },
      { q: 'Why check y < 16 before plotting?', options: ['A taller value is off the screen; plotting it would write into rows that don\'t exist, past the screen', 'plot needs it', 'To make it faster', 'Because y is negative'], answer: 0, why: 'screen[15 − y] with y over 15 would be a word outside the screen: the key word or the stack.' },
      { q: 'Which of these did you build yourself?', options: ['All of them: parser, library, compiler, assembler, processor, plot, the screen\'s layout', 'Only the graph loop', 'Only plot', 'None'], answer: 0, why: 'From the adder of 1.9 to plot in 4.16, every layer the graph passes through is yours.' },
    ],
    limit: 'The graph draws, but it never responds to you while it runs. A program that reads keys and redraws at the same time is a game: the last gate of this stage.',
  },
  {
    id: 'fcu-4-19-game', stage: STAGE, num: '4.19', minutes: 50,
    title: 'Gate: a game of your own, on your own machine',
    makes: 'A catching game in Tally: a dot falls, a paddle moves with the keys, a score is kept, and three misses end it',
    walk: [
      {"say": "A game is a loop that never waits for you to finish typing. Every time round it reads the key held **right now**, moves things, draws them, and goes round again. Holding no key is fine: the key word just reads 0.", "ask": {"kind": "choice", "prompt": "Why can't the game use the reading loop from 4.17, which waits for a press?", "options": ["The dot must keep falling while no key is held", "The key word can't be read twice", "Waiting is not allowed in Tally"], "answer": "The dot must keep falling while no key is held", "hint": "What should happen on the screen if you hold nothing?", "why": "Waiting for a press would freeze the dot. Reading key[0] once per turn of the loop, whatever it holds, keeps the game moving."}},
      {"say": "Your screen draws a pixel by its bit's value, and column x is worth 2048 halved x times. Instead of working that out every frame, keep the twelve values in a list, `bits`, so `bits[x]` is column x. A table looked up is a few steps; a loop of doublings is dozens.", "ask": {"kind": "number", "prompt": "bits = [2048, 1024, 512, 256, …]. What is bits[3]?", "answer": 256, "hint": "Count from 0.", "why": "bits[0] = 2048, bits[1] = 1024, bits[2] = 512, bits[3] = 256: column 3."}},
      {"say": "The paddle is two pixels on the bottom row, at columns p and p + 1, so row 15 is `bits[p] + bits[p + 1]`. A on the keyboard is code 65 and D is 68 (1.8), so `64 < k` and `k < 67` means A or B: move left. `67 < k` means D or later: move right. p stays from 0 to 10, so both pixels stay on the screen.", "ask": {"kind": "number", "prompt": "p = 4. Which number does row 15 hold?", "answer": 192, "hint": "bits[4] is 2048 halved 4 times; bits[5] is half of that.", "why": "bits[4] = 128 and bits[5] = 64, so row 15 holds 128 + 64 = 192: pixels 4 and 5 lit."}},
      {"say": "The dot falls one row each time round: clear its old row with `screen[y] = 0`, add 1 to y, draw `screen[y] = bits[c]`. When y passes 14 it has reached the paddle's row. It is caught if c is p or p + 1: `p - 1 < c` and `c < p + 2`. Then the dot goes back to the top in a new column, c + 7, wrapped past 11.", "ask": {"kind": "choice", "prompt": "The paddle is at p = 6. The dot lands in column 7. Caught?", "options": ["Yes: 7 is p + 1", "No: only column 6 counts", "No: 7 is past the paddle"], "answer": "Yes: 7 is p + 1", "hint": "The paddle covers p and p + 1.", "why": "5 < 7 and 7 < 8, so both tests pass: caught."}},
      {"say": "Tally 2 has no `and`, so two tests are written as one if inside another: the inner one only runs when the outer one passed. And score + h, miss + 1 − h with h being 0 or 1 adds to exactly one of them, with no else.", "ask": {"kind": "number", "prompt": "h = 0 (missed). miss was 1. What is miss + 1 − h?", "answer": 2, "hint": "1 + 1 − 0.", "why": "A miss adds 1 to miss and 0 to score."}},
      {"say": "Your machine runs a few thousand steps a second in this page, so a dot that moves every turn of the loop is already about the right speed. The empty `while w < wait` loop at the end slows it down on purpose; wait 0 runs the game as fast as it can, which is how the checks play it. That is the whole game: about 25 lines and 215 words, run by a machine you built from switches."},
    ],
    board: [
      `A **game loop**: read the key held now, update the state, draw, repeat. The state is five numbers: p the paddle's column, c and y the dot's column and row, score and miss. The loop ends when miss reaches 3, so the program halts and the checks can read the score from memory.

Drawing is the screen's words: the dot's row gets \`bits[c]\`, the row it left gets 0, and row 15 gets the paddle's two pixels. The keyboard is word 240: A (65) moves left, D (68) moves right, and anything else, including 0, leaves the paddle still.`,
      `Two choices keep it inside 224 words and fast: the \`bits\` table instead of computing powers of 2, and no functions, so no stack frames. The game is yours, not a copy of any other: change the paddle's width, the column step, the number of lives, and play your version.`,
    ],
    play: { widget: 'devices', say: 'Click the screen and play your game: hold A or ← to move left, D or → to move right. Slide the wait loop to change the speed.' },
    predict: { q: 'Hold A from the start and never let go. What happens?', a: 'The paddle runs to the left edge, p = 0, and stays. The first dot falls in column 0 and is caught; the next ones land in columns 7, 2, 9 and get missed, so the game ends with score 1 after three misses.' },
    pieces: [
      {
        note: 'readVar runs a program with a schedule of keys and reads one of its variables from memory afterwards, the way readOut read a list. The checks play your game with it.',
        code: `// readVar(source, keys, name): run source with that key
// schedule and read variable name from memory at the end.
function readVar(source, keys, name) {
  const at = symbols(placeDevices(compile2(source + DEVICES)))
  return runDevices(source, '', keys).mem[at[name]]
}`,
      },
    ],
    flow: { id: 'gameTally', after: 0, say: 'Step through turns of the game loop: read the key, move the paddle, move the dot, and score when it reaches the bottom.' },
    turn: {
      know: 'Everything is from this stage: `key[0]` is the key held now (4.17), `screen[y] = n` draws row y (4.15), lists and nested ifs are Tally 2 (4.8–4.11). The program text goes into a JavaScript template string so `${wait}` puts the number in.',
      task: 'Write the game.',
      needs: [
        'In **codes.js**, write `gameProgram(wait)` returning Tally text that sets `bits` to the 12 column values (2048 down to 1), p = 5, c = 0, y = 0, score = 0, miss = 0.',
        'While miss < 3: read k = key[0]; if 64 < k and k < 67 and 0 < p, p goes down 1; if 67 < k and p < 10, p goes up 1.',
        'Clear screen[y], add 1 to y, draw screen[y] = bits[c], and draw screen[15] = bits[p] + bits[p + 1].',
        'If 14 < y: h = 1 when p − 1 < c < p + 2, else 0; score + h; miss + 1 − h; y = 0; c = c + 7, minus 12 if it passes 11. Last, an empty loop of `wait` turns.',
      ],
      hint: 'Write the setup lines first and run it in the screen widget of 4.15 to see the paddle; then add the falling dot; then the keys; then the scoring. Nested ifs: `if 64 < k { if k < 67 { if 0 < p { p = p - 1 } } }`.',
      solution: `// gameProgram(wait): a dot falls, the paddle at columns p
// and p + 1 moves with A and D, three misses end the game.
function gameProgram(wait) {
  return \`
bits = [2048, 1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1]
p = 5
c = 0
y = 0
score = 0
miss = 0
while miss < 3 {
  k = key[0]
  if 64 < k { if k < 67 { if 0 < p { p = p - 1 } } }
  if 67 < k { if p < 10 { p = p + 1 } }
  screen[y] = 0
  y = y + 1
  screen[y] = bits[c]
  screen[15] = bits[p] + bits[p + 1]
  if 14 < y {
    h = 0
    if p - 1 < c { if c < p + 2 { h = 1 } }
    score = score + h
    miss = miss + 1 - h
    y = 0
    c = c + 7
    if 11 < c { c = c - 12 }
  }
  w = 0
  while w < \${wait} { w = w + 1 }
}\`
}`,
    },
    checks: [
      { call: 'runDevices(gameProgram(0), "", []).halted', expect: true, message: 'With no keys the dots are missed three times and the game halts.' },
      { call: '[readVar(gameProgram(0), [], "score"), readVar(gameProgram(0), [], "miss"), readVar(gameProgram(0), [], "p")]', expect: [0, 3, 5], message: 'No keys: the paddle stays at 5, nothing is caught, three misses.' },
      { call: '[readVar(gameProgram(0), [{ at: 0, code: 65 }], "p"), readVar(gameProgram(0), [{ at: 0, code: 65 }], "score")]', expect: [0, 1], message: 'Hold A: the paddle stops at the left edge and catches the first dot, in column 0.' },
      { call: 'readVar(gameProgram(0), [{ at: 0, code: 68 }], "p")', expect: 10, message: 'Hold D: the paddle stops at column 10, so both its pixels stay on the screen.' },
      { call: 'readScreen(runDevices(gameProgram(0), "", [{ at: 0, code: 68 }]).mem)[15]', expect: '..........##', message: 'The bottom row shows the paddle at the right edge.' },
    ],
    tryIt: ['readVar(gameProgram(0), [{ at: 0, code: 66 }], "p")', 'readScreen(runDevices(gameProgram(0), "", [], 300).mem)', 'runDevices(gameProgram(20), "", []).steps'],
    quiz: [
      { q: 'Why does the game read key[0] every turn instead of waiting for a press?', options: ['So the dot keeps falling whether or not a key is held', 'Because waiting uses the stack', 'Because the key word is cleared after one read', 'To save words'], answer: 0, why: 'A game loop must keep going without you; holding no key just reads 0.' },
      { q: 'Why a bits table instead of computing 2048 halved c times?', options: ['A lookup is a few steps; halving in a loop is dozens every frame', 'Tally cannot divide', 'The screen needs a list', 'Tables use less memory than any loop'], answer: 0, why: 'Speed. The table costs 12 words of memory and saves work every frame: a trade you will meet again in stage 5.' },
      { q: 'How is "caught" worked out without an and?', options: ['One if inside another: p − 1 < c, then c < p + 2', 'With multiplication', 'With a function', 'It can\'t be'], answer: 0, why: 'The inner if only runs when the outer test passed, which is what and means.' },
    ],
    limit: 'Your machine computes, shows, listens and plays, in a language you wrote. The next stages ask how to make programs fast (stage 5) and how many programs can share one machine safely (stage 6).',
  },
]
