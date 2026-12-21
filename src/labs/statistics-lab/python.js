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

const parseValue = value => JSON.parse(value.slice(1, -1))   // the repr of a JSON string

/**
 * Run code (and, with `checks`, grade it). Resolves with
 * { ok, output, value, figures, figureAlts, error, checks?: [{ ...check, pass }] }.
 */
export async function runPython(code, { checks, timeoutMs } = {}) {
  const ns = `statistics-lab-${++counter}`
  let output = ''
  const onStream = (name, text) => { output += text.endsWith('\n') ? text : `${text}\n` }
  try {
    const plots = /matplotlib|plt\./.test(code)
    const setup = await run(ns, plots ? `${SETUP}\n${QUIET_SHOW}` : SETUP, { timeoutMs })
    if (!setup.ok) return { ok: false, output, error: setup.stopped ? 'Python was stopped.' : setup.evalue || 'Python could not start.' }
    const result = await run(ns, code, { onStream, timeoutMs })
    const base = { ok: result.ok, output, value: result.value, figures: result.figures ?? [], figureAlts: result.figureAlts ?? [] }
    if (!result.ok) return { ...base, error: result.stopped ? (result.timedOut ? 'The code ran past its time limit and was stopped.' : 'Python was stopped.') : result.traceback || `${result.ename}: ${result.evalue}` }
    if (!checks?.length) return base
    const graded = await run(ns, checkProgram(checks), { timeoutMs })
    const passes = graded.ok && graded.value ? parseValue(graded.value) : checks.map(() => false)
    return { ...base, checks: checks.map((check, i) => ({ ...check, pass: passes[i] === true })) }
  } finally {
    resetNamespace(ns)
  }
}
