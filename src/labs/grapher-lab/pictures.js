// Pictures for steps whose lesson had none. Each is picture code, like a step's own `picture`:
// the lab runs it after the learner's code, so it draws with the learner's own functions.
// curriculum.js gives a step its picture from here when the step file has none.
// Each picture shows the step's idea, with a caption saying what to look at.

// Small drawing helpers that many pictures share. They are part of the picture code the
// learner can read, so they stay short.
// caption(text): a line of text along the bottom. dot(x, y, color): a filled point.
// level(y, text): a dashed horizontal line with a label. panels(n, draw): n side-by-side
// graphs, each drawn by draw(view, i) with its own narrower view.
import { NET, CITY } from './steps/graphs.js'

const HELP = `const caption = text => {
  ctx.font = '15px sans-serif'; ctx.textAlign = 'left'
  const lines = [''], words = text.split(' ')
  for (const word of words) { const next = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + word : word; if (ctx.measureText(next).width > view.width - 24) lines.push(word); else lines[lines.length - 1] = next }
  const top = view.height - 20 * lines.length - 10
  ctx.fillStyle = colors.bg; ctx.globalAlpha = 0.92; ctx.fillRect(0, top, view.width, view.height - top); ctx.globalAlpha = 1
  ctx.fillStyle = colors.text; lines.forEach((line, i) => ctx.fillText(line, 12, top + 20 * i + 19))
}
const dot = (x, y, color, v = view) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(toScreenX(x, v), toScreenY(y, v), 4, 0, 2 * Math.PI); ctx.fill() }
const level = (y, text, color = colors.ink, v = view) => { const py = toScreenY(y, v); ctx.strokeStyle = color; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(v.width, py); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = color; ctx.font = '13px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(text, v.width - 8, py - 6) }
const panels = (n, draw) => {
  const w = view.width / n
  ctx.fillStyle = colors.axis; ctx.fillRect(0, 0, view.width, view.height)
  for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(i * w, 0); ctx.beginPath(); ctx.rect(0, 0, w - 3, view.height); ctx.clip(); draw({ ...view, width: w - 3 }, i); ctx.restore() }
}
const title = (text, v, color = colors.ink) => {
  const lines = String(text).split('\\n')
  ctx.fillStyle = colors.bg; ctx.globalAlpha = 0.92; ctx.fillRect(0, 0, v.width, 10 + 20 * lines.length); ctx.globalAlpha = 1
  ctx.textAlign = 'center'; lines.forEach((line, i) => { ctx.font = i ? '14px sans-serif' : 'bold 15px sans-serif'; ctx.fillStyle = i ? colors.text : color; ctx.fillText(line, v.width / 2, 21 + 20 * i) })
}
const key = items => {
  ctx.font = '14px sans-serif'; ctx.textAlign = 'left'
  const w = Math.max(...items.map(([text]) => ctx.measureText(text).width)) + 40
  ctx.fillStyle = colors.bg; ctx.globalAlpha = 0.92; ctx.fillRect(8, 8, w, 10 + 20 * items.length); ctx.globalAlpha = 1
  items.forEach(([text, color], i) => { ctx.fillStyle = color; ctx.fillRect(16, 19 + 20 * i, 16, 4); ctx.fillStyle = colors.text; ctx.fillText(text, 40, 26 + 20 * i) })
}
const shade = (f, a, b, color, v = view) => drawRiemann(ctx, v, f, a, b, 200, 0.5, color)
const bar = (x, y, color, v = view, w = 0.6) => { ctx.fillStyle = color; ctx.globalAlpha = 0.75; ctx.fillRect(toScreenX(x - w / 2, v), toScreenY(Math.max(y, 0), v), toScreenX(x + w / 2, v) - toScreenX(x - w / 2, v), Math.abs(toScreenY(y, v) - toScreenY(0, v))); ctx.globalAlpha = 1 }
const arrow = ([x0, y0], [dx, dy], color, v = view, label = '') => {
  const a = [toScreenX(x0, v), toScreenY(y0, v)], b = [toScreenX(x0 + dx, v), toScreenY(y0 + dy, v)], angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - 11 * Math.cos(angle - 0.4), b[1] - 11 * Math.sin(angle - 0.4)); ctx.lineTo(b[0] - 11 * Math.cos(angle + 0.4), b[1] - 11 * Math.sin(angle + 0.4)); ctx.fill()
  if (label) { ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(label, b[0] + 6, b[1] - 6) }
}
const poly = (points, color, v = view, alpha = 0.25) => { ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(toScreenX(x, v), toScreenY(y, v)) : ctx.moveTo(toScreenX(x, v), toScreenY(y, v)))); ctx.closePath(); ctx.fillStyle = color; ctx.globalAlpha = alpha; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1 }
const rowLine = ([a, b, c], color, v = view) => { if (Math.abs(b) > 1e-12) drawLineThrough(ctx, v, 0, c / b, -a / b, color); else { const px = toScreenX(c / a, v); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, v.height); ctx.stroke(); ctx.lineWidth = 1 } }
const matrixText = (M, x, y, color = colors.ink) => { ctx.font = '15px monospace'; ctx.textAlign = 'right'; ctx.fillStyle = color; M.forEach((row, i) => row.forEach((n, j) => ctx.fillText(String(Number(n.toFixed(3))), x + 64 * (j + 1), y + 22 * i))) }
const blank = (v = view) => { ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, v.width, v.height) }
const box = (text, x, y, color, w = 0, h = 28) => {
  ctx.font = '15px monospace'; const width = w || ctx.measureText(String(text)).width + 18
  ctx.fillStyle = color; ctx.globalAlpha = 0.22; ctx.fillRect(x, y, width, h); ctx.globalAlpha = 1
  ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, width, h); ctx.lineWidth = 1
  ctx.fillStyle = colors.ink; ctx.textAlign = 'center'; ctx.fillText(String(text), x + width / 2, y + h / 2 + 5)
  return width
}
const pxArrow = (x0, y0, x1, y1, color, gap = 0) => {
  const angle = Math.atan2(y1 - y0, x1 - x0), ex = x1 - gap * Math.cos(angle), ey = y1 - gap * Math.sin(angle)
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + gap * Math.cos(angle), y0 + gap * Math.sin(angle)); ctx.lineTo(ex, ey); ctx.stroke(); ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 10 * Math.cos(angle - 0.4), ey - 10 * Math.sin(angle - 0.4)); ctx.lineTo(ex - 10 * Math.cos(angle + 0.4), ey - 10 * Math.sin(angle + 0.4)); ctx.fill()
}
const tree = (node, kids, name, tint, x0 = 10, x1 = view.width - 10, y = 56, dy = 62) => {
  const leaves = n => { const k = kids(n); return k.length ? k.reduce((s, c) => s + leaves(c), 0) : 1 }
  const place = (n, a, b, depth) => {
    const x = (a + b) / 2, top = y + depth * dy
    let at = a
    kids(n).forEach(c => { const w = (b - a) * leaves(c) / leaves(n), cx = place(c, at, at + w, depth + 1); ctx.strokeStyle = colors.axis; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, top + 14); ctx.lineTo(cx, top + dy - 14); ctx.stroke(); ctx.lineWidth = 1; at += w })
    ctx.font = '15px monospace'; const text = String(name(n)), w = ctx.measureText(text).width + 18
    ctx.fillStyle = colors.bg; ctx.fillRect(x - w / 2, top - 14, w, 28)
    box(text, x - w / 2, top - 14, tint(n), w)
    return x
  }
  place(node, x0, x1, 0)
}
const segment = ([x0, y0], [x1, y1], color, v = view, width = 2) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(toScreenX(x0, v), toScreenY(y0, v)); ctx.lineTo(toScreenX(x1, v), toScreenY(y1, v)); ctx.stroke(); ctx.lineWidth = 1 }
const mat = M => '[' + M.map(r => (Array.isArray(r) ? mat(r) : String(Number(r.toFixed(2))).replace('-', '−'))).join(', ') + ']'
const tag = (text, px, py, color, align = 'left') => {
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = align; const w = ctx.measureText(text).width, x = align === 'center' ? px - w / 2 : align === 'right' ? px - w : px
  ctx.fillStyle = colors.bg; ctx.globalAlpha = 0.85; ctx.fillRect(x - 3, py - 14, w + 6, 19); ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fillText(text, px, py)
}
`
const show = value => `(typeof (${value}) === 'number' ? Number((${value}).toFixed(4)) : (${value}))`

// An integrand f and the learner's antiderivative F, with F's tangent at x = a: its slope is f(a).
const antiPicture = (text, a, [xmin, xmax, ymin, ymax], note) => `${HELP}const F = makeFunction(integrate('${text}', 'x'), 'x'), f = makeFunction('${text}', 'x')
const v = { ...view, xmin: ${xmin}, xmax: ${xmax}, ymin: ${ymin}, ymax: ${ymax} }
drawGraph(ctx, v, [f, F])
drawTangent(ctx, v, F, ${a}, colors.curves[2])
dot(${a}, f(${a}), colors.curves[0], v)
key([['f(x) = ${text}', colors.curves[0]], ['F = integrate(f): ' + integrate('${text}', 'x'), colors.curves[1]], ['F\\'s tangent at x = ${a}: slope ' + ${show(`f(${a})`)} + ' = f(${a})', colors.curves[2]]])
caption('${note}')`

const ALL = {
  // Module 7: limits and continuity
  'gr-approach': `${HELP}const f = x => Math.sin(x) / x
const v = { ...view, xmin: -0.12, xmax: 0.12, ymin: 0.9965, ymax: 1.0008 }
drawGraph(ctx, v, [f])
level(1, 'heading for 1', colors.curves[1], v)
approach(f, 0).forEach(([xl, yl, xr, yr]) => { dot(xl, yl, colors.curves[2], v); dot(xr, yr, colors.curves[3], v) })
caption('approach(sin x / x, 0): points from the left (green) and right (purple) close in on 1. f(0) itself is never used.')`,

  'gr-one-sided': `${HELP}const v = { ...view, xmin: -1, xmax: 6, ymin: -1, ymax: 5.5 }
drawGraph(ctx, v, [Math.floor])
const left = leftLimit(Math.floor, 3), right = rightLimit(Math.floor, 3)
level(left, 'leftLimit(floor, 3) = ' + ${show('left')}, colors.curves[2], v)
level(right, 'rightLimit(floor, 3) = ' + ${show('right')}, colors.curves[3], v)
dot(3, right, colors.curves[3], v)
caption('Coming from the left, floor sits at 2 up to x = 3. From the right it is already 3. Two different answers.')`,

  'gr-limit': `${HELP}const cases = [['sin x / x at 0', x => Math.sin(x) / x], ['sign x at 0', Math.sign], ['1 / x² at 0', x => 1 / (x * x)]]
panels(3, (v, i) => {
  const [name, f] = cases[i]
  const pv = { ...v, xmin: -3, xmax: 3, ymin: -2, ymax: 4 }
  drawGraph(ctx, pv, [f])
  title('limit = ' + ${show('limit(f, 0)')} + '\\n' + name, pv)
})
caption('Both sides agree on 1 · the sides disagree (NaN: no limit) · both sides grow without bound (Infinity).')`,

  'gr-limit-infinity': `${HELP}const f = x => (3 * x * x + 1) / (x * x - 5)
const v = { ...view, xmin: -40, xmax: 40, ymin: -4, ymax: 10 }
drawGraph(ctx, v, [f])
const L = limitAtInfinity(f)
level(L, 'limitAtInfinity = ' + ${show('L')}, colors.curves[1], v)
caption('(3x² + 1)/(x² − 5): far out, only the x² terms matter, so the graph levels off at 3/1 = 3.')`,

  'gr-continuity': `${HELP}const cases = [['x² at 3', x => x * x, 3], ['floor at 2', Math.floor, 2], ['sin x / x at 0', x => Math.sin(x) / x, 0]]
panels(3, (v, i) => {
  const [name, f, a] = cases[i]
  const pv = { ...v, xmin: a - 3, xmax: a + 3, ymin: -2, ymax: 10 }
  if (i === 2) { pv.ymin = -0.6; pv.ymax = 1.6 }
  drawGraph(ctx, pv, [f])
  const ok = isContinuousAt(f, a)
  title((ok ? 'continuous' : 'not continuous') + '\\n' + name, pv, ok ? colors.curves[2] : colors.curves[1])
  ctx.strokeStyle = colors.axis; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(toScreenX(a, pv), 30); ctx.lineTo(toScreenX(a, pv), pv.height); ctx.stroke(); ctx.setLineDash([])
})
caption('Continuous means the limit exists AND equals f(a): you could draw through a without lifting the pen.')`,

  'gr-discontinuity': `${HELP}const names = ['(x² − 1)/(x − 1)', 'floor x', '1/(x − 1)²', 'x²']
const cases = [[x => (x * x - 1) / (x - 1), 1], [x => Math.floor(x), 1], [x => 1 / (x - 1) ** 2, 1], [x => x * x, 1]]
panels(4, (v, i) => {
  const [f, a] = cases[i]
  const pv = { ...v, xmin: -1, xmax: 3, ymin: -1.5, ymax: 4.5 }
  drawGraph(ctx, pv, [f])
  if (i === 0) drawHole(ctx, pv, 1, 2, colors.curves[0])
  title(discontinuity(f, a) + '\\n' + names[i], pv)
})
caption('At x = 1: a hole that one point would fill · a jump · a vertical asymptote · no break at all.')`,

  'gr-differentiable': `${HELP}const cases = [['x² at 1', x => x * x, 1], ['|x| at 0', Math.abs, 0], ['∛x at 0', Math.cbrt, 0]]
panels(3, (v, i) => {
  const [name, f, a] = cases[i]
  const pv = { ...v, xmin: a - 2.5, xmax: a + 2.5, ymin: f(a) - 2, ymax: f(a) + 3 }
  drawGraph(ctx, pv, [f])
  const ok = isDifferentiableAt(f, a)
  if (i === 0) drawTangent(ctx, pv, f, a, colors.curves[1])
  if (i === 1) { drawLineThrough(ctx, pv, 0, 0, -1, colors.curves[2]); drawLineThrough(ctx, pv, 0, 0, 1, colors.curves[3]) }
  title((ok ? 'has a slope' : 'no slope') + '\\n' + name, pv, ok ? colors.curves[2] : colors.curves[1])
})
caption('A smooth curve has one tangent. A corner has two (slopes −1 and 1). A cusp like ∛x goes vertical: infinite slope.')`,

  // Module 8: the shape of a graph
  'gr-second-derivative': `${HELP}const f = x => x ** 3 - 3 * x
const v = { ...view, xmin: -3, xmax: 3, ymin: -8, ymax: 8 }
drawGraph(ctx, v, [f, x => derivative(f, x), x => secondDerivative(f, x)])
key([['f(x) = x³ − 3x', colors.curves[0]], ['f′: its slope', colors.curves[1]], ['f″ = secondDerivative: the slope of f′', colors.curves[2]]])
caption('Where f′ is climbing, f″ is above 0; where f′ is falling, f″ is below 0. f″ crosses 0 at x = 0, where f′ bottoms out.')`,

  'gr-concavity': `${HELP}const f = x => x ** 3 - 3 * x
const v = { ...view, xmin: -3, xmax: 3, ymin: -6, ymax: 6 }
drawGraph(ctx, v, [])
for (let px = 0; px < v.width; px += 4) {
  const up = concavity(f, toWorldX(px, v)) === 'up'
  ctx.fillStyle = up ? colors.curves[2] : colors.curves[1]; ctx.globalAlpha = 0.12; ctx.fillRect(px, 0, 4, v.height); ctx.globalAlpha = 1
}
plotFunction(ctx, v, f, colors.curves[0])
title('concavity(f, x) at every column: cap (down) on the left, cup (up) on the right', v)
caption('Red: f″ < 0, the curve bends like a cap and its tangents sit above it. Green: f″ > 0, a cup with tangents below.')`,

  'gr-inflections': `${HELP}const f = x => x ** 4 - 6 * x * x
const v = { ...view, xmin: -3.2, xmax: 3.2, ymin: -12, ymax: 6 }
drawGraph(ctx, v, [f])
inflections(f, v).forEach(x => { drawTangent(ctx, v, f, x, colors.curves[1]); dot(x, f(x), colors.curves[1], v) })
caption('x⁴ − 6x² changes from cup to cap to cup. At each inflection point the tangent line crosses the curve instead of staying on one side.')`,

  'gr-max-on': `${HELP}const f = x => x * (12 - 2 * x) ** 2
const v = { ...view, xmin: -0.6, xmax: 6.6, ymin: -25, ymax: 160 }
drawGraph(ctx, v, [f])
const best = maxOn(f, 0, 6)
dot(0, f(0), colors.curves[3], v); dot(6, f(6), colors.curves[3], v)
dot(best.x, best.y, colors.curves[1], v)
level(best.y, 'maxOn: x = ' + ${show('best.x')} + ', volume ' + ${show('best.y')}, colors.curves[1], v)
caption('An open box from a 12 × 12 sheet, cutting squares of side x. The best point is where the slope is 0, or at an end (purple) of [0, 6].')`,

  'gr-min-on': `${HELP}const f = x => x + 1 / x
const v = { ...view, xmin: -0.5, xmax: 6, ymin: -1, ymax: 7 }
drawGraph(ctx, v, [f])
const low = minOn(f, 0.1, 10)
dot(low.x, low.y, colors.curves[1], v)
level(low.y, 'minOn: (' + ${show('low.x')} + ', ' + ${show('low.y')} + ')', colors.curves[1], v)
caption('A number plus its reciprocal is never below 2. minOn is maxOn of −f: the lowest point of f is the highest point of −f.')`,

  'gr-lhopital': `${HELP}const f = x => Math.exp(x) - 1, g = x => x
const v = { ...view, xmin: -1.6, xmax: 1.6, ymin: -1.4, ymax: 2.4 }
drawGraph(ctx, v, [f, g, x => f(x) / g(x)])
drawTangent(ctx, v, f, 0, colors.curves[3])
level(lhopital(f, g, 0), 'lhopital = ' + ${show('lhopital(f, g, 0)')}, colors.curves[2], v)
key([['f = eˣ − 1', colors.curves[0]], ['g = x', colors.curves[1]], ['f / g', colors.curves[2]]])
caption('Both f and g pass through 0 at x = 0, so f/g is 0/0 there. Near 0 each is close to its tangent line, so f/g is close to the ratio of slopes, 1/1.')`,

  // Module 9: areas
  'gr-trapezoid': `${HELP}const f = Math.sin, n = 4, a = 0, b = Math.PI
const v = { ...view, xmin: -0.4, xmax: 3.6, ymin: -0.4, ymax: 1.4 }
drawGraph(ctx, v, [f])
const h = (b - a) / n
for (let i = 0; i < n; i++) {
  const x0 = a + i * h, x1 = x0 + h
  ctx.beginPath(); ctx.moveTo(toScreenX(x0, v), toScreenY(0, v)); ctx.lineTo(toScreenX(x0, v), toScreenY(f(x0), v)); ctx.lineTo(toScreenX(x1, v), toScreenY(f(x1), v)); ctx.lineTo(toScreenX(x1, v), toScreenY(0, v)); ctx.closePath()
  ctx.fillStyle = colors.curves[1]; ctx.globalAlpha = 0.2; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = colors.curves[1]; ctx.stroke()
}
title('trapezoid(sin, 0, π, 4) = ' + ${show('trapezoid(f, a, b, n)')} + '   (exact area: 2)', v)
caption('Join the dots with straight lines. Under a cap the chords cut corners, so the answer is a little low; under a cup it would be a little high.')`,

  // Module 10: exact derivatives
  'gr-ph-kinematics': `${HELP}const m = motion('20*t - 4.9*t^2')
const [x, vel, acc] = [m.x, m.v, m.a].map(text => makeFunction(text, 't'))
const v = { ...view, xmin: -0.3, xmax: 4.4, ymin: -25, ymax: 25 }
drawGraph(ctx, v, [x, vel, acc])
key([['height x(t) = ' + m.x, colors.curves[0]], ['velocity v = ' + m.v, colors.curves[1]], ['acceleration a = ' + m.a, colors.curves[2]]])
caption('Thrown up at 20 m/s: the height peaks exactly where the velocity crosses 0, and the acceleration is −9.8 the whole time.')`,

  // Module 11: curves beyond y = f(x)
  'gr-edge-crossing': `${HELP}const v = { ...view, xmin: -1.5, xmax: 11.5, ymin: -4.5, ymax: 3.5 }
drawGraph(ctx, v, [])
const fp = 2, fq = -3, [cx] = crossing([0, 0], [10, 0], fp, fq)
drawLineThrough(ctx, v, 0, fp, (fq - fp) / 10, colors.curves[0])
dot(0, fp, colors.curves[2], v); dot(10, fq, colors.curves[1], v)
dot(cx, 0, colors.ink, v)
ctx.strokeStyle = colors.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(toScreenX(0, v), toScreenY(0, v)); ctx.lineTo(toScreenX(10, v), toScreenY(0, v)); ctx.stroke(); ctx.lineWidth = 1
title('crossing([0, 0], [10, 0], 2, −3) = [' + cx + ', 0]', v)
caption('The thick line is a cell edge. F is +2 at one end and −3 at the other; a straight line between them crosses 0 two fifths of the way along.')`,

  // Module 12: implicit differentiation
  'gr-implicit-slope': `${HELP}const v = { ...view, xmin: -10, xmax: 10, ymin: -6.25, ymax: 6.25 }
drawGraph(ctx, v, [])
plotImplicit(ctx, v, makeEquation('x^2 + y^2 = 25'), colors.curves[0])
const slope = implicitSlope('x^2 + y^2 = 25')
;[[3, 4], [4, -3], [-5 * Math.cos(1), 5 * Math.sin(1)], [0, -5]].forEach(([x, y]) => { const m = calculate(slope, { x, y }); drawLineThrough(ctx, v, x, y, m, colors.curves[1]); dot(x, y, colors.curves[1], v) })
title('dy/dx = ' + slope + ' at four points', v)
caption('The circle is not a function of x, but every point has a tangent. The slope formula needs both x and y: it is −x/y.')`,

  'gr-related-rates': `${HELP}const v = { ...view, xmin: -6, xmax: 6.5, ymin: -0.6, ymax: 5.6 }
drawGraph(ctx, v, [])
;[1, 2, 3, 4, 4.8].forEach((x, i) => {
  const y = Math.sqrt(25 - x * x)
  ctx.strokeStyle = colors.curves[i % 5]; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(toScreenX(x, v), toScreenY(0, v)); ctx.lineTo(toScreenX(0, v), toScreenY(y, v)); ctx.stroke(); ctx.lineWidth = 1
})
key([1, 2, 3, 4, 4.8].map((x, i) => ['foot at x = ' + x + ' m: top moves ' + ${show('relatedRate("x^2 + y^2 = 25", x, Math.sqrt(25 - x * x), 0.5)')} + ' m/s', colors.curves[i % 5]]))
caption('A 5 m ladder whose foot slides out at 0.5 m/s. The foot moves steadily, but the top falls faster and faster as it nears the ground.')`,

  // Module 13: antiderivatives
  'gr-antiderivative': `${HELP}const v = { ...view, xmin: -3, xmax: 3, ymin: -4, ymax: 6 }
drawGraph(ctx, v, [x => x * x])
;[-2, -1, 0, 1, 2].forEach((C, i) => { const F = x => x ** 3 / 3 + C, c = colors.curves[1 + (i % 5)]
  plotFunction(ctx, v, F, c); dot(1.5, F(1.5), c, v)
  ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(toScreenX(1, v), toScreenY(F(1.5) - 0.5 * 2.25, v)); ctx.lineTo(toScreenX(2, v), toScreenY(F(1.5) + 0.5 * 2.25, v)); ctx.stroke(); ctx.lineWidth = 1 })
title('x³/3 + C for five values of C, and x² (blue). At x = 1.5 every slope is 2.25', v)
caption('Each curve is the last one moved up. Moving up does not change any slope, so all of them have derivative x²: isAntiderivative ignores the + C.')`,

  'gr-integrate-sums': antiPicture('3 x^2 + 2 x - 5', 1, [-3, 3, -10, 14], 'integrate works term by term. Wherever you look, the slope of F equals the height of f: at x = 1, both are 0.'),
  'gr-integrate-monomials': antiPicture('1 / x^2', 0.8, [0.1, 4, -4, 6], 'x^−2 is a power too: raise the power to −1 and divide by it, giving −1/x. Its slope at every x is 1/x², the height of f.'),
  'gr-integrate-table': antiPicture('cos(3x)', 0.4, [-3, 3, -1.6, 1.6], 'The inside 3x is linear, so integrate(cos(3x)) = sin(3x)/3: the /3 undoes the 3 the chain rule would bring out.'),
  'gr-substitution': antiPicture('x exp(x^2)', 0.7, [-1.6, 1.6, -2, 6], 'x exp(x²) is exp(u) times u′/2 with u = x². Substitution recognises the chain rule and gives exp(x²)/2.'),
  'gr-by-parts': antiPicture('x sin(x)', 2, [-1, 7, -6, 6], 'By parts with u = x and dv = sin x dx. However F was found, the check is the same: its slope must equal f everywhere.'),

  'gr-ph-suvat': `${HELP}const k = kinematics('-9.8', 20, 0)
const v = { ...view, xmin: -0.3, xmax: 4.4, ymin: -25, ymax: 25 }
drawGraph(ctx, v, [makeFunction(k.v, 't'), makeFunction(k.s, 't')])
shade(makeFunction(k.v, 't'), 0, 1.5, colors.curves[0], v)
key([['v(t) = ' + k.v, colors.curves[0]], ['s(t) = ' + k.s, colors.curves[1]]])
caption('Integrating a = −9.8 once gives v; integrating v gives s. The shaded area under v from 0 to 1.5 is the height s(1.5).')`,

  'gr-ph-no-time': `${HELP}const v = { ...view, xmin: -2, xmax: 42, ymin: -3, ymax: 30 }
drawGraph(ctx, v, [s => finalSpeed(0, 9.8, s)])
;[5, 10, 20, 40].forEach(s => { const w = finalSpeed(0, 9.8, s); dot(s, w, colors.curves[1], v); ctx.fillStyle = colors.text; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(w.toFixed(1) + ' m/s after ' + s + ' m', toScreenX(s, v) + 6, toScreenY(w, v) + 16) })
caption('Dropped from rest: v² = u² + 2as. Falling four times as far only doubles the speed, because v grows like the square root of the distance.')`,

  // Module 14: improper integrals and applications
  'gr-improper': `${HELP}const cases = [['1/x²', x => 1 / x ** 2], ['1/x', x => 1 / x]]
panels(2, (pv0, i) => {
  const [name, f] = cases[i], pv = { ...pv0, xmin: -0.5, xmax: 12, ymin: -0.3, ymax: 1.4 }
  drawGraph(ctx, pv, [f]); shade(f, 1, 12, colors.curves[i + 1], pv)
  const t = improperTable(f, 1)
  title('area of ' + name + ' from 1 to b\\nb = 10, 100, 1000, 10000: ' + t.map(x => x.toFixed(2)).join(', '), pv)
})
caption('Both curves sink to 0 and look alike, but 1/x² sinks fast enough that the areas settle at 1, while the areas under 1/x keep growing.')`,

  'gr-to-infinity': `${HELP}const f = x => 1 / (1 + x * x), a = 0
const g = t => f(a + t / (1 - t)) / (1 - t) ** 2
panels(2, (pv0, i) => {
  const pv = i ? { ...pv0, xmin: -0.15, xmax: 1.15, ymin: -0.2, ymax: 1.3 } : { ...pv0, xmin: -1, xmax: 14, ymin: -0.2, ymax: 1.3 }
  const h = i ? g : f
  drawGraph(ctx, pv, [h]); shade(h, 0, i ? 0.999 : 14, colors.curves[1 + i], pv)
  title(i ? 'after x = t/(1 − t): 0 ≤ t < 1\\nthe same area, now over a finite interval' : '1/(1 + x²) from 0 to ∞\\nthe area runs off to the right forever', pv)
})
caption('toInfinity(f, 0) = ' + ${show('toInfinity(f, a)')} + ', which is π/2. The change of variable squeezes the endless tail into the last part of [0, 1).')`,

  'gr-singular': `${HELP}const cases = [['1/√x', x => 1 / Math.sqrt(x)], ['1/x', x => 1 / x]]
panels(2, (pv0, i) => {
  const [name, f] = cases[i], pv = { ...pv0, xmin: -0.2, xmax: 1.3, ymin: -0.5, ymax: 8 }
  drawGraph(ctx, pv, [f]); shade(f, 0.001, 1, colors.curves[i + 1], pv)
  title('area of ' + name + ' from 0 to 1\\nfromSingular: ' + ${show('fromSingular(f, 0, 1)')}, pv)
})
caption('Both shoot up at x = 0. The spike of 1/√x is thin enough to hold area 2; the spike of 1/x holds an endless amount.')`,

  'gr-shell-volume': `${HELP}const f = x => 1 - x
const v = { ...view, xmin: -1.6, xmax: 1.6, ymin: -0.25, ymax: 1.3 }
drawGraph(ctx, v, [f, x => 1 + x])
shade(f, 0, 1, colors.curves[0], v)
const r = 0.55, ry = 0.05
ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 2
ctx.strokeRect(toScreenX(-r, v), toScreenY(f(r), v), toScreenX(r, v) - toScreenX(-r, v), toScreenY(0, v) - toScreenY(f(r), v))
ctx.beginPath(); ctx.ellipse(toScreenX(0, v), toScreenY(f(r), v), toScreenX(r, v) - toScreenX(0, v), toScreenY(0, v) - toScreenY(ry, v), 0, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1
title('Spin the shaded triangle about the y-axis: a cone, volume ' + ${show('shellVolume(f, 0, 1)')} + ' = π/3', v)
caption('Each thin strip at distance x sweeps a tube (red) of area 2πx · f(x). shellVolume adds up the tubes from x = 0 to 1.')`,

  'gr-arc-length': `${HELP}const f = Math.sin, a = 0, b = Math.PI
const v = { ...view, xmin: -0.3, xmax: 3.5, ymin: -0.4, ymax: 1.4 }
drawGraph(ctx, v, [f])
const n = 4, h = (b - a) / n
let chords = 0
ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 2; ctx.beginPath()
for (let i = 0; i <= n; i++) { const x = a + i * h; (i ? ctx.lineTo : ctx.moveTo).call(ctx, toScreenX(x, v), toScreenY(f(x), v)); if (i) chords += Math.hypot(h, f(x) - f(x - h)) }
ctx.stroke(); ctx.lineWidth = 1
title('4 chords: ' + chords.toFixed(4) + '    arcLength(sin, 0, π) = ' + ${show('arcLength(f, a, b)')}, v)
caption('Each chord has length √(dx² + dy²). With more chords the sum grows to the length of the curve, ∫ √(1 + f′²) dx.')`,

  'gr-surface-area': `${HELP}const f = x => Math.sqrt(1 - x * x)
const v = { ...view, xmin: -1.9, xmax: 1.9, ymin: -1.2, ymax: 1.2 }
drawGraph(ctx, v, [f]); plotFunction(ctx, v, x => -f(x), colors.curves[0])
shade(f, -0.5, 0.5, colors.curves[2], v); shade(x => -f(x), -0.5, 0.5, colors.curves[2], v)
ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 3
ctx.strokeRect(toScreenX(-0.5, v), toScreenY(1, v), toScreenX(0.5, v) - toScreenX(-0.5, v), toScreenY(-1, v) - toScreenY(1, v)); ctx.lineWidth = 1
title('Band of the unit sphere, −0.5 ≤ x ≤ 0.5: surfaceArea = ' + ${show('surfaceArea(f, -0.5, 0.5)')} + ' = 2π', v)
caption('Archimedes: a slice of a sphere has the same surface area as the slice of the hat-box (red outline) that fits around it, 2π · 1 · width.')`,

  'gr-average-value': `${HELP}const f = Math.sin, a = 0, b = Math.PI
const v = { ...view, xmin: -0.3, xmax: 3.5, ymin: -0.4, ymax: 1.4 }
drawGraph(ctx, v, [f]); shade(f, a, b, colors.curves[0], v)
const avg = averageValue(f, a, b)
ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 2; ctx.strokeRect(toScreenX(a, v), toScreenY(avg, v), toScreenX(b, v) - toScreenX(a, v), toScreenY(0, v) - toScreenY(avg, v)); ctx.lineWidth = 1
level(avg, 'averageValue = ' + ${show('avg')} + ' = 2/π', colors.curves[1], v)
caption('The red rectangle, as wide as [0, π] and as tall as the average, has the same area as the shaded hump: 2.')`,

  'gr-ph-work': `${HELP}const F = x => 50 * x
const v = { ...view, xmin: -0.02, xmax: 0.25, ymin: -2, ymax: 13 }
drawGraph(ctx, v, [F]); shade(F, 0, 0.2, colors.curves[0], v)
title('Spring force 50x newtons. work(F, 0, 0.2) = ' + ${show('work(F, 0, 0.2)')} + ' J', v)
caption('Work is force times distance, but the force grows as you stretch. So add force × dx along the way: the shaded triangle, ½ · 0.2 · 10 = 1 joule.')`,

  'gr-ph-escape': `${HELP}const f = r => 1 / r ** 2
const v = { ...view, xmin: -0.5, xmax: 10, ymin: -0.2, ymax: 1.3 }
drawGraph(ctx, v, [f]); shade(f, 1, 10, colors.curves[0], v)
title('Earth: escapeSpeed = ' + ${show('escapeSpeed(3.986e14, 6.371e6) / 1000')} + ' km/s', v)
caption('Gravity weakens like 1/r² (r in Earth radii). The work to climb from the surface to infinity is the endless shaded area, yet it is finite.')`,

  'gr-centroid': `${HELP}const f = x => Math.sqrt(1 - x * x)
const v = { ...view, xmin: -1.9, xmax: 1.9, ymin: -0.3, ymax: 1.3 }
drawGraph(ctx, v, [f]); shade(f, -1, 1, colors.curves[0], v)
const c = centroid(f, -1, 1)
dot(c.x, c.y, colors.curves[1], v)
ctx.strokeStyle = colors.curves[1]; ctx.beginPath(); ctx.moveTo(toScreenX(c.x, v), toScreenY(c.y, v)); ctx.lineTo(toScreenX(c.x, v), toScreenY(-0.3, v)); ctx.stroke()
title('centroid of the half disc: (' + ${show('c.x')} + ', ' + ${show('c.y')} + ')    4/(3π) = 0.4244', v)
caption('Balanced on a pin at the dot, the half disc would not tip. It sits below halfway up because more of the area is near the flat edge.')`,

  // Module 15: calculus on parametric and polar curves
  'gr-parametric-slope': `${HELP}const fx = t => 3 * Math.cos(t), fy = t => 2 * Math.sin(t)
const v = { ...view, xmin: -6, xmax: 6, ymin: -3.75, ymax: 3.75 }
drawGraph(ctx, v, []); plotParametric(ctx, v, fx, fy, 0, 2 * Math.PI, colors.curves[0])
;[0.5, 1.4, 2.6, 4, 5.3].forEach(t => { drawLineThrough(ctx, v, fx(t), fy(t), parametricSlope(fx, fy, t), colors.curves[1]); dot(fx(t), fy(t), colors.curves[1], v) })
title('x = 3 cos t, y = 2 sin t: tangent slopes from parametricSlope', v)
caption('dy/dx = (dy/dt) / (dx/dt): how fast the point rises divided by how fast it moves sideways. At the far left and right, dx/dt = 0 and the tangent is vertical.')`,

  'gr-parametric-length': `${HELP}const fx = t => t - Math.sin(t), fy = t => 1 - Math.cos(t)
const v = { ...view, xmin: -0.6, xmax: 6.9, ymin: -0.6, ymax: 4.1 }
drawGraph(ctx, v, []); plotParametric(ctx, v, fx, fy, 0, 2 * Math.PI, colors.curves[0])
const t = 2.2
ctx.strokeStyle = colors.curves[1]; ctx.beginPath(); ctx.arc(toScreenX(t, v), toScreenY(1, v), toScreenX(1, v) - toScreenX(0, v), 0, 2 * Math.PI); ctx.stroke()
segment([t, 1], [fx(t), fy(t)], colors.curves[1], v); dot(fx(t), fy(t), colors.curves[1], v)
title('A cycloid: the path of a point on a rolling wheel. parametricLength = ' + ${show('parametricLength(fx, fy, 0, 2 * Math.PI)')}, v)
caption('One turn of a wheel of radius 1 rolls it 2π ≈ 6.28 along the ground, but the point on its rim travels exactly 8.')`,

  'gr-enclosed-area': `${HELP}const fx = t => 3 * Math.cos(t), fy = t => 2 * Math.sin(t)
const v = { ...view, xmin: -6, xmax: 6, ymin: -3.75, ymax: 3.75 }
drawGraph(ctx, v, [])
for (let i = 0; i < 24; i++) {
  const t0 = i * Math.PI / 12, t1 = t0 + Math.PI / 12
  ctx.beginPath(); ctx.moveTo(toScreenX(0, v), toScreenY(0, v)); ctx.lineTo(toScreenX(fx(t0), v), toScreenY(fy(t0), v)); ctx.lineTo(toScreenX(fx(t1), v), toScreenY(fy(t1), v)); ctx.closePath()
  ctx.fillStyle = colors.curves[i % 2 ? 1 : 2]; ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1
}
plotParametric(ctx, v, fx, fy, 0, 2 * Math.PI, colors.curves[0])
title('enclosedArea = ' + ${show('enclosedArea(fx, fy, 0, 2 * Math.PI)')} + '  (3 · 2 · π = 18.8496)', v)
caption('Sweep a line from the centre round the loop: each thin triangle has area ½(x dy − y dx). Adding them all gives the area inside.')`,

  'gr-polar-slope': `${HELP}const r = t => 1 + Math.cos(t)
const v = { ...view, xmin: -1.6, xmax: 2.6, ymin: -1.3125, ymax: 1.3125 }
drawGraph(ctx, v, []); plotPolar(ctx, v, r, 0, 2 * Math.PI, colors.curves[0])
;[Math.PI / 3, Math.PI / 2, 2 * Math.PI / 3, 4 * Math.PI / 3].forEach(t => { const x = r(t) * Math.cos(t), y = r(t) * Math.sin(t); drawLineThrough(ctx, v, x, y, polarSlope(r, t), colors.curves[1]); dot(x, y, colors.curves[1], v) })
title('The cardioid r = 1 + cos θ, with tangents from polarSlope', v)
caption('Treat the polar curve as a parametric one: x = r(θ) cos θ, y = r(θ) sin θ, and divide dy/dθ by dx/dθ as before.')`,

  'gr-ph-path-speed': `${HELP}const [fx, fy] = circling(3, 2)
const v = { ...view, xmin: -6, xmax: 6, ymin: -3.75, ymax: 3.75 }
drawGraph(ctx, v, []); plotParametric(ctx, v, fx, fy, 0, 2 * Math.PI, colors.curves[0])
;[0, 0.7, 1.4, 2.1, 2.8].forEach(t => { const p = [fx(t), fy(t)], vel = [derivative(fx, t), derivative(fy, t)]; segment(p, [p[0] + vel[0] * 0.3, p[1] + vel[1] * 0.3], colors.curves[1], v, 3); dot(p[0], p[1], colors.curves[1], v) })
title('Radius 3, 2 radians a second: pathSpeed = ' + ${show('pathSpeed(fx, fy, 0.7)')} + ' at every moment', v)
caption('The velocity (red) is always along the path and always the same length, 3 · 2 = 6, even though its direction keeps turning.')`,

  'gr-ph-centripetal': `${HELP}const [fx, fy] = circling(2, 3)
const v = { ...view, xmin: -5, xmax: 5, ymin: -3.125, ymax: 3.125 }
drawGraph(ctx, v, []); plotParametric(ctx, v, fx, fy, 0, 2 * Math.PI, colors.curves[0])
;[0, 0.5, 1, 1.5, 2, 2.5, 3.5, 4.5, 5.5].forEach(k => { const t = k / 3, p = [fx(t), fy(t)], a = acceleration(fx, fy, t); segment(p, [p[0] + a[0] * 0.07, p[1] + a[1] * 0.07], colors.curves[1], v, 3); dot(p[0], p[1], colors.curves[1], v) })
title('acceleration points at the centre, length ' + ${show('Math.hypot(...acceleration(fx, fy, 0))')} + ' = ω²r = 3² · 2', v)
caption('The speed never changes, yet the point accelerates: its velocity keeps turning toward the centre. That pull is v²/r = ω²r.')`,

  'gr-polar-length': `${HELP}const r = t => 1 + Math.cos(t)
const v = { ...view, xmin: -3.6, xmax: 3.6, ymin: -2.25, ymax: 2.25 }
drawGraph(ctx, v, []); plotPolar(ctx, v, t => 2, 0, 2 * Math.PI, colors.curves[1]); plotPolar(ctx, v, r, 0, 2 * Math.PI, colors.curves[0])
key([['cardioid r = 1 + cos θ: polarLength = ' + ${show('polarLength(r, 0, 2 * Math.PI)')}, colors.curves[0]], ['circle r = 2: polarLength = ' + ${show('polarLength(t => 2, 0, 2 * Math.PI)')} + ' = 4π', colors.curves[1]]])
caption('Each small turn dθ moves the point by √(r² + r′²) dθ: r dθ around, and r′ dθ outward. The cardioid has length exactly 8.')`,

  // Module 16: sequences and series
  'gr-sequence': `${HELP}const v = { ...view, xmin: -1, xmax: 21, ymin: -1.4, ymax: 1.6 }
drawGraph(ctx, v, [])
level(1, 'k/(k + 1) heads for 1', colors.curves[0], v)
sequence(k => k / (k + 1), 20).forEach((y, i) => dot(i + 1, y, colors.curves[0], v))
sequence(k => (-1) ** k, 20).forEach((y, i) => dot(i + 1, y, colors.curves[1], v))
title('sequence(a, 20): the terms as dots at n = 1, 2, 3, …', v)
caption('A sequence is a function whose inputs are 1, 2, 3, … k/(k + 1) creeps up to 1 (blue); (−1)ᵏ hops between −1 and 1 forever and has no limit (red).')`,

  'gr-geometric': `${HELP}ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, view.width, view.height)
let x = 160, y = 30, w = 320, h = 320
for (let k = 1; k <= 9; k++) {
  const part = k % 2 ? [x, y, w / 2, h] : [x, y, w, h / 2]
  ctx.fillStyle = colors.curves[k % colors.curves.length]; ctx.globalAlpha = 0.35; ctx.fillRect(...part); ctx.globalAlpha = 1
  ctx.strokeStyle = colors.ink; ctx.strokeRect(...part)
  if (k <= 5) { ctx.fillStyle = colors.ink; ctx.font = (24 - 3 * k) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('1/' + 2 ** k, part[0] + part[2] / 2, part[1] + part[3] / 2 + 6) }
  if (k % 2) { x += w / 2; w /= 2 } else { y += h / 2; h /= 2 }
}
caption('1/2 + 1/4 + 1/8 + … fills the whole square: geometricSum(0.5, 0.5) = ' + ${show('geometricSum(0.5, 0.5)')} + '. Each piece is half of what is left.')`,

  'gr-term-test': `${HELP}const cases = [['k/(k + 1)', k => k / (k + 1)], ['1/k', k => 1 / k]]
panels(2, (pv0, i) => {
  const [name, a] = cases[i], pv = { ...pv0, xmin: -1, xmax: 21, ymin: -0.2, ymax: 1.3 }
  drawGraph(ctx, pv, []); drawSequence(ctx, pv, a, 20, colors.curves[i])
  title('termTest(' + name + '): ' + termTest(a), pv, i ? colors.ink : colors.curves[1])
})
caption('Terms that do not shrink to 0 pile up forever, so the sum diverges. Terms that do shrink, like 1/k, settle nothing: the harmonic series still diverges.')`,

  'gr-integral-test': `${HELP}const cases = [['1/x²', x => 1 / x ** 2], ['1/x', x => 1 / x]]
panels(2, (pv0, i) => {
  const [name, f] = cases[i], pv = { ...pv0, xmin: -0.5, xmax: 11, ymin: -0.15, ymax: 1.2 }
  drawGraph(ctx, pv, [f]); drawRiemann(ctx, pv, f, 1, 11, 10, 0, colors.curves[i + 1])
  title(name + ' from 1\\nintegralTest: ' + integralTest(f, 1), pv)
})
caption('Each box has width 1 and height f(k), so the boxes add up to the series. They hug the curve, so the series and the area under it converge or diverge together.')`,

  'gr-ratio-test': `${HELP}const a = k => 2 ** k / factorial(k)
panels(2, (pv0, i) => {
  if (i === 0) { const pv = { ...pv0, xmin: -0.5, xmax: 12.5, ymin: -0.3, ymax: 3.3 }; drawGraph(ctx, pv, []); for (let k = 1; k <= 12; k++) bar(k, a(k), colors.curves[0], pv); title('terms 2ᵏ/k!\\nratioTest: ' + ratioTest(a), pv) }
  else { const pv = { ...pv0, xmin: -0.5, xmax: 12.5, ymin: -0.15, ymax: 1.25 }; drawGraph(ctx, pv, []); level(1, 'ratio 1', colors.curves[1], pv); for (let k = 1; k <= 12; k++) dot(k, a(k + 1) / a(k), colors.curves[2], pv); title('the ratios aₖ₊₁ / aₖ = 2/(k + 1)', pv) }
})
caption('Once the ratio of next term to this term stays below 1, the terms shrink at least as fast as a geometric series, and the sum converges.')`,

  'gr-ph-bounce': `${HELP}const h = 5, e = 0.8, g = 9.8
const v = { ...view, xmin: -0.4, xmax: 9.6, ymin: -0.6, ymax: 5.6 }
drawGraph(ctx, v, [])
let t0 = 0, speed = Math.sqrt(2 * g * h)
const pieces = [[t => h - g * t * t / 2, 0, Math.sqrt(2 * h / g)]]
t0 = Math.sqrt(2 * h / g)
for (let k = 0; k < 14; k++) { speed *= e; const up = speed, start = t0, dur = 2 * up / g; pieces.push([t => up * (t - start) - g * (t - start) ** 2 / 2, start, start + dur]); t0 += dur }
pieces.forEach(([f, a, b]) => plotParametric(ctx, v, t => t, f, a, b, colors.curves[0]))
level(0, '', colors.axis, v)
ctx.strokeStyle = colors.curves[1]; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(toScreenX(bounceTime(h, e, g), v), 0); ctx.lineTo(toScreenX(bounceTime(h, e, g), v), v.height); ctx.stroke(); ctx.setLineDash([])
title('Height against time. bounceTime(5, 0.8, 9.8) = ' + ${show('bounceTime(h, e, g)')} + ' s', v)
caption('Each bounce keeps 80% of the speed, so each flight is 0.8 times as long as the last. Infinitely many bounces fit before the dashed line.')`,

  'gr-alternating': `${HELP}const b = k => 1 / k
const v = { ...view, xmin: -1, xmax: 21, ymin: 0.35, ymax: 1.25 }
drawGraph(ctx, v, [])
level(Math.log(2), 'ln 2', colors.curves[1], v)
let prev = null
for (let n = 1; n <= 20; n++) { const { sum, error } = alternatingSum(b, n); segment([n, sum - error], [n, sum + error], colors.curves[2], v, 3); if (prev) segment(prev, [n, sum], colors.curves[0], v, 1); dot(n, sum, colors.curves[0], v); prev = [n, sum] }
title('alternatingSum(1/k, n) for n = 1 … 20: 1 − 1/2 + 1/3 − …', v)
caption('Each step goes the other way and is shorter than the last, so the sums zigzag in on ln 2. The green bars are the error bound, the size of the next step: ln 2 is always inside.')`,

  // Module 17: power series and Taylor polynomials
  'gr-power-series': `${HELP}const v = { ...view, xmin: -1.6, xmax: 1.6, ymin: -1, ymax: 9 }
drawGraph(ctx, v, [x => 1 / (1 - x)])
;[2, 4, 8, 16].forEach((n, i) => plotFunction(ctx, v, x => powerSeries(k => 1, x, n), colors.curves[1 + i]))
;[-1, 1].forEach(x => { ctx.strokeStyle = colors.axis; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(toScreenX(x, v), 0); ctx.lineTo(toScreenX(x, v), v.height); ctx.stroke(); ctx.setLineDash([]) })
key([['1/(1 − x)', colors.curves[0]], ...[2, 4, 8, 16].map((n, i) => ['1 + x + … with ' + n + ' terms', colors.curves[1 + i]])])
caption('Between −1 and 1 (dashed) more terms hug 1/(1 − x) ever closer. Outside, the partial sums fly apart no matter how many terms you take.')`,

  'gr-radius': `${HELP}const R = radiusOfConvergence(k => 2 ** k)
const v = { ...view, xmin: -1, xmax: 1, ymin: -1, ymax: 9 }
drawGraph(ctx, v, [x => 1 / (1 - 2 * x)])
ctx.fillStyle = colors.curves[2]; ctx.globalAlpha = 0.1; ctx.fillRect(toScreenX(-R, v), 0, toScreenX(R, v) - toScreenX(-R, v), v.height); ctx.globalAlpha = 1
;[3, 6, 12].forEach((n, i) => plotFunction(ctx, v, x => powerSeries(k => 2 ** k, x, n), colors.curves[1 + i]))
title('radiusOfConvergence(2ᵏ) = ' + R + ': the series of (2x)ᵏ works only for |x| < ' + R, v)
caption('The coefficients double each time, so x must be less than ½ for the terms to shrink. Inside the green band the partial sums agree; outside they split apart.')`,

  'gr-taylor-coefficients': `${HELP}const c = taylorCoefficients('exp(x)', 'x', 0, 5)
const v = { ...view, xmin: -0.8, xmax: 5.8, ymin: -0.15, ymax: 1.4 }
drawGraph(ctx, v, [])
c.forEach((ck, k) => { bar(k, ck, colors.curves[0], v); ctx.fillStyle = colors.ink; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('1/' + factorial(k) + ' = ' + ck.toFixed(4), toScreenX(k, v), toScreenY(ck, v) - 8) })
title('taylorCoefficients("exp(x)", "x", 0, 5): cₖ = f⁽ᵏ⁾(0) / k!', v)
caption('Every derivative of eˣ is eˣ, which is 1 at 0. So the k-th coefficient is just 1/k!, and they shrink very fast.')`,

  'gr-taylor-error': `${HELP}const T = taylorPolynomial('sin(x)', 'x', 0, 5)
const v = { ...view, xmin: -0.3, xmax: 4.8, ymin: -1.6, ymax: 1.6 }
drawGraph(ctx, v, [Math.sin, T])
for (let x = 0; x <= 4.5; x += 0.05) segment([x, Math.sin(x)], [x, T(x)], colors.curves[2], v, 1)
title('At x = 1: real error ' + Math.abs(Math.sin(1) - T(1)).toExponential(2) + ' ≤ lagrangeBound ' + lagrangeBound(1, 0, 5, 1).toExponential(2), v)
caption('sin and its degree-5 Taylor polynomial agree near 0 and drift apart further out (green gap). The Lagrange bound, M·|x − a|⁶/6!, is a guaranteed ceiling for that gap.')`,

  'gr-taylor-table': `${HELP}const cases = [0.5, 1.5]
panels(2, (pv0, i) => {
  const x = cases[i], sums = taylorTable('ln(1 + x)', 'x', 0, x, 8)
  const pv = { ...pv0, xmin: -0.5, xmax: 8.5, ymin: -0.4, ymax: 2.4 }
  drawGraph(ctx, pv, [])
  level(Math.log(1 + x), 'ln(' + (1 + x) + ')', colors.curves[1], pv)
  sums.forEach((s, n) => dot(n, s, colors.curves[0], pv))
  title('x = ' + x + (x < 1 ? ': inside the radius' : ': outside the radius') + '\\npartial sums with 0 … 8 terms', pv)
})
caption('The series for ln(1 + x) has radius 1. At x = 0.5 the partial sums settle on ln 1.5; at x = 1.5 they swing wider and wider, even though ln 2.5 is a fine number.')`,

  'gr-ph-period': `${HELP}const L = 1, g = 9.8, small = 2 * Math.PI * Math.sqrt(L / g)
const v = { ...view, xmin: -0.15, xmax: 2.9, ymin: 0.9, ymax: 1.45 }
drawGraph(ctx, v, [])
level(1, 'the small-swing formula 2π√(L/g)', colors.curves[1], v)
;[0.1, 0.5, 1, 1.5, 2, 2.5].forEach(a0 => { const T = period(simulate({ t: 0, angle: a0, omega: 0 }, 0.002, 4000, pendulum(L, g)), 'angle'); dot(a0, T / small, colors.curves[0], v) })
title('Measured period ÷ formula, for swings starting at 0.1 to 2.5 radians', v)
caption('sin θ ≈ θ is the first Taylor term, so the formula is exact only for small swings. Swing a pendulum out to 2.5 radians and its period is about 50% longer.')`,

  'gr-taylor-text': `${HELP}const v = { ...view, xmin: -3, xmax: 3, ymin: -1, ymax: 8 }
const texts = [1, 2, 3].map(n => taylorText('exp(x)', 'x', 0, n))
drawGraph(ctx, v, [Math.exp, ...texts.map(t => makeFunction(t, 'x'))])
key([['eˣ', colors.curves[0]], ...texts.map((t, i) => ['T' + (i + 1) + ' = ' + t, colors.curves[i + 1]])])
caption('taylorText writes the polynomial as a formula the calculator can graph. Each extra term bends the curve to follow eˣ a little further from 0.')`,
  // Module 18: vectors
  'gr-vectors': `${HELP}const u = [1, 2], w = [3, -1], v = { ...view, xmin: -4, xmax: 6, ymin: -2.5, ymax: 3.75 }
drawGraph(ctx, v, [])
arrow([0, 0], u, colors.curves[0], v, 'u'); arrow(u, w, colors.curves[1], v); arrow([0, 0], add(u, w), colors.curves[2], v, 'u + w')
ctx.fillStyle = colors.curves[1]; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('w', toScreenX(u[0] + w[0] / 2, v) + 4, toScreenY(u[1] + w[1] / 2, v) - 8)
arrow([0, 0], scale(-1, w), colors.curves[3], v, '−1 · w')
title('add(u, w) = [' + add(u, w) + ']: put w on the tip of u', v)
caption('A vector is a move. Adding is doing one move after the other, tip to tail. Scaling by −1 turns the move round.')`,

  'gr-combine': `${HELP}const u = [4, 1], w = [1, 3], v = { ...view, xmin: -10, xmax: 10, ymin: -6.25, ymax: 6.25 }
drawGraph(ctx, v, [])
for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const p = combine([a, b], [u, w]); dot(p[0], p[1], colors.axis, v) }
arrow([0, 0], scale(2, u), colors.curves[0], v, '2u'); arrow(scale(2, u), scale(-1, w), colors.curves[1], v, '−w')
dot(...combine([2, -1], [u, w]), colors.curves[2], v)
title('combine([a, b], [u, w]) for whole numbers a, b from −2 to 2', v)
caption('Each grey dot is a·u + b·w. The green one is 2u − w = [' + combine([2, -1], [u, w]) + ']. With any real a and b, u and w reach every point of the plane.')`,

  'gr-dot-product': `${HELP}const u = [4, 1], v = { ...view, xmin: -6.4, xmax: 6.4, ymin: -4, ymax: 4 }
drawGraph(ctx, v, [])
for (let k = 0; k < 12; k++) {
  const t = k * Math.PI / 6, w = [3 * Math.cos(t), 3 * Math.sin(t)], d = dotProduct(u, w)
  arrow([0, 0], w, Math.abs(d) < 1e-9 ? colors.ink : d > 0 ? colors.curves[2] : colors.curves[1], v, d.toFixed(1))
}
arrow([0, 0], u, colors.curves[0], v, 'u')
title('dotProduct(u, w) for twelve w of length 3', v)
caption('Green: positive, w points partly along u. Red: negative, partly against it. Near the perpendicular, the dot product passes through 0. norm(u) = √(u · u) = ' + ${show('norm(u)')} + '.')`,

  'gr-angle': `${HELP}const u = [4, 1], w = [1, 3], v = { ...view, xmin: -1.5, xmax: 5.5, ymin: -0.9, ymax: 3.5 }
drawGraph(ctx, v, [])
const a0 = Math.atan2(u[1], u[0]), a1 = Math.atan2(w[1], w[0])
ctx.strokeStyle = colors.curves[2]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(toScreenX(0, v), toScreenY(0, v), 50, -a1, -a0); ctx.stroke(); ctx.lineWidth = 1
arrow([0, 0], u, colors.curves[0], v, 'u'); arrow([0, 0], w, colors.curves[1], v, 'w')
title('angleBetween(u, w) = ' + (angleBetween(u, w) * 180 / Math.PI).toFixed(2) + '°', v)
caption('cos θ = u · w / (|u| |w|) = 7 / (√17 · √10). The dot product measures how much two directions agree; dividing by the lengths leaves just the angle.')`,

  'gr-cross2': `${HELP}const u = [4, 1], w = [1, 3], v = { ...view, xmin: -1.5, xmax: 7.5, ymin: -0.8, ymax: 4.8 }
drawGraph(ctx, v, [])
poly([[0, 0], u, add(u, w), w], colors.curves[2], v)
arrow([0, 0], u, colors.curves[0], v, 'u'); arrow([0, 0], w, colors.curves[1], v, 'w')
title('cross2(u, w) = ' + cross2(u, w) + '   cross2(w, u) = ' + cross2(w, u), v)
caption('The parallelogram on u and w has area 4 · 3 − 1 · 1 = 11. The sign says the turn from u to w is anticlockwise; swap them and the sign flips.')`,

  'gr-ph-incline': `${HELP}const deg = 30, th = deg * Math.PI / 180, v = { ...view, xmin: -1, xmax: 9, ymin: -0.5, ymax: 5.75 }
drawGraph(ctx, v, [])
poly([[0, 0], [8, 0], [0, 8 * Math.tan(th)]], colors.axis, v, 0.15)
const p = [3, (8 - 3) * Math.tan(th) + 0.05], down = [Math.cos(th), -Math.sin(th)], g = [0, -2.5]
const along = scale(dotProduct(g, down), down), into = add(g, scale(-1, along))
arrow(p, g, colors.ink, v, 'weight'); arrow(p, along, colors.curves[1], v, 'along'); arrow(p, into, colors.curves[0], v, 'into the slope')
title('incline(1, 30, 0.2, 10) = ' + ${show('incline(1, 30, 0.2, 10)')} + ' m/s² down the slope', v)
caption('The dot product splits the weight into a part along the slope (it pulls the block down) and a part into the slope (friction pushes back in proportion to it).')`,

  'gr-coordinates': `${HELP}const u = [4, 1], w = [1, 3], p = [5, 4], v = { ...view, xmin: -3, xmax: 9, ymin: -1.5, ymax: 6 }
drawGraph(ctx, v, [])
for (let k = -3; k <= 3; k++) { segment(add(scale(k, u), scale(-3, w)), add(scale(k, u), scale(3, w)), colors.axis, v, 1); segment(add(scale(-3, u), scale(k, w)), add(scale(3, u), scale(k, w)), colors.axis, v, 1) }
const [a, b] = coordinates(u, w, p)
arrow([0, 0], scale(a, u), colors.curves[0], v, a + 'u'); arrow(scale(a, u), scale(b, w), colors.curves[1], v, b + 'w'); dot(...p, colors.curves[2], v)
title('coordinates(u, w, [5, 4]) = [' + a + ', ' + b + ']', v)
caption('The slanted grid is drawn with u and w as its steps. In that grid, the point [5, 4] is one step of u and one step of w from the origin.')`,

  // Module 19: matrices as transformations
  'gr-mat-vec': `${HELP}const A = [[2, 1], [0, 1]], x = [3, 4], v = { ...view, xmin: -1, xmax: 14, ymin: -2.4, ymax: 7.4 }
drawGraph(ctx, v, [])
const c0 = [A[0][0], A[1][0]], c1 = [A[0][1], A[1][1]]
arrow([0, 0], x, colors.axis, v, 'x'); arrow([0, 0], scale(3, c0), colors.curves[0], v, '3 · column 0'); arrow(scale(3, c0), scale(4, c1), colors.curves[1], v, '4 · column 1')
dot(...matVec(A, x), colors.curves[2], v)
title('matVec([[2, 1], [0, 1]], [3, 4]) = [' + matVec(A, x) + ']', v)
caption('A times x is a combination of the columns of A, with the entries of x as the amounts: 3 of the first column and 4 of the second.')`,

  'gr-columns': `${HELP}const A = [[2, 1], [0, 1]], v = { ...view, xmin: -1, xmax: 4.5, ymin: -0.6, ymax: 2.8 }
drawGraph(ctx, v, [])
poly([[0, 0], [1, 0], [1, 1], [0, 1]], colors.axis, v, 0.1)
poly([[0, 0], column(A, 0), add(column(A, 0), column(A, 1)), column(A, 1)], colors.curves[2], v, 0.18)
arrow([0, 0], [1, 0], colors.axis, v); arrow([0, 0], [0, 1], colors.axis, v)
arrow([0, 0], column(A, 0), colors.curves[0], v, 'column 0'); arrow([0, 0], column(A, 1), colors.curves[1], v, 'column 1')
title('Where the unit square goes under [[2, 1], [0, 1]]', v)
caption('[1, 0] lands on column 0 and [0, 1] lands on column 1. Knowing where the two axes land tells you where everything else lands.')`,

  'gr-mat-mul': `${HELP}const A = [[0, 1], [1, 0]], B = [[2, 0], [0, 1]], F = [[0, 0], [0, 2], [1, 2], [1, 1.6], [0.35, 1.6], [0.35, 1.1], [0.8, 1.1], [0.8, 0.7], [0.35, 0.7], [0.35, 0]]
const steps = [['F', F], ['B · F: stretch x by 2', F.map(p => matVec(B, p))], ['A · (B · F): then swap x and y', F.map(p => matVec(A, matVec(B, p)))], ['matMul(A, B) · F: all in one go', F.map(p => matVec(matMul(A, B), p))]]
panels(4, (pv0, i) => { const pv = { ...pv0, xmin: -0.6, xmax: 2.8, ymin: -0.6, ymax: 3.4 }; drawGraph(ctx, pv, []); poly(steps[i][1], colors.curves[i], pv); title(steps[i][0].split(': ').join('\\n'), pv) })
caption('Doing B and then A is one matrix, A·B. The last two pictures match. Read it right to left: B acts first.')`,

  'gr-transpose': `${HELP}const A = [[1, 2, 3], [4, 5, 6]], T = transpose(A)
ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, view.width, view.height)
ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = colors.ink; ctx.textAlign = 'left'; ctx.fillText('A (2 × 3)', 70, 70); ctx.fillText('transpose(A) (3 × 2)', 380, 70)
A.forEach((row, i) => row.forEach((n, j) => { ctx.fillStyle = colors.curves[j]; ctx.globalAlpha = 0.25; ctx.fillRect(70 + 56 * j, 90 + 44 * i, 50, 38); ctx.globalAlpha = 1; ctx.fillStyle = colors.ink; ctx.font = '20px monospace'; ctx.textAlign = 'center'; ctx.fillText(n, 95 + 56 * j, 116 + 44 * i) }))
T.forEach((row, i) => row.forEach((n, j) => { ctx.fillStyle = colors.curves[i]; ctx.globalAlpha = 0.25; ctx.fillRect(380 + 56 * j, 90 + 44 * i, 50, 38); ctx.globalAlpha = 1; ctx.fillStyle = colors.ink; ctx.font = '20px monospace'; ctx.textAlign = 'center'; ctx.fillText(n, 405 + 56 * j, 116 + 44 * i) }))
caption('Each column of A (one colour) becomes a row of the transpose: entry [i][j] moves to [j][i]. identity(n) is its own transpose: 1s on the diagonal, which stays put.')`,

  // Module 20: solving systems
  'gr-augment': `${HELP}const M = augment([[2, 1], [1, -1]], [5, 1]), v = { ...view, xmin: -3, xmax: 6, ymin: -2.6, ymax: 3.0 }
drawGraph(ctx, v, [])
rowLine(M[0], colors.curves[0], v); rowLine(M[1], colors.curves[1], v); dot(2, 1, colors.ink, v)
key([['2x + y = 5  (row [2, 1, 5])', colors.curves[0]], ['x − y = 1  (row [1, −1, 1])', colors.curves[1]]])
caption('Each row of the augmented matrix is one equation, and each equation is a line. The solution (2, 1) is where the lines cross.')`,

  'gr-row-ops': `${HELP}const M = [[2, 1, 5], [1, -1, 1]], N = addRowMultiple(M, 1, 0, -0.5)
panels(2, (pv0, i) => { const pv = { ...pv0, xmin: -3, xmax: 6, ymin: -3.4, ymax: 4.4 }, R = i ? N : M; drawGraph(ctx, pv, []); rowLine(R[0], colors.curves[0], pv); rowLine(R[1], colors.curves[1], pv); dot(2, 1, colors.ink, pv); title(i ? 'after addRowMultiple(M, 1, 0, −0.5)\\nrow 1 is now [' + N[1].map(n => Number(n.toFixed(2))) + ']' : 'the system M', pv) })
caption('A row operation changes an equation, so a line moves, but it never moves the crossing point. That is why elimination can simplify without changing the answer.')`,

  'gr-row-echelon': `${HELP}const M = [[2, 1, 5], [1, -1, 1]], E = rowEchelon(M)
panels(2, (pv0, i) => { const pv = { ...pv0, xmin: -3, xmax: 6, ymin: -3.4, ymax: 4.4 }, R = i ? E : M; drawGraph(ctx, pv, []); rowLine(R[0], colors.curves[0], pv); rowLine(R[1], colors.curves[1], pv); dot(2, 1, colors.ink, pv); title(i ? 'rowEchelon(M): last row is −1.5y = −1.5' : 'the system M', pv) })
caption('Eliminating x from the last row makes its line horizontal: it says y = 1 straight away. Back-substitution then finds x from the first row.')`,

  'gr-rref': `${HELP}const M = augment([[2, 1], [1, -1]], [5, 1]), R = rref(M)
panels(3, (pv0, i) => { const pv = { ...pv0, xmin: -2, xmax: 5, ymin: -2.6, ymax: 3.6 }, S = [M, rowEchelon(M), R][i]; drawGraph(ctx, pv, []); rowLine(S[0], colors.curves[0], pv); rowLine(S[1], colors.curves[1], pv); dot(2, 1, colors.ink, pv); title(['M', 'rowEchelon(M)', 'rref(M)'][i], pv) })
caption('Reduced row echelon form goes all the way: the lines become x = 2 and y = 1, and the answer can be read off the last column.')`,

  'gr-rank': `${HELP}const cases = [[[1, 2, 4], [3, -1, 1]], [[1, 2, 4], [2, 4, 8]], [[1, 2, 4], [2, 4, 2]]]
panels(3, (pv0, i) => { const pv = { ...pv0, xmin: -3, xmax: 5, ymin: -2, ymax: 4.4 }, S = cases[i]; drawGraph(ctx, pv, []); rowLine(S[0], colors.curves[0], pv); rowLine(S[1], colors.curves[1], pv); title('rank of A = ' + rank(S.map(r => r.slice(0, 2))) + '\\n' + ['one crossing', 'the same line twice', 'parallel: no crossing'][i], pv) })
caption('Rank counts the equations that really say something new. With rank 1 the second line is a copy of the first direction: either the same line (endless answers) or a parallel one (none).')`,

  'gr-ph-statics': `${HELP}const [T1, T2] = tensions(30, 60, 10), v = { ...view, xmin: -5.6, xmax: 5.6, ymin: -4.3, ymax: 2.7 }
drawGraph(ctx, v, [])
const knot = [0, 0], l = [-Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], r = [Math.cos(Math.PI / 3), Math.sin(Math.PI / 3)]
segment(knot, scale(4, l), colors.axis, v, 3); segment(knot, scale(2.6, r), colors.axis, v, 3)
arrow(knot, scale(T1 / 4, l), colors.curves[0], v, 'T₁ = ' + T1.toFixed(2)); arrow(knot, scale(T2 / 4, r), colors.curves[1], v, 'T₂ = ' + T2.toFixed(2)); arrow(knot, [0, -10 / 4], colors.ink, v, 'W = 10')
title('tensions(30, 60, 10): ropes at 30° and 60° holding 10 N', v)
caption('The knot does not move, so the forces add to zero: one equation for the sideways parts and one for the up-down parts. Two equations, two unknown tensions.')`,

  'gr-null-space': `${HELP}const A = [[1, 2], [2, 4]], [n] = nullSpace(A)
panels(2, (pv0, i) => {
  const pv = { ...pv0, xmin: -5, xmax: 5, ymin: -6, ymax: 6 }
  drawGraph(ctx, pv, [])
  const pts = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) pts.push([a, b])
  if (!i) { segment(scale(-3, n), scale(3, n), colors.curves[1], pv, 3); pts.forEach(p => dot(...p, colors.curves[0], pv)); title('inputs, and the null space\\nthe line through [' + n + ']', pv) }
  else { segment([-3, -6], [3, 6], colors.curves[0], pv, 1); pts.forEach(p => dot(...matVec(A, p), colors.curves[0], pv)); dot(0, 0, colors.curves[1], pv); title('outputs A·x: all on one line\\nthe red line lands on 0', pv) }
})
caption('A squashes the plane onto a line. Every input on the red line, a multiple of [' + n + '], is squashed all the way to zero.')`,

  // Module 21: determinants and inverses
  'gr-determinant': `${HELP}const A = [[2, 1], [1, 3]], v = { ...view, xmin: -2, xmax: 8, ymin: -1, ymax: 5.25 }
drawGraph(ctx, v, [])
poly([[0, 0], [1, 0], [1, 1], [0, 1]], colors.axis, v, 0.2)
poly([[0, 0], column(A, 0), add(column(A, 0), column(A, 1)), column(A, 1)], colors.curves[2], v)
title('determinant([[2, 1], [1, 3]]) = ' + ${show('determinant(A)')}, v)
caption('The unit square (grey, area 1) becomes the green parallelogram, area 5. The determinant is the factor every area is multiplied by.')`,

  'gr-cofactors': `${HELP}const A = [[1, 2, 3], [4, 5, 6], [7, 8, 10]]
ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, view.width, view.height)
;[0, 1, 2].forEach(j => {
  const x0 = 20 + 205 * j, y0 = 60
  A.forEach((row, i) => row.forEach((n, k) => { const out = i === 0 || k === j; ctx.fillStyle = i === 0 && k === j ? colors.curves[j] : out ? colors.grid : colors.curves[j]; ctx.globalAlpha = out && !(i === 0 && k === j) ? 0.6 : 0.3; ctx.fillRect(x0 + 52 * k, y0 + 46 * i, 46, 40); ctx.globalAlpha = 1; ctx.fillStyle = out && !(i === 0 && k === j) ? colors.axis : colors.ink; ctx.font = '19px monospace'; ctx.textAlign = 'center'; ctx.fillText(n, x0 + 23 + 52 * k, y0 + 27 + 46 * i) }))
  ctx.fillStyle = colors.ink; ctx.font = '15px sans-serif'; ctx.fillText((j % 2 ? '− ' : '+ ') + A[0][j] + ' × det(minor) = ' + (j % 2 ? '−' : '+') + A[0][j] + ' × ' + Number(determinant(minor(A, 0, j)).toFixed(4)), x0 + 78, y0 + 170)
})
title('detByCofactors(A) = ' + Number(detByCofactors(A).toFixed(4)) + ' = ' + [0, 1, 2].map(j => (j ? (j % 2 ? ' − ' : ' + ') : '') + A[0][j] + '·(' + Number(determinant(minor(A, 0, j)).toFixed(4)) + ')').join(''), view)
caption('Along row 0: each entry times the determinant of what is left when its row and column are crossed out, with signs + − +. Each minor needs its own expansion, so the work grows like n!.')`,

  'gr-inverse': `${HELP}const A = [[2, 1], [1, 1]], F = [[0, 0], [0, 2], [1, 2], [1, 1.6], [0.35, 1.6], [0.35, 1.1], [0.8, 1.1], [0.8, 0.7], [0.35, 0.7], [0.35, 0]]
const shapes = [['F', F], ['A · F', F.map(p => matVec(A, p))], ['inverse(A) · (A · F)', F.map(p => matVec(inverse(A), matVec(A, p)))]]
panels(3, (pv0, i) => { const pv = { ...pv0, xmin: -0.6, xmax: 4.6, ymin: -0.6, ymax: 4.8 }; drawGraph(ctx, pv, []); poly(shapes[i][1], colors.curves[i], pv); title(shapes[i][0], pv) })
caption('inverse(A) = [' + inverse(A).map(r => '[' + r + ']').join(', ') + '] is the move that undoes A: shear and stretch, then exactly back.')`,

  'gr-cramer': `${HELP}const A = [[2, 1], [1, -1]], b = [5, 1], [x, y] = cramer(A, b)
const Ax = [[b[0], A[0][1]], [b[1], A[1][1]]]
panels(2, (pv0, i) => {
  const pv = { ...pv0, xmin: -3, xmax: 7, ymin: -2.5, ymax: 4.5 }, M = i ? Ax : A
  drawGraph(ctx, pv, [])
  poly([[0, 0], column(M, 0), add(column(M, 0), column(M, 1)), column(M, 1)], colors.curves[i + 1], pv)
  title(i ? 'column 0 replaced by b\\ndet = ' + determinant(Ax) : 'columns of A\\ndet = ' + determinant(A), pv)
})
caption('cramer(A, b) = [' + [x, y].map(n => Number(n.toFixed(4))) + ']. x is the ratio of the two signed areas: ' + determinant(Ax) + ' / ' + determinant(A) + ' = 2.')`,

  'gr-invertible': `${HELP}const cases = [[[1, 1], [-0.5, 1]], [[1, 2], [0.5, 1]]]
panels(2, (pv0, i) => {
  const A = cases[i], pv = { ...pv0, xmin: -4, xmax: 4, ymin: -5, ymax: 5 }
  drawGraph(ctx, pv, []); drawTransformed(ctx, pv, A, colors.curves[i ? 1 : 2])
  title((isInvertible(A) ? 'invertible' : 'not invertible') + '\\ndeterminant ' + Number(determinant(A).toFixed(4)), pv, isInvertible(A) ? colors.curves[2] : colors.curves[1])
})
caption('An invertible matrix moves the grid to another grid that still covers the plane. A singular one flattens it onto a line, and a line cannot be unflattened.')`,

  // Module 22: orthogonality
  'gr-orthonormal': `${HELP}const v = { ...view, xmin: -2.4, xmax: 3.6, ymin: -1.5, ymax: 2.25 }
drawGraph(ctx, v, []); plotParametric(ctx, v, Math.cos, Math.sin, 0, 2 * Math.PI, colors.axis)
const q1 = [0.6, 0.8], q2 = [-0.8, 0.6]
arrow([0, 0], [3, 4].map(n => n / 2.5), colors.axis, v, '[3, 4] ÷ 2.5'); arrow([0, 0], unit([3, 4]), colors.curves[0], v, 'unit([3, 4])'); arrow([0, 0], q2, colors.curves[1], v, '[−0.8, 0.6]')
ctx.strokeStyle = colors.ink; ctx.beginPath(); const c = add(scale(0.15, q1), scale(0.15, q2)); ctx.moveTo(toScreenX(0.15 * q1[0], v), toScreenY(0.15 * q1[1], v)); ctx.lineTo(toScreenX(c[0], v), toScreenY(c[1], v)); ctx.lineTo(toScreenX(0.15 * q2[0], v), toScreenY(0.15 * q2[1], v)); ctx.stroke()
title('isOrthonormal([[0.6, 0.8], [−0.8, 0.6]]) = ' + isOrthonormal([q1, q2]), v)
caption('Both arrows end on the unit circle (length 1) and meet at a right angle (dot product 0). unit(v) divides v by its length to land it on the circle.')`,

  'gr-gram-schmidt': `${HELP}const a = [3, 4], b = [1, 0], [q1, q2] = gramSchmidt([a, b]), v = { ...view, xmin: -1.8, xmax: 3.4, ymin: -1.45, ymax: 1.8 }
drawGraph(ctx, v, [])
const p = scale(dotProduct(b, q1), q1)
arrow([0, 0], scale(0.3, a), colors.axis, v, 'a (scaled)'); arrow([0, 0], b, colors.ink, v, 'b')
segment(b, p, colors.curves[3], v, 1)
arrow([0, 0], p, colors.curves[3], v, 'part of b along q₁'); arrow(p, add(b, scale(-1, p)), colors.curves[2], v, 'what is left')
arrow([0, 0], q1, colors.curves[0], v, 'q₁'); arrow([0, 0], q2, colors.curves[1], v, 'q₂')
title('gramSchmidt([[3, 4], [1, 0]]) = [' + [q1, q2].map(q => '[' + q.map(n => Number(n.toFixed(2))) + ']').join(', ') + ']', v)
caption('q₁ is a made unit length. From b, take away its shadow on q₁; what is left is perpendicular to q₁, and scaled to length 1 it is q₂.')`,

  'gr-qr': `${HELP}const A = [[3, 1], [4, 0]], { Q, R } = qr(A), v = { ...view, xmin: -3, xmax: 5, ymin: -2, ymax: 4.6 }
drawGraph(ctx, v, [])
const q1 = column(Q, 0), q2 = column(Q, 1)
arrow([0, 0], q1, colors.curves[0], v, 'q₁'); arrow([0, 0], q2, colors.curves[1], v, 'q₂')
arrow([0, 0], scale(R[0][0], q1), colors.axis, v, 'column 0 = ' + Number(R[0][0].toFixed(3)) + ' q₁')
arrow([0, 0], scale(R[0][1], q1), colors.curves[3], v); arrow(scale(R[0][1], q1), scale(R[1][1], q2), colors.curves[2], v, 'column 1 = ' + Number(R[0][1].toFixed(2)) + ' q₁ + ' + Number(R[1][1].toFixed(2)) + ' q₂')
title('qr(A): A = Q R, Q has perpendicular unit columns', v)
caption('R says how to rebuild each column of A from the q’s. It is triangular because column 0 needs only q₁, and column 1 needs q₁ and q₂.')`,

  'gr-least-squares': `${HELP}const A = [[1, 0], [0, 1], [1, 1]], b = [1, 1, 0], best = leastSquares(A, b), v = { ...view, xmin: -1.6, xmax: 2.4, ymin: -1.25, ymax: 1.75 }
drawGraph(ctx, v, [])
A.forEach((row, i) => rowLine([...row, b[i]], colors.curves[i], v))
dot(...best, colors.ink, v)
key([['x = 1', colors.curves[0]], ['y = 1', colors.curves[1]], ['x + y = 0', colors.curves[2]], ['leastSquares: (' + best.map(n => n.toFixed(3)).join(', ') + ')', colors.ink]])
caption('Three equations, two unknowns, no common point: the lines make a triangle. Least squares picks the point whose total squared miss over all three equations is smallest.')`,

  'gr-ph-cooling-fit': `${HELP}const room = 20, data = [0, 5, 10, 15, 20, 25, 30, 35, 40].map((t, i) => [t, room + 70 * Math.exp(-0.05 * t) + [0.8, -0.6, 0.4, -0.9, 0.5, 0.2, -0.4, 0.6, -0.3][i]])
const k = measureCooling(data, room)
panels(2, (pv0, i) => {
  if (!i) { const pv = { ...pv0, xmin: -3, xmax: 44, ymin: 5, ymax: 100 }; drawGraph(ctx, pv, [t => room + 70 * Math.exp(-k * t)]); data.forEach(([t, T]) => dot(t, T, colors.curves[1], pv)); title('temperature against time\\nfitted: 20 + 70e^(−' + k.toFixed(4) + 't)', pv) }
  else { const pv = { ...pv0, xmin: -3, xmax: 44, ymin: 1.5, ymax: 4.8 }; drawGraph(ctx, pv, [t => Math.log(70) - k * t]); data.forEach(([t, T]) => dot(t, Math.log(T - room), colors.curves[1], pv)); title('ln(T − 20) against time\\na straight line with slope −k', pv) }
})
caption('Cooling is exponential, a curve. Taking the log of the excess temperature turns it into a straight line, and least squares fits a line. measureCooling finds k = ' + k.toFixed(4) + '.')`,

  // Module 23: eigenvalues
  'gr-eigen-check': `${HELP}const A = [[2, 1], [1, 2]], v = { ...view, xmin: -4.8, xmax: 4.8, ymin: -3, ymax: 3 }
drawGraph(ctx, v, [])
for (let k = 0; k < 16; k++) { const t = k * Math.PI / 8, x = [Math.cos(t), Math.sin(t)], eig = Math.abs(Math.sin(2 * t)) > 0.99 && k % 2; segment(x, matVec(A, x), eig ? colors.curves[2] : colors.grid, v, eig ? 3 : 1); dot(...x, colors.axis, v); dot(...matVec(A, x), eig ? colors.curves[2] : colors.curves[0], v) }
arrow([0, 0], [1, 1].map(n => n * 3 / Math.SQRT2), colors.curves[2], v, 'λ = ' + eigenvalueOf(A, [1, 1])); arrow([0, 0], [1, -1].map(n => n / Math.SQRT2), colors.curves[1], v, 'λ = ' + eigenvalueOf(A, [1, -1]))
title('Each grey point x on the circle moves to A·x (blue)', v)
caption('Most points are turned as well as stretched. Along [1, 1] the point is only stretched, by 3; along [1, −1] it stays put, λ = 1. Those are the eigenvectors.')`,

  'gr-characteristic': `${HELP}const A = [[4, 1], [2, 3]], p = characteristic(A), v = { ...view, xmin: -1, xmax: 7, ymin: -3, ymax: 6 }
drawGraph(ctx, v, [p])
eigenvalues(A).forEach(l => { dot(l, 0, colors.curves[1], v); ctx.fillStyle = colors.curves[1]; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('λ = ' + Number(l.toFixed(4)), toScreenX(l, v), toScreenY(0, v) + 22) })
title('characteristic(A)(λ) = det(A − λI) = λ² − 7λ + 10', v)
caption('λ is an eigenvalue exactly when A − λI squashes some direction to zero, that is when its determinant is 0. So the eigenvalues are the roots of this polynomial.')`,

  'gr-eigenvectors': `${HELP}const A = [[4, 1], [2, 3]], v = { ...view, xmin: -8, xmax: 8, ymin: -5, ymax: 5 }
drawGraph(ctx, v, [])
;[[5, colors.curves[0]], [2, colors.curves[1]]].forEach(([l, c]) => { const [e] = eigenvectorsFor(A, l), u = unit(e); segment(scale(-8, u), scale(8, u), c, v, 1); arrow([0, 0], u, colors.ink, v); arrow(u, add(matVec(A, u), scale(-1, u)), c, v, 'A·e = ' + l + 'e') })
title('eigenvectorsFor(A, 5) = [' + eigenvectorsFor(A, 5) + ']   eigenvectorsFor(A, 2) = [' + eigenvectorsFor(A, 2) + ']', v)
caption('Each eigenvector is the null space of A − λI: a whole line of directions. A stretches anything on the line by λ and keeps it on the line.')`,

  'gr-diagonalize': `${HELP}const A = [[4, 1], [2, 3]], x = [1, -0.2], v = { ...view, xmin: -1.6, xmax: 1.6, ymin: -1, ymax: 1 }
drawGraph(ctx, v, []); plotParametric(ctx, v, Math.cos, Math.sin, 0, 2 * Math.PI, colors.grid)
segment([-1.5, -1.5], [1.5, 1.5], colors.curves[0], v, 1)
for (let k = 0; k <= 6; k++) { const u = unit(matVec(matPower(A, k), x)); arrow([0, 0], u, colors.curves[(k % 5) + 1], v, 'k = ' + k) }
title('The direction of Aᵏ·x for k = 0 … 6, each scaled to length 1', v)
caption('In the eigenvector coordinates, Aᵏ multiplies one part by 5ᵏ and the other by 2ᵏ. The 5ᵏ part wins, so Aᵏ·x swings round to the λ = 5 eigenvector [1, 1].')`,
  // Module 38: logic
  'gr-lg-rows': `${HELP}blank()
const names = ['p', 'q', 'r'], rows = truthRows(names)
ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = colors.ink
ctx.fillText('row', 150, 36); names.forEach((n, j) => ctx.fillText(n, 230 + 70 * j, 36)); ctx.fillText('T = 1, F = 0', 480, 36)
rows.forEach((row, i) => {
  ctx.fillStyle = colors.text; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(i, 150, 64 + 36 * i)
  names.forEach((n, j) => box(row[n] ? 'T' : 'F', 205 + 70 * j, 45 + 36 * i, row[n] ? colors.curves[2] : colors.curves[1], 50))
  ctx.fillStyle = colors.ink; ctx.font = '16px monospace'; ctx.textAlign = 'center'; ctx.fillText(names.map(n => (row[n] ? 1 : 0)).join(''), 480, 64 + 36 * i)
})
caption('truthRows(["p", "q", "r"]) lists all 2³ = 8 ways to set three letters. Read T as 1 and F as 0 and the rows count down in binary, from 111 to 000.')`,

  'gr-lg-tokens': `${HELP}blank()
const text = '(p -> q) and not p', tokens = logicTokens(text), w = (view.width - 80) / tokens.length
ctx.fillStyle = colors.ink; ctx.font = '24px monospace'; ctx.textAlign = 'center'; ctx.fillText(text, view.width / 2, 90)
tokens.forEach((t, i) => {
  const kind = ['and', 'or', 'not', '->', '<->'].includes(t) ? 3 : /^[A-Za-z]+$/.test(t) ? 0 : 5
  box(t, 40 + w * i + 4, 170, colors.curves[kind], w - 8, 40)
  pxArrow(view.width / 2, 104, 40 + w * i + w / 2, 166, colors.grid)
})
key([['a letter (a statement)', colors.curves[0]], ['an operator word or arrow', colors.curves[3]], ['a bracket', colors.curves[5]]])
caption('logicTokens cuts the text into ' + tokens.length + ' tokens. The spaces only separate them; -> is one token even though it is two characters.')`,

  'gr-lg-atoms': `${HELP}blank()
const t = parseNot({ tokens: ['not', 'not', 'q'], pos: 0 })
tree(t, n => (n.arg ? [n.arg] : []), n => (n.op === 'var' ? n.name : n.op), n => (n.op === 'var' ? colors.curves[0] : colors.curves[3]), 200, 440, 70, 80)
title('parseNot on the tokens not, not, q', view)
caption('parseNot reads one not and then calls itself for whatever follows, so each not wraps the formula after it. A letter ends the chain.')`,

  'gr-lg-levels': `${HELP}blank()
const t = parseIff({ tokens: logicTokens('p or q and r -> not s'), pos: 0 })
const hue = { var: 0, not: 3, and: 2, or: 4, '->': 1, '<->': 5 }
tree(t, n => (n.op === 'var' ? [] : n.arg ? [n.arg] : [n.left, n.right]), n => (n.op === 'var' ? n.name : n.op), n => colors.curves[hue[n.op]], 10, view.width - 10, 60, 72)
title('parseIff on  p or q and r -> not s', view)
caption('and binds tighter than or, and or tighter than ->. So -> is done last and sits at the top; each level of the parser hands tighter operators to the level below it.')`,

  'gr-lg-eval': `${HELP}blank()
const row = { p: true, q: false }, t = parseLogic('(p -> q) and p')
tree(t, n => (n.op === 'var' ? [] : n.arg ? [n.arg] : [n.left, n.right]), n => (n.op === 'var' ? n.name : n.op) + ' = ' + (evalLogic(n, row) ? 'T' : 'F'), n => (evalLogic(n, row) ? colors.curves[2] : colors.curves[1]), 60, view.width - 60, 70, 90)
title('evalLogic(parseLogic("(p -> q) and p"), { p: true, q: false })', view)
caption('Values flow up the tree: the letters get their values from the row, and each operator works out its value from its children. Green is true, red is false.')`,

  'gr-lg-kind': `${HELP}const formulas = ['p or not p', 'p and not p', 'p -> q']
panels(3, (pv, i) => {
  blank(pv)
  const f = formulas[i], tree0 = parseLogic(f)
  truthRows(['p', 'q']).forEach((row, k) => {
    ;['p', 'q'].forEach((n, j) => box(row[n] ? 'T' : 'F', 22 + 46 * j, 80 + 44 * k, row[n] ? colors.curves[2] : colors.curves[1], 38, 32))
    const value = evalLogic(tree0, row)
    box(value ? 'T' : 'F', 132, 80 + 44 * k, value ? colors.curves[2] : colors.curves[1], 58, 32)
  })
  ctx.fillStyle = colors.text; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('p', 41, 70); ctx.fillText('q', 87, 70); ctx.fillText('value', 161, 70)
  title(logicKind(f) + '\\n' + f, pv)
})
caption('A tautology is true in every row, a contradiction in none. Anything else is a contingency: its truth depends on the row.')`,

  'gr-lg-argument': `${HELP}blank()
const premises = ['p -> q', 'q'], conclusion = 'p', bad = counterexample(premises, conclusion)
const cols = ['p', 'q', ...premises, 'so ' + conclusion]
cols.forEach((c, j) => { ctx.fillStyle = colors.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(c, 80 + 90 * j, 60) })
truthRows(['p', 'q']).forEach((row, k) => {
  const values = [row.p, row.q, ...premises.map(f => evalLogic(parseLogic(f), row)), evalLogic(parseLogic(conclusion), row)]
  const all = values.slice(2, 2 + premises.length).every(Boolean), isBad = bad && row.p === bad.p && row.q === bad.q
  if (all) { ctx.fillStyle = isBad ? colors.curves[1] : colors.curves[2]; ctx.globalAlpha = 0.12; ctx.fillRect(40, 74 + 48 * k, 435, 42); ctx.globalAlpha = 1 }
  values.forEach((value, j) => box(value ? 'T' : 'F', 55 + 90 * j, 80 + 48 * k, value ? colors.curves[2] : colors.curves[1], 50, 30))
  if (isBad) { ctx.fillStyle = colors.curves[1]; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('← counterexample', 482, 100 + 48 * k) }
})
title('From "p -> q" and "q", can we conclude p?', view)
caption('Only the shaded rows make every premise true. In one of them p is false, so the argument is not valid: counterexample returns that row, { p: false, q: true }.')`,

  // Module 39: sets, relations and functions
  'gr-st-set': `${HELP}blank()
const items = [5, 1, 5, 3, 1], set = setOf(items)
ctx.fillStyle = colors.text; ctx.font = '14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('the list', 60, 76); ctx.fillText('setOf(the list)', 60, 236)
items.forEach((x, i) => { const repeat = items.indexOf(x) < i; box(x, 200 + 64 * i, 56, repeat ? colors.grid : colors.curves[0], 48, 34); if (repeat) { ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(200 + 64 * i, 90); ctx.lineTo(248 + 64 * i, 56); ctx.stroke(); ctx.lineWidth = 1 } })
set.forEach((x, i) => { box(x, 200 + 64 * i, 216, colors.curves[2], 48, 34); pxArrow(224 + 64 * items.indexOf(x), 94, 224 + 64 * i, 212, colors.axis) })
title('A set keeps one copy of each item', view)
caption('The crossed-out items are repeats. A set only answers "is this in it?", so a second copy adds nothing, and the order of the items does not matter.')`,

  'gr-st-subset': `${HELP}const cases = [[[2, 4], [1, 2, 3, 4]], [[2, 5], [1, 2, 3, 4]]]
panels(2, (pv, i) => {
  blank(pv)
  const [A, B] = cases[i], cx = pv.width / 2, cy = 200
  ctx.strokeStyle = colors.curves[0]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 120, 0, 2 * Math.PI); ctx.stroke()
  ctx.strokeStyle = colors.curves[1]; ctx.beginPath(); ctx.arc(cx + (i ? 85 : 20), cy + 10, 62, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1
  ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = colors.curves[0]; ctx.fillText('B', cx - 100, cy - 90); ctx.fillStyle = colors.curves[1]; ctx.fillText('A', cx + (i ? 85 : 20), cy - 60)
  const spots = i ? { 1: [cx - 70, cy - 30], 3: [cx - 60, cy + 60], 2: [cx + 55, cy + 5], 4: [cx - 10, cy + 85], 5: [cx + 128, cy + 35] } : { 1: [cx - 70, cy - 30], 3: [cx - 60, cy + 60], 2: [cx + 5, cy], 4: [cx + 40, cy + 35] }
  ;[...new Set([...A, ...B])].forEach(x => { ctx.fillStyle = colors.ink; ctx.font = '18px sans-serif'; ctx.fillText(x, ...spots[x]) })
  title('isSubset([' + A + '], [' + B + ']) = ' + isSubset(A, B), pv, isSubset(A, B) ? colors.curves[2] : colors.curves[1])
})
caption('A ⊆ B when every element of A is also in B: circle A fits inside circle B. On the right, 5 is in A but not in B, so A is not a subset.')`,

  'gr-st-power': `${HELP}blank()
const subsets = powerSet(['a', 'b', 'c']), at = new Map()
;[0, 1, 2, 3].forEach(size => { const level = subsets.filter(s => s.length === size); level.forEach((s, i) => at.set(s, [view.width * (i + 1) / (level.length + 1), 330 - 92 * size])) })
subsets.forEach(s => subsets.forEach(t => { if (t.length === s.length + 1 && isSubset(s, t)) { const [x0, y0] = at.get(s), [x1, y1] = at.get(t); ctx.strokeStyle = colors.axis; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke() } }))
subsets.forEach(s => { const [x, y] = at.get(s), text = '{' + s.join(', ') + '}'; ctx.font = '15px monospace'; const w = ctx.measureText(text).width + 18; ctx.fillStyle = colors.bg; ctx.fillRect(x - w / 2, y - 14, w, 28); box(text, x - w / 2, y - 14, colors.curves[s.length], w) })
title('powerSet(["a", "b", "c"]): all 2³ = 8 subsets', view)
caption('Each line adds one element. Each element is either in or out, 2 · 2 · 2 = 8 ways: the same count as the rows of a truth table with three letters.')`,

  'gr-st-pairs': `${HELP}blank()
const A = [1, 2, 3, 4, 5, 6], R = relationFrom(A, (a, b) => b % a === 0), s = 46, x0 = 200, y0 = 46
A.forEach((a, i) => A.forEach((b, j) => box(holds(R, a, b) ? '✓' : '', x0 + s * j, y0 + s * i, holds(R, a, b) ? colors.curves[2] : colors.grid, s - 6, s - 6)))
ctx.fillStyle = colors.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'
A.forEach((a, i) => { ctx.fillText(a, x0 - 20, y0 + s * i + 26); ctx.fillText(a, x0 + s * i + 20, y0 - 10) })
ctx.textAlign = 'right'; ctx.font = '14px sans-serif'; ctx.fillText('a ↓   b →', x0 - 40, y0 - 10)
caption('cartesian(A, A) is all 36 pairs, the whole grid. The relation "a divides b" is the set of ticked pairs: ' + R.length + ' of them.')`,

  'gr-st-properties': `${HELP}blank()
const A = [1, 2, 3, 4], R = relationFrom(A, (a, b) => b % a === 0)
const at = a => [view.width / 2 + 110 * Math.cos(Math.PI * (a - 1) / 2 - Math.PI / 2), 185 + 110 * Math.sin(Math.PI * (a - 1) / 2 - Math.PI / 2)]
R.forEach(([a, b]) => {
  const [x0, y0] = at(a), [x1, y1] = at(b)
  if (a === b) { ctx.strokeStyle = colors.curves[3]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x0 + (x0 - view.width / 2) * 0.22, y0 + (y0 - 185) * 0.22, 16, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1 }
  else pxArrow(x0, y0, x1, y1, colors.curves[0], 24)
})
A.forEach(a => { const [x, y] = at(a); ctx.fillStyle = colors.bg; ctx.beginPath(); ctx.arc(x, y, 22, 0, 2 * Math.PI); ctx.fill(); ctx.strokeStyle = colors.ink; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = colors.ink; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(a, x, y + 6) })
key([['reflexive (a loop on every node): ' + isReflexive(R, A), colors.curves[3]], ['symmetric (every arrow has a return): ' + isSymmetric(R), colors.curves[0]], ['transitive (two hops have a shortcut): ' + isTransitive(R), colors.curves[2]]])
caption('"a divides b" on 1 to 4 as arrows. 1 → 2 and 2 → 4 come with 1 → 4, so it is transitive; 2 → 4 has no 4 → 2, so it is not symmetric.')`,

  'gr-st-classes': `${HELP}blank()
const A = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], classes = classesOf(relationFrom(A, (a, b) => a % 3 === b % 3), A)
classes.forEach((group, i) => {
  const x = 30 + 200 * i
  ctx.fillStyle = colors.curves[i]; ctx.globalAlpha = 0.12; ctx.fillRect(x, 60, 180, 180); ctx.globalAlpha = 1; ctx.strokeStyle = colors.curves[i]; ctx.lineWidth = 2; ctx.strokeRect(x, 60, 180, 180); ctx.lineWidth = 1
  ctx.fillStyle = colors.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('remainder ' + (group[0] % 3), x + 90, 88)
  group.forEach((a, k) => box(a, x + 40 + 54 * (k % 2), 110 + 46 * Math.floor(k / 2), colors.curves[i], 46, 34))
})
title('classesOf(a ~ b when a % 3 === b % 3, 0 … 11)', view)
caption('An equivalence relation sorts things into groups that do not overlap and leave nothing out. Here every number joins the numbers with the same remainder mod 3.')`,

  'gr-st-functions': `${HELP}const cases = [['x ↦ x² on −2 … 2', x => x * x, [-2, -1, 0, 1, 2], [0, 1, 2, 3, 4]], ['x ↦ 2x mod 7 on 0 … 6', x => (2 * x) % 7, [0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]]]
panels(2, (pv, i) => {
  blank(pv)
  const [name, f, A, B] = cases[i], y = (k, n) => 76 + (264 / (n - 1)) * k
  A.forEach((a, k) => { const j = B.indexOf(f(a)); pxArrow(70, y(k, A.length), pv.width - 70, y(j, B.length), colors.curves[i ? 2 : 0], 18) })
  A.forEach((a, k) => box(a, 30, y(k, A.length) - 14, colors.curves[3], 40))
  B.forEach((b, k) => box(b, pv.width - 70, y(k, B.length) - 14, A.some(a => f(a) === b) ? colors.curves[2] : colors.grid, 40))
  title(name + '\\none-to-one: ' + isOneToOne(f, A) + ' · onto: ' + isOnto(f, A, B), pv)
})
caption('One-to-one: no two arrows land on the same place (−1 and 1 both land on 1). Onto: every place on the right is hit (2 and 3 are missed on the left). 2x mod 7 does both: it is a bijection.')`,

  // Module 40: number theory
  'gr-nt-mod': `${HELP}blank()
const rows = [[17, 5], [26, 7]], u = 20
rows.forEach(([a, n], r) => {
  const q = quotient(a, n), m = mod(a, n), y = 80 + 150 * r
  for (let k = 0; k < a; k++) { const inRest = k >= q * n; ctx.fillStyle = inRest ? colors.curves[1] : colors.curves[Math.floor(k / n) % 2 ? 0 : 2]; ctx.globalAlpha = 0.45; ctx.fillRect(40 + u * k, y, u - 2, 34); ctx.globalAlpha = 1 }
  ctx.fillStyle = colors.ink; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left'
  ctx.fillText(a + ' = ' + q + ' × ' + n + ' + ' + m + '      quotient(' + a + ', ' + n + ') = ' + q + ', mod(' + a + ', ' + n + ') = ' + m, 40, y - 14)
})
caption('Take away n as many times as you can (each group of n is a block of colour); what is left over, in red, is the remainder. It is always between 0 and n − 1.')`,

  'gr-nt-gcd': `${HELP}blank()
const a = 1071, b = 462, s = 560 / a
let x = 40, y = 60, w = a, h = b, level = 0, last = null
while (w > 0 && h > 0) {
  const side = Math.min(w, h)
  if (side !== last) { level++; last = side }
  ctx.fillStyle = colors.curves[level % colors.curves.length]; ctx.globalAlpha = 0.35; ctx.fillRect(x, y, side * s, side * s); ctx.globalAlpha = 1; ctx.strokeStyle = colors.ink; ctx.strokeRect(x, y, side * s, side * s)
  if (w >= h) { x += side * s; w -= side } else { y += side * s; h -= side }
}
title('gcd(1071, 462) = ' + gcd(a, b), view)
caption('Cut the biggest squares you can from a 1071 × 462 rectangle, then from what is left, and so on: 2 squares of 462, 3 of 147, then 7 of 21 fill the rest exactly. 21 is the gcd.')`,

  'gr-nt-bezout': `${HELP}const [g, s0, t0] = bezout(5, 3), v = { ...view, xmin: -6, xmax: 6, ymin: -3.75, ymax: 3.75 }
drawGraph(ctx, v, [])
rowLine([5, 3, g], colors.curves[2], v)
for (let x = -5; x <= 5; x++) for (let y = -3; y <= 3; y++) { const value = 5 * x + 3 * y; ctx.fillStyle = value === g ? colors.curves[2] : colors.text; ctx.font = value === g ? 'bold 15px sans-serif' : '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(value, toScreenX(x, v), toScreenY(y, v) + 5) }
title('5x + 3y at every whole-number point (x, y).  bezout(5, 3) = [' + [g, s0, t0] + ']', v)
caption('Every value 5x + 3y is a whole multiple of gcd(5, 3) = 1, and 1 itself turns up on the green line: at (' + s0 + ', ' + t0 + '), the pair bezout finds by running Euclid backwards, and every 3 right and 5 down from there.')`,

  'gr-nt-factor': `${HELP}blank()
const build = (n, fs) => (fs.length === 1 ? { n } : { n, k: [{ n: fs[0] }, build(n / fs[0], fs.slice(1))] })
tree(build(360, primeFactors(360)), t => t.k || [], t => t.n, t => (isPrime(t.n) ? colors.curves[2] : colors.curves[0]), 60, view.width - 120, 40, 52)
title('primeFactors(360) = [' + primeFactors(360) + ']', view)
caption('Keep splitting off the smallest prime until only a prime is left. Green numbers are prime and cannot be split. Every whole number above 1 splits into primes in exactly one way.')`,

  'gr-nt-powmod': `${HELP}blank()
const n = 11, cx = view.width / 2, cy = 196, R = 140, at = r => [cx + R * Math.sin(2 * Math.PI * r / n), cy - R * Math.cos(2 * Math.PI * r / n)]
for (let k = 0; k < 10; k++) { const [x0, y0] = at(powMod(2, k, n)), [x1, y1] = at(powMod(2, k + 1, n)); pxArrow(x0, y0, x1, y1, colors.curves[k % 5], 20) }
for (let r = 0; r < n; r++) { const [x, y] = at(r); ctx.fillStyle = colors.bg; ctx.beginPath(); ctx.arc(x, y, 17, 0, 2 * Math.PI); ctx.fill(); ctx.strokeStyle = r ? colors.ink : colors.grid; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = r ? colors.ink : colors.axis; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(r, x, y + 5) }
title('Powers of 2 mod 11: 1, 2, 4, 8, 5, 10, 9, 7, 3, 6, then 1 again', view)
caption('On a clock with 11 hours, doubling visits every nonzero hour and returns to 1 after 10 steps. powMod(7, 1000, 13) = ' + powMod(7, 1000, 13) + ' comes from about 10 squarings, never the 845-digit 7¹⁰⁰⁰.')`,

  'gr-nt-inverse': `${HELP}const mods = [7, 8]
panels(2, (pv, i) => {
  blank(pv)
  const n = mods[i], s = Math.min(36, (pv.width - 60) / (n - 1)), x0 = 44, y0 = 64
  for (let a = 1; a < n; a++) for (let b = 1; b < n; b++) { const one = mod(a * b, n) === 1; box(mod(a * b, n), x0 + s * (b - 1), y0 + s * (a - 1), one ? colors.curves[2] : colors.grid, s - 4, s - 4) }
  ctx.fillStyle = colors.ink; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'
  for (let a = 1; a < n; a++) { ctx.fillText(a, x0 - 16, y0 + s * (a - 1) + s / 2 + 3); ctx.fillText(a, x0 + s * (a - 1) + s / 2 - 2, y0 - 8) }
  title('a × b mod ' + n + (i ? '\\nrows 2, 4, 6 have no 1: no inverse' : '\\nevery row has one 1: modInverse(3, 7) = ' + modInverse(3, 7)), pv)
})
caption('The inverse of a mod n is the b that makes a × b leave remainder 1 (green). Mod a prime every row has one; mod 8 the even numbers share a factor 2 with 8 and have none.')`,

  'gr-nt-rsa': `${HELP}blank()
const key = rsaKeys(61, 53, 17), m = 65, c = encrypt(m, key), back = decrypt(c, key)
const steps = [['message', m, colors.curves[0]], ['locked: mᵉ mod n', c, colors.curves[1]], ['unlocked: cᵈ mod n', back, colors.curves[2]]]
steps.forEach(([label, value, color], i) => { const x = 40 + 210 * i; box(value, x, 150, color, 150, 60); ctx.fillStyle = colors.text; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(label, x + 75, 134); if (i) pxArrow(x - 58, 180, x - 4, 180, colors.ink) })
ctx.fillStyle = colors.ink; ctx.font = '15px sans-serif'; ctx.textAlign = 'left'
ctx.fillText('public key: n = ' + key.n + ' = 61 × 53, e = ' + key.e + '   (anyone can lock)', 40, 270)
ctx.fillText('private key: d = ' + key.d + '   (only the owner can unlock)', 40, 296)
title('rsaKeys(61, 53, 17), then encrypt and decrypt', view)
caption('Locking needs only n and e. Unlocking needs d, and finding d needs the factors 61 and 53 of n. With n hundreds of digits long, nobody can find them.')`,

  // Module 41: induction and recursion
  'gr-in-test': `${HELP}blank()
const fail = firstFailure(n => isPrime(n * n + n + 41), 0, 100)
for (let n = 0; n <= 47; n++) { const p = isPrime(n * n + n + 41), x = 28 + 49 * (n % 12), y = 46 + 72 * Math.floor(n / 12); box(n, x, y, p ? colors.curves[2] : colors.curves[1], 44, 30); ctx.fillStyle = colors.text; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n * n + n + 41, x + 22, y + 46) }
title('Is n² + n + 41 prime? (green: yes)   firstFailure: n = ' + fail, view)
caption('Forty examples in a row work, and the pattern still breaks: at n = 40 it gives 1681 = 41². Examples can find a mistake, but no number of them proves a claim about every n.')`,

  'gr-in-identity': `${HELP}const f = n => n ** 3, g = n => 6 * n * n - 11 * n + 6, v = { ...view, xmin: -0.6, xmax: 4.8, ymin: -22, ymax: 72 }
drawGraph(ctx, v, [f, g])
;[1, 2, 3].forEach(n => dot(n, f(n), colors.curves[2], v)); dot(4, f(4), colors.curves[0], v); dot(4, g(4), colors.curves[1], v)
key([['n³', colors.curves[0]], ['6n² − 11n + 6', colors.curves[1]], ['samePolynomial(…, 3) = ' + samePolynomial(f, g, 3), colors.ink]])
caption('These two cubics agree at n = 1, 2 and 3, and then split apart (64 against 58 at n = 4). Two polynomials of degree d that agree at d + 1 points are the same, so checking 4 points settles it.')`,

  'gr-in-induction': `${HELP}blank()
const n = 6, s = 34, x0 = 200, y0 = 70
for (let i = 1; i <= n; i++) for (let j = 0; j <= n; j++) { const mine = j < i; ctx.fillStyle = mine ? colors.curves[0] : colors.curves[1]; ctx.globalAlpha = 0.4; ctx.fillRect(x0 + s * j, y0 + s * (i - 1), s - 3, s - 3); ctx.globalAlpha = 1 }
ctx.fillStyle = colors.ink; ctx.font = '14px sans-serif'; ctx.textAlign = 'right'; for (let i = 1; i <= n; i++) ctx.fillText(i, x0 - 10, y0 + s * (i - 1) + 22)
const r = induction(k => k * (k + 1) / 2, k => k, 2)
title('1 + 2 + … + 6 twice fills a 6 × 7 rectangle.  induction: base ' + r.base + ', step ' + r.step, view)
caption('The blue staircase is 1 + 2 + … + n. A second, upside-down copy (red) completes an n × (n + 1) rectangle, so the sum is n(n + 1)/2. Induction checks that adding row n + 1 keeps it true.')`,

  'gr-in-fib': `${HELP}blank()
const calls = n => (n < 2 ? { n } : { n, k: [calls(n - 1), calls(n - 2)] })
tree(calls(5), t => t.k || [], t => 'f' + t.n, t => colors.curves[t.n % 6], 10, view.width - 10, 44, 62)
title('fibSlow(5) makes ' + countCalls(5) + ' calls', view)
caption('Same colour, same question: fib(3) is worked out twice and fib(2) three times. The number of calls grows like the Fibonacci numbers themselves, about 1.6 times per extra n.')`,

  'gr-in-memo': `${HELP}blank()
const seen = new Set()
const calls = n => { if (seen.has(n)) return { n, remembered: true }; const node = n < 2 ? { n } : { n, k: [calls(n - 1), calls(n - 2)] }; seen.add(n); return node }
tree(calls(6), t => t.k || [], t => 'f' + t.n + (t.remembered ? ' ✓' : ''), t => (t.remembered ? colors.grid : colors.curves[t.n % 6]), 10, view.width - 10, 44, 46)
title('fib(6) with memoize: ✓ answers come from memory.  fib(80) = ' + fib(80), view)
caption('Each question is worked out once, the first time it is asked. A repeat (grey, ✓) is looked up at once and has no calls below it, so fib(n) needs about 2n calls instead of about 1.6ⁿ.')`,

  'gr-in-strong': `${HELP}blank()
const u = 12
for (let n = 12; n <= 21; n++) {
  const y = 66 + 27 * (n - 12)
  ctx.fillStyle = colors.ink; ctx.font = '13px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(n, 60, y + 16)
  let x = 70; stamps(n).forEach(c => { ctx.fillStyle = c === 4 ? colors.curves[0] : colors.curves[1]; ctx.globalAlpha = 0.45; ctx.fillRect(x, y, c * u - 3, 22); ctx.globalAlpha = 1; ctx.fillStyle = colors.ink; ctx.textAlign = 'center'; ctx.fillText(c, x + c * u / 2, y + 16); x += c * u })
}
key([['4p stamp', colors.curves[0]], ['5p stamp', colors.curves[1]]])
caption('Every amount from 12p up can be paid with 4p and 5p stamps. stamps(n) pays n − 4 and adds one 4p stamp, so it leans on the case 4 below, not the one just below: strong induction.')`,

  'gr-in-trees': `${HELP}blank()
const t = parse(tokenize('1 + 2 * 3 - 4')), c = treeCounts(t)
tree(t, n => (n.type === 'binary' ? [n.left, n.right] : []), n => (n.type === 'binary' ? n.op : n.value), n => (n.type === 'binary' ? colors.curves[4] : colors.curves[0]), 80, view.width - 80, 60, 80)
title('treeCounts(parse(tokenize("1 + 2 * 3 - 4"))) = ' + c.leaves + ' leaves, ' + c.ops + ' operators', view)
caption('In any tree of two-sided operators, leaves = operators + 1. It is true for a single number, and joining two trees with one more operator keeps it true. That is structural induction.')`,
  // Module 42: counting
  'gr-ct-product': `${HELP}blank()
const lists = [['soup', 'salad'], ['fish', 'pasta', 'pie']], meals = allChoices(lists)
const node = (name, depth) => ({ name, k: depth < lists.length ? lists[depth].map(x => node(x, depth + 1)) : [] })
tree(node('start', 0), t => t.k, t => t.name, t => colors.curves[t.k.length ? (t.name === 'start' ? 5 : 0) : 2], 20, view.width - 20, 60, 110)
title('allChoices: ' + meals.length + ' meals = 2 starters × 3 mains', view)
caption('Every starter branches into every main, so the leaves are the meals: 2 × 3 = 6. Each further independent choice multiplies the count again.')`,

  'gr-ct-perm': `${HELP}blank()
const orders = arrangements(['a', 'b', 'c']), hue = { a: 0, b: 1, c: 2 }
orders.forEach((order, i) => order.forEach((x, j) => box(x, 230 + 56 * j, 66 + 42 * i, colors.curves[hue[x]], 46, 34)))
ctx.fillStyle = colors.text; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'
;['3 choices', '2 left', '1 left'].forEach((t, j) => ctx.fillText(t, 253 + 56 * j, 56))
title('arrangements(["a", "b", "c"]): 3 · 2 · 1 = ' + orders.length + ' orders.  nPr(8, 3) = ' + nPr(8, 3), view)
caption('Order matters: abc and bac are different. The first place has 3 choices, the second 2, the last 1. Choosing 3 of 8 in order gives 8 · 7 · 6 = 336.')`,

  'gr-ct-choose': `${HELP}blank()
const items = ['a', 'b', 'c', 'd'], s = 56, x0 = 230, y0 = 60
items.forEach((p, i) => items.forEach((q, j) => { if (i !== j) box(p + q, x0 + s * j, y0 + s * i, i < j ? colors.curves[2] : colors.curves[1], s - 8, s - 8) }))
ctx.fillStyle = colors.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'
items.forEach((p, i) => { ctx.fillText(p, x0 - 22, y0 + s * i + 32); ctx.fillText(p, x0 + s * i + 24, y0 - 10) })
title('Choosing 2 of 4: 12 ordered pairs, but nCr(4, 2) = ' + nCr(4, 2) + ' choices', view)
caption('Each green choice also appears in red, in the other order. Combinations ignore order, so divide the ordered count by the 2! ways to order each pair: 12 / 2 = 6.')`,

  'gr-ct-binomial': `${HELP}blank()
for (let n = 0; n <= 6; n++) { const row = binomialRow(n); row.forEach((c, k) => box(c, view.width / 2 + (k - n / 2) * 62 - 26, 40 + 42 * n, n === 6 ? colors.curves[1] : colors.curves[0], 52, 32)) }
title('binomialRow(n) for n = 0 … 6', view)
caption('Row 6 is the coefficients of (1 + x)⁶: 1 + 6x + 15x² + 20x³ + … Each entry is nCr(6, k), the ways to choose which k of the six brackets give an x.')`,

  'gr-ct-pigeon': `${HELP}blank()
const items = [17, 3, 42, 8, 101, 64], pair = sharedHole(items, n => n % 5)
for (let h = 0; h < 5; h++) {
  const x = 30 + 120 * h, inside = items.filter(n => n % 5 === h), shared = inside.length > 1
  ctx.strokeStyle = shared ? colors.curves[1] : colors.axis; ctx.lineWidth = 2; ctx.strokeRect(x, 90, 100, 200); ctx.lineWidth = 1
  ctx.fillStyle = colors.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('n % 5 = ' + h, x + 50, 80)
  inside.forEach((n, k) => box(n, x + 20, 110 + 44 * k, shared ? colors.curves[1] : colors.curves[0], 60, 34))
}
title('6 numbers, 5 remainders: sharedHole finds ' + pair.join(' and '), view)
caption('Six pigeons in five holes means some hole holds two. Here 17 and 42 both leave remainder 2, so their difference, 25, is a multiple of 5.')`,

  'gr-ct-inclusion': `${HELP}blank()
const s = 28, x0 = 300, y0 = 40
for (let n = 1; n <= 100; n++) {
  const hits = [2, 3, 5].filter(d => n % d === 0).length, x = x0 + s * ((n - 1) % 10), y = y0 + s * Math.floor((n - 1) / 10)
  ctx.fillStyle = hits ? colors.curves[hits === 1 ? 0 : hits === 2 ? 3 : 1] : colors.bg; ctx.globalAlpha = hits ? 0.25 + 0.2 * hits : 1; ctx.fillRect(x, y, s - 2, s - 2); ctx.globalAlpha = 1
  ctx.fillStyle = colors.ink; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n, x + s / 2 - 1, y + s / 2 + 4)
}
key([['divisible by one of 2, 3, 5', colors.curves[0]], ['by two of them', colors.curves[3]], ['by all three', colors.curves[1]]])
caption('divisibleByAny(100, [2, 3, 5]) = ' + divisibleByAny(100, [2, 3, 5]) + ' = 50 + 33 + 20 − 16 − 10 − 6 + 3. Adding the three counts counts the darker squares twice or three times; subtracting and adding back fixes it.')`,

  'gr-ct-stars': `${HELP}blank()
const shares = [[2, 1, 2], [5, 0, 0], [0, 0, 5], [1, 3, 1], [0, 2, 3], [3, 2, 0]]
shares.forEach((share, i) => {
  const y = 40 + 50 * i
  let x = 200
  share.forEach((count, j) => { for (let k = 0; k < count; k++) { box('★', x, y, colors.curves[j], 34, 34); x += 40 } if (j < 2) { ctx.fillStyle = colors.ink; ctx.fillRect(x + 6, y - 4, 4, 42); x += 22 } })
  ctx.fillStyle = colors.text; ctx.font = '15px monospace'; ctx.textAlign = 'left'; ctx.fillText('(' + share + ')', 80, y + 23)
})
title('5 sweets for 3 children: sharings(5, 3) = ' + sharings(5, 3) + ' = nCr(7, 2)', view)
caption('Line up 5 stars and 2 bars: the bars cut the stars into three shares. Every sharing is one choice of which 2 of the 7 places hold the bars.')`,

  // Module 43: discrete probability
  'gr-pr-chance': `${HELP}blank()
const s = 46, x0 = 290, y0 = 40, p = chance(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b === 7)
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) box(a + b, x0 + s * (b - 1), y0 + s * (a - 1), a + b === 7 ? colors.curves[2] : colors.grid, s - 6, s - 6)
ctx.fillStyle = colors.ink; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'
for (let k = 1; k <= 6; k++) { ctx.fillText(k, x0 - 18, y0 + s * (k - 1) + 26); ctx.fillText(k, x0 + s * (k - 1) + 20, y0 - 8) }
key([['P(sum is 7) = 6/36 = ' + p.toFixed(4), colors.curves[2]]])
caption('Two dice have 36 equally likely outcomes, one per square. The chance of an event is the share of squares where it happens: 6 of the 36 make 7.')`,

  'gr-pr-mean': `${HELP}const dist = distribution(allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]), ([a, b]) => a + b)
const m = expectation(dist), sd = Math.sqrt(variance(dist)), v = { ...view, xmin: 0.5, xmax: 13.5, ymin: -0.03, ymax: 0.21 }
drawGraph(ctx, v, [])
ctx.fillStyle = colors.curves[2]; ctx.globalAlpha = 0.12; ctx.fillRect(toScreenX(m - sd, v), 0, toScreenX(m + sd, v) - toScreenX(m - sd, v), v.height); ctx.globalAlpha = 1
dist.forEach(([x, p]) => bar(x, p, colors.curves[0], v))
ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(toScreenX(m, v), 0); ctx.lineTo(toScreenX(m, v), v.height); ctx.stroke(); ctx.lineWidth = 1
title('Sum of two dice: expectation ' + m.toFixed(2) + ', standard deviation √variance = ' + sd.toFixed(2), v)
caption('The expectation is the balance point of the bars (red). The green band is one standard deviation either side: it measures how far a typical roll lands from 7.')`,

  'gr-pr-given': `${HELP}blank()
const s = 46, x0 = 290, y0 = 40, outcomes = allChoices([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]])
const A = ([a, b]) => a === b, B = ([a, b]) => a + b === 8
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const o = [a, b], inB = B(o); box(a + ',' + b, x0 + s * (b - 1), y0 + s * (a - 1), inB && A(o) ? colors.curves[1] : inB ? colors.curves[0] : A(o) ? colors.curves[3] : colors.grid, s - 6, s - 6) }
key([['B: the sum is 8', colors.curves[0]], ['A: a double', colors.curves[3]], ['both: given(A, B) = 1/5', colors.curves[1]]])
caption('Knowing B happened shrinks the world to B\\'s 5 squares. Only one of them, 4 and 4, is a double, so P(A given B) = 1/5, though P(A) alone is 6/36 = 1/6.')`,

  'gr-pr-bayes': `${HELP}blank()
const prior = 0.01, sens = 0.99, fp = 0.05, cols = 50, rows = 20, s = 11, x0 = 45, y0 = 72
const sick = Math.round(prior * 1000), sickPos = Math.round(sick * sens), healthyPos = Math.round((1000 - sick) * fp)
for (let i = 0; i < 1000; i++) {
  const x = x0 + s * (i % cols), y = y0 + s * Math.floor(i / cols)
  const kind = i < sickPos ? 1 : i < sick ? 3 : i < sick + healthyPos ? 0 : -1
  ctx.fillStyle = kind < 0 ? colors.grid : colors.curves[kind]; ctx.beginPath(); ctx.arc(x + 5, y + 5, 4.2, 0, 2 * Math.PI); ctx.fill()
}
key([['ill, tests positive: ' + sickPos, colors.curves[1]], ['well, tests positive: ' + healthyPos, colors.curves[0]]])
caption('1000 people, 1% ill, a test that is 99% sensitive with 5% false positives. Of the ' + (sickPos + healthyPos) + ' positives only ' + sickPos + ' are ill: bayes(0.01, 0.99, 0.05) = ' + bayes(prior, sens, fp).toFixed(3) + '.')`,

  'gr-pr-birthday': `${HELP}const v = { ...view, xmin: -3, xmax: 72, ymin: -0.12, ymax: 1.12 }
drawGraph(ctx, v, [])
let prev = null
for (let n = 1; n <= 70; n++) { const p = birthday(n); if (prev) segment(prev, [n, p], colors.curves[0], v, 2); prev = [n, p] }
level(0.5, 'one chance in two', colors.curves[1], v)
dot(23, birthday(23), colors.curves[1], v)
title('birthday(n): the chance that two of n people share a birthday.  birthday(23) = ' + birthday(23).toFixed(4), v)
caption('With 23 people there are 253 pairs, and each pair is a chance of a match. That is why it passes 50% so early, and is near certain by 70.')`,

  'gr-pr-monte': `${HELP}const v = { ...view, xmin: -0.25, xmax: 1.35, ymin: -0.05, ymax: 1.05 }
drawGraph(ctx, v, [])
const points = []
const est = 4 * estimate(u => { const x = u(), y = u(); points.push([x, y]); return x * x + y * y < 1 }, 3000, 777)
points.forEach(([x, y]) => { ctx.fillStyle = x * x + y * y < 1 ? colors.curves[0] : colors.curves[1]; ctx.fillRect(toScreenX(x, v) - 1.5, toScreenY(y, v) - 1.5, 3, 3) })
plotFunction(ctx, v, x => (x <= 1 ? Math.sqrt(1 - x * x) : NaN), colors.ink)
title('3000 random points: 4 × (share inside the quarter circle) = ' + est.toFixed(4), v)
caption('The quarter circle covers π/4 of the square, so the share of random points that land inside it estimates π/4. More points give a better estimate, slowly.')`,

  // Module 44: recurrences and generating functions
  'gr-rc-roots': `${HELP}const roots = recurrenceRoots([1, 1]).map(r => r[0]), v = { ...view, xmin: -2.4, xmax: 2.8, ymin: -1.6, ymax: 2.2 }
drawGraph(ctx, v, [x => x * x - x - 1])
roots.forEach(r => { dot(r, 0, colors.curves[1], v); ctx.fillStyle = colors.curves[1]; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(r.toFixed(4), toScreenX(r, v), toScreenY(0, v) + 24) })
title('Fibonacci, aₙ = aₙ₋₁ + aₙ₋₂, tries aₙ = rⁿ: r² = r + 1', v)
caption('The roots of r² − r − 1 are φ = 1.618… and −0.618…. Every solution of the recurrence is a mix A φⁿ + B (−0.618…)ⁿ, the same idea as eˡᵗ for differential equations.')`,

  'gr-rc-closed': `${HELP}const F = closedForm([1, 1], [0, 1]), phi = (1 + Math.sqrt(5)) / 2, v = { ...view, xmin: -0.6, xmax: 12.6, ymin: -14, ymax: 160 }
drawGraph(ctx, v, [x => phi ** x / Math.sqrt(5)])
const fib = [0, 1]; for (let n = 2; n <= 12; n++) fib.push(fib[n - 1] + fib[n - 2])
fib.forEach((f, n) => { dot(n, f, colors.curves[1], v); ctx.fillStyle = colors.text; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(F(n)), toScreenX(n, v), toScreenY(f, v) - 10) })
title('closedForm([1, 1], [0, 1])(n) gives exactly the Fibonacci numbers', v)
caption('The curve is φⁿ/√5 alone. The second term, (−0.618…)ⁿ/√5, shrinks so fast that Fₙ is just φⁿ/√5 rounded to the nearest whole number.')`,

  'gr-rc-matrix': `${HELP}blank()
const Q = [[1, 1], [1, 0]]
for (let k = 1; k <= 6; k++) {
  const M = matrixPower(Q, k), x = 30 + 100 * (k - 1)
  ctx.fillStyle = colors.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Q' + '¹²³⁴⁵⁶'[k - 1], x + 40, 120)
  M.forEach((row, i) => row.forEach((n, j) => box(n, x + 40 * j, 136 + 40 * i, i === 0 && j === 1 ? colors.curves[1] : colors.curves[0], 36, 34)))
}
title('matrixPower([[1, 1], [1, 0]], k) for k = 1 … 6', view)
caption('Q = [[1, 1], [1, 0]] turns (Fₙ, Fₙ₋₁) into (Fₙ₊₁, Fₙ), so Qᵏ holds Fibonacci numbers, with Fₖ in red. Squaring repeatedly reaches Q⁷⁰ in a handful of products.')`,

  'gr-rc-divide': `${HELP}blank()
const n = 16, w = 560, x0 = 40
for (let level = 0; (n >> level) >= 1; level++) {
  const parts = 2 ** level, size = n >> level, y = 40 + 56 * level
  for (let i = 0; i < parts; i++) box(size, x0 + (w / parts) * i, y, colors.curves[level % 6], w / parts - 4, 36)
  ctx.fillStyle = colors.text; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('= ' + n, x0 + w + 8, y + 23)
}
title('T(n) = 2 T(n/2) + n for n = 16: every level does n work', view)
caption('Halving 16 takes log₂ 16 = 4 halvings, so there are 5 levels of n work each. That is n log n growth: divideAndConquer(2, 2, n => n, 1024) = ' + divideAndConquer(2, 2, m => m, 1024) + ' = 1024 · 10.')`,

  'gr-rc-series': `${HELP}const die = [0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], two = seriesProduct(die, die), v = { ...view, xmin: 0.5, xmax: 13.5, ymin: -0.8, ymax: 7.4 }
drawGraph(ctx, v, [])
two.forEach((c, k) => { if (c) { bar(k, c, colors.curves[0], v); ctx.fillStyle = colors.ink; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(c, toScreenX(k, v), toScreenY(c, v) - 6) } })
title('(x + x² + … + x⁶)² = seriesProduct(die, die), with room for 13 terms', v)
caption('Multiplying the dice polynomials adds the exponents, which are the faces. So the coefficient of xᵏ counts the ways two dice sum to k: the 1, 2, … 6 … 1 shape from the probability module.')`,

  'gr-rc-change': `${HELP}blank()
const coins = [1, 2, 5], s = 48, x0 = 100, y0 = 70
for (let r = 0; r < coins.length; r++) for (let n = 0; n <= 10; n++) { const ways = coinWays(coins.slice(0, r + 1), n); box(ways, x0 + s * n, y0 + 50 * r, colors.curves[r], s - 6, 38) }
ctx.fillStyle = colors.ink; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'right'
coins.forEach((c, r) => ctx.fillText('{' + coins.slice(0, r + 1).join(', ') + '}', x0 - 8, y0 + 50 * r + 24)); ctx.textAlign = 'center'
for (let n = 0; n <= 10; n++) ctx.fillText(n, x0 + s * n + 21, y0 - 12)
title('coinWays: ways to make each amount from 0 to 10', view)
caption('Each new coin adds the ways that use it to the ways that do not: the ways for n with 1, 2, 5 are the ways without the 5, plus the ways for n − 5 with all three. coinWays([1, 2, 5], 10) = ' + coinWays(coins, 10) + '.')`,

  // Module 45: graphs and trees
  'gr-gt-degree': `${HELP}${NET}const g = graphFrom('${CITY}'), d = degrees(g)
blank(); ctx.save(); ctx.translate(view.width * 0.08, 10); ctx.scale(0.84, 0.84)
network(g, { label: v => d[v], nodeColour: v => colors.curves[d[v] % 6] })
ctx.restore()
title('degrees: ' + g.nodes.map(v => v + ' ' + d[v]).join(', ') + '. They add up to ' + Object.values(d).reduce((a, b) => a + b, 0) + ' = 2 × ' + g.edges.length + ' edges', view)
caption('Each node shows its degree, the number of edges at it. Each edge has two ends and adds 1 to two degrees, so the degrees always add up to twice the edges.')`,

  'gr-gt-walks': `${HELP}${NET}const g = graphFrom('A-B, B-C, C-A, C-D'), W = walks(g, 2)
blank(); ctx.save(); ctx.translate(view.width * 0.2, 10); ctx.scale(0.8, 0.8)
network(g)
ctx.restore()
ctx.fillStyle = colors.ink; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('walks(g, 2)', 12, 26)
ctx.font = '15px monospace'
g.nodes.forEach((v, i) => { ctx.fillStyle = colors.text; ctx.fillText(v, 12, 70 + 24 * i); ctx.fillText(v, 36 + 34 * i, 50); W[i].forEach((n, j) => { ctx.fillStyle = i === j ? colors.curves[1] : colors.ink; ctx.fillText(n, 36 + 34 * j, 70 + 24 * i) }) })
caption('Entry (u, v) of A² counts the 2-step walks from u to v. The red diagonal counts the ways out and straight back, which is each node\\'s degree.')`,

  'gr-gt-components': `${HELP}${NET}const g = graphFrom('A-B, C-D, E-F, D-F, G, B-H'), parts = components(g)
const which = v => parts.findIndex(p => p.includes(v))
blank(); ctx.save(); ctx.translate(view.width * 0.08, 10); ctx.scale(0.84, 0.84)
network(g, { nodeColour: v => colors.curves[which(v) % 6] })
ctx.restore()
title('components(g): ' + parts.length + ' pieces, ' + parts.map(p => '{' + p.join(', ') + '}').join('  '), view)
caption('A component is a piece you can walk all round without lifting the pen. Each colour is one piece; G, with no edges, is a piece on its own.')`,

  // Module 10 (physics): velocity from data
  'gr-ph-velocity-data': `${HELP}const states = simulate(body(0, 0, 0, 20), 0.4, 10, gravity(10)), v = { ...view, xmin: -0.5, xmax: 4.5, ymin: -9, ymax: 29 }, i = 3
drawGraph(ctx, v, [])
const a = states[i - 1], b = states[i + 1], speed = velocityAt(states, 'y', i)
segment([a.t - 0.6, a.y - 0.6 * speed], [b.t + 0.6, b.y + 0.6 * speed], colors.curves[1], v)
states.forEach((s, k) => dot(s.t, s.y, k === i - 1 || k === i + 1 ? colors.curves[1] : colors.curves[0], v))
ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(toScreenX(states[i].t, v), toScreenY(states[i].y, v), 9, 0, 2 * Math.PI); ctx.stroke(); ctx.lineWidth = 1
title('velocityAt(states, "y", 3) = ' + ${show('speed')} + ' m/s', v)
caption('The ball’s height was recorded every 0.4 s: dots, not a formula. The velocity at the ringed dot is the slope of the red line through its two neighbours, change in height over change in time. Near the top the slopes flatten; after it they turn negative.')`,

  // Module 25: surfaces
  'gr-faces': `${HELP}const view3 = { width: view.width, height: view.height - 20, scale: 50, distance: 14 }, camera = { turn: -0.6, tilt: 0.55 }
const grid = surfaceGrid(makeFunction2('sin(x) cos(y)', 'x', 'y'), 3, 4), faces = gridFaces(grid), at = p => project(toCamera(p, camera), view3)
blank()
faces.forEach((face, k) => { ctx.beginPath(); face.forEach(p => ctx.lineTo(...at(p))); ctx.closePath(); ctx.fillStyle = (k + Math.floor(k / 4)) % 2 ? colors.curves[0] : colors.curves[2]; ctx.globalAlpha = 0.3; ctx.fill(); ctx.globalAlpha = 1 })
drawWireframe(ctx, view3, camera, grid, colors.axis)
const face = faces[9]
ctx.beginPath(); face.forEach(p => ctx.lineTo(...at(p))); ctx.closePath(); ctx.strokeStyle = colors.curves[1]; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1
face.forEach((p, j) => { const [px, py] = at(p); ctx.fillStyle = colors.curves[1]; ctx.beginPath(); ctx.arc(px, py, 5, 0, 2 * Math.PI); ctx.fill(); ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(j, px, py - 9) })
title('gridFaces(grid): ' + grid.length + ' × ' + grid.length + ' points make ' + faces.length + ' faces', view)
caption('Each face is four neighbouring points of the net, listed in order round its edge: the red face shows the order 0, 1, 2, 3. Lines alone cannot be filled; faces can. Next, the painter fills them back to front.')`,

  'gr-normal': `${HELP}const view3 = { width: view.width, height: view.height, scale: 42, distance: 14 }, camera = { turn: -0.6, tilt: 0.55 }, at = p => project(toCamera(p, camera), view3)
blank(); drawAxes3(ctx, view3, camera)
const showFace = (face, color) => {
  const n = faceNormal(face), mid = [0, 1, 2].map(i => face.reduce((s, p) => s + p[i], 0) / 4), tip = mid.map((m, i) => m + 2 * n[i])
  ctx.beginPath(); face.forEach(p => ctx.lineTo(...at(p))); ctx.closePath(); ctx.fillStyle = color; ctx.globalAlpha = 0.3; ctx.fill(); ctx.globalAlpha = 1
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 3; line3(ctx, view3, camera, mid, tip); ctx.lineWidth = 1
  const [px, py] = at(tip); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, 5, 0, 2 * Math.PI); ctx.fill()
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('[' + n.map(c => Number(c.toFixed(2))).join(', ') + ']', px + 9, py - 4)
}
showFace([[-3.5, -1, 0], [-1.5, -1, 0], [-1.5, 1, 0], [-3.5, 1, 0]], colors.curves[0])
showFace([[0.5, -1, 0], [2.5, -1, 2], [2.5, 1, 2], [0.5, 1, 0]], colors.curves[1])
title('faceNormal(face): the arrow of length 1 standing straight out of a face', view)
caption('The flat face’s normal points straight up, [0, 0, 1]. The tilted face rises towards +x, so its normal leans back towards −x. Lighting uses this: a face is brightest when its normal points at the light.')`,

  // Module 26: partial derivatives and tangent planes
  'gr-partials': `${HELP}const text = 'x^2*y + sin(y)', p = partials(text), fx = partialAt(text, 'x', 1, 2), fy = partialAt(text, 'y', 1, 2)
panels(2, (v, i) => {
  const box = i ? { ...v, xmin: -0.6, xmax: 4.6, ymin: -2.5, ymax: 7 } : { ...v, xmin: -1.6, xmax: 3.2, ymin: -5, ymax: 16 }
  const g = i ? y => y + Math.sin(y) : x => 2 * x * x + Math.sin(2), at = i ? 2 : 1
  drawGraph(ctx, box, [g])
  drawLineThrough(ctx, box, at, g(at), i ? fy : fx, colors.curves[1])
  dot(at, g(at), colors.curves[1], box)
  title(i ? 'Hold x = 1, move y\\nslope ∂f/∂y = ' + Number(fy.toFixed(4)) : 'Hold y = 2, move x\\nslope ∂f/∂x = ' + Number(fx.toFixed(4)), box)
})
caption('f = x²y + sin(y) at (1, 2). partials(text) gives x: ' + p.x + ' and y: ' + p.y + '. Freeze one variable and f is an ordinary curve; each partial is that curve’s slope.')`,

  'gr-differential': `${HELP}const v = { ...view, xmin: -0.9, xmax: 8.06, ymin: -1.2, ymax: 4.4 }, dx = 0.6, dy = 0.4, df = differential((x, y) => x * y, 2, 3, dx, dy)
drawGraph(ctx, v, [])
poly([[0, 0], [2, 0], [2, 3], [0, 3]], colors.curves[0], v)
poly([[2, 0], [2 + dx, 0], [2 + dx, 3], [2, 3]], colors.curves[1], v)
poly([[0, 3], [2, 3], [2, 3 + dy], [0, 3 + dy]], colors.curves[2], v)
poly([[2, 3], [2 + dx, 3], [2 + dx, 3 + dy], [2, 3 + dy]], colors.curves[3], v)
const label = (text, x, y, color, align = 'center') => { ctx.font = 'bold 14px sans-serif'; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(text, toScreenX(x, v), toScreenY(y, v) + 5) }
label('x·y = 2·3 = 6', 1, 1.5, colors.ink)
label('y·dx = 3·0.6 = 1.8', 2.75, 1.5, colors.curves[1], 'left')
label('x·dy = 2·0.4 = 0.8', 1, 3.2, colors.ink)
label('dx·dy = 0.24', 2.75, 3.2, colors.curves[3], 'left')
title('differential(f, 2, 3, 0.6, 0.4) = ' + ${show('df')} + '\\ntrue change: 2.6 · 3.4 − 6 = 2.84', v)
caption('f(x, y) = x·y is the area of a 2 by 3 rectangle. Growing the sides adds two strips, y·dx and x·dy: together they are the differential. The true change also has the corner dx·dy, which shrinks far faster than the strips as dx and dy get small.')`,

  'gr-hessian': `${HELP}const cases = [[(x, y) => x * x + y * y, 'bowl: x² + y²'], [(x, y) => x * x - y * y, 'saddle: x² − y²'], [(x, y) => -x * x - 2 * y * y, 'cap: −x² − 2y²']]
panels(3, (v, i) => {
  const [f, name] = cases[i], box = { ...v, xmin: -2, xmax: 2, ymin: -3.8, ymax: 3.8 }
  drawGraph(ctx, box, [])
  drawContours(ctx, box, f, [-6, -4, -2, -1, -0.3, 0, 0.3, 1, 2, 4, 6], colors.curves[i])
  dot(0, 0, colors.ink, box)
  title(name + '\\nH = ' + mat(hessian(f, 0, 0)), box)
})
caption('hessian(f, 0, 0) holds the second partials [[fxx, fxy], [fyx, fyy]]. The diagonal says how each slice curves: both up gives a bowl, both down a cap, opposite signs a saddle, where the level curves cross.')`,

  // Module 27: optimization in several variables
  'gr-jacobian': `${HELP}const F = ([x, y]) => [x * x - y, x * y], p = [1, 2], J = jacobian(F, p), q = F(p), v = { ...view, xmin: -5.05, xmax: 3.25, ymin: -0.6, ymax: 4.6 }
drawGraph(ctx, v, [])
const near = (u, w) => add(q, matVec(J, [u, w]))
for (const s of [-0.5, -0.25, 0, 0.25, 0.5]) {
  plotParametric(ctx, v, t => F([1 + s, 2 + t])[0], t => F([1 + s, 2 + t])[1], -0.5, 0.5, colors.curves[0])
  plotParametric(ctx, v, t => F([1 + t, 2 + s])[0], t => F([1 + t, 2 + s])[1], -0.5, 0.5, colors.curves[0])
  segment(near(s, -0.5), near(s, 0.5), colors.curves[1], v, 1.5); segment(near(-0.5, s), near(0.5, s), colors.curves[1], v, 1.5)
}
dot(...q, colors.ink, v)
title('jacobian(F, [1, 2]) = ' + mat(J) + '\\nBlue: F applied to a small square grid round p. Red: the grid J makes.', v)
caption('Zoom in on a smooth map and it looks linear. The Jacobian is that linear map: its columns are where F sends a small step in x and in y. Near F(p) the two grids agree; further out F bends away.')`,

  'gr-newton-system': `${HELP}const F = ([x, y]) => [x * x + y * y - 4, x - y], v = { ...view, xmin: -6.72, xmax: 6.72, ymin: -5, ymax: 3.4 }
drawGraph(ctx, v, [x => x])
plotParametric(ctx, v, t => 2 * Math.cos(t), t => 2 * Math.sin(t), 0, 2 * Math.PI, colors.curves[2])
const ends = [[1, 2], [-1, -3]].map((start, k) => {
  let p = start
  for (let i = 0; i < 6; i++) { const next = add(p, solveSystem(jacobian(F, p), scale(-1, F(p)))); segment(p, next, colors.curves[k ? 3 : 1], v); dot(...p, colors.curves[k ? 3 : 1], v); p = next }
  dot(...p, colors.ink, v)
  return newtonSystem(F, start)
})
title('x² + y² = 4 (green) and y = x (blue) meet twice\\nnewtonSystem from [1, 2]: ' + mat(ends[0]) + '   from [−1, −3]: ' + mat(ends[1]), v)
caption('Each step replaces F by its Jacobian, the best linear map at the current point, and solves that linear system exactly, as Newton’s method in one variable follows a tangent. A few steps land on a crossing; which one depends on the start.')`,

  'gr-second-derivative-test': `${HELP}const f = (x, y) => x ** 3 - 3 * x + y * y, v = { ...view, xmin: -3.2, xmax: 3.2, ymin: -2.4, ymax: 2.0 }
drawGraph(ctx, v, [])
drawContours(ctx, v, f, [-1.8, -1, 0, 2, 3.5], colors.curves[0])
for (const a of [1, -1]) {
  const H = hessian(f, a, 0), D = H[0][0] * H[1][1] - H[0][1] * H[1][0], kind = classify(f, a, 0), color = kind === 'minimum' ? colors.curves[2] : colors.curves[1]
  dot(a, 0, color, v)
  tag(kind + ': det H = ' + mat([D]).slice(1, -1) + ', fxx = ' + mat([H[0][0]]).slice(1, -1), toScreenX(a, v), toScreenY(0, v) + (a === 1 ? -12 : 26), color, 'center')
}
title('classify(f, a, b) for f = x³ − 3x + y², where the gradient is zero', v)
caption('det H > 0 with fxx > 0: the surface curves up every way, a minimum, and the level curves close round it. det H < 0: up one way and down the other, a saddle, where the level curves cross.')`,

  'gr-ph-equilibrium': `${HELP}const cases = [[(x, y) => x * x + 2 * y * y - x, [1, 1], 'U = x² + 2y² − x'], [(x, y) => x * x - y * y, [0.3, 0.2], 'U = x² − y²']]
panels(2, (v, i) => {
  const [U, start, name] = cases[i], e = equilibrium(U, start), box = { ...v, xmin: e.x - 2, xmax: e.x + 2, ymin: -2.5, ymax: 2.5 }
  drawGraph(ctx, box, [])
  drawContours(ctx, box, U, [-3, -2, -1, -0.4, 0, 0.4, 1, 2, 3], colors.curves[0])
  for (let x = -1.5; x <= 1.5; x++) for (let y = -1.5; y <= 1.5; y++) { const [gx, gy] = gradient(U, e.x + x, y); arrow([e.x + x, y], [-0.2 * gx, -0.2 * gy], colors.curves[1], box) }
  dot(e.x, e.y, colors.ink, box)
  title(name + '\\nequilibrium (' + Number(e.x.toFixed(2)) + ', ' + Number(e.y.toFixed(2)) + '): ' + e.kind, box)
})
caption('The force is −∇U, downhill on the energy (red arrows). At both points the force is zero. From the minimum every push is pulled back: stable. From the saddle a push along y keeps going: unstable.')`,

  // Module 28: multiple integrals
  'gr-triple-integral': `${HELP}const view3 = { width: view.width, height: view.height - 30, scale: 60, distance: 14 }, camera = { turn: -0.6, tilt: 0.45 }, at = p => project(toCamera(p, camera), view3)
const f = (x, y, z) => x * y * z, n = 5, s = 3, value = tripleIntegral(f, 0, 1, 0, 1, 0, 1), place = p => p.map(c => (c - 0.5) * s)
blank()
const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k % 2, Math.floor(k / 2) % 2, Math.floor(k / 4)])
ctx.strokeStyle = colors.axis; ctx.lineWidth = 1.5
corners.forEach((a, i) => corners.forEach((b, j) => { if (i < j && a.filter((c, k) => c !== b[k]).length === 1) line3(ctx, view3, camera, place(a), place(b)) }))
ctx.lineWidth = 1
for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
  const m = [(i + 0.5) / n, (j + 0.5) / n, (k + 0.5) / n], [px, py] = at(place(m))
  ctx.fillStyle = colors.curves[0]; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(px, py, 1.5 + 7 * f(...m), 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1
}
title('tripleIntegral((x, y, z) => x * y * z, 0, 1, 0, 1, 0, 1) = ' + ${show('value')}, view)
caption('Cut the cube into small boxes, multiply each box’s volume by f at its middle, and add. Each dot is one box; bigger dots carry more of f = x·y·z, so the corner where all three are near 1 counts most.')`,

  'gr-ph-inertia': `${HELP}panels(2, (v, i) => {
  if (i === 0) {
    const box = { ...v, xmin: -1.4, xmax: 1.4, ymin: -1.76, ymax: 1.76 }, unitPx = toScreenX(1, box) - toScreenX(0, box)
    drawGraph(ctx, box, [])
    for (let k = 1; k <= 10; k++) { const r = (k - 0.5) / 10; ctx.strokeStyle = colors.curves[1]; ctx.globalAlpha = 0.1 + 0.9 * r ** 3; ctx.lineWidth = unitPx / 10 - 1; ctx.beginPath(); ctx.arc(toScreenX(0, box), toScreenY(0, box), r * unitPx, 0, 2 * Math.PI); ctx.stroke() }
    ctx.globalAlpha = 1; ctx.lineWidth = 1
    title('A disc as thin rings\\ndarker: more mass × r²', box)
  } else {
    const box = { ...v, xmin: -0.2, xmax: 1.2, ymin: -0.5, ymax: 2.9 }, g = r => 2 * Math.PI * (1 / Math.PI) * r ** 3
    drawGraph(ctx, box, [g]); shade(g, 0, 1, colors.curves[1], box)
    title('each ring: 2πρ r³ dr\\ninertia(1/π, 1) = ' + ${show('inertia(1 / Math.PI, 1)')}, box)
  }
})
caption('Moment of inertia adds mass × distance² over the body. The outer rings hold more mass and sit further out, so they count most. A disc of mass 1 and radius 1 gives 1/2, the familiar ½MR².')`,

  'gr-spherical': `${HELP}const view3 = { width: view.width, height: view.height - 20, scale: 40, distance: 14 }, camera = { turn: -0.6, tilt: 0.6 }, at = p => project(toCamera(p, camera), view3)
const R = 3, P = (phi, th) => [R * Math.sin(phi) * Math.cos(th), R * Math.sin(phi) * Math.sin(th), R * Math.cos(phi)], d = Math.PI / 8
blank()
const curve = (fn, color) => { ctx.strokeStyle = color; ctx.beginPath(); for (let k = 0; k <= 40; k++) ctx.lineTo(...at(fn(k / 40))); ctx.stroke() }
for (let j = 1; j < 8; j++) curve(t => P(j * d, 2 * Math.PI * t), colors.axis)
for (let j = 0; j < 16; j++) curve(t => P(Math.PI * t, j * d), colors.axis)
const patch = (phi, th, color) => { ctx.beginPath(); for (let k = 0; k <= 8; k++) ctx.lineTo(...at(P(phi, th + d * k / 8))); for (let k = 0; k <= 8; k++) ctx.lineTo(...at(P(phi + d, th + d - d * k / 8))); ctx.closePath(); ctx.fillStyle = color; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1 }
patch(3 * d, -1.2, colors.curves[0]); patch(0, -1.2, colors.curves[1])
title('sphericalIntegral((x, y, z) => 1, 1) = ' + ${show('sphericalIntegral((x, y, z) => 1, 1)')} + ' ≈ 4π/3', view)
caption('Equal steps in φ and θ cut the sphere into patches of very different sizes: the one at the pole (red) is a sliver beside the one near the equator (blue). A patch’s area is ρ² sin φ dφ dθ, so a small box of depth dρ has volume ρ² sin φ dρ dφ dθ. That is the factor f is multiplied by.')`,

  // Module 29: vector fields and the big theorems
  'gr-potential': `${HELP}const F = (x, y) => [2 * x * y, x * x], v = { ...view, xmin: -3.5, xmax: 6.1, ymin: -1.4, ymax: 4.6 }
drawGraph(ctx, v, []); drawField(ctx, v, F, colors.axis)
const straight = t => [2 * t, 3 * t], bent = t => [2 * t * t, 3 * Math.sin(t * Math.PI / 2)]
plotParametric(ctx, v, t => straight(t)[0], t => straight(t)[1], 0, 1, colors.curves[0])
plotParametric(ctx, v, t => bent(t)[0], t => bent(t)[1], 0, 1, colors.curves[1])
dot(0, 0, colors.ink, v); dot(2, 3, colors.ink, v)
title('potentialAt(F, 2, 3) = ' + ${show('potentialAt(F, 2, 3)')} + '\\nwork along the blue straight path: ' + ${show('lineIntegral(F, straight, 0, 1)')} + '   along the red curve: ' + ${show('lineIntegral(F, bent, 0, 1)')}, v)
caption('F = [2xy, x²] is the gradient of φ = x²y, so the work along any path from (0, 0) to (2, 3) is φ(2, 3) − φ(0, 0) = 12. potentialAt builds φ by doing the work along one simple path.')`,

  'gr-div-curl-3d': `${HELP}const cases = [[(x, y, z) => [x, y, z], 'F = [x, y, z]', 'divergence3 = ' + ${show('divergence3((x, y, z) => [x, y, z], 1, 2, 3)')} + ': flows outwards'], [(x, y, z) => [-y, x, 0], 'F = [−y, x, 0]', 'curl3 = ' + mat(curl3((x, y, z) => [-y, x, 0], 1, 2, 3)) + ': turns round z']]
panels(2, (v, i) => {
  const [F, name, say] = cases[i], view3 = { width: v.width, height: v.height - 20, scale: 30, distance: 14 }, camera = { turn: -0.6, tilt: 0.45 }, at = p => project(toCamera(p, camera), view3)
  blank(v); drawAxes3(ctx, view3, camera)
  for (const x of [-2, 0, 2]) for (const y of [-2, 0, 2]) for (const z of [-2, 0, 2]) {
    const p = [x, y, z], tip = p.map((c, k) => c + 0.35 * F(x, y, z)[k])
    ctx.strokeStyle = colors.curves[i]; ctx.lineWidth = 2; line3(ctx, view3, camera, p, tip); ctx.lineWidth = 1
    const [px, py] = at(tip); ctx.fillStyle = colors.curves[i]; ctx.beginPath(); ctx.arc(px, py, 3, 0, 2 * Math.PI); ctx.fill()
  }
  title(name + '\\n' + say, v)
})
caption('Each line is the field at a point, with a dot at its tip. Divergence measures outflow; Gauss adds it up inside a solid to get the flow out through its surface. Curl measures turning; Stokes adds it over a surface to get the circulation round its edge.')`,

  // Module 30: slope fields and numerical solutions
  'gr-ode-order': `${HELP}const f = (x, y) => y
panels(2, (v, i) => {
  if (i === 0) {
    const box = { ...v, xmin: -0.1, xmax: 1.3, ymin: 0.2, ymax: 3.4 }
    drawGraph(ctx, box, [Math.exp])
    ;[2, 4, 8].forEach((n, k) => {
      const points = solveODE(eulerStep, f, 0, 1, 1, n), [x, y] = points.at(-1)
      drawPath(ctx, box, points, colors.curves[k + 1]); points.forEach(([px, py]) => dot(px, py, colors.curves[k + 1], box))
      ctx.fillStyle = colors.curves[k + 1]; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('n = ' + n, toScreenX(x, box) + 8, toScreenY(y, box) + 5)
    })
    title('Euler for y′ = y, n = 2, 4, 8 steps\\nerrors at x = 1: ' + [2, 4, 8].map(n => errorOf(eulerStep, f, 0, 1, 1, n, Math.E).toFixed(3)).join(', '), box)
  } else {
    const box = { ...v, xmin: -0.6, xmax: 9.4, ymin: -10.5, ymax: 1.6 }
    drawGraph(ctx, box, [])
    const pts = [1, 2, 3, 4, 5, 6, 7, 8].map(k => [k, Math.log2(errorOf(eulerStep, f, 0, 1, 1, 2 ** k, Math.E))])
    drawLineThrough(ctx, box, pts[0][0], pts[0][1], -1, colors.grid)
    pts.forEach(([x, y]) => dot(x, y, colors.curves[0], box))
    title('log₂ error against log₂ n\\norderOf(eulerStep, …) = ' + ${show('orderOf(eulerStep, f, 0, 1, 1, Math.E)')}, box)
  }
})
caption('Doubling the steps roughly halves Euler’s error, so on these log scales the dots fall on a line of slope −1: Euler is a method of order 1. orderOf measures that slope from n = 20 and n = 40.')`,

  'gr-heun': `${HELP}const f = (x, y) => y, v = { ...view, xmin: -0.5, xmax: 1.7, ymin: 0.1, ymax: 3.6 }
drawGraph(ctx, v, []); drawSlopeField(ctx, v, f, colors.grid)
plotFunction(ctx, v, Math.exp, colors.curves[0])
const euler = eulerStep(f, 0, 1, 1), heun = heunStep(f, 0, 1, 1)
segment([0, 1], [1, euler], colors.curves[1], v, 3)
ctx.setLineDash([6, 4]); segment([0.75, euler - 0.25 * f(1, euler)], [1.15, euler + 0.15 * f(1, euler)], colors.curves[1], v, 2); ctx.setLineDash([])
segment([0, 1], [1, heun], colors.curves[2], v, 3)
dot(1, euler, colors.curves[1], v); dot(1, heun, colors.curves[2], v); dot(1, Math.E, colors.curves[0], v)
title('One step of size 1 for y′ = y from (0, 1)\\neulerStep: ' + euler + '   heunStep: ' + heun + '   exact: e ≈ 2.718', v)
caption('Euler uses only the slope at the start (red) and lands low. Heun also takes the slope where Euler lands (dashed), then steps with the average of the two (green). That one extra slope makes it order 2.')`,

  'gr-rk4': `${HELP}const f = (x, y) => y, v = { ...view, xmin: -0.2, xmax: 2.55, ymin: -1.2, ymax: 9.3 }
drawGraph(ctx, v, [Math.exp])
;[['Euler', eulerStep, 1, 5], ['Heun', heunStep, 3, 16], ['RK4', rk4Step, 2, -6]].forEach(([name, step, c, shift]) => {
  const points = solveODE(step, f, 0, 1, 2, 4), [x, y] = points.at(-1)
  drawPath(ctx, v, points, colors.curves[c]); points.forEach(([px, py]) => dot(px, py, colors.curves[c], v))
  ctx.fillStyle = colors.curves[c]; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(name + ' ' + y.toFixed(3), toScreenX(x, v) + 10, toScreenY(y, v) + shift)
})
title('Four steps each for y′ = y from x = 0 to 2\\nexact: e² = ' + Math.exp(2).toFixed(3), v)
caption('RK4 samples the slope four times per step, at the start, twice in the middle and at the end, and takes a weighted average. With only four steps it sits on the curve, and halving the steps cuts its error about 16 times.')`,

  // Module 31: exact solutions and models
  'gr-is-solution': `${HELP}const v = { ...view, xmin: -3.2, xmax: 1.6, ymin: -3.6, ymax: 4.6 }
drawGraph(ctx, v, []); ctx.globalAlpha = 0.45; drawSlopeField(ctx, v, (x, y) => 2 * y, colors.axis); ctx.globalAlpha = 1
for (const C of [-1, -0.3, 0.3, 1, 3]) plotFunction(ctx, v, x => C * Math.exp(2 * x), colors.curves[0])
plotFunction(ctx, v, Math.exp, colors.curves[1])
title("isSolution('3*exp(2*x)', '2*y') = " + isSolution('3*exp(2*x)', '2*y') + "\\nisSolution('exp(x)', '2*y') = " + isSolution('exp(x)', '2*y'), v)
caption('isSolution differentiates the formula and compares it with the right-hand side. The blue curves y = C·e²ˣ follow every slope mark of y′ = 2y, whatever C is. The red curve eˣ cuts across the marks: its slope is y, not 2y.')`,

  'gr-separable': `${HELP}const v = { ...view, xmin: -8.1, xmax: 8.1, ymin: -5.2, ymax: 4.9 }
drawGraph(ctx, v, []); drawSlopeField(ctx, v, (x, y) => -x / y, colors.axis)
;[1, 2, 3].forEach((r, k) => plotParametric(ctx, v, t => r * Math.cos(t), t => r * Math.sin(t), 0, 2 * Math.PI, colors.curves[k]))
title("separable('-x', '1/y') solves y′ = −x · (1/y)\\n" + separable('-x', '1/y'), v)
caption('Separate the variables, y dy = −x dx, and integrate each side: y²/2 = −x²/2 + C. Each value of C is a circle, and every circle follows the slope marks of y′ = −x / y. The answer is a family of curves, one through each starting point.')`,

  'gr-growth-decay': `${HELP}panels(2, (v, i) => {
  if (i === 0) {
    const grow = exponentialModel(100, Math.log(2) / 20), box = { ...v, xmin: -15, xmax: 135, ymin: -1900, ymax: 8600 }
    drawGraph(ctx, box, [grow])
    for (let t = 0; t <= 120; t += 20) dot(t, grow(t), colors.curves[1], box)
    title('exponentialModel(100, ln 2 / 20)\\ndoubles every 20: ' + Math.round(grow(120)) + ' at t = 120', box)
  } else {
    const k = -Math.log(2) / 5730, h = halfLife(k), decay = exponentialModel(100, k), box = { ...v, xmin: -2500, xmax: 26000, ymin: -32, ymax: 140 }
    drawGraph(ctx, box, [decay])
    for (let n = 0; n <= 4; n++) { segment([n * h, 0], [n * h, decay(n * h)], colors.curves[1], box, 1); dot(n * h, decay(n * h), colors.curves[1], box) }
    title('halfLife(−ln 2 / 5730) = ' + Math.round(h) + '\\nhalves every ' + Math.round(h) + ' years', box)
  }
})
caption('y′ = k·y is solved by y₀·eᵏᵗ. With k > 0 the amount doubles in equal times; with k < 0 it halves in equal times, the half-life ln 2 / |k|. Carbon dating reads an age off the right-hand curve.')`,

  // Module 32: second-order equations and systems
  'gr-rk4-system': `${HELP}const F = (t, [x, v]) => [v, -x], path = solveODE(rk4System, F, 0, [1, 0], 2 * Math.PI, 40), end = path.at(-1)[1]
panels(2, (v, i) => {
  if (i === 0) {
    const box = { ...v, xmin: -0.5, xmax: 7, ymin: -1.9, ymax: 1.9 }
    drawGraph(ctx, box, [Math.cos])
    path.forEach(([t, [x]]) => dot(t, x, colors.curves[1], box))
    title('x(t): 40 RK4 steps (dots)\\nagainst cos t', box)
  } else {
    const box = { ...v, xmin: -1.6, xmax: 1.6, ymin: -2.02, ymax: 2.02 }
    drawGraph(ctx, box, [])
    drawPath(ctx, box, path.map(([t, Y]) => Y), colors.curves[1])
    path.filter((p, k) => k % 5 === 0).forEach(([t, [x, vel]]) => arrow([x, vel], [0.3 * vel, -0.3 * x], colors.curves[2], box))
    title('The state [x, v] goes round a circle\\nafter 2π: ' + mat(end), box)
  }
})
caption('Write x″ = −x as two first-order equations, x′ = v and v′ = −x. The state [x, v] is a vector, and rk4System steps the whole vector at once. After one full period it is back at [1, 0].')`,

  'gr-characteristic-ode': `${HELP}const cases = [[1, 0.5, 4], [1, 4, 4], [1, 5, 4]]
panels(3, (v, i) => {
  const [m, c, k] = cases[i], r = charRoots(m, c, k), box = { ...v, xmin: -0.6, xmax: 8, ymin: -1.5, ymax: 1.9 }
  drawGraph(ctx, box, [])
  const motion = solveODE(rk4System, (t, [x, vel]) => [vel, -(c * vel + k * x) / m], 0, [1, 0], 8, 200)
  if (r.im) { ctx.setLineDash([5, 4]); plotFunction(ctx, box, t => Math.exp(r.re * t), colors.axis); plotFunction(ctx, box, t => -Math.exp(r.re * t), colors.axis); ctx.setLineDash([]) }
  drawPath(ctx, box, motion.map(([t, [x]]) => [t, x]), colors.curves[i])
  title(r.kind + '\\n' + (r.im ? 'r = ' + r.re + ' ± ' + r.im.toFixed(2) + 'i' : 'r = ' + r.roots.join(', ')).replace(/-/g, '−'), box)
})
caption('Try x = eʳᵗ in m x″ + c x′ + k x = 0: it works when m r² + c r + k = 0. Complex roots give a wobble inside the dashed envelope; a repeated root is the fastest return without overshoot; two real roots creep back more slowly.')`,

  'gr-ph-rk4-motion': `${HELP}const pull = s => scale(-1 / Math.hypot(s.x, s.y) ** 3, [s.x, s.y]), dt = 2 * Math.PI / 60, v = { ...view, xmin: -3.9, xmax: 3.14, ymin: -2.5, ymax: 1.9 }
const euler = (s, h) => { const [ax, ay] = pull(s); return { t: s.t + h, x: s.x + s.vx * h, y: s.y + s.vy * h, vx: s.vx + ax * h, vy: s.vy + ay * h } }
const rk = simulate(body(1, 0, 0, 1), dt, 60, rk4Motion(pull, 1)), eu = simulate(body(1, 0, 0, 1), dt, 60, euler)
drawGraph(ctx, v, [])
drawPath(ctx, v, eu.map(s => [s.x, s.y]), colors.curves[1]); drawPath(ctx, v, rk.map(s => [s.x, s.y]), colors.curves[0])
dot(0, 0, colors.ink, v); dot(1, 0, colors.curves[0], v); dot(eu.at(-1).x, eu.at(-1).y, colors.curves[1], v)
title('One orbit in 60 steps: rk4Motion (blue) against Euler (red)\\nRK4 ends ' + Math.hypot(rk.at(-1).x - 1, rk.at(-1).y).toExponential(1).replace('-', '−') + ' from where it started', v)
caption('rk4Motion turns any force into an RK4 step for the state x, y, vx, vy. With the same 60 steps, Euler adds a little energy every step, so its planet spirals outwards and has not even finished the lap; RK4 closes the circle.')`,

  // Module 33: complex numbers and Fourier series
  'gr-complex-polar': `${HELP}const z = fromPolar(1.5, 0.5), w = fromPolar(1.2, 0.9), zw = cmul(z, w), v = { ...view, xmin: -2.5, xmax: 2.9, ymin: -0.9, ymax: 2.5 }
drawGraph(ctx, v, [])
const arc = (angle, radius, color) => { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(toScreenX(0, v), toScreenY(0, v), radius, -angle, 0); ctx.stroke(); ctx.lineWidth = 1 }
arc(carg(z), 40, colors.curves[0]); arc(carg(w), 62, colors.curves[2]); arc(carg(zw), 84, colors.curves[1])
arrow([0, 0], z, colors.curves[0], v, 'z'); arrow([0, 0], w, colors.curves[2], v, 'w'); arrow([0, 0], zw, colors.curves[1], v, 'z·w')
title('cabs(z·w) = ' + ${show('cabs(zw)')} + ' = 1.5 × 1.2     carg(z·w) = ' + ${show('carg(zw)')} + ' = 0.5 + 0.9', v)
caption('Multiplying complex numbers multiplies their lengths and adds their angles. So multiplying by w turns z by w’s angle, 0.9 radians, and stretches it by w’s length, 1.2.')`,

  'gr-complex-eigen': `${HELP}const A = [[0.9, -0.4], [0.4, 0.9]], [l] = complexEigen2(A), v = { ...view, xmin: -5.12, xmax: 5.12, ymin: -3.2, ymax: 3.2 }
drawGraph(ctx, v, [])
let x = [2, 0]
for (let k = 0; k < 40; k++) { const next = matVec(A, x); segment(x, next, colors.grid, v, 1); dot(...x, k ? colors.curves[0] : colors.curves[1], v); x = next }
title('complexEigen2(A) = ' + l[0] + ' ± ' + l[1] + 'i: length ' + Math.hypot(...l).toFixed(3) + ', angle ' + Math.atan2(l[1], l[0]).toFixed(3) + ' radians', v)
caption('No real direction stays on its own line, so the eigenvalues are complex. Their length says how much each step shrinks, their angle how far it turns: starting from the red point, A spirals inwards, about 24° a step, losing 1.5% each time.')`,

  'gr-fourier-coefficients': `${HELP}const square = x => Math.sign(Math.sin(x)), c = fourierCoefficients(square, 9)
panels(2, (v, i) => {
  if (i === 0) {
    const box = { ...v, xmin: -3.6, xmax: 3.6, ymin: -2.3, ymax: 2.3 }
    drawGraph(ctx, box, [square, x => c[1][1] * Math.sin(x), x => c[3][1] * Math.sin(3 * x)])
    title('The square wave, with b₁ sin x\\nand b₃ sin 3x', box)
  } else {
    const box = { ...v, xmin: -0.3, xmax: 10, ymin: -0.45, ymax: 1.75 }
    drawGraph(ctx, box, [])
    for (let k = 1; k <= 9; k++) bar(k, c[k][1], colors.curves[k % 2 ? 1 : 0], box)
    title('fourierCoefficients(square, 9): bₖ\\nb₁ = ' + c[1][1].toFixed(3) + ' = 4/π, b₃ = ' + c[3][1].toFixed(3) + ', even k: 0', box)
  }
})
caption('Each coefficient is the average of f times one wave over a period: it measures how much of that wave f contains. The square wave holds only odd sine waves, of sizes 4/(kπ), so its coefficients die away like 1/k. All its cosine coefficients are 0.')`,

  // Module 36: the workshop
  'gr-ws-line-meet': `${HELP}const cases = [[[0, 0], [2, 2], [0, 2], [2, 0]], [[0, 0], [1, 1], [0, 1], [1, 2]]]
panels(2, (v, i) => {
  const [a, b, c, d] = cases[i], meet = lineMeet(a, b, c, d), box = { ...v, xmin: -2, xmax: 4, ymin: -2.6, ymax: 4.9 }
  drawGraph(ctx, box, [])
  const long = (p, q, color) => { const dir = [q[0] - p[0], q[1] - p[1]]; segment([p[0] - 9 * dir[0], p[1] - 9 * dir[1]], [p[0] + 9 * dir[0], p[1] + 9 * dir[1]], color, box) }
  long(a, b, colors.curves[0]); long(c, d, colors.curves[2])
  ;[a, b].forEach(p => dot(...p, colors.curves[0], box)); [c, d].forEach(p => dot(...p, colors.curves[2], box))
  if (meet) dot(...meet, colors.curves[1], box)
  title(meet ? 'lineMeet(a, b, c, d) = ' + mat(meet) + '\\nthe lines cross once' : 'lineMeet(a, b, c, d) = null\\nparallel: they never meet', box)
})
caption('Each line is a start point plus a multiple of its direction. lineMeet solves the 2 × 2 system for where the two agree, by Cramer’s rule. Parallel directions make its determinant 0, and lineMeet returns null.')`,

  'gr-ws-circle-line': `${HELP}const v = { ...view, xmin: -14.1, xmax: 14.1, ymin: -8.6, ymax: 9 }
drawGraph(ctx, v, [])
plotParametric(ctx, v, t => 5 * Math.cos(t), t => 5 * Math.sin(t), 0, 2 * Math.PI, colors.curves[0])
;[3, 5, 7].forEach((h, k) => {
  const meet = circleLineMeet([0, 0], 5, [-10, h], [10, h]), color = colors.curves[k + 1]
  segment([-11, h], [11, h], color, v)
  meet.forEach(p => dot(...p, colors.ink, v))
  ctx.fillStyle = color; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(meet.length + (meet.length === 1 ? ' point' : ' points'), toScreenX(5.6, v), toScreenY(h, v) - 6)
})
title('circleLineMeet([0, 0], 5, a, b) for three lines: two, one or no points', v)
caption('Put the line’s points into the circle’s equation and you get a quadratic in the distance along the line. Its discriminant decides: positive, two crossings; zero, the line just touches; negative, none.')`,

  'gr-ws-circles': `${HELP}const cases = [[[0, 0], 2.5, [3, 0], 2.5], [[0, 0], 2, [4, 0], 2], [[0, 0], 1.5, [4, 0], 1.5]]
panels(3, (v, i) => {
  const [c1, r1, c2, r2] = cases[i], meet = circlesMeet(c1, r1, c2, r2), k = 5.5 * v.height / v.width, box = { ...v, xmin: -3.5, xmax: 7.5, ymin: -k, ymax: k }
  drawGraph(ctx, box, [])
  ;[[c1, r1, 0], [c2, r2, 2]].forEach(([c, r, j]) => plotParametric(ctx, box, t => c[0] + r * Math.cos(t), t => c[1] + r * Math.sin(t), 0, 2 * Math.PI, colors.curves[j]))
  meet.forEach(p => dot(...p, colors.curves[1], box))
  title(meet.length + (meet.length === 1 ? ' point' : ' points') + '\\n' + mat(meet), box)
})
caption('circlesMeet walks a distance a from the first centre towards the second, then a distance h across, where a² + h² = r₁². If h² is 0 the circles touch at one point; if it is negative they miss.')`,

  'gr-ws-circumcircle': `${HELP}const A = [0, 0], B = [4, 0], C = [0, 3], { centre, r } = circleThrough(A, B, C), v = { ...view, xmin: -4, xmax: 8, ymin: -2.6, ymax: 4.9 }
drawGraph(ctx, v, [])
plotParametric(ctx, v, t => centre[0] + r * Math.cos(t), t => centre[1] + r * Math.sin(t), 0, 2 * Math.PI, colors.curves[0])
poly([A, B, C], colors.curves[2], v, 0.15)
ctx.setLineDash([6, 5])
;[[A, B], [B, C], [C, A]].forEach(([p, q]) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = [p[1] - q[1], q[0] - p[0]], len = Math.hypot(...n); segment([m[0] - 3 * n[0] / len, m[1] - 3 * n[1] / len], [m[0] + 3 * n[0] / len, m[1] + 3 * n[1] / len], colors.curves[1], v, 1.5) })
ctx.setLineDash([])
;[A, B, C].forEach(p => dot(...p, colors.ink, v)); dot(...centre, colors.curves[1], v)
title('circleThrough([0, 0], [4, 0], [0, 3]): centre ' + mat(centre) + ', r = ' + r, v)
caption('Being as far from A as from B is a straight-line condition: the perpendicular bisector of AB (dashed). circleThrough solves two of those linear equations together. The third bisector passes through the same centre.')`,

  // Module 37: extras on the entry line
  'gr-x-sum': `${HELP}const v = { ...view, xmin: -0.6, xmax: 11.6, ymin: -30, ymax: 130 }, total = sumOf(k => k * k, 1, 10)
drawGraph(ctx, v, [])
for (let k = 1; k <= 10; k++) { bar(k, k * k, colors.curves[0], v, 0.8); ctx.fillStyle = colors.ink; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k * k, toScreenX(k, v), toScreenY(k * k, v) - 6) }
title('sum(k^2, k, 1, 10) = sumOf(k => k * k, 1, 10) = ' + total, v)
caption('sum adds the formula at k = 1, 2, …, 10: the total height of the bars, 1 + 4 + 9 + … + 100. The formula n(n + 1)(2n + 1)/6 gives the same ' + total + ' without adding them one by one.')`,

  'gr-x-croots': `${HELP}const v = { ...view, xmin: -4.8, xmax: 4.8, ymin: -3.2, ymax: 2.8 }
drawGraph(ctx, v, [])
plotParametric(ctx, v, Math.cos, Math.sin, 0, 2 * Math.PI, colors.grid)
const label = ([x, y], color) => { dot(x, y, color, v); tag(mat([x]).slice(1, -1) + (y < 0 ? ' − ' : ' + ') + Math.abs(Number(y.toFixed(3))) + 'i', toScreenX(x, v) + (x < 0 ? -10 : 10), toScreenY(y, v) - 8, color, x < 0 ? 'right' : 'left') }
polyRoots([1, 0, 0, -1]).forEach(z => label(z, colors.curves[0]))
polyRoots([1, 2, 5]).forEach(z => label(z, colors.curves[1]))
title('polyRoots, behind croots: x³ − 1 in blue, x² + 2x + 5 in red', v)
caption('Allow complex numbers and a polynomial of degree n has n roots. x³ − 1 has one real root and two complex ones, a third of a turn apart on the unit circle. Real coefficients make complex roots come in mirror pairs, like −1 ± 2i.')`
}

// Keep only the helpers a picture calls, so the picture code the learner can open stays short.
const HELPERS = HELP.trim().split(/\n(?=const )/)
const calls = (text, helper) => new RegExp(`\\b${helper.match(/^const (\w+)/)[1]}\\(`).test(text)
const trim = code => {
  if (!code.startsWith(HELP)) return code
  const body = code.slice(HELP.length)
  // A helper can call another (tree draws with box), so keep adding until nothing new is needed.
  let used = HELPERS.filter(helper => calls(body, helper)), more = true
  while (more) {
    const next = HELPERS.filter(helper => used.includes(helper) || used.some(u => u !== helper && calls(u, helper)))
    more = next.length > used.length; used = next
  }
  return used.length ? `${used.join('\n')}\n${body}` : body
}
export const PICTURES = Object.fromEntries(Object.entries(ALL).map(([id, code]) => [id, trim(code)]))
