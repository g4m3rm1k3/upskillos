// Stage 3: Assembly. How can text become machine action? The learner writes, piece by piece, the
// program that turns lines like "loop: LOAD 15" into the numbers the processor of lesson 2.8 runs:
// splitting text into words, reading numbers (the same double-and-add as fromBits, in tens), looking
// names up, two passes for labels, and the disassembler that goes back. It ends with a program
// written in assembly, and the wall this processor hits: it can't walk a list or return from a call.

const STAGE = 'Stage 3 · Assembly'

export const stage4 = [
  {
    id: 'fcu-3-1-tokens', stage: STAGE, num: '3.1', minutes: 30,
    title: 'From a line of text to its words',
    makes: 'A tokenizer that splits a line and drops its comment, and a reader for decimal numbers',
    walk: [
      {"say": "In 2.8 you wrote programs as raw numbers: 29, 62, 47. Each one meant looking up the opcode and multiplying by 16.", "ask": {"kind": "number", "prompt": "LOAD is opcode 1. What number is the instruction LOAD 13?", "answer": 29, "hint": "opcode × 16 + address.", "why": "1 × 16 + 13 = 29. Easy to get wrong, and one slip runs a different instruction."}},
      {"say": "Instead, write the program as text, `LOAD 13`, and let a program do the looking up. That program is an **assembler**, and the text it reads is **assembly language**. Its first job is to split a line into its words, called **tokens**. Anything after a `;` is a **comment**, a note for people, which the assembler ignores.", "ask": {"kind": "choice", "prompt": "What are the tokens of `  ADD   14 ; add y`?", "options": ["ADD and 14", "ADD, 14, ;, add and y", "The whole line as one token"], "answer": "ADD and 14", "hint": "Cut at spaces, and drop everything from the ; on.", "why": "The comment is dropped and the spaces only separate: ADD and 14."}},
      {"say": "To the computer, the text `13` is two characters, '1' and '3', not the number 13. Read it the way you read bits in 1.6, with ten digits instead of two: start at 0, and for each digit, **multiply what you have by 10 and add the digit**. For `407`: start 0, then 0 × 10 + 4 = 4, then 4 × 10 + 0 = 40.", "ask": {"kind": "number", "prompt": "The last digit is 7. What do you get?", "answer": 407, "hint": "40 × 10 + 7.", "why": "40 × 10 + 7 = 407. Multiplying by 10 moves every digit read so far one place left."}},
      {"say": "Sometimes the text isn't a number at all.", "ask": {"kind": "choice", "prompt": "What should reading `4x` give?", "options": ["Nothing: say it isn't a number", "4, ignoring the x", "0"], "answer": "Nothing: say it isn't a number", "hint": "Is x a digit?", "why": "x isn't a digit, so the text isn't a number. Guessing 4 would hide a typo; saying so lets the programmer fix it."}},
      {"say": "Below you write the tokenizer and the number reader that every later stage of the assembler stands on."},
    ],
    board: [
      `Writing 29, 62, 47 by hand worked, but you had to look up every opcode and multiply by 16 each time, and one slip runs the wrong instruction. Instead, write the program as **text**, \`LOAD 13\`, and let a program do the looking up. That program is an **assembler**, and the text it reads is **assembly language**.

The first job is to break a line into its words. Engineers call the words **tokens**. A line can also carry a note for people after a **;**, a **comment**, which the assembler must ignore.`,
      `Then the number. To the computer, the text \`"13"\` is two characters, '1' and '3', not the number 13. Reading it is lesson 1.6 again, with ten digits instead of two: start at 0, and for each digit **multiply what you have by 10 and add the digit**. Multiplying by 10 moves every digit read so far one place left, the way doubling moved bits.

A character that isn't a digit means the text isn't a number, and the reader should say so, not guess.`,
    ],
    play: { widget: 'tokens', say: 'Type a line of assembly and watch it pass through each stage: the comment cut off, the line split at spaces, the empty pieces dropped. Then step through reading a number, digit by digit.' },
    predict: { q: 'What are the tokens of the line "  LOAD   13 ; x"? What number does the text "407" become, step by step?', a: 'Cut at ";": "  LOAD   13 ". Split at each space: "", "", "LOAD", "", "", "13", "". Drop the empty ones: "LOAD", "13". And "407": 0 × 10 + 4 = 4, 4 × 10 + 0 = 40, 40 × 10 + 7 = 407.' },
    pieces: [
      {
        note: '`text.split(sep)` cuts text at every `sep` and gives the pieces as a list, empty pieces included: `"a  b".split(" ")` is `["a", "", "b"]`.',
        code: `// tokens(line): the words of one line of assembly.
// Everything from ';' on is a comment for people: cut it
// off. Then split at spaces. Several spaces in a row leave
// empty pieces between them, so drop the empty ones.
function tokens(line) {
  const code = line.split(';')[0] // the part before ';'
  const words = code.split(' ')
  return words.filter(word => word !== '')
}`,
      },
    ],
    flow: { id: 'parseNumber', after: 0, say: 'Step through `parseNumber`, the reader you write next: one digit at a time, times ten, plus the digit.' },
    turn: {
      know: '`"0123456789".indexOf(ch)` is the position of `ch` in that text, which is the digit\'s value: `"0123456789".indexOf("7")` is 7, and it is -1 for a character that isn\'t there. `for (const ch of text)` visits each character.',
      task: 'Write the reader that turns the text of a decimal number into the number.',
      needs: [
        'In **codes.js**, write `parseNumber(text)`.',
        'Empty text is not a number: return `null`. Any character that isn\'t a digit: return `null`.',
        'Otherwise start at 0 and, for each digit, multiply by 10 and add the digit.',
      ],
      hint: '`if (text.length === 0) return null`, `let value = 0`, then for each `ch`: `const digit = "0123456789".indexOf(ch)`; if it is -1 return null; `value = value * 10 + digit`.',
      solution: `// parseNumber(text): "407" → 407, or null if text isn't a
// whole number. As fromBits (1.6), with ten digits: each new
// digit moves the others one place left (times 10), then
// adds itself.
function parseNumber(text) {
  if (text.length === 0) return null
  let value = 0
  for (const ch of text) {
    const digit = '0123456789'.indexOf(ch)
    if (digit === -1) return null // not a digit
    value = value * 10 + digit
  }
  return value
}`,
    },
    checks: [
      { call: 'tokens("LOAD 13")', expect: ['LOAD', '13'], message: 'Split on spaces: two words, "LOAD" and "13".' },
      { call: 'tokens("  LOAD   13 ; get x")', expect: ['LOAD', '13'], message: 'Extra spaces and the comment are gone.' },
      { call: 'tokens("; only a comment")', expect: [], message: 'Nothing before the ";": no tokens.' },
      { call: 'tokens("")', expect: [], message: 'An empty line has no tokens.' },
      { call: 'parseNumber("407")', expect: 407, message: '4, then 40, then 407.' },
      { call: 'parseNumber("0")', expect: 0, message: 'Zero is a number.' },
      { call: 'parseNumber("4x")', expect: null, message: '"x" is not a digit.' },
      { call: 'parseNumber("")', expect: null, message: 'Empty text is not a number.' },
      { call: 'parseNumber("-3")', expect: null, message: 'This reader only knows whole numbers from 0 up.' },
    ],
    tryIt: ['tokens("loop:  JZ done   ; leave when a is 0")', 'parseNumber("1999")', 'parseNumber("12.5")'],
    quiz: [
      { q: 'Why does tokens filter out empty pieces?', options: ['Two spaces in a row leave an empty piece between them, which is not a word', 'To remove comments', 'To make it faster', 'Empty strings are errors'], answer: 0, why: 'split cuts at every single space, so "LOAD  13" gives "LOAD", "", "13". The empty one is just the gap.' },
      { q: 'Why does parseNumber multiply by 10 before adding each digit?', options: ['Every digit read so far moves one place left, worth ten times as much', 'To convert to binary', 'Because there are 10 digits in the text', 'To avoid negative numbers'], answer: 0, why: 'Same as fromBits doubling: reading 407 gives 4, then 4 × 10 + 0, then 40 × 10 + 7.' },
      { q: 'Why return null for "4x" rather than 4?', options: ['A typo would otherwise be silently assembled as a different number', 'null is smaller', 'JavaScript requires it', 'It is faster'], answer: 0, why: 'An assembler that guesses turns mistakes into wrong programs. Saying "not a number" lets the person fix it.' },
    ],
    limit: 'You have the words of a line and can read its number. Now the line has to become **one word of memory**: the name looked up as an opcode, the number as the argument. What should happen when the name is misspelled, or the number is too big for 4 bits?',
  },

  {
    id: 'fcu-3-2-assemble-line', stage: STAGE, num: '3.2', minutes: 35,
    title: 'One line, one word',
    makes: 'An assembler for one line, with error messages, and for a whole program',
    walk: [
      {"say": "Lesson 2.8's table, OPS, goes from an opcode to its name: HALT, LOAD, STORE, ADD, SUB, JUMP, JZ, LOADI. The assembler needs the other way: from a name to its opcode. A name's opcode is simply its position in that list, counting from 0.", "ask": {"kind": "number", "prompt": "What opcode is JZ?", "answer": 6, "hint": "Count from HALT at 0.", "why": "HALT 0, LOAD 1, STORE 2, ADD 3, SUB 4, JUMP 5, JZ 6."}},
      {"say": "Then the word is the format you built by hand: **opcode × 16 + argument**.", "ask": {"kind": "number", "prompt": "What word does STORE 15 make?", "answer": 47, "hint": "STORE is opcode 2.", "why": "2 × 16 + 15 = 47."}},
      {"say": "The 16 in that formula isn't arbitrary: it comes from how the word is split into its two halves.", "ask": {"kind": "choice", "prompt": "Why does the opcode get multiplied by 16?", "options": ["16 is 2⁴, so it moves the opcode 4 places left into the top bits, leaving the low 4 bits for the argument", "Because there are 16 words of memory", "It's an arbitrary choice"], "answer": "16 is 2⁴, so it moves the opcode 4 places left into the top bits, leaving the low 4 bits for the argument", "hint": "Multiplying by 2 moves bits one place left.", "why": "Each × 2 moves the bits one place left; × 16 moves them four, into the top half of the word."}},
      {"say": "Two things can go wrong with a line: the name might not be an instruction (`LOD`), or the argument might not fit in 4 bits.", "ask": {"kind": "choice", "prompt": "What should the assembler do with `JUMP 16`?", "options": ["Stop and say that 16 doesn't fit in 4 bits", "Use 0 instead", "Use 16 anyway"], "answer": "Stop and say that 16 doesn't fit in 4 bits", "hint": "4 bits hold 0 to 15.", "why": "16 doesn't fit, and any guess would assemble a different program from the one written. A good assembler stops and says which line and why."}},
      {"say": "Below you write the name lookup, assemble one line into a word or a clear error, and then assemble a whole program."},
    ],
    board: [
      `Lesson 2.8's table, OPS, goes from an opcode to its name. The assembler needs the other direction: from a name to its position in the table. Find the name in the list, and its position **is** the opcode.

Then the word is the instruction format you built by hand: **opcode × 16 + argument**. Multiplying by 16 moves the opcode into the top 4 bits (16 = 2⁴: four places left), leaving the low 4 bits for the argument.`,
      `Two things can be wrong. The name might not be an instruction (\`LOD\`), or the argument might not fit: 4 bits hold 0 to 15, so \`LOAD 16\` can't be made. A good assembler stops and **says which line and why**, because a program assembled with a guess is worse than no program.

HALT has no argument: its word is just 0.`,
    ],
    play: { widget: 'asmline', say: 'Type an instruction and watch it become a word: its name found in the opcode table, its number read, both packed into 8 bits. Try a misspelling and a number over 15. Step through it.' },
    predict: { q: 'What word does "JZ 9" make? And "ADD 20"?', a: 'JZ is opcode 6, so 6 × 16 + 9 = 105, which is 0110 1001. "ADD 20" can\'t be made: 20 needs 5 bits, and the argument has 4. The assembler should refuse it.' },
    pieces: [
      {
        note: '`list.indexOf(x)` gives the position of `x`, or -1. `name.toUpperCase()` lets "load" and "Load" mean LOAD. `t[1] ?? \'\'` gives the second token, or empty text if there isn\'t one.',
        code: `// opcodeOf(name): the opcode for an instruction name: its
// position in OPS (lesson 2.8), or -1 if there is no such
// instruction. Upper case first, so "load" works too.
function opcodeOf(name) {
  return OPS.indexOf(name.toUpperCase())
}

// assembleLine(line): one line → { word }, or { error } that
// says what is wrong, or null for a blank or comment line.
function assembleLine(line) {
  const t = tokens(line)
  if (t.length === 0) return null // nothing to assemble
  const op = opcodeOf(t[0])
  if (op === -1) return { error: \`no instruction called \${t[0]}\` }
  if (op === 0) return { word: 0 } // HALT has no argument
  const arg = parseNumber(t[1] ?? '')
  if (arg === null) return { error: \`\${t[0]} needs a number\` }
  if (arg > 15) return { error: \`\${arg} doesn't fit in 4 bits\` }
  return { word: op * 16 + arg } // opcode in the top 4 bits
}`,
      },
    ],
    flow: { id: 'assembleLine', after: 0, say: 'Step through `assembleLine` for a good line and for broken ones: each check that can refuse is a red exit.' },
    turn: {
      know: '`text.split(\'\\n\')` splits text into its lines. `continue` skips the rest of a loop\'s body and goes on to the next item. Lines are numbered from 1 for people, while list positions start at 0.',
      task: 'Assemble a whole program: every line, stopping at the first error and saying which line it was on.',
      needs: [
        'In **codes.js**, write `assembleAll(text)`.',
        'Assemble each line with `assembleLine`. Skip lines that give `null`.',
        'At the first error, return `{ error, line }` with the line number counted from 1. Otherwise return `{ words }`, the words in order.',
      ],
      hint: 'Loop `i` over `text.split(\'\\n\')`. `const r = assembleLine(lines[i])`; `if (r === null) continue`; `if (r.error) return { error: r.error, line: i + 1 }`; else push `r.word`.',
      solution: `// assembleAll(text): every line of a program, in order.
// Stops at the first error and says which line it was on.
function assembleAll(text) {
  const lines = text.split('\\n')
  const words = []
  for (let i = 0; i < lines.length; i = i + 1) {
    const r = assembleLine(lines[i])
    if (r === null) continue // blank or comment
    if (r.error) return { error: r.error, line: i + 1 }
    words.push(r.word)
  }
  return { words }
}`,
    },
    checks: [
      { call: 'opcodeOf("STORE")', expect: 2, message: 'STORE is at position 2 of OPS.' },
      { call: 'opcodeOf("loadi")', expect: 7, message: 'Lower case works too.' },
      { call: 'opcodeOf("FLY")', expect: -1, message: 'No such instruction.' },
      { call: 'assembleLine("STORE 15")', expect: { word: 47 }, message: 'STORE is opcode 2 in the top four bits (2 × 16) plus address 15: word 47.' },
      { call: 'assembleLine("HALT")', expect: { word: 0 }, message: 'HALT is opcode 0 and needs no address: word 0.' },
      { call: 'assembleLine("   ; a comment")', expect: null, message: 'Nothing to assemble.' },
      { call: 'assembleLine("LOD 3")', expect: { error: 'no instruction called LOD' }, message: 'An unknown name must give { error: "no instruction called LOD" }, not a number.' },
      { call: 'assembleLine("ADD")', expect: { error: 'ADD needs a number' }, message: 'Missing argument.' },
      { call: 'assembleLine("JUMP 16")', expect: { error: '16 doesn\'t fit in 4 bits' }, message: 'Too big for 4 bits.' },
      { call: 'assembleAll("LOAD 13\\nADD 14\\n; then\\nSTORE 15\\nHALT")', expect: { words: [29, 62, 47, 0] }, message: 'Your addTwo program, from text.' },
      { call: 'assembleAll("LOAD 13\\n\\nFLY 2")', expect: { error: 'no instruction called FLY', line: 3 }, message: 'The error is on line 3.' },
    ],
    tryIt: ['assembleLine("JZ 9")', 'assembleAll("LOADI 5\\nSTORE 15\\nHALT")', 'assembleAll("LOADI 3\\nSTORE 99")'],
    quiz: [
      { q: 'Why is the opcode multiplied by 16?', options: ['16 is 2⁴: it moves the opcode four places left, into the top 4 bits', 'There are 16 instructions', 'Memory has 16 words', 'To make room for the sign'], answer: 0, why: 'Multiplying by 2 shifts bits one place left. Four doublings (× 16) leave the low 4 bits free for the argument.' },
      { q: 'Why does assembleAll stop at the first error?', options: ['A program with a wrong word in it would run wrongly; better to make the person fix it', 'Errors crash JavaScript', 'Only one error is possible', 'To save time'], answer: 0, why: 'A missing or guessed word shifts every address after it. There is no sensible program to give back.' },
      { q: 'Why count lines from 1 in the error, when the list starts at 0?', options: ['People and editors number lines from 1', 'JavaScript requires it', 'Line 0 is a comment', 'It is a mistake'], answer: 0, why: 'The message is for a person looking at the text, where the first line is line 1.' },
    ],
    limit: 'The countdown program jumps to addresses: JZ 7, JUMP 2. Add one instruction near the top and every one of those numbers is wrong. Could you write **names** for places, `JUMP loop`, and let the assembler work out the addresses?',
  },

  {
    id: 'fcu-3-3-labels', stage: STAGE, num: '3.3', minutes: 40,
    title: 'Names for places: labels and two passes',
    makes: 'A two-pass assembler with labels, a symbol table, and DATA words',
    walk: [
      {"say": "Writing `JUMP 2` means counting addresses by hand, and there is a worse problem.", "ask": {"kind": "choice", "prompt": "You add one instruction at the top of a program. What happens to a `JUMP 5` further down?", "options": ["It now jumps one word too early, because every word after the new line moved down one", "Nothing changes", "The assembler fixes it"], "answer": "It now jumps one word too early, because every word after the new line moved down one", "hint": "Where does the instruction that was at address 5 live now?", "why": "Everything after the new line moved to the next address, but 5 is still 5. Every jump has to be found and fixed by hand."}},
      {"say": "So let a line start with a name and a colon, `loop:`. That's a **label**: a name for the address of the word that line makes. `JUMP loop` uses the name, and the assembler fills in the number, wherever loop ends up.", "ask": {"kind": "choice", "prompt": "`JZ done` is near the top and `done:` is at the bottom. When the assembler first reaches the JZ line, does it know done's address?", "options": ["No, it hasn't reached done: yet", "Yes"], "answer": "No, it hasn't reached done: yet", "hint": "The assembler reads from top to bottom.", "why": "It hasn't seen done: yet, so it can't know its address."}},
      {"say": "The fix is to read the program **twice**. The first pass only counts: every line that makes a word takes the next address, and each label is written down with its address in a **symbol table**. The second pass assembles, looking names up in the table. Comments and blank lines make no word.", "ask": {"kind": "number", "prompt": "The lines are: `start: LOADI 5`, `; note`, `loop: LOAD 15`, `JUMP loop`. What address does loop get?", "answer": 1, "hint": "Count only lines that make a word, from 0.", "why": "start: LOADI 5 is word 0, the comment makes no word, so loop: LOAD 15 is word 1."}},
      {"say": "Programs need numbers to work with too. `one: DATA 1` puts the plain number 1 into memory at that line's address. The processor can't tell DATA from instructions, so the program must never let pc reach it.", "ask": {"kind": "number", "prompt": "A program has 3 instructions, 2 DATA lines, 2 comments and a blank line. How many words of memory does it take?", "answer": 5, "hint": "Instructions and DATA lines take a word each; the rest take none.", "why": "3 + 2 = 5 words. The machine has 16, so this fits."}},
      {"say": "Below you write the label reader, the first pass that builds the symbol table, and the second pass that assembles with it."},
    ],
    board: [
      `Let a line start with a name and a colon, \`loop:\`. That's a **label**: a name for the address of the word that line makes. Then \`JUMP loop\` can use the name, and the assembler fills in the number.

There's a catch. \`JZ done\` near the top refers to a label further down. When the assembler reaches that line, it hasn't seen \`done:\` yet, so it can't know its address. The fix is to read the program **twice**. The first pass only counts: every line that makes a word takes the next address, and each label is written down with its address in a **symbol table**. The second pass assembles, looking names up in the table.`,
      `Programs need numbers to work on, too. A line \`one: DATA 1\` puts the plain number 1 into memory at that address, so instructions can \`SUB one\`. The processor can't tell DATA words from instructions (lesson 2.8): the program is written so pc never reaches them.

A word count: every instruction and every DATA line takes one word, and there are 16. Labels and comments take none.`,
    ],
    play: { widget: 'asm', say: 'Write a program with labels. The two passes run beside it: step through pass 1 building the symbol table, then pass 2 turning each line into a word. Run the result on the processor.' },
    predict: { q: 'Program: "loop: LOAD 15", "JZ done", "JUMP loop", "done: HALT". What does pass 1 write in the symbol table? What word does "JZ done" become?', a: 'Pass 1 counts addresses: LOAD is at 0 (labelled loop), JZ at 1, JUMP at 2, HALT at 3 (labelled done). Table: loop → 0, done → 3. Then "JZ done" is JZ 3: 6 × 16 + 3 = 99.' },
    pieces: [
      {
        note: '`word.endsWith(\':\')` checks the last character; `word.slice(0, -1)` is the word without its last character.',
        code: `// labelOf(word): "loop:" → "loop"; anything else → null.
function labelOf(word) {
  if (word.endsWith(':')) return word.slice(0, -1)
  return null
}

// symbols(text): pass 1. Count addresses without assembling:
// every line with an instruction or DATA takes the next
// address; a label names the address of its own line.
function symbols(text) {
  const table = {}
  let address = 0
  for (const line of text.split('\\n')) {
    let t = tokens(line)
    if (t.length > 0 && labelOf(t[0]) !== null) {
      table[labelOf(t[0])] = address
      t = t.slice(1) // the rest of the line, after the label
    }
    if (t.length > 0) address = address + 1
  }
  return table
}`,
      },
      {
        note: '`name in table` is true when `table` has the key `name`. DATA is not an instruction: its word is the number itself, 0 to 255.',
        code: `// argOf(text, table): an argument is a number, or a label's
// address from the symbol table; anything else is null.
function argOf(text, table) {
  const n = parseNumber(text)
  if (n !== null) return n
  if (text in table) return table[text]
  return null
}

// assembleWith(t, table): pass 2 for one line's tokens (label
// already removed) → { word } or { error }.
function assembleWith(t, table) {
  if (t[0].toUpperCase() === 'DATA') {
    const n = parseNumber(t[1] ?? '')
    if (n === null || n > 255) return { error: 'DATA needs 0 to 255' }
    return { word: n } // the number itself, not an instruction
  }
  const op = opcodeOf(t[0])
  if (op === -1) return { error: \`no instruction called \${t[0]}\` }
  if (op === 0) return { word: 0 }
  const arg = argOf(t[1] ?? '', table)
  if (arg === null) return { error: \`\${t[0]} needs a number or label\` }
  if (arg > 15) return { error: \`\${arg} doesn't fit in 4 bits\` }
  return { word: op * 16 + arg }
}

// toMemory(words): the words at addresses 0, 1, 2 ... and 0
// in the rest of the 16.
function toMemory(words) {
  const mem = Array(16).fill(0)
  words.forEach((word, i) => { mem[i] = word })
  return mem
}`,
      },
    ],
    flow: { id: 'twoPass', after: 1, say: 'Step through both passes on the countdown program: pass 1 fills the symbol table, pass 2 uses it.' },
    turn: {
      know: 'You have `symbols(text)` (pass 1), `labelOf`, `tokens` and `assembleWith(t, table)`. `t.slice(1)` drops the first token.',
      task: 'Put the passes together: the whole assembler.',
      needs: [
        'In **codes.js**, write `assemble(text)`. First `const table = symbols(text)`.',
        'Then for each line: take its tokens, drop a label if the first token is one, skip the line if nothing is left, and assemble the rest with `assembleWith(t, table)`.',
        'At the first error return `{ error, line }` (lines from 1); otherwise `{ words }`.',
      ],
      hint: 'Like assembleAll, with `let t = tokens(lines[i])`, then `if (t.length > 0 && labelOf(t[0]) !== null) t = t.slice(1)`, then `if (t.length === 0) continue`.',
      solution: `// assemble(text): the two-pass assembler. Pass 1 learns
// every label's address; pass 2 assembles each line.
function assemble(text) {
  const table = symbols(text)
  const lines = text.split('\\n')
  const words = []
  for (let i = 0; i < lines.length; i = i + 1) {
    let t = tokens(lines[i])
    if (t.length > 0 && labelOf(t[0]) !== null) t = t.slice(1)
    if (t.length === 0) continue // blank, comment or label only
    const r = assembleWith(t, table)
    if (r.error) return { error: r.error, line: i + 1 }
    words.push(r.word)
  }
  return { words }
}`,
    },
    checks: [
      { call: 'labelOf("loop:")', expect: 'loop', message: 'The name without its colon.' },
      { call: 'labelOf("LOAD")', expect: null, message: 'A word without a colon on the end is not a label: return null.' },
      { call: 'symbols("start: LOADI 5\\n; note\\nloop: LOAD 15\\nJUMP loop")', expect: { start: 0, loop: 1 }, message: 'The comment line takes no address.' },
      { call: 'argOf("loop", { loop: 2 })', expect: 2, message: 'A label\'s address.' },
      { call: 'argOf("nowhere", {})', expect: null, message: 'Not a number, not a label.' },
      { call: 'assembleWith(["JUMP", "loop"], { loop: 2 })', expect: { word: 82 }, message: 'The label loop stands for address 2, so JUMP loop is JUMP 2: word 82.' },
      { call: 'assembleWith(["DATA", "200"], {})', expect: { word: 200 }, message: 'DATA is the number itself.' },
      { call: 'toMemory([1, 2]).length', expect: 16, message: 'Always 16 words.' },
      { call: 'assemble("        LOADI 5\\n        STORE 15\\nloop:   LOAD 15\\n        JZ done\\n        SUB one\\n        STORE 15\\n        JUMP loop\\ndone:   HALT\\none:    DATA 1")', expect: { words: [117, 47, 31, 103, 72, 47, 82, 0, 1] }, message: 'The countdown, with labels: done is 7, one is 8.' },
      { call: 'assemble("JUMP nowhere")', expect: { error: 'JUMP needs a number or label', line: 1 }, message: 'An unknown label is an error.' },
    ],
    tryIt: ['symbols("a: LOADI 1\\nb: HALT\\nc: DATA 9")', 'assemble("x: DATA 3\\nLOAD x")', 'runCpu(toMemory(assemble("LOADI 7\\nSTORE 15\\nHALT").words), 10).mem[15]'],
    quiz: [
      { q: 'Why does the assembler need two passes?', options: ['A line can use a label defined further down, whose address isn\'t known until the whole program has been counted', 'To check for errors twice', 'Because there are two kinds of line', 'To make it faster'], answer: 0, why: 'JZ done comes before done:. Pass 1 counts every line first, so pass 2 knows every address.' },
      { q: 'Why does a label-only or comment line take no address?', options: ['It makes no word of memory', 'It is an error', 'Labels are stored in memory', 'It does take one'], answer: 0, why: 'Addresses belong to words. Only instructions and DATA make words.' },
      { q: 'How does the processor tell DATA 1 from LOAD 1 in memory?', options: ['It can\'t: DATA 1 is the word 1, which would run as HALT 1 if pc reached it', 'DATA words are marked', 'They are stored separately', 'The assembler tells it'], answer: 0, why: 'Memory only holds numbers. The program must be written so pc never lands on its data.' },
    ],
    limit: 'Text goes to numbers. Can numbers go back to text, so you can read a program you were only given as memory words? What would be lost on the way?',
  },

  {
    id: 'fcu-3-4-disassemble', stage: STAGE, num: '3.4', minutes: 30,
    title: 'Back from numbers: the disassembler',
    makes: 'A disassembler, and a round-trip test that it and the assembler agree',
    walk: [
      {"say": "Going the other way: given only memory, you can still read a program. Decode each word (2.8) and write out its name and argument. That's a **disassembler**, and debuggers do it all the time.", "ask": {"kind": "choice", "prompt": "What does the word 47 disassemble to?", "options": ["STORE 15", "LOAD 15", "DATA 47"], "answer": "STORE 15", "hint": "47 = 2 × 16 + 15.", "why": "Opcode 2 is STORE and the argument is 15."}},
      {"say": "Some words aren't instructions. Opcodes 8 to 15 have no name. The word 200 is 1100 1000: opcode 12.", "ask": {"kind": "choice", "prompt": "How should the disassembler write the word 200?", "options": ["DATA 200", "An error", "HALT"], "answer": "DATA 200", "hint": "What text would assemble back to exactly the word 200?", "why": "DATA 200 assembles back to the same word, so nothing is lost."}},
      {"say": "Some things never reach memory at all.", "ask": {"kind": "choice", "prompt": "A program said `JUMP loop`, with loop at address 2. What does the disassembler show?", "options": ["JUMP 2", "JUMP loop"], "answer": "JUMP 2", "hint": "Is the name loop stored anywhere in memory?", "why": "Only the number 2 reached memory. Labels and comments are gone, which is why programmers keep the source text."}},
      {"say": "How do you know the assembler and disassembler agree? Disassemble some words, assemble the text again, and check you get the same words back: a **round-trip test**.", "ask": {"kind": "number", "prompt": "How many words must you round-trip to have tested every possible 8-bit word?", "answer": 256, "hint": "How many patterns do 8 bits make?", "why": "2⁸ = 256. Try them all and you have checked every case, not just a few."}},
      {"say": "Below you write the disassembler, a numbered listing of memory, and the round-trip test."},
    ],
    board: [
      `Given only memory, you can still read a program: decode each word (lesson 2.8) and write out its name and argument. That's a **disassembler**. Debuggers do this all the time, showing the instructions a processor is about to run.

Some words have no instruction: opcodes 8 to 15 have no name, and a HALT with a non-zero argument is nothing the assembler ever makes. Write those as \`DATA\` with the plain number, which reassembles to the same word.`,
      `What can't come back: the **labels** and **comments**. They never reached memory. \`JUMP loop\` disassembles to \`JUMP 2\`. That's why programmers keep the source text.

How do you know the two directions agree? Disassemble some words, assemble the text again, and check you get the same words. That's a **round-trip test**, and it catches a mistake in either one. Try it on every word from 0 to 255, and you've checked them all.`,
    ],
    play: { widget: 'disasm', say: 'Edit memory words and see each one disassembled. Step through a word: split into its two halves, looked up, written out. Then run the round trip over every word there is.' },
    predict: { q: 'Disassemble the words 82, 200 and 5.', a: '82 is 0101 0010: JUMP 2. 200 is 1100 1000: opcode 12 has no name, so DATA 200. 5 is 0000 0101: HALT with argument 5, which the assembler never makes, so DATA 5.' },
    pieces: [
      {
        note: 'decodeWord (2.8) gives `{ op, arg }`, with `op` undefined for opcodes without a name.',
        code: `// disassemble(word): one word as a line of assembly. Words
// that aren't instructions the assembler makes come out as
// DATA, which assembles back to the same number.
function disassemble(word) {
  const { op, arg } = decodeWord(word)
  if (op === undefined) return \`DATA \${word}\` // no such opcode
  if (op === 'HALT') return word === 0 ? 'HALT' : \`DATA \${word}\`
  return \`\${op} \${arg}\`
}

// listing(mem): every word with its address, as text.
function listing(mem) {
  return mem.map((word, i) => \`\${i}: \${disassemble(word)}\`)
}`,
      },
    ],
    flow: { id: 'disassemble', after: 0, say: 'Step through `disassemble` for an instruction, a word with no opcode, and a HALT that isn\'t one.' },
    turn: {
      know: '`.join(\'\\n\')` joins a list of lines into one text. Two lists are equal when they have the same length and the same item at every position; `JSON.stringify(a) === JSON.stringify(b)` compares two lists of numbers that way.',
      task: 'Write the round-trip test: do the disassembler and the assembler agree on these words?',
      needs: [
        'In **codes.js**, write `roundTrip(words)`.',
        'Disassemble every word, join the lines into one text, and assemble it.',
        'Return `true` if the assembled words are exactly the words you started with, otherwise `false`.',
      ],
      hint: '`const text = words.map(disassemble).join(\'\\n\')`, `const back = assemble(text).words`, then compare with `JSON.stringify`.',
      solution: `// roundTrip(words): disassemble, assemble again: same words?
function roundTrip(words) {
  const text = words.map(disassemble).join('\\n')
  const back = assemble(text).words
  return JSON.stringify(back) === JSON.stringify(words)
}`,
    },
    checks: [
      { call: 'disassemble(47)', expect: 'STORE 15', message: '47 is 0010 1111: opcode 2 (STORE) and address 15, so "STORE 15".' },
      { call: 'disassemble(0)', expect: 'HALT', message: 'Word 0 is opcode 0 with nothing after it: "HALT".' },
      { call: 'disassemble(200)', expect: 'DATA 200', message: 'Opcode 12 has no name.' },
      { call: 'disassemble(5)', expect: 'DATA 5', message: 'HALT with an argument isn\'t made by the assembler.' },
      { call: 'listing([117, 0])', expect: ['0: LOADI 5', '1: HALT'], message: 'Address and text.' },
      { call: 'roundTrip([117, 47, 31, 103, 72, 47, 82, 0, 1])', expect: true, message: 'The countdown survives the round trip (without its labels).' },
      { call: 'roundTrip(Array.from({ length: 256 }, (_, w) => w))', expect: true, message: 'Every possible word comes back as itself.' },
    ],
    tryIt: ['listing(toMemory(assemble("loop: LOAD 15\\nJZ done\\nJUMP loop\\ndone: HALT").words))', 'disassemble(105)', 'roundTrip([255, 128, 15])'],
    quiz: [
      { q: 'Why does disassembly lose the labels?', options: ['Labels never reach memory: the assembler replaced them with addresses', 'The disassembler forgets them', 'Labels are stored in the top bits', 'It doesn\'t lose them'], answer: 0, why: 'Only words go into memory. "loop" became the number 2 in pass 2, and nothing records the name.' },
      { q: 'Why write unnamed opcodes as DATA rather than as an error?', options: ['DATA n assembles back to exactly n, so the memory can be reproduced', 'They are always data', 'Errors are not allowed', 'To hide them'], answer: 0, why: 'A disassembler shows what is there. DATA keeps the round trip exact.' },
      { q: 'What does testing every word from 0 to 255 prove?', options: ['That the two directions agree for every possible word: nothing is left untested', 'That programs run correctly', 'That the processor works', 'Nothing more than one word'], answer: 0, why: 'There are only 256 words. Trying all of them is a proof, like trying every case of a truth table (1.5).' },
    ],
    limit: 'You can write, assemble, read back and run programs. Time to write a real one in assembly: one that loops and decides. And to find what this processor **can\'t** do.',
  },

  {
    id: 'fcu-3-5-program', stage: STAGE, num: '3.5', minutes: 45,
    title: 'A program in assembly, and where this machine stops',
    makes: 'A multiplication program written in assembly, run on your processor',
    walk: [
      {"say": "Time for a real program. The processor has no multiply instruction.", "ask": {"kind": "choice", "prompt": "How else can you get 6 × 7?", "options": ["Add 6 to a total, seven times", "You can't without a multiply instruction", "Add 6 and 7"], "answer": "Add 6 to a total, seven times", "hint": "What does multiplying mean?", "why": "6 × 7 is 6 added seven times. Repetition does what the hardware can't."}},
      {"say": "The plan: keep a **count** that starts at 7 and a **result** that starts at 0. Then loop: if count is 0, stop; otherwise add 6 to result, take 1 from count, and go round again.", "ask": {"kind": "number", "prompt": "How many times does the loop add 6 before count reaches 0?", "answer": 7, "hint": "count goes 7, 6, 5, …", "why": "count goes from 7 down to 0, one step per round: 7 rounds, 7 sixes, 42."}},
      {"say": "In assembly the plan needs two kinds of jump.", "ask": {"kind": "choice", "prompt": "Which instructions do the decision and the going round?", "options": ["JZ to stop when count is 0, and JUMP back to go round", "JUMP for both", "LOAD and STORE"], "answer": "JZ to stop when count is 0, and JUMP back to go round", "hint": "One jump depends on a value; the other always happens.", "why": "JZ jumps out only when a is 0; JUMP always goes back to the top of the loop."}},
      {"say": "The machine has only one register, a, so every step goes through it.", "ask": {"kind": "choice", "prompt": "Which instructions add 6 (stored at x) to result?", "options": ["LOAD result, ADD x, STORE result", "ADD result, x", "STORE x, ADD result"], "answer": "LOAD result, ADD x, STORE result", "hint": "Bring result into a, add, then put it back.", "why": "a must hold result before ADD can add to it, and the sum must be stored back, or it is lost at the next LOAD."}},
      {"say": "When it works, notice what this machine can't do.", "ask": {"kind": "choice", "prompt": "Adding up a list needs \"LOAD the next word\" each time round. Why can't this machine do that?", "options": ["The address is fixed inside each instruction", "It has no ADD", "Lists don't fit in memory"], "answer": "The address is fixed inside each instruction", "hint": "What does LOAD 13 load, every time it runs?", "why": "LOAD 13 always loads word 13. There's no way to say \"the next one\". The bigger machine fixes that, and also lets code return to whoever called it."}},
      {"say": "Below you step through the plan as a flow chart, then write the multiply program in assembly and run it on your processor."},
    ],
    board: [
      `The processor has no multiply instruction. But multiplying 6 by 7 is adding 6, seven times. So: keep a **count** that starts at 7, and a **result** that starts at 0. Loop: if count is 0, stop; otherwise add 6 to result and take 1 from count, and go round again.

That plan is a **loop** with a **decision** at the top, and it's best drawn first as a flow chart (step through it below), then written in assembly, where the decision is a JZ and going round is a JUMP back.`,
      `With only one register, a, every step goes through it: to add 6 to result, LOAD result, ADD x, STORE result. To count down: LOAD count, SUB one, STORE count.

When it works, notice what you couldn't write. Adding up a **list** of numbers needs "LOAD the next word", but the address is fixed inside the instruction. And a piece of code used from two places can't **return** to whichever place called it: JUMP goes to a fixed address. Every processor since has a way round both. That's next.`,
    ],
    play: { widget: 'asmrun', say: 'A worked example is loaded: "triangle 5" adds 5 + 4 + 3 + 2 + 1 into word 15, with a loop and a decision. Read its listing, then run it on the processor and watch n go down and word 15 go up. Change the DATA line and run it again.' },
    predict: { q: 'Running "triangle 5", how many times does the instruction ADD n run? And JZ done? What ends up in word 15?', a: 'ADD runs 5 times, once per trip round the loop (n = 5, 4, 3, 2, 1). JZ runs 6 times: once at the top of each of the 5 trips, and once more when n has reached 0 and it jumps out. Word 15 ends at 15.' },
    pieces: [
      {
        note: 'A helper so programs can be run straight from text. If the text doesn\'t assemble, its error comes back instead.',
        code: `// runText(text, limit): assemble a program and run it on the
// processor (lesson 2.8). Gives the error if it doesn't
// assemble.
function runText(text, limit) {
  const result = assemble(text)
  if (result.error) return result
  return runCpu(toMemory(result.words), limit)
}`,
      },
    ],
    flow: { id: 'multiply', after: 0, say: 'The multiply program as a flow chart, before it is written in assembly. Step through 3 × 2.' },
    turn: {
      know: 'A template string can span lines and hold values: `` `count: DATA ${y}` `` with y = 7 is `"count: DATA 7"`. The result goes in word 15, which starts at 0, so `LOAD 15` and `STORE 15` read and write it. Your program, with its data, must fit in words 0 to 14.',
      task: 'Write the program that multiplies, in assembly.',
      needs: [
        'In **codes.js**, write `multiplyText(x, y)`, returning the program as text.',
        'Loop at the top: `LOAD count`, `JZ done`. Otherwise: add x into word 15 (`LOAD 15`, `ADD x`, `STORE 15`), take one from count (`LOAD count`, `SUB one`, `STORE count`), `JUMP` back.',
        'After the loop: `done: HALT`. Then the data: `count: DATA y`, `x: DATA x`, `one: DATA 1`.',
      ],
      hint: 'Thirteen lines: the nine loop instructions (with `loop:` on the first), `done: HALT`, and three DATA lines. Build it as one template string with a line break after each line.',
      solution: `// multiplyText(x, y): x × y by adding x, y times. The result
// builds up in word 15.
function multiplyText(x, y) {
  return \`loop:  LOAD count   ; how many adds are left?
       JZ done      ; none: finished
       LOAD 15      ; result so far
       ADD x
       STORE 15     ; result = result + x
       LOAD count
       SUB one
       STORE count  ; one fewer to go
       JUMP loop
done:  HALT
count: DATA \${y}
x:     DATA \${x}
one:   DATA 1\`
}`,
    },
    checks: [
      { call: 'runText("LOADI 9\\nSTORE 15\\nHALT", 10).mem[15]', expect: 9, message: 'runText assembles and runs.' },
      { call: 'runText("FLY 3", 10)', expect: { error: 'no instruction called FLY', line: 1 }, message: 'An assembly error comes back as it is.' },
      { call: 'assemble(multiplyText(6, 7)).words.length', expect: 13, message: 'Nine loop instructions, HALT, and three DATA words.' },
      { call: 'runText(multiplyText(6, 7), 500).mem[15]', expect: 42, message: 'After running, address 15 should hold 6 × 7 = 42.' },
      { call: 'runText(multiplyText(13, 1), 500).mem[15]', expect: 13, message: 'Once round the loop.' },
      { call: 'runText(multiplyText(9, 0), 500).mem[15]', expect: 0, message: 'Count 0: straight to HALT.' },
      { call: 'runText(multiplyText(6, 7), 500).steps', expect: 66, message: '7 trips of 9 instructions, then LOAD, JZ and HALT: 63 + 3.' },
    ],
    tryIt: ['runText(multiplyText(12, 12), 1000)', 'listing(toMemory(assemble(multiplyText(2, 3)).words))', 'runText(multiplyText(20, 20), 1000).mem[15]'],
    quiz: [
      { q: 'Why does every step of the loop go through a?', options: ['ADD, SUB and STORE all work on a: it is the only register', 'a is faster', 'Memory words can only be added to while the clock is low', 'It doesn\'t'], answer: 0, why: 'This processor\'s instructions all read or write a. Everything else is in memory and must pass through it.' },
      { q: 'Why can\'t this processor add up a list of numbers stored one after another?', options: ['Each instruction\'s address is fixed in the word; there is no way to say "the next word" from a register', 'It can\'t add', 'Memory is too small', 'It has no loop'], answer: 0, why: 'LOAD 10 always loads word 10. Walking a list needs an address that comes from a register and can be counted up.' },
      { q: 'Why can\'t a piece of code be shared by two callers here?', options: ['JUMP goes to a fixed address, so the shared code can\'t know where to go back to', 'There is no JUMP', 'Code can\'t be shared in memory', 'It can'], answer: 0, why: 'Returning needs the address of whoever called, saved somewhere and jumped to later: a jump to an address held in a register or memory.' },
    ],
    limit: 'Two walls: an address can\'t come from a register, and code can\'t return to whoever called it. Both need the machine itself to change: an address register, and a **stack** for return addresses. That opens the next part of the course.',
  },
]
