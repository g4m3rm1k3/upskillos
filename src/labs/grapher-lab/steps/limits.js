// Module: Limits and continuity. Module 6 used "let h shrink" without saying what that means. Here the
// calculator learns to estimate limits from both sides, at infinity, to test continuity and to find
// a δ for an ε, the definition Cauchy and Weierstrass wrote down to make calculus exact.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Limits and continuity'

export const limits = [
  {
    id: 'gr-approach', module: M, title: 'Sneaking up on a point', minutes: 12,
    objective: 'Tabulate f closer and closer to a point from both sides, to see what value it is heading for.',
    why: { title: 'sin(x)/x has no value at 0, but it has a destination', story: 'Type sin(0)/0 into the calculator and you get NaN: zero divided by zero. Yet the graph of sin(x)/x sails smoothly through height 1 at x = 0, with a single missing point. Module 6 shrank h towards 0 in exactly this situation, every time it took a derivative. Now we look at that "heading for" directly, and give it its proper name: a **limit**.' },
    math: [
      'The **limit** of f(x) as x approaches a is the value f(x) gets close to when x gets close to a, **without ever using x = a itself**. We write $\\lim_{x \\to a} f(x) = L$.',
      'That last part matters. A limit is about the neighbourhood of a, not the point. sin(x)/x is undefined at 0, but near 0 it is very close to 1, so its limit at 0 is 1.',
      'The simplest way to see a limit is a table: put in a − 0.1, a − 0.01, a − 0.001, … from the left and a + 0.1, a + 0.01, … from the right, and watch the outputs.',
    ],
    notation: [{ tex: t`\lim_{x \to 0} \frac{\sin x}{x} = 1`, say: 'The limit of sin x over x, as x approaches 0, is 1.' }],
    predict: { question: 'Using x² near x = 2: what are f(1.9), f(1.99), f(2.01) and f(2.1)? What value are they closing in on?', answer: '3.61, 3.9601, 4.0401, 4.41. From both sides they close in on 4, which is also f(2). For x², the limit at 2 and the value at 2 agree; that agreement is what "continuous" will mean in step 5.' },
    code: [{ append: `function approach(f, a) {
  const rows = []
  for (let k = 1; k <= 6; k = k + 1) {
    const h = 10 ** -k
    rows.push([a - h, f(a - h), a + h, f(a + h)])
  }
  return rows
}` }],
    explain: [
      { code: 'function approach(f, a) {', meaning: 'Build a table of f near a: each row has a point just left of a and its value, and a point just right of a and its value.' },
      { code: '  const rows = []', meaning: 'The rows, from far to near.' },
      { code: '  for (let k = 1; k <= 6; k = k + 1) {', meaning: 'Six rows, each ten times closer than the last.' },
      { code: '    const h = 10 ** -k', meaning: 'The distance from a: 0.1, 0.01, … down to 0.000001. `10 ** -k` is 10 to the power −k.' },
      { code: '    rows.push([a - h, f(a - h), a + h, f(a + h)])', meaning: 'One step left and one step right. f(a) itself is never used: a limit ignores it.' },
      { code: '  return rows', meaning: 'Six rows, closing in on a from both sides.' },
    ],
    trace: { title: 'approach(x => Math.sin(x) / x, 0)', columns: ['h', 'x = −h', 'f(−h)', 'x = h', 'f(h)'], rows: [['0.1', '−0.1', '0.998334', '0.1', '0.998334'], ['0.01', '−0.01', '0.999983', '0.01', '0.999983'], ['0.001', '−0.001', '0.9999998', '0.001', '0.9999998'], ['…', '', '→ 1', '', '→ 1']] },
    tryIt: ['approach(x => x * x, 2)', 'approach(x => Math.sin(x) / x, 0)', 'Math.sin(0) / 0', 'approach(x => (x * x - 4) / (x - 2), 2)', 'approach(Math.sign, 0)'],
    checks: [
      { call: 'approach(x => x * x, 2)[0]', expect: [1.9, 3.61, 2.1, 4.41], message: 'The first row should use h = 0.1: [a − h, f(a − h), a + h, f(a + h)].' },
      { call: 'approach(x => x * x, 2).length', expect: 6, message: 'Six rows, for h = 0.1 down to 0.000001.' },
      { call: 'approach(x => Math.sin(x) / x, 0)[5][1]', expect: 1, tolerance: 1e-9, message: 'The last row should be very close to 1 for sin(x)/x.' },
    ],
    quiz: [
      { q: 'What does a limit at a ignore?', options: ['The value f(a) itself', 'Values left of a', 'Values right of a', 'Nothing'], answer: 0, why: 'Only the neighbourhood counts. That is why sin(x)/x can have a limit at 0 although sin(0)/0 is NaN.' },
      { q: 'The table for sign(x) near 0 shows −1 on the left and 1 on the right in every row. What does that suggest?', options: ['There is no single value it heads for', 'The limit is 0', 'The limit is 1', 'The limit is −1'], answer: 0, why: 'The two sides head for different values, so there is no (two-sided) limit.' },
    ],
    recall: [
      { q: 'In derivative(f, x), why is h = 1e-5 and not 1e-15?', a: 'Shrinking h lowers the approximation error, but f(x + h) − f(x − h) subtracts two nearly equal numbers, so rounding errors grow when divided by a tiny 2h. 1e-5 balances the two.' },
      { q: 'What does the intermediate value theorem need, and what does it promise?', a: 'f continuous on [a, b] with opposite signs at the ends; then f has a root between them.' },
      { q: 'From module 5: what does sample(f, view, count) return?', a: 'count + 1 points [x, f(x)], evenly spaced across the view.' },
      { q: 'From module 2: why must every recursive function have a case that does not call itself?', a: 'So the calls stop: each call works on something smaller until it reaches that case, as evaluate does at number nodes.' },
    ],
  },
  {
    id: 'gr-one-sided', module: M, title: 'Left and right are different questions', minutes: 10,
    objective: 'Estimate the limits from the left and from the right separately.',
    why: { title: 'A step has two destinations', story: 'The postage for a letter jumps at each weight limit; a thermostat switches at a temperature. Graphs with steps are everywhere, and at a step the question "what value is f heading for?" has two answers, depending on the side you come from. So we ask the two questions separately.' },
    math: [
      'The **left limit** $\\lim_{x \\to a^-} f(x)$ uses only x below a; the **right limit** $\\lim_{x \\to a^+} f(x)$ only x above a.',
      'For sign(x) at 0 the left limit is −1 and the right limit is 1. For floor(x) at 2 they are 1 and 2.',
      'A computer cannot run "for ever closer". Our estimate takes one point very close by, 10⁻⁷ away. It is a guess, and part of mastering limits is knowing when such a guess can be fooled: try sin(1/x) near 0, which wiggles faster and faster and has no limit at all.',
    ],
    notation: [{ tex: t`\lim_{x \to 0^-} \operatorname{sign} x = -1 \qquad \lim_{x \to 0^+} \operatorname{sign} x = 1`, say: 'The minus and plus signs on 0 say which side x comes from.' }],
    predict: { question: 'What are the left and right limits of 1/x at 0? And of floor(x) at 3?', answer: '1/x: the left side dives to −∞ and the right side climbs to +∞. floor(x) at 3: the left limit is 2 (just below 3, floor gives 2) and the right limit is 3.' },
    code: [{ append: `function leftLimit(f, a) {
  return f(a - 1e-7)
}

function rightLimit(f, a) {
  return f(a + 1e-7)
}` }],
    explain: [
      { code: 'function leftLimit(f, a) {', meaning: 'Estimate the limit from the left: the value just below a.' },
      { code: '  return f(a - 1e-7)', meaning: '1e-7 is 0.0000001: close enough for well-behaved functions, but still far enough from a that the arithmetic stays accurate.' },
      { code: 'function rightLimit(f, a) {', meaning: 'The same from the right.' },
      { code: '  return f(a + 1e-7)', meaning: 'The value just above a.' },
    ],
    tryIt: ['leftLimit(Math.sign, 0)', 'rightLimit(Math.sign, 0)', 'leftLimit(Math.floor, 3)', 'rightLimit(x => 1 / x, 0)', 'rightLimit(x => Math.sin(1 / x), 0)'],
    checks: [
      { call: 'leftLimit(Math.sign, 0)', expect: -1, message: 'From the left of 0, sign(x) is −1.' },
      { call: 'rightLimit(Math.sign, 0)', expect: 1, message: 'From the right of 0, sign(x) is 1.' },
      { call: 'leftLimit(Math.floor, 3)', expect: 2, message: 'Just below 3, floor gives 2.' },
    ],
    quiz: [
      { q: 'floor(x) at x = 5: left limit and right limit?', options: ['4 and 5', '5 and 5', '5 and 6', '4 and 6'], answer: 0, why: 'Just below 5, floor is 4; just above, it is 5.' },
      { q: 'Why can a one-point estimate like f(a + 1e-7) be fooled?', options: ['A function can wiggle or change between that point and a', 'Computers cannot subtract', 'The left side is always wrong', '1e-7 is too large for every function'], answer: 0, why: 'sin(1/x) oscillates infinitely often near 0; any single sample lands on an arbitrary value.' },
    ],
  },
  {
    id: 'gr-limit', module: M, title: 'The limit: when both sides agree', minutes: 12,
    objective: 'Combine the two one-sided estimates into one limit, which may be a number, ±∞, or not exist.',
    why: { title: 'One answer, or an honest "no limit"', story: 'A two-sided limit exists only when the left and right agree. If they head in different directions, the honest answer is "there is no limit", and our calculator should say so rather than average −1 and 1 into a meaningless 0.' },
    math: [
      '$\\lim_{x \\to a} f(x) = L$ exactly when both one-sided limits are L.',
      'Sometimes both sides grow without bound in the same direction, like 1/x² at 0. Then we write $\\lim = \\infty$. It is not a number; it describes how f behaves.',
      'When the sides disagree, as for sign(x) at 0 or 1/x at 0 (−∞ on one side, +∞ on the other), there is no limit. Our function returns NaN for that, the calculator\'s word for "no number".',
      'Algebra can often find a limit exactly. $\\dfrac{x^2 - 4}{x - 2} = \\dfrac{(x-2)(x+2)}{x-2} = x + 2$ for x ≠ 2, so the limit at 2 is 4. The table finds the same value without the algebra.',
    ],
    predict: { question: 'What should limit give for (x² − 4)/(x − 2) at 2, for 1/x² at 0, and for 1/x at 0?', answer: '4 (the hole in the line y = x + 2), Infinity (both sides climb), and NaN (one side −∞, the other +∞).' },
    code: [{ append: `function limit(f, a) {
  const left = leftLimit(f, a)
  const right = rightLimit(f, a)
  if (Math.abs(left) > 1e6 && Math.sign(left) === Math.sign(right)) return Math.sign(left) * Infinity
  if (Math.abs(left - right) > 1e-4 * Math.max(1, Math.abs(left))) return NaN
  return (left + right) / 2
}` }],
    explain: [
      { code: 'function limit(f, a) {', meaning: 'The two-sided limit of f at a, from the two one-sided estimates.' },
      { code: '  const left = leftLimit(f, a)', meaning: 'Where f is heading from below.' },
      { code: '  const right = rightLimit(f, a)', meaning: 'Where f is heading from above.' },
      { code: '  if (Math.abs(left) > 1e6 && Math.sign(left) === Math.sign(right)) return Math.sign(left) * Infinity', meaning: 'Both sides huge and on the same side of 0: the limit is +∞ or −∞. A million is our line for "huge" this close to a.' },
      { code: '  if (Math.abs(left - right) > 1e-4 * Math.max(1, Math.abs(left))) return NaN', meaning: 'The sides disagree by more than a tiny relative amount: no limit.' },
      { code: '  return (left + right) / 2', meaning: 'They agree: report their average, which is closer than either side alone.' },
    ],
    tryIt: ['limit(x => Math.sin(x) / x, 0)', 'limit(x => (x * x - 4) / (x - 2), 2)', 'limit(x => 1 / (x * x), 0)', 'limit(x => 1 / x, 0)', 'limit(Math.sign, 0)', 'limit(x => (Math.exp(x) - 1) / x, 0)'],
    checks: [
      { call: 'limit(x => Math.sin(x) / x, 0)', expect: 1, tolerance: 1e-6, message: 'Average the two sides when they agree: about 1.' },
      { call: 'limit(x => (x * x - 4) / (x - 2), 2)', expect: 4, tolerance: 1e-6, message: 'The hole in y = x + 2 is at height 4.' },
      { call: 'limit(Math.sign, 0)', expect: NaN, message: 'When the sides disagree, return NaN.' },
      { call: 'limit(x => 1 / (x * x), 0)', expect: Infinity, message: 'Both sides huge and positive: return Infinity.' },
    ],
    quiz: [
      { q: 'The left limit at a is 3 and the right limit is 3, but f(a) = 7. What is the limit at a?', options: ['3', '7', '5', 'It does not exist'], answer: 0, why: 'The limit ignores f(a). Both sides head for 3.' },
      { q: 'Why does limit return NaN for 1/x at 0 but Infinity for 1/x²?', options: ['1/x goes to −∞ on the left and +∞ on the right; 1/x² goes to +∞ on both sides', '1/x is not defined anywhere', 'x² is always positive, so 1/x² has limit 0', 'They should give the same answer'], answer: 0, why: 'A limit of ∞ needs both sides to grow the same way.' },
    ],
    proof: { title: 'A limit, when it exists, is only one number', claim: 'f cannot have two different limits L and M at the same point.', steps: ['Suppose f(x) gets as close as we like to L, and also to M, for x near a.', 'Take a point x close enough to a that f(x) is within a third of the gap |L − M| of each. Then L and M are both within a third of the gap from the same number f(x).', 'By the triangle inequality, |L − M| ≤ |L − f(x)| + |f(x) − M| < ⅔|L − M|, which is impossible unless |L − M| = 0. So L = M. This is why it makes sense to speak of **the** limit.'] },
  },
  {
    id: 'gr-limit-infinity', module: M, title: 'Limits at infinity: where a graph levels off', minutes: 10,
    objective: 'Estimate the value f settles to as x grows without bound: a horizontal asymptote.',
    why: { title: 'The long run', story: 'Coffee cools towards room temperature; a population settles at what its food can support. The question "what does f do when x is huge?" is a limit too, with x heading to infinity instead of to a point.' },
    math: [
      '$\\lim_{x \\to \\infty} f(x) = L$ means f(x) gets as close to L as we like once x is large enough. The line y = L is then a **horizontal asymptote**.',
      'For a ratio of polynomials, the highest powers win: $\\dfrac{3x^2 + 1}{x^2 - 5} \\to \\dfrac{3x^2}{x^2} = 3$. Divide top and bottom by x²: $\\dfrac{3 + 1/x^2}{1 - 5/x^2}$, and the small parts fade to 0.',
      'Not every function settles. x grows for ever, and sin(x) keeps waving between −1 and 1. Our estimate compares f at a million and at a billion: if they still differ, there is no limit.',
    ],
    predict: { question: 'What are the limits as x → ∞ of (2x + 1)/(5x − 3), of 1/x, and of sin(x)?', answer: '2/5 = 0.4 (leading terms), 0, and none: sin keeps oscillating.' },
    code: [{ append: `function limitAtInfinity(f) {
  const far = f(1e6)
  const farther = f(1e9)
  if (Math.abs(far - farther) > 1e-4 * Math.max(1, Math.abs(farther))) return NaN
  return farther
}` }],
    explain: [
      { code: 'function limitAtInfinity(f) {', meaning: 'The value f settles to as x grows, if it settles at all.' },
      { code: '  const far = f(1e6)', meaning: 'f at a million.' },
      { code: '  const farther = f(1e9)', meaning: 'f at a billion, a thousand times farther out.' },
      { code: '  if (Math.abs(far - farther) > 1e-4 * Math.max(1, Math.abs(farther))) return NaN', meaning: 'Still changing between a million and a billion: we will not claim it settles.' },
      { code: '  return farther', meaning: 'The farther value is the better estimate of where it settles.' },
    ],
    tryIt: ['limitAtInfinity(x => (3 * x * x + 1) / (x * x - 5))', 'limitAtInfinity(x => (2 * x + 1) / (5 * x - 3))', 'limitAtInfinity(x => 1 / x)', 'limitAtInfinity(Math.sin)', 'limitAtInfinity(x => (1 + 1 / x) ** x)'],
    checks: [
      { call: 'limitAtInfinity(x => (3 * x * x + 1) / (x * x - 5))', expect: 3, tolerance: 1e-6, message: 'The leading terms 3x²/x² give 3.' },
      { call: 'limitAtInfinity(x => 1 / x)', expect: 0, tolerance: 1e-6, message: '1/x settles to 0.' },
      { call: 'limitAtInfinity(Math.sin)', expect: NaN, message: 'sin(x) never settles, so return NaN.' },
    ],
    quiz: [
      { q: 'What is the limit of (4x³ − x)/(2x³ + 7) as x → ∞?', options: ['2', '4', '0', '∞'], answer: 0, why: 'Leading terms: 4x³/2x³ = 2.' },
      { q: 'What does the last try-it, (1 + 1/x)^x, settle to?', options: ['e ≈ 2.71828', '1', '∞', '2'], answer: 0, why: 'This limit is one way to define e: compound interest paid ever more often.' },
    ],
  },
  {
    id: 'gr-continuity', module: M, title: 'Continuity: no lifting the pen', minutes: 10,
    objective: 'Test whether f is continuous at a: the limit exists and equals f(a).',
    why: { title: 'The promise the root finder relied on', story: 'In Module 6 the intermediate value theorem promised a root wherever the sign changes, but only for continuous functions; 1/x changes sign at 0 with no root. "Continuous" was used loosely, as "you can draw it without lifting the pen". Now we can say it precisely, and test it.' },
    math: [
      'f is **continuous at a** when three things hold: f(a) is defined, the limit at a exists, and they are equal: $\\lim_{x \\to a} f(x) = f(a)$.',
      'Each condition can fail on its own. sin(x)/x has a limit at 0 but no value there. sign(x) has a value at 0 but no limit. A function could have both and still disagree, if f(a) were redefined to something else.',
      'Polynomials, sin, cos, exp are continuous everywhere; ratios are continuous wherever the bottom is not 0. Sums, products and compositions of continuous functions stay continuous.',
    ],
    predict: { question: 'Which of these are continuous at 0: x², sign(x), sin(x)/x, cos(x)?', answer: 'x² and cos(x) are. sign(x) is not (no limit). sin(x)/x is not (no value at 0), although filling the hole with the value 1 would make it continuous.' },
    code: [{ append: `function isContinuousAt(f, a) {
  const L = limit(f, a)
  return Number.isFinite(L) && Math.abs(L - f(a)) < 1e-6 * Math.max(1, Math.abs(L))
}` }],
    explain: [
      { code: 'function isContinuousAt(f, a) {', meaning: 'Is f continuous at a? Yes or no.' },
      { code: '  const L = limit(f, a)', meaning: 'First the limit, from both sides.' },
      { code: '  return Number.isFinite(L) && Math.abs(L - f(a)) < 1e-6 * Math.max(1, Math.abs(L))', meaning: 'The limit must be a real number (not NaN or ∞), and f(a) must equal it. If f(a) is NaN the comparison is false, so a missing value also fails.' },
    ],
    tryIt: ['isContinuousAt(x => x * x, 3)', 'isContinuousAt(Math.sign, 0)', 'isContinuousAt(x => Math.sin(x) / x, 0)', 'isContinuousAt(Math.floor, 2.5)', 'isContinuousAt(Math.floor, 2)'],
    checks: [
      { call: 'isContinuousAt(x => x * x, 3)', expect: true, message: 'x² is continuous at 3.' },
      { call: 'isContinuousAt(Math.sign, 0)', expect: false, message: 'sign has no limit at 0.' },
      { call: 'isContinuousAt(x => Math.sin(x) / x, 0)', expect: false, message: 'sin(x)/x has no value at 0, so it is not continuous there.' },
    ],
    quiz: [
      { q: 'f(a) is defined and the limit at a exists. Is f continuous at a?', options: ['Only if the two are equal', 'Always', 'Never', 'Only if f is a polynomial'], answer: 0, why: 'All three conditions: defined, limit exists, and they agree.' },
      { q: 'Where is 1/(x − 3) continuous?', options: ['Everywhere except x = 3', 'Everywhere', 'Only at x = 3', 'Nowhere'], answer: 0, why: 'A ratio of continuous functions is continuous wherever the bottom is not zero.' },
    ],
  },
  {
    id: 'gr-holes', module: M, title: 'Drawing a hole', minutes: 10,
    objective: 'Draw an open circle on a graph where a point is missing.',
    why: { title: 'The graph should not lie', story: 'Graph (x² − 4)/(x − 2) and it looks exactly like the line y = x + 2. But at x = 2 there is no point: 0/0. Textbooks mark that with a small open circle, a hole. Our grapher should be just as honest.' },
    math: [
      'A **removable discontinuity** is a hole: the limit exists, but f(a) is missing or different. Filling the hole with the limit would repair it.',
      'To draw the hole we need its height, which is exactly the limit: limit(f, 2) for our example. The picture combines both modules: the limit finds the hole and the plane maps it to pixels.',
    ],
    predict: { question: 'With the standard view (x from −10 to 10 on 640 pixels, y from −6.25 to 6.25 on 400), at which pixel is the hole of (x² − 4)/(x − 2)?', answer: 'The hole is at (2, 4). Column (2 + 10)/20 × 640 = 384; row 400 − (4 + 6.25)/12.5 × 400 = 72.' },
    code: [{ append: `function drawHole(ctx, view, x, y, color) {
  ctx.strokeStyle = color
  ctx.fillStyle = colors.bg
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(toScreenX(x, view), toScreenY(y, view), 5, 0, 2 * Math.PI)
  ctx.fill()
  ctx.stroke()
}` }],
    explain: [
      { code: 'function drawHole(ctx, view, x, y, color) {', meaning: 'Draw an open circle at the world point (x, y), in the curve\'s colour.' },
      { code: '  ctx.strokeStyle = color', meaning: 'The ring is the curve\'s colour, so it reads as part of that curve.' },
      { code: '  ctx.fillStyle = colors.bg', meaning: 'Its inside is the background colour: it covers the curve there, so the point looks missing.' },
      { code: '  ctx.lineWidth = 2', meaning: 'A ring thick enough to see.' },
      { code: '  ctx.beginPath()', meaning: 'A new shape.' },
      { code: '  ctx.arc(toScreenX(x, view), toScreenY(y, view), 5, 0, 2 * Math.PI)', meaning: 'A full circle of radius 5 pixels around the point\'s pixel, from angle 0 to 2π.' },
      { code: '  ctx.fill()', meaning: 'Fill with the background first…' },
      { code: '  ctx.stroke()', meaning: '…then draw the ring on top.' },
    ],
    picture: `const f = makeFunction('(x^2 - 4)/(x - 2)', 'x')
drawGraph(ctx, view, [f])
drawHole(ctx, view, 2, limit(f, 2), colors.curves[0])`,
    tryIt: ['record(ctx => drawHole(ctx, view, 2, 4, "red"))', 'limit(makeFunction("(x^2 - 4)/(x - 2)", "x"), 2)', 'makeFunction("(x^2 - 4)/(x - 2)", "x")(2)'],
    checks: [
      { call: 'record(ctx => drawHole(ctx, view, 2, 4, "red")).find(op => op[0] === "arc")', expect: ['arc', 384, 72, 5, 0, 2 * Math.PI], message: 'Draw a circle of radius 5 at the pixel of (2, 4): (384, 72).' },
      { call: 'record(ctx => drawHole(ctx, view, 2, 4, "red")).some(op => op[0] === "set" && op[1] === "fillStyle" && op[2] === colors.bg)', expect: true, message: 'Fill it with colors.bg, so it looks empty.' },
    ],
    quiz: [
      { q: 'What is the height of the hole in (x² − 9)/(x − 3)?', options: ['6', '3', '9', '0'], answer: 0, why: 'It equals x + 3 away from 3, so the hole is at (3, 6).' },
      { q: 'Why fill the circle before stroking it?', options: ['So the ring is drawn on top of the fill', 'Fill erases the stroke otherwise, but that is fine', 'Order never matters on a canvas', 'Stroke must come first'], answer: 0, why: 'Each drawing covers what is under it; the ring should be the last thing drawn.' },
    ],
  },
  {
    id: 'gr-discontinuity', module: M, title: 'Naming the break', minutes: 12,
    objective: 'Classify what happens at a point: continuous, a removable hole, a jump, or an infinite break.',
    why: { title: 'Different breaks, different repairs', story: 'A hole can be filled. A jump cannot: the two sides want different values. An infinite break is a vertical asymptote. Engineers care which: a jump in a signal is a switch flipping, an infinite one is something blowing up. The one-sided limits tell them apart.' },
    math: [
      '**Removable**: both sides agree on a limit, but f(a) is missing or different.',
      '**Jump**: both one-sided limits are finite, but they differ (sign, floor).',
      '**Infinite**: at least one side runs off to ±∞ (1/x, tan at π/2).',
      'One more case: a function such as sqrt(x) at 0 is not defined on the left at all. Its left estimate is NaN; we report that separately rather than guess.',
    ],
    predict: { question: 'Classify at the given point: floor(x) at 1; 1/(x − 1)² at 1; (x² − 1)/(x − 1) at 1; x² at 1.', answer: 'Jump (0 then 1); infinite; removable (the hole at height 2); continuous.' },
    code: [{ append: `function discontinuity(f, a) {
  const left = leftLimit(f, a)
  const right = rightLimit(f, a)
  if (Number.isNaN(left) || Number.isNaN(right)) return 'one side undefined'
  if (Math.max(Math.abs(left), Math.abs(right)) > 1e6) return 'infinite'
  if (Math.abs(left - right) > 1e-4 * Math.max(1, Math.abs(left))) return 'jump'
  return isContinuousAt(f, a) ? 'continuous' : 'removable'
}` }],
    explain: [
      { code: 'function discontinuity(f, a) {', meaning: 'Name what happens to f at a, using the two one-sided limits.' },
      { code: '  const left = leftLimit(f, a)', meaning: 'The left side\'s destination.' },
      { code: '  const right = rightLimit(f, a)', meaning: 'The right side\'s destination.' },
      { code: "  if (Number.isNaN(left) || Number.isNaN(right)) return 'one side undefined'", meaning: 'f does not exist on one side at all, like sqrt left of 0.' },
      { code: "  if (Math.max(Math.abs(left), Math.abs(right)) > 1e6) return 'infinite'", meaning: 'A side shoots off: a vertical asymptote.' },
      { code: "  if (Math.abs(left - right) > 1e-4 * Math.max(1, Math.abs(left))) return 'jump'", meaning: 'Both finite but different: a jump.' },
      { code: "  return isContinuousAt(f, a) ? 'continuous' : 'removable'", meaning: 'The sides agree. Either f(a) matches too (continuous), or it is a hole that could be filled.' },
    ],
    tryIt: ['discontinuity(Math.floor, 1)', 'discontinuity(x => 1 / (x - 1) ** 2, 1)', 'discontinuity(x => (x * x - 1) / (x - 1), 1)', 'discontinuity(x => x * x, 1)', 'discontinuity(Math.sqrt, 0)', 'discontinuity(Math.tan, Math.PI / 2)'],
    checks: [
      { call: 'discontinuity(Math.floor, 1)', expect: 'jump', message: 'floor jumps from 0 to 1 at 1.' },
      { call: 'discontinuity(x => 1 / x, 0)', expect: 'infinite', message: '1/x runs off to ±∞ at 0.' },
      { call: 'discontinuity(x => (x * x - 1) / (x - 1), 1)', expect: 'removable', message: 'Both sides head for 2, but there is no value at 1: removable.' },
      { call: 'discontinuity(x => x * x, 1)', expect: 'continuous', message: 'x² is continuous at 1.' },
      { call: 'discontinuity(Math.sqrt, 0)', expect: 'one side undefined', message: 'sqrt has no values left of 0.' },
    ],
    quiz: [
      { q: 'What kind of break does tan(x) have at π/2?', options: ['Infinite', 'Jump', 'Removable', 'None'], answer: 0, why: 'tan climbs to +∞ from the left and comes up from −∞ on the right.' },
      { q: 'Which break can be repaired by redefining one value?', options: ['Removable', 'Jump', 'Infinite', 'None of them'], answer: 0, why: 'Only a hole: set f(a) to the limit.' },
    ],
  },
  {
    id: 'gr-epsilon-delta', module: M, title: 'The definition: ε and δ', minutes: 16,
    objective: 'Turn the exact definition of a limit into a search: for a tolerance ε, find a δ that works.',
    why: { title: 'What "gets close to" really means', story: 'For 150 years calculus worked without a precise meaning for "approaches". Then Cauchy and, finally, Weierstrass in the 1860s made it exact with a challenge game: you name how close you want f(x) to be to L (ε), and I must name how close x has to be to a (δ). If I can always win, the limit is L. Play the game below, then teach the calculator to play it.' },
    math: [
      '$\\lim_{x \\to a} f(x) = L$ means: for every $\\varepsilon > 0$ there is a $\\delta > 0$ such that whenever $0 < |x - a| < \\delta$, we have $|f(x) - L| < \\varepsilon$.',
      'Read it as a game. ε is the tolerance you demand around L (the horizontal band). δ is the window I choose around a (the vertical strip). I win this round if every x in the window, except a itself, gives f(x) inside the band.',
      'For f(x) = 2x at a = 1, L = 2: $|2x - 2| = 2|x - 1|$, so δ = ε/2 always wins. For sign(x) at 0, no L works: every window holds points at −1 and at 1, two apart, so any ε below 1 loses.',
      'The calculator plays by starting with δ = 1 and halving until 100 sample points on each side all land in the band. Sampling is not a proof, but it shows how the definition works.',
    ],
    notation: [{ tex: t`\forall \varepsilon > 0\ \exists \delta > 0:\ 0 < |x - a| < \delta \implies |f(x) - L| < \varepsilon`, say: 'For every epsilon there is a delta such that x within delta of a (but not a) puts f(x) within epsilon of L.' }],
    widget: 'epsilon-delta',
    predict: { question: 'For f(x) = 2x, a = 1, L = 2 and ε = 0.1, which δ values from 1, ½, ¼, … win? Which is the first the halving search accepts?', answer: 'Need 2|x − 1| < 0.1, so |x − 1| < 0.05. 1/16 = 0.0625 is too big; 1/32 = 0.03125 is the first that works.' },
    code: [{ append: `function findDelta(f, a, L, eps) {
  let delta = 1
  for (let k = 0; k < 40; k = k + 1) {
    let ok = true
    for (let i = 1; i <= 100; i = i + 1) {
      const x = delta * i / 100
      if (!(Math.abs(f(a + x) - L) < eps && Math.abs(f(a - x) - L) < eps)) ok = false
    }
    if (ok) return delta
    delta = delta / 2
  }
  return NaN
}` }],
    explain: [
      { code: 'function findDelta(f, a, L, eps) {', meaning: 'Play the ε–δ game: find a δ so that x within δ of a keeps f(x) within ε of L.' },
      { code: '  let delta = 1', meaning: 'Start with a generous window.' },
      { code: '  for (let k = 0; k < 40; k = k + 1) {', meaning: 'Up to 40 halvings: 1 down to about 10⁻¹².' },
      { code: '    let ok = true', meaning: 'Assume this δ wins until a sample shows it does not.' },
      { code: '    for (let i = 1; i <= 100; i = i + 1) {', meaning: '100 distances inside the window, never 0: a itself is excluded.' },
      { code: '      const x = delta * i / 100', meaning: 'The distance from a for this sample.' },
      { code: '      if (!(Math.abs(f(a + x) - L) < eps && Math.abs(f(a - x) - L) < eps)) ok = false', meaning: 'Check both sides. Written as "not (both inside)" so a NaN value counts as a loss too.' },
      { code: '    if (ok) return delta', meaning: 'Every sample landed in the band: this δ wins.' },
      { code: '    delta = delta / 2', meaning: 'Otherwise try a window half as wide.' },
      { code: '  return NaN', meaning: 'No window ever worked: evidence that L is not the limit.' },
    ],
    tryIt: ['findDelta(x => 2 * x, 1, 2, 0.1)', 'findDelta(x => 2 * x, 1, 2, 0.001)', 'findDelta(x => x * x, 2, 4, 0.01)', 'findDelta(x => Math.sin(x) / x, 0, 1, 0.01)', 'findDelta(Math.sign, 0, 1, 0.5)'],
    checks: [
      { call: 'findDelta(x => 2 * x, 1, 2, 0.1)', expect: 0.03125, message: 'Halve from 1 until it works: 1/32 for this case.' },
      { call: 'findDelta(x => x * x, 2, 4, 0.01)', expect: 0.001953125, message: 'For x² at 2 with ε = 0.01 the first δ that works is 1/512.' },
      { call: 'findDelta(Math.sign, 0, 1, 0.5)', expect: NaN, message: 'No δ works for sign at 0: return NaN.' },
    ],
    quiz: [
      { q: 'In the definition, who chooses first?', options: ['ε is given first; then δ must be found for it', 'δ first, then ε', 'They are chosen together', 'Neither: they are always 0.1'], answer: 0, why: 'The limit must hold for every demanded tolerance ε, and δ is allowed to depend on it.' },
      { q: 'For f(x) = 5x at a = 0, L = 0, which δ always works for a given ε?', options: ['ε/5', '5ε', 'ε', '1'], answer: 0, why: '|5x| < ε exactly when |x| < ε/5.' },
    ],
    proof: { title: 'The limit of 2x at 1 is 2, by the definition', claim: 'For every ε > 0, δ = ε/2 works: $0 < |x - 1| < \\delta \\implies |2x - 2| < \\varepsilon$.', steps: ['Take any ε > 0 and set δ = ε/2.', 'If |x − 1| < δ, then |2x − 2| = 2|x − 1| < 2δ = ε.', 'That holds for every ε, so the limit is 2. A real proof gives δ as a formula in ε. The calculator\'s search only finds one δ for one ε, which is why sampling is evidence, not proof.'] },
  },
  {
    id: 'gr-differentiable', module: M, title: 'Corners and cusps: where there is no slope', minutes: 12,
    objective: 'Test whether f has a derivative at a, by comparing slopes from the left and right and at two step sizes.',
    why: { title: 'The derivative is a limit too', story: 'f′(a) is the limit of the secant slope (f(a + h) − f(a))/h as h → 0. Like any limit, it might not exist. |x| has a sharp corner at 0: the slope is −1 just left and +1 just right. The cube root has a vertical tangent at 0: the slope grows without bound. At such points derivative() still returns a number, so we need a test that notices.' },
    math: [
      'f is **differentiable** at a when $f\'(a) = \\lim_{h \\to 0} \\dfrac{f(a+h) - f(a)}{h}$ exists as a finite number.',
      'At a **corner** the left and right slopes differ (|x| at 0). At a **cusp** or vertical tangent the slope runs off to infinity ($\\sqrt[3]{x}$ at 0): halving h keeps raising the slope instead of settling.',
      'So the test compares the left and right slopes with h = 10⁻⁵, and the right slope at h = 10⁻⁵ with the one at h = 10⁻⁷. Agreement in both means the limit seems to exist.',
      'Differentiable implies continuous, but not the other way round: |x| is continuous everywhere but has no slope at 0.',
    ],
    predict: { question: 'Is |x| differentiable at 0? At 3? Is x^(1/3) differentiable at 0?', answer: '|x| at 0: no, a corner (slopes −1 and 1). At 3: yes, slope 1. Cube root at 0: no, a vertical tangent: the slope at h = 10⁻⁵ is about 2000, at 10⁻⁷ about 46 000.' },
    code: [{ append: `function isDifferentiableAt(f, a) {
  const right = h => (f(a + h) - f(a)) / h
  const left = h => (f(a) - f(a - h)) / h
  const close = (u, v) => Math.abs(u - v) < 1e-3 * Math.max(1, Math.abs(u))
  return close(left(1e-5), right(1e-5)) && close(right(1e-5), right(1e-7))
}` }],
    explain: [
      { code: 'function isDifferentiableAt(f, a) {', meaning: 'Does f have a finite slope at a?' },
      { code: '  const right = h => (f(a + h) - f(a)) / h', meaning: 'The slope of the secant to the right, with step h.' },
      { code: '  const left = h => (f(a) - f(a - h)) / h', meaning: 'The slope of the secant to the left.' },
      { code: '  const close = (u, v) => Math.abs(u - v) < 1e-3 * Math.max(1, Math.abs(u))', meaning: 'Two slopes count as the same if they agree to about 3 significant figures.' },
      { code: '  return close(left(1e-5), right(1e-5)) && close(right(1e-5), right(1e-7))', meaning: 'Left and right agree (no corner), and the slope does not change when h shrinks a hundredfold (no runaway slope).' },
    ],
    tryIt: ['isDifferentiableAt(x => x * x, 1)', 'isDifferentiableAt(Math.abs, 0)', 'isDifferentiableAt(Math.abs, 3)', 'isDifferentiableAt(Math.cbrt, 0)', 'derivative(Math.abs, 0)'],
    checks: [
      { call: 'isDifferentiableAt(x => x * x, 1)', expect: true, message: 'x² has slope 2 at 1.' },
      { call: 'isDifferentiableAt(Math.abs, 0)', expect: false, message: '|x| has a corner at 0: left slope −1, right slope 1.' },
      { call: 'isDifferentiableAt(Math.cbrt, 0)', expect: false, message: 'The cube root has a vertical tangent at 0: compare the slope at two step sizes.' },
      { call: 'isDifferentiableAt(Math.abs, 3)', expect: true, message: '|x| is smooth at 3.' },
    ],
    quiz: [
      { q: 'derivative(Math.abs, 0) returns 0. Why is that misleading?', options: ['The centred difference averages the slopes −1 and 1, hiding the corner', 'The slope of |x| at 0 really is 0', 'derivative is broken for every function', 'abs is not continuous'], answer: 0, why: '(|h| − |−h|)/2h = 0: the symmetric formula cannot see the corner, which is why we test the two sides separately.' },
      { q: 'Which statement is true?', options: ['Differentiable at a implies continuous at a', 'Continuous at a implies differentiable at a', 'They mean the same', 'Neither implies the other'], answer: 0, why: '|x| at 0 is continuous but not differentiable; the proof below shows the other direction.' },
    ],
    proof: { title: 'Differentiable implies continuous', claim: 'If f′(a) exists, then $\\lim_{x \\to a} f(x) = f(a)$.', steps: ['For x ≠ a, write $f(x) - f(a) = \\dfrac{f(x) - f(a)}{x - a} \\cdot (x - a)$.', 'As x → a, the fraction tends to the finite number f′(a), and (x − a) tends to 0.', 'A product of something heading for a finite number and something heading for 0 heads for 0. So f(x) − f(a) → 0, which is continuity. The converse fails, as |x| shows.'] },
    explainBack: { prompt: 'Explain what a limit is, using the ε–δ game, and why sin(x)/x has a limit at 0 while sign(x) does not.', model: 'The limit of f at a is L if f(x) can be kept as close to L as anyone demands by keeping x close enough to a, never using x = a itself. As a game: you name a tolerance ε around L; I must find a window δ around a so every x in it (except a) has f(x) within ε of L. If I can always win, whatever ε you pick, the limit is L. sin(x)/x is undefined at 0, but near 0 it is within any tolerance of 1 once x is close enough, so the limit is 1. sign(x) is −1 on the left and 1 on the right of 0; every window contains both values, which are 2 apart, so for ε = 0.5 no L can be within ε of both, and there is no limit.' },
  },
]
