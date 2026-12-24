// Phase P, part 2: the throw, woven into Modules 8–12. The highest point and the best launch angle
// (optimization), displacement as an area, kinematics by exact derivatives, the path as a parametric
// curve and circular motion, and a sliding ladder as related rates.
const t = String.raw

const SHAPE = 'The shape of a graph'
const AREAS = 'Areas under curves'
const EXACT = 'Exact derivatives'
const CURVES = 'Curves beyond y = f(x)'
const IMPLICIT = 'Implicit differentiation and related rates'

export const shapePhysics = [
  {
    id: 'gr-ph-peak', module: SHAPE, title: 'Physics: the top of a throw', minutes: 14,
    objective: 'Find the highest point of a simulated throw, and check it against the formula u²/2g.',
    why: { title: 'Where the velocity is zero', story: 'At the top of a throw the ball stops rising and has not started falling: its vertical velocity is zero. That is the physics version of "a maximum is where the derivative is zero", and it gives the height formula without any memorising.' },
    math: [
      'The height y(t) has slope vy. While vy > 0 the ball rises, while vy < 0 it falls, so the maximum is where vy changes sign: a **critical point**.',
      'With constant gravity $v_y = u - gt$, which is zero at $t = u/g$. Putting that time into $y = ut - \\tfrac12 g t^2$ gives the top: $y_{\\max} = \\dfrac{u^2}{g} - \\dfrac{u^2}{2g} = \\dfrac{u^2}{2g}$.',
      'From recorded states we can simply keep the highest one. With a small dt it agrees with $u^2/2g$ to a few decimal places.',
    ],
    notation: [{ tex: t`y_{\max} = \frac{u^2}{2g}`, say: 'The top of a throw: the launch speed squared over twice g.' }],
    predict: { question: 'Thrown straight up at 20 m/s with g = 9.8, how high does the ball go, and when?', answer: 'u²/2g = 400/19.6 ≈ 20.4 m, at t = u/g ≈ 2.04 s.' },
    code: [{ append: `function peak(states) {
  let best = states[0]
  for (const s of states) {
    if (s.y > best.y) best = s
  }
  return best
}` }],
    explain: [
      { code: 'function peak(states) {', meaning: 'The highest state in a simulation.' },
      { code: '  let best = states[0]', meaning: 'Start with the first state as the best so far.' },
      { code: '  for (const s of states) {', meaning: 'Look at every state in turn.' },
      { code: '    if (s.y > best.y) best = s', meaning: 'Keep whichever is higher.' },
      { code: '  return best', meaning: 'The whole state at the top: its time, position and velocity (vy is close to 0 there).' },
    ],
    picture: `const states = simulate(body(-8, -5, 2.5, 9), 0.02, 160, gravity(7))
const top = peak(states)
drawGrid(ctx, view)
drawAxes(ctx, view)
for (const s of states) dot(ctx, toScreenX(s.x, view), toScreenY(s.y, view), colors.curves[0])
dot(ctx, toScreenX(top.x, view), toScreenY(top.y, view), colors.curves[1])`,
    tryIt: ['peak(simulate(body(0, 0, 0, 20), 0.001, 5000, gravity(9.8)))', '20 * 20 / (2 * 9.8)', 'peak(simulate(body(0, 0, 0, 20), 0.001, 5000, gravity(9.8))).vy'],
    checks: [
      { call: 'peak([{ t: 0, y: 1 }, { t: 1, y: 4 }, { t: 2, y: 3 }])', expect: { t: 1, y: 4 }, message: 'Return the state with the largest y.' },
      { call: 'peak([{ t: 0, y: -5 }, { t: 1, y: -2 }, { t: 2, y: -7 }]).y', expect: -2, message: 'Compare with the best state so far, which works even when every height is negative.' },
      { call: 'peak(simulate(body(0, 0, 0, 20), 0.001, 5000, gravity(9.8))).y', expect: 400 / 19.6, tolerance: 2e-3, message: 'Thrown up at 20 m/s the top should be u²/2g ≈ 20.4 m.' },
    ],
    quiz: [
      { q: 'Doubling the launch speed makes the highest point…', options: ['four times as high', 'twice as high', 'the same', 'half as high'], answer: 0, why: 'Height grows with u²: (2u)² = 4u².' },
      { q: 'At the top of a throw at an angle, which is zero?', options: ['vy only', 'vx only', 'both vx and vy', 'neither'], answer: 0, why: 'The ball still moves across at vx; only its vertical velocity is momentarily zero.' },
    ],
  },
  {
    id: 'gr-ph-best-angle', module: SHAPE, title: 'Physics: the best launch angle', minutes: 18,
    objective: 'Measure how far a throw goes at each angle, then let maxOn find the angle that goes furthest.',
    why: { title: 'Why 45°?', story: 'Throw too low and the ball lands before it gets far; throw too high and it goes up instead of along. Somewhere between is a best angle. The simulation and maxOn find it, and the calculus explains why it is exactly 45° when there is no air.' },
    math: [
      'range(speed, degrees, g) launches a body from the origin, simulates until it lands, and returns how far along it came down.',
      'Without air the range is $R(\\theta) = \\dfrac{u^2 \\sin 2\\theta}{g}$ (the next steps derive this). $\\sin 2\\theta$ is largest when $2\\theta = 90°$, so the best angle is **45°**, and $R_{\\max} = u^2/g$.',
      'Angles the same distance either side of 45°, such as 30° and 60°, give the same range: $\\sin 60° = \\sin 120°$. The picture throws at 15°, 30°, 45°, 60° and 75°: the pairs either side of 45° land together, so a lob and a line drive can land in the same place.',
    ],
    notation: [{ tex: t`R(\theta) = \frac{u^2 \sin 2\theta}{g}`, say: 'Range at launch angle theta, with no air.' }],
    predict: { question: 'At 20 m/s with g = 9.8, which goes further, 30° or 60°? What is the furthest possible?', answer: 'The same, about 35.3 m each. The furthest is at 45°: u²/g ≈ 40.8 m.' },
    code: [{ append: `function range(speed, degrees, g) {
  const a = degrees * Math.PI / 180
  const start = body(0, 0, speed * Math.cos(a), speed * Math.sin(a))
  const dt = 0.001
  const states = simulate(start, dt, Math.ceil(2 * speed / g / dt) + 2, gravity(g))
  return landing(states).x
}` }],
    explain: [
      { code: 'function range(speed, degrees, g) {', meaning: 'How far a throw goes on flat ground, launched at speed and angle (in degrees).' },
      { code: '  const a = degrees * Math.PI / 180', meaning: 'Math.cos and Math.sin use radians: π radians is 180°.' },
      { code: '  const start = body(0, 0, speed * Math.cos(a), speed * Math.sin(a))', meaning: 'Split the launch velocity into its across and up parts: speed·cos a and speed·sin a.' },
      { code: '  const dt = 0.001', meaning: 'A small time step, so the result is accurate.' },
      { code: '  const states = simulate(start, dt, Math.ceil(2 * speed / g / dt) + 2, gravity(g))', meaning: 'No throw stays up longer than 2·speed/g (straight up and back), so that many steps is always enough to land.' },
      { code: '  return landing(states).x', meaning: 'Where it came back down to y = 0.' },
    ],
    picture: `const throws = [15, 30, 45, 60, 75].map(deg => simulate(body(-9.5, -6, 4.5 * Math.cos(deg * Math.PI / 180), 4.5 * Math.sin(deg * Math.PI / 180)), 0.04, 200, gravity(1.1)))
drawGrid(ctx, view)
drawAxes(ctx, view)
throws.forEach((states, i) => {
  for (const s of states) if (s.y >= -6) dot(ctx, toScreenX(s.x, view), toScreenY(s.y, view), colors.curves[i])
})`,
    tryIt: ['range(20, 30, 9.8)', 'range(20, 60, 9.8)', 'maxOn(a => range(20, a, 9.8), 5, 85)', '20 * 20 / 9.8'],
    checks: [
      { call: 'range(20, 45, 9.8)', expect: 400 / 9.8, tolerance: 2e-3, message: 'At 45° the range should be u²/g ≈ 40.8 m.' },
      { call: 'range(20, 30, 9.8)', expect: 400 * Math.sin(Math.PI / 3) / 9.8, tolerance: 2e-3, message: 'Convert degrees to radians before using Math.cos and Math.sin.' },
      { call: 'maxOn(a => range(20, a, 9.8), 5, 85).x', expect: 45, tolerance: 2e-3, message: 'The best angle should come out as 45°.' },
    ],
    quiz: [
      { q: 'A throw at 20° goes 25 m. Which other angle gives the same range?', options: ['70°', '40°', '160°', '20° only'], answer: 0, why: 'Angles that add to 90° have the same sin 2θ.' },
      { q: 'Why is the best angle less than 45° for a real ball?', options: ['Air resistance slows high, long flights more', 'Gravity is weaker higher up', 'The Earth is round', 'It is not: it is always 45°'], answer: 0, why: 'Our model has no air. With drag, flatter throws lose less, so the best angle drops (often 35–42°).' },
    ],
  },
]

export const areasPhysics = [
  {
    id: 'gr-ph-displacement', module: AREAS, title: 'Physics: displacement is an area', minutes: 16,
    objective: 'Get displacement and distance travelled from a velocity graph, as areas.',
    why: { title: 'The simulation was adding up areas all along', story: 'Each tick, the simulation adds v·dt to the position: a thin rectangle of height v and width dt. Adding them up is a Riemann sum, so the change in position is the area under the velocity graph. The area counts negative velocity as negative, which tells us where we end up; the distance travelled needs the area of |v|.' },
    math: [
      'Displacement from t = a to t = b is $\\int_a^b v(t)\\,dt$: area above the axis counts forward, area below counts backward.',
      'Distance travelled is $\\int_a^b |v(t)|\\,dt$: every bit of motion counts, whichever way.',
      'A ball thrown up at 10 m/s with g = 10 has $v = 10 - 10t$. From 0 to 2 s the displacement is 0 (it came back), but it travelled 10 m (5 up and 5 down).',
    ],
    notation: [{ tex: t`\Delta x = \int_a^b v(t)\,dt`, say: 'The change in position is the area under the velocity graph.' }],
    predict: { question: 'v(t) = 10 − 10t from t = 0 to 2. What are the displacement and the distance?', answer: 'Displacement 0: the triangle above (area 5) and below (area −5) cancel. Distance 10.' },
    code: [{ append: `function displacement(v, a, b) {
  return simpson(v, a, b, 200)
}

function distance(v, a, b) {
  return simpson(t => Math.abs(v(t)), a, b, 2000)
}` }],
    explain: [
      { code: 'function displacement(v, a, b) {', meaning: 'v is velocity as a function of time; a and b are the start and end times.' },
      { code: '  return simpson(v, a, b, 200)', meaning: 'The signed area under v: forward minus backward.' },
      { code: 'function distance(v, a, b) {', meaning: 'Total distance covered, whichever way it moved.' },
      { code: '  return simpson(t => Math.abs(v(t)), a, b, 2000)', meaning: 'The area under |v|. The corner where v changes sign is not smooth, so more pieces keep Simpson\'s rule accurate.' },
    ],
    picture: `const tv = { xmin: -0.3, xmax: 2.5, ymin: -12, ymax: 12, width: canvas.width, height: canvas.height }
const v = s => 10 - 10 * s
drawGraph(ctx, tv, [v])
drawRiemann(ctx, tv, v, 0, 2, 20, 0, colors.curves[2])`,
    tryIt: ['displacement(t => 10 - 10 * t, 0, 2)', 'distance(t => 10 - 10 * t, 0, 2)', 'displacement(t => 3, 0, 4)'],
    checks: [
      { call: 'displacement(t => 3, 0, 4)', expect: 12, tolerance: 1e-9, message: 'Constant velocity 3 for 4 seconds: 12.' },
      { call: 'displacement(t => 10 - 10 * t, 0, 2)', expect: 0, tolerance: 1e-9, message: 'Up and back down: the signed areas cancel.' },
      { call: 'distance(t => 10 - 10 * t, 0, 2)', expect: 10, tolerance: 1e-4, message: 'Distance adds the area of |v|: 5 up and 5 down.' },
    ],
    quiz: [
      { q: 'A velocity graph is below the t-axis for a while. During that time the body…', options: ['moves backwards', 'slows down', 'stops', 'speeds up'], answer: 0, why: 'Negative velocity means moving in the negative direction.' },
      { q: 'Can the distance travelled be less than the size of the displacement?', options: ['No, never', 'Yes, often', 'Only when v is negative', 'Only for curves'], answer: 0, why: '|∫v| ≤ ∫|v|: going back and forth only adds distance.' },
    ],
  },
]

export const exactPhysics = [
  {
    id: 'gr-ph-kinematics', module: EXACT, title: 'Physics: velocity and acceleration from position', minutes: 14,
    objective: 'Differentiate a position formula once for velocity and again for acceleration, exactly.',
    why: { title: 'Two derivatives describe motion', story: 'If you know where a body is at every time, x(t), you know everything about its motion. The derivative gives the velocity v = x′, and the derivative of that gives the acceleration a = v′ = x″. Your exact derivative does both in one call.' },
    math: [
      'For a throw, $y(t) = 20t - 4.9t^2$. Differentiating: $v(t) = 20 - 9.8t$, and again: $a = -9.8$. The constant acceleration is gravity.',
      'In general $x(t) = x_0 + ut + \\tfrac12 a t^2$ gives $v = u + at$ and acceleration $a$: the formula describes **constant acceleration**.',
      'Newton\'s second law, F = ma, is about the second derivative. Physics is written in derivatives because forces set accelerations, not positions.',
    ],
    notation: [{ tex: t`v = \frac{dx}{dt}, \quad a = \frac{dv}{dt} = \frac{d^2x}{dt^2}`, say: 'Velocity is the first derivative of position; acceleration is the second.' }],
    predict: { question: 'x(t) = 3t³ − 2t. What are v and a at t = 1?', answer: 'v = 9t² − 2 = 7, and a = 18t = 18.' },
    code: [{ append: `function motion(x) {
  const v = derive(x, 't')
  return { x: x, v: v, a: derive(v, 't') }
}` }],
    explain: [
      { code: 'function motion(x) {', meaning: 'x is the position as text, a formula in t.' },
      { code: '  const v = derive(x, \'t\')', meaning: 'The velocity: the exact derivative with respect to time.' },
      { code: '  return { x: x, v: v, a: derive(v, \'t\') }', meaning: 'Position, velocity, and the acceleration, which is the derivative of the velocity.' },
    ],
    tryIt: ['motion("20*t - 4.9*t^2")', 'calculate(motion("3*t^3 - 2*t").v, { t: 1 })', 'motion("5*sin(2*t)")'],
    checks: [
      { call: 'calculate(motion("20*t - 4.9*t^2").v, { t: 1 })', expect: 10.2, tolerance: 1e-9, message: 'v should be the derivative of x: 20 − 9.8t.' },
      { call: 'calculate(motion("20*t - 4.9*t^2").a, { t: 3 })', expect: -9.8, tolerance: 1e-9, message: 'a should be the derivative of v: a constant −9.8.' },
      { call: 'calculate(motion("3*t^3 - 2*t").a, { t: 1 })', expect: 18, tolerance: 1e-9, message: 'Differentiate twice: 18t.' },
    ],
    quiz: [
      { q: 'x(t) = 5 cos(2t). What is the acceleration?', options: ['−20 cos(2t)', '−10 sin(2t)', '20 cos(2t)', '10 cos(2t)'], answer: 0, why: 'v = −10 sin 2t, a = −20 cos 2t = −4x: this is a spring, as Module 32 shows.' },
      { q: 'If x(t) is a straight line, the acceleration is…', options: ['0', 'constant but not 0', 'growing', 'the slope of the line'], answer: 0, why: 'v is the constant slope, and the derivative of a constant is 0.' },
    ],
  },
]

export const curvesPhysics = [
  {
    id: 'gr-ph-launch', module: CURVES, title: 'Physics: the path of a throw is a parametric curve', minutes: 16,
    objective: 'Write a throw\'s x and y as functions of time and draw the path with plotParametric.',
    why: { title: 'Time is the parameter', story: 'A simulation gives points; physics also gives formulas. Across, the ball moves at a steady speed; up and down, it moves as a throw. Each is a function of time, and together they are a parametric curve, with t as the parameter.' },
    math: [
      'Launched at speed u and angle θ: $x(t) = u\\cos\\theta\\,t$ and $y(t) = u\\sin\\theta\\,t - \\tfrac12 g t^2$.',
      'Eliminating t gives the shape. From the first, $t = x/(u\\cos\\theta)$; substituting, $y = x\\tan\\theta - \\dfrac{g x^2}{2u^2\\cos^2\\theta}$: a **parabola**.',
      'Setting y = 0 gives the landing time $t = 2u\\sin\\theta/g$, and then $x = \\dfrac{2u^2 \\sin\\theta\\cos\\theta}{g} = \\dfrac{u^2\\sin 2\\theta}{g}$: the range formula from Module 8, derived.',
    ],
    notation: [{ tex: t`x = u\cos\theta\,t, \quad y = u\sin\theta\,t - \tfrac12 g t^2`, say: 'Steady speed across, a throw up and down.' }],
    predict: { question: 'u = 10, θ = 90°, g = 10. Where is the ball at t = 1?', answer: 'x = 0 (straight up) and y = 10 − 5 = 5.' },
    code: [{ append: `function launch(speed, degrees, g) {
  const a = degrees * Math.PI / 180
  const fx = t => speed * Math.cos(a) * t
  const fy = t => speed * Math.sin(a) * t - g * t * t / 2
  return [fx, fy]
}` }],
    explain: [
      { code: 'function launch(speed, degrees, g) {', meaning: 'The exact path of a throw from the origin, as two functions of time.' },
      { code: '  const a = degrees * Math.PI / 180', meaning: 'The angle in radians.' },
      { code: '  const fx = t => speed * Math.cos(a) * t', meaning: 'Across: the across velocity times the time.' },
      { code: '  const fy = t => speed * Math.sin(a) * t - g * t * t / 2', meaning: 'Up: the up velocity times the time, minus what gravity takes, ½gt².' },
      { code: '  return [fx, fy]', meaning: 'The pair of functions, ready for plotParametric.' },
    ],
    picture: `drawGraph(ctx, view, [])
for (const [i, deg] of [30, 45, 60].entries()) {
  const [fx, fy] = launch(9, deg, 9.8)
  const shift = s => fx(s) - 9
  plotParametric(ctx, view, shift, fy, 0, 2 * 9 * Math.sin(deg * Math.PI / 180) / 9.8, colors.curves[i])
}`,
    tryIt: ['launch(10, 90, 10)[1](1)', 'launch(20, 45, 9.8)[0](2)', 'launch(20, 30, 9.8).map(f => f(1))'],
    checks: [
      { call: 'launch(10, 90, 10)[1](1)', expect: 5, tolerance: 1e-9, message: 'Straight up at 10 with g = 10: y(1) = 10 − 5.' },
      { call: 'launch(10, 0, 10)[0](3)', expect: 30, tolerance: 1e-9, message: 'Flat launch: x = speed × time.' },
      { call: 'launch(20, 30, 9.8)[1](2)', expect: 20 - 19.6, tolerance: 1e-9, message: 'y = u sin θ t − ½gt²: at 30° the up speed is 10.' },
    ],
    quiz: [
      { q: 'What shape is the path of a throw without air?', options: ['A parabola', 'A circle', 'A straight line', 'A sine wave'], answer: 0, why: 'y is a quadratic in x once t is eliminated.' },
      { q: 'At the landing time t = 2u sin θ/g, what is y?', options: ['0', 'u²/2g', 'g', 'u sin θ'], answer: 0, why: 'That is how the landing time was found: by solving y = 0.' },
    ],
  },
  {
    id: 'gr-ph-circular', module: CURVES, title: 'Physics: circular motion', minutes: 14,
    objective: 'Describe a body going round a circle at a steady rate, as a parametric curve.',
    why: { title: 'Round and round', story: 'A wheel, a satellite and a ball on a string all go round circles. Going round at a steady rate means the angle grows steadily: θ = ωt, where ω (omega) is the angular speed in radians per second. The position is then the unit-circle point at that angle, scaled by the radius.' },
    math: [
      'Radius r and angular speed ω: $x(t) = r\\cos(\\omega t)$ and $y(t) = r\\sin(\\omega t)$.',
      'One full turn is 2π radians, so it takes the **period** $T = 2\\pi/\\omega$. The speed along the circle is the distance round, $2\\pi r$, divided by T: $v = r\\omega$.',
      'The velocity always points along the circle, at right angles to the radius. Module 15 shows that the acceleration points to the centre, and finds how big it is.',
    ],
    notation: [{ tex: t`T = \frac{2\pi}{\omega}, \quad v = r\omega`, say: 'The period, and the speed round the circle.' }],
    predict: { question: 'r = 2, ω = π/2. Where is the body at t = 1, and how long is one turn?', answer: 'A quarter turn: (0, 2). One turn takes 2π/(π/2) = 4 s.' },
    code: [{ append: `function circling(r, omega) {
  const fx = t => r * Math.cos(omega * t)
  const fy = t => r * Math.sin(omega * t)
  return [fx, fy]
}` }],
    explain: [
      { code: 'function circling(r, omega) {', meaning: 'Steady motion round a circle of radius r, turning omega radians per second.' },
      { code: '  const fx = t => r * Math.cos(omega * t)', meaning: 'Across: the cosine of the angle reached, ωt, times the radius.' },
      { code: '  const fy = t => r * Math.sin(omega * t)', meaning: 'Up: the sine of the same angle times the radius.' },
      { code: '  return [fx, fy]', meaning: 'The two functions of time.' },
    ],
    picture: `const [fx, fy] = circling(4, 1.2)
animate(60, (ctx, i) => {
  const s = i * 2 * Math.PI / 1.2 / 60
  drawGraph(ctx, view, [])
  plotParametric(ctx, view, fx, fy, 0, 2 * Math.PI / 1.2, colors.curves[0])
  dot(ctx, toScreenX(fx(s), view), toScreenY(fy(s), view), colors.curves[1])
})`,
    tryIt: ['circling(2, Math.PI / 2).map(f => f(1))', 'circling(3, 1)[0](Math.PI)', '2 * Math.PI / 1.2'],
    checks: [
      { call: 'circling(2, Math.PI / 2)[1](1)', expect: 2, tolerance: 1e-9, message: 'After a quarter turn the body is at the top: y = r.' },
      { call: 'circling(3, 1)[0](Math.PI)', expect: -3, tolerance: 1e-9, message: 'Half a turn: x = −r.' },
      { call: 'circling(5, 2)[0](0)', expect: 5, tolerance: 1e-9, message: 'Start at (r, 0): x = r cos 0.' },
    ],
    quiz: [
      { q: 'A wheel of radius 0.3 m turns at 10 rad/s. How fast does a point on the rim move?', options: ['3 m/s', '0.03 m/s', '33 m/s', '10 m/s'], answer: 0, why: 'v = rω = 0.3 × 10.' },
      { q: 'Doubling ω does what to the period?', options: ['Halves it', 'Doubles it', 'Nothing', 'Squares it'], answer: 0, why: 'T = 2π/ω.' },
    ],
  },
]

export const implicitPhysics = [
  {
    id: 'gr-ph-ladder', module: IMPLICIT, title: 'Physics: a sliding ladder, simulated', minutes: 16,
    objective: 'Simulate a ladder sliding down a wall and check its speed against the related-rates answer.',
    why: { title: 'Check related rates by watching', story: 'A 5 m ladder leans on a wall. Its foot is pulled away at 1 m/s. How fast does the top slide down? Related rates answers in one line. A simulation lets you watch it happen and measure the speed, and the two must agree.' },
    math: [
      'The ladder\'s foot is x from the wall and its top is y up: $x^2 + y^2 = 25$ at every moment.',
      'Differentiating with respect to time: $2x\\,\\dfrac{dx}{dt} + 2y\\,\\dfrac{dy}{dt} = 0$, so $\\dfrac{dy}{dt} = -\\dfrac{x}{y}\\dfrac{dx}{dt}$. When x = 3 and y = 4, $dy/dt = -\\tfrac34$ m/s.',
      'In the simulation, the foot is at $x = x_0 + st$ and the top is $y = \\sqrt{25 - x^2}$. Its slope at t = 0 is measured with derivative.',
      'Notice the top speeds up as it falls: as y → 0, x/y grows without limit. Real ladders leave the wall before that.',
    ],
    notation: [{ tex: t`\frac{dy}{dt} = -\frac{x}{y}\frac{dx}{dt}`, say: 'How fast the top moves, from how fast the foot moves.' }],
    predict: { question: 'Foot at 4 m (so top at 3 m), pulled at 1 m/s. How fast does the top move?', answer: 'dy/dt = −(4/3) × 1 ≈ −1.33 m/s: faster than when the foot was at 3.' },
    code: [{ append: `function ladderTop(L, x0, speed) {
  return t => {
    const x = x0 + speed * t
    return Math.sqrt(L * L - x * x)
  }
}` }],
    explain: [
      { code: 'function ladderTop(L, x0, speed) {', meaning: 'A ladder of length L, foot starting x0 from the wall and pulled away at speed.' },
      { code: '  return t => {', meaning: 'Returns the height of the top as a function of time.' },
      { code: '    const x = x0 + speed * t', meaning: 'Where the foot is at time t.' },
      { code: '    return Math.sqrt(L * L - x * x)', meaning: 'Pythagoras: the top is √(L² − x²) up the wall.' },
    ],
    picture: `const top = ladderTop(5, 1, 1)
const lv = { xmin: -0.4, xmax: 8.4, ymin: -0.3, ymax: 5.2, width: canvas.width, height: canvas.height }
animate(40, (ctx, i) => {
  const s = i * 0.095
  drawGraph(ctx, lv, [])
  ctx.strokeStyle = colors.curves[0]
  ctx.lineWidth = 4
  line(ctx, toScreenX(1 + s, lv), toScreenY(0, lv), toScreenX(0, lv), toScreenY(top(s), lv))
})`,
    tryIt: ['ladderTop(5, 3, 1)(0)', 'derivative(ladderTop(5, 3, 1), 0)', 'relatedRate("x^2 + y^2 = 25", 3, 4, 1)'],
    checks: [
      { call: 'ladderTop(5, 3, 1)(0)', expect: 4, tolerance: 1e-9, message: 'At the start the foot is 3 m out, so the top is 4 m up.' },
      { call: 'ladderTop(5, 3, 1)(1)', expect: 3, tolerance: 1e-9, message: 'After 1 s the foot is at 4 m, so the top is at 3 m.' },
      { call: 'derivative(ladderTop(5, 3, 1), 0)', expect: -0.75, tolerance: 1e-6, message: 'The measured speed of the top should match related rates: −3/4 m/s.' },
    ],
    quiz: [
      { q: 'Why is dy/dt negative?', options: ['The top is moving down', 'The ladder is getting shorter', 'x is negative', 'It is a mistake'], answer: 0, why: 'y is decreasing while x increases.' },
      { q: 'The foot is pulled at a steady speed. The top…', options: ['speeds up as it falls', 'falls at a steady speed', 'slows down', 'stays still'], answer: 0, why: 'dy/dt = −(x/y)·dx/dt, and x/y grows as the ladder flattens.' },
    ],
  },
]
