// Improper integrals and applications. Integrals that run to infinity or through a vertical asymptote,
// then what integrals measure besides area: volumes, lengths, surface areas, averages, balance points.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Improper integrals and applications'

const TO_INFINITY_HEAD = `function toInfinity(f, a) {`

export const applications = [
  {
    id: 'gr-improper', module: M, title: 'An area that never ends', minutes: 12,
    objective: 'Define ∫ₐ^∞ f as a limit, and watch it settle or keep growing.',
    why: { title: 'Infinite length, finite area?', story: 'The region under 1/x² from 1 to infinity is infinitely long. Its area is exactly 1. The region under 1/x looks almost the same, and its area is infinite. Torricelli startled 17th-century mathematicians with a solid of infinite length but finite volume, and the difference between these two curves is the whole story.' },
    math: [
      'An **improper integral** with an infinite end is a limit: $\\int_a^\\infty f = \\lim_{b \\to \\infty} \\int_a^b f$. If the limit exists, the integral **converges**; otherwise it **diverges**.',
      'Exactly: $\\int_1^b x^{-2}dx = 1 - 1/b \\to 1$. But $\\int_1^b x^{-1}dx = \\ln b \\to \\infty$.',
      'The **p-test**: $\\int_1^\\infty x^{-p}dx$ converges exactly when p > 1, to 1/(p − 1). The curve must fall faster than 1/x.',
      'To watch the limit numerically, tabulate ∫ₐᵇ for b = 10, 100, 1000, 10000.',
    ],
    notation: [{ tex: t`\int_1^\infty \frac{dx}{x^p} = \lim_{b\to\infty} \int_1^b \frac{dx}{x^p} = \frac{1}{p-1} \quad (p > 1)`, say: 'The integral to infinity is the limit of integrals to b; for p greater than 1 it is one over p minus one.' }],
    predict: { question: 'What will the table show for 1/x² from 1, and for 1/x?', answer: '1/x²: 0.9, 0.99, 0.999, 0.9999, closing in on 1. 1/x: about 2.3, 4.6, 6.9, 9.2 (ln b), growing by the same amount every time, forever.' },
    code: [{ append: `function improperTable(f, a) {
  const table = []
  let total = 0
  let left = a
  for (const b of [10, 100, 1000, 10000]) {
    total = total + simpson(f, left, b, 1000)
    left = b
    table.push(total)
  }
  return table
}` }],
    explain: [
      { code: 'function improperTable(f, a) {', meaning: 'The area from a to b for four ever larger b, to see whether it settles.' },
      { code: '  const table = []', meaning: 'The areas found so far, one per b.' },
      { code: '  let total = 0', meaning: 'The running area from a.' },
      { code: '  let left = a', meaning: 'Where the next piece starts.' },
      { code: '  for (const b of [10, 100, 1000, 10000]) {', meaning: 'Push the right end out, ten times further each time.' },
      { code: '    total = total + simpson(f, left, b, 1000)', meaning: 'Add only the new piece, from the last end to b, with Simpson\'s rule. Each piece gets its own 1000 strips, so the steep part near a is measured finely and the long flat tail coarsely.' },
      { code: '    left = b', meaning: 'The next piece starts here.' },
      { code: '    table.push(total)', meaning: 'Record ∫ from a to b.' },
      { code: '  return table', meaning: 'Four areas, for b = 10, 100, 1000 and 10000.' },
    ],
    tryIt: ['improperTable(x => 1 / x ** 2, 1)', 'improperTable(x => 1 / x, 1)', 'improperTable(x => Math.exp(-x), 0)', 'improperTable(x => 1 / x ** 1.1, 1)'],
    checks: [
      { call: 'improperTable(x => 1 / x ** 2, 1)[3]', expect: 0.9999, tolerance: 1e-6, message: '∫₁^10000 x⁻² = 1 − 1/10000.' },
      { call: 'improperTable(x => 1 / x, 1)[1]', expect: Math.log(100), tolerance: 1e-6, message: '∫₁^100 1/x = ln 100.' },
    ],
    quiz: [
      { q: 'Does ∫₁^∞ x^(−1/2) dx converge?', options: ['No: p = 1/2 is not more than 1', 'Yes, to 2', 'Yes, to 1/2', 'Only numerically'], answer: 0, why: '∫₁ᵇ x^(−1/2) = 2√b − 2 → ∞.' },
      { q: 'Look at the table for 1/x^1.1. What does it show?', options: ['Slow growth that does settle, to 10, but far beyond b = 10000', 'Divergence', 'Exactly 10 already', 'Zero'], answer: 0, why: 'The p-test gives 1/(1.1 − 1) = 10; at b = 10000 the area is only about 6. Tables can mislead; theory decides.' },
    ],
    recall: [
      { q: 'What is a limit at infinity, from the limits module?', a: 'The value f(x) settles on as x grows without bound, like 1/x → 0. limitAtInfinity watched f at ever larger x.' },
      { q: 'What is ∫x⁻¹ dx, and why is it special?', a: 'ln|x| + C. The power rule would divide by zero there.' },
      { q: 'How does riemann(f, a, b, n, 0.5) choose its sample points?', a: 'At the middle of each strip: the midpoint rule. It never evaluates f at a or b.' },
      { q: 'What did substitution do to an integral?', a: 'Changed the variable: ∫f(g(x))g′(x)dx = ∫f(u)du. It can turn a hard integral into an easier one.' },
    ],
  },
  {
    id: 'gr-to-infinity', module: M, title: 'Squeezing infinity into [0, 1)', minutes: 15,
    objective: 'Compute ∫ₐ^∞ f by a substitution that maps [0, 1) onto [a, ∞), and detect divergence.',
    why: { title: 'Substitution as a tool for machines', story: 'Simpson can\'t take infinitely many strips. But substitution can change the interval: x = a + t/(1 − t) runs from a to infinity as t runs from 0 to 1. The integral becomes an ordinary one over [0, 1), which the midpoint rule handles without ever touching t = 1. Numerical libraries do exactly this.' },
    math: [
      'With $x = a + \\dfrac{t}{1-t}$: dx = $\\dfrac{dt}{(1-t)^2}$, and $\\int_a^\\infty f(x)\\,dx = \\int_0^1 \\dfrac{f\\!\\left(a + \\frac{t}{1-t}\\right)}{(1-t)^2}\\,dt$.',
      'For f = 1/x² and a = 1 the new integrand is exactly 1, and the answer 1 drops out.',
      'Divergence shows itself as instability. Take the midpoint sum with 2000 strips and with 8000. If the integral converges, the two agree. If it diverges, the finer sum is bigger by a noticeable amount. We return Infinity when they disagree, which means "did not settle".',
      'A slowly converging integral like x^(−1.1) also fails to settle. A machine answer of Infinity means "diverges, or too slow to tell"; the p-test decides.',
    ],
    predict: { question: 'What does the substitution turn e^(−x), from 0, into near t = 1?', answer: 'e^(−t/(1−t))/(1−t)², which goes to 0 at t = 1: the exponential decay beats the 1/(1 − t)² blow-up.' },
    code: [{ append: `${TO_INFINITY_HEAD}
  const g = t => f(a + t / (1 - t)) / (1 - t) ** 2
  const coarse = riemann(g, 0, 1, 2000, 0.5)
  const fine = riemann(g, 0, 1, 8000, 0.5)
  return Math.abs(fine - coarse) < 1e-6 * (1 + Math.abs(fine)) ? fine : Infinity
}` }],
    explain: [
      { code: 'function toInfinity(f, a) {', meaning: 'The improper integral of f from a to infinity, or Infinity if it does not settle.' },
      { code: '  const g = t => f(a + t / (1 - t)) / (1 - t) ** 2', meaning: 'The substituted integrand on [0, 1): f at the matching x, times dx/dt = 1/(1 − t)².' },
      { code: '  const coarse = riemann(g, 0, 1, 2000, 0.5)', meaning: 'Midpoint sum with 2000 strips. Midpoints never reach t = 1, where g would divide by zero.' },
      { code: '  const fine = riemann(g, 0, 1, 8000, 0.5)', meaning: 'And with 8000 strips: four times finer.' },
      { code: '  return Math.abs(fine - coarse) < 1e-6 * (1 + Math.abs(fine)) ? fine : Infinity', meaning: 'If refining changed almost nothing, the integral settled: return the fine value. Otherwise report Infinity.' },
    ],
    tryIt: ['toInfinity(x => 1 / x ** 2, 1)', 'toInfinity(x => Math.exp(-x), 0)', 'toInfinity(x => 1 / x, 1)', 'toInfinity(x => 1 / (1 + x * x), 0)', 'Math.PI / 2', 'toInfinity(x => Math.exp(-x * x), 0) ** 2 * 4'],
    checks: [
      { call: 'toInfinity(x => 1 / x ** 2, 1)', expect: 1, tolerance: 1e-6, message: '∫₁^∞ x⁻² = 1.' },
      { call: 'toInfinity(x => Math.exp(-x), 0)', expect: 1, tolerance: 1e-6, message: '∫₀^∞ e⁻ˣ = 1.' },
      { call: 'toInfinity(x => 1 / x, 1)', expect: Infinity, message: '∫₁^∞ 1/x diverges: refining must change the sum a lot.' },
    ],
    quiz: [
      { q: 'Why does the code use the midpoint rule here, not Simpson?', options: ['Simpson evaluates the end t = 1, where g divides by zero', 'Midpoint is always more accurate', 'Simpson cannot integrate on [0, 1]', 'No reason'], answer: 0, why: 'Simpson\'s first line computes f(a) + f(b).' },
      { q: 'toInfinity(x => Math.exp(-x * x), 0)² · 4 is close to which number?', options: ['π', 'e', '1', '2'], answer: 0, why: '∫₀^∞ e^(−x²) = √π/2, the Gaussian integral, though e^(−x²) has no elementary antiderivative.' },
    ],
  },
  {
    id: 'gr-singular', module: M, title: 'Vertical asymptotes inside the interval', minutes: 14,
    objective: 'Integrate up to a point where f blows up, with a second substitution, and share the settling test.',
    why: { title: 'Infinitely tall, finite area', story: '1/√x shoots to infinity at 0, yet ∫₀¹ 1/√x = 2. Again a substitution tames it: x = u² turns 1/√x dx into 2 du. Since toInfinity already contains the "refine and compare" test, we pull it out into its own function and use it twice.' },
    math: [
      'If f blows up at a, then $\\int_a^b f = \\lim_{c \\to a^+} \\int_c^b f$. Here the p-test is reversed: $\\int_0^1 x^{-p}dx$ converges exactly when p < 1.',
      'Substitute $x = a + (b - a)u^2$: dx = 2(b − a)u du, so $\\int_a^b f(x)dx = \\int_0^1 f(a + (b-a)u^2)\\,2(b-a)u\\,du$. The factor u cancels a 1/√ blow-up.',
      'Pulling shared code into one function and calling it twice is called **refactoring**: same behaviour, cleaner code.',
    ],
    predict: { question: 'Converge or diverge: ∫₀¹ 1/√x, ∫₀¹ 1/x, ∫₀¹ ln x?', answer: 'Converges to 2; diverges (p = 1); converges to −1 (ln x blows up slower than any power).' },
    code: [
      { append: `function settle(g, a, b) {
  const coarse = riemann(g, a, b, 2000, 0.5)
  const fine = riemann(g, a, b, 8000, 0.5)
  return Math.abs(fine - coarse) < 1e-6 * (1 + Math.abs(fine)) ? fine : Infinity
}

function fromSingular(f, a, b) {
  return settle(u => f(a + (b - a) * u * u) * 2 * (b - a) * u, 0, 1)
}` },
      { replace: 'toInfinity', code: `${TO_INFINITY_HEAD}
  return settle(t => f(a + t / (1 - t)) / (1 - t) ** 2, 0, 1)
}` },
    ],
    explain: [
      { code: 'function settle(g, a, b) {', meaning: 'The midpoint integral of g from a to b if it settles under refinement, else Infinity: the test from toInfinity, now on its own.' },
      { code: '  const coarse = riemann(g, a, b, 2000, 0.5)', meaning: '2000 midpoints…' },
      { code: '  const fine = riemann(g, a, b, 8000, 0.5)', meaning: '…and 8000.' },
      { code: '  return Math.abs(fine - coarse) < 1e-6 * (1 + Math.abs(fine)) ? fine : Infinity', meaning: 'Agree: the answer. Disagree: Infinity.' },
      { code: 'function fromSingular(f, a, b) {', meaning: 'The integral of f from a to b when f may blow up at a.' },
      { code: '  return settle(u => f(a + (b - a) * u * u) * 2 * (b - a) * u, 0, 1)', meaning: 'Substitute x = a + (b − a)u², dx = 2(b − a)u du, and integrate over u in [0, 1].' },
      { code: '  return settle(t => f(a + t / (1 - t)) / (1 - t) ** 2, 0, 1)', meaning: 'toInfinity now only states its substitution and hands the rest to settle.' },
    ],
    tryIt: ['fromSingular(x => 1 / Math.sqrt(x), 0, 1)', 'fromSingular(x => 1 / x, 0, 1)', 'fromSingular(Math.log, 0, 1)', 'toInfinity(x => 1 / x ** 2, 1)', 'fromSingular(x => 1 / Math.sqrt(1 - x * x), -1, 1)', '2 * fromSingular(x => 1 / Math.sqrt(1 - x * x), -1, 0)'],
    checks: [
      { call: 'fromSingular(x => 1 / Math.sqrt(x), 0, 1)', expect: 2, tolerance: 1e-6, message: '∫₀¹ x^(−1/2) = [2√x]₀¹ = 2.' },
      { call: 'fromSingular(Math.log, 0, 1)', expect: -1, tolerance: 1e-6, message: '∫₀¹ ln x = [x ln x − x]₀¹ = −1.' },
      { call: 'fromSingular(x => 1 / x, 0, 1)', expect: Infinity, message: '∫₀¹ 1/x diverges.' },
      { call: 'toInfinity(x => Math.exp(-x), 0)', expect: 1, tolerance: 1e-6, message: 'toInfinity must still work after the refactor.' },
    ],
    quiz: [
      { q: 'For which p does ∫₀¹ x^(−p) dx converge?', options: ['p < 1', 'p > 1', 'p = 1', 'every p'], answer: 0, why: 'Near 0 a gentle blow-up is fine: x^(1−p)/(1 − p) stays finite only if 1 − p > 0.' },
      { q: 'fromSingular(x => 1 / Math.sqrt(1 - x * x), -1, 1) returns Infinity, though the true answer is π. Why?', options: ['The function also blows up at x = 1, and the substitution only tames the end a. Split at 0 and use symmetry: 2 · fromSingular(…, −1, 0)', 'The integral diverges', 'arcsin is not allowed', 'settle is broken'], answer: 0, why: 'Each singular end needs its own treatment; the split version returns π.' },
    ],
  },
  {
    id: 'gr-disk-volume', module: M, title: 'Volumes by slicing: disks', minutes: 12,
    objective: 'Compute the volume of a solid of revolution by adding thin disks.',
    why: { title: 'Cavalieri\'s slices', story: 'Spin the region under a curve around the x-axis and you get a solid: a ball, a cone, a vase. Cut it into thin slices. Each slice is a disk of radius f(x) and thickness dx, with volume π f(x)² dx. Adding the slices is an integral. Archimedes found the sphere\'s volume this way, balancing slices, 1800 years before calculus.' },
    math: [
      '$V = \\pi \\int_a^b f(x)^2\\,dx$: the **disk method**.',
      'A ball of radius r: f(x) = √(r² − x²), so $V = \\pi\\int_{-r}^{r} (r^2 - x^2)\\,dx = \\tfrac43 \\pi r^3$.',
      'A cone of height h and base radius r: f(x) = r x / h on [0, h], V = π r² h / 3: one third of the cylinder.',
    ],
    notation: [{ tex: t`V = \pi \int_a^b f(x)^2\,dx`, say: 'The volume is pi times the integral of f squared.' }],
    predict: { question: 'What is the volume when y = √x on [0, 4] is spun around the x-axis?', answer: 'π ∫₀⁴ x dx = 8π.' },
    code: [{ append: `function volumeOfRevolution(f, a, b) {
  return Math.PI * simpson(x => f(x) ** 2, a, b, 1000)
}` }],
    explain: [
      { code: 'function volumeOfRevolution(f, a, b) {', meaning: 'The volume swept out when the region under f on [a, b] turns around the x-axis.' },
      { code: '  return Math.PI * simpson(x => f(x) ** 2, a, b, 1000)', meaning: 'Add disks of area π f(x)²: Simpson on f², times π.' },
    ],
    picture: `drawGraph(ctx, view, [])
const f = x => Math.sqrt(16 - x * x)
plotFunction(ctx, view, f, colors.curves[0])
plotFunction(ctx, view, x => -f(x), colors.curves[0])
ctx.strokeStyle = colors.curves[1]
for (let x = -3.75; x < 4; x = x + 0.5) {
  ctx.beginPath()
  ctx.moveTo(toScreenX(x, view), toScreenY(f(x), view))
  ctx.lineTo(toScreenX(x, view), toScreenY(-f(x), view))
  ctx.stroke()
}`,
    tryIt: ['volumeOfRevolution(x => Math.sqrt(1 - x * x), -1, 1)', '4 / 3 * Math.PI', 'volumeOfRevolution(Math.sqrt, 0, 4)', 'volumeOfRevolution(x => 2 * x / 3, 0, 3)', 'toInfinity(x => Math.PI / x ** 2, 1)'],
    checks: [
      { call: 'volumeOfRevolution(x => Math.sqrt(1 - x * x), -1, 1)', expect: 4 / 3 * Math.PI, tolerance: 1e-9, message: 'The unit ball has volume 4π/3.' },
      { call: 'volumeOfRevolution(x => 2 * x / 3, 0, 3)', expect: 4 * Math.PI, tolerance: 1e-9, message: 'A cone of radius 2 and height 3: π · 4 · 3 / 3 = 4π.' },
    ],
    quiz: [
      { q: 'Why is f squared?', options: ['Each slice is a disk of area π · radius², and the radius is f(x)', 'To make it positive', 'Because volume is 3D and area 2D', 'It is the chain rule'], answer: 0, why: 'Area of a circle of radius f(x).' },
      { q: 'Gabriel\'s horn: spin y = 1/x on [1, ∞). Its volume is…', options: ['π: finite, though its surface area is infinite', 'Infinite', '1', '2π'], answer: 0, why: 'π∫₁^∞ x⁻² = π. Check with toInfinity(x => Math.PI / x ** 2, 1). (volumeOfRevolution(x => 1 / x, 1, 1000) gives 3.26: 1000 strips over [1, 1000] are too coarse near x = 1, a reminder to check numerical answers.)' },
    ],
  },
  {
    id: 'gr-shell-volume', module: M, title: 'Volumes by shells', minutes: 12,
    objective: 'Compute the volume of a region spun around the y-axis by adding thin cylindrical shells.',
    why: { title: 'Peel it like an onion', story: 'Spin a region around the y-axis instead, and disks would need x as a function of y, which may be hard to find. Cut it into thin vertical strips instead. Each strip sweeps out a thin cylindrical shell: a can with no lid, of radius x, height f(x) and thickness dx.' },
    math: [
      'A shell of radius x, height f(x) and thickness dx, unrolled, is nearly a flat sheet of length 2πx: volume 2πx f(x) dx.',
      '$V = 2\\pi \\int_a^b x\\,f(x)\\,dx$: the **shell method**, for spinning around the y-axis.',
      'A cone again: f(x) = 1 − x on [0, 1] spun around the y-axis is a cone of radius 1 and height 1: V = 2π ∫₀¹ x(1 − x) = 2π(½ − ⅓) = π/3.',
    ],
    notation: [{ tex: t`V = 2\pi \int_a^b x\,f(x)\,dx`, say: 'The volume is two pi times the integral of x times f of x.' }],
    predict: { question: 'Spin y = x² on [0, 1] around the y-axis (the region between the curve and the x-axis). Volume?', answer: '2π ∫₀¹ x³ dx = π/2.' },
    code: [{ append: `function shellVolume(f, a, b) {
  return 2 * Math.PI * simpson(x => x * f(x), a, b, 1000)
}` }],
    explain: [
      { code: 'function shellVolume(f, a, b) {', meaning: 'The volume swept out when the region under f on [a, b] (with a ≥ 0) turns around the y-axis.' },
      { code: '  return 2 * Math.PI * simpson(x => x * f(x), a, b, 1000)', meaning: 'Add shells of volume 2π · x · f(x) · dx.' },
    ],
    tryIt: ['shellVolume(x => 1 - x, 0, 1)', 'Math.PI / 3', 'shellVolume(x => x * x, 0, 1)', 'shellVolume(x => Math.sin(x), 0, Math.PI)'],
    checks: [
      { call: 'shellVolume(x => 1 - x, 0, 1)', expect: Math.PI / 3, tolerance: 1e-9, message: 'A cone of radius 1, height 1: π/3.' },
      { call: 'shellVolume(x => x * x, 0, 1)', expect: Math.PI / 2, tolerance: 1e-9, message: '2π ∫₀¹ x³ = π/2.' },
    ],
    quiz: [
      { q: 'Where does the factor x in 2πx f(x) come from?', options: ['The shell\'s circumference 2πx: shells further out are longer', 'The derivative of f', 'The chain rule', 'The thickness'], answer: 0, why: 'Unrolled, a shell is a sheet 2πx long and f(x) tall.' },
      { q: 'What is shellVolume(x => Math.sin(x), 0, Math.PI)?', options: ['2π²', 'π', '2π', 'π²'], answer: 0, why: '2π ∫₀^π x sin x = 2π · π (by parts, as in the last module).' },
    ],
  },
  {
    id: 'gr-arc-length', module: M, title: 'The length of a curve', minutes: 12,
    objective: 'Measure the length of a graph by adding tiny hypotenuses.',
    why: { title: 'Straightening a curve', story: 'For centuries mathematicians believed no curve\'s length could be found exactly. Then in 1657 William Neile measured the semicubical parabola, and calculus made it routine: zoom in, and a curve is a tiny straight segment with run dx and rise f′(x) dx. Pythagoras gives its length.' },
    math: [
      'A tiny piece: run dx, rise f′(x)dx, length $\\sqrt{dx^2 + (f\'(x)dx)^2} = \\sqrt{1 + f\'(x)^2}\\,dx$.',
      '$L = \\int_a^b \\sqrt{1 + f\'(x)^2}\\,dx$.',
      'Few arc lengths have elementary answers: the integrand has a square root around a sum. That is why our version is numerical: the derivative is Module 6\'s centred difference, the integral is Simpson.',
    ],
    notation: [{ tex: t`L = \int_a^b \sqrt{1 + f'(x)^2}\,dx`, say: 'The length is the integral of the square root of one plus f prime squared.' }],
    predict: { question: 'What is the length of y = 2x from 0 to 3? And of the upper unit circle from −1 to 1?', answer: '3√5 (a straight line: √(1 + 4) per unit). And π: half a circumference.' },
    code: [{ append: `function arcLength(f, a, b) {
  return simpson(x => Math.sqrt(1 + derivative(f, x) ** 2), a, b, 1000)
}` }],
    explain: [
      { code: 'function arcLength(f, a, b) {', meaning: 'The length of the graph of f from x = a to x = b.' },
      { code: '  return simpson(x => Math.sqrt(1 + derivative(f, x) ** 2), a, b, 1000)', meaning: 'Integrate √(1 + f′²), with f′ from the centred difference.' },
    ],
    tryIt: ['arcLength(x => 2 * x, 0, 3)', '3 * Math.sqrt(5)', 'arcLength(x => x * x, 0, 1)', 'arcLength(x => Math.sqrt(1 - x * x), -0.99, 0.99)', 'arcLength(Math.sin, 0, 2 * Math.PI)'],
    checks: [
      { call: 'arcLength(x => 2 * x, 0, 3)', expect: 3 * Math.sqrt(5), tolerance: 1e-8, message: 'A straight line: √(1 + 2²) · 3.' },
      { call: 'arcLength(x => x * x, 0, 1)', expect: (2 * Math.sqrt(5) + Math.asinh(2)) / 4, tolerance: 1e-8, message: 'The parabola from 0 to 1 is (2√5 + asinh 2)/4 ≈ 1.4789 long.' },
    ],
    quiz: [
      { q: 'Why does the circle from −0.99 to 0.99 give a bit less than π, and why not use −1 to 1?', options: ['f′ is infinite at ±1 (vertical tangents), so the integrand blows up there', 'The circle is not a function', 'Simpson cannot go below 0', 'It gives exactly π'], answer: 0, why: 'A vertical tangent makes √(1 + f′²) infinite: an improper integral again.' },
      { q: 'Is arc length ever shorter than the straight distance between the ends?', options: ['No: √(1 + f′²) ≥ 1, and a straight line is shortest', 'Yes, for steep curves', 'Only for circles', 'Yes, for concave curves'], answer: 0, why: 'And L = b − a only for a horizontal line.' },
    ],
  },
  {
    id: 'gr-surface-area', module: M, title: 'Surface area: Archimedes\' hat-box', minutes: 12,
    objective: 'Find the area of a surface of revolution, and check Archimedes\' theorem about the sphere.',
    why: { title: 'The result on Archimedes\' tomb', story: 'Archimedes asked for a sphere inside a cylinder to be carved on his tomb. He had proved that any slice of a sphere between two parallel planes has the same area as the matching band of the cylinder around it. Spinning a curve and adding up thin bands proves it in two lines.' },
    math: [
      'Spin a tiny piece of curve of length $\\sqrt{1 + f\'^2}\\,dx$ at height f(x): it sweeps a band of circumference 2π f(x). So $S = 2\\pi \\int_a^b f(x)\\sqrt{1 + f\'(x)^2}\\,dx$.',
      'For the sphere f = √(r² − x²): f′ = −x/f, and $f\\sqrt{1 + f\'^2} = \\sqrt{f^2 + x^2} = r$. The integrand is constant! A band of width h has area 2πr h, the same as the cylinder\'s band. Whole sphere: 4πr².',
    ],
    notation: [{ tex: t`S = 2\pi \int_a^b f(x)\sqrt{1 + f'(x)^2}\,dx`, say: 'Surface area is two pi times the integral of f times the arc-length factor.' }],
    predict: { question: 'What is the area of the band of the unit sphere between x = −0.5 and x = 0.5? Between 0.5 and 1?', answer: 'Both have width h = 1 or 0.5: 2π · 1 · 1 = 2π, and 2π · 0.5 = π.' },
    code: [{ append: `function surfaceArea(f, a, b) {
  return 2 * Math.PI * simpson(x => f(x) * Math.sqrt(1 + derivative(f, x) ** 2), a, b, 1000)
}` }],
    explain: [
      { code: 'function surfaceArea(f, a, b) {', meaning: 'The area of the surface swept out when the graph of f on [a, b] turns around the x-axis.' },
      { code: '  return 2 * Math.PI * simpson(x => f(x) * Math.sqrt(1 + derivative(f, x) ** 2), a, b, 1000)', meaning: 'Bands of circumference 2πf(x) and slanted width √(1 + f′²) dx.' },
    ],
    tryIt: ['surfaceArea(x => Math.sqrt(1 - x * x), -0.5, 0.5)', 'surfaceArea(x => Math.sqrt(1 - x * x), 0.2, 0.7)', 'surfaceArea(x => 1, 0, 1)', 'surfaceArea(x => 1 / x, 1, 1000)'],
    checks: [
      { call: 'surfaceArea(x => Math.sqrt(1 - x * x), -0.5, 0.5)', expect: 2 * Math.PI, tolerance: 1e-7, message: 'A band of width 1 on the unit sphere: 2π · 1 · 1.' },
      { call: 'surfaceArea(x => 1, 0, 2)', expect: 4 * Math.PI, tolerance: 1e-9, message: 'A cylinder of radius 1 and length 2: 2π · 1 · 2.' },
    ],
    quiz: [
      { q: 'Why is a sphere band\'s area 2πr · width, wherever the band is?', options: ['Near the poles bands are smaller but more slanted, and the two effects cancel exactly', 'Because the sphere is round', 'Only near the equator', 'It isn\'t'], answer: 0, why: 'f · √(1 + f′²) = r, a constant.' },
      { q: 'surfaceArea(x => 1 / x, 1, 1000) is about 44, and it keeps growing as the far end moves out. What does that say about Gabriel\'s horn?', options: ['Its surface is infinite though its volume is π', 'Its surface is π', 'It has no surface', 'Its volume is infinite'], answer: 0, why: 'f√(1 + f′²) ≥ 1/x, which has a divergent integral.' },
    ],
  },
  {
    id: 'gr-average-value', module: M, title: 'Average value, and work', minutes: 12,
    objective: 'Average a function over an interval, and compute the work done by a varying force.',
    why: { title: 'Integrals as totals', story: 'An integral adds up a rate over an interval: speed into distance, force into work, power into energy. Divide by the length and you get the average. The mean value theorem for integrals promises a point where the function equals its average.' },
    math: [
      'The **average value** of f on [a, b] is $\\bar f = \\dfrac{1}{b-a}\\int_a^b f$: the height of the rectangle with the same area.',
      '**Work** = force × distance when the force is constant. When it varies, W = ∫ₐᵇ F(x) dx. A spring pulled x metres pulls back with F = kx (Hooke\'s law), so stretching it from 0 to d takes ½ k d² joules.',
      'Average of sin over [0, π]: (1/π) · 2 = 2/π ≈ 0.637. That is why household AC voltage averages to a fraction of its peak.',
    ],
    notation: [{ tex: t`\bar f = \frac{1}{b-a}\int_a^b f(x)\,dx, \qquad W = \int_a^b F(x)\,dx`, say: 'The average is the integral divided by the length; work is the integral of force.' }],
    predict: { question: 'What is the average of x² on [0, 3]? How much work stretches a spring with k = 200 N/m by 0.1 m?', answer: '(1/3) · 9 = 3. And ½ · 200 · 0.01 = 1 joule.' },
    code: [{ append: `function averageValue(f, a, b) {
  return simpson(f, a, b, 1000) / (b - a)
}` }],
    explain: [
      { code: 'function averageValue(f, a, b) {', meaning: 'The average height of f over [a, b].' },
      { code: '  return simpson(f, a, b, 1000) / (b - a)', meaning: 'The area, spread evenly over the width.' },
    ],
    tryIt: ['averageValue(x => x * x, 0, 3)', 'averageValue(Math.sin, 0, Math.PI)', '2 / Math.PI', 'simpson(x => 200 * x, 0, 0.1, 10)', 'averageValue(x => Math.sin(x) ** 2, 0, 2 * Math.PI)'],
    checks: [
      { call: 'averageValue(x => x * x, 0, 3)', expect: 3, tolerance: 1e-9, message: '(1/3) ∫₀³ x² = 9/3 = 3.' },
      { call: 'averageValue(Math.sin, 0, Math.PI)', expect: 2 / Math.PI, tolerance: 1e-9, message: 'The average of one arch of sin is 2/π.' },
    ],
    quiz: [
      { q: 'What is the average of sin² over a full period?', options: ['1/2', '0', '1', '2/π'], answer: 0, why: 'sin² = (1 − cos 2x)/2, and cos averages to 0.' },
      { q: 'Pulling a spring twice as far takes how much more work?', options: ['4 times', '2 times', '8 times', 'the same'], answer: 0, why: 'W = ½kd², quadratic in d.' },
    ],
  },
  {
    id: 'gr-centroid', module: M, title: 'The balance point of a region', minutes: 14,
    objective: 'Find the centroid of the region under a curve, where a cut-out of it would balance.',
    why: { title: 'Where would it balance on a pin?', story: 'Cut the region under a curve out of card. There is one point where it balances on a pin: the centroid. Archimedes found the centroid of a parabolic segment this way, imagining it hung from a lever. Each thin strip pulls with its area at its own position; the centroid is the area-weighted average position.' },
    math: [
      'With area $A = \\int_a^b f$: $\\bar x = \\dfrac{1}{A}\\int_a^b x f(x)\\,dx$. Each strip at x has area f(x)dx.',
      'Each strip\'s own centre is halfway up, at height f(x)/2, so $\\bar y = \\dfrac{1}{A}\\int_a^b \\tfrac12 f(x)^2\\,dx$.',
      'Pappus\' theorem links this to volumes: spinning a region around an axis sweeps a volume equal to its area times the distance its centroid travels, 2π ȳ · A. Compare with the disk method: π∫f² = 2π · (½∫f²).',
    ],
    notation: [{ tex: t`\bar x = \frac{\int x f\,dx}{\int f\,dx}, \qquad \bar y = \frac{\int \tfrac12 f^2\,dx}{\int f\,dx}`, say: 'The centroid is the area-weighted average position.' }],
    predict: { question: 'Where does the triangle under y = x on [0, 1] balance?', answer: 'At (2/3, 1/3): two thirds of the way to the tall side, one third of the way up.' },
    code: [{ append: `function centroid(f, a, b) {
  const area = simpson(f, a, b, 1000)
  const xBar = simpson(x => x * f(x), a, b, 1000) / area
  const yBar = simpson(x => f(x) ** 2 / 2, a, b, 1000) / area
  return { x: xBar, y: yBar }
}` }],
    explain: [
      { code: 'function centroid(f, a, b) {', meaning: 'The balance point of the region under f on [a, b].' },
      { code: '  const area = simpson(f, a, b, 1000)', meaning: 'The total area A, the total "weight".' },
      { code: '  const xBar = simpson(x => x * f(x), a, b, 1000) / area', meaning: 'Each strip\'s position x, weighted by its area f(x)dx, averaged.' },
      { code: '  const yBar = simpson(x => f(x) ** 2 / 2, a, b, 1000) / area', meaning: 'Each strip\'s middle height f/2, weighted by f dx: that is f²/2.' },
      { code: '  return { x: xBar, y: yBar }', meaning: 'The point.' },
    ],
    tryIt: ['centroid(x => x, 0, 1)', 'centroid(x => Math.sqrt(1 - x * x), -1, 1)', '4 / (3 * Math.PI)', 'centroid(x => x * x, 0, 1)', '2 * Math.PI * centroid(x => x, 0, 1).y * 0.5'],
    checks: [
      { call: 'centroid(x => x, 0, 1).x', expect: 2 / 3, tolerance: 1e-9, message: 'The triangle balances two thirds of the way along.' },
      { call: 'centroid(x => x, 0, 1).y', expect: 1 / 3, tolerance: 1e-9, message: '…and one third of the way up.' },
      { call: 'centroid(x => x * x, 0, 1).x', expect: 0.75, tolerance: 1e-9, message: 'Under x² on [0, 1]: (∫x³)/(∫x²) = (1/4)/(1/3) = 3/4.' },
    ],
    quiz: [
      { q: 'Why is the half-disc\'s centroid at x̄ = 0?', options: ['The region is symmetric about x = 0, so the weighted positions cancel', 'Because f(0) = 1', 'It is at x = 1', 'Every centroid is at 0'], answer: 0, why: 'x f(x) is odd for an even f, and integrates to 0 over [−1, 1].' },
      { q: 'By Pappus, spinning the triangle under y = x on [0, 1] around the x-axis gives volume…', options: ['2π · (1/3) · (1/2) = π/3', 'π', 'π/2', '2π/3'], answer: 0, why: 'Area ½, centroid height ⅓; and indeed a cone of radius 1, height 1 has volume π/3.' },
    ],
    explainBack: { prompt: 'Explain how the lab decides whether ∫₁^∞ 1/x² converges, what number it returns, and why the same machinery also handles ∫₀¹ 1/√x.', model: 'An improper integral is a limit of ordinary integrals. toInfinity substitutes x = a + t/(1 − t), so t in [0, 1) covers [a, ∞) and dx = dt/(1 − t)²; for 1/x² from 1 the new integrand is exactly 1. settle then takes midpoint sums (riemann with where = 0.5, which never touches the bad end t = 1) with 2000 and 8000 strips. If they agree to about one part in a million, the integral settled and the fine sum, 1, is returned; if refining keeps changing the answer, as for 1/x whose area grows like ln b, it returns Infinity, meaning diverges or too slow to tell. The p-test (p > 1 at infinity) decides the slow cases. For ∫₀¹ 1/√x, fromSingular substitutes x = u², dx = 2u du; the factor u cancels the 1/√x blow-up, the new integrand is the constant 2, and settle returns 2. Both are substitutions from the integration module used to make a numerical method work.' },
  },
]
