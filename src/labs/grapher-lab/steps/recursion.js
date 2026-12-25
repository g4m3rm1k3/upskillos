// Module 41: induction and recursion. Testing many cases is not a proof (Euler's prime polynomial);
// an induction step for a polynomial formula is itself a polynomial identity, which a computer can
// check exactly from enough points. Then recursion: slow and memoised Fibonacci, the Tower of Hanoi
// (animated), strong induction as a recursive construction, and structural induction on the
// calculator's own parse trees. The code goes in a new file, recursion.js.
const t = String.raw
const M = 'Induction and recursion'

const HANOI = `const moves = hanoi(4, 0, 2, 1)
const pegs = [[4, 3, 2, 1], [], []]
const states = [pegs.map(p => p.slice())]
for (const [a, b] of moves) { pegs[b].push(pegs[a].pop()); states.push(pegs.map(p => p.slice())) }
animate(states.length, (c, i) => {
  c.fillStyle = colors.bg
  c.fillRect(0, 0, view.width, view.height)
  c.fillStyle = colors.axis
  for (let k = 0; k < 3; k++) c.fillRect(117 + k * 200, 130, 6, 210)
  c.fillRect(30, 340, 580, 6)
  states[i].forEach((peg, k) => peg.forEach((disc, h) => {
    c.fillStyle = colors.curves[disc % colors.curves.length]
    c.fillRect(120 + k * 200 - disc * 20, 314 - h * 28, disc * 40, 24)
  }))
  c.fillStyle = colors.text
  c.font = '18px sans-serif'
  c.fillText(i === 0 ? 'start: 4 discs on the left peg' : 'move ' + i + ' of ' + moves.length, 24, 40)
})`

export const recursion = [
  {
    id: 'gr-in-test', module: M, title: 'Many examples are not a proof', minutes: 12,
    objective: 'Search for the first case where a claim fails, and see a claim that holds 40 times and then breaks.',
    why: { title: 'Euler\'s prime machine', story: 'n² + n + 41 is prime for n = 0, 1, 2, …, 39. Forty successes in a row feel like proof. Then n = 40 gives 41², which is not prime. Checking cases can find a counterexample, but it can never prove a claim about every n. For that we need induction.' },
    recall: [
      { q: 'What does isPrime(91) give, and why?', a: 'false: 91 = 7·13.' },
      { q: 'What does sumOf(k => k, 1, n) compute?', a: '1 + 2 + … + n.' },
      { q: 'In the calculator\'s parser, which function calls itself, and why?', a: 'parsePrimary calls parseSum again for a bracket, and parseUnary and parsePower call themselves, because an expression can contain smaller expressions.' },
    ],
    math: [
      'A claim P(n) about every whole number n ≥ n₀ is disproved by one counterexample, but no number of examples proves it.',
      'Euler (1772): n² + n + 41 is prime for 0 ≤ n ≤ 39. At n = 40 it is 40·41 + 41 = 41².',
    ],
    predict: { question: 'Is 2ⁿ > n² for every n ≥ 1?', answer: 'No: it fails at n = 2, 3 and 4 (4 > 4 is false), then holds from n = 5 on.' },
    project: { title: 'recursion.js: proofs and recursion', text: 'Induction checks and recursive algorithms go in **recursion.js**.' },
    code: [{ append: `function firstFailure(claim, from, to) {
  for (let n = from; n <= to; n = n + 1) if (!claim(n)) return n
  return null
}` }],
    explain: [
      { code: 'function firstFailure(claim, from, to) {', meaning: 'The first n from from to to where the claim is false, or null if it held every time.' },
      { code: '  for (let n = from; n <= to; n = n + 1) if (!claim(n)) return n', meaning: 'Try each case in order; stop at the first failure.' },
      { code: '  return null', meaning: 'No failure found, which is evidence, not proof.' },
    ],
    tryIt: ['firstFailure(n => isPrime(n * n + n + 41), 0, 100)', 'firstFailure(n => 2 ** n > n * n, 1, 100)', 'firstFailure(n => 2 ** n > n * n, 5, 1000)'],
    checks: [
      { call: 'firstFailure(n => isPrime(n * n + n + 41), 0, 100)', expect: 40, message: 'Euler\'s polynomial first fails at n = 40.' },
      { call: '[firstFailure(n => 2 ** n > n * n, 1, 100), firstFailure(n => 2 ** n > n * n, 5, 1000)]', expect: [2, null], message: '2ⁿ > n² fails at 2, then holds from 5 on (as far as we looked).' },
    ],
    quiz: [
      { q: 'A claim holds for n = 1 to 10¹². Is it proved for all n?', options: ['No: a counterexample could be larger', 'Yes', 'Yes, if n is small', 'Only for primes'], answer: 0, why: 'Some famous conjectures failed only at enormous n.' },
      { q: 'What can a computer search do for a claim about every n?', options: ['Find a counterexample, or give evidence', 'Prove it', 'Nothing', 'Prove it for even n'], answer: 0, why: 'Proof needs an argument covering all n.' },
    ],
  },
  {
    id: 'gr-in-identity', module: M, title: 'When checking enough points is a proof', minutes: 14,
    objective: 'Decide whether two polynomials are equal everywhere by comparing them at degree + 1 points.',
    why: { title: 'A finite check that proves', story: 'There is one important case where a finite check is a real proof. Two different polynomials of degree at most d can agree at no more than d points, because their difference has at most d roots. So if they agree at d + 1 points, they are the same polynomial, everywhere.' },
    math: [
      'If f and g are polynomials of degree ≤ d and f(n) = g(n) for d + 1 different n, then f − g has d + 1 roots, so f − g is the zero polynomial.',
      'Example: (n + 1)² and n² + 2n + 1 have degree 2, so checking n = 0, 1, 2 proves they are equal.',
      'This only works when you know both sides are polynomials of that degree. For 2ⁿ it proves nothing.',
    ],
    predict: { question: 'n³ and 6n² − 11n + 6 agree at n = 1, 2, 3. Are they equal?', answer: 'No: both have degree 3, so you need 4 points; at n = 0 they give 0 and 6.' },
    code: [{ append: `function samePolynomial(f, g, degree) {
  for (let n = 0; n <= degree; n = n + 1) {
    if (Math.abs(f(n) - g(n)) > 1e-9 * Math.max(1, Math.abs(f(n)))) return false
  }
  return true
}` }],
    explain: [
      { code: 'function samePolynomial(f, g, degree) {', meaning: 'Are two polynomials of at most this degree equal everywhere?' },
      { code: '  for (let n = 0; n <= degree; n = n + 1) {', meaning: 'degree + 1 points: n = 0, 1, …, degree.' },
      { code: '    if (Math.abs(f(n) - g(n)) > 1e-9 * Math.max(1, Math.abs(f(n)))) return false', meaning: 'One disagreement settles it: different. (A tiny tolerance absorbs rounding from divisions.)' },
      { code: '  return true', meaning: 'Agreement at degree + 1 points proves equality, if both really are polynomials of at most that degree.' },
    ],
    tryIt: ['samePolynomial(n => (n + 1) ** 2, n => n * n + 2 * n + 1, 2)', 'samePolynomial(n => n ** 3, n => 6 * n * n - 11 * n + 6, 3)', 'samePolynomial(n => n ** 3, n => 6 * n * n - 11 * n + 6, 2)'],
    checks: [
      { call: 'samePolynomial(n => (n + 1) ** 2, n => n * n + 2 * n + 1, 2)', expect: true, message: 'Three points prove a degree-2 identity.' },
      { call: 'samePolynomial(n => n ** 3, n => 6 * n * n - 11 * n + 6, 3)', expect: false, message: 'They differ at n = 0.' },
    ],
    quiz: [
      { q: 'How many points prove two degree-5 polynomials equal?', options: ['6', '5', '10', 'Infinitely many'], answer: 0, why: 'degree + 1.' },
      { q: 'Why does checking 3 points not prove 2ⁿ = n² + 1 − n·0?', options: ['2ⁿ is not a polynomial', '3 is too few for any claim', 'It does prove it', 'Because of rounding'], answer: 0, why: 'The root-counting argument needs polynomials.' },
    ],
  },
  {
    id: 'gr-in-induction', module: M, title: 'Proof by induction', minutes: 18,
    objective: 'Check both halves of an induction proof of a sum formula: the base case and the step from n to n + 1.',
    why: { title: 'Dominoes', story: 'To knock over an infinite line of dominoes you need two things: the first one falls, and each one knocks over the next. Induction proves P(n) for every n the same way: prove P(1), and prove that P(n) implies P(n + 1). For a formula S(n) for 1 + 2 + … + n, the step says S(n + 1) = S(n) + (n + 1): a polynomial identity, which samePolynomial checks exactly.' },
    math: [
      '**Induction**: if P(1) is true, and P(n) ⇒ P(n + 1) for every n ≥ 1, then P(n) is true for every n ≥ 1.',
      'For the claim "1 + 2 + … + n = S(n)": base S(1) = 1. Step: assuming the sum up to n is S(n), the sum up to n + 1 is S(n) + (n + 1), so we need S(n + 1) = S(n) + (n + 1) for every n.',
      'With S(n) = n(n + 1)/2 both sides of the step are polynomials of degree 2: checking n = 0, 1, 2 proves the step. Base and step together prove the formula for every n.',
    ],
    notation: [{ tex: t`P(1) \land \forall n\,[P(n) \Rightarrow P(n+1)] \implies \forall n\, P(n)`, say: 'The principle of induction.' }],
    predict: { question: 'Someone claims 1 + 3 + 5 + … + (2n − 1) = n². Does the step hold?', answer: 'Yes: (n + 1)² = n² + (2n + 1), the next odd number.' },
    code: [{ append: `function induction(S, term, degree) {
  return {
    base: Math.abs(S(1) - term(1)) < 1e-9,
    step: samePolynomial(n => S(n + 1), n => S(n) + term(n + 1), degree),
  }
}` }],
    explain: [
      { code: 'function induction(S, term, degree) {', meaning: 'Check an induction proof that term(1) + … + term(n) = S(n), where S and term are polynomials of at most this degree.' },
      { code: '  return {', meaning: 'Two answers, one for each half of the proof.' },
      { code: '    base: Math.abs(S(1) - term(1)) < 1e-9,', meaning: 'The first domino: the formula is right for n = 1.' },
      { code: '    step: samePolynomial(n => S(n + 1), n => S(n) + term(n + 1), degree),', meaning: 'Each domino knocks over the next: S(n + 1) = S(n) + term(n + 1) for every n, proved by checking degree + 1 points.' },
    ],
    tryIt: ['induction(n => n * (n + 1) / 2, n => n, 2)', 'induction(n => n * n, n => 2 * n - 1, 2)', 'induction(n => n * n, n => n, 2)', 'induction(n => (n * (n + 1) / 2) ** 2, n => n ** 3, 4)'],
    checks: [
      { call: 'induction(n => n * (n + 1) / 2, n => n, 2)', expect: { base: true, step: true }, message: 'Gauss\'s formula: both halves hold.' },
      { call: 'induction(n => n * n, n => n, 2)', expect: { base: true, step: false }, message: 'n² is right at n = 1 but the step fails: (n + 1)² ≠ n² + (n + 1).' },
      { call: 'induction(n => (n * (n + 1) / 2) ** 2, n => n ** 3, 4)', expect: { base: true, step: true }, message: 'The sum of cubes is the square of the sum.' },
    ],
    quiz: [
      { q: 'A "proof" checks only the step, never the base. What can go wrong?', options: ['S(n) = n(n + 1)/2 + 5 also passes the step, but is false', 'Nothing', 'The step fails', 'It proves too little'], answer: 0, why: 'Adding a constant keeps the step true. The base pins it down.' },
      { q: 'Why is the step for these formulas checkable by computer?', options: ['Both sides are polynomials of known degree', 'Computers can check infinitely many n', 'Induction is about numbers', 'Because of floating point'], answer: 0, why: 'A polynomial identity is settled by degree + 1 points.' },
    ],
  },
  {
    id: 'gr-in-fib', module: M, title: 'Recursion, and why it can be slow', minutes: 12,
    objective: 'Define Fibonacci recursively, and count how much work the direct definition does.',
    why: { title: 'Rabbits and repeated work', story: 'Fibonacci\'s rabbits: each month every adult pair has a new pair, so F(n) = F(n − 1) + F(n − 2). Written directly as code it is beautiful and terribly slow, because F(n − 2) is worked out again inside F(n − 1), and so on, all the way down.' },
    math: [
      'F(0) = 0, F(1) = 1, F(n) = F(n − 1) + F(n − 2): 0, 1, 1, 2, 3, 5, 8, 13, …',
      'A recursive definition needs base cases where it stops, and each call must move towards them.',
      'Calls C(n) to compute fibSlow(n): C(n) = 1 + C(n − 1) + C(n − 2), which grows like F(n) itself: about 1.6ⁿ. fibSlow(40) makes over 300 million calls.',
    ],
    predict: { question: 'How many calls does fibSlow(5) make?', answer: '15: C(0) = C(1) = 1, then 3, 5, 9, 15.' },
    code: [{ append: `function fibSlow(n) { return n < 2 ? n : fibSlow(n - 1) + fibSlow(n - 2) }
function countCalls(n) { return n < 2 ? 1 : 1 + countCalls(n - 1) + countCalls(n - 2) }` }],
    explain: [
      { code: 'function fibSlow(n) { return n < 2 ? n : fibSlow(n - 1) + fibSlow(n - 2) }', meaning: 'The definition word for word: base cases 0 and 1, otherwise the two before.' },
      { code: 'function countCalls(n) { return n < 2 ? 1 : 1 + countCalls(n - 1) + countCalls(n - 2) }', meaning: 'How many calls fibSlow(n) makes: this one, plus the calls of its two branches.' },
    ],
    tryIt: ['[0, 1, 2, 3, 4, 5, 6, 7, 8].map(fibSlow)', '[5, 10, 20, 25].map(countCalls)', 'fibSlow(25)'],
    checks: [
      { call: '[0, 1, 2, 3, 4, 5, 6, 7, 8].map(fibSlow)', expect: [0, 1, 1, 2, 3, 5, 8, 13, 21], message: 'Each is the sum of the two before.' },
      { call: '[5, 10, 20].map(countCalls)', expect: [15, 177, 21891], message: 'The number of calls grows about as fast as Fibonacci itself.' },
    ],
    quiz: [
      { q: 'What is wrong with fibSlow?', options: ['It recomputes the same values over and over', 'It gives wrong answers', 'It never stops', 'It uses too many variables'], answer: 0, why: 'fibSlow(3) is computed many times inside fibSlow(10).' },
      { q: 'What does every recursive definition need?', options: ['A base case, and calls that move towards it', 'A loop', 'Two base cases', 'A global variable'], answer: 0, why: 'Otherwise it never stops.' },
    ],
  },
  {
    id: 'gr-in-memo', module: M, title: 'Memoisation: remember every answer', minutes: 14,
    objective: 'Make any recursive function fast by storing each answer the first time it is computed.',
    why: { title: 'Work it out once', story: 'If F(30) is needed a thousand times, work it out once and remember it. A Map from n to F(n) does that. With memoisation Fibonacci takes one step per n instead of 1.6ⁿ. This idea, solving each smaller problem once, is the start of dynamic programming.' },
    math: [
      'A **memoised** function keeps a table of answers. Each new n is computed once; later calls look it up.',
      'The recursive function receives itself (self) as its first input, so its own recursive calls go through the memory too.',
      'F(80) = 23 416 728 348 467 685: instant with memoisation, centuries without.',
    ],
    predict: { question: 'How many different values does memoised fib(50) compute?', answer: '51: F(0) to F(50), each once.' },
    code: [{ append: `function memoize(f) {
  const seen = new Map()
  const g = n => {
    if (!seen.has(n)) seen.set(n, f(g, n))
    return seen.get(n)
  }
  return g
}
const fib = memoize((self, n) => (n < 2 ? n : self(n - 1) + self(n - 2)))` }],
    explain: [
      { code: 'function memoize(f) {', meaning: 'Wrap a recursive function so it remembers its answers.' },
      { code: '  const seen = new Map()', meaning: 'The table: n to answer.' },
      { code: '  const g = n => {', meaning: 'The remembering version.' },
      { code: '    if (!seen.has(n)) seen.set(n, f(g, n))', meaning: 'Not seen before: compute it, passing g so the inner calls also remember, and store it.' },
      { code: '    return seen.get(n)', meaning: 'Seen before: just look it up.' },
      { code: '  return g', meaning: 'The fast version.' },
      { code: 'const fib = memoize((self, n) => (n < 2 ? n : self(n - 1) + self(n - 2)))', meaning: 'Fibonacci, written as before but calling self.' },
    ],
    tryIt: ['fib(80)', 'fib(30) === fibSlow(30)', '[10, 20, 30].map(fib)'],
    checks: [
      { call: '[10, 20, 30].map(fib)', expect: [55, 6765, 832040], message: 'The same answers as fibSlow…' },
      { call: 'fib(70)', expect: 190392490709135, message: '…and F(70) instantly.' },
      { call: '(calls => { const sq = memoize((self, n) => { calls.push(n); return n * n }); sq(3); sq(3); sq(4); return calls })([])', expect: [3, 4], message: 'A memoised function computes each input only once.' },
    ],
    quiz: [
      { q: 'Why pass g (self) into f instead of letting f call itself by name?', options: ['So the recursive calls also use the memory', 'To save typing', 'Because of hoisting', 'It makes no difference'], answer: 0, why: 'A direct self-call would bypass the table.' },
      { q: 'When is memoisation useless?', options: ['When no input repeats', 'For recursive functions', 'For numbers', 'Always useful'], answer: 0, why: 'It saves only repeated work.' },
    ],
  },
  {
    id: 'gr-in-hanoi', module: M, title: 'The Tower of Hanoi', minutes: 16,
    objective: 'Solve the Tower of Hanoi recursively, and prove it takes 2ⁿ − 1 moves.',
    why: { title: 'Trust the recursion', story: 'Move a tower of n discs to another peg, one disc at a time, never a larger disc on a smaller one. It looks hard until you think recursively: move the top n − 1 out of the way, move the biggest disc, then move the n − 1 back on top. The smaller problem is "the same puzzle, one disc smaller", and the recursion handles it.' },
    math: [
      'Moves M(n) = M(n − 1) + 1 + M(n − 1) = 2M(n − 1) + 1, with M(0) = 0.',
      'By induction M(n) = 2ⁿ − 1: base M(0) = 0 = 2⁰ − 1; step 2(2ⁿ − 1) + 1 = 2ⁿ⁺¹ − 1.',
      'The legend\'s 64 discs need 2⁶⁴ − 1 ≈ 1.8·10¹⁹ moves: at one a second, about 585 billion years.',
    ],
    picture: HANOI,
    predict: { question: 'How many moves for 4 discs?', answer: '15 = 2⁴ − 1.' },
    code: [{ append: `function hanoi(n, from, to, spare) {
  if (n === 0) return []
  return [...hanoi(n - 1, from, spare, to), [from, to], ...hanoi(n - 1, spare, to, from)]
}` }],
    explain: [
      { code: 'function hanoi(n, from, to, spare) {', meaning: 'The moves that carry n discs from one peg to another, using the third.' },
      { code: '  if (n === 0) return []', meaning: 'No discs: nothing to do.' },
      { code: '  return [...hanoi(n - 1, from, spare, to), [from, to], ...hanoi(n - 1, spare, to, from)]', meaning: 'Park the top n − 1 on the spare, move the biggest, then bring the n − 1 across on top of it.' },
    ],
    tryIt: ['hanoi(2, "A", "C", "B")', 'hanoi(3, "A", "C", "B").length', '[1, 2, 3, 4, 5, 10].map(n => hanoi(n, 0, 2, 1).length)'],
    checks: [
      { call: 'hanoi(2, "A", "C", "B")', expect: [['A', 'B'], ['A', 'C'], ['B', 'C']], message: 'Small disc to the spare, big disc across, small disc on top.' },
      { call: '[1, 2, 3, 4, 10].map(n => hanoi(n, 0, 2, 1).length)', expect: [1, 3, 7, 15, 1023], message: '2ⁿ − 1 moves.' },
    ],
    quiz: [
      { q: 'Which recurrence counts the moves?', options: ['M(n) = 2M(n − 1) + 1', 'M(n) = M(n − 1) + 2', 'M(n) = n²', 'M(n) = M(n − 1) + M(n − 2)'], answer: 0, why: 'Two smaller towers and one big move.' },
      { q: 'Can it be done in fewer than 2ⁿ − 1 moves?', options: ['No: the biggest disc must move at least once, with all others parked, which forces the recurrence', 'Yes', 'Only for n = 3', 'Unknown'], answer: 0, why: 'The recursive solution is optimal.' },
    ],
  },
  {
    id: 'gr-in-strong', module: M, title: 'Strong induction: building from any smaller case', minutes: 14,
    objective: 'Show that every amount from 12 up can be paid with 4p and 5p stamps, and build the stamps recursively.',
    why: { title: 'Leaning on more than one domino', story: 'Sometimes P(n + 1) follows not from P(n) but from an earlier case. Every amount of postage of 12 or more can be made from 4p and 5p stamps: if n − 4 can be made, add one 4p stamp. That needs four base cases, 12 to 15, and then each amount leans on the one four below it. The proof and the recursive function are the same thing.' },
    math: [
      '**Strong induction**: if P(n₀), …, P(n₀ + k) hold, and P(n − k − 1) ⇒ P(n) (or, more generally, all earlier cases imply the next), then P(n) holds for all n ≥ n₀.',
      'Bases: 12 = 4 + 4 + 4, 13 = 4 + 4 + 5, 14 = 4 + 5 + 5, 15 = 5 + 5 + 5. Step: n ≥ 16 is (n − 4) + 4.',
      '11 cannot be made: that is why the claim starts at 12.',
    ],
    predict: { question: 'Which stamps does the recursion give for 21?', answer: '21 → 17 + 4 → 13 + 4 + 4 → 4, 4, 5, 4, 4.' },
    code: [{ append: `function stamps(n) {
  const base = { 12: [4, 4, 4], 13: [4, 4, 5], 14: [4, 5, 5], 15: [5, 5, 5] }
  if (n < 12) throw new Error('Amounts below 12 cannot always be made from 4s and 5s')
  return base[n] || [...stamps(n - 4), 4]
}` }],
    explain: [
      { code: 'function stamps(n) {', meaning: 'A list of 4s and 5s adding up to n, for n ≥ 12.' },
      { code: '  const base = { 12: [4, 4, 4], 13: [4, 4, 5], 14: [4, 5, 5], 15: [5, 5, 5] }', meaning: 'The four base cases.' },
      { code: '  if (n < 12) throw new Error(\'Amounts below 12 cannot always be made from 4s and 5s\')', meaning: 'Outside the claim.' },
      { code: '  return base[n] || [...stamps(n - 4), 4]', meaning: 'A base case, or the stamps for n − 4 plus one more 4: the inductive step.' },
    ],
    tryIt: ['stamps(21)', 'firstFailure(n => stamps(n).reduce((a, b) => a + b) === n, 12, 500)', 'stamps(11)'],
    checks: [
      { call: 'stamps(21)', expect: [4, 4, 5, 4, 4], message: '13 = 4 + 4 + 5, then two more 4s.' },
      { call: 'firstFailure(n => stamps(n).reduce((a, b) => a + b) === n && stamps(n).every(s => s === 4 || s === 5), 12, 500)', expect: null, message: 'Every amount from 12 to 500 works.' },
    ],
    quiz: [
      { q: 'Why four base cases?', options: ['The step reaches back 4, so 12, 13, 14, 15 must each start a chain', 'Tradition', 'Because 4 is a stamp', 'One would do'], answer: 0, why: '16 leans on 12, 17 on 13, and so on.' },
      { q: 'What is the largest amount that cannot be made from 4s and 5s?', options: ['11', '7', '12', '19'], answer: 0, why: 'For coprime a, b it is ab − a − b = 20 − 9 (the Frobenius number).' },
    ],
  },
  {
    id: 'gr-in-trees', module: M, title: 'Structural induction on the calculator\'s trees', minutes: 14,
    objective: 'Count the leaves and operators of a parse tree recursively, and check a fact proved by induction on trees.',
    why: { title: 'Induction on shapes', story: 'Induction works on anything built up step by step, not only on numbers. Every parse tree your calculator makes is either a leaf or an operator joining two smaller trees. Prove a fact for leaves, prove it survives joining, and it holds for every tree. Here is one: a tree of binary operators always has exactly one more leaf than it has operators.' },
    math: [
      '**Structural induction**: prove P for the smallest pieces, and prove that building a bigger piece from pieces with P gives a piece with P.',
      'Claim: leaves = operators + 1. A single number: 1 = 0 + 1. Joining trees with (L₁, O₁) and (L₂, O₂) by one operator: L₁ + L₂ = (O₁ + 1) + (O₂ + 1) = (O₁ + O₂ + 1) + 1.',
      'A function call such as sin(…) has one child, so it adds an operator but no leaf; the claim is for trees of + − * / ^ only.',
    ],
    predict: { question: 'How many leaves and operators has the tree of 1 + 2 * 3 − 4?', answer: '4 leaves (1, 2, 3, 4) and 3 operators.' },
    code: [{ append: `function treeCounts(node) {
  if (node.type === 'number' || node.type === 'name') return { leaves: 1, ops: 0 }
  if (node.type === 'call') return (c => ({ leaves: c.leaves, ops: c.ops + 1 }))(treeCounts(node.arg))
  const a = treeCounts(node.left)
  const b = treeCounts(node.right)
  return { leaves: a.leaves + b.leaves, ops: a.ops + b.ops + 1 }
}` }],
    explain: [
      { code: 'function treeCounts(node) {', meaning: 'Leaves and operators in a calculator parse tree, by recursion on its structure.' },
      { code: '  if (node.type === \'number\' || node.type === \'name\') return { leaves: 1, ops: 0 }', meaning: 'The base case: a leaf.' },
      { code: '  if (node.type === \'call\') return (c => ({ leaves: c.leaves, ops: c.ops + 1 }))(treeCounts(node.arg))', meaning: 'A function call: one more operator above its one child.' },
      { code: '  const a = treeCounts(node.left)', meaning: 'Otherwise a binary operator: count the left subtree…' },
      { code: '  const b = treeCounts(node.right)', meaning: '…and the right subtree…' },
      { code: '  return { leaves: a.leaves + b.leaves, ops: a.ops + b.ops + 1 }', meaning: '…and add them, plus this operator.' },
    ],
    tryIt: ['treeCounts(parse(tokenize("1 + 2 * 3 - 4")))', 'treeCounts(parse(tokenize("(x + 1) ^ 2 / y")))', 'treeCounts(parse(tokenize("sin(x) + 1")))'],
    checks: [
      { call: 'treeCounts(parse(tokenize("1 + 2 * 3 - 4")))', expect: { leaves: 4, ops: 3 }, message: 'Four numbers, three operators.' },
      { call: '["2", "x * y", "(a + b) * (c - d) / e", "1 - 2 - 3 - 4 - 5"].every(s => (c => c.leaves === c.ops + 1)(treeCounts(parse(tokenize(s)))))', expect: true, message: 'Leaves = operators + 1 for every tree of binary operators.' },
      { call: 'treeCounts(parse(tokenize("sin(x) + 1")))', expect: { leaves: 2, ops: 2 }, message: 'A call is an operator with one child.' },
    ],
    quiz: [
      { q: 'A tree of binary operators has 10 leaves. How many operators?', options: ['9', '10', '11', '5'], answer: 0, why: 'leaves = operators + 1.' },
      { q: 'What is the "base case" of structural induction on parse trees?', options: ['A single number or name', 'The root', 'An empty tree', 'The deepest operator'], answer: 0, why: 'The smallest trees, from which all others are built.' },
    ],
    explainBack: { prompt: 'Explain the difference between checking a claim for many n and proving it by induction, using firstFailure, induction and stamps as examples.', model: 'firstFailure tries n one at a time and can only find a counterexample: Euler\'s n² + n + 41 passes 40 checks and fails at 40, so passing many checks proves nothing. induction checks the two halves of a real proof for a sum formula: the base S(1) = term(1), and the step S(n + 1) = S(n) + term(n + 1) for every n. The step is a polynomial identity, and samePolynomial proves it by checking degree + 1 points, because two different polynomials of degree d agree in at most d places. With both halves, the dominoes argument covers every n. stamps is strong induction written as recursion: four base cases 12 to 15 and a step that leans on n − 4, so the function terminates for every n ≥ 12 and its output is the proof\'s construction. hanoi and treeCounts are the same pattern on moves and on tree shapes: solve the smaller structure, then build up.' },
  },
]
