// Stage 4: Languages. How can a language express ideas the hardware lacks? The learner builds a small
// language, Tally, all the way down to the second machine of stage 3: a scanner (characters to tokens),
// a recursive-descent parser (tokens to a tree), an interpreter (walk the tree), statements (assign,
// while, if), and a compiler that writes the assembly they used to write by hand, checked against the
// interpreter. Tally has whole numbers in 12 bits, + and -, brackets, < in conditions, and variables.

const STAGE = 'Stage 4 · Languages'

export const stage6 = [
  {
    id: 'fcu-4-1-scan', stage: STAGE, num: '4.1', minutes: 35,
    title: 'Characters to tokens: a scanner',
    makes: 'A scanner that turns a line of Tally into numbers, names and symbols, each with its position',
    walk: [
      {"say": "Assembly is one line per instruction, and you still have to think like the machine: LOAD, ADD, STORE. A **language** lets you write what you mean, `total = total + item`, and leaves the instructions to a program. Ours is called **Tally**.", "ask": {"kind": "number", "prompt": "In assembly, how many instructions does `total = total + item` take on our machine?", "answer": 3, "hint": "Bring total into a, add item, put it back.", "why": "LOAD total, ADD item, STORE total: three. A language writes those for you, and gets them right every time."}},
      {"say": "The first step is the assembler's: cut the text into tokens. But Tally doesn't need spaces: `x=x+1` is fine.", "ask": {"kind": "number", "prompt": "How many tokens are in `x=x+1`?", "answer": 5, "hint": "x, =, x, +, 1.", "why": "Five: a name, a symbol, a name, a symbol, a number. Cutting at spaces would find just one, so the scanner must read character by character."}},
      {"say": "Reading character by character: a digit starts a number, which goes on while digits follow. A letter starts a name, which goes on while letters **or digits** follow. A symbol is a token on its own.", "ask": {"kind": "choice", "prompt": "How does `2x` scan?", "options": ["The number 2, then the name x", "One name, 2x", "An error"], "answer": "The number 2, then the name x", "hint": "It starts with a digit, so it starts a number. Does x continue a number?", "why": "A digit starts a number, and x isn't a digit, so the number ends. Then x starts a name. (`x2` would be one name, because digits can continue a name.)"}},
      {"say": "Every token remembers its **position** in the text, counting from 0, so a later mistake can be reported as \"at character 14\", the way real compilers point at your error.", "ask": {"kind": "number", "prompt": "In `a * b`, at what position is the `*`?", "answer": 2, "hint": "a is at 0, the space at 1.", "why": "Position 2. Tally has no `*`, so it becomes a token of type bad; the scanner carries on, and the parser will refuse it and say where."}},
      {"say": "Below you write the scanner: what kind each character is, how far a run of digits or letters goes, and the list of tokens with their positions."},
    ],
    board: [
      `Assembly maps one line to one instruction. A **language** lets you write what you mean, \`total = total + item\`, and leaves the instructions to a program. The language here is called **Tally**: whole numbers, variables, + and −, brackets, and later \`while\` and \`if\`.

The first step is the one the assembler started with: cut the text into its words. But Tally has no spaces to cut at: \`x=x+1\` is five tokens. So read **character by character**. A digit starts a number, which goes on while digits follow. A letter starts a name, which goes on while letters or digits follow (\`x2\` is a name, \`2x\` is the number 2 and then the name x). A symbol is a token on its own. Spaces and line breaks only separate.`,
      `Each token keeps its **position** in the text, so that later a mistake can be reported as "at character 14", the way every real compiler points at your error.

A character Tally doesn't know (say \`*\`) becomes a token of type \`bad\`. The scanner doesn't stop; the parser will refuse it and say where.`,
    ],
    play: { widget: 'scan', say: 'Type some Tally. Step through it character by character: watch the scanner decide what each character starts, and how far each number or name runs.' },
    predict: { q: 'What tokens does "n2=n2-10" give, with their positions?', a: 'name "n2" at 0 (a letter, then a digit continues the name), symbol "=" at 2, name "n2" at 3, symbol "-" at 5, number "10" at 6.' },
    pieces: [
      {
        note: '`text.includes(ch)` is true when ch is in text. `ch.toLowerCase()` makes "X" into "x", so one list of letters serves both cases.',
        code: `// kindOf(ch): what sort of character this is.
function kindOf(ch) {
  if ('0123456789'.includes(ch)) return 'digit'
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  if (letters.includes(ch.toLowerCase())) return 'letter'
  if (' \\n\\t'.includes(ch)) return 'space'
  if ('+-()={}<'.includes(ch)) return 'symbol'
  return 'bad'
}

// readRun(source, start): where the number or name starting
// at start ends. A number is digits; a name is a letter, then
// letters or digits.
function readRun(source, start) {
  const first = kindOf(source[start])
  let i = start + 1
  while (i < source.length) {
    const k = kindOf(source[i])
    const inName = k === 'letter' && first === 'letter'
    const goesOn = k === 'digit' || inName
    if (!goesOn) break
    i = i + 1
  }
  return i
}`,
      },
    ],
    flow: { id: 'scan', after: 0, say: 'Step through `scan`, the function you write next, on a short line of Tally.' },
    turn: {
      know: '`source.slice(i, end)` is the text from position i up to (not including) end. A token is an object `{ type, text, at }`: type is `"number"`, `"name"`, `"symbol"` or `"bad"`, and at is the position of its first character.',
      task: 'Write the scanner.',
      needs: [
        'In **codes.js**, write `scan(source)`, returning a list of tokens.',
        'Walk i along the source. A space: move on one. A digit or letter: `readRun` finds the end; push a `"number"` or `"name"` token and jump i to the end.',
        'Anything else (a symbol or a bad character): push a token of that kind holding the one character, and move on one.',
      ],
      hint: '`while (i < source.length)`, `const kind = kindOf(source[i])`, then three branches: space, digit-or-letter, everything else.',
      solution: `// scan(source): Tally text → tokens, each with its position.
function scan(source) {
  const out = []
  let i = 0
  while (i < source.length) {
    const kind = kindOf(source[i])
    if (kind === 'space') {
      i = i + 1 // spaces only separate
    } else if (kind === 'digit' || kind === 'letter') {
      const end = readRun(source, i)
      const type = kind === 'digit' ? 'number' : 'name'
      out.push({ type, text: source.slice(i, end), at: i })
      i = end
    } else {
      out.push({ type: kind, text: source[i], at: i })
      i = i + 1
    }
  }
  return out
}`,
    },
    checks: [
      { call: 'kindOf("Q")', expect: 'letter', message: 'Capitals are letters too.' },
      { call: 'readRun("count2 = 5", 0)', expect: 6, message: 'The name count2 ends at 6.' },
      { call: 'readRun("12x", 0)', expect: 2, message: 'A number stops at a letter.' },
      { call: 'scan("x=x+1")', expect: [{ type: 'name', text: 'x', at: 0 }, { type: 'symbol', text: '=', at: 1 }, { type: 'name', text: 'x', at: 2 }, { type: 'symbol', text: '+', at: 3 }, { type: 'number', text: '1', at: 4 }], message: 'No spaces needed.' },
      { call: 'scan("  total = 250\\n").map(t => t.text)', expect: ['total', '=', '250'], message: 'Spaces and line breaks only separate.' },
      { call: 'scan("2x").map(t => t.type)', expect: ['number', 'name'], message: '2x is a number and then a name.' },
      { call: 'scan("a * b")[1]', expect: { type: 'bad', text: '*', at: 2 }, message: 'An unknown character is a bad token, with its position.' },
      { call: 'scan("")', expect: [], message: 'Nothing in, nothing out.' },
    ],
    tryIt: ['scan("while n < 10 { n = n + 1 }")', 'scan("x2=2x").map(t => t.text)', 'scan("a\\n  b").map(t => t.at)'],
    quiz: [
      { q: 'Why can\'t Tally be split at spaces like assembly?', options: ['x=x+1 has no spaces but is five tokens', 'Tally has no spaces', 'Splitting is slow', 'Spaces mean something'], answer: 0, why: 'Symbols end a name or number by themselves, so the scanner must look at each character.' },
      { q: 'Why is "x2" one name but "2x" two tokens?', options: ['A name may continue with digits; a number may not continue with letters', 'Names come first', 'It is a mistake', 'Digits are letters'], answer: 0, why: 'readRun lets a run that started with a letter take digits too, but a run of digits stops at a letter.' },
      { q: 'Why does each token keep its position?', options: ['So errors can say where in the text they are', 'To sort them', 'The machine needs it', 'To count them'], answer: 0, why: 'A message like "unexpected * at 2" lets a person find the mistake.' },
    ],
    limit: 'Tokens are a flat list: a, -, b, -, c. But a − b − c means (a − b) − c, and a − (b − c) is something else. The structure isn\'t in the list. How can a program find it?',
  },

  {
    id: 'fcu-4-2-parse', stage: STAGE, num: '4.2', minutes: 45,
    title: 'Tokens to a tree: a parser',
    makes: 'A recursive-descent parser for expressions, producing a tree',
    walk: [
      {"say": "Tokens are a flat list, but an expression has structure. In `a - (b + 1)` the subtraction takes two things: a, and the whole bracket.", "ask": {"kind": "choice", "prompt": "In `a - (b + 1)`, which operation is done last?", "options": ["The subtraction", "The addition"], "answer": "The subtraction", "hint": "The bracket must be worked out before anything can be taken away.", "why": "The bracket is worked out first, then subtracted from a. So the subtraction is at the top of the structure."}},
      {"say": "Draw it as a **tree**: the operation at the top, its two parts below, each part a leaf (a number or name) or another operation. Turning tokens into the tree is **parsing**. The order matters for subtraction.", "ask": {"kind": "number", "prompt": "With a = 10, b = 4, c = 1, what is `a - b - c`?", "answer": 5, "hint": "Subtraction goes left to right: (10 − 4) − 1.", "why": "(10 − 4) − 1 = 5, grouped from the left. Grouped the other way, 10 − (4 − 1) = 7, which is wrong. The parser must build the left grouping."}},
      {"say": "Write the language's rules down first, as a **grammar**: an **expression** is a term, then any number of `+ term` or `- term`. A **term** is a number, a name, or `( expression )`.", "ask": {"kind": "choice", "prompt": "The term rule contains a whole expression inside brackets. What does that mean for the code?", "options": ["The function for terms calls the function for expressions, which calls the function for terms, as deep as the brackets go", "Brackets can only go one level deep", "Brackets are removed by the scanner"], "answer": "The function for terms calls the function for expressions, which calls the function for terms, as deep as the brackets go", "hint": "Each rule becomes one function.", "why": "Each rule is one function, and the rules mention each other, so the functions call each other. That's **recursive descent**, how most hand-written compilers parse."}},
      {"say": "Some token lists don't fit the grammar.", "ask": {"kind": "choice", "prompt": "What should parsing `(1 + 2` do?", "options": ["Stop with an error saying a ) was expected", "Pretend the ) is there", "Return just 1"], "answer": "Stop with an error saying a ) was expected", "hint": "The term rule says what must come after the expression.", "why": "The rule says `( expression )`, and the ) is missing. Pretending would hide a mistake; the error says what was expected and where."}},
      {"say": "Below you write the grammar as functions, one per rule, building the tree as they read."},
    ],
    board: [
      `An expression has structure. In \`a - (b + 1)\`, the subtraction takes two things: \`a\` and the whole bracket. Draw it as a **tree**: the operation at the top, its two parts below, each part a leaf (a number or name) or another operation. Working the tree out from the tokens is **parsing**, and the tree is the program's meaning.

Write the rules of the language down first. That's a **grammar**:
- an **expression** is a term, then any number of \`+ term\` or \`- term\`
- a **term** is a number, a name, or \`( expression )\``,
      `Then each rule becomes one function, and each function reads the tokens its rule describes. The bracket rule says a term may contain a whole expression, so \`parseTerm\` calls \`parseExpr\`, which calls \`parseTerm\`: the functions call each other as deep as the brackets go. This is **recursive descent**, and most hand-written compilers use it.

Reading \`+ term\` in a loop, each time making the tree so far the left part of a new node, makes \`a - b - c\` come out as \`(a - b) - c\`: grouped from the left, which is what subtraction means.`,
    ],
    play: { widget: 'tree', say: 'Type an expression and see its tree. Step through it in the order the parser builds it: leaves first, then each operation joining two parts. Try brackets, and try a mistake like "(1 + 2".' },
    predict: { q: 'Draw the trees for "a - b - c" and "a - (b - c)". With a = 10, b = 4, c = 1, what is each worth?', a: '"a - b - c" is − with left (a − b) and right c: (10 − 4) − 1 = 5. "a - (b - c)" is − with left a and right (b − c): 10 − 3 = 7. Same tokens apart from brackets, different trees, different values.' },
    pieces: [
      {
        note: '`throw new Error(text)` stops the parse and reports text, like a compiler error. `??` gives the right side when the left is undefined: past the last token, peek gives an "end" token.',
        code: `// A parser reads tokens in order: p holds them and i, the
// position of the next one.
function parserOf(source) {
  return { tokens: scan(source), i: 0 }
}
function peek(p) {
  return p.tokens[p.i] ?? { type: 'end', text: 'the end', at: -1 }
}
function take(p) {
  const t = peek(p)
  p.i = p.i + 1
  return t
}
// expect(p, text): the next token must be text.
function expect(p, text) {
  const t = take(p)
  if (t.text !== text) {
    throw new Error(\`expected \${text} but found \${t.text}\`)
  }
  return t
}

// parseTerm(p): a number, a name, or ( expression ).
function parseTerm(p) {
  const t = take(p)
  if (t.type === 'number') return { num: parseNumber(t.text) }
  if (t.type === 'name') return { name: t.text }
  if (t.text === '(') {
    const inside = parseExpr(p) // an expression in brackets
    expect(p, ')')
    return inside
  }
  throw new Error(\`unexpected \${t.text}\`)
}`,
      },
    ],
    flow: { id: 'parseExpr', after: 0, say: 'Step through `parseExpr` on "a - b - c": each round of the loop wraps the tree so far as the left part of a new node.' },
    turn: {
      know: 'A tree node for an operation is `{ op, left, right }`, with op `"+"` or `"-"`. Leaves are `{ num }` and `{ name }`. `peek(p).text` looks at the next token without taking it.',
      task: 'Write the expression rule.',
      needs: [
        'In **codes.js**, write `parseExpr(p)`.',
        'Start with `let left = parseTerm(p)`.',
        'While the next token is + or −: take it as op, parse the term after it as right, and make `left = { op, left, right }`. Then return left.',
      ],
      hint: '`while (peek(p).text === \'+\' || peek(p).text === \'-\') { const op = take(p).text; const right = parseTerm(p); left = { op, left, right } }`.',
      solution: `// parseExpr(p): term, then any number of + term or - term,
// grouped from the left: a - b - c is (a - b) - c.
function parseExpr(p) {
  let left = parseTerm(p)
  while (peek(p).text === '+' || peek(p).text === '-') {
    const op = take(p).text
    const right = parseTerm(p)
    left = { op, left, right } // the tree so far goes left
  }
  return left
}`,
    },
    checks: [
      { call: 'parseExpr(parserOf("7"))', expect: { num: 7 }, message: 'A single number.' },
      { call: 'parseExpr(parserOf("a + 2"))', expect: { op: '+', left: { name: 'a' }, right: { num: 2 } }, message: 'One operation.' },
      { call: 'parseExpr(parserOf("a - b - c"))', expect: { op: '-', left: { op: '-', left: { name: 'a' }, right: { name: 'b' } }, right: { name: 'c' } }, message: 'Grouped from the left.' },
      { call: 'parseExpr(parserOf("a - (b - c)"))', expect: { op: '-', left: { name: 'a' }, right: { op: '-', left: { name: 'b' }, right: { name: 'c' } } }, message: 'Brackets change the tree.' },
      { call: 'parseExpr(parserOf("((5))"))', expect: { num: 5 }, message: 'Brackets inside brackets.' },
      { call: '(() => { try { return parseExpr(parserOf("(1 + 2")) } catch (e) { return e.message } })()', expect: 'expected ) but found the end', message: 'A missing bracket is reported.' },
      { call: '(() => { try { return parseExpr(parserOf("1 + * 2")) } catch (e) { return e.message } })()', expect: 'unexpected *', message: 'A bad token is refused.' },
    ],
    tryIt: ['parseExpr(parserOf("(a + 1) - (b + 2)"))', 'parseExpr(parserOf("1 + 2 + 3 + 4"))', 'parserOf("a + b")'],
    quiz: [
      { q: 'Why does parseTerm call parseExpr?', options: ['The grammar says a term can be ( expression ), so brackets hold a whole expression', 'To loop', 'To save code', 'It doesn\'t'], answer: 0, why: 'Each rule is a function. A rule that mentions another rule calls its function, as deep as the brackets nest.' },
      { q: 'Why does a - b - c come out as (a - b) - c?', options: ['Each round of the loop puts the tree so far on the left of the new node', 'Subtraction is special', 'The scanner groups it', 'By chance'], answer: 0, why: 'After a − b is built, the next "- c" makes { op: "-", left: (a − b), right: c }.' },
      { q: 'What is the tree for?', options: ['It holds the structure the token list doesn\'t: what each operation applies to', 'Drawing', 'Speed', 'Storing tokens'], answer: 0, why: 'The interpreter and the compiler both work from the tree, never from the flat tokens.' },
    ],
    limit: 'A tree is a description. To get a value out of it, something has to walk it: work out the parts, then the whole.',
  },

  {
    id: 'fcu-4-3-evaluate', stage: STAGE, num: '4.3', minutes: 30,
    title: 'Walking the tree: an interpreter',
    makes: 'An evaluator that works out an expression\'s value from its tree, with variables',
    walk: [
      {"say": "Now get the value of a tree. A number is its own value. A name is looked up. An operation needs the values of its two parts first, then adds or subtracts them.", "ask": {"kind": "choice", "prompt": "\"Work out the two parts first\": how does the code do that?", "options": ["By calling the same evaluate function on each smaller part", "By a separate function for each depth", "By converting to assembly"], "answer": "By calling the same evaluate function on each smaller part", "hint": "Each part is itself a tree.", "why": "Each part is a smaller tree, so evaluate calls itself on it, until it reaches leaves. A function that calls itself on smaller pieces is **recursive**, and trees are what recursion is for."}},
      {"say": "Walk `a - (b - c)` with a = 10, b = 4, c = 1.", "ask": {"kind": "number", "prompt": "What value does it give?", "answer": 7, "hint": "The right part, b − c, first.", "why": "b − c = 3, and 10 − 3 = 7."}},
      {"say": "Tally's numbers live in 12 bits, like the second machine's words, so values wrap the same way: 4095 + 1 is 0 and 0 − 1 is 4095. That way the interpreter and the compiled program will agree exactly.", "ask": {"kind": "number", "prompt": "With a = 5 and b = 9, what does `(a + 1) - b` give?", "answer": 4093, "hint": "6 − 9 = −3, then wrap into 0 to 4095.", "why": "6 − 9 = −3, which wraps to 4096 − 3 = 4093, the machine's pattern for −3."}},
      {"say": "Variables live in an object from name to value. A variable that was never set counts as 0, which is what a `DATA 0` word holds. A program that runs a language by walking its trees like this is an **interpreter**: Python and JavaScript began as interpreters. Below you write wrap, a tree printer, and the evaluator."},
    ],
    board: [
      `To get the value of a tree: a number is its value; a name is looked up; an operation needs the values of its two parts first, then adds or subtracts them. "Work out the parts first" is the same function again on a smaller tree. A function that calls itself on smaller pieces until it reaches leaves is **recursive**, and trees are what recursion is for.

A program that runs a language by walking its trees, without making machine instructions, is an **interpreter**. Python and JavaScript started as interpreters.`,
      `Tally's numbers live in 12 bits, like the second machine's words, so the interpreter keeps values the same way: 4095 + 1 wraps to 0, and 0 − 1 wraps to 4095. Then, in lesson 4.6, the interpreter and the compiled program must agree exactly.

Variables live in an object, \`vars\`, from name to value. A variable never set counts as 0, which is what a \`DATA 0\` word holds.`,
    ],
    play: { widget: 'evaltree', say: 'The tree again, now with values. Set the variables, then step through the walk: leaves first, then each operation once both its parts are known.' },
    predict: { q: 'Evaluate "(a + 1) - b" with a = 5 and b = 9, as the machine would.', a: 'a + 1 = 6, then 6 − 9 = −3. In 12 bits that wraps to 4096 − 3 = 4093.' },
    pieces: [
      {
        note: 'A recursive function before you write one: `show` turns a tree back into text, with brackets showing the structure. It calls itself on the left and right parts.',
        code: `// wrap(x): keep a value in 12 bits, as the machine does.
function wrap(x) {
  return ((x % 4096) + 4096) % 4096
}

// show(node): a tree as text, every operation in brackets.
function show(node) {
  if ('num' in node) return String(node.num)
  if ('name' in node) return node.name
  return \`(\${show(node.left)} \${node.op} \${show(node.right)})\`
}`,
      },
    ],
    flow: { id: 'evaluate', after: 0, say: 'Step through `evaluate` on "(a + 1) - b": each call waits for its two parts before it can finish.' },
    turn: {
      know: '`\'num\' in node` is true when node has a key num. `vars[name] ?? 0` gives 0 for a variable that was never set.',
      task: 'Write the evaluator.',
      needs: [
        'In **codes.js**, write `evaluate(node, vars)`.',
        'A number: its value, wrapped. A name: `vars[name] ?? 0`.',
        'An operation: evaluate left, evaluate right, then add or subtract them, wrapped.',
      ],
      hint: 'Three ifs: num, name, and the rest. For the rest: `const l = evaluate(node.left, vars)`, the same for right, then `wrap(node.op === \'+\' ? l + r : l - r)`.',
      solution: `// evaluate(node, vars): the value of a tree, in 12 bits.
// An operation works out its two parts first: the same
// function, on smaller trees.
function evaluate(node, vars) {
  if ('num' in node) return wrap(node.num)
  if ('name' in node) return vars[node.name] ?? 0
  const left = evaluate(node.left, vars)
  const right = evaluate(node.right, vars)
  return wrap(node.op === '+' ? left + right : left - right)
}`,
    },
    checks: [
      { call: 'wrap(4097)', expect: 1, message: 'Past the top wraps round.' },
      { call: 'show(parseExpr(parserOf("a - b - c")))', expect: '((a - b) - c)', message: 'show makes the grouping visible.' },
      { call: 'evaluate(parseExpr(parserOf("2 + 3")), {})', expect: 5, message: 'A + node adds its two sides: 2 + 3 = 5.' },
      { call: 'evaluate(parseExpr(parserOf("a - b - c")), { a: 10, b: 4, c: 1 })', expect: 5, message: 'Minus groups from the left: (10 − 4) − 1 = 5, not 10 − (4 − 1).' },
      { call: 'evaluate(parseExpr(parserOf("a - (b - c)")), { a: 10, b: 4, c: 1 })', expect: 7, message: 'Brackets go first: 10 − (4 − 1) = 7.' },
      { call: 'evaluate(parseExpr(parserOf("(a + 1) - b")), { a: 5, b: 9 })', expect: 4093, message: '−3 in 12 bits.' },
      { call: 'evaluate(parseExpr(parserOf("unset + 2")), {})', expect: 2, message: 'A variable never set is 0.' },
    ],
    tryIt: ['evaluate(parseExpr(parserOf("4095 + 1")), {})', 'show(parseExpr(parserOf("1 + (2 - (3 + 4))")))', 'evaluate(parseExpr(parserOf("x - x")), { x: 77 })'],
    quiz: [
      { q: 'Why can evaluate handle brackets nested any depth?', options: ['It calls itself on each part, so every level of the tree is handled the same way', 'It has a loop per level', 'Brackets are removed first', 'It can\'t'], answer: 0, why: 'Recursion follows the tree down to its leaves and back up, however deep it goes.' },
      { q: 'Why wrap values at 4096?', options: ['So the interpreter gives exactly what the 12-bit machine will', 'JavaScript requires it', 'To save memory', 'Tally has no big numbers'], answer: 0, why: 'In 4.6 the interpreter is the reference the compiled program is checked against.' },
      { q: 'What makes this an interpreter rather than a compiler?', options: ['It works out values directly from the tree, without making instructions', 'It is slower', 'It uses recursion', 'It has variables'], answer: 0, why: 'A compiler would produce assembly that computes the value later, on the machine.' },
    ],
    limit: 'Expressions give values. A program also needs to **do** things: store into a variable, repeat, decide. Those are **statements**, and they need their own grammar rules.',
  },

  {
    id: 'fcu-4-4-statements', stage: STAGE, num: '4.4', minutes: 45,
    title: 'Statements: assign, while, if',
    makes: 'A parser for whole programs and an interpreter that runs them',
    walk: [
      {"say": "Expressions compute a value. Programs need **statements** that do things. Tally has three: `name = expression` sets a variable; `while condition { ... }` repeats its block while the condition holds; `if condition { ... }` runs its block once if it holds. A condition is true when it isn't 0, or it can be `a < b`.", "ask": {"kind": "number", "prompt": "`n = 4 out = 0 while n { out = out + n n = n - 1 }`. What is out at the end?", "answer": 10, "hint": "n goes 4, 3, 2, 1, and each is added to out.", "why": "4 + 3 + 2 + 1 = 10. When n reaches 0 the condition is false and the loop stops."}},
      {"say": "Statements need no separators: an expression ends where the next token can't continue it.", "ask": {"kind": "number", "prompt": "How many statements are in `x = 1 y = x + 1`?", "answer": 2, "hint": "After `x = 1`, can `y` continue the expression?", "why": "`1 y` can't be part of one expression, so the first statement ends at 1 and `y = x + 1` is the second."}},
      {"say": "`<` works the way the machine will do it (3.9): a < b when a − b, in 12 bits, has its top bit set.", "ask": {"kind": "choice", "prompt": "`a = 30 b = 75 out = a if out < b { out = b }`. What is out?", "options": ["75", "30"], "answer": "75", "hint": "Is 30 < 75?", "why": "30 < 75, so the block runs and out becomes 75: out is the bigger of the two."}},
      {"say": "`while` and `if` come out of the scanner as names, and the statement rule recognises them: they are **keywords**, names the language keeps for itself. Below you parse statements and whole programs, and run them."},
    ],
    board: [
      `Three kinds of statement, and their grammar:
- **assign**: \`name = expression\`
- **while**: \`while condition { statements }\`: repeat the block while the condition holds
- **if**: \`if condition { statements }\`: run the block once if it holds

A **condition** is an expression, true when it isn't 0, or \`expression < expression\`. A **program** is statements one after another until the tokens run out. Statements don't need separators: an expression ends where the next token can't continue it.`,
      `\`<\` works the way the machine will do it (lesson 3.9): a < b when a − b, in 12 bits, has its top bit set. That's honest about the machine's limit: comparing numbers more than 2047 apart gives the wrong answer here too.

Words like \`while\` and \`if\` come out of the scanner as names; the statement rule recognises them. They are **keywords**: names the language keeps for itself.`,
    ],
    play: { widget: 'interp', say: 'A Tally program and its variables. Step through it statement by statement: each condition tested, each assignment made, each loop going round.' },
    predict: { q: 'What are n and out after "n = 4 out = 0 while n { out = out + n n = n - 1 }"?', a: 'The loop runs while n isn\'t 0: out gets 4, 3, 2, 1 added: 10. n ends at 0.' },
    pieces: [
      {
        note: 'parseStatement and parseBlock call each other, like parseTerm and parseExpr: a block holds statements, and a while or if holds a block.',
        code: `// parseCond(p): an expression, or expression < expression.
function parseCond(p) {
  const left = parseExpr(p)
  if (peek(p).text !== '<') return left
  take(p)
  return { op: '<', left, right: parseExpr(p) }
}

// parseBlock(p): { statements }.
function parseBlock(p) {
  expect(p, '{')
  const body = []
  while (peek(p).text !== '}') {
    if (peek(p).type === 'end') expect(p, '}') // the error
    body.push(parseStatement(p))
  }
  take(p)
  return body
}

// parseStatement(p): name = expr, while / if cond { ... }.
function parseStatement(p) {
  const t = take(p)
  if (t.text === 'while' || t.text === 'if') {
    const cond = parseCond(p)
    return { kind: t.text, cond, body: parseBlock(p) }
  }
  if (t.type !== 'name') throw new Error(\`unexpected \${t.text}\`)
  expect(p, '=')
  return { kind: 'assign', name: t.text, value: parseExpr(p) }
}

// parseProgram(source): every statement, to the end.
function parseProgram(source) {
  const p = parserOf(source)
  const program = []
  while (peek(p).type !== 'end') program.push(parseStatement(p))
  return program
}

// test(cond, vars): a < b is true when a - b has its top bit
// set, as JNEG sees it. An expression is true when it isn't 0.
function test(cond, vars) {
  if (cond.op !== '<') return evaluate(cond, vars) !== 0
  const a = evaluate(cond.left, vars)
  const b = evaluate(cond.right, vars)
  return wrap(a - b) >= 2048 // top bit set
}`,
      },
    ],
    flow: { id: 'execute', after: 0, say: 'Step through `execute`, the statement runner you write next, on a short loop.' },
    turn: {
      know: 'A statement is `{ kind: "assign", name, value }` or `{ kind: "while" or "if", cond, body }`, where body is a list of statements. `execute` can call itself to run a body. A loop that never ends would hang the page, so count the rounds and give up after 10000.',
      task: 'Write the statement runner.',
      needs: [
        'In **codes.js**, write `execute(statements, vars)`, which changes vars and returns it.',
        'assign: `vars[name] = evaluate(value, vars)`. if: run the body once if `test(cond, vars)`.',
        'while: run the body while the test holds; after 10000 rounds, `throw new Error(\'loop ran 10000 times\')`.',
      ],
      hint: '`for (const s of statements)`, three ifs on s.kind. For while: `let rounds = 0; while (test(s.cond, vars)) { execute(s.body, vars); rounds = rounds + 1; if (rounds > 10000) throw ... }`.',
      solution: `// execute(statements, vars): run statements in order.
function execute(statements, vars) {
  for (const s of statements) {
    if (s.kind === 'assign') vars[s.name] = evaluate(s.value, vars)
    if (s.kind === 'if' && test(s.cond, vars)) execute(s.body, vars)
    if (s.kind === 'while') {
      let rounds = 0
      while (test(s.cond, vars)) {
        execute(s.body, vars)
        rounds = rounds + 1
        if (rounds > 10000) throw new Error('loop ran 10000 times')
      }
    }
  }
  return vars
}`,
    },
    checks: [
      { call: 'parseProgram("x = 1 y = x + 1").length', expect: 2, message: 'Two statements, no separator needed.' },
      { call: 'parseProgram("if a < 3 { b = 1 }")', expect: [{ kind: 'if', cond: { op: '<', left: { name: 'a' }, right: { num: 3 } }, body: [{ kind: 'assign', name: 'b', value: { num: 1 } }] }], message: 'An if with a condition and a block.' },
      { call: 'test(parseCond(parserOf("3 < 5")), {})', expect: true, message: '3 − 5 is negative.' },
      { call: 'execute(parseProgram("x = 5 y = x + x"), {})', expect: { x: 5, y: 10 }, message: 'Assignments in order.' },
      { call: 'execute(parseProgram("n = 4 out = 0 while n { out = out + n n = n - 1 }"), {})', expect: { n: 0, out: 10 }, message: '4 + 3 + 2 + 1.' },
      { call: 'execute(parseProgram("a = 30 b = 75 out = a if out < b { out = b }"), {}).out', expect: 75, message: '30 < 75, so the if\'s body runs and out becomes 75.' },
      { call: 'execute(parseProgram("a = 80 b = 75 out = a if out < b { out = b }"), {}).out', expect: 80, message: 'The if didn\'t.' },
      { call: '(() => { try { return execute(parseProgram("x = 1 while x { }"), {}) } catch (e) { return e.message } })()', expect: 'loop ran 10000 times', message: 'A loop that never ends is stopped.' },
    ],
    tryIt: ['execute(parseProgram("a = 0 b = 1 n = 10 while n { t = a + b a = b b = t n = n - 1 }"), {})', 'parseProgram("while i < 3 { i = i + 1 }")', 'execute(parseProgram("x = 0 - 1"), {})'],
    quiz: [
      { q: 'How does "x = 1 y = 2" parse without a separator?', options: ['The expression 1 ends because y can\'t continue it, so the next statement starts', 'Line breaks are needed', 'The scanner adds separators', 'It doesn\'t'], answer: 0, why: 'parseExpr only goes on while it sees + or −. A name ends it.' },
      { q: 'Why does test use the top bit for a < b?', options: ['To give exactly what JNEG will give on the machine', 'It is faster', 'JavaScript has no <', 'For negative numbers only'], answer: 0, why: 'The compiled program will compare with SUB and JNEG. The interpreter must agree, limit included.' },
      { q: 'Why does execute stop a loop after 10000 rounds?', options: ['A loop whose condition never fails would freeze the page', 'Tally allows only 10000', 'For speed', 'The machine has 10000 words'], answer: 0, why: 'No program can tell in general whether another will stop. A limit is the practical answer.' },
    ],
    limit: 'The interpreter runs Tally, but it is JavaScript doing the work. Could Tally run on **your** machine, the one built from gates? It only understands its 15 instructions. Something has to translate.',
  },

  {
    id: 'fcu-4-5-compile', stage: STAGE, num: '4.5', minutes: 45,
    title: 'A compiler: trees to assembly',
    makes: 'A compiler from Tally expressions and assignments to second-machine assembly',
    walk: [
      {"say": "The interpreter works out values while the program runs. A **compiler** does something different: it writes instructions that will work the values out later, on the machine. Walk the same tree, but give back lines of assembly that leave the value in a.", "ask": {"kind": "choice", "prompt": "What should the compiler write for the name x?", "options": ["LOAD x", "The value of x", "STORE x"], "answer": "LOAD x", "hint": "The compiler doesn't know x's value; the running program will.", "why": "`LOAD x` brings x into a when the program runs. Every variable becomes a `DATA 0` word labelled with its name."}},
      {"say": "An operation is the hard part, because the machine has one register. For `2 + 3`: work out the **right** part first and park it in a spare word, a **temporary**; then work out the left part into a; then ADD the parked value.", "ask": {"kind": "choice", "prompt": "Which lines does `2 + 3` compile to?", "options": ["LOADI 3, STORE _t0, LOADI 2, ADD _t0", "LOADI 2, ADD 3", "LOADI 2, LOADI 3, ADD"], "answer": "LOADI 3, STORE _t0, LOADI 2, ADD _t0", "hint": "Right part first, parked in _t0.", "why": "3 goes into _t0, then a gets 2, then ADD _t0 makes 5. ADD can only add a memory word to a, so the right part must be in memory first."}},
      {"say": "Brackets inside brackets need care.", "ask": {"kind": "choice", "prompt": "Why does each depth of the tree get its own temporary?", "options": ["So a value parked at one depth isn't overwritten while a deeper bracket is worked out", "To make the program shorter", "Because the machine has many registers"], "answer": "So a value parked at one depth isn't overwritten while a deeper bracket is worked out", "hint": "In `a - (b - (c - d))`, how many values are waiting at once?", "why": "Each level parks a value while it works out the next one down. With one temporary, the deeper level would overwrite it."}},
      {"say": "The compiler's own labels start with _ (`_t0`, `_L1`), which Tally names can't, so they never clash with yours. A statement `x = expression` is the expression's lines, then `STORE x`. Below you compile expressions and assignments, and run the results on your processor."},
    ],
    board: [
      `An interpreter works out values. A **compiler** writes instructions that will work them out later. Walk the same tree, but instead of numbers, give back **lines of assembly** that leave the value in a.

A number is \`LOADI n\` (or a DATA word if it is over 255). A name is \`LOAD name\`, and every variable becomes a \`DATA 0\` word with its name as the label. An operation is the hard part: the machine has one register. Work out the **right** part first and park it in a spare word, a **temporary**; then work out the left part into a; then \`ADD\` or \`SUB\` the parked value. Each depth of the tree gets its own temporary, so brackets inside brackets don't overwrite each other.`,
      `Statements become instructions too: \`x = expression\` is the expression's lines, then \`STORE x\`. Like the processor's EXEC2, the compiler keeps **a table**, COMPILE, from statement kind to a function giving its lines, so the next lesson can add while and if as entries.

The compiler's own labels start with _ (\`_t0\`, \`_k300\`), which Tally names can't, so they can never clash with yours.`,
    ],
    play: { widget: 'compiler', say: 'Tally on the left, the assembly your compiler writes in the middle, the machine running it on the right. Step through to see which lines each statement became.' },
    predict: { q: 'What assembly does "y = x - 1" become?', a: 'Right part first: LOADI 1, STORE _t0. Then the left part: LOAD x. Then SUB _t0, and STORE y. After HALT come y: DATA 0, x: DATA 0 and _t0: DATA 0.' },
    pieces: [
      {
        note: '`set.add(x)` adds x to a Set, a list with no repeats that remembers the order things were added. `Math.max` keeps the largest.',
        code: `// newContext(): what the compiler learns as it goes: the
// variables, constants and temporaries the program needs.
function newContext() {
  return { vars: new Set(), consts: new Set(), temps: 0, labels: 0 }
}

// compileExpr(node, ctx, depth): lines that leave the value
// in a. For left op right: right first, parked in temporary
// _t(depth); then left into a; then ADD or SUB the parked
// value. Deeper levels use deeper temporaries.
function compileExpr(node, ctx, depth) {
  if ('num' in node) {
    const n = wrap(node.num)
    if (n <= 255) return [\`LOADI \${n}\`]
    ctx.consts.add(n) // too big for an argument: a DATA word
    return [\`LOAD _k\${n}\`]
  }
  if ('name' in node) {
    ctx.vars.add(node.name)
    return [\`LOAD \${node.name}\`]
  }
  const temp = \`_t\${depth}\`
  ctx.temps = Math.max(ctx.temps, depth + 1)
  return [
    ...compileExpr(node.right, ctx, depth + 1),
    \`STORE \${temp}\`,
    ...compileExpr(node.left, ctx, depth + 1),
    \`\${node.op === '+' ? 'ADD' : 'SUB'} \${temp}\`,
  ]
}

// COMPILE: the lines for each kind of statement.
const COMPILE = {}
COMPILE.assign = (s, ctx) => {
  ctx.vars.add(s.name)
  return [...compileExpr(s.value, ctx, 0), \`STORE \${s.name}\`]
}

// compileBlock(statements, ctx): their lines, in order.
function compileBlock(statements, ctx) {
  return statements.flatMap(s => {
    const rule = COMPILE[s.kind]
    if (!rule) throw new Error(\`can't compile \${s.kind} yet\`)
    return rule(s, ctx)
  })
}`,
      },
    ],
    flow: { id: 'compileExpr', after: 0, say: 'Step through `compileExpr` on "a - (b + 1)": the lines it gives back, and which temporary each level parks its right part in.' },
    turn: {
      know: '`for (const name of set)` visits a Set in the order things were added. The result must be one text with a line break between lines, ready for `assembleFor(text, assembleWith2)`.',
      task: 'Write the compiler\'s top: a whole program to assembly.',
      needs: [
        'In **codes.js**, write `compile(source)`.',
        'Make a context, then the lines of `compileBlock(parseProgram(source), ctx)`, then `HALT`.',
        'Then the data: `name: DATA 0` for each variable, `_t0: DATA 0` up to the number of temporaries, and `_kN: DATA N` for each constant. Join with line breaks.',
      ],
      hint: '`lines.push(\'HALT\')`, then three loops pushing DATA lines, then `return lines.join(\'\\n\')`.',
      solution: `// compile(source): Tally → assembly for the second machine:
// the statements, HALT, then one DATA word for every
// variable, temporary and constant.
function compile(source) {
  const ctx = newContext()
  const lines = compileBlock(parseProgram(source), ctx)
  lines.push('HALT')
  for (const name of ctx.vars) lines.push(\`\${name}: DATA 0\`)
  for (let d = 0; d < ctx.temps; d = d + 1) {
    lines.push(\`_t\${d}: DATA 0\`)
  }
  for (const n of ctx.consts) lines.push(\`_k\${n}: DATA \${n}\`)
  return lines.join('\\n')
}`,
    },
    checks: [
      { call: 'compileExpr(parseExpr(parserOf("x")), newContext(), 0)', expect: ['LOAD x'], message: 'A name is a LOAD.' },
      { call: 'compileExpr(parseExpr(parserOf("2 + 3")), newContext(), 0)', expect: ['LOADI 3', 'STORE _t0', 'LOADI 2', 'ADD _t0'], message: 'Right first, parked, then left, then ADD.' },
      { call: 'compile("x = 2 + 3")', expect: 'LOADI 3\nSTORE _t0\nLOADI 2\nADD _t0\nSTORE x\nHALT\nx: DATA 0\n_t0: DATA 0', message: 'A whole program.' },
      { call: 'outOf(compile("a = 7 b = a + a out = b - 4"), 100)', expect: 10, message: 'Compiled, assembled, run on your machine.' },
      { call: 'outOf(compile("out = 10 - (4 - 1)"), 100)', expect: 7, message: 'Brackets use a deeper temporary.' },
      { call: 'outOf(compile("out = 1000 + 2000"), 100)', expect: 3000, message: 'Big numbers become DATA words.' },
      { call: '(() => { try { return compile("while x { }") } catch (e) { return e.message } })()', expect: 'can\'t compile while yet', message: 'No entry for while until the next lesson.' },
    ],
    tryIt: ['compile("y = x - 1")', 'compile("out = a - (b - (c - d))")', 'runText2(compile("a = 5 out = a + a + a"), 100).steps'],
    quiz: [
      { q: 'Why does the compiler work out the right part first?', options: ['The machine can only ADD or SUB a word from memory to a, so the right part must be parked in memory before the left part fills a', 'Right is more important', 'To match the interpreter', 'By accident'], answer: 0, why: 'With one register, the left value must end in a and the right one in a memory word. Doing right first parks it before a is needed.' },
      { q: 'Why does each depth have its own temporary?', options: ['Inner parts are worked out while an outer part is still parked; one word would be overwritten', 'To save memory', 'The assembler needs it', 'It doesn\'t'], answer: 0, why: 'In a − (b + 1), the top level parks b + 1 in _t0. Working out b + 1 itself parks the 1, so it needs a different word: _t1.' },
      { q: 'Why do compiler labels start with _?', options: ['Tally names can\'t, so they never clash with the program\'s variables', 'The assembler needs it', 'Style', 'They are private'], answer: 0, why: 'kindOf doesn\'t count _ as a letter, so no Tally variable can be called _t0.' },
    ],
    limit: 'Straight-line programs compile. A while loop needs the compiled code to **jump**: back to the test, and past the body when the test fails. JZ, JNEG and JUMP are there; the compiler has to place them and invent labels for them.',
  },

  {
    id: 'fcu-4-6-control', stage: STAGE, num: '4.6', minutes: 45,
    title: 'Compiling loops and decisions',
    makes: 'while and if in the compiler, checked against the interpreter, and the stage gate',
    walk: [
      {"say": "Loops and decisions are what make a compiler worth having. A while loop as assembly always has the same shape: a label at the top; the test, and if it's false, a jump to a label after the end; the body; a JUMP back to the top; the end label.", "ask": {"kind": "choice", "prompt": "For `while n { ... }`, which instruction leaves the loop when n is 0?", "options": ["JZ end", "JNEG end", "JUMP end"], "answer": "JZ end", "hint": "A plain condition is false when it is 0.", "why": "Compile n, then JZ end: when n is 0 the jump skips the body. Every loop in every compiled language has this shape underneath."}},
      {"say": "For `a < b`, compile `a - b`, which is negative when the condition is true. The machine has JNEG, but no \"jump if not negative\".", "ask": {"kind": "choice", "prompt": "How can the loop jump to its end when a − b is NOT negative?", "options": ["JNEG yes, then JUMP end, then the label yes:", "JZ end", "There's no way"], "answer": "JNEG yes, then JUMP end, then the label yes:", "hint": "Use one jump to hop over another.", "why": "If negative, JNEG hops over the JUMP end into the body; otherwise the JUMP end runs. One jump over another builds the missing instruction."}},
      {"say": "A program can have many loops, so the compiler makes up fresh label names, `_L1`, `_L2`, and so on.", "ask": {"kind": "choice", "prompt": "How is an if compiled, compared with a while?", "options": ["The same, without the jump back to the top", "With two jump backs", "Completely differently"], "answer": "The same, without the jump back to the top", "hint": "An if runs its block at most once.", "why": "Test, jump past if false, body, end label: a while without the JUMP back."}},
      {"say": "How do you know the compiler is right? For any program, the machine running the compiled code must leave every variable exactly as the interpreter does. That's how real compilers are tested, on many programs. Below you compile while and if, and test them that way."},
    ],
    board: [
      `A while loop as assembly has a fixed shape. A label at the top. The test: if it's false, jump to a label after the end. The body. A JUMP back to the top. The end label. Every loop in every compiled language has this shape underneath.

The test compiles two ways. A plain expression is false when it's 0: compile it, then \`JZ end\`. For \`a < b\`, compile \`a - b\`; it's true when negative. The machine has JNEG (jump if negative) but no "jump if not negative", so: \`JNEG yes\`, \`JUMP end\`, \`yes:\`. One jump over another.`,
      `Jump targets need names, and a program can have many loops, so the compiler makes up fresh ones: \`_L1\`, \`_L2\`, ... counting in the context.

An if is a while without the jump back. Then the real test of a compiler: for any program, the machine running the compiled code must leave every variable exactly as the interpreter does. That's how real compilers are tested, on many programs.`,
    ],
    play: { widget: 'compiler2', say: 'Loops and decisions compiled. Step through and watch each while become a label, a test with a jump out, the body and a jump back. Run it on the machine and compare with the interpreter.' },
    predict: { q: 'Sketch the assembly for "while n { n = n - 1 }".', a: '_L1: LOAD n, JZ _L2, then the body: LOADI 1, STORE _t0, LOAD n, SUB _t0, STORE n, then JUMP _L1, and _L2: before HALT.' },
    pieces: [
      {
        note: 'Labels on lines of their own, like `_L2:`, name the next word, as in lesson 3.3.',
        code: `// newLabel(ctx): a fresh name for a jump target.
function newLabel(ctx) {
  ctx.labels = ctx.labels + 1
  return \`_L\${ctx.labels}\`
}

// jumpIfFalse(cond, ctx, target): lines that carry on when
// cond holds and jump to target when it doesn't.
function jumpIfFalse(cond, ctx, target) {
  if (cond.op !== '<') {
    return [...compileExpr(cond, ctx, 0), \`JZ \${target}\`]
  }
  const yes = newLabel(ctx) // a < b holds when a - b < 0
  const diff = { op: '-', left: cond.left, right: cond.right }
  return [...compileExpr(diff, ctx, 0),
    \`JNEG \${yes}\`, \`JUMP \${target}\`, \`\${yes}:\`]
}

// while: test at the top, jump out when false, the body,
// then back to the test.
COMPILE.while = (s, ctx) => {
  const top = newLabel(ctx)
  const end = newLabel(ctx)
  return [\`\${top}:\`, ...jumpIfFalse(s.cond, ctx, end),
    ...compileBlock(s.body, ctx), \`JUMP \${top}\`, \`\${end}:\`]
}`,
      },
    ],
    flow: { id: 'compileWhile', after: 0, say: 'Step through compiling a while loop: each piece of the fixed shape, and the labels it invents.' },
    turn: {
      know: 'An if has the shape of a while without the top label and the jump back: the test with a jump to the end when false, the body, the end label.',
      task: 'Give the compiler its last entry: if.',
      needs: [
        'In **codes.js**, add `COMPILE.if = (s, ctx) => { ... }`.',
        'Make a fresh end label, then return the lines of `jumpIfFalse(s.cond, ctx, end)`, the body\'s lines, and `end:`.',
      ],
      hint: '`const end = newLabel(ctx)` and `return [...jumpIfFalse(s.cond, ctx, end), ...compileBlock(s.body, ctx), \`${end}:\`]`.',
      solution: `// if: the test, jumping past the body when false.
COMPILE.if = (s, ctx) => {
  const end = newLabel(ctx)
  return [...jumpIfFalse(s.cond, ctx, end),
    ...compileBlock(s.body, ctx), \`\${end}:\`]
}`,
    },
    checks: [
      { call: 'outOf(compile("x = 6 y = 7 out = 0 while y { out = out + x y = y - 1 }"), 2000)', expect: 42, message: 'Multiply, in Tally, compiled.' },
      { call: 'outOf(compile("a = 30 b = 75 c = 41 out = a if out < b { out = b } if out < c { out = c }"), 200)', expect: 75, message: 'The largest of three.' },
      { call: 'outOf(compile("a = 90 b = 75 out = 0 if b < a { out = 1 }"), 200)', expect: 1, message: 'A true < condition.' },
      { call: 'outOf(compile("a = 0 b = 1 n = 10 while n { t = a + b a = b b = t n = n - 1 } out = a"), 5000)', expect: 55, message: 'Fibonacci: the 10th number.' },
      { call: 'outOf(compile("i = 0 out = 0 while i < 10 { if i < 5 { out = out + i } i = i + 1 }"), 5000)', expect: 10, message: 'An if inside a while: 0 + 1 + 2 + 3 + 4.' },
      { call: '(src => outOf(compile(src), 5000) === execute(parseProgram(src), {}).out)("n = 12 out = 1 while n { out = out + out n = n - 1 } out = out - 1")', expect: true, message: 'The machine and the interpreter agree (2¹² − 1 wraps to 4095).' },
    ],
    tryIt: ['compile("while n { n = n - 1 }")', 'compile("if a < b { m = b }")', 'runText2(compile("x = 6 y = 7 out = 0 while y { out = out + x y = y - 1 }"), 2000).steps'],
    quiz: [
      { q: 'Why does a < b compile to JNEG then JUMP?', options: ['The machine can jump when negative but not when not negative, so it jumps over a jump', 'For speed', 'JNEG needs a partner', 'To make labels'], answer: 0, why: 'True (negative) jumps over "JUMP end" into the body; false falls into "JUMP end".' },
      { q: 'Why does the compiler invent labels like _L3?', options: ['Every loop and if needs its own jump targets, and a program can have many', 'The assembler needs numbers', 'To hide them', 'For the interpreter'], answer: 0, why: 'newLabel counts in the context so no two targets share a name.' },
      { q: 'How do you know the compiler is right?', options: ['Run programs both ways and check the machine leaves what the interpreter does', 'It assembles', 'It is short', 'You can\'t'], answer: 0, why: 'The interpreter is simple enough to trust; the compiler is checked against it, program by program.' },
    ],
    limit: 'Tally compiles to your machine, made from your gates. It has no lists and no functions yet, and the code is slow: every + parks a temporary. How fast is a program, and how would you know? That is the next question.',
  },
]
