// Runs the learner's program in the Python that the ML Lab's notebooks use, then checks it.
import { resetNamespace, run } from '../ml-lab/notebook/runtime.js'
import { explainName, fromExample } from './places.js'

// What the checks can look at. plt.show() has no window to open here, so it takes note of what is
// on the graphs at that moment: drawn after show() means not seen, as in a real window.
const HELPERS = `
import contextlib as _ctx, io as _io, json as _json
_shown, _output = [], ''
def _near(a, b): return len(a) == len(b) and all(abs(x - y) < 0.01 for x, y in zip(a, b))
def _close(a, b):
    a, b = [list(v) if isinstance(v, (list, tuple)) else [v] for v in a], [list(v) if isinstance(v, (list, tuple)) else [v] for v in b]
    return len(a) == len(b) and all(_near(x, y) for x, y in zip(a, b))
def _dots(i=0): return _shown[i]['dots']
def _lines(i=0): return _shown[i]['lines']
def _bars(i=0): return _shown[i]['bars']
def _bottom(): return _shown[0]['bottom']
def _side(): return _shown[0]['side']
def _names(i=0): return _shown[i]['names']
def _worst():
    """How far the rule is off at its worst reading: (size, where, high or low)."""
    size, t, off = max((abs(p - rule(t)), t, p - rule(t)) for t, p in zip(temperature, pressure))
    return size, t, 'low' if off > 0 else 'high'
def _printed(value):
    """Was it printed, alone or at the end of a line, with at least one digit after the point?"""
    for line in _output.splitlines():
        try:
            if abs(float(line.split()[-1]) - value) < 0.051: return True
        except (ValueError, IndexError): pass
    return False
def _try(f, *x):
    """What f(…) gives back, and what it prints."""
    said = _io.StringIO()
    with _ctx.redirect_stdout(said): back = f(*x)
    return back, said.getvalue().strip()
`
const WATCH_SHOW = `
import matplotlib.pyplot as _plt
_plt.close('all')
def _show(*args, **more):
    number = lambda v: float('nan') if v is None else float(v)  # a rule without return draws None
    def look(ax):
        return dict(dots=[[float(x), float(y)] for c in ax.collections for x, y in c.get_offsets()],
                    lines=[sorted([number(x), number(y)] for x, y in zip(l.get_xdata(), l.get_ydata())) for l in ax.get_lines()],
                    bars=[float(p.get_height()) for p in ax.patches],
                    bottom=[float(v) for v in ax.get_xlim()], side=[float(v) for v in ax.get_ylim()], names=[ax.get_xlabel(), ax.get_ylabel()])
    _shown[:] = [look(_plt.figure(n).gca()) for n in _plt.get_fignums()]
_plt.show = _show
`
export const setupFor = (code) => HELPERS + (/matplotlib/.test(code) ? WATCH_SHOW : '')

/** Finds the first check that fails, and fills in the {…} of what is said. The answer is hex, since a repr would escape quotes. */
export const checkProgram = (task, output) => `
def _grade(checks, because):
    space = globals()
    def fill(text):
        try: return eval('f' + repr(text), space)
        except Exception: return text
    for check in checks:
        try: fine = bool(eval(check['test'], space))
        except Exception: fine = False
        if not fine: return dict(right=False, say=fill(check['say']))
    return dict(right=True, say=fill(because))
_output = _json.loads(${JSON.stringify(JSON.stringify(output))})
_json.dumps(_grade(_json.loads(${JSON.stringify(JSON.stringify(task.checks))}), _json.loads(${JSON.stringify(JSON.stringify(task.because))}))).encode().hex()`
/** Python's json.dumps writes everything beyond ASCII as \\u…, so one byte is one character. */
export const readGrade = (value) => JSON.parse(value.replace(/[^0-9a-f]/g, '').replace(/../g, h => String.fromCharCode(parseInt(h, 16))))

// The errors a beginner meets, in plain words. Python's own message is always shown with it.
const PLAIN = {
  IndentationError: 'The spaces at the start of a line aren\'t right. Lines that belong to a `def`, `for` or `if` are moved in by 4 spaces, and other lines start at the left.',
  SyntaxError: 'Python can\'t read this line, or the one before it. Look for a missing bracket, comma, quotation mark or colon.',
  TypeError: 'A value is of the wrong kind for what is done with it, or a function got too many or too few values.',
  IndexError: 'The list has no value at that place. The first is 0, and the last is -1.',
  ValueError: 'The kind of value is right, but not the value. If it comes from `scatter` or `plot`, the two lists have to be equally long.',
  AttributeError: 'That name doesn\'t exist after the dot. Is it spelled right?',
  ZeroDivisionError: 'Something was divided by 0.',
}

/** Python's message, without the parts that only mean something to Python. */
export function explainError(result, code, task) {
  const error = (result.traceback || result.evalue || 'Python was stopped. Run it again.').replaceAll('File "<cell>", ', '').replaceAll(', in <module>', '')
  const name = result.ename === 'NameError' && error.match(/name '(\w+)' is not defined/)?.[1]
  return { error, plain: name ? explainName(name, Number(error.match(/line (\d+)/)?.[1] ?? 1), code, task) : PLAIN[result.ename] }
}
/** What is said when a check fails, with a word about lines that were copied from the example. */
export function withExample(grade, code, task) {
  const copied = grade.right ? [] : fromExample(code, task)
  if (copied.length === 0) return grade
  return { ...grade, say: `${grade.say}\n\nYour program also has ${copied.map(name => `\`${name}\``).join(' and ')} from the example. The example is only there to read, so you can delete those lines.` }
}

let counter = 0
/** Resolves with { output, figures, alts, error?, plain?, grade? }. Without a task it only runs. */
export async function runProgram(code, task) {
  const ns = `modelling-lab-${++counter}`
  let output = ''
  try {
    const setup = await run(ns, setupFor(code))
    if (!setup.ok) return { output, figures: [], error: setup.evalue || 'Python was stopped. Run it again.' }
    const result = await run(ns, code, { timeoutMs: 20000, onStream: (name, text) => { output += text.endsWith('\n') ? text : `${text}\n` } })
    const seen = { output, figures: result.figures ?? [], alts: result.figureAlts ?? [] }
    if (result.timedOut) return { ...seen, error: 'Stopped after 20 seconds.', plain: 'Is there a loop that never ends?' }
    if (!result.ok) return { ...seen, ...explainError(result, code, task) }
    if (!task) return seen
    const graded = await run(ns, checkProgram(task, output), { timeoutMs: 20000 })
    return { ...seen, grade: graded.ok && graded.value ? withExample(readGrade(graded.value), code, task) : { right: false, say: 'Your program ran, but it couldn\'t be checked. Run it again.' } }
  } finally { resetNamespace(ns) }
}
