// Vector fields and the big theorems, in multi.js: arrows on a grid, line integrals, curl and conservative fields,
// potentials, Green's theorem for circulation and for flux, then divergence and curl in 3D with Gauss and Stokes.
// Part 5 ends here. Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Vector fields and the big theorems'

const BOX = `const box = { xmin: -4, xmax: 4, ymin: -2.5, ymax: 2.5, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const vectorFields = [
  {
    id: 'gr-vector-field', module: M, title: 'Drawing a vector field', minutes: 12,
    objective: 'Draw a field F(x, y) = (P, Q) as a grid of arrows, scaled to fit.',
    why: { title: 'Wind maps', story: 'A weather map shows the wind as arrows: at each place, which way and how hard it blows. That is a vector field, an arrow attached to every point. Faraday drew magnetic fields with iron filings in the 1830s; the same pictures show fluid flow, gravity and the gradient of any surface.' },
    math: [
      'A **vector field** in the plane gives a vector $\\mathbf F(x, y) = (P(x, y), Q(x, y))$ at each point.',
      'Drawn true to size, arrows overlap. So scale them all by one factor, so that the longest fits in its grid square: directions stay right and lengths stay in proportion.',
      'Examples: $(x, y)$ points away from the origin (a source); $(-y, x)$ turns round it (a whirlpool); $\\nabla f$ is a field too, crossing f\'s contours at right angles.',
    ],
    notation: [{ tex: t`\mathbf F(x, y) = \big(P(x, y),\ Q(x, y)\big)`, say: 'A vector field with components P and Q.' }],
    predict: { question: 'Sketch F = (−y, x) at the points (1, 0), (0, 1), (−1, 0), (0, −1).', answer: '(0, 1), (−1, 0), (0, −1), (1, 0): always at right angles to the radius, anticlockwise, longer further out.' },
    code: [{ append: `function drawField(ctx, view, F, color) {
  const s = (view.xmax - view.xmin) / 16
  const points = []
  for (let x = view.xmin + s / 2; x < view.xmax; x = x + s) {
    for (let y = view.ymin + s / 2; y < view.ymax; y = y + s) points.push([x, y])
  }
  const longest = Math.max(...points.map(p => norm(F(...p))))
  if (!(longest > 0)) return
  for (const p of points) drawArrow(ctx, view, p, scale(0.9 * s / longest, F(...p)), color)
}` }],
    explain: [
      { code: 'function drawField(ctx, view, F, color) {', meaning: 'Draw the field F, a function (x, y) → [P, Q], as arrows across the view.' },
      { code: '  const s = (view.xmax - view.xmin) / 16', meaning: 'The grid spacing: 16 arrows across.' },
      { code: '  const points = []', meaning: 'Where the arrows will start.' },
      { code: '  for (let x = view.xmin + s / 2; x < view.xmax; x = x + s) {', meaning: 'Columns, starting half a square in from the edge so arrows sit in the middle of their squares…' },
      { code: '    for (let y = view.ymin + s / 2; y < view.ymax; y = y + s) points.push([x, y])', meaning: '…and rows: one point per grid square.' },
      { code: '  const longest = Math.max(...points.map(p => norm(F(...p))))', meaning: 'The length of the longest arrow on screen.' },
      { code: '  if (!(longest > 0)) return', meaning: 'A zero field (or one that is NaN everywhere) has nothing to draw, and would divide by zero.' },
      { code: '  for (const p of points) drawArrow(ctx, view, p, scale(0.9 * s / longest, F(...p)), color)', meaning: 'Scale every arrow by the same factor, so the longest is 0.9 of a square.' },
    ],
    picture: `${BOX}
drawField(ctx, box, (x, y) => [-y, x], colors.curves[0])`,
    tryIt: ['drawField(ctx, view, (x, y) => [x, y], colors.curves[1])', 'drawField(ctx, view, (x, y) => [1, Math.sin(x)], colors.curves[2])', 'drawField(ctx, view, (x, y) => gradient((a, b) => a * a - b * b, x, y), colors.curves[3])', 'drawField(ctx, view, (x, y) => [0, 0], colors.curves[1])'],
    checks: [
      { call: 'record(ctx => drawField(ctx, view, (x, y) => [1, 0], "red")).filter(op => op[0] === "fill").length', expect: 160, message: 'One arrow per grid square: 16 across and 10 down in the standard view.' },
      { call: 'record(ctx => drawField(ctx, view, (x, y) => [0, 0], "red")).length', expect: 0, message: 'A zero field draws nothing (and does not divide by zero).' },
    ],
    quiz: [
      { q: 'Why scale every arrow by the same factor, instead of making each one the same length?', options: ['So the lengths still show where the field is strong and weak', 'It is faster', 'To fit more arrows', 'No reason'], answer: 0, why: 'Equal lengths would show only direction.' },
      { q: 'The field of try-it 3 is ∇(x² − y²). How do its arrows relate to the hyperbolas x² − y² = c?', options: ['They cross them at right angles, pointing uphill', 'They run along them', 'They point to the origin', 'No relation'], answer: 0, why: 'A gradient is perpendicular to the contours.' },
    ],
    recall: [
      { q: 'What does drawArrow(ctx, view, from, v, color) draw?', a: 'The vector v as an arrow with its tail at the point from.' },
      { q: 'What does rateAlong(f, r, t) compute?', a: 'The chain rule: ∇f(r(t)) · r′(t), with r′ by a central difference.' },
      { q: 'What does jacobian(F, p) return?', a: 'The matrix of partials of F at p.' },
      { q: 'What does polarIntegral(f, r1, r2, t1, t2) add, compared with doubleIntegral?', a: 'It feeds in x = r cos θ, y = r sin θ and multiplies by the area factor r.' },
    ],
  },
  {
    id: 'gr-line-integral', module: M, title: 'Line integrals: work along a path', minutes: 14,
    objective: 'Add up F · (direction of travel) along a path: the work a force does on something moving along it.',
    why: { title: 'Rowing with the current', story: 'Row along a river and the current helps where it flows your way and fights you where it flows against you. The total help is the line integral of the current along your route: at each moment F · r′, added over time. Physicists call it work; it was the bookkeeping that led Joule and Helmholtz to the conservation of energy in the 1840s.' },
    math: [
      'For a path $\\mathbf r(t)$, $a \\le t \\le b$: $\\int_C \\mathbf F\\cdot d\\mathbf r = \\int_a^b \\mathbf F(\\mathbf r(t))\\cdot\\mathbf r\'(t)\\,dt$.',
      'Only the part of F along the path counts; the part across does no work.',
      'Example: $\\mathbf F = (-y, x)$ once round the unit circle, $\\mathbf r = (\\cos t, \\sin t)$: $\\mathbf F\\cdot\\mathbf r\' = \\sin^2 t + \\cos^2 t = 1$, so the integral is 2π. The whirlpool pushes you all the way round.',
    ],
    notation: [{ tex: t`\int_C \mathbf F\cdot d\mathbf r = \int_a^b \mathbf F(\mathbf r(t))\cdot \mathbf r'(t)\,dt`, say: 'The line integral of F along C.' }],
    predict: { question: 'Gravity F = (0, −1). Work done carrying a ball from (0, 1) down to (1, 0) along any path?', answer: '+1: gravity helps by the drop in height, whatever the route.' },
    code: [{ append: `function velocity(r, t) {
  const h = 1e-5
  return scale(1 / (2 * h), add(r(t + h), scale(-1, r(t - h))))
}

function lineIntegral(F, r, a, b) {
  return simpson(t => dotProduct(F(...r(t)), velocity(r, t)), a, b, 200)
}` }],
    explain: [
      { code: 'function velocity(r, t) {', meaning: 'r′(t) for a path r that returns a point: the same central difference rateAlong used, now its own function so it can be reused.' },
      { code: '  const h = 1e-5', meaning: 'The small time step.' },
      { code: '  return scale(1 / (2 * h), add(r(t + h), scale(-1, r(t - h))))', meaning: '(r(t + h) − r(t − h)) / 2h, coordinate by coordinate.' },
      { code: 'function lineIntegral(F, r, a, b) {', meaning: 'The work done by the field F along the path r from t = a to t = b.' },
      { code: '  return simpson(t => dotProduct(F(...r(t)), velocity(r, t)), a, b, 200)', meaning: 'At each time, how much F pushes along the direction of travel (F · r′), added up with Simpson.' },
    ],
    picture: `${BOX}
const F = (x, y) => [-y, x]
drawField(ctx, box, F, colors.curves[0])
plotParametric(ctx, box, t => 1.8 * Math.cos(t), t => 1.8 * Math.sin(t), 0, 2 * Math.PI, colors.curves[1])
plotParametric(ctx, box, t => -3 + 2 * t, t => -2 + t, 0, 3, colors.curves[3])`,
    tryIt: ['lineIntegral((x, y) => [-y, x], t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', 'lineIntegral((x, y) => [0, -1], t => [t, 1 - t], 0, 1)', 'lineIntegral((x, y) => [0, -1], t => [Math.sin(t), Math.cos(t)], 0, Math.PI / 2)', 'lineIntegral((x, y) => [-y, x], t => [-3 + 2 * t, -2 + t], 0, 3)', 'lineIntegral((x, y) => [-y, x], t => [Math.cos(t), Math.sin(t)], 2 * Math.PI, 0)'],
    checks: [
      { call: 'lineIntegral((x, y) => [-y, x], t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', expect: 2 * Math.PI, tolerance: 1e-7, message: 'Round the unit circle with the whirlpool: 2π.' },
      { call: 'lineIntegral((x, y) => [0, -1], t => [t, 1 - t], 0, 1)', expect: 1, tolerance: 1e-8, message: 'Gravity does work 1 on a drop of 1.' },
    ],
    quiz: [
      { q: 'Along the straight line in the picture, from (−3, −2) to (3, 1), F · r′ is the same at every point. What is it, and what is the work?', options: ['1, so the work is 3 (t runs from 0 to 3)', '0 and 0', '2 and 2π', '3 and 9'], answer: 0, why: 'F · r′ = (−y, x) · (2, 1) = x − 2y, and on this line x − 2y = 1. Compare 2π round a circle of radius 1: the circle travels with the swirl, the line mostly across it.' },
      { q: 'Running the circle backwards (2π to 0) gives…', options: ['−2π: reversing the path flips the sign', '2π', '0', 'An error'], answer: 0, why: 'Now you row against the whirlpool.' },
    ],
  },
  {
    id: 'gr-curl', module: M, title: 'Curl: how much a field swirls', minutes: 14,
    objective: 'Measure the spin of a field at a point, and use it to test whether a field is a gradient.',
    why: { title: 'A paddle wheel in the stream', story: 'Drop a tiny paddle wheel into a flowing stream. If the water on one side moves faster than on the other, the wheel spins. That spin rate is the curl. Fields with no curl anywhere are special: gravity and electrostatics are like this, and it is why they have potential energy.' },
    math: [
      'In the plane, $\\operatorname{curl}\\mathbf F = \\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y}$: how fast Q grows to the right minus how fast P grows upward. It is twice the paddle wheel\'s spin.',
      'Both partials sit in the Jacobian of F: $J = \\begin{pmatrix} P_x & P_y \\\\ Q_x & Q_y\\end{pmatrix}$, so curl = $J_{21} - J_{12}$.',
      'If $\\mathbf F = \\nabla f$ then $P = f_x$, $Q = f_y$ and curl $= f_{yx} - f_{xy} = 0$ by Clairaut. On a region with no holes the converse holds too: **curl 0 means F is a gradient**, called **conservative**.',
    ],
    notation: [{ tex: t`\operatorname{curl}\mathbf F = \frac{\partial Q}{\partial x} - \frac{\partial P}{\partial y}`, say: 'The scalar curl in the plane.' }],
    predict: { question: 'curl of (−y, x)? Of (2xy, x²)?', answer: '(−y, x): 1 − (−1) = 2, it swirls. (2xy, x²): 2x − 2x = 0, it is ∇(x²y).' },
    code: [{ append: `function curl2(F, x, y) {
  const J = jacobian(([a, b]) => F(a, b), [x, y])
  return J[1][0] - J[0][1]
}` }],
    explain: [
      { code: 'function curl2(F, x, y) {', meaning: 'The curl of a plane field at (x, y): the spin a tiny paddle wheel would feel, times 2.' },
      { code: '  const J = jacobian(([a, b]) => F(a, b), [x, y])', meaning: 'All four partials of F at once. jacobian wants a function of one list, so wrap F, which takes two numbers.' },
      { code: '  return J[1][0] - J[0][1]', meaning: 'Q_x (row 2, column 1) minus P_y (row 1, column 2).' },
    ],
    picture: `${BOX}
const F = (x, y) => [Math.sin(y), 0]
drawField(ctx, box, F, colors.curves[0])
for (const [x, y] of [[-2, 0], [0, Math.PI / 2], [2, -Math.PI / 2]]) {
  const c = curl2(F, x, y)
  dot(ctx, toScreenX(x, box), toScreenY(y, box), Math.abs(c) < 1e-6 ? colors.ink : c > 0 ? colors.curves[1] : colors.curves[3])
}`,
    tryIt: ['curl2((x, y) => [-y, x], 3, 4)', 'curl2((x, y) => [2 * x * y, x * x], 1, 5)', 'curl2((x, y) => gradient((a, b) => Math.sin(a * b), x, y), 0.4, 0.9)', 'curl2((x, y) => [Math.sin(y), 0], 0, 0)', 'curl2((x, y) => [y, 0], 2, 2)'],
    checks: [
      { call: 'curl2((x, y) => [-y, x], 3, 4)', expect: 2, tolerance: 1e-8, message: 'The whirlpool (−y, x) has curl 2 everywhere.' },
      { call: 'curl2((x, y) => [2 * x * y, x * x], 1, 5)', expect: 0, tolerance: 1e-7, message: '(2xy, x²) = ∇(x²y) has curl 0.' },
    ],
    quiz: [
      { q: 'F = (y, 0) flows right above the x-axis and left below it, all in straight lines. Its curl is −1. How can straight flow spin?', options: ['The flow is faster higher up, so a paddle wheel is pushed more on its top: it turns clockwise', 'It cannot; curl is 0', 'Rounding', 'Because F is not a gradient'], answer: 0, why: 'Curl measures shear, not curved paths. (A whirlpool with speed 1/r has curved paths but curl 0.)' },
      { q: 'In the picture, F = (sin y, 0). Where is its curl 0?', options: ['Where y = ±π/2: the flow is fastest and has no shear', 'Where y = 0', 'Nowhere', 'Everywhere'], answer: 0, why: 'curl = −cos y, zero at the peaks of sin y. The dots are coloured by the sign of the curl; the two ink dots have curl 0.' },
    ],
  },
  {
    id: 'gr-potential', module: M, title: 'Potentials: path independence', minutes: 14,
    objective: 'Recover f from a conservative field F = ∇f by integrating along a straight line from the origin.',
    why: { title: 'Height is all that matters', story: 'Carry a rock up a mountain by any trail: the work against gravity depends only on the height gained. That is the fundamental theorem of calculus, lifted to paths: for a gradient field, the line integral is f(end) − f(start). Potential energy, voltage and gravitational potential are all such f.' },
    math: [
      '**Fundamental theorem for line integrals**: if $\\mathbf F = \\nabla f$, then $\\int_C \\mathbf F\\cdot d\\mathbf r = f(\\text{end}) - f(\\text{start})$ for every path C.',
      'Proof in one line: by the chain rule (rateAlong!), $\\mathbf F(\\mathbf r)\\cdot\\mathbf r\' = \\frac{d}{dt} f(\\mathbf r(t))$, then use the one-variable fundamental theorem.',
      'So a closed loop gives 0, and f can be rebuilt from F: $f(x, y) = \\int$ along the segment from the origin, $\\mathbf r(t) = (tx, ty)$, $0 \\le t \\le 1$ (taking f(0, 0) = 0).',
    ],
    notation: [{ tex: t`\int_C \nabla f\cdot d\mathbf r = f(\mathbf r(b)) - f(\mathbf r(a))`, say: 'The fundamental theorem for line integrals.' }],
    predict: { question: 'F = (2xy, x²). What is f, and the work from (0, 0) to (2, 3)?', answer: 'f = x²y; work = f(2, 3) − 0 = 12, along any path.' },
    code: [{ append: `function potentialAt(F, x, y) {
  return lineIntegral(F, t => [t * x, t * y], 0, 1)
}` }],
    explain: [
      { code: 'function potentialAt(F, x, y) {', meaning: 'For a conservative F, the potential f with ∇f = F and f(0, 0) = 0, evaluated at (x, y).' },
      { code: '  return lineIntegral(F, t => [t * x, t * y], 0, 1)', meaning: 'The work along the straight segment from the origin to (x, y). Any path would do; this one is simplest.' },
    ],
    tryIt: ['potentialAt((x, y) => [2 * x * y, x * x], 2, 3)', 'lineIntegral((x, y) => [2 * x * y, x * x], t => [2 * t * t, 3 * Math.sin(t * Math.PI / 2)], 0, 1)', 'lineIntegral((x, y) => [2 * x * y, x * x], t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', 'potentialAt((x, y) => [-y, x], 1, 1)', 'lineIntegral((x, y) => [-y, x], t => [t * t, t], 0, 1)'],
    checks: [
      { call: 'potentialAt((x, y) => [2 * x * y, x * x], 2, 3)', expect: 12, tolerance: 1e-8, message: 'f = x²y, so f(2, 3) = 12.' },
      { call: 'potentialAt((x, y) => [Math.cos(x), 2 * y], Math.PI / 2, 1)', expect: 2, tolerance: 1e-8, message: 'F = ∇(sin x + y²): f(π/2, 1) = 2.' },
    ],
    quiz: [
      { q: 'potentialAt of the whirlpool (−y, x) at (1, 1) is 0, but along the curve (t², t) the work is −1/3. What does that show?', options: ['The whirlpool has no potential: its work depends on the path (its curl is 2)', 'potentialAt is wrong', 'Rounding', 'Both are 0'], answer: 0, why: 'potentialAt only makes sense for conservative fields.' },
      { q: 'The line integral of ∇(x²y) round the unit circle is…', options: ['0: a closed loop ends where it started', '2π', '1', 'Undefined'], answer: 0, why: 'f(end) − f(start) = 0.' },
    ],
  },
  {
    id: 'gr-green', module: M, title: 'Green\'s theorem: circulation', minutes: 15,
    objective: 'Check that the work round a closed curve equals the total curl inside it.',
    why: { title: 'Add up the little whirlpools', story: 'Fill a region with tiny paddle wheels. Where two neighbours touch, their edges move in opposite directions and cancel. Only the outer boundary is left uncancelled. So the total spin inside equals the circulation round the edge. George Green, a self-taught miller from Nottingham, published this in 1828 in a pamphlet he paid to print.' },
    math: [
      '**Green\'s theorem**: for a region D with boundary C traversed anticlockwise, $\\oint_C \\mathbf F\\cdot d\\mathbf r = \\iint_D \\operatorname{curl}\\mathbf F\\,dA$.',
      'For F = (−y, x)/2, curl = 1, so the circulation is the **area** of D. A planimeter, a mechanical arm that measures areas by tracing a boundary, works by this.',
      'For conservative F both sides are 0: the curl is 0, and so is the loop.',
    ],
    notation: [{ tex: t`\oint_C P\,dx + Q\,dy = \iint_D \left(\frac{\partial Q}{\partial x} - \frac{\partial P}{\partial y}\right) dA`, say: 'Green\'s theorem.' }],
    predict: { question: 'F = (−y, x²). Circulation round the circle of radius 2?', answer: 'curl = 2x + 1. Over the disk, 2x averages to 0, so it is the area 4π.' },
    code: [{ append: `function greenCircle(F, R) {
  const around = lineIntegral(F, t => [R * Math.cos(t), R * Math.sin(t)], 0, 2 * Math.PI)
  const inside = polarIntegral((x, y) => curl2(F, x, y), 0, R, 0, 2 * Math.PI)
  return [around, inside]
}` }],
    explain: [
      { code: 'function greenCircle(F, R) {', meaning: 'Both sides of Green\'s theorem for the disk of radius R, so you can compare them.' },
      { code: '  const around = lineIntegral(F, t => [R * Math.cos(t), R * Math.sin(t)], 0, 2 * Math.PI)', meaning: 'The circulation: work once round the circle, anticlockwise.' },
      { code: '  const inside = polarIntegral((x, y) => curl2(F, x, y), 0, R, 0, 2 * Math.PI)', meaning: 'The total curl over the disk, in polar coordinates.' },
      { code: '  return [around, inside]', meaning: 'They should agree.' },
    ],
    picture: `${BOX}
const F = (x, y) => [-y, x * x]
drawField(ctx, box, F, colors.curves[0])
plotParametric(ctx, box, t => 2 * Math.cos(t), t => 2 * Math.sin(t), 0, 2 * Math.PI, colors.curves[1])`,
    tryIt: ['greenCircle((x, y) => [-y, x * x], 2)', '4 * Math.PI', 'greenCircle((x, y) => [-y / 2, x / 2], 1.5)', 'Math.PI * 1.5 * 1.5', 'greenCircle((x, y) => [2 * x * y, x * x], 1)', 'greenCircle((x, y) => [x * y * y, Math.exp(x)], 1)'],
    checks: [
      { call: 'greenCircle((x, y) => [-y, x * x], 2)[0]', expect: 4 * Math.PI, tolerance: 1e-6, message: 'The circulation of (−y, x²) round radius 2 is 4π.' },
      { call: 'greenCircle((x, y) => [-y, x * x], 2)[1]', expect: 4 * Math.PI, tolerance: 1e-5, message: 'The total curl inside is also 4π.' },
    ],
    quiz: [
      { q: 'greenCircle of (−y/2, x/2) gives the area of the disk. Why?', options: ['Its curl is 1/2 + 1/2 = 1, so the inside integral is ∬ 1 dA', 'Coincidence', 'The field is conservative', 'R is 1.5'], answer: 0, why: 'This is the planimeter\'s secret.' },
      { q: 'Why does only the boundary survive when the tiny whirlpools are added?', options: ['Shared inner edges are crossed in opposite directions and cancel', 'The inner ones are zero', 'The boundary is longer', 'By definition'], answer: 0, why: 'Every inner edge belongs to two cells, traversed both ways.' },
    ],
  },
  {
    id: 'gr-flux', module: M, title: 'Flux and divergence', minutes: 15,
    objective: 'Measure the flow out through a closed curve, and match it with the total divergence inside.',
    why: { title: 'Sources and sinks', story: 'Water flows out of a spring and into a drain. Draw a loop round the spring and more water leaves than enters: the net outflow is the flux. Shrink the loop to a point and you get the divergence, how strongly that point is a source. Green\'s theorem, turned through 90°, says the flux out equals the total divergence inside.' },
    math: [
      'For a closed curve r(t) traversed anticlockwise, the outward normal times arc length is $\\mathbf n\\,ds = (y\'(t), -x\'(t))\\,dt$: the velocity turned 90° clockwise.',
      'The **flux** out is $\\oint_C \\mathbf F\\cdot\\mathbf n\\,ds = \\int_a^b \\mathbf F(\\mathbf r(t))\\cdot(y\', -x\')\\,dt$.',
      'The **divergence** is $\\operatorname{div}\\mathbf F = P_x + Q_y$, the trace of the Jacobian. **Green (flux form)**: $\\oint_C \\mathbf F\\cdot\\mathbf n\\,ds = \\iint_D \\operatorname{div}\\mathbf F\\,dA$.',
      'Example: F = (x, y), div = 2. Through the unit circle the flux is 2 · π = 2π.',
    ],
    notation: [{ tex: t`\oint_C \mathbf F\cdot\mathbf n\,ds = \iint_D \left(\frac{\partial P}{\partial x} + \frac{\partial Q}{\partial y}\right) dA`, say: 'The divergence theorem in the plane.' }],
    predict: { question: 'The whirlpool (−y, x): flux out of any circle?', answer: '0: it flows round, never out. Its divergence is 0 + 0 = 0.' },
    code: [{ append: `function flux(F, r, a, b) {
  return simpson(t => {
    const [dx, dy] = velocity(r, t)
    return dotProduct(F(...r(t)), [dy, -dx])
  }, a, b, 200)
}

function divergence2(F, x, y) {
  const J = jacobian(([a, b]) => F(a, b), [x, y])
  return J[0][0] + J[1][1]
}` }],
    explain: [
      { code: 'function flux(F, r, a, b) {', meaning: 'The net flow of F out through the closed curve r (anticlockwise), from t = a to b.' },
      { code: '  return simpson(t => {', meaning: 'Add up, over time…' },
      { code: '    const [dx, dy] = velocity(r, t)', meaning: 'The velocity, unpacked.' },
      { code: '    return dotProduct(F(...r(t)), [dy, -dx])', meaning: '…the part of F along the outward normal (the velocity turned clockwise), times the arc length it covers.' },
      { code: '  }, a, b, 200)', meaning: 'Over the whole curve, with 200 Simpson strips.' },
      { code: 'function divergence2(F, x, y) {', meaning: 'How strongly (x, y) is a source (positive) or a sink (negative).' },
      { code: '  const J = jacobian(([a, b]) => F(a, b), [x, y])', meaning: 'The four partials, as in curl2.' },
      { code: '  return J[0][0] + J[1][1]', meaning: 'P_x + Q_y: the diagonal of the Jacobian (its trace).' },
    ],
    picture: `${BOX}
const F = (x, y) => [x - 1, y]
drawField(ctx, box, F, colors.curves[0])
plotParametric(ctx, box, t => 1 + 1.2 * Math.cos(t), t => 1.2 * Math.sin(t), 0, 2 * Math.PI, colors.curves[1])
plotParametric(ctx, box, t => -2.5 + 0.8 * Math.cos(t), t => 0.8 * Math.sin(t), 0, 2 * Math.PI, colors.curves[3])`,
    tryIt: ['flux((x, y) => [x, y], t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', 'polarIntegral((x, y) => divergence2((a, b) => [a, b], x, y), 0, 1, 0, 2 * Math.PI)', 'flux((x, y) => [-y, x], t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', 'divergence2((x, y) => [x * x, x * y], 1, 2)', 'flux((x, y) => [x * x, x * y], t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)'],
    checks: [
      { call: 'flux((x, y) => [x, y], t => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', expect: 2 * Math.PI, tolerance: 1e-7, message: 'F = (x, y) out of the unit circle: 2π.' },
      { call: 'divergence2((x, y) => [x * x, x * y], 1, 2)', expect: 3, tolerance: 1e-7, message: 'div (x², xy) = 2x + x = 3 at x = 1.' },
    ],
    quiz: [
      { q: 'In the picture, F = (x − 1, y) has divergence 2 everywhere. Why is the flux out of each circle positive, even the one far from the centre?', options: ['Every point is a source of strength 2: flux = 2 × area', 'Only the circle round (1, 0) has flux', 'The far circle has flux 0', 'Rounding'], answer: 0, why: 'More leaves than enters wherever div > 0.' },
      { q: 'flux of (x², xy) out of the unit circle is 0, though the divergence 3x is not 0. Why?', options: ['3x is positive on the right half and negative on the left; they cancel', 'flux is wrong', 'The field is a whirlpool', 'Rounding'], answer: 0, why: '∬ 3x dA over a disk centred at 0 is 0.' },
    ],
  },
  {
    id: 'gr-div-curl-3d', module: M, title: 'In space: Gauss and Stokes', minutes: 15,
    objective: 'Compute divergence and curl of a field in space, and check the divergence theorem on a ball.',
    why: { title: 'The equations of light', story: 'In 1865 Maxwell wrote electricity and magnetism as four equations about the divergence and curl of two fields in space. The theorems of Gauss (flux out of a surface = total divergence inside) and Stokes (circulation round a loop = curl through any surface it bounds) turn them between their point form and their whole-region form. From them Maxwell predicted that light is an electromagnetic wave.' },
    math: [
      'For $\\mathbf F = (P, Q, R)$: $\\operatorname{div}\\mathbf F = P_x + Q_y + R_z$ (the trace of the 3 × 3 Jacobian), and $\\operatorname{curl}\\mathbf F = (R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y)$.',
      'The plane curl is the third component of the space curl: a flat field spins about the z-axis.',
      '**Divergence theorem** (Gauss): $\\oiint_S \\mathbf F\\cdot\\mathbf n\\,dS = \\iiint_V \\operatorname{div}\\mathbf F\\,dV$. **Stokes**: $\\oint_C \\mathbf F\\cdot d\\mathbf r = \\iint_S \\operatorname{curl}\\mathbf F\\cdot\\mathbf n\\,dS$. Green\'s two forms are their flat versions.',
      'Check: F = (x, y, z) on the unit sphere points straight out with length 1, so the flux is the area 4π. Inside, div = 3, so ∭ 3 dV = 3 · 4π/3 = 4π.',
    ],
    notation: [{ tex: t`\nabla\cdot\mathbf F = P_x + Q_y + R_z, \qquad \nabla\times\mathbf F = \begin{vmatrix}\mathbf i & \mathbf j & \mathbf k\\ \partial_x & \partial_y & \partial_z\\ P & Q & R\end{vmatrix}`, say: 'Divergence is del dot F; curl is del cross F.' }],
    predict: { question: 'curl of (−y, x, 0)? div of (x, y, z)?', answer: 'curl = (0, 0, 2): spin about z, like the flat whirlpool. div = 3.' },
    code: [{ append: `function divergence3(F, x, y, z) {
  const J = jacobian(([a, b, c]) => F(a, b, c), [x, y, z])
  return J[0][0] + J[1][1] + J[2][2]
}

function curl3(F, x, y, z) {
  const J = jacobian(([a, b, c]) => F(a, b, c), [x, y, z])
  return [J[2][1] - J[1][2], J[0][2] - J[2][0], J[1][0] - J[0][1]]
}` }],
    explain: [
      { code: 'function divergence3(F, x, y, z) {', meaning: 'The divergence of a field in space at a point.' },
      { code: '  const J = jacobian(([a, b, c]) => F(a, b, c), [x, y, z])', meaning: 'All nine partials. Row i is component i (P, Q, R), column j is the variable (x, y, z).' },
      { code: '  return J[0][0] + J[1][1] + J[2][2]', meaning: 'P_x + Q_y + R_z: the trace.' },
      { code: 'function curl3(F, x, y, z) {', meaning: 'The curl of a field in space: the axis and rate of spin.' },
      { code: '  return [J[2][1] - J[1][2], J[0][2] - J[2][0], J[1][0] - J[0][1]]', meaning: '(R_y − Q_z, P_z − R_x, Q_x − P_y): each component is a plane curl in the plane at right angles to that axis.' },
    ],
    tryIt: ['divergence3((x, y, z) => [x, y, z], 1, 2, 3)', 'curl3((x, y, z) => [-y, x, 0], 1, 2, 3)', 'sphericalIntegral((x, y, z) => divergence3((a, b, c) => [a, b, c], x, y, z), 1)', '4 * Math.PI', 'curl3((x, y, z) => gradient((a, b) => a * a * b, x, y).concat([0]), 1, 2, 0)', 'divergence3((x, y, z) => curl3((a, b, c) => [b * c, a * a, Math.sin(c)], x, y, z), 0.5, 0.5, 0.5)'],
    checks: [
      { call: 'divergence3((x, y, z) => [x, y, z], 1, 2, 3)', expect: 3, tolerance: 1e-7, message: 'div (x, y, z) = 3.' },
      { call: 'curl3((x, y, z) => [-y, x, 0], 1, 2, 3)', expect: [0, 0, 2], tolerance: 1e-7, message: 'curl (−y, x, 0) = (0, 0, 2).' },
      { call: 'curl3((x, y, z) => [y * z, x * z, x * y], 1, 2, 3)', expect: [0, 0, 0], tolerance: 1e-7, message: '(yz, xz, xy) = ∇(xyz) has curl 0.' },
    ],
    quiz: [
      { q: 'The last try-it takes the divergence of a curl and gets about 0. Is that luck?', options: ['No: div(curl F) = 0 always, by Clairaut, like curl(∇f) = 0', 'Yes', 'Only at that point', 'Rounding'], answer: 0, why: 'The mixed partials cancel in pairs. A magnetic field is a curl, so it has no sources: no magnetic monopoles.' },
      { q: 'Gauss\'s theorem checked on the unit ball gives 4π on both sides for F = (x, y, z). What is each side?', options: ['Flux out of the sphere (area 4π × outward length 1), and ∭ div = 3 × volume 4π/3', 'Both are volumes', 'Both are areas', 'Circulations'], answer: 0, why: 'Surface integral on one side, volume integral on the other.' },
    ],
    explainBack: { prompt: 'Explain what Green\'s theorem says, in both its forms, and why it is true, then say how Stokes and Gauss extend it to space.', model: 'A vector field gives an arrow at each point. Its curl (Q_x − P_y) measures local spin, and its divergence (P_x + Q_y) measures how much it spreads out from a point; both come from the Jacobian. Green\'s theorem says the circulation of F round a closed curve, ∮ F · dr, equals the total curl inside, and the flux out through the curve, ∮ F · n ds, equals the total divergence inside. Why: cut the region into tiny cells. For each cell the circulation is its curl times its area. Adding the cells, every inner edge is crossed twice in opposite directions and cancels, leaving only the outer boundary. The flux form is the same argument with the normal in place of the tangent. A conservative field F = ∇f has curl 0, so its loop integrals are 0 and its line integrals are f(end) − f(start). In space, Stokes says the circulation round a loop equals the flux of curl F through any surface it bounds, and Gauss says the flux out of a closed surface equals the total divergence inside: the same "inside adds up to the boundary" idea, which is also the fundamental theorem of calculus.' },
  },
]
