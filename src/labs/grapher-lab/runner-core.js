// Shared by the browser sandbox and the tests: turn the project plus some calls into one program,
// and compare a call's result with what a check expects.
//
// A program is the body of a function with three inputs: ctx (a 2D drawing context), canvas
// ({ width, height }) and colors (the theme's colours as plain strings). In the browser ctx draws on
// a real canvas; in the tests it is a recorder. A step's `picture` code runs before the calls, so a
// try-it call can draw on top of the step's picture.

export const PICTURE = { width: 640, height: 400 }

const PRELUDE = `function __plain(v, depth) {
  if (typeof v === 'function') return { __fn: v.name || 'anonymous' }
  if (v === undefined) return { __undef: true }
  if (v === null || typeof v !== 'object') return v
  if (depth > 40) return '…'
  if (Array.isArray(v)) return v.length > 2000 ? v.slice(0, 2000).map(x => __plain(x, depth + 1)) : v.map(x => __plain(x, depth + 1))
  if (typeof v.getContext === 'function' || typeof v.fillRect === 'function') return { __fn: 'drawing context' }
  const out = {}
  for (const k of Object.keys(v)) out[k] = __plain(v[k], depth + 1)
  return out
}
// A pretend drawing context that writes down every call, for checks: record(ctx => line(ctx, 0, 0, 5, 5)).
function __recorder() {
  const ops = [], state = {}
  return new Proxy(state, {
    get(target, key) {
      if (key === 'ops') return ops
      if (key in target) return target[key]
      if (typeof key !== 'string') return undefined
      return (...args) => { ops.push([key, ...args]); if (key === 'measureText') return { width: 7 * String(args[0]).length } }
    },
    set(target, key, value) { target[key] = value; ops.push(['set', key, value]); return true },
  })
}
function record(draw) { const r = __recorder(); draw(r); return r.ops }
// An animation is a list of pictures: animate(count, (ctx, i) => ...) draws frame i on its own
// recorder, and the page plays the recorded frames back on a real canvas.
const __frames = []
function animate(count, draw) {
  const n = Math.max(1, Math.min(240, Math.floor(count)))
  __frames.length = 0
  for (let i = 0; i < n; i++) { const r = __recorder(); draw(r, i); __frames.push(r.ops) }
  return n
}`

/** The body of a program: project, then the picture (if any), then each call. */
export function buildProgram(source, calls, picture = '') {
  const runs = calls.map(call => `(() => { try { return { ok: true, value: __plain((${call}\n), 0) } } catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) } } })()`)
  const draw = picture ? `try {\n${picture}\n} catch (e) { __pictureError = e && e.message ? e.message : String(e) }` : ''
  // The project runs inside its own function so its names never leak between runs.
  // Every run gets a standard view: x from −10 to 10, y scaled to match the canvas's shape.
  const view = 'const view = { xmin: -10, xmax: 10, ymin: -6.25, ymax: 6.25, width: canvas.width, height: canvas.height }'
  return `${PRELUDE}\nlet __pictureError = null\n${source}\n;${view}\n${draw}\nconst __results = [\n${runs.join(',\n')}\n]\nreturn { results: __results, pictureError: __pictureError, frames: __frames.length ? __frames : null }`
}

export const TEST_COLORS = { bg: '#fff', grid: '#e5e7eb', axis: '#6b7280', text: '#374151', ink: '#111827', curves: ['#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#ea580c', '#0d9488'] }

/** Run a program directly with a recording ctx (tests, and the host's reference widgets). */
export function runProgram(source, calls, picture = '') {
  const ctx = new Function(`${PRELUDE}\nreturn __recorder()`)()
  return new Function('ctx', 'canvas', 'colors', buildProgram(source, calls, picture))(ctx, { ...PICTURE }, TEST_COLORS)
}
export const runDirect = (source, calls) => runProgram(source, calls).results

/** Deep comparison; numbers match within a tolerance, and NaN matches NaN. */
export function matches(actual, expected, tolerance = 1e-9) {
  if (typeof expected === 'number') {
    if (typeof actual !== 'number') return false
    if (Number.isNaN(expected)) return Number.isNaN(actual)
    if (!Number.isFinite(expected)) return actual === expected
    return Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected))
  }
  if (Array.isArray(expected)) return Array.isArray(actual) && actual.length === expected.length && expected.every((e, i) => matches(actual[i], e, tolerance))
  if (expected && typeof expected === 'object') {
    if (!actual || typeof actual !== 'object' || Array.isArray(actual)) return false
    const keys = Object.keys(expected)
    return keys.every(k => matches(actual[k], expected[k], tolerance)) && Object.keys(actual).every(k => keys.includes(k))
  }
  return actual === expected
}

/** Grade one check against one call result. */
export function grade(check, result) {
  if (check.throws) return result && !result.ok
  return Boolean(result && result.ok && matches(result.value, check.expect, check.tolerance))
}

/** The reference project as live functions, for widgets drawn by the learner's own code. */
export function loadFunctions(source, names, colors = TEST_COLORS) {
  return new Function('colors', `${source}\n;return { ${names.map(n => `${n}: typeof ${n} === 'function' ? ${n} : undefined`).join(', ')} }`)(colors)
}
