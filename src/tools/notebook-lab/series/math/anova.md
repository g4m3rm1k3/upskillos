# ANOVA and experimental design

A farmer trials four fertilisers on 40 plots. A t-test compares two groups; with four, there are six pairs, and testing each at the 5% level gives a much higher chance of a false alarm somewhere. **Analysis of variance** (ANOVA) asks one question first: do the group means differ at all? It answers by splitting the total variation in the data into the part *between* groups and the part *within* them, the decomposition met in [descriptive statistics](#/notebook-lab?lesson=math-descriptive-statistics). If the groups differ only by chance, the between-group variation should be about what the within-group variation predicts; if it is much larger, the means really differ.

ANOVA is also the natural analysis for designed experiments, where the experimenter chooses the groups and how to assign units to them. This lesson builds one-way ANOVA from the sums of squares and shows it is a regression with dummy variables, shows why separate t-tests mislead, identifies which groups differ with **Tukey's** method, analyses a two-factor experiment with an **interaction**, and shows how **blocking** removes known sources of variation to make an experiment far more sensitive.

Prerequisites: [hypothesis tests](#/notebook-lab?lesson=math-hypothesis-tests), [multiple and polynomial regression](#/notebook-lab?lesson=math-multiple-regression) and [descriptive statistics](#/notebook-lab?lesson=math-descriptive-statistics). Run the demos in order: the first one imports the libraries the rest use.

## 1. One-way ANOVA from the sums of squares

With k groups of sizes nⱼ, means ȳⱼ and overall mean ȳ, the total sum of squares Σ(yᵢ − ȳ)² splits exactly into the **between-group** sum of squares SS_B = Σnⱼ(ȳⱼ − ȳ)² and the **within-group** sum of squares SS_W = ΣΣ(yᵢⱼ − ȳⱼ)². Dividing each by its degrees of freedom, k − 1 and N − k, gives mean squares, and their ratio F = MS_B/MS_W follows an F distribution with (k − 1, N − k) degrees of freedom if all group means are equal. A large F, and a small p-value, means the means differ.

The same test is a regression: code the groups with k − 1 dummy variables and test whether all the dummy coefficients are zero with the [F test for nested models](#/notebook-lab?lesson=math-multiple-regression). The F statistics are identical. The proportion of variation explained, η² = SS_B/SS_total, is ANOVA's R² and a measure of effect size.

::: math
\[ SS_T = SS_B + SS_W, \quad SS_B = \sum_j n_j(\bar y_j - \bar y)^2, \quad SS_W = \sum_j \sum_i (y_{ij} - \bar y_j)^2, \quad F = \frac{SS_B/(k - 1)}{SS_W/(N - k)}, \quad \eta^2 = \frac{SS_B}{SS_T} \]
In code: simulate yields from 10 plots for each of four fertilisers; compute the ANOVA table by hand, compare with `stats.f_oneway`, and reproduce the F statistic as a regression on dummy variables.
:::

Predict before running: will SS_B + SS_W equal SS_T exactly, or only approximately?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(97)
true_means = {"A": 50.0, "B": 52.0, "C": 55.0, "D": 51.0}
groups = {g: rng.normal(mu, 4, 10) for g, mu in true_means.items()}
allv = np.concatenate(list(groups.values()))
N, k = len(allv), len(groups)
grand = allv.mean()
ssb = sum(len(v) * (v.mean() - grand) ** 2 for v in groups.values())
ssw = sum(np.sum((v - v.mean()) ** 2) for v in groups.values())
sst = np.sum((allv - grand) ** 2)
F = (ssb / (k - 1)) / (ssw / (N - k))
p = stats.f.sf(F, k - 1, N - k)
print(pd.DataFrame({"SS": [ssb, ssw, sst], "df": [k - 1, N - k, N - 1], "MS": [ssb / (k - 1), ssw / (N - k), np.nan]}, index=["between", "within", "total"]).round(2).to_string())
print(f"SS_B + SS_W - SS_T = {ssb + ssw - sst:.2e}; F = {F:.3f}, p = {p:.4f}; eta^2 = {ssb / sst:.3f}")
print(f"scipy f_oneway: F = {stats.f_oneway(*groups.values()).statistic:.3f}")
labels = np.repeat(list(groups), 10)
X = np.column_stack([np.ones(N)] + [(labels == g).astype(float) for g in "BCD"])
beta, *_ = np.linalg.lstsq(X, allv, rcond=None)
rss1 = np.sum((allv - X @ beta) ** 2)
F_reg = ((sst - rss1) / 3) / (rss1 / (N - 4))
print(f"as a regression on dummies: F = {F_reg:.3f}; coefficients (B, C, D minus A) {np.round(beta[1:], 2).tolist()}")
```

```output
             SS  df     MS
between  161.94   3  53.98
within   593.49  36  16.49
total    755.44  39    NaN
SS_B + SS_W - SS_T = -1.14e-13; F = 3.274, p = 0.0320; eta^2 = 0.214
scipy f_oneway: F = 3.274
as a regression on dummies: F = 3.274; coefficients (B, C, D minus A) [3.6, 5.58, 2.56]
```

The between and within sums of squares add up to the total exactly, to rounding error: the decomposition is an algebraic identity. The F statistic is around 3 with a p-value below 0.05, so the fertilisers do not all give the same mean yield; η² says the fertiliser explains about a fifth of the variation between plots. scipy and the regression on dummy variables give the same F, and the dummy coefficients are each fertiliser's difference from A.

::: challenge One-way ANOVA [easy]
Write `one_way(groups)` taking a list of arrays and returning (F, p, eta_squared) for a one-way ANOVA, computed from the sums of squares.
```python starter
def one_way(groups):
    means = [np.mean(g) for g in groups]
    return float(np.var(means)), 1.0, 0.0
```
```python solution
def one_way(groups):
    groups = [np.asarray(g, float) for g in groups]
    allv = np.concatenate(groups)
    grand = allv.mean()
    k, N = len(groups), len(allv)
    ssb = sum(len(g) * (g.mean() - grand) ** 2 for g in groups)
    ssw = sum(np.sum((g - g.mean()) ** 2) for g in groups)
    F = (ssb / (k - 1)) / (ssw / (N - k))
    return F, stats.f.sf(F, k - 1, N - k), ssb / (ssb + ssw)
```
```python test
_F, _p, _e = one_way(list(groups.values()))
_ref = stats.f_oneway(*groups.values())
assert abs(_F - _ref.statistic) < 1e-9 and abs(_p - _ref.pvalue) < 1e-12, "Matches scipy."
_F2, _p2, _e2 = one_way([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
assert abs(_F2 - 27) < 1e-9 and abs(_e2 - 0.9) < 1e-12, "SS_B = 54, SS_W = 6."
"SUCCESS: You computed a one-way ANOVA."
```
Hint: SS_B uses group sizes times squared distances of group means from the grand mean; SS_W sums squared deviations within each group.
:::

## 2. Why not just run t-tests?

With k groups there are k(k − 1)/2 pairs. If all the group means are equal and each pair is tested at 5%, the chance that at least one pair comes out "significant" grows quickly with k: with six groups and fifteen pairs, it is far above 5%. The tests are not independent, since they share groups, so the exact figure is lower than 1 − 0.95¹⁵, but still several times the nominal rate. ANOVA's single F test keeps the false-alarm rate at exactly α when all means are equal.

The demo simulates experiments with six groups whose true means are identical, and compares the rate of false alarms from the F test with the rate of "at least one significant pair" from all fifteen t-tests.

::: math
\[ \binom k2 \text{ pairwise tests}, \qquad P(\text{any false alarm}) \le 1 - (1 - \alpha)^{\binom k2} \text{ (approximately, for independent tests)} \]
In code: simulate 4,000 experiments with six groups of 10 from the same normal distribution; count how often the ANOVA F test rejects at 5%, and how often at least one of the 15 pairwise t-tests does.
:::

Predict before running: with six identical groups, how often will at least one of the fifteen pairwise t-tests be significant?

```python type
reps, k6 = 4000, 6
f_rej = pair_rej = 0
pairs = [(i, j) for i in range(k6) for j in range(i + 1, k6)]
for _ in range(reps):
    data = rng.normal(0, 1, (k6, 10))
    f_rej += stats.f_oneway(*data).pvalue < 0.05
    pv = stats.ttest_ind(data[[i for i, _ in pairs]], data[[j for _, j in pairs]], axis=1).pvalue
    pair_rej += np.any(pv < 0.05)
print(f"six identical groups: ANOVA false alarms {f_rej / reps:.3f}; at least one of 15 t-tests significant {pair_rej / reps:.3f}")
print(f"independent-tests approximation 1 - 0.95^15 = {1 - 0.95 ** 15:.3f}")
```

```output
six identical groups: ANOVA false alarms 0.049; at least one of 15 t-tests significant 0.361
independent-tests approximation 1 - 0.95^15 = 0.537
```

The ANOVA F test rejects in about 5% of experiments, exactly its nominal rate. At least one of the fifteen pairwise t-tests is significant in about a third of experiments, even though every group is identical: an experimenter who tested all pairs would "find" a difference in one experiment in three. The approximation for independent tests, about 54%, overstates the problem because the pairwise tests share data, but the inflation is real.

## 3. Which groups differ? Tukey's method

A significant F test says the means are not all equal, but not which ones differ. **Tukey's honestly significant difference** (HSD) compares every pair while controlling the family-wise error rate: it uses the distribution of the *largest* standardised difference among k means, the studentised range distribution, so that the chance of any false difference across all pairs stays at α. It gives confidence intervals for every pairwise difference that hold simultaneously.

The demo applies Tukey's method to the fertiliser trial, using `scipy.stats.tukey_hsd`, and compares its intervals with unadjusted t intervals, which are narrower but do not hold jointly.

::: math
\[ \bar y_i - \bar y_j \pm \frac{q_{k,\,N-k,\,1-\alpha}}{\sqrt 2}\, \sqrt{MS_W\Big(\frac1{n_i} + \frac1{n_j}\Big)} \]
In code: run Tukey's HSD on the four fertilisers; print each pairwise difference with its Tukey interval and p-value, and list the pairs an unadjusted t-test would call significant.
:::

Predict before running: the true mean of C is 5 above A. Will Tukey's method find C significantly different from A?

```python type
names = list(groups)
res = stats.tukey_hsd(*groups.values())
ci = res.confidence_interval(0.95)
for i in range(4):
    for j in range(i + 1, 4):
        diff = groups[names[j]].mean() - groups[names[i]].mean()
        t_p = stats.ttest_ind(groups[names[j]], groups[names[i]]).pvalue
        print(f"{names[j]} - {names[i]}: difference {diff:+.2f}; Tukey 95% interval ({-ci.high[i, j]:+.2f}, {-ci.low[i, j]:+.2f}), p = {res.pvalue[i, j]:.3f}; unadjusted t-test p = {t_p:.3f}")
```

```output
B - A: difference +3.60; Tukey 95% interval (-1.29, +8.49), p = 0.213; unadjusted t-test p = 0.028
C - A: difference +5.58; Tukey 95% interval (+0.69, +10.47), p = 0.020; unadjusted t-test p = 0.008
D - A: difference +2.56; Tukey 95% interval (-2.33, +7.45), p = 0.502; unadjusted t-test p = 0.191
C - B: difference +1.98; Tukey 95% interval (-2.91, +6.87), p = 0.698; unadjusted t-test p = 0.272
D - B: difference -1.04; Tukey 95% interval (-5.93, +3.85), p = 0.939; unadjusted t-test p = 0.565
D - C: difference -3.02; Tukey 95% interval (-7.91, +1.87), p = 0.357; unadjusted t-test p = 0.163
```

Tukey's method finds a difference between C and A and lists the other pairs with their simultaneous intervals; most intervals include zero, so those pairs cannot be told apart with ten plots each. The unadjusted t-tests have smaller p-values for every pair, and they also call B − A significant (p = 0.028, against Tukey's 0.21), but they do not account for six comparisons being made. Reporting Tukey intervals tells the reader how large each difference might be, with an honest allowance for having looked at all of them.

## 4. Two factors and their interaction

Many experiments vary two factors at once: fertiliser and irrigation, temperature and pressure, drug and dose. A **factorial** design tries every combination, which is far more efficient than varying one factor at a time, and it reveals **interactions**, where the effect of one factor depends on the level of the other. Two-way ANOVA splits the variation into a main effect of each factor, their interaction, and residual error, each with its own F test.

For a balanced design (equal numbers in every cell), the sums of squares are computed from the cell, row and column means. The demo models a crop where fertiliser F2 helps a lot with irrigation but little without it: an interaction.

::: math
\[ SS_A = bn\sum_i (\bar y_{i\cdot} - \bar y)^2, \quad SS_B = an\sum_j (\bar y_{\cdot j} - \bar y)^2, \quad SS_{AB} = n\sum_{ij} (\bar y_{ij} - \bar y_{i\cdot} - \bar y_{\cdot j} + \bar y)^2 \]
In code: simulate a 2 × 3 factorial (irrigation no/yes × fertiliser F1, F2, F3) with 8 plots per cell and an interaction; compute the cell means and the two-way ANOVA table with F tests for both main effects and the interaction.
:::

Predict before running: if fertiliser F2's benefit appears only with irrigation, which F test will detect that?

```python type
a_lv, b_lv, reps_c = ["dry", "irrigated"], ["F1", "F2", "F3"], 8
effect = {("dry", "F1"): 40, ("dry", "F2"): 42, ("dry", "F3"): 41, ("irrigated", "F1"): 48, ("irrigated", "F2"): 58, ("irrigated", "F3"): 50}
cells = {key: rng.normal(mu, 3, reps_c) for key, mu in effect.items()}
y_all = np.concatenate(list(cells.values()))
gm = y_all.mean()
cell_mean = {key: v.mean() for key, v in cells.items()}
row_mean = {a: np.mean([cell_mean[(a, b)] for b in b_lv]) for a in a_lv}
col_mean = {b: np.mean([cell_mean[(a, b)] for a in a_lv]) for b in b_lv}
ss_a = len(b_lv) * reps_c * sum((row_mean[a] - gm) ** 2 for a in a_lv)
ss_b = len(a_lv) * reps_c * sum((col_mean[b] - gm) ** 2 for b in b_lv)
ss_ab = reps_c * sum((cell_mean[(a, b)] - row_mean[a] - col_mean[b] + gm) ** 2 for a in a_lv for b in b_lv)
ss_e = sum(np.sum((v - v.mean()) ** 2) for v in cells.values())
df = {"irrigation": 1, "fertiliser": 2, "interaction": 2, "error": len(y_all) - 6}
ss = {"irrigation": ss_a, "fertiliser": ss_b, "interaction": ss_ab, "error": ss_e}
mse = ss_e / df["error"]
print(pd.DataFrame({a: [cell_mean[(a, b)] for b in b_lv] for a in a_lv}, index=b_lv).round(1).T.to_string())
for term in ("irrigation", "fertiliser", "interaction"):
    Fv = (ss[term] / df[term]) / mse
    print(f"{term:12s}: SS {ss[term]:8.1f}, df {df[term]}, F {Fv:7.2f}, p {stats.f.sf(Fv, df[term], df['error']):.2e}")
print(f"check: SS terms add to the total: {abs(ss_a + ss_b + ss_ab + ss_e - np.sum((y_all - gm) ** 2)) < 1e-8}")
```

```output
             F1    F2    F3
dry        39.8  42.7  40.4
irrigated  49.3  59.3  50.6
irrigation  : SS   1753.5, df 1, F  142.86, p 4.22e-15
fertiliser  : SS    386.5, df 2, F   15.74, p 7.90e-06
interaction : SS    123.1, df 2, F    5.01, p 1.11e-02
check: SS terms add to the total: True
```

The cell means show the pattern: without irrigation the three fertilisers give similar yields; with irrigation F2 is far ahead. All three F tests are significant. Irrigation has a large main effect; fertiliser has a main effect too, but it is driven entirely by the irrigated plots; and the interaction test confirms that the fertiliser effect depends on irrigation. Reporting "F2 raises yield by about 4" (its main effect) would mislead a farmer without irrigation, who would gain almost nothing.

::: challenge The interaction sum of squares [medium]
Write `interaction_ss(cell_means, n)` where `cell_means` is a 2-D numpy array of cell means (rows = levels of factor A, columns = levels of B) from a balanced design with n observations per cell. Return n Σ(ȳᵢⱼ − ȳᵢ· − ȳ·ⱼ + ȳ)².
```python starter
def interaction_ss(cell_means, n):
    m = np.asarray(cell_means, float)
    return n * np.sum((m - m.mean()) ** 2)
```
```python solution
def interaction_ss(cell_means, n):
    m = np.asarray(cell_means, float)
    rows = m.mean(axis=1, keepdims=True)
    cols = m.mean(axis=0, keepdims=True)
    return float(n * np.sum((m - rows - cols + m.mean()) ** 2))
```
```python test
_cm = np.array([[cell_mean[(a, b)] for b in b_lv] for a in a_lv])
assert abs(interaction_ss(_cm, reps_c) - ss_ab) < 1e-8, "Matches the demo."
assert interaction_ss([[1, 2, 3], [11, 12, 13]], 5) < 1e-12, "Parallel profiles: no interaction."
assert abs(interaction_ss([[0, 0], [0, 4]], 2) - 8.0) < 1e-12, "One cell out of line."
"SUCCESS: You measured an interaction."
```
Hint: Subtract the row mean and the column mean from each cell and add back the grand mean; square, sum and multiply by n.
:::

## 5. Blocking: removing known variation

Experimental units often differ in ways that have nothing to do with the treatments: plots differ in soil, patients in age, batches of raw material in quality. That variation ends up in the error term, making treatment differences harder to see. A **randomised block design** groups similar units into blocks, a field divided into strips with similar soil, and assigns every treatment once within each block, at random. The analysis then removes the block-to-block variation from the error, adding a block term to the ANOVA.

The gain can be large. The demo puts four fertilisers on a field with strong soil differences between six strips and compares the analysis that ignores the strips with the block analysis, on the same data, and then estimates the power of each over many simulated experiments.

::: math
\[ y_{ij} = \mu + \tau_i + \beta_j + \varepsilon_{ij}, \qquad SS_T = SS_{\text{treatment}} + SS_{\text{block}} + SS_E \]
In code: simulate 6 blocks (soil strips) with block effects of sd 6 and 4 fertilisers with true means differing by up to 4.5, error sd 2; compute the one-way F test ignoring blocks and the randomised block F test; then repeat 2,000 times and compare the power of the two analyses.
:::

Predict before running: on the same data, which analysis gives the larger F statistic for the fertilisers?

```python type
def block_experiment():
    blocks = rng.normal(0, 6, 6)
    treat = np.array([0.0, 2.0, 4.5, 1.5])
    return treat[:, None] + blocks[None, :] + rng.normal(0, 2, (4, 6)) + 50
def analyses(y):
    t_, b_ = y.shape
    gm = y.mean()
    ss_t = b_ * np.sum((y.mean(axis=1) - gm) ** 2)
    ss_bk = t_ * np.sum((y.mean(axis=0) - gm) ** 2)
    ss_tot = np.sum((y - gm) ** 2)
    df_e1 = t_ * b_ - t_
    F1 = (ss_t / (t_ - 1)) / ((ss_tot - ss_t) / df_e1)
    df_e2 = (t_ - 1) * (b_ - 1)
    F2 = (ss_t / (t_ - 1)) / ((ss_tot - ss_t - ss_bk) / df_e2)
    return F1, stats.f.sf(F1, t_ - 1, df_e1), F2, stats.f.sf(F2, t_ - 1, df_e2)
y = block_experiment()
F1, p1, F2, p2 = analyses(y)
print(f"one experiment: ignoring blocks F = {F1:.2f}, p = {p1:.3f}; with blocks F = {F2:.2f}, p = {p2:.2e}")
pw1 = pw2 = 0
for _ in range(2000):
    _, p1, _, p2 = analyses(block_experiment())
    pw1 += p1 < 0.05; pw2 += p2 < 0.05
print(f"power over 2,000 experiments: ignoring blocks {pw1 / 2000:.3f}; randomised block analysis {pw2 / 2000:.3f}")
```

```output
one experiment: ignoring blocks F = 0.30, p = 0.823; with blocks F = 1.86, p = 1.80e-01
power over 2,000 experiments: ignoring blocks 0.027; randomised block analysis 0.818
```

On the same data, ignoring the strips leaves the large soil differences in the error term: the F statistic is about 0.3 and the fertilisers look indistinguishable. The block analysis removes the strip-to-strip variation, and the F statistic is about six times larger, though this particular experiment was unlucky and still falls short of significance. Over 2,000 simulated experiments the difference is stark: ignoring the blocks detects the fertiliser differences about 3% of the time, while the block analysis detects them about 82% of the time. Blocking costs nothing but planning, and it can matter more than doubling the number of plots.

## Reference: ANOVA and experimental design

- One-way: SS_T = SS_B + SS_W; F = (SS_B/(k − 1))/(SS_W/(N − k)); η² = SS_B/SS_T; identical to regression on k − 1 dummies.
- Many pairwise t-tests inflate false alarms (a third of experiments with six identical groups); ANOVA's F test keeps α.
- Tukey's HSD: simultaneous intervals and adjusted p-values for all pairs.
- Two-way factorial: main effects, interaction and error; an interaction means a main effect can mislead.
- Randomised blocks remove known nuisance variation from the error, often raising power dramatically.

As a transfer task, a bakery tests three oven temperatures and two flour types, baking four loaves for each combination, and measures loaf height. Simulate data in which temperature matters, flour matters only at the highest temperature, and loaves baked on different days vary (use days as blocks). Analyse it with a two-way ANOVA, then with day included as a block, and use Tukey's method to compare the temperatures. Explain what you would tell the baker. The next lesson asks how to design experiments so that such conclusions are trustworthy: designing experiments.
