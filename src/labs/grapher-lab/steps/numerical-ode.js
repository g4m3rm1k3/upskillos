// Slope fields and numerical solutions, in ode.js: Part 6 (differential equations) begins. Slope fields, Euler's
// method, measuring a method's order, Heun and RK4, drawing solution curves, and equilibria of autonomous
// equations. Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Slope fields and numerical solutions'

const BOX = `const box = { xmin: -2.2, xmax: 2.6, ymin: -0.2, ymax: 2.8, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const numericalOde = [
  {
    id: 'gr-slope-field', module: M, title: 'A differential equation is a field of slopes', minutes: 12,
    objective: 'Draw dy/dx = f(x, y) as a short line segment of slope f(x, y) at each point of a grid.',
    why: { title: 'Laws of change', story: 'Newton\'s great discovery was that nature states its laws as rates of change: how fast a population grows, a body cools, a planet\'s velocity turns. dy/dx = f(x, y) does not tell you y; it tells you the slope y must have wherever it goes. Draw those slopes everywhere and the solutions appear as curves that follow them, like iron filings tracing a magnet\'s field.' },
    math: [
      'A **first-order differential equation** $y\' = f(x, y)$ gives the slope of the unknown curve at every point (x, y).',
      'A **solution** is a function y(x) whose slope at each of its points is f there. Through each starting point $(x_0, y_0)$ runs one solution: the **initial value problem**.',
      'The **slope field** draws a little segment of slope f(x, y) at each grid point. Solutions are the curves tangent to every segment they pass.',
    ],
    notation: [{ tex: t`\frac{dy}{dx} = f(x, y), \qquad y(x_0) = y_0`, say: 'An initial value problem.' }],
    predict: { question: 'What does the slope field of y′ = y look like?', answer: 'Flat along the x-axis (y = 0), steeper and steeper further up, and steep downward below. Solutions: y = Ce^x.' },
    code: [{ append: `function drawSlopeField(ctx, view, f, color) {
  const s = (view.xmax - view.xmin) / 24
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  for (let x = view.xmin + s / 2; x < view.xmax; x = x + s) {
    for (let y = view.ymin + s / 2; y < view.ymax; y = y + s) {
      const [dx, dy] = scale(0.35 * s, unit([1, f(x, y)]))
      if (Number.isFinite(dy)) line(ctx, toScreenX(x - dx, view), toScreenY(y - dy, view), toScreenX(x + dx, view), toScreenY(y + dy, view))
    }
  }
}` }],
    explain: [
      { code: 'function drawSlopeField(ctx, view, f, color) {', meaning: 'Draw the slopes of y′ = f(x, y) as short segments across the view.' },
      { code: '  const s = (view.xmax - view.xmin) / 24', meaning: 'The grid spacing: 24 segments across.' },
      { code: '  ctx.strokeStyle = color', meaning: 'One colour for all of them…' },
      { code: '  ctx.lineWidth = 1.5', meaning: '…and a thin line, so the solution curves drawn later stand out.' },
      { code: '  for (let x = view.xmin + s / 2; x < view.xmax; x = x + s) {', meaning: 'Columns, centred in their grid squares.' },
      { code: '    for (let y = view.ymin + s / 2; y < view.ymax; y = y + s) {', meaning: 'Rows.' },
      { code: '      const [dx, dy] = scale(0.35 * s, unit([1, f(x, y)]))', meaning: 'A step of slope f(x, y) is the direction (1, f). Make it length 1 (unit), then 0.35 of a square: every segment is the same length, steep or flat.' },
      { code: '      if (Number.isFinite(dy)) line(ctx, toScreenX(x - dx, view), toScreenY(y - dy, view), toScreenX(x + dx, view), toScreenY(y + dy, view))', meaning: 'Draw from half a segment before the point to half after it, so it is centred. Skip points where f is undefined.' },
    ],
    picture: `drawGraph(ctx, view, [])
drawSlopeField(ctx, view, (x, y) => x - y, colors.curves[0])`,
    tryIt: ['drawSlopeField(ctx, view, (x, y) => y, colors.curves[1])', 'drawSlopeField(ctx, view, (x, y) => -x / y, colors.curves[2])', 'drawSlopeField(ctx, view, (x, y) => Math.sin(x) - y / 3, colors.curves[3])'],
    checks: [
      { call: 'record(ctx => drawSlopeField(ctx, view, (x, y) => 1, "red")).filter(op => op[0] === "moveTo").length', expect: 360, message: 'One segment per grid square: 24 across and 15 down in the standard view.' },
      { call: '(ops => { const m = ops.filter(op => op[0] === "moveTo"); const l = ops.filter(op => op[0] === "lineTo"); return m.length > 0 && m.every((op, i) => op[2] === l[i][2]) })(record(ctx => drawSlopeField(ctx, view, (x, y) => 0, "red")))', expect: true, message: 'Slope 0 must give flat segments.' },
    ],
    quiz: [
      { q: 'In the picture (y′ = x − y), along which line are the segments flat?', options: ['y = x, where x − y = 0', 'y = 0', 'x = 0', 'Nowhere'], answer: 0, why: 'The curve where f = 0 is called a nullcline: solutions cross it with a level tangent.' },
      { q: 'The field of y′ = −x/y shows circles. Why?', options: ['Slope −x/y is at right angles to the radius (x, y), and curves at right angles to the radius are circles', 'Because x² + y² appears', 'Coincidence', 'It shows lines'], answer: 0, why: 'Separating gives y dy = −x dx, so x² + y² = C: the next module solves such equations exactly.' },
    ],
    recall: [
      { q: 'What is the tangent line of f at a?', a: 'y = f(a) + f′(a)(x − a): the line through the point with the curve\'s slope.' },
      { q: 'What does drawPath do with a NaN point?', a: 'Lifts the pen: it starts a new piece at the next finite point.' },
      { q: 'What does unit(v) return?', a: 'v scaled to length 1, same direction.' },
      { q: 'What does simpson\'s error do when the number of strips doubles?', a: 'It falls about 16 times (it is fourth order).' },
    ],
  },
  {
    id: 'gr-euler', module: M, title: 'Euler\'s method: follow the slope', minutes: 14,
    objective: 'Build a solution step by step, walking a short way along the slope and looking again.',
    why: { title: 'The simplest idea that works', story: 'Euler, in 1768, wanted solutions to equations nobody could solve by formula. His idea: stand at the starting point, read the slope, walk a short way along it, read the slope again, repeat. The path is a polygon that hugs the true solution, closer the shorter the steps. Every solver used today, from weather forecasts to game physics, is a refinement of it.' },
    math: [
      'With step h: $x_{k+1} = x_k + h$, $y_{k+1} = y_k + h\\,f(x_k, y_k)$. Each step follows the tangent line.',
      'For y′ = y, y(0) = 1: each step multiplies y by (1 + h). With h = 1/n, at x = 1 that is $(1 + 1/n)^n$, Euler\'s own route to e.',
      'We write the method as a **step function** (f, x, y, h) → next y, and one **solveODE** that runs any step function. Better methods only change the step.',
    ],
    notation: [{ tex: t`y_{k+1} = y_k + h\,f(x_k, y_k)`, say: 'Euler\'s method.' }],
    predict: { question: 'y′ = y, y(0) = 1, h = 0.25. Euler\'s y at x = 1?', answer: '1.25⁴ = 2.4414. The true value is e ≈ 2.7183: Euler falls short because the curve bends up away from each tangent.' },
    code: [{ append: `function eulerStep(f, x, y, h) {
  return y + h * f(x, y)
}

function solveODE(step, f, x0, y0, x1, n) {
  const h = (x1 - x0) / n
  const points = [[x0, y0]]
  for (let i = 0; i < n; i = i + 1) {
    const [x, y] = points[i]
    points.push([x0 + (i + 1) * h, step(f, x, y, h)])
  }
  return points
}` }],
    explain: [
      { code: 'function eulerStep(f, x, y, h) {', meaning: 'One step of Euler\'s method: from (x, y), where is y after moving h in x?' },
      { code: '  return y + h * f(x, y)', meaning: 'Rise = slope × run, using the slope at the start of the step.' },
      { code: 'function solveODE(step, f, x0, y0, x1, n) {', meaning: 'Solve y′ = f from (x0, y0) to x1 in n steps of any step function; return the points.' },
      { code: '  const h = (x1 - x0) / n', meaning: 'The step size. If x1 < x0 it is negative and we solve backwards.' },
      { code: '  const points = [[x0, y0]]', meaning: 'The path so far: the start.' },
      { code: '  for (let i = 0; i < n; i = i + 1) {', meaning: 'n steps.' },
      { code: '    const [x, y] = points[i]', meaning: 'The current point.' },
      { code: '    points.push([x0 + (i + 1) * h, step(f, x, y, h)])', meaning: 'The next point. x is computed afresh from x0 rather than by adding h repeatedly, so rounding errors do not pile up.' },
      { code: '  return points', meaning: 'Every point, start included, so we can draw the path or read the last one.' },
    ],
    picture: `${BOX}
drawSlopeField(ctx, box, (x, y) => y, colors.grid || colors.ink)
plotFunction(ctx, box, Math.exp, colors.curves[0])
drawPath(ctx, box, solveODE(eulerStep, (x, y) => y, 0, 1, 1, 4), colors.curves[1])
for (const [x, y] of solveODE(eulerStep, (x, y) => y, 0, 1, 1, 4)) dot(ctx, toScreenX(x, box), toScreenY(y, box), colors.curves[1])`,
    tryIt: ['solveODE(eulerStep, (x, y) => y, 0, 1, 1, 4)', 'solveODE(eulerStep, (x, y) => y, 0, 1, 1, 100).at(-1)', 'solveODE(eulerStep, (x, y) => y, 0, 1, 1, 10000).at(-1)', 'Math.E', 'solveODE(eulerStep, (x, y) => x - y, 0, 1, 2, 8)'],
    checks: [
      { call: 'solveODE(eulerStep, (x, y) => y, 0, 1, 1, 4).at(-1)', expect: [1, 2.44140625], tolerance: 1e-12, message: '(1.25)⁴ at x = 1.' },
      { call: 'solveODE(eulerStep, (x, y) => 2 * x, 0, 0, 1, 2)', expect: [[0, 0], [0.5, 0], [1, 0.5]], tolerance: 1e-12, message: 'Slope 2x: the first step reads slope 0, the second slope 1.' },
    ],
    quiz: [
      { q: 'For y′ = y, why does Euler always come out too low?', options: ['The solution bends upward, away from every tangent line Euler follows', 'h is negative', 'Rounding', 'It comes out too high'], answer: 0, why: 'Following a tangent of a convex curve stays below it.' },
      { q: 'Why does eulerStep take f, x, y, h, even though Euler uses only f(x, y)?', options: ['So every method has the same shape and solveODE can run any of them', 'For speed', 'h is needed for the rise', 'Both A and C'], answer: 3, why: 'h is used, and the shared shape lets later methods slot straight in.' },
    ],
  },
  {
    id: 'gr-ode-order', module: M, title: 'How fast does the error shrink?', minutes: 12,
    objective: 'Measure a method\'s order: halve the step, and see by what power of 2 the error falls.',
    why: { title: 'Accuracy you can count on', story: 'Doubling the work should buy accuracy, but how much? If halving h halves the error, ten more digits cost 10¹⁰ times the work. If halving h divides the error by 16, they cost only about 300 times. That exponent is a method\'s order, and it is the first thing anyone asks about a solver.' },
    math: [
      'A method has **order p** if its error at a fixed x is about $Ch^p$. Halve h and the error falls by $2^p$.',
      'So $p \\approx \\log_2\\frac{E(n)}{E(2n)}$, measured on a problem with a known answer.',
      'Euler has order 1: each step makes an error of about $h^2$ (the tangent line misses by the curvature), and there are 1/h steps.',
    ],
    notation: [{ tex: t`E(h) \approx C h^p \implies p \approx \log_2 \frac{E(h)}{E(h/2)}`, say: 'Estimating the order from two runs.' }],
    predict: { question: 'Euler on y′ = y to x = 1 with 20 steps has error 0.0650. About what with 40 steps?', answer: 'About half: 0.0332. Order 1.' },
    code: [{ append: `function errorOf(step, f, x0, y0, x1, n, exact) {
  return Math.abs(solveODE(step, f, x0, y0, x1, n).at(-1)[1] - exact)
}

function orderOf(step, f, x0, y0, x1, exact) {
  return Math.log2(errorOf(step, f, x0, y0, x1, 20, exact) / errorOf(step, f, x0, y0, x1, 40, exact))
}` }],
    explain: [
      { code: 'function errorOf(step, f, x0, y0, x1, n, exact) {', meaning: 'How far the method\'s final y is from the exact value, using n steps.' },
      { code: '  return Math.abs(solveODE(step, f, x0, y0, x1, n).at(-1)[1] - exact)', meaning: 'The last point\'s y, minus the truth, made positive. at(-1) is the last element.' },
      { code: 'function orderOf(step, f, x0, y0, x1, exact) {', meaning: 'Estimate the method\'s order from runs with 20 and with 40 steps.' },
      { code: '  return Math.log2(errorOf(step, f, x0, y0, x1, 20, exact) / errorOf(step, f, x0, y0, x1, 40, exact))', meaning: 'By what power of 2 the error fell when h was halved.' },
    ],
    tryIt: ['errorOf(eulerStep, (x, y) => y, 0, 1, 1, 20, Math.E)', 'errorOf(eulerStep, (x, y) => y, 0, 1, 1, 40, Math.E)', 'orderOf(eulerStep, (x, y) => y, 0, 1, 1, Math.E)', 'orderOf(eulerStep, (x, y) => -2 * x * y, 0, 1, 1, Math.exp(-1))'],
    checks: [
      { call: 'orderOf(eulerStep, (x, y) => y, 0, 1, 1, Math.E)', expect: 1, tolerance: 0.05, message: 'Euler is first order: halving h halves the error.' },
      { call: 'errorOf(eulerStep, (x, y) => y, 0, 1, 1, 4, Math.E)', expect: Math.E - 2.44140625, tolerance: 1e-12, message: 'The error with 4 steps is e − 1.25⁴.' },
    ],
    quiz: [
      { q: 'To get 6 correct digits with Euler on y′ = y, roughly how many steps?', options: ['About a million (error ≈ 1.4h)', 'About 100', 'About 6', '1000'], answer: 0, why: 'Order 1 needs h ≈ 10⁻⁶. The next two steps do far better.' },
    ],
  },
  {
    id: 'gr-heun', module: M, title: 'Heun\'s method: average two slopes', minutes: 12,
    objective: 'Improve Euler by taking a trial step, reading the slope at its end, and using the average slope.',
    why: { title: 'Look before you leap', story: 'Euler uses the slope at the start of the step all the way across, though the slope changes. Karl Heun, around 1900, suggested a trial step to see what the slope will be at the far end, then using the average of the two. It is the trapezoid rule for differential equations, and its error falls four times when h halves.' },
    math: [
      '$k_1 = f(x, y)$ (slope now), $k_2 = f(x + h, y + hk_1)$ (slope at the end of a trial Euler step), then $y_{\\text{new}} = y + h\\frac{k_1 + k_2}{2}$.',
      'If f depends only on x this is exactly the trapezoid rule for $\\int f\\,dx$.',
      'Two slope evaluations per step instead of one, but order 2 instead of 1.',
    ],
    notation: [{ tex: t`y_{k+1} = y_k + \frac h2\big(f(x_k, y_k) + f(x_k + h,\ y_k + h f(x_k, y_k))\big)`, say: 'Heun\'s method, also called improved Euler.' }],
    predict: { question: 'Heun on y′ = y, one step h = 1 from y = 1?', answer: 'k₁ = 1, trial y = 2, k₂ = 2; y = 1 + 1.5 = 2.5. Euler gave 2, the truth is 2.718.' },
    code: [{ append: `function heunStep(f, x, y, h) {
  const k1 = f(x, y)
  const k2 = f(x + h, y + h * k1)
  return y + h * (k1 + k2) / 2
}` }],
    explain: [
      { code: 'function heunStep(f, x, y, h) {', meaning: 'One step of Heun\'s method, the same shape as eulerStep.' },
      { code: '  const k1 = f(x, y)', meaning: 'The slope where we are.' },
      { code: '  const k2 = f(x + h, y + h * k1)', meaning: 'The slope at the end of a trial Euler step.' },
      { code: '  return y + h * (k1 + k2) / 2', meaning: 'Step with the average of the two slopes.' },
    ],
    tryIt: ['solveODE(heunStep, (x, y) => y, 0, 1, 1, 1)', 'orderOf(heunStep, (x, y) => y, 0, 1, 1, Math.E)', 'errorOf(heunStep, (x, y) => y, 0, 1, 1, 20, Math.E)', 'errorOf(eulerStep, (x, y) => y, 0, 1, 1, 20, Math.E)'],
    checks: [
      { call: 'solveODE(heunStep, (x, y) => y, 0, 1, 1, 1).at(-1)[1]', expect: 2.5, tolerance: 1e-12, message: 'One step: 1 + (1 + 2)/2.' },
      { call: 'orderOf(heunStep, (x, y) => y, 0, 1, 1, Math.E)', expect: 2, tolerance: 0.05, message: 'Heun is second order.' },
    ],
    quiz: [
      { q: 'With 20 steps, Heun\'s error is about 0.001 and Euler\'s 0.065, for twice the slope evaluations. Worth it?', options: ['Yes: 60 times more accurate for 2 times the work', 'No', 'Only for linear equations', 'They are equal'], answer: 0, why: 'And the gap grows as h shrinks: h² against h.' },
    ],
  },
  {
    id: 'gr-rk4', module: M, title: 'Runge–Kutta 4: the workhorse', minutes: 14,
    objective: 'Combine four slopes with weights 1, 2, 2, 1 for a fourth-order method.',
    why: { title: 'Simpson for differential equations', story: 'Carl Runge and Wilhelm Kutta found around 1900 that sampling the slope four times in a step, cleverly, cancels the error up to h⁴. Their method became so standard that "RK4" needs no explanation to any engineer. It is Simpson\'s rule in disguise: weights 1, 4, 1 with the middle split in two.' },
    math: [
      '$k_1 = f(x, y)$, $k_2 = f(x + \\tfrac h2, y + \\tfrac h2 k_1)$, $k_3 = f(x + \\tfrac h2, y + \\tfrac h2 k_2)$, $k_4 = f(x + h, y + hk_3)$.',
      '$y_{\\text{new}} = y + \\frac h6(k_1 + 2k_2 + 2k_3 + k_4)$: the start, two estimates of the middle, and the end.',
      'If f depends only on x, $k_2 = k_3$ and this is exactly Simpson: $\\frac h6(f_0 + 4f_{1/2} + f_1)$. Order 4: halve h, error ÷ 16.',
    ],
    notation: [{ tex: t`y_{k+1} = y_k + \frac h6\,(k_1 + 2k_2 + 2k_3 + k_4)`, say: 'The classical Runge–Kutta method.' }],
    predict: { question: 'RK4 on y′ = y to x = 1 with only 10 steps: how many correct digits?', answer: 'About 6: error about 2 × 10⁻⁶.' },
    code: [{ append: `function rk4Step(f, x, y, h) {
  const k1 = f(x, y)
  const k2 = f(x + h / 2, y + h * k1 / 2)
  const k3 = f(x + h / 2, y + h * k2 / 2)
  const k4 = f(x + h, y + h * k3)
  return y + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
}` }],
    explain: [
      { code: 'function rk4Step(f, x, y, h) {', meaning: 'One step of the classical Runge–Kutta method.' },
      { code: '  const k1 = f(x, y)', meaning: 'The slope at the start.' },
      { code: '  const k2 = f(x + h / 2, y + h * k1 / 2)', meaning: 'The slope at the middle, reached with k1.' },
      { code: '  const k3 = f(x + h / 2, y + h * k2 / 2)', meaning: 'The slope at the middle again, reached with the better slope k2.' },
      { code: '  const k4 = f(x + h, y + h * k3)', meaning: 'The slope at the end, reached with k3.' },
      { code: '  return y + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6', meaning: 'A weighted average slope: the middle counts four times in all, as in Simpson.' },
    ],
    tryIt: ['solveODE(rk4Step, (x, y) => y, 0, 1, 1, 10).at(-1)', 'Math.E', 'orderOf(rk4Step, (x, y) => y, 0, 1, 1, Math.E)', 'solveODE(rk4Step, (x, y) => Math.cos(x), 0, 0, Math.PI / 2, 2).at(-1)', 'simpson(Math.cos, 0, Math.PI / 2, 4)'],
    checks: [
      { call: 'solveODE(rk4Step, (x, y) => y, 0, 1, 1, 1).at(-1)[1]', expect: 1 + 1 + 1 / 2 + 1 / 6 + 1 / 24, tolerance: 1e-12, message: 'One RK4 step on y′ = y matches the Taylor series to h⁴: 1 + 1 + 1/2 + 1/6 + 1/24.' },
      { call: 'orderOf(rk4Step, (x, y) => y, 0, 1, 1, Math.E)', expect: 4, tolerance: 0.1, message: 'RK4 is fourth order.' },
    ],
    quiz: [
      { q: 'One RK4 step on y′ = y gives 1 + 1 + 1/2 + 1/6 + 1/24. Why is that a good sign?', options: ['It is e¹ = Σ 1/k! up to the h⁴ term: matching Taylor to order 4', 'It is exactly e', 'It is Euler', 'Coincidence'], answer: 0, why: 'A method of order p matches the Taylor series of the solution through h^p.' },
      { q: 'For y′ = cos x, RK4 with 2 steps equals simpson with 4 strips. Why?', options: ['With f depending only on x, k₂ = k₃, and each step is Simpson on one pair of half-strips', 'Coincidence', 'Both are exact', 'cos is special'], answer: 0, why: 'Solving y′ = g(x) is integrating g.' },
    ],
  },
  {
    id: 'gr-draw-solution', module: M, title: 'Drawing solution curves', minutes: 12,
    objective: 'Draw the solution through any point, both forwards and backwards, across the whole view.',
    why: { title: 'Seeing every solution at once', story: 'Nobody looks at one solution in isolation. Draw a family of them on the slope field and the behaviour jumps out: they all approach a line, or fly apart, or spiral in. This is how Poincaré, in the 1880s, began to study equations by the shape of their solutions rather than by formulas.' },
    math: [
      'From $(x_0, y_0)$ solve forwards to the right edge and backwards (negative h) to the left edge, then join the two halves.',
      'Some solutions blow up: y′ = y² from y(0) = 1 is y = 1/(1 − x), infinite at x = 1. Points beyond a large size are dropped, so the pen lifts there.',
    ],
    notation: [{ tex: t`y' = x - y: \quad y = x - 1 + Ce^{-x}`, say: 'Every solution approaches the line y = x − 1.' }],
    predict: { question: 'y′ = x − y: what happens to all solutions as x grows?', answer: 'They approach y = x − 1: the Ce^(−x) part dies away.' },
    code: [{ append: `function drawSolution(ctx, view, f, x0, y0, color) {
  const forward = solveODE(rk4Step, f, x0, y0, view.xmax, 400)
  const backward = solveODE(rk4Step, f, x0, y0, view.xmin, 400)
  const points = backward.reverse().concat(forward)
  drawPath(ctx, view, points.map(([x, y]) => (Math.abs(y) < 1e6 ? [x, y] : [x, NaN])), color)
}` }],
    explain: [
      { code: 'function drawSolution(ctx, view, f, x0, y0, color) {', meaning: 'Draw the solution of y′ = f through (x0, y0) across the whole view.' },
      { code: '  const forward = solveODE(rk4Step, f, x0, y0, view.xmax, 400)', meaning: 'RK4 to the right edge.' },
      { code: '  const backward = solveODE(rk4Step, f, x0, y0, view.xmin, 400)', meaning: 'RK4 to the left edge: x1 < x0, so h is negative and it steps backwards.' },
      { code: '  const points = backward.reverse().concat(forward)', meaning: 'Turn the backward points round so they run left to right, then add the forward ones.' },
      { code: '  drawPath(ctx, view, points.map(([x, y]) => (Math.abs(y) < 1e6 ? [x, y] : [x, NaN])), color)', meaning: 'Draw it, replacing values that have blown up by NaN so the pen lifts.' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = (x, y) => x - y
drawSlopeField(ctx, view, f, colors.grid || colors.ink)
for (const y0 of [-5, -2, 0, 2, 5]) drawSolution(ctx, view, f, 0, y0, colors.curves[(y0 + 5) % 5])`,
    tryIt: ['drawSolution(ctx, view, (x, y) => y * y, 0, 1, colors.curves[1])', 'drawSolution(ctx, view, (x, y) => -x / y, 3, 0.01, colors.curves[2])', 'drawSolution(ctx, view, (x, y) => Math.sin(x) - y / 3, 0, 0, colors.curves[3])'],
    checks: [
      { call: 'record(ctx => drawSolution(ctx, view, (x, y) => 0, 0, 2, "red")).filter(op => op[0] === "lineTo").every(op => Math.abs(op[2] - toScreenY(2, view)) < 1e-9)', expect: true, message: 'y′ = 0 from y = 2 is the flat line y = 2.' },
      { call: 'record(ctx => drawSolution(ctx, view, (x, y) => 0, 0, 2, "red")).filter(op => op[0] === "lineTo").length >= 800', expect: true, message: 'Draw both halves, 400 steps each.' },
    ],
    quiz: [
      { q: 'The solution of y′ = −x/y from (3, 0.01) stops near the x-axis. Why?', options: ['It is a circle, and where y = 0 the slope is infinite: the solution as a function y(x) ends there', 'RK4 failed', 'The view is too small', 'Rounding'], answer: 0, why: 'A function of x can only be the upper or lower half of a circle.' },
    ],
  },
  {
    id: 'gr-equilibria', module: M, title: 'Equilibria and the phase line', minutes: 14,
    objective: 'For y′ = g(y), find the constant solutions and decide whether nearby solutions return to them.',
    why: { title: 'Where things settle', story: 'A ball in a bowl settles at the bottom; a pencil balanced on its tip falls. Both are equilibria, but only one is stable. When the law of change depends only on the state, y′ = g(y), as for populations and cooling, the long-run story is told by the zeros of g and the sign of g′ there.' },
    math: [
      'An equation $y\' = g(y)$ with no x is **autonomous**. Where $g(y^*) = 0$, the constant $y = y^*$ is a solution: an **equilibrium**.',
      'Between equilibria y only rises (g > 0) or only falls (g < 0). If $g\'(y^*) < 0$, g is positive just below and negative just above, so nearby solutions move towards y*: **stable**. If $g\'(y^*) > 0$: **unstable**.',
      'Logistic growth $y\' = y(1 - y)$: y* = 0 is unstable, y* = 1 (the carrying capacity) is stable.',
    ],
    notation: [{ tex: t`g(y^*) = 0, \quad g'(y^*) < 0 \implies \text{stable}`, say: 'An equilibrium, and the test for stability.' }],
    predict: { question: 'y′ = y² − 4. Equilibria and their stability?', answer: '±2. g′ = 2y: at −2, g′ = −4 (stable); at 2, g′ = 4 (unstable).' },
    code: [{ append: `function equilibria(g) {
  return roots(g, { xmin: -10.001, xmax: 10, width: 2000 }).map(y => ({
    y: y,
    stable: derivative(g, y) < 0,
  }))
}` }],
    explain: [
      { code: 'function equilibria(g) {', meaning: 'The equilibria of y′ = g(y) between −10 and 10, each with its stability.' },
      { code: '  return roots(g, { xmin: -10.001, xmax: 10, width: 2000 }).map(y => ({', meaning: 'The zeros of g, from the root finder of Module 6 (the odd −10.001 keeps the grid off whole numbers). For each, build an object…' },
      { code: '    y: y,', meaning: '…holding the equilibrium value…' },
      { code: '    stable: derivative(g, y) < 0,', meaning: '…and whether it is stable: g decreasing through zero.' },
      { code: '  }))', meaning: 'Close the object, the arrow function and map.' },
    ],
    picture: `drawGraph(ctx, view, [])
const g = y => y * (1 - y / 4)
const f = (x, y) => g(y)
drawSlopeField(ctx, view, f, colors.grid || colors.ink)
for (const y0 of [-0.3, 0.5, 2, 6]) drawSolution(ctx, view, f, -6, y0, colors.curves[1])
for (const e of equilibria(g)) plotFunction(ctx, view, x => e.y, e.stable ? colors.curves[0] : colors.curves[3])`,
    tryIt: ['equilibria(y => y * (1 - y))', 'equilibria(y => y * y - 4)', 'equilibria(y => Math.sin(y))', 'equilibria(y => -(y - 3))'],
    checks: [
      { call: 'equilibria(y => y * y - 4).map(e => [Math.round(e.y * 1e9) / 1e9, e.stable])', expect: [[-2, true], [2, false]], message: '−2 is stable (g′ = −4), 2 unstable (g′ = 4).' },
      { call: 'equilibria(y => -(y - 3)).length', expect: 1, message: 'Newton cooling towards 3 has one equilibrium.' },
    ],
    quiz: [
      { q: 'In the picture (logistic growth to 4), what happens to a population starting at 6?', options: ['It falls to 4: above the capacity, g < 0', 'It grows forever', 'It falls to 0', 'It stays at 6'], answer: 0, why: '4 is stable from both sides.' },
      { q: 'And the solution starting at −0.3?', options: ['It falls away from 0, faster and faster: 0 is unstable', 'It rises to 0', 'It rises to 4', 'It stays'], answer: 0, why: 'g(−0.3) < 0. (A negative population is not physical, but the maths shows why 0 repels.)' },
    ],
    explainBack: { prompt: 'Explain how the module solves y′ = f(x, y) numerically, and why RK4 is so much better than Euler.', model: 'A differential equation gives the slope of the solution at every point, drawn as a slope field. Euler\'s method starts at the initial point and repeatedly steps along the current slope: y + h f(x, y). It follows tangent lines, so each step misses the curve by about h², and over 1/h steps the error is about h: first order. solveODE runs any step function, so better methods only replace the step. Heun averages the slope at the start and at the end of a trial step (the trapezoid idea): order 2. RK4 samples four slopes, start, middle twice and end, and weights them 1, 2, 2, 1 (Simpson\'s idea): order 4. We measured the order by halving h and taking log₂ of the error ratio: 1, 2 and 4. So halving h makes RK4 sixteen times more accurate, and 10 steps already give six digits where Euler would need about a million. For autonomous equations y′ = g(y), the zeros of g are equilibria, stable where g′ < 0.' },
  },
]
