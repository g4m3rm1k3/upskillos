// Module 44: recurrences and generating functions. Iterating a linear recurrence, its
// characteristic roots (polyRoots, Module 37) and closed form (solveSystem, Module 20) — Binet's
// formula for Fibonacci; Fibonacci by exact matrix squaring (matMul, Module 19; the same trick as
// powMod); divide-and-conquer recurrences; generating functions read with taylorCoefficients
// (Module 17) and multiplied as series to count change. New file: recurrences.js.
const t = String.raw
const M = 'Recurrences and generating functions'

const SPIRAL = `const a = linearRecurrence([1, 1], [1, 1], 9)
const unit = 7
let x = 330, y = 220, dir = 0
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, view.width, view.height)
ctx.lineWidth = 2
ctx.font = '14px sans-serif'
a.forEach((s, i) => {
  const size = s * unit
  const box = [[x, y - size], [x - size, y - size], [x - size, y], [x, y]][dir]
  ctx.strokeStyle = colors.curves[i % colors.curves.length]
  ctx.strokeRect(box[0], box[1], size, size)
  ctx.fillStyle = colors.text
  if (size > 18) ctx.fillText(String(s), box[0] + size / 2 - 6, box[1] + size / 2 + 5)
  if (dir === 0) { x = box[0]; y = box[1] }
  if (dir === 1) { x = box[0]; y = box[1] + size }
  if (dir === 2) { x = box[0] + size; y = box[1] + size }
  if (dir === 3) { x = box[0] + size; y = box[1] }
  dir = (dir + 1) % 4
})`

export const recurrences = [
  {
    id: 'gr-rc-iterate', module: M, title: 'Linear recurrences', minutes: 12,
    objective: 'Generate any sequence where each term is a fixed combination of the terms before it.',
    why: { title: 'Sequences that remember', story: 'Fibonacci adds the last two terms. A loan balance multiplies the last one by 1.05. Population models, algorithm running times and digital filters all follow the same pattern: the next term is a fixed weighted sum of the last few. One function generates them all.' },
    recall: [
      { q: 'What are the first ten Fibonacci numbers from F(0)?', a: '0, 1, 1, 2, 3, 5, 8, 13, 21, 34.' },
      { q: 'What does polyRoots([1, -3, 2]) give?', a: 'The roots of z² − 3z + 2: 1 and 2 (as [real, imaginary] pairs).' },
      { q: 'What does the characteristic equation of y″ − 3y′ + 2y = 0 look like?', a: 'r² − 3r + 2 = 0, roots 1 and 2, so y = Aeˣ + Be²ˣ.' },
    ],
    math: [
      'A **linear homogeneous recurrence** of order k: aₙ = c₁aₙ₋₁ + c₂aₙ₋₂ + … + cₖaₙ₋ₖ, with k starting values.',
      'Fibonacci: c = [1, 1], start [0, 1]. Doubling: c = [2], start [1] gives 1, 2, 4, 8, ….',
      'Squares of Fibonacci side lengths tile a spiral: each new square sits on the last two.',
    ],
    picture: SPIRAL,
    predict: { question: 'aₙ = aₙ₋₁ + 2aₙ₋₂ with a₀ = 0, a₁ = 1. What are the next four terms?', answer: '1, 3, 5, 11.' },
    project: { title: 'recurrences.js: sequences that remember', text: 'Recurrences and generating functions go in **recurrences.js**.' },
    code: [{ append: `function linearRecurrence(coeffs, start, n) {
  const a = start.slice()
  while (a.length < n) a.push(coeffs.reduce((s, c, i) => s + c * a[a.length - 1 - i], 0))
  return a.slice(0, n)
}` }],
    explain: [
      { code: 'function linearRecurrence(coeffs, start, n) {', meaning: 'The first n terms of aₙ = c₁aₙ₋₁ + … + cₖaₙ₋ₖ.' },
      { code: '  const a = start.slice()', meaning: 'A copy of the starting values, so the caller\'s list is not changed.' },
      { code: '  while (a.length < n) a.push(coeffs.reduce((s, c, i) => s + c * a[a.length - 1 - i], 0))', meaning: 'Each new term: c₁ times the last term, c₂ times the one before, and so on.' },
      { code: '  return a.slice(0, n)', meaning: 'Exactly n terms, even if more starting values were given.' },
    ],
    tryIt: ['linearRecurrence([1, 1], [0, 1], 15)', 'linearRecurrence([1, 2], [0, 1], 8)', 'linearRecurrence([1.05], [1000], 11)'],
    checks: [
      { call: 'linearRecurrence([1, 1], [0, 1], 10)', expect: [0, 1, 1, 2, 3, 5, 8, 13, 21, 34], message: 'Fibonacci: add the last two.' },
      { call: 'linearRecurrence([1, 2], [0, 1], 6)', expect: [0, 1, 1, 3, 5, 11], message: 'c₁ weights the last term, c₂ the one before.' },
    ],
    quiz: [
      { q: 'aₙ = 3aₙ₋₁, a₀ = 2. What is a₄?', options: ['162', '24', '54', '486'], answer: 0, why: '2·3⁴.' },
      { q: 'How many starting values does an order-3 recurrence need?', options: ['3', '1', '2', '4'], answer: 0, why: 'Each term looks back 3.' },
    ],
  },
  {
    id: 'gr-rc-roots', module: M, title: 'The characteristic equation', minutes: 14,
    objective: 'Find the numbers r for which rⁿ itself satisfies the recurrence.',
    why: { title: 'Guess a power', story: 'Try aₙ = rⁿ in Fibonacci: rⁿ = rⁿ⁻¹ + rⁿ⁻², so r² = r + 1. Its roots are the golden ratio φ ≈ 1.618 and ψ ≈ −0.618. It is the same trick as y = eʳˣ for differential equations in Module 32, and the same polynomial roots your polyRoots finds.' },
    math: [
      'aₙ = rⁿ satisfies aₙ = c₁aₙ₋₁ + … + cₖaₙ₋ₖ exactly when rᵏ − c₁rᵏ⁻¹ − … − cₖ = 0, the **characteristic equation**.',
      'Fibonacci: r² − r − 1 = 0, r = (1 ± √5)/2.',
      'Its coefficients, highest power first, are [1, −c₁, …, −cₖ], ready for polyRoots.',
    ],
    notation: [{ tex: t`r^k = c_1 r^{k-1} + \cdots + c_k`, say: 'The characteristic equation.' }],
    predict: { question: 'What are the roots for aₙ = aₙ₋₁ + 2aₙ₋₂?', answer: 'r² − r − 2 = 0: r = 2 and r = −1.' },
    code: [{ append: `function recurrenceRoots(coeffs) { return polyRoots([1, ...coeffs.map(c => -c)]) }` }],
    explain: [
      { code: 'function recurrenceRoots(coeffs) { return polyRoots([1, ...coeffs.map(c => -c)]) }', meaning: 'The characteristic polynomial rᵏ − c₁rᵏ⁻¹ − … − cₖ, solved by Durand–Kerner (Module 37). Roots come back as [real, imaginary].' },
    ],
    tryIt: ['recurrenceRoots([1, 1])', 'recurrenceRoots([1, 2])', 'recurrenceRoots([0, -1])'],
    checks: [
      { call: 'recurrenceRoots([1, 1]).map(z => z[0]).sort((a, b) => b - a)', expect: [(1 + Math.sqrt(5)) / 2, (1 - Math.sqrt(5)) / 2], tolerance: 1e-9, message: 'The golden ratio and its partner.' },
      { call: 'recurrenceRoots([1, 2]).map(z => z[0]).sort((a, b) => b - a)', expect: [2, -1], tolerance: 1e-9, message: 'r² − r − 2 = (r − 2)(r + 1).' },
    ],
    quiz: [
      { q: 'Which root decides how fast Fibonacci grows?', options: ['φ ≈ 1.618, the larger in size', 'ψ', 'Both equally', 'Neither'], answer: 0, why: '|ψ| < 1, so ψⁿ fades away.' },
      { q: 'aₙ = −aₙ₋₂ has roots ±i. What does the sequence do?', options: ['Repeats with period 4', 'Grows', 'Decays', 'Is constant'], answer: 0, why: 'iⁿ cycles through 1, i, −1, −i.' },
    ],
  },
  {
    id: 'gr-rc-closed', module: M, title: 'A closed form: Binet\'s formula', minutes: 16,
    objective: 'Combine the root powers to match the starting values, giving a formula for the n-th term.',
    why: { title: 'Jump straight to term n', story: 'If r₁ⁿ and r₂ⁿ both satisfy the recurrence, so does any mix α₁r₁ⁿ + α₂r₂ⁿ. Choose the α to match the starting values, which is a small linear system, and you have a formula for every term. For Fibonacci it is Binet\'s formula, with √5 everywhere, yet it gives whole numbers.' },
    math: [
      'With distinct roots r₁, …, rₖ: aₙ = α₁r₁ⁿ + … + αₖrₖⁿ. The starting values give k equations: Σ αᵢrᵢⁿ = aₙ for n = 0, …, k − 1.',
      'Fibonacci: $F_n = \\dfrac{\\varphi^n - \\psi^n}{\\sqrt5}$.',
      'This version needs distinct real roots; repeated roots need n·rⁿ terms, just as repeated roots in ODEs need x·eʳˣ.',
    ],
    notation: [{ tex: t`F_n = \frac{\varphi^n - \psi^n}{\sqrt5},\quad \varphi = \tfrac{1+\sqrt5}{2}`, say: 'Binet\'s formula.' }],
    predict: { question: 'Since |ψ| < 1, what is Fₙ for large n, roughly?', answer: 'φⁿ/√5, rounded to the nearest whole number.' },
    code: [{ append: `function closedForm(coeffs, start) {
  const r = recurrenceRoots(coeffs).map(z => z[0])
  const alpha = solveSystem(start.map((_, n) => r.map(ri => ri ** n)), start)
  return n => r.reduce((s, ri, i) => s + alpha[i] * ri ** n, 0)
}` }],
    explain: [
      { code: 'function closedForm(coeffs, start) {', meaning: 'A formula for aₙ, for a recurrence with distinct real characteristic roots.' },
      { code: '  const r = recurrenceRoots(coeffs).map(z => z[0])', meaning: 'The roots, keeping the real parts.' },
      { code: '  const alpha = solveSystem(start.map((_, n) => r.map(ri => ri ** n)), start)', meaning: 'Row n of the system is r₁ⁿ, r₂ⁿ, …: match each starting value. (Module 20\'s elimination.)' },
      { code: '  return n => r.reduce((s, ri, i) => s + alpha[i] * ri ** n, 0)', meaning: 'The formula: α₁r₁ⁿ + … + αₖrₖⁿ, for any n.' },
    ],
    tryIt: ['closedForm([1, 1], [0, 1])(30)', 'Math.round(closedForm([1, 1], [0, 1])(50))', '[0, 1, 2, 3, 4, 5].map(closedForm([1, 2], [0, 1]))'],
    checks: [
      { call: 'closedForm([1, 1], [0, 1])(30)', expect: 832040, tolerance: 1e-9, message: 'Binet\'s formula gives F(30).' },
      { call: '[0, 1, 2, 3, 4, 5].map(n => Math.round(closedForm([1, 2], [0, 1])(n)))', expect: [0, 1, 1, 3, 5, 11], message: 'The formula (2ⁿ − (−1)ⁿ)/3 matches the iterated terms.' },
    ],
    quiz: [
      { q: 'For aₙ = aₙ₋₁ + 2aₙ₋₂, a₀ = 0, a₁ = 1, the formula is…', options: ['(2ⁿ − (−1)ⁿ)/3', '2ⁿ', '(2ⁿ + (−1)ⁿ)/2', 'n²'], answer: 0, why: 'α₁ + α₂ = 0 and 2α₁ − α₂ = 1.' },
      { q: 'Why does Binet\'s formula give whole numbers despite √5?', options: ['The irrational parts cancel', 'Rounding', 'It does not', '√5 is whole'], answer: 0, why: 'Expand with the binomial theorem: odd powers of √5 survive and divide out.' },
    ],
  },
  {
    id: 'gr-rc-matrix', module: M, title: 'Fibonacci by matrix powers', minutes: 14,
    objective: 'Get F(n) from the n-th power of a 2 × 2 matrix, squaring exactly as powMod does.',
    why: { title: 'Linear algebra meets recurrences', story: 'The step (Fₙ₊₁, Fₙ) → (Fₙ₊₂, Fₙ₊₁) is a matrix times a vector, so n steps are the n-th power of the matrix [[1, 1], [1, 0]]. Its eigenvalues are φ and ψ: the characteristic roots again. Repeated squaring computes the power in about log₂ n multiplications, all with whole numbers, so there is no rounding at all.' },
    math: [
      '$\\begin{pmatrix}1&1\\\\1&0\\end{pmatrix}^n = \\begin{pmatrix}F_{n+1}&F_n\\\\F_n&F_{n-1}\\end{pmatrix}$.',
      'Its characteristic polynomial is λ² − λ − 1: the same as Fibonacci\'s characteristic equation.',
      'Square-and-multiply works for matrices because matrix multiplication is associative.',
    ],
    predict: { question: 'What is [[1, 1], [1, 0]]³?', answer: '[[3, 2], [2, 1]].' },
    code: [{ append: `function matrixPower(A, k) {
  let result = A.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)))
  while (k > 0) {
    if (k % 2 === 1) result = matMul(result, A)
    A = matMul(A, A)
    k = Math.floor(k / 2)
  }
  return result
}` }],
    explain: [
      { code: 'function matrixPower(A, k) {', meaning: 'Aᵏ by repeated squaring, exact for whole-number matrices.' },
      { code: '  let result = A.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)))', meaning: 'Start from the identity matrix, the matrix version of 1.' },
      { code: '  while (k > 0) {', meaning: 'Read k in binary from the right, as in powMod.' },
      { code: '    if (k % 2 === 1) result = matMul(result, A)', meaning: 'A 1 digit: multiply this square in.' },
      { code: '    A = matMul(A, A)', meaning: 'The next square: A, A², A⁴, …' },
      { code: '    k = Math.floor(k / 2)', meaning: 'Drop the digit just used.' },
      { code: '  return result', meaning: 'Aᵏ.' },
    ],
    tryIt: ['matrixPower([[1, 1], [1, 0]], 3)', 'matrixPower([[1, 1], [1, 0]], 70)[0][1]', 'eigenvalues([[1, 1], [1, 0]])'],
    checks: [
      { call: 'matrixPower([[1, 1], [1, 0]], 10)', expect: [[89, 55], [55, 34]], message: 'F(11), F(10), F(9).' },
      { call: 'matrixPower([[1, 1], [1, 0]], 70)[0][1]', expect: 190392490709135, message: 'F(70) exactly, the same as the memoised fib.' },
      { call: 'matrixPower([[2, 0], [0, 3]], 0)', expect: [[1, 0], [0, 1]], message: 'A⁰ is the identity.' },
    ],
    quiz: [
      { q: 'How many matrix multiplications for A¹⁰⁰⁰ by squaring?', options: ['About 20', '1000', '500', '10'], answer: 0, why: 'About two per binary digit, and 1000 has 10.' },
      { q: 'The eigenvalues of [[1, 1], [1, 0]] are…', options: ['φ and ψ', '1 and 0', '1 and 1', '2 and −1'], answer: 0, why: 'λ² − λ − 1 = 0.' },
    ],
  },
  {
    id: 'gr-rc-divide', module: M, title: 'Divide and conquer', minutes: 14,
    objective: 'Count the work of algorithms that split a problem into smaller copies of itself.',
    why: { title: 'Why merge sort is fast', story: 'Merge sort splits a list in half, sorts each half, and merges them with about n comparisons. Its work satisfies T(n) = 2T(n/2) + n. Binary search looks at one half only: T(n) = T(n/2) + 1. Evaluating the recurrences shows n log₂ n and log₂ n, and why the first beats the n² of simple sorting.' },
    math: [
      'T(n) = a·T(⌊n/b⌋) + f(n), T(1) = 0: a subproblems of size n/b, plus f(n) work to split and combine.',
      'For n = 2ᵏ: T(n) = 2T(n/2) + n gives n·k = n log₂ n. T(n) = T(n/2) + 1 gives log₂ n.',
      'The **master theorem** compares f(n) with n^(log_b a) to read off the growth without solving.',
    ],
    notation: [{ tex: t`T(n) = 2T(n/2) + n \implies T(n) = n\log_2 n`, say: 'Merge sort\'s recurrence, for powers of 2.' }],
    predict: { question: 'Merge sort on a million items: roughly how many comparisons?', answer: 'About 10⁶ · 20 = 2·10⁷, against 5·10¹¹ for a simple n²/2 sort.' },
    code: [{ append: `function divideAndConquer(a, b, f, n) {
  return n <= 1 ? 0 : a * divideAndConquer(a, b, f, Math.floor(n / b)) + f(n)
}` }],
    explain: [
      { code: 'function divideAndConquer(a, b, f, n) {', meaning: 'T(n) for T(n) = a·T(⌊n/b⌋) + f(n), with T(1) = 0.' },
      { code: '  return n <= 1 ? 0 : a * divideAndConquer(a, b, f, Math.floor(n / b)) + f(n)', meaning: 'A problem of size 1 costs nothing; otherwise a smaller problems plus the cost of splitting and combining.' },
    ],
    tryIt: ['divideAndConquer(2, 2, n => n, 1024)', 'divideAndConquer(1, 2, n => 1, 1024)', '[2 ** 10, 2 ** 20].map(n => divideAndConquer(2, 2, m => m, n) / (n * n / 2))'],
    checks: [
      { call: 'divideAndConquer(2, 2, n => n, 1024)', expect: 10240, message: 'n log₂ n = 1024 · 10.' },
      { call: 'divideAndConquer(1, 2, n => 1, 1024)', expect: 10, message: 'Binary search: log₂ 1024 = 10 steps.' },
      { call: 'divideAndConquer(4, 2, n => n, 16)', expect: 240, message: 'Four half-size subproblems: n² − n.' },
    ],
    quiz: [
      { q: 'T(n) = T(n/2) + 1 grows like…', options: ['log₂ n', 'n', 'n log n', 'n²'], answer: 0, why: 'One step per halving.' },
      { q: 'Which is faster for large n: n log₂ n or n²/2?', options: ['n log₂ n', 'n²/2', 'The same', 'Depends on the computer'], answer: 0, why: 'log₂ n grows far slower than n/2.' },
    ],
  },
  {
    id: 'gr-rc-series', module: M, title: 'Generating functions', minutes: 16,
    objective: 'Store a whole sequence as the coefficients of a power series, and multiply series to combine counts.',
    why: { title: 'A clothes line for numbers', story: 'Hang the terms of a sequence on the powers of x: a₀ + a₁x + a₂x² + …. Then algebra on the series does counting on the sequence. The Taylor coefficients of 1/(1 − x − x²) are the Fibonacci numbers, and multiplying two series combines two independent choices, the product rule on a whole sequence at once.' },
    math: [
      'The **generating function** of a₀, a₁, … is A(x) = Σ aₙxⁿ. For Fibonacci (from F₁): 1/(1 − x − x²) = 1 + x + 2x² + 3x³ + 5x⁴ + ….',
      'If aₙ counts ways to make n with one kind of coin and bₙ with another, the coefficients of A(x)B(x), $c_n = \\sum_k a_k b_{n-k}$, count ways with both (the **convolution**).',
      'Coins of value d: 1 + xᵈ + x²ᵈ + … has coefficient 1 at multiples of d.',
    ],
    notation: [{ tex: t`\frac{1}{1-x-x^2} = \sum_{n\ge0} F_{n+1}x^n`, say: 'Fibonacci\'s generating function.' }],
    predict: { question: 'What are the coefficients of (1 + x)(1 + x + x²)?', answer: '1, 2, 2, 1.' },
    code: [{ append: `function seriesProduct(a, b) {
  return a.map((_, n) => a.slice(0, n + 1).reduce((s, ak, k) => s + ak * (b[n - k] || 0), 0))
}` }],
    explain: [
      { code: 'function seriesProduct(a, b) {', meaning: 'The coefficients of A(x)·B(x), as far as a goes.' },
      { code: '  return a.map((_, n) => a.slice(0, n + 1).reduce((s, ak, k) => s + ak * (b[n - k] || 0), 0))', meaning: 'Coefficient n: every way to split n into k from A and n − k from B (0 where b has no term).' },
    ],
    tryIt: ['seriesProduct([1, 1, 0, 0], [1, 1, 1, 0])', 'seriesProduct([1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1])'],
    checks: [
      { call: 'taylorCoefficients("1/(1-x-x^2)", "x", 0, 5)', expect: [1, 1, 2, 3, 5, 8], tolerance: 1e-9, message: 'Fibonacci from a single fraction.' },
      { call: 'seriesProduct([1, 1, 0, 0], [1, 1, 1, 0])', expect: [1, 2, 2, 1], message: '(1 + x)(1 + x + x²) = 1 + 2x + 2x² + x³.' },
      { call: 'seriesProduct([0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0])[7]', expect: 6, message: 'Two dice: six ways to make 7, the convolution of two single dice.' },
    ],
    quiz: [
      { q: 'What sequence has generating function 1/(1 − x)?', options: ['1, 1, 1, 1, …', '1, 2, 3, …', '1, 0, 0, …', '1, −1, 1, …'], answer: 0, why: 'The geometric series.' },
      { q: 'Multiplying two generating functions corresponds to…', options: ['combining two independent choices (convolution)', 'adding the sequences', 'squaring each term', 'shifting the sequence'], answer: 0, why: 'cₙ = Σ aₖbₙ₋ₖ.' },
    ],
  },
  {
    id: 'gr-rc-change', module: M, title: 'Counting change', minutes: 14,
    objective: 'Count the ways to make an amount from given coins, by multiplying one series per coin.',
    why: { title: 'An old puzzle, solved by algebra', story: 'How many ways can you make 10p from 1p, 2p and 5p coins? Each coin type has a generating function with 1s at its multiples. Multiply the three series and read off the coefficient of x¹⁰. The same program answers "how many ways to make £1 from all eight UK coins" in a blink.' },
    math: [
      'Ways to make n = coefficient of xⁿ in $\\prod_{d} \\frac{1}{1 - x^d}$, one factor per coin value d.',
      '10p from 1p, 2p, 5p: 10 ways. £1 from 1, 2, 5, 10, 20, 50, 100p: 4563 ways.',
    ],
    predict: { question: 'How many ways to make 5p from 1p and 2p coins?', answer: '3: 1+1+1+1+1, 1+1+1+2, 1+2+2.' },
    code: [{ append: `function coinWays(coins, n) {
  const one = [1, ...Array(n).fill(0)]
  const coinSeries = c => Array.from({ length: n + 1 }, (_, k) => (k % c === 0 ? 1 : 0))
  return coins.reduce((series, c) => seriesProduct(series, coinSeries(c)), one)[n]
}` }],
    explain: [
      { code: 'function coinWays(coins, n) {', meaning: 'The number of ways to make n from the given coin values (any number of each).' },
      { code: '  const one = [1, ...Array(n).fill(0)]', meaning: 'The series 1: one way to make 0 with no coins.' },
      { code: '  const coinSeries = c => Array.from({ length: n + 1 }, (_, k) => (k % c === 0 ? 1 : 0))', meaning: '1 + xᶜ + x²ᶜ + …, up to xⁿ.' },
      { code: '  return coins.reduce((series, c) => seriesProduct(series, coinSeries(c)), one)[n]', meaning: 'Multiply in one coin at a time; the coefficient of xⁿ is the count.' },
    ],
    tryIt: ['coinWays([1, 2, 5], 10)', 'coinWays([1, 2], 5)', 'coinWays([1, 2, 5, 10, 20, 50, 100], 100)'],
    checks: [
      { call: 'coinWays([1, 2, 5], 10)', expect: 10, message: 'Ten ways to make 10p.' },
      { call: 'coinWays([1, 2, 5, 10, 20, 50, 100], 100)', expect: 4563, message: '4563 ways to make £1.' },
      { call: 'coinWays([5, 10], 3)', expect: 0, message: 'No way to make 3 from 5s and 10s.' },
    ],
    quiz: [
      { q: 'How many ways to make 4p from 1p and 2p?', options: ['3', '2', '4', '5'], answer: 0, why: '1111, 112, 22.' },
      { q: 'Does the order of coins matter in coinWays?', options: ['No: 1 + 2 and 2 + 1 are one way', 'Yes', 'Only for equal coins', 'It depends on n'], answer: 0, why: 'Each coin type contributes a count, not a sequence.' },
    ],
    explainBack: { prompt: 'Explain four ways your code finds F(30), and what each one has to do with the others.', model: 'linearRecurrence iterates aₙ = aₙ₋₁ + aₙ₋₂ from 0, 1, thirty additions. closedForm finds the characteristic roots with recurrenceRoots, which hands r² − r − 1 to polyRoots (Durand–Kerner), solves the 2 × 2 Vandermonde system for α with solveSystem, and evaluates αφ³⁰ + βψ³⁰: Binet\'s formula, 832040 up to rounding. matrixPower squares [[1, 1], [1, 0]] the way powMod squares numbers, reading 30 in binary, and reads F(30) off the corner exactly; that matrix\'s eigenvalues are φ and ψ, the same characteristic roots. taylorCoefficients of 1/(1 − x − x²) produces the numbers as the coefficients of a generating function, using derivatives at 0. All four agree because the recurrence, the characteristic polynomial, the matrix and the generating function are four descriptions of one linear rule. seriesProduct and coinWays use the generating-function view to count change by multiplying one series per coin.' },
  },
]
