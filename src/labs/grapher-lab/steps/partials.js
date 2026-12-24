// Partial derivatives and tangent planes, in multi.js: Part 5 (multivariable calculus) begins. Exact partials
// from derive, slices, the tangent plane, differentials, directional derivatives, the chain rule along a path,
// and the Hessian. Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Partial derivatives and tangent planes'

const BUMP = '"4exp(-((x-2)^2 + y^2)/6) + 3exp(-((x+3)^2 + (y-1)^2)/3) - 1"'
const CONTOURS = `drawGraph(ctx, view, [])
const f = makeFunction2(${BUMP}, "x", "y")
drawContours(ctx, view, f, [-0.5, 0, 0.5, 1, 1.5, 2, 2.5], colors.curves[0])`

export const partials = [
  {
    id: 'gr-partials', module: M, title: 'Partial derivatives, exactly', minutes: 12,
    objective: 'Differentiate a function of x and y with respect to one variable, holding the other fixed.',
    why: { title: 'One knob at a time', story: 'A gas\'s pressure depends on its temperature and its volume. Ask "how fast does pressure rise as I heat it?" and you must hold the volume still, or the question has no single answer. Euler and Clairaut worked this way in the 1740s, and Legendre gave the curly ∂ to say "the other variables are held fixed".' },
    math: [
      'The **partial derivative** $\\frac{\\partial f}{\\partial x}$ differentiates f in x while y is treated as a constant number. $\\frac{\\partial f}{\\partial y}$ does the reverse.',
      'For $f = x^2 y + \\sin y$: $f_x = 2xy$ (sin y is a constant, its derivative 0), and $f_y = x^2 + \\cos y$.',
      'Your derive from Module 10 already does this: diff gives 1 for the variable you name and 0 for every other name, which is exactly "hold it fixed".',
    ],
    notation: [
      { tex: t`\frac{\partial f}{\partial x} = f_x, \qquad \frac{\partial f}{\partial y} = f_y`, say: 'Partial f partial x, also written f sub x.' },
    ],
    predict: { question: 'f = x³y². What are f_x and f_y at (1, 2)?', answer: 'f_x = 3x²y² = 12, f_y = 2x³y = 4.' },
    code: [{ append: `function partials(text) {
  return { x: derive(text, 'x'), y: derive(text, 'y') }
}

function partialAt(text, v, a, b) {
  return makeFunction2(derive(text, v), 'x', 'y')(a, b)
}` }],
    explain: [
      { code: 'function partials(text) {', meaning: 'Both partial derivatives of a formula in x and y, as formulas.' },
      { code: "  return { x: derive(text, 'x'), y: derive(text, 'y') }", meaning: 'derive in x (y counts as a constant), then in y (x counts as a constant).' },
      { code: 'function partialAt(text, v, a, b) {', meaning: 'The value of ∂f/∂v at the point (a, b).' },
      { code: "  return makeFunction2(derive(text, v), 'x', 'y')(a, b)", meaning: 'Differentiate, turn the result into a function of x and y (makeFunction2, Module 11), and call it at (a, b).' },
    ],
    tryIt: ["partials('x^2*y + sin(y)')", "partials('x^3*y^2')", "partialAt('x^3*y^2', 'x', 1, 2)", "partialAt('x^3*y^2', 'y', 1, 2)", "partials('exp(x*y)')"],
    checks: [
      { call: "partialAt('x^2*y + sin(y)', 'x', 3, 2)", expect: 12, tolerance: 1e-12, message: 'f_x = 2xy = 12 at (3, 2).' },
      { call: "partialAt('x^2*y + sin(y)', 'y', 2, 0)", expect: 5, tolerance: 1e-12, message: 'f_y = x² + cos y = 5 at (2, 0).' },
      { call: "partials('x*y').x", expect: 'y', message: 'partials(text).x is derive(text, "x").' },
    ],
    quiz: [
      { q: 'f = x²y + sin y. Why is ∂/∂x of sin y zero?', options: ['y is held fixed, so sin y is a constant', 'sin has no derivative', 'sin y is small', 'It is not zero'], answer: 0, why: 'In ∂/∂x every other variable is a number.' },
      { q: 'What does ∂f/∂x measure on the surface z = f(x, y)?', options: ['The slope walking in the x direction, y fixed', 'The steepest slope', 'The height', 'The slope along y'], answer: 0, why: 'The next step draws it.' },
    ],
    recall: [
      { q: 'What does derive(text, v) return?', a: 'The derivative of the formula in v, simplified, as text.' },
      { q: 'What does makeFunction2(text, a, b) give back?', a: 'A function of two numbers, parsed once from the text.' },
      { q: 'How does gradient(f, x, y) estimate the slopes?', a: 'One central difference in x with y fixed, one in y with x fixed, h = 10⁻⁵.' },
      { q: 'What does the determinant of a 2 × 2 matrix measure?', a: 'The factor by which it scales areas (negative if it flips orientation).' },
    ],
  },
  {
    id: 'gr-slices', module: M, title: 'Slicing the surface', minutes: 12,
    objective: 'Cut the surface with a plane y = b or x = a, giving an ordinary curve whose slope is a partial derivative.',
    why: { title: 'Back to one variable', story: 'Slice a loaf and you see a flat cross-section. Slice the surface z = f(x, y) along the line y = b and you get the curve z = f(x, b), an ordinary function of x. Its slope is ∂f/∂x. Everything you know from Calculus 1 works on the slice.' },
    math: [
      'The **slice** at y = b is the one-variable function $g(x) = f(x, b)$. Its derivative at a is $f_x(a, b)$.',
      'The slice at x = a is $h(y) = f(a, y)$, with $h\'(b) = f_y(a, b)$.',
      'So a partial derivative is the slope of one slice. Two slices through a point give two tangent lines; the next step lays a plane through both.',
    ],
    notation: [{ tex: t`f_x(a, b) = \frac{d}{dx} f(x, b)\Big|_{x=a}`, say: 'f x at a, b is the ordinary derivative of the slice.' }],
    predict: { question: 'Slice f(x, y) = x² + y² at y = 3. What curve do you get, and what is its slope at x = 1?', answer: 'g(x) = x² + 9, a parabola raised 9; slope 2 at x = 1, which is f_x(1, 3) = 2x.' },
    code: [{ append: `function sliceX(f, b) {
  return x => f(x, b)
}

function sliceY(f, a) {
  return y => f(a, y)
}` }],
    explain: [
      { code: 'function sliceX(f, b) {', meaning: 'Cut the surface along the line y = b. What is left is a function of x alone.' },
      { code: '  return x => f(x, b)', meaning: 'A new function that remembers b (a closure, Module 3) and lets x vary.' },
      { code: 'function sliceY(f, a) {', meaning: 'The cut along x = a: a function of y alone.' },
      { code: '  return y => f(a, y)', meaning: 'Here a is remembered and y varies.' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = makeFunction2("4exp(-(x^2 + y^2)/8)", "x", "y")
for (const b of [0, 1, 2, 3]) plotFunction(ctx, view, sliceX(f, b), colors.curves[b])
drawTangent(ctx, view, sliceX(f, 1), 1.5, colors.ink)`,
    tryIt: ['derivative(sliceX((x, y) => x * x + y * y, 3), 1)', 'derivative(sliceY((x, y) => x * x * y, 2), 5)', "partialAt('x^2*y', 'y', 2, 5)"],
    checks: [
      { call: 'sliceX((x, y) => x * x + y * y, 3)(1)', expect: 10, tolerance: 1e-12, message: 'sliceX(f, 3)(1) is f(1, 3) = 10.' },
      { call: 'sliceY((x, y) => x - y, 5)(2)', expect: 3, tolerance: 1e-12, message: 'sliceY(f, 5)(2) is f(5, 2) = 3.' },
    ],
    quiz: [
      { q: 'In the picture, why are the slices lower as b grows?', options: ['The bump is highest at y = 0 and falls off away from it', 'The tangent pushes them down', 'They are shifted by b', 'Rounding'], answer: 0, why: 'f(x, b) = 4e^(−x²/8)e^(−b²/8): each slice is the same shape, scaled down by e^(−b²/8).' },
    ],
  },
  {
    id: 'gr-tangent-plane', module: M, title: 'The tangent plane', minutes: 14,
    objective: 'Build the plane that touches the surface at a point, from the height and the two partial derivatives.',
    why: { title: 'Zoom in until it is flat', story: 'Zoom far enough into a smooth curve and it looks like a line: the tangent line. Zoom into a smooth surface and it looks like a plane. Standing on Earth, the ground looks flat for the same reason. That plane is the best flat stand-in for f near the point, and it is the key to everything else in this part.' },
    math: [
      'The tangent plane at (a, b) contains both slice tangent lines, so its slopes are $f_x(a,b)$ in x and $f_y(a,b)$ in y:',
      '$$L(x, y) = f(a, b) + f_x(a, b)(x - a) + f_y(a, b)(y - b)$$',
      'It is the two-variable version of $f(a) + f\'(a)(x - a)$. In vector form: $L = f(\\mathbf p) + \\nabla f \\cdot (\\mathbf x - \\mathbf p)$.',
    ],
    notation: [{ tex: t`L(x, y) = f(a, b) + f_x(a, b)(x-a) + f_y(a, b)(y-b)`, say: 'The tangent plane, also called the linearization.' }],
    predict: { question: 'Tangent plane of f = x² + y² at (1, 2)?', answer: 'f = 5, f_x = 2, f_y = 4: L = 5 + 2(x − 1) + 4(y − 2).' },
    code: [{ append: `function tangentPlane(f, a, b) {
  const height = f(a, b)
  const [fx, fy] = gradient(f, a, b)
  return (x, y) => height + fx * (x - a) + fy * (y - b)
}` }],
    explain: [
      { code: 'function tangentPlane(f, a, b) {', meaning: 'The flat surface that touches z = f(x, y) at (a, b), as a new function of x and y.' },
      { code: '  const height = f(a, b)', meaning: 'Where it touches: the height of the surface there.' },
      { code: '  const [fx, fy] = gradient(f, a, b)', meaning: 'The two slopes, from your gradient in the Surfaces module, unpacked by position.' },
      { code: '  return (x, y) => height + fx * (x - a) + fy * (y - b)', meaning: 'Start at the touching height and climb fx per unit of x and fy per unit of y.' },
    ],
    picture: `const view3 = { width: canvas.width, height: canvas.height, scale: 30, distance: 14 }
const camera = { turn: -0.6, tilt: 0.55 }
const f = makeFunction2("4exp(-(x^2 + y^2)/8) - 2", "x", "y")
drawGraph3D(ctx, view3, camera, f)
const L = tangentPlane(f, 1.5, 1)
ctx.strokeStyle = colors.ink
for (let s = -2; s <= 2; s = s + 1) {
  line3(ctx, view3, camera, [1.5 + s, -1, L(1.5 + s, -1)], [1.5 + s, 3, L(1.5 + s, 3)])
  line3(ctx, view3, camera, [-0.5, 1 + s, L(-0.5, 1 + s)], [3.5, 1 + s, L(3.5, 1 + s)])
}`,
    tryIt: ['tangentPlane((x, y) => x * x + y * y, 1, 2)(1, 2)', 'tangentPlane((x, y) => x * x + y * y, 1, 2)(1.1, 2.1)', '1.1 * 1.1 + 2.1 * 2.1'],
    checks: [
      { call: 'tangentPlane((x, y) => x * x + y * y, 1, 2)(2, 3)', expect: 11, tolerance: 1e-6, message: 'L(2, 3) = 5 + 2·1 + 4·1 = 11.' },
      { call: 'tangentPlane((x, y) => x * y, 2, 3)(2, 3)', expect: 6, tolerance: 1e-9, message: 'The plane touches at the point: L(a, b) = f(a, b).' },
    ],
    quiz: [
      { q: 'L(1.1, 2.1) = 5.6, while f(1.1, 2.1) = 5.62. Why is L a little low?', options: ['x² + y² curves up like a bowl, so the plane lies under it', 'Rounding', 'The step is too big', 'L is wrong'], answer: 0, why: 'The gap is the curvature, measured by second derivatives (the Hessian, the last step).' },
    ],
  },
  {
    id: 'gr-differential', module: M, title: 'Small changes: the total differential', minutes: 10,
    objective: 'Estimate how much f changes when x and y both change a little.',
    why: { title: 'Error budgets', story: 'A cylinder is measured as r = 3 cm and h = 10 cm, each to within 0.05 cm. How far off can the volume be? Engineers answer with the differential: each small change contributes its partial derivative times its size, and the contributions add. It is the tangent plane used as a calculator.' },
    math: [
      'From the tangent plane, $\\Delta f \\approx df = f_x\\,dx + f_y\\,dy$.',
      'Cylinder: $V = \\pi r^2 h$, $V_r = 2\\pi r h = 60\\pi$, $V_h = \\pi r^2 = 9\\pi$. With dr = dh = 0.05: $dV = 3.45\\pi \\approx 10.8$ cm³.',
      'The radius error counts more than six times as much as the height error: that is where to buy the better ruler.',
    ],
    notation: [{ tex: t`df = \frac{\partial f}{\partial x}dx + \frac{\partial f}{\partial y}dy`, say: 'The total differential.' }],
    predict: { question: 'f = xy at (2, 3), with dx = 0.1, dy = −0.1. Estimate the change.', answer: 'df = 3(0.1) + 2(−0.1) = 0.1. Exactly: 2.1 · 2.9 − 6 = 0.09.' },
    code: [{ append: `function differential(f, a, b, dx, dy) {
  const [fx, fy] = gradient(f, a, b)
  return fx * dx + fy * dy
}` }],
    explain: [
      { code: 'function differential(f, a, b, dx, dy) {', meaning: 'The estimated change in f when (a, b) moves by (dx, dy).' },
      { code: '  const [fx, fy] = gradient(f, a, b)', meaning: 'How sensitive f is to each variable at the starting point.' },
      { code: '  return fx * dx + fy * dy', meaning: 'Each change times its sensitivity, added: the rise of the tangent plane.' },
    ],
    tryIt: ['differential((x, y) => x * y, 2, 3, 0.1, -0.1)', '2.1 * 2.9 - 6', 'differential((r, h) => Math.PI * r * r * h, 3, 10, 0.05, 0.05)'],
    checks: [
      { call: 'differential((x, y) => x * y, 2, 3, 0.1, -0.1)', expect: 0.1, tolerance: 1e-8, message: 'df = y dx + x dy = 0.3 − 0.2 = 0.1.' },
      { call: 'differential((r, h) => Math.PI * r * r * h, 3, 10, 0.05, 0.05)', expect: 3.45 * Math.PI, tolerance: 1e-6, message: 'dV = 60π(0.05) + 9π(0.05).' },
    ],
    quiz: [
      { q: 'Why does the radius error matter more for the cylinder?', options: ['V_r = 60π is much bigger than V_h = 9π', 'r is smaller', 'r is squared, so its error is squared', 'It does not'], answer: 0, why: 'Each error is weighted by its partial derivative.' },
    ],
  },
  {
    id: 'gr-directional', module: M, title: 'The directional derivative', minutes: 12,
    objective: 'Find the slope of the surface walking in any direction, not only along the axes.',
    why: { title: 'Any way you like', story: 'f_x is the slope heading east and f_y heading north. A hiker heading north-east wants a third number. The tangent plane gives it at once: walking along a unit vector u, the plane rises ∇f · u per step. So two partials hold the slope in every direction.' },
    math: [
      'For a **unit** vector u, the directional derivative is $D_{\\mathbf u} f = \\nabla f \\cdot \\mathbf u$.',
      'It must be unit: walking along (2, 0) is the same direction as (1, 0), and must give the same slope.',
      'Since $\\nabla f \\cdot \\mathbf u = |\\nabla f|\\cos\\theta$, the slope is largest (|∇f|) along ∇f, zero along the contour, and most negative straight against ∇f.',
    ],
    notation: [{ tex: t`D_{\mathbf u} f = \nabla f \cdot \mathbf u, \quad |\mathbf u| = 1`, say: 'The derivative of f in the direction u.' }],
    predict: { question: 'f = x² + y² at (1, 2), heading along (1, 1). Slope?', answer: '∇f = (2, 4), u = (1, 1)/√2: D = 6/√2 ≈ 4.24.' },
    code: [{ append: `function directionalDerivative(f, a, b, u) {
  return dotProduct(gradient(f, a, b), unit(u))
}` }],
    explain: [
      { code: 'function directionalDerivative(f, a, b, u) {', meaning: 'The slope of z = f(x, y) at (a, b), walking in the direction of u.' },
      { code: '  return dotProduct(gradient(f, a, b), unit(u))', meaning: 'Make u length 1 (Part 4\'s unit), then dot with the gradient: how much of the uphill arrow lies along u.' },
    ],
    picture: `const box = { xmin: -4, xmax: 4, ymin: -1.5, ymax: 3.5, width: view.width, height: view.height }
drawGraph(ctx, box, [])
const f = makeFunction2(${BUMP}, "x", "y")
drawContours(ctx, box, f, [-0.5, 0, 0.5, 1, 1.5, 2, 2.5], colors.curves[0])
const p = [0, 1]
drawArrow(ctx, box, p, gradient(f, ...p), colors.curves[1])
for (const angle of [0.6, 2.2, 3.8, 5.4]) {
  const u = [Math.cos(angle), Math.sin(angle)]
  drawArrow(ctx, box, p, scale(1.5 + directionalDerivative(f, ...p, u), u), colors.curves[2])
}
dot(ctx, toScreenX(0, box), toScreenY(1, box), colors.ink)`,
    tryIt: ['directionalDerivative((x, y) => x * x + y * y, 1, 2, [1, 1])', 'directionalDerivative((x, y) => x * x + y * y, 1, 2, [2, 4])', 'directionalDerivative((x, y) => x * x + y * y, 1, 2, [-4, 2])'],
    checks: [
      { call: 'directionalDerivative((x, y) => x * x + y * y, 1, 2, [1, 1])', expect: 6 / Math.SQRT2, tolerance: 1e-7, message: '∇f · u = (2 + 4)/√2.' },
      { call: 'directionalDerivative((x, y) => x * x + y * y, 1, 2, [10, 0])', expect: 2, tolerance: 1e-7, message: 'Make u length 1 first: heading along (10, 0) is the slope f_x = 2.' },
    ],
    quiz: [
      { q: 'Heading along (−4, 2) at (1, 2) for x² + y², the slope is 0. Why?', options: ['(−4, 2) is at right angles to ∇f = (2, 4): it runs along the contour circle', 'The point is a minimum', 'Rounding', 'u is not unit'], answer: 0, why: '(2, 4) · (−4, 2) = 0.' },
      { q: 'In the picture, the four direction arrows have length 1.5 + the slope (the other arrow is ∇f). Which is longest?', options: ['The one closest to the gradient\'s direction', 'The one closest to a contour', 'They are equal', 'The one pointing down'], answer: 0, why: 'cos θ is largest at θ = 0.' },
    ],
  },
  {
    id: 'gr-chain-rule', module: M, title: 'The chain rule along a path', minutes: 14,
    objective: 'Find how fast f changes as you travel along a curve r(t), from ∇f and the velocity.',
    why: { title: 'The temperature you feel', story: 'A drone flies along a path r(t) through air whose temperature is T(x, y). The temperature its sensor reads changes for one reason: it moves. How fast depends on how steep T is and how fast and in what direction the drone flies. That is the multivariable chain rule, and backpropagation in neural networks is nothing more than this rule used many times.' },
    math: [
      'If $\\mathbf r(t) = (x(t), y(t))$, then $\\frac{d}{dt} f(\\mathbf r(t)) = f_x x\'(t) + f_y y\'(t) = \\nabla f \\cdot \\mathbf r\'(t)$.',
      'It is the directional derivative along the velocity, times the speed: steepness in the direction you move, times how fast you move.',
      'Check: $f = xy$, $\\mathbf r = (\\cos t, \\sin t)$. Then $f(\\mathbf r(t)) = \\cos t\\sin t = \\tfrac12\\sin 2t$, whose derivative at 0 is 1. And $\\nabla f \\cdot \\mathbf r\' = (0, 1)\\cdot(0, 1) = 1$.',
    ],
    notation: [{ tex: t`\frac{d}{dt} f(\mathbf r(t)) = \nabla f(\mathbf r(t)) \cdot \mathbf r'(t)`, say: 'The chain rule: gradient dot velocity.' }],
    predict: { question: 'Walking round a contour line, what is the rate of change of f?', answer: 'Zero: the velocity is along the contour, at right angles to ∇f.' },
    code: [{ append: `function rateAlong(f, r, t) {
  const h = 1e-5
  const [x, y] = r(t)
  const velocity = scale(1 / (2 * h), add(r(t + h), scale(-1, r(t - h))))
  return dotProduct(gradient(f, x, y), velocity)
}` }],
    explain: [
      { code: 'function rateAlong(f, r, t) {', meaning: 'How fast f(r(t)) changes at time t, for a path r that returns a point [x, y].' },
      { code: '  const h = 1e-5', meaning: 'A small time step for the velocity.' },
      { code: '  const [x, y] = r(t)', meaning: 'Where we are now.' },
      { code: '  const velocity = scale(1 / (2 * h), add(r(t + h), scale(-1, r(t - h))))', meaning: 'r′(t) by a central difference on each coordinate at once, using the vector tools from Part 4: (r(t + h) − r(t − h)) / 2h.' },
      { code: '  return dotProduct(gradient(f, x, y), velocity)', meaning: 'The chain rule: gradient dotted with velocity.' },
    ],
    picture: `${CONTOURS}
const r = t => [5 * Math.cos(t), 3 * Math.sin(t)]
for (let t = 0; t < 2 * Math.PI; t = t + 0.08) {
  const [x, y] = r(t)
  dot(ctx, toScreenX(x, view), toScreenY(y, view), rateAlong(f, r, t) > 0 ? colors.curves[1] : colors.curves[3])
}`,
    tryIt: ['rateAlong((x, y) => x * y, t => [Math.cos(t), Math.sin(t)], 0)', 'derivative(t => Math.cos(t) * Math.sin(t), 0)', 'rateAlong((x, y) => x * x + y * y, t => [Math.cos(t), Math.sin(t)], 1)', 'rateAlong((x, y) => x * x + y * y, t => [t, t], 2)'],
    checks: [
      { call: 'rateAlong((x, y) => x * y, t => [Math.cos(t), Math.sin(t)], 0)', expect: 1, tolerance: 1e-7, message: '∇f · r′ = (0, 1) · (0, 1) = 1.' },
      { call: 'rateAlong((x, y) => x * x + y * y, t => [t, 2 * t], 1)', expect: 10, tolerance: 1e-6, message: 'f(r(t)) = 5t², rate 10t = 10 at t = 1.' },
    ],
    quiz: [
      { q: 'rateAlong(x² + y², the unit circle, 1) is 0. Why?', options: ['The circle is a contour of x² + y²: the height never changes', 'At t = 1 the path stops', 'Rounding', 'cos 1 = 0'], answer: 0, why: 'Moving along a contour, velocity ⟂ gradient.' },
      { q: 'In the picture, what do the two dot colours mean?', options: ['Climbing (f increasing) and descending along the ellipse', 'Inside and outside', 'Fast and slow', 'x > 0 and x < 0'], answer: 0, why: 'The colour is the sign of ∇f · r′.' },
    ],
  },
  {
    id: 'gr-hessian', module: M, title: 'Second partials and the Hessian', minutes: 14,
    objective: 'Estimate all four second partial derivatives as one matrix, and see the mixed ones agree.',
    why: { title: 'How the surface bends', story: 'The first derivatives give the tangent plane. The second derivatives say how the surface bends away from it: like a bowl, a dome or a saddle. Otto Hesse put the four of them in a matrix in the 1840s. Next module it will tell minima from maxima, and its eigenvalues (Part 4) will be the bending in the two main directions.' },
    math: [
      'There are four second partials: $f_{xx}, f_{xy}, f_{yx}, f_{yy}$. **Clairaut\'s theorem**: if they are continuous, $f_{xy} = f_{yx}$. The order does not matter.',
      'The **Hessian** is the symmetric matrix $H = \\begin{pmatrix} f_{xx} & f_{xy} \\\\ f_{xy} & f_{yy} \\end{pmatrix}$.',
      'Estimates: $f_{xx} \\approx \\frac{f(a+h,b) - 2f(a,b) + f(a-h,b)}{h^2}$, and $f_{xy} \\approx \\frac{f(a+h,b+h) - f(a+h,b-h) - f(a-h,b+h) + f(a-h,b-h)}{4h^2}$.',
      'Near the point, $f \\approx L + \\tfrac12 \\mathbf d^T H \\mathbf d$, with d = (x − a, y − b): the second-order Taylor polynomial in two variables.',
    ],
    notation: [{ tex: t`H = \begin{pmatrix} f_{xx} & f_{xy} \\ f_{yx} & f_{yy} \end{pmatrix}`, say: 'The Hessian matrix.' }],
    predict: { question: 'Hessian of f = x²y + y³ at (1, 2)?', answer: 'f_xx = 2y = 4, f_xy = 2x = 2, f_yy = 6y = 12: [[4, 2], [2, 12]].' },
    code: [{ append: `function hessian(f, a, b) {
  const h = 1e-4
  const fxx = (f(a + h, b) - 2 * f(a, b) + f(a - h, b)) / (h * h)
  const fyy = (f(a, b + h) - 2 * f(a, b) + f(a, b - h)) / (h * h)
  const fxy = (f(a + h, b + h) - f(a + h, b - h) - f(a - h, b + h) + f(a - h, b - h)) / (4 * h * h)
  return [[fxx, fxy], [fxy, fyy]]
}` }],
    explain: [
      { code: 'function hessian(f, a, b) {', meaning: 'The matrix of second partial derivatives of f at (a, b).' },
      { code: '  const h = 1e-4', meaning: 'Bigger than the 10⁻⁵ for first derivatives: we divide by h², and dividing rounding errors of 10⁻¹⁶ by 10⁻¹⁰ would swamp the answer.' },
      { code: '  const fxx = (f(a + h, b) - 2 * f(a, b) + f(a - h, b)) / (h * h)', meaning: 'The change in slope along x: the second difference from Module 8\'s secondDerivative, on the x slice.' },
      { code: '  const fyy = (f(a, b + h) - 2 * f(a, b) + f(a, b - h)) / (h * h)', meaning: 'The same along y.' },
      { code: '  const fxy = (f(a + h, b + h) - f(a + h, b - h) - f(a - h, b + h) + f(a - h, b - h)) / (4 * h * h)', meaning: 'How the x-slope changes as y moves: the y-difference of x-differences, using the four corners of a small square.' },
      { code: '  return [[fxx, fxy], [fxy, fyy]]', meaning: 'The symmetric matrix; fyx is the same number by Clairaut.' },
    ],
    tryIt: ['hessian((x, y) => x * x * y + y ** 3, 1, 2)', "derive(derive('x^2*y + y^3', 'x'), 'y')", "derive(derive('x^2*y + y^3', 'y'), 'x')", 'hessian((x, y) => x * x - y * y, 0, 0)', 'eigenvalues(hessian((x, y) => 2 * x * x + x * y + y * y, 0, 0))'],
    checks: [
      { call: 'hessian((x, y) => x * x * y + y ** 3, 1, 2)', expect: [[4, 2], [2, 12]], tolerance: 1e-4, message: 'f_xx = 2y, f_xy = 2x, f_yy = 6y at (1, 2).' },
      { call: 'hessian((x, y) => Math.sin(x * y), 0, 0)[0][1]', expect: 1, tolerance: 1e-4, message: 'f_xy of sin(xy) at the origin is 1.' },
    ],
    quiz: [
      { q: 'H of x² − y² at the origin is [[2, 0], [0, −2]]. What shape is that?', options: ['A saddle: up along x, down along y', 'A bowl', 'A dome', 'Flat'], answer: 0, why: 'One positive and one negative bending: the next module calls it a saddle point.' },
      { q: 'Why is h = 10⁻⁴ here, not 10⁻⁵?', options: ['Dividing by h² magnifies rounding errors; a larger h keeps them small', 'It is faster', 'Second derivatives are smaller', 'No reason'], answer: 0, why: 'Rounding error ≈ 10⁻¹⁶/h²: 10⁻⁸ with h = 10⁻⁴, but 10⁻⁶ with h = 10⁻⁵.' },
    ],
    explainBack: { prompt: 'Explain the tangent plane in your own words: what it is built from, why it touches the surface, and two things it is used for.', model: 'At a point (a, b) the surface has a height f(a, b) and two slopes, f_x walking along x and f_y walking along y; each is the slope of a slice and comes from holding the other variable fixed. The tangent plane L(x, y) = f(a, b) + f_x(x − a) + f_y(y − b) starts at that height and climbs at those two slopes, so it contains both slice tangent lines and matches f to first order: zoomed in, the surface looks like it. It is used to estimate small changes (the differential df = f_x dx + f_y dy, as in error budgets), and to get the slope in any direction (∇f · u) and the rate along a moving path (∇f · r′, the chain rule). The Hessian measures how the surface bends away from the plane.' },
  },
]
