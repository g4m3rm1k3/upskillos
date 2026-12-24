// More commands: the tools of Parts 3 to 6 on the Calculator page. Each step adds one or two entries to
// COMMANDS in commands.js, a thin wrapper round a function built in an earlier module.
import { N_DERIV, ZEROS, D, SOLVE, commands } from './commands.js'

const M = 'More commands: the whole course on the Calculator page'

const BASE = [N_DERIV, ZEROS, D, SOLVE]
export const ANTI = `  antiDeriv: (args, memory) => integrate(args[0], args[1]),`
export const TAYLOR = `  taylor: (args, memory) => taylorText(args[0], args[1], calculate(args[3] || '0', memory), calculate(args[2], memory)),`
export const MATRIX = `  det: (args, memory) => determinant(JSON.parse(args.join(','))),
  inv: (args, memory) => inverse(JSON.parse(args.join(','))),
  eigVl: (args, memory) => eigenvalues(JSON.parse(args.join(','))),`
export const MULTI = `  grad: (args, memory) => gradient(makeFunction2(args[0], 'x', 'y', memory), calculate(args[1], memory), calculate(args[2], memory)),
  nInt2: (args, memory) => doubleIntegral(makeFunction2(args[0], 'x', 'y', memory), ...args.slice(1).map(a => calculate(a, memory))),`
export const ODE = `  odeSolve: (args, memory) => solveODE(rk4Step, makeFunction2(args[0], 'x', 'y', memory), calculate(args[1], memory), calculate(args[2], memory), calculate(args[3], memory), 200).at(-1)[1],`

export const moreCommands = [
  {
    id: 'gr-cmd-antideriv', module: M, title: 'antiDeriv: integrals as formulas', minutes: 10,
    objective: 'Add a CAS command that answers ∫ expr dx with a formula.',
    why: { title: 'The rest of the course, one line at a time', story: 'The finished calculator could differentiate exactly but only integrate numerically. Since then you have built an integrator, Taylor polynomials, matrices, multivariable tools and differential equation solvers. Each becomes a command the same way zeros did: read the arguments, call the tool. This module puts the whole course on the Calculator page.' },
    math: [
      'antiDeriv(expr, x) returns integrate(expr, x): an antiderivative as text, without the + C.',
      'Our integrator knows powers, the table (sin, cos, exp, …), substitution and parts. Anything else is answered with its honest "I don\'t know how to integrate … yet".',
    ],
    predict: { question: 'What should antiDeriv(x*exp(x^2), x) print?', answer: 'Something equal to e^(x²)/2, by substitution: (0.5 * exp(x ^ 2)).' },
    code: [{ replace: 'COMMANDS', code: commands(...BASE, ANTI) }],
    explain: [
      { code: ANTI.trim(), meaning: 'The symbolic integrator, behind a command name. The answer is text, shown as it is.' },
    ],
    tryIt: ['run("antiDeriv(x^3, x)", {})', 'run("antiDeriv(x*exp(x^2), x)", {})', 'run("antiDeriv(x*cos(x), x)", {})', 'run("antiDeriv(1/(1+x^2), x)", {})'],
    checks: [
      { call: 'run("antiDeriv(cos(x), x)", {})', expect: 'sin(x)', message: 'antiDeriv(cos(x), x) is sin(x).' },
      { call: 'run("antiDeriv(x*exp(x^2), x)", {})', expect: '(0.5 * exp(x ^ 2))', message: 'Substitution through the command.' },
    ],
    quiz: [
      { q: 'Why does antiDeriv not add "+ C"?', options: ['It returns one antiderivative; the family is that plus any constant', 'C is always 0', 'The parser cannot read C', 'It does add it'], answer: 0, why: 'A calculator gives a representative; you add + C when you write it down.' },
    ],
    recall: [
      { q: 'How does readCommand split "zeros(x^2 - 2, x)"?', a: 'Name before the first bracket; splitArgs splits the inside at commas at bracket depth 0.' },
      { q: 'What does integrate(text, v) try, in order?', a: 'Simple cases and powers, the table of known functions, linear inner functions, substitution, then integration by parts.' },
      { q: 'What does taylorText(text, v, a, n) return?', a: 'The Taylor polynomial of degree n about a, as text the calculator can read back.' },
      { q: 'What does solveODE(rk4Step, f, x0, y0, x1, n) return?', a: 'The RK4 points from x0 to x1; its last point holds y(x1).' },
    ],
  },
  {
    id: 'gr-cmd-taylor', module: M, title: 'taylor: polynomials on demand', minutes: 10,
    objective: 'Add taylor(expr, x, n, a) for the degree-n Taylor polynomial about a.',
    why: { title: 'The Nspire order of arguments', story: 'The TI-Nspire writes taylor(expression, variable, order, point), with the point optional. Ours matches, so the habit carries over. The polynomial is text, and you can paste it straight back into the Graphs page to see it hug the curve.' },
    math: [
      'taylor(expr, x, n, a) = taylorText(expr, x, a, n). Note the different order of a and n: the command follows the calculator convention, the function follows ours.',
      'If the point is left out, args[3] is undefined, and `args[3] || \'0\'` uses 0.',
    ],
    predict: { question: 'taylor(exp(x), x, 3)?', answer: '1 + x + x²/2 + x³/6, written with decimals: 0.5 and 0.1666….' },
    code: [{ replace: 'COMMANDS', code: commands(...BASE, ANTI, TAYLOR) }],
    explain: [
      { code: TAYLOR.trim(), meaning: 'Read the order and the point as expressions (so pi works), default the point to 0, and hand over in taylorText\'s order.' },
    ],
    tryIt: ['run("taylor(exp(x), x, 3)", {})', 'run("taylor(sin(x), x, 5)", {})', 'run("taylor(ln(x), x, 3, 1)", {})', 'run("taylor(cos(x), x, 4, pi)", {})'],
    checks: [
      { call: 'makeFunction(run("taylor(exp(x), x, 3)", {}), "x")(1)', expect: 1 + 1 + 1 / 2 + 1 / 6, tolerance: 1e-12, message: 'The cubic Taylor polynomial of eˣ at x = 1 is 1 + 1 + 1/2 + 1/6.' },
      { call: 'makeFunction(run("taylor(ln(x), x, 2, 1)", {}), "x")(1.5)', expect: 0.5 - 0.125, tolerance: 1e-12, message: 'About 1: (x − 1) − (x − 1)²/2.' },
    ],
    quiz: [
      { q: 'Why read n with calculate rather than Number?', options: ['So expressions such as 2*3 work, like every other argument', 'Number cannot read integers', 'It is faster', 'No reason'], answer: 0, why: 'Consistency: every number argument is an expression.' },
    ],
  },
  {
    id: 'gr-cmd-matrix', module: M, title: 'det, inv and eigVl: matrices on the Calculator page', minutes: 12,
    objective: 'Accept a matrix typed as [[1, 2], [3, 4]] and answer with its determinant, inverse or eigenvalues.',
    why: { title: 'A small trick with commas', story: 'splitArgs splits at commas outside round brackets, so [[1, 2], [3, 4]] arrives in pieces: "[[1", "2]", "[3", "4]]". Rather than teach splitArgs about square brackets, join the pieces back with commas: the text is exactly JSON, and JSON.parse turns it into the list of rows that Part 4\'s functions expect.' },
    math: [
      'A matrix is written row by row, as in Part 4: [[a, b], [c, d]].',
      'det → determinant, inv → inverse, eigVl → eigenvalues (the real ones, from the characteristic polynomial).',
    ],
    predict: { question: 'det([[1, 2], [3, 4]])? eigVl([[2, 1], [1, 2]])?', answer: '1·4 − 2·3 = −2. Eigenvalues 1 and 3.' },
    code: [{ replace: 'COMMANDS', code: commands(...BASE, ANTI, TAYLOR, MATRIX) }],
    explain: [
      { code: "  det: (args, memory) => determinant(JSON.parse(args.join(','))),", meaning: 'Glue the pieces back with commas, parse the JSON into rows, and take the determinant.' },
      { code: "  inv: (args, memory) => inverse(JSON.parse(args.join(','))),", meaning: 'The same for the inverse; a singular matrix throws its own error.' },
      { code: "  eigVl: (args, memory) => eigenvalues(JSON.parse(args.join(','))),", meaning: 'The real eigenvalues, as on the TI-Nspire\'s eigVl.' },
    ],
    tryIt: ['run("det([[1, 2], [3, 4]])", {})', 'run("inv([[4, 7], [2, 6]])", {})', 'run("eigVl([[2, 1], [1, 2]])", {})', 'run("det([[2, -1, 0], [1, 3, 2], [0, 1, 4]])", {})', 'run("inv([[1, 2], [2, 4]])", {})'],
    checks: [
      { call: 'run("det([[1, 2], [3, 4]])", {})', expect: -2, tolerance: 1e-12, message: 'det [[1, 2], [3, 4]] = −2.' },
      { call: 'run("inv([[4, 7], [2, 6]])", {})', expect: [[0.6, -0.7], [-0.2, 0.4]], tolerance: 1e-12, message: 'The 2 × 2 inverse formula.' },
      { call: 'run("eigVl([[2, 1], [1, 2]])", {})', expect: [1, 3], tolerance: 1e-9, message: 'Eigenvalues 1 and 3.' },
    ],
    quiz: [
      { q: 'Why not change splitArgs to count square brackets too?', options: ['Either works; joining keeps splitArgs simple and leaves the other commands untouched', 'splitArgs cannot be changed', 'JSON is faster', 'Square brackets are not allowed'], answer: 0, why: 'A small, local change is safer than one that every command depends on.' },
    ],
  },
  {
    id: 'gr-cmd-multi', module: M, title: 'grad and nInt2: two variables', minutes: 10,
    objective: 'Add commands for the gradient at a point and a double integral over a rectangle.',
    why: { title: 'Part 5 at your fingertips', story: 'Gradients and double integrals are what engineers reach for daily: the steepest direction on a terrain model, the volume of earth to move, the mass of a plate. With two more lines, the Calculator page computes both.' },
    math: [
      'grad(expr, a, b) returns [f_x, f_y] at (a, b), with expr in x and y.',
      'nInt2(expr, a, b, c, d) returns $\\int_a^b\\int_c^d f\\,dy\\,dx$. The four limits are read with calculate, and the spread `...` passes them on in order.',
    ],
    predict: { question: 'nInt2(x*y, 0, 2, 0, 3)?', answer: '9: (2²/2)(3²/2).' },
    code: [{ replace: 'COMMANDS', code: commands(...BASE, ANTI, TAYLOR, MATRIX, MULTI) }],
    explain: [
      { code: "  grad: (args, memory) => gradient(makeFunction2(args[0], 'x', 'y', memory), calculate(args[1], memory), calculate(args[2], memory)),", meaning: 'Turn the expression into a function of x and y, then call gradient at the point.' },
      { code: "  nInt2: (args, memory) => doubleIntegral(makeFunction2(args[0], 'x', 'y', memory), ...args.slice(1).map(a => calculate(a, memory))),", meaning: 'The function, then the four limits: slice(1) takes the arguments after the expression, map calculates each, and ... spreads them into doubleIntegral\'s a, b, c, d.' },
    ],
    tryIt: ['run("grad(x^2 + y^2, 1, 2)", {})', 'run("grad(sin(x)*cos(y), 0, 0)", {})', 'run("nInt2(x*y, 0, 2, 0, 3)", {})', 'run("nInt2(e^(-x^2-y^2), -5, 5, -5, 5)", {})'],
    checks: [
      { call: 'run("grad(x^2 + y^2, 1, 2)", {})', expect: [2, 4], tolerance: 1e-7, message: '∇(x² + y²) at (1, 2) is (2, 4).' },
      { call: 'run("nInt2(x*y, 0, 2, 0, 3)", {})', expect: 9, tolerance: 1e-9, message: '∫₀² ∫₀³ xy dy dx = 9.' },
    ],
    quiz: [
      { q: 'The last try-it gives about 3.14159. Which fact from the multiple integrals module is that?', options: ['∬ e^(−x²−y²) over the plane is π, so ∫ e^(−x²) dx = √π', 'The area of a circle', 'e^π', 'A coincidence'], answer: 0, why: 'Poisson\'s trick, on your calculator.' },
    ],
  },
  {
    id: 'gr-cmd-ode', module: M, title: 'odeSolve: differential equations', minutes: 12,
    objective: 'Add odeSolve(f, x0, y0, x1): the value at x1 of the solution of y′ = f(x, y) through (x0, y0).',
    why: { title: 'The last command', story: 'A calculator that solves differential equations would have astonished Euler, who did his by hand for weeks. Yours runs 200 steps of RK4 in an instant. With this command every part of the course, from parsing "2 + 3" to solving the laws of change, is on one page that you built and understand.' },
    math: [
      'odeSolve(f, x0, y0, x1) runs RK4 with 200 steps from (x0, y0) to x1 and returns the last y.',
      'f is written in x and y: odeSolve(x - y, 0, 1, 2) solves y′ = x − y.',
    ],
    predict: { question: 'odeSolve(y, 0, 1, 1)?', answer: 'e ≈ 2.718281828: y′ = y from 1.' },
    code: [{ replace: 'COMMANDS', code: commands(...BASE, ANTI, TAYLOR, MATRIX, MULTI, ODE) }],
    explain: [
      { code: ODE.trim(), meaning: 'Build f(x, y) from the text, read the three numbers, run solveODE with rk4Step and 200 steps, and take y from the last point.' },
    ],
    tryIt: ['run("odeSolve(y, 0, 1, 1)", {})', 'run("odeSolve(x - y, 0, 1, 2)", {})', 'run("odeSolve(-2*x*y, 0, 1, 1)", {})', 'run("odeSolve(y^2, 0, 1, 0.5)", {})'],
    checks: [
      { call: 'run("odeSolve(y, 0, 1, 1)", {})', expect: Math.E, tolerance: 1e-10, message: 'y′ = y from 1 gives e at x = 1.' },
      { call: 'run("odeSolve(x - y, 0, 1, 2)", {})', expect: 1 + 2 * Math.exp(-2), tolerance: 1e-9, message: 'y = x − 1 + 2e^(−x) at x = 2.' },
    ],
    quiz: [
      { q: 'odeSolve(y^2, 0, 1, 0.5) gives 2. What would odeSolve(y^2, 0, 1, 1.5) give, and why?', options: ['Nonsense or Infinity: the solution 1/(1 − x) blows up at x = 1', '3', '0', '−2'], answer: 0, why: 'No method can step through a blow-up; the exact solution tells you where it is.' },
    ],
    explainBack: { prompt: 'Explain how a single line such as odeSolve(x - y, 0, 1, 2) travels through the files you built, and why adding a command took one line.', model: 'The Calculator page passes the line to run in calculator.js. readCommand in commands.js sees a name before a bracket that is in COMMANDS, and splitArgs splits the inside at top-level commas into "x - y", "0", "1", "2". The odeSolve entry turns "x - y" into a function of x and y with makeFunction2 (tokenize, parse, evaluate), reads the numbers with calculate, and calls solveODE in ode.js with rk4Step for 200 steps; the last point\'s y is the answer. Adding a command takes one line because every tool was built as a small reusable function with plain inputs and outputs: the command only translates text into those inputs. The same pattern gives antiDeriv (symbolic.js), taylor (series.js), det, inv and eigVl (matrix.js, after JSON.parse of the rejoined arguments), grad and nInt2 (surfaces.js and multi.js).' },
  },
]
