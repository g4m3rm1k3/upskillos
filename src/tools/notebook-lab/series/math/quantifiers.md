# Quantifiers and specifications

"Every student passed." "Some test failed." "For every ε > 0 there is a δ > 0 such that…". Propositional logic, from the earlier lessons, can only combine whole statements. It cannot say "every" or "some". The **quantifiers** do that: the universal quantifier ∀ ("for all") and the existential quantifier ∃ ("there exists") turn a statement about one object, a **predicate** P(x), into a statement about a whole domain. They are the language of mathematical definitions, of database queries and of program specifications. The two hard parts are the order of quantifiers, since "everyone has someone" is not "someone has everyone", and negation, since the opposite of "all are" is "at least one is not", not "none are".

This lesson evaluates quantified statements over finite domains as `all` and `any`, and negates them correctly; shows how swapping ∀ and ∃ changes meaning, with a numerical look at continuity; turns the ε–N definition of a limit into a computation; writes specifications for a sorting function and tests implementations against them with random inputs; and searches for counterexamples to universal claims, then shrinks a failing input to its smallest form.

Prerequisites: [logic and propositions](#/notebook-lab?lesson=math-logic-and-propositions), [functions as mappings](#/notebook-lab?lesson=math-functions-as-mappings) and [limits](#/notebook-lab?lesson=math-limits). Run the demos in order: the first one imports the libraries the rest use.

## 1. For all, there exists, and negation

Over a finite domain, ∀x P(x) is a giant conjunction P(x₁) ∧ P(x₂) ∧ …, and ∃x P(x) a giant disjunction. In Python they are `all(P(x) for x in D)` and `any(P(x) for x in D)`. De Morgan's laws then give the rules for negation: ¬∀x P(x) ≡ ∃x ¬P(x), and ¬∃x P(x) ≡ ∀x ¬P(x). To deny "all tests passed" one needs a single failing test, a **counterexample**, not proof that every test failed. Two edge cases catch people out. Over an empty domain, ∀ is true (there is nothing to fail) and ∃ is false (there is nothing to find). And "all A are B" is written ∀x (A(x) → B(x)), with an implication, not ∀x (A(x) ∧ B(x)), which would claim everything is an A.

::: math
\[ \neg\forall x\, P(x) \equiv \exists x\, \neg P(x), \qquad \neg\exists x\, P(x) \equiv \forall x\, \neg P(x), \qquad \text{“all } A \text{ are } B\text{”}: \forall x\,(A(x) \to B(x)) \]
In code: on a table of 200 students with marks in three subjects, evaluate several quantified statements, check the negation laws by evaluating both sides, show the two empty-domain results, and compare the correct and incorrect translations of "all students with a maths mark above 90 passed physics".
:::

Predict before running: if no student has a maths mark above 95, is "every student with a maths mark above 95 got a distinction" true or false?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(12)
marks = pd.DataFrame({"maths": rng.integers(20, 96, 200), "physics": rng.integers(15, 100, 200), "art": rng.integers(30, 100, 200)})
students = list(marks.itertuples(index=False))
passed = lambda m: m >= 40

statements = {
    "∀s: passed maths": all(passed(s.maths) for s in students),
    "∃s: passed every subject": any(passed(s.maths) and passed(s.physics) and passed(s.art) for s in students),
    "∃s: failed every subject": any(not passed(s.maths) and not passed(s.physics) and not passed(s.art) for s in students),
    "∀s: passed at least one subject": all(passed(s.maths) or passed(s.physics) or passed(s.art) for s in students),
}
for text, value in statements.items():
    print(f"{text:36s} {value}")

lhs = not all(passed(s.physics) for s in students)
rhs = any(not passed(s.physics) for s in students)
print(f"\n¬∀ passed physics = {lhs},  ∃ failed physics = {rhs}")
first_fail = next(s for s in students if not passed(s.physics))
print("a counterexample to '∀ passed physics':", first_fail)

top = [s for s in students if s.maths > 95]
print(f"\nstudents with maths > 95: {len(top)};  ∀ of them got a distinction: {all(s.maths >= 70 for s in top)};  ∃ one: {any(True for s in top)}")
right = all((s.maths > 90) <= passed(s.physics) for s in students)          # A -> B is (not A) or B, i.e. A <= B for booleans
wrong = all(s.maths > 90 and passed(s.physics) for s in students)
print(f"'all with maths > 90 passed physics': with ->: {right};  with 'and' (wrong translation): {wrong}")
```

```output
∀s: passed maths                     False
∃s: passed every subject             True
∃s: failed every subject             True
∀s: passed at least one subject      False

¬∀ passed physics = True,  ∃ failed physics = True
a counterexample to '∀ passed physics': Pandas(maths=66, physics=32, art=66)

students with maths > 95: 0;  ∀ of them got a distinction: True;  ∃ one: False
'all with maths > 90 passed physics': with ->: False;  with 'and' (wrong translation): False
```

The quantified statements are evaluated by scanning the table, and the negation law checks out: "not everyone passed physics" has the same value as "someone failed physics", and the second form comes with a specific student as evidence, which is how a negated universal is usually established. Since the marks were drawn from 20 to 95, no student has a maths mark above 95, so the statement about them is vacuously true and the matching "there exists" is false. That is the same convention as the vacuous truth of an implication with a false premise. The two translations of "all students with maths above 90 passed physics" differ. The correct one, with an implication, only examines the high scorers. The version with *and* claims that every student scored above 90 in maths and passed physics, which is false for reasons that have nothing to do with the claim. Mistranslating "all A are B" with *and* is among the commonest errors in writing queries and specifications.

::: challenge Quantifiers over a table [easy]
Write `every_row_has_true(M)` returning True when every row of the Boolean NumPy matrix M contains at least one True (∀ row ∃ column), and `some_column_all_true(M)` returning True when some column is True in every row (∃ column ∀ row). Return both as a pair from one function `quantify(M)`.
```python starter
def quantify(M):
    return bool(M.any()), bool(M.all())
```
```python solution
def quantify(M):
    return bool(M.any(axis=1).all()), bool(M.all(axis=0).any())
```
```python test
_M = np.array([[True, False], [False, True]])
assert quantify(_M) == (True, False), "Each row has a True, but no column is all True."
_M2 = np.array([[True, True], [False, True]])
assert quantify(_M2) == (True, True), "Column 1 is all True."
assert quantify(np.array([[False, False], [True, True]])) == (False, False), "Row 0 has no True."
"SUCCESS: You evaluated nested quantifiers."
```
Hint: ∀ row ∃ column is any along each row (axis 1), then all; ∃ column ∀ row is all down each column (axis 0), then any.
:::

## 2. The order of quantifiers

"For every lock there is a key that opens it" (∀ lock ∃ key) is true of any well-run building. "There is a key that opens every lock" (∃ key ∀ lock) describes a master key, a much stronger claim. In general ∃y ∀x P(x, y) implies ∀x ∃y P(x, y), but not the other way round: in the first, one y must work for all x at once; in the second, y may depend on x. Analysis is full of this distinction. A function is **continuous** on a set if ∀x ∀ε ∃δ: points within δ of x have values within ε of f(x). Here δ may depend on x. It is **uniformly continuous** if ∀ε ∃δ ∀x: one δ works everywhere. The function 1/x on (0, 1] is continuous, but no single δ serves near 0, because the function gets ever steeper there.

::: math
\[ \exists y\,\forall x\,P(x, y) \;\Rightarrow\; \forall x\,\exists y\,P(x, y), \qquad \text{continuous: } \forall x\,\forall\varepsilon\,\exists\delta, \qquad \text{uniformly continuous: } \forall\varepsilon\,\exists\delta\,\forall x \]
In code: for random lock–key matrices, compare how often ∀∃ and ∃∀ hold as the chance of a key fitting a lock grows; then for f(x) = 1/x and for √x, compute the largest δ that works at each point x for ε = 0.1, and see whether the smallest δ over the domain stays positive.
:::

Predict before running: √x is also steep near 0. Will it need a δ that shrinks to zero there, like 1/x does?

```python type
rng2 = np.random.default_rng(3)
rows = []
for p in (0.05, 0.1, 0.2, 0.4, 0.6):
    trials = [rng2.random((20, 20)) < p for _ in range(2000)]        # rows = locks, columns = keys
    forall_exists = np.mean([M.any(axis=1).all() for M in trials])
    exists_forall = np.mean([M.all(axis=0).any() for M in trials])
    rows.append({"P(key fits lock)": p, "∀lock ∃key": round(forall_exists, 3), "∃key ∀lock (master key)": round(exists_forall, 5)})
print(pd.DataFrame(rows).to_string(index=False))

def largest_delta(f, x, eps, lo):
    """Largest delta such that every y in [x - delta, x + delta] within the domain has |f(y) - f(x)| < eps (checked on a fine grid)."""
    best = 0.0
    for delta in np.geomspace(1e-9, 1.0, 400):
        ys = np.linspace(max(lo, x - delta), x + delta, 201)
        if np.all(np.abs(f(ys) - f(x)) < eps):
            best = delta
        else:
            break
    return best

eps = 0.1
xs = [1.0, 0.5, 0.1, 0.01, 0.001]
print(f"\nlargest delta that works at each x, eps = {eps}:")
print(pd.DataFrame({"x": xs, "1/x": [f"{largest_delta(lambda y: 1 / y, x, eps, 1e-12):.2e}" for x in xs],
                    "sqrt(x)": [f"{largest_delta(np.sqrt, x, eps, 0.0):.2e}" for x in xs]}).to_string(index=False))
print(f"for sqrt, delta = eps^2 = {eps**2} works everywhere, because |sqrt(y) - sqrt(x)| <= sqrt(|y - x|)")
```

```output
 P(key fits lock)  ∀lock ∃key  ∃key ∀lock (master key)
             0.05       0.000                   0.0000
             0.10       0.074                   0.0000
             0.20       0.795                   0.0000
             0.40       1.000                   0.0000
             0.60       1.000                   0.0005

largest delta that works at each x, eps = 0.1:
    x      1/x  sqrt(x)
1.000 8.71e-02 1.90e-01
0.500 2.38e-02 1.25e-01
0.100 9.49e-04 5.18e-02
0.010 9.83e-06 9.83e-03
0.001 9.66e-08 1.57e-02
for sqrt, delta = eps^2 = 0.010000000000000002 works everywhere, because |sqrt(y) - sqrt(x)| <= sqrt(|y - x|)
```

With 20 locks and 20 keys, "every lock has some key" holds 80% of the time when a key fits a random lock with probability 0.2, and always by 0.4. A master key that fits every lock stays essentially impossible until fitting is very likely, because one column must be True in all 20 rows. The two orders of the same quantifiers describe very different worlds. For 1/x, the largest δ that keeps the values within 0.1 shrinks in proportion to x² as x approaches 0: at x = 0.001 it is about 10⁻⁷. Every point has its own δ, so the function is continuous, but no single positive δ works for all points, so it is not uniformly continuous on (0, 1]. For √x the δ also shrinks, but only down to about ε² = 0.01, and it levels off there instead of going to zero: since |√y − √x| ≤ √|y − x|, the choice δ = ε² works at every point at once. So √x is uniformly continuous although its slope is infinite at 0. Steepness at a point is not what matters, but whether the required δ can be chosen before the point is.

## 3. Limits as nested quantifiers

A sequence aₙ converges to L if ∀ε > 0 ∃N ∀n ≥ N: |aₙ − L| < ε. Read as a game, an opponent names a tolerance ε, and you must answer with an N beyond which every term stays within ε of L. Convergence means you can always answer. The quantifiers make the definition computable in a limited sense. For a given ε, the smallest valid N can often be found exactly, and its growth as ε shrinks measures how fast the sequence converges. To show a sequence does not converge to L, negate: ∃ε ∀N ∃n ≥ N with |aₙ − L| ≥ ε. Find one tolerance that, however far out you go, some term breaks.

::: math
\[ a_n \to L \iff \forall\varepsilon > 0\;\exists N\;\forall n \ge N: |a_n - L| < \varepsilon, \qquad a_n \not\to L \iff \exists\varepsilon > 0\;\forall N\;\exists n \ge N: |a_n - L| \ge \varepsilon \]
In code: for aₙ = (n + 1)/n, (−1)ⁿ/√n, (1 + 1/n)ⁿ and sin(n)/n, find the smallest N for ε = 10⁻¹, …, 10⁻⁴ by checking a long run of terms after each candidate; then show that aₙ = (−1)ⁿ fails for ε = 1/2 and any proposed limit.
:::

Predict before running: (1 + 1/n)ⁿ → e. How does its N grow as ε is divided by 10?

```python type
sequences = {
    "(n+1)/n -> 1": (lambda n: (n + 1) / n, 1.0),
    "(-1)^n / sqrt(n) -> 0": (lambda n: (-1) ** n / math.sqrt(n), 0.0),
    "(1+1/n)^n -> e": (lambda n: (1 + 1 / n) ** n, math.e),
    "sin(n)/n -> 0": (lambda n: math.sin(n) / n, 0.0),
}
n_max = 300_000
rows = []
for name, (a, L) in sequences.items():
    err = np.abs(np.array([a(n) for n in range(1, n_max + 1)]) - L)
    tail_max = np.maximum.accumulate(err[::-1])[::-1]            # tail_max[k] = max error over n >= k+1
    row = {"sequence": name}
    for eps in (1e-1, 1e-2, 1e-3, 1e-4):
        ok = np.flatnonzero(tail_max < eps)
        row[f"N for eps={eps:g}"] = int(ok[0]) + 1 if len(ok) else f">{n_max}"
    rows.append(row)
print(pd.DataFrame(rows).to_string(index=False))

print("\n(-1)^n with eps = 1/2: for each proposed limit L, a term beyond any N is at least 1/2 away")
for L in (-1.0, 0.0, 0.3, 1.0):
    N = 1000
    witness = next(n for n in range(N, N + 3) if abs((-1) ** n - L) >= 0.5)
    print(f"   L = {L:+.1f}: beyond N = {N}, term n = {witness} has |a_n - L| = {abs((-1) ** witness - L):.1f}")
```

```output
             sequence  N for eps=0.1  N for eps=0.01 N for eps=0.001 N for eps=0.0001
         (n+1)/n -> 1             11             101            1000            10000
(-1)^n / sqrt(n) -> 0            101           10001         >300000          >300000
       (1+1/n)^n -> e             13             135            1359            13591
        sin(n)/n -> 0              9             100             989             9996

(-1)^n with eps = 1/2: for each proposed limit L, a term beyond any N is at least 1/2 away
   L = -1.0: beyond N = 1000, term n = 1000 has |a_n - L| = 2.0
   L = +0.0: beyond N = 1000, term n = 1000 has |a_n - L| = 1.0
   L = +0.3: beyond N = 1000, term n = 1000 has |a_n - L| = 0.7
   L = +1.0: beyond N = 1000, term n = 1001 has |a_n - L| = 2.0
```

Each convergent sequence has its own response to the challenge. For (n + 1)/n, |aₙ − 1| = 1/n, so N grows like 1/ε: each extra digit of accuracy costs ten times more terms. For (−1)ⁿ/√n the error is 1/√n, so N grows like 1/ε², a hundredfold per digit. Accuracy costs much more for slowly converging sequences. For (1 + 1/n)ⁿ the error is about e/(2n), so N grows like 1/ε again, with a constant near 1.36. The oscillating sin(n)/n is bounded by 1/n, but its terms sometimes come close to zero by chance, so its N is less regular; the definition handles this because it asks about all later terms, not just the next one. For (−1)ⁿ, the negated definition is easy to satisfy: whatever L is proposed, the terms alternate between −1 and 1, which are 2 apart, so at least one of any two neighbouring terms is 1 or more away from L, and ε = 1/2 defeats every N.

## 4. Specifications and property testing

A **specification** says what a program must do, usually as quantified statements. For a sorting function: for every input list x, the output y is sorted (∀i: yᵢ ≤ yᵢ₊₁) and is a rearrangement of x (∀v: v occurs equally often in x and y). Each clause rules out a different kind of wrong program. Sortedness alone is met by a function that always returns the empty list. Being a rearrangement alone is met by returning the input unchanged. Checking ∀ over all lists is impossible, but **property-based testing** checks the specification on many random inputs, which catches most wrong implementations quickly. Hand-written example tests often miss bugs that a specification catches, because the examples reflect the cases the programmer already thought of.

::: math
\[ \operatorname{spec}(x, y) \equiv \big(\forall i < |y| - 1:\; y_i \le y_{i+1}\big) \wedge \big(\forall v:\; \#_v(x) = \#_v(y)\big) \]
In code: test five sorting functions, one correct and four subtly wrong, against three hand-written examples and then against the full specification on 2,000 random lists; report which clause fails and the first random input that exposed it.
:::

Predict before running: a sort that removes duplicates, `sorted(set(x))`, passes the examples [3, 1, 2], [] and [5]. Which clause will catch it?

```python type
def sort_ok(x):           return sorted(x)
def sort_dedup(x):        return sorted(set(x))
def sort_empty(x):        return []
def sort_bubble_bug(x):                                   # one pass of bubble sort too few
    y = list(x)
    for i in range(len(y) - 2):
        for j in range(len(y) - 1 - i):
            if y[j] > y[j + 1]:
                y[j], y[j + 1] = y[j + 1], y[j]
    return y
def sort_negatives_bug(x):                                # sorts by absolute value
    return sorted(x, key=abs)

def is_sorted(y):         return all(y[i] <= y[i + 1] for i in range(len(y) - 1))
def same_elements(x, y):  return all(x.count(v) == y.count(v) for v in set(x) | set(y))

examples = [[3, 1, 2], [], [5]]
rng4 = random.Random(7)
random_inputs = [[rng4.randint(-5, 5) for _ in range(rng4.randint(0, 8))] for _ in range(2000)]
rows = []
for f in (sort_ok, sort_dedup, sort_empty, sort_bubble_bug, sort_negatives_bug):
    passes_examples = all(f(x) == sorted(x) for x in examples)
    failure = next(((x, "not sorted" if not is_sorted(f(x)) else "not a rearrangement") for x in random_inputs
                    if not (is_sorted(f(x)) and same_elements(x, f(x)))), None)
    rows.append({"implementation": f.__name__, "passes the 3 examples": passes_examples,
                 "passes spec on 2000 random lists": failure is None,
                 "first failing input": "" if failure is None else str(failure[0]), "clause broken": "" if failure is None else failure[1]})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
    implementation  passes the 3 examples  passes spec on 2000 random lists           first failing input       clause broken
           sort_ok                   True                              True
        sort_dedup                   True                             False [-4, 0, 4, -5, 3, -2, -5, -4] not a rearrangement
        sort_empty                  False                             False            [-3, 1, 5, -5, -4] not a rearrangement
   sort_bubble_bug                   True                             False           [0, 2, 4, 2, 0, -1]          not sorted
sort_negatives_bug                   True                             False            [-3, 1, 5, -5, -4]          not sorted
```

The correct sort satisfies the specification on all 2,000 random lists. The three hand-written examples let through three of the four wrong implementations. Removing duplicates gives sorted output, but it breaks the rearrangement clause on the first random list with a repeated value. Returning the empty list is always sorted, and only the rearrangement clause catches it, which is why a specification needs both clauses. The bubble sort that stops one pass early sorts short lists correctly and fails sortedness on a longer one. Sorting by absolute value passes the examples, which happen to be non-negative, and fails as soon as a negative number appears. Each failing input is a concrete counterexample to a ∀ statement, exactly the negation rule of section 1. Libraries such as Hypothesis for Python generate the random inputs automatically and then shrink each failure to a minimal example, the idea of the next section.

::: challenge A sorting specification [medium]
Write `meets_sort_spec(x, y)` returning True exactly when list y is sorted in non-decreasing order and contains the same elements as list x with the same multiplicities.
```python starter
def meets_sort_spec(x, y):
    return all(y[i] <= y[i + 1] for i in range(len(y) - 1))
```
```python solution
def meets_sort_spec(x, y):
    sorted_ok = all(y[i] <= y[i + 1] for i in range(len(y) - 1))
    return sorted_ok and all(x.count(v) == y.count(v) for v in set(x) | set(y))
```
```python test
assert meets_sort_spec([3, 1, 2], [1, 2, 3]), "A correct sort."
assert not meets_sort_spec([3, 1, 2], []), "Empty output is sorted but not a rearrangement."
assert not meets_sort_spec([2, 2, 1], [1, 2]), "A lost duplicate."
assert not meets_sort_spec([1, 2], [2, 1]), "Right elements, wrong order."
assert meets_sort_spec([], []), "The empty list sorts to itself."
"SUCCESS: You wrote a sorting specification."
```
Hint: check two separate things, sortedness and equal counts of every value, and require both.
:::

## 5. Counterexamples and shrinking

A universal claim about infinitely many cases can be refuted by one counterexample, and checking many cases is not a proof. History has famous examples. Euler noticed that n² + n + 41 is prime for n = 0, 1, …, 39, forty cases in a row, and then fails at n = 40. Fermat conjectured that every number 2^(2ⁿ) + 1 is prime: true for n = 0 to 4, false at n = 5, where Euler found the factor 641. Some claims hold for an astronomical number of cases before failing, such as the Pólya conjecture, first false at 906,150,257, which no hand check could reach. When a counterexample is found in a big messy input, **shrinking** looks for the smallest input that still fails, by trying to delete parts and keeping any smaller version that still breaks the claim. The minimal failing case usually points straight at the bug.

::: math
\[ \neg\forall n\,P(n) \iff \exists n\,\neg P(n), \qquad n^2 + n + 41 \text{ at } n = 40: 1681 = 41^2, \qquad 2^{32} + 1 = 641 \times 6700417 \]
In code: search for the first counterexamples to "n² + n + 41 is prime", "2^(2ⁿ) + 1 is prime" and "n² − 79n + 1601 is prime"; then shrink a random failing input of the early-stopping bubble sort from section 4 to a minimal failing list.
:::

Predict before running: what is the smallest list that the early-stopping bubble sort gets wrong?

```python type
def is_prime(m):
    if m < 2:
        return False
    if m % 2 == 0:
        return m == 2
    r = math.isqrt(m)
    return all(m % d for d in range(3, r + 1, 2))

def first_counterexample(P, start=0, limit=10_000):
    return next((n for n in range(start, limit) if not P(n)), None)

claims = {
    "n^2 + n + 41 is prime": lambda n: is_prime(n * n + n + 41),
    "n^2 - 79n + 1601 is prime": lambda n: is_prime(n * n - 79 * n + 1601),
    "2^(2^n) + 1 is prime": lambda n: is_prime(2 ** (2 ** n) + 1) if n < 6 else True,
}
for text, P in claims.items():
    n = first_counterexample(P)
    print(f"{text:28s} holds for n = 0..{n - 1}, fails at n = {n}")
print(f"  n = 40: 40^2 + 40 + 41 = {40 * 40 + 40 + 41} = 41 * 41;  2^32 + 1 = {2**32 + 1} = 641 * {(2**32 + 1) // 641}")

def shrink(x, fails):
    """Greedily delete elements and move values towards 0 while the input still fails."""
    changed = True
    while changed:
        changed = False
        for i in range(len(x)):
            smaller = x[:i] + x[i + 1:]
            if fails(smaller):
                x, changed = smaller, True
                break
        else:
            for i in range(len(x)):
                closer = {0, int(x[i] / 2), x[i] - (1 if x[i] > 0 else -1)}
                for v in sorted((c for c in closer if abs(c) < abs(x[i])), key=abs):   # only values nearer 0, so it terminates
                    candidate = x[:i] + [v] + x[i + 1:]
                    if fails(candidate):
                        x, changed = candidate, True
                        break
                if changed:
                    break
    return x

fails = lambda x: sort_bubble_bug(x) != sorted(x)
rng5 = random.Random(4)
big = next(x for x in ([rng5.randint(-50, 50) for _ in range(15)] for _ in range(1000)) if fails(x))
small = shrink(big, fails)
print(f"\nfailing input found: {big}")
print(f"shrunk to:           {small}  ->  buggy sort gives {sort_bubble_bug(small)}")
```

```output
n^2 + n + 41 is prime        holds for n = 0..39, fails at n = 40
n^2 - 79n + 1601 is prime    holds for n = 0..79, fails at n = 80
2^(2^n) + 1 is prime         holds for n = 0..4, fails at n = 5
  n = 40: 40^2 + 40 + 41 = 1681 = 41 * 41;  2^32 + 1 = 4294967297 = 641 * 6700417

failing input found: [3, -17, -32, -9, -44, -10, 22, -36, 22, 1, 33, 33, 41, 45, -45]
shrunk to:           [0, -1]  ->  buggy sort gives [0, -1]
```

Euler's polynomial n² + n + 41 produces primes for n = 0 to 39 and fails at n = 40, where it equals 41². The polynomial n² − 79n + 1601 does even better, 80 primes in a row, before failing at n = 80. Fermat's numbers are prime for n = 0 to 4, and at n = 5 the number 4,294,967,297 splits as 641 × 6,700,417. A long run of confirmations is evidence, not proof. The shrinker starts from a 15-element list that the buggy sort mishandles and repeatedly removes elements and shrinks values while the failure persists. It ends at [0, −1], just two elements in the wrong order. The buggy sort runs len − 2 passes instead of len − 1, so a two-element list gets no passes at all and comes back unchanged. On longer lists the missing pass only matters when a small element starts near the end, and none of the three examples had two elements, which is why they did not reveal it. A programmer handed the 15-element list would have to trace many swaps; handed the minimal one, they can see the bug at a glance. The next lesson moves from finding counterexamples to the opposite task, proving that none exist: proof techniques.

## Reference: quantifiers and specifications

- ∀x P(x) ↔ all(...), ∃x P(x) ↔ any(...); ¬∀ ≡ ∃¬, ¬∃ ≡ ∀¬; over an empty domain ∀ is true and ∃ false.
- "All A are B" is ∀x (A(x) → B(x)), never ∀x (A(x) ∧ B(x)).
- ∃y∀x ⇒ ∀x∃y, not conversely; continuity ∀x∀ε∃δ vs uniform continuity ∀ε∃δ∀x.
- Limits: ∀ε ∃N ∀n ≥ N |aₙ − L| < ε; the growth of N(ε) measures convergence speed; negate to prove divergence.
- Specifications: write the property for all inputs, test it on random inputs, and include every clause (a sort must be sorted and a rearrangement).
- One counterexample refutes ∀; many confirmations do not prove it; shrink failures to minimal cases.

As a transfer task, write a specification for a function that merges two sorted lists into one sorted list, test three implementations of your own (including one with a deliberate off-by-one error) on random inputs, and shrink the first failure you find. The next lesson is proof techniques.
