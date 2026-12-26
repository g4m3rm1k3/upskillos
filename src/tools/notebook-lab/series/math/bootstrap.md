# The bootstrap

Every standard error so far has come from a formula: σ/√n for a mean, √(p(1 − p)/n) for a proportion, and the regression formulas for slopes. Formulas like these exist only for simple statistics under assumptions about the population. What is the standard error of a median, a trimmed mean, a ratio of two means, a correlation, or the 90th percentile of incomes? For many statistics nobody has a formula, and the ones that exist often assume normality.

The **bootstrap**, introduced by Bradley Efron in 1979, answers all these questions with one idea. The sampling distribution of a statistic describes how it would vary over repeated samples from the population. We cannot draw more samples from the population, but the sample itself is our best picture of the population. So we draw repeated samples *from the sample*, with replacement and of the same size, compute the statistic on each, and use the spread of those values in place of the unknown sampling distribution.

This lesson builds the bootstrap from that **plug-in principle**, checks it against a known formula, uses it where no formula exists, compares ways of turning resamples into confidence intervals, shows where it fails, and adapts it to regression and to dependent data. Prerequisites: [sampling distributions](#/notebook-lab?lesson=math-sampling-distributions), [confidence intervals](#/notebook-lab?lesson=math-confidence-intervals) and [Monte Carlo methods](#/notebook-lab?lesson=math-monte-carlo). Run the demos in order: the first one imports the libraries the rest use.

## 1. Resampling the sample

Draw B bootstrap samples, each of n values chosen with replacement from the original n. Some values appear twice or more and others not at all: on average a bootstrap sample contains about 63.2% of the distinct original values, since each value is missed with probability (1 − 1/n)ⁿ ≈ e⁻¹. Compute the statistic on each resample. The standard deviation of the B values is the **bootstrap standard error**.

For the mean we can check the answer: the bootstrap standard error should be close to s/√n (precisely, it targets the plug-in version with divisor n rather than n − 1). The demo uses 50 delivery times from a skewed distribution.

::: math
\[ x^{*b} = (x_{i_1}, \dots, x_{i_n}),\ i_j \sim \text{Uniform}\{1..n\}; \qquad \widehat{\mathrm{SE}}_{\text{boot}} = \operatorname{sd}\big(\hat\theta(x^{*1}), \dots, \hat\theta(x^{*B})\big) \]
In code: draw 50 skewed delivery times, take B = 5,000 bootstrap resamples, compare the bootstrap SE of the mean with s/√n, and count the distinct original values per resample.
:::

Predict before running: what fraction of the 50 original values will a typical bootstrap resample contain at least once?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(194)
times = rng.gamma(2.0, 15.0, 50).round(1)
B = 5000
idx = rng.integers(0, 50, size=(B, 50))
boot_means = times[idx].mean(axis=1)
distinct = np.array([len(np.unique(row)) for row in idx])
print(f"sample mean {times.mean():.2f}, s/sqrt(n) = {times.std(ddof=1) / math.sqrt(50):.3f}, plug-in s_n/sqrt(n) = {times.std() / math.sqrt(50):.3f}")
print(f"bootstrap SE of the mean from {B} resamples: {boot_means.std(ddof=1):.3f}")
print(f"distinct original values per resample: mean {distinct.mean():.2f} of 50 ({distinct.mean() / 50:.3f}); theory 1 - (1 - 1/50)^50 = {1 - (1 - 1 / 50) ** 50:.3f}")
plt.hist(boot_means, bins=50)
plt.axvline(times.mean(), color="k")
plt.xlabel("mean of a bootstrap resample (minutes)")
plt.show()
```

```output
sample mean 30.40, s/sqrt(n) = 3.140, plug-in s_n/sqrt(n) = 3.108
bootstrap SE of the mean from 5000 resamples: 3.118
distinct original values per resample: mean 31.80 of 50 (0.636); theory 1 - (1 - 1/50)^50 = 0.636
```

The bootstrap standard error of the mean is about 3.1 minutes, close to both s/√n and the plug-in version, so with nothing but resampling it reproduces the textbook formula. Each resample contains about 32 of the 50 distinct values on average, a fraction of 0.636, matching the theory value 1 − (1 − 1/50)⁵⁰ = 0.636. The histogram of resampled means is centred on the sample mean and slightly right-skewed, which reflects the skew of the data that the normal formula ignores.

## 2. Statistics without formulas

The bootstrap's real value is for statistics whose standard errors have no simple formula. The median, the 90th percentile, a trimmed mean, the ratio of two means and the correlation coefficient are all handled by the same code: resample, recompute, take the standard deviation. To see whether the bootstrap gets the right answer, we can compare it with the true sampling standard deviation obtained by drawing many fresh samples from the population, which we can do here because we chose the population.

::: math
\[ \text{true SE} = \operatorname{sd}\big(\hat\theta(\text{fresh samples from the population})\big) \quad \text{vs} \quad \widehat{\mathrm{SE}}_{\text{boot}} = \operatorname{sd}\big(\hat\theta(\text{resamples of one sample})\big) \]
In code: for the median, 90th percentile, 10% trimmed mean and the coefficient of variation (sd/mean) of the delivery times, compute the bootstrap SE from the one sample and the true SE from 5,000 fresh samples from Gamma(2, 15).
:::

Predict before running: will the bootstrap SE of the 90th percentile be as accurate as its SE of the median?

```python type
stats_fns = {
    "median": lambda a: np.median(a, axis=-1),
    "90th percentile": lambda a: np.percentile(a, 90, axis=-1),
    "10% trimmed mean": lambda a: stats.trim_mean(a, 0.1, axis=-1),
    "coef. of variation": lambda a: a.std(axis=-1, ddof=1) / a.mean(axis=-1),
}
resamples = times[idx]
fresh = rng.gamma(2.0, 15.0, size=(5000, 50))
rows = []
for name, fn in stats_fns.items():
    rows.append({"statistic": name, "estimate": float(fn(times)), "bootstrap SE": fn(resamples).std(ddof=1), "true SE": fn(fresh).std(ddof=1)})
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

```output
         statistic  estimate  bootstrap SE  true SE
            median    22.050         2.980    3.289
   90th percentile    61.340        10.221    7.566
  10% trimmed mean    27.202         3.411    2.866
coef. of variation     0.730         0.057    0.083
```

For each statistic the bootstrap standard error from a single sample of 50 has the right order of magnitude, within about a third of the true standard error from 5,000 fresh samples, without any formula. The agreement is not perfect: the median's is 10% low, the 90th percentile's about 35% high and the coefficient of variation's about 30% low. The bootstrap is only as good as the sample's picture of the population, and one sample of 50 over- or under-represents parts of the distribution. Statistics that depend on the tail, like the 90th percentile, rest on only a handful of large values, so their bootstrap SE is less reliable than the median's. The median's bootstrap distribution is also lumpy, since a resampled median can only take values near the middle order statistics.

::: challenge Bootstrap standard error [easy]
Write `boot_se(x, stat, B, seed)` that draws B resamples of `x` with replacement using `np.random.default_rng(seed)`, applies `stat` (a function of a 1-D array) to each, and returns the standard deviation of the results with `ddof=1`.
```python starter
def boot_se(x, stat, B, seed):
    x = np.asarray(x, float)
    return np.std(x, ddof=1) / math.sqrt(len(x))
```
```python solution
def boot_se(x, stat, B, seed):
    x = np.asarray(x, float)
    r = np.random.default_rng(seed)
    vals = [stat(x[r.integers(0, len(x), len(x))]) for _ in range(B)]
    return float(np.std(vals, ddof=1))
```
```python test
_x = np.random.default_rng(7).exponential(1.0, 200)
_se_mean = boot_se(_x, np.mean, 2000, 1)
assert abs(_se_mean - _x.std() / math.sqrt(200)) < 0.01, "For the mean it is close to the plug-in formula."
_z = np.random.default_rng(8).normal(0, 1, 400)
_ratio = boot_se(_z, np.median, 2000, 1) / boot_se(_z, np.mean, 2000, 1)
assert 1.1 < _ratio < 1.45, "For normal data the median's SE is about 1.25 times the mean's."
assert boot_se([5.0] * 10, np.median, 100, 3) == 0.0, "A constant sample has no variability."
"SUCCESS: You computed a bootstrap standard error."
```
Hint: In a loop, draw n indices with `r.integers(0, n, n)`, apply `stat` to `x` at those indices, and take the sample sd of the B results.
:::

## 3. Bootstrap confidence intervals

The simplest bootstrap interval is the **percentile interval**: the 2.5th and 97.5th percentiles of the bootstrap values. Another is the **normal interval**, estimate ± 1.96 bootstrap SEs, which ignores skew. A refinement, the **BCa** (bias-corrected and accelerated) interval, shifts the percentiles to correct for bias and for a standard error that changes with the parameter; `scipy.stats.bootstrap` computes it.

The only real test of an interval is its **coverage**: in repeated samples, how often it contains the true value. The demo estimates the coverage of nominal 95% intervals for the mean of a strongly skewed lognormal population with n = 25, where the sampling distribution of the mean is itself skewed.

::: math
\[ \text{percentile: } [\hat\theta^*_{(0.025)}, \hat\theta^*_{(0.975)}]; \qquad \text{normal: } \hat\theta \pm 1.96\,\widehat{\mathrm{SE}}_{\text{boot}}; \qquad \text{BCa: percentiles at adjusted levels } \alpha_1, \alpha_2 \]
In code: for 1,000 samples of size 25 from a lognormal with σ = 1, build percentile, normal, BCa and t intervals for the mean (BCa from scipy.stats.bootstrap with 2,000 resamples) and record how often each covers the true mean e^0.5.
:::

Predict before running: will any of these methods reach the nominal 95% coverage for such a skewed population with n = 25?

```python type
true_mean = math.exp(0.5)
cover = {"t interval": 0, "normal bootstrap": 0, "percentile": 0, "BCa": 0}
widths = {k: [] for k in cover}
n_sims = 1000
for i in range(n_sims):
    x = rng.lognormal(0, 1, 25)
    bm = x[rng.integers(0, 25, size=(2000, 25))].mean(axis=1)
    se_b = bm.std(ddof=1)
    tq = stats.t.ppf(0.975, 24) * x.std(ddof=1) / 5
    bca = stats.bootstrap((x,), np.mean, n_resamples=2000, method="BCa", random_state=rng).confidence_interval
    ints = {
        "t interval": (x.mean() - tq, x.mean() + tq),
        "normal bootstrap": (x.mean() - 1.96 * se_b, x.mean() + 1.96 * se_b),
        "percentile": tuple(np.percentile(bm, [2.5, 97.5])),
        "BCa": (bca.low, bca.high),
    }
    for k, (lo, hi) in ints.items():
        cover[k] += lo <= true_mean <= hi
        widths[k].append(hi - lo)
for k in cover:
    print(f"{k:16s}: coverage {cover[k] / n_sims:.3f}, mean width {np.mean(widths[k]):.3f}")
```

```output
t interval      : coverage 0.872, mean width 1.537
normal bootstrap: coverage 0.857, mean width 1.430
percentile      : coverage 0.867, mean width 1.400
BCa             : coverage 0.886, mean width 1.593
```

None of the intervals reaches 95% for this skewed population: all fall short, typically by several percentage points, because a sample of 25 from a lognormal rarely contains the rare large values that pull the true mean up, so the sample understates both the mean and its spread. BCa usually does best, because it shifts the interval towards the long right tail, which is where the true mean tends to lie when the sample mean is too small. The lesson is that the bootstrap is not magic: it inherits the limitations of the sample, and with small samples from heavy-tailed populations every method undercovers.

## 4. When the bootstrap fails

The bootstrap works when the statistic is a smooth function of the data that depends on the whole distribution. It fails for statistics that depend on extremes. The sample maximum of a Uniform(0, θ) sample estimates θ, but every bootstrap resample's maximum is at most the sample maximum, and it equals the sample maximum with probability 1 − (1 − 1/n)ⁿ ≈ 0.632. The bootstrap distribution therefore piles 63% of its mass on a single value, nothing like the true continuous sampling distribution of the maximum, and percentile intervals for θ never contain any value above the sample maximum, which is always below θ.

The demo shows the failure and the coverage of a percentile interval that cannot work, alongside the exact interval from the known distribution of the maximum: P(max ≤ t) = (t/θ)ⁿ, which gives the interval [max, max / 0.05^(1/n)].

::: math
\[ P\big(\max x^* = \max x\big) = 1 - (1 - 1/n)^n \to 1 - e^{-1} \approx 0.632; \qquad \text{exact 95\% interval: } \big[\max x,\ \max x \cdot 0.05^{-1/n}\big] \]
In code: for samples of 40 from Uniform(0, 10), record how often the bootstrap maximum equals the sample maximum, and compare the coverage of the percentile interval for θ with the exact interval over 2,000 samples.
:::

Predict before running: what is the coverage of the bootstrap percentile interval for θ?

```python type
theta = 10.0
x = rng.uniform(0, theta, 40)
bmax = x[rng.integers(0, 40, size=(5000, 40))].max(axis=1)
print(f"one sample: max {x.max():.3f}; fraction of bootstrap maxima equal to it: {np.mean(bmax == x.max()):.3f} (theory {1 - (1 - 1 / 40) ** 40:.3f})")
pc, ex = 0, 0
for _ in range(2000):
    x = rng.uniform(0, theta, 40)
    bmax = x[rng.integers(0, 40, size=(1000, 40))].max(axis=1)
    lo, hi = np.percentile(bmax, [2.5, 97.5])
    pc += lo <= theta <= hi
    ex += x.max() <= theta <= x.max() * 0.05 ** (-1 / 40)
print(f"coverage of bootstrap percentile interval: {pc / 2000:.3f}; exact interval: {ex / 2000:.3f}")
```

```output
one sample: max 9.747; fraction of bootstrap maxima equal to it: 0.648 (theory 0.637)
coverage of bootstrap percentile interval: 0.000; exact interval: 0.952
```

About 65% of the bootstrap maxima equal the sample maximum, close to the predicted 64%, so the bootstrap distribution is a spike plus a tail running downwards, the opposite direction from where θ lies. The percentile interval never extends above the sample maximum, which is always below θ, so its coverage is exactly zero. The exact interval, built from the known distribution of the maximum, covers about 95% of the time. Extremes, boundaries of the parameter space, and very heavy tails (where the variance does not exist) are the classic places where the plain bootstrap breaks down.

::: challenge Percentile interval [medium]
Write `percentile_ci(x, stat, B, seed, level=0.95)` returning a tuple `(low, high)`: the lower and upper percentiles of B bootstrap values of `stat`, at (1 − level)/2 and (1 + level)/2, using `np.random.default_rng(seed)` and `np.percentile`.
```python starter
def percentile_ci(x, stat, B, seed, level=0.95):
    x = np.asarray(x, float)
    s = stat(x)
    return (s - 1.96 * x.std(ddof=1) / math.sqrt(len(x)), s + 1.96 * x.std(ddof=1) / math.sqrt(len(x)))
```
```python solution
def percentile_ci(x, stat, B, seed, level=0.95):
    x = np.asarray(x, float)
    r = np.random.default_rng(seed)
    vals = np.array([stat(x[r.integers(0, len(x), len(x))]) for _ in range(B)])
    a = (1 - level) / 2
    lo, hi = np.percentile(vals, [100 * a, 100 * (1 - a)])
    return (float(lo), float(hi))
```
```python test
_x = np.random.default_rng(11).exponential(2.0, 100)
_lo, _hi = percentile_ci(_x, np.median, 3000, 2)
assert _lo < np.median(_x) < _hi and _hi - _lo < 1.5, "Brackets the sample median."
_u = np.random.default_rng(5).uniform(0, 1, 30)
_lo2, _hi2 = percentile_ci(_u, np.max, 2000, 4)
assert abs(_hi2 - _u.max()) < 1e-12, "For the maximum, the upper end is the sample maximum itself."
_lo3, _hi3 = percentile_ci(_x, np.mean, 3000, 2, level=0.5)
assert _hi3 - _lo3 < 0.6 * (_hi - _lo) + 0.5, "A 50% interval is narrower."
"SUCCESS: You built a bootstrap percentile interval."
```
Hint: Compute B resampled statistics, then take `np.percentile` at 100·(1 − level)/2 and 100·(1 + level)/2.
:::

## 5. Regression and dependent data

What gets resampled must match how the data were generated. For regression there are two schemes. **Pairs (case) resampling** draws whole (x, y) rows; it makes no assumption that the error variance is constant, so it remains valid under [heteroscedasticity](#/notebook-lab?lesson=math-residuals). **Residual resampling** keeps the x values, fits the model, and adds resampled residuals to the fitted values; it assumes the errors are exchangeable, so it inherits the classical formula's flaw when the spread varies with x.

For time series, resampling individual observations destroys the dependence between neighbours, and like the classical formula it understates the uncertainty of a mean of positively autocorrelated data. The **moving block bootstrap** resamples blocks of consecutive values, preserving short-range dependence within each block.

::: math
\[ \text{pairs: } (x_i, y_i)^* \text{ drawn together}; \qquad \text{residual: } y_i^* = \hat y_i + e^*_i; \qquad \text{block: concatenate random blocks } (x_t, \dots, x_{t+\ell-1}) \]
In code: (a) for 100 heteroscedastic regression datasets, average the slope SE from the classical formula, residual resampling (300 resamples) and pairs resampling, and compare with the true sampling SD; (b) for an AR(1) series with ρ = 0.7, compare the SE of the mean from the i.i.d. bootstrap and the block bootstrap (block length 20) with the true SD over fresh series.
:::

Predict before running: which regression bootstrap will match the true slope SE when the noise grows with x?

```python type
def slope(x, y):
    xc = x - x.mean()
    return xc @ (y - y.mean()) / (xc @ xc)
n = 100
xr = np.linspace(1, 10, n)
def gen_y():
    return 2 + 0.5 * xr + rng.normal(0, 0.15 * xr ** 2, n)
classical, resid_se, pair_se = [], [], []
for _ in range(100):
    yr = gen_y()
    b1 = slope(xr, yr)
    fit = yr.mean() + b1 * (xr - xr.mean())
    res = yr - fit
    classical.append(math.sqrt(res @ res / (n - 2) / ((xr - xr.mean()) @ (xr - xr.mean()))))
    resid_se.append(np.std([slope(xr, fit + res[rng.integers(0, n, n)]) for _ in range(300)]))
    ks = rng.integers(0, n, size=(300, n))
    pair_se.append(np.std([slope(xr[k], yr[k]) for k in ks]))
true_sd = np.std([slope(xr, gen_y()) for _ in range(3000)])
print(f"slope SE averaged over 100 datasets: classical {np.mean(classical):.3f}, residual bootstrap {np.mean(resid_se):.3f}, pairs bootstrap {np.mean(pair_se):.3f}; true {true_sd:.3f}")

def ar1(m, rho=0.7):
    e = rng.normal(0, 1, m)
    out = np.empty(m)
    out[0] = e[0] / math.sqrt(1 - rho ** 2)
    for t in range(1, m):
        out[t] = rho * out[t - 1] + e[t]
    return out
series = ar1(400)
iid_se = np.std([series[rng.integers(0, 400, 400)].mean() for _ in range(2000)])
L = 20
starts_max = 400 - L + 1
block_means = []
for _ in range(2000):
    starts = rng.integers(0, starts_max, 400 // L)
    block_means.append(np.concatenate([series[s:s + L] for s in starts]).mean())
true_se = np.std([ar1(400).mean() for _ in range(2000)])
print(f"SE of the mean of an AR(1) series: iid bootstrap {iid_se:.3f}, block bootstrap {np.std(block_means):.3f}, true {true_se:.3f}")
```

```output
slope SE averaged over 100 datasets: classical 0.268, residual bootstrap 0.265, pairs bootstrap 0.321; true 0.333
SE of the mean of an AR(1) series: iid bootstrap 0.079, block bootstrap 0.178, true 0.162
```

For the heteroscedastic regression, the classical formula and the residual bootstrap give almost the same slope standard error on average, about 0.27, and both are too small compared with the true sampling SD of 0.33: residual resampling scatters the large residuals from high x evenly across all x values, which is exactly the constant-variance assumption. Pairs resampling keeps each residual with its x, and its SE averages 0.32, close to the truth. (In any single dataset it can be well off, since it rests on the few large residuals at high x; averaging over datasets shows what it targets.) For the autocorrelated series, the i.i.d. bootstrap treats 400 dependent values as 400 independent ones and understates the SE by more than half; the block bootstrap, by keeping runs of 20 neighbours together, comes close to the true value of about 0.16. Block length is a tuning choice: blocks must be long compared with the range of the dependence, yet there must be enough of them to resample.

## Reference: the bootstrap

- Plug-in principle: resample the sample with replacement (size n), recompute the statistic, use the spread of the B values. About 63.2% of original values appear in each resample.
- Bootstrap SE works for medians, percentiles, trimmed means, ratios, correlations: no formula needed.
- Intervals: percentile, normal (± 1.96 SE), BCa (adjusted percentiles, usually best). Check coverage; small skewed samples undercover with every method.
- Failures: extremes (sample maximum), parameter boundaries, infinite-variance data.
- Regression: pairs resampling is robust to heteroscedasticity; residual resampling assumes constant variance. Time series: moving block bootstrap.

As a transfer task, take a sample of 30 house prices (simulate them from a lognormal) and a second sample of 40 from a different area. Use the bootstrap to give a 95% BCa interval for the ratio of the two medians, and a bootstrap test of whether the medians differ (resample from the pooled data to mimic the null hypothesis). Check the coverage of your interval by simulation. The next lesson treats parameters themselves as uncertain and updates beliefs with data: Bayesian statistics.
