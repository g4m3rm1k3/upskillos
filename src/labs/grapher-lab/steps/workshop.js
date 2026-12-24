// Module 36: the workshop. The engine pieces behind three new calculator pages: Simulation (a force
// typed as text, run with the learner's own steppers, framed by a view that fits the path),
// Geometry (where lines and circles meet, the circle through three points) and Matrix (row reduction
// with every operation recorded, so the page can show each step).
const t = String.raw
const M = 'The workshop: simulations, geometry and matrices'

export const workshop = [
  {
    id: 'gr-ws-force-text', module: M, title: 'A force typed as text', minutes: 14,
    objective: 'Turn two typed formulas, the accelerations across and up, into a force rule the steppers can run.',
    why: { title: 'The Simulation page', story: 'The calculator gets a Simulation page: type how a body accelerates, press play, and watch. The page must turn text such as "-k*x" into a force rule, exactly as the Graphs page turns "x^2" into a function. The tool is the same one you built in Module 1: calculate, with a scope holding the state\'s numbers.' },
    recall: [
      { q: 'What does secondLaw(force, m) return?', a: 'A stepper: it works out a = F/m from the force on the current state, moves the position with the current velocity and the velocity by a·dt (Euler).' },
      { q: 'What does calculate(text, scope) do with a name such as k?', a: 'evaluate looks it up in scope first, then in CONSTANTS; a function name is looked up in scope, then in FUNCTIONS.' },
      { q: 'Why does cromer keep a spring\'s energy steady when secondLaw does not?', a: 'It updates the velocity first and moves with the new velocity: a symplectic method, so energy only wobbles instead of growing.' },
      { q: 'What does rk4Motion pack into a list, and why?', a: '[x, y, vx, vy], so motion becomes a first-order system that rk4System can step.' },
    ],
    math: [
      'On the page the acceleration is typed as two formulas that may use the state\'s numbers t, x, y, vx and vy, plus any names defined on the Calculator page (k:=2 becomes a slider).',
      'With mass 1, force and acceleration are the same numbers, so the typed accelerations are the force rule.',
      'The scope for each evaluation is a copy of the calculator\'s memory with the state\'s numbers added on top: `{ ...memory, t: s.t, x: s.x, ... }`.',
    ],
    predict: { question: 'With memory { k: 2 }, what force does the text pair ("-k*x", "-k*y") give at x = 3, y = 1?', answer: '[−6, −2]: a spring of stiffness 2 pulling back to the origin.' },
    code: [{ append: `function forceFromText(ax, ay, memory) {
  return s => {
    const scope = { ...memory, t: s.t, x: s.x, y: s.y, vx: s.vx, vy: s.vy }
    return [calculate(ax, scope), calculate(ay, scope)]
  }
}` }],
    explain: [
      { code: 'function forceFromText(ax, ay, memory) {', meaning: 'ax and ay are formulas as text; memory holds names defined on the Calculator page.' },
      { code: '  return s => {', meaning: 'A force rule: a state in, a force out.' },
      { code: '    const scope = { ...memory, t: s.t, x: s.x, y: s.y, vx: s.vx, vy: s.vy }', meaning: 'Everything the formulas may use: the calculator\'s names, then this state\'s numbers.' },
      { code: '    return [calculate(ax, scope), calculate(ay, scope)]', meaning: 'Work out both formulas for this state.' },
    ],
    tryIt: ['forceFromText("-k*x", "-k*y", { k: 2 })(body(3, 1, 0, 0))', 'forceFromText("0", "-9.8 - 0.1*vy", {})(body(0, 0, 0, -20))', 'simulate(body(1, 0, 0, 1), 0.01, 100, cromer(forceFromText("-x", "-y", {}), 1)).at(-1)'],
    checks: [
      { call: 'forceFromText("-k*x", "-k*y", { k: 2 })(body(3, 1, 0, 0))', expect: [-6, -2], message: 'Evaluate each formula with the state\'s x and y and the memory\'s k.' },
      { call: 'forceFromText("0", "-9.8 - 0.1*vy", {})(body(0, 0, 0, -20))', expect: [0, -7.8], tolerance: 1e-12, message: 'The formulas may use the velocity too: vy = −20.' },
      { call: 'forceFromText("t", "0", {})({ t: 4, x: 0, y: 0, vx: 0, vy: 0 })', expect: [4, 0], message: 'Put the state\'s time t in the scope as well.' },
    ],
    quiz: [
      { q: 'Why copy the memory into a new scope rather than adding x and y to memory itself?', options: ['So the simulation never overwrites the calculator\'s own x or y', 'It is faster', 'calculate needs a new object', 'Memory cannot hold numbers'], answer: 0, why: 'A copy keeps the Calculator page\'s definitions unchanged.' },
      { q: 'Which text describes a ball falling with drag?', options: ['ax = "-c*vx", ay = "-9.8 - c*vy"', 'ax = "0", ay = "9.8"', 'ax = "-x", ay = "-y"', 'ax = "vx", ay = "vy"'], answer: 0, why: 'Gravity down, plus drag opposite the velocity.' },
    ],
  },
  {
    id: 'gr-ws-run-setup', module: M, title: 'One function runs any setup', minutes: 14,
    objective: 'Run a whole simulation from a plain description: formulas, starting state, time step, duration and method.',
    why: { title: 'The page hands over a description', story: 'The Simulation page collects what the learner typed into one object: the two formulas, where the body starts, how long to run, how big a tick, and which method. runSetup turns that description into a list of states, using the steppers you wrote.' },
    math: [
      'A **table of methods** maps a name to the function that makes a stepper: euler → secondLaw, cromer → cromer, rk4 → rk4Motion. All three take (force, m), so they are interchangeable.',
      'The number of steps is time ÷ dt, capped at 20 000 so a tiny dt cannot freeze the page.',
      'Switching the method on the page and watching the energy (or an orbit closing) is Module 30\'s lesson, live.',
    ],
    predict: { question: 'A setup runs for 2 s with dt = 0.01. How many states come back?', answer: '201: the start plus 200 steps.' },
    code: [{ append: `const STEPPERS = { euler: secondLaw, cromer: cromer, rk4: rk4Motion }

function runSetup(setup, memory) {
  const step = STEPPERS[setup.method](forceFromText(setup.ax, setup.ay, memory), 1)
  const n = Math.min(20000, Math.round(setup.time / setup.dt))
  return simulate(body(setup.x, setup.y, setup.vx, setup.vy), setup.dt, n, step)
}` }],
    explain: [
      { code: 'const STEPPERS = { euler: secondLaw, cromer: cromer, rk4: rk4Motion }', meaning: 'The methods by name. Each takes a force rule and a mass and returns a stepper.' },
      { code: 'function runSetup(setup, memory) {', meaning: 'setup holds ax, ay, the start x, y, vx, vy, dt, time and method.' },
      { code: '  const step = STEPPERS[setup.method](forceFromText(setup.ax, setup.ay, memory), 1)', meaning: 'Build the force rule from the text, and the chosen method\'s stepper with mass 1.' },
      { code: '  const n = Math.min(20000, Math.round(setup.time / setup.dt))', meaning: 'How many ticks fit in the time, never more than 20 000.' },
      { code: '  return simulate(body(setup.x, setup.y, setup.vx, setup.vy), setup.dt, n, step)', meaning: 'Run it from the starting state.' },
    ],
    tryIt: ['runSetup({ ax: "0", ay: "-9.8", x: 0, y: 0, vx: 3, vy: 10, dt: 0.01, time: 1, method: "rk4" }, {}).at(-1)', 'runSetup({ ax: "-k*x", ay: "-k*y", x: 1, y: 0, vx: 0, vy: 1, dt: 0.01, time: 1, method: "cromer" }, { k: 1 }).length'],
    checks: [
      { call: 'runSetup({ ax: "0", ay: "-9.8", x: 0, y: 0, vx: 3, vy: 10, dt: 0.01, time: 1, method: "rk4" }, {}).at(-1).y', expect: 5.1, tolerance: 1e-9, message: 'A throw for 1 s with RK4: y = 10 − 4.9 exactly.' },
      { call: 'runSetup({ ax: "0", ay: "0", x: 0, y: 0, vx: 1, vy: 0, dt: 0.01, time: 2, method: "euler" }, {}).length', expect: 201, message: 'time ÷ dt steps, plus the starting state.' },
      { call: 'runSetup({ ax: "0", ay: "0", x: 0, y: 0, vx: 1, vy: 0, dt: 0.00001, time: 10, method: "euler" }, {}).length', expect: 20001, message: 'Cap the number of steps at 20 000.' },
    ],
    quiz: [
      { q: 'Why does every entry in STEPPERS take the same inputs?', options: ['So runSetup can use whichever is chosen without special cases', 'JavaScript requires it', 'To save memory', 'They are the same function'], answer: 0, why: 'A common shape makes them interchangeable.' },
      { q: 'Why cap the steps at 20 000?', options: ['So a tiny dt cannot make the page hang', 'Simulations are inaccurate after that', 'Arrays cannot be longer', 'RK4 needs it'], answer: 0, why: 'The code runs in the sandbox, which stops anything that runs too long.' },
    ],
  },
  {
    id: 'gr-ws-fit-view', module: M, title: 'A view that fits the path', minutes: 12,
    objective: 'Choose a window that shows every point of a path, with a margin and the same scale across and up.',
    why: { title: 'Circles must look round', story: 'A simulation can go anywhere: a throw 40 m long, an orbit 3 units wide. The page must choose the window itself. It should include every point, leave a margin, and use the same number of units per pixel across and up, or circles would be drawn as ellipses.' },
    math: [
      'Find the smallest and largest x and y in the path, and add a margin of 10% of the bigger span.',
      'Units per pixel must be equal both ways. The window needs at least $(x_{\\max} - x_{\\min})/\\text{width}$ across and $(y_{\\max} - y_{\\min})/\\text{height}$ up, so use the larger, and widen the other range about its centre to match.',
    ],
    predict: { question: 'A path from (0, 0) to (10, 2) on 640 × 400: which direction decides the scale?', answer: 'Across: 12 units (with margin) over 640 pixels is more per pixel than 3.2 units over 400.' },
    code: [{ append: `function fitView(points, width, height) {
  const xs = points.map(p => p[0])
  const ys = points.map(p => p[1])
  const pad = 0.1 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1)
  const perPixel = Math.max((Math.max(...xs) - Math.min(...xs) + 2 * pad) / width, (Math.max(...ys) - Math.min(...ys) + 2 * pad) / height)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2
  return { xmin: cx - perPixel * width / 2, xmax: cx + perPixel * width / 2, ymin: cy - perPixel * height / 2, ymax: cy + perPixel * height / 2, width: width, height: height }
}` }],
    explain: [
      { code: 'function fitView(points, width, height) {', meaning: 'A view for a canvas of this size that shows every [x, y] point.' },
      { code: '  const xs = points.map(p => p[0])', meaning: 'All the x values.' },
      { code: '  const ys = points.map(p => p[1])', meaning: 'All the y values.' },
      { code: '  const pad = 0.1 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1)', meaning: 'A margin of 10% of the bigger span (at least 0.1, for a body that barely moves).' },
      { code: '  const perPixel = Math.max((Math.max(...xs) - Math.min(...xs) + 2 * pad) / width, (Math.max(...ys) - Math.min(...ys) + 2 * pad) / height)', meaning: 'Units per pixel: whichever direction needs more, so both fit.' },
      { code: '  const cx = (Math.min(...xs) + Math.max(...xs)) / 2', meaning: 'The middle of the path across.' },
      { code: '  const cy = (Math.min(...ys) + Math.max(...ys)) / 2', meaning: 'The middle of the path up.' },
      { code: '  return { xmin: cx - perPixel * width / 2, xmax: cx + perPixel * width / 2, ymin: cy - perPixel * height / 2, ymax: cy + perPixel * height / 2, width: width, height: height }', meaning: 'Centre the window on the path, with the same scale both ways.' },
    ],
    picture: `const states = simulate(body(0, 0, 12, 14), 0.02, 150, gravity(9.8)).filter(s => s.y >= 0)
const fit = fitView(states.map(s => [s.x, s.y]), canvas.width, canvas.height)
drawGraph(ctx, fit, [])
drawSeries(ctx, fit, states.map(s => [s.x, s.y]), colors.curves[0])`,
    tryIt: ['fitView([[0, 0], [10, 2]], 640, 400)', 'fitView([[-1, -1], [1, 1]], 640, 400)'],
    checks: [
      { call: 'fitView([[0, 0], [10, 2]], 640, 400)', expect: { xmin: -1, xmax: 11, ymin: -2.75, ymax: 4.75, width: 640, height: 400 }, tolerance: 1e-9, message: 'Margin 1 each side across decides the scale (12/640); the y range is widened to match about its centre, 1.' },
      { call: '(v => (v.xmax - v.xmin) / v.width - (v.ymax - v.ymin) / v.height)(fitView([[0, 0], [1, 9]], 640, 400))', expect: 0, tolerance: 1e-12, message: 'Units per pixel must be the same across and up.' },
    ],
    quiz: [
      { q: 'What goes wrong if x and y use different units per pixel?', options: ['Circles look like ellipses and angles look wrong', 'Nothing', 'The graph is upside down', 'Points disappear'], answer: 0, why: 'Equal scales keep shapes true.' },
      { q: 'Why use the larger of the two units-per-pixel values?', options: ['So the direction that needs more room still fits', 'To zoom in', 'It is faster', 'To keep the origin centred'], answer: 0, why: 'The smaller would cut off part of the path.' },
    ],
  },
  {
    id: 'gr-ws-line-meet', module: M, title: 'Geometry: where two lines meet', minutes: 14,
    objective: 'Find where the line through A and B crosses the line through C and D, or report that they are parallel.',
    why: { title: 'The Geometry page', story: 'The calculator gets a Geometry page where you place points and draw lines and circles through them, as in a geometry app. Every construction needs intersections. Two lines meet where both of their parametric equations give the same point: a 2 × 2 linear system.' },
    math: [
      'The line through A and B is $A + s(B - A)$; the line through C and D is $C + u(D - C)$. They meet where $A + s\\mathbf u = C + u\\mathbf v$, with $\\mathbf u = B - A$, $\\mathbf v = D - C$.',
      'Rearranged: $s\\mathbf u - u\\mathbf v = C - A$, a linear system in s and u with matrix columns $\\mathbf u$ and $-\\mathbf v$.',
      'If the determinant is 0 the directions are parallel: no single meeting point (none, or the same line). Otherwise Cramer\'s rule gives s, and the point is $A + s\\mathbf u$.',
    ],
    predict: { question: 'The diagonals of the square (0, 0), (2, 0), (2, 2), (0, 2): where do they cross?', answer: 'At the centre (1, 1).' },
    code: [{ append: `function lineMeet(a, b, c, d) {
  const u = add(b, scale(-1, a))
  const v = add(d, scale(-1, c))
  const A = [[u[0], -v[0]], [u[1], -v[1]]]
  if (Math.abs(det2(A)) < 1e-12) return null
  const [s] = cramer(A, add(c, scale(-1, a)))
  return add(a, scale(s, u))
}` }],
    explain: [
      { code: 'function lineMeet(a, b, c, d) {', meaning: 'The line through points a and b, and the line through c and d.' },
      { code: '  const u = add(b, scale(-1, a))', meaning: 'The first line\'s direction, B − A.' },
      { code: '  const v = add(d, scale(-1, c))', meaning: 'The second line\'s direction, D − C.' },
      { code: '  const A = [[u[0], -v[0]], [u[1], -v[1]]]', meaning: 'The system s·u − t·v = C − A, with columns u and −v.' },
      { code: '  if (Math.abs(det2(A)) < 1e-12) return null', meaning: 'Determinant 0: the lines are parallel, with no single meeting point.' },
      { code: '  const [s] = cramer(A, add(c, scale(-1, a)))', meaning: 'Solve for s, how far along the first line the meeting point is.' },
      { code: '  return add(a, scale(s, u))', meaning: 'The meeting point itself.' },
    ],
    tryIt: ['lineMeet([0, 0], [2, 2], [0, 2], [2, 0])', 'lineMeet([0, 0], [1, 1], [0, 1], [1, 2])', 'lineMeet([0, 1], [4, 3], [2, -2], [2, 5])'],
    checks: [
      { call: 'lineMeet([0, 0], [2, 2], [0, 2], [2, 0])', expect: [1, 1], tolerance: 1e-12, message: 'The square\'s diagonals cross at its centre.' },
      { call: 'lineMeet([0, 1], [4, 3], [2, -2], [2, 5])', expect: [2, 2], tolerance: 1e-12, message: 'A vertical line x = 2 meets y = 1 + x/2 at (2, 2).' },
      { call: 'lineMeet([0, 0], [1, 1], [0, 1], [1, 2])', expect: null, message: 'Parallel lines do not meet: return null.' },
    ],
    quiz: [
      { q: 'What does det2 = 0 tell you about two lines?', options: ['They are parallel (or the same line)', 'They are perpendicular', 'They meet at the origin', 'Nothing'], answer: 0, why: 'The direction vectors are multiples of each other.' },
      { q: 'If s = 0.5 at the meeting point, where is it on the first line?', options: ['Halfway between A and B', 'At A', 'At B', 'Beyond B'], answer: 0, why: 'A + 0.5(B − A) is the midpoint.' },
    ],
  },
  {
    id: 'gr-ws-circle-line', module: M, title: 'Geometry: where a line cuts a circle', minutes: 16,
    objective: 'Find the 0, 1 or 2 points where a line meets a circle, by solving a quadratic.',
    why: { title: 'A quadratic in disguise', story: 'Put the line\'s point A + s(B − A) into the circle\'s equation |P − centre|² = r² and out comes a quadratic in s. Its discriminant says everything: two crossings, a tangent touching once, or a miss.' },
    math: [
      'With $\\mathbf d = B - A$ and $\\mathbf f = A - \\text{centre}$: $|\\mathbf f + s\\mathbf d|^2 = r^2$ expands to $(\\mathbf d\\cdot\\mathbf d)s^2 + 2(\\mathbf d\\cdot\\mathbf f)s + (\\mathbf f\\cdot\\mathbf f - r^2) = 0$.',
      'The discriminant $B^2 - 4AC$ decides: negative, the line misses; zero, it is a tangent; positive, two points.',
      'Each solution s gives a point $A + s\\mathbf d$.',
    ],
    predict: { question: 'The line y = 3 and the circle of radius 5 at the origin: where do they meet? And y = 5?', answer: 'y = 3: at (±4, 3). y = 5: only at (0, 5), a tangent.' },
    code: [{ append: `function circleLineMeet(centre, r, a, b) {
  const d = add(b, scale(-1, a))
  const f = add(a, scale(-1, centre))
  const A = dotProduct(d, d)
  const B = 2 * dotProduct(d, f)
  const C = dotProduct(f, f) - r * r
  const disc = B * B - 4 * A * C
  if (disc < 0) return []
  return [...new Set([(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)])].map(s => add(a, scale(s, d)))
}` }],
    explain: [
      { code: 'function circleLineMeet(centre, r, a, b) {', meaning: 'The circle with this centre and radius r, and the line through a and b.' },
      { code: '  const d = add(b, scale(-1, a))', meaning: 'The line\'s direction.' },
      { code: '  const f = add(a, scale(-1, centre))', meaning: 'From the centre to the line\'s starting point.' },
      { code: '  const A = dotProduct(d, d)', meaning: 'The s² coefficient.' },
      { code: '  const B = 2 * dotProduct(d, f)', meaning: 'The s coefficient.' },
      { code: '  const C = dotProduct(f, f) - r * r', meaning: 'The constant term.' },
      { code: '  const disc = B * B - 4 * A * C', meaning: 'The discriminant.' },
      { code: '  if (disc < 0) return []', meaning: 'Negative: the line misses the circle.' },
      { code: '  return [...new Set([(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)])].map(s => add(a, scale(s, d)))', meaning: 'The quadratic formula\'s two roots (a Set drops the repeat when they are equal, a tangent), each turned into a point on the line.' },
    ],
    tryIt: ['circleLineMeet([0, 0], 5, [-10, 3], [10, 3])', 'circleLineMeet([0, 0], 5, [-10, 5], [10, 5])', 'circleLineMeet([0, 0], 5, [-10, 6], [10, 6])'],
    checks: [
      { call: 'circleLineMeet([0, 0], 5, [-10, 3], [10, 3])', expect: [[-4, 3], [4, 3]], tolerance: 1e-12, message: 'Two crossings at (±4, 3).' },
      { call: 'circleLineMeet([0, 0], 5, [-10, 5], [10, 5])', expect: [[0, 5]], tolerance: 1e-12, message: 'A tangent touches once: one point.' },
      { call: 'circleLineMeet([0, 0], 5, [-10, 6], [10, 6])', expect: [], message: 'A miss: no points.' },
    ],
    quiz: [
      { q: 'The discriminant is exactly 0. The line is…', options: ['a tangent', 'through the centre', 'missing the circle', 'a diameter'], answer: 0, why: 'One repeated root: it touches at one point.' },
      { q: 'Why is the s² coefficient d·d?', options: ['|f + sd|² expands to s²(d·d) + 2s(d·f) + f·f', 'It is the radius', 'It makes s a unit', 'By definition'], answer: 0, why: 'The dot product distributes like multiplication.' },
    ],
  },
  {
    id: 'gr-ws-circles', module: M, title: 'Geometry: where two circles meet', minutes: 16,
    objective: 'Find where two circles cross, using the line through their centres and Pythagoras.',
    why: { title: 'Compass constructions', story: 'Every ruler-and-compass construction, from bisecting a line to drawing a hexagon, uses circles crossing circles. The crossings lie on a line at right angles to the line joining the centres, at a distance Pythagoras can find.' },
    math: [
      'Let the centres be d apart. The crossing points sit above and below a point on the centre line, a distance a from the first centre, where $a = \\dfrac{r_1^2 - r_2^2 + d^2}{2d}$ (subtract the two Pythagoras equations $a^2 + h^2 = r_1^2$ and $(d - a)^2 + h^2 = r_2^2$).',
      'Then $h = \\sqrt{r_1^2 - a^2}$ is how far the points are from the centre line. If $r_1^2 - a^2 < 0$ the circles do not meet.',
      'Step a along the centre line, then h either way at right angles: the turned vector $(-y, x)$ is at right angles to $(x, y)$.',
    ],
    predict: { question: 'Circles of radius 5 centred at (0, 0) and (6, 0): where do they meet?', answer: 'a = 3, h = 4: at (3, 4) and (3, −4).' },
    code: [{ append: `function circlesMeet(c1, r1, c2, r2) {
  const between = add(c2, scale(-1, c1))
  const d = norm(between)
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
  const h2 = r1 * r1 - a * a
  if (d === 0 || h2 < 0) return []
  const base = add(c1, scale(a / d, between))
  const across = scale(Math.sqrt(h2) / d, [-between[1], between[0]])
  return h2 === 0 ? [base] : [add(base, across), add(base, scale(-1, across))]
}` }],
    explain: [
      { code: 'function circlesMeet(c1, r1, c2, r2) {', meaning: 'Two circles: centres c1, c2 and radii r1, r2.' },
      { code: '  const between = add(c2, scale(-1, c1))', meaning: 'From the first centre to the second.' },
      { code: '  const d = norm(between)', meaning: 'The distance between the centres.' },
      { code: '  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)', meaning: 'How far along the centre line the crossings sit.' },
      { code: '  const h2 = r1 * r1 - a * a', meaning: 'Pythagoras: the square of their distance from that line.' },
      { code: '  if (d === 0 || h2 < 0) return []', meaning: 'Same centre, or too far apart (or one inside the other): no crossings.' },
      { code: '  const base = add(c1, scale(a / d, between))', meaning: 'The foot point on the centre line.' },
      { code: '  const across = scale(Math.sqrt(h2) / d, [-between[1], between[0]])', meaning: 'A vector of length h at right angles to the centre line.' },
      { code: '  return h2 === 0 ? [base] : [add(base, across), add(base, scale(-1, across))]', meaning: 'Touching circles meet once; otherwise go h either way.' },
    ],
    tryIt: ['circlesMeet([0, 0], 5, [6, 0], 5)', 'circlesMeet([0, 0], 1, [5, 0], 1)', 'circlesMeet([0, 0], 2, [4, 0], 2)', 'circlesMeet([0, 0], 1, [1, 0], 1)'],
    checks: [
      { call: 'circlesMeet([0, 0], 5, [6, 0], 5)', expect: [[3, 4], [3, -4]], tolerance: 1e-12, message: 'a = 3 along, h = 4 either side.' },
      { call: 'circlesMeet([0, 0], 2, [4, 0], 2)', expect: [[2, 0]], tolerance: 1e-12, message: 'Circles that just touch meet once.' },
      { call: 'circlesMeet([0, 0], 1, [5, 0], 1)', expect: [], message: 'Too far apart: no crossings.' },
    ],
    quiz: [
      { q: 'Two circles of radius 1 with centres 1 apart cross at points that, with the centres, make…', options: ['two equilateral triangles', 'a square', 'a right angle', 'a straight line'], answer: 0, why: 'All four distances are 1: Euclid\'s first construction.' },
      { q: 'Why is [−y, x] at right angles to [x, y]?', options: ['Their dot product is −xy + yx = 0', 'It is longer', 'It is a rotation by 180°', 'By definition'], answer: 0, why: 'Zero dot product means perpendicular.' },
    ],
  },
  {
    id: 'gr-ws-circumcircle', module: M, title: 'Geometry: the circle through three points', minutes: 14,
    objective: 'Find the one circle through three points, by solving for the centre that is equally far from all three.',
    why: { title: 'Three points fix a circle', story: 'GPS, earthquake location and old surveyors all rely on this: three points that are not in a line lie on exactly one circle. Its centre is equally far from all three, and "equally far" turns into a 2 × 2 linear system.' },
    math: [
      'The centre P satisfies $|P - A|^2 = |P - B|^2$. Expanding, the $|P|^2$ cancels and leaves a line: $2(B - A)\\cdot P = |B|^2 - |A|^2$, the perpendicular bisector of AB.',
      'The same with C gives a second line. Their meeting point is the centre, found by solveSystem; the radius is the distance to A.',
      'If A, B and C are in a straight line, the bisectors are parallel and the system is singular: no circle passes through all three.',
    ],
    predict: { question: 'Which circle passes through (1, 0), (0, 1) and (−1, 0)?', answer: 'The unit circle: centre (0, 0), radius 1.' },
    code: [{ append: `function circleThrough(a, b, c) {
  const rows = [scale(2, add(b, scale(-1, a))), scale(2, add(c, scale(-1, a)))]
  const centre = solveSystem(rows, [dotProduct(b, b) - dotProduct(a, a), dotProduct(c, c) - dotProduct(a, a)])
  return { centre: centre, r: norm(add(a, scale(-1, centre))) }
}` }],
    explain: [
      { code: 'function circleThrough(a, b, c) {', meaning: 'The circle through three points.' },
      { code: '  const rows = [scale(2, add(b, scale(-1, a))), scale(2, add(c, scale(-1, a)))]', meaning: 'The coefficients of the two perpendicular bisectors: 2(B − A) and 2(C − A).' },
      { code: '  const centre = solveSystem(rows, [dotProduct(b, b) - dotProduct(a, a), dotProduct(c, c) - dotProduct(a, a)])', meaning: 'Their right-hand sides |B|² − |A|² and |C|² − |A|²; solving gives the centre.' },
      { code: '  return { centre: centre, r: norm(add(a, scale(-1, centre))) }', meaning: 'The radius is the distance from the centre to any of the points.' },
    ],
    tryIt: ['circleThrough([1, 0], [0, 1], [-1, 0])', 'circleThrough([0, 0], [4, 0], [0, 3])', 'circleThrough([0, 0], [1, 1], [2, 2])'],
    checks: [
      { call: 'circleThrough([1, 0], [0, 1], [-1, 0])', expect: { centre: [0, 0], r: 1 }, tolerance: 1e-12, message: 'The unit circle.' },
      { call: 'circleThrough([0, 0], [4, 0], [0, 3])', expect: { centre: [2, 1.5], r: 2.5 }, tolerance: 1e-12, message: 'A right angle at the origin: the centre is the midpoint of the hypotenuse.' },
      { call: 'circleThrough([0, 0], [1, 1], [2, 2])', throws: true, message: 'Three points in a line give a singular system.' },
    ],
    quiz: [
      { q: 'For a right-angled triangle, where is the centre of the circle through its corners?', options: ['The midpoint of the hypotenuse', 'The right-angle corner', 'Inside, at the centroid', 'Outside'], answer: 0, why: 'Thales\' theorem, seen in the second check.' },
      { q: 'Why does |P|² cancel in |P − A|² = |P − B|²?', options: ['It appears on both sides', 'P is a unit vector', 'A and B are perpendicular', 'It does not'], answer: 0, why: 'What is left is linear in P: a line.' },
    ],
  },
  {
    id: 'gr-ws-pivot', module: M, title: 'Matrices: one pivot, every operation written down', minutes: 16,
    objective: 'Clear a column around a pivot with row operations, and record each one with its result, for the Matrix page.',
    why: { title: 'Show your working', story: 'The Matrix Reducer tool in this app shows every row operation, which is how row reduction is learned by hand. rref only returns the answer. pivotOn does the same work on one column but keeps a diary: what was done, and the matrix after it.' },
    math: [
      'To pivot on the entry in row r, column c: divide row r by that entry so it becomes 1, then for each other row i subtract (its entry in column c) × row r, which makes the rest of the column 0.',
      'Each operation is recorded as { say, matrix }: say is the operation in the usual notation, such as "R2 − 3·R1", and matrix is the result after it.',
      'Entries smaller than 10⁻¹² are treated as 0, so rounding dust does not create pointless steps.',
    ],
    predict: { question: 'Pivot on the 2 in [[2, 4], [3, 1]]. What are the steps?', answer: 'R1 ÷ 2 gives [[1, 2], [3, 1]]; then R2 − 3·R1 gives [[1, 2], [0, −5]].' },
    code: [{ append: `function pivotOn(R, row, col) {
  const steps = []
  const p = R[row][col]
  if (Math.abs(p - 1) > 1e-12) {
    R = scaleRow(R, row, 1 / p)
    steps.push({ say: 'R' + (row + 1) + ' ÷ ' + p, matrix: R })
  }
  for (let i = 0; i < R.length; i = i + 1) {
    const m = R[i][col]
    if (i === row || Math.abs(m) < 1e-12) continue
    R = addRowMultiple(R, i, row, -m)
    steps.push({ say: 'R' + (i + 1) + (m > 0 ? ' − ' : ' + ') + Math.abs(m) + '·R' + (row + 1), matrix: R })
  }
  return steps
}` }],
    explain: [
      { code: 'function pivotOn(R, row, col) {', meaning: 'Make R[row][col] a 1 and clear the rest of its column, writing down each step.' },
      { code: '  const steps = []', meaning: 'The diary of operations.' },
      { code: '  const p = R[row][col]', meaning: 'The pivot entry.' },
      { code: '  if (Math.abs(p - 1) > 1e-12) {', meaning: 'If it is not already 1…' },
      { code: '    R = scaleRow(R, row, 1 / p)', meaning: '…divide its row by it.' },
      { code: '    steps.push({ say: \'R\' + (row + 1) + \' ÷ \' + p, matrix: R })', meaning: 'Record it. Rows are numbered from 1 for people.' },
      { code: '  for (let i = 0; i < R.length; i = i + 1) {', meaning: 'Every row…' },
      { code: '    const m = R[i][col]', meaning: 'Its entry in the pivot column.' },
      { code: '    if (i === row || Math.abs(m) < 1e-12) continue', meaning: 'Skip the pivot row itself, and rows that are already 0 there.' },
      { code: '    R = addRowMultiple(R, i, row, -m)', meaning: 'Subtract m times the pivot row: the entry becomes 0.' },
      { code: '    steps.push({ say: \'R\' + (i + 1) + (m > 0 ? \' − \' : \' + \') + Math.abs(m) + \'·R\' + (row + 1), matrix: R })', meaning: 'Record it as people write it: "R2 − 3·R1", or "+" when m is negative.' },
      { code: '  return steps', meaning: 'The steps, each with the matrix after it.' },
    ],
    tryIt: ['pivotOn([[2, 4], [3, 1]], 0, 0)', 'pivotOn([[1, 2], [-2, 1]], 0, 0)', 'pivotOn([[1, 0], [0, 1]], 0, 0)'],
    checks: [
      { call: 'pivotOn([[2, 4], [3, 1]], 0, 0)', expect: [{ say: 'R1 ÷ 2', matrix: [[1, 2], [3, 1]] }, { say: 'R2 − 3·R1', matrix: [[1, 2], [0, -5]] }], tolerance: 1e-12, message: 'Scale the pivot row, then clear the column, recording both.' },
      { call: 'pivotOn([[1, 2], [-2, 1]], 0, 0).map(s => s.say)', expect: ['R2 + 2·R1'], message: 'A negative entry is cleared by adding: write "+".' },
      { call: 'pivotOn([[1, 0], [0, 1]], 0, 0)', expect: [], message: 'Nothing to do: no steps.' },
    ],
    quiz: [
      { q: 'After pivotOn(R, 1, 2), what is in column 3 of R?', options: ['1 in row 2 and 0 everywhere else', 'All 1s', 'All 0s', 'Unchanged'], answer: 0, why: 'Rows and columns are numbered from 0 in code; the pivot becomes 1 and the rest 0.' },
      { q: 'Why record a copy of the matrix with each step?', options: ['So the page can show the matrix after every operation', 'To undo mistakes', 'For speed', 'It is required by JavaScript'], answer: 0, why: 'Showing each stage is the point of the Matrix page.' },
    ],
  },
  {
    id: 'gr-ws-reduce-steps', module: M, title: 'Matrices: row reduction, step by step', minutes: 16,
    objective: 'Reduce any matrix to reduced row echelon form, swapping rows when needed, with every operation recorded.',
    why: { title: 'The whole elimination, narrated', story: 'Move along the columns. In each, choose the row with the biggest entry as the pivot (partial pivoting, as in rowEchelon), swap it up, and pivot on it. The diary of steps is what the Matrix page shows, and the last matrix is the RREF.' },
    math: [
      'Column by column: if every entry from the current row down is 0, the column has no pivot; move on. Otherwise swap the biggest one up, then pivotOn it, and move to the next row.',
      'Choosing the biggest entry keeps rounding errors small: dividing by a tiny pivot magnifies them.',
      'The last recorded matrix equals rref of the original (up to rounding), so the page\'s steps always end at the same answer as the rref command.',
    ],
    predict: { question: 'How many steps does reduceSteps take for [[0, 1], [1, 0]]?', answer: 'One: swap R1 and R2. The result is already the identity.' },
    code: [{ append: `function reduceSteps(M) {
  let R = M.map(row => row.slice())
  const steps = []
  let row = 0
  for (let col = 0; col < R[0].length && row < R.length; col = col + 1) {
    let best = row
    for (let i = row + 1; i < R.length; i = i + 1) if (Math.abs(R[i][col]) > Math.abs(R[best][col])) best = i
    if (Math.abs(R[best][col]) < 1e-12) continue
    if (best !== row) {
      R = swapRows(R, row, best)
      steps.push({ say: 'Swap R' + (row + 1) + ' and R' + (best + 1), matrix: R })
    }
    const done = pivotOn(R, row, col)
    steps.push(...done)
    if (done.length) R = done.at(-1).matrix
    row = row + 1
  }
  return steps
}` }],
    explain: [
      { code: 'function reduceSteps(M) {', meaning: 'Gauss–Jordan elimination on M, returning every step.' },
      { code: '  let R = M.map(row => row.slice())', meaning: 'Work on a copy, leaving M unchanged.' },
      { code: '  const steps = []', meaning: 'The diary.' },
      { code: '  let row = 0', meaning: 'The row where the next pivot goes.' },
      { code: '  for (let col = 0; col < R[0].length && row < R.length; col = col + 1) {', meaning: 'Each column in turn, until we run out of rows.' },
      { code: '    let best = row', meaning: 'The candidate pivot row.' },
      { code: '    for (let i = row + 1; i < R.length; i = i + 1) if (Math.abs(R[i][col]) > Math.abs(R[best][col])) best = i', meaning: 'Partial pivoting: the row below with the biggest entry in this column.' },
      { code: '    if (Math.abs(R[best][col]) < 1e-12) continue', meaning: 'All zero from here down: no pivot in this column.' },
      { code: '    if (best !== row) {', meaning: 'If the best row is not already in place…' },
      { code: '      R = swapRows(R, row, best)', meaning: '…swap it up…' },
      { code: '      steps.push({ say: \'Swap R\' + (row + 1) + \' and R\' + (best + 1), matrix: R })', meaning: '…and record the swap.' },
      { code: '    const done = pivotOn(R, row, col)', meaning: 'Make the pivot 1 and clear its column, with its own steps.' },
      { code: '    steps.push(...done)', meaning: 'Add them to the diary.' },
      { code: '    if (done.length) R = done.at(-1).matrix', meaning: 'Carry on from the last matrix.' },
      { code: '    row = row + 1', meaning: 'The next pivot goes one row down.' },
      { code: '  return steps', meaning: 'Every operation; the last matrix is the RREF.' },
    ],
    tryIt: ['reduceSteps([[0, 1], [1, 0]])', 'reduceSteps([[2, 4, 6], [1, 3, 5]]).map(s => s.say)', 'reduceSteps([[1, 2, 3], [4, 5, 6], [7, 8, 10]]).at(-1).matrix'],
    checks: [
      { call: 'reduceSteps([[0, 1], [1, 0]])', expect: [{ say: 'Swap R1 and R2', matrix: [[1, 0], [0, 1]] }], message: 'A zero in the pivot place: swap the bigger row up.' },
      { call: 'reduceSteps([[1, 2, 3], [4, 5, 6], [7, 8, 10]]).at(-1).matrix', expect: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], tolerance: 1e-9, message: 'An invertible matrix reduces to the identity.' },
      { call: 'reduceSteps([[1, 2], [2, 4]]).at(-1).matrix', expect: [[1, 2], [0, 0]], tolerance: 1e-12, message: 'A singular matrix: the second column has no pivot.' },
    ],
    quiz: [
      { q: 'Why pick the biggest entry as the pivot?', options: ['Dividing by a tiny number magnifies rounding errors', 'It is always 1', 'It finishes sooner', 'To keep rows in order'], answer: 0, why: 'Partial pivoting keeps the multipliers at most 1 in size.' },
      { q: 'A column with no pivot means…', options: ['a free variable: the matrix is not invertible', 'the matrix is the identity', 'a mistake', 'the column is negative'], answer: 0, why: 'Rank is less than the number of columns.' },
    ],
    explainBack: { prompt: 'Explain how the Simulation page turns the text "-k*x", "-k*y" and a starting point into an animation, naming the functions involved and the file each lives in.', model: 'The page passes a setup object and the calculator memory to runSetup in physics.js. forceFromText builds a force rule: for each state it copies the memory, adds t, x, y, vx and vy, and evaluates both formulas with calculate (tokenize, parse, evaluate). STEPPERS picks secondLaw, cromer or rk4Motion, which turn the force into a stepper with mass 1, and simulate repeats the stepper n = time/dt times (at most 20 000), keeping every state. fitView in physics.js chooses a window that holds the whole path with equal scales, and the page draws frames with animate: grid, axes and labels from plot.js, the trail with drawSeries, and a dot for the body. The Geometry page uses lineMeet, circleLineMeet, circlesMeet and circleThrough, all small linear algebra; the Matrix page shows reduceSteps, which records each swap and pivotOn step.' },
  },
]
