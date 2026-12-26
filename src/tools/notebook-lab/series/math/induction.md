# Mathematical induction

Many statements are about every natural number: a formula for the sum of the first n squares, a bound on the running time of an algorithm for inputs of every size, a claim that every number can be written in some form. Checking cases never finishes. **Mathematical induction** finishes in two steps. Prove the statement for a starting value, the **base case**. Then prove that whenever it holds for some n, it also holds for n + 1, the **inductive step**. Like a line of dominoes, the first one falls and each one knocks over the next, so all of them fall. The inductive step is an implication P(n) → P(n + 1) proved for a general n, so it covers infinitely many cases with one argument. Induction is also the logic behind recursion and loop invariants, so programmers use it whenever they argue that code is correct.

This lesson discovers sum formulas by computation and proves them by induction with symbolic algebra; proves inequalities that start holding only from some point; uses **strong induction**, which may assume all earlier cases, on stamps and on Fibonacci representations; proves the correctness and running time of recursive algorithms; and dissects inductions that go wrong, either because the step breaks at one place or because the base case is false.

Prerequisites: [proof techniques](#/notebook-lab?lesson=math-proof-techniques), [recurrences](#/notebook-lab?lesson=math-recurrences) and [quantifiers and specifications](#/notebook-lab?lesson=math-quantifiers). Run the demos in order: the first one imports the libraries the rest use.

## 1. Guess, then prove: sums of powers

The sum 1 + 2 + ⋯ + n equals n(n + 1)/2. To prove it by induction, check n = 1 (1 = 1·2/2), then assume S(n) = n(n + 1)/2 and add the next term: S(n) + (n + 1) = n(n + 1)/2 + (n + 1) = (n + 1)(n + 2)/2, which is the formula for n + 1. Induction proves formulas but does not find them. A computer can find them: the sum of k-th powers is a polynomial of degree k + 1 in n, so computing the first k + 2 sums and fitting the unique polynomial through them gives the candidate formula. Then the inductive step becomes a symbolic identity that SymPy can check: formula(n) + (n + 1)ᵏ − formula(n + 1) must simplify to zero.

::: math
\[ \sum_{i=1}^n i = \frac{n(n+1)}{2}, \qquad \sum_{i=1}^n i^2 = \frac{n(n+1)(2n+1)}{6}, \qquad \text{step: } F(n) + (n+1)^k = F(n+1) \text{ as polynomials} \]
In code: for k = 1 to 5, compute the first k + 2 sums of k-th powers, fit the interpolating polynomial with SymPy, then prove the formula by checking the base case and verifying the inductive step symbolically; finally test each formula at n = 1000 against a direct sum.
:::

Predict before running: the sum of cubes 1³ + ⋯ + n³ has a famously simple formula. What is it, in terms of the sum 1 + ⋯ + n?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import sympy as sp

n = sp.symbols("n", integer=True, positive=True)
formulas = {}
for k in range(1, 6):
    points = [(m, sum(i**k for i in range(1, m + 1))) for m in range(1, k + 3)]
    F = sp.factor(sp.interpolate(points, n))
    base = F.subs(n, 1) == 1
    step = sp.simplify(F + (n + 1) ** k - F.subs(n, n + 1)) == 0
    check = F.subs(n, 1000) == sum(i**k for i in range(1, 1001))
    formulas[k] = F
    print(f"sum of i^{k}: {F}")
    print(f"     base case n=1: {base};  inductive step F(n) + (n+1)^{k} = F(n+1): {step};  n=1000 check: {check}")
print("\nsum of cubes equals (sum of i)^2:", sp.simplify(formulas[3] - formulas[1] ** 2) == 0)
```

```output
sum of i^1: n*(n + 1)/2
     base case n=1: True;  inductive step F(n) + (n+1)^1 = F(n+1): True;  n=1000 check: True
sum of i^2: n*(n + 1)*(2*n + 1)/6
     base case n=1: True;  inductive step F(n) + (n+1)^2 = F(n+1): True;  n=1000 check: True
sum of i^3: n**2*(n + 1)**2/4
     base case n=1: True;  inductive step F(n) + (n+1)^3 = F(n+1): True;  n=1000 check: True
sum of i^4: n*(n + 1)*(2*n + 1)*(3*n**2 + 3*n - 1)/30
     base case n=1: True;  inductive step F(n) + (n+1)^4 = F(n+1): True;  n=1000 check: True
sum of i^5: n**2*(n + 1)**2*(2*n**2 + 2*n - 1)/12
     base case n=1: True;  inductive step F(n) + (n+1)^5 = F(n+1): True;  n=1000 check: True

sum of cubes equals (sum of i)^2: True
```

For each power the interpolated polynomial is the candidate formula, and the two halves of the induction both check out. The base case is a single substitution, and the inductive step, F(n) + (n + 1)ᵏ = F(n + 1), is verified as an identity between polynomials, for every n at once. The fit itself proved nothing: a polynomial through k + 2 points could in principle fail at the next point. It was the symbolic step that made the formula certain, and the check at n = 1000 is only a sanity test. The sum of cubes comes out as n²(n + 1)²/4, the square of the sum of the first n numbers, Nicomachus's theorem. The higher sums grow in complexity, and the pattern of their coefficients leads to the Bernoulli numbers. The workflow, guess by computation and then prove by induction with algebra checked symbolically, is the standard way such formulas are found today.

## 2. Inequalities that start late

Induction can start anywhere. The claim 2ⁿ > n² is false for n = 2, 3 and 4 (4 = 4, 8 < 9, 16 = 16) but true from n = 5 on. The inductive step shows where the threshold comes from. If 2ⁿ > n², then 2ⁿ⁺¹ = 2·2ⁿ > 2n², and 2n² ≥ (n + 1)² holds whenever n² ≥ 2n + 1, which is from n = 3 on. So the step works from n = 3, but the base case first holds at n = 5, and the induction proves the claim for all n ≥ 5. Both parts are needed. The step alone would "prove" the false claims at 3 and 4 if a false base were accepted, and a true base with no valid step proves nothing beyond it.

::: math
\[ 2^n > n^2 \;\Rightarrow\; 2^{n+1} > 2n^2 \ge (n+1)^2 \quad \text{when } n^2 - 2n - 1 \ge 0, \text{ i.e. } n \ge 3; \qquad \text{base } n = 5: 32 > 25 \]
In code: find where 2ⁿ > n², 2ⁿ > n³, n! > 2ⁿ and n! > 10ⁿ first hold and whether they hold from then on up to n = 200; for 2ⁿ > n² and 2ⁿ > n³ find the smallest n at which the inductive step's inequality works, with SymPy.
:::

Predict before running: from which n on is n! larger than 10ⁿ?

```python type
claims = {
    "2^n > n^2": lambda m: 2**m > m**2,
    "2^n > n^3": lambda m: 2**m > m**3,
    "n! > 2^n": lambda m: math.factorial(m) > 2**m,
    "n! > 10^n": lambda m: math.factorial(m) > 10**m,
}
for text, P in claims.items():
    holds = [m for m in range(1, 201) if P(m)]
    start = next(m for m in range(1, 201) if all(P(j) for j in range(m, 201)))
    failures_before = [m for m in range(1, start) if not P(m)]
    print(f"{text:10s} holds for every n >= {start} (checked to 200); fails at {failures_before[-6:]}{' ...' if len(failures_before) > 6 else ''}")

x = sp.symbols("x", real=True)
step_sq = sp.solve_univariate_inequality(2 * x**2 - (x + 1) ** 2 >= 0, x)
step_cube = sp.solve_univariate_inequality(2 * x**3 - (x + 1) ** 3 >= 0, x)
print(f"\nstep for 2^n > n^2 needs 2n^2 >= (n+1)^2: {step_sq}")
print(f"step for 2^n > n^3 needs 2n^3 >= (n+1)^3: {step_cube}  -> integers n >= {math.ceil(1 / (2 ** (1 / 3) - 1))}")
```

```output
2^n > n^2  holds for every n >= 5 (checked to 200); fails at [2, 3, 4]
2^n > n^3  holds for every n >= 10 (checked to 200); fails at [4, 5, 6, 7, 8, 9] ...
n! > 2^n   holds for every n >= 4 (checked to 200); fails at [1, 2, 3]
n! > 10^n  holds for every n >= 25 (checked to 200); fails at [19, 20, 21, 22, 23, 24] ...

step for 2^n > n^2 needs 2n^2 >= (n+1)^2: (1 + sqrt(2) <= x) | (x <= 1 - sqrt(2))
step for 2^n > n^3 needs 2n^3 >= (n+1)^3: 1 + 2**(1/3) + 2**(2/3) <= x  -> integers n >= 4
```

The table shows the late starts. 2ⁿ > n² holds from 5 on, 2ⁿ > n³ from 10 on, n! > 2ⁿ from 4 on, and n! > 10ⁿ only from 25 on, because a factorial gains a factor larger than 10 only once n passes 10, and it takes a while to catch up with the head start of the powers of 10. Each of these has the same proof structure. For 2ⁿ > n³, the step 2ⁿ⁺¹ > 2n³ ≥ (n + 1)³ needs 2 ≥ (1 + 1/n)³, which SymPy solves as n ≥ 1/(2^{1/3} − 1) ≈ 3.85, so the step holds from n = 4. The base case, though, first holds at n = 10 (1024 > 1000), so the theorem is "for all n ≥ 10". Between 4 and 9 the step is valid but the claim is false, and that is no contradiction: the step only says that truth passes from one n to the next, and there is no truth to pass on until n = 10.

## 3. Strong induction

Sometimes P(n + 1) follows not from P(n) but from an earlier case. **Strong induction** allows the step to assume P(k) for every k ≤ n. A classic example: every amount of postage from 12 cents up can be made from 4- and 5-cent stamps. The base cases are 12 = 4 + 4 + 4, 13 = 4 + 4 + 5, 14 = 4 + 5 + 5 and 15 = 5 + 5 + 5. The step says any amount n + 1 ≥ 16 is the amount n − 3 plus one 4-cent stamp, and n − 3 ≥ 12 is covered by assumption. Another example: every positive integer is a sum of non-consecutive Fibonacci numbers, its **Zeckendorf representation**. Take the largest Fibonacci number F not exceeding n. What remains, n − F, is smaller than the previous Fibonacci number, so by strong induction it has a representation, which cannot use the Fibonacci number just below F.

::: math
\[ n + 1 = (n - 3) + 4 \text{ with } n - 3 \ge 12, \qquad n = F_k + (n - F_k), \quad n - F_k < F_{k-1} \]
In code: find which amounts can be made from 4- and 5-cent stamps by building on earlier amounts, and the largest that cannot (the Frobenius number, 4·5 − 4 − 5 for coprime stamps); then compute Zeckendorf representations greedily for every n up to 10,000, check that none uses two consecutive Fibonacci numbers, and count all representations of small numbers to confirm uniqueness.
:::

Predict before running: with 3- and 7-cent stamps, what is the largest amount that cannot be made?

```python type
def makeable(a, b, limit):
    ok = [False] * (limit + 1); ok[0] = True
    for m in range(1, limit + 1):
        ok[m] = (m >= a and ok[m - a]) or (m >= b and ok[m - b])     # strong induction: build on earlier amounts
    return ok

for a, b in ((4, 5), (3, 7), (5, 9), (6, 10)):
    ok = makeable(a, b, 200)
    impossible = [m for m in range(1, 201) if not ok[m]]
    largest = max(impossible) if impossible and impossible[-1] < 150 else None
    formula = a * b - a - b if math.gcd(a, b) == 1 else "none (gcd > 1)"
    print(f"stamps {a}, {b}: largest impossible amount {largest if largest is not None else 'unbounded'}; formula ab - a - b: {formula}")

fib = [1, 2]
while fib[-1] < 20_000:
    fib.append(fib[-1] + fib[-2])
def zeckendorf(m):
    parts = []
    for f in reversed(fib):
        if f <= m:
            parts.append(f); m -= f
    return parts
reps = {m: zeckendorf(m) for m in range(1, 10_001)}
idx = {f: i for i, f in enumerate(fib)}
print("\nZeckendorf: 100 =", " + ".join(map(str, reps[100])), "  2024 =", " + ".join(map(str, reps[2024])))
print("all of 1..10000 represented exactly:", all(sum(r) == m for m, r in reps.items()))
print("no two consecutive Fibonacci numbers ever used:", all(all(idx[r[i]] - idx[r[i + 1]] >= 2 for i in range(len(r) - 1)) for r in reps.values()))
counts = []
for m in range(1, 200):
    usable = [f for f in fib if f <= m]
    c = sum(1 for k in range(1, len(usable) + 1) for combo in itertools.combinations(range(len(usable)), k)
            if sum(usable[i] for i in combo) == m and all(combo[i + 1] - combo[i] >= 2 for i in range(len(combo) - 1)))
    counts.append(c)
print("number of non-consecutive representations for each n < 200: always exactly one:", set(counts) == {1})
```

```output
stamps 4, 5: largest impossible amount 11; formula ab - a - b: 11
stamps 3, 7: largest impossible amount 11; formula ab - a - b: 11
stamps 5, 9: largest impossible amount 31; formula ab - a - b: 31
stamps 6, 10: largest impossible amount unbounded; formula ab - a - b: none (gcd > 1)

Zeckendorf: 100 = 89 + 8 + 3   2024 = 1597 + 377 + 34 + 13 + 3
all of 1..10000 represented exactly: True
no two consecutive Fibonacci numbers ever used: True
number of non-consecutive representations for each n < 200: always exactly one: True
```

The amounts that 4- and 5-cent stamps can make are built from earlier ones, which is strong induction turned into a program: an amount is makeable if the amount 4 or 5 less is. The largest impossible amount is 11, matching the formula 4·5 − 4 − 5. With 3- and 7-cent stamps it is 11 as well, and with 5 and 9 it is 31. With 6 and 10, whose common factor 2 means odd amounts can never be made, there is no largest impossible amount. The Zeckendorf representations come straight from the greedy rule: 100 = 89 + 8 + 3. All 10,000 numbers are represented, and no representation uses two consecutive Fibonacci numbers, because after subtracting F the remainder is smaller than the next lower Fibonacci number. Counting every non-consecutive combination for each number below 200 finds exactly one each time, confirming the uniqueness half of Zeckendorf's theorem, which also has a strong-induction proof. Fibonacci representations are used in some data-compression codes, because two consecutive 1 bits never occur and can serve as a separator.

::: challenge Zeckendorf representation [medium]
Write `zeckendorf_rep(m)` returning the list of Fibonacci numbers (using 1, 2, 3, 5, 8, …) in decreasing order whose sum is the positive integer m and no two of which are consecutive Fibonacci numbers, using the greedy rule.
```python starter
def zeckendorf_rep(m):
    return [1] * m
```
```python solution
def zeckendorf_rep(m):
    fibs = [1, 2]
    while fibs[-1] <= m:
        fibs.append(fibs[-1] + fibs[-2])
    parts = []
    for f in reversed(fibs):
        if f <= m:
            parts.append(f)
            m -= f
    return parts
```
```python test
assert zeckendorf_rep(100) == [89, 8, 3], "100 = 89 + 8 + 3."
assert zeckendorf_rep(1) == [1] and zeckendorf_rep(4) == [3, 1], "Small cases."
_f = [1, 2]
while _f[-1] < 5000: _f.append(_f[-1] + _f[-2])
_i = {f: k for k, f in enumerate(_f)}
for _m in range(1, 3000):
    _r = zeckendorf_rep(_m)
    assert sum(_r) == _m, "The parts must add up to m."
    assert all(_i[_r[k]] - _i[_r[k + 1]] >= 2 for k in range(len(_r) - 1)), "No two consecutive Fibonacci numbers."
"SUCCESS: You computed Zeckendorf representations."
```
Hint: build Fibonacci numbers up to m, then repeatedly take the largest one that still fits.
:::

## 4. Induction and algorithms

Recursive algorithms are proved correct by induction on the size of the input: if the algorithm works for all smaller inputs, the recursive call returns correct results, and the combining step finishes the job. Running times follow the same pattern through **recurrences**. The Tower of Hanoi moves n discs by moving n − 1 discs out of the way, moving the largest disc, and moving the n − 1 back on top, so the number of moves satisfies T(n) = 2T(n − 1) + 1 with T(1) = 1. Induction proves T(n) = 2ⁿ − 1, and also that no method can do better, since the largest disc cannot move until the n − 1 smaller ones are stacked elsewhere. Merge sort's comparisons satisfy a similar recurrence, and induction shows they number at most n log₂ n for n a power of two.

::: math
\[ T(n) = 2T(n-1) + 1,\; T(1) = 1 \;\Rightarrow\; T(n) = 2^n - 1, \qquad C(n) \le 2C(n/2) + n - 1,\; C(1) = 0 \;\Rightarrow\; C(n) \le n\log_2 n \]
In code: write the recursive Tower of Hanoi, check that its move list is legal and has 2ⁿ − 1 moves for n up to 12, and verify the closed form against the recurrence symbolically; then count the comparisons of a merge sort on random lists of size 2ᵏ and compare them with n log₂ n.
:::

Predict before running: how many moves does the Tower of Hanoi need for 20 discs?

```python type
def hanoi(k, src="A", dst="C", via="B", moves=None):
    moves = [] if moves is None else moves
    if k > 0:
        hanoi(k - 1, src, via, dst, moves)
        moves.append((k, src, dst))
        hanoi(k - 1, via, dst, src, moves)
    return moves

def legal(moves, k):
    pegs = {"A": list(range(k, 0, -1)), "B": [], "C": []}
    for disc, s, d in moves:
        if not pegs[s] or pegs[s][-1] != disc or (pegs[d] and pegs[d][-1] < disc):
            return False
        pegs[d].append(pegs[s].pop())
    return pegs["C"] == list(range(k, 0, -1))

print(pd.DataFrame([{"discs": k, "moves": len(hanoi(k)), "2^n - 1": 2**k - 1, "legal and complete": legal(hanoi(k), k)} for k in (1, 2, 3, 5, 8, 12)]).to_string(index=False))
T = 2**n - 1
print("closed form satisfies T(n) = 2T(n-1) + 1:", sp.simplify(T - (2 * T.subs(n, n - 1) + 1)) == 0, "  and T(1) = 1:", T.subs(n, 1) == 1)
print(f"20 discs: {2**20 - 1:,} moves")

def merge_sort(a, counter):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid], counter), merge_sort(a[mid:], counter)
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        counter[0] += 1
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

rng = random.Random(5)
rows = []
for k in range(4, 15, 2):
    size = 2**k
    data = [rng.random() for _ in range(size)]
    c = [0]
    result = merge_sort(data, c)
    rows.append({"n": size, "comparisons": c[0], "n log2 n": size * k, "ratio": round(c[0] / (size * k), 3), "sorted": result == sorted(data)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 discs  moves  2^n - 1  legal and complete
     1      1        1                True
     2      3        3                True
     3      7        7                True
     5     31       31                True
     8    255      255                True
    12   4095     4095                True
closed form satisfies T(n) = 2T(n-1) + 1: True   and T(1) = 1: True
20 discs: 1,048,575 moves
    n  comparisons  n log2 n  ratio  sorted
   16           44        64  0.688    True
   64          310       384  0.807    True
  256         1715      2048  0.837    True
 1024         8951     10240  0.874    True
 4096        43888     49152  0.893    True
16384       208792    229376  0.910    True
```

The recursive solver produces exactly 2ⁿ − 1 moves for every size tested, every move is legal (a disc only ever goes onto a larger one), and all discs end on the target peg. SymPy confirms that 2ⁿ − 1 satisfies the recurrence and the base case, which is the whole inductive proof. Twenty discs need 1,048,575 moves, and the legendary 64 would need about 1.8 × 10¹⁹. Merge sort's comparisons stay below n log₂ n at every size, at 69% of it for 16 items rising to 91% for 16,384. The recurrence C(n) ≤ 2C(n/2) + n − 1 gives the bound by induction on k, and the shortfall comes from merges that finish early when one half runs out. The correctness of merge sort is itself an induction: if the two recursive calls return sorted halves, the merge returns a sorted whole, and lists of length 0 or 1 are sorted already. Every recursive function's correctness argument has this shape.

::: challenge Tower of Hanoi moves [easy]
Write `hanoi_count(k)` returning the number of moves the recursive Tower of Hanoi algorithm makes for k discs, computed from the recurrence T(k) = 2T(k − 1) + 1 with T(0) = 0, not from the closed form.
```python starter
def hanoi_count(k):
    return 2 * k - 1
```
```python solution
def hanoi_count(k):
    return 0 if k == 0 else 2 * hanoi_count(k - 1) + 1
```
```python test
assert [hanoi_count(k) for k in range(6)] == [0, 1, 3, 7, 15, 31], "The first few counts."
assert hanoi_count(20) == 2**20 - 1, "Twenty discs."
"SUCCESS: You computed the Tower of Hanoi move count."
```
Hint: moving k discs means moving k − 1 discs twice plus one move of the largest disc.
:::

## 5. When induction goes wrong

Faulty inductions teach what each part does. The famous "proof" that all horses have the same colour argues: any one horse is the same colour as itself; given n + 1 horses, the first n are all one colour by assumption and so are the last n, and the two groups overlap, so all n + 1 share a colour. The step is fine for large n, but at n = 1 → 2 the "first one" and "last one" do not overlap, and the chain breaks at its very first link. The opposite failure is a valid step with no true base. Take the claim "n² + n is odd". If n² + n is odd, then (n + 1)² + (n + 1) = (n² + n) + 2(n + 1) is odd too, since adding an even number keeps parity. The step is valid, and the claim is false for every n, because n² + n = n(n + 1) is always even. Without a base case the step proves nothing.

::: math
\[ \text{horses: groups } \{1, \dots, n\} \text{ and } \{2, \dots, n+1\} \text{ overlap only if } n \ge 2; \qquad (n+1)^2 + (n+1) = (n^2 + n) + 2(n+1) \]
In code: simulate the horse argument on random herds, checking for each n whether the two groups overlap and whether the conclusion actually holds; verify symbolically that the step of the parity claim is valid while the claim fails for every n tested; and find the first counterexample to a claim whose step fails only at one point.
:::

Predict before running: in the claim "n² + n is odd", the step is valid. For how many n from 1 to 1000 is the claim actually true?

```python type
rng5 = random.Random(1)
print("horse argument: herd of n + 1 horses, groups = first n and last n")
for size in (2, 3, 5):
    herd = [rng5.choice(["bay", "grey"]) for _ in range(size)]
    first, last = set(range(size - 1)), set(range(1, size))
    print(f"   n + 1 = {size}: groups overlap: {bool(first & last)};  herd {herd} all one colour: {len(set(herd)) == 1}")

k = sp.symbols("k", integer=True)
step_gap = sp.expand((k + 1) ** 2 + (k + 1) - (k**2 + k))
print(f"\n'n^2 + n is odd': the step adds {step_gap} = 2(k + 1), which is even, so parity carries over: valid step")
print(f"n^2 + n = {sp.factor(k**2 + k)}; values of n in 1..1000 where it is odd: {sum((m * m + m) % 2 == 1 for m in range(1, 1001))}")

def P(m):                                        # claim: n^2 - 21n + 110 > 0
    return m * m - 21 * m + 110 > 0
first_fail = next((m for m in range(1, 100) if not P(m)), None)
step_breaks = [m for m in range(1, 100) if P(m) and not P(m + 1)]
print(f"\nclaim n^2 - 21n + 110 > 0: true at n = 1, first fails at n = {first_fail}; the step P(n) -> P(n+1) breaks at n = {step_breaks}")
print("its roots:", sp.solve(k**2 - 21 * k + 110, k), "so the claim fails exactly for n = 10 and 11 among the integers")
```

```output
horse argument: herd of n + 1 horses, groups = first n and last n
   n + 1 = 2: groups overlap: False;  herd ['bay', 'bay'] all one colour: True
   n + 1 = 3: groups overlap: True;  herd ['grey', 'bay', 'grey'] all one colour: False
   n + 1 = 5: groups overlap: True;  herd ['grey', 'grey', 'grey', 'bay', 'bay'] all one colour: False

'n^2 + n is odd': the step adds 2*k + 2 = 2(k + 1), which is even, so parity carries over: valid step
n^2 + n = k*(k + 1); values of n in 1..1000 where it is odd: 0

claim n^2 - 21n + 110 > 0: true at n = 1, first fails at n = 10; the step P(n) -> P(n+1) breaks at n = [9]
its roots: [10, 11] so the claim fails exactly for n = 10 and 11 among the integers
```

The horse simulation makes the flaw concrete. For a herd of two, the groups "first one" and "last one" do not overlap, so nothing connects their colours. This random pair happens to match, but nothing in the argument forced it to, and the larger random herds show two colours. For larger herds the groups do overlap and that part of the argument is correct, but it never gets started, because the case n = 1 → 2 is exactly where it fails. The parity claim fails the other way. Its step adds 2(k + 1), an even number, so it really does carry oddness from n to n + 1, but n² + n = n(n + 1) is even for every n, and the count of odd values from 1 to 1000 is zero. A valid step with a false base proves nothing at all. The last claim is true at n = 1 and its step works almost everywhere, but it breaks once, at n = 9 → 10, and the claim fails at 10 and 11, between the roots of the quadratic, then holds again. Checking that the step holds for every n, not just most, is what separates an induction from an impression. The next lesson counts objects: the pigeonhole principle and inclusion–exclusion.

## Reference: mathematical induction

- Base case P(n₀) and step P(n) → P(n + 1) for all n ≥ n₀ prove P(n) for all n ≥ n₀.
- Find formulas by computation (fit a polynomial), prove them by induction; check the step symbolically.
- Inequalities may start late: the step may hold before the base does; the theorem starts at the first true base.
- Strong induction assumes all earlier cases: stamps (Frobenius number ab − a − b), Zeckendorf representations.
- Recursive algorithms: correctness and running time by induction; Hanoi T(n) = 2ⁿ − 1; merge sort ≤ n log₂ n.
- Failures: a step that breaks at one n (horses at 1 → 2), or a valid step with a false base (n² + n odd).

As a transfer task, guess a formula for the number of regions that n lines in general position divide the plane into (count them for small n by reasoning about where each new line crosses the old ones), prove it by induction, and check the formula with SymPy; then do the same for n planes dividing space. The next lesson is the pigeonhole principle and inclusion–exclusion.
