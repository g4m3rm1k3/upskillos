# Functions as mappings

Earlier lessons treated functions as formulas: give x, compute f(x). Set theory gives a more general picture that covers formulas, lookup tables, hash functions, shuffles and database keys alike. A **function** f from a set A, its **domain**, to a set B, its **codomain**, is a relation that pairs every element of A with exactly one element of B. No formula is needed: any table that assigns one output to each input will do. Viewed this way, the important questions are about structure. Do different inputs always give different outputs? Is every possible output actually reached? What happens when the function is applied again and again?

This lesson counts functions between finite sets and the special ones that are **one-to-one**, **onto** or both; uses the birthday problem to see how quickly a random function stops being one-to-one, the reason hash collisions are unavoidable; treats shuffles as **permutations** and finds when they return to the start; iterates a function on a finite set, detects the cycle it falls into with two pointers, and uses that to factor numbers; and builds a one-to-one correspondence between pairs of numbers and single numbers.

Prerequisites: [relations and equivalence classes](#/notebook-lab?lesson=math-relations), [sets and set operations](#/notebook-lab?lesson=math-sets) and [composition and inverse functions](#/notebook-lab?lesson=math-composition-and-inverses). Run the demos in order: the first one imports the libraries the rest use.

## 1. One-to-one, onto, both

A function f : A → B is **injective** (one-to-one) if different inputs give different outputs: f(a) = f(a′) only when a = a′. It is **surjective** (onto) if every element of B is the output of some input: its **image** f(A) is all of B. It is **bijective** if it is both, which means it pairs A and B off exactly and has an inverse. Counting these for |A| = n and |B| = m is a good test of understanding. Each of the n inputs has m choices of output, so there are mⁿ functions. An injection must choose a different output for each input in turn, m(m − 1)⋯(m − n + 1) ways, which is zero if n > m. Surjections are harder to count: there are m!·S(n, m) of them, where the **Stirling number** S(n, m) counts the ways to split the n inputs into m non-empty groups, the groups that share an output.

::: math
\[ \#\{f: A \to B\} = m^n, \qquad \#\text{injective} = \frac{m!}{(m-n)!}, \qquad \#\text{surjective} = m!\,S(n, m), \qquad S(n, m) = mS(n-1, m) + S(n-1, m-1) \]
In code: enumerate every function between small sets as a tuple of outputs, count the injective, surjective and bijective ones, and compare with the formulas for all sizes up to n, m ≤ 5.
:::

Predict before running: how many functions from a 5-element set onto a 3-element set are there?

```python type
import itertools
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def stirling2(n, m):
    S = [[0] * (m + 1) for _ in range(n + 1)]
    S[0][0] = 1
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            S[i][j] = j * S[i - 1][j] + S[i - 1][j - 1]
    return S[n][m]

rows = []
for n in range(1, 6):
    for m in range(1, 6):
        inj = surj = bij = total = 0
        for f in itertools.product(range(m), repeat=n):          # f[i] is the output of input i
            total += 1
            one_to_one = len(set(f)) == n
            onto = len(set(f)) == m
            inj += one_to_one; surj += onto; bij += one_to_one and onto
        rows.append({"n=|A|": n, "m=|B|": m, "functions": total, "injective": inj, "formula m!/(m-n)!": math.perm(m, n),
                     "surjective": surj, "formula m! S(n,m)": math.factorial(m) * stirling2(n, m), "bijective": bij})
table = pd.DataFrame(rows)
print(table[table["n=|A|"] >= 3].to_string(index=False))
print("\nall counts match the formulas:", (table["injective"] == table["formula m!/(m-n)!"]).all() and (table["surjective"] == table["formula m! S(n,m)"]).all())
print("bijections exist only when n = m:", (table[table["bijective"] > 0]["n=|A|"] == table[table["bijective"] > 0]["m=|B|"]).all())
```

```output
 n=|A|  m=|B|  functions  injective  formula m!/(m-n)!  surjective  formula m! S(n,m)  bijective
     3      1          1          0                  0           1                  1          0
     3      2          8          0                  0           6                  6          0
     3      3         27          6                  6           6                  6          6
     3      4         64         24                 24           0                  0          0
     3      5        125         60                 60           0                  0          0
     4      1          1          0                  0           1                  1          0
     4      2         16          0                  0          14                 14          0
     4      3         81          0                  0          36                 36          0
     4      4        256         24                 24          24                 24         24
     4      5        625        120                120           0                  0          0
     5      1          1          0                  0           1                  1          0
     5      2         32          0                  0          30                 30          0
     5      3        243          0                  0         150                150          0
     5      4       1024          0                  0         240                240          0
     5      5       3125        120                120         120                120        120

all counts match the formulas: True
bijections exist only when n = m: True
```

Every count from enumeration matches its formula. From a 5-element set to a 3-element set there are 3⁵ = 243 functions, of which 150 are onto: 3! = 6 ways to assign outputs to the S(5, 3) = 25 ways of splitting five inputs into three non-empty groups. None of them are injective, because five inputs cannot have five different outputs among three values. Bijections appear only on the diagonal n = m, where there are n! of them. That is the finite form of the definition of "same size" from the sets lesson: two finite sets can be paired off exactly only when they have the same number of elements. Injections exist only when n ≤ m and surjections only when n ≥ m. The counts in between, such as 150 out of 243, are exactly what probability questions about random assignments need.

::: challenge Testing a function [easy]
Write `classify(f, codomain)` for a function given as a Python dict from inputs to outputs and a set `codomain`: return the pair (is_injective, is_surjective).
```python starter
def classify(f, codomain):
    return len(f) == len(codomain), len(f) == len(codomain)
```
```python solution
def classify(f, codomain):
    outputs = list(f.values())
    return len(set(outputs)) == len(outputs), set(outputs) == set(codomain)
```
```python test
assert classify({1: "a", 2: "b"}, {"a", "b", "c"}) == (True, False), "One-to-one but misses c."
assert classify({1: "a", 2: "a", 3: "b"}, {"a", "b"}) == (False, True), "Onto but 1 and 2 collide."
assert classify({1: "b", 2: "a"}, {"a", "b"}) == (True, True), "A bijection."
"SUCCESS: You classified a function."
```
Hint: injective means no output repeats; surjective means the set of outputs is the whole codomain.
:::

## 2. Random functions and the birthday problem

A hash function maps a huge set of possible inputs to a much smaller set of m outputs, so it cannot be injective. Even on a modest number of inputs, collisions arrive surprisingly early. If n inputs get independent, uniformly random outputs, the chance that all are different is (1 − 1/m)(1 − 2/m)⋯(1 − (n − 1)/m) ≈ e^{−n(n−1)/(2m)}. The approximation comes from 1 − x ≈ e^{−x}. A collision becomes more likely than not once n ≈ 1.18√m, which for birthdays (m = 365) is just 23 people. The square root is the key. A 32-bit hash, with four billion outputs, has an even chance of a collision after only about 77,000 inputs, which is why hash tables must handle collisions and why cryptographic hashes need outputs of 256 bits.

::: math
\[ \Pr[\text{injective}] = \prod_{k=0}^{n-1}\left(1 - \frac{k}{m}\right) \approx e^{-n(n-1)/(2m)}, \qquad n_{1/2} \approx \sqrt{2m\ln 2} \approx 1.18\sqrt m \]
In code: compute the exact probability of no shared birthday for n people, compare it with the exponential approximation and with 20,000 simulated groups, find the smallest group with a better-than-even chance of a match, and apply the same formula to 32-bit and 64-bit hashes.
:::

Predict before running: in a group of 50 people, what is the chance that at least two share a birthday?

```python type
def p_all_distinct(n, m):
    return math.prod(1 - k / m for k in range(n))

rng = np.random.default_rng(5)
rows = []
for n in (10, 20, 23, 30, 40, 50, 70):
    groups = rng.integers(0, 365, size=(20_000, n))
    sorted_g = np.sort(groups, axis=1)
    sim_match = float(np.mean((np.diff(sorted_g, axis=1) == 0).any(axis=1)))
    rows.append({"people": n, "P(match) exact": round(1 - p_all_distinct(n, 365), 4),
                 "approx 1 - exp(-n(n-1)/2m)": round(1 - math.exp(-n * (n - 1) / (2 * 365)), 4), "simulated": round(sim_match, 4)})
print(pd.DataFrame(rows).to_string(index=False))
n_half = next(n for n in range(1, 100) if p_all_distinct(n, 365) < 0.5)
print(f"\nsmallest group with P(match) > 1/2: {n_half}   (1.18 * sqrt(365) = {1.1774 * math.sqrt(365):.1f})")
for bits in (32, 64, 128):
    m = 2.0 ** bits
    print(f"{bits}-bit hash: 50% collision chance after about {math.sqrt(2 * m * math.log(2)):.3g} inputs")
```

```output
 people  P(match) exact  approx 1 - exp(-n(n-1)/2m)  simulated
     10          0.1169                      0.1160     0.1195
     20          0.4114                      0.4058     0.4088
     23          0.5073                      0.5000     0.5055
     30          0.7063                      0.6963     0.7003
     40          0.8912                      0.8820     0.8928
     50          0.9704                      0.9651     0.9691
     70          0.9992                      0.9987     0.9990

smallest group with P(match) > 1/2: 23   (1.18 * sqrt(365) = 22.5)
32-bit hash: 50% collision chance after about 7.72e+04 inputs
64-bit hash: 50% collision chance after about 5.06e+09 inputs
128-bit hash: 50% collision chance after about 2.17e+19 inputs
```

With 23 people the chance of a shared birthday passes one half, and with 50 it is about 97%. The exponential approximation is within a percentage point or so throughout, and the 20,000 simulated groups agree with the exact product to within the simulation's scatter. The reason is the number of pairs: 23 people form 253 pairs, and each pair matches with probability 1/365, so the expected number of matching pairs is already 0.69. For hashes the same arithmetic is sobering. A 32-bit hash collides with even odds after about 77,000 items, a tiny database. A 64-bit hash lasts until about five billion, and a 128-bit hash until about 2×10¹⁹. Attacks on digital signatures exploit exactly this "birthday bound", so a hash meant to resist an attacker who can try 2⁶⁴ inputs needs at least 128 output bits, and 256 is the modern standard.

## 3. Permutations: shuffles as bijections

A bijection from a set to itself is a **permutation**. Applying one permutation after another is composition, the result is again a permutation, and every permutation has an inverse. Composition is not commutative: doing σ then τ usually differs from τ then σ. Every permutation splits into disjoint **cycles**: follow 1 → σ(1) → σ(σ(1)) → … until it returns to 1, then start again from an element not yet visited. The **order** of a permutation, the number of times it must be repeated to get back to the identity, is the least common multiple of its cycle lengths. A perfect **riffle shuffle** of a deck, splitting it exactly in half and interleaving the halves card by card, is a permutation, and its cycle structure explains a famous magician's fact: eight perfect out-shuffles restore a 52-card deck.

::: math
\[ \sigma = (a_1\,a_2\,\dots\,a_k)(b_1\,\dots)\cdots, \qquad \operatorname{ord}(\sigma) = \operatorname{lcm}(\text{cycle lengths}), \qquad (\sigma\tau)^{-1} = \tau^{-1}\sigma^{-1} \]
In code: build the perfect out-shuffle (top card stays on top) and in-shuffle for decks of 52 and other sizes, find their cycle decompositions and orders, check by repeated shuffling, show that two small permutations do not commute, and find the most common order among random permutations of 52 cards.
:::

Predict before running: the out-shuffle restores 52 cards after 8 shuffles. How many does the in-shuffle need?

```python type
def out_shuffle(n):
    half = n // 2
    return [i // 2 if i % 2 == 0 else half + i // 2 for i in range(n)]       # new position i holds old card p[i]

def in_shuffle(n):
    half = n // 2
    return [half + i // 2 if i % 2 == 0 else i // 2 for i in range(n)]

def cycles(p):
    seen, out = set(), []
    for start in range(len(p)):
        if start not in seen:
            cyc, x = [], start
            while x not in seen:
                seen.add(x); cyc.append(x); x = p[x]
            out.append(cyc)
    return out

def order(p):
    return math.lcm(*[len(c) for c in cycles(p)])

def repeat_until_identity(p):
    deck, k = list(range(len(p))), 0
    while True:
        deck = [deck[j] for j in p]; k += 1
        if deck == list(range(len(p))):
            return k

for name, shuffle in (("out-shuffle", out_shuffle), ("in-shuffle", in_shuffle)):
    p = shuffle(52)
    lens = sorted(len(c) for c in cycles(p))
    print(f"{name} of 52: cycle lengths {lens}, order lcm = {order(p)}, by repeated shuffling {repeat_until_identity(p)}")
print("out-shuffle orders for other deck sizes:", {n: order(out_shuffle(n)) for n in (8, 10, 32, 50, 54, 64)})

s, t = [1, 2, 0, 3], [0, 1, 3, 2]
compose = lambda a, b: [a[b[i]] for i in range(len(a))]
print("\nsigma∘tau =", compose(s, t), " tau∘sigma =", compose(t, s), " equal:", compose(s, t) == compose(t, s))

rng3 = np.random.default_rng(2)
orders = pd.Series([order(list(rng3.permutation(52))) for _ in range(3000)])
print(f"random 52-card permutations: median order {int(orders.median()):,}, largest seen {orders.max():,}, most common order {orders.mode()[0]}")
```

```output
out-shuffle of 52: cycle lengths [1, 1, 2, 8, 8, 8, 8, 8, 8], order lcm = 8, by repeated shuffling 8
in-shuffle of 52: cycle lengths [52], order lcm = 52, by repeated shuffling 52
out-shuffle orders for other deck sizes: {8: 3, 10: 6, 32: 5, 50: 21, 54: 52, 64: 6}

sigma∘tau = [1, 2, 3, 0]  tau∘sigma = [1, 3, 0, 2]  equal: False
random 52-card permutations: median order 390, largest seen 55,440, most common order 48
```

The out-shuffle of 52 cards splits into cycles: the top and bottom cards stay put, one pair of cards swaps places, and the other 48 cards move in six cycles of length 8. The least common multiple is 8, and shuffling eight times by brute force confirms it. The in-shuffle, which moves the top card to second place, is a single 52-cycle, so it takes 52 shuffles to come back. For an in-shuffle, a card's position (counted from 1) doubles modulo 53 each time, and 2 has order 52 modulo 53. Deck sizes behave erratically: 64 cards need 6 out-shuffles, while 50 need 21. Composition depends on order, as the two small permutations show. A random permutation of 52 cards has a median order of about 390, with occasional ones far larger (55,440 among these 3,000), because its cycle lengths are scattered and their lcm grows quickly when they share few factors. The structure of a perfect shuffle is the opposite of random, which is why a deck must be shuffled imperfectly, about seven riffle shuffles, to be well mixed.

::: challenge Cycle decomposition [medium]
Write `cycle_lengths(p)` returning the sorted list of cycle lengths of a permutation p given as a list where p[i] is the image of i.
```python starter
def cycle_lengths(p):
    return [len(p)]
```
```python solution
def cycle_lengths(p):
    seen, lengths = set(), []
    for start in range(len(p)):
        if start not in seen:
            length, x = 0, start
            while x not in seen:
                seen.add(x); x = p[x]; length += 1
            lengths.append(length)
    return sorted(lengths)
```
```python test
assert cycle_lengths([0, 1, 2]) == [1, 1, 1], "The identity has only fixed points."
assert cycle_lengths([1, 2, 0, 4, 3]) == [2, 3], "A 3-cycle and a swap."
assert cycle_lengths([1, 0, 3, 4, 5, 2]) == [2, 4], "A swap and a 4-cycle."
assert sum(cycle_lengths(list(np.random.default_rng(1).permutation(30)))) == 30, "Cycles cover every element."
"SUCCESS: You decomposed a permutation into cycles."
```
Hint: start from each unvisited element and follow p until you come back to a visited one, counting the steps.
:::

## 4. Iterating a function: rho shapes and Pollard's method

Apply a function f from a finite set to itself over and over: x₀, f(x₀), f(f(x₀)), …. Because the set is finite, a value must eventually repeat, and from then on the sequence cycles. The path traced is shaped like the Greek letter ρ: a tail of length μ, then a cycle of length λ. For a random function on m elements both are typically about √(πm/8), by the same birthday reasoning as section 2. **Floyd's cycle detection** finds the cycle using almost no memory. A tortoise moves one step at a time and a hare two, and they must meet inside the cycle. Pollard (1975) turned this into a factoring method. Iterate f(x) = x² + 1 modulo n. Secretly the values are also iterating modulo each prime factor p of n, where the cycle closes after only about √p steps. So the greatest common divisor of n with the difference between tortoise and hare reveals p long before trial division would.

::: math
\[ x_{k+1} = f(x_k), \quad \text{tail } \mu, \text{ cycle } \lambda \approx \sqrt{\pi m/8}; \qquad \text{Pollard: } x \mapsto x^2 + 1 \bmod n, \quad d = \gcd(|x_{\text{tortoise}} - x_{\text{hare}}|, n) \]
In code: measure the tail and cycle lengths of x ↦ x² + 1 modulo several primes from 20 starting points, and compare their total with √(πp/2), the average total of μ + λ for a random function; then factor products of two primes with Pollard's rho, counting iterations against the √p estimate and against the number of trial divisions needed.
:::

Predict before running: to factor n = 1,000,003 × 1,000,033, trial division needs about a million divisions. About how many iterations will Pollard's rho need?

```python type
def rho_shape(f, x0):
    seen, x, k = {}, x0, 0
    while x not in seen:
        seen[x] = k; x = f(x); k += 1
    return seen[x], k - seen[x]            # tail length mu, cycle length lambda

rows = []
for p in (10007, 100003, 1000003):
    shapes = [rho_shape(lambda x: (x * x + 1) % p, x0) for x0 in range(2, 22)]
    mu, lam = np.mean([s[0] for s in shapes]), np.mean([s[1] for s in shapes])
    rows.append({"modulus p": p, "mean tail mu": round(mu, 1), "mean cycle lambda": round(lam, 1), "mean mu + lambda": round(mu + lam, 1),
                 "random-function mean of mu + lambda, sqrt(pi p / 2)": round(math.sqrt(math.pi * p / 2), 1)})
print(pd.DataFrame(rows).to_string(index=False))

def pollard_rho(n, c=1):
    f = lambda x: (x * x + c) % n
    tortoise = hare = 2; d, steps = 1, 0
    while d == 1:
        tortoise = f(tortoise); hare = f(f(hare)); steps += 1
        d = math.gcd(abs(tortoise - hare), n)
    return d, steps

print()
for p, q in ((10007, 10009), (1000003, 1000033), (100000007, 1000000007)):
    n = p * q
    d, steps = pollard_rho(n)
    print(f"n = {n}: found factor {d} (other factor {n // d}) in {steps} iterations; sqrt(min prime) = {math.isqrt(min(p, q))}; trial division would need about {min(p, q) // 2:,} odd divisors")
```

```output
 modulus p  mean tail mu  mean cycle lambda  mean mu + lambda  random-function mean of mu + lambda, sqrt(pi p / 2)
     10007          24.6              150.8             175.4                                                125.4
    100003         365.9               63.0             428.9                                                396.3
   1000003         905.3              116.0            1021.3                                               1253.3

n = 100160063: found factor 10007 (other factor 10009) in 40 iterations; sqrt(min prime) = 100; trial division would need about 5,003 odd divisors
n = 1000036000099: found factor 1000033 (other factor 1000003) in 478 iterations; sqrt(min prime) = 1000; trial division would need about 500,001 odd divisors
n = 100000007700000049: found factor 100000007 (other factor 1000000007) in 8587 iterations; sqrt(min prime) = 10000; trial division would need about 50,000,003 odd divisors
```

For x ↦ x² + 1 modulo a prime, the total length of the rho, tail plus cycle, comes out within about 40% of √(πp/2), the average a random function would give, even though this function is not random at all. How that total splits between tail and cycle varies a lot from prime to prime, because the 20 starting points all run into the same one or two cycles. Growing p a hundredfold makes the rho only about ten times longer. Pollard's method exploits exactly that. The factors of 10,007 × 10,009 appear after a few dozen iterations. The two seven-digit primes are separated in a few hundred to a few thousand iterations, against half a million trial divisions. The largest example, with a factor near 10⁸, takes thousands to tens of thousands of steps, still a tiny fraction of the trial divisions. The iteration count scales like the square root of the smaller prime, as the birthday argument predicts, though any single run can be lucky or unlucky. Pollard's rho is still a standard first step in factoring programs, and the same idea, finding a collision in an iterated function, is used to attack discrete logarithms in cryptography.

## 5. Bijections between infinite sets: pairing

Section 1 showed that finite sets can be matched exactly only when they have the same size. For infinite sets, a bijection is the definition of "same size", and some surprising ones exist. **Cantor's pairing function** π(a, b) = (a + b)(a + b + 1)/2 + b numbers the pairs of natural numbers diagonal by diagonal, (0, 0), (1, 0), (0, 1), (2, 0), …, and hits every natural number exactly once. So ℕ × ℕ is no bigger than ℕ. It has an explicit inverse, found by working out which diagonal w = a + b a number falls on: w = ⌊(√(8z + 1) − 1)/2⌋. Pairing functions are used to store pairs as single keys, to number all finite lists, programs or proofs (the start of Gödel's incompleteness proof), and to show that the rationals are countable.

::: math
\[ \pi(a, b) = \frac{(a + b)(a + b + 1)}{2} + b, \qquad w = \left\lfloor \frac{\sqrt{8z + 1} - 1}{2} \right\rfloor, \quad b = z - \frac{w(w + 1)}{2}, \quad a = w - b \]
In code: check that π is a bijection from the pairs with a + b < 200 onto 0, …, 20,099, implement the inverse with exact integer square roots, test it on random huge numbers, and use π twice to number triples.
:::

Predict before running: which pair does the number 100 encode?

```python type
def pair(a, b):
    return (a + b) * (a + b + 1) // 2 + b

def unpair(z):
    w = (math.isqrt(8 * z + 1) - 1) // 2
    b = z - w * (w + 1) // 2
    return w - b, b

codes = [pair(a, s - a) for s in range(200) for a in range(s + 1)]
print(f"pairs with a + b < 200: {len(codes)}; codes are exactly 0..{len(codes) - 1}: {sorted(codes) == list(range(len(codes)))}")
print("first codes:", [(unpair(z)) for z in range(10)])
print("100 encodes", unpair(100), "  check:", pair(*unpair(100)))
rng5 = np.random.default_rng(9)
big = [int(x) * 10**30 + int(y) for x, y in rng5.integers(0, 10**9, size=(1000, 2))]
print("inverse exact on 1000 random 40-digit numbers:", all(pair(*unpair(z)) == z for z in big))
triple = lambda a, b, c: pair(pair(a, b), c)
untriple = lambda z: (*unpair(unpair(z)[0]), unpair(z)[1])
print("triples: (3, 1, 4) ->", triple(3, 1, 4), "->", untriple(triple(3, 1, 4)))
```

```output
pairs with a + b < 200: 20100; codes are exactly 0..20099: True
first codes: [(0, 0), (1, 0), (0, 1), (2, 0), (1, 1), (0, 2), (3, 0), (2, 1), (1, 2), (0, 3)]
100 encodes (4, 9)   check: 100
inverse exact on 1000 random 40-digit numbers: True
triples: (3, 1, 4) -> 124 -> (3, 1, 4)
```

The 20,100 pairs with a + b < 200 receive exactly the codes 0 to 20,099, each once, so π is a bijection between those pairs and an initial run of natural numbers. Extended diagonal by diagonal, it is a bijection between all of ℕ × ℕ and ℕ. The first codes walk along the diagonals: (0, 0), (1, 0), (0, 1), (2, 0), (1, 1), (0, 2), …. The number 100 lies on diagonal 13, which starts at code 91, and encodes (4, 9). The inverse uses an exact integer square root, so it works perfectly even on 40-digit numbers, where floating-point square roots would round wrongly. Applying π twice numbers triples, and by repetition every finite list of natural numbers. This explains why the countable sets of the sets lesson are so robust: pairs, lists and fractions of countable things are still countable. The next lesson adds the quantifiers "for all" and "there exists", which turn statements about one object into statements about whole sets.

## Reference: functions as mappings

- f : A → B pairs each element of A with exactly one of B; image f(A) ⊆ codomain B.
- Injective: no two inputs share an output; surjective: image = B; bijective: both, with an inverse.
- |A| = n, |B| = m: mⁿ functions, m!/(m − n)! injections, m!·S(n, m) surjections, n! bijections when n = m.
- Birthday bound: a random function on m outputs collides after about 1.18√m inputs.
- Permutations: cycles, order = lcm of cycle lengths; composition is not commutative.
- Iteration on a finite set: tail + cycle (rho), lengths ≈ √(πm/8); Floyd's tortoise and hare; Pollard's rho factors in about √p steps.
- Cantor pairing π(a, b) = (a + b)(a + b + 1)/2 + b is a bijection ℕ × ℕ → ℕ with an explicit inverse.

As a transfer task, take a 32-bit hash function of your choice (for example the lowest 32 bits of a cryptographic hash), feed it random strings until two collide, record how many inputs it took over twenty trials, and compare the average with 1.25√(2³²); then use Floyd's method on the hash itself, iterated from a fixed start, to find a collision without storing the inputs. The next lesson is quantifiers and specifications.
