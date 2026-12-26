# Proof techniques

The previous lesson showed that checking many cases never proves a universal claim: Euler's polynomial gave forty primes before failing. A **proof** is an argument that covers every case at once, usually infinitely many, by reasoning instead of checking. A handful of patterns cover most proofs. **Direct proof** works forward from the assumptions. **Contrapositive** proves "if not Q then not P" instead of "if P then Q". **Contradiction** assumes the claim is false and derives something impossible. **Cases** splits the infinite into finitely many kinds. **Construction** proves existence by exhibiting an example. **Invariants** prove something can never happen by finding a quantity that never changes. The computer cannot replace the reasoning, but it helps in three ways: it finds the pattern worth proving, it checks the algebra, and it can check the finitely many cases that a good proof reduces the problem to.

This lesson proves divisibility facts directly with symbolic algebra; proves statements about all integers by checking finitely many remainders; follows the contradiction proofs that √2 is irrational and that there are infinitely many primes; constructs long runs of composite numbers; and uses invariants to show that certain sliding-puzzle positions can never be reached, confirmed by exploring every reachable position.

Prerequisites: [quantifiers and specifications](#/notebook-lab?lesson=math-quantifiers), [logic and propositions](#/notebook-lab?lesson=math-logic-and-propositions) and [functions as mappings](#/notebook-lab?lesson=math-functions-as-mappings). Run the demos in order: the first one imports the libraries the rest use.

## 1. Direct proof, and what checking cannot do

A direct proof starts from what is given and reaches the conclusion by valid steps. To prove that n³ − n is divisible by 6 for every integer n, factor it: n³ − n = (n − 1)n(n + 1), a product of three consecutive integers. Among any three consecutive integers one is even and one is a multiple of 3, so the product is a multiple of 6. Every step holds for all n at once. A computer algebra system can check the algebraic step, the factorisation, symbolically, which is a proof of that step and not a numerical check. The numerical check of n = 1 to a million is then only a sanity test. The contrast matters: the polynomial n² + n + 41 passes 40 numerical checks and still fails, while a symbolic identity, once verified, holds for every n.

::: math
\[ n^3 - n = (n - 1)\,n\,(n + 1), \qquad 2 \mid (n-1)n(n+1), \quad 3 \mid (n-1)n(n+1) \;\Rightarrow\; 6 \mid n^3 - n \]
In code: factor n³ − n and n⁵ − n symbolically with SymPy, confirm each factorisation by expanding it, check the divisibility claims numerically for a million values with NumPy, and show that the analogous claim "n⁴ − n is divisible by 4" fails, with its first counterexample.
:::

Predict before running: n⁵ − n is divisible by 30 for every n. Which factor in its factorisation is responsible for the 5?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import sympy as sp
from collections import deque

n = sp.symbols("n", integer=True)
for expr in (n**3 - n, n**5 - n):
    f = sp.factor(expr)
    print(f"{expr} = {f};  expanding gives back the original: {sp.expand(f) == sp.expand(expr)}")
print("n^5 - n = (n-2)(n-1)n(n+1)(n+2) + 5(n-1)n(n+1):", sp.expand((n - 2) * (n - 1) * n * (n + 1) * (n + 2) + 5 * (n - 1) * n * (n + 1) - (n**5 - n)) == 0)

N = np.arange(-500_000, 500_001, dtype=np.int64)
print(f"\nnumerical sanity check over {len(N):,} integers:")
print("  6 | n^3 - n :", bool(np.all((N**3 - N) % 6 == 0)))
print("  30 | n^5 - n:", bool(np.all(np.array([pow(int(k), 5) - int(k) for k in N[::97]]) % 30 == 0)), "(every 97th value, exact integers)")
bad = next(k for k in range(1, 100) if (k**4 - k) % 4 != 0)
print(f"  4 | n^4 - n : fails at n = {bad}: {bad}^4 - {bad} = {bad**4 - bad}")
```

```output
n**3 - n = n*(n - 1)*(n + 1);  expanding gives back the original: True
n**5 - n = n*(n - 1)*(n + 1)*(n**2 + 1);  expanding gives back the original: True
n^5 - n = (n-2)(n-1)n(n+1)(n+2) + 5(n-1)n(n+1): True

numerical sanity check over 1,000,001 integers:
  6 | n^3 - n : True
  30 | n^5 - n: True (every 97th value, exact integers)
  4 | n^4 - n : fails at n = 2: 2^4 - 2 = 14
```

SymPy factors n³ − n as (n − 1)n(n + 1), and expanding the factorisation gives back the original exactly, so the key algebraic step is verified symbolically, for all n at once. The factorisation of n⁵ − n has no linear factor that obviously supplies a 5, but the identity n⁵ − n = (n − 2)(n − 1)n(n + 1)(n + 2) + 5(n − 1)n(n + 1), also checked symbolically, does. The first term is a product of five consecutive integers, divisible by 5 and by 6 for the same reason as before, and the second is 5 times a product of three consecutive integers, divisible by 30. So 30 divides n⁵ − n for every n. The numerical checks over a million integers agree, as they must, but they add confidence, not proof. The tempting generalisation "4 divides n⁴ − n" fails already at n = 2, where n⁴ − n = 14. Patterns found by computer suggest what to prove, and only the argument settles it.

## 2. Contrapositive and cases: remainders

To prove "if n² is even then n is even", the contrapositive is easier: if n is odd, n = 2k + 1, then n² = 4k² + 4k + 1 is odd. More generally, a statement about all integers often depends only on the remainder modulo some m, and there are only m remainders. Checking all m of them is then a complete proof by cases, not a sample. Squares give the classic example. Every square leaves remainder 0 or 1 modulo 4, so a sum of two squares leaves 0, 1 or 2, never 3. Hence no number of the form 4k + 3 is a sum of two squares, a fact about infinitely many numbers proved by checking four cases.

::: math
\[ n \equiv r \pmod m \;\Rightarrow\; n^2 \equiv r^2 \pmod m, \qquad \{n^2 \bmod 4\} = \{0, 1\} \;\Rightarrow\; a^2 + b^2 \not\equiv 3 \pmod 4 \]
In code: list the possible remainders of squares modulo 3, 4, 5 and 8 by checking every remainder; deduce which remainders a sum of two squares can have modulo 4 and of three squares modulo 8; and confirm against the actual numbers up to 200.
:::

Predict before running: which remainders modulo 8 can a sum of three squares never have?

```python type
for m in (3, 4, 5, 8):
    print(f"squares mod {m}: {sorted({(r * r) % m for r in range(m)})}")

sq4 = {(r * r) % 4 for r in range(4)}
two_sq_mod4 = sorted({(a + b) % 4 for a in sq4 for b in sq4})
print(f"\nsum of two squares mod 4 can only be {two_sq_mod4}  -> never 3 (proof by 4 cases)")
sums2 = {a * a + b * b for a in range(15) for b in range(15)}
fours = [k for k in range(200) if k % 4 == 3]
print(f"numbers below 200 that are 3 mod 4: {len(fours)}; how many are sums of two squares: {sum(k in sums2 for k in fours)}")

sq8 = {(r * r) % 8 for r in range(8)}
three_sq_mod8 = sorted({(a + b + c) % 8 for a in sq8 for b in sq8 for c in sq8})
print(f"\nsum of three squares mod 8 can only be {three_sq_mod8}  -> never 7")
sums3 = {a * a + b * b + c * c for a in range(15) for b in range(15) for c in range(15)}
not3 = [k for k in range(1, 200) if k not in sums3]
print("numbers below 200 that are NOT sums of three squares:", not3)
print("all of them have the form 4^a (8b + 7):", all(any(k % 4**a == 0 and (k // 4**a) % 8 == 7 for a in range(5)) for k in not3))
```

```output
squares mod 3: [0, 1]
squares mod 4: [0, 1]
squares mod 5: [0, 1, 4]
squares mod 8: [0, 1, 4]

sum of two squares mod 4 can only be [0, 1, 2]  -> never 3 (proof by 4 cases)
numbers below 200 that are 3 mod 4: 50; how many are sums of two squares: 0

sum of three squares mod 8 can only be [0, 1, 2, 3, 4, 5, 6]  -> never 7
numbers below 200 that are NOT sums of three squares: [7, 15, 23, 28, 31, 39, 47, 55, 60, 63, 71, 79, 87, 92, 95, 103, 111, 112, 119, 124, 127, 135, 143, 151, 156, 159, 167, 175, 183, 188, 191, 199]
all of them have the form 4^a (8b + 7): True
```

Squares modulo 4 are only 0 and 1, so sums of two squares modulo 4 are only 0, 1 and 2. That four-case check proves that none of the 50 numbers below 200 of the form 4k + 3 is a sum of two squares, and the list confirms it. Modulo 8, squares are 0, 1 and 4, and sums of three of them never reach 7. So 7, 15, 23, … are never sums of three squares. The search finds a few more exceptions, 28, 60, 92, …, and all of them are 4 times an exception. That matches Legendre's three-square theorem: n is a sum of three squares exactly when it is not of the form 4ᵃ(8b + 7). The "never" half follows from this lesson's remainder argument plus the observation that if 4n is a sum of three squares then all three are even. The "always" half is much harder. Remainder arguments are the first tool to try for any claim of the form "no integer can…", because they turn infinitely many integers into a finite table.

::: challenge Remainders of squares [easy]
Write `square_residues(m)` returning the sorted list of distinct values of r² mod m for r = 0, …, m − 1.
```python starter
def square_residues(m):
    return sorted({r % m for r in range(m)})
```
```python solution
def square_residues(m):
    return sorted({(r * r) % m for r in range(m)})
```
```python test
assert square_residues(4) == [0, 1], "Squares mod 4 are 0 or 1."
assert square_residues(8) == [0, 1, 4], "Squares mod 8 are 0, 1 or 4."
assert square_residues(7) == [0, 1, 2, 4], "Exactly half of the non-zero residues mod a prime are squares."
"SUCCESS: You listed the quadratic residues."
```
Hint: square each remainder r before reducing modulo m, and collect the results in a set.
:::

## 3. Contradiction: √2 and the primes

A proof by contradiction assumes the claim is false and derives something impossible. To prove √2 irrational, suppose √2 = p/q with p and q positive integers and q as small as possible. Then p² = 2q². A neat descent produces a smaller solution: p′ = 2q − p and q′ = p − q satisfy p′² = 2q′² whenever p² = 2q², and 0 < q′ < q because q < p < 2q. That contradicts the choice of q, so no such fraction exists. Euclid's proof that there are infinitely many primes has the same shape. Suppose p₁, …, pₖ were all the primes. Then N = p₁p₂⋯pₖ + 1 leaves remainder 1 when divided by each of them, so its prime factors are primes not on the list, a contradiction. Note that N itself need not be prime.

::: math
\[ p^2 = 2q^2 \;\Rightarrow\; (2q - p)^2 = 2(p - q)^2, \quad 0 < p - q < q; \qquad N = p_1 p_2 \cdots p_k + 1 \;\Rightarrow\; p_i \nmid N \]
In code: verify the descent identity symbolically; apply the descent map to the near-solutions p² − 2q² = ±1 (from the Pell equation) and watch it shrink them without ever reaching an exact solution; then compute the Euclid numbers p₁⋯pₖ + 1 for the first ten primes and factor them.
:::

Predict before running: is 2 × 3 × 5 × 7 × 11 × 13 + 1 = 30,031 prime?

```python type
p, q = sp.symbols("p q")
lhs = (2 * q - p) ** 2 - 2 * (p - q) ** 2
print("(2q - p)^2 - 2(p - q)^2 =", sp.factor(lhs), " so it is zero exactly when p^2 = 2q^2")

pairs = [(1, 1)]
while len(pairs) < 10:
    a, b = pairs[-1]
    pairs.append((a + 2 * b, a + b))                       # p/q -> (p + 2q)/(p + q) approaches sqrt(2)
print("\nnear-solutions p^2 - 2q^2 = ±1 and their descent:")
for a, b in pairs[-4:]:
    chain = [(a, b)]
    while chain[-1][1] > 1:
        x, y = chain[-1]
        chain.append((2 * y - x, x - y))
    print(f"  {a}/{b} (p^2 - 2q^2 = {a*a - 2*b*b:+d}) descends: " + " -> ".join(f"{x}/{y}" for x, y in chain))
print("  each step keeps p^2 - 2q^2 = ±1, never 0, and q strictly falls, so an exact solution could not exist")

primes = list(sp.primerange(2, 30))
print("\nEuclid numbers:")
for k in range(1, 11):
    N_k = math.prod(primes[:k]) + 1
    fac = sp.factorint(N_k)
    new = [f for f in fac if f not in primes[:k]]
    print(f"  p1...p{k} + 1 = {N_k:>14,} = " + " x ".join(f"{f}^{e}" if e > 1 else str(f) for f, e in fac.items())
          + f"   {'prime' if len(fac) == 1 and list(fac.values())[0] == 1 else 'composite'}; new primes: {new}")
```

```output
(2q - p)^2 - 2(p - q)^2 = -p**2 + 2*q**2  so it is zero exactly when p^2 = 2q^2

near-solutions p^2 - 2q^2 = ±1 and their descent:
  239/169 (p^2 - 2q^2 = -1) descends: 239/169 -> 99/70 -> 41/29 -> 17/12 -> 7/5 -> 3/2 -> 1/1
  577/408 (p^2 - 2q^2 = +1) descends: 577/408 -> 239/169 -> 99/70 -> 41/29 -> 17/12 -> 7/5 -> 3/2 -> 1/1
  1393/985 (p^2 - 2q^2 = -1) descends: 1393/985 -> 577/408 -> 239/169 -> 99/70 -> 41/29 -> 17/12 -> 7/5 -> 3/2 -> 1/1
  3363/2378 (p^2 - 2q^2 = +1) descends: 3363/2378 -> 1393/985 -> 577/408 -> 239/169 -> 99/70 -> 41/29 -> 17/12 -> 7/5 -> 3/2 -> 1/1
  each step keeps p^2 - 2q^2 = ±1, never 0, and q strictly falls, so an exact solution could not exist

Euclid numbers:
  p1...p1 + 1 =              3 = 3   prime; new primes: [3]
  p1...p2 + 1 =              7 = 7   prime; new primes: [7]
  p1...p3 + 1 =             31 = 31   prime; new primes: [31]
  p1...p4 + 1 =            211 = 211   prime; new primes: [211]
  p1...p5 + 1 =          2,311 = 2311   prime; new primes: [2311]
  p1...p6 + 1 =         30,031 = 59 x 509   composite; new primes: [59, 509]
  p1...p7 + 1 =        510,511 = 19 x 97 x 277   composite; new primes: [19, 97, 277]
  p1...p8 + 1 =      9,699,691 = 347 x 27953   composite; new primes: [347, 27953]
  p1...p9 + 1 =    223,092,871 = 317 x 703763   composite; new primes: [317, 703763]
  p1...p10 + 1 =  6,469,693,231 = 331 x 571 x 34231   composite; new primes: [331, 571, 34231]
```

SymPy simplifies (2q − p)² − 2(p − q)² to 2q² − p², which is zero exactly when p² = 2q². So the descent map turns any solution into a smaller one, and since positive integers cannot decrease forever, no solution exists. The near-solutions show the map at work: fractions such as 239/169, with p² − 2q² = ±1, descend through 41/29, 7/5, 3/2 to 1/1, keeping p² − 2q² = ±1 at every step. They get close to √2 but never hit it. For Euclid's argument, the first five Euclid numbers 3, 7, 31, 211 and 2,311 are prime, but 30,031 = 59 × 509 is not. Its factors, 59 and 509, are new primes, which is all the proof needs. Every Euclid number in the table has only prime factors that are missing from the list that built it, exactly as the contradiction argument guarantees. A common misreading of the proof, that p₁⋯pₖ + 1 is always prime, is refuted by the sixth line.

## 4. Construction: proving that something exists

Some existence claims are proved by building the object. "For every k there are k consecutive composite numbers" sounds surprising, since primes seem to appear regularly. But take M = (k + 1)!. Then M + 2 is divisible by 2, M + 3 by 3, and so on up to M + (k + 1), which is divisible by k + 1. That gives k consecutive composites, an explicit construction valid for every k. The construction is not efficient: the first run of k composites usually starts far below (k + 1)!. A computer can compare the guaranteed construction with the actual first occurrence, the **prime gaps**. Existence proofs can also be non-constructive, showing that something must exist without saying what it is, as the pigeonhole principle does in a later lesson.

::: math
\[ M = (k + 1)!: \quad j \mid M + j \text{ for } j = 2, \dots, k + 1 \;\Rightarrow\; M + 2, \dots, M + k + 1 \text{ are all composite} \]
In code: build the run for k = 10 and check that each number has the promised divisor; then for k = 5 to 50 compare the start of the constructed run with the start of the first actual run of k consecutive composites below 10⁶, found with a sieve.
:::

Predict before running: the construction for k = 13 starts at 14! + 2, about 87 billion. Where does the first run of 13 consecutive composites actually start?

```python type
k = 10
M = math.factorial(k + 1)
print(f"k = {k}: M = {k + 1}! = {M:,}")
for j in range(2, k + 2):
    print(f"   M + {j:2d} = {M + j:,} is divisible by {j}: {(M + j) % j == 0}")

limit = 1_000_000
sieve = np.ones(limit + 1, dtype=bool); sieve[:2] = False
for d in range(2, int(limit**0.5) + 1):
    if sieve[d]:
        sieve[d * d :: d] = False
primes_arr = np.flatnonzero(sieve)
gaps = np.diff(primes_arr)
rows = []
for k in (5, 7, 13, 17, 19, 33, 35, 43, 51):
    idx = np.flatnonzero(gaps - 1 >= k)
    first = int(primes_arr[idx[0]] + 1) if len(idx) else None
    rows.append({"k": k, "first run of k composites starts at": first, "construction (k+1)! + 2": f"{math.factorial(k + 1) + 2:.3g}"})
print(pd.DataFrame(rows).to_string(index=False))
print(f"largest gap between primes below {limit:,}: {int(gaps.max())} (after {int(primes_arr[np.argmax(gaps)])})")
```

```output
k = 10: M = 11! = 39,916,800
   M +  2 = 39,916,802 is divisible by 2: True
   M +  3 = 39,916,803 is divisible by 3: True
   M +  4 = 39,916,804 is divisible by 4: True
   M +  5 = 39,916,805 is divisible by 5: True
   M +  6 = 39,916,806 is divisible by 6: True
   M +  7 = 39,916,807 is divisible by 7: True
   M +  8 = 39,916,808 is divisible by 8: True
   M +  9 = 39,916,809 is divisible by 9: True
   M + 10 = 39,916,810 is divisible by 10: True
   M + 11 = 39,916,811 is divisible by 11: True
 k  first run of k composites starts at construction (k+1)! + 2
 5                                   24                     722
 7                                   90                4.03e+04
13                                  114                8.72e+10
17                                  524                 6.4e+15
19                                  888                2.43e+18
33                                 1328                2.95e+38
35                                 9552                3.72e+41
43                                15684                2.66e+54
51                                19610                8.07e+67
largest gap between primes below 1,000,000: 114 (after 492113)
```

The construction delivers exactly what it promises: for k = 10, each of the numbers 11! + 2 to 11! + 11 has its divisor, so all ten are composite. The table shows how wasteful it is. Thirteen consecutive composites first appear just after 113, while the construction starts near 87 billion. Runs of 33 appear around 1,300, and runs of 51 by 19,610, where the construction starts near 8 × 10⁶⁷. The actual gaps between primes grow roughly like the logarithm squared of where they occur, far slower than factorials. The construction still settles the logical question: prime gaps are unbounded, because for every k a gap of at least k exists. A proof needs only some witness, not the best one, and finding the best is a separate, often much harder, problem.

## 5. Invariants: proving impossibility

To prove that a position can never be reached, find a quantity that every allowed move preserves, an **invariant**, and show that the start and the target differ in it. In the 8-puzzle (tiles 1 to 8 sliding in a 3 × 3 frame), every move swaps the blank with a neighbouring tile. Read the tiles row by row, ignoring the blank. A horizontal move leaves that sequence unchanged, and a vertical move moves one tile past two others, so the number of **inversions** (pairs out of order) changes by 0 or ±2. Its parity is invariant. A position with the tiles in order has 0 inversions, and swapping tiles 7 and 8 gives 1, so that position can never be solved. Hence exactly half of the 9! arrangements are reachable. A breadth-first search over every reachable position confirms this, and the proof explains what the search finds.

::: math
\[ \operatorname{inv}(\pi) = \#\{i < j : \pi_i > \pi_j\}, \qquad \text{every move changes } \operatorname{inv} \text{ by } 0 \text{ or } \pm 2 \;\Rightarrow\; \operatorname{inv} \bmod 2 \text{ is invariant} \]
In code: count inversions for a few 8-puzzle positions; explore every position reachable from the solved one by breadth-first search; check that every reachable position has even inversion parity and that their number is 9!/2; find the hardest positions; and confirm that the 7–8 swap is unreachable.
:::

Predict before running: how many moves does the hardest reachable 8-puzzle position need?

```python type
def inversions(state):
    tiles = [t for t in state if t != 0]
    return sum(1 for i in range(len(tiles)) for j in range(i + 1, len(tiles)) if tiles[i] > tiles[j])

solved = (1, 2, 3, 4, 5, 6, 7, 8, 0)
swapped = (1, 2, 3, 4, 5, 6, 8, 7, 0)
neighbours = {i: [j for j in (i - 3, i + 3, i - 1, i + 1) if 0 <= j < 9 and (abs(j - i) == 3 or j // 3 == i // 3)] for i in range(9)}

dist = {solved: 0}
queue = deque([solved])
while queue:
    s = queue.popleft()
    z = s.index(0)
    for j in neighbours[z]:
        t = list(s); t[z], t[j] = t[j], t[z]; t = tuple(t)
        if t not in dist:
            dist[t] = dist[s] + 1
            queue.append(t)

print(f"positions reachable from solved: {len(dist):,};  9!/2 = {math.factorial(9) // 2:,}")
print("every reachable position has even inversion parity:", all(inversions(s) % 2 == 0 for s in dist))
print(f"7-8 swap: {inversions(swapped)} inversion, reachable: {swapped in dist}")
hardest = max(dist.values())
hard_states = [s for s, d in dist.items() if d == hardest]
print(f"hardest positions need {hardest} moves; there are {len(hard_states)} of them, e.g.")
for s in hard_states[:2]:
    print("   " + " / ".join(" ".join(str(t) if t else "_" for t in s[r * 3 : r * 3 + 3]) for r in range(3)))
counts = pd.Series(list(dist.values())).value_counts().sort_index()
print("positions by distance (every 4th):", {int(d): int(c) for d, c in counts.items() if d % 4 == 0})
```

```output
positions reachable from solved: 181,440;  9!/2 = 181,440
every reachable position has even inversion parity: True
7-8 swap: 1 inversion, reachable: False
hardest positions need 31 moves; there are 2 of them, e.g.
   8 6 7 / 2 5 4 / 3 _ 1
   6 4 7 / 8 5 _ / 3 2 1
positions by distance (every 4th): {0: 1, 4: 16, 8: 116, 12: 748, 16: 4485, 20: 16993, 24: 24047, 28: 3910}
```

Breadth-first search reaches exactly 181,440 positions from the solved one, which is 9!/2, and every one of them has an even number of inversions. The 7–8 swap has one inversion, so it is not among them, and the invariant explains why no sequence of moves, however long, will ever produce it. This is the story of Sam Loyd's famous prize for the 15-puzzle version, which nobody could claim. The search also measures difficulty. The hardest reachable positions need 31 moves, and only two positions are that far away. The search and the proof answer different questions. The search says exactly what happens in this finite puzzle. The proof says why, and it carries over to the 15-puzzle, with 16!/2 ≈ 10¹³ positions, where exhaustive search is impractical but the parity argument works unchanged. The next lesson develops the proof technique built for statements about all natural numbers: mathematical induction.

::: challenge Permutation parity [medium]
Write `parity(p)` returning 0 if the permutation p of 0, …, n − 1 (given as a list) has an even number of inversions and 1 if odd. Compute it from the cycle decomposition: the parity equals (n − number of cycles) mod 2.
```python starter
def parity(p):
    return len(p) % 2
```
```python solution
def parity(p):
    seen, cycles = set(), 0
    for start in range(len(p)):
        if start not in seen:
            cycles += 1
            x = start
            while x not in seen:
                seen.add(x); x = p[x]
    return (len(p) - cycles) % 2
```
```python test
assert parity([0, 1, 2, 3]) == 0, "The identity is even."
assert parity([1, 0, 2, 3]) == 1, "A single swap is odd."
assert parity([1, 2, 0]) == 0, "A 3-cycle is two swaps: even."
_r = random.Random(3)
for _ in range(50):
    _p = list(range(7)); _r.shuffle(_p)
    _inv = sum(1 for i in range(7) for j in range(i + 1, 7) if _p[i] > _p[j])
    assert parity(_p) == _inv % 2, "Cycle parity must match inversion parity."
"SUCCESS: You computed permutation parity."
```
Hint: a cycle of length L is L − 1 swaps, so the total number of swaps is n minus the number of cycles.
:::

## Reference: proof techniques

- Direct: work forward; symbolic algebra checks identities for all values; numerical checks are sanity tests only.
- Contrapositive: prove ¬Q → ¬P; cases: split by remainders mod m and check all m, a complete proof.
- Contradiction: assume the negation, derive the impossible; infinite descent (√2), Euclid's N = p₁⋯pₖ + 1.
- Construction: exhibit a witness, e.g. (k + 1)! + 2, …, (k + 1)! + k + 1 are composite; existence ≠ best example.
- Invariants: a quantity preserved by every move separates reachable from unreachable; 8-puzzle inversion parity, 9!/2 reachable.

As a transfer task, use an invariant to prove that a chessboard with two opposite corners removed cannot be tiled by dominoes, check it by a search on a 4 × 4 board with opposite corners removed, and then find out by search which pairs of removed squares on a 4 × 4 board do leave a tileable board. The next lesson is mathematical induction.
