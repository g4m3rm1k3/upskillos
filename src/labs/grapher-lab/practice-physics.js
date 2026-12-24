// Review generators for the physics woven into the modules, the workshop and the entry-line extras.
// Same contract as practice.js: make(r) builds a fresh question with a hint and a worked solution;
// verify recomputes the answer with the reference engine's own physics functions (tests only).
import { MODULES } from './curriculum.js'
import { fmt, gcd } from './practice-core.js'

const t = String.raw
const mod = name => { if (!MODULES.includes(name)) throw new Error(`No module "${name}"`); return name }
const rad = d => d * Math.PI / 180

export const PHYSICS_GENERATORS = [
  { id: 'g-ph-fall', module: mod('Drawing functions'), title: 'Time to fall',
    make(r) {
      const n = r.int(1, 6), h = 5 * n * n
      return { prompt: t`A stone is dropped from ${h} m, g = 10 m/s². How long does it take to land?`, answer: n, tolerance: 2e-3, data: [h],
        hint: t`From rest, $y = ${h} - 5t^2$. Set y = 0.`, solution: t`$5t^2 = ${h}$, so $t^2 = ${n * n}$ and t = **${n}** s.` }
    },
    verify: ([h], E) => E.landing(E.simulate(E.body(0, h, 0, 0), 0.001, 7000, E.gravity(10))).t },

  { id: 'g-ph-peak', module: mod('The shape of a graph'), title: 'Highest point of a throw',
    make(r) {
      const u = r.int(5, 30), h = u * u / 20
      return { prompt: t`A ball is thrown straight up at ${u} m/s, g = 10. How high does it rise?`, answer: h, tolerance: 2e-3, data: [u],
        hint: t`At the top, v = 0. Use $v^2 = u^2 - 2gh$.`, solution: t`$h = \dfrac{${u}^2}{2 \times 10} = \dfrac{${u * u}}{20}$ = **${fmt(h)}** m.` }
    },
    verify: ([u], E) => E.peak(E.simulate(E.body(0, 0, 0, u), 0.0005, Math.ceil(u / 10 / 0.0005) + 10, E.gravity(10))).y },

  { id: 'g-ph-range', module: mod('The shape of a graph'), title: 'Range of a projectile',
    make(r) {
      const v = r.pick([10, 15, 20, 25, 30]), a = r.pick([15, 30, 45, 60, 75]), R = v * v * Math.sin(rad(2 * a)) / 10
      return { prompt: t`A projectile is launched at ${v} m/s at ${a}° above the ground, g = 10. How far does it land?`, answer: R, tolerance: 2e-3, data: [v, a],
        hint: t`$R = v^2 \sin 2\theta / g$.`, solution: t`$R = ${v}^2 \times \sin ${2 * a}° / 10 = ${v * v} \times ${fmt(Math.sin(rad(2 * a)))} / 10$ = **${fmt(R)}** m.` }
    },
    verify: ([v, a], E) => E.range(v, a, 10) },

  { id: 'g-ph-suvat', module: mod('Antiderivatives: integrating exactly'), title: 'Speed without the time',
    make(r) {
      const u = r.int(0, 10), a = r.int(1, 6), s = r.int(2, 30), v = Math.sqrt(u * u + 2 * a * s)
      return { prompt: t`A cart starts at ${u} m/s and accelerates at ${a} m/s² over ${s} m. How fast is it going at the end?`, answer: v, tolerance: 1e-6, data: [u, a, s],
        hint: t`No time given: use $v^2 = u^2 + 2as$.`, solution: t`$v^2 = ${u * u} + ${2 * a * s} = ${u * u + 2 * a * s}$, so v = **${fmt(v)}** m/s.` }
    },
    verify: ([u, a, s], E) => E.finalSpeed(u, a, s) },

  { id: 'g-ph-work', module: mod('Improper integrals and applications'), title: 'Work stretching a spring',
    make(r) {
      const k = r.pick([20, 40, 50, 80, 100, 200]), d = r.pick([0.1, 0.2, 0.3, 0.5]), W = k * d * d / 2
      return { prompt: t`A spring needs F = ${k}x newtons to hold it stretched x metres. How much work stretches it ${d} m from rest?`, answer: W, tolerance: 1e-6, data: [k, d],
        hint: t`Work is the area under F against x: $\int_0^{${d}} ${k}x\,dx$.`, solution: t`$\left[${k / 2}x^2\right]_0^{${d}} = ${k / 2} \times ${fmt(d * d)}$ = **${fmt(W)}** J.` }
    },
    verify: ([k, d], E) => E.work(x => k * x, 0, d) },

  { id: 'g-ph-bounce', module: mod('Sequences and series'), title: 'Total time of a bouncing ball',
    make(r) {
      const n = r.int(1, 4), h = 5 * n * n, e = r.pick([0.25, 0.5, 0.6, 0.75]), total = n * (1 + e) / (1 - e)
      return { prompt: t`A ball is dropped from ${h} m (g = 10) and leaves each bounce at ${e} times its landing speed. How long until it stops bouncing?`, answer: total, tolerance: 1e-6, data: [h, e],
        hint: t`The fall takes ${n} s. Each flight after a bounce lasts ${e} times the one before; the first lasts $2 \times ${n} \times ${e}$ s.`,
        solution: t`$${n} + \dfrac{${fmt(2 * n * e)}}{1 - ${e}} = ${n} + ${fmt(2 * n * e / (1 - e))}$ = **${fmt(total)}** s.` }
    },
    verify: ([h, e], E) => E.bounceTime(h, e, 10) },

  { id: 'g-ph-incline', module: mod('Vectors and linear combinations'), title: 'A block on a slope',
    make(r) {
      const m = r.int(1, 10), a = r.pick([30, 45, 60]), mu = r.pick([0, 0.1, 0.2, 0.3]), acc = Math.max(0, 9.8 * (Math.sin(rad(a)) - mu * Math.cos(rad(a))))
      return { prompt: t`A ${m} kg block slides down a ${a}° slope with friction coefficient ${mu}, g = 9.8. What is its acceleration?`, answer: acc, tolerance: 1e-6, data: [m, a, mu],
        hint: t`Along the slope: $mg\sin\theta$ down, friction $\mu mg\cos\theta$ up. The mass cancels.`,
        solution: t`$a = 9.8(\sin ${a}° - ${mu}\cos ${a}°) = 9.8(${fmt(Math.sin(rad(a)))} - ${fmt(mu * Math.cos(rad(a)))})$ = **${fmt(acc)}** m/s².` }
    },
    verify: ([m, a, mu], E) => E.incline(m, a, mu, 9.8) },

  { id: 'g-ph-tension', module: mod('Solving systems: elimination'), title: 'Tension in two cables',
    make(r) {
      const a = r.pick([30, 45, 60]), W = r.pick([50, 100, 120, 200, 300]), T = W / (2 * Math.sin(rad(a)))
      return { prompt: t`A ${W} N sign hangs from two cables, each ${a}° above the horizontal. What is the tension in each?`, answer: T, tolerance: 1e-6, data: [a, W],
        hint: t`The sideways pulls cancel; vertically $2T\sin ${a}° = ${W}$.`, solution: t`$T = \dfrac{${W}}{2 \times ${fmt(Math.sin(rad(a)))}}$ = **${fmt(T)}** N.` }
    },
    verify: ([a, W], E) => E.tensions(a, a, W)[0] },

  { id: 'g-ph-collide', module: mod('Determinants and inverses'), title: 'A collision',
    make(r) {
      const m1 = r.int(1, 5), m2 = r.int(1, 5), u = r.int(2, 8), e = r.pick([0, 0.5, 1]), v2 = m1 * u * (1 + e) / (m1 + m2)
      return { prompt: t`A ${m1} kg cart at ${u} m/s hits a stationary ${m2} kg cart. The coefficient of restitution is ${e}. How fast does the ${m2} kg cart move off?`, answer: v2, tolerance: 1e-6, data: [m1, u, m2, e],
        hint: t`Momentum: $${m1}v_1 + ${m2}v_2 = ${m1 * u}$. Restitution: $v_2 - v_1 = ${e} \times ${u}$.`,
        solution: t`Add ${m1} × the second equation to the first: $(${m1} + ${m2})v_2 = ${m1 * u} + ${fmt(m1 * e * u)}$, so $v_2$ = **${fmt(v2)}** m/s.` }
    },
    verify: ([m1, u, m2, e], E) => E.collide(m1, u, m2, 0, e)[1] },

  { id: 'g-ws-lines', module: mod('The workshop: simulations, geometry and matrices'), title: 'Where two lines meet',
    make(r) {
      const a = r.nz(-4, 4), c = r.nz(-4, 4, [a]), x = r.int(-5, 5), b = r.int(-6, 6), d = (a - c) * x + b
      return { prompt: t`Where do the lines y = ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} and y = ${c}x ${d < 0 ? '−' : '+'} ${Math.abs(d)} meet? Give x.`, answer: x, tolerance: 1e-9, data: [a, b, c, d],
        hint: t`Set the two right-hand sides equal.`, solution: t`$${a - c}x = ${d - b}$, so x = **${x}**.` }
    },
    verify: ([a, b, c, d], E) => E.lineMeet([0, b], [1, a + b], [0, d], [1, c + d])[0] },

  { id: 'g-ws-circles', module: mod('The workshop: simulations, geometry and matrices'), title: 'Where two circles meet',
    make(r) {
      const [p, q, h] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), [x, y] = r.pick([[p, q], [q, p]])
      return { prompt: t`Circles of radius ${h} are centred at (0, 0) and (${2 * x}, 0). Where do they meet? Give the positive y.`, answer: y, tolerance: 1e-9, data: [x, h],
        hint: t`By symmetry the meeting points lie on x = ${x}.`, solution: t`$${x}^2 + y^2 = ${h}^2$, so $y^2 = ${h * h - x * x}$ and y = **${y}**.` }
    },
    verify: ([x, h], E) => Math.max(...E.circlesMeet([0, 0], h, [2 * x, 0], h).map(p => p[1])) },

  { id: 'g-x-sum', module: mod('Extras on the entry line: sums, fractions, bases and complex roots'), title: 'A sum by formula',
    make(r) {
      const n = r.int(5, 40), squares = r.next() < 0.5
      const answer = squares ? n * (n + 1) * (2 * n + 1) / 6 : n * (n + 1) / 2
      return squares
        ? { prompt: t`What is $1^2 + 2^2 + \cdots + ${n}^2$? (Typed: \`sum(k^2, k, 1, ${n})\`.)`, answer, data: [n, 2], hint: t`$\sum k^2 = \dfrac{n(n+1)(2n+1)}{6}$.`, solution: t`$\dfrac{${n} \times ${n + 1} \times ${2 * n + 1}}{6}$ = **${answer}**.` }
        : { prompt: t`What is $1 + 2 + \cdots + ${n}$? (Typed: \`sum(k, k, 1, ${n})\`.)`, answer, data: [n, 1], hint: t`Pair the first and last terms: each pair adds to ${n + 1}.`, solution: t`$\dfrac{${n} \times ${n + 1}}{2}$ = **${answer}**.` }
    },
    verify: ([n, p], E) => E.sumOf(k => k ** p, 1, n) },

  { id: 'g-x-frac', module: mod('Extras on the entry line: sums, fractions, bases and complex roots'), title: 'A decimal as a fraction',
    make(r) {
      const q = r.pick([4, 8, 16, 20, 25, 40])
      let p = r.int(1, q - 1)
      while (gcd(p, q) !== 1) p = r.int(1, q - 1)
      return { prompt: t`Write ${p / q} as a fraction in lowest terms. What is the denominator?`, answer: q, data: [p / q],
        hint: t`Write it over a power of ten, then cancel common factors.`, solution: t`${p / q} = ${p}/${q}, already in lowest terms. Denominator **${q}**.` }
    },
    verify: ([x], E) => E.toFraction(x)[1] },
]
