# Effect size and power

A p-value answers "is there an effect?" but not "how big is it?" or "could this study have found it?". Those two questions matter more. An **effect size** measures how large a difference or association is, in units that mean something: millimetres of mercury, percentage points, or standard deviations. The **power** of a study is the probability that it will detect an effect of a given size, if one exists. A study with low power is likely to miss real effects, and, less obviously, when it does find one, it is likely to exaggerate it.

[Hypothesis tests](#/notebook-lab?lesson=math-hypothesis-tests) showed a trial with only 50% power missing a real drug effect. This lesson measures effects properly, with standardised differences and with the risk measures used in medicine. It computes power by formula and by simulation, plans the sample size a study needs before it starts, shows how significant results from underpowered studies overstate effects (the **winner's curse**), and uses **equivalence tests** to show that an effect is too small to matter, something an ordinary test can never do.

Prerequisites: [hypothesis tests](#/notebook-lab?lesson=math-hypothesis-tests) and [confidence intervals](#/notebook-lab?lesson=math-confidence-intervals). Run the demos in order: the first one imports the libraries the rest use.

## 1. Measuring effects

The raw difference in means is the most interpretable effect size when the units mean something: a drug lowers blood pressure by 4 mmHg. To compare effects across studies that use different scales, **Cohen's d** divides the difference by the pooled standard deviation: d = (x̄₁ − x̄₂)/s_pooled. By Cohen's rough guide, d = 0.2 is small, 0.5 medium and 0.8 large. A d of 0.5 means the average treated person scores higher than about 69% of the untreated group.

For yes/no outcomes, three measures are common and easily confused. The **risk difference** (absolute) is p₁ − p₂; the **relative risk** is p₁/p₂; the **odds ratio** is [p₁/(1 − p₁)]/[p₂/(1 − p₂)]. A headline saying a food "doubles the risk" of a disease (relative risk 2) sounds alarming, but if the baseline risk is 1 in 10,000, the absolute increase is 1 in 10,000. The **number needed to treat**, 1/|risk difference|, says how many people must be treated for one to benefit.

::: math
\[ d = \frac{\bar x_1 - \bar x_2}{s_p},\ s_p = \sqrt{\frac{(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2}{n_1 + n_2 - 2}}; \qquad RR = \frac{p_1}{p_2},\ OR = \frac{p_1/(1 - p_1)}{p_2/(1 - p_2)},\ NNT = \frac1{|p_1 - p_2|} \]
In code: compute Cohen's d for a simulated blood-pressure trial and the fraction of the control group below the average treated patient; then compute the risk difference, relative risk, odds ratio and NNT for a rare and a common outcome.
:::

Predict before running: a treatment cuts a 2% risk to 1%. How many people must be treated to prevent one case?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(71)
control = rng.normal(150, 9, 200)
treated = rng.normal(145.5, 9, 200)
def cohens_d(a, b):
    na, nb = len(a), len(b)
    sp = math.sqrt(((na - 1) * np.var(a, ddof=1) + (nb - 1) * np.var(b, ddof=1)) / (na + nb - 2))
    return (np.mean(a) - np.mean(b)) / sp
d = cohens_d(control, treated)
print(f"difference {control.mean() - treated.mean():.2f} mmHg; Cohen's d {d:.3f}; control patients above the average treated patient: {np.mean(control > treated.mean()):.3f} (normal theory {stats.norm.cdf(d):.3f})")
for label, p_treat, p_ctrl in (("rare outcome", 0.01, 0.02), ("common outcome", 0.30, 0.40)):
    rd = p_treat - p_ctrl
    rr = p_treat / p_ctrl
    orr = (p_treat / (1 - p_treat)) / (p_ctrl / (1 - p_ctrl))
    print(f"{label:15s}: risk difference {rd:+.3f}, relative risk {rr:.3f}, odds ratio {orr:.3f}, NNT {1 / abs(rd):.0f}")
```

```output
difference 3.69 mmHg; Cohen's d 0.454; control patients above the average treated patient: 0.660 (normal theory 0.675)
rare outcome   : risk difference -0.010, relative risk 0.500, odds ratio 0.495, NNT 100
common outcome : risk difference -0.100, relative risk 0.750, odds ratio 0.643, NNT 10
```

In this sample the drug lowers pressure by about 3.7 mmHg (the true effect was 4.5), a Cohen's d of about 0.45, a small-to-medium effect: about 66% of control patients have higher pressure than the average treated patient, close to Φ(d) ≈ 0.675. For the rare outcome, halving a 2% risk is a relative risk of 0.5 but only a 1-point absolute reduction: 100 people must be treated to prevent one case. For the common outcome, the relative risk of 0.75 sounds weaker, but the absolute reduction is 10 points and only 10 people need treating per case prevented. The odds ratio is close to the relative risk only when the outcome is rare.

::: challenge Cohen's d [easy]
Write `cohen_d(a, b)` returning the standardised mean difference (mean(a) − mean(b))/s_pooled, with the pooled standard deviation computed from the two sample variances (ddof = 1) weighted by their degrees of freedom.
```python starter
def cohen_d(a, b):
    return (np.mean(a) - np.mean(b)) / np.std(np.concatenate([a, b]))
```
```python solution
def cohen_d(a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    na, nb = len(a), len(b)
    sp = math.sqrt(((na - 1) * a.var(ddof=1) + (nb - 1) * b.var(ddof=1)) / (na + nb - 2))
    return (a.mean() - b.mean()) / sp
```
```python test
assert abs(cohen_d(control, treated) - d) < 1e-12, "The trial data."
assert abs(cohen_d([1, 2, 3], [4, 5, 6]) + 3.0) < 1e-12, "Means differ by 3, pooled sd 1."
assert abs(cohen_d([0, 2, 4, 6], [1, 3]) - (3 - 2) / math.sqrt((3 * 20 / 3 + 1 * 2) / 4)) < 1e-12, "Unequal group sizes."
"SUCCESS: You computed a standardised effect size."
```
Hint: The pooled variance is ((n₁ − 1)s₁² + (n₂ − 1)s₂²)/(n₁ + n₂ − 2); take its square root.
:::

## 2. Power: formula and simulation

Power is the probability of rejecting H₀ when a particular effect is real. For a two-sample comparison with n per group and standardised effect d, the test statistic is approximately normal with mean d√(n/2), so the power at significance level α is about Φ(d√(n/2) − z_{1−α/2}). Power rises with the effect size, with the sample size, and with a more lenient α.

Simulation gives the same answer without approximations: generate many data sets with the assumed effect, run the planned test on each, and count the rejections. It is the safest way to compute power for complicated designs or unusual tests. The demo compares the formula with simulated t-tests across sample sizes for a medium effect.

::: math
\[ \text{power} \approx \Phi\Big(d\sqrt{\tfrac n2} - z_{1-\alpha/2}\Big) \]
In code: for d = 0.5 and n per group from 10 to 100, compute the power by the formula and by simulating 4,000 trials with Welch t-tests, and draw the power curve.
:::

Predict before running: with 20 patients per group and a medium effect (d = 0.5), what is the power?

```python type
def power_formula(d, n, alpha=0.05):
    return stats.norm.cdf(d * math.sqrt(n / 2) - stats.norm.ppf(1 - alpha / 2))
def power_sim(d, n, reps=4000, alpha=0.05):
    a = rng.normal(0, 1, (reps, n)); b = rng.normal(d, 1, (reps, n))
    return np.mean(stats.ttest_ind(a, b, axis=1, equal_var=False).pvalue < alpha)
ns = [10, 20, 40, 64, 100]
for n_ in ns:
    print(f"n = {n_:3d} per group: power formula {power_formula(0.5, n_):.3f}, simulated {power_sim(0.5, n_):.3f}")
grid = np.arange(5, 151)
plt.plot(grid, [power_formula(0.5, g) for g in grid], label="d = 0.5")
plt.plot(grid, [power_formula(0.3, g) for g in grid], label="d = 0.3")
plt.axhline(0.8, color="gray", linestyle="--"); plt.xlabel("n per group"); plt.ylabel("power"); plt.legend(); plt.show()
```

```output
n =  10 per group: power formula 0.200, simulated 0.178
n =  20 per group: power formula 0.352, simulated 0.334
n =  40 per group: power formula 0.609, simulated 0.608
n =  64 per group: power formula 0.807, simulated 0.798
n = 100 per group: power formula 0.942, simulated 0.941
```

With 20 per group, a medium effect is detected only about a third of the time. Power reaches about 0.8 at 64 per group and about 0.94 at 100. The formula slightly overstates power for very small samples, where the t distribution's heavier tails matter, and the simulation is the more accurate there; from about 40 per group the two agree closely. For a smaller effect, d = 0.3, the curve rises much more slowly: 150 per group gives only about 0.74.

## 3. Planning a sample size

Inverting the power formula gives the sample size needed: to detect effect d with power 1 − β at level α, n per group ≈ 2(z_{1−α/2} + z_{1−β})²/d². For the conventional 80% power and α = 0.05, this is about 15.7/d²: 63 per group for d = 0.5, 175 for d = 0.3, and 393 for d = 0.2. Because n grows like 1/d², halving the effect quadruples the study.

The hard part is choosing d. It should be the smallest effect that would matter in practice, the **minimal clinically important difference**, not an optimistic guess from a small pilot study. Funding bodies and ethics committees require such calculations, because a study too small to answer its question wastes the participants' time and the money spent.

::: math
\[ n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2}{d^2} \]
In code: compute the sample size per group for 80% and 90% power at d = 0.2, 0.3, 0.5 and 0.8, check one case by simulation, and convert a minimal important difference of 5 mmHg with sd 12 mmHg into a sample size.
:::

Predict before running: how many patients per group are needed to detect a 5 mmHg difference (sd 12) with 80% power?

```python type
def n_per_group(d, power=0.8, alpha=0.05):
    return math.ceil(2 * (stats.norm.ppf(1 - alpha / 2) + stats.norm.ppf(power)) ** 2 / d ** 2)
for d_ in (0.2, 0.3, 0.5, 0.8):
    print(f"d = {d_}: n per group for 80% power {n_per_group(d_):4d}, for 90% power {n_per_group(d_, 0.9):4d}")
print(f"check by simulation, d = 0.5 with {n_per_group(0.5)} per group: power {power_sim(0.5, n_per_group(0.5), reps=6000):.3f}")
d_bp = 5 / 12
print(f"5 mmHg with sd 12: d = {d_bp:.3f}, n per group {n_per_group(d_bp)}")
```

```output
d = 0.2: n per group for 80% power  393, for 90% power  526
d = 0.3: n per group for 80% power  175, for 90% power  234
d = 0.5: n per group for 80% power   63, for 90% power   85
d = 0.8: n per group for 80% power   25, for 90% power   33
check by simulation, d = 0.5 with 63 per group: power 0.798
5 mmHg with sd 12: d = 0.417, n per group 91
```

For 80% power, a large effect (d = 0.8) needs 25 per group, a medium one 63, a small one (d = 0.2) 393; for 90% power each figure grows by about a third. The simulation with 63 per group gives power close to 0.8, confirming the formula (a t-test needs one or two more people than the normal approximation). A 5 mmHg minimal difference with a standard deviation of 12 mmHg is d ≈ 0.42 and needs about 91 patients per group.

::: challenge Sample size for a two-group study [medium]
Write `sample_size(diff, sd, power=0.8, alpha=0.05)` returning the number of participants needed per group to detect a raw difference `diff` in means, with outcome standard deviation `sd`, using n = ⌈2(z_{1−α/2} + z_{power})²/d²⌉ with d = diff/sd.
```python starter
def sample_size(diff, sd, power=0.8, alpha=0.05):
    return math.ceil((sd / diff) ** 2)
```
```python solution
def sample_size(diff, sd, power=0.8, alpha=0.05):
    d_ = diff / sd
    zsum = stats.norm.ppf(1 - alpha / 2) + stats.norm.ppf(power)
    return math.ceil(2 * zsum ** 2 / d_ ** 2)
```
```python test
assert sample_size(5, 12) == n_per_group(5 / 12), "The blood-pressure example."
assert sample_size(1, 2) == 63, "d = 0.5 needs 63 per group."
assert sample_size(1, 2, power=0.9) == 85, "90% power needs more."
assert sample_size(2, 2, alpha=0.01) == 24, "A large effect at the 1% level."
"SUCCESS: You planned a study's size."
```
Hint: Convert to d = diff/sd first; z values come from `stats.norm.ppf`.
:::

## 4. The winner's curse: significant results exaggerate

When a study has low power, the results that reach significance are not a fair sample of all results: they are the ones where chance happened to push the estimate up. So among underpowered studies, the significant ones systematically overestimate the true effect, a **type M (magnitude) error**, and occasionally get the sign wrong, a **type S error**. A small trial reports a dramatic effect; a larger follow-up finds a much smaller one. This **winner's curse** explains part of the "decline effect" seen when findings are replicated.

The demo simulates many small and large studies of a true effect d = 0.2, keeps only the significant ones, as a journal that publishes only significant results would, and compares their average estimate with the truth.

::: math
\[ \text{exaggeration ratio} = \frac{E[\,|\hat d|\ \mid \text{significant}\,]}{d}, \qquad \text{type S rate} = P(\operatorname{sign}(\hat d) \ne \operatorname{sign}(d) \mid \text{significant}) \]
In code: simulate 20,000 studies with 20 per group and 20,000 with 400 per group, true d = 0.2; for each size, find the power, the average estimated effect among significant studies, the exaggeration ratio and the fraction of significant results with the wrong sign.
:::

Predict before running: in the small studies, how much larger than the true 0.2 is the average significant estimate?

```python type
true_d = 0.2
for n_ in (20, 400):
    reps = 20_000
    a = rng.normal(0, 1, (reps, n_)); b = rng.normal(true_d, 1, (reps, n_))
    est = b.mean(axis=1) - a.mean(axis=1)
    p = stats.ttest_ind(b, a, axis=1).pvalue
    sig = p < 0.05
    print(f"n = {n_:3d} per group: power {sig.mean():.3f}; mean estimate, all studies {est.mean():.3f}; significant only {est[sig].mean():.3f}; "
          f"exaggeration {np.abs(est[sig]).mean() / true_d:.2f}x; wrong sign among significant {np.mean(est[sig] < 0):.3f}")
```

```output
n =  20 per group: power 0.093; mean estimate, all studies 0.196; significant only 0.675; exaggeration 3.77x; wrong sign among significant 0.058
n = 400 per group: power 0.803; mean estimate, all studies 0.199; significant only 0.224; exaggeration 1.12x; wrong sign among significant 0.000
```

Across all studies the estimates are unbiased: both sizes average about 0.2. But with 20 per group, power is only about 9%, and the studies that reach significance report an average effect of about 0.68; measured by size, they exaggerate the truth nearly fourfold, and about 6% of them point in the wrong direction. With 400 per group, power is about 81%, and the significant estimates average about 0.22, barely exaggerated. A surprising result from a small study deserves suspicion for this reason alone.

## 5. Showing an effect is negligible: equivalence tests

A non-significant result does not show that there is no effect. To show that an effect is too small to matter, define a margin ±Δ of differences that would be unimportant, and test whether the true difference lies inside it. The **two one-sided tests** (TOST) procedure does this: test H₀: difference ≤ −Δ and H₀: difference ≥ +Δ separately, each at level α; if both are rejected, conclude **equivalence**. Equivalently, the 90% confidence interval for the difference lies entirely inside (−Δ, +Δ).

Generic drugs are approved this way: they must be shown equivalent to the brand-name drug within a set margin, not merely "not significantly different". The demo compares a generic with a brand-name drug, once in a small study and once in a large one.

::: math
\[ \text{equivalence at level } \alpha \iff \Big(\hat\Delta - t_{1-\alpha}\,\text{SE},\ \hat\Delta + t_{1-\alpha}\,\text{SE}\Big) \subset (-\Delta, +\Delta) \]
In code: with an equivalence margin of ±3 mmHg and a true difference of 0.5 mmHg, simulate a study with 15 per group and one with 1,500 per group; for each, report the ordinary t-test p-value, the 90% interval and the TOST conclusion.
:::

Predict before running: can the small study conclude equivalence, whatever its t-test says?

```python type
margin, true_diff = 3.0, 0.5
def tost(a, b, margin, alpha=0.05):
    diff = b.mean() - a.mean()
    se = math.sqrt(a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b))
    df = len(a) + len(b) - 2
    t_crit = stats.t.ppf(1 - alpha, df)
    lo, hi = diff - t_crit * se, diff + t_crit * se
    return diff, lo, hi, (lo > -margin) and (hi < margin)
for n_ in (15, 1500):
    brand = rng.normal(140, 10, n_)
    generic = rng.normal(140 + true_diff, 10, n_)
    diff, lo, hi, equiv = tost(brand, generic, margin)
    p = stats.ttest_ind(generic, brand).pvalue
    print(f"n = {n_:3d}: difference {diff:+.2f}, t-test p {p:.3f}; 90% interval ({lo:+.2f}, {hi:+.2f}); equivalent within +/-{margin}: {equiv}")
```

```output
n =  15: difference +6.85, t-test p 0.015; 90% interval (+2.33, +11.36); equivalent within +/-3.0: False
n = 1500: difference +0.24, t-test p 0.503; 90% interval (-0.36, +0.85); equivalent within +/-3.0: True
```

The small study's 90% interval is about ±4.5 mmHg wide around its estimate, extending well beyond the ±3 margin: whatever its t-test says, it cannot rule out an important difference, so it cannot claim equivalence. With true differences this small, a study of 15 per group usually finds nothing significant, and a reader who took that as proof of no difference would be wrong. This run was unlucky the other way: it estimated a difference of 6.85 mmHg with p = 0.015, a false alarm about the size of the effect, just like the winner's curse in section 4. The large study's interval is narrow and lies entirely inside the margin, so it establishes equivalence, although its estimate of the difference, 0.24 mmHg, is not exactly zero. Absence of evidence is not evidence of absence; equivalence needs a study with enough precision to exclude the differences that matter.

## Reference: effect size and power

- Effect sizes: raw difference (interpretable units); Cohen's d = difference/pooled sd (0.2, 0.5, 0.8); risk difference, relative risk, odds ratio, NNT = 1/|RD|.
- Power ≈ Φ(d√(n/2) − z_{1−α/2}); simulate for exact or complex designs.
- n per group ≈ 2(z_{1−α/2} + z_{1−β})²/d² ≈ 15.7/d² for 80% power; plan for the smallest important effect.
- Underpowered significant results exaggerate effects (type M) and sometimes flip their sign (type S).
- Equivalence (TOST): the 90% interval for the difference lies inside the margin ±Δ.

As a transfer task, a school wants to test whether a new reading programme improves scores, which have standard deviation 15 points; the smallest improvement worth the cost is 4 points. Compute the number of pupils per group for 80% and 90% power. Then suppose only 40 pupils per group are available: compute the power, simulate 10,000 such studies with a true effect of 4 points, and report the average estimated effect among the significant ones. Explain what the school should conclude if its small study finds an improvement of 9 points with p = 0.03. The next lesson studies how strongly two variables move together: correlation.
