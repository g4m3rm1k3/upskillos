# Counting and probability

When every outcome is equally likely, probability is counting: P(A) = (ways for A to happen)/(total ways). That sounds like the easy case, but counting is where most probability mistakes are made. People count ordered arrangements on top and unordered ones on the bottom, count the same hand twice, or forget that "identical" objects can be arranged in fewer ways than distinct ones. Getting the count right needs a clear picture of what one outcome is, and then a systematic way to build every outcome exactly once.

[Counting possibilities](#/notebook-lab?lesson=math-counting-possibilities) introduced the multiplication principle, permutations, combinations and inclusion–exclusion. This lesson uses them to compute probabilities that matter. It counts poker hands and checks each count by simulation, derives the **hypergeometric distribution** for drawing without replacement and uses it for lotteries and quality inspection, counts distributions of identical objects with **stars and bars** and computes dice totals with **generating functions**. It then uses the **reflection principle** to find the chance that a winning candidate leads throughout the count, and runs the count backwards to estimate the size of a population from a capture–recapture study.

Prerequisites: [counting possibilities](#/notebook-lab?lesson=math-counting-possibilities) and [the rules of probability](#/notebook-lab?lesson=math-probability-rules). Run the demos in order: the first one imports the libraries the rest use.

## 1. Poker hands: build each outcome once

A five-card hand is an unordered set of 5 of the 52 cards, so there are C(52, 5) = 2,598,960 equally likely hands. To count a type of hand, describe how to build it as a sequence of choices, each made exactly once. A **full house** (three of one rank, two of another): choose the rank of the three (13 ways), choose its three suits (C(4, 3) = 4), choose a different rank for the pair (12), choose its two suits (C(4, 2) = 6), giving 13·4·12·6 = 3,744. **Two pair** is the classic trap: choosing "first pair rank" (13) and then "second pair rank" (12) counts each hand twice, because the two pairs play the same role. Choose the two pair ranks together, C(13, 2), instead.

The test of a count is to make sure the build sequence produces each hand exactly once. When roles are interchangeable (the two pairs), choose them as a set; when they are different (the three and the pair of a full house), choose them in order. A simulation catches errors that the arithmetic hides.

::: math
\[ P(\text{full house}) = \frac{13 \binom43 \cdot 12 \binom42}{\binom{52}5}, \qquad P(\text{two pair}) = \frac{\binom{13}2 \binom42^2 \cdot 11 \cdot 4}{\binom{52}5} \]
In code: count five hand types by formula, deal 200,000 random hands and classify them by their rank pattern, and compare; also show the wrong two-pair count.
:::

Predict before running: which is more likely, two pair or three of a kind?

```python type
import math
import itertools
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt

C = math.comb
total = C(52, 5)
counts = {"one pair": 13 * C(4, 2) * C(12, 3) * 4 ** 3,
          "two pair": C(13, 2) * C(4, 2) ** 2 * 11 * 4,
          "three of a kind": 13 * C(4, 3) * C(12, 2) * 4 ** 2,
          "full house": 13 * C(4, 3) * 12 * C(4, 2),
          "four of a kind": 13 * 1 * 48}
print(f"wrong two-pair count (ordered pair ranks): {13 * 12 * C(4, 2) ** 2 * 11 * 4:,} = 2 x {counts['two pair']:,}")
rng = np.random.default_rng(5)
hands = np.argsort(rng.random((200_000, 52)), axis=1)[:, :5] % 13
patterns = {(2, 1, 1, 1): "one pair", (2, 2, 1): "two pair", (3, 1, 1): "three of a kind", (3, 2): "full house", (4, 1): "four of a kind"}
tally = {}
for h in hands:
    pat = tuple(sorted(np.bincount(h, minlength=13)[np.bincount(h, minlength=13) > 0], reverse=True))
    name = patterns.get(pat)
    if name:
        tally[name] = tally.get(name, 0) + 1
for name, c in counts.items():
    print(f"{name:15s}: {c:>9,} hands, P = {c / total:.5f}; simulated {tally.get(name, 0) / len(hands):.5f}")
```

```output
wrong two-pair count (ordered pair ranks): 247,104 = 2 x 123,552
one pair       : 1,098,240 hands, P = 0.42257; simulated 0.42285
two pair       :   123,552 hands, P = 0.04754; simulated 0.04718
three of a kind:    54,912 hands, P = 0.02113; simulated 0.02043
full house     :     3,744 hands, P = 0.00144; simulated 0.00145
four of a kind :       624 hands, P = 0.00024; simulated 0.00024
```

Two pair (123,552 hands, P ≈ 0.0475) is more than twice as likely as three of a kind (54,912 hands, P ≈ 0.0211), which is why it ranks lower in poker. The full house count, 3,744, and four of a kind, 624, agree with the simulation, and every simulated frequency is within a tenth of a percentage point of its exact value. Counting the two pair ranks in order gives 247,104, exactly double the true count, because every two-pair hand gets built once with each pair first.

::: challenge Counting a flush [easy]
Write `p_flush_only()` returning, as a `Fraction`, the probability that a five-card hand is a flush (all one suit) but not a straight flush. There are 10 straight flushes in each suit (ace can be low or high).
```python starter
def p_flush_only():
    return Fraction(4 * C(13, 5), C(52, 5))
```
```python solution
def p_flush_only():
    return Fraction(4 * C(13, 5) - 40, C(52, 5))
```
```python test
assert p_flush_only() == Fraction(5108, 2598960), "4 C(13,5) flushes, less the 40 straight flushes."
assert isinstance(p_flush_only(), Fraction), "Return an exact Fraction."
"SUCCESS: You counted flushes without the straight flushes."
```
Hint: Choose the suit (4 ways) and 5 of its 13 ranks, then subtract 4 × 10 straight flushes.
:::

## 2. Drawing without replacement: the hypergeometric distribution

A batch of N items contains K defective ones, and you draw n at random without replacement. The chance of exactly k defectives in the sample counts the ways to choose k of the K defectives and n − k of the N − K good ones, over all ways to choose n: this is the **hypergeometric distribution**. It governs lotteries (how many of your numbers are drawn), card games (how many hearts in a hand), election audits and quality inspection.

**Acceptance sampling** is a standard use. A buyer inspects 20 items from each delivery of 500 and accepts the delivery if at most one is defective. The **operating characteristic** curve gives the chance of accepting a delivery as a function of its defect rate. A good plan accepts good deliveries and rejects bad ones; with only 20 items inspected, the curve is gentle, and a delivery with 10% defects still gets through about 40% of the time.

::: math
\[ P(X = k) = \frac{\binom Kk \binom{N - K}{n - k}}{\binom Nn} \]
In code: compute the chance of matching k of 6 numbers in a 6-from-49 lottery, then the operating characteristic of the plan "inspect 20 of 500, accept with at most 1 defective", and compare with the binomial approximation.
:::

Predict before running: in a 6-from-49 lottery, what is the chance of matching at least three numbers?

```python type
def hypergeom(k, N, K, n):
    return Fraction(C(K, k) * C(N - K, n - k), C(N, n))
for k in range(7):
    p = hypergeom(k, 49, 6, 6)
    print(f"match {k}: P = {float(p):.3e}  (1 in {float(1 / p):,.0f})")
print(f"match at least 3: {float(sum(hypergeom(k, 49, 6, 6) for k in range(3, 7))):.4f}")
N, n = 500, 20
print("defect rate  P(accept) hypergeometric  binomial approx")
for K in (5, 10, 25, 50, 75, 100):
    pa = sum(hypergeom(k, N, K, n) for k in (0, 1))
    pb = sum(C(n, k) * (K / N) ** k * (1 - K / N) ** (n - k) for k in (0, 1))
    print(f"   {K / N:5.0%}        {float(pa):.4f}             {pb:.4f}")
```

```output
match 0: P = 4.360e-01  (1 in 2)
match 1: P = 4.130e-01  (1 in 2)
match 2: P = 1.324e-01  (1 in 8)
match 3: P = 1.765e-02  (1 in 57)
match 4: P = 9.686e-04  (1 in 1,032)
match 5: P = 1.845e-05  (1 in 54,201)
match 6: P = 7.151e-08  (1 in 13,983,816)
match at least 3: 0.0186
defect rate  P(accept) hypergeometric  binomial approx
      1%        0.9858             0.9831
      2%        0.9435             0.9401
      5%        0.7363             0.7358
     10%        0.3865             0.3917
     15%        0.1698             0.1756
     20%        0.0653             0.0692
```

Matching all six numbers has probability 1 in 13,983,816, and matching at least three about 1.9%: roughly one ticket in 54 wins anything. For acceptance sampling, a delivery with 1% defects is accepted about 99% of the time and one with 10% defects about 39% of the time; even 20% defects slip through about 7% of the time. The binomial, which assumes drawing with replacement, is close because 20 is a small fraction of 500, but slightly more generous to bad deliveries (at 10% defects it accepts 39.2% against 38.7%), since drawing without replacement makes samples a little more representative.

## 3. Identical objects: stars and bars and generating functions

How many ways can 10 identical sweets be shared among 4 children? Write the sweets as stars and separate the children's shares with 3 bars: every arrangement of 10 stars and 3 bars in a row is one way, so there are C(13, 3) = 286. In general, n identical items into k boxes gives C(n + k − 1, k − 1). This counts **multisets**, selections where repetition is allowed and order does not matter, and it appears whenever outcomes are described by counts rather than by which item went where.

Stars and bars counts the solutions, but they are not equally likely when the underlying objects are distinct, which is a frequent source of error. To find probabilities for a sum of dice, a cleaner tool is the **generating function**: represent one die by the polynomial x + x² + … + x⁶, where the exponent is the face. Multiplying polynomials adds exponents, so the coefficient of xˢ in (x + … + x⁶)³ is the number of ways three dice total s. Multiplying polynomials is convolving their coefficient lists, which `np.convolve` does.

::: math
\[ \#\{x_1 + \cdots + x_k = n,\ x_i \ge 0\} = \binom{n + k - 1}{k - 1}, \qquad \#\{\text{ways } s\} = [x^s]\,(x + x^2 + \cdots + x^6)^m \]
In code: count the ways to share 10 sweets among 4 children by brute force and by formula; then find the distribution of the total of three dice by convolving coefficient lists, and check it by enumerating all 216 rolls.
:::

Predict before running: with three dice, which totals are most likely, and how many of the 216 rolls give each?

```python type
brute = sum(1 for c in itertools.product(range(11), repeat=4) if sum(c) == 10)
print(f"10 sweets, 4 children: brute force {brute}, stars and bars C(13,3) = {C(13, 3)}")
die = np.array([0, 1, 1, 1, 1, 1, 1])
poly = np.array([1])
for _ in range(3):
    poly = np.convolve(poly, die)
enum = np.bincount([sum(r) for r in itertools.product(range(1, 7), repeat=3)], minlength=19)
print("total:", " ".join(f"{s:3d}" for s in range(3, 19)))
print("ways: ", " ".join(f"{poly[s]:3d}" for s in range(3, 19)))
print(f"generating function matches enumeration: {np.array_equal(poly, enum)}; sum of ways = {poly.sum()}")
print(f"tuples of counts for 3 dice (stars and bars, 3 dice into 6 faces): {C(3 + 6 - 1, 5)} -- not equally likely")
```

```output
10 sweets, 4 children: brute force 286, stars and bars C(13,3) = 286
total:   3   4   5   6   7   8   9  10  11  12  13  14  15  16  17  18
ways:    1   3   6  10  15  21  25  27  27  25  21  15  10   6   3   1
generating function matches enumeration: True; sum of ways = 216
tuples of counts for 3 dice (stars and bars, 3 dice into 6 faces): 56 -- not equally likely
```

There are 286 ways to share the sweets, by brute force and by formula. For three dice, totals 10 and 11 are most likely, with 27 rolls each out of 216; 3 and 18 can happen only one way. The polynomial coefficients match the enumeration exactly. Stars and bars says there are 56 possible *multisets* of three faces, but these are not equally likely: {1, 1, 1} comes from one roll, while {1, 2, 3} comes from six. Counting multisets as equally likely was the mistake of some 17th-century gamblers.

::: challenge Dice totals by generating function [medium]
Write `dice_total_probs(m, sides)` returning a dictionary that maps each possible total of m fair dice with `sides` faces to its probability as a `Fraction`.
```python starter
def dice_total_probs(m, sides):
    return {s: Fraction(1, m * sides - m + 1) for s in range(m, m * sides + 1)}
```
```python solution
def dice_total_probs(m, sides):
    die = np.array([0] + [1] * sides, dtype=object)
    poly = np.array([1], dtype=object)
    for _ in range(m):
        poly = np.convolve(poly, die)
    return {s: Fraction(int(poly[s]), sides ** m) for s in range(m, m * sides + 1)}
```
```python test
_p = dice_total_probs(3, 6)
assert _p[10] == Fraction(27, 216) and _p[3] == Fraction(1, 216), "Three dice: totals 10 and 3."
assert sum(_p.values()) == 1, "Probabilities sum to 1."
assert dice_total_probs(2, 4)[5] == Fraction(4, 16), "Two four-sided dice: total 5 in 4 ways."
assert dice_total_probs(10, 6)[35] == Fraction(4395456, 6 ** 10), "Ten dice, the middle total."
"SUCCESS: You multiplied generating functions."
```
Hint: Convolve the coefficient list [0, 1, 1, …, 1] with itself m times (use `dtype=object` so large counts stay exact), then divide each coefficient by sides^m.
:::

## 4. The reflection principle: the ballot problem

In an election, candidate A gets a = 60 votes and B gets b = 40. The ballots are counted one at a time in random order. What is the chance that A is strictly ahead throughout the count? The answer, from **Bertrand's ballot theorem** (1887), is (a − b)/(a + b) = 0.2: one count in five.

The proof uses a counting trick, the **reflection principle**. Draw the count as a path that steps up for an A vote and down for a B vote. Bad paths are those that touch zero after the start. Every bad path that starts with an A step can be matched one-to-one with a path that starts with a B step, by reflecting the part before the first touch of zero. Paths starting with B are all bad, and there are C(a + b − 1, a) of them, so the bad paths number twice that, and the good ones C(a + b, a) − 2C(a + b − 1, a). Dividing gives (a − b)/(a + b). The same trick counts Catalan numbers, random walks that avoid a barrier, and the chance that a stock price crosses a level.

::: math
\[ P(\text{A always ahead}) = \frac{\binom{a+b}a - 2\binom{a+b-1}a}{\binom{a+b}a} = \frac{a - b}{a + b} \]
In code: count the good paths exactly for small a and b by enumerating every order, compare with the formula and the reflection count, then simulate 100,000 shuffled counts for a = 60, b = 40.
:::

Predict before running: with a = 51 and b = 49, a narrow win, what is the chance the winner leads throughout?

```python type
def always_ahead_brute(a, b):
    good = 0
    for pos in itertools.combinations(range(a + b), a):
        s, ok = 0, True
        posset = set(pos)
        for i in range(a + b):
            s += 1 if i in posset else -1
            if s <= 0:
                ok = False
                break
        good += ok
    return Fraction(good, C(a + b, a))
for a, b in ((3, 1), (5, 3), (7, 4), (8, 2)):
    refl = Fraction(C(a + b, a) - 2 * C(a + b - 1, a), C(a + b, a))
    print(f"a={a}, b={b}: brute {always_ahead_brute(a, b)}, reflection {refl}, (a-b)/(a+b) = {Fraction(a - b, a + b)}")
votes = np.array([1] * 60 + [-1] * 40)
sims = np.array([rng.permutation(votes) for _ in range(100_000)])
lead = (np.cumsum(sims, axis=1) > 0).all(axis=1)
print(f"a=60, b=40 simulation: {lead.mean():.4f}; formula {20 / 100}")
print(f"a=51, b=49: formula {Fraction(2, 100)} = {2 / 100}")
```

```output
a=3, b=1: brute 1/2, reflection 1/2, (a-b)/(a+b) = 1/2
a=5, b=3: brute 1/4, reflection 1/4, (a-b)/(a+b) = 1/4
a=7, b=4: brute 3/11, reflection 3/11, (a-b)/(a+b) = 3/11
a=8, b=2: brute 3/5, reflection 3/5, (a-b)/(a+b) = 3/5
a=60, b=40 simulation: 0.1991; formula 0.2
a=51, b=49: formula 1/50 = 0.02
```

For every small case, enumerating all orders, the reflection count and (a − b)/(a + b) agree exactly. With 60 votes to 40, about 20% of random counting orders keep A ahead throughout, matching the simulation. For a narrow 51–49 win the chance is only 2%: in a close election the eventual winner is almost certain to trail, or be tied, at some point in the count, which is no evidence that anything is wrong with the count.

## 5. Counting backwards: capture–recapture

Counting can also run backwards: from a sample, estimate the size of the whole. To estimate the number of fish in a lake, catch K = 100, tag them and release them. Later catch n = 80 and find k = 16 tagged. If the second catch is a random sample, the proportion tagged in it estimates the proportion tagged in the lake: k/n ≈ K/N, so N ≈ Kn/k = 500. This is the **Lincoln–Petersen estimator**, used for wildlife, for estimating the number of unrecorded deaths in conflicts, and for software testing (seed known bugs, see how many the testers find).

The hypergeometric distribution makes this precise. For each possible N, it gives the probability of seeing k tagged fish; the N that makes the observed k most likely is the **maximum likelihood estimate**, ⌊Kn/k⌋ (when Kn/k is a whole number, N = Kn/k − 1 is exactly as likely). Simulating many recaptures from a lake of known size shows how uncertain one estimate is, and that the simple formula is biased upward when k is small. The Chapman correction, (K + 1)(n + 1)/(k + 1) − 1, reduces the bias.

::: math
\[ \hat N = \frac{K n}{k}, \qquad L(N) = \frac{\binom Kk \binom{N - K}{n - k}}{\binom Nn}, \qquad \hat N_{\text{Chapman}} = \frac{(K+1)(n+1)}{k+1} - 1 \]
In code: find the N that maximises the hypergeometric likelihood for K = 100, n = 80, k = 16; then simulate 20,000 recaptures from a lake of 500 fish and compare the mean of the Lincoln–Petersen and Chapman estimates.
:::

Predict before running: over many repeats, is the average Lincoln–Petersen estimate above or below the true 500?

```python type
K, n, k = 100, 80, 16
Ns = np.arange(K + n - k, 2000)
L = np.array([float(hypergeom(k, int(N), K, n)) for N in Ns])
print(f"Lincoln-Petersen {K * n / k:.0f}; maximum likelihood N = {Ns[L.argmax()]}; Chapman {(K + 1) * (n + 1) / (k + 1) - 1:.1f}")
true_N = 500
ks = rng.hypergeometric(K, true_N - K, n, size=20_000)
lp = K * n / ks[ks > 0]
ch = (K + 1) * (n + 1) / (ks + 1) - 1
print(f"simulated k: mean {ks.mean():.2f}, range {ks.min()}-{ks.max()}")
print(f"Lincoln-Petersen: mean {lp.mean():.1f}, median {np.median(lp):.0f}; Chapman: mean {ch.mean():.1f}")
print(f"middle 95% of Lincoln-Petersen estimates: {np.percentile(lp, 2.5):.0f} to {np.percentile(lp, 97.5):.0f}")
```

```output
Lincoln-Petersen 500; maximum likelihood N = 499; Chapman 480.2
simulated k: mean 16.01, range 3-29
Lincoln-Petersen: mean 523.5, median 500; Chapman: mean 499.9
middle 95% of Lincoln-Petersen estimates: 348 to 800
```

The Lincoln–Petersen estimate is 500, and the hypergeometric likelihood peaks at N = 499 and 500, which tie exactly because 500 is a whole number. Over 20,000 simulated recaptures from a lake of exactly 500 fish, the number tagged ranges widely around its mean of 16, and the Lincoln–Petersen estimates average about 524 (their median is exactly 500): the formula overshoots because dividing by a small, noisy k inflates the estimate more than a large k deflates it. The Chapman version averages close to 500. Even so, the middle 95% of estimates runs from about 350 to 800: one recapture of 80 fish pins down the population only roughly.

::: challenge Capture–recapture by likelihood [medium]
Write `mle_population(K, n, k)` returning the integer N (with N ≥ K + n − k) that maximises the hypergeometric probability of seeing k tagged in a catch of n, when K were tagged. Search N from K + n − k up to 100 × (K + n), and return the smallest maximiser if there is a tie. Assume k ≥ 1.
```python starter
def mle_population(K, n, k):
    return K * n // k + 1
```
```python solution
def mle_population(K, n, k):
    best_N, best_L = None, -1
    for N in range(K + n - k, 100 * (K + n) + 1):
        L = hypergeom(k, N, K, n)
        if L > best_L:
            best_N, best_L = N, L
    return best_N
```
```python test
assert mle_population(100, 80, 16) == 499, "The lake example: 499 and 500 tie, so return the smaller."
assert mle_population(10, 10, 3) == 33, "Small study: floor(100/3)."
assert mle_population(20, 15, 15) == 20, "Every fish caught was tagged."
"SUCCESS: You estimated a population by maximum likelihood."
```
Hint: Loop over N, compute `hypergeom(k, N, K, n)` and keep the N with the largest value, replacing it only when strictly larger.
:::

## Reference: counting and probability

- Equally likely outcomes: P(A) = |A|/|Ω|; describe one outcome precisely, then build each exactly once (choose interchangeable roles as a set).
- Hypergeometric: P(k) = C(K, k)C(N − K, n − k)/C(N, n); lotteries, acceptance sampling; close to binomial when n ≪ N.
- Stars and bars: C(n + k − 1, k − 1) multisets, not equally likely; generating functions multiply to add totals (np.convolve).
- Ballot theorem via reflection: P(winner always ahead) = (a − b)/(a + b).
- Capture–recapture: N̂ = Kn/k (MLE), biased upward; Chapman (K + 1)(n + 1)/(k + 1) − 1.

As a transfer task, a bridge hand is 13 cards from 52. Compute the probability of a hand with a 4–4–3–2 suit distribution, counting the ways to assign the lengths to suits correctly, and check it by simulation. Then compute the probability that a 13-card hand has no card above a 9 (a "Yarborough"), and the probability that each of the four players is dealt exactly one ace. The next lesson collects counts like these into named distributions: discrete distributions.
