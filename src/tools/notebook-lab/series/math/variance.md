# Variance and standard deviation

Two investments can have the same expected return and be utterly different: one pays 5% every year, the other doubles or halves your money. Two machines can fill bottles with the same average volume, but one overfills and underfills wildly. Expectation says where a distribution is centred; **variance** says how spread out it is. Variance is the average squared distance from the mean, Var(X) = E[(X − μ)²], and its square root, the **standard deviation**, measures spread in the original units. It governs risk, measurement error, quality control and how much data an experiment needs.

[Random variables](#/notebook-lab?lesson=math-random-variables) defined variance and computed it for the binomial. This lesson works with it. It shows that the textbook shortcut formula can give badly wrong answers on a computer, and replaces it with a stable one-pass algorithm. It derives how variances combine for sums, including correlated ones, and uses that to explain why averaging works and why diversification has a limit. It bounds probabilities using only the variance with **Chebyshev's inequality**, propagates measurement uncertainty through a formula, and explains why the sample variance divides by n − 1.

Prerequisites: [expectation](#/notebook-lab?lesson=math-expectation) and [discrete distributions](#/notebook-lab?lesson=math-discrete-distributions). Run the demos in order: the first one imports the libraries the rest use.

## 1. Computing variance: the shortcut trap

Expanding the square gives the shortcut Var(X) = E[X²] − (E[X])²: the mean of the squares minus the square of the mean. It is exact algebra and convenient by hand, but on a computer it can fail badly. When the values are large and close together, say measurements around 1,000,000,000 that differ by a few units, E[X²] and (E[X])² are huge, nearly equal numbers, and subtracting them loses almost every significant digit. This is **catastrophic cancellation**; with 64-bit floating point numbers, which hold about 16 significant digits, the shortcut can return a variance that is wrong by orders of magnitude, or even negative.

The fix is to subtract the mean before squaring: compute the mean first, then average (x − x̄)². When the data arrive one at a time and cannot be stored, **Welford's algorithm** updates the mean and the sum of squared deviations with each new value, staying accurate. Databases and streaming systems use it to compute running statistics.

::: math
\[ \operatorname{Var}(X) = E[(X - \mu)^2] = E[X^2] - \mu^2; \quad \text{Welford: } \delta = x_k - \bar x_{k-1},\ \bar x_k = \bar x_{k-1} + \frac{\delta}{k},\ M_k = M_{k-1} + \delta\,(x_k - \bar x_k),\ s^2 = \frac{M_n}{n - 1} \]
In code: compute the variance of 4, 7, 13, 16 shifted by 10⁹ using the shortcut, the two-pass method and Welford's algorithm, and compare with the true value.
:::

Predict before running: the true sample variance of 4, 7, 13, 16 is 30, whatever the shift. What will the shortcut formula give after adding 10⁹ to each value?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

def var_shortcut(xs):
    n = len(xs)
    return (sum(x * x for x in xs) - sum(xs) ** 2 / n) / (n - 1)
def var_two_pass(xs):
    m = sum(xs) / len(xs)
    return sum((x - m) ** 2 for x in xs) / (len(xs) - 1)
def var_welford(xs):
    mean, M = 0.0, 0.0
    for k, x in enumerate(xs, start=1):
        delta = x - mean
        mean += delta / k
        M += delta * (x - mean)
    return M / (len(xs) - 1)
for shift in (0.0, 1e6, 1e9):
    xs = [shift + v for v in (4.0, 7.0, 13.0, 16.0)]
    print(f"shift {shift:8.0e}: shortcut {var_shortcut(xs):12.4f}   two-pass {var_two_pass(xs):.4f}   Welford {var_welford(xs):.4f}")
```

```output
shift    0e+00: shortcut      30.0000   two-pass 30.0000   Welford 30.0000
shift    1e+06: shortcut      30.0000   two-pass 30.0000   Welford 30.0000
shift    1e+09: shortcut       0.0000   two-pass 30.0000   Welford 30.0000
```

Without a shift all three give 30. With a shift of a million the shortcut still works, because the squares, about 10¹², leave enough of the 16 digits for the differences. With a shift of 10⁹ it returns 0, as if the four values were identical, while the two-pass method and Welford's algorithm still return exactly 30. Nothing is wrong with the algebra; the shortcut subtracts two numbers near 4 × 10¹⁸ whose difference, 90, is smaller than the rounding error in either of them.

::: challenge Welford's running variance [medium]
Write `running_stats(xs)` returning a list of (mean, sample variance) pairs after each value, using Welford's update. Report a variance of `None` until there are at least two values.
```python starter
def running_stats(xs):
    out = []
    for k in range(1, len(xs) + 1):
        part = xs[:k]
        m = sum(part) / k
        out.append((m, None if k < 2 else (sum(x * x for x in part) - k * m * m) / (k - 1)))
    return out
```
```python solution
def running_stats(xs):
    out, mean, M = [], 0.0, 0.0
    for k, x in enumerate(xs, start=1):
        delta = x - mean
        mean += delta / k
        M += delta * (x - mean)
        out.append((mean, None if k < 2 else M / (k - 1)))
    return out
```
```python test
_r = running_stats([4.0, 7.0, 13.0, 16.0])
assert _r[0] == (4.0, None) and abs(_r[-1][1] - 30) < 1e-12, "Plain values."
_big = running_stats([1e9 + v for v in (4.0, 7.0, 13.0, 16.0)])
assert abs(_big[-1][1] - 30) < 1e-6, "Large shifted values stay accurate."
assert abs(_big[1][1] - 4.5) < 1e-6, "After two values: variance of 4 and 7 is 4.5."
"SUCCESS: You computed running statistics stably."
```
Hint: Keep the running mean and M, the sum of squared deviations; after each value update both, and report M/(k − 1).
:::

## 2. Variance of sums: averaging and diversification

For any two random variables, Var(X + Y) = Var(X) + Var(Y) + 2 Cov(X, Y), where the **covariance** Cov(X, Y) = E[(X − μ_X)(Y − μ_Y)] measures how they move together. For independent variables the covariance is zero and variances simply add. Scaling multiplies variance by the square: Var(aX) = a²Var(X). Together these give the most important fact in statistics: the mean of n independent measurements, each with standard deviation σ, has standard deviation σ/√n. Four times as much data halves the uncertainty.

When the variables are correlated the picture changes. An investor splitting money equally among n assets, each with standard deviation σ and pairwise correlation ρ, gets a portfolio variance of σ²/n + (1 − 1/n)ρσ². As n grows the first term vanishes but the second does not: diversification removes the risk specific to each asset but not the shared market risk, which stays at ρσ². Averaging correlated measurements, from instruments sharing a calibration error, has the same floor.

::: math
\[ \operatorname{Var}\Big(\frac1n \sum_{i=1}^n X_i\Big) = \frac{\sigma^2}{n} + \Big(1 - \frac1n\Big)\rho\,\sigma^2 \xrightarrow{n \to \infty} \rho\,\sigma^2 \]
In code: simulate equally weighted portfolios of n assets with σ = 20% and ρ = 0 or ρ = 0.3, for n from 1 to 100, and compare the standard deviations with the formula.
:::

Predict before running: with correlation 0.3, what is the lowest standard deviation diversification can reach, starting from 20% for a single asset?

```python type
sigma = 0.20
def portfolio_sd_formula(n, sigma, rho):
    return math.sqrt(sigma ** 2 / n + (1 - 1 / n) * rho * sigma ** 2)
rng = np.random.default_rng(13)
def simulate_portfolio(n, rho, trials=40_000):
    common = rng.standard_normal(trials)
    own = rng.standard_normal((trials, n))
    returns = sigma * (math.sqrt(rho) * common[:, None] + math.sqrt(1 - rho) * own)
    return returns.mean(axis=1).std()
print("  n   rho=0 formula  simulated   rho=0.3 formula  simulated")
for n in (1, 4, 16, 100):
    print(f"{n:4d}      {portfolio_sd_formula(n, sigma, 0):.4f}     {simulate_portfolio(n, 0):.4f}        {portfolio_sd_formula(n, sigma, 0.3):.4f}     {simulate_portfolio(n, 0.3):.4f}")
print(f"limit with rho = 0.3: sqrt(rho) sigma = {math.sqrt(0.3) * sigma:.4f}")
```

```output
  n   rho=0 formula  simulated   rho=0.3 formula  simulated
   1      0.2000     0.1998        0.2000     0.2006
   4      0.1000     0.0995        0.1378     0.1387
  16      0.0500     0.0499        0.1173     0.1172
 100      0.0200     0.0201        0.1108     0.1114
limit with rho = 0.3: sqrt(rho) sigma = 0.1095
```

With independent assets the risk falls as 1/√n: from 20% for one asset to 10% for four, 5% for sixteen and 2% for a hundred. With correlation 0.3 it falls quickly at first, to about 13.8% with four assets, then levels off: a hundred assets still leave about 11.1%, close to the floor √0.3 × 20% ≈ 11.0%. The simulations match the formula in every case. Beyond a few dozen assets, adding more does almost nothing; only assets with lower correlation help.

## 3. Chebyshev's inequality

Variance alone, without knowing the shape of a distribution, bounds the chance of a large deviation. **Chebyshev's inequality** says P(|X − μ| ≥ kσ) ≤ 1/k² for any distribution with finite variance: at most 1/4 of the probability lies two or more standard deviations from the mean, at most 1/9 three or more. The proof is one line: the event |X − μ| ≥ kσ contributes at least k²σ² to the average of (X − μ)², times its probability, and that average is only σ².

The bound is guaranteed but usually loose. For a normal distribution, the chance of being 3σ away is 0.27%, far below 1/9 ≈ 11%. It is attained only by distributions that put all their spread in a few extreme points. Its value is that it needs no assumptions: when the shape is unknown, or heavy-tailed, it is the safe bound, and it is the basis for proving that averages settle down, the law of large numbers.

::: math
\[ P(|X - \mu| \ge k\sigma) \le \frac1{k^2} \]
In code: compare Chebyshev's bound with the actual tail probabilities for a normal, an exponential and a uniform distribution at k = 1.5, 2, 3, and show a three-point distribution that attains the bound at k = 2.
:::

Predict before running: for an exponential distribution, which has a long right tail, is the actual chance of being 3σ or more from the mean closer to the normal's 0.27% or to Chebyshev's 11%?

```python type
dists = {"normal": stats.norm(), "exponential": stats.expon(), "uniform": stats.uniform()}
print("   k   Chebyshev   " + "   ".join(f"{name:>11s}" for name in dists))
for k in (1.5, 2, 3):
    row = []
    for d in dists.values():
        m, s = d.mean(), d.std()
        row.append(d.cdf(m - k * s) + d.sf(m + k * s))
    print(f"{k:4.1f}   {1 / k ** 2:.4f}     " + "   ".join(f"{p:11.4f}" for p in row))
vals = np.array([-2.0, 0.0, 2.0]); probs = np.array([1 / 8, 3 / 4, 1 / 8])
mu = (vals * probs).sum(); sd = math.sqrt(((vals - mu) ** 2 * probs).sum())
print(f"three-point distribution: sd {sd:.3f}; P(|X| >= 2 sd) = {probs[np.abs(vals - mu) >= 2 * sd - 1e-12].sum():.4f} = 1/4")
```

```output
   k   Chebyshev        normal   exponential       uniform
 1.5   0.4444          0.1336        0.0821        0.1340
 2.0   0.2500          0.0455        0.0498        0.0000
 3.0   0.1111          0.0027        0.0183        0.0000
three-point distribution: sd 1.000; P(|X| >= 2 sd) = 0.2500 = 1/4
```

For every distribution the actual tail is below the bound, usually far below. At k = 3 the normal has 0.27%, the exponential 1.8% (all in its right tail) and the uniform none at all, since its values never stray more than 1.73σ from the mean; Chebyshev allows 11%. The exponential's long tail puts it between the normal and the bound. The three-point distribution, with probability 1/8 at each of ±2 and 3/4 at 0, has standard deviation 1 and exactly 1/4 of its probability at 2σ: Chebyshev's bound cannot be improved without further assumptions.

## 4. Propagating uncertainty

A measured quantity is often computed from others: a speed from a distance and a time, a resistance from a voltage and a current, gravitational acceleration from a pendulum's length and period, g = 4π²L/T². Each input has uncertainty, and the question is how much uncertainty the result inherits. Linearising f around the measured values gives the **propagation of uncertainty** formula: for independent inputs, Var(f) ≈ Σ (∂f/∂xᵢ)² Var(xᵢ). For a product of powers like g = 4π²L¹T⁻², it becomes a rule for **relative** uncertainties: (σ_g/g)² ≈ (σ_L/L)² + (2σ_T/T)². The period's error counts double because T is squared.

This tells an experimenter where to spend effort. If the length is measured to 0.1% and the period to 0.5%, the period dominates, and improving the ruler is pointless. Timing 20 swings and dividing by 20 cuts the period's error by a factor of 20 and is the cheapest improvement.

::: math
\[ \operatorname{Var}(f) \approx \sum_i \Big(\frac{\partial f}{\partial x_i}\Big)^2 \operatorname{Var}(x_i), \qquad g = \frac{4\pi^2 L}{T^2}: \ \Big(\frac{\sigma_g}g\Big)^2 \approx \Big(\frac{\sigma_L}L\Big)^2 + \Big(\frac{2\sigma_T}T\Big)^2 \]
In code: with L = 1.000 ± 0.001 m and T = 2.006 ± 0.010 s, propagate the uncertainty to g by the formula and by simulating 200,000 measurements, then repeat with T measured over 20 swings.
:::

Predict before running: what percentage uncertainty in g does a 0.5% uncertainty in T produce?

```python type
L0, sL = 1.000, 0.001
T0, sT = 2.006, 0.010
g0 = 4 * math.pi ** 2 * L0 / T0 ** 2
rel = math.sqrt((sL / L0) ** 2 + (2 * sT / T0) ** 2)
Ls = rng.normal(L0, sL, 200_000); Ts = rng.normal(T0, sT, 200_000)
gs = 4 * math.pi ** 2 * Ls / Ts ** 2
print(f"g = {g0:.3f} m/s^2; formula relative sd {rel:.4%} -> sd {g0 * rel:.4f}; simulated sd {gs.std():.4f}")
print(f"contributions: length {(sL / L0):.3%}, period 2 x {(sT / T0):.3%} = {2 * sT / T0:.3%}")
sT20 = sT / 20
rel20 = math.sqrt((sL / L0) ** 2 + (2 * sT20 / T0) ** 2)
print(f"timing 20 swings: period sd {sT20:.4f} s; relative sd of g {rel20:.4%} -> sd {g0 * rel20:.4f}")
```

```output
g = 9.811 m/s^2; formula relative sd 1.0020% -> sd 0.0983; simulated sd 0.0983
contributions: length 0.100%, period 2 x 0.499% = 0.997%
timing 20 swings: period sd 0.0005 s; relative sd of g 0.1117% -> sd 0.0110
```

The pendulum gives g ≈ 9.811 m/s². A 0.5% error in the period becomes a 1.0% error in g, and the 0.1% length error adds almost nothing because errors combine in quadrature: the total is about 1.0%, or ±0.098 m/s², and the simulation agrees to within a fraction of a percent of itself. Timing 20 swings cuts the period's contribution to 0.05% and the total uncertainty to about 0.11%, ±0.011 m/s²: a nine-fold improvement for the cost of a little patience.

::: challenge Uncertainty in a computed area [easy]
A rectangle is measured as width w ± σ_w and height h ± σ_h, independently. Write `area_sd(w, sw, h, sh)` returning the propagated standard deviation of the area w·h, using Var(A) ≈ h²σ_w² + w²σ_h².
```python starter
def area_sd(w, sw, h, sh):
    return sw * sh
```
```python solution
def area_sd(w, sw, h, sh):
    return math.sqrt(h ** 2 * sw ** 2 + w ** 2 * sh ** 2)
```
```python test
assert abs(area_sd(3.0, 0.1, 4.0, 0.1) - 0.5) < 1e-12, "sqrt(16 x 0.01 + 9 x 0.01) = 0.5."
assert abs(area_sd(10.0, 0.0, 2.0, 0.2) - 2.0) < 1e-12, "Only the height is uncertain."
_rng = np.random.default_rng(99)
_ws = _rng.normal(3, 0.1, 400_000); _hs = _rng.normal(4, 0.1, 400_000)
assert abs(area_sd(3.0, 0.1, 4.0, 0.1) - (_ws * _hs).std()) < 0.01, "Matches a simulation."
"SUCCESS: You propagated uncertainty."
```
Hint: The partial derivatives of w·h are h (with respect to w) and w (with respect to h).
:::

## 5. Why the sample variance divides by n − 1

Given a sample x₁, …, xₙ, the natural estimate of the variance is the average squared deviation from the sample mean, Σ(xᵢ − x̄)²/n. On average it is too small: the sample mean is, by construction, the point that minimises the sum of squared deviations from the sample, so deviations measured from x̄ are smaller than deviations from the unknown true mean μ. The shortfall is exactly one variance's worth of the mean, σ²/n: E[Σ(xᵢ − x̄)²] = (n − 1)σ². Dividing by n − 1 instead, **Bessel's correction**, removes the bias.

The correction matters for small samples, where using n would understate the uncertainty by a noticeable fraction: with n = 2, by half. The n − 1 is often called the **degrees of freedom**: the n deviations xᵢ − x̄ must add to zero, so only n − 1 of them are free. The same counting gives n − 2 in simple regression and n − k in general, wherever k quantities have been estimated from the same data.

::: math
\[ E\Big[\sum_{i=1}^n (x_i - \bar x)^2\Big] = (n - 1)\,\sigma^2, \qquad s^2 = \frac1{n - 1}\sum_{i=1}^n (x_i - \bar x)^2 \text{ is unbiased} \]
In code: draw 200,000 samples of size n from a normal distribution with variance 4, for n = 2, 5 and 30; average the divide-by-n and divide-by-(n − 1) estimates and compare with 4 and with the predicted (n − 1)/n × 4.
:::

Predict before running: with samples of size 5 from a distribution with variance 4, what is the average of the divide-by-n estimate?

```python type
for n in (2, 5, 30):
    x = rng.normal(10, 2, (200_000, n))
    biased = x.var(axis=1, ddof=0)
    unbiased = x.var(axis=1, ddof=1)
    print(f"n = {n:2d}: mean of /n estimate {biased.mean():.3f} (predicted {(n - 1) / n * 4:.3f}); mean of /(n-1) estimate {unbiased.mean():.3f}")
```

```output
n =  2: mean of /n estimate 1.996 (predicted 2.000); mean of /(n-1) estimate 3.993
n =  5: mean of /n estimate 3.211 (predicted 3.200); mean of /(n-1) estimate 4.014
n = 30: mean of /n estimate 3.864 (predicted 3.867); mean of /(n-1) estimate 3.997
```

With samples of 2, the divide-by-n estimate averages about 2, half the true variance; with 5 it averages about 3.2, and with 30 about 3.87. Each matches (n − 1)/n × 4. Dividing by n − 1 gives an average close to 4 in every case. Note that s itself, the square root, is still slightly biased low (by Jensen's inequality, since the square root is concave), but the bias of s² is what Bessel's correction removes.

## Reference: variance

- Var(X) = E[(X − μ)²]; the shortcut E[X²] − μ² cancels catastrophically on computers; use two passes or Welford's update.
- Var(X + Y) = Var X + Var Y + 2Cov(X, Y); Var(aX) = a²Var X; the mean of n independent values has sd σ/√n.
- Correlated averages: σ²/n + (1 − 1/n)ρσ² → ρσ², the limit of diversification.
- Chebyshev: P(|X − μ| ≥ kσ) ≤ 1/k², for any distribution; attained by a three-point distribution.
- Propagation: Var f ≈ Σ(∂f/∂xᵢ)²Var xᵢ; for powers, relative errors add in quadrature weighted by the exponents.
- Sample variance divides by n − 1 (degrees of freedom) to be unbiased.

As a transfer task, a factory fills bottles with a target of 500 ml; the filling machine has standard deviation 3 ml, and the bottles themselves vary in capacity with standard deviation 2 ml around 510 ml. Find the standard deviation of the empty space at the top, and the chance (assuming normal variation) that a bottle overflows. Then find how much the machine's standard deviation must be reduced to bring overflows below 1 in 10,000. The next lesson extends distributions to quantities that vary continuously: continuous distributions.
