// Module 9: Areas under curves. Rectangles first (Riemann sums), then better shapes (trapezoids,
// Simpson's parabolas), then the area as a function and the fundamental theorem, then areas between graphs.
const t = String.raw
const M = 'Areas under curves'

export const areas = [
  {
    id: 'gr-riemann', module: M, title: 'Area from rectangles', minutes: 14,
    objective: 'Estimate the area under a curve by cutting it into thin rectangles and adding them up.',
    why: { title: 'Distance from a speedometer', story: 'A car\'s speed changes all the time. How far did it go? If the speed were constant, distance = speed × time: the area of a rectangle under the speed graph. For changing speed, cut the time into short pieces, treat the speed as constant on each, and add the little rectangles. That is how Archimedes found areas, 2000 years before calculus.' },
    math: [
      'Split [a, b] into n strips of width $h = \\frac{b - a}{n}$. On each strip build a rectangle whose height is f at the strip\'s **left** end. Add up height × width. This is a **Riemann sum**.',
      'The rectangles poke above the curve in some places and miss bits in others, so the sum is only an estimate. More, thinner strips fit better. The exact area, the **definite integral** $\\int_a^b f(x)\\,dx$, is the limit as n grows without end.',
      'Area below the x-axis counts as **negative**: f(x) is negative there, so height × width is too. The integral measures signed area.',
    ],
    notation: [{ tex: t`\int_a^b f(x)\,dx \;\approx\; \sum_{i=0}^{n-1} f(a + i h)\, h, \qquad h = \frac{b-a}{n}`, say: 'The integral of f from a to b, estimated by n left rectangles.' }],
    widget: 'riemann',
    predict: { question: 'Estimate the area under x² from 0 to 1 with 4 left rectangles. Is it too big or too small?', answer: 'Heights 0, 1/16, 4/16, 9/16, each times 1/4: 14/64 = 0.21875. Too small: x² climbs, so the left end is the lowest point of each strip. The exact area is 1/3.' },
    recall: [{"q":"Why is the centred difference (f(x+h) − f(x−h))/2h better than (f(x+h) − f(x))/h?","a":"Its error shrinks like h² instead of h: the second-derivative terms cancel."},{"q":"Newton's method from x = 1 for f(x) = x² − 2: what is the next guess?","a":"1 − (1 − 2)/2 = 1.5. Then 1.41666…, closing in on √2."},{"q":"At a turning point, what is the slope, and how does extrema() decide peak or valley?","a":"Slope 0. The second derivative: negative means a peak (max), positive a valley (min)."},{"q":"From module 4: why does niceStep only ever choose 1, 2 or 5 times a power of ten?","a":"Those gaps give labels people read at a glance: 0, 2, 4, … or 0, 5, 10, … rather than 0, 3.7, 7.4."}],
    code: [{ append: `function riemann(f, a, b, n) {
  const h = (b - a) / n
  let total = 0
  for (let i = 0; i < n; i = i + 1) {
    total = total + f(a + i * h) * h
  }
  return total
}` }],
    explain: [
      { code: 'function riemann(f, a, b, n) {', meaning: 'Approximate the area under f from a to b with n rectangles of equal width.' },
      { code: '  const h = (b - a) / n', meaning: 'The width of each strip.' },
      { code: 'let total = 0', meaning: 'The sum of the rectangle areas so far.' },
      { code: 'for (let i = 0; i < n; i = i + 1) {', meaning: 'One pass per rectangle.' },
      { code: '    total = total + f(a + i * h) * h', meaning: 'Strip i starts at a + i·h. Its rectangle is f there (height) times h (width).' },
      { code: 'return total', meaning: 'The estimated area. More rectangles, better estimate.' },
    ],
    trace: { title: 'riemann(x => x * x, 0, 1, 4)', columns: ['i', 'left end', 'height', 'area', 'total'], rows: [['0', '0', '0', '0', '0'], ['1', '0.25', '0.0625', '0.015625', '0.015625'], ['2', '0.5', '0.25', '0.0625', '0.078125'], ['3', '0.75', '0.5625', '0.140625', '0.21875']] },
    tryIt: ['riemann(x => x * x, 0, 1, 4)', 'riemann(x => x * x, 0, 1, 100)', 'riemann(x => x * x, 0, 1, 10000)', 'riemann(Math.sin, 0, 2 * Math.PI, 100)'],
    checks: [
      { call: 'riemann(x => x * x, 0, 1, 4)', expect: 0.21875, message: 'Four left rectangles under x² on [0, 1] add up to 0.21875.' },
      { call: 'riemann(x => 3, 2, 5, 7)', expect: 9, message: 'Under a constant 3 from 2 to 5 the area is 3 × 3 = 9, however many strips.' },
      { call: 'riemann(x => -1, 0, 2, 2)', expect: -2, message: 'Area below the axis counts as negative.' },
    ],
    quiz: [
      { q: 'f climbs steadily on [a, b]. Left rectangles give…', options: ['An underestimate', 'An overestimate', 'The exact area', 'Zero'], answer: 0, why: 'The left end is the lowest point of each strip.' },
      { q: 'What does ∫₀^{2π} sin x dx come to?', options: ['0', '2', '4', '2π'], answer: 0, why: 'The hump above the axis and the dip below cancel.' },
    ],
  },
  {
    id: 'gr-riemann-where', module: M, title: 'Left, right, or middle?', minutes: 10,
    objective: 'Let the rectangle\'s height come from anywhere in the strip, and find that the middle is far better.',
    why: { title: 'A cheap improvement', story: 'Left ends underestimate a rising curve and right ends overestimate it. Taking the height from the middle of each strip costs nothing extra and the errors almost cancel: the rectangle cuts off a corner of the curve on one side and adds a matching bit on the other.' },
    math: [
      'Write the sample point as $a + (i + w)h$ with w between 0 and 1: w = 0 is the left end, w = 1 the right end, w = ½ the **midpoint**.',
      'For x² on [0, 1] with 4 strips: left 0.21875, right 0.46875, midpoint 0.328125. The exact 1/3 = 0.3333 is far closer to the midpoint.',
      'Double n and the left-sum error roughly halves, but the midpoint error drops to about a **quarter**. The error shrinks like $1/n$ for left sums and like $1/n^2$ for midpoints. Try it in the widget.',
    ],
    notation: [{ tex: t`\sum_{i=0}^{n-1} f\big(a + (i + w)\,h\big)\,h \qquad w = 0,\ \tfrac12,\ 1`, say: 'A Riemann sum with the sample point a fraction w along each strip.' }],
    widget: 'riemann',
    predict: { question: 'Right rectangles under x² on [0, 1], 4 strips?', answer: '(1 + 4 + 9 + 16)/16 × 1/4 = 30/64 = 0.46875. Too big.' },
    code: [{ replace: 'riemann', code: `function riemann(f, a, b, n, where = 0) {
  const h = (b - a) / n
  let total = 0
  for (let i = 0; i < n; i = i + 1) {
    total = total + f(a + (i + where) * h) * h
  }
  return total
}` }],
    explain: [
      { code: 'function riemann(f, a, b, n, where = 0) {', meaning: '`where = 0` gives the parameter a default: leave it out and you get left rectangles, as before.' },
      { code: '    total = total + f(a + (i + where) * h) * h', meaning: 'Sample a fraction `where` of the way along strip i.' },
    ],
    tryIt: ['riemann(x => x * x, 0, 1, 4, 0.5)', 'riemann(x => x * x, 0, 1, 4, 1)', '[10, 20, 40].map(n => riemann(x => x * x, 0, 1, n) - 1 / 3)', '[10, 20, 40].map(n => riemann(x => x * x, 0, 1, n, 0.5) - 1 / 3)'],
    checks: [
      { call: 'riemann(x => x * x, 0, 1, 4, 0.5)', expect: 0.328125, message: 'Midpoint rectangles (where = 0.5) under x² on [0, 1] give 0.328125.' },
      { call: 'riemann(x => x * x, 0, 1, 4, 1)', expect: 0.46875, message: 'Right rectangles (where = 1) give 0.46875.' },
      { call: 'riemann(x => x * x, 0, 1, 4)', expect: 0.21875, message: 'Leaving where out should still give left rectangles.' },
    ],
    quiz: [
      { q: 'The midpoint error is 0.004 with 10 strips. About what is it with 20?', options: ['0.001', '0.002', '0.0005', '0.004'], answer: 0, why: 'Doubling n divides a 1/n² error by 4.' },
      { q: 'Why is the midpoint so good?', options: ['The bit cut off on one side nearly matches the bit added on the other', 'It uses more points', 'It is exact for all functions', 'It rounds better'], answer: 0, why: 'For a straight line the two triangles cancel exactly.' },
    ],
  },
  {
    id: 'gr-draw-riemann', module: M, title: 'Drawing the rectangles', minutes: 10,
    objective: 'Shade the rectangles on the graph, so the sum and the picture agree.',
    why: { title: 'See the estimate', story: 'The Nspire\'s integral tool shades the area it measured. Drawing the rectangles shows at a glance where they overshoot and where they miss, and why negative areas count against the total.' },
    math: [
      'Each rectangle starts at pixel column toScreenX(x₀), is $h$ units wide, and runs from the axis (row toScreenY(0)) up to row toScreenY(height).',
      'Canvas fillRect(x, y, width, height) accepts a **negative** height: it then draws upwards from y. So "from the axis, height toScreenY(f) − toScreenY(0)" works for both signs: above the axis that height is negative (screen y grows downwards), below it positive.',
      '`ctx.globalAlpha` makes the fill see-through, so the grid and the curve stay visible underneath.',
    ],
    predict: { question: 'In the standard view (32 pixels per unit, x = 0 at column 320, y = 0 at row 200), what fillRect draws a strip from x = 0 to 1 under y = 3?', answer: 'fillRect(320, 200, 32, −96): 32 pixels wide, 96 rows up from the axis.' },
    code: [{ append: `function drawRiemann(ctx, view, f, a, b, n, where, color) {
  const h = (b - a) / n
  const y0 = toScreenY(0, view)
  const width = toScreenX(a + h, view) - toScreenX(a, view)
  ctx.fillStyle = color
  ctx.globalAlpha = 0.3
  for (let i = 0; i < n; i = i + 1) {
    const x = toScreenX(a + i * h, view)
    const top = toScreenY(f(a + (i + where) * h), view)
    ctx.fillRect(x, y0, width, top - y0)
  }
  ctx.globalAlpha = 1
}` }],
    explain: [
      { code: 'function drawRiemann(ctx, view, f, a, b, n, where, color) {', meaning: 'Draw the n rectangles that riemann adds up, so you can see the area it measures.' },
      { code: 'const h = (b - a) / n', meaning: 'Each rectangle\'s width in world units.' },
      { code: 'const y0 = toScreenY(0, view)', meaning: 'Rectangles stand on the x-axis.' },
      { code: '  const width = toScreenX(a + h, view) - toScreenX(a, view)', meaning: 'The strip width, in pixels.' },
      { code: 'ctx.fillStyle = color', meaning: 'Rectangles are filled, not outlined.' },
      { code: 'ctx.globalAlpha = 0.3', meaning: 'See-through, so the curve stays visible behind them.' },
      { code: 'for (let i = 0; i < n; i = i + 1) {', meaning: 'One rectangle per pass.' },
      { code: 'const x = toScreenX(a + i * h, view)', meaning: 'The rectangle\'s left edge in pixels.' },
      { code: '    const top = toScreenY(f(a + (i + where) * h), view)', meaning: 'The row of the rectangle\'s height, sampled where riemann samples it.' },
      { code: '    ctx.fillRect(x, y0, width, top - y0)', meaning: 'From the axis to the top. Above the axis top − y0 is negative, and the rectangle grows upwards.' },
      { code: '  ctx.globalAlpha = 1', meaning: 'Back to solid, so later drawing is not faded.' },
    ],
    picture: `const f = makeFunction("x^3/8 - 3x/2 + 1", "x")
drawGraph(ctx, view, [f])
drawRiemann(ctx, view, f, -5, 5, 10, 0.5, colors.curves[1])
ctx.fillStyle = colors.ink
ctx.fillText("midpoint sum, 10 strips: " + riemann(f, -5, 5, 10, 0.5).toFixed(4), 12, 20)`,
    tryIt: ['drawRiemann(ctx, view, makeFunction("x^3/8 - 3x/2 + 1", "x"), -5, 5, 40, 0.5, colors.curves[2])', 'riemann(makeFunction("x^3/8 - 3x/2 + 1", "x"), -5, 5, 1000, 0.5)'],
    checks: [
      { call: 'record(ctx => drawRiemann(ctx, view, x => 2, 0, 4, 2, 0, "red")).filter(op => op[0] === "fillRect").map(op => op.slice(1))', expect: [[320, 200, 64, -64], [384, 200, 64, -64]], message: 'Two strips under y = 2 from 0 to 4: each 64 pixels wide, from row 200 up 64 rows.' },
      { call: 'record(ctx => drawRiemann(ctx, view, x => -1, 0, 1, 1, 0, "red")).filter(op => op[0] === "fillRect").map(op => op.slice(1))', expect: [[320, 200, 32, 32]], message: 'Below the axis the height is positive: the rectangle grows downwards.' },
    ],
    quiz: [
      { q: 'On screen, a rectangle above the axis has fillRect height…', options: ['Negative, since rows count downwards', 'Positive', 'Zero', 'Equal to f(x)'], answer: 0, why: 'toScreenY(f) is a smaller row number than toScreenY(0).' },
    ],
  },
  {
    id: 'gr-trapezoid', module: M, title: 'Trapezoids: join the dots', minutes: 12,
    objective: 'Replace each rectangle with a trapezoid whose top joins the curve at both ends.',
    why: { title: 'Straight lines instead of flat tops', story: 'You already draw curves as straight lines between samples. Do the same for area: in each strip, join f at the left end to f at the right end. The shape under that line is a trapezoid, and its area is easy.' },
    math: [
      'A trapezoid with parallel sides $y_0$ and $y_1$ and width h has area $h\\frac{y_0 + y_1}{2}$: the width times the average height.',
      'Add the strips and every inside point is shared by two trapezoids, so it counts fully, while the two end points count half: $h\\left(\\tfrac12 f_0 + f_1 + \\dots + f_{n-1} + \\tfrac12 f_n\\right)$.',
      'The trapezoid rule is the average of the left and right sums. Its error, like the midpoint\'s, shrinks like $1/n^2$, but on the other side: for a curve bending upwards the trapezoids sit above it.',
    ],
    notation: [{ tex: t`T_n = h\left(\tfrac12 f(x_0) + f(x_1) + \cdots + f(x_{n-1}) + \tfrac12 f(x_n)\right)`, say: 'The trapezoid rule with n strips.' }],
    predict: { question: 'The trapezoid rule for x² on [0, 1] with 4 strips?', answer: 'The average of left 0.21875 and right 0.46875: 0.34375. A little above 1/3, because x² bends upwards.' },
    proof: {"title":"The trapezoid rule is an average","claim":"The trapezoid sum is the average of the left and the right Riemann sums.","steps":["Left sum: $h[f(x_0) + f(x_1) + \\dots + f(x_{n-1})]$. Right sum: $h[f(x_1) + \\dots + f(x_n)]$.","Their average is $h[\\tfrac12 f(x_0) + f(x_1) + \\dots + f(x_{n-1}) + \\tfrac12 f(x_n)]$: inner points in full, the two ends halved.","That is exactly the code: (f(a) + f(b))/2 plus the inner values, times h. When f is rising, the left sum is too small and the right too big, and the average cancels most of both errors."]},
    code: [{ append: `function trapezoid(f, a, b, n) {
  const h = (b - a) / n
  let total = (f(a) + f(b)) / 2
  for (let i = 1; i < n; i = i + 1) {
    total = total + f(a + i * h)
  }
  return total * h
}` }],
    explain: [
      { code: 'function trapezoid(f, a, b, n) {', meaning: 'Like riemann, but each strip is a trapezoid: a slanted top that joins the curve at both edges.' },
      { code: 'const h = (b - a) / n', meaning: 'The width of each strip.' },
      { code: '  let total = (f(a) + f(b)) / 2', meaning: 'The two end points count half.' },
      { code: '  for (let i = 1; i < n; i = i + 1) {', meaning: 'Every inside point, x₁ to xₙ₋₁, counts fully.' },
      { code: 'total = total + f(a + i * h)', meaning: 'Inner edges are shared by two trapezoids, so each counts in full; the two outer edges counted half above.' },
      { code: '  return total * h', meaning: 'Multiply by the width once at the end, not in every step.' },
    ],
    tryIt: ['trapezoid(x => x * x, 0, 1, 4)', 'trapezoid(Math.sin, 0, Math.PI, 10)', '[10, 20, 40].map(n => trapezoid(Math.sin, 0, Math.PI, n) - 2)'],
    checks: [
      { call: 'trapezoid(x => x * x, 0, 1, 4)', expect: 0.34375, message: 'The trapezoid rule for x² on [0, 1] with 4 strips is 0.34375.' },
      { call: 'trapezoid(x => 2 * x + 1, 0, 3, 1)', expect: 12, message: 'A straight line is measured exactly, even with one strip: (1 + 7)/2 × 3 = 12.' },
    ],
    quiz: [
      { q: 'Which functions does the trapezoid rule measure exactly?', options: ['Straight lines', 'Parabolas', 'All polynomials', 'None'], answer: 0, why: 'The trapezoid\'s top is the line itself.' },
      { q: 'For a curve that bends upwards (like x²), trapezoids…', options: ['Overestimate', 'Underestimate', 'Are exact', 'Can do either'], answer: 0, why: 'The chord lies above the curve.' },
    ],
  },
  {
    id: 'gr-simpson', module: M, title: 'Simpson\'s rule: fit parabolas', minutes: 14,
    objective: 'Fit a parabola through each pair of strips, and get errors that shrink like 1/n⁴.',
    why: { title: 'The rule calculators use', story: 'Midpoints err one way, trapezoids the other way, by about twice as much. Weigh them 2 : 1 and the errors cancel. The result is the same as fitting a parabola through each three neighbouring points: Thomas Simpson\'s rule from 1743, still the standard for numerical integration.' },
    math: [
      'Over two strips with values $f_0, f_1, f_2$, the area under the parabola through the three points is $\\frac{h}{3}(f_0 + 4f_1 + f_2)$.',
      'Chain pairs of strips together and the weights run 1, 4, 2, 4, 2, …, 4, 1: inside points shared by two parabolas get 2, middle points 4. So n must be **even**.',
      'Simpson is exact for cubics as well as parabolas, and its error shrinks like $1/n^4$: double the strips and the error drops 16-fold. The table in the widget compares all four rules.',
    ],
    notation: [{ tex: t`S_n = \frac{h}{3}\left(f_0 + 4f_1 + 2f_2 + 4f_3 + \cdots + 4f_{n-1} + f_n\right)`, say: 'Simpson\'s rule; n must be even.' }],
    widget: 'error-table',
    predict: { question: 'Simpson for x² on [0, 1] with only 2 strips?', answer: 'h = 1/2: (1/6)(0 + 4 × 1/4 + 1) = 2/6 = 1/3 exactly. Parabolas fit x² perfectly.' },
    code: [{ append: `function simpson(f, a, b, n) {
  if (n % 2 === 1) n = n + 1
  const h = (b - a) / n
  let total = f(a) + f(b)
  for (let i = 1; i < n; i = i + 1) {
    const weight = i % 2 === 1 ? 4 : 2
    total = total + weight * f(a + i * h)
  }
  return total * h / 3
}` }],
    explain: [
      { code: 'function simpson(f, a, b, n) {', meaning: 'Simpson\'s rule: fit a parabola over each pair of strips. It is exact for cubics and very accurate for smooth curves.' },
      { code: '  if (n % 2 === 1) n = n + 1', meaning: '% is the remainder: an odd n leaves 1 when divided by 2, so round it up to even.' },
      { code: 'const h = (b - a) / n', meaning: 'The width of each strip.' },
      { code: 'let total = f(a) + f(b)', meaning: 'The two ends have weight 1.' },
      { code: 'for (let i = 1; i < n; i = i + 1) {', meaning: 'The inner points, which alternate between weight 4 and weight 2.' },
      { code: '    const weight = i % 2 === 1 ? 4 : 2', meaning: 'Odd points are parabola middles (weight 4); even inside points are shared ends (weight 2).' },
      { code: 'total = total + weight * f(a + i * h)', meaning: 'Add each inner value with its weight: 1, 4, 2, 4, …, 2, 4, 1.' },
      { code: '  return total * h / 3', meaning: 'The h/3 from the area under one parabola.' },
    ],
    tryIt: ['simpson(x => x * x, 0, 1, 2)', 'simpson(x => x ** 3, 0, 2, 2)', 'simpson(Math.sin, 0, Math.PI, 10) - 2', '[10, 20].map(n => simpson(Math.sin, 0, Math.PI, n) - 2)'],
    checks: [
      { call: 'simpson(x => x * x, 0, 1, 2)', expect: 1 / 3, tolerance: 1e-12, message: 'Simpson with 2 strips is exact for x².' },
      { call: 'simpson(x => x ** 4, 0, 1, 2)', expect: 0.20833333333333334, tolerance: 1e-12, message: 'For x⁴ on [0, 1] with 2 strips: (1/6)(0 + 4/16 + 1) = 0.208333…' },
      { call: 'simpson(x => x ** 4, 0, 1, 3)', expect: simpsonX4(4), tolerance: 1e-12, message: 'An odd n should be rounded up to the next even number.' },
    ],
    quiz: [
      { q: 'Simpson\'s error is 10⁻⁴ with 10 strips. About what with 20?', options: ['6 × 10⁻⁶ (divided by 16)', '2.5 × 10⁻⁵', '5 × 10⁻⁵', '10⁻⁸'], answer: 0, why: 'A 1/n⁴ error drops 2⁴ = 16-fold when n doubles.' },
      { q: 'Why must n be even?', options: ['Each parabola covers two strips', 'To avoid dividing by zero', 'Odd numbers are inaccurate', 'It need not be'], answer: 0, why: 'Strips are taken in pairs.' },
    ],
  },
  {
    id: 'gr-area-function', module: M, title: 'Area as a function: the fundamental theorem', minutes: 16,
    objective: 'Turn "area from a to x" into a function of x, graph it, and discover that its slope is f.',
    why: { title: 'The biggest idea in calculus', story: 'Newton and Leibniz both saw it in the 1660s and 1670s: slopes and areas are opposite operations. Grow the area under f a little further to the right, and the extra sliver is a thin strip of height f(x). So the area grows at rate f(x). You can check it with tools you built yourself.' },
    math: [
      'Fix a start a and let the end move: $A(x) = \\int_a^x f(t)\\,dt$ is the **area function**. Each x gives an area, so it is a function you can graph.',
      'Move from x to x + h. The area gains a thin strip of height about f(x) and width h, so $A(x + h) - A(x) \\approx f(x)\\,h$. Divide by h and let h shrink: $A\'(x) = f(x)$. That is the **fundamental theorem of calculus**.',
      'Turned around: to find an area exactly, find any function F with $F\' = f$ (an **antiderivative**). Then $\\int_a^b f = F(b) - F(a)$. For f = cos, F = sin: the area under cos from 0 to π/2 is sin(π/2) − sin(0) = 1.',
    ],
    notation: [{ tex: t`\frac{d}{dx}\int_a^x f(t)\,dt = f(x) \qquad \int_a^b f(x)\,dx = F(b) - F(a)\ \text{ when } F' = f`, say: 'The fundamental theorem, both ways round.' }],
    widget: 'area-function',
    predict: { question: 'f(x) = 2x and a = 0. What is the area A(3)? What is A(x) in general, and its slope?', answer: 'A triangle, ½ × 3 × 6 = 9. In general x², whose slope is 2x: f again.' },
    proof: {"title":"The fundamental theorem of calculus","claim":"If A(x) is the area under a continuous f from a to x, then A′(x) = f(x).","steps":["A(x + h) − A(x) is the area of a thin strip from x to x + h.","That strip lies between two rectangles of width h: one as tall as the lowest value of f on the strip, one as tall as the highest. So $m_h \\cdot h \\le A(x+h) - A(x) \\le M_h \\cdot h$.","Divide by h: the slope of A's secant is between $m_h$ and $M_h$. As h shrinks, both close in on f(x), because f is continuous.","So the slope of A at x is f(x). Areas and slopes undo each other: this is why an integral can be found from an antiderivative, the method of Newton and Leibniz."]},
    code: [{ append: `function areaFunction(f, a) {
  return x => simpson(f, a, x, 200)
}` }],
    explain: [
      { code: 'function areaFunction(f, a) {', meaning: 'A new function A(x): the area under f from a fixed start a up to x. The fundamental theorem says A′ = f.' },
      { code: '  return x => simpson(f, a, x, 200)', meaning: 'A new function: give it x and it measures the area from a to x with Simpson\'s rule. Like derivativeOf, it builds a function from a function.' },
    ],
    picture: `const f = makeFunction("cos(x)", "x")
drawGraph(ctx, view, [f, areaFunction(f, 0)])
drawRiemann(ctx, view, f, 0, 4, 80, 0.5, colors.curves[0])`,
    tryIt: ['areaFunction(Math.cos, 0)(Math.PI / 2)', 'areaFunction(x => 2 * x, 0)(3)', 'derivative(areaFunction(Math.exp, 0), 1)', 'Math.exp(1)'],
    checks: [
      { call: 'areaFunction(Math.cos, 0)(Math.PI / 2)', expect: 1, tolerance: 1e-9, message: 'The area under cos from 0 to π/2 is 1.' },
      { call: 'areaFunction(x => 2 * x, 1)(3)', expect: 8, tolerance: 1e-9, message: 'From 1 to 3 under 2x: 3² − 1² = 8.' },
      { call: 'derivative(areaFunction(x => x * x, 0), 3)', expect: 9, tolerance: 1e-6, message: 'The slope of the area function is f itself: 3² = 9.' },
    ],
    quiz: [
      { q: 'A(x) = ∫₀ˣ f(t) dt. Where is A increasing?', options: ['Where f(x) > 0', 'Where f is increasing', 'Where f(x) = 0', 'Everywhere'], answer: 0, why: 'A′ = f, and a positive slope means increasing: positive area is being added.' },
      { q: 'Using F(x) = x³/3, what is ∫₀³ x² dx?', options: ['9', '27', '3', '6'], answer: 0, why: 'F(3) − F(0) = 27/3 = 9.' },
    ],
  },
  {
    id: 'gr-area-between', module: M, title: 'The area between two graphs', minutes: 12,
    objective: 'Measure the area enclosed between two curves, from crossing to crossing.',
    why: { title: 'Putting it all together', story: 'How much land lies between a road and a river? How much more does one plan earn than another over a year? Both are areas between two curves. You need where the curves cross (Module 6) and an area (this module), and nothing else.' },
    math: [
      'Between two neighbouring crossings, one curve stays on top. The area between them is $\\left|\\int (f - g)\\,dx\\right|$: the integral of the difference, made positive whichever one is on top.',
      'Integrating the difference piece by piece, crossing to crossing, keeps each piece\'s sign constant, so no area cancels.',
    ],
    notation: [{ tex: t`\text{area} = \sum_i \left|\int_{x_i}^{x_{i+1}} \big(f(x) - g(x)\big)\,dx\right|`, say: 'Add the areas of the pieces between neighbouring crossings.' }],
    predict: { question: 'y = x and y = x²/4 cross at 0 and 4. What area lies between them?', answer: '∫₀⁴ (x − x²/4) dx = 8 − 64/12 = 8/3 ≈ 2.667.' },
    explainBack: {"prompt":"Explain why Simpson's rule beats the Riemann sum for the same number of strips, and what areaBetween has to do at the crossing points.","model":"A Riemann sum puts a flat top on each strip, so on a sloping curve every strip is wrong by a little triangle; the error shrinks only in proportion to the strip width. The trapezoid rule uses a slanted top, the average of the left and right sums, which cancels most of that. Simpson's rule fits a parabola through each pair of strips, which follows curvature too, so its error shrinks like the fourth power of the width. areaBetween finds where f and g cross, integrates f − g between neighbouring crossings, and adds the sizes (absolute values), because between some crossings f is on top and between others g is, and the signed areas would cancel."},
    code: [{ append: `function areaBetween(f, g, view) {
  const xs = intersections(f, g, view).map(p => p[0])
  let total = 0
  for (let i = 0; i + 1 < xs.length; i = i + 1) {
    total = total + Math.abs(simpson(x => f(x) - g(x), xs[i], xs[i + 1], 200))
  }
  return total
}` }],
    explain: [
      { code: 'function areaBetween(f, g, view) {', meaning: 'The total area enclosed between two curves, counting every region as positive.' },
      { code: '  const xs = intersections(f, g, view).map(p => p[0])', meaning: 'Just the x of each crossing, left to right.' },
      { code: 'let total = 0', meaning: 'The sum of the regions\' areas.' },
      { code: '  for (let i = 0; i + 1 < xs.length; i = i + 1) {', meaning: 'Each neighbouring pair of crossings, xs[i] and xs[i + 1], bounds one piece.' },
      { code: '    total = total + Math.abs(simpson(x => f(x) - g(x), xs[i], xs[i + 1], 200))', meaning: 'The area of the piece, made positive.' },
      { code: 'return total', meaning: 'The whole enclosed area.' },
    ],
    picture: `const f = makeFunction("sin(x)", "x")
const g = makeFunction("0.3x", "x")
drawGraph(ctx, view, [f, g])
const xs = intersections(f, g, view).map(p => p[0])
drawRiemann(ctx, view, x => f(x) - g(x), xs[0], xs[xs.length - 1], 60, 0.5, colors.curves[2])
ctx.fillStyle = colors.ink
ctx.fillText("area between: " + areaBetween(f, g, view).toFixed(4), 12, 20)`,
    tryIt: ['areaBetween(x => x, x => x * x / 4, view)', 'areaBetween(Math.sin, x => 0.3 * x, view)', 'areaBetween(makeFunction("x^2/4", "x"), Math.cos, view)'],
    checks: [
      { call: 'areaBetween(x => x, x => x * x / 4, view)', expect: 8 / 3, tolerance: 1e-9, message: 'Between y = x and y = x²/4 the area is 8/3.' },
      { call: 'areaBetween(Math.sin, x => 0.3 * x, view)', expect: 2 * (1 - Math.cos(2.3564411498561615) - 0.15 * 2.3564411498561615 ** 2), tolerance: 1e-7, message: 'sin x and 0.3x enclose two equal pieces; they must not cancel.' },
    ],
    quiz: [
      { q: 'Why not just integrate f − g from the first crossing to the last?', options: ['Pieces where g is on top would cancel pieces where f is', 'It is too slow', 'Simpson cannot do it', 'It gives the same answer'], answer: 0, why: 'The two pieces between sin x and 0.3x would add to 0.' },
    ],
  },
]

// Simpson's rule for x⁴ on [0, 1] with n strips, worked out here for the check above.
function simpsonX4(n) {
  const h = 1 / n
  let total = 1
  for (let i = 1; i < n; i++) total += (i % 2 ? 4 : 2) * (i * h) ** 4
  return total * h / 3
}
