# Relations and equivalence classes

"Divides", "is less than", "has the same remainder as", "is reachable from", "is a prerequisite of": each connects some pairs of objects and not others. Mathematically, a **relation** on a set S is simply a set of ordered pairs (a, b) of elements of S, the pairs that are related. Relations are the structure behind databases (a table is a relation), graphs (the edges), orderings and classifications. A few properties decide what a relation is good for. Relations that behave like "has the same … as" chop a set into non-overlapping groups, **equivalence classes**. Relations that behave like "is at most" arrange it into an **order**, possibly with incomparable elements.

This lesson stores relations as Boolean matrices and checks their properties; groups elements into equivalence classes with a canonical key and with the union–find structure; computes which pairs are connected through chains of the relation, the **transitive closure**; studies the divisibility order through its Hasse diagram, chains and antichains; and counts, by brute force over all 65,536 relations on four elements, how many have each property.

Prerequisites: [sets and set operations](#/notebook-lab?lesson=math-sets), [logic and propositions](#/notebook-lab?lesson=math-logic-and-propositions) and [matrix multiplication](#/notebook-lab?lesson=math-matrix-multiplication). Run the demos in order: the first one imports the libraries and defines the helpers the rest use.

## 1. Relations and their properties

A relation R on a set of n elements can be stored as an n × n Boolean matrix M with M[a, b] = 1 when a R b. Four properties matter most. R is **reflexive** if every element is related to itself, so the diagonal is all ones. It is **symmetric** if a R b implies b R a, so M equals its transpose. It is **antisymmetric** if a R b and b R a happen together only when a = b. It is **transitive** if a R b and b R c imply a R c. In matrix terms, every pair joined by a two-step path must already be joined directly: wherever the Boolean product M·M has a 1, M must have one too. A relation that is reflexive, symmetric and transitive is an **equivalence relation**. One that is reflexive, antisymmetric and transitive is a **partial order**.

::: math
\[ \text{reflexive: } M_{aa} = 1; \quad \text{symmetric: } M = M^{\mathsf T}; \quad \text{antisymmetric: } M \wedge M^{\mathsf T} \subseteq I; \quad \text{transitive: } (M \cdot M > 0) \subseteq M \]
In code: build six relations on {1, …, 12} as Boolean matrices, test the four properties of each, and classify each as an equivalence relation, a partial order, or neither.
:::

Predict before running: "differ by at most 1" is reflexive and symmetric. Is it transitive?

```python type
import itertools
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

S = list(range(1, 13))
def matrix(rel):
    return np.array([[bool(rel(a, b)) for b in S] for a in S])

def properties(M):
    n = len(M)
    reflexive = bool(M.diagonal().all())
    symmetric = bool((M == M.T).all())
    antisymmetric = bool(not (M & M.T & ~np.eye(n, dtype=bool)).any())
    two_step = (M.astype(int) @ M.astype(int)) > 0
    transitive = bool(not (two_step & ~M).any())
    return reflexive, symmetric, antisymmetric, transitive

relations = {
    "a divides b": lambda a, b: b % a == 0,
    "a ≡ b (mod 3)": lambda a, b: (a - b) % 3 == 0,
    "a < b": lambda a, b: a < b,
    "|a − b| ≤ 1": lambda a, b: abs(a - b) <= 1,
    "gcd(a, b) > 1": lambda a, b: math.gcd(a, b) > 1,
    "same number of digits": lambda a, b: len(str(a)) == len(str(b)),
}
rows = []
for name, rel in relations.items():
    r, s, a, t = properties(matrix(rel))
    kind = "equivalence" if r and s and t else "partial order" if r and a and t else "strict order" if a and t and not r else "neither"
    rows.append({"relation": name, "reflexive": r, "symmetric": s, "antisymmetric": a, "transitive": t, "kind": kind})
print(pd.DataFrame(rows).to_string(index=False))
M = matrix(relations["|a − b| ≤ 1"])
two = (M.astype(int) @ M.astype(int)) > 0
a, b = np.argwhere(two & ~M)[0]
print(f"\n|a-b| <= 1 fails transitivity: {S[a]} ~ {S[a] + 1} and {S[a] + 1} ~ {S[b]}, but not {S[a]} ~ {S[b]}")
```

```output
             relation  reflexive  symmetric  antisymmetric  transitive          kind
          a divides b       True      False           True        True partial order
        a ≡ b (mod 3)       True       True          False        True   equivalence
                a < b      False      False           True        True  strict order
          |a − b| ≤ 1       True       True          False       False       neither
        gcd(a, b) > 1      False       True          False       False       neither
same number of digits       True       True          False        True   equivalence

|a-b| <= 1 fails transitivity: 1 ~ 2 and 2 ~ 3, but not 1 ~ 3
```

"Congruent mod 3" and "same number of digits" are equivalence relations: each says that two numbers share a feature, a remainder or a length, and sharing a feature is automatically reflexive, symmetric and transitive. "Divides" is a partial order: it is reflexive and transitive, and antisymmetric because a | b and b | a force a = b among positive integers. "Less than" is a **strict order**: transitive and antisymmetric (vacuously, since a < b and b < a never both hold), but not reflexive. "Differ by at most 1" fails transitivity, as the example shows: 1 ~ 2 and 2 ~ 3 but 1 and 3 differ by 2. That is why "close to" cannot be used to sort things into groups: chains of small steps lead far away. "Share a common factor" is not transitive either (gcd(2, 6) > 1 and gcd(6, 3) > 1, but gcd(2, 3) = 1), and it is not reflexive because gcd(1, 1) = 1.

::: challenge Transitivity [easy]
Write `is_transitive(pairs)` for a relation given as a Python set of tuples (a, b): return True when (a, b) and (b, c) in the set always imply (a, c) is in it.
```python starter
def is_transitive(pairs):
    return all((b, a) in pairs for a, b in pairs)
```
```python solution
def is_transitive(pairs):
    return all((a, d) in pairs for a, b in pairs for c, d in pairs if b == c)
```
```python test
assert is_transitive({(1, 2), (2, 3), (1, 3)}), "A three-element chain with its shortcut is transitive."
assert not is_transitive({(1, 2), (2, 3)}), "Missing (1, 3)."
assert is_transitive(set()) and is_transitive({(1, 1)}), "Empty and single-loop relations are transitive."
assert not is_transitive({(1, 2), (2, 1)}), "1 R 2 and 2 R 1 require 1 R 1."
"SUCCESS: You tested transitivity."
```
Hint: look at every pair of pairs (a, b), (c, d) with b = c, and require (a, d).
:::

## 2. Equivalence classes

An equivalence relation splits its set into **equivalence classes**: the class of a is the set of everything equivalent to a. Two classes are either identical or disjoint, so the classes form a **partition**, every element in exactly one class. Conversely, any partition defines an equivalence relation, "in the same part". There are two practical ways to compute the classes. If each element has a **canonical key**, a feature that two elements share exactly when they are equivalent, then grouping by the key gives the classes directly: anagrams share their sorted letters. If instead the equivalence is given by a list of pairs known to be equivalent, as with "these two accounts belong to the same person", the classes are the connected groups, found by the **union–find** structure, which merges groups as pairs arrive and answers "same class?" almost instantly.

::: math
\[ [a] = \{x \in S : x \sim a\}, \qquad [a] = [b] \text{ or } [a] \cap [b] = \varnothing, \qquad \bigcup_a [a] = S \]
In code: group a list of words into anagram classes by sorted letters; then take 10,000 accounts and 7,000 random "same person" links, find the classes with union–find (with path halving and union by size), and compare the number of classes and the largest class with a check by breadth-first search.
:::

Predict before running: with 10,000 accounts and 7,000 random links, roughly how many separate people (classes) will there be?

```python type
words = ["listen", "silent", "enlist", "google", "inlets", "banana", "tinsel", "stone", "tones", "notes", "onset", "seton", "abc", "cab", "bca", "rat", "tar", "art", "star", "tsar", "arts"]
classes = {}
for w in words:
    classes.setdefault("".join(sorted(w)), []).append(w)
print("anagram classes:")
for key, group in sorted(classes.items(), key=lambda kv: -len(kv[1])):
    print(f"  {key:8s} {group}")

class UnionFind:
    def __init__(self, n):
        self.parent, self.size = list(range(n)), [1] * n
    def find(self, a):
        while self.parent[a] != a:
            self.parent[a] = self.parent[self.parent[a]]     # path halving
            a = self.parent[a]
        return a
    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra; self.size[ra] += self.size[rb]
        return True

rng = np.random.default_rng(4)
n_acc, n_links = 10_000, 7_000
links = rng.integers(0, n_acc, size=(n_links, 2))
uf = UnionFind(n_acc)
merges = sum(uf.union(int(a), int(b)) for a, b in links)
roots = [uf.find(a) for a in range(n_acc)]
sizes = pd.Series(roots).value_counts()
print(f"\nunion-find: {sizes.size} classes ({n_acc} accounts - {merges} successful merges), largest class {sizes.iloc[0]}, singletons {(sizes == 1).sum()}")

adj = [[] for _ in range(n_acc)]
for a, b in links:
    adj[a].append(b); adj[b].append(a)
seen, comps = [False] * n_acc, []
for s in range(n_acc):
    if not seen[s]:
        stack, count = [s], 0; seen[s] = True
        while stack:
            v = stack.pop(); count += 1
            for w in adj[v]:
                if not seen[w]:
                    seen[w] = True; stack.append(w)
        comps.append(count)
print(f"graph search check: {len(comps)} classes, largest {max(comps)}")
```

```output
anagram classes:
  eilnst   ['listen', 'silent', 'enlist', 'inlets', 'tinsel']
  enost    ['stone', 'tones', 'notes', 'onset', 'seton']
  abc      ['abc', 'cab', 'bca']
  art      ['rat', 'tar', 'art']
  arst     ['star', 'tsar', 'arts']
  eggloo   ['google']
  aaabnn   ['banana']

union-find: 3220 classes (10000 accounts - 6780 successful merges), largest class 5187, singletons 2467
graph search check: 3220 classes, largest 5187
```

Sorting the letters gives each word a canonical key, and grouping by it splits the list into anagram classes in one pass, with each word in exactly one class. "Star", "tsar" and "arts" share the key "arst"; "listen", "silent", "enlist", "inlets" and "tinsel" form a class of five, and so do "stone", "tones", "notes", "onset" and "seton"; "google" and "banana" are classes of one. The account problem has no such key, only links. Union–find processes the 7,000 links and ends with 3,220 classes: the 10,000 accounts minus the 6,780 links that actually merged two different classes, since each such link reduces the count by exactly one. Links between accounts already in the same class change nothing. A breadth-first search over the same links finds the same classes. The largest class, 5,187 accounts, is enormous next to the 2,467 singletons. Each link touches two accounts, so the average account has 1.4 links, and random linking passes a sharp threshold at an average of 1: below it all classes stay small, above it a single giant class suddenly swallows a large share of everything. Here it holds over half the accounts. In real deduplication, a giant class like this usually signals bad links, such as a shared office phone number joining thousands of unrelated people. Union–find is the standard tool for deduplicating records, finding connected regions in images and building minimum spanning trees.

::: challenge Counting classes with union–find [medium]
Write `count_classes(n, pairs)` returning the number of equivalence classes on elements 0, …, n − 1 generated by the list of pairs (a, b) declared equivalent. Implement a small union–find with a parent list.
```python starter
def count_classes(n, pairs):
    return n - len(pairs)
```
```python solution
def count_classes(n, pairs):
    parent = list(range(n))
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    classes = n
    for a, b in pairs:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            classes -= 1
    return classes
```
```python test
assert count_classes(5, []) == 5, "No links: every element alone."
assert count_classes(5, [(0, 1), (1, 2), (0, 2)]) == 3, "The third link is redundant: {0,1,2}, {3}, {4}."
assert count_classes(4, [(0, 1), (2, 3), (1, 3)]) == 1, "All linked through a chain."
_r = np.random.default_rng(0); _p = [tuple(map(int, _r.integers(0, 50, 2))) for _ in range(40)]
_adj = {i: set() for i in range(50)}
for _a, _b in _p: _adj[_a].add(_b); _adj[_b].add(_a)
_seen, _c = set(), 0
for _s in range(50):
    if _s not in _seen:
        _c += 1; _st = [_s]; _seen.add(_s)
        while _st:
            _v = _st.pop()
            for _w in _adj[_v]:
                if _w not in _seen: _seen.add(_w); _st.append(_w)
assert count_classes(50, _p) == _c, "Must match a graph search on random links."
"SUCCESS: You counted equivalence classes."
```
Hint: each link that joins two different roots reduces the number of classes by one; a link inside one class changes nothing.
:::

## 3. Transitive closure

Many relations are given by their direct links only: "course A is a direct prerequisite of course B", "station X has a direct train to station Y". The question is usually about chains: is A needed before B at all, can one get from X to Y with changes? The **transitive closure** R⁺ is the smallest transitive relation containing R: a R⁺ b exactly when a chain a R x₁ R x₂ … R b exists. **Warshall's algorithm** computes it in n³ steps. For each intermediate element k in turn, it adds a → b whenever a → k and k → b are already known. Adding the diagonal makes the closure reflexive too, and closing R ∪ Rᵀ gives the smallest equivalence relation containing R, whose classes are the connected groups of section 2.

::: math
\[ R^+ = R \cup R^2 \cup R^3 \cup \cdots, \qquad \text{Warshall: for } k: \; M_{ab} \leftarrow M_{ab} \vee (M_{ak} \wedge M_{kb}) \]
In code: a course catalogue with 12 courses and their direct prerequisites; compute the transitive closure with Warshall's algorithm and by repeated Boolean matrix multiplication; list everything a final-year course depends on; and detect a cycle by checking the closure's diagonal after a careless edit.
:::

Predict before running: if someone adds "Calculus 1 requires Machine Learning", what will the closure's diagonal reveal?

```python type
courses = ["Algebra", "Calc1", "Calc2", "LinAlg", "Prob", "Stats", "Prog1", "Prog2", "DataStruct", "Algorithms", "NumMethods", "MachineLearning"]
idx = {c: i for i, c in enumerate(courses)}
direct = [("Algebra", "Calc1"), ("Calc1", "Calc2"), ("Algebra", "LinAlg"), ("Calc1", "Prob"), ("Prob", "Stats"),
          ("Prog1", "Prog2"), ("Prog2", "DataStruct"), ("DataStruct", "Algorithms"), ("Calc2", "NumMethods"),
          ("LinAlg", "NumMethods"), ("Prog2", "NumMethods"), ("Stats", "MachineLearning"), ("LinAlg", "MachineLearning"),
          ("Algorithms", "MachineLearning")]

def warshall(M):
    M = M.copy()
    for k in range(len(M)):
        M |= np.outer(M[:, k], M[k, :])
    return M

def closure_by_powers(M):
    C = M.copy()
    while True:
        new = C | ((C.astype(int) @ M.astype(int)) > 0)
        if (new == C).all():
            return C
        C = new

n = len(courses)
M = np.zeros((n, n), dtype=bool)
for a, b in direct:
    M[idx[a], idx[b]] = True
W = warshall(M)
print(f"direct links: {int(M.sum())}, pairs in the closure: {int(W.sum())}; Warshall agrees with matrix powers: {(W == closure_by_powers(M)).all()}")
print("MachineLearning depends on:", [courses[i] for i in np.flatnonzero(W[:, idx['MachineLearning']])])
print("Calc1 is needed for:", [courses[j] for j in np.flatnonzero(W[idx['Calc1'], :])])

M_bad = M.copy(); M_bad[idx["MachineLearning"], idx["Calc1"]] = True
W_bad = warshall(M_bad)
print("\nafter adding MachineLearning -> Calc1, courses that are their own prerequisite:", [courses[i] for i in np.flatnonzero(W_bad.diagonal())])
```

```output
direct links: 14, pairs in the closure: 30; Warshall agrees with matrix powers: True
MachineLearning depends on: ['Algebra', 'Calc1', 'LinAlg', 'Prob', 'Stats', 'Prog1', 'Prog2', 'DataStruct', 'Algorithms']
Calc1 is needed for: ['Calc2', 'Prob', 'Stats', 'NumMethods', 'MachineLearning']

after adding MachineLearning -> Calc1, courses that are their own prerequisite: ['Calc1', 'Prob', 'Stats', 'MachineLearning']
```

Fourteen direct prerequisite links close into many more pairs, and the two methods agree exactly. Machine Learning depends on more than half the catalogue, through chains such as Algebra → Calc1 → Prob → Stats → Machine Learning, and Calculus 1 is needed, directly or indirectly, for several later courses. After the careless edit, the closure's diagonal lights up: every course on the cycle Calc1 → Prob → Stats → Machine Learning → Calc1 becomes its own prerequisite, which is impossible to satisfy. A nonzero diagonal in the transitive closure is the standard test for a cycle in dependencies, used by build systems, spreadsheet engines (circular references) and package managers. Warshall's triple loop is the simplest exact method; for large sparse graphs a search from each node is faster.

## 4. Partial orders: Hasse diagrams, chains and antichains

A partial order can leave some pairs incomparable: neither 4 | 6 nor 6 | 4. Drawing every related pair is cluttered, so a partial order is drawn by its **Hasse diagram**, which keeps only the **covering pairs**, a < b with nothing strictly between them, and leaves the rest to transitivity. A **chain** is a set of mutually comparable elements, such as 1 | 2 | 4 | 8. An **antichain** is a set of mutually incomparable elements, such as {8, 12, 18, 30} under divisibility. **Mirsky's theorem** says the length of the longest chain equals the smallest number of antichains that cover the whole set. Dually, **Dilworth's theorem** says the largest antichain equals the smallest number of chains needed to cover it. In scheduling, chains are sequences of tasks that must run in order, and antichains are tasks that can run in parallel.

::: math
\[ a \lessdot b \iff a < b \text{ and no } c \text{ with } a < c < b, \qquad \max|\text{chain}| = \min \#\text{antichains covering } P \;(\text{Mirsky}) \]
In code: for the divisors of 360 under divisibility, find the covering pairs, the longest chain, and the partition into antichains by "height" (the length of the longest chain ending at each element); then check that the largest antichain is the middle layer by number of prime factors.
:::

Predict before running: 360 = 2³·3²·5. How many elements does the longest chain of divisors have?

```python type
N = 360
D = [d for d in range(1, N + 1) if N % d == 0]
less = lambda a, b: a != b and b % a == 0
covers = [(a, b) for a in D for b in D if less(a, b) and not any(less(a, c) and less(c, b) for c in D)]
print(f"{len(D)} divisors; related pairs (a < b): {sum(less(a, b) for a in D for b in D)}; covering pairs in the Hasse diagram: {len(covers)}")
print("every covering step multiplies by a prime:", all(b // a in (2, 3, 5) for a, b in covers))

height = {}
for d in D:                                     # D is sorted, so divisors come before multiples
    height[d] = 1 + max((height[a] for a in D if less(a, d)), default=0)
longest = max(height.values())
layers = {h: [d for d in D if height[d] == h] for h in range(1, longest + 1)}
print(f"longest chain: {longest} elements, e.g. 1 | 2 | 4 | 8 | 24 | 72 | 360")
for h, layer in layers.items():
    print(f"  antichain {h}: {layer}")
print(f"antichains used: {len(layers)} = longest chain (Mirsky); each layer is an antichain:",
      all(not less(a, b) for layer in layers.values() for a in layer for b in layer))
widest = max(len(l) for l in layers.values())
print(f"largest layer (middle, by number of prime factors): {widest} elements")
```

```output
24 divisors; related pairs (a < b): 156; covering pairs in the Hasse diagram: 46
every covering step multiplies by a prime: True
longest chain: 7 elements, e.g. 1 | 2 | 4 | 8 | 24 | 72 | 360
  antichain 1: [1]
  antichain 2: [2, 3, 5]
  antichain 3: [4, 6, 9, 10, 15]
  antichain 4: [8, 12, 18, 20, 30, 45]
  antichain 5: [24, 36, 40, 60, 90]
  antichain 6: [72, 120, 180]
  antichain 7: [360]
antichains used: 7 = longest chain (Mirsky); each layer is an antichain: True
largest layer (middle, by number of prime factors): 6 elements
```

The 24 divisors of 360 have many related pairs, but the Hasse diagram needs only the covering pairs, each of which multiplies by a single prime: moving up one level adds one prime factor. The longest chain has 7 elements, one more than the six prime factors of 360 counted with repetition (2, 2, 2, 3, 3, 5), because it starts at 1. Grouping divisors by height, which here is one plus the number of prime factors, gives seven antichains: no two divisors with the same number of prime factors can divide each other. So the minimum number of antichains equals the longest chain, as Mirsky's theorem says. The largest antichain is the middle layer, the divisors with three prime factors. A theorem of de Bruijn and others guarantees that for divisors the middle layer is always a largest antichain, which by Dilworth's theorem is also the minimum number of chains covering all 24 divisors.

## 5. Counting relations

A relation on n elements is any subset of the n² ordered pairs, so there are 2^{n²} of them: 16 for n = 2, 512 for n = 3 and 65,536 for n = 4. How many are reflexive, symmetric, transitive, equivalences, partial orders? Some counts have formulas. Reflexive relations fix the n diagonal entries, leaving 2^{n² − n}. Symmetric relations choose the diagonal and the upper triangle freely, giving 2^{n(n+1)/2}. Equivalence relations correspond to partitions, counted by the **Bell numbers** 1, 2, 5, 15, 52, …, which satisfy B_{n+1} = Σₖ C(n, k)Bₖ. Transitive relations and partial orders have no simple formula, and brute force is the honest way to count them for small n.

::: math
\[ \#\text{relations} = 2^{n^2}, \quad \#\text{reflexive} = 2^{n^2 - n}, \quad \#\text{symmetric} = 2^{n(n+1)/2}, \quad \#\text{equivalence} = B_n, \quad B_{n+1} = \sum_{k=0}^{n}\binom{n}{k}B_k \]
In code: generate all 2^{n²} relations for n = 1 to 4 as a stack of Boolean matrices, test the properties with vectorised NumPy, count each kind, and compare with the formulas and the Bell numbers.
:::

Predict before running: of the 65,536 relations on four elements, how many are equivalence relations?

```python type
def all_relations(n):
    codes = np.arange(1 << (n * n), dtype=np.int64)
    bits = (codes[:, None] >> np.arange(n * n)) & 1
    return bits.reshape(-1, n, n).astype(bool)

def bell(n):
    B = [1]
    for m in range(n):
        B.append(sum(math.comb(m, k) * B[k] for k in range(m + 1)))
    return B[n]

rows = []
for n in range(1, 5):
    R = all_relations(n)
    eye = np.eye(n, dtype=bool)
    refl = R[:, eye].all(axis=1)
    sym = (R == R.transpose(0, 2, 1)).all(axis=(1, 2))
    anti = ~(R & R.transpose(0, 2, 1) & ~eye).any(axis=(1, 2))
    two = np.einsum("rij,rjk->rik", R.astype(np.int64), R.astype(np.int64)) > 0
    trans = ~(two & ~R).any(axis=(1, 2))
    rows.append({"n": n, "relations": len(R), "reflexive": int(refl.sum()), "2^(n^2-n)": 2 ** (n * n - n),
                 "symmetric": int(sym.sum()), "2^(n(n+1)/2)": 2 ** (n * (n + 1) // 2), "transitive": int(trans.sum()),
                 "equivalence": int((refl & sym & trans).sum()), "Bell": bell(n), "partial orders": int((refl & anti & trans).sum())})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 n  relations  reflexive  2^(n^2-n)  symmetric  2^(n(n+1)/2)  transitive  equivalence  Bell  partial orders
 1          2          1          1          2             2           2            1     1               1
 2         16          4          4          8             8          13            2     2               3
 3        512         64         64         64            64         171            5     5              19
 4      65536       4096       4096       1024          1024        3994           15    15             219
```

The brute-force counts match the formulas exactly: the reflexive and symmetric columns equal 2^{n² − n} and 2^{n(n+1)/2}, and the equivalence relations equal the Bell numbers 1, 2, 5, 15, because each equivalence relation is the same thing as a partition of the set into classes. Of 65,536 relations on four elements only 15 are equivalences and 219 are partial orders, a tiny fraction: transitivity is a demanding property. Transitive relations number 3,994 for n = 4 and have no known closed formula. Their counts for larger n were found by clever computer searches, not by a formula, and the same is true of partial orders. When a count has no formula, enumerating small cases and comparing them with a table of known sequences is how mathematicians form conjectures. The next lesson looks at the most important kind of relation of all, the one that pairs each input with exactly one output: functions.

## Reference: relations and equivalence classes

- Relation on S = set of ordered pairs = Boolean matrix; reflexive (diagonal), symmetric (M = Mᵀ), antisymmetric, transitive ((M·M > 0) ⊆ M).
- Equivalence = reflexive + symmetric + transitive ↔ partition into classes; compute by canonical keys or union–find.
- Transitive closure: Warshall M_ab ← M_ab ∨ (M_ak ∧ M_kb); a nonzero diagonal means a cycle.
- Partial order = reflexive + antisymmetric + transitive; Hasse diagram keeps covering pairs; longest chain = min antichains (Mirsky); largest antichain = min chains (Dilworth).
- Counts: 2^{n²} relations, 2^{n² − n} reflexive, 2^{n(n+1)/2} symmetric, Bell numbers of equivalences.

As a transfer task, take the 26 letters and the relation "looks similar when handwritten" from your own judgement (b–d, m–n, and so on), close it into an equivalence relation with union–find, and decide whether the classes it produces would make a sensible grouping for a handwriting recogniser; then check whether your original relation was already transitive. The next lesson is functions as mappings.
