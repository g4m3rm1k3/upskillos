# Designing experiments

The analysis of an experiment can only be as good as its design. No statistical method can rescue a study in which the sicker patients got the new drug, the measurements were taken by someone who knew which treatment each plot received, or two factors were always changed together so their effects cannot be separated. **Experimental design** is the planning that makes the analysis trustworthy: deciding which units get which treatment, which combinations of factors to run, how many units to use, and how to keep the people measuring the outcome from influencing it.

[ANOVA](#/notebook-lab?lesson=math-anova) analysed designed experiments, including blocked ones. This lesson is about the design itself. It shows how letting someone choose who gets a treatment creates bias, and how **randomisation** removes it. It shows why a study needs a **control group** and why measurements should be **blinded**, why **factorial** designs beat changing one factor at a time, how **fractional factorial** designs save runs at the price of **aliasing** effects together, and how measuring a baseline covariate makes an experiment more precise.

Prerequisites: [ANOVA and experimental design](#/notebook-lab?lesson=math-anova), [multiple and polynomial regression](#/notebook-lab?lesson=math-multiple-regression) and [effect size and power](#/notebook-lab?lesson=math-effect-size-and-power). Run the demos in order: the first one imports the libraries the rest use.

## 1. Randomisation removes selection bias

Suppose doctors decide which patients receive a new treatment, and, trying to help, they give it to the patients who seem most able to benefit, who tend to be healthier to begin with. Healthier patients recover better anyway, so the treated group does better even if the treatment does nothing. The treatment effect is **confounded** with the doctors' choice. Any rule for assigning treatments that is related to the outcome produces this kind of bias, and often nobody can tell how large it is.

**Randomisation**, assigning treatments by a chance mechanism, breaks every such link at once, including links to factors nobody thought of. On average the groups are balanced on everything, measured or not, so the difference in outcomes estimates the treatment effect without bias. It also justifies the analysis: a [permutation test](#/notebook-lab?lesson=math-hypothesis-tests) is valid precisely because the labels were assigned at random.

::: math
\[ \text{chosen allocation: } E[\bar y_T - \bar y_C] = \tau + (\text{difference in baseline health}) \ne \tau; \qquad \text{random allocation: } E[\bar y_T - \bar y_C] = \tau \]
In code: simulate 2,000 trials of 200 patients with a treatment that truly adds 2 points to a recovery score; compare doctor-chosen allocation (healthier patients more likely to be treated) with random allocation, reporting the average estimated effect and the baseline imbalance.
:::

Predict before running: if the treatment's true effect is 2 points, what will doctor-chosen allocation estimate on average?

```python type
import math
import itertools
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(101)
tau = 2.0
est_chosen, est_random, imb_chosen, imb_random = [], [], [], []
for _ in range(2000):
    health = rng.normal(0, 1, 200)
    p_treat = 1 / (1 + np.exp(-1.5 * health))
    chosen = rng.random(200) < p_treat
    randomised = rng.permutation(np.repeat([True, False], 100))
    for alloc, est, imb in ((chosen, est_chosen, imb_chosen), (randomised, est_random, imb_random)):
        y = 50 + 4 * health + tau * alloc + rng.normal(0, 3, 200)
        est.append(y[alloc].mean() - y[~alloc].mean())
        imb.append(health[alloc].mean() - health[~alloc].mean())
for name, est, imb in (("doctor-chosen", est_chosen, imb_chosen), ("randomised", est_random, imb_random)):
    print(f"{name:13s}: mean estimated effect {np.mean(est):.2f} (true {tau}); sd {np.std(est):.2f}; mean baseline health gap {np.mean(imb):+.3f}")
```

```output
doctor-chosen: mean estimated effect 6.24 (true 2.0); sd 0.65; mean baseline health gap +1.059
randomised   : mean estimated effect 1.97 (true 2.0); sd 0.71; mean baseline health gap -0.007
```

With doctor-chosen allocation, the treated patients are healthier at the start by about one standard deviation on average, and the estimated effect averages about 6 points, three times the true 2. The bias is built into the design and no amount of data removes it. With random allocation the baseline gap averages zero and the estimate averages the true 2 points. Randomisation does not make every single trial balanced, but it makes imbalance a matter of chance, which the standard error and p-value already account for.

## 2. Control groups and blinding

A study that measures patients before and after treatment, with no comparison group, cannot separate the treatment's effect from everything else that changed: natural recovery, [regression to the mean](#/notebook-lab?lesson=math-joint-distributions) when patients enrol because their symptoms are at a peak, and the placebo effect of being treated at all. A **control group**, treated identically except for the active ingredient, experiences all of these too, so the difference between groups isolates the treatment.

**Blinding** protects against a different bias. If the person rating the outcome knows which group a patient is in, their hopes can shift the ratings, slightly but systematically. In a **double-blind** trial neither the patients nor the assessors know the allocation. The demo shows both problems: a before–after comparison that credits the treatment with natural improvement, and an unblinded assessor who adds a small bias to treated patients' scores.

::: math
\[ \text{before–after: } \bar y_{\text{after}} - \bar y_{\text{before}} = \tau + \text{natural change} + \text{regression to the mean}; \qquad \text{controlled: } \bar y_T - \bar y_C = \tau \]
In code: simulate 2,000 trials where patients enrol when a symptom score is high (above 70), the treatment truly lowers the score by 3, and scores drift back towards the average anyway; compare the before–after estimate with the controlled estimate; then let an unblinded assessor shift treated scores by 1.5 points.
:::

Predict before running: the treatment lowers symptoms by 3 points. How large an effect will the before–after comparison report?

```python type
before_after, controlled, unblinded = [], [], []
for _ in range(2000):
    true_level = rng.normal(60, 8, 2000)
    score1 = true_level + rng.normal(0, 6, 2000)
    enrolled = score1 > 70
    t_lvl, s1 = true_level[enrolled][:200], score1[enrolled][:200]
    treat = rng.permutation(np.arange(len(s1)) % 2 == 0)
    score2 = t_lvl + rng.normal(0, 6, len(s1)) - 3.0 * treat
    before_after.append(np.mean(s1[treat] - score2[treat]))
    controlled.append(score2[~treat].mean() - score2[treat].mean())
    rated = score2 - 1.5 * treat
    unblinded.append(rated[~treat].mean() - rated[treat].mean())
print(f"before-after reduction in treated patients: {np.mean(before_after):.2f} points (true effect 3)")
print(f"randomised controlled comparison: {np.mean(controlled):.2f} points")
print(f"controlled but unblinded assessor: {np.mean(unblinded):.2f} points")
```

```output
before-after reduction in treated patients: 8.50 points (true effect 3)
randomised controlled comparison: 3.00 points
controlled but unblinded assessor: 4.50 points
```

The before–after comparison reports a reduction of about 8.5 points, nearly three times the true 3, because patients enrolled when their scores were unusually high and those scores would have fallen anyway. The randomised comparison with a control group recovers about 3 points. When the assessor knows the allocation and shades treated patients' scores by 1.5 points, the controlled estimate is inflated by exactly that amount, to about 4.5. Neither error can be detected from the data alone; only the design prevents them.

## 3. Factorial designs beat one factor at a time

To find the best settings of several factors, a natural approach is to vary one factor at a time (OFAT): find the best temperature with pressure fixed, then the best pressure at that temperature. This uses runs inefficiently, since each run informs only one comparison, and it can miss the best combination entirely when the factors interact. A **2ᵏ factorial design** runs every combination of k factors at two levels (coded −1 and +1). Every run contributes to the estimate of every effect: the **main effect** of a factor is the average response at its high level minus the average at its low level, and **interaction** effects are found the same way from products of the codes.

With 3 factors, 8 runs estimate 3 main effects, 3 two-factor interactions and the three-factor interaction, each using all 8 runs. The demo uses a chemical yield that depends on temperature, pressure and catalyst, with a temperature–catalyst interaction.

::: math
\[ \text{effect of a column } c = \frac{\sum_{i: c_i = +1} y_i}{n/2} - \frac{\sum_{i: c_i = -1} y_i}{n/2} = \frac{2}{n}\,c \cdot y, \qquad \text{interaction column } c_{AB} = c_A \odot c_B \]
In code: build the 8-run 2³ design in standard order, simulate yields with main effects and an A × C interaction, estimate all seven effects; then run a one-factor-at-a-time search and compare the yield it finds with the best combination.
:::

Predict before running: will one-factor-at-a-time, starting from all factors low, find the best combination?

```python type
design = np.array(list(itertools.product([-1, 1], repeat=3)))[:, ::-1]
A, B, C = design.T
def true_yield(a, b, c):
    return 60 + 3 * a + 2 * b - 1 * c + 4 * a * c
y8 = true_yield(A, B, C) + rng.normal(0, 0.5, 8)
cols = {"A": A, "B": B, "C": C, "AB": A * B, "AC": A * C, "BC": B * C, "ABC": A * B * C}
effects = {name: 2 / 8 * col @ y8 for name, col in cols.items()}
print("runs (A, B, C) and yields:")
print(pd.DataFrame({"A": A, "B": B, "C": C, "yield": y8.round(2)}).to_string(index=False))
print("estimated effects:", {k: round(v, 2) for k, v in effects.items()})
best = max(itertools.product([-1, 1], repeat=3), key=lambda t: true_yield(*t))
setting = [-1, -1, -1]
for f in range(3):
    trial = setting.copy(); trial[f] = 1
    if true_yield(*trial) > true_yield(*setting):
        setting = trial
print(f"one-factor-at-a-time ends at {setting} with true yield {true_yield(*setting)}; best combination {list(best)} with yield {true_yield(*best)}")
```

```output
runs (A, B, C) and yields:
 A  B  C  yield
-1 -1 -1  60.48
 1 -1 -1  58.10
-1  1 -1  64.48
 1  1 -1  62.67
-1 -1  1  49.31
 1 -1  1  64.32
-1  1  1  54.13
 1  1  1  68.22
estimated effects: {'A': np.float64(6.22), 'B': np.float64(4.32), 'C': np.float64(-2.43), 'AB': np.float64(-0.09), 'AC': np.float64(8.32), 'BC': np.float64(0.04), 'ABC': np.float64(-0.37)}
one-factor-at-a-time ends at [-1, 1, -1] with true yield 64; best combination [1, 1, 1] with yield 68
```

The eight runs estimate every effect: A, B and C have main effects near 6, 4 and −2 (twice the coefficients, since the codes go from −1 to +1), and the AC interaction is about 8, while the other interactions are near zero. One-factor-at-a-time, starting with everything low, first tries A high and finds it worse, because with C low the AC interaction cancels A's gain; it never returns to A, and settles on a combination with yield 64, below the true best of 68 at A, B and C all high. The factorial design reveals the interaction that the sequential search walked past.

::: challenge Effects from a 2³ design [easy]
Write `main_effects(y)` taking the 8 yields of a 2³ design in the demo's standard order (columns A, B, C as in `design`) and returning a dictionary with the main effects of A, B and C: the average yield at +1 minus the average at −1.
```python starter
def main_effects(y):
    y = np.asarray(y, float)
    return {"A": y[1] - y[0], "B": y[2] - y[0], "C": y[4] - y[0]}
```
```python solution
def main_effects(y):
    y = np.asarray(y, float)
    out = {}
    for name, col in (("A", design[:, 0]), ("B", design[:, 1]), ("C", design[:, 2])):
        out[name] = y[col == 1].mean() - y[col == -1].mean()
    return out
```
```python test
_e = main_effects(y8)
assert all(abs(_e[k] - effects[k]) < 1e-10 for k in "ABC"), "Matches the demo's contrasts."
_y = 10 + 2 * design[:, 0] - 3 * design[:, 2]
_e2 = main_effects(_y)
assert abs(_e2["A"] - 4) < 1e-12 and abs(_e2["B"]) < 1e-12 and abs(_e2["C"] + 6) < 1e-12, "A known linear response."
"SUCCESS: You estimated factorial effects."
```
Hint: For each column of `design`, average the yields where it is +1 and subtract the average where it is −1.
:::

## 4. Fractional factorials and aliasing

A full factorial in k factors needs 2ᵏ runs: 64 for six factors, 1,024 for ten. When high-order interactions are likely to be negligible, a **fractional factorial** runs a carefully chosen subset. A 2⁴⁻¹ design studies four factors in 8 runs by setting the fourth factor's column equal to the product of the first three: D = ABC. The price is **aliasing**: some effects can no longer be told apart, because their columns are identical in the chosen runs. With D = ABC, the **defining relation** is I = ABCD, and each effect's alias is found by "multiplying" it by ABCD, cancelling squared letters: A is aliased with BCD, AB with CD, and so on.

If three-factor interactions are negligible, main effects are estimated cleanly; two-factor interactions are confounded in pairs. Screening experiments in industry use such designs to find the few important factors among many, then follow up with more runs.

::: math
\[ D = ABC \implies I = ABCD; \qquad \text{alias of } E = E \times ABCD \text{ with } X^2 = I: \ A \leftrightarrow BCD,\ AB \leftrightarrow CD,\ AC \leftrightarrow BD,\ AD \leftrightarrow BC \]
In code: build the 2⁴⁻¹ design with D = ABC; check which effect columns are identical; simulate a response with large main effects of A and D and an AB interaction; and show that the AB estimate cannot be distinguished from CD.
:::

Predict before running: in the 2⁴⁻¹ design with D = ABC, which two-factor interaction is aliased with AB?

```python type
D = A * B * C
X4 = {"A": A, "B": B, "C": C, "D": D}
def column(effect):
    col = np.ones(8)
    for letter in effect:
        col = col * X4[letter]
    return col
effects_all = ["".join(c) for r in range(1, 5) for c in itertools.combinations("ABCD", r)]
aliases = [(e1, e2) for e1, e2 in itertools.combinations(effects_all, 2) if np.array_equal(column(e1), column(e2))]
print("aliased pairs:", aliases)
y4 = 30 + 5 * A + 3 * D + 2 * A * B + rng.normal(0, 0.3, 8)
for e in ("A", "D", "AB", "CD", "BCD"):
    print(f"estimated effect of {e:3s}: {2 / 8 * column(e) @ y4:6.2f}")
```

```output
aliased pairs: [('A', 'BCD'), ('B', 'ACD'), ('C', 'ABD'), ('D', 'ABC'), ('AB', 'CD'), ('AC', 'BD'), ('AD', 'BC')]
estimated effect of A  :  10.15
estimated effect of D  :   5.79
estimated effect of AB :   4.06
estimated effect of CD :   4.06
estimated effect of BCD:  10.15
```

The design produces exactly the predicted aliases: each main effect with a three-factor interaction (A with BCD, B with ACD, C with ABD, D with ABC) and the two-factor interactions in pairs (AB with CD, AC with BD, AD with BC). The estimated effects of A and D are near their true values of 10 and 6, assuming the three-factor interactions are zero. The AB and CD estimates are identical, about 4, because their columns are the same: the data cannot tell whether the effect comes from AB, as it does here, or from CD. A follow-up experiment that breaks the alias, by running the other half of the design, can decide.

::: challenge Finding aliases [medium]
Write `alias(effect, generator="ABCD")` returning the alias of an effect under the defining relation I = generator, by "multiplying" the two words: letters appearing in exactly one of them remain, in alphabetical order. For example, `alias("AB")` returns "CD" and `alias("A")` returns "BCD".
```python starter
def alias(effect, generator="ABCD"):
    return generator.replace(effect[0], "")
```
```python solution
def alias(effect, generator="ABCD"):
    return "".join(sorted(set(effect) ^ set(generator)))
```
```python test
assert alias("AB") == "CD" and alias("A") == "BCD" and alias("AC") == "BD", "The 2^(4-1) aliases."
assert all(np.array_equal(column(e), column(alias(e))) for e in ("A", "B", "AB", "AD", "BC")), "Aliased columns are identical in the design."
assert alias("ABE", "ABCDE") == "CD", "A five-factor generator."
"SUCCESS: You found aliases from the defining relation."
```
Hint: The letters of the alias are the symmetric difference of the two sets of letters; sort them.
:::

## 5. Measuring a baseline: covariate adjustment

Randomisation removes bias, but chance imbalances and large differences between units still add noise. If an outcome is strongly related to something measured *before* treatment, such as a baseline score, including it in the analysis as a covariate (**ANCOVA**, a regression of outcome on treatment and baseline) removes the variation it explains from the error term. The estimate stays unbiased, because treatment was randomised, but its standard error shrinks, roughly by the factor √(1 − ρ²) where ρ is the correlation between baseline and outcome.

The gain is equivalent to recruiting more participants for free. With ρ = 0.8, the variance falls to 36% of its unadjusted value, as if the trial were nearly three times larger. The covariate must be measured before randomisation; adjusting for something affected by the treatment can introduce bias instead of removing noise.

::: math
\[ y_i = \beta_0 + \tau\,T_i + \gamma\,x_i + \varepsilon_i, \qquad \operatorname{Var}(\hat\tau_{\text{adjusted}}) \approx (1 - \rho^2)\operatorname{Var}(\hat\tau_{\text{unadjusted}}) \]
In code: simulate 3,000 randomised trials of 80 students testing a tutoring scheme (true effect 3 points), where the final score correlates 0.8 with a baseline test; compare the spread of the simple difference in means with the spread of the ANCOVA estimate, and the power of each.
:::

Predict before running: by what factor should adjusting for the baseline cut the standard error of the effect estimate?

```python type
simple, adjusted, p_simple, p_adj = [], [], 0, 0
for _ in range(3000):
    base = rng.normal(60, 10, 80)
    treat = rng.permutation(np.arange(80) % 2 == 0).astype(float)
    final = 20 + 0.8 * base + 3 * treat + rng.normal(0, 6, 80)
    d = final[treat == 1].mean() - final[treat == 0].mean()
    simple.append(d)
    p_simple += stats.ttest_ind(final[treat == 1], final[treat == 0]).pvalue < 0.05
    X = np.column_stack([np.ones(80), treat, base])
    beta, *_ = np.linalg.lstsq(X, final, rcond=None)
    res = final - X @ beta
    s2 = res @ res / (80 - 3)
    se_t = math.sqrt(s2 * np.linalg.inv(X.T @ X)[1, 1])
    adjusted.append(beta[1])
    p_adj += 2 * stats.t.sf(abs(beta[1] / se_t), 77) < 0.05
rho = 0.8 * 10 / math.sqrt(0.64 * 100 + 36)
print(f"correlation of baseline and final score: {rho:.3f}; predicted SE ratio sqrt(1 - rho^2) = {math.sqrt(1 - rho ** 2):.3f}")
print(f"simple difference: mean {np.mean(simple):.2f}, sd {np.std(simple):.3f}, power {p_simple / 3000:.3f}")
print(f"ANCOVA estimate:   mean {np.mean(adjusted):.2f}, sd {np.std(adjusted):.3f}, power {p_adj / 3000:.3f}; ratio of sds {np.std(adjusted) / np.std(simple):.3f}")
```

```output
correlation of baseline and final score: 0.800; predicted SE ratio sqrt(1 - rho^2) = 0.600
simple difference: mean 3.00, sd 2.236, power 0.269
ANCOVA estimate:   mean 2.99, sd 1.358, power 0.600; ratio of sds 0.607
```

The baseline and final scores correlate at 0.8, so the standard error should shrink to about 0.6 of its unadjusted value. Both estimators average the true effect of 3 points: adjustment introduces no bias. But the ANCOVA estimates vary with a standard deviation about 0.6 times that of the simple difference, and the power to detect the effect rises from about 27% to about 60%. Measuring one well-chosen variable before the trial was worth as much as nearly tripling the number of students.

## Reference: designing experiments

- Randomise allocation: chosen allocation confounds the treatment with whatever drove the choice; randomisation balances everything on average and justifies the analysis.
- Use a control group (natural change, regression to the mean, placebo) and blind assessors and participants.
- 2ᵏ factorials: every run informs every effect; effect = (2/n)·(column · y); interactions from products of columns; OFAT can miss optima.
- Fractional factorials: D = ABC gives I = ABCD; aliases by multiplying words (symmetric difference of letters).
- Adjust for a baseline covariate measured before randomisation: SE shrinks by about √(1 − ρ²).

As a transfer task, a website wants to test three changes at once: a new headline, a new image and a shorter form, each on or off. Design a 2³ factorial experiment with randomisation of visitors to the eight versions, simulate conversion data in which the headline and the shorter form help and the image helps only with the new headline, and estimate all main effects and interactions with standard errors. Then show what a 2³⁻¹ half fraction would have estimated, and which conclusion it would have got wrong. The next lesson estimates uncertainty by resampling the data itself: the bootstrap.
