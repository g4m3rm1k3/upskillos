// Module 6, "ANOVA and chi-square". The same shape as modules 1 to 5: why it matters, a reading in
// plain words, history, the symbols, a pencil example, a shop-floor use, the link to machine learning,
// a worked Python example, a playground with "predict, then break it" tasks, a Python challenge checked
// in Pyodide, and a quick check. Course sections 8.1–8.3 (the course's module 8); the numbers follow
// the course's module numbering and have not been checked against the syllabus.
//
// Module 4 compared two groups. Here there are three or more. Running a t test on every pair is the
// tempting mistake: each test has its own 5% false-alarm risk, and the risks pile up. ANOVA asks one
// question of all the groups at once, Tukey's method then says which pairs differ while keeping the
// total false-alarm risk at 5%, and the chi-square test does the same job for counts in categories.

const M = 'ANOVA and chi-square'

export const anovaLessons = [
  {
    id: 'stat-anova', module: M, title: 'One-way ANOVA: variance between and within groups', minutes: 30, playground: 'anova',
    course: '8.1',
    why: { title: 'Three machines, four suppliers, five settings: one question for all of them', story: 'Once there are more than two groups, comparing them two at a time goes wrong: with three machines there are three pairs, with five settings there are ten, and every extra test is another chance of a false alarm. Analysis of variance asks one question of all the groups at once: do the group means differ by more than the scatter inside the groups can explain?' },
    objective: 'Split the total variation into "between groups" and "within groups", build the ANOVA table, and read the F statistic and its p-value.',
    prose: [
      'The question: **H₀: μ₁ = μ₂ = … = μₖ** (all k group means are equal), against **Hₐ: at least one mean differs**. Note what Hₐ does not say: it does not say which group, or that all of them differ.',
      'The idea is to compare two kinds of spread. **Within groups:** how much parts from the *same* machine vary. That is the noise, and it is there whatever H₀ says. **Between groups:** how far each machine\'s mean sits from the **grand mean** (the mean of every value together). If H₀ is true, the group means differ only by noise, so the two kinds of spread should be about the same size.',
      'Each kind of spread starts as a **sum of squares**. **SSB** (between): for each group, its size times (its mean − the grand mean)², added up. **SSW** (within): every value\'s squared distance from its *own group\'s* mean, added up. They add up to the total: **SST = SSB + SSW**, the squared distance of every value from the grand mean.',
      'A sum of squares grows with how many pieces went into it, so each is divided by its **degrees of freedom** to give a **mean square**: **MSB = SSB ÷ (k − 1)** and **MSW = SSW ÷ (N − k)**, where N is the number of values in all. MSW is a pooled variance, the same idea as module 4\'s s_p², with k groups instead of two.',
      'The test statistic is their ratio, **F = MSB ÷ MSW**. Near 1: the group means are no further apart than noise would put them. Much bigger than 1: the means are further apart than noise explains. The p-value is the area to the right of F on an **F curve** with (k − 1, N − k) degrees of freedom: module 2\'s F distribution, now with a job.',
      '**Conditions:** independent random samples, each population roughly normal, and roughly **equal spreads** (a common rule: the largest group sd is less than twice the smallest). ANOVA copes well with mild non-normality when the groups are the same size.',
      '**What it does not tell you:** a significant F says the means are not all equal. To find *which* groups differ, use Tukey\'s method (the next lesson), not a pile of t tests.',
    ],
    history: 'Ronald Fisher invented the analysis of variance at the Rothamsted agricultural station in the early 1920s, to compare crop yields under many fertilisers at once, and set it out in his 1925 book *Statistical Methods for Research Workers*. He worked with the logarithm of the ratio; George Snedecor in Iowa tabulated the ratio itself in 1934 and named it **F** in Fisher\'s honour.',
    notation: [
      { tex: 'H_0: \\mu_1 = \\mu_2 = \\dots = \\mu_k', say: 'All k group means are equal. The alternative is "at least one differs".' },
      { tex: '\\bar x_j, \\; \\bar{\\bar x}', say: 'x̄ⱼ is group j\'s mean. The double bar, "x-double-bar", is the grand mean of every value together.' },
      { tex: 'SSB = \\sum_j n_j (\\bar x_j - \\bar{\\bar x})^2', say: 'The between-groups sum of squares: each group\'s size times its mean\'s squared distance from the grand mean, added over the groups.' },
      { tex: 'SSW = \\sum_j \\sum_i (x_{ij} - \\bar x_j)^2', say: 'The within-groups sum of squares: every value\'s squared distance from its own group\'s mean. x_ij is value i of group j.' },
      { tex: 'MSB = \\frac{SSB}{k - 1}, \\quad MSW = \\frac{SSW}{N - k}', say: 'Mean squares: each sum of squares divided by its degrees of freedom. N is the number of values in all.' },
      { tex: 'F = \\frac{MSB}{MSW}', say: 'The F statistic: between-groups spread over within-groups spread. About 1 if H₀ is true.' },
    ],
    procedure: ['Work out each group\'s mean and the grand mean.', 'SSB: for each group, n × (group mean − grand mean)²; add them.', 'SSW: each value\'s squared distance from its group mean; add them all.', 'MSB = SSB ÷ (k − 1), MSW = SSW ÷ (N − k), F = MSB ÷ MSW.', 'p-value: the area right of F on the F(k − 1, N − k) curve. If it is small, at least one mean differs: go on to Tukey.'],
    byHand: {
      title: 'Three machines, four parts each',
      work: `Three machines make the same bushing. Four parts from each, bore diameter in hundredths of a millimetre over nominal:
**A: 7, 11, 8, 10**, **B: 10, 14, 11, 13**, **C: 13, 17, 14, 16**. Do the machines differ? α = 0.05.

| Step | A | B | C |
|---|---:|---:|---:|
| mean | 36 ÷ 4 = **9** | 48 ÷ 4 = **12** | 60 ÷ 4 = **15** |
| deviations from own mean | −2, 2, −1, 1 | −2, 2, −1, 1 | −2, 2, −1, 1 |
| squared, added | 4 + 4 + 1 + 1 = 10 | 10 | 10 |
| mean − grand mean (12) | −3 | 0 | 3 |
| 4 × that² | 36 | 0 | 36 |

| Source | SS | df | MS | F |
|---|---:|---:|---:|---:|
| between machines | 36 + 0 + 36 = **72** | k − 1 = 2 | 72 ÷ 2 = **36** | 36 ÷ 3.333 = **10.8** |
| within machines | 10 + 10 + 10 = **30** | N − k = 9 | 30 ÷ 9 = **3.333** | |
| total | **102** | 11 | | |

The F table gives **4.256** for (2, 9) degrees of freedom at 5%. **10.8 is far beyond it** (p = 0.0041): at least one machine's mean differs. The machines' means are 3 apart; the parts inside one machine wobble by only about √3.333 ≈ 1.8. That is what F = 10.8 says in one number.

η² = SSB ÷ SST = 72 ÷ 102 = **0.71**: 71% of the variation in the diameters is explained by which machine made the part.`,
      code: `import numpy as np
from scipy import stats

a = np.array([7, 11, 8, 10])
b = np.array([10, 14, 11, 13])
c = np.array([13, 17, 14, 16])
groups = [a, b, c]
grand = np.concatenate(groups).mean()                               # 12
ssb = sum(len(g) * (g.mean() - grand) ** 2 for g in groups)         # 72
ssw = sum(((g - g.mean()) ** 2).sum() for g in groups)              # 30
k, N = len(groups), sum(len(g) for g in groups)
msb, msw = ssb / (k - 1), ssw / (N - k)
F = msb / msw
p = stats.f(k - 1, N - k).sf(F)                                     # area right of F
print('SSB', ssb, ' SSW', ssw, ' MSB', msb, ' MSW', round(msw, 3), ' F', round(F, 3), ' p', round(p, 4))
print(stats.f_oneway(a, b, c))                                      # the one-call version`,
      expect: [
        { name: 'sums of squares', expr: 'ssb == 72 and ssw == 30', message: '' },
        { name: 'F', expr: 'abs(F - 10.8) < 1e-9 and abs(stats.f_oneway(a, b, c).statistic - F) < 1e-9', message: '' },
        { name: 'p', expr: 'round(p, 4) == 0.0041', message: '' },
        { name: 'F table', expr: 'round(stats.f(2, 9).ppf(0.95), 3) == 4.256', message: '' },
      ],
      after: '`stats.f(k - 1, N - k).sf(F)` is the area to the right of F: "sf" is the survival function, 1 minus the area to the left. `f_oneway` does the whole table in one call, but only prints F and p.',
    },
    atWork: {
      title: 'Does a longer cooling time cut warpage?',
      story: `A moulded lid warps as it cools. The process engineer tries three cooling times, **10, 15 and 20 seconds**, six lids each, and measures warpage in mm:

| cooling | lids | mean warpage |
|---|---|---:|
| 10 s | 0.62, 0.71, 0.58, 0.66, 0.69, 0.64 | **0.650** |
| 15 s | 0.55, 0.60, 0.52, 0.58, 0.61, 0.56 | **0.570** |
| 20 s | 0.53, 0.57, 0.50, 0.56, 0.59, 0.54 | **0.548** |

One-way ANOVA: **F = 11.79** on (2, 15) degrees of freedom, **p = 0.0008**. Cooling time matters.

That is not yet a decision. Every extra second of cooling is a second on every cycle, so the real question is whether 20 s is better than 15 s, and ANOVA cannot answer it. The next lesson's Tukey test does, and the answer saves money.`,
      code: `import numpy as np
from scipy import stats

c10 = np.array([0.62, 0.71, 0.58, 0.66, 0.69, 0.64])
c15 = np.array([0.55, 0.60, 0.52, 0.58, 0.61, 0.56])
c20 = np.array([0.53, 0.57, 0.50, 0.56, 0.59, 0.54])
r = stats.f_oneway(c10, c15, c20)
print('means', c10.mean(), c15.mean(), round(c20.mean(), 3))
print('F =', round(r.statistic, 2), ' p =', round(r.pvalue, 4))
print('largest sd / smallest sd:', round(max(g.std(ddof=1) for g in (c10, c15, c20)) / min(g.std(ddof=1) for g in (c10, c15, c20)), 2))`,
      expect: [
        { name: 'F', expr: 'round(r.statistic, 2) == 11.79', message: '' },
        { name: 'p', expr: 'round(r.pvalue, 4) == 0.0008', message: '' },
      ],
    },
    ml: `Scikit-learn's **f_classif** scores each feature with exactly this one-way ANOVA F: the classes are the groups, and a feature whose mean differs strongly between classes gets a big F and is kept by **SelectKBest**. The same split of variation into "explained" and "left over" is the heart of every model score: R² in regression (module 5) is SSB ÷ SST when the "groups" are the model's predictions, and a decision tree chooses each split to make the within-group sum of squares as small as possible.`,
    prediction: { question: 'Three machines\' mean diameters are 12.0, 12.2 and 12.4 mm. Is that a real difference?', answer: 'It depends on the scatter inside each machine. If parts from one machine vary by ±0.01 mm, the machines plainly differ; if they vary by ±1 mm, these means are well inside the noise.' },
    demo: {
      code: `import pandas as pd
from scipy import stats
import statsmodels.api as sm
from statsmodels.formula.api import ols

df = pd.DataFrame({
    'machine': ['A'] * 4 + ['B'] * 4 + ['C'] * 4,
    'bore':    [7, 11, 8, 10, 10, 14, 11, 13, 13, 17, 14, 16],
})
print(df.groupby('machine')['bore'].agg(['count', 'mean', 'std']))
print(stats.f_oneway(*[g['bore'] for _, g in df.groupby('machine')]))

model = ols('bore ~ C(machine)', data=df).fit()
print(sm.stats.anova_lm(model, typ=2))`,
      explain: [
        { code: "print(df.groupby('machine')['bore'].agg(['count', 'mean', 'std']))", meaning: 'Look first: each group\'s size, mean and sd. The sds are equal here, so the equal-spread condition holds.' },
        { code: "print(stats.f_oneway(*[g['bore'] for _, g in df.groupby('machine')]))", meaning: 'One column of values per group, unpacked into f_oneway. It prints F and p, nothing else.' },
        { code: "model = ols('bore ~ C(machine)', data=df).fit()", meaning: 'The same ANOVA as a regression model: C(machine) turns the machine names into categories. This is how courses and Minitab build the full table.' },
        { code: 'print(sm.stats.anova_lm(model, typ=2))', meaning: 'The ANOVA table: sum_sq is SSB (the C(machine) row) and SSW (Residual), df, F and PR(>F), the p-value.' },
      ],
    },
    tasks: [
      { id: 'anova-equal', title: 'No difference at all', predict: { q: 'If the three machines have exactly the same mean, what is F?', options: ['0', 'About 1', 'It depends on the spread'], answer: 0, why: 'Equal means sit on the grand mean, so SSB = 0 and F = 0 ÷ MSW = 0. Real samples from equal machines give F near 1, because their means wobble.' },
        task: 'Move B and C until **F is 0**.', goal: s => s.F < 1e-9,
        done: 'F = 0: the between-groups sum of squares is empty. With real data this never happens; sample means always wobble a little, which is why F hovers around 1 when H₀ is true.' },
      { id: 'anova-n', title: 'Small gaps, more parts', predict: { q: 'Gaps of 1 and 2 with sd 2 give F = 1.5 at 6 parts per machine. F = n ÷ 4 here. About how many parts per machine until ANOVA rejects?', options: ['About 14', 'About 7', 'About 50', 'It never will'], answer: 0, why: 'F grows with n while the cutoff falls towards 3; they cross between 13 and 14 parts per machine.' },
        task: 'Keep the gaps at **1** and **2** and the sd at **2**, and raise the parts per machine until ANOVA **rejects H₀**.', goal: s => s.gapB === 1 && s.gapC === 2 && s.sd === 2 && s.reject,
        done: 'At 14 parts per machine F = 3.5, beyond the cutoff of 3.24. The gaps never changed: more parts make the means steadier, and the same gap becomes convincing.' },
      { id: 'anova-one', title: 'One machine off', predict: { q: 'With 6 parts per machine and sd 2, B level with A: how far must C move on its own before ANOVA rejects?', options: ['About 3', 'About 1', 'About 8'], answer: 0, why: 'Here F = C\'s gap² ÷ 2, and the cutoff for (2, 15) df is 3.68, so the gap must pass about 2.7.' },
        task: 'Set **B\'s gap to 0**, keep **6 parts** and **sd 2**, and move C until ANOVA **rejects H₀**.', goal: s => s.gapB === 0 && s.n === 6 && s.sd === 2 && s.reject,
        done: 'C at 3 gives F = 4.5, p = 0.029. ANOVA says "at least one machine differs", and here it is C. With real data you would not know which one: that is the next lesson\'s job.' },
    ],
    challenge: {
      prompt: 'Part weights (g) from three moulds are in `m1`, `m2` and `m3`. Work out the grand mean in `grand`, the between-groups and within-groups sums of squares in `ssb` and `ssw`, the F statistic in `F`, and its p-value in `p`.',
      starter: `import numpy as np
from scipy import stats

m1 = np.array([24.8, 25.1, 24.9, 25.3, 25.0, 24.9])
m2 = np.array([25.2, 25.4, 25.1, 25.5, 25.3, 25.3])
m3 = np.array([24.9, 25.2, 25.0, 25.1, 24.8, 25.0])
grand = None
ssb = ssw = None
F = p = None`,
      solution: `import numpy as np
from scipy import stats

m1 = np.array([24.8, 25.1, 24.9, 25.3, 25.0, 24.9])
m2 = np.array([25.2, 25.4, 25.1, 25.5, 25.3, 25.3])
m3 = np.array([24.9, 25.2, 25.0, 25.1, 24.8, 25.0])
groups = [m1, m2, m3]
grand = np.concatenate(groups).mean()
ssb = sum(len(g) * (g.mean() - grand) ** 2 for g in groups)
ssw = sum(((g - g.mean()) ** 2).sum() for g in groups)
F = (ssb / 2) / (ssw / 15)
p = stats.f(2, 15).sf(F)`,
      checks: [
        { name: 'grand', expr: 'abs(grand - np.concatenate([m1, m2, m3]).mean()) < 1e-12', message: 'The grand mean is the mean of all 18 weights together.' },
        { name: 'ssb and ssw', expr: 'abs(ssb - sum(6 * (g.mean() - np.concatenate([m1, m2, m3]).mean()) ** 2 for g in [m1, m2, m3])) < 1e-9 and abs(ssw - sum(((g - g.mean()) ** 2).sum() for g in [m1, m2, m3])) < 1e-9', message: 'SSB: 6 × (group mean − grand mean)², added over the moulds. SSW: each weight minus its own mould\'s mean, squared, added.' },
        { name: 'F and p', expr: 'abs(F - stats.f_oneway(m1, m2, m3).statistic) < 1e-9 and abs(p - stats.f_oneway(m1, m2, m3).pvalue) < 1e-9', message: 'F = (SSB ÷ 2) ÷ (SSW ÷ 15); p = stats.f(2, 15).sf(F). Check against stats.f_oneway(m1, m2, m3).' },
      ],
      hints: ['`np.concatenate([m1, m2, m3])` puts all the weights in one array.', 'k = 3 moulds and N = 18 weights, so the degrees of freedom are 2 and 15.', '`stats.f(dfn, dfd).sf(F)` is the area to the right of F.'],
      transfer: 'Check the equal-spread condition: work out each mould\'s sd. Is the largest less than twice the smallest? Then print η² = SSB ÷ (SSB + SSW): how much of the weight variation is the mould?',
    },
    quiz: [
      { q: 'ANOVA on four suppliers gives p = 0.003. What can you conclude?', options: ['At least one supplier\'s mean differs from the others', 'All four suppliers differ from each other', 'Supplier 4 is the best', 'The spreads differ'], answer: 0, why: 'Hₐ is "not all equal". Which ones differ is a separate question, for Tukey\'s method.' },
      { q: 'F is close to 1. What does that suggest?', options: ['The group means are about as far apart as noise alone would put them', 'The groups certainly differ', 'There is no variation within groups', 'The test was run wrongly'], answer: 0, why: 'Under H₀, MSB and MSW both estimate the same noise variance, so their ratio is about 1.' },
    ],
  },

  {
    id: 'stat-tukey', module: M, title: 'Tukey\'s HSD: which groups differ', minutes: 25, playground: 'tukey',
    course: '8.2',
    why: { title: 'ANOVA says "something differs". Which thing?', story: 'A significant ANOVA starts the real work: is it the 10-second cooling that is worse, or are all three times different? Testing every pair with its own t test looks natural and is wrong, because the false-alarm risks of the separate tests add up. Tukey\'s method tests every pair at once and keeps the chance of even one false alarm at 5%.' },
    objective: 'Explain the family-wise error rate, work out Tukey\'s honestly significant difference, and read a Tukey table to say which pairs of groups differ.',
    prose: [
      'With k groups there are **k(k − 1) ÷ 2 pairs**: 3 for three groups, 6 for four, 10 for five. Test each pair at α = 0.05 and each test has a 5% chance of a false alarm when there is no difference. Across many tests those chances pile up: with 10 independent tests the chance of **at least one** false alarm is 1 − 0.95¹⁰ ≈ **40%**. That total risk is the **family-wise error rate**.',
      '**Tukey\'s honestly significant difference** (HSD) fixes it by asking a different question: not "is this pair\'s gap surprising?" but "is this gap surprising **for the biggest gap among k means**?" The biggest of several gaps is naturally large, so the cutoff is set higher. Its distribution is the **studentized range**, q, with k groups and the within-groups degrees of freedom N − k.',
      'With equal group sizes n, two means differ when their gap is bigger than **HSD = q* × √(MSW ÷ n)**. MSW comes straight from the ANOVA table, and q* from a table (or `stats.studentized_range.ppf(0.95, k, N − k)`). One yardstick for every pair.',
      'Software gives each pair a **confidence interval for the difference** and an adjusted p-value. A pair differs when its interval leaves out 0. With unequal group sizes, the Tukey–Kramer version uses √(MSW/2 × (1/nᵢ + 1/nⱼ)) for each pair; statsmodels and scipy do this for you.',
      '**Read the results as groups:** the usual summary lists which means are "not distinguishable". In the by-hand example below, A and B cannot be told apart, nor B and C, yet A and C can. That is not a contradiction: B sits between them, and 3 hundredths of a millimetre is not enough evidence while 6 is.',
      'Run Tukey after a significant ANOVA. (If ANOVA does not reject, Tukey will almost never find a pair; the two are built on the same MSW.)',
    ],
    history: 'John Tukey proposed the "honestly significant difference" in an unpublished 1953 manuscript, *The Problem of Multiple Comparisons*, which circulated for forty years before it was printed. "Honestly" was a dig at running many t tests and reporting whichever came out significant. Charles Kramer extended it to unequal group sizes in 1956. The studentized range itself goes back to Student (Gosset) and to Newman in 1939.',
    notation: [
      { tex: '\\frac{k(k-1)}{2}', say: 'The number of pairs among k groups.' },
      { tex: '1 - (1 - \\alpha)^m', say: 'The chance of at least one false alarm in m independent tests, each at level α.' },
      { tex: 'q^*_{k,\\,N-k}', say: 'The studentized range cutoff for k groups and N − k within-groups degrees of freedom, from a table.' },
      { tex: 'HSD = q^* \\sqrt{\\frac{MSW}{n}}', say: 'The honestly significant difference: any two means further apart than this differ. n is the size of each group.' },
    ],
    procedure: ['Run the ANOVA and take MSW and its degrees of freedom N − k.', 'Look up q* for k groups and N − k df at your α.', 'HSD = q* × √(MSW ÷ n), with n per group.', 'For each pair, compare |mean gap| with HSD: bigger means the pair differs.', 'Summarise which groups can and cannot be told apart.'],
    byHand: {
      title: 'The three machines again: which ones differ?',
      work: `From the ANOVA in the last lesson: machine means **9, 12 and 15**, n = **4** parts each, **MSW = 3.333** on **9** degrees of freedom. ANOVA rejected H₀. Now: which machines differ?

| Step | Working | Result |
|---|---|---:|
| q* (table: k = 3, df = 9, 5%) | | 3.948 |
| standard error of a mean | √(3.333 ÷ 4) | 0.913 |
| HSD | 3.948 × 0.913 | **3.604** |

| Pair | gap | bigger than 3.604? | Tukey's p |
|---|---:|---|---:|
| B − A | 3 | no | 0.103 |
| C − B | 3 | no | 0.103 |
| C − A | **6** | **yes** | **0.0031** |

Only **A and C differ**. B cannot be separated from either. With four parts per machine, a 3-hundredths gap is not enough evidence; a 6-hundredths gap is.

**Why not three t tests?** Each at 5%, the three together run about a 14% chance of a false alarm (1 − 0.95³) when the machines are identical. Tukey keeps that chance at 5% for the whole family.`,
      code: `import numpy as np
from scipy import stats

a = np.array([7, 11, 8, 10])
b = np.array([10, 14, 11, 13])
c = np.array([13, 17, 14, 16])
msw = sum(((g - g.mean()) ** 2).sum() for g in (a, b, c)) / 9      # 3.333
q_star = stats.studentized_range.ppf(0.95, 3, 9)                  # k = 3 groups, df = 9
hsd = q_star * np.sqrt(msw / 4)
print('q* =', round(q_star, 3), ' HSD =', round(hsd, 3))

res = stats.tukey_hsd(a, b, c)
print(res)
p = res.pvalue                                                    # p[i, j]: group i against group j`,
      expect: [
        { name: 'q*', expr: 'round(q_star, 3) == 3.948', message: '' },
        { name: 'HSD', expr: 'round(hsd, 3) == 3.604', message: '' },
        { name: 'p-values', expr: 'round(p[0, 1], 3) == 0.103 and round(p[1, 2], 3) == 0.103 and round(p[0, 2], 4) == 0.0031', message: '' },
      ],
      after: '`stats.tukey_hsd` prints every pair with its difference, adjusted p-value and interval. `res.pvalue[i, j]` is the p-value for group i against group j, in the order you passed them.',
    },
    atWork: {
      title: 'Is 20 seconds of cooling worth it?',
      story: `The last lesson's ANOVA said cooling time affects warpage (p = 0.0008). The cycle costs money by the second, so the question is which times differ:

| Pair | mean gap (mm) | Tukey's p | 95% interval |
|---|---:|---:|---|
| 10 s against 15 s | 0.080 | **0.0066** | 0.023 to 0.137 |
| 10 s against 20 s | 0.102 | **0.0009** | 0.044 to 0.159 |
| 15 s against 20 s | 0.022 | **0.60** | −0.036 to 0.079 |

**10 s is worse than both; 15 s and 20 s cannot be told apart.** Run at 15 s: 5 seconds saved on every cycle with no evidence of more warpage. Only if the 0.022 mm that 20 s might save mattered to the customer would a bigger trial be worth running.`,
      code: `import numpy as np
from scipy import stats

c10 = np.array([0.62, 0.71, 0.58, 0.66, 0.69, 0.64])
c15 = np.array([0.55, 0.60, 0.52, 0.58, 0.61, 0.56])
c20 = np.array([0.53, 0.57, 0.50, 0.56, 0.59, 0.54])
res = stats.tukey_hsd(c10, c15, c20)
ci = res.confidence_interval()
print(res)
print('15 s vs 20 s interval:', round(ci.low[1, 2], 3), 'to', round(ci.high[1, 2], 3))`,
      expect: [
        { name: '10 s differs', expr: 'round(res.pvalue[0, 1], 4) == 0.0066 and round(res.pvalue[0, 2], 4) == 0.0009', message: '' },
        { name: '15 s and 20 s do not', expr: 'round(res.pvalue[1, 2], 2) == 0.60', message: '' },
        { name: 'interval', expr: 'round(ci.low[1, 2], 3) == -0.036 and round(ci.high[1, 2], 3) == 0.079', message: '' },
      ],
    },
    ml: `Every time you try many models, feature sets or hyperparameter settings and keep the best score, you are making multiple comparisons. The winner of 50 settings on one validation set looks better than it is, for the same reason the biggest of many gaps is large by chance; that is one reason a final **held-out test set** is touched only once. When you compare several models properly, the tools are the same family as Tukey's: the **Friedman test** across datasets, followed by the **Nemenyi** post-hoc test, which is Tukey's idea for ranks. In large-scale testing (thousands of features or genes), the false discovery rate (**Benjamini–Hochberg**) relaxes "no false alarms at all" to "few of the discoveries are false".`,
    prediction: { question: 'You compare 5 suppliers by running a t test on every pair, each at α = 0.05. If all suppliers are identical, how likely is at least one "significant" difference?', answer: 'About 40%: 10 pairs, and 1 − 0.95¹⁰ ≈ 0.40. (The tests share data, so the true figure is a little lower, but far above 5%.)' },
    demo: {
      code: `import pandas as pd
from statsmodels.stats.multicomp import pairwise_tukeyhsd

df = pd.DataFrame({
    'machine': ['A'] * 4 + ['B'] * 4 + ['C'] * 4,
    'bore':    [7, 11, 8, 10, 10, 14, 11, 13, 13, 17, 14, 16],
})
result = pairwise_tukeyhsd(df['bore'], df['machine'], alpha=0.05)
print(result)
print(result.reject)`,
      explain: [
        { code: "result = pairwise_tukeyhsd(df['bore'], df['machine'], alpha=0.05)", meaning: 'statsmodels\' version takes one column of values and one column of group names, the shape data usually comes in.' },
        { code: 'print(result)', meaning: 'One row per pair: meandiff (group2 − group1), p-adj (the Tukey-adjusted p-value), the interval lower and upper, and reject.' },
        { code: 'print(result.reject)', meaning: 'True only for A against C: the same answer as the HSD worked by hand.' },
      ],
    },
    tasks: [
      { id: 'tukey-family', title: 'How fast false alarms pile up', predict: { q: 'How many groups until separate t tests on every pair have about a 40% chance of at least one false alarm?', options: ['5 groups (10 pairs)', '3 groups (3 pairs)', '10 groups (45 pairs)', '20 groups'], answer: 0, why: '1 − 0.95¹⁰ ≈ 0.40.' },
        task: 'In the false-alarm panel, set the number of groups so that separate t tests run a **40% to 50%** chance of at least one false alarm.', goal: s => s.family >= 0.4 && s.family < 0.5,
        done: 'Five groups, ten pairs: 40%. Tukey\'s method keeps the same family at 5%. By seven groups, separate tests raise a false alarm two times in three.' },
      { id: 'tukey-one', title: 'ANOVA yes, one pair only', predict: { q: 'Can ANOVA reject while Tukey finds only one pair that differs?', options: ['Yes: one pair can carry the whole difference', 'No: if ANOVA rejects, every pair differs', 'No: Tukey always finds more than ANOVA'], answer: 0, why: 'Hₐ is "at least one differs". Often only the two extreme groups are far enough apart.' },
        task: 'Find settings where **ANOVA rejects** and Tukey finds **exactly one** pair that differs.', goal: s => s.anovaReject && s.differ === 1,
        done: 'Only the two extreme groups are told apart; the middle ones overlap with both. This is the usual pattern with evenly spaced means and modest samples.' },
      { id: 'tukey-all', title: 'Every pair different', predict: { q: 'To make all six pairs differ, what matters most?', options: ['Gaps between neighbouring means bigger than the HSD', 'A big F', 'Equal group sizes'], answer: 0, why: 'Every pair, including the closest two, must be further apart than the one yardstick.' },
        task: 'Make Tukey find **all six** pairs different.', goal: s => s.differ === 6,
        done: 'Each neighbouring gap now beats the HSD. Watch the yardstick: more parts per group or a smaller sd shrinks it, so smaller gaps are enough.' },
    ],
    challenge: {
      prompt: 'Cycle times (s) on four fixtures, five cycles each, are in the dictionary `fx`. Store the studentized range cutoff for α = 0.05 in `q_star`, the HSD in `hsd`, and in `differ` a list of the pairs that differ, each as a tuple of names in alphabetical order, such as `(\'A\', \'B\')`.',
      starter: `import numpy as np
from scipy import stats

fx = {'A': [41, 44, 42, 45, 43],
      'B': [46, 48, 45, 49, 47],
      'C': [42, 45, 43, 44, 41],
      'D': [51, 53, 50, 54, 52]}
q_star = None
hsd = None
differ = []`,
      solution: `import numpy as np
from scipy import stats
from itertools import combinations

fx = {'A': [41, 44, 42, 45, 43],
      'B': [46, 48, 45, 49, 47],
      'C': [42, 45, 43, 44, 41],
      'D': [51, 53, 50, 54, 52]}
groups = {k: np.array(v) for k, v in fx.items()}
k, n = len(groups), 5
N = k * n
msw = sum(((g - g.mean()) ** 2).sum() for g in groups.values()) / (N - k)
q_star = stats.studentized_range.ppf(0.95, k, N - k)
hsd = q_star * np.sqrt(msw / n)
differ = [(a, b) for a, b in combinations(sorted(groups), 2)
          if abs(groups[a].mean() - groups[b].mean()) > hsd]`,
      checks: [
        { name: 'q_star', expr: 'abs(q_star - stats.studentized_range.ppf(0.95, 4, 16)) < 1e-9', message: 'k = 4 fixtures and N − k = 20 − 4 = 16 degrees of freedom: stats.studentized_range.ppf(0.95, 4, 16).' },
        { name: 'hsd', expr: 'abs(hsd - stats.studentized_range.ppf(0.95, 4, 16) * np.sqrt(2.5 / 5)) < 1e-9', message: 'HSD = q* × √(MSW ÷ n). MSW is the within-groups sum of squares ÷ 16.' },
        { name: 'differ', expr: "sorted(tuple(x) for x in differ) == sorted(tuple(sorted(p)) for i, j, p in [(i, j, (list(fx)[i], list(fx)[j])) for i in range(4) for j in range(i + 1, 4)] if stats.tukey_hsd(*[np.array(v) for v in fx.values()]).pvalue[i, j] < 0.05)", message: 'A pair differs when its gap in means is bigger than the HSD. stats.tukey_hsd agrees: compare with its p-values.' },
      ],
      hints: ['`itertools.combinations(sorted(names), 2)` gives every pair once, in alphabetical order.', 'MSW: every value\'s squared distance from its own fixture\'s mean, added up, divided by N − k.', '`stats.studentized_range.ppf(0.95, k, df)` is the table value q*.'],
      transfer: 'Fixtures A and C cannot be told apart. Check `stats.tukey_hsd(*[np.array(v) for v in fx.values()])`: which pair has the largest p-value, and what is its interval for the difference?',
    },
    quiz: [
      { q: 'Why not run a t test on every pair of groups?', options: ['Each test adds its own chance of a false alarm, so the total risk grows far past α', 't tests cannot handle more than two groups at once', 'They give the same answer as Tukey anyway', 'They need equal sample sizes'], answer: 0, why: 'With m tests the chance of at least one false alarm is up to 1 − (1 − α)^m.' },
      { q: 'Tukey says A–B differ and B–C differ, but A–C do not. Which picture fits?', options: ['B is far from both A and C, which are close together', 'A, B and C are evenly spaced', 'All three means are equal', 'The test has gone wrong'], answer: 0, why: 'A and C sit together with B on its own: B is the odd one out.' },
    ],
  },

  {
    id: 'stat-chi-square', module: M, title: 'Chi-square tests: counts in categories', minutes: 30, playground: 'chisq',
    course: '8.3',
    why: { title: 'Does the night shift make a different kind of defect?', story: 'Much shop-floor data is not measurements but counts in categories: pass, rework or scrap; defect type by shift; complaints by product. The chi-square test asks whether two such classifications are related, or whether one set of counts matches what you expected. It is the ANOVA of counts: one test for the whole table.' },
    objective: 'Work out expected counts for a two-way table, add up the chi-square statistic, give its degrees of freedom and p-value, and choose between the independence, homogeneity and goodness-of-fit questions.',
    prose: [
      'A **two-way table** (a contingency table) counts each item by two categorical variables, for example shift (day, night) and outcome (pass, rework, scrap). The question: are the two **independent**? If outcome does not depend on shift, both shifts should have the same mix of outcomes.',
      '**Expected counts** say what the table would look like if H₀ were exactly true: **expected = row total × column total ÷ grand total**. If 80% of all parts pass, then 80% of the day shift\'s parts should pass, and 80% of the night shift\'s.',
      'Each cell then gives a **contribution (O − E)² ÷ E**: the squared gap between what was observed and what was expected, scaled by the expected count so that a gap of 5 counts more when only 5 were expected than when 500 were. The **chi-square statistic** adds them up: **χ² = Σ (O − E)² ÷ E**. It is 0 when every cell matches and grows as the table moves away from independence.',
      'The **degrees of freedom** are **(rows − 1) × (columns − 1)**: once the totals are fixed, that many cells can be chosen freely and the rest follow. The p-value is the area to the right of χ² on module 2\'s chi-square curve. The test is always one-sided: only large χ² is evidence against H₀.',
      '**Three questions, one arithmetic.** *Independence:* one sample, two variables measured on each item (shift and outcome of each part). *Homogeneity:* separate samples from several groups, one variable (200 parts from each of four mould cavities: is the defect rate the same?). The calculation is identical. *Goodness of fit:* one variable against a claimed set of proportions (are defects spread evenly over the five weekdays?), with df = categories − 1, `stats.chisquare`.',
      '**Conditions:** counts of individual items (not percentages or means), independent items, and every **expected** count at least **5**. Below that, merge categories or use Fisher\'s exact test. A 2 × 2 table gives the same p-value as module 4\'s two-proportion z test: χ² = z².',
      '**After a significant result,** look at the contributions: the cells with the biggest (O − E)² ÷ E show where the table departs from independence.',
    ],
    history: 'Karl Pearson introduced the chi-square test in 1900, in a paper on whether data could reasonably have come from a given distribution; one of his examples was 26,306 throws of twelve dice. He gave the wrong degrees of freedom for contingency tables. Ronald Fisher corrected them in 1922 to (r − 1)(c − 1), starting a feud that lasted until Pearson\'s death. Fisher also designed the exact test for small tables.',
    notation: [
      { tex: 'O, \\; E', say: 'A cell\'s observed count and its expected count if H₀ is true.' },
      { tex: 'E = \\frac{\\text{row total} \\times \\text{column total}}{\\text{grand total}}', say: 'The expected count for a cell of a two-way table, under independence.' },
      { tex: '\\chi^2 = \\sum \\frac{(O - E)^2}{E}', say: '"Chi-square" (chi rhymes with "sky"): each cell\'s squared gap over its expected count, added over every cell.' },
      { tex: 'df = (r - 1)(c - 1)', say: 'Degrees of freedom for a table with r rows and c columns. For goodness of fit, df = categories − 1.' },
    ],
    procedure: ['Write the table with its row, column and grand totals.', 'Expected count for every cell: row total × column total ÷ grand total. Check all are at least 5.', 'Each cell\'s contribution: (O − E)² ÷ E. Add them all: that is χ².', 'df = (rows − 1) × (columns − 1); p-value: the area right of χ².', 'If significant, point to the cells with the biggest contributions.'],
    byHand: {
      title: 'Day shift, night shift, and what happens to the parts',
      work: `100 parts from each shift, each one passed, sent to rework, or scrapped. Is the outcome related to the shift? α = 0.05.

| observed | pass | rework | scrap | total |
|---|---:|---:|---:|---:|
| day | 88 | 9 | 3 | 100 |
| night | 72 | 21 | 7 | 100 |
| total | 160 | 30 | 10 | **200** |

**Expected**, if the outcome does not depend on the shift: each cell is row total × column total ÷ 200. Day, pass: 100 × 160 ÷ 200 = **80**. Every cell:

| expected | pass | rework | scrap |
|---|---:|---:|---:|
| day | 80 | 15 | 5 |
| night | 80 | 15 | 5 |

| contribution (O − E)² ÷ E | pass | rework | scrap |
|---|---:|---:|---:|
| day | 8² ÷ 80 = 0.8 | 6² ÷ 15 = 2.4 | 2² ÷ 5 = 0.8 |
| night | 0.8 | 2.4 | 0.8 |

**χ² = 0.8 + 2.4 + 0.8 + 0.8 + 2.4 + 0.8 = 8.0.** df = (2 − 1) × (3 − 1) = **2**. The chi-square table gives **5.991** at 5%, so **8.0 is beyond it** (p = 0.018): the outcome is related to the shift. The **rework** cells contribute most: night sends more than twice as many parts to rework.

Every expected count is at least 5 (the scrap cells are exactly 5), so the condition just holds.`,
      code: `import numpy as np
from scipy import stats

observed = np.array([[88, 9, 3],     # day: pass, rework, scrap
                     [72, 21, 7]])   # night
rows = observed.sum(axis=1, keepdims=True)      # [[100], [100]]
cols = observed.sum(axis=0, keepdims=True)      # [[160, 30, 10]]
expected = rows * cols / observed.sum()          # row total × column total ÷ grand total
parts = (observed - expected) ** 2 / expected
chi2 = parts.sum()
df = (observed.shape[0] - 1) * (observed.shape[1] - 1)
p = stats.chi2(df).sf(chi2)
print(expected)
print(parts)
print('chi2 =', chi2, ' df =', df, ' p =', round(p, 4))
print(stats.chi2_contingency(observed))          # the one-call version`,
      expect: [
        { name: 'expected', expr: 'expected.tolist() == [[80, 15, 5], [80, 15, 5]]', message: '' },
        { name: 'chi2', expr: 'abs(chi2 - 8) < 1e-9 and abs(stats.chi2_contingency(observed)[0] - 8) < 1e-9', message: '' },
        { name: 'df and p', expr: 'df == 2 and round(p, 3) == 0.018', message: '' },
        { name: 'table value', expr: 'round(stats.chi2(2).ppf(0.95), 3) == 5.991', message: '' },
      ],
      after: '`keepdims=True` keeps the totals as a column and a row, so multiplying them gives the whole grid of row × column products at once. `chi2_contingency` returns χ², p, df and the expected table. (For a 2 × 2 table it applies a continuity correction unless you pass `correction=False`.)',
    },
    atWork: {
      title: 'Four mould cavities, one of them worse?',
      story: `A four-cavity mould makes clips. Quality takes **200 clips from each cavity** and counts the defective ones: **12, 9, 25 and 10**. Is the defect rate the same in every cavity? This is the **homogeneity** question: four separate samples, one yes/no variable.

All together 56 of 800 are defective (7%), so each cavity expects **14** defective and 186 good. χ² = **12.75** on (4 − 1) × (2 − 1) = **3** degrees of freedom, **p = 0.0052**: the cavities differ.

The contributions point straight at the cause: cavity 3's defective cell gives (25 − 14)² ÷ 14 = **8.64** of the 12.75. Check cavity 3's gate and venting before anything else.`,
      code: `import numpy as np
from scipy import stats

table = np.array([[12, 188], [9, 191], [25, 175], [10, 190]])   # each cavity: defective, good
chi2, p, df, expected = stats.chi2_contingency(table)
parts = (table - expected) ** 2 / expected
print('expected per cavity:', expected[0])
print('chi2 =', round(chi2, 2), ' df =', df, ' p =', round(p, 4))
print('contributions:\\n', parts.round(2))`,
      expect: [
        { name: 'chi2', expr: 'round(chi2, 2) == 12.75 and df == 3', message: '' },
        { name: 'p', expr: 'round(p, 4) == 0.0052', message: '' },
        { name: 'cavity 3', expr: 'round(parts[2, 0], 2) == 8.64', message: '' },
      ],
    },
    ml: `Scikit-learn's **chi2** feature score (with SelectKBest) is this test: for each non-negative feature, such as word counts in text classification, it asks whether the feature is independent of the class, and keeps the least independent. In production, a chi-square test comparing the categories a model sees today with those in its training data is a standard **data drift** check. And a classifier's **confusion matrix** is a two-way table: predicted class against true class. A chi-square test on it asks whether the model does better than guessing, though accuracy and its interval say more.`,
    prediction: { question: 'Day shift reworks 9 of 100 parts and night 21 of 100. A chi-square test on pass, rework and scrap by shift: which cells will add most to χ²?', answer: 'The rework cells: they are furthest from the 15 each that independence predicts, and 15 is a small expected count, so the gap of 6 weighs a lot.' },
    demo: {
      code: `import numpy as np
from scipy import stats

# Goodness of fit: are defects spread evenly over the weekdays?
by_day = np.array([22, 15, 14, 17, 32])            # Mon … Fri
print(stats.chisquare(by_day))                       # expected: equal counts

# Against claimed proportions instead
claimed = np.array([0.2, 0.2, 0.2, 0.2, 0.2])
print(stats.chisquare(by_day, f_exp=claimed * by_day.sum()))

# Independence on a two-way table, with the expected counts
table = np.array([[88, 9, 3], [72, 21, 7]])
res = stats.chi2_contingency(table)
print(res.statistic, res.pvalue, res.dof)
print(res.expected_freq)`,
      explain: [
        { code: 'print(stats.chisquare(by_day))                       # expected: equal counts', meaning: 'Goodness of fit with no expected counts given: scipy assumes every category is equally likely, 20 each here. df = 5 − 1 = 4.' },
        { code: 'print(stats.chisquare(by_day, f_exp=claimed * by_day.sum()))', meaning: 'f_exp must be counts that add up to the same total, so turn proportions into counts first.' },
        { code: 'res = stats.chi2_contingency(table)', meaning: 'Independence or homogeneity on a table: scipy works out the expected counts itself, from the totals.' },
        { code: 'print(res.expected_freq)', meaning: 'The expected table. Check every value is at least 5 before trusting the p-value.' },
      ],
    },
    tasks: [
      { id: 'chi-zero', title: 'A perfectly independent table', predict: { q: 'When is χ² exactly 0?', options: ['When both shifts have the same mix of pass, rework and scrap', 'When both shifts made the same number of parts', 'When there is no scrap'], answer: 0, why: 'Then every observed count equals its expected count, and every (O − E)² is 0.' },
        task: 'Edit the counts until **χ² is 0**.', goal: s => s.chi2 < 1e-9,
        done: 'Both rows now have the same proportions, so knowing the shift tells you nothing about the outcome. That is what independence means.' },
      { id: 'chi-night', title: 'Fix the night shift', predict: { q: 'Which cells add most to χ² in the starting table?', options: ['Rework, on both shifts', 'Pass, on both shifts', 'Scrap, on both shifts'], answer: 0, why: 'Rework is 6 away from an expected 15 on each shift: 2.4 each. Pass is 8 away, but from an expected 80: only 0.8.' },
        task: 'Keep the day shift at **88, 9, 3** and change only the **night** row until the test **no longer rejects** (p ≥ 0.05).', goal: s => s.table[0][0] === 88 && s.table[0][1] === 9 && s.table[0][2] === 3 && !s.reject,
        done: 'The night shift no longer looks different. Notice how far the rework count had to move compared with pass: small expected counts make every gap weigh more.' },
      { id: 'chi-small', title: 'Too few to trust', predict: { q: 'What condition does the chi-square test need?', options: ['Every expected count at least 5', 'Every observed count at least 5', 'At least 100 items in all'], answer: 0, why: 'The chi-square curve is an approximation, good only when the expected counts are not tiny.' },
        task: 'Change the counts until an **expected** count falls **below 5** and the warning appears.', goal: s => s.warnings > 0,
        done: 'Merge thin categories (rework and scrap together, say) or use Fisher\'s exact test for a 2 × 2 table.' },
    ],
    challenge: {
      prompt: 'Defects found on parts from three suppliers, by type (rows are suppliers, columns are scratch, dent and crack), are in `table`. Store the expected counts in `expected`, the χ² statistic in `chi2`, the degrees of freedom in `dof`, the p-value in `p`, and the (row, column) position of the cell with the largest contribution in `biggest`, as a tuple of two whole numbers.',
      starter: `import numpy as np
from scipy import stats

table = np.array([[30, 12, 8],     # supplier 1: scratch, dent, crack
                  [22, 20, 8],     # supplier 2
                  [18, 10, 22]])   # supplier 3
expected = None
chi2 = p = None
dof = None
biggest = None`,
      solution: `import numpy as np
from scipy import stats

table = np.array([[30, 12, 8],     # supplier 1: scratch, dent, crack
                  [22, 20, 8],     # supplier 2
                  [18, 10, 22]])   # supplier 3
rows = table.sum(axis=1, keepdims=True)
cols = table.sum(axis=0, keepdims=True)
expected = rows * cols / table.sum()
parts = (table - expected) ** 2 / expected
chi2 = parts.sum()
dof = (table.shape[0] - 1) * (table.shape[1] - 1)
p = stats.chi2(dof).sf(chi2)
biggest = tuple(int(i) for i in np.unravel_index(parts.argmax(), parts.shape))`,
      checks: [
        { name: 'expected', expr: 'np.allclose(expected, stats.chi2_contingency(table)[3])', message: 'Each expected count: row total × column total ÷ grand total.' },
        { name: 'chi2, dof and p', expr: 'abs(chi2 - stats.chi2_contingency(table)[0]) < 1e-9 and dof == 4 and abs(p - stats.chi2_contingency(table)[1]) < 1e-9', message: 'χ² adds (O − E)² ÷ E over all nine cells; df = (3 − 1) × (3 − 1).' },
        { name: 'biggest', expr: 'tuple(biggest) == (2, 2)', message: 'Work out every cell\'s contribution, then find the largest: np.unravel_index(parts.argmax(), parts.shape).' },
      ],
      hints: ['`table.sum(axis=1, keepdims=True)` gives the row totals as a column.', '`stats.chi2(dof).sf(chi2)` is the area to the right.', '`parts.argmax()` gives a flat position; `np.unravel_index` turns it into (row, column).'],
      transfer: 'Supplier 3\'s cracks are the biggest contribution. Drop supplier 3 and test suppliers 1 and 2 alone: do they differ in their mix of defects?',
    },
    quiz: [
      { q: 'A 3 × 4 table of counts has how many degrees of freedom for the chi-square test?', options: ['6', '12', '7', '11'], answer: 0, why: '(3 − 1) × (4 − 1) = 6.' },
      { q: 'You have the percentage of defective parts on each of four lines, but not the counts. Can you run a chi-square test?', options: ['No: it needs the counts, because the same percentage from 20 parts and from 2,000 is very different evidence', 'Yes: percentages work the same way', 'Yes, if the percentages add to 100', 'Only with Yates\'s correction'], answer: 0, why: 'χ² compares counts with expected counts; the sample size is in the counts.' },
    ],
  },
]
