// Module 5: Drawing functions. Pixels back to x, sampling, the first curve, honest gaps and
// asymptotes, the whole screen in one call, then pan, zoom and trace: a working 2D grapher.
const t = String.raw
const M = 'Drawing functions'

const FRAME = `drawGrid(ctx, view)
drawAxes(ctx, view)
drawLabels(ctx, view)`

const SEGMENTS = 'filter(op => op[0] === "moveTo" || op[0] === "lineTo")'

export const functions = [
  {
    id: 'gr-inverse-map', module: M, title: 'From pixels back to x', minutes: 12,
    objective: 'Undo the screen maps: turn a pixel column into x and a pixel row into y.',
    why: { title: 'The screen asks the questions', story: 'To draw a curve we go along the screen one pixel column at a time and ask: what x is this column? And when the mouse points at the graph, it reports pixels, not x and y. Both need the maps from Module 4 run backwards.' },
    math: [
      'toScreenX does two things in order: find the fraction $t = \\frac{x - x_{min}}{x_{max} - x_{min}}$, then multiply by the width. To undo it, undo each step **in reverse order**: divide by the width to get t back, then go t of the way from xmin to xmax.',
      'So $x = x_{min} + \\dfrac{p_x}{\\text{width}}(x_{max} - x_{min})$. This is the **inverse function** of toScreenX: doing one and then the other gets you back where you started.',
      'Undoing in reverse order is how you take off shoes and socks: socks went on first, so they come off last. For y, the flip has to be undone too: $y = y_{max} - \\dfrac{p_y}{\\text{height}}(y_{max} - y_{min})$.',
    ],
    notation: [{ tex: t`x = x_{\min} + \frac{p_x}{\text{width}}\,(x_{\max} - x_{\min}) \qquad \text{toWorldX}(\text{toScreenX}(x)) = x`, say: 'The inverse map, and what "inverse" means.' }],
    widget: 'map-x',
    predict: { question: 'In the standard view, which x is pixel column 480, and which y is pixel row 0?', answer: 'Column 480 is three quarters across: x = −10 + 0.75 × 20 = 5. Row 0 is the top: y = 6.25.' },
    recall: [{"q":"With x from −10 to 10 on 640 pixels, which pixel column is x = 5?","a":"(5 + 10)/20 × 640 = 480."},{"q":"Why does toScreenY subtract from the height?","a":"Canvas rows count down from the top, but y grows upwards."},{"q":"What gap does niceStep(20) choose?","a":"Raw gap 20/10 = 2, which is already 2 × 10⁰, so 2."},{"q":"From module 3: what does makeFunction(\"x^2\", \"x\") return?","a":"A function. Calling it with 3 gives 9."}],
    proof: {"title":"toWorldX undoes toScreenX","claim":"toWorldX(toScreenX(x)) = x for every x.","steps":["toScreenX gives $p = \\dfrac{x - x_{\\min}}{x_{\\max} - x_{\\min}} W$.","toWorldX gives $x_{\\min} + \\dfrac{p}{W}(x_{\\max} - x_{\\min})$. Put $p$ in: $\\dfrac{p}{W} = \\dfrac{x - x_{\\min}}{x_{\\max} - x_{\\min}}$, so the result is $x_{\\min} + (x - x_{\\min}) = x$.","Solving $p = a x + b$ for $x$ gives $x = (p - b)/a$: an inverse exists because $a \\ne 0$, which holds whenever the window has some width."]},
    code: [{ append: `function toWorldX(px, view) {
  return view.xmin + (px / view.width) * (view.xmax - view.xmin)
}

function toWorldY(py, view) {
  return view.ymax - (py / view.height) * (view.ymax - view.ymin)
}` }],
    explain: [
      { code: 'function toWorldX(px, view) {', meaning: 'The reverse of toScreenX: from a pixel column back to an x value. A mouse gives pixels; the maths wants x.' },
      { code: '  return view.xmin + (px / view.width) * (view.xmax - view.xmin)', meaning: 'px ÷ width is the fraction across. Go that fraction of the way from xmin to xmax.' },
      { code: 'function toWorldY(py, view) {', meaning: 'The reverse of toScreenY, with the same flip: pixel 0 is the top, which is ymax.' },
      { code: '  return view.ymax - (py / view.height) * (view.ymax - view.ymin)', meaning: 'Rows count down from the top, so start at ymax and go down by that fraction.' },
    ],
    picture: `${FRAME}
for (let px = 0; px <= view.width; px = px + 32) {
  const x = toWorldX(px, view)
  dot(ctx, px, toScreenY(x / 2, view), colors.curves[0])
}`,
    tryIt: ['toWorldX(480, view)', 'toWorldY(0, view)', 'toWorldX(toScreenX(3.7, view), view)', 'toWorldY(toScreenY(-1.5, view), view)'],
    checks: [
      { call: 'toWorldX(320, view)', expect: 0, message: 'The middle column is x = 0.' },
      { call: 'toWorldX(480, view)', expect: 5, message: 'Column 480 is three quarters across: x = 5.' },
      { call: 'toWorldX(toScreenX(3.7, view), view)', expect: 3.7, message: 'toWorldX should undo toScreenX.' },
      { call: '[toWorldY(0, view), toWorldY(400, view)]', expect: [6.25, -6.25], message: 'Row 0 is ymax (the top); row = height is ymin.' },
    ],
    quiz: [
      { q: 'What is the inverse of "multiply by 3, then add 2"?', options: ['Subtract 2, then divide by 3', 'Divide by 3, then subtract 2', 'Multiply by −3, then subtract 2', 'Add 2, then multiply by 3'], answer: 0, why: 'Undo each step, last one first.' },
      { q: 'Why does a grapher need toWorldX?', options: ['To find the x of each pixel column, and of the mouse', 'To draw the axes', 'To pick tick steps', 'It does not'], answer: 0, why: 'The screen is made of columns; each one needs its x.' },
    ],
  },
  {
    id: 'gr-sample', module: M, title: 'Sampling: one x per column', minutes: 12,
    objective: 'Work out a function at evenly spaced columns across the screen, giving a list of points.',
    why: { title: 'A computer cannot draw every x', story: 'Between −10 and 10 there are infinitely many x. A screen has 640 columns. So a grapher works out f at a finite set of x and connects them. Choosing those x is called sampling, and how many you take decides whether a curve looks smooth or jagged.' },
    math: [
      'Take count + 1 evenly spaced columns from 0 to the width: column $p_i = \\frac{i}{\\text{count}} \\times \\text{width}$ for i = 0, 1, …, count. Turn each into x with toWorldX, and work out f(x).',
      'Each result is a point **(x, f(x))**: a **sample** of the function. We store each as a little list `[x, y]`.',
      'Slide the number of samples below. With only a handful, sin(x) looks like a zigzag, or even like a different, slower wave. That is called **aliasing**: too few samples to see the real shape. With one per pixel it looks smooth, because the gaps are smaller than the eye can see.',
    ],
    widget: 'samples',
    predict: { question: 'sample(f, view, 4) in the standard view uses which x values?', answer: 'Columns 0, 160, 320, 480 and 640, which are x = −10, −5, 0, 5 and 10.' },
    code: [{ append: `function sample(f, view, count) {
  const points = []
  for (let i = 0; i <= count; i = i + 1) {
    const x = toWorldX((i / count) * view.width, view)
    points.push([x, f(x)])
  }
  return points
}` }],
    explain: [
      { code: 'function sample(f, view, count) {', meaning: 'f is a function, such as one made by makeFunction. count is how many gaps between samples.' },
      { code: 'const points = []', meaning: 'The list of [x, y] pairs we are about to fill.' },
      { code: '  for (let i = 0; i <= count; i = i + 1) {', meaning: 'i runs from 0 to count, so there are count + 1 samples, one at each end.' },
      { code: '    const x = toWorldX((i / count) * view.width, view)', meaning: 'The i-th evenly spaced column, turned into x.' },
      { code: '    points.push([x, f(x)])', meaning: 'Store the point (x, f(x)) as a two-item list.' },
      { code: 'return points', meaning: 'count + 1 points from the left edge to the right edge.' },
    ],
    picture: `${FRAME}
const f = makeFunction("2sin(x)", "x")
for (const [x, y] of sample(f, view, 40)) {
  dot(ctx, toScreenX(x, view), toScreenY(y, view), colors.curves[0])
}`,
    tryIt: ['sample(x => x * 2, view, 4)', 'sample(makeFunction("x^2", "x"), view, 4)', 'sample(makeFunction("2sin(x)", "x"), view, 640).length'],
    checks: [
      { call: 'sample(x => x * 2, view, 4)', expect: [[-10, -20], [-5, -10], [0, 0], [5, 10], [10, 20]], message: 'Four gaps give five points, at x = −10, −5, 0, 5, 10, each paired with f(x).' },
      { call: 'sample(makeFunction("x^2", "x"), { xmin: 0, xmax: 2, width: 100 }, 2)', expect: [[0, 0], [1, 1], [2, 4]], message: 'Use the view you are given.' },
      { call: 'sample(x => 1, view, 640).length', expect: 641, message: 'count gaps means count + 1 points.' },
    ],
    quiz: [
      { q: 'What is aliasing?', options: ['Too few samples make a curve look like a different shape', 'Drawing two curves with the same name', 'A rounding error', 'Sampling too many points'], answer: 0, why: 'Between samples the computer knows nothing; fast wiggles can be missed or misread.' },
      { q: 'With 640 columns, why is one sample per column enough?', options: ['The gaps are then smaller than a pixel, so straight joins look smooth', 'Functions only change at pixels', 'More samples are impossible', 'It is not enough'], answer: 0, why: 'A screen cannot show detail smaller than one pixel anyway.' },
    ],
  },
  {
    id: 'gr-plot', module: M, title: 'Join the dots: your first curve', minutes: 12,
    objective: 'Draw a function as one path through a sample in every pixel column.',
    why: { title: 'From dots to a curve', story: 'Dots show where the function is, but a graph is a continuous line. Join neighbouring samples with short straight segments. With one sample per pixel, the segments are shorter than a pixel and the result looks perfectly curved. This is how every grapher draws.' },
    math: [
      'A smooth curve can be approximated by many short straight lines: a **polyline**. The shorter the pieces, the closer the fit. This idea, a curve as the limit of tiny straight pieces, is the heart of calculus, and we will meet it again with slopes and areas.',
      'In code, the pen moves to the first point, then draws a line to each next point in turn, and finally strokes the whole path at once.',
      '`for (const [x, y] of points)` takes each `[x, y]` pair apart into two names as it goes. That is called **destructuring**.',
    ],
    predict: { question: 'How many line segments make up a curve sampled at 641 points?', answer: '640: one between each neighbouring pair.' },
    code: [{ append: `function plotFunction(ctx, view, f, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  const points = sample(f, view, view.width)
  ctx.beginPath()
  ctx.moveTo(toScreenX(points[0][0], view), toScreenY(points[0][1], view))
  for (const [x, y] of points) ctx.lineTo(toScreenX(x, view), toScreenY(y, view))
  ctx.stroke()
}` }],
    explain: [
      { code: 'function plotFunction(ctx, view, f, color) {', meaning: 'Draw the graph of f across the whole view, in one colour.' },
      { code: 'ctx.strokeStyle = color', meaning: 'Each curve gets its own colour, so two graphs can be told apart.' },
      { code: 'ctx.lineWidth = 2.5', meaning: 'Thicker than the axes: the curve is what the reader came to see.' },
      { code: '  const points = sample(f, view, view.width)', meaning: 'One sample per pixel column.' },
      { code: 'ctx.beginPath()', meaning: 'One path for the whole curve, drawn with a single stroke at the end.' },
      { code: '  ctx.moveTo(toScreenX(points[0][0], view), toScreenY(points[0][1], view))', meaning: 'Put the pen down at the first point. points[0][0] is its x and points[0][1] its y.' },
      { code: '  for (const [x, y] of points) ctx.lineTo(toScreenX(x, view), toScreenY(y, view))', meaning: 'A line to every point in turn. Each is converted to pixels on the way.' },
      { code: '  ctx.stroke()', meaning: 'Draw the whole path in one go.' },
    ],
    picture: `${FRAME}
plotFunction(ctx, view, makeFunction("x^2/4 - 2", "x"), colors.curves[0])
plotFunction(ctx, view, makeFunction("2sin(x)", "x"), colors.curves[1])`,
    tryIt: ['plotFunction(ctx, view, makeFunction("x^3/20", "x"), colors.curves[2])', 'plotFunction(ctx, view, makeFunction("sqrt(x^2-4)", "x"), colors.curves[3])', 'plotFunction(ctx, view, makeFunction("tan(x)", "x"), colors.curves[4])'],
    checks: [
      { call: `record(ctx => plotFunction(ctx, view, x => x, "red")).filter(op => op[0] === "lineTo").length`, expect: 641, message: 'Draw a line to every one of the 641 samples (one per pixel, plus one).' },
      { call: `record(ctx => plotFunction(ctx, view, x => x, "red")).find(op => op[0] === "moveTo").slice(1)`, expect: [0, 400 - (-10 + 6.25) / 12.5 * 400], message: 'Start the path at the first sample, converted to pixels.' },
      { call: `record(ctx => plotFunction(ctx, view, x => x, "red")).filter(op => op[0] === "stroke").length`, expect: 1, message: 'Stroke once, after the whole path is planned.' },
    ],
    quiz: [
      { q: 'What is a polyline?', options: ['A chain of straight segments joined end to end', 'A curved line', 'A line with many colours', 'A set of dots'], answer: 0, why: 'Short enough segments look like a smooth curve.' },
      { q: 'Try the √(x² − 4) and tan(x) examples. What is wrong?', options: ['False lines bridge gaps and asymptotes', 'Nothing', 'They do not appear', 'They are upside down'], answer: 0, why: 'The next two steps fix exactly these.' },
    ],
  },
  {
    id: 'gr-gaps', module: M, title: 'Gaps: lift the pen', minutes: 12,
    objective: 'Leave a gap wherever the function has no value, instead of drawing a false bridge.',
    why: { title: 'A line that should not be there', story: 'Plot √(x² − 4): there is a flat line along the x-axis from −2 to 2. But √(x² − 4) has no value there: x² − 4 is negative. The canvas skipped the NaN points and joined the two ends anyway. A grapher must tell the truth about where a function exists.' },
    math: [
      'The **domain** of √(x² − 4) is all x with x² ≥ 4, that is x ≤ −2 or x ≥ 2. Between them the function does not exist, so the graph must have a **gap**.',
      'The rule: if a sample is not a finite number (NaN or ±Infinity), lift the pen. The next good sample starts a new piece with moveTo instead of lineTo.',
      'We keep track with a **flag**, a true/false variable: `penDown`. It is false at the start and after every bad sample, and true after every good one.',
    ],
    notation: [{ tex: t`\sqrt{x^2 - 4}\ \text{exists only for}\ |x| \ge 2`, say: 'The domain decides where the graph has pieces.' }],
    predict: { question: 'How many separate pieces should √(x² − 4) have in the standard view? And ln(x)?', answer: 'Two for √(x² − 4) (left and right). One for ln(x): it exists only for x > 0.' },
    code: [{ replace: 'plotFunction', code: `function plotFunction(ctx, view, f, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.beginPath()
  let penDown = false
  for (const [x, y] of sample(f, view, view.width)) {
    if (!Number.isFinite(y)) {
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
      { code: '  let penDown = false', meaning: 'A flag: is the pen touching the paper? At the start it is not.' },
      { code: 'for (const [x, y] of sample(f, view, view.width)) {', meaning: 'Walk along the sampled points, one per pixel column. `[x, y]` unpacks each pair.' },
      { code: '    if (!Number.isFinite(y)) {', meaning: 'Number.isFinite is false for NaN, Infinity and −Infinity: no value to draw.' },
      { code: '      continue', meaning: 'Skip the rest of the loop body and go on to the next sample, with the pen lifted.' },
      { code: 'const px = toScreenX(x, view)', meaning: 'Where this point goes on the canvas, across…' },
      { code: 'const py = toScreenY(y, view)', meaning: '…and down.' },
      { code: '    if (penDown) ctx.lineTo(px, py)', meaning: 'Pen down: carry the line on to this point.' },
      { code: '    else ctx.moveTo(px, py)', meaning: 'Pen up: move here without drawing, starting a new piece.' },
      { code: 'penDown = true', meaning: 'After any real point the pen is down, so the next point joins on.' },
    ],
    picture: `${FRAME}
plotFunction(ctx, view, makeFunction("sqrt(x^2-4)", "x"), colors.curves[0])
plotFunction(ctx, view, makeFunction("ln(x)", "x"), colors.curves[1])`,
    tryIt: ['plotFunction(ctx, view, makeFunction("sqrt(9-x^2)", "x"), colors.curves[2])', 'plotFunction(ctx, view, makeFunction("-sqrt(9-x^2)", "x"), colors.curves[2])', 'record(ctx => plotFunction(ctx, view, makeFunction("sqrt(x^2-4)", "x"), "red")).filter(op => op[0] === "moveTo").length'],
    checks: [
      { call: 'record(ctx => plotFunction(ctx, view, makeFunction("sqrt(x^2-4)", "x"), "red")).filter(op => op[0] === "moveTo").length', expect: 2, message: '√(x² − 4) should be drawn as two pieces: lift the pen where y is not finite.' },
      { call: `record(ctx => plotFunction(ctx, view, makeFunction("sqrt(x)", "x"), "red")).${SEGMENTS}.every(op => Number.isFinite(op[2]))`, expect: true, message: 'Never pass NaN or Infinity to moveTo or lineTo.' },
      { call: 'record(ctx => plotFunction(ctx, view, x => x, "red")).filter(op => op[0] === "lineTo").length', expect: 640, message: 'A function with no gaps is one moveTo and 640 lineTos.' },
    ],
    quiz: [
      { q: 'What is the domain of ln(x)?', options: ['x > 0', 'All x', 'x ≥ 0', 'x ≠ 0'], answer: 0, why: 'e to any power is positive, so only positive numbers have a logarithm.' },
      { q: 'What does `continue` do in a loop?', options: ['Skips to the next pass of the loop', 'Stops the loop', 'Repeats the same pass', 'Nothing'], answer: 0, why: 'The rest of the body is skipped for this sample only.' },
    ],
  },
  {
    id: 'gr-asymptotes', module: M, title: 'Asymptotes: do not join +∞ to −∞', minutes: 14,
    objective: 'Stop the pen from joining a huge positive value to a huge negative one across an asymptote.',
    why: { title: 'tan(x) has fake walls', story: 'Plot tan(x) and you get near-vertical lines at x ≈ ±1.57, ±4.71, ±7.85. Those lines are not part of the graph. The function shoots up to +∞ just left of π/2 and comes back from −∞ just right of it. No sample lands exactly on π/2, so every value is finite and the pen joins them.' },
    math: [
      'A **vertical asymptote** is an x where the function grows without limit. Approaching π/2 from the left, tan x → +∞; from the right, tan x → −∞. Mathematicians write $\\lim_{x \\to \\pi/2^-} \\tan x = +\\infty$. The widget shows 1/x doing the same at 0.',
      'Between two neighbouring pixels a real curve moves a little. Across an asymptote it jumps from far above the screen to far below. So the rule: if consecutive points are more than a whole screen height apart, lift the pen instead of drawing.',
      'This is a **heuristic**: a practical rule that is right almost always. A curve so steep it climbs a whole screen within one pixel looks vertical anyway, so nothing visible is lost.',
    ],
    notation: [{ tex: t`\lim_{x\to 0^-} \frac1x = -\infty \qquad \lim_{x\to 0^+} \frac1x = +\infty`, say: 'Different limits from the two sides: a vertical asymptote.' }],
    widget: 'asymptote',
    predict: { question: 'Where are the vertical asymptotes of 1/(x − 2), and of tan(x) between 0 and 2π?', answer: 'x = 2 for 1/(x − 2). For tan: π/2 ≈ 1.57 and 3π/2 ≈ 4.71, where cos x = 0.' },
    code: [{ replace: 'plotFunction', code: `function plotFunction(ctx, view, f, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.beginPath()
  let penDown = false
  let lastPy = 0
  for (const [x, y] of sample(f, view, view.width)) {
    if (!Number.isFinite(y)) {
      penDown = false
      continue
    }
    const px = toScreenX(x, view)
    const py = toScreenY(y, view)
    if (penDown && Math.abs(py - lastPy) < view.height) ctx.lineTo(px, py)
    else ctx.moveTo(px, py)
    penDown = true
    lastPy = py
  }
  ctx.stroke()
}` }],
    explain: [
      { code: '  let lastPy = 0', meaning: 'Remember the row of the previous point.' },
      { code: '    if (penDown && Math.abs(py - lastPy) < view.height) ctx.lineTo(px, py)', meaning: 'Only draw on if the jump from the last point is less than a whole screen. Math.abs gives the size of the jump, up or down.' },
      { code: '    lastPy = py', meaning: 'This point becomes the previous point for the next sample.' },
    ],
    picture: `${FRAME}
plotFunction(ctx, view, makeFunction("tan(x)", "x"), colors.curves[0])
plotFunction(ctx, view, makeFunction("1/(x-2)", "x"), colors.curves[1])`,
    tryIt: ['plotFunction(ctx, view, makeFunction("1/x^2", "x"), colors.curves[2])', 'plotFunction(ctx, view, makeFunction("x/(x^2-1)", "x"), colors.curves[3])', 'calculate("tan(1.57)")'],
    checks: [
      { call: `(() => { const ops = record(ctx => plotFunction(ctx, view, makeFunction("tan(x)", "x"), "red")).${SEGMENTS}; return ops.every((op, i) => op[0] === "moveTo" || Math.abs(op[2] - ops[i - 1][2]) < 400) })()`, expect: true, message: 'No drawn segment of tan(x) should be taller than the screen: lift the pen when |py − lastPy| ≥ height.' },
      { call: 'record(ctx => plotFunction(ctx, view, makeFunction("x^2/4-2", "x"), "red")).filter(op => op[0] === "moveTo").length', expect: 1, message: 'A smooth curve must still be one piece.' },
      { call: 'record(ctx => plotFunction(ctx, view, makeFunction("sqrt(x^2-4)", "x"), "red")).filter(op => op[0] === "moveTo").length', expect: 2, message: 'Keep the gap rule from the previous step.' },
    ],
    quiz: [
      { q: 'What happens to 1/x as x gets close to 0 from the right?', options: ['It grows without limit (→ +∞)', 'It gets close to 0', 'It gets close to 1', 'It becomes negative'], answer: 0, why: '1/0.1 = 10, 1/0.001 = 1000, …' },
      { q: 'Why is "jump bigger than the screen" a good test?', options: ['A real curve between neighbouring pixels never visibly jumps that far', 'It is exact', 'Asymptotes are always at the screen edge', 'It is the definition of an asymptote'], answer: 0, why: 'It is a heuristic, but anything it removes would look like a vertical line anyway.' },
    ],
  },
  {
    id: 'gr-draw-graph', module: M, title: 'The whole screen in one call', minutes: 12,
    objective: 'Draw background, grid, axes, labels and several functions with one function, and use it to see transformations.',
    why: { title: 'Every frame, redrawn', story: 'When you drag a graph, the calculator redraws the entire screen dozens of times a second. That needs one function that paints everything, in the right order, from a view and a list of functions. It is also the moment to look at families of curves side by side.' },
    math: [
      'Compare $f(x) = x^2/4$ with $f(x - 3)$ and $f(x) + 2$ in the picture. $f(x - 3)$ is the same curve **shifted 3 right**: it reaches each height 3 later. $f(x) + 2$ is shifted **2 up**: every height is 2 more.',
      'In general, $y = f(x - h) + k$ moves the graph h right and k up. The minus sign surprises people: x − 3 moves right because the curve needs x to be 3 bigger to produce the same output.',
      'The colours come from a list. `i % colors.curves.length` (the remainder after dividing) wraps round to the first colour after the last, so any number of functions get colours.',
    ],
    notation: [{ tex: t`y = f(x - h) + k \quad\text{moves the graph } h \text{ right and } k \text{ up}`, say: 'Translating a graph.' }],
    predict: { question: 'How does the graph of (x + 1)² − 3 compare with x²?', answer: 'Moved 1 left (x + 1 = x − (−1)) and 3 down. Its lowest point is (−1, −3).' },
    code: [{ append: `function drawGraph(ctx, view, functions) {
  ctx.fillStyle = colors.bg
  ctx.fillRect(0, 0, view.width, view.height)
  drawGrid(ctx, view)
  drawAxes(ctx, view)
  drawLabels(ctx, view)
  functions.forEach((f, i) => plotFunction(ctx, view, f, colors.curves[i % colors.curves.length]))
}` }],
    explain: [
      { code: 'function drawGraph(ctx, view, functions) {', meaning: 'The whole picture: background, grid, axes, labels, then every curve. This is what the Graphs page calls.' },
      { code: 'ctx.fillStyle = colors.bg', meaning: 'Paint the background first, which also wipes the previous frame.' },
      { code: '  ctx.fillRect(0, 0, view.width, view.height)', meaning: 'Paint over everything with the background colour: a clean sheet.' },
      { code: '  drawGrid(ctx, view)', meaning: 'Then the layers, bottom to top: grid, axes, labels, curves.' },
      { code: 'drawAxes(ctx, view)', meaning: 'Axes on top of the grid.' },
      { code: 'drawLabels(ctx, view)', meaning: 'Numbers on top of the axes.' },
      { code: '  functions.forEach((f, i) => plotFunction(ctx, view, f, colors.curves[i % colors.curves.length]))', meaning: 'forEach runs the arrow function for each item, with f the function and i its position. % is the remainder, so colours repeat after the last.' },
    ],
    picture: `const f = makeFunction("x^2/4", "x")
drawGraph(ctx, view, [f, x => f(x - 3), x => f(x) + 2])`,
    tryIt: ['drawGraph(ctx, view, [makeFunction("x^2", "x"), makeFunction("(x+1)^2-3", "x")])', 'drawGraph(ctx, view, [makeFunction("sin(x)", "x"), makeFunction("2sin(x)", "x"), makeFunction("sin(2x)", "x")])', 'drawGraph(ctx, view, [])'],
    checks: [
      { call: 'record(ctx => drawGraph(ctx, view, [])).find(op => op[0] === "fillRect").slice(1)', expect: [0, 0, 640, 400], message: 'Start by filling the whole canvas with colors.bg.' },
      { call: 'record(ctx => drawGraph(ctx, view, [x => x, x => -x])).filter(op => op[0] === "set" && op[1] === "strokeStyle").map(op => op[2]).slice(-2).every((c, i) => c === colors.curves[i])', expect: true, message: 'Plot each function with its own colour from colors.curves, after the grid and axes.' },
      { call: 'record(ctx => drawGraph(ctx, view, [x => x])).filter(op => op[0] === "fillText").length', expect: 16, message: 'Draw the labels too.' },
    ],
    quiz: [
      { q: 'Which moves the graph of f to the right by 2?', options: ['f(x − 2)', 'f(x + 2)', 'f(x) − 2', 'f(x) + 2'], answer: 0, why: 'The curve needs x to be 2 bigger to give the same output.' },
      { q: 'Why fill the background first?', options: ['To wipe the previous frame before drawing the new one', 'To make it faster', 'The grid needs it', 'It is not needed'], answer: 0, why: 'Without it, every redraw would pile on top of the last.' },
    ],
  },
  {
    id: 'gr-pan', module: M, title: 'Pan: slide the window', minutes: 14,
    objective: 'Move the view by a distance in x and y, and turn a mouse drag in pixels into that distance.',
    why: { title: 'The interesting part is off-screen', story: 'Where does x³ − 12x turn round? Part of it is off the top of the screen. Dragging the graph slides the window over the plane. The curve does not move at all; our view of it does.' },
    math: [
      'Moving every point by the same amount is a **translation**. To slide the window right by 2, add 2 to both xmin and xmax. Its width stays the same, so the scale does not change.',
      'A drag reports pixels. Dragging the paper to the right means looking further **left**, so the window moves the opposite way: $\\Delta x = -\\Delta p_x \\times \\frac{x_{max} - x_{min}}{\\text{width}}$, using units per pixel, the reciprocal of pixels per unit.',
      'For y the canvas is flipped again: dragging down (positive pixels) means looking further **up**, so Δy has a plus sign. Drag the live graph below: it runs the reference version of this step\'s code.',
    ],
    notation: [{ tex: t`\Delta x = -\Delta p_x \cdot \frac{x_{\max} - x_{\min}}{\text{width}} \qquad \Delta y = +\Delta p_y \cdot \frac{y_{\max} - y_{\min}}{\text{height}}`, say: 'A drag in pixels, as a move of the window in units.' }],
    widget: 'live-graph',
    predict: { question: 'In the standard view (32 pixels per unit), you drag the graph 64 pixels to the right. What are the new xmin and xmax?', answer: 'The window moves 2 units left: xmin = −12, xmax = 8.' },
    code: [{ append: `function pan(view, dx, dy) {
  return {
    xmin: view.xmin + dx, xmax: view.xmax + dx,
    ymin: view.ymin + dy, ymax: view.ymax + dy,
    width: view.width, height: view.height,
  }
}

function dragView(view, dpx, dpy) {
  const dx = -dpx * (view.xmax - view.xmin) / view.width
  const dy = dpy * (view.ymax - view.ymin) / view.height
  return pan(view, dx, dy)
}` }],
    explain: [
      { code: 'function pan(view, dx, dy) {', meaning: 'Slide the window over the plane by dx across and dy up. A new view comes back; the old one is not changed.' },
      { code: '  return {', meaning: 'pan returns a new view and leaves the old one unchanged. That makes undo, and comparing before with after, easy.' },
      { code: '    xmin: view.xmin + dx, xmax: view.xmax + dx,', meaning: 'Both edges move by the same amount: a translation, no change of scale.' },
      { code: 'ymin: view.ymin + dy, ymax: view.ymax + dy,', meaning: 'The same for y: both edges move together.' },
      { code: 'width: view.width, height: view.height,', meaning: 'The canvas size stays the same; only the part of the plane it shows moves.' },
      { code: 'function dragView(view, dpx, dpy) {', meaning: 'Turn a mouse drag in pixels into a pan in world units.' },
      { code: '  const dx = -dpx * (view.xmax - view.xmin) / view.width', meaning: 'Pixels times units-per-pixel gives units. The minus sign: dragging the paper right shows what is to the left.' },
      { code: '  const dy = dpy * (view.ymax - view.ymin) / view.height', meaning: 'For y no minus sign: canvas rows count downwards, which already flips the direction.' },
      { code: 'return pan(view, dx, dy)', meaning: 'Now it is an ordinary pan.' },
    ],
    picture: `const moved = dragView(view, 64, -96)
drawGraph(ctx, moved, [makeFunction("x^3/8 - 3x/2", "x")])`,
    tryIt: ['pan(view, 2, -1)', 'dragView(view, 64, 0)', 'dragView(view, 0, 32)', 'drawGraph(ctx, pan(view, 5, 3), [makeFunction("x^3/8 - 3x/2", "x")])'],
    checks: [
      { call: 'pan(view, 2, -1)', expect: { xmin: -8, xmax: 12, ymin: -7.25, ymax: 5.25, width: 640, height: 400 }, message: 'pan should add dx to both x edges and dy to both y edges, keeping width and height.' },
      { call: 'dragView(view, 64, 0)', expect: { xmin: -12, xmax: 8, ymin: -6.25, ymax: 6.25, width: 640, height: 400 }, message: 'Dragging 64 pixels right moves the window 2 units left.' },
      { call: 'dragView(view, 0, 32)', expect: { xmin: -10, xmax: 10, ymin: -5.25, ymax: 7.25, width: 640, height: 400 }, message: 'Dragging 32 pixels down moves the window 1 unit up.' },
      { call: '(() => { const v = { ...view }; pan(v, 1, 1); return v.xmin })()', expect: -10, message: 'pan must not change the view it is given: return a new object.' },
    ],
    quiz: [
      { q: 'You drag a graph upwards. Which way does the window move?', options: ['Down: you see lower y values', 'Up', 'Left', 'It does not move'], answer: 0, why: 'The paper goes up, so what was below comes into view.' },
      { q: 'Does panning change the scale (units per pixel)?', options: ['No: both edges move by the same amount', 'Yes, it doubles', 'Only for y', 'Only near the origin'], answer: 0, why: 'xmax − xmin is unchanged by a translation.' },
    ],
  },
  {
    id: 'gr-zoom', module: M, title: 'Zoom about the mouse', minutes: 14,
    objective: 'Scale the window about a chosen point, so the point under the mouse stays put.',
    why: { title: 'Zoom into a crossing point', story: 'Two curves seem to cross near x = 1.3. To read it properly you zoom in on that spot. A zoom that always scales about the centre would push your spot off the screen; good graphers keep the point under the mouse fixed.' },
    math: [
      'Zooming by a factor k **about a point c** moves every edge so that its distance from c is multiplied by k: $x_{min}^{new} = c + (x_{min} - c)\\,k$. This is a **dilation** (a scaling) about c.',
      'c itself does not move: $c + (c - c)k = c$. So the point under the mouse stays under the mouse. k < 1 zooms in (the window shrinks), k > 1 zooms out.',
      'Zooming in by 2 then out by 2 gets you back exactly: $k$ and $1/k$ undo each other. Scroll on the live graph, or press + and −, to try it.',
    ],
    notation: [{ tex: t`x' = c + (x - c)\,k`, say: 'Scaling by k about the point c.' }],
    widget: 'live-graph',
    predict: { question: 'Zoom the standard view by k = 0.5 about x = 4. What are the new xmin and xmax?', answer: 'xmin = 4 + (−14)(0.5) = −3, xmax = 4 + 6(0.5) = 7. The window halved, and 4 is in the same place, 70% of the way across.' },
    proof: {"title":"Zooming keeps the centre still","claim":"zoom(view, k, cx, cy) leaves the point (cx, cy) at the same pixel.","steps":["Each edge moves to $c + (\\text{edge} - c)k$: its distance from $c$ is multiplied by $k$.","So the fraction of the window to the left of $c$ is $\\dfrac{(c - x_{\\min})k}{(x_{\\max} - x_{\\min})k} = \\dfrac{c - x_{\\min}}{x_{\\max} - x_{\\min}}$, the same as before: the $k$ cancels.","Same fraction, same pixel column. That is why zooming with the mouse wheel feels anchored to the pointer."]},
    code: [{ append: `function zoom(view, k, cx, cy) {
  return {
    xmin: cx + (view.xmin - cx) * k, xmax: cx + (view.xmax - cx) * k,
    ymin: cy + (view.ymin - cy) * k, ymax: cy + (view.ymax - cy) * k,
    width: view.width, height: view.height,
  }
}` }],
    explain: [
      { code: 'function zoom(view, k, cx, cy) {', meaning: 'Scale the window by k about the point (cx, cy). k below 1 zooms in; above 1 zooms out.' },
      { code: 'return {', meaning: 'A new view, as pan returns.' },
      { code: '    xmin: cx + (view.xmin - cx) * k, xmax: cx + (view.xmax - cx) * k,', meaning: 'How far each edge is from the centre, times k, measured from the centre again.' },
      { code: '    ymin: cy + (view.ymin - cy) * k, ymax: cy + (view.ymax - cy) * k,', meaning: 'The same for y, about cy. Using the same k for both keeps circles round.' },
      { code: 'width: view.width, height: view.height,', meaning: 'The canvas size does not change when zooming.' },
    ],
    picture: `const near = zoom(view, 0.35, 1.3, 0.4)
drawGraph(ctx, near, [makeFunction("x^2/4", "x"), makeFunction("cos(x)", "x")])`,
    tryIt: ['zoom(view, 0.5, 0, 0)', 'zoom(view, 0.5, 4, 0)', 'toScreenX(4, zoom(view, 0.5, 4, 0))', 'drawGraph(ctx, zoom(view, 4, 0, 0), [makeFunction("x^2/4", "x"), makeFunction("cos(x)", "x")])'],
    checks: [
      { call: 'zoom(view, 0.5, 0, 0)', expect: { xmin: -5, xmax: 5, ymin: -3.125, ymax: 3.125, width: 640, height: 400 }, message: 'Zooming by 0.5 about the origin halves every edge.' },
      { call: '[zoom(view, 0.5, 4, 0).xmin, zoom(view, 0.5, 4, 0).xmax]', expect: [-3, 7], message: 'About x = 4: xmin = 4 + (−10 − 4)(0.5) = −3.' },
      { call: '[toScreenX(4, view), toScreenX(4, zoom(view, 0.5, 4, 2))]', expect: [448, 448], message: 'The zoom centre must stay on the same pixel.' },
      { call: '(() => { const v = zoom(zoom(view, 0.5, 2, 1), 2, 2, 1); return [v.xmin, v.ymax] })()', expect: [-10, 6.25], message: 'Zooming by 0.5 then by 2 about the same point should get back the start.' },
    ],
    quiz: [
      { q: 'Zooming by k = 2 about c does what?', options: ['Doubles the window around c: zooms out', 'Zooms in', 'Moves c', 'Doubles only x'], answer: 0, why: 'Every edge ends up twice as far from c.' },
      { q: 'Which point does not move in a zoom about c?', options: ['c', 'The origin', 'The top-left corner', 'None'], answer: 0, why: 'c + (c − c)k = c.' },
    ],
  },
  {
    id: 'gr-trace', module: M, title: 'Trace: read a point off the curve', minutes: 12,
    objective: 'Find the point on a curve under the mouse, mark it, and label it with its coordinates.',
    why: { title: 'What is the value right here?', story: 'Every graphing calculator has a trace mode: move along the curve and it tells you the coordinates. It is the bridge between the picture and the numbers, and every tool in the next module, roots, maximums, slopes, builds on it.' },
    math: [
      'A point is on the graph of f exactly when it is **(x, f(x))**. So the mouse column gives x (with toWorldX), f gives y, and toScreenY says where to draw the marker.',
      'For the label we round to 2 decimal places with `toFixed(2)`. Rounding only changes what is shown, not the number itself.',
      'Hover over the live graph to trace. Notice how the y value changes fastest where the curve is steepest: that rate of change is the next module\'s big idea.',
    ],
    widget: 'live-graph',
    predict: { question: 'Tracing x²/4 at pixel column 384 in the standard view: what label appears?', answer: 'Column 384 is x = 2, and 2²/4 = 1, so (2.00, 1.00).' },
    explainBack: {"prompt":"Explain how the graph of y = 1/x is drawn without a false vertical line through x = 0.","model":"plotFunction samples one x per pixel column and joins neighbouring points with lines. Near x = 0, 1/x is huge: one sample is far above the window and the next far below. Joining them would draw a vertical line that is not part of the graph. So before joining, plotFunction checks how far the pen would jump: if the jump is more than the height of the canvas, it lifts the pen (moveTo) instead of drawing (lineTo). Values that are not finite numbers, such as 1/0 or sqrt(−1), lift the pen too."},
    code: [{ append: `function traceAt(f, view, px) {
  const x = toWorldX(px, view)
  const y = f(x)
  return { x: x, y: y, px: px, py: toScreenY(y, view) }
}

function drawTrace(ctx, view, f, px) {
  const p = traceAt(f, view, px)
  if (!Number.isFinite(p.y)) return
  dot(ctx, p.px, p.py, colors.ink)
  ctx.fillStyle = colors.ink
  ctx.fillText('(' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ')', p.px + 8, p.py - 8)
}` }],
    explain: [
      { code: 'function traceAt(f, view, px) {', meaning: 'What is on the curve at this pixel column? The answer for the trace cursor.' },
      { code: '  const x = toWorldX(px, view)', meaning: 'The mouse column, as an x.' },
      { code: 'const y = f(x)', meaning: 'The curve\'s height there.' },
      { code: '  return { x: x, y: y, px: px, py: toScreenY(y, view) }', meaning: 'Everything needed: the point in units, and where it is on screen.' },
      { code: 'function drawTrace(ctx, view, f, px) {', meaning: 'Draw the trace cursor: a dot on the curve and its coordinates.' },
      { code: 'const p = traceAt(f, view, px)', meaning: 'Find the point first.' },
      { code: '  if (!Number.isFinite(p.y)) return', meaning: 'Outside the domain there is nothing to mark.' },
      { code: 'dot(ctx, p.px, p.py, colors.ink)', meaning: 'Mark it with a dot.' },
      { code: 'ctx.fillStyle = colors.ink', meaning: 'The label in the same ink as the dot.' },
      { code: "  ctx.fillText('(' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ')', p.px + 8, p.py - 8)", meaning: 'toFixed(2) writes a number with exactly 2 decimal places. The label sits just up and right of the dot.' },
    ],
    picture: `const f = makeFunction("x^2/4", "x")
drawGraph(ctx, view, [f])
drawTrace(ctx, view, f, 384)
drawTrace(ctx, view, f, 160)`,
    tryIt: ['traceAt(makeFunction("x^2/4", "x"), view, 384)', 'drawTrace(ctx, view, makeFunction("x^2/4", "x"), 560)', 'traceAt(makeFunction("sqrt(x)", "x"), view, 100)'],
    checks: [
      { call: 'traceAt(x => x * x, view, 384)', expect: { x: 2, y: 4, px: 384, py: 72 }, message: 'At column 384, x = 2 and y = 4, which is row 72.' },
      { call: 'record(ctx => drawTrace(ctx, view, x => x * x, 384)).find(op => op[0] === "fillText").slice(1)', expect: ['(2.00, 4.00)', 392, 64], message: 'Label "(2.00, 4.00)" at 8 pixels right of and above the point.' },
      { call: 'record(ctx => drawTrace(ctx, view, x => Math.sqrt(x), 100)).length', expect: 0, message: 'Draw nothing where f has no value.' },
    ],
    quiz: [
      { q: 'When is the point (a, b) on the graph of f?', options: ['When b = f(a)', 'When a = f(b)', 'When a = b', 'Always'], answer: 0, why: 'The graph is every point (x, f(x)).' },
      { q: 'What does (2.567).toFixed(2) give?', options: ['"2.57"', '"2.56"', '2.567', '"2.6"'], answer: 0, why: 'Rounded to 2 decimal places, as text.' },
    ],
  },
]
