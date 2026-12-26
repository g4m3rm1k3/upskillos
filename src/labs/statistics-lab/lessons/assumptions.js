// Module 7, "Checking assumptions". The same shape as modules 1 to 6. Every test in modules 3, 4 and 6
// leaned on a condition such as "roughly normal". Here the learner checks that condition (Q–Q plot and
// Shapiro–Wilk), and gets three ways on when it fails: count signs and rank the differences for pairs,
// rank everything for separate groups, and resample the data (the bootstrap) for any number at all.
// The example data has no ties, so scipy gives the same exact p-values in every version.

const M = 'Checking assumptions'

export const assumptionsLessons = [
  {
    id: 'stat-normality', module: M, title: 'Is it normal? Q–Q plots and the Shapiro–Wilk test', minutes: 30, playground: 'qq',
    course: 'Going further',
    why: { title: 'Every t test you ran made a promise about your data', story: 'The t test, the t interval and ANOVA all said "each population roughly normal". So far you have taken that on trust. When it is false, a model can predict impossible things (a negative distance, a negative waiting time) and badly understate how often a limit is broken. This lesson lets you look at the data and decide.' },
    objective: 'Build a normal Q–Q plot, read its shape, use the Shapiro–Wilk test beside it, and choose what to do when the data are not normal.',
    prose: [
      'The idea of a **Q–Q plot** is a comparison, value by value. Sort your data. Then ask: *if these had come from a perfect bell curve, where would the smallest one sit? The second smallest? The largest?* Plot what you got against what a bell curve would have given.',
      'To find those ideal places, cut the bell curve into n slices of equal area and take the z-score in the middle of each slice. With 5 values the slices hold 20% each, so the middles sit at 10%, 30%, 50%, 70% and 90%: **z = −1.28, −0.52, 0, 0.52, 1.28**.',
      'If the data are normal, each value is about **mean + z × s**, which is the equation of a **straight line**. So the points follow a line. That is the whole test: *is it straight?*',
      '**Reading a bend.** A **bow** (both ends above the line) means a long tail on the right: skew. Both ends below the line means a long tail on the left. The **left end below and the right end above** means both tails are heavier than a bell curve\'s. **One point far off** a straight line is an outlier, not a shape.',
      'The **Shapiro–Wilk test** puts a number on "how straight". Its W is close to 1 for a straight plot and falls as the plot bends. H₀ is *the data are normal*, so here a **small p-value is bad news** for your t test, and a large one means only that no bend was detected.',
      '**Two traps.** With few values the test misses real skew. With hundreds of values it flags bends too small to matter. So look at the plot first, and use the test as a second opinion.',
      '**What to do when it fails.** (1) If n is large, a test about the *mean* may still be fine: the central limit theorem makes the sample mean nearly normal. (2) Transform: skewed positive data often become normal after a **logarithm**. (3) Use a test that needs no bell curve: the next two lessons. (4) Resample: the last lesson.',
    ],
    history: 'Samuel Shapiro and Martin Wilk published their test in 1965. They wanted a number for what engineers already judged by eye on "probability paper", graph paper whose scale is stretched so that normal data fall on a straight line. Wilk also wrote the 1968 paper that made Q–Q plots popular, with Ram Gnanadesikan.',
    notation: [
      { tex: 'x_{(1)} \\le x_{(2)} \\le \\dots \\le x_{(n)}', say: 'The data in order. The bracketed number is the place in line, so x₍₁₎ is the smallest value.' },
      { tex: 'z_i = \\Phi^{-1}\\!\\left(\\frac{i - 0.5}{n}\\right)', say: 'The ideal place of value number i. Take the middle of slice i as a share of the area, then turn that area back into a z-score. Φ⁻¹ ("phi inverse") is `norm.ppf`.' },
      { tex: 'x_{(i)} \\approx \\bar x + z_i \\, s', say: 'What normal data do: a straight line with height x̄ in the middle and slope s.' },
      { tex: 'W = \\frac{\\left(\\sum a_i\\, x_{(i)}\\right)^2}{\\sum (x_i - \\bar x)^2}', say: 'Shapiro–Wilk\'s W. The bottom is the usual squared spread. The top is the spread you would read off the Q–Q line. They agree (W = 1) when the plot is straight.' },
    ],
    procedure: ['Sort the data.', 'For each place i, find the share (i − 0.5) ÷ n and its z-score.', 'Plot value against z, and draw the line mean + z × s.', 'Look: straight, bowed, or one stray point?', 'Run Shapiro–Wilk as a second opinion. A small p says "not normal".', 'Decide: carry on, transform, use ranks, or resample.'],
    byHand: {
      title: 'A Q–Q plot of five parts',
      work: `Five shaft lengths, already sorted: **46, 48, 49, 51, 56** (hundredths of a mm over nominal). Mean = 250 ÷ 5 = **50**, s = **3.81**.

| place i | share (i − 0.5) ÷ 5 | z | normal would give 50 + z × 3.81 | we got | gap |
|---|---:|---:|---:|---:|---:|
| 1 | 0.10 | −1.28 | 45.1 | 46 | +0.9 |
| 2 | 0.30 | −0.52 | 48.0 | 48 | 0.0 |
| 3 | 0.50 | 0 | 50.0 | 49 | −1.0 |
| 4 | 0.70 | 0.52 | 52.0 | 51 | −1.0 |
| 5 | 0.90 | 1.28 | 54.9 | 56 | +1.1 |

Both ends are a little **above** the line and the middle is a little **below** it: a slight bow, a hint of right skew. The gaps are small beside s = 3.81. The correlation between the two columns is **0.965**; a perfectly straight plot gives 1.

With five values, a bow this gentle happens all the time in truly normal data. Shapiro–Wilk agrees that there is nothing to report.`,
      code: `import numpy as np
from scipy import stats

x = np.array([46, 48, 49, 51, 56])
n = len(x)
share = (np.arange(1, n + 1) - 0.5) / n        # 0.1, 0.3, 0.5, 0.7, 0.9
z = stats.norm.ppf(share)                      # the ideal places
line = x.mean() + z * x.std(ddof=1)            # what normal data would give
print(z.round(2))
print(line.round(1))
r = np.corrcoef(z, x)[0, 1]
W, p = stats.shapiro(x)
print('straightness r =', round(r, 3), ' Shapiro W =', round(W, 3), ' p =', round(p, 2))`,
      expect: [
        { name: 'z', expr: 'list(z.round(2)) == [-1.28, -0.52, 0, 0.52, 1.28]', message: '' },
        { name: 'line', expr: 'list(line.round(1)) == [45.1, 48.0, 50.0, 52.0, 54.9]', message: '' },
        { name: 'r and p', expr: 'round(r, 3) == 0.965 and p > 0.3', message: '' },
      ],
      after: '`norm.ppf` runs the bell curve backwards: give it an area, get a z-score. `np.arange(1, n + 1)` counts 1, 2, … n, the places in line.',
    },
    atWork: {
      title: 'The report that promised holes with negative error',
      story: `A drilled hole's **position error** is how far it lands from where the drawing puts it. It cannot be less than 0. Twenty holes give a mean of **0.142 mm** and s = **0.135 mm**, and the limit is **0.40 mm**.

The capability report assumes a bell curve. That model says **15% of holes have an error below zero**, which is impossible, and that only **2.8%** break the limit.

The Q–Q plot is a clear bow and Shapiro–Wilk gives **p = 0.0009**. Not normal. Take the **logarithm** of every value and the plot is straight (p = 0.99). Working on the log scale, the estimate for holes beyond 0.40 mm is **5.8%**: twice what the report promised.

Distances from a target, waiting times, repair times, particle counts: anything that cannot go below 0 and sits close to it tends to look like this.`,
      code: `import numpy as np
from scipy import stats

error = np.array([0.02, 0.03, 0.03, 0.04, 0.05, 0.05, 0.06, 0.07, 0.08, 0.09,
                  0.10, 0.11, 0.13, 0.15, 0.17, 0.20, 0.24, 0.29, 0.38, 0.55])
bell = stats.norm(error.mean(), error.std(ddof=1))
below_zero = bell.cdf(0)
over_bell = bell.sf(0.40)
p_raw = stats.shapiro(error).pvalue

logs = np.log(error)
p_log = stats.shapiro(logs).pvalue
over_log = stats.norm(logs.mean(), logs.std(ddof=1)).sf(np.log(0.40))
print('the bell curve says', round(below_zero * 100, 1), '% below zero')
print('Shapiro p, raw:', round(p_raw, 4), ' logs:', round(p_log, 2))
print('over 0.40 mm: bell', round(over_bell * 100, 1), '%, log scale', round(over_log * 100, 1), '%')`,
      expect: [
        { name: 'below zero', expr: 'round(below_zero * 100) == 15 and round(error.mean(), 3) == 0.142 and round(error.std(ddof=1), 3) == 0.135', message: '' },
        { name: 'shapiro', expr: 'round(p_raw, 4) == 0.0009 and round(p_log, 2) == 0.99', message: '' },
        { name: 'over', expr: 'round(over_bell * 100, 1) == 2.8 and round(over_log * 100, 1) == 5.8', message: '' },
      ],
    },
    ml: `Taking the log of a skewed column (price, income, size) is one of the most common steps in preparing data for a model, for the reason in this lesson: it stops a few huge values from dominating a squared error. Scikit-learn's **PowerTransformer** searches for the transformation that makes a column most nearly normal. A Q–Q plot of a regression's **residuals** is the standard check that its intervals can be trusted.`,
    prediction: { question: 'Twenty waiting times have a mean of 14 minutes and a standard deviation of 13 minutes. Can they follow a bell curve?', answer: 'No. A bell curve puts about 16% of its area more than one sd below the mean, which here is below 1 minute, and 14% below 0. No wait is negative, so the values must be bunched near 0 with a long tail on the right.' },
    demo: {
      code: `import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(3)
normal = rng.normal(50, 5, size=40)
skewed = rng.exponential(10, size=40)

fig, axes = plt.subplots(1, 2, figsize=(9, 4))
stats.probplot(normal, plot=axes[0])
stats.probplot(skewed, plot=axes[1])
axes[0].set_title('normal data')
axes[1].set_title('skewed data')
plt.show()

print('normal: p =', round(stats.shapiro(normal).pvalue, 3))
print('skewed: p =', round(stats.shapiro(skewed).pvalue, 6))`,
      explain: [
        { code: 'skewed = rng.exponential(10, size=40)', meaning: 'Forty values from a skewed population: many small, a few large. Waiting times often look like this.' },
        { code: 'stats.probplot(normal, plot=axes[0])', meaning: 'probplot sorts the values, finds the ideal places and draws the points with a line, all in one call. `plot=` says which chart to draw on. Its line is a least-squares fit, so it differs slightly from mean + z × s.' },
        { code: "print('normal: p =', round(stats.shapiro(normal).pvalue, 3))", meaning: 'A large p: no bend was found. That is not proof that the data are normal.' },
        { code: "print('skewed: p =', round(stats.shapiro(skewed).pvalue, 6))", meaning: 'A tiny p: a bell curve would almost never give values this lopsided.' },
      ],
    },
    tasks: [
      { id: 'normality-small', title: 'Skewed, and nobody notices', predict: { q: 'The skew is set to 0.8, which is strong. With only 8 values, does Shapiro–Wilk notice?', options: ['No: 8 values are too few', 'Yes: strong skew always shows', 'It cannot run on 8 values'], answer: 0, why: 'With 8 values p = 0.17. A few values can look like that by luck, so the test cannot tell. A large p never proves that data are normal.' },
        task: 'Keep the skew at **0.8 or more** with no outlier and no logs. Lower n until Shapiro–Wilk **fails to reject** (p of 0.05 or more).', goal: s => s.skew >= 0.8 && !s.log && s.out === 0 && s.p >= 0.05,
        done: 'The population is still badly skewed. The test just has too little to go on. This is why you look at the plot, and think about what the values are.' },
      { id: 'normality-large', title: 'So much data that everything fails', predict: { q: 'Now the skew is a gentle 0.3, hardly visible in the histogram. What happens to p as n grows to 200?', options: ['It falls towards 0', 'It rises towards 1', 'It stays the same'], answer: 0, why: 'More data shows smaller bends. p is about 0.73 at n = 20 and below 0.0001 at n = 200, for exactly the same shape.' },
        task: 'Set the skew to **0.3**, with no outlier and no logs, and raise n until Shapiro–Wilk **rejects**.', goal: s => s.skew === 0.3 && !s.log && s.out === 0 && s.p < 0.05,
        done: 'A significant p here says "not exactly normal", not "your t test is ruined". With this many values and this gentle a bend, a t test about the mean works very well.' },
      { id: 'normality-log', title: 'Straighten it', predict: { q: 'What does taking the logarithm do to a long right tail?', options: ['Pulls it in: large values shrink the most', 'Stretches it further', 'Moves every value by the same amount'], answer: 0, why: 'The log turns "10 times larger" into "one step up", so 10, 100 and 1,000 become evenly spaced.' },
        task: 'Set the skew to **1 or more** with **30 or more values** and no outlier. Then switch on **Take logs** and get a straight line (p above 0.5).', goal: s => s.skew >= 1 && s.n >= 30 && s.out === 0 && s.log && s.p > 0.5,
        done: 'The same measurements on a different scale. Now every method that needs a bell curve can be used on the logs. Its answers are about the logs too: undo them with `np.exp` at the end.' },
    ],
    challenge: {
      prompt: 'Ten cycle times (seconds) are in `times`. Store the Shapiro–Wilk p-value in `p_all`. Then find the ideal z for each place in line and store them in `z` (use (i − 0.5) ÷ n). One value is far off the line: store the times without it in `rest`, and the p-value of `rest` in `p_rest`.',
      starter: `import numpy as np
from scipy import stats

times = np.array([31, 34, 29, 36, 33, 30, 35, 58, 32, 37])
p_all = None
z = None
rest = None
p_rest = None`,
      solution: `import numpy as np
from scipy import stats

times = np.array([31, 34, 29, 36, 33, 30, 35, 58, 32, 37])
p_all = stats.shapiro(times).pvalue
n = len(times)
z = stats.norm.ppf((np.arange(1, n + 1) - 0.5) / n)
rest = times[times != times.max()]
p_rest = stats.shapiro(rest).pvalue`,
      checks: [
        { name: 'p of all the times', expr: 'abs(p_all - stats.shapiro(times).pvalue) < 1e-9', message: '`stats.shapiro(times)` gives W and the p-value: take `.pvalue`.' },
        { name: 'ideal places', expr: 'len(z) == 10 and abs(z[0] - stats.norm.ppf(0.05)) < 1e-9 and abs(z[-1] - stats.norm.ppf(0.95)) < 1e-9', message: 'The shares are 0.05, 0.15 … 0.95: `(np.arange(1, 11) - 0.5) / 10`. Then `stats.norm.ppf` of those.' },
        { name: 'without the stray value', expr: 'sorted(rest) == [29, 30, 31, 32, 33, 34, 35, 36, 37] and abs(p_rest - stats.shapiro(rest).pvalue) < 1e-9', message: 'The stray value is the largest. `times[times != times.max()]` keeps the other nine.' },
      ],
      hints: ['`np.arange(1, n + 1)` gives the places 1 to n.', 'A True/False test inside square brackets keeps the values where it is True.'],
      transfer: 'Dropping 58 makes the rest look normal (p = 0.91). That tells you **where** the problem is; it does not give you permission to delete it. Find out what happened on that cycle. If you cannot, use a method that copes with it: the next lesson.',
    },
    quiz: [
      { q: 'On a normal Q–Q plot, what do normal data look like?', options: ['Points close to a straight line', 'A bell shape', 'A cloud with no pattern'], answer: 0, why: 'Each value is about mean + z × s, and that is a straight line in z.' },
      { q: 'Shapiro–Wilk gives p = 0.002. What does that say?', options: ['The data are very unlikely to have come from a bell curve', 'The data are normal', 'The mean differs from 0'], answer: 0, why: 'H₀ is "the data are normal". A small p is evidence against it.' },
      { q: 'Shapiro–Wilk gives p = 0.60 on 6 values. What may you conclude?', options: ['No bend was found, but 6 values could easily hide one', 'The population is normal', 'The population is 60% normal'], answer: 0, why: 'Not rejecting H₀ never proves it, least of all with so few values.' },
      { q: 'Both ends of a Q–Q plot rise above the line. What is the shape of the data?', options: ['A long tail on the right', 'A long tail on the left', 'Two separate peaks'], answer: 0, why: 'The largest values are larger than a bell curve would give, and the smallest are not as small: the values are bunched low with a tail to the right.' },
    ],
  },

  {
    id: 'stat-signed-rank', module: M, title: 'Pairs without a bell curve: the sign test and Wilcoxon', minutes: 30, playground: 'signedrank',
    course: 'Going further',
    why: { title: 'One bad day can hide a real improvement', story: 'Ten setups are timed before and after a change. Nine out of ten got faster. But on one old setup a bolt sheared and it took two hours, and that single number makes the paired t test shrug. You want a test that hears "nine out of ten" and does not faint at one wild value.' },
    objective: 'Test paired differences by counting signs and by ranking them, by hand and in Python, and know what each test gives up.',
    prose: [
      'Start as in the paired t test: subtract within each pair, and work with the **differences**. If the change did nothing, a difference is as likely to be above 0 as below it.',
      '**The sign test** keeps only the plus or minus. With no effect, each sign is a fair coin, so the number of pluses follows module 2\'s **binomial distribution** with p = 0.5. The p-value is the chance of a split at least this lopsided. It asks almost nothing of your data, but it throws away how large each difference was.',
      '**Wilcoxon\'s signed-rank test** takes back some of that. Ignore the signs and **rank the differences by size**: 1 for the smallest, 2 for the next. Then add the ranks of the positive differences (**W⁺**) and of the negative ones (**W⁻**).',
      'With no effect, each rank is as likely to carry a plus as a minus, so W⁺ and W⁻ should be about equal. If the change works, the minuses are few **and small**, and W⁻ is close to 0. The test statistic is the smaller of the two; **small means strong evidence**.',
      'Why an outlier cannot take over: the largest difference gets rank n, whether it is a little larger than the next one or a hundred times larger.',
      '**What it asks for:** independent pairs, and differences spread roughly evenly on both sides of their centre (not strongly skewed). The sign test does not even ask for that. A difference of exactly 0 points neither way and is left out; equal sizes share the average of their ranks.',
      '**What it costs:** very little. On data that *are* normal, Wilcoxon needs about 5% more pairs than the t test to see the same effect. On data with heavy tails it can need far fewer.',
      '**What it is about:** the centre (the median) of the differences, not their mean. Report the median difference beside the p-value.',
    ],
    history: 'The sign test may be the oldest significance test there is: in 1710 John Arbuthnot noted that more boys than girls had been christened in London for 82 years running, and worked out the chance as (½)⁸². Frank Wilcoxon, a chemist at American Cyanamid, published both of his rank tests in a four-page paper in 1945. He wanted something quicker than a t test to do by hand.',
    notation: [
      { tex: 'd_i = x_i - y_i', say: 'The difference within pair i, exactly as in the paired t test.' },
      { tex: 'W^+ = \\sum_{d_i > 0} \\text{rank}(|d_i|)', say: 'Rank the sizes |dᵢ| (signs ignored), then add up the ranks that belong to positive differences.' },
      { tex: 'W^+ + W^- = \\frac{n(n + 1)}{2}', say: 'All the ranks together: 1 + 2 + … + n. A good check on your adding.' },
      { tex: 'W = \\min(W^+, W^-)', say: 'The two-sided test statistic: the smaller sum. Reject H₀ when it is small enough.' },
    ],
    procedure: ['Find each pair\'s difference. Leave out any that are exactly 0.', 'Sign test: count the pluses, and compare with a fair coin.', 'Wilcoxon: rank the sizes from smallest to largest, ignoring signs.', 'Add the ranks of the pluses, and of the minuses. Check the total is n(n + 1) ÷ 2.', 'The smaller sum is W. Compare it with the table, or let Python count.', 'Report the median difference as well as p.'],
    byHand: {
      title: 'Eight operators, before and after a new fixture',
      work: `Seconds saved by each of eight operators: **4, −1, 6, 3, 9, −2, 7, 5**. (A minus means the operator got slower.) Did the fixture help? α = 0.05, two-sided.

| saved | 4 | −1 | 6 | 3 | 9 | −2 | 7 | 5 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| size | 4 | 1 | 6 | 3 | 9 | 2 | 7 | 5 |
| rank | 4 | **1** | 6 | 3 | 8 | **2** | 7 | 5 |

**Sign test.** 6 pluses in 8. A fair coin gives 6 or more heads with chance (28 + 8 + 1) ÷ 256 = 0.145. Both sides: **p = 0.289**. No evidence.

**Wilcoxon.** The minuses hold ranks 1 and 2, so W⁻ = **3**. The pluses hold the rest, W⁺ = **33**. Check: 3 + 33 = 36 = 8 × 9 ÷ 2.

How rare is 3 or less? Each of the 8 ranks can carry a plus or a minus, so there are 2⁸ = 256 equally likely patterns. The sets of ranks that add to 3 or less are: none, {1}, {2}, {3} and {1, 2}: **5 patterns**. One side: 5 ÷ 256; both sides: 10 ÷ 256 = **0.039**. Reject H₀.

Same data, different answers. The sign test saw "6 out of 8". Wilcoxon also saw that the two failures were the **two smallest changes of all**.`,
      code: `import numpy as np
from scipy import stats

saved = np.array([4, -1, 6, 3, 9, -2, 7, 5])
ranks = stats.rankdata(np.abs(saved))          # rank the sizes, signs ignored
w_plus = ranks[saved > 0].sum()                # 33
w_minus = ranks[saved < 0].sum()               # 3
n = len(saved)
print('ranks', ranks, ' W+', w_plus, ' W-', w_minus, ' check', n * (n + 1) / 2)

p_sign = stats.binomtest(int((saved > 0).sum()), n, 0.5).pvalue
p_rank = stats.wilcoxon(saved).pvalue
print('sign test p =', round(p_sign, 3), '  Wilcoxon p =', round(p_rank, 3))`,
      expect: [
        { name: 'rank sums', expr: 'w_plus == 33 and w_minus == 3', message: '' },
        { name: 'sign test', expr: 'round(p_sign, 3) == 0.289 and round(37 / 256, 3) == 0.145', message: '' },
        { name: 'wilcoxon', expr: 'round(p_rank, 3) == 0.039 and abs(p_rank - 10 / 256) < 1e-9', message: '' },
      ],
      after: '`rankdata` gives each value its place in line without moving it, so `ranks[saved > 0]` can pick out the ranks of the pluses. `binomtest(6, 8, 0.5)` is the fair-coin question.',
    },
    atWork: {
      title: 'Ten setups, and one sheared bolt',
      story: `A press shop tries a quick-change die clamp. Ten setups are timed (minutes) the old way and the new way:

| setup | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| old | 42 | 38 | 51 | 47 | 40 | 55 | 44 | 49 | 46 | **120** |
| new | 37 | 35 | 44 | 41 | 38 | 46 | 45 | 45 | 38 | 52 |
| saved | 5 | 3 | 7 | 6 | 2 | 9 | −1 | 4 | 8 | **68** |

The mean saving is **11.1 minutes**, and yet the paired t test gives **p = 0.116**: "no evidence". The 68 raised the mean, but it raised the standard deviation even more.

Wilcoxon gives the 68 rank 10 and moves on: W⁻ = 1 and **p = 0.004**. The clamp works. Report the **median saving, 5.5 minutes**, not the 11.1 that one sheared bolt created.

And go and look at the bolt.`,
      code: `import numpy as np
from scipy import stats

old = np.array([42, 38, 51, 47, 40, 55, 44, 49, 46, 120])
new = np.array([37, 35, 44, 41, 38, 46, 45, 45, 38, 52])
saved = old - new
p_t = stats.ttest_rel(old, new).pvalue
p_w = stats.wilcoxon(saved).pvalue
print('saved', saved)
print('mean', saved.mean(), ' median', np.median(saved))
print('paired t: p =', round(p_t, 3), '  Wilcoxon: p =', round(p_w, 3))`,
      expect: [
        { name: 'summaries', expr: 'round(saved.mean(), 1) == 11.1 and np.median(saved) == 5.5', message: '' },
        { name: 'p-values', expr: 'round(p_t, 3) == 0.116 and round(p_w, 3) == 0.004', message: '' },
      ],
    },
    ml: `Comparing two models over many data sets is a paired problem with wild outliers: one easy or broken data set can swamp the rest. The usual advice in machine-learning papers (Demšar, 2006) is to use the **Wilcoxon signed-rank test** on the paired scores instead of a paired t test. A/B tests on spending have the same trouble, with one enormous order in place of the sheared bolt.`,
    prediction: { question: 'Seven of seven operators got faster. Is that convincing on its own, without knowing by how much?', answer: 'Fairly. If the change did nothing, seven the same way is like seven heads in a row: 2 × (½)⁷ = 0.016, counting both directions. The signs alone can be evidence.' },
    demo: {
      code: `import pandas as pd
import numpy as np
from scipy import stats

df = pd.DataFrame({'saved': [4, -1, 6, 3, 9, -2, 7, 5]})
df['size'] = df['saved'].abs()
df['rank'] = df['size'].rank()
df['sign'] = np.where(df['saved'] > 0, '+', '-')
print(df.sort_values('rank'))
print(df.groupby('sign')['rank'].sum())

print(stats.wilcoxon(df['saved']))
print(stats.wilcoxon(df['saved'], alternative='greater'))`,
      explain: [
        { code: "df['rank'] = df['size'].rank()", meaning: 'pandas gives each size its place in line, 1 for the smallest. Ties would share the average place.' },
        { code: "df['sign'] = np.where(df['saved'] > 0, '+', '-')", meaning: 'Where the saving is above 0 write "+", otherwise "-".' },
        { code: "print(df.groupby('sign')['rank'].sum())", meaning: 'W⁻ = 3 and W⁺ = 33: the two rank sums, straight from the table.' },
        { code: "print(stats.wilcoxon(df['saved'], alternative='greater'))", meaning: 'One-sided: "is the saving above 0?" scipy now reports W⁺ = 33 as the statistic, and half the p-value.' },
      ],
    },
    tasks: [
      { id: 'signed-outlier', title: 'The value that breaks the t test', predict: { q: 'You drag the largest difference further and further to the right, away from 0. What happens to the t test\'s p-value?', options: ['It gets larger: weaker evidence', 'It gets smaller: a larger effect is stronger evidence', 'Nothing'], answer: 0, why: 'The mean rises, but s rises faster, and t = mean ÷ (s ÷ √n). A single wild value can only push t towards 1.' },
        task: 'Drag the largest dot to the right until the **t test no longer rejects** while **Wilcoxon still does**.', goal: s => s.max >= 20 && s.pT >= 0.05 && s.pW < 0.05,
        done: 'W did not change at all: the largest difference still has the top rank. The t test lost its evidence to a value that pointed the **same way** as all the others.' },
      { id: 'signed-few', title: 'Too few to ever be sure', predict: { q: 'All of your differences are positive. How many do you need before Wilcoxon can give p below 0.05, two-sided?', options: ['6', '3', '10'], answer: 0, why: 'All positive is 1 pattern in 2ⁿ, doubled for two sides: 2 ÷ 32 = 0.0625 for five values, and 2 ÷ 64 = 0.031 for six.' },
        task: 'Make **every difference positive** (drag the negative one over, or delete it), then delete dots until Wilcoxon **cannot reject**. Click a dot and press Delete.', goal: s => s.negatives === 0 && s.n >= 1 && s.pW >= 0.05,
        done: 'With five pairs or fewer the test can never reject at 5%, however large the effect. Ranks know nothing about "huge". Plan for at least six pairs, and preferably many more.' },
      { id: 'signed-balance', title: 'Nothing going on', predict: { q: 'If the change had no effect, what should W⁺ and W⁻ look like?', options: ['About equal', 'Both close to 0', 'W⁺ about twice W⁻'], answer: 0, why: 'Each rank is as likely to be a plus as a minus, so each sum should hold about half of the total.' },
        task: 'With **at least 6 differences**, move dots across 0 until W⁺ and W⁻ are **within 4 of each other**.', goal: s => s.n >= 6 && Math.abs(s.plus - s.minus) <= 4,
        done: 'Balanced ranks give a large p. Notice that you can balance the **ranks** with an uneven **count**: two large minuses weigh as much as several small pluses.' },
    ],
    challenge: {
      prompt: 'The change in thickness (µm) of nine coated parts after a new cure is in `change`. Store the ranks of the sizes in `ranks`, the two rank sums in `w_plus` and `w_minus`, Wilcoxon\'s two-sided p-value in `p_rank`, and the t test\'s p-value against 0 in `p_t`.',
      starter: `import numpy as np
from scipy import stats

change = np.array([1.2, -0.4, 2.1, 0.9, 3.3, -0.2, 1.7, 14.5, 0.6])
ranks = None
w_plus = w_minus = None
p_rank = None
p_t = None`,
      solution: `import numpy as np
from scipy import stats

change = np.array([1.2, -0.4, 2.1, 0.9, 3.3, -0.2, 1.7, 14.5, 0.6])
ranks = stats.rankdata(np.abs(change))
w_plus = ranks[change > 0].sum()
w_minus = ranks[change < 0].sum()
p_rank = stats.wilcoxon(change).pvalue
p_t = stats.ttest_1samp(change, 0).pvalue`,
      checks: [
        { name: 'ranks', expr: 'list(ranks) == [5, 2, 7, 4, 8, 1, 6, 9, 3]', message: 'Rank the sizes: `stats.rankdata(np.abs(change))`. The smallest size is 0.2.' },
        { name: 'rank sums', expr: 'w_plus == 42 and w_minus == 3', message: '`ranks[change > 0].sum()` for the pluses, `ranks[change < 0].sum()` for the minuses. Together they are 45.' },
        { name: 'both p-values', expr: 'abs(p_rank - stats.wilcoxon(change).pvalue) < 1e-9 and abs(p_t - stats.ttest_1samp(change, 0).pvalue) < 1e-9', message: '`stats.wilcoxon(change).pvalue`, and `stats.ttest_1samp(change, 0).pvalue`.' },
      ],
      hints: ['`np.abs` drops the signs before ranking.', 'The ranks stay in the order of the data, so a test on `change` can pick them out.'],
      transfer: 'Wilcoxon: p = 0.020. The t test: p = 0.124, because of the single 14.5. Decide which test you will use **before** you see the p-values; choosing the one you like afterwards makes false alarms more likely than 5%.',
    },
    quiz: [
      { q: 'What does the sign test use from each pair?', options: ['Only whether it went up or down', 'The size of the change', 'The rank of the change'], answer: 0, why: 'It counts pluses and compares them with a fair coin.' },
      { q: 'In Wilcoxon\'s test the largest difference changes from 9 to 900. What happens to W?', options: ['Nothing', 'It becomes 100 times larger', 'It falls to 0'], answer: 0, why: 'It was the largest before and still is, so its rank is the same.' },
      { q: 'With 7 pairs, W⁺ = 26. What is W⁻?', options: ['2', '26', '7'], answer: 0, why: 'The ranks 1 to 7 add up to 7 × 8 ÷ 2 = 28, and 28 − 26 = 2.' },
      { q: 'What should you report beside a Wilcoxon p-value?', options: ['The median difference', 'The mean difference only', 'The largest difference'], answer: 0, why: 'The test is about the centre of the differences, and the median is not pulled by the outlier that made you choose this test.' },
    ],
  },

  {
    id: 'stat-rank-tests', module: M, title: 'Groups without a bell curve: Mann–Whitney and Kruskal–Wallis', minutes: 30, playground: 'ranks',
    course: 'Going further',
    why: { title: 'Which supplier is slower, when every supplier has a horror story?', story: 'Delivery times, repair times and waiting times have long right tails, and every group has a value or two that dwarfs the rest. Means and standard deviations are ruled by those few. Put everything in one line, smallest to largest, and ask a question that the tail cannot spoil: does one group keep turning up nearer the end?' },
    objective: 'Compare two groups with the Mann–Whitney U test and three or more with Kruskal–Wallis, by hand and in Python, and say what the result means.',
    prose: [
      '**Mann–Whitney** is the rank version of the two-sample t test. Its idea fits in one sentence: **take one value from each group; which is larger?** Do that for every possible pair and count the wins. That count is **U**.',
      'With n₁ and n₂ values there are n₁ × n₂ pairs. If the groups are alike, each should win about half. If group 1 wins hardly any (U near 0) or nearly all (U near n₁ × n₂), the groups differ.',
      'Counting pairs is slow, so there is a shortcut through **ranks**. Put all the values in one line and rank them. Add up group 1\'s ranks to get **R₁**. Then **U₁ = R₁ − n₁(n₁ + 1) ÷ 2**. (The amount you subtract is the smallest R₁ could be.)',
      '**U ÷ (n₁ × n₂) is a useful number to report:** the chance that a random value from group 1 beats a random value from group 2. 0.5 means no difference.',
      '**Kruskal–Wallis** does the same for three or more groups, and it really is ANOVA on ranks. Rank everything together and find each group\'s average rank. If the groups are alike, the averages are all close to the middle. **H** measures how far they spread, and follows a **chi-square** curve with k − 1 degrees of freedom.',
      'Like ANOVA, a small p says "at least one group differs" and not which. Follow up with Mann–Whitney on each pair, at a stricter level: with 3 pairs, use 0.05 ÷ 3 = 0.017 for each. This is the **Bonferroni correction**, a simpler cousin of Tukey\'s ruler.',
      '**What they ask for:** independent samples. No bell curve. **What the answer means:** one group *tends to give larger values*. It is a statement about medians only if the groups have the same shape.',
    ],
    history: 'Wilcoxon\'s 1945 paper had a rank test for two groups of equal size. In 1947 Henry Mann and his student Donald Whitney, at Ohio State, worked it out for any two sizes in the form of U; the two are the same test under two names. William Kruskal and W. Allen Wallis extended it to many groups in 1952.',
    notation: [
      { tex: 'R_1', say: 'The sum of group 1\'s ranks, when both groups are ranked together in one line.' },
      { tex: 'U_1 = R_1 - \\frac{n_1(n_1 + 1)}{2}', say: 'How many of the n₁ × n₂ pairs group 1 wins.' },
      { tex: 'U_1 + U_2 = n_1 n_2', say: 'Every pair has one winner, so the two counts add up to the number of pairs.' },
      { tex: 'H = \\frac{12}{N(N + 1)} \\sum_j \\frac{R_j^2}{n_j} - 3(N + 1)', say: 'Kruskal–Wallis. Rⱼ is group j\'s rank sum, N all the values together. H is 0 when every group has the same average rank.' },
    ],
    procedure: ['Put every value from every group into one line, smallest first, and rank them. Ties share the average rank.', 'Two groups: add up R₁, then U₁ = R₁ − n₁(n₁ + 1) ÷ 2 and U₂ = n₁n₂ − U₁.', 'The smaller U is the test statistic. Small means strong evidence.', 'Three or more groups: compare the average ranks with H, on a chi-square curve with k − 1 df.', 'If H is significant, compare pairs at α ÷ (number of pairs).', 'Report the medians, and U ÷ (n₁n₂).'],
    byHand: {
      title: 'Two suppliers, nine deliveries',
      work: `Days to deliver. Supplier **A: 11, 13, 14, 17**. Supplier **B: 15, 18, 20, 21, 23**. Is one slower? α = 0.05, two-sided.

| value | 11 | 13 | 14 | 15 | 17 | 18 | 20 | 21 | 23 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| from | **A** | **A** | **A** | B | **A** | B | B | B | B |
| rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |

R_A = 1 + 2 + 3 + 5 = **11**. The smallest it could be is 4 × 5 ÷ 2 = 10, so U_A = 11 − 10 = **1**.

Check it by counting: A's 17 beats B's 15, and that is A's only win. **1 win in 4 × 5 = 20 pairs.** Supplier B has the other 19.

How rare is that? There are "9 choose 4" = **126** ways to hand out four of the nine ranks to A, all equally likely if the suppliers are alike. U = 0 happens one way (ranks 1, 2, 3, 4) and U = 1 one way (1, 2, 3, 5). So one side is 2 ÷ 126, and both sides 4 ÷ 126 = **0.032**. Reject H₀: B tends to be slower.

Report it as "A was faster in 19 of the 20 comparisons (95%)".`,
      code: `import numpy as np
from scipy import stats

a = np.array([11, 13, 14, 17])
b = np.array([15, 18, 20, 21, 23])
ranks = stats.rankdata(np.concatenate([a, b]))      # one line for everyone
R_a = ranks[:len(a)].sum()                          # A's values came first
U_a = R_a - len(a) * (len(a) + 1) / 2
wins = sum(x > y for x in a for y in b)             # the slow way: every pair
result = stats.mannwhitneyu(a, b)
print('R_A', R_a, ' U_A', U_a, ' wins counted', wins)
print(result)
print('A is slower in', U_a / (len(a) * len(b)), 'of the pairs')`,
      expect: [
        { name: 'U both ways', expr: 'R_a == 11 and U_a == 1 and wins == 1 and result.statistic == 1', message: '' },
        { name: 'p', expr: 'round(result.pvalue, 3) == 0.032 and abs(result.pvalue - 4 / 126) < 1e-9', message: '' },
      ],
      after: '`sum(x > y for x in a for y in b)` visits every pair: each True counts as 1. The rank formula gives the same number without looking at the pairs at all; the maths tab shows why.',
    },
    atWork: {
      title: 'Three repair contractors, and three horror stories',
      story: `Repair times in minutes, six jobs for each contractor. Every contractor has one job that waited for a part:

| contractor | jobs | median | mean |
|---|---|---:|---:|
| A | 96, 120, 110, 142, 105, **480** | **115** | 175.5 |
| B | 150, 168, 175, 160, 210, **990** | **171.5** | 308.8 |
| C | 155, 190, 240, 178, 205, **1300** | **197.5** | 378.0 |

ANOVA: F = 0.56, **p = 0.58**. The three long jobs make the within-group spread so large that nothing could ever show.

Kruskal–Wallis: H = 6.35, **p = 0.042**. At least one contractor differs. Mann–Whitney on the pairs: A against B 0.041, A against C 0.041, B against C 0.39. With three pairs the stricter level is 0.017, so **no single pair is proven**, though A looks quicker.

An honest summary: "The contractors are not all alike, and A looks quickest. Six jobs each cannot settle which pairs differ. Collect more."`,
      code: `import numpy as np
from scipy import stats

A = np.array([96, 120, 110, 142, 105, 480])
B = np.array([150, 168, 175, 160, 210, 990])
C = np.array([155, 190, 240, 178, 205, 1300])
print('medians', np.median(A), np.median(B), np.median(C))
p_anova = stats.f_oneway(A, B, C).pvalue
H, p_kw = stats.kruskal(A, B, C)
print('ANOVA p =', round(p_anova, 2), '  Kruskal-Wallis H =', round(H, 2), ' p =', round(p_kw, 3))

pairs = {'A-B': (A, B), 'A-C': (A, C), 'B-C': (B, C)}
p_pair = {name: stats.mannwhitneyu(x, y).pvalue for name, (x, y) in pairs.items()}
for name, p in p_pair.items():
    print(name, round(p, 3), 'differs' if p < 0.05 / 3 else 'not shown')`,
      expect: [
        { name: 'medians and means', expr: '[np.median(v) for v in (A, B, C)] == [115, 171.5, 197.5] and [round(float(v.mean()), 1) for v in (A, B, C)] == [175.5, 308.8, 378.0]', message: '' },
        { name: 'ANOVA', expr: 'round(p_anova, 2) == 0.58 and round(stats.f_oneway(A, B, C).statistic, 2) == 0.56', message: '' },
        { name: 'Kruskal–Wallis', expr: 'round(H, 2) == 6.35 and round(p_kw, 3) == 0.042', message: '' },
        { name: 'pairs', expr: "round(p_pair['A-B'], 3) == 0.041 and round(p_pair['A-C'], 3) == 0.041 and round(p_pair['B-C'], 2) == 0.39", message: '' },
      ],
    },
    ml: `You have probably met U under another name. A classifier gives every item a score; the chance that a random **positive** gets a higher score than a random **negative** is the **AUC**, the area under the ROC curve. That is exactly U ÷ (n₁ × n₂). An AUC of 0.5 is a coin toss, just as U ÷ (n₁ × n₂) = 0.5 is "no difference".`,
    prediction: { question: 'Every value in group B is larger than every value in group A. Does it matter how much larger?', answer: 'To a rank test, no: B wins every pair, and that is the most extreme result there is. The test is about order. How much larger is a separate question, and you should answer it too, with the medians.' },
    demo: {
      code: `import pandas as pd
from scipy import stats

df = pd.DataFrame({
    'supplier': ['A'] * 4 + ['B'] * 5,
    'days':     [11, 13, 14, 17, 15, 18, 20, 21, 23],
})
df['rank'] = df['days'].rank()
print(df.sort_values('days'))
print(df.groupby('supplier').agg({'days': 'median', 'rank': ['sum', 'mean']}))

a = df[df['supplier'] == 'A']['days']
b = df[df['supplier'] == 'B']['days']
print(stats.mannwhitneyu(a, b))
print(stats.kruskal(a, b))`,
      explain: [
        { code: "df['rank'] = df['days'].rank()", meaning: 'One line for both suppliers together. Ranking each supplier on its own would tell you nothing.' },
        { code: "print(df.groupby('supplier').agg({'days': 'median', 'rank': ['sum', 'mean']}))", meaning: 'For each supplier: the median days, the rank sum R, and the average rank. 2.75 against 6.8 is a wide gap.' },
        { code: 'print(stats.mannwhitneyu(a, b))', meaning: 'The statistic is U for the **first** group you give it. Swap them and you get the other U, with the same p.' },
        { code: 'print(stats.kruskal(a, b))', meaning: 'Kruskal–Wallis also works on two groups. Its p differs a little, because it uses the chi-square curve instead of counting.' },
      ],
    },
    tasks: [
      { id: 'ranks-tail', title: 'Give B a horror story', predict: { q: 'You drag B\'s largest value from 41 out to 100. Which test loses its evidence?', options: ['The t test', 'Mann–Whitney', 'Both'], answer: 0, why: 'The t test\'s standard error is built from the spread, which explodes. The value was already the largest, so its rank stays 10.' },
        task: 'Drag one of B\'s values far to the right until the **t test stops rejecting** while **Mann–Whitney still rejects**.', goal: s => s.maxB >= 50 && s.pT >= 0.05 && s.pU < 0.05,
        done: 'U has not moved. The order of the values is the same as before, and order is all it looks at.' },
      { id: 'ranks-separate', title: 'A clean sweep', predict: { q: 'What is U for group A if every A is smaller than every B?', options: ['0', '1', 'n₁ × n₂'], answer: 0, why: 'U counts the pairs that A wins, and A wins none.' },
        task: 'Drag the dots until **A wins no pair at all** (U = 0).', goal: s => s.U === 0,
        done: 'U = 0 is as far as this test can go. With 5 against 5 the p-value is 2 ÷ 252 = 0.008, however wide the gap between the groups.' },
      { id: 'ranks-mix', title: 'Shuffle them', predict: { q: 'If the two groups were the same, how many of the 25 pairs should A win?', options: ['About 12 or 13', 'About 5', 'All 25'], answer: 0, why: 'Each pair is a fair contest, so about half.' },
        task: 'Drag the dots until A wins **between 11 and 14** of the 25 pairs.', goal: s => s.nA === 5 && s.nB === 5 && s.U >= 11 && s.U <= 14,
        done: 'Now the ranks are mixed, the share of wins is close to 0.5 and p is large. Look at the coloured line of ranks: that mixture is what "no difference" looks like.' },
    ],
    challenge: {
      prompt: 'Hours to fix a fault on two lines are in `line1` and `line2`. Rank all the values together and store line 1\'s rank sum in `R1`, its U in `U1`, the share of pairs that line 1 wins in `share`, and the Mann–Whitney two-sided p-value in `p`.',
      starter: `import numpy as np
from scipy import stats

line1 = np.array([3.1, 2.4, 5.8, 2.9, 14.2, 3.6, 2.7])
line2 = np.array([4.9, 6.3, 5.1, 21.0, 7.7, 6.8, 9.4, 5.5])
R1 = None
U1 = None
share = None
p = None`,
      solution: `import numpy as np
from scipy import stats

line1 = np.array([3.1, 2.4, 5.8, 2.9, 14.2, 3.6, 2.7])
line2 = np.array([4.9, 6.3, 5.1, 21.0, 7.7, 6.8, 9.4, 5.5])
n1, n2 = len(line1), len(line2)
ranks = stats.rankdata(np.concatenate([line1, line2]))
R1 = ranks[:n1].sum()
U1 = R1 - n1 * (n1 + 1) / 2
share = U1 / (n1 * n2)
p = stats.mannwhitneyu(line1, line2).pvalue`,
      checks: [
        { name: 'rank sum', expr: 'R1 == 38', message: 'Join the two lines with `np.concatenate`, rank the result, and add the first 7 ranks.' },
        { name: 'U and the share', expr: 'U1 == 10 and abs(share - 10 / 56) < 1e-9', message: 'U1 = R1 − 7 × 8 ÷ 2, and there are 7 × 8 = 56 pairs.' },
        { name: 'p', expr: 'abs(p - stats.mannwhitneyu(line1, line2).pvalue) < 1e-9', message: '`stats.mannwhitneyu(line1, line2).pvalue`.' },
      ],
      hints: ['`np.concatenate([line1, line2])` puts line 1 first, so `ranks[:n1]` are its ranks.', 'The share is U1 out of n1 × n2 pairs.'],
      transfer: 'Line 1 took longer in only 18% of the comparisons, p = 0.040. Welch\'s t test gives p = 0.19 on the same data: the 14.2 and the 21.0 take its evidence away.',
    },
    quiz: [
      { q: 'What does U count?', options: ['The pairs in which group 1 has the larger value', 'The values in group 1', 'The values above the overall mean'], answer: 0, why: 'Compare every value of group 1 with every value of group 2, and count the wins.' },
      { q: 'Group 1 has 3 values with ranks 1, 2 and 4. What is U₁?', options: ['1', '7', '6'], answer: 0, why: 'R₁ = 7, less 3 × 4 ÷ 2 = 6. The value with rank 4 beats the one value of group 2 with rank 3.' },
      { q: 'Kruskal–Wallis on four groups gives p = 0.01. What do you know?', options: ['At least one group tends to differ; not yet which', 'All four groups differ', 'The first group differs from the rest'], answer: 0, why: 'It is one question about all of the groups, just like ANOVA.' },
      { q: 'You follow up with all 6 pairs of 4 groups. Which level should each test use to keep the total near 5%?', options: ['0.05 ÷ 6 = 0.008', '0.05', '0.05 × 6 = 0.30'], answer: 0, why: 'Bonferroni: share the 5% among the tests.' },
    ],
  },

  {
    id: 'stat-bootstrap', module: M, title: 'The bootstrap: an interval for anything', minutes: 30, playground: 'bootstrap',
    course: 'Going further',
    why: { title: 'There is a formula for the mean. What about everything else?', story: 'A confidence interval for a mean needs only s ÷ √n. But your boss asks about the median repair time, or the 90th percentile, or the difference between two medians. The formulas are obscure or do not exist. The bootstrap replaces them all with one loop.' },
    objective: 'Explain what resampling with replacement imitates, build a bootstrap interval for any statistic in Python, and know when not to trust it.',
    prose: [
      'Remember where a standard error comes from: if you could take **many samples**, how much would your answer vary from one to the next? You cannot. You have one sample.',
      'The bootstrap\'s idea: **the sample is your best picture of the population, so draw from the sample instead**. Take n values from your n values, **with replacement**, so some come up twice and others not at all. That is one **resample**. Work out your statistic on it.',
      'Repeat thousands of times. The statistics you collect spread out much as they would have if you had taken thousands of real samples. Their standard deviation is an estimate of the **standard error**.',
      'For a 95% interval, sort the bootstrap statistics and **keep the middle 95%**: from the 2.5th to the 97.5th percentile. This is the **percentile method**.',
      '**Why with replacement?** Without it, a resample of n from n is just the same data in another order, and every answer would be identical. Drawing with replacement is like assuming that the population is your sample copied endlessly.',
      '**What it does not do.** It cannot invent information. If your sample is small or biased, so is every resample. It adds no accuracy to your estimate; it tells you how uncertain the estimate already is.',
      '**When not to trust it:** very small samples (under about 10 the intervals come out too narrow), the **maximum or minimum** (a resample can never go beyond your largest value), and data that are not independent, such as readings taken one after another.',
    ],
    history: 'Bradley Efron of Stanford introduced the bootstrap in 1979. The name is from pulling yourself up by your own bootstraps. The idea is simple enough for 1900, but it needs thousands of repeated calculations, so it had to wait for the computer. It is now among the most used methods in all of statistics.',
    notation: [
      { tex: 'x^* = (x^*_1, \\dots, x^*_n)', say: 'One resample: n values drawn from your n values, with replacement. The star marks anything that comes from a resample.' },
      { tex: '\\hat\\theta', say: '"theta-hat": your statistic worked out from the real sample. It can be a median, a percentile, a correlation, anything.' },
      { tex: '\\hat\\theta^*_1, \\hat\\theta^*_2, \\dots, \\hat\\theta^*_B', say: 'The same statistic from each of B resamples. B is usually 5,000 or more.' },
      { tex: '\\left[\\, \\hat\\theta^*_{2.5\\%}, \\; \\hat\\theta^*_{97.5\\%} \\,\\right]', say: 'The 95% percentile interval: cut 2.5% off each end of the sorted bootstrap statistics.' },
    ],
    procedure: ['Work out your statistic on the real sample.', 'Draw n values from the sample with replacement.', 'Work out the statistic on that resample, and store it.', 'Repeat thousands of times.', 'The sd of the stored values is the standard error; the 2.5th and 97.5th percentiles are the 95% interval.', 'Look at the histogram. A few tall spikes mean the sample is too small.'],
    byHand: {
      title: 'Every resample of three values',
      work: `Three repair times: **2, 4, 9** hours. The median is **4**. How much could it vary?

With three values you can list **every** resample: 3 choices for each of 3 draws, so 3 × 3 × 3 = **27**, all equally likely.

When is a resample's median **2**? When at least two of the three draws are a 2.

- all three are 2: **1** way
- exactly two are 2: 3 places for the odd one out, times 2 values for it = **6** ways

So 7 of 27. By the same reasoning the median is **9** in 7 of 27. The other 13 have median **4**.

| median of the resample | 2 | 4 | 9 |
|---|---:|---:|---:|
| ways | 7 | 13 | 7 |
| share | 26% | 48% | 26% |

The bootstrap's message: "the median was 4, but with three values I would not be surprised by 2 or by 9". The middle 95% runs all the way from 2 to 9.

Notice that the medians can only be 2, 4 or 9. A resample can reuse your values but it cannot make new ones. With three values you list them all; with 12 there are 12¹² (almost 9 trillion), so you let a computer draw a few thousand at random.`,
      code: `from itertools import product
import numpy as np

data = [2, 4, 9]
resamples = list(product(data, repeat=3))              # all 27
medians = [np.median(r) for r in resamples]
ways = {m: medians.count(m) for m in data}
print(len(resamples), 'resamples; the first five:', resamples[:5])
print('medians:', ways)
low, high = np.percentile(medians, [2.5, 97.5])
print('middle 95%:', low, 'to', high)`,
      expect: [
        { name: 'every resample', expr: 'len(resamples) == 27 and ways == {2: 7, 4: 13, 9: 7}', message: '' },
        { name: 'interval', expr: '(low, high) == (2, 9)', message: '' },
      ],
      after: '`product(data, repeat=3)` makes every way to draw three times with replacement: (2, 2, 2), (2, 2, 4) and so on.',
    },
    atWork: {
      title: 'How long does a typical repair take?',
      story: `Twelve repairs last month, in minutes: 12, 15, 18, 20, 22, 25, 28, 35, 41, 55, 90 and **240**.

The mean is **50 minutes**, yet only three of the twelve took that long. For "a typical repair" the median, **26.5 minutes**, is the honest number. Management wants a margin on it.

Five thousand resamples later: the median is **26.5 minutes, 95% interval about 19 to 48**. So "under half an hour" is not something you can promise yet.

The mean's bootstrap interval is about 24 to 92, more than twice as wide: whether a resample catches the 240 zero, one or three times changes the mean completely and hardly touches the median.`,
      code: `import numpy as np

repairs = np.array([12, 15, 18, 20, 22, 25, 28, 35, 41, 55, 90, 240])
rng = np.random.default_rng(1)

medians = [np.median(rng.choice(repairs, size=12)) for _ in range(5000)]
means = [rng.choice(repairs, size=12).mean() for _ in range(5000)]
med_low, med_high = np.percentile(medians, [2.5, 97.5])
mean_low, mean_high = np.percentile(means, [2.5, 97.5])
print('median', np.median(repairs), ' interval', med_low, 'to', med_high)
print('mean', round(repairs.mean(), 1), ' interval', round(mean_low), 'to', round(mean_high))`,
      expect: [
        { name: 'estimates', expr: 'np.median(repairs) == 26.5 and round(repairs.mean()) == 50 and (repairs > repairs.mean()).sum() == 3', message: '' },
        { name: 'median interval', expr: 'abs(med_low - 19) <= 1 and abs(med_high - 48) <= 2', message: '' },
        { name: 'mean interval', expr: 'abs(mean_low - 24) <= 2 and abs(mean_high - 92) <= 4', message: '' },
      ],
    },
    ml: `A **random forest** is a bootstrap with trees: each tree learns from its own resample of the rows, and the forest averages them ("bagging" is short for *bootstrap aggregating*). About 37% of the rows are left out of each resample, and those make a free test set, the **out-of-bag** score. When you report a model's accuracy, bootstrapping the test set gives it an interval, and that often shows that two models on a leaderboard cannot be told apart.`,
    prediction: { question: 'You draw 10 values from a sample of 10, with replacement. Will the resample hold all 10 of the original values?', answer: 'Almost never. Each value has a 9 in 10 chance of being missed on each draw, so 0.9¹⁰ = 35% of the time it does not appear at all. A typical resample holds six or seven of the ten, and some of them more than once.' },
    demo: {
      code: `import numpy as np
import matplotlib.pyplot as plt

repairs = np.array([12, 15, 18, 20, 22, 25, 28, 35, 41, 55, 90, 240])
rng = np.random.default_rng(1)

one = rng.choice(repairs, size=len(repairs), replace=True)
print('one resample:', np.sort(one), ' median', np.median(one))

boot = []
for _ in range(5000):
    resample = rng.choice(repairs, size=len(repairs), replace=True)
    boot.append(np.median(resample))

print('standard error of the median:', round(np.std(boot), 2))
print('95% interval:', np.percentile(boot, [2.5, 97.5]))
plt.hist(boot, bins=40, edgecolor='black')
plt.xlabel('median of a resample')
plt.show()`,
      explain: [
        { code: 'one = rng.choice(repairs, size=len(repairs), replace=True)', meaning: 'Draw 12 values from the 12, putting each one back before the next draw. Some come up more than once.' },
        { code: 'boot.append(np.median(resample))', meaning: 'Work out the statistic on this resample and keep it. For another statistic, this is the only line you change.' },
        { code: "print('standard error of the median:', round(np.std(boot), 2))", meaning: 'How much the median moves from resample to resample: a standard error without a formula.' },
        { code: "print('95% interval:', np.percentile(boot, [2.5, 97.5]))", meaning: 'Cut 2.5% off each end. What is left between is the percentile interval.' },
      ],
    },
    tasks: [
      { id: 'bootstrap-one', title: 'Watch one resample', predict: { q: 'You draw one resample of 12 from these 12 values. How many different original values will it usually hold?', options: ['About 7 or 8', 'All 12', 'About 3'], answer: 0, why: 'Each value is missed with chance (11/12)¹² = 35%, so about 65% of the 12 turn up: 7 or 8.' },
        task: 'Press **Draw one resample** at least **5 times**. Watch which values are repeated, which are missing, and where each result lands.', goal: s => s.singles >= 5,
        done: 'Each press imitates "what if I had collected a different sample?". The rest is just doing it thousands of times.' },
      { id: 'bootstrap-median', title: 'Mean or median?', predict: { q: 'This sample has one enormous value. Which interval will be narrower?', options: ['The median\'s', 'The mean\'s', 'They will be the same'], answer: 0, why: 'The mean lurches each time the 240 is drawn once, twice or not at all. The median hardly notices it.' },
        task: 'Draw **1,000 or more** resamples for the **mean** and look at the width. Then switch to the **median** and do it again.', goal: s => s.seen.mean && s.seen.median && s.stat === 'median' && s.count >= 1000,
        done: 'The median\'s interval is less than half as wide. For lopsided data, it is the steadier way to say "typical".' },
      { id: 'bootstrap-n', title: 'Four times the data', predict: { q: 'If you had 4 times as many repairs with the same mixture of values, how wide would the **mean\'s** interval be?', options: ['About half as wide', 'A quarter as wide', 'The same width'], answer: 0, why: 'Standard errors shrink with √n, and √4 = 2. The bootstrap knows nothing of that formula, and finds it all the same.' },
        task: 'Set the sample to **4 times** the data, choose the **mean**, and draw **1,000 or more** resamples.', goal: s => s.copies === 4 && s.stat === 'mean' && s.count >= 1000,
        done: 'Half the width, without a formula. In real life you have to **collect** that data, of course: copying what you have, as this slider does, would be cheating.' },
    ],
    challenge: {
      prompt: 'Burr heights (µm) from an old and a new tool are in `old` and `new`. Bootstrap the difference between the medians, new − old: in each of 5,000 rounds, resample each tool **on its own**, and add the difference of the two medians to `boot`. Store the 95% percentile interval in `low` and `high`, and the difference in the real data in `gap`.',
      starter: `import numpy as np

old = np.array([5.2, 4.8, 6.1, 5.5, 4.9, 5.8, 7.9, 5.1])
new = np.array([6.4, 7.2, 6.9, 5.9, 8.8, 7.5, 6.6, 7.1])
rng = np.random.default_rng(7)
gap = None
boot = []
low = high = None`,
      solution: `import numpy as np

old = np.array([5.2, 4.8, 6.1, 5.5, 4.9, 5.8, 7.9, 5.1])
new = np.array([6.4, 7.2, 6.9, 5.9, 8.8, 7.5, 6.6, 7.1])
rng = np.random.default_rng(7)
gap = np.median(new) - np.median(old)
boot = []
for _ in range(5000):
    o = rng.choice(old, size=len(old), replace=True)
    n = rng.choice(new, size=len(new), replace=True)
    boot.append(np.median(n) - np.median(o))
low, high = np.percentile(boot, [2.5, 97.5])`,
      checks: [
        { name: 'the real gap', expr: 'abs(gap - (np.median(new) - np.median(old))) < 1e-9', message: 'New minus old, on the real data: `np.median(new) - np.median(old)`.' },
        { name: '5,000 differences', expr: 'len(boot) == 5000 and len(set(np.round(boot, 6))) > 50 and abs(np.median(boot) - 1.65) < 0.3', message: 'In each round draw 8 from `old` and 8 from `new`, with replacement, and append the difference of their medians.' },
        { name: 'the interval', expr: 'abs(low - np.percentile(boot, 2.5)) < 1e-9 and abs(high - np.percentile(boot, 97.5)) < 1e-9 and low > 0', message: '`low, high = np.percentile(boot, [2.5, 97.5])`.' },
      ],
      hints: ['`rng.choice(old, size=len(old), replace=True)` is one resample of the old tool.', 'Resample the two tools separately: they are two separate samples.'],
      transfer: 'The whole interval is above 0, so the new tool leaves larger burrs. You have just made an interval for a difference between two medians, something you will not find in most textbooks. Swap `np.median` for any other function and it still works.',
    },
    quiz: [
      { q: 'What is one bootstrap resample of a sample of 20?', options: ['20 values drawn from the 20 with replacement', '10 values drawn without replacement', '20 new measurements'], answer: 0, why: 'The same size as the original, and each value goes back before the next draw.' },
      { q: 'Why draw **with** replacement?', options: ['Otherwise every resample would be the same data', 'It is faster', 'It makes the sample larger'], answer: 0, why: 'Drawing 20 from 20 without putting any back gives all 20 again, every time.' },
      { q: 'You go from 5,000 to 50,000 resamples. What improves?', options: ['The ends of the interval jump about less from run to run', 'The interval becomes about 3 times narrower', 'The sample becomes more accurate'], answer: 0, why: 'More resamples draw the same picture more smoothly. Only more **data** makes the interval narrower.' },
      { q: 'For which statistic is the bootstrap a bad choice?', options: ['The largest value', 'The median', 'The mean'], answer: 0, why: 'A resample never holds anything above your own largest value, so it cannot show how much higher the true maximum might be.' },
    ],
  },
]
