// Module 4: The plane on a screen. A canvas counts pixels from the top-left corner, downwards;
// a graph counts units from the origin, upwards. Every picture from here on is drawn through the
// two maps written in this module, toScreenX and toScreenY.
const t = String.raw
const M = 'The plane on a screen'

const ARC = 'op[0] === "arc"'

export const plane = [
  {
    id: 'gr-pixels', module: M, title: 'A screen is a grid of pixels', minutes: 12,
    objective: 'Draw your first dots on a canvas, and find out which way is down.',
    why: { title: 'Before a graph, a dot', story: 'Everything a graphing calculator shows, every curve, axis and label, is made of tiny squares of colour called pixels. To draw a graph we must first be able to put one dot exactly where we want it. Your picture panel is a canvas 640 pixels wide and 400 tall.' },
    math: [
      'A point on a canvas is given by two numbers, like a point on a graph: across, then down. But a canvas puts **(0, 0) at the top-left corner**, and its second number counts **downwards**. So (600, 360) is near the bottom right.',
      'That is the opposite of a maths graph, where y counts **up** from the origin. Move the pointer over the grid below and compare the two ways of naming the same spot.',
      'To draw a dot we trace a small circle with `ctx.arc(px, py, radius, start, end)`. Angles here are in radians, so a full circle runs from 0 to 2π, as on the unit circle.',
    ],
    widget: 'two-coords',
    predict: { question: 'The picture code draws dots at (40, 40), (320, 200) and (600, 360). Which way does the line of dots slope?', answer: 'Downwards to the right. Each dot has a bigger second number, and on a canvas bigger means lower.' },
    recall: [{"q":"What tree does 2x + 1 give, now that implicit multiplication works?","a":"+ at the top; left a * node with 2 and x; right 1. A name right after a number means multiply."},{"q":"After f(x) := x^2, what does f(3) give, and what does memory hold under f?","a":"9. Memory holds a JavaScript function made by makeFunction, not the text."},{"q":"Why is sin(30) not 0.5?","a":"The calculator works in radians. 30 radians is far round the circle; sin(30deg) = sin(π/6) = 0.5."},{"q":"From two modules back: what is 8/4/2?","a":"1. Division groups left to right: (8/4)/2."}],
    project: {"title":"plot.js: drawing in its own file","text":"Everything that touches the canvas goes in **plot.js**. The maths files (tokens, parse, evaluate) never draw, so they work the same in a test, a console or a graph."},
    code: [{ append: `function dot(ctx, px, py, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(px, py, 4, 0, 2 * Math.PI)
  ctx.fill()
}` }],
    explain: [
      { code: 'function dot(ctx, px, py, color) {', meaning: 'ctx is the drawing context: the canvas\'s pen. px and py are pixel positions (p for pixel).' },
      { code: '  ctx.fillStyle = color', meaning: 'Choose the paint colour for filling shapes.' },
      { code: '  ctx.beginPath()', meaning: 'Start a new shape, so this circle is not joined to anything drawn before.' },
      { code: '  ctx.arc(px, py, 4, 0, 2 * Math.PI)', meaning: 'A circle centred at (px, py) with radius 4 pixels, from angle 0 all the way round to 2π.' },
      { code: '  ctx.fill()', meaning: 'Paint the inside of the shape.' },
    ],
    picture: `dot(ctx, 40, 40, colors.curves[0])
dot(ctx, 320, 200, colors.curves[1])
dot(ctx, 600, 360, colors.curves[2])`,
    tryIt: ['dot(ctx, 320, 20, colors.curves[3])', 'dot(ctx, canvas.width / 2, canvas.height - 20, colors.curves[4])', 'record(ctx => dot(ctx, 5, 6, "red"))'],
    checks: [
      { call: `record(ctx => dot(ctx, 5, 6, "red")).some(op => ${ARC} && op[1] === 5 && op[2] === 6)`, expect: true, message: 'dot should call ctx.arc with the centre (px, py).' },
      { call: 'record(ctx => dot(ctx, 5, 6, "red")).some(op => op[0] === "set" && op[1] === "fillStyle" && op[2] === "red")', expect: true, message: 'Set ctx.fillStyle to the colour before filling.' },
      { call: 'record(ctx => dot(ctx, 5, 6, "red")).some(op => op[0] === "fill")', expect: true, message: 'Call ctx.fill() to paint the circle.' },
    ],
    quiz: [
      { q: 'On a canvas, where is the point (0, 0)?', options: ['The top-left corner', 'The centre', 'The bottom-left corner', 'Wherever the axes cross'], answer: 0, why: 'Screens are drawn line by line from the top, so pixel rows count downwards.' },
      { q: 'On a 640 × 400 canvas, which pixel is the centre?', options: ['(320, 200)', '(640, 400)', '(0, 0)', '(200, 320)'], answer: 0, why: 'Half of each: across first, then down.' },
    ],
  },
  {
    id: 'gr-screen-x', module: M, title: 'From x to pixels: a linear map', minutes: 14,
    objective: 'Turn a maths x between xmin and xmax into a pixel column between 0 and the width.',
    why: { title: 'x = 3 is not pixel 3', story: 'Our graph shows x from −10 to 10, but the canvas counts pixels from 0 to 640. Where should x = 3 go? A rule that turns every x into the right pixel is the first of two maps that every graph on every screen is drawn through.' },
    math: [
      'Think of it as a fraction. x = −10 is at the very left (0% of the way across), x = 10 is at the very right (100%), and x = 0 is halfway (50%). In general, how far along x is, as a fraction, is $t = \\dfrac{x - x_{min}}{x_{max} - x_{min}}$.',
      'Then the pixel is that fraction of the width: $p_x = t \\times \\text{width}$. For x = 3: $t = 13/20 = 0.65$, and $0.65 \\times 640 = 416$.',
      'Put together, $p_x = \\frac{\\text{width}}{x_{max} - x_{min}}(x - x_{min})$: a **linear function** of x. Its slope, width ÷ (xmax − xmin), is **pixels per unit**: here 640 ÷ 20 = 32. Every step of 1 in x moves 32 pixels right.',
    ],
    notation: [{ tex: t`p_x = \frac{x - x_{\min}}{x_{\max} - x_{\min}} \cdot \text{width}`, say: 'How far along, as a fraction, times the width.' }],
    widget: 'map-x',
    predict: { question: 'With x from −10 to 10 on 640 pixels, where do x = −5 and x = 10 go?', answer: 'x = −5 is a quarter of the way: pixel 160. x = 10 is all the way: pixel 640, the right edge.' },
    proof: {"title":"Why the map is a straight line","claim":"$p = \\dfrac{x - x_{\\min}}{x_{\\max} - x_{\\min}} \\cdot W$ sends $x_{\\min}$ to 0, $x_{\\max}$ to $W$, and equal steps in $x$ to equal steps in pixels.","steps":["At $x = x_{\\min}$ the top is 0, so $p = 0$; at $x = x_{\\max}$ the fraction is 1, so $p = W$.","Write it as $p = a x + b$ with $a = \\tfrac{W}{x_{\\max} - x_{\\min}}$ and $b = -a x_{\\min}$. A step of $\\Delta x$ moves $p$ by $a \\Delta x$, the same amount wherever you are: the graph of the map is a straight line.","So distances keep their proportions: halfway in the world is halfway across the canvas. That is what makes a graph honest."]},
    code: [{ append: `function toScreenX(x, view) {
  const t = (x - view.xmin) / (view.xmax - view.xmin)
  return t * view.width
}` }],
    explain: [
      { code: 'function toScreenX(x, view) {', meaning: 'view describes the window: xmin, xmax, ymin, ymax, and the canvas width and height. The lab gives you one called view.' },
      { code: '  const t = (x - view.xmin) / (view.xmax - view.xmin)', meaning: 'How far x is from the left edge, divided by the whole width of the window: a fraction from 0 to 1.' },
      { code: '  return t * view.width', meaning: 'The same fraction of the canvas\'s width, in pixels.' },
    ],
    picture: `for (let x = -10; x <= 10; x = x + 2) {
  dot(ctx, toScreenX(x, view), canvas.height / 2, colors.curves[0])
}`,
    tryIt: ['toScreenX(3, view)', 'toScreenX(-10, view)', 'toScreenX(0, { xmin: 0, xmax: 4, width: 100 })', 'dot(ctx, toScreenX(3, view), 100, colors.curves[1])'],
    checks: [
      { call: 'toScreenX(0, { xmin: -10, xmax: 10, width: 640 })', expect: 320, message: 'x = 0 is halfway across: pixel 320.' },
      { call: 'toScreenX(-10, { xmin: -10, xmax: 10, width: 640 })', expect: 0, message: 'xmin should map to pixel 0.' },
      { call: 'toScreenX(5, { xmin: -10, xmax: 10, width: 640 })', expect: 480, message: 'x = 5 is three quarters of the way: pixel 480.' },
      { call: 'toScreenX(1, { xmin: 0, xmax: 4, width: 100 })', expect: 25, message: 'Use the view\'s own xmin, xmax and width, not fixed numbers.' },
    ],
    quiz: [
      { q: 'With x from 0 to 50 on a canvas 500 pixels wide, how many pixels is one unit of x?', options: ['10', '50', '500', '0.1'], answer: 0, why: '500 pixels ÷ 50 units = 10 pixels per unit.' },
      { q: 'What kind of function is toScreenX, as a function of x?', options: ['Linear: a straight-line graph', 'Quadratic', 'Exponential', 'It is not a function'], answer: 0, why: 'It is a constant times (x − xmin): equal steps in x give equal steps in pixels.' },
    ],
  },
  {
    id: 'gr-screen-y', module: M, title: 'From y to pixels: flip it', minutes: 12,
    objective: 'Map y to a pixel row, turning the canvas\'s downward count the right way up.',
    why: { title: 'Up must mean up', story: 'In step 25 a line of dots with growing numbers sloped down the screen. On a graph, bigger y must be higher. The y map does the same fraction trick as x, then flips it over.' },
    math: [
      'The fraction is the same: $t = \\dfrac{y - y_{min}}{y_{max} - y_{min}}$, 0 at the bottom of the window and 1 at the top.',
      'On the canvas the top is pixel 0 and the bottom is the height. So the pixel row is $p_y = \\text{height} - t \\times \\text{height}$. Subtracting from the height is a **reflection**: it turns the picture upside down, which puts it the right way up.',
      'Check the corners: y = ymax gives t = 1 and pixel 0, the top. y = ymin gives t = 0 and pixel = height, the bottom.',
    ],
    notation: [{ tex: t`p_y = \text{height} - \frac{y - y_{\min}}{y_{\max} - y_{\min}} \cdot \text{height}`, say: 'The same fraction, flipped so that up is up.' }],
    widget: 'two-coords',
    predict: { question: 'With y from −5 to 5 on 400 pixels, which rows do y = 5, y = 0 and y = −2.5 go to?', answer: 'Row 0 (the top), row 200 (the middle), and row 300 (three quarters of the way down).' },
    code: [{ append: `function toScreenY(y, view) {
  const t = (y - view.ymin) / (view.ymax - view.ymin)
  return view.height - t * view.height
}` }],
    explain: [
      { code: 'function toScreenY(y, view) {', meaning: 'The same map as toScreenX, for the up-down direction, with one twist below.' },
      { code: '  const t = (y - view.ymin) / (view.ymax - view.ymin)', meaning: 'How far up the window y is, as a fraction: 0 at the bottom, 1 at the top.' },
      { code: '  return view.height - t * view.height', meaning: 'Count that far up from the bottom of the canvas. Bigger y gives a smaller row number, which is higher on the screen.' },
    ],
    picture: `for (let x = -10; x <= 10; x = x + 1) {
  dot(ctx, toScreenX(x, view), toScreenY(x / 2, view), colors.curves[0])
}`,
    tryIt: ['toScreenY(0, view)', 'toScreenY(view.ymax, view)', 'toScreenY(-2.5, { ymin: -5, ymax: 5, height: 400 })', 'dot(ctx, toScreenX(2, view), toScreenY(4, view), colors.curves[1])'],
    checks: [
      { call: 'toScreenY(0, { ymin: -5, ymax: 5, height: 400 })', expect: 200, message: 'y = 0 is halfway: row 200.' },
      { call: 'toScreenY(5, { ymin: -5, ymax: 5, height: 400 })', expect: 0, message: 'ymax should be at the top: row 0.' },
      { call: 'toScreenY(-5, { ymin: -5, ymax: 5, height: 400 })', expect: 400, message: 'ymin should be at the bottom: row = height.' },
      { call: 'toScreenY(2.5, { ymin: -5, ymax: 5, height: 400 })', expect: 100, message: 'Higher y must give a smaller row number: subtract from the height.' },
    ],
    quiz: [
      { q: 'Why subtract from the height?', options: ['Canvas rows count downwards, so the fraction has to be measured up from the bottom', 'To make the numbers smaller', 'Because y can be negative', 'It is not needed'], answer: 0, why: 'height − t·height is t·height measured from the bottom edge.' },
      { q: 'The picture now draws y = x/2. Which way do the dots slope?', options: ['Up to the right, as on a graph', 'Down to the right', 'They are level', 'Up to the left'], answer: 0, why: 'Bigger x gives bigger y, and bigger y is now higher.' },
    ],
  },
  {
    id: 'gr-axes', module: M, title: 'Axes: where x = 0 and y = 0', minutes: 12,
    objective: 'Draw lines on the canvas, then draw the x and y axes through the origin.',
    why: { title: 'Dots need a frame', story: 'The dots of y = x/2 float in empty space: you cannot tell where zero is. The axes are two lines: the x-axis is every point where y = 0, and the y-axis is every point where x = 0. Our two maps tell us exactly where those are on screen.' },
    math: [
      'The x-axis is the line y = 0. On screen it is the row $p_y = $ toScreenY(0), drawn from the left edge (pixel 0) to the right edge (the width).',
      'The y-axis is the line x = 0: the column toScreenX(0), from the top (row 0) to the bottom (the height).',
      'If 0 is outside the window, say x runs from 2 to 8, the axis is off the canvas and simply is not seen. That is honest: the origin is not in view.',
      'Drawing a line on a canvas takes four calls: start a path, move the pen to one end, draw to the other, and stroke it. We wrap them in `line`.',
    ],
    predict: { question: 'With x from −10 to 10 and y from −6.25 to 6.25 on 640 × 400, where do the axes cross on screen?', answer: 'At (320, 200), the centre, because 0 is halfway along both ranges.' },
    code: [{ append: `function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function drawAxes(ctx, view) {
  ctx.strokeStyle = colors.axis
  ctx.lineWidth = 1.5
  const y0 = toScreenY(0, view)
  const x0 = toScreenX(0, view)
  line(ctx, 0, y0, view.width, y0)
  line(ctx, x0, 0, x0, view.height)
}` }],
    explain: [
      { code: 'function line(ctx, x1, y1, x2, y2) {', meaning: 'A helper that draws one straight line between two pixel points. Every grid line, axis and curve segment will use it.' },
      { code: 'ctx.beginPath()', meaning: 'Start a fresh path, so this line is not joined to whatever was drawn before.' },
      { code: '  ctx.moveTo(x1, y1)', meaning: 'Lift the pen and put it down at one end, in pixels.' },
      { code: '  ctx.lineTo(x2, y2)', meaning: 'Plan a straight line to the other end.' },
      { code: '  ctx.stroke()', meaning: 'Actually draw the planned line, with the current strokeStyle and lineWidth.' },
      { code: 'function drawAxes(ctx, view) {', meaning: 'Draw the x-axis and the y-axis, wherever 0 happens to be in this view.' },
      { code: '  ctx.strokeStyle = colors.axis', meaning: 'colors comes from the lab and follows your light or dark theme.' },
      { code: 'ctx.lineWidth = 1.5', meaning: 'Slightly thicker than the grid, so the axes stand out.' },
      { code: '  const y0 = toScreenY(0, view)', meaning: 'The row where y = 0: that is where the x-axis goes.' },
      { code: 'const x0 = toScreenX(0, view)', meaning: 'The pixel column where x = 0: the y-axis goes there.' },
      { code: '  line(ctx, 0, y0, view.width, y0)', meaning: 'The x-axis, across the whole canvas. The next line is the y-axis, top to bottom at column x0.' },
      { code: 'line(ctx, x0, 0, x0, view.height)', meaning: 'The y-axis: a vertical line from the top of the canvas to the bottom.' },
    ],
    picture: `drawAxes(ctx, view)
for (let x = -10; x <= 10; x = x + 1) {
  dot(ctx, toScreenX(x, view), toScreenY(x / 2, view), colors.curves[0])
}`,
    tryIt: ['line(ctx, 0, 0, canvas.width, canvas.height)', '(() => { ctx.clearRect(0, 0, canvas.width, canvas.height); drawAxes(ctx, { xmin: -2, xmax: 8, ymin: -1, ymax: 9, width: 640, height: 400 }) })()', 'record(ctx => line(ctx, 1, 2, 3, 4))'],
    checks: [
      { call: 'record(ctx => line(ctx, 1, 2, 3, 4)).filter(op => op[0] !== "beginPath").map(op => op[0])', expect: ['moveTo', 'lineTo', 'stroke'], message: 'line should call moveTo, lineTo and stroke, in that order.' },
      { call: 'record(ctx => drawAxes(ctx, view)).filter(op => op[0] === "moveTo" || op[0] === "lineTo").map(op => [op[0], op[1], op[2]])', expect: [['moveTo', 0, 200], ['lineTo', 640, 200], ['moveTo', 320, 0], ['lineTo', 320, 400]], message: 'Draw the x-axis first (across at y0), then the y-axis (down at x0).' },
      { call: 'record(ctx => drawAxes(ctx, { xmin: 0, xmax: 10, ymin: 0, ymax: 10, width: 100, height: 100 })).filter(op => op[0] === "moveTo").map(op => [op[1], op[2]])', expect: [[0, 100], [0, 0]], message: 'Use toScreenX(0) and toScreenY(0) for the view you are given.' },
    ],
    quiz: [
      { q: 'The x-axis is the set of points where…', options: ['y = 0', 'x = 0', 'x = y', 'both are 0'], answer: 0, why: 'Along the x-axis only x changes; y stays 0.' },
      { q: 'With x from 2 to 8, where is the y-axis?', options: ['Off the canvas: x = 0 is not in the window', 'At the left edge', 'In the middle', 'At x = 2'], answer: 0, why: 'toScreenX(0) is negative, so the line is drawn outside the canvas.' },
    ],
  },
  {
    id: 'gr-nice-step', module: M, title: 'Nice numbers: 1, 2 and 5', minutes: 14,
    objective: 'Choose a tick spacing that gives about ten ticks and is always 1, 2 or 5 times a power of ten.',
    why: { title: 'Ticks at 0, 2, 4 — not at 0, 1.7, 3.4', story: 'Gridlines need a spacing. One unit is perfect for x from −10 to 10, useless for −1000 to 1000 (2000 lines), and too coarse for −0.1 to 0.1 (no lines at all). Every graphing calculator picks a "nice" spacing for the window, so labels read 0, 0.02, 0.04 and not 0, 0.0173, 0.0346.' },
    math: [
      'Aim for about 10 ticks: the raw spacing is range ÷ 10. For a range of 23 that is 2.3. Not nice.',
      'Split the raw spacing into a **power of ten** and a leftover: $2.3 = 2.3 \\times 10^0$, $470 = 4.7 \\times 10^2$, $0.03 = 3 \\times 10^{-2}$. The power is $10^{\\lfloor \\log_{10} r \\rfloor}$: $\\log_{10}$ counts how many times you can divide by 10, and the floor ⌊ ⌋ rounds down to a whole number.',
      'Then round the leftover **up** to 1, 2, 5 or 10. So 2.3 becomes 5, 470 becomes 500, 0.03 becomes 0.05. Rounding up means a few fewer ticks, never more.',
    ],
    notation: [{ tex: t`r = \frac{\text{range}}{10},\quad p = 10^{\lfloor \log_{10} r\rfloor},\quad \text{step} \in \{1, 2, 5, 10\}\cdot p`, say: 'Raw spacing, its power of ten, and the nice multiple.' }],
    widget: 'nice-step',
    predict: { question: 'What nice step does a window of width 70 get? And width 0.4?', answer: 'Raw 7 → power 1, leftover 7 → rounds up to 10. Raw 0.04 → power 0.01, leftover 4 → 5, so 0.05.' },
    code: [{ append: `function niceStep(range) {
  const raw = range / 10
  const power = 10 ** Math.floor(Math.log10(raw))
  const f = raw / power
  if (f <= 1) return power
  if (f <= 2) return 2 * power
  if (f <= 5) return 5 * power
  return 10 * power
}` }],
    explain: [
      { code: 'function niceStep(range) {', meaning: 'Choose a gap between grid lines that is easy to read: always 1, 2 or 5 times a power of ten.' },
      { code: '  const raw = range / 10', meaning: 'The spacing that would give exactly 10 ticks.' },
      { code: '  const power = 10 ** Math.floor(Math.log10(raw))', meaning: 'The power of ten just below raw. Math.log10(470) is 2.67; floor makes it 2; 10² = 100.' },
      { code: '  const f = raw / power', meaning: 'The leftover, between 1 and 10: 470 ÷ 100 = 4.7.' },
      { code: 'if (f <= 1) return power', meaning: 'f is the raw gap\'s leading part, between 1 and 10. Up to 1: use the power of ten itself.' },
      { code: '  if (f <= 2) return 2 * power', meaning: 'Round the leftover up to the next nice number: 1, 2, 5 or 10.' },
      { code: 'if (f <= 5) return 5 * power', meaning: 'Up to 5: five times the power of ten.' },
      { code: 'return 10 * power', meaning: 'Otherwise round up to the next power of ten.' },
    ],
    picture: `drawAxes(ctx, view)
for (let x = -10; x <= 10; x = x + 1) {
  dot(ctx, toScreenX(x, view), toScreenY(x / 2, view), colors.curves[0])
}`,
    tryIt: ['niceStep(20)', 'niceStep(23)', 'niceStep(2000)', 'niceStep(0.3)', '[1, 7, 15, 40, 99, 300].map(niceStep)'],
    checks: [
      { call: 'niceStep(20)', expect: 2, message: 'A range of 20: raw 2, which is already nice.' },
      { call: 'niceStep(23)', expect: 5, message: 'A range of 23: raw 2.3 rounds up to 5.' },
      { call: 'niceStep(2000)', expect: 200, message: 'A range of 2000: raw 200.' },
      { call: 'niceStep(0.3)', expect: 0.05, message: 'A range of 0.3: raw 0.03 → 3 × 0.01 → 5 × 0.01.' },
      { call: 'niceStep(70)', expect: 10, message: 'A range of 70: raw 7 rounds up to 10.' },
    ],
    quiz: [
      { q: 'What is ⌊log₁₀ 4700⌋?', options: ['3', '4', '4.7', '1000'], answer: 0, why: '4700 is between 10³ and 10⁴; log₁₀ 4700 ≈ 3.67, rounded down to 3.' },
      { q: 'Why round the leftover up rather than to the nearest?', options: ['So there are never more than about 10 ticks', 'Rounding down is impossible', 'To make bigger numbers', 'It does not matter'], answer: 0, why: 'A bigger step gives fewer ticks: the grid never gets crowded.' },
    ],
  },
  {
    id: 'gr-ticks', module: M, title: 'Tick positions: every multiple of the step', minutes: 12,
    objective: 'List every multiple of the step inside a range, without floating-point surprises.',
    why: { title: 'Where exactly do the gridlines go?', story: 'With a step of 2 and x from −10 to 10, the ticks are −10, −8, …, 10. With x from −3.5 to 3.5 and a step of 1 they are −3 to 3. Ticks always sit on whole multiples of the step, so that 0 is always one of them when it is in view.' },
    math: [
      'A **multiple** of the step is k × step for a whole number k. The first one inside the window is the smallest k with k × step ≥ min, which is $k = \\lceil \\text{min} / \\text{step} \\rceil$. The ceiling ⌈ ⌉ rounds **up**. For min = −3.5 and step 1, ⌈−3.5⌉ = −3.',
      'Then keep adding 1 to k while k × step is still ≤ max.',
      'Remember 0.1 + 0.2? Here it bites: 3 × 0.1 is 0.30000000000000004, slightly more than 0.3, so the last tick would be lost, and labels would show long tails of digits. Two fixes: allow a tiny tolerance at the end, and round each tick to 12 significant digits with `toPrecision(12)`.',
    ],
    notation: [{ tex: t`\text{ticks} = \{\,k\cdot\text{step} : \lceil \tfrac{\min}{\text{step}} \rceil \le k,\ k\cdot\text{step} \le \max\,\}`, say: 'Every multiple of the step that falls inside the window.' }],
    widget: 'nice-step',
    predict: { question: 'What are the ticks for min = −1.2, max = 0.9, step = 0.5?', answer: '−1, −0.5, 0, 0.5. The first k is ⌈−2.4⌉ = −2; the last multiple not above 0.9 is 0.5.' },
    code: [{ append: `function ticks(min, max, step) {
  const list = []
  for (let k = Math.ceil(min / step); k * step <= max + step * 1e-9; k = k + 1) {
    list.push(Number((k * step).toPrecision(12)))
  }
  return list
}` }],
    explain: [
      { code: 'function ticks(min, max, step) {', meaning: 'List every multiple of `step` between min and max: where the grid lines and labels go.' },
      { code: 'const list = []', meaning: 'Start with an empty list and push each tick onto it.' },
      { code: '  for (let k = Math.ceil(min / step); k * step <= max + step * 1e-9; k = k + 1) {', meaning: 'A for loop has three parts: where k starts (the first multiple inside), when to keep going (still not past max, allowing a hair of rounding error), and how k changes each time.' },
      { code: '    list.push(Number((k * step).toPrecision(12)))', meaning: 'toPrecision(12) rounds to 12 significant digits as text; Number turns it back into a number. 0.30000000000000004 becomes 0.3.' },
      { code: 'return list', meaning: 'The ticks from left to right (or bottom to top).' },
    ],
    picture: `drawAxes(ctx, view)
ctx.strokeStyle = colors.axis
for (const x of ticks(view.xmin, view.xmax, niceStep(view.xmax - view.xmin))) {
  line(ctx, toScreenX(x, view), toScreenY(0, view) - 5, toScreenX(x, view), toScreenY(0, view) + 5)
}
for (const y of ticks(view.ymin, view.ymax, niceStep(view.ymax - view.ymin))) {
  line(ctx, toScreenX(0, view) - 5, toScreenY(y, view), toScreenX(0, view) + 5, toScreenY(y, view))
}`,
    tryIt: ['ticks(-3.5, 3.5, 1)', 'ticks(0, 0.3, 0.1)', 'ticks(-10, 10, niceStep(20))', 'ticks(view.ymin, view.ymax, niceStep(view.ymax - view.ymin))'],
    checks: [
      { call: 'ticks(-3.5, 3.5, 1)', expect: [-3, -2, -1, 0, 1, 2, 3], message: 'Start at the first multiple inside the range: Math.ceil(min / step).' },
      { call: 'ticks(0, 0.3, 0.1)', expect: [0, 0.1, 0.2, 0.3], tolerance: 0, message: 'Keep 0.3 (allow a tiny tolerance) and round each tick with toPrecision(12).' },
      { call: 'ticks(-10, 10, 5)', expect: [-10, -5, 0, 5, 10], message: 'The ends count when they are multiples.' },
    ],
    quiz: [
      { q: 'What is ⌈−2.4⌉?', options: ['−2', '−3', '2', '−2.4'], answer: 0, why: 'The ceiling rounds up, towards +∞: −2 is above −2.4.' },
      { q: 'Why are ticks multiples of the step, rather than min, min + step, …?', options: ['So they land on round numbers and 0 is always a tick when visible', 'It is faster', 'Because min is always a multiple', 'It makes no difference'], answer: 0, why: 'Starting at min = −3.7 would give ticks at −3.7, −2.7, …: not nice.' },
    ],
  },
  {
    id: 'gr-grid', module: M, title: 'The grid', minutes: 12,
    objective: 'Draw light gridlines at every tick, in both directions.',
    why: { title: 'Reading values off a graph', story: 'Gridlines let your eye read a point\'s coordinates without a ruler: the dot is on the third line up, so y is 6. Everything needed is built: niceStep picks the spacing, ticks lists the positions, toScreenX and toScreenY place them.' },
    math: [
      'A vertical gridline at x = a is the set of points where x = a: the column toScreenX(a), top to bottom. A horizontal gridline at y = b is the row toScreenY(b).',
      'Gridlines are drawn first, in a pale colour, so the axes and curves drawn afterwards sit on top. Order of drawing is order of layers, like painting.',
      '`for (const x of xs)` runs the loop body once for each item of the list xs, calling it x each time.',
    ],
    predict: { question: 'For the standard view (x from −10 to 10, y from −6.25 to 6.25), how many gridlines are there in each direction?', answer: 'Step 2 both ways: x has 11 lines (−10 to 10), y has 7 (−6 to 6). 18 in all.' },
    code: [{ append: `function drawGrid(ctx, view) {
  ctx.strokeStyle = colors.grid
  ctx.lineWidth = 1
  const xs = ticks(view.xmin, view.xmax, niceStep(view.xmax - view.xmin))
  const ys = ticks(view.ymin, view.ymax, niceStep(view.ymax - view.ymin))
  for (const x of xs) line(ctx, toScreenX(x, view), 0, toScreenX(x, view), view.height)
  for (const y of ys) line(ctx, 0, toScreenY(y, view), view.width, toScreenY(y, view))
}` }],
    explain: [
      { code: 'function drawGrid(ctx, view) {', meaning: 'Draw light lines at every tick, behind everything else.' },
      { code: '  ctx.strokeStyle = colors.grid', meaning: 'A pale line colour from the theme.' },
      { code: 'ctx.lineWidth = 1', meaning: 'Thin lines: the grid is there to help, not to be looked at.' },
      { code: '  const xs = ticks(view.xmin, view.xmax, niceStep(view.xmax - view.xmin))', meaning: 'Every tick position across: niceStep picks the spacing for this window, ticks lists the multiples.' },
      { code: 'const ys = ticks(view.ymin, view.ymax, niceStep(view.ymax - view.ymin))', meaning: 'The same for y. The y gap is chosen from the y range, so it can differ from the x gap.' },
      { code: '  for (const x of xs) line(ctx, toScreenX(x, view), 0, toScreenX(x, view), view.height)', meaning: 'For each tick, a vertical line from the top to the bottom of the canvas.' },
      { code: 'for (const y of ys) line(ctx, 0, toScreenY(y, view), view.width, toScreenY(y, view))', meaning: 'A horizontal line across the whole canvas at each y tick.' },
    ],
    picture: `drawGrid(ctx, view)
drawAxes(ctx, view)
for (let x = -10; x <= 10; x = x + 1) {
  dot(ctx, toScreenX(x, view), toScreenY(x / 2, view), colors.curves[0])
}`,
    tryIt: ['record(ctx => drawGrid(ctx, view)).filter(op => op[0] === "stroke").length', '(() => { ctx.clearRect(0, 0, canvas.width, canvas.height); drawGrid(ctx, { xmin: -100, xmax: 100, ymin: -1, ymax: 1, width: 640, height: 400 }) })()'],
    checks: [
      { call: 'record(ctx => drawGrid(ctx, view)).filter(op => op[0] === "stroke").length', expect: 18, message: 'The standard view needs 11 vertical and 7 horizontal gridlines.' },
      { call: 'record(ctx => drawGrid(ctx, view)).some(op => op[0] === "set" && op[1] === "strokeStyle" && op[2] === colors.grid)', expect: true, message: 'Use colors.grid for the gridlines.' },
      { call: 'record(ctx => drawGrid(ctx, { xmin: 0, xmax: 100, ymin: 0, ymax: 1, width: 100, height: 100 })).filter(op => op[0] === "moveTo").slice(0, 2).map(op => op[1])', expect: [0, 10], message: 'With x from 0 to 100 on 100 pixels, the step is 10 and the first lines are at pixels 0 and 10.' },
    ],
    quiz: [
      { q: 'Why draw the grid before the axes and the curve?', options: ['Later drawing covers earlier drawing, so the grid stays underneath', 'The grid is needed to compute the axes', 'It is faster', 'It makes no difference'], answer: 0, why: 'A canvas is like paint: the last thing drawn is on top.' },
      { q: 'A vertical gridline at x = 4 is made of points where…', options: ['x = 4', 'y = 4', 'x = y', 'x + y = 4'], answer: 0, why: 'Going up a vertical line, only y changes.' },
    ],
  },
  {
    id: 'gr-labels', module: M, title: 'Labels that stay on screen', minutes: 14,
    objective: 'Write the tick values beside the axes, and keep them visible when an axis leaves the screen.',
    why: { title: 'Which line is 6?', story: 'Gridlines without numbers make you count. And when you pan away from the origin, the axes slide off the screen, but you still need to know where you are. Calculators pin the labels to the edge when that happens. That takes one small, very useful function: clamp.' },
    math: [
      '**Clamping** a number keeps it inside a range: $\\text{clamp}(v, a, b) = \\min(\\max(v, a), b)$. If v is below a it becomes a; above b it becomes b; otherwise it stays.',
      'The x labels sit just under the x-axis, at row toScreenY(0). Clamped between 0 and height − 16, they stick to the bottom edge when the axis is below the window, and to the top edge when it is above.',
      'We skip 0, because both axes would write it at the origin.',
    ],
    notation: [{ tex: t`\operatorname{clamp}(v, a, b) = \min(\max(v, a), b)`, say: 'Push v back inside the range from a to b.' }],
    predict: { question: 'With y from 2 to 10, where does toScreenY(0) land, and where do the x labels go?', answer: 'Below the canvas (row 500 on a 400-tall canvas). Clamped, the labels sit at row 384, along the bottom edge.' },
    explainBack: {"prompt":"Explain how a point (x, y) becomes a pixel on the canvas. Why is the y direction flipped?","model":"Each direction is mapped on its own. For x, find how far along the window x is, t = (x − xmin)/(xmax − xmin), a fraction from 0 to 1, then scale by the canvas width. For y the fraction is found the same way, but canvas rows are counted from the top down, while maths y grows upwards. So the pixel row is height − t × height: y = ymax lands on row 0 at the top, and y = ymin on the bottom row."},
    code: [{ append: `function drawLabels(ctx, view) {
  ctx.fillStyle = colors.text
  ctx.font = '12px sans-serif'
  const y0 = Math.min(Math.max(toScreenY(0, view), 0), view.height - 16)
  const x0 = Math.min(Math.max(toScreenX(0, view), 0), view.width - 30)
  for (const x of ticks(view.xmin, view.xmax, niceStep(view.xmax - view.xmin))) {
    if (x !== 0) ctx.fillText(String(x), toScreenX(x, view) + 3, y0 + 14)
  }
  for (const y of ticks(view.ymin, view.ymax, niceStep(view.ymax - view.ymin))) {
    if (y !== 0) ctx.fillText(String(y), x0 + 4, toScreenY(y, view) - 3)
  }
}` }],
    explain: [
      { code: 'function drawLabels(ctx, view) {', meaning: 'Write the numbers next to the ticks, so a reader knows what the grid means.' },
      { code: 'ctx.fillStyle = colors.text', meaning: 'Text takes the theme\'s text colour.' },
      { code: "  ctx.font = '12px sans-serif'", meaning: 'Text size and typeface, written as in CSS.' },
      { code: '  const y0 = Math.min(Math.max(toScreenY(0, view), 0), view.height - 16)', meaning: 'Clamp: the row of the x-axis, but never above the top or too close to the bottom to fit the text.' },
      { code: 'const x0 = Math.min(Math.max(toScreenX(0, view), 0), view.width - 30)', meaning: 'The y labels sit beside the y-axis, but are kept on screen when the axis is off to one side.' },
      { code: 'for (const x of ticks(view.xmin, view.xmax, niceStep(view.xmax - view.xmin))) {', meaning: 'One label for each x tick.' },
      { code: '    if (x !== 0) ctx.fillText(String(x), toScreenX(x, view) + 3, y0 + 14)', meaning: 'Write the number just right of its gridline and just below the axis. fillText draws text with its baseline at the given row.' },
      { code: 'for (const y of ticks(view.ymin, view.ymax, niceStep(view.ymax - view.ymin))) {', meaning: 'One label for each y tick.' },
      { code: 'if (y !== 0) ctx.fillText(String(y), x0 + 4, toScreenY(y, view) - 3)', meaning: 'Write y just right of the axis and a little above the line. Skip 0, which the x labels already show.' },
    ],
    picture: `drawGrid(ctx, view)
drawAxes(ctx, view)
drawLabels(ctx, view)
for (let x = -10; x <= 10; x = x + 1) {
  dot(ctx, toScreenX(x, view), toScreenY(x / 2, view), colors.curves[0])
}`,
    tryIt: ['record(ctx => drawLabels(ctx, view)).filter(op => op[0] === "fillText").map(op => op[1])', '(() => { const v = { xmin: 2, xmax: 22, ymin: 2, ymax: 14.5, width: 640, height: 400 }; ctx.clearRect(0, 0, canvas.width, canvas.height); drawGrid(ctx, v); drawAxes(ctx, v); drawLabels(ctx, v) })()'],
    checks: [
      { call: 'record(ctx => drawLabels(ctx, view)).filter(op => op[0] === "fillText").map(op => op[1])', expect: ['-10', '-8', '-6', '-4', '-2', '2', '4', '6', '8', '10', '-6', '-4', '-2', '2', '4', '6'], message: 'Label every x tick, then every y tick, skipping 0.' },
      { call: 'record(ctx => drawLabels(ctx, view)).find(op => op[0] === "fillText" && op[1] === "2").slice(2)', expect: [387, 214], message: 'The x label "2" goes 3 pixels right of its line (384) and 14 below the axis (200).' },
      { call: 'record(ctx => drawLabels(ctx, { xmin: -10, xmax: 10, ymin: 2, ymax: 14.5, width: 640, height: 400 })).find(op => op[0] === "fillText" && op[1] === "2")[3]', expect: 398, message: 'When the x-axis is below the window, clamp y0 to height − 16, so the labels sit at the bottom edge.' },
    ],
    quiz: [
      { q: 'What is clamp(15, 0, 10)?', options: ['10', '15', '0', '5'], answer: 0, why: 'Above the range, so it is pushed down to the top end, 10.' },
      { q: 'Why skip the label 0?', options: ['Both axes would write it at the origin, on top of each other', '0 is not a tick', 'It is never visible', 'Zero cannot be written'], answer: 0, why: 'One 0, or none, reads better than two overlapping.' },
    ],
  },
]
