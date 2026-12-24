// Second-order equations and systems, in ode.js: RK4 on vectors, the spring as a system, the characteristic
// equation, resonance, phase portraits, classifying equilibria with trace and determinant (Part 4), and
// predator–prey. Part 6 ends here. Each step adds 3–15 lines.
const t = String.raw
const M = 'Second-order equations and systems'

const PHASE = `const box = { xmin: -4, xmax: 4, ymin: -2.5, ymax: 2.5, width: view.width, height: view.height }
drawGraph(ctx, box, [])`

export const systemsOde = [
  {
    id: 'gr-rk4-system', module: M, title: 'RK4 for systems: the state is a vector', minutes: 14,
    objective: 'Run RK4 on a list of unknowns at once, using the vector tools from Part 4.',
    why: { title: 'Many things changing together', story: 'A planet has a position and a velocity; an ecosystem has rabbits and foxes; a circuit has a charge and a current. Each changes at a rate that depends on all of them. Write them as one vector Y and the law as Y′ = F(t, Y): the same RK4 works, with add and scale in place of + and ×.' },
    math: [
      'A **system** $\\mathbf Y\' = \\mathbf F(t, \\mathbf Y)$, with $\\mathbf Y = (y_1, \\dots, y_n)$. Example: $x\' = v$, $v\' = -x$ is $\\mathbf F(t, [x, v]) = [v, -x]$.',
      'RK4 is the same four slopes, each now a vector: $\\mathbf k_2 = \\mathbf F(t + \\tfrac h2, \\mathbf Y + \\tfrac h2\\mathbf k_1)$, and so on.',
      'Since the step function has the same shape (f, x, y, h), your solveODE runs it unchanged, with a vector for y.',
    ],
    notation: [{ tex: t`\mathbf Y' = \mathbf F(t, \mathbf Y), \qquad \mathbf Y(t_0) = \mathbf Y_0`, say: 'A system of first-order equations with a starting state.' }],
    predict: { question: 'x′ = v, v′ = −x from (x, v) = (1, 0). Where at t = π?', answer: 'x = cos t, v = −sin t: (−1, 0). Half a turn round the circle.' },
    code: [{ append: `function rk4System(F, t, Y, h) {
  const k1 = F(t, Y)
  const k2 = F(t + h / 2, add(Y, scale(h / 2, k1)))
  const k3 = F(t + h / 2, add(Y, scale(h / 2, k2)))
  const k4 = F(t + h, add(Y, scale(h, k3)))
  return add(Y, scale(h / 6, add(add(k1, scale(2, k2)), add(scale(2, k3), k4))))
}` }],
    explain: [
      { code: 'function rk4System(F, t, Y, h) {', meaning: 'One RK4 step for a vector state Y. Same arguments as rk4Step, so solveODE can run it.' },
      { code: '  const k1 = F(t, Y)', meaning: 'The rate of change of every unknown, now: a vector.' },
      { code: '  const k2 = F(t + h / 2, add(Y, scale(h / 2, k1)))', meaning: 'The rates at the middle, reached with k1: Y + (h/2)k1, with Part 4\'s vector add and scale.' },
      { code: '  const k3 = F(t + h / 2, add(Y, scale(h / 2, k2)))', meaning: 'The middle again, reached with k2.' },
      { code: '  const k4 = F(t + h, add(Y, scale(h, k3)))', meaning: 'The end, reached with k3.' },
      { code: '  return add(Y, scale(h / 6, add(add(k1, scale(2, k2)), add(scale(2, k3), k4))))', meaning: 'Y + (h/6)(k1 + 2k2 + 2k3 + k4), written with vector operations.' },
    ],
    tryIt: ['solveODE(rk4System, (t, [x, v]) => [v, -x], 0, [1, 0], Math.PI, 100).at(-1)', 'solveODE(rk4System, (t, [x, v]) => [v, -x], 0, [1, 0], 2 * Math.PI, 100).at(-1)', 'solveODE(rk4System, (t, [y]) => [y], 0, [1], 1, 10).at(-1)', 'solveODE(rk4Step, (t, y) => y, 0, 1, 1, 10).at(-1)'],
    checks: [
      { call: 'solveODE(rk4System, (t, [x, v]) => [v, -x], 0, [1, 0], Math.PI, 100).at(-1)[1]', expect: [-1, 0], tolerance: 1e-7, message: 'x = cos t, v = −sin t: at π, (−1, 0).' },
      { call: 'solveODE(rk4System, (t, [y]) => [y], 0, [1], 1, 10).at(-1)[1][0]', expect: solveODEExpect(), tolerance: 1e-12, message: 'With one unknown it must agree with rk4Step exactly.' },
    ],
    quiz: [
      { q: 'Why could solveODE run rk4System without any change?', options: ['It only passes y to the step function and stores what comes back; it never adds or multiplies y itself', 'JavaScript adds arrays', 'It was rewritten', 'It cannot'], answer: 0, why: 'A good interface: solveODE does not care what y is.' },
    ],
    recall: [
      { q: 'What does rk4Step(f, x, y, h) compute?', a: 'y + (h/6)(k1 + 2k2 + 2k3 + k4) from the slopes at the start, the middle twice, and the end.' },
      { q: 'What do add(u, v) and scale(c, v) do?', a: 'Add vectors entry by entry; multiply every entry by c.' },
      { q: 'What does det A = λ₁λ₂ and trace A = λ₁ + λ₂ tell you?', a: 'The product and sum of the eigenvalues, without finding them.' },
      { q: 'What did equilibria(g) do for y′ = g(y)?', a: 'Found the zeros of g, stable when g′ < 0.' },
    ],
  },
  {
    id: 'gr-spring', module: M, title: 'The spring: a second-order equation', minutes: 14,
    objective: 'Turn my″ + cy′ + ky = 0 into a system of two first-order equations and solve it.',
    why: { title: 'Everything vibrates', story: 'Hooke found in 1660 that a spring pulls back in proportion to its stretch; Newton said force is mass times acceleration. Together: my″ = −ky − cy′, with c the friction. The same equation describes a car\'s suspension, a guitar string, a building in an earthquake and an electrical circuit with a coil and a capacitor.' },
    math: [
      'A second-order equation $y\'\' = g(t, y, y\')$ becomes a system by naming the velocity: $v = y\'$. Then $y\' = v$ and $v\' = g(t, y, v)$.',
      'For the spring: $\\mathbf F(t, [y, v]) = [v,\\ -(cv + ky)/m]$.',
      'With c = 0 it oscillates for ever with period $2\\pi\\sqrt{m/k}$; with friction the swings die away.',
    ],
    notation: [{ tex: t`my'' + cy' + ky = 0 \iff \begin{cases} y' = v \\ v' = -(cv + ky)/m \end{cases}`, say: 'The damped spring as a first-order system.' }],
    predict: { question: 'm = 1, k = 4, c = 0, pulled to y = 1 and let go. Period?', answer: '2π√(1/4) = π. y = cos 2t.' },
    code: [{ append: `function spring(m, c, k) {
  return (t, [y, v]) => [v, -(c * v + k * y) / m]
}` }],
    explain: [
      { code: 'function spring(m, c, k) {', meaning: 'The right-hand side F of the spring system, for mass m, friction c and stiffness k.' },
      { code: '  return (t, [y, v]) => [v, -(c * v + k * y) / m]', meaning: 'Position changes at the velocity; velocity changes at the acceleration, force over mass. [y, v] unpacks the state.' },
    ],
    picture: `const box = { xmin: -1, xmax: 15, ymin: -1.25, ymax: 1.25, width: view.width, height: view.height }
drawGraph(ctx, box, [])
for (const [c, i] of [[0, 0], [0.5, 1], [4, 3]]) {
  const points = solveODE(rk4System, spring(1, c, 4), 0, [1, 0], 15, 600)
  drawPath(ctx, box, points.map(([t, [y]]) => [t, y]), colors.curves[i])
}`,
    tryIt: ['solveODE(rk4System, spring(1, 0, 4), 0, [1, 0], Math.PI, 200).at(-1)', 'solveODE(rk4System, spring(1, 0.5, 4), 0, [1, 0], 10, 400).at(-1)', 'solveODE(rk4System, spring(1, 4, 4), 0, [1, 0], 10, 400).at(-1)', 'solveODE(rk4System, spring(4, 0, 1), 0, [1, 0], 4 * Math.PI, 400).at(-1)'],
    checks: [
      { call: 'solveODE(rk4System, spring(1, 0, 4), 0, [1, 0], Math.PI, 200).at(-1)[1]', expect: [1, 0], tolerance: 1e-6, message: 'With m = 1, k = 4, c = 0 the period is π: back to the start.' },
      { call: 'spring(2, 3, 4)(0, [1, 1])', expect: [1, -3.5], tolerance: 1e-12, message: 'v′ = −(cv + ky)/m = −(3 + 4)/2.' },
    ],
    quiz: [
      { q: 'In the picture, the curve with c = 4 never swings past 0. Why?', options: ['So much friction that it creeps back without overshooting', 'It is undamped', 'k is too small', 'RK4 failed'], answer: 0, why: 'Overdamped or critically damped: the next step tells them apart.' },
      { q: 'spring(4, 0, 1): heavier mass, softer spring. Period?', options: ['2π√(4/1) = 4π', 'π', '2π', '4'], answer: 0, why: 'Heavy and soft is slow.' },
    ],
  },
  {
    id: 'gr-characteristic-ode', module: M, title: 'The characteristic equation', minutes: 15,
    objective: 'Solve my″ + cy′ + ky = 0 exactly by trying y = e^(rt), and name the three kinds of damping.',
    why: { title: 'Guess an exponential', story: 'Euler noticed in 1743 that differentiating e^(rt) just multiplies it by r. So y = e^(rt) turns my″ + cy′ + ky = 0 into the plain quadratic mr² + cr + k = 0. Its two roots give all the solutions. When the roots are complex, Euler\'s own formula e^(iθ) = cos θ + i sin θ turns them into oscillations.' },
    math: [
      'Try $y = e^{rt}$: $(mr^2 + cr + k)e^{rt} = 0$, so r solves the **characteristic equation** $mr^2 + cr + k = 0$.',
      'Discriminant $c^2 - 4mk$. **> 0, overdamped**: two negative real roots, $y = Ae^{r_1t} + Be^{r_2t}$. **= 0, critically damped**: $y = (A + Bt)e^{rt}$, the fastest return without overshoot. **< 0, underdamped**: $r = \\alpha \\pm i\\omega$, $y = e^{\\alpha t}(A\\cos\\omega t + B\\sin\\omega t)$.',
      'Here $\\alpha = -c/2m$ sets the decay and $\\omega = \\sqrt{4mk - c^2}/2m$ the frequency of the swings.',
    ],
    notation: [{ tex: t`mr^2 + cr + k = 0, \qquad r = \frac{-c \pm \sqrt{c^2 - 4mk}}{2m}`, say: 'The characteristic equation and its roots.' }],
    predict: { question: 'm = 1, c = 0.5, k = 4. Which kind? Decay rate and frequency?', answer: '0.25 − 16 < 0: underdamped. α = −0.25, ω = √15.75/2 ≈ 1.98.' },
    code: [{ append: `function charRoots(m, c, k) {
  const disc = c * c - 4 * m * k
  const re = -c / (2 * m)
  if (Math.abs(disc) < 1e-12) return { kind: 'critically damped', roots: [re, re] }
  if (disc > 0) return { kind: 'overdamped', roots: [re - Math.sqrt(disc) / (2 * m), re + Math.sqrt(disc) / (2 * m)] }
  return { kind: c === 0 ? 'undamped' : 'underdamped', re: re, im: Math.sqrt(-disc) / (2 * m) }
}` }],
    explain: [
      { code: 'function charRoots(m, c, k) {', meaning: 'The roots of mr² + cr + k = 0, and the kind of motion they mean.' },
      { code: '  const disc = c * c - 4 * m * k', meaning: 'The discriminant decides everything.' },
      { code: '  const re = -c / (2 * m)', meaning: 'The real part of the roots (their average): the decay rate.' },
      { code: "  if (Math.abs(disc) < 1e-12) return { kind: 'critically damped', roots: [re, re] }", meaning: 'A double root: the dividing line between swinging and creeping.' },
      { code: "  if (disc > 0) return { kind: 'overdamped', roots: [re - Math.sqrt(disc) / (2 * m), re + Math.sqrt(disc) / (2 * m)] }", meaning: 'Two real roots, both negative: two decaying exponentials, no swinging.' },
      { code: "  return { kind: c === 0 ? 'undamped' : 'underdamped', re: re, im: Math.sqrt(-disc) / (2 * m) }", meaning: 'Complex roots α ± iω: give α (re) and ω (im). With no friction, α = 0 and it swings for ever.' },
    ],
    tryIt: ['charRoots(1, 0.5, 4)', 'charRoots(1, 4, 4)', 'charRoots(1, 5, 4)', 'charRoots(1, 0, 4)', 'solveODE(rk4System, spring(1, 0.5, 4), 0, [1, 0], 3, 300).at(-1)[1][0]', 'Math.exp(-0.25 * 3) * (Math.cos(1.984313483298443 * 3) + 0.25 / 1.984313483298443 * Math.sin(1.984313483298443 * 3))'],
    checks: [
      { call: 'charRoots(1, 4, 4).kind', expect: 'critically damped', message: 'c² = 16 = 4mk.' },
      { call: 'charRoots(1, 5, 4).roots', expect: [-4, -1], tolerance: 1e-12, message: 'r² + 5r + 4 = (r + 4)(r + 1).' },
      { call: 'charRoots(1, 0.5, 4).im', expect: Math.sqrt(15.75) / 2, tolerance: 1e-12, message: 'ω = √(4mk − c²)/2m.' },
    ],
    quiz: [
      { q: 'The last two try-its agree. What is the second one?', options: ['The exact underdamped solution e^(αt)(cos ωt + (−α/ω) sin ωt), chosen so y(0) = 1, y′(0) = 0', 'Another RK4 run', 'An approximation', 'Euler'], answer: 0, why: 'A = 1 from y(0) = 1; B = −α/ω from y′(0) = αA + ωB = 0.' },
      { q: 'A car\'s shock absorbers are designed close to critical damping. Why?', options: ['It settles fastest without bouncing', 'It is cheapest', 'It bounces more', 'No reason'], answer: 0, why: 'Underdamped bounces; overdamped is sluggish.' },
    ],
  },
  {
    id: 'gr-resonance', module: M, title: 'Forced vibrations and resonance', minutes: 14,
    objective: 'Push the spring with a periodic force and find how the response depends on the forcing frequency.',
    why: { title: 'Pushing a swing', story: 'Push a swing at just the right rhythm and small pushes build a big motion. Push at the wrong rhythm and nothing much happens. Soldiers break step on bridges for this reason, and in 1940 wind set the Tacoma Narrows bridge twisting until it fell. The amplitude formula shows exactly when this happens.' },
    math: [
      'Forced spring: $my\'\' + cy\' + ky = \\cos\\omega t$. After the start-up dies away, y settles into a steady swing at the forcing frequency ω.',
      'Its amplitude is $A(\\omega) = \\frac{1}{\\sqrt{(k - m\\omega^2)^2 + (c\\omega)^2}}$ (try $y = a\\cos\\omega t + b\\sin\\omega t$ and solve for a and b).',
      'When ω is near the natural frequency $\\omega_0 = \\sqrt{k/m}$ the first term nearly vanishes and A is about $1/(c\\omega_0)$: huge when friction is small. That is **resonance**.',
    ],
    notation: [{ tex: t`A(\omega) = \frac{1}{\sqrt{(k - m\omega^2)^2 + c^2\omega^2}}`, say: 'The steady-state amplitude.' }],
    predict: { question: 'm = 1, k = 4, c = 0.2. Amplitude when ω = 2? When ω = 0?', answer: 'ω = 2: 1/√(0 + 0.16) = 2.5. ω = 0: 1/4 = 0.25. Ten times more at resonance.' },
    code: [{ append: `function amplitude(m, c, k, w) {
  return 1 / Math.sqrt((k - m * w * w) ** 2 + (c * w) ** 2)
}` }],
    explain: [
      { code: 'function amplitude(m, c, k, w) {', meaning: 'How big the steady swing is when the spring is pushed by cos(wt).' },
      { code: '  return 1 / Math.sqrt((k - m * w * w) ** 2 + (c * w) ** 2)', meaning: 'Stiffness against inertia (k − mω²), combined with friction (cω) at right angles, like the sides of a right triangle.' },
    ],
    picture: `const box = { xmin: -0.3, xmax: 4.5, ymin: -0.3, ymax: 2.7, width: view.width, height: view.height }
drawGraph(ctx, box, [])
for (const [c, i] of [[0.2, 0], [0.5, 1], [1, 2], [2, 3]]) plotFunction(ctx, box, w => amplitude(1, c, 4, w), colors.curves[i])`,
    tryIt: ['amplitude(1, 0.2, 4, 2)', 'amplitude(1, 0.2, 4, 0)', 'amplitude(1, 0.2, 4, 4)', 'Math.max(...solveODE(rk4System, (t, [y, v]) => [v, Math.cos(2 * t) - 0.2 * v - 4 * y], 0, [0, 0], 80, 4000).slice(3000).map(([t, [y]]) => y))'],
    checks: [
      { call: 'amplitude(1, 0.2, 4, 2)', expect: 2.5, tolerance: 1e-12, message: 'At ω = 2, k − mω² = 0: A = 1/(cω) = 2.5.' },
      { call: 'amplitude(1, 0.2, 4, 0)', expect: 0.25, tolerance: 1e-12, message: 'A steady push of 1 stretches the spring by 1/k.' },
    ],
    quiz: [
      { q: 'The last try-it runs the forced spring with RK4 and reads its biggest late swing. What should it be close to?', options: ['2.5, the formula\'s amplitude', '0.25', '1', '0'], answer: 0, why: 'Two independent methods agree.' },
      { q: 'In the picture, what happens to the peak as friction c grows?', options: ['It gets lower and wider', 'It gets taller', 'It moves to ω = 0 only', 'Nothing'], answer: 0, why: 'Damping is how engineers tame resonance.' },
    ],
  },
  {
    id: 'gr-phase-portrait', module: M, title: 'Phase portraits', minutes: 14,
    objective: 'Draw a two-variable system x′ = f(x, y), y′ = g(x, y) as a field with its trajectories, time hidden.',
    why: { title: 'The shape of all motions', story: 'Plot a spring\'s velocity against its position and time disappears: an undamped spring traces a closed loop, a damped one spirals into the centre. Poincaré realised in the 1880s that this picture, the phase portrait, shows every possible motion at once. It is how physicists first saw chaos.' },
    math: [
      'For an **autonomous** system $(x, y)\' = \\mathbf F(x, y)$, each point of the plane has one velocity. Trajectories follow the field; they never cross, since the future from a point is fixed.',
      'The spring in the (y, v) plane: $\\mathbf F = (v, -(cv + ky)/m)$. c = 0 gives ellipses (energy is conserved), c > 0 spirals in.',
      'Points where $\\mathbf F = \\mathbf 0$ are **equilibria**: trajectories there stay for ever.',
    ],
    notation: [{ tex: t`\begin{pmatrix} x \\ y \end{pmatrix}' = \mathbf F(x, y)`, say: 'An autonomous system in the plane.' }],
    predict: { question: 'Phase portrait of x′ = −y, y′ = x?', answer: 'Circles round the origin, anticlockwise: x = cos t, y = sin t.' },
    code: [{ append: `function trajectory(F, start, T, n = 400) {
  return solveODE(rk4System, (t, Y) => F(...Y), 0, start, T, n).map(([t, Y]) => Y)
}` }],
    explain: [
      { code: 'function trajectory(F, start, T, n = 400) {', meaning: 'The path in the plane traced from start for time T, for the autonomous system F(x, y) → [x′, y′].' },
      { code: '  return solveODE(rk4System, (t, Y) => F(...Y), 0, start, T, n).map(([t, Y]) => Y)', meaning: 'Solve with vector RK4 (F ignores t), then keep only the states: time is hidden in a phase portrait.' },
    ],
    picture: `${PHASE}
const F = (y, v) => [v, -(0.4 * v + 2 * y)]
drawField(ctx, box, F, colors.grid || colors.ink)
for (const start of [[3, 0], [-3, 1], [0, 2.4], [1, -2.4]]) drawPath(ctx, box, trajectory(F, start, 15, 600), colors.curves[1])`,
    tryIt: ['trajectory((x, y) => [-y, x], [1, 0], Math.PI).at(-1)', 'trajectory((y, v) => [v, -4 * y], [1, 0], Math.PI / 2).at(-1)', 'trajectory((y, v) => [v, -(0.4 * v + 2 * y)], [3, 0], 30).at(-1)'],
    checks: [
      { call: 'trajectory((x, y) => [-y, x], [1, 0], Math.PI).at(-1)', expect: [-1, 0], tolerance: 1e-7, message: 'Half a circle from (1, 0).' },
      { call: 'trajectory((x, y) => [x, y], [1, 1], 1, 50).length', expect: 51, message: 'Return the start and every step.' },
    ],
    quiz: [
      { q: 'Why can two trajectories of an autonomous system never cross?', options: ['At the crossing point the velocity would have to be two things at once', 'They can', 'Because of RK4', 'Only for linear systems'], answer: 0, why: 'One point, one velocity, one future.' },
      { q: 'In the picture (a damped spring), what does the inward spiral mean physically?', options: ['Each swing is smaller: friction removes energy', 'The spring stiffens', 'Time runs backwards', 'Nothing'], answer: 0, why: 'All trajectories end at the equilibrium (0, 0): at rest.' },
    ],
  },
  {
    id: 'gr-classify-equilibrium', module: M, title: 'Classifying equilibria with eigenvalues', minutes: 15,
    objective: 'Decide the shape of a linear system Y′ = AY near its equilibrium from the trace and determinant of A.',
    why: { title: 'Part 4 pays off', story: 'For Y′ = AY, try Y = e^(λt)v: you need Av = λv. The eigenvalues of A are the growth rates, and the eigenvectors are the straight-line paths. So the portrait\'s whole shape, saddle, node or spiral, is decided by two eigenvalues, and those by the trace and determinant you met in Part 4.' },
    math: [
      'With trace T = λ₁ + λ₂ and determinant D = λ₁λ₂, the eigenvalues solve $\\lambda^2 - T\\lambda + D = 0$.',
      '**D < 0**: real, opposite signs: a **saddle**. **T² − 4D ≥ 0, D > 0**: real, same sign: a **node**, stable if T < 0. **T² − 4D < 0**: complex $\\alpha \\pm i\\omega$ with α = T/2: a **spiral**, stable if T < 0, and a **centre** (closed loops) if T = 0.',
      'The damped spring has $A = \\begin{pmatrix}0 & 1\\\\ -k/m & -c/m\\end{pmatrix}$: T = −c/m, D = k/m. Underdamped is a stable spiral, overdamped a stable node.',
    ],
    notation: [{ tex: t`\lambda^2 - (\operatorname{tr}A)\lambda + \det A = 0`, say: 'The eigenvalues from the trace and determinant.' }],
    predict: { question: 'A = [[0, 1], [−2, −0.4]] (the picture before). Classify.', answer: 'T = −0.4, D = 2, T² − 4D < 0: a stable spiral.' },
    code: [{ append: `function classifyLinear(A) {
  const T = A[0][0] + A[1][1]
  const D = det2(A)
  if (D < 0) return 'saddle'
  if (T * T - 4 * D < 0) return Math.abs(T) < 1e-6 ? 'centre' : T < 0 ? 'stable spiral' : 'unstable spiral'
  return T < 0 ? 'stable node' : 'unstable node'
}` }],
    explain: [
      { code: 'function classifyLinear(A) {', meaning: 'The shape of the phase portrait of Y′ = AY near the origin.' },
      { code: '  const T = A[0][0] + A[1][1]', meaning: 'The trace: the sum of the eigenvalues.' },
      { code: '  const D = det2(A)', meaning: 'The determinant: their product.' },
      { code: "  if (D < 0) return 'saddle'", meaning: 'A negative product: one eigenvalue pulls in, the other pushes out.' },
      { code: "  if (T * T - 4 * D < 0) return Math.abs(T) < 1e-6 ? 'centre' : T < 0 ? 'stable spiral' : 'unstable spiral'", meaning: 'Complex eigenvalues: the paths turn. The real part T/2 decides in, out, or neither (10⁻⁶ allows for estimated matrices).' },
      { code: "  return T < 0 ? 'stable node' : 'unstable node'", meaning: 'Real eigenvalues of one sign: straight in or straight out. (D = 0 lands here too; it is a borderline case.)' },
    ],
    picture: `${PHASE}
const A = [[1, 1], [4, -2]]
const F = (x, y) => matVec(A, [x, y])
drawField(ctx, box, F, colors.grid || colors.ink)
for (const start of [[-3, 2.4], [3, -2.4], [-0.2, 2.4], [0.2, -2.4], [3.8, 0.5], [-3.8, -0.5]]) drawPath(ctx, box, trajectory(F, start, 3, 300), colors.curves[1])
for (const v of eigenvectorsFor(A, 2).concat(eigenvectorsFor(A, -3))) drawArrow(ctx, box, [0, 0], scale(2 / norm(v), v), colors.curves[3])`,
    tryIt: ["classifyLinear([[0, 1], [-2, -0.4]])", "classifyLinear([[1, 1], [4, -2]])", 'eigenvalues([[1, 1], [4, -2]])', "classifyLinear([[0, 1], [-4, 0]])", "classifyLinear([[-3, 0], [0, -1]])", "classifyLinear([[0, 1], [-4, -5]])"],
    checks: [
      { call: "classifyLinear([[1, 1], [4, -2]])", expect: 'saddle', message: 'D = −6 < 0: a saddle.' },
      { call: "classifyLinear([[0, 1], [-2, -0.4]])", expect: 'stable spiral', message: 'The underdamped spring: T < 0, complex eigenvalues.' },
      { call: "classifyLinear([[0, 1], [-4, 0]])", expect: 'centre', message: 'The undamped spring: T = 0, closed loops.' },
      { call: "classifyLinear([[0, 1], [-4, -5]])", expect: 'stable node', message: 'The overdamped spring.' },
    ],
    quiz: [
      { q: 'In the picture (a saddle), what are the two arrows?', options: ['The eigenvectors: paths along them stay straight, one shrinking (λ = −3), one growing (λ = 2)', 'Random directions', 'The axes', 'The gradient'], answer: 0, why: 'Every other path bends from near the incoming line out along the outgoing one.' },
      { q: 'The spring\'s A has T = −c/m. What does that say about friction?', options: ['Any friction (c > 0) makes the equilibrium stable', 'Friction causes instability', 'No effect', 'Only large c helps'], answer: 0, why: 'Negative trace: the eigenvalues have negative real part.' },
    ],
  },
  {
    id: 'gr-predator-prey', module: M, title: 'Predators and prey', minutes: 15,
    objective: 'Study a nonlinear system by finding its equilibria and classifying each with the Jacobian.',
    why: { title: 'Lynx and hares', story: 'The Hudson\'s Bay Company\'s fur records showed lynx and hare numbers rising and falling in ten-year cycles. Lotka (1925) and Volterra (1926) explained it: hares multiply, lynx eat them and multiply, the hares crash, the lynx starve, and round again. Near each equilibrium a nonlinear system looks like its linearization: the Jacobian, classified by the last step.' },
    math: [
      '**Lotka–Volterra**: $x\' = ax - bxy$ (prey grow, and are eaten), $y\' = -cy + dxy$ (predators die off, and grow by eating).',
      'Equilibria: (0, 0), and $(c/d,\\ a/b)$ where both rates vanish.',
      'Near an equilibrium p, $\\mathbf F(\\mathbf p + \\mathbf d) \\approx J(\\mathbf p)\\,\\mathbf d$: classify J. At (0, 0), J = diag(a, −c): a saddle. At (c/d, a/b) the trace is 0: a centre for the linearization, and for this system the orbits really are closed loops.',
    ],
    notation: [{ tex: t`x' = ax - bxy, \qquad y' = -cy + dxy`, say: 'The Lotka–Volterra equations.' }],
    predict: { question: 'a = 1, b = 0.5, c = 0.75, d = 0.25. Where is the coexistence equilibrium?', answer: '(c/d, a/b) = (3, 2).' },
    code: [{ append: `function linearize(F, p) {
  return jacobian(([x, y]) => F(x, y), p)
}` }],
    explain: [
      { code: 'function linearize(F, p) {', meaning: 'The matrix of the linear system that F looks like near the point p.' },
      { code: '  return jacobian(([x, y]) => F(x, y), p)', meaning: 'Its Jacobian there (from the optimization module). If p is an equilibrium, F(p + d) ≈ J d.' },
    ],
    picture: `const box = { xmin: -0.5, xmax: 8.5, ymin: -0.3, ymax: 5.325, width: view.width, height: view.height }
drawGraph(ctx, box, [])
const F = (x, y) => [x - 0.5 * x * y, -0.75 * y + 0.25 * x * y]
drawField(ctx, box, F, colors.grid || colors.ink)
for (const x0 of [1.5, 2, 2.5]) drawPath(ctx, box, trajectory(F, [x0, 2], 12, 800), colors.curves[1])
dot(ctx, toScreenX(3, box), toScreenY(2, box), colors.curves[3])`,
    tryIt: ['linearize((x, y) => [x - 0.5 * x * y, -0.75 * y + 0.25 * x * y], [3, 2])', "classifyLinear(linearize((x, y) => [x - 0.5 * x * y, -0.75 * y + 0.25 * x * y], [3, 2]))", "classifyLinear(linearize((x, y) => [x - 0.5 * x * y, -0.75 * y + 0.25 * x * y], [0, 0]))", 'newtonSystem(([x, y]) => [x - 0.5 * x * y, -0.75 * y + 0.25 * x * y], [2.5, 1.5])', "classifyLinear(linearize((x, y) => [y, -Math.sin(x) - 0.3 * y], [0, 0]))", "classifyLinear(linearize((x, y) => [y, -Math.sin(x) - 0.3 * y], [Math.PI, 0]))"],
    checks: [
      { call: "classifyLinear(linearize((x, y) => [x - 0.5 * x * y, -0.75 * y + 0.25 * x * y], [0, 0]))", expect: 'saddle', message: 'At (0, 0): prey grow, predators die: a saddle.' },
      { call: "classifyLinear(linearize((x, y) => [x - 0.5 * x * y, -0.75 * y + 0.25 * x * y], [3, 2]))", expect: 'centre', message: 'At (3, 2) the Jacobian has trace 0 and D > 0: a centre.' },
    ],
    quiz: [
      { q: 'The last two try-its classify a damped pendulum at the bottom (0, 0) and at the top (π, 0). What do you expect?', options: ['Bottom: stable spiral; top: saddle (balanced upside down, it falls off)', 'Both stable', 'Both saddles', 'Bottom saddle, top spiral'], answer: 0, why: 'At the top, sin x ≈ −(x − π): gravity pushes away.' },
      { q: 'In the picture, the loops round (3, 2) are closed. What does that mean for the animals?', options: ['The numbers cycle for ever: prey peak, then predators, then prey again', 'Both die out', 'They settle at (3, 2)', 'Predators win'], answer: 0, why: 'A centre: neither spiralling in nor out.' },
    ],
    explainBack: { prompt: 'Explain how the module analyses a system of differential equations, from solving it to classifying its equilibria.', model: 'Several unknowns that change together form a vector Y with Y′ = F(t, Y); a second-order equation like the spring my″ + cy′ + ky = 0 becomes one by naming the velocity v = y′. RK4 works unchanged with vector add and scale, so solveODE runs it. For the linear spring, trying e^(rt) gives the characteristic equation mr² + cr + k = 0; its discriminant separates overdamped, critically damped and underdamped motion. A periodic push gives a steady swing with amplitude 1/√((k − mω²)² + (cω)²), large near ω = √(k/m): resonance. A phase portrait draws the field and the trajectories with time hidden; they never cross. For Y′ = AY the shape is set by A\'s eigenvalues, found from the trace and determinant: D < 0 saddle, complex eigenvalues spiral (centre if T = 0), real ones of one sign a node; T < 0 means stable. A nonlinear system near an equilibrium looks like its Jacobian there, so the same test classifies it, as for predators and prey and for the pendulum.' },
  },
]

function solveODEExpect() {
  let y = 1
  const h = 0.1
  for (let i = 0; i < 10; i = i + 1) {
    const k1 = y, k2 = y + h * k1 / 2, k3 = y + h * k2 / 2, k4 = y + h * k3
    y = y + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
  }
  return y
}
