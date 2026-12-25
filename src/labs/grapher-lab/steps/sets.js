// Module 39: sets, relations and functions on finite sets. A set is a sorted list without repeats,
// so two equal sets print the same. Power sets count in binary again, relations are lists of pairs,
// and the properties of a relation (reflexive, symmetric, transitive) become checks over its pairs.
// The code goes in a new file, sets.js.
const t = String.raw
const M = 'Sets, relations and functions'

const VENN = `const A = [1, 2, 3, 4, 5, 6]
const B = [2, 4, 6, 8, 10]
ctx.fillStyle = colors.bg
ctx.fillRect(0, 0, view.width, view.height)
ctx.lineWidth = 3
;[[250, colors.curves[0], 'A'], [390, colors.curves[1], 'B']].forEach(([cx, color, label]) => {
  ctx.strokeStyle = color
  ctx.beginPath()
  ctx.arc(cx, 200, 140, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.fillStyle = color
  ctx.font = 'bold 24px sans-serif'
  ctx.fillText(label, cx - 8, 46)
})
ctx.font = '22px sans-serif'
ctx.fillStyle = colors.ink
ctx.textAlign = 'center'
ctx.fillText(minus(A, B).join('  '), 175, 206)
ctx.fillText(intersect(A, B).join('  '), 320, 206)
ctx.fillText(minus(B, A).join('  '), 465, 206)
ctx.font = '15px sans-serif'
ctx.fillStyle = colors.text
ctx.fillText('A − B', 175, 240)
ctx.fillText('A ∩ B', 320, 240)
ctx.fillText('B − A', 465, 240)`

export const sets = [
  {
    id: 'gr-st-set', module: M, title: 'A set is a list without repeats', minutes: 10,
    objective: 'Store a finite set as a sorted list with each element once, so equal sets look the same.',
    why: { title: 'Order and repeats do not matter', story: '{1, 2, 3}, {3, 1, 2} and {1, 1, 2, 3} are the same set: a set only says what is in it. If every set is stored sorted with no repeats, two equal sets are equal lists, and comparing them is easy.' },
    recall: [
      { q: 'What does [...new Set([3, 1, 3, 2])] give?', a: '[3, 1, 2]: a Set drops repeats and keeps first-seen order.' },
      { q: 'What does the comparator (a, b) => a - b do in sort?', a: 'Sorts numbers from smallest to largest; without it, sort compares them as text, so 10 comes before 9.' },
      { q: 'How many rows does truthRows give for 3 letters, and why?', a: '8 = 2³: each letter is independently true or false.' },
    ],
    math: [
      'A **set** is a collection of distinct elements; {1, 2, 3} = {3, 2, 1}. x ∈ A means x is an element of A.',
      'The **cardinality** |A| is the number of elements: |{2, 4, 4, 6}| = 3.',
      'Sorting with (a < b ? −1 : a > b ? 1 : 0) works for numbers and for text, as long as one set does not mix them.',
    ],
    notation: [{ tex: t`x \in A, \quad |A|`, say: 'x is an element of A; the number of elements of A.' }],
    predict: { question: 'What does setOf([5, 1, 5, 3, 1]) give?', answer: '[1, 3, 5].' },
    project: { title: 'sets.js: collections', text: 'Sets, relations and functions on finite sets go in **sets.js**. Later modules (counting, probability, graphs) use them.' },
    code: [{ append: `function setOf(items) {
  return [...new Set(items)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}` }],
    explain: [
      { code: 'function setOf(items) {', meaning: 'A list turned into a set: sorted, each element once.' },
      { code: '  return [...new Set(items)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))', meaning: 'Drop repeats with a Set, then sort; the comparator puts numbers in numeric order and words in alphabetical order.' },
    ],
    tryIt: ['setOf([5, 1, 5, 3, 1])', 'setOf(["pear", "apple", "pear"])', 'setOf([10, 9, 100])'],
    checks: [
      { call: 'setOf([5, 1, 5, 3, 1])', expect: [1, 3, 5], message: 'Sorted, without repeats.' },
      { call: 'setOf([10, 9, 100])', expect: [9, 10, 100], message: 'Numbers in numeric order, not text order.' },
      { call: 'setOf(["b", "a", "b"])', expect: ['a', 'b'], message: 'Text works too.' },
    ],
    quiz: [
      { q: 'What is |{a, b, a, c}|?', options: ['3', '4', '2', '1'], answer: 0, why: 'a, b, c: repeats count once.' },
      { q: 'Why store sets sorted?', options: ['So equal sets are equal lists', 'Sets must be sorted', 'It is faster to add', 'To count them'], answer: 0, why: 'Then comparing sets is comparing lists.' },
    ],
  },
  {
    id: 'gr-st-ops', module: M, title: 'Union, intersection and difference', minutes: 14,
    objective: 'Combine two sets: everything in either, what they share, and what one has that the other lacks.',
    why: { title: 'The Venn diagram as code', story: 'A Venn diagram shows two overlapping circles. The three regions are exactly three operations: in A only, in both, in B only. Each one is a filter over a list.' },
    math: [
      'A ∪ B (union): in A or in B. A ∩ B (intersection): in both. A − B (difference): in A but not B.',
      '|A ∪ B| = |A| + |B| − |A ∩ B|: the overlap would otherwise be counted twice. This is the first case of inclusion–exclusion (Module 42).',
    ],
    notation: [{ tex: t`A \cup B,\quad A \cap B,\quad A - B`, say: 'Union, intersection, difference.' }],
    picture: VENN,
    predict: { question: 'A = {1, …, 6}, B = {2, 4, 6, 8, 10}. What are A ∩ B and A − B?', answer: 'A ∩ B = {2, 4, 6}; A − B = {1, 3, 5}.' },
    code: [{ append: `function union(A, B) { return setOf([...A, ...B]) }
function intersect(A, B) { return setOf(A.filter(x => B.includes(x))) }
function minus(A, B) { return setOf(A.filter(x => !B.includes(x))) }` }],
    explain: [
      { code: 'function union(A, B) { return setOf([...A, ...B]) }', meaning: 'Put both lists together; setOf removes what they share twice.' },
      { code: 'function intersect(A, B) { return setOf(A.filter(x => B.includes(x))) }', meaning: 'Keep the elements of A that B also has.' },
      { code: 'function minus(A, B) { return setOf(A.filter(x => !B.includes(x))) }', meaning: 'Keep the elements of A that B does not have.' },
    ],
    tryIt: ['union([1, 2, 3], [3, 4])', 'intersect([1, 2, 3, 4, 5, 6], [2, 4, 6, 8, 10])', 'minus([2, 4, 6, 8, 10], [1, 2, 3, 4, 5, 6])'],
    checks: [
      { call: 'union([3, 1], [2, 3])', expect: [1, 2, 3], message: 'Everything in either, once, sorted.' },
      { call: 'intersect([1, 2, 3, 4, 5, 6], [2, 4, 6, 8, 10])', expect: [2, 4, 6], message: 'What both have.' },
      { call: 'minus([1, 2, 3, 4, 5, 6], [2, 4, 6, 8, 10])', expect: [1, 3, 5], message: 'In A but not B.' },
    ],
    quiz: [
      { q: '|A| = 10, |B| = 7, |A ∩ B| = 3. What is |A ∪ B|?', options: ['14', '17', '20', '10'], answer: 0, why: '10 + 7 − 3.' },
      { q: 'Is A − B the same as B − A?', options: ['Not in general', 'Always', 'Only for numbers', 'Only if they are disjoint'], answer: 0, why: 'In the picture they are opposite regions.' },
    ],
  },
  {
    id: 'gr-st-subset', module: M, title: 'Subsets, equal sets and De Morgan\'s laws', minutes: 14,
    objective: 'Test whether one set sits inside another, and check De Morgan\'s laws for sets.',
    why: { title: 'Logic and sets are the same laws', story: 'x ∈ A ∩ B means "x ∈ A and x ∈ B"; x ∈ A ∪ B means "or"; the complement means "not". So every law of logic from Module 38 is also a law of sets. De Morgan\'s law for sets is the logic law with ∪ and ∩ in place of or and and.' },
    math: [
      'A ⊆ B (subset): every element of A is in B. A = B exactly when A ⊆ B and B ⊆ A.',
      'In a universe U, the complement of A is U − A. **De Morgan**: U − (A ∪ B) = (U − A) ∩ (U − B), and U − (A ∩ B) = (U − A) ∪ (U − B).',
      'The empty set ∅ is a subset of every set: "every element of ∅ is in B" has nothing to check.',
    ],
    predict: { question: 'Is [] a subset of [1, 2]?', answer: 'Yes: there is no element of [] that fails.' },
    code: [{ append: `function isSubset(A, B) { return A.every(x => B.includes(x)) }
function sameSet(A, B) { return isSubset(A, B) && isSubset(B, A) }` }],
    explain: [
      { code: 'function isSubset(A, B) { return A.every(x => B.includes(x)) }', meaning: 'Every element of A is in B. every on an empty list is true, which is why ∅ ⊆ B.' },
      { code: 'function sameSet(A, B) { return isSubset(A, B) && isSubset(B, A) }', meaning: 'Equal sets contain each other.' },
    ],
    tryIt: ['isSubset([2, 4], [1, 2, 3, 4])', 'isSubset([], [1, 2])', '(U => sameSet(minus(U, union([1, 2], [2, 3])), intersect(minus(U, [1, 2]), minus(U, [2, 3]))))([1, 2, 3, 4, 5])'],
    checks: [
      { call: '[isSubset([2, 4], [1, 2, 3, 4]), isSubset([2, 5], [1, 2, 3, 4]), isSubset([], [1])]', expect: [true, false, true], message: 'Every element of the first must be in the second; the empty set is a subset of anything.' },
      { call: 'sameSet([1, 2, 3], setOf([3, 2, 1, 1]))', expect: true, message: 'Equal sets contain each other.' },
      { call: '(U => sameSet(minus(U, intersect([1, 2, 3], [3, 4])), union(minus(U, [1, 2, 3]), minus(U, [3, 4]))))([1, 2, 3, 4, 5, 6])', expect: true, message: 'De Morgan: the complement of an intersection is the union of the complements.' },
    ],
    quiz: [
      { q: 'Which law of logic matches U − (A ∪ B) = (U − A) ∩ (U − B)?', options: ['not (p or q) ≡ not p and not q', 'p -> q ≡ not q -> not p', 'p or not p', 'p and q ≡ q and p'], answer: 0, why: 'Union is or, intersection is and, complement is not.' },
      { q: 'If A ⊆ B and B ⊆ A, then…', options: ['A = B', 'A is empty', 'A ∩ B is empty', 'nothing follows'], answer: 0, why: 'Each contains the other.' },
    ],
  },
  {
    id: 'gr-st-power', module: M, title: 'The power set: every subset', minutes: 14,
    objective: 'List all 2ⁿ subsets of a set, by counting in binary once more.',
    why: { title: 'Choosing in or out', story: 'To build a subset of {a, b, c}, decide for each element: in or out. Three yes/no choices make 2³ = 8 subsets, and a 3-digit binary number records the choices. It is the same idea as a truth-table row.' },
    math: [
      'The **power set** P(A) is the set of all subsets of A. |P(A)| = $2^{|A|}$.',
      'Subset k takes element i when binary digit i of k is 1. k = 0 gives ∅, and k = 2ⁿ − 1 gives A itself.',
    ],
    notation: [{ tex: t`|\mathcal{P}(A)| = 2^{|A|}`, say: 'A set with n elements has 2ⁿ subsets.' }],
    predict: { question: 'How many subsets has {a, b, c, d}? How many have exactly 2 elements?', answer: '16 in all; 6 of them have 2 elements (Module 42 calls this 4 choose 2).' },
    code: [{ append: `function powerSet(A) {
  const subsets = []
  for (let k = 0; k < 2 ** A.length; k = k + 1) subsets.push(A.filter((x, i) => Math.floor(k / 2 ** i) % 2 === 1))
  return subsets
}` }],
    explain: [
      { code: 'function powerSet(A) {', meaning: 'Every subset of A.' },
      { code: '  const subsets = []', meaning: 'The subsets found so far.' },
      { code: '  for (let k = 0; k < 2 ** A.length; k = k + 1) subsets.push(A.filter((x, i) => Math.floor(k / 2 ** i) % 2 === 1))', meaning: 'For each k from 0 to 2ⁿ − 1, keep element i when binary digit i of k is 1.' },
      { code: '  return subsets', meaning: 'All 2ⁿ of them, from ∅ to A.' },
    ],
    tryIt: ['powerSet(["a", "b", "c"])', 'powerSet([1, 2, 3, 4]).length', 'powerSet([1, 2, 3, 4]).filter(s => s.length === 2).length'],
    checks: [
      { call: 'powerSet(["a", "b"])', expect: [[], ['a'], ['b'], ['a', 'b']], message: 'k = 0, 1, 2, 3: none, a, b, both.' },
      { call: 'powerSet([1, 2, 3, 4, 5]).length', expect: 32, message: '2⁵ subsets.' },
      { call: 'powerSet([1, 2, 3, 4]).filter(s => s.length === 2).length', expect: 6, message: 'Six ways to choose 2 of 4.' },
    ],
    quiz: [
      { q: 'How many subsets has the empty set?', options: ['1: itself', '0', '2', 'Infinitely many'], answer: 0, why: '2⁰ = 1: P(∅) = {∅}.' },
      { q: 'Which binary number gives the subset {a, c} of [a, b, c]?', options: ['101 read from the right: k = 5', 'k = 3', 'k = 6', 'k = 2'], answer: 0, why: 'Digits for a (i = 0) and c (i = 2): 1 + 4 = 5.' },
    ],
  },
  {
    id: 'gr-st-pairs', module: M, title: 'Pairs, and relations as sets of pairs', minutes: 14,
    objective: 'Build the Cartesian product A × B, and describe a relation as the pairs that are related.',
    why: { title: 'A relation is a list', story: '"Divides", "is less than", "has the same remainder as": each relation is completely described by listing which pairs (a, b) are related. That list is a subset of A × B, so a relation is a set like any other.' },
    math: [
      'A × B = {(a, b) : a ∈ A, b ∈ B}, and |A × B| = |A|·|B| (the product rule, Module 42).',
      'A **relation** R on A is a subset of A × A; a R b means (a, b) ∈ R. "Divides" on {1, 2, 3, 4} contains (1, 4) and (2, 4), but not (3, 4).',
      'The grid of points you have plotted since Module 4 is ℝ × ℝ.',
    ],
    predict: { question: 'How many pairs are in {1, 2, 3} × {x, y}?', answer: '6.' },
    code: [{ append: `function cartesian(A, B) { return A.flatMap(a => B.map(b => [a, b])) }
function relationFrom(A, rule) { return cartesian(A, A).filter(([a, b]) => rule(a, b)) }
function holds(R, a, b) { return R.some(([x, y]) => x === a && y === b) }` }],
    explain: [
      { code: 'function cartesian(A, B) { return A.flatMap(a => B.map(b => [a, b])) }', meaning: 'Every a with every b; flatMap joins the lists for each a into one.' },
      { code: 'function relationFrom(A, rule) { return cartesian(A, A).filter(([a, b]) => rule(a, b)) }', meaning: 'The related pairs: those of A × A for which the rule says yes.' },
      { code: 'function holds(R, a, b) { return R.some(([x, y]) => x === a && y === b) }', meaning: 'Is a related to b? Look for the pair (a, b).' },
    ],
    tryIt: ['cartesian([1, 2, 3], ["x", "y"])', 'relationFrom([1, 2, 3, 4], (a, b) => b % a === 0)', 'holds(relationFrom([1, 2, 3, 4], (a, b) => b % a === 0), 3, 4)'],
    checks: [
      { call: 'cartesian([1, 2], ["x", "y"])', expect: [[1, 'x'], [1, 'y'], [2, 'x'], [2, 'y']], message: 'Each a with each b.' },
      { call: 'relationFrom([1, 2, 3, 4], (a, b) => b % a === 0).length', expect: 8, message: '"a divides b" on 1–4 has 8 pairs: (1,1)…(1,4), (2,2), (2,4), (3,3), (4,4).' },
      { call: '[holds([[1, 2]], 1, 2), holds([[1, 2]], 2, 1)]', expect: [true, false], message: 'Order matters in a pair.' },
    ],
    quiz: [
      { q: '|A| = 4, |B| = 5. What is |A × B|?', options: ['20', '9', '4⁵', '5⁴'], answer: 0, why: 'Four choices of a, then five of b.' },
      { q: 'How many relations are there on a set with 3 elements?', options: ['2⁹ = 512', '9', '6', '27'], answer: 0, why: 'A × A has 9 pairs, and a relation is any subset of them.' },
    ],
  },
  {
    id: 'gr-st-properties', module: M, title: 'Reflexive, symmetric, transitive', minutes: 16,
    objective: 'Test the three properties that make a relation behave like "equals".',
    why: { title: 'What makes "the same as" work', story: '"Has the same remainder when divided by 3" behaves like equality: everything is related to itself, it works both ways, and it chains. Those three properties have names, and each is a check over the pairs.' },
    math: [
      '**Reflexive**: a R a for every a. **Symmetric**: a R b ⇒ b R a. **Transitive**: a R b and b R c ⇒ a R c.',
      '≤ is reflexive and transitive but not symmetric. "Is a sibling of" is symmetric but not reflexive. "Same remainder mod 3" has all three: it is an **equivalence relation**.',
      'Transitivity is checked over every two pairs (a, b), (b, d) that chain: n² pairs make up to n⁴ checks, fine for small sets.',
    ],
    predict: { question: 'Is "divides" on {1, 2, 3, 4} symmetric?', answer: 'No: 1 divides 2, but 2 does not divide 1.' },
    code: [{ append: `function isReflexive(R, A) { return A.every(a => holds(R, a, a)) }
function isSymmetric(R) { return R.every(([a, b]) => holds(R, b, a)) }
function isTransitive(R) { return R.every(([a, b]) => R.every(([c, d]) => c !== b || holds(R, a, d))) }` }],
    explain: [
      { code: 'function isReflexive(R, A) { return A.every(a => holds(R, a, a)) }', meaning: 'Every element of A is related to itself. It needs A, because an element with no pairs at all would be missed.' },
      { code: 'function isSymmetric(R) { return R.every(([a, b]) => holds(R, b, a)) }', meaning: 'Every pair has its reverse.' },
      { code: 'function isTransitive(R) { return R.every(([a, b]) => R.every(([c, d]) => c !== b || holds(R, a, d))) }', meaning: 'For every two pairs that chain, (a, b) then (b, d), the shortcut (a, d) is there too. Pairs that do not chain pass (c ≠ b).' },
    ],
    tryIt: ['(R => [isReflexive(R, [1, 2, 3, 4]), isSymmetric(R), isTransitive(R)])(relationFrom([1, 2, 3, 4], (a, b) => b % a === 0))', '(A => (R => [isReflexive(R, A), isSymmetric(R), isTransitive(R)])(relationFrom(A, (a, b) => a % 3 === b % 3)))([0, 1, 2, 3, 4, 5])', 'isTransitive([[1, 2], [2, 3]])'],
    checks: [
      { call: '(R => [isReflexive(R, [1, 2, 3, 4]), isSymmetric(R), isTransitive(R)])(relationFrom([1, 2, 3, 4], (a, b) => b % a === 0))', expect: [true, false, true], message: '"Divides" is reflexive and transitive, not symmetric.' },
      { call: '(A => (R => [isReflexive(R, A), isSymmetric(R), isTransitive(R)])(relationFrom(A, (a, b) => a % 3 === b % 3)))([0, 1, 2, 3, 4, 5])', expect: [true, true, true], message: 'Same remainder mod 3 is an equivalence relation.' },
      { call: '[isTransitive([[1, 2], [2, 3]]), isTransitive([[1, 2], [2, 3], [1, 3]])]', expect: [false, true], message: '(1, 2) and (2, 3) need (1, 3).' },
    ],
    quiz: [
      { q: 'Which property does < (less than) fail?', options: ['Reflexive and symmetric', 'Transitive', 'All three', 'None'], answer: 0, why: 'a < a is false, and a < b rules out b < a; but it chains.' },
      { q: 'An equivalence relation is…', options: ['reflexive, symmetric and transitive', 'symmetric only', 'a function', 'antisymmetric'], answer: 0, why: 'The three properties of "equals".' },
    ],
  },
  {
    id: 'gr-st-classes', module: M, title: 'Equivalence classes', minutes: 14,
    objective: 'Split a set into the groups an equivalence relation puts together.',
    why: { title: 'Sorting into piles', story: 'An equivalence relation sorts a set into piles: everything in a pile is related to everything else in it, and nothing across piles. Same remainder mod 3 sorts the whole numbers into three piles: remainder 0, 1 and 2. That is where modular arithmetic (Module 40) comes from.' },
    math: [
      'The **class** of a is [a] = {b : a R b}. Two classes are either equal or share nothing.',
      'The classes **partition** A: every element is in exactly one. Conversely, any partition defines an equivalence relation ("in the same part").',
    ],
    predict: { question: 'What are the classes of "same remainder mod 3" on {0, …, 7}?', answer: '{0, 3, 6}, {1, 4, 7}, {2, 5}.' },
    code: [{ append: `function classesOf(R, A) {
  const classes = []
  for (const a of A) if (!classes.some(c => c.includes(a))) classes.push(A.filter(b => holds(R, a, b)))
  return classes
}` }],
    explain: [
      { code: 'function classesOf(R, A) {', meaning: 'The piles an equivalence relation sorts A into.' },
      { code: '  const classes = []', meaning: 'The piles found so far.' },
      { code: '  for (const a of A) if (!classes.some(c => c.includes(a))) classes.push(A.filter(b => holds(R, a, b)))', meaning: 'For each element not yet in a pile, start a new pile: everything related to it.' },
      { code: '  return classes', meaning: 'The partition.' },
    ],
    tryIt: ['(A => classesOf(relationFrom(A, (a, b) => a % 3 === b % 3), A))([0, 1, 2, 3, 4, 5, 6, 7])', '(A => classesOf(relationFrom(A, (a, b) => a.length === b.length), A))(["a", "to", "be", "cat", "I"])'],
    checks: [
      { call: '(A => classesOf(relationFrom(A, (a, b) => a % 3 === b % 3), A))([0, 1, 2, 3, 4, 5, 6, 7])', expect: [[0, 3, 6], [1, 4, 7], [2, 5]], message: 'Three piles, by remainder.' },
      { call: '(A => classesOf(relationFrom(A, (a, b) => a.length === b.length), A))(["a", "to", "be", "cat", "I"])', expect: [['a', 'I'], ['to', 'be'], ['cat']], message: 'Words sorted by length.' },
    ],
    quiz: [
      { q: 'Can two different equivalence classes share an element?', options: ['No: if they share one, they are the same class', 'Yes, sometimes', 'Only for numbers', 'Only if R is reflexive'], answer: 0, why: 'Transitivity and symmetry make them equal.' },
      { q: 'How many classes has "same parity" on the whole numbers?', options: ['2: even and odd', '1', 'Infinitely many', '10'], answer: 0, why: 'Remainder 0 or 1 mod 2.' },
    ],
  },
  {
    id: 'gr-st-functions', module: M, title: 'One-to-one and onto', minutes: 16,
    objective: 'Test whether a function on finite sets loses information (not one-to-one) or misses targets (not onto).',
    why: { title: 'When can you undo a function?', story: 'A function can be undone only if no two inputs land on the same output (one-to-one) and every possible output is hit (onto). On finite sets both are counting questions: compare how many distinct outputs there are with the sizes of the sets. This is the pigeonhole principle in disguise.' },
    math: [
      'f: A → B is **one-to-one** (injective) when different inputs give different outputs, so |f(A)| = |A|. It is **onto** (surjective) when every b ∈ B is some f(a). Both together: a **bijection**, which has an inverse.',
      '**Pigeonhole**: if |A| > |B|, no f: A → B is one-to-one: two pigeons share a hole.',
      'x ↦ 2x mod 7 on {0, …, 6} is a bijection; x ↦ 2x mod 8 on {0, …, 7} is not, because 0 and 4 both go to 0.',
    ],
    predict: { question: 'Is x ↦ x² one-to-one on {−2, −1, 0, 1, 2}?', answer: 'No: −2 and 2 both give 4.' },
    code: [{ append: `function isOneToOne(f, A) { return setOf(A.map(f)).length === A.length }
function isOnto(f, A, B) { return isSubset(B, A.map(f)) }` }],
    explain: [
      { code: 'function isOneToOne(f, A) { return setOf(A.map(f)).length === A.length }', meaning: 'Count the distinct outputs: if any two inputs collide, there are fewer outputs than inputs.' },
      { code: 'function isOnto(f, A, B) { return isSubset(B, A.map(f)) }', meaning: 'Every element of B is among the outputs.' },
    ],
    tryIt: ['isOneToOne(x => x * x, [-2, -1, 0, 1, 2])', '(A => [isOneToOne(x => 2 * x % 7, A), isOnto(x => 2 * x % 7, A, A)])([0, 1, 2, 3, 4, 5, 6])', '(A => [isOneToOne(x => 2 * x % 8, A), isOnto(x => 2 * x % 8, A, A)])([0, 1, 2, 3, 4, 5, 6, 7])'],
    checks: [
      { call: '[isOneToOne(x => x * x, [-2, -1, 0, 1, 2]), isOneToOne(x => x * x, [0, 1, 2])]', expect: [false, true], message: 'Squaring loses the sign, unless the inputs are not negative.' },
      { call: '(A => [isOneToOne(x => 2 * x % 7, A), isOnto(x => 2 * x % 7, A, A)])([0, 1, 2, 3, 4, 5, 6])', expect: [true, true], message: 'Doubling mod 7 is a bijection.' },
      { call: '(A => [isOneToOne(x => 2 * x % 8, A), isOnto(x => 2 * x % 8, A, A)])([0, 1, 2, 3, 4, 5, 6, 7])', expect: [false, false], message: 'Doubling mod 8 hits only the even numbers, each twice.' },
    ],
    quiz: [
      { q: '13 people: must two share a birth month?', options: ['Yes, by pigeonhole', 'No', 'Only in a leap year', 'Only if two share a birthday'], answer: 0, why: '13 people, 12 months.' },
      { q: 'f: A → B is onto and |A| = |B|, both finite. Then f is…', options: ['also one-to-one, so a bijection', 'not one-to-one', 'constant', 'undefined'], answer: 0, why: 'Hitting all |B| outputs with |A| = |B| inputs leaves no room for a collision.' },
    ],
    explainBack: { prompt: 'Explain how your code decides that x ↦ 2x mod 8 on {0, …, 7} is not a bijection, and how the same functions describe "same remainder mod 3" as a partition.', model: 'isOneToOne maps every input through f, giving 0, 2, 4, 6, 0, 2, 4, 6, and setOf removes repeats and sorts, leaving 4 distinct outputs for 8 inputs, so two inputs collide (0 and 4 both give 0): not one-to-one. isOnto checks with isSubset whether every element of B appears among the outputs; 1 never does, so it is not onto. For mod 3, relationFrom filters cartesian(A, A) down to the pairs with equal remainders; isReflexive, isSymmetric and isTransitive check the pairs with holds, and all pass, so it is an equivalence relation. classesOf then starts a pile at each element not yet placed and fills it with everything related to it, giving {0, 3, 6}, {1, 4, 7}, {2, 5}: a partition, every element in exactly one pile.' },
  },
]
