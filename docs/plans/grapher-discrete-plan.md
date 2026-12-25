# Grapher Lab, Phase D: discrete mathematics

Status: **complete** (2026-12-24, 45 modules, 387 steps; the Graphs page shipped as 1.8 Networks, since 1.2 is already Graphs). Builds on [grapher-physics-plan.md](grapher-physics-plan.md) (37 modules, 321 steps). Progress: [the status doc](../status/grapher-discrete-status.md).

## What the owner asked for

"Make sure we have discrete math covered as well", on top of the masterclass (Calc 1 and 2, linear algebra, multivariable, ODEs) and the physics thread. Before this phase the lab touched discrete maths only in place value and bases (Module 1), sequences and series (16) and the Module 37 extras.

## Coverage

The standard first course (the topics of Rosen's *Discrete Mathematics and Its Applications*, chapters 1–10), each built as code the learner writes, the same way as the rest of the lab: 3–15 lines a step, predict → type → try → check, every line explained, checks that pass on the reference and fail before the step.

| Module | Topic | The learner builds | Ties back to |
|---|---|---|---|
| 38 | Logic and truth tables | a second little language: tokenizer and parser for `not`, `and`, `or`, `->`, `<->`; truth tables; tautologies; equivalence (De Morgan); valid arguments | Modules 1–2: the same recursive descent, a new grammar; binary counting lists the rows |
| 39 | Sets, relations and functions | sets as sorted lists; union, intersection, difference; power set; Cartesian product; relation properties; equivalence classes; one-to-one and onto | power set rows are binary numerals |
| 40 | Number theory and cryptography | divisibility, Euclid's algorithm with its steps, Bézout coefficients, the sieve, prime factors, modular arithmetic, fast powers, inverses, a working toy RSA | `toBase` (37), integer division |
| 41 | Induction and recursion | recursive definitions, testing a claim for many n versus proving it, the induction step checked as a polynomial identity, strong induction (prime factors), Tower of Hanoi, memoisation | the parser is recursive; `sumOf` (37) |
| 42 | Counting | product and sum rules, permutations, combinations, Pascal's triangle, the binomial theorem, pigeonhole, inclusion–exclusion, stars and bars | binomial coefficients equal `taylorCoefficients` of (1 + x)ⁿ (17) |
| 43 | Discrete probability | sample spaces by listing, two dice, expectation and variance, conditional probability and Bayes, the binomial distribution, the birthday problem, Monte Carlo against exact | `noise` (22), `nCr` (42) |
| 44 | Recurrences and generating functions | iterating a recurrence, the characteristic equation (Binet's formula for Fibonacci), Fibonacci by matrix powers, divide and conquer counts, generating functions read with `taylorCoefficients` | `polyRoots` (37), `matPower`/eigenvalues (23), the ODE characteristic equation (32) |
| 45 | Graphs and trees | adjacency lists and matrices, the handshake lemma, drawing a graph, BFS distances, connected components, walks counted by Aᵏ, Dijkstra, Euler circuits, Kruskal's spanning tree, greedy colouring, the parse tree drawn as a tree | `matMul` (19), the Matrix page |

## The calculator gains

- **Commands**: `gcd`, `lcm`, `mod`, `powmod`, `factor`, `isPrime`, `nCr`, `nPr`, `fib`, `table` (a truth table for a logic formula).
- **Page 1.7 Logic**: type a formula, see its truth table, whether it is a tautology or contradiction, and test two formulas for equivalence.
- **Page 1.8 Graphs**: type edges (`A-B 4`), see the graph drawn, run BFS, Dijkstra, a spanning tree or a colouring with the learner's functions, results highlighted.
- Help topics with loadable examples for each, problems with worked solutions, review generators.

## Order of work

| Phase | Content |
|---|---|
| D1 | Modules 38–39 |
| D2 | Modules 40–41 |
| D3 | Modules 42–43 |
| D4 | Modules 44–45 |
| D5 | Commands, Logic and Graphs pages, help topics |
| D6 | Problems, solutions, generators for all of D1–D4 |
| D7 | Whole-lab review: tests, both themes, two window sizes, keyboard |
