// Calculus on parametric and polar curves. Module 11 drew these curves; now the calculator finds their
// slopes, lengths and areas, reusing derivative and simpson with the variable t (or θ) in charge.
// Each step adds 3–15 lines. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Calculus on parametric and polar curves'

const CYCLOID = `const fx = t => 1.2 * (t - Math.sin(t)) - 7.5
const fy = t => 1.2 * (1 - Math.cos(t))`

export const curveCalculus = [
  {
    id: 'gr-parametric-slope', module: M, title: 'The slope of a moving point', minutes: 12,
    objective: 'Find dy/dx on a curve given by x(t), y(t), without ever writing y as a function of x.',
    why: { title: 'A point that moves', story: 'A parametric curve is a moving point: at time t it is at (x(t), y(t)). A loop or a cycloid has no single y = f(x), but at each moment the point moves in some direction, and that direction is the tangent. It is the same idea as related rates: two rates, dx/dt and dy/dt, and their ratio.' },
    math: [
      'By the chain rule, dy/dt = (dy/dx)(dx/dt), so $\\dfrac{dy}{dx} = \\dfrac{dy/dt}{dx/dt}$ wherever dx/dt ≠ 0.',
      'Circle x = cos t, y = sin t: dy/dx = cos t / (−sin t). At t = π/4 that is −1.',
      'Where dx/dt = 0 but dy/dt ≠ 0 the tangent is vertical; where both are 0 the point stops, and the curve may have a sharp cusp, like the cycloid touching the ground.',
    ],
    notation: [{ tex: t`\frac{dy}{dx} = \frac{y'(t)}{x'(t)}`, say: 'The slope is the vertical speed over the horizontal speed.' }],
    predict: { question: 'For x = t², y = t³, what is dy/dx at t = 1? And at t = 0?', answer: '3t²/2t = 3t/2: 1.5 at t = 1. At t = 0 both speeds are 0: a cusp.' },
    code: [{ append: `function parametricSlope(fx, fy, t) {
  return derivative(fy, t) / derivative(fx, t)
}` }],
    explain: [
      { code: 'function parametricSlope(fx, fy, t) {', meaning: 'The slope dy/dx of the curve (fx(t), fy(t)) at the moment t.' },
      { code: '  return derivative(fy, t) / derivative(fx, t)', meaning: 'Vertical speed over horizontal speed, both from Module 6\'s centred difference.' },
    ],
    tryIt: ['parametricSlope(Math.cos, Math.sin, Math.PI / 4)', 'parametricSlope(t => t * t, t => t ** 3, 1)', 'parametricSlope(t => t - Math.sin(t), t => 1 - Math.cos(t), Math.PI)', 'parametricSlope(Math.cos, Math.sin, 0)'],
    checks: [
      { call: 'parametricSlope(Math.cos, Math.sin, Math.PI / 4)', expect: -1, tolerance: 1e-8, message: 'On the unit circle at 45° the slope is −1.' },
      { call: 'parametricSlope(t => t * t, t => t ** 3, 2)', expect: 3, tolerance: 1e-8, message: '3t²/(2t) = 3 at t = 2.' },
    ],
    quiz: [
      { q: 'Where is the tangent to x = cos t, y = sin t vertical?', options: ['Where x′ = −sin t = 0: t = 0 and π, the points (1, 0) and (−1, 0)', 'Where y′ = 0', 'At t = π/2', 'Nowhere'], answer: 0, why: 'Zero horizontal speed with nonzero vertical speed.' },
      { q: 'What does parametricSlope(Math.cos, Math.sin, 0) give, and why?', options: ['A huge number (or ±Infinity): dividing by a horizontal speed of about 0', 'Exactly 0', 'An error', '1'], answer: 0, why: 'The tangent is vertical at (1, 0).' },
    ],
    recall: [
      { q: 'How does plotParametric draw a curve?', a: 'It samples (fx(t), fy(t)) at 1000 values of t and joins them with drawPath.' },
      { q: 'How did we find dy/dx on x² + y² = 25?', a: 'Implicitly: −F_x/F_y = −x/y.' },
      { q: 'What does arcLength(f, a, b) integrate?', a: '√(1 + f′(x)²): each tiny piece is the hypotenuse of a triangle with run dx and rise f′dx.' },
      { q: 'How is a polar point (r, θ) turned into x and y?', a: 'x = r cos θ, y = r sin θ (polarPoint).' },
    ],
  },
  {
    id: 'gr-parametric-tangent', module: M, title: 'Drawing tangents on a cycloid', minutes: 10,
    objective: 'Draw the tangent line at any moment of a parametric curve.',
    why: { title: 'The curve of a rolling wheel', story: 'A point on the rim of a rolling wheel traces a cycloid. Galileo named it; Pascal, the Bernoullis and Huygens fought over it. It is the curve of fastest descent and the curve of the perfect pendulum clock. Its tangents tell where the rim point is heading at each moment.' },
    math: [
      'Cycloid with wheel radius r: x = r(t − sin t), y = r(1 − cos t). Its slope is sin t / (1 − cos t).',
      'At t = π (the top) the slope is 0. Near t = 0 and 2π (touching the ground) the slope blows up: a cusp, where the rim point stops for an instant.',
      'The tangent line goes through (x(t), y(t)) with that slope: drawLineThrough from Module 6.',
    ],
    predict: { question: 'Where on the arch is the cycloid\'s tangent at 45°?', answer: 'sin t / (1 − cos t) = 1 when t = π/2: a quarter of the way through the turn.' },
    code: [{ append: `function parametricTangent(ctx, view, fx, fy, t, color) {
  drawLineThrough(ctx, view, fx(t), fy(t), parametricSlope(fx, fy, t), color)
}` }],
    explain: [
      { code: 'function parametricTangent(ctx, view, fx, fy, t, color) {', meaning: 'Draw the tangent to a parametric curve at the moment t.' },
      { code: '  drawLineThrough(ctx, view, fx(t), fy(t), parametricSlope(fx, fy, t), color)', meaning: 'Through the point where the curve is at time t, with the slope from the last step.' },
    ],
    picture: `drawGraph(ctx, view, [])
${CYCLOID}
plotParametric(ctx, view, fx, fy, 0, 4 * Math.PI, colors.curves[0])
parametricTangent(ctx, view, fx, fy, 2, colors.curves[1])
dot(ctx, toScreenX(fx(2), view), toScreenY(fy(2), view), colors.ink)`,
    tryIt: ['parametricSlope(t => t - Math.sin(t), t => 1 - Math.cos(t), Math.PI / 2)', 'parametricSlope(t => t - Math.sin(t), t => 1 - Math.cos(t), 0.01)', 'parametricSlope(t => t - Math.sin(t), t => 1 - Math.cos(t), Math.PI)'],
    checks: [
      { call: 'typeof parametricTangent', expect: 'function', message: 'Define parametricTangent.' },
      { call: 'parametricSlope(t => t - Math.sin(t), t => 1 - Math.cos(t), Math.PI / 2)', expect: 1, tolerance: 1e-7, message: 'The cycloid is at 45° at t = π/2.' },
    ],
    quiz: [
      { q: 'How fast is the rim point moving when it touches the ground?', options: ['Not at all: x′ = r(1 − cos t) and y′ = r sin t are both 0 at t = 0', 'As fast as the car', 'Twice as fast as the car', 'It is not defined'], answer: 0, why: 'The bottom of a rolling wheel is momentarily still. The top moves at twice the car\'s speed.' },
      { q: 'Which line draws the tangent?', options: ['drawLineThrough with the point (fx(t), fy(t)) and the slope y′/x′', 'plotParametric', 'drawTangent(f, a)', 'polarPoint'], answer: 0, why: 'drawTangent needs y = f(x); a parametric curve gives the point and slope separately.' },
    ],
  },
  {
    id: 'gr-parametric-length', module: M, title: 'Length of a parametric curve', minutes: 12,
    objective: 'Measure a parametric curve by integrating its speed.',
    why: { title: 'Distance is the integral of speed', story: 'A moving point covers ground at speed √(x′² + y′²). Add up speed × time and you get the distance travelled: the length of the path. Christopher Wren, the architect of St Paul\'s, found in 1658 that one arch of a cycloid is exactly 8 times its wheel\'s radius long.' },
    math: [
      'In time dt the point moves x′dt across and y′dt up: a distance $\\sqrt{x\'^2 + y\'^2}\\,dt$. So $L = \\int_{t_0}^{t_1} \\sqrt{x\'(t)^2 + y\'(t)^2}\\,dt$.',
      'This contains the y = f(x) formula: with x = t, y = f(t), it is √(1 + f′²).',
      'The circle x = r cos t, y = r sin t has speed r, so its length over [0, 2π] is 2πr: the definition of π, recovered.',
    ],
    notation: [{ tex: t`L = \int_{t_0}^{t_1} \sqrt{\left(\frac{dx}{dt}\right)^2 + \left(\frac{dy}{dt}\right)^2}\,dt`, say: 'Length is the integral of speed.' }],
    predict: { question: 'What is the speed of the cycloid x = t − sin t, y = 1 − cos t? Where is it fastest?', answer: '√((1 − cos t)² + sin² t) = √(2 − 2cos t) = 2|sin(t/2)|: fastest, 2, at the top t = π.' },
    code: [{ append: `function parametricLength(fx, fy, t0, t1) {
  const speed = t => Math.sqrt(derivative(fx, t) ** 2 + derivative(fy, t) ** 2)
  return simpson(speed, t0, t1, 1000)
}` }],
    explain: [
      { code: 'function parametricLength(fx, fy, t0, t1) {', meaning: 'The length of the path traced from time t0 to t1.' },
      { code: '  const speed = t => Math.sqrt(derivative(fx, t) ** 2 + derivative(fy, t) ** 2)', meaning: 'The speed at time t: Pythagoras on the two rates.' },
      { code: '  return simpson(speed, t0, t1, 1000)', meaning: 'Distance is the integral of speed.' },
    ],
    tryIt: ['parametricLength(Math.cos, Math.sin, 0, 2 * Math.PI)', 'parametricLength(t => t - Math.sin(t), t => 1 - Math.cos(t), 0, 2 * Math.PI)', 'parametricLength(t => 3 * Math.cos(t), t => Math.sin(t), 0, 2 * Math.PI)', 'parametricLength(t => t, t => t * t, 0, 1)'],
    checks: [
      { call: 'parametricLength(Math.cos, Math.sin, 0, 2 * Math.PI)', expect: 2 * Math.PI, tolerance: 1e-8, message: 'The unit circle is 2π long.' },
      { call: 'parametricLength(t => t - Math.sin(t), t => 1 - Math.cos(t), 0, 2 * Math.PI)', expect: 8, tolerance: 1e-6, message: 'Wren\'s result: one arch of the cycloid is 8 radii long.' },
    ],
    quiz: [
      { q: 'An ellipse x = 3cos t, y = sin t. Is its length an elementary formula?', options: ['No: it is an elliptic integral, which is how those integrals got their name', 'Yes: 2π · 2', 'Yes: π(3 + 1)', 'It is infinite'], answer: 0, why: 'parametricLength gives about 13.36; no formula in elementary functions does.' },
      { q: 'If the point goes round the circle twice (t from 0 to 4π), what is L?', options: ['4π: it measures distance travelled, not the size of the set', '2π', '0', 'π'], answer: 0, why: 'Speed is integrated over all the time.' },
    ],
  },
  {
    id: 'gr-enclosed-area', module: M, title: 'The area inside a loop', minutes: 14,
    objective: 'Find the area enclosed by a closed parametric curve with the surveyor\'s formula.',
    why: { title: 'Measuring a field by walking its edge', story: 'A surveyor can find a field\'s area by walking around its boundary, never crossing it. The planimeter, a 19th-century instrument, does this mechanically: trace the outline and read off the area. The formula behind it is a first glimpse of Green\'s theorem, which Part 5 proves.' },
    math: [
      'From the origin, the moving point sweeps a thin triangle in time dt with sides (x, y) and (x′dt, y′dt). Its area is half the cross product: ½(x y′ − y x′) dt.',
      'Adding over a full anticlockwise loop: $A = \\tfrac12 \\oint (x\\,y\' - y\\,x\')\\,dt$. Triangles outside the region are swept once forward and once backward, and cancel.',
      'Ellipse x = a cos t, y = b sin t: x y′ − y x′ = ab cos² t + ab sin² t = ab, so A = ½ · ab · 2π = πab.',
      'Going round clockwise gives a negative area: the sign records the direction.',
    ],
    notation: [{ tex: t`A = \frac12 \oint \left(x\,\frac{dy}{dt} - y\,\frac{dx}{dt}\right)dt`, say: 'Area is half the loop integral of x y prime minus y x prime.' }],
    predict: { question: 'What area does the formula give for the unit circle traced anticlockwise? And clockwise (x = cos t, y = −sin t)?', answer: 'π, and −π.' },
    code: [{ append: `function enclosedArea(fx, fy, t0, t1) {
  const sweep = t => fx(t) * derivative(fy, t) - fy(t) * derivative(fx, t)
  return simpson(sweep, t0, t1, 1000) / 2
}` }],
    explain: [
      { code: 'function enclosedArea(fx, fy, t0, t1) {', meaning: 'The area inside a closed curve traced once from t0 to t1 (positive if anticlockwise).' },
      { code: '  const sweep = t => fx(t) * derivative(fy, t) - fy(t) * derivative(fx, t)', meaning: 'Twice the rate at which the line from the origin to the point sweeps area: x y′ − y x′, the 2D cross product of position and velocity.' },
      { code: '  return simpson(sweep, t0, t1, 1000) / 2', meaning: 'Integrate around the loop and halve.' },
    ],
    tryIt: ['enclosedArea(Math.cos, Math.sin, 0, 2 * Math.PI)', 'enclosedArea(t => 3 * Math.cos(t), t => 2 * Math.sin(t), 0, 2 * Math.PI)', '6 * Math.PI', 'enclosedArea(Math.cos, t => -Math.sin(t), 0, 2 * Math.PI)', 'enclosedArea(t => 2 + Math.cos(t), t => 5 + Math.sin(t), 0, 2 * Math.PI)'],
    checks: [
      { call: 'enclosedArea(t => 3 * Math.cos(t), t => 2 * Math.sin(t), 0, 2 * Math.PI)', expect: 6 * Math.PI, tolerance: 1e-8, message: 'An ellipse with semi-axes 3 and 2 has area 6π.' },
      { call: 'enclosedArea(t => 2 + Math.cos(t), t => 5 + Math.sin(t), 0, 2 * Math.PI)', expect: Math.PI, tolerance: 1e-8, message: 'Moving the circle away from the origin must not change its area.' },
    ],
    quiz: [
      { q: 'Why doesn\'t the area change when the loop is far from the origin?', options: ['The thin triangles reaching across the gap are swept forward then back, and cancel', 'The formula ignores position', 'It does change', 'Simpson removes it'], answer: 0, why: 'Only the region inside the loop is swept a net once.' },
      { q: 'What does a negative result mean?', options: ['The loop was traced clockwise', 'An error', 'The curve is outside the screen', 'The area is imaginary'], answer: 0, why: 'Reverse the direction and the sign flips.' },
    ],
    proof: { title: 'Why the surveyor\'s formula counts only the inside', claim: 'For a simple closed curve traced once anticlockwise, $\\tfrac12\\oint (x y\' - y x\')dt$ is its area.', steps: ['Over a short time dt the point moves from P to P + v dt. The triangle from the origin O to these two points has signed area ½ (P × v) dt = ½(x y′ − y x′) dt; positive when it turns anticlockwise around O.', 'If O is inside the loop, the triangles fan around O once and tile the region exactly: their total is the area.', 'If O is outside, the rays from O cross the curve twice: once where the point moves anticlockwise (adding the triangle out to the far side) and once clockwise (subtracting the triangle out to the near side). What remains is exactly the region between, the inside.'] },
  },
  {
    id: 'gr-polar-slope', module: M, title: 'Slopes of polar curves', minutes: 12,
    objective: 'Find the slope of r = f(θ) by treating it as a parametric curve in θ.',
    why: { title: 'Polar is parametric in disguise', story: 'A polar curve r = f(θ) is the moving point (f(θ) cos θ, f(θ) sin θ), with the angle θ as the clock. So the parametric slope already handles it; we only need to build the two coordinate functions. Reusing a tool through a change of view is the whole trick.' },
    math: [
      'x(θ) = f(θ) cos θ and y(θ) = f(θ) sin θ, so by the product rule $\\dfrac{dy}{dx} = \\dfrac{f\'\\sin\\theta + f\\cos\\theta}{f\'\\cos\\theta - f\\sin\\theta}$.',
      'Cardioid r = 1 + cos θ at θ = π/2: f = 1, f′ = −1. The top is −1 · 1 + 0 = −1 and the bottom is 0 − 1 = −1: slope 1.',
      'Where the curve passes through the origin (f = 0), the slope is tan θ: the curve leaves the origin along the ray at angle θ.',
    ],
    predict: { question: 'What is the slope of the circle r = 2 (constant) at θ = π/4?', answer: 'f′ = 0, so dy/dx = cos θ/(−sin θ) = −1: the circle\'s tangent is perpendicular to the radius.' },
    code: [{ append: `function polarSlope(r, theta) {
  return parametricSlope(t => r(t) * Math.cos(t), t => r(t) * Math.sin(t), theta)
}` }],
    explain: [
      { code: 'function polarSlope(r, theta) {', meaning: 'The slope dy/dx of the polar curve r(θ) at the angle theta.' },
      { code: '  return parametricSlope(t => r(t) * Math.cos(t), t => r(t) * Math.sin(t), theta)', meaning: 'Build x(θ) = r cos θ and y(θ) = r sin θ, exactly as plotPolar does, and ask for the parametric slope.' },
    ],
    tryIt: ['polarSlope(t => 1 + Math.cos(t), Math.PI / 2)', 'polarSlope(t => 2, Math.PI / 4)', 'polarSlope(t => Math.cos(2 * t), Math.PI / 4)', 'Math.tan(Math.PI / 4)'],
    checks: [
      { call: 'polarSlope(t => 1 + Math.cos(t), Math.PI / 2)', expect: 1, tolerance: 1e-7, message: 'The cardioid at θ = π/2 has slope 1.' },
      { call: 'polarSlope(t => 2, Math.PI / 3)', expect: -1 / Math.tan(Math.PI / 3), tolerance: 1e-7, message: 'A circle\'s tangent is perpendicular to the radius: slope −cot θ.' },
    ],
    quiz: [
      { q: 'At what slope does the rose r = cos 2θ pass through the origin at θ = π/4?', options: ['tan(π/4) = 1: along the ray at 45°', '0', '−1', 'It does not pass through the origin'], answer: 0, why: 'When r = 0 the curve leaves along the ray at angle θ.' },
      { q: 'Why don\'t we need a new derivative formula for polar curves?', options: ['A polar curve is a parametric curve with θ as the parameter', 'Polar curves have no slope', 'derivative works in polar', 'We do'], answer: 0, why: 'Change of view, same tool.' },
    ],
  },
  {
    id: 'gr-polar-area', module: M, title: 'Areas in polar: thin pie slices', minutes: 12,
    objective: 'Find the area swept by r = f(θ) by adding thin sectors.',
    why: { title: 'Slices of pie, not strips', story: 'In polar coordinates the natural thin piece is a pie slice from the origin, not a vertical strip. A sector of radius r and angle dθ has area ½ r² dθ (a full circle is ½ r² · 2π). Kepler\'s second law says a planet sweeps equal such areas in equal times.' },
    math: [
      '$A = \\tfrac12 \\int_\\alpha^\\beta f(\\theta)^2\\,d\\theta$.',
      'Cardioid r = 1 + cos θ: $\\tfrac12\\int_0^{2\\pi} (1 + 2\\cos\\theta + \\cos^2\\theta)\\,d\\theta = \\tfrac12(2\\pi + 0 + \\pi) = \\tfrac{3\\pi}{2}$.',
      'This is the surveyor\'s formula again: with x = r cos θ, y = r sin θ, x y′ − y x′ simplifies to r².',
      'Careful with roses: r = cos 2θ has four petals over [0, 2π]. Squaring makes the negative-r petals count positively too.',
    ],
    notation: [{ tex: t`A = \frac12 \int_\alpha^\beta r(\theta)^2\,d\theta`, say: 'Polar area is half the integral of r squared.' }],
    predict: { question: 'What is the area of one petal of r = cos 2θ, from θ = −π/4 to π/4?', answer: '½∫ cos² 2θ dθ over an interval of length π/2: ½ · π/4 = π/8.' },
    code: [{ append: `function polarArea(r, a, b) {
  return simpson(t => r(t) ** 2, a, b, 1000) / 2
}` }],
    explain: [
      { code: 'function polarArea(r, a, b) {', meaning: 'The area swept by the polar curve r(θ) as θ goes from a to b.' },
      { code: '  return simpson(t => r(t) ** 2, a, b, 1000) / 2', meaning: 'Add sectors of area ½ r² dθ.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotPolar(ctx, view, t => 3 * (1 + Math.cos(t)), 0, 2 * Math.PI, colors.curves[0])
ctx.strokeStyle = colors.curves[1]
for (let k = 0; k < 24; k = k + 1) {
  const p = polarPoint(3 * (1 + Math.cos(k * Math.PI / 12)), k * Math.PI / 12)
  ctx.beginPath()
  ctx.moveTo(toScreenX(0, view), toScreenY(0, view))
  ctx.lineTo(toScreenX(p[0], view), toScreenY(p[1], view))
  ctx.stroke()
}`,
    tryIt: ['polarArea(t => 1 + Math.cos(t), 0, 2 * Math.PI)', '3 * Math.PI / 2', 'polarArea(t => Math.cos(2 * t), -Math.PI / 4, Math.PI / 4)', 'polarArea(t => Math.cos(2 * t), 0, 2 * Math.PI)', 'polarArea(t => t, 0, 2 * Math.PI)'],
    checks: [
      { call: 'polarArea(t => 1 + Math.cos(t), 0, 2 * Math.PI)', expect: 3 * Math.PI / 2, tolerance: 1e-9, message: 'The cardioid encloses 3π/2.' },
      { call: 'polarArea(t => Math.cos(2 * t), -Math.PI / 4, Math.PI / 4)', expect: Math.PI / 8, tolerance: 1e-9, message: 'One petal of the four-petal rose: π/8.' },
    ],
    quiz: [
      { q: 'Why ½ r² dθ, not r dθ?', options: ['A thin sector is nearly a triangle with height r and base r dθ', 'Because of the chain rule', 'It is r dθ', 'To make it positive'], answer: 0, why: 'Triangle area: ½ · base · height = ½ · r dθ · r.' },
      { q: 'What does polarArea(t => t, 0, 2 * Math.PI) measure?', options: ['The area swept by one turn of the spiral r = θ: 4π³/3', 'The length of the spiral', 'π', 'Nothing'], answer: 0, why: '½∫ from 0 to 2π of θ² dθ = (2π)³/6.' },
    ],
  },
  {
    id: 'gr-polar-length', module: M, title: 'Lengths in polar', minutes: 10,
    objective: 'Find the length of a polar curve from r and dr/dθ.',
    why: { title: 'Two directions of motion', story: 'As θ turns, the polar point moves in two ways at once: outward at rate r′ (along the ray) and around at rate r (along the circle). The two directions are at right angles, so Pythagoras gives the speed. Jacob Bernoulli measured his beloved logarithmic spiral this way.' },
    math: [
      'Speed along the curve: $\\sqrt{r^2 + r\'^2}$, which is the parametric speed √(x′² + y′²) after the cos² + sin² = 1 simplification.',
      '$L = \\int_\\alpha^\\beta \\sqrt{r(\\theta)^2 + r\'(\\theta)^2}\\,d\\theta$.',
      'Cardioid r = 1 + cos θ: r² + r′² = 2 + 2cos θ = 4cos²(θ/2), so $L = \\int_0^{2\\pi} 2|\\cos(\\theta/2)|\\,d\\theta = 8$.',
    ],
    notation: [{ tex: t`L = \int_\alpha^\beta \sqrt{r^2 + \left(\frac{dr}{d\theta}\right)^2}\,d\theta`, say: 'Polar length is the integral of the square root of r squared plus r prime squared.' }],
    predict: { question: 'Length of the circle r = 3?', answer: 'r′ = 0, so L = ∫ from 0 to 2π of 3 dθ = 6π.' },
    code: [{ append: `function polarLength(r, a, b) {
  return simpson(t => Math.sqrt(r(t) ** 2 + derivative(r, t) ** 2), a, b, 1000)
}` }],
    explain: [
      { code: 'function polarLength(r, a, b) {', meaning: 'The length of the polar curve r(θ) for θ from a to b.' },
      { code: '  return simpson(t => Math.sqrt(r(t) ** 2 + derivative(r, t) ** 2), a, b, 1000)', meaning: 'Integrate the speed √(r² + r′²): around at rate r, outward at rate r′.' },
    ],
    tryIt: ['polarLength(t => 3, 0, 2 * Math.PI)', 'polarLength(t => 1 + Math.cos(t), 0, 2 * Math.PI)', 'parametricLength(t => (1 + Math.cos(t)) * Math.cos(t), t => (1 + Math.cos(t)) * Math.sin(t), 0, 2 * Math.PI)', 'polarLength(t => Math.exp(0.1 * t), 0, 4 * Math.PI)'],
    checks: [
      { call: 'polarLength(t => 1 + Math.cos(t), 0, 2 * Math.PI)', expect: 8, tolerance: 1e-6, message: 'The cardioid is 8 long.' },
      { call: 'polarLength(t => 3, 0, 2 * Math.PI)', expect: 6 * Math.PI, tolerance: 1e-8, message: 'A circle of radius 3: 6π.' },
    ],
    quiz: [
      { q: 'Why is the speed √(r² + r′²)?', options: ['The motion around (rate r) and outward (rate r′) are at right angles', 'Because r is a radius', 'It is the chain rule', 'It isn\'t; it is r + r′'], answer: 0, why: 'Perpendicular components combine by Pythagoras.' },
      { q: 'polarLength and parametricLength give the same cardioid length. Why?', options: ['They measure the same path; the polar formula is the parametric one simplified', 'By coincidence', 'They don\'t', 'Because the cardioid is symmetric'], answer: 0, why: 'x′² + y′² = r² + r′² for x = r cos θ, y = r sin θ.' },
    ],
    explainBack: { prompt: 'Explain how the lab finds the area and length of the cardioid r = 1 + cos θ, and how both reuse tools you built for parametric curves and for y = f(x).', model: 'A polar curve is a parametric curve with θ as the clock: x = r cos θ, y = r sin θ. For area, the thin piece is a sector of area ½ r² dθ, so polarArea integrates r² with Simpson and halves it: ½∫ from 0 to 2π of(1 + cos θ)² = 3π/2. That is the surveyor\'s formula ½∮(x y′ − y x′), which enclosedArea uses for any loop, simplified because x y′ − y x′ = r². For length, the point moves outward at rate r′ and around at rate r, at right angles, so its speed is √(r² + r′²); polarLength integrates that with derivative for r′ and gets 8. parametricLength, integrating √(x′² + y′²), gives the same answer. Slopes use parametricSlope, y′/x′, from the chain rule. Everything rests on derivative (centred difference) and simpson from earlier modules.' },
  },
]
