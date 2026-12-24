// Optimization in several variables, in multi.js: the Jacobian, Newton's method for systems (Part 4's
// solveSystem inside Part 2's Newton), critical points, the second derivative test, gradient descent and
// Lagrange multipliers. Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Optimization in several variables'

const BOX = `const box = { xmin: -5, xmax: 5, ymin: -3.125, ymax: 3.125, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const optimization = [
  {
    id: 'gr-jacobian', module: M, title: 'The Jacobian: a derivative that is a matrix', minutes: 14,
    objective: 'Find the derivative of a map that takes several numbers to several numbers, as a matrix of partials.',
    why: { title: 'Tangent lines for maps', story: 'A function of one variable is nearly a line close up: f(a) + f′(a)h. A map from the plane to the plane, like (x, y) ↦ (x² − y, xy), is nearly a linear map close up, and Part 4 showed every linear map is a matrix. That matrix of partial derivatives is named after Carl Jacobi, who used its determinant in the 1840s. Newton\'s method, change of variables and neural networks all run on it.' },
    math: [
      'For $F(x, y) = (F_1, F_2)$, the **Jacobian** is $J = \\begin{pmatrix} \\partial F_1/\\partial x & \\partial F_1/\\partial y \\\\ \\partial F_2/\\partial x & \\partial F_2/\\partial y \\end{pmatrix}$.',
      'Column j is how the output moves when input j is nudged: $\\frac{F(\\mathbf p + h\\mathbf e_j) - F(\\mathbf p - h\\mathbf e_j)}{2h}$, a central difference on a whole vector.',
      'Close to p: $F(\\mathbf p + \\mathbf d) \\approx F(\\mathbf p) + J\\mathbf d$. The tangent plane was the one-output case: its J is the gradient as a single row.',
      'The Jacobian of the gradient is the Hessian: the second derivative is the derivative of the first.',
    ],
    notation: [{ tex: t`F(\mathbf p + \mathbf d) \approx F(\mathbf p) + J(\mathbf p)\,\mathbf d`, say: 'F near p is F at p plus the Jacobian times the step.' }],
    predict: { question: 'Jacobian of F(x, y) = (x² − y, xy) at (1, 2)?', answer: 'Row 1: (2x, −1) = (2, −1). Row 2: (y, x) = (2, 1). J = [[2, −1], [2, 1]].' },
    code: [{ append: `function jacobian(F, p) {
  const h = 1e-6
  const columns = p.map((_, j) => {
    const up = p.map((x, k) => (k === j ? x + h : x))
    const down = p.map((x, k) => (k === j ? x - h : x))
    return scale(1 / (2 * h), add(F(up), scale(-1, F(down))))
  })
  return transpose(columns)
}` }],
    explain: [
      { code: 'function jacobian(F, p) {', meaning: 'The matrix of partial derivatives of a map F (a list of numbers in, a list out) at the point p.' },
      { code: '  const h = 1e-6', meaning: 'A small nudge.' },
      { code: '  const columns = p.map((_, j) => {', meaning: 'One column per input variable j.' },
      { code: '    const up = p.map((x, k) => (k === j ? x + h : x))', meaning: 'p with input j nudged up; the others unchanged.' },
      { code: '    const down = p.map((x, k) => (k === j ? x - h : x))', meaning: 'p with input j nudged down.' },
      { code: '    return scale(1 / (2 * h), add(F(up), scale(-1, F(down))))', meaning: 'The central difference of the whole output vector: how every output moves per unit of input j.' },
      { code: '  return transpose(columns)', meaning: 'We built columns as a list of rows; transposing stands them up as columns.' },
    ],
    tryIt: ['jacobian(([x, y]) => [x * x - y, x * y], [1, 2])', 'jacobian(([x, y]) => [2 * x + y, x - 3 * y], [5, 7])', 'jacobian(([x, y]) => gradient((a, b) => a * a * b + b ** 3, x, y), [1, 2])', 'hessian((a, b) => a * a * b + b ** 3, 1, 2)'],
    checks: [
      { call: 'jacobian(([x, y]) => [x * x - y, x * y], [1, 2])', expect: [[2, -1], [2, 1]], tolerance: 1e-8, message: 'Row 1 is (2x, −1); row 2 is (y, x).' },
      { call: 'jacobian(([x, y, z]) => [x + 2 * y + 3 * z], [0, 0, 0])', expect: [[1, 2, 3]], tolerance: 1e-8, message: 'One output, three inputs: a single row.' },
    ],
    quiz: [
      { q: 'The Jacobian of a linear map x ↦ Ax is…', options: ['A itself, everywhere', 'The identity', 'det A', 'Zero'], answer: 0, why: 'A linear map is its own best linear approximation.' },
      { q: 'Why does jacobian transpose at the end?', options: ['map built the columns as rows of a list', 'To invert it', 'To make it symmetric', 'It does not need to'], answer: 0, why: 'columns[j] is column j; a matrix here is a list of rows.' },
    ],
    recall: [
      { q: 'What does Newton\'s method do in one variable?', a: 'From a guess x, follow the tangent line to zero: x − f(x)/f′(x), and repeat.' },
      { q: 'What does solveSystem(A, b) return, and when does it throw?', a: 'The x with Ax = b, by elimination and back substitution; it throws "singular" when A has no inverse.' },
      { q: 'What does hessian(f, a, b) return?', a: 'The 2 × 2 matrix of second partials [[fxx, fxy], [fxy, fyy]].' },
      { q: 'At the top of a hill, what is the gradient?', a: '(0, 0): no direction climbs.' },
    ],
  },
  {
    id: 'gr-newton-system', module: M, title: 'Newton\'s method for systems', minutes: 14,
    objective: 'Solve several nonlinear equations at once, by solving a linear system at every step.',
    why: { title: 'Two famous ideas, combined', story: 'Newton\'s method replaces a curve by its tangent line and solves that. For several equations, replace the map by its Jacobian and solve that: a linear system, which Part 4 taught you to solve. GPS receivers find your position this way, from the distances to several satellites.' },
    math: [
      'To solve $F(\\mathbf p) = \\mathbf 0$: near p, $F(\\mathbf p + \\mathbf d) \\approx F(\\mathbf p) + J\\mathbf d$. Set that to zero: solve $J\\mathbf d = -F(\\mathbf p)$, then move to $\\mathbf p + \\mathbf d$.',
      'One variable: $d = -f(x)/f\'(x)$, the same thing with a 1 × 1 matrix.',
      'Close to a root with an invertible J, the number of correct digits roughly doubles each step, as in Module 6.',
    ],
    notation: [{ tex: t`J(\mathbf p_k)\,\mathbf d = -F(\mathbf p_k), \qquad \mathbf p_{k+1} = \mathbf p_k + \mathbf d`, say: 'Solve for the step, then take it.' }],
    predict: { question: 'Where does the circle x² + y² = 4 meet the line y = x? Write it as F = 0.', answer: 'F(x, y) = (x² + y² − 4, x − y). Roots (√2, √2) and (−√2, −√2); the start decides which.' },
    code: [{ append: `function newtonSystem(F, start) {
  let p = start
  for (let i = 0; i < 50; i = i + 1) {
    const value = F(p)
    if (norm(value) < 1e-10) return p
    p = add(p, solveSystem(jacobian(F, p), scale(-1, value)))
  }
  return p
}` }],
    explain: [
      { code: 'function newtonSystem(F, start) {', meaning: 'A point where every output of F is zero, found by Newton\'s method from start.' },
      { code: '  let p = start', meaning: 'The current guess.' },
      { code: '  for (let i = 0; i < 50; i = i + 1) {', meaning: 'At most 50 steps; a good start needs about 6.' },
      { code: '    const value = F(p)', meaning: 'How far from zero we are.' },
      { code: '    if (norm(value) < 1e-10) return p', meaning: 'Close enough: stop. (Not 10⁻¹⁵: our partials are estimates, good to about 10⁻¹⁰.)' },
      { code: '    p = add(p, solveSystem(jacobian(F, p), scale(-1, value)))', meaning: 'Solve J d = −F(p) by elimination, and step by d. If J is singular, solveSystem throws, as dividing by f′ = 0 would.' },
      { code: '  return p', meaning: 'Out of steps: the best guess so far.' },
    ],
    tryIt: ['newtonSystem(([x, y]) => [x * x + y * y - 4, x - y], [1, 2])', 'newtonSystem(([x, y]) => [x * x + y * y - 4, x - y], [-1, -3])', 'newtonSystem(([x, y]) => [x * x + y * y - 25, x * y - 12], [5, 1])', 'newtonSystem(([x]) => [x * x - 2], [1])', 'newtonSystem(([x, y]) => [x * x + y * y - 4, x - y], [0, 0])'],
    checks: [
      { call: 'newtonSystem(([x, y]) => [x * x + y * y - 4, x - y], [1, 2])', expect: [Math.SQRT2, Math.SQRT2], tolerance: 1e-9, message: 'The circle meets y = x at (√2, √2).' },
      { call: 'newtonSystem(([x]) => [x * x - 2], [1])[0]', expect: Math.SQRT2, tolerance: 1e-9, message: 'With one equation it is the old Newton\'s method.' },
    ],
    quiz: [
      { q: 'Why does starting at (0, 0) fail for the circle and line?', options: ['J = [[2x, 2y], [1, −1]] is singular at (0, 0): no tangent to follow', 'There is no root', 'Too few steps', 'Rounding'], answer: 0, why: 'det J = −2x − 2y = 0 there, like f′ = 0 in one variable.' },
      { q: 'x² + y² = 25 and xy = 12 have how many solutions?', options: ['4: (3, 4), (4, 3), (−3, −4), (−4, −3)', '1', '2', 'None'], answer: 0, why: 'A circle meets a hyperbola in up to 4 points; the start picks one.' },
    ],
  },
  {
    id: 'gr-critical-point', module: M, title: 'Critical points: where the ground is level', minutes: 12,
    objective: 'Find the points where both partial derivatives are zero.',
    why: { title: 'Every peak is level', story: 'At the top of a smooth hill, the bottom of a bowl, or the middle of a mountain pass, the tangent plane is flat: ∇f = 0. Fermat used this idea for one variable in the 1630s. In two variables it is two equations, so we hand the gradient to newtonSystem.' },
    math: [
      'A **critical point** of f is a point where $\\nabla f = \\mathbf 0$: both $f_x = 0$ and $f_y = 0$.',
      'Every smooth local maximum or minimum is a critical point, but not every critical point is one: saddles are level too.',
      'Newton on ∇f uses the Jacobian of ∇f, which is the Hessian. So each step solves $H\\mathbf d = -\\nabla f$.',
    ],
    notation: [{ tex: t`\nabla f(a, b) = (0, 0)`, say: 'A critical point.' }],
    predict: { question: 'Critical point of f = x² + xy + y² − 3x?', answer: 'f_x = 2x + y − 3 = 0 and f_y = x + 2y = 0: x = 2, y = −1.' },
    code: [{ append: `function criticalPoint(f, start) {
  return newtonSystem(p => gradient(f, ...p), start)
}` }],
    explain: [
      { code: 'function criticalPoint(f, start) {', meaning: 'A point near start where f is level: its gradient is zero.' },
      { code: '  return newtonSystem(p => gradient(f, ...p), start)', meaning: 'The equations are the two partials. ...p spreads the point [x, y] into gradient\'s x and y arguments.' },
    ],
    picture: `${BOX}
const f = (x, y) => x ** 3 - 3 * x + y * y
drawContours(ctx, box, f, [-3, -2, -1, 0, 1, 2, 3, 4, 6], colors.curves[0])
for (const start of [[2, 1], [-2, 1]]) {
  const [a, b] = criticalPoint(f, start)
  dot(ctx, toScreenX(a, box), toScreenY(b, box), colors.curves[1])
}`,
    tryIt: ['criticalPoint((x, y) => x * x + x * y + y * y - 3 * x, [0, 0])', 'criticalPoint((x, y) => x ** 3 - 3 * x + y * y, [2, 1])', 'criticalPoint((x, y) => x ** 3 - 3 * x + y * y, [-2, 1])', 'criticalPoint((x, y) => Math.sin(x) * Math.cos(y), [1.4, 0.2])'],
    checks: [
      { call: 'criticalPoint((x, y) => x * x + x * y + y * y - 3 * x, [0, 0])', expect: [2, -1], tolerance: 1e-6, message: '2x + y = 3 and x + 2y = 0 give (2, −1).' },
      { call: 'criticalPoint((x, y) => x ** 3 - 3 * x + y * y, [-2, 1])', expect: [-1, 0], tolerance: 1e-6, message: 'f_x = 3x² − 3 = 0 and f_y = 2y = 0: from (−2, 1), Newton finds (−1, 0).' },
    ],
    quiz: [
      { q: 'f = x³ − 3x + y² has critical points (1, 0) and (−1, 0). The contours look like a bowl round one and an X through the other. Which is which?', options: ['(1, 0) is a minimum (bowl); (−1, 0) is a saddle (X)', '(1, 0) is a saddle; (−1, 0) a minimum', 'Both minima', 'Both saddles'], answer: 0, why: 'In x, x³ − 3x has a min at 1 and a max at −1; y² always curves up. Down-up at −1 is a saddle. The next step makes this a test.' },
    ],
  },
  {
    id: 'gr-second-derivative-test', module: M, title: 'The second derivative test', minutes: 14,
    objective: 'Decide whether a critical point is a minimum, a maximum or a saddle, from the Hessian.',
    why: { title: 'Bowl, dome or pass', story: 'In one variable f″ > 0 meant a valley and f″ < 0 a peak. A surface bends differently in different directions, so one number is not enough. The Hessian holds all the bending; its determinant and its corner settle the question. Lagrange stated the test in 1759.' },
    math: [
      'At a critical point, $f \\approx f(\\mathbf p) + \\tfrac12\\mathbf d^T H\\mathbf d$: the shape is set by H.',
      'H is symmetric, so it has two real eigenvalues λ₁, λ₂ (the bending along its two eigenvector directions). Both > 0: a **minimum**. Both < 0: a **maximum**. Opposite signs: a **saddle**.',
      'Without eigenvalues: $D = \\det H = f_{xx}f_{yy} - f_{xy}^2 = \\lambda_1\\lambda_2$. D > 0 means same signs, and then $f_{xx}$ shows which. D < 0 means a saddle. D = 0: the test says nothing.',
    ],
    notation: [{ tex: t`D = f_{xx}f_{yy} - f_{xy}^2 = \lambda_1 \lambda_2`, say: 'The discriminant: the determinant of the Hessian.' }],
    predict: { question: 'Classify the critical points (1, 0) and (−1, 0) of x³ − 3x + y².', answer: 'H = [[6x, 0], [0, 2]]. At (1, 0): D = 12 > 0, f_xx = 6 > 0: minimum. At (−1, 0): D = −12: saddle.' },
    code: [{ append: `function classify(f, a, b) {
  const H = hessian(f, a, b)
  const D = det2(H)
  if (D > 1e-6) return H[0][0] > 0 ? 'minimum' : 'maximum'
  if (D < -1e-6) return 'saddle'
  return 'test fails'
}` }],
    explain: [
      { code: 'function classify(f, a, b) {', meaning: 'What kind of critical point (a, b) is.' },
      { code: '  const H = hessian(f, a, b)', meaning: 'All the bending at the point.' },
      { code: '  const D = det2(H)', meaning: 'D = λ₁λ₂: positive when both bendings have the same sign.' },
      { code: "  if (D > 1e-6) return H[0][0] > 0 ? 'minimum' : 'maximum'", meaning: 'Same signs: f_xx tells which, up (bowl) or down (dome). 10⁻⁶, not 0, because H is estimated.' },
      { code: "  if (D < -1e-6) return 'saddle'", meaning: 'Opposite signs: up one way, down the other.' },
      { code: "  return 'test fails'", meaning: 'D ≈ 0: some direction is flat to second order, and higher derivatives decide (x⁴ + y⁴ is a minimum, x³ + y² is not).' },
    ],
    tryIt: ["classify((x, y) => x ** 3 - 3 * x + y * y, 1, 0)", "classify((x, y) => x ** 3 - 3 * x + y * y, -1, 0)", "classify((x, y) => -(x * x) - y * y, 0, 0)", "classify((x, y) => x ** 4 + y ** 4, 0, 0)", 'eigenvalues(hessian((x, y) => x ** 3 - 3 * x + y * y, -1, 0))'],
    checks: [
      { call: "classify((x, y) => x ** 3 - 3 * x + y * y, 1, 0)", expect: 'minimum', message: 'D = 12 > 0 and f_xx = 6 > 0.' },
      { call: "classify((x, y) => x ** 3 - 3 * x + y * y, -1, 0)", expect: 'saddle', message: 'D = −12 < 0.' },
      { call: "classify((x, y) => 4 - x * x - y * y, 0, 0)", expect: 'maximum', message: 'D = 4 > 0 and f_xx = −2 < 0.' },
      { call: "classify((x, y) => x ** 4 + y ** 4, 0, 0)", expect: 'test fails', message: 'H = 0 at the origin: the test cannot decide.' },
    ],
    quiz: [
      { q: 'f = xy at the origin. Classify.', options: ['Saddle: H = [[0, 1], [1, 0]], D = −1', 'Minimum', 'Maximum', 'Test fails'], answer: 0, why: 'Up along y = x, down along y = −x: the eigenvectors of H.' },
      { q: 'Why does D > 0 with f_xx > 0 mean both eigenvalues are positive?', options: ['D = λ₁λ₂ > 0 means same signs, and f_xx > 0 rules out both negative', 'D is the sum', 'f_xx is an eigenvalue', 'It does not'], answer: 0, why: 'If both λ were negative, every bending, including f_xx, would be negative.' },
    ],
  },
  {
    id: 'gr-gradient-descent', module: M, title: 'Gradient descent: walk downhill', minutes: 14,
    objective: 'Find a minimum by repeatedly stepping against the gradient, and draw the path.',
    why: { title: 'How machines learn', story: 'Newton needs the Hessian, which for a neural network with a billion weights is a billion by a billion. Cauchy\'s idea from 1847 needs only the gradient: take a small step downhill, look again, repeat. Training almost every modern AI model is this loop.' },
    math: [
      'From p, step to $\\mathbf p - \\eta\\nabla f(\\mathbf p)$. The **learning rate** η sets the step size.',
      'Too small: it creeps. Too large: it overshoots and bounces, or flies off. For f = x² + y² any η < 1 works, and η = 0.5 lands in one step.',
      'In a long narrow valley the gradient points mostly across the valley, not along it, so the path zig-zags. This is why Newton (and smarter methods) exist.',
    ],
    notation: [{ tex: t`\mathbf p_{k+1} = \mathbf p_k - \eta\,\nabla f(\mathbf p_k)`, say: 'Step against the gradient, scaled by the learning rate eta.' }],
    predict: { question: 'f = x² + y² from (4, 2) with η = 0.1. Where after one step?', answer: '∇f = (8, 4): (4, 2) − 0.1(8, 4) = (3.2, 1.6). Every step shrinks the point by 0.8.' },
    code: [{ append: `function gradientDescent(f, start, rate, steps) {
  const path = [start]
  for (let i = 0; i < steps; i = i + 1) {
    const p = path[path.length - 1]
    path.push(add(p, scale(-rate, gradient(f, ...p))))
  }
  return path
}` }],
    explain: [
      { code: 'function gradientDescent(f, start, rate, steps) {', meaning: 'Walk downhill from start for a number of steps; return every point visited.' },
      { code: '  const path = [start]', meaning: 'The path so far: just the start.' },
      { code: '  for (let i = 0; i < steps; i = i + 1) {', meaning: 'One step per pass.' },
      { code: '    const p = path[path.length - 1]', meaning: 'Where we are: the last point.' },
      { code: '    path.push(add(p, scale(-rate, gradient(f, ...p))))', meaning: 'p − η∇f(p): a step downhill, added to the path.' },
      { code: '  return path', meaning: 'All the points, so we can draw the walk.' },
    ],
    picture: `${BOX}
const f = (x, y) => x * x / 4 + 2 * y * y
drawContours(ctx, box, f, [0.25, 1, 2, 3, 4, 6], colors.curves[0])
drawPath(ctx, box, gradientDescent(f, [-4.5, 1.5], 0.2, 40), colors.curves[1])
drawPath(ctx, box, gradientDescent(f, [4.5, -2], 0.45, 40), colors.curves[3])`,
    tryIt: ['gradientDescent((x, y) => x * x + y * y, [4, 2], 0.1, 3)', 'gradientDescent((x, y) => x * x + y * y, [4, 2], 0.1, 60).at(-1)', 'gradientDescent((x, y) => x * x + y * y, [4, 2], 0.5, 2)', 'gradientDescent((x, y) => x * x + y * y, [4, 2], 1.1, 10).at(-1)', 'gradientDescent((x, y) => x * x / 4 + 2 * y * y, [-4.5, 1.5], 0.2, 40).at(-1)'],
    checks: [
      { call: 'gradientDescent((x, y) => x * x + y * y, [4, 2], 0.1, 1)[1]', expect: [3.2, 1.6], tolerance: 1e-8, message: 'One step: (4, 2) − 0.1(8, 4).' },
      { call: 'gradientDescent((x, y) => x * x + y * y, [4, 2], 0.1, 5).length', expect: 6, message: 'Keep the start and every step.' },
    ],
    quiz: [
      { q: 'With η = 1.1 on x² + y², the point flies off. Why?', options: ['Each step multiplies the point by 1 − 2(1.1) = −1.2: it flips and grows', 'The gradient is wrong', 'Too few steps', 'Rounding'], answer: 0, why: 'p − 1.1(2p) = −1.2p.' },
      { q: 'In the picture, why does the path from (4.5, −2) zig-zag?', options: ['Its rate is too big for the steep y direction, so it overshoots across the valley', 'It is random', 'The contours are wrong', 'It is Newton\'s method'], answer: 0, why: 'In y the curvature is 4; η = 0.45 gives 1 − 0.45·4 = −0.8 per step: flipping sides while shrinking.' },
    ],
  },
  {
    id: 'gr-lagrange', module: M, title: 'Lagrange multipliers: the best point on a curve', minutes: 15,
    objective: 'Find where f is largest or smallest on a constraint curve g = 0, where the contour just touches the curve.',
    why: { title: 'The fence, the budget, the orbit', story: 'Maximise area with a fixed length of fence; utility with a fixed budget; profit with a fixed amount of steel. You are not free to roam: you must stay on a curve. Lagrange saw in 1788 that at the best point the contour of f just kisses the constraint curve, so their gradients point the same way.' },
    math: [
      'Walking along g = 0, f stops changing when the direction of travel is along f\'s contour too. Both curves are then tangent, so their gradients are parallel: $\\nabla f = \\lambda\\nabla g$.',
      'Unknowns x, y, λ; equations $f_x = \\lambda g_x$, $f_y = \\lambda g_y$, $g = 0$. Three equations, three unknowns: newtonSystem.',
      'λ (the **multiplier**) has a meaning: how much the best value of f grows if the constraint is loosened by one unit, the "shadow price" in economics.',
    ],
    notation: [{ tex: t`\nabla f = \lambda \nabla g, \qquad g(x, y) = 0`, say: 'The gradients are parallel, on the constraint.' }],
    predict: { question: 'Maximise xy with x + y = 10.', answer: '∇f = (y, x), ∇g = (1, 1): y = λ, x = λ, so x = y = 5, λ = 5, and xy = 25. (A square.)' },
    code: [{ append: `function lagrange(f, g, start) {
  return newtonSystem(([x, y, l]) => {
    const [fx, fy] = gradient(f, x, y)
    const [gx, gy] = gradient(g, x, y)
    return [fx - l * gx, fy - l * gy, g(x, y)]
  }, start)
}` }],
    explain: [
      { code: 'function lagrange(f, g, start) {', meaning: 'A point [x, y, λ] where f is level along the curve g = 0, from a guess.' },
      { code: '  return newtonSystem(([x, y, l]) => {', meaning: 'Hand Newton a map of three unknowns: x, y and the multiplier λ (called l).' },
      { code: '    const [fx, fy] = gradient(f, x, y)', meaning: 'The uphill direction of f…' },
      { code: '    const [gx, gy] = gradient(g, x, y)', meaning: '…and of g, which is at right angles to the constraint curve.' },
      { code: '    return [fx - l * gx, fy - l * gy, g(x, y)]', meaning: 'Three outputs to make zero: ∇f − λ∇g (both coordinates) and g itself.' },
      { code: '  }, start)', meaning: 'Start from the guess [x, y, λ].' },
    ],
    picture: `${BOX}
const f = (x, y) => x * y
const g = (x, y) => x * x / 9 + y * y / 4 - 1
drawContours(ctx, box, f, [-4, -3, -2, -1, 1, 2, 3, 4], colors.curves[0])
plotImplicit(ctx, box, g, colors.curves[1])
for (const start of [[2, 1, 1], [-2, 1, -1]]) {
  const [x, y] = lagrange(f, g, start)
  drawArrow(ctx, box, [x, y], scale(0.5, gradient(f, x, y)), colors.curves[2])
  drawArrow(ctx, box, [x, y], gradient(g, x, y), colors.curves[3])
}`,
    tryIt: ['lagrange((x, y) => x * y, (x, y) => x + y - 10, [1, 2, 1])', 'lagrange((x, y) => x * y, (x, y) => x * x / 9 + y * y / 4 - 1, [2, 1, 1])', '3 / Math.SQRT2', 'lagrange((x, y) => x + y, (x, y) => x * x + y * y - 1, [1, 0, 1])', 'lagrange((x, y) => x + y, (x, y) => x * x + y * y - 1, [-1, 0, -1])'],
    checks: [
      { call: 'lagrange((x, y) => x * y, (x, y) => x + y - 10, [1, 2, 1])', expect: [5, 5, 5], tolerance: 1e-6, message: 'x = y = λ = 5.' },
      { call: 'lagrange((x, y) => x + y, (x, y) => x * x + y * y - 1, [1, 0, 1]).slice(0, 2)', expect: [Math.SQRT1_2, Math.SQRT1_2], tolerance: 1e-6, message: 'x + y on the unit circle is largest at (1/√2, 1/√2).' },
    ],
    quiz: [
      { q: 'In the picture, what do you notice about the two arrows at each answer point?', options: ['They are parallel: ∇f = λ∇g, so the contour touches the ellipse there', 'They are at right angles', 'They point to the origin', 'Nothing'], answer: 0, why: 'That is the whole condition.' },
      { q: 'Maximising xy with x + y = 10 gave λ = 5. Allow x + y = 11: about how much does the best xy grow?', options: ['About 5 (exactly 30.25 − 25 = 5.25)', '1', '11', '0'], answer: 0, why: 'λ is the rate of change of the best value as the constraint loosens.' },
    ],
    explainBack: { prompt: 'Explain how the module finds and classifies the highest and lowest points of a surface, with and without a constraint.', model: 'At a smooth peak, valley or pass the tangent plane is level, so ∇f = 0. That is two equations, solved by Newton\'s method for systems: near a point a map is close to its Jacobian (the matrix of partials), so each step solves the linear system J d = −F with elimination. For ∇f, the Jacobian is the Hessian. The Hessian also classifies: D = det H = λ₁λ₂; D > 0 with f_xx > 0 is a minimum, with f_xx < 0 a maximum, D < 0 a saddle, D = 0 undecided. Gradient descent instead walks downhill, p − η∇f, using only the gradient; it is cheap but can creep or zig-zag. On a constraint g = 0, the best points are where f\'s contour touches the curve, so ∇f = λ∇g; with g = 0 that is three equations in x, y, λ, again solved by Newton. λ says how much the best value grows if the constraint is loosened.' },
  },
]
