# Hypothesis tests

A new drug lowers blood pressure by 4 mmHg more than a placebo in a trial of 80 patients. Is the drug really better, or could a difference that size arise by chance, from the luck of which patients ended up in which group? A **hypothesis test** answers a precise version of that question. It assumes the boring explanation, the **null hypothesis** that there is no real effect, and asks how surprising the data would be if it were true. The answer is the **p-value**: the probability, under the null hypothesis, of a result at least as extreme as the one observed. A small p-value means the data would be rare if nothing were going on.

Tests are among the most used and most misused tools in science. This lesson builds them from simulation first, so the logic is visible, then connects them to the standard formulas. It computes an exact p-value for a coin, runs a **permutation test** that needs no distributional assumptions and compares it with the t-test, studies the two kinds of error a test can make, shows how testing many hypotheses manufactures false discoveries and how to correct for it, and ends with what a p-value does not tell you.

Prerequisites: [confidence intervals](#/notebook-lab?lesson=math-confidence-intervals), [sampling distributions and standard error](#/notebook-lab?lesson=math-sampling-distributions) and [Bayes' theorem](#/notebook-lab?lesson=math-bayes-theorem). Run the demos in order: the first one imports the libraries the rest use.

## 1. The logic of a test: a suspicious coin

A coin lands heads 61 times in 100 tosses. Is it biased? The null hypothesis H₀ is that the coin is fair, p = ½. The test statistic is the number of heads, X, which under H₀ is binomial(100, ½) with mean 50. The two-sided p-value is the probability, if H₀ is true, of a count at least as far from 50 as 61 is: P(X ≥ 61) + P(X ≤ 39). If it is below a chosen **significance level** α, usually 0.05, we **reject** H₀; otherwise we **fail to reject** it, which is not the same as showing the coin is fair.

The p-value can be computed exactly from the binomial distribution, or by simulation: toss a fair coin 100 times, many times over, and count how often the result is as extreme as 61. Simulation makes the definition concrete and works for test statistics with no convenient formula.

::: math
\[ p = P_{H_0}(|X - 50| \ge |x_{\text{obs}} - 50|) = P(X \ge 61) + P(X \le 39), \quad X \sim \text{Binomial}(100, \tfrac12) \]
In code: compute the exact two-sided p-value for 61 heads, compare it with `stats.binomtest` and with 200,000 simulated sets of 100 fair tosses; then find the smallest number of heads that would be significant at the 5% level.
:::

Predict before running: is 61 heads in 100 tosses significant at the 5% level?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(67)
n, x_obs = 100, 61
p_exact = stats.binom.sf(x_obs - 1, n, 0.5) + stats.binom.cdf(n - x_obs, n, 0.5)
sims = rng.binomial(n, 0.5, 200_000)
p_sim = np.mean(np.abs(sims - 50) >= abs(x_obs - 50))
print(f"exact p-value {p_exact:.4f}; scipy binomtest {stats.binomtest(x_obs, n, 0.5).pvalue:.4f}; simulation {p_sim:.4f}")
for k in range(55, 66):
    pk = stats.binom.sf(k - 1, n, 0.5) + stats.binom.cdf(n - k, n, 0.5)
    if pk < 0.05:
        print(f"smallest significant count: {k} heads (p = {pk:.4f}); {k - 1} heads gives p = {stats.binom.sf(k - 2, n, 0.5) + stats.binom.cdf(n - k + 1, n, 0.5):.4f}")
        break
```

```output
exact p-value 0.0352; scipy binomtest 0.0352; simulation 0.0349
smallest significant count: 61 heads (p = 0.0352); 60 heads gives p = 0.0569
```

The exact two-sided p-value for 61 heads is about 0.035, which scipy and the simulation confirm: if the coin were fair, a result this lopsided would happen about 3.5% of the time. That is below 0.05, so at the 5% level we reject fairness. The threshold is 61 heads exactly: 60 heads gives p ≈ 0.057, not significant. A difference of one toss moves the conclusion across the line, a reminder that 0.05 is a convention, not a natural boundary.

::: challenge An exact binomial p-value [easy]
Write `binom_p_two_sided(k, n)` returning the two-sided p-value for k heads in n tosses of a coin assumed fair: the probability of a count at least as far from n/2 as k is.
```python starter
def binom_p_two_sided(k, n):
    return stats.binom.sf(k - 1, n, 0.5)
```
```python solution
def binom_p_two_sided(k, n):
    d = abs(k - n / 2)
    xs = np.arange(n + 1)
    return float(stats.binom.pmf(xs, n, 0.5)[np.abs(xs - n / 2) >= d - 1e-9].sum())
```
```python test
assert abs(binom_p_two_sided(61, 100) - p_exact) < 1e-12, "61 heads in 100."
assert abs(binom_p_two_sided(39, 100) - p_exact) < 1e-12, "39 heads is equally extreme."
assert abs(binom_p_two_sided(5, 10) - 1.0) < 1e-12, "Exactly half: p = 1."
assert abs(binom_p_two_sided(10, 10) - 2 / 1024) < 1e-12, "All heads in 10 tosses."
"SUCCESS: You computed an exact p-value."
```
Hint: Add the binomial probabilities of every count whose distance from n/2 is at least |k − n/2|.
:::

## 2. The permutation test, and the t-test

To compare two groups, the null hypothesis is that the group labels do not matter: the treatment has no effect, so each patient's outcome would have been the same in either group. If so, shuffling the labels should produce differences as large as the observed one quite often. The **permutation test** does exactly this: shuffle the labels thousands of times, recompute the difference in means each time, and report the fraction of shuffles with a difference at least as extreme as the real one. It assumes nothing about the shape of the data, only that the labels were assigned at random.

The **two-sample t-test** answers the same question with a formula: t = (x̄₁ − x̄₂)/SE, compared with a t distribution. For reasonably sized samples the two tests agree closely, which is reassuring, since the t-test's normality assumption is then not doing much work. The demo applies both to a simulated blood pressure trial.

::: math
\[ t = \frac{\bar x_1 - \bar x_2}{\sqrt{s_1^2/n_1 + s_2^2/n_2}}, \qquad p_{\text{perm}} = \frac{\#\{\text{shuffles with } |\Delta^*| \ge |\Delta_{\text{obs}}|\}}{\#\text{shuffles}} \]
In code: simulate a trial with 40 patients per group, the drug lowering blood pressure by 4 mmHg on average (sd 9 mmHg); compute the observed difference, the permutation p-value from 20,000 shuffles, and the Welch t-test p-value.
:::

Predict before running: will the permutation p-value and the t-test p-value agree to within about 0.01? Will this trial detect the drug's effect?

```python type
placebo = rng.normal(150, 9, 40)
drug = rng.normal(146, 9, 40)
obs = placebo.mean() - drug.mean()
pooled = np.concatenate([placebo, drug])
diffs = np.empty(20_000)
for i in range(20_000):
    perm = rng.permutation(pooled)
    diffs[i] = perm[:40].mean() - perm[40:].mean()
p_perm = np.mean(np.abs(diffs) >= abs(obs))
t_res = stats.ttest_ind(placebo, drug, equal_var=False)
print(f"observed reduction {obs:.2f} mmHg; permutation p-value {p_perm:.4f}; Welch t = {t_res.statistic:.3f}, p = {t_res.pvalue:.4f}")
print(f"spread of shuffled differences: sd {diffs.std():.3f} (standard error formula {math.sqrt(placebo.var(ddof=1) / 40 + drug.var(ddof=1) / 40):.3f})")
```

```output
observed reduction 1.70 mmHg; permutation p-value 0.3777; Welch t = 0.890, p = 0.3762
spread of shuffled differences: sd 1.896 (standard error formula 1.909)
```

In this trial the observed reduction is only about 1.7 mmHg, although the simulation gave the drug a true effect of 4 mmHg: the patients who happened to receive it varied enough to hide most of the effect. Shuffling the labels 20,000 times gives differences with a standard deviation of about 1.9, matching the standard error formula, and differences at least as large as 1.7 in about 38% of shuffles. The Welch t-test gives nearly the same p-value, 0.376. Both tests fail to reject the null hypothesis, even though we know the drug works. That is a type II error, a missed effect, and the next section measures how often a trial of this size makes it. The permutation test makes the meaning of the p-value visible: it is the fraction of random relabellings that look at least as impressive as the real data.

::: challenge A permutation test [medium]
Write `perm_test(a, b, n_perm, seed)` returning the two-sided permutation p-value for the difference in means between arrays a and b, using `np.random.default_rng(seed)` to shuffle the pooled data `n_perm` times.
```python starter
def perm_test(a, b, n_perm, seed):
    return stats.ttest_ind(a, b).pvalue
```
```python solution
def perm_test(a, b, n_perm, seed):
    r = np.random.default_rng(seed)
    a, b = np.asarray(a, float), np.asarray(b, float)
    obs = a.mean() - b.mean()
    pooled = np.concatenate([a, b])
    count = 0
    for _ in range(n_perm):
        p = r.permutation(pooled)
        count += abs(p[:len(a)].mean() - p[len(a):].mean()) >= abs(obs) - 1e-12
    return count / n_perm
```
```python test
assert abs(perm_test(placebo, drug, 5000, 1) - p_perm) < 0.01, "Close to the demo's permutation p-value."
assert abs(perm_test([1, 2], [3, 4], 6000, 4) - 1 / 3) < 0.03, "Two of the six ways to split 1, 2, 3, 4 are as extreme: p = 1/3 (the t-test says 0.1)."
assert perm_test([1, 2, 3], [1, 2, 3], 2000, 2) == 1.0, "Identical groups: every shuffle is at least as extreme."
assert perm_test([10, 11, 12, 13, 14], [0, 1, 2, 3, 4], 5000, 3) < 0.02, "Clearly separated groups."
"SUCCESS: You ran a permutation test."
```
Hint: Compute the observed difference, then shuffle the pooled data with the seeded generator, split it into groups of the original sizes, and count how often the shuffled difference is at least as large in absolute value.
:::

## 3. Two kinds of error

A test can go wrong in two ways. A **type I error** rejects a true null hypothesis: a false alarm. Its probability is exactly α when the null is true, because under H₀ the p-value is uniformly distributed between 0 and 1, so it falls below 0.05 five percent of the time. A **type II error** fails to reject a false null hypothesis: a missed effect. Its probability depends on how large the real effect is and how much data there is; one minus it is the **power** of the test, the subject of the next lesson.

The two errors trade against each other. A stricter α, say 0.01, makes false alarms rarer but misses more real effects. The demo runs thousands of trials where the drug does nothing and thousands where it works, and records the decisions.

::: math
\[ P(\text{reject} \mid H_0 \text{ true}) = \alpha, \qquad p\text{-value} \sim \text{Uniform}(0, 1) \text{ under } H_0, \qquad \text{power} = P(\text{reject} \mid H_0 \text{ false}) \]
In code: simulate 10,000 trials (40 per group) with no effect and 10,000 with a 4 mmHg effect; compute each trial's t-test p-value; report the fraction rejected at α = 0.05 and 0.01, and check that the null p-values are uniform.
:::

Predict before running: when the drug really lowers pressure by 4 mmHg, what fraction of trials of this size will reach p < 0.05?

```python type
def trial_pvalues(effect, reps=10_000, n_=40):
    a = rng.normal(150, 9, (reps, n_))
    b = rng.normal(150 - effect, 9, (reps, n_))
    return stats.ttest_ind(a, b, axis=1, equal_var=False).pvalue
p_null = trial_pvalues(0.0)
p_alt = trial_pvalues(4.0)
for alpha in (0.05, 0.01):
    print(f"alpha {alpha}: false alarms (no effect) {np.mean(p_null < alpha):.4f}; real effect detected {np.mean(p_alt < alpha):.4f}")
counts, _ = np.histogram(p_null, bins=10, range=(0, 1))
print("null p-values in tenths of [0, 1]:", counts.tolist())
```

```output
alpha 0.05: false alarms (no effect) 0.0469; real effect detected 0.5005
alpha 0.01: false alarms (no effect) 0.0086; real effect detected 0.2667
null p-values in tenths of [0, 1]: [975, 1030, 1043, 1002, 1024, 970, 1021, 1001, 942, 992]
```

When the drug does nothing, about 5% of trials reject at α = 0.05 and about 1% at α = 0.01: exactly the false-alarm rates the significance levels promise, and the null p-values are spread evenly over the ten intervals. When the drug works, a trial of 40 per group detects the effect only about 50% of the time at α = 0.05 and about 27% at α = 0.01. Half of all such trials would miss a real 4 mmHg effect, as the trial in section 2 did, and reporting those as "no effect" would be wrong: failing to reject is not evidence of absence.

## 4. Many tests: false discoveries and corrections

Test 20 independent hypotheses that are all false alarms at α = 0.05, and the chance of at least one "significant" result is 1 − 0.95²⁰ ≈ 64%. Measure enough outcomes, subgroups or time windows and something will reach p < 0.05 by chance, a practice called **p-hacking** or the garden of forking paths when it happens unintentionally. Genomics, where a study may test a million genetic variants, made the problem impossible to ignore.

Two corrections are standard. The **Bonferroni** correction (or its uniformly better step-down version, **Holm's method**) controls the **family-wise error rate**, the chance of any false rejection, by testing each hypothesis at α/m. It is strict, and costs power. The **Benjamini–Hochberg** procedure controls the **false discovery rate**, the expected fraction of rejections that are false: sort the p-values, find the largest k with p₍ₖ₎ ≤ kα/m, and reject the k smallest. It finds many more real effects when there are many.

::: math
\[ P(\text{at least one false rejection in } m) = 1 - (1 - \alpha)^m; \quad \text{Bonferroni: } p_i \le \frac\alpha m; \quad \text{BH: reject } p_{(1)}, \dots, p_{(k)},\ k = \max\{i : p_{(i)} \le \tfrac{i}{m}\alpha\} \]
In code: simulate 1,000 hypothesis tests of which 900 are true nulls and 100 have a real effect; count the discoveries and false discoveries with no correction, Bonferroni and Benjamini–Hochberg.
:::

Predict before running: with no correction, how many of the 900 true nulls will be declared significant?

```python type
m, m_real = 1000, 100
is_real = np.zeros(m, dtype=bool); is_real[:m_real] = True
z_stats = rng.standard_normal(m) + np.where(is_real, 3.0, 0.0)
pvals = 2 * stats.norm.sf(np.abs(z_stats))
def bh_reject(p, alpha):
    order = np.argsort(p)
    ranked = p[order]
    below = ranked <= alpha * np.arange(1, len(p) + 1) / len(p)
    k = np.max(np.nonzero(below)[0]) + 1 if below.any() else 0
    rej = np.zeros(len(p), dtype=bool)
    rej[order[:k]] = True
    return rej
methods = {"no correction": pvals < 0.05, "Bonferroni": pvals < 0.05 / m, "Benjamini-Hochberg": bh_reject(pvals, 0.05)}
for name, rej in methods.items():
    false = np.sum(rej & ~is_real); true = np.sum(rej & is_real)
    print(f"{name:19s}: rejections {rej.sum():4d}; real effects found {true:3d} of 100; false discoveries {false:3d}; false discovery proportion {false / max(rej.sum(), 1):.3f}")
print(f"chance of at least one false alarm in 20 tests at 0.05: {1 - 0.95 ** 20:.3f}")
```

```output
no correction      : rejections  133; real effects found  92 of 100; false discoveries  41; false discovery proportion 0.308
Bonferroni         : rejections   16; real effects found  16 of 100; false discoveries   0; false discovery proportion 0.000
Benjamini-Hochberg : rejections   59; real effects found  55 of 100; false discoveries   4; false discovery proportion 0.068
chance of at least one false alarm in 20 tests at 0.05: 0.642
```

With no correction 41 of the 900 null hypotheses come out significant, so about 31% of all the "discoveries" are false. Bonferroni allows no false discoveries here but finds only 16 of the 100 real effects. Benjamini–Hochberg finds 55 real effects, more than three times as many, with a false discovery proportion of about 7%, close to its 5% target. Which to use depends on the cost of a false alarm: a drug approval needs family-wise control, a screen for candidates to study further is better served by the false discovery rate.

## 5. What a p-value is not

A p-value is P(data at least this extreme | H₀), not P(H₀ | data). Turning one into the other needs [Bayes' theorem](#/notebook-lab?lesson=math-bayes-theorem) and the **prior** share of tested hypotheses that are actually true. If only 10% of the drugs a field tests really work, and studies have 60% power, then among results with p < 0.05 a large share are false positives, far more than 5%. This is one reason many published findings fail to replicate.

A p-value also does not measure the size or importance of an effect. With enough data, a trivial effect becomes highly significant; with too little, an important one does not. The demo computes the share of false positives among significant results for different priors and powers, and shows a tiny effect turning "highly significant" in a huge sample.

::: math
\[ P(H_0 \text{ true} \mid p < \alpha) = \frac{\alpha\,(1 - \pi)}{\alpha\,(1 - \pi) + \text{power}\cdot\pi}, \qquad \pi = \text{prior share of real effects} \]
In code: compute the false-positive share among significant results for priors of 50%, 10% and 1% and powers of 0.8 and 0.35; check one case by simulation; then test a difference of 0.2 mmHg with 200,000 patients per group.
:::

Predict before running: if 10% of tested hypotheses are real and power is 0.35, what share of p < 0.05 results are false positives?

```python type
alpha = 0.05
for prior in (0.5, 0.1, 0.01):
    for power in (0.8, 0.35):
        fp = alpha * (1 - prior) / (alpha * (1 - prior) + power * prior)
        print(f"prior {prior:4.2f}, power {power:.2f}: share of significant results that are false {fp:.3f}")
reps = 200_000
real = rng.random(reps) < 0.1
sig = np.where(real, rng.random(reps) < 0.35, rng.random(reps) < alpha)
print(f"simulation (prior 0.1, power 0.35): {np.mean(~real[sig]):.3f}")
big_a = rng.normal(150, 9, 200_000); big_b = rng.normal(149.8, 9, 200_000)
res = stats.ttest_ind(big_a, big_b)
print(f"0.2 mmHg effect with 200,000 per group: difference {big_a.mean() - big_b.mean():.3f}, p = {res.pvalue:.2e}")
```

```output
prior 0.50, power 0.80: share of significant results that are false 0.059
prior 0.50, power 0.35: share of significant results that are false 0.125
prior 0.10, power 0.80: share of significant results that are false 0.360
prior 0.10, power 0.35: share of significant results that are false 0.562
prior 0.01, power 0.80: share of significant results that are false 0.861
prior 0.01, power 0.35: share of significant results that are false 0.934
simulation (prior 0.1, power 0.35): 0.566
0.2 mmHg effect with 200,000 per group: difference 0.193, p = 1.20e-11
```

When half of the tested hypotheses are real and power is 0.8, about 6% of significant results are false. When only 10% are real and power is 0.35, the share rises to about 56%: more than half of the "discoveries" are false, though each passed p < 0.05. With a 1% prior, almost all significant results are false. The simulation confirms the formula. Meanwhile, a 0.2 mmHg difference, clinically meaningless, gives a p-value of about 10⁻¹¹ with 200,000 patients per group. Report effect sizes with confidence intervals, not just p-values.

## Reference: hypothesis tests

- p-value = P(result at least as extreme | H₀); reject if p < α; failing to reject is not proof of H₀.
- Exact tests (binomial), permutation tests (shuffle labels; no distributional assumption), t-tests (formula); they agree for moderate samples.
- Type I error rate = α (null p-values are uniform); type II error = 1 − power, depends on effect size and n.
- m tests: P(any false alarm) = 1 − (1 − α)^m; Bonferroni/Holm control family-wise error, Benjamini–Hochberg the false discovery rate.
- P(H₀ | significant) depends on the prior and the power; significance is not importance.

As a transfer task, a website tests 12 versions of a button colour against the current one, each on 5,000 visitors, with a baseline click rate of 4%. Suppose none of the new colours really differs. Simulate the experiment, compute a p-value for each comparison with a two-proportion z-test, and report how often at least one colour looks "significant". Then apply Holm's method and Benjamini–Hochberg and repeat. Finally, give one colour a real lift from 4.0% to 4.6% and estimate how often each method finds it. The next lesson asks how large an effect is and whether a study can find it: effect size and power.
