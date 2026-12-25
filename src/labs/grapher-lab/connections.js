// How the steps connect, shown on each step under "How this connects".
// - Code links are worked out from the reference project: the earlier steps whose functions a step
//   calls ("Builds on"), and the later modules that call the functions it defines ("Used again in").
// - IDEAS are written by hand: the same idea met in two places, often in two subjects (logic and
//   sets, counting and probability, graphs and matrices, recurrences and differential equations).
//   Each one shows on both of its steps, with a link to the other.
import { STEPS } from './curriculum.js'
import { namesIn, topNames } from './modules.js'

export const IDEAS = [
  { a: 'gr-parse-products', b: 'gr-lg-levels', idea: 'One parser function per precedence level: × binds tighter than +, just as and binds tighter than or. The logic parser is the calculator\'s parser with new operators.' },
  { a: 'gr-trees', b: 'gr-in-trees', idea: 'A parsed expression is a tree, and facts about every tree (leaves = operators + 1) are proved by structural induction: the same recursion that evaluates the tree proves things about it.' },
  { a: 'gr-evaluate', b: 'gr-lg-eval', idea: 'Evaluating a tree by recursion: numbers and operators for the calculator, true/false and connectives for logic. Same shape of code, different values.' },
  { a: 'gr-lg-rows', b: 'gr-st-power', idea: 'A truth table with n letters has 2ⁿ rows, and a set of n elements has 2ⁿ subsets: each row is the subset of letters that are true.' },
  { a: 'gr-lg-rows', b: 'gr-ct-product', idea: 'Why 2ⁿ rows: the product rule, with n independent choices of true or false.' },
  { a: 'gr-lg-kind', b: 'gr-st-subset', idea: 'De Morgan twice: not (p and q) ≡ not p or not q for statements, and the complement of A ∩ B is (complement A) ∪ (complement B) for sets. and is ∩, or is ∪, not is the complement.' },
  { a: 'gr-st-classes', b: 'gr-gt-components', idea: '"Can reach" is an equivalence relation on a graph\'s nodes, and its equivalence classes are the connected components.' },
  { a: 'gr-st-pairs', b: 'gr-gt-graph', idea: 'An undirected graph is a symmetric relation: its edges are the related pairs.' },
  { a: 'gr-ct-pascal', b: 'gr-pr-binomial', idea: 'The binomial distribution is a row of Pascal\'s triangle weighted by pᵏ(1 − p)ⁿ⁻ᵏ: counting chooses which tries succeed.' },
  { a: 'gr-ct-binomial', b: 'gr-cmd-taylor', idea: '(1 + x)ⁿ expanded by counting and by Taylor\'s formula gives the same coefficients, nCr(n, k) = f⁽ᵏ⁾(0)/k!.' },
  { a: 'gr-ct-choose', b: 'gr-pr-chance', idea: 'With equally likely outcomes, probability is counting twice: favourable outcomes over all outcomes.' },
  { a: 'gr-ct-inclusion', b: 'gr-nt-sieve', idea: 'Counting numbers divisible by 2, 3 or 5 is inclusion–exclusion; the sieve crosses the same multiples out one prime at a time.' },
  { a: 'gr-ct-pigeon', b: 'gr-in-strong', idea: 'Two ways to prove something must happen: the pigeonhole principle counts boxes, strong induction builds every case from smaller ones.' },
  { a: 'gr-pr-mean', b: 'gr-riemann', idea: 'An expectation Σ x·p(x) is a weighted sum, the discrete cousin of an integral: replace the sum by an integral and p by a density.' },
  { a: 'gr-pr-monte', b: 'gr-ph-noise', idea: 'Simulation with the same seeded noise: Monte Carlo estimates a probability the way the physics noise jiggles a measurement.' },
  { a: 'gr-in-hanoi', b: 'gr-rc-iterate', idea: 'Hanoi\'s M(n) = 2M(n − 1) + 1 is a recurrence; induction proves its answer 2ⁿ − 1, and the recurrences module finds such answers systematically.' },
  { a: 'gr-in-memo', b: 'gr-rc-matrix', idea: 'Fibonacci three ways: slow recursion, memoisation (each answer once) and matrix squaring (about log n multiplications).' },
  { a: 'gr-nt-powmod', b: 'gr-rc-matrix', idea: 'Square-and-multiply works for anything you can multiply associatively: numbers mod n for RSA, matrices for Fibonacci.' },
  { a: 'gr-rc-roots', b: 'gr-characteristic-ode', idea: 'Try rⁿ in a recurrence and eʳˣ in a differential equation: both give a characteristic polynomial, and its roots build every solution.' },
  { a: 'gr-rc-roots', b: 'gr-characteristic', idea: 'A recurrence\'s characteristic polynomial is its companion matrix\'s characteristic polynomial: Fibonacci\'s roots φ and ψ are the eigenvalues of [[1, 1], [1, 0]].' },
  { a: 'gr-rc-series', b: 'gr-geometric', idea: 'A generating function is a power series used as a list: 1/(1 − x) is the geometric series 1 + x + x² + …, the sequence of all 1s.' },
  { a: 'gr-gt-walks', b: 'gr-mat-mul', idea: 'Multiplying adjacency matrices counts walks: row × column sums over every middle node, which is exactly what matrix multiplication does.' },
  { a: 'gr-gt-tree', b: 'gr-in-trees', idea: 'A tree on n nodes has n − 1 edges, proved by induction: remove a leaf and its edge.' },
  { a: 'gr-gt-degree', b: 'gr-ct-product', idea: 'The handshake lemma is double counting: count edge ends by nodes, then by edges, and the totals must agree.' },
  { a: 'gr-gt-euler', b: 'gr-gt-degree', idea: 'Euler\'s bridges rule reads straight off the degrees: each pass through a node uses one edge in and one out.' },
  { a: 'gr-nt-gcd', b: 'gr-x-frac', idea: 'Euclid\'s algorithm and continued fractions are the same division steps: frac finds a fraction from a decimal by running Euclid backwards.' },
]

const ids = new Set(STEPS.map(s => s.id))
const index = Object.fromEntries(STEPS.map((s, i) => [s.id, i]))

/** The hand-written idea links that touch a step, each pointing at the other step. */
export function ideasFor(step) {
  return IDEAS.filter(c => c.a === step.id || c.b === step.id).map(c => ({ to: c.a === step.id ? c.b : c.a, idea: c.idea }))
}

let table = null
/** For every step, by computing once: the names it defines and the names it calls. */
function build() {
  if (table) return table
  const definedAt = new Map(), defines = [], calls = []
  STEPS.forEach((step, i) => {
    const code = step.code.map(op => op.append ?? op.code ?? '').join('\n')
    const own = new Set([...topNames(code), ...step.code.filter(op => op.replace).map(op => op.replace)])
    defines.push(own)
    for (const name of own) if (!definedAt.has(name)) definedAt.set(name, i)
    calls.push(namesIn(code).used)
  })
  const buildsOn = STEPS.map((step, i) => [...calls[i]].filter(n => definedAt.has(n) && definedAt.get(n) < i && !defines[i].has(n)).map(n => ({ name: n, at: definedAt.get(n) })).sort((x, y) => x.at - y.at))
  const usedIn = STEPS.map(() => new Map())
  buildsOn.forEach((links, j) => links.forEach(({ name, at }) => {
    const module = STEPS[j].module
    if (module === STEPS[at].module) return
    const seen = usedIn[at].get(module)
    if (!seen) usedIn[at].set(module, { module, at: j, names: new Set([name]) })
    else seen.names.add(name)
  }))
  table = { buildsOn, usedIn: usedIn.map(m => [...m.values()].map(u => ({ ...u, names: [...u.names] }))) }
  return table
}

/** Code links for step `i`: buildsOn [{ name, at }] (earlier step indexes), usedIn [{ module, at, names }] (first later step per module). */
export const codeLinks = i => ({ buildsOn: build().buildsOn[i], usedIn: build().usedIn[i] })

/** Step ids named in IDEAS that do not exist (for the tests). */
export const unknownIdeaSteps = () => IDEAS.flatMap(c => [c.a, c.b]).filter(id => !ids.has(id))
export { index as stepIndexById }
