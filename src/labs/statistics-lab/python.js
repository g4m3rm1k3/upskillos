// Running the learner's Python: on the ML Lab's notebook worker (shared, one Python for both labs),
// which loads pandas, NumPy and matplotlib on first import and returns matplotlib figures as images.
// Every run starts in a fresh namespace with the data file written, like a new script.
import { run, resetNamespace } from '../ml-lab/notebook/runtime.js'
import { SETUP } from './data.js'

// plt.show() has no window to open here; the figures are returned anyway, so it does nothing.
const QUIET_SHOW = `import matplotlib.pyplot as _plt
_plt.show = lambda *a, **k: None`

let counter = 0

/**
 * A check is { name, expr, message }: `expr` is a Python expression, true when the learner's code is
 * right. This builds the program that evaluates them all after the learner's code, in its namespace,
 * and returns a JSON list of booleans (an expression that raises counts as false). An expression can
 * use `_df` (a fresh read of the data file, whatever the learner did to theirs), `_os`, `_np` and `_pd`.
 */
export function checkProgram(checks) {
  return `import json as _json, os as _os
import numpy as _np, pandas as _pd
_df = _pd.read_csv('ebikes.csv')
_results = []
for _expr in ${JSON.stringify(checks.map(c => c.expr))}:
    try:
        _results.append(bool(eval(_expr)))
    except Exception:
        _results.append(False)
_json.dumps(_results)`
}

/**
 * Grade a coding drill (lessons/drills/): run the learner's code and the solution on the numbers shown
 * and on `others` (more given blocks), each in its own namespace, and compare every wanted variable.
 * Gives a list of { name, pass, message } (see readGrades); the last one is "works on other numbers", which is
 * what an answer typed in as a number fails.
 */
export function drillProgram({ code, solution, wants, given, others }) {
  return `import json as _json, io as _io, contextlib as _ctx, numpy as _np
def _is_bool(v): return isinstance(v, (bool, _np.bool_))
def _is_num(v): return isinstance(v, (int, float, _np.number)) and not _is_bool(v)
def _same(a, b):
    if _is_bool(b): return _is_bool(a) and bool(a) == bool(b)
    if isinstance(b, str): return isinstance(a, str) and a == b
    if _is_num(b): return _is_num(a) and abs(float(a) - float(b)) <= 1e-3 * abs(float(b)) + 1e-9
    a, b = list(a), list(b)
    return len(a) == len(b) and all(_same(x, y) for x, y in zip(a, b))
def _try(a, b):
    try: return _same(a, b)
    except Exception: return False
def _run(given, code):
    space = {'__name__': '__main__'}
    with _ctx.redirect_stdout(_io.StringIO()):
        exec(given + '\\n' + code, space)
    return space
def _say(space, name, right):
    if name not in space: return 'there is no variable with this name yet.'
    mine = space[name]
    if mine is None: return 'it is still None.'
    if _is_num(mine) and _is_num(right):
        if abs(float(mine) - float(right)) <= 0.0051: return f'yours is {float(mine):.6g}: very close. Do not round, so that the check can compare it.'
        return f'yours is {float(mine):.6g}, which is too ' + ('large.' if mine > right else 'small.')
    if _is_bool(right): return 'it should be True or False, and yours is ' + (repr(bool(mine)) + ': the wrong one.' if _is_bool(mine) else 'neither.')
    if isinstance(right, str): return f'yours is {mine!r}.'
    try: return 'the values are not right yet.' if len(list(mine)) == len(list(right)) else f'yours has {len(list(mine))} values, and it should have {len(list(right))}.'
    except TypeError: return 'it should hold several values, and yours is only one.'
_code, _solution, _wants = ${[code, solution, wants].map(v => JSON.stringify(v)).join(', ')}
_mine, _right = _run(${JSON.stringify(given)}, _code), _run(${JSON.stringify(given)}, _solution)
_out = [dict(name=w, **{'pass': w in _mine and _try(_mine[w], _right[w])}) for w in _wants]
for _o in _out: _o['message'] = '' if _o['pass'] else _say(_mine, _o['name'], _right[_o['name']])
if all(_o['pass'] for _o in _out):
    _fits, _why = True, ''
    for _g in ${JSON.stringify(others)}:
        try:
            _m, _r = _run(_g, _code), _run(_g, _solution)
            _fits = all(w in _m and _try(_m[w], _r[w]) for w in _wants)
        except Exception as _e: _fits = False
        if not _fits: break
    _out.append({'name': 'Works on other numbers too', 'pass': _fits, 'message': 'it is right for these numbers only. Did you type a number where a name should be?'})
_json.dumps(_out).encode().hex()`
}
/** The answer of drillProgram. It travels as hex, because messages hold quotes that a repr would escape. */
export const readGrades = hex => JSON.parse(hex.replace(/[^0-9a-f]/g, '').replace(/../g, h => String.fromCharCode(parseInt(h, 16))))

const parseValue = value => JSON.parse(value.slice(1, -1))   // the repr of a JSON string

/**
 * Run code (and, with `checks` or a `drill`, grade it). A drill's `given` block runs first, on its own,
 * so the line numbers in an error are the learner's. Resolves with
 * { ok, output, value, figures, figureAlts, error, checks?: [{ ...check, pass }] }.
 */
export async function runPython(code, { checks, drill, timeoutMs } = {}) {
  const ns = `statistics-lab-${++counter}`
  let output = ''
  const onStream = (name, text) => { output += text.endsWith('\n') ? text : `${text}\n` }
  try {
    const plots = /matplotlib|plt\./.test(code)
    const setup = await run(ns, plots ? `${SETUP}\n${QUIET_SHOW}` : SETUP, { timeoutMs })
    if (!setup.ok) return { ok: false, output, error: setup.stopped ? 'Python was stopped.' : setup.evalue || 'Python could not start.' }
    if (drill) await run(ns, drill.given, { timeoutMs })
    const result = await run(ns, code, { onStream, timeoutMs })
    const base = { ok: result.ok, output, value: result.value, figures: result.figures ?? [], figureAlts: result.figureAlts ?? [] }
    if (!result.ok) return { ...base, error: result.stopped ? (result.timedOut ? 'The code ran past its time limit and was stopped.' : 'Python was stopped.') : result.traceback || `${result.ename}: ${result.evalue}` }
    if (drill) {
      const graded = await run(ns, drillProgram({ ...drill, code }), { timeoutMs })
      return { ...base, checks: graded.ok && graded.value ? readGrades(graded.value) : [{ name: 'The checks', pass: false, message: graded.timedOut ? 'they ran out of time. Is there a loop that never ends?' : 'they could not run.' }] }
    }
    if (!checks?.length) return base
    const graded = await run(ns, checkProgram(checks), { timeoutMs })
    const passes = graded.ok && graded.value ? parseValue(graded.value) : checks.map(() => false)
    return { ...base, checks: checks.map((check, i) => ({ ...check, pass: passes[i] === true })) }
  } finally {
    resetNamespace(ns)
  }
}
