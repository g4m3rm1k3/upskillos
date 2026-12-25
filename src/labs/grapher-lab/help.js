// The lab's own help around the learner's engine: what each Calculator command expects, plain-language
// notes on results that are not ordinary numbers, how a Graphs entry is read (y = …, an equation,
// r = …, (x(t), y(t)), y′ = …), and the "Check: `…`" command at the end of a problem's prompt.
// None of this is part of the engine the learner builds; it only explains what that engine says.

/** Every Calculator command, with how to call it and what it does. `inputs` lists allowed counts. */
export const COMMAND_HELP = [
  { name: 'nDeriv', usage: 'nDeriv(expression, variable, point)', inputs: [3], example: 'nDeriv(x^3, x, 2)', does: 'Slope at a point, numerically.' },
  { name: 'd', usage: 'd(expression, variable)', inputs: [2], example: 'd(x^3 sin(x), x)', does: 'Exact derivative, as a formula.' },
  { name: 'zeros', usage: 'zeros(expression, variable)', inputs: [2], example: 'zeros(x^2 - 2, x)', does: 'Every root between −10 and 10.' },
  { name: 'solve', usage: 'solve(left = right, variable)', inputs: [2], example: 'solve(cos(x) = x, x)', does: 'Where the two sides are equal, between −10 and 10.' },
  { name: 'integral', usage: 'integral(expression, variable, from, to)', inputs: [4], example: 'integral(x^2, x, 0, 3)', does: 'Definite integral, by Simpson\'s rule.' },
  { name: 'antiDeriv', usage: 'antiDeriv(expression, variable)', inputs: [2], example: 'antiDeriv(x exp(x^2), x)', does: 'An antiderivative as a formula (no + C).' },
  { name: 'taylor', usage: 'taylor(expression, variable, degree[, about])', inputs: [3, 4], example: 'taylor(sin(x), x, 5)', does: 'Taylor polynomial, about 0 unless you give a point.' },
  { name: 'det', usage: 'det([[a, b], [c, d]])', inputs: null, matrix: true, example: 'det([[2, 1], [1, 3]])', does: 'Determinant of a square matrix.' },
  { name: 'inv', usage: 'inv([[a, b], [c, d]])', inputs: null, matrix: true, example: 'inv([[4, 7], [2, 6]])', does: 'Inverse matrix.' },
  { name: 'eigVl', usage: 'eigVl([[a, b], [c, d]])', inputs: null, matrix: true, example: 'eigVl([[5, 2], [2, 2]])', does: 'Eigenvalues, smallest first.' },
  { name: 'grad', usage: 'grad(f(x, y), x0, y0)', inputs: [3], example: 'grad(x^2 y, 2, 1)', does: 'Gradient vector at a point.' },
  { name: 'nInt2', usage: 'nInt2(f(x, y), xmin, xmax, ymin, ymax)', inputs: [5], example: 'nInt2(x^2 + y, 0, 1, 0, 2)', does: 'Double integral over a rectangle.' },
  { name: 'odeSolve', usage: 'odeSolve(slope in x and y, x0, y0, x1)', inputs: [4], example: 'odeSolve(x + y, 0, 0, 1)', does: 'Solves y′ = slope from y(x0) = y0 and gives y(x1), by RK4.' },
  { name: 'sum', usage: 'sum(expression, variable, from, to)', inputs: [4], example: 'sum(k^2, k, 1, 10)', does: 'Adds the expression for every whole number from one limit to the other.' },
  { name: 'frac', usage: 'frac(expression)', inputs: [1], example: 'frac(1/3 + 1/4)', does: 'The answer as an exact fraction, by continued fractions.' },
  { name: 'base', usage: 'base(number, base)', inputs: [2], example: 'base(255, 16)', does: 'A whole number written in base 2 to 36.' },
  { name: 'croots', usage: 'croots(polynomial, variable, degree)', inputs: [3], example: 'croots(x^3 - 1, x, 3)', does: 'Every root of a polynomial, complex ones included.' },
  { name: 'logic', usage: 'logic(formula)', inputs: [1], example: 'logic(p or not p)', does: 'Tautology, contradiction or contingency, from the truth table. Use not, and, or, -> and <->.' },
  { name: 'gcd', usage: 'gcd(a, b)', inputs: [2], example: 'gcd(84, 36)', does: 'Greatest common divisor, by Euclid\'s algorithm.' },
  { name: 'lcm', usage: 'lcm(a, b)', inputs: [2], example: 'lcm(4, 6)', does: 'Least common multiple.' },
  { name: 'mod', usage: 'mod(a, n)', inputs: [2], example: 'mod(-7, 3)', does: 'The remainder on dividing by n, always from 0 to n − 1.' },
  { name: 'powmod', usage: 'powmod(base, exponent, n)', inputs: [3], example: 'powmod(3, 200, 7)', does: 'baseᵉˣᵖᵒⁿᵉⁿᵗ mod n by repeated squaring, without the giant power.' },
  { name: 'factor', usage: 'factor(n)', inputs: [1], example: 'factor(360)', does: 'The prime factors of a whole number, smallest first.' },
  { name: 'isPrime', usage: 'isPrime(n)', inputs: [1], example: 'isPrime(97)', does: 'Whether a whole number is prime.' },
  { name: 'nCr', usage: 'nCr(n, r)', inputs: [2], example: 'nCr(52, 5)', does: 'Ways to choose r things from n, order not mattering.' },
  { name: 'nPr', usage: 'nPr(n, r)', inputs: [2], example: 'nPr(10, 3)', does: 'Ways to arrange r things chosen from n, in order.' },
]
const BY_NAME = Object.fromEntries(COMMAND_HELP.map(c => [c.name, c]))
const BUILT_IN = /^(a?(sin|cos|tan|sec|csc|cot)h?|arc\w+|sqrt|cbrt|exp|ln|abs|floor|ceil|round|sign|max|min)$/
// Project (JavaScript) names a learner may type on the Calculator page, and the command that does the same job there.
const ALIAS = { eigenvalues: 'eigVl([[a, b], [c, d]])', determinant: 'det([[a, b], [c, d]])', inverse: 'inv([[a, b], [c, d]])', derivative: 'd(expression, variable) or nDeriv(expression, variable, point)', integrate: 'integral(expression, variable, from, to)' }

/** Split at top-level commas, counting (), [] and {} (the engine counts only round brackets). */
export function topLevelArgs(text) {
  const args = []
  let depth = 0, start = 0
  for (let i = 0; i < text.length; i++) {
    if ('([{'.includes(text[i])) depth++
    if (')]}'.includes(text[i])) depth--
    if (text[i] === ',' && depth === 0) { args.push(text.slice(start, i).trim()); start = i + 1 }
  }
  args.push(text.slice(start).trim())
  return args.filter((a, i, all) => a || all.length > 1)
}

/** The command a line calls, if it is one: { help, args }. */
export function commandOf(line) {
  const text = line.trim(), open = text.indexOf('(')
  const help = open > 0 ? BY_NAME[text.slice(0, open).trim()] : null
  if (!help || !text.endsWith(')')) return null
  return { help, args: topLevelArgs(text.slice(open + 1, -1)) }
}

/** Typing a line copied from a prompt: the maths minus sign, ×, ÷ and π become what the parser reads. */
export const normalizeLine = line => line.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/θ/g, 't')

/** A problem with how the command was called, found before running it, or null. */
export function usageProblem(line) {
  const command = commandOf(line)
  if (!command) return null
  const { help, args } = command
  if (help.matrix) {
    const inside = args.join(',')
    if (!/^\[\s*\[/.test(inside)) return `${help.name} takes one matrix, written row by row: ${help.usage}.`
    try { JSON.parse(inside) } catch { return `${help.name} reads its matrix as plain numbers, such as [[2, 1], [1, 3]]: work out entries like sqrt(2) on their own line first, and check every [ has its ].` }
    return null
  }
  if (help.inputs.includes(args.length)) return null
  const want = help.inputs.join(' or ')
  return `${help.name} takes ${want} input${want === '1' ? '' : 's'}, you gave ${args.length}. Write it as ${help.usage}, for example ${help.example}.`
}

/** A teaching note for an error the engine raised, or null. */
export function errorNote(line, error) {
  if (/function "log"/.test(error)) return 'This calculator writes the natural logarithm as ln. For base 10, use the change of base: ln(x)/ln(10).'
  if (/function "(arcsin|arccos|arctan|asin|acos|atan)"/.test(error)) return null
  const command = commandOf(line)
  if (command) return `Usage: ${command.help.usage}, for example ${command.help.example}.`
  if (/I don't know the function/.test(error)) return 'Open "Commands" below the entry line for every command this calculator knows.'
  // A project function typed here (eigenvalues(...), integrate(...)) is read as letters multiplied together, so the engine stumbles on its [ or (.
  const name = /^\s*([A-Za-z_]\w{2,})\s*\(/.exec(line)?.[1]
  if (name && !BY_NAME[name] && !BUILT_IN.test(name) && /I don't know the symbol/.test(error)) return `${name} is not a calculator command: this page reads it as letters multiplied together.${ALIAS[name] ? ` The calculator's command is ${ALIAS[name]}.` : ''} JavaScript functions from your project run in a problem's "Run on my project" check, not here. Open "Commands" below the entry line for every command this calculator knows.`
  return null
}

/** A plain-language note for a result that is not an ordinary number, or null. */
export function valueNote(line, value) {
  if (value === null || (typeof value === 'number' && Number.isNaN(value))) return 'Undefined: no real number fits. Common causes: the square root of a negative number, ln of 0 or a negative number, 0/0, or ∞ − ∞.'
  if (typeof value !== 'number') return null
  if (value === -Infinity && /\b(ln|log)\s*\(/.test(line)) return 'ln 0 has no value: as x shrinks toward 0, ln(x) falls without bound (ln(0.001) ≈ −6.9, ln(0.000001) ≈ −13.8), so the engine reports −∞. On a graph of ln(x) the y-axis is a vertical asymptote.'
  if (!Number.isFinite(value)) return 'Not a number you can reach: dividing a nonzero number by 0 has no value. On a graph this is a vertical asymptote.'
  if (Math.abs(value) > 1e15 && /tan|sec|\//.test(line)) return 'A huge value where the true answer is undefined: π/2 is stored rounded, so tan is evaluated a hair away from its asymptote, where it is enormous.'
  return null
}

const COMPARISON = /(<=|>=|≤|≥|<|>)/
const OP = { '≤': '<=', '≥': '>=' }

/** "a < x <= b" as comparisons of (left) − (right) with 0: [{ expr, op }], or null if it is not one. */
export function readConditions(text) {
  const parts = text.split(COMPARISON).map(s => s.trim())
  if (parts.length < 3 || parts.length % 2 === 0 || parts.some(p => !p)) return null
  const out = []
  for (let i = 1; i < parts.length; i += 2) out.push({ expr: `(${parts[i - 1]}) - (${parts[i + 1]})`, op: OP[parts[i]] || parts[i] })
  return out
}

/** A t-range written after a curve: "r = cos(t/2), 0, 4pi" or "(cos(t), sin(t)), 0, pi". */
function withRange(entry, extra) {
  if (!extra.length) return { ...entry, t0: '0', t1: '2pi' }
  if (extra.length !== 2 || extra.some(e => !e)) return { kind: 'error', error: 'Give the t-range as two numbers after the curve, for example r = cos(t/2), 0, 4pi.' }
  return { ...entry, t0: extra[0], t1: extra[1] }
}

/**
 * How a Graphs entry is read. kind: function | implicit | inequality | polar | parametric | slopefield
 * | empty | error. A trailing {condition}, such as x^2 {x < 0}, keeps only the part where it holds, so
 * a piecewise function is drawn as one row per piece.
 */
export function readGraphEntry(text) {
  let t = normalizeLine(text).trim()
  if (!t) return { kind: 'empty' }
  let domain = null
  const braces = /\{([^{}]*)\}\s*$/.exec(t)
  if (braces) {
    domain = readConditions(braces[1])
    if (!domain) return { kind: 'error', error: 'Write the condition as a comparison, such as {x < 2} or {-1 <= x <= 3}.' }
    t = t.slice(0, braces.index).trim()
  }
  const entry = readCurve(t)
  return domain && entry.kind !== 'error' && entry.kind !== 'empty' ? { ...entry, domain } : entry
}

function readCurve(t) {
  if (!t) return { kind: 'error', error: 'Type something to graph before the condition.' }
  let m
  if ((m = /^y\s*(?:'|′)\s*=(.+)$/.exec(t))) return { kind: 'slopefield', expr: m[1].trim() }
  if ((m = /^r\s*=(.+)$/.exec(t))) {
    const [expr, ...extra] = topLevelArgs(m[1].trim())
    return withRange({ kind: 'polar', expr }, extra)
  }
  if (t.startsWith('(')) {
    const [first, ...extra] = topLevelArgs(t)
    const parts = first.endsWith(')') ? topLevelArgs(first.slice(1, -1)) : []
    if (parts.length === 2 && parts.every(Boolean)) return withRange({ kind: 'parametric', x: parts[0], y: parts[1] }, extra)
  }
  if (COMPARISON.test(t)) {
    const conditions = readConditions(t)
    if (!conditions || conditions.length !== 1) return { kind: 'error', error: 'Use one comparison, as in y < x^2 or x^2 + y^2 <= 9.' }
    return { kind: 'inequality', ...conditions[0] }
  }
  const sides = t.split('=')
  if (sides.length === 2) {
    const [left, right] = sides.map(s => s.trim())
    if (left === 'y' && !/\by\b/.test(right)) return { kind: 'function', expr: right }
    if (/^[a-z]\w*\(x\)$/i.test(left) && !/\by\b/.test(right)) return { kind: 'function', expr: right }
    return { kind: 'implicit', expr: `(${left}) - (${right})` }
  }
  if (sides.length > 2) return { kind: 'error', error: 'Use one = sign, as in x^2 + y^2 = 9.' }
  return { kind: 'function', expr: t }
}

/** Numbers defined on the Calculator page as `name := number`, which the Graphs page offers as sliders. */
export function sliderLines(lines) {
  const out = []
  lines.forEach((line, index) => {
    const m = /^\s*([A-Za-z]\w*)\s*:=\s*(-?\d+(?:\.\d+)?)\s*$/.exec(line)
    if (m && !['x', 'y', 't', 'e', 'pi'].includes(m[1])) out.push({ index, name: m[1], value: Number(m[2]) })
  })
  // The last definition of a name wins, as it does when the lines run.
  return out.filter((s, i) => !out.slice(i + 1).some(o => o.name === s.name))
}

/**
 * The "Check: `call`" at the end of a problem prompt, split off so it can be shown after an attempt.
 * Returns { text, label, call, calculator } or { text } when there is none.
 */
export function splitCheck(prompt) {
  const m = /(Check[^.`]*?):\s*`([^`]+)`\.?/.exec(prompt)
  if (!m) return { text: prompt }
  return { text: `${prompt.slice(0, m.index).trim()} ${prompt.slice(m.index + m[0].length).trim()}`.trim(), label: m[1].replace(/ on the Calculator page$/, ''), call: m[2], calculator: /Calculator page/.test(m[1]) }
}
