// Module 3, "Confidence intervals and tests". The same shape as modules 1 and 2: why it matters, a
// reading in plain words, history, the symbols, a pencil example, a shop-floor use, the link to machine
// learning, a worked Python example, a playground with "predict, then break it" tasks, a Python
// challenge checked in Pyodide, and a quick check. Course sections 3.1–3.6.
//
// One running example ties the module together: a filler that puts 500 g in a pack on average, with a
// standard deviation of 4 g. Lessons 1 to 4 ask, in turn, how a carton's average wobbles, how well a
// sample pins down the mean, whether a low sample mean is evidence of underfilling, and how likely a
// test is to notice a real problem.

const M = 'Confidence intervals and tests'

export const inferenceLessons = [
  {
    id: 'stat-sampling-dist', module: M, title: 'The sampling distribution and the central limit theorem', minutes: 25, playground: 'clt',
    course: '3.1',
    why: { title: 'A sample mean is itself a random number', story: 'Weigh 16 packs and you get an average. Weigh another 16 and you get a different one. Every confidence interval and every test in this module rests on one question: how much do sample means wobble from sample to sample? The answer is the most useful result in statistics, and you can watch it happen.' },
    objective: 'Describe the sampling distribution of a mean, work out its standard error σ/√n, and use the central limit theorem to find probabilities for a sample mean.',
    prose: [
      'Take a sample, work out its mean x̄. Take another sample, another x̄. If you did this thousands of times and drew a histogram of all the x̄ values, you would get the **sampling distribution** of the mean. It is a distribution of a statistic, not of the raw data.',
      'Three facts describe it. **Its centre** is the population mean μ: sample means are right on average. **Its spread** is σ ÷ √n, called the **standard error** (SE). It shrinks as the sample grows, but slowly: four times the sample halves the wobble. **Its shape** is close to normal once n is big enough, **whatever the shape of the population**.',
      'That last fact is the **central limit theorem** (CLT). Single repair times are skewed: most are quick, a few take hours. But the average of 30 repair times follows a bell curve. Averaging cancels the extremes out. A common rule of thumb is n ≥ 30 for a strongly skewed population; a population that is already roughly normal needs far fewer.',
      'Why it matters: because the mean of a sample is (nearly) normal with a known spread, you can use module 2\'s normal curve to say how far a sample mean is likely to fall from μ. That is all a confidence interval and a test do.',
      'Keep the two spreads apart. **σ** is how much single parts vary. **σ/√n** is how much **averages** of n parts vary. A carton average can be very steady while single packs still vary a lot.',
    ],
    history: 'Abraham de Moivre saw the bell curve appear in sums of coin tosses in 1733. Pierre-Simon Laplace proved in 1810 that sums and averages of almost anything become normal, which is the central limit theorem; the name came later, from George Pólya in 1920. In the 1970s Bradley Efron showed how a computer can draw the sampling distribution from the data itself by resampling: the bootstrap.',
    notation: [
      { tex: '\\mu_{\\bar x} = \\mu', say: 'The mean of all possible sample means is the population mean. The small x̄ below μ says "of the sample means".' },
      { tex: 'SE = \\sigma_{\\bar x} = \\frac{\\sigma}{\\sqrt{n}}', say: 'The standard error: how much sample means of size n spread around μ.' },
      { tex: '\\bar x \\approx N\\!\\left(\\mu, \\frac{\\sigma}{\\sqrt{n}}\\right)', say: 'The central limit theorem: for large n, the sample mean is about normal, with mean μ and standard deviation σ/√n.' },
      { tex: 'z = \\frac{\\bar x - \\mu}{\\sigma / \\sqrt{n}}', say: 'A z-score for a sample mean: how many standard errors it is from μ.' },
    ],
    procedure: ['Ask: is this about one value, or about an average of n values?', 'For an average, the spread is the standard error σ ÷ √n, not σ.', 'Check the shape: a normal population, or n large enough for the CLT.', 'Turn the sample mean into a z-score with the standard error, and read the area as in module 2.'],
    byHand: {
      title: 'Every sample of two from four parts',
      work: `A tiny population: four parts weighing **2, 4, 6 and 8 g**. Its mean is **μ = 5**. Its variance (dividing by N = 4, since this is the whole population) is (9 + 1 + 1 + 9) ÷ 4 = **5**, so σ = √5 ≈ **2.236**.

Draw a sample of **n = 2**, with replacement. There are 4 × 4 = **16** equally likely samples. Here is every possible sample mean:

| sample mean x̄ | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| how many samples give it | 1 | 2 | 3 | 4 | 3 | 2 | 1 |

That table **is** the sampling distribution. Already it piles up in the middle, though the population was flat.

**Its centre:** (2×1 + 3×2 + 4×3 + 5×4 + 6×3 + 7×2 + 8×1) ÷ 16 = 80 ÷ 16 = **5** = μ.

**Its spread:** the squared distances from 5, weighted by the counts: (9×1 + 4×2 + 1×3 + 0×4 + 1×3 + 4×2 + 9×1) ÷ 16 = 40 ÷ 16 = **2.5**. That is σ² ÷ n = 5 ÷ 2. So the standard error is √2.5 ≈ **1.581** = σ ÷ √2.`,
      code: `from itertools import product
import numpy as np

population = [2, 4, 6, 8]
mu = np.mean(population)                         # 5
sigma = np.std(population)                       # the whole population: ddof=0, sqrt(5)
means = [np.mean(s) for s in product(population, repeat=2)]   # all 16 samples of 2
print(len(means), sorted(means))
print('mean of the means:', np.mean(means))      # 5, the same as mu
se = np.std(means)                               # sd of all 16 means
print('standard error:', round(se, 4), ' sigma / sqrt(2):', round(sigma / np.sqrt(2), 4))`,
      expect: [
        { name: 'sixteen samples', expr: 'len(means) == 16', message: '' },
        { name: 'centre', expr: 'np.mean(means) == 5', message: '' },
        { name: 'spread', expr: 'abs(se - sigma / np.sqrt(2)) < 1e-12 and round(se, 3) == 1.581', message: '' },
      ],
      after: '`product(population, repeat=2)` lists all 16 samples of two. With every sample listed, `np.std` with its default ddof=0 is the exact standard error, and it matches σ ÷ √n.',
    },
    atWork: {
      title: 'One light pack is normal; a light carton is a problem',
      story: `A filler puts **500 g** into each pack on average, with a standard deviation of **4 g**. Packs go into cartons of **16**, and the customer checks carton averages.

| Question | Spread to use | z | Chance |
|---|---|---:|---:|
| one pack under 498 g | σ = 4 | (498 − 500) ÷ 4 = −0.5 | **30.9%** |
| a carton's average under 498 g | σ ÷ √16 = 1 | (498 − 500) ÷ 1 = −2 | **2.3%** |

A single light pack is everyday: nearly one in three. A carton **averaging** under 498 g happens to a healthy filler only about 2 times in 100. So when a carton average comes in at 497.5, don't shrug "packs vary": averages don't vary that much. Check the filler. That reasoning, made careful, is a hypothesis test (lesson 3).

The CLT is why this works even if single fill weights are a little skewed: an average of 16 is close to normal.`,
      code: `import numpy as np
from scipy import stats

mu, sigma, n = 500, 4, 16
se = sigma / np.sqrt(n)                         # 1 g: the spread of carton averages
one_pack = stats.norm(mu, sigma).cdf(498)       # a single pack under 498 g
carton = stats.norm(mu, se).cdf(498)            # a carton average under 498 g
print('standard error:', se)
print('one pack under 498 g:      ', round(one_pack, 4))
print('carton average under 498 g:', round(carton, 4))`,
      expect: [
        { name: 'se', expr: 'se == 1', message: '' },
        { name: 'one pack', expr: 'round(one_pack, 3) == 0.309', message: '' },
        { name: 'carton', expr: 'round(carton, 3) == 0.023', message: '' },
      ],
    },
    ml: `When a model is trained by **mini-batch gradient descent**, each step uses the average gradient of a batch of, say, 32 examples instead of all of them. That average is a sample mean: it is right on average, and its noise shrinks like 1 ÷ √(batch size). The same law says how much to trust a **test score**: an accuracy of 0.90 measured on 400 test examples has a standard error of √(0.9 × 0.1 ÷ 400) = 0.015, so another test set could easily give 0.87 or 0.93. And when no formula exists (the median, an F1 score), the **bootstrap** draws the sampling distribution by resampling the data, as the Data Bench's Simulate tool does.`,
    prediction: { question: 'Single repair times are strongly skewed to the right. You average 50 of them, many times over. What shape do the averages make?', answer: 'Close to a symmetric bell. The central limit theorem: averages of enough values are nearly normal, whatever the shape of the single values.' },
    demo: {
      code: `import numpy as np

rng = np.random.default_rng(1)
# A right-skewed population: repair times averaging 10 minutes (sd also 10)
means = [rng.exponential(10, size=30).mean() for _ in range(10_000)]
print('mean of 10,000 sample means:', round(np.mean(means), 3))
print('their sd (standard error):  ', round(np.std(means, ddof=1), 3))
print('sigma / sqrt(30):           ', round(10 / np.sqrt(30), 3))
one_sample = rng.exponential(10, size=30)
print('one sample: mean', round(one_sample.mean(), 2), ' median', round(np.median(one_sample), 2))`,
      explain: [
        { code: 'means = [rng.exponential(10, size=30).mean() for _ in range(10_000)]', meaning: 'Ten thousand samples of 30 repair times, and the mean of each one.' },
        { code: "print('their sd (standard error):  ', round(np.std(means, ddof=1), 3))", meaning: 'The spread of the sample means: close to σ ÷ √30 ≈ 1.826.' },
        { code: "print('one sample: mean', round(one_sample.mean(), 2), ' median', round(np.median(one_sample), 2))", meaning: 'Any one sample is still skewed (its mean is above its median). It is the averages that are bell-shaped.' },
      ],
    },
    tasks: [
      { id: 'clt-skewed-one', title: 'One value at a time', predict: { q: 'With n = 1, the "sample means" are just single values. What shape will they make for a skewed population?', options: ['The same skewed shape as the population', 'A bell curve', 'A flat line'], answer: 0, why: 'A sample of one is one value: no averaging, so no CLT yet.' },
        task: 'Draw from the **right-skewed** population with **n = 1**.', goal: s => s.from === 'skewed' && s.stat === 'mean' && s.n === 1,
        done: 'The means copy the population: a long right tail. Now raise n and watch the tail melt away.' },
      { id: 'clt-skewed-bell', title: 'The bell appears', predict: { q: 'About how big must n be before means from this skewed population look roughly normal?', options: ['About 30', 'About 3', 'About 3,000', 'Never'], answer: 0, why: 'n ≥ 30 is the usual rule for a strongly skewed population.' },
        task: 'Keep the **right-skewed** population and the **mean**, and raise **n to 30 or more**.', goal: s => s.from === 'skewed' && s.stat === 'mean' && s.n >= 30,
        done: 'A bell, centred on μ = 10, though not one sample is bell-shaped. That is the central limit theorem.' },
      { id: 'clt-quarter', title: 'A quarter of the wobble', predict: { q: 'Which sample size makes the standard error exactly a quarter of σ?', options: ['16', '4', '25', '8'], answer: 0, why: 'σ ÷ √16 = σ ÷ 4.' },
        task: 'Pick a sample size where **σ/√n is exactly σ ÷ 4**.', goal: s => s.n === 16,
        done: 'n = 16. To halve the standard error again, you need 64: four times the sample for half the wobble.' },
      { id: 'clt-median', title: 'Not only means', predict: { q: 'Medians of samples also vary. Do they follow σ/√n?', options: ['No: they spread more, and there is no formula that simple', 'Yes, exactly', 'They don\'t vary'], answer: 0, why: 'For a normal population, medians spread about 25% more than means.' },
        task: 'From the **normal** population with n = 30 or more, switch the statistic to the **median** and compare its standard error with σ/√n.', goal: s => s.from === 'normal' && s.stat === 'median' && s.n >= 30,
        done: 'Medians wobble more than means: the price of ignoring outliers. Simulation, or the bootstrap, is how you see it.' },
    ],
    challenge: {
      prompt: 'Bolt lengths have mean **80 mm** and standard deviation **12 mm** (not normal: slightly skewed). You average **36** bolts. Store the standard error in `se`, and the probability that the sample mean is **more than 83 mm** in `p_above`, using the central limit theorem.',
      starter: `import numpy as np
from scipy import stats

se = None
p_above = None`,
      solution: `import numpy as np
from scipy import stats

se = 12 / np.sqrt(36)
p_above = stats.norm(80, se).sf(83)`,
      checks: [
        { name: 'se', expr: 'abs(se - 2) < 1e-9', message: 'σ ÷ √n = 12 ÷ 6.' },
        { name: 'p_above', expr: 'abs(p_above - 0.0668072) < 1e-6', message: '83 is (83 − 80) ÷ 2 = 1.5 standard errors above μ: the area to the right, `sf`.' },
      ],
      hints: ['The averages spread by σ ÷ √n, not σ.', '`stats.norm(80, se)` is the curve of the sample mean.', '"More than" is the area to the right: `.sf(83)`.'],
      transfer: 'Check it by simulation: draw 10,000 samples of 36 from `rng.gamma(4, 20, size=36)` (mean 80, sd 40 — so change σ!) and compare the share of means above a cutoff with the normal answer.',
    },
    quiz: [
      { q: 'Packs have σ = 6 g. What is the standard error of the mean of 9 packs?', options: ['2 g', '6 g', '0.67 g', '54 g'], answer: 0, why: '6 ÷ √9 = 6 ÷ 3.' },
      { q: 'The central limit theorem says that, for large n, …', options: ['The sample mean is about normal, whatever the population\'s shape', 'The population becomes normal', 'Every sample is normal', 'The standard error grows'], answer: 0, why: 'It is about the distribution of the averages, not the data.' },
    ],
  },

  {
    id: 'stat-confidence', module: M, title: 'Confidence intervals for a mean and a proportion', minutes: 30, playground: 'coverage',
    course: '3.2, 3.3',
    why: { title: 'An estimate is only useful with its margin', story: '"The mean diameter is 50.2 mm" tells you very little until you know whether the truth could be 50.19 or 51. A confidence interval gives the estimate together with how far off it could reasonably be, and it is what a good report, a supplier dispute or a capability study should always quote.' },
    objective: 'Build and interpret a t interval for a mean and a z interval for a proportion, and say what "95% confident" does and does not mean.',
    prose: [
      'A **confidence interval** is **estimate ± margin of error**. The margin is a **critical value** times the **standard error**: how many standard errors you go out, times how big one standard error is.',
      '**For a mean** with σ unknown (nearly always), use the sample\'s s and the t distribution: x̄ ± t* × s/√n, with df = n − 1. For 95%, t* is the cutoff with 2.5% beyond it on each side. For large n, t* is close to 1.96.',
      '**For a proportion** (a defect rate, a yield): p̂ ± z* × √(p̂(1 − p̂)/n), where p̂ is the share in the sample. It needs enough of both outcomes in the sample to trust the normal curve: a common rule is at least 10 successes and 10 failures.',
      '**What 95% means.** It is a statement about the **method**: if you repeated the sampling many times, 95% of the intervals built this way would catch the true value. Any one interval either contains μ or it doesn\'t; you just don\'t know which. That is why you will see "we are 95% confident", not "there is a 95% chance μ is in here".',
      '**What makes it narrower:** more data (the margin shrinks like 1/√n), less variable data, or a lower confidence level (which buys narrowness with more misses). Working backwards gives the sample size for a margin E: n = (z* σ / E)².',
    ],
    history: 'Jerzy Neyman defined confidence intervals in 1937, carefully insisting that the confidence belongs to the procedure, not to one interval. Before him, Gosset\'s t distribution (1908) had already made intervals possible for the small samples a brewery could afford.',
    notation: [
      { tex: '\\bar x \\pm t^*_{n-1} \\frac{s}{\\sqrt{n}}', say: 'The t interval for a mean. ± means "minus for the low end, plus for the high end".' },
      { tex: '\\hat p \\pm z^* \\sqrt{\\frac{\\hat p (1 - \\hat p)}{n}}', say: 'The interval for a proportion. p̂ ("p-hat") is the sample\'s share; the hat marks an estimate.' },
      { tex: 'E = z^* \\frac{\\sigma}{\\sqrt{n}} \\;\\Rightarrow\\; n = \\left(\\frac{z^* \\sigma}{E}\\right)^2', say: 'The margin of error E, turned round to give the sample size needed. Always round n up.' },
    ],
    procedure: ['Work out the estimate: x̄, or p̂ = successes ÷ n.', 'Work out its standard error: s/√n, or √(p̂(1 − p̂)/n).', 'Find the critical value: t* with df = n − 1 for a mean, z* for a proportion (1.96 for 95%).', 'Margin = critical value × standard error; the interval is estimate ± margin.', 'Say it in words, with units: "we are 95% confident the mean is between … and …".'],
    byHand: {
      title: 'Bolt lengths, and a defect rate',
      work: `**A mean.** 16 bolts: x̄ = **50.2 mm**, s = **0.4 mm**.

| Step | Working | Result |
|---|---|---:|
| standard error | 0.4 ÷ √16 = 0.4 ÷ 4 | 0.1 |
| degrees of freedom | 16 − 1 | 15 |
| t* for 95% (table) | 2.5% beyond it, df 15 | 2.131 |
| margin of error | 2.131 × 0.1 | 0.213 |
| interval | 50.2 ± 0.213 | **49.987 to 50.413 mm** |

**A proportion.** 400 parts inspected, 32 defective: p̂ = 32 ÷ 400 = **0.08**.

| Step | Working | Result |
|---|---|---:|
| standard error | √(0.08 × 0.92 ÷ 400) | 0.01356 |
| z* for 95% | | 1.96 |
| margin of error | 1.96 × 0.01356 | 0.0266 |
| interval | 0.08 ± 0.0266 | **0.053 to 0.107** |

We are 95% confident the defect rate is between about **5.3% and 10.7%**. Notice how wide that is, even with 400 parts: rates near a few percent need big samples to pin down.`,
      code: `import numpy as np
from scipy import stats

n, mean, s = 16, 50.2, 0.4
se = s / np.sqrt(n)                              # 0.1
t_star = stats.t(df=n - 1).ppf(0.975)            # 2.131
low, high = mean - t_star * se, mean + t_star * se
print(round(t_star, 3), round(low, 3), round(high, 3))
print(stats.t.interval(0.95, df=n - 1, loc=mean, scale=se))   # the one-call version

defects, parts = 32, 400
p_hat = defects / parts                          # 0.08
se_p = np.sqrt(p_hat * (1 - p_hat) / parts)
z_star = stats.norm.ppf(0.975)                   # 1.96
p_low, p_high = p_hat - z_star * se_p, p_hat + z_star * se_p
print(round(se_p, 5), round(p_low, 3), round(p_high, 3))`,
      expect: [
        { name: 't*', expr: 'round(t_star, 3) == 2.131', message: '' },
        { name: 'mean interval', expr: 'round(low, 3) == 49.987 and round(high, 3) == 50.413', message: '' },
        { name: 'proportion interval', expr: 'round(p_low, 3) == 0.053 and round(p_high, 3) == 0.107', message: '' },
      ],
      after: '`stats.t.interval(0.95, df, loc, scale)` does the middle three rows at once: give it the estimate as `loc` and the standard error as `scale`.',
    },
    atWork: {
      title: 'The supplier says 450 MPa. Ten coupons say otherwise',
      story: `A supplier certifies a steel's tensile strength at **450 MPa**. You pull **10** coupons: x̄ = **441 MPa**, s = **12 MPa**.

The 95% interval: SE = 12 ÷ √10 = 3.79; t* (df 9) = 2.262; margin = 8.58. So **432.4 to 449.6 MPa**.

**450 is outside the interval.** The certified value is not a plausible mean for this lot, so you have grounds to raise it with the supplier, with the interval as your evidence. (Lesson 3 shows this is the same as a test rejecting "μ = 450".)

**How many coupons for a margin of ±3 MPa?** With σ ≈ 12: n = (1.96 × 12 ÷ 3)² = 61.5, so **62** coupons. Testing is expensive, so knowing this before the order is the point.`,
      code: `import math
import numpy as np
from scipy import stats

n, mean, s = 10, 441, 12
se = s / np.sqrt(n)
low, high = stats.t.interval(0.95, df=n - 1, loc=mean, scale=se)
print('95% interval:', round(low, 1), 'to', round(high, 1), ' contains 450?', low <= 450 <= high)

z_star = stats.norm.ppf(0.975)
n_needed = math.ceil((z_star * 12 / 3) ** 2)    # round up: a part of a coupon is a whole coupon
print('coupons for a margin of 3 MPa:', n_needed)`,
      expect: [
        { name: 'interval', expr: 'round(low, 1) == 432.4 and round(high, 1) == 449.6', message: '' },
        { name: 'excludes 450', expr: 'not (low <= 450 <= high)', message: '' },
        { name: 'sample size', expr: 'n_needed == 62', message: '' },
      ],
    },
    ml: `A model's test score is an estimate, so report it with an interval. An accuracy of **0.92 on 250 test examples** is 0.92 ± 1.96 × √(0.92 × 0.08 ÷ 250) = 0.92 ± **0.034**. Another model scoring 0.90 on the same test is not clearly worse. For scores without a formula (F1, AUC), a **bootstrap interval** resamples the test set many times and takes the middle 95% of the scores. Cross-validation's "0.91 ± 0.02" is the same idea, using the spread of the folds.`,
    prediction: { question: 'You build a 95% interval from 25 parts. To make it half as wide, how many parts do you need?', answer: 'About 100: the margin shrinks like 1/√n, so halving it takes four times the data.' },
    demo: {
      code: `import numpy as np
from scipy import stats

diameters = np.array([25.004, 25.001, 24.998, 25.006, 25.003, 24.999, 25.005, 25.002])
n = len(diameters)
se = stats.sem(diameters)                       # s / sqrt(n), with ddof=1
for conf in [0.90, 0.95, 0.99]:
    low, high = stats.t.interval(conf, df=n - 1, loc=diameters.mean(), scale=se)
    print(f'{conf:.0%}: {low:.4f} to {high:.4f}   width {high - low:.4f}')`,
      explain: [
        { code: 'se = stats.sem(diameters)                       # s / sqrt(n), with ddof=1', meaning: '`sem` is the "standard error of the mean": the sample sd divided by √n.' },
        { code: '    low, high = stats.t.interval(conf, df=n - 1, loc=diameters.mean(), scale=se)', meaning: 'The interval at each confidence level: estimate ± t* × SE.' },
        { code: "    print(f'{conf:.0%}: {low:.4f} to {high:.4f}   width {high - low:.4f}')", meaning: 'More confidence costs width: the 99% interval is the widest.' },
      ],
    },
    tasks: [
      { id: 'ci-count', title: 'How many miss?', predict: { q: 'Out of 100 intervals at 95%, how many will miss the true mean?', options: ['About 5, but it varies', 'Exactly 5', 'None', 'About 50'], answer: 0, why: '95% is the long-run catch rate of the method. In 100 tries you might see 2 misses or 9.' },
        task: 'At **95%**, change the seed until **more than 5** of the 100 intervals miss.', goal: s => s.conf === 0.95 && s.hits < 95,
        done: 'Misses happen at random. You can never tell which interval is a miss from the interval alone: that is the honest meaning of "95% confident".' },
      { id: 'ci-99', title: 'Buying confidence', predict: { q: 'Going from 95% to 99% confidence makes the intervals …', options: ['Wider', 'Narrower', 'The same width'], answer: 0, why: 'To catch μ more often, each interval must reach further: z* goes from 1.96 to 2.58.' },
        task: 'Switch to **99%** confidence.', goal: s => s.conf === 0.99,
        done: 'Fewer misses, wider intervals. Confidence is paid for in precision, unless you collect more data.' },
      { id: 'ci-narrow', title: 'Pay with data instead', predict: { q: 'With σ = 10 and 95% confidence, roughly what n makes the intervals narrower than 4 (a margin under 2)?', options: ['About 100', 'About 20', 'About 1,000', 'About 40'], answer: 0, why: '1.96 × 10 ÷ √n < 2 needs √n > 9.8.' },
        task: 'At **95%**, make the **average width under 4**.', goal: s => s.conf === 0.95 && s.width < 4,
        done: 'The only way to get narrow and confident at once is more data, and it takes four times as much to halve the width.' },
    ],
    challenge: {
      prompt: 'Eight fill weights (g) are in `weights`. Store the 95% t interval for the mean in `low` and `high`. Then a sample of **250** packs has **20** underweight: store the 95% interval for the underweight proportion in `p_low` and `p_high`.',
      starter: `import numpy as np
from scipy import stats

weights = np.array([498, 503, 501, 497, 502, 500, 499, 504])
low = high = None
p_low = p_high = None`,
      solution: `import numpy as np
from scipy import stats

weights = np.array([498, 503, 501, 497, 502, 500, 499, 504])
se = weights.std(ddof=1) / np.sqrt(len(weights))
low, high = stats.t.interval(0.95, df=len(weights) - 1, loc=weights.mean(), scale=se)
p_hat = 20 / 250
se_p = np.sqrt(p_hat * (1 - p_hat) / 250)
z = stats.norm.ppf(0.975)
p_low, p_high = p_hat - z * se_p, p_hat + z * se_p`,
      checks: [
        { name: 'low and high', expr: 'abs(low - 498.45218) < 1e-4 and abs(high - 502.54782) < 1e-4', message: 'x̄ = 500.5, s = 2.449, SE = s ÷ √8, t* with df 7 = 2.365.' },
        { name: 'p_low and p_high', expr: 'abs(p_low - 0.04637) < 1e-4 and abs(p_high - 0.11363) < 1e-4', message: 'p̂ = 0.08; SE = √(0.08 × 0.92 ÷ 250); margin = 1.96 × SE.' },
      ],
      hints: ['`weights.std(ddof=1)` is the sample sd s.', '`stats.t.interval(0.95, df, loc=…, scale=…)` returns (low, high).', 'For the proportion, use the normal curve: `stats.norm.ppf(0.975)` is 1.96.'],
      transfer: 'How many packs would you need to pin the underweight rate down to ±2 percentage points? Use 0.08 as your guess for p in n = z² p(1 − p) ÷ E².',
    },
    quiz: [
      { q: 'A 95% interval for a mean is 12.1 to 12.9. Which statement is right?', options: ['The method catches μ 95% of the time; this interval may or may not have', '95% of the data lie between 12.1 and 12.9', 'There is a 95% chance a new part is in this range', 'μ is 12.5'], answer: 0, why: 'Confidence is about the method, and about the mean, not single parts.' },
      { q: 'Which change does NOT make a confidence interval narrower?', options: ['Raising the confidence level to 99%', 'A bigger sample', 'Less variable parts', 'Lowering the confidence level to 90%'], answer: 0, why: 'More confidence needs a bigger critical value, so a wider interval.' },
    ],
  },

  {
    id: 'stat-hypothesis', module: M, title: 'Hypothesis tests: null, alternative and p-values', minutes: 30, playground: 'pvalue',
    course: '3.4',
    why: { title: 'Is it a real change, or just the usual wobble?', story: 'A carton averages 498.2 g against a 500 g target. Is the filler underfilling, or is that what averages of 16 packs do anyway? Every day someone has to decide whether a difference is real. A hypothesis test is a careful, agreed way to make that call, and the p-value is the number it turns on.' },
    objective: 'State a null and an alternative hypothesis, compute a test statistic and its p-value, and reach a decision at a chosen significance level α.',
    prose: [
      'A test starts from a **null hypothesis H₀**: "nothing has changed", such as μ = 500. The **alternative Hₐ** is what you suspect: μ < 500 (underfilling), μ > 500, or μ ≠ 500 (either way). Choose it **before** looking at the data, from the question you need answered.',
      'Then ask: **if H₀ were true, how surprising is my sample?** Measure the distance from the claim in standard errors (the **test statistic**, here z = (x̄ − μ₀) ÷ (σ/√n)), and find the chance of a result at least that far out. That chance is the **p-value**.',
      'A **small p-value** means the data would be rare if H₀ were true, which is evidence against H₀. Before testing, choose a **significance level α** (often 0.05): if p < α, **reject H₀**. Otherwise, **fail to reject** it.',
      '**Failing to reject is not proof that H₀ is true.** It means the data could easily have come from H₀, perhaps because the sample was too small to see a real difference. Courts say "not guilty", not "innocent", for the same reason.',
      '**One-sided or two-sided.** A two-sided alternative (≠) counts surprises in both directions, so its p-value is double the one-sided one. Picking the side after seeing which way the data fell is cheating: it halves p for free.',
      '**A p-value is not** the chance that H₀ is true, and a tiny p-value does not mean a big or important effect. With a huge sample, a difference of 0.01 g can be "significant" and still not matter.',
    ],
    history: 'John Arbuthnot ran what may be the first test in 1710: male births outnumbered female ones in London for 82 years running, a chance of (1/2)⁸² if the sexes were equally likely. Ronald Fisher made p-values standard in the 1920s and suggested 0.05 as a convenient line. Jerzy Neyman and Egon Pearson added the alternative hypothesis and the decision rule with α.',
    notation: [
      { tex: 'H_0: \\mu = \\mu_0 \\qquad H_a: \\mu < \\mu_0', say: 'The null hypothesis (the claim, μ₀) and the alternative. Hₐ can also be > or ≠.' },
      { tex: 'z = \\frac{\\bar x - \\mu_0}{\\sigma / \\sqrt{n}}', say: 'The test statistic: how many standard errors the sample mean is from the claimed mean.' },
      { tex: 'p = P(\\text{a result at least this extreme} \\mid H_0)', say: 'The p-value: the chance of data this far out, if the null hypothesis were true.' },
      { tex: '\\alpha', say: '"alpha": the significance level. Reject H₀ when p < α.' },
    ],
    procedure: ['Write H₀ and Hₐ, and choose α, before looking at the data.', 'Compute the test statistic: (estimate − claim) ÷ standard error.', 'Find the p-value: the tail area beyond the statistic (both tails for ≠).', 'If p < α, reject H₀; otherwise fail to reject it.', 'State the conclusion in words about the real question, not just "reject".'],
    byHand: {
      title: 'Is the filler underfilling?',
      work: `The filler should average **μ₀ = 500 g**; σ = **4 g** is known from long experience. A carton of **n = 16** averages **x̄ = 498.2 g**. We suspect underfilling, so:

**H₀: μ = 500**, **Hₐ: μ < 500**, at **α = 0.05**.

| Step | Working | Result |
|---|---|---:|
| standard error | 4 ÷ √16 | 1 |
| test statistic | (498.2 − 500) ÷ 1 | z = **−1.8** |
| p-value (left tail) | area left of −1.8 (z-table) | **0.0359** |
| decision | 0.0359 < 0.05 | **reject H₀** |

**In words:** if the filler were really on target, a carton this light would turn up only about 3.6% of the time. That is evidence of underfilling.

**Had we asked "is it off target either way?"** (Hₐ: μ ≠ 500), both tails count: p = 2 × 0.0359 = **0.0719**, above 0.05, so we would **not** reject. Same data, different question, different answer. That is why the question comes first.`,
      code: `import numpy as np
from scipy import stats

mu0, sigma, n, xbar = 500, 4, 16, 498.2
se = sigma / np.sqrt(n)                     # 1
z = (xbar - mu0) / se                       # -1.8
p_less = stats.norm.cdf(z)                  # Ha: mu < 500, the left tail
p_two = 2 * stats.norm.sf(abs(z))           # Ha: mu != 500, both tails
alpha = 0.05
print('z =', round(z, 2), ' p (less) =', round(p_less, 4), ' p (two-sided) =', round(p_two, 4))
print('reject H0 (less)?', p_less < alpha, '  reject H0 (two-sided)?', p_two < alpha)`,
      expect: [
        { name: 'z', expr: 'abs(z + 1.8) < 1e-9', message: '' },
        { name: 'one-sided p', expr: 'round(p_less, 4) == 0.0359', message: '' },
        { name: 'two-sided p', expr: 'round(p_two, 4) == 0.0719', message: '' },
      ],
      after: 'The left tail is `cdf`, the right tail is `sf`, and a two-sided p-value is twice the tail beyond |z|.',
    },
    atWork: {
      title: 'The supplier promised at most 2% defective',
      story: `A supplier's contract says no more than **2%** of parts are defective. Incoming inspection checks **500** parts and finds **17** defective: **3.4%**. Is that a breach, or bad luck?

**H₀: p = 0.02** (the supplier is meeting the contract), **Hₐ: p > 0.02**, α = 0.05.

The standard error uses the claimed rate: √(0.02 × 0.98 ÷ 500) = 0.00626. Then z = (0.034 − 0.02) ÷ 0.00626 = **2.24**, and the right-tail area is **p = 0.013**.

If the supplier really were at 2%, a sample this bad would happen only about 1.3% of the time. Reject H₀: the evidence says the lot is worse than the contract. Send the data, the test and the p-value with the complaint: it is far harder to argue with than "it seemed high".`,
      code: `import numpy as np
from scipy import stats

p0, n, defects = 0.02, 500, 17
p_hat = defects / n                               # 0.034
se0 = np.sqrt(p0 * (1 - p0) / n)                  # standard error if H0 is true
z = (p_hat - p0) / se0
p_value = stats.norm.sf(z)                        # Ha: p > 0.02, the right tail
print('p-hat', p_hat, ' z', round(z, 2), ' p-value', round(p_value, 4))`,
      expect: [
        { name: 'z', expr: 'round(z, 2) == 2.24', message: '' },
        { name: 'p', expr: 'round(p_value, 3) == 0.013', message: '' },
      ],
    },
    ml: `Comparing two models, or a new model against the one in production (an **A/B test**), is a hypothesis test: H₀ says they are equally good. The danger in machine learning is **many tests at once**. Test 20 useless features at α = 0.05 and you should expect about one to look "significant" by chance. That is why data scientists hold back a test set that is used once, correct for multiple comparisons (Bonferroni: divide α by the number of tests), and distrust a feature whose only support is p = 0.04.`,
    prediction: { question: 'A test gives p = 0.30. Does that show the null hypothesis is true?', answer: 'No. It shows the data are quite consistent with H₀: a result like this happens 30% of the time if H₀ is true. A real effect could be hiding behind a small sample.' },
    demo: {
      code: `import numpy as np
from scipy import stats

rng = np.random.default_rng(4)
# 10,000 cartons from a filler that IS on target: how often is the average 498.2 g or lighter?
cartons = rng.normal(500, 4, size=(10_000, 16)).mean(axis=1)
share = np.mean(cartons <= 498.2)
print('share of on-target cartons this light:', share)
print('the p-value from the normal curve:    ', round(stats.norm.cdf(-1.8), 4))`,
      explain: [
        { code: 'cartons = rng.normal(500, 4, size=(10_000, 16)).mean(axis=1)', meaning: 'A world where H₀ is true: 10,000 cartons of 16 packs from a filler exactly on target, and each carton\'s mean.' },
        { code: 'share = np.mean(cartons <= 498.2)', meaning: 'How often that world produces a carton at least as light as ours. That share **is** what a p-value means.' },
      ],
    },
    tasks: [
      { id: 'p-two-sided', title: 'Same data, another question', predict: { q: 'x̄ = 498.2 gave p = 0.036 for "less than". What is p for "not equal"?', options: ['About 0.072', 'About 0.018', 'About 0.036', 'About 0.964'], answer: 0, why: 'Two-sided counts both tails: double.' },
        task: 'Set the sample mean to **498.2** with n = 16, and switch the alternative to **≠ (two-sided)**.', goal: s => Math.abs(s.xbar - 498.2) < 1e-9 && s.n === 16 && s.alt === 'two-sided',
        done: 'p = 0.072: no longer below 0.05. The alternative must come from the question, before the data.' },
      { id: 'p-edge', title: 'Right on the line', predict: { q: 'For a two-sided test at α = 0.05, how far from 500 must the mean of 16 packs be to reject?', options: ['About 1.96 g', 'About 4 g', 'About 0.5 g', 'About 8 g'], answer: 0, why: 'The cutoff is z = ±1.96, and one standard error here is 1 g.' },
        task: 'Two-sided, n = 16, α = 0.05: find a sample mean whose p-value is **between 0.04 and 0.05**.', goal: s => s.alt === 'two-sided' && s.n === 16 && s.alpha === 0.05 && s.p > 0.04 && s.p < 0.05,
        done: 'Just inside the rejection region. A mean a hair closer to 500 would not reject. Treat p = 0.049 and p = 0.051 as the same evidence: the line at 0.05 is a convention.' },
      { id: 'p-big-n', title: 'Small differences, big samples', predict: { q: 'A carton average of 499 g (1 g light). Can a big enough sample make that "significant"?', options: ['Yes: the standard error shrinks with n', 'No: 1 g is too small ever to detect', 'Only with a one-sided test'], answer: 0, why: 'z = −1 × √n ÷ 4 grows with n.' },
        task: 'Keep the sample mean at **499**, two-sided, α = 0.05, and raise **n** until you **reject H₀**.', goal: s => Math.abs(s.xbar - 499) < 1e-9 && s.alt === 'two-sided' && s.alpha === 0.05 && s.reject,
        done: 'Around n = 62. Significance depends on the sample size as much as on the effect. Always ask whether a significant difference is big enough to matter.' },
    ],
    challenge: {
      prompt: 'Shafts should average **25.000 mm**, with σ = **0.004 mm** known. A sample of **9** averages **25.003 mm**. Test H₀: μ = 25.000 against **Hₐ: μ ≠ 25.000**. Store the test statistic in `z`, the p-value in `p`, and whether you reject at α = 0.05 (True or False) in `reject`.',
      starter: `import numpy as np
from scipy import stats

z = None
p = None
reject = None`,
      solution: `import numpy as np
from scipy import stats

se = 0.004 / np.sqrt(9)
z = (25.003 - 25.000) / se
p = 2 * stats.norm.sf(abs(z))
reject = p < 0.05`,
      checks: [
        { name: 'z', expr: 'abs(z - 2.25) < 1e-6', message: 'SE = 0.004 ÷ 3; z = 0.003 ÷ SE.' },
        { name: 'p', expr: 'abs(p - 0.024448) < 1e-5', message: 'Two-sided: 2 × the area beyond |z|.' },
        { name: 'reject', expr: 'reject is True or reject == True', message: 'p is below 0.05.' },
      ],
      hints: ['The standard error is σ ÷ √n.', '`stats.norm.sf(abs(z))` is one tail.', 'Two-sided: double it.'],
      transfer: 'What would the p-value be for Hₐ: μ > 25.000? And why would choosing that only after seeing x̄ = 25.003 be unfair?',
    },
    quiz: [
      { q: 'p = 0.02 means …', options: ['If H₀ were true, data this extreme would happen about 2% of the time', 'There is a 2% chance H₀ is true', 'The effect is 2%', 'There is a 98% chance Hₐ is true'], answer: 0, why: 'A p-value is calculated assuming H₀.' },
      { q: 'At α = 0.05 a test gives p = 0.12. The right conclusion is …', options: ['Fail to reject H₀: not enough evidence of a difference', 'Accept H₀: there is no difference', 'Reject H₀', 'The test was wrong'], answer: 0, why: 'Absence of evidence is not evidence of absence.' },
    ],
  },

  {
    id: 'stat-errors', module: M, title: 'Type I and Type II errors, and power', minutes: 25, playground: 'power',
    course: '3.5',
    why: { title: 'Every decision rule makes two kinds of mistake', story: 'Stop a good line to hunt for a problem that isn\'t there, and you lose a shift. Let a bad line run because the test didn\'t notice, and you ship underweight packs. A test can make either mistake. Knowing how often it makes each, before you rely on it, is what separates a useful check from a ritual.' },
    objective: 'Name Type I and Type II errors, find α, β and power for a test, and see how sample size and α trade them off.',
    prose: [
      'A test ends in a decision, and the truth is either H₀ or not. That makes four boxes. Two are right. The two mistakes have names:',
      '**Type I error:** rejecting H₀ when it is true. A false alarm: stopping a filler that was fine. Its chance is **α**, which you chose: at α = 0.05, a healthy process is wrongly stopped 5% of the time.',
      '**Type II error:** failing to reject H₀ when it is false. A miss: the filler really is underfilling, and the test says "carry on". Its chance is called **β**. **Power** = 1 − β is the chance the test catches a real problem.',
      'β is not one number: it depends on **how wrong H₀ is**. A filler 3 g light is easy to catch; one 0.5 g light is hard. So power is always stated for a particular true value, the smallest difference that matters to you.',
      '**The trade-off.** Lowering α (fewer false alarms) moves the cutoff out, so more real problems slip past: β goes up. The way to lower **both** is more data. A bigger n shrinks the standard error, so the curves for "on target" and "off target" overlap less.',
      'Before collecting data, a **power calculation** finds the n that gives, say, 80% or 90% power for the difference that matters. A study without one may have had little chance of finding anything.',
    ],
    history: 'Jerzy Neyman and Egon Pearson framed testing as a decision with two kinds of error in 1933, and named them Type I and Type II. Jacob Cohen spent the 1960s showing that many published psychology studies had power around 50%, a coin toss, and made power analysis a habit.',
    notation: [
      { tex: '\\alpha = P(\\text{reject } H_0 \\mid H_0 \\text{ true})', say: 'The Type I error rate: false alarms. You choose it.' },
      { tex: '\\beta = P(\\text{fail to reject } H_0 \\mid H_0 \\text{ false})', say: '"beta": the Type II error rate, misses. It depends on the true value.' },
      { tex: '\\text{power} = 1 - \\beta', say: 'The chance the test detects a real difference of a given size.' },
      { tex: 'n = \\left(\\frac{(z_\\alpha + z_\\beta)\\,\\sigma}{\\delta}\\right)^2', say: 'The sample size for power 1 − β to detect a difference δ ("delta") in a one-sided z test.' },
    ],
    procedure: ['Find the cutoff: the sample mean at which you would start rejecting (from α).', 'Pick the true value you care about, the smallest real problem worth catching.', 'β = the chance of landing on the "don\'t reject" side of the cutoff, under that true value.', 'Power = 1 − β. Too low? Increase n (or accept a larger α).'],
    byHand: {
      title: 'How often does the carton test catch an underfilling filler?',
      work: `The test from lesson 3: H₀: μ = 500, Hₐ: μ < 500, σ = 4, n = 16, so SE = **1 g**, and α = **0.05**.

**1. The cutoff.** Reject when z is below −1.645 (5% in the left tail), that is when x̄ < 500 − 1.645 × 1 = **498.355 g**.

**2. Suppose the filler really averages 497 g.** Sample means now centre on 497. The test **misses** when x̄ lands above the cutoff:

| | Working | Result |
|---|---|---:|
| z of the cutoff, under μ = 497 | (498.355 − 497) ÷ 1 | 1.355 |
| β = P(x̄ > 498.355) | area right of 1.355 | **0.088** |
| power = 1 − β | | **0.912** |

**3. Suppose it averages 499 g instead** (only 1 g light): z of the cutoff = (498.355 − 499) ÷ 1 = −0.645, β = area right of −0.645 = **0.740**, so the power is only **0.26**. A 1 g underfill gets past this test three times in four.

The same test is excellent at catching big problems and poor at catching small ones.`,
      code: `import numpy as np
from scipy import stats

mu0, sigma, n, alpha = 500, 4, 16, 0.05
se = sigma / np.sqrt(n)                               # 1
cutoff = mu0 + stats.norm.ppf(alpha) * se             # 498.355: reject below this
for true_mean in [497, 499]:
    beta = stats.norm(true_mean, se).sf(cutoff)       # x-bar lands above the cutoff: a miss
    print('true mean', true_mean, ' beta', round(beta, 3), ' power', round(1 - beta, 3))
beta_497 = stats.norm(497, se).sf(cutoff)
beta_499 = stats.norm(499, se).sf(cutoff)`,
      expect: [
        { name: 'cutoff', expr: 'round(cutoff, 3) == 498.355', message: '' },
        { name: 'beta at 497', expr: 'round(beta_497, 3) == 0.088', message: '' },
        { name: 'beta at 499', expr: 'round(beta_499, 2) == 0.74', message: '' },
      ],
      after: '`stats.norm.ppf(0.05)` is −1.645, so the cutoff is 1.645 standard errors below 500. β is then an area under the **true** curve, not the null one.',
    },
    atWork: {
      title: 'How many packs to catch a 1 g underfill nine times in ten?',
      story: `Underfilling by **1 g** across a whole shift costs real money and risks the legal minimum, so you want a check with **90% power** to catch it, at α = 0.05, one-sided. σ = 4 g.

n = ((z_α + z_β) × σ ÷ δ)² = ((1.645 + 1.282) × 4 ÷ 1)² = 11.71² = 137.02, so **138 packs**.

That is a lot more than 16. The choice is now a business one: weigh 138 packs per check, accept less power, or only aim to catch bigger drifts (for a 2 g underfill, n = 35 is enough). Doing this sum **before** setting the sampling plan is the point: a check with 26% power is mostly theatre.`,
      code: `import math
from scipy import stats

alpha, power, sigma = 0.05, 0.90, 4
z_alpha = stats.norm.ppf(1 - alpha)              # 1.645
z_beta = stats.norm.ppf(power)                   # 1.282
for delta in [1, 2]:
    n = math.ceil(((z_alpha + z_beta) * sigma / delta) ** 2)
    print('to catch', delta, 'g light with 90% power: n =', n)
n_1g = math.ceil(((z_alpha + z_beta) * sigma / 1) ** 2)
n_2g = math.ceil(((z_alpha + z_beta) * sigma / 2) ** 2)`,
      expect: [
        { name: '1 g', expr: 'n_1g == 138', message: '' },
        { name: '2 g', expr: 'n_2g == 35', message: '' },
      ],
    },
    ml: `A classifier makes the same two mistakes. A **false positive** (flagging a good part) is a Type I error; a **false negative** (missing a defect) is a Type II error. The **confusion matrix** counts all four boxes, and **recall** is exactly power: the share of real defects caught. Moving a classifier's **decision threshold** is moving the cutoff here: fewer false alarms means more misses, which the **ROC curve** draws for every threshold at once. The only way to improve both is a better model, the counterpart of more data.`,
    prediction: { question: 'You change α from 0.05 to 0.01, keeping n the same. What happens to the power?', answer: 'It drops. The cutoff moves further out, so a real problem has to be bigger to cross it. Fewer false alarms, more misses.' },
    demo: {
      code: `import numpy as np
from scipy import stats

rng = np.random.default_rng(2)
cutoff = 500 + stats.norm.ppf(0.05) * 1          # 498.355, for n = 16 and sigma = 4
for true_mean in [500, 499, 497]:
    cartons = rng.normal(true_mean, 4, size=(10_000, 16)).mean(axis=1)
    rejected = np.mean(cartons < cutoff)
    print(f'true mean {true_mean}: rejected {rejected:.3f} of the time')`,
      explain: [
        { code: "    print(f'true mean {true_mean}: rejected {rejected:.3f} of the time')", meaning: 'At 500 (H₀ true) every rejection is a Type I error: about 0.05 = α. At 499 and 497, rejecting is right, and the share is the power: about 0.26 and 0.91.' },
      ],
    },
    tasks: [
      { id: 'power-80', title: 'Enough to catch 1 g', predict: { q: 'True mean 499, α = 0.05. About what n gives 80% power?', options: ['About 100', 'About 16', 'About 30', 'About 1,000'], answer: 0, why: '((1.645 + 0.842) × 4 ÷ 1)² ≈ 99.' },
        task: 'Set the true mean to **499** and α to **0.05**, and raise **n** until the power is **at least 80%**.', goal: s => s.mu1 === 499 && s.alpha === 0.05 && s.power >= 0.8,
        done: 'n = 99. The two curves now barely overlap at the cutoff.' },
      { id: 'power-alpha', title: 'Fewer false alarms, more misses', predict: { q: 'Keep n and the true mean. Lowering α to 0.01 makes β …', options: ['Bigger', 'Smaller', 'Unchanged'], answer: 0, why: 'The cutoff moves left, so more of the true curve is on the "don\'t reject" side.' },
        task: 'With **n = 16** and the true mean at **498**, switch α to **0.01** and compare β with α = 0.05.', goal: s => s.n === 16 && s.mu1 === 498 && s.alpha === 0.01,
        done: 'β rose from 0.36 to 0.63. Every α is a trade: decide which mistake costs more.' },
      { id: 'power-null', title: 'When nothing is wrong', predict: { q: 'If the true mean is exactly 500, what is the "power"?', options: ['α: every rejection is a false alarm', '0', '1', '0.5'], answer: 0, why: 'With H₀ true, the chance to reject is the false-alarm rate.' },
        task: 'Set the true mean to **500**.', goal: s => s.mu1 === 500,
        done: 'The two curves are one, and the test rejects exactly α of the time. Power only means something against a real difference.' },
    ],
    challenge: {
      prompt: 'A torque test: H₀: μ = 20 N·m, Hₐ: μ < 20, σ = **1.5**, n = **9**, α = **0.05**. Store the rejection cutoff for x̄ in `cutoff`, the power against a true mean of **19** in `power`, and the smallest n giving at least **90%** power against 19 in `n_90`.',
      starter: `import math
import numpy as np
from scipy import stats

cutoff = None
power = None
n_90 = None`,
      solution: `import math
import numpy as np
from scipy import stats

se = 1.5 / np.sqrt(9)
cutoff = 20 + stats.norm.ppf(0.05) * se
power = stats.norm(19, se).cdf(cutoff)
n_90 = math.ceil(((stats.norm.ppf(0.95) + stats.norm.ppf(0.90)) * 1.5 / 1) ** 2)`,
      checks: [
        { name: 'cutoff', expr: 'abs(cutoff - 19.17757) < 1e-4', message: 'SE = 1.5 ÷ 3 = 0.5; cutoff = 20 − 1.645 × 0.5.' },
        { name: 'power', expr: 'abs(power - 0.63876) < 1e-4', message: 'Power is the chance x̄ lands below the cutoff when μ = 19: `stats.norm(19, se).cdf(cutoff)`.' },
        { name: 'n_90', expr: 'n_90 == 20', message: 'n = ((1.645 + 1.282) × 1.5 ÷ 1)², rounded up.' },
      ],
      hints: ['`stats.norm.ppf(0.05)` is −1.645.', 'Power uses the curve centred on the true mean, 19.', 'Round n up with `math.ceil`.'],
      transfer: 'Check `power` by simulation: draw 10,000 samples of 9 from N(19, 1.5) and count how often x̄ < cutoff.',
    },
    quiz: [
      { q: 'A line that is fine gets stopped because a test rejected H₀. That is a …', options: ['Type I error', 'Type II error', 'Correct decision', 'Power failure'], answer: 0, why: 'Rejecting a true H₀: a false alarm.' },
      { q: 'Which change raises power without raising α?', options: ['A larger sample', 'A smaller sample', 'A two-sided test instead of one-sided', 'Lowering α'], answer: 0, why: 'More data narrows both curves, so they overlap less.' },
    ],
  },

  {
    id: 'stat-one-sample', module: M, title: 'Testing one mean and one proportion', minutes: 30, playground: 'onetest',
    course: '3.6',
    why: { title: 'The two tests you will use most', story: 'Is the new cycle time really above 60 s? Did the yield really improve past 90%? Most single-sample questions at work are one of two tests: a t test for a mean, or a z test for a proportion. This lesson runs each one from start to finish, the way a report should, and shows how the test and the confidence interval agree.' },
    objective: 'Carry out a one-sample t test for a mean and a one-proportion z test, check their conditions, and link each to its confidence interval.',
    prose: [
      '**One mean, σ unknown: the t test.** Replace σ with the sample\'s s, and the statistic follows Student\'s t with n − 1 degrees of freedom: t = (x̄ − μ₀) ÷ (s/√n). In practice this is the test for a mean; the z test needs a σ known from long history.',
      '**Conditions for t:** a random sample, independent values, and a population that is roughly normal, or n large enough (about 30) for the CLT. With a small sample, look at a dot plot or box plot first: strong skew or outliers make the t test unreliable.',
      '**One proportion: the z test.** z = (p̂ − p₀) ÷ √(p₀(1 − p₀)/n). The standard error uses the **claimed** p₀, because the test asks how surprising p̂ is if the claim is true. (The confidence interval uses p̂, since it has no claim to lean on.)',
      '**Conditions for z:** n·p₀ ≥ 10 and n·(1 − p₀) ≥ 10, so that the normal curve is a fair stand-in for the count. With rare events and small samples, use an exact binomial test instead (`stats.binomtest`).',
      '**Tests and intervals agree.** A two-sided test at α = 0.05 rejects μ = μ₀ exactly when μ₀ falls outside the 95% t interval. Report both: the p-value says whether there is evidence of a difference, the interval says how big the difference could be.',
    ],
    history: 'William Gosset\'s t test (1908) was built for Guinness\'s small batches of barley and hops, so it is a manufacturing tool from the start. The one-proportion test goes back to Laplace, who in the 1780s asked whether the excess of boys among births in Paris was real. It was.',
    notation: [
      { tex: 't = \\frac{\\bar x - \\mu_0}{s / \\sqrt{n}}, \\quad df = n - 1', say: 'The one-sample t statistic.' },
      { tex: 'z = \\frac{\\hat p - p_0}{\\sqrt{p_0 (1 - p_0) / n}}', say: 'The one-proportion z statistic. Its standard error uses the claimed p₀.' },
      { tex: 'n p_0 \\ge 10, \\quad n (1 - p_0) \\ge 10', say: 'The conditions for using the normal curve with a proportion.' },
    ],
    procedure: ['State H₀, Hₐ and α.', 'Check the conditions (shape and size for t; n·p₀ and n·(1 − p₀) for z).', 'Compute the statistic and its p-value; scipy\'s `ttest_1samp` does the t test in one call.', 'Decide, and give the confidence interval with it.', 'Conclude in words, in the units of the problem.'],
    byHand: {
      title: 'Has the cycle time crept above 60 seconds?',
      work: `After a tooling change, nine cycle times (seconds): **61, 63, 58, 64, 62, 60, 65, 59, 66**. Planned: **60 s**. Question: is the mean now different from 60? **H₀: μ = 60**, **Hₐ: μ ≠ 60**, α = 0.05.

| Step | Working | Result |
|---|---|---:|
| mean | 558 ÷ 9 | x̄ = 62 |
| deviations | −1, 1, −4, 2, 0, −2, 3, −3, 4 | |
| squared, added | 1 + 1 + 16 + 4 + 0 + 4 + 9 + 9 + 16 | 60 |
| s | √(60 ÷ 8) | 2.739 |
| standard error | 2.739 ÷ √9 | 0.913 |
| t | (62 − 60) ÷ 0.913 | **2.19** |
| cutoff, df 8 | t* (2.5% each side) | 2.306 |

**2.19 is inside ±2.306**, so we **fail to reject** H₀ at 0.05. The p-value is **0.060**: close, but not enough evidence.

**The interval says the same:** 62 ± 2.306 × 0.913 = **59.9 to 64.1 s**, and 60 is (just) inside it. The data fit anything from "no change" to "4 s slower". The honest report: "probably slower, but nine cycles can't confirm it; time 20 more."`,
      code: `import numpy as np
from scipy import stats

times = np.array([61, 63, 58, 64, 62, 60, 65, 59, 66])
n, mean, s = len(times), times.mean(), times.std(ddof=1)
se = s / np.sqrt(n)
t = (mean - 60) / se
p = 2 * stats.t(df=n - 1).sf(abs(t))
print(mean, round(s, 3), round(se, 3), round(t, 2), round(p, 3))

result = stats.ttest_1samp(times, popmean=60)          # the one-call version
low, high = result.confidence_interval(0.95)
print(result, ' 95% interval:', round(low, 1), 'to', round(high, 1))`,
      expect: [
        { name: 't', expr: 'round(t, 2) == 2.19 and abs(result.statistic - t) < 1e-9', message: '' },
        { name: 'p', expr: 'round(p, 3) == 0.060 and abs(result.pvalue - p) < 1e-9', message: '' },
        { name: 'interval', expr: 'round(low, 1) == 59.9 and round(high, 1) == 64.1', message: '' },
      ],
      after: '`stats.ttest_1samp(data, popmean=60)` gives the t statistic and p-value, and its `confidence_interval()` is the matching t interval.',
    },
    atWork: {
      title: 'Did the new fixture really lift first-pass yield above 90%?',
      story: `First-pass yield has been **90%** for a year. A new fixture goes in, and **236 of 250** parts pass first time: **94.4%**. Is that a real improvement?

**H₀: p = 0.90**, **Hₐ: p > 0.90**, α = 0.05. Conditions: 250 × 0.9 = 225 and 250 × 0.1 = 25, both at least 10.

SE = √(0.9 × 0.1 ÷ 250) = 0.0190; z = (0.944 − 0.90) ÷ 0.0190 = **2.32**; right-tail **p = 0.010**.

Reject H₀: if the yield were still 90%, a run this good would happen about 1 time in 100. The fixture very likely helped. The 95% interval for the new yield, **91.5% to 97.3%**, tells management how much: somewhere between a small and a big gain.`,
      code: `import numpy as np
from scipy import stats

p0, n, passed = 0.90, 250, 236
p_hat = passed / n
z = (p_hat - p0) / np.sqrt(p0 * (1 - p0) / n)
p_value = stats.norm.sf(z)                               # Ha: p > 0.90
se_hat = np.sqrt(p_hat * (1 - p_hat) / n)                # the interval uses p-hat
low, high = p_hat - 1.96 * se_hat, p_hat + 1.96 * se_hat
print('z', round(z, 2), ' p', round(p_value, 4), ' interval', round(low, 3), 'to', round(high, 3))
print(stats.binomtest(passed, n, p0, alternative='greater').pvalue)   # the exact test agrees closely`,
      expect: [
        { name: 'z', expr: 'round(z, 2) == 2.32', message: '' },
        { name: 'p', expr: 'round(p_value, 3) == 0.010', message: '' },
        { name: 'interval', expr: 'round(low, 3) == 0.915 and round(high, 3) == 0.973', message: '' },
      ],
    },
    ml: `"Is my model better than the baseline?" is a one-proportion test. If always predicting "good part" scores 90%, a model with **94.4% on 250 test parts** beats it with p ≈ 0.01, the same numbers as the fixture. If the test set had only 50 parts, the same accuracy would prove nothing. Tests on paired scores (two models on the same folds) use the t test from this lesson applied to the differences, which module 4 covers.`,
    prediction: { question: 'A two-sided t test at α = 0.05 rejects μ = 60. Will the 95% t interval contain 60?', answer: 'No. They are the same calculation turned round: rejecting at 5% two-sided means 60 is outside the 95% interval.' },
    demo: {
      code: `import numpy as np
from scipy import stats

times = np.array([61, 63, 58, 64, 62, 60, 65, 59, 66])
for alternative in ['two-sided', 'greater']:
    r = stats.ttest_1samp(times, popmean=60, alternative=alternative)
    print(f'{alternative:>9}: t = {r.statistic:.3f}, p = {r.pvalue:.4f}')
print(stats.binomtest(236, 250, p=0.90, alternative='greater'))`,
      explain: [
        { code: "    r = stats.ttest_1samp(times, popmean=60, alternative=alternative)", meaning: 'The same data and statistic; only the tail(s) counted change. "greater" halves the two-sided p, which is why the side must be chosen before the data.' },
        { code: "print(stats.binomtest(236, 250, p=0.90, alternative='greater'))", meaning: 'The exact binomial test for a proportion: no normal approximation, so it works for small samples too.' },
      ],
    },
    tasks: [
      { id: 'one-greater', title: 'The direction of the question', predict: { q: 'The nine cycle times gave p = 0.060 two-sided. For Hₐ: μ > 60, p is …', options: ['About 0.030', 'About 0.120', 'About 0.060', 'About 0.970'], answer: 0, why: 'The data fell on the "greater" side, so one tail is half of two.' },
        task: 'Test a **mean** with n = 9, x̄ = 62, s = 2.739 against μ₀ = 60, alternative **greater**.', goal: s => s.kind === 'mean' && s.n === 9 && Math.abs(s.xbar - 62) < 1e-9 && Math.abs(s.s - 2.739) < 0.001 && s.mu0 === 60 && s.alt === 'greater',
        done: 'p = 0.030 < 0.05. Legitimate only if "has it got slower?" was the question before the stopwatch came out.' },
      { id: 'one-ci-agree', title: 'Test and interval agree', predict: { q: 'A two-sided t test gives p just above 0.05. The 95% interval will …', options: ['Just contain μ₀', 'Just miss μ₀', 'Be centred on μ₀'], answer: 0, why: 'They are the same rule: p ≥ 0.05 exactly when μ₀ is inside the interval.' },
        task: 'Two-sided, 95%: change the numbers until **H₀ is rejected** and check that μ₀ falls **outside** the interval.', goal: s => s.alt === 'two-sided' && s.conf === 0.95 && s.p < 0.05 && (s.target < s.ci[0] || s.target > s.ci[1]),
        done: 'Always both, or neither. The interval also says how big the difference might be.' },
      { id: 'one-small', title: 'Too few to trust the curve', predict: { q: 'A defect rate claim of 2% checked with 100 parts. Is the normal curve safe?', options: ['No: n·p₀ = 2, below 10', 'Yes: 100 is plenty', 'Only for a two-sided test'], answer: 0, why: 'Only 2 defects expected: the count is far from bell-shaped.' },
        task: 'Test a **proportion** with a claimed p₀ and n so small that **the condition n·p₀ ≥ 10 fails**.', goal: s => s.kind === 'proportion' && s.warnings > 0,
        done: 'The warning appears. Here use the exact binomial test, `stats.binomtest`, shown in the live code.' },
    ],
    challenge: {
      prompt: 'Ten coating thicknesses (µm) are in `coat`. The spec is a mean of **50 µm**. Run a two-sided one-sample t test: store the t statistic in `t`, the p-value in `p`, and the 95% interval in `low` and `high`. Then test whether a pass rate of **171 of 180** beats a claimed **90%** (one-sided): store the z statistic in `z` and its p-value in `p_prop`.',
      starter: `import numpy as np
from scipy import stats

coat = np.array([51.2, 49.8, 52.1, 50.9, 51.5, 50.3, 52.4, 51.0, 49.9, 51.8])
t = p = None
low = high = None
z = p_prop = None`,
      solution: `import numpy as np
from scipy import stats

coat = np.array([51.2, 49.8, 52.1, 50.9, 51.5, 50.3, 52.4, 51.0, 49.9, 51.8])
r = stats.ttest_1samp(coat, popmean=50)
t, p = r.statistic, r.pvalue
low, high = r.confidence_interval(0.95)
p_hat = 171 / 180
z = (p_hat - 0.90) / np.sqrt(0.90 * 0.10 / 180)
p_prop = stats.norm.sf(z)`,
      checks: [
        { name: 't and p', expr: 'abs(t - stats.ttest_1samp(coat, 50).statistic) < 1e-9 and abs(p - stats.ttest_1samp(coat, 50).pvalue) < 1e-9', message: '`stats.ttest_1samp(coat, popmean=50)` gives both.' },
        { name: 'low and high', expr: 'abs(low - (coat.mean() - stats.t.ppf(0.975, 9) * stats.sem(coat))) < 1e-9 and abs(high - (coat.mean() + stats.t.ppf(0.975, 9) * stats.sem(coat))) < 1e-9', message: 'The 95% t interval: `result.confidence_interval(0.95)`, or x̄ ± t* × s/√n.' },
        { name: 'z', expr: 'abs(z - 2.236068) < 1e-5', message: 'p̂ = 0.95; the standard error uses p₀ = 0.90.' },
        { name: 'p_prop', expr: 'abs(p_prop - 0.012674) < 1e-5', message: 'One-sided "greater": the right tail, `stats.norm.sf(z)`.' },
      ],
      hints: ['`r = stats.ttest_1samp(coat, popmean=50)`; then `r.statistic`, `r.pvalue`.', '`r.confidence_interval(0.95)` returns the interval.', 'For the proportion, the standard error is √(p₀(1 − p₀)/n).'],
      transfer: 'Compare `p_prop` with `stats.binomtest(171, 180, 0.9, alternative="greater").pvalue`. Why are they close but not equal?',
    },
    quiz: [
      { q: 'Testing a mean with σ unknown and n = 12, you use …', options: ['A t test with 11 degrees of freedom', 'A z test', 'A t test with 12 degrees of freedom', 'A chi-square test'], answer: 0, why: 'σ is estimated by s, so t with df = n − 1.' },
      { q: 'In the one-proportion z test, the standard error uses …', options: ['The claimed p₀', 'The sample p̂', 'Always 0.5', 'The sample sd'], answer: 0, why: 'The test asks how surprising p̂ is if the claim is true.' },
    ],
  },
]
