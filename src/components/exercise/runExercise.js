// Runs a learner's answer to a fill-in-the-blank lab exercise and says what each check found.
//
// An exercise's test calls `check(label, got, want)` for each thing it looks at, so the page can show
// what the learner's code returned beside what was expected. A lesson is solved only when every check
// passes: the verdict is worked out here, never by the exercise.
import { addLoopGuards, inspect, makeLoopGuard } from '../notebooks/cellCode.js'

const LOOP_LIMIT_MS = 500

/** Equal as values: numbers to within a rounding error, arrays and objects part by part. */
export function same(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return Object.is(a, b) || Math.abs(a - b) < 1e-8
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]))
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every(k => k in b && same(a[k], b[k]))
  }
  return a === b
}

// Rounded for reading only: 0.6000000000000001 is shown as 0.6, as `same` treats them as equal.
const tidy = v => (typeof v === 'number' && Number.isFinite(v) ? Number(v.toFixed(6)) + 0 : Array.isArray(v) ? v.map(tidy) : v)

/** A returned value on one short line. */
export function show(value) {
  const text = typeof value === 'string' ? JSON.stringify(value) : inspect(tidy(value), 1).replace(/\s*\n\s*/g, ' ')
  return text.length > 90 ? `${text.slice(0, 89)}…` : text
}

export const check = (label, got, want) => ({ label, pass: same(got, want), got: show(got) })

/** What the page shows for a list of checks: solved only if all of them passed. */
export const graded = (checks, result = null) => ({ ok: checks.length > 0 && checks.every(c => Boolean(c.pass)), checks, result })

/** The values of a linked list, stopping after `limit` nodes: a wrong answer can link a list to itself. */
export function listValues(head, key = 'value', limit = 30) {
  const values = []
  for (let node = head; node && values.length < limit; node = node.next) values.push(node[key])
  return values
}

/** The first blank the learner hasn't filled in yet, or null. */
export const emptyBlank = (code, blanks = []) => blanks.find(b => code.includes(b)) ?? null

/** The answer as the learner reads it: each blank's code without its indentation, named when there are several. */
export function answerText(blanks, solutions) {
  return solutions.map((solution, i) => {
    const lines = solution.split('\n')
    const cut = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^ */)[0].length))
    const code = lines.map(l => l.slice(cut)).join('\n')
    if (solutions.length === 1) return code
    const name = blanks[i].replace(/_/g, '') || `Blank ${i + 1}`
    return code.includes('\n') || !blanks[i].replace(/_/g, '') ? `${name}:\n${code}` : `${name}: ${code}`
  }).join('\n')
}

const blankMessage = blank => `The blank ${blank} is still empty. Replace it with your own code, then press Run.`

/**
 * Runs JavaScript. `starter` names the functions the test needs; `test(fn, fns)` gets the first of them
 * and all of them by name, and returns { checks, result }. `helpers` is code the answer may call.
 * Returns { testResult } or { error }, with `output`: what the code printed.
 */
export function runJs({ code, starter, blanks, test, helpers = '' }) {
  const output = []
  const blank = emptyBlank(code, blanks)
  if (blank) return { error: blankMessage(blank), unfinished: true, output }
  const names = [...starter.matchAll(/^function\s+(\w+)/gm)].map(m => m[1])
  const print = (...parts) => { if (output.length < 200) output.push(parts.map(p => inspect(p)).join(' ')) }
  try {
    const fns = new Function('__loopGuard', 'console',
      `${helpers}\n${addLoopGuards(code)}\n;return { ${names.map(n => `${n}: typeof ${n} === 'function' ? ${n} : null`).join(', ')} }`,
    )(makeLoopGuard(LOOP_LIMIT_MS), { log: print, info: print, warn: print, error: print, table: print })
    const missing = names.find(n => !fns[n])
    if (missing) return { error: `The function ${missing} is gone. The checks call it by that name, so keep its first line, or press Start over.`, output }
    const { checks, result } = test(fns[names[0]], fns)
    return { testResult: graded(checks, result), error: null, output }
  } catch (e) {
    return { error: `${e.name ?? 'Error'}: ${e.message ?? e}`, output }
  }
}

/**
 * The Python program that runs an answer: `prelude`, the learner's code and the checks each run in a
 * fresh set of names, so nothing is left over from the last run. `checks` calls check(label, got, want)
 * and may set `result`. A line that runs for more than two seconds in all is stopped. It leaves the
 * outcome, as JSON, in _exercise_result.
 */
export function pythonScript({ code, checks, prelude = '' }) {
  return `
import contextlib as _ctx, io as _io, json as _json, sys as _sys, time as _time

def _exercise(prelude, code, checks):
    found, out = [], _io.StringIO()
    def close(a, b):
        if isinstance(a, bool) or isinstance(b, bool): return a is b
        if isinstance(a, (int, float)) and isinstance(b, (int, float)): return a == b or abs(a - b) < 1e-8
        if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)): return len(a) == len(b) and all(close(x, y) for x, y in zip(a, b))
        return a == b
    def tidy(v): return round(v, 6) + 0.0 if isinstance(v, float) else [tidy(x) for x in v] if isinstance(v, list) else v
    def check(label, got, want):
        text = repr(tidy(got))
        found.append({'label': label, 'pass': bool(close(got, want)), 'got': text if len(text) <= 90 else text[:89] + '…'})
    names = {'__name__': 'exercise', 'check': check, 'result': None}
    ends, steps = _time.time() + 2, [0]
    def watch(frame, event, arg):
        steps[0] += 1
        if steps[0] % 500 == 0 and _time.time() > ends:
            raise TimeoutError('it ran for 2 seconds without ending, so it was stopped. Check that something inside the loop changes its condition.')
        return watch
    error, before = None, _sys.gettrace()
    try:
        with _ctx.redirect_stdout(out):
            exec(compile(prelude, 'prelude', 'exec'), names)
            program = compile(code, 'your code', 'exec')
            _sys.settrace(watch)
            exec(program, names)
            exec(compile(checks, 'checks', 'exec'), names)
    except SyntaxError as e:
        error = f'{type(e).__name__} on line {e.lineno}: {e.msg}'
    except Exception as e:
        line, tb = None, e.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == 'your code': line = tb.tb_lineno
            tb = tb.tb_next
        error = f'{type(e).__name__}{"" if line is None else f" on line {line}"}: {e}'
    finally:
        _sys.settrace(before)
    return _json.dumps({'error': error, 'checks': found, 'result': names['result'], 'output': out.getvalue()[:4000]}, default=repr)

_exercise_result = _exercise(${JSON.stringify(prelude)}, ${JSON.stringify(code)}, ${JSON.stringify(checks)})
`
}

/** What a run of pythonScript found, in the shape runJs returns. */
export function pythonOutcome(json) {
  const { error, checks, result, output } = JSON.parse(json)
  const lines = output ? output.replace(/\n$/, '').split('\n') : []
  return error ? { error, output: lines } : { testResult: graded(checks, result), error: null, output: lines }
}

/** Runs Python in the page. `checks` is Python too; see pythonScript. */
export async function runPython({ code, blanks, checks, prelude }) {
  const blank = emptyBlank(code, blanks)
  if (blank) return { error: blankMessage(blank), unfinished: true, output: [] }
  try {
    const { getPyodide } = await import('../../utils/pyodideRuntime.js')
    const pyodide = await getPyodide()
    await pyodide.runPythonAsync(pythonScript({ code, checks, prelude }))
    return pythonOutcome(String(pyodide.globals.get('_exercise_result')))
  } catch (e) {
    return { error: e.message || String(e), output: [] }
  }
}
