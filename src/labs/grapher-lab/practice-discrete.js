// Review generators for discrete maths (Modules 38–45). Same contract as practice.js: make(r) builds a
// fresh question with a hint and a worked solution, working the answer out its own way; verify
// recomputes it with the reference engine's discrete functions (tests only).
import { MODULES } from './curriculum.js'
import { fmt, gcd, poly } from './practice-core.js'

const t = String.raw
const mod = name => { if (!MODULES.includes(name)) throw new Error(`No module "${name}"`); return name }

const OPS = { and: (a, b) => a && b, or: (a, b) => a || b, '->': (a, b) => !a || b, '<->': (a, b) => a === b }
const SYMBOL = { and: '∧', or: '∨', '->': '→', '<->': '↔' }
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)

/** Shortest distances between all pairs (Floyd–Warshall), as an independent check on Dijkstra. */
function allPairs(nodes, edges) {
  const d = Object.fromEntries(nodes.map(u => [u, Object.fromEntries(nodes.map(v => [v, u === v ? 0 : Infinity]))]))
  for (const [a, b, w] of edges) { d[a][b] = Math.min(d[a][b], w); d[b][a] = Math.min(d[b][a], w) }
  for (const k of nodes) for (const i of nodes) for (const j of nodes) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j])
  return d
}

export const DISCRETE_GENERATORS = [
  { id: 'g-d-truth', module: mod('Logic: truth tables and valid arguments'), title: 'Counting true rows',
    make(r) {
      const [o1, o2] = [r.pick(Object.keys(OPS)), r.pick(Object.keys(OPS))]
      const [n1, n2] = [r.pick([false, true]), r.pick([false, true])]
      const text = `(${n1 ? 'not p' : 'p'} ${o1} q) ${o2} ${n2 ? 'not r' : 'r'}`
      const shown = `(${n1 ? '¬p' : 'p'} ${SYMBOL[o1]} q) ${SYMBOL[o2]} ${n2 ? '¬r' : 'r'}`
      const rows = []
      for (const p of [false, true]) for (const q of [false, true]) for (const rr of [false, true]) {
        const left = OPS[o1](n1 ? !p : p, q)
        rows.push({ p, q, r: rr, left, value: OPS[o2](left, n2 ? !rr : rr) })
      }
      const count = rows.filter(x => x.value).length
      const T = b => (b ? 'T' : 'F')
      return { prompt: t`In how many of the 8 rows of its truth table is ${shown} true?`, answer: count, data: [text],
        hint: t`Work out the bracket first in each row, then combine it with ${n2 ? '¬r' : 'r'}.`,
        solution: t`Rows (p, q, r) where it is true: ${rows.filter(x => x.value).map(x => T(x.p) + T(x.q) + T(x.r)).join(', ') || 'none'}. That is **${count}** of 8.` }
    },
    verify: ([text], E) => E.truthTable(text).rows.filter(x => x.value).length },

  { id: 'g-d-union', module: mod('Sets, relations and functions'), title: 'Size of a union',
    make(r) {
      const a = r.int(2, 5), b = r.int(3, 7, [a]), N = r.int(20, 60)
      const A = Math.floor(N / a), B = Math.floor(N / b), l = a * b / gcd(a, b), both = Math.floor(N / l)
      return { prompt: t`A is the multiples of ${a} from 1 to ${N}, and B the multiples of ${b}. How many elements has A ∪ B?`, answer: A + B - both, data: [a, b, N],
        hint: t`|A ∪ B| = |A| + |B| − |A ∩ B|, and A ∩ B is the multiples of lcm(${a}, ${b}) = ${l}.`,
        solution: t`|A| = ⌊${N}/${a}⌋ = ${A}, |B| = ⌊${N}/${b}⌋ = ${B}, |A ∩ B| = ⌊${N}/${l}⌋ = ${both}. So ${A} + ${B} − ${both} = **${A + B - both}**.` }
    },
    verify: ([a, b, N], E) => E.union(range(1, N).filter(x => x % a === 0), range(1, N).filter(x => x % b === 0)).length },

  { id: 'g-d-inverse', module: mod('Number theory and cryptography'), title: 'Inverse modulo a prime',
    make(r) {
      const n = r.pick([11, 13, 17, 19, 23, 29, 31]), a = r.int(2, n - 1)
      const x = range(1, n - 1).find(k => (a * k) % n === 1)
      return { prompt: t`Find the inverse of ${a} modulo ${n}: the x in 1 to ${n - 1} with ${a}x ≡ 1 (mod ${n}).`, answer: x, data: [a, n],
        hint: t`Run Euclid's algorithm on ${n} and ${a} and work backwards, or try multiples of ${a} until one is 1 more than a multiple of ${n}.`,
        solution: t`${a} × ${x} = ${a * x} = ${Math.floor(a * x / n)} × ${n} + 1, so x = **${x}**.` }
    },
    verify: ([a, n], E) => E.modInverse(a, n) },

  { id: 'g-d-powmod', module: mod('Number theory and cryptography'), title: 'A huge power, mod a prime',
    make(r) {
      const p = r.pick([5, 7, 11, 13]), b = r.int(2, p - 1), e = r.int(50, 400)
      const k = e % (p - 1)
      let v = 1
      for (let i = 0; i < k; i++) v = (v * b) % p
      return { prompt: t`What is $${b}^{${e}} \bmod ${p}$?`, answer: v, data: [b, e, p],
        hint: t`${p} is prime, so Fermat gives $${b}^{${p - 1}} \equiv 1 \pmod{${p}}$. Reduce the exponent mod ${p - 1}.`,
        solution: t`${e} = ${Math.floor(e / (p - 1))} × ${p - 1} + ${k}, so $${b}^{${e}} \equiv ${b}^{${k}} \pmod{${p}}$, which leaves **${v}**.` }
    },
    verify: ([b, e, p], E) => E.powMod(b, e, p) },

  { id: 'g-d-hanoi', module: mod('Induction and recursion'), title: 'Tower of Hanoi',
    make(r) {
      const n = r.int(3, 10)
      return { prompt: t`How many moves does the Tower of Hanoi need with ${n} discs?`, answer: 2 ** n - 1, data: [n],
        hint: t`M(n) = 2M(n − 1) + 1 with M(1) = 1. Look at 1, 3, 7, 15, …`,
        solution: t`By induction M(n) = $2^n - 1$, so M(${n}) = ${2 ** n} − 1 = **${2 ** n - 1}**.` }
    },
    verify: ([n], E) => E.hanoi(n, 'A', 'C', 'B').length },

  { id: 'g-d-choose', module: mod('Counting'), title: 'Choosing a team',
    make(r) {
      const n = r.int(6, 15), k = r.int(2, 5)
      let c = 1
      for (let i = 0; i < k; i++) c = c * (n - i) / (i + 1)
      return { prompt: t`How many ways are there to choose ${k} people from ${n}, order not mattering?`, answer: c, data: [n, k],
        hint: t`Arrange ${k} of the ${n} in order, then divide by the ${k}! orders of each team.`,
        solution: t`$\binom{${n}}{${k}} = \dfrac{${range(n - k + 1, n).reverse().join(' \\cdot ')}}{${k}!}$ = **${c}**.` }
    },
    verify: ([n, k], E) => E.nCr(n, k) },

  { id: 'g-d-sieve', module: mod('Counting'), title: 'Inclusion–exclusion',
    make(r) {
      const [a, b] = r.pick([[2, 3], [2, 5], [3, 5], [2, 7], [3, 7], [5, 7]]), N = r.int(50, 300)
      const A = Math.floor(N / a), B = Math.floor(N / b), AB = Math.floor(N / (a * b))
      return { prompt: t`How many of the numbers 1 to ${N} are divisible by ${a} or ${b}?`, answer: A + B - AB, data: [N, a, b],
        hint: t`Count multiples of ${a}, add multiples of ${b}, subtract those counted twice (multiples of ${a * b}).`,
        solution: t`⌊${N}/${a}⌋ + ⌊${N}/${b}⌋ − ⌊${N}/${a * b}⌋ = ${A} + ${B} − ${AB} = **${A + B - AB}**.` }
    },
    verify: ([N, a, b], E) => E.divisibleByAny(N, [a, b]) },

  { id: 'g-d-dice', module: mod('Discrete probability'), title: 'Two dice',
    make(r) {
      const s = r.int(2, 12), ways = 6 - Math.abs(s - 7)
      const pairs = range(1, 6).filter(a => s - a >= 1 && s - a <= 6).map(a => `(${a}, ${s - a})`)
      return { prompt: t`Two fair dice are rolled. What is the probability that the total is ${s}?`, answer: ways / 36, tolerance: 1e-9, data: [s],
        hint: t`There are 36 equally likely ordered pairs. List those that add to ${s}.`,
        solution: t`${pairs.join(', ')}: ${ways} pair${ways === 1 ? '' : 's'}. Probability **${ways}/36**.` }
    },
    verify: ([s], E) => E.chance(E.allChoices([range(1, 6), range(1, 6)]), ([a, b]) => a + b === s) },

  { id: 'g-d-bayes', module: mod('Discrete probability'), title: 'A positive test',
    make(r) {
      const prior = r.pick([0.001, 0.005, 0.01, 0.02, 0.05, 0.1]), sens = r.pick([0.8, 0.9, 0.95, 0.99]), fp = r.pick([0.01, 0.02, 0.05, 0.1])
      const top = sens * prior, all = top + fp * (1 - prior), p = top / all
      return { prompt: t`${fmt(prior * 100)}% of people have a condition. A test catches ${fmt(sens * 100)}% of cases and wrongly flags ${fmt(fp * 100)}% of healthy people. Someone tests positive. What is the probability they have the condition?`, answer: p, tolerance: 1e-4, data: [prior, sens, fp],
        hint: t`Bayes: P(ill | +) = P(+ | ill)P(ill) / P(+), and P(+) = ${fmt(sens)} × ${fmt(prior)} + ${fmt(fp)} × ${fmt(1 - prior)}.`,
        solution: t`Numerator ${fmt(sens)} × ${fmt(prior)} = ${fmt(top)}; P(+) = ${fmt(top)} + ${fmt(fp * (1 - prior))} = ${fmt(all)}. So the answer is ${fmt(top)} / ${fmt(all)} ≈ **${fmt(p)}**.` }
    },
    verify: ([prior, sens, fp], E) => E.bayes(prior, sens, fp) },

  { id: 'g-d-recurrence', module: mod('Recurrences and generating functions'), title: 'A closed form from the roots',
    make(r) {
      const r1 = r.int(2, 4), r2 = r.int(-2, 1, [0, r1]), n = r.int(4, 7)
      const c1 = r1 + r2, c2 = -r1 * r2, a = (r1 ** n - r2 ** n) / (r1 - r2)
      const coef = c => (Math.abs(c) === 1 ? '' : String(Math.abs(c)))
      const rec = `a_n = ${c1 === 0 ? '' : `${c1 < 0 ? '-' : ''}${coef(c1)}a_{n-1} `}${c1 === 0 ? (c2 < 0 ? '-' : '') : c2 < 0 ? '- ' : '+ '}${coef(c2)}a_{n-2}`
      return { prompt: t`$${rec}$ with $a_0 = 0$ and $a_1 = 1$. Find $a_{${n}}$.`, answer: a, data: [c1, c2, n],
        hint: t`The characteristic equation $${poly([1, -c1, -c2], 'r')} = 0$ has whole-number roots ${r1} and ${r2}.`,
        solution: t`$a_n = \dfrac{${r1}^n - (${r2})^n}{${r1} - (${r2})}$ fits $a_0 = 0$, $a_1 = 1$. So $a_{${n}} = \dfrac{${r1 ** n} - (${r2 ** n})}{${r1 - r2}}$ = **${a}**.` }
    },
    verify: ([c1, c2, n], E) => E.linearRecurrence([c1, c2], [0, 1], n + 1)[n] },

  { id: 'g-d-coins', module: mod('Recurrences and generating functions'), title: 'Making change',
    make(r) {
      const coins = r.pick([[1, 2], [1, 2, 5], [1, 3], [1, 5, 10], [2, 3], [1, 2, 3]]), n = r.int(6, 20)
      const ways = [1, ...Array(n).fill(0)]
      for (const c of coins) for (let k = c; k <= n; k++) ways[k] += ways[k - c]
      return { prompt: t`In how many ways can you make ${n} from coins worth ${coins.join(', ')} (any number of each, order not mattering)?`, answer: ways[n], data: [coins, n],
        hint: t`Fix how many of the largest coin you use, then count the ways to make the rest with the smaller ones. (Or multiply the generating functions $1/(1 - x^c)$.)`,
        solution: t`Adding one coin type at a time (ways[k] += ways[k − c]) gives the coefficient of $x^{${n}}$: **${ways[n]}**.` }
    },
    verify: ([coins, n], E) => E.coinWays(coins, n) },

  { id: 'g-d-dijkstra', module: mod('Graphs and trees'), title: 'Shortest route',
    make(r) {
      const shape = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'E'], ['D', 'F'], ['E', 'F']]
      const edges = shape.map(([a, b]) => [a, b, r.int(1, 9)])
      const d = allPairs(['A', 'B', 'C', 'D', 'E', 'F'], edges)
      const text = edges.map(([a, b, w]) => `${a}-${b} ${w}`).join(', ')
      return { prompt: t`Roads: ${text}. What is the shortest distance from A to F?`, answer: d.A.F, data: [text],
        hint: t`Dijkstra: settle A, then repeatedly the nearest unsettled town, relaxing the roads out of it.`,
        solution: t`Settled distances from A: ${['B', 'C', 'D', 'E'].map(v => `${v} ${d.A[v]}`).join(', ')}. Then F = **${d.A.F}**.` }
    },
    verify: ([text], E) => E.dijkstra(E.graphFrom(text), 'A').F },
]
