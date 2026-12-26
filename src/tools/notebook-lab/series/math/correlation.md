# Correlation

Do taller parents have taller children? Do students who sleep more get better marks? Does a stock tend to rise when the market does? Each question asks how strongly two variables move together, and the usual first answer is a **correlation coefficient**, a single number between −1 and 1. Correlation is easy to compute and easy to misread. It can be wiped out by a single outlier or created by one; it shrinks when the range of the data is narrow or the measurements are noisy; two variables that drift over time can look strongly correlated with no connection at all; and a correlation between groups can be far stronger than the correlation between the individuals in them.

[Joint distributions](#/notebook-lab?lesson=math-joint-distributions) defined correlation for random variables and showed that zero correlation does not mean independence. This lesson works with correlation in data. It attaches a confidence interval to a sample correlation, compares Pearson's coefficient with rank correlations that resist outliers, shows how restricted ranges and measurement error weaken correlations, how trends and confounders create them, and how aggregating data inflates them.

Prerequisites: [joint distributions and covariance](#/notebook-lab?lesson=math-joint-distributions), [confidence intervals](#/notebook-lab?lesson=math-confidence-intervals) and [hypothesis tests](#/notebook-lab?lesson=math-hypothesis-tests). Run the demos in order: the first one imports the libraries the rest use.

## 1. The sample correlation and its uncertainty

Pearson's sample correlation r = Σ(xᵢ − x̄)(yᵢ − ȳ)/√(Σ(xᵢ − x̄)² Σ(yᵢ − ȳ)²) estimates the population correlation ρ. Its sampling distribution is awkward: it is bounded by ±1 and skewed when ρ is far from 0. Ronald Fisher found a transformation that fixes this: z = artanh(r) = ½ ln((1 + r)/(1 − r)) is approximately normal with standard error 1/√(n − 3). A 95% interval for ρ is then tanh(z ± 1.96/√(n − 3)), which is asymmetric around r, as it should be near ±1.

To test whether ρ = 0, the statistic t = r√(n − 2)/√(1 − r²) has a t distribution with n − 2 degrees of freedom. With small samples, quite large correlations can arise by chance: with 10 pairs of unrelated values, |r| exceeds 0.63 about 5% of the time.

::: math
\[ r = \frac{\sum (x_i - \bar x)(y_i - \bar y)}{\sqrt{\sum (x_i - \bar x)^2 \sum (y_i - \bar y)^2}}, \qquad z = \operatorname{artanh} r,\ \operatorname{SE}(z) = \frac1{\sqrt{n - 3}}, \qquad t = \frac{r\sqrt{n - 2}}{\sqrt{1 - r^2}} \]
In code: simulate 30 pairs with true correlation 0.6, compute r with its Fisher interval and p-value; check the interval's coverage over 5,000 samples; and find the 95th percentile of |r| for 10 pairs of independent values.
:::

Predict before running: is the 95% interval for ρ symmetric around the sample r?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(73)
def corr_pairs(rho, n, size=None):
    shape = (n,) if size is None else (size, n)
    x = rng.standard_normal(shape)
    y = rho * x + math.sqrt(1 - rho ** 2) * rng.standard_normal(shape)
    return x, y
def fisher_interval(r, n, conf=0.95):
    zc = stats.norm.ppf(0.5 + conf / 2)
    z = math.atanh(r)
    return math.tanh(z - zc / math.sqrt(n - 3)), math.tanh(z + zc / math.sqrt(n - 3))
x, y = corr_pairs(0.6, 30)
r, p = stats.pearsonr(x, y)
lo, hi = fisher_interval(r, 30)
print(f"r = {r:.3f}, p = {p:.2e}; 95% Fisher interval ({lo:.3f}, {hi:.3f}): {r - lo:.3f} below r, {hi - r:.3f} above")
X, Y = corr_pairs(0.6, 30, size=5000)
rs = np.array([np.corrcoef(X[i], Y[i])[0, 1] for i in range(5000)])
cover = np.mean([fisher_interval(ri, 30)[0] <= 0.6 <= fisher_interval(ri, 30)[1] for ri in rs])
print(f"coverage of the Fisher interval over 5,000 samples: {cover:.3f}; skewness of r: {stats.skew(rs):.2f}, of artanh(r): {stats.skew(np.arctanh(rs)):.2f}")
X0, Y0 = corr_pairs(0.0, 10, size=20_000)
r0 = np.array([np.corrcoef(X0[i], Y0[i])[0, 1] for i in range(20_000)])
print(f"10 independent pairs: 95th percentile of |r| = {np.percentile(np.abs(r0), 95):.3f}")
```

```output
r = 0.568, p = 1.07e-03; 95% Fisher interval (0.261, 0.770): 0.307 below r, 0.203 above
coverage of the Fisher interval over 5,000 samples: 0.947; skewness of r: -0.70, of artanh(r): -0.05
10 independent pairs: 95th percentile of |r| = 0.629
```

The sample correlation is close to 0.6 and highly significant, and its interval is lopsided, stretching further below r than above it, because r cannot exceed 1. The intervals cover the true 0.6 about 95% of the time. The sample correlations are skewed to the left, and Fisher's transformation removes nearly all of that skew. With only 10 pairs of completely unrelated values, |r| reaches about 0.63 in 5% of samples: a correlation of 0.5 from 10 points is weak evidence.

::: challenge Fisher's interval [easy]
Write `corr_interval(r, n, conf=0.95)` returning the Fisher interval (low, high) for the population correlation, using z = artanh(r), standard error 1/√(n − 3) and the normal quantile for the confidence level.
```python starter
def corr_interval(r, n, conf=0.95):
    h = 1.96 / math.sqrt(n)
    return r - h, r + h
```
```python solution
def corr_interval(r, n, conf=0.95):
    zc = stats.norm.ppf(0.5 + conf / 2)
    z = math.atanh(r)
    se = 1 / math.sqrt(n - 3)
    return math.tanh(z - zc * se), math.tanh(z + zc * se)
```
```python test
_lo, _hi = corr_interval(0.5, 28)
assert abs(_lo - 0.1560) < 1e-3 and abs(_hi - 0.7358) < 1e-3, "r = 0.5 from 28 pairs."
assert corr_interval(0.9, 50)[1] < 1, "The interval stays below 1."
assert corr_interval(0.3, 103, 0.99)[0] < corr_interval(0.3, 103, 0.95)[0], "99% intervals are wider."
"SUCCESS: You built a Fisher interval."
```
Hint: Transform with `math.atanh`, add and subtract z·SE, and transform back with `math.tanh`.
:::

## 2. Rank correlations and outliers

Pearson's r measures *linear* association and is sensitive to outliers: one extreme point can create a strong correlation in unrelated data or destroy one in related data. **Spearman's ρ** is Pearson's r computed on the ranks of the data instead of the values. It measures how well the relationship is described by *any* increasing (or decreasing) function, and an outlier can move a rank only so far. **Kendall's τ** counts pairs of points that are in the same order on both variables (concordant) minus those in opposite orders (discordant), divided by the number of pairs; it has a direct interpretation as a difference of probabilities.

For a relationship that is monotonic but curved, such as y = eˣ, Spearman's and Kendall's coefficients are 1 while Pearson's is less. The demo shows these differences and the effect of a single outlier.

::: math
\[ \rho_S = \operatorname{corr}(\operatorname{rank} x, \operatorname{rank} y), \qquad \tau = \frac{\#\text{concordant} - \#\text{discordant}}{\binom n2} \]
In code: compute Pearson, Spearman and Kendall coefficients for 50 unrelated points with one extreme outlier added, for a strongly related sample with one wild point, and for the curved relationship y = e^x with noise-free data.
:::

Predict before running: for 50 unrelated points plus one point far out at (10, 10), what will Pearson's r be?

```python type
def three(x, y):
    return stats.pearsonr(x, y)[0], stats.spearmanr(x, y)[0], stats.kendalltau(x, y)[0]
x1, y1 = rng.standard_normal(50), rng.standard_normal(50)
cases = {"unrelated": (x1, y1),
         "unrelated + outlier (10, 10)": (np.append(x1, 10), np.append(y1, 10))}
x2, y2 = corr_pairs(0.9, 50)
cases["related (rho 0.9)"] = (x2, y2)
cases["related + wild point (4, -6)"] = (np.append(x2, 4), np.append(y2, -6))
xc = np.linspace(0, 5, 50)
cases["y = exp(x), no noise"] = (xc, np.exp(xc))
for name, (a, b) in cases.items():
    pr, sp, kt = three(a, b)
    print(f"{name:30s}: Pearson {pr:+.3f}, Spearman {sp:+.3f}, Kendall {kt:+.3f}")
```

```output
unrelated                     : Pearson -0.139, Spearman -0.179, Kendall -0.125
unrelated + outlier (10, 10)  : Pearson +0.637, Spearman -0.111, Kendall -0.081
related (rho 0.9)             : Pearson +0.904, Spearman +0.899, Kendall +0.734
related + wild point (4, -6)  : Pearson +0.316, Spearman +0.790, Kendall +0.666
y = exp(x), no noise          : Pearson +0.854, Spearman +1.000, Kendall +1.000
```

The 50 unrelated points have all three coefficients near zero. Adding one point at (10, 10) pushes Pearson's r to about 0.6, a "strong" correlation created by a single observation, while Spearman's and Kendall's barely move. In the strongly related sample, one wild point drags Pearson's r from 0.90 down to about 0.32, while Spearman's falls only to about 0.79 and Kendall's to about 0.67. For the exact curve y = eˣ, Spearman and Kendall are exactly 1, because the relationship is perfectly monotonic; Pearson's r is lower because the relationship is not a straight line. Always plot the data before trusting r.

## 3. Restriction of range and measurement error

Correlations depend on more than the relationship. If only part of the range of x is observed, the correlation shrinks: a university that admits only students with high entrance scores will find a weak correlation between entrance score and degree performance among its students, even if the correlation in the whole population is strong. Selecting on x throws away the variation that reveals the relationship.

Measurement error has the same effect, called **attenuation**. If x and y are measured with noise, their observed correlation is the true correlation multiplied by √(reliability of x × reliability of y), where the **reliability** is the fraction of a measurement's variance that is true signal. With reliabilities of 0.7 each, a true correlation of 0.6 appears as only 0.42. **Spearman's correction** divides by the square root of the reliabilities to estimate the true correlation.

::: math
\[ r_{\text{observed}} = r_{\text{true}}\sqrt{R_x R_y}, \qquad R = \frac{\operatorname{Var}(\text{true})}{\operatorname{Var}(\text{observed})}, \qquad \hat r_{\text{true}} = \frac{r_{\text{observed}}}{\sqrt{R_x R_y}} \]
In code: simulate entrance scores and degree marks for 20,000 applicants with correlation 0.6; compute the correlation among those admitted with scores in the top 20%; then add measurement noise with reliability 0.7 to both variables and apply the correction.
:::

Predict before running: among students admitted from the top 20% of entrance scores, what is the correlation between score and degree mark?

```python type
score, mark = corr_pairs(0.6, 20_000)
admit = score > np.quantile(score, 0.8)
print(f"all applicants: r = {np.corrcoef(score, mark)[0, 1]:.3f}; admitted top 20%: r = {np.corrcoef(score[admit], mark[admit])[0, 1]:.3f}")
rel = 0.7
noise_sd = math.sqrt((1 - rel) / rel)
score_obs = score + noise_sd * rng.standard_normal(20_000)
mark_obs = mark + noise_sd * rng.standard_normal(20_000)
r_obs = np.corrcoef(score_obs, mark_obs)[0, 1]
print(f"with reliability 0.7 each: observed r = {r_obs:.3f} (predicted {0.6 * rel:.3f}); corrected r = {r_obs / math.sqrt(rel * rel):.3f}")
print(f"reliability check: corr(true score, observed score)^2 = {np.corrcoef(score, score_obs)[0, 1] ** 2:.3f}")
```

```output
all applicants: r = 0.605; admitted top 20%: r = 0.368
with reliability 0.7 each: observed r = 0.433 (predicted 0.420); corrected r = 0.618
reliability check: corr(true score, observed score)^2 = 0.702
```

Among all applicants the correlation is 0.6, but among those admitted from the top 20% it drops to about 0.37: the university sees a weak relationship and might wrongly conclude that entrance scores predict little. With noisy measurements of reliability 0.7, the observed correlation falls to about 0.43, close to the predicted 0.42, and Spearman's correction recovers a value close to 0.6. Both effects make relationships look weaker than they are; neither changes the relationship itself.

## 4. Spurious correlation: trends and confounders

Two quantities that both change over time will be correlated, whether or not they are connected. Two independent **random walks**, each the running total of random steps, typically have a large correlation, positive or negative, purely because each drifts. Correlating time series of national statistics, prices or website traffic without removing trends finds such relationships constantly. Correlating the *changes* from one period to the next instead removes the drift and usually removes the illusion.

A **confounder**, a third variable that drives both, also creates correlation without a direct link. Ice cream sales and drownings both rise in hot weather. The **partial correlation** of x and y given z measures the correlation that remains after removing the linear effect of z from both: r_{xy·z} = (r_{xy} − r_{xz}r_{yz})/√((1 − r_{xz}²)(1 − r_{yz}²)).

::: math
\[ r_{xy \cdot z} = \frac{r_{xy} - r_{xz}\,r_{yz}}{\sqrt{(1 - r_{xz}^2)(1 - r_{yz}^2)}} \]
In code: simulate 2,000 pairs of independent random walks of length 200 and summarise the correlations of their levels and of their changes; then simulate 365 days of temperature, ice cream sales and drownings, and compute the correlation of sales and drownings before and after controlling for temperature.
:::

Predict before running: for two independent random walks, what fraction of pairs have |r| above 0.5?

```python type
walks_a = np.cumsum(rng.standard_normal((2000, 200)), axis=1)
walks_b = np.cumsum(rng.standard_normal((2000, 200)), axis=1)
r_levels = np.array([np.corrcoef(walks_a[i], walks_b[i])[0, 1] for i in range(2000)])
r_changes = np.array([np.corrcoef(np.diff(walks_a[i]), np.diff(walks_b[i]))[0, 1] for i in range(2000)])
print(f"independent random walks: |r| > 0.5 in {np.mean(np.abs(r_levels) > 0.5):.3f} of pairs (levels), {np.mean(np.abs(r_changes) > 0.5):.3f} (changes); median |r| {np.median(np.abs(r_levels)):.3f} vs {np.median(np.abs(r_changes)):.3f}")
day = np.arange(365)
temp = 15 + 10 * np.sin(2 * np.pi * (day - 100) / 365) + rng.normal(0, 3, 365)
ice = 200 + 12 * temp + rng.normal(0, 40, 365)
drown = 2 + 0.15 * temp + rng.normal(0, 1, 365)
r_xy = np.corrcoef(ice, drown)[0, 1]; r_xz = np.corrcoef(ice, temp)[0, 1]; r_yz = np.corrcoef(drown, temp)[0, 1]
partial = (r_xy - r_xz * r_yz) / math.sqrt((1 - r_xz ** 2) * (1 - r_yz ** 2))
print(f"ice cream vs drownings: r = {r_xy:.3f}; with temperature r = {r_xz:.3f} and {r_yz:.3f}; partial correlation given temperature {partial:+.3f}")
```

```output
independent random walks: |r| > 0.5 in 0.403 of pairs (levels), 0.000 (changes); median |r| 0.425 vs 0.048
ice cream vs drownings: r = 0.702; with temperature r = 0.911 and 0.778; partial correlation given temperature -0.026
```

For pairs of completely independent random walks, the correlation of their levels exceeds 0.5 in size in about 40% of pairs, and the median |r| is above 0.4. The correlation of their changes, which have no trend, is almost never above 0.5, with median |r| about 0.05. Ice cream sales and drownings correlate at about 0.7 over the year, but both are driven by temperature; once temperature is controlled for, the partial correlation is close to zero. A correlation between two series is only interesting after trends and obvious common causes have been removed.

::: challenge Partial correlation [medium]
Write `partial_corr(x, y, z)` returning the partial correlation of x and y given z, computed from the three pairwise Pearson correlations.
```python starter
def partial_corr(x, y, z):
    return np.corrcoef(x, y)[0, 1]
```
```python solution
def partial_corr(x, y, z):
    rxy = np.corrcoef(x, y)[0, 1]
    rxz = np.corrcoef(x, z)[0, 1]
    ryz = np.corrcoef(y, z)[0, 1]
    return (rxy - rxz * ryz) / math.sqrt((1 - rxz ** 2) * (1 - ryz ** 2))
```
```python test
assert abs(partial_corr(ice, drown, temp) - partial) < 1e-12, "Ice cream and drownings given temperature."
_r = np.random.default_rng(9)
_z = _r.standard_normal(5000); _x = _z + _r.standard_normal(5000); _y = _x + _r.standard_normal(5000)
assert partial_corr(_x, _y, _z) > 0.5, "A direct link survives controlling for z."
assert abs(partial_corr(_z + _r.standard_normal(5000), _z + _r.standard_normal(5000), _z)) < 0.05, "Two effects of a common cause."
"SUCCESS: You controlled for a confounder."
```
Hint: Compute r_xy, r_xz and r_yz with `np.corrcoef`, then apply the formula.
:::

## 5. Ecological correlation: groups are not individuals

Correlations computed from group averages, regions, schools, countries, can be much stronger than the correlation among the individuals in those groups, and occasionally of opposite sign. Averaging cancels the individual variation that weakens the relationship, leaving only the variation between groups. Concluding from group-level data that the same relationship holds for individuals is the **ecological fallacy**, named after a 1950 study by William Robinson. He found that the correlation between the proportion of immigrants and the literacy rate across US states was positive, while among individuals immigrants were slightly *less* likely to be literate: immigrants tended to settle in states with high literacy.

The demo builds 50 regions with a small individual-level relationship between income and a health score, plus regional differences that move both together, and compares the individual and regional correlations.

::: math
\[ \operatorname{corr}(\bar x_g, \bar y_g) \ne \operatorname{corr}(x_i, y_i) \text{ in general} \]
In code: simulate 50 regions of 400 people; each region has its own effect on both income and health, and within regions health depends weakly and negatively on income; compute the correlation across all individuals, within regions, and between regional averages.
:::

Predict before running: if the within-region relationship is slightly negative, can the correlation of regional averages be strongly positive?

```python type
regions, per = 50, 400
region_effect = rng.normal(0, 1, regions)
rows = []
for g in range(regions):
    inc = 30 + 6 * region_effect[g] + rng.normal(0, 8, per)
    health = 60 + 5 * region_effect[g] - 0.08 * (inc - inc.mean()) + rng.normal(0, 6, per)
    rows.append(pd.DataFrame({"region": g, "income": inc, "health": health}))
people = pd.concat(rows, ignore_index=True)
within = people.groupby("region")[["income", "health"]].transform(lambda c: c - c.mean())
means = people.groupby("region")[["income", "health"]].mean()
print(f"all individuals: r = {people['income'].corr(people['health']):+.3f}")
print(f"within regions (deviations from regional means): r = {within['income'].corr(within['health']):+.3f}")
print(f"between regional averages (50 points): r = {means['income'].corr(means['health']):+.3f}")
```

```output
all individuals: r = +0.301
within regions (deviations from regional means): r = -0.102
between regional averages (50 points): r = +0.995
```

Across all 20,000 individuals the correlation is moderately positive, about 0.3, mixing the two levels. Within regions, where the regional effect is removed, the relationship is slightly negative, as it was built. Between the 50 regional averages the correlation is close to 1: averaging 400 people per region removes nearly all individual noise, leaving only the shared regional effect. A policy maker who read the regional chart as "higher income makes an individual healthier" would be wrong about every individual in the data.

## Reference: correlation

- Pearson r estimates ρ; Fisher z = artanh r with SE 1/√(n − 3) gives asymmetric intervals; t = r√(n − 2)/√(1 − r²) tests ρ = 0.
- Small samples produce large chance correlations (|r| > 0.63 in 5% of samples of 10).
- Spearman (ranks) and Kendall (concordant pairs) measure monotonic association and resist outliers.
- Restricted range and measurement error attenuate r; correct with r/√(R_xR_y).
- Trends create spurious correlation (correlate changes, not levels); confounders too (partial correlation).
- Group-level correlations can be far stronger than, or opposite to, individual-level ones (ecological fallacy).

As a transfer task, generate monthly data for 15 years in which a company's advertising spending and its sales both grow with a steady trend, but sales respond to advertising only weakly (a correlation of 0.2 between their monthly changes). Compute the correlation of the levels and of the month-to-month changes, with Fisher intervals for each, and explain which one answers the question "does advertising drive sales?". Then add one month with a data-entry error that multiplies sales by 10 and compare Pearson and Spearman correlations of the changes. The next lesson fits the line that correlation summarises: linear regression in depth.
