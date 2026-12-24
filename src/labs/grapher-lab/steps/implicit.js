// Module: Implicit differentiation and related rates. Curves like x² + y² = 25 are not graphs of one
// y = f(x), but they still have slopes. The exact derivative engine (Module 10) and the chain rule give
// them, and the same idea links rates that change together in time.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Implicit differentiation and related rates'

export const implicit = [
  {
    id: 'gr-implicit-slope', module: M, title: 'The slope of a curve that is not a function', minutes: 14,
    objective: 'Find dy/dx for a curve F(x, y) = 0 as a formula, using derive twice.',
    why: { title: 'A circle has a slope at every point', story: 'Module 11 drew x² + y² = 25 without ever solving for y. But at the point (3, 4) the circle clearly has a tangent line. Solving for y = √(25 − x²) and differentiating works here, but for the folium x³ + y³ = 6xy solving for y is hopeless. Leibniz\'s trick: differentiate the equation as it stands, remembering that y depends on x.' },
    math: [
      'Treat y as an unknown function of x and differentiate both sides of x² + y² = 25 with respect to x. By the chain rule, y² gives 2y · y′. So 2x + 2y y′ = 0, and $y\' = -x/y$. At (3, 4) the slope is −3/4.',
      'In general, write the curve as F(x, y) = 0. Differentiating with y = y(x) gives $F_x + F_y \\, y\' = 0$, where $F_x$ is the derivative treating y as a constant and $F_y$ treating x as a constant. So $y\' = -F_x / F_y$.',
      '$F_x$ and $F_y$ are **partial derivatives**. Our derive already treats every other letter as a constant (diff gives 0 for a name that is not the variable), so derive(F, "x") and derive(F, "y") are exactly the two partials.',
    ],
    notation: [{ tex: t`\frac{dy}{dx} = -\frac{F_x}{F_y} = -\frac{\partial F / \partial x}{\partial F / \partial y}`, say: 'The slope of the curve F = 0 is minus the ratio of the two partial derivatives.' }],
    predict: { question: 'For x² + y² = 25, what are F_x and F_y? What is the slope at (3, 4), at (4, −3) and at (0, 5)?', answer: 'F_x = 2x, F_y = 2y, slope −x/y. At (3, 4): −3/4. At (4, −3): 4/3. At (0, 5): 0, the top of the circle.' },
    code: [{ append: `function implicitSlope(equation) {
  const sides = equation.split('=')
  const F = '(' + sides[0] + ') - (' + sides[1] + ')'
  return '-(' + derive(F, 'x') + ') / (' + derive(F, 'y') + ')'
}` }],
    explain: [
      { code: 'function implicitSlope(equation) {', meaning: 'The slope dy/dx of the curve given by an equation, as a formula in x and y.' },
      { code: "  const sides = equation.split('=')", meaning: 'The two sides of the equation.' },
      { code: "  const F = '(' + sides[0] + ') - (' + sides[1] + ')'", meaning: 'Move everything to one side: F = left − right, so the curve is F = 0. The brackets keep each side together.' },
      { code: "  return '-(' + derive(F, 'x') + ') / (' + derive(F, 'y') + ')'", meaning: '−F_x / F_y. derive treats the other letter as a constant, which is exactly what a partial derivative does.' },
    ],
    tryIt: ['implicitSlope("x^2 + y^2 = 25")', 'calculate(implicitSlope("x^2 + y^2 = 25"), { x: 3, y: 4 })', 'implicitSlope("x^3 + y^3 = 6 x y")', 'derive("x^2 y + y^3", "x")', 'derive("x^2 y + y^3", "y")'],
    checks: [
      { call: 'calculate(implicitSlope("x^2 + y^2 = 25"), { x: 3, y: 4 })', expect: -0.75, tolerance: 1e-9, message: 'On the circle the slope is −x/y: −3/4 at (3, 4).' },
      { call: 'calculate(implicitSlope("y = x^2"), { x: 3, y: 9 })', expect: 6, tolerance: 1e-9, message: 'For y = x² the formula must agree with the ordinary derivative 2x.' },
    ],
    quiz: [
      { q: 'Why does y² differentiate to 2y · y′, not just 2y?', options: ['y depends on x, so the chain rule multiplies by y′', 'Because y is a constant', 'It is the power rule with exponent y', 'It does not; it is 2y'], answer: 0, why: 'y is a function of x on the curve; d/dx of (inside)² is 2·inside·(inside)′.' },
      { q: 'What does derive("x^2 y", "y") give?', options: ['x², because x is treated as a constant', '2xy', '0', 'x² + 2xy'], answer: 0, why: 'With respect to y, x² is a constant factor and y differentiates to 1.' },
    ],
    recall: [
      { q: 'How does makeEquation turn x² + y² = 9 into something to draw?', a: 'It builds F(x, y) = (x² + y²) − (9), which is zero exactly on the curve, for marching squares.' },
      { q: 'What does the chain rule say for sin(x²)?', a: 'cos(x²) · 2x: the outside\'s derivative at the inside, times the inside\'s derivative.' },
      { q: 'From the shape module: what are the two candidates for a maximum on [a, b]?', a: 'Critical points inside (f′ = 0) and the two ends.' },
      { q: 'From the limits module: what does it mean that the derivative is a limit?', a: 'f′(a) is the limit of the secant slope (f(a + h) − f(a))/h as h → 0; it may not exist, as at a corner.' },
    ],
    proof: { title: 'Why the slope is −F_x / F_y', claim: 'If F(x, y(x)) = 0 for all x near a point, and F_y ≠ 0 there, then $y\' = -F_x / F_y$.', steps: ['The function x ↦ F(x, y(x)) is 0 for every x, so its derivative is 0.', 'By the chain rule in two variables, a small change dx changes F by about $F_x\\,dx + F_y\\,dy$: one part from x moving, one from y moving.', 'So $F_x\\,dx + F_y\\,dy = 0$ along the curve, and $dy/dx = -F_x/F_y$. Where F_y = 0 the curve may have a vertical tangent, such as the circle at (5, 0).'] },
  },
  {
    id: 'gr-implicit-tangent', module: M, title: 'Tangent lines to implicit curves', minutes: 10,
    objective: 'Evaluate the slope at a point and draw the tangent line on the curve.',
    why: { title: 'From formula to picture', story: 'The formula −x/y is general. At a particular point we need a number, and then the tangent line through it: the same picture as for y = f(x) in Module 6, now on a circle or on the folium of Descartes, a curve Descartes challenged Fermat with in 1638.' },
    math: [
      'To get the slope at (x₀, y₀), evaluate the formula with those values: calculate already accepts a scope of variables.',
      'The point must be on the curve. For the folium x³ + y³ = 6xy, (3, 3) is: 27 + 27 = 54 = 6 · 9. There F_x = 3x² − 6y = 9 and F_y = 3y² − 6x = 9, so the slope is −1.',
      'The tangent line is drawn with drawLineThrough from Module 6: through (x₀, y₀) with that slope.',
    ],
    predict: { question: 'What is the slope of x² + y² = 25 at (5, 0)? What does the tangent look like there?', answer: '−5/0: the formula divides by zero, giving −Infinity. The tangent is vertical, the right-hand edge of the circle.' },
    code: [{ append: `function implicitSlopeAt(equation, x, y) {
  return calculate(implicitSlope(equation), { x: x, y: y })
}` }],
    explain: [
      { code: 'function implicitSlopeAt(equation, x, y) {', meaning: 'The slope of the curve at one point (x, y) on it.' },
      { code: '  return calculate(implicitSlope(equation), { x: x, y: y })', meaning: 'Build the slope formula, then evaluate it with x and y set: the scope from Module 3 at work.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotImplicit(ctx, view, makeEquation('x^2 + y^2 = 25'), colors.curves[0])
drawLineThrough(ctx, view, 3, 4, implicitSlopeAt('x^2 + y^2 = 25', 3, 4), colors.curves[1])
dot(ctx, toScreenX(3, view), toScreenY(4, view), colors.ink)`,
    tryIt: ['implicitSlopeAt("x^2 + y^2 = 25", 3, 4)', 'implicitSlopeAt("x^3 + y^3 = 6 x y", 3, 3)', 'implicitSlopeAt("x^2 + y^2 = 25", 5, 0)', 'implicitSlopeAt("x y = 6", 2, 3)'],
    checks: [
      { call: 'implicitSlopeAt("x^2 + y^2 = 25", 3, 4)', expect: -0.75, tolerance: 1e-9, message: 'Evaluate the slope formula with x = 3, y = 4.' },
      { call: 'implicitSlopeAt("x^3 + y^3 = 6 x y", 3, 3)', expect: -1, tolerance: 1e-9, message: 'On the folium at (3, 3): F_x = F_y = 9, slope −1.' },
    ],
    quiz: [
      { q: 'What is the slope of the hyperbola xy = 6 at (2, 3)?', options: ['−3/2', '3/2', '−2/3', '6'], answer: 0, why: 'F = xy − 6: F_x = y, F_y = x, slope −y/x = −3/2.' },
      { q: 'Why must the point be on the curve?', options: ['The formula gives the curve\'s slope only at points of the curve; elsewhere the number means nothing for it', 'calculate fails otherwise', 'Off the curve the slope is always 0', 'It does not matter'], answer: 0, why: '−F_x/F_y can be evaluated anywhere, but only on F = 0 is it the slope of that curve.' },
    ],
  },
  {
    id: 'gr-related-rates', module: M, title: 'Related rates: a sliding ladder', minutes: 14,
    objective: 'Turn the rate one quantity changes into the rate a linked quantity changes.',
    why: { title: 'When x and y both move in time', story: 'A 5 m ladder leans on a wall. Its foot slides away at 0.5 m/s. How fast does the top slide down? Foot and top are linked by x² + y² = 25 at every moment, so their speeds are linked too. Problems like this, a balloon\'s radius and volume, a shadow and a walker, are called related rates.' },
    math: [
      'If x and y both change with time t, the chain rule gives $\\dfrac{dy}{dt} = \\dfrac{dy}{dx} \\cdot \\dfrac{dx}{dt}$: the slope of the curve converts a rate in x into a rate in y.',
      'Ladder at x = 3, y = 4: dy/dx = −3/4, dx/dt = 0.5, so dy/dt = −0.375 m/s. The top falls at 37.5 cm per second, and faster as the ladder flattens.',
      'The recipe: write the equation linking the quantities, find dy/dx implicitly at the moment of interest, multiply by the known rate.',
    ],
    notation: [{ tex: t`\frac{dy}{dt} = \frac{dy}{dx}\,\frac{dx}{dt}`, say: 'Rates multiply through the chain rule.' }],
    predict: { question: 'Same ladder, foot still sliding at 0.5 m/s, but now x = 4, y = 3. How fast does the top fall?', answer: 'dy/dx = −4/3, so dy/dt = −4/3 × 0.5 ≈ −0.667 m/s: faster than before.' },
    code: [{ append: `function relatedRate(equation, x, y, dxdt) {
  return implicitSlopeAt(equation, x, y) * dxdt
}` }],
    explain: [
      { code: 'function relatedRate(equation, x, y, dxdt) {', meaning: 'How fast y changes, given how fast x changes, for x and y tied together by the equation, at the point (x, y).' },
      { code: '  return implicitSlopeAt(equation, x, y) * dxdt', meaning: 'dy/dt = (dy/dx) × (dx/dt).' },
    ],
    tryIt: ['relatedRate("x^2 + y^2 = 25", 3, 4, 0.5)', 'relatedRate("x^2 + y^2 = 25", 4, 3, 0.5)', 'relatedRate("x^2 + y^2 = 25", 4.9, 0.995, 0.5)', 'relatedRate("y = 4/3 pi x^3", 3, 36 * Math.PI, 0.1)'],
    checks: [
      { call: 'relatedRate("x^2 + y^2 = 25", 3, 4, 0.5)', expect: -0.375, tolerance: 1e-9, message: 'dy/dt = (−3/4)(0.5) = −0.375.' },
      { call: 'relatedRate("y = 4/3 pi x^3", 3, 36 * Math.PI, 0.1)', expect: 3.6 * Math.PI, tolerance: 1e-9, message: 'A balloon of radius 3 growing at 0.1: dV/dt = 4πr² × 0.1.' },
    ],
    quiz: [
      { q: 'A square\'s side grows at 2 cm/s. How fast does its area grow when the side is 5 cm?', options: ['20 cm²/s', '10 cm²/s', '4 cm²/s', '25 cm²/s'], answer: 0, why: 'A = s², dA/dt = 2s · ds/dt = 2 · 5 · 2 = 20.' },
      { q: 'As the ladder\'s top nears the floor (y → 0), what happens to dy/dt?', options: ['Its size grows without bound', 'It shrinks to 0', 'It stays −0.375', 'It changes sign'], answer: 0, why: 'dy/dt = −(x/y)(dx/dt), and x/y blows up as y → 0. (A real ladder leaves the wall before that.)' },
    ],
  },
  {
    id: 'gr-normal-line', module: M, title: 'The normal: straight out from the curve', minutes: 10,
    objective: 'Find the slope of the line at right angles to the curve, and see where it points.',
    why: { title: 'Perpendicular is just as useful', story: 'Light reflects off a mirror symmetrically about the line at right angles to the surface, the normal. For a circle, every normal passes through the centre, which is why a round dish focuses nothing and a parabolic one focuses everything. The normal\'s slope comes straight from the tangent\'s.' },
    math: [
      'Two lines are perpendicular when their slopes multiply to −1 (or one is vertical and the other horizontal). So the **normal** slope is $-1/m$, where m is the tangent slope.',
      'For the circle at (3, 4): tangent slope −3/4, normal slope 4/3. The normal line y − 4 = (4/3)(x − 3) passes through (0, 0): the centre.',
      'Better still: the arrow (F_x, F_y) itself points along the normal. Its slope is F_y/F_x, which is −1/(−F_x/F_y). This arrow is the **gradient** of F, which the Surfaces module draws as the uphill direction on a surface.',
    ],
    predict: { question: 'What is the normal slope of x² + y² = 25 at (4, 3)? Does the normal line pass through the origin?', answer: 'Tangent −4/3, normal 3/4. The line y − 3 = (3/4)(x − 4) gives y = 0 at x = 0: yes, through the centre.' },
    code: [{ append: `function normalSlopeAt(equation, x, y) {
  return -1 / implicitSlopeAt(equation, x, y)
}` }],
    explain: [
      { code: 'function normalSlopeAt(equation, x, y) {', meaning: 'The slope of the line at right angles to the curve at (x, y).' },
      { code: '  return -1 / implicitSlopeAt(equation, x, y)', meaning: 'Perpendicular slopes multiply to −1. A horizontal tangent (slope 0) gives a vertical normal: −1/0 is −Infinity.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotImplicit(ctx, view, makeEquation('x^2 + y^2 = 25'), colors.curves[0])
drawLineThrough(ctx, view, 3, 4, implicitSlopeAt('x^2 + y^2 = 25', 3, 4), colors.curves[1])
drawLineThrough(ctx, view, 3, 4, normalSlopeAt('x^2 + y^2 = 25', 3, 4), colors.curves[2])
dot(ctx, toScreenX(3, view), toScreenY(4, view), colors.ink)`,
    tryIt: ['normalSlopeAt("x^2 + y^2 = 25", 3, 4)', 'implicitSlopeAt("x^2 + y^2 = 25", 3, 4) * normalSlopeAt("x^2 + y^2 = 25", 3, 4)', 'normalSlopeAt("y = x^2 / 4", 2, 1)'],
    checks: [
      { call: 'normalSlopeAt("x^2 + y^2 = 25", 3, 4)', expect: 4 / 3, tolerance: 1e-9, message: 'The normal slope is −1 divided by the tangent slope: 4/3.' },
      { call: 'normalSlopeAt("y = x^2 / 4", 2, 1)', expect: -1, tolerance: 1e-9, message: 'On y = x²/4 at (2, 1) the tangent slope is 1, so the normal slope is −1.' },
    ],
    quiz: [
      { q: 'Every normal to a circle passes through…', options: ['its centre', 'the origin, always', 'the top of the circle', 'no common point'], answer: 0, why: 'For x² + y² = r² the normal at (x, y) has slope y/x: the line through the origin, the centre.' },
      { q: 'A tangent has slope 2. What is the normal slope?', options: ['−1/2', '−2', '1/2', '2'], answer: 0, why: 'Perpendicular slopes multiply to −1.' },
    ],
    explainBack: { prompt: 'Explain how the lab finds how fast the top of a sliding ladder falls, from the equation to the number, and which earlier pieces of the calculator it uses.', model: 'The foot x and the top y always satisfy x² + y² = 25. implicitSlope moves everything to one side, F = (x² + y²) − 25, and asks the exact derivative engine for the two partial derivatives: derive(F, "x") = 2x, treating y as a constant, and derive(F, "y") = 2y. Implicit differentiation (the chain rule with y depending on x) gives dy/dx = −F_x/F_y = −x/y. implicitSlopeAt evaluates that formula with calculate and a scope {x: 3, y: 4}, giving −3/4. relatedRate multiplies by the known dx/dt = 0.5, since by the chain rule dy/dt = dy/dx · dx/dt, giving −0.375 m/s. It reuses the tokenizer, parser, diff and simplify from Module 8, and calculate with a scope from Module 3.' },
  },
]
