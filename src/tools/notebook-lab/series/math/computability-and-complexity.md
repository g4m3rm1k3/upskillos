# Computability and complexity

Finite automata cannot count. Give a machine an unbounded tape to read and write, and in 1936 Alan Turing argued that it can then compute anything that can be computed at all. Every programming language, every processor and every computer ever built computes exactly the same functions as his simple **Turing machine**, given enough time and memory. Turing also proved, in the same paper, that some well-defined questions cannot be answered by any program, most famously whether a given program will ever stop. Among the problems that can be solved, a second divide appears, between those solvable in a number of steps that grows like a polynomial in the input size and those that seem to need exponential time. Whether the two classes are really different, the **P versus NP** question, is the most important open problem in computer science.

This lesson simulates Turing machines and finds the **busy beavers**, the longest-running small machines, by exhaustive search; proves that no program can decide halting, by diagonalisation; compares exponential search with polynomial algorithms and with checking a proposed answer; translates one hard problem into another with **reductions**; and, when exact answers are out of reach, finds **approximations** with guarantees.

Prerequisites: [automata and regular languages](#/notebook-lab?lesson=math-automata), [sets](#/notebook-lab?lesson=math-sets), [graph theory: degrees, paths and trees](#/notebook-lab?lesson=math-graph-theory) and [logic and propositions](#/notebook-lab?lesson=math-logic-and-propositions). Run the demos in order: the first one imports the libraries the rest use.

## 1. Turing machines and busy beavers

A **Turing machine** has a tape of cells, unbounded in both directions and initially blank, a head that reads one cell, and a finite set of states. Each rule says: in this state, reading this symbol, write a symbol, move one cell left or right, and switch to a new state. The machine stops when it enters the halting state. The tape is what automata lacked. It can hold a counter, a stack or a whole program, and the **Church–Turing thesis** says that anything computable by any mechanical procedure is computable this way. Small machines can behave in astonishing ways. The **busy beaver** game asks which n-state machine, started on a blank tape, runs longest before halting. For 2 states there are only 20,736 machines with two symbols, few enough to try every one. The champions for 3 and 4 states run 21 and 107 steps, the 5-state champion runs 47,176,870 steps (proved only in 2024), and the values beyond grow faster than any computable function.

::: math
\[ \delta: (\text{state}, \text{symbol}) \mapsto (\text{write}, \text{move} \in \{L, R\}, \text{next state}), \qquad S(n) = \max \{\text{steps of an } n\text{-state machine that halts}\} \]
In code: write a Turing machine simulator, run a machine that adds 1 to a binary number and check it on 0 to 300; run every 2-state machine for up to 50 steps and find the longest-running one that halts; then run the known 3- and 4-state champions and print their tapes.
:::

Predict before running: of the 20,736 two-state machines, how many steps does the longest-running one that halts take?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd

def run_tm(rules, tape_input="", max_steps=10 ** 6, blank="0", start="A", head=0):
    tape = {i: ch for i, ch in enumerate(tape_input)}
    state, steps = start, 0
    while state != "H" and steps < max_steps:
        write, move, nxt = rules[(state, tape.get(head, blank))]
        tape[head] = write
        head += 1 if move == "R" else -1
        state, steps = nxt, steps + 1
    return state == "H", steps, tape

def tape_string(tape, blank="0"):
    used = [i for i, ch in tape.items()]
    return "".join(tape.get(i, blank) for i in range(min(used), max(used) + 1)) if used else ""

increment = {("A", "0"): ("0", "R", "A"), ("A", "1"): ("1", "R", "A"), ("A", "_"): ("_", "L", "B"),
             ("B", "1"): ("0", "L", "B"), ("B", "0"): ("1", "L", "H"), ("B", "_"): ("1", "L", "H")}
halted, steps, tape = run_tm(increment, "1011", blank="_")
print(f"increment 1011: halted {halted} after {steps} steps, tape {tape_string(tape, '_').strip('_')}")
ok = all(int(tape_string(run_tm(increment, format(n, 'b'), blank='_')[2], '_').strip('_'), 2) == n + 1 for n in range(301))
print(f"adds 1 correctly for every n from 0 to 300: {ok}")

options = [(w, m, s) for w in "01" for m in "LR" for s in "ABH"]
best_steps, best_ones, halting, champions = 0, 0, 0, []
for choice in itertools.product(options, repeat=4):
    rules = dict(zip([("A", "0"), ("A", "1"), ("B", "0"), ("B", "1")], choice))
    h, st, tp = run_tm(rules, max_steps=50)
    if h:
        halting += 1
        ones = sum(ch == "1" for ch in tp.values())
        if st > best_steps:
            best_steps, champions = st, [rules]
        best_ones = max(best_ones, ones)
print(f"\nall {len(options) ** 4:,} two-state machines: {halting:,} halt within 50 steps; longest run {best_steps} steps; most 1s left {best_ones}")
print("a champion:", {f"{q}{s}": "".join(v) for (q, s), v in champions[0].items()})

bb3 = {("A", "0"): ("1", "R", "B"), ("A", "1"): ("1", "R", "H"), ("B", "0"): ("1", "L", "B"), ("B", "1"): ("0", "R", "C"),
       ("C", "0"): ("1", "L", "C"), ("C", "1"): ("1", "L", "A")}
bb4 = {("A", "0"): ("1", "R", "B"), ("A", "1"): ("1", "L", "B"), ("B", "0"): ("1", "L", "A"), ("B", "1"): ("0", "L", "C"),
       ("C", "0"): ("1", "R", "H"), ("C", "1"): ("1", "L", "D"), ("D", "0"): ("1", "R", "D"), ("D", "1"): ("0", "R", "A")}
for name, rules in (("3-state champion", bb3), ("4-state champion", bb4)):
    h, st, tp = run_tm(rules)
    print(f"{name}: halts {h} after {st} steps, {sum(ch == '1' for ch in tp.values())} ones, tape {tape_string(tp)}")
```

```output
increment 1011: halted True after 8 steps, tape 1100
adds 1 correctly for every n from 0 to 300: True

all 20,736 two-state machines: 9,784 halt within 50 steps; longest run 6 steps; most 1s left 4
a champion: {'A0': '0LB', 'A1': '0LH', 'B0': '1RA', 'B1': '1LB'}
3-state champion: halts True after 21 steps, 5 ones, tape 11111
4-state champion: halts True after 107 steps, 13 ones, tape 10111111111111
```

The increment machine walks right to the end of the number, then back left, turning trailing 1s into 0s until it can turn a 0 or a blank into 1. It adds 1 correctly for every number up to 300, with nothing but a table of six rules. Of the 20,736 two-state machines, 9,784 halt, all within a few steps, and the rest run forever, and the longest-running one that halts takes just 6 steps, leaving four 1s on the tape. That is the busy beaver value S(2) = 6, found by checking every machine. The 3-state champion runs for 21 steps and the 4-state one for 107, leaving 13 ones. Searching becomes impossible quickly. Proving that the 5-state champion's 47,176,870 steps is the maximum took a collaboration of mathematicians and computers until 2024, because every machine that has not halted must be proved to run forever. For 6 states the champion runs for more than 10↑↑15 steps, a tower of fifteen 10s, and the exact value is out of reach of mathematics.

## 2. The halting problem

Could a program look at any other program and decide whether it eventually halts? Turing proved it cannot, with a **diagonal argument** like Cantor's. Suppose halts(P) correctly answered True or False for every program P. Build a program called paradox that asks halts(paradox) and then does the opposite: loops forever if the answer is True, and stops at once if it is False. Whatever halts says about paradox is wrong, so no correct halts can exist. The argument is not about speed or cleverness. Any proposed decider, however sophisticated, gets this one program wrong. It follows that the busy beaver function cannot be computed, since knowing S(n) would decide halting for n-state machines: run them for S(n) steps. Many natural questions turn out to be undecidable in the same way, including whether two programs compute the same function, and Hilbert's tenth problem about whole-number solutions of polynomial equations. Even simple-looking questions can resist proof: nobody knows whether the **Collatz** process stops for every starting number.

::: math
\[ \text{paradox}() = \begin{cases} \text{loop forever} & \text{if } \mathrm{halts}(\text{paradox}) \\ \text{stop} & \text{otherwise} \end{cases} \;\Rightarrow\; \mathrm{halts}(\text{paradox}) \text{ is wrong either way} \]
In code: build the diagonal of a table of functions to get a function missing from the table; build the paradox program for several candidate halting deciders, run each paradox with a step budget, and compare with the decider's verdict; and run the Collatz process for every starting number up to a million.
:::

Predict before running: the Collatz process (halve if even, else 3n + 1) is run from every start up to a million. Which start takes the most steps to reach 1?

```python type
table = [lambda n: 0, lambda n: n, lambda n: n * n, lambda n: 2 ** n, lambda n: n % 3, lambda n: math.factorial(n) % 7]
diagonal = lambda n: table[n](n) + 1
print("table rows on inputs 0..5:")
for i, f in enumerate(table):
    print(f"  f{i}: {[f(n) for n in range(6)]}")
print("diagonal + 1:", [diagonal(n) for n in range(6)], "- differs from row i at input i, so it is not in the table")

def make_paradox(decider):
    def paradox(budget):
        if decider(paradox):
            steps = 0
            while True:               # loop forever; the budget only lets us watch
                steps += 1
                if steps >= budget:
                    return "still running"
        return "halted"
    return paradox

deciders = {
    "always says 'halts'": lambda prog: True,
    "always says 'loops'": lambda prog: False,
    "says 'halts' for programs with short names": lambda prog: len(prog.__name__) < 10,
    "says 'halts' if the compiled code is short": lambda prog: len(prog.__code__.co_code) < 200,
}
print()
for name, dec in deciders.items():
    p = make_paradox(dec)
    verdict = "halts" if dec(p) else "loops"
    outcome = p(budget=100_000)
    print(f"{name:45s}: predicts paradox {verdict:5s}; paradox actually {outcome}")

def collatz_steps(n):
    steps = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        steps += 1
    return steps
N = 1_000_000
steps = np.zeros(N + 1, dtype=np.int32)
for n in range(2, N + 1):
    m, k = n, 0
    while m >= n:
        m = m // 2 if m % 2 == 0 else 3 * m + 1
        k += 1
    steps[n] = k + steps[m]
print(f"\nCollatz: every start up to {N:,} reaches 1; the slowest is {int(np.argmax(steps))} with {steps.max()} steps (check: {collatz_steps(int(np.argmax(steps)))})")
```

```output
table rows on inputs 0..5:
  f0: [0, 0, 0, 0, 0, 0]
  f1: [0, 1, 2, 3, 4, 5]
  f2: [0, 1, 4, 9, 16, 25]
  f3: [1, 2, 4, 8, 16, 32]
  f4: [0, 1, 2, 0, 1, 2]
  f5: [1, 1, 2, 6, 3, 1]
diagonal + 1: [1, 2, 5, 9, 2, 2] - differs from row i at input i, so it is not in the table

always says 'halts'                          : predicts paradox halts; paradox actually still running
always says 'loops'                          : predicts paradox loops; paradox actually halted
says 'halts' for programs with short names   : predicts paradox halts; paradox actually still running
says 'halts' if the compiled code is short   : predicts paradox halts; paradox actually still running

Collatz: every start up to 1,000,000 reaches 1; the slowest is 837799 with 524 steps (check: 524)
```

The diagonal function adds 1 to the value of row i at input i, so it disagrees with every row somewhere, and no table, even an infinite one, can list all functions this way. The paradox programs apply the same idea to halting. Each decider is used by its own paradox, and in every case the prediction is wrong: told "halts", paradox loops (here it is still running when the budget runs out, and it would run forever), and told "loops", it halts at once. The two cleverer-looking deciders fare no better, because paradox is built after the decider, from the decider. Collatz shows what remains possible. Every start up to a million reaches 1, the slowest being 837,799 with 524 steps, and computers have checked starts beyond 10²⁰. But checking cases is not a proof, and no general method can settle questions of this kind automatically.

## 3. Polynomial time, exponential time and checking

Among decidable problems, the important distinction is how the running time grows with the input size n. Algorithms taking about n, n² or n³ steps form the class **P** (polynomial time), and in practice they scale to large inputs. Algorithms that try all 2ⁿ subsets or n! orderings are hopeless beyond small n: doubling the computer's speed adds just one to the n that 2ⁿ steps can handle. The class **NP** contains problems whose solutions, once found, can be **checked** in polynomial time, such as "is there a subset of these numbers adding up to T?", where a proposed subset is checked by adding it up. Every problem in P is in NP. Whether P = NP, whether every quickly checkable problem is also quickly solvable, is unknown. Subset sum is subtle. A dynamic program solves it in about n · T steps, which is fast when the target T is small but exponential in the number of digits of T, so it does not show that subset sum is in P.

::: math
\[ \text{brute force } 2^n, \qquad \text{dynamic programming } O(n T), \qquad \text{checking a proposed subset } O(n), \qquad \text{P} \subseteq \text{NP} \]
In code: tabulate how large n can be for n², n³, 2ⁿ and n! within 10¹² steps; solve subset sum by brute force for growing n, counting subsets examined; solve it for 60 numbers with a dynamic program using a bitset; check a proposed answer; and see the dynamic program's work grow when the numbers have more digits.
:::

Predict before running: a computer doing 10¹² steps per second for a year does about 3 × 10¹⁹ steps. What is the largest n for which it can examine all 2ⁿ subsets?

```python type
budget = 3.15e19
rows = []
for name, f in (("n^2", lambda n: n ** 2), ("n^3", lambda n: n ** 3), ("2^n", lambda n: 2 ** n), ("n!", lambda n: math.factorial(n))):
    lo, hi = 1, 2
    while f(hi) <= budget:                        # double until too big, then bisect
        hi *= 2
    while lo < hi:
        mid = (lo + hi + 1) // 2
        lo, hi = (mid, hi) if f(mid) <= budget else (lo, mid - 1)
    rows.append({"steps": name, "largest n in a year at 10^12 steps/s": f"{lo:,}"})
print(pd.DataFrame(rows).to_string(index=False))

def subset_sum_brute(nums, target):
    examined = 0
    for r in range(len(nums) + 1):
        for combo in itertools.combinations(range(len(nums)), r):
            examined += 1
            if sum(nums[i] for i in combo) == target:
                return list(combo), examined
    return None, examined

rng = random.Random(3)
print()
for n in (10, 14, 18):
    nums = [rng.randint(1, 1000) for _ in range(n)]
    target = sum(nums) // 2 + 1 if sum(nums) % 2 else sum(nums) // 2 + 1
    found, examined = subset_sum_brute(nums, target)
    print(f"brute force, n = {n}: {'found' if found else 'no subset'} after examining {examined:,} of {2 ** n:,} subsets")

def subset_sum_dp(nums, target):
    reachable = 1                                 # bit s is set when sum s is reachable
    for x in nums:
        reachable |= reachable << x
    return bool(reachable >> target & 1), reachable

nums60 = [rng.randint(1, 1000) for _ in range(60)]
target60 = sum(nums60) // 3 + 7
ok, bits = subset_sum_dp(nums60, target60)
print(f"\ndynamic programming, 60 numbers up to 1,000, target {target60:,}: reachable {ok}; distinct reachable sums {bin(bits).count('1'):,} (brute force would face 2^60 = {2 ** 60:.2e} subsets)")
prefix_bits = [1]                                 # reachable sums using the first i numbers, to read back a certificate
for x in nums60:
    prefix_bits.append(prefix_bits[-1] | (prefix_bits[-1] << x))
cert, t = [], target60
for i in range(60, 0, -1):
    if not (prefix_bits[i - 1] >> t & 1):
        cert.append(i - 1); t -= nums60[i - 1]
print(f"certificate: {len(cert)} numbers; checking it takes one pass: sum = {sum(nums60[i] for i in cert):,} = target {sum(nums60[i] for i in cert) == target60}")
for digits in (3, 6, 9):
    big = [rng.randint(1, 10 ** digits) for _ in range(30)]
    print(f"30 numbers with {digits} digits: the dynamic program's table has about {30 * sum(big):.2e} cells")
```

```output
steps largest n in a year at 10^12 steps/s
  n^2                        5,612,486,080
  n^3                            3,158,179
  2^n                                   64
   n!                                   20

brute force, n = 10: found after examining 342 of 1,024 subsets
brute force, n = 14: found after examining 4,316 of 16,384 subsets
brute force, n = 18: found after examining 37,008 of 262,144 subsets

dynamic programming, 60 numbers up to 1,000, target 11,515: reachable True; distinct reachable sums 33,947 (brute force would face 2^60 = 1.15e+18 subsets)
certificate: 18 numbers; checking it takes one pass: sum = 11,515 = target True
30 numbers with 3 digits: the dynamic program's table has about 4.82e+05 cells
30 numbers with 6 digits: the dynamic program's table has about 4.14e+08 cells
30 numbers with 9 digits: the dynamic program's table has about 4.06e+11 cells
```

The table shows the gulf. In a year at a trillion steps a second, an n³ algorithm handles inputs of millions, while 2ⁿ stops at n = 64 and n! at n = 20. Brute-force subset sum stops when it finds an answer, yet the number of subsets it examines still grows about tenfold for every 4 extra numbers, while the space it may have to search grows sixteenfold. The dynamic program, which keeps the set of reachable sums as the bits of one integer, settles 60 numbers in a single pass where brute force would face about 10¹⁸ subsets. Reading the answer back from the stored prefixes gives a **certificate**, a list of numbers that anyone can check against the target by adding them up, the defining property of NP. The last lines show the catch. The dynamic program's work is proportional to the sum of the numbers, so each extra 3 digits multiplies it by about a thousand. With 30-digit numbers, as in cryptography, it is as hopeless as brute force. No algorithm is known that is polynomial in the number of digits, and finding one would prove P = NP.

::: challenge Subset sum by dynamic programming [medium]
Write `can_reach(nums, target)` returning True when some subset of the positive integers `nums` (each used at most once) adds up exactly to `target`. Keep the set of sums reachable so far and extend it by each number in turn, ignoring sums above the target.
```python starter
def can_reach(nums, target):
    total = 0
    for x in sorted(nums, reverse=True):
        if total + x <= target:
            total += x
    return total == target
```
```python solution
def can_reach(nums, target):
    reachable = {0}
    for x in nums:
        reachable |= {s + x for s in reachable if s + x <= target}
    return target in reachable
```
```python test
assert can_reach([3, 34, 4, 12, 5, 2], 9) and not can_reach([3, 34, 4, 12, 5, 2], 30), "The classic example."
assert can_reach([6, 5, 5], 10), "Greedy takes 6 first and misses 5 + 5."
assert can_reach([], 0) and not can_reach([], 1), "Empty list."
import random as _random
_rng = _random.Random(8)
_nums = [_rng.randint(1, 500) for _ in range(60)]
assert can_reach(_nums, sum(_nums) - _nums[0]) and not can_reach(_nums, sum(_nums) + 1), "Sixty numbers need dynamic programming, not brute force."
"SUCCESS: You solved subset sum with dynamic programming."
```
Hint: start from {0}; for each x, add s + x for every reachable s, keeping only sums up to the target.
:::

## 4. Reductions and NP-completeness

A **reduction** translates instances of one problem into instances of another so that the answers agree. If problem A reduces to problem B quickly, then a fast algorithm for B would give one for A, so B is at least as hard as A. In 1971 Cook and Levin proved that every problem in NP reduces to Boolean satisfiability, making SAT **NP-complete**, and Karp soon showed 21 more problems to be NP-complete by reductions, including clique, vertex cover, Hamiltonian cycle and subset sum. A fast algorithm for any one of them would give fast algorithms for all of NP. Some reductions are simple. A set of vertices is **independent** (no edges inside it) exactly when the remaining vertices form a **vertex cover** (touching every edge), and exactly when it is a **clique** in the complement graph. A graph has a Hamiltonian cycle exactly when the travelling salesman tour with cost 1 on its edges and 2 on non-edges costs exactly n.

::: math
\[ \alpha(G) = n - \tau(G) = \omega(\bar{G}), \qquad G \text{ Hamiltonian} \iff \text{TSP}(w) = n, \quad w_{uv} = \begin{cases} 1 & uv \in E \\ 2 & uv \notin E \end{cases} \]
In code: on 40 random graphs with 12 vertices, compute the largest independent set, the smallest vertex cover and the largest clique of the complement by brute force and check the identities; then decide Hamiltonicity of 30 random graphs both directly and through the travelling-salesman reduction.
:::

Predict before running: in a random 12-vertex graph where each edge appears with probability ½, how large is the largest independent set, roughly?

```python type
def random_graph(n, p, rng):
    return {(u, v) for u in range(n) for v in range(u + 1, n) if rng.random() < p}

def brute_sizes(n, edges):
    best_ind = best_clique_comp = 0
    best_cover = n
    for mask in range(1 << n):
        members = [v for v in range(n) if mask >> v & 1]
        inside = sum((u, v) in edges for u, v in itertools.combinations(members, 2))
        if inside == 0:
            best_ind = max(best_ind, len(members))
            best_clique_comp = max(best_clique_comp, len(members))    # no edges of G inside = all edges of the complement
        if all(mask >> u & 1 or mask >> v & 1 for u, v in edges):
            best_cover = min(best_cover, len(members))
    return best_ind, best_cover, best_clique_comp

rng4 = random.Random(4)
rows, ok = [], 0
for t in range(40):
    E = random_graph(12, 0.5, rng4)
    a, tau, w = brute_sizes(12, E)
    ok += a == 12 - tau == w
    if t < 5:
        rows.append({"edges": len(E), "largest independent set": a, "smallest vertex cover": tau, "largest clique in complement": w})
print(pd.DataFrame(rows).to_string(index=False))
print(f"alpha = n - tau = omega(complement) on all 40 graphs: {ok == 40}")

def held_karp_tsp(w):
    n = len(w)
    INF = float("inf")
    dp = [[INF] * n for _ in range(1 << n)]
    dp[1][0] = 0
    for S in range(1, 1 << n, 2):
        for j in range(n):
            if dp[S][j] == INF:
                continue
            for k in range(n):
                if not S >> k & 1:
                    T = S | 1 << k
                    dp[T][k] = min(dp[T][k], dp[S][j] + w[j][k])
    full = (1 << n) - 1
    return min(dp[full][j] + w[j][0] for j in range(1, n))

def hamiltonian(n, edges):
    adj = [[(min(u, v), max(u, v)) in edges for v in range(n)] for u in range(n)]
    reach = [0] * (1 << n); reach[1] = 1
    for S in range(1, 1 << n, 2):
        for j in range(n):
            if reach[S] >> j & 1:
                for k in range(n):
                    if adj[j][k] and not S >> k & 1:
                        reach[S | 1 << k] |= 1 << k
    return any(reach[(1 << n) - 1] >> j & 1 and adj[j][0] for j in range(n))

agree, ham_count = 0, 0
for t in range(30):
    n = 9
    E = random_graph(n, 0.5, rng4)
    w = [[0 if u == v else (1 if (min(u, v), max(u, v)) in E else 2) for v in range(n)] for u in range(n)]
    h = hamiltonian(n, E)
    ham_count += h
    agree += h == (held_karp_tsp(w) == n)
print(f"\n30 random graphs on 9 vertices: {ham_count} Hamiltonian; TSP reduction agrees on {agree} of 30")
```

```output
 edges  largest independent set  smallest vertex cover  largest clique in complement
    34                        4                      8                             4
    44                        3                      9                             3
    24                        5                      7                             5
    32                        5                      7                             5
    30                        5                      7                             5
alpha = n - tau = omega(complement) on all 40 graphs: True

30 random graphs on 9 vertices: 20 Hamiltonian; TSP reduction agrees on 30 of 30
```

In random 12-vertex graphs with half of all possible edges, the largest independent set has only about 4 vertices, and the smallest vertex cover the other 8. On all 40 graphs the three numbers fit the identities exactly: the complement of an independent set is a vertex cover, and an independent set in a graph is a clique in its complement. So an algorithm for any one of the three problems solves the others, and all three are NP-complete together. The travelling-salesman reduction agrees with the direct Hamiltonicity test on all 30 graphs, 20 of which are Hamiltonian: a tour of cost exactly 9 uses only edges of the graph and is a Hamiltonian cycle, while any tour forced through a non-edge costs more. Translations like these are how the NP-completeness of thousands of problems in scheduling, routing, packing and biology has been established, each a chain of reductions back to SAT.

## 5. Approximation: good answers with guarantees

NP-completeness does not mean that hard problems are hopeless in practice. If an exact answer is out of reach, an **approximation algorithm** runs in polynomial time and comes with a proven bound on how far from optimal it can be. For vertex cover, repeatedly take any edge with both ends uncovered and add both ends to the cover. The chosen edges share no vertices, a matching, and any cover must contain at least one end of each, so the result is at most twice the optimum, a **2-approximation**. For the travelling salesman problem with distances in the plane, a simple greedy tour is usually within about 25% of optimal, and local improvement by **2-opt**, which reverses a segment of the tour whenever that removes a crossing, usually brings it within a few percent. Some problems resist even approximation: unless P = NP, no polynomial algorithm approximates the largest clique within any constant factor.

::: math
\[ |C_{\text{matching}}| = 2|M| \le 2\,\tau(G), \qquad \text{tour}_{\text{2-opt}} \le \text{tour}_{\text{greedy}}, \qquad \text{ratio} = \frac{\text{algorithm}}{\text{optimum}} \ge 1 \]
In code: compare the matching-based vertex cover with the true minimum on 50 random graphs with 16 vertices; then, for 30 random sets of 10 cities, compare nearest-neighbour tours and 2-opt-improved tours with the exact optimum from the Held–Karp dynamic program.
:::

Predict before running: the matching method is guaranteed to be within a factor of 2. How close is it on average for random graphs?

```python type
def matching_cover(edges):
    cover = set()
    for u, v in sorted(edges):
        if u not in cover and v not in cover:
            cover |= {u, v}
    return cover

def min_cover_size(n, edges):
    masks = np.arange(1 << n)
    ok = np.ones(1 << n, dtype=bool)
    for u, v in edges:
        ok &= ((masks >> u) & 1 | (masks >> v) & 1).astype(bool)
    sizes = np.array([bin(m).count("1") for m in range(1 << n)])
    return int(sizes[ok].min())

rng5 = random.Random(5)
ratios = []
for _ in range(50):
    E = random_graph(16, 0.25, rng5)
    approx = matching_cover(E)
    assert all(u in approx or v in approx for u, v in E)
    ratios.append(len(approx) / min_cover_size(16, E))
print(f"vertex cover on 50 random graphs: approximation / optimum averages {np.mean(ratios):.3f}, worst {max(ratios):.3f} (guarantee 2)")

def tour_length(tour, D):
    return sum(D[tour[i], tour[(i + 1) % len(tour)]] for i in range(len(tour)))
def nearest_neighbour(D):
    n, tour = len(D), [0]
    while len(tour) < n:
        last = tour[-1]
        tour.append(min((j for j in range(n) if j not in tour), key=lambda j: D[last, j]))
    return tour
def two_opt(tour, D):
    improved = True
    while improved:
        improved = False
        for i in range(1, len(tour) - 1):
            for j in range(i + 1, len(tour)):
                new = tour[:i] + tour[i:j + 1][::-1] + tour[j + 1:]
                if tour_length(new, D) < tour_length(tour, D) - 1e-12:
                    tour, improved = new, True
    return tour

rng6 = np.random.default_rng(6)
nn_ratio, opt2_ratio = [], []
for _ in range(30):
    pts = rng6.random((10, 2))
    D = np.sqrt(((pts[:, None, :] - pts[None, :, :]) ** 2).sum(axis=2))
    best = held_karp_tsp(D.tolist())
    nn = nearest_neighbour(D)
    nn_ratio.append(tour_length(nn, D) / best)
    opt2_ratio.append(tour_length(two_opt(nn, D), D) / best)
print(f"TSP, 30 random sets of 10 cities: nearest neighbour averages {np.mean(nn_ratio):.3f} x optimal (worst {max(nn_ratio):.3f});"
      f" after 2-opt {np.mean(opt2_ratio):.3f} (worst {max(opt2_ratio):.3f}); 2-opt found the optimum in {sum(r < 1 + 1e-9 for r in opt2_ratio)} of 30")
```

```output
vertex cover on 50 random graphs: approximation / optimum averages 1.551, worst 1.778 (guarantee 2)
TSP, 30 random sets of 10 cities: nearest neighbour averages 1.088 x optimal (worst 1.320); after 2-opt 1.007 (worst 1.092); 2-opt found the optimum in 24 of 30
```

The matching method always produces a valid cover, and on random graphs it averages 1.55 times the optimum, with the worst case at 1.78, below the guarantee of 2 as the proof requires. Its strength is the guarantee: no input can make it worse than twice the optimum, which heuristics without proofs cannot promise. For the travelling salesman, nearest-neighbour tours are on average 9% longer than optimal, and 32% longer in the worst case, because the greedy walk strands distant cities and has to return for them. Applying 2-opt removes crossings and brings the average to within 0.7% of optimal, finding the exact optimum in 24 of the 30 instances. Real route planners combine such local improvements with smarter search and solve instances with tens of thousands of cities to within a fraction of a percent. The theory of NP-completeness explains why perfect, guaranteed-fast answers are not expected, and the practice of approximation explains why that rarely stops anyone. The next lesson moves from deterministic machines to random processes: Markov chains.

## Reference: computability and complexity

- Turing machine: finite rules, unbounded tape; Church–Turing thesis. Busy beaver S(2) = 6, S(3) = 21, S(4) = 107, S(5) = 47,176,870; S(n) is uncomputable.
- Halting problem undecidable by diagonalisation; so are program equivalence and Hilbert's tenth problem.
- P: polynomial time; NP: answers checkable in polynomial time; P ⊆ NP, P = NP unknown. Subset sum DP O(nT) is pseudo-polynomial.
- Reductions: A ≤ B means B is at least as hard; SAT is NP-complete (Cook–Levin); α = n − τ = ω(Ḡ); Hamiltonian cycle reduces to TSP.
- Approximation: matching gives a 2-approximate vertex cover; nearest neighbour plus 2-opt for TSP; some problems cannot be approximated unless P = NP.

As a transfer task, take a scheduling problem from your own life, such as fitting tasks of given durations into two equal working days, recognise it as subset sum or partition, solve a realistic instance with the dynamic program, and then make the durations precise to the second instead of to the hour and watch the dynamic program's work grow. The next lesson is Markov chains.
