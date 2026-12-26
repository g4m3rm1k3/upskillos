# Descriptive statistics

A column of a thousand numbers is unreadable. **Descriptive statistics** compress it into a few numbers that answer the first questions anyone asks: where is the middle, how spread out are the values, is the distribution lopsided, are there unusual values? The choice of summary is not neutral. The mean and the median of the same incomes can differ by a third; a single wrong entry can double a standard deviation; an average of averages can disagree with the average of the data. Good descriptive statistics choose summaries that fit the data and the question, and report them honestly.

This lesson builds the standard summaries from their definitions and tests how they behave on realistic data. It compares measures of centre and their **robustness** to bad values, measures of spread and a robust way to flag outliers, and measures of shape. It then shows how summaries of groups combine, and when an average of averages misleads, and how to compare values measured on different scales.

Prerequisites: [data tables with pandas](#/notebook-lab?lesson=math-data-tables), [expectation](#/notebook-lab?lesson=math-expectation) and [variance and standard deviation](#/notebook-lab?lesson=math-variance). Run the demos in order: the first one imports the libraries the rest use.

## 1. The centre: mean, median and trimmed mean

The **mean** x̄ = Σxᵢ/n is the balance point of the data; the **median** is the middle value when the data are sorted (the average of the two middle values for even n); the **mode** is the most common value. The mean uses every value's size, which makes it efficient for well-behaved data but sensitive to extreme values: one wrong entry of 1,000,000 in a list of salaries moves the mean by a lot and the median hardly at all.

The **breakdown point** measures this: the fraction of the data that can be replaced by arbitrary values before the summary can be made arbitrarily wrong. The mean's breakdown point is 0, since one bad value suffices; the median's is 50%. A **trimmed mean**, which drops a fixed fraction from each end before averaging, sits between the two: the 10% trimmed mean has breakdown point 10% and is nearly as efficient as the mean for clean normal data. Olympic judging and economic inflation measures use trimmed means for exactly this reason.

::: math
\[ \bar x = \frac1n \sum_{i=1}^n x_i, \qquad \text{median} = x_{((n+1)/2)}, \qquad \bar x_{\text{trim},\alpha} = \text{mean of the middle } (1 - 2\alpha) \text{ of the sorted data} \]
In code: generate 500 salaries (lognormal, median £32,000), compute the mean, median and 10% trimmed mean; then corrupt 1, 5 and 25 values to £10,000,000 (a misplaced decimal point) and watch how each summary moves.
:::

Predict before running: if one salary in 500 is wrongly entered as £10 million, by roughly how much does the mean change?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(47)
salaries = rng.lognormal(math.log(32_000), 0.5, 500)
def trimmed_mean(x, alpha):
    x = np.sort(np.asarray(x))
    k = int(alpha * len(x))
    return x[k:len(x) - k].mean()
def summary(x):
    return f"mean £{np.mean(x):>11,.0f}   median £{np.median(x):>8,.0f}   10% trimmed £{trimmed_mean(x, 0.1):>9,.0f}"
print("clean data:      ", summary(salaries))
for bad in (1, 5, 25):
    x = salaries.copy()
    x[rng.choice(500, bad, replace=False)] = 10_000_000
    print(f"{bad:2d} bad value(s):  ", summary(x))
print(f"check against scipy: trimmed mean {stats.trim_mean(salaries, 0.1):,.0f}")
```

```output
clean data:       mean £     35,849   median £  32,723   10% trimmed £   33,907
 1 bad value(s):   mean £     55,701   median £  32,723   10% trimmed £   33,907
 5 bad value(s):   mean £    135,506   median £  32,893   10% trimmed £   34,206
25 bad value(s):   mean £    534,018   median £  33,509   10% trimmed £   35,718
check against scipy: trimmed mean 33,907
```

On clean data the mean, about £36,000, is above the median of about £32,700, as usual for right-skewed salaries, and the trimmed mean lies between them. One wrong entry of £10 million moves the mean by about £20,000, more than half the typical salary, while the median and trimmed mean barely move. Five bad values make the mean meaningless; the trimmed mean still copes. With 25 bad values (5% of the data) the trimmed mean is still fine, because 10% are trimmed from each end. The median is unmoved throughout.

::: challenge A trimmed mean [easy]
Write `trim_mean(xs, alpha)` returning the mean of the data after removing ⌊alpha × n⌋ values from each end of the sorted list.
```python starter
def trim_mean(xs, alpha):
    return sum(xs) / len(xs)
```
```python solution
def trim_mean(xs, alpha):
    xs = sorted(xs)
    k = int(alpha * len(xs))
    middle = xs[k:len(xs) - k]
    return sum(middle) / len(middle)
```
```python test
assert trim_mean([1, 2, 3, 4, 100], 0.2) == 3.0, "Drop one value from each end."
assert abs(trim_mean(list(salaries), 0.1) - stats.trim_mean(salaries, 0.1)) < 1e-6, "Matches scipy."
assert trim_mean([5, 1, 9, 3], 0.0) == 4.5, "No trimming is the ordinary mean."
"SUCCESS: You computed a robust centre."
```
Hint: Sort the data, compute k = int(alpha × n), and average the slice from k to n − k.
:::

## 2. Spread, and flagging outliers robustly

The **standard deviation** measures spread around the mean, but like the mean it is pulled by extreme values. Two robust alternatives are the **interquartile range** (IQR), the distance between the 25th and 75th percentiles, which covers the middle half of the data, and the **median absolute deviation** (MAD), the median of |xᵢ − median|. For normal data, σ ≈ IQR/1.349 ≈ 1.4826 × MAD, so either can be rescaled to estimate the standard deviation.

The common rule "flag values more than 3 standard deviations from the mean" has a flaw called **masking**: the outliers themselves inflate the mean and standard deviation, which can hide them. A robust rule uses the median and the MAD instead: flag values whose **robust z-score** |x − median|/(1.4826·MAD) exceeds 3.5. The demo plants twenty errors in a set of measurements and compares the two rules.

::: math
\[ \text{IQR} = Q_3 - Q_1, \qquad \text{MAD} = \operatorname{median}|x_i - \operatorname{median}(x)|, \qquad z^{\text{robust}}_i = \frac{x_i - \operatorname{median}(x)}{1.4826\,\text{MAD}} \]
In code: generate 200 normal measurements (mean 50, sd 2), replace 20 of them with values around 65; compute SD, IQR/1.349 and 1.4826 MAD; then count how many of the planted errors each rule flags, and how many good values it flags wrongly.
:::

Predict before running: will the classical 3-standard-deviation rule catch all twenty planted errors?

```python type
x = rng.normal(50, 2, 200)
bad_idx = rng.choice(200, 20, replace=False)
x[bad_idx] = rng.normal(65, 1, 20)
is_bad = np.zeros(200, dtype=bool); is_bad[bad_idx] = True
q1, q3 = np.percentile(x, [25, 75])
mad = np.median(np.abs(x - np.median(x)))
print(f"sd {x.std(ddof=1):.3f}; IQR/1.349 {(q3 - q1) / 1.349:.3f}; 1.4826 MAD {1.4826 * mad:.3f}  (true sd of the good values: 2)")
classic = np.abs(x - x.mean()) / x.std(ddof=1) > 3
robust = np.abs(x - np.median(x)) / (1.4826 * mad) > 3.5
for name, flag in (("mean/sd rule (3)", classic), ("median/MAD rule (3.5)", robust)):
    print(f"{name:22s}: flags {flag.sum():2d}; planted errors caught {np.sum(flag & is_bad)} of 20; good values flagged {np.sum(flag & ~is_bad)}")
```

```output
sd 5.003; IQR/1.349 2.284; 1.4826 MAD 2.281  (true sd of the good values: 2)
mean/sd rule (3)      : flags  2; planted errors caught 2 of 20; good values flagged 0
median/MAD rule (3.5) : flags 20; planted errors caught 20 of 20; good values flagged 0
```

The twenty planted errors inflate the standard deviation from about 2 to about 5, while the IQR and MAD estimates stay near 2.3. Because of that inflation, the classical rule's threshold, mean ± 3 sd, rises to about 66.5, above most of the planted values, and it catches only 2 of the 20: the errors have hidden themselves. The robust rule, whose centre and scale are barely affected by the errors, flags all twenty and no good values. When data may contain errors, measure spread robustly first, then look for outliers.

::: challenge Robust outlier flags [medium]
Write `robust_outliers(xs, threshold=3.5)` returning a list of the indices i whose robust z-score |xᵢ − median|/(1.4826·MAD) exceeds the threshold.
```python starter
def robust_outliers(xs, threshold=3.5):
    xs = np.asarray(xs, dtype=float)
    z = np.abs(xs - xs.mean()) / xs.std(ddof=1)
    return [int(i) for i in np.nonzero(z > threshold)[0]]
```
```python solution
def robust_outliers(xs, threshold=3.5):
    xs = np.asarray(xs, dtype=float)
    med = np.median(xs)
    mad = np.median(np.abs(xs - med))
    z = np.abs(xs - med) / (1.4826 * mad)
    return [int(i) for i in np.nonzero(z > threshold)[0]]
```
```python test
assert sorted(robust_outliers(x)) == sorted(int(i) for i in bad_idx), "Finds exactly the planted errors."
assert robust_outliers([10, 11, 9, 10, 12, 10, 95]) == [6], "One clear outlier."
assert robust_outliers([1.0, 2.0, 3.0, 4.0, 5.0]) == [], "No outliers in evenly spread data."
"SUCCESS: You flagged outliers with a robust z-score."
```
Hint: Use the median for the centre and 1.4826 × the median of |x − median| for the scale.
:::

## 3. Shape: quantiles, skewness and kurtosis

Beyond centre and spread, the **shape** of a distribution matters. The **five-number summary**, minimum, Q1, median, Q3 and maximum, describes shape without assuming anything: in a right-skewed distribution, the upper quartile is further from the median than the lower one. **Skewness**, the average cubed standardised deviation, is positive for a long right tail and negative for a long left tail. **Excess kurtosis**, the average fourth power of standardised deviations minus 3, measures tail heaviness compared with the normal: positive values mean more extreme values than a normal distribution would produce.

Both are sensitive to a few extreme values, since they raise deviations to the third and fourth powers, so they need large samples to be estimated reliably. The demo compares four distributions with the same mean and standard deviation but different shapes.

::: math
\[ g_1 = \frac{\frac1n\sum (x_i - \bar x)^3}{s^3}, \qquad g_2 = \frac{\frac1n\sum (x_i - \bar x)^4}{s^4} - 3 \]
In code: draw 50,000 values each from a normal, a uniform, an exponential and a t-distribution with 5 degrees of freedom, all standardised to mean 0 and sd 1; print the five-number summary, skewness and excess kurtosis of each.
:::

Predict before running: which of the four has the largest excess kurtosis, and what is the uniform's?

```python type
m = 50_000
samples = {"normal": rng.standard_normal(m), "uniform": rng.uniform(-math.sqrt(3), math.sqrt(3), m),
           "exponential": rng.exponential(1, m) - 1, "t (5 df)": rng.standard_t(5, m) / math.sqrt(5 / 3)}
rows = []
for name, v in samples.items():
    five = np.percentile(v, [0, 25, 50, 75, 100])
    rows.append([name, *np.round(five, 2), round(stats.skew(v), 2), round(stats.kurtosis(v), 2)])
print(pd.DataFrame(rows, columns=["dist", "min", "Q1", "median", "Q3", "max", "skew", "ex. kurtosis"]).to_string(index=False))
```

```output
       dist    min    Q1  median   Q3   max  skew  ex. kurtosis
     normal  -3.83 -0.68   -0.01 0.67  3.94  0.02         -0.01
    uniform  -1.73 -0.86    0.02 0.88  1.73 -0.02         -1.20
exponential  -1.00 -0.71   -0.31 0.37 11.09  2.00          6.02
   t (5 df) -14.71 -0.57    0.00 0.57 10.15 -0.10          4.52
```

All four have mean 0 and standard deviation 1, yet their shapes differ. The uniform's values never go beyond ±1.73 and its excess kurtosis is −1.2: lighter tails than the normal. The exponential's median is −0.31, below its mean, its upper quartile is much further from the median than its lower quartile, and its skewness is about 2. The t-distribution is symmetric but has extreme values reaching beyond ±8, and the largest excess kurtosis, around 6 in theory; its sample value is noticeably less stable than the others because a few extreme points dominate the fourth powers.

## 4. Summaries of groups: averages of averages

Data often arrive already summarised by group: the average score in each class, the mean wait at each hospital, the conversion rate on each day. Combining them needs care. The overall mean is the **weighted** average of the group means, weighted by group size: x̄ = Σ nₖx̄ₖ / Σ nₖ. The plain average of the group means gives every group equal weight, which is a different quantity, and it can be far from the overall mean when group sizes differ.

Variances combine with an extra term. The total variance of the pooled data equals the average within-group variance plus the variance of the group means around the overall mean: total = within + between. This **decomposition of variance** is the foundation of ANOVA, which comes in a later lesson. The demo shows both facts with hospital waiting times.

::: math
\[ \bar x = \frac{\sum_k n_k \bar x_k}{\sum_k n_k}, \qquad \frac1N\sum_{i}(x_i - \bar x)^2 = \underbrace{\frac1N \sum_k n_k s_k^2}_{\text{within}} + \underbrace{\frac1N\sum_k n_k (\bar x_k - \bar x)^2}_{\text{between}} \]
In code: simulate waiting times at three hospitals of very different sizes and average waits; compare the average of the hospital means with the overall mean; then verify the within + between decomposition of the total variance.
:::

Predict before running: the large hospital has the shortest waits. Is the average of the three hospital means above or below the overall average wait?

```python type
sizes = {"City": 6000, "County": 1500, "Rural": 300}
means = {"City": 45.0, "County": 70.0, "Rural": 110.0}
frames = [pd.DataFrame({"hospital": h, "wait": rng.gamma(4, means[h] / 4, n_h)}) for h, n_h in sizes.items()]
waits = pd.concat(frames, ignore_index=True)
g = waits.groupby("hospital")["wait"].agg(["size", "mean", "var"])
print(g.round(2).to_string())
overall = waits["wait"].mean()
print(f"average of hospital means {g['mean'].mean():.2f} min; overall mean {overall:.2f} min; weighted mean of hospital means {np.average(g['mean'], weights=g['size']):.2f}")
N = len(waits)
within = ((g["size"] * waits.groupby("hospital")["wait"].var(ddof=0)).sum()) / N
between = (g["size"] * (g["mean"] - overall) ** 2).sum() / N
print(f"total variance {waits['wait'].var(ddof=0):.2f} = within {within:.2f} + between {between:.2f} = {within + between:.2f}")
```

```output
          size    mean      var
hospital
City      6000   44.78   488.14
County    1500   70.23  1293.83
Rural      300  108.79  3377.53
average of hospital means 74.60 min; overall mean 52.14 min; weighted mean of hospital means 52.14
total variance 981.64 = within 753.55 + between 228.09 = 981.64
```

The plain average of the three hospital means is about 75 minutes, but the overall average wait is about 52 minutes, because three-quarters of patients attend the large city hospital with short waits. The weighted mean of the hospital means reproduces the overall mean exactly. The total variance of the waits splits exactly into the average variance within hospitals and the variance between hospital means. Which average to report depends on the question: "how long does a typical patient wait?" needs the weighted one, "how does a typical hospital perform?" the plain one.

## 5. Comparing across scales: z-scores and percentiles

A student scores 72 in a physics exam and 85 in a history exam. Which is the better performance? Raw scores cannot say, because the exams have different averages and spreads. The **z-score** z = (x − x̄)/s expresses each score in standard deviations from its own exam's mean, and the **percentile rank** gives the fraction of the class scoring below it. If the physics class averaged 60 with standard deviation 8, and history 80 with standard deviation 6, the physics score is 1.5 standard deviations above average and the history score 0.83: the physics result is the stronger one.

The **coefficient of variation**, s/x̄, compares spreads across scales: a standard deviation of 5 kg is large for newborn babies and small for adult elephants. Like any ratio it is only meaningful for quantities measured from a true zero, such as weights or times, not for temperatures in degrees Celsius.

::: math
\[ z = \frac{x - \bar x}{s}, \qquad \text{percentile rank} = \frac{\#\{x_i < x\} + \tfrac12\#\{x_i = x\}}{n}, \qquad CV = \frac{s}{\bar x} \]
In code: simulate the physics and history classes (200 students each), compute the student's z-scores and percentile ranks in both subjects, then compare the coefficients of variation of newborn and elephant weights.
:::

Predict before running: in which subject is the student's percentile rank higher?

```python type
physics = rng.normal(60, 8, 200).round()
history = rng.normal(80, 6, 200).round()
def pct_rank(data, x):
    return (np.sum(data < x) + 0.5 * np.sum(data == x)) / len(data)
for subject, data, score in (("physics", physics, 72), ("history", history, 85)):
    z = (score - data.mean()) / data.std(ddof=1)
    print(f"{subject:8s}: class mean {data.mean():.1f}, sd {data.std(ddof=1):.1f}; score {score}: z = {z:.2f}, percentile rank {pct_rank(data, score):.1%}")
babies = rng.normal(3.4, 0.5, 1000); elephants = rng.normal(4000, 500, 1000)
print(f"newborns: sd {babies.std():.2f} kg, CV {babies.std() / babies.mean():.3f}; elephants: sd {elephants.std():.0f} kg, CV {elephants.std() / elephants.mean():.3f}")
```

```output
physics : class mean 59.8, sd 8.0; score 72: z = 1.52, percentile rank 90.5%
history : class mean 80.2, sd 6.4; score 85: z = 0.76, percentile rank 77.2%
newborns: sd 0.48 kg, CV 0.142; elephants: sd 502 kg, CV 0.126
```

The physics score of 72 is about 1.5 standard deviations above its class mean, around the 90th percentile; the history score of 85 is about 0.8 standard deviations above its mean, around the 77th percentile. Despite the lower raw mark, the physics result is better relative to the class. Newborn weights vary by 0.5 kg and elephants' by 500 kg, but their coefficients of variation are similar, about 0.14 and 0.13: relative to their size, they vary by about the same amount.

## Reference: descriptive statistics

- Centre: mean (breakdown 0), median (breakdown 50%), trimmed mean (breakdown α); report the median for skewed data.
- Spread: sd; robust IQR/1.349 and 1.4826·MAD; flag outliers with robust z-scores, since outliers mask themselves under mean ± 3 sd.
- Shape: five-number summary; skewness g₁; excess kurtosis g₂ (normal 0, uniform −1.2); both unstable in small samples.
- Groups: overall mean = size-weighted mean of group means; total variance = within + between.
- Compare across scales with z-scores, percentile ranks and the coefficient of variation s/x̄ (ratio scales only).

As a transfer task, generate a year of daily website visits with a weekly pattern, a slow upward trend and five days of bot traffic that multiply visits by ten. Summarise the series with the mean, median, sd and MAD, flag the bot days robustly, and report the summaries again without them. Then compute the average visits per weekday two ways, as an average of weekly averages and as a pooled average, and explain any difference. The next lesson summarises data with pictures: visualising distributions.
