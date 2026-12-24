// Power series and Taylor polynomials, in series.js: infinite polynomials, where they converge, and how the
// exact derivative engine builds the polynomial that hugs any function near a point. Part 3 ends here.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Power series and Taylor polynomials'

export const taylor = [
  {
    id: 'gr-power-series', module: M, title: 'Polynomials that never end', minutes: 12,
    objective: 'Evaluate a power series ∑ cₖ xᵏ by adding its first terms.',
    why: { title: 'How a calculator knows sin', story: 'A chip can only add and multiply. So how does it compute sin 0.3 or e^1.7? With polynomials: long enough sums of cₖ xᵏ match these functions to every digit you see. Newton found many such series in 1665, in the plague year he spent at home.' },
    math: [
      'A **power series** is $\\sum_{k=0}^\\infty c_k x^k = c_0 + c_1 x + c_2 x^2 + \\cdots$: a polynomial that never ends. For each x it is a series of numbers, which may converge or not.',
      'With every cₖ = 1 it is the geometric series 1 + x + x² + … = 1/(1 − x), for |x| < 1.',
      'With cₖ = 1/k! it is $e^x = 1 + x + \\tfrac{x^2}{2!} + \\tfrac{x^3}{3!} + \\cdots$, for every x.',
    ],
    notation: [{ tex: t`e^x = \sum_{k=0}^{\infty} \frac{x^k}{k!}`, say: 'e to the x is the sum of x to the k over k factorial.' }],
    predict: { question: 'Add the first four terms of eˣ at x = 1. How close to e is it?', answer: '1 + 1 + 1/2 + 1/6 ≈ 2.667; e ≈ 2.718, off by 0.05.' },
    code: [{ append: `function powerSeries(c, x, n) {
  let total = 0
  for (let k = 0; k <= n; k = k + 1) total = total + c(k) * x ** k
  return total
}` }],
    explain: [
      { code: 'function powerSeries(c, x, n) {', meaning: 'Add the terms c(k) · xᵏ for k = 0 to n: the series cut off after the xⁿ term.' },
      { code: '  let total = 0', meaning: 'The running total.' },
      { code: '  for (let k = 0; k <= n; k = k + 1) total = total + c(k) * x ** k', meaning: 'Power series count from k = 0, the constant term, unlike the series of the last module.' },
      { code: '  return total', meaning: 'The partial sum.' },
    ],
    tryIt: ['powerSeries(k => 1, 0.5, 60)', 'powerSeries(k => 1 / factorial(k), 1, 20)', 'Math.E', 'powerSeries(k => 1, 2, 30)', 'powerSeries(k => 1 / factorial(k), -10, 60)', 'Math.exp(-10)'],
    checks: [
      { call: 'powerSeries(k => 1, 0.5, 60)', expect: 2, tolerance: 1e-12, message: '1 + 0.5 + 0.25 + … = 1/(1 − 0.5) = 2.' },
      { call: 'powerSeries(k => 1 / factorial(k), 1, 20)', expect: Math.E, tolerance: 1e-12, message: '∑ 1/k! = e.' },
    ],
    quiz: [
      { q: 'What happens to 1 + x + x² + … at x = 2?', options: ['The sums grow without limit: x = 2 is outside where it converges', 'It gives 1/(1 − 2) = −1', 'It gives 2', 'It converges slowly'], answer: 0, why: 'The formula 1/(1 − x) holds only for |x| < 1.' },
      { q: 'powerSeries for eˣ at x = −10 with 60 terms is close to e⁻¹⁰ but not exact. Why?', options: ['Huge terms of alternating sign (up to about 2756) cancel, losing digits to rounding', 'The series diverges', 'factorial is wrong', 'It is exact'], answer: 0, why: 'Computing e¹⁰ and dividing is far more accurate.' },
    ],
    recall: [
      { q: 'How does the ratio test decide ∑ aₖ?', a: 'L = lim |aₖ₊₁/aₖ|: L < 1 converges, L > 1 diverges, L = 1 no decision. The code estimates L as 2·r(100) − r(50).' },
      { q: 'What is the geometric series sum?', a: 'a/(1 − r) when |r| < 1; no sum otherwise.' },
      { q: 'What does derive(text, v) return?', a: 'The exact derivative as text, tidied by simplify.' },
      { q: 'What is the linear approximation of f near a?', a: 'f(a) + f′(a)(x − a): the tangent line.' },
    ],
  },
  {
    id: 'gr-radius', module: M, title: 'The radius of convergence', minutes: 12,
    objective: 'Find how far from 0 a power series converges, from the ratio of its coefficients.',
    why: { title: 'A disc of safety', story: 'Every power series converges inside some interval |x| < R and diverges outside it. R can be 0, a number, or infinite. Cauchy and Abel made this precise in the 1820s, and it explains a puzzle: why the series for 1/(1 + x²), a perfectly smooth function, fails beyond |x| = 1. The answer lives in the complex numbers of the capstone.' },
    math: [
      'Ratio test on the terms cₖ xᵏ: $\\left|\\dfrac{c_{k+1}x^{k+1}}{c_k x^k}\\right| \\to |x| \\cdot L$ with $L = \\lim |c_{k+1}/c_k|$. It converges when |x| L < 1, that is $|x| < R = 1/L$.',
      'cₖ = 1: L = 1, R = 1. cₖ = 2ᵏ: L = 2, R = 1/2. cₖ = 1/k!: L = 0, R = ∞. cₖ = k!: L = ∞, R = 0 (it converges only at x = 0).',
      'At |x| = R exactly anything can happen; each end must be checked by hand.',
    ],
    notation: [{ tex: t`R = \frac{1}{\lim_{k\to\infty} |c_{k+1}/c_k|}`, say: 'The radius is one over the limit of the coefficient ratio.' }],
    predict: { question: 'Radius of ∑ xᵏ/3ᵏ? Of ∑ k xᵏ?', answer: 'L = 1/3, R = 3. L = (k + 1)/k → 1, R = 1.' },
    code: [{ append: `function radiusOfConvergence(c) {
  const ratio = k => Math.abs(c(k + 1) / c(k))
  const L = 2 * ratio(100) - ratio(50)
  if (L < 1e-3) return Infinity
  return 1 / L
}` }],
    explain: [
      { code: 'function radiusOfConvergence(c) {', meaning: 'The radius R of the power series with coefficients c(k).' },
      { code: '  const ratio = k => Math.abs(c(k + 1) / c(k))', meaning: 'The coefficient ratio at k.' },
      { code: '  const L = 2 * ratio(100) - ratio(50)', meaning: 'Its limit, estimated with the same Richardson trick as ratioTest.' },
      { code: '  if (L < 1e-3) return Infinity', meaning: 'A ratio heading to 0: the series converges for every x.' },
      { code: '  return 1 / L', meaning: 'Otherwise R = 1/L.' },
    ],
    tryIt: ['radiusOfConvergence(k => 1)', 'radiusOfConvergence(k => 2 ** k)', 'radiusOfConvergence(k => 1 / factorial(k))', 'radiusOfConvergence(k => 1 / 3 ** k)', 'radiusOfConvergence(k => factorial(k))'],
    checks: [
      { call: 'radiusOfConvergence(k => 1)', expect: 1, tolerance: 1e-9, message: 'The geometric series converges for |x| < 1.' },
      { call: 'radiusOfConvergence(k => 2 ** k)', expect: 0.5, tolerance: 1e-9, message: '∑ (2x)ᵏ converges for |x| < 1/2.' },
      { call: 'radiusOfConvergence(k => 1 / factorial(k))', expect: Infinity, message: 'The series for eˣ converges everywhere.' },
    ],
    quiz: [
      { q: 'radiusOfConvergence(k => factorial(k)) gives a tiny number. What is the true R?', options: ['0: it converges only at x = 0', 'About 0.007', '1', 'Infinity'], answer: 0, why: 'The ratio k + 1 → ∞; the estimate at k = 100 is merely large.' },
      { q: '∑ xᵏ/k has R = 1. Does it converge at x = −1? At x = 1?', options: ['At −1 yes (alternating harmonic, = −ln 2); at 1 no (harmonic)', 'Both', 'Neither', 'At 1 only'], answer: 0, why: 'The ends must be checked separately.' },
    ],
  },
  {
    id: 'gr-taylor-coefficients', module: M, title: 'Taylor coefficients from derivatives', minutes: 15,
    objective: 'Compute cₖ = f⁽ᵏ⁾(a)/k! with the exact derivative engine.',
    why: { title: 'Matching every derivative', story: 'Which polynomial is the best stand-in for f near a? The one that matches f\'s value, slope, bending, and every higher derivative at a. Brook Taylor published the formula in 1715; Colin Maclaurin popularised the case a = 0. Our derive can take derivative after derivative exactly, so the coefficients come straight out.' },
    math: [
      'If $f(x) = \\sum c_k (x-a)^k$, differentiate k times and put x = a: every term but one vanishes, leaving $f^{(k)}(a) = k!\\,c_k$. So $c_k = \\dfrac{f^{(k)}(a)}{k!}$.',
      'For eˣ at 0 every derivative is 1: cₖ = 1/k!. For sin x at 0 the derivatives cycle 0, 1, 0, −1: sin x = x − x³/3! + x⁵/5! − …',
      'derive returns text, which derive can take again: repeated differentiation is a loop.',
    ],
    notation: [{ tex: t`c_k = \frac{f^{(k)}(a)}{k!}`, say: 'The k-th coefficient is the k-th derivative at a over k factorial.' }],
    predict: { question: 'Taylor coefficients of cos x at 0, up to x⁴?', answer: '1, 0, −1/2, 0, 1/24.' },
    code: [{ append: `function taylorCoefficients(text, v, a, n) {
  const coefficients = []
  let f = text
  for (let k = 0; k <= n; k = k + 1) {
    const scope = {}
    scope[v] = a
    coefficients.push(calculate(f, scope) / factorial(k))
    f = derive(f, v)
  }
  return coefficients
}` }],
    explain: [
      { code: 'function taylorCoefficients(text, v, a, n) {', meaning: 'The Taylor coefficients c₀ … cₙ of the formula text, in the variable v, about the point a.' },
      { code: '  const coefficients = []', meaning: 'The list to fill.' },
      { code: '  let f = text', meaning: 'Start with f itself, the 0th derivative.' },
      { code: '  for (let k = 0; k <= n; k = k + 1) {', meaning: 'For each k from 0 to n…' },
      { code: '    const scope = {}', meaning: '…a scope…' },
      { code: '    scope[v] = a', meaning: '…with the variable set to a…' },
      { code: '    coefficients.push(calculate(f, scope) / factorial(k))', meaning: '…record f⁽ᵏ⁾(a)/k!…' },
      { code: '    f = derive(f, v)', meaning: '…and differentiate once more, exactly, for the next round.' },
      { code: '  return coefficients', meaning: 'c₀, c₁, …, cₙ.' },
    ],
    tryIt: ['taylorCoefficients("exp(x)", "x", 0, 5)', 'taylorCoefficients("sin(x)", "x", 0, 7)', 'taylorCoefficients("cos(x)", "x", 0, 4)', 'taylorCoefficients("ln(x)", "x", 1, 5)', 'taylorCoefficients("x^3", "x", 2, 4)'],
    checks: [
      { call: 'taylorCoefficients("sin(x)", "x", 0, 5)[3]', expect: -1 / 6, tolerance: 1e-12, message: 'The x³ coefficient of sin x is −1/3! = −1/6.' },
      { call: 'taylorCoefficients("exp(x)", "x", 0, 6)[6]', expect: 1 / 720, tolerance: 1e-15, message: 'Every derivative of eˣ is 1 at 0, so c₆ = 1/6!.' },
      { call: 'taylorCoefficients("x^3", "x", 2, 4).join(",")', expect: '8,12,6,1,0', message: 'x³ about 2 is 8 + 12(x − 2) + 6(x − 2)² + (x − 2)³: a polynomial is its own Taylor series.' },
    ],
    quiz: [
      { q: 'Why are the Taylor coefficients of a polynomial eventually all 0?', options: ['Differentiating enough times gives 0', 'Polynomials have no Taylor series', 'Because a = 0', 'They aren\'t'], answer: 0, why: 'x³ has a 4th derivative of 0, so c₄ = c₅ = … = 0.' },
      { q: 'ln x about 1: what are the coefficients?', options: ['0, 1, −1/2, 1/3, −1/4, …', '1, 1, 1/2, 1/6, …', '0, 1, 0, −1/6, …', '1, −1, 1, −1, …'], answer: 0, why: 'ln x = (x − 1) − (x − 1)²/2 + (x − 1)³/3 − …' },
    ],
  },
  {
    id: 'gr-taylor-polynomial', module: M, title: 'Taylor polynomials hugging a curve', minutes: 12,
    objective: 'Build Tₙ(x) = ∑ cₖ (x − a)ᵏ as a function and draw it closing in on f.',
    why: { title: 'Better and better fits', story: 'T₁ is the tangent line from Module 6. T₂ adds the right bending, T₃ the right change of bending, and so on. Drawn together they wrap around the curve further and further out from a: the picture that makes Taylor series stick.' },
    math: [
      '$T_n(x) = \\sum_{k=0}^n c_k (x-a)^k$ is the **Taylor polynomial** of degree n. T₁(x) = f(a) + f′(a)(x − a) is the linear approximation.',
      'For sin x at 0: T₁ = x, T₃ = x − x³/6, T₅ = T₃ + x⁵/120, … Each one follows sin for one more hump.',
      'Inside the radius of convergence, Tₙ(x) → f(x) as n → ∞ (for the functions in this lab). Then f equals its **Taylor series**.',
    ],
    notation: [{ tex: t`T_n(x) = \sum_{k=0}^{n} \frac{f^{(k)}(a)}{k!}(x-a)^k`, say: 'The n-th Taylor polynomial.' }],
    predict: { question: 'On the picture, roughly how far from 0 does T₇ for sin x stay close to the curve?', answer: 'To about |x| = 3.5–4; beyond, x⁷/5040 takes over and it shoots off.' },
    code: [{ append: `function taylorPolynomial(text, v, a, n) {
  const c = taylorCoefficients(text, v, a, n)
  return x => {
    let total = 0
    for (let k = 0; k <= n; k = k + 1) total = total + c[k] * (x - a) ** k
    return total
  }
}` }],
    explain: [
      { code: 'function taylorPolynomial(text, v, a, n) {', meaning: 'The degree-n Taylor polynomial of the formula about a, as a JavaScript function ready to plot.' },
      { code: '  const c = taylorCoefficients(text, v, a, n)', meaning: 'Work out the coefficients once…' },
      { code: '  return x => {', meaning: '…and return a function of x that uses them (a closure: it remembers c, a and n).' },
      { code: '    let total = 0', meaning: 'The running total.' },
      { code: '    for (let k = 0; k <= n; k = k + 1) total = total + c[k] * (x - a) ** k', meaning: 'Add cₖ (x − a)ᵏ.' },
      { code: '    return total', meaning: 'Tₙ(x).' },
    ],
    picture: `drawGraph(ctx, view, [])
plotFunction(ctx, view, Math.sin, colors.ink)
const degrees = [1, 3, 5, 7, 9]
degrees.forEach((n, i) => plotFunction(ctx, view, taylorPolynomial('sin(x)', 'x', 0, n), colors.curves[i % colors.curves.length]))`,
    tryIt: ['taylorPolynomial("sin(x)", "x", 0, 7)(1)', 'Math.sin(1)', 'taylorPolynomial("exp(x)", "x", 0, 10)(1)', 'taylorPolynomial("sqrt(x)", "x", 4, 3)(4.41)', 'taylorPolynomial("sin(x)", "x", 0, 7)(6)'],
    checks: [
      { call: 'taylorPolynomial("sin(x)", "x", 0, 3)(0.5)', expect: 0.5 - 0.125 / 6, tolerance: 1e-12, message: 'T₃(0.5) = 0.5 − 0.5³/6.' },
      { call: 'taylorPolynomial("sqrt(x)", "x", 4, 1)(4.41)', expect: 2.1025, tolerance: 1e-12, message: 'The tangent line of √x at 4: 2 + (x − 4)/4, giving 2.1025 at 4.41 (√4.41 = 2.1).' },
    ],
    quiz: [
      { q: 'What is T₁ in Module 6 language?', options: ['The tangent line at a', 'The secant line', 'The average value', 'The normal line'], answer: 0, why: 'f(a) + f′(a)(x − a).' },
      { q: 'Why does T₇ for sin fail badly at x = 6?', options: ['A polynomial eventually grows like its top term, while sin stays between −1 and 1', 'sin has no Taylor series', 'Rounding', 'It doesn\'t'], answer: 0, why: 'More terms fix it: the series converges for every x, but needs about 15 terms at x = 6.' },
    ],
  },
  {
    id: 'gr-taylor-error', module: M, title: 'How wrong is Tₙ? The Lagrange bound', minutes: 14,
    objective: 'Bound the error of a Taylor polynomial before computing the true value.',
    why: { title: 'Knowing how many terms are enough', story: 'A calculator designer must promise every digit is right without knowing the true answer. Lagrange gave the guarantee in 1797: the error of Tₙ looks like the next term, with the (n + 1)th derivative evaluated somewhere between a and x. Bound that derivative and you bound the error.' },
    math: [
      '**Taylor\'s theorem**: $f(x) - T_n(x) = \\dfrac{f^{(n+1)}(\\xi)}{(n+1)!}(x-a)^{n+1}$ for some ξ between a and x.',
      'If $|f^{(n+1)}| \\le M$ there, the error is at most $M\\dfrac{|x-a|^{n+1}}{(n+1)!}$.',
      'sin: every derivative is at most 1 in size, so T₅ at x = 1 is off by at most 1/720 ≈ 0.0014. The true error is about 0.0002.',
      'n = 1 is the mean value theorem\'s big brother: the error of the tangent line is f″(ξ)(x − a)²/2.',
    ],
    notation: [{ tex: t`|f(x) - T_n(x)| \le \frac{M\,|x-a|^{n+1}}{(n+1)!}`, say: 'The error is at most M times the distance to the n plus one, over n plus one factorial.' }],
    predict: { question: 'How many terms of eˣ at 0 guarantee 6 correct decimals at x = 1? (Use M = 3, since eˣ < 3 on [0, 1].)', answer: '3/(n + 1)! < 5·10⁻⁷ needs (n + 1)! > 6·10⁶: n + 1 = 11, so n = 10.' },
    code: [{ append: `function lagrangeBound(M, a, n, x) {
  return M * Math.abs(x - a) ** (n + 1) / factorial(n + 1)
}` }],
    explain: [
      { code: 'function lagrangeBound(M, a, n, x) {', meaning: 'The most Tₙ about a can be wrong at x, if the (n + 1)th derivative stays within ±M.' },
      { code: '  return M * Math.abs(x - a) ** (n + 1) / factorial(n + 1)', meaning: 'M |x − a|ⁿ⁺¹ / (n + 1)!: the next term\'s size, with the worst derivative.' },
    ],
    tryIt: ['lagrangeBound(1, 0, 5, 1)', 'Math.abs(Math.sin(1) - taylorPolynomial("sin(x)", "x", 0, 5)(1))', 'lagrangeBound(3, 0, 10, 1)', 'Math.abs(Math.E - taylorPolynomial("exp(x)", "x", 0, 10)(1))'],
    checks: [
      { call: 'lagrangeBound(1, 0, 5, 1)', expect: 1 / 720, tolerance: 1e-15, message: '1 · 1⁶/6! = 1/720.' },
      { call: 'Math.abs(Math.sin(1) - taylorPolynomial("sin(x)", "x", 0, 5)(1)) <= lagrangeBound(1, 0, 5, 1)', expect: true, message: 'The true error must be within the bound.' },
    ],
    quiz: [
      { q: 'Why is the true error for sin often smaller than the bound?', options: ['The bound uses the worst possible derivative; ξ is usually better, and for sin the next term is 0 too', 'The bound is wrong', 'Rounding', 'It isn\'t'], answer: 0, why: 'T₅ = T₆ for sin, so the error is really bounded by 1/7! as well.' },
      { q: 'Halving |x − a| shrinks the bound for T₃ by what factor?', options: ['16 = 2⁴', '2', '8', '4'], answer: 0, why: 'The error scales like |x − a|ⁿ⁺¹.' },
    ],
    proof: { title: 'Taylor\'s theorem with remainder, the idea', claim: 'For some ξ between a and x, $f(x) - T_n(x) = f^{(n+1)}(\\xi)(x-a)^{n+1}/(n+1)!$.', steps: ['Let R(t) = f(t) − Tₙ(t). By construction R and its first n derivatives are 0 at t = a, and R⁽ⁿ⁺¹⁾ = f⁽ⁿ⁺¹⁾ because Tₙ has degree n.', 'Compare R with g(t) = (t − a)ⁿ⁺¹, which also vanishes with n derivatives at a. Applying the mean value theorem (Cauchy\'s form) n + 1 times to R/g pushes the comparison down to R⁽ⁿ⁺¹⁾(ξ)/g⁽ⁿ⁺¹⁾(ξ) = f⁽ⁿ⁺¹⁾(ξ)/(n + 1)!.', 'So R(x)/g(x) = f⁽ⁿ⁺¹⁾(ξ)/(n + 1)!, which is the formula. For n = 0 it is exactly the mean value theorem.'] },
  },
  {
    id: 'gr-taylor-table', module: M, title: 'Inside and outside the radius', minutes: 12,
    objective: 'Watch Taylor partial sums converge inside the radius and run away outside it.',
    why: { title: 'Where the polynomial stops helping', story: 'For eˣ, sin and cos, more terms always help. For ln(1 + x) or 1/(1 − x), beyond the radius more terms make things worse, however hard you try. Seeing the partial sums side by side makes the radius real.' },
    math: [
      'ln(1 + x) = x − x²/2 + x³/3 − … has R = 1. At x = 0.5 the partial sums settle quickly on ln 1.5; at x = 1 they creep slowly towards ln 2 (alternating harmonic series); at x = 1.5 they swing wider and wider.',
      '1/(1 − x) at x = 0.5 gives 2; at x = 2 the sums 1, 3, 7, 15, … run away, though the function itself is defined there (−1).',
      'A practical rule: expand about a point close to where you need the value, so |x − a| is small.',
    ],
    predict: { question: 'Predict the first five partial sums of ln(1 + x) at x = 1.', answer: '1, 0.5, 0.833, 0.583, 0.783: swinging around ln 2 ≈ 0.693, by less each time.' },
    code: [{ append: `function taylorTable(text, v, a, x, n) {
  const c = taylorCoefficients(text, v, a, n)
  const table = []
  let total = 0
  for (let k = 0; k <= n; k = k + 1) {
    total = total + c[k] * (x - a) ** k
    table.push(total)
  }
  return table
}` }],
    explain: [
      { code: 'function taylorTable(text, v, a, x, n) {', meaning: 'The values T₀(x), T₁(x), …, Tₙ(x), to watch them settle or run away.' },
      { code: '  const c = taylorCoefficients(text, v, a, n)', meaning: 'The coefficients, once.' },
      { code: '  const table = []', meaning: 'The list of partial sums.' },
      { code: '  let total = 0', meaning: 'The running total.' },
      { code: '  for (let k = 0; k <= n; k = k + 1) {', meaning: 'Term by term…' },
      { code: '    total = total + c[k] * (x - a) ** k', meaning: '…add cₖ (x − a)ᵏ…' },
      { code: '    table.push(total)', meaning: '…and record Tₖ(x).' },
      { code: '  return table', meaning: 'All n + 1 partial sums.' },
    ],
    tryIt: ['taylorTable("ln(1 + x)", "x", 0, 0.5, 8)', 'Math.log(1.5)', 'taylorTable("ln(1 + x)", "x", 0, 1.5, 8)', 'taylorTable("1 / (1 - x)", "x", 0, 2, 6)', 'taylorTable("exp(x)", "x", 0, 3, 12)'],
    checks: [
      { call: 'taylorTable("ln(1 + x)", "x", 0, 1, 4).map(s => Math.round(s * 1000) / 1000).join(",")', expect: '0,1,0.5,0.833,0.583', message: 'T₀ … T₄ of ln(1 + x) at x = 1: 0, 1, 0.5, 0.833, 0.583.' },
      { call: 'taylorTable("1 / (1 - x)", "x", 0, 2, 4).join(",")', expect: '1,3,7,15,31', message: 'Outside the radius the sums 1 + 2 + 4 + 8 + 16 run away.' },
    ],
    quiz: [
      { q: 'To compute ln 1.5 quickly with few terms, which expansion is better?', options: ['ln x about a = 1.5\'s neighbour, or ln(1 + x) at x = 0.5, rather than anything near the radius edge', 'ln(1 + x) at x = 1.5', 'Any is the same', 'Taylor series can\'t compute logs'], answer: 0, why: 'Error shrinks like |x − a|ⁿ⁺¹: keep x close to a and well inside R.' },
      { q: 'Why does the series for 1/(1 − x) fail at x = 2, though 1/(1 − 2) = −1 is fine?', options: ['Convergence depends on the distance to the nearest trouble spot, x = 1, which is 1 from the centre', 'The function is undefined at 2', 'Rounding', 'It doesn\'t fail'], answer: 0, why: 'The radius reaches to the blow-up at x = 1 and no further.' },
    ],
  },
  {
    id: 'gr-taylor-text', module: M, title: 'The Taylor polynomial as a formula', minutes: 12,
    objective: 'Print Tₙ as text that the calculator can read back, ready for a taylor command.',
    why: { title: 'A formula, not just numbers', story: 'A TI-Nspire\'s taylor(sin(x), x, 5) answers with a formula you can read, copy and graph. Our coefficients become such a formula by writing each nonzero term as text, in the calculator\'s own syntax so that calculate can read it back. That round trip is the check.' },
    math: [
      'Write $T_n = c_0 + c_1(x-a) + \\dots + c_n(x-a)^n$, skipping zero terms. For a = 0 write x instead of (x − 0).',
      'sin x to degree 5: x − 0.1667x³ + 0.00833x⁵ (as decimals).',
      'A good test for a formula printer: parse what it prints and compare the numbers. That test catches a real trap: JavaScript writes 1/12! as 2.08e-9, which our calculator would read as 2.08 times the constant e, minus 9.',
    ],
    predict: { question: 'What should taylorText("exp(x)", "x", 0, 3) print?', answer: '1 + 1 * x^1 + 0.5 * x^2 + 0.16666666666666666 * x^3.' },
    code: [{ append: `function taylorText(text, v, a, n) {
  const c = taylorCoefficients(text, v, a, n)
  const shift = a === 0 ? v : '(' + v + ' - ' + a + ')'
  const digits = c => Math.abs(c) < 1e-6 ? c.toFixed(20) : String(c)
  const terms = []
  for (let k = 0; k <= n; k = k + 1) {
    if (c[k] === 0) continue
    terms.push(digits(c[k]) + (k === 0 ? '' : ' * ' + shift + '^' + k))
  }
  return terms.length ? terms.join(' + ') : '0'
}` }],
    explain: [
      { code: 'function taylorText(text, v, a, n) {', meaning: 'The degree-n Taylor polynomial about a, as calculator text.' },
      { code: '  const c = taylorCoefficients(text, v, a, n)', meaning: 'The numbers.' },
      { code: "  const shift = a === 0 ? v : '(' + v + ' - ' + a + ')'", meaning: 'What the powers are powers of: x when a = 0, otherwise (x − a) in brackets.' },
      { code: '  const digits = c => Math.abs(c) < 1e-6 ? c.toFixed(20) : String(c)', meaning: 'JavaScript prints tiny numbers like 1/12! as 2.08e-9, and our tokenizer would read that e as the constant e. So tiny numbers are written out in plain digits, 20 after the point.' },
      { code: '  const terms = []', meaning: 'The pieces of text.' },
      { code: '  for (let k = 0; k <= n; k = k + 1) {', meaning: 'For each degree…' },
      { code: '    if (c[k] === 0) continue', meaning: '…skip zero terms (sin has only odd powers)…' },
      { code: "    terms.push(digits(c[k]) + (k === 0 ? '' : ' * ' + shift + '^' + k))", meaning: '…and write "c * shift^k", or just c for the constant term. A negative c prints with its minus sign, which reads fine after " + ".' },
      { code: "  return terms.length ? terms.join(' + ') : '0'", meaning: 'Join the terms with plus signs; with no nonzero terms the polynomial is 0.' },
    ],
    tryIt: ['taylorText("exp(x)", "x", 0, 3)', 'taylorText("sin(x)", "x", 0, 5)', 'taylorText("sqrt(x)", "x", 4, 2)', 'calculate(taylorText("exp(x)", "x", 0, 12), { x: 1 })', 'taylorText("x^2", "x", 0, 5)'],
    checks: [
      { call: 'taylorText("x^2 + 3", "x", 0, 4)', expect: '3 + 1 * x^2', message: 'Zero terms are skipped; a polynomial comes back as itself.' },
      { call: 'calculate(taylorText("exp(x)", "x", 0, 12), { x: 1 })', expect: Math.E, tolerance: 1e-8, message: 'The printed formula must read back and give e at x = 1.' },
      { call: 'calculate(taylorText("ln(x)", "x", 1, 3), { x: 1.5 })', expect: 0.5 - 0.125 + 0.125 / 3, tolerance: 1e-12, message: 'About a = 1 the text uses (x - 1).' },
    ],
    quiz: [
      { q: 'Why print in the calculator\'s own syntax?', options: ['So calculate, plots and later commands can use the result directly', 'It is shorter', 'For speed', 'No reason'], answer: 0, why: 'The output of one tool becomes the input of another; the round trip is also the test.' },
      { q: 'Where will a taylor command for the Calculator page come from?', options: ['A thin wrapper round taylorText, like d wraps derive', 'A new engine', 'The browser', 'It can\'t be done'], answer: 0, why: 'Every command is a thin wrapper round a tool built in a module.' },
    ],
    explainBack: { prompt: 'Explain how the lab builds the Taylor polynomial of sin x about 0 to degree 7, how it knows how accurate T₇(1) is, and why the same method fails for ln(1 + x) at x = 1.5.', model: 'taylorCoefficients repeatedly applies derive to the text sin(x), getting cos, −sin, −cos, … exactly, evaluates each at x = 0 with calculate and divides by k! (factorial), giving 0, 1, 0, −1/6, 0, 1/120, 0, −1/5040. taylorPolynomial wraps these in a function ∑ cₖ(x − a)ᵏ (taylorText prints the same as a formula calculate can read back). Taylor\'s theorem says the error is f⁽⁸⁾(ξ)xⁿ⁺¹/(n + 1)! for some ξ; since every derivative of sin is at most 1 in size, lagrangeBound(1, 0, 7, 1) = 1/8! ≈ 2.5·10⁻⁵ bounds the error. Whether more terms help depends on the radius of convergence, 1/lim|cₖ₊₁/cₖ|: infinite for sin, but 1 for ln(1 + x), whose coefficients are ±1/k. At x = 1.5, outside the radius, the terms 1.5ᵏ/k grow, so taylorTable shows partial sums swinging wider and wider instead of settling.' },
  },
]
