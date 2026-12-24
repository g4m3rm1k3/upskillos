// The by-hand toolkit: the school algebra and trigonometry the lab assumes. Each skill has the rules,
// one worked example, and a generator for endless practice (also used by the start-here check and
// the Review tab). Text is Markdown with $…$ maths.
import { fmt, frac, gcd, lcm, pn, poly, term } from './practice-core.js'

const t = String.raw

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]
const ANGLES = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]
const EXACT = { 0: ['0', 0], 30: ['\\tfrac12', 0.5], 45: ['\\tfrac{\\sqrt2}{2}', Math.SQRT1_2], 60: ['\\tfrac{\\sqrt3}{2}', Math.sqrt(3) / 2], 90: ['1', 1] }

export const SKILLS = [
  {
    id: 'fractions', title: 'Fractions',
    rules: [t`To add, use a common denominator: $\dfrac ab + \dfrac cd = \dfrac{ad + bc}{bd}$, or use the lowest common multiple of b and d to keep numbers small.`, t`To divide, flip the second and multiply: $\dfrac ab \div \dfrac cd = \dfrac ab \cdot \dfrac dc$.`, t`Cancel common factors at the end, top and bottom.`],
    example: t`$\dfrac23 + \dfrac14$: the common denominator is 12, so $\dfrac{8}{12} + \dfrac{3}{12} = \dfrac{11}{12}$.`,
    gen: {
      id: 'tk-fractions', title: 'Add or divide fractions',
      make(r) {
        const b = r.int(2, 9), d = r.int(2, 9, [b]), a = r.int(1, b + 3), c = r.int(1, d + 3)
        if (r.next() < 0.6) {
          const L = lcm(b, d), top = a * (L / b) + c * (L / d)
          return { prompt: t`Work out $\dfrac{${a}}{${b}} + \dfrac{${c}}{${d}}$ as a fraction.`, answer: top / L, data: [a, b, c, d, '+'],
            hint: t`Common denominator: the lowest common multiple of ${b} and ${d} is ${L}.`,
            solution: t`$\dfrac{${a * (L / b)}}{${L}} + \dfrac{${c * (L / d)}}{${L}} = \dfrac{${top}}{${L}}$ = **${frac(top, L)}**.` }
        }
        return { prompt: t`Work out $\dfrac{${a}}{${b}} \div \dfrac{${c}}{${d}}$ as a fraction.`, answer: (a * d) / (b * c), data: [a, b, c, d, '/'],
          hint: t`Flip the second fraction and multiply.`,
          solution: t`$\dfrac{${a}}{${b}} \cdot \dfrac{${d}}{${c}} = \dfrac{${a * d}}{${b * c}}$ = **${frac(a * d, b * c)}**.` }
      },
      verify: ([a, b, c, d, op]) => (op === '+' ? a / b + c / d : a / b / (c / d)),
    },
  },
  {
    id: 'powers', title: 'Powers and exponent rules',
    rules: [t`$x^a \cdot x^b = x^{a+b}$, $\ x^a / x^b = x^{a-b}$, $\ (x^a)^b = x^{ab}$.`, t`$x^{-n} = 1/x^n$, $\ x^{1/2} = \sqrt x$, $\ x^0 = 1$.`, t`Write roots and reciprocals as powers first; then the rules do the work.`],
    example: t`$\dfrac{x^3 \sqrt x}{x^{-2}} = x^{3 + 1/2 - (-2)} = x^{5.5}$.`,
    gen: {
      id: 'tk-powers', title: 'Exponent rules',
      make(r) {
        const a = r.nz(-4, 6), b = r.nz(-3, 5), c = r.nz(-4, 5)
        if (r.next() < 0.5) {
          const n = a + b - c
          return { prompt: t`Write $\dfrac{x^{${a}} \cdot x^{${b}}}{x^{${c}}}$ as one power $x^n$. What is n?`, answer: n, data: [a, b, c, 0],
            hint: t`Multiplying adds exponents; dividing subtracts.`, solution: t`$n = ${a} + (${b}) - (${c})$ = **${fmt(n)}**.` }
        }
        const n = a * b + c
        return { prompt: t`Write $(x^{${a}})^{${b}} \cdot x^{${c}}$ as one power $x^n$. What is n?`, answer: n, data: [a, b, c, 1],
          hint: t`A power of a power multiplies the exponents.`, solution: t`$(x^{${a}})^{${b}} = x^{${a * b}}$, then add ${c}: $n$ = **${fmt(n)}**.` }
      },
      verify: ([a, b, c, kind]) => Math.log(kind ? (1.7 ** a) ** b * 1.7 ** c : 1.7 ** a * 1.7 ** b / 1.7 ** c) / Math.log(1.7),
    },
  },
  {
    id: 'linear', title: 'Solving linear equations',
    rules: [t`Do the same thing to both sides. Collect the x terms on one side and the numbers on the other.`, t`Then divide by the coefficient of x. Check by putting the answer back in.`],
    example: t`$5x - 3 = 2x + 9$: subtract 2x, add 3: $3x = 12$, so $x = 4$.`,
    gen: {
      id: 'tk-linear', title: 'Solve a linear equation',
      make(r) {
        const x = r.int(-6, 9), a = r.nz(-5, 8), c = r.nz(-5, 8, [a]), b = r.int(-12, 12), d = a * x + b - c * x
        return { prompt: t`Solve $${poly([a, b])} = ${poly([c, d])}$ for x.`, answer: x, data: [a, b, c, d],
          hint: t`Move the x terms to the left and the numbers to the right.`,
          solution: t`$${fmt(a)}x - (${fmt(c)})x = ${fmt(d)} - (${fmt(b)})$, so $${fmt(a - c)}x = ${fmt(d - b)}$ and x = **${fmt(x)}**.` }
      },
      verify: ([a, b, c, d]) => (d - b) / (a - c),
    },
  },
  {
    id: 'factoring', title: 'Factoring quadratics',
    rules: [t`$x^2 + bx + c = (x - p)(x - q)$ when $p + q = -b$ and $pq = c$: look for two numbers that multiply to c and add to −b.`, t`Each factor gives a root: x = p and x = q.`, t`Special shapes: $x^2 - a^2 = (x - a)(x + a)$ and $x^2 \pm 2ax + a^2 = (x \pm a)^2$.`],
    example: t`$x^2 - x - 6$: two numbers multiplying to −6 and adding to 1 are 3 and −2, so $(x - 3)(x + 2)$, roots 3 and −2.`,
    gen: {
      id: 'tk-factoring', title: 'Factor and find roots',
      make(r) {
        const p = r.int(-9, 9), q = r.int(-9, 9, [p])
        const big = Math.max(p, q), small = Math.min(p, q)
        return { prompt: t`Factor $${poly([1, -(p + q), p * q])}$ and give its larger root.`, answer: big, data: [p, q],
          hint: t`Find two numbers that multiply to ${fmt(p * q)} and add to ${fmt(p + q)}.`,
          solution: t`${fmt(p)} and ${fmt(q)} work: $(x ${term(-p)})(x ${term(-q)})$. Roots ${fmt(small)} and ${fmt(big)}; the larger is **${fmt(big)}**.` }
      },
      verify: ([p, q]) => Math.max(p, q),
    },
  },
  {
    id: 'quadratic-formula', title: 'The quadratic formula',
    rules: [t`$ax^2 + bx + c = 0$ has roots $x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.`, t`The discriminant $b^2 - 4ac$ decides: positive, two roots; zero, one; negative, none that are real.`, t`It comes from completing the square, so use it when factoring does not work out.`],
    example: t`$x^2 - 2x - 1 = 0$: $x = \dfrac{2 \pm \sqrt{4 + 4}}{2} = 1 \pm \sqrt2$.`,
    gen: {
      id: 'tk-quadratic', title: 'Use the quadratic formula',
      make(r) {
        for (;;) {
          const a = r.int(1, 3), b = r.int(-7, 7), c = r.int(-8, 6), D = b * b - 4 * a * c
          if (D <= 0 || Number.isInteger(Math.sqrt(D))) continue
          const root = (-b + Math.sqrt(D)) / (2 * a)
          return { prompt: t`Solve $${poly([a, b, c])} = 0$. Give the larger root to 4 decimal places.`, answer: root, tolerance: 1e-4, data: [a, b, c],
            hint: t`Discriminant first: $b^2 - 4ac = ${fmt(b * b)} - (${fmt(4 * a * c)})$.`,
            solution: t`$b^2 - 4ac = ${D}$. $x = \dfrac{${fmt(-b)} + \sqrt{${D}}}{${2 * a}}$ ≈ **${fmt(root)}**.` }
        }
      },
      verify: ([a, b, c]) => (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a),
    },
  },
  {
    id: 'completing-square', title: 'Completing the square',
    rules: [t`$x^2 + 2hx + c = (x + h)^2 + (c - h^2)$: halve the x coefficient, square it, and correct the constant.`, t`The lowest value of $(x + h)^2 + k$ is k, at x = −h. This is the vertex of the parabola.`],
    example: t`$x^2 + 6x + 2 = (x + 3)^2 - 7$, so the lowest value is −7, at x = −3.`,
    gen: {
      id: 'tk-square', title: 'Complete the square',
      make(r) {
        const h = r.nz(-6, 6), c = r.int(-10, 15), k = c - h * h
        return { prompt: t`Complete the square for $${poly([1, 2 * h, c])}$. What is its lowest value?`, answer: k, data: [h, c],
          hint: t`Half of ${fmt(2 * h)} is ${fmt(h)}: start from $(x ${term(h)})^2$.`,
          solution: t`$(x ${term(h)})^2 = ${poly([1, 2 * h, h * h])}$, so the expression is $(x ${term(h)})^2 ${term(k)}$. Lowest value **${fmt(k)}**, at x = ${fmt(-h)}.` }
      },
      verify: ([h, c]) => { let lo = Infinity; for (let x = -20; x <= 20; x += 0.001) lo = Math.min(lo, x * x + 2 * h * x + c); return lo },
    },
  },
  {
    id: 'lines', title: 'Lines and slopes',
    rules: [t`Slope through two points: $m = \dfrac{y_2 - y_1}{x_2 - x_1}$ (rise over run).`, t`Line through $(x_1, y_1)$ with slope m: $y = y_1 + m(x - x_1)$. Its y-intercept is the value at x = 0.`],
    example: t`Through (1, 2) and (3, 8): $m = 6/2 = 3$, line $y = 2 + 3(x - 1) = 3x - 1$, intercept −1.`,
    gen: {
      id: 'tk-lines', title: 'Slope and intercept',
      make(r) {
        const x1 = r.int(-5, 5), x2 = r.int(-5, 6, [x1]), y1 = r.int(-8, 8), y2 = r.int(-8, 8)
        const m = (y2 - y1) / (x2 - x1), c = y1 - m * x1
        return { prompt: t`The line through (${fmt(x1)}, ${fmt(y1)}) and (${fmt(x2)}, ${fmt(y2)}): what is its y-intercept?`, answer: c, data: [x1, y1, x2, y2],
          hint: t`Slope first: $m = \dfrac{${fmt(y2)} - (${fmt(y1)})}{${fmt(x2)} - (${fmt(x1)})}$.`,
          solution: t`$m = ${frac(y2 - y1, x2 - x1)}$. At x = 0: $y = ${fmt(y1)} + m(0 - (${fmt(x1)}))$ = **${frac((y1 * (x2 - x1) - (y2 - y1) * x1), x2 - x1)}**.` }
      },
      verify: ([x1, y1, x2, y2]) => y1 + (y2 - y1) / (x2 - x1) * (0 - x1),
    },
  },
  {
    id: 'simultaneous', title: 'Two equations, two unknowns',
    rules: [t`Elimination: scale the equations so one unknown has the same coefficient, then subtract.`, t`Substitution: solve one equation for one unknown and put it into the other.`],
    example: t`$x + y = 5$, $x - y = 1$: adding gives $2x = 6$, so x = 3 and y = 2.`,
    gen: {
      id: 'tk-simultaneous', title: 'Solve a 2 × 2 system',
      make(r) {
        for (;;) {
          const x = r.int(-5, 6), y = r.int(-5, 6), a = r.nz(-4, 5), b = r.nz(-4, 5), c = r.nz(-4, 5), d = r.nz(-4, 5)
          const det = a * d - b * c
          if (!det) continue
          const e = a * x + b * y, f = c * x + d * y
          return { prompt: t`Solve $${poly([a, 0]).replace('x', 'x')} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y = ${e}$ and $${poly([c, 0])} ${d < 0 ? '-' : '+'} ${Math.abs(d) === 1 ? '' : Math.abs(d)}y = ${f}$. What is x?`, answer: x, data: [a, b, c, d, e, f],
            hint: t`Multiply the first by ${fmt(d)} and the second by ${fmt(b)}, then subtract to remove y.`,
            solution: t`$(${pn(a)} \cdot ${pn(d)} - ${pn(b)} \cdot ${pn(c)})x = ${pn(e)} \cdot ${pn(d)} - ${pn(b)} \cdot ${pn(f)}$, so $${fmt(det)}x = ${fmt(e * d - b * f)}$ and x = **${fmt(x)}** (then y = ${fmt(y)}).` }
        }
      },
      verify: ([a, b, c, d, e, f]) => (e * d - b * f) / (a * d - b * c),
    },
  },
  {
    id: 'logs', title: 'Logarithms and exponentials',
    rules: [t`$\ln$ undoes $e^x$: $\ln(e^x) = x$. In general $b^x = m$ means $x = \dfrac{\ln m}{\ln b}$.`, t`$\ln(ab) = \ln a + \ln b$, $\ \ln(a/b) = \ln a - \ln b$, $\ \ln(a^k) = k\ln a$.`, t`$\log_{10} x = \ln x / \ln 10$ (change of base). This calculator has ln, not log.`],
    example: t`$2^x = 10$: $x = \ln 10 / \ln 2 \approx 3.3219$.`,
    gen: {
      id: 'tk-logs', title: 'Logs and exponentials',
      make(r) {
        if (r.next() < 0.5) {
          const b = r.pick([2, 3, 5, 10]), m = r.int(2, 60)
          const x = Math.log(m) / Math.log(b)
          return { prompt: t`Solve $${b}^x = ${m}$. Give x to 4 decimal places.`, answer: x, tolerance: 1e-4, data: [0, b, m],
            hint: t`Take ln of both sides: $x \ln ${b} = \ln ${m}$.`, solution: t`$x = \dfrac{\ln ${m}}{\ln ${b}}$ ≈ **${fmt(x)}**.` }
        }
        const a = r.int(2, 9), b = r.int(2, 9), c = r.pick([2, 3, 4, 6])
        return { prompt: t`Write $\ln ${a} + \ln ${b} - \ln ${c}$ as $\ln N$. What is N?`, answer: (a * b) / c, data: [1, a * b, c],
          hint: t`Adding logs multiplies; subtracting divides.`, solution: t`$\ln \dfrac{${a} \cdot ${b}}{${c}}$, so N = **${frac(a * b, c)}**.` }
      },
      verify: ([kind, p, q]) => (kind ? p / q : Math.log(q) / Math.log(p)),
    },
  },
  {
    id: 'radians', title: 'Radians',
    rules: [t`A full turn is $2\pi$ radians = 360°, so 180° = π and 1° = π/180.`, t`Common ones: 30° = π/6, 45° = π/4, 60° = π/3, 90° = π/2.`, t`Calculus uses radians: the slope of sin x is cos x only when x is in radians.`],
    example: t`150° = 150 · π/180 = 5π/6 ≈ 2.618.`,
    gen: {
      id: 'tk-radians', title: 'Degrees to radians',
      make(r) {
        const d = 15 * r.int(1, 24), g = gcd(d, 180)
        return { prompt: t`Convert ${d}° to radians (as a multiple of π, or a decimal).`, answer: d * Math.PI / 180, tolerance: 1e-4, data: [d],
          hint: t`Multiply by π/180 and simplify the fraction.`,
          solution: t`$${d} \cdot \dfrac{\pi}{180} = \dfrac{${d / g}\pi}{${180 / g}}$ ≈ **${fmt(d * Math.PI / 180)}**.` }
      },
      verify: ([d]) => d / 57.29577951308232,
    },
  },
  {
    id: 'trig-exact', title: 'Exact values of sin, cos and tan',
    rules: [t`Read sin and cos from the unit circle: the point at angle θ is $(\cos\theta, \sin\theta)$.`, t`Values at 30°, 45°, 60°: sin is $\tfrac12, \tfrac{\sqrt2}{2}, \tfrac{\sqrt3}{2}$; cos is the same list backwards. $\tan = \sin/\cos$.`, t`For other angles, find the reference angle (to the nearest x-axis) and fix the sign by quadrant: x is negative on the left, y below.`],
    example: t`$\cos 150°$: reference angle 30°, on the left so negative: $-\tfrac{\sqrt3}{2}$.`,
    gen: {
      id: 'tk-trig-exact', title: 'Exact trig values',
      make(r) {
        const f = r.pick(['sin', 'cos', 'tan'])
        const angle = r.pick(ANGLES.filter(a => f !== 'tan' || (a !== 90 && a !== 270)))
        const ref = Math.min(angle % 180, 180 - (angle % 180))
        const rad = angle * Math.PI / 180
        const value = Number({ sin: Math.sin(rad), cos: Math.cos(rad), tan: Math.tan(rad) }[f].toFixed(12))
        const s = Math.sin(rad), c = Math.cos(rad)
        return { prompt: t`What is $${'\\' + f}\ ${angle}°$ exactly? (Answers like sqrt(3)/2 are fine.)`, answer: value, data: [f, angle],
          hint: t`The reference angle is ${ref}°. Which quadrant is ${angle}° in?`,
          solution: t`The point at ${angle}° is about (${fmt(c)}, ${fmt(s)}): reference angle ${ref}°, sin ${s < -1e-12 ? 'negative' : 'not negative'}, cos ${c < -1e-12 ? 'negative' : 'not negative'}. So $${'\\' + f}\ ${angle}°$ ≈ **${fmt(value)}**${f !== 'tan' && EXACT[ref] ? t` $= ${Math.abs(value) < 1e-12 ? '0' : (value < 0 ? '-' : '') + EXACT[f === 'sin' ? ref : 90 - ref][0]}$` : ''}.` }
      },
      verify: ([f, angle]) => Math[f](angle / 57.29577951308232),
    },
  },
  {
    id: 'trig-identities', title: 'Trig identities',
    rules: [t`$\sin^2\theta + \cos^2\theta = 1$ (Pythagoras on the unit circle).`, t`$\sin 2\theta = 2\sin\theta\cos\theta$, $\ \cos 2\theta = \cos^2\theta - \sin^2\theta$, $\ \tan\theta = \sin\theta/\cos\theta$.`, t`Given one ratio, draw the right triangle: its sides give the others; the quadrant gives the signs.`],
    example: t`$\sin\theta = \tfrac35$ with θ in the second quadrant: $\cos\theta = -\sqrt{1 - \tfrac{9}{25}} = -\tfrac45$, so $\sin 2\theta = 2 \cdot \tfrac35 \cdot (-\tfrac45) = -\tfrac{24}{25}$.`,
    gen: {
      id: 'tk-trig-identities', title: 'Use sin² + cos² = 1',
      make(r) {
        const [a, b, h] = r.pick(TRIPLES), second = r.next() < 0.5
        const sin = a / h, cos = (second ? -b : b) / h
        const ask = r.pick(['cos', 'sin2', 'tan'])
        const answer = ask === 'cos' ? cos : ask === 'sin2' ? 2 * sin * cos : sin / cos
        const what = { cos: t`$\cos\theta$`, sin2: t`$\sin 2\theta$`, tan: t`$\tan\theta$` }[ask]
        const final = { cos: frac(second ? -b : b, h), sin2: frac(2 * a * (second ? -b : b), h * h), tan: frac(a, second ? -b : b) }[ask]
        return { prompt: t`$\sin\theta = \tfrac{${a}}{${h}}$ with θ in the ${second ? 'second' : 'first'} quadrant. Find ${what}.`, answer, data: [a, b, h, second, ask],
          hint: t`$\cos^2\theta = 1 - \sin^2\theta = 1 - \tfrac{${a * a}}{${h * h}}$. In the ${second ? 'second quadrant cos is negative' : 'first quadrant cos is positive'}.`,
          solution: t`$\cos\theta = ${second ? '-' : ''}\tfrac{${b}}{${h}}$ (since ${a}² + ${b}² = ${h}²). Then ${what} = **${final}**.` }
      },
      verify: ([a, b, h, second, ask]) => { const th = second ? Math.PI - Math.asin(a / h) : Math.asin(a / h); return ask === 'cos' ? Math.cos(th) : ask === 'sin2' ? Math.sin(2 * th) : Math.tan(th) },
    },
  },
]

export const TOOLKIT_GENERATORS = SKILLS.map(s => ({ ...s.gen, skill: s.id }))

/** Which toolkit skills each module leans on, for "Needs" links on its problems. */
export const MODULE_SKILLS = {
  'Numbers and tokens': ['powers'],
  'Order of operations': ['powers', 'fractions'],
  'Names and functions': ['trig-exact', 'radians'],
  'The plane on a screen': ['fractions', 'lines'],
  'Drawing functions': ['lines', 'factoring'],
  'Roots and slopes': ['lines', 'factoring', 'quadratic-formula'],
  'Limits and continuity': ['factoring', 'fractions'],
  'The shape of a graph': ['factoring', 'quadratic-formula', 'powers'],
  'Areas under curves': ['powers', 'fractions', 'factoring'],
  'Exact derivatives': ['powers', 'fractions'],
  'Curves beyond y = f(x)': ['trig-exact', 'radians', 'completing-square'],
  'Implicit differentiation and related rates': ['linear', 'fractions'],
  'Antiderivatives: integrating exactly': ['powers', 'logs', 'fractions'],
  'Improper integrals and applications': ['powers', 'fractions'],
  'Calculus on parametric and polar curves': ['trig-identities', 'radians'],
  'Sequences and series': ['fractions', 'logs'],
  'Power series and Taylor polynomials': ['powers', 'fractions'],
  'Vectors and linear combinations': ['simultaneous', 'trig-exact'],
  'Matrices as transformations': ['trig-exact', 'simultaneous'],
  'Solving systems: elimination': ['simultaneous', 'linear'],
  'Determinants and inverses': ['fractions', 'factoring'],
  'Orthogonality and least squares': ['fractions', 'simultaneous'],
  'Eigenvalues and eigenvectors': ['factoring', 'quadratic-formula'],
  'Points in space': ['trig-exact', 'radians'],
  'Surfaces': ['completing-square'],
  'Partial derivatives and tangent planes': ['powers'],
  'Optimization in several variables': ['simultaneous', 'completing-square'],
  'Multiple integrals': ['powers', 'logs'],
  'Vector fields and the big theorems': ['powers'],
  'Slope fields and numerical solutions': ['factoring'],
  'Exact solutions and models': ['logs', 'fractions'],
  'Second-order equations and systems': ['quadratic-formula', 'simultaneous'],
  'Capstone: complex numbers and Fourier series': ['trig-exact', 'trig-identities'],
  'The finished calculator': ['factoring', 'powers'],
  'More commands: the whole course on the Calculator page': ['factoring', 'logs'],
}
