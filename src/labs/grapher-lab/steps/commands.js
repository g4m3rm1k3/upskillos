// Module 34: The finished calculator. The Calculator page learns Nspire-style commands, each one a
// thin wrapper round a tool built in an earlier module: nDeriv, zeros, integral, d and solve.
const t = String.raw
const M = 'The finished calculator'

const RUN_TAIL = `  const parts = line.split(':=')
  if (parts.length === 2) {
    const left = parts[0].trim()
    const open = left.indexOf('(')
    if (open > 0) {
      const name = left.slice(0, open)
      const variable = left.slice(open + 1, -1).trim()
      memory[name] = makeFunction(parts[1], variable, memory)
      return 'Done'
    }
    memory[left] = calculate(parts[1], memory)
    memory.ans = memory[left]
    return memory[left]
  }
  memory.ans = calculate(line, memory)
  return memory.ans
}`

export const N_DERIV = `  nDeriv: (args, memory) => derivative(makeFunction(args[0], args[1], memory), calculate(args[2], memory)),`
export const ZEROS = `  zeros: (args, memory) => roots(makeFunction(args[0], args[1], memory), { xmin: -10, xmax: 10, width: 640 }),
  integral: (args, memory) => simpson(makeFunction(args[0], args[1], memory), calculate(args[2], memory), calculate(args[3], memory), 1000),`
export const D = `  d: (args, memory) => derive(args[0], args[1]),`
export const SOLVE = `  solve: (args, memory) => {
    const sides = args[0].split('=')
    return COMMANDS.zeros(['(' + sides[0] + ') - (' + sides[1] + ')', args[1]], memory)
  },`
export const commands = (...entries) => `const COMMANDS = {\n${entries.join('\n')}\n}`

export const commandSteps = [
  {
    id: 'gr-split-args', module: M, title: 'Commas between arguments', minutes: 12,
    objective: 'Split "x^2 - 2, x, 3" into its arguments, without splitting commas inside brackets.',
    why: { title: 'Commands take several inputs', story: 'On a TI-Nspire you type zeros(x^2 - 2, x) or integral(x^2, x, 0, 3). A command needs several inputs, separated by commas. Splitting at every comma would break f(1, 2), 3 in the wrong places, so count brackets as you go: only a comma outside every bracket separates arguments.' },
    math: [
      'Walk along the text keeping a **depth**: +1 at each "(", −1 at each ")". A comma at depth 0 is a separator; a comma deeper inside belongs to an inner call.',
      'This is the bracket-matching idea from the parser, in its simplest form. It is also how the lab finds where a function ends in your files: by counting braces.',
    ],
    predict: { question: 'Split "f(1, 2), 3" by hand. How many arguments?', answer: 'Two: "f(1, 2)" and "3". The first comma is at depth 1, inside f( ).' },
    recall: [{"q":"How does the painter's algorithm decide which face shows?","a":"It paints all faces from farthest to nearest, so nearer ones cover farther ones."},{"q":"What does the cross product of two edges of a face give?","a":"An arrow at right angles to the face: its normal."},{"q":"From module 11: how is an equation such as x² + y² = 9 turned into something marching squares can draw?","a":"It becomes F(x, y) = left − right, which is zero exactly on the curve."},{"q":"From module 6: what does roots() do to make sure it returns roots, not asymptotes?","a":"Keeps only points where |f| is tiny after bisection."}],
    project: {"title":"commands.js","text":"Commands like zeros and integral are the calculator's own language, so they live in **commands.js**. Each command uses tools from calculus.js, symbolic.js and calculator.js."},
    code: [{ append: `function splitArgs(text) {
  const args = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i = i + 1) {
    if (text[i] === '(') depth = depth + 1
    if (text[i] === ')') depth = depth - 1
    if (text[i] === ',' && depth === 0) {
      args.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  args.push(text.slice(start).trim())
  return args
}` }],
    explain: [
      { code: 'function splitArgs(text) {', meaning: 'Split "x^2, x, 3" at the commas, but not at commas inside brackets such as max(a, b).' },
      { code: 'const args = []', meaning: 'The pieces found so far.' },
      { code: 'let depth = 0', meaning: 'How many brackets are open right now.' },
      { code: 'let start = 0', meaning: 'Where the current piece began.' },
      { code: 'for (let i = 0; i < text.length; i = i + 1) {', meaning: 'Read the text one character at a time.' },
      { code: '    if (text[i] === \'(\') depth = depth + 1', meaning: 'Going into a bracket.' },
      { code: 'if (text[i] === \')\') depth = depth - 1', meaning: 'A closing bracket: one fewer open.' },
      { code: '    if (text[i] === \',\' && depth === 0) {', meaning: 'A comma outside every bracket ends an argument.' },
      { code: '      args.push(text.slice(start, i).trim())', meaning: 'Keep the text since the last separator, without spaces at either end.' },
      { code: 'start = i + 1', meaning: 'The next piece begins after the comma.' },
      { code: '  args.push(text.slice(start).trim())', meaning: 'Whatever follows the last comma is the final argument.' },
      { code: 'return args', meaning: 'The pieces, trimmed of spaces.' },
    ],
    trace: { title: 'splitArgs("f(1,2), 3")', columns: ['i', 'char', 'depth after', 'action'], rows: [['1', '(', '1', ''], ['3', ',', '1', 'inside: skip'], ['5', ')', '0', ''], ['6', ',', '0', 'push "f(1,2)"'], ['end', '', '0', 'push "3"']] },
    tryIt: ['splitArgs("x^2 - 2, x")', 'splitArgs("f(1, 2), 3")', 'splitArgs("sin(x)")'],
    checks: [
      { call: 'splitArgs("x^2 - 2, x")', expect: ['x^2 - 2', 'x'], message: 'Two arguments, with the spaces trimmed.' },
      { call: 'splitArgs("f(1,2), 3")', expect: ['f(1,2)', '3'], message: 'A comma inside brackets does not split.' },
      { call: 'splitArgs("x^2, x, 0, 3").length', expect: 4, message: 'Four arguments.' },
    ],
    quiz: [
      { q: 'What does splitArgs return for "a"?', options: ['["a"]', '[]', '"a"', '["", "a"]'], answer: 0, why: 'No separators: one argument, the whole text.' },
    ],
  },
  {
    id: 'gr-read-command', module: M, title: 'Recognising a command', minutes: 12,
    objective: 'Keep a table of commands, and recognise a line like nDeriv(x^2, x, 3) as one of them.',
    why: { title: 'A table, again', story: 'CONSTANTS, FUNCTIONS, DERIVATIVES: whenever the calculator needs to look something up by name, a table does it. Commands are the same. The first one is nDeriv, the Nspire\'s numeric derivative, which is just your derivative function with the expression read from text.' },
    math: [
      'A command line looks like **name(arguments)**: the name must be in the COMMANDS table, and the line must end with the closing bracket.',
      'Each entry is a function taking the argument texts and the calculator\'s memory. nDeriv(expr, x, a) turns expr into a function of x with makeFunction, works out a, and returns the slope there.',
      'sin(x) is not a command (sin is not in the table), so it is left for the ordinary calculator, as before.',
    ],
    predict: { question: 'Which of these does readCommand recognise: nDeriv(x^2, x, 3), sin(x), (1+2)*3?', answer: 'Only the first. sin is not a command, and (1+2)*3 has no name before its bracket.' },
    code: [{ append: `${commands(N_DERIV)}

function readCommand(line) {
  const text = line.trim()
  const open = text.indexOf('(')
  const name = text.slice(0, open)
  if (open < 1 || !(name in COMMANDS) || !text.endsWith(')')) return null
  return { name: name, args: splitArgs(text.slice(open + 1, -1)) }
}` }],
    explain: [
      { code: 'const COMMANDS = {', meaning: 'A table of commands, name to function, like FUNCTIONS. Each gets its arguments as text, plus the memory.' },
      { code: N_DERIV.trim(), meaning: 'Text in, number out: makeFunction reads the expression (memory makes your own definitions available), calculate reads the point, and derivative from Module 6 does the work.' },
      { code: 'function readCommand(line) {', meaning: 'Is this line a command such as nDeriv(x^2, x, 3)? If so, return its name and arguments; if not, null.' },
      { code: 'const text = line.trim()', meaning: 'Ignore spaces round the line.' },
      { code: 'const open = text.indexOf(\'(\')', meaning: 'Where the first bracket is.' },
      { code: 'const name = text.slice(0, open)', meaning: 'Everything before it is the would-be command name.' },
      { code: '  if (open < 1 || !(name in COMMANDS) || !text.endsWith(\')\')) return null', meaning: 'Not a command: no name before the first bracket, a name that is not in the table, or text after the last bracket. null means "not mine".' },
      { code: '  return { name: name, args: splitArgs(text.slice(open + 1, -1)) }', meaning: 'Everything between the first ( and the final ), split into arguments.' },
    ],
    tryIt: ['readCommand("nDeriv(x^2, x, 3)")', 'readCommand("sin(x)")', 'COMMANDS.nDeriv(["x^2", "x", "3"], {})'],
    checks: [
      { call: 'readCommand("nDeriv(x^2, x, 3)")', expect: { name: 'nDeriv', args: ['x^2', 'x', '3'] }, message: 'nDeriv(x^2, x, 3) is the command nDeriv with three arguments.' },
      { call: 'readCommand("sin(x)")', expect: null, message: 'sin is not a command: return null.' },
      { call: 'readCommand("(1+2)*3")', expect: null, message: 'No name before the bracket: not a command.' },
      { call: 'COMMANDS.nDeriv(["x^2", "x", "3"], {})', expect: 6, tolerance: 1e-8, message: 'nDeriv of x² at 3 is 6.' },
      { call: 'COMMANDS.nDeriv(["f(x)", "x", "pi"], { f: Math.sin })', expect: -1, tolerance: 1e-8, message: 'Pass the memory to makeFunction, and work out the point with calculate.' },
    ],
    quiz: [
      { q: 'Why does each command receive memory?', options: ['So expressions can use names and functions defined with :=', 'To store the answer', 'For speed', 'It does not need it'], answer: 0, why: 'f(x):=x^2 followed by nDeriv(f(x), x, 3) must find f.' },
    ],
  },
  {
    id: 'gr-run-commands', module: M, title: 'Commands on the Calculator page', minutes: 10,
    objective: 'Teach run to try a command first, so the Calculator page understands nDeriv.',
    why: { title: 'Plugging it in', story: 'The Calculator page sends every line you type to run. One check at the top, "is this a command?", and every command in the table works there. Open the Calculator tab after this step and type nDeriv(x^3, x, 2).' },
    math: [
      'run now tries readCommand first. If it finds a command, it runs it; otherwise everything works exactly as before.',
      'A command can return a list (zeros will) or text (d will), not only a number. Only numbers are kept as ans, so ans/2 still makes sense afterwards.',
    ],
    predict: { question: 'After this step, what does run("nDeriv(x^3, x, 2)", {}) give? And run("2+3", {})?', answer: '12, the slope of x³ at 2. And 5, as always.' },
    project: {"title":"Two files that import each other","text":"run (in calculator.js) now uses readCommand and COMMANDS from commands.js, and commands.js uses calculate and makeFunction from calculator.js. Files that import each other are allowed in JavaScript: functions are ready before any code runs, so the calls work. But it is a warning sign: the two files are tangled. A cleaner design puts run itself in commands.js, the top of the stack, so lower files never look up. Keep the circle for now, and notice it."},
    code: [{ replace: 'run', code: `function run(line, memory) {
  const command = readCommand(line)
  if (command) {
    const value = COMMANDS[command.name](command.args, memory)
    if (typeof value === 'number') memory.ans = value
    return value
  }
${RUN_TAIL}` }],
    explain: [
      { code: '  const command = readCommand(line)', meaning: 'Is this line a command? null if not.' },
      { code: 'if (command) {', meaning: 'It is a command: run it instead of calculating.' },
      { code: '    const value = COMMANDS[command.name](command.args, memory)', meaning: 'Look the command up by name and call it with its arguments and the memory.' },
      { code: "    if (typeof value === 'number') memory.ans = value", meaning: 'Keep numbers as ans; lists and formulas are shown but not kept.' },
      { code: 'return value', meaning: 'Show whatever the command gave: a number, a list or a formula.' },
    ],
    tryIt: ['run("nDeriv(x^3, x, 2)", {})', 'run("2+3", {})', '(() => { const m = {}; run("f(x):=x^2", m); return run("nDeriv(f(x), x, 5)", m) })()'],
    checks: [
      { call: 'run("nDeriv(x^3, x, 2)", {})', expect: 12, tolerance: 1e-8, message: 'run should recognise and run the command nDeriv.' },
      { call: '(() => { const m = {}; run("nDeriv(x^2, x, 4)", m); return run("ans/2", m) })()', expect: 4, tolerance: 1e-8, message: 'A number from a command becomes ans.' },
      { call: '(() => { const m = {}; run("f(x):=x^2-3x", m); return run("f(5)", m) })()', expect: 10, message: 'Everything else still works as before.' },
    ],
    quiz: [
      { q: 'Why check for a command before splitting on :=?', options: ['So a command line is never mistaken for an ordinary calculation', 'It is faster', 'Order does not matter', 'Commands cannot contain :='], answer: 0, why: 'calculate would stop at the first comma.' },
    ],
  },
  {
    id: 'gr-cmd-zeros', module: M, title: 'zeros and integral', minutes: 12,
    objective: 'Add commands for the roots of an expression and for the area under it.',
    why: { title: 'Two modules, two lines', story: 'Module 6 built roots; Module 7 built simpson. Each becomes a calculator command with one line: read the text into a function, then call the tool. That is the pay-off of building in small, reusable pieces.' },
    math: [
      'zeros(expr, x) finds every root in the standard window, x from −10 to 10, the same window the Graphs page starts with.',
      'integral(expr, x, a, b) estimates $\\int_a^b$ with Simpson\'s rule and 1000 strips: far more accurate than a calculator\'s screen can show.',
    ],
    predict: { question: 'What should zeros(x^2 - 2, x) and integral(x^2, x, 0, 3) give?', answer: 'The list −1.414…, 1.414… (±√2). And 9.' },
    code: [{ replace: 'COMMANDS', code: commands(N_DERIV, ZEROS) }],
    explain: [
      { code: "  zeros: (args, memory) => roots(makeFunction(args[0], args[1], memory), { xmin: -10, xmax: 10, width: 640 }),", meaning: 'Every root between −10 and 10, scanning one interval per pixel as on the Graphs page.' },
      { code: '  integral: (args, memory) => simpson(makeFunction(args[0], args[1], memory), calculate(args[2], memory), calculate(args[3], memory), 1000),', meaning: 'The limits are expressions too, so integral(sin(x), x, 0, pi) works.' },
    ],
    tryIt: ['run("zeros(x^2 - 2, x)", {})', 'run("integral(x^2, x, 0, 3)", {})', 'run("integral(sin(x), x, 0, pi)", {})', 'run("zeros(x^3 - 6x^2 + 11x - 6, x)", {})'],
    checks: [
      { call: 'run("zeros(x^2 - 2, x)", {})', expect: [-Math.SQRT2, Math.SQRT2], tolerance: 1e-9, message: 'zeros(x^2 - 2, x) is the list −√2, √2.' },
      { call: 'run("integral(x^2, x, 0, 3)", {})', expect: 9, tolerance: 1e-9, message: 'integral(x^2, x, 0, 3) is 9.' },
      { call: 'run("integral(sin(x), x, 0, pi)", {})', expect: 2, tolerance: 1e-9, message: 'The limits are expressions: 0 to π under sin gives 2.' },
    ],
    quiz: [
      { q: 'zeros(x^2 + 1, x) gives an empty list. Why?', options: ['x² + 1 is never 0 for real x', 'The window is too small', 'A bug', 'It needs more strips'], answer: 0, why: 'x² + 1 ≥ 1 everywhere.' },
    ],
  },
  {
    id: 'gr-cmd-d', module: M, title: 'd: exact derivatives on the Calculator page', minutes: 10,
    objective: 'Add the CAS command d(expr, x), which answers with a formula.',
    why: { title: 'A computer algebra system', story: 'Calculators like the TI-Nspire CAS answer d(x^3, x) with the formula 3·x². Yours can too: derive from Module 10 already does it. The answer is text, and the Calculator page shows it as it is.' },
    math: [
      'd(expr, x) returns derive(expr, x): the simplified derivative as text.',
      'It cannot use your own definitions the way nDeriv can: diff only knows the built-in functions. That is a real limit of our small CAS. A full one would substitute definitions into the tree first.',
    ],
    predict: { question: 'What will d(x^2 + 5x - 7, x) print?', answer: '((2 * x) + 5).' },
    code: [{ replace: 'COMMANDS', code: commands(N_DERIV, ZEROS, D) }],
    explain: [
      { code: D.trim(), meaning: 'The whole pipeline from Module 10, behind a command name.' },
    ],
    tryIt: ['run("d(x^2 + 5x - 7, x)", {})', 'run("d(sin(x^2), x)", {})', 'run("d(x e^x, x)", {})'],
    checks: [
      { call: 'run("d(x^2 + 5x - 7, x)", {})', expect: '((2 * x) + 5)', message: 'd(x^2 + 5x - 7, x) should print ((2 * x) + 5).' },
      { call: 'run("d(sin(x^2), x)", {})', expect: '(cos(x ^ 2) * (2 * x))', message: 'The chain rule through the command.' },
    ],
    quiz: [
      { q: 'Why can nDeriv(f(x), x, 2) use your f but d(f(x), x) cannot?', options: ['nDeriv evaluates f numerically; d needs f\'s formula as a tree, which memory does not keep', 'd is slower', 'nDeriv is exact', 'They both can'], answer: 0, why: 'memory stores f as a JavaScript function, not as a tree.' },
    ],
  },
  {
    id: 'gr-cmd-solve', module: M, title: 'solve: equations, finally', minutes: 10,
    objective: 'Add solve(left = right, x), built from zeros, and finish the calculator.',
    why: { title: 'Where we started', story: 'The very first thing people want from a calculator after arithmetic is to solve equations. solve(x^2 = 2, x), solve(e^x = 3 - x, x), solve(cos(x) = x, x): rearrange to (left) − (right) = 0 and find the zeros, the trick from Modules 6 and 11. Your calculator is complete: everything it does, you wrote and understand.' },
    math: [
      'left = right is the same as (left) − (right) = 0, so solve passes that difference to zeros. The brackets keep the sides whole, as in makeEquation.',
      'Like any numerical solver, it finds real solutions in the window. x² = −1 gets none, and solutions beyond ±10 are missed: zoom out, or substitute.',
    ],
    predict: { question: 'What should solve(cos(x) = x, x) give?', answer: 'One solution, about 0.739085 (the Dottie number: press cos repeatedly on a calculator in radians and you get it).' },
    explainBack: {"prompt":"Explain what happens, file by file and function by function, when you type solve(cos(x) = x, x) on the Calculator page.","model":"The Calculator page calls run in calculator.js with the line. run asks readCommand (commands.js) whether it is a command: the text before the first bracket is solve, which is in COMMANDS, so splitArgs breaks the inside at the top-level comma into \"cos(x) = x\" and \"x\". The solve command splits the first argument at = and asks zeros for the roots of (cos(x)) − (x). zeros uses makeFunction (calculator.js), which parses the text once into a tree and returns a function of x, then roots (calculus.js): sign changes across −10 to 10, bisection to pin each one, and a check that f is really near zero. The answer is the list {0.7390851332}."},
    code: [{ replace: 'COMMANDS', code: commands(N_DERIV, ZEROS, D, SOLVE) }],
    explain: [
      { code: 'solve: (args, memory) => {', meaning: 'solve(left = right, x): move everything to one side and find the zeros of left − right.' },
      { code: "    const sides = args[0].split('=')", meaning: 'The equation\'s two sides.' },
      { code: "    return COMMANDS.zeros(['(' + sides[0] + ') - (' + sides[1] + ')', args[1]], memory)", meaning: 'Reuse the zeros command on (left) − (right): a command built from a command.' },
    ],
    tryIt: ['run("solve(x^2 = 2, x)", {})', 'run("solve(cos(x) = x, x)", {})', 'run("solve(e^x = 3 - x, x)", {})', 'run("solve(x^2 = -1, x)", {})'],
    checks: [
      { call: 'run("solve(x^2 = 2, x)", {})', expect: [-Math.SQRT2, Math.SQRT2], tolerance: 1e-9, message: 'solve(x^2 = 2, x) gives ±√2.' },
      { call: 'run("solve(cos(x) = x, x)", {})', expect: [0.7390851332151607], tolerance: 1e-9, message: 'cos(x) = x has one solution, 0.739085…' },
      { call: 'run("solve(x = 2x - 3, x)", {})', expect: [3], tolerance: 1e-9, message: 'Keep the brackets: (x) − (2x − 3) = 0 at x = 3.' },
    ],
    quiz: [
      { q: 'solve(x^2 = 400, x) returns an empty list. Why?', options: ['The solutions ±20 lie outside the window −10 to 10', 'x² = 400 has no solutions', 'A parsing error', 'Too few strips'], answer: 0, why: 'zeros only scans the standard window.' },
    ],
  },
]
