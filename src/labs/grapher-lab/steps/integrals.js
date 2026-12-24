// Part 3 opens: Antiderivatives. The calculator learns to integrate exactly, one rule at a time, each
// rule the reverse of a derivative rule from Module 10, and every answer checked by differentiating it back.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Antiderivatives: integrating exactly'

const HEAD = `function integ(node, v) {`
const SIMPLE = `  const x = { type: 'name', name: v }
  if (!hasVariable(node, v)) return bin('*', node, x)
  if (node.type === 'name') return bin('/', bin('^', x, num(2)), num(2))
  if (node.op === '^' && node.left.type === 'name' && !hasVariable(node.right, v)) {
    if (node.right.type === 'number' && node.right.value === -1) return call('ln', call('abs', x))
    const n1 = bin('+', node.right, num(1))
    return bin('/', bin('^', x, n1), n1)
  }`
const MONOMIAL = `  const m = monomial(node, v)
  if (m) return powerRule(m, v)`
const LINEAR = `  if (node.op === '+' || node.op === '-') return bin(node.op, integ(node.left, v), integ(node.right, v))
  if (node.op === '*' && !hasVariable(node.left, v)) return bin('*', node.left, integ(node.right, v))
  if (node.op === '*' && !hasVariable(node.right, v)) return bin('*', node.right, integ(node.left, v))
  if (node.op === '/' && !hasVariable(node.right, v)) return bin('/', integ(node.left, v), node.right)`
const TABLE = `  if (node.op === '/') return integ(bin('*', node.left, bin('^', node.right, num(-1))), v)
  const outer = antiOuter(node, v)
  const slope = outer && constantValue(diff(outer.inner, v), v)
  if (slope) return bin('/', outer.anti, num(slope))`
const SUBSTITUTION = `  if (node.op === '*') {
    for (const [f, g] of [[node.left, node.right], [node.right, node.left]]) {
      const sub = antiOuter(f, v)
      const c = sub && constantValue(bin('/', g, diff(sub.inner, v)), v)
      if (c) return bin('*', num(c), sub.anti)
    }
  }`
const PARTS = `  if (node.op === '*') return byParts(node, v)`
const END = `  throw new Error('I don\\'t know how to integrate ' + toText(node) + ' yet')
}`
const integ = (...parts) => [HEAD, ...parts, END].join('\n')

const at = (text, x) => `calculate(integrate(${JSON.stringify(text)}, "x"), { x: ${x} })`
const back = text => `isAntiderivative(integrate(${JSON.stringify(text)}, "x"), ${JSON.stringify(text)}, "x")`

export const integrals = [
  {
    id: 'gr-antiderivative', module: M, title: 'Running the derivative backwards', minutes: 12,
    objective: 'Check whether one formula is an antiderivative of another, by differentiating it.',
    why: { title: 'Areas want the reverse of slopes', story: 'Module 9 found areas by adding thin strips, and the fundamental theorem said the area function A(x) has A′ = f. So an exact area needs a function whose derivative is f: an antiderivative. Finding one is hard. Checking one is easy, because our calculator already differentiates exactly. Newton and Leibniz both kept tables of such reversed derivatives.' },
    math: [
      'F is an **antiderivative** of f when F′ = f. For f(x) = x², F(x) = x³/3 works, since (x³/3)′ = x².',
      'So does x³/3 + 7, or x³/3 − 2: adding a constant changes no slope. Every antiderivative of f is F + C for some constant C (the proof is below). The whole family is written $\\int f(x)\\,dx = F(x) + C$.',
      'To check a candidate, differentiate it and compare with f. Two formulas that agree at a handful of scattered points are almost certainly the same; that is how we compare here, at five points between 0.3 and 2.6. They are positive so that ln and √ are defined.',
    ],
    notation: [{ tex: t`\int x^2\,dx = \frac{x^3}{3} + C`, say: 'The integral of x squared, d x, is x cubed over 3, plus a constant.' }],
    predict: { question: 'Which of these are antiderivatives of cos x: sin x, sin x + 5, −sin x, sin(x + 5)?', answer: 'sin x and sin x + 5. −sin x differentiates to −cos x, and sin(x + 5) to cos(x + 5), a shifted curve.' },
    code: [{ append: `function isAntiderivative(F, f, v) {
  const dF = derive(F, v)
  for (const x of [0.3, 0.7, 1.1, 1.9, 2.6]) {
    const scope = {}
    scope[v] = x
    const a = calculate(dF, scope)
    const b = calculate(f, scope)
    if (!(Math.abs(a - b) <= 1e-9 * (1 + Math.abs(b)))) return false
  }
  return true
}` }],
    explain: [
      { code: 'function isAntiderivative(F, f, v) {', meaning: 'Is the formula F an antiderivative of f, with respect to the variable v? Both are text, such as "x^3/3" and "x^2".' },
      { code: '  const dF = derive(F, v)', meaning: 'Differentiate the candidate exactly, with Module 10\'s derive.' },
      { code: '  for (const x of [0.3, 0.7, 1.1, 1.9, 2.6]) {', meaning: 'Compare at five scattered, positive points. Two different formulas almost never agree at all five.' },
      { code: '    const scope = {}', meaning: 'A fresh scope for this point.' },
      { code: '    scope[v] = x', meaning: 'Set the variable, whatever its name is, to this point.' },
      { code: '    const a = calculate(dF, scope)', meaning: 'F′ at the point.' },
      { code: '    const b = calculate(f, scope)', meaning: 'f at the point.' },
      { code: '    if (!(Math.abs(a - b) <= 1e-9 * (1 + Math.abs(b)))) return false', meaning: 'Different (allowing rounding, scaled to the size of b): not an antiderivative. Written as "not ≤" so that NaN, which fails every comparison, also counts as different.' },
      { code: '  return true', meaning: 'They agreed everywhere we looked.' },
    ],
    tryIt: ['isAntiderivative("x^3 / 3", "x^2", "x")', 'isAntiderivative("x^3 / 3 + 7", "x^2", "x")', 'isAntiderivative("x^3", "x^2", "x")', 'isAntiderivative("sin(x)", "cos(x)", "x")', 'isAntiderivative("x ln(x) - x", "ln(x)", "x")'],
    checks: [
      { call: 'isAntiderivative("x^3 / 3", "x^2", "x")', expect: true, message: '(x³/3)′ = x², so this must be true.' },
      { call: 'isAntiderivative("x^3", "x^2", "x")', expect: false, message: '(x³)′ = 3x², not x²: false.' },
      { call: 'isAntiderivative("x ln(x) - x", "ln(x)", "x")', expect: true, message: 'Product rule: (x ln x)′ = ln x + 1, minus 1 leaves ln x.' },
    ],
    quiz: [
      { q: 'Why is "+ C" part of every indefinite integral?', options: ['Adding a constant changes no slope, so every F + C has the same derivative', 'C stands for the area', 'It is the error of the method', 'It is only a convention for x²'], answer: 0, why: 'All antiderivatives of f differ by constants.' },
      { q: 'Why are the test points positive?', options: ['So that ln and √ are defined there', 'Negative numbers are slower', 'derive fails at negatives', 'No reason'], answer: 0, why: 'ln x and √x have no real value for negative x.' },
    ],
    recall: [
      { q: 'What does the fundamental theorem say about the area function A(x) = ∫ₐˣ f?', a: 'A′(x) = f(x): the area grows at the rate of the height. So ∫ₐᵇ f = F(b) − F(a) for any F with F′ = f.' },
      { q: 'What does diff return for a name that is not the variable?', a: '0: other letters are treated as constants.' },
      { q: 'What does simplify do with 0 * u and 1 * u?', a: '0 * u becomes 0, 1 * u becomes u; two numbers are combined into one.' },
      { q: 'How does Simpson\'s rule approximate an area?', a: 'It fits a parabola through each pair of strips and adds their exact areas, weights 1, 4, 2, 4, …, 1, times h/3.' },
    ],
    proof: { title: 'Antiderivatives differ only by a constant', claim: 'If F′ = f and G′ = f on an interval, then G = F + C for a constant C.', steps: ['Let H = G − F. Then H′ = f − f = 0 everywhere on the interval.', 'Take any two points a < b. By the mean value theorem (the shape module) there is c between them with H(b) − H(a) = H′(c)(b − a) = 0.', 'So H takes the same value at every pair of points: H is a constant C, and G = F + C.'] },
  },
  {
    id: 'gr-integrate-powers', module: M, title: 'The power rule backwards', minutes: 14,
    objective: 'Integrate constants and powers of x exactly, including the special case 1/x.',
    why: { title: 'Raise the power, divide by the new power', story: 'Differentiating xⁿ⁺¹ gives (n + 1)xⁿ. Running that backwards: to integrate xⁿ, raise the power by one and divide by the new power. One exponent breaks the rule. For n = −1 it would divide by zero, and the answer is a different kind of function entirely: the logarithm. Gregory of Saint-Vincent noticed in 1647 that the area under 1/x behaves like a logarithm.' },
    math: [
      '$\\int x^n\\,dx = \\dfrac{x^{n+1}}{n+1} + C$ for every n ≠ −1. Check: the derivative of the right side is $(n+1)x^n/(n+1) = x^n$.',
      '$\\int x^{-1}\\,dx = \\ln|x| + C$. The absolute value makes it work for negative x too: for x < 0, (ln(−x))′ = (1/(−x)) · (−1) = 1/x.',
      'A constant k integrates to kx, and x itself (that is, x¹) to x²/2.',
      'To check answers containing |x|, derive needs one more rule: $|u|\' = u/|u| \\cdot u\'$, true wherever u ≠ 0.',
    ],
    notation: [{ tex: t`\int x^{n}\,dx = \frac{x^{n+1}}{n+1} + C \quad (n \neq -1), \qquad \int \frac{dx}{x} = \ln|x| + C`, say: 'Raise the power by one and divide by it; except for one over x, which gives the log of the absolute value of x.' }],
    predict: { question: 'Integrate x⁴, x^(1/2) and x^(−2). Then check by differentiating.', answer: 'x⁵/5, (2/3)x^(3/2), and x^(−1)/(−1) = −1/x.' },
    code: [
      { replace: 'DERIVATIVES', code: `const DERIVATIVES = {
  sin: u => call('cos', u),
  cos: u => bin('*', num(-1), call('sin', u)),
  tan: u => bin('/', num(1), bin('^', call('cos', u), num(2))),
  exp: u => call('exp', u),
  ln: u => bin('/', num(1), u),
  sqrt: u => bin('/', num(1), bin('*', num(2), call('sqrt', u))),
  abs: u => bin('/', u, call('abs', u)),
}` },
      { append: `${integ(SIMPLE)}

export function integrate(text, v) {
  return toText(simplify(integ(simplify(parse(tokenize(text))), v)))
}` },
    ],
    explain: [
      { code: "  abs: u => bin('/', u, call('abs', u)),", meaning: 'The slope of |u| is u/|u|: +1 where u is positive, −1 where it is negative. The chain rule multiplies by u′ as usual.' },
      { code: 'function integ(node, v) {', meaning: 'An antiderivative of a tree, as a tree, with respect to v. The mirror of diff. It leaves out the + C.' },
      { code: "  const x = { type: 'name', name: v }", meaning: 'A name node for the variable, used to build answers such as x²/2.' },
      { code: "  if (!hasVariable(node, v)) return bin('*', node, x)", meaning: 'A constant k (a number, or a tree with no v in it, such as 2pi) integrates to k · x.' },
      { code: "  if (node.type === 'name') return bin('/', bin('^', x, num(2)), num(2))", meaning: 'x integrates to x²/2. (A name that is not v was caught by the constant rule above.)' },
      { code: "  if (node.op === '^' && node.left.type === 'name' && !hasVariable(node.right, v)) {", meaning: 'x to a fixed power. The left side must be the variable itself; (2x + 1)³ waits for a later step.' },
      { code: "    if (node.right.type === 'number' && node.right.value === -1) return call('ln', call('abs', x))", meaning: 'The exception: x^(−1) integrates to ln|x|.' },
      { code: "    const n1 = bin('+', node.right, num(1))", meaning: 'The new power, n + 1, as a tree (simplify will work it out).' },
      { code: "    return bin('/', bin('^', x, n1), n1)", meaning: 'x^(n+1) / (n + 1).' },
      { code: "  throw new Error('I don\\'t know how to integrate ' + toText(node) + ' yet')", meaning: 'Anything else is not handled yet. Each step below removes some of these failures.' },
      { code: 'export function integrate(text, v) {', meaning: 'The text version, like derive: formula in, formula out.' },
      { code: '  return toText(simplify(integ(simplify(parse(tokenize(text))), v)))', meaning: 'Parse, tidy first (so that x^-1, parsed as x^(−1 · 1), becomes x^(−1)), integrate, tidy the answer, print it.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotFunction(ctx, view, makeFunction('x^2', 'x'), colors.curves[0])
for (const C of [-3, 0, 3]) plotFunction(ctx, view, makeFunction(integrate('x^2', 'x') + ' + ' + C, 'x'), colors.curves[1])`,
    tryIt: ['integrate("x^4", "x")', 'integrate("x^0.5", "x")', 'integrate("x^-1", "x")', 'integrate("7", "x")', 'isAntiderivative(integrate("x^-1", "x"), "x^-1", "x")', 'integrate("3 x^2", "x")'],
    checks: [
      { call: at('x^4', 2), expect: 6.4, tolerance: 1e-9, message: '∫x⁴ = x⁵/5, which is 32/5 = 6.4 at 2.' },
      { call: at('x^-1', 'Math.E'), expect: 1, tolerance: 1e-9, message: '∫x⁻¹ = ln|x|, which is 1 at e.' },
      { call: back('x^-1'), expect: true, message: 'ln|x| must differentiate back to x⁻¹: derive needs the abs rule.' },
      { call: at('5', 3), expect: 15, tolerance: 1e-9, message: 'A constant 5 integrates to 5x.' },
    ],
    quiz: [
      { q: 'What is ∫ x^(−3) dx?', options: ['x^(−2) / (−2) + C', 'x^(−4) / (−4) + C', 'ln|x³| + C', '−3x^(−4) + C'], answer: 0, why: 'Raise −3 to −2 and divide by −2: −1/(2x²).' },
      { q: 'Why does the power rule fail for n = −1?', options: ['It would divide by n + 1 = 0', 'x^0 is undefined', 'It doesn\'t fail', '1/x has no area'], answer: 0, why: 'x⁰/0 is meaningless; the true answer is ln|x|, which is not a power of x.' },
    ],
  },
  {
    id: 'gr-integrate-sums', module: M, title: 'Sums and constant multiples', minutes: 10,
    objective: 'Integrate term by term, and pull constants outside.',
    why: { title: 'Integration is linear', story: 'Derivatives split over sums and let constants out; so do integrals, because they are derivatives backwards. These two rules alone turn every polynomial into a list of power-rule problems.' },
    math: [
      '$\\int (f + g) = \\int f + \\int g$ and $\\int (f - g) = \\int f - \\int g$.',
      '$\\int k f = k \\int f$ for a constant k, on either side of the product, and $\\int f / k = (\\int f)/k$.',
      'A product of two things that both contain x, like x · sin x, is NOT the product of integrals. That needs the later steps.',
    ],
    predict: { question: 'Integrate 3x² + 2x − 5 term by term.', answer: 'x³ + x² − 5x (+ C).' },
    code: [{ replace: 'integ', code: integ(SIMPLE, LINEAR) }],
    explain: [
      { code: "  if (node.op === '+' || node.op === '-') return bin(node.op, integ(node.left, v), integ(node.right, v))", meaning: 'Sum or difference: integrate each side and keep the sign. Exactly diff\'s first rule, mirrored.' },
      { code: "  if (node.op === '*' && !hasVariable(node.left, v)) return bin('*', node.left, integ(node.right, v))", meaning: 'A constant on the left, as in 3x²: keep it, integrate the rest.' },
      { code: "  if (node.op === '*' && !hasVariable(node.right, v)) return bin('*', node.right, integ(node.left, v))", meaning: 'A constant on the right, as in x² · 3.' },
      { code: "  if (node.op === '/' && !hasVariable(node.right, v)) return bin('/', integ(node.left, v), node.right)", meaning: 'Division by a constant, as in x²/4: integrate the top, keep dividing.' },
    ],
    tryIt: ['integrate("3 x^2 + 2 x - 5", "x")', 'integrate("x^2 / 4 - 7", "x")', 'integrate("pi x^3", "x")', 'integrate("x x", "x")'],
    checks: [
      { call: at('3 x^2 + 2 x - 5', 2), expect: 2, tolerance: 1e-9, message: 'x³ + x² − 5x at 2 is 8 + 4 − 10 = 2.' },
      { call: back('x^2 / 4 - 7'), expect: true, message: 'Dividing by a constant: ∫x²/4 = x³/12.' },
      { call: at('-x^3', 2), expect: -4, tolerance: 1e-9, message: '−x³ is (−1) · x³: the constant rule gives −x⁴/4.' },
    ],
    quiz: [
      { q: 'Is ∫ x · x dx equal to (∫x dx)(∫x dx)?', options: ['No: x³/3 is not (x²/2)² = x⁴/4', 'Yes, always', 'Only at x = 0', 'Only with + C'], answer: 0, why: 'Integrals of products don\'t split. The next step handles x · x by multiplying the powers first.' },
      { q: 'Why does −x³ already work?', options: ['The parser stores −x³ as (−1) · x³, and the constant rule handles it', 'Minus is ignored', 'There is a special minus rule', 'It doesn\'t'], answer: 0, why: 'Module 2\'s unary minus becomes −1 times the rest.' },
    ],
  },
  {
    id: 'gr-integrate-monomials', module: M, title: 'Products and quotients of powers', minutes: 14,
    objective: 'Combine products like x · x² and quotients like 3/x² into c · xⁿ before integrating.',
    why: { title: 'Tidy before you integrate', story: 'x · x², 1/x² and 3x/x⁴ are all single powers in disguise. Use the exponent laws first and the power rule finishes the job. This is the "rewrite, then integrate" habit that every integration method relies on.' },
    math: [
      'A **monomial** is c · xⁿ: a constant times one power of x. Exponent laws: $x^a x^b = x^{a+b}$, $x^a / x^b = x^{a-b}$, $(x^a)^k = x^{ak}$.',
      'So 1/x² = x⁻², with integral x⁻¹/(−1) = −1/x. And √ written as x^0.5 is a monomial too.',
      'We describe a monomial by a pair {c, n}: the constant (as a tree, so it can hold pi) and the power (a number). Anything with a + inside, or a function like sin, is not a monomial.',
    ],
    predict: { question: 'Write x · x², 6/x³ and (x²)³ as c · xⁿ.', answer: 'x³ (c = 1, n = 3); 6x⁻³; x⁶.' },
    code: [
      { append: `function monomial(node, v) {
  if (!hasVariable(node, v)) return { c: node, n: 0 }
  if (node.type === 'name') return { c: num(1), n: 1 }
  if (node.op === '^' && node.right.type === 'number') {
    const m = monomial(node.left, v)
    return m && { c: bin('^', m.c, node.right), n: m.n * node.right.value }
  }
  if (node.op !== '*' && node.op !== '/') return null
  const a = monomial(node.left, v)
  const b = monomial(node.right, v)
  if (!a || !b) return null
  if (node.op === '*') return { c: bin('*', a.c, b.c), n: a.n + b.n }
  return { c: bin('/', a.c, b.c), n: a.n - b.n }
}

function powerRule(m, v) {
  const x = { type: 'name', name: v }
  if (m.n === -1) return bin('*', m.c, call('ln', call('abs', x)))
  return bin('*', m.c, bin('/', bin('^', x, num(m.n + 1)), num(m.n + 1)))
}` },
      { replace: 'integ', code: integ(MONOMIAL, LINEAR) },
    ],
    explain: [
      { code: 'function monomial(node, v) {', meaning: 'If the tree is c · xⁿ in disguise, return {c, n}; otherwise null.' },
      { code: '  if (!hasVariable(node, v)) return { c: node, n: 0 }', meaning: 'A constant is c · x⁰.' },
      { code: "  if (node.type === 'name') return { c: num(1), n: 1 }", meaning: 'x itself is 1 · x¹.' },
      { code: "  if (node.op === '^' && node.right.type === 'number') {", meaning: 'Something to a numeric power, such as x³ or (2x)².' },
      { code: '    const m = monomial(node.left, v)', meaning: 'Is the base a monomial?' },
      { code: "    return m && { c: bin('^', m.c, node.right), n: m.n * node.right.value }", meaning: '(c xⁿ)ᵏ = cᵏ x^(nk). If the base is not a monomial, m is null and so is the result.' },
      { code: "  if (node.op !== '*' && node.op !== '/') return null", meaning: 'Sums, calls, and powers with variable exponents are not monomials.' },
      { code: '  const a = monomial(node.left, v)', meaning: 'Both sides of a product or quotient…' },
      { code: '  const b = monomial(node.right, v)', meaning: '…must be monomials themselves.' },
      { code: '  if (!a || !b) return null', meaning: 'If either side is not, neither is the whole.' },
      { code: "  if (node.op === '*') return { c: bin('*', a.c, b.c), n: a.n + b.n }", meaning: 'Multiply: constants multiply, powers add.' },
      { code: "  return { c: bin('/', a.c, b.c), n: a.n - b.n }", meaning: 'Divide: constants divide, powers subtract.' },
      { code: 'function powerRule(m, v) {', meaning: 'The power rule backwards, for a monomial {c, n}.' },
      { code: "  const x = { type: 'name', name: v }", meaning: 'A name node for the variable, to build the answer with.' },
      { code: "  if (m.n === -1) return bin('*', m.c, call('ln', call('abs', x)))", meaning: 'c · x⁻¹ integrates to c ln|x|.' },
      { code: "  return bin('*', m.c, bin('/', bin('^', x, num(m.n + 1)), num(m.n + 1)))", meaning: 'c · x^(n+1)/(n + 1). n is a number now, so n + 1 is computed right here.' },
      { code: '  const m = monomial(node, v)', meaning: 'First, try to read the whole tree as c · xⁿ.' },
      { code: '  if (m) return powerRule(m, v)', meaning: 'If it is one, the power rule finishes. This replaces the three separate rules for constants, x and xⁿ from before.' },
    ],
    tryIt: ['integrate("x x^2", "x")', 'integrate("1 / x^2", "x")', 'integrate("6 / x", "x")', 'integrate("(x^2)^3", "x")', 'monomial(parse(tokenize("3 x / x^4")), "x").n'],
    checks: [
      { call: at('x x^2', 2), expect: 4, tolerance: 1e-9, message: 'x · x² = x³, which integrates to x⁴/4: 4 at 2.' },
      { call: at('1 / x^2', 2), expect: -0.5, tolerance: 1e-9, message: '1/x² = x⁻², which integrates to −x⁻¹: −1/2 at 2.' },
      { call: back('3 x / x^4 + x^0.5'), expect: true, message: 'Quotients and fractional powers must work too.' },
    ],
    quiz: [
      { q: 'What does monomial return for x + 1?', options: ['null: a sum is not a single power', '{c: 1, n: 1}', '{c: x, n: 1}', 'an error'], answer: 0, why: 'Only *, / and numeric ^ combine monomials.' },
      { q: 'What is ∫ 6/x dx?', options: ['6 ln|x| + C', '6x⁰/0', '−6/x² + C', '3x² + C'], answer: 0, why: 'c = 6, n = −1: the log case.' },
    ],
  },
  {
    id: 'gr-integrate-table', module: M, title: 'The table, and a linear inside', minutes: 15,
    objective: 'Integrate sin, cos, exp, tan, ln and √ of x, or of any ax + b.',
    why: { title: 'A table of known antiderivatives', story: 'Every calculus book ends with a table of integrals. Ours starts with six entries. A small trick makes each entry go much further: if the inside is ax + b, the chain rule produced an extra factor a when differentiating, so integrating must divide by it.' },
    math: [
      '$\\int \\sin u = -\\cos u$, $\\int \\cos u = \\sin u$, $\\int e^u = e^u$, $\\int \\tan u = -\\ln|\\cos u|$, $\\int \\ln u = u\\ln u - u$, $\\int \\sqrt{u} = \\tfrac{2}{3}u^{3/2}$.',
      'With a linear inside u = ax + b, divide by a: $\\int \\cos(3x)\\,dx = \\tfrac{1}{3}\\sin(3x)$. Check: $(\\tfrac13 \\sin 3x)\' = \\tfrac13 \\cos(3x) \\cdot 3$.',
      'The same goes for powers of a linear inside: $\\int (2x + 1)^3 dx = \\dfrac{(2x+1)^4}{4 \\cdot 2}$, and $\\int \\dfrac{dx}{2x+1} = \\tfrac12 \\ln|2x + 1|$.',
      'How do we know the inside is linear? Its derivative is a constant. We test that numerically: evaluate the derivative at a few points and see if it never changes.',
    ],
    notation: [{ tex: t`\int f(ax + b)\,dx = \frac{1}{a}F(ax + b) + C`, say: 'With a linear inside, integrate the outside and divide by the inside\'s slope a.' }],
    predict: { question: 'Integrate e^(−x) and sin(2x). Check each by differentiating.', answer: '−e^(−x) and −cos(2x)/2.' },
    code: [
      { append: `const INTEGRALS = {
  sin: u => bin('*', num(-1), call('cos', u)),
  cos: u => call('sin', u),
  exp: u => call('exp', u),
  tan: u => bin('*', num(-1), call('ln', call('abs', call('cos', u)))),
  ln: u => bin('-', bin('*', u, call('ln', u)), u),
  sqrt: u => bin('/', bin('*', num(2), bin('^', u, num(1.5))), num(3)),
}

function antiOuter(node, v) {
  if (node.op === '^' && !hasVariable(node.right, v)) {
    if (node.right.type === 'number' && node.right.value === -1) return { inner: node.left, anti: call('ln', call('abs', node.left)) }
    const n1 = bin('+', node.right, num(1))
    return { inner: node.left, anti: bin('/', bin('^', node.left, n1), n1) }
  }
  if (node.type === 'call' && INTEGRALS[node.name]) return { inner: node.arg, anti: INTEGRALS[node.name](node.arg) }
  return null
}

function constantValue(node, v) {
  const values = [0.3, 0.7, 1.3, 1.9].map(x => {
    const scope = {}
    scope[v] = x
    return evaluate(node, scope)
  })
  return values.every(y => Math.abs(y - values[0]) < 1e-9) ? values[0] : null
}` },
      { replace: 'integ', code: integ(MONOMIAL, LINEAR, TABLE) },
    ],
    explain: [
      { code: 'const INTEGRALS = {', meaning: 'The table: for each function, its antiderivative in terms of the inside u. The mirror of DERIVATIVES.' },
      { code: "  sin: u => bin('*', num(-1), call('cos', u)),", meaning: '∫sin u = −cos u, because (cos u)′ = −sin u.' },
      { code: "  cos: u => call('sin', u),", meaning: '∫cos u = sin u.' },
      { code: "  exp: u => call('exp', u),", meaning: 'eᵘ is its own antiderivative.' },
      { code: "  tan: u => bin('*', num(-1), call('ln', call('abs', call('cos', u)))),", meaning: '∫tan u = −ln|cos u|. (Differentiate: −(1/cos u)(−sin u) = tan u.)' },
      { code: "  ln: u => bin('-', bin('*', u, call('ln', u)), u),", meaning: '∫ln u = u ln u − u: you checked this one in the first step of the module.' },
      { code: "  sqrt: u => bin('/', bin('*', num(2), bin('^', u, num(1.5))), num(3)),", meaning: '√u = u^(1/2) integrates to u^(3/2)/(3/2) = 2u^1.5/3.' },
      { code: 'function antiOuter(node, v) {', meaning: 'If the tree is "outer function of an inside", return the inside and the antiderivative of the outer function, evaluated at the inside. Otherwise null.' },
      { code: "  if (node.op === '^' && !hasVariable(node.right, v)) {", meaning: 'A power with a fixed exponent: the outer function is uⁿ, the inside is the base.' },
      { code: "    if (node.right.type === 'number' && node.right.value === -1) return { inner: node.left, anti: call('ln', call('abs', node.left)) }", meaning: 'u⁻¹ gives ln|u|.' },
      { code: "    const n1 = bin('+', node.right, num(1))", meaning: 'The new power n + 1, as a tree: the exponent may be a name such as a.' },
      { code: "    return { inner: node.left, anti: bin('/', bin('^', node.left, n1), n1) }", meaning: 'uⁿ gives u^(n+1)/(n + 1).' },
      { code: "  if (node.type === 'call' && INTEGRALS[node.name]) return { inner: node.arg, anti: INTEGRALS[node.name](node.arg) }", meaning: 'A function in the table: the inside is its argument.' },
      { code: '  return null', meaning: 'Anything else has no known outer antiderivative.' },
      { code: 'function constantValue(node, v) {', meaning: 'If a tree has the same value at every point we try, return that value; otherwise null. Used to ask "is this derivative a constant?".' },
      { code: '  const values = [0.3, 0.7, 1.3, 1.9].map(x => {', meaning: 'Evaluate at four points…' },
      { code: '    const scope = {}', meaning: 'A fresh scope for each point…' },
      { code: '    scope[v] = x', meaning: '…with the variable set to it.' },
      { code: '    return evaluate(node, scope)', meaning: '…straight from the tree, with the variable set.' },
      { code: '  return values.every(y => Math.abs(y - values[0]) < 1e-9) ? values[0] : null', meaning: 'All equal to the first: a constant. A NaN never passes the comparison, so it gives null.' },
      { code: "  if (node.op === '/') return integ(bin('*', node.left, bin('^', node.right, num(-1))), v)", meaning: 'A variable denominator: rewrite a/u as a · u⁻¹ and integrate that. Now 1/(2x + 1) is a power of a linear inside.' },
      { code: '  const outer = antiOuter(node, v)', meaning: 'Is the tree an outer function of an inside?' },
      { code: '  const slope = outer && constantValue(diff(outer.inner, v), v)', meaning: 'If so, is the inside linear? Its derivative must be a constant a.' },
      { code: "  if (slope) return bin('/', outer.anti, num(slope))", meaning: 'Then the answer is F(inside) / a. (For a plain x the slope is 1.)' },
    ],
    tryIt: ['integrate("cos(3x)", "x")', 'integrate("exp(-x)", "x")', 'integrate("(2x + 1)^3", "x")', 'integrate("1 / (2x + 1)", "x")', 'integrate("ln(x)", "x")', 'integrate("sin(x^2)", "x")'],
    checks: [
      { call: at('cos(3x)', 'Math.PI / 6'), expect: 1 / 3, tolerance: 1e-9, message: '∫cos 3x = sin(3x)/3, which is 1/3 at π/6.' },
      { call: at('1 / (2x + 1)', 1), expect: Math.log(3) / 2, tolerance: 1e-9, message: '∫1/(2x + 1) = ln|2x + 1|/2: ln 3 / 2 at 1.' },
      { call: back('exp(-x) + sin(x) + sqrt(4x)'), expect: true, message: 'Each term uses the table, divided by its inside\'s slope.' },
    ],
    quiz: [
      { q: 'Why does integrate("sin(x^2)", "x") fail?', options: ['The inside x² is not linear: its derivative 2x is not constant', 'sin is not in the table', 'x² cannot be parsed', 'It doesn\'t fail'], answer: 0, why: 'In fact sin(x²) has no antiderivative made of elementary functions at all.' },
      { q: 'What is ∫ e^(5x) dx?', options: ['e^(5x)/5 + C', '5e^(5x) + C', 'e^(5x) + C', 'e^(6x)/6 + C'], answer: 0, why: 'Divide by the inside\'s slope 5.' },
    ],
  },
  {
    id: 'gr-substitution', module: M, title: 'Substitution: the chain rule backwards', minutes: 15,
    objective: 'Integrate f(g(x)) · g′(x) by spotting the inside and its derivative.',
    why: { title: 'The most used trick in integration', story: 'The chain rule turns f(g(x)) into f′(g(x)) · g′(x). So whenever an integrand looks like "a function of an inside, times the inside\'s derivative", it came from the chain rule, and it integrates to F(inside). In a book this is written u = g(x), du = g′(x)dx, which is Leibniz\'s notation doing the bookkeeping for us.' },
    math: [
      '$\\int f(g(x))\\,g\'(x)\\,dx = F(g(x)) + C$, where F′ = f.',
      'Example: x · e^(x²). The inside x² has derivative 2x. The other factor x is ½ · 2x, a constant times the inside\'s derivative. So the integral is ½ e^(x²).',
      'The test: for a product f · g, find an outer function in f, divide g by the inside\'s derivative, and see if the ratio is a constant c (with constantValue). If it is, the answer is c · F(inside). Try both orders of the product.',
      'Quotients become products first, a/u = a · u⁻¹, so cos x / sin x = cos x · (sin x)⁻¹ gives ln|sin x|.',
    ],
    notation: [{ tex: t`\int f(g(x))\,g'(x)\,dx = \int f(u)\,du \quad \text{with } u = g(x)`, say: 'Substituting u for the inside turns the integral into one in u.' }],
    predict: { question: 'Integrate 2x/(x² + 1) and x cos(x²) by substitution.', answer: 'ln|x² + 1| and ½ sin(x²).' },
    code: [{ replace: 'integ', code: integ(MONOMIAL, LINEAR, TABLE, SUBSTITUTION) }],
    explain: [
      { code: "  if (node.op === '*') {", meaning: 'A product whose factors both contain x (the constant cases were caught earlier).' },
      { code: '    for (const [f, g] of [[node.left, node.right], [node.right, node.left]]) {', meaning: 'Try each factor as the "function of an inside", f, with the other factor g as the hoped-for derivative.' },
      { code: '      const sub = antiOuter(f, v)', meaning: 'Read f as outer(inside), if we can.' },
      { code: "      const c = sub && constantValue(bin('/', g, diff(sub.inner, v)), v)", meaning: 'Is g a constant multiple of the inside\'s derivative? Divide and test for a constant.' },
      { code: "      if (c) return bin('*', num(c), sub.anti)", meaning: 'Yes: the integral is c · F(inside).' },
    ],
    tryIt: ['integrate("x exp(x^2)", "x")', 'integrate("2x / (x^2 + 1)", "x")', 'integrate("cos(x) / sin(x)", "x")', 'integrate("sin(x)^2 cos(x)", "x")', 'integrate("x^2 (x^3 + 1)^4", "x")', 'integrate("exp(x) sin(x)", "x")'],
    checks: [
      { call: back('x exp(x^2)'), expect: true, message: 'x e^(x²) = ½ · (2x) · e^(x²): the answer ½e^(x²) must differentiate back.' },
      { call: at('2x / (x^2 + 1)', 1), expect: Math.log(2), tolerance: 1e-9, message: '∫2x/(x² + 1) = ln|x² + 1|: ln 2 at 1.' },
      { call: at('cos(x) / sin(x)', 'Math.PI / 6'), expect: Math.log(0.5), tolerance: 1e-9, message: '∫cot x = ln|sin x|: ln ½ at π/6.' },
    ],
    quiz: [
      { q: 'For ∫ x² (x³ + 1)⁴ dx, what is the inside u, and what constant c appears?', options: ['u = x³ + 1, c = 1/3', 'u = x², c = 2', 'u = x³ + 1, c = 3', 'u = (x³ + 1)⁴, c = 1'], answer: 0, why: 'u′ = 3x², and x² = ⅓ · 3x². Answer: (x³ + 1)⁵/15.' },
      { q: 'Why can\'t substitution do ∫ x sin x dx?', options: ['x is not a constant times the derivative of any inside of sin x (that inside is x, whose derivative is 1)', 'sin is not in the table', 'Products never work', 'It can'], answer: 0, why: 'The ratio x/1 is not constant. That integral needs parts, the next step.' },
    ],
    proof: { title: 'Why substitution works', claim: 'If F′ = f, then F(g(x)) is an antiderivative of f(g(x)) · g′(x).', steps: ['Differentiate F(g(x)) with the chain rule: F′(g(x)) · g′(x).', 'F′ = f, so this is f(g(x)) · g′(x), the integrand.', 'Constants slip through: if the integrand is c · f(g(x)) g′(x), the antiderivative is c · F(g(x)). That c is what constantValue finds.'] },
  },
  {
    id: 'gr-by-parts', module: M, title: 'Integration by parts: the product rule backwards', minutes: 15,
    objective: 'Integrate products like x sin x, x² eˣ and x ln x with ∫u dv = uv − ∫v du.',
    why: { title: 'Trading one integral for an easier one', story: 'The product rule says (uv)′ = u′v + uv′. Integrate both sides and rearrange: ∫u v′ = uv − ∫u′ v. That swaps the integral we can\'t do for one where u has been differentiated. If u is a power of x, differentiating lowers the power, and after a few rounds it is gone. Brook Taylor used this in 1715.' },
    math: [
      '$\\int u\\,dv = uv - \\int v\\,du$. Choose u to get simpler when differentiated, and dv to be something you can integrate.',
      'x sin x: u = x, dv = sin x dx, so v = −cos x. Then ∫x sin x = −x cos x − ∫(−cos x) = −x cos x + sin x.',
      'x ln x: here ln is the one to differentiate (it becomes 1/x), so u = ln x, dv = x, v = x²/2. Then ∫ = (x²/2) ln x − ∫ x/2 = (x²/2) ln x − x²/4.',
      'The rule we use: u is ln if one factor is ln; otherwise u is the factor with no function in it (a polynomial). If neither factor fits, as in eˣ sin x, we give up. That one needs a trick: do parts twice and solve for the integral.',
    ],
    notation: [{ tex: t`\int u\,dv = uv - \int v\,du`, say: 'The integral of u d v is u v minus the integral of v d u.' }],
    predict: { question: 'Integrate x eˣ by parts. Which factor is u?', answer: 'u = x, dv = eˣ, v = eˣ: x eˣ − ∫eˣ = x eˣ − eˣ.' },
    code: [
      { append: `function hasCall(node) {
  if (node.type === 'call') return true
  if (node.type !== 'binary') return false
  return hasCall(node.left) || hasCall(node.right)
}

function byParts(node, v) {
  const isLn = n => n.type === 'call' && n.name === 'ln'
  const u = isLn(node.right) || hasCall(node.left) ? node.right : node.left
  const dv = u === node.left ? node.right : node.left
  if (hasCall(u) && !isLn(u)) throw new Error('I don\\'t know how to integrate ' + toText(node) + ' yet')
  const V = integ(dv, v)
  return bin('-', bin('*', u, V), integ(simplify(bin('*', diff(u, v), V)), v))
}` },
      { replace: 'integ', code: integ(MONOMIAL, LINEAR, TABLE, SUBSTITUTION, PARTS) },
    ],
    explain: [
      { code: 'function hasCall(node) {', meaning: 'Does the tree contain any function call, such as sin or exp? Polynomials don\'t.' },
      { code: "  if (node.type === 'call') return true", meaning: 'A call: yes.' },
      { code: "  if (node.type !== 'binary') return false", meaning: 'A number or a name: no.' },
      { code: '  return hasCall(node.left) || hasCall(node.right)', meaning: 'A binary node: if either side has one.' },
      { code: 'function byParts(node, v) {', meaning: 'Integrate a product u · dv by parts.' },
      { code: "  const isLn = n => n.type === 'call' && n.name === 'ln'", meaning: 'A small test: is this node ln(…)?' },
      { code: '  const u = isLn(node.right) || hasCall(node.left) ? node.right : node.left', meaning: 'Choose u: the right factor if it is ln, or if the left one has a function in it; otherwise the left factor.' },
      { code: '  const dv = u === node.left ? node.right : node.left', meaning: 'dv is the other factor.' },
      { code: '  if (hasCall(u) && !isLn(u)) throw new Error(\'I don\\\'t know how to integrate \' + toText(node) + \' yet\')', meaning: 'Both factors contain functions (like eˣ sin x): differentiating u would not simplify it, and we could go round forever. Give up honestly.' },
      { code: '  const V = integ(dv, v)', meaning: 'v = ∫dv.' },
      { code: "  return bin('-', bin('*', u, V), integ(simplify(bin('*', diff(u, v), V)), v))", meaning: 'uv − ∫v du. The new integral has u differentiated; integ calls byParts again if needed, each time with a lower power.' },
      { code: "  if (node.op === '*') return byParts(node, v)", meaning: 'A product that substitution could not do: try parts.' },
    ],
    tryIt: ['integrate("x sin(x)", "x")', 'integrate("x^2 exp(x)", "x")', 'integrate("x ln(x)", "x")', 'integrate("(x + 1) cos(x)", "x")', 'integrate("exp(x) sin(x)", "x")'],
    checks: [
      { call: at('x sin(x)', 'Math.PI'), expect: Math.PI, tolerance: 1e-9, message: '∫x sin x = sin x − x cos x, which is π at π.' },
      { call: back('x^2 exp(x)'), expect: true, message: 'Parts twice: x²eˣ − 2xeˣ + 2eˣ must differentiate back to x²eˣ.' },
      { call: at('x ln(x)', 'Math.E'), expect: Math.E ** 2 / 4, tolerance: 1e-9, message: '(x²/2) ln x − x²/4 at e is e²/2 − e²/4 = e²/4.' },
    ],
    quiz: [
      { q: 'For ∫ x eˣ dx, why is u = x, not u = eˣ?', options: ['Differentiating x makes it 1, simpler; differentiating eˣ changes nothing and integrating x makes it bigger', 'Alphabetical order', 'eˣ can\'t be integrated', 'Either works the same'], answer: 0, why: 'With u = eˣ, ∫v du = ∫(x²/2)eˣ: worse.' },
      { q: 'How many rounds of parts does ∫ x³ eˣ need?', options: ['3: each round lowers the power by one', '1', '2', 'It never ends'], answer: 0, why: 'x³ → 3x² → 6x → 6, then ∫6eˣ is in the table.' },
    ],
    proof: { title: 'Where integration by parts comes from', claim: '$\\int u v\' = uv - \\int u\' v$.', steps: ['The product rule: (uv)′ = u′v + uv′.', 'Integrate both sides: uv = ∫u′v + ∫uv′ (up to a constant).', 'Rearrange: ∫uv′ = uv − ∫u′v. With dv = v′ dx and du = u′ dx, that is ∫u dv = uv − ∫v du.'] },
  },
  {
    id: 'gr-definite', module: M, title: 'Exact areas: F(b) − F(a)', minutes: 12,
    objective: 'Compute definite integrals exactly with the fundamental theorem, and compare with Simpson\'s rule.',
    why: { title: 'Areas without strips', story: 'Module 9 approximated ∫₀³ x² with hundreds of strips. Now the calculator can find x³/3, and the fundamental theorem gives the area as F(3) − F(0) = 9 exactly. The constant C cancels in the subtraction, which is why we never needed it.' },
    math: [
      '$\\int_a^b f(x)\\,dx = F(b) - F(a)$, written $\\big[F(x)\\big]_a^b$. Any antiderivative works: (F + C)(b) − (F + C)(a) = F(b) − F(a).',
      'Simpson\'s rule with 1000 strips agrees with the exact answer to about 12 digits on smooth functions. When they disagree, one of them has a bug, which makes each a check on the other.',
      'Exact antiderivatives don\'t always exist: e^(−x²), sin(x²) and sin(x)/x have none made of elementary functions (Liouville proved this kind of result in the 1830s). For those, numerical methods are the only way, and that is why Module 9 came first.',
    ],
    notation: [{ tex: t`\int_a^b f(x)\,dx = \Big[F(x)\Big]_a^b = F(b) - F(a)`, say: 'The integral from a to b is F at b minus F at a.' }],
    predict: { question: 'What are ∫₀^π sin x dx and ∫₁^e (1/x) dx?', answer: '[−cos x]₀^π = 1 + 1 = 2, and [ln x]₁^e = 1 − 0 = 1.' },
    code: [{ append: `function definite(text, v, a, b) {
  const F = integrate(text, v)
  const at = x => {
    const scope = {}
    scope[v] = x
    return calculate(F, scope)
  }
  return at(b) - at(a)
}` }],
    explain: [
      { code: 'function definite(text, v, a, b) {', meaning: 'The exact definite integral of a formula from a to b.' },
      { code: '  const F = integrate(text, v)', meaning: 'An antiderivative, as text.' },
      { code: '  const at = x => {', meaning: 'A small helper: F evaluated at a number.' },
      { code: '    const scope = {}', meaning: 'A scope…' },
      { code: '    scope[v] = x', meaning: '…with the variable set to x.' },
      { code: '    return calculate(F, scope)', meaning: 'Evaluate the antiderivative\'s text with the variable set.' },
      { code: '  return at(b) - at(a)', meaning: 'The fundamental theorem: F(b) − F(a).' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = makeFunction('x sin(x)', 'x')
drawRiemann(ctx, view, f, 0, Math.PI, 24, 0.5, colors.curves[1])
plotFunction(ctx, view, f, colors.curves[0])`,
    tryIt: ['definite("x^2", "x", 0, 3)', 'definite("sin(x)", "x", 0, Math.PI)', 'definite("x sin(x)", "x", 0, Math.PI)', 'simpson(makeFunction("x sin(x)", "x"), 0, Math.PI, 1000)', 'definite("1 / x", "x", 1, Math.E)', 'definite("exp(-x^2)", "x", 0, 1)'],
    checks: [
      { call: 'definite("x^2", "x", 0, 3)', expect: 9, tolerance: 1e-9, message: '[x³/3]₀³ = 9.' },
      { call: 'definite("x sin(x)", "x", 0, Math.PI)', expect: Math.PI, tolerance: 1e-9, message: '[sin x − x cos x]₀^π = π.' },
      { call: 'definite("2x / (x^2 + 1)", "x", 0, 1) - simpson(makeFunction("2x / (x^2 + 1)", "x"), 0, 1, 1000)', expect: 0, tolerance: 1e-9, message: 'The exact answer ln 2 and Simpson\'s rule must agree.' },
    ],
    quiz: [
      { q: 'Why can we ignore + C in a definite integral?', options: ['It appears in F(b) and F(a) and cancels', 'C is always 0', 'Definite integrals have no antiderivative', 'Simpson\'s rule removes it'], answer: 0, why: '(F(b) + C) − (F(a) + C) = F(b) − F(a).' },
      { q: 'How should you find ∫₀¹ e^(−x²) dx?', options: ['Numerically, with Simpson\'s rule: it has no elementary antiderivative', 'With substitution u = x²', 'By parts', 'With the table'], answer: 0, why: 'Liouville-type results show no elementary F exists; the number is about 0.7468.' },
    ],
    explainBack: { prompt: 'Explain how integrate("x exp(x^2)", "x") finds its answer, which rules it tries in order, and how you would check the answer is right.', model: 'integrate parses the text, simplifies it and calls integ. integ first asks monomial whether the tree is c · xⁿ: it is not, because exp is a function. It is not a sum, and both factors contain x, so the constant-multiple rules don\'t apply. It is not a quotient. antiOuter does not recognise the whole product as outer(inside). So it tries substitution: for the factor exp(x²), antiOuter gives the inside x² and the antiderivative e^(x²); dividing the other factor x by the inside\'s derivative 2x gives ½ at every test point, so constantValue returns 0.5 and the answer is 0.5 · exp(x²). If substitution had failed, byParts would try ∫u dv = uv − ∫v du with u the polynomial factor. To check, isAntiderivative differentiates the answer exactly with derive and compares it with x e^(x²) at five points; definite can also be compared with Simpson\'s rule.' },
  },
]
