// Module 11: Curves beyond y = f(x). Parametric curves (a moving point), polar curves (angle and
// distance), and implicit curves F(x, y) = 0 drawn by marching squares.
const t = String.raw
const M = 'Curves beyond y = f(x)'

const ops = filter => `record(ctx => ${filter}).filter(op => op[0] === "moveTo" || op[0] === "lineTo")`

export const curves = [
  {
    id: 'gr-param-sample', module: M, title: 'A point that moves: parametric curves', minutes: 12,
    objective: 'Describe a curve by where a moving point is at each time t, and sample those positions.',
    why: { title: 'Circles are not functions', story: 'A circle fails the vertical line test: above x = 0 there are two points. So no y = f(x) can draw it. But a point running round the circle is easy to describe: at time t it is at (cos t, sin t). Describe the motion, and any curve becomes possible: loops, spirals, the path of a planet.' },
    math: [
      'A **parametric curve** gives x and y separately as functions of a **parameter** t: $x = x(t)$, $y = y(t)$. As t runs from $t_0$ to $t_1$, the point $(x(t), y(t))$ traces the curve.',
      'The unit circle is $x = \\cos t$, $y = \\sin t$ for t from 0 to 2π: the definition of sine and cosine from Module 3. A circle of radius r centred at (a, b) is $x = a + r\\cos t$, $y = b + r\\sin t$.',
      'Sampling works as before, but evenly in t rather than in x.',
    ],
    notation: [{ tex: t`\big(x(t),\, y(t)\big), \quad t_0 \le t \le t_1`, say: 'A parametric curve.' }],
    widget: 'parametric',
    predict: { question: 'Where is the point (cos t, sin t) at t = π/2, and at t = π?', answer: '(0, 1) at the top, then (−1, 0) on the left. It runs anticlockwise.' },
    recall: [{"q":"What is the chain rule, in words?","a":"The derivative of an outside function of an inside function is the outside's derivative, at the inside, times the inside's derivative. Rates multiply."},{"q":"Why does simplify work bottom-up?","a":"So the branches are already simplified when a node looks at them: 0 + (x × 0) needs the inside folded to 0 first."},{"q":"From module 9: what does Simpson's rule do to an odd number of strips?","a":"Rounds it up to the next even number, because it fits parabolas over pairs of strips."},{"q":"From module 5: what do toWorldX and toScreenX have to do with each other?","a":"Each undoes the other: one maps x to a pixel column, the other a pixel column back to x."}],
    project: {"title":"curves.js","text":"Curves that are not graphs of y = f(x) go in **curves.js**: parametric, polar and implicit curves. They reuse the screen maps from plot.js, so curves.js imports them."},
    code: [{ append: `function sampleParametric(fx, fy, t0, t1, count) {
  const points = []
  for (let i = 0; i <= count; i = i + 1) {
    const t = t0 + (t1 - t0) * i / count
    points.push([fx(t), fy(t)])
  }
  return points
}` }],
    explain: [
      { code: 'function sampleParametric(fx, fy, t0, t1, count) {', meaning: 'Sample a curve given as two functions of time, x = fx(t) and y = fy(t), from t0 to t1.' },
      { code: 'const points = []', meaning: 'The [x, y] points along the curve.' },
      { code: 'for (let i = 0; i <= count; i = i + 1) {', meaning: 'count + 1 evenly spaced times, including both ends.' },
      { code: '    const t = t0 + (t1 - t0) * i / count', meaning: 'Evenly spaced times from t0 to t1: count gaps, count + 1 samples.' },
      { code: '    points.push([fx(t), fy(t)])', meaning: 'Where the point is at time t. Note: t is not stored; only the position.' },
      { code: 'return points', meaning: 'The points in time order: the order the pen should visit them.' },
    ],
    picture: `drawGraph(ctx, view, [])
for (const [x, y] of sampleParametric(t => 4 * Math.cos(t), t => 4 * Math.sin(t), 0, 2 * Math.PI, 24)) {
  dot(ctx, toScreenX(x, view), toScreenY(y, view), colors.curves[0])
}`,
    tryIt: ['sampleParametric(Math.cos, Math.sin, 0, 2 * Math.PI, 4)', 'sampleParametric(t => t, t => t * t, -1, 1, 4)'],
    checks: [
      { call: 'sampleParametric(t => t, t => 2 * t, 0, 1, 2)', expect: [[0, 0], [0.5, 1], [1, 2]], message: 'Two gaps from t = 0 to 1 give t = 0, 0.5, 1 and the points (t, 2t).' },
      { call: 'sampleParametric(Math.cos, Math.sin, 0, Math.PI, 2)', expect: [[1, 0], [Math.cos(Math.PI / 2), 1], [-1, Math.sin(Math.PI)]], message: 'Half the unit circle: (1, 0), (0, 1), (−1, 0).' },
    ],
    quiz: [
      { q: 'Why can\'t y = f(x) draw a whole circle?', options: ['Some x have two points on the circle', 'Circles have no equation', 'Because of π', 'It can'], answer: 0, why: 'A function gives one y for each x.' },
      { q: 'x = 3cos t, y = 3sin t traces…', options: ['A circle of radius 3', 'A circle of radius 9', 'A line', 'An ellipse 3 wide and 1 tall'], answer: 0, why: 'x² + y² = 9(cos²t + sin²t) = 9.' },
    ],
  },
  {
    id: 'gr-draw-path', module: M, title: 'Drawing any path', minutes: 10,
    objective: 'Draw a list of points as one connected path, lifting the pen at missing points.',
    why: { title: 'One drawing routine for every curve', story: 'plotFunction joins samples that come in order of x. A parametric curve comes in order of t, and it can double back, cross itself or go round. All it needs is a routine that joins points in the order given, the same pen-up trick from Module 5 included.' },
    math: [
      'The points are already in order along the curve, so joining each to the next draws it. If a point is missing (not finite), lift the pen and start again at the next good point.',
    ],
    predict: { question: 'Drawing [[0,0], [1,1], [NaN,0], [2,2], [3,3]]: how many moveTo and lineTo calls?', answer: 'moveTo (0,0), lineTo (1,1); the NaN lifts the pen; moveTo (2,2), lineTo (3,3). Two of each.' },
    code: [{ append: `function drawPath(ctx, view, points, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.beginPath()
  let penDown = false
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      penDown = false
      continue
    }
    const px = toScreenX(x, view)
    const py = toScreenY(y, view)
    if (penDown) ctx.lineTo(px, py)
    else ctx.moveTo(px, py)
    penDown = true
  }
  ctx.stroke()
}` }],
    explain: [
      { code: 'function drawPath(ctx, view, points, color) {', meaning: 'Join a list of points with straight lines, lifting the pen at gaps. plotFunction did this for one y per x; this works for any order of points.' },
      { code: 'ctx.strokeStyle = color', meaning: 'The path\'s colour.' },
      { code: 'ctx.lineWidth = 2.5', meaning: 'Curve thickness, as for graphs.' },
      { code: 'ctx.beginPath()', meaning: 'One path for the whole curve.' },
      { code: 'let penDown = false', meaning: 'The pen starts lifted: the first point is a move, not a line.' },
      { code: 'penDown = false', meaning: 'A point that is not a real number breaks the path: lift the pen.' },
      { code: 'for (const [x, y] of points) {', meaning: 'Visit the points in order.' },
      { code: '    if (!Number.isFinite(x) || !Number.isFinite(y)) {', meaning: 'Either coordinate missing: lift the pen. (In plotFunction x was always fine; here both can fail.)' },
      { code: 'continue', meaning: 'Skip to the next point.' },
      { code: 'const px = toScreenX(x, view)', meaning: 'The point\'s pixel column…' },
      { code: 'const py = toScreenY(y, view)', meaning: '…and row.' },
      { code: '    if (penDown) ctx.lineTo(px, py)', meaning: 'Join to the previous point...' },
      { code: '    else ctx.moveTo(px, py)', meaning: '...or, after a gap or at the start, just move there.' },
      { code: 'penDown = true', meaning: 'After a real point the pen is down.' },
      { code: 'ctx.stroke()', meaning: 'Draw the whole path at once.' },
    ],
    picture: `drawGraph(ctx, view, [])
drawPath(ctx, view, sampleParametric(t => 4 * Math.cos(t), t => 4 * Math.sin(t), 0, 2 * Math.PI, 24), colors.curves[0])
drawPath(ctx, view, sampleParametric(t => 4 * Math.cos(t), t => 4 * Math.sin(t), 0, 2 * Math.PI, 6), colors.curves[1])`,
    tryIt: ['drawPath(ctx, view, [[-8, -4], [0, 5], [8, -4], [-8, -4]], colors.curves[2])', 'drawPath(ctx, view, sampleParametric(t => t * Math.cos(t), t => t * Math.sin(t), 0, 6 * Math.PI, 400).map(([x, y]) => [x / 3, y / 3]), colors.curves[3])'],
    checks: [
      { call: `${ops('drawPath(ctx, view, [[0, 0], [1, 1], [NaN, 0], [2, 2], [3, 3]], "red")')}.map(op => op.slice(0, 3))`, expect: [['moveTo', 320, 200], ['lineTo', 352, 168], ['moveTo', 384, 136], ['lineTo', 416, 104]], message: 'Join points in order, and lift the pen at the NaN.' },
      { call: 'record(ctx => drawPath(ctx, view, [[0, 0], [1, 1]], "red")).some(op => op[0] === "stroke")', expect: true, message: 'Finish with ctx.stroke() so the path is drawn.' },
    ],
    quiz: [
      { q: 'With only 6 samples round a circle, what do you see?', options: ['A hexagon', 'A circle', 'Six dots', 'Nothing'], answer: 0, why: 'Six straight sides: sampling again decides how smooth the curve looks.' },
    ],
  },
  {
    id: 'gr-parametric', module: M, title: 'Plotting parametric curves', minutes: 12,
    objective: 'Plot x(t), y(t) in one call, and meet ellipses, Lissajous figures and spirals.',
    why: { title: 'Patterns from two waves', story: 'Feed two sine waves with different speeds into x and y and you get Lissajous figures, the shapes once drawn by oscilloscopes to compare two signals. A spiral is a circle whose radius grows with t. Every one is two functions of t.' },
    math: [
      'An **ellipse**: $x = a\\cos t$, $y = b\\sin t$: a circle stretched by a across and b up.',
      'A **Lissajous figure**: $x = \\sin(at)$, $y = \\sin(bt)$. With a = 3, b = 2 the curve closes up after t = 2π, because both waves complete whole cycles.',
      'A **spiral**: $x = t\\cos t$, $y = t\\sin t$: the angle is t and so is the distance from the middle.',
      '1000 samples is plenty for smooth curves on a 640-pixel canvas.',
    ],
    notation: [{ tex: t`x = \sin 3t,\ y = \sin 2t \qquad x = t\cos t,\ y = t\sin t`, say: 'A Lissajous figure and a spiral.' }],
    predict: { question: 'What does x = 5cos t, y = 2sin t look like?', answer: 'An ellipse 10 wide and 4 tall, centred at the origin.' },
    code: [{ append: `function plotParametric(ctx, view, fx, fy, t0, t1, color) {
  drawPath(ctx, view, sampleParametric(fx, fy, t0, t1, 1000), color)
}` }],
    explain: [
      { code: 'function plotParametric(ctx, view, fx, fy, t0, t1, color) {', meaning: 'Sample the curve with 1000 points and draw it: enough for smooth circles and spirals at this size.' },
      { code: '  drawPath(ctx, view, sampleParametric(fx, fy, t0, t1, 1000), color)', meaning: 'Sample the motion, then draw the path: two pieces you have, joined.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotParametric(ctx, view, t => 5 * Math.cos(t), t => 2 * Math.sin(t), 0, 2 * Math.PI, colors.curves[0])
plotParametric(ctx, view, t => 4 * Math.sin(3 * t), t => 4 * Math.sin(2 * t), 0, 2 * Math.PI, colors.curves[1])
plotParametric(ctx, view, t => t * Math.cos(t) / 3, t => t * Math.sin(t) / 3, 0, 6 * Math.PI, colors.curves[2])`,
    tryIt: ['plotParametric(ctx, view, makeFunction("6sin(5t)", "t"), makeFunction("5sin(4t)", "t"), 0, 2 * Math.PI, colors.curves[3])', 'plotParametric(ctx, view, makeFunction("t - sin(t)", "t"), makeFunction("1 - cos(t)", "t"), -10, 10, colors.curves[4])'],
    checks: [
      { call: `${ops('plotParametric(ctx, view, t => t, t => 0, 0, 1, "red")')}.length`, expect: 1001, message: 'Sample 1000 gaps: one moveTo and 1000 lineTo.' },
      { call: `${ops('plotParametric(ctx, view, Math.cos, Math.sin, 0, 2 * Math.PI, "red")')}[0].slice(0, 3)`, expect: ['moveTo', 352, 200], message: 'The unit circle starts at (1, 0): pixel (352, 200).' },
    ],
    quiz: [
      { q: 'x = t − sin t, y = 1 − cos t is the path of a point on a rolling wheel. What is it called?', options: ['A cycloid', 'A parabola', 'An ellipse', 'A spiral'], answer: 0, why: 'Try it: arches touching the axis every 2π.' },
    ],
  },
  {
    id: 'gr-polar-coords', module: M, title: 'Polar coordinates: angle and distance', minutes: 12,
    objective: 'Locate points by a distance from the origin and an angle, and convert to x and y.',
    why: { title: 'How radar sees', story: 'A radar screen, a lighthouse, a ship\'s navigator: they all say "so far away, in that direction". That is polar coordinates, (r, θ). Converting to (x, y) is the unit circle again, stretched by r.' },
    math: [
      'A point with **polar coordinates** (r, θ) is at distance r from the origin, at angle θ measured anticlockwise from the positive x-axis.',
      'To convert: $x = r\\cos\\theta$, $y = r\\sin\\theta$. Going back: $r = \\sqrt{x^2 + y^2}$ (Pythagoras) and θ is the angle, given by Math.atan2(y, x).',
      'A negative r points the opposite way: (−2, 0) is the same point as (2, π).',
    ],
    notation: [{ tex: t`x = r\cos\theta \qquad y = r\sin\theta \qquad r = \sqrt{x^2 + y^2}`, say: 'Polar to Cartesian and back.' }],
    widget: 'polar-point',
    predict: { question: 'Where is (r, θ) = (2, π/2)? And (√2, π/4)?', answer: '(0, 2), straight up. (1, 1): distance √2 at 45°.' },
    proof: {"title":"Why x = r cos θ and y = r sin θ","claim":"The point at distance r from the origin, at angle θ from the positive x-axis, is (r cos θ, r sin θ).","steps":["On the unit circle (r = 1), the point at angle θ is (cos θ, sin θ): that is the definition of cos and sin.","The point at distance r on the same ray is r times as far along it, so each coordinate is r times as big: similar triangles.","Going back: r = √(x² + y²) by Pythagoras, and θ is the angle of the ray. A negative r points the other way along the ray, which is why some rose curves draw their petals twice."]},
    code: [{ append: `function polarPoint(r, theta) {
  return [r * Math.cos(theta), r * Math.sin(theta)]
}` }],
    explain: [
      { code: 'function polarPoint(r, theta) {', meaning: 'Turn a distance r and an angle theta into an ordinary (x, y) point: x = r cos θ, y = r sin θ.' },
      { code: '  return [r * Math.cos(theta), r * Math.sin(theta)]', meaning: 'Go to angle θ on the unit circle, then stretch by r.' },
    ],
    tryIt: ['polarPoint(2, Math.PI / 2)', 'polarPoint(Math.SQRT2, Math.PI / 4)', 'polarPoint(-2, 0)', 'Math.atan2(1, 1) * 4'],
    checks: [
      { call: 'polarPoint(2, Math.PI / 2)', expect: [2 * Math.cos(Math.PI / 2), 2], message: '(2, π/2) is the point (0, 2).' },
      { call: 'polarPoint(Math.SQRT2, Math.PI / 4)', expect: [1, 1], tolerance: 1e-12, message: '(√2, π/4) is the point (1, 1).' },
      { call: 'polarPoint(-3, 0)', expect: [-3, -0], message: 'A negative r points the opposite way.' },
    ],
    quiz: [
      { q: 'What are the polar coordinates of (0, −5)?', options: ['(5, 3π/2)', '(−5, 0)', '(5, π)', '(5, −π)'], answer: 0, why: 'Distance 5, straight down: 270°, which is 3π/2.' },
    ],
  },
  {
    id: 'gr-polar', module: M, title: 'Polar curves: roses and cardioids', minutes: 12,
    objective: 'Plot r = f(θ) by turning it into a parametric curve with θ as the parameter.',
    why: { title: 'Flowers from one formula', story: 'r = 3cos(2θ) is a four-petal rose. r = 2(1 + cos θ) is a heart-shaped cardioid, the shape of light reflected inside a coffee cup. In y = f(x) form these would be awful; in polar form they are one line each.' },
    math: [
      'A **polar curve** r = f(θ) sets the distance from the origin for each angle. To draw it, use θ as the parameter: $x = f(\\theta)\\cos\\theta$, $y = f(\\theta)\\sin\\theta$.',
      'Then plotParametric does the rest. Most closed polar curves need θ from 0 to 2π.',
      '**Roses**: $r = a\\cos(k\\theta)$ has k petals when k is odd and 2k when k is even.',
    ],
    notation: [{ tex: t`r = f(\theta) \;\Longrightarrow\; \big(f(\theta)\cos\theta,\; f(\theta)\sin\theta\big)`, say: 'A polar curve as a parametric one.' }],
    predict: { question: 'r = 3 for every θ: what curve? And r = θ?', answer: 'A circle of radius 3. A spiral whose distance grows with the angle (the spiral of Archimedes).' },
    code: [{ append: `function plotPolar(ctx, view, r, t0, t1, color) {
  plotParametric(ctx, view, t => r(t) * Math.cos(t), t => r(t) * Math.sin(t), t0, t1, color)
}` }],
    explain: [
      { code: 'function plotPolar(ctx, view, r, t0, t1, color) {', meaning: 'A polar curve r = f(θ) is a parametric curve in disguise: x(θ) = r(θ) cos θ and y(θ) = r(θ) sin θ.' },
      { code: '  plotParametric(ctx, view, t => r(t) * Math.cos(t), t => r(t) * Math.sin(t), t0, t1, color)', meaning: 'Build x(θ) and y(θ) from r(θ) with polar-to-Cartesian, and hand them to plotParametric.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotPolar(ctx, view, makeFunction("5cos(2t)", "t"), 0, 2 * Math.PI, colors.curves[0])
plotPolar(ctx, view, makeFunction("2(1 + cos(t))", "t"), 0, 2 * Math.PI, colors.curves[1])`,
    tryIt: ['plotPolar(ctx, view, makeFunction("5sin(3t)", "t"), 0, 2 * Math.PI, colors.curves[2])', 'plotPolar(ctx, view, makeFunction("t/3", "t"), 0, 8 * Math.PI, colors.curves[3])', 'plotPolar(ctx, view, makeFunction("3", "t"), 0, 2 * Math.PI, colors.curves[4])'],
    checks: [
      { call: `${ops('plotPolar(ctx, view, t => 2, 0, 2 * Math.PI, "red")')}[0].slice(0, 3)`, expect: ['moveTo', 384, 200], message: 'The circle r = 2 starts at θ = 0, the point (2, 0): pixel (384, 200).' },
      { call: `${ops('plotPolar(ctx, view, t => 2, 0, 2 * Math.PI, "red")')}.every(op => Math.abs(Math.hypot(op[1] - 320, op[2] - 200) - 64) < 1e-9)`, expect: true, message: 'Every point of r = 2 should be 64 pixels from the origin.' },
    ],
    quiz: [
      { q: 'How many petals has r = cos(3θ)?', options: ['3', '6', '1', '9'], answer: 0, why: 'k = 3 is odd: 3 petals (each traced twice from 0 to 2π).' },
    ],
  },
  {
    id: 'gr-two-variables', module: M, title: 'Functions of two variables', minutes: 12,
    objective: 'Make functions of x and y from text, and read the sign of F(x, y) over the plane.',
    why: { title: 'Curves hidden in equations', story: 'x² + y² = 16 is a circle, but it says nothing about motion and solves for neither x nor y neatly. Think of it differently: F(x, y) = x² + y² − 16 is a number for every point of the plane. The curve is where that number is exactly 0. This idea, a value at every point, is also the doorway to 3D surfaces.' },
    math: [
      'A **function of two variables** F(x, y) gives one number for each point of the plane.',
      'An equation like x² + y² = 16 becomes F(x, y) = x² + y² − 16 = 0. F is negative inside the circle, positive outside, and 0 exactly on it. The curve is the **boundary between the signs**.',
      'The widget colours each grid point by the sign of F. The curve has to pass between neighbouring dots of different colours: the intermediate value theorem again, now in two dimensions.',
    ],
    notation: [{ tex: t`F(x, y) = x^2 + y^2 - 16 \qquad \{(x, y) : F(x, y) = 0\}`, say: 'A function of two variables, and its zero set: the curve.' }],
    widget: 'sign-grid',
    predict: { question: 'Is F = x² + y² − 16 positive or negative at (1, 2)? At (4, 4)?', answer: '1 + 4 − 16 = −11, negative: inside. 32 − 16 = 16, positive: outside.' },
    code: [{ append: `function makeFunction2(text, a, b, memory) {
  const tree = parse(tokenize(text))
  return function (x, y) {
    const scope = Object.assign({}, memory)
    scope[a] = x
    scope[b] = y
    return evaluate(tree, scope)
  }
}` }],
    explain: [
      { code: 'function makeFunction2(text, a, b, memory) {', meaning: 'Like makeFunction, but with two variable names, usually "x" and "y".' },
      { code: 'const tree = parse(tokenize(text))', meaning: 'Parse once, as makeFunction does.' },
      { code: 'return function (x, y) {', meaning: 'This time the function takes two numbers.' },
      { code: 'const scope = Object.assign({}, memory)', meaning: 'A fresh scope each call, starting from the stored definitions.' },
      { code: 'scope[a] = x', meaning: 'The first variable gets the first number.' },
      { code: '    scope[b] = y', meaning: 'Both variables go into the scope before evaluating the tree.' },
      { code: 'return evaluate(tree, scope)', meaning: 'Evaluate the one tree with both values in place.' },
    ],
    picture: `drawGraph(ctx, view, [])
const F = makeFunction2("x^2 + y^2 - 16", "x", "y")
for (let x = -9; x <= 9; x = x + 1) {
  for (let y = -6; y <= 6; y = y + 1) {
    dot(ctx, toScreenX(x, view), toScreenY(y, view), F(x, y) < 0 ? colors.curves[0] : colors.curves[1])
  }
}`,
    tryIt: ['makeFunction2("x^2 + y^2 - 16", "x", "y")(1, 2)', 'makeFunction2("x^2 + y^2 - 16", "x", "y")(4, 4)', 'makeFunction2("a x + y", "x", "y", { a: 10 })(1, 2)'],
    checks: [
      { call: 'makeFunction2("x^2 + y^2", "x", "y")(3, 4)', expect: 25, message: 'x² + y² at (3, 4) is 25.' },
      { call: 'makeFunction2("x - y", "x", "y")(5, 2)', expect: 3, message: 'The first argument is x, the second y.' },
      { call: 'makeFunction2("a*x + y", "x", "y", { a: 2 })(1, 1)', expect: 3, message: 'Names from memory work too.' },
    ],
    quiz: [
      { q: 'F(2, 1) = −3 and F(3, 1) = 5. What can you say?', options: ['The curve F = 0 crosses between them', 'F has a maximum there', 'Nothing', 'F(2.5, 1) = 1'], answer: 0, why: 'A sign change along a segment means a crossing, if F is continuous.' },
    ],
  },
  {
    id: 'gr-edge-crossing', module: M, title: 'Where along the edge?', minutes: 10,
    objective: 'Estimate where the curve crosses between two grid points by assuming F changes in a straight line.',
    why: { title: 'Better than the midpoint', story: 'If F is −1 at one dot and +3 at the next, the zero is not halfway: it is much nearer the −1 end. Pretending F changes in a straight line between the two dots gives a far better guess, and costs one division.' },
    math: [
      'Between p (value $f_p$) and q (value $f_q$), suppose F changes in a straight line. It reaches 0 a fraction $t = \\frac{f_p}{f_p - f_q}$ of the way from p to q. This is **linear interpolation**.',
      'Check: $f_p = -1$, $f_q = 3$ gives t = −1/−4 = ¼: a quarter of the way, nearer p, as expected.',
      'The point itself is p + t(q − p), one coordinate at a time.',
    ],
    notation: [{ tex: t`t = \frac{f_p}{f_p - f_q} \qquad \text{crossing} = p + t\,(q - p)`, say: 'Linear interpolation to the zero.' }],
    predict: { question: 'p = (0, 0) with value 2, q = (10, 0) with value −3. Where is the crossing?', answer: 't = 2/5: the point (4, 0).' },
    proof: {"title":"Where a straight line crosses zero","claim":"If F changes in a straight line from fp at p to fq at q, it is zero at fraction $t = \\dfrac{fp}{fp - fq}$ of the way.","steps":["Along the edge, F is $fp + t(fq - fp)$ for t from 0 to 1.","Set it to 0: $t = \\dfrac{-fp}{fq - fp} = \\dfrac{fp}{fp - fq}$.","If fp and fq have opposite signs, the bottom is bigger than the top in size and has the same sign, so 0 < t < 1: the crossing really is on the edge. This guess is called linear interpolation."]},
    code: [{ append: `function crossing(p, q, fp, fq) {
  const t = fp / (fp - fq)
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]
}` }],
    explain: [
      { code: 'function crossing(p, q, fp, fq) {', meaning: 'Where along the edge from p to q does F cross zero, if F is fp at p and fq at q? Assume F changes in a straight line between them.' },
      { code: '  const t = fp / (fp - fq)', meaning: 'How far along the edge F reaches 0, if it changes in a straight line. Only call this when the signs differ, so fp − fq is never 0.' },
      { code: '  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]', meaning: 'Move that fraction of the way from p to q, in x and in y.' },
    ],
    tryIt: ['crossing([0, 0], [10, 0], 2, -3)', 'crossing([0, 0], [0, 8], -1, 3)', 'crossing([3, 4], [5, 4], 1, -1)'],
    checks: [
      { call: 'crossing([0, 0], [10, 0], 2, -3)', expect: [4, 0], message: 'Values 2 and −3 put the zero 2/5 of the way: (4, 0).' },
      { call: 'crossing([0, 0], [0, 8], -1, 3)', expect: [0, 2], message: 'Values −1 and 3: a quarter of the way up, (0, 2).' },
      { call: 'crossing([3, 4], [5, 4], 1, -1)', expect: [4, 4], message: 'Equal and opposite values: exactly halfway.' },
    ],
    quiz: [
      { q: 'Values 0.1 and −9.9 at the two ends. Where is the zero?', options: ['Very close to the first end (1% of the way)', 'Halfway', 'Near the second end', 'Not between them'], answer: 0, why: 't = 0.1 / 10 = 0.01.' },
    ],
  },
  {
    id: 'gr-cell', module: M, title: 'Marching squares: one cell', minutes: 14,
    objective: 'For one square of the grid, find where the curve enters and leaves, and join them.',
    why: { title: 'The trick behind contour maps', story: 'Marching squares (1987, from a method for medical scans) draws any curve F = 0 by looking at one small square at a time. Check its four corners. Where an edge has a sign change, the curve crosses that edge. Join the crossings with a straight line, and move on to the next square.' },
    math: [
      'A square has four corners and four edges. The curve crosses an edge exactly when its two corners have opposite signs. A corner where F is exactly 0 sits on the curve; counting it with the positives keeps the test simple and leaves no gaps.',
      'A curve that goes into a square must come out, so the crossings come in **pairs**: 0, 2 or 4 of them. Two crossings make one segment. Four (opposite corners matching, a **saddle**) make two segments; pairing them in order round the square is a fair guess.',
      'Here the square is in pixels, from (px, py) with side size; F is evaluated at each corner after converting it to world coordinates.',
    ],
    widget: 'marching-cell',
    predict: { question: 'Corners (going round) have signs +, +, −, −. How many edges have crossings, and which?', answer: 'Two: the edge from the 2nd to the 3rd corner and from the 4th back to the 1st. One segment.' },
    code: [{ append: `function cellSegments(F, view, px, py, size) {
  const corners = [[px, py], [px + size, py], [px + size, py + size], [px, py + size]]
  const values = corners.map(c => F(toWorldX(c[0], view), toWorldY(c[1], view)))
  const points = []
  for (let i = 0; i < 4; i = i + 1) {
    const j = (i + 1) % 4
    if ((values[i] < 0) !== (values[j] < 0)) points.push(crossing(corners[i], corners[j], values[i], values[j]))
  }
  const segments = []
  for (let k = 0; k + 1 < points.length; k = k + 2) segments.push([points[k], points[k + 1]])
  return segments
}` }],
    explain: [
      { code: 'function cellSegments(F, view, px, py, size) {', meaning: 'Marching squares, one cell: look at F on the four corners of a small square of pixels and return the bits of curve inside it.' },
      { code: '  const corners = [[px, py], [px + size, py], [px + size, py + size], [px, py + size]]', meaning: 'The four corners in order round the square, in pixels.' },
      { code: '  const values = corners.map(c => F(toWorldX(c[0], view), toWorldY(c[1], view)))', meaning: 'F at each corner, after turning the pixel into world coordinates.' },
      { code: 'const points = []', meaning: 'The points where the curve crosses the cell\'s edges.' },
      { code: 'for (let i = 0; i < 4; i = i + 1) {', meaning: 'Go round the four edges: corner i to the next corner.' },
      { code: '    const j = (i + 1) % 4', meaning: 'The next corner round; % 4 wraps corner 3 back to corner 0, closing the square.' },
      { code: '    if ((values[i] < 0) !== (values[j] < 0)) points.push(crossing(corners[i], corners[j], values[i], values[j]))', meaning: 'One corner negative and the other not: the curve crosses this edge, at the interpolated point. Counting 0 as "not negative" matters: with values[i] * values[j] < 0, a corner exactly on the curve (F = 0) would hide the crossing, and the curve would show gaps wherever it passes through a grid point.' },
      { code: 'const segments = []', meaning: 'Pair up the crossing points into line segments.' },
      { code: '  for (let k = 0; k + 1 < points.length; k = k + 2) segments.push([points[k], points[k + 1]])', meaning: 'Pair the crossings up: points 0 and 1, then 2 and 3.' },
      { code: 'return segments', meaning: 'Usually none or one segment; two when the curve passes through the cell twice.' },
    ],
    tryIt: ['cellSegments((x, y) => x, view, 316, 100, 8)', 'cellSegments((x, y) => x, view, 100, 100, 8)', 'cellSegments((x, y) => x * y, view, 316, 196, 8)'],
    checks: [
      { call: 'cellSegments((x, y) => x, view, 316, 100, 8)', expect: [[[320, 100], [320, 108]]], message: 'The line x = 0 (column 320) crosses this cell top to bottom.' },
      { call: 'cellSegments((x, y) => x, view, 100, 100, 8)', expect: [], message: 'A cell with all corners the same sign has no segment.' },
      { call: 'cellSegments((x, y) => x, view, 312, 100, 8)', expect: [[[320, 100], [320, 108]]], message: 'A corner exactly on the curve (F = 0) still counts: treat 0 as not negative.' },
      { call: 'cellSegments((x, y) => x * y, view, 316, 196, 8).length', expect: 2, message: 'x · y at the origin has a saddle: four crossings make two segments.' },
    ],
    quiz: [
      { q: 'Why can a cell never have exactly 1 or 3 crossings?', options: ['Going round the square, the sign must change back to where it started', 'Cells are too small', 'Because of rounding', 'It can'], answer: 0, why: 'An odd number of sign changes round a closed loop would not return to the starting sign.' },
    ],
  },
  {
    id: 'gr-implicit-curves', module: M, title: 'Implicit curves on the screen', minutes: 12,
    objective: 'March over every cell of the screen to draw F(x, y) = 0, and read equations like x² + y² = 16 straight from text.',
    why: { title: 'Any equation, drawn', story: 'Put the cells together and the segments link up into the whole curve: circles, the folium of Descartes x³ + y³ = 6xy, the heart (x² + y² − 1)³ = x²y³. A TI-Nspire cannot graph these directly; your calculator can.' },
    math: [
      'Cover the screen with square cells, 8 pixels across, and draw every cell\'s segments. Neighbouring cells share edges, so their crossing points match and the segments join up.',
      'An equation left = right becomes F = (left) − (right). The brackets matter: y = x − 1 must become (y) − (x − 1).',
      'Smaller cells follow the curve more closely but take longer: halving the size means four times as many cells.',
    ],
    predict: { question: 'Roughly how many 8-pixel cells cover a 640 × 400 canvas?', answer: '80 × 50 = 4000 cells, each needing 4 values of F (shared corners could save three quarters of that).' },
    explainBack: {"prompt":"Explain how the lab draws x² + y² = 9 without ever solving for y.","model":"makeEquation turns the equation into one function F(x, y) = (x² + y²) − 9, which is zero exactly on the circle, negative inside and positive outside. plotImplicit covers the canvas with 8-pixel squares and looks at F's sign on each square's four corners. Where two neighbouring corners differ in sign, the curve must cross that edge, and linear interpolation estimates where. The crossing points in each square are joined into short segments. Squares fully inside or outside have no crossings and draw nothing. Together the segments trace the circle, even though no step ever solved for y."},
    code: [
      { append: `function plotImplicit(ctx, view, F, color) {
  const size = 8
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  for (let px = 0; px < view.width; px = px + size) {
    for (let py = 0; py < view.height; py = py + size) {
      for (const [a, b] of cellSegments(F, view, px, py, size)) line(ctx, a[0], a[1], b[0], b[1])
    }
  }
}` },
      { append: `function makeEquation(text, memory) {
  const sides = text.split('=')
  return makeFunction2('(' + sides[0] + ') - (' + sides[1] + ')', 'x', 'y', memory)
}` },
    ],
    explain: [
      { code: 'function plotImplicit(ctx, view, F, color) {', meaning: 'Draw the curve F(x, y) = 0 by running marching squares over the whole canvas.' },
      { code: 'const size = 8', meaning: 'Cells 8 pixels wide: fine enough to look smooth, coarse enough to be quick (80 × 50 cells).' },
      { code: 'ctx.strokeStyle = color', meaning: 'The curve\'s colour.' },
      { code: 'ctx.lineWidth = 2.5', meaning: 'The same thickness as other curves.' },
      { code: '  for (let px = 0; px < view.width; px = px + size) {', meaning: 'Columns of cells across the screen...' },
      { code: '    for (let py = 0; py < view.height; py = py + size) {', meaning: '...and rows of cells down it: every cell once.' },
      { code: '      for (const [a, b] of cellSegments(F, view, px, py, size)) line(ctx, a[0], a[1], b[0], b[1])', meaning: 'Draw each segment the cell found.' },
      { code: 'function makeEquation(text, memory) {', meaning: 'Turn an equation such as x^2 + y^2 = 9 into a function F(x, y) that is zero exactly on its curve.' },
      { code: 'const sides = text.split(\'=\')', meaning: 'The left side and the right side of the equation.' },
      { code: "  return makeFunction2('(' + sides[0] + ') - (' + sides[1] + ')', 'x', 'y', memory)", meaning: 'left = right becomes (left) − (right), a function of x and y that is 0 exactly on the curve.' },
    ],
    picture: `drawGraph(ctx, view, [])
plotImplicit(ctx, view, makeEquation("x^2 + y^2 = 16"), colors.curves[0])
plotImplicit(ctx, view, makeEquation("x^3 + y^3 = 6x y"), colors.curves[1])
plotImplicit(ctx, view, makeEquation("x^2/36 - y^2/4 = 1"), colors.curves[2])`,
    tryIt: ['plotImplicit(ctx, view, makeEquation("(x^2 + y^2 - 9)^3 = 30x^2 y^3"), colors.curves[3])', 'plotImplicit(ctx, view, makeEquation("sin(x) = cos(y)"), colors.curves[4])', 'makeEquation("y = x^2")(2, 4)'],
    checks: [
      { call: 'makeEquation("y = x^2")(2, 5)', expect: 1, message: 'y = x² becomes (y) − (x²): 1 at (2, 5).' },
      { call: 'makeEquation("y = x - 1")(0, 0)', expect: 1, message: 'Keep the brackets: (y) − (x − 1) is 1 at the origin, not −1.' },
      { call: 'record(ctx => plotImplicit(ctx, view, (x, y) => x * x + y * y - 16, "red")).filter(op => op[0] === "moveTo").every(op => Math.abs(Math.hypot(op[1] - 320, op[2] - 200) - 128) < 1)', expect: true, message: 'Every segment of the circle x² + y² = 16 should start on it: 128 pixels from the origin.' },
      { call: 'record(ctx => plotImplicit(ctx, view, (x, y) => x * x + y * y - 16, "red")).filter(op => op[0] === "moveTo").length > 90', expect: true, message: 'March over every cell of the screen: the circle needs about a hundred segments.' },
    ],
    quiz: [
      { q: 'Why do neighbouring cells\' segments join up?', options: ['They share an edge, and so the same crossing point', 'They are drawn together', 'By luck', 'They don\'t'], answer: 0, why: 'Both cells interpolate the same two corner values on the shared edge.' },
      { q: 'What does x²/36 − y²/4 = 1 look like?', options: ['A hyperbola, two curves opening left and right', 'An ellipse', 'A circle', 'Two lines'], answer: 0, why: 'The minus sign makes a hyperbola.' },
    ],
  },
]
