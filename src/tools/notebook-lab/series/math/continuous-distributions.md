# Continuous distributions and densities

A person's height, the time until a light bulb fails and the error in a measurement do not take a list of separate values: they can be anything in a range. For such **continuous** random variables the probability of any exact value, a height of precisely 1.7500000… m, is zero, and probabilities belong to intervals instead. They are described by a **probability density function** f(x): the probability that X lands between a and b is the area under f from a to b. Densities are to continuous variables what the pmf is to discrete ones, but with sums replaced by integrals, and with some surprises, such as densities larger than 1.

[Random variables](#/notebook-lab?lesson=math-random-variables) met the normal curve as an approximation to the binomial. This lesson builds the general machinery. It shows what a density is by watching histograms converge to it, uses the cumulative distribution and its inverse to compute quantiles and to simulate, and finds the density of a transformed variable. It uses that to settle **Bertrand's paradox**, where three reasonable meanings of "a random chord" give three different answers, compares the mean and median of a skewed distribution of incomes, and estimates a density from data with **kernel density estimation**.

Prerequisites: [variance and standard deviation](#/notebook-lab?lesson=math-variance), [expectation](#/notebook-lab?lesson=math-expectation) and integration. Run the demos in order: the first one imports the libraries the rest use.

## 1. Density: probability per unit length

A density f(x) ≥ 0 with total area 1 defines probabilities by P(a ≤ X ≤ b) = ∫ₐᵇ f(x) dx. The value f(x) is not a probability: it is probability per unit length, so P(x ≤ X ≤ x + Δx) ≈ f(x)Δx for small Δx. That is why a density can exceed 1: a variable uniform on [0, 0.1] has density 10 there, and 10 × 0.1 = 1. It is also why P(X = x) = 0 for every single x: an interval of zero width has zero area.

A histogram of many samples, scaled so that bar heights are counts divided by (number of samples × bar width), approximates the density. As the sample grows and the bars narrow, the histogram converges to f. The demo checks this for the density f(x) = 3x² on [0, 1], and computes a probability by integrating.

::: math
\[ P(a \le X \le b) = \int_a^b f(x)\,dx, \qquad \int_{-\infty}^\infty f(x)\,dx = 1, \qquad f(x) \approx \frac{P(x \le X \le x + \Delta x)}{\Delta x} \]
In code: sample from f(x) = 3x² on [0, 1] (as the largest of three uniform numbers), compare scaled histograms with the density at increasing sample sizes, and compute P(0.5 ≤ X ≤ 0.8) by integrating and by counting.
:::

Predict before running: what is P(0.5 ≤ X ≤ 0.8) for the density 3x² on [0, 1]?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats, integrate

rng = np.random.default_rng(17)
f = lambda x: 3 * x ** 2
for n in (100, 10_000, 1_000_000):
    x = rng.random((n, 3)).max(axis=1)
    counts, edges = np.histogram(x, bins=20, range=(0, 1))
    heights = counts / (n * 0.05)
    mids = (edges[:-1] + edges[1:]) / 2
    print(f"n = {n:9,}: largest gap between histogram and density {np.max(np.abs(heights - f(mids))):.3f}")
exact, _ = integrate.quad(f, 0.5, 0.8)
print(f"P(0.5 <= X <= 0.8): integral {exact:.4f} (= 0.8^3 - 0.5^3 = {0.8 ** 3 - 0.5 ** 3:.4f}); counted {np.mean((x >= 0.5) & (x <= 0.8)):.4f}")
print(f"density at 0.9 is {f(0.9):.2f} > 1; P(X = 0.9 exactly) in the sample: {np.mean(x == 0.9)}")
```

```output
n =       100: largest gap between histogram and density 0.828
n =    10,000: largest gap between histogram and density 0.123
n = 1,000,000: largest gap between histogram and density 0.009
P(0.5 <= X <= 0.8): integral 0.3870 (= 0.8^3 - 0.5^3 = 0.3870); counted 0.3870
density at 0.9 is 2.43 > 1; P(X = 0.9 exactly) in the sample: 0.0
```

With 100 samples the histogram is ragged, with some bars off by more than 0.8 from the density. With 10,000 samples the largest error is about 0.12, and with a million about 0.01: the random error in each bar shrinks like 1/√n. The probability of landing between 0.5 and 0.8 is 0.8³ − 0.5³ = 0.387, and the sample agrees. Near x = 1 the density is close to 3, larger than 1, and not one of a million samples equals 0.9 exactly.

::: challenge Normalising a density [easy]
A density has the form f(x) = c·x·(2 − x) on [0, 2] and zero elsewhere. Write `normalising_constant()` returning c, and `prob_between(a, b)` returning P(a ≤ X ≤ b) for 0 ≤ a ≤ b ≤ 2, using the antiderivative of x(2 − x), which is x² − x³/3.
```python starter
def normalising_constant():
    return 1.0
def prob_between(a, b):
    return b - a
```
```python solution
def normalising_constant():
    return 1 / (2 ** 2 - 2 ** 3 / 3)
def prob_between(a, b):
    F = lambda x: x ** 2 - x ** 3 / 3
    return normalising_constant() * (F(b) - F(a))
```
```python test
assert abs(normalising_constant() - 0.75) < 1e-12, "The area of x(2 - x) on [0, 2] is 4/3, so c = 3/4."
assert abs(prob_between(0, 2) - 1) < 1e-12, "Total probability 1."
assert abs(prob_between(0, 1) - 0.5) < 1e-12, "The density is symmetric about 1."
assert abs(prob_between(0.5, 1.5) - integrate.quad(lambda x: 0.75 * x * (2 - x), 0.5, 1.5)[0]) < 1e-12, "Matches numerical integration."
"SUCCESS: You normalised a density and integrated it."
```
Hint: c is 1 divided by the total area, which is the antiderivative evaluated at 2 minus at 0. The probability is c times the difference of antiderivatives.
:::

## 2. The cdf, quantiles and inverse transform sampling

The cumulative distribution function F(x) = P(X ≤ x) = ∫₋∞ˣ f(t) dt rises continuously from 0 to 1, and the density is its derivative, f = F′. Its inverse, the **quantile function** F⁻¹(u), answers "below what value does a fraction u of the probability lie?": F⁻¹(0.5) is the median and F⁻¹(0.95) the 95th percentile. Engineers specify designs by quantiles: a bridge built for the 1-in-100-year flood is built for the 0.99 quantile of the annual maximum.

Inverting the cdf also simulates the distribution: if U is uniform on (0, 1), then F⁻¹(U) has cdf F, since P(F⁻¹(U) ≤ x) = P(U ≤ F(x)) = F(x). This is the continuous version of the table method in [discrete distributions](#/notebook-lab?lesson=math-discrete-distributions). For the **Weibull distribution**, widely used for the lifetimes of components, F(x) = 1 − exp(−(x/λ)^k), and solving F(x) = u gives F⁻¹(u) = λ(−ln(1 − u))^(1/k).

::: math
\[ F(x) = \int_{-\infty}^x f(t)\,dt,\quad f = F', \qquad X = F^{-1}(U) \sim F; \qquad \text{Weibull: } F^{-1}(u) = \lambda\,(-\ln(1 - u))^{1/k} \]
In code: simulate 200,000 Weibull lifetimes (λ = 1000 hours, k = 1.5) by inverting the cdf, compare their median and 10th percentile with the exact quantiles and with `scipy.stats.weibull_min`, and find the fraction failing before 200 hours.
:::

Predict before running: for these components, is the median lifetime above or below the scale value of 1000 hours?

```python type
lam, k = 1000.0, 1.5
def weibull_quantile(u, lam, k):
    return lam * (-np.log(1 - u)) ** (1 / k)
U = rng.random(200_000)
life = weibull_quantile(U, lam, k)
ref = stats.weibull_min(k, scale=lam)
for q in (0.10, 0.50, 0.90):
    print(f"quantile {q:.2f}: formula {weibull_quantile(q, lam, k):7.1f} h, scipy {ref.ppf(q):7.1f} h, simulated {np.quantile(life, q):7.1f} h")
print(f"fail before 200 h: exact {1 - math.exp(-(200 / lam) ** k):.4f}, simulated {np.mean(life < 200):.4f}")
print(f"mean lifetime {life.mean():.1f} h (exact lambda Gamma(1 + 1/k) = {lam * math.gamma(1 + 1 / k):.1f} h)")
```

```output
quantile 0.10: formula   223.1 h, scipy   223.1 h, simulated   223.9 h
quantile 0.50: formula   783.2 h, scipy   783.2 h, simulated   779.4 h
quantile 0.90: formula  1743.7 h, scipy  1743.7 h, simulated  1736.9 h
fail before 200 h: exact 0.0856, simulated 0.0851
mean lifetime 899.5 h (exact lambda Gamma(1 + 1/k) = 902.7 h)
```

The median lifetime is about 783 hours, below the scale value: the scale λ is the 63.2% quantile, since F(λ) = 1 − e⁻¹ for every Weibull. The formula, scipy and the simulation agree on every quantile. About 8.5% of components fail before 200 hours, which is the number a warranty department would want. The mean, about 903 hours, is above the median because the distribution has a long right tail.

## 3. Transforming a variable, and Bertrand's paradox

If Y = g(X) for an increasing function g, then P(Y ≤ y) = P(X ≤ g⁻¹(y)), and differentiating gives the **change-of-variables formula** f_Y(y) = f_X(g⁻¹(y))·|d g⁻¹(y)/dy|. The factor is the stretching of the axis: where g spreads values out, their density is diluted. A uniform distribution does not stay uniform under a nonlinear map: if X is uniform on [0, 1], then X² piles up near 0, with density 1/(2√y).

This is the root of **Bertrand's paradox** (1889). Draw a random chord of a circle of radius 1. What is the chance it is longer than √3, the side of the inscribed equilateral triangle? Choose two random points on the circle, and the answer is 1/3. Choose a random distance from the centre, uniform from 0 to 1, and it is 1/2. Choose the chord's midpoint uniformly in the disc, and it is 1/4. Each is "random", but each puts a different density on the chords. The lesson is that "uniform" must say uniform *in what variable*: a probability model is a choice, and changing variables changes it.

::: math
\[ f_Y(y) = f_X\big(g^{-1}(y)\big)\,\Big|\frac{d}{dy} g^{-1}(y)\Big|; \qquad \text{chord length } \ell = 2\sqrt{1 - d^2}, \ \ell > \sqrt3 \iff d < \tfrac12 \]
In code: generate 400,000 chords by each of the three methods, compute the fraction longer than √3, and compare the distributions of the distance d from the centre.
:::

Predict before running: under the midpoint method, what fraction of chords is longer than √3?

```python type
n = 400_000
t1, t2 = rng.uniform(0, 2 * np.pi, (2, n))
d_endpoints = np.abs(np.cos((t1 - t2) / 2))
d_radius = rng.random(n)
r_mid = np.sqrt(rng.random(n))
d_midpoint = r_mid
for name, d in (("random endpoints", d_endpoints), ("random distance", d_radius), ("random midpoint", d_midpoint)):
    length = 2 * np.sqrt(1 - d ** 2)
    print(f"{name:17s}: P(chord > sqrt 3) = {np.mean(length > math.sqrt(3)):.4f}; median distance from centre {np.median(d):.3f}")
y = rng.random(n) ** 2
print(f"X uniform, Y = X^2: P(Y < 0.25) = {np.mean(y < 0.25):.4f} (exact sqrt(0.25) = 0.5), not 0.25")
```

```output
random endpoints : P(chord > sqrt 3) = 0.3336; median distance from centre 0.708
random distance  : P(chord > sqrt 3) = 0.5007; median distance from centre 0.499
random midpoint  : P(chord > sqrt 3) = 0.2494; median distance from centre 0.707
X uniform, Y = X^2: P(Y < 0.25) = 0.4992 (exact sqrt(0.25) = 0.5), not 0.25
```

The three methods give about 1/3, 1/2 and 1/4. They differ in how they spread the chord's distance from the centre: random endpoints favour chords far from the centre, with median distance about 0.71; the uniform distance has median 0.5 by construction; the midpoint method has median distance about 0.71 too but for a different reason, because a uniform point in the disc is more often near the rim, where there is more area. For the transformation check, half the squared uniform values fall below 0.25, not a quarter: squaring compresses small values together.

## 4. Mean, median and skew

For a continuous variable, E[X] = ∫ x f(x) dx and the median m solves F(m) = ½. For a symmetric density they coincide, but for a skewed one they can be far apart, and which one to report is a real decision. Incomes are the standard example: they are roughly **lognormal**, meaning their logarithm is normal, with a long right tail of high earners. The mean is pulled up by that tail; the median, the income of the person in the middle, is not.

For a lognormal with log-mean μ and log-standard-deviation σ, the median is e^μ and the mean is e^(μ + σ²/2), larger by the factor e^(σ²/2). With σ = 0.8 the mean exceeds the median by 38%, and about 65% of people earn less than the mean. Reporting the mean income as "typical" misleads; the median is the better summary for skewed data, while the mean is the right one when totals matter, such as tax revenue.

::: math
\[ E[X] = \int x\,f(x)\,dx, \quad F(m) = \tfrac12; \qquad \ln X \sim N(\mu, \sigma^2): \ \text{median } e^\mu, \ \text{mean } e^{\mu + \sigma^2/2} \]
In code: simulate 500,000 lognormal incomes with median £30,000 and σ = 0.8; compute the mean by integrating x f(x) and from the sample, the median, the fraction below the mean, and the share of total income earned by the top 10%.
:::

Predict before running: what share of total income goes to the top 10% of earners in this model?

```python type
mu, s = math.log(30_000), 0.8
income = rng.lognormal(mu, s, 500_000)
dist = stats.lognorm(s, scale=math.exp(mu))
mean_int, _ = integrate.quad(lambda x: x * dist.pdf(x), 0, dist.ppf(1 - 1e-12), limit=200)
print(f"median: exact {math.exp(mu):,.0f}, sample {np.median(income):,.0f}")
print(f"mean: formula {math.exp(mu + s ** 2 / 2):,.0f}, integral {mean_int:,.0f}, sample {income.mean():,.0f}")
print(f"fraction earning less than the mean: exact {dist.cdf(math.exp(mu + s ** 2 / 2)):.3f}, sample {np.mean(income < income.mean()):.3f}")
top = np.sort(income)[-len(income) // 10:]
print(f"share of total income earned by the top 10%: {top.sum() / income.sum():.3f}")
```

```output
median: exact 30,000, sample 30,025
mean: formula 41,314, integral 41,314, sample 41,258
fraction earning less than the mean: exact 0.655, sample 0.655
share of total income earned by the top 10%: 0.314
```

The median is £30,000 and the mean about £41,300, larger by the factor e^0.32 ≈ 1.38; the formula, the integral and the sample agree. About 65.5% of people earn less than the mean. The top 10% take about 31% of all income, three times their share of the population, purely from the shape of the lognormal. A single parameter, σ, controls both the gap between mean and median and the concentration at the top.

## 5. Estimating a density from data

Given a sample, how do we estimate its density without assuming a shape? A histogram depends on where the bars start and how wide they are. **Kernel density estimation** (KDE) instead places a small smooth bump, usually a normal curve of width h, on every data point and averages them: f̂(x) = (1/nh) Σ K((x − xᵢ)/h). The result is smooth and does not depend on bar positions, but it depends heavily on the **bandwidth** h. Too small and every data point makes its own spike; too large and real features, such as two peaks, are smoothed away.

A standard automatic choice is **Silverman's rule**, h ≈ 1.06 σ̂ n^(−1/5), which is optimal if the data are normal and tends to oversmooth when they are not. The demo fits KDEs with several bandwidths to a sample from a mixture with two peaks and measures how far each is from the true density.

::: math
\[ \hat f(x) = \frac1{nh} \sum_{i=1}^n K\Big(\frac{x - x_i}h\Big), \quad K(u) = \frac{e^{-u^2/2}}{\sqrt{2\pi}}, \qquad h_{\text{Silverman}} = 1.06\,\hat\sigma\,n^{-1/5} \]
In code: draw 400 values from a mixture of N(−2, 1) and N(2, 0.5²) in proportions 0.6 and 0.4; compute KDEs with h = 0.05, 0.3, Silverman's h and 1.5; measure the integrated squared error against the true density and count the peaks each estimate shows.
:::

Predict before running: does Silverman's rule pick a bandwidth that shows both peaks?

```python type
n = 400
comp = rng.random(n) < 0.6
data = np.where(comp, rng.normal(-2, 1, n), rng.normal(2, 0.5, n))
grid = np.linspace(-6, 5, 1101)
true = 0.6 * stats.norm.pdf(grid, -2, 1) + 0.4 * stats.norm.pdf(grid, 2, 0.5)
def kde(x, data, h):
    return stats.norm.pdf((x[:, None] - data[None, :]) / h).sum(axis=1) / (len(data) * h)
h_silver = 1.06 * data.std(ddof=1) * n ** (-1 / 5)
for label, h in (("h = 0.05", 0.05), ("h = 0.3", 0.3), (f"Silverman {h_silver:.2f}", h_silver), ("h = 1.5", 1.5)):
    est = kde(grid, data, h)
    ise = np.sum((est - true) ** 2) * (grid[1] - grid[0])
    peaks = int(np.sum((est[1:-1] > est[:-2]) & (est[1:-1] > est[2:]) & (est[1:-1] > 0.02)))
    print(f"{label:16s}: integrated squared error {ise:.5f}, peaks shown {peaks}")
```

```output
h = 0.05        : integrated squared error 0.01380, peaks shown 27
h = 0.3         : integrated squared error 0.00224, peaks shown 2
Silverman 0.68  : integrated squared error 0.01604, peaks shown 2
h = 1.5         : integrated squared error 0.05941, peaks shown 2
```

The tiny bandwidth 0.05 produces 27 peaks, one for every little cluster of points, and an error six times that of h = 0.3. h = 0.3 shows the two real peaks and has the smallest error. Silverman's rule, about 0.68 here because the overall spread of the two-peaked data is large, still shows both peaks but blurs them, with an error several times larger. h = 1.5 still has two maxima, but blurs them so much that it has the largest error of all, about 25 times that of h = 0.3. Choosing the bandwidth is a choice about how much structure to believe, and it is worth trying several before trusting any one picture.

::: challenge Kernel density estimate [medium]
Write `kde_at(x, data, h)` returning the Gaussian kernel density estimate at a single point x, (1/(n h)) Σ φ((x − xᵢ)/h), where φ(u) = e^(−u²/2)/√(2π).
```python starter
def kde_at(x, data, h):
    return sum(1 for xi in data if abs(x - xi) < h) / len(data)
```
```python solution
def kde_at(x, data, h):
    n = len(data)
    return sum(math.exp(-((x - xi) / h) ** 2 / 2) / math.sqrt(2 * math.pi) for xi in data) / (n * h)
```
```python test
assert abs(kde_at(0.0, [0.0], 1.0) - 1 / math.sqrt(2 * math.pi)) < 1e-12, "One point: the kernel's peak."
assert abs(kde_at(1.0, [0.0, 2.0], 0.5) - stats.norm.pdf(2.0) / 0.5) < 1e-12, "Two points, midway between them."
assert abs(kde_at(0.3, list(data[:50]), 0.4) - kde(np.array([0.3]), data[:50], 0.4)[0]) < 1e-12, "Matches the vectorised kde."
assert abs(integrate.quad(lambda x: kde_at(x, [0.0, 1.0, 5.0], 0.7), -10, 15)[0] - 1) < 1e-8, "A density estimate integrates to 1."
"SUCCESS: You built a kernel density estimate."
```
Hint: Add up φ((x − xᵢ)/h) over the data, then divide by n·h.
:::

## Reference: continuous distributions

- Density f ≥ 0, area 1; P(a ≤ X ≤ b) = ∫ f; f is probability per unit length and can exceed 1; P(X = x) = 0.
- cdf F(x) = ∫₋∞ˣ f, f = F′; quantile F⁻¹(u); X = F⁻¹(U) simulates F (Weibull: λ(−ln(1 − u))^(1/k)).
- Change of variables f_Y(y) = f_X(g⁻¹(y))|dg⁻¹/dy|; "uniform" must name its variable (Bertrand: 1/3, 1/2, 1/4).
- Skewed distributions: mean ≠ median; lognormal median e^μ, mean e^(μ + σ²/2).
- KDE f̂(x) = (1/nh)ΣK((x − xᵢ)/h); bandwidth controls the bias–variance trade-off; Silverman 1.06σ̂n^(−1/5).

As a transfer task, the time a customer spends on a support call has density f(t) = t·e^(−t) for t ≥ 0, in units of 10 minutes. Verify that it integrates to 1, find the mean and median call length, and find the 90th percentile by solving F(t) = 0.9 numerically. Then simulate 10,000 calls by a method of your choice and check all three numbers. The next lesson studies the most important continuous distribution in detail: the normal distribution.
