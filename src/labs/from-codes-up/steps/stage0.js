// Stage 0: Codes. Before any circuit, the problem every later stage builds on: a meaning has to
// travel as a signal, and the signal has to be short. Six lessons, from one lamp in the dark to a
// relay that sends a message further than one battery can.
//
// A lesson: board (whiteboard notes that open it), play (its widget), predict, pieces (code the
// learner types, in order, into codes.js: the comments carry the reasoning), flow (a fixed flow chart
// to step through), turn (a small task that uses only what came before, with a solution), checks,
// tryIt, quiz (every answer says why) and limit (what this lesson's build can't do: the next question).

const STAGE = 'Stage 0 · Codes'

export const stage0 = [
  {
    id: 'fcu-0-1-lamp', stage: STAGE, num: '0.1', minutes: 25,
    title: 'One lamp, a dark valley: how do you send a letter?',
    makes: 'Every on/off pattern of a given length, and a code that gives each letter one',
    walk: [
      { say: `It's night. Your friend lives across a dark valley, and each of you has a lamp. You want to send a message, say **HI**. The lamp can do exactly one thing: be on or be off. Nothing else crosses the valley. How can on and off carry letters?` },
      { say: `The first idea almost everyone has is to **count**. One flash for A, two for B, three for C, and so on down the alphabet. Your friend counts the flashes and knows the letter.`,
        ask: { kind: 'number', prompt: 'How many flashes does Z take?', answer: 26, hint: 'Z is the 26th letter.', why: 'Z is letter 26, so 26 flashes. The letters at the end of the alphabet are slow to send.' } },
      { say: `Now a whole word. H is the 8th letter, E the 5th, L the 12th, O the 15th.`,
        ask: { kind: 'number', prompt: 'How many flashes does HELLO take in all?', answer: 52, hint: 'H + E + L + L + O = 8 + 5 + 12 + 12 + 15.', why: '8 + 5 + 12 + 12 + 15 = 52 flashes, for five letters.' } },
      { say: `There is a worse problem than speed. Your friend sees 8 flashes and then, straight away, 5 more.`,
        ask: { kind: 'choice', prompt: 'What did you send?', options: ['HE', 'M (13 flashes)', 'There is no way to tell'], answer: 'There is no way to tell', hint: '8 then 5 is 13 flashes in a row. Which letters could 13 flashes in a row be?', why: '13 flashes in a row could be M, or H then E, or A then L, or many other splits. Counting only works if you leave a gap after every letter, so the gaps are part of the message too, and they cost time.' } },
      { say: `Why is counting so slow? Because one flash only ever says one thing: "one more". The 26th letter needs 26 of them.

Here is the better idea. Cut time into equal moments, called **slots**, say one second each. In every slot the lamp is either on or off. Now it isn't the number of flashes that means something, it's the **pattern**: which slots were on and which were off. On-off and off-on are different messages, though both have one flash.` },
      { say: `Try it with two slots. Write on as 1 and off as 0. The first slot can be 0 or 1, and so can the second.`,
        ask: { kind: 'number', prompt: 'How many different patterns do 2 slots give?', answer: 4, hint: 'List them: 00, 01, ...', why: '00, 01, 10, 11: four patterns.' } },
      { say: `Add a third slot. Every 2-slot pattern you just listed can now be followed by a 0 or by a 1.`,
        ask: { kind: 'number', prompt: 'How many patterns do 3 slots give?', answer: 8, hint: 'Each of the 4 patterns can end in 0 or in 1.', why: 'Each of the 4 two-slot patterns continues two ways: 4 × 2 = 8 (000, 001, 010, 011, 100, 101, 110, 111).' } },
      { say: `Look at what one more slot did.`,
        ask: { kind: 'choice', prompt: 'What does adding one slot do to the number of patterns?', options: ['It adds 2', 'It doubles it', 'It adds 1'], answer: 'It doubles it', hint: '1 slot: 2. 2 slots: 4. 3 slots: 8.', why: 'Every pattern you already had can be followed by 0 or by 1, so there are twice as many: 2, 4, 8, 16, 32 ...' } },
      { say: `Keep doubling: 1 slot gives 2 patterns, 2 give 4, 3 give 8, 4 give 16, 5 give 32.`,
        ask: { kind: 'number', prompt: 'What is the fewest slots that give each of the 26 letters its own pattern?', answer: 5, hint: 'Which is the first number in 2, 4, 8, 16, 32 ... that is at least 26?', why: '4 slots give only 16 patterns, too few for 26 letters. 5 slots give 32, enough with 6 to spare.' } },
      { say: `So every letter is 5 slots long. That fixes the second problem too: your friend just counts off 5 slots at a time. No gaps are needed, because every letter ends exactly 5 slots after it began.`,
        ask: { kind: 'number', prompt: 'How many slots does HELLO take now?', answer: 25, hint: '5 letters, 5 slots each.', why: '5 × 5 = 25 slots, against 52 flashes plus the gaps that counting needed, and the receiver can never confuse where a letter ends.' } },
      { say: `One thing is still missing. Your friend sees 00111 and needs to know it means H. So before any message is sent, you both write down the same list: which pattern stands for which letter. That agreed list is called a **code**. Without it, the flashes are just light.

Everything below builds this: every pattern of n slots, the fewest slots for any number of symbols, and a code that gives each symbol a pattern.` },
    ],
    board: [
      `Counting flashes fails twice: it is slow (Z takes 26) and, without gaps, nobody can tell where one letter ends. Instead, cut time into equal **slots**, each on or off, so that the **pattern** carries the meaning. Each extra slot **doubles** the number of patterns: 2, 4, 8, 16, 32, so 26 letters need 5 slots. Every letter the same length means the receiver counts off 5 slots at a time, with no gaps.

The list, agreed in advance, of which pattern means which letter is a **code**. Both ends need the same list.`,
    ],
    play: { widget: 'lamp', say: 'Change the number of slots and watch how many patterns there are. Type a word and send it: the lamp flashes each letter\'s pattern, one slot at a time.' },
    predict: { q: 'Your friend sees 25 slots of HELLO in a row, with no gaps. How do they know where each letter starts? And what would go wrong if one letter had 4 slots and the rest 5?', a: 'They count off 5 slots at a time: every letter is the same length, so the boundaries are fixed in advance. Mix in a 4-slot letter and every boundary after it lands one slot early, so the rest of the message is read wrong. Fixed length is what makes gaps unnecessary, and the next lesson asks what giving it up could buy.' },
    pieces: [
      {
        note: 'Write the patterns as text: `"1"` for on, `"0"` for off. So `"101"` is on, off, on. Text is easy to print and compare, and you can read it at a glance.',
        code: `// patterns(n): every on/off pattern n slots long, as text:
// "1" for lamp on, "0" for lamp off.
// The idea: one more slot doubles the list. Every pattern we
// already have can be followed by "0" or by "1", so a list
// of k patterns becomes 2 × k patterns.
function patterns(n) {
  // Zero slots: exactly one pattern, "send nothing", which
  // is the empty text ''. Starting from [''] and not from []
  // is what makes the doubling work: [] doubled is still [].
  let list = ['']
  for (let slot = 0; slot < n; slot = slot + 1) {
    const next = []
    for (const p of list) {
      next.push(p + '0') // the old pattern, then lamp off
      next.push(p + '1') // the old pattern, then lamp on
    }
    list = next // twice as long as before
  }
  return list
}`,
      },
      {
        note: 'Now the question itself: the fewest slots for a number of symbols. No need to build the lists. The count doubles each slot, so keep doubling until there are enough.',
        code: `// slotsNeeded(count): the fewest slots that give at least
// count different patterns. 0 slots give 1 pattern, and
// every slot doubles that: 1, 2, 4, 8, 16, 32 ...
function slotsNeeded(count) {
  let slots = 0
  let available = 1 // patterns(0) has one pattern
  // Not enough patterns yet? Add a slot, and double.
  while (available < count) {
    slots = slots + 1
    available = available * 2
  }
  return slots
}`,
      },
    ],
    flow: { id: 'patterns', after: 0, say: 'Step through `patterns(n)`. The chart never moves: the block that runs lights up, and the values change only in the panel beside it.' },
    turn: {
      know: 'A string can be read one character at a time by position: `"ABC"[0]` is `"A"`, and `"ABC".length` is 3. An object gets a new key by assignment: `code["A"] = "00"`.',
      task: 'Write the function that makes the code itself: give each symbol in a string its own pattern, in order.',
      needs: [
        'In **codes.js**, write a function `makeCode(symbols)`. `symbols` is a string such as `"ABC"`.',
        'Get the patterns from `patterns(...)`, using `slotsNeeded(symbols.length)` slots.',
        'Return an object whose keys are the symbols and whose values are the patterns, in order: the first symbol gets the first pattern.',
      ],
      hint: 'Get the list once: `const all = patterns(slotsNeeded(symbols.length))`. Then loop `i` from 0 while `i < symbols.length`, and set `code[symbols[i]] = all[i]`.',
      solution: `// makeCode(symbols): give each symbol its own pattern, in
// order. The patterns are all the same length: the fewest
// slots that give every symbol one.
function makeCode(symbols) {
  const all = patterns(slotsNeeded(symbols.length))
  const code = {}
  for (let i = 0; i < symbols.length; i = i + 1) {
    code[symbols[i]] = all[i]
  }
  return code
}`,
    },
    checks: [
      { call: 'patterns(0)', expect: [''], message: 'Zero slots give one pattern: the empty text. Start the list as [\'\'].' },
      { call: 'patterns(1)', expect: ['0', '1'], message: 'One slot: off, then on.' },
      { call: 'patterns(2)', expect: ['00', '01', '10', '11'], message: 'Each pattern of 1 slot followed by "0", then by "1".' },
      { call: 'patterns(5).length', expect: 32, message: 'Five doublings of 1: 2, 4, 8, 16, 32.' },
      { call: 'slotsNeeded(26)', expect: 5, message: '4 slots give 16, too few for 26. 5 give 32.' },
      { call: 'slotsNeeded(1)', expect: 0, message: 'One symbol needs no slots: there is nothing to tell apart.' },
      { call: 'slotsNeeded(32)', expect: 5, message: '32 patterns fit exactly in 5 slots.' },
      { call: 'slotsNeeded(33)', expect: 6, message: 'One more than 32 needs another slot.' },
      { call: 'makeCode("ABC")', expect: { A: '00', B: '01', C: '10' }, message: 'Three symbols need 2 slots; they take the first three patterns.' },
      { call: 'makeCode("AB")', expect: { A: '0', B: '1' }, message: 'Two symbols need one slot.' },
    ],
    tryIt: ['patterns(3)', 'slotsNeeded(26)', 'makeCode("ABCDE")', 'slotsNeeded(26 + 10)'],
    quiz: [
      { q: 'Why does patterns start with [\'\'] and not with []?', options: ['Doubling [] gives [] forever; [\'\'] is the one pattern of zero slots', 'JavaScript needs a non-empty list', 'So the first pattern is "0"', 'It makes the code faster'], answer: 0, why: 'Each slot makes two new patterns from each old one. From no patterns you get no patterns. Zero slots really do have one pattern, "nothing sent", and that is the empty text.' },
      { q: '26 letters and 10 digits: how many slots?', options: ['6', '5', '36', '7'], answer: 0, why: '36 symbols. 5 slots give 32, too few; 6 give 64. slotsNeeded(36) is 6.' },
      { q: 'What does one more slot do to the number of patterns?', options: ['Doubles it', 'Adds 2', 'Adds 1', 'Squares it'], answer: 0, why: 'Every existing pattern continues with 0 or with 1: twice as many.' },
    ],
    limit: 'Every letter costs 5 slots, even **E**, the most common letter in English, and even **Z**, which you might send once a month. Could the letters you send most often cost less?',
  },

  {
    id: 'fcu-0-2-morse', stage: STAGE, num: '0.2', minutes: 30,
    title: 'Why is E one dot and Q four signals?',
    makes: 'A Morse encoder and decoder',
    walk: [
      {"say": "Last lesson every letter cost 5 slots, the common ones and the rare ones alike. Telegraph operators sent messages by hand all day, so every signal they didn't have to send was time saved. Are some letters really sent far more than others? Count."},
      {"say": "Here are three English words: **THE TREE HERE**. That is 11 letters.", "ask": {"kind": "number", "prompt": "How many of those 11 letters are E?", "answer": 5, "hint": "THE has one, TREE has two, HERE has two.", "why": "5 of 11. In ordinary English, about one letter in eight is E, while Z turns up about once in a thousand letters."}},
      {"say": "With the 5-slot code, E costs as much as Z. Suppose instead E cost just 1 signal.", "ask": {"kind": "number", "prompt": "A message has 100 E's in it. How many signals does a 1-signal E save, compared with 5 slots each?", "answer": 400, "hint": "Each E saves 5 − 1 signals.", "why": "4 saved per E, 100 times: 400. Shortening the letter you send most saves the most."}},
      {"say": "Morse code does exactly this, with two kinds of signal: a short one, the **dot**, and a long one, the **dash**. E is a single dot. T, the next most common, is a single dash. A rare letter like Q gets four signals: dash dash dot dash.", "ask": {"kind": "number", "prompt": "How many letters can be made with exactly one signal?", "answer": 2, "hint": "The one signal is either a dot or a dash.", "why": "Dot or dash: 2 letters, and Morse gives them to E and T, the two most common."}},
      {"say": "Two signals: each one-signal code can be followed by a dot or a dash, the same doubling as the lamp's slots.", "ask": {"kind": "number", "prompt": "How many codes have 1, 2, 3 or 4 signals, all together?", "answer": 30, "hint": "Exactly 1 signal: 2. Exactly 2: 4. Exactly 3: 8. Exactly 4: 16. Add them.", "why": "2 + 4 + 8 + 16 = 30, enough for 26 letters. So no Morse letter needs more than 4 signals, and most common letters need only 1 or 2."}},
      {"say": "But letters of different lengths bring back a problem you've met. I is two dots, `..`, and E is one dot.", "ask": {"kind": "choice", "prompt": "You receive two dots with no pause between them. What was sent?", "options": ["I", "EE", "There is no way to tell"], "answer": "There is no way to tell", "hint": "Could two E's in a row look the same as one I?", "why": "Two dots could be I, or E then E. It's the counting problem from lesson 0.1 again: when letters have different lengths, the receiver can't tell where one ends."}},
      {"say": "So Morse puts a **gap** after every letter: a short pause between letters, a longer one between words. In text we'll write a dot as `.`, a dash as `-`, one space between letters and ` / ` between words. `.. .-` is I then A.", "ask": {"kind": "choice", "prompt": "What does `.. / .-` say?", "options": ["IA", "I A", "EEA"], "answer": "I A", "hint": "The slash is the longer pause: the end of a word.", "why": "`..` is I, the slash ends the word, `.-` is A: \"I A\". The gaps are part of the message, and they cost time."}},
      {"say": "Morse is still a code: an agreed table of which dots and dashes mean which letter. What's new is the idea that **the most common letters get the shortest codes**, paid for with gaps.\n\nBelow you type the table, then an encoder (letters to signals) and a decoder (signals back to letters)."},
    ],
    board: [
      `Telegraph operators keyed messages by hand, all day, and every signal cost time. So the code gave the **shortest patterns to the letters used most**. E is one short signal (a **dot**). T is one long one (a **dash**). Q, which hardly appears, is four.

It's the same reason you call your friend Alexandra "Al" but never shorten the name of someone you mention once a year.`,
      `Morse has two signals, short and long, but the letters have **different lengths**. That makes one new problem. When a run of signals arrives, where does one letter end and the next begin? Morse answers it with a **gap**: a pause between letters, and a longer pause between words.

In text we'll write a dot as \`.\`, a dash as \`-\`, a letter gap as one space, and a word gap as \` / \`.`,
    ],
    play: { widget: 'morse', say: 'Hold the key (or Space): a quick tap is a dot, a longer press a dash. Pause, and the letter is decoded. The tree lights the path your signals take: a dot goes left, a dash goes right.' },
    predict: { q: 'In the tree, E is one step left and T one step right. Why do the most common letters sit nearest the top?', a: 'Each level down costs one more signal. The top levels hold the shortest codes, so the code puts the letters sent most often there: E and T, then A, I, N, M.' },
    pieces: [
      {
        note: 'The table is **data**: each key is a letter, each value its signals. Type all of it. Saying each code aloud as you type ("A, dot dash") is how operators learned them, and the decoder you build next is only as right as this table.',
        code: `// MORSE: the agreed table, letter → dots and dashes.
// The most common letters got the shortest codes.
const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.',
  F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---',
  P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--',
  Z: '--..',
}`,
      },
      {
        note: '`for (const ch of text)` visits the characters of a string one at a time, the way it visits the items of a list.',
        code: `// encode(text): each letter's signals, a space between
// letters and " / " between words.
function encode(text) {
  const groups = []
  for (const ch of text.toUpperCase()) {
    if (ch === ' ') groups.push('/') // a word gap
    else if (MORSE[ch]) groups.push(MORSE[ch])
    // Anything else (digits, commas) isn't in our table:
    // leave it out rather than send something wrong.
  }
  // join(' ') puts one space between the groups.
  return groups.join(' ')
}`,
      },
      {
        note: 'To decode we need the table the other way round: signals → letter. We **build** it from `MORSE` rather than typing a second table, so the two can never disagree.',
        code: `// LETTER: MORSE turned round, signals → letter.
// for...in visits the keys of an object: 'A', 'B', ...
const LETTER = {}
for (const letter in MORSE) LETTER[MORSE[letter]] = letter

// decode(code): text back from signals.
function decode(code) {
  let text = ''
  for (const group of code.trim().split(' ')) {
    if (group === '') continue // two spaces in a row
    if (group === '/') text = text + ' '
    // ?? '?': a group not in the table becomes '?', so a
    // mistake shows up instead of silently vanishing.
    else text = text + (LETTER[group] ?? '?')
  }
  return text
}`,
      },
    ],
    flow: { id: 'decode', after: 2, say: 'Step through `decode`: each group is checked against two questions, in a fixed order. Orange is a question; red is a group the table doesn\'t know.' },
    turn: {
      know: 'Two conditions joined by `||` (or) are true when either one is: `ch === "." || ch === "-"`.',
      task: 'How many signals does a message take? Count them.',
      needs: [
        'In **codes.js**, write `signalCount(text)`.',
        'Encode the text with `encode`, then count the characters that are a dot or a dash. Spaces and slashes are gaps, not signals.',
        'Return the count, a number.',
      ],
      hint: 'Start `let count = 0`, loop `for (const ch of encode(text))`, and add 1 when `ch === "." || ch === "-"`.',
      solution: `// signalCount(text): how many dots and dashes a message
// takes. Gaps (spaces and slashes) aren't signals.
function signalCount(text) {
  let count = 0
  for (const ch of encode(text)) {
    if (ch === '.' || ch === '-') count = count + 1
  }
  return count
}`,
    },
    checks: [
      { call: 'encode("SOS")', expect: '... --- ...', message: 'S is ..., O is ---, with one space between letters.' },
      { call: 'encode("Hi you")', expect: '.... .. / -.-- --- ..-', message: 'Lower case is upper-cased first; the space between words becomes /.' },
      { call: 'encode("A1")', expect: '.-', message: 'Characters not in the table are left out.' },
      { call: 'decode("... --- ...")', expect: 'SOS', message: 'Split on spaces and look each group up in LETTER.' },
      { call: 'decode(".... ..  / -.--")', expect: 'HI Y', message: 'Two spaces in a row make an empty group: skip it. / is a space.' },
      { call: 'decode("..--")', expect: '?', message: 'A group that isn\'t in the table becomes ?.' },
      { call: 'decode(encode("TELEGRAPH"))', expect: 'TELEGRAPH', message: 'Decoding what you encoded gives the text back.' },
      { call: 'signalCount("E")', expect: 1, message: 'E is a single dot, so it takes 1 signal.' },
      { call: 'signalCount("SOS")', expect: 9, message: 'Three, three and three.' },
      { call: 'signalCount("A B")', expect: 6, message: 'A is 2 signals, B is 4; the word gap is not a signal.' },
    ],
    tryIt: ['encode("hello world")', 'decode("-- --- .-. ... .")', 'signalCount("E")', 'signalCount("Q")'],
    quiz: [
      { q: 'Why does decode build LETTER from MORSE instead of typing a second table?', options: ['So the two tables can never disagree', 'It runs faster', 'JavaScript can\'t store two tables', 'To save memory'], answer: 0, why: 'A typo in a hand-made second table would encode one way and decode another. Built from MORSE, LETTER is MORSE turned round, by construction.' },
      { q: 'Without the gaps, ".." could be I. What else could it be?', options: ['E then E', 'Nothing else', 'T', 'A'], answer: 0, why: 'E is a single dot, so two dots could be EE. The receiver needs the gap to know where a letter ends.' },
      { q: 'Why does decode turn an unknown group into ? rather than skip it?', options: ['So a mistake is visible', 'Because ? is in the table', 'Skipping would crash', 'To keep the length'], answer: 0, why: 'A wrong signal that silently vanished would make a message that looks fine and isn\'t. The ? shows exactly where the problem was.' },
    ],
    limit: 'Morse letters are different lengths, so the receiver can\'t tell where one ends without a **gap**. Braille took the other road: every letter is the same size. What does a fixed size buy?',
  },

  {
    id: 'fcu-0-3-braille', stage: STAGE, num: '0.3', minutes: 30,
    title: 'What if every letter takes the same space?',
    makes: 'A Braille translator, and each cell as a number',
    walk: [
      {"say": "Morse is sent over time: one signal after another. **Braille** is read with a fingertip, from raised dots on paper. Each letter is one **cell**: six dot positions in two columns of three, and each dot is either raised or flat.", "ask": {"kind": "number", "prompt": "How many different cells can six dots make?", "answer": 64, "hint": "Each dot is raised or flat, like a slot that is on or off. Each one doubles the count.", "why": "2 × 2 × 2 × 2 × 2 × 2 = 64, the same doubling as the lamp's slots: plenty for 26 letters."}},
      {"say": "Every letter is exactly one cell, whatever letter it is.", "ask": {"kind": "choice", "prompt": "Does a Braille reader need a gap inside a word to tell where one letter ends?", "options": ["Yes, the same as Morse", "No: every letter is exactly one cell"], "answer": "No: every letter is exactly one cell", "hint": "Think of the 5-slot lamp code: did it need gaps?", "why": "Every letter has the same size, so the next letter always starts at the next cell. That is the lamp code's trick, done in space instead of time."}},
      {"say": "The dots are numbered 1, 2, 3 down the left column and 4, 5, 6 down the right. Braille's letters aren't an arbitrary list: there is a **rule**. The first ten letters, a to j, use only dots 1, 2, 4 and 5, the top two rows. **a** is dot 1, **b** is dots 1 and 2, **c** is dots 1 and 4. The next ten, k to t, are the first ten with **dot 3 added**.", "ask": {"kind": "choice", "prompt": "a is dot 1. Which dots make k?", "options": ["1 and 3", "1 and 2", "3 only"], "answer": "1 and 3", "hint": "k is the 11th letter: the 1st letter, a, plus dot 3.", "why": "k is a with dot 3 added: dots 1 and 3."}},
      {"say": "The same rule works all the way down the second ten.", "ask": {"kind": "choice", "prompt": "b is dots 1 and 2. Which dots make l?", "options": ["1, 2 and 3", "1 and 3", "2 and 3"], "answer": "1, 2 and 3", "hint": "l is the 12th letter, so it comes from the 2nd letter, b.", "why": "l is b plus dot 3: dots 1, 2 and 3."}},
      {"say": "The last letters, u, v, x, y and z, are a to e with **dots 3 and 6** added. (w breaks the rule: French had no w when Louis Braille made the code, so it was fitted in later.)", "ask": {"kind": "choice", "prompt": "Which dots make u?", "options": ["1, 3 and 6", "1 and 6", "3 and 6"], "answer": "1, 3 and 6", "hint": "u comes from a, which is dot 1.", "why": "u is a plus dots 3 and 6: 1, 3 and 6. Ten written-out letters and two rules give you 25 letters."}},
      {"say": "A computer needs a single number for each cell. Give each dot a value, doubling as you go: dot 1 is worth 1, dot 2 is worth 2, dot 3 is 4, dot 4 is 8, dot 5 is 16, dot 6 is 32. A cell's number is the sum of its raised dots' values.", "ask": {"kind": "number", "prompt": "What number is k (dots 1 and 3)?", "answer": 5, "hint": "Dot 1 is worth 1, dot 3 is worth 4.", "why": "1 + 4 = 5."}},
      {"say": "The empty cell, no dots raised, is 0.", "ask": {"kind": "number", "prompt": "What number is the cell with all six dots raised?", "answer": 63, "hint": "1 + 2 + 4 + 8 + 16 + 32.", "why": "63. So the cells are numbered 0 to 63: 64 numbers for 64 cells, and no two cells share a number, because each dot adds a value that the smaller dots together can't make."}},
      {"say": "Below, you write a to j as data and **build** the other letters from the rules, then turn each cell into its number, and that number into the Braille character a computer can show."},
    ],
    board: [
      `Braille is read with a fingertip. Every letter is one **cell**: six dot positions, two columns of three, each dot **raised or flat**. Your finger always knows where a letter starts, because every letter is exactly one cell. No gaps are needed inside a word.

The dots are numbered 1, 2, 3 down the left column and 4, 5, 6 down the right.`,
      `Six dots, each on or off: that's \`patterns(6)\` from lesson 0.1, so **64** possible cells. And Braille isn't an arbitrary list: it has a **rule**. The first ten letters use only the top two rows. The next ten are the same ten **plus dot 3**. The last five add **dots 3 and 6**. (W is the exception: French had no W when Braille was invented, so it was added later and breaks the pattern.)`,
    ],
    play: { widget: 'braille', say: 'Click dots to raise them. Each dot is worth a number (1, 2, 4, 8, 16, 32); the cell is their sum. Type text to see it in Braille.' },
    predict: { q: 'A is dot 1. K is A plus dot 3. What is U?', a: 'U starts the third row: A plus dots 3 and 6, so dots 1, 3 and 6.' },
    pieces: [
      {
        note: 'The first ten letters are written out; every other letter is **built** from them by the rule. Ten rows of data plus three rules replace 26 rows: the rule is a kind of compression.',
        code: `// The first ten letters use only dots 1, 2, 4 and 5 (the
// top two rows). Each is the list of its raised dots.
const BRAILLE_AJ = [
  [1], [1, 2], [1, 4], [1, 4, 5], [1, 5], // a b c d e
  [1, 2, 4], [1, 2, 4, 5], [1, 2, 5], [2, 4], [2, 4, 5], // f-j
]

// brailleDots(letter): the raised dots of one letter, in
// order. Not a letter: an empty cell, [].
function brailleDots(letter) {
  const l = letter.toLowerCase()
  // indexOf: the letter's position, 0 for a ... 25 for z,
  // or -1 when it isn't in the string at all.
  const i = 'abcdefghijklmnopqrstuvwxyz'.indexOf(l)
  if (i < 0) return []
  if (l === 'w') return [2, 4, 5, 6] // added later; no rule
  if (i < 10) return BRAILLE_AJ[i]
  // [...list, 3] is a new list: list's items, then 3.
  // sort() puts the dots in order (it compares them as text,
  // which is right for the digits 1 to 6).
  if (i < 20) return [...BRAILLE_AJ[i - 10], 3].sort()
  // u v x y z are a b c d e plus dots 3 and 6. Their
  // position in 'uvxyz' says which of a to e to start from.
  return [...BRAILLE_AJ['uvxyz'.indexOf(l)], 3, 6].sort()
}`,
      },
      {
        note: 'Unicode, the table of every character computers know, has all 64 Braille cells, one after another, from code **0x2800** (the empty cell). Which one is ours? Give each dot a value, **doubling** as in lesson 0.1: dot 1 is worth 1, dot 2 is 2, dot 3 is 4, up to dot 6 at 32. Add the raised dots\' values, and every cell gets its own number from 0 to 63.',
        code: `// brailleChar(dots): the Unicode character for a cell.
// Dot d is worth 2 ** (d - 1): 1, 2, 4, 8, 16, 32.
// ** is "to the power of": 2 ** 3 is 2 × 2 × 2 = 8.
// Each cell's dots add up to a different number, 0 to 63.
function brailleChar(dots) {
  let n = 0
  for (const d of dots) n = n + 2 ** (d - 1)
  // 0x2800 is the empty cell; cell n is n places after it.
  return String.fromCharCode(0x2800 + n)
}

// toBraille(text): each letter as its cell; a space stays
// a space.
function toBraille(text) {
  let out = ''
  for (const ch of text) {
    out = out + (ch === ' ' ? ' ' : brailleChar(brailleDots(ch)))
  }
  return out
}`,
      },
    ],
    flow: { id: 'braille', after: 1, say: 'Step through `brailleChar`. Watch the number: each raised dot adds its value, and the six on/off dots become one number, written in binary on the right.' },
    turn: {
      know: 'Two lists can\'t be compared with `===`: it asks whether they are the *same list*, not whether they hold the same items. Compare their text instead: `[1, 2].join(",")` is `"1,2"`.',
      task: 'Read a cell back: which letter has these dots?',
      needs: [
        'In **codes.js**, write `cellToLetter(dots)`. `dots` is a list of dot numbers, in any order.',
        'Sort a copy of `dots` (`[...dots].sort()`), so `[5, 1]` and `[1, 5]` mean the same cell.',
        'Try every letter from a to z with `brailleDots`; return the first one whose dots match.',
        'Return `"?"` when no letter matches.',
      ],
      hint: 'Make `const want = [...dots].sort().join(",")`, then `for (const letter of "abcdefghijklmnopqrstuvwxyz")` and compare `brailleDots(letter).join(",")` with `want`.',
      solution: `// cellToLetter(dots): the letter whose cell has these dots,
// or '?' if none has. Dots may come in any order.
function cellToLetter(dots) {
  const want = [...dots].sort().join(',')
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    if (brailleDots(letter).join(',') === want) return letter
  }
  return '?'
}`,
    },
    checks: [
      { call: 'brailleDots("a")', expect: [1], message: 'A is the top-left dot alone: [1].' },
      { call: 'brailleDots("K")', expect: [1, 3], message: 'K is A plus dot 3. Upper case counts too.' },
      { call: 'brailleDots("t")', expect: [2, 3, 4, 5], message: 'T is J plus dot 3, sorted.' },
      { call: 'brailleDots("x")', expect: [1, 3, 4, 6], message: 'X is C plus dots 3 and 6, sorted.' },
      { call: 'brailleDots("w")', expect: [2, 4, 5, 6], message: 'W breaks the rule: dots 2, 4, 5, 6.' },
      { call: 'brailleDots("?")', expect: [], message: 'Not a letter: an empty cell.' },
      { call: 'brailleChar([])', expect: '\u2800', message: 'No dots: the empty cell, 0x2800.' },
      { call: 'brailleChar([1, 2, 3, 4, 5, 6])', expect: '\u283F', message: 'All six dots: 1 + 2 + 4 + 8 + 16 + 32 = 63, the last cell.' },
      { call: 'toBraille("hello")', expect: '\u2813\u2811\u2807\u2807\u2815', message: 'h e l l o, each as its cell.' },
      { call: 'toBraille("a b")', expect: '\u2801 \u2803', message: 'A space stays a space.' },
      { call: 'cellToLetter([1, 2])', expect: 'b', message: 'Dots 1 and 2 are B.' },
      { call: 'cellToLetter([5, 1])', expect: 'e', message: 'Sort first: [5, 1] is the cell [1, 5], E.' },
      { call: 'cellToLetter([6])', expect: '?', message: 'No letter is dot 6 alone.' },
    ],
    tryIt: ['toBraille("braille")', 'brailleDots("z")', 'brailleChar([1, 4, 5])', 'cellToLetter([2, 4, 5, 6])'],
    quiz: [
      { q: 'Why does Braille need no gap between the letters of a word?', options: ['Every letter is exactly one cell, so the reader knows where each starts', 'Braille letters are shorter', 'Fingers read faster than eyes', 'It does need gaps'], answer: 0, why: 'A fixed size means the boundaries are known in advance. Morse letters vary in length, so Morse needs a gap to mark each end.' },
      { q: 'Dots 1 and 4 are raised. What number does brailleChar add to 0x2800?', options: ['9', '5', '14', '2'], answer: 0, why: 'Dot 1 is worth 2 ** 0 = 1 and dot 4 is worth 2 ** 3 = 8. 1 + 8 = 9.' },
      { q: 'Why can two different cells never give the same number?', options: ['Each dot\'s value is double the one before, so each sum has one combination', 'Because there are 64 cells', 'Unicode checks it', 'They can'], answer: 0, why: 'Each value (1, 2, 4, 8, 16, 32) is bigger than all the smaller ones added together. So whether a dot is raised is fixed by the sum. That is how binary numbers work, and stage 1 builds on it.' },
    ],
    limit: 'Braille spends six dots on every letter; Morse spends little on common letters but pays for its gaps. **Which is actually shorter for a real message?** Time to measure instead of guess.',
  },

  {
    id: 'fcu-0-4-shorter', stage: STAGE, num: '0.4', minutes: 35,
    title: 'How short can a message get?',
    makes: 'Letter counts, sending times, and a test for codes that need no gaps',
    walk: [
      {"say": "Morse spends little on common letters but pays for gaps. The lamp code spends 5 slots on every letter and needs no gaps. Which is shorter? Don't guess: measure. Operators timed Morse in **units**: a dot is 1 unit, a dash 3, the gap between signals inside a letter 1, the gap between letters 3, and between words 7.", "ask": {"kind": "number", "prompt": "E is one dot. How many units does it take?", "answer": 1, "hint": "One dot, and no gaps inside a one-signal letter.", "why": "1 unit."}},
      {"say": "A is dot dash, `.-`: two signals, so there is one gap between them inside the letter.", "ask": {"kind": "number", "prompt": "How many units does A take, counting the gap between its two signals?", "answer": 5, "hint": "dot + gap + dash = 1 + 1 + 3.", "why": "1 + 1 + 3 = 5 units. The gap inside the letter costs as much as a dot."}},
      {"say": "O is dash dash dash, `---`.", "ask": {"kind": "number", "prompt": "How many units does O take?", "answer": 11, "hint": "Three dashes of 3, with two gaps of 1 between them.", "why": "3 + 1 + 3 + 1 + 3 = 11 units."}},
      {"say": "S is `...`, which is 5 units. Now a whole word, with a 3-unit gap between letters.", "ask": {"kind": "number", "prompt": "How many units does SOS take?", "answer": 27, "hint": "S + gap + O + gap + S = 5 + 3 + 11 + 3 + 5.", "why": "5 + 3 + 11 + 3 + 5 = 27 units."}},
      {"say": "The lamp code gives each of 27 symbols (26 letters and a space) 5 slots, and needs no gaps. Count one unit per slot. Operators used the word PARIS as a standard test: in Morse it takes 43 units.", "ask": {"kind": "number", "prompt": "How many units does PARIS take in the lamp code?", "answer": 25, "hint": "5 letters, 5 slots each, no gaps.", "why": "25 units, against Morse's 43. Morse's short common letters don't make up for its gaps."}},
      {"say": "So why does the lamp code need no gaps? Look at Morse: E is `.`, I is `..`, S is `...`.", "ask": {"kind": "choice", "prompt": "A receiver has just seen one dot. Do they know the letter is finished?", "options": ["Yes, it's E", "No: it could be the start of I or S"], "answer": "No: it could be the start of I or S", "hint": "Does any other letter begin with a single dot?", "why": "E's code is the start of I's, and I's is the start of S's. Only the gap says the letter is over."}},
      {"say": "In the lamp code every pattern is 5 long, so no pattern can be the start of another: after 5 slots the letter is done. A code where no pattern is the start of another is called **prefix-free**, and it can be read with no gaps at all. The patterns don't even need to be the same length. Try this one: A is `0`, B is `10`, C is `11`.", "ask": {"kind": "choice", "prompt": "Read `01011` with that code.", "options": ["ABC", "ACB", "BAC"], "answer": "ABC", "hint": "The first 0 can only be A, because nothing else starts with 0. Then read 1 0, then 1 1.", "why": "0 is A. 1 alone isn't a letter yet; 10 is B. 11 is C. ABC, with no gaps and only one way to read it."}},
      {"say": "Below you measure instead of guessing: count how often each letter appears, price a message in Morse and in the lamp code, and write a test that tells whether any code is prefix-free."},
    ],
    board: [
      `"Morse is efficient" is a claim. An engineer **measures** it. Operators timed Morse in **units**: a dot is 1 unit, a dash 3, the gap between signals inside a letter 1, between letters 3, and between words 7.

Our lamp code from lesson 0.1 needs 5 slots per symbol (26 letters and a space make 27 symbols: \`slotsNeeded(27)\` is 5), and no gaps at all, because every symbol is the same length.`,
      `Why does the fixed code need no gaps? Because **no symbol's pattern is the start of another's**. When 5 slots have arrived, a symbol is complete. In Morse, E (\`.\`) is the start of I (\`..\`), which is the start of S (\`...\`). A code where no pattern begins another is called **prefix-free**, and it can be read without gaps.`,
    ],
    play: { widget: 'shorter', say: 'Paste or type any English text. Compare the two codes\' sending times, see which letters are most common, and in the bottom box, type dots and dashes with no gaps to see every way they could be read.' },
    predict: { q: 'For the word PARIS, which takes fewer units: Morse with its gaps, or the 5-slot code?', a: 'The 5-slot code: 5 letters × 5 = 25 units. Morse takes 43: its signals are short, but the 3-unit gap after every letter and the 3-unit dashes add up. Short codes alone weren\'t enough. The gaps cost more.' },
    pieces: [
      {
        note: 'Measure first: which letters are common? `counts[ch] ?? 0` reads "the count so far, or 0 if this letter hasn\'t been seen yet".',
        code: `// countLetters(text): how many times each letter appears,
// as an object such as { H: 1, E: 1, L: 2, O: 1 }.
function countLetters(text) {
  const counts = {}
  for (const ch of text.toUpperCase()) {
    // Letters only: anything before A or after Z is skipped.
    if (ch < 'A' || ch > 'Z') continue
    counts[ch] = (counts[ch] ?? 0) + 1
  }
  return counts
}`,
      },
      {
        note: 'The timing rules, read straight off the board. `encode` from lesson 0.2 already turned the text into groups, so we only price each group and each gap.',
        code: `// morseUnits(text): how long text takes to send in Morse.
// dot 1, dash 3, gap between signals in a letter 1,
// between letters 3, between words 7.
function morseUnits(text) {
  const groups = encode(text).split(' ')
  let units = 0
  for (let i = 0; i < groups.length; i = i + 1) {
    const g = groups[i]
    if (g === '/') {
      units = units + 7 // a word gap
      continue
    }
    for (const s of g) units = units + (s === '.' ? 1 : 3)
    units = units + (g.length - 1) // gaps inside the letter
    // A letter gap only if a letter (not a word gap) follows.
    const next = groups[i + 1]
    if (next !== undefined && next !== '/') units = units + 3
  }
  return units
}

// fixedUnits(text): the 5-slot lamp code, one unit a slot.
// 27 symbols (26 letters and a space) need slotsNeeded(27)
// slots each, and no gaps.
function fixedUnits(text) {
  return text.length * slotsNeeded(27)
}`,
      },
      {
        note: '`Object.entries(table)` gives the table as `[key, value]` pairs, and `const [a, codeA] = pair` unpacks one pair into two names. The test tries every code against every other one: does one start the other?',
        code: `// isPrefixFree(table): true when no symbol's code is the
// start of another symbol's code. Such a code can be read
// without gaps: a symbol is complete the moment its code is.
function isPrefixFree(table) {
  for (const [a, codeA] of Object.entries(table)) {
    for (const [b, codeB] of Object.entries(table)) {
      // A different symbol whose code begins with codeA:
      // a reader who has seen codeA can't know which is meant.
      if (a !== b && codeB.startsWith(codeA)) return false
    }
  }
  return true
}`,
      },
    ],
    flow: { id: 'prefix', after: 2, say: 'Step through `isPrefixFree` on a small table. Every pair is tried in a fixed order. The first clash ends the search (red); getting through every pair means the code is prefix-free (green).' },
    turn: {
      know: 'A function can return a list, such as `return [a, b]`, or `null` to mean "nothing found".',
      task: 'A "false" from isPrefixFree says there is a clash, not which one. Report it.',
      needs: [
        'In **codes.js**, write `firstClash(table)`.',
        'Search the pairs in the same order as `isPrefixFree`.',
        'Return `[a, b]` for the first pair where `b`\'s code starts with `a`\'s code (with `a !== b`).',
        'Return `null` when there is no clash.',
      ],
      hint: 'It is isPrefixFree with two lines changed: `return false` becomes `return [a, b]`, and `return true` becomes `return null`.',
      solution: `// firstClash(table): the first pair [a, b] where b's code
// starts with a's code, or null when there is none.
function firstClash(table) {
  for (const [a, codeA] of Object.entries(table)) {
    for (const [b, codeB] of Object.entries(table)) {
      if (a !== b && codeB.startsWith(codeA)) return [a, b]
    }
  }
  return null
}`,
    },
    checks: [
      { call: 'countLetters("Hello")', expect: { H: 1, E: 1, L: 2, O: 1 }, message: 'Upper-case first, then count each letter.' },
      { call: 'countLetters("a a!")', expect: { A: 2 }, message: 'Spaces and punctuation aren\'t letters: skip them.' },
      { call: 'morseUnits("E")', expect: 1, message: 'One dot, nothing after it.' },
      { call: 'morseUnits("SOS")', expect: 27, message: 'S is 1+1+1 signals + 2 inner gaps = 5. O is 9 + 2 = 11. 5 + 11 + 5, plus two 3-unit letter gaps.' },
      { call: 'morseUnits("PARIS")', expect: 43, message: 'The operators\' standard word: 31 units of letters and 4 letter gaps of 3.' },
      { call: 'morseUnits("E E")', expect: 9, message: 'Dot, word gap of 7, dot. No letter gap next to a word gap.' },
      { call: 'fixedUnits("PARIS")', expect: 25, message: '5 symbols × 5 slots.' },
      { call: 'isPrefixFree(MORSE)', expect: false, message: 'E (.) is the start of I (..).' },
      { call: 'isPrefixFree(makeCode("ABCD"))', expect: true, message: 'Codes of equal length can only begin each other if they are equal.' },
      { call: 'isPrefixFree({ A: "0", B: "10", C: "11" })', expect: true, message: 'Different lengths, but no code starts another: prefix-free.' },
      { call: 'firstClash(MORSE)', expect: ['A', 'J'], message: 'A is .- and J is .---: the first pair found, trying A against every letter first.' },
      { call: 'firstClash({ A: "0", B: "10" })', expect: null, message: 'No clash: return null.' },
      { call: 'firstClash({ X: "1", Y: "0", Z: "01" })', expect: ['Y', 'Z'], message: 'Y is 0, and Z (01) starts with 0.' },
    ],
    tryIt: ['countLetters("the quick brown fox")', 'morseUnits("HELLO WORLD")', 'fixedUnits("HELLO WORLD")', 'firstClash({ A: "0", B: "10", C: "1" })'],
    quiz: [
      { q: 'Morse gives E one dot, yet PARIS takes longer in Morse than in the 5-slot code. Why?', options: ['The gaps and 3-unit dashes cost more than the short letters save', 'PARIS has no E in it, and E is all that matters', 'The 5-slot code cheats', 'Morse is always slower'], answer: 0, why: 'Every letter pays a 3-unit gap and every dash 3 units. Varying lengths only pay off if the gaps they force are cheap, and in Morse they aren\'t.' },
      { q: 'Why is every fixed-length code prefix-free?', options: ['Two codes of the same length can only begin each other by being equal', 'Fixed codes use 0 and 1', 'Because of slotsNeeded', 'They aren\'t'], answer: 0, why: '"00101" can only start with something 5 long if that thing is "00101" itself, and two symbols never share a code.' },
      { q: '{ A: "0", B: "10", C: "11" } has codes of different lengths. Can it be read without gaps?', options: ['Yes: no code starts another, so each symbol ends when its code does', 'No: different lengths always need gaps', 'Only if A is most common', 'Only for short messages'], answer: 0, why: 'Read "01011": "0" is A and complete; "10" is B; "11" is C. Short codes for common symbols and no gaps: both at once.' },
    ],
    limit: 'Whatever the code, a lamp only reaches as far as someone can **see** it, and not through hills or fog. Electricity runs down a wire, around hills, for miles. Can a wire carry our on and off?',
  },

  {
    id: 'fcu-0-5-wire', stage: STAGE, num: '0.5', minutes: 30,
    title: 'How does a signal get down a wire?',
    makes: 'A model of a telegraph line, and the longest line that works',
    walk: [
      {"say": "A lamp only reaches as far as someone can see it. A wire can run around hills and through fog, for miles. But what actually travels down a wire? A metal wire is full of tiny charged particles, **electrons**, that can drift from atom to atom. A **battery** pushes them: it piles electrons up at one end (−) and pulls them away at the other (+). Join the two ends with wire, a closed **loop**, and electrons drift around it. That drift is **current**, measured in **amps**.", "ask": {"kind": "choice", "prompt": "You cut the loop at one point, far from the battery. What happens to the current?", "options": ["It stops everywhere at once", "It keeps flowing until the battery runs out", "Only the part past the cut stops"], "answer": "It stops everywhere at once", "hint": "Where could the electrons go once the loop is broken?", "why": "Electrons only drift if they can go all the way around. With the loop broken there is nowhere to go, so the drift stops everywhere. That is what a switch does: it breaks the loop or closes it."}},
      {"say": "Electrons drifting through a wire keep bumping into its atoms, and that holds the current back. The holding back is **resistance**, measured in **ohms**. A longer wire has more atoms to bump into, so its resistance grows in proportion to its length. Our wire has 10 ohms for every kilometre.", "ask": {"kind": "number", "prompt": "What is the resistance of 3 km of our wire, in ohms?", "answer": 30, "hint": "10 ohms for each km.", "why": "3 × 10 = 30 ohms. Twice the wire would be twice the ohms."}},
      {"say": "How hard a battery pushes is its **voltage**, in volts. **Ohm's law** says current = voltage ÷ resistance: push harder and more flows; resist more and less flows.", "ask": {"kind": "number", "prompt": "A 12-volt battery drives current through 60 ohms. What is the current, in amps?", "answer": 0.2, "hint": "12 ÷ 60.", "why": "12 ÷ 60 = 0.2 amps."}},
      {"say": "Everything in one loop is passed through one after the other, so the resistances **add**. At the far end of our line is a **sounder** with a coil of 40 ohms. So a line of length L km has 40 + 10 × L ohms in all, driven by a 12-volt battery.", "ask": {"kind": "number", "prompt": "What current flows on an 8 km line, in amps?", "answer": 0.1, "hint": "Total ohms: 40 + 10 × 8 = 120. Then 12 ÷ 120.", "why": "40 + 80 = 120 ohms, and 12 ÷ 120 = 0.1 amps. The longer the line, the smaller the current."}},
      {"say": "How does current make a sound? A current in a wire makes it a weak magnet. Wind the wire into a coil around iron and the magnet is strong: an **electromagnet**, a magnet only while current flows. The sounder is one, under an iron arm held up by a spring. If the magnet beats the spring, the arm snaps down: click. Our sounder needs at least **0.06 amps** to beat its spring.", "ask": {"kind": "choice", "prompt": "Does the 8 km line click?", "options": ["Yes", "No"], "answer": "Yes", "hint": "Compare its current, 0.1 amps, with the 0.06 it needs.", "why": "0.1 is more than 0.06, so the magnet beats the spring and the arm clicks down."}},
      {"say": "As the line gets longer, the current falls until it is too weak to click.", "ask": {"kind": "number", "prompt": "What is the longest line, in km, whose current is still at least 0.06 amps?", "answer": 16, "hint": "Total ohms that give exactly 0.06 amps: 12 ÷ 0.06 = 200. Take away the coil's 40, then divide by 10 ohms per km.", "why": "200 ohms in all, minus 40 for the coil, leaves 160 ohms of wire: 16 km. At 17 km the current is 12 ÷ 210 ≈ 0.057, too weak."}},
      {"say": "Below you write this as code: a wire's resistance from its length, Ohm's law, whether the sounder clicks, and the longest line that works."},
    ],
    board: [
      `**What flows.** A metal wire is full of tiny charged particles, **electrons**, that are free to drift from atom to atom. A **battery** is a chemical reaction that piles extra electrons up at one end (its − terminal) and pulls them away from the other (+). Join the two ends with a wire, a closed **loop**, and the electrons drift around it from − towards +, pushed by the pile-up behind them. That drift is **current**, counted in **amps** (A): how much charge passes a point each second. How hard the battery pushes is its **voltage**, in **volts** (V). Break the loop anywhere and the drift stops everywhere at once, because there is nowhere for the electrons to go.`,
      `**What holds it back.** Drifting electrons keep bumping into the metal's atoms, losing speed each time. That holding-back is **resistance**, in **ohms** (Ω). A longer wire means more atoms to bump into, so resistance grows **in proportion to length**: twice the wire, twice the ohms. Everything in one loop is passed through one after another, so the resistances **add**. **Ohm's law** ties it together: current = voltage ÷ resistance. Twice the push, twice the flow; twice the resistance, half the flow. (Real lines used the ground itself as the return half of the loop, so one wire was enough.)`,
      `**How a current makes a click.** A current in a wire makes a **magnetic field** around the wire: a compass held next to it swings. Wind the wire into a **coil** and the fields of all the turns add up, and an iron core inside makes the field much stronger. More current, stronger magnet: this is an **electromagnet**, and it is a magnet only while current flows. The **sounder** at the far end is an electromagnet under an iron **arm** held up by a **spring**. When the magnet's pull beats the spring, the arm snaps down: *click*. A weak current makes a magnet too weak to beat the spring, and nothing happens. That is why there is a **least current that works**. The sender's **key** is a switch that closes the loop: press, current, click; release, no current, the spring lifts the arm.`,
    ],
    play: { widget: 'telegraph', say: 'Drag the line\'s length, then hold the key. The current is drawn as moving charge; the sounder only clicks if enough current arrives. The graph shows the current for every length: drag the dot along it.' },
    predict: { q: 'The sounder\'s coil is 40 Ω, and the wire is 10 Ω per km. With a 12 V battery, what current flows on a 16 km line? The sounder needs 0.06 A to click. Does it?', a: 'Total resistance 40 + 160 = 200 Ω. Current = 12 ÷ 200 = 0.06 A: exactly enough. One more kilometre and it falls short.' },
    pieces: [
      {
        note: 'The numbers below are made up but shaped like real ones. Constants first, written in capitals by convention, so each one has a name and lives in one place.',
        code: `// Our line. Made-up numbers, shaped like real ones.
const BATTERY_VOLTS = 12
const SOUNDER_OHMS = 40 // the coil inside the sounder
const WIRE_OHMS_PER_KM = 10
// The least current whose magnet beats the sounder's spring.
const PULL_AMPS = 0.06

// wireOhms(km): a wire's resistance grows with its length.
function wireOhms(km) {
  return WIRE_OHMS_PER_KM * km
}

// current(volts, ohms): Ohm's law. More push, more flow;
// more resistance, less flow.
function current(volts, ohms) {
  return volts / ohms
}`,
      },
      {
        note: 'Now the whole line: one loop of battery, wire and coil. Resistances in series add, so the sounder sees the current through the total.',
        code: `// sounderClicks(km): does a press of the key at one end
// make the sounder click at the other end of km of wire?
function sounderClicks(km) {
  // One loop: wire and coil in series, so they add.
  const total = SOUNDER_OHMS + wireOhms(km)
  return current(BATTERY_VOLTS, total) >= PULL_AMPS
}`,
      },
    ],
    flow: { id: 'sounder', after: 1, say: 'Step through `sounderClicks`. Choose a length and see where it turns from green (it clicks) to red (too weak).' },
    turn: {
      know: 'This is the same shape as `slotsNeeded` in lesson 0.1: keep going while a condition holds.',
      task: 'Find the longest line that still works.',
      needs: [
        'In **codes.js**, write `maxKm()`. It takes no inputs.',
        'Start at 0 km, and add 1 km while `sounderClicks` is still true for one more kilometre.',
        'Return the longest whole number of km at which the sounder still clicks.',
      ],
      hint: '`let km = 0`, then `while (sounderClicks(km + 1)) km = km + 1`, then `return km`.',
      solution: `// maxKm(): the longest whole number of km at which the
// sounder still clicks. Add a km while one more still works.
function maxKm() {
  let km = 0
  while (sounderClicks(km + 1)) km = km + 1
  return km
}`,
    },
    checks: [
      { call: 'wireOhms(3)', expect: 30, message: '3 km × 10 Ω per km.' },
      { call: 'current(12, 60)', expect: 0.2, message: 'Current is volts ÷ ohms: 12 ÷ 60 = 0.2.' },
      { call: 'sounderClicks(0)', expect: true, message: 'No wire: 12 ÷ 40 = 0.3 A, plenty.' },
      { call: 'sounderClicks(16)', expect: true, message: '12 ÷ 200 = 0.06 A: just enough (>= counts equal as enough).' },
      { call: 'sounderClicks(17)', expect: false, message: '12 ÷ 210 is about 0.057 A: too weak.' },
      { call: 'maxKm()', expect: 16, message: '16 km works and 17 doesn\'t.' },
    ],
    tryIt: ['current(BATTERY_VOLTS, SOUNDER_OHMS)', 'sounderClicks(10)', 'current(12, 40 + wireOhms(30))', 'maxKm()'],
    quiz: [
      { q: 'You double the length of the wire. What happens to the current?', options: ['It falls, but to more than half: the coil\'s 40 Ω doesn\'t double', 'It halves exactly', 'It doubles', 'Nothing'], answer: 0, why: 'Current = 12 ÷ (40 + 10 × km). Only the wire part of the total doubles, so the total less than doubles, and the current falls by less than half.' },
      { q: 'Why do resistances in one loop add?', options: ['The same current has to pass through each one in turn', 'Because they are in parallel', 'Batteries add them', 'They multiply'], answer: 0, why: 'In series there is one path. Every bit of charge pushes through the wire and then the coil, so their holding-back adds up.' },
      { q: 'What makes the sounder click?', options: ['Current through its coil makes a magnet that pulls the arm', 'The battery sends a sound', 'The key hits it', 'Voltage alone, with no current'], answer: 0, why: 'A coil carrying current is an electromagnet. Enough current, a strong enough pull: the arm snaps down.' },
    ],
    limit: 'Past 16 km the current is too weak to click. A bigger battery buys a few more km, but every km costs more. **How do you send a message 100 km** with batteries like this one?',
  },

  {
    id: 'fcu-0-6-relay', stage: STAGE, num: '0.6', minutes: 35,
    title: 'How do you send it farther?',
    makes: 'A relayed line of any length',
    walk: [
      {"say": "Past 16 km the current is too weak to click. The first idea is a bigger battery: twice the volts gives twice the current at every length.", "ask": {"kind": "number", "prompt": "With a 24-volt battery, what is the longest line that still clicks, in km?", "answer": 36, "hint": "Total ohms for 0.06 amps: 24 ÷ 0.06 = 400. Take away the coil's 40, then divide by 10.", "why": "400 − 40 = 360 ohms of wire, 36 km. Doubling the battery bought only 20 km. To reach 100 km you would need 0.06 × 1040 ≈ 62 volts, and every extra kilometre needs more."}},
      {"say": "Here is a better idea. At 16 km the current is weak, but it is still strong enough to pull **one arm** down. Put two metal contacts under the sounder's arm, like the two halves of a switch. When the arm drops, the contacts touch and close a **second loop**: a fresh battery at this station, and the next stretch of wire. That device is a **relay**.", "ask": {"kind": "choice", "prompt": "Only 0.07 amps reaches the relay's coil. How strong is the current the relay sends down the next stretch?", "options": ["Weaker still", "Full strength, from the station's own battery", "The same 0.07 amps"], "answer": "Full strength, from the station's own battery", "hint": "The next stretch is a separate loop. Which battery drives it?", "why": "The next stretch is its own loop with its own battery, so its current depends only on its own length. The weak current only had to pull one arm."}},
      {"say": "So a long line is cut into **legs**, with a relay station at the end of each leg except the last.", "ask": {"kind": "number", "prompt": "A 40 km line has a station every 16 km. How many legs does it have?", "answer": 3, "hint": "16 + 16 = 32, and what's left of the 40?", "why": "16, 16, then the last 8 km: 3 legs."}},
      {"say": "Each leg must still be short enough for its current to pull the next arm.", "ask": {"kind": "choice", "prompt": "One leg in the middle is 20 km long. What happens to the legs after it?", "options": ["They work as normal", "They are all dead"], "answer": "They are all dead", "hint": "20 km gives 12 ÷ 240 = 0.05 amps. Does that pull the arm?", "why": "0.05 amps is below 0.06, so that leg's relay arm never drops, its contacts never close, and the next leg never gets current. Nothing after it works."}},
      {"say": "Legs can be at most 16 km.", "ask": {"kind": "number", "prompt": "How many relay stations does a 100 km line need?", "answer": 6, "hint": "First the number of legs: 100 ÷ 16, rounded up. There is one station between each pair of legs.", "why": "100 ÷ 16 = 6.25, so 7 legs, with 6 stations between them."}},
      {"say": "Notice something: the relay's coil is in one loop and its contacts are in another. The loops never touch. The only link is a magnet pulling an arm. **One circuit works another circuit's switch**, with no hand involved. Hold on to that: it is how electricity will make decisions in stage 1.\n\nBelow you build one leg, one station and a whole chain of them."},
    ],
    board: [
      `Take the sounder from lesson 0.5 and put two metal **contacts** under its arm, like the two halves of a switch. When the arm snaps down, it presses the contacts together and closes a **second loop**: a **fresh battery** at this station, and the next stretch of wire. When the arm springs up, that second loop opens. This is a **relay**, and a place along the line with one is a **relay station**.

Follow one press of the key. Current flows down the first leg and through the relay's coil. The coil becomes a magnet, the arm drops, and the contacts close. Now the station's own battery pushes a full-strength current down the next leg, into the next relay's coil, and so on. Release the key and it all falls back, leg by leg.`,
      `The weak current never has to go all the way. It only has to be strong enough to pull **one arm**. And if a leg is too long, its current is too weak to pull the arm, the contacts stay open, and **every leg after it is dead**.

Notice the two loops never touch: the coil is in one circuit and the contacts are in another. The only link is the magnet pulling the arm. One circuit works another circuit's switch.`,
    ],
    play: { widget: 'relay', say: 'Set the line\'s total length and how far apart the relay stations are. Press the key and follow the signal leg by leg. A leg that is too long goes red, and the message stops there.' },
    predict: { q: 'A 40 km line with relays every 16 km has legs of 16, 16 and 8 km. What current flows on the last leg?', a: '12 ÷ (40 + 80) = 0.1 A. The last leg is short, so its current is the strongest. Every leg is a fresh battery, so the legs don\'t weaken each other.' },
    pieces: [
      {
        note: 'Each leg is its own loop with its own battery, so its current depends only on its own length. That one fact is why relays work.',
        code: `// legCurrent(km): each leg has its own battery and its own
// coil (the next relay's, or the sounder at the very end),
// so its current depends only on its own length.
function legCurrent(km) {
  return current(BATTERY_VOLTS, SOUNDER_OHMS + wireOhms(km))
}`,
      },
      {
        note: 'One station, as the device works: the current arriving through the coil decides whether the arm is down, and the arm decides whether the next leg gets this station\'s battery. `a ? b : c` is "if a then b, otherwise c", as one value.',
        code: `// relayStation(coilAmps, nextKm): one relay station.
// coilAmps is the current arriving on the leg before,
// flowing through the relay's coil.
function relayStation(coilAmps, nextKm) {
  // The coil's magnet beats the spring only with enough
  // current: the same test as the sounder's.
  const armDown = coilAmps >= PULL_AMPS
  // Arm down: the contacts close, and this station's own
  // battery drives the next leg. Arm up: the next leg's
  // loop is open, so no current flows on it at all.
  return armDown ? legCurrent(nextKm) : 0
}`,
      },
      {
        note: '`Math.min(a, b)` is the smaller of the two: a full leg, or whatever is left of the line. `null` is "nothing yet": before the first leg there is no arriving current.',
        code: `// relayChain(totalKm, legKm): the current on each leg of a
// line with a relay station every legKm, when the sender
// holds the key down.
function relayChain(totalKm, legKm) {
  const currents = []
  let arriving = null // nothing has arrived anywhere yet
  let left = totalKm
  while (left > 0) {
    // A full leg, or what's left of the line if that's less.
    const km = Math.min(legKm, left)
    // The first leg is driven by the sender's battery
    // through the key. Every later leg by the station at
    // its start, worked by the current that arrived.
    const amps = arriving === null
      ? legCurrent(km)
      : relayStation(arriving, km)
    currents.push(amps)
    arriving = amps
    left = left - km
  }
  return currents
}

// arrives(totalKm, legKm): does the sounder at the far end
// click? Only the last leg needs checking: a weak leg
// anywhere makes every leg after it 0.
function arrives(totalKm, legKm) {
  const currents = relayChain(totalKm, legKm)
  return currents.length > 0 &&
    currents[currents.length - 1] >= PULL_AMPS
}`,
      },
    ],
    flow: { id: 'chain', after: 2, say: 'Step through `relayChain`. Each leg\'s current comes from the station before it. Watch a weak leg: its station\'s arm stays up, and every leg after it is 0.' },
    turn: {
      know: 'A list\'s `.length` is how many items it has. A line of 3 legs has 2 relay stations between them.',
      task: 'How many relay stations does a line need?',
      needs: [
        'In **codes.js**, write `relaysNeeded(totalKm)`.',
        'Use legs as long as they can be: `maxKm()` from lesson 0.5.',
        'Return the number of stations: one fewer than the number of legs in `relayChain(totalKm, maxKm())`.',
      ],
      hint: '`return relayChain(totalKm, maxKm()).length - 1`',
      solution: `// relaysNeeded(totalKm): stations needed with legs as long
// as they can be. Stations sit between legs: one fewer.
function relaysNeeded(totalKm) {
  return relayChain(totalKm, maxKm()).length - 1
}`,
    },
    checks: [
      { call: 'legCurrent(0)', expect: 0.3, message: 'A leg with no wire: 12 ÷ 40.' },
      { call: 'relayStation(0.1, 10)', expect: 12 / 140, message: 'Arm down: the next 10 km leg gets 12 ÷ (40 + 100).' },
      { call: 'relayStation(0.05, 10)', expect: 0, message: 'Too weak to pull the arm: the next leg is dead.' },
      { call: 'relayChain(40, 16)', expect: [0.06, 0.06, 0.1], message: 'Legs of 16, 16 and 8 km, each pulled by the one before.' },
      { call: 'relayChain(60, 20)', expect: [0.05, 0, 0], message: 'The first leg carries 12 ÷ 240 = 0.05 A, too weak: its relay never closes, so nothing flows after it.' },
      { call: 'arrives(40, 16)', expect: true, message: 'The last leg carries 0.1 A: the sounder clicks.' },
      { call: 'arrives(40, 20)', expect: false, message: 'Legs of 20 km carry 0.05 A: too weak.' },
      { call: 'relaysNeeded(16)', expect: 0, message: 'One leg, no stations.' },
      { call: 'relaysNeeded(17)', expect: 1, message: 'Legs of 16 and 1: one station.' },
      { call: 'relaysNeeded(100)', expect: 6, message: 'Seven legs (six of 16 and one of 4): six stations.' },
    ],
    tryIt: ['relayChain(100, 16)', 'arrives(100, 16)', 'arrives(100, 17)', 'relaysNeeded(1000)'],
    quiz: [
      { q: 'Why doesn\'t the current fade along a relayed line?', options: ['Each leg has its own fresh battery; the weak current only pulls the relay\'s arm', 'Relays boost the voltage of the same current', 'The wire is thicker', 'It does fade'], answer: 0, why: 'The relay\'s arm closes a switch on a new battery. The current that arrives is used only to work the switch, and a new, full-strength current starts the next leg.' },
      { q: 'Why does arrives only check the last leg?', options: ['A weak leg leaves its relay open, so every leg after it carries 0', 'The last leg is always the weakest', 'The other legs don\'t matter', 'To save time'], answer: 0, why: 'A relay that never closes never connects the next battery. Zero then arrives at the next station, which can\'t close either, all the way to the end.' },
      { q: 'What is a relay, in one sentence?', options: ['A switch worked by electricity from another circuit', 'A battery', 'A thicker wire', 'A kind of sounder that makes louder clicks'], answer: 0, why: 'Its coil is in one circuit and its switch in another. One circuit operates another\'s switch, and that is the idea stage 1 builds logic from.' },
    ],
    limit: 'A relay is a switch flipped **by electricity**, not by a hand. So one circuit can decide whether another is on. Wire two relays one after the other, or side by side, and the far lamp lights only in some combinations. **Can switches make decisions?** That is stage 1.',
  },
]
