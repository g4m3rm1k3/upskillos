// Module 2: Order of operations. Expressions become trees, trees are evaluated by recursion, and a
// recursive-descent parser builds the tree with one function per precedence level.
const t = String.raw
const M = 'Order of operations'

export const parser = [
  {
    id: 'gr-trees', module: M, title: 'Expressions are trees', minutes: 12,
    objective: 'Represent a calculation as a tree of numbers and operations.',
    why: { title: '2 + 3 × 4 has one right answer', story: 'Type 2 + 3 × 4 into a phone calculator in "simple" mode and some give 20. A scientific calculator gives 14. The difference is not arithmetic; it is which operation happens first. A tree makes that choice visible and impossible to get wrong.' },
    math: [
      'The **order of operations** says brackets first, then powers, then multiplication and division, then addition and subtraction. So $2 + 3 \\times 4 = 2 + 12 = 14$.',
      'Draw the calculation as a tree. Each operation is a node with two branches: the things it combines. The operation done **last** sits at the **top**. For 2 + 3 × 4 the + is on top, because it waits for 3 × 4.',
      'Brackets change the tree, not the rules: in $(2 + 3) \\times 4$ the × is on top, so the answer is 20.',
      'Type an expression into the tree explorer and press **Collapse** to evaluate the tree from the bottom up.',
    ],
    widget: 'tree',
    predict: { question: 'In the tree for 8 − 2 × 3 + 1, which operation is at the top?', answer: 'The final +. The tree is (8 − (2 × 3)) + 1: the × happens first at the bottom, then the −, then the + last, at the top. The answer is 3.' },
    recall: [{"q":"Read 4096 with the rule “times 10, plus the digit”. What is the value after each digit?","a":"4, 40, 409, 4096. The 0 still shifts the 4 up a place."},{"q":"Why does 0.1 + 0.2 print 0.30000000000000004?","a":"0.1 and 0.2 have no exact binary form, so each is stored as the nearest binary fraction, and the tiny errors add up."},{"q":"What tokens does \"3.5*(2-1)\" give?","a":"number 3.5, op *, op (, number 2, op -, number 1, op ). Seven tokens."}],
    project: {"title":"parse.js","text":"Trees get their own file, **parse.js**: turning tokens into a tree is the parser's job. Insert it for me makes the file for you; to make it yourself, press ＋ New file."},
    code: [{ append: `function num(value) {
  return { type: 'number', value: value }
}

function bin(op, left, right) {
  return { type: 'binary', op: op, left: left, right: right }
}` }],
    explain: [
      { code: 'function num(value) {', meaning: 'A leaf of the tree: just a number.' },
      { code: 'return { type: \'number\', value: value }', meaning: 'A leaf of the tree: just a number, with no children.' },
      { code: 'function bin(op, left, right) {', meaning: 'A binary node: an operator with two branches. "Binary" means it combines two things.' },
      { code: "  return { type: 'binary', op: op, left: left, right: right }", meaning: 'Each branch can itself be a whole tree. That is what makes a tree able to hold any calculation.' },
    ],
    tryIt: ['num(5)', "bin('+', num(2), bin('*', num(3), num(4)))", "bin('*', bin('+', num(2), num(3)), num(4))"],
    checks: [
      { call: 'num(5)', expect: { type: 'number', value: 5 }, message: "num(5) should give { type: 'number', value: 5 }." },
      { call: "bin('+', num(1), num(2))", expect: { type: 'binary', op: '+', left: { type: 'number', value: 1 }, right: { type: 'number', value: 2 } }, message: "bin should give an object with type 'binary', op, left and right." },
    ],
    quiz: [
      { q: 'In a calculation tree, where is the operation that happens last?', options: ['At the top', 'At the bottom', 'On the left', 'Anywhere'], answer: 0, why: 'The top node waits for both its branches to be worked out first.' },
      { q: 'What is 2 + 3 × 4?', options: ['14', '20', '24', '9'], answer: 0, why: 'Multiply first: 3 × 4 = 12, then 2 + 12.' },
    ],
  },
  {
    id: 'gr-evaluate', module: M, title: 'Evaluating a tree by recursion', minutes: 12,
    objective: 'Write evaluate, which works out any tree by working out its branches first.',
    why: { title: 'One short function for every calculation', story: 'A tree can be as deep as you like. Instead of writing code for every shape, we write one rule: to evaluate a node, evaluate its two branches, then combine them. The function calls itself on the branches. That is recursion, and it fits trees perfectly.' },
    math: [
      'To evaluate a tree: a number is just its value. An operation node: evaluate the left branch, evaluate the right branch, then apply the operator.',
      'The function stops calling itself when it reaches a number. Every branch eventually ends in numbers, so it always finishes.',
      '`a ** b` is JavaScript\'s power: `2 ** 3` is 8. In the calculator we write `^`; in JavaScript we use `**` to compute it.',
    ],
    widget: 'tree',
    predict: { question: 'evaluate(bin(\'-\', bin(\'-\', num(10), num(4)), num(3))): what does it give, and which subtraction runs first?', answer: '3. The inner node 10 − 4 = 6 runs first because the outer node needs its left branch; then 6 − 3 = 3.' },
    project: {"title":"evaluate.js","text":"Working out a tree is a separate job from building it, so **evaluate.js** is a new file. Keeping the two apart pays off later: the derivative code reads the same trees without evaluating them."},
    proof: {"title":"Why the recursion always finishes","claim":"evaluate(node) returns after a finite number of calls, for any tree.","steps":["A number node returns at once, without calling evaluate again.","A binary node calls evaluate on its two branches, and each branch is a **smaller** tree: it has fewer nodes than the whole.","Trees cannot keep getting smaller for ever, so every chain of calls reaches number nodes and stops. This is the reason recursion on trees is safe: each call works on a strictly smaller piece."]},
    code: [{ append: `function evaluate(node) {
  if (node.type === 'number') return node.value
  const a = evaluate(node.left)
  const b = evaluate(node.right)
  if (node.op === '+') return a + b
  if (node.op === '-') return a - b
  if (node.op === '*') return a * b
  if (node.op === '/') return a / b
  if (node.op === '^') return a ** b
  throw new Error('Unknown operator ' + node.op)
}` }],
    explain: [
      { code: 'function evaluate(node) {', meaning: 'Work out the value of a tree. It calls itself on the branches: that is recursion.' },
      { code: "  if (node.type === 'number') return node.value", meaning: 'The base case: a leaf is just its number. This is where the recursion stops.' },
      { code: '  const a = evaluate(node.left)', meaning: 'Recursion: evaluate calls itself to work out the whole left branch, however deep.' },
      { code: 'const b = evaluate(node.right)', meaning: 'The right branch, worked out the same way. Both branches are finished numbers before we combine them.' },
      { code: "  if (node.op === '+') return a + b", meaning: 'With both branches reduced to numbers, apply this node\'s operator.' },
      { code: 'if (node.op === \'-\') return a - b', meaning: 'Subtraction. The order matters: left minus right.' },
      { code: 'if (node.op === \'*\') return a * b', meaning: 'Multiplication.' },
      { code: 'if (node.op === \'/\') return a / b', meaning: 'Division. Dividing by 0 gives Infinity in JavaScript, not an error; the calculator shows it as it is.' },
      { code: 'if (node.op === \'^\') return a ** b', meaning: 'Powers. JavaScript writes them `**`; our calculator uses `^` like a real one.' },
      { code: 'throw new Error(\'Unknown operator \' + node.op)', meaning: 'If a tree ever holds an operator we have not taught, say so loudly instead of guessing.' },
    ],
    trace: { title: 'evaluate(2 + 3 × 4)', columns: ['call', 'waits for', 'returns'], rows: [['evaluate(+)', 'left 2, right ×', '…'], ['  evaluate(2)', '—', '2'], ['  evaluate(×)', 'left 3, right 4', '…'], ['    evaluate(3), evaluate(4)', '—', '3, 4'], ['  evaluate(×)', '', '12'], ['evaluate(+)', '', '14']] },
    tryIt: ["evaluate(bin('+', num(2), bin('*', num(3), num(4))))", "evaluate(bin('*', bin('+', num(2), num(3)), num(4)))", "evaluate(bin('/', num(1), num(0)))", "evaluate(bin('^', num(2), num(10)))"],
    checks: [
      { call: "evaluate(bin('+', num(2), bin('*', num(3), num(4))))", expect: 14, message: '2 + (3 × 4) should give 14.' },
      { call: "evaluate(bin('-', bin('-', num(10), num(4)), num(3)))", expect: 3, message: '(10 − 4) − 3 should give 3.' },
      { call: "evaluate(bin('^', num(2), num(5)))", expect: 32, message: "The '^' node should compute a ** b." },
      { call: "evaluate(bin('/', num(7), num(2)))", expect: 3.5, message: 'Handle division too.' },
    ],
    quiz: [
      { q: 'Why does evaluate always finish, even on a deep tree?', options: ['Every branch ends in numbers, and a number returns without calling evaluate again', 'JavaScript limits it to 10 calls', 'It only looks at the top node', 'It does not always finish'], answer: 0, why: 'The base case (a number) is reached on every path down the tree.' },
      { q: 'What does 1 / 0 give in JavaScript?', options: ['Infinity', 'An error', '0', 'NaN'], answer: 0, why: 'JavaScript follows the IEEE 754 rules: dividing a positive number by zero gives Infinity. A calculator would usually show an error instead.' },
    ],
  },
  {
    id: 'gr-reader', module: M, title: 'A reader that walks through tokens', minutes: 8,
    objective: 'Make a small token reader: look at the next token, take it, and test whether it is a given operator.',
    why: { title: 'The parser reads like you do', story: 'To build the tree, the parser reads tokens left to right, sometimes peeking at what comes next before deciding. These three tiny helpers do the walking so the parser can concentrate on the maths.' },
    math: [
      'The reader is an object holding the tokens and a position `pos`. **peek** looks at the token at `pos` without moving. **next** takes it and moves on.',
      '**isOp** answers questions like "is the next token a + or a −?" It is careful when there are no tokens left: then the token is `undefined`, and the answer is simply no.',
    ],
    predict: { question: 'With r = makeReader(tokenize("4*5")), what do next(r), peek(r), next(r) give, in order?', answer: 'The 4 token, then the * token (peek does not move), then the * token again (next takes it).' },
    code: [{ append: `function makeReader(tokens) {
  return { tokens: tokens, pos: 0 }
}

function peek(r) {
  return r.tokens[r.pos]
}

function next(r) {
  const token = r.tokens[r.pos]
  r.pos = r.pos + 1
  return token
}

function isOp(token, ops) {
  return token !== undefined && token.type === 'op' && ops.includes(token.value)
}` }],
    explain: [
      { code: 'function makeReader(tokens) {', meaning: 'A reader is the tokens plus a bookmark. Every parse function shares one reader, so they all agree on where we are.' },
      { code: 'return { tokens: tokens, pos: 0 }', meaning: 'The bookmark `pos` starts at the first token.' },
      { code: 'function peek(r) {', meaning: 'Look at the current token without moving.' },
      { code: 'return r.tokens[r.pos]', meaning: 'peek looks at the token under the bookmark without moving it, to decide what to do next.' },
      { code: 'function next(r) {', meaning: 'next takes the token under the bookmark and moves the bookmark on: the token is used up.' },
      { code: 'const token = r.tokens[r.pos]', meaning: 'Remember the token before moving on, so we can return it.' },
      { code: '  r.pos = r.pos + 1', meaning: 'next moves the position on, so the same token is never read twice.' },
      { code: 'function isOp(token, ops) {', meaning: 'Is this token one of the operators in `ops`? For example isOp(token, \'+-\') asks: is it + or −?' },
      { code: "  return token !== undefined && token.type === 'op' && ops.includes(token.value)", meaning: 'True only if there is a token, it is an operator, and it is one of the characters in ops, such as "+-".' },
    ],
    tryIt: ['(() => { const r = makeReader(tokenize("4*5")); return [next(r), peek(r), next(r), r.pos] })()', 'isOp({ type: "op", value: "-" }, "+-")', 'isOp(undefined, "+-")'],
    checks: [
      { call: '(() => { const r = makeReader(tokenize("4*5")); next(r); return [peek(r), r.pos] })()', expect: [{ type: 'op', value: '*' }, 1], message: 'After one next, peek should show the * token and pos should be 1.' },
      { call: 'isOp({ type: "op", value: "-" }, "+-")', expect: true, message: 'isOp should be true for a - when ops is "+-".' },
      { call: 'isOp({ type: "number", value: 3 }, "+-")', expect: false, message: 'A number token is never an operator.' },
      { call: 'isOp(undefined, "+-")', expect: false, message: 'At the end of the tokens, isOp should answer false, not crash.' },
    ],
    quiz: [
      { q: 'What is the difference between peek and next?', options: ['peek looks without moving; next takes the token and moves on', 'They are the same', 'peek moves back', 'next looks two tokens ahead'], answer: 0, why: 'The parser often needs to look before it decides to take.' },
      { q: 'Why does isOp check token !== undefined first?', options: ['Past the last token there is nothing, and reading .type of undefined would crash', 'For speed', 'Operators can be undefined', 'It is not needed'], answer: 0, why: '&& stops at the first false, so .type is never read on undefined.' },
    ],
  },
  {
    id: 'gr-parse-sums', module: M, title: 'Sums, read left to right', minutes: 12,
    objective: 'Parse additions and subtractions into a tree that respects left-to-right order.',
    why: { title: '10 − 4 − 3 is 3, not 9', story: 'Subtraction is not like addition: the order of the steps changes the answer. (10 − 4) − 3 = 3, but 10 − (4 − 3) = 9. The rule is to go left to right, and the parser has to build its tree so that this happens.' },
    math: [
      'Addition is **associative**: $(a + b) + c = a + (b + c)$, so bracketing does not matter. Subtraction is not: $(10 - 4) - 3 = 3$ but $10 - (4 - 3) = 9$.',
      'Left to right means the tree leans left: each new operation takes the whole tree so far as its left branch. Read 10, then "− 4" makes (10 − 4), then "− 3" makes ((10 − 4) − 3).',
      'parseSum does exactly that with a loop. parsePrimary reads a single number for now; the next steps teach it more.',
    ],
    notation: [{ tex: t`10 - 4 - 3 = (10 - 4) - 3 = 3`, say: 'Operations of the same level are done left to right.' }],
    widget: 'tree',
    predict: { question: 'What tree does parseSum build for 1 + 2 − 3 + 4?', answer: '(((1 + 2) − 3) + 4). Each new operation wraps the whole tree so far as its left branch. The value is 4.' },
    code: [{ append: `function parsePrimary(r) {
  const token = next(r)
  if (token && token.type === 'number') return num(token.value)
  throw new Error('Expected a number')
}

function parseSum(r) {
  let left = parsePrimary(r)
  while (isOp(peek(r), '+-')) {
    const op = next(r).value
    left = bin(op, left, parsePrimary(r))
  }
  return left
}` }],
    explain: [
      { code: 'function parsePrimary(r) {', meaning: 'The smallest piece of an expression. For now that is a single number.' },
      { code: 'const token = next(r)', meaning: 'Take the next token; a primary always uses up at least one.' },
      { code: '  if (token && token.type === \'number\') return num(token.value)', meaning: 'A primary is the smallest piece. For now that is just a number token, which becomes a leaf.' },
      { code: 'throw new Error(\'Expected a number\')', meaning: 'Anything else here (a + with nothing before it, or the end of the line) is a mistake in what was typed.' },
      { code: 'function parseSum(r) {', meaning: 'A sum is pieces joined by + or −, such as 1 + 2 − 3.' },
      { code: '  let left = parsePrimary(r)', meaning: 'A sum starts with one number.' },
      { code: "  while (isOp(peek(r), '+-')) {", meaning: 'As long as the next token is + or −, the sum carries on.' },
      { code: 'const op = next(r).value', meaning: 'Use up the + or − and remember which it was.' },
      { code: '    left = bin(op, left, parsePrimary(r))', meaning: 'The tree so far becomes the left branch of the new node. This is what makes it left to right.' },
      { code: 'return left', meaning: 'When no more + or − follow, the tree built so far is the whole sum.' },
    ],
    trace: { title: 'parseSum on 10 − 4 − 3', columns: ['read', 'left (the tree so far)'], rows: [['10', '10'], ['− 4', '(10 − 4)'], ['− 3', '((10 − 4) − 3)']] },
    tryIt: ['parseSum(makeReader(tokenize("10-4-3")))', 'evaluate(parseSum(makeReader(tokenize("10-4-3"))))', 'evaluate(parseSum(makeReader(tokenize("1+2-3+4"))))'],
    checks: [
      { call: 'evaluate(parseSum(makeReader(tokenize("10-4-3"))))', expect: 3, message: '10 − 4 − 3 should give 3: build the tree left to right.' },
      { call: 'parseSum(makeReader(tokenize("1+2")))', expect: { type: 'binary', op: '+', left: { type: 'number', value: 1 }, right: { type: 'number', value: 2 } }, message: 'parseSum("1+2") should build bin(\'+\', num(1), num(2)).' },
      { call: 'evaluate(parseSum(makeReader(tokenize("7"))))', expect: 7, message: 'A single number is a sum with no operations.' },
    ],
    quiz: [
      { q: 'Which of these is associative?', options: ['Addition', 'Subtraction', 'Division', 'Powers'], answer: 0, why: '(a + b) + c = a + (b + c). Subtraction, division and powers all depend on bracketing.' },
      { q: 'What is 20 − 5 − 5?', options: ['10', '20', '0', '30'], answer: 0, why: 'Left to right: 15, then 10.' },
    ],
  },
  {
    id: 'gr-parse-products', module: M, title: 'Products bind tighter', minutes: 12,
    objective: 'Add a precedence level so that × and ÷ happen before + and −.',
    why: { title: 'One function per level', story: 'Try 2+3*4 with the parser you have: parseSum reads 2, then +, then asks for a number and gets 3, then sees * and stops. Here is the idea that fixes it for good: each level of precedence gets its own function, and a sum is made of products, not of single numbers.' },
    math: [
      'Why does × go first? Multiplication is shorthand for repeated addition: $3 \\times 4$ means $4 + 4 + 4$. So $2 + 3 \\times 4$ is $2 + (4 + 4 + 4)$. The 3 × 4 is one lump inside the sum.',
      'So a **sum** is a list of **terms** joined by + and −, and each term is a **product** of numbers joined by × and ÷. parseSum now asks parseProduct for each term instead of parsePrimary.',
      'The lower the precedence, the higher in the tree, and the earlier the function is called. That is why this method is called **recursive descent**: it descends from the loosest level to the tightest.',
    ],
    widget: 'tree',
    predict: { question: 'How does the new parser read 2 * 3 + 4 * 5?', answer: 'parseSum asks for a product and gets (2 × 3), sees +, asks for another product and gets (4 × 5). Tree: (2 × 3) + (4 × 5) = 26.' },
    code: [
      { append: `function parseProduct(r) {
  let left = parsePrimary(r)
  while (isOp(peek(r), '*/')) {
    const op = next(r).value
    left = bin(op, left, parsePrimary(r))
  }
  return left
}` },
      { replace: 'parseSum', code: `function parseSum(r) {
  let left = parseProduct(r)
  while (isOp(peek(r), '+-')) {
    const op = next(r).value
    left = bin(op, left, parseProduct(r))
  }
  return left
}` },
    ],
    explain: [
      { code: 'function parseProduct(r) {', meaning: 'The same pattern as parseSum, one level tighter: numbers joined by * and /.' },
      { code: 'let left = parsePrimary(r)', meaning: 'A product starts with one piece.' },
      { code: 'while (isOp(peek(r), \'*/\')) {', meaning: 'While a × or ÷ comes next, keep joining pieces on.' },
      { code: 'const op = next(r).value', meaning: 'Use up the operator and remember which it was.' },
      { code: 'left = bin(op, left, parsePrimary(r))', meaning: 'The tree so far becomes the left branch: 8 / 4 / 2 groups as (8 / 4) / 2, left to right.' },
      { code: 'return left', meaning: 'The finished product, which parseSum treats as a single piece.' },
      { code: '  let left = parseProduct(r)', meaning: 'In parseSum, change both parsePrimary calls to parseProduct: a sum is made of products.' },
      { code: 'left = bin(op, left, parseProduct(r))', meaning: 'The pieces of a sum are now whole products, so × and ÷ are done first: they sit lower in the tree.' },
    ],
    tryIt: ['evaluate(parseSum(makeReader(tokenize("2+3*4"))))', 'parseSum(makeReader(tokenize("2+3*4")))', 'evaluate(parseSum(makeReader(tokenize("2*3+4*5"))))', 'evaluate(parseSum(makeReader(tokenize("12/4/3"))))'],
    checks: [
      { call: 'evaluate(parseSum(makeReader(tokenize("2+3*4"))))', expect: 14, message: '2 + 3 × 4 should give 14: parseSum should ask parseProduct for each term.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("2*3+4*5"))))', expect: 26, message: '2 × 3 + 4 × 5 = 6 + 20 = 26.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("12/4/3"))))', expect: 1, message: 'Division also goes left to right: (12 ÷ 4) ÷ 3 = 1.' },
    ],
    quiz: [
      { q: 'In recursive descent, which function is called first for a whole expression?', options: ['The one for the loosest operations (parseSum)', 'parsePrimary', 'parseProduct', 'evaluate'], answer: 0, why: 'The loosest operation ends up at the top of the tree, so its function starts.' },
      { q: 'What is 12 ÷ 4 ÷ 3?', options: ['1', '9', '4', '0.25'], answer: 0, why: 'Left to right: 3, then 1.' },
    ],
  },
  {
    id: 'gr-parentheses', module: M, title: 'Brackets start again at the top', minutes: 10,
    objective: 'Let brackets hold a whole expression, using recursion back to parseSum.',
    why: { title: 'Brackets override the rules', story: '(2 + 3) × 4 means "do the sum first". Inside brackets, a whole new expression can appear, with its own sums, products and even more brackets. The parser handles all of that with one recursive call.' },
    math: [
      'Brackets are a promise: whatever is inside is worked out first and then treated as a single number. To the outside, `(2+3)` behaves exactly like `5`.',
      'So brackets belong at the tightest level, in parsePrimary. When it sees `(`, it calls parseSum, the loosest level, to read everything inside, then expects `)`.',
      'parsePrimary calls parseSum, which calls parseProduct, which calls parsePrimary: the functions call each other in a circle. That circle is what lets brackets nest as deep as you like.',
    ],
    widget: 'tree',
    predict: { question: 'What is ((1 + 2) × (3 + 4)) − 1?', answer: '20. (1 + 2) = 3 and (3 + 4) = 7; 3 × 7 = 21; 21 − 1 = 20.' },
    code: [{ replace: 'parsePrimary', code: `function parsePrimary(r) {
  const token = next(r)
  if (token && token.type === 'number') return num(token.value)
  if (isOp(token, '(')) {
    const inside = parseSum(r)
    if (!isOp(next(r), ')')) throw new Error('A ( is missing its )')
    return inside
  }
  throw new Error('Expected a number or (')
}` }],
    explain: [
      { code: "  if (isOp(token, '(')) {", meaning: 'An opening bracket starts a new expression.' },
      { code: '    const inside = parseSum(r)', meaning: 'Recursion: read the whole inside, with all the levels, starting again from the loosest.' },
      { code: "    if (!isOp(next(r), ')')) throw new Error('A ( is missing its )')", meaning: 'The inside must be followed by a closing bracket. If not, say so.' },
      { code: '    return inside', meaning: 'The brackets themselves leave no trace in the tree: their only job was to change its shape.' },
      { code: 'throw new Error(\'Expected a number or (\')', meaning: 'The error now names both things that can start a primary.' },
    ],
    tryIt: ['evaluate(parseSum(makeReader(tokenize("(2+3)*4"))))', 'parseSum(makeReader(tokenize("(2+3)*4")))', 'evaluate(parseSum(makeReader(tokenize("((1+2)*(3+4))-1"))))', 'parseSum(makeReader(tokenize("(2+3")))'],
    checks: [
      { call: 'evaluate(parseSum(makeReader(tokenize("(2+3)*4"))))', expect: 20, message: '(2 + 3) × 4 should give 20.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("((1+2)*(3+4))-1"))))', expect: 20, message: 'Nested brackets: ((1 + 2) × (3 + 4)) − 1 = 20.' },
      { call: 'parseSum(makeReader(tokenize("(2+3")))', throws: true, message: 'A missing ) should throw an Error.' },
    ],
    quiz: [
      { q: 'Why does parsePrimary call parseSum for the inside of brackets?', options: ['The inside can be any expression, so it is read from the loosest level', 'To save typing', 'Because brackets mean addition', 'parseSum checks the brackets'], answer: 0, why: 'Starting from parseSum lets the inside contain sums, products and more brackets.' },
      { q: 'What is 2 × (3 + 4 × (1 + 1))?', options: ['22', '30', '16', '14'], answer: 0, why: '1 + 1 = 2; 4 × 2 = 8; 3 + 8 = 11; 2 × 11 = 22.' },
    ],
  },
  {
    id: 'gr-powers', module: M, title: 'Powers stack from the right', minutes: 12,
    objective: 'Add powers as the tightest operation, read right to left.',
    why: { title: '2^3^2 is 512, not 64', story: 'Powers are the one operation that is read from the right. 2^3^2 means 2^(3^2) = 2^9 = 512. If it meant (2^3)^2 we would have no reason to write it that way: (2^3)^2 is just 2^6, by the laws of exponents. So mathematicians agreed on the more useful reading.' },
    math: [
      'A power is repeated multiplication: $2^5 = 2 \\times 2 \\times 2 \\times 2 \\times 2$. It binds tighter than ×: $3 \\times 2^2 = 3 \\times 4 = 12$.',
      'The law $(a^m)^n = a^{mn}$ means a left-leaning tower is easy to write another way, so the convention is that a tower is read from the top down: $2^{3^2} = 2^{(3^2)} = 2^9 = 512$.',
      'Right to left means the tree leans **right**: the exponent of a power can itself be a power. In code, parsePower reads a base, and if a ^ follows, it calls **itself** for the exponent. A loop would lean left; recursion leans right.',
    ],
    notation: [{ tex: t`2^{3^2} = 2^{(3^2)} = 2^9 = 512 \qquad (2^3)^2 = 2^{6} = 64`, say: 'A tower of powers is read from the top down.' }],
    widget: 'tree',
    predict: { question: 'What is 3 × 2^3?', answer: '24. The power goes first: 2^3 = 8, then 3 × 8.' },
    code: [
      { append: `function parsePower(r) {
  const base = parsePrimary(r)
  if (isOp(peek(r), '^')) {
    next(r)
    return bin('^', base, parsePower(r))
  }
  return base
}` },
      { replace: 'parseProduct', code: `function parseProduct(r) {
  let left = parsePower(r)
  while (isOp(peek(r), '*/')) {
    const op = next(r).value
    left = bin(op, left, parsePower(r))
  }
  return left
}` },
    ],
    explain: [
      { code: 'function parsePower(r) {', meaning: 'A power is a base, maybe followed by ^ and an exponent.' },
      { code: '  const base = parsePrimary(r)', meaning: 'A power starts with a primary: a number or a bracket.' },
      { code: 'if (isOp(peek(r), \'^\')) {', meaning: 'Only if a ^ comes next is there an exponent.' },
      { code: 'next(r)', meaning: 'Use up the ^ itself; the tree records it in the node instead.' },
      { code: "    return bin('^', base, parsePower(r))", meaning: 'If a ^ follows, the exponent is everything to its right that is also a power. Calling parsePower itself makes the tree lean right.' },
      { code: 'return base', meaning: 'No ^: the power is just its base.' },
      { code: '  let left = parsePower(r)', meaning: 'In parseProduct, change both parsePrimary calls to parsePower: a product is made of powers.' },
      { code: 'left = bin(op, left, parsePower(r))', meaning: 'Products are now made of powers, so ^ binds tighter than × and ÷.' },
    ],
    tryIt: ['evaluate(parseSum(makeReader(tokenize("2^3^2"))))', 'parseSum(makeReader(tokenize("2^3^2")))', 'evaluate(parseSum(makeReader(tokenize("(2^3)^2"))))', 'evaluate(parseSum(makeReader(tokenize("3*2^3"))))'],
    checks: [
      { call: 'evaluate(parseSum(makeReader(tokenize("2^3^2"))))', expect: 512, message: '2^3^2 should be 2^(3^2) = 512: let parsePower call itself for the exponent.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("3*2^3"))))', expect: 24, message: 'Powers bind tighter than ×: 3 × 2^3 = 24. parseProduct should call parsePower.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("(2^3)^2"))))', expect: 64, message: 'Brackets still win: (2^3)^2 = 64.' },
    ],
    quiz: [
      { q: 'What is 2^2^3?', options: ['256', '64', '12', '4096'], answer: 0, why: '2^(2^3) = 2^8 = 256.' },
      { q: 'Which law says (a^m)^n = a^(mn)?', options: ['A power of a power multiplies the exponents', 'Powers add', 'Powers are associative', 'There is no such law'], answer: 0, why: '(2^3)^2 = 2^3 × 2^3 = 2^6.' },
    ],
  },
  {
    id: 'gr-unary-minus', module: M, title: 'Negative numbers and −3²', minutes: 12,
    objective: 'Read a leading minus sign, and follow the convention that −3^2 = −9.',
    why: { title: 'The same key, two meanings', story: 'In 5 − 3 the minus combines two numbers. In −3 it applies to one. Calculators like the TI-Nspire even have two separate keys for these. And there is a famous trap: −3² is −9, not 9, because the square is done before the minus.' },
    math: [
      'A minus in front of something means "the opposite of it", which is the same as multiplying by −1: $-a = (-1) \\times a$. We will build the tree that way, so evaluate needs no changes.',
      'Where does it fit in the levels? The convention is that powers bind tighter than a leading minus: $-3^2 = -(3^2) = -9$. But a minus binds tighter than ×: $2 \\times -3 = -6$.',
      'So parseUnary sits between products and powers. It also handles exponents that are negative, $2^{-1} = \\tfrac12$, so parsePower should read its exponent with parseUnary.',
    ],
    notation: [{ tex: t`-3^2 = -(3^2) = -9 \qquad (-3)^2 = 9 \qquad 2^{-1} = \tfrac{1}{2}`, say: 'A leading minus applies after the power, unless brackets say otherwise.' }],
    widget: 'tree',
    predict: { question: 'What do −2^2 + (−2)^2 and 2 × −3 give?', answer: '−4 + 4 = 0, and −6.' },
    code: [
      { append: `function parseUnary(r) {
  if (isOp(peek(r), '-')) {
    next(r)
    return bin('*', num(-1), parseUnary(r))
  }
  return parsePower(r)
}` },
      { replace: 'parseProduct', code: `function parseProduct(r) {
  let left = parseUnary(r)
  while (isOp(peek(r), '*/')) {
    const op = next(r).value
    left = bin(op, left, parseUnary(r))
  }
  return left
}` },
      { replace: 'parsePower', code: `function parsePower(r) {
  const base = parsePrimary(r)
  if (isOp(peek(r), '^')) {
    next(r)
    return bin('^', base, parseUnary(r))
  }
  return base
}` },
    ],
    explain: [
      { code: 'function parseUnary(r) {', meaning: 'A minus sign in front of something, as in −3 or −(2 + 1).' },
      { code: "  if (isOp(peek(r), '-')) {", meaning: 'A minus where a number should start is a unary minus.' },
      { code: 'next(r)', meaning: 'Use up the minus sign.' },
      { code: "    return bin('*', num(-1), parseUnary(r))", meaning: '−a is (−1) × a. Calling parseUnary again allows − −5. What follows the minus is a power, so −3^2 is −(3^2).' },
      { code: 'return parsePower(r)', meaning: 'No minus in front: carry on to the next level as before.' },
      { code: '  let left = parseUnary(r)', meaning: 'parseProduct now builds products of unary terms, so 2 * -3 works.' },
      { code: 'left = bin(op, left, parseUnary(r))', meaning: 'Products are now made of possibly-negative pieces, so 2 * −3 works.' },
      { code: "    return bin('^', base, parseUnary(r))", meaning: 'In parsePower, the exponent may start with a minus: 2^-1.' },
    ],
    tryIt: ['evaluate(parseSum(makeReader(tokenize("-3^2"))))', 'evaluate(parseSum(makeReader(tokenize("(-3)^2"))))', 'evaluate(parseSum(makeReader(tokenize("2*-3"))))', 'evaluate(parseSum(makeReader(tokenize("2^-1"))))', 'parseSum(makeReader(tokenize("-3^2")))'],
    checks: [
      { call: 'evaluate(parseSum(makeReader(tokenize("-3^2"))))', expect: -9, message: '−3^2 should be −9: parseUnary reads a power after the minus.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("(-3)^2"))))', expect: 9, message: '(−3)^2 is 9.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("2*-3"))))', expect: -6, message: 'parseProduct should use parseUnary, so 2 * −3 works.' },
      { call: 'evaluate(parseSum(makeReader(tokenize("2^-1"))))', expect: 0.5, message: 'parsePower should read its exponent with parseUnary, so 2^−1 = 0.5.' },
    ],
    quiz: [
      { q: 'What is −4^2?', options: ['−16', '16', '−8', '8'], answer: 0, why: 'The power goes first: −(4^2) = −16.' },
      { q: 'Why can we write −a as (−1) × a?', options: ['Multiplying by −1 gives the opposite, so evaluate needs no new operator', 'It is faster', 'JavaScript has no minus', 'Because −1 is prime'], answer: 0, why: 'Reusing multiplication keeps evaluate unchanged.' },
    ],
  },
  {
    id: 'gr-calculate', module: M, title: 'The calculator works', minutes: 10,
    objective: 'Join the tokenizer, parser and evaluator into calculate, and catch leftover tokens.',
    why: { title: 'Text in, number out', story: 'Every piece is ready. calculate now does the full journey: text to tokens, tokens to a tree, tree to a number. This is the same pipeline a real calculator, a spreadsheet or a programming language uses.' },
    math: [
      'One more check. parseSum stops when it meets something it cannot use. In "2 3" it reads 2 and stops, leaving 3 unread. A calculator must not quietly ignore it, so parse checks that every token was used.',
      'Now test yourself against the calculator. Work each sum by hand first, then check it with calculate in the console. Disagreements are the interesting part.',
    ],
    widget: 'tree',
    predict: { question: 'By hand: 2 + 3 × (4 − 1)^2 ÷ 9', answer: '5. Brackets: 3. Power: 9. Then 3 × 9 = 27 and 27 ÷ 9 = 3, left to right. Then 2 + 3 = 5.' },
    project: {"title":"Files talk through import and export","text":"calculate lives in calculator.js, but tokenize, parse and evaluate live in other files. A file can use only its own names, plus the names it **imports**. And a file can import only what the other file **exports**:\n\n- `export function parse(…)` in parse.js says: other files may use parse.\n- `import { parse } from './parse.js'` at the top of calculator.js says: this file uses parse from parse.js.\n\nBefore your code runs, the lab checks every import the way a real bundler (Vite, Rollup) does, then joins the files into one program. If calculator.js uses parse without importing it, you get a message saying so, naming the file. Functions only one file uses stay without export: private to their file."},
    explainBack: {"prompt":"Explain why 2 + 3 * 4 comes out as 14 and not 20. Use the words *level*, *tree* and *recursion*.","model":"The parser has one function per level, from loosest to tightest: sums, products, powers, then single pieces. parseSum asks parseProduct for each of its pieces, so 3 * 4 is read as one piece before the + ever joins it. The tree has + at the top with 2 on the left and the * node (3 and 4) on the right. evaluate works by recursion: to find the value of the + node, it first finds the value of each branch, so the * node becomes 12 before the + adds 2. Tighter operators sit lower in the tree, and lower parts are worked out first."},
    code: [
      { append: `function parse(tokens) {
  const r = makeReader(tokens)
  const tree = parseSum(r)
  if (r.pos < tokens.length) throw new Error('Unexpected "' + peek(r).value + '"')
  return tree
}` },
      { replace: 'calculate', code: `function calculate(text) {
  return evaluate(parse(tokenize(text)))
}` },
    ],
    explain: [
      { code: 'function parse(tokens) {', meaning: 'The parser\'s front door: tokens in, one tree out.' },
      { code: 'const r = makeReader(tokens)', meaning: 'A fresh reader with its bookmark at the first token.' },
      { code: 'const tree = parseSum(r)', meaning: 'Start at the loosest level, sums. It calls the tighter levels itself.' },
      { code: '  if (r.pos < tokens.length) throw new Error(\'Unexpected "\' + peek(r).value + \'"\')', meaning: 'If the parser finished before the last token, something was left over: report it.' },
      { code: 'return tree', meaning: 'Every token was used, so this tree is the whole expression.' },
      { code: '  return evaluate(parse(tokenize(text)))', meaning: 'The whole pipeline, read from the inside out: tokenize, then parse, then evaluate.' },
    ],
    tryIt: ['calculate("2 + 3 * (4 - 1)^2 / 9")', 'calculate("-2^2 + (-2)^2")', 'calculate("2 3")', 'calculate("1/3*3")', 'calculate("0.1+0.2")'],
    checks: [
      { call: 'calculate("2 + 3 * (4 - 1)^2 / 9")', expect: 5, message: 'calculate should run tokenize, then parse, then evaluate.' },
      { call: 'calculate("2^3^2 - 10 - 2")', expect: 500, message: '512 − 10 − 2 = 500.' },
      { call: 'calculate("2 3")', throws: true, message: 'Leftover tokens should throw: parse must check r.pos.' },
      { call: 'calculate("(1")', throws: true, message: 'A missing ) should still throw.' },
    ],
    quiz: [
      { q: 'What does calculate("8 / 2 * (2 + 2)") give?', options: ['16', '1', '8', '4'], answer: 0, why: 'Brackets: 4. Then left to right: 8 ÷ 2 = 4, 4 × 4 = 16.' },
      { q: 'What are the three stages of calculate, in order?', options: ['Tokenize, parse, evaluate', 'Parse, tokenize, evaluate', 'Evaluate, parse, tokenize', 'Read, round, print'], answer: 0, why: 'Characters become tokens, tokens become a tree, the tree becomes a number.' },
    ],
  },
]
