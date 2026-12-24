// Exact solutions and models, in ode.js: checking a solution with derive, separable equations with the symbolic
// integrator, initial conditions, linear equations with an integrating factor, then growth and decay, cooling and
// logistic growth, each checked against RK4. Each step adds 3–15 lines.
const t = String.raw
const M = 'Exact solutions and models'

export const exactOde = [
  {
    id: 'gr-is-solution', module: M, title: 'Is it a solution? Differentiate and see', minutes: 10,
    objective: 'Check a proposed solution of y′ = f(x, y) by differentiating it and comparing.',
    why: { title: 'The answer checks itself', story: 'Finding a solution can be hard; checking one is easy. Differentiate the candidate and put it into the equation: if both sides agree everywhere, it is a solution. Your derive from Module 10 does the differentiating exactly, so this check is as reliable as the algebra.' },
    math: [
      'y(x) solves $y\' = f(x, y)$ if $y\'(x) = f(x, y(x))$ for every x in its interval.',
      'Example: $y = 3e^{2x}$ for $y\' = 2y$: $y\' = 6e^{2x} = 2 \\cdot 3e^{2x}$. ✓. Any $Ce^{2x}$ works: a **family** of solutions, one for each C.',
      'We compare at a few points. Two different formulas agreeing at four scattered points by accident is very unlikely, though not impossible.',
    ],
    notation: [{ tex: t`y'(x) = f\big(x, y(x)\big)`, say: 'The defining property of a solution.' }],
    predict: { question: 'Is y = x² a solution of y′ = 2y/x?', answer: 'y′ = 2x, and 2y/x = 2x²/x = 2x. Yes (for x ≠ 0).' },
    code: [{ append: `function isSolution(yText, fText) {
  const y = makeFunction(yText, 'x')
  const dy = makeFunction(derive(yText, 'x'), 'x')
  const f = makeFunction2(fText, 'x', 'y')
  return [0.3, 0.7, 1.1, 1.9].every(x => Math.abs(dy(x) - f(x, y(x))) < 1e-9 * (1 + Math.abs(dy(x))))
}` }],
    explain: [
      { code: 'function isSolution(yText, fText) {', meaning: 'Does the formula y(x) solve y′ = f(x, y)? Both are given as text.' },
      { code: "  const y = makeFunction(yText, 'x')", meaning: 'The candidate, as a function of x.' },
      { code: "  const dy = makeFunction(derive(yText, 'x'), 'x')", meaning: 'Its exact derivative, from derive.' },
      { code: "  const f = makeFunction2(fText, 'x', 'y')", meaning: 'The right-hand side, a function of x and y.' },
      { code: '  return [0.3, 0.7, 1.1, 1.9].every(x => Math.abs(dy(x) - f(x, y(x))) < 1e-9 * (1 + Math.abs(dy(x))))', meaning: 'At four scattered points, y′ must equal f(x, y(x)), up to rounding relative to the size of y′.' },
    ],
    tryIt: ["isSolution('3*exp(2*x)', '2*y')", "isSolution('x^2', '2*y/x')", "isSolution('x^2', 'y')", "isSolution('x - 1 + 5*exp(-x)', 'x - y')", "isSolution('tan(x)', '1 + y^2')"],
    checks: [
      { call: "isSolution('3*exp(2*x)', '2*y')", expect: true, message: 'y = 3e^(2x) solves y′ = 2y.' },
      { call: "isSolution('x^2', 'y')", expect: false, message: 'y = x² does not solve y′ = y: 2x ≠ x².' },
    ],
    quiz: [
      { q: 'y = x − 1 + Ce^(−x) solves y′ = x − y for every C. What picks out one solution?', options: ['An initial condition y(x₀) = y₀', 'Nothing', 'The largest C', 'C = 0'], answer: 0, why: 'One point fixes C, as one point fixed +C for antiderivatives.' },
    ],
    recall: [
      { q: 'What does integrate(text, v) return?', a: 'An antiderivative of the formula in v, as text, or an error if it does not know how.' },
      { q: 'What does makeEquation(text) return?', a: 'A function (x, y) → left − right, for plotImplicit.' },
      { q: 'What does solveODE(rk4Step, f, x0, y0, x1, n) return?', a: 'The list of points [x, y] of the RK4 solution from x0 to x1 in n steps.' },
      { q: 'What did equilibria(g) find?', a: 'The zeros of g for y′ = g(y), each marked stable when g′ < 0.' },
    ],
  },
  {
    id: 'gr-separable', module: M, title: 'Separable equations', minutes: 14,
    objective: 'Solve y′ = g(x)h(y) by moving all the y to one side and integrating both sides.',
    why: { title: 'Divide and integrate', story: 'Leibniz\'s notation dy/dx invites you to treat it as a fraction. For y′ = g(x)h(y), divide by h(y) and "multiply by dx": dy/h(y) = g(x) dx. Integrate both sides and the equation is solved. Leibniz and Johann Bernoulli found this in the 1690s; it is still the first method anyone tries.' },
    math: [
      'If $\\frac{dy}{dx} = g(x)h(y)$, then $\\int \\frac{dy}{h(y)} = \\int g(x)\\,dx + C$.',
      'Why it is legal: if $H\' = 1/h$, then by the chain rule $\\frac{d}{dx}H(y(x)) = \\frac{y\'}{h(y)} = g(x)$, so H(y) and $\\int g$ differ by a constant.',
      'The result is often **implicit**: an equation in x and y, not y = …. Example: y′ = −x/y is g(x) = −x times h(y) = 1/y, and gives $\\tfrac{y^2}{2} = -\\tfrac{x^2}{2} + C$, circles.',
    ],
    notation: [{ tex: t`\int \frac{dy}{h(y)} = \int g(x)\,dx + C`, say: 'Separate the variables, then integrate both sides.' }],
    predict: { question: 'Solve y′ = xy.', answer: 'dy/y = x dx: ln|y| = x²/2 + C, so y = Ae^(x²/2).' },
    code: [{ append: `function separable(gText, hText) {
  const left = integrate('1/(' + hText + ')', 'y')
  const right = integrate(gText, 'x')
  return left + ' = ' + right + ' + C'
}` }],
    explain: [
      { code: 'function separable(gText, hText) {', meaning: 'The general solution of y′ = g(x)·h(y), as an equation in x, y and C.' },
      { code: "  const left = integrate('1/(' + hText + ')', 'y')", meaning: 'The y side: ∫ dy / h(y), with your symbolic integrator from Module 13. The brackets keep h together.' },
      { code: "  const right = integrate(gText, 'x')", meaning: 'The x side: ∫ g(x) dx.' },
      { code: "  return left + ' = ' + right + ' + C'", meaning: 'Join them with one constant. (A constant on the left can always be moved to the right.)' },
    ],
    tryIt: ["separable('x', 'y')", "separable('-x', '1/y')", "separable('cos(x)', 'y^2')", "separable('1', '1 + y^2')"],
    checks: [
      { call: "separable('x', 'y')", expect: 'ln(abs(y)) = ((x ^ 2) / 2) + C', message: 'y′ = xy: ln|y| = x²/2 + C.' },
      { call: "separable('cos(x)', '1').endsWith('= sin(x) + C')", expect: true, message: 'y′ = cos x: y = sin x + C.' },
    ],
    quiz: [
      { q: 'separable("1", "1 + y^2") throws. Why?', options: ['Our integrator does not know ∫ 1/(1 + y²) dy = arctan y yet', 'It is not separable', 'There is no solution', 'Division by zero'], answer: 0, why: 'The method is fine; the integrator is the limit. Its table can grow.' },
      { q: 'Why is it fine to have only one C?', options: ['C₁ on the left and C₂ on the right combine into one C = C₂ − C₁', 'The left side has no constant', 'C is always 0', 'It is not fine'], answer: 0, why: 'Constants absorb each other.' },
    ],
  },
  {
    id: 'gr-separable-ivp', module: M, title: 'Fixing C from a starting point', minutes: 14,
    objective: 'Find the constant from an initial condition, draw the implicit solution, and compare with RK4.',
    why: { title: 'Two roads to the same curve', story: 'An exact solution and a numerical one come from completely different ideas: integration on one side, thousands of small steps on the other. When they land on the same curve, you can trust both. This is how numerical codes are tested in practice: against the few problems that can be solved exactly.' },
    math: [
      'From $H(y) = G(x) + C$ and $y(x_0) = y_0$: $C = H(y_0) - G(x_0)$.',
      'The answer is an equation, so draw it with plotImplicit (Module 11), as the curve where left − right = 0.',
      'Example: y′ = −x/y, y(0) = 2: $\\tfrac{y^2}{2} = -\\tfrac{x^2}{2} + 2$, the circle of radius 2.',
    ],
    notation: [{ tex: t`C = H(y_0) - G(x_0)`, say: 'The constant from the starting point.' }],
    predict: { question: 'y′ = xy, y(0) = 2. Find C and y.', answer: 'ln 2 = 0 + C, so ln|y| = x²/2 + ln 2: y = 2e^(x²/2).' },
    code: [{ append: `function separableIVP(gText, hText, x0, y0) {
  const H = integrate('1/(' + hText + ')', 'y')
  const G = integrate(gText, 'x')
  const C = makeFunction(H, 'y')(y0) - makeFunction(G, 'x')(x0)
  return H + ' = ' + G + ' + ' + C.toFixed(12)
}` }],
    explain: [
      { code: 'function separableIVP(gText, hText, x0, y0) {', meaning: 'The solution of y′ = g(x)h(y) through (x0, y0), as an equation with C filled in.' },
      { code: "  const H = integrate('1/(' + hText + ')', 'y')", meaning: 'The y side, as in separable.' },
      { code: "  const G = integrate(gText, 'x')", meaning: 'The x side.' },
      { code: "  const C = makeFunction(H, 'y')(y0) - makeFunction(G, 'x')(x0)", meaning: 'Make both sides true at the starting point: C = H(y0) − G(x0).' },
      { code: "  return H + ' = ' + G + ' + ' + C.toFixed(12)", meaning: 'Write C with 12 decimals. toFixed never uses e-notation, which our parser would read as the constant e.' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = (x, y) => -x / y
drawSlopeField(ctx, view, f, colors.grid || colors.ink)
plotImplicit(ctx, view, makeEquation(separableIVP('-x', '1/y', 0, 4)), colors.curves[0])
drawPath(ctx, view, solveODE(rk4Step, f, 0, 4, 3.5, 60), colors.curves[1])`,
    tryIt: ["separableIVP('-x', '1/y', 0, 2)", "separableIVP('x', 'y', 0, 2)", "makeEquation(separableIVP('x', 'y', 0, 2))(1, 2 * Math.exp(0.5))", "separableIVP('cos(x)', 'y^2', 0, 1)", "solveODE(rk4Step, (x, y) => Math.cos(x) * y * y, 0, 1, 0.5, 50).at(-1)", '1 / (1 - Math.sin(0.5))'],
    checks: [
      { call: "makeEquation(separableIVP('x', 'y', 0, 2))(1, 2 * Math.exp(0.5))", expect: 0, tolerance: 1e-9, message: 'y = 2e^(x²/2) passes through (1, 2e^0.5).' },
      { call: "makeEquation(separableIVP('-x', '1/y', 0, 2))(2, 0)", expect: 0, tolerance: 1e-9, message: 'y′ = −x/y from (0, 2) is the circle of radius 2, through (2, 0).' },
    ],
    quiz: [
      { q: 'In the picture the RK4 path stops at x = 3.5 while the circle goes all the way round. Why can\'t RK4 continue to x = 4?', options: ['At x = 4 the slope −x/y is infinite (y = 0): the solution as a function y(x) ends', 'RK4 is too slow', '60 steps is too few', 'It could'], answer: 0, why: 'The implicit answer shows the whole circle; a function of x is only half of it.' },
      { q: 'y′ = cos(x) y², y(0) = 1 gives −1/y = sin x − 1, so y = 1/(1 − sin x). When does it blow up?', options: ['At x = π/2, where sin x = 1', 'Never', 'At x = 0', 'At x = π'], answer: 0, why: 'Nonlinear equations can blow up in finite time even with smooth f.' },
    ],
  },
  {
    id: 'gr-linear-ode', module: M, title: 'Linear equations: the integrating factor', minutes: 15,
    objective: 'Solve y′ + p(x)y = q(x) by multiplying by μ = e^(∫p), which turns the left side into one derivative.',
    why: { title: 'A clever multiplier', story: 'y′ + p(x)y = q(x) is not separable, but Euler and Johann Bernoulli found a trick: multiply through by μ(x) = e^(∫p). Then the left side is exactly (μy)′ by the product rule, and one integration finishes the job. Circuits with a resistor and an inductor, drugs clearing from the blood, and mixing tanks all lead to this equation.' },
    math: [
      'With $\\mu = e^{\\int p\\,dx}$, $\\mu\' = p\\mu$, so $(\\mu y)\' = \\mu y\' + p\\mu y = \\mu(y\' + py) = \\mu q$.',
      'Integrate from $x_0$: $\\mu(x)y(x) - \\mu(x_0)y_0 = \\int_{x_0}^x \\mu q$. Taking $\\mu(x_0) = 1$: $y = \\frac{y_0 + \\int_{x_0}^x \\mu(s)q(s)\\,ds}{\\mu(x)}$.',
      'We do both integrals with Simpson, so this works even when no formula exists. Example: y′ + y = x, y(0) = 1: μ = eˣ and $y = x - 1 + 2e^{-x}$.',
    ],
    notation: [{ tex: t`\mu(x) = e^{\int_{x_0}^x p}, \qquad y = \frac{1}{\mu}\left(y_0 + \int_{x_0}^x \mu q\right)`, say: 'The integrating factor and the solution formula.' }],
    predict: { question: 'y′ + 2y = 0, y(0) = 3. Solve with the integrating factor.', answer: 'μ = e^(2x), (μy)′ = 0, so μy = 3: y = 3e^(−2x).' },
    code: [{ append: `function linearSolution(p, q, x0, y0) {
  const mu = x => Math.exp(simpson(p, x0, x, 100))
  return x => (y0 + simpson(s => mu(s) * q(s), x0, x, 100)) / mu(x)
}` }],
    explain: [
      { code: 'function linearSolution(p, q, x0, y0) {', meaning: 'The solution of y′ + p(x)y = q(x) with y(x0) = y0, as a function of x.' },
      { code: '  const mu = x => Math.exp(simpson(p, x0, x, 100))', meaning: 'The integrating factor e^(∫p), integrated from x0 so that μ(x0) = 1.' },
      { code: '  return x => (y0 + simpson(s => mu(s) * q(s), x0, x, 100)) / mu(x)', meaning: 'The formula: start value plus the integral of μq, divided by μ. Simpson inside Simpson: slow-ish, but it needs no formula for anything.' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = (x, y) => x - y
drawSlopeField(ctx, view, f, colors.grid || colors.ink)
plotFunction(ctx, view, linearSolution(x => 1, x => x, 0, 1), colors.curves[0])
plotFunction(ctx, view, x => x - 1, colors.curves[3])`,
    tryIt: ['linearSolution(x => 1, x => x, 0, 1)(1)', '2 / Math.E', 'linearSolution(x => 2, x => 0, 0, 3)(1)', '3 * Math.exp(-2)', 'linearSolution(x => 1 / x, x => 1, 1, 0)(3)', 'solveODE(rk4Step, (x, y) => 1 - y / x, 1, 0, 3, 50).at(-1)'],
    checks: [
      { call: 'linearSolution(x => 1, x => x, 0, 1)(1)', expect: 2 / Math.E, tolerance: 1e-9, message: 'y = x − 1 + 2e^(−x) at x = 1 is 2/e.' },
      { call: 'linearSolution(x => 2, x => 0, 0, 3)(1)', expect: 3 * Math.exp(-2), tolerance: 1e-9, message: 'y′ + 2y = 0 from 3: 3e^(−2x).' },
    ],
    quiz: [
      { q: 'y′ + y/x = 1, y(1) = 0. μ = x, so (xy)′ = x. What is y(3)?', options: ['xy = x²/2 − 1/2, so y(3) = 4/3', '3', '0', '1'], answer: 0, why: 'Check with the try-it and with RK4.' },
      { q: 'In the picture, why do all solutions of y′ = x − y approach y = x − 1?', options: ['The 2e^(−x)-type term (Ce^(−x)) dies away, leaving x − 1', 'They cross it', 'Because the slope is 1', 'They do not'], answer: 0, why: 'The general solution is x − 1 + Ce^(−x).' },
    ],
  },
  {
    id: 'gr-growth-decay', module: M, title: 'Growth and decay', minutes: 12,
    objective: 'Model quantities that change at a rate proportional to their size, and compute doubling times and half-lives.',
    why: { title: 'From bacteria to carbon dating', story: 'A colony of bacteria grows faster the more bacteria there are. A lump of carbon-14 decays faster the more there is of it. Both obey y′ = ky, solved by y = y₀e^(kt). Willard Libby used the decay of carbon-14, half-life about 5730 years, to date ancient remains, and won the 1960 Nobel Prize for it.' },
    math: [
      '$y\' = ky$ with $y(0) = y_0$ has the solution $y = y_0e^{kt}$. k > 0: growth; k < 0: decay.',
      'The time to multiply by 2 (k > 0) or by 1/2 (k < 0) does not depend on y₀: $T = \\frac{\\ln 2}{|k|}$. That fixed doubling time is the mark of exponential change.',
      'Carbon-14: $k = -\\ln 2 / 5730$ per year. A bone with 25% of its carbon-14 left is two half-lives old: 11 460 years.',
    ],
    notation: [{ tex: t`y = y_0 e^{kt}, \qquad T_{1/2} = \frac{\ln 2}{|k|}`, say: 'Exponential change and its half-life or doubling time.' }],
    predict: { question: 'Bacteria double every 20 minutes. From 100, how many after 2 hours?', answer: '6 doublings: 100 · 2⁶ = 6400.' },
    code: [{ append: `function exponentialModel(y0, k) {
  return t => y0 * Math.exp(k * t)
}

function halfLife(k) {
  return Math.log(2) / Math.abs(k)
}` }],
    explain: [
      { code: 'function exponentialModel(y0, k) {', meaning: 'The solution of y′ = ky with y(0) = y0, as a function of time.' },
      { code: '  return t => y0 * Math.exp(k * t)', meaning: 'y0e^(kt). It satisfies the equation: its derivative is k times itself.' },
      { code: 'function halfLife(k) {', meaning: 'The halving time for decay, or the doubling time for growth.' },
      { code: '  return Math.log(2) / Math.abs(k)', meaning: 'Solve e^(|k|T) = 2: T = ln 2 / |k|.' },
    ],
    tryIt: ['exponentialModel(100, Math.log(2) / 20)(120)', 'halfLife(-Math.log(2) / 5730)', 'exponentialModel(1, -Math.log(2) / 5730)(11460)', 'Math.log(0.25) / (-Math.log(2) / 5730)', 'solveODE(rk4Step, (t, y) => 0.03 * y, 0, 100, 50, 50).at(-1)', 'exponentialModel(100, 0.03)(50)'],
    checks: [
      { call: 'exponentialModel(100, Math.log(2) / 20)(120)', expect: 6400, tolerance: 1e-9, message: '6 doublings of 100.' },
      { call: 'halfLife(-Math.log(2) / 5730)', expect: 5730, tolerance: 1e-9, message: 'The half-life of carbon-14.' },
    ],
    quiz: [
      { q: 'Money grows at 3% a year, continuously. About how long to double?', options: ['ln 2 / 0.03 ≈ 23 years', '33 years', '3 years', '100 years'], answer: 0, why: 'The "rule of 70": 70 / (percent rate).' },
    ],
  },
  {
    id: 'gr-cooling', module: M, title: 'Newton\'s law of cooling', minutes: 12,
    objective: 'Model an object cooling towards the room\'s temperature, and find the cooling rate from one measurement.',
    why: { title: 'The detective\'s clock', story: 'Newton noticed in 1701 that a hot object cools at a rate proportional to how much hotter it is than its surroundings. A cup of coffee cools fast at first, then slowly. Forensic scientists run the law backwards: from a body\'s temperature now and an hour later, they estimate when it was 37 °C.' },
    math: [
      '$T\' = -k(T - A)$, with A the surrounding temperature. Substituting u = T − A gives u′ = −ku, so $T = A + (T_0 - A)e^{-kt}$.',
      'One later measurement $T_1$ at time $t_1$ fixes k: $k = -\\frac{1}{t_1}\\ln\\frac{T_1 - A}{T_0 - A}$.',
      'The equilibrium T = A is stable: the phase line from the last module again.',
    ],
    notation: [{ tex: t`T(t) = A + (T_0 - A)e^{-kt}`, say: 'Newton\'s law of cooling, solved.' }],
    predict: { question: 'Coffee at 90 °C in a 20 °C room is 60 °C after 10 minutes. What is k?', answer: 'k = −ln(40/70)/10 ≈ 0.056 per minute.' },
    code: [{ append: `function coolingModel(T0, A, k) {
  return t => A + (T0 - A) * Math.exp(-k * t)
}

function coolingRate(T0, A, t1, T1) {
  return -Math.log((T1 - A) / (T0 - A)) / t1
}` }],
    explain: [
      { code: 'function coolingModel(T0, A, k) {', meaning: 'The temperature over time of an object starting at T0 in surroundings at A.' },
      { code: '  return t => A + (T0 - A) * Math.exp(-k * t)', meaning: 'The surroundings\' temperature plus a difference that decays exponentially.' },
      { code: 'function coolingRate(T0, A, t1, T1) {', meaning: 'The constant k, from one measurement T1 at time t1.' },
      { code: '  return -Math.log((T1 - A) / (T0 - A)) / t1', meaning: 'The fraction of the difference left is e^(−kt1); take logs and solve for k.' },
    ],
    picture: `const box = { xmin: -5, xmax: 75, ymin: 0, ymax: 100, width: view.width, height: view.height }
drawGraph(ctx, box, [])
const k = coolingRate(90, 20, 10, 60)
plotFunction(ctx, box, coolingModel(90, 20, k), colors.curves[0])
plotFunction(ctx, box, coolingModel(5, 20, k), colors.curves[1])
plotFunction(ctx, box, t => 20, colors.curves[3])`,
    tryIt: ['coolingRate(90, 20, 10, 60)', 'coolingModel(90, 20, coolingRate(90, 20, 10, 60))(30)', 'solveODE(rk4Step, (t, T) => -0.056 * (T - 20), 0, 90, 30, 30).at(-1)', 'Math.log((37 - 20) / (30 - 20)) / coolingRate(30, 20, 60, 28)'],
    checks: [
      { call: 'coolingRate(90, 20, 10, 60)', expect: -Math.log(40 / 70) / 10, tolerance: 1e-12, message: 'k = −ln(40/70)/10.' },
      { call: 'coolingModel(90, 20, 0.1)(0)', expect: 90, tolerance: 1e-12, message: 'At t = 0 the temperature is T0.' },
    ],
    quiz: [
      { q: 'The last try-it: a body at 30 °C in a 20 °C room is 28 °C an hour later. About how many minutes before the first reading was it 37 °C?', options: ['About 143 minutes (2.4 hours)', '7 minutes', '60 minutes', '1000 minutes'], answer: 0, why: 'k = −ln(8/10)/60; then (37 − 20)/(30 − 20) = e^(kT) gives T = ln(1.7)/k.' },
      { q: 'In the picture, a 5 °C drink warms to 20 °C with the same k. Why the same law?', options: ['T′ = −k(T − A) works from either side: the difference decays either way', 'It is a different law', 'Only cooling is modelled', 'Coincidence'], answer: 0, why: 'A stable equilibrium attracts from above and below.' },
    ],
  },
  {
    id: 'gr-logistic', module: M, title: 'Logistic growth', minutes: 14,
    objective: 'Model growth that slows as it approaches a limit, solve it exactly, and compare with RK4.',
    why: { title: 'Nothing grows forever', story: 'Pierre-François Verhulst objected in 1838 that populations cannot grow exponentially for ever: food and space run out. He slowed the growth rate in proportion to how full the habitat is. The resulting S-shaped curve fits yeast in a dish, the spread of a rumour, and the early adoption of new technology.' },
    math: [
      '$P\' = rP\\left(1 - \\frac PK\\right)$: nearly exponential while P is small, slowing to zero as P nears the **carrying capacity** K.',
      'It is separable. Partial fractions give $P(t) = \\frac{K}{1 + Ae^{-rt}}$ with $A = \\frac{K - P_0}{P_0}$.',
      'Growth is fastest at P = K/2, the **inflection point** of the S: before it the curve bends up, after it bends down.',
    ],
    notation: [{ tex: t`P(t) = \frac{K}{1 + \frac{K - P_0}{P_0} e^{-rt}}`, say: 'The logistic curve.' }],
    predict: { question: 'P₀ = 10, K = 1000, r = 0.5. Roughly when is growth fastest?', answer: 'When P = 500: 1 + 99e^(−0.5t) = 2, so t = 2 ln 99 ≈ 9.2.' },
    code: [{ append: `function logistic(P0, r, K) {
  const A = (K - P0) / P0
  return t => K / (1 + A * Math.exp(-r * t))
}` }],
    explain: [
      { code: 'function logistic(P0, r, K) {', meaning: 'The solution of P′ = rP(1 − P/K) with P(0) = P0.' },
      { code: '  const A = (K - P0) / P0', meaning: 'The constant that makes P(0) = K/(1 + A) equal P0.' },
      { code: '  return t => K / (1 + A * Math.exp(-r * t))', meaning: 'As t grows, e^(−rt) → 0 and P → K.' },
    ],
    picture: `const box = { xmin: -2, xmax: 22, ymin: -100, ymax: 1150, width: view.width, height: view.height }
drawGraph(ctx, box, [])
plotFunction(ctx, box, logistic(10, 0.5, 1000), colors.curves[0])
plotFunction(ctx, box, exponentialModel(10, 0.5), colors.curves[3])
for (const [t, P] of solveODE(rk4Step, (t, P) => 0.5 * P * (1 - P / 1000), 0, 10, 20, 20)) dot(ctx, toScreenX(t, box), toScreenY(P, box), colors.curves[1])`,
    tryIt: ['logistic(10, 0.5, 1000)(9.19)', '2 * Math.log(99)', 'solveODE(rk4Step, (t, P) => 0.5 * P * (1 - P / 1000), 0, 10, 20, 40).at(-1)', 'logistic(10, 0.5, 1000)(20)', 'logistic(1500, 0.5, 1000)(5)'],
    checks: [
      { call: 'logistic(10, 0.5, 1000)(0)', expect: 10, tolerance: 1e-9, message: 'P(0) = P0.' },
      { call: 'logistic(10, 0.5, 1000)(2 * Math.log(99))', expect: 500, tolerance: 1e-9, message: 'P = K/2 at t = ln(A)/r = 2 ln 99.' },
    ],
    quiz: [
      { q: 'In the picture, the exponential curve and the logistic curve agree at first and then part. When?', options: ['While P is small compared with K, the factor 1 − P/K is close to 1', 'Never', 'After P passes K', 'Only at t = 0'], answer: 0, why: 'Early logistic growth looks exponential, which is why early growth data cannot tell you K.' },
      { q: 'Starting above capacity, logistic(1500, 0.5, 1000)…', options: ['falls towards 1000', 'grows', 'falls to 0', 'stays at 1500'], answer: 0, why: 'K is a stable equilibrium.' },
    ],
    explainBack: { prompt: 'Explain the module\'s exact methods for first-order equations, and how we know their answers are right.', model: 'A candidate solution can always be checked by differentiating it (derive) and comparing with f(x, y(x)). Separable equations y′ = g(x)h(y) are solved by moving the y terms to one side: ∫dy/h(y) = ∫g(x)dx + C, with both integrals from the symbolic integrator; this is the chain rule run backwards, and the answer is often an implicit equation, drawn with plotImplicit. An initial point fixes C = H(y0) − G(x0). Linear equations y′ + py = q become (μy)′ = μq after multiplying by μ = e^(∫p), because μ′ = pμ makes the left side a product-rule derivative; one integration then gives y. Models: y′ = ky gives exponential growth or decay with a fixed doubling time ln2/|k|; cooling T′ = −k(T − A) is the same after shifting by A; logistic P′ = rP(1 − P/K) grows like an exponential at first and levels off at K. Each exact answer was compared with RK4, which uses a completely different method, and they agreed.' },
  },
]
