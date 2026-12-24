// Module: The shape of a graph. With slopes (Module 6) and limits, the calculator can now read a graph's
// shape: where it bends, the mean value theorem, the best point on an interval (optimization),
// L'Hôpital's rule for 0/0, and a full curve-sketch report.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'The shape of a graph'

export const shape = [
  {
    id: 'gr-second-derivative', module: M, title: 'How fast the slope changes', minutes: 12,
    objective: 'Estimate the second derivative f″(x): the rate of change of the slope.',
    why: { title: 'Speed is not the whole story', story: 'A car\'s speed is the derivative of its position. Its acceleration, how fast the speed changes, is the derivative of the derivative. On a graph, the second derivative says how the slope is changing: whether the curve bends upward like a cup or downward like a cap.' },
    math: [
      'The **second derivative** is the derivative of the derivative: $f\'\'(x) = (f\')\'(x)$.',
      'A direct formula: the slope just right of x is about $\\frac{f(x+h) - f(x)}{h}$, just left about $\\frac{f(x) - f(x-h)}{h}$. Their difference, divided by h, is the rate the slope changes:',
      'For x³: f′ = 3x², f″ = 6x. At x = 2 that is 12. For sin, f″ = −sin, so at π/2 it is −1.',
      'Dividing by h² makes rounding errors grow faster than for the first derivative, so h is larger here: 10⁻⁴.',
    ],
    notation: [{ tex: t`f''(x) \approx \frac{f(x+h) - 2f(x) + f(x-h)}{h^2}`, say: 'Right slope minus left slope, divided by h.' }],
    predict: { question: 'What are f″(2) for x³, f″(0) for x², and f″(5) for a straight line 3x + 1?', answer: '12 (from 6x), 2 (x² bends at the same rate everywhere), and 0 (a line never bends).' },
    code: [{ append: `function secondDerivative(f, x) {
  const h = 1e-4
  return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h)
}` }],
    explain: [
      { code: 'function secondDerivative(f, x) {', meaning: 'The second derivative of f at x, from three nearby values.' },
      { code: '  const h = 1e-4', meaning: 'Larger than the first derivative\'s step, because the formula divides by h², which magnifies rounding errors.' },
      { code: '  return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h)', meaning: '(right slope − left slope) / h, written out: both slopes share f(x), so it appears twice.' },
    ],
    tryIt: ['secondDerivative(x => x ** 3, 2)', 'secondDerivative(x => x * x, 0)', 'secondDerivative(x => 3 * x + 1, 5)', 'secondDerivative(Math.sin, Math.PI / 2)', 'secondDerivative(Math.exp, 1)'],
    checks: [
      { call: 'secondDerivative(x => x ** 3, 2)', expect: 12, tolerance: 1e-4, message: 'For x³, f″ = 6x, so 12 at x = 2.' },
      { call: 'secondDerivative(Math.sin, Math.PI / 2)', expect: -1, tolerance: 1e-4, message: 'sin″ = −sin, which is −1 at π/2.' },
    ],
    quiz: [
      { q: 'A ball\'s height is h(t) = 20t − 5t². What is h″(t)?', options: ['−10, the acceleration due to gravity', '20 − 10t', '0', '−5'], answer: 0, why: 'h′ = 20 − 10t (velocity), h″ = −10 (acceleration): constant, pulling down.' },
      { q: 'Why is (f(x+h) − 2f(x) + f(x−h))/h² a second derivative?', options: ['It is the difference of the right and left slopes, divided by h', 'It is the first derivative squared', 'It is the area under f', 'It is f(x) divided by h²'], answer: 0, why: '[(f(x+h) − f(x))/h − (f(x) − f(x−h))/h] / h simplifies to that formula.' },
    ],
    recall: [
      { q: 'What does isDifferentiableAt compare, and why two step sizes?', a: 'The left and right slopes (a corner shows as disagreement), and the slope at h and h/100 (a vertical tangent shows as a slope that keeps growing).' },
      { q: 'What is the definition of continuity at a?', a: 'f(a) exists, the limit at a exists, and they are equal.' },
      { q: 'From module 6: at a peak inside an interval, what is the slope, and why?', a: '0: secant slopes are ≥ 0 from the left and ≤ 0 from the right, and both tend to f′(c) (Fermat).' },
      { q: 'From module 3: how does makeFunction avoid parsing the text again for every x?', a: 'It parses once and returns a function that only evaluates the stored tree with a new x.' },
    ],
  },
  {
    id: 'gr-concavity', module: M, title: 'Cups and caps: concavity', minutes: 10,
    objective: 'Say whether a graph bends upward, downward or not at all at a point.',
    why: { title: 'Which way is it bending?', story: 'A company\'s profit can be rising but rising more slowly each month: positive slope, but bending down. That bend is often the early warning. The sign of the second derivative names it: positive means bending up (concave up, a cup), negative means bending down (a cap).' },
    math: [
      '**Concave up** at x when f″(x) > 0: slopes increase, the graph lies above its tangent lines, like a cup.',
      '**Concave down** when f″(x) < 0: slopes decrease, the graph lies below its tangents, like a cap.',
      'When f″(x) is 0 the test says nothing on its own: x³ is flat-bending at 0, but x⁴ is concave up there.',
      'Rounding noise means f″ is never exactly 0 for most functions, so values within 10⁻⁶ of 0 count as flat.',
    ],
    predict: { question: 'Is x² − 4x concave up or down at x = 10? Is −x² at 0? What about sin at 1?', answer: 'Up (f″ = 2 everywhere). Down (f″ = −2). Down: sin″(1) = −sin 1 ≈ −0.84.' },
    code: [{ append: `function concavity(f, x) {
  const k = secondDerivative(f, x)
  if (k > 1e-6) return 'up'
  if (k < -1e-6) return 'down'
  return 'flat'
}` }],
    explain: [
      { code: 'function concavity(f, x) {', meaning: 'Which way the graph bends at x.' },
      { code: '  const k = secondDerivative(f, x)', meaning: 'The second derivative decides.' },
      { code: "  if (k > 1e-6) return 'up'", meaning: 'Clearly positive: slopes are increasing, a cup.' },
      { code: "  if (k < -1e-6) return 'down'", meaning: 'Clearly negative: a cap.' },
      { code: "  return 'flat'", meaning: 'Too close to 0 to tell: the second derivative test gives no answer here.' },
    ],
    tryIt: ['concavity(x => x * x - 4 * x, 10)', 'concavity(x => -x * x, 0)', 'concavity(Math.sin, 1)', 'concavity(x => x ** 3, 0)', 'concavity(x => x ** 4, 0)'],
    checks: [
      { call: 'concavity(x => x * x, 5)', expect: 'up', message: 'x² is concave up everywhere.' },
      { call: 'concavity(x => -x * x, 0)', expect: 'down', message: '−x² is concave down.' },
      { call: 'concavity(x => x ** 3, 0)', expect: 'flat', message: 'x³ has f″(0) = 0: flat.' },
    ],
    quiz: [
      { q: 'A graph is rising and concave down. What is happening to its slope?', options: ['It is positive but getting smaller', 'It is negative and getting smaller', 'It is positive and growing', 'It is zero'], answer: 0, why: 'Rising: f′ > 0. Concave down: f′ decreasing.' },
      { q: 'concavity(x => x ** 4, 0) says flat. Is x⁴ really flat-bending at 0?', options: ['No: it is a cup, but bends so gently at 0 that f″(0) = 0', 'Yes, it is a straight line near 0', 'It is concave down', 'It has a corner'], answer: 0, why: 'f″(0) = 0 is inconclusive; look at nearby points or higher derivatives.' },
    ],
    proof: { title: 'Concave up means the graph lies above its tangents', claim: 'If f″ > 0 on an interval, the graph lies above every tangent line there.', steps: ['f″ > 0 means f′ is increasing.', 'Take the tangent at a. For x > a, the slopes between a and x are all at least f′(a), so the graph climbs at least as fast as the tangent: it stays above. For x < a the slopes are at most f′(a), so going left the graph drops less: above again.', 'A precise version uses the mean value theorem from step 4. This is also why Newton\'s method from the right side of a root on a convex curve never overshoots.'] },
  },
  {
    id: 'gr-inflections', module: M, title: 'Inflection points: where the bend flips', minutes: 10,
    objective: 'Find every point in the view where the concavity changes sign.',
    why: { title: 'The turning point of the turning', story: 'In an epidemic, new cases per day can rise and then start rising more slowly: the moment the bend flips is the inflection point, often the first sign the worst is over. On a graph it is where a cup turns into a cap.' },
    math: [
      'An **inflection point** is where f″ changes sign. So they are roots of f″, found with the root finder you already have.',
      'f″ = 0 alone is not enough: x⁴ has f″(0) = 0 but stays a cup. The sign-change search skips such points automatically, because it looks for sign changes.',
      'x³ − 3x: f″ = 6x, so one inflection at 0. sin: f″ = −sin, so an inflection wherever sin is 0.',
    ],
    predict: { question: 'Where are the inflection points of x³ − 3x? Of x⁴ − 6x²?', answer: 'x³ − 3x: at x = 0 only. x⁴ − 6x²: f″ = 12x² − 12 = 0 at x = ±1, and the sign does change there, so two.' },
    code: [{ append: `function inflections(f, view) {
  return roots(x => secondDerivative(f, x), view)
}` }],
    explain: [
      { code: 'function inflections(f, view) {', meaning: 'Every inflection point visible in the view.' },
      { code: '  return roots(x => secondDerivative(f, x), view)', meaning: 'The roots of f″: sign changes found pixel by pixel, then pinned down by bisection. A touch of f″ = 0 without a sign change is skipped.' },
    ],
    tryIt: ['inflections(x => x ** 3 - 3 * x, view)', 'inflections(x => x ** 4 - 6 * x * x, view)', 'inflections(x => x ** 4, view)', 'inflections(Math.sin, view)'],
    checks: [
      { call: 'inflections(x => x ** 3 - 3 * x, view)', expect: [0], tolerance: 1e-6, message: 'x³ − 3x has one inflection, at 0.' },
      { call: 'inflections(Math.sin, view).length', expect: 7, message: 'sin bends the other way at each multiple of π: 7 of them between −10 and 10.' },
      { call: 'inflections(x => x ** 4, view).length', expect: 0, message: 'x⁴ is a cup everywhere: no inflections.' },
    ],
    quiz: [
      { q: 'Where is the inflection point of the logistic curve 1/(1 + e^(−x))?', options: ['x = 0, where it rises fastest', 'Where it reaches 1', 'At x = −∞', 'It has none'], answer: 0, why: 'The S-curve switches from cup to cap halfway up, where its slope is largest.' },
      { q: 'At an inflection point, what is true of f′?', options: ['It has a peak or valley (f′ turns round)', 'It is zero', 'It is undefined', 'It equals f″'], answer: 0, why: 'f″ changes sign, so f′ changes from rising to falling or back: a turning point of f′.' },
    ],
  },
  {
    id: 'gr-mvt', module: M, title: 'The mean value theorem', minutes: 14,
    objective: 'Find the points where the tangent is parallel to the chord from a to b.',
    why: { title: 'The speeding ticket theorem', story: 'You drive 120 km in one hour. Somewhere along the way your speedometer must have read exactly 120 km/h: you cannot average 120 without hitting 120 at some moment. That is the mean value theorem, and it is the bridge from "the slope at a point" to "the change over a whole interval". Much of calculus rests on it.' },
    math: [
      'If f is continuous on [a, b] and differentiable inside, there is a point c strictly between a and b with $f\'(c) = \\dfrac{f(b) - f(a)}{b - a}$: the tangent at c is parallel to the chord.',
      'To find c, solve f′(x) − (chord slope) = 0: a root problem again. We use the same sign-change search, with 1000 steps across [a, b].',
      'For x² on [0, 2]: the chord slope is (4 − 0)/2 = 2, and f′(x) = 2x = 2 at x = 1.',
    ],
    notation: [{ tex: t`f'(c) = \frac{f(b) - f(a)}{b - a}`, say: 'The instantaneous rate at c equals the average rate over [a, b].' }],
    widget: 'live-graph',
    predict: { question: 'For x² on [1, 3], where is the tangent parallel to the chord? For x³ on [0, 3]?', answer: 'Chord slope (9 − 1)/2 = 4 = 2c, so c = 2 (the midpoint, for any parabola). x³: chord slope 27/3 = 9 = 3c², so c = √3 ≈ 1.732.' },
    code: [{ append: `function meanValuePoints(f, a, b) {
  const m = slope(f, a, b)
  const g = x => derivative(f, x) - m
  return signChanges(g, a, b, 1000).map(([l, r]) => bisect(g, l, r))
}` }],
    explain: [
      { code: 'function meanValuePoints(f, a, b) {', meaning: 'Every c in [a, b] where the tangent is parallel to the chord from a to b.' },
      { code: '  const m = slope(f, a, b)', meaning: 'The chord\'s slope: the average rate of change over [a, b].' },
      { code: '  const g = x => derivative(f, x) - m', meaning: 'g is zero exactly where the tangent slope equals the chord slope.' },
      { code: '  return signChanges(g, a, b, 1000).map(([l, r]) => bisect(g, l, r))', meaning: 'Find g\'s sign changes in 1000 steps, then bisect each to full precision.' },
    ],
    tryIt: ['meanValuePoints(x => x * x, 0, 2)', 'meanValuePoints(x => x * x, 1, 3)', 'meanValuePoints(x => x ** 3, 0, 3)', 'meanValuePoints(Math.sin, 0, Math.PI)', 'meanValuePoints(Math.abs, -1, 2)'],
    checks: [
      { call: 'meanValuePoints(x => x * x, 0, 2)', expect: [1], tolerance: 1e-6, message: 'For x² on [0, 2] the tangent is parallel to the chord at x = 1.' },
      { call: 'meanValuePoints(x => x ** 3, 0, 3)', expect: [Math.sqrt(3)], tolerance: 1e-6, message: 'For x³ on [0, 3]: 3c² = 9, so c = √3.' },
    ],
    quiz: [
      { q: 'meanValuePoints(Math.abs, −1, 2) finds nothing. Why does the theorem not apply?', options: ['|x| has no derivative at 0, inside the interval', '|x| is not continuous', 'The chord is horizontal', 'The interval is too short'], answer: 0, why: 'The chord slope is 1/3, but |x| only has slopes −1 and 1: the corner breaks the hypothesis.' },
      { q: 'A car covers 300 km in 2.5 hours. What does the theorem guarantee?', options: ['At some moment its speed was exactly 120 km/h', 'It never went faster than 120 km/h', 'It went 120 km/h the whole time', 'Nothing'], answer: 0, why: 'Average rate = 300/2.5 = 120, so the instantaneous rate equals 120 at some moment.' },
    ],
    proof: { title: 'Why the mean value theorem is true', claim: 'With f continuous on [a, b] and differentiable inside, some c in (a, b) has f′(c) equal to the chord slope.', steps: ['Subtract the chord: let g(x) = f(x) − [f(a) + m(x − a)], where m is the chord slope. Then g(a) = 0 and g(b) = 0.', 'g is continuous on the closed interval, so it has a highest and a lowest point there (the extreme value theorem). If both are at the ends, g is 0 everywhere and every c works.', 'Otherwise one of them is at an inside point c. By Fermat\'s theorem (module 6), g′(c) = 0, that is f′(c) − m = 0. That is the theorem; the special case f(a) = f(b) is called Rolle\'s theorem.'] },
  },
  {
    id: 'gr-max-on', module: M, title: 'The best point on an interval', minutes: 14,
    objective: 'Find the largest value of f on [a, b] by checking the critical points and the two ends.',
    why: { title: 'Optimization', story: 'Cut squares from the corners of a 12 cm card and fold up the sides to make an open box. Cut too little and the box is flat; cut too much and it is a thin tower. Some cut gives the biggest volume. Problems like this, the best of something under a constraint, are what calculus was invented for, and they are everywhere: cheapest design, shortest route, strongest beam.' },
    math: [
      'On a closed interval [a, b], a continuous f has a largest value (the extreme value theorem). It occurs either at an end, or inside at a **critical point** where f′ = 0 (by Fermat\'s theorem).',
      'So the **closed interval method**: list the critical points inside, add a and b, work out f at each, and pick the largest. No second derivative needed.',
      'The box: volume V(x) = x(12 − 2x)² for cuts 0 ≤ x ≤ 6. V′(x) = (12 − 2x)(12 − 6x) is 0 at x = 2 (and x = 6, an end). V(2) = 2 · 64 = 128 cm³.',
    ],
    predict: { question: 'What is the largest value of x(12 − 2x)² on [0, 6]? Of x on [0, 5]? Of x² − 4x on [0, 5]?', answer: '128 at x = 2. 5 at x = 5 (an end: no critical points). x² − 4x has a critical point at 2, but that is a minimum (−4); the ends give 0 and 5, so the largest is 5 at x = 5.' },
    code: [{ append: `function maxOn(f, a, b) {
  const df = derivativeOf(f)
  const critical = signChanges(df, a, b, 1000).map(([l, r]) => bisect(df, l, r))
  let best = { x: a, y: f(a) }
  for (const x of [...critical, b]) {
    if (f(x) > best.y) best = { x: x, y: f(x) }
  }
  return best
}` }],
    explain: [
      { code: 'function maxOn(f, a, b) {', meaning: 'The highest point of f on the closed interval [a, b].' },
      { code: '  const df = derivativeOf(f)', meaning: 'The slope function, whose roots are the critical points.' },
      { code: '  const critical = signChanges(df, a, b, 1000).map(([l, r]) => bisect(df, l, r))', meaning: 'Critical points inside [a, b]: where the slope changes sign.' },
      { code: '  let best = { x: a, y: f(a) }', meaning: 'Start with the left end as the best so far.' },
      { code: '  for (const x of [...critical, b]) {', meaning: 'Try every critical point and the right end. `...critical` spreads the list out.' },
      { code: '    if (f(x) > best.y) best = { x: x, y: f(x) }', meaning: 'Keep whichever candidate is higher.' },
      { code: '  return best', meaning: 'Where the maximum is, and its value.' },
    ],
    tryIt: ['maxOn(x => x * (12 - 2 * x) ** 2, 0, 6)', 'maxOn(x => x, 0, 5)', 'maxOn(x => x * x - 4 * x, 0, 5)', 'maxOn(Math.sin, 0, 10)'],
    checks: [
      { call: 'maxOn(x => x * (12 - 2 * x) ** 2, 0, 6)', expect: { x: 2, y: 128 }, tolerance: 1e-6, message: 'The box is biggest at x = 2, with volume 128.' },
      { call: 'maxOn(x => x, 0, 5)', expect: { x: 5, y: 5 }, message: 'With no critical points, the maximum is at an end.' },
    ],
    quiz: [
      { q: 'Why must the two ends be checked as well as the critical points?', options: ['The largest value can be at an end, where the slope need not be 0', 'Ends always give the maximum', 'Critical points are never maxima', 'To make the code longer'], answer: 0, why: 'f(x) = x on [0, 5] has no critical points; its maximum is the end x = 5.' },
      { q: 'A rectangle has perimeter 20. Which width gives the largest area?', options: ['5 (a square)', '10', '2', 'Any width gives the same'], answer: 0, why: 'A(w) = w(10 − w), A′ = 10 − 2w = 0 at w = 5.' },
    ],
  },
  {
    id: 'gr-min-on', module: M, title: 'The lowest point, for free', minutes: 8,
    objective: 'Find the minimum of f on [a, b] by finding the maximum of −f.',
    why: { title: 'Cheapest is just highest, upside down', story: 'The lowest point of f is the highest point of −f: flip the graph over and the valley becomes a peak. So we do not need a second algorithm. A drinks can holding 1000 cm³ should use as little metal as possible; minOn finds the best radius.' },
    math: [
      'min f = −max(−f), at the same x. Flipping a graph upside down changes values, not positions.',
      'The can: a cylinder of radius r holding 1000 cm³ has height 1000/(πr²), so its surface area is $A(r) = 2\\pi r^2 + \\dfrac{2000}{r}$. Setting A′(r) = 4πr − 2000/r² = 0 gives $r = \\sqrt[3]{500/\\pi} \\approx 5.42$ cm, where the height equals the diameter.',
    ],
    predict: { question: 'What is the smallest value of x + 1/x for x in [0.1, 10], and where?', answer: '2, at x = 1. f′ = 1 − 1/x² = 0 at x = 1, and both ends give 10.1.' },
    code: [{ append: `function minOn(f, a, b) {
  const best = maxOn(x => -f(x), a, b)
  return { x: best.x, y: -best.y }
}` }],
    explain: [
      { code: 'function minOn(f, a, b) {', meaning: 'The lowest point of f on [a, b].' },
      { code: '  const best = maxOn(x => -f(x), a, b)', meaning: 'The highest point of the upside-down graph −f is the lowest point of f.' },
      { code: '  return { x: best.x, y: -best.y }', meaning: 'Same x; flip the value back.' },
    ],
    tryIt: ['minOn(x => x + 1 / x, 0.1, 10)', 'minOn(r => 2 * Math.PI * r * r + 2000 / r, 1, 20)', 'Math.cbrt(500 / Math.PI)', 'minOn(Math.cos, 0, 10)'],
    checks: [
      { call: 'minOn(x => x + 1 / x, 0.1, 10)', expect: { x: 1, y: 2 }, tolerance: 1e-6, message: 'x + 1/x is smallest at x = 1, where it is 2.' },
      { call: 'minOn(x => x * x - 4 * x, 0, 5)', expect: { x: 2, y: -4 }, tolerance: 1e-6, message: 'x² − 4x is lowest at its vertex, (2, −4).' },
    ],
    quiz: [
      { q: 'For the 1000 cm³ can, how does the best height compare with the radius?', options: ['Height = 2 × radius (as tall as it is wide)', 'Height = radius', 'Height = 4 × radius', 'Height = π × radius'], answer: 0, why: 'At r³ = 500/π, h = 1000/(πr²) = 2r.' },
      { q: 'Why does minOn need no new search code?', options: ['The minimum of f is the maximum of −f, at the same x', 'Minima are always at the ends', 'maxOn already returns both', 'Minima cannot be found numerically'], answer: 0, why: 'Reusing maxOn on −f means one tested algorithm does both jobs.' },
    ],
  },
  {
    id: 'gr-lhopital', module: M, title: "L'Hôpital's rule: 0/0 by slopes", minutes: 14,
    objective: 'Find limits of the form 0/0 by comparing how fast the top and bottom shrink.',
    why: { title: 'Which zero wins?', story: 'sin(x)/x at 0 is 0/0, and so is (eˣ − 1 − x)/x². Both top and bottom vanish; the question is which vanishes faster. Johann Bernoulli found the answer in the 1690s and taught it to the Marquis de l\'Hôpital, who put it in the first calculus textbook: compare their derivatives.' },
    math: [
      'If f(a) = g(a) = 0, then near a both are close to their tangent lines: $f(x) \\approx f\'(a)(x - a)$ and $g(x) \\approx g\'(a)(x - a)$. The (x − a) cancels: $\\lim \\dfrac{f}{g} = \\dfrac{f\'(a)}{g\'(a)}$, when g′(a) ≠ 0.',
      'If the derivatives are both 0 too, apply the rule again: compare second derivatives, and so on.',
      '(eˣ − 1 − x)/x²: top and bottom and their first derivatives (eˣ − 1 and 2x) vanish at 0; second derivatives eˣ and 2 give 1/2.',
      'Nesting numerical derivatives loses accuracy (each one divides rounding noise by h), so our version stops after three rounds.',
    ],
    notation: [{ tex: t`\lim_{x \to a} \frac{f(x)}{g(x)} = \lim_{x \to a} \frac{f'(x)}{g'(x)} \quad \text{when } f(a) = g(a) = 0`, say: 'For 0/0, the ratio of the functions has the same limit as the ratio of their slopes.' }],
    predict: { question: "Use L'Hôpital's rule on sin(x)/x at 0, and on (1 − cos x)/x² at 0.", answer: 'sin(x)/x: derivatives cos x and 1, so cos 0 / 1 = 1. (1 − cos x)/x²: first derivatives sin x and 2x are both 0 at 0; second derivatives cos x and 2 give 1/2.' },
    code: [{ append: `function lhopital(f, g, a) {
  for (let k = 0; k < 3; k = k + 1) {
    const top = f(a)
    const bottom = g(a)
    if (Math.abs(top) > 1e-9 || Math.abs(bottom) > 1e-9) return top / bottom
    f = derivativeOf(f)
    g = derivativeOf(g)
  }
  return NaN
}` }],
    explain: [
      { code: 'function lhopital(f, g, a) {', meaning: 'The limit of f(x)/g(x) as x → a, using derivatives whenever it is 0/0.' },
      { code: '  for (let k = 0; k < 3; k = k + 1) {', meaning: 'At most three rounds: f/g, then f′/g′, then f″/g″.' },
      { code: '    const top = f(a)', meaning: 'The top at a in this round.' },
      { code: '    const bottom = g(a)', meaning: 'The bottom at a.' },
      { code: '    if (Math.abs(top) > 1e-9 || Math.abs(bottom) > 1e-9) return top / bottom', meaning: 'Not 0/0 any more: the ratio is the answer (it may be ±Infinity if only the bottom is 0).' },
      { code: '    f = derivativeOf(f)', meaning: 'Still 0/0: replace the top by its derivative…' },
      { code: '    g = derivativeOf(g)', meaning: '…and the bottom by its derivative, then try again.' },
      { code: '  return NaN', meaning: 'Still 0/0 after three rounds: give up honestly.' },
    ],
    tryIt: ['lhopital(Math.sin, x => x, 0)', 'lhopital(x => Math.exp(x) - 1 - x, x => x * x, 0)', 'lhopital(x => 1 - Math.cos(x), x => x * x, 0)', 'lhopital(x => x * x - 9, x => x - 3, 3)', 'lhopital(x => x + 1, x => x, 1)'],
    checks: [
      { call: 'lhopital(Math.sin, x => x, 0)', expect: 1, tolerance: 1e-6, message: 'sin(x)/x: one round of derivatives gives cos 0 / 1 = 1.' },
      { call: 'lhopital(x => Math.exp(x) - 1 - x, x => x * x, 0)', expect: 0.5, tolerance: 1e-4, message: 'Two rounds: eˣ / 2 at 0 gives 1/2.' },
      { call: 'lhopital(x => x + 1, x => x, 1)', expect: 2, message: 'Not 0/0 at all: just 2/1.' },
    ],
    quiz: [
      { q: "Can L'Hôpital's rule be used on (x + 1)/x at 0?", options: ['No: it is 1/0, not 0/0, and the rule would give a wrong answer', 'Yes, it gives 1', 'Yes, it gives 0', 'Only twice'], answer: 0, why: 'The rule needs 0/0 (or ∞/∞). Here the limit does not exist: ±∞ from the two sides.' },
      { q: 'What is the limit of (x² − 9)/(x − 3) at 3, by the rule?', options: ['6', '0', '3', '9'], answer: 0, why: 'Derivatives 2x and 1 give 6 at x = 3; factoring (x − 3)(x + 3) agrees.' },
    ],
    proof: { title: "Why the rule works (when f′ and g′ are continuous)", claim: "If f(a) = g(a) = 0 and g′(a) ≠ 0, then $\\lim_{x \\to a} \\dfrac{f(x)}{g(x)} = \\dfrac{f'(a)}{g'(a)}$.", steps: ['Since f(a) = g(a) = 0, write $\\dfrac{f(x)}{g(x)} = \\dfrac{f(x) - f(a)}{g(x) - g(a)} = \\dfrac{\\frac{f(x) - f(a)}{x - a}}{\\frac{g(x) - g(a)}{x - a}}$.', 'As x → a, the top fraction tends to f′(a) and the bottom to g′(a), which is not 0.', 'A ratio of limits is the limit of the ratio, so the limit is f′(a)/g′(a). The general rule, for when g′(a) = 0 too, needs Cauchy\'s version of the mean value theorem.'] },
  },
  {
    id: 'gr-sketch', module: M, title: 'A curve-sketch report', minutes: 12,
    objective: 'Combine roots, turning points and inflection points into one description of a graph.',
    why: { title: 'Everything at once', story: 'A TI-Nspire can graph anything, but an exam asks you to sketch by hand, from the features: where it crosses, where it turns, where it bends. Collecting those in one report shows what the graph must look like before you draw it, and lets you check a hand sketch.' },
    math: [
      'A sketch needs: **roots** (where f = 0), **turning points** (f′ = 0, peak or valley from f″), and **inflection points** (f″ changes sign). Between them, f is rising or falling and bending up or down.',
      'For x³ − 3x: roots at 0 and ±√3; a peak at (−1, 2) and a valley at (1, −2); an inflection at 0. That is enough to draw it: up to the peak, down through the origin, bending over at 0, down to the valley, then up for ever.',
    ],
    widget: 'live-graph',
    predict: { question: 'Write the report for x³ − 3x by hand: roots, turning points with kinds, inflections.', answer: 'Roots −√3, 0, √3 (x(x² − 3) = 0). f′ = 3x² − 3 = 0 at ±1: f″ = 6x says −1 is a max (y = 2) and 1 a min (y = −2). f″ = 0 at 0: one inflection.' },
    code: [{ append: `function sketch(f, view) {
  return {
    roots: roots(f, view),
    turning: extrema(f, view),
    inflections: inflections(f, view),
  }
}` }],
    explain: [
      { code: 'function sketch(f, view) {', meaning: 'Everything you need to sketch f in this view, in one object.' },
      { code: 'return {', meaning: 'Build the report as an object with three named lists, so each part can be read by name: report.roots, report.turning, report.inflections.' },
      { code: '    roots: roots(f, view),', meaning: 'Where the graph crosses the x-axis.' },
      { code: '    turning: extrema(f, view),', meaning: 'Peaks and valleys, each with its height and kind.' },
      { code: '    inflections: inflections(f, view),', meaning: 'Where the bend flips.' },
    ],
    tryIt: ['sketch(x => x ** 3 - 3 * x, view)', 'sketch(x => x ** 4 - 6 * x * x, view)', 'sketch(x => x * Math.exp(-x * x), view)'],
    checks: [
      { call: 'sketch(x => x ** 3 - 3 * x, view)', expect: { roots: [-Math.sqrt(3), 0, Math.sqrt(3)], turning: [{ x: -1, y: 2, kind: 'max' }, { x: 1, y: -2, kind: 'min' }], inflections: [0] }, tolerance: 1e-6, message: 'The report should have roots, turning (from extrema) and inflections.' },
    ],
    quiz: [
      { q: 'A cubic with a positive x³ term has a peak and a valley. Which comes first, left to right?', options: ['The peak', 'The valley', 'They are at the same x', 'It depends on the constant term'], answer: 0, why: 'It rises from −∞, turns down at the peak, then turns up at the valley towards +∞.' },
      { q: 'Between a peak and the next valley, how many inflection points must there be?', options: ['At least one', 'None', 'Exactly two', 'Infinitely many'], answer: 0, why: 'The graph is a cap at the peak and a cup at the valley, so the bend must flip in between.' },
    ],
    explainBack: { prompt: 'Explain how to find the box with the largest volume (squares cut from a 12 cm card), and why checking only where the slope is 0 is not enough in general.', model: 'Write the volume as a function of the cut x: V(x) = x(12 − 2x)², for x from 0 to 6. On a closed interval a continuous function has a largest value, and it is either at an end or at an inside point where V′ = 0 (Fermat: at an inside peak the slope is 0). So list the critical points (here x = 2), add the ends 0 and 6, and compare V there: V(0) = 0, V(2) = 128, V(6) = 0, so the best cut is 2 cm. Slope 0 alone is not enough: a critical point can be a valley or neither (x³ at 0), and the biggest value can be at an end with no zero slope at all, like f(x) = x on [0, 5].' },
  },
]
