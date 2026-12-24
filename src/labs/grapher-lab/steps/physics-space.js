// Phase P, part 5: physics in space and in fields, woven into Modules 24 and 26–29. A throw in 3D
// drawn through the learner's own camera; force as minus the gradient of a potential; equilibria
// and their stability from the second-derivative test; moments of inertia as double integrals and
// the rolling race; and a 2D gravity field that does no work round a loop and obeys Gauss's law.
const t = String.raw

const SPACE = 'Points in space'
const PARTIALS = 'Partial derivatives and tangent planes'
const OPTIMIZATION = 'Optimization in several variables'
const MULTIPLE = 'Multiple integrals'
const FIELDS = 'Vector fields and the big theorems'

const SETUP = `const view3 = { width: canvas.width, height: canvas.height, scale: 30, distance: 30 }
const camera = { turn: -0.6, tilt: 0.35 }`

export const spacePhysics = [
  {
    id: 'gr-ph-throw3d', module: SPACE, title: 'Physics: a throw in three dimensions', minutes: 16,
    objective: 'Give a body a third coordinate and simulate a throw in space, with gravity pulling down z.',
    why: { title: 'From the plane into the room', story: 'A football kicked across a pitch moves forward, sideways and up at once. Physics in 3D is the same as in 2D with one more coordinate: the state gains z and vz, gravity pulls on z, and nothing else changes. The same simulate loop runs it.' },
    math: [
      'A 3D state: position (x, y, z) and velocity (vx, vy, vz). We take z as up, as the 3D graphs do.',
      'Gravity changes only vz: $v_z \\to v_z - g\\,dt$. Across the ground (x and y) the velocity stays the same, so seen from above the path is a straight line, and seen from the side it is a parabola.',
      'The path is still a parabola, lying in a vertical plane through the launch direction.',
    ],
    notation: [{ tex: t`v_z(t + dt) = v_z(t) - g\,dt`, say: 'In 3D gravity changes only the upward velocity.' }],
    predict: { question: 'Kicked from the origin with velocity (3, 4, 10) and g = 10, where does the ball land?', answer: 'It is in the air for 2u/g = 2 s, so it lands at (6, 8, 0), 10 m away.' },
    code: [{ append: `function body3(x, y, z, vx, vy, vz) {
  return { t: 0, x: x, y: y, z: z, vx: vx, vy: vy, vz: vz }
}

function gravity3(g) {
  return function fall(s, dt) {
    return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, z: s.z + s.vz * dt, vx: s.vx, vy: s.vy, vz: s.vz - g * dt }
  }
}` }],
    explain: [
      { code: 'function body3(x, y, z, vx, vy, vz) {', meaning: 'A body in space: three position numbers and three velocity numbers.' },
      { code: '  return { t: 0, x: x, y: y, z: z, vx: vx, vy: vy, vz: vz }', meaning: 'The 3D state, with the clock at 0.' },
      { code: 'function gravity3(g) {', meaning: 'A 3D stepper with gravity pulling down z.' },
      { code: '  return function fall(s, dt) {', meaning: 'The same shape as every stepper.' },
      { code: '    return { t: s.t + dt, x: s.x + s.vx * dt, y: s.y + s.vy * dt, z: s.z + s.vz * dt, vx: s.vx, vy: s.vy, vz: s.vz - g * dt }', meaning: 'Every position moves with its velocity; only vz changes, by −g·dt.' },
    ],
    picture: `${SETUP}
const states = simulate(body3(-4, -3, 0, 2.4, 1.8, 7), 0.02, 72, gravity3(10))
const at = s => project(toCamera([s.x, s.y, s.z], camera), view3)
animate(72, (ctx, i) => {
  drawAxes3(ctx, view3, camera)
  for (let j = 0; j <= i; j = j + 2) dot(ctx, ...at(states[j]), colors.curves[0])
  const [px, py] = project(toCamera([states[i].x, states[i].y, 0], camera), view3)
  dot(ctx, px, py, colors.grid)
  dot(ctx, ...at(states[i]), colors.curves[1])
})`,
    tryIt: ['gravity3(10)(body3(0, 0, 0, 3, 4, 10), 1)', 'landing(simulate(body3(0, 0, 0, 3, 4, 10), 0.001, 2100, gravity3(10)).map(s => ({ t: s.t, x: Math.hypot(s.x, s.y), y: s.z })))'],
    checks: [
      { call: 'body3(1, 2, 3, 4, 5, 6)', expect: { t: 0, x: 1, y: 2, z: 3, vx: 4, vy: 5, vz: 6 }, message: 'body3 should return the seven numbers of a 3D state.' },
      { call: 'gravity3(10)(body3(0, 0, 0, 3, 4, 10), 1)', expect: { t: 1, x: 3, y: 4, z: 10, vx: 3, vy: 4, vz: 0 }, message: 'Each position moves with its velocity; only vz loses g·dt.' },
      { call: 'simulate(body3(0, 0, 0, 3, 4, 10), 0.5, 4, gravity3(10)).at(-1).x', expect: 6, tolerance: 1e-9, message: 'Across the ground the velocity never changes.' },
    ],
    quiz: [
      { q: 'Seen from directly above, the path of a 3D throw is…', options: ['a straight line', 'a parabola', 'a circle', 'a point'], answer: 0, why: 'x and y both change at steady rates.' },
      { q: 'Which part of the velocity does gravity change?', options: ['Only vz', 'All three', 'Only vx and vy', 'None'], answer: 0, why: 'Gravity points straight down, along −z.' },
    ],
  },
  {
    id: 'gr-ph-trail3', module: SPACE, title: 'Physics: drawing a 3D path through the camera', minutes: 12,
    objective: 'Draw the path of any 3D simulation as a line through your own camera and projection.',
    why: { title: 'Your own 3D engine', story: 'Games draw flight paths, trajectories and trails in 3D. You already have the camera (toCamera) and the projection (project) from this module. A trail is just line3 between each pair of neighbouring states.' },
    math: [
      'Each state is a 3D point. line3 draws the segment between two points by turning both with the camera and projecting them.',
      'With perspective on (view3.distance), nearer parts of the path look bigger and further parts smaller, so the throw has depth.',
      'Drag-orbiting the camera (the next step) will let you look at the same path from any side.',
    ],
    predict: { question: 'A path of 100 states needs how many line3 segments?', answer: '99: one between each neighbouring pair.' },
    code: [{ append: `function drawTrail3(ctx, view3, camera, states, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  for (let i = 1; i < states.length; i = i + 1) {
    const a = states[i - 1]
    const b = states[i]
    line3(ctx, view3, camera, [a.x, a.y, a.z], [b.x, b.y, b.z])
  }
}` }],
    explain: [
      { code: 'function drawTrail3(ctx, view3, camera, states, color) {', meaning: 'Draw the path of a 3D simulation.' },
      { code: '  ctx.strokeStyle = color', meaning: 'The path\'s colour.' },
      { code: '  ctx.lineWidth = 2.5', meaning: 'As thick as the 2D graphs.' },
      { code: '  for (let i = 1; i < states.length; i = i + 1) {', meaning: 'Each pair of neighbouring states.' },
      { code: '    const a = states[i - 1]', meaning: 'The earlier state.' },
      { code: '    const b = states[i]', meaning: 'The later state.' },
      { code: '    line3(ctx, view3, camera, [a.x, a.y, a.z], [b.x, b.y, b.z])', meaning: 'Draw the segment between their positions through the camera.' },
    ],
    picture: `${SETUP}
drawAxes3(ctx, view3, camera)
for (const [i, deg] of [20, 45, 70].entries()) {
  const a = deg * Math.PI / 180
  drawTrail3(ctx, view3, camera, simulate(body3(-3, -3, 0, 5 * Math.cos(a), 3 * Math.cos(a), 9 * Math.sin(a)), 0.02, 95, gravity3(9.8)).filter(s => s.z >= 0), colors.curves[i])
}`,
    tryIt: ['record(ctx => drawTrail3(ctx, { width: 640, height: 400, scale: 30 }, { turn: -0.6, tilt: 0.35 }, simulate(body3(0, 0, 0, 1, 1, 5), 0.1, 10, gravity3(10)), "red")).length'],
    checks: [
      { call: 'record(ctx => drawTrail3(ctx, { width: 640, height: 400, scale: 10 }, { turn: 0, tilt: 0 }, [body3(0, 0, 0, 0, 0, 0), body3(1, 0, 0, 0, 0, 0), body3(1, 0, 1, 0, 0, 0)], "red")).filter(op => op[0] === "lineTo").length', expect: 2, message: 'Three states make two segments.' },
      { call: 'record(ctx => drawTrail3(ctx, { width: 640, height: 400, scale: 10 }, { turn: 0, tilt: 0 }, [body3(0, 0, 0, 0, 0, 0), body3(1, 0, 0, 0, 0, 0)], "red")).some(op => op[0] === "set" && op[1] === "strokeStyle" && op[2] === "red")', expect: true, message: 'Set the stroke colour before drawing.' },
    ],
    quiz: [
      { q: 'Why does drawTrail3 not need its own projection maths?', options: ['line3 already turns and projects each point', 'Trails are flat', 'Canvas does 3D', 'It does need it'], answer: 0, why: 'Reuse: line3 = toCamera + project + line.' },
      { q: 'With perspective, the far end of a long throw looks…', options: ['smaller and closer to the centre', 'bigger', 'the same', 'upside down'], answer: 0, why: 'Points further away are divided by a bigger distance.' },
    ],
  },
]

export const partialsPhysics = [
  {
    id: 'gr-ph-potential', module: PARTIALS, title: 'Physics: force is minus the gradient of potential energy', minutes: 18,
    objective: 'Get the force from a potential energy surface with the gradient, and roll a ball on it.',
    why: { title: 'Balls roll downhill', story: 'A marble in a bowl rolls towards the bottom, the steepest way down. Potential energy U(x, y) is a surface, and the force on the marble points down its steepest slope: minus the gradient. That single idea covers springs, gravity, electric charges and chemical bonds.' },
    math: [
      'The gradient $\\nabla U$ points uphill, the way U grows fastest. The force points the other way: $\\mathbf F = -\\nabla U$.',
      'A bowl $U = \\tfrac12k(x^2 + y^2)$ has $\\nabla U = (kx, ky)$, so $\\mathbf F = (-kx, -ky)$: a spring pulling back to the centre.',
      'Gravity near the ground: $U = mgy$, so $\\mathbf F = (0, -mg)$. Every force with a potential comes from one function this way. forceFrom(U) turns a potential into a force rule, ready for secondLaw.',
    ],
    notation: [{ tex: t`\mathbf F = -\nabla U = -\left(\frac{\partial U}{\partial x}, \frac{\partial U}{\partial y}\right)`, say: 'Force points straight downhill on the potential energy surface.' }],
    predict: { question: 'U = x² + 3y². What is the force at (1, 1)?', answer: '∇U = (2x, 6y) = (2, 6), so F = (−2, −6): mostly back towards y = 0, where the bowl is steeper.' },
    code: [{ append: `function forceFrom(U) {
  return s => scale(-1, gradient(U, s.x, s.y))
}` }],
    explain: [
      { code: 'function forceFrom(U) {', meaning: 'U is a potential energy, a function of x and y.' },
      { code: '  return s => scale(-1, gradient(U, s.x, s.y))', meaning: 'A force rule: at the body\'s position, the gradient points uphill; minus it points downhill.' },
    ],
    picture: `const U = (x, y) => (x * x + 3 * y * y) / 10
const states = simulate(body(8, 2, 0, 1.5), 0.02, 420, secondLaw(forceFrom(U), 1))
drawGraph(ctx, view, [])
drawContours(ctx, view, U, [0.5, 2, 4.5, 8], colors.grid)
drawSeries(ctx, view, states.map(s => [s.x, s.y]), colors.curves[0])
dot(ctx, toScreenX(8, view), toScreenY(2, view), colors.curves[1])`,
    tryIt: ['forceFrom((x, y) => x * x + 3 * y * y)(body(1, 1, 0, 0))', 'forceFrom((x, y) => 9.8 * y)(body(4, 2, 0, 0))', 'simulate(body(3, 0, 0, 0), 0.01, 314, secondLaw(forceFrom((x, y) => (x * x + y * y) / 2), 1)).at(-1)'],
    checks: [
      { call: 'forceFrom((x, y) => x * x + 3 * y * y)(body(1, 1, 0, 0))', expect: [-2, -6], tolerance: 1e-6, message: 'F = −∇U = (−2x, −6y).' },
      { call: 'forceFrom((x, y) => 9.8 * y)(body(4, 2, 0, 0))', expect: [0, -9.8], tolerance: 1e-6, message: 'U = mgy (with m = 1) gives a steady force mg downwards.' },
      { call: 'forceFrom((x, y) => (x * x + y * y) / 2)(body(0, 0, 5, 5))', expect: [0, 0], tolerance: 1e-6, message: 'At the bottom of the bowl the slope is flat, so there is no force.' },
    ],
    quiz: [
      { q: 'On a contour map of U, the force at a point is…', options: ['at right angles to the contour, pointing to lower U', 'along the contour', 'towards higher U', 'zero'], answer: 0, why: 'The gradient is perpendicular to contours; the force is minus it.' },
      { q: 'Why does a marble released off-centre in a long oval bowl not go straight to the bottom?', options: ['The force points down the steepest slope, which is not always towards the centre', 'Friction', 'It does go straight', 'Gravity changes'], answer: 0, why: '−∇U is steeper across the narrow direction, so the path curves.' },
    ],
  },
]

export const optimizationPhysics = [
  {
    id: 'gr-ph-equilibrium', module: OPTIMIZATION, title: 'Physics: equilibrium and stability', minutes: 18,
    objective: 'Find where a body can rest (zero force) and decide whether it would return if nudged.',
    why: { title: 'A pencil on its tip', story: 'A pencil can balance on its tip, in theory: the forces cancel. But the slightest nudge and it falls. Lying flat, it stays put however you nudge it. Both are equilibria; only one is stable. On a potential surface, equilibria are critical points, and the second-derivative test tells them apart.' },
    math: [
      'Equilibrium means zero force, $-\\nabla U = \\mathbf 0$: a **critical point** of U.',
      'At a **minimum** of U (a valley floor) every nudge goes uphill and the force pushes back: **stable**. At a **maximum** or a **saddle** some nudge goes downhill and the body runs away: **unstable**.',
      'The Hessian decides it: if its determinant is positive and $U_{xx} > 0$ the point is a minimum. classify already does this test.',
    ],
    predict: { question: 'U = x² − y² at the origin: equilibrium? stable?', answer: 'Yes, ∇U = 0 there. Unstable: it is a saddle, and a nudge along y runs downhill.' },
    code: [{ append: `function equilibrium(U, start) {
  const [x, y] = criticalPoint(U, start)
  return { x: x, y: y, kind: classify(U, x, y) }
}` }],
    explain: [
      { code: 'function equilibrium(U, start) {', meaning: 'Look for a resting point of the potential U near start.' },
      { code: '  const [x, y] = criticalPoint(U, start)', meaning: 'Newton\'s method finds where the gradient, and so the force, is zero.' },
      { code: '  return { x: x, y: y, kind: classify(U, x, y) }', meaning: 'Where it is, and whether it is a minimum (stable), a maximum or a saddle (unstable).' },
    ],
    tryIt: ['equilibrium((x, y) => x * x + 2 * y * y - x, [1, 1])', 'equilibrium((x, y) => x * x - y * y, [0.3, 0.2])', 'equilibrium((x, y) => -Math.cos(x) - Math.cos(y), [3, 3])'],
    checks: [
      { call: 'equilibrium((x, y) => x * x + 2 * y * y - x, [1, 1])', expect: { x: 0.5, y: 0, kind: 'minimum' }, tolerance: 1e-6, message: 'The bowl\'s lowest point is at (0.5, 0): a stable minimum.' },
      { call: 'equilibrium((x, y) => x * x - y * y, [0.3, 0.2]).kind', expect: 'saddle', message: 'A saddle is an unstable equilibrium.' },
      { call: 'equilibrium((x, y) => -Math.cos(x) - Math.cos(y), [3, 3]).kind', expect: 'maximum', message: 'Two pendulums both balanced upside down (θ = π) sit at a maximum of U.' },
    ],
    quiz: [
      { q: 'Which equilibrium is stable?', options: ['A minimum of potential energy', 'A maximum', 'A saddle', 'All of them'], answer: 0, why: 'Only at a minimum does every nudge lead back.' },
      { q: 'A pendulum hanging down and balanced straight up are both equilibria. Which is a maximum of U?', options: ['Straight up', 'Hanging down', 'Both', 'Neither'], answer: 0, why: 'U = −mgL cos θ is highest at θ = π.' },
    ],
  },
]

export const multiplePhysics = [
  {
    id: 'gr-ph-inertia', module: MULTIPLE, title: 'Physics: moment of inertia is a double integral', minutes: 16,
    objective: 'Work out how hard a flat disc is to spin, by adding up mass times distance squared over its area.',
    why: { title: 'Mass far out is harder to spin', story: 'A figure skater spins faster when she pulls her arms in. Turning is resisted not just by mass but by where the mass is: mass far from the axis counts much more. The **moment of inertia** adds up every bit of mass times its distance squared, which is a double integral over the shape.' },
    math: [
      'For a flat shape with mass per unit area ρ, $I = \\iint \\rho\\, r^2\\, dA$, with $r^2 = x^2 + y^2$ for an axis through the origin.',
      'A uniform disc of mass M and radius R has $\\rho = M/(\\pi R^2)$. In polar coordinates $\\int_0^{2\\pi}\\int_0^R \\rho r^2 \\cdot r\\,dr\\,d\\theta = \\rho \\cdot 2\\pi \\cdot \\tfrac{R^4}{4} = \\tfrac12 MR^2$.',
      'A ring with all its mass at the rim has $I = MR^2$, twice the disc\'s. Rotational kinetic energy is $\\tfrac12I\\omega^2$, the spinning version of $\\tfrac12mv^2$.',
    ],
    notation: [{ tex: t`I = \iint \rho\,(x^2 + y^2)\,dA`, say: 'Moment of inertia: mass times distance squared, added over the shape.' }],
    predict: { question: 'A uniform disc of mass 2 kg and radius 3 m. What is I?', answer: '½ × 2 × 9 = 9 kg m².' },
    code: [{ append: `function inertia(density, R) {
  return polarIntegral((x, y) => density * (x * x + y * y), 0, R, 0, 2 * Math.PI)
}` }],
    explain: [
      { code: 'function inertia(density, R) {', meaning: 'The moment of inertia of a uniform disc of the given mass per area and radius R, about its centre.' },
      { code: '  return polarIntegral((x, y) => density * (x * x + y * y), 0, R, 0, 2 * Math.PI)', meaning: 'Add up density × r² over the disc, in polar coordinates (polarIntegral puts in the extra r).' },
    ],
    tryIt: ['inertia(1 / Math.PI, 1)', 'inertia(2 / (Math.PI * 9), 3)', 'tripleIntegral((x, y, z) => x * x + y * y, -1, 1, -1, 1, -1, 1)'],
    checks: [
      { call: 'inertia(1 / Math.PI, 1)', expect: 0.5, tolerance: 1e-6, message: 'A disc of mass 1 and radius 1: ½MR² = 0.5.' },
      { call: 'inertia(2 / (Math.PI * 9), 3)', expect: 9, tolerance: 1e-5, message: 'Mass 2, radius 3: ½ × 2 × 9 = 9.' },
    ],
    quiz: [
      { q: 'Why does a skater spin faster with arms pulled in?', options: ['Her moment of inertia drops, and angular momentum Iω stays the same', 'She pushes harder', 'Air resistance falls', 'Gravity helps'], answer: 0, why: 'Smaller I means bigger ω for the same Iω.' },
      { q: 'Doubling a disc\'s radius at the same mass multiplies I by…', options: ['4', '2', '8', '16'], answer: 0, why: 'I = ½MR².' },
    ],
  },
  {
    id: 'gr-ph-rolling', module: MULTIPLE, title: 'Physics: the rolling race', minutes: 16,
    objective: 'Predict which of a hoop, a disc and a ball rolls down a slope first, from energy and inertia.',
    why: { title: 'A race decided by integrals', story: 'Let a hoop, a solid disc and a solid ball roll down the same ramp. Their masses and sizes do not matter, yet the ball always wins and the hoop always loses. Rolling bodies must spend some of their energy on spinning, and how much depends on I/(mR²), which the double integral just worked out.' },
    math: [
      'Write $I = k\\,mR^2$: k = 1 for a hoop, ½ for a disc, ⅖ for a solid ball. Rolling without slipping means $v = \\omega R$.',
      'Energy: dropping a height h gives $mgh = \\tfrac12mv^2 + \\tfrac12I\\omega^2 = \\tfrac12mv^2(1 + k)$. A bigger k means more energy goes into spin and less into speed.',
      'Differentiating along the slope gives the acceleration $a = \\dfrac{g\\sin\\theta}{1 + k}$. The mass and radius cancel; only the shape (k) matters.',
    ],
    notation: [{ tex: t`a = \frac{g\sin\theta}{1 + k}`, say: 'A rolling body accelerates more slowly than a sliding one, by the factor 1 + k.' }],
    predict: { question: 'On a 30° slope with g = 10, what are the accelerations of a hoop and a ball?', answer: 'Hoop: 5/2 = 2.5 m/s². Ball: 5/1.4 ≈ 3.57 m/s². The ball wins.' },
    code: [{ append: `function rollingAcceleration(g, degrees, k) {
  return g * Math.sin(degrees * Math.PI / 180) / (1 + k)
}` }],
    explain: [
      { code: 'function rollingAcceleration(g, degrees, k) {', meaning: 'k = I/(mR²) describes the shape: 1 hoop, 0.5 disc, 0.4 solid ball.' },
      { code: '  return g * Math.sin(degrees * Math.PI / 180) / (1 + k)', meaning: 'The sliding acceleration g sin θ, shared between moving and spinning.' },
    ],
    picture: `const racers = [1, 0.5, 0.4].map(k => rollingAcceleration(9.8, 20, k))
animate(70, (ctx, i) => {
  const time = i / 20
  drawGrid(ctx, view)
  racers.forEach((a, j) => {
    const d = Math.min(18, a * time * time / 2)
    ctx.strokeStyle = colors.axis
    line(ctx, toScreenX(-9, view), toScreenY(4 - 3 * j, view), toScreenX(9, view), toScreenY(4 - 3 * j, view))
    dot(ctx, toScreenX(-9 + d, view), toScreenY(4.4 - 3 * j, view), colors.curves[j])
  })
})`,
    tryIt: ['[1, 0.5, 0.4].map(k => rollingAcceleration(10, 30, k))', 'rollingAcceleration(9.8, 90, 0)', 'Math.sqrt(2 * 2 / rollingAcceleration(9.8, 30, 0.4))'],
    checks: [
      { call: 'rollingAcceleration(10, 30, 1)', expect: 2.5, tolerance: 1e-9, message: 'A hoop on 30°: 10 × 0.5 / 2.' },
      { call: 'rollingAcceleration(10, 30, 0.4)', expect: 5 / 1.4, tolerance: 1e-9, message: 'A solid ball: 5 / 1.4.' },
      { call: 'rollingAcceleration(10, 30, 0)', expect: 5, tolerance: 1e-9, message: 'k = 0 is sliding without friction: g sin θ.' },
    ],
    quiz: [
      { q: 'A heavy steel ball and a light rubber ball (both solid) race down a ramp. Who wins?', options: ['It is a tie', 'The steel ball', 'The rubber ball', 'It depends on the radius'], answer: 0, why: 'Both have k = 0.4, and mass and radius cancel.' },
      { q: 'Which loses the race: hoop, disc or ball?', options: ['The hoop', 'The disc', 'The ball', 'They tie'], answer: 0, why: 'Biggest k: the most energy goes into spinning.' },
    ],
  },
]

export const fieldsPhysics = [
  {
    id: 'gr-ph-field', module: FIELDS, title: 'Physics: a gravity field, its zero curl and Gauss\'s law', minutes: 20,
    objective: 'Build the pull towards a mass as a vector field, and check that it does no work round a loop and that its flux is the same through every circle.',
    why: { title: 'Why gravity has a potential', story: 'Lift a book up a staircase and carry it back down by the lift: gravity\'s total work is zero. That is not true of every force (friction is the counter-example). Fields with zero work round every loop are exactly those with zero curl, and they are the ones with a potential energy. And the field\'s flux through a surface around the mass depends only on the mass inside: Gauss\'s law.' },
    math: [
      'In the plane, the pull towards a mass at the origin is $\\mathbf F = -\\dfrac{k}{x^2 + y^2}(x, y)$: it points inwards, with strength $k/r$. (A flat world\'s gravity falls off like 1/r; in 3D it is 1/r², and the same ideas hold.)',
      'Its curl is 0 everywhere except the origin, so by Green\'s theorem its work round any loop that does not circle the mass is 0: $\\oint \\mathbf F\\cdot d\\mathbf r = 0$. That is what lets us define potential energy.',
      'Its flux out through a circle of any radius is $-2\\pi k$: the field gets weaker exactly as fast as the circle gets bigger. That is **Gauss\'s law**: the flux depends only on what is inside.',
    ],
    notation: [{ tex: t`\oint \mathbf F\cdot d\mathbf r = 0, \qquad \oint \mathbf F\cdot \mathbf n\,ds = -2\pi k`, say: 'No work round a loop; the same flux through every circle round the mass.' }],
    predict: { question: 'The flux of the pull through a circle of radius 1 is −4π. What is it through a circle of radius 5?', answer: 'Also −4π: the field is 5 times weaker but the circle is 5 times longer.' },
    code: [{ append: `function pullTowards(k) {
  return (x, y) => scale(-k / (x * x + y * y), [x, y])
}` }],
    explain: [
      { code: 'function pullTowards(k) {', meaning: 'The pull towards a mass at the origin, of strength k.' },
      { code: '  return (x, y) => scale(-k / (x * x + y * y), [x, y])', meaning: 'At (x, y): the position vector, reversed (inwards) and scaled by k/r², which leaves a strength of k/r.' },
    ],
    picture: `drawGraph(ctx, view, [])
drawField(ctx, view, pullTowards(6), colors.curves[0])
plotParametric(ctx, view, s => 3 * Math.cos(s), s => 3 * Math.sin(s), 0, 2 * Math.PI, colors.curves[1])
plotParametric(ctx, view, s => 5 + Math.cos(s), s => 2 + Math.sin(s), 0, 2 * Math.PI, colors.curves[2])`,
    tryIt: ['pullTowards(2)(1, 0)', 'lineIntegral(pullTowards(2), t => [3 + Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', 'curl2(pullTowards(2), 1, 2)', '[1, 3, 10].map(R => flux(pullTowards(2), t => [R * Math.cos(t), R * Math.sin(t)], 0, 2 * Math.PI))'],
    checks: [
      { call: 'pullTowards(2)(1, 0)', expect: [-2, 0], tolerance: 1e-12, message: 'At (1, 0) the pull is k/r = 2, pointing at the origin.' },
      { call: 'pullTowards(2)(0, 2)', expect: [0, -1], tolerance: 1e-12, message: 'At distance 2 the strength is k/r = 1.' },
      { call: 'lineIntegral(pullTowards(2), t => [3 + Math.cos(t), Math.sin(t)], 0, 2 * Math.PI)', expect: 0, tolerance: 1e-6, message: 'Round a loop that does not enclose the mass, the field does no work.' },
      { call: 'flux(pullTowards(2), t => [3 * Math.cos(t), 3 * Math.sin(t)], 0, 2 * Math.PI)', expect: -4 * Math.PI, tolerance: 1e-6, message: 'Gauss\'s law: the flux is −2πk through every circle round the mass.' },
    ],
    quiz: [
      { q: 'Which force does non-zero work round a closed loop?', options: ['Friction', 'Gravity', 'A spring', 'The electric force of a charge'], answer: 0, why: 'Friction always opposes motion, so it takes energy on every part of the loop: no potential exists.' },
      { q: 'What does Gauss\'s law let you find from the flux through a closed surface?', options: ['The mass (or charge) inside', 'The field everywhere', 'The work done', 'The curl'], answer: 0, why: 'The flux depends only on what is enclosed.' },
    ],
  },
]
