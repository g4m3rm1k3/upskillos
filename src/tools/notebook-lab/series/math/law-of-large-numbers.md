# The law of large numbers

Flip a fair coin ten times and you might see seven heads; flip it ten thousand times and the fraction of heads will be very close to one half. The **law of large numbers** makes this precise: the average of many independent draws from the same distribution gets closer and closer to the expected value. It is the reason probability is useful at all. It lets an insurer predict its total claims, a casino count on its edge, a pollster estimate opinion from a sample, and a simulation estimate quantities that cannot be computed exactly.

[Probability by simulation](#/notebook-lab?lesson=math-probability-by-simulation) relied on the law to estimate probabilities from long runs. This lesson looks at the law itself. It proves the weak law from [Chebyshev's inequality](#/notebook-lab?lesson=math-variance) and uses the proof to choose sample sizes, watches running averages settle at the rate 1/√n, and shows the law failing for the Cauchy distribution and converging painfully slowly for heavy-tailed data. It then applies the law to pooling risk in insurance, and extends it from averages to whole distributions with the **empirical distribution function** and its guaranteed error band.

Prerequisites: [variance and standard deviation](#/notebook-lab?lesson=math-variance), [expectation](#/notebook-lab?lesson=math-expectation) and [joint distributions and covariance](#/notebook-lab?lesson=math-joint-distributions). Run the demos in order: the first one imports the libraries the rest use.

## 1. The weak law, proved by Chebyshev

Let X₁, …, Xₙ be independent with mean μ and variance σ², and let X̄ₙ be their average. By the variance rules, X̄ₙ has mean μ and variance σ²/n. Chebyshev's inequality then gives P(|X̄ₙ − μ| ≥ ε) ≤ σ²/(nε²), which goes to 0 as n grows, for any fixed tolerance ε. That is the **weak law of large numbers**: the probability of the average being off by more than ε vanishes.

The proof also gives a sample size. To be at least 1 − δ sure that the average is within ε of μ, n ≥ σ²/(δε²) is enough, whatever the distribution. To estimate a proportion within 0.01 with 95% certainty, using σ² ≤ ¼, Chebyshev asks for 50,000 samples. The bound is safe but generous; the [normal distribution](#/notebook-lab?lesson=math-the-normal-distribution) gives a much sharper answer, about 9,600, and the next lesson explains why that is justified.

::: math
\[ P(|\bar X_n - \mu| \ge \varepsilon) \le \frac{\sigma^2}{n \varepsilon^2} \xrightarrow{n \to \infty} 0, \qquad n \ge \frac{\sigma^2}{\delta \varepsilon^2} \text{ guarantees } P(|\bar X_n - \mu| < \varepsilon) \ge 1 - \delta \]
In code: for fair-coin averages with ε = 0.02, compare Chebyshev's bound with the actual probability of an error larger than ε (from the binomial distribution) for n from 100 to 10,000; then compute Chebyshev's and the normal sample size for estimating a proportion within 0.01 with 95% certainty.
:::

Predict before running: with 2,500 coin flips, what is the actual chance that the fraction of heads is off by 0.02 or more?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

eps = 0.02
print("     n   Chebyshev bound   actual P(|mean - 0.5| >= 0.02)")
for n in (100, 625, 2500, 10_000):
    bound = 0.25 / (n * eps ** 2)
    k_lo = math.floor(n * (0.5 - eps) + 1e-9)
    k_hi = math.ceil(n * (0.5 + eps) - 1e-9)
    actual = stats.binom.cdf(k_lo, n, 0.5) + stats.binom.sf(k_hi - 1, n, 0.5)
    print(f"{n:6d}   {min(bound, 1):10.4f}        {actual:.4f}")
eps2, delta = 0.01, 0.05
print(f"sample size for +/-0.01 with 95%: Chebyshev {0.25 / (delta * eps2 ** 2):,.0f}; normal {(stats.norm.isf(delta / 2) * 0.5 / eps2) ** 2:,.0f}")
```

```output
     n   Chebyshev bound   actual P(|mean - 0.5| >= 0.02)
   100       1.0000        0.7644
   625       1.0000        0.3371
  2500       0.2500        0.0477
 10000       0.0625        0.0001
sample size for +/-0.01 with 95%: Chebyshev 50,000; normal 9,604
```

Chebyshev's bound and the real probability both fall as n grows, but the bound is far above it. With 2,500 flips the bound allows a 25% chance of an error of 0.02 or more; the actual chance is about 5%. With 10,000 flips the bound says at most 6.25%, while the truth is about 0.01%. For a proportion within 0.01 with 95% certainty, Chebyshev's guarantee needs 50,000 samples, and the normal approximation about 9,600. The bound's value is that it holds for every distribution with a finite variance.

::: challenge A guaranteed sample size [easy]
Write `chebyshev_n(sigma, eps, delta)` returning the smallest whole number n for which Chebyshev's inequality guarantees P(|X̄ₙ − μ| ≥ ε) ≤ δ.
```python starter
def chebyshev_n(sigma, eps, delta):
    return math.ceil(sigma / (eps * delta))
```
```python solution
def chebyshev_n(sigma, eps, delta):
    return math.ceil(sigma ** 2 / (delta * eps ** 2) - 1e-9)
```
```python test
assert chebyshev_n(0.5, 0.01, 0.05) == 50_000, "A proportion within 0.01, 95%."
assert chebyshev_n(2.0, 0.5, 0.1) == 160, "sigma 2, eps 0.5, delta 0.1."
assert chebyshev_n(1.0, 0.3, 0.2) == 56, "Round up: 55.6 becomes 56."
"SUCCESS: You turned Chebyshev's inequality into a sample size."
```
Hint: Solve σ²/(nε²) ≤ δ for n and round up.
:::

## 2. Running averages settle at the rate 1/√n

The **strong law of large numbers** says more than the weak one: with probability 1, the running average of a single endless sequence converges to μ. Each individual path settles down, not just the probability of a large error at a fixed n. A gambler watching the running fraction of reds at a roulette table will see it wander early on, then lock onto 18/37.

How fast? The standard deviation of X̄ₙ is σ/√n, so the typical error shrinks like 1/√n: to halve the error, you need four times the data, and to gain one more decimal place, a hundred times. Plotting many running averages together shows them squeezed into a funnel of width about 2σ/√n around μ.

::: math
\[ P\Big(\lim_{n \to \infty} \bar X_n = \mu\Big) = 1, \qquad \operatorname{sd}(\bar X_n) = \frac\sigma{\sqrt n} \]
In code: simulate 200 sequences of 100,000 fair die rolls; track the running averages and measure, at n = 100, 10,000 and 100,000, the spread of the averages across sequences and the fraction inside the funnel 3.5 ± 2σ/√n.
:::

Predict before running: at n = 10,000 rolls, what is the typical size of the error in the running average of a die?

```python type
rng = np.random.default_rng(31)
rolls = rng.integers(1, 7, (200, 100_000))
running = np.cumsum(rolls, axis=1) / np.arange(1, 100_001)
sigma_die = math.sqrt(35 / 12)
for n in (100, 10_000, 100_000):
    avg = running[:, n - 1]
    inside = np.mean(np.abs(avg - 3.5) <= 2 * sigma_die / math.sqrt(n))
    print(f"n = {n:7,}: spread of averages {avg.std():.4f} (sigma/sqrt n = {sigma_die / math.sqrt(n):.4f}); inside 2-sd funnel {inside:.3f}; worst path off by {np.abs(avg - 3.5).max():.4f}")
```

```output
n =     100: spread of averages 0.1460 (sigma/sqrt n = 0.1708); inside 2-sd funnel 0.995; worst path off by 0.3600
n =  10,000: spread of averages 0.0153 (sigma/sqrt n = 0.0171); inside 2-sd funnel 0.980; worst path off by 0.0490
n = 100,000: spread of averages 0.0057 (sigma/sqrt n = 0.0054); inside 2-sd funnel 0.940; worst path off by 0.0140
```

At n = 100 the averages spread with standard deviation about 0.15; at 10,000 about 0.015; at 100,000 about 0.006, each close to σ/√n with σ ≈ 1.71 (with only 200 paths, the spread itself is estimated to within about 10%). Between 94% and 99.5% of the paths lie within the 2σ/√n funnel at each checkpoint, around the 95% a normal distribution predicts. A hundred times more rolls bought one more correct decimal place, as the square-root law says. Even the worst of the 200 paths is within about 0.015 of 3.5 after 100,000 rolls.

## 3. When the law fails: the Cauchy distribution

The law of large numbers needs the expected value to exist. The **Cauchy distribution**, with density 1/(π(1 + x²)), looks like a bell curve with fatter tails, but its tails are so heavy that ∫|x| f(x) dx is infinite: it has no mean. Its running average never settles. Worse, the average of n Cauchy variables has exactly the same Cauchy distribution as a single one: averaging does not help at all. A Cauchy variable arises naturally: shine a light from a lighthouse at a random angle and record where the beam hits a straight shore.

Between the well-behaved and the hopeless lie distributions with a mean but infinite variance, such as the **Pareto distribution** with tail exponent α between 1 and 2, used for city sizes, wealth and insurance losses from disasters. The law of large numbers still holds, but the average converges much more slowly than 1/√n, and it jumps whenever a rare enormous value arrives.

::: math
\[ f(x) = \frac1{\pi(1 + x^2)}: \ E|X| = \infty, \quad \bar X_n \sim \text{Cauchy for every } n; \qquad \text{Pareto } P(X > x) = x^{-\alpha}\ (x \ge 1),\ E[X] = \frac\alpha{\alpha - 1} \]
In code: compare running averages of normal, Pareto (α = 1.5, mean 3) and Cauchy samples up to n = 1,000,000; show that the median of |X̄ₙ| for Cauchy does not shrink as n grows, across 200 repetitions at each size.
:::

Predict before running: for the Cauchy, does the typical size of the average of 10,000 values come out smaller than that of the average of 10?

```python type
N = 1_000_000
samples = {"normal": rng.standard_normal(N), "Pareto a=1.5 (mean 3)": (1 - rng.random(N)) ** (-1 / 1.5), "Cauchy": rng.standard_cauchy(N)}
targets = {"normal": 0.0, "Pareto a=1.5 (mean 3)": 3.0, "Cauchy": None}
for name, x in samples.items():
    run = np.cumsum(x) / np.arange(1, N + 1)
    marks = " ".join(f"{run[n - 1]:9.4f}" for n in (100, 10_000, 1_000_000))
    print(f"{name:22s}: running mean at 1e2, 1e4, 1e6: {marks}" + (f"  (target {targets[name]})" if targets[name] is not None else "  (no mean)"))
for n in (10, 1_000, 10_000):
    med = np.median(np.abs(rng.standard_cauchy((200, n)).mean(axis=1)))
    print(f"Cauchy: median |average of {n:6,}| over 200 repeats = {med:.3f}")
```

```output
normal                : running mean at 1e2, 1e4, 1e6:    0.1867   -0.0054   -0.0021  (target 0.0)
Pareto a=1.5 (mean 3) : running mean at 1e2, 1e4, 1e6:    2.8948    2.8780    2.9724  (target 3.0)
Cauchy                : running mean at 1e2, 1e4, 1e6:  -12.5502   -0.2912   -2.6579  (no mean)
Cauchy: median |average of     10| over 200 repeats = 1.026
Cauchy: median |average of  1,000| over 200 repeats = 0.749
Cauchy: median |average of 10,000| over 200 repeats = 1.238
```

The normal running mean is within about 0.002 of 0 after a million values. The Pareto mean creeps towards 3 but is still visibly off after a million values, and on another run it might overshoot after one huge draw. The Cauchy running mean never settles; at each checkpoint it is wherever the latest extreme value pushed it. The typical size of a Cauchy average stays near 1, the same for 10 values as for 10,000: averaging gains nothing. Before trusting an average, it is worth asking whether the tails are heavy enough to break the law.

## 4. Pooling risk: why insurance works

A single house has a 1-in-200 chance of burning down in a year, with a loss of £200,000. For the owner, the outcome is wildly uncertain: probably nothing, possibly ruin. For an insurer with n such houses, the law of large numbers says the average claim per house settles at the expected loss, £1,000, and the uncertainty per house shrinks like 1/√n. The insurer can charge a little above £1,000 and be almost sure of covering claims, which is why insurance is possible at all.

Pooling works only for independent risks. Floods, earthquakes and pandemics hit many policies at once, the [common-cause](#/notebook-lab?lesson=math-independence) problem, and then averaging over more policies does not remove the risk. The demo compares an insurer with independent house fires to one whose policies share a common disaster.

::: math
\[ \text{per-policy sd} = \frac{\sigma}{\sqrt n}, \qquad P(\text{claims} > \text{premiums}) = P\Big(\bar X_n > \mu + \text{loading}\Big) \]
In code: simulate 20,000 years for insurers with 100, 10,000 and 1,000,000 independent policies charging £1,100 (a 10% loading), and find the chance that claims exceed premiums; then add a 1% yearly chance of a disaster that raises every house's fire probability tenfold.
:::

Predict before running: with 10,000 independent policies and a 10% loading, how often do claims exceed premiums?

```python type
p_fire, loss, premium = 1 / 200, 200_000, 1_100
years = 20_000
for n in (100, 10_000, 1_000_000):
    fires = rng.binomial(n, p_fire, years)
    per_policy = fires * loss / n
    print(f"independent, n = {n:9,}: sd of claims per policy £{per_policy.std():7.1f}; P(claims > premiums) {np.mean(per_policy > premium):.4f}")
disaster = rng.random(years) < 0.01
p_year = np.where(disaster, 10 * p_fire, p_fire * (1 - 0.01 * 10) / 0.99)
for n in (10_000, 1_000_000):
    fires = rng.binomial(n, p_year)
    per_policy = fires * loss / n
    print(f"with disasters, n = {n:9,}: mean claims per policy £{per_policy.mean():7.1f}; P(claims > premiums) {np.mean(per_policy > premium):.4f}")
```

```output
independent, n =       100: sd of claims per policy £ 1419.2; P(claims > premiums) 0.3896
independent, n =    10,000: sd of claims per policy £  141.1; P(claims > premiums) 0.2119
independent, n = 1,000,000: sd of claims per policy £   14.2; P(claims > premiums) 0.0000
with disasters, n =    10,000: mean claims per policy £ 1006.3; P(claims > premiums) 0.0801
with disasters, n = 1,000,000: mean claims per policy £ 1007.0; P(claims > premiums) 0.0107
```

With 100 policies the claims per policy have a standard deviation of about £1,400, and in about 39% of years claims exceed premiums. With 10,000 policies the standard deviation falls to about £140 and the chance to about 21%: the £100 loading is less than one standard deviation, so it is still not enough. With a million policies the standard deviation is about £14, and in 20,000 simulated years claims never exceeded premiums. Add a 1% chance of a common disaster, keeping the same average loss, and the million-policy insurer now loses in about 1% of years, the disaster years: in those years every policy is hit at once, and no amount of pooling helps. Insurers buy reinsurance for exactly this risk.

## 5. Learning a whole distribution: the empirical cdf

The law of large numbers applies to any average, including the average of indicator variables, which is a proportion. The **empirical cdf** F̂ₙ(x) is the fraction of the sample that is ≤ x; for each x it is an average of indicators, so it converges to the true F(x). The **Glivenko–Cantelli theorem** says more: the convergence is uniform, the largest gap over all x shrinks to zero. The **Dvoretzky–Kiefer–Wolfowitz (DKW) inequality** gives a guarantee with no assumptions on the distribution: P(sup_x |F̂ₙ(x) − F(x)| > ε) ≤ 2e^(−2nε²).

Solving for ε gives a confidence band around the empirical cdf that contains the whole true cdf with probability at least 1 − α: ε = √(ln(2/α)/(2n)). With 1,000 observations, the band is ±0.043 everywhere, for any distribution at all. This is the basis of the Kolmogorov–Smirnov test, and of bootstrap methods, which treat the empirical distribution as a stand-in for the true one.

::: math
\[ \hat F_n(x) = \frac1n \#\{i : x_i \le x\}, \qquad P\Big(\sup_x |\hat F_n(x) - F(x)| > \varepsilon\Big) \le 2 e^{-2n\varepsilon^2}, \qquad \varepsilon_\alpha = \sqrt{\frac{\ln(2/\alpha)}{2n}} \]
In code: draw samples of size 100, 1,000 and 10,000 from a lognormal distribution; compute the largest gap between the empirical and true cdfs, and the DKW 95% band half-width; check over 2,000 repetitions how often the band contains the whole true cdf at n = 1,000.
:::

Predict before running: the DKW band is guaranteed to contain the true cdf at least 95% of the time. In practice, how often does it?

```python type
dist = stats.lognorm(0.8)
def max_gap(x):
    x = np.sort(x)
    n = len(x)
    F = dist.cdf(x)
    return max(np.max(np.arange(1, n + 1) / n - F), np.max(F - np.arange(0, n) / n))
def dkw_eps(n, alpha=0.05):
    return math.sqrt(math.log(2 / alpha) / (2 * n))
for n in (100, 1_000, 10_000):
    print(f"n = {n:6,}: largest gap {max_gap(dist.rvs(n, random_state=rng)):.4f}; DKW 95% half-width {dkw_eps(n):.4f}")
gaps = np.array([max_gap(dist.rvs(1000, random_state=rng)) for _ in range(2000)])
print(f"n = 1000: band contains the whole cdf in {np.mean(gaps <= dkw_eps(1000)):.3f} of 2000 repeats")
```

```output
n =    100: largest gap 0.0974; DKW 95% half-width 0.1358
n =  1,000: largest gap 0.0331; DKW 95% half-width 0.0429
n = 10,000: largest gap 0.0084; DKW 95% half-width 0.0136
n = 1000: band contains the whole cdf in 0.954 of 2000 repeats
```

The largest gap between the empirical and true cdfs shrinks from about 0.10 at n = 100 to about 0.03 at 1,000 and 0.008 at 10,000, roughly like 1/√n, and each is inside its DKW half-width (0.136, 0.043 and 0.014). Over 2,000 repetitions at n = 1,000 the band contained the entire true cdf about 95.4% of the time, just above the guaranteed 95%. A thousand observations pin down every quantile of an unknown distribution to within about four percentage points.

::: challenge The DKW band [medium]
Write `dkw_n(eps, alpha)` returning the smallest sample size n for which the DKW inequality guarantees that the empirical cdf is everywhere within eps of the true cdf with probability at least 1 − alpha. Then write `ecdf(sample, x)` returning the fraction of the sample that is ≤ x.
```python starter
def dkw_n(eps, alpha):
    return math.ceil(1 / (alpha * eps ** 2))
def ecdf(sample, x):
    return sum(1 for s in sample if s < x) / len(sample)
```
```python solution
def dkw_n(eps, alpha):
    return math.ceil(math.log(2 / alpha) / (2 * eps ** 2) - 1e-9)
def ecdf(sample, x):
    return sum(1 for s in sample if s <= x) / len(sample)
```
```python test
assert dkw_n(0.05, 0.05) == 738, "Within 0.05 with 95% certainty."
assert dkw_n(0.01, 0.01) == 26492, "Within 0.01 with 99% certainty."
assert abs(dkw_eps(dkw_n(0.02, 0.05), 0.05) - 0.02) < 1e-4, "Consistent with the band half-width."
assert ecdf([1, 2, 2, 3], 2) == 0.75 and ecdf([1, 2, 2, 3], 0.5) == 0.0, "The empirical cdf counts values <= x."
"SUCCESS: You sized a sample for a whole distribution."
```
Hint: Solve 2e^(−2nε²) ≤ α for n and round up. The empirical cdf counts values less than or equal to x.
:::

## Reference: the law of large numbers

- Weak law: P(|X̄ₙ − μ| ≥ ε) ≤ σ²/(nε²) → 0 (Chebyshev); sample size n ≥ σ²/(δε²), safe but generous.
- Strong law: running averages converge on almost every path; error shrinks like σ/√n.
- Needs a finite mean: Cauchy averages never settle; infinite variance (Pareto α < 2) converges slowly.
- Pooling independent risks shrinks per-policy uncertainty; common causes set a floor.
- Empirical cdf converges uniformly (Glivenko–Cantelli); DKW band ε = √(ln(2/α)/(2n)) for any distribution.

As a transfer task, a website's average session length is estimated from a sample. Session lengths have a long right tail: assume a Pareto distribution with α = 2.5 and minimum 1 minute. Find the true mean and variance, the Chebyshev sample size to estimate the mean within 0.05 minutes with 95% certainty, and then simulate to see how often samples of that size actually achieve it. Repeat with α = 1.8 and explain what changes. The next lesson explains why averages are approximately normal: the central limit theorem.
