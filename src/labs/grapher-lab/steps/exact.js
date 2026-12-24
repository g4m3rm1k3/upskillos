// Module 10: Exact derivatives. The calculator differentiates the tree it already parses: print a tree,
// then one rule at a time (constants, sums, products, powers, the chain rule), then tidy the result.
const t = String.raw
const M = 'Exact derivatives'

const BASIC = `function diff(node, v) {
  if (node.type === 'number') return num(0)
  if (node.type === 'name') return num(node.name === v ? 1 : 0)
  if (node.type === 'binary') {
    const dl = diff(node.left, v)
    const dr = diff(node.right, v)
    if (node.op === '+' || node.op === '-') return bin(node.op, dl, dr)`
const PRODUCT = `    if (node.op === '*') return bin('+', bin('*', dl, node.right), bin('*', node.left, dr))
    if (node.op === '/') return bin('/', bin('-', bin('*', dl, node.right), bin('*', node.left, dr)), bin('^', node.right, num(2)))`
const POWER = `    if (node.op === '^' && !hasVariable(node.right, v)) {
      return bin('*', bin('*', node.right, bin('^', node.left, bin('-', node.right, num(1)))), dl)
    }
    if (node.op === '^') {
      return bin('*', node, bin('+', bin('*', dr, call('ln', node.left)), bin('/', bin('*', node.right, dl), node.left)))
    }`
const CHAIN = `  if (node.type === 'call') {
    const rule = DERIVATIVES[node.name]
    if (!rule) throw new Error('I don\\'t know the derivative of ' + node.name)
    return bin('*', rule(node.arg), diff(node.arg, v))
  }`
const END = `  }
  throw new Error('I can\\'t differentiate ' + toText(node) + ' yet')
}`

const tree = text => `parse(tokenize(${JSON.stringify(text)}))`
const d = text => `toText(diff(${tree(text)}, "x"))`
const dAt = (text, x) => `evaluate(diff(${tree(text)}, "x"), { x: ${x} })`

export const exact = [
  {
    id: 'gr-to-text', module: M, title: 'Printing a tree', minutes: 10,
    objective: 'Turn a tree back into text, so the calculator can show the formulas it builds.',
    why: { title: 'Formulas out, not just numbers', story: 'A numeric derivative gives a number: the slope 12 at x = 2. A CAS calculator gives a formula: the derivative of x³ is 3x². To produce formulas, the calculator builds new trees, and then it has to write them out. That is parsing run backwards.' },
    math: [
      'Parsing turns text into a tree; printing turns a tree into text. The safe way puts brackets round **every** operation, so the order can never be misread: 2 + 3·x prints as (2 + (3 * x)).',
      'Too many brackets, but never wrong. Remember that the parser turns −x into (−1) · x, so −x prints as (−1 * x).',
    ],
    widget: 'tree',
    predict: { question: 'How does 2*x^2 - 1 print with a bracket round every operation?', answer: '((2 * (x ^ 2)) - 1)' },
    recall: [{"q":"What does the fundamental theorem say about A(x), the area under f from a to x?","a":"A′(x) = f(x): the rate the area grows is the height of the curve."},{"q":"Why is the trapezoid sum the average of the left and right sums?","a":"Averaging counts every inner point in full and the two end points half, exactly the trapezoid formula."},{"q":"From module 6: what does newton(f, x) do if f′(x) = 0?","a":"It divides by zero: the tangent is flat and never meets the axis. Start from another guess."},{"q":"From module 2: what tree does 2 * x + 1 give?","a":"+ at the top, with a * node (2 and x) on the left and 1 on the right."}],
    project: {"title":"symbolic.js","text":"Exact calculus works on trees, not on numbers, so it goes in its own file, **symbolic.js**. It imports num, bin and parse from parse.js (to build and read trees) and evaluate from evaluate.js (to fold constants)."},
    code: [{ append: `function toText(node) {
  if (node.type === 'number') return String(node.value)
  if (node.type === 'name') return node.name
  if (node.type === 'call') {
    const inside = toText(node.arg)
    return node.name + (node.arg.type === 'binary' ? inside : '(' + inside + ')')
  }
  return '(' + toText(node.left) + ' ' + node.op + ' ' + toText(node.right) + ')'
}` }],
    explain: [
      { code: 'function toText(node) {', meaning: 'Write a tree back as text, so we can read the formulas that the derivative code builds.' },
      { code: '  if (node.type === \'number\') return String(node.value)', meaning: 'A number leaf prints as itself.' },
      { code: 'if (node.type === \'name\') return node.name', meaning: 'A name is written as itself.' },
      { code: 'if (node.type === \'call\') {', meaning: 'A function call: its name, then its argument.' },
      { code: 'const inside = toText(node.arg)', meaning: 'Write the argument first (recursion again).' },
      { code: '    return node.name + (node.arg.type === \'binary\' ? inside : \'(\' + inside + \')\')', meaning: 'A binary argument already brings its own brackets: sin(x + 1), not sin((x + 1)).' },
      { code: '  return \'(\' + toText(node.left) + \' \' + node.op + \' \' + toText(node.right) + \')\'', meaning: 'Print both children (recursion again), with the operator between and brackets round.' },
    ],
    tryIt: [`toText(${tree('2+3x')})`, `toText(${tree('2x^2-1')})`, `toText(${tree('sin(x+1)/x')})`, `toText(${tree('-x')})`],
    checks: [
      { call: `toText(${tree('2+3*x')})`, expect: '(2 + (3 * x))', message: '2+3*x should print as (2 + (3 * x)).' },
      { call: `toText(${tree('sin(x+1)')})`, expect: 'sin(x + 1)', message: 'A call prints its name and its argument in one pair of brackets.' },
      { call: `toText(${tree('sqrt(x)')})`, expect: 'sqrt(x)', message: 'A call on a plain name: sqrt(x).' },
      { call: `calculate(toText(${tree('2^3^2/(1+1)')}))`, expect: 256, message: 'The printed text must parse back to the same value.' },
    ],
    quiz: [
      { q: 'Why bracket every operation?', options: ['Then the printed text can never be read in the wrong order', 'It looks nicer', 'The parser needs it', 'To save space'], answer: 0, why: 'Fewer brackets would need the precedence rules run backwards; full brackets are always safe.' },
    ],
  },
  {
    id: 'gr-d-sums', module: M, title: 'Rules on trees: constants and sums', minutes: 14,
    objective: 'Differentiate a tree by rules: constants give 0, x gives 1, and a sum\'s derivative is the sum of the derivatives.',
    why: { title: 'Calculus as rewriting', story: 'Every derivative rule says how to differentiate a node from its children. That matches the tree exactly: diff calls itself on the children, just like evaluate does, but instead of numbers it builds a new tree. Leibniz wrote the rules this way in 1684.' },
    math: [
      'A **constant** never changes, so its slope is 0. The variable x has slope 1 (the line y = x). Another name, like a or pi, counts as a constant.',
      'The **sum rule**: $(u + v)\' = u\' + v\'$, and the same with minus. Slopes add.',
      'The result is a tree, and probably ugly: the derivative of x + 3 comes out as (1 + 0). It is correct, and the tidying comes later in this module.',
    ],
    notation: [{ tex: t`c' = 0 \qquad x' = 1 \qquad (u \pm v)' = u' \pm v'`, say: 'Constant, variable and sum rules.' }],
    widget: 'derive',
    predict: { question: 'What tree does diff build for x + 3 - x?', answer: '((1 + 0) - 1). It equals 0, which is right: x + 3 − x is the constant 3.' },
    code: [{ append: `${BASIC}
${END}` }],
    explain: [
      { code: 'function diff(node, v) {', meaning: 'The derivative of a tree with respect to the variable v, as a new tree. It reads the tree and builds another; nothing is evaluated.' },
      { code: 'if (node.type === \'number\') return num(0)', meaning: 'A constant does not change, so its rate of change is 0.' },
      { code: '  if (node.type === \'name\') return num(node.name === v ? 1 : 0)', meaning: 'The variable we differentiate by gives 1; any other name is a constant and gives 0.' },
      { code: 'if (node.type === \'binary\') {', meaning: 'For an operator node, first find the derivatives of both branches.' },
      { code: '    const dl = diff(node.left, v)', meaning: 'Differentiate each side first: recursion down the tree.' },
      { code: 'const dr = diff(node.right, v)', meaning: 'The right branch\'s derivative.' },
      { code: '    if (node.op === \'+\' || node.op === \'-\') return bin(node.op, dl, dr)', meaning: 'Sum rule: a new + or − node joining the two derivatives.' },
      { code: '  throw new Error(\'I can\\\'t differentiate \' + toText(node) + \' yet\')', meaning: 'Anything without a rule yet stops with a clear message.' },
    ],
    trace: { title: 'diff of x + 3', columns: ['node', 'rule', 'result'], rows: [['x', 'the variable', '1'], ['3', 'constant', '0'], ['x + 3', 'sum', '(1 + 0)']] },
    tryIt: [d('x+3'), d('x+3-x'), d('a+x'), d('2*x')],
    checks: [
      { call: d('x+3'), expect: '(1 + 0)', message: 'The derivative of x + 3 is the tree (1 + 0).' },
      { call: d('x-a'), expect: '(1 - 0)', message: 'Another name, like a, is a constant: its derivative is 0.' },
      { call: `toText(diff(${tree('t+1')}, "t"))`, expect: '(1 + 0)', message: 'Differentiate by whichever variable v names.' },
      { call: d('x*x'), throws: true, message: 'Products have no rule yet: diff should throw.' },
    ],
    quiz: [
      { q: 'What is the derivative of 7?', options: ['0', '7', '1', 'x'], answer: 0, why: 'A constant has a flat graph.' },
      { q: 'diff works like evaluate because…', options: ['Both visit the children first, then combine them', 'Both return numbers', 'Both parse text', 'They do not'], answer: 0, why: 'One combines numbers, the other builds a tree.' },
    ],
  },
  {
    id: 'gr-d-products', module: M, title: 'The product and quotient rules', minutes: 14,
    objective: 'Differentiate products and quotients, and check the rules against the numeric derivative.',
    why: { title: 'The rule that surprises everyone', story: 'You might guess that the derivative of u·v is u′·v′. It is not: x · x = x² has slope 2x, but 1 · 1 = 1. Picture a rectangle with sides u and v growing: the extra area is a strip along each side, u′·v and u·v′.' },
    math: [
      'The **product rule**: $(uv)\' = u\'v + uv\'$. With u = v = x: 1·x + x·1 = 2x. ✓',
      'A constant times something is a special case: (3x)′ = 0·x + 3·1 = 3.',
      'The **quotient rule**: $\\left(\\frac uv\\right)\' = \\frac{u\'v - uv\'}{v^2}$. For example, $(1/x)\' = \\frac{0 \\cdot x - 1 \\cdot 1}{x^2} = -\\frac{1}{x^2}$.',
      'Check any rule against the numeric derivative from Module 6: they must agree.',
    ],
    notation: [{ tex: t`(uv)' = u'v + uv' \qquad \left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^2}`, say: 'The product and quotient rules.' }],
    widget: 'derive',
    predict: { question: 'Use the product rule on x · x · x (that is (x · x) · x) at x = 2.', answer: 'u = x·x, u′ = 2x = 4, u = 4; v = x = 2, v′ = 1. u′v + uv′ = 8 + 4 = 12. Same as 3x² at 2.' },
    proof: {"title":"The product rule","claim":"$(fg)' = f'g + fg'$.","steps":["Add and subtract the same thing: $f(x+h)g(x+h) - f(x)g(x) = f(x+h)[g(x+h) - g(x)] + g(x)[f(x+h) - f(x)]$.","Divide by h. The first part is $f(x+h) \\cdot \\tfrac{g(x+h) - g(x)}{h} \\to f(x)g'(x)$; the second is $g(x) \\cdot \\tfrac{f(x+h) - f(x)}{h} \\to g(x)f'(x)$.","Picture a rectangle with sides f and g. Growing both sides a little adds a strip $f \\cdot \\Delta g$, a strip $g \\cdot \\Delta f$ and a tiny corner $\\Delta f \\Delta g$, which vanishes faster than the strips."]},
    code: [{ replace: 'diff', code: `${BASIC}
${PRODUCT}
${END}` }],
    explain: [
      { code: "    if (node.op === '*') return bin('+', bin('*', dl, node.right), bin('*', node.left, dr))", meaning: 'u′·v + u·v′, built as a tree. node.left is u and node.right is v.' },
      { code: "    if (node.op === '/') return bin('/', bin('-', bin('*', dl, node.right), bin('*', node.left, dr)), bin('^', node.right, num(2)))", meaning: '(u′·v − u·v′) / v². Long, but it is the formula, node by node.' },
    ],
    tryIt: [d('3x'), d('x*x'), dAt('x*x*x', 2), d('1/x'), `derivative(x => 1 / x, 2)`],
    checks: [
      { call: d('3*x'), expect: '((0 * x) + (3 * 1))', message: 'The product rule on 3 * x gives ((0 * x) + (3 * 1)).' },
      { call: dAt('x*x*x', 2), expect: 12, message: 'x · x · x at 2 has slope 12.' },
      { call: dAt('1/x', 2), expect: -0.25, message: 'The quotient rule: (1/x)′ = −1/x², which is −0.25 at 2.' },
      { call: dAt('(x+1)/(x-1)', 3), expect: -0.5, message: '(x+1)/(x−1) has slope −2/(x−1)², −0.5 at 3.' },
    ],
    quiz: [
      { q: 'What is (x · sin x)′ written with the product rule?', options: ['sin x + x cos x', 'cos x', 'x cos x', 'sin x cos x'], answer: 0, why: 'u′v + uv′ with u = x, v = sin x.' },
      { q: 'Why isn\'t (uv)′ = u′v′?', options: ['x·x = x² has slope 2x, but 1·1 = 1', 'It is', 'Only for constants', 'Because of the chain rule'], answer: 0, why: 'One counterexample is enough.' },
    ],
  },
  {
    id: 'gr-d-powers', module: M, title: 'The power rule', minutes: 14,
    objective: 'Differentiate powers: a fixed exponent with the power rule, a variable exponent through logarithms.',
    why: { title: 'Bring the power down', story: 'x² has slope 2x, x³ has 3x², and in general xⁿ has n·xⁿ⁻¹. That works for any fixed n, even ½ or −1. But 2ˣ is a different animal: the variable is in the exponent, and the rule there comes from eˣ, the function that is its own slope.' },
    math: [
      'The **power rule**, for an exponent n that does not contain x: $(u^n)\' = n\\,u^{n-1}\\,u\'$. The u′ at the end matters when u is more than plain x: $((2x)^3)\' = 3(2x)^2 \\cdot 2$.',
      'To tell the two cases apart, the calculator asks: does the exponent contain the variable at all? That is a small tree search, `hasVariable`.',
      'When the exponent varies, write $u^w = e^{w \\ln u}$ and differentiate that: $(u^w)\' = u^w\\left(w\'\\ln u + \\frac{w\\,u\'}{u}\\right)$. For 2ˣ this gives $2^x \\ln 2$, and for eˣ, since ln e = 1, just eˣ.',
    ],
    notation: [{ tex: t`(u^n)' = n\,u^{n-1}\,u' \qquad (a^x)' = a^x \ln a`, say: 'The power rule, and the rule for a variable exponent.' }],
    widget: 'derive',
    predict: { question: 'Slope of 2ˣ at x = 0?', answer: '2⁰ · ln 2 = ln 2 ≈ 0.693.' },
    proof: {"title":"The power rule for whole numbers","claim":"$\\dfrac{d}{dx} x^n = n x^{n-1}$ for n = 1, 2, 3, …","steps":["Multiply out $(x + h)^n = (x + h)(x + h)\\cdots(x + h)$. Choosing x from every bracket gives $x^n$.","Choosing h from exactly one bracket and x from the rest can happen in n ways, giving $n x^{n-1} h$. Every other choice has $h^2$ or more.","So $\\dfrac{(x+h)^n - x^n}{h} = n x^{n-1} + (\\text{terms with } h)$, which tends to $n x^{n-1}$. The rule holds for every real exponent too; the code's other branch, for exponents containing x, uses $a^b = e^{b \\ln a}$."]},
    code: [
      { append: `function call(name, arg) {
  return { type: 'call', name: name, arg: arg }
}

function hasVariable(node, v) {
  if (node.type === 'name') return node.name === v
  if (node.type === 'number') return false
  if (node.type === 'call') return hasVariable(node.arg, v)
  return hasVariable(node.left, v) || hasVariable(node.right, v)
}` },
      { replace: 'diff', code: `${BASIC}
${PRODUCT}
${POWER}
${END}` },
    ],
    explain: [
      { code: 'function call(name, arg) {', meaning: 'Build a call node, such as ln(x), in one line. The rules below need it.' },
      { code: 'return { type: \'call\', name: name, arg: arg }', meaning: 'The same shape the parser makes for sin(x).' },
      { code: 'function hasVariable(node, v) {', meaning: 'Does this tree contain the variable at all? x^3 and 2^x need different rules, and this tells them apart.' },
      { code: 'if (node.type === \'name\') return node.name === v', meaning: 'A name contains v only if it is v.' },
      { code: 'if (node.type === \'number\') return false', meaning: 'A number never does.' },
      { code: 'if (node.type === \'call\') return hasVariable(node.arg, v)', meaning: 'A call contains v if its argument does.' },
      { code: '  return hasVariable(node.left, v) || hasVariable(node.right, v)', meaning: 'A binary node contains the variable if either side does.' },
      { code: "    if (node.op === '^' && !hasVariable(node.right, v)) {", meaning: 'A fixed exponent: use the power rule.' },
      { code: "      return bin('*', bin('*', node.right, bin('^', node.left, bin('-', node.right, num(1)))), dl)", meaning: 'n · u^(n − 1) · u′. The exponent n − 1 is left as a tree; tidying will work it out.' },
      { code: 'if (node.op === \'^\') {', meaning: 'The exponent contains the variable, as in 2^x or x^x. The power rule does not apply; see the line below.' },
      { code: "      return bin('*', node, bin('+', bin('*', dr, call('ln', node.left)), bin('/', bin('*', node.right, dl), node.left)))", meaning: 'u^w · (w′ · ln u + w · u′ / u). node itself is u^w, reused as a subtree.' },
    ],
    tryIt: [d('x^3'), dAt('x^3', 2), dAt('2^x', 0), 'Math.log(2)', dAt('e^x', 1)],
    checks: [
      { call: d('x^3'), expect: '((3 * (x ^ (3 - 1))) * 1)', message: 'The power rule on x³ gives ((3 * (x ^ (3 - 1))) * 1).' },
      { call: dAt('(2x)^3', 1), expect: 24, message: '((2x)³)′ = 3(2x)² · 2, which is 24 at 1.' },
      { call: dAt('2^x', 0), expect: Math.log(2), message: '(2ˣ)′ = 2ˣ ln 2: ln 2 at 0.' },
      { call: `hasVariable(${tree('2^(a+x)')}, "x")`, expect: true, message: 'hasVariable must search the whole tree.' },
    ],
    quiz: [
      { q: 'What is the derivative of √x = x^(1/2)?', options: ['1/(2√x)', '2√x', '√x / 2', '1/√x'], answer: 0, why: '½ x^(−½).' },
      { q: 'Why can\'t the power rule handle 2ˣ?', options: ['Its exponent is not fixed: it contains x', 'Because 2 is a number', 'It can', 'Because ln 2 is irrational'], answer: 0, why: 'The power rule needs a constant exponent.' },
    ],
  },
  {
    id: 'gr-d-chain', module: M, title: 'The chain rule', minutes: 14,
    objective: 'Differentiate functions of functions: sin(x²), e^(3x), √(1 + x²).',
    why: { title: 'Rates multiply', story: 'If a gear turns 3 times as fast as a second gear, and that one turns twice as fast as a third, the first turns 6 times as fast as the third. Rates of change multiply through a chain. For sin(x²): the outside changes at cos(x²) per unit of its inside, and the inside changes at 2x.' },
    math: [
      'The **chain rule**: $\\big(f(u)\\big)\' = f\'(u)\\cdot u\'$. The derivative of the outside function, at the inside, times the derivative of the inside.',
      'The calculator needs each built-in function\'s derivative as a rule: $\\sin\' = \\cos$, $\\cos\' = -\\sin$, $\\exp\' = \\exp$, $\\ln\'(u) = 1/u$, $\\sqrt{u}\' = \\frac{1}{2\\sqrt u}$, $\\tan\' = 1/\\cos^2$.',
      'A table of small functions does it: each takes the inside tree u and builds f′(u). abs has no derivative at 0, so it is left out on purpose.',
    ],
    notation: [{ tex: t`\frac{d}{dx} f\big(u(x)\big) = f'\big(u(x)\big)\; u'(x)`, say: 'The chain rule.' }],
    widget: 'derive',
    predict: { question: 'What is the slope of sin(x²) at x = √π (where x² = π)?', answer: 'cos(π) · 2√π = −2√π ≈ −3.545.' },
    proof: {"title":"The chain rule","claim":"If y = f(u) and u = g(x), then $\\dfrac{dy}{dx} = \\dfrac{dy}{du} \\cdot \\dfrac{du}{dx}$.","steps":["A small change Δx makes u change by Δu, which makes y change by Δy.","Write $\\dfrac{\\Delta y}{\\Delta x} = \\dfrac{\\Delta y}{\\Delta u} \\cdot \\dfrac{\\Delta u}{\\Delta x}$ (when Δu ≠ 0). As Δx shrinks, Δu shrinks too, and the two fractions tend to f′(u) and g′(x).","Rates multiply: if u changes 3 times as fast as x, and y 2 times as fast as u, then y changes 6 times as fast as x. Leibniz's notation makes it look like cancelling fractions, which is why he chose it."]},
    code: [
      { append: `const DERIVATIVES = {
  sin: u => call('cos', u),
  cos: u => bin('*', num(-1), call('sin', u)),
  tan: u => bin('/', num(1), bin('^', call('cos', u), num(2))),
  exp: u => call('exp', u),
  ln: u => bin('/', num(1), u),
  sqrt: u => bin('/', num(1), bin('*', num(2), call('sqrt', u))),
}` },
      { replace: 'diff', code: `${BASIC}
${PRODUCT}
${POWER}
${END.split('\n')[0]}
${CHAIN}
${END.split('\n').slice(1).join('\n')}` },
    ],
    explain: [
      { code: 'const DERIVATIVES = {', meaning: 'A table of the derivatives of the built-in functions, each written as a tree-building function of the inside, u.' },
      { code: "  sin: u => call('cos', u),", meaning: 'Each entry takes the inside tree u and builds the outside derivative at u: here cos(u).' },
      { code: 'cos: u => bin(\'*\', num(-1), call(\'sin\', u)),', meaning: 'The derivative of cos is −sin.' },
      { code: 'tan: u => bin(\'/\', num(1), bin(\'^\', call(\'cos\', u), num(2))),', meaning: 'The derivative of tan is 1/cos².' },
      { code: 'exp: u => call(\'exp\', u),', meaning: 'e^x is its own derivative: the only function (apart from multiples of it) with that property.' },
      { code: 'ln: u => bin(\'/\', num(1), u),', meaning: 'The derivative of ln is 1/u.' },
      { code: 'sqrt: u => bin(\'/\', num(1), bin(\'*\', num(2), call(\'sqrt\', u))),', meaning: 'sqrt(u) = u^(1/2), so the power rule gives 1/(2 sqrt(u)).' },
      { code: 'if (node.type === \'call\') {', meaning: 'A function applied to something: the chain rule.' },
      { code: '    const rule = DERIVATIVES[node.name]', meaning: 'Look up the rule for this function by name.' },
      { code: 'if (!rule) throw new Error(\'I don\\\'t know the derivative of \' + node.name)', meaning: 'A function missing from the table is an honest error, not a wrong answer.' },
      { code: '    return bin(\'*\', rule(node.arg), diff(node.arg, v))', meaning: 'The chain rule: f′(inside) times the derivative of the inside.' },
    ],
    tryIt: [`toText(diff(${tree('sin(x)')}, "x"))`, dAt('sin(x^2)', 'Math.sqrt(Math.PI)'), dAt('exp(3x)', 0), dAt('sqrt(1+x^2)', 1), d('abs(x)')],
    checks: [
      { call: `toText(diff(${tree('sin(x)')}, "x"))`, expect: '(cos(x) * 1)', message: 'sin(x) differentiates to (cos(x) * 1).' },
      { call: dAt('sin(x^2)', 'Math.sqrt(Math.PI)'), expect: -2 * Math.sqrt(Math.PI), tolerance: 1e-12, message: 'sin(x²) has slope cos(x²) · 2x: −2√π at √π.' },
      { call: dAt('exp(3x)', 0), expect: 3, message: 'e^(3x) has slope 3e^(3x): 3 at 0.' },
      { call: dAt('ln(x^2+1)', 1), expect: 1, message: 'ln(x² + 1) has slope 2x/(x² + 1): 1 at 1.' },
    ],
    quiz: [
      { q: 'What is (cos 5x)′?', options: ['−5 sin 5x', '5 sin 5x', '−sin 5x', '5 cos 5x'], answer: 0, why: '−sin(5x) times the inside derivative 5.' },
      { q: 'In the chain rule, where is f′ evaluated?', options: ['At the inside u(x)', 'At x', 'At 0', 'At u′(x)'], answer: 0, why: 'f′(u(x)), then multiply by u′(x).' },
    ],
  },
  {
    id: 'gr-simplify', module: M, title: 'Tidying the result', minutes: 14,
    objective: 'Simplify trees: work out number-only parts, and remove + 0, × 1 and × 0.',
    why: { title: 'From (0 * x) + (3 * 1) to 3', story: 'The rules are right, but their trees are cluttered with + 0 and × 1. Simplifying is another tree walk: tidy the children, then look at the node. Real computer algebra systems have thousands of such rules; a handful makes our derivatives readable.' },
    math: [
      'Work **bottom-up**: simplify both children first, so the node sees tidy children.',
      'If both children are numbers, just calculate: (3 − 1) becomes 2. This is **constant folding**.',
      'Then the identities: $u + 0 = u$, $u - 0 = u$, $u \\cdot 1 = u$, $u \\cdot 0 = 0$, $0 / u = 0$, $u / 1 = u$, $u^1 = u$, $u^0 = 1$.',
      'A tree is never made worse, only shorter, and it always means the same thing. You can check by evaluating before and after.',
    ],
    notation: [{ tex: t`u + 0 = u \quad u \cdot 1 = u \quad u \cdot 0 = 0 \quad u^1 = u`, say: 'Some of the identities the simplifier uses.' }],
    widget: 'derive',
    predict: { question: 'Simplify ((3 * (x ^ (3 − 1))) * 1) by hand, bottom-up.', answer: '3 − 1 → 2; x ^ 2 stays; 3 * (x ^ 2) stays; (…) * 1 → 3 * (x ^ 2).' },
    code: [{ append: `function simplify(node) {
  if (node.type === 'call') return call(node.name, simplify(node.arg))
  if (node.type !== 'binary') return node
  const l = simplify(node.left)
  const r = simplify(node.right)
  const isNum = (n, value) => n.type === 'number' && (value === undefined || n.value === value)
  if (isNum(l) && isNum(r)) return num(evaluate(bin(node.op, l, r)))
  if (node.op === '+' && isNum(l, 0)) return r
  if ((node.op === '+' || node.op === '-') && isNum(r, 0)) return l
  if (node.op === '*' && (isNum(l, 0) || isNum(r, 0))) return num(0)
  if (node.op === '*' && isNum(l, 1)) return r
  if ((node.op === '*' || node.op === '/') && isNum(r, 1)) return l
  if (node.op === '/' && isNum(l, 0)) return num(0)
  if (node.op === '^' && isNum(r, 1)) return l
  if (node.op === '^' && isNum(r, 0)) return num(1)
  return bin(node.op, l, r)
}` }],
    explain: [
      { code: 'function simplify(node) {', meaning: 'Tidy a tree with algebra rules, working bottom-up: simplify the branches first, then this node.' },
      { code: 'if (node.type === \'call\') return call(node.name, simplify(node.arg))', meaning: 'Simplify inside a call, keep the call.' },
      { code: 'if (node.type !== \'binary\') return node', meaning: 'A number or a name is already as simple as it gets.' },
      { code: 'const l = simplify(node.left)', meaning: 'The left branch, simplified first.' },
      { code: '  const r = simplify(node.right)', meaning: 'Children first: bottom-up.' },
      { code: '  const isNum = (n, value) => n.type === \'number\' && (value === undefined || n.value === value)', meaning: 'A small helper: is n a number, or a particular number?' },
      { code: '  if (isNum(l) && isNum(r)) return num(evaluate(bin(node.op, l, r)))', meaning: 'Constant folding: both sides numbers, so calculate it with evaluate.' },
      { code: 'if (node.op === \'+\' && isNum(l, 0)) return r', meaning: '0 + r = r.' },
      { code: 'if ((node.op === \'+\' || node.op === \'-\') && isNum(r, 0)) return l', meaning: 'l + 0 = l and l − 0 = l.' },
      { code: "  if (node.op === '*' && (isNum(l, 0) || isNum(r, 0))) return num(0)", meaning: 'Anything times 0 is 0. (This ignores 0 × ∞, which a symbolic tool may.)' },
      { code: 'if (node.op === \'*\' && isNum(l, 1)) return r', meaning: '1 · r = r.' },
      { code: 'if ((node.op === \'*\' || node.op === \'/\') && isNum(r, 1)) return l', meaning: 'l · 1 = l and l / 1 = l.' },
      { code: 'if (node.op === \'/\' && isNum(l, 0)) return num(0)', meaning: '0 divided by anything (non-zero) is 0.' },
      { code: 'if (node.op === \'^\' && isNum(r, 1)) return l', meaning: 'l¹ = l.' },
      { code: 'if (node.op === \'^\' && isNum(r, 0)) return num(1)', meaning: 'l⁰ = 1.' },
      { code: '  return bin(node.op, l, r)', meaning: 'No rule applies: rebuild the node from its tidied children.' },
    ],
    tryIt: [`toText(simplify(diff(${tree('3x')}, "x")))`, `toText(simplify(diff(${tree('x^3')}, "x")))`, `toText(simplify(diff(${tree('x^2+5x-7')}, "x")))`, `toText(simplify(${tree('(2+3)*x^1')}))`],
    checks: [
      { call: `toText(simplify(diff(${tree('3*x')}, "x")))`, expect: '3', message: '(0 * x) + (3 * 1) should simplify to 3.' },
      { call: `toText(simplify(diff(${tree('x^3')}, "x")))`, expect: '(3 * (x ^ 2))', message: 'The derivative of x³ should simplify to (3 * (x ^ 2)).' },
      { call: `toText(simplify(${tree('(2+3)*x^1+0')}))`, expect: '(5 * x)', message: 'Fold 2+3, drop ^1 and +0.' },
      { call: `toText(simplify(${tree('sin(0*x)')}))`, expect: 'sin(0)', message: 'Simplify inside calls too.' },
    ],
    quiz: [
      { q: 'Why simplify the children before the node?', options: ['So the node sees (3 − 1) already folded to 2', 'It is faster', 'Top-down would loop forever', 'No reason'], answer: 0, why: 'A rule like u^1 = u only fires if the exponent has already become 1.' },
    ],
  },
  {
    id: 'gr-derive', module: M, title: 'derive: text in, formula out', minutes: 10,
    objective: 'Wrap the pipeline into one function, and trust it because it agrees with the numeric derivative.',
    why: { title: 'Two independent answers', story: 'You now have two completely different ways to find a slope: the numeric one, from tiny secants, and the exact one, from rules on trees. When two independent methods agree, you can trust both. This is how mathematical software is tested.' },
    math: [
      'derive runs the whole pipeline: tokenize → parse → diff → simplify → toText.',
      'Then compare: graph f, the numeric derivativeOf(f), and makeFunction(derive(…)). The last two must lie exactly on top of each other.',
    ],
    widget: 'derive',
    predict: { question: 'What should derive("x^2 + 5x - 7", "x") print?', answer: '((2 * x) + 5): the derivative 2x + 5, in full brackets.' },
    explainBack: {"prompt":"Explain how derive(\"sin(x^2)\", \"x\") produces its answer, naming each stage and each rule used.","model":"The text is tokenized and parsed into a tree: a call node sin whose argument is the power node x^2. diff reads that tree without evaluating it. At the call node it uses the chain rule: look up sin in the DERIVATIVES table, which builds cos(u) with u = x^2, and multiply by the derivative of the inside. The inside is a power with a constant exponent, so the power rule gives 2 · x^(2 − 1) · 1. The raw tree is cluttered (times 1, 2 − 1), so simplify works bottom-up: it folds 2 − 1 to 1, removes x^1 and × 1. toText then writes the tree back as text, giving cos(x^2) times 2x."},
    code: [{ append: `function derive(text, v) {
  return toText(simplify(diff(parse(tokenize(text)), v)))
}` }],
    explain: [
      { code: 'function derive(text, v) {', meaning: 'The whole pipeline in one call: text to tokens to tree, differentiate, simplify, back to text.' },
      { code: '  return toText(simplify(diff(parse(tokenize(text)), v)))', meaning: 'Read it inside out: tokens, tree, derivative tree, tidied tree, text.' },
    ],
    picture: `const text = "x^3/8 - 3x/2"
const f = makeFunction(text, "x")
const exactSlope = makeFunction(derive(text, "x"), "x")
drawGraph(ctx, view, [f, exactSlope, derivativeOf(f)])
ctx.fillStyle = colors.ink
ctx.fillText("f'(x) = " + derive(text, "x"), 12, 20)`,
    tryIt: ['derive("x^2 + 5x - 7", "x")', 'derive("sin(x^2)", "x")', 'derive("x^3/8 - 3x/2", "x")', 'makeFunction(derive("x e^x", "x"), "x")(1) - derivative(makeFunction("x e^x", "x"), 1)'],
    checks: [
      { call: 'derive("x^2 + 5x - 7", "x")', expect: '((2 * x) + 5)', message: 'derive("x^2 + 5x - 7", "x") should be ((2 * x) + 5).' },
      { call: 'derive("sin(x^2)", "x")', expect: '(cos(x ^ 2) * (2 * x))', message: 'derive("sin(x^2)", "x") should be (cos(x ^ 2) * (2 * x)).' },
      { call: '[0.5, 1, 2].map(x => makeFunction(derive("x^3/8 - 3x/2", "x"), "x")(x))', expect: [-1.40625, -1.125, 0], message: 'The exact derivative of x³/8 − 3x/2 is 3x²/8 − 3/2.' },
    ],
    quiz: [
      { q: 'The exact and numeric derivatives differ by 10⁻¹⁰ at some point. What does that suggest?', options: ['Both are right; the gap is the numeric method\'s rounding', 'The exact one is wrong', 'The numeric one is wrong', 'The function has no derivative'], answer: 0, why: 'The central difference is accurate to about 10⁻¹⁰, not exactly.' },
    ],
  },
]
