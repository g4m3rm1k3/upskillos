# Discrete distributions

A **discrete random variable** takes values you can list: the number of defects in a batch, the number of customers in an hour, the number of attempts before a success. Its **distribution** is the list of values with their probabilities, the **probability mass function** (pmf). Most counts met in practice follow one of a handful of named distributions, each the answer to a particular counting question: how many successes in n tries (binomial), how long until the first success (geometric), how many rare events in a fixed time (Poisson). Knowing which question you are asking tells you which distribution to use, and knowing what each assumes tells you when it will fail.

[Random variables](#/notebook-lab?lesson=math-random-variables) introduced the binomial distribution with its mean and variance. This lesson treats distributions as objects to compute with. It turns any table of probabilities into random samples using the cumulative distribution, derives the geometric distribution and its strange memoryless property, obtains the Poisson distribution as the limit of the binomial for rare events and fits it to a famous 19th-century data set, and shows what happens when real counts are more variable than the Poisson allows, using the negative binomial distribution.

Prerequisites: [random variables](#/notebook-lab?lesson=math-random-variables) and [counting and probability](#/notebook-lab?lesson=math-counting-and-probability). Run the demos in order: the first one imports the libraries the rest use.

## 1. A distribution is a table, and sampling inverts it

A pmf p(x) = P(X = x) is any list of non-negative numbers that sum to 1. The **cumulative distribution function** (cdf) F(x) = P(X ≤ x) adds them up: it is a staircase rising from 0 to 1, with a step of height p(x) at each value x. The cdf gives a universal way to simulate any discrete distribution, called **inverse transform sampling**: draw a uniform number U between 0 and 1 and return the first value x where F(x) ≥ U. The chance of landing on x is the width of its step, p(x), exactly as required.

This is how computers simulate everything from loaded dice to word choices in a language model. With the cdf stored as an array, finding the step is a binary search, which `np.searchsorted` does for millions of draws at once.

::: math
\[ F(x) = P(X \le x) = \sum_{t \le x} p(t), \qquad X = \min\{x : F(x) \ge U\},\ U \sim \text{Uniform}(0, 1) \implies P(X = x) = p(x) \]
In code: define a loaded die, build its cdf, draw 600,000 values by inverse transform sampling with `np.searchsorted`, and compare the observed frequencies with the pmf.
:::

Predict before running: for this loaded die, with P(6) = 0.25, roughly how many sixes will appear in 600,000 rolls?

```python type
import math
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

values = np.array([1, 2, 3, 4, 5, 6])
pmf = np.array([0.10, 0.15, 0.15, 0.15, 0.20, 0.25])
cdf = np.cumsum(pmf)
print("cdf:", np.round(cdf, 2))
rng = np.random.default_rng(7)
U = rng.random(600_000)
draws = values[np.searchsorted(cdf, U)]
freq = np.bincount(draws, minlength=7)[1:] / len(draws)
for v, p, f in zip(values, pmf, freq):
    print(f"face {v}: pmf {p:.2f}, observed {f:.4f}")
print(f"sixes: {np.sum(draws == 6):,}")
```

```output
cdf: [0.1  0.25 0.4  0.55 0.75 1.  ]
face 1: pmf 0.10, observed 0.0998
face 2: pmf 0.15, observed 0.1503
face 3: pmf 0.15, observed 0.1500
face 4: pmf 0.15, observed 0.1497
face 5: pmf 0.20, observed 0.2004
face 6: pmf 0.25, observed 0.2499
sixes: 149,919
```

The cdf climbs 0.10, 0.25, 0.40, 0.55, 0.75, 1.00, and each observed frequency is within about 0.001 of its pmf value. About 150,000 of the 600,000 rolls are sixes, a quarter, as the pmf says. A U between 0.75 and 1 lands on the last step of the staircase, which has width 0.25. The same three lines simulate any discrete distribution, however irregular.

::: challenge Inverse transform sampling [easy]
Write `sample_discrete(values, probs, u)` returning the value chosen by inverse transform sampling for a single uniform number u in (0, 1): the first value whose cumulative probability is at least u.
```python starter
def sample_discrete(values, probs, u):
    return values[int(u * len(values))]
```
```python solution
def sample_discrete(values, probs, u):
    total = 0.0
    for v, p in zip(values, probs):
        total += p
        if total >= u:
            return v
    return values[-1]
```
```python test
assert sample_discrete([1, 2, 3, 4, 5, 6], list(pmf), 0.05) == 1, "u = 0.05 lands on the first step."
assert sample_discrete([1, 2, 3, 4, 5, 6], list(pmf), 0.30) == 3, "u = 0.30 lies between 0.25 and 0.40."
assert sample_discrete([1, 2, 3, 4, 5, 6], list(pmf), 0.76) == 6, "u = 0.76 is past 0.75."
assert sample_discrete(["a", "b"], [0.9, 0.1], 0.5) == "a", "Uneven two-value distribution."
"SUCCESS: You inverted a cumulative distribution."
```
Hint: Keep a running total of the probabilities and return the first value at which the total reaches u.
:::

## 2. The geometric distribution and memorylessness

Repeat independent trials, each succeeding with probability p, and count the trials up to and including the first success. The first success happens on trial k when the first k − 1 fail and the k-th succeeds: P(X = k) = (1 − p)^(k−1)·p, the **geometric distribution**. Its tail is simpler still: P(X > k) = (1 − p)^k, since that means the first k trials all failed. The mean is 1/p: with a 1-in-6 chance per roll, you wait 6 rolls on average for a six.

The geometric distribution is **memoryless**: P(X > m + n | X > m) = P(X > n). Having already waited m trials without success does not shorten the wait ahead; a player who has missed 20 times is no closer to success. This is the gambler's fallacy seen as a distribution. It is the only discrete distribution with this property, and it describes waiting for anything driven by independent tries: a working password guess, a sale from a list of calls, a server request that times out.

::: math
\[ P(X = k) = (1 - p)^{k-1} p, \quad P(X > k) = (1 - p)^k, \quad P(X > m + n \mid X > m) = \frac{(1-p)^{m+n}}{(1-p)^m} = P(X > n) \]
In code: simulate 200,000 waits for a six, compare the frequencies with the geometric pmf, check the mean against 1/p, and compare the remaining wait of those who have already waited 10 rolls with the wait from scratch.
:::

Predict before running: among players who have rolled 10 times without a six, what is the average number of further rolls until a six?

```python type
p = 1 / 6
waits = rng.geometric(p, 200_000)
for k in (1, 2, 3, 6, 10, 20):
    print(f"P(X = {k:2d}): formula {(1 - p) ** (k - 1) * p:.4f}, simulated {np.mean(waits == k):.4f}")
print(f"mean wait: simulated {waits.mean():.3f}, formula 1/p = {1 / p:.3f}")
long = waits[waits > 10] - 10
print(f"players still waiting after 10 rolls: {len(long):,}; mean further wait {long.mean():.3f}")
print(f"P(further wait > 5): {np.mean(long > 5):.4f}; from scratch P(X > 5) = {(1 - p) ** 5:.4f}")
```

```output
P(X =  1): formula 0.1667, simulated 0.1667
P(X =  2): formula 0.1389, simulated 0.1387
P(X =  3): formula 0.1157, simulated 0.1159
P(X =  6): formula 0.0670, simulated 0.0673
P(X = 10): formula 0.0323, simulated 0.0326
P(X = 20): formula 0.0052, simulated 0.0052
mean wait: simulated 6.004, formula 1/p = 6.000
players still waiting after 10 rolls: 32,285; mean further wait 5.995
P(further wait > 5): 0.4030; from scratch P(X > 5) = 0.4019
```

The simulated frequencies match the geometric pmf, falling by a factor of 5/6 at each step, and the mean wait is 6 rolls, as 1/p predicts. About 16% of players have not rolled a six after 10 rolls, and their average further wait is again about 6 rolls, the same as for someone just starting. The chance of waiting more than 5 further rolls is about 0.40 in both groups. The dice have no memory.

## 3. The Poisson distribution: counting rare events

Many counts come from a large number of opportunities, each with a tiny chance: typing errors on a page, calls to a help desk in a minute, radioactive decays in a second. If there are n opportunities each with probability p, the count is binomial, but n is huge, p is tiny, and only their product λ = np, the expected count, matters. As n → ∞ with np = λ fixed, the binomial probabilities converge to the **Poisson distribution**, P(X = k) = e^(−λ) λ^k/k!. Its mean and its variance are both λ.

The most famous early test of the Poisson distribution is Ladislaus Bortkiewicz's 1898 count of soldiers in the Prussian cavalry killed by horse kicks: 10 army corps over 20 years, 200 corps-years in all. In 109 corps-years there were no deaths, in 65 one death, in 22 two, in 3 three and in 1 four. The mean is 0.61 deaths per corps-year, and a Poisson distribution with λ = 0.61 predicts the counts remarkably well.

::: math
\[ \binom nk \Big(\frac\lambda n\Big)^k \Big(1 - \frac\lambda n\Big)^{n-k} \xrightarrow{n \to \infty} \frac{e^{-\lambda} \lambda^k}{k!}, \qquad E[X] = \operatorname{Var}(X) = \lambda \]
In code: show binomial(n, 2/n) probabilities approaching the Poisson(2) probabilities as n grows; then fit the horse-kick data with λ equal to the sample mean and compare observed and expected counts.
:::

Predict before running: how many of the 200 corps-years does the Poisson distribution predict will have exactly two deaths?

```python type
lam = 2
for n in (5, 20, 100, 10_000):
    b = stats.binom.pmf(np.arange(6), n, lam / n)
    print(f"binomial n={n:6d}: " + " ".join(f"{x:.4f}" for x in b))
print(f"Poisson lambda=2:   " + " ".join(f"{x:.4f}" for x in stats.poisson.pmf(np.arange(6), lam)))
deaths = np.array([0, 1, 2, 3, 4])
observed = np.array([109, 65, 22, 3, 1])
lam_hat = (deaths * observed).sum() / observed.sum()
var_hat = ((deaths - lam_hat) ** 2 * observed).sum() / (observed.sum() - 1)
expected = observed.sum() * stats.poisson.pmf(deaths, lam_hat)
print(f"horse kicks: mean {lam_hat:.3f}, variance {var_hat:.3f}")
for d, o, e in zip(deaths, observed, expected):
    print(f"  {d} deaths: observed {o:3d}, Poisson expects {e:6.1f}")
```

```output
binomial n=     5: 0.0778 0.2592 0.3456 0.2304 0.0768 0.0102
binomial n=    20: 0.1216 0.2702 0.2852 0.1901 0.0898 0.0319
binomial n=   100: 0.1326 0.2707 0.2734 0.1823 0.0902 0.0353
binomial n= 10000: 0.1353 0.2707 0.2707 0.1805 0.0902 0.0361
Poisson lambda=2:   0.1353 0.2707 0.2707 0.1804 0.0902 0.0361
horse kicks: mean 0.610, variance 0.611
  0 deaths: observed 109, Poisson expects  108.7
  1 deaths: observed  65, Poisson expects   66.3
  2 deaths: observed  22, Poisson expects   20.2
  3 deaths: observed   3, Poisson expects    4.1
  4 deaths: observed   1, Poisson expects    0.6
```

With n = 5 the binomial is noticeably different from Poisson(2), but by n = 100 they agree to about two decimal places, and by n = 10,000 to four. For the horse kicks, the sample mean is 0.61 and the sample variance 0.61, as a Poisson count requires. The predicted counts are 108.7, 66.3, 20.2, 4.1 and 0.6, against observed 109, 65, 22, 3 and 1: the Poisson predicts about 20 corps-years with two deaths, and 22 occurred. Deaths from horse kicks behaved like independent rare events.

::: challenge The Poisson probabilities [medium]
Write `poisson_pmf(k, lam)` returning e^(−λ) λ^k/k!, computed without overflow for large k by using logarithms (`math.lgamma(k + 1)` is log k!). Then write `p_at_least(k, lam)` returning P(X ≥ k).
```python starter
def poisson_pmf(k, lam):
    return lam ** k / math.factorial(k)
def p_at_least(k, lam):
    return 1 - poisson_pmf(k, lam)
```
```python solution
def poisson_pmf(k, lam):
    return math.exp(-lam + k * math.log(lam) - math.lgamma(k + 1))
def p_at_least(k, lam):
    return 1 - sum(poisson_pmf(j, lam) for j in range(k))
```
```python test
assert abs(poisson_pmf(2, 0.61) - stats.poisson.pmf(2, 0.61)) < 1e-12, "Horse kicks, two deaths."
assert abs(poisson_pmf(500, 480) - stats.poisson.pmf(500, 480)) < 1e-12, "Large k without overflow."
assert abs(p_at_least(4, 0.61) - stats.poisson.sf(3, 0.61)) < 1e-12, "Four or more deaths."
assert abs(p_at_least(0, 3.0) - 1) < 1e-12, "P(X >= 0) is 1."
"SUCCESS: You computed Poisson probabilities stably."
```
Hint: The logarithm of the pmf is −λ + k log λ − log k!; exponentiate at the end. P(X ≥ k) is 1 minus the sum of the pmf for 0 to k − 1.
:::

## 4. Is it Poisson? Variance tells

The Poisson's defining feature, variance equal to mean, is also a test. Count data with variance well above the mean, called **overdispersed**, are not Poisson, usually because the rate itself varies: some drivers are riskier than others, some pages of a book were typed by a tired typist, some days are busier. Count data with variance below the mean, underdispersed, suggest the events repel each other, like trees in a forest competing for light.

The ratio variance/mean is the **index of dispersion**. For a Poisson count it is close to 1, and for n observations, (n − 1) × index follows approximately a chi-square distribution with n − 1 degrees of freedom, giving a test. The demo compares three kinds of counts: true Poisson counts, counts from a mixture where each unit has its own rate, and counts of evenly spaced events.

::: math
\[ D = \frac{s^2}{\bar x}, \qquad (n - 1) D \approx \chi^2_{n-1} \text{ for Poisson data} \]
In code: draw 500 counts from Poisson(4), 500 from a mixture where each unit's rate is drawn from a gamma distribution with mean 4, and 500 from a binomial(8, ½) (mean 4, less variable); compute the index of dispersion and the chi-square p-value for each.
:::

Predict before running: which of the three samples will show an index of dispersion above 1?

```python type
n_units = 500
samples = {"Poisson(4)": rng.poisson(4, n_units),
           "gamma-Poisson mixture": rng.poisson(rng.gamma(shape=2, scale=2, size=n_units)),
           "binomial(8, 1/2)": rng.binomial(8, 0.5, n_units)}
for name, x in samples.items():
    D = x.var(ddof=1) / x.mean()
    stat = (n_units - 1) * D
    p_two = 2 * min(stats.chi2.cdf(stat, n_units - 1), stats.chi2.sf(stat, n_units - 1))
    print(f"{name:22s}: mean {x.mean():.2f}, variance {x.var(ddof=1):.2f}, dispersion {D:.2f}, p-value {p_two:.3g}")
```

```output
Poisson(4)            : mean 3.99, variance 4.14, dispersion 1.04, p-value 0.559
gamma-Poisson mixture : mean 4.17, variance 11.97, dispersion 2.87, p-value 1.24e-90
binomial(8, 1/2)      : mean 4.03, variance 1.94, dispersion 0.48, p-value 6.47e-25
```

All three samples have mean close to 4. The Poisson sample has dispersion close to 1 and a large p-value: nothing unusual. The mixture, where units differ in their underlying rate, has variance about three times its mean and a p-value around 10⁻⁹⁰: clearly not Poisson. The binomial, with its fixed number of chances, has dispersion about ½, also clearly not Poisson but in the other direction. Fitting a Poisson to the mixture would badly underestimate how often large counts occur.

## 5. The negative binomial: when rates vary

If each unit has its own Poisson rate, and the rates follow a gamma distribution, the counts follow a **negative binomial distribution**. It has a mean μ and a shape parameter r, with variance μ + μ²/r: as r grows the extra variance disappears and it becomes Poisson. It is the standard model for overdispersed counts: insurance claims per policyholder, accidents per driver, parasites per fish, sales per store, reads per gene in sequencing data. (It also counts the failures before the r-th success in Bernoulli trials, which is where its name comes from.)

The practical consequence is in the tail. An insurer modelling claims per policy with a Poisson of mean 0.2 would predict very few policies with three or more claims; a negative binomial with the same mean but overdispersion predicts many more. Here we estimate r from a sample by matching the variance (the **method of moments**) and compare the fitted tails.

::: math
\[ \operatorname{Var}(X) = \mu + \frac{\mu^2}{r} \;\Rightarrow\; \hat r = \frac{\bar x^2}{s^2 - \bar x} \]
In code: simulate claims for 50,000 policyholders whose individual rates come from a gamma distribution with mean 0.2 and shape 0.5; fit a Poisson and a negative binomial by matching moments, and compare the observed and predicted numbers of policies with 0, 1, 2, 3 and 4 or more claims.
:::

Predict before running: the Poisson fit and the negative binomial fit have the same mean. Which predicts more policies with four or more claims, and by roughly what factor?

```python type
n_pol = 50_000
rates = rng.gamma(shape=0.5, scale=0.4, size=n_pol)
claims = rng.poisson(rates)
m, v = claims.mean(), claims.var(ddof=1)
r_hat = m ** 2 / (v - m)
p_nb = r_hat / (r_hat + m)
print(f"claims: mean {m:.4f}, variance {v:.4f}; estimated shape r = {r_hat:.3f} (true 0.5)")
print(" claims   observed   Poisson   negative binomial")
for k in range(4):
    print(f"   {k}      {np.sum(claims == k):7,}   {n_pol * stats.poisson.pmf(k, m):9.1f}   {n_pol * stats.nbinom.pmf(k, r_hat, p_nb):9.1f}")
print(f"  4+      {np.sum(claims >= 4):7,}   {n_pol * stats.poisson.sf(3, m):9.1f}   {n_pol * stats.nbinom.sf(3, r_hat, p_nb):9.1f}")
```

```output
claims: mean 0.1987, variance 0.2782; estimated shape r = 0.496 (true 0.5)
 claims   observed   Poisson   negative binomial
   0       42,292     40991.4     42306.4
   1        6,026      8143.4      6001.6
   2        1,285       808.9      1283.7
   3          292        53.6       305.4
  4+          105         2.8       102.9
```

The claims have mean about 0.2 but variance about 0.28, and matching moments recovers a shape near the true 0.5. The Poisson fit predicts too few policies with no claims, too many with exactly one, and far too few with three or more. For four or more claims it predicts fewer than 3 policies, while 105 occur, and the negative binomial predicts 103. An insurer pricing by the Poisson would badly undercharge its riskiest customers. The heavier tail comes entirely from the variation in individual rates.

## Reference: discrete distributions

- pmf p(x), cdf F(x) = Σ_{t ≤ x} p(t); inverse transform sampling: X = first x with F(x) ≥ U (np.searchsorted).
- Geometric: P(X = k) = (1 − p)^(k−1)p, P(X > k) = (1 − p)^k, mean 1/p; memoryless.
- Poisson: binomial limit with np = λ; P(k) = e^(−λ)λ^k/k!; mean = variance = λ; compute through logarithms.
- Index of dispersion s²/x̄: about 1 for Poisson, above 1 when rates vary, below 1 for regular events.
- Negative binomial (gamma-mixed Poisson): variance μ + μ²/r; method-of-moments r̂ = x̄²/(s² − x̄); heavier tail.

As a transfer task, a website receives on average 3 sign-ups per hour. Find the probability of no sign-ups in an hour and of 8 or more, assuming a Poisson count. Then suppose the hourly rate actually varies through the day, so that the counts have variance 6, and repeat both calculations with a negative binomial of the same mean, explaining which hours an alert set at "8 or more" would flag. The next lesson studies the most important summary of a distribution: expectation.
