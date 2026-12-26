# Monte Carlo methods

Some quantities are hard to calculate but easy to simulate: the chance a project finishes on time when every task's duration is uncertain, the volume of a complicated shape in ten dimensions, the price of a financial contract that depends on a random path. **Monte Carlo methods** estimate such quantities by random sampling: write the answer as an expected value, simulate many independent cases, and average. The [law of large numbers](#/notebook-lab?lesson=math-law-of-large-numbers) guarantees the average converges, and the [central limit theorem](#/notebook-lab?lesson=math-central-limit-theorem) says how accurate it is: the error shrinks like σ/√n. The method was named in the 1940s by physicists at Los Alamos, after the casino, when they used early computers to simulate neutrons.

This lesson treats Monte Carlo as a numerical method with its own error analysis. It estimates integrals with an honest error bar and compares Monte Carlo with grid methods as the dimension grows. It then makes estimates more accurate for the same work with two variance-reduction tricks, **antithetic variates** and **control variates**, estimates the probability of very rare events with **importance sampling**, and finishes with a realistic application: the risk that a project with uncertain task durations misses its deadline.

Prerequisites: [the central limit theorem](#/notebook-lab?lesson=math-central-limit-theorem), [the law of large numbers](#/notebook-lab?lesson=math-law-of-large-numbers) and integration. Run the demos in order: the first one imports the libraries the rest use.

## 1. Integrals as averages, with error bars

Any integral over an interval can be written as an expected value: ∫ₐᵇ g(x) dx = (b − a)·E[g(U)] for U uniform on [a, b]. So the average of g at n random points, times (b − a), estimates the integral. Because the estimate is an average of independent values, its **standard error** is s/√n, where s is the sample standard deviation of the values (b − a)g(Uᵢ), and an approximate 95% interval is the estimate ± 1.96 s/√n. Monte Carlo always comes with its own error estimate, computed from the same samples.

The square-root law is slow: each extra decimal digit of accuracy costs a hundred times more samples. In one dimension, simple rules like the trapezium or Simpson's rule are vastly better. Monte Carlo's strength lies elsewhere, as the next section shows.

::: math
\[ I = \int_a^b g(x)\,dx = (b - a)\,E[g(U)] \approx \hat I_n = \frac{b - a}n \sum_{i=1}^n g(U_i), \qquad \text{SE} = \frac{s}{\sqrt n} \]
In code: estimate ∫₀¹ 4/(1 + x²) dx = π with n = 100 to 1,000,000 random points, report each estimate with its standard error and whether π lies inside the 95% interval, and compare with the trapezium rule using 1,000 points.
:::

Predict before running: with a million random points, how many correct decimal places of π do you expect?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(41)
g = lambda x: 4 / (1 + x ** 2)
for n in (100, 10_000, 1_000_000):
    vals = g(rng.random(n))
    est, se = vals.mean(), vals.std(ddof=1) / math.sqrt(n)
    print(f"n = {n:9,}: estimate {est:.6f} +/- {1.96 * se:.6f}; error {est - math.pi:+.6f}; pi inside interval: {abs(est - math.pi) <= 1.96 * se}")
xs = np.linspace(0, 1, 1001)
print(f"trapezium rule, 1001 points: {np.trapezoid(g(xs), xs):.10f}, error {np.trapezoid(g(xs), xs) - math.pi:+.2e}")
```

```output
n =       100: estimate 3.034005 +/- 0.129369; error -0.107587; pi inside interval: True
n =    10,000: estimate 3.140731 +/- 0.012609; error -0.000862; pi inside interval: True
n = 1,000,000: estimate 3.141957 +/- 0.001261; error +0.000365; pi inside interval: True
trapezium rule, 1001 points: 3.1415924869, error -1.67e-07
```

With 100 points the estimate is typically off in the first or second decimal place; with a million, the 95% interval is about ±0.001, so three decimal places are reliable. Every interval contains π, as it should about 95% of the time. The trapezium rule with only 1,001 points is accurate to about six decimal places, far better. In one dimension, Monte Carlo is the wrong tool; its value is in high dimensions and complicated problems.

::: challenge Monte Carlo with an error bar [easy]
Write `mc_integral(g, a, b, n, rng)` returning a pair (estimate, standard error) for ∫ₐᵇ g(x) dx, using n uniform points from `rng.uniform(a, b, n)`.
```python starter
def mc_integral(g, a, b, n, rng):
    x = rng.uniform(a, b, n)
    return g(x).mean(), 0.0
```
```python solution
def mc_integral(g, a, b, n, rng):
    x = rng.uniform(a, b, n)
    vals = (b - a) * g(x)
    return vals.mean(), vals.std(ddof=1) / math.sqrt(n)
```
```python test
_est, _se = mc_integral(np.sin, 0, math.pi, 400_000, np.random.default_rng(1))
assert abs(_est - 2) < 4 * _se and 0.0005 < _se < 0.002, "The integral of sin from 0 to pi is 2."
_est2, _se2 = mc_integral(lambda x: x ** 2, 0, 3, 400_000, np.random.default_rng(2))
assert abs(_est2 - 9) < 4 * _se2, "The integral of x^2 from 0 to 3 is 9: scale by the interval length."
"SUCCESS: You estimated an integral with its standard error."
```
Hint: Multiply the values by (b − a) before averaging, and the standard error is their sample standard deviation over √n.
:::

## 2. Beating the curse of dimensionality

A grid method in d dimensions with m points per axis needs mᵈ evaluations, and its error depends on the spacing 1/m. With 10 points per axis, one dimension needs 10 evaluations, ten dimensions need ten billion. This exponential growth is the **curse of dimensionality**. Monte Carlo's error, σ/√n, does not depend on the dimension at all: n random points in a 10-dimensional cube give the same √n accuracy as in one dimension, provided σ stays moderate.

The volume of the unit ball shows both the method and a strange fact about high dimensions. Throw random points into the cube [−1, 1]ᵈ and count the fraction inside the ball; multiply by the cube's volume 2ᵈ. In 2 dimensions the ball fills 78.5% of the square; in 10 dimensions it fills only 0.25% of the cube, because almost all of a high-dimensional cube's volume is in its corners. The exact volume is π^(d/2)/Γ(d/2 + 1).

::: math
\[ V_d = \frac{\pi^{d/2}}{\Gamma(d/2 + 1)} \approx 2^d \cdot \frac{\#\{\text{points with } \|x\| \le 1\}}n \]
In code: estimate the volume of the unit ball in 2, 5, 10 and 15 dimensions with 1,000,000 random points each, report the standard error and the exact value, and count how many grid points a 10-per-axis grid would need.
:::

Predict before running: what fraction of random points in the 10-dimensional cube land inside the unit ball?

```python type
n = 1_000_000
for d in (2, 5, 10, 15):
    inside = np.zeros(n, dtype=bool)
    for start in range(0, n, 200_000):
        pts = rng.uniform(-1, 1, (200_000, d))
        inside[start:start + 200_000] = (pts ** 2).sum(axis=1) <= 1
    frac = inside.mean()
    est = 2 ** d * frac
    se = 2 ** d * math.sqrt(frac * (1 - frac) / n)
    exact = math.pi ** (d / 2) / math.gamma(d / 2 + 1)
    print(f"d = {d:2d}: fraction inside {frac:.6f}; volume {est:.4f} +/- {1.96 * se:.4f} (exact {exact:.4f}); grid of 10 per axis: {10 ** d:.0e} points")
```

```output
d =  2: fraction inside 0.785226; volume 3.1409 +/- 0.0032 (exact 3.1416); grid of 10 per axis: 1e+02 points
d =  5: fraction inside 0.164741; volume 5.2717 +/- 0.0233 (exact 5.2638); grid of 10 per axis: 1e+05 points
d = 10: fraction inside 0.002360; volume 2.4166 +/- 0.0974 (exact 2.5502); grid of 10 per axis: 1e+10 points
d = 15: fraction inside 0.000009; volume 0.2949 +/- 0.1927 (exact 0.3814); grid of 10 per axis: 1e+15 points
```

In 2 dimensions the estimate of π is accurate to about three decimals; in 5 dimensions the volume 5.264 is estimated to within about 0.03. In 10 dimensions only about 0.25% of the points land inside the ball, yet a million points still estimate the volume 2.550 to within about 5%; this time the 95% interval just misses the true value, as about one interval in twenty does. In 15 dimensions just a handful of points land inside, and the relative error becomes large: the dimension did not break Monte Carlo, but the shrinking target raised σ relative to the answer. A grid of 10 points per axis would need 10¹⁵ evaluations in 15 dimensions, which no computer could finish.

## 3. Variance reduction: antithetic and control variates

The error σ/√n can be cut by reducing σ instead of raising n. **Antithetic variates** pair each random U with 1 − U: if g is monotonic, g(U) and g(1 − U) are negatively correlated, and their average has less variance than two independent draws. **Control variates** use a related quantity h whose expected value is known exactly: estimate E[g] by the average of g(U) − c(h(U) − E[h]), choosing c to minimise the variance; the best c is Cov(g, h)/Var(h), estimated from the samples. The better h tracks g, the more variance disappears.

For the integral of eˣ from 0 to 1 (exact value e − 1), antithetic pairs reduce the variance by a factor of about 30, and the control variate h(x) = 1 + x, whose integral is 1.5, by a factor of about 60. A thirty-fold variance reduction is worth as much as thirty times more samples.

::: math
\[ \text{antithetic: } \frac{g(U) + g(1 - U)}2; \qquad \text{control: } g(U) - c\,(h(U) - E[h]),\ c^* = \frac{\operatorname{Cov}(g, h)}{\operatorname{Var}(h)},\ \operatorname{Var} = (1 - \rho_{gh}^2)\operatorname{Var}(g) \]
In code: estimate ∫₀¹ eˣ dx with 100,000 evaluations by plain Monte Carlo, antithetic pairs (50,000 pairs) and a control variate h(x) = 1 + x; compare the standard errors and the variance reduction factors per function evaluation.
:::

Predict before running: g(x) = eˣ and h(x) = 1 + x have correlation of about 0.99. By what factor should the control variate cut the variance?

```python type
n = 100_000
U = rng.random(n)
plain = np.exp(U)
se_plain = plain.std(ddof=1) / math.sqrt(n)
U2 = rng.random(n // 2)
anti = (np.exp(U2) + np.exp(1 - U2)) / 2
se_anti = anti.std(ddof=1) / math.sqrt(n // 2)
h = 1 + U
c = np.cov(plain, h)[0, 1] / h.var(ddof=1)
ctrl = plain - c * (h - 1.5)
se_ctrl = ctrl.std(ddof=1) / math.sqrt(n)
exact = math.e - 1
for name, est, se in (("plain", plain.mean(), se_plain), ("antithetic", anti.mean(), se_anti), ("control variate", ctrl.mean(), se_ctrl)):
    print(f"{name:16s}: estimate {est:.6f}, error {est - exact:+.2e}, standard error {se:.2e}, variance reduction {(se_plain / se) ** 2:5.1f}x")
print(f"correlation of g and h: {np.corrcoef(plain, h)[0, 1]:.4f}; c = {c:.4f}")
```

```output
plain           : estimate 1.719984, error +1.70e-03, standard error 1.56e-03, variance reduction   1.0x
antithetic      : estimate 1.718144, error -1.38e-04, standard error 2.79e-04, variance reduction  31.2x
control variate : estimate 1.718541, error +2.59e-04, standard error 1.99e-04, variance reduction  61.5x
correlation of g and h: 0.9918; c = 1.6900
```

All three estimates are close to e − 1 ≈ 1.718282, but their standard errors differ greatly. Antithetic pairs, using the same 100,000 evaluations, cut the variance by a factor of about 30. The control variate, with correlation 0.992 between eˣ and 1 + x, cuts it by about 60, matching 1/(1 − ρ²). Both methods cost almost nothing extra and are used routinely in financial and engineering simulation.

## 4. Rare events: importance sampling

Estimating a tiny probability by plain simulation is hopeless. To estimate P(Z > 5) ≈ 2.9 × 10⁻⁷ for a standard normal, you would need tens of millions of draws to see even a few successes. **Importance sampling** draws from a different distribution that makes the rare event common, and corrects with weights: E_f[g(X)] = E_q[g(X) f(X)/q(X)]. Each sample counts in proportion to how much more likely it is under the true density f than under the sampling density q.

For P(Z > 5), sample from a normal centred at 5, N(5, 1). About half of those draws exceed 5, and each gets the weight f(x)/q(x) = e^(−5x + 12.5), tiny but exact. With 10,000 samples, importance sampling estimates the probability with a relative standard error of about 2%, where plain sampling with 10,000 draws would almost certainly see no successes at all. The same technique estimates failure probabilities in reliability engineering and the probability of extreme losses in finance.

::: math
\[ P(Z > a) = E_q\Big[\mathbf 1\{X > a\} \frac{\varphi(X)}{\varphi(X - a)}\Big] = E_q\big[\mathbf 1\{X > a\}\, e^{-aX + a^2/2}\big], \quad X \sim N(a, 1) \]
In code: estimate P(Z > 5) with 10,000 plain samples and with 10,000 importance samples from N(5, 1); report each estimate with its relative standard error and compare with the exact value from `stats.norm.sf`.
:::

Predict before running: how many of the 10,000 plain samples will exceed 5?

```python type
a, n = 5.0, 10_000
exact = stats.norm.sf(a)
z = rng.standard_normal(n)
plain_hits = np.sum(z > a)
print(f"exact P(Z > 5) = {exact:.4e}; plain sampling: {plain_hits} of {n} samples exceed 5 -> estimate {plain_hits / n:.4e}")
x = rng.normal(a, 1, n)
w = np.where(x > a, np.exp(-a * x + a ** 2 / 2), 0.0)
est, se = w.mean(), w.std(ddof=1) / math.sqrt(n)
print(f"importance sampling: estimate {est:.4e} +/- {1.96 * se:.1e} (relative standard error {se / est:.2%}); samples beyond 5: {np.sum(x > a)}")
```

```output
exact P(Z > 5) = 2.8665e-07; plain sampling: 0 of 10000 samples exceed 5 -> estimate 0.0000e+00
importance sampling: estimate 2.8739e-07 +/- 1.3e-08 (relative standard error 2.36%); samples beyond 5: 5049
```

The exact probability is about 2.87 × 10⁻⁷. None of the 10,000 plain samples exceeds 5, so plain sampling estimates zero, which is useless. Importance sampling puts about half its samples beyond 5 and, after weighting, estimates the probability with a relative standard error of about 2.4%. The catch is choosing q well: a poor choice, one that rarely samples where g·f is large, can make the variance worse than plain sampling, or even infinite.

::: challenge Importance sampling a tail [medium]
Write `tail_prob_is(a, n, rng)` returning an importance-sampling estimate of P(Z > a) for a standard normal Z, sampling X from N(a, 1) with `rng.normal(a, 1, n)` and weighting each X > a by φ(X)/φ(X − a) = exp(−aX + a²/2).
```python starter
def tail_prob_is(a, n, rng):
    z = rng.standard_normal(n)
    return np.mean(z > a)
```
```python solution
def tail_prob_is(a, n, rng):
    x = rng.normal(a, 1, n)
    return np.mean(np.where(x > a, np.exp(-a * x + a ** 2 / 2), 0.0))
```
```python test
assert abs(tail_prob_is(5, 20_000, np.random.default_rng(3)) / stats.norm.sf(5) - 1) < 0.05, "P(Z > 5) within 5%."
assert abs(tail_prob_is(8, 20_000, np.random.default_rng(4)) / stats.norm.sf(8) - 1) < 0.05, "P(Z > 8), about 6e-16, within 5%."
assert abs(tail_prob_is(0, 200_000, np.random.default_rng(5)) - 0.5) < 0.01, "a = 0 reduces to plain sampling."
"SUCCESS: You estimated a rare-event probability."
```
Hint: Draw from N(a, 1); each draw above a contributes exp(−a x + a²/2), each draw below contributes 0; average over all n.
:::

## 5. Project risk: simulating a schedule

A small software project has five tasks. Design (A) comes first; then coding (B) and writing tests (C) proceed in parallel; integration (D) needs both B and C; then release (E). Each task's duration is uncertain and estimated as a **triangular distribution**: optimistic, most likely and pessimistic days. Adding the most likely durations along the longest path gives a plan, but that plan is usually too optimistic, for two reasons. The distributions are skewed to the right (tasks overrun more often than they finish early), and when two paths run in parallel, the project waits for whichever finishes *later*, and the expected maximum is larger than the maximum of the expectations.

Monte Carlo handles this directly: sample every task, compute the finish time, repeat. The result is the whole distribution of the finish date, from which a manager reads the chance of meeting a deadline, the date that will be met with 80% confidence, and the **criticality index** of each task, the fraction of simulations in which it lies on the path that determines the finish.

::: math
\[ T = A + \max(B, C) + D + E, \qquad E[\max(B, C)] \ge \max(E[B], E[C]) \]
In code: simulate 200,000 projects with triangular task durations; compare the finish-date distribution with the "most likely" plan; find the probability of finishing within 40 days, the 80th percentile, and the criticality of coding versus testing.
:::

Predict before running: the plan using most likely durations says 27 days. What is the probability of finishing within those 27 days?

```python type
tasks = {"A design": (3, 5, 9), "B coding": (10, 14, 24), "C tests": (8, 13, 22), "D integration": (4, 6, 12), "E release": (1, 2, 4)}
def tri(lo, mode, hi, n):
    return rng.triangular(lo, mode, hi, n)
n = 200_000
d = {k: tri(*v, n) for k, v in tasks.items()}
finish = d["A design"] + np.maximum(d["B coding"], d["C tests"]) + d["D integration"] + d["E release"]
plan = 5 + max(14, 13) + 6 + 2
mean_path = sum((lo + m + hi) / 3 for lo, m, hi in (tasks["A design"], tasks["B coding"], tasks["D integration"], tasks["E release"]))
print(f"plan from most likely durations: {plan} days; sum of expected durations along A-B-D-E: {mean_path:.2f} days")
print(f"simulated finish: mean {finish.mean():.2f}, median {np.median(finish):.2f}, 80th percentile {np.percentile(finish, 80):.2f} days")
print(f"P(finish <= {plan}) = {np.mean(finish <= plan):.3f}; P(finish <= 40) = {np.mean(finish <= 40):.3f}")
print(f"criticality: coding on the critical path {np.mean(d['B coding'] >= d['C tests']):.3f}, tests {np.mean(d['C tests'] > d['B coding']):.3f}")
```

```output
plan from most likely durations: 27 days; sum of expected durations along A-B-D-E: 31.33 days
simulated finish: mean 32.30, median 32.20, 80th percentile 35.27 days
P(finish <= 27) = 0.057; P(finish <= 40) = 0.987
criticality: coding on the critical path 0.651, tests 0.349
```

The plan says 27 days, but the simulated project takes about 32 days on average, and finishes within the plan's 27 days only about 6% of the time. Part of the gap comes from skew: the expected durations along the longest path add to about 31 days. The rest comes from the parallel paths: testing finishes after coding in about 35% of the simulations, and in those cases it is testing that delays integration. The 80th percentile is about 35.3 days, a realistic date to promise, and the chance of finishing within 40 days is about 99%.

## Reference: Monte Carlo methods

- Integral = (b − a)E[g(U)]; estimate by averaging; SE = s/√n; error independent of dimension.
- Grids need mᵈ points (curse of dimensionality); Monte Carlo needs n for σ/√n accuracy, but σ can grow relative to small targets.
- Antithetic pairs (U, 1 − U) and control variates (c* = Cov(g, h)/Var h, variance × (1 − ρ²)) cut σ.
- Importance sampling: E_f[g] = E_q[g f/q]; shift the sampling to where the rare event happens.
- Schedules: simulate durations; parallel paths and skew make plans optimistic; read percentiles and criticality.

As a transfer task, estimate the probability that three random points chosen uniformly inside a unit square form an obtuse triangle, with a 95% interval, and find how many samples are needed for the interval to be ±0.001. Then estimate the expected distance between two random points in the unit cube, and use antithetic pairs or a control variate to reduce the standard error, reporting the reduction factor. The next lesson turns from probability models to real data: data tables.
