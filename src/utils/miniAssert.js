// The parts of Node's `assert` that lessons use. Comparisons are strict, as in `assert.strict`, except
// `equal`, which Node compares loosely.
import { inspectValue } from './inspectValue.js'

const shown = (value) => (typeof value === 'string' ? `'${value}'` : inspectValue(value))
const fail = (message, fallback) => {
  if (message instanceof Error) throw message
  throw Object.assign(new Error(message ?? fallback), { name: 'AssertionError', code: 'ERR_ASSERTION' })
}

function isDeepEqual(a, b) {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false
  if (a instanceof Date) return a.getTime() === b.getTime()
  if (a instanceof Map || a instanceof Set) return a.size === b.size && isDeepEqual([...a], [...b])
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && isDeepEqual(a[key], b[key]))
}

export function nodeAssert(value, message) {
  if (!value) fail(message, 'The expression evaluated to a falsy value')
}
const problemWith = (error, expected) => {
  if (!expected) return null
  if (expected instanceof RegExp) return expected.test(String(error)) ? null : `The input did not match the regular expression ${expected}. Input:\n\n'${error}'\n`
  if (typeof expected === 'function') return expected.prototype !== undefined && error instanceof expected || expected(error) === true ? null : error
  for (const key of Object.keys(expected)) {
    const fits = expected[key] instanceof RegExp ? expected[key].test(error[key]) : isDeepEqual(error[key], expected[key])
    if (!fits) return `Expected ${key} ${shown(expected[key])}, got ${shown(error[key])}`
  }
  return null
}

Object.assign(nodeAssert, {
  ok: nodeAssert,
  // eslint-disable-next-line eqeqeq
  equal(a, b, message) { if (!(a == b || (Number.isNaN(a) && Number.isNaN(b)))) fail(message, `${shown(a)} == ${shown(b)}`) },
  strictEqual(a, b, message) { if (!Object.is(a, b)) fail(message, `Expected values to be strictly equal:\n\n${shown(a)} !== ${shown(b)}\n`) },
  notStrictEqual(a, b, message) { if (Object.is(a, b)) fail(message, `Expected "actual" to be strictly unequal to: ${shown(b)}`) },
  deepStrictEqual(a, b, message) { if (!isDeepEqual(a, b)) fail(message, `Expected values to be strictly deep-equal: ${shown(a)} and ${shown(b)}`) },
  match(text, pattern, message) { if (!pattern.test(text)) fail(message, `The input did not match the regular expression ${pattern}. Input:\n\n${shown(text)}\n`) },
  fail(message = 'Failed') { fail(message) },
  throws(fn, expected, message) {
    try { fn() } catch (error) {
      const problem = problemWith(error, typeof expected === 'string' ? null : expected)
      if (problem) fail(problem)
      return
    }
    fail(typeof expected === 'string' ? expected : message, 'Missing expected exception.')
  },
  async rejects(work, expected, message) {
    try { await (typeof work === 'function' ? work() : work) } catch (error) {
      const problem = problemWith(error, typeof expected === 'string' ? null : expected)
      if (problem) fail(problem)
      return
    }
    fail(typeof expected === 'string' ? expected : message, 'Missing expected rejection.')
  },
})
nodeAssert.deepEqual = nodeAssert.deepStrictEqual
nodeAssert.notEqual = nodeAssert.notStrictEqual
nodeAssert.strict = nodeAssert
