# The central limit theorem

The law of large numbers says an average settles near the mean. The **central limit theorem** says how it is spread around the mean on the way: approximately normally, whatever the shape of the distribution being averaged. Add up many independent dice rolls, waiting times or measurement errors, and the total follows a bell curve with mean nμ and standard deviation σ√n. This is why the normal distribution is everywhere, why statisticians can attach a margin of error to almost any average, and why a pollster can describe a nation's opinion from a thousand interviews.

[The normal distribution](#/notebook-lab?lesson=math-the-normal-distribution) took normality as given, and [joint distributions](#/notebook-lab?lesson=math-joint-distributions) watched convolution turn uniforms into a bell. This lesson states and tests the theorem. It measures how quickly sums of different distributions become normal and shows that skewness is what slows them down. It uses the theorem to approximate the binomial and to size an opinion poll, explains why some quantities come out lognormal instead, and shows how correlation between observations shrinks the effective sample size.

Prerequisites: [the law of large numbers](#/notebook-lab?lesson=math-law-of-large-numbers) and [the normal distribution](#/notebook-lab?lesson=math-the-normal-distribution). Run the demos in order: the first one imports the libraries the rest use.

## 1. Standardised sums become normal

Let X₁, …, Xₙ be independent with mean μ and finite variance σ², and let Sₙ be their sum. The **central limit theorem** says that the standardised sum Zₙ = (Sₙ − nμ)/(σ√n) has a distribution that approaches the standard normal as n → ∞: P(Zₙ ≤ z) → Φ(z) for every z. Equivalently, the average X̄ₙ is approximately normal with mean μ and standard deviation σ/√n.

The theorem says nothing about the shape of the Xᵢ: uniform, exponential, a loaded die or a mixture all give normal sums. To see how close the approximation is at a given n, measure the largest gap between the cdf of Zₙ and Φ, the **Kolmogorov distance**. The demo does this for sums of fair die rolls and of exponential waiting times.

::: math
\[ Z_n = \frac{S_n - n\mu}{\sigma\sqrt n} \xrightarrow{d} N(0, 1), \qquad \bar X_n \approx N\Big(\mu, \frac{\sigma^2}n\Big) \]
In code: for n = 1, 2, 5, 30 and 100, draw 200,000 standardised sums of fair dice and of exponential variables, and measure the Kolmogorov distance to the standard normal with `stats.kstest`.
:::

Predict before running: which approaches the normal faster, sums of die rolls or sums of exponential waiting times?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(37)
reps = 200_000
mu_d, sd_d = 3.5, math.sqrt(35 / 12)
print("   n   dice distance   exponential distance")
for n in (1, 2, 5, 30, 100):
    dice = rng.integers(1, 7, (reps, n)).sum(axis=1)
    z_d = (dice - n * mu_d) / (sd_d * math.sqrt(n))
    expo = rng.gamma(n, 1.0, reps)
    z_e = (expo - n) / math.sqrt(n)
    print(f"{n:4d}      {stats.kstest(z_d, 'norm').statistic:.4f}          {stats.kstest(z_e, 'norm').statistic:.4f}")
```

```output
   n   dice distance   exponential distance
   1      0.1427          0.1587
   2      0.0854          0.0952
   5      0.0527          0.0609
  30      0.0231          0.0233
 100      0.0123          0.0143
```

For a single value the distance from the normal is large, about 0.14 for the die and 0.16 for the exponential. Both shrink as n grows, the dice slightly faster. For dice the remaining gap is mostly the staircase of a discrete distribution: by 30 rolls the distance is down to about 0.023 and by 100 to about 0.012. For the exponential, which is continuous but strongly skewed, the distance is about 0.023 at n = 30 and 0.014 at n = 100. Both converge at a rate proportional to 1/√n, with constants that depend on the shape.

## 2. Skewness slows convergence

How large must n be? The **Berry–Esseen theorem** bounds the Kolmogorov distance by C·E|X − μ|³/(σ³√n), with C below 0.5: the error shrinks like 1/√n, and the constant depends on the third absolute moment, a measure of skewness and tail weight. Symmetric, light-tailed distributions become normal quickly; skewed ones slowly. The rule of thumb "n ≥ 30 is enough" is only a rule of thumb, and for strongly skewed data it fails badly.

Incomes, insurance claims and hospital stays are skewed. For a lognormal distribution with σ = 1.5, typical of very unequal quantities, averages of 30 values are still visibly skewed: the normal approximation puts too much probability in the left tail and too little in the right. The **skewness** of the average falls like γ/√n, where γ is the skewness of one value, which gives a quick way to judge how much data the normal approximation needs.

::: math
\[ \sup_z |P(Z_n \le z) - \Phi(z)| \le \frac{C\,E|X - \mu|^3}{\sigma^3 \sqrt n}, \qquad \text{skewness}(\bar X_n) = \frac{\gamma}{\sqrt n} \]
In code: compute the skewness of single values from a uniform, an exponential and a lognormal with σ = 1.5; then for averages of n = 30 and 1,000 values, measure the skewness of the average and how often a nominal 95% normal interval (mean ± 1.96 sd) misses the average in each tail.
:::

Predict before running: for averages of 30 values from the lognormal with σ = 1.5, does the normal interval miss the average more often on the low side or the high side?

```python type
dists = {"uniform": stats.uniform(), "exponential": stats.expon(), "lognormal s=1.5": stats.lognorm(1.5)}
for name, d in dists.items():
    m, s = d.mean(), d.std()
    g = float(d.stats(moments="s"))
    for n in (30, 1000):
        avgs = d.rvs((20_000, n), random_state=rng).mean(axis=1)
        lo, hi = m - 1.96 * s / math.sqrt(n), m + 1.96 * s / math.sqrt(n)
        print(f"{name:16s} skew {g:7.2f}; n = {n:4d}: skew of mean {stats.skew(avgs):6.2f} (predicted {g / math.sqrt(n):5.2f}); missed low {np.mean(avgs < lo):.3f}, high {np.mean(avgs > hi):.3f}")
```

```output
uniform          skew    0.00; n =   30: skew of mean  -0.00 (predicted  0.00); missed low 0.025, high 0.024
uniform          skew    0.00; n = 1000: skew of mean  -0.01 (predicted  0.00); missed low 0.025, high 0.024
exponential      skew    2.00; n =   30: skew of mean   0.36 (predicted  0.37); missed low 0.014, high 0.033
exponential      skew    2.00; n = 1000: skew of mean   0.03 (predicted  0.06); missed low 0.022, high 0.026
lognormal s=1.5  skew   33.47; n =   30: skew of mean   5.90 (predicted  6.11); missed low 0.000, high 0.035
lognormal s=1.5  skew   33.47; n = 1000: skew of mean   1.16 (predicted  1.06); missed low 0.008, high 0.035
```

The uniform has no skew, and its averages of 30 values miss the normal interval about 2.5% of the time on each side, as they should. The exponential, with skewness 2, gives averages of 30 with skewness about 0.37, missing low about 1.4% and high about 3.3% of the time. The lognormal with σ = 1.5 has skewness about 33; averages of 30 are still badly skewed, missing low almost never and high about 3.5% of the time, and even averages of 1,000 are lopsided, with skewness above 1. For such data, 30 is far from enough, and methods that do not assume normality, such as the bootstrap or working with logarithms, are safer.

## 3. The normal approximation to the binomial, and polls

A binomial count is a sum of n independent 0–1 indicators, so for large n it is approximately normal with mean np and standard deviation √(np(1 − p)). Because the binomial takes only whole numbers, the approximation improves if each integer k is treated as the interval from k − ½ to k + ½, the **continuity correction**: P(X ≤ k) ≈ Φ((k + ½ − np)/√(np(1 − p))).

Opinion polls rely on this. If a fraction p of voters support a party and n are sampled at random, the sample proportion has standard deviation √(p(1 − p)/n), at most 0.5/√n. The 95% **margin of error** is about 1.96 times that: ±3.1 percentage points for 1,000 interviews, ±1 point for about 9,600. The margin depends on the sample size, not on the size of the population, which surprises many people: a poll of 1,000 is as accurate for a country of 300 million as for a city of 300,000, provided the sample is truly random.

::: math
\[ P(X \le k) \approx \Phi\Big(\frac{k + \frac12 - np}{\sqrt{np(1 - p)}}\Big), \qquad \text{margin of error} \approx 1.96\sqrt{\frac{p(1 - p)}n} \le \frac{0.98}{\sqrt n} \]
In code: compare exact binomial probabilities with the normal approximation, with and without continuity correction, for n = 50 and p = 0.3; then simulate 20,000 polls of 1,000 voters from a population with 42% support and check how often the margin of error covers the true value.
:::

Predict before running: what fraction of the simulated polls will have the true 42% within their ±margin of error?

```python type
n, p = 50, 0.3
m, s = n * p, math.sqrt(n * p * (1 - p))
for k in (10, 15, 20):
    exact = stats.binom.cdf(k, n, p)
    plain = stats.norm.cdf((k - m) / s)
    corrected = stats.norm.cdf((k + 0.5 - m) / s)
    print(f"P(X <= {k}): exact {exact:.4f}, normal {plain:.4f}, with continuity correction {corrected:.4f}")
true_p, n_poll = 0.42, 1000
phat = rng.binomial(n_poll, true_p, 20_000) / n_poll
moe = 1.96 * np.sqrt(phat * (1 - phat) / n_poll)
print(f"poll of {n_poll}: typical margin of error {moe.mean():.4f}; covers 42% in {np.mean(np.abs(phat - true_p) <= moe):.3f} of polls")
print(f"interviews for +/-1 point (worst case p = 0.5): {math.ceil((1.96 * 0.5 / 0.01) ** 2):,}")
```

```output
P(X <= 10): exact 0.0789, normal 0.0614, with continuity correction 0.0825
P(X <= 15): exact 0.5692, normal 0.5000, with continuity correction 0.5613
P(X <= 20): exact 0.9522, normal 0.9386, with continuity correction 0.9552
poll of 1000: typical margin of error 0.0306; covers 42% in 0.949 of polls
interviews for +/-1 point (worst case p = 0.5): 9,604
```

Without the continuity correction the normal approximation is off by several percentage points at n = 50; with it, the error drops to well under one point. A poll of 1,000 voters has a margin of error of about ±3.1 points, and the true 42% lies within the margin in about 95% of the simulated polls. To get within ±1 point needs 9,604 interviews. Real polls have larger errors than this, because samples are never perfectly random and some people decline to answer: the margin of error covers only random sampling.

::: challenge Normal approximation with continuity correction [medium]
Write `binom_normal_between(a, b, n, p)` returning the normal approximation, with continuity correction, to P(a ≤ X ≤ b) for X binomial(n, p), where a and b are whole numbers.
```python starter
def binom_normal_between(a, b, n, p):
    m, s = n * p, math.sqrt(n * p * (1 - p))
    return stats.norm.cdf((b - m) / s) - stats.norm.cdf((a - m) / s)
```
```python solution
def binom_normal_between(a, b, n, p):
    m, s = n * p, math.sqrt(n * p * (1 - p))
    return stats.norm.cdf((b + 0.5 - m) / s) - stats.norm.cdf((a - 0.5 - m) / s)
```
```python test
_exact = stats.binom.cdf(20, 50, 0.3) - stats.binom.cdf(9, 50, 0.3)
assert abs(binom_normal_between(10, 20, 50, 0.3) - _exact) < 0.01, "Close to the exact binomial."
assert abs(binom_normal_between(15, 15, 50, 0.3) - stats.binom.pmf(15, 50, 0.3)) < 0.005, "A single value gets a width-one interval."
assert abs(binom_normal_between(0, 1000, 1000, 0.5) - 1) < 1e-9, "Everything."
"SUCCESS: You applied the continuity correction."
```
Hint: Widen the interval by half a unit at each end: from a − ½ to b + ½.
:::

## 4. Products and the lognormal

The central limit theorem is about sums. Many quantities in nature grow by *multiplication* instead: an investment gains a random percentage each year, a cell divides at random rates, a particle is broken repeatedly into random fractions. The logarithm turns a product into a sum: log(X₁X₂⋯Xₙ) = log X₁ + … + log Xₙ, so the logarithm of a product of many independent positive factors is approximately normal, and the product itself is approximately **lognormal**.

This is why the sizes of particles, the incomes of people, the populations of cities and the sizes of companies are skewed to the right, often close to lognormal. The [incomes](#/notebook-lab?lesson=math-continuous-distributions) in the earlier lesson and the [investment](#/notebook-lab?lesson=math-expectation) whose median investor lost money are both examples. The CLT also says which summary is stable: for multiplicative processes, the geometric mean, not the arithmetic mean, describes a typical outcome.

::: math
\[ \log \prod_{i=1}^n X_i = \sum_{i=1}^n \log X_i \approx N(n\mu_{\log}, n\sigma_{\log}^2) \implies \prod X_i \approx \text{lognormal} \]
In code: simulate 100,000 rocks broken 40 times, each break keeping a uniform random fraction of the rock; measure the skewness of the final sizes and of their logarithms, and compare the median size with e^(n E[log U]).
:::

Predict before running: is the skewness of the log-sizes close to 0, or still large?

```python type
breaks = 40
frac = rng.uniform(0.05, 1.0, (100_000, breaks))
size = frac.prod(axis=1)
logs = np.log(size)
mean_log_u = np.mean(np.log(rng.uniform(0.05, 1.0, 1_000_000)))
print(f"final sizes: skewness {stats.skew(size):.1f}; log sizes: skewness {stats.skew(logs):.3f}, Kolmogorov distance to normal {stats.kstest((logs - logs.mean()) / logs.std(), 'norm').statistic:.4f}")
print(f"median size {np.median(size):.3e}; exp(n E[log U]) = {math.exp(breaks * mean_log_u):.3e}; mean size {size.mean():.3e}")
```

```output
final sizes: skewness 143.6; log sizes: skewness -0.147, Kolmogorov distance to normal 0.0107
median size 2.528e-15; exp(n E[log U]) = 2.440e-15; mean size 5.570e-12
```

The final sizes are extremely skewed: a few rocks were lucky at every break and stay relatively large, while most are tiny. Their logarithms, sums of 40 independent terms, have skewness of only about −0.15 and are within about 0.01 of normal in Kolmogorov distance. The median size matches e^(n E[log U]), the typical outcome of 40 breaks, while the mean size is many times larger, pulled up by the lucky few. This is the same arithmetic as the investment in the expectation lesson.

## 5. Dependent observations and the effective sample size

The theorem as stated needs independence. Many data sets are not independent: daily temperatures, sensor readings taken a second apart, the outputs of a Markov chain simulation. For such data a version of the CLT still holds, but the variance of the average is larger than σ²/n. For a common model, the **AR(1) process**, where each value is ρ times the previous one plus fresh noise, the variance of the average of n values is approximately (σ²/n)·(1 + ρ)/(1 − ρ).

That defines an **effective sample size**, n_eff = n(1 − ρ)/(1 + ρ): the number of independent observations that would give the same precision. With ρ = 0.9, a thousand readings are worth only about 53 independent ones. Ignoring the correlation makes error bars too narrow by a factor of √((1 + ρ)/(1 − ρ)), about 4.4 here, a common error in analysing time series and simulation output.

::: math
\[ X_t = \rho X_{t-1} + \sqrt{1 - \rho^2}\,\varepsilon_t: \quad \operatorname{Var}(\bar X_n) \approx \frac{\sigma^2}n \cdot \frac{1 + \rho}{1 - \rho}, \qquad n_{\text{eff}} = n\,\frac{1 - \rho}{1 + \rho} \]
In code: simulate 5,000 AR(1) series of length 1,000 with ρ = 0, 0.5 and 0.9; compare the spread of their averages with σ/√n and with the corrected formula; check that the averages are still normal; and find how often a naive 95% interval covers the true mean 0.
:::

Predict before running: with ρ = 0.9, how often does a naive 95% interval, which treats the 1,000 readings as independent, contain the true mean?

```python type
def ar1(rho, n, reps):
    x = np.zeros((reps, n))
    x[:, 0] = rng.standard_normal(reps)
    noise = rng.standard_normal((reps, n)) * math.sqrt(1 - rho ** 2)
    for t in range(1, n):
        x[:, t] = rho * x[:, t - 1] + noise[:, t]
    return x
n_obs = 1000
for rho in (0.0, 0.5, 0.9):
    x = ar1(rho, n_obs, 5000)
    avgs = x.mean(axis=1)
    naive_sd = x.std(axis=1, ddof=1) / math.sqrt(n_obs)
    corrected = math.sqrt((1 + rho) / (1 - rho) / n_obs)
    n_eff = n_obs * (1 - rho) / (1 + rho)
    print(f"rho {rho:.1f}: sd of averages {avgs.std():.4f}, naive {1 / math.sqrt(n_obs):.4f}, corrected {corrected:.4f}; n_eff {n_eff:6.0f}; "
          f"naive 95% coverage {np.mean(np.abs(avgs) <= 1.96 * naive_sd):.3f}; normality distance {stats.kstest(avgs / avgs.std(), 'norm').statistic:.3f}")
```

```output
rho 0.0: sd of averages 0.0320, naive 0.0316, corrected 0.0316; n_eff   1000; naive 95% coverage 0.944; normality distance 0.018
rho 0.5: sd of averages 0.0555, naive 0.0316, corrected 0.0548; n_eff    333; naive 95% coverage 0.731; normality distance 0.011
rho 0.9: sd of averages 0.1368, naive 0.0316, corrected 0.1378; n_eff     53; naive 95% coverage 0.336; normality distance 0.009
```

With independent readings the averages spread exactly as σ/√n predicts and the naive interval covers the mean about 95% of the time. With ρ = 0.5 the spread is about 1.7 times larger and the naive interval covers only about 73% of the time. With ρ = 0.9 the spread is about 4.3 times larger, the effective sample size is about 53, and the naive interval covers the true mean only about 34% of the time. The averages are still close to normal in every case; what fails is the assumed variance. Correlated data need the effective sample size, not the raw count.

::: challenge Effective sample size [easy]
Write `n_effective(n, rho)` returning n(1 − ρ)/(1 + ρ), and `corrected_margin(sigma, n, rho)` returning the 95% margin of error 1.96·σ/√n_eff for the average of n readings from an AR(1) process with correlation ρ.
```python starter
def n_effective(n, rho):
    return n
def corrected_margin(sigma, n, rho):
    return 1.96 * sigma / math.sqrt(n)
```
```python solution
def n_effective(n, rho):
    return n * (1 - rho) / (1 + rho)
def corrected_margin(sigma, n, rho):
    return 1.96 * sigma / math.sqrt(n_effective(n, rho))
```
```python test
assert abs(n_effective(1000, 0.9) - 1000 / 19) < 1e-9, "rho 0.9: about 53."
assert n_effective(500, 0.0) == 500, "Independent data."
assert abs(corrected_margin(2.0, 1000, 0.5) - 1.96 * 2 / math.sqrt(1000 / 3)) < 1e-12, "rho 0.5 triples the variance."
"SUCCESS: You corrected for correlation."
```
Hint: n_eff shrinks the sample by the factor (1 − ρ)/(1 + ρ); the margin uses n_eff in place of n.
:::

## Reference: the central limit theorem

- (Sₙ − nμ)/(σ√n) → N(0, 1) for independent values with finite variance; X̄ₙ ≈ N(μ, σ²/n).
- Error ≤ C E|X − μ|³/(σ³√n) (Berry–Esseen); skewness of the mean γ/√n; skewed data need far more than 30.
- Binomial ≈ normal with continuity correction (k ± ½); poll margin ≈ 1.96√(p(1 − p)/n), independent of population size.
- Products of many positive factors are approximately lognormal; the geometric mean is the typical value.
- Correlated data: Var(X̄) ≈ (σ²/n)(1 + ρ)/(1 − ρ) for AR(1); n_eff = n(1 − ρ)/(1 + ρ).

As a transfer task, a factory packs boxes of 48 biscuits; individual biscuit weights have mean 12.5 g and standard deviation 0.8 g, and are slightly skewed. Use the central limit theorem to find the probability that a box weighs less than the 595 g printed on it, and the mean biscuit weight needed to bring that below 1 in 1,000. Then simulate with a skewed distribution of your choice (with the same mean and standard deviation) and check whether the approximation holds in the far tail. The next lesson uses random sampling to compute things: Monte Carlo methods.
