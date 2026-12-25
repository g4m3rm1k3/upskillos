// Review practice for every module: generators that make a fresh version of a core question each
// time (new numbers, same idea), with a hint and a worked solution built from those numbers. The
// Review tab mixes them across the modules you have reached and spaces them out over days.
// `verify` recomputes each answer another way, mostly with the reference engine E (tests only).
import { MODULES } from './curriculum.js'
import { fmt, frac, pn, poly } from './practice-core.js'
import { TOOLKIT_GENERATORS } from './toolkit.js'
import { PHYSICS_GENERATORS } from './practice-physics.js'
import { DISCRETE_GENERATORS } from './practice-discrete.js'

const t = String.raw
const M = n => MODULES[n - 1]
const VIEW = { xmin: -10, xmax: 10, width: 640 }
const QUADS = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9], [2, 10, 11, 15]]
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10]]
const STD = [[0, 1, 0], [30, Math.sqrt(3) / 2, 0.5], [45, Math.SQRT1_2, Math.SQRT1_2], [60, 0.5, Math.sqrt(3) / 2], [90, 0, 1], [120, -0.5, Math.sqrt(3) / 2], [135, -Math.SQRT1_2, Math.SQRT1_2], [150, -Math.sqrt(3) / 2, 0.5], [180, -1, 0], [240, -0.5, -Math.sqrt(3) / 2], [300, 0.5, -Math.sqrt(3) / 2]]
const mat = A => `[${A.map(r => `[${r.join(', ')}]`).join(', ')}]`

const CORE_GENERATORS = [
  { id: 'g-binary', module: M(1), title: 'Read a binary numeral',
    make(r) {
      const n = r.int(33, 255), bits = n.toString(2)
      let total = 0
      const steps = [...bits].map(d => { total = total * 2 + Number(d); return total })
      return { prompt: t`Read the binary numeral **${bits}** with Horner's rule ("times 2, plus the digit").`, answer: n, data: [bits],
        hint: t`Start with the first digit, then for each next digit: total × 2 + digit.`,
        solution: t`Running totals: ${steps.join(', ')}. The value is **${n}**.` }
    },
    verify: ([bits]) => parseInt(bits, 2) },

  { id: 'g-order', module: M(2), title: 'Order of operations',
    make(r) {
      const a = r.int(2, 9), b = r.int(2, 6), c = r.int(2, 5), d = r.int(2, 6)
      const forms = [
        [t`${a} + ${b} \times ${c}^2`, `${a}+${b}*${c}^2`, a + b * c * c, t`Power first: $${c}^2 = ${c * c}$; then $${b} \times ${c * c} = ${b * c * c}$; then add ${a}.`],
        [t`(${a} + ${b})^2 - ${c} \times ${d}`, `(${a}+${b})^2-${c}*${d}`, (a + b) ** 2 - c * d, t`Bracket: ${a + b}; squared: ${(a + b) ** 2}; then $${c} \times ${d} = ${c * d}$; subtract.`],
        [t`-${a}^2 + ${b} \times ${c}`, `-${a}^2+${b}*${c}`, -(a * a) + b * c, t`The power binds tighter than the minus: $-${a}^2 = -${a * a}$; then $${b} \times ${c} = ${b * c}$.`],
        [t`2^{${b > 3 ? 2 : b}^2} \div ${2 ** (b > 3 ? 2 : b)}`, `2^${b > 3 ? 2 : b}^2/${2 ** (b > 3 ? 2 : b)}`, 2 ** ((b > 3 ? 2 : b) ** 2) / 2 ** (b > 3 ? 2 : b), t`Towers go top down: the exponent is $${b > 3 ? 2 : b}^2 = ${(b > 3 ? 2 : b) ** 2}$.`],
      ]
      const [shown, typed, value, how] = r.pick(forms)
      return { prompt: t`Work out $${shown}$ by hand (typed \`${typed}\`).`, answer: value, data: [typed], hint: t`Brackets, then powers (top down), then × and ÷, then + and −.`, solution: t`${how} Result **${fmt(value)}**.` }
    },
    verify: ([typed], E) => E.calculate(typed) },

  { id: 'g-shift', module: M(3), title: 'Evaluate a shifted function',
    make(r) {
      const a = r.int(-5, 5), b = r.int(-6, 6), k = r.nz(-3, 3), n = r.int(-3, 4), u = n + k, value = u * u + a * u + b
      return { prompt: t`f(x) = $${poly([1, a, b])}$ and g(x) = f(x ${k < 0 ? '−' : '+'} ${Math.abs(k)}). What is g(${n})?`, answer: value, data: [a, b, k, n],
        hint: t`g(${fmt(n)}) = f(${fmt(u)}).`, solution: t`$f(${fmt(u)}) = ${pn(u)}^2 ${a < 0 ? '-' : '+'} ${Math.abs(a)} \cdot ${pn(u)} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${u * u} ${a * u < 0 ? '-' : '+'} ${Math.abs(a * u)} ${b < 0 ? '-' : '+'} ${Math.abs(b)}$ = **${fmt(value)}**.` }
    },
    verify: ([a, b, k, n]) => { const f = x => x * x + a * x + b; return f(n + k) } },

  { id: 'g-screen', module: M(4), title: 'World x to a pixel column',
    make(r) {
      const lo = -r.int(1, 10), hi = r.int(2, 12), u = r.pick([20, 25, 40, 50]), W = (hi - lo) * u, x0 = r.int(lo, hi)
      return { prompt: t`A window shows x from ${fmt(lo)} to ${hi} on a canvas ${W} pixels wide. Which pixel column is x = ${fmt(x0)}?`, answer: (x0 - lo) * u, data: [lo, hi, W, x0],
        hint: t`Fraction of the way across: (x − xmin)/(xmax − xmin).`,
        solution: t`$\dfrac{${fmt(x0)} - (${fmt(lo)})}{${hi} - (${fmt(lo)})} \times ${W} = \dfrac{${x0 - lo}}{${hi - lo}} \times ${W}$ = **${(x0 - lo) * u}**.` }
    },
    verify: ([lo, hi, W, x0], E) => E.toScreenX(x0, { xmin: lo, xmax: hi, width: W }) },

  { id: 'g-asymptote', module: M(5), title: 'Find a vertical asymptote',
    make(r) {
      const p = r.int(-7, 7), q = r.int(-7, 7, [p])
      return { prompt: t`Where are the vertical asymptotes of $\dfrac{1}{${poly([1, -(p + q), p * q])}}$? Give the larger.`, answer: Math.max(p, q), data: [p, q],
        hint: t`The graph blows up where the bottom is 0: factor it.`, solution: t`$${poly([1, -(p + q), p * q])} = (x - (${fmt(p)}))(x - (${fmt(q)}))$, zero at ${fmt(p)} and ${fmt(q)}. Larger: **${fmt(Math.max(p, q))}**.` }
    },
    verify: ([p, q]) => Math.max(...[-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].filter(x => x * x - (p + q) * x + p * q === 0)) },

  { id: 'g-newton', module: M(6), title: 'One Newton step',
    make(r) {
      const N = r.pick([2, 3, 5, 6, 7, 10, 11, 13]), x0 = Math.max(1, Math.round(Math.sqrt(N)))
      const x1 = x0 - (x0 * x0 - N) / (2 * x0)
      return { prompt: t`One Newton step for $x^2 - ${N} = 0$ from x = ${x0}: what is the new x?`, answer: x1, tolerance: 1e-4, data: [N, x0],
        hint: t`Newton: $x - f(x)/f'(x)$ with $f'(x) = 2x$.`, solution: t`$${x0} - \dfrac{${x0 * x0} - ${N}}{${2 * x0}} = ${x0} - \dfrac{${x0 * x0 - N}}{${2 * x0}}$ = **${fmt(x1)}** (√${N} ≈ ${fmt(Math.sqrt(N))}).` }
    },
    verify: ([N, x0], E) => x0 - (x0 * x0 - N) / E.derivative(x => x * x - N, x0) },
  { id: 'g-avg-rate', module: M(6), title: 'Average rate of change',
    make(r) {
      const a = r.int(-3, 2), b = r.int(a + 1, 4), m = (b ** 3 - a ** 3) / (b - a)
      return { prompt: t`What is the average rate of change of $x^3$ from x = ${fmt(a)} to x = ${b}?`, answer: m, data: [a, b],
        hint: t`(change in y) ÷ (change in x).`, solution: t`$\dfrac{${b ** 3} - (${fmt(a ** 3)})}{${b} - (${fmt(a)})} = \dfrac{${b ** 3 - a ** 3}}{${b - a}}$ = **${fmt(m)}**.` }
    },
    verify: ([a, b]) => (b ** 3 - a ** 3) / (b - a) },

  { id: 'g-limit', module: M(7), title: 'A limit by algebra',
    make(r) {
      const kind = r.int(0, 2), a = r.nz(-6, 6), p = r.nz(-5, 6), q = r.nz(1, 7)
      if (kind === 0) return { prompt: t`Find $\lim_{x \to ${a}} \dfrac{x^2 - ${a * a}}{x - (${a})}$.`, answer: 2 * a, data: [0, a],
        hint: t`0/0: factor the top as a difference of squares.`, solution: t`$\dfrac{(x - (${a}))(x + (${a}))}{x - (${a})} = x + (${a})$, which at ${a} is **${fmt(2 * a)}**.` }
      if (kind === 1) return { prompt: t`Find $\lim_{x \to 0} \dfrac{\sin(${q}x)}{x}$.`, answer: q, data: [1, q],
        hint: t`Write it as $${q} \cdot \dfrac{\sin ${q}x}{${q}x}$.`, solution: t`$\sin u / u \to 1$ as $u = ${q}x \to 0$, so the limit is **${q}**.` }
      return { prompt: t`What does $\dfrac{${p}x + 3}{${q}x - 1}$ approach as x grows without bound?`, answer: p / q, data: [2, p, q],
        hint: t`Divide top and bottom by x.`, solution: t`$\dfrac{${p} + 3/x}{${q} - 1/x} \to \dfrac{${p}}{${q}}$ = **${frac(p, q)}**.` }
    },
    verify: ([kind, a, b], E) => (kind === 0 ? E.limit(x => (x * x - a * a) / (x - a), a) : kind === 1 ? E.limit(x => Math.sin(a * x) / x, 0) : E.limitAtInfinity(x => (a * x + 3) / (b * x - 1))) },

  { id: 'g-turning', module: M(8), title: 'Turning point of a cubic',
    make(r) {
      const a = r.int(1, 4)
      return { prompt: t`At what x > 0 does $x^3 - ${3 * a * a}x$ have its turning point? What is its value there?`, answer: -2 * a ** 3, data: [a],
        hint: t`Set the derivative $3x^2 - ${3 * a * a}$ to 0.`, solution: t`$x^2 = ${a * a}$, x = ${a}. Value $${a ** 3} - ${3 * a * a} \cdot ${a}$ = **${fmt(-2 * a ** 3)}** (a minimum).` }
    },
    verify: ([a], E) => E.minOn(x => x ** 3 - 3 * a * a * x, 0, 3 * a).y },

  { id: 'g-area', module: M(9), title: 'Area between two curves',
    make(r) {
      const k = r.int(1, 6)
      return { prompt: t`Find the area between $y = x^2$ and $y = ${k}x$.`, answer: k ** 3 / 6, tolerance: 1e-4, data: [k],
        hint: t`They cross where $x^2 = ${k}x$: at 0 and ${k}. In between, ${k}x is on top.`,
        solution: t`$\int_0^{${k}} (${k}x - x^2)\,dx = \left[\tfrac{${k}}{2}x^2 - \tfrac{x^3}{3}\right]_0^{${k}} = \tfrac{${k ** 3}}{2} - \tfrac{${k ** 3}}{3} = \tfrac{${k ** 3}}{6}$ ≈ **${fmt(k ** 3 / 6)}**.` }
    },
    verify: ([k], E) => E.simpson(x => k * x - x * x, 0, k, 100) },

  { id: 'g-deriv', module: M(10), title: 'Product or chain rule',
    make(r) {
      if (r.next() < 0.5) {
        const n = r.int(2, 5)
        return { prompt: t`What is the slope of $x^${n} e^x$ at x = 1?`, answer: (n + 1) * Math.E, tolerance: 1e-4, data: [0, n],
          hint: t`Product rule: $(uv)' = u'v + uv'$.`, solution: t`$${n}x^${n - 1}e^x + x^${n}e^x$; at 1: $(${n} + 1)e = ${n + 1}e$ ≈ **${fmt((n + 1) * Math.E)}**.` }
      }
      const a = r.int(2, 4), b = r.int(-3, 3), n = r.int(2, 4), x0 = r.int(0, 2), u = a * x0 + b
      return { prompt: t`What is the slope of $(${poly([a, b])})^${n}$ at x = ${x0}?`, answer: n * a * u ** (n - 1), data: [1, a, b, n, x0],
        hint: t`Chain rule: outer power, times the inner derivative ${a}.`, solution: t`$${n}(${poly([a, b])})^${n - 1} \cdot ${a}$. At ${x0} the inside is ${u}: $${n} \cdot ${u}^${n - 1} \cdot ${a}$ = **${fmt(n * a * u ** (n - 1))}**.` }
    },
    verify: (d, E) => (d[0] === 0 ? E.derivative(x => x ** d[1] * Math.exp(x), 1) : E.derivative(x => (d[1] * x + d[2]) ** d[3], d[4])) },

  { id: 'g-polar', module: M(11), title: 'Polar to Cartesian',
    make(r) {
      const rr = r.int(2, 8), [deg, c, s] = r.pick(STD)
      return { prompt: t`The polar point (r, θ) = (${rr}, ${deg}°). What is its x?`, answer: rr * c, data: [rr, deg],
        hint: t`$x = r\cos\theta$.`, solution: t`$x = ${rr}\cos ${deg}° = ${rr} \times ${pn(Number(c.toFixed(4)))}$ ≈ **${fmt(rr * c)}** (and y ≈ ${fmt(rr * s)}).` }
    },
    verify: ([rr, deg]) => rr * Math.cos(deg * Math.PI / 180) },

  { id: 'g-ladder', module: M(12), title: 'A related rate',
    make(r) {
      const [a, b, c] = r.pick(TRIPLES), s = r.int(1, 2), v = r.pick([0.5, 1, 2, 3])
      const x = a * s, y = b * s, L = c * s
      return { prompt: t`A ${L} m ladder slides; its foot moves out at ${fmt(v)} m/s. How fast does the top move when the foot is ${x} m out?`, answer: -x * v / y, tolerance: 1e-4, data: [x, y, L, v],
        hint: t`$x^2 + y^2 = ${L * L}$; differentiate in time. First find y.`, solution: t`$y = \sqrt{${L * L} - ${x * x}} = ${y}$. $2x\dot x + 2y\dot y = 0$, so $\dot y = -\dfrac{${x} \cdot ${fmt(v)}}{${y}}$ = **${fmt(-x * v / y)}** m/s.` }
    },
    verify: ([x, y, L, v], E) => E.relatedRate(`x^2 + y^2 = ${L * L}`, x, y, v) },

  { id: 'g-integral', module: M(13), title: 'A definite integral',
    make(r) {
      const p = r.int(-2, 3), q = r.int(-3, 3), s = r.int(-4, 4), b = r.int(1, 3)
      const value = p * b ** 3 + q * b ** 2 + s * b, text = poly([3 * p, 2 * q, s])
      return { prompt: t`Find $\int_0^{${b}} (${text})\,dx$.`, answer: value, data: [text, b],
        hint: t`Antiderivative term by term: $x^n \to x^{n+1}/(n+1)$.`, solution: t`$F(x) = ${poly([p, q, s, 0])}$. $F(${b}) - F(0)$ = **${fmt(value)}**.` }
    },
    verify: ([text, b], E) => E.definite(text, 'x', 0, b) },
  { id: 'g-substitution', module: M(13), title: 'Integrate by substitution',
    make(r) {
      const c = r.pick([1, 4, 9, 16]), b = r.int(1, 4), value = 0.5 * Math.log((b * b + c) / c)
      return { prompt: t`Find $\int_0^{${b}} \dfrac{x}{x^2 + ${c}}\,dx$ to 4 decimal places.`, answer: value, tolerance: 1e-4, data: [c, b],
        hint: t`$u = x^2 + ${c}$, so $x\,dx = \tfrac12 du$; the limits become ${c} and ${b * b + c}.`, solution: t`$\tfrac12 \int_{${c}}^{${b * b + c}} \tfrac{du}{u} = \tfrac12 \ln \tfrac{${b * b + c}}{${c}}$ ≈ **${fmt(value)}**.` }
    },
    verify: ([c, b], E) => E.simpson(x => x / (x * x + c), 0, b, 200) },

  { id: 'g-improper', module: M(14), title: 'An improper integral',
    make(r) {
      const p = r.int(2, 6)
      return { prompt: t`Find $\int_1^\infty x^{-${p}}\,dx$.`, answer: 1 / (p - 1), tolerance: 1e-4, data: [p],
        hint: t`Integrate to b, then let b → ∞.`, solution: t`$\left[\dfrac{x^{${1 - p}}}{${1 - p}}\right]_1^b \to 0 - \dfrac{1}{${1 - p}}$ = **${frac(1, p - 1)}**.` }
    },
    verify: ([p], E) => E.toInfinity(x => x ** -p, 1) },
  { id: 'g-work', module: M(14), title: 'Work stretching a spring',
    make(r) {
      const k = r.pick([20, 40, 50, 80, 100]), a = r.pick([0, 0.1, 0.2]), b = r.pick([0.3, 0.4, 0.5])
      return { prompt: t`A spring with k = ${k} N/m is stretched from ${a} m to ${b} m beyond its rest length. How many joules?`, answer: (k / 2) * (b * b - a * a), tolerance: 1e-4, data: [k, a, b],
        hint: t`$W = \int ${k}x\,dx$ from ${a} to ${b}.`, solution: t`$\left[${k / 2}x^2\right]_{${a}}^{${b}} = ${k / 2}(${fmt(b * b)} - ${fmt(a * a)})$ = **${fmt((k / 2) * (b * b - a * a))}** J.` }
    },
    verify: ([k, a, b], E) => E.simpson(x => k * x, a, b, 10) },

  { id: 'g-param-slope', module: M(15), title: 'Slope of a parametric curve',
    make(r) {
      for (;;) {
        const a = r.int(-3, 3), t0 = r.nz(-2, 3)
        if (2 * t0 + a === 0) continue
        const m = (3 * t0 * t0) / (2 * t0 + a)
        return { prompt: t`For $x = ${poly([1, a, 0], 't')}$, $y = t^3$, find dy/dx at t = ${t0}.`, answer: m, tolerance: 1e-4, data: [a, t0],
          hint: t`dy/dx = (dy/dt)/(dx/dt).`, solution: t`dy/dt = $3t^2 = ${3 * t0 * t0}$, dx/dt = $2t ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${2 * t0 + a}$. dy/dx = **${frac(3 * t0 * t0, 2 * t0 + a)}**.` }
      }
    },
    verify: ([a, t0], E) => E.parametricSlope(t => t * t + a * t, t => t ** 3, t0) },

  { id: 'g-geometric', module: M(16), title: 'Sum a geometric series',
    make(r) {
      const a = r.int(1, 9), k = r.int(2, 6), sign = r.sign()
      const ratio = sign / k, S = a / (1 - ratio)
      return { prompt: t`Sum $${a} ${sign < 0 ? '-' : '+'} \dfrac{${a}}{${k}} + \dfrac{${a}}{${k * k}} ${sign < 0 ? '-' : '+'} \cdots$ (ratio ${frac(sign, k)}).`, answer: S, tolerance: 1e-4, data: [a, ratio],
        hint: t`$S = \dfrac{a}{1 - r}$ when |r| < 1.`, solution: t`$\dfrac{${a}}{1 - (${frac(sign, k)})} = \dfrac{${a}}{${frac(k - sign, k)}}$ = **${frac(a * k, k - sign)}**.` }
    },
    verify: ([a, ratio], E) => E.geometricSum(a, ratio) },

  { id: 'g-taylor', module: M(17), title: 'A Taylor coefficient',
    make(r) {
      const a = r.nz(-3, 3), n = r.int(2, 4), f = [1, 1, 2, 6, 24][n], c = a ** n / f
      return { prompt: t`What is the coefficient of $x^${n}$ in the Maclaurin series of $e^{${a}x}$?`, answer: c, tolerance: 1e-6, data: [a, n],
        hint: t`Put ${a}x into $e^u = \sum u^k/k!$.`, solution: t`$\dfrac{(${a}x)^${n}}{${n}!}$ has coefficient $\dfrac{${a ** n}}{${f}}$ = **${frac(a ** n, f)}**.` }
    },
    verify: ([a, n], E) => E.taylorCoefficients(`exp(${a}x)`, 'x', 0, n)[n] },

  { id: 'g-triangle', module: M(18), title: 'Area of a triangle with vectors',
    make(r) {
      const p = [r.int(-3, 3), r.int(-3, 3)], q = [r.int(-3, 5), r.int(-3, 5)], s = [r.int(-3, 5), r.int(-3, 5)]
      const u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - p[0], s[1] - p[1]], c = u[0] * v[1] - u[1] * v[0]
      if (c === 0) return this.make(r)
      return { prompt: t`Find the area of the triangle with corners (${p}), (${q}), (${s}).`, answer: Math.abs(c) / 2, data: [u, v],
        hint: t`Edges from the first corner: (${u}) and (${v}). Parallelogram area = |u₁v₂ − u₂v₁|.`, solution: t`$|${u[0]} \cdot ${v[1]} - (${u[1]}) \cdot (${v[0]})| = ${Math.abs(c)}$; half of it: **${fmt(Math.abs(c) / 2)}**.` }
    },
    verify: ([u, v], E) => Math.abs(E.cross2(u, v)) / 2 },

  { id: 'g-matmul', module: M(19), title: 'An entry of a product',
    make(r) {
      const A = [[r.int(-3, 4), r.int(-3, 4)], [r.int(-3, 4), r.int(-3, 4)]], B = [[r.int(-3, 4), r.int(-3, 4)], [r.int(-3, 4), r.int(-3, 4)]]
      const i = r.int(0, 1), j = r.int(0, 1), v = A[i][0] * B[0][j] + A[i][1] * B[1][j]
      return { prompt: t`A = ${mat(A)}, B = ${mat(B)}. What is the entry in row ${i + 1}, column ${j + 1} of AB?`, answer: v, data: [A, B, i, j],
        hint: t`Row ${i + 1} of A · column ${j + 1} of B.`, solution: t`(${A[i]}) · (${B[0][j]}, ${B[1][j]}) = ${A[i][0] * B[0][j]} + (${A[i][1] * B[1][j]}) = **${fmt(v)}**.` }
    },
    verify: ([A, B, i, j], E) => E.matMul(A, B)[i][j] },

  { id: 'g-system', module: M(20), title: 'Solve a system by elimination',
    make(r) {
      for (;;) {
        const x = r.int(-4, 5), y = r.int(-4, 5), A = [[r.nz(-3, 4), r.nz(-3, 4)], [r.nz(-3, 4), r.nz(-3, 4)]]
        const det = A[0][0] * A[1][1] - A[0][1] * A[1][0]
        if (!det) continue
        const b = [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y]
        return { prompt: t`Solve ${A[0][0]}x + (${A[0][1]})y = ${b[0]}, ${A[1][0]}x + (${A[1][1]})y = ${b[1]}. What is y?`, answer: y, data: [A, b],
          hint: t`Eliminate x: multiply the first by ${A[1][0]}, the second by ${A[0][0]}, subtract.`,
          solution: t`$(${A[0][1]} \cdot ${A[1][0]} - ${A[1][1]} \cdot ${A[0][0]})y = ${b[0]} \cdot ${A[1][0]} - ${b[1]} \cdot ${A[0][0]}$, so $${-det}y = ${b[0] * A[1][0] - b[1] * A[0][0]}$ and y = **${fmt(y)}** (x = ${x}).` }
      }
    },
    verify: ([A, b], E) => E.solveSystem(A, b)[1] },

  { id: 'g-det', module: M(21), title: 'A 3 × 3 determinant',
    make(r) {
      const A = [0, 1, 2].map(() => [r.int(-3, 4), r.int(-3, 4), r.int(-3, 4)])
      const m = (i, j) => { const rows = A.filter((_, k) => k !== i).map(row => row.filter((_, l) => l !== j)); return rows[0][0] * rows[1][1] - rows[0][1] * rows[1][0] }
      const d = A[0][0] * m(0, 0) - A[0][1] * m(0, 1) + A[0][2] * m(0, 2)
      return { prompt: t`Find det ${mat(A)} by expanding along the first row.`, answer: d, data: [A],
        hint: t`Signs + − +; each minor is the 2 × 2 determinant left after deleting that row and column.`,
        solution: t`$${A[0][0]} \cdot (${m(0, 0)}) - (${A[0][1]}) \cdot (${m(0, 1)}) + (${A[0][2]}) \cdot (${m(0, 2)})$ = **${fmt(d)}**.` }
    },
    verify: ([A], E) => E.determinant(A) },

  { id: 'g-fit', module: M(22), title: 'Least-squares slope',
    make(r) {
      const ys = [r.int(-3, 5), r.int(-3, 7), r.int(-2, 9), r.int(0, 11)], mean = ys.reduce((a, b) => a + b) / 4
      const dx = [-1.5, -0.5, 0.5, 1.5], sxy = dx.reduce((s, d, i) => s + d * (ys[i] - mean), 0), m = sxy / 5
      return { prompt: t`Fit a line to (0, ${ys[0]}), (1, ${ys[1]}), (2, ${ys[2]}), (3, ${ys[3]}) by least squares. What is its slope?`, answer: m, tolerance: 1e-4, data: [ys],
        hint: t`x̄ = 1.5, so the x deviations are −1.5, −0.5, 0.5, 1.5 and Sxx = 5. Slope = Sxy/Sxx.`,
        solution: t`ȳ = ${fmt(mean)}. Sxy = ${dx.map((d, i) => `(${d})(${fmt(ys[i] - mean)})`).join(' + ')} = ${fmt(sxy)}. m = ${fmt(sxy)}/5 = **${fmt(m)}**.` }
    },
    verify: ([ys], E) => E.fitLine(ys.map((y, x) => [x, y])).m },

  { id: 'g-eigen', module: M(23), title: 'Eigenvalues of a 2 × 2 matrix',
    make(r) {
      for (;;) {
        const l1 = r.int(-3, 7), l2 = r.int(-4, 6, [l1]), a = r.int(-3, 6), d = l1 + l2 - a, need = a * d - l1 * l2
        const bs = [1, 2, 3, -1, -2, -3].filter(b => need % b === 0)
        const b = need === 0 ? r.pick([1, 2]) : bs.length ? r.pick(bs) : 0, c = need === 0 ? 0 : need / b
        if (!b) continue
        const A = [[a, b], [c, d]], big = Math.max(l1, l2)
        return { prompt: t`Find the eigenvalues of ${mat(A)}. Give the larger.`, answer: big, data: [A],
          hint: t`$\lambda^2 - (\text{trace})\lambda + \det = 0$, with trace ${l1 + l2} and det ${l1 * l2}.`,
          solution: t`$\lambda^2 - (${l1 + l2})\lambda + (${l1 * l2}) = (\lambda - (${Math.min(l1, l2)}))(\lambda - (${big})) = 0$. Larger: **${fmt(big)}**.` }
      }
    },
    verify: ([A], E) => Math.max(...E.eigenvalues(A)) },

  { id: 'g-distance3', module: M(24), title: 'Distance in space',
    make(r) {
      const [a, b, c, d] = r.pick(QUADS), p = [a * r.sign(), b * r.sign(), c * r.sign()]
      return { prompt: t`How far is (${p.join(', ')}) from the origin?`, answer: d, data: [p],
        hint: t`$\sqrt{x^2 + y^2 + z^2}$.`, solution: t`$\sqrt{${a * a} + ${b * b} + ${c * c}} = \sqrt{${d * d}}$ = **${d}**.` }
    },
    verify: ([p]) => Math.hypot(...p) },

  { id: 'g-hill', module: M(25), title: 'Top of a hill',
    make(r) {
      const p = r.int(-3, 3), q = r.int(-3, 3), k = r.int(1, 3), top = r.int(10, 60)
      const c0 = top - p * p - k * q * q
      return { prompt: t`$T = ${c0} - x^2 ${2 * p < 0 ? '-' : '+'} ${Math.abs(2 * p)}x - ${k === 1 ? '' : k}y^2 ${2 * k * q < 0 ? '-' : '+'} ${Math.abs(2 * k * q)}y$. Where both partial derivatives are 0, what is T?`, answer: top, data: [c0, p, q, k],
        hint: t`$T_x = -2x ${2 * p < 0 ? '-' : '+'} ${Math.abs(2 * p)}$, $T_y = -${2 * k}y ${2 * k * q < 0 ? '-' : '+'} ${Math.abs(2 * k * q)}$.`,
        solution: t`x = ${p}, y = ${q}. $T = ${c0} - ${p * p} + ${2 * p * p} - ${k * q * q} + ${2 * k * q * q}$ = **${top}**.` }
    },
    verify: ([c0, p, q, k]) => { let best = -Infinity; for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) best = Math.max(best, c0 - x * x + 2 * p * x - k * y * y + 2 * k * q * y); return best } },

  { id: 'g-partial', module: M(26), title: 'A partial derivative',
    make(r) {
      const a = r.int(2, 4), b = r.int(1, 3), x0 = r.int(-2, 2), y0 = r.nz(-2, 2), v = a * x0 ** (a - 1) * y0 ** b
      return { prompt: t`f = $x^${a}y^${b}$. Find $f_x$ at (${x0}, ${y0}).`, answer: v, data: [a, b, x0, y0],
        hint: t`Treat y as a constant: $f_x = ${a}x^${a - 1}y^${b}$.`, solution: t`$${a} \cdot (${x0})^${a - 1} \cdot (${y0})^${b}$ = **${fmt(v)}**.` }
    },
    verify: ([a, b, x0, y0], E) => E.gradient((x, y) => x ** a * y ** b, x0, y0)[0] },

  { id: 'g-fence', module: M(27), title: 'Lagrange: best pen against a wall',
    make(r) {
      const P = 4 * r.int(5, 30)
      return { prompt: t`A rectangular pen against a wall uses ${P} m of fence for three sides: 2x + y = ${P}. What is the largest area?`, answer: P * P / 8, data: [P],
        hint: t`$\nabla(xy) = \lambda\nabla(2x + y)$ gives y = 2x.`, solution: t`$2x + 2x = ${P}$: x = ${P / 4}, y = ${P / 2}. Area **${P * P / 8}** m².` }
    },
    verify: ([P]) => { let best = 0; for (let x = 0; x <= P / 2; x += 0.5) best = Math.max(best, x * (P - 2 * x)); return best } },

  { id: 'g-double', module: M(28), title: 'A double integral',
    make(r) {
      const a = r.int(1, 4), b = r.int(1, 4), v = a * b * (a + b) / 2
      return { prompt: t`Find $\int_0^{${a}}\int_0^{${b}} (x + y)\,dy\,dx$.`, answer: v, data: [a, b],
        hint: t`Inner integral in y: $xy + y^2/2$ from 0 to ${b}.`, solution: t`Inner: $${b}x + ${fmt(b * b / 2)}$. Outer: $\left[${fmt(b / 2)}x^2 + ${fmt(b * b / 2)}x\right]_0^{${a}}$ = **${fmt(v)}**.` }
    },
    verify: ([a, b], E) => E.doubleIntegral((x, y) => x + y, 0, a, 0, b) },

  { id: 'g-flux', module: M(29), title: 'Flux by the divergence theorem',
    make(r) {
      const R = r.int(1, 4), k = r.int(1, 3)
      return { prompt: t`Find the flux of F = (${k}x, ${k}y) out of the circle of radius ${R}.`, answer: 2 * k * Math.PI * R * R, tolerance: 1e-4, data: [R, k],
        hint: t`Divergence theorem: flux = ∫∫ div F dA, and div F = ${k} + ${k}.`, solution: t`div F = ${2 * k}; area ${R * R}π. Flux $= ${2 * k} \cdot ${R * R}\pi$ ≈ **${fmt(2 * k * Math.PI * R * R)}**.` }
    },
    verify: ([R, k], E) => E.flux((x, y) => [k * x, k * y], s => [R * Math.cos(s), R * Math.sin(s)], 0, 2 * Math.PI) },

  { id: 'g-euler', module: M(30), title: 'Two Euler steps',
    make(r) {
      const y0 = r.int(0, 3), h = r.pick([0.5, 0.25, 1])
      const y1 = y0 + h * (0 + y0), y2 = y1 + h * (h + y1)
      return { prompt: t`y′ = x + y, y(0) = ${y0}. Take two Euler steps of h = ${h}. What is y at x = ${2 * h}?`, answer: y2, data: [y0, h],
        hint: t`$y_{new} = y + h(x + y)$.`, solution: t`Step 1: $${y0} + ${h}(0 + ${y0}) = ${fmt(y1)}$. Step 2: $${fmt(y1)} + ${h}(${h} + ${fmt(y1)})$ = **${fmt(y2)}**.` }
    },
    verify: ([y0, h], E) => E.solveODE(E.eulerStep, (x, y) => x + y, 0, y0, 2 * h, 2).at(-1)[1] },

  { id: 'g-linear-ode', module: M(31), title: 'A linear equation by integrating factor',
    make(r) {
      const a = r.int(1, 4), b = r.int(1, 8), x1 = r.pick([0.5, 1, 2]), v = (b / a) * (1 - Math.exp(-a * x1))
      return { prompt: t`Solve y′ + ${a}y = ${b}, y(0) = 0. What is y(${x1})?`, answer: v, tolerance: 1e-4, data: [a, b, x1],
        hint: t`Integrating factor $e^{${a}x}$: $(ye^{${a}x})' = ${b}e^{${a}x}$.`, solution: t`$y = ${frac(b, a)}(1 - e^{-${a}x})$. At ${x1}: ≈ **${fmt(v)}**.` }
    },
    verify: ([a, b, x1], E) => E.linearSolution(() => a, () => b, 0, 0)(x1) },

  { id: 'g-period', module: M(32), title: 'Period of a spring',
    make(r) {
      const m = r.int(1, 4), k = r.pick([1, 4, 9, 16, 25, 36]) * m, w = Math.sqrt(k / m)
      return { prompt: t`A ${m} kg mass on a spring of stiffness ${k} N/m, no friction. What is the period?`, answer: 2 * Math.PI / w, tolerance: 1e-4, data: [m, k],
        hint: t`Characteristic equation $${m}r^2 + ${k} = 0$: $r = \pm i\omega$.`, solution: t`$\omega = \sqrt{${k}/${m}} = ${w}$. Period $2\pi/${w}$ ≈ **${fmt(2 * Math.PI / w)}** s.` }
    },
    verify: ([m, k], E) => 2 * Math.PI / E.charRoots(m, 0, k).im },

  { id: 'g-complex', module: M(33), title: 'Multiply complex numbers',
    make(r) {
      const a = r.int(-4, 4), b = r.nz(-4, 4), c = r.int(-4, 4), d = r.nz(-4, 4)
      return { prompt: t`What is the real part of (${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)}i)(${c} ${d < 0 ? '−' : '+'} ${Math.abs(d)}i)?`, answer: a * c - b * d, data: [a, b, c, d],
        hint: t`Expand; $i^2 = -1$ turns the bd term real.`, solution: t`Real part $= ac - bd = ${a * c} - (${b * d})$ = **${fmt(a * c - b * d)}**.` }
    },
    verify: ([a, b, c, d], E) => E.cmul([a, b], [c, d])[0] },

  { id: 'g-cmd-zeros', module: M(34), title: 'Roots of a factored cubic',
    make(r) {
      const p = r.int(-5, 5), q = r.int(-5, 5, [p]), s = r.int(-5, 5, [p, q])
      const c2 = -(p + q + s), c1 = p * q + q * s + p * s, c0 = -p * q * s
      return { prompt: t`$${poly([1, c2, c1, c0])} = (x - (${p}))(x - (${q}))(x - (${s}))$. What is the largest zero?`, answer: Math.max(p, q, s), data: [[1, c2, c1, c0]],
        hint: t`Each factor is zero at one x.`, solution: t`Zeros ${p}, ${q}, ${s}; the largest is **${Math.max(p, q, s)}**.` }
    },
    verify: ([c], E) => Math.max(...E.roots(x => ((x + c[1]) * x + c[2]) * x + c[3], VIEW)) },

  { id: 'g-cmd-ode', module: M(35), title: 'Growth equation',
    make(r) {
      const c = r.int(1, 5), x1 = r.pick([0.5, 1, 2])
      return { prompt: t`Solve y′ = y, y(0) = ${c}, and give y(${x1}).`, answer: c * Math.exp(x1), tolerance: 1e-4, data: [c, x1],
        hint: t`Separate: dy/y = dx, so y = $Ce^x$.`, solution: t`$y = ${c}e^x$, so $y(${x1}) = ${c}e^{${x1}}$ ≈ **${fmt(c * Math.exp(x1))}**.` }
    },
    verify: ([c, x1], E) => E.run(`odeSolve(y, 0, ${c}, ${x1})`, {}) },
]

/** Everything the Review tab can ask: the toolkit skills first, then the modules. */
/** Every module generator: the core ones, the physics, workshop and extras (practice-physics.js), then discrete maths. */
export const MODULE_GENERATORS = [...CORE_GENERATORS, ...PHYSICS_GENERATORS, ...DISCRETE_GENERATORS]

export const ALL_GENERATORS = [...TOOLKIT_GENERATORS, ...MODULE_GENERATORS]
