# The normal distribution

The **normal distribution**, the bell curve, is the most used distribution in science and engineering. Measurement errors, heights, the diameters of machined parts and the noise in electronic circuits all follow it closely, and the next lessons will show why: whenever a quantity is the sum of many small independent effects, it comes out approximately normal. Its density, f(x) = e^(−(x − μ)²/(2σ²))/(σ√(2π)), is fixed by just two numbers, the mean μ and the standard deviation σ, and every normal distribution is the same shape stretched and shifted.

[Random variables](#/notebook-lab?lesson=math-random-variables) used the normal curve to approximate the binomial and to stack tolerances. This lesson works with the normal distribution itself. It standardises to z-scores and computes tail probabilities with the error function, shows that sums and differences of independent normals stay normal and uses that for assembly fits, and measures how good a production process is with capability indices and "six sigma". It then tests whether data really are normal, using quantile plots and the tails of stock market returns, and works out how extreme the largest of many normal values tends to be.

Prerequisites: [continuous distributions and densities](#/notebook-lab?lesson=math-continuous-distributions) and [variance and standard deviation](#/notebook-lab?lesson=math-variance). Run the demos in order: the first one imports the libraries the rest use.

## 1. Standardising: z-scores and the error function

If X is normal with mean μ and standard deviation σ, then Z = (X − μ)/σ is **standard normal**, with mean 0 and standard deviation 1. So every normal probability reduces to one function, the standard normal cdf Φ(z) = P(Z ≤ z), and P(a ≤ X ≤ b) = Φ((b − μ)/σ) − Φ((a − μ)/σ). The number z = (x − μ)/σ, the **z-score**, says how many standard deviations x lies from the mean, which makes values from different scales comparable.

Φ has no formula in elementary functions, but it is the **error function** in disguise: Φ(z) = ½(1 + erf(z/√2)), and `math.erf` computes it to full precision. The familiar rule of thumb follows: about 68% of values lie within 1σ, 95% within 2σ and 99.7% within 3σ. In the other direction, the quantiles: 1.96σ captures 95%, and 2.576σ captures 99%.

::: math
\[ Z = \frac{X - \mu}\sigma, \qquad \Phi(z) = \tfrac12\Big(1 + \operatorname{erf}\big(\tfrac{z}{\sqrt2}\big)\Big), \qquad P(a \le X \le b) = \Phi\Big(\frac{b - \mu}\sigma\Big) - \Phi\Big(\frac{a - \mu}\sigma\Big) \]
In code: implement Φ with `math.erf`, check the 68–95–99.7 rule and the 1.96 quantile, and compute the fraction of adult men taller than 1.90 m if heights are normal with mean 1.76 m and standard deviation 0.07 m.
:::

Predict before running: with mean 1.76 m and standard deviation 0.07 m, roughly what percentage of men are taller than 1.90 m?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

def Phi(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))
for k in (1, 2, 3):
    print(f"within {k} sd: {Phi(k) - Phi(-k):.4f}")
print(f"within 1.96 sd: {Phi(1.96) - Phi(-1.96):.4f}; within 2.576 sd: {Phi(2.576) - Phi(-2.576):.4f}")
mu, sd = 1.76, 0.07
z = (1.90 - mu) / sd
print(f"height 1.90 m: z = {z:.2f}; P(taller) = {1 - Phi(z):.4f}; scipy {stats.norm.sf(1.90, mu, sd):.4f}")
print(f"P(between 1.70 and 1.80 m) = {Phi((1.80 - mu) / sd) - Phi((1.70 - mu) / sd):.4f}")
```

```output
within 1 sd: 0.6827
within 2 sd: 0.9545
within 3 sd: 0.9973
within 1.96 sd: 0.9500; within 2.576 sd: 0.9900
height 1.90 m: z = 2.00; P(taller) = 0.0228; scipy 0.0228
P(between 1.70 and 1.80 m) = 0.5205
```

Within 1, 2 and 3 standard deviations lie 68.3%, 95.4% and 99.73% of a normal distribution, and 1.96σ captures exactly 95.0%. A height of 1.90 m has z-score 2.0, so about 2.3% of men are taller, which `math.erf` and scipy agree on. About 52% have heights between 1.70 m and 1.80 m. Every such question comes down to a z-score and one evaluation of Φ.

::: challenge The normal cdf from erf [easy]
Write `normal_prob(a, b, mu, sigma)` returning P(a ≤ X ≤ b) for X normal with mean mu and standard deviation sigma, using `math.erf`. Allow a = −∞ or b = ∞ (`-math.inf`, `math.inf`).
```python starter
def normal_prob(a, b, mu, sigma):
    return (b - a) / (6 * sigma)
```
```python solution
def normal_prob(a, b, mu, sigma):
    cdf = lambda x: 0.5 * (1 + math.erf((x - mu) / (sigma * math.sqrt(2))))
    return cdf(b) - cdf(a)
```
```python test
assert abs(normal_prob(-1, 1, 0, 1) - 0.682689) < 1e-6, "Within one standard deviation."
assert abs(normal_prob(1.90, math.inf, 1.76, 0.07) - stats.norm.sf(1.90, 1.76, 0.07)) < 1e-12, "Upper tail."
assert abs(normal_prob(-math.inf, 0, 5, 2) - stats.norm.cdf(0, 5, 2)) < 1e-12, "Lower tail."
"SUCCESS: You computed normal probabilities with the error function."
```
Hint: Standardise with (x − μ)/(σ√2) inside erf; `math.erf(math.inf)` is 1 and `math.erf(-math.inf)` is −1.
:::

## 2. Sums of normals stay normal

If X and Y are independent normals, X + Y is exactly normal, with mean μ_X + μ_Y and variance σ_X² + σ_Y², and so is any linear combination aX + bY. Few distributions have this property, and it makes the normal the natural model for anything built from parts. A shaft must fit into a bearing: the clearance, bearing diameter minus shaft diameter, is normal if both diameters are, with variance the sum of their variances. The chance of interference, a negative clearance, is then a single normal tail probability.

The standard deviations add in quadrature, √(σ₁² + σ₂²), not directly. Two parts each with σ = 0.01 mm give a clearance with σ ≈ 0.0141 mm, not 0.02. This is why stacking many parts is less risky than the worst case suggests: the chance that every part is at its extreme in the same direction is tiny.

::: math
\[ X \sim N(\mu_1, \sigma_1^2),\ Y \sim N(\mu_2, \sigma_2^2) \text{ independent} \implies aX + bY \sim N\big(a\mu_1 + b\mu_2,\ a^2\sigma_1^2 + b^2\sigma_2^2\big) \]
In code: bearings have diameter N(20.050, 0.012²) mm and shafts N(20.010, 0.015²) mm; compute the clearance distribution, the chance of interference, and check by simulating 1,000,000 random pairs; then find how much the shaft's σ must fall to bring interference below 1 in 10,000.
:::

Predict before running: the mean clearance is 0.040 mm. What fraction of random pairs will not fit (negative clearance)?

```python type
mb, sb = 20.050, 0.012
ms, ss = 20.010, 0.015
mc, sc = mb - ms, math.hypot(sb, ss)
print(f"clearance ~ N({mc:.3f}, {sc:.4f}^2); P(interference) = {Phi(-mc / sc):.5f}")
rng = np.random.default_rng(19)
clear = rng.normal(mb, sb, 1_000_000) - rng.normal(ms, ss, 1_000_000)
print(f"simulated: mean {clear.mean():.4f}, sd {clear.std():.4f}, P(clearance < 0) {np.mean(clear < 0):.5f}")
z_needed = stats.norm.isf(1e-4)
sc_needed = mc / z_needed
print(f"for P < 1e-4 the clearance sd must be at most {sc_needed:.4f} mm; the bearing alone has sd {sb} mm")
if sc_needed > sb:
    print(f"shaft sd needed: {math.sqrt(sc_needed ** 2 - sb ** 2):.4f} mm")
else:
    print("impossible by improving the shaft alone")
```

```output
clearance ~ N(0.040, 0.0192^2); P(interference) = 0.01866
simulated: mean 0.0400, sd 0.0192, P(clearance < 0) 0.01866
for P < 1e-4 the clearance sd must be at most 0.0108 mm; the bearing alone has sd 0.012 mm
impossible by improving the shaft alone
```

The clearance has mean 0.040 mm and standard deviation 0.0192 mm, so a pair fails when the clearance is more than 2.08σ below its mean, which happens about 1.9% of the time; the million simulated pairs agree. To bring failures below 1 in 10,000, the clearance's σ must fall to about 0.0108 mm. But the bearing alone contributes 0.012 mm, more than the whole allowance, so no improvement to the shaft can do it: the bearing must improve too, or the mean clearance must increase. The quadrature rule shows where the variation comes from.

## 3. Process capability and six sigma

A manufacturer must keep a dimension within specification limits, say 10.00 ± 0.05 mm. If the process is normal with mean μ and standard deviation σ, the fraction outside the limits is two normal tails. Industry summarises this with **capability indices**: C_p = (USL − LSL)/(6σ) compares the width of the specification with the process spread, and C_pk = min(USL − μ, μ − LSL)/(3σ) also penalises a mean that has drifted off centre. C_pk = 1 means the nearer limit is 3σ away, roughly 1,350 defective parts per million on that side; C_pk = 1.33 is a common minimum; C_pk = 2 is "six sigma", the nearer limit 6σ away.

The six sigma programme quotes 3.4 defects per million, which is the tail beyond 4.5σ, not 6σ: it assumes the mean drifts by 1.5σ over time. Exactly centred, a 6σ process has only about 0.002 defects per million. The demo computes both and shows how quickly defects grow as the mean drifts.

::: math
\[ C_p = \frac{USL - LSL}{6\sigma}, \qquad C_{pk} = \frac{\min(USL - \mu,\ \mu - LSL)}{3\sigma}, \qquad \text{defect rate} = \Phi\Big(\frac{LSL - \mu}\sigma\Big) + 1 - \Phi\Big(\frac{USL - \mu}\sigma\Big) \]
In code: compute C_p, C_pk and defects per million for a process with limits 10.00 ± 0.05 mm and σ = 0.0125 mm (a 4σ process) at several mean offsets; then the defects per million at 6σ, with and without the conventional 1.5σ shift.
:::

Predict before running: a perfectly centred 4σ process has how many defective parts per million?

```python type
LSL, USL, sig = 9.95, 10.05, 0.0125
def dpm(mu, sigma, lsl, usl):
    return 1e6 * (stats.norm.cdf(lsl, mu, sigma) + stats.norm.sf(usl, mu, sigma))
for shift in (0.0, 0.005, 0.0125, 0.01875):
    mu = 10.0 + shift
    cp = (USL - LSL) / (6 * sig)
    cpk = min(USL - mu, mu - LSL) / (3 * sig)
    print(f"mean {mu:.5f}: Cp {cp:.2f}, Cpk {cpk:.2f}, defects per million {dpm(mu, sig, LSL, USL):10.2f}")
print(f"6 sigma centred: {dpm(0, 1, -6, 6):.4f} per million; with 1.5 sigma shift: {dpm(1.5, 1, -6, 6):.2f} per million")
```

```output
mean 10.00000: Cp 1.33, Cpk 1.33, defects per million      63.34
mean 10.00500: Cp 1.33, Cpk 1.20, defects per million     164.52
mean 10.01250: Cp 1.33, Cpk 1.00, defects per million    1350.18
mean 10.01875: Cp 1.33, Cpk 0.83, defects per million    6209.68
6 sigma centred: 0.0020 per million; with 1.5 sigma shift: 3.40 per million
```

The centred 4σ process has C_p = C_pk = 1.33 and about 63 defects per million. A drift of 0.005 mm (0.4σ) multiplies the defects by about 2.6, and a drift of one full σ takes them to about 1,350 per million, all on one side, with C_pk = 1. A six sigma process that stays centred produces about 0.002 defects per million; allowing the conventional 1.5σ drift gives the famous 3.4. The capability index tracks the drift that the specification-width index C_p ignores.

## 4. Are the data normal? Quantile plots and fat tails

The normal is often assumed and less often checked. A **normal quantile–quantile (Q–Q) plot** sorts the data and plots the i-th smallest value against the normal quantile Φ⁻¹((i − 0.5)/n). Normal data fall on a straight line; heavy tails bend the ends away from it. The correlation of the Q–Q points is a simple numerical summary, and the **Shapiro–Wilk test** turns a similar idea into a p-value.

Financial returns are the classic failure. Daily stock-market returns have a roughly bell-shaped centre but much heavier tails: on 19 October 1987 the US market fell about 20% in a day, more than 20 standard deviations of the usual daily moves. Under a normal model a 20σ day would essentially never occur; under a heavy-tailed model, such as Student's t with 3 degrees of freedom, large moves are rare but expected. The demo simulates ten years of returns from such a model and compares its extremes with the normal prediction.

::: math
\[ \text{Q–Q points: } \Big(\Phi^{-1}\Big(\tfrac{i - 0.5}n\Big),\ x_{(i)}\Big); \qquad P(|Z| > 5) \approx 5.7 \times 10^{-7} \text{ for a normal} \]
In code: simulate 2,520 daily returns (10 years) from a normal and from a scaled t₃ distribution with the same standard deviation of 1%; compare Q–Q correlations, Shapiro–Wilk p-values, and the number of days beyond 3σ and 5σ with the normal expectation.
:::

Predict before running: in ten years of heavy-tailed returns, how many days beyond 5σ will occur, against the normal expectation of about 0.0014?

```python type
days = 2520
normal_ret = rng.normal(0, 0.01, days)
t_ret = stats.t.rvs(3, size=days, random_state=rng) * 0.01 / math.sqrt(3)
q = stats.norm.ppf((np.arange(1, days + 1) - 0.5) / days)
for name, r in (("normal", normal_ret), ("t3 (heavy tails)", t_ret)):
    z = (r - r.mean()) / r.std()
    qq = np.corrcoef(q, np.sort(z))[0, 1]
    print(f"{name:17s}: Q-Q correlation {qq:.4f}, Shapiro-Wilk p {stats.shapiro(r).pvalue:.3g}, days beyond 3 sd {np.sum(np.abs(z) > 3)}, beyond 5 sd {np.sum(np.abs(z) > 5)}, largest |z| {np.abs(z).max():.1f}")
print(f"normal expectation: beyond 3 sd {days * 2 * stats.norm.sf(3):.1f} days, beyond 5 sd {days * 2 * stats.norm.sf(5):.4f} days")
```

```output
normal           : Q-Q correlation 0.9996, Shapiro-Wilk p 0.418, days beyond 3 sd 9, beyond 5 sd 0, largest |z| 3.8
t3 (heavy tails) : Q-Q correlation 0.9601, Shapiro-Wilk p 3.89e-34, days beyond 3 sd 41, beyond 5 sd 7, largest |z| 8.9
normal expectation: beyond 3 sd 6.8 days, beyond 5 sd 0.0014 days
```

The normal returns have a Q–Q correlation above 0.999, a large Shapiro–Wilk p-value, 9 days beyond 3σ against an expected 6.8, and none beyond 5σ. The heavy-tailed returns, with exactly the same standard deviation, have a lower Q–Q correlation, a p-value that is essentially zero, 41 days beyond 3σ, six times the normal expectation, and 7 beyond 5σ where the normal model expects 0.0014 in ten years. A risk model that assumes normal returns underestimates the chance of a crash by orders of magnitude.

## 5. How extreme is the largest value?

Measure n normal values. How large is the largest? Its distribution follows from independence: P(max ≤ x) = Φ(x)ⁿ. For large n the expected maximum of n standard normals grows roughly like √(2 ln n), very slowly: about 1.5σ for 10 values, 3.2σ for 1,000 and 4.9σ for a million. So in a population of millions, finding someone 5σ above the mean is normal, while in a sample of 20, a 4σ value suggests something is wrong.

This matters for quality checks and for science. A laboratory that runs 1,000 independent tests should expect a few results beyond 3σ by chance alone, and someone who scans a million genetic markers for a link to a disease will find several 4.5σ "signals" in pure noise. It is why particle physicists demand 5σ before announcing a discovery, and why genome-wide studies use a significance threshold equivalent to about 5.5σ.

::: math
\[ P(\max_{i \le n} Z_i \le x) = \Phi(x)^n, \qquad E[\max_{i \le n} Z_i] \approx \sqrt{2 \ln n} \text{ (slowly, for large } n) \]
In code: for n = 10, 1,000 and 100,000, compute the median of the maximum of n standard normals from Φ(x)ⁿ = ½, compare with simulation and with √(2 ln n), and find the chance that at least one of 1,000 tests lands beyond 3σ in either direction.
:::

Predict before running: if 1,000 independent standard normal results are recorded, what is the chance that at least one is beyond ±3σ?

```python type
for n in (10, 1_000, 100_000):
    median_max = stats.norm.ppf(0.5 ** (1 / n))
    sims = np.array([rng.standard_normal(n).max() for _ in range(400)])
    print(f"n = {n:7,}: median max exact {median_max:.3f}, simulated {np.median(sims):.3f}, sqrt(2 ln n) = {math.sqrt(2 * math.log(n)):.3f}")
p3 = 2 * stats.norm.sf(3)
print(f"P(|Z| > 3) = {p3:.5f}; P(at least one of 1000 beyond 3 sd) = {1 - (1 - p3) ** 1000:.3f}; expected number {1000 * p3:.2f}")
```

```output
n =      10: median max exact 1.499, simulated 1.434, sqrt(2 ln n) = 2.146
n =   1,000: median max exact 3.198, simulated 3.180, sqrt(2 ln n) = 3.717
n = 100,000: median max exact 4.346, simulated 4.348, sqrt(2 ln n) = 4.799
P(|Z| > 3) = 0.00270; P(at least one of 1000 beyond 3 sd) = 0.933; expected number 2.70
```

The median of the largest of 10 standard normals is about 1.5σ; of 1,000, about 3.2σ; of 100,000, about 4.35σ. The simulations agree with the exact Φ(x)ⁿ calculation, while √(2 ln n) overestimates at small n and approaches slowly. Among 1,000 normal results, the chance that at least one lies beyond 3σ is about 93%, and about 2.7 such results are expected. A single 3σ result in a long list of tests is not evidence of anything.

::: challenge Expected extremes [medium]
Write `prob_any_beyond(n, k)` returning the probability that at least one of n independent standard normal values has |Z| > k. Then write `threshold_for(n, alpha)` returning the k such that this probability equals alpha (use `stats.norm.isf`).
```python starter
def prob_any_beyond(n, k):
    return 2 * stats.norm.sf(k)
def threshold_for(n, alpha):
    return stats.norm.isf(alpha / 2)
```
```python solution
def prob_any_beyond(n, k):
    return 1 - (1 - 2 * stats.norm.sf(k)) ** n
def threshold_for(n, alpha):
    p_single = 1 - (1 - alpha) ** (1 / n)
    return stats.norm.isf(p_single / 2)
```
```python test
assert abs(prob_any_beyond(1000, 3) - (1 - (1 - 2 * stats.norm.sf(3)) ** 1000)) < 1e-12, "1000 tests beyond 3 sd."
assert abs(prob_any_beyond(1, 1.96) - 0.05) < 1e-3, "One test at 1.96 sd: 5%."
assert abs(prob_any_beyond(10 ** 6, threshold_for(10 ** 6, 0.05)) - 0.05) < 1e-9, "The threshold gives the stated chance."
assert 5.3 < threshold_for(10 ** 6, 0.05) < 5.6, "A million tests need about 5.45 sd."
"SUCCESS: You allowed for many tests."
```
Hint: The chance that none is beyond k is (1 − 2Φ(−k))ⁿ. For the threshold, solve for the single-test probability first, then convert it to a two-sided z.
:::

## Reference: the normal distribution

- Z = (X − μ)/σ; Φ(z) = ½(1 + erf(z/√2)); 68–95–99.7 within 1, 2, 3σ; 1.96σ for 95%.
- Independent normals: aX + bY ~ N(aμ₁ + bμ₂, a²σ₁² + b²σ₂²); standard deviations add in quadrature.
- Capability: C_p = (USL − LSL)/6σ, C_pk = min distance to a limit/3σ; six sigma quotes 3.4 per million with a 1.5σ drift.
- Check normality with Q–Q plots and Shapiro–Wilk; financial returns have heavy tails.
- Max of n normals: P(max ≤ x) = Φ(x)ⁿ, growing like √(2 ln n); many tests need higher thresholds.

As a transfer task, exam marks in a large class are roughly normal with mean 62 and standard deviation 11. Find the mark needed for the top 10%, the fraction failing below 40, and the expected highest mark in a class of 300. Then the marks are scaled so that the mean becomes 65 and the standard deviation 10: find a student's new mark if they scored 80, and check whether the fraction failing changes. The next lesson studies the continuous distribution of waiting times: exponential waiting times and Poisson processes.
