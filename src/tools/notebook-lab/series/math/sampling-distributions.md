# Sampling distributions and standard error

A survey of 1,000 households finds an average income of £38,400. Another survey, run the same week by a different team, finds £37,100. Neither is wrong: each is the average of a different random sample, and averages of random samples vary. A statistic computed from a sample is itself a random quantity, and its distribution over all the samples that could have been drawn is its **sampling distribution**. The standard deviation of that distribution, the **standard error**, measures how far a statistic typically lands from the quantity it estimates. Every margin of error, confidence interval and significance test is built on it.

This lesson makes the sampling distribution concrete by repeatedly sampling from a known population. It derives the standard error of a mean, including the correction for sampling a large fraction of a finite population, and shows how to estimate it from a single sample. It compares the standard errors of the mean and the median, works out standard errors for proportions and differences, introduces **Student's t distribution** for small samples, and ends with the error that no standard error can measure: bias.

Prerequisites: [the central limit theorem](#/notebook-lab?lesson=math-central-limit-theorem), [descriptive statistics](#/notebook-lab?lesson=math-descriptive-statistics) and [variance and standard deviation](#/notebook-lab?lesson=math-variance). Run the demos in order: the first one imports the libraries the rest use.

## 1. The sampling distribution of the mean

Take a population of N = 50,000 households with incomes whose mean is μ and standard deviation σ. Draw a random sample of n households without replacement and compute the sample mean x̄. Repeat many times, and the sample means form the sampling distribution of x̄. Its centre is μ, so x̄ is **unbiased**. Its spread, the standard error, is σ/√n for sampling with replacement, multiplied by the **finite population correction** √((N − n)/(N − 1)) when sampling without replacement. The correction matters only when the sample is a sizeable fraction of the population: sampling everyone leaves no error at all.

By the central limit theorem the sampling distribution is close to normal even though incomes are skewed, provided n is not too small. The demo draws 5,000 samples at each of three sizes from a skewed population.

::: math
\[ E[\bar x] = \mu, \qquad \operatorname{SE}(\bar x) = \frac{\sigma}{\sqrt n}\sqrt{\frac{N - n}{N - 1}} \]
In code: create a population of 50,000 lognormal incomes; for n = 25, 400 and 25,000, draw 5,000 samples without replacement, and compare the mean and standard deviation of the sample means with μ and with the standard error formula, with and without the correction.
:::

Predict before running: when the sample is half the population (n = 25,000), how much smaller is the standard error than σ/√n?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(59)
N = 50_000
population = rng.lognormal(math.log(32_000), 0.6, N)
mu, sigma = population.mean(), population.std()
print(f"population: mean £{mu:,.0f}, sd £{sigma:,.0f}, skewness {stats.skew(population):.2f}")
for n in (25, 400, 25_000):
    means = np.array([population[rng.choice(N, n, replace=False)].mean() for _ in range(5000 if n < 25_000 else 400)])
    plain = sigma / math.sqrt(n)
    fpc = plain * math.sqrt((N - n) / (N - 1))
    print(f"n = {n:6,}: mean of sample means £{means.mean():,.0f}; sd of sample means £{means.std():7,.1f}; sigma/sqrt(n) £{plain:7,.1f}; with correction £{fpc:7,.1f}; skewness {stats.skew(means):.2f}")
```

```output
population: mean £38,218, sd £24,932, skewness 2.16
n =     25: mean of sample means £38,161; sd of sample means £5,016.4; sigma/sqrt(n) £4,986.3; with correction £4,985.1; skewness 0.42
n =    400: mean of sample means £38,246; sd of sample means £1,255.8; sigma/sqrt(n) £1,246.6; with correction £1,241.6; skewness 0.10
n = 25,000: mean of sample means £38,217; sd of sample means £  112.6; sigma/sqrt(n) £  157.7; with correction £  111.5; skewness 0.02
```

The population mean is about £38,000 with standard deviation about £25,000, and the incomes are strongly skewed. At every sample size, the average of the sample means equals the population mean: the sample mean is unbiased. With 25 households the means spread with standard deviation about £5,000, matching σ/√n, and are still somewhat skewed. With 400 the spread falls to about £1,250 and the skewness nearly vanishes. With half the population sampled, the spread is only about 71% of σ/√n, exactly as the correction √(1/2) predicts.

::: challenge Standard error with the finite population correction [easy]
Write `se_mean(sigma, n, N=None)` returning the standard error of a sample mean: σ/√n, multiplied by √((N − n)/(N − 1)) when a finite population size N is given.
```python starter
def se_mean(sigma, n, N=None):
    return sigma / n
```
```python solution
def se_mean(sigma, n, N=None):
    se = sigma / math.sqrt(n)
    if N is not None:
        se *= math.sqrt((N - n) / (N - 1))
    return se
```
```python test
assert abs(se_mean(10, 25) - 2) < 1e-12, "10/sqrt(25)."
assert abs(se_mean(10, 25, 50) - 2 * math.sqrt(25 / 49)) < 1e-12, "Half of a population of 50."
assert se_mean(10, 100, 100) == 0, "Sampling everyone leaves no error."
"SUCCESS: You computed a standard error."
```
Hint: Compute σ/√n, then multiply by the square root of (N − n)/(N − 1) if N is given.
:::

## 2. Estimating the standard error from one sample

In practice there is only one sample, and σ is unknown. The standard error is then estimated by replacing σ with the sample standard deviation s: SE ≈ s/√n. The estimate varies from sample to sample too, but for moderate n it is close enough to be useful: the estimated standard error is what a survey reports as "± £1,250".

Other statistics have standard errors too. For normal data the median is less efficient than the mean: its standard error is about 1.2533·σ/√n, so it needs about 57% more data for the same precision. For heavy-tailed data the order reverses, and the median becomes the more precise estimate of the centre. The demo checks both.

::: math
\[ \widehat{\operatorname{SE}}(\bar x) = \frac{s}{\sqrt n}, \qquad \operatorname{SE}(\text{median}) \approx \sqrt{\frac\pi2}\,\frac{\sigma}{\sqrt n} \approx 1.2533\,\frac\sigma{\sqrt n} \text{ (normal data)} \]
In code: draw one sample of 400 incomes and estimate the standard error of the mean from it; then, for normal data and for t-distributed data with 3 degrees of freedom, compare the spread of the sample mean and the sample median over 20,000 samples of size 100.
:::

Predict before running: for heavy-tailed t₃ data, which has the smaller standard error, the mean or the median?

```python type
one = population[rng.choice(N, 400, replace=False)]
print(f"one sample of 400: mean £{one.mean():,.0f}, estimated SE £{one.std(ddof=1) / 20:,.0f} (true SE about £{sigma / 20:,.0f})")
for name, draw in (("normal", lambda size: rng.standard_normal(size)), ("t, 3 df", lambda size: rng.standard_t(3, size))):
    samples = draw((20_000, 100))
    se_mean_sim = samples.mean(axis=1).std()
    se_median_sim = np.median(samples, axis=1).std()
    print(f"{name:8s}: SE of mean {se_mean_sim:.4f}, SE of median {se_median_sim:.4f}, ratio median/mean {se_median_sim / se_mean_sim:.3f}")
```

```output
one sample of 400: mean £37,875, estimated SE £1,219 (true SE about £1,247)
normal  : SE of mean 0.1003, SE of median 0.1245, ratio median/mean 1.241
t, 3 df : SE of mean 0.1758, SE of median 0.1361, ratio median/mean 0.774
```

A single sample of 400 estimates the standard error at about £1,200, close to the true value of about £1,250. For normal data the median's standard error is about 1.25 times the mean's, as the theory says. For t₃ data, with its heavy tails, the median's standard error is about 0.77 times the mean's: the mean is thrown about by the occasional extreme value, and the median ignores it. The best estimator of a centre depends on the shape of the data.

## 3. Standard errors of proportions and differences

A sample proportion p̂ is the mean of 0–1 values, so its standard error is √(p(1 − p)/n), estimated by √(p̂(1 − p̂)/n). Many studies compare two groups: the difference between two independent sample means has variance equal to the *sum* of the two variances, so SE(x̄₁ − x̄₂) = √(s₁²/n₁ + s₂²/n₂). Differences are always less precise than either estimate alone.

This explains why comparisons need bigger samples than single estimates. A poll of 1,000 estimates one party's support to about ±3 points, but the *change* in support between two such polls has a margin of about ±4.3 points, √2 times larger. A newspaper reporting a 2-point rise between polls of 1,000 is reporting noise.

::: math
\[ \operatorname{SE}(\hat p) = \sqrt{\frac{p(1 - p)}n}, \qquad \operatorname{SE}(\bar x_1 - \bar x_2) = \sqrt{\frac{\sigma_1^2}{n_1} + \frac{\sigma_2^2}{n_2}} \]
In code: simulate 20,000 pairs of polls of 1,000 voters each from a population with 38% support that does not change; compare the spread of a single poll's estimate and of the difference between two polls with the formulas, and find how often the difference exceeds 2 points by chance.
:::

Predict before running: with no real change in support, what fraction of poll pairs will show a change of more than 2 points?

```python type
p_true, n_poll = 0.38, 1000
poll1 = rng.binomial(n_poll, p_true, 20_000) / n_poll
poll2 = rng.binomial(n_poll, p_true, 20_000) / n_poll
se_p = math.sqrt(p_true * (1 - p_true) / n_poll)
diff = poll2 - poll1
print(f"single poll: sd {poll1.std():.4f}, formula {se_p:.4f}; 95% margin +/-{1.96 * se_p:.3f}")
print(f"difference: sd {diff.std():.4f}, formula {math.sqrt(2) * se_p:.4f}; 95% margin +/-{1.96 * math.sqrt(2) * se_p:.3f}")
print(f"pairs showing a change of more than 2 points with no real change: {np.mean(np.abs(diff) > 0.02):.3f}")
```

```output
single poll: sd 0.0155, formula 0.0153; 95% margin +/-0.030
difference: sd 0.0219, formula 0.0217; 95% margin +/-0.043
pairs showing a change of more than 2 points with no real change: 0.371
```

A single poll's estimate has standard error about 0.0153, a margin of ±3.0 points. The difference between two polls has standard error about 0.0217, √2 times larger, a margin of about ±4.3 points. With no real change at all, about 37% of pairs of polls show an apparent change of more than 2 points. Reported changes between polls need to be compared with the standard error of a difference, not of one poll.

::: challenge Standard error of a difference [medium]
Write `se_diff_means(s1, n1, s2, n2)` returning the standard error of the difference between two independent sample means, and `se_diff_props(p1, n1, p2, n2)` returning it for two independent sample proportions.
```python starter
def se_diff_means(s1, n1, s2, n2):
    return s1 / math.sqrt(n1) - s2 / math.sqrt(n2)
def se_diff_props(p1, n1, p2, n2):
    return abs(p1 - p2)
```
```python solution
def se_diff_means(s1, n1, s2, n2):
    return math.sqrt(s1 ** 2 / n1 + s2 ** 2 / n2)
def se_diff_props(p1, n1, p2, n2):
    return math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
```
```python test
assert abs(se_diff_means(3, 9, 4, 16) - math.sqrt(2)) < 1e-12, "sqrt(1 + 1)."
assert abs(se_diff_props(0.38, 1000, 0.38, 1000) - math.sqrt(2) * se_p) < 1e-12, "Two equal polls."
assert abs(se_diff_means(5, 50, 0, 10) - 5 / math.sqrt(50)) < 1e-12, "A fixed comparison value adds nothing."
"SUCCESS: You combined standard errors for a difference."
```
Hint: Variances of independent estimates add: square each standard error, add them, take the square root.
:::

## 4. Small samples: Student's t distribution

When σ is estimated by s, the standardised mean T = (x̄ − μ)/(s/√n) is not exactly normal: the denominator varies too, which makes extreme values of T more common. For normal data T follows **Student's t distribution** with n − 1 degrees of freedom, found in 1908 by William Gosset, a chemist at the Guinness brewery who published as "Student". The t distribution has heavier tails than the normal; as n grows it approaches the normal.

The practical consequence is in the multiplier for a 95% interval. With the normal's 1.96, an interval x̄ ± 1.96·s/√n covers μ less than 95% of the time for small samples. The correct multiplier from the t distribution is 2.776 for n = 5, 2.262 for n = 10 and 2.045 for n = 30, approaching 1.96. The demo checks the coverage of both.

::: math
\[ T = \frac{\bar x - \mu}{s/\sqrt n} \sim t_{n-1} \text{ (normal data)}, \qquad \bar x \pm t_{n-1, 0.975}\,\frac{s}{\sqrt n} \]
In code: for n = 3, 5, 10 and 30, simulate 40,000 normal samples; compute how often μ lies within x̄ ± 1.96 s/√n and within x̄ ± t s/√n, and print the t multipliers.
:::

Predict before running: with samples of 5, how often does the interval with multiplier 1.96 contain the true mean?

```python type
for n in (3, 5, 10, 30):
    x = rng.normal(10, 2, (40_000, n))
    xbar, s = x.mean(axis=1), x.std(axis=1, ddof=1)
    t_mult = stats.t.ppf(0.975, n - 1)
    cover_z = np.mean(np.abs(xbar - 10) <= 1.96 * s / math.sqrt(n))
    cover_t = np.mean(np.abs(xbar - 10) <= t_mult * s / math.sqrt(n))
    print(f"n = {n:2d}: t multiplier {t_mult:.3f}; coverage with 1.96 {cover_z:.3f}, with t {cover_t:.3f}")
```

```output
n =  3: t multiplier 4.303; coverage with 1.96 0.810, with t 0.950
n =  5: t multiplier 2.776; coverage with 1.96 0.877, with t 0.949
n = 10: t multiplier 2.262; coverage with 1.96 0.917, with t 0.950
n = 30: t multiplier 2.045; coverage with 1.96 0.941, with t 0.951
```

With samples of 3 the interval using 1.96 covers the true mean only about 80% of the time, and with samples of 5 about 88%; the t multipliers, 4.30 and 2.78, restore 95% coverage. By n = 30 the difference is small: 1.96 gives about 94% coverage and the t multiplier 2.045 gives 95%. The t distribution is the price of not knowing σ, and it matters most when data are scarce.

## 5. Bias: the error no standard error measures

The standard error describes random variation around the expected value of a statistic. If the sampling method itself is skewed, every sample misses in the same direction, and taking more data only makes the wrong answer more precise. In 1936 the *Literary Digest* magazine polled 2.4 million people, drawn largely from telephone directories and car registrations, and predicted a landslide defeat for President Roosevelt. He won 46 of 48 states. A much smaller poll by George Gallup, of about 50,000 people chosen to be representative, called the result correctly.

**Non-response bias** works the same way: if people with some characteristic are less likely to answer, the respondents are not a random sample. The total error of an estimate is measured by the **root mean squared error**, √(bias² + SE²): as n grows the SE shrinks but the bias stays, so the bias eventually dominates.

::: math
\[ \operatorname{RMSE} = \sqrt{E[(\hat\theta - \theta)^2]} = \sqrt{\text{bias}^2 + \operatorname{SE}^2} \]
In code: in a population where 52% support a proposal, supporters are slightly less likely to answer a survey (40% response rate against 50% for opponents); simulate surveys contacting 500, 5,000 and 50,000 people, and compare the bias, standard error and root mean squared error with those of an unbiased survey of 500.
:::

Predict before running: does the biased survey of 50,000 contacts beat an unbiased survey of 500 in root mean squared error?

```python type
true_support = 0.52
resp_yes, resp_no = 0.40, 0.50
expected_share = true_support * resp_yes / (true_support * resp_yes + (1 - true_support) * resp_no)
print(f"share of supporters among respondents: {expected_share:.4f} (true support {true_support})")
for contacts in (500, 5000, 50_000):
    yes = rng.binomial(contacts, true_support, 4000)
    yes_resp = rng.binomial(yes, resp_yes)
    no_resp = rng.binomial(contacts - yes, resp_no)
    est = yes_resp / (yes_resp + no_resp)
    print(f"biased survey, {contacts:6,} contacted: bias {est.mean() - true_support:+.4f}, SE {est.std():.4f}, RMSE {math.sqrt(np.mean((est - true_support) ** 2)):.4f}")
good = rng.binomial(500, true_support, 4000) / 500
print(f"unbiased survey of 500: bias {good.mean() - true_support:+.4f}, SE {good.std():.4f}, RMSE {math.sqrt(np.mean((good - true_support) ** 2)):.4f}")
```

```output
share of supporters among respondents: 0.4643 (true support 0.52)
biased survey,    500 contacted: bias -0.0561, SE 0.0327, RMSE 0.0650
biased survey,  5,000 contacted: bias -0.0557, SE 0.0105, RMSE 0.0566
biased survey, 50,000 contacted: bias -0.0556, SE 0.0033, RMSE 0.0557
unbiased survey of 500: bias +0.0006, SE 0.0218, RMSE 0.0218
```

Because supporters respond less often, they make up only about 46% of respondents although they are 52% of the population. The biased survey's estimates centre on 46% whatever its size: contacting 100 times more people shrinks the standard error from about 0.033 to 0.0033, but the bias of about −5.6 points remains, and the survey confidently reports that the proposal will fail. An unbiased survey of only 500 has a larger standard error, about 0.022, but a much smaller total error. Representative sampling beats large sampling.

## Reference: sampling distributions and standard error

- A statistic's sampling distribution is its distribution over repeated samples; its sd is the standard error.
- SE(x̄) = σ/√n, times √((N − n)/(N − 1)) without replacement; estimated by s/√n.
- Median SE ≈ 1.2533σ/√n for normal data; for heavy tails the median beats the mean.
- SE(p̂) = √(p(1 − p)/n); SE of a difference = √(SE₁² + SE₂²).
- Small samples: T = (x̄ − μ)/(s/√n) ~ t_{n−1}; use t multipliers (2.776 for n = 5).
- Bias is not reduced by more data: RMSE = √(bias² + SE²); representative beats large.

As a transfer task, a factory tests the breaking strength of cables by destroying a sample. Strengths are normal with standard deviation 120 N. How many cables must be tested for the standard error of the mean to be 20 N? If instead only 8 can be destroyed, compute the 95% interval multiplier and the interval's expected half-width. Then suppose the testing machine reads 15 N high: compute the root mean squared error for samples of 8, 36 and 200, and say when calibrating the machine matters more than testing more cables. The next lesson turns standard errors into intervals: confidence intervals.
