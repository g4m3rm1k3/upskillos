// Problem sets: each module ends with problems worked in the calculator the learner built (or, for
// the screen maths of Module 4, in the console). Work by hand first, then check with the tool.
// `open` says which page to open and what to put there.

export const PROBLEMS = [
  // Module 1
  { id: 'p-binary', module: 'Numbers and tokens', prompt: 'Read the binary numeral **110101** with Horner\'s rule, "times 2, plus the digit". Then check it in the calculator by typing the rule out: `((((1*2+1)*2+0)*2+1)*2+0)*2+1`.', answer: 53, open: { page: 'calculator', line: '((((1*2+1)*2+0)*2+1)*2+0)*2+1' } },
  { id: 'p-hex', module: 'Numbers and tokens', prompt: 'Hexadecimal (base 16) has digit values 0 to 15; F means 15. Read **2F** with "times 16, plus the digit".', answer: 47, open: { page: 'calculator', line: '2*16+15' } },
  { id: 'p-tokens', module: 'Numbers and tokens', prompt: 'How many tokens does `3.5*(20-4)^2` have? Count by hand, then check with `tokenize("3.5*(20-4)^2").length` in the console.', answer: 9 },
  // Module 2
  { id: 'p-order-1', module: 'Order of operations', prompt: 'By hand, then in the calculator: $2 + 3 \\times 4^2$', answer: 50, open: { page: 'calculator', line: '2+3*4^2' } },
  { id: 'p-order-2', module: 'Order of operations', prompt: 'By hand, then in the calculator: $2^{3^2} \\div 8$ (typed `2^3^2/8`)', answer: 64, open: { page: 'calculator', line: '2^3^2/8' } },
  { id: 'p-order-3', module: 'Order of operations', prompt: 'By hand, then in the calculator: `-2^4`', answer: -16, open: { page: 'calculator', line: '-2^4' } },
  { id: 'p-order-4', module: 'Order of operations', prompt: 'By hand, then in the calculator: `100/10/2*5`', answer: 25, open: { page: 'calculator', line: '100/10/2*5' } },
  { id: 'p-order-5', module: 'Order of operations', prompt: 'By hand, then in the calculator: $(2+3)^2 - 2 \\times 3^2$', answer: 7, open: { page: 'calculator', line: '(2+3)^2-2*3^2' } },
  // Module 3
  { id: 'p-circle', module: 'Names and functions', prompt: 'Define `r:=2.5`, then `A:=pi r^2`. What is the area A? (3 decimal places are enough.)', answer: 19.634954084936208, tolerance: 0.001, open: { page: 'calculator', line: 'r:=2.5' } },
  { id: 'p-shift', module: 'Names and functions', prompt: 'Define `f(x):=x^2-3x` and `g(x):=f(x+1)`. What is g(4)? Work out f(5) by hand first.', answer: 10, open: { page: 'calculator', line: 'f(x):=x^2-3x' } },
  { id: 'p-trig', module: 'Names and functions', prompt: 'What is sin(30°) + cos(60°)? Picture the unit circle first.', answer: 1, open: { page: 'calculator', line: 'sin(30deg)+cos(60deg)' } },
  { id: 'p-sqrt2', module: 'Names and functions', prompt: 'Type `2`, then run `ans/2 + 1/ans` five times. What number does ans settle on? (This is an ancient way to find a square root.)', answer: Math.SQRT2, tolerance: 1e-6, open: { page: 'calculator', line: 'ans/2+1/ans' } },
  { id: 'p-interest', module: 'Names and functions', prompt: '1000 dollars at 5% a year, paid monthly for 10 years, grows to $1000(1 + 0.05/12)^{120}$. How much is that, to the cent?', answer: 1647.00949769028, tolerance: 0.006, open: { page: 'calculator', line: '1000(1+0.05/12)^120' } },
  // Module 4
  { id: 'p-col', module: 'The plane on a screen', prompt: 'A window shows x from −4 to 12 on a canvas 800 pixels wide. Which pixel column is x = 0? Check with `toScreenX(0, { xmin: -4, xmax: 12, width: 800 })` in the console.', answer: 200 },
  { id: 'p-ppu', module: 'The plane on a screen', prompt: 'In that same window, how many pixels is one unit of x?', answer: 50 },
  { id: 'p-row', module: 'The plane on a screen', prompt: 'y runs from −2 to 8 on 500 pixel rows. Which row is y = 3?', answer: 250 },
  { id: 'p-nice', module: 'The plane on a screen', prompt: 'What does niceStep(37) give? Work out raw, power and leftover first.', answer: 5 },
  { id: 'p-count', module: 'The plane on a screen', prompt: 'How many ticks does a window from −0.25 to 0.55 get? (Find niceStep(0.8), then count the multiples.)', answer: 8 },
  // Module 5
  { id: 'p-min', module: 'Drawing functions', prompt: 'Graph `x^3/8 - 3x/2`. At what positive x does it turn round (its lowest point on the right)? Trace or zoom in; 2 decimal places.', answer: 2, tolerance: 0.03, open: { page: 'graphs', functions: ['x^3/8 - 3x/2'] } },
  { id: 'p-cross', module: 'Drawing functions', prompt: 'Graph `x^2/4` and `cos(x)`. Where do they cross for x > 0? Zoom in on the crossing; 2 decimal places.', answer: 1.2015382993405752, tolerance: 0.01, open: { page: 'graphs', functions: ['x^2/4', 'cos(x)'] } },
  { id: 'p-count-cross', module: 'Drawing functions', prompt: 'Graph `sin(x)` and `0.3x`. How many times do they cross?', answer: 3, open: { page: 'graphs', functions: ['sin(x)', '0.3x'] } },
  { id: 'p-cross-2', module: 'Drawing functions', prompt: 'For the same pair, where is the crossing with the largest x? 2 decimal places.', answer: 2.3564411498561615, tolerance: 0.01, open: { page: 'graphs', functions: ['sin(x)', '0.3x'] } },
  { id: 'p-asym', module: 'Drawing functions', prompt: 'Graph `1/(x^2-4)`. Its graph has two vertical asymptotes. What is the positive one?', answer: 2, open: { page: 'graphs', functions: ['1/(x^2-4)'] } },
  // Module 6: worked in the Build tab's console with the functions you wrote (`console` is the call)
  { id: 'p-diff', module: 'Roots and slopes', prompt: 'Values of a function at x = 0, 1, 2, 3, 4 are 1, 4, 11, 22, 37. Work out the first and second differences. What is the constant second difference?', answer: 4 },
  { id: 'p-root-cubic', module: 'Roots and slopes', prompt: 'x³ − 2x − 5 = 0 has one real root (Newton himself used this example). Find a sign change by hand between two whole numbers, then bisect: `bisect(makeFunction("x^3-2x-5", "x"), 2, 3)`. 6 decimal places.', answer: 2.0945514815423265, tolerance: 1e-6, console: 'bisect(makeFunction("x^3-2x-5", "x"), 2, 3)' },
  { id: 'p-halvings', module: 'Roots and slopes', prompt: 'Bisection starts on an interval of width 1. How many halvings are needed before the width is below 0.001?', answer: 10 },
  { id: 'p-roots-count', module: 'Roots and slopes', prompt: 'How many roots does sin(x) − 0.1x have in the standard view? Count on the Graphs page, then check with `roots(makeFunction("sin(x)-0.1x", "x"), view).length`.', answer: 7, console: 'roots(makeFunction("sin(x)-0.1x", "x"), view).length', open: { page: 'graphs', functions: ['sin(x) - 0.1x'] } },
  { id: 'p-slope', module: 'Roots and slopes', prompt: 'What is the average rate of change of x³ between x = 1 and x = 3? Then estimate the slope at x = 2 with `derivative(x => x ** 3, 2)`.', answer: 13 },
  { id: 'p-deriv-exp', module: 'Roots and slopes', prompt: 'What is the slope of eˣ at x = 1? Compare it with e itself. (`derivative(Math.exp, 1)`)', answer: Math.E, tolerance: 1e-6, console: 'derivative(Math.exp, 1)' },
  { id: 'p-tangent', module: 'Roots and slopes', prompt: 'Use the tangent to √x at x = 9 to estimate √9.3, without a square root key. (Slope: `derivative(Math.sqrt, 9)`.) Give the tangent\'s value.', answer: 3.05, tolerance: 1e-6 },
  { id: 'p-newton-steps', module: 'Roots and slopes', prompt: 'Run Newton\'s step for x² − 5 by hand from x = 2: $x - \\frac{x^2 - 5}{2x}$. What is the first new value?', answer: 2.25 },
  { id: 'p-box', module: 'Roots and slopes', prompt: 'A box is made from a 12 × 12 sheet by cutting squares of side x from the corners: volume x(12 − 2x)². What is the largest volume? Use `extrema(makeFunction("x*(12-2x)^2", "x"), { xmin: 0, xmax: 6, width: 640 })`.', answer: 128, tolerance: 1e-6, console: 'extrema(makeFunction("x*(12-2x)^2", "x"), { xmin: 0, xmax: 6, width: 640 }).find(p => p.kind === "max").y' },
  { id: 'p-meet', module: 'Roots and slopes', prompt: 'Where do eˣ and 3 − x meet? Graph both, then use `intersections(Math.exp, x => 3 - x, view)`. Give x to 4 decimal places.', answer: 0.7920599, tolerance: 1e-4, console: 'intersections(Math.exp, x => 3 - x, view)[0][0]', open: { page: 'graphs', functions: ['e^x', '3 - x'] } },
  // Module 7
  { id: 'p-mid-4', module: 'Areas under curves', prompt: 'By hand: the midpoint sum for x³ on [0, 2] with 2 strips. (Midpoints 0.5 and 1.5, width 1.)', answer: 3.5 },
  { id: 'p-trap-err', module: 'Areas under curves', prompt: 'The trapezoid rule has error 0.008 with 10 strips. About what error with 40 strips?', answer: 0.0005, tolerance: 1e-9 },
  { id: 'p-distance', module: 'Areas under curves', prompt: 'A car\'s speed is v(t) = 3t² metres per second. How far does it travel from t = 0 to t = 4? (Area under the speed graph: try `simpson(t => 3 * t * t, 0, 4, 2)`, then check with an antiderivative.)', answer: 64, tolerance: 1e-9, console: 'simpson(t => 3 * t * t, 0, 4, 2)' },
  { id: 'p-sin-area', module: 'Areas under curves', prompt: 'What is the area under one hump of sin x, from 0 to π? Use F(x) = −cos x.', answer: 2, tolerance: 1e-6, console: 'simpson(Math.sin, 0, Math.PI, 100)' },
  { id: 'p-normal', module: 'Areas under curves', prompt: 'The bell curve of statistics is $\\frac{1}{\\sqrt{2\\pi}} e^{-x^2/2}$. What share of the area lies between −1 and 1? Use `simpson(makeFunction("exp(-x^2/2)/sqrt(2pi)", "x"), -1, 1, 100)`; 4 decimal places.', answer: 0.6826894921370859, tolerance: 1e-4, console: 'simpson(makeFunction("exp(-x^2/2)/sqrt(2pi)", "x"), -1, 1, 100)' },
  { id: 'p-between', module: 'Areas under curves', prompt: 'What area lies between y = x² and y = 2x? Find where they cross by hand first, then check with `areaBetween(x => x * x, x => 2 * x, view)`.', answer: 4 / 3, tolerance: 1e-6, console: 'areaBetween(x => x * x, x => 2 * x, view)' },
  { id: 'p-ftc', module: 'Areas under curves', prompt: 'A(x) is the area under f(t) = t² + 1 from 0 to x. What is the slope of A at x = 2?', answer: 5, tolerance: 1e-6, console: 'derivative(areaFunction(t => t * t + 1, 0), 2)' },
  // Module 8
  { id: 'p-d-poly', module: 'Exact derivatives', prompt: 'Differentiate $4x^3 - 2x$ by hand with the power and sum rules. What is the slope at x = 1? Check with `derive("4x^3 - 2x", "x")`.', answer: 10, console: 'makeFunction(derive("4x^3 - 2x", "x"), "x")(1)' },
  { id: 'p-d-product', module: 'Exact derivatives', prompt: 'Use the product rule on $x^2 e^x$. What is its slope at x = 1? (An expression such as `3e` is fine.)', answer: 3 * Math.E, tolerance: 1e-9, console: 'makeFunction(derive("x^2 e^x", "x"), "x")(1)' },
  { id: 'p-d-quotient', module: 'Exact derivatives', prompt: 'Use the quotient rule on $\\frac{x}{x^2 + 1}$. What is its slope at x = 0?', answer: 1, console: 'makeFunction(derive("x/(x^2+1)", "x"), "x")(0)' },
  { id: 'p-d-chain', module: 'Exact derivatives', prompt: 'Use the chain rule on $\\sqrt{1 + x^2}$. What is its slope at $x = \\sqrt 3$?', answer: Math.sqrt(3) / 2, tolerance: 1e-9, console: 'makeFunction(derive("sqrt(1+x^2)", "x"), "x")(Math.sqrt(3))' },
  { id: 'p-d-tangent', module: 'Exact derivatives', prompt: 'The tangent to $x^3$ at x = 1 crosses the x-axis where? (Find the slope exactly, write the tangent line, set y = 0.)', answer: 2 / 3, tolerance: 1e-9 },
  { id: 'p-d-turn', module: 'Exact derivatives', prompt: 'Find the turning point of $x^3 - 12x$ with x > 0 exactly, by setting the derivative to 0.', answer: 2, console: 'newton(makeFunction(derive("x^3 - 12x", "x"), "x"), 3)' },
  // Module 9
  { id: 'p-param-circle', module: 'Curves beyond y = f(x)', prompt: 'The circle of radius 3 centred at (2, −1) is x = 2 + 3cos t, y = −1 + 3sin t. Where is the point at t = π/2? Give its y.', answer: 2, console: 'sampleParametric(t => 2 + 3 * Math.cos(t), t => -1 + 3 * Math.sin(t), 0, Math.PI / 2, 1)[1][1]' },
  { id: 'p-polar-x', module: 'Curves beyond y = f(x)', prompt: 'Convert the polar point (r, θ) = (4, 2π/3) to Cartesian. What is x?', answer: -2, tolerance: 1e-9, console: 'polarPoint(4, 2 * Math.PI / 3)[0]' },
  { id: 'p-polar-r', module: 'Curves beyond y = f(x)', prompt: 'How far from the origin is the point (5, 12)? That is its polar r.', answer: 13 },
  { id: 'p-rose', module: 'Curves beyond y = f(x)', prompt: 'How many petals does the rose r = 2cos(4θ) have? Predict, then plot it with plotPolar from 0 to 2π.', answer: 8 },
  { id: 'p-interp', module: 'Curves beyond y = f(x)', prompt: 'On the edge from (2, 0) to (3, 0), F is 1.5 at the left end and −0.5 at the right. Where does linear interpolation put the crossing? Give x.', answer: 2.75, console: 'crossing([2, 0], [3, 0], 1.5, -0.5)[0]' },
  { id: 'p-ellipse-sign', module: 'Curves beyond y = f(x)', prompt: 'For the ellipse x²/9 + y²/4 = 1, what is F = (left) − (right) at (2, 1)? Is the point inside or outside?', answer: -11 / 36, tolerance: 1e-9, console: 'makeEquation("x^2/9 + y^2/4 = 1")(2, 1)' },
  { id: 'p-folium', module: 'Curves beyond y = f(x)', prompt: 'The folium x³ + y³ = 6xy meets the line y = x at the origin and at one other point. Substitute y = x and solve. What is x there?', answer: 3 },
  // Module 10
  { id: 'p-3d-dist', module: 'Points in space', prompt: 'How far is the point (2, 3, 6) from the origin? (Pythagoras twice: across the floor, then up.)', answer: 7 },
  { id: 'p-rot-quarter', module: 'Points in space', prompt: 'Turn (3, 1) a quarter turn anticlockwise (a = π/2). What is the new x?', answer: -1, tolerance: 1e-9, console: 'rotate2(3, 1, Math.PI / 2)[0]' },
  { id: 'p-rotz', module: 'Points in space', prompt: 'Spin (1, 1, 4) by π/4 about the z-axis. What is its new y? (Picture the floor position swinging onto the y-axis.)', answer: Math.SQRT2, tolerance: 1e-9, console: 'rotateZ([1, 1, 4], Math.PI / 4)[1]' },
  { id: 'p-order', module: 'Points in space', prompt: 'Send (0, 1, 0) through a camera with turn = π/2 and tilt = π/2 (spin first, then tilt). What is its x?', answer: -1, tolerance: 1e-9, console: 'toCamera([0, 1, 0], { turn: Math.PI / 2, tilt: Math.PI / 2 })[0]' },
  { id: 'p-pixel', module: 'Points in space', prompt: 'With view3 = { width: 640, height: 400, scale: 50 } and no rotation, which pixel row does (2, 0, −1) land on?', answer: 250, console: 'project([2, 0, -1], { width: 640, height: 400, scale: 50 })[1]' },
  { id: 'p-persp', module: 'Points in space', prompt: 'With the eye at distance d = 8, by what factor is a point at depth 24 shrunk?', answer: 0.25 },
  // Module 11
  { id: 'p-faces', module: 'Surfaces', prompt: 'A surface grid has n = 10 gaps each way. How many faces does gridFaces make?', answer: 100, console: 'gridFaces(surfaceGrid((x, y) => 0, 5, 10)).length' },
  { id: 'p-cross-area', module: 'Surfaces', prompt: 'What is the area of the parallelogram spanned by (2, 1, 0) and (0, 1, 3)? (The length of their cross product.)', answer: 7, tolerance: 1e-9, console: 'Math.hypot(...cross([2, 1, 0], [0, 1, 3]))' },
  { id: 'p-angle', module: 'Surfaces', prompt: 'What angle, in degrees, lies between (1, 0, 0) and (1, 1, 0)? Use the dot product of the unit arrows.', answer: 45, tolerance: 1e-6, console: 'Math.acos(dot3([1, 0, 0], normalize([1, 1, 0]))) * 180 / Math.PI' },
  { id: 'p-contour', module: 'Surfaces', prompt: 'The level curve of f(x, y) = x² + y² at height 9 is a circle. What is its radius? (Switch the 3D Graphs page to Contour map to see the rings.)', answer: 3, open: { page: 'graphs3d', surface: 'x^2 + y^2' } },
  { id: 'p-steepest', module: 'Surfaces', prompt: 'On the surface z = x²y, how steep is the steepest climb at (2, 3)? (The length of the gradient; 3 decimal places.)', answer: Math.sqrt(160), tolerance: 1e-3, console: 'Math.hypot(...gradient(makeFunction2("x^2 y", "x", "y"), 2, 3))' },
  { id: 'p-hottest', module: 'Surfaces', prompt: 'The temperature on a plate is T = 50 − x² − 2y² + 4x. At the hottest point the gradient is (0, 0). Find that point by setting both partial derivatives to 0. What is the temperature there? Look at the hill on the 3D Graphs page first.', answer: 54, open: { page: 'graphs3d', surface: '50 - x^2 - 2y^2 + 4x' } },
  // Module 12: commands on the Calculator page
  { id: 'p-cmd-integral', module: 'The finished calculator', prompt: 'Work out $\\int_1^4 \\sqrt{x}\\,dx$ by hand with the antiderivative $\\tfrac23 x^{3/2}$, then check with the integral command.', answer: 14 / 3, tolerance: 1e-6, open: { page: 'calculator', line: 'integral(sqrt(x), x, 1, 4)' } },
  { id: 'p-cmd-zeros', module: 'The finished calculator', prompt: 'x³ − 6x² + 11x − 6 factors as (x − 1)(x − 2)(x − 3). Check with zeros. What is the largest zero?', answer: 3, tolerance: 1e-9, open: { page: 'calculator', line: 'zeros(x^3 - 6x^2 + 11x - 6, x)' } },
  { id: 'p-cmd-nderiv', module: 'The finished calculator', prompt: 'Define `f(x):=x^3 - 2x`, then find the slope at x = 2 with `nDeriv(f(x), x, 2)`. Differentiate by hand first.', answer: 10, tolerance: 1e-6, open: { page: 'calculator', line: 'f(x):=x^3 - 2x' } },
  { id: 'p-cmd-solve', module: 'The finished calculator', prompt: 'Solve $e^x = 3 - x$ with the solve command. 4 decimal places.', answer: 0.7920599, tolerance: 1e-4, open: { page: 'calculator', line: 'solve(e^x = 3 - x, x)' } },
  { id: 'p-cmd-d', module: 'The finished calculator', prompt: 'Use `d(x^3 sin(x), x)` to get the derivative formula, then evaluate it at x = 0. (By hand: the product rule.)', answer: 0, tolerance: 1e-9, open: { page: 'calculator', line: 'd(x^3 sin(x), x)' } },
]
