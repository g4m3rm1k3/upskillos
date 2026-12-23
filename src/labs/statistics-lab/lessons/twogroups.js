// Module 4, "Two populations". The same shape as modules 1 to 3: why it matters, a reading in plain
// words, history, the symbols, a pencil example, a shop-floor use, the link to machine learning, a
// worked Python example, a playground with "predict, then break it" tasks, a Python challenge checked in
// Pyodide, and a quick check. Course sections 4.1–4.3.
//
// Module 3 compared one sample with a claimed value. Every question here compares two samples with each
// other: two lines, two suppliers, before and after. The first job is always to ask how the two samples
// were collected, because that decides the test: independent groups (Welch's t), the same units twice
// (paired t), or counts of yes and no (two proportions).

const M = 'Two populations'

export const twoGroupsLessons = [
  {
    id: 'stat-two-means', module: M, title: 'Comparing two means: independent samples', minutes: 30, playground: 'twomeans',
    course: '4.1',
    why: { title: 'Is the new way really better, or did you just get a good sample?', story: 'A new catalyst, a second supplier, a night shift against a day shift: most improvement work ends with two sets of numbers and the question "are these really different?". Two samples always differ a little. The two-sample t test says whether the gap is bigger than the scatter inside each group can explain.' },
    objective: 'Run a two-sample t test for μ₁ − μ₂, choose between Welch\'s and the pooled version, and give the confidence interval for the difference.',
    prose: [
      'Two **independent samples**: different units in each group, chosen separately, like parts from Line 1 and parts from Line 2. The question is about the two population means: **H₀: μ₁ = μ₂** (no difference), against μ₁ ≠ μ₂, μ₁ > μ₂ or μ₁ < μ₂.',
      'The estimate is the gap between the sample means, **x̄₁ − x̄₂**. It wobbles from sample to sample, and the wobbles of the two means add up: its standard error is **√(s₁²/n₁ + s₂²/n₂)**. Variances add, not standard deviations, which is why the squares are under one root.',
      'The test statistic is the usual shape: **t = (x̄₁ − x̄₂) ÷ standard error**. How many standard errors apart are the means? Read the p-value from a t curve.',
      '**Welch\'s or pooled?** The **pooled** test assumes both populations have the same spread, averages the two variances into one **s_p**, and uses n₁ + n₂ − 2 degrees of freedom. **Welch\'s** test lets each group keep its own spread and works out a smaller, fractional df. When spreads and sizes are similar they agree. When the smaller group is the more variable one, pooling trusts the steady big group too much and can find a difference that isn\'t there. Use **Welch\'s by default**.',
      '**A trap in scipy:** `stats.ttest_ind` pools unless you pass `equal_var=False`. Many textbooks teach the pooled test first; software defaults differ (Minitab and R use Welch\'s unless asked).',
      '**Conditions:** two independent random samples, and each population roughly normal or each n big enough (about 30) for the central limit theorem. Look at both groups\' dot plots first.',
    ],
    history: 'William Gosset worked out the t test for small samples at the Guinness brewery in 1908 and used it to compare barley varieties. Ronald Fisher put the pooled two-sample test into its standard form in the 1920s. B. L. Welch showed in 1947 how to drop the equal-spread assumption, using an approximation to the degrees of freedom found by Franklin Satterthwaite a year earlier.',
    notation: [
      { tex: 'H_0: \\mu_1 = \\mu_2 \\qquad H_a: \\mu_1 \\ne \\mu_2', say: 'The two population means are equal, against "they differ". The small 1 and 2 say which group.' },
      { tex: 'SE = \\sqrt{\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}}', say: 'The standard error of the gap x̄₁ − x̄₂: each group\'s variance over its size, added, then square-rooted.' },
      { tex: 't = \\frac{\\bar x_1 - \\bar x_2}{SE}', say: 'The test statistic: how many standard errors apart the two sample means are.' },
      { tex: 's_p^2 = \\frac{(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2}{n_1 + n_2 - 2}', say: 'The pooled variance: the two variances averaged, weighted by their degrees of freedom. Only for the pooled test.' },
      { tex: '(\\bar x_1 - \\bar x_2) \\pm t^* \\cdot SE', say: 'The confidence interval for the difference in means.' },
    ],
    procedure: ['Check the samples are independent: different units, chosen separately.', 'Work out each group\'s mean, sd and n, and the gap x̄₁ − x̄₂.', 'Standard error = √(s₁²/n₁ + s₂²/n₂); t = gap ÷ standard error.', 'Degrees of freedom: Welch\'s formula in software; by hand, the smaller n − 1 is a safe (cautious) choice.', 'p-value from the t curve; give the interval for μ₁ − μ₂ with it.'],
    byHand: {
      title: 'Does the new catalyst cure faster?',
      work: `A coating cures with the **old** catalyst or a **new** one. Five panels each, cure time in minutes:
**old: 12, 14, 11, 15, 13** and **new: 9, 12, 10, 8, 11**. Is there a difference? H₀: μ_old = μ_new, Hₐ: μ_old ≠ μ_new, α = 0.05.

| Step | Old | New |
|---|---:|---:|
| mean | 65 ÷ 5 = **13** | 50 ÷ 5 = **10** |
| deviations | −1, 1, −2, 2, 0 | −1, 2, 0, −2, 1 |
| sum of squares | 1 + 1 + 4 + 4 + 0 = 10 | 1 + 4 + 0 + 4 + 1 = 10 |
| variance s² | 10 ÷ 4 = **2.5** | 10 ÷ 4 = **2.5** |
| s² ÷ n | 2.5 ÷ 5 = 0.5 | 2.5 ÷ 5 = 0.5 |

| Step | Working | Result |
|---|---|---:|
| gap | 13 − 10 | 3 min |
| standard error | √(0.5 + 0.5) | 1 |
| t | 3 ÷ 1 | **3** |
| degrees of freedom | equal spreads and sizes: 5 + 5 − 2 | 8 |
| t* for 95% (table) | df 8 | 2.306 |
| p-value | 2 × area beyond 3, df 8 | **0.017** |
| interval | 3 ± 2.306 × 1 | **0.694 to 5.306 min** |

**3 is beyond 2.306**, so reject H₀: the new catalyst cures faster, by somewhere between about 0.7 and 5.3 minutes. Here the two groups have the same size and spread, so Welch's and the pooled test give exactly the same answer.`,
      code: `import numpy as np
from scipy import stats

old = np.array([12, 14, 11, 15, 13])
new = np.array([9, 12, 10, 8, 11])
gap = old.mean() - new.mean()                                    # 3
a, b = old.var(ddof=1) / len(old), new.var(ddof=1) / len(new)    # 0.5 and 0.5
se = np.sqrt(a + b)                                              # 1
t = gap / se
df = (a + b) ** 2 / (a ** 2 / (len(old) - 1) + b ** 2 / (len(new) - 1))   # Welch's df: 8 here
p = 2 * stats.t(df).sf(abs(t))
t_star = stats.t(df).ppf(0.975)
low, high = gap - t_star * se, gap + t_star * se
print('t =', t, ' df =', round(df, 3), ' p =', round(p, 4), ' interval', round(low, 3), 'to', round(high, 3))

result = stats.ttest_ind(old, new, equal_var=False)              # the one-call version (Welch's)
print(result)`,
      expect: [
        { name: 't', expr: 'abs(t - 3) < 1e-12 and abs(result.statistic - t) < 1e-9', message: '' },
        { name: 'df', expr: 'abs(df - 8) < 1e-9', message: '' },
        { name: 'p', expr: 'round(p, 3) == 0.017 and abs(result.pvalue - p) < 1e-9', message: '' },
        { name: 'interval', expr: 'round(low, 3) == 0.694 and round(high, 3) == 5.306', message: '' },
      ],
      after: '`a` and `b` are each group\'s s²/n. Welch\'s df formula looks heavy, but it is only arithmetic on those two numbers, and `ttest_ind(..., equal_var=False)` does it for you.',
    },
    atWork: {
      title: 'Twenty steady coupons against six noisy ones',
      story: `The current supplier's steel has a long record: **20** coupons, mean tensile strength **458 MPa**, s = **5**. A cheaper supplier sends **6** coupons: mean **450 MPa**, s = **12**. Is the new steel weaker?

| Test | standard error | t | df | p (two-sided) |
|---|---:|---:|---:|---:|
| pooled | 3.29 | 2.44 | 24 | **0.023** |
| Welch's | 5.03 | 1.59 | 5.5 | **0.167** |

The two tests **disagree**. The pooled test averages the spreads into one s_p ≈ 7.1, dominated by the 20 steady coupons, so it underrates how noisy the new supplier's 6 coupons are. Welch's keeps the new supplier's s = 12 and has far fewer degrees of freedom.

The honest answer is Welch's: **six noisy coupons are not enough evidence** either way. Before switching suppliers, ask for more coupons. Had you run \`ttest_ind\` with its default, you would have rejected the cheaper steel on a technicality, or worse, believed a difference that is not there.`,
      code: `from scipy import stats

welch = stats.ttest_ind_from_stats(458, 5, 20, 450, 12, 6, equal_var=False)
pooled = stats.ttest_ind_from_stats(458, 5, 20, 450, 12, 6, equal_var=True)
print("Welch's:", round(welch.statistic, 3), round(welch.pvalue, 4))
print('pooled: ', round(pooled.statistic, 3), round(pooled.pvalue, 4))`,
      expect: [
        { name: "Welch's", expr: 'round(welch.statistic, 2) == 1.59 and round(welch.pvalue, 3) == 0.167', message: '' },
        { name: 'pooled', expr: 'round(pooled.statistic, 2) == 2.44 and round(pooled.pvalue, 3) == 0.023', message: '' },
      ],
    },
    ml: `An **A/B test** on a continuous number (time on page, order value, a model's latency) is a two-sample t test, and Welch's is the standard choice because the two groups rarely have the same spread. In **feature selection**, a t test of a feature's mean between two classes scores how well that feature separates them. And when you compare two models trained with different random seeds, five runs each, the runs are two small independent samples: a gap in mean accuracy of 0.4 points may be well inside the seed-to-seed noise. Run the test before claiming a win.`,
    prediction: { question: 'Two lines\' mean cycle times differ by 2 s. Is that difference significant?', answer: 'It depends on the scatter inside each line and on the sample sizes. A 2 s gap is huge if each line varies by ±0.5 s and invisible if each varies by ±10 s.' },
    demo: {
      code: `import numpy as np
from scipy import stats

big_steady = np.array([99.1, 101.2, 100.4, 98.7, 100.9, 99.8, 102.1, 100.2, 98.9, 101.5,
                       99.5, 100.7, 97.9, 100.1, 101.8, 99.3, 100.6, 98.4, 101.0, 100.3])   # 20, steady
small_noisy = np.array([112, 95, 108, 117, 99, 105])                                    # 6, noisy
print('pooled: ', stats.ttest_ind(big_steady, small_noisy))
print("Welch's:", stats.ttest_ind(big_steady, small_noisy, equal_var=False))
print('sds:', round(big_steady.std(ddof=1), 2), round(small_noisy.std(ddof=1), 2))`,
      explain: [
        { code: "print('pooled: ', stats.ttest_ind(big_steady, small_noisy))", meaning: 'scipy\'s default pools the two variances. With one big steady group and one small noisy one, that makes the noisy group look steadier than it is.' },
        { code: "print(\"Welch's:\", stats.ttest_ind(big_steady, small_noisy, equal_var=False))", meaning: 'Welch\'s keeps each spread. Here the pooled p is far below 0.05 and Welch\'s is not: the same data, two verdicts.' },
      ],
    },
    tasks: [
      { id: 'two-n', title: 'More data, same gap', predict: { q: 'A 2 s gap with both sds at 4. About how many cycles per line until the test rejects?', options: ['About 32 each', 'About 10 each', 'About 200 each', 'It never will'], answer: 0, why: 'The standard error is 4 × √(2/n), so t = 0.354 × √n; it passes about 2 near n = 32.' },
        task: 'Keep the gap at **2** and both sds at **4**, and raise the sample sizes until the test **rejects H₀** (p < 0.05).', goal: s => s.diff === 2 && s.s1 === 4 && s.s2 === 4 && s.reject,
        done: 'With 32 per line, p just drops under 0.05. The gap never changed: only how sure we can be about it.' },
      { id: 'two-spread', title: 'Steadier lines', predict: { q: 'Keep n = 10 per line and the 2 s gap. What else can make the difference significant?', options: ['Less scatter inside each line', 'A bigger confidence level', 'Pooling the variances'], answer: 0, why: 'Smaller s₁ and s₂ shrink the standard error, so the same gap is more standard errors wide.' },
        task: 'With **n = 10** in each line and a gap of **2**, lower the sds until the test **rejects H₀**.', goal: s => s.n1 === 10 && s.n2 === 10 && s.diff === 2 && s.reject,
        done: 'At s = 2 the dot plots barely overlap and p = 0.038. A steadier process makes every comparison easier: one more reason to cut variation.' },
      { id: 'two-welch', title: 'When pooling misleads', predict: { q: 'When does the pooled test most often find a difference Welch\'s does not?', options: ['When the smaller group has the bigger spread', 'When both groups are the same size', 'When both spreads are equal'], answer: 0, why: 'Pooling weights the spread towards the big group, so a small noisy group looks steadier than it is.' },
        task: 'Find settings where the **pooled** test rejects (p < 0.05) but **Welch\'s** does not. Try the supplier example: gap 8, Line 1 sd 5 with n 20, Line 2 sd 12 with n 6.', goal: s => s.pPooled < 0.05 && s.pWelch >= 0.05,
        done: 'Pooled p = 0.023, Welch\'s p = 0.167. Same data, different verdicts. Welch\'s is the safe default.' },
    ],
    challenge: {
      prompt: 'Fill weights (g) from two filling heads are in `head_a` and `head_b`. Run **Welch\'s** two-sided test: store the t statistic in `t`, the p-value in `p`, the Welch degrees of freedom in `df`, and whether you reject at α = 0.05 (True or False) in `reject`.',
      starter: `import numpy as np
from scipy import stats

head_a = np.array([24.1, 23.8, 24.5, 24.0, 24.3, 23.9, 24.2])
head_b = np.array([23.6, 24.0, 23.4, 23.9, 23.5, 23.7])
t = p = None
df = None
reject = None`,
      solution: `import numpy as np
from scipy import stats

head_a = np.array([24.1, 23.8, 24.5, 24.0, 24.3, 23.9, 24.2])
head_b = np.array([23.6, 24.0, 23.4, 23.9, 23.5, 23.7])
r = stats.ttest_ind(head_a, head_b, equal_var=False)
t, p = r.statistic, r.pvalue
a = head_a.var(ddof=1) / len(head_a)
b = head_b.var(ddof=1) / len(head_b)
df = (a + b) ** 2 / (a ** 2 / (len(head_a) - 1) + b ** 2 / (len(head_b) - 1))
reject = p < 0.05`,
      checks: [
        { name: 't and p', expr: 'abs(t - stats.ttest_ind(head_a, head_b, equal_var=False).statistic) < 1e-9 and abs(p - stats.ttest_ind(head_a, head_b, equal_var=False).pvalue) < 1e-9', message: '`stats.ttest_ind(head_a, head_b, equal_var=False)`: without equal_var=False you get the pooled test.' },
        { name: 'df', expr: 'abs(df - ((head_a.var(ddof=1)/7 + head_b.var(ddof=1)/6)**2 / ((head_a.var(ddof=1)/7)**2/6 + (head_b.var(ddof=1)/6)**2/5))) < 1e-9', message: 'Welch\'s df: (a + b)² ÷ (a²/(n₁ − 1) + b²/(n₂ − 1)), with a = s₁²/n₁ and b = s₂²/n₂.' },
        { name: 'reject', expr: 'bool(reject) == bool(stats.ttest_ind(head_a, head_b, equal_var=False).pvalue < 0.05)', message: 'Reject when p < 0.05.' },
      ],
      hints: ['`stats.ttest_ind(x, y, equal_var=False)` is Welch\'s test.', '`.var(ddof=1)` is the sample variance s².', 'The df is fractional: that is normal for Welch\'s.'],
      transfer: 'Run the pooled test on the same two heads. Does the verdict change? Compare the two sds first and predict before you run it.',
    },
    quiz: [
      { q: 'You compare mean cycle times of Line 1 (n = 8) and Line 2 (n = 30), whose spreads look quite different. Which test?', options: ["Welch's two-sample t test", 'The pooled two-sample t test', 'A paired t test', 'A one-sample t test'], answer: 0, why: 'Independent groups with unequal spreads: Welch\'s does not assume equal variances.' },
      { q: 'The standard error of x̄₁ − x̄₂ is √(s₁²/n₁ + s₂²/n₂). Why are the variances added?', options: ['Both means wobble, and independent wobbles add as variances', 'Because one of them is negative', 'To make the answer bigger, to be safe', 'Because the groups are paired'], answer: 0, why: 'The variance of a difference of independent quantities is the sum of their variances.' },
    ],
  },

  {
    id: 'stat-paired', module: M, title: 'Paired samples: before and after', minutes: 25, playground: 'paired',
    course: '4.2',
    why: { title: 'Measure the same thing twice, and the noise cancels', story: 'Parts differ from each other far more than a treatment changes them. Compare a group of treated parts with a group of untreated ones, and the part-to-part differences can drown the effect. Measure each part before and after, and every part becomes its own control. This is the most powerful design you can use when you can use it, and using the wrong test on it throws that power away.' },
    objective: 'Recognise paired data, run a paired t test as a one-sample t test on the differences, and see why an independent-samples test on the same numbers loses the effect.',
    prose: [
      'Data are **paired** when each value in one sample belongs with one value in the other: the same part before and after heat treatment, the same shaft on two gauges, the same operator on two fixtures, twins, left and right hands. The pairs are linked; the groups are not independent.',
      'The paired test is simple: **subtract within each pair**, d = after − before, and you have one sample of differences. Then run module 3\'s **one-sample t test** on the d values against 0: t = d̄ ÷ (s_d/√n), with n − 1 degrees of freedom, where n is the number of **pairs**.',
      'Why it is so much stronger: the part-to-part spread is in both "before" and "after", and subtracting removes it. Only the variation **in the change** is left, s_d, which is often far smaller than s.',
      '**The mistake to avoid:** running a two-sample (independent) test on paired data. It treats the before and after values as unrelated, keeps all the part-to-part spread in its standard error, and can miss an effect that is plain in the differences. The opposite mistake, pairing values that are not really linked, is just as wrong.',
      '**Conditions:** the pairs are independent of each other, and the **differences** are roughly normal (or there are enough pairs). Look at a dot plot of the differences, not of the raw values.',
      '**Design lesson:** when you can, plan a paired study: measure the same units twice, or match them up before treatment. It can need far fewer units for the same power.',
    ],
    history: 'Gosset\'s 1908 paper on the t distribution worked a paired example: the extra hours of sleep two sleeping drugs gave the same ten patients, data from Cushny and Peebles. Fisher\'s 1935 book on experiments made "matching" and blocking a central idea of design: compare like with like so the noise you cannot control cancels out.',
    notation: [
      { tex: 'd_i = x_{\\text{after},i} - x_{\\text{before},i}', say: 'The difference for pair i: after minus before, one number per pair.' },
      { tex: '\\bar d, \\; s_d', say: '"d-bar" is the mean of the differences, and s_d their standard deviation.' },
      { tex: 'H_0: \\mu_d = 0', say: 'The null hypothesis: on average, the change is zero. μ_d is the population mean difference.' },
      { tex: 't = \\frac{\\bar d}{s_d / \\sqrt{n}}, \\quad df = n - 1', say: 'The paired t statistic: a one-sample t test on the differences. n is the number of pairs.' },
    ],
    procedure: ['Check the data are paired: each value has a partner.', 'Subtract within each pair: d = after − before (keep the same order every time).', 'Work out d̄ and s_d of the differences.', 'Standard error = s_d ÷ √n; t = d̄ ÷ standard error; df = n − 1.', 'p-value from the t curve; give the interval d̄ ± t* × SE for the mean change.'],
    byHand: {
      title: 'Five parts, before and after a hardening treatment',
      work: `Hardness (HRC) of five parts, measured **before** and **after** a new treatment:

| part | 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| before | 52 | 60 | 45 | 68 | 55 |
| after | 55 | 61 | 47 | 72 | 55 |
| **d = after − before** | **3** | **1** | **2** | **4** | **0** |

H₀: μ_d = 0, Hₐ: μ_d ≠ 0, α = 0.05.

| Step | Working | Result |
|---|---|---:|
| mean difference | (3 + 1 + 2 + 4 + 0) ÷ 5 | d̄ = 2 |
| deviations from 2 | 1, −1, 0, 2, −2 | |
| sum of squares | 1 + 1 + 0 + 4 + 4 | 10 |
| s_d | √(10 ÷ 4) | 1.581 |
| standard error | 1.581 ÷ √5 | 0.707 |
| t | 2 ÷ 0.707 | **2.83** |
| t*, df 4 | 2.5% each side | 2.776 |
| p-value | 2 × area beyond 2.83 | **0.047** |

**2.83 is beyond 2.776**: reject H₀. Every part but one got harder, by about 2 HRC on average.

**The same numbers, analysed as two independent groups:** the before values have s = 8.6 and the after values s = 9.3, because the parts themselves differ by more than 20 HRC. The two-sample test gives t = 0.35 and **p = 0.73**: nothing to see. The effect was there all along; the wrong test buried it under the part-to-part spread.`,
      code: `import numpy as np
from scipy import stats

before = np.array([52, 60, 45, 68, 55])
after = np.array([55, 61, 47, 72, 55])
d = after - before                                   # [3, 1, 2, 4, 0]
se = d.std(ddof=1) / np.sqrt(len(d))
t = d.mean() / se
r = stats.ttest_rel(after, before)                   # the paired test in one call
wrong = stats.ttest_ind(after, before, equal_var=False)   # ignores the pairing
print('d-bar', d.mean(), ' s_d', round(d.std(ddof=1), 3), ' t', round(t, 3))
print('paired:     ', r)
print('independent:', wrong)`,
      expect: [
        { name: 't', expr: 'round(t, 2) == 2.83 and abs(r.statistic - t) < 1e-9', message: '' },
        { name: 'p', expr: 'round(r.pvalue, 3) == 0.047', message: '' },
        { name: 'independent', expr: 'round(wrong.statistic, 2) == 0.35 and round(wrong.pvalue, 2) == 0.73', message: '' },
      ],
      after: '`stats.ttest_rel(after, before)` pairs the two arrays by position and tests their differences. It gives exactly the same answer as `stats.ttest_1samp(after - before, 0)`.',
    },
    atWork: {
      title: 'Did the new CNC program save time?',
      story: `A new CNC program is tried on **8** part numbers. Each part number is run with the **old** and the **new** program. Cycle times (seconds) range from about 60 to 210, because the parts are very different:

| part | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| old | 142 | 95 | 210 | 64 | 178 | 120 | 88 | 155 |
| new | 138 | 93 | 203 | 63 | 173 | 117 | 88 | 149 |
| saving | 4 | 2 | 7 | 1 | 5 | 3 | 0 | 6 |

The question was set before the trial: **does the new program save time?** (Hₐ: μ_d > 0, with d = old − new.)

**Paired:** d̄ = 3.5 s, s_d = 2.45, SE = 0.87, t = **4.04**, df 7, one-sided **p = 0.0025**. Clear evidence of a saving.

**As two independent groups** the same numbers give **p = 0.44**, because the 50-second spread between part numbers swamps a 3.5-second saving. Running the wrong test would have scrapped a program that saves time on every part.`,
      code: `import numpy as np
from scipy import stats

old = np.array([142, 95, 210, 64, 178, 120, 88, 155])
new = np.array([138, 93, 203, 63, 173, 117, 88, 149])
paired = stats.ttest_rel(old, new, alternative='greater')            # Ha: old - new > 0
indep = stats.ttest_ind(old, new, equal_var=False, alternative='greater')
print('mean saving', (old - new).mean(), ' paired', paired)
print('as independent groups', indep)`,
      expect: [
        { name: 'paired t', expr: 'round(paired.statistic, 2) == 4.04', message: '' },
        { name: 'paired p', expr: 'round(paired.pvalue, 4) == 0.0025', message: '' },
        { name: 'independent p', expr: 'round(indep.pvalue, 2) == 0.44', message: '' },
      ],
    },
    ml: `Comparing two models on the **same** cross-validation folds is paired data: each fold gives a score for model A and for model B, and some folds are simply harder than others. The **paired t test on the per-fold differences** removes that fold-to-fold difficulty, just as pairing removed the part-to-part spread here. (Because folds share training data, the differences are not quite independent; the "corrected resampled t test" of Nadeau and Bengio adjusts for it.) For two classifiers scored on the same test examples, right or wrong, the paired test for proportions is **McNemar's test**.`,
    prediction: { question: 'You measure 8 parts before and after a treatment, and the parts differ from each other much more than the treatment changes them. Which test will find the effect more easily: paired, or independent groups?', answer: 'Paired. Subtracting within each part removes the part-to-part spread; the independent test keeps it in its standard error.' },
    demo: {
      code: `import numpy as np
from scipy import stats

before = np.array([52, 60, 45, 68, 55])
after = np.array([55, 61, 47, 72, 55])
print(stats.ttest_rel(after, before))
print(stats.ttest_1samp(after - before, popmean=0))   # the same test, written as what it is
shuffled = after[[2, 0, 4, 1, 3]]                    # break the pairing
print(stats.ttest_rel(shuffled, before))`,
      explain: [
        { code: 'print(stats.ttest_1samp(after - before, popmean=0))   # the same test, written as what it is', meaning: 'A paired t test is a one-sample t test on the differences: the two lines print the same t and p.' },
        { code: 'print(stats.ttest_rel(shuffled, before))', meaning: 'Shuffle one list and the pairs are wrong: the "differences" now mix up parts, and the test falls apart. ttest_rel trusts that position i is the same unit in both lists.' },
      ],
    },
    tasks: [
      { id: 'paired-ind', title: 'The same numbers, the wrong test', predict: { q: 'The paired test gives p = 0.025. Analysed as two independent groups, the same numbers give …', options: ['A much bigger p, around 0.8', 'About the same p', 'A smaller p'], answer: 0, why: 'The independent test keeps the part-to-part spread (sd about 15) in its standard error; the change is only about 2.' },
        task: 'Switch the analysis to **two independent groups**, keeping the paired test\'s p under 0.05.', goal: s => s.analysis === 'independent' && s.pPaired < 0.05 && s.pInd >= 0.05,
        done: 'p = 0.79. The effect did not change; the test just stopped looking at the changes.' },
      { id: 'paired-alike', title: 'When the parts are identical', predict: { q: 'If all parts started out exactly alike, how would the two analyses compare?', options: ['They give the same t and p', 'The paired test still wins easily', 'The independent test wins'], answer: 0, why: 'With no part-to-part spread, there is nothing for pairing to remove.' },
        task: 'Set the **part-to-part spread to 0**.', goal: s => s.spread === 0,
        done: 'Both p-values are now 0.025. Pairing helps exactly as much as the units differ from each other.' },
      { id: 'paired-noise', title: 'Noise in the change itself', predict: { q: 'Keep the effect at 2. How much noise in the change makes even the paired test miss it?', options: ['About 2.5', 'About 0.5', 'About 20'], answer: 0, why: 't = 2 × √8 ÷ noise, so it falls under the cutoff 2.365 once the noise passes about 2.4.' },
        task: 'Analyse as **paired**, keep the effect at **2**, and raise the noise until the paired test **no longer rejects**.', goal: s => s.analysis === 'paired' && s.effect === 2 && s.pPaired >= 0.05,
        done: 'At noise 2.5, p = 0.058. Pairing removes the differences between parts, not the scatter in the change itself: for that, you need more pairs.' },
    ],
    challenge: {
      prompt: 'Two gauges measure the same **8** shafts (mm): `gauge_a[i]` and `gauge_b[i]` are the same shaft. Do the gauges disagree on average? Store the mean difference a − b in `d_bar`, the paired t statistic and two-sided p-value in `t` and `p`, and, to see the mistake, the p-value of Welch\'s independent test on the same arrays in `p_wrong`.',
      starter: `import numpy as np
from scipy import stats

gauge_a = np.array([25.012, 24.998, 25.031, 24.987, 25.020, 25.005, 24.993, 25.026])
gauge_b = np.array([25.009, 24.996, 25.027, 24.985, 25.015, 25.004, 24.990, 25.021])
d_bar = None
t = p = None
p_wrong = None`,
      solution: `import numpy as np
from scipy import stats

gauge_a = np.array([25.012, 24.998, 25.031, 24.987, 25.020, 25.005, 24.993, 25.026])
gauge_b = np.array([25.009, 24.996, 25.027, 24.985, 25.015, 25.004, 24.990, 25.021])
d_bar = (gauge_a - gauge_b).mean()
r = stats.ttest_rel(gauge_a, gauge_b)
t, p = r.statistic, r.pvalue
p_wrong = stats.ttest_ind(gauge_a, gauge_b, equal_var=False).pvalue`,
      checks: [
        { name: 'd_bar', expr: 'abs(d_bar - (gauge_a - gauge_b).mean()) < 1e-12', message: 'Subtract shaft by shaft, then average.' },
        { name: 't and p', expr: 'abs(t - stats.ttest_rel(gauge_a, gauge_b).statistic) < 1e-9 and abs(p - stats.ttest_rel(gauge_a, gauge_b).pvalue) < 1e-9', message: '`stats.ttest_rel(gauge_a, gauge_b)` is the paired test.' },
        { name: 'p_wrong', expr: 'abs(p_wrong - stats.ttest_ind(gauge_a, gauge_b, equal_var=False).pvalue) < 1e-9', message: '`stats.ttest_ind(gauge_a, gauge_b, equal_var=False).pvalue`: compare it with p.' },
      ],
      hints: ['NumPy subtracts arrays element by element: `gauge_a - gauge_b`.', '`ttest_rel` is the paired test ("related samples").', 'The independent test is `ttest_ind`, with equal_var=False for Welch\'s.'],
      transfer: 'Gauge A reads about 0.003 mm higher. Is that bias worth correcting, compared with a part tolerance of ±0.05 mm? Significant and important are different questions.',
    },
    quiz: [
      { q: 'Which of these is paired data?', options: ['Each operator\'s time on the old fixture and on the new one', 'Ten parts from Line 1 and ten from Line 2', 'Morning-shift defects and night-shift defects, different parts', 'Two suppliers\' coupons'], answer: 0, why: 'The same operator appears in both samples: each value has a partner.' },
      { q: 'A paired t test on 12 pairs has how many degrees of freedom?', options: ['11', '22', '24', '12'], answer: 0, why: 'It is a one-sample t test on 12 differences: n − 1 = 11.' },
    ],
  },

  {
    id: 'stat-two-props', module: M, title: 'Comparing two proportions', minutes: 25, playground: 'twoprops',
    course: '4.3',
    why: { title: 'Is one line\'s defect rate really higher?', story: 'Line A scrapped 6% of its parts last week and Line B 3%. That looks like a big difference, and someone wants to move people and money because of it. Rates from a few hundred parts wobble a lot. The two-proportion z test says whether a gap in rates is real, and its interval says how big it might be.' },
    objective: 'Test H₀: p₁ = p₂ with the pooled z test, build the interval for p₁ − p₂, and check when the normal curve can be trusted.',
    prose: [
      'Two independent samples, each counting a yes/no outcome: defective or not, passed or failed. The sample proportions are **p̂₁ = x₁/n₁** and **p̂₂ = x₂/n₂**, and the question is about the populations: **H₀: p₁ = p₂**.',
      'If H₀ is true, both lines share **one** rate, and the best estimate of it uses all the parts together: the **pooled proportion p̂ = (x₁ + x₂) ÷ (n₁ + n₂)**. The test\'s standard error uses that pooled rate: √(p̂(1 − p̂)(1/n₁ + 1/n₂)).',
      'Then the usual shape: **z = (p̂₁ − p̂₂) ÷ standard error**, and the p-value from the normal curve, one or two tails as the question asks.',
      'The **confidence interval** for p₁ − p₂ does not assume H₀, so it uses each line\'s own rate: (p̂₁ − p̂₂) ± z* × √(p̂₁(1 − p̂₁)/n₁ + p̂₂(1 − p̂₂)/n₂). This is the same pattern as module 3: the test leans on the claim, the interval does not.',
      '**Conditions:** independent random samples, and enough of each outcome in each sample, at least about 10 defects and 10 good parts expected. Rare defects need big samples. For small counts, use **Fisher\'s exact test** (`stats.fisher_exact`), which needs no normal curve.',
      'Small differences in rates need large samples: 6% against 3% is a doubling, yet with 300 parts per line it is not significant at 5%.',
    ],
    history: 'Comparing two rates is as old as statistics: in 1662 John Graunt compared death rates between London parishes, and in the 1840s Ignaz Semmelweis compared deaths in two maternity clinics, one staffed by doctors and one by midwives, and found the doctors\' clinic several times deadlier. Karl Pearson\'s chi-square test (1900) handles the same question, and module 6 shows it gives the same p-value as the two-sided z test here. Fisher designed his exact test in the 1930s for small counts.',
    notation: [
      { tex: '\\hat p_1 = \\frac{x_1}{n_1}, \\quad \\hat p_2 = \\frac{x_2}{n_2}', say: 'Each sample\'s proportion: successes (here, defects) over the sample size.' },
      { tex: '\\hat p = \\frac{x_1 + x_2}{n_1 + n_2}', say: 'The pooled proportion: the shared rate if H₀ is true, from both samples together.' },
      { tex: 'z = \\frac{\\hat p_1 - \\hat p_2}{\\sqrt{\\hat p (1 - \\hat p)\\left(\\frac{1}{n_1} + \\frac{1}{n_2}\\right)}}', say: 'The two-proportion z statistic. Its standard error uses the pooled rate.' },
      { tex: '(\\hat p_1 - \\hat p_2) \\pm z^* \\sqrt{\\frac{\\hat p_1(1 - \\hat p_1)}{n_1} + \\frac{\\hat p_2(1 - \\hat p_2)}{n_2}}', say: 'The confidence interval for the difference in rates. It uses each sample\'s own p̂.' },
    ],
    procedure: ['Work out p̂₁ and p̂₂, and the pooled p̂ from all the counts together.', 'Check the conditions: at least about 10 of each outcome expected in each sample.', 'Standard error from the pooled p̂; z = (p̂₁ − p̂₂) ÷ standard error.', 'p-value from the normal curve; decide at α.', 'Give the interval for p₁ − p₂, using each p̂ separately.'],
    byHand: {
      title: 'Line A scraps 6%, Line B 3%',
      work: `Last week, Line A scrapped **18 of 300** parts and Line B **9 of 300**. Do the lines' scrap rates differ? H₀: p_A = p_B, Hₐ: p_A ≠ p_B, α = 0.05.

| Step | Working | Result |
|---|---|---:|
| p̂_A, p̂_B | 18 ÷ 300, 9 ÷ 300 | 0.06, 0.03 |
| pooled p̂ | (18 + 9) ÷ (300 + 300) | 0.045 |
| conditions | 300 × 0.045 = 13.5 scrap, 286.5 good, per line | both ≥ 10 |
| standard error | √(0.045 × 0.955 × (1/300 + 1/300)) | 0.01693 |
| z | (0.06 − 0.03) ÷ 0.01693 | **1.77** |
| p-value | 2 × area beyond 1.77 | **0.076** |

**0.076 is above 0.05**: we cannot say the lines differ. Line A's rate is double Line B's, but with only 9 and 18 scrapped parts, a gap that size turns up by chance about 8 times in 100.

**The interval for p_A − p_B**, with each line's own rate: SE = √(0.06 × 0.94 ÷ 300 + 0.03 × 0.97 ÷ 300) = 0.01688, so 0.03 ± 1.96 × 0.01688 = **−0.003 to 0.063**. It includes 0 (no difference), and also a 6-point gap. Keep counting before moving people.`,
      code: `import numpy as np
from scipy import stats

xa, na, xb, nb = 18, 300, 9, 300
pa, pb = xa / na, xb / nb
pool = (xa + xb) / (na + nb)                                  # 0.045
se0 = np.sqrt(pool * (1 - pool) * (1 / na + 1 / nb))          # the test's SE, from the pooled rate
z = (pa - pb) / se0
p = 2 * stats.norm.sf(abs(z))
se = np.sqrt(pa * (1 - pa) / na + pb * (1 - pb) / nb)         # the interval's SE, from each rate
low, high = (pa - pb) - 1.96 * se, (pa - pb) + 1.96 * se
print('pooled', pool, ' z', round(z, 3), ' p', round(p, 4), ' interval', round(low, 3), 'to', round(high, 3))`,
      expect: [
        { name: 'z', expr: 'round(z, 2) == 1.77', message: '' },
        { name: 'p', expr: 'round(p, 3) == 0.076', message: '' },
        { name: 'interval', expr: 'round(low, 3) == -0.003 and round(high, 3) == 0.063', message: '' },
      ],
      after: 'Two different standard errors, on purpose: the test asks "how surprising if the rates were equal?", so it uses the pooled rate; the interval estimates the gap, so it uses each line\'s own rate.',
    },
    atWork: {
      title: 'Did the new poka-yoke cut assembly errors?',
      story: `An error-proofing fixture (a poka-yoke) was fitted to an assembly cell. Before: **40 errors in 800** assemblies (5.0%). After: **18 in 750** (2.4%). The question, set before the change: **did errors go down?** Hₐ: p_before > p_after, α = 0.05.

Pooled p̂ = 58 ÷ 1,550 = 0.0374; SE = 0.00965; z = (0.050 − 0.024) ÷ 0.00965 = **2.70**; one-sided **p = 0.0035**.

Reject H₀: the error rate fell. The 95% interval for the drop, 0.026 ± 1.96 × 0.00952, is **0.7 to 4.5 percentage points**: a real improvement, though how big is still uncertain. One caution for any before-and-after study: something else may have changed at the same time (a new operator, a new batch of parts). The test says the rate changed, not why.`,
      code: `import numpy as np
from scipy import stats

x1, n1, x2, n2 = 40, 800, 18, 750                 # before, after
p1, p2 = x1 / n1, x2 / n2
pool = (x1 + x2) / (n1 + n2)
z = (p1 - p2) / np.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2))
p_value = stats.norm.sf(z)                         # Ha: before > after
se = np.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
low, high = (p1 - p2) - 1.96 * se, (p1 - p2) + 1.96 * se
print('z', round(z, 2), ' p', round(p_value, 4), ' drop between', round(low, 3), 'and', round(high, 3))`,
      expect: [
        { name: 'z', expr: 'round(z, 2) == 2.70', message: '' },
        { name: 'p', expr: 'round(p_value, 4) == 0.0035', message: '' },
        { name: 'interval', expr: 'round(low, 3) == 0.007 and round(high, 3) == 0.045', message: '' },
      ],
    },
    ml: `**A/B tests of conversion rates** (did the new page get more sign-ups?) are two-proportion z tests, and the sample-size sum is the same one: small lifts in a small rate need tens of thousands of visitors. In model evaluation, comparing the accuracy of two classifiers on **separate** test sets is a two-proportion test. On the **same** test set the results are paired, and McNemar's test is the right tool. And **fairness checks** compare a model's error rate between two groups of people: a two-proportion test says whether a gap is larger than chance.`,
    prediction: { question: 'Line A scraps 6% and Line B 3%, from 300 parts each. Is the difference significant at 5%?', answer: 'No: z = 1.77, p = 0.076. Rates from a few hundred parts wobble a lot, and a doubling of a small rate still needs more data to confirm.' },
    demo: {
      code: `import numpy as np
from scipy import stats

table = np.array([[18, 282],     # Line A: scrap, good
                  [9, 291]])     # Line B
chi2, p_chi, dof, expected = stats.chi2_contingency(table, correction=False)
print('chi-square p:', round(p_chi, 4))           # the same as the two-sided z test
print('Fisher exact p:', round(stats.fisher_exact(table).pvalue, 4))
print('expected counts if H0 is true:', expected.round(1).tolist())`,
      explain: [
        { code: 'chi2, p_chi, dof, expected = stats.chi2_contingency(table, correction=False)', meaning: 'The same question as a 2 × 2 table. Without the continuity correction, the chi-square test (module 6) gives exactly the two-sided z test\'s p-value: χ² = z².' },
        { code: "print('Fisher exact p:', round(stats.fisher_exact(table).pvalue, 4))", meaning: 'Fisher\'s exact test counts every table with these totals. No normal curve, so it is safe for small counts.' },
        { code: "print('expected counts if H0 is true:', expected.round(1).tolist())", meaning: 'The counts a shared rate of 4.5% predicts: 13.5 scrap per line. This is the condition check, all at least 10.' },
      ],
    },
    tasks: [
      { id: 'props-more', title: 'Same rates, more parts', predict: { q: 'Keep 6% against 3%. About how many parts per line until the two-sided test rejects?', options: ['About 400', 'About 3,000', 'About 320', 'About 10,000'], answer: 0, why: 'z grows like √n. z = 1.77 at 300 must reach 1.96, so about 1.23 × 300 ≈ 370 parts, and exact 6% and 3% counts first reach it at 400.' },
        task: 'Keep the rates at exactly **6%** and **3%**, two-sided, and grow both samples until the test **rejects H₀**.', goal: s => Math.abs(s.x1 / s.n1 - 0.06) < 1e-9 && Math.abs(s.x2 / s.n2 - 0.03) < 1e-9 && s.alt === 'two-sided' && s.reject,
        done: 'At 24 of 400 against 12 of 400, p = 0.041. The rates never changed; the evidence did.' },
      { id: 'props-side', title: 'A one-sided question', predict: { q: 'If the question had been "is Line A worse?" before the data came in, what would p be for 18/300 against 9/300?', options: ['About 0.038', 'About 0.076', 'About 0.152', 'About 0.962'], answer: 0, why: 'One tail instead of two: half the two-sided p.' },
        task: 'With **18 of 300** against **9 of 300**, set Hₐ to **p₁ > p₂**.', goal: s => s.x1 === 18 && s.n1 === 300 && s.x2 === 9 && s.n2 === 300 && s.alt === 'greater',
        done: 'p = 0.038 < 0.05. Legitimate only if "is Line A worse?" was the question before anyone saw the counts.' },
      { id: 'props-small', title: 'Too few defects', predict: { q: 'Line A: 2 of 40 scrapped, Line B: 1 of 40. Can you trust the z test?', options: ['No: about 1.5 scrap parts expected per line, far below 10', 'Yes: 40 parts per line is plenty', 'Only if both lines have the same n'], answer: 0, why: 'The condition is about expected counts of each outcome, not about n.' },
        task: 'Enter counts small enough that the **conditions fail** and the warning appears.', goal: s => s.warnings > 0,
        done: 'The warning names Fisher\'s exact test, which is in the live code. It counts every possible table instead of using the normal curve.' },
    ],
    challenge: {
      prompt: 'Day shift rejected **14 of 400** parts and night shift **29 of 420**. Test H₀: p_day = p_night against **Hₐ: p_day ≠ p_night**. Store the pooled proportion in `pool`, the z statistic in `z`, the two-sided p-value in `p`, and the 95% interval for p_day − p_night in `low` and `high`.',
      starter: `import numpy as np
from scipy import stats

x_day, n_day = 14, 400
x_night, n_night = 29, 420
pool = None
z = p = None
low = high = None`,
      solution: `import numpy as np
from scipy import stats

x_day, n_day = 14, 400
x_night, n_night = 29, 420
p1, p2 = x_day / n_day, x_night / n_night
pool = (x_day + x_night) / (n_day + n_night)
z = (p1 - p2) / np.sqrt(pool * (1 - pool) * (1 / n_day + 1 / n_night))
p = 2 * stats.norm.sf(abs(z))
se = np.sqrt(p1 * (1 - p1) / n_day + p2 * (1 - p2) / n_night)
low, high = (p1 - p2) - stats.norm.ppf(0.975) * se, (p1 - p2) + stats.norm.ppf(0.975) * se`,
      checks: [
        { name: 'pool', expr: 'abs(pool - 43 / 820) < 1e-12', message: 'All the rejects over all the parts: (14 + 29) ÷ (400 + 420).' },
        { name: 'z', expr: 'abs(z - (14/400 - 29/420) / np.sqrt(43/820 * (1 - 43/820) * (1/400 + 1/420))) < 1e-9', message: 'The standard error uses the pooled rate. Day minus night, so z is negative.' },
        { name: 'p', expr: 'abs(p - stats.chi2_contingency([[14, 386], [29, 391]], correction=False)[1]) < 1e-9', message: 'Two-sided: 2 × the area beyond |z|.' },
        { name: 'low and high', expr: 'abs(low - ((14/400 - 29/420) - 1.959963984540054 * np.sqrt(14/400*(1-14/400)/400 + 29/420*(1-29/420)/420))) < 1e-9 and abs(high - ((14/400 - 29/420) + 1.959963984540054 * np.sqrt(14/400*(1-14/400)/400 + 29/420*(1-29/420)/420))) < 1e-9', message: 'The interval uses each shift\'s own rate, not the pooled one.' },
      ],
      hints: ['p̂ for each shift is rejects ÷ parts.', 'The test\'s standard error: √(pool × (1 − pool) × (1/n₁ + 1/n₂)).', 'The interval\'s standard error: √(p̂₁(1 − p̂₁)/n₁ + p̂₂(1 − p̂₂)/n₂).'],
      transfer: 'Check your p against `stats.chi2_contingency([[14, 386], [29, 391]], correction=False)`. Then try `correction=True`, the default: why is its p a little bigger?',
    },
    quiz: [
      { q: 'In the two-proportion z test, the standard error uses …', options: ['The pooled p̂ from both samples together', 'Each sample\'s own p̂', 'Always p = 0.5', 'The larger of the two p̂ values'], answer: 0, why: 'Under H₀ both samples share one rate, best estimated from all the data.' },
      { q: 'Line A: 3 defects in 60. Line B: 1 in 60. What should you use?', options: ["Fisher's exact test", 'The two-proportion z test', 'A paired t test', 'Welch\'s t test'], answer: 0, why: 'About 2 defects expected per line: far below 10, so the normal approximation is poor.' },
    ],
  },
]
