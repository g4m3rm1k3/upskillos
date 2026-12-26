# Expectation

The **expected value** of a random quantity is its long-run average: roll a die many times and the average of the rolls settles near 3.5. It is the single number that best summarises a distribution for many purposes, and it drives decisions: an insurer sets premiums from expected claims, a business stocks shelves to maximise expected profit, an algorithm's running time is judged by its expected cost. Expectation also has a property that makes it remarkably easy to compute, even for quantities whose distribution is hopelessly complicated: the expectation of a sum is the sum of the expectations, whether or not the parts are independent.

[Random variables](#/notebook-lab?lesson=math-random-variables) defined E[X] = Σ x·p(x) and used it for the binomial. This lesson builds the tools that make expectation powerful. It shows that the expectation of a function is not the function of the expectation, and why that matters for averages of speeds and for risk. It computes difficult expectations by splitting a count into **indicator variables**, solves the **coupon collector's problem**, uses **conditioning on the first step** to find how long you wait for a pattern of coin flips, and chooses the order quantity that maximises expected profit in the **newsvendor problem**.

Prerequisites: [discrete distributions](#/notebook-lab?lesson=math-discrete-distributions) and [conditional probability](#/notebook-lab?lesson=math-conditional-probability). Run the demos in order: the first one imports the libraries the rest use.

## 1. The balance point, and E[g(X)] ≠ g(E[X])

The expected value E[X] = Σ x·p(x) is the balance point of the distribution: put a weight p(x) at each position x on a ruler and E[X] is where it balances. For a function g, the expectation of g(X) is E[g(X)] = Σ g(x)·p(x): apply g to each value, then average. In general this is *not* g(E[X]). For a convex function, one that curves upward like x², **Jensen's inequality** says E[g(X)] ≥ g(E[X]).

This has everyday consequences. A cyclist rides half the distance at 10 km/h and half at 30 km/h. The average of the speeds is 20, but the average speed is the total distance over the total time, which weights the slow half more heavily because more time is spent there: 15 km/h. Time per kilometre is 1/speed, a convex function, so the average time per kilometre is larger than 1/(average speed). The same inequality explains why variability in delivery times raises average delays, and why an investment whose returns fluctuate grows more slowly than its average return suggests.

::: math
\[ E[g(X)] = \sum_x g(x)\,p(x), \qquad g \text{ convex} \implies E[g(X)] \ge g(E[X]) \quad \text{(Jensen)} \]
In code: compute E[X], E[X²] and E[X]² for a fair die; compute the cyclist's average speed; then simulate an investment that gains 50% or loses 40% with equal probability each year and compare the average return with the growth of a typical investor's wealth over 20 years.
:::

Predict before running: the investment gains 50% or loses 40% with equal chance, so its average yearly return is +5%. What happens to the median investor's wealth after 20 years?

```python type
import math
import itertools
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt

faces = np.arange(1, 7)
EX = Fraction(int(faces.sum()), 6)
EX2 = Fraction(int((faces ** 2).sum()), 6)
print(f"die: E[X] = {EX}, E[X^2] = {EX2} = {float(EX2):.3f}, E[X]^2 = {EX ** 2} = {float(EX ** 2):.3f}")
speeds = np.array([10.0, 30.0])
print(f"cyclist: mean of speeds {speeds.mean():.1f} km/h; average speed = 1 / mean(1/speed) = {1 / np.mean(1 / speeds):.1f} km/h")
rng = np.random.default_rng(11)
factors = np.where(rng.random((100_000, 20)) < 0.5, 1.5, 0.6)
wealth = factors.prod(axis=1)
print(f"mean yearly factor {factors.mean():.4f}; expected wealth after 20 years 1.05^20 = {1.05 ** 20:.3f}")
print(f"simulated mean wealth {wealth.mean():.3f}, median wealth {np.median(wealth):.3f}, fraction who lost money {np.mean(wealth < 1):.3f}")
print(f"typical growth per year: exp(E[log factor]) = {math.exp(0.5 * math.log(1.5) + 0.5 * math.log(0.6)):.4f}")
```

```output
die: E[X] = 7/2, E[X^2] = 91/6 = 15.167, E[X]^2 = 49/4 = 12.250
cyclist: mean of speeds 20.0 km/h; average speed = 1 / mean(1/speed) = 15.0 km/h
mean yearly factor 1.0497; expected wealth after 20 years 1.05^20 = 2.653
simulated mean wealth 2.640, median wealth 0.349, fraction who lost money 0.748
typical growth per year: exp(E[log factor]) = 0.9487
```

For a die, E[X²] = 91/6 ≈ 15.17 while E[X]² = 49/4 = 12.25: squaring after averaging gives less than averaging the squares, as Jensen's inequality says for the convex x². The cyclist's average speed is 15 km/h, not 20. The investment is the most surprising: expected wealth after 20 years is 1.05²⁰ ≈ 2.65, and the simulated mean is close to that, but the median investor ends with about 0.35 of their money and about 75% of investors lose. The typical yearly factor is the geometric mean, √(1.5 × 0.6) ≈ 0.949, a loss of 5% a year. The mean is held up by a few very lucky investors.

## 2. Linearity and indicator variables

**Linearity of expectation**, E[X + Y] = E[X] + E[Y], holds for *any* random variables, dependent or not. Combined with **indicator variables**, which are 1 if an event happens and 0 if not, so that E[indicator] = P(event), it turns hard problems into easy ones. To find the expected number of things that happen, write the count as a sum of indicators, one per thing, and add up their probabilities. The dependence between the events, which would make the full distribution of the count hard to work out, does not matter at all.

Shuffle a deck of n cards. The expected number of cards that end up in their original position is the sum over cards of P(card i is in place) = 1/n, so it is exactly 1, for any n. Throw m balls at random into n bins: bin j is empty with probability (1 − 1/n)^m, so the expected number of empty bins is n(1 − 1/n)^m. Hash tables, load balancers and caches are analysed this way.

::: math
\[ X = \sum_i I_i \implies E[X] = \sum_i P(A_i), \qquad E[\#\text{fixed points}] = n \cdot \frac1n = 1, \qquad E[\#\text{empty bins}] = n\Big(1 - \frac1n\Big)^m \]
In code: simulate 100,000 shuffles of 52 cards and count fixed points; then throw 100 balls into 100 bins 100,000 times and compare the average number of empty bins with the formula and with 100/e.
:::

Predict before running: when 100 balls are thrown at random into 100 bins, about how many bins stay empty?

```python type
perms = np.argsort(rng.random((100_000, 52)), axis=1)
fixed = (perms == np.arange(52)).sum(axis=1)
print(f"fixed points of a 52-card shuffle: mean {fixed.mean():.4f} (exact 1); P(none) {np.mean(fixed == 0):.4f} (1/e = {1 / math.e:.4f})")
n_bins, m_balls = 100, 100
throws = rng.integers(0, n_bins, (100_000, m_balls))
occupied = np.zeros((100_000, n_bins), dtype=bool)
occupied[np.arange(100_000)[:, None], throws] = True
empty = n_bins - occupied.sum(axis=1)
print(f"empty bins: simulated mean {empty.mean():.3f}, formula {n_bins * (1 - 1 / n_bins) ** m_balls:.3f}, n/e = {n_bins / math.e:.3f}")
```

```output
fixed points of a 52-card shuffle: mean 1.0020 (exact 1); P(none) 0.3671 (1/e = 0.3679)
empty bins: simulated mean 36.615, formula 36.603, n/e = 36.788
```

The average number of fixed points is 1.002, within sampling noise of the exact value 1 that linearity guarantees, even though the events "card i is in place" are dependent. (The chance of no fixed points, about 0.368, is the derangement probability from the rules-of-probability lesson.) With 100 balls in 100 bins, about 36.6 bins stay empty on average, very close to 100/e. Even with as many balls as bins, more than a third of the bins are unused: random assignment is lumpy, which is why load balancers use smarter rules than picking a server at random.

::: challenge Expected empty bins [easy]
Write `expected_empty(n, m)` returning the expected number of empty bins after m balls are thrown independently and uniformly into n bins, as a `Fraction`.
```python starter
def expected_empty(n, m):
    return Fraction(max(n - m, 0))
```
```python solution
def expected_empty(n, m):
    return n * Fraction(n - 1, n) ** m
```
```python test
assert expected_empty(2, 1) == 1, "One ball in two bins leaves one empty."
assert expected_empty(3, 2) == Fraction(4, 3), "3 x (2/3)^2."
assert abs(float(expected_empty(100, 100)) - 36.6032) < 1e-3, "100 balls into 100 bins."
"SUCCESS: You used indicators and linearity."
```
Hint: Each bin is empty with probability ((n − 1)/n)^m; add that up over the n bins.
:::

## 3. The coupon collector

A cereal box contains one of n different toys, each equally likely. How many boxes do you expect to buy to collect all n? Split the wait into stages: once you have j distinct toys, each new box is a new toy with probability (n − j)/n, so the wait for the next new one is [geometric](#/notebook-lab?lesson=math-discrete-distributions) with mean n/(n − j). By linearity the total expected wait is n/n + n/(n − 1) + … + n/1 = n·H_n, where H_n = 1 + ½ + … + 1/n is the n-th **harmonic number**, about ln n + 0.577.

For 50 toys that is about 225 boxes, and the last few toys take most of the time: the final one alone takes 50 boxes on average. The same calculation tells you how many random tests are needed to hit every branch of a program, how many random samples cover every cell of a grid, and how long a randomised algorithm takes to visit every state.

::: math
\[ E[T] = \sum_{j=0}^{n-1} \frac{n}{n - j} = n H_n \approx n(\ln n + 0.5772) \]
In code: simulate collecting 50 toys 20,000 times; compare the mean with n·H_n and with the approximation; show how long the first half of the collection and the last toy take.
:::

Predict before running: of the roughly 225 boxes needed for 50 toys, how many go on collecting the first 25 different toys?

```python type
def collect(n):
    seen, boxes, first_half = set(), 0, None
    while len(seen) < n:
        seen.add(int(rng.integers(n)))
        boxes += 1
        if first_half is None and len(seen) == n // 2:
            first_half = boxes
    return boxes, first_half
n = 50
results = np.array([collect(n) for _ in range(20_000)])
H = sum(Fraction(1, k) for k in range(1, n + 1))
print(f"mean boxes {results[:, 0].mean():.2f}; n H_n = {float(n * H):.2f}; n(ln n + 0.5772) = {n * (math.log(n) + 0.5772):.2f}")
print(f"first 25 toys: simulated {results[:, 1].mean():.2f}, exact {float(sum(Fraction(n, n - j) for j in range(25))):.2f}")
print(f"spread: 5th percentile {np.percentile(results[:, 0], 5):.0f}, 95th percentile {np.percentile(results[:, 0], 95):.0f}")
```

```output
mean boxes 224.60; n H_n = 224.96; n(ln n + 0.5772) = 224.46
first 25 toys: simulated 34.18, exact 34.16
spread: 5th percentile 145, 95th percentile 338
```

Collecting all 50 toys takes about 225 boxes on average, matching n·H_n ≈ 224.96, and the logarithm approximation is close. The first 25 toys take only about 34 boxes; the other 25 take about 191, with the last toy alone taking 50 on average. The spread is wide: 5% of collectors need fewer than about 145 boxes and 5% need more than about 340.

## 4. Conditioning on the first step: waiting for a pattern

How many fair coin flips do you expect before you see two heads in a row (HH)? Before you see heads followed by tails (HT)? Both patterns have probability ¼ at any given position, so it is tempting to say the waits are equal. They are not: the expected wait for HT is 4 flips and for HH is 6.

The **law of total expectation**, E[X] = Σ E[X | B_i]P(B_i), lets you condition on what happens next. Let a be the expected remaining flips from the start and b the expected remaining flips after a head. For HH: from the start, flip once and you are either at "one head" or back at the start, so a = 1 + ½b + ½a; after a head, flip once and you either finish or go back to the start, so b = 1 + ½·0 + ½a. Solving gives a = 6. For HT, after a head a further head leaves you still "after a head", so b = 1 + ½b, giving b = 2 and a = 4. HH is slower because a failed attempt (HT) throws away all progress, while a failed attempt at HT (HH) keeps the head you need.

::: math
\[ E[X] = \sum_i E[X \mid B_i]\,P(B_i); \quad \text{HH: } a = 1 + \tfrac12 a + \tfrac12 b,\ b = 1 + \tfrac12 a \Rightarrow a = 6; \quad \text{HT: } a = 4 \]
In code: solve the two systems of equations with numpy, then simulate 100,000 sequences of flips for each pattern and for the three-flip patterns HHH and HTH.
:::

Predict before running: which takes longer on average to appear, HTH or HHT?

```python type
A_HH = np.array([[0.5, -0.5], [-0.5, 1.0]]); b_vec = np.array([1.0, 1.0])
A_HT = np.array([[0.5, -0.5], [0.0, 0.5]])
print(f"HH: {np.linalg.solve(A_HH, b_vec)[0]:.1f} flips; HT: {np.linalg.solve(A_HT, b_vec)[0]:.1f} flips")
def wait_for(pattern, trials=100_000, chunk=200):
    k = len(pattern)
    target = int(pattern.replace("H", "1").replace("T", "0"), 2)
    flips = rng.integers(0, 2, (trials, chunk))
    windows = np.zeros((trials, chunk - k + 1), dtype=int)
    for i in range(k):
        windows = windows * 2 + flips[:, i:chunk - k + 1 + i]
    hit = windows == target
    return (hit.argmax(axis=1) + k)[hit.any(axis=1)].mean()
for pat in ("HH", "HT", "HHH", "HTH", "HHT"):
    print(f"{pat:4s}: simulated mean wait {wait_for(pat):.2f}")
```

```output
HH: 6.0 flips; HT: 4.0 flips
HH  : simulated mean wait 6.02
HT  : simulated mean wait 4.01
HHH : simulated mean wait 14.01
HTH : simulated mean wait 9.97
HHT : simulated mean wait 8.02
```

The equations give 6 flips for HH and 4 for HT, and the simulations agree. Among three-flip patterns, HHT appears after 8 flips on average, HTH after 10 and HHH after 14. The rule is that a pattern which overlaps itself (the end of HTH matches its beginning, and HHH overlaps a lot) takes longer: an occurrence can only start where the last one failed in a way that loses progress. The same reasoning, made systematic, is behind the string-search algorithms that skip ahead after a mismatch.

## 5. Decisions by expected value: the newsvendor

A newspaper seller buys papers at £0.50 each and sells them at £1.20; unsold papers are worthless. Daily demand is uncertain, roughly Poisson with mean 80. How many should they buy? Too few and they lose sales; too many and they waste money. For each order quantity q, the profit is 1.20·min(q, D) − 0.50·q, and the best q maximises its *expected* value.

The answer has a neat form. Ordering one more paper gains £0.70 if it sells, which happens when D > q, and loses £0.50 if it does not. It is worth ordering while P(D > q)·0.70 > P(D ≤ q)·0.50, that is, while P(D ≤ q) < 0.70/1.20 ≈ 0.583. The best order is the smallest q with P(D ≤ q) ≥ 0.583, the **critical ratio** quantile of demand: slightly above the mean, because a lost sale costs more than a wasted paper. Supply chains, airline overbooking and cloud capacity planning use this same rule.

::: math
\[ E[\text{profit}(q)] = p\,E[\min(q, D)] - c\,q, \qquad q^* = \min\{q : P(D \le q) \ge \tfrac{p - c}{p}\} \]
In code: compute the expected profit for every q from 60 to 100 exactly from the Poisson(80) pmf, find the best q, check that it matches the critical-ratio quantile, and compare its expected profit with ordering exactly the mean.
:::

Predict before running: is the best order above or below 80, and by how much?

```python type
from scipy import stats
price, cost, mu = 1.20, 0.50, 80
d = np.arange(0, 250)
pd_ = stats.poisson.pmf(d, mu)
def expected_profit(q):
    return price * np.sum(np.minimum(q, d) * pd_) - cost * q
qs = np.arange(60, 101)
profits = np.array([expected_profit(q) for q in qs])
q_best = qs[profits.argmax()]
ratio = (price - cost) / price
q_ratio = int(stats.poisson.ppf(ratio, mu))
print(f"best order {q_best}, expected profit £{profits.max():.3f}; critical ratio {ratio:.3f} -> quantile {q_ratio}")
print(f"ordering the mean (80): expected profit £{expected_profit(80):.3f}; ordering 95: £{expected_profit(95):.3f}")
```

```output
best order 82, expected profit £51.799; critical ratio 0.583 -> quantile 82
ordering the mean (80): expected profit £51.723; ordering 95: £48.261
```

The best order is 82 papers, two above the mean, with expected profit about £51.80, and it is exactly the 58.3% quantile of demand given by the critical ratio. Ordering exactly the mean costs only about 8p a day in expectation, but ordering 95 to be safe costs about £3.54 a day. The expected-value calculation says how much safety stock is worth carrying, a decision that guesswork tends to get wrong in one direction or the other.

::: challenge The newsvendor rule [medium]
Write `best_order(price, cost, mu)` returning the order quantity that maximises expected profit when demand is Poisson with mean mu, each unit costs `cost`, sells for `price`, and unsold units are worthless. Use the critical-ratio rule: the smallest q with P(D ≤ q) ≥ (price − cost)/price.
```python starter
def best_order(price, cost, mu):
    return int(round(mu))
```
```python solution
def best_order(price, cost, mu):
    ratio = (price - cost) / price
    q = 0
    while stats.poisson.cdf(q, mu) < ratio:
        q += 1
    return q
```
```python test
assert best_order(1.20, 0.50, 80) == 82, "The newspaper example."
assert best_order(10, 9, 50) < 45, "Expensive stock with little margin: order well below the mean."
assert best_order(10, 1, 50) > 55, "Cheap stock with a high margin: order well above the mean."
"SUCCESS: You applied the critical-ratio rule."
```
Hint: Compute the ratio (price − cost)/price, then increase q from 0 until the Poisson cdf `stats.poisson.cdf(q, mu)` reaches it.
:::

## Reference: expectation

- E[X] = Σ x p(x), the balance point; E[g(X)] = Σ g(x)p(x) ≠ g(E[X]); convex g: E[g(X)] ≥ g(E[X]) (Jensen); typical growth is the geometric mean.
- Linearity holds for dependent variables; count = sum of indicators ⇒ E[count] = Σ P(events).
- Coupon collector: n H_n ≈ n(ln n + 0.577); the last items dominate.
- Law of total expectation and first-step equations; self-overlapping patterns take longer (HH 6, HT 4).
- Newsvendor: order the (p − c)/p quantile of demand.

As a transfer task, a quality engineer tests chips in groups: pool k samples and test the pool once; if it is negative all k are clear, otherwise test each sample individually. With each sample defective with probability 1%, find the expected number of tests per sample as a function of k, the k that minimises it, and the saving over testing every sample. Check your answer by simulation. The next lesson measures how far a random quantity tends to stray from its expectation: variance.
