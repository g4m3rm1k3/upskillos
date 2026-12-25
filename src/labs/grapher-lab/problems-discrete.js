// Discrete-maths problems for Modules 38–45. Same habit as problems.js: work by hand first, then
// check with the console call, which uses the functions the module's steps built (or with the
// Calculator page line). problems.js appends these to PROBLEMS.
const t = String.raw

const MOD = {
  logic: 'Logic: truth tables and valid arguments', sets: 'Sets, relations and functions',
  integers: 'Number theory and cryptography', recursion: 'Induction and recursion', counting: 'Counting',
  probability: 'Discrete probability', recurrences: 'Recurrences and generating functions', graphs: 'Graphs and trees',
}

const ROADS = 'A-B 7, A-C 9, A-F 14, B-C 10, B-D 15, C-D 11, C-F 2, D-E 6, E-F 9'

export const DISCRETE_PROBLEMS = [
  { id: 'p-d-lg-rows', module: MOD.logic, prompt: t`How many rows does the truth table of (p → q) ∧ (r ∨ s) have? Check: \`truthTable("(p -> q) and (r or s)").rows.length\`.`, answer: 16, console: 'truthTable("(p -> q) and (r or s)").rows.length' },
  { id: 'p-d-lg-chain', module: MOD.logic, prompt: t`In how many of the 8 rows is (p → q) ∧ (q → r) true? Check: \`truthTable("(p -> q) and (q -> r)").rows.filter(r => r.value).length\`.`, answer: 4, console: 'truthTable("(p -> q) and (q -> r)").rows.filter(r => r.value).length' },
  { id: 'p-d-lg-counter', module: MOD.logic, prompt: t`The argument "p or q; p; therefore not q". In how many rows are both premises true and the conclusion false? Check on the Logic page, or: \`counterexample(["p or q", "p"], "not q")\`.`, answer: 1, console: 'truthRows(["p", "q"]).filter(row => evalLogic(parseLogic("p or q"), row) && row.p && !evalLogic(parseLogic("not q"), row)).length' },

  { id: 'p-d-st-power', module: MOD.sets, prompt: t`How many subsets does {1, 2, 3, 4, 5} have, counting ∅ and the whole set? Check: \`powerSet([1, 2, 3, 4, 5]).length\`.`, answer: 32, console: 'powerSet([1, 2, 3, 4, 5]).length' },
  { id: 'p-d-st-union', module: MOD.sets, prompt: t`A is the even numbers from 1 to 20 and B the multiples of 3 from 1 to 20. How many elements has A ∪ B? Use |A| + |B| − |A ∩ B|. Check: \`union([2, 4, 6, 8, 10, 12, 14, 16, 18, 20], [3, 6, 9, 12, 15, 18]).length\`.`, answer: 13, console: 'union([2, 4, 6, 8, 10, 12, 14, 16, 18, 20], [3, 6, 9, 12, 15, 18]).length' },
  { id: 'p-d-st-classes', module: MOD.sets, prompt: t`On {0, 1, …, 11}, call a and b related when a − b is a multiple of 4. How many equivalence classes are there? Check: \`classesOf(relationFrom(A, (a, b) => (a - b) % 4 === 0), A).length\` with A = [0, …, 11].`, answer: 4, console: '(A => classesOf(relationFrom(A, (a, b) => (a - b) % 4 === 0), A).length)([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])' },

  { id: 'p-d-nt-gcd', module: MOD.integers, prompt: t`Find gcd(1071, 462) by Euclid's algorithm. Check on the Calculator page: \`gcd(1071, 462)\`.`, answer: 21, open: { page: 'calculator', line: 'gcd(1071, 462)' } },
  { id: 'p-d-nt-inverse', module: MOD.integers, prompt: t`Find the inverse of 7 modulo 26: the x in 0…25 with 7x ≡ 1 (mod 26). Check: \`modInverse(7, 26)\`.`, answer: 15, console: 'modInverse(7, 26)' },
  { id: 'p-d-nt-rsa', module: MOD.integers, prompt: t`Toy RSA with p = 5, q = 11 and e = 3. What is the private exponent d? Check: \`rsaKeys(5, 11, 3).d\`.`, answer: 27, console: 'rsaKeys(5, 11, 3).d' },
  { id: 'p-d-nt-powmod', module: MOD.integers, prompt: t`What is $2^{100} \bmod 13$? Use $2^{12} \equiv 1$ (Fermat). Check on the Calculator page: \`powmod(2, 100, 13)\`.`, answer: 3, open: { page: 'calculator', line: 'powmod(2, 100, 13)' } },

  { id: 'p-d-rc-hanoi', module: MOD.recursion, prompt: t`How many moves does the Tower of Hanoi take with 6 discs? Check: \`hanoi(6, "A", "C", "B").length\`.`, answer: 63, console: 'hanoi(6, "A", "C", "B").length' },
  { id: 'p-d-rc-calls', module: MOD.recursion, prompt: t`fibSlow(n) calls itself for n − 1 and n − 2 until n < 2. How many calls in all does fibSlow(10) make, the first included? Check: \`countCalls(10)\`.`, answer: 177, console: 'countCalls(10)' },
  { id: 'p-d-rc-stamps', module: MOD.recursion, prompt: t`stamps(23) makes 23 from 4s and 5s by strong induction. How many 5s does it use? Check: \`stamps(23)\`.`, answer: 3, console: 'stamps(23).filter(s => s === 5).length' },

  { id: 'p-d-ct-committee', module: MOD.counting, prompt: t`How many ways can a committee of 3 be chosen from 10 people? Check on the Calculator page: \`nCr(10, 3)\`.`, answer: 120, open: { page: 'calculator', line: 'nCr(10, 3)' } },
  { id: 'p-d-ct-level', module: MOD.counting, prompt: t`How many different arrangements of the letters of LEVEL are there? Check: \`setOf(arrangements([..."LEVEL"]).map(a => a.join(""))).length\`.`, answer: 30, console: 'setOf(arrangements([..."LEVEL"]).map(a => a.join(""))).length' },
  { id: 'p-d-ct-sieve', module: MOD.counting, prompt: t`How many of the numbers 1 to 100 are divisible by 2, 3 or 5? Use inclusion–exclusion. Check: \`divisibleByAny(100, [2, 3, 5])\`.`, answer: 74, console: 'divisibleByAny(100, [2, 3, 5])' },
  { id: 'p-d-ct-sweets', module: MOD.counting, prompt: t`In how many ways can 10 identical sweets be shared among 4 children (some may get none)? Check: \`sharings(10, 4)\`.`, answer: 286, console: 'sharings(10, 4)' },

  { id: 'p-d-pb-dice', module: MOD.probability, prompt: t`Two fair dice are rolled. What is the probability that the total is 8? Check: \`chance(allChoices([D, D]), ([a, b]) => a + b === 8)\` with D = [1, …, 6].`, answer: 5 / 36, tolerance: 1e-9, console: '(D => chance(allChoices([D, D]), ([a, b]) => a + b === 8))([1, 2, 3, 4, 5, 6])' },
  { id: 'p-d-pb-bayes', module: MOD.probability, prompt: t`1% of people have a condition. A test catches 90% of cases but also flags 5% of healthy people. Someone tests positive: what is the probability they have it? Check: \`bayes(0.01, 0.9, 0.05)\`.`, answer: 0.009 / 0.0585, tolerance: 1e-6, console: 'bayes(0.01, 0.9, 0.05)' },
  { id: 'p-d-pb-mean', module: MOD.probability, prompt: t`A biased coin lands heads with probability 0.3. What is the expected number of heads in 10 tosses? Check: \`expectation(binomialDist(10, 0.3))\`.`, answer: 3, tolerance: 1e-9, console: 'expectation(binomialDist(10, 0.3))' },
  { id: 'p-d-pb-birthday', module: MOD.probability, prompt: t`In a room of 23 people, what is the probability that two share a birthday (365 equally likely days)? Check: \`birthday(23)\`.`, answer: 0.5072972343, tolerance: 1e-6, console: 'birthday(23)' },

  { id: 'p-d-rr-closed', module: MOD.recurrences, prompt: t`$a_n = 5a_{n-1} - 6a_{n-2}$ with $a_0 = 0$, $a_1 = 1$. Find $a_6$ from the closed form. Check: \`linearRecurrence([5, -6], [0, 1], 7)[6]\`.`, answer: 665, console: 'linearRecurrence([5, -6], [0, 1], 7)[6]' },
  { id: 'p-d-rr-merge', module: MOD.recurrences, prompt: t`Merge sort's comparisons satisfy T(n) = 2T(n/2) + n with T(1) = 0. What is T(64)? Check: \`divideAndConquer(2, 2, n => n, 64)\`.`, answer: 384, console: 'divideAndConquer(2, 2, n => n, 64)' },
  { id: 'p-d-rr-coins', module: MOD.recurrences, prompt: t`How many ways can you make 12p from 1p, 2p and 5p coins? Check: \`coinWays([1, 2, 5], 12)\`.`, answer: 13, console: 'coinWays([1, 2, 5], 12)' },
  { id: 'p-d-rr-fib', module: MOD.recurrences, prompt: t`Use $\begin{pmatrix}1&1\\1&0\end{pmatrix}^{40}$ to find F(40). Check: \`matrixPower([[1, 1], [1, 0]], 40)[0][1]\`.`, answer: 102334155, console: 'matrixPower([[1, 1], [1, 0]], 40)[0][1]' },

  { id: 'p-d-gt-handshake', module: MOD.graphs, prompt: t`A graph's five nodes have degrees 4, 3, 3, 2 and 2. How many edges does it have? Check with one such graph: \`graphFrom("A-B, A-C, A-D, A-E, B-C, B-D, C-E").edges.length\`.`, answer: 7, console: 'graphFrom("A-B, A-C, A-D, A-E, B-C, B-D, C-E").edges.length' },
  { id: 'p-d-gt-shortest', module: MOD.graphs, prompt: t`Roads: ${ROADS}. What is the shortest distance from A to E? Check on the Networks page, or: \`dijkstra(graphFrom("${ROADS}"), "A").E\`.`, answer: 20, console: `dijkstra(graphFrom("${ROADS}"), "A").E` },
  { id: 'p-d-gt-mst', module: MOD.graphs, prompt: t`Same roads: ${ROADS}. What is the total length of the cheapest network joining all six towns? Check: \`kruskal(graphFrom("${ROADS}"))\`.`, answer: 33, console: `kruskal(graphFrom("${ROADS}")).reduce((s, e) => s + e.weight, 0)` },
  { id: 'p-d-gt-walks', module: MOD.graphs, prompt: t`In the square A–B–C–D–A, how many walks of exactly 4 steps start and end at A? Check: \`walks(graphFrom("A-B, B-C, C-D, D-A"), 4)[0][0]\`.`, answer: 8, console: 'walks(graphFrom("A-B, B-C, C-D, D-A"), 4)[0][0]' },
]
