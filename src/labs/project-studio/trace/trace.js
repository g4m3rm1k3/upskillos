// trace.js
// A ```trace fence: a small example the learner runs, changes and steps through where it stands
// in the text (TraceBlock.jsx).
//
//   ```trace python Why total changes
//   total = 0
//   for n in [104, 105]:
//       total = total * 256 + n
//   print(total)
//   > Swap 104 and 105. What happens to the total?
//   ```
//
// The first word is the language, python or javascript; the rest of the line is the title. Lines
// starting with "> " at the end are things to try. The example must stand alone: no files, no
// input, nothing installed.
const LANGS = { python: 'python', py: 'python', javascript: 'javascript', js: 'javascript' };

export function parseTrace(title, raw) {
  const [first, ...rest] = (title || '').trim().split(/\s+/);
  const lang = LANGS[first?.toLowerCase()];
  if (!lang) throw new Error(`A trace needs python or javascript after its name, got "${first ?? ''}"`);
  const lines = raw.replace(/\r\n/g, '\n').replace(/\s+$/, '').split('\n');
  const tries = [];
  while (lines.length && /^>\s/.test(lines.at(-1))) tries.unshift(lines.pop().replace(/^>\s+/, ''));
  const code = lines.join('\n').replace(/^\n+|\s+$/g, '');
  if (!code) throw new Error('A trace block has no code');
  return { type: 'trace', lang, title: rest.join(' '), code, tries };
}

// Both runners give the same thing, so the block draws them the same way:
//   { steps: [{ line, frames: [{ name, vars: { name: shownValue } }], out }], output, error }
// A step is the moment before its line runs; the last step has line null (the program is over).
// `frames` has the running function first. `out` is how much of `output` was printed by then.
export const MAX_STEPS = 2000;

// ── JavaScript ──────────────────────────────────────────────────────────────
const LOOKS_LIKE_OBJECT = /^\[|^\{|^[\w$]+(\(\d+\))? \{/;
function showJs(value, isObject) {
  if (typeof value === 'string') return isObject ? value : JSON.stringify(value);
  if (value && typeof value === 'object') return '…';
  return String(value);
}

// Turns the interpreter's events (src/engines/js) into steps.
export function stepsFromEvents(result) {
  const { events = [], output = [], error = null } = result;
  const ends = [0];
  for (const text of output) ends.push(ends.at(-1) + String(text).length + 1);
  const steps = [];
  for (const event of events) {
    const starts = event.type === 'statement_enter' && !['BlockStatement', 'FunctionDeclaration', 'ClassDeclaration'].includes(event.nodeType);
    const last = event.type === 'program_end';
    if (!starts && event.type !== 'loop_iteration' && !last) continue;
    const frames = (event.stackSnapshot ?? []).map((frame, depth) => ({
      name: frame.name === '__global__' ? '' : frame.name,
      vars: Object.fromEntries(Object.entries(frame.locals ?? {})
        .filter(([name, value]) => !(name === 'this' && value === undefined) && !(typeof value === 'string' && /^\[(Function|class|Class)/.test(value)))
        .map(([name, value]) => [name, showJs(value, depth === 0 ? !!event.heapBindings?.[name] : LOOKS_LIKE_OBJECT.test(value))])),
    }));
    const step = { line: last ? null : event.sourceLocation?.line ?? null, frames, out: ends[Math.min(event.outputCount ?? 0, output.length)] };
    if (JSON.stringify(step) !== JSON.stringify(steps.at(-1))) steps.push(step);
  }
  return {
    steps, output: output.map(text => `${text}\n`).join(''),
    error: error && { message: error.limitKind ? 'Stopped: this ran for too many steps. Does the loop ever end?' : `${error.type}: ${error.message}`, line: error.line ?? steps.filter(s => s.line).at(-1)?.line ?? null },
  };
}

async function runJavaScript(code) {
  const { run } = await import('../../../engines/js/interpreter/interpreter.js');
  return stepsFromEvents(run(code, { limits: { maxSteps: MAX_STEPS } }));
}

// ── Python ──────────────────────────────────────────────────────────────────
let python = null;
function loadPython() {
  python ??= Promise.all([import('../../../utils/pyodideRuntime.js').then(m => m.getPyodide()), import('./tracer.py?raw')])
    .then(([py, tracer]) => {
      const scope = py.globals.get('dict')();
      py.runPython(tracer.default.replace(/\r\n/g, '\n'), { globals: scope });
      return scope.get('trace');
    }).catch(error => { python = null; throw error; });
  return python;
}

export async function runTrace(lang, code) {
  if (lang === 'javascript') return runJavaScript(code);
  const trace = await loadPython();
  return JSON.parse(trace(code, MAX_STEPS));
}

// The names whose shown value differs from the step before, for each frame of a step. A function
// that has just been called is new, so all of its names are.
export function changedNames(steps, index) {
  const now = steps[index]?.frames ?? [];
  const before = steps[index - 1]?.frames ?? [];
  const offset = now.length - before.length; // frames are innermost first; match them from the outside in
  return now.map((frame, i) => {
    const old = before[i - offset];
    const same = old && old.name === frame.name ? old.vars : {};
    return new Set(Object.keys(frame.vars).filter(name => index > 0 && frame.vars[name] !== same[name]));
  });
}
