# Confidence intervals

An estimate on its own, "the average is 38.4", says nothing about how far from the truth it might be. A **confidence interval** adds that information: "the average is between 36.0 and 40.8, with 95% confidence". The interval is built from the sample by a recipe with a guarantee: if the recipe were applied to many independent samples, 95% of the intervals it produced would contain the true value. The confidence is a property of the method, not of any single interval, and that distinction is the source of most misunderstandings about intervals.

[Sampling distributions](#/notebook-lab?lesson=math-sampling-distributions) gave the standard error and the t multiplier. This lesson turns them into intervals and tests the recipes by simulation. It shows what 95% coverage means in practice, compares the textbook interval for a proportion with the **Wilson interval** and finds where the textbook one fails, builds intervals for differences between groups and shows how **paired** designs sharpen them, constructs an interval for a median that assumes nothing about the distribution, and plans sample sizes to reach a desired precision.

Prerequisites: [sampling distributions and standard error](#/notebook-lab?lesson=math-sampling-distributions) and [the normal distribution](#/notebook-lab?lesson=math-the-normal-distribution). Run the demos in order: the first one imports the libraries the rest use.

## 1. What 95% confidence means

For a mean, the standard 95% interval is x̄ ± t·s/√n, with t the 97.5th percentile of the t distribution with n − 1 degrees of freedom. Before the data are collected, the chance that the interval will contain the true mean μ is 95%. After the data are in, the interval is fixed, and it either contains μ or it does not; we just do not know which. Saying "there is a 95% probability that μ lies in this particular interval" is, strictly, a different (Bayesian) statement, which needs a prior.

The demo draws 100 samples, builds 100 intervals and counts how many miss. Expect about 5, though the actual number varies: the number of misses in 100 intervals is binomial with mean 5 and standard deviation about 2.2. It also shows that intervals from different samples have different widths, because each estimates σ from its own data.

::: math
\[ \bar x \pm t_{n-1,\,0.975}\,\frac{s}{\sqrt n}, \qquad P(\text{interval contains } \mu) = 0.95 \text{ before sampling} \]
In code: draw 100 samples of 20 from a normal population with mean 50 and standard deviation 8; build each 95% t-interval, count the misses, report the range of widths, and draw the intervals with the misses highlighted; then repeat 2,000 times to get the long-run coverage.
:::

Predict before running: among the 100 intervals, how many will miss the true mean of 50?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(61)
mu, sigma, n = 50.0, 8.0, 20
t_mult = stats.t.ppf(0.975, n - 1)
def t_interval(x):
    m, se = x.mean(), x.std(ddof=1) / math.sqrt(len(x))
    return m - t_mult * se, m + t_mult * se
ints = np.array([t_interval(rng.normal(mu, sigma, n)) for _ in range(100)])
miss = (ints[:, 0] > mu) | (ints[:, 1] < mu)
widths = ints[:, 1] - ints[:, 0]
print(f"misses: {miss.sum()} of 100; widths range {widths.min():.2f} to {widths.max():.2f}")
long_run = np.array([t_interval(rng.normal(mu, sigma, n)) for _ in range(2000)])
print(f"long-run coverage over 2,000 intervals: {np.mean((long_run[:, 0] <= mu) & (long_run[:, 1] >= mu)):.3f}")
for i, (lo, hi) in enumerate(ints):
    plt.plot([lo, hi], [i, i], color="red" if miss[i] else "steelblue")
plt.axvline(mu, color="black"); plt.xlabel("value"); plt.ylabel("sample"); plt.show()
```

```output
misses: 3 of 100; widths range 4.95 to 10.69
long-run coverage over 2,000 intervals: 0.949
```

In this run 3 of the 100 intervals miss the true mean, within the usual range of 5 ± 2. The widths vary by a factor of about two, from about 5 to about 10, because each interval uses its own sample's standard deviation. Over 2,000 intervals the coverage is about 95%, as promised. Nothing marks which of the intervals are the misses: from inside one study, a missing interval looks like any other.

## 2. Intervals for a proportion: Wald versus Wilson

The textbook interval for a proportion, the **Wald interval** p̂ ± 1.96√(p̂(1 − p̂)/n), is simple but unreliable. When p is near 0 or 1, or n is small, its coverage can fall far below 95%, and with zero successes it collapses to the single point [0, 0], claiming certainty from no information. The **Wilson interval**, obtained by solving |p̂ − p| ≤ 1.96√(p(1 − p)/n) for p instead of plugging in p̂, behaves much better and is the recommended default.

With zero successes in n trials, the Wilson interval still gives a sensible upper limit, and a handy approximation is the **rule of three**: the 95% upper limit for p is about 3/n. If none of 300 patients had a side effect, the rate could still be as high as about 1%.

::: math
\[ \text{Wald: } \hat p \pm z\sqrt{\frac{\hat p(1 - \hat p)}n}; \qquad \text{Wilson: } \frac{\hat p + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat p(1 - \hat p)}n + \frac{z^2}{4n^2}}}{1 + \frac{z^2}n} \]
In code: compute the actual coverage of the Wald and Wilson intervals exactly, by summing binomial probabilities over all possible outcomes, for n = 20 and n = 100 and several values of p; then compare both intervals and the rule of three for 0 successes in 300 trials.
:::

Predict before running: for n = 20 and a true proportion of 5%, what is the Wald interval's actual coverage?

```python type
z = 1.959964
def wald(k, n):
    p = k / n
    h = z * math.sqrt(p * (1 - p) / n)
    return p - h, p + h
def wilson(k, n):
    p = k / n
    centre = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return centre - half, centre + half
def coverage(method, n, p):
    return sum(stats.binom.pmf(k, n, p) for k in range(n + 1) if method(k, n)[0] <= p <= method(k, n)[1])
print("   n     p    Wald coverage  Wilson coverage")
for n_ in (20, 100):
    for p in (0.05, 0.2, 0.5):
        print(f"{n_:4d}  {p:4.2f}      {coverage(wald, n_, p):.3f}          {coverage(wilson, n_, p):.3f}")
print(f"0 successes in 300: Wald {wald(0, 300)}, Wilson ({wilson(0, 300)[0]:.4f}, {wilson(0, 300)[1]:.4f}), rule of three upper limit {3 / 300:.4f}")
```

```output
   n     p    Wald coverage  Wilson coverage
  20  0.05      0.639          0.925
  20  0.20      0.921          0.956
  20  0.50      0.959          0.959
 100  0.05      0.877          0.966
 100  0.20      0.933          0.941
 100  0.50      0.943          0.943
0 successes in 300: Wald (0.0, 0.0), Wilson (0.0000, 0.0126), rule of three upper limit 0.0100
```

For p = 0.5 both intervals are close to 95%. For n = 20 and p = 0.05 the Wald interval covers the truth only about 64% of the time, because outcomes with zero successes give the useless interval [0, 0]; the Wilson interval covers about 93%, much closer to its promise. Even with n = 100 and p = 0.05 the Wald interval falls short at about 88%, while Wilson gives about 97%. With no successes in 300 trials, Wald claims the rate is exactly zero, Wilson gives an upper limit of about 1.3%, and the rule of three about 1%.

::: challenge The Wilson interval [easy]
Write `wilson_interval(k, n, z=1.959964)` returning the Wilson interval (low, high) for k successes in n trials.
```python starter
def wilson_interval(k, n, z=1.959964):
    p = k / n
    h = z * math.sqrt(p * (1 - p) / n)
    return p - h, p + h
```
```python solution
def wilson_interval(k, n, z=1.959964):
    p = k / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    return centre - half, centre + half
```
```python test
_lo, _hi = wilson_interval(0, 300)
assert _lo < 1e-12 and abs(_hi - 0.01264) < 1e-4, "Zero successes still gives an upper limit."
_lo, _hi = wilson_interval(50, 100)
assert abs(_lo - 0.4038) < 1e-3 and abs(_hi - 0.5962) < 1e-3, "Half of 100."
assert all(-1e-12 <= v <= 1 + 1e-12 for v in wilson_interval(20, 20)) and wilson_interval(20, 20)[0] < 0.9, "Stays inside [0, 1], with a real lower limit."
"SUCCESS: You computed a Wilson interval."
```
Hint: Shift the centre to (p̂ + z²/2n)/(1 + z²/n), and use a half-width of z√(p̂(1 − p̂)/n + z²/4n²)/(1 + z²/n).
:::

## 3. Differences between groups, and paired designs

To compare two independent groups, build an interval for the difference of means: (x̄₁ − x̄₂) ± t·√(s₁²/n₁ + s₂²/n₂). With unequal variances, the degrees of freedom come from the **Welch–Satterthwaite** formula, and this Welch interval is the safe default. If the interval excludes 0, the data indicate a real difference at the 95% level; its width shows how precisely the difference is known.

When the same subjects are measured twice, before and after a training course, or with two different methods, the right analysis uses the **differences** within each subject. Subjects differ a lot from each other, but each subject's two measurements are strongly correlated, so the differences vary much less than the raw values. A paired interval can be several times narrower than treating the two sets as independent, which wastes the design.

::: math
\[ \text{Welch: } (\bar x_1 - \bar x_2) \pm t_\nu \sqrt{\frac{s_1^2}{n_1} + \frac{s_2^2}{n_2}}, \quad \nu = \frac{(s_1^2/n_1 + s_2^2/n_2)^2}{\frac{(s_1^2/n_1)^2}{n_1 - 1} + \frac{(s_2^2/n_2)^2}{n_2 - 1}}; \qquad \text{paired: } \bar d \pm t_{n-1}\frac{s_d}{\sqrt n} \]
In code: simulate 25 people's typing speeds before and after a course (individual speeds vary with sd 12 words per minute; the course adds 3 on average, with individual variation of sd 2); build the Welch interval treating the groups as independent, and the paired interval from the differences.
:::

Predict before running: which interval, Welch or paired, excludes zero?

```python type
n_people = 25
skill = rng.normal(55, 12, n_people)
before = skill + rng.normal(0, 2, n_people)
after = skill + 3 + rng.normal(0, 2, n_people)
def welch_interval(x, y):
    vx, vy = x.var(ddof=1) / len(x), y.var(ddof=1) / len(y)
    nu = (vx + vy) ** 2 / (vx ** 2 / (len(x) - 1) + vy ** 2 / (len(y) - 1))
    d = y.mean() - x.mean()
    h = stats.t.ppf(0.975, nu) * math.sqrt(vx + vy)
    return d - h, d + h, nu
lo, hi, nu = welch_interval(before, after)
print(f"Welch (as if independent): difference {after.mean() - before.mean():.2f}, interval ({lo:.2f}, {hi:.2f}), df {nu:.1f}")
d = after - before
h = stats.t.ppf(0.975, n_people - 1) * d.std(ddof=1) / math.sqrt(n_people)
print(f"paired: mean difference {d.mean():.2f}, interval ({d.mean() - h:.2f}, {d.mean() + h:.2f}); sd of differences {d.std(ddof=1):.2f} vs sd of speeds {before.std(ddof=1):.2f}")
print(f"correlation of before and after: {np.corrcoef(before, after)[0, 1]:.3f}")
```

```output
Welch (as if independent): difference 2.79, interval (-4.75, 10.34), df 48.0
paired: mean difference 2.79, interval (1.41, 4.18); sd of differences 3.36 vs sd of speeds 13.29
correlation of before and after: 0.968
```

Treating the two sets of speeds as independent, the Welch interval for the improvement runs from about −4.8 to +10.3 words per minute: it includes zero, and the study would seem inconclusive. Using the pairs, the interval is roughly 1.4 to 4.2 words per minute, more than five times narrower, and clearly excludes zero. The difference comes from the correlation of about 0.97 between each person's two speeds: the differences have a standard deviation of about 3.4, against about 13 for the speeds themselves.

## 4. An interval for a median that assumes nothing

The t-interval assumes the sample mean is roughly normal. For a median there is an interval with no assumption about the distribution at all, built from the sorted data. Each observation is below the true median with probability ½, so the number of observations below the median is binomial(n, ½). Choosing ranks j and k so that this count falls between j and k − 1 with probability at least 95%, the interval from the j-th to the k-th smallest observation contains the median with at least 95% confidence, whatever the distribution.

This **order-statistic interval** is exact, needs only independent observations, and works for skewed data where the mean is a poor summary. The demo applies it to hospital stays, which are strongly skewed, and checks its coverage.

::: math
\[ P(x_{(j)} \le m \le x_{(k)}) = \sum_{i=j}^{k-1} \binom ni 2^{-n} \ge 0.95 \]
In code: find the ranks j and k for n = 40 using the binomial distribution; apply the interval to a sample of 40 lognormal hospital stays; then check its coverage over 4,000 samples, and compare with the coverage of a t-interval for the mean of the same skewed data.
:::

Predict before running: for n = 40, roughly which sorted observations form the 95% interval for the median?

```python type
def median_ranks(n, conf=0.95):
    j = int(stats.binom.ppf((1 - conf) / 2, n, 0.5))
    while stats.binom.cdf(n - j, n, 0.5) - stats.binom.cdf(j - 1, n, 0.5) < conf:
        j -= 1
    return j, n - j + 1
n_stay = 40
j, k = median_ranks(n_stay)
exact_conf = stats.binom.cdf(k - 1, n_stay, 0.5) - stats.binom.cdf(j - 1, n_stay, 0.5)
print(f"n = {n_stay}: use the {j}th and {k}th smallest values; exact confidence {exact_conf:.4f}")
true_median = math.exp(1.5)
true_mean = math.exp(1.5 + 0.9 ** 2 / 2)
stays = np.sort(rng.lognormal(1.5, 0.9, n_stay))
print(f"one sample: median interval ({stays[j - 1]:.2f}, {stays[k - 1]:.2f}) days; true median {true_median:.2f}")
cover_med = cover_mean = 0
tm = stats.t.ppf(0.975, n_stay - 1)
for _ in range(4000):
    x = np.sort(rng.lognormal(1.5, 0.9, n_stay))
    cover_med += x[j - 1] <= true_median <= x[k - 1]
    se = x.std(ddof=1) / math.sqrt(n_stay)
    cover_mean += x.mean() - tm * se <= true_mean <= x.mean() + tm * se
print(f"coverage: median interval {cover_med / 4000:.3f}; t-interval for the mean {cover_mean / 4000:.3f}")
```

```output
n = 40: use the 14th and 27th smallest values; exact confidence 0.9615
one sample: median interval (3.33, 6.93) days; true median 4.48
coverage: median interval 0.964; t-interval for the mean 0.902
```

For 40 observations the interval runs from the 14th to the 27th smallest value, with exact confidence about 96%: because the binomial is discrete, the confidence can only be chosen from a few levels, and the recipe takes the first at or above 95%. The interval covers the true median about 96% of the time. The t-interval for the mean of the same skewed data covers the true mean only about 90% of the time, short of its promised 95%, because with 40 values the skewed sample mean is not yet close to normal.

::: challenge Planning a sample size [medium]
Write `n_for_margin(sigma, margin, conf=0.95)` returning the smallest n for which the normal-approximation margin z·σ/√n is at most `margin`, and `n_for_proportion(margin, p=0.5, conf=0.95)` returning the smallest n for which z√(p(1 − p)/n) is at most `margin`. Use z = `stats.norm.ppf(1 - (1 - conf) / 2)`.
```python starter
def n_for_margin(sigma, margin, conf=0.95):
    return math.ceil(sigma / margin)
def n_for_proportion(margin, p=0.5, conf=0.95):
    return math.ceil(1 / margin)
```
```python solution
def n_for_margin(sigma, margin, conf=0.95):
    zz = stats.norm.ppf(1 - (1 - conf) / 2)
    return math.ceil((zz * sigma / margin) ** 2 - 1e-9)
def n_for_proportion(margin, p=0.5, conf=0.95):
    zz = stats.norm.ppf(1 - (1 - conf) / 2)
    return math.ceil(zz ** 2 * p * (1 - p) / margin ** 2 - 1e-9)
```
```python test
assert n_for_proportion(0.03) == 1068, "The classic poll: +/-3 points."
assert n_for_proportion(0.01) == 9604, "+/-1 point."
assert n_for_margin(8, 2) == 62, "sigma 8, margin 2."
assert n_for_margin(8, 2, conf=0.99) == 107, "99% confidence needs more."
"SUCCESS: You planned a sample size."
```
Hint: Solve z·σ/√n ≤ margin for n: n ≥ (zσ/margin)², then round up.
:::

## 5. Precision, sample size and one-sided bounds

The width of an interval falls like 1/√n, which fixes the cost of precision: halving the width needs four times as much data. Planning a study starts from the precision needed. For a mean with standard deviation σ, the sample size for a margin m at 95% is about (1.96σ/m)²; for a proportion, about 1.96²·p(1 − p)/m², largest at p = ½, which gives the familiar 1,068 for a ±3-point poll.

Some questions need only one side. A regulator cares that the contaminant level is *below* a limit; an engineer, that a component's strength is *above* a requirement. A **one-sided** 95% bound uses the 95th percentile instead of the 97.5th: x̄ + 1.645·SE instead of x̄ + 1.96·SE, which gives a tighter bound on the side that matters. The demo shows how the width shrinks with n, and computes a one-sided bound for an acceptance test.

::: math
\[ n \approx \Big(\frac{z\sigma}{m}\Big)^2, \qquad \text{one-sided upper bound: } \bar x + t_{n-1,\,0.95}\,\frac{s}{\sqrt n} \]
In code: tabulate the expected width of a 95% interval for a mean with σ = 8 for n from 10 to 1,000; then, for 12 measurements of a contaminant with a legal limit of 5.0 ppm, compute the one-sided 95% upper bound and the two-sided interval, and decide whether the batch passes.
:::

Predict before running: the 12 measurements average about 4.6 ppm. Does the one-sided bound show the batch is safely below 5.0?

```python type
for n_ in (10, 40, 160, 640):
    w = 2 * stats.t.ppf(0.975, n_ - 1) * 8 / math.sqrt(n_)
    print(f"n = {n_:4d}: expected interval width about {w:.2f}")
ppm = np.array([4.5, 4.9, 4.3, 4.7, 4.4, 4.8, 4.6, 4.2, 4.9, 4.5, 4.7, 4.6])
m_, se_ = ppm.mean(), ppm.std(ddof=1) / math.sqrt(len(ppm))
upper_one = m_ + stats.t.ppf(0.95, len(ppm) - 1) * se_
two = (m_ - stats.t.ppf(0.975, len(ppm) - 1) * se_, m_ + stats.t.ppf(0.975, len(ppm) - 1) * se_)
print(f"contaminant: mean {m_:.3f} ppm, SE {se_:.3f}; one-sided 95% upper bound {upper_one:.3f}; two-sided 95% interval ({two[0]:.3f}, {two[1]:.3f})")
print("batch passes (upper bound below 5.0):", upper_one < 5.0)
```

```output
n =   10: expected interval width about 11.45
n =   40: expected interval width about 5.12
n =  160: expected interval width about 2.50
n =  640: expected interval width about 1.24
contaminant: mean 4.592 ppm, SE 0.065; one-sided 95% upper bound 4.708; two-sided 95% interval (4.450, 4.734)
batch passes (upper bound below 5.0): True
```

Each fourfold increase in n roughly halves the expected width: about 11.4 for 10 observations, 5.1 for 40, 2.5 for 160 and 1.24 for 640. The first step more than halves it, because the t multiplier for 9 degrees of freedom, 2.26, is well above 1.96. For the contaminant, the 12 measurements average about 4.59 ppm with a standard error of about 0.065; the one-sided 95% upper bound is about 4.71 ppm, comfortably below the 5.0 limit, so the batch passes. The two-sided interval's upper end, about 4.73, would also pass, but the one-sided bound is the one that answers the regulator's question.

## Reference: confidence intervals

- A 95% interval comes from a method that covers the truth in 95% of repeated samples; any one interval either covers or not.
- Mean: x̄ ± t_{n−1} s/√n. Proportion: use Wilson, not Wald; zero successes: upper limit ≈ 3/n.
- Difference of means: Welch interval; paired data: interval from the within-subject differences, often far narrower.
- Median: order-statistic interval from binomial(n, ½) ranks, valid for any distribution.
- Width ∝ 1/√n; n ≈ (zσ/m)²; one-sided bounds use z = 1.645 (or the t equivalent).

As a transfer task, an online shop tests a new checkout page on 2,400 visitors, of whom 168 buy, against 2,400 on the old page, of whom 132 buy. Build Wilson intervals for each conversion rate and an interval for the difference (using the standard error of a difference of proportions), and decide whether the new page is better. Then find the number of visitors per page needed to estimate the difference to within ±0.5 percentage points. The next lesson asks the question an interval answers indirectly: hypothesis tests.
