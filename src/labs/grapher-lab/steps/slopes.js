// Module 6: Roots and slopes. From a table of values to roots (sign changes, bisection), then
// slopes: secants, the derivative as a limit, tangents, Newton's method, turning points, crossings.
const t = String.raw
const M = 'Roots and slopes'

const CUBIC = 'makeFunction("x^3/8 - 3x/2", "x")'
const mark = (list, color) => `for (const x of ${list}) dot(ctx, toScreenX(x, view), toScreenY(0, view), ${color})`

export const slopes = [
  {
    id: 'gr-table', module: M, title: 'A table of values, and its differences', minutes: 12,
    objective: 'List x and f(x) at even steps, and read how fast f changes from the differences.',
    why: { title: 'The calculator\'s table page', story: 'Every graphing calculator has a table next to the graph: x down one side, f(x) down the other. A table shows numbers a picture hides. And the gaps between neighbouring values, the differences, tell you how fast the function is changing: the first idea of calculus.' },
    math: [
      'Take steps of equal size in x and look at how much f changes each time: the **first differences** Δf. For $f(x) = 3x + 1$ they are all 3: a straight line changes by the same amount every step, and that amount is its **slope**.',
      'For $f(x) = x^2$ the differences are 1, 3, 5, 7, …: they grow, because the curve gets steeper. Their own differences, the **second differences**, are all 2. Constant second differences mean a quadratic.',
      'Change rate = change in f ÷ change in x. Keep that in mind: the rest of this module is about making the step in x smaller and smaller.',
    ],
    notation: [{ tex: t`\Delta f = f(x + \Delta x) - f(x) \qquad \text{rate} = \frac{\Delta f}{\Delta x}`, say: 'How much f changes over one step, and the rate of change.' }],
    widget: 'differences',
    predict: { question: 'For f(x) = x³, what are the first differences from x = 0 to 4 in steps of 1? Are the second differences constant?', answer: 'Values 0, 1, 8, 27, 64; first differences 1, 7, 19, 37; second 6, 12, 18: not constant (the third differences are, all 6).' },
    recall: [{"q":"How does plotFunction avoid drawing a vertical line through the asymptote of 1/x?","a":"It lifts the pen when the jump between neighbouring points is more than a screen's height, and at values that are not finite."},{"q":"Zooming by k = 0.5 about (2, 1): where does the left edge xmin = −10 go?","a":"2 + (−10 − 2) × 0.5 = −4."},{"q":"From module 3: what does run do with the line a := 5, then with a^2?","a":"Stores 5 under a and shows 5; then calculates a^2 with a = 5 and shows 25 (and stores it as ans)."},{"q":"From module 1: why does the tokenizer reject \"2 # 3\"?","a":"# is not a digit, point, space, letter or known operator, so it throws an error naming the symbol and its position."}],
    project: {"title":"calculus.js","text":"Numerical calculus gets its own file, **calculus.js**: tables, roots, slopes and areas. It takes functions as plain JavaScript functions (made by makeFunction), so it does not need the parser at all."},
    code: [{ append: `function table(f, start, step, count) {
  const rows = []
  for (let i = 0; i < count; i = i + 1) {
    const x = Number((start + i * step).toPrecision(12))
    rows.push([x, f(x)])
  }
  return rows
}` }],
    explain: [
      { code: 'function table(f, start, step, count) {', meaning: 'A table of values, like the Lists & Spreadsheet page: count rows, starting at x = start, going up by step.' },
      { code: 'const rows = []', meaning: 'Each row will be a pair [x, f(x)].' },
      { code: 'for (let i = 0; i < count; i = i + 1) {', meaning: 'One pass per row. Using i × step (rather than adding step again and again) keeps rounding errors from piling up.' },
      { code: '    const x = Number((start + i * step).toPrecision(12))', meaning: 'Work out each x from the start, not by adding step again and again, so rounding errors cannot pile up. toPrecision tidies 0.30000000000000004.' },
      { code: '    rows.push([x, f(x)])', meaning: 'One row of the table: x and its value.' },
      { code: 'return rows', meaning: 'The finished table, top row first.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f])
for (const [x, y] of table(f, -6, 1, 13)) dot(ctx, toScreenX(x, view), toScreenY(y, view), colors.ink)`,
    tryIt: ['table(makeFunction("3x+1", "x"), 0, 1, 5)', 'table(makeFunction("x^2", "x"), 0, 1, 6)', 'table(makeFunction("x^2", "x"), 0, 0.1, 4)'],
    checks: [
      { call: 'table(x => x * x, 0, 1, 4)', expect: [[0, 0], [1, 1], [2, 4], [3, 9]], message: 'table(f, 0, 1, 4) should give 4 rows: x = 0, 1, 2, 3 with f(x).' },
      { call: 'table(x => x, 0, 0.1, 4).map(row => row[0])', expect: [0, 0.1, 0.2, 0.3], tolerance: 0, message: 'Compute x = start + i × step, tidied with toPrecision(12), so 0.3 is exactly 0.3.' },
      { call: 'table(x => 2 * x, -1, 0.5, 3)', expect: [[-1, -2], [-0.5, -1], [0, 0]], message: 'Start at start, and take count rows.' },
    ],
    quiz: [
      { q: 'The first differences of a function are 5, 5, 5, 5. What kind of function is it?', options: ['Linear, with slope 5 per step', 'Quadratic', 'Constant', 'Exponential'], answer: 0, why: 'Equal changes for equal steps is a straight line.' },
      { q: 'Second differences all equal 2 means…', options: ['A quadratic', 'A straight line', 'A cubic', 'Nothing'], answer: 0, why: 'For ax² + bx + c the second differences are 2a × step².' },
    ],
  },
  {
    id: 'gr-sign-change', module: M, title: 'Roots hide between + and −', minutes: 12,
    objective: 'Scan a range for places where f changes sign: each one traps a root.',
    why: { title: 'Where does the graph cross zero?', story: 'Solving f(x) = 0 is the most common question in algebra. Most equations, like x³/8 − 3x/2 = 0.5, have no neat formula. But a graph shows the answer at a glance: wherever the curve passes from below the axis to above it, it must cross zero somewhere in between.' },
    math: [
      'A **root** (or zero) of f is an x with f(x) = 0: where the graph meets the x-axis.',
      'The **intermediate value theorem** says: if f is continuous (no breaks) on [a, b], and f(a) and f(b) have opposite signs, then f has a root between a and b. You cannot get from below the axis to above it without crossing.',
      'A sign change is when f(a) × f(b) < 0: a negative times a positive. But "continuous" matters. tan(x) changes sign across its asymptotes without ever being 0 there. We will catch those false roots later in this module, when we find all the roots.',
    ],
    notation: [{ tex: t`f(a)\,f(b) < 0 \ \text{and}\ f \text{ continuous} \;\Rightarrow\; f(c) = 0 \text{ for some } c \in (a, b)`, say: 'The intermediate value theorem.' }],
    predict: { question: 'Scanning x² − 2 from −3 to 3 in steps of 1, which intervals show a sign change?', answer: 'Values 7, 2, −1, −2, −1, 2, 7: sign changes on [−2, −1] and [1, 2], trapping −√2 and √2.' },
    proof: {"title":"Why a sign change means a root","claim":"If f is continuous on [a, b] (its graph has no jumps) and f(a), f(b) have opposite signs, then f(c) = 0 for some c between a and b. This is the **intermediate value theorem**.","steps":["Halve the interval. At the midpoint m, either f(m) = 0 (done) or f(m) has the opposite sign to one of the ends. Keep that half: it still has a sign change.","Repeat for ever. The intervals are nested, each half the last, so their left ends rise and their right ends fall towards one single number c.","f(a_k) ≤ 0 ≤ f(b_k) (or the other way round) at every stage, and both ends close in on c. Because f has no jumps, f(c) cannot be anything but 0.","Continuity matters: 1/x changes sign between −1 and 1 but is never 0. Its graph jumps at x = 0. That is why roots() checks |f(r)| is tiny before keeping a root."]},
    code: [{ append: `function signChanges(f, a, b, count) {
  const found = []
  let x0 = a
  let y0 = f(a)
  for (let i = 1; i <= count; i = i + 1) {
    const x1 = a + (b - a) * i / count
    const y1 = f(x1)
    if (y0 * y1 < 0 || y1 === 0) found.push([x0, x1])
    x0 = x1
    y0 = y1
  }
  return found
}` }],
    explain: [
      { code: 'function signChanges(f, a, b, count) {', meaning: 'Walk from a to b in count equal steps and report every small interval where f changes sign: each one holds a root.' },
      { code: 'const found = []', meaning: 'The intervals found so far, as [left, right] pairs.' },
      { code: 'let x0 = a', meaning: 'The left end of the current small interval.' },
      { code: 'let y0 = f(a)', meaning: 'The value at the left end, kept so each value is worked out only once.' },
      { code: 'for (let i = 1; i <= count; i = i + 1) {', meaning: 'Step through the right ends of the count small intervals.' },
      { code: '    const x1 = a + (b - a) * i / count', meaning: 'The i-th of count equal steps from a to b.' },
      { code: 'const y1 = f(x1)', meaning: 'The value at the right end.' },
      { code: '    if (y0 * y1 < 0 || y1 === 0) found.push([x0, x1])', meaning: 'Opposite signs multiply to a negative. A value of exactly 0 is a root too; counting only the right end means it is not found twice. NaN never passes either test.' },
      { code: '    x0 = x1', meaning: 'Slide along: this sample becomes the left end of the next interval.' },
      { code: 'y0 = y1', meaning: 'Slide along: this right end is the next interval\'s left end.' },
      { code: 'return found', meaning: 'Every interval where the sign changed. An even number of roots close together can hide from this test, which is why the steps are small.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f])
ctx.fillStyle = colors.curves[2]
for (const [a, b] of signChanges(f, view.xmin, view.xmax, 20)) ctx.fillRect(toScreenX(a, view), toScreenY(0, view) - 4, toScreenX(b, view) - toScreenX(a, view), 8)`,
    tryIt: ['signChanges(x => x * x - 2, -3, 3, 6)', `signChanges(${CUBIC}, -10, 10, 20)`, 'signChanges(makeFunction("tan(x)", "x"), -3, 3, 60)'],
    checks: [
      { call: 'signChanges(x => x * x - 2, -3, 3, 6)', expect: [[-2, -1], [1, 2]], message: 'x² − 2 changes sign on [−2, −1] and [1, 2].' },
      { call: 'signChanges(x => x, -1, 1, 2)', expect: [[-1, 0]], message: 'A sample that is exactly 0 counts once, as the right end of its interval.' },
      { call: 'signChanges(x => Math.sqrt(x), -2, 2, 4)', expect: [[-1, 0]], message: 'NaN samples never count as a sign change; f(0) = 0 does.' },
    ],
    quiz: [
      { q: 'f(1) = −3 and f(2) = 5, and f is continuous. What must be true?', options: ['f has a root between 1 and 2', 'f(1.5) = 1', 'f has exactly one root', 'Nothing'], answer: 0, why: 'The intermediate value theorem. There could be more than one root, but there is at least one.' },
      { q: 'Why does tan(x) fool a sign-change test?', options: ['It changes sign across an asymptote, where it is not continuous', 'It has no roots', 'It is periodic', 'It does not'], answer: 0, why: 'The theorem needs continuity.' },
    ],
  },
  {
    id: 'gr-bisection', module: M, title: 'Bisection: halve the interval', minutes: 14,
    objective: 'Narrow a sign change down to a root by halving the interval again and again.',
    why: { title: 'From "somewhere in here" to 15 digits', story: 'A sign change tells you a root is between 1 and 2. Check the middle, 1.5: whichever half still has a sign change holds the root. Halve again, and again. It is the simplest root finder there is, and it never fails once you have a sign change.' },
    math: [
      'Each halving keeps the half where the signs differ, so the root is always trapped. After n halvings the interval is $\\frac{b - a}{2^n}$ wide.',
      'Ten halvings shrink it by $2^{10} \\approx 1000$; 50 halvings by about $10^{15}$, which is as precise as JavaScript numbers get. To gain one decimal digit takes $\\log_2 10 \\approx 3.3$ halvings.',
      'Step through the widget to watch the interval close in on √2.',
    ],
    notation: [{ tex: t`\text{width after } n \text{ halvings} = \frac{b-a}{2^n}`, say: 'Bisection gains one binary digit per step.' }],
    widget: 'bisection',
    predict: { question: 'Bisecting x² − 2 on [1, 2]: what are the first two midpoints, and which half is kept each time?', answer: 'm = 1.5: f = 0.25 > 0, keep [1, 1.5]. m = 1.25: f = −0.4375 < 0, keep [1.25, 1.5].' },
    proof: {"title":"How fast bisection closes in","claim":"After k halvings, the middle of the interval is within $\\dfrac{b - a}{2^{k+1}}$ of a root.","steps":["The root is always inside the current interval, because each halving keeps the half with the sign change.","Each halving halves the width: after k of them it is $(b - a)/2^k$.","The middle of an interval is at most half its width from any point inside it, so the error is at most $(b - a)/2^{k+1}$.","Every halving earns one more binary digit, about 0.3 decimal digits. 60 halvings take any interval narrower than a computer number can resolve."]},
    code: [{ append: `function bisect(f, a, b) {
  let fa = f(a)
  for (let i = 0; i < 60; i = i + 1) {
    const m = (a + b) / 2
    const fm = f(m)
    if (fa * fm <= 0) {
      b = m
    } else {
      a = m
      fa = fm
    }
  }
  return (a + b) / 2
}` }],
    explain: [
      { code: 'function bisect(f, a, b) {', meaning: 'Find a root inside [a, b], where f(a) and f(b) have opposite signs, by halving the interval over and over.' },
      { code: 'let fa = f(a)', meaning: 'The sign at the left end is all we need to remember.' },
      { code: '  for (let i = 0; i < 60; i = i + 1) {', meaning: '60 halvings: more than enough for full precision.' },
      { code: 'const m = (a + b) / 2', meaning: 'The midpoint.' },
      { code: 'const fm = f(m)', meaning: 'The value there decides which half keeps the root.' },
      { code: '    if (fa * fm <= 0) {', meaning: 'The signs at a and m differ (or f(m) is 0): the root is in the left half.' },
      { code: '      b = m', meaning: 'Keep [a, m].' },
      { code: '      a = m', meaning: 'Otherwise keep [m, b]. f(a) changes too, so remember the new fa.' },
      { code: 'fa = fm', meaning: 'The left end moved to m, so its value is fm now.' },
      { code: 'return (a + b) / 2', meaning: 'After 60 halvings the interval is narrower than a computer number can show; its middle is the root.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f])
${mark('signChanges(f, view.xmin, view.xmax, 20).map(([a, b]) => bisect(f, a, b))', 'colors.ink')}`,
    tryIt: ['bisect(x => x * x - 2, 1, 2)', 'Math.sqrt(2)', 'bisect(Math.cos, 1, 2) * 2', `bisect(${CUBIC}, 3, 4)`],
    checks: [
      { call: 'bisect(x => x * x - 2, 1, 2)', expect: Math.SQRT2, tolerance: 1e-12, message: 'Bisecting x² − 2 on [1, 2] should find √2.' },
      { call: 'bisect(Math.cos, 1, 2)', expect: Math.PI / 2, tolerance: 1e-12, message: 'cos has a root at π/2.' },
      { call: 'bisect(x => x * x - 2, -2, -1)', expect: -Math.SQRT2, tolerance: 1e-12, message: 'It must work when f(a) is positive and f(b) negative too.' },
    ],
    quiz: [
      { q: 'An interval of width 1 is halved 20 times. About how wide is it now?', options: ['One millionth (2⁻²⁰ ≈ 10⁻⁶)', 'One twentieth', 'One thousandth', 'Zero'], answer: 0, why: '2²⁰ = 1 048 576.' },
      { q: 'What does bisection need before it starts?', options: ['An interval with a sign change', 'The derivative', 'A formula for the root', 'A guess close to the root'], answer: 0, why: 'With a sign change, it cannot fail; without one, it has nothing to trap.' },
    ],
  },
  {
    id: 'gr-roots', module: M, title: 'Every root on the screen', minutes: 12,
    objective: 'Find all roots in view: scan for sign changes, bisect each, and throw away false roots at asymptotes.',
    why: { title: 'The calculator\'s "zero" tool', story: 'Combine the last two steps: scan the screen for sign changes, then bisect each one. One problem is left. tan(x) changes sign across each asymptote, and bisection happily homes in on π/2, where tan is not zero at all, but enormous. A real root has f(root) ≈ 0, so check.' },
    math: [
      'A root found by bisection should satisfy f(r) ≈ 0. At an asymptote, f(r) is huge instead. Testing |f(r)| < 10⁻⁶ separates the two.',
      'Scanning with one sample per pixel finds every crossing you could see. Two roots closer together than a pixel could be missed: zooming in fixes that, just as on a real calculator.',
    ],
    predict: { question: 'How many roots does tan(x) have in the standard view, from −10 to 10?', answer: 'Seven: x = kπ for k = −3, …, 3 (−9.42 to 9.42). The six asymptotes are sign changes but not roots.' },
    code: [{ append: `function roots(f, view) {
  return signChanges(f, view.xmin, view.xmax, view.width)
    .map(([a, b]) => bisect(f, a, b))
    .filter(r => Math.abs(f(r)) < 1e-6)
}` }],
    explain: [
      { code: 'function roots(f, view) {', meaning: 'Every root you can see in the view: find the sign changes, one per pixel column, then pin each one down by bisection.' },
      { code: '  return signChanges(f, view.xmin, view.xmax, view.width)', meaning: 'One interval per pixel column, so every visible crossing is caught.' },
      { code: '    .map(([a, b]) => bisect(f, a, b))', meaning: 'map turns each interval into a root, using bisect.' },
      { code: '    .filter(r => Math.abs(f(r)) < 1e-6)', meaning: 'filter keeps only the real roots: where f is truly close to 0, not at an asymptote.' },
    ],
    picture: `const f = makeFunction("tan(x)", "x")
drawGraph(ctx, view, [f])
${mark('roots(f, view)', 'colors.ink')}`,
    tryIt: ['roots(x => x * x - 2, view)', 'roots(makeFunction("tan(x)", "x"), view).length', `roots(${CUBIC}, view)`, 'roots(makeFunction("sin(x) - 0.3x", "x"), view)'],
    checks: [
      { call: 'roots(x => x * x - 2, view)', expect: [-Math.SQRT2, Math.SQRT2], tolerance: 1e-9, message: 'x² − 2 has roots −√2 and √2.' },
      { call: 'roots(makeFunction("tan(x)", "x"), view).length', expect: 7, message: 'tan has 7 roots in view; drop the asymptotes with |f(r)| < 1e-6.' },
      { call: `roots(${CUBIC}, view)`, expect: [-Math.sqrt(12), 0, Math.sqrt(12)], tolerance: 1e-9, message: 'x³/8 − 3x/2 = x(x² − 12)/8 has roots 0 and ±√12.' },
    ],
    quiz: [
      { q: 'Why check |f(r)| < 10⁻⁶ after bisecting?', options: ['A sign change at an asymptote is not a root', 'Bisection is inaccurate', 'To round the answer', 'It is not needed'], answer: 0, why: 'At an asymptote, f(r) is enormous.' },
      { q: 'x(x² − 12)/8 = 0. What are the roots?', options: ['0 and ±√12', '±12', '0 and 12', '±√8'], answer: 0, why: 'A product is 0 when a factor is 0: x = 0 or x² = 12.' },
    ],
  },
  {
    id: 'gr-secant', module: M, title: 'Slope between two points', minutes: 14,
    objective: 'Work out the slope between two points of a curve, and draw the line through a point with a given slope.',
    why: { title: 'How steep is a curve?', story: 'A straight line has one slope everywhere. A curve does not: x³/8 − 3x/2 goes down, flattens, and climbs. To measure steepness at a point we start with what we know: the slope of a straight line through two points of the curve, called a secant.' },
    math: [
      'The **slope** of a line through $(a, f(a))$ and $(b, f(b))$ is rise over run: $m = \\dfrac{f(b) - f(a)}{b - a}$. That is the average rate of change of f between a and b.',
      'The line through a point $(x_0, y_0)$ with slope m is $y = y_0 + m(x - x_0)$, the **point-slope form**. To draw it, work out y at the left and right edges of the window and join them.',
      'Drag h in the widget smaller and smaller. The secant swings round and settles on one line that just touches the curve at the point. That limit is the next step.',
    ],
    notation: [{ tex: t`m = \frac{f(b) - f(a)}{b - a} \qquad y = y_0 + m\,(x - x_0)`, say: 'Slope from two points, and the line through a point with that slope.' }],
    widget: 'secant',
    predict: { question: 'What is the slope of x² between x = 1 and x = 3? And between 1 and 1.1?', answer: '(9 − 1)/2 = 4. Then (1.21 − 1)/0.1 = 2.1. As the gap shrinks, the slope heads towards 2.' },
    code: [{ append: `function slope(f, a, b) {
  return (f(b) - f(a)) / (b - a)
}

function drawLineThrough(ctx, view, x0, y0, m, color) {
  const left = y0 + m * (view.xmin - x0)
  const right = y0 + m * (view.xmax - x0)
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  line(ctx, 0, toScreenY(left, view), view.width, toScreenY(right, view))
}` }],
    explain: [
      { code: 'function slope(f, a, b) {', meaning: 'The slope of the line through (a, f(a)) and (b, f(b)): rise over run.' },
      { code: '  return (f(b) - f(a)) / (b - a)', meaning: 'Rise over run.' },
      { code: 'function drawLineThrough(ctx, view, x0, y0, m, color) {', meaning: 'Draw the whole straight line through (x0, y0) with slope m, from the left edge of the view to the right.' },
      { code: '  const left = y0 + m * (view.xmin - x0)', meaning: 'Point-slope form at the left edge of the window...' },
      { code: '  const right = y0 + m * (view.xmax - x0)', meaning: '...and at the right edge.' },
      { code: 'ctx.strokeStyle = color', meaning: 'The line takes the colour it is given.' },
      { code: 'ctx.lineWidth = 1.5', meaning: 'Thinner than a curve, so the curve stays the main thing.' },
      { code: '  line(ctx, 0, toScreenY(left, view), view.width, toScreenY(right, view))', meaning: 'Join the two edges: a straight line right across the screen.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f])
for (const h of [4, 2, 1]) drawLineThrough(ctx, view, 0, f(0), slope(f, 0, h), colors.curves[1])
dot(ctx, toScreenX(0, view), toScreenY(f(0), view), colors.ink)`,
    tryIt: ['slope(x => x * x, 1, 3)', 'slope(x => x * x, 1, 1.1)', 'slope(x => x * x, 1, 1.001)', 'drawLineThrough(ctx, view, 2, 1, -0.5, colors.curves[2])'],
    checks: [
      { call: 'slope(x => x * x, 1, 3)', expect: 4, message: 'The slope of x² from 1 to 3 is (9 − 1) ÷ 2 = 4.' },
      { call: 'slope(x => 3 * x + 1, -5, 7)', expect: 3, message: 'A straight line has the same slope between any two points.' },
      { call: 'record(ctx => drawLineThrough(ctx, view, 0, 0, 1, "red")).filter(op => op[0] === "moveTo" || op[0] === "lineTo").map(op => [op[1], op[2]])', expect: [[0, 520], [640, -120]], message: 'y = x across the standard view: from (−10, −10) to (10, 10), which is pixels (0, 520) and (640, −120).' },
    ],
    quiz: [
      { q: 'What does the slope between two points of a curve measure?', options: ['The average rate of change between them', 'The value at the middle', 'The area under the curve', 'The highest point'], answer: 0, why: 'Change in f divided by change in x.' },
      { q: 'The line through (2, 5) with slope 3 passes through which point?', options: ['(3, 8)', '(3, 6)', '(5, 3)', '(0, 3)'], answer: 0, why: 'y = 5 + 3(x − 2); at x = 3, y = 8.' },
    ],
  },
  {
    id: 'gr-derivative', module: M, title: 'The derivative: slope at a point', minutes: 16,
    objective: 'Estimate the slope at a single point by shrinking the gap, and graph f′ beside f.',
    why: { title: 'Speed at an instant', story: 'A car\'s average speed over an hour is distance ÷ time. Its speed at one instant, what the speedometer shows, is the limit of average speeds over shorter and shorter times. That limit is the derivative, the most important idea in calculus, and our calculator can estimate it with one line.' },
    math: [
      'The **derivative** $f\'(x)$ is the limit of secant slopes as the gap h shrinks to 0: $f\'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}$. It is the slope of the curve at x.',
      'A computer cannot take h = 0 (that would be 0 ÷ 0), so it uses a small h. A better trick is the **central difference**: step h to each side, $\\frac{f(x+h) - f(x-h)}{2h}$. Its error shrinks like h², not h, because the errors on the two sides cancel.',
      'Why not h = 10⁻¹⁵? Then f(x + h) and f(x − h) agree in almost every digit, and subtracting them leaves mostly rounding error. h = 10⁻⁵ balances the two kinds of error.',
      'Since f′(x) has a value for every x, f′ is a function too, and we can graph it. Look at the picture: f′ is 0 exactly where f turns round.',
    ],
    notation: [{ tex: t`f'(x) = \lim_{h\to 0}\frac{f(x+h) - f(x)}{h} \;\approx\; \frac{f(x+h) - f(x-h)}{2h}`, say: 'The derivative, and the central-difference estimate of it.' }],
    widget: 'secant',
    predict: { question: 'Using what you saw with x², guess the derivative of x² at x = 3. And at any x?', answer: '6. In general 2x: the slopes at 1, 2, 3 are 2, 4, 6.' },
    proof: {"title":"Why the centred difference is so accurate","claim":"$\\dfrac{f(x+h) - f(x-h)}{2h} = f'(x) + \\dfrac{h^2}{6} f'''(x) + \\dots$, while $\\dfrac{f(x+h) - f(x)}{h} = f'(x) + \\dfrac{h}{2} f''(x) + \\dots$","steps":["Near x, a smooth f is close to its Taylor polynomial: $f(x \\pm h) = f(x) \\pm h f'(x) + \\tfrac{h^2}{2} f''(x) \\pm \\tfrac{h^3}{6} f'''(x) + \\dots$ (Part 3 builds these).","Subtract the two: the $f(x)$ and $f''$ terms cancel, leaving $2h f'(x) + \\tfrac{h^3}{3} f'''(x) + \\dots$. Divide by $2h$.","So the centred error shrinks like $h^2$, the one-sided error like $h$. With $h = 10^{-5}$ that is about $10^{-10}$ against $10^{-5}$.","h cannot shrink for ever: f(x + h) − f(x − h) subtracts two nearly equal numbers, and rounding errors (about $10^{-16}$) get divided by $2h$. $10^{-5}$ balances the two errors."]},
    code: [{ append: `function derivative(f, x) {
  const h = 1e-5
  return (f(x + h) - f(x - h)) / (2 * h)
}

function derivativeOf(f) {
  return x => derivative(f, x)
}` }],
    explain: [
      { code: 'function derivative(f, x) {', meaning: 'The slope of f at the single point x, estimated from a very short secant.' },
      { code: '  const h = 1e-5', meaning: '1e-5 means 1 × 10⁻⁵ = 0.00001: small, but not so small that rounding error takes over.' },
      { code: '  return (f(x + h) - f(x - h)) / (2 * h)', meaning: 'The central difference: the slope of a tiny secant centred on x.' },
      { code: 'function derivativeOf(f) {', meaning: 'The derivative as a whole new function, f′, which can be graphed, rooted or differentiated again.' },
      { code: '  return x => derivative(f, x)', meaning: 'A new function, f′: give it an x and it gives the slope of f there. A closure again.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f, derivativeOf(f)])`,
    tryIt: ['derivative(x => x * x, 3)', 'derivative(Math.sin, 0)', 'derivative(Math.exp, 1)', '[1e-1, 1e-5, 1e-12].map(h => (Math.sin(h) - Math.sin(-h)) / (2 * h) - 1)'],
    checks: [
      { call: 'derivative(x => x * x, 3)', expect: 6, tolerance: 1e-8, message: 'The slope of x² at 3 is 6.' },
      { call: 'derivative(Math.sin, 0)', expect: 1, tolerance: 1e-8, message: 'sin has slope 1 at 0.' },
      { call: 'derivativeOf(x => x ** 3)(2)', expect: 12, tolerance: 1e-8, message: 'derivativeOf(f) should return a function of x; the slope of x³ at 2 is 12.' },
    ],
    quiz: [
      { q: 'What does f′(x) = 0 mean on a graph?', options: ['The curve is flat there (horizontal tangent)', 'The curve crosses the x-axis', 'f is zero', 'The curve is steepest'], answer: 0, why: 'Slope 0 is a horizontal line: turning points have it.' },
      { q: 'Why is the central difference better than (f(x+h) − f(x))/h?', options: ['Its error shrinks like h² instead of h', 'It uses fewer values', 'It needs no h', 'It is exact'], answer: 0, why: 'The errors from the two sides cancel to first order.' },
    ],
  },
  {
    id: 'gr-tangent', module: M, title: 'Tangent lines', minutes: 10,
    objective: 'Draw the tangent to a curve at a point, the best straight-line copy of the curve there.',
    why: { title: 'Zoom in far enough and every curve is straight', story: 'Zoom in on a smooth curve and it looks more and more like a straight line. That line is the tangent: it goes through the point with the curve\'s own slope. It is how calculators and engineers approximate hard functions near a point.' },
    math: [
      'The **tangent line** at a is the line through $(a, f(a))$ with slope $f\'(a)$: $y = f(a) + f\'(a)(x - a)$. You built both halves: derivative for the slope, drawLineThrough for the line.',
      'Near a, the tangent is the **linear approximation** of f. For example √x near 4: √4 = 2 and the slope is 1/4, so $\\sqrt{4.1} \\approx 2 + 0.1/4 = 2.025$. The true value is 2.02485.',
    ],
    notation: [{ tex: t`y = f(a) + f'(a)\,(x - a)`, say: 'The tangent line at a.' }],
    widget: 'live-graph',
    predict: { question: 'What is the tangent to x² at x = 1?', answer: 'Slope 2, through (1, 1): y = 1 + 2(x − 1) = 2x − 1.' },
    code: [{ append: `function drawTangent(ctx, view, f, a, color) {
  drawLineThrough(ctx, view, a, f(a), derivative(f, a), color)
  dot(ctx, toScreenX(a, view), toScreenY(f(a), view), color)
}` }],
    explain: [
      { code: 'function drawTangent(ctx, view, f, a, color) {', meaning: 'The tangent line at x = a: through the point on the curve, with the curve\'s slope there.' },
      { code: '  drawLineThrough(ctx, view, a, f(a), derivative(f, a), color)', meaning: 'The line through (a, f(a)) with the curve\'s slope at a.' },
      { code: '  dot(ctx, toScreenX(a, view), toScreenY(f(a), view), color)', meaning: 'Mark the point where the tangent touches.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f])
for (const a of [-4, -2, 1, 4]) drawTangent(ctx, view, f, a, colors.curves[1])`,
    tryIt: ['drawTangent(ctx, view, makeFunction("x^3/8 - 3x/2", "x"), 2, colors.curves[2])', 'derivative(Math.sqrt, 4)', 'Math.sqrt(4.1)'],
    checks: [
      { call: 'record(ctx => drawTangent(ctx, view, x => x * x, 1, "red")).filter(op => op[0] === "moveTo" || op[0] === "lineTo").map(op => [Math.round(op[1]), Math.round(op[2])])', expect: [[0, 872], [640, -408]], message: 'The tangent to x² at 1 is y = 2x − 1: from (−10, −21) to (10, 19) on screen.' },
      { call: 'record(ctx => drawTangent(ctx, view, x => x * x, 1, "red")).some(op => op[0] === "arc" && Math.round(op[1]) === 352 && Math.round(op[2]) === 168)', expect: true, message: 'Mark the point (1, 1), which is pixel (352, 168).' },
    ],
    quiz: [
      { q: 'Using the tangent at 4, estimate √4.2.', options: ['2.05', '2.1', '2.2', '4.1'], answer: 0, why: '2 + 0.2 × (1/4) = 2.05. (True value 2.0494.)' },
      { q: 'What two things fix the tangent line at a?', options: ['The point (a, f(a)) and the slope f′(a)', 'Two points of the curve', 'The roots', 'The y-intercept only'], answer: 0, why: 'A point and a slope give exactly one line.' },
    ],
  },
  {
    id: 'gr-newton', module: M, title: 'Newton\'s method: follow the tangent', minutes: 14,
    objective: 'Find a root by sliding down tangent lines, and see why it is so much faster than bisection.',
    why: { title: 'Doubling the digits each step', story: 'Bisection gains one binary digit per step: about 50 steps for full precision. Newton\'s method, from the 1600s, usually doubles the number of correct digits every step: about 5 steps. It is how calculators compute square roots, and the step you repeated with ans in Module 3 was Newton\'s method in disguise.' },
    math: [
      'Start with a guess x. Draw the tangent there and slide down it to where it hits the axis. Setting $0 = f(x) + f\'(x)(x_{new} - x)$ gives $x_{new} = x - \\dfrac{f(x)}{f\'(x)}$. Repeat.',
      'For f(x) = x² − 2 that step is $x - \\frac{x^2 - 2}{2x} = \\frac{x}{2} + \\frac1x$: exactly the "ans/2 + 1/ans" from the problem set.',
      'Newton can fail: where f′(x) = 0 the tangent is flat and never meets the axis, and a bad starting guess can jump to a different root. Bisection is slow but safe; Newton is fast but needs a good start. Real calculators often combine the two.',
    ],
    notation: [{ tex: t`x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}`, say: 'Newton\'s method.' }],
    widget: 'newton',
    predict: { question: 'Newton for x² − 2 from x = 1: what are the next two values?', answer: '1/2 + 1 = 1.5; then 0.75 + 0.6667 = 1.41667. √2 = 1.41421…: already three digits.' },
    proof: {"title":"Where Newton's step comes from","claim":"The tangent line at x crosses zero at $x - \\dfrac{f(x)}{f'(x)}$.","steps":["The tangent line at x is $y = f(x) + f'(x)(t - x)$: it passes through the point on the curve with the curve's slope.","Set y = 0 and solve for t: $f'(x)(t - x) = -f(x)$, so $t = x - f(x)/f'(x)$, if $f'(x) \\ne 0$.","Near a simple root, the error after a step is roughly a constant times the square of the error before it, so the number of correct digits roughly doubles each step.","If $f'(x) = 0$ the tangent is flat and never crosses zero: the step divides by zero. Start somewhere else."]},
    code: [{ append: `function newton(f, x) {
  for (let i = 0; i < 50; i = i + 1) {
    const step = f(x) / derivative(f, x)
    x = x - step
    if (Math.abs(step) < 1e-12) return x
  }
  return x
}` }],
    explain: [
      { code: 'function newton(f, x) {', meaning: 'Newton\'s method: start from a guess x and slide down the tangent line to where it crosses zero, again and again.' },
      { code: 'for (let i = 0; i < 50; i = i + 1) {', meaning: 'At most 50 slides. Near a root each slide roughly doubles the correct digits, so a good start needs about five.' },
      { code: '    const step = f(x) / derivative(f, x)', meaning: 'How far the tangent slides to reach the axis.' },
      { code: '    x = x - step', meaning: 'The new guess.' },
      { code: '    if (Math.abs(step) < 1e-12) return x', meaning: 'Once the steps are tiny, the guess has settled: stop early.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f])
let x = 5
for (let i = 0; i < 4; i = i + 1) {
  drawTangent(ctx, view, f, x, colors.curves[1])
  x = x - f(x) / derivative(f, x)
}`,
    tryIt: ['newton(x => x * x - 2, 1)', 'newton(Math.cos, 1) * 2', `newton(${CUBIC}, 5)`, `newton(${CUBIC}, 1.9)`],
    checks: [
      { call: 'newton(x => x * x - 2, 1)', expect: Math.SQRT2, tolerance: 1e-9, message: 'Newton for x² − 2 from 1 should reach √2.' },
      { call: 'newton(Math.cos, 1)', expect: Math.PI / 2, tolerance: 1e-9, message: 'cos has a root at π/2.' },
      { call: `newton(${CUBIC}, 5)`, expect: Math.sqrt(12), tolerance: 1e-9, message: 'From 5, the nearest root of x³/8 − 3x/2 is √12.' },
    ],
    quiz: [
      { q: 'When does Newton\'s method fail?', options: ['Where f′(x) = 0 (a flat tangent), or from a poor start', 'Never', 'When f has two roots', 'When f is a polynomial'], answer: 0, why: 'Dividing by f′ = 0 sends the next guess to infinity.' },
      { q: 'Roughly how fast does Newton converge near a simple root?', options: ['The number of correct digits doubles each step', 'One digit per step', 'One binary digit per step', 'It never converges'], answer: 0, why: 'This is called quadratic convergence.' },
    ],
  },
  {
    id: 'gr-extrema', module: M, title: 'Turning points: where f′ = 0', minutes: 14,
    objective: 'Find every maximum and minimum in view as a root of the derivative, and tell which is which.',
    why: { title: 'The highest and lowest points', story: 'The greatest profit, the shortest route, the strongest beam: optimisation problems ask for the highest or lowest point. At a smooth turning point the tangent is flat, so f′ = 0 there. You already have roots and derivativeOf: put them together.' },
    math: [
      'At a **local maximum** or **minimum** of a smooth function, $f\'(x) = 0$. So the turning points are the roots of f′.',
      'Which kind? Look at how the slope changes. At a minimum, f′ goes from negative to positive, so f′ is increasing and $f\'\'(x) > 0$: the curve bends upwards (**concave up**). At a maximum, $f\'\'(x) < 0$: it bends down. This is the **second derivative test**.',
      'f′(x) = 0 does not always mean a turning point: x³ is flat at 0 but keeps climbing. There f″ = 0 too, and the test cannot decide.',
    ],
    notation: [{ tex: t`f'(c) = 0,\ f''(c) > 0 \Rightarrow \text{minimum} \qquad f'(c) = 0,\ f''(c) < 0 \Rightarrow \text{maximum}`, say: 'The second derivative test.' }],
    predict: { question: 'For x³/8 − 3x/2, f′(x) = 3x²/8 − 3/2. Where is f′ = 0, and which point is the maximum?', answer: 'x² = 4, so x = ±2. f″(x) = 3x/4 is negative at −2 (maximum, y = 2) and positive at 2 (minimum, y = −2).' },
    proof: {"title":"Why the slope is zero at a peak","claim":"If f has a highest point at an inside point c of an interval, and f′(c) exists, then f′(c) = 0. (Fermat)","steps":["To the right of c, f(c + h) ≤ f(c), so the secant slope $\\dfrac{f(c+h) - f(c)}{h} \\le 0$ for small h > 0.","To the left, h < 0 flips the sign of the bottom: the secant slope is ≥ 0.","Both kinds of secant slope approach f′(c), so f′(c) ≤ 0 and f′(c) ≥ 0: it is 0.","The converse is false: x³ has slope 0 at 0 but no peak or valley there. That is why extrema() also checks the second derivative."]},
    code: [{ append: `function extrema(f, view) {
  const df = derivativeOf(f)
  return roots(df, view).map(x => {
    const kind = derivative(df, x) < 0 ? 'max' : 'min'
    return { x: x, y: f(x), kind: kind }
  })
}` }],
    explain: [
      { code: 'function extrema(f, view) {', meaning: 'The turning points of f in the view: where the slope is zero, and whether each is a peak or a valley.' },
      { code: '  const df = derivativeOf(f)', meaning: 'f′ as a function.' },
      { code: '  return roots(df, view).map(x => {', meaning: 'Every root of f′ in view is a candidate turning point.' },
      { code: "    const kind = derivative(df, x) < 0 ? 'max' : 'min'", meaning: 'The second derivative test: the slope of f′. The ? : picks the first value when the test is true, the second otherwise.' },
      { code: 'return { x: x, y: f(x), kind: kind }', meaning: 'Each turning point as its position and its kind.' },
    ],
    picture: `const f = ${CUBIC}
drawGraph(ctx, view, [f, derivativeOf(f)])
ctx.fillStyle = colors.ink
for (const p of extrema(f, view)) {
  dot(ctx, toScreenX(p.x, view), toScreenY(p.y, view), colors.ink)
  ctx.fillText(p.kind + ' (' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ')', toScreenX(p.x, view) + 8, toScreenY(p.y, view) - 8)
}`,
    tryIt: [`extrema(${CUBIC}, view)`, 'extrema(makeFunction("sin(x)", "x"), view).length', 'extrema(makeFunction("x*(10-2x)^2", "x"), { xmin: 0, xmax: 5, width: 640 })'],
    checks: [
      { call: `extrema(${CUBIC}, view)`, expect: [{ x: -2, y: 2, kind: 'max' }, { x: 2, y: -2, kind: 'min' }], tolerance: 1e-5, message: 'x³/8 − 3x/2 has a maximum at (−2, 2) and a minimum at (2, −2).' },
      { call: 'extrema(x => (x - 1) ** 2 + 3, view)', expect: [{ x: 1, y: 3, kind: 'min' }], tolerance: 1e-5, message: '(x − 1)² + 3 has one minimum, at (1, 3).' },
    ],
    quiz: [
      { q: 'f′(c) = 0 and f″(c) = −4. What is at c?', options: ['A local maximum', 'A local minimum', 'A root', 'Cannot tell'], answer: 0, why: 'Concave down: the curve bends over the top.' },
      { q: 'A box from a 10 × 10 sheet with corners x cut out has volume x(10 − 2x)². Which x gives the biggest box?', options: ['5/3 ≈ 1.67', '2.5', '1', '5'], answer: 0, why: 'Its derivative is 0 at x = 5/3 (and at 5, where the volume is 0). Try it with extrema.' },
    ],
  },
  {
    id: 'gr-intersections', module: M, title: 'Where two graphs meet', minutes: 10,
    objective: 'Find the crossing points of two functions as the roots of their difference.',
    why: { title: 'Solving f(x) = g(x)', story: 'When does a falling object meet a rising one? When does income overtake cost? Any equation f(x) = g(x) is a question about where two graphs cross. One rearrangement turns it into a root problem you have already solved.' },
    math: [
      'f(x) = g(x) is the same as f(x) − g(x) = 0. So the crossings of f and g are the **roots of the difference** h(x) = f(x) − g(x).',
      'At each crossing x, the point is (x, f(x)), which equals (x, g(x)).',
      'Earlier you found where x²/4 and cos x meet by zooming. Now the calculator can do it exactly.',
    ],
    notation: [{ tex: t`f(x) = g(x) \iff f(x) - g(x) = 0`, say: 'Crossings of two graphs are roots of their difference.' }],
    predict: { question: 'Where do y = x and y = x²/4 meet?', answer: 'x = x²/4 means x(x/4 − 1) = 0: x = 0 and x = 4. Points (0, 0) and (4, 4).' },
    explainBack: {"prompt":"Explain how the lab finds all the roots of a function in the view, from sign changes to the final list. Why does it check |f(r)| at the end?","model":"roots() first walks across the view in one small step per pixel column and notes every step where f changes sign: by the intermediate value theorem each such interval holds a root, if f is continuous there. Then bisection halves each interval 60 times, keeping the half with the sign change, so each root is pinned to full precision. Finally it keeps only points where f is really almost zero: at an asymptote like the one of 1/x the sign also changes, but there is no root, only a jump, and |f| there is huge."},
    code: [{ append: `function intersections(f, g, view) {
  return roots(x => f(x) - g(x), view).map(x => [x, f(x)])
}` }],
    explain: [
      { code: 'function intersections(f, g, view) {', meaning: 'Where the graphs of f and g cross: the roots of their difference f − g.' },
      { code: '  return roots(x => f(x) - g(x), view).map(x => [x, f(x)])', meaning: 'Build the difference as a new function, find its roots, and turn each into the point where the graphs meet.' },
    ],
    picture: `const f = makeFunction("x^2/4", "x")
const g = makeFunction("cos(x)", "x")
drawGraph(ctx, view, [f, g])
for (const [x, y] of intersections(f, g, view)) dot(ctx, toScreenX(x, view), toScreenY(y, view), colors.ink)`,
    tryIt: ['intersections(x => x, x => x * x / 4, view)', 'intersections(makeFunction("x^2/4", "x"), Math.cos, view)', 'intersections(Math.sin, x => 0.3 * x, view)'],
    checks: [
      { call: 'intersections(x => x, x => x * x / 4, view)', expect: [[0, 0], [4, 4]], tolerance: 1e-9, message: 'y = x and y = x²/4 meet at (0, 0) and (4, 4).' },
      { call: 'intersections(x => x * x / 4, Math.cos, view).map(p => p[0])', expect: [-1.2015382993405752, 1.2015382993405752], tolerance: 1e-9, message: 'x²/4 and cos x cross at about ±1.2015.' },
    ],
    quiz: [
      { q: 'To solve eˣ = 3 − x graphically, which function\'s roots do you find?', options: ['eˣ − (3 − x)', 'eˣ × (3 − x)', 'eˣ + 3 − x', 'e^(3 − x)'], answer: 0, why: 'Move everything to one side.' },
      { q: 'How many times do sin x and 0.3x meet?', options: ['3', '1', '2', 'Infinitely many'], answer: 0, why: 'At 0 and about ±2.356; beyond that 0.3x is out of sin\'s reach (|0.3x| > 1 for |x| > 3.33).' },
    ],
  },
]
