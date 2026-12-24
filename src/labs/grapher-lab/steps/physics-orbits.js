// Phase P, part 6: better integrators and the classic models, woven into Modules 30–33. Energy as
// the test of a simulation; the semi-implicit (Euler–Cromer) stepper games use; drag and terminal
// velocity; RK4 for any force; orbits with Kepler's laws; and a plucked string as a sum of modes.
const t = String.raw

const NUMERICAL = 'Slope fields and numerical solutions'
const EXACT_ODE = 'Exact solutions and models'
const SYSTEMS_ODE = 'Second-order equations and systems'
const CAPSTONE = 'Capstone: complex numbers and Fourier series'

export const numericalPhysics = [
  {
    id: 'gr-ph-energy-drift', module: NUMERICAL, title: 'Physics: energy shows when a simulation is wrong', minutes: 16,
    objective: 'Track a spring\'s energy during a simulation, and catch Euler\'s method creating energy from nothing.',
    why: { title: 'A free lunch is a bug', story: 'A mass on a frictionless spring should swing for ever with the same energy. Run it with Euler\'s method (secondLaw, and gravity before it) and the swings slowly grow: the simulation invents energy every tick. Energy is the physicist\'s check on any simulation, and this is the visible reason Module 30\'s better methods matter.' },
    math: [
      'For a mass m = 1 on a spring k pulling to the origin, the energy is kinetic plus spring: $E = \\tfrac12(v_x^2 + v_y^2) + \\tfrac12k(x^2 + y^2)$. The true motion keeps E constant.',
      'Euler moves the position with the old velocity and the velocity with the old position. On a circle-like motion each step goes along the tangent, which always lands a little outside: the radius, and the energy, creep up by a factor $1 + k\\,dt^2$ per step.',
      'Halving dt shrinks the drift but never removes it. Two fixes follow: update in a smarter order (next step), or use a more accurate method (RK4, Module 32).',
    ],
    notation: [{ tex: t`E = \tfrac12 v^2 + \tfrac12 k r^2`, say: 'The energy of a unit mass on a spring: motion plus stretch.' }],
    predict: { question: 'Start at x = 1 at rest, k = 1. What is the energy, and what should it stay?', answer: 'E = ½ × 1 × 1 = 0.5, and it should stay 0.5 for ever.' },
    code: [{ append: `function springEnergy(s, k) {
  return (s.vx * s.vx + s.vy * s.vy) / 2 + k * (s.x * s.x + s.y * s.y) / 2
}` }],
    explain: [
      { code: 'function springEnergy(s, k) {', meaning: 'The energy of a unit mass on a spring of stiffness k tied to the origin.' },
      { code: '  return (s.vx * s.vx + s.vy * s.vy) / 2 + k * (s.x * s.x + s.y * s.y) / 2', meaning: 'Kinetic energy ½v² plus stored spring energy ½kr².' },
    ],
    picture: `const spring = s => [-s.x, -s.y]
const euler = simulate(body(1, 0, 0, 0), 0.05, 400, secondLaw(spring, 1))
const ev = { xmin: -1, xmax: 21, ymin: -0.2, ymax: 1.6, width: canvas.width, height: canvas.height }
drawGraph(ctx, ev, [s => 0.5])
drawSeries(ctx, ev, euler.map(s => [s.t, springEnergy(s, 1)]), colors.curves[1])`,
    tryIt: ['springEnergy(body(1, 0, 0, 0), 1)', 'springEnergy(simulate(body(1, 0, 0, 0), 0.05, 400, secondLaw(s => [-s.x, -s.y], 1)).at(-1), 1)', 'springEnergy(simulate(body(1, 0, 0, 0), 0.005, 4000, secondLaw(s => [-s.x, -s.y], 1)).at(-1), 1)'],
    checks: [
      { call: 'springEnergy(body(1, 0, 0, 0), 1)', expect: 0.5, message: 'At rest, stretched 1: all the energy is in the spring.' },
      { call: 'springEnergy(body(0, 0, 3, 4), 2)', expect: 12.5, message: 'At the centre, moving at speed 5: all kinetic, ½ × 25.' },
      { call: 'springEnergy(simulate(body(1, 0, 0, 0), 0.05, 400, secondLaw(s => [-s.x, -s.y], 1)).at(-1), 1) > 1', expect: true, message: 'With Euler the energy should have grown well past 0.5: that is the drift to see.' },
    ],
    quiz: [
      { q: 'Euler\'s simulation of a frictionless spring shows the energy growing. What does that mean?', options: ['The method is inaccurate, not the physics', 'Springs gain energy', 'The spring is getting stiffer', 'Energy is not conserved'], answer: 0, why: 'The true motion keeps E constant; the drift is numerical error.' },
      { q: 'Halving dt in Euler\'s method roughly…', options: ['halves the energy drift over the same time', 'removes it', 'doubles it', 'makes no difference'], answer: 0, why: 'Euler is first order: error ∝ dt.' },
    ],
  },
  {
    id: 'gr-ph-cromer', module: NUMERICAL, title: 'Physics: the stepper games use', minutes: 16,
    objective: 'Swap two lines of Euler\'s method (velocity first, then position) and watch the energy stop drifting.',
    why: { title: 'Order matters', story: 'Most game physics engines use a tiny change to Euler: update the velocity first, then move with the new velocity. It costs nothing extra, yet orbits stay closed and springs keep their energy (wobbling slightly, never running away). It is called semi-implicit Euler, or Euler–Cromer, and the pendulum in Module 17 already used it.' },
    math: [
      'Euler: $x_{n+1} = x_n + v_n\\,dt$, $v_{n+1} = v_n + a(x_n)\\,dt$. Euler–Cromer: $v_{n+1} = v_n + a(x_n)\\,dt$, then $x_{n+1} = x_n + v_{n+1}\\,dt$.',
      'Euler–Cromer is still first order, but it is **symplectic**: it keeps the area of a patch of states in the (position, velocity) plane exactly. That stops energy from creeping in one direction; it only oscillates by a small amount.',
      'That is why a game\'s planets and springs behave for hours at a fixed frame rate, where plain Euler would fly apart.',
    ],
    predict: { question: 'Run the spring from x = 1 at rest for 20 s with dt = 0.05. Euler ends with energy about 1.36. What do you expect from Euler–Cromer?', answer: 'Close to 0.5: it wobbles a little, but does not grow.' },
    code: [{ append: `function cromer(force, m) {
  return function step(s, dt) {
    const [ax, ay] = scale(1 / m, force(s))
    const vx = s.vx + ax * dt
    const vy = s.vy + ay * dt
    return { t: s.t + dt, x: s.x + vx * dt, y: s.y + vy * dt, vx: vx, vy: vy }
  }
}` }],
    explain: [
      { code: 'function cromer(force, m) {', meaning: 'A stepper like secondLaw, with the updates in the other order.' },
      { code: '  return function step(s, dt) {', meaning: 'A state and dt in, the next state out.' },
      { code: '    const [ax, ay] = scale(1 / m, force(s))', meaning: 'The acceleration from the force at the current position: F/m.' },
      { code: '    const vx = s.vx + ax * dt', meaning: 'Update the velocity first.' },
      { code: '    const vy = s.vy + ay * dt', meaning: 'Both parts of it.' },
      { code: '    return { t: s.t + dt, x: s.x + vx * dt, y: s.y + vy * dt, vx: vx, vy: vy }', meaning: 'Then move with the new velocity. That swap is the whole difference from Euler.' },
    ],
    picture: `const spring = s => [-s.x, -s.y]
const euler = simulate(body(1, 0, 0, 0), 0.05, 400, secondLaw(spring, 1))
const better = simulate(body(1, 0, 0, 0), 0.05, 400, cromer(spring, 1))
const ev = { xmin: -1, xmax: 21, ymin: -0.2, ymax: 1.6, width: canvas.width, height: canvas.height }
drawGraph(ctx, ev, [s => 0.5])
drawSeries(ctx, ev, euler.map(s => [s.t, springEnergy(s, 1)]), colors.curves[1])
drawSeries(ctx, ev, better.map(s => [s.t, springEnergy(s, 1)]), colors.curves[2])`,
    tryIt: ['springEnergy(simulate(body(1, 0, 0, 0), 0.05, 400, cromer(s => [-s.x, -s.y], 1)).at(-1), 1)', 'cromer(s => [4, 0], 2)(body(0, 0, 0, 0), 1)', 'simulate(body(1, 0, 0, 1), 0.01, 629, cromer(s => scale(-1 / Math.hypot(s.x, s.y) ** 3, [s.x, s.y]), 1)).at(-1)'],
    checks: [
      { call: 'cromer(s => [4, 0], 2)(body(0, 0, 0, 0), 1)', expect: { t: 1, x: 2, y: 0, vx: 2, vy: 0 }, message: 'The velocity becomes 2 first, and the position moves with that new velocity.' },
      { call: 'Math.abs(springEnergy(simulate(body(1, 0, 0, 0), 0.05, 400, cromer(s => [-s.x, -s.y], 1)).at(-1), 1) - 0.5) < 0.03', expect: true, message: 'After 20 s the energy should still be close to 0.5.' },
    ],
    quiz: [
      { q: 'What is the only difference between secondLaw and cromer?', options: ['The order of the velocity and position updates', 'cromer uses a smaller dt', 'cromer is second order', 'cromer ignores mass'], answer: 0, why: 'Same formulas, swapped order.' },
      { q: 'Why do games prefer Euler–Cromer to plain Euler?', options: ['Energy does not run away, so springs and orbits stay stable', 'It is more accurate in every way', 'It uses less memory', 'It handles collisions'], answer: 0, why: 'Symplectic methods keep long runs well-behaved.' },
    ],
  },
]

export const exactOdePhysics = [
  {
    id: 'gr-ph-drag', module: EXACT_ODE, title: 'Physics: air drag and terminal velocity', minutes: 18,
    objective: 'Add air drag to a fall, simulate it, and match the exact exponential solution and its terminal velocity.',
    why: { title: 'Why raindrops do not hurt', story: 'Without air, a raindrop falling 2 km would hit at 200 m/s. Real raindrops land at about 9 m/s, because air pushes back harder the faster they go. Soon the push balances their weight and they stop speeding up: terminal velocity. The differential equation is the same linear one as cooling.' },
    math: [
      'Linear drag pushes against the velocity: $\\mathbf F_{\\text{drag}} = -c\\mathbf v$. Falling: $m\\,v\' = -mg - cv$.',
      'This is a linear first-order equation (Module 31). With v(0) = 0 its solution is $v(t) = -\\dfrac{mg}{c}\\left(1 - e^{-ct/m}\\right)$: an exponential approach to $v_T = -mg/c$.',
      'At terminal velocity the forces balance: $mg = c|v_T|$. Heavier or more streamlined objects (bigger m, smaller c) fall faster, which is why a feather and a hammer only fall together without air.',
    ],
    notation: [{ tex: t`v(t) = -\frac{mg}{c}\left(1 - e^{-ct/m}\right)`, say: 'Falling with drag: an exponential approach to terminal velocity.' }],
    predict: { question: 'm = 2, g = 9.8, c = 0.5. What is the terminal velocity, and how close is the fall to it after 2m/c = 8 s?', answer: 'mg/c = 39.2 m/s downwards. After two time constants it has reached 1 − e⁻² ≈ 86% of it.' },
    code: [{ append: `function dragForce(m, g, c) {
  return s => [-c * s.vx, -m * g - c * s.vy]
}` }],
    explain: [
      { code: 'function dragForce(m, g, c) {', meaning: 'Weight plus linear air drag on a mass m; c sets how strongly the air pushes back.' },
      { code: '  return s => [-c * s.vx, -m * g - c * s.vy]', meaning: 'Drag opposes the velocity in both directions; the weight mg pulls down as well.' },
    ],
    picture: `const tv = { xmin: -1, xmax: 21, ymin: -45, ymax: 5, width: canvas.width, height: canvas.height }
const states = simulate(body(0, 0, 0, 0), 0.05, 400, secondLaw(dragForce(2, 9.8, 0.5), 2))
drawGraph(ctx, tv, [s => -39.2, s => -9.8 * s])
drawSeries(ctx, tv, series(states, 'vy'), colors.curves[2])`,
    tryIt: ['dragForce(2, 9.8, 0.5)(body(0, 0, 0, -10))', 'simulate(body(0, 0, 0, 0), 0.01, 3000, secondLaw(dragForce(2, 9.8, 0.5), 2)).at(-1).vy', '-2 * 9.8 / 0.5'],
    checks: [
      { call: 'dragForce(2, 9.8, 0.5)(body(0, 0, 0, 0))', expect: [0, -19.6], tolerance: 1e-12, message: 'At rest there is no drag: only the weight, mg = 19.6 N.' },
      { call: 'dragForce(2, 9.8, 0.5)(body(0, 0, 4, -10))', expect: [-2, -14.6], tolerance: 1e-12, message: 'Drag is −c times the velocity, added to the weight.' },
      { call: 'simulate(body(0, 0, 0, 0), 0.001, 2000, secondLaw(dragForce(2, 9.8, 0.5), 2)).at(-1).vy', expect: -(2 * 9.8 / 0.5) * (1 - Math.exp(-0.5)), tolerance: 1e-3, message: 'After 2 s the simulated fall should match the exact solution.' },
    ],
    quiz: [
      { q: 'At terminal velocity, the net force on a falling body is…', options: ['zero', 'its weight', 'the drag', 'upwards'], answer: 0, why: 'Drag has grown to equal the weight, so it stops accelerating.' },
      { q: 'Doubling the mass (same shape) changes the terminal velocity how?', options: ['Doubles it', 'Halves it', 'No change', 'Quadruples it'], answer: 0, why: 'v_T = mg/c.' },
    ],
  },
]

export const systemsOdePhysics = [
  {
    id: 'gr-ph-rk4-motion', module: SYSTEMS_ODE, title: 'Physics: RK4 for any force', minutes: 18,
    objective: 'Write a stepper that uses rk4System, so any force rule can be simulated with fourth-order accuracy.',
    why: { title: 'Professional accuracy in ten lines', story: 'Engineers simulating satellites, bridges and molecules use methods like RK4. You built rk4System for systems of first-order equations. Motion is such a system: position changes at the velocity, and velocity changes at the acceleration. Pack the state into a list, and RK4 runs it.' },
    math: [
      'Write the state as $Y = (x, y, v_x, v_y)$. Then $Y\' = (v_x, v_y, a_x, a_y)$, with the acceleration from F/m. That is a first-order system, exactly what rk4System solves.',
      'RK4 samples the slope four times per step and combines them. Its error shrinks like $dt^4$: halving dt makes it 16 times more accurate.',
      'With the same stepper shape as drift and secondLaw, rk4Motion(force, m) slots into simulate, and the Simulation page can use it.',
    ],
    notation: [{ tex: t`\frac{d}{dt}\begin{pmatrix}x\\y\\v_x\\v_y\end{pmatrix} = \begin{pmatrix}v_x\\v_y\\F_x/m\\F_y/m\end{pmatrix}`, say: 'Motion as a first-order system: position changes at the velocity, velocity at the acceleration.' }],
    predict: { question: 'A planet starts at (1, 0) with velocity (0, 1) and GM = 1: a circular orbit with period 2π. After one period, where do Euler and RK4 (200 steps) put it?', answer: 'Euler: far off, near (0.42, −1.30). RK4: back at (1, 0) to about 8 decimal places.' },
    code: [{ append: `function rk4Motion(force, m) {
  const F = (t, Y) => {
    const [ax, ay] = scale(1 / m, force({ t: t, x: Y[0], y: Y[1], vx: Y[2], vy: Y[3] }))
    return [Y[2], Y[3], ax, ay]
  }
  return function step(s, dt) {
    const [x, y, vx, vy] = rk4System(F, s.t, [s.x, s.y, s.vx, s.vy], dt)
    return { t: s.t + dt, x: x, y: y, vx: vx, vy: vy }
  }
}` }],
    explain: [
      { code: 'function rk4Motion(force, m) {', meaning: 'A fourth-order stepper for any force rule and mass.' },
      { code: '  const F = (t, Y) => {', meaning: 'The system\'s right-hand side: how fast each of the four numbers changes.' },
      { code: '    const [ax, ay] = scale(1 / m, force({ t: t, x: Y[0], y: Y[1], vx: Y[2], vy: Y[3] }))', meaning: 'Unpack the list into a state so the force rule can read it, and divide by m.' },
      { code: '    return [Y[2], Y[3], ax, ay]', meaning: 'Positions change at the velocity; velocities change at the acceleration.' },
      { code: '  return function step(s, dt) {', meaning: 'A stepper, ready for simulate.' },
      { code: '    const [x, y, vx, vy] = rk4System(F, s.t, [s.x, s.y, s.vx, s.vy], dt)', meaning: 'One RK4 step of the four-number system.' },
      { code: '    return { t: s.t + dt, x: x, y: y, vx: vx, vy: vy }', meaning: 'Back into a state.' },
    ],
    tryIt: ['rk4Motion(s => [4, 0], 2)(body(0, 0, 0, 0), 1)', 'simulate(body(1, 0, 0, 1), 2 * Math.PI / 200, 200, rk4Motion(s => scale(-1 / Math.hypot(s.x, s.y) ** 3, [s.x, s.y]), 1)).at(-1)', 'simulate(body(1, 0, 0, 1), 2 * Math.PI / 200, 200, secondLaw(s => scale(-1 / Math.hypot(s.x, s.y) ** 3, [s.x, s.y]), 1)).at(-1)'],
    checks: [
      { call: 'rk4Motion(s => [4, 0], 2)(body(0, 0, 0, 0), 1)', expect: { t: 1, x: 1, y: 0, vx: 2, vy: 0 }, tolerance: 1e-12, message: 'Constant acceleration 2 for 1 s: RK4 is exact here, x = ½at² = 1 and v = 2.' },
      { call: 'simulate(body(1, 0, 0, 0), 0.05, 400, rk4Motion(s => [-s.x, -s.y], 1)).at(-1).x', expect: Math.cos(20), tolerance: 1e-5, message: 'A spring from x = 1 should follow x = cos t closely.' },
    ],
    quiz: [
      { q: 'Why turn the motion into four first-order equations?', options: ['rk4System solves first-order systems, and x″ = F/m becomes one with v as an extra unknown', 'RK4 needs exactly four equations', 'To make it faster', 'Because there are four forces'], answer: 0, why: 'Any second-order equation becomes a first-order system by tracking the velocity too.' },
      { q: 'Halving dt in RK4 cuts the error by about…', options: ['16 times', '2 times', '4 times', '1000 times'], answer: 0, why: 'Fourth order: (½)⁴ = 1/16.' },
    ],
  },
  {
    id: 'gr-ph-orbit', module: SYSTEMS_ODE, title: 'Physics: orbits and Kepler\'s laws', minutes: 20,
    objective: 'Simulate a planet under inverse-square gravity, and check Kepler\'s second and third laws from the data.',
    why: { title: 'Newton\'s greatest result', story: 'Kepler found three rules in Tycho Brahe\'s observations of Mars: orbits are ellipses, a planet sweeps equal areas in equal times, and the square of the period grows as the cube of the orbit\'s size. Newton showed all three follow from one force, gravity falling off as 1/r². Your simulation can show it too.' },
    math: [
      'Gravity towards a star at the origin: $\\mathbf F = -\\dfrac{GMm}{r^3}(x, y)$, strength $GMm/r^2$.',
      '**Second law**: the force points at the star, so it cannot turn the planet about the star. The **angular momentum** $L = x v_y - y v_x$ (per unit mass) stays constant, and $L/2$ is the rate the radius sweeps area: equal areas in equal times.',
      '**Third law**: for an orbit of semi-major axis a, the period is $T = 2\\pi\\sqrt{a^3/GM}$. Starting at distance r with speed v, energy fixes $a = 1/(2/r - v^2/GM)$. Measure T with period and compare.',
    ],
    notation: [{ tex: t`T^2 = \frac{4\pi^2}{GM}\,a^3`, say: 'Kepler\'s third law: period squared is proportional to the size cubed.' }],
    predict: { question: 'Start at (1, 0) with speed 1.2 sideways, GM = 1. Is the orbit a circle? What is its period?', answer: 'No: faster than circular speed 1, so it is an ellipse with a = 1/(2 − 1.44) ≈ 1.79, and T = 2π a^1.5 ≈ 15.0.' },
    code: [{ append: `function gravityOf(GM) {
  return s => {
    const r = Math.hypot(s.x, s.y)
    return scale(-GM / (r * r * r), [s.x, s.y])
  }
}

function angularMomentum(s) {
  return s.x * s.vy - s.y * s.vx
}` }],
    explain: [
      { code: 'function gravityOf(GM) {', meaning: 'The force on a unit mass from a star of strength GM at the origin.' },
      { code: '  return s => {', meaning: 'A force rule, ready for secondLaw, cromer or rk4Motion.' },
      { code: '    const r = Math.hypot(s.x, s.y)', meaning: 'The distance to the star.' },
      { code: '    return scale(-GM / (r * r * r), [s.x, s.y])', meaning: 'Towards the star, with strength GM/r²: the position vector has length r, so divide by r³.' },
      { code: 'function angularMomentum(s) {', meaning: 'Angular momentum per unit mass about the star.' },
      { code: '  return s.x * s.vy - s.y * s.vx', meaning: 'The 2D cross product of position and velocity: twice the rate of sweeping area.' },
    ],
    picture: `const ov = { xmin: -3.8, xmax: 1.8, ymin: -1.75, ymax: 1.75, width: canvas.width, height: canvas.height }
const states = simulate(body(1, 0, 0, 1.2), 0.02, 750, rk4Motion(gravityOf(1), 1))
animate(75, (ctx, i) => {
  const s = states[i * 10]
  drawGraph(ctx, ov, [])
  drawSeries(ctx, ov, states.map(p => [p.x, p.y]), colors.grid)
  ctx.strokeStyle = colors.curves[3]
  line(ctx, toScreenX(0, ov), toScreenY(0, ov), toScreenX(s.x, ov), toScreenY(s.y, ov))
  dot(ctx, toScreenX(0, ov), toScreenY(0, ov), colors.curves[4])
  dot(ctx, toScreenX(s.x, ov), toScreenY(s.y, ov), colors.curves[0])
})`,
    tryIt: ['period(simulate(body(1, 0, 0, 1.2), 0.01, 4000, rk4Motion(gravityOf(1), 1)), "y")', '2 * Math.PI * Math.pow(1 / (2 - 1.44), 1.5)', 'simulate(body(1, 0, 0, 1.2), 0.01, 1000, rk4Motion(gravityOf(1), 1)).map(angularMomentum).filter((L, i) => i % 250 === 0)'],
    checks: [
      { call: 'gravityOf(1)(body(2, 0, 0, 0))', expect: [-0.25, 0], tolerance: 1e-12, message: 'At distance 2 the pull is GM/r² = 1/4, towards the star.' },
      { call: 'angularMomentum(body(1, 0, 0, 1.2))', expect: 1.2, tolerance: 1e-12, message: 'L = x·vy − y·vx.' },
      { call: 'angularMomentum(simulate(body(1, 0, 0, 1.2), 0.01, 1000, rk4Motion(gravityOf(1), 1)).at(-1))', expect: 1.2, tolerance: 1e-6, message: 'Kepler\'s second law: the angular momentum stays the same all the way round.' },
      { call: 'period(simulate(body(1, 0, 0, 1.2), 0.01, 4000, rk4Motion(gravityOf(1), 1)), "y")', expect: 2 * Math.PI * Math.pow(1 / (2 - 1.44), 1.5), tolerance: 1e-4, message: 'Kepler\'s third law: T = 2π√(a³/GM).' },
    ],
    quiz: [
      { q: 'Where in its orbit does a planet move fastest?', options: ['Closest to the star', 'Furthest from the star', 'Everywhere the same', 'Halfway'], answer: 0, why: 'L = r·v_perpendicular is constant, so small r means big speed.' },
      { q: 'A planet\'s orbit is 4 times bigger (a) than Earth\'s. Its year lasts…', options: ['8 Earth years', '4', '16', '2'], answer: 0, why: 'T ∝ a^(3/2): 4^1.5 = 8.' },
    ],
  },
]

export const capstonePhysics = [
  {
    id: 'gr-ph-string', module: CAPSTONE, title: 'Physics: a plucked string is a sum of modes', minutes: 20,
    objective: 'Build the motion of a plucked guitar string from its Fourier modes, each vibrating at its own frequency.',
    why: { title: 'Why a guitar sounds like a guitar', story: 'A string fixed at both ends can only vibrate in shapes that fit: half a sine wave, a whole one, one and a half… These are its modes, and the n-th vibrates n times as fast as the first. Pluck the string and its triangle shape is a Fourier sum of modes; each then swings at its own rate. The mix of modes is the instrument\'s tone.' },
    math: [
      'A string of length π fixed at both ends obeys the wave equation $u_{tt} = c^2 u_{xx}$. Each mode $\\sin(nx)\\cos(nct)$ solves it, and fits the fixed ends because $\\sin(0) = \\sin(n\\pi) = 0$.',
      'Any starting shape is a Fourier sine series $u(x, 0) = \\sum b_n \\sin(nx)$, and then $u(x, t) = \\sum b_n\\sin(nx)\\cos(nct)$.',
      'Plucked in the middle to height h: $b_n = \\dfrac{8h}{\\pi^2n^2}\\sin\\dfrac{n\\pi}{2}$. Only odd modes appear (the pluck is symmetric), and they fade as $1/n^2$, which gives the soft, rounded tone of a middle pluck. Mode n sounds n times the fundamental frequency: the harmonics.',
    ],
    notation: [{ tex: t`u(x, t) = \sum_{n=1}^{N} b_n \sin(nx)\cos(nct)`, say: 'A vibrating string: each mode keeps its shape and swings at its own frequency.' }],
    predict: { question: 'With only the first mode, b = [1] and c = 1, what is the middle of the string doing at t = 0 and t = π?', answer: 'At t = 0 it is at the top (u = 1); at t = π it is at the bottom (u = −1): half a period later.' },
    code: [{ append: `function stringWave(b, c) {
  return (x, t) => b.reduce((total, bn, i) => total + bn * Math.sin((i + 1) * x) * Math.cos((i + 1) * c * t), 0)
}

function pluck(h, n) {
  const b = []
  for (let k = 1; k <= n; k = k + 1) b.push(8 * h / (Math.PI * Math.PI * k * k) * Math.sin(k * Math.PI / 2))
  return b
}` }],
    explain: [
      { code: 'function stringWave(b, c) {', meaning: 'The string\'s height as a function of position x and time t, from its mode sizes b (b[0] is mode 1) and wave speed c.' },
      { code: '  return (x, t) => b.reduce((total, bn, i) => total + bn * Math.sin((i + 1) * x) * Math.cos((i + 1) * c * t), 0)', meaning: 'Add every mode: its shape sin(nx), swinging as cos(nct), scaled by its size.' },
      { code: 'function pluck(h, n) {', meaning: 'The first n mode sizes of a string plucked in the middle to height h.' },
      { code: '  const b = []', meaning: 'The list of sizes.' },
      { code: '  for (let k = 1; k <= n; k = k + 1) b.push(8 * h / (Math.PI * Math.PI * k * k) * Math.sin(k * Math.PI / 2))', meaning: 'The Fourier sine coefficient of the triangle shape: 0 for even k, alternating in sign for odd k, shrinking as 1/k².' },
      { code: '  return b', meaning: 'Ready for stringWave.' },
    ],
    picture: `const u = stringWave(pluck(1, 40), 1)
const sv = { xmin: -0.3, xmax: Math.PI + 0.3, ymin: -1.3, ymax: 1.3, width: canvas.width, height: canvas.height }
animate(80, (ctx, i) => {
  const time = i * 2 * Math.PI / 80
  drawGraph(ctx, sv, [x => (x >= 0 && x <= Math.PI ? u(x, time) : NaN)])
})`,
    tryIt: ['stringWave([1], 1)(Math.PI / 2, 0)', 'pluck(1, 5)', 'stringWave(pluck(1, 60), 1)(Math.PI / 2, 0)', 'stringWave(pluck(1, 60), 1)(Math.PI / 2, Math.PI)'],
    checks: [
      { call: 'stringWave([1], 1)(Math.PI / 2, Math.PI)', expect: -1, tolerance: 1e-12, message: 'The first mode at t = π has swung to the bottom.' },
      { call: 'stringWave([0, 1], 1)(Math.PI / 4, 0)', expect: 1, tolerance: 1e-12, message: 'b[1] is mode 2: sin(2x), at its peak at x = π/4.' },
      { call: 'pluck(1, 3)', expect: [8 / (Math.PI * Math.PI), 0, -8 / (9 * Math.PI * Math.PI)], tolerance: 1e-12, message: 'b_k = 8h/(π²k²) sin(kπ/2): even modes are 0.' },
      { call: 'stringWave(pluck(1, 60), 1)(Math.PI / 2, 0)', expect: 1, tolerance: 1e-2, message: 'Enough modes rebuild the pluck: height 1 in the middle at t = 0.' },
    ],
    quiz: [
      { q: 'Why does a middle pluck have no even modes?', options: ['Even modes have a node (zero) at the middle, where the pluck is largest', 'Even modes are too fast', 'Strings cannot vibrate in even modes', 'Because h is 1'], answer: 0, why: 'sin(nπ/2) = 0 for even n: those shapes do not move the middle at all.' },
      { q: 'The second mode vibrates how fast compared with the first?', options: ['Twice as fast: an octave higher', 'Half as fast', 'The same', 'Four times'], answer: 0, why: 'cos(2ct) has half the period of cos(ct).' },
    ],
  },
]
