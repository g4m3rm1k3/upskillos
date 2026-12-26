// What each exercise is checked on, the same cases in JavaScript, Python and MATLAB. The expected
// matrices come from the lab's own engine (engine.js); a missing result is null, None or [].
import { executeScript } from '../../engines/openmat/openmatEngine.js'
import { check, emptyBlank, graded, runJs, runPython, show } from '../../components/exercise/runExercise.js'
import { backSub, forwardElim, gramSchmidt, inverse, rowAdd, rowScale, rowSwap } from './engine.js'

const N = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
const A = [[2, 1, -1], [4, 3, 1], [-2, 1, 5]]
const SINGULAR = [[1, 2], [2, 4]]
const row = i => ({ row: i }) // a row number, which MATLAB counts from 1

// Per lesson: the function's name in each language, then [arguments, expected, note].
const LESSONS = [
  { js: 'rowSwap', python: 'row_swap', matlab: 'rowSwap', keeps: true, cases: [
    [[N, row(0), row(2)], rowSwap(N, 0, 2)], [[N, row(1), row(2)], rowSwap(N, 1, 2)]] },
  { js: 'rowScale', python: 'row_scale', matlab: 'rowScale', keeps: true, cases: [
    [[[[2, 4, 6], [1, 3, 5]], row(0), 0.5], [[1, 2, 3], [1, 3, 5]]], [[N, row(2), -2], rowScale(N, 2, -2)]] },
  { js: 'rowAdd', python: 'row_add', matlab: 'rowAdd', keeps: true, cases: [
    [[N, row(1), row(0), -4], rowAdd(N, 1, 0, -4)], [[N, row(0), row(2), 2], rowAdd(N, 0, 2, 2)]] },
  { js: 'forwardElim', python: 'forward_elim', matlab: 'forwardElim', cases: [
    [[A], forwardElim(A).result], [[[[0, 2], [3, 1]]], [[3, 1], [0, 2]], 'a 0 in the pivot place, so the rows must swap'],
    [[[[1, 2, 5], [3, 4, 11]]], forwardElim([[1, 2, 5], [3, 4, 11]]).result, 'two equations with their answers']] },
  { js: 'backSub', python: 'back_sub', matlab: 'backSub', cases: [
    [[[[4, 2, 10], [0, 5, 15]]], [[1, 0, 1], [0, 1, 3]], 'the solution is 1 and 3'],
    [[[[2, 1, -1], [0, 1, 3], [0, 0, 4]]], backSub([[2, 1, -1], [0, 1, 3], [0, 0, 4]]).result]] },
  { js: 'determinant', python: 'determinant', matlab: 'determinant', cases: [
    [[[[3, 8], [4, 6]]], -14], [[A], -4], [[[[2, 0], [0, 5]]], 10, 'no swaps'], [[SINGULAR], 0, 'one row is twice the other']] },
  { js: 'matInverse', python: 'mat_inverse', matlab: 'matInverse', cases: [
    [[[[4, 7], [2, 6]]], [[0.6, -0.7], [-0.2, 0.4]]], [[A], inverse(A)], [[SINGULAR], null, 'no inverse exists']] },
  { js: 'normalize', python: 'normalize', matlab: 'normalize', cases: [
    [[[3, 4]], [0.6, 0.8]], [[[1, 2, 2]], [1 / 3, 2 / 3, 2 / 3]], [[[0, 0]], null, 'a zero vector has no direction']] },
  { js: 'gramSchmidt', python: 'gram_schmidt', matlab: 'gramSchmidt', cases: [
    [[[[3, 1], [4, 2]]], [[0.6, -0.8], [0.8, 0.6]]], [[[[1, 1, 0], [1, 0, 1], [0, 1, 1]]], gramSchmidt([[1, 1, 0], [1, 0, 1], [0, 1, 1]])]] },
]

const plain = arg => (arg?.row ?? arg)
const copy = arg => (Array.isArray(arg) ? arg.map(copy) : plain(arg))
const label = (name, args, note, write) => `${name}(${args.map(write).join(', ')})${note ? `, ${note}` : ''}`

/** Code the JavaScript answers may call: the row operations of lessons 1 to 3, as text (a build renames functions). */
export const helpers = `
function rowSwap(M, a, b) { const N = M.map(r => [...r]); [N[a], N[b]] = [N[b], N[a]]; return N }
function rowScale(M, r, k) { const N = M.map(r => [...r]); N[r] = N[r].map(v => v * k); return N }
function rowAdd(M, t, s, k) { const N = M.map(r => [...r]); N[t] = N[t].map((v, c) => v + k * M[s][c]); return N }
`

export const tests = LESSONS.map(({ js, keeps, cases }) => fn => {
  const results = cases.map(([args]) => fn(...copy(args)))
  const checks = cases.map(([args, want, note], i) => check(`${label(js, args, note, a => show(plain(a)))} → ${show(want)}`, results[i], want))
  if (keeps) {
    const given = copy(N)
    fn(given, 0, 1, 2)
    checks.push(check('The matrix you were given is unchanged', given, N))
  }
  return { checks, result: results[0] }
})

const toPython = v => (v === null ? 'None' : JSON.stringify(plain(v)))
export const pythonChecks = LESSONS.map(({ python, keeps, cases }) => [
  ...cases.map(([args, want, note]) => `check(${JSON.stringify(`${label(python, args, note, toPython)} → ${want === null ? 'None' : show(want)}`)}, ${python}(${args.map(toPython).join(', ')}), ${toPython(want)})`),
  `result = ${python}(${cases[0][0].map(toPython).join(', ')})`,
  ...(keeps ? [`given = ${JSON.stringify(N)}\n${python}(given, 0, 1${python === 'row_add' ? ', 2' : ''})\ncheck('The matrix you were given is unchanged', given, ${JSON.stringify(N)})`] : []),
].join('\n'))

const toMatlab = v => (v?.row !== undefined ? String(v.row + 1)
  : Array.isArray(v) ? `[${v.map(r => (Array.isArray(r) ? r.join(' ') : r)).join(Array.isArray(v[0]) ? '; ' : ' ')}]` : String(v))

// The engine gives a row vector as [[a, b]] or [a, b], and nothing as an empty matrix.
function fromMatlab(value, want) {
  if (want === null) return Array.isArray(value) && value.flat().length === 0 ? null : value
  if (Array.isArray(want) && !Array.isArray(want[0]) && Array.isArray(value)) return value.flat()
  if (typeof want === 'number' && Array.isArray(value)) return value.flat()[0]
  return value
}

/** Runs a MATLAB answer in the app's own MATLAB engine. */
export function runMatlab({ code, blanks, lesson }) {
  const blank = emptyBlank(code, blanks)
  if (blank) return { error: `The blank ${blank} is still empty. Replace it with your own code, then press Run.`, unfinished: true, output: [] }
  const { matlab, cases } = LESSONS[lesson]
  try {
    const run = executeScript(`${code}\n${cases.map(([args], i) => `answer${i} = ${matlab}(${args.map(toMatlab).join(', ')});`).join('\n')}`)
    const found = new Map((run.workspace ?? []).map(v => [v.name, v.value]))
    if (!cases.every((_, i) => found.has(`answer${i}`))) {
      return { error: run.output && run.output !== 'No output.' ? run.output : 'Nothing came back. Check the first line: the function’s name, and the variable it returns.', output: [] }
    }
    const answers = cases.map(([, want], i) => fromMatlab(found.get(`answer${i}`), want))
    const checks = cases.map(([args, want, note], i) => check(`${label(matlab, args, note, toMatlab)} → ${want === null ? '[]' : show(want)}`, answers[i], want))
    return { testResult: graded(checks, answers[0]), error: null, output: [] }
  } catch (e) {
    return { error: e.message || String(e), output: [] }
  }
}

export const run = {
  js: (lesson, code, starter, blanks) => runJs({ code, starter, blanks, test: tests[lesson], helpers }),
  python: (lesson, code, starter, blanks) => runPython({ code, blanks, checks: pythonChecks[lesson], prelude: 'from math import *' }),
  matlab: (lesson, code, starter, blanks) => runMatlab({ code, blanks, lesson }),
}
