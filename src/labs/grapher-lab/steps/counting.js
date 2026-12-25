// Module 42: counting. The product rule as code that lists every choice, permutations and
// combinations (with the lists to check the formulas), Pascal's triangle by the addition rule,
// the binomial theorem checked against the Taylor coefficients of Module 17, the pigeonhole
// principle, inclusion–exclusion over a power set, and stars and bars. New file: counting.js.
import { commands } from './commands.js'
import { COMMANDS_40 } from './integers.js'

const t = String.raw
const M = 'Counting'

const COUNT_COMMANDS = `  nCr: (args, memory) => nCr(calculate(args[0], memory), calculate(args[1], memory)),
  nPr: (args, memory) => nPr(calculate(args[0], memory), calculate(args[1], memory)),`

/** Every command once Module 42 is done. */
export const COMMANDS_42 = () => [...COMMANDS_40(), COUNT_COMMANDS]

const SIERPINSKI = `const rows = pascal(32)
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, view.width, view.height)
rows.forEach((row, n) => row.forEach((x, k) => {
  ctx.fillStyle = x % 2 === 1 ? colors.curves[0] : colors.grid
  ctx.fillRect(320 + (k - n / 2) * 18 - 8, 8 + n * 11.5, 16, 10)
}))
ctx.fillStyle = colors.text
ctx.font = '14px sans-serif'
ctx.fillText('32 rows of Pascal\\'s triangle: odd entries coloured', 12, 392)`

export const counting = [
  {
    id: 'gr-ct-product', module: M, title: 'The product rule', minutes: 12,
    objective: 'List every way to make a sequence of independent choices, and count them by multiplying.',
    why: { title: 'Choices multiply', story: 'A meal with 3 starters and 4 mains can be chosen 3·4 = 12 ways: each starter goes with every main. A password of 8 lowercase letters can be chosen 26⁸ ways, about 200 billion. Listing the choices for small cases shows why the rule multiplies; counting with the rule handles cases too big to list.' },
    recall: [
      { q: 'What is |A × B|?', a: '|A|·|B|: each a pairs with each b.' },
      { q: 'How many subsets has a set of n elements?', a: '2ⁿ: each element is in or out.' },
      { q: 'What does [[]].flatMap(p => [1, 2].map(x => [...p, x])) give?', a: '[[1], [2]]: each prefix extended by each choice.' },
    ],
    math: [
      '**Product rule**: if a task is a sequence of k steps with n₁, n₂, …, nₖ choices, regardless of earlier choices, there are n₁·n₂·…·nₖ ways.',
      '**Sum rule**: if a task can be done one way OR another, with no overlap, add the counts.',
      'UK-style plates of 2 letters, 2 digits, 3 letters: 26²·10²·26³ ≈ 1.19·10⁹.',
    ],
    notation: [{ tex: t`|A_1 \times A_2 \times \cdots \times A_k| = |A_1||A_2|\cdots|A_k|`, say: 'The product rule.' }],
    predict: { question: 'How many 3-digit codes use only the digits 1–4?', answer: '4³ = 64.' },
    project: { title: 'counting.js: how many ways', text: 'Counting rules and the lists that check them go in **counting.js**.' },
    code: [{ append: `function allChoices(lists) {
  return lists.reduce((done, list) => done.flatMap(prefix => list.map(x => [...prefix, x])), [[]])
}` }],
    explain: [
      { code: 'function allChoices(lists) {', meaning: 'Every way to pick one item from each list in turn.' },
      { code: '  return lists.reduce((done, list) => done.flatMap(prefix => list.map(x => [...prefix, x])), [[]])', meaning: 'Start with one empty choice; for each list, extend every choice so far by every item. Each list multiplies the count by its length.' },
    ],
    tryIt: ['allChoices([["soup", "salad"], ["fish", "pasta", "pie"]])', 'allChoices([[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]]).length', '26 ** 2 * 10 ** 2 * 26 ** 3'],
    checks: [
      { call: 'allChoices([["a", "b"], [1, 2, 3]])', expect: [['a', 1], ['a', 2], ['a', 3], ['b', 1], ['b', 2], ['b', 3]], message: 'Each first choice with each second.' },
      { call: 'allChoices([[0, 1], [0, 1], [0, 1], [0, 1]]).length', expect: 16, message: 'Four yes/no choices: 2⁴.' },
      { call: 'allChoices([])', expect: [[]], message: 'No choices to make: exactly one way (do nothing).' },
    ],
    quiz: [
      { q: 'How many outfits from 5 shirts, 3 trousers and 2 pairs of shoes?', options: ['30', '10', '15', '60'], answer: 0, why: '5·3·2.' },
      { q: 'A PIN of 4 digits, or of 6 digits. How many PINs in all?', options: ['10⁴ + 10⁶ (sum rule)', '10⁴·10⁶', '10¹⁰', '10⁵'], answer: 0, why: 'One kind or the other: add.' },
    ],
  },
  {
    id: 'gr-ct-perm', module: M, title: 'Permutations: order matters', minutes: 14,
    objective: 'Count and list the ways to arrange r of n different things in order.',
    why: { title: 'Gold, silver, bronze', story: 'With 8 runners, gold can go 8 ways, then silver 7, then bronze 6: 336 podiums. Each choice removes one option, so the product rule gives a falling product. Arranging all n things gives n! = n·(n − 1)·…·1.' },
    math: [
      'P(n, r) = n·(n − 1)·…·(n − r + 1) = n!/(n − r)!: r factors, falling from n.',
      'Arrangements of all n: n!. 10! = 3 628 800; 52! has 68 digits, so every shuffle of a deck is almost certainly new.',
      'To list them recursively: pick each item to go first, then arrange the rest.',
    ],
    predict: { question: 'How many ways can 3 books stand on a shelf?', answer: '3! = 6.' },
    code: [{ append: `function nPr(n, r) {
  let total = 1
  for (let k = 0; k < r; k = k + 1) total = total * (n - k)
  return total
}
function arrangements(items) {
  if (items.length === 0) return [[]]
  return items.flatMap((x, i) => arrangements([...items.slice(0, i), ...items.slice(i + 1)]).map(rest => [x, ...rest]))
}` }],
    explain: [
      { code: 'function nPr(n, r) {', meaning: 'The number of ordered arrangements of r out of n.' },
      { code: '  let total = 1', meaning: 'The product so far.' },
      { code: '  for (let k = 0; k < r; k = k + 1) total = total * (n - k)', meaning: 'n choices for the first place, n − 1 for the next, …, r factors.' },
      { code: '  return total', meaning: 'P(n, r).' },
      { code: 'function arrangements(items) {', meaning: 'Every ordering of the items.' },
      { code: '  if (items.length === 0) return [[]]', meaning: 'Nothing to arrange: one empty arrangement.' },
      { code: '  return items.flatMap((x, i) => arrangements([...items.slice(0, i), ...items.slice(i + 1)]).map(rest => [x, ...rest]))', meaning: 'Each item in turn goes first, followed by every arrangement of the others.' },
    ],
    tryIt: ['nPr(8, 3)', 'arrangements(["a", "b", "c"])', 'arrangements([1, 2, 3, 4, 5]).length', 'nPr(52, 52)'],
    checks: [
      { call: 'nPr(8, 3)', expect: 336, message: '8·7·6 podiums.' },
      { call: 'arrangements(["a", "b", "c"])', expect: [['a', 'b', 'c'], ['a', 'c', 'b'], ['b', 'a', 'c'], ['b', 'c', 'a'], ['c', 'a', 'b'], ['c', 'b', 'a']], message: 'Six orderings, each item first in turn.' },
      { call: '[arrangements([1, 2, 3, 4, 5]).length, nPr(5, 5)]', expect: [120, 120], message: 'The list and the formula agree: 5! = 120.' },
    ],
    quiz: [
      { q: 'How many ways to seat 4 of 10 people in a row of 4 chairs?', options: ['5040', '210', '40', '10⁴'], answer: 0, why: '10·9·8·7.' },
      { q: 'What is 0!?', options: ['1: one way to arrange nothing', '0', 'Undefined', 'Infinity'], answer: 0, why: 'nPr(n, 0) = 1 too.' },
    ],
  },
  {
    id: 'gr-ct-choose', module: M, title: 'Combinations: order does not matter', minutes: 14,
    objective: 'Count the ways to choose k of n things when only the group matters.',
    why: { title: 'A hand of cards', story: 'A poker hand is a set of 5 cards; the order you were dealt them does not matter. Counting ordered deals gives P(52, 5), but each hand appears 5! times in that count. Dividing by 5! gives the number of hands, 2 598 960.' },
    math: [
      'C(n, k) = P(n, k)/k! = n!/(k!(n − k)!), read "n choose k", also written $\\binom{n}{k}$.',
      'Computed as a running product: multiply by (n − k + i)/i for i = 1, …, k. Each partial result is itself a binomial coefficient, so it stays a whole number.',
      'C(n, k) = C(n, n − k): choosing what to take is choosing what to leave. And C(4, 2) = 6 matches the six 2-element subsets that powerSet found.',
    ],
    notation: [{ tex: t`\binom{n}{k} = \frac{n!}{k!\,(n-k)!}`, say: 'n choose k.' }],
    predict: { question: 'How many ways to choose 3 of 10 people for a committee?', answer: 'C(10, 3) = 120.' },
    code: [{ append: `function nCr(n, k) {
  if (k < 0 || k > n) return 0
  let total = 1
  for (let i = 1; i <= k; i = i + 1) total = total * (n - k + i) / i
  return total
}` }],
    explain: [
      { code: 'function nCr(n, k) {', meaning: 'n choose k.' },
      { code: '  if (k < 0 || k > n) return 0', meaning: 'No way to choose more than there are, or a negative number.' },
      { code: '  let total = 1', meaning: 'C(n − k, 0) = 1 to start.' },
      { code: '  for (let i = 1; i <= k; i = i + 1) total = total * (n - k + i) / i', meaning: 'Step from C(n − k + i − 1, i − 1) to C(n − k + i, i); every value along the way is whole.' },
      { code: '  return total', meaning: 'C(n, k).' },
    ],
    tryIt: ['nCr(52, 5)', 'nCr(10, 3)', '[nCr(4, 2), powerSet([1, 2, 3, 4]).filter(s => s.length === 2).length]', 'nCr(49, 6)'],
    checks: [
      { call: 'nCr(52, 5)', expect: 2598960, message: 'Poker hands.' },
      { call: '[nCr(10, 3), nCr(10, 7), nCr(5, 0), nCr(5, 6)]', expect: [120, 120, 1, 0], message: 'Symmetric; one way to choose nothing; none to choose too many.' },
      { call: '[0, 1, 2, 3, 4, 5].map(k => nCr(5, k) === powerSet([1, 2, 3, 4, 5]).filter(s => s.length === k).length)', expect: [true, true, true, true, true, true], message: 'C(5, k) counts the k-element subsets.' },
    ],
    quiz: [
      { q: 'What are the odds of winning a 6-from-49 lottery with one ticket?', options: ['1 in 13 983 816', '1 in 49⁶', '1 in 294', '1 in 10 068 347 520'], answer: 0, why: 'C(49, 6).' },
      { q: 'Why divide P(n, k) by k!?', options: ['Each group was counted once for every ordering of it', 'To make it smaller', 'Because of symmetry', 'It is a convention'], answer: 0, why: 'k! orderings per group.' },
    ],
  },
  {
    id: 'gr-ct-pascal', module: M, title: 'Pascal\'s triangle', minutes: 14,
    objective: 'Build the triangle by adding the two numbers above, and see a fractal in its odd entries.',
    why: { title: 'The addition rule', story: 'To choose k of n things, look at one particular item: either it is chosen (then choose k − 1 of the other n − 1) or not (choose k of the other n − 1). So C(n, k) = C(n − 1, k − 1) + C(n − 1, k): each number is the sum of the two above it. Colour the odd entries and Sierpinski\'s triangle appears.' },
    math: [
      '**Pascal\'s rule**: $\\binom{n}{k} = \\binom{n-1}{k-1} + \\binom{n-1}{k}$, with 1s down both edges.',
      'Row n adds up to 2ⁿ: every subset has some size.',
      'The odd entries form a fractal because the rule mod 2 is "exclusive or", and the pattern repeats at every power of 2.',
    ],
    picture: SIERPINSKI,
    predict: { question: 'What is row 5 of the triangle?', answer: '1 5 10 10 5 1.' },
    code: [{ append: `function pascal(rows) {
  const triangle = [[1]]
  for (let n = 1; n < rows; n = n + 1) {
    const prev = triangle[n - 1]
    triangle.push(prev.map((x, k) => x + (prev[k - 1] || 0)).concat(1))
  }
  return triangle
}` }],
    explain: [
      { code: 'function pascal(rows) {', meaning: 'The first rows of Pascal\'s triangle, row 0 being [1].' },
      { code: '  const triangle = [[1]]', meaning: 'Row 0.' },
      { code: '  for (let n = 1; n < rows; n = n + 1) {', meaning: 'Build each further row from the one above.' },
      { code: '    const prev = triangle[n - 1]', meaning: 'The row above.' },
      { code: '    triangle.push(prev.map((x, k) => x + (prev[k - 1] || 0)).concat(1))', meaning: 'Entry k is the sum of the two above it (nothing to the left of the first, so add 0), and a 1 ends the row.' },
      { code: '  return triangle', meaning: 'All the rows.' },
    ],
    tryIt: ['pascal(6)', 'pascal(11)[10].reduce((a, b) => a + b)', 'pascal(8)[7].map((x, k) => x === nCr(7, k))'],
    checks: [
      { call: 'pascal(6)[5]', expect: [1, 5, 10, 10, 5, 1], message: 'Row 5: each number the sum of the two above.' },
      { call: 'pascal(13)[12].every((x, k) => x === nCr(12, k))', expect: true, message: 'Pascal\'s rule builds exactly the binomial coefficients.' },
      { call: 'pascal(11).map(row => row.reduce((a, b) => a + b))', expect: [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], message: 'Row n adds up to 2ⁿ.' },
    ],
    quiz: [
      { q: 'Which identity is Pascal\'s rule?', options: ['C(n, k) = C(n − 1, k − 1) + C(n − 1, k)', 'C(n, k) = C(n, n − k)', 'C(n, k) = n!/k!', 'C(n, 1) = n'], answer: 0, why: 'Either a chosen item is in the group or it is not.' },
      { q: 'What is the sum of row 20?', options: ['2²⁰', '20²', '20!', '400'], answer: 0, why: 'All subsets of a 20-element set.' },
    ],
  },
  {
    id: 'gr-ct-binomial', module: M, title: 'The binomial theorem', minutes: 14,
    objective: 'Expand (1 + x)ⁿ with binomial coefficients, and check them against the Taylor coefficients you built in Module 17.',
    why: { title: 'Two routes, one answer', story: 'Multiplying out (1 + x)ⁿ, each term picks 1 or x from each of the n brackets; the coefficient of xᵏ counts the ways to pick x from k of them: C(n, k). Your Taylor code computes the same numbers a completely different way, from derivatives at 0. When two different methods agree, both are probably right.' },
    math: [
      '$(a + b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^k$.',
      'With a = 1, b = x: the coefficient of xᵏ is C(n, k). By Taylor, it is also the k-th derivative at 0 over k!: n(n − 1)…(n − k + 1)/k!, the same thing.',
      'Put x = 1: Σ C(n, k) = 2ⁿ. Put x = −1: the alternating sum is 0.',
    ],
    notation: [{ tex: t`(1+x)^n = \sum_{k=0}^{n}\binom{n}{k}x^k`, say: 'The binomial theorem.' }],
    predict: { question: 'What is the coefficient of x³ in (1 + x)⁶?', answer: 'C(6, 3) = 20.' },
    code: [{ append: `function binomialRow(n) { return Array.from({ length: n + 1 }, (_, k) => nCr(n, k)) }` }],
    explain: [
      { code: 'function binomialRow(n) { return Array.from({ length: n + 1 }, (_, k) => nCr(n, k)) }', meaning: 'The coefficients of (1 + x)ⁿ, from x⁰ up to xⁿ.' },
    ],
    tryIt: ['binomialRow(6)', 'taylorCoefficients("(1+x)^6", "x", 0, 6)', 'binomialRow(6).reduce((s, c, k) => s + c * (-1) ** k, 0)'],
    checks: [
      { call: 'binomialRow(4)', expect: [1, 4, 6, 4, 1], message: '(1 + x)⁴ = 1 + 4x + 6x² + 4x³ + x⁴.' },
      { call: 'taylorCoefficients("(1+x)^7", "x", 0, 7)', expect: [1, 7, 21, 35, 35, 21, 7, 1], tolerance: 1e-9, message: 'Taylor\'s derivatives give the same coefficients.' },
      { call: 'binomialRow(7).every((c, k) => Math.abs(c - taylorCoefficients("(1+x)^7", "x", 0, 7)[k]) < 1e-9)', expect: true, message: 'The two methods agree term by term.' },
    ],
    quiz: [
      { q: 'What is the coefficient of x²y³ in (x + y)⁵?', options: ['10', '5', '20', '1'], answer: 0, why: 'C(5, 3) = C(5, 2) = 10.' },
      { q: 'Σₖ C(n, k)(−1)ᵏ equals…', options: ['0 for n ≥ 1', '2ⁿ', '1', 'n'], answer: 0, why: '(1 − 1)ⁿ = 0.' },
    ],
  },
  {
    id: 'gr-ct-pigeon', module: M, title: 'The pigeonhole principle', minutes: 12,
    objective: 'Find two items that must land in the same box when there are more items than boxes.',
    why: { title: 'An argument that cannot fail', story: 'Put 6 pigeons in 5 holes and some hole has two. It sounds too obvious to be useful, yet it proves surprising things: among any 6 whole numbers, two differ by a multiple of 5; in London, two people have exactly the same number of hairs. The code finds the pair the principle promises.' },
    math: [
      '**Pigeonhole**: if n + 1 items go into n boxes, some box gets at least two. More generally some box gets at least ⌈items/boxes⌉.',
      'Among 6 whole numbers, two have the same remainder mod 5 (5 possible remainders), so their difference is divisible by 5.',
    ],
    predict: { question: 'How many cards must you draw to be sure of two of the same suit?', answer: '5: four suits, so five cards force a repeat.' },
    code: [{ append: `function sharedHole(items, holeOf) {
  const seen = new Map()
  for (const item of items) {
    const hole = holeOf(item)
    if (seen.has(hole)) return [seen.get(hole), item]
    seen.set(hole, item)
  }
  return null
}` }],
    explain: [
      { code: 'function sharedHole(items, holeOf) {', meaning: 'Two items that land in the same hole, or null if all holes differ.' },
      { code: '  const seen = new Map()', meaning: 'Which item went into each hole so far.' },
      { code: '  for (const item of items) {', meaning: 'Place the items one at a time.' },
      { code: '    const hole = holeOf(item)', meaning: 'Its hole.' },
      { code: '    if (seen.has(hole)) return [seen.get(hole), item]', meaning: 'Taken already: the two items share it.' },
      { code: '    seen.set(hole, item)', meaning: 'Otherwise claim the hole.' },
      { code: '  return null', meaning: 'Every item had its own hole; only possible when items ≤ holes.' },
    ],
    tryIt: ['sharedHole([17, 3, 42, 8, 101, 64], n => n % 5)', 'sharedHole([1, 2, 3, 4, 5], n => n % 5)', 'sharedHole(["Ana", "Ben", "Cy", "Dee"], name => name.length)'],
    checks: [
      { call: 'sharedHole([17, 3, 42, 8, 101, 64], n => n % 5)', expect: [17, 42], message: '17 and 42 both leave remainder 2; 42 − 17 = 25.' },
      { call: 'sharedHole([1, 2, 3, 4, 5], n => n % 5)', expect: null, message: 'Five numbers can avoid sharing five remainders.' },
      { call: 'Array.from({ length: 50 }, (_, s) => sharedHole(Array.from({ length: 6 }, (_, i) => (s * 37 + i * i * 13 + i * 7) % 1000), n => n % 5)).every(pair => pair !== null)', expect: true, message: 'Any 6 numbers: some pair always shares a remainder mod 5.' },
    ],
    quiz: [
      { q: '367 people: must two share a birthday?', options: ['Yes: at most 366 birthdays', 'No', 'Only probably', 'Only in a leap year'], answer: 0, why: 'More people than days.' },
      { q: '100 items in 9 boxes: some box has at least…', options: ['12', '11', '10', '9'], answer: 0, why: '⌈100/9⌉ = 12.' },
    ],
  },
  {
    id: 'gr-ct-inclusion', module: M, title: 'Inclusion–exclusion', minutes: 16,
    objective: 'Count numbers up to N divisible by at least one of several divisors, by adding and subtracting over every subset.',
    why: { title: 'Correcting the overlaps', story: 'Count the numbers up to 100 divisible by 2, 3 or 5. Adding 50 + 33 + 20 counts the multiples of 6, 10 and 15 twice, so subtract them; but now multiples of 30 were added three times and subtracted three times, so add them back. The pattern, + for odd-sized groups and − for even-sized, runs over every subset of the divisors: the power set from Module 39.' },
    math: [
      '|A₁ ∪ … ∪ Aₙ| = Σ|Aᵢ| − Σ|Aᵢ ∩ Aⱼ| + Σ|Aᵢ ∩ Aⱼ ∩ Aₖ| − … : sign + for subsets of odd size, − for even.',
      'Numbers ≤ N divisible by every divisor in a subset S are the multiples of lcm(S): there are ⌊N / lcm(S)⌋.',
      'For 2, 3, 5 and N = 100: 50 + 33 + 20 − 16 − 10 − 6 + 3 = 74.',
    ],
    notation: [{ tex: t`|A\cup B\cup C| = |A|+|B|+|C|-|A\cap B|-|A\cap C|-|B\cap C|+|A\cap B\cap C|`, say: 'Inclusion–exclusion for three sets.' }],
    predict: { question: 'How many numbers from 1 to 100 are divisible by neither 2 nor 5?', answer: '100 − (50 + 20 − 10) = 40.' },
    code: [{ append: `function divisibleByAny(N, divisors) {
  let total = 0
  for (const group of powerSet(divisors)) {
    if (group.length === 0) continue
    const sign = group.length % 2 === 1 ? 1 : -1
    total = total + sign * Math.floor(N / group.reduce(lcm, 1))
  }
  return total
}` }],
    explain: [
      { code: 'function divisibleByAny(N, divisors) {', meaning: 'How many of 1 … N are divisible by at least one of the divisors.' },
      { code: '  let total = 0', meaning: 'The running count.' },
      { code: '  for (const group of powerSet(divisors)) {', meaning: 'Every subset of the divisors (Module 39).' },
      { code: '    if (group.length === 0) continue', meaning: 'The empty group plays no part.' },
      { code: '    const sign = group.length % 2 === 1 ? 1 : -1', meaning: 'Add for odd-sized groups, subtract for even-sized.' },
      { code: '    total = total + sign * Math.floor(N / group.reduce(lcm, 1))', meaning: 'Numbers divisible by all of the group are multiples of their lcm (Module 40).' },
      { code: '  return total', meaning: 'Every number counted exactly once.' },
    ],
    tryIt: ['divisibleByAny(100, [2, 3, 5])', 'Array.from({ length: 100 }, (_, i) => i + 1).filter(n => n % 2 === 0 || n % 3 === 0 || n % 5 === 0).length', '1000 - divisibleByAny(1000, [2, 5])'],
    checks: [
      { call: 'divisibleByAny(100, [2, 3, 5])', expect: 74, message: '50 + 33 + 20 − 16 − 10 − 6 + 3.' },
      { call: 'divisibleByAny(1000, [4, 6])', expect: 333, message: 'Multiples of 4 and of 6 overlap at multiples of lcm 12, not 24: 250 + 166 − 83.' },
      { call: '[30, 97, 210].map(N => divisibleByAny(N, [2, 3, 7]) === Array.from({ length: N }, (_, i) => i + 1).filter(n => n % 2 === 0 || n % 3 === 0 || n % 7 === 0).length)', expect: [true, true, true], message: 'The formula agrees with counting one by one.' },
    ],
    quiz: [
      { q: 'In a class, 18 take French, 15 Spanish and 6 both. How many take at least one?', options: ['27', '33', '39', '21'], answer: 0, why: '18 + 15 − 6.' },
      { q: 'Why use lcm and not the product for the overlap?', options: ['Multiples of both 4 and 6 are multiples of 12, not only of 24', 'It is faster', 'They are the same', 'lcm is smaller so the answer is smaller'], answer: 0, why: 'For coprime numbers the two agree.' },
    ],
  },
  {
    id: 'gr-ct-stars', module: M, title: 'Stars and bars, and nCr on the entry line', minutes: 14,
    objective: 'Count the ways to share n identical things among k people, then add nCr and nPr commands.',
    why: { title: 'A picture that counts', story: 'Share 5 identical sweets among 3 children: write the sweets as stars and use 2 bars to split them into 3 groups, like ★★|★|★★. Every sharing is one arrangement of 5 stars and 2 bars, so the count is the number of ways to choose where the 2 bars go among 7 places.' },
    math: [
      'The number of ways to write n = x₁ + … + xₖ with whole xᵢ ≥ 0 is $\\binom{n + k - 1}{k - 1}$.',
      'If everyone must get at least one, give one each first: $\\binom{n - 1}{k - 1}$.',
      'On the Calculator page, nCr(52, 5) and nPr(8, 3) now work, with inputs that can be calculations.',
    ],
    predict: { question: 'How many ways to share 5 sweets among 3 children?', answer: 'C(7, 2) = 21.' },
    code: [
      { append: `function sharings(n, k) { return nCr(n + k - 1, k - 1) }` },
      { replace: 'COMMANDS', code: commands(...COMMANDS_42()) },
    ],
    explain: [
      { code: 'function sharings(n, k) { return nCr(n + k - 1, k - 1) }', meaning: 'Stars and bars: choose the k − 1 bar positions among n + k − 1 places.' },
      { code: 'nCr: (args, memory) => nCr(calculate(args[0], memory), calculate(args[1], memory)),', meaning: 'n choose k on the entry line.' },
      { code: 'nPr: (args, memory) => nPr(calculate(args[0], memory), calculate(args[1], memory)),', meaning: 'Ordered arrangements on the entry line.' },
    ],
    tryIt: ['sharings(5, 3)', 'allChoices([[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]]).filter(c => c[0] + c[1] + c[2] === 5).length', 'run("nCr(52, 5)", {})', 'run("nPr(10, 4)", {})'],
    checks: [
      { call: '[sharings(5, 3), allChoices([[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]]).filter(c => c[0] + c[1] + c[2] === 5).length]', expect: [21, 21], message: 'Stars and bars agrees with listing every sharing.' },
      { call: '[run("nCr(52, 5)", {}), run("nPr(8, 3)", {})]', expect: [2598960, 336], message: 'Add nCr and nPr to COMMANDS.' },
    ],
    quiz: [
      { q: 'How many ways to buy 10 doughnuts from 4 kinds?', options: ['C(13, 3) = 286', 'C(10, 4) = 210', '4¹⁰', '10⁴'], answer: 0, why: 'Share 10 among 4 kinds: C(10 + 3, 3).' },
      { q: 'Solutions of x + y + z = 10 with x, y, z ≥ 1?', options: ['C(9, 2) = 36', 'C(12, 2) = 66', '27', '10'], answer: 0, why: 'Give one each, then share 7: C(9, 2).' },
    ],
    explainBack: { prompt: 'Explain how your code counts the numbers up to 100 divisible by 2, 3 or 5, and why each piece is needed. Then say how nCr can be checked two independent ways.', model: 'divisibleByAny walks every subset of [2, 3, 5] from powerSet, which counts in binary. For each non-empty group it computes lcm with reduce (gcd from Euclid), counts the multiples of it up to 100 with Math.floor, and adds the count for odd-sized groups and subtracts for even-sized: 50 + 33 + 20 − 16 − 10 − 6 + 3 = 74. Each number divisible by exactly j of the divisors is counted C(j, 1) − C(j, 2) + C(j, 3) − … = 1 time, by the binomial theorem with x = −1. nCr is a running product (n − k + i)/i that stays whole. It can be checked against the subsets of each size from powerSet, against Pascal\'s rule (pascal adds the two entries above), and against taylorCoefficients of (1 + x)ⁿ, which computes the same numbers from derivatives. sharings uses nCr for stars and bars, and allChoices lists every sharing to confirm the count.' },
  },
]
