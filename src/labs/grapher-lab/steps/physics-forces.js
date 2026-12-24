// Phase P, part 4: forces and experiments, woven into Modules 18–23. Forces are vectors and add;
// Newton's second law turns a force into a stepper; an incline splits gravity with dot products; a
// rigid body turns with a rotation matrix; hanging weights are a linear system; collisions are solved
// with Cramer's rule; noisy experiments are fitted by least squares; coupled springs have normal modes
// that are eigenvectors.
const t = String.raw

const VECTORS = 'Vectors and linear combinations'
const TRANSFORMATIONS = 'Matrices as transformations'
const SYSTEMS = 'Solving systems: elimination'
const DETERMINANTS = 'Determinants and inverses'
const LEAST_SQUARES = 'Orthogonality and least squares'
const EIGEN = 'Eigenvalues and eigenvectors'

export const vectorsPhysics = [
  {
    id: 'gr-ph-net-force', module: VECTORS, title: 'Physics: forces are vectors, and they add', minutes: 14,
    objective: 'Add several forces acting on one body to find the single force with the same effect.',
    why: { title: 'Tug of war in two dimensions', story: 'A boat is pulled by a rope to the north-east while the current pushes it south. Which way does it go? Forces have a size and a direction, so they are vectors, and the body responds to their sum, the **net force** (or resultant).' },
    math: [
      'Each force is a vector [Fx, Fy] in newtons. Forces on the same body add component by component: $\\mathbf F_{\\text{net}} = \\mathbf F_1 + \\mathbf F_2 + \\cdots$.',
      'If the net force is zero the forces **balance**: the body keeps its velocity (Newton\'s first law). A book resting on a table feels gravity down and the table\'s push up, and they cancel.',
      'Adding a list of vectors is a running total starting from [0, 0]. JavaScript\'s reduce does exactly that.',
    ],
    notation: [{ tex: t`\mathbf F_{\text{net}} = \sum_i \mathbf F_i`, say: 'The net force is the sum of all the forces.' }],
    predict: { question: 'Forces [3, 4], [−1, 2] and [0, −6] act together. What is the net force?', answer: '[2, 0]: 2 N to the right, with the vertical parts cancelling.' },
    code: [{ append: `function netForce(forces) {
  return forces.reduce((total, f) => add(total, f), [0, 0])
}` }],
    explain: [
      { code: 'function netForce(forces) {', meaning: 'forces is a list of force vectors acting on one body.' },
      { code: '  return forces.reduce((total, f) => add(total, f), [0, 0])', meaning: 'Start from the zero vector and add each force in turn: the resultant.' },
    ],
    picture: `const forces = [[3, 4], [-1, 2], [0, -6]]
drawGraph(ctx, view, [])
forces.forEach((f, i) => drawArrow(ctx, view, [0, 0], f, colors.curves[i]))
drawArrow(ctx, view, [0, 0], netForce(forces), colors.ink)`,
    tryIt: ['netForce([[3, 4], [-1, 2], [0, -6]])', 'netForce([[0, -9.8], [0, 9.8]])', 'netForce([])'],
    checks: [
      { call: 'netForce([[3, 4], [-1, 2], [0, -6]])', expect: [2, 0], message: 'Add the forces component by component.' },
      { call: 'netForce([[0, -9.8], [0, 9.8]])', expect: [0, 0], message: 'Equal and opposite forces balance.' },
      { call: 'netForce([])', expect: [0, 0], message: 'No forces at all: the net force is the zero vector.' },
    ],
    quiz: [
      { q: 'Two 5 N forces act on a body, at right angles. How big is the net force?', options: ['About 7.07 N', '10 N', '0 N', '5 N'], answer: 0, why: '√(5² + 5²) = 5√2.' },
      { q: 'A lamp hangs still from the ceiling. The net force on it is…', options: ['zero', 'its weight', 'the tension', 'upwards'], answer: 0, why: 'It is not accelerating, so the forces balance.' },
    ],
  },
  {
    id: 'gr-ph-newton', module: VECTORS, title: 'Physics: Newton\'s second law makes any stepper', minutes: 16,
    objective: 'Turn any force rule into a stepper with F = ma, so every later simulation is one line.',
    why: { title: 'One law for everything', story: 'gravity(g) built its acceleration in. But springs, drag, magnets and planets all push differently. Newton\'s second law says the acceleration is always the net force divided by the mass. Write that once, and the force rule becomes the only thing that changes.' },
    math: [
      '$\\mathbf a = \\mathbf F / m$: a bigger force gives more acceleration, a bigger mass less. The acceleration has the same direction as the net force.',
      'A **force rule** is a function from the state to a force vector: gravity is `s => [0, -m * g]`, a spring tied to the origin is `s => [-k * s.x, -k * s.y]`, and both can depend on velocity (drag).',
      'secondLaw(force, m) makes a stepper: work out the acceleration from the force, move the position with the current velocity, then change the velocity by a·dt. It is Euler\'s method, like gravity.',
    ],
    notation: [{ tex: t`\mathbf a = \frac{\mathbf F}{m}`, say: 'Newton\'s second law: acceleration is force divided by mass.' }],
    predict: { question: 'A 2 kg body at rest feels a steady force [4, 0]. What is its velocity after 3 s?', answer: 'a = 4/2 = 2 m/s², so v = [6, 0].' },
    code: [{ append: `function secondLaw(force, m) {
  return function step(s, dt) {
    const [ax, ay] = scale(1 / m, force(s))
    return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, vx: s.vx + ax * dt, vy: s.vy + ay * dt }
  }
}` }],
    explain: [
      { code: 'function secondLaw(force, m) {', meaning: 'force is a rule from a state to a force vector; m is the mass.' },
      { code: '  return function step(s, dt) {', meaning: 'A stepper, the same shape as drift and gravity.' },
      { code: '    const [ax, ay] = scale(1 / m, force(s))', meaning: 'Newton\'s second law: the acceleration is the force on this state divided by the mass.' },
      { code: '    return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, vx: s.vx + ax * dt, vy: s.vy + ay * dt }', meaning: 'Euler\'s method: the position moves with the current velocity; the velocity changes by acceleration × dt.' },
    ],
    picture: `const spring = s => [-2 * s.x, -2 * s.y]
const states = simulate(body(6, 0, 0, 3), 0.02, 300, secondLaw(spring, 1))
animate(100, (ctx, i) => {
  const s = states[i * 3]
  drawGraph(ctx, view, [])
  drawSeries(ctx, view, states.slice(0, i * 3 + 1).map(p => [p.x, p.y]), colors.curves[0])
  ctx.strokeStyle = colors.axis
  line(ctx, toScreenX(0, view), toScreenY(0, view), toScreenX(s.x, view), toScreenY(s.y, view))
  dot(ctx, toScreenX(s.x, view), toScreenY(s.y, view), colors.curves[1])
})`,
    tryIt: ['secondLaw(s => [4, 0], 2)(body(0, 0, 0, 0), 1)', 'simulate(body(0, 0, 0, 0), 0.5, 6, secondLaw(s => [4, 0], 2)).at(-1)', 'secondLaw(s => [0, -2 * 9.8], 2)(body(0, 0, 0, 0), 1)'],
    checks: [
      { call: 'secondLaw(s => [4, 0], 2)(body(0, 0, 0, 0), 1)', expect: { t: 1, x: 0, y: 0, vx: 2, vy: 0 }, message: 'a = F/m = 2: after 1 s the velocity is 2; the position moved with the old velocity, 0.' },
      { call: 'simulate(body(0, 0, 0, 0), 0.5, 6, secondLaw(s => [4, 0], 2)).at(-1).vx', expect: 6, tolerance: 1e-9, message: 'After 3 s at a = 2 the velocity is 6.' },
      { call: 'secondLaw(s => [-s.x, 0], 1)(body(3, 0, 0, 0), 0.1).vx', expect: -0.3, tolerance: 1e-9, message: 'The force must be worked out from the current state: at x = 3 the spring pulls with −3.' },
    ],
    quiz: [
      { q: 'The same force acts on a 1 kg and a 4 kg trolley. The 4 kg one accelerates…', options: ['a quarter as much', 'four times as much', 'the same', 'half as much'], answer: 0, why: 'a = F/m.' },
      { q: 'secondLaw(s => [0, -m * g], m) behaves like which earlier stepper?', options: ['gravity(g)', 'drift', 'pendulum', 'none'], answer: 0, why: 'Weight mg divided by m gives the acceleration g, whatever the mass: why everything falls alike.' },
    ],
  },
  {
    id: 'gr-ph-incline', module: VECTORS, title: 'Physics: a block on a slope, by dot products', minutes: 18,
    objective: 'Split gravity into the parts along and into a slope with dot products, add friction, and find the acceleration.',
    why: { title: 'Choose axes that fit the problem', story: 'A block on a ramp can only move along the ramp. So the useful question is how much of gravity points along the slope and how much presses into it. The dot product with a unit vector answers exactly that: it measures how much of one vector lies along another.' },
    math: [
      'On a slope at angle θ, the unit vector pointing down the slope is $(-\\cos\\theta, -\\sin\\theta)$ (for a slope rising to the right) and the unit vector straight out of the slope is $(-\\sin\\theta, \\cos\\theta)$.',
      'Weight $\\mathbf W = (0, -mg)$. Along the slope: $\\mathbf W \\cdot \\hat{\\mathbf d} = mg\\sin\\theta$. Into the slope: $-\\mathbf W \\cdot \\hat{\\mathbf n} = mg\\cos\\theta$, and the slope pushes back with that much, the **normal force** N.',
      'Friction resists sliding with up to $\\mu N$. If $mg\\sin\\theta \\le \\mu mg\\cos\\theta$ the block stays put; otherwise $a = g(\\sin\\theta - \\mu\\cos\\theta)$. The mass cancels.',
    ],
    notation: [{ tex: t`a = g(\sin\theta - \mu\cos\theta)`, say: 'Acceleration down a slope with friction coefficient mu, when it slides.' }],
    predict: { question: 'A frictionless 30° slope, g = 10. What is the acceleration? With μ = 0.5 at 10°, does the block slide?', answer: '10 sin 30° = 5 m/s². At 10°: sin 10° ≈ 0.17 is less than 0.5 cos 10° ≈ 0.49, so it stays put.' },
    code: [{ append: `function incline(m, degrees, mu, g) {
  const a = degrees * Math.PI / 180
  const weight = [0, -m * g]
  const downSlope = [-Math.cos(a), -Math.sin(a)]
  const outOfSlope = [-Math.sin(a), Math.cos(a)]
  const pull = dotProduct(weight, downSlope)
  const friction = mu * -dotProduct(weight, outOfSlope)
  return pull > friction ? (pull - friction) / m : 0
}` }],
    explain: [
      { code: 'function incline(m, degrees, mu, g) {', meaning: 'The acceleration down a slope of the given angle, with friction coefficient mu.' },
      { code: '  const a = degrees * Math.PI / 180', meaning: 'The angle in radians.' },
      { code: '  const weight = [0, -m * g]', meaning: 'Gravity on the block: mg straight down.' },
      { code: '  const downSlope = [-Math.cos(a), -Math.sin(a)]', meaning: 'A unit vector pointing down the slope.' },
      { code: '  const outOfSlope = [-Math.sin(a), Math.cos(a)]', meaning: 'A unit vector at right angles to the slope, pointing out of it.' },
      { code: '  const pull = dotProduct(weight, downSlope)', meaning: 'How much of the weight lies along the slope: mg sin θ.' },
      { code: '  const friction = mu * -dotProduct(weight, outOfSlope)', meaning: 'The weight pressing into the slope is mg cos θ, the normal force; friction can resist up to μ times that.' },
      { code: '  return pull > friction ? (pull - friction) / m : 0', meaning: 'If the pull beats friction the block slides with the leftover force ÷ m; otherwise friction holds it still.' },
    ],
    tryIt: ['incline(2, 30, 0, 10)', 'incline(1, 30, 0.2, 10)', 'incline(1, 10, 0.5, 10)', '[10, 20, 30, 40].map(d => incline(1, d, 0.5, 9.8))'],
    checks: [
      { call: 'incline(2, 30, 0, 10)', expect: 5, tolerance: 1e-9, message: 'No friction: g sin θ = 5.' },
      { call: 'incline(1, 30, 0.2, 10)', expect: 10 * (0.5 - 0.2 * Math.cos(Math.PI / 6)), tolerance: 1e-9, message: 'Friction takes μg cos θ off the acceleration.' },
      { call: 'incline(1, 10, 0.5, 10)', expect: 0, message: 'On a gentle slope friction holds the block: return 0.' },
      { call: 'incline(7, 30, 0.2, 10)', expect: 10 * (0.5 - 0.2 * Math.cos(Math.PI / 6)), tolerance: 1e-9, message: 'Divide the leftover force by the mass: the answer should not depend on m.' },
    ],
    quiz: [
      { q: 'What is the steepest angle at which a block with μ = 1 stays still?', options: ['45°', '30°', '60°', '90°'], answer: 0, why: 'It holds while tan θ ≤ μ, and tan 45° = 1.' },
      { q: 'What does the dot product of the weight with the down-slope unit vector measure?', options: ['How much of the weight acts along the slope', 'The normal force', 'The angle of the slope', 'The mass'], answer: 0, why: 'Dotting with a unit vector gives the component in that direction.' },
    ],
  },
]

export const transformationsPhysics = [
  {
    id: 'gr-ph-spin', module: TRANSFORMATIONS, title: 'Physics: a spinning body, turned by a matrix', minutes: 16,
    objective: 'Draw a rigid body that both moves and turns, by rotating its shape with a rotation matrix each frame.',
    why: { title: 'A thrown spanner', story: 'A spanner thrown through the air tumbles, yet one point, its centre of mass, follows a perfect parabola. The motion splits in two: the centre moves like a single body, and the shape turns about it. The turning is a rotation matrix applied to every corner.' },
    math: [
      'Describe the shape by its corners relative to its centre. To turn it by angle θ, multiply each corner by $R(\\theta) = \\begin{pmatrix}\\cos\\theta & -\\sin\\theta\\\\ \\sin\\theta & \\cos\\theta\\end{pmatrix}$, then add the centre\'s position.',
      'Spinning steadily at angular speed ω, the angle at time t is ωt, just as the centre\'s position comes from the simulation.',
      'Rotation matrices keep lengths and angles, so the body stays rigid: the corners never stretch apart.',
    ],
    notation: [{ tex: t`\mathbf p_{\text{world}} = \mathbf c + R(\theta)\,\mathbf p_{\text{body}}`, say: 'Each corner: turned about the centre, then carried to where the centre is.' }],
    predict: { question: 'The corner [1, 0] of a body turned by 90° and centred at (5, 5) ends up where?', answer: 'Turned: [0, 1]. Moved: (5, 6).' },
    code: [{ append: `function placeShape(points, angle, centre) {
  const R = rotation(angle)
  return points.map(p => add(centre, matVec(R, p)))
}` }],
    explain: [
      { code: 'function placeShape(points, angle, centre) {', meaning: 'points are the corners measured from the body\'s centre; angle is how far it has turned; centre is where it is.' },
      { code: '  const R = rotation(angle)', meaning: 'The rotation matrix for this angle.' },
      { code: '  return points.map(p => add(centre, matVec(R, p)))', meaning: 'Turn each corner, then add the centre\'s position.' },
    ],
    picture: `const box = [[-0.8, -0.4], [0.8, -0.4], [0.8, 0.4], [-0.8, 0.4], [-0.8, -0.4]]
const states = simulate(body(-8, -4, 3.2, 8), 0.02, 270, gravity(3))
animate(90, (ctx, i) => {
  const s = states[i * 3]
  drawGrid(ctx, view)
  drawAxes(ctx, view)
  drawSeries(ctx, view, states.slice(0, i * 3 + 1).map(p => [p.x, p.y]), colors.grid)
  drawPath(ctx, view, placeShape(box, 2.5 * s.t, [s.x, s.y]), colors.curves[0])
})`,
    tryIt: ['placeShape([[1, 0]], Math.PI / 2, [5, 5])', 'placeShape([[1, 0], [0, 1]], Math.PI, [0, 0])', 'norm(placeShape([[3, 4]], 1.3, [0, 0])[0])'],
    checks: [
      { call: 'placeShape([[1, 0]], Math.PI / 2, [5, 5])', expect: [[5, 6]], tolerance: 1e-9, message: 'Turn [1, 0] by 90° to [0, 1], then add the centre (5, 5).' },
      { call: 'placeShape([[1, 0], [0, 1]], Math.PI, [0, 0])', expect: [[-1, 0], [0, -1]], tolerance: 1e-9, message: 'A half turn sends every corner to the opposite side.' },
      { call: 'placeShape([[2, 0]], 0, [1, 1])', expect: [[3, 1]], message: 'With no turn, the corner is just moved by the centre.' },
    ],
    quiz: [
      { q: 'Which point of a thrown, tumbling body follows a parabola?', options: ['Its centre of mass', 'Its leading corner', 'Every point', 'None'], answer: 0, why: 'Gravity acts on the whole body as if at the centre of mass; the turning is extra.' },
      { q: 'Why does a rotation matrix keep the body rigid?', options: ['It preserves lengths and angles', 'It is symmetric', 'Its determinant is 0', 'It is diagonal'], answer: 0, why: 'R is orthogonal: |Rp| = |p| for every vector.' },
    ],
  },
]

export const systemsPhysics = [
  {
    id: 'gr-ph-statics', module: SYSTEMS, title: 'Physics: hanging weights are a linear system', minutes: 18,
    objective: 'Find the tensions in two ropes holding a weight, by solving the balance of forces as a linear system.',
    why: { title: 'Engineers solve these every day', story: 'A traffic light hangs from two cables at different angles. How hard does each cable pull? Nothing moves, so the forces balance: across and up, separately. That is two equations in the two unknown tensions, a linear system, and elimination solves it.' },
    math: [
      'Rope 1 pulls up and to the left at angle α above the horizontal; rope 2 up and to the right at angle β. With tensions $T_1, T_2$, their pulls are $T_1(-\\cos\\alpha, \\sin\\alpha)$ and $T_2(\\cos\\beta, \\sin\\beta)$.',
      'Balance across: $-T_1\\cos\\alpha + T_2\\cos\\beta = 0$. Balance up: $T_1\\sin\\alpha + T_2\\sin\\beta = W$. As a matrix: $\\begin{pmatrix}-\\cos\\alpha & \\cos\\beta\\\\ \\sin\\alpha & \\sin\\beta\\end{pmatrix}\\begin{pmatrix}T_1\\\\T_2\\end{pmatrix} = \\begin{pmatrix}0\\\\W\\end{pmatrix}$.',
      'With both ropes at 30°, each pulls $W/(2\\sin 30°) = W$: shallow ropes pull much harder than the weight they hold. That is why washing lines sag and cables are never pulled perfectly straight.',
      'With both ropes straight up, the across equation says nothing (0 = 0) and the matrix is singular: any split with $T_1 + T_2 = W$ balances. Engineers call that **statically indeterminate**; which split happens depends on how the ropes stretch, which this model leaves out.',
    ],
    predict: { question: 'Both ropes at 60°: what is each tension? Both at 30°?', answer: 'W/(2 sin 60°) ≈ 0.58W each at 60°, and W each at 30°: shallower ropes pull harder.' },
    code: [{ append: `function tensions(left, right, W) {
  const a = left * Math.PI / 180
  const b = right * Math.PI / 180
  return solveSystem([[-Math.cos(a), Math.cos(b)], [Math.sin(a), Math.sin(b)]], [0, W])
}` }],
    explain: [
      { code: 'function tensions(left, right, W) {', meaning: 'The angles of the two ropes above the horizontal (degrees), and the weight they hold.' },
      { code: '  const a = left * Math.PI / 180', meaning: 'The left rope\'s angle in radians.' },
      { code: '  const b = right * Math.PI / 180', meaning: 'The right rope\'s angle in radians.' },
      { code: '  return solveSystem([[-Math.cos(a), Math.cos(b)], [Math.sin(a), Math.sin(b)]], [0, W])', meaning: 'Row 1: the across pulls cancel. Row 2: the up pulls hold the weight. Elimination gives [T1, T2].' },
    ],
    tryIt: ['tensions(30, 30, 10)', 'tensions(60, 60, 10)', 'tensions(30, 60, 10)', '[45, 20, 5, 1].map(d => tensions(d, d, 10)[0])'],
    checks: [
      { call: 'tensions(30, 30, 10)', expect: [10, 10], tolerance: 1e-9, message: 'Symmetric 30° ropes each pull W/(2 sin 30°) = W.' },
      { call: 'tensions(60, 60, 10)', expect: [10 / Math.sqrt(3), 10 / Math.sqrt(3)], tolerance: 1e-9, message: 'Symmetric 60° ropes each pull W/(2 sin 60°).' },
      { call: 'tensions(90, 90, 10)', throws: true, message: 'Two vertical ropes give a singular system (the across equation is 0 = 0), so solveSystem should stop with an error.' },
      { call: 'tensions(30, 60, 10)', expect: [5, 5 * Math.sqrt(3)], tolerance: 1e-9, message: 'The steeper rope carries more: [5, 8.66].' },
    ],
    quiz: [
      { q: 'As the ropes get closer to horizontal, the tensions…', options: ['grow without limit', 'shrink to zero', 'stay at W/2', 'become equal to W'], answer: 0, why: 'W/(2 sin α) blows up as α → 0: no rope can be pulled perfectly straight under a load.' },
      { q: 'What makes the problem a linear system?', options: ['Balance across and balance up give two linear equations in T1 and T2', 'The ropes are straight', 'The weight is constant', 'Angles are in degrees'], answer: 0, why: 'The tensions appear only multiplied by numbers (cosines and sines), never squared.' },
    ],
  },
]

export const determinantsPhysics = [
  {
    id: 'gr-ph-collide', module: DETERMINANTS, title: 'Physics: collisions by Cramer\'s rule', minutes: 18,
    objective: 'Find the velocities after a head-on collision from momentum and the bounce rule, as a 2 × 2 system.',
    why: { title: 'Newton\'s cradle', story: 'When one steel ball hits an identical one at rest, the first stops dead and the second moves off with all its speed. Why? Two laws decide every head-on collision: momentum is conserved, and the balls separate with e times the speed they approached. Two linear equations, two unknown velocities.' },
    math: [
      '**Momentum** is mass × velocity. In a collision the balls push on each other equally and oppositely, so the total momentum is unchanged: $m_1v_1 + m_2v_2 = m_1u_1 + m_2u_2$.',
      '**Restitution**: the speed of separation is e times the speed of approach: $v_2 - v_1 = e(u_1 - u_2)$. e = 1 is perfectly bouncy (elastic, kinetic energy kept); e = 0 means they stick together.',
      'As a matrix: $\\begin{pmatrix}m_1 & m_2\\\\ -1 & 1\\end{pmatrix}\\begin{pmatrix}v_1\\\\v_2\\end{pmatrix} = \\begin{pmatrix}m_1u_1 + m_2u_2\\\\ e(u_1 - u_2)\\end{pmatrix}$. Its determinant is $m_1 + m_2$, never 0, so there is always exactly one answer.',
    ],
    notation: [{ tex: t`m_1v_1 + m_2v_2 = m_1u_1 + m_2u_2,\qquad v_2 - v_1 = e(u_1 - u_2)`, say: 'Momentum kept; separation speed is e times approach speed.' }],
    predict: { question: 'Equal masses, ball 1 at 5 m/s hits ball 2 at rest, e = 1. What happens? And with e = 0?', answer: 'e = 1: ball 1 stops, ball 2 leaves at 5 (Newton\'s cradle). e = 0: they move off together at 2.5.' },
    code: [{ append: `function collide(m1, u1, m2, u2, e) {
  const A = [[m1, m2], [-1, 1]]
  const b = [m1 * u1 + m2 * u2, e * (u1 - u2)]
  return cramer(A, b)
}` }],
    explain: [
      { code: 'function collide(m1, u1, m2, u2, e) {', meaning: 'Two bodies moving along a line with velocities u1 and u2 collide; e is the coefficient of restitution.' },
      { code: '  const A = [[m1, m2], [-1, 1]]', meaning: 'Row 1: momentum. Row 2: separation speed v2 − v1.' },
      { code: '  const b = [m1 * u1 + m2 * u2, e * (u1 - u2)]', meaning: 'The momentum before, and e times the approach speed.' },
      { code: '  return cramer(A, b)', meaning: 'Solve for [v1, v2] with determinants.' },
    ],
    picture: `const [v1, v2] = collide(1, 4, 1, 0, 1)
animate(80, (ctx, i) => {
  const time = i / 20 - 2
  const x1 = time < 0 ? 4 * time : v1 * time
  const x2 = time < 0 ? 0.6 : 0.6 + v2 * time
  drawGrid(ctx, view)
  drawAxes(ctx, view)
  dot(ctx, toScreenX(x1 - 0.3, view), toScreenY(0, view), colors.curves[0])
  dot(ctx, toScreenX(x2, view), toScreenY(0, view), colors.curves[1])
})`,
    tryIt: ['collide(1, 5, 1, 0, 1)', 'collide(1, 5, 1, 0, 0)', 'collide(1, 2, 3, -1, 1)', 'collide(1000, 10, 1, 0, 1)'],
    checks: [
      { call: 'collide(1, 5, 1, 0, 1)', expect: [0, 5], tolerance: 1e-9, message: 'Equal masses, elastic: they swap velocities.' },
      { call: 'collide(2, 3, 1, 0, 0)', expect: [2, 2], tolerance: 1e-9, message: 'e = 0: they stick and share the momentum 6 over 3 kg.' },
      { call: 'collide(1, 2, 3, -1, 1)', expect: [-2.5, 0.5], tolerance: 1e-9, message: 'Momentum −1 before and after, and they separate at 3.' },
    ],
    quiz: [
      { q: 'A heavy truck hits a stationary tennis ball elastically at 10 m/s. The ball leaves at about…', options: ['20 m/s', '10 m/s', '5 m/s', '0 m/s'], answer: 0, why: 'collide(1000, 10, 1, 0, 1) gives v2 ≈ 20: twice the truck\'s speed.' },
      { q: 'Why can the collision system never be singular?', options: ['Its determinant is m1 + m2, which is positive', 'Momentum is conserved', 'e is at most 1', 'Velocities are numbers'], answer: 0, why: 'det = m1·1 − m2·(−1) = m1 + m2.' },
    ],
  },
]

export const leastSquaresPhysics = [
  {
    id: 'gr-ph-noise', module: LEAST_SQUARES, title: 'Physics: an experiment with noise', minutes: 16,
    objective: 'Make repeatable pretend measurements: a true law plus small random errors from a seeded generator.',
    why: { title: 'Real data is never on the line', story: 'In a lab every measurement is a little off: reaction times, ruler marks, a wobble in the table. The Physics Engine lab in this app runs virtual experiments like that. Here you build the same thing: a known law, plus noise you can repeat exactly from a seed, so a fit can be checked against the truth.' },
    math: [
      'A computer cannot roll dice; it follows a rule that looks random. The **Park–Miller** generator multiplies by 16807 and keeps the remainder after dividing by $2^{31} - 1$: $s_{n+1} = 16807\\,s_n \\bmod (2^{31}-1)$. Dividing by the modulus gives numbers spread evenly between 0 and 1.',
      'The same seed always gives the same sequence, so an experiment can be repeated exactly. That is how science checks a method: run it where the answer is known.',
      'experiment(xs, law, size, seed) measures law(x) at each x, adding noise up to ±size.',
    ],
    predict: { question: 'Two experiments use the same seed. Will their noise be the same?', answer: 'Yes, exactly the same. A different seed gives different noise.' },
    code: [{ append: `function noise(seed) {
  let state = seed
  return () => {
    state = state * 16807 % 2147483647
    return 2 * state / 2147483647 - 1
  }
}

function experiment(xs, law, size, seed) {
  const random = noise(seed)
  return xs.map(x => [x, law(x) + size * random()])
}` }],
    explain: [
      { code: 'function noise(seed) {', meaning: 'Makes a generator of pretend-random numbers between −1 and 1, starting from seed.' },
      { code: '  let state = seed', meaning: 'The generator\'s memory: the last number in the sequence.' },
      { code: '  return () => {', meaning: 'Each call gives the next number.' },
      { code: '    state = state * 16807 % 2147483647', meaning: 'The Park–Miller rule: multiply, keep the remainder after dividing by 2³¹ − 1.' },
      { code: '    return 2 * state / 2147483647 - 1', meaning: 'Scale from 0…1 to −1…1.' },
      { code: 'function experiment(xs, law, size, seed) {', meaning: 'Measure law at each x, with noise up to ±size.' },
      { code: '  const random = noise(seed)', meaning: 'One generator for the whole experiment.' },
      { code: '  return xs.map(x => [x, law(x) + size * random()])', meaning: 'Each measurement is the true value plus a little noise.' },
    ],
    picture: `const data = experiment([-8, -6, -4, -2, 0, 2, 4, 6, 8], x => 0.5 * x, 1, 42)
drawGraph(ctx, view, [x => 0.5 * x])
for (const [x, y] of data) dot(ctx, toScreenX(x, view), toScreenY(y, view), colors.curves[1])`,
    tryIt: ['experiment([1, 2, 3], x => x, 0.1, 42)', '[1, 2, 3].map(noise(7))', 'experiment([1, 2, 3], x => x, 0, 42)'],
    checks: [
      { call: 'noise(1)()', expect: 2 * 16807 / 2147483647 - 1, tolerance: 1e-12, message: 'From seed 1 the first state is 16807; scale it to −1…1.' },
      { call: '(() => { const r = noise(5); r(); return r() })()', expect: 2 * (5 * 16807 * 16807 % 2147483647) / 2147483647 - 1, tolerance: 1e-12, message: 'Keep the state between calls, so each call continues the sequence.' },
      { call: 'experiment([1, 2, 3], x => 2 * x, 0, 42)', expect: [[1, 2], [2, 4], [3, 6]], message: 'With size 0 there is no noise: the true law.' },
      { call: 'experiment([1, 2], x => x, 0.5, 9).every(([x, y]) => Math.abs(y - x) <= 0.5)', expect: true, message: 'The noise should be at most ±size.' },
    ],
    quiz: [
      { q: 'Why use a seeded generator instead of Math.random?', options: ['The same seed repeats the experiment exactly', 'It is more random', 'It is faster', 'Math.random cannot make negatives'], answer: 0, why: 'Repeatable experiments can be checked; a test can know the answer.' },
      { q: 'What is the biggest error experiment(xs, law, 0.2, s) can add?', options: ['0.2 either way', '0.4', '1', '2'], answer: 0, why: 'random() is between −1 and 1, times size.' },
    ],
  },
  {
    id: 'gr-ph-measure-g', module: LEAST_SQUARES, title: 'Physics: measure g from drop times', minutes: 18,
    objective: 'Measure gravity from noisy drop timings, by turning the curve h = ½gt² into a straight line and fitting it.',
    why: { title: 'Linearise, then fit', story: 'Drop a ball from several heights and time each fall. The points lie near a curve, h = ½gt², not a line. But plot h against t² instead and they lie near a straight line through the origin with slope g/2. A least-squares line through them measures g, and the noise mostly averages out.' },
    math: [
      'If $h = \\tfrac12 g t^2$, then with $X = t^2$ we have $h = \\tfrac{g}{2}X$: a line with slope $g/2$. Changing the variable so that the law becomes a line is called **linearising**.',
      'Fit a line to the points $(t^2, h)$ by least squares; the slope m is the best estimate of $g/2$, so $g \\approx 2m$.',
      'The same trick measures a spring\'s stiffness (stretch against force is already a line: Hooke\'s law), a resistor (voltage against current: Ohm\'s law), and, with logarithms, a cooling rate (next step).',
    ],
    notation: [{ tex: t`h = \tfrac{g}{2}\,(t^2)`, say: 'Height against time squared is a straight line with slope g over 2.' }],
    predict: { question: 'Perfect data: a drop of 4.9 m takes 1 s and 19.6 m takes 2 s. What slope does the line through (t², h) have, and so what is g?', answer: 'Points (1, 4.9) and (4, 19.6): slope 4.9, so g = 9.8.' },
    code: [{ append: `function measureG(drops) {
  const line = fitLine(drops.map(([t, h]) => [t * t, h]))
  return 2 * line.m
}` }],
    explain: [
      { code: 'function measureG(drops) {', meaning: 'drops is a list of measurements [time, height].' },
      { code: '  const line = fitLine(drops.map(([t, h]) => [t * t, h]))', meaning: 'Linearise: plot height against time squared, and fit the best line.' },
      { code: '  return 2 * line.m', meaning: 'The slope is g/2.' },
    ],
    picture: `const drops = experiment([0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], s => 4.9 * s * s, 0.08, 42).map(([s, h]) => [s * s, h])
const fit = fitLine(drops)
const dv = { xmin: -0.1, xmax: 1.2, ymin: -0.5, ymax: 6, width: canvas.width, height: canvas.height }
drawGraph(ctx, dv, [X => fit.m * X + fit.c])
for (const [X, h] of drops) dot(ctx, toScreenX(X, dv), toScreenY(h, dv), colors.curves[1])`,
    tryIt: ['measureG([[1, 4.9], [2, 19.6]])', 'measureG(experiment([0.2, 0.3, 0.4, 0.5, 0.6, 0.7], t => 4.9 * t * t, 0.02, 11))', 'measureG(experiment([0.2, 0.3, 0.4, 0.5, 0.6, 0.7], t => 0.8 * t * t, 0.02, 11))'],
    checks: [
      { call: 'measureG([[1, 4.9], [2, 19.6]])', expect: 9.8, tolerance: 1e-9, message: 'Fit h against t², and double the slope.' },
      { call: 'measureG([[0.5, 0.2], [1, 0.8], [1.5, 1.8]])', expect: 1.6, tolerance: 1e-9, message: 'Moon data: h = 0.8t², so g = 1.6.' },
      { call: 'Math.abs(measureG(experiment([0.2, 0.3, 0.4, 0.5, 0.6, 0.7], t => 4.9 * t * t, 0.02, 11)) - 9.8) < 0.2', expect: true, message: 'With noise of ±2 cm the measured g should be within 0.2 of 9.8.' },
    ],
    quiz: [
      { q: 'Why plot h against t² rather than t?', options: ['Then the law is a straight line, which least squares can fit', 'It looks nicer', 'Time cannot be negative', 'To make the numbers bigger'], answer: 0, why: 'Linearising turns a curve-fit into a line-fit.' },
      { q: 'Measurements of spring force F against stretch x lie near a line. Its slope is…', options: ['the spring constant k', 'g', 'the mass', 'the stretch'], answer: 0, why: 'Hooke\'s law F = kx is already a line.' },
    ],
  },
  {
    id: 'gr-ph-cooling-fit', module: LEAST_SQUARES, title: 'Physics: measure a cooling rate with logarithms', minutes: 16,
    objective: 'Find how fast a cup of tea cools from temperature readings, by taking logarithms to make a straight line.',
    why: { title: 'Exponentials become lines', story: 'Hot tea cools quickly at first and slowly later: Newton\'s law of cooling, T = A + (T₀ − A)e^(−kt), where A is the room temperature. Curves like that are everywhere: cooling, radioactive decay, a capacitor discharging. Taking the logarithm turns every one of them into a straight line.' },
    math: [
      'Subtract the room temperature: $T - A = (T_0 - A)e^{-kt}$. Take natural logs: $\\ln(T - A) = \\ln(T_0 - A) - kt$.',
      'So $\\ln(T - A)$ against t is a straight line with slope $-k$. Fit it and read off k.',
      'Module 31 derives the cooling law from a differential equation; here we measure k the way a lab would.',
    ],
    notation: [{ tex: t`\ln(T - A) = \ln(T_0 - A) - kt`, say: 'After taking logs, cooling is a straight line with slope minus k.' }],
    predict: { question: 'Tea at 90 °C in a 20 °C room, k = 0.05 per minute. What is ln(T − 20) at t = 0 and t = 10?', answer: 'ln 70 ≈ 4.25 at t = 0, and 4.25 − 0.5 = 3.75 at t = 10.' },
    code: [{ append: `function measureCooling(readings, room) {
  const line = fitLine(readings.map(([t, T]) => [t, Math.log(T - room)]))
  return -line.m
}` }],
    explain: [
      { code: 'function measureCooling(readings, room) {', meaning: 'readings is a list of [time, temperature]; room is the temperature it cools towards.' },
      { code: '  const line = fitLine(readings.map(([t, T]) => [t, Math.log(T - room)]))', meaning: 'Linearise with a logarithm: ln(T − room) against t, and fit the best line.' },
      { code: '  return -line.m', meaning: 'The slope is −k.' },
    ],
    tryIt: ['measureCooling([0, 10, 20, 30].map(t => [t, 20 + 70 * Math.exp(-0.05 * t)]), 20)', 'measureCooling(experiment([0, 5, 10, 15, 20, 25, 30], t => 20 + 70 * Math.exp(-0.05 * t), 0.3, 3), 20)'],
    checks: [
      { call: 'measureCooling([0, 10, 20, 30].map(t => [t, 20 + 70 * Math.exp(-0.05 * t)]), 20)', expect: 0.05, tolerance: 1e-9, message: 'Perfect readings should give k = 0.05.' },
      { call: 'measureCooling([[0, 25], [1, 15 + 10 / Math.E]], 15)', expect: 1, tolerance: 1e-9, message: 'Subtract the room temperature before taking the logarithm.' },
    ],
    quiz: [
      { q: 'Why subtract the room temperature before taking logs?', options: ['Only T − A decays exponentially to 0', 'Logs need numbers above 1', 'To make k positive', 'It is not needed'], answer: 0, why: 'T itself approaches A, not 0; T − A is the pure exponential.' },
      { q: 'Radioactive counts N = N₀e^(−λt). What straight line measures λ?', options: ['ln N against t, slope −λ', 'N against t', 'N against ln t', '1/N against t'], answer: 0, why: 'ln N = ln N₀ − λt.' },
    ],
  },
]

export const eigenPhysics = [
  {
    id: 'gr-ph-modes', module: EIGEN, title: 'Physics: normal modes are eigenvectors', minutes: 18,
    objective: 'Find the two natural frequencies of two masses joined by springs, as square roots of eigenvalues.',
    why: { title: 'Patterns that keep their shape', story: 'Two masses between three springs wobble in a messy way. But there are two special patterns: both swinging together, and both swinging opposite. In each, the shape stays the same and only its size oscillates. Those patterns are eigenvectors, and their frequencies come from the eigenvalues. Bridges, molecules and guitar strings are analysed the same way.' },
    math: [
      'Masses m, springs k: the forces are $m x_1\'\' = -2kx_1 + kx_2$ and $m x_2\'\' = kx_1 - 2kx_2$. As a matrix: $\\mathbf x\'\' = -K\\mathbf x$ with $K = \\dfrac km\\begin{pmatrix}2 & -1\\\\ -1 & 2\\end{pmatrix}$.',
      'Try a pattern $\\mathbf x = \\mathbf v\\cos(\\omega t)$: then $-\\omega^2\\mathbf v = -K\\mathbf v$, so $K\\mathbf v = \\omega^2\\mathbf v$. The pattern v is an **eigenvector** of K and $\\omega^2$ its eigenvalue.',
      'Here the eigenvalues are $k/m$ (eigenvector (1, 1): together) and $3k/m$ (eigenvector (1, −1): opposite). So $\\omega_1 = \\sqrt{k/m}$ and $\\omega_2 = \\sqrt{3k/m}$. Any motion is a mix of the two modes.',
    ],
    notation: [{ tex: t`K\mathbf v = \omega^2\mathbf v`, say: 'A normal mode: an eigenvector of the stiffness matrix, whose eigenvalue is the frequency squared.' }],
    predict: { question: 'k = 4, m = 1. What are the two angular frequencies?', answer: '√4 = 2 (together) and √12 ≈ 3.46 (opposite).' },
    code: [{ append: `function normalModes(k, m) {
  const K = [[2 * k / m, -k / m], [-k / m, 2 * k / m]]
  return eigenvalues(K).map(Math.sqrt)
}` }],
    explain: [
      { code: 'function normalModes(k, m) {', meaning: 'The natural angular frequencies of two masses m between three springs k.' },
      { code: '  const K = [[2 * k / m, -k / m], [-k / m, 2 * k / m]]', meaning: 'The stiffness matrix: each mass is pulled by two springs, and pushed by the other mass through the middle one.' },
      { code: '  return eigenvalues(K).map(Math.sqrt)', meaning: 'Each eigenvalue is ω², so the frequencies are their square roots.' },
    ],
    picture: `const w1 = Math.sqrt(4), w2 = Math.sqrt(12)
animate(120, (ctx, i) => {
  const time = i / 20
  drawGrid(ctx, view)
  const pairs = [[2.5 * Math.cos(w1 * time), 2.5 * Math.cos(w1 * time), 3], [2.5 * Math.cos(w2 * time), -2.5 * Math.cos(w2 * time), -3]]
  pairs.forEach(([a, b, y], j) => {
    ctx.strokeStyle = colors.axis
    line(ctx, toScreenX(-9, view), toScreenY(y, view), toScreenX(9, view), toScreenY(y, view))
    dot(ctx, toScreenX(-3 + a * 0.4, view), toScreenY(y, view), colors.curves[j])
    dot(ctx, toScreenX(3 + b * 0.4, view), toScreenY(y, view), colors.curves[j])
  })
})`,
    tryIt: ['normalModes(4, 1)', 'normalModes(1, 1)', 'eigenvectorsFor([[8, -4], [-4, 8]], 4)'],
    checks: [
      { call: 'normalModes(4, 1)', expect: [2, Math.sqrt(12)], tolerance: 1e-6, message: 'Eigenvalues k/m = 4 and 3k/m = 12, square-rooted.' },
      { call: 'normalModes(2, 2)', expect: [1, Math.sqrt(3)], tolerance: 1e-6, message: 'Divide the stiffness by the mass: k/m = 1.' },
    ],
    quiz: [
      { q: 'In the faster mode, the two masses move…', options: ['opposite each other', 'together', 'one stays still', 'in circles'], answer: 0, why: 'Opposite motion squashes the middle spring too, so the pull back is stronger.' },
      { q: 'Why is ω the square root of an eigenvalue?', options: ['Differentiating cos(ωt) twice brings out −ω²', 'Eigenvalues are always squares', 'Because K is symmetric', 'It is a convention'], answer: 0, why: '(cos ωt)″ = −ω² cos ωt.' },
    ],
  },
]
