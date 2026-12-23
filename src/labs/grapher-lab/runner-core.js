// Shared by the browser sandbox and the tests: turn the project plus some calls into one program,
// and compare a call's result with what a check expects.

/** A program that runs `source`, then each call, and returns [{ ok, value } | { ok: false, error }]. */
export function buildProgram(source, calls) {
  const plain = `function __plain(v, depth) {
  if (typeof v === 'function') return { __fn: v.name || 'anonymous' }
  if (v === undefined) return { __undef: true }
  if (v === null || typeof v !== 'object') return v
  if (depth > 40) return '…'
  if (Array.isArray(v)) return v.map(x => __plain(x, depth + 1))
  const out = {}
  for (const k of Object.keys(v)) out[k] = __plain(v[k], depth + 1)
  return out
}`
  const runs = calls.map(call => `(() => { try { return { ok: true, value: __plain((${call}\n), 0) } } catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) } } })()`)
  // The project runs inside its own function so its names never leak between runs.
  return `${plain}\n${source}\n;return [\n${runs.join(',\n')}\n]`
}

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

/** Run a program directly (tests, and the host's reference widgets). */
export function runDirect(source, calls) {
  return new Function(buildProgram(source, calls))()
}

/** The reference project as live functions, for widgets drawn by the learner's own code. */
export function loadFunctions(source, names) {
  return new Function(`${source}\n;return { ${names.map(n => `${n}: typeof ${n} === 'function' ? ${n} : undefined`).join(', ')} }`)()
}
