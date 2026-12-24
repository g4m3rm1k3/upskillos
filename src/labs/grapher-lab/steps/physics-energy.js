// Phase P, part 3: woven into Modules 13–17. The kinematics equations derived by integrating, work
// and energy, escape speed as an improper integral, speed and centripetal acceleration on a path,
// a bouncing ball as a geometric series, and the pendulum, whose period formula is a Taylor
// approximation.
const t = String.raw

const INTEGRALS = 'Antiderivatives: integrating exactly'
const APPLICATIONS = 'Improper integrals and applications'
const CURVE_CALCULUS = 'Calculus on parametric and polar curves'
const SEQUENCES = 'Sequences and series'
const TAYLOR = 'Power series and Taylor polynomials'

export const integralsPhysics = [
  {
    id: 'gr-ph-suvat', module: INTEGRALS, title: 'Physics: deriving the equations of motion', minutes: 18,
    objective: 'Integrate a constant acceleration twice to derive v = u + at and s = ut + ½at², instead of memorising them.',
    why: { title: 'Formulas you can rebuild', story: 'School physics hands over the "suvat" equations to learn by heart. They are two integrals. Acceleration is the rate of change of velocity, so velocity is the antiderivative of acceleration; and position is the antiderivative of velocity. The constants of integration are the starting velocity and starting position.' },
    math: [
      'Constant acceleration a: $v(t) = \\int a\\,dt = at + C$. At t = 0 the velocity is the starting velocity u, so C = u: $v = u + at$.',
      'Then $s(t) = \\int (u + at)\\,dt = ut + \\tfrac12 a t^2 + C$, and at t = 0 the position is the start $s_0$, so $s = s_0 + ut + \\tfrac12at^2$.',
      'Your integrate works with letters, so kinematics("a", "u", "h") derives the general formulas (h for the starting height: the calculator\'s names are letters only); with numbers it gives one particular throw.',
    ],
    notation: [{ tex: t`v = u + at, \qquad s = s_0 + ut + \tfrac12 a t^2`, say: 'Two of the equations of motion, each an antiderivative of the one before.' }],
    predict: { question: 'a = −9.8, thrown up at 20 m/s from the ground. Where is it at t = 2?', answer: 's = 20 × 2 − 4.9 × 4 = 20.4 m.' },
    code: [{ append: `function kinematics(a, u, s0) {
  const v = integrate(a, 't') + ' + ' + u
  const s = integrate(v, 't') + ' + ' + s0
  return { a: a, v: v, s: s }
}` }],
    explain: [
      { code: 'function kinematics(a, u, s0) {', meaning: 'a is the acceleration as text; u and s0 are the starting velocity and position (numbers or letters).' },
      { code: '  const v = integrate(a, \'t\') + \' + \' + u', meaning: 'Velocity: the antiderivative of a, plus the constant fixed by the start, u.' },
      { code: '  const s = integrate(v, \'t\') + \' + \' + s0', meaning: 'Position: the antiderivative of v, plus the starting position.' },
      { code: '  return { a: a, v: v, s: s }', meaning: 'All three, as formulas in t.' },
    ],
    tryIt: ['kinematics("a", "u", "h")', 'kinematics("-9.8", 20, 0)', 'calculate(kinematics("-9.8", 20, 0).s, { t: 2 })'],
    checks: [
      { call: 'calculate(kinematics("-9.8", 20, 0).v, { t: 1 })', expect: 10.2, tolerance: 1e-9, message: 'v should be the antiderivative of a plus u: 20 − 9.8t.' },
      { call: 'calculate(kinematics("-9.8", 20, 0).s, { t: 2 })', expect: 20.4, tolerance: 1e-9, message: 's should be the antiderivative of v plus s0.' },
      { call: 'calculate(kinematics("a", "u", "h").s, { a: 2, u: 3, h: 1, t: 4 })', expect: 29, tolerance: 1e-9, message: 'With letters: s = h + ut + ½at² = 1 + 12 + 16.' },
    ],
    quiz: [
      { q: 'Where does the "+ u" in v = u + at come from?', options: ['The constant of integration, fixed by the velocity at t = 0', 'Newton\'s first law', 'Differentiating', 'It is a guess'], answer: 0, why: 'Every antiderivative has a + C; the starting condition decides it.' },
      { q: 'If the acceleration were a = 6t, the velocity from rest would be…', options: ['3t²', '6', '6t²', 't³'], answer: 0, why: 'The antiderivative of 6t is 3t², and u = 0.' },
    ],
  },
  {
    id: 'gr-ph-no-time', module: INTEGRALS, title: 'Physics: the equation without time', minutes: 14,
    objective: 'Eliminate t from the two equations of motion to get v² = u² + 2as, and use it.',
    why: { title: 'When you do not know how long it took', story: 'A car brakes to a stop in 40 m. How fast was it going? Nobody timed it. Combine the two equations so that t disappears, and the speed comes straight from the distance.' },
    math: [
      'From $v = u + at$, $t = (v - u)/a$. Put that into $s = ut + \\tfrac12at^2$ (taking $s_0 = 0$): $s = u\\dfrac{v-u}{a} + \\dfrac{(v-u)^2}{2a}$.',
      'Multiply by 2a: $2as = 2uv - 2u^2 + v^2 - 2uv + u^2 = v^2 - u^2$. So $v^2 = u^2 + 2as$.',
      'The car: stopping means v = 0, so $0 = u^2 + 2as$. With braking a = −8 m/s² and s = 40 m, $u^2 = 640$ and $u \\approx 25.3$ m/s, about 91 km/h. Later (Module 14) this equation turns out to be energy conservation in disguise.',
    ],
    notation: [{ tex: t`v^2 = u^2 + 2as`, say: 'Speed after a distance s, with no time in sight.' }],
    predict: { question: 'Dropped from rest, how fast is a stone going after falling 20 m (g = 9.8)?', answer: 'v² = 0 + 2 × 9.8 × 20 = 392, so v ≈ 19.8 m/s.' },
    code: [{ append: `function finalSpeed(u, a, s) {
  return Math.sqrt(u * u + 2 * a * s)
}` }],
    explain: [
      { code: 'function finalSpeed(u, a, s) {', meaning: 'The speed after covering a distance s with constant acceleration a, starting at speed u.' },
      { code: '  return Math.sqrt(u * u + 2 * a * s)', meaning: 'v² = u² + 2as, then the square root. If u² + 2as is negative the body never gets that far, and the answer is NaN.' },
    ],
    tryIt: ['finalSpeed(0, 9.8, 20)', 'finalSpeed(25.3, -8, 40)', 'finalSpeed(10, -10, 6)'],
    checks: [
      { call: 'finalSpeed(0, 9.8, 20)', expect: Math.sqrt(392), tolerance: 1e-9, message: 'From rest: v = √(2as).' },
      { call: 'finalSpeed(3, 2, 4)', expect: 5, tolerance: 1e-9, message: 'v² = 9 + 16 = 25.' },
      { call: 'finalSpeed(10, -10, 6)', expect: NaN, message: 'Thrown up at 10 m/s it only rises 5 m, so 6 m is never reached: the square root of a negative number is NaN.' },
    ],
    quiz: [
      { q: 'A car doubles its speed. How much longer is its braking distance?', options: ['4 times', '2 times', 'the same', '√2 times'], answer: 0, why: '0 = u² + 2as gives s = u²/(2|a|): distance grows with u².' },
      { q: 'Which quantity does v² = u² + 2as not need?', options: ['time', 'acceleration', 'distance', 'starting speed'], answer: 0, why: 't was eliminated.' },
    ],
  },
]

export const applicationsPhysics = [
  {
    id: 'gr-ph-work', module: APPLICATIONS, title: 'Physics: work is an integral, and becomes energy', minutes: 18,
    objective: 'Find the work a varying force does as an integral, and see it turn into kinetic energy.',
    why: { title: 'Force times distance, when the force changes', story: 'Pushing with a steady force F through a distance d does work Fd. A spring pushes harder the more it is stretched, so its force changes along the way. Cut the stretch into tiny pieces, each with a nearly steady force, and add F·dx up: an integral. The work done on a body is exactly the kinetic energy it gains.' },
    math: [
      'Work by a force F(x) from x = a to x = b: $W = \\int_a^b F(x)\\,dx$.',
      'A spring pulls with $F = kx$ when stretched x (Hooke\'s law). Stretching it from 0 to x takes $\\int_0^x ks\\,ds = \\tfrac12 kx^2$: the energy stored in the spring.',
      'Newton\'s law $F = m\\,dv/dt$ and the chain rule $\\dfrac{dv}{dt} = v\\dfrac{dv}{dx}$ give $\\int F\\,dx = \\int mv\\,dv = \\tfrac12mv^2 - \\tfrac12mu^2$. Work done = change in **kinetic energy** $\\tfrac12mv^2$. With constant F = ma, this is $v^2 = u^2 + 2as$ multiplied by m/2.',
    ],
    notation: [{ tex: t`W = \int_a^b F(x)\,dx = \Delta\left(\tfrac12 m v^2\right)`, say: 'Work is the area under the force graph, and it equals the gain in kinetic energy.' }],
    predict: { question: 'A spring with k = 50 N/m is stretched 0.2 m. How much work does that take?', answer: '½ × 50 × 0.04 = 1 J.' },
    code: [{ append: `function work(F, a, b) {
  return simpson(F, a, b, 200)
}

function kinetic(m, v) {
  return m * v * v / 2
}` }],
    explain: [
      { code: 'function work(F, a, b) {', meaning: 'F is the force as a function of position; the body moves from a to b.' },
      { code: '  return simpson(F, a, b, 200)', meaning: 'The area under the force graph: force × distance, added up over tiny pieces.' },
      { code: 'function kinetic(m, v) {', meaning: 'The energy of a mass m moving at speed v.' },
      { code: '  return m * v * v / 2', meaning: '½mv².' },
    ],
    tryIt: ['work(x => 50 * x, 0, 0.2)', 'work(x => 3, 0, 10)', 'kinetic(2, finalSpeed(0, 3 / 2, 10))'],
    checks: [
      { call: 'work(x => 3, 0, 10)', expect: 30, tolerance: 1e-9, message: 'A steady 3 N through 10 m: 30 J.' },
      { call: 'work(x => 50 * x, 0, 0.2)', expect: 1, tolerance: 1e-9, message: 'Spring work: ½kx² = 1 J.' },
      { call: 'kinetic(2, 3)', expect: 9, message: '½ × 2 × 3² = 9 J.' },
      { call: 'kinetic(2, finalSpeed(0, 3 / 2, 10))', expect: 30, tolerance: 1e-9, message: 'A 3 N force on 2 kg through 10 m gives it 30 J: the work done.' },
    ],
    quiz: [
      { q: 'A force does 50 J of work on a 4 kg body at rest. Its speed is…', options: ['5 m/s', '12.5 m/s', '25 m/s', '√50 m/s'], answer: 0, why: '½ × 4 × v² = 50, v² = 25.' },
      { q: 'On a graph of force against position, work is…', options: ['the area under it', 'its slope', 'its highest value', 'its length'], answer: 0, why: 'W = ∫F dx.' },
    ],
  },
  {
    id: 'gr-ph-escape', module: APPLICATIONS, title: 'Physics: escape speed, an improper integral', minutes: 18,
    objective: 'Work out the work needed to escape a planet\'s gravity completely, and the launch speed that supplies it.',
    why: { title: 'Infinitely far, finite work', story: 'Gravity gets weaker with distance, as 1/r², but never reaches zero. To escape for ever you must climb all the way to infinity. Surprisingly, that takes only a finite amount of work, because the integral of 1/r² to infinity converges. Give a rocket that much kinetic energy and it never comes back.' },
    math: [
      'Gravity on 1 kg at distance r from the planet\'s centre is $GM/r^2$. The work to lift it from the surface (r = R) to infinity is $\\int_R^\\infty \\dfrac{GM}{r^2}\\,dr = \\dfrac{GM}{R}$.',
      'Numbers like $R = 6.4 \\times 10^6$ m are awkward for a numerical integral. Physicists measure distance in planet radii: with $r = Ru$, the work is $\\dfrac{GM}{R}\\int_1^\\infty \\dfrac{du}{u^2}$, and that integral is 1.',
      'Kinetic energy ½v² must equal that work: $v_{\\text{esc}} = \\sqrt{2GM/R}$. For Earth ($GM = 3.986 \\times 10^{14}$, $R = 6.371 \\times 10^6$) that is about **11.2 km/s**.',
    ],
    notation: [{ tex: t`v_{\text{esc}} = \sqrt{\frac{2GM}{R}}`, say: 'Escape speed: enough kinetic energy to pay for the climb to infinity.' }],
    predict: { question: 'A planet has the same mass as Earth but half the radius. Is its escape speed bigger or smaller, and by how much?', answer: 'Bigger, by √2: about 15.8 km/s.' },
    code: [{ append: `function escapeSpeed(GM, R) {
  const climb = GM / R * toInfinity(u => 1 / (u * u), 1)
  return Math.sqrt(2 * climb)
}` }],
    explain: [
      { code: 'function escapeSpeed(GM, R) {', meaning: 'GM describes the planet\'s gravity; R is its radius.' },
      { code: '  const climb = GM / R * toInfinity(u => 1 / (u * u), 1)', meaning: 'The work per kilogram to reach infinity, with distance measured in planet radii, so the integral runs from 1 to ∞.' },
      { code: '  return Math.sqrt(2 * climb)', meaning: 'The speed whose kinetic energy ½v² pays for it.' },
    ],
    tryIt: ['escapeSpeed(3.986e14, 6.371e6)', 'escapeSpeed(4.905e12, 1.737e6)', 'toInfinity(u => 1 / (u * u), 1)'],
    checks: [
      { call: 'escapeSpeed(3.986e14, 6.371e6)', expect: Math.sqrt(2 * 3.986e14 / 6.371e6), tolerance: 1e-5, message: 'Earth: about 11 186 m/s.' },
      { call: 'escapeSpeed(2, 1)', expect: 2, tolerance: 1e-5, message: 'With GM = 2 and R = 1: √(2 × 2 / 1) = 2.' },
    ],
    quiz: [
      { q: 'Why is the work to reach infinity finite?', options: ['∫ 1/r² from R to ∞ converges', 'Gravity stops at some distance', 'Rockets get lighter', 'It is not finite'], answer: 0, why: 'The area under 1/r² out to infinity is 1/R.' },
      { q: 'Escape speed does not depend on…', options: ['the mass of the rocket', 'the planet\'s mass', 'the planet\'s radius', 'G'], answer: 0, why: 'Both the work and the kinetic energy are proportional to the rocket\'s mass, which cancels.' },
    ],
  },
]

export const curveCalculusPhysics = [
  {
    id: 'gr-ph-path-speed', module: CURVE_CALCULUS, title: 'Physics: speed along a path, and distance travelled', minutes: 14,
    objective: 'Find a body\'s speed on a parametric path, and the distance it travels as an arc length.',
    why: { title: 'The speedometer on a curved road', story: 'On a curved path the body moves across and up at once. Its speed is the length of the velocity vector, by Pythagoras. Adding speed × time along the way gives the distance travelled, which is exactly the arc length of the path.' },
    math: [
      'The velocity on a path (x(t), y(t)) is $(x\'(t), y\'(t))$. The speed is its length: $|v| = \\sqrt{x\'(t)^2 + y\'(t)^2}$.',
      'The distance travelled from $t_0$ to $t_1$ is $\\int_{t_0}^{t_1} |v|\\,dt$: the arc length, which parametricLength already works out.',
      'Going round a circle of radius r at angular speed ω, the speed is $r\\omega$ at every moment, and one turn covers $2\\pi r$.',
    ],
    notation: [{ tex: t`|v| = \sqrt{\left(\tfrac{dx}{dt}\right)^2 + \left(\tfrac{dy}{dt}\right)^2}`, say: 'Speed is the length of the velocity vector.' }],
    predict: { question: 'A body goes round a circle of radius 3 at ω = 2. What is its speed, and how far does it go in one turn?', answer: 'Speed rω = 6. One turn is 2π × 3 ≈ 18.85.' },
    code: [{ append: `function pathSpeed(fx, fy, t) {
  return Math.sqrt(derivative(fx, t) ** 2 + derivative(fy, t) ** 2)
}` }],
    explain: [
      { code: 'function pathSpeed(fx, fy, t) {', meaning: 'The speed at time t of a body on the path (fx(t), fy(t)).' },
      { code: '  return Math.sqrt(derivative(fx, t) ** 2 + derivative(fy, t) ** 2)', meaning: 'The across and up velocities are the derivatives; the speed is the length of that vector.' },
    ],
    tryIt: ['pathSpeed(...circling(3, 2), 0.7)', 'parametricLength(...circling(3, 2), 0, Math.PI)', 'pathSpeed(...launch(20, 45, 9.8), 0)'],
    checks: [
      { call: 'pathSpeed(...circling(3, 2), 0.7)', expect: 6, tolerance: 1e-6, message: 'On a circle the speed is rω = 6 at every moment.' },
      { call: 'pathSpeed(t => 3 * t, t => 4 * t, 5)', expect: 5, tolerance: 1e-6, message: 'Velocity (3, 4) has length 5.' },
      { call: 'pathSpeed(...launch(20, 45, 9.8), 0)', expect: 20, tolerance: 1e-6, message: 'At launch the speed is the launch speed.' },
    ],
    quiz: [
      { q: 'On a throw, where is the speed smallest?', options: ['At the top, where only vx is left', 'At launch', 'At landing', 'It is the same everywhere'], answer: 0, why: 'vx never changes; |vy| is smallest (0) at the top.' },
      { q: 'Distance travelled along a path is…', options: ['the integral of the speed', 'the integral of the velocity', 'the straight-line distance', 'the speed times the period'], answer: 0, why: 'Speed is never negative, so its integral adds every bit of motion: the arc length.' },
    ],
  },
  {
    id: 'gr-ph-centripetal', module: CURVE_CALCULUS, title: 'Physics: centripetal acceleration, derived', minutes: 16,
    objective: 'Differentiate circular motion twice and find that the acceleration points to the centre with size v²/r.',
    why: { title: 'Steady speed, but accelerating', story: 'A car going round a roundabout at a steady 30 km/h is accelerating, because its direction keeps changing, and velocity includes direction. The second derivative of the position says how much, and in which direction: towards the centre. That inward pull must come from a force: friction on the tyres, tension in a string, gravity for the Moon.' },
    math: [
      'For $x = r\\cos\\omega t$, $y = r\\sin\\omega t$: differentiating twice, $x\'\' = -r\\omega^2\\cos\\omega t$ and $y\'\' = -r\\omega^2\\sin\\omega t$.',
      'So the acceleration is $-\\omega^2$ times the position: it points back at the centre, with size $r\\omega^2$.',
      'Since $v = r\\omega$, the size is $r\\omega^2 = \\dfrac{v^2}{r}$. A car at 15 m/s on a 50 m roundabout needs $225/50 = 4.5$ m/s² of sideways grip.',
    ],
    notation: [{ tex: t`a = \frac{v^2}{r} = r\omega^2`, say: 'Centripetal acceleration: speed squared over radius, pointing to the centre.' }],
    predict: { question: 'r = 2, ω = 3. How big is the acceleration, and which way does it point when the body is at (2, 0)?', answer: 'rω² = 18, pointing left, towards the centre: (−18, 0).' },
    code: [{ append: `function acceleration(fx, fy, t) {
  return [secondDerivative(fx, t), secondDerivative(fy, t)]
}` }],
    explain: [
      { code: 'function acceleration(fx, fy, t) {', meaning: 'The acceleration vector at time t on the path (fx(t), fy(t)).' },
      { code: '  return [secondDerivative(fx, t), secondDerivative(fy, t)]', meaning: 'Each part of the position, differentiated twice.' },
    ],
    tryIt: ['acceleration(...circling(2, 3), 0)', 'acceleration(...launch(20, 30, 9.8), 1)', 'Math.hypot(...acceleration(...circling(2, 3), 0.4))'],
    checks: [
      { call: 'acceleration(...circling(2, 3), 0)', expect: [-18, 0], tolerance: 1e-5, message: 'At (2, 0) the acceleration should point at the centre with size rω² = 18.' },
      { call: 'acceleration(...launch(20, 30, 9.8), 1)', expect: [0, -9.8], tolerance: 1e-5, message: 'A throw accelerates straight down at g.' },
    ],
    quiz: [
      { q: 'Going round the same circle twice as fast needs how much more inward force?', options: ['4 times', '2 times', 'the same', 'half'], answer: 0, why: 'a = v²/r: doubling v quadruples a.' },
      { q: 'A ball on a string goes round in a circle and the string breaks. The ball…', options: ['flies off along the tangent', 'flies straight out from the centre', 'keeps circling', 'falls to the centre'], answer: 0, why: 'With no inward force it keeps its velocity, which points along the circle at that moment.' },
    ],
  },
]

export const sequencesPhysics = [
  {
    id: 'gr-ph-bounce', module: SEQUENCES, title: 'Physics: a bouncing ball is a geometric series', minutes: 16,
    objective: 'Add up the times of infinitely many bounces and find that the ball stops after a finite time.',
    why: { title: 'Infinitely many bounces, a few seconds', story: 'A ball dropped on a hard floor bounces lower each time. Each bounce keeps a fraction e of its speed (the coefficient of restitution, about 0.8 for a good ball). There are infinitely many bounces, yet the ball visibly stops. The times form a geometric series, and it converges.' },
    math: [
      'Dropped from height h, the first fall takes $t_0 = \\sqrt{2h/g}$. Each bounce leaves with speed e times the arrival speed, so it is up and down in e times the time of the one before, twice over (up and down).',
      'Total time: $t_0 + 2t_0e + 2t_0e^2 + \\cdots = t_0 + \\dfrac{2t_0e}{1 - e}$, a geometric series with first term $2t_0e$ and ratio e.',
      'For h = 5 m, e = 0.8, g = 9.8: $t_0 \\approx 1.01$ s and the total is about **9.1 s**. The same sum is Zeno\'s paradox of Achilles and the tortoise, settled by a convergent series.',
    ],
    notation: [{ tex: t`T = t_0 + \frac{2t_0 e}{1 - e}`, say: 'The first fall, plus all the bounces after it.' }],
    predict: { question: 'With e = 0.5, how does the total time compare with the first fall?', answer: 'T = t₀ + 2t₀(0.5)/0.5 = 3t₀.' },
    code: [{ append: `function bounceTime(h, e, g) {
  const first = Math.sqrt(2 * h / g)
  return first + geometricSum(2 * first * e, e)
}` }],
    explain: [
      { code: 'function bounceTime(h, e, g) {', meaning: 'Dropped from h, keeping a fraction e of its speed at each bounce.' },
      { code: '  const first = Math.sqrt(2 * h / g)', meaning: 'The first fall: h = ½gt², so t = √(2h/g).' },
      { code: '  return first + geometricSum(2 * first * e, e)', meaning: 'Then the bounces: first term 2·first·e (up and down), each later one e times the one before.' },
    ],
    tryIt: ['bounceTime(5, 0.8, 9.8)', 'bounceTime(5, 0.5, 9.8) / Math.sqrt(2 * 5 / 9.8)', 'partialSums(n => 2 * 0.8 ** n, 10)'],
    checks: [
      { call: 'bounceTime(4.9, 0.5, 9.8)', expect: 3, tolerance: 1e-9, message: 'From 4.9 m the first fall takes 1 s; with e = 0.5 the total is 3t₀.' },
      { call: 'bounceTime(5, 0.8, 9.8)', expect: Math.sqrt(10 / 9.8) * 9, tolerance: 1e-9, message: 'The bounces add 2t₀e/(1 − e) = 8t₀.' },
      { call: 'bounceTime(5, 0, 9.8)', expect: Math.sqrt(10 / 9.8), tolerance: 1e-9, message: 'A ball that does not bounce (e = 0) only falls once.' },
    ],
    quiz: [
      { q: 'Why does the ball stop in finite time despite infinitely many bounces?', options: ['The bounce times form a convergent geometric series', 'Air stops it', 'The floor absorbs it', 'It does not stop'], answer: 0, why: 'Ratio e < 1, so the sum of the times is finite.' },
      { q: 'What happens to the total time as e gets close to 1?', options: ['It grows without limit', 'It approaches 2t₀', 'It approaches t₀', 'It stays the same'], answer: 0, why: '2t₀e/(1 − e) blows up as e → 1: a perfect ball bounces for ever.' },
    ],
  },
]

export const taylorPhysics = [
  {
    id: 'gr-ph-pendulum', module: TAYLOR, title: 'Physics: a pendulum, simulated', minutes: 16,
    objective: 'Simulate a swinging pendulum from its equation of motion, using the same simulate loop.',
    why: { title: 'Galileo\'s clock', story: 'Galileo noticed a swinging lamp in Pisa cathedral took the same time for big and small swings, or seemed to. Pendulum clocks kept the world\'s time for 300 years on that idea. To test it, we simulate the true equation, which has a sin in it.' },
    math: [
      'A bob on a rod of length L, at angle θ from straight down. The part of gravity along its path is $-g\\sin\\theta$, and the bob moves $L\\,d\\theta$ for a turn of dθ, so $\\theta\'\' = -\\dfrac{g}{L}\\sin\\theta$.',
      'The state is the angle and the angular speed ω = θ′. Each tick: ω changes by $-\\dfrac{g}{L}\\sin\\theta\\,dt$, then θ changes by ω·dt using the **new** ω. Updating the velocity first keeps the swing from slowly growing (Module 30 explains why).',
      'simulate does not care what is in the state, so the same loop runs it.',
    ],
    notation: [{ tex: t`\theta'' = -\frac{g}{L}\sin\theta`, say: 'The pendulum equation: the angular acceleration from the part of gravity along the swing.' }],
    predict: { question: 'Released from rest at a small angle, how does θ change over time?', answer: 'It swings back and forth like a cosine: down through 0 to the other side and back.' },
    code: [{ append: `function pendulum(L, g) {
  return function swing(s, dt) {
    const omega = s.omega - (g / L) * Math.sin(s.angle) * dt
    return { t: s.t + dt, angle: s.angle + omega * dt, omega: omega }
  }
}` }],
    explain: [
      { code: 'function pendulum(L, g) {', meaning: 'A stepper for a pendulum of length L in gravity g. The state is { t, angle, omega }.' },
      { code: '  return function swing(s, dt) {', meaning: 'Same shape as every stepper: a state and dt in, the next state out.' },
      { code: '    const omega = s.omega - (g / L) * Math.sin(s.angle) * dt', meaning: 'The angular speed changes by the angular acceleration −(g/L) sin θ times dt.' },
      { code: '    return { t: s.t + dt, angle: s.angle + omega * dt, omega: omega }', meaning: 'The angle moves with the new angular speed.' },
    ],
    picture: `const L = 5, states = simulate({ t: 0, angle: 1, omega: 0 }, 0.01, 600, pendulum(L, 9.8))
animate(90, (ctx, i) => {
  const s = states[Math.floor(i * states.length / 90)]
  const bx = L * Math.sin(s.angle), by = 4 - L * Math.cos(s.angle)
  drawGrid(ctx, view)
  ctx.strokeStyle = colors.ink
  ctx.lineWidth = 2
  line(ctx, toScreenX(0, view), toScreenY(4, view), toScreenX(bx, view), toScreenY(by, view))
  dot(ctx, toScreenX(bx, view), toScreenY(by, view), colors.curves[0])
})`,
    tryIt: ['pendulum(1, 9.8)({ t: 0, angle: 0.1, omega: 0 }, 0.01)', 'simulate({ t: 0, angle: 0.1, omega: 0 }, 0.01, 50, pendulum(1, 9.8)).at(-1)'],
    checks: [
      { call: 'pendulum(1, 10)({ t: 0, angle: Math.PI / 2, omega: 0 }, 0.1)', expect: { t: 0.1, angle: Math.PI / 2 - 0.1, omega: -1 }, tolerance: 1e-9, message: 'At 90° the angular acceleration is −g/L = −10: ω becomes −1, and the angle moves by the new ω × dt.' },
      { call: 'pendulum(2, 9.8)({ t: 0, angle: 0, omega: 3 }, 0.5).angle', expect: 1.5, tolerance: 1e-9, message: 'Hanging straight down there is no sideways pull, so ω stays 3 and the angle moves 1.5.' },
    ],
    quiz: [
      { q: 'Where does a pendulum move fastest?', options: ['At the bottom of the swing', 'At either end', 'Halfway up', 'Everywhere the same'], answer: 0, why: 'All the height it lost has become speed there.' },
      { q: 'Why does the equation have sin θ rather than θ?', options: ['Only the part of gravity along the swing moves the bob, and that is g sin θ', 'To make it harder', 'Because angles are in radians', 'It does not: it is θ'], answer: 0, why: 'The rest of gravity pulls along the rod and is balanced by it.' },
    ],
  },
  {
    id: 'gr-ph-period', module: TAYLOR, title: 'Physics: the period formula is a Taylor approximation', minutes: 18,
    objective: 'Measure the pendulum\'s period, and see when the textbook formula 2π√(L/g) is right and when it fails.',
    why: { title: 'Small swings only', story: 'The textbook period of a pendulum is T = 2π√(L/g), the same for every swing. It comes from replacing sin θ by θ, the first term of its Taylor series. For small swings that is excellent; for big ones the period grows. The simulation measures the truth.' },
    math: [
      'Near 0, $\\sin\\theta = \\theta - \\dfrac{\\theta^3}{6} + \\cdots \\approx \\theta$. Then $\\theta\'\' = -\\dfrac gL\\theta$, which is solved by $\\cos(\\sqrt{g/L}\\,t)$, with period $T_0 = 2\\pi\\sqrt{L/g}$, independent of the swing\'s size.',
      'To measure a period, find the moments the angle crosses 0 going upwards (interpolating, as landing did) and take the time between two of them.',
      'Released from 0.1 rad (about 6°) the period is within 0.06% of $T_0$; the next Taylor term predicts $T \\approx T_0(1 + \\theta_0^2/16)$. From 1.5 rad (86°) it is 16% longer: Galileo\'s "same time" was only true for small swings.',
    ],
    notation: [{ tex: t`T_0 = 2\pi\sqrt{\frac{L}{g}}`, say: 'The small-swing period, from sin θ ≈ θ.' }],
    predict: { question: 'L = 1 m, g = 9.8. Predict the small-swing period. Will a 90° swing be quicker or slower?', answer: 'T₀ = 2π√(1/9.8) ≈ 2.007 s. Slower: the true restoring pull, sin θ, is weaker than θ.' },
    code: [{ append: `function period(states, key) {
  const ups = []
  for (let i = 1; i < states.length; i = i + 1) {
    const a = states[i - 1]
    const b = states[i]
    if (a[key] < 0 && b[key] >= 0) ups.push(a.t + (b.t - a.t) * (-a[key]) / (b[key] - a[key]))
  }
  return ups[1] - ups[0]
}` }],
    explain: [
      { code: 'function period(states, key) {', meaning: 'The time for one full swing, measured from the number named key.' },
      { code: '  const ups = []', meaning: 'The moments it crosses 0 going upwards.' },
      { code: '  for (let i = 1; i < states.length; i = i + 1) {', meaning: 'Look at each pair of neighbouring states.' },
      { code: '    const a = states[i - 1]', meaning: 'The earlier state.' },
      { code: '    const b = states[i]', meaning: 'The later state.' },
      { code: '    if (a[key] < 0 && b[key] >= 0) ups.push(a.t + (b.t - a.t) * (-a[key]) / (b[key] - a[key]))', meaning: 'A crossing from negative to positive: interpolate the moment it was 0, as landing does.' },
      { code: '  return ups[1] - ups[0]', meaning: 'From one upward crossing to the next is exactly one period.' },
    ],
    tryIt: ['period(simulate({ t: 0, angle: 0.1, omega: 0 }, 0.001, 6000, pendulum(1, 9.8)), "angle")', '2 * Math.PI * Math.sqrt(1 / 9.8)', 'period(simulate({ t: 0, angle: 1.5, omega: 0 }, 0.001, 8000, pendulum(1, 9.8)), "angle")', 'taylorPolynomial("sin(x)", "x", 0, 3)(0.1)'],
    checks: [
      { call: 'period([{ t: 0, y: -1 }, { t: 1, y: 1 }, { t: 2, y: -1 }, { t: 3, y: 1 }], "y")', expect: 2, tolerance: 1e-9, message: 'Upward crossings at 0.5 and 2.5: a period of 2.' },
      { call: 'period(simulate({ t: 0, angle: 0.1, omega: 0 }, 0.001, 6000, pendulum(1, 9.8)), "angle")', expect: 2 * Math.PI * Math.sqrt(1 / 9.8) * (1 + 0.01 / 16), tolerance: 1e-3, message: 'A small swing should take about 2π√(L/g) ≈ 2.007 s.' },
      { call: 'period(simulate({ t: 0, angle: 1.5, omega: 0 }, 0.001, 8000, pendulum(1, 9.8)), "angle") > 2.3', expect: true, message: 'A swing from 1.5 rad is clearly longer than 2.007 s.' },
    ],
    quiz: [
      { q: 'Which Taylor approximation gives the textbook pendulum period?', options: ['sin θ ≈ θ', 'cos θ ≈ 1', 'e^θ ≈ 1 + θ', 'tan θ ≈ 1'], answer: 0, why: 'It turns the pendulum equation into the spring equation.' },
      { q: 'A pendulum clock with a bigger swing runs…', options: ['slow', 'fast', 'on time', 'backwards'], answer: 0, why: 'Bigger swings take longer, so fewer ticks per hour.' },
    ],
  },
]
