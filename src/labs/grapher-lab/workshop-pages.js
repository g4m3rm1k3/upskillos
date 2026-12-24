// The logic behind the calculator's Simulation, Geometry and Matrix pages (1.4–1.6): presets, readers for
// what the learner types, and the picture programs that run in the sandbox. Every number and pixel comes
// from the learner's own functions (runSetup, fitView, lineMeet, circlesMeet, reduceSteps, …), built in
// the workshop module; nothing here does the maths itself.

export const SIM_START = { ax: '0', ay: '-9.8', x: '0', y: '0', vx: '8', vy: '10', dt: '0.01', time: '2.1', method: 'rk4', plot: 'path' }

export const SIM_PRESETS = [
  { id: 'projectile', label: 'Projectile', note: 'Gravity only: a parabola.', setup: { ax: '0', ay: '-9.8', x: '0', y: '0', vx: '8', vy: '10', dt: '0.01', time: '2.1', method: 'rk4', plot: 'path' } },
  { id: 'drag', label: 'Air resistance', note: 'Drag against the velocity, growing with speed²: the path is no longer symmetric.', setup: { ax: '-0.1*vx*sqrt(vx^2+vy^2)', ay: '-9.8-0.1*vy*sqrt(vx^2+vy^2)', x: '0', y: '0', vx: '8', vy: '10', dt: '0.01', time: '1.8', method: 'rk4', plot: 'path' } },
  { id: 'spring', label: 'Spring', note: 'a = −kx with k = 4: x(t) is a cosine of period π.', setup: { ax: '-4x', ay: '0', x: '2', y: '0', vx: '0', vy: '0', dt: '0.01', time: '10', method: 'rk4', plot: 'x' } },
  { id: 'damped', label: 'Damped spring', note: 'Friction proportional to velocity: the swings die away.', setup: { ax: '-4x-0.4*vx', ay: '0', x: '2', y: '0', vx: '0', vy: '0', dt: '0.01', time: '15', method: 'rk4', plot: 'x' } },
  { id: 'lissajous', label: 'Lissajous figure', note: 'Two springs at right angles, stiffness 4 and 1: the bob traces a figure of eight.', setup: { ax: '-4x', ay: '-y', x: '1', y: '0', vx: '0', vy: '1', dt: '0.01', time: '6.3', method: 'rk4', plot: 'path' } },
  { id: 'orbit', label: 'Orbit', note: 'Inverse-square gravity towards the origin, GM = 1: a closed ellipse with RK4. Try Euler to watch it spiral out.', setup: { ax: '-x/(x^2+y^2)^1.5', ay: '-y/(x^2+y^2)^1.5', x: '1', y: '0', vx: '0', vy: '1.2', dt: '0.01', time: '12', method: 'rk4', plot: 'path' } },
]

export const SIM_METHODS = [['euler', 'Euler'], ['cromer', 'Euler–Cromer'], ['rk4', 'RK4']]
export const SIM_PLOTS = [['path', 'Path (y against x)'], ['x', 'x against t'], ['y', 'y against t'], ['speed', 'Speed against t']]
const PLOT_POINT = { path: 's => [s.x, s.y]', x: 's => [s.t, s.x]', y: 's => [s.t, s.y]', speed: 's => [s.t, Math.hypot(s.vx, s.vy)]' }

/** The picture program for the Simulation page: run the setup, fit the view, animate the path. */
export function simulationPicture(setup, lines) {
  const plain = { ax: setup.ax, ay: setup.ay, method: setup.method }
  const numbers = ['x', 'y', 'vx', 'vy', 'dt', 'time'].map(k => `${k}: calculate(${JSON.stringify(String(setup[k] || '0'))}, __m)`).join(', ')
  return `var __m = {}
for (const line of ${JSON.stringify(lines)}) { try { run(line, __m) } catch (e) {} }
var __error = null
var __states = []
try {
  var __setup = { ...${JSON.stringify(plain)}, ${numbers} }
  if (!(__setup.dt > 0) || !(__setup.time > 0)) throw new Error('The time step and the total time must be positive numbers')
  __states = runSetup(__setup, __m)
} catch (e) { __error = e.message }
var __points = __states.map(${PLOT_POINT[setup.plot] || PLOT_POINT.path}).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) < 1e9 && Math.abs(p[1]) < 1e9)
var __thin = Math.max(1, Math.ceil(__points.length / 400))
var __trail = __points.filter((p, i) => i % __thin === 0 || i === __points.length - 1)
if (__trail.length) {
  var __view = fitView(__trail, view.width, view.height)
  var __count = Math.min(120, __trail.length)
  animate(__count, (c, i) => {
    var upto = __count < 2 ? __trail.length : Math.round(1 + (__trail.length - 1) * i / (__count - 1))
    drawGraph(c, __view, [])
    drawPath(c, __view, __trail.slice(0, upto), colors.curves[0])
    var p = __trail[upto - 1]
    dot(c, toScreenX(p[0], __view), toScreenY(p[1], __view), colors.curves[1])
  })
}`
}

/** What the Simulation page reads back: the error, a summary and up to 2000 rows of data. */
export const SIM_CALLS = [
  '__error',
  '__states.length ? { steps: __states.length - 1, last: __states.at(-1), highest: Math.max(...__states.map(s => s.y)), fastest: Math.max(...__states.map(s => Math.hypot(s.vx, s.vy))) } : null',
  '__states.filter((s, i) => i % Math.max(1, Math.ceil(__states.length / 2000)) === 0).map(s => [s.t, s.x, s.y, s.vx, s.vy])',
]

export const toCsv = rows => ['t,x,y,vx,vy', ...rows.map(r => r.map(v => Number(v.toPrecision(10))).join(','))].join('\n')

// ── Geometry ──────────────────────────────────────────────────────────────────────────────

export const GEOMETRY_START = `A = (0, 0)
B = (6, 2)
C = (2, 5)
L = line(A, B)
M = line(C, (5, -2))
c = circle(A, 4)
k = circle(A, B, C)`

const NAME = /^[A-Za-z][A-Za-z0-9]*$/

/** Split "a, (1, 2), b" at the commas outside brackets. */
function splitTop(text) {
  const parts = []
  let depth = 0, start = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') depth--
    else if (text[i] === ',' && depth === 0) { parts.push(text.slice(start, i).trim()); start = i + 1 }
  }
  parts.push(text.slice(start).trim())
  return parts
}

/**
 * Read the Geometry page's lines into objects. A point argument is either a name defined above or a
 * literal (x, y) with calculator expressions inside. Returns { objects, errors } where errors are
 * { line, message } with 1-based line numbers.
 */
export function readGeometry(text) {
  const objects = [], errors = []
  const names = new Map()
  const point = (arg, line) => {
    if (names.get(arg)?.kind === 'point') return { ref: arg }
    const m = arg.match(/^\((.*)\)$/)
    if (m) { const xy = splitTop(m[1]); if (xy.length === 2 && xy.every(Boolean)) return { x: xy[0], y: xy[1] } }
    throw new Error(NAME.test(arg) ? `${arg} is not a point defined above` : `"${arg}" should be a point name or (x, y)`)
  }
  text.split('\n').forEach((raw, i) => {
    const line = raw.replace(/#.*$/, '').trim()
    if (!line) return
    try {
      const eq = line.indexOf('=')
      if (eq < 1) throw new Error('Write name = (x, y), name = line(P, Q) or name = circle(…)')
      const name = line.slice(0, eq).trim(), body = line.slice(eq + 1).trim()
      if (!NAME.test(name)) throw new Error(`"${name}" is not a name: use letters, then letters or digits`)
      if (names.has(name)) throw new Error(`${name} is already defined`)
      const call = body.match(/^(line|circle)\s*\((.*)\)$/)
      let object
      if (!call) object = { kind: 'point', name, at: point(body, i + 1) }
      else {
        const args = splitTop(call[2])
        if (call[1] === 'line') {
          if (args.length !== 2) throw new Error('line needs two points: line(P, Q)')
          object = { kind: 'line', name, through: args.map(a => point(a, i + 1)) }
        } else if (args.length === 2) object = { kind: 'circle', name, centre: point(args[0], i + 1), r: args[1] }
        else if (args.length === 3) object = { kind: 'circle3', name, through: args.map(a => point(a, i + 1)) }
        else throw new Error('circle needs a centre and radius, circle(P, 3), or three points, circle(P, Q, R)')
      }
      names.set(name, object)
      objects.push({ ...object, line: i + 1 })
    } catch (e) { errors.push({ line: i + 1, message: e.message }) }
  })
  return { objects, errors }
}

/** The picture program for the Geometry page. Every intersection comes from the learner's functions. */
export function geometryPicture(objects, lines) {
  return `var __m = {}
for (const line of ${JSON.stringify(lines)}) { try { run(line, __m) } catch (e) {} }
var __objects = ${JSON.stringify(objects)}
var __at = {}
var __problems = []
var __point = p => p.ref ? __at[p.ref] : [calculate(p.x, __m), calculate(p.y, __m)]
var __shapes = []
for (const o of __objects) {
  try {
    if (o.kind === 'point') __at[o.name] = __point(o.at)
    else if (o.kind === 'line') __shapes.push({ name: o.name, line: o.through.map(__point) })
    else if (o.kind === 'circle') __shapes.push({ name: o.name, centre: __point(o.centre), r: calculate(o.r, __m) })
    else { const k = circleThrough(...o.through.map(__point)); __shapes.push({ name: o.name, centre: k.centre, r: k.r }) }
  } catch (e) { __problems.push({ line: o.line, message: e.message }) }
}
var __meets = []
for (let i = 0; i < __shapes.length; i++) for (let j = i + 1; j < __shapes.length; j++) {
  const a = __shapes[i], b = __shapes[j]
  let found = []
  try {
    if (a.line && b.line) { const p = lineMeet(a.line[0], a.line[1], b.line[0], b.line[1]); found = p ? [p] : [] }
    else if (a.line) found = circleLineMeet(b.centre, b.r, a.line[0], a.line[1])
    else if (b.line) found = circleLineMeet(a.centre, a.r, b.line[0], b.line[1])
    else found = circlesMeet(a.centre, a.r, b.centre, b.r)
  } catch (e) { __problems.push({ line: 0, message: a.name + ' and ' + b.name + ': ' + e.message }) }
  __meets.push({ of: a.name + ' ∩ ' + b.name, points: found })
}
drawGraph(ctx, view, [])
__shapes.forEach((s, i) => {
  const color = colors.curves[i % colors.curves.length]
  if (s.line) {
    const [p, q] = s.line, d = [q[0] - p[0], q[1] - p[1]], far = 1e3 / Math.max(Math.hypot(d[0], d[1]), 1e-9)
    drawPath(ctx, view, [[p[0] - far * d[0], p[1] - far * d[1]], [p[0] + far * d[0], p[1] + far * d[1]]], color)
  } else drawPath(ctx, view, Array.from({ length: 201 }, (_, k) => [s.centre[0] + s.r * Math.cos(k * Math.PI / 100), s.centre[1] + s.r * Math.sin(k * Math.PI / 100)]), color)
})
ctx.font = '13px sans-serif'
for (const [name, p] of Object.entries(__at)) {
  dot(ctx, toScreenX(p[0], view), toScreenY(p[1], view), colors.ink)
  ctx.fillStyle = colors.ink
  ctx.fillText(name, toScreenX(p[0], view) + 7, toScreenY(p[1], view) - 7)
}
for (const m of __meets) for (const p of m.points) {
  ctx.strokeStyle = colors.ink
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(toScreenX(p[0], view), toScreenY(p[1], view), 6, 0, 2 * Math.PI)
  ctx.stroke()
}`
}

export const GEOMETRY_CALLS = ['__problems', '__meets', 'Object.entries(__at)', '__shapes.map(s => s.line ? { name: s.name } : { name: s.name, centre: s.centre, r: s.r })']

// ── Matrix ────────────────────────────────────────────────────────────────────────────────

export const MATRIX_START = `2 1 -1 8
-3 -1 2 -11
-2 1 2 -3`

/** One entry: a number or a fraction such as -3/4. */
function entry(text) {
  const m = text.match(/^(-?[\d.]+(?:e-?\d+)?)(?:\/([\d.]+))?$/i)
  const value = m ? Number(m[1]) / (m[2] === undefined ? 1 : Number(m[2])) : NaN
  if (!Number.isFinite(value)) throw new Error(`"${text}" is not a number`)
  return value
}

/** Read rows of numbers separated by spaces or commas. Returns { matrix } or { error }. */
export function readMatrix(text) {
  const rows = text.split('\n').map(r => r.trim()).filter(Boolean)
  if (!rows.length) return { error: 'Type a matrix: one row per line, numbers separated by spaces.' }
  try {
    const matrix = rows.map(r => r.split(/[\s,]+/).map(entry))
    if (matrix.some(r => r.length !== matrix[0].length)) return { error: 'Every row needs the same number of entries.' }
    if (matrix.length > 8 || matrix[0].length > 9) return { error: 'Keep it to 8 rows and 9 columns.' }
    return { matrix }
  } catch (e) { return { error: e.message } }
}

/** The calls for the Matrix page: the row-reduction steps and rank, then for a square matrix its determinant, inverse and eigenvalues. */
export function matrixCalls(matrix) {
  const M = JSON.stringify(matrix)
  const show = 'v => { if (typeof toFraction !== "function" || Math.abs(v) > 1e9) return null; const [p, q] = toFraction(v); return Math.abs(q) > 1000 ? null : q === 1 ? String(p) : p + "/" + q }'
  // Row-operation labels can carry long decimals (R2 ÷ 1.6666666666666665): show those as fractions too.
  const say = `t => t.replace(/\\d+\\.\\d{5,}/g, d => (${show})(Number(d)) ?? String(Number(Number(d).toPrecision(6))))`
  const steps = `reduceSteps(${M}).map(s => ({ say: (${say})(s.say), matrix: s.matrix, text: s.matrix.map(r => r.map(${show})) }))`
  const square = matrix.length === matrix[0].length
  return square ? [steps, `rank(${M})`, `determinant(${M})`, `inverse(${M})`, `eigenvalues(${M})`] : [steps, `rank(${M})`]
}

export const MATRIX_EXAMPLES = [
  { label: 'Three equations', text: MATRIX_START, note: 'An augmented matrix: 2x + y − z = 8 and so on. The last column of the reduced form is the solution x = 2, y = 3, z = −1.' },
  { label: 'Singular', text: '1 2\n2 4', note: 'The second row is twice the first: determinant 0, rank 1, no inverse.' },
  { label: 'Rotation by 90°', text: '0 -1\n1 0', note: 'No real eigenvalues: no direction is left unturned.' },
  { label: 'Symmetric', text: '2 1\n1 2', note: 'Eigenvalues 1 and 3, along the diagonals.' },
]
