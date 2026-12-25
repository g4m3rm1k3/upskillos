// Stage 4, second half: a real language. Tally of 4.1–4.6 has whole numbers, + and -, while and if: no
// multiplication, no functions, no lists, no text. Here the learner grows it into Tally 2, the way stage 3
// grew a second machine: new versions of the scanner, parser, interpreter and compiler that reuse
// everything from before. Products before sums; statements for functions, lists and text; an interpreter
// where every call gets its own variables; list items compiled as worked-out addresses; calls compiled
// with the stack keeping each call's words safe, so recursion works; a library written in Tally itself
// for * and /; and a gate where the learner's own machine writes a number as text.

const STAGE = 'Stage 4 · A real language'

export const stage6b = [
  {
    id: 'fcu-4-8-products', stage: STAGE, num: '4.8', minutes: 40,
    title: 'Products before sums: a grammar with levels',
    makes: 'A scanner for Tally 2, and a parser where * and / bind tighter than + and -, with calls and list items',
    walk: [
      {"say": "Tally can add and subtract, nothing more. Real programs multiply, call functions, and keep lists. Each of those starts as new **symbols** the scanner must know: `*` and `/`, brackets `[` `]` for lists, commas between values, and quotes around text.", "ask": {"kind": "number", "prompt": "In 2 + 3 * 4, what does ordinary arithmetic give?", "answer": 14, "hint": "Multiply before adding.", "why": "3 × 4 = 12 first, then 2 + 12 = 14. Not (2 + 3) × 4 = 20."}},
      {"say": "So the parser must build the tree with 3 * 4 **inside** the +: + at the top, its right side the product. Then evaluating, which always works out both sides of a node first (4.3), does the multiplication first.", "ask": {"kind": "choice", "prompt": "Which tree gives 14?", "options": ["(2 + (3 * 4))", "((2 + 3) * 4)"], "answer": "(2 + (3 * 4))", "hint": "The innermost brackets are worked out first.", "why": "3 * 4 sits deepest, so it is done first: 2 + 12 = 14."}},
      {"say": "The trick is **levels**. An expression is products joined by + or -. A product is terms joined by * or /. A term is a number, a name, or something in brackets. Each level calls the one below for its pieces, so a product is finished before any + ever sees it.", "ask": {"kind": "choice", "prompt": "Reading 2 * 3 + 4, what does the product level hand back first?", "options": ["2 * 3", "2", "3 + 4"], "answer": "2 * 3", "hint": "It keeps going while it sees * or /.", "why": "It reads 2, sees *, reads 3, then sees + and stops: (2 * 3). The expression level then adds 4."}},
      {"say": "Same-level operations group from the **left**, as + and - did: 8 / 4 / 2 is (8 / 4) / 2.", "ask": {"kind": "number", "prompt": "What is 8 / 4 / 2?", "answer": 1, "hint": "(8 / 4) first.", "why": "8 / 4 = 2, then 2 / 2 = 1. Grouping from the right, 8 / (4 / 2), would give 4."}},
      {"say": "Two new kinds of term. A name followed by `(` is a **call**: f(1, x) is the name f and a list of arguments. A name followed by `[` is a **list item**: xs[i + 1] is the list xs and the position i + 1.", "ask": {"kind": "number", "prompt": "In f(1, x + 2, y), how many arguments are there?", "answer": 3, "hint": "Count what the commas separate.", "why": "Three: 1, x + 2 and y. Each argument is a whole expression."}},
      {"say": "Below you write the new scanner and the term level, then the two levels that give Tally 2 its order of operations."},
    ],
    board: [
      `Tally 2 adds \`*\`, \`/\`, list brackets, commas and "text" in quotes, so the scanner learns those symbols, and a quoted piece of text becomes one token.

The order of operations comes from **levels** in the grammar. An **expression** is products joined by + or -. A **product** is terms joined by * or /. A **term** is a number, a name, a call \`f(a, b)\`, a list item \`xs[i]\`, or an expression in brackets. Each level asks the level below for its pieces, so a product is complete before the + above it sees it: 2 + 3 * 4 becomes (2 + (3 * 4)).`,
      `Operations on the same level group from the left: 8 / 4 / 2 is (8 / 4) / 2. Brackets reset everything: inside ( ) the parser starts again at the expression level. This is the same recursive descent as 4.2, with one more level.`,
    ],
    play: { widget: 'tally2tree', say: 'Type an expression and see the tree your parser builds. The deepest node is worked out first: compare 2 + 3 * 4 with (2 + 3) * 4.' },
    predict: { q: 'What tree does 1 + 2 * 3 - 4 make?', a: '((1 + (2 * 3)) - 4): the product 2 * 3 is finished first, then + and - group from the left.' },
    pieces: [
      {
        note: 'kindOf2 adds Tally 2\'s symbols and leaves everything else to kindOf (4.1). In scan2, `source.indexOf(\'"\', i + 1)` finds the closing quote.',
        code: `// kindOf2(ch): kindOf, plus the symbols Tally 2 adds.
function kindOf2(ch) {
  if ('*/[],"'.includes(ch)) return 'symbol'
  return kindOf(ch)
}

// scan2(source): scan (4.1) with kindOf2. Text in quotes is
// one token: "Hi" → { type: 'text', text: 'Hi' }.
function scan2(source) {
  const out = []
  let i = 0
  while (i < source.length) {
    const kind = kindOf2(source[i])
    if (kind === 'space') {
      i = i + 1
    } else if (source[i] === '"') {
      const end = source.indexOf('"', i + 1)
      if (end === -1) throw new Error('a " that never closes')
      const text = source.slice(i + 1, end)
      out.push({ type: 'text', text, at: i })
      i = end + 1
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
      {
        note: '`item` is a function passed in, so one parseList reads arguments (expressions), parameters (names) and list values (numbers).',
        code: `// parseList(p, close, item): item, item, … up to close.
function parseList(p, close, item) {
  const items = []
  while (peek(p).text !== close) {
    if (items.length > 0) expect(p, ',')
    items.push(item(p))
  }
  take(p)
  return items
}

// parseTerm2(p): a number, a name, a call f(a, b), a list
// item xs[i], or ( expression ).
function parseTerm2(p) {
  const t = take(p)
  if (t.type === 'number') return { num: parseNumber(t.text) }
  if (t.type === 'name' && peek(p).text === '(') {
    take(p)
    return { call: t.text, args: parseList(p, ')', parseExpr2) }
  }
  if (t.type === 'name' && peek(p).text === '[') {
    take(p)
    const at = parseExpr2(p)
    expect(p, ']')
    return { index: t.text, at }
  }
  if (t.type === 'name') return { name: t.text }
  if (t.text === '(') {
    const inside = parseExpr2(p)
    expect(p, ')')
    return inside
  }
  throw new Error('unexpected ' + t.text)
}

// expr2(source): a whole expression, from text.
function expr2(source) {
  return parseExpr2({ tokens: scan2(source), i: 0 })
}

// show2(node): show (4.3), with calls and list items.
function show2(node) {
  if ('call' in node) {
    return node.call + '(' + node.args.map(show2).join(', ') + ')'
  }
  if ('index' in node) return node.index + '[' + show2(node.at) + ']'
  if (!('op' in node)) return show(node)
  return '(' + show2(node.left) + ' ' + node.op + ' ' +
    show2(node.right) + ')'
}`,
      },
    ],
    flow: { id: 'parseProduct', after: 1, say: 'Step through `parseProduct` on a row of * and /: the tree so far always goes on the left.' },
    turn: {
      know: 'parseExpr (4.2) read a term, then while the next token was + or -, took it and read another term, putting the tree so far on the left. Here the same loop happens twice: once with terms and * or /, once with products and + or -.',
      task: 'Write the two levels that give Tally 2 its order of operations.',
      needs: [
        'In **codes.js**, write `parseProduct(p)`: `parseTerm2`, then while the next token is `*` or `/`, take it and another `parseTerm2`, making `{ op, left, right }` with the tree so far as `left`.',
        'Write `parseExpr2(p)`: the same loop with `parseProduct` for the pieces and `+` or `-` for the operations.',
      ],
      hint: 'Copy the shape of parseExpr from 4.2. In parseProduct the pieces come from `parseTerm2(p)`; in parseExpr2 they come from `parseProduct(p)`.',
      solution: `// parseProduct(p): term, then any number of * term or
// / term, grouped from the left.
function parseProduct(p) {
  let left = parseTerm2(p)
  while (peek(p).text === '*' || peek(p).text === '/') {
    const op = take(p).text
    left = { op, left, right: parseTerm2(p) }
  }
  return left
}

// parseExpr2(p): products joined by + and -. A product is
// finished before any + sees it, so * binds tighter.
function parseExpr2(p) {
  let left = parseProduct(p)
  while (peek(p).text === '+' || peek(p).text === '-') {
    const op = take(p).text
    left = { op, left, right: parseProduct(p) }
  }
  return left
}`,
    },
    checks: [
      { call: 'scan2(\'x * "Hi" [1, 2]\').map(t => t.type)', expect: ['name', 'symbol', 'text', 'symbol', 'number', 'symbol', 'number', 'symbol'], message: 'The quoted text is one token; * [ , ] are symbols.' },
      { call: 'show2(expr2("2 + 3 * 4"))', expect: '(2 + (3 * 4))', message: 'The product sits inside the sum.' },
      { call: 'show2(expr2("2 * 3 + 4"))', expect: '((2 * 3) + 4)', message: 'The product is finished before + sees it.' },
      { call: 'show2(expr2("8 / 4 / 2"))', expect: '((8 / 4) / 2)', message: 'Same level: grouped from the left.' },
      { call: 'show2(expr2("(2 + 3) * 4"))', expect: '((2 + 3) * 4)', message: 'Brackets start again at the expression level.' },
      { call: 'show2(expr2("1 + 2 * 3 - 4"))', expect: '((1 + (2 * 3)) - 4)', message: 'Products first, then + and - from the left.' },
      { call: 'expr2("f(1, x)")', expect: { call: 'f', args: [{ num: 1 }, { name: 'x' }] }, message: 'A call: its name and its arguments.' },
      { call: 'show2(expr2("xs[i + 1] * 2"))', expect: '(xs[(i + 1)] * 2)', message: 'A list item is a term, so it can be multiplied.' },
    ],
    tryIt: ['show2(expr2("a * b + c * d"))', 'show2(expr2("f(2 * x, g(y))"))', 'expr2("xs[0]")', 'scan2(\'"a b" + 1\')'],
    quiz: [
      { q: 'Why does 2 + 3 * 4 come out as (2 + (3 * 4))?', options: ['The product level finishes 3 * 4 before the + above it takes it as its right side', 'Multiplication is written first', 'The scanner reorders the tokens', 'Because 3 * 4 is bigger'], answer: 0, why: 'parseExpr2 asks parseProduct for its right side, and parseProduct keeps going through the *, so the whole product comes back as one piece.' },
      { q: 'How does the parser tell xs[1] from x?', options: ['After a name it looks at the next token: ( means a call, [ means a list item', 'List names are longer', 'The scanner marks lists', 'It cannot'], answer: 0, why: 'One token of looking ahead decides: peek(p) after the name.' },
      { q: 'What does (2 + 3) * 4 do differently?', options: ['Brackets make the parser start again at the expression level inside them, so the sum is one term', 'Nothing', 'It multiplies first anyway', 'It is an error'], answer: 0, why: 'parseTerm2 reads ( expression ), so the whole sum becomes a single term for the product.' },
    ],
    limit: 'Expressions can now hold calls and list items, but nothing defines a function or makes a list yet. Tally 2 needs new **statements**.',
  },

  {
    id: 'fcu-4-9-statements', stage: STAGE, num: '4.9', minutes: 40,
    title: 'Statements for functions, lists and text',
    makes: 'A parser for whole Tally 2 programs: fn, return, calls, lists, text and stores into list items',
    walk: [
      {"say": "Tally's statements were `x = expression`, `while` and `if`. A real language needs five more: define a function, give back a value, call a function on its own, make a list, and change one item of a list.", "ask": {"kind": "choice", "prompt": "Which line defines a function?", "options": ["fn sq(n) { return n * n }", "sq(5)", "s = sq(5)"], "answer": "fn sq(n) { return n * n }", "hint": "Which one has a body in braces?", "why": "`fn name(parameters) { body }` defines it. `sq(5)` calls it, and `s = sq(5)` calls it and keeps the answer."}},
      {"say": "The word after `fn` is the name, then the **parameters** in brackets: names that will hold the values each call passes in. `return expression` ends the call and gives that value back.", "ask": {"kind": "number", "prompt": "fn add3(a, b, c) { return a + b + c }. How many parameters?", "answer": 3, "hint": "Count the names in the brackets.", "why": "a, b and c: each call must pass three values."}},
      {"say": "A statement that starts with a name can mean four things, and the next token decides: `(` is a call, `[` is a store into a list item, and after `=` comes either a value, a list `[5, 3, 8]`, or text in quotes.", "ask": {"kind": "choice", "prompt": "What does xs[2] = 7 do?", "options": ["Changes item 2 of the list xs to 7", "Makes a new list", "Calls xs"], "answer": "Changes item 2 of the list xs to 7", "hint": "A name, then [.", "why": "A name then [ is a store: work out the position, then the value, and put it there."}},
      {"say": "Text is a list too. `s = \"Hi\"` makes a list of character codes, from the table of 1.8, with a **0 on the end** to mark where the text stops, because a list doesn't carry its own length.", "ask": {"kind": "choice", "prompt": "What list does s = \"Hi\" make?", "options": ["[72, 105, 0]", "[72, 105]", "[\"H\", \"i\"]"], "answer": "[72, 105, 0]", "hint": "H is 72, i is 105, then the end marker.", "why": "The codes, then 0. A loop can walk the text until it meets the 0."}},
      {"say": "Below you write the parser for every statement; your turn is the part that decides what follows a name."},
    ],
    board: [
      `Tally 2's statements: \`name = expression\`, \`while\` and \`if\` as before, and five new ones:
- \`fn name(a, b) { … }\` defines a function with parameters a and b.
- \`return expression\` ends a call and gives back the value.
- \`f(1, 2)\` alone calls f for what it does.
- \`xs = [5, 3, 8]\` makes a list; \`s = "Hi"\` makes a list of character codes ending in 0.
- \`xs[i] = v\` changes one item.`,
      `Four of those start with a name, so after reading the name the parser looks at the next token: \`(\` means a call, \`[\` means a store, and after \`=\` a quote means text, \`[\` a list of numbers, and anything else an expression. Text gets its 0 because a list in memory is just words in a row: something has to say where it ends.`,
    ],
    play: { widget: 'tally2run', say: 'Type a program and see each statement your parser finds, as the tree it builds. Try a function, a list, text, and a store into a list item.' },
    predict: { q: 'What does the statement s = "OK" turn into?', a: 'A list statement named s with the items [79, 75, 0]: O is 79, K is 75, and 0 marks the end.' },
    pieces: [
      {
        note: 'parseCond2 and parseBlock2 are 4.4\'s with the new expression parser; parseFn reads the parameters with parseList, each one a name.',
        code: `// parseCond2(p): an expression, or expression < expression.
function parseCond2(p) {
  const left = parseExpr2(p)
  if (peek(p).text !== '<') return left
  take(p)
  return { op: '<', left, right: parseExpr2(p) }
}

// parseBlock2(p): { statements }.
function parseBlock2(p) {
  expect(p, '{')
  const body = []
  while (peek(p).text !== '}') {
    if (peek(p).type === 'end') expect(p, '}')
    body.push(parseStatement2(p))
  }
  take(p)
  return body
}

// parseFn(p): after fn: name(params) { body }.
function parseFn(p) {
  const name = take(p).text
  expect(p, '(')
  const params = parseList(p, ')', q => take(q).text)
  return { kind: 'fn', name, params, body: parseBlock2(p) }
}

// numberOf(p): the next token, which must be a number.
function numberOf(p) {
  const t = take(p)
  if (t.type !== 'number') {
    throw new Error('expected a number but found ' + t.text)
  }
  return parseNumber(t.text)
}`,
      },
      {
        note: 'parseStatement2 handles the statements that start with a word of their own; everything that starts with a plain name goes to parseAfterName, your turn.',
        code: `// parseStatement2(p): one statement of Tally 2.
function parseStatement2(p) {
  const t = take(p)
  if (t.text === 'while' || t.text === 'if') {
    const cond = parseCond2(p)
    return { kind: t.text, cond, body: parseBlock2(p) }
  }
  if (t.text === 'fn') return parseFn(p)
  if (t.text === 'return') {
    return { kind: 'return', value: parseExpr2(p) }
  }
  if (t.type !== 'name') throw new Error('unexpected ' + t.text)
  return parseAfterName(p, t.text)
}

// parseProgram2(source): every statement, to the end.
function parseProgram2(source) {
  const p = { tokens: scan2(source), i: 0 }
  const program = []
  while (peek(p).type !== 'end') program.push(parseStatement2(p))
  return program
}`,
      },
    ],
    flow: { id: 'parseAfterName', after: 1, say: 'Step through `parseAfterName`: one look at the next token decides which statement this is.' },
    turn: {
      know: 'The name is already read. `peek(p).text` is the next token\'s text, `peek(p).type` its type (\'text\' for quoted text). `textToCodes` (1.8) gives a text\'s codes; `[...codes, 0]` adds the end marker. `parseList(p, \']\', numberOf)` reads `5, 3, 8]`.',
      task: 'Decide what a statement that starts with a name is.',
      needs: [
        'In **codes.js**, write `parseAfterName(p, name)`.',
        'Next is `(`: take it, read the arguments with `parseList(p, \')\', parseExpr2)`, return `{ kind: \'do\', call: { call: name, args } }`.',
        'Next is `[`: take it, read the position, expect `]` then `=`, read the value: `{ kind: \'store\', name, at, value }`.',
        'Otherwise expect `=`. Then quoted text gives `{ kind: \'list\', name, items: [...its codes, 0] }`; a `[` gives `{ kind: \'list\', name, items }` of numbers; anything else `{ kind: \'assign\', name, value }`.',
      ],
      hint: 'Four ifs in order: `peek(p).text === \'(\'`, `=== \'[\'`, then after `expect(p, \'=\')`: `peek(p).type === \'text\'`, then `peek(p).text === \'[\'`. The last return is the plain assignment.',
      solution: `// parseAfterName(p, name): what can follow a name at the
// start of a statement: (args), [i] = v, or = something.
function parseAfterName(p, name) {
  if (peek(p).text === '(') {
    take(p)
    const args = parseList(p, ')', parseExpr2)
    return { kind: 'do', call: { call: name, args } }
  }
  if (peek(p).text === '[') {
    take(p)
    const at = parseExpr2(p)
    expect(p, ']')
    expect(p, '=')
    return { kind: 'store', name, at, value: parseExpr2(p) }
  }
  expect(p, '=')
  if (peek(p).type === 'text') {
    const codes = textToCodes(take(p).text)
    return { kind: 'list', name, items: [...codes, 0] }
  }
  if (peek(p).text === '[') {
    take(p)
    return { kind: 'list', name, items: parseList(p, ']', numberOf) }
  }
  return { kind: 'assign', name, value: parseExpr2(p) }
}`,
    },
    checks: [
      { call: 'parseProgram2("x = 2 * 3")', expect: [{ kind: 'assign', name: 'x', value: { op: '*', left: { num: 2 }, right: { num: 3 } } }], message: 'A plain assignment, with the new expressions.' },
      { call: 'parseProgram2("xs = [5, 3, 8]")', expect: [{ kind: 'list', name: 'xs', items: [5, 3, 8] }], message: 'A list of numbers.' },
      { call: 'parseProgram2(\'s = "Hi"\')', expect: [{ kind: 'list', name: 's', items: [72, 105, 0] }], message: 'Text is its codes, then 0.' },
      { call: 'parseProgram2("xs[2] = 7")', expect: [{ kind: 'store', name: 'xs', at: { num: 2 }, value: { num: 7 } }], message: 'A store into one item.' },
      { call: 'parseProgram2("f(1, x)")', expect: [{ kind: 'do', call: { call: 'f', args: [{ num: 1 }, { name: 'x' }] } }], message: 'A call on its own.' },
      { call: 'parseProgram2("fn sq(n) { return n * n }")[0].params', expect: ['n'], message: 'A function and its parameters.' },
      { call: 'parseProgram2("fn sq(n) { return n * n }")[0].body[0].kind', expect: 'return', message: 'Its body is a block of statements.' },
      { call: 'parseProgram2("fn f(a, b) { x = a } f(1, 2) ys = [] y = f(3, 4)").map(s => s.kind)', expect: ['fn', 'do', 'list', 'assign'], message: 'Every kind, one after another.' },
    ],
    tryIt: ['parseProgram2(\'t = "abc"\')', 'parseProgram2("fn add(a, b) { return a + b }")', 'parseProgram2("xs[i + 1] = xs[i]")'],
    quiz: [
      { q: 'Why does text end with a 0?', options: ['A list in memory is just words in a row, so a marker says where the text stops', 'Because 0 is a space', 'To make it an even length', 'It is a mistake'], answer: 0, why: 'Nothing stored beside the words says how many there are. A loop reads until the 0.' },
      { q: 'How does the parser tell f(1) from f = 1?', options: ['It reads the name, then looks at the next token', 'f(1) is longer', 'Function names are capitals', 'It tries both'], answer: 0, why: 'One token of looking ahead: ( means a call, = means an assignment.' },
      { q: 'What is a parameter?', options: ['A name in a function\'s definition that holds the value each call passes in', 'The function\'s answer', 'A list', 'A keyword'], answer: 0, why: 'In fn sq(n), n is the parameter: sq(5) runs the body with n = 5.' },
    ],
    limit: 'The parser understands whole programs with functions. Now they must **run**, and each call must keep its own variables.',
  },

  {
    id: 'fcu-4-10-calls', stage: STAGE, num: '4.10', minutes: 40,
    title: 'Running functions: every call gets its own variables',
    makes: 'An interpreter for Tally 2: functions with their own variables, return, recursion, lists and text',
    walk: [
      {"say": "Running a call means: work out the arguments, then run the function's body with each parameter set to its value. Take fn sq(n) { return n * n } and the call sq(5).", "ask": {"kind": "number", "prompt": "What does sq(5) give back?", "answer": 25, "hint": "n is 5 while the body runs.", "why": "n = 5, so the body returns 5 * 5 = 25."}},
      {"say": "Where do the function's variables live? If it shared the main program's variables, a function that sets x would wreck the main program's x. So each call gets a **fresh** set of variables: its parameters, and anything it assigns.", "ask": {"kind": "number", "prompt": "Main sets x = 1, then calls a function that does x = 99. With fresh variables per call, what is main's x after the call?", "answer": 1, "hint": "The function's x is its own.", "why": "The function changed its own x. Main's x is still 1."}},
      {"say": "Fresh variables per call make a function that calls **itself** work. fn fact(n) { if n { return n * fact(n - 1) } return 1 }. fact(3) needs fact(2), which needs fact(1), which needs fact(0) = 1.", "ask": {"kind": "number", "prompt": "What is fact(3)?", "answer": 6, "hint": "3 × fact(2), and fact(2) = 2 × fact(1) = 2.", "why": "3 × 2 = 6. Each call has its own n (3, 2, 1, 0), so none overwrites another's: this is **recursion**."}},
      {"say": "`return` must stop the whole function at once, even from inside a while or an if. So every statement runner hands back { returned: value } when a return happens, and each loop or block passes it straight up instead of carrying on.", "ask": {"kind": "choice", "prompt": "fn f() { x = 1 return 5 x = 2 }. What runs after return 5?", "options": ["Nothing in f", "x = 2"], "answer": "Nothing in f", "hint": "Return ends the call.", "why": "The block sees { returned: 5 } and stops; x = 2 never runs."}},
      {"say": "Lists are shared, not per call: every function sees the same xs. That is how a function changes a list for the caller. Below you write the interpreter; your turn is the call itself."},
    ],
    board: [
      `A call works out its arguments, then runs the function's body with a **fresh** set of variables: each parameter set to the value passed in. Anything the body assigns goes into that set too. When the call ends, the set is thrown away. So a function can't wreck the caller's variables, and a function that calls itself (**recursion**) works: fact(3) runs with n = 3 while fact(2) runs with its own n = 2.`,
      `\`return\` stops the function at once, from any depth of while and if: each statement runner hands back \`{ returned: value }\`, and every block and loop passes it straight up. A function that ends without a return gives 0. Lists belong to the whole program, so every call sees the same ones.`,
    ],
    play: { widget: 'tally2run', say: 'Run programs with functions and see what each main variable and list holds at the end. Try fact(6), or make a function set x and check that main\'s x is untouched.' },
    predict: { q: 'fn fib(n) { if n < 2 { return n } return fib(n - 1) + fib(n - 2) }. What is fib(6)?', a: '8: 0, 1, 1, 2, 3, 5, 8. Each call adds the two before it, every call with its own n.' },
    pieces: [
      {
        note: 'arith keeps every answer in 12 bits with wrap (4.3). Division drops the remainder: 7 / 2 is 3.',
        code: `// arith(op, a, b): one operation, in 12 bits. Division
// drops the remainder.
function arith(op, a, b) {
  if (op === '+') return wrap(a + b)
  if (op === '-') return wrap(a - b)
  if (op === '*') return wrap(a * b)
  if (b === 0) throw new Error('division by 0')
  return Math.floor(a / b)
}

// evaluate2(node, env): the value of a tree. env.vars are
// this call's own variables; env.prog has the functions
// and the lists, which every call shares.
function evaluate2(node, env) {
  if ('num' in node) return wrap(node.num)
  if ('name' in node) return env.vars[node.name] ?? 0
  if ('index' in node) {
    const list = env.prog.lists[node.index]
    if (!list) throw new Error('no list called ' + node.index)
    return list[evaluate2(node.at, env)] ?? 0
  }
  if ('call' in node) {
    const args = node.args.map(arg => evaluate2(arg, env))
    return callFn(node.call, args, env.prog)
  }
  const left = evaluate2(node.left, env)
  return arith(node.op, left, evaluate2(node.right, env))
}

// test2(cond, env): as test (4.4), with evaluate2.
function test2(cond, env) {
  if (cond.op !== '<') return evaluate2(cond, env) !== 0
  const a = evaluate2(cond.left, env)
  const b = evaluate2(cond.right, env)
  return wrap(a - b) >= 2048
}`,
      },
      {
        note: 'RUN2 is a table like COMPILE (4.5): one entry per kind of statement. A return travels up as `{ returned: value }`.',
        code: `// RUN2: what each kind of statement does. One that returns
// gives back { returned: value }, which stops its function.
const RUN2 = {}
RUN2.assign = (s, env) => {
  env.vars[s.name] = evaluate2(s.value, env)
}
RUN2.store = (s, env) => {
  const value = evaluate2(s.value, env)
  env.prog.lists[s.name][evaluate2(s.at, env)] = value
}
RUN2.list = () => {} // made before the program starts
RUN2.fn = () => {} // likewise
RUN2.do = (s, env) => { evaluate2(s.call, env) }
RUN2.return = (s, env) => ({ returned: evaluate2(s.value, env) })
RUN2.if = (s, env) => {
  if (test2(s.cond, env)) return execute2(s.body, env)
}
RUN2.while = (s, env) => {
  let rounds = 0
  while (test2(s.cond, env)) {
    const r = execute2(s.body, env)
    if (r && 'returned' in r) return r
    rounds = rounds + 1
    if (rounds > 10000) throw new Error('loop ran 10000 times')
  }
}

// execute2(statements, env): run them in order, stopping at
// a return.
function execute2(statements, env) {
  for (const s of statements) {
    const r = RUN2[s.kind](s, env)
    if (r && 'returned' in r) return r
  }
  return {}
}

// run2(source): run a Tally 2 program; its main variables
// and its lists at the end.
function run2(source) {
  const program = parseProgram2(source)
  const prog = { fns: {}, lists: {} }
  for (const s of program) {
    if (s.kind === 'fn') prog.fns[s.name] = s
    if (s.kind === 'list') prog.lists[s.name] = [...s.items]
  }
  const vars = {}
  execute2(program, { vars, prog })
  return { vars, lists: prog.lists }
}`,
      },
    ],
    flow: { id: 'callFn', after: 1, say: 'Step through `callFn`: a fresh set of variables, each parameter given its value, then the body.' },
    turn: {
      know: '`prog.fns[name]` is the function\'s statement: `{ params, body }`. `fn.params.forEach((param, i) => { ... })` visits each parameter with its position. `execute2(body, { vars, prog })` runs the body and gives back `{ returned }` if it returned. Keep a depth count in `prog.depth` so a function that calls itself for ever stops with an error instead of crashing the page.',
      task: 'Write the call: fresh variables, parameters set, body run, value given back.',
      needs: [
        'In **codes.js**, write `callFn(name, args, prog)`.',
        'No such function: throw `no function called <name>`. Wrong number of arguments: throw `<name> needs <n> values`.',
        'Add 1 to `prog.depth` (start it at 0 if missing); over 100, throw `more than 100 calls deep`.',
        'Make `vars = {}`, set each parameter to its argument, run the body, subtract 1 from the depth, and return the returned value, or 0 if there wasn\'t one.',
      ],
      hint: '`const vars = {}`, then `fn.params.forEach((param, i) => { vars[param] = args[i] })`, then `const r = execute2(fn.body, { vars, prog })`, and at the end `return r.returned ?? 0`.',
      solution: `// callFn(name, args, prog): a call gets a fresh set of
// variables, its parameters set to the values passed in.
function callFn(name, args, prog) {
  const fn = prog.fns[name]
  if (!fn) throw new Error('no function called ' + name)
  if (args.length !== fn.params.length) {
    throw new Error(name + ' needs ' + fn.params.length + ' values')
  }
  prog.depth = (prog.depth ?? 0) + 1
  if (prog.depth > 100) throw new Error('more than 100 calls deep')
  const vars = {}
  fn.params.forEach((param, i) => { vars[param] = args[i] })
  const r = execute2(fn.body, { vars, prog })
  prog.depth = prog.depth - 1
  return r.returned ?? 0
}`,
    },
    checks: [
      { call: 'run2("fn sq(n) { return n * n } a = sq(5) + sq(3)").vars', expect: { a: 34 }, message: '25 + 9.' },
      { call: 'run2("x = 1 fn f() { x = 99 return x } y = f()").vars', expect: { x: 1, y: 99 }, message: 'The function\'s x is its own: main\'s x stays 1.' },
      { call: 'run2("fn fact(n) { if n { return n * fact(n - 1) } return 1 } f = fact(5)").vars.f', expect: 120, message: 'Recursion: every call has its own n.' },
      { call: 'run2("fn fib(n) { if n < 2 { return n } return fib(n - 1) + fib(n - 2) } f = fib(10)").vars.f', expect: 55, message: 'Two calls of itself in one expression.' },
      { call: 'run2("fn f(n) { while 1 { if n { return n } n = n + 1 } } a = f(0)").vars.a', expect: 1, message: 'A return inside a loop stops the whole function.' },
      { call: 'run2("fn none() { x = 1 } a = none()").vars.a', expect: 0, message: 'No return gives 0.' },
      { call: 'run2("xs = [1, 2, 3] fn bump(i) { xs[i] = xs[i] + 10 } bump(1)").lists.xs', expect: [1, 12, 3], message: 'Lists are shared: the function changed the caller\'s list.' },
      { call: 'run2(\'s = "hi" i = 0 while s[i] { s[i] = s[i] - 32 i = i + 1 }\').lists.s', expect: [72, 73, 0], message: 'Text is a list: upper case by taking 32 from each code, up to the 0.' },
      { call: '(() => { try { run2("fn f(n) { return f(n) } a = f(1)") } catch (e) { return e.message } })()', expect: 'more than 100 calls deep', message: 'A call that never ends is stopped, not left to crash.' },
    ],
    tryIt: ['run2("fn add(a, b) { return a + b } s = add(2, add(3, 4))")', 'run2("fn fib(n) { if n < 2 { return n } return fib(n - 1) + fib(n - 2) } f = fib(12)").vars', 'run2(\'t = "Tally" n = 0 while t[n] { n = n + 1 }\').vars'],
    quiz: [
      { q: 'Why does each call get a fresh set of variables?', options: ['So a function can\'t overwrite its caller\'s variables, and calls of itself don\'t overwrite each other', 'To save memory', 'Because lists need it', 'It makes calls faster'], answer: 0, why: 'fact(3) keeps n = 3 while fact(2) runs with its own n = 2. Shared variables would lose the 3.' },
      { q: 'How does a return inside a while stop the function?', options: ['The runner hands back { returned }, and each loop and block passes it straight up', 'It throws an error', 'It jumps to the end of the program', 'The while checks for it at its next round'], answer: 0, why: 'execute2 and RUN2.while both stop as soon as they see a returned value and pass it on.' },
      { q: 'Why can a function change a list but not the caller\'s plain variables?', options: ['Lists belong to the whole program; plain variables belong to one call', 'Lists are faster', 'Variables are read-only', 'It is a bug'], answer: 0, why: 'prog.lists is one shared table; vars is made fresh for each call.' },
    ],
    limit: 'The interpreter runs Tally 2, but only in JavaScript. The machine has no idea what a list or a call is. The compiler must turn each into instructions, starting with lists.',
  },

  {
    id: 'fcu-4-11-lists', stage: STAGE, num: '4.11', minutes: 45,
    title: 'Compiling lists: an address you work out',
    makes: 'A compiler for Tally 2 lists and text: items read and written through a pointer, checked against the interpreter on your machine',
    walk: [
      {"say": "On the machine, a list is just words in a row in memory, with a label on the first. If xs starts at address 40, then xs[0] is the word at 40, xs[1] at 41, and so on.", "ask": {"kind": "number", "prompt": "xs starts at address 40. Where is xs[3]?", "answer": 43, "hint": "Start address plus the position.", "why": "40 + 3 = 43. The address of an item is always the start plus the position."}},
      {"say": "So reading xs[i] means: work out 40 + i while the program runs (i can change), and read the word at that address. An address that is worked out and kept in a word is a **pointer**, and LOADX p (3.8) reads the word whose address is in word p.", "ask": {"kind": "choice", "prompt": "Why can't the compiler just write LOAD 43 for xs[i]?", "options": ["i is only known while the program runs, so the address must be worked out then", "LOAD can't reach 43", "Because 43 is odd"], "answer": "i is only known while the program runs, so the address must be worked out then", "hint": "Is i fixed when the program is compiled?", "why": "i changes as the program runs; only the start address is fixed when compiling."}},
      {"say": "The steps for xs[i]: compile i into a, park it in a temporary, LOADI xs puts the start address in a (the assembler turns the label into its address), ADD the parked i, STORE the sum in the pointer word _p, then LOADX _p.", "ask": {"kind": "number", "prompt": "xs starts at 40 and i is 2. What address ends up in _p?", "answer": 42, "hint": "LOADI xs gives 40; ADD i.", "why": "40 + 2 = 42, and LOADX _p reads the word there: xs[2]."}},
      {"say": "Writing xs[i] = v works the same, ending with STOREX. The value is worked out first and parked, because working out the address uses a.", "ask": {"kind": "choice", "prompt": "Why park the value before working out the address?", "options": ["Working out the address uses a, which would lose the value", "STOREX needs it parked", "To save a word"], "answer": "Working out the address uses a, which would lose the value", "hint": "The machine has one register.", "why": "a is the only register, and LOADI and ADD overwrite it, so the value waits in a temporary."}},
      {"say": "After the code, each list becomes DATA words: a label on the first, then one word per item. Text is the same, its codes and the 0. Below you write the compiler for Tally 2 without functions; your turn is reading a list item."},
    ],
    board: [
      `On the machine a list is words in a row: a label on the first, then one word per item. Item i of xs is at **the address of xs plus i**. Only the start is known when compiling; i changes while the program runs. So the compiled code works out the address at run time and keeps it in a word, a **pointer**, then reads through it with LOADX (3.8):

compile i · STORE _t · LOADI xs · ADD _t · STORE _p · LOADX _p`,
      `\`LOADI xs\` works because the assembler (3.3) replaces a label with its address. Writing \`xs[i] = v\` parks v first (a is the only register, and working out the address overwrites it), then ends with STOREX. After HALT come the DATA words: variables, temporaries, then every list. The compiled program is checked the way 4.6 was: run it on your machine and compare with the interpreter.`,
    ],
    play: { widget: 'tally2compile', say: 'Compile a program with a list and run it on your machine beside the interpreter. Find the LOADI xs, ADD, STORE _p, LOADX _p lines for each item read.' },
    predict: { q: 'xs = [5, 3, 8] is placed at address 30. What do the DATA lines look like, and where is xs[2]?', a: 'xs: DATA 5, then DATA 3 and DATA 8 on the next lines: addresses 30, 31, 32. xs[2] is at 32.' },
    pieces: [
      {
        note: 'labelOfVar is ready for functions (4.12): inside function f, a variable x becomes the word f_x. In the main program the label is the name itself.',
        code: `// newContext2(program): newContext (4.5), plus the
// functions and lists, the function being compiled (none
// yet), its own words, and the functions called.
function newContext2(program) {
  const ctx = { ...newContext(), fns: {}, lists: {}, fn: null }
  ctx.own = []
  ctx.used = new Set()
  for (const s of program) {
    if (s.kind === 'fn') ctx.fns[s.name] = s.params
    if (s.kind === 'list') ctx.lists[s.name] = s.items
  }
  return ctx
}

// labelOfVar(name, ctx): a variable's word. Inside function
// f, its x is the word f_x, so every function has its own.
function labelOfVar(name, ctx) {
  const label = ctx.fn ? ctx.fn + '_' + name : name
  ctx.vars.add(label)
  return label
}

// compileExpr2(node, ctx, depth): as compileExpr (4.5), with
// list items, calls, and * and / as calls to mul and div.
function compileExpr2(node, ctx, depth) {
  if ('num' in node) return compileExpr(node, ctx, depth)
  if ('name' in node) return ['LOAD ' + labelOfVar(node.name, ctx)]
  if ('index' in node) return compileItem(node, ctx, depth)
  if ('call' in node) return compileCall(node, ctx, depth)
  if (node.op === '*' || node.op === '/') {
    const call = node.op === '*' ? 'mul' : 'div'
    const args = [node.left, node.right]
    return compileCall({ call, args }, ctx, depth)
  }
  const temp = '_t' + depth
  ctx.temps = Math.max(ctx.temps, depth + 1)
  return [
    ...compileExpr2(node.right, ctx, depth + 1),
    'STORE ' + temp,
    ...compileExpr2(node.left, ctx, depth + 1),
    (node.op === '+' ? 'ADD ' : 'SUB ') + temp,
  ]
}`,
      },
      {
        note: 'COMPILE2 is COMPILE (4.5) for Tally 2. A list statement makes no code: its words are DATA after HALT. compile2 takes an optional library of Tally functions, used from 4.13.',
        code: `// compileStore(s, ctx): xs[i] = v. The value waits in _t0
// while the address is worked out; then STOREX puts it there.
function compileStore(s, ctx) {
  if (!(s.name in ctx.lists)) {
    throw new Error('no list called ' + s.name)
  }
  ctx.temps = Math.max(ctx.temps, 2)
  return [...compileExpr2(s.value, ctx, 0), 'STORE _t0',
    ...compileExpr2(s.at, ctx, 1), 'STORE _t1',
    'LOADI ' + s.name, 'ADD _t1', 'STORE _p',
    'LOAD _t0', 'STOREX _p']
}

// COMPILE2: the lines for each kind of statement.
const COMPILE2 = {}
COMPILE2.assign = (s, ctx) => [
  ...compileExpr2(s.value, ctx, 0),
  'STORE ' + labelOfVar(s.name, ctx),
]
COMPILE2.store = compileStore
COMPILE2.list = () => [] // DATA words, after the code
COMPILE2.while = (s, ctx) => {
  const top = newLabel(ctx)
  const end = newLabel(ctx)
  return [top + ':', ...jumpIfFalse2(s.cond, ctx, end),
    ...compileBlock2(s.body, ctx), 'JUMP ' + top, end + ':']
}
COMPILE2.if = (s, ctx) => {
  const end = newLabel(ctx)
  return [...jumpIfFalse2(s.cond, ctx, end),
    ...compileBlock2(s.body, ctx), end + ':']
}

// jumpIfFalse2: as jumpIfFalse (4.6), with compileExpr2.
function jumpIfFalse2(cond, ctx, target) {
  if (cond.op !== '<') {
    return [...compileExpr2(cond, ctx, 0), 'JZ ' + target]
  }
  const yes = newLabel(ctx)
  const diff = { op: '-', left: cond.left, right: cond.right }
  return [...compileExpr2(diff, ctx, 0),
    'JNEG ' + yes, 'JUMP ' + target, yes + ':']
}

// compileBlock2(statements, ctx): their lines, in order.
function compileBlock2(statements, ctx) {
  return statements.flatMap(s => {
    const rule = COMPILE2[s.kind]
    if (!rule) throw new Error("can't compile " + s.kind + ' yet')
    return rule(s, ctx)
  })
}

// compile2(source, library): Tally 2 → assembly. The main
// program, HALT, each function, the library functions it
// calls, then DATA: variables, temporaries, constants, lists.
function compile2(source, library = '') {
  const program = parseProgram2(source)
  const lib = parseProgram2(library)
    .filter(f => !program.some(s => s.name === f.name))
  const ctx = newContext2([...program, ...lib])
  const lines = [...compileBlock2(program, ctx), 'HALT']
  for (const f of program.filter(s => s.kind === 'fn')) {
    lines.push(...compileFn(f, ctx))
  }
  for (const f of lib.filter(f => ctx.used.has(f.name))) {
    lines.push(...compileFn(f, ctx))
  }
  for (const name of ctx.vars) lines.push(name + ': DATA 0')
  for (let d = 0; d < ctx.temps; d = d + 1) {
    lines.push('_t' + d + ': DATA 0')
  }
  for (const n of ctx.consts) lines.push('_k' + n + ': DATA ' + n)
  lines.push('_r: DATA 0', '_p: DATA 0')
  for (const [name, items] of Object.entries(ctx.lists)) {
    items.forEach((n, i) => {
      lines.push((i === 0 ? name + ': ' : '') + 'DATA ' + n)
    })
  }
  return lines.join('\\n')
}

// runTally2(source, library): compile, assemble and run on
// the second machine; the main variables and the lists,
// read back from memory by their labels.
function runTally2(source, library = '') {
  const asm = compile2(source, library)
  const r = assembleFor(asm, assembleWith2)
  if (r.error) throw new Error('line ' + r.line + ': ' + r.error)
  if (r.words.length > 230) {
    throw new Error(r.words.length + ' words: no room for the stack')
  }
  const cpu = runCpu2(memory2(r.words), 50000)
  const table = symbols(asm)
  const vars = {}, lists = {}
  for (const s of parseProgram2(source)) {
    if (s.kind !== 'list') continue
    const at = table[s.name]
    lists[s.name] = cpu.mem.slice(at, at + s.items.length)
  }
  for (const [name, at] of Object.entries(table)) {
    const plain = /^[a-z][a-z0-9]*$/i.test(name)
    if (plain && !(name in lists)) vars[name] = cpu.mem[at]
  }
  return { vars, lists, steps: cpu.steps, words: r.words.length }
}`,
      },
    ],
    flow: { id: 'compileItem', after: 1, say: 'Step through the lines `compileItem` writes for xs[i]: work out the address, keep it in _p, read through it.' },
    turn: {
      know: 'compileExpr2(node.at, ctx, depth) leaves the position in a. The temporary for this depth is `\'_t\' + depth`; raise `ctx.temps` to `depth + 1` so compile2 makes its DATA word. `\'LOADI \' + node.index` puts the list\'s start address in a.',
      task: 'Compile a list item, xs[i], into lines that work out its address and read through it.',
      needs: [
        'In **codes.js**, write `compileItem(node, ctx, depth)`. `node` is `{ index: name, at: expression }`.',
        'If `node.index` isn\'t in `ctx.lists`, throw `no list called <name>`.',
        'Return the position\'s lines, then `STORE _t<depth>`, `LOADI <name>`, `ADD _t<depth>`, `STORE _p`, `LOADX _p`.',
      ],
      hint: 'Like compileStore above, but reading: `return [...compileExpr2(node.at, ctx, depth), \'STORE _t\' + depth, \'LOADI \' + node.index, \'ADD _t\' + depth, \'STORE _p\', \'LOADX _p\']`.',
      solution: `// compileItem(node, ctx, depth): xs[i] is the word at the
// address of xs plus i: work out the address, then LOADX.
function compileItem(node, ctx, depth) {
  if (!(node.index in ctx.lists)) {
    throw new Error('no list called ' + node.index)
  }
  ctx.temps = Math.max(ctx.temps, depth + 1)
  return [...compileExpr2(node.at, ctx, depth),
    'STORE _t' + depth, 'LOADI ' + node.index,
    'ADD _t' + depth, 'STORE _p', 'LOADX _p']
}`,
    },
    checks: [
      { call: 'compileItem({ index: "xs", at: { name: "i" } }, newContext2([{ kind: "list", name: "xs", items: [1] }]), 0)', expect: ['LOAD i', 'STORE _t0', 'LOADI xs', 'ADD _t0', 'STORE _p', 'LOADX _p'], message: 'Position, park it, start address, add, keep the address, read through it.' },
      { call: 'runTally2("xs = [5, 3, 8, 1] s = 0 i = 0 while i < 4 { s = s + xs[i] i = i + 1 }").vars.s', expect: 17, message: 'Every item read on your machine: 5 + 3 + 8 + 1.' },
      { call: 'runTally2("xs = [5, 3, 8] xs[1] = xs[0] + xs[2]").lists.xs', expect: [5, 13, 8], message: 'Read two items, write one.' },
      { call: 'runTally2(\'s = "hello" i = 0 while s[i] { s[i] = s[i] - 32 i = i + 1 }\').lists.s', expect: [72, 69, 76, 76, 79, 0], message: 'Text upper-cased by your machine, up to the 0.' },
      { call: '(src => JSON.stringify(runTally2(src).lists) === JSON.stringify(run2(src).lists))("xs = [9, 4, 7, 1] i = 0 while i < 3 { if xs[i + 1] < xs[i] { t = xs[i] xs[i] = xs[i + 1] xs[i + 1] = t } i = i + 1 }")', expect: true, message: 'Compiled and interpreted agree.' },
      { call: '(() => { try { compile2("a = ys[0]") } catch (e) { return e.message } })()', expect: 'no list called ys', message: 'A list that was never made is an error, not a wild read.' },
    ],
    tryIt: ['compile2("xs = [7, 8] a = xs[1]")', 'runTally2(\'t = "abc" n = 0 while t[n] { n = n + 1 }\')', 'runTally2("xs = [1, 2, 3] i = 0 while i < 3 { xs[i] = xs[i] + xs[i] i = i + 1 }").lists'],
    quiz: [
      { q: 'Why is a list item read with LOADX and not LOAD?', options: ['The address depends on i, which is only known while the program runs, so it is worked out and kept in a pointer', 'LOAD is slower', 'LOADX reads two words', 'Lists are stored backwards'], answer: 0, why: 'LOAD has its address fixed in the instruction. LOADX reads the address from a word, so it can change.' },
      { q: 'What does LOADI xs put in a?', options: ['The address where xs starts, put in by the assembler', 'The first item', 'The length of xs', 'Nothing'], answer: 0, why: 'The assembler swaps every label for its address, so LOADI xs is LOADI 40 if xs starts at 40.' },
      { q: 'Why is the value parked before the address in xs[i] = v?', options: ['a is the only register, and working out the address overwrites it', 'STOREX needs two words', 'To make it faster', 'The interpreter does it'], answer: 0, why: 'LOADI and ADD both change a, so the value must wait in a temporary.' },
    ],
    limit: 'Lists compile. Calls don\'t yet: compile2 meets a call and has no compileCall. The machine has CALL and RET (3.10), but where do the arguments go, and how does recursion keep each n?',
  },

  {
    id: 'fcu-4-12-frames', stage: STAGE, num: '4.12', minutes: 45,
    title: 'Compiling calls: the stack keeps each call\'s words',
    makes: 'Functions compiled to CALL and RET, arguments passed on the stack, and the caller\'s words saved there so recursion works on your machine',
    walk: [
      {"say": "CALL (3.10) pushes the return address and jumps; RET pops it and jumps back. That is the control part of a call. The data part is the compiler's job: give each function its own words. Function sq's parameter n becomes the word sq_n, so it can't clash with main's n.", "ask": {"kind": "choice", "prompt": "Main calls sq(5). Where does the 5 go before the CALL?", "options": ["Into the word sq_n", "Into main's n", "Into a"], "answer": "Into the word sq_n", "hint": "The body reads its n from sq's own word.", "why": "The body is compiled to read sq_n, so the call must put 5 there first."}},
      {"say": "Now recursion. fact(3) runs with fact_n = 3, then calls fact(2), which puts 2 into the **same** word fact_n. When fact(2) returns, fact(3) goes on to compute n × …, but fact_n now holds 0.", "ask": {"kind": "choice", "prompt": "What goes wrong if nothing is done about it?", "options": ["fact(3) uses the wrong n after the call returns", "Nothing", "The CALL fails"], "answer": "fact(3) uses the wrong n after the call returns", "hint": "There's only one fact_n word.", "why": "Every call of fact shares the one word fact_n, so the inner calls overwrite the outer one's n."}},
      {"say": "The fix: before a call, the caller **pushes** its own words onto the stack; after the call it pops them back. The stack grows down with each call and shrinks back as they return, so every call's saved copy waits safely underneath. This saved group is a **stack frame**.", "ask": {"kind": "number", "prompt": "fact(3) calls fact(2), which calls fact(1), which calls fact(0). How many saved copies of fact_n are on the stack while fact(0) runs?", "answer": 3, "hint": "One for each call that is waiting.", "why": "fact(3), fact(2) and fact(1) each pushed their n before calling: 3, 2 and 1, waiting in order."}},
      {"say": "Temporaries need the same care: in f(1) + f(2), f(2) is worked out and parked in _t0, then f(1) runs, and f's own code may use _t0. So the caller also saves the temporaries below the call's depth.", "ask": {"kind": "choice", "prompt": "Why do the arguments go on the stack too, instead of straight into the parameter words?", "options": ["Working out a later argument can call the same function and overwrite an earlier one", "The stack is faster", "CALL needs them there"], "answer": "Working out a later argument can call the same function and overwrite an earlier one", "hint": "Think of f(1, f(2, 3)).", "why": "In f(1, f(2, 3)), the inner call writes f's parameter words. Pushing each argument and popping them all just before the CALL keeps them apart."}},
      {"say": "So a call compiles to: push the caller's words and temporaries, push each argument, pop them into the parameter words, CALL, keep the answer in _r, pop the saved words back, LOAD _r. Below you write the function's own code and the return; your turn is the call."},
    ],
    board: [
      `Each function gets its own words: inside \`fn fact(n)\`, n is the word \`fact_n\`. The function's code is a label, its body, and RET with the answer in a. A call puts the arguments into the parameter words, then CALL. But every call of fact shares the one word fact_n, so when fact(3) calls fact(2), the 3 would be overwritten.

The cure is the **stack**. Before calling, the caller pushes its own words (and any temporaries in use), and pops them back after. Each waiting call's copy sits on the stack underneath the newer ones: a **stack frame**. The arguments go through the stack too, so working out one argument can't overwrite another.`,
      `A call: PUSH the saved words · PUSH each argument · POP into each parameter word, last first · CALL · STORE _r · POP the saved words back, last first · LOAD _r. The answer waits in _r while a is used to restore the saved words.`,
    ],
    play: { widget: 'tally2compile', say: 'Compile fact and run it on your machine. Step through and watch the stack pointer go down with each call and back up with each return.' },
    predict: { q: 'Main calls sq(4) where fn sq(n) { return n * n }. Main has no words of its own to save. What happens on the stack?', a: 'The argument 4 is pushed, popped into sq_n, then CALL pushes the return address, and RET pops it. Nothing else: main saves no words, because no function writes them.' },
    pieces: [
      {
        note: '`assigned` finds every name a function writes, so the caller knows which words to save. `compileFn` sets the context so labelOfVar gives the function\'s own words.',
        code: `// assigned(statements): every name a block assigns, nested.
function assigned(statements) {
  return statements.flatMap(s => [
    ...(s.kind === 'assign' ? [s.name] : []),
    ...(s.body ? assigned(s.body) : []),
  ])
}

// compileFn(f, ctx): its label, the body with f's own words,
// and RET with 0 if the body ends without a return.
function compileFn(f, ctx) {
  ctx.fn = f.name
  const names = [...new Set([...f.params, ...assigned(f.body)])]
  ctx.own = names.map(name => labelOfVar(name, ctx))
  const lines = ['_fn_' + f.name + ':',
    ...compileBlock2(f.body, ctx), 'LOADI 0', 'RET']
  ctx.fn = null
  ctx.own = []
  return lines
}

// The statements that only make sense with functions.
COMPILE2.fn = () => [] // compiled after the main program
COMPILE2.do = (s, ctx) => compileCall(s.call, ctx, 0)
COMPILE2.return = (s, ctx) => {
  if (!ctx.fn) throw new Error('return outside a function')
  return [...compileExpr2(s.value, ctx, 0), 'RET']
}`,
      },
    ],
    flow: { id: 'compileCall', after: 0, say: 'Step through the lines `compileCall` writes: save, push the arguments, pop them into place, CALL, put back.' },
    turn: {
      know: '`ctx.fns[name]` is the list of parameter names. `ctx.own` is the current function\'s own words (empty in the main program). The temporaries in use below this depth are `_t0` up to `_t(depth − 1)`: `Array.from({ length: depth }, (_, d) => \'_t\' + d)`. A parameter p of function f is the word `f_p`; add it to `ctx.vars` so compile2 makes it. `[...list].reverse()` is a reversed copy.',
      task: 'Compile a call so that it works even when the function calls itself.',
      needs: [
        'In **codes.js**, write `compileCall(node, ctx, depth)`. `node` is `{ call: name, args }`.',
        'Unknown function: throw `no function called <name>`; wrong count: throw `<name> needs <n> values`. Add the name to `ctx.used`.',
        'saved = `ctx.own` then the temporaries below depth. For each: `LOAD v`, `PUSH`.',
        'For each argument: its lines (at this depth), then `PUSH`. Then for each parameter, **last first**: `POP`, `STORE <name>_<param>`.',
        'Then `CALL _fn_<name>`, `STORE _r`, then for each saved word, last first: `POP`, `STORE v`. End with `LOAD _r`.',
      ],
      hint: 'Build `lines` with `saved.flatMap(v => [\'LOAD \' + v, \'PUSH\'])`, then loop over `node.args`, then over `[...params].reverse()`, push the CALL and STORE _r, loop over `[...saved].reverse()`, and return `[...lines, \'LOAD _r\']`.',
      solution: `// compileCall(node, ctx, depth): park what a call could
// overwrite on the stack, push the arguments, pop them into
// the function's parameter words, CALL, and put back.
function compileCall(node, ctx, depth) {
  const params = ctx.fns[node.call]
  if (!params) throw new Error('no function called ' + node.call)
  if (params.length !== node.args.length) {
    throw new Error(node.call + ' needs ' + params.length + ' values')
  }
  ctx.used.add(node.call)
  const temps = Array.from({ length: depth }, (_, d) => '_t' + d)
  const saved = [...ctx.own, ...temps]
  const lines = saved.flatMap(v => ['LOAD ' + v, 'PUSH'])
  for (const arg of node.args) {
    lines.push(...compileExpr2(arg, ctx, depth), 'PUSH')
  }
  for (const param of [...params].reverse()) {
    lines.push('POP', 'STORE ' + node.call + '_' + param)
    ctx.vars.add(node.call + '_' + param)
  }
  lines.push('CALL _fn_' + node.call, 'STORE _r')
  for (const v of [...saved].reverse()) lines.push('POP', 'STORE ' + v)
  return [...lines, 'LOAD _r']
}`,
    },
    checks: [
      { call: 'compileCall({ call: "sq", args: [{ num: 4 }] }, newContext2([{ kind: "fn", name: "sq", params: ["n"] }]), 0)', expect: ['LOADI 4', 'PUSH', 'POP', 'STORE sq_n', 'CALL _fn_sq', 'STORE _r', 'LOAD _r'], message: 'Nothing to save in main: push the argument, pop it into sq_n, CALL.' },
      { call: 'runTally2("fn add(a, b) { return a + b } s = add(2, add(3, 4))").vars.s', expect: 9, message: 'An argument that is itself a call.' },
      { call: 'runTally2("fn fact(n) { if n { return n + fact(n - 1) } return 0 } f = fact(10)").vars.f', expect: 55, message: 'Recursion on your machine: each waiting call\'s n saved on the stack.' },
      { call: 'runTally2("fn fib(n) { if n < 2 { return n } return fib(n - 1) + fib(n - 2) } f = fib(10)").vars.f', expect: 55, message: 'Two calls in one expression: the temporary is saved too.' },
      { call: 'runTally2("fn inc(n) { return n + 1 } fn dbl(n) { return n + n } a = inc(dbl(3)) + dbl(inc(3))").vars.a', expect: 15, message: 'Two functions calling each other\'s results.' },
      { call: 'runTally2("x = 1 fn f() { x = 99 return x } y = f()").vars', expect: { x: 1, y: 99 }, message: 'f\'s x is the word f_x: main\'s x stays 1.' },
      { call: 'runTally2("xs = [5, 2, 9, 1] fn swap(i, j) { t = xs[i] xs[i] = xs[j] xs[j] = t } swap(0, 3)").lists.xs', expect: [1, 2, 9, 5], message: 'A function that changes a list, compiled.' },
    ],
    tryIt: ['compile2("fn sq(n) { return n + n } a = sq(4)")', 'runTally2("fn fact(n) { if n { return n + fact(n - 1) } return 0 } f = fact(20)")', 'runTally2("fn f(n) { return n } a = f(1) + f(2) + f(3)").vars'],
    quiz: [
      { q: 'Why does every call of fact need the stack, when each function already has its own words?', options: ['All calls of fact share the same words, so a waiting call\'s values must be saved somewhere newer calls can\'t reach', 'The stack is faster than memory', 'RET needs it', 'It doesn\'t'], answer: 0, why: 'fact_n is one word. The stack gives each waiting call its own copy, underneath the newer ones.' },
      { q: 'Why are the parameters popped last first?', options: ['The stack gives back the last thing pushed first, and the last argument was pushed last', 'To reverse the arguments', 'Because of RET', 'It doesn\'t matter'], answer: 0, why: 'Push a, push b; the first POP gives b, so it goes into the last parameter.' },
      { q: 'Why is the answer kept in _r before the saved words are popped back?', options: ['Restoring them goes through a, which holds the answer', 'RET needs _r', 'To make it faster', 'The interpreter does it'], answer: 0, why: 'POP and STORE use a, so the answer would be lost. It waits in _r and comes back with LOAD _r.' },
    ],
    limit: 'Functions work on your machine, and the machine has no multiply. 2 * 3 compiles to a call of mul, and no mul exists yet. It can be written in Tally itself.',
  },

  {
    id: 'fcu-4-13-library', stage: STAGE, num: '4.13', minutes: 45,
    title: 'A library in your own language: multiply and divide',
    makes: 'mul and div written in Tally, compiled into any program that uses * or /, with the machine\'s 12-bit limits measured',
    walk: [
      {"say": "The machine can add, subtract and test the top bit. Multiplying by adding x to itself y times would take y rounds: 1000 × 7 means 7 rounds, but 7 × 1000 means 1000. There is a faster way, the one you use on paper: one row per **digit**, in binary.", "ask": {"kind": "number", "prompt": "In binary, how many digits does a 12-bit number have?", "answer": 12, "hint": "The word size.", "why": "12. So the paper method takes 12 rounds whatever the numbers are."}},
      {"say": "Read y's bits from the top. Start with r = 0. For each bit: **double** r (r + r: everything moves one place left), then if the bit is 1, add x. That is fromBits (1.6) with x added instead of 1.", "ask": {"kind": "number", "prompt": "x = 5, y = 3 (binary 11). After the first bit: r = 0 + 0, then + 5 = 5. After the second: double, then + 5. What is r?", "answer": 15, "hint": "5 + 5, then add 5.", "why": "10 + 5 = 15 = 5 × 3."}},
      {"say": "How does Tally read y's top bit? The top bit is what makes a 12-bit number count as negative (2.7), so `if y < 0` is exactly \"the top bit is 1\". Then `y = y + y` moves the next bit up to the top.", "ask": {"kind": "choice", "prompt": "Why does y = y + y move every bit one place towards the top?", "options": ["Doubling in binary shifts every bit left, and the old top bit falls off", "It adds 1", "It halves y"], "answer": "Doubling in binary shifts every bit left, and the old top bit falls off", "hint": "1.6: doubling moves earlier bits one place left.", "why": "Each bit moves up one place, so after the test the next bit is on top. The used one drops off the end of the word."}},
      {"say": "Dividing: count how many times y can be taken from x. While y ≤ x (written `y - 1 < x`), take y away and add 1 to the count. What's left is the remainder.", "ask": {"kind": "number", "prompt": "17 / 5: how many times can 5 be taken away?", "answer": 3, "hint": "17, 12, 7, 2.", "why": "Three times, leaving 2: 17 / 5 is 3, remainder 2."}},
      {"say": "One catch: `<` reads the top bit as a minus sign, so numbers from 2048 up look negative to it. div's test then goes wrong for them. That is the price of 12 bits; the checks keep to numbers below 2048, and the next machines in this course have wider words.", "ask": {"kind": "number", "prompt": "Which number is the first one < treats as negative?", "answer": 2048, "hint": "The top bit of 12 bits is worth 2¹¹.", "why": "2048 = 2¹¹: from there the top bit is 1."}},
      {"say": "These go in a **library**: Tally text that compile2 compiles into any program that calls mul or div, and leaves out otherwise. Below, div is given; your turn is mul, in Tally."},
    ],
    board: [
      `The machine has no multiply, so Tally gets one written **in Tally**. The fast way is the paper way, in binary: for each of y's 12 bits, from the top, double r and, if the bit is 1, add x. 12 rounds whatever y is, instead of y rounds of adding. Tally can read the top bit because the top bit is the sign (2.7): \`if y < 0\` means "the top bit is 1", and \`y = y + y\` moves the next bit up.

Dividing counts how many times y can be taken from x: while y ≤ x (\`y - 1 < x\`), take y away and count.`,
      `A **library** is code written once and used by every program. Here it is Tally text: compile2 compiles in the library functions a program actually calls (\`*\` compiles to a call of mul, \`/\` to div) and leaves the rest out, because memory is small. The honest limit: \`<\` sees 2048 and up as negative, so div is right only below 2048.`,
    ],
    play: { widget: 'tally2compile', say: 'Compile a program that multiplies and see mul compiled in after it. Compare the machine\'s step count for 7 * 1000 and 1000 * 7: close, because both take 12 rounds; only the rounds with a 1 bit add x.' },
    predict: { q: 'mul(6, 2): y = 2 is 000000000010. In which round does r first become more than 0?', a: 'In round 11, when the 1 bit reaches the top: r = 0 + 6 = 6. Round 12 doubles it to 12 and adds nothing (the last bit is 0): 6 × 2 = 12.' },
    pieces: [
      {
        note: 'DIV is Tally text inside a JavaScript string: the backquotes let it run over several lines.',
        code: `// DIV: division in Tally. Count how many times y can be
// taken from x (y - 1 < x means y <= x).
const DIV = \`
fn div(x, y) {
  q = 0
  while y - 1 < x {
    x = x - y
    q = q + 1
  }
  return q
}\``,
      },
    ],
    flow: { id: 'mulTally', after: 0, say: 'Step through mul: double r, add x when the top bit of y is 1, move y\'s next bit up, 12 times.' },
    turn: {
      know: 'Tally has + and -, while, if, and `<`. `y < 0` is true exactly when y\'s top bit is 1. `r = r + r` doubles r; `y = y + y` moves every bit of y one place up. Count 12 rounds with n = 12 and `while n { … n = n - 1 }`.',
      task: 'Write the library: mul in Tally, followed by DIV.',
      needs: [
        'In **codes.js**, write `function library()` that returns Tally text: your `fn mul(x, y)`, then `DIV` joined on after it.',
        'mul: r = 0 and n = 12; while n: r = r + r; if y < 0 { r = r + x }; y = y + y; n = n - 1. Then return r.',
      ],
      hint: 'Return the Tally text of mul between backquotes, then `+ DIV`. Inside: `r = 0`, `n = 12`, and `while n { r = r + r  if y < 0 { r = r + x }  y = y + y  n = n - 1 }`, then `return r`. New lines between statements are optional, but readable.',
      solution: `// library(): Tally source for mul and div. compile2
// compiles in the ones a program calls.
function library() {
  return \`
fn mul(x, y) {
  r = 0
  n = 12
  while n {
    r = r + r
    if y < 0 { r = r + x }
    y = y + y
    n = n - 1
  }
  return r
}\` + DIV
}`,
    },
    checks: [
      { call: 'run2(library() + " a = mul(5, 3)").vars.a', expect: 15, message: 'Your mul, run by the interpreter.' },
      { call: 'runTally2("a = 5 * 3", library()).vars.a', expect: 15, message: '* compiles to your mul, on your machine.' },
      { call: 'runTally2("a = 25 * 81 b = 7 * 0", library()).vars', expect: { a: 2025, b: 0 }, message: 'Bigger numbers, and times 0.' },
      { call: 'runTally2("a = 100 / 7 b = 2025 / 45", library()).vars', expect: { a: 14, b: 45 }, message: 'Division drops the remainder.' },
      { call: '(src => JSON.stringify(runTally2(src, library()).vars) === JSON.stringify(run2(src).vars))("x = 2 + 3 * 4 y = (2 + 3) * 4 z = 100 / 7 - 1")', expect: true, message: 'Compiled with the library and interpreted agree.' },
      { call: 'runTally2("a = 7 * 1000", library()).steps < 1000', expect: true, message: 'Twelve rounds of doubling, not a thousand additions.' },
      { call: 'runTally2("a = 1 + 2", library()).words < runTally2("a = 1 * 2", library()).words', expect: true, message: 'mul is compiled in only when a program uses *.' },
    ],
    tryIt: ['runTally2("a = 64 * 64", library()).vars', 'runTally2("a = 2047 / 2", library()).vars', 'runTally2("a = 4095 / 2", library()).vars', 'compile2("a = 6 * 7", library())'],
    quiz: [
      { q: 'Why does mul take 12 rounds whatever the numbers are?', options: ['It does one round per bit of y, and a word has 12 bits', 'It adds x to itself y times', 'Because 12 is the largest number', 'It doesn\'t'], answer: 0, why: 'The paper method has a row per digit; in binary a 12-bit number has 12 digits.' },
      { q: 'How does `if y < 0` read y\'s top bit?', options: ['In 12-bit two\'s complement the top bit is the sign, so negative means the top bit is 1', 'It compares with 0 only', 'It divides y by 2', 'It can\'t'], answer: 0, why: 'The negative flag (2.7) is the top bit itself.' },
      { q: 'Why is div wrong for 4095 / 2?', options: ['< treats numbers from 2048 up as negative, so its test fails', 'mul is wrong', 'Division by 2 is impossible', 'The library is too big'], answer: 0, why: '4095 has its top bit set, so to < it is −1. The cure is a wider word, or an unsigned compare.' },
    ],
    limit: 'Your language has functions, lists, text, multiply and divide, all running on your machine. Time to write a real program with them.',
  },

  {
    id: 'fcu-4-14-gate', stage: STAGE, num: '4.14', minutes: 45,
    title: 'Gate: your machine writes a number as text',
    makes: 'A Tally 2 program that turns any number below 2048 into the codes of its digits, compiled and run on your machine',
    walk: [
      {"say": "Everything a computer shows you is text, and a number in a word is not text. To show 2025, a program must make the **characters** 2, 0, 2, 5, each as its code from 1.8.", "ask": {"kind": "number", "prompt": "What is the code of the character 5?", "answer": 53, "hint": "The character 0 is 48.", "why": "48 + 5 = 53."}},
      {"say": "The last digit of a number is its remainder after dividing by 10: 2025 / 10 is 202, and 2025 − 202 × 10 = 5. Then go on with 202.", "ask": {"kind": "number", "prompt": "What is the last digit of 202?", "answer": 2, "hint": "202 − 20 × 10.", "why": "202 / 10 = 20, and 202 − 200 = 2."}},
      {"say": "The digits come out last first, so write them into the text from the **right**: start at position 4 of a 5-character text and move left. A text that starts as \"00000\" ends up as \"02025\".", "ask": {"kind": "choice", "prompt": "After the first round, which position of \"00000\" holds the 5?", "options": ["4 (the last)", "0 (the first)"], "answer": "4 (the last)", "hint": "The first digit out is the ones digit.", "why": "The ones digit goes at the right end. Each round moves one place left."}},
      {"say": "The loop runs while i is still 0 or more. Taking 1 from 0 gives 4095 in 12 bits, so `while i + 1` stops exactly when i has gone past 0: 4095 + 1 wraps to 0.", "ask": {"kind": "number", "prompt": "After position 0, i becomes 0 − 1. What is i + 1 then, in 12 bits?", "answer": 0, "hint": "0 − 1 wraps to 4095.", "why": "4095 + 1 wraps to 0, so the while stops."}},
      {"say": "The checks run your program for several numbers on your own machine, compiled by your compiler with your library, and compare the text with what the interpreter makes. Below, the checking helper is given; the program is yours."},
    ],
    board: [
      `Showing a number means making its digits' **codes**. The last digit of n is n − (n / 10) × 10, the remainder, and its code is that plus 48 (1.8). Then n becomes n / 10 and the next digit comes out, from right to left. Write them into a text from the right end: \`out = "00000"\` becomes "02025".

Your program is Tally, compiled by your compile2, with * and / from your library, assembled by your assembler and run on your second machine. Every layer from 3.1 to 4.13 is yours.`,
      `The gate checks numbers below 2048 (4.13's limit), including 0 and 2047, and compares what your machine writes with what the interpreter writes. \`digitsProgram(n)\` makes the program with n in it, so no answer can be written in.`,
    ],
    play: { widget: 'tally2compile', say: 'Run your digits program on your machine for any number below 2048, and read the codes it wrote back as text.' },
    predict: { q: 'How many rounds of the loop does it take to write 7 into "00000", and what are the other positions?', a: 'Five rounds, one per position: 7 goes at position 4, and n is 0 after that, so positions 3 to 0 each get 0 + 48, the character 0: "00007".' },
    pieces: [
      {
        note: 'agree runs a program both ways and gives true only if every main variable and list is the same.',
        code: `// agree(source, library): run on your machine and in the
// interpreter, and compare everything.
function agree(source, library = '') {
  const a = runTally2(source, library)
  const b = run2(library + '\\n' + source)
  const same = x => JSON.stringify(x)
  return same(a.vars) === same(b.vars) &&
    same(a.lists) === same(b.lists)
}`,
      },
    ],
    flow: { id: 'digitsTally', after: 0, say: 'Step through the digits program for a number: each round takes the last digit, writes its code, and moves left.' },
    turn: {
      know: 'Tally 2 has functions, lists, text in quotes and * and / from your library. The remainder of n after dividing by 10 is `n - q * 10` with `q = n / 10`. A character\'s code is its digit plus 48. String joining in JavaScript: `\'digits(\' + n + \')\'`.',
      task: 'Write the program that turns a number into text, as a function that gives the Tally source with the number in it.',
      needs: [
        'In **codes.js**, write `digitsProgram(n)` returning Tally text.',
        'It makes `out = "00000"`, defines `fn digits(n)` that walks i from 4 down while `i + 1`, putting the code of n\'s last digit at `out[i]` and replacing n with n / 10, and ends by calling `digits(<the number>)`.',
      ],
      hint: 'Inside the loop: `q = n / 10`, `out[i] = n - q * 10 + 48`, `n = q`, `i = i - 1`. End the text with `\'digits(\' + n + \')\'`.',
      solution: `// digitsProgram(n): Tally that writes n's digits, as codes,
// into the text out, from the right.
function digitsProgram(n) {
  return \`
out = "00000"
fn digits(n) {
  i = 4
  while i + 1 {
    q = n / 10
    out[i] = n - q * 10 + 48
    n = q
    i = i - 1
  }
  return 0
}
digits(\` + n + ')'
}`,
    },
    checks: [
      { call: 'codesToText(runTally2(digitsProgram(2025), library()).lists.out.slice(0, 5))', expect: '02025', message: 'Your machine wrote 2025 as text.' },
      { call: 'codesToText(runTally2(digitsProgram(0), library()).lists.out.slice(0, 5))', expect: '00000', message: 'Zero is all zeros.' },
      { call: 'codesToText(runTally2(digitsProgram(7), library()).lists.out.slice(0, 5))', expect: '00007', message: 'One digit, at the right end.' },
      { call: 'codesToText(runTally2(digitsProgram(2047), library()).lists.out.slice(0, 5))', expect: '02047', message: 'The largest number below the 12-bit limit of 4.13.' },
      { call: 'runTally2(digitsProgram(1234), library()).lists.out[5]', expect: 0, message: 'The end marker is still there.' },
      { call: '[1, 99, 1000, 1999].every(n => agree(digitsProgram(n), library()))', expect: true, message: 'Your machine and your interpreter agree for every number tried.' },
    ],
    tryIt: ['runTally2(digitsProgram(1984), library())', 'compile2(digitsProgram(42), library()).split("\\n").length', 'agree(digitsProgram(321), library())'],
    quiz: [
      { q: 'Why do the digits come out from right to left?', options: ['The remainder after dividing by 10 is the last digit, and dividing drops it so the next comes out', 'Because text is written backwards', 'The machine reads right to left', 'For speed'], answer: 0, why: 'n − (n / 10) × 10 is the ones digit; n / 10 shifts the rest down one place.' },
      { q: 'Why add 48 to each digit?', options: ['The character 0 has code 48, so digit plus 48 is the digit\'s code', 'To make it bigger than 32', 'Because 48 is a space', 'For the end marker'], answer: 0, why: 'The table of 1.8: characters 0 to 9 are codes 48 to 57.' },
      { q: 'Which of your layers does this program run through?', options: ['Your compiler, library, assembler and second machine, all from earlier lessons', 'Only JavaScript', 'Only the interpreter', 'The lab\'s code'], answer: 0, why: 'compile2 (4.11–4.13), assembleFor (3.7), cpuStep2 (3.6–3.10): every layer is one you built.' },
    ],
    limit: 'Your machine can now make text, but nobody can see it: the codes sit in memory. Stage 6 lets a program print through the kernel. A screen and a keyboard wired to memory would let it show and listen directly.',
  },
]
