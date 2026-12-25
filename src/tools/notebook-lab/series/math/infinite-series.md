# Infinite series

A ball dropped from 2 m bounces back to 60% of its height each time. It bounces infinitely often, yet it travels a finite distance and stops in finite time. The decimal 0.999… repeats forever and equals 1 exactly. Adding 1 + ½ + ⅓ + ¼ + … gives infinity, although the terms shrink to nothing, while adding 1 − ½ + ⅓ − ¼ + … gives ln 2, unless the terms are added in a different order, in which case it can give any number at all. An **infinite series** is the sum of a sequence, defined as the limit of its partial sums, and these examples show both its power and its traps.

[Convergence of sequences](#/notebook-lab?lesson=math-convergence-of-sequences) made "settles down" precise. A series Σaₖ converges when its sequence of partial sums Sₙ = a₁ + … + aₙ does. This lesson covers geometric series, the harmonic series and the integral test, the comparison and ratio tests, alternating series and the danger of rearranging them, and how to add many terms on a computer without losing accuracy.

Prerequisites: [convergence of sequences](#/notebook-lab?lesson=math-convergence-of-sequences) and [improper integrals](#/notebook-lab?lesson=math-improper-integrals). Run the demos in order: the first one imports the libraries the rest use.

## 1. Geometric series: bouncing balls and repeating decimals

A **geometric series** a + ar + ar² + … multiplies each term by the same ratio r. Its partial sums have a closed form: multiplying Sₙ = a(1 + r + … + rⁿ⁻¹) by r and subtracting gives Sₙ(1 − r) = a(1 − rⁿ). When |r| < 1, rⁿ → 0, so the series converges to a/(1 − r). When |r| ≥ 1 the terms do not shrink and the series diverges.

The bouncing ball falls 2 m, then rises and falls 1.2 m twice, then 0.72 m twice, and so on: distance 2 + 2(1.2 + 0.72 + …) = 2 + 2·1.2/(1 − 0.6) = 8 m. Its bounce times also form a geometric series, with ratio √0.6, so the infinitely many bounces finish in finite time, which resolves a version of Zeno's paradox. And 0.999… = 9/10 + 9/100 + … = (9/10)/(1 − 1/10) = 1: not approximately 1, but 1, since the limit of the partial sums is 1.

::: math
\[ \sum_{k=0}^{n-1} a r^k = a\,\frac{1 - r^n}{1 - r}, \qquad \sum_{k=0}^{\infty} a r^k = \frac{a}{1 - r} \ (|r| < 1), \qquad 0.999\ldots = \frac{9/10}{1 - 1/10} = 1 \]
In code: simulate the bouncing ball for 60 bounces, adding the distance and time, and compare with the geometric-series formulas; then print partial sums of 0.999….
:::

Predict before running: how long, in seconds, does the ball bounce before it comes to rest?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from fractions import Fraction

g = 9.81
h0, r = 2.0, 0.6
dist, time_, h = h0, math.sqrt(2 * h0 / g), h0
for bounce in range(1, 61):
    h *= r
    dist += 2 * h
    time_ += 2 * math.sqrt(2 * h / g)
t_formula = math.sqrt(2 * h0 / g) * (1 + 2 * math.sqrt(r) / (1 - math.sqrt(r)))
print(f"after 60 bounces: distance {dist:.6f} m (formula {h0 + 2 * h0 * r / (1 - r):.6f}), time {time_:.6f} s (formula {t_formula:.6f})")
for n in (1, 3, 10):
    s = sum(Fraction(9, 10 ** k) for k in range(1, n + 1))
    print(f"0.9...9 with {n:2d} nines = {s}, short of 1 by {1 - s}")
```

```output
after 60 bounces: distance 8.000000 m (formula 8.000000), time 5.027299 s (formula 5.027300)
0.9...9 with  1 nines = 9/10, short of 1 by 1/10
0.9...9 with  3 nines = 999/1000, short of 1 by 1/1000
0.9...9 with 10 nines = 9999999999/10000000000, short of 1 by 1/10000000000
```

After 60 bounces the distance is 8 m and the time about 5.0 s, matching the formulas to every printed digit; the remaining bounces add less than anything measurable. The partial sums of 0.999… fall short of 1 by exactly 1/10ⁿ, which tends to 0, so the infinite decimal equals 1.

::: challenge Sum of a geometric series [easy]
Write `geometric_sum(a, r)` returning the sum a + ar + ar² + … when it converges, and `None` when it diverges (for a ≠ 0).
```python starter
def geometric_sum(a, r):
    return a / (1 - r)
```
```python solution
def geometric_sum(a, r):
    if a == 0:
        return 0.0
    return a / (1 - r) if abs(r) < 1 else None
```
```python test
assert abs(geometric_sum(2.4, 0.6) - 6.0) < 1e-12, "The ball's bounces after the first drop: 2.4/(1 - 0.6)."
assert abs(geometric_sum(0.9, 0.1) - 1.0) < 1e-12, "0.999... = 1."
assert abs(geometric_sum(1, -0.5) - 2 / 3) < 1e-12, "A negative ratio alternates but converges."
assert geometric_sum(1, 2) is None and geometric_sum(1, -1) is None, "|r| >= 1: the terms do not shrink, so the series diverges."
"SUCCESS: You summed a geometric series, and knew when not to."
```
Hint: The formula a/(1 − r) only holds for |r| < 1. For r = 2 it would return −1 for 1 + 2 + 4 + …, which is nonsense.
:::

## 2. The harmonic series and the integral test

If a series converges, its terms must tend to zero, since aₙ = Sₙ − Sₙ₋₁ and both partial sums approach the same limit. The converse is false, and the **harmonic series** 1 + ½ + ⅓ + … is the standard example. Grouping its terms as 1 + ½ + (⅓ + ¼) + (⅕ + … + ⅛) + …, each bracket is at least ½, so the sum grows past any bound. It grows extremely slowly, like ln n: a billion terms add up to only about 21.3.

The **integral test** turns this into a tool. For a positive decreasing f with aₖ = f(k), the series and ∫₁^∞ f(x) dx converge or diverge together, because the terms are the heights of rectangles that fit just above and just below the curve. So Σ1/kᵖ converges exactly when p > 1, the p-test from [improper integrals](#/notebook-lab?lesson=math-improper-integrals) again. The same rectangles bound the tail of a convergent series between two integrals, which estimates the sum far more accurately than the partial sum alone. Euler found the exact value Σ1/k² = π²/6 in 1734.

::: math
\[ \int_{N+1}^\infty f(x)\,dx \le \sum_{k=N+1}^\infty a_k \le \int_N^\infty f(x)\,dx, \qquad \sum_{k=1}^n \frac1k \approx \ln n + 0.5772, \qquad \sum_{k=1}^\infty \frac1{k^2} = \frac{\pi^2}{6} \]
In code: print harmonic partial sums against ln n + γ, then estimate Σ1/k² from 10 terms by the partial sum alone, by adding the integral bounds for the tail, and by adding the midpoint estimate 1/(N + ½).
:::

Predict before running: using only the first 10 terms, how close to π²/6 can the integral bounds get?

```python type
gamma_e = 0.5772156649
for n in (10, 1000, 10 ** 6):
    H = np.sum(1 / np.arange(1, n + 1))
    print(f"harmonic sum of {n:>9,} terms: {H:.6f}, ln n + gamma = {math.log(n) + gamma_e:.6f}")
N = 10
S_N = sum(1 / k ** 2 for k in range(1, N + 1))
lower, upper = S_N + 1 / (N + 1), S_N + 1 / N
mid = S_N + 1 / (N + 0.5)
target = math.pi ** 2 / 6
print(f"pi^2/6 = {target:.6f}; partial sum S_10 = {S_N:.6f} (error {target - S_N:.2e})")
print(f"integral bounds: {lower:.6f} <= sum <= {upper:.6f}; midpoint estimate {mid:.6f} (error {abs(mid - target):.2e})")
```

```output
harmonic sum of        10 terms: 2.928968, ln n + gamma = 2.879801
harmonic sum of     1,000 terms: 7.485471, ln n + gamma = 7.484971
harmonic sum of 1,000,000 terms: 14.392727, ln n + gamma = 14.392726
pi^2/6 = 1.644934; partial sum S_10 = 1.549768 (error 9.52e-02)
integral bounds: 1.640677 <= sum <= 1.649768; midpoint estimate 1.645006 (error 7.18e-05)
```

The harmonic sums track ln n + γ closely: about 2.93 for ten terms, 7.49 for a thousand and 14.39 for a million. For Σ1/k², ten terms alone are 0.095 short of π²/6 ≈ 1.644934. Adding the tail bounds traps the sum between 1.640677 and 1.649768, and the midpoint tail estimate 1/(N + ½) gives 1.645006, within about 7 × 10⁻⁵, the accuracy that the partial sum alone would need over ten thousand terms to reach.

::: challenge A better estimate from few terms [medium]
Write `basel_estimate(N)` estimating Σ_{k=1}^∞ 1/k² from the first N terms plus the tail estimate 1/(N + ½) from the integral test.
```python starter
def basel_estimate(N):
    return sum(1 / k ** 2 for k in range(1, N + 1))
```
```python solution
def basel_estimate(N):
    return sum(1 / k ** 2 for k in range(1, N + 1)) + 1 / (N + 0.5)
```
```python test
assert abs(basel_estimate(10) - math.pi ** 2 / 6) < 1e-4, "Ten terms plus the tail estimate: within 1e-4."
assert abs(basel_estimate(100) - math.pi ** 2 / 6) < 1e-7, "A hundred terms plus the tail: within 1e-7."
"SUCCESS: You used the integral test to estimate a tail."
```
Hint: The tail Σ_{k>N} 1/k² is close to ∫_{N+½}^∞ dx/x² = 1/(N + ½). Add it to the partial sum.
:::

## 3. Comparison and ratio tests

Like improper integrals, positive series can be compared. If 0 ≤ aₖ ≤ bₖ and Σbₖ converges, so does Σaₖ; if aₖ ≥ bₖ ≥ 0 and Σbₖ diverges, so does Σaₖ. The limit comparison test, with aₖ/bₖ tending to a positive number, is often the quickest: Σ(2k + 1)/(k³ + 4) behaves like Σ2/k² and converges; Σ1/√(k² + 1) behaves like Σ1/k and diverges.

The **ratio test** compares a series with a geometric one. If |aₖ₊₁/aₖ| tends to a limit ρ, the series converges when ρ < 1 (eventually it shrinks at least as fast as a geometric series with ratio a little above ρ), diverges when ρ > 1, and the test says nothing when ρ = 1, which is the case for every p-series. It is ideal for factorials and powers: Σk/2ᵏ has ρ = ½ and sums to 2; Σ1/k! has ρ = 0 and sums to e − 1, converging so fast that 18 terms give full precision.

::: math
\[ \rho = \lim_{k\to\infty} \Big|\frac{a_{k+1}}{a_k}\Big|: \ \rho < 1 \text{ converges}, \ \rho > 1 \text{ diverges}, \ \rho = 1 \text{ no information}; \qquad \sum_{k=1}^\infty \frac{k}{2^k} = 2, \qquad \sum_{k=0}^\infty \frac{1}{k!} = e \]
In code: estimate ρ for k/2ᵏ, 1/k!, kᵏ/k! and 1/k² from late terms, then sum the convergent ones and count the terms 1/k! needs for full precision.
:::

Predict before running: does Σkᵏ/k! converge?

```python type
series = {
    "k / 2^k": lambda k: k / 2 ** k,
    "1 / k!": lambda k: 1 / math.factorial(k),
    "k^k / k!": lambda k: math.exp(k * math.log(k) - math.lgamma(k + 1)),
    "1 / k^2": lambda k: 1 / k ** 2,
}
for name, a in series.items():
    print(f"{name:9s}: ratio a_(k+1)/a_k at k = 50: {a(51) / a(50):.4f}")
print(f"sum of k/2^k for k = 1..60: {sum(k / 2 ** k for k in range(1, 61)):.15f}")
total, k = 0.0, 0
while True:
    term = 1 / math.factorial(k)
    if total + term == total:
        break
    total += term
    k += 1
print(f"sum of 1/k! stops changing after {k} terms: {total:.15f}, e = {math.e:.15f}")
```

```output
k / 2^k  : ratio a_(k+1)/a_k at k = 50: 0.5100
1 / k!   : ratio a_(k+1)/a_k at k = 50: 0.0196
k^k / k! : ratio a_(k+1)/a_k at k = 50: 2.6916
1 / k^2  : ratio a_(k+1)/a_k at k = 50: 0.9612
sum of k/2^k for k = 1..60: 2.000000000000000
sum of 1/k! stops changing after 18 terms: 2.718281828459046, e = 2.718281828459045
```

For k/2ᵏ the ratio is near ½, and the sum is 2. For 1/k! the ratio is about 1/51, tending to 0, and the sum stops changing in double precision after 18 terms, giving e. For kᵏ/k! the ratio tends to e ≈ 2.7 > 1, so the terms grow and the series diverges. For 1/k² the ratio is about 0.96, tending to 1: the ratio test is silent, although the series converges, as the integral test showed.

## 4. Alternating series and the danger of rearranging

An **alternating series** has terms whose signs alternate. If the sizes of the terms decrease to zero, it converges (the **alternating series test**), and better, the error after stopping is no larger than the first omitted term. So the alternating harmonic series 1 − ½ + ⅓ − ¼ + … converges, to ln 2, and stopping after n terms is wrong by less than 1/(n + 1). Averaging two consecutive partial sums is much more accurate still, because the partial sums alternate above and below the limit.

This series converges only **conditionally**: the sizes 1 + ½ + ⅓ + … diverge. Riemann proved that the terms of such a series can be rearranged to add up to any number, or to diverge. Taking one positive term followed by two negative ones, 1 − ½ − ¼ + ⅓ − ⅙ − ⅛ + …, uses exactly the same terms and gives ½ ln 2, half the original sum. Rearranging is safe only for **absolutely** convergent series, those where Σ|aₖ| converges. This matters for parallel computing, where sums are added in an unpredictable order.

::: math
\[ \sum_{k=1}^\infty \frac{(-1)^{k+1}}{k} = \ln 2, \qquad |S - S_n| \le |a_{n+1}|, \qquad 1 - \tfrac12 - \tfrac14 + \tfrac13 - \tfrac16 - \tfrac18 + \cdots = \tfrac12 \ln 2 \]
In code: compute partial sums of the alternating harmonic series with their error bounds, the average of consecutive partial sums, and the rearranged series with one positive and two negative terms in each group.
:::

Predict before running: after 1000 terms, how large is the error of the alternating harmonic series, and of the average of the last two partial sums?

```python type
ln2 = math.log(2)
for n in (10, 1000, 100000):
    k = np.arange(1, n + 2)
    terms = (-1.0) ** (k + 1) / k
    S_n, S_n1 = np.sum(terms[:n]), np.sum(terms[:n + 1])
    print(f"n = {n:>6}: error {abs(S_n - ln2):.2e} (bound 1/(n+1) = {1 / (n + 1):.2e}), average of S_n and S_(n+1): error {abs((S_n + S_n1) / 2 - ln2):.2e}")
groups = 100000
total = 0.0
for j in range(1, groups + 1):
    total += 1 / (2 * j - 1) - 1 / (4 * j - 2) - 1 / (4 * j)
print(f"rearranged (one positive, two negative), {groups} groups: {total:.6f}; ln 2 / 2 = {ln2 / 2:.6f}; ln 2 = {ln2:.6f}")
```

```output
n =     10: error 4.75e-02 (bound 1/(n+1) = 9.09e-02), average of S_n and S_(n+1): error 2.06e-03
n =   1000: error 5.00e-04 (bound 1/(n+1) = 9.99e-04), average of S_n and S_(n+1): error 2.50e-07
n = 100000: error 5.00e-06 (bound 1/(n+1) = 1.00e-05), average of S_n and S_(n+1): error 2.50e-11
rearranged (one positive, two negative), 100000 groups: 0.346572; ln 2 / 2 = 0.346574; ln 2 = 0.693147
```

The error after n terms is about half the bound 1/(n + 1): about 5 × 10⁻⁴ after 1000 terms. Averaging the last two partial sums cuts the error to about 2.5 × 10⁻⁷, a thousand times better for no extra work. The rearranged series, made of exactly the same terms, settles at about 0.34657, which is ½ ln 2, half the value of the original.

::: challenge Terms for an alternating series [medium]
For the alternating harmonic series, write `terms_needed(tol)` returning the smallest n for which the alternating series bound guarantees |ln 2 − Sₙ| ≤ tol, that is, the smallest n with 1/(n + 1) ≤ tol.
```python starter
def terms_needed(tol):
    return math.ceil(1 / tol)
```
```python solution
def terms_needed(tol):
    n = max(0, math.ceil(1 / tol) - 1)
    while 1 / (n + 1) > tol:
        n += 1
    while n > 0 and 1 / n <= tol:
        n -= 1
    return n
```
```python test
assert terms_needed(0.01) == 99, "After 99 terms the first omitted term is 1/100."
assert terms_needed(0.3) == 3, "1/4 <= 0.3, but 1/3 is not."
assert terms_needed(1e-6) == 999999, "A million terms for six digits: alternating series converge slowly."
"SUCCESS: You used the alternating series error bound."
```
Hint: After n terms the first omitted term is 1/(n + 1). You need n + 1 ≥ 1/tol, so n = ⌈1/tol⌉ − 1.
:::

## 5. Adding many terms on a computer

In exact arithmetic the order of addition does not matter for a convergent positive series. In floating point it does. Adding the terms of Σ1/k² from largest to smallest, the running total reaches about 1.64 early, and later terms like 10⁻¹⁰ are so small compared with it that most of their digits are lost when added. Adding from smallest to largest lets the small terms accumulate first, so less is lost.

With 64-bit floats the effect is modest; with 32-bit floats, used on graphics cards and in machine learning, it is severe. Beyond some point, adding the next term to the running total changes nothing at all, and the sum stops growing, for the harmonic series too, which therefore "converges" on a computer. Compensated summation, such as Kahan's method or Python's `math.fsum`, keeps track of the lost low-order digits and gives nearly exact results whatever the order.

::: math
\[ \text{float32: } 1 + 10^{-8} = 1, \qquad \text{relative rounding per addition} \approx \varepsilon \approx \begin{cases} 1.2\times10^{-7} & \text{float32} \\ 2.2\times10^{-16} & \text{float64} \end{cases} \]
In code: sum 1/k² for k up to 10⁶ in float32, forwards and backwards, and in float64 with `math.fsum`; then find where the float32 harmonic series stops growing.
:::

Predict before running: summing 1/k² up to a million in float32, which order is more accurate, and by how much?

```python type
K = 10 ** 6
terms32 = (1 / np.arange(1, K + 1, dtype=np.float64) ** 2).astype(np.float32)
exact = math.pi ** 2 / 6 - (1 / K - 1 / (2 * K ** 2))
fwd = np.float32(0)
for t in terms32:
    fwd += t
bwd = np.float32(0)
for t in terms32[::-1]:
    bwd += t
print(f"float32 forwards error {abs(float(fwd) - exact):.2e}, backwards error {abs(float(bwd) - exact):.2e}, float64 fsum error {abs(math.fsum(1 / k ** 2 for k in range(1, K + 1)) - exact):.2e}")
h = np.float32(0)
k = 0
while True:
    k += 1
    new = h + np.float32(1 / k)
    if new == h:
        break
    h = new
print(f"float32 harmonic series stops growing at k = {k:,} with total {float(h):.4f}; true sum there {math.log(k) + gamma_e:.4f}")
```

```output
float32 forwards error 2.08e-04, backwards error 8.15e-08, float64 fsum error 2.22e-16
float32 harmonic series stops growing at k = 2,097,152 with total 15.4037; true sum there 15.1333
```

Adding forwards in float32 gives an error of about 2 × 10⁻⁴, because the million small terms are each rounded against a total of 1.6; adding backwards brings it down to about 10⁻⁷, and `math.fsum` in float64 is essentially exact. The float32 harmonic series stops growing at about two million terms, at a total near 15.40, where each new term is too small to change the total at all; by then rounding has already pushed the total about 0.27 above the true value. On a computer, a divergent series can look convergent.

## Reference: infinite series

- Σaₖ converges when its partial sums do; terms → 0 is necessary, not sufficient (harmonic series).
- Geometric: Σarᵏ = a/(1 − r) for |r| < 1, divergent otherwise.
- Integral test: positive decreasing terms behave like ∫f; tail between ∫_{N+1}^∞ f and ∫_N^∞ f; Σ1/k² = π²/6.
- Comparison, limit comparison; ratio test with ρ = lim|aₖ₊₁/aₖ|: < 1 converges, > 1 diverges, = 1 silent.
- Alternating series with decreasing terms converge, with error ≤ the first omitted term; conditional convergence allows rearrangement to change the sum.
- Floating point: add small terms first, or use compensated summation (`math.fsum`).

As a transfer task, a medicine dose of 100 mg is taken every 8 hours, and the body removes 30% of the drug every 4 hours. Write the amount in the body just after the nth dose as a geometric series, find the long-run level just after a dose and just before one, and work out how many doses it takes to reach 95% of the long-run level. The next lesson turns series into functions: power series.
