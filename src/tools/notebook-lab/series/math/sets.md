# Sets and set operations

A **set** is a collection of distinct objects with no order: {2, 3, 5} is the same set as {5, 3, 2, 3}. That plain idea is the language the rest of mathematics is written in. Numbers, functions and relations are all defined in terms of sets, and so are probability events and database queries. Programmers use sets constantly: removing duplicates, testing membership quickly, finding what two lists have in common. The operations on sets (union, intersection, complement) obey exactly the Boolean algebra of the previous lesson, so the same tricks apply. And sets raise one of the deepest surprises in mathematics: some infinite sets are strictly bigger than others.

This lesson uses Python sets to answer questions about overlapping groups; represents subsets of a small universe as bit patterns and verifies set identities over every case; enumerates the power set to solve a subset-sum problem, first by brute force and then by splitting it in half; estimates the overlap of large sets from small samples with **MinHash**; and compares the sizes of infinite sets with Cantor's arguments.

Prerequisites: [truth tables and Boolean algebra](#/notebook-lab?lesson=math-boolean-algebra) and [logic and propositions](#/notebook-lab?lesson=math-logic-and-propositions). Run the demos in order: the first one imports the libraries the rest use.

## 1. Operations and Venn regions

The **union** A ∪ B contains everything in A or B, the **intersection** A ∩ B everything in both, the **difference** A − B everything in A but not B, and the **symmetric difference** A △ B everything in exactly one of them. The **complement** of A, written Aᶜ, is everything in the chosen **universe** that is not in A. Sets can be described by listing them or by a rule, **set-builder notation**: {n ∈ ℕ : n < 20, n prime}. Python's set comprehension is the same notation: `{n for n in range(20) if is_prime(n)}`. Three sets divide the universe into eight regions, and each region is an intersection of the sets or their complements, exactly like the eight minterms of three variables.

::: math
\[ A \cup B = \{x : x \in A \vee x \in B\}, \quad A \cap B = \{x : x \in A \wedge x \in B\}, \quad A - B = A \cap B^c, \quad A \triangle B = (A - B) \cup (B - A) \]
In code: a school of 500 students where each takes French with probability 0.3, Music with probability 0.4 and Coding with probability 0.35, independently; build the three sets, count all eight Venn regions, and answer questions such as how many take exactly one subject and how many take Music but not Coding.
:::

Predict before running: about how many of the 500 students take none of the three subjects?

```python type
import itertools
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(3)
students = range(500)
French = {s for s in students if rng.random() < 0.30}
Music = {s for s in students if rng.random() < 0.40}
Coding = {s for s in students if rng.random() < 0.35}
U = set(students)
print(f"|French| = {len(French)}, |Music| = {len(Music)}, |Coding| = {len(Coding)}")

rows = []
for inF, inM, inC in itertools.product([True, False], repeat=3):
    region = U.copy()
    for S, inside in ((French, inF), (Music, inM), (Coding, inC)):
        region &= S if inside else U - S
    p = (0.30 if inF else 0.70) * (0.40 if inM else 0.60) * (0.35 if inC else 0.65)
    rows.append({"French": "in" if inF else "-", "Music": "in" if inM else "-", "Coding": "in" if inC else "-",
                 "students": len(region), "expected": round(500 * p, 1)})
regions = pd.DataFrame(rows)
print(regions.to_string(index=False))
print("regions add up to 500:", regions["students"].sum() == 500)

exactly_one = (French ^ Music ^ Coding) - (French & Music & Coding)
print(f"\nexactly one subject: {len(exactly_one)}")
print(f"Music but not Coding: {len(Music - Coding)}")
print(f"all three: {len(French & Music & Coding)}")
print(f"|F ∪ M| = {len(French | Music)} = |F| + |M| - |F ∩ M| = {len(French) + len(Music) - len(French & Music)}")
```

```output
|French| = 150, |Music| = 204, |Coding| = 175
French Music Coding  students  expected
    in    in     in        17      21.0
    in    in      -        41      39.0
    in     -     in        34      31.5
    in     -      -        58      58.5
     -    in     in        45      49.0
     -    in      -       101      91.0
     -     -     in        79      73.5
     -     -      -       125     136.5
regions add up to 500: True

exactly one subject: 238
Music but not Coding: 142
all three: 17
|F ∪ M| = 296 = |F| + |M| - |F ∩ M| = 296
```

The eight regions partition the school: every student lands in exactly one, so the counts add up to 500, and each count is close to the number expected from the probabilities. The region outside all three sets holds about 0.7 × 0.6 × 0.65 = 27% of the students. Each question becomes a short set expression. "Exactly one subject" needs care: the symmetric difference of three sets, F △ M △ C, contains the students in an odd number of sets, so it includes those taking all three, who must be removed. The last line shows why |F ∪ M| is not |F| + |M|: students in both would be counted twice, so their number is subtracted once. That correction, inclusion–exclusion, is developed fully in a later lesson.

::: challenge Jaccard similarity [easy]
Write `jaccard(a, b)` returning |a ∩ b| / |a ∪ b| for two Python sets, and 1.0 when both are empty.
```python starter
def jaccard(a, b):
    return len(a & b) / (len(a) + len(b))
```
```python solution
def jaccard(a, b):
    if not a and not b:
        return 1.0
    return len(a & b) / len(a | b)
```
```python test
assert abs(jaccard({1, 2, 3}, {2, 3, 4}) - 0.5) < 1e-12, "Two shared out of four in total."
assert jaccard({1}, {2}) == 0.0 and jaccard({1, 2}, {1, 2}) == 1.0, "Disjoint sets give 0, equal sets 1."
assert jaccard(set(), set()) == 1.0, "Two empty sets are identical."
"SUCCESS: You computed the Jaccard similarity."
```
Hint: the denominator is the size of the union, not the sum of the sizes, which counts the shared elements twice.
:::

## 2. Sets as bit patterns

When the universe is small, a subset can be stored as an integer whose bit k is 1 when element k is in the set. Union becomes bitwise OR, intersection AND, complement XOR with the all-ones mask, and difference A & ~B. This is how chess engines store the squares attacked by a piece, how databases compress sets of row numbers, and how the previous lesson stored truth tables. It also makes set identities easy to check exhaustively. A universe of n elements has 2ⁿ subsets, so an identity in two sets has 4ⁿ cases and one in three sets has 8ⁿ. For a universe of 4 that is 4,096 triples, few enough to check every one. Since each element behaves independently, an identity that holds on a one-element universe holds on every universe, which is why set algebra and Boolean algebra are the same algebra.

::: math
\[ A \cup B \leftrightarrow a \mid b, \qquad A \cap B \leftrightarrow a \,\&\, b, \qquad A^c \leftrightarrow \text{FULL} \oplus a, \qquad A - B \leftrightarrow a \,\&\, (\text{FULL} \oplus b) \]
In code: check six set identities on every triple of subsets of a four-element universe; for any that fail, show the smallest counterexample as explicit sets.
:::

Predict before running: is set difference associative, A − (B − C) = (A − B) − C?

```python type
n = 4
FULL = (1 << n) - 1
subsets = range(1 << n)
as_set = lambda m: {k for k in range(n) if (m >> k) & 1}
diff = lambda a, b: a & (FULL ^ b)
identities = {
    "De Morgan: (A ∪ B)ᶜ = Aᶜ ∩ Bᶜ": lambda A, B, C: FULL ^ (A | B) == (FULL ^ A) & (FULL ^ B),
    "distributive: A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C)": lambda A, B, C: A & (B | C) == (A & B) | (A & C),
    "A − (B ∪ C) = (A − B) ∩ (A − C)": lambda A, B, C: diff(A, B | C) == diff(A, B) & diff(A, C),
    "symmetric difference is associative": lambda A, B, C: (A ^ B) ^ C == A ^ (B ^ C),
    "difference is associative?": lambda A, B, C: diff(A, diff(B, C)) == diff(diff(A, B), C),
    "A ∪ (B − C) = (A ∪ B) − C ?": lambda A, B, C: A | diff(B, C) == diff(A | B, C),
}
for name, holds in identities.items():
    fails = [(A, B, C) for A in subsets for B in subsets for C in subsets if not holds(A, B, C)]
    if not fails:
        print(f"holds on all {16**3} triples: {name}")
    else:
        A, B, C = min(fails, key=lambda t: bin(t[0]).count("1") + bin(t[1]).count("1") + bin(t[2]).count("1"))
        print(f"FAILS ({len(fails)} triples): {name}\n    smallest counterexample A = {as_set(A)}, B = {as_set(B)}, C = {as_set(C)}")
```

```output
holds on all 4096 triples: De Morgan: (A ∪ B)ᶜ = Aᶜ ∩ Bᶜ
holds on all 4096 triples: distributive: A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C)
holds on all 4096 triples: A − (B ∪ C) = (A − B) ∩ (A − C)
holds on all 4096 triples: symmetric difference is associative
FAILS (2800 triples): difference is associative?
    smallest counterexample A = {0}, B = set(), C = {0}
FAILS (2800 triples): A ∪ (B − C) = (A ∪ B) − C ?
    smallest counterexample A = {0}, B = set(), C = {0}
```

The four true identities hold on all 4,096 triples, and the two false ones fail with tiny counterexamples. Difference is not associative. With A = C = {0} and B empty, A − (B − C) keeps 0 because B − C is empty, while (A − B) − C removes it. The other failure is a mistake people make when moving a difference across a union: if an element is in A and in C, then the left side keeps it, because it came from A, while the right side removes it. The smallest counterexamples use a single element, as the element-by-element argument predicts: any failure shows up already on a one-element universe. Exhaustive checks like this are how a library's set operations are tested, and the bit-pattern representation makes each check a few machine instructions.

## 3. The power set and subset sum

The **power set** P(S) is the set of all subsets of S. For |S| = n it has 2ⁿ members, one for each bit pattern from 0 to 2ⁿ − 1. Searching it solves many problems by brute force, for example **subset sum**: given n weights, is there a subset whose total is exactly a target? Brute force checks all 2ⁿ subsets, about a million for n = 20 and a trillion for n = 40. A classic improvement, **meet in the middle**, splits the weights into two halves, lists the 2^{n/2} subset sums of each half, sorts one list, and for each sum s in the other list looks up target − s. That costs about 2^{n/2} work instead of 2ⁿ, the square root, turning a trillion into about a million. Subset sum is NP-complete, so no method is known that is fast for every input, but halving the exponent matters enormously in practice.

::: math
\[ |\mathcal P(S)| = 2^{|S|}, \qquad \text{brute force } O(2^n), \qquad \text{meet in the middle } O(2^{n/2}\, n) \]
In code: for 22 random weights, compute every subset sum at once with NumPy bit operations and count the subsets that hit a target; then solve the same problem by meet in the middle, count the subsets the same way, and compare the number of sums each method computed.
:::

Predict before running: brute force will compute about four million subset sums. How many will meet in the middle compute?

```python type
rng3 = np.random.default_rng(11)
weights = rng3.integers(1, 1000, size=22)
target = int(weights.sum() // 3)
n_w = len(weights)

masks = np.arange(1 << n_w, dtype=np.int64)
sums = np.zeros(1 << n_w, dtype=np.int64)
for k, w in enumerate(weights):
    sums += int(w) * ((masks >> k) & 1)
brute_hits = np.flatnonzero(sums == target)
print(f"{n_w} weights, target {target}")
print(f"brute force: {len(sums):,} subset sums computed, {len(brute_hits)} subsets hit the target")
example = [int(w) for k, w in enumerate(weights) if (brute_hits[0] >> k) & 1]
print("one solution:", example, "sum =", sum(example))

def all_sums(ws):
    out = np.zeros(1, dtype=np.int64)
    for w in ws:
        out = np.concatenate([out, out + int(w)])     # each weight doubles the list: without it, with it
    return out

left, right = all_sums(weights[:n_w // 2]), all_sums(weights[n_w // 2:])
right_sorted = np.sort(right)
lo = np.searchsorted(right_sorted, target - left, side="left")
hi = np.searchsorted(right_sorted, target - left, side="right")
print(f"meet in the middle: {len(left) + len(right):,} subset sums computed, {int((hi - lo).sum())} subsets hit the target")
print(f"work ratio: {len(sums) / (len(left) + len(right)):.0f} times fewer sums")
```

```output
22 weights, target 3762
brute force: 4,194,304 subset sums computed, 510 subsets hit the target
one solution: [134, 797, 590, 601, 712, 928] sum = 3762
meet in the middle: 4,096 subset sums computed, 510 subsets hit the target
work ratio: 1024 times fewer sums
```

Brute force computes all 4,194,304 subset sums and finds 510 subsets that hit the target exactly. With 22 weights below 1,000, the sums can take at most about 11,000 different values, so each value is reached by hundreds of subsets. Meet in the middle computes just 2 × 2,048 = 4,096 sums, a thousand times fewer, sorts one half, and uses binary search to find the matching partners. It finds exactly the same number of solutions, because every subset splits uniquely into a left part and a right part. The power set's size is the obstacle in both methods. Meet in the middle does not escape exponential growth, but it halves the exponent, and that is the difference between a problem with 40 weights being out of reach and solvable in a second. The same idea underlies attacks on double encryption and some of the best algorithms for knapsack problems.

::: challenge The power set [medium]
Write `power_set(items)` returning a list of all subsets of the list `items` (no repeats in items), each as a Python set, using the bit pattern of each integer from 0 to 2ⁿ − 1.
```python starter
def power_set(items):
    return [{items[k]} for k in range(len(items))]
```
```python solution
def power_set(items):
    n = len(items)
    return [{items[k] for k in range(n) if (m >> k) & 1} for m in range(1 << n)]
```
```python test
_ps = power_set(["a", "b", "c"])
assert len(_ps) == 8, "Three items have 8 subsets."
assert set() in _ps and {"a", "b", "c"} in _ps, "The empty set and the whole set are subsets."
assert len({frozenset(s) for s in _ps}) == 8, "No subset appears twice."
assert len(power_set(list(range(10)))) == 1024, "2^10 subsets."
"SUCCESS: You generated the power set."
```
Hint: integer m picks out item k when bit k of m is 1.
:::

## 4. Estimating overlap: MinHash

How similar are two documents, or two customers' purchase histories? A standard measure is the **Jaccard similarity** J(A, B) = |A ∩ B|/|A ∪ B| of their sets of features, such as the sets of five-word phrases they contain. Computing it exactly for millions of pairs of large sets is too slow. **MinHash** (Broder, 1997) gives a fast estimate. Apply a random hash function h to every element and keep only the minimum value over each set. The probability that two sets share the same minimum is exactly J(A, B), because the element of A ∪ B with the smallest hash is equally likely to be any of them, and the minima agree exactly when it lies in A ∩ B. With k independent hash functions, the fraction of matching minima estimates J with standard error √(J(1 − J)/k), and each set is summarised by just k numbers, its **signature**.

::: math
\[ \Pr\left[\min_{a \in A} h(a) = \min_{b \in B} h(b)\right] = \frac{|A \cap B|}{|A \cup B|}, \qquad \hat J = \frac{\#\text{matches}}{k}, \qquad \operatorname{se}(\hat J) = \sqrt{\frac{J(1 - J)}{k}} \]
In code: make pairs of sets of about 5,000 elements with known overlaps, compute their MinHash signatures with k random hash functions of the form (a·x + b) mod p, and compare the estimated similarity with the exact one for k = 16, 64 and 256.
:::

Predict before running: with k = 64, roughly how far off will a typical estimate be when the true similarity is 0.5?

```python type
P = 2_147_483_647                                         # a prime larger than every element
def minhash_signature(S, a, b):
    x = np.fromiter(S, dtype=np.int64)
    return ((a[:, None] * x[None, :] + b[:, None]) % P).min(axis=1)

rng4 = np.random.default_rng(21)
pairs = []
for target_j in (0.1, 0.3, 0.5, 0.8):
    shared = int(round(10_000 * target_j / (1 + target_j)))   # |A| = |B| = 5000, |A ∩ B| = shared
    pool = rng4.choice(10**9, size=10_000 - shared, replace=False)
    common = set(pool[:shared].tolist())
    A = common | set(pool[shared:5000].tolist())
    B = common | set(pool[5000:10_000 - shared].tolist())
    pairs.append((A, B))
rows = []
for k in (16, 64, 256):
    a = rng4.integers(1, P, size=k); b = rng4.integers(0, P, size=k)
    for A, B in pairs:
        J = len(A & B) / len(A | B)
        est = float(np.mean(minhash_signature(A, a, b) == minhash_signature(B, a, b)))
        rows.append({"k": k, "exact J": round(J, 3), "MinHash estimate": round(est, 3), "error": round(est - J, 3),
                     "predicted se": round(math.sqrt(J * (1 - J) / k), 3)})
print(pd.DataFrame(rows).to_string(index=False))
print(f"\nsignature size: k numbers per set instead of about 5,000 elements")
```

```output
  k  exact J  MinHash estimate  error  predicted se
 16      0.1             0.062 -0.037         0.075
 16      0.3             0.312  0.012         0.115
 16      0.5             0.250 -0.250         0.125
 16      0.8             0.938  0.138         0.100
 64      0.1             0.094 -0.006         0.037
 64      0.3             0.359  0.059         0.057
 64      0.5             0.453 -0.047         0.062
 64      0.8             0.750 -0.050         0.050
256      0.1             0.086 -0.014         0.019
256      0.3             0.332  0.032         0.029
256      0.5             0.531  0.031         0.031
256      0.8             0.797 -0.003         0.025

signature size: k numbers per set instead of about 5,000 elements
```

The estimates scatter around the exact similarity with errors of the size the formula predicts: around ±0.12 for k = 16, ±0.06 for k = 64 and ±0.03 for k = 256 when J is near 0.5, smaller near 0 or 1. Individual estimates can stray further: with k = 16 the pair with J = 0.5 came out at 0.25, two standard errors low, the kind of miss that happens about one time in twenty. Quadrupling k halves the error, the usual 1/√k law for averages of independent trials. Each set is replaced by a signature of k numbers, so comparing two documents costs k comparisons however long they are, and the signatures can be grouped so that only likely-similar pairs are compared at all (locality-sensitive hashing). Search engines use this to detect near-duplicate web pages among billions, and plagiarism checkers and genome comparison tools use it too.

## 5. Infinite sets: countable and uncountable

Two sets have the same **cardinality** if their elements can be paired off exactly, by a one-to-one correspondence. For finite sets this is just counting, but for infinite sets it gives surprises. The even numbers can be paired with all the natural numbers (n ↔ 2n), so a part can be as big as the whole. The positive rationals are **countable**: they can be listed as a sequence that reaches each one. The Calkin–Wilf sequence 1, 1/2, 2, 1/3, 3/2, 2/3, 3, … lists every positive fraction in lowest terms exactly once, using the rule x ↦ 1/(2⌊x⌋ − x + 1). The real numbers are not countable. Given any list of infinite binary sequences, build a new one whose k-th digit differs from the k-th digit of the k-th sequence: it differs from every sequence on the list, so no list contains them all. This is Cantor's **diagonal argument**, and the same idea proves **Cantor's theorem**: no set can be mapped onto its own power set, so P(S) is always strictly bigger than S.

::: math
\[ x_{k+1} = \frac{1}{2\lfloor x_k \rfloor - x_k + 1}, \qquad d_k = 1 - s_k(k) \;\Rightarrow\; d \ne s_k \;\forall k, \qquad f: S \to \mathcal P(S) \text{ never onto: } D = \{x : x \notin f(x)\} \]
In code: generate the Calkin–Wilf sequence with exact fractions and check that its first terms include every fraction p/q with p, q ≤ 10 in lowest terms exactly once; build the diagonal sequence for a list of 12 random binary sequences; and check every function from a three-element set to its power set to confirm that none is onto and that the diagonal set D is always missed.
:::

Predict before running: there are 8³ = 512 functions from a three-element set to its eight subsets. How many of them are onto?

```python type
from fractions import Fraction
x = Fraction(1)
seq = [x]
while len(seq) < 2000:
    x = 1 / (2 * math.floor(x) - x + 1)
    seq.append(x)
print("Calkin-Wilf starts:", ", ".join(str(q) for q in seq[:12]))
wanted = {Fraction(p, q) for p in range(1, 11) for q in range(1, 11) if math.gcd(p, q) == 1}
positions = {q: i for i, q in reversed(list(enumerate(seq)))}
print(f"fractions p/q with p, q <= 10 in lowest terms: {len(wanted)}; all appear: {wanted <= set(seq)}; "
      f"no repeats in 2000 terms: {len(set(seq)) == len(seq)}; latest first appearance: position {max(positions[q] for q in wanted)}")

rng5 = np.random.default_rng(8)
listing = rng5.integers(0, 2, size=(12, 12))
diagonal = 1 - np.diag(listing)
print("\nlist of sequences (first 12 digits each), diagonal digits in brackets:")
for k, row in enumerate(listing):
    print("  " + "".join(f"[{d}]" if j == k else f" {d} " for j, d in enumerate(row)))
print("  new sequence:", "".join(map(str, diagonal)), "  differs from every row:", all((diagonal != row).any() for row in listing))

S = [0, 1, 2]
power = [frozenset(c) for r in range(4) for c in itertools.combinations(S, r)]
onto, misses_D = 0, 0
for images in itertools.product(power, repeat=3):
    f = dict(zip(S, images))
    onto += set(images) == set(power)
    D = frozenset(s for s in S if s not in f[s])
    misses_D += D not in images
print(f"\nfunctions S -> P(S): {len(power) ** 3}; onto: {onto}; functions whose image misses their diagonal set D: {misses_D}")
```

```output
Calkin-Wilf starts: 1, 1/2, 2, 1/3, 3/2, 2/3, 3, 1/4, 4/3, 3/5, 5/2, 2/5
fractions p/q with p, q <= 10 in lowest terms: 63; all appear: True; no repeats in 2000 terms: True; latest first appearance: position 1022

list of sequences (first 12 digits each), diagonal digits in brackets:
  [1] 0  0  1  0  0  1  1  1  1  0  0
   1 [0] 0  0  0  0  1  0  1  0  1  0
   0  0 [0] 0  1  1  1  0  0  0  0  1
   0  1  0 [1] 0  1  1  0  1  0  1  0
   1  0  0  0 [0] 0  1  0  1  1  0  0
   0  1  0  0  0 [0] 1  0  1  0  0  0
   1  0  1  1  1  1 [0] 0  0  1  0  1
   0  1  1  0  0  0  0 [1] 0  1  1  0
   0  0  1  0  0  0  1  1 [1] 1  0  1
   1  0  1  1  0  0  1  1  1 [0] 0  0
   0  0  1  0  1  0  0  0  0  0 [1] 0
   1  1  0  0  1  0  0  1  0  1  1 [1]
  new sequence: 011011100100   differs from every row: True

functions S -> P(S): 512; onto: 0; functions whose image misses their diagonal set D: 512
```

The Calkin–Wilf rule, using nothing but the floor function, lists 1, 1/2, 2, 1/3, 3/2, 2/3, 3, 1/4, …, and within its first 2,000 terms every fraction with numerator and denominator up to 10 appears exactly once, with no repeats anywhere: the positive rationals can be counted, although they are dense on the number line. The diagonal construction takes 12 sequences and produces one that differs from the k-th sequence in its k-th digit, so it is none of them. Extended to an infinite list, this shows that infinite binary sequences, and therefore real numbers, cannot be listed. For the three-element set, none of the 512 functions to its power set is onto, which is no surprise since 3 elements cannot cover 8 subsets. But the reason is the one that works for every set, infinite ones included: for every single function, the diagonal set D = {x : x ∉ f(x)} is missed. If D were f(d) for some d, then d ∈ D would hold exactly when d ∉ D, a contradiction. So there is an endless ladder of ever larger infinities. The next lesson studies relations, the sets of pairs that connect elements, and the equivalence classes they create.

## Reference: sets and set operations

- ∪ (or), ∩ (and), − (and not), △ (xor), complement relative to a universe; set-builder notation ↔ comprehensions.
- Bit-pattern sets: |, &, ^, & ~; identities hold for all sets iff they hold on a one-element universe; set algebra is Boolean algebra.
- |P(S)| = 2ⁿ; subset sum by brute force is O(2ⁿ); meet in the middle is about O(2^{n/2}).
- Jaccard J = |A ∩ B|/|A ∪ B|; MinHash: Pr[min hashes agree] = J; error ≈ √(J(1 − J)/k).
- Same cardinality = one-to-one correspondence; ℚ is countable (Calkin–Wilf); ℝ is not (diagonal argument); |P(S)| > |S| always (Cantor).

As a transfer task, take two texts of a few thousand words, form the sets of their three-word phrases (shingles), compute their exact Jaccard similarity, and estimate it with MinHash for k = 32 and 128; then change 5% of the words in one text and see how much the similarity drops. The next lesson is relations and equivalence classes.
