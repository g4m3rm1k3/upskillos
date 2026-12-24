// Module 3: Names and functions. The calculator learns letters, then constants, then variables,
// then functions such as sqrt and sin, then the shorthand 2x, and finally definitions like
// f(x):=x^2+1, which is what a graphing calculator graphs.
const t = String.raw
const M = 'Names and functions'

export const names = [
  {
    id: 'gr-name-tokens', module: M, title: 'Letters make names', minutes: 10,
    objective: 'Teach the tokenizer to read words such as x, pi and sin as name tokens.',
    why: { title: 'A graphing calculator is all about x', story: 'Try calculate("pi") or calculate("2x") now: the tokenizer stops at the first letter. Everything from here on, constants, variables, sin and cos, and graphs of f(x), needs the calculator to read letters. So the first job is the same as for numbers: read a whole word as one token.' },
    math: [
      'In algebra a letter stands for a number: a **constant** whose value is fixed, like π, or a **variable** whose value changes, like x. Before the calculator can know what a letter means, it has to read it.',
      'Reading a word works like reading a number: keep going while the characters are letters, then report the word and where it ended. `"pi*2"` becomes a name, an operator and a number.',
      'One decision to make now: is `xy` the single name "xy", or x times y? The TI-Nspire reads `xy` as one name, and so will we. To multiply, write `x*y` or `x y` with a space.',
    ],
    predict: { question: 'How many tokens are in "2pi+sin(x)", and what types?', answer: 'Seven: 2 (number), pi (name), + (op), sin (name), ( (op), x (name), ) (op).' },
    recall: [{"q":"Draw the tree for 2 + 3 * 4.","a":"+ at the top; left branch 2; right branch a * node with 3 and 4."},{"q":"Why does 2^3^2 give 512, not 64?","a":"Powers group from the right: 2^(3^2) = 2^9 = 512. parsePower calls itself for the exponent."},{"q":"What is −3^2 on the calculator, and why?","a":"−9. The power binds tighter than the minus sign in front, so it is −(3^2)."}],
    code: [
      { append: `function isLetter(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')
}

function readName(text, start) {
  let i = start
  while (i < text.length && isLetter(text[i])) i = i + 1
  return { value: text.slice(start, i), end: i }
}` },
      { replace: 'tokenize', code: `function tokenize(text) {
  const tokens = []
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (isDigit(ch) || ch === '.') {
      const number = readNumber(text, i)
      tokens.push({ type: 'number', value: number.value })
      i = number.end
    } else if (isLetter(ch)) {
      const name = readName(text, i)
      tokens.push({ type: 'name', value: name.value })
      i = name.end
    } else if (ch === ' ') {
      i = i + 1
    } else if ('+-*/^()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i = i + 1
    } else {
      throw new Error('I don\\'t know the symbol "' + ch + '" (position ' + (i + 1) + ')')
    }
  }
  return tokens
}` },
    ],
    explain: [
      { code: 'function isLetter(ch) {', meaning: 'The same idea as isDigit: letters come in order too, lower case a to z and upper case A to Z.' },
      { code: "  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')", meaning: 'A letter is between a and z, or between A and Z.' },
      { code: 'function readName(text, start) {', meaning: 'Read a whole word, such as sin or pi, starting at position start.' },
      { code: 'let i = start', meaning: 'The finger starts where the word starts.' },
      { code: '  while (i < text.length && isLetter(text[i])) i = i + 1', meaning: 'Walk past every letter of the word. A loop body this short can sit on the same line.' },
      { code: '  return { value: text.slice(start, i), end: i }', meaning: 'slice copies the characters from start up to (not including) i: the whole word.' },
      { code: '    } else if (isLetter(ch)) {', meaning: 'In tokenize, a letter starts a name, read the same way readNumber reads a number.' },
      { code: 'const name = readName(text, i)', meaning: 'A letter starts a name: read the whole word at once.' },
      { code: 'tokens.push({ type: \'name\', value: name.value })', meaning: 'A third kind of token. The parser will decide later whether the name is a constant, a variable or a function.' },
      { code: 'i = name.end', meaning: 'Carry on reading just after the word.' },
    ],
    trace: { title: 'tokenize("2pi")', columns: ['i', 'ch', 'action', 'tokens'], rows: [['0', '"2"', 'readNumber → 2, end 1', '[2]'], ['1', '"p"', 'readName → "pi", end 3', '[2, pi]']] },
    tryIt: ['tokenize("2pi")', 'tokenize("sin(x)")', 'tokenize("xy + x y")', 'calculate("pi")'],
    checks: [
      { call: 'tokenize("pi*2")', expect: [{ type: 'name', value: 'pi' }, { type: 'op', value: '*' }, { type: 'number', value: 2 }], message: 'tokenize("pi*2") should give a name token "pi", then * and 2.' },
      { call: 'tokenize("2x")', expect: [{ type: 'number', value: 2 }, { type: 'name', value: 'x' }], message: '"2x" is a number followed by a name.' },
      { call: 'readName("sin(x)", 0)', expect: { value: 'sin', end: 3 }, message: 'readName should stop at the first character that is not a letter.' },
    ],
    quiz: [
      { q: 'In algebra, what is the difference between a constant and a variable?', options: ['A constant has a fixed value (like π); a variable can take different values (like x)', 'Constants are numbers, variables are letters', 'There is none', 'Variables are always x'], answer: 0, why: 'Both are written as letters; what differs is whether the value can change.' },
      { q: 'How does our tokenizer read "ab"?', options: ['As one name, "ab"', 'As a times b', 'As two names', 'As an error'], answer: 0, why: 'readName keeps going while there are letters, like the TI-Nspire.' },
    ],
  },
  {
    id: 'gr-constants', module: M, title: 'π and e', minutes: 14,
    objective: 'Give the names pi and e their values, and see where those two numbers come from.',
    why: { title: 'Two numbers every calculator knows', story: 'Every scientific calculator has a π key and an e key. π comes from circles and e comes from growth, and between them they appear in almost every graph you will draw: waves, bells, spirals and decay. Our calculator can read the names; now it needs to know what they mean.' },
    math: [
      '**π** is the distance around any circle divided by the distance across it. Whatever the size of the circle, the answer is the same: about 3.14159. The circumference of a circle is therefore $C = \\pi d$.',
      '**e** comes from growth. Put 1 dollar in a bank that pays 100% interest a year. Paid once, you end with 2. Paid as 50% twice, you get $1.5^2 = 2.25$. Paid in n small pieces, you get $(1 + \\tfrac1n)^n$. As n grows, this creeps up to a limit: e ≈ 2.71828. Drag the slider to watch it.',
      'In the tree, a name becomes a new kind of leaf: `{ type: \'name\', name: \'pi\' }`. evaluate looks names up in a table called CONSTANTS. An unknown name gets a clear error.',
    ],
    notation: [{ tex: t`\pi = \frac{C}{d} \approx 3.14159 \qquad e = \lim_{n\to\infty}\left(1+\frac1n\right)^n \approx 2.71828`, say: 'π from circles, e from compound growth.' }],
    widget: 'e-limit',
    predict: { question: 'What is (1 + 1/4)^4, interest paid in four pieces?', answer: '1.25^4 ≈ 2.441. More pieces give more, but the growth slows down: it never passes e ≈ 2.718.' },
    code: [
      { append: `const CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
}

function lookup(name) {
  if (name in CONSTANTS) return CONSTANTS[name]
  throw new Error('I don\\'t know the name "' + name + '"')
}` },
      { replace: 'parsePrimary', code: `function parsePrimary(r) {
  const token = next(r)
  if (token && token.type === 'number') return num(token.value)
  if (token && token.type === 'name') return { type: 'name', name: token.value }
  if (isOp(token, '(')) {
    const inside = parseSum(r)
    if (!isOp(next(r), ')')) throw new Error('A ( is missing its )')
    return inside
  }
  throw new Error('Expected a number or (')
}` },
      { replace: 'evaluate', code: `function evaluate(node) {
  if (node.type === 'number') return node.value
  if (node.type === 'name') return lookup(node.name)
  const a = evaluate(node.left)
  const b = evaluate(node.right)
  if (node.op === '+') return a + b
  if (node.op === '-') return a - b
  if (node.op === '*') return a * b
  if (node.op === '/') return a / b
  if (node.op === '^') return a ** b
  throw new Error('Unknown operator ' + node.op)
}` },
    ],
    explain: [
      { code: 'const CONSTANTS = {', meaning: 'An object used as a table: each name points to its value. Math.PI and Math.E are JavaScript\'s built-in values.' },
      { code: 'pi: Math.PI,', meaning: 'π to the 16 digits a JavaScript number can hold: 3.141592653589793.' },
      { code: 'e: Math.E,', meaning: 'Euler\'s number e = 2.718281828459045, the base of natural growth. It returns in the calculus modules.' },
      { code: 'function lookup(name) {', meaning: 'What number does this name stand for? One place to ask, so later steps can add more places to look.' },
      { code: '  if (name in CONSTANTS) return CONSTANTS[name]', meaning: '`name in CONSTANTS` asks whether the table has that name. CONSTANTS[name] reads its value.' },
      { code: 'throw new Error(\'I don\\\'t know the name "\' + name + \'"\')', meaning: 'An unknown name is an error, not 0 and not NaN: a typo like pj should be noticed.' },
      { code: "  if (token && token.type === 'name') return { type: 'name', name: token.value }", meaning: 'In parsePrimary, a name token becomes a name leaf in the tree.' },
      { code: "  if (node.type === 'name') return lookup(node.name)", meaning: 'In evaluate, a name leaf is worth whatever lookup finds for it.' },
    ],
    tryIt: ['calculate("pi")', 'calculate("2*pi*3")', 'calculate("e^1")', 'calculate("(1+1/1000)^1000")', 'calculate("tau")'],
    checks: [
      { call: 'calculate("pi")', expect: Math.PI, message: 'calculate("pi") should give π: add CONSTANTS, lookup, and the name branches.' },
      { call: 'calculate("2*pi*3")', expect: 6 * Math.PI, message: 'The circumference of a circle of radius 3 is 2π × 3.' },
      { call: 'calculate("e^2")', expect: Math.E ** 2, message: 'e should be about 2.71828.' },
      { call: 'calculate("tau")', throws: true, message: 'An unknown name should throw an Error.' },
    ],
    quiz: [
      { q: 'A wheel is 0.5 m across. About how far does it roll in one turn?', options: ['About 1.57 m (π × 0.5)', '0.5 m', '1 m', '3.14 m'], answer: 0, why: 'One turn rolls out the circumference: C = πd.' },
      { q: 'What does (1 + 1/n)^n approach as n grows?', options: ['e ≈ 2.718', 'Infinity', '2', '1'], answer: 0, why: 'More, smaller interest payments help less and less; the limit is e.' },
    ],
  },
  {
    id: 'gr-variables', module: M, title: 'Variables: one expression, many values', minutes: 12,
    objective: 'Evaluate an expression with a value for x supplied from outside, using a scope.',
    why: { title: 'A graph is one expression evaluated hundreds of times', story: 'To draw y = x² + 1, the calculator works out x² + 1 for x = −5, then −4.99, then −4.98, and so on across the screen. The expression stays the same; only x changes. So evaluate needs a way to be told "this time, x is 3".' },
    math: [
      'Working out an expression for a given value is called **substitution**: in $x^2 + 1$ with $x = 3$ we replace x by 3 and get $9 + 1 = 10$.',
      'In code, the values come in an object called a **scope**: `{ x: 3 }`. evaluate passes the scope down to every branch, and lookup checks the scope before the constants.',
      'Drag x in the machine below. Each dot is one substitution; together they already look like a graph. That is the whole idea of graphing.',
    ],
    notation: [{ tex: t`f(x) = x^2 + 1 \qquad f(3) = 3^2 + 1 = 10`, say: 'f(3) means: substitute 3 for x.' }],
    widget: 'substitution',
    predict: { question: 'For x² − 2x, what are the values at x = 0, 1, 2 and 3?', answer: '0, −1, 0, 3. The values go down then up again: the graph is a U shape with its lowest point at x = 1.' },
    code: [
      { replace: 'lookup', code: `function lookup(name, scope) {
  if (scope && name in scope) return scope[name]
  if (name in CONSTANTS) return CONSTANTS[name]
  throw new Error('I don\\'t know the name "' + name + '"')
}` },
      { replace: 'evaluate', code: `function evaluate(node, scope) {
  if (node.type === 'number') return node.value
  if (node.type === 'name') return lookup(node.name, scope)
  const a = evaluate(node.left, scope)
  const b = evaluate(node.right, scope)
  if (node.op === '+') return a + b
  if (node.op === '-') return a - b
  if (node.op === '*') return a * b
  if (node.op === '/') return a / b
  if (node.op === '^') return a ** b
  throw new Error('Unknown operator ' + node.op)
}` },
      { replace: 'calculate', code: `function calculate(text, scope) {
  return evaluate(parse(tokenize(text)), scope)
}` },
    ],
    explain: [
      { code: 'function lookup(name, scope) {', meaning: 'lookup now also gets the scope: the variables that exist right now, such as { x: 2 }.' },
      { code: '  if (scope && name in scope) return scope[name]', meaning: 'First look in the scope, if there is one. A value given there wins over a constant of the same name.' },
      { code: 'function evaluate(node, scope) {', meaning: 'evaluate takes the scope as a second input...' },
      { code: 'if (node.type === \'name\') return lookup(node.name, scope)', meaning: 'Pass the scope to lookup, so x can be found.' },
      { code: '  const a = evaluate(node.left, scope)', meaning: '...and hands it to both branches, so a name anywhere in the tree can find its value.' },
      { code: 'const b = evaluate(node.right, scope)', meaning: 'Both branches get the same scope: x means the same thing everywhere in one expression.' },
      { code: 'function calculate(text, scope) {', meaning: 'calculate passes the scope it is given down to evaluate. Leave it out and there are just the constants.' },
      { code: '  return evaluate(parse(tokenize(text)), scope)', meaning: 'calculate passes the scope straight through. Without one, scope is undefined and only constants work.' },
    ],
    tryIt: ['calculate("x^2+1", { x: 3 })', 'calculate("x*x - 2*x", { x: 1 })', 'calculate("a*t^2/2", { a: 9.8, t: 2 })', 'calculate("x+1")'],
    checks: [
      { call: 'calculate("x^2+1", { x: 3 })', expect: 10, message: 'calculate("x^2+1", { x: 3 }) should give 10: pass scope to evaluate and lookup.' },
      { call: 'calculate("a*t^2/2", { a: 9.8, t: 2 })', expect: 19.6, message: 'Every name in the scope should be found, in every branch.' },
      { call: 'calculate("pi", {})', expect: Math.PI, message: 'Constants should still work when the scope does not have the name.' },
      { call: 'calculate("x+1")', throws: true, message: 'Without a scope, x is unknown.' },
    ],
    quiz: [
      { q: 'If f(x) = 3x − 1, what is f(4)?', options: ['11', '12', '3', '34'], answer: 0, why: 'Substitute 4 for x: 3 × 4 − 1 = 11.' },
      { q: 'Why does a graph need variables?', options: ['It evaluates the same expression at many values of x', 'To store colours', 'Variables are faster', 'It does not'], answer: 0, why: 'Each point on a graph is one substitution.' },
    ],
  },
  {
    id: 'gr-calls', module: M, title: 'Functions: sqrt, abs, ln, exp', minutes: 14,
    objective: 'Parse calls such as sqrt(x) and evaluate them with a table of functions.',
    why: { title: 'Square roots and logarithms', story: 'A scientific calculator\'s keys are mostly functions: √, |x|, ln, eˣ, sin. Each takes a number and gives a number back. In the tree, a call is a new kind of node with a name and one branch: its input.' },
    math: [
      'A **function** is a rule that turns each input into one output: √9 = 3, |−4| = 4.',
      'Some inputs are not allowed. √−1 has no real answer, and ln 0 has none either. The set of allowed inputs is the function\'s **domain**. JavaScript gives NaN (not a number) or −Infinity for these, and later the grapher will leave a gap there.',
      '**ln** is the natural logarithm: ln y asks "e to what power gives y?". So ln e = 1 and ln 1 = 0. **exp**(x) is $e^x$, its opposite: exp(ln 5) = 5.',
      'When parsePrimary reads a name and the next token is `(`, it is a call: read the input inside the brackets, like any bracketed expression.',
    ],
    notation: [{ tex: t`\ln y = x \iff e^x = y \qquad \sqrt{x}\ \text{needs}\ x \ge 0`, say: 'ln undoes exp; the square root has a domain.' }],
    widget: 'tree',
    predict: { question: 'What do sqrt(16) + abs(-4) and ln(exp(2)) give?', answer: '4 + 4 = 8, and 2: ln undoes exp.' },
    code: [
      { append: `const FUNCTIONS = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  exp: Math.exp,
}

function callFunction(name, x, scope) {
  if (name in FUNCTIONS) return FUNCTIONS[name](x)
  throw new Error('I don\\'t know the function "' + name + '"')
}` },
      { replace: 'parsePrimary', code: `function parsePrimary(r) {
  const token = next(r)
  if (token && token.type === 'number') return num(token.value)
  if (token && token.type === 'name') {
    if (isOp(peek(r), '(')) {
      next(r)
      const arg = parseSum(r)
      if (!isOp(next(r), ')')) throw new Error('A ( is missing its )')
      return { type: 'call', name: token.value, arg: arg }
    }
    return { type: 'name', name: token.value }
  }
  if (isOp(token, '(')) {
    const inside = parseSum(r)
    if (!isOp(next(r), ')')) throw new Error('A ( is missing its )')
    return inside
  }
  throw new Error('Expected a number or (')
}` },
      { replace: 'evaluate', code: `function evaluate(node, scope) {
  if (node.type === 'number') return node.value
  if (node.type === 'name') return lookup(node.name, scope)
  if (node.type === 'call') return callFunction(node.name, evaluate(node.arg, scope), scope)
  const a = evaluate(node.left, scope)
  const b = evaluate(node.right, scope)
  if (node.op === '+') return a + b
  if (node.op === '-') return a - b
  if (node.op === '*') return a * b
  if (node.op === '/') return a / b
  if (node.op === '^') return a ** b
  throw new Error('Unknown operator ' + node.op)
}` },
    ],
    explain: [
      { code: 'const FUNCTIONS = {', meaning: 'A table of the functions the calculator knows: name on the left, JavaScript\'s function on the right.' },
      { code: 'sqrt: Math.sqrt,', meaning: 'Square root: sqrt(9) is 3.' },
      { code: 'abs: Math.abs,', meaning: 'Absolute value, the distance from 0: abs(-4) is 4.' },
      { code: '  ln: Math.log,', meaning: 'A table of functions. JavaScript calls the natural logarithm Math.log; we call it ln, like the calculator key.' },
      { code: 'exp: Math.exp,', meaning: 'exp(x) is e to the power x, the inverse of ln.' },
      { code: 'function callFunction(name, x, scope) {', meaning: 'Apply the function called `name` to the number x. The scope comes in now so a later step can look there too.' },
      { code: '  if (name in FUNCTIONS) return FUNCTIONS[name](x)', meaning: 'Look the function up, then call it with the input x. The scope will matter in step 23.' },
      { code: 'throw new Error(\'I don\\\'t know the function "\' + name + \'"\')', meaning: 'An unknown function name is an error, as with unknown names.' },
      { code: 'next(r)', meaning: 'Use up the ( that starts the argument.' },
      { code: 'if (token && token.type === \'name\') {', meaning: 'A name might be a constant or variable (pi, x) or the start of a call (sin(…)). What comes next decides.' },
      { code: "    if (isOp(peek(r), '(')) {", meaning: 'In parsePrimary: a name followed by ( is a call, not a variable.' },
      { code: 'const arg = parseSum(r)', meaning: 'The argument is a whole expression: sin(2x + 1) works.' },
      { code: "      return { type: 'call', name: token.value, arg: arg }", meaning: 'A call node: the function\'s name and its input, which can be any expression.' },
      { code: 'return { type: \'name\', name: token.value }', meaning: 'No bracket after it: a plain name.' },
      { code: "  if (node.type === 'call') return callFunction(node.name, evaluate(node.arg, scope), scope)", meaning: 'In evaluate: work out the input first, then apply the function to it.' },
    ],
    tryIt: ['calculate("sqrt(16) + abs(-4)")', 'calculate("ln(exp(2))")', 'calculate("sqrt(-1)")', 'calculate("ln(0)")', 'parse(tokenize("sqrt(x+1)"))', 'calculate("cbrt(8)")'],
    checks: [
      { call: 'calculate("sqrt(16) + abs(-4)")', expect: 8, message: 'sqrt(16) + abs(−4) should give 8: parse calls and evaluate them with FUNCTIONS.' },
      { call: 'calculate("ln(e)")', expect: 1, message: 'ln should be the natural logarithm, Math.log.' },
      { call: 'calculate("sqrt(x^2)", { x: -3 })', expect: 3, message: 'The input of a call can be any expression, with variables.' },
      { call: 'calculate("sqrt(-1)")', expect: NaN, message: '√−1 is outside the domain: NaN.' },
      { call: 'calculate("cbrt(8)")', throws: true, message: 'An unknown function should throw.' },
    ],
    quiz: [
      { q: 'What is the domain of the square root (with real numbers)?', options: ['All numbers 0 and above', 'All numbers', 'Only positive whole numbers', 'Numbers between 0 and 1'], answer: 0, why: 'No real number squared gives a negative.' },
      { q: 'What is ln(1)?', options: ['0', '1', 'e', 'Undefined'], answer: 0, why: 'e⁰ = 1, so ln 1 = 0.' },
    ],
  },
  {
    id: 'gr-implicit', module: M, title: '2x means 2 × x', minutes: 12,
    objective: 'Accept the algebra shorthand where writing things side by side means multiplying.',
    why: { title: 'Nobody types 2*x', story: 'In algebra we write 2x, 3(x + 1), 2πr and (x + 1)(x − 1). Right now calculate("2x", { x: 5 }) stops with "Unexpected". A graphing calculator has to read algebra as people write it.' },
    math: [
      'Writing two things side by side, **juxtaposition**, means multiply: $2x = 2 \\times x$, $3(x+1) = 3 \\times (x+1)$.',
      'Where does it go in the levels? On the TI-Nspire, implicit multiplication is ordinary multiplication: same level as × and ÷, left to right. So $2x^2 = 2 \\times x^2$ (powers still first), and the internet\'s favourite argument, $6 \\div 2(1+2)$, is $6 \\div 2 \\times 3 = 9$.',
      'The rule in code: inside parseProduct, if the next token is a **name** or a **(**, there is a hidden ×. We do not do it for a number, so `2 3` still gives an error instead of quietly becoming 6.',
    ],
    notation: [{ tex: t`6 \div 2(1+2) = 6 \div 2 \times 3 = 3 \times 3 = 9`, say: 'Implicit multiplication at the same level as ×, read left to right (the TI-Nspire convention).' }],
    widget: 'tree',
    predict: { question: 'With x = 3, what is 2x^2, and what is (2x)^2?', answer: '2 × 9 = 18, and 6² = 36. The power binds to x alone unless brackets say otherwise.' },
    code: [{ replace: 'parseProduct', code: `function parseProduct(r) {
  let left = parseUnary(r)
  while (true) {
    const token = peek(r)
    if (isOp(token, '*/')) {
      next(r)
      left = bin(token.value, left, parseUnary(r))
    } else if (token && (token.type === 'name' || isOp(token, '('))) {
      left = bin('*', left, parseUnary(r))
    } else {
      return left
    }
  }
}` }],
    explain: [
      { code: '  while (true) {', meaning: 'Loop until one of the branches returns. Each pass reads one more factor.' },
      { code: 'const token = peek(r)', meaning: 'Look at what comes next without using it up yet.' },
      { code: "    if (isOp(token, '*/')) {", meaning: 'A written × or ÷, as before.' },
      { code: 'next(r)', meaning: 'It is a written × or ÷: use it up.' },
      { code: 'left = bin(token.value, left, parseUnary(r))', meaning: 'Join as before, with whichever of × or ÷ it was.' },
      { code: "    } else if (token && (token.type === 'name' || isOp(token, '('))) {", meaning: 'A name or an opening bracket right after a factor means a hidden ×. We do not take() the token: it is the start of the next factor.' },
      { code: "      left = bin('*', left, parseUnary(r))", meaning: 'Build the same × node as if the * had been typed.' },
    ],
    tryIt: ['calculate("2x", { x: 5 })', 'calculate("2x^2", { x: 3 })', 'calculate("6/2(1+2)")', 'calculate("(x+1)(x-1)", { x: 4 })', 'parse(tokenize("2pi r"))', 'calculate("2 3")'],
    checks: [
      { call: 'calculate("2x", { x: 5 })', expect: 10, message: '2x with x = 5 should give 10: a name after a factor means ×.' },
      { call: 'calculate("3(x+1)", { x: 2 })', expect: 9, message: 'An opening bracket after a factor also means ×.' },
      { call: 'calculate("2x^2", { x: 3 })', expect: 18, message: 'Powers still come first: 2x² = 2 × 9.' },
      { call: 'calculate("6/2(1+2)")', expect: 9, message: 'Same level as ÷, left to right: 6 ÷ 2 × 3 = 9.' },
      { call: 'calculate("2 3")', throws: true, message: 'Two numbers side by side should still be an error.' },
    ],
    quiz: [
      { q: 'With the TI-Nspire convention, what is 8 ÷ 2(2 + 2)?', options: ['16', '1', '8', '4'], answer: 0, why: '8 ÷ 2 × 4, left to right: 4 × 4 = 16. Some books give implicit multiplication higher priority, which gives 1: write brackets when it matters.' },
      { q: 'What does 3x² mean?', options: ['3 × (x²)', '(3x)²', '3² × x', '9x'], answer: 0, why: 'The power applies only to x.' },
    ],
  },
  {
    id: 'gr-trig', module: M, title: 'sin and cos, and radians', minutes: 16,
    objective: 'Add sin, cos and tan, understand why they use radians, and let 30deg mean 30 degrees.',
    why: { title: 'Waves, circles, and every rotation in 3D', story: 'sin and cos describe anything that goes round or back and forth: sound, tides, a swinging pendulum, a point on a wheel. They will also turn our 3D surfaces later. But try sin(30) on a calculator in the wrong mode and you get −0.988 instead of 0.5. The difference is the unit of angle.' },
    math: [
      'Walk an angle round a circle of radius 1. **cos** is how far right you are, **sin** is how far up. At 30° you are 0.866 right and 0.5 up.',
      'Degrees split a turn into 360 parts: an old choice, from Babylonian astronomy. **Radians** measure an angle by the distance walked along the circle of radius 1. A full turn is the whole circumference, 2π, so 360° = 2π radians and 180° = π.',
      'Radians make the maths cleaner (calculus formulas for sin and cos only work in radians), so JavaScript\'s Math.sin uses them. The TI-Nspire has a mode switch. We add the constant `deg` = π/180: then, thanks to implicit multiplication, `sin(30deg)` reads exactly as you would say it.',
    ],
    notation: [{ tex: t`360^\circ = 2\pi\ \text{rad} \qquad 1^\circ = \tfrac{\pi}{180}\ \text{rad} \qquad \sin^2\theta + \cos^2\theta = 1`, say: 'Converting degrees to radians, and Pythagoras on the unit circle.' }],
    widget: 'unit-circle',
    predict: { question: 'What are sin(90deg) and cos(180deg)? (Picture the point on the circle.)', answer: '1 (straight up) and −1 (straight left).' },
    code: [
      { replace: 'FUNCTIONS', code: `const FUNCTIONS = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
}` },
      { replace: 'CONSTANTS', code: `const CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
  deg: Math.PI / 180,
}` },
    ],
    explain: [
      { code: '  sin: Math.sin,', meaning: 'Add sin, cos and tan to the FUNCTIONS table. They take radians.' },
      { code: 'cos: Math.cos,', meaning: 'Cosine, the x coordinate of the point at angle x on the unit circle.' },
      { code: 'tan: Math.tan,', meaning: 'Tangent, sin(x)/cos(x): the slope of the line at angle x.' },
      { code: '  deg: Math.PI / 180,', meaning: 'One degree in radians. 30deg becomes 30 × π/180 = π/6 by implicit multiplication.' },
    ],
    tryIt: ['calculate("sin(30deg)")', 'calculate("sin(30)")', 'calculate("cos(pi)")', 'calculate("sin(x)^2 + cos(x)^2", { x: 1.234 })', 'calculate("tan(45deg)")'],
    checks: [
      { call: 'calculate("sin(30deg)")', expect: 0.5, message: 'sin(30deg) should be 0.5: add sin to FUNCTIONS and deg to CONSTANTS.' },
      { call: 'calculate("cos(pi)")', expect: -1, message: 'cos(π) is −1: halfway round the circle.' },
      { call: 'calculate("tan(45deg)")', expect: 1, message: 'tan is sin ÷ cos; at 45° they are equal.' },
    ],
    quiz: [
      { q: 'How many radians are in a full turn?', options: ['2π', '360', 'π', '1'], answer: 0, why: 'A full turn walks the whole circumference of a radius-1 circle: 2π.' },
      { q: 'Why does sin(30) give about −0.988 here?', options: ['30 is read as 30 radians, almost 5 turns', 'sin is broken', '30 is too big', 'It should give 0.5'], answer: 0, why: 'Write sin(30deg) to mean degrees.' },
    ],
  },
  {
    id: 'gr-make-function', module: M, title: 'Parse once, evaluate many times', minutes: 12,
    objective: 'Turn text such as "x^2+1" into a real JavaScript function of x, parsing only once.',
    why: { title: '800 points, one parse', story: 'A graph 800 pixels wide needs 800 values of f(x). calculate would tokenize and parse the same text 800 times, getting the same tree every time. Better: parse once, keep the tree, and evaluate only the tree for each x.' },
    math: [
      'In maths, a function is a thing in its own right: f is the rule, f(3) is one value of it. We can hand f around, make a table from it, and graph it.',
      'makeFunction returns a new JavaScript function. That inner function remembers the tree it was made with, even after makeFunction has finished. This is called a **closure**: the function closes over the variables around it.',
      'A **table of values** is the first thing a graphing calculator shows: x down one column, f(x) down the other.',
    ],
    notation: [{ tex: t`f : x \mapsto x^2 + 1`, say: '"f maps x to x² + 1": the function itself, before any value is put in.' }],
    widget: 'substitution',
    predict: { question: 'With f = makeFunction("2x+1", "x"), what do f(0), f(1) and f(10) give?', answer: '1, 3 and 21. The text was parsed once, when f was made.' },
    project: {"title":"calculator.js grows","text":"makeFunction goes in **calculator.js**, next to calculate: both turn text into something you can use. It needs parse, tokenize and evaluate, which calculator.js already imports."},
    code: [{ append: `function makeFunction(text, variable, memory) {
  const tree = parse(tokenize(text))
  return function (x) {
    const scope = Object.assign({}, memory)
    scope[variable] = x
    return evaluate(tree, scope)
  }
}` }],
    explain: [
      { code: 'function makeFunction(text, variable, memory) {', meaning: 'Turn text such as "x^2 + 1" into a real JavaScript function of one number. Everything that draws graphs needs this.' },
      { code: '  const tree = parse(tokenize(text))', meaning: 'Parse once, when the function is made.' },
      { code: '  return function (x) {', meaning: 'Return a function. Each time it is called with an x, it uses the same tree: a closure.' },
      { code: '    const scope = Object.assign({}, memory)', meaning: 'Copy any stored values (memory, used in the next steps) into a fresh scope, so filling in x never changes memory itself.' },
      { code: '    scope[variable] = x', meaning: 'Put this x into the scope under the variable\'s name, which might be x, t or θ.' },
      { code: 'return evaluate(tree, scope)', meaning: 'Evaluate the same tree with this x. Parsing happened once; evaluating happens for every x.' },
    ],
    tryIt: ['makeFunction("x^2+1", "x")(3)', '[0, 1, 2, 3, 4].map(makeFunction("x^2", "x"))', 'makeFunction("a t^2/2", "t", { a: 9.8 })(2)', 'makeFunction("sin(t)", "t")(Math.PI / 2)'],
    checks: [
      { call: 'makeFunction("x^2+1", "x")(3)', expect: 10, message: 'makeFunction("x^2+1", "x") should return a function; calling it with 3 gives 10.' },
      { call: '[0, 1, 2].map(makeFunction("2x+1", "x"))', expect: [1, 3, 5], message: 'The function should work for every x.' },
      { call: 'makeFunction("a t", "t", { a: 2 })(5)', expect: 10, message: 'Values in memory should be available inside the function.' },
      { call: '(() => { const m = { a: 1 }; makeFunction("a", "a", m)(5); return m.a })()', expect: 1, message: 'Calling the function must not change memory: copy it into a new scope.' },
    ],
    quiz: [
      { q: 'Why does makeFunction parse outside the inner function?', options: ['So the text is parsed once, not once per point', 'Because parsing needs x', 'It must, or JavaScript errors', 'For neatness only'], answer: 0, why: 'The tree does not depend on x, so build it once.' },
      { q: 'What is a closure?', options: ['A function that remembers the variables around where it was made', 'A function with no inputs', 'The end of a program', 'A bracket'], answer: 0, why: 'The inner function keeps using tree after makeFunction returned.' },
    ],
  },
  {
    id: 'gr-define-variables', module: M, title: 'a := 5: the calculator remembers', minutes: 10,
    objective: 'Read a line such as "a:=5" and store the value in memory for later lines.',
    why: { title: 'Work like a calculator, line by line', story: 'On the TI-Nspire you type g:=9.8, then later lines use g. Our calculator so far forgets everything between calls. A memory object, passed to every line, fixes that.' },
    math: [
      'Maths uses = for two different jobs. In an **equation**, x + 2 = 5, it asks a question: which x makes this true? In a **definition**, a = 5, it gives a name to a value.',
      'The TI-Nspire, like many maths texts, writes definitions with **:=** ("is defined to be") so they cannot be confused with equations. We do the same.',
      'run(line, memory) checks for := . If it is there, the left side is the name and the right side is worked out and stored. Otherwise the line is just calculated, with memory as its scope.',
    ],
    notation: [{ tex: t`a := 5 \quad\text{(define)} \qquad x + 2 = 5 \quad\text{(equation)}`, say: 'A definition names a value; an equation asks a question.' }],
    predict: { question: 'After run("r:=2", m) and run("A:=pi r^2", m), what is m.A?', answer: 'About 12.566: πr² with r = 2. The second line used the first.' },
    code: [{ append: `function run(line, memory) {
  const parts = line.split(':=')
  if (parts.length === 2) {
    const name = parts[0].trim()
    memory[name] = calculate(parts[1], memory)
    return memory[name]
  }
  return calculate(line, memory)
}` }],
    explain: [
      { code: 'function run(line, memory) {', meaning: 'run is what the calculator\'s entry line calls: one line in, one answer out. `memory` keeps definitions between lines.' },
      { code: "  const parts = line.split(':=')", meaning: 'split cuts the text at every ":=". No := gives one part; one := gives two.' },
      { code: 'if (parts.length === 2) {', meaning: 'The line had a := in it, so it defines something.' },
      { code: '    const name = parts[0].trim()', meaning: 'trim removes spaces around the name.' },
      { code: '    memory[name] = calculate(parts[1], memory)', meaning: 'Work out the right side, using what memory already holds, and store it under the name.' },
      { code: 'return memory[name]', meaning: 'Show the value just stored, as a TI-Nspire does.' },
      { code: '  return calculate(line, memory)', meaning: 'An ordinary line is calculated with memory as its scope.' },
    ],
    tryIt: ['(() => { const m = {}; run("g:=9.8", m); return run("g*2^2/2", m) })()', '(() => { const m = {}; run("r:=2", m); run("A:=pi r^2", m); return m })()', 'run("1+1", {})'],
    checks: [
      { call: '(() => { const m = {}; run("a:=5", m); return run("2a+1", m) })()', expect: 11, message: 'After a:=5, 2a+1 should give 11: store the value in memory.' },
      { call: '(() => { const m = {}; return run("b := 3*4", m) })()', expect: 12, message: 'A definition should return the stored value. Trim the spaces around the name.' },
      { call: 'run("2+2", {})', expect: 4, message: 'A line without := is calculated as usual.' },
    ],
    quiz: [
      { q: 'What does := mean?', options: ['"Is defined to be": it gives a name to a value', 'Is equal to, as in an equation', 'Is approximately', 'Divide'], answer: 0, why: 'It sets a value instead of asking a question.' },
      { q: 'In x + 2 = 5, what is the = doing?', options: ['Asking which x makes both sides equal', 'Storing 5 in x', 'Defining x + 2', 'Nothing'], answer: 0, why: 'An equation is a question; the answer here is x = 3.' },
    ],
  },
  {
    id: 'gr-define-functions', module: M, title: 'f(x) := x² + 1', minutes: 14,
    objective: 'Define your own functions, call them, and build one function out of another.',
    why: { title: 'This is what gets graphed', story: 'Every graph on a graphing calculator starts as a definition: f1(x):=x^2+1. Once f is defined, you can ask for f(3), graph f, and even define g(x):=f(x−1) to shift it. We already have every piece: makeFunction builds the function, memory stores it, callFunction calls it.' },
    math: [
      'Defining f(x) := x² + 1 stores a **rule**, not a number. The x on the left is a placeholder: it says which letter in the rule is the input.',
      '**Composition** means feeding one function into another: if g(x) := f(x) + 1 then g(3) = f(3) + 1 = 11. And f(x − 1) is the graph of f **shifted right by 1**: we will see that the moment we can draw.',
      'In code, the function goes into memory just like a number. callFunction checks memory first, so your functions sit beside sqrt and sin.',
    ],
    notation: [{ tex: t`f(x) := x^2 + 1 \qquad g(x) := f(x-1) \qquad g(3) = f(2) = 5`, say: 'Defining a function, and a shifted copy of it.' }],
    predict: { question: 'With f(x) := 2x and g(x) := f(x) + 1, what is g(f(3))?', answer: 'f(3) = 6, then g(6) = f(6) + 1 = 13.' },
    code: [
      { replace: 'run', code: `function run(line, memory) {
  const parts = line.split(':=')
  if (parts.length === 2) {
    const left = parts[0].trim()
    const open = left.indexOf('(')
    if (open > 0) {
      const name = left.slice(0, open)
      const variable = left.slice(open + 1, -1).trim()
      memory[name] = makeFunction(parts[1], variable, memory)
      return 'Done'
    }
    memory[left] = calculate(parts[1], memory)
    return memory[left]
  }
  return calculate(line, memory)
}` },
      { replace: 'callFunction', code: `function callFunction(name, x, scope) {
  if (scope && typeof scope[name] === 'function') return scope[name](x)
  if (name in FUNCTIONS) return FUNCTIONS[name](x)
  throw new Error('I don\\'t know the function "' + name + '"')
}` },
    ],
    explain: [
      { code: 'const left = parts[0].trim()', meaning: 'The left side of :=, without spaces: either a name (a) or a function heading (f(x)).' },
      { code: "    const open = left.indexOf('(')", meaning: 'Where is the bracket in "f(x)"? indexOf gives its position, or −1 if there is none.' },
      { code: 'if (open > 0) {', meaning: 'There is a bracket after at least one letter, so this defines a function.' },
      { code: 'const name = left.slice(0, open)', meaning: 'The function\'s name is everything before the bracket: f.' },
      { code: '      const variable = left.slice(open + 1, -1).trim()', meaning: 'The variable is between the brackets. slice(…, −1) stops one character before the end, dropping the ).' },
      { code: '      memory[name] = makeFunction(parts[1], variable, memory)', meaning: 'Store a real function in memory. It shares memory, so it can use other names defined there, even other functions.' },
      { code: 'return \'Done\'', meaning: 'A function has no single value to show, so say it was stored.' },
      { code: 'memory[left] = calculate(parts[1], memory)', meaning: 'Otherwise it is a plain variable, as before.' },
      { code: 'return memory[left]', meaning: 'Show the value just stored.' },
      { code: "  if (scope && typeof scope[name] === 'function') return scope[name](x)", meaning: 'In callFunction, a function stored in the scope comes first. typeof tells a function apart from a number.' },
    ],
    tryIt: ['(() => { const m = {}; run("f(x):=x^2+1", m); return run("f(3)", m) })()', '(() => { const m = {}; run("f(x):=x^2", m); run("g(x):=f(x-1)", m); return [run("g(3)", m), run("f(2)", m)] })()', '(() => { const m = {}; run("k:=2", m); run("h(t):=k t", m); return run("h(5)", m) })()'],
    checks: [
      { call: '(() => { const m = {}; run("f(x):=x^2+1", m); return run("f(3)", m) })()', expect: 10, message: 'After f(x):=x^2+1, f(3) should give 10.' },
      { call: '(() => { const m = {}; run("f(x):=2x", m); run("g(x):=f(x)+1", m); return run("g(f(3))", m) })()', expect: 13, message: 'Functions should be able to use other functions: g(f(3)) = 13.' },
      { call: '(() => { const m = {}; return run("f(t) := t+1", m) })()', expect: 'Done', message: 'Defining a function should return "Done".' },
      { call: '(() => { const m = {}; run("f(t):=3t", m); return run("f(2)+sqrt(9)", m) })()', expect: 9, message: 'Your functions and the built-in ones should work side by side.' },
    ],
    quiz: [
      { q: 'If f(x) := x² then which is the graph of f(x − 2)?', options: ['The same U shape moved 2 to the right', 'Moved 2 to the left', 'Moved 2 down', 'Twice as tall'], answer: 0, why: 'f(x − 2) reaches f\'s value at 0 when x = 2: everything happens 2 later.' },
      { q: 'What does the x in "f(x) :=" do?', options: ['Names which letter in the rule is the input', 'Stores a value of x', 'Multiplies f by x', 'Nothing'], answer: 0, why: 'f(t) := t² is exactly the same function.' },
    ],
  },
  {
    id: 'gr-ans', module: M, title: 'ans: the last answer', minutes: 8,
    objective: 'Store every result as ans, so the next line can use it, as on a real calculator.',
    why: { title: 'Chains of calculation', story: 'Real calculators let you keep going: 2^10, then ans/4, then sqrt(ans). The previous result is remembered as ans. It is one more name in memory, updated after every line.' },
    math: [
      'ans turns a calculator into a tool for **iteration**: doing the same step again and again. Type 1, then 1 + 1/ans, and keep pressing Enter: the answers home in on 1.618…, the golden ratio φ.',
      'That is our first taste of a numerical method: a simple step, repeated, that homes in on an answer. Root finding, Newton\'s method and numeric integration later all work the same way.',
    ],
    notation: [{ tex: t`x_{n+1} = 1 + \frac{1}{x_n} \;\to\; \varphi = \frac{1+\sqrt5}{2} \approx 1.618`, say: 'Repeating one step converges to the golden ratio.' }],
    predict: { question: 'Start with ans = 1. After three runs of "1 + 1/ans", what is ans?', answer: '2, then 1.5, then 1.666…: it swings above and below φ ≈ 1.618 and closes in.' },
    explainBack: {"prompt":"What happens, step by step, when you type `f(x) := x^2 + 1` and then `f(2)`?","model":"run splits the first line at :=. The left side, f(x), has a bracket, so it is a function definition: the name is f and the variable is x. makeFunction parses \"x^2 + 1\" once into a tree and returns a JavaScript function that, given a number, evaluates that tree with x set to it. run stores the function in memory under f and shows Done. For f(2), the tokenizer gives name f, (, 2, ); the parser sees a name followed by a bracket and makes a call node. evaluate works out the argument, 2, then callFunction finds f in the scope (the memory) and calls it: the tree x^2 + 1 is evaluated with x = 2, giving 5. run also stores 5 as ans."},
    code: [{ replace: 'run', code: `function run(line, memory) {
  const parts = line.split(':=')
  if (parts.length === 2) {
    const left = parts[0].trim()
    const open = left.indexOf('(')
    if (open > 0) {
      const name = left.slice(0, open)
      const variable = left.slice(open + 1, -1).trim()
      memory[name] = makeFunction(parts[1], variable, memory)
      return 'Done'
    }
    memory[left] = calculate(parts[1], memory)
    memory.ans = memory[left]
    return memory[left]
  }
  memory.ans = calculate(line, memory)
  return memory.ans
}` }],
    explain: [
      { code: '    memory.ans = memory[left]', meaning: 'A definition also becomes the last answer.' },
      { code: '  memory.ans = calculate(line, memory)', meaning: 'Store an ordinary result as ans before returning it. The next line can then use ans like any name.' },
      { code: 'return memory.ans', meaning: 'Show the answer, which is now also remembered as ans.' },
    ],
    tryIt: ['(() => { const m = {}; run("2^10", m); return run("ans/4", m) })()', '(() => { const m = {}; run("1", m); for (let i = 0; i < 20; i++) run("1+1/ans", m); return m.ans })()', 'calculate("(1+sqrt(5))/2")'],
    checks: [
      { call: '(() => { const m = {}; run("2^10", m); return run("ans/4", m) })()', expect: 256, message: 'After 2^10, ans/4 should give 256: store each result in memory.ans.' },
      { call: '(() => { const m = {}; run("1", m); for (let i = 0; i < 40; i++) run("1+1/ans", m); return m.ans })()', expect: (1 + Math.sqrt(5)) / 2, tolerance: 1e-6, message: 'Repeating 1+1/ans should converge to φ.' },
      { call: '(() => { const m = {}; run("a:=7", m); return run("ans+1", m) })()', expect: 8, message: 'A definition should also set ans.' },
    ],
    quiz: [
      { q: 'What does iteration mean?', options: ['Repeating a step, each time using the last result', 'Doing a calculation once carefully', 'Defining a function', 'Rounding'], answer: 0, why: 'ans makes iteration easy: the same line, run again.' },
      { q: 'What is the golden ratio φ approximately?', options: ['1.618', '3.142', '2.718', '1.414'], answer: 0, why: 'φ = (1 + √5)/2 ≈ 1.618.' },
    ],
  },
]
