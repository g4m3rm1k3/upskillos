// Module 37: extras on the entry line. The last features of the app's other maths tools, rebuilt in the
// learner's own engine: sums (the Sigma tool), exact fractions and number bases (the scientific
// calculator), and every root of a polynomial, complex ones included (the Polynomial Solver).
import { N_DERIV, ZEROS, D, SOLVE, commands } from './commands.js'
import { ANTI, TAYLOR, MATRIX, MULTI, ODE } from './more-commands.js'

const t = String.raw
const M = 'Extras on the entry line: sums, fractions, bases and complex roots'

const BEFORE = [N_DERIV, ZEROS, D, SOLVE, ANTI, TAYLOR, MATRIX, MULTI, ODE]
const SUM = `  sum: (args, memory) => sumOf(makeFunction(args[0], args[1], memory), calculate(args[2], memory), calculate(args[3], memory)),`
const FRAC = `  frac: (args, memory) => toFraction(calculate(args[0], memory)).join('/'),`
const BASE = `  base: (args, memory) => toBase(calculate(args[0], memory), calculate(args[1], memory)),`
const CROOTS = `  croots: (args, memory) => polyRoots(taylorCoefficients(args[0], args[1], 0, calculate(args[2], memory)).reverse()).map(z => ctext(z.map(v => Math.round(v * 1e9) / 1e9))),`

/** Every command once Module 37 is done: later modules add theirs after these. */
export const COMMANDS_37 = () => [...BEFORE, SUM, FRAC, BASE, CROOTS]

export const extras = [
  {
    id: 'gr-x-sum', module: M, title: 'sum: adding a formula over a range', minutes: 12,
    objective: 'Add a sum command: Σ of a formula as k runs from one whole number to another.',
    why: { title: 'The Sigma tool, rebuilt', story: 'The app has a Sigma tool for sums such as 1² + 2² + … + 10². Your calculator can already make a function from text, so a sum is a loop that calls it at k = a, a + 1, …, b and adds.' },
    recall: [
      { q: 'How does a new command reach the Calculator page?', a: 'One entry in COMMANDS: readCommand finds the name before the bracket, splitArgs splits the arguments, and the entry turns text into inputs for a function built earlier.' },
      { q: 'What does makeFunction(text, variable, memory) return?', a: 'A JavaScript function of one variable that evaluates the parsed text, with the memory\'s names available.' },
      { q: 'What is the sum of the first n whole numbers, and of the first n squares?', a: 'n(n + 1)/2 and n(n + 1)(2n + 1)/6.' },
      { q: 'From Module 16: what does partialSums(a, n) return?', a: 'The list of running totals a(1), a(1) + a(2), … up to n terms.' },
    ],
    math: [
      '$\\sum_{k=a}^{b} f(k) = f(a) + f(a+1) + \\cdots + f(b)$: one term for each whole number from a to b.',
      'sum(k^2, k, 1, 10) is 385, which matches $\\tfrac{10 \\cdot 11 \\cdot 21}{6}$. The variable can be any name: it is the one given as the second input.',
      'Sums over thousands of terms are fine; for an infinite series, use a large b and watch whether the answer settles (Module 16).',
    ],
    notation: [{ tex: t`\sum_{k=a}^{b} f(k)`, say: 'Add f(k) for every whole number k from a to b.' }],
    predict: { question: 'What do sum(k, k, 1, 100) and sum(1/2^k, k, 1, 20) give?', answer: '5050 (Gauss), and just under 1: 1 − 1/2²⁰.' },
    code: [
      { append: `function sumOf(f, a, b) {
  let total = 0
  for (let k = a; k <= b; k = k + 1) total = total + f(k)
  return total
}` },
      { replace: 'COMMANDS', code: commands(...BEFORE, SUM) },
    ],
    explain: [
      { code: 'function sumOf(f, a, b) {', meaning: 'Add f(k) for k = a, a + 1, …, b.' },
      { code: '  let total = 0', meaning: 'The running total.' },
      { code: '  for (let k = a; k <= b; k = k + 1) total = total + f(k)', meaning: 'Each whole number from a to b, adding its term.' },
      { code: '  return total', meaning: 'The sum.' },
      { code: SUM.trim(), meaning: 'The command: make a function of the named variable from the first input, read the two limits, and add.' },
    ],
    tryIt: ['run("sum(k^2, k, 1, 10)", {})', 'run("sum(k, k, 1, 100)", {})', 'run("sum(1/2^k, k, 1, 20)", {})'],
    checks: [
      { call: 'sumOf(k => k * k, 1, 10)', expect: 385, message: 'Add f(k) for every whole k from a to b, both ends included.' },
      { call: 'run("sum(k, k, 1, 100)", {})', expect: 5050, message: 'Add the sum command to COMMANDS.' },
      { call: 'run("sum(1/n, n, 1, 4)", {})', expect: 25 / 12, tolerance: 1e-12, message: 'The variable is whatever name the second input gives.' },
    ],
    quiz: [
      { q: 'What does sum(2, k, 1, 5) give?', options: ['10', '2', '5', '15'], answer: 0, why: 'Five terms, each 2.' },
      { q: 'sum(k, k, 5, 3) has how many terms?', options: ['None: the answer is 0', 'Three', 'Two', 'It is an error'], answer: 0, why: 'The loop never runs when a > b, leaving the total at 0.' },
    ],
  },
  {
    id: 'gr-x-frac', module: M, title: 'frac: exact fractions from decimals', minutes: 16,
    objective: 'Turn a decimal answer such as 0.416666… back into the fraction 5/12, with continued fractions.',
    why: { title: 'Exact answers', story: 'A scientific calculator shows 1/3 + 1/4 as 0.583333…, but a person wants 7/12. Continued fractions recover the fraction: repeatedly take the whole part and flip what is left. Each stage gives a better fraction, and the first one that matches the number to ten digits is the answer.' },
    math: [
      'Write x = a₀ + 1/(a₁ + 1/(a₂ + …)) by taking whole parts: $a_0 = \\lfloor x \\rfloor$, then repeat on $1/(x - a_0)$.',
      'The fractions $p/q$ built from the a\'s (the **convergents**) follow $p_n = a_n p_{n-1} + p_{n-2}$ and $q_n = a_n q_{n-1} + q_{n-2}$, starting from $p = 0, 1$ and $q = 1, 0$.',
      'For 0.75: a = 0, 1, 3 gives 0/1, 1/1, 3/4. For π the convergents are 3, 22/7, 333/106, 355/113, …: famous approximations, each the best possible for its size.',
    ],
    predict: { question: 'What does frac(1/3 + 1/4) give?', answer: '7/12.' },
    code: [
      { append: `function toFraction(x) {
  let p0 = 0
  let p1 = 1
  let q0 = 1
  let q1 = 0
  let rest = x
  for (let i = 0; i < 30; i = i + 1) {
    const a = Math.floor(rest)
    const p = a * p1 + p0
    const q = a * q1 + q0
    p0 = p1
    p1 = p
    q0 = q1
    q1 = q
    if (Math.abs(x - p / q) < 1e-10 * Math.max(1, Math.abs(x))) break
    rest = 1 / (rest - a)
  }
  return [p1, q1]
}` },
      { replace: 'COMMANDS', code: commands(...BEFORE, SUM, FRAC) },
    ],
    explain: [
      { code: 'function toFraction(x) {', meaning: 'The simplest fraction equal to x (to ten significant digits), as [top, bottom].' },
      { code: '  let p0 = 0', meaning: 'Two earlier tops of the convergents, starting values 0 and 1…' },
      { code: '  let p1 = 1', meaning: '…' },
      { code: '  let q0 = 1', meaning: 'Two earlier bottoms, starting values 1 and 0.' },
      { code: '  let q1 = 0', meaning: '…' },
      { code: '  let rest = x', meaning: 'What is left to expand.' },
      { code: '  for (let i = 0; i < 30; i = i + 1) {', meaning: 'At most 30 stages: enough for any number a computer stores.' },
      { code: '    const a = Math.floor(rest)', meaning: 'The next whole part.' },
      { code: '    const p = a * p1 + p0', meaning: 'The next top: a times the last top plus the one before.' },
      { code: '    const q = a * q1 + q0', meaning: 'The next bottom, the same way.' },
      { code: '    p0 = p1', meaning: 'Shift the tops along…' },
      { code: '    p1 = p', meaning: '…keeping the newest.' },
      { code: '    q0 = q1', meaning: 'Shift the bottoms along…' },
      { code: '    q1 = q', meaning: '…keeping the newest.' },
      { code: '    if (Math.abs(x - p / q) < 1e-10 * Math.max(1, Math.abs(x))) break', meaning: 'Close enough to x: stop at this fraction.' },
      { code: '    rest = 1 / (rest - a)', meaning: 'Flip the leftover part and continue.' },
      { code: '  return [p1, q1]', meaning: 'The fraction found.' },
      { code: FRAC.trim(), meaning: 'The command: work out the input, then write the fraction as "top/bottom".' },
    ],
    tryIt: ['toFraction(0.75)', 'run("frac(1/3 + 1/4)", {})', 'toFraction(Math.PI)', 'run("frac(-2.5)", {})'],
    checks: [
      { call: 'toFraction(0.75)', expect: [3, 4], message: '0.75 = 0 + 1/(1 + 1/3): convergents 0/1, 1/1, 3/4.' },
      { call: 'toFraction(-2.5)', expect: [-5, 2], message: 'Math.floor(−2.5) = −3, then 1/0.5 = 2: −3 + 1/2 = −5/2.' },
      { call: 'run("frac(1/3 + 1/4)", {})', expect: '7/12', message: 'Add the frac command, returning "top/bottom".' },
    ],
    quiz: [
      { q: 'Which fraction does frac give for 0.333333333333?', options: ['1/3', '333333333333/1000000000000', '3/10', 'It cannot tell'], answer: 0, why: '1/3 matches it to ten digits, and it comes first.' },
      { q: 'Why is 355/113 a famous approximation of π?', options: ['It is a convergent: no fraction with a smaller bottom is closer', 'It is exact', 'It is 22/7 simplified', 'Archimedes chose it'], answer: 0, why: 'Convergents are best approximations.' },
    ],
  },
  {
    id: 'gr-x-base', module: M, title: 'base: numbers in binary, hex and other bases', minutes: 12,
    objective: 'Write a whole number in any base from 2 to 36, by repeated division.',
    why: { title: 'How computers count', story: 'Inside every computer, numbers are binary: base 2, digits 0 and 1. Programmers write colours and memory addresses in hexadecimal, base 16, using A to F for ten to fifteen. Converting is repeated division: each remainder is the next digit, from the right.' },
    math: [
      'In base b, the digits of n come from dividing by b again and again: the remainder is the last digit, and the quotient holds the rest. $13 = 6 \\times 2 + 1$, $6 = 3 \\times 2 + 0$, $3 = 1 \\times 2 + 1$, $1 = 0 \\times 2 + 1$, so 13 is 1101 in binary.',
      'Digits above 9 are letters: A = 10, …, Z = 35, which allows bases up to 36.',
      'Reading back: 1101₂ = 1·8 + 1·4 + 0·2 + 1·1 = 13. Each place is worth b times the one to its right.',
    ],
    predict: { question: 'What are 10 in binary and 255 in hexadecimal?', answer: '1010 and FF.' },
    code: [
      { append: `function toBase(n, b) {
  const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let m = Math.abs(Math.trunc(n))
  let text = ''
  do {
    text = digits[m % b] + text
    m = Math.floor(m / b)
  } while (m > 0)
  return (n < 0 ? '-' : '') + text
}` },
      { replace: 'COMMANDS', code: commands(...BEFORE, SUM, FRAC, BASE) },
    ],
    explain: [
      { code: 'function toBase(n, b) {', meaning: 'The whole number n written in base b, as text.' },
      { code: '  const digits = \'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ\'', meaning: 'The digit for each value 0 to 35.' },
      { code: '  let m = Math.abs(Math.trunc(n))', meaning: 'Work with the size of the whole part; the sign is added at the end.' },
      { code: '  let text = \'\'', meaning: 'The digits found so far.' },
      { code: '  do {', meaning: 'At least once, so 0 gives "0".' },
      { code: '    text = digits[m % b] + text', meaning: 'The remainder is the next digit, added on the left.' },
      { code: '    m = Math.floor(m / b)', meaning: 'Carry on with the quotient.' },
      { code: '  } while (m > 0)', meaning: 'Until nothing is left.' },
      { code: '  return (n < 0 ? \'-\' : \'\') + text', meaning: 'Put the minus sign back for a negative number.' },
      { code: BASE.trim(), meaning: 'The command: work out both inputs, then convert.' },
    ],
    tryIt: ['toBase(13, 2)', 'run("base(255, 16)", {})', 'run("base(2^10, 2)", {})', 'toBase(-7, 2)'],
    checks: [
      { call: 'toBase(13, 2)', expect: '1101', message: 'Repeated division by 2, reading the remainders from the last to the first.' },
      { call: 'toBase(0, 2)', expect: '0', message: 'Zero should still give one digit.' },
      { call: 'run("base(255, 16)", {})', expect: 'FF', message: 'Add the base command.' },
      { call: 'toBase(-7, 2)', expect: '-111', message: 'Keep the minus sign.' },
    ],
    quiz: [
      { q: 'What is 1111 in binary, in ordinary numbers?', options: ['15', '1111', '8', '16'], answer: 0, why: '8 + 4 + 2 + 1.' },
      { q: 'Why does hexadecimal suit computers?', options: ['Each hex digit is exactly four binary digits', 'It has more digits', 'It is shorter to type', 'Computers count in 16s'], answer: 0, why: '16 = 2⁴, so conversion is by groups of four bits.' },
    ],
  },
  {
    id: 'gr-x-cdiv', module: M, title: 'Dividing complex numbers', minutes: 10,
    objective: 'Divide one complex number by another, by multiplying top and bottom by the conjugate.',
    why: { title: 'The missing operation', story: 'complex.js multiplies complex numbers but cannot divide them yet, and the polynomial root finder in the next step needs division. The trick: multiplying a complex number by its conjugate gives a real number, so the bottom becomes real.' },
    math: [
      'The **conjugate** of $w = c + di$ is $\\bar w = c - di$, and $w\\bar w = c^2 + d^2$, a real number.',
      'So $\\dfrac{z}{w} = \\dfrac{z\\bar w}{w\\bar w} = \\dfrac{(a + bi)(c - di)}{c^2 + d^2} = \\dfrac{(ac + bd) + (bc - ad)i}{c^2 + d^2}$.',
      'Dividing by 0 + 0i is impossible, as with ordinary numbers.',
    ],
    notation: [{ tex: t`\frac{a + bi}{c + di} = \frac{(ac + bd) + (bc - ad)i}{c^2 + d^2}`, say: 'Complex division: multiply top and bottom by the conjugate.' }],
    predict: { question: 'What is 1/i?', answer: '−i: multiply top and bottom by −i, giving −i/1.' },
    code: [{ append: `function cdiv(z, w) {
  const size = w[0] * w[0] + w[1] * w[1]
  return [(z[0] * w[0] + z[1] * w[1]) / size, (z[1] * w[0] - z[0] * w[1]) / size]
}` }],
    explain: [
      { code: 'function cdiv(z, w) {', meaning: 'z ÷ w for complex numbers stored as [real, imaginary].' },
      { code: '  const size = w[0] * w[0] + w[1] * w[1]', meaning: 'w times its conjugate: c² + d².' },
      { code: '  return [(z[0] * w[0] + z[1] * w[1]) / size, (z[1] * w[0] - z[0] * w[1]) / size]', meaning: 'z times the conjugate of w, divided by that real number.' },
    ],
    tryIt: ['cdiv([1, 0], [0, 1])', 'cdiv([3, 4], [1, 2])', 'cmul(cdiv([3, 4], [1, 2]), [1, 2])'],
    checks: [
      { call: 'cdiv([1, 0], [0, 1])', expect: [0, -1], tolerance: 1e-12, message: '1/i = −i.' },
      { call: 'cdiv([3, 4], [1, 2])', expect: [2.2, -0.4], tolerance: 1e-12, message: '(3 + 4i)(1 − 2i)/5 = (11 − 2i)/5.' },
      { call: 'cmul(cdiv([5, -2], [2, 3]), [2, 3])', expect: [5, -2], tolerance: 1e-12, message: 'Dividing then multiplying by w should give z back.' },
    ],
    quiz: [
      { q: 'What is the conjugate of 3 − 2i?', options: ['3 + 2i', '−3 + 2i', '−3 − 2i', '2 − 3i'], answer: 0, why: 'Flip the sign of the imaginary part.' },
      { q: 'Why multiply by the conjugate?', options: ['w times its conjugate is real, and dividing by a real number is easy', 'It doubles the answer', 'It removes the real part', 'Tradition'], answer: 0, why: '(c + di)(c − di) = c² + d².' },
    ],
  },
  {
    id: 'gr-x-poly-roots', module: M, title: 'Every root of a polynomial, complex ones too', minutes: 18,
    objective: 'Find all n roots of a degree-n polynomial at once with the Durand–Kerner method.',
    why: { title: 'The Polynomial Solver, rebuilt', story: 'zeros only finds real roots where the graph crosses the axis. x² + 1 never crosses, yet has roots ±i. The fundamental theorem of algebra says a degree-n polynomial always has exactly n complex roots. The Durand–Kerner method finds them all together: start with n guesses spread round a circle and let each one improve using the others.' },
    math: [
      'Make the polynomial monic (leading coefficient 1): $p(z) = (z - r_1)(z - r_2)\\cdots(z - r_n)$.',
      'If the guesses $z_j$ for the other roots were right, then $r_i = z_i - \\dfrac{p(z_i)}{\\prod_{j \\ne i}(z_i - z_j)}$. Use that as an update and repeat: it is Newton\'s method for all roots at once.',
      'Start the guesses on the unit circle at angles $2\\pi k/n + 0.4$ (the 0.4 avoids a lucky symmetry that can stall), then run a few hundred rounds. The value $p(z_i)$ is computed by Horner\'s rule: multiply by z, add the next coefficient.',
    ],
    predict: { question: 'What are the three roots of z³ − 1?', answer: '1 and −½ ± (√3/2)i: the cube roots of unity, equally spaced round the unit circle.' },
    code: [{ append: `function polyRoots(c) {
  const monic = c.map(a => a / c[0])
  const n = c.length - 1
  let z = Array.from({ length: n }, (_, k) => fromPolar(1, 2 * Math.PI * k / n + 0.4))
  for (let round = 0; round < 500; round = round + 1) {
    z = z.map((zi, i) => {
      const top = monic.reduce((total, a) => add(cmul(total, zi), [a, 0]), [0, 0])
      const bottom = z.reduce((product, zj, j) => (j === i ? product : cmul(product, add(zi, scale(-1, zj)))), [1, 0])
      return add(zi, scale(-1, cdiv(top, bottom)))
    })
  }
  return z
}` }],
    explain: [
      { code: 'function polyRoots(c) {', meaning: 'c holds the coefficients, highest power first: [1, 0, 0, −1] is z³ − 1.' },
      { code: '  const monic = c.map(a => a / c[0])', meaning: 'Divide by the leading coefficient so it becomes 1.' },
      { code: '  const n = c.length - 1', meaning: 'The degree: that many roots.' },
      { code: '  let z = Array.from({ length: n }, (_, k) => fromPolar(1, 2 * Math.PI * k / n + 0.4))', meaning: 'n starting guesses spread round the unit circle, turned a little off the axes.' },
      { code: '  for (let round = 0; round < 500; round = round + 1) {', meaning: 'Improve all the guesses, many times.' },
      { code: '    z = z.map((zi, i) => {', meaning: 'Each guess in turn.' },
      { code: '      const top = monic.reduce((total, a) => add(cmul(total, zi), [a, 0]), [0, 0])', meaning: 'p(zi) by Horner\'s rule: multiply by zi, add the next coefficient.' },
      { code: '      const bottom = z.reduce((product, zj, j) => (j === i ? product : cmul(product, add(zi, scale(-1, zj)))), [1, 0])', meaning: 'The product of (zi − zj) over all the other guesses.' },
      { code: '      return add(zi, scale(-1, cdiv(top, bottom)))', meaning: 'The Durand–Kerner update: zi − p(zi) / that product.' },
      { code: '  return z', meaning: 'All n roots, as [real, imaginary] pairs.' },
    ],
    tryIt: ['polyRoots([1, 0, 0, -1])', 'polyRoots([1, -3, 2])', 'polyRoots([1, 0, 1])', 'polyRoots([2, 0, 0, 0, 2])'],
    checks: [
      { call: 'polyRoots([1, -3, 2]).map(z => z[0]).sort((a, b) => a - b)', expect: [1, 2], tolerance: 1e-9, message: 'z² − 3z + 2 = (z − 1)(z − 2).' },
      { call: 'polyRoots([1, 0, 1]).map(z => z[1]).sort((a, b) => a - b)', expect: [-1, 1], tolerance: 1e-9, message: 'z² + 1 has roots ±i: real part 0, imaginary parts ±1.' },
      { call: 'polyRoots([2, 0, 0, -2]).map(z => Math.hypot(z[0], z[1]))', expect: [1, 1, 1], tolerance: 1e-9, message: 'Divide by the leading coefficient first: 2z³ − 2 has the cube roots of 1, all of size 1.' },
    ],
    quiz: [
      { q: 'How many complex roots does a degree-5 polynomial have (counting repeats)?', options: ['5', 'At most 5 real ones only', '1', 'It depends'], answer: 0, why: 'The fundamental theorem of algebra.' },
      { q: 'Why can zeros not find the roots of x² + 1?', options: ['Its graph never crosses the x-axis: the roots are complex', 'It is too slow', 'Bisection needs a cubic', 'They are too large'], answer: 0, why: 'zeros looks for sign changes on the real line.' },
    ],
  },
  {
    id: 'gr-x-croots', module: M, title: 'croots: every root on the Calculator page', minutes: 12,
    objective: 'Add a command that finds all the roots of a polynomial typed as a formula.',
    why: { title: 'From formula to coefficients', story: 'polyRoots needs a list of coefficients, but people type formulas such as x^3 − 1. The coefficients are the Taylor coefficients at 0, which taylorCoefficients already works out: the constant, then the x coefficient, and so on. Reverse them so the highest power comes first, and find the roots.' },
    math: [
      'For a polynomial of degree n, the Taylor coefficients about 0 are exactly its coefficients: $p(x) = c_0 + c_1x + \\cdots + c_nx^n$, with $c_k = p^{(k)}(0)/k!$.',
      'croots(x^3 - 1, x, 3) gives the three cube roots of 1. The third input is the degree, so the command knows how many coefficients to take.',
      'Results are rounded to 9 decimal places and written with ctext, such as "-0.5 + 0.866025404i".',
    ],
    predict: { question: 'What does croots(x^2 + 2x + 5, x, 2) give?', answer: '−1 ± 2i: the discriminant is 4 − 20 = −16.' },
    code: [{ replace: 'COMMANDS', code: commands(...BEFORE, SUM, FRAC, BASE, CROOTS) }],
    explain: [
      { code: CROOTS.trim(), meaning: 'Take the polynomial\'s coefficients from its Taylor coefficients at 0 (lowest power first), reverse them for polyRoots, and write each root as text after rounding away the last digits of noise.' },
    ],
    tryIt: ['run("croots(x^3 - 1, x, 3)", {})', 'run("croots(x^2 + 2x + 5, x, 2)", {})', 'run("croots(x^4 - 1, x, 4)", {})'],
    checks: [
      { call: 'run("croots(x^2 + 2x + 5, x, 2)", {}).sort()', expect: ['-1 + 2i', '-1 - 2i'], message: 'Add the croots command: x² + 2x + 5 has roots −1 ± 2i.' },
      { call: 'run("croots(x^2 - 5x + 6, x, 2)", {}).sort()', expect: ['2 + 0i', '3 + 0i'], message: 'Real roots come out with imaginary part 0.' },
    ],
    quiz: [
      { q: 'Why reverse the Taylor coefficients?', options: ['taylorCoefficients lists the constant first; polyRoots wants the highest power first', 'To find negative roots', 'To make them positive', 'It is not needed'], answer: 0, why: 'The two functions use opposite orders.' },
      { q: 'What happens with croots(x^2 - 1, x, 3)?', options: ['The leading coefficient is 0, so dividing by it fails', 'It gives three roots', 'It gives the same answer', 'It finds ±1 and 0'], answer: 0, why: 'The degree must be the true degree: the x³ coefficient is 0.' },
    ],
    explainBack: { prompt: 'Explain what happens, file by file, when the Calculator page runs croots(x^3 - 1, x, 3), and how each of this module\'s commands replaces one of the app\'s separate tools.', model: 'run in calculator.js passes the line to readCommand in commands.js, which finds croots in COMMANDS and splits the arguments. calculate reads the degree 3. taylorCoefficients in series.js evaluates the formula and its exact derivatives (derive in symbolic.js) at 0 and divides by k!, giving [−1, 0, 0, 1]; reversed it is [1, 0, 0, −1]. polyRoots makes it monic, spreads three guesses round the unit circle (fromPolar in complex.js), evaluates p by Horner\'s rule with cmul and divides with cdiv, repeating the Durand–Kerner update 500 times. Each root is rounded and written with ctext: 1 + 0i and −0.5 ± 0.866025404i. sum replaces the Sigma tool (a loop over makeFunction), frac and base replace the scientific calculator\'s fraction and base modes (continued fractions and repeated division), and croots replaces the Polynomial Solver, all with no library doing the maths.' },
  },
]
