// The calculator's Help menu: a short lesson per feature, each with examples that load into the
// calculator in one click. An example's `load` sets the calculator's state: `page` (calculator,
// graphs, graphs3d, simulation, geometry, matrix, logic, networks), `lines` (Calculator history; `name:=number` lines
// become sliders on Graphs), `functions` (up to four Graphs entries), `surface` and `mode3d` (surface
// or contours), `sim` (a Simulation setup), `geometry` (the Geometry page's objects), `matrix`, `logic` ({ formulas, conclusion }) and `network`
// ({ text, start, mode }).
// help-topics.test.js runs every example on the reference engine, so a broken one fails a test.
// This list grows with the lab: each new page or command adds its topic here.

export const HELP_TOPICS = [
  {
    id: 'order', group: 'Calculator', title: 'Order of operations',
    body: 'Powers first, then multiplication and division from left to right, then addition and subtraction. Brackets go before everything. A power binds tighter than a minus sign, so −3^2 is −(3^2) = −9. Stacked powers work from the top down: 2^3^2 is 2^9, not 8^2. Writing two things side by side multiplies them: 2pi and 3x are 2·π and 3·x.',
    examples: [
      { label: 'Brackets change the answer', explain: '2 + 3·4 = 14, but (2 + 3)·4 = 20.', load: { page: 'calculator', lines: ['2+3*4', '(2+3)*4'] } },
      { label: 'The minus sign and powers', explain: '−3^2 = −9 because the power goes first. Bracket it to square −3.', load: { page: 'calculator', lines: ['-3^2', '(-3)^2'] } },
      { label: 'Stacked powers', explain: '2^3^2 = 2^9 = 512. The top power is done first.', load: { page: 'calculator', lines: ['2^3^2', '(2^3)^2'] } },
      { label: 'Left to right', explain: '8/2·4 is (8/2)·4 = 16: division and multiplication share a level and go left to right.', load: { page: 'calculator', lines: ['8/2*4', '8/(2*4)'] } },
    ],
  },
  {
    id: 'variables', group: 'Calculator', title: 'Variables and ans',
    body: 'Store a number under a name with :=, as in r:=2. Later lines can use the name. ans is the previous answer, so you can carry a result on without retyping it. Redefining a name changes every later line that uses it. One catch: a name written right before a bracket, as in P(1+rate), is read as a function call. Put a * between them: P*(1+rate).',
    examples: [
      { label: 'Area of a circle', explain: 'Store the radius, then use it. ans/2 halves the area.', load: { page: 'calculator', lines: ['r:=2', 'pi r^2', 'ans/2'] } },
      { label: 'Volume of a cylinder', explain: 'V = πr²h. Change r or h and every line after it changes too.', load: { page: 'calculator', lines: ['r:=3', 'h:=10', 'pi r^2 h'] } },
      { label: 'Compound interest', explain: 'A = P(1 + r)^n for £1000 at 5% over 10 years. Note the * after P.', load: { page: 'calculator', lines: ['P:=1000', 'rate:=0.05', 'n:=10', 'P*(1+rate)^n'] } },
    ],
  },
  {
    id: 'functions', group: 'Calculator', title: 'Defining functions',
    body: 'f(x):=x^2-3x defines a function. f(5) evaluates it at 5. A function can use another one, which is composition: g(f(1)) means work out f(1), then put the result into g. A function machine takes an input and returns exactly one output.',
    examples: [
      { label: 'Evaluate a function', explain: 'f(5) = 25 − 15 = 10.', load: { page: 'calculator', lines: ['f(x):=x^2-3x', 'f(5)', 'f(-1)'] } },
      { label: 'Composition', explain: 'f(1) = −2, then g(−2) = √2.', load: { page: 'calculator', lines: ['f(x):=x^2-3x', 'g(x):=sqrt(x+4)', 'g(f(1))'] } },
      { label: 'Outside the domain', explain: '√ of a negative number is undefined, so g(−5) has no real value. The note under it says why.', load: { page: 'calculator', lines: ['g(x):=sqrt(x+4)', 'g(-5)'] } },
    ],
  },
  {
    id: 'derivatives', group: 'Calculus', title: 'Derivatives',
    body: 'The derivative is the slope of the curve at a point: how fast the output changes per unit of input. nDeriv(expression, x, a) estimates it numerically at x = a by taking a tiny step either side. d(expression, x) works out the exact formula with the derivative rules (power, product, chain).',
    examples: [
      { label: 'Slope at a point', explain: 'The slope of x³ at x = 2 is 3·2² = 12.', load: { page: 'calculator', lines: ['nDeriv(x^3, x, 2)'] } },
      { label: 'The exact derivative', explain: 'Product rule: (x³)′ sin x + x³ (sin x)′.', load: { page: 'calculator', lines: ['d(x^3 sin(x), x)'] } },
      { label: 'Chain rule', explain: 'The outside function differentiated, times the inside derivative: cos(x²)·2x.', load: { page: 'calculator', lines: ['d(sin(x^2), x)'] } },
      { label: 'See the slope on the graph', explain: 'Graph f and its derivative together: f′ is zero where f turns.', load: { page: 'graphs', functions: ['x^3/8 - 3x/2', '3x^2/8 - 3/2'] } },
    ],
  },
  {
    id: 'roots', group: 'Calculus', title: 'Roots and solving equations',
    body: 'zeros(expression, x) finds every x between −10 and 10 where the expression is 0, by looking for sign changes and then bisecting. solve(left = right, x) moves everything to one side and does the same. For an equation with no algebraic answer, such as cos x = x, this is the only way.',
    examples: [
      { label: 'Roots of a quadratic', explain: 'x² − 2 = 0 at x = ±√2.', load: { page: 'calculator', lines: ['zeros(x^2 - 2, x)'] } },
      { label: 'An equation with no formula', explain: 'cos x = x has one answer, near 0.739.', load: { page: 'calculator', lines: ['solve(cos(x) = x, x)'] } },
      { label: 'Where two graphs cross', explain: 'The crossing on the graph is the answer solve gives.', load: { page: 'graphs', functions: ['cos(x)', 'x'] } },
    ],
  },
  {
    id: 'integrals', group: 'Calculus', title: 'Integrals',
    body: 'integral(expression, x, a, b) is the signed area under the curve from a to b, worked out by Simpson\'s rule, which fits little parabolas under the curve. Area below the axis counts as negative. antiDeriv(expression, x) gives a formula F with F′ = the expression, and F(b) − F(a) is the same area.',
    examples: [
      { label: 'Area under x²', explain: 'From 0 to 3 the area is 3³/3 = 9.', load: { page: 'calculator', lines: ['integral(x^2, x, 0, 3)'] } },
      { label: 'Signed area', explain: 'sin x from 0 to 2π: the parts above and below cancel to 0.', load: { page: 'calculator', lines: ['integral(sin(x), x, 0, 2pi)'] } },
      { label: 'An antiderivative', explain: 'The chain rule run backwards: exp(x²)/2.', load: { page: 'calculator', lines: ['antiDeriv(x exp(x^2), x)'] } },
    ],
  },
  {
    id: 'extras', group: 'Calculator', title: 'Sums, fractions, bases and complex roots',
    body: 'sum(k^2, k, 1, 10) adds the expression for k = 1, 2, …, 10: the Σ of a textbook. frac turns a decimal answer back into an exact fraction. base writes a whole number in binary (base 2), hexadecimal (base 16) or any base up to 36. croots finds every root of a polynomial, including complex ones such as ±i that never show on a graph; give the degree as the third input.',
    examples: [
      { label: 'Gauss\'s sum', explain: '1 + 2 + … + 100 = 100·101/2 = 5050.', load: { page: 'calculator', lines: ['sum(k, k, 1, 100)', '100*101/2'] } },
      { label: 'A series that settles', explain: '1/1² + 1/2² + … gets close to π²/6 as the terms run on.', load: { page: 'calculator', lines: ['sum(1/k^2, k, 1, 1000)', 'pi^2/6'] } },
      { label: 'Exact fractions', explain: '1/3 + 1/4 = 7/12, and 0.375 = 3/8.', load: { page: 'calculator', lines: ['frac(1/3 + 1/4)', 'frac(0.375)'] } },
      { label: 'Binary and hex', explain: '13 is 1101 in binary; 255 is FF in hexadecimal, the largest two-digit hex number.', load: { page: 'calculator', lines: ['base(13, 2)', 'base(255, 16)'] } },
      { label: 'Complex roots', explain: 'x² + 2x + 5 never crosses the axis, yet has roots −1 ± 2i. x³ − 1 has three cube roots of 1.', load: { page: 'calculator', lines: ['croots(x^2 + 2x + 5, x, 2)', 'croots(x^3 - 1, x, 3)'] } },
    ],
  },
  {
    id: 'series', group: 'Calculus', title: 'Taylor polynomials',
    body: 'taylor(expression, x, n) is the polynomial of degree n that matches the function and its first n derivatives at 0 (or at a point you give as a fourth input). Near that point it is a very good copy; further away it drifts. Raising n makes the copy good for longer.',
    examples: [
      { label: 'sin x as a polynomial', explain: 'x − x³/6 + x⁵/120.', load: { page: 'calculator', lines: ['taylor(sin(x), x, 5)'] } },
      { label: 'Watch it fit, then drift', explain: 'The degree-5 polynomial hugs sin x near 0 and leaves it after about x = 3.', load: { page: 'graphs', functions: ['sin(x)', 'x - x^3/6 + x^5/120'] } },
    ],
  },
  {
    id: 'matrices', group: 'Linear algebra', title: 'Matrices',
    body: 'Write a matrix row by row: [[2, 1], [1, 3]]. det gives the determinant: how much the matrix scales area (0 means it squashes the plane flat and has no inverse). inv gives the inverse matrix, which undoes it. eigVl gives the eigenvalues: the stretch factors along the directions the matrix does not turn.',
    examples: [
      { label: 'Determinant', explain: '2·3 − 1·1 = 5.', load: { page: 'calculator', lines: ['det([[2, 1], [1, 3]])'] } },
      { label: 'Inverse', explain: 'For [[a, b], [c, d]], swap a and d, negate b and c, divide by the determinant.', load: { page: 'calculator', lines: ['inv([[4, 7], [2, 6]])'] } },
      { label: 'Eigenvalues', explain: 'They add to the trace (7) and multiply to the determinant (6): 1 and 6.', load: { page: 'calculator', lines: ['eigVl([[5, 2], [2, 2]])'] } },
    ],
  },
  {
    id: 'rowreduce', group: 'Linear algebra', title: 'Row reduction, step by step',
    body: 'The Matrix page (1.6) reduces a matrix one row operation at a time: swap two rows, divide a row by its pivot, subtract a multiple of the pivot row from the others. Type an augmented matrix [A | b] and the last column of the reduced form is the solution. A square matrix also shows its rank, determinant, inverse and real eigenvalues.',
    examples: [
      { label: 'Solve three equations', explain: '2x + y − z = 8, −3x − y + 2z = −11, −2x + y + 2z = −3 reduce to x = 2, y = 3, z = −1.', load: { page: 'matrix', matrix: '2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3' } },
      { label: 'A singular matrix', explain: 'The second row is twice the first: a row of zeros appears, the rank is 1 and there is no inverse.', load: { page: 'matrix', matrix: '1 2\n2 4' } },
      { label: 'Inverse by row reduction', explain: 'Reduce [A | I]: the right half becomes A⁻¹.', load: { page: 'matrix', matrix: '4 7 1 0\n2 6 0 1' } },
    ],
  },
  {
    id: 'multivariable', group: 'Calculus', title: 'Two variables and differential equations',
    body: 'grad(f, x0, y0) is the gradient: the direction of steepest climb on the surface z = f(x, y), and how steep it is. nInt2 adds up f over a rectangle, the volume under the surface. odeSolve(slope, x0, y0, x1) follows a slope field from a starting point with RK4 and reports where it arrives.',
    examples: [
      { label: 'Gradient', explain: 'For x²y the gradient is (2xy, x²) = (4, 4) at (2, 1).', load: { page: 'calculator', lines: ['grad(x^2 y, 2, 1)'] } },
      { label: 'Double integral', explain: 'Volume under x² + y over [0,1]×[0,2].', load: { page: 'calculator', lines: ['nInt2(x^2 + y, 0, 1, 0, 2)'] } },
      { label: 'Follow a slope field', explain: 'y′ = x + y from y(0) = 0; the exact answer at 1 is e − 2.', load: { page: 'calculator', lines: ['odeSolve(x + y, 0, 0, 1)', 'e - 2'] } },
    ],
  },
  {
    id: 'graphing', group: 'Graphs', title: 'Graphing functions',
    body: 'Type y = …, f(x) = … or just the expression. Drag to pan, scroll to zoom, and switch on Trace to read points off the curve. Up to four entries are drawn at once, each in its own colour.',
    examples: [
      { label: 'A cubic and a wave', explain: 'The starting picture: a cubic and cos x.', load: { page: 'graphs', functions: ['x^3/8 - 3x/2', 'cos(x)'] } },
      { label: 'Transformations', explain: 'Each entry shifts or stretches x²: up 2, right 3, and twice as steep.', load: { page: 'graphs', functions: ['x^2', 'x^2 + 2', '(x-3)^2', '2x^2'] } },
      { label: 'Asymptotes', explain: '1/x has no value at 0: the graph breaks there instead of joining up.', load: { page: 'graphs', functions: ['1/x', 'tan(x)'] } },
    ],
  },
  {
    id: 'sliders', group: 'Graphs', title: 'Sliders',
    body: 'Every a:=number line on the Calculator page becomes a slider on Graphs. Use the name in a graph entry and drag the slider to watch the curve change. This is how to see what a parameter does.',
    examples: [
      { label: 'Amplitude and frequency', explain: 'a stretches sin up and down; b squeezes it sideways.', load: { page: 'graphs', lines: ['a:=2', 'b:=1'], functions: ['a sin(b x)'] } },
      { label: 'A line y = mx + c', explain: 'm is the slope, c is where it crosses the y-axis.', load: { page: 'graphs', lines: ['m:=1', 'c:=0'], functions: ['m x + c'] } },
      { label: 'Exponential growth', explain: 'k > 0 grows, k < 0 decays, k = 0 stays flat.', load: { page: 'graphs', lines: ['k:=0.5'], functions: ['exp(k x)'] } },
    ],
  },
  {
    id: 'curves', group: 'Graphs', title: 'Equations, inequalities, polar and parametric',
    body: 'An equation in x and y, such as x^2 + y^2 = 9, draws every point that makes it true. An inequality shades the side that holds. r = … is polar: distance r at angle t. (x(t), y(t)) is parametric: a point moving as t runs, by default from 0 to 2π; add , from, to after it for another range.',
    examples: [
      { label: 'A circle and an ellipse', explain: 'x² + y² = 9 is radius 3. Dividing by a² and b² stretches it.', load: { page: 'graphs', functions: ['x^2 + y^2 = 9', 'x^2/16 + y^2/4 = 1'] } },
      { label: 'Shade an inequality', explain: 'Every point below the parabola is shaded.', load: { page: 'graphs', functions: ['y < x^2 - 2'] } },
      { label: 'A polar rose', explain: 'r = 3cos(2t) gives four petals.', load: { page: 'graphs', functions: ['r = 3cos(2t)'] } },
      { label: 'A parametric spiral', explain: 'The point (t cos t, t sin t) spirals out as t runs from 0 to 6π.', load: { page: 'graphs', functions: ['(t cos(t), t sin(t)), 0, 6pi'] } },
    ],
  },
  {
    id: 'pieces', group: 'Graphs', title: 'Piecewise graphs and slope fields',
    body: 'A condition in braces after an entry keeps only the part where it holds: x^2 {x < 1}. Two entries with opposite conditions make a piecewise function. y′ = … draws a slope field: a short line at each point with the slope the equation gives. Solutions of the differential equation follow the little lines.',
    examples: [
      { label: 'A piecewise function', explain: 'x² to the left of 1, then a line to the right.', load: { page: 'graphs', functions: ['x^2 {x < 1}', '2 - x {x >= 1}'] } },
      { label: 'A slope field', explain: 'y′ = y: every solution is Ce^x, so the lines bend away from the x-axis.', load: { page: 'graphs', functions: ["y' = y", 'exp(x)'] } },
    ],
  },
  {
    id: 'surfaces', group: '3D Graphs', title: 'Surfaces and contour maps',
    body: 'Type z as a formula in x and y. Drag or use the arrow keys to orbit. Contours shows the same surface from above as level curves, like a map: lines close together mean steep ground.',
    examples: [
      { label: 'Egg box', explain: 'sin x cos y: hills and hollows in a grid.', load: { page: 'graphs3d', surface: 'sin(x) cos(y)', mode3d: 'surface' } },
      { label: 'A bowl', explain: 'x² + y²: every level curve is a circle.', load: { page: 'graphs3d', surface: '(x^2 + y^2)/5', mode3d: 'surface' } },
      { label: 'A saddle as a map', explain: 'x² − y²: up one way, down the other. Its contours are hyperbolas.', load: { page: 'graphs3d', surface: '(x^2 - y^2)/5', mode3d: 'contours' } },
    ],
  },
  {
    id: 'simulation', group: 'Simulation', title: 'Simulating motion',
    body: 'The Simulation page (1.4) moves a body by Newton\'s second law. Type its acceleration, force ÷ mass, in terms of t, x, y and the velocity vx, vy; give where it starts and how fast; pick a stepper. Euler is simplest but gains energy, Euler–Cromer keeps orbits and springs steady, RK4 is the most accurate. Names defined on the Calculator page, such as k:=4, can be used in the formulas.',
    examples: [
      { label: 'A thrown ball', explain: 'a = (0, −9.8): it rises to 10²/(2·9.8) ≈ 5.1 m.', load: { page: 'simulation', sim: { ax: '0', ay: '-9.8', x: '0', y: '0', vx: '8', vy: '10', dt: '0.01', time: '2.1', method: 'rk4', plot: 'path' } } },
      { label: 'A spring with your own k', explain: 'a = −kx. Change k on the Calculator page and the period 2π/√k changes.', load: { page: 'simulation', lines: ['k:=9'], sim: { ax: '-k x', ay: '0', x: '2', y: '0', vx: '0', vy: '0', dt: '0.01', time: '6', method: 'rk4', plot: 'x' } } },
      { label: 'Euler spirals out of orbit', explain: 'The same orbit as RK4 gives, stepped by Euler: each lap it gains energy and drifts outward.', load: { page: 'simulation', sim: { ax: '-x/(x^2+y^2)^1.5', ay: '-y/(x^2+y^2)^1.5', x: '1', y: '0', vx: '0', vy: '1', dt: '0.02', time: '20', method: 'euler', plot: 'path' } } },
      { label: 'Speed with air resistance', explain: 'Falling from rest with drag ∝ speed², the speed levels off at the terminal speed √(9.8/0.1) ≈ 9.9.', load: { page: 'simulation', sim: { ax: '0', ay: '-9.8-0.1*vy*sqrt(vx^2+vy^2)', x: '0', y: '0', vx: '0', vy: '0', dt: '0.01', time: '5', method: 'rk4', plot: 'speed' } } },
    ],
  },
  {
    id: 'geometry', group: 'Geometry', title: 'Points, lines and circles',
    body: 'The Geometry page (1.5) draws points, lines and circles from short definitions, one per line, and circles every place two of them meet. A line through A and B is line(A, B); a circle is circle(centre, radius) or circle(A, B, C) through three points. Coordinates can be calculations, and names from the Calculator page work inside them.',
    examples: [
      { label: 'Two circles meet', explain: 'Radius 5 around (0, 0) and around (6, 0): they cross at (3, ±4).', load: { page: 'geometry', geometry: 'A = (0, 0)\nB = (6, 0)\nc = circle(A, 5)\nd = circle(B, 5)' } },
      { label: 'The circle through three points', explain: 'Every triangle has one: its centre is equally far from all three corners.', load: { page: 'geometry', geometry: 'A = (-4, -1)\nB = (5, 0)\nC = (1, 4)\nk = circle(A, B, C)\nAB = line(A, B)' } },
      { label: 'A tangent line', explain: 'y = 3 just touches the circle of radius 3: one meeting point instead of two.', load: { page: 'geometry', geometry: 'O = (0, 0)\nc = circle(O, 3)\nT = line((-5, 3), (5, 3))\nS = line((-5, -1), (5, 2))' } },
    ],
  },
  {
    id: 'logic', group: 'Discrete maths', title: 'Truth tables and valid arguments',
    body: 'The Logic page (1.7) builds the truth table of any formulas, one per line, using not, and, or, -> (if … then) and <-> (if and only if). With a conclusion it tests the argument: valid means no row makes every premise true and the conclusion false, and any row that does is marked as a counterexample. With two formulas and no conclusion it tests whether they are equivalent. On the Calculator page, logic(formula) names a formula a tautology, contradiction or contingency.',
    examples: [
      { label: 'A valid argument', explain: 'If p then q; p; therefore q (modus ponens). No row is a counterexample.', load: { page: 'logic', logic: { formulas: 'p -> q\np', conclusion: 'q' } } },
      { label: 'A tempting mistake', explain: 'If p then q; q; therefore p? The row p false, q true is a counterexample.', load: { page: 'logic', logic: { formulas: 'p -> q\nq', conclusion: 'p' } } },
      { label: 'De Morgan\'s law', explain: 'not (p and q) has the same truth table as not p or not q.', load: { page: 'logic', logic: { formulas: 'not (p and q)\nnot p or not q', conclusion: '' } } },
      { label: 'A tautology', explain: 'logic(…) on the Calculator page: (p → q) and (q → r) together force p → r.', load: { page: 'calculator', lines: ['logic((p -> q) and (q -> r) -> (p -> r))', 'logic(p -> q)'] } },
    ],
  },
  {
    id: 'integers', group: 'Discrete maths', title: 'Whole numbers, primes and RSA',
    body: 'gcd and lcm use Euclid\'s algorithm; mod gives a remainder from 0 to n − 1 even for negative numbers; factor lists the prime factors; isPrime tests a number; powmod(b, e, n) finds bᵉ mod n by repeated squaring, which is how RSA encrypts. With n = 61·53 = 3233, e = 17 and d = 2753, encrypting 65 gives 2790 and decrypting 2790 gives 65 back.',
    examples: [
      { label: 'Euclid and primes', explain: 'gcd(84, 36) = 12, lcm(4, 6) = 12, and 360 = 2·2·2·3·3·5.', load: { page: 'calculator', lines: ['gcd(84, 36)', 'lcm(4, 6)', 'factor(360)', 'isPrime(97)'] } },
      { label: 'RSA by hand', explain: 'Encrypt 65 with the public key (3233, 17), then decrypt with the private key 2753.', load: { page: 'calculator', lines: ['powmod(65, 17, 3233)', 'powmod(2790, 2753, 3233)'] } },
      { label: 'Clock arithmetic', explain: '−7 is 2 more than a multiple of 3, and 3²⁰⁰ leaves remainder 2 on division by 7.', load: { page: 'calculator', lines: ['mod(-7, 3)', 'powmod(3, 200, 7)'] } },
    ],
  },
  {
    id: 'counting', group: 'Discrete maths', title: 'Counting choices',
    body: 'nPr(n, r) counts ordered arrangements of r things chosen from n: n(n − 1)…(n − r + 1). nCr(n, r) counts choices where order does not matter: divide by the r! orders of each choice. Like every command, each goes on a line of its own; divide one count by another on the next line to get a probability when every outcome is equally likely.',
    examples: [
      { label: 'Poker hands', explain: '2 598 960 five-card hands, and 1287 of them use only hearts. Each command goes on a line of its own.', load: { page: 'calculator', lines: ['nCr(52, 5)', 'nCr(13, 5)'] } },
      { label: 'Podium finishes', explain: 'Gold, silver and bronze among 10 runners: 720 ways, which is 3! = 6 times the 120 unordered choices.', load: { page: 'calculator', lines: ['nPr(10, 3)', 'nCr(10, 3)'] } },
      { label: 'A row of Pascal\'s triangle', explain: 'Row 5 is 1, 5, 10, 10, 5, 1: symmetric, and adding to 2⁵ = 32.', load: { page: 'calculator', lines: ['nCr(5, 1)', 'nCr(5, 2)', 'nCr(5, 3)', '1+5+10+10+5+1'] } },
    ],
  },
  {
    id: 'networks', group: 'Discrete maths', title: 'Networks: routes, trees and colours',
    body: 'The Networks page (1.8) draws a network from edges typed as A-B, or A-B 4 for an edge of length 4, and shows what your graph functions find: the shortest distance from a start (Dijkstra), the fewest hops (breadth-first search), the cheapest set of edges joining everything (Kruskal), a colouring where neighbours differ, and the degrees that decide whether one walk can cross every edge once (Euler).',
    examples: [
      { label: 'Shortest roads', explain: 'From A, the blue roads are the shortest routes; A–C–B (3) beats the direct A–B (4).', load: { page: 'networks', network: { text: 'A-B 4\nA-C 1\nC-B 2\nB-D 5\nC-D 8\nD-E 3\nB-E 9\nE-F 2\nD-F 6', start: 'A', mode: 'dijkstra' } } },
      { label: 'Cheapest cable', explain: 'Kruskal joins all six towns with 13 units of cable: five edges, no loops.', load: { page: 'networks', network: { text: 'A-B 4\nA-C 1\nC-B 2\nB-D 5\nC-D 8\nD-E 3\nB-E 9\nE-F 2\nD-F 6', start: 'A', mode: 'kruskal' } } },
      { label: 'The bridges of Königsberg', explain: 'All four land masses have odd degree: no walk crosses each bridge once.', load: { page: 'networks', network: { text: 'N-I\nN-I\nS-I\nS-I\nN-E\nS-E\nI-E', start: 'N', mode: 'degree' } } },
      { label: 'Exam timetable', explain: 'Exams sharing a student are joined; colours are time slots. Three slots are enough.', load: { page: 'networks', network: { text: 'Maths-Physics\nMaths-Chemistry\nPhysics-Chemistry\nChemistry-Biology\nBiology-History\nHistory-Maths', start: 'Maths', mode: 'colour' } } },
    ],
  },
]

/** The topics in their groups, in order. */
export const HELP_GROUPS = [...new Set(HELP_TOPICS.map(t => t.group))].map(group => ({ group, topics: HELP_TOPICS.filter(t => t.group === group) }))
