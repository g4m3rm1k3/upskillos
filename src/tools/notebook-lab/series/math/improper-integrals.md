# Improper integrals

Can an infinitely long region have a finite area? Can a horn be filled with a finite amount of paint but never have its inside surface covered? Why does the average of more and more measurements from some distributions refuse to settle down, however many you take? These questions involve integrals over infinite intervals, or of functions that blow up to infinity, called **improper integrals**. Some of them have perfectly finite values; others are infinite; and telling which is which is a skill that matters in probability, physics and numerical computing.

The [fundamental theorem](#/notebook-lab?lesson=math-fundamental-theorem) showed what goes wrong when an integrand blows up inside the interval. This lesson makes such integrals precise as limits: infinite intervals and the p-test, integrands that blow up and Gabriel's horn, comparison tests that decide convergence without computing, oscillating integrals that converge only through cancellation, and heavy-tailed probability distributions whose mean or variance is infinite.

Prerequisites: [the fundamental theorem of calculus](#/notebook-lab?lesson=math-fundamental-theorem), [integration by substitution](#/notebook-lab?lesson=math-substitution) and [limits](#/notebook-lab?lesson=math-limits). Run the demos in order: the first one imports the libraries the rest use.

## 1. Infinite intervals and the p-test

An integral over [a, ∞) is defined as a limit: ∫ₐ^∞ f(x) dx = lim_{X→∞} ∫ₐ^X f(x) dx. If the limit exists, the integral **converges**; otherwise it **diverges**. The most important family is f(x) = 1/xᵖ on [1, ∞). For p ≠ 1 the antiderivative is x^{1−p}/(1 − p), which tends to zero as x → ∞ exactly when p > 1, giving 1/(p − 1). For p = 1 the antiderivative is ln x, which grows without bound, slowly, but forever.

So 1/x² has finite area out to infinity, area 1, while 1/x, which looks almost the same, has infinite area. The dividing line p = 1 is sharp: 1/x^{1.01} converges (to 100), and 1/x^{0.99} diverges. This **p-test** is the yardstick against which most other improper integrals are measured, and it reappears for infinite series.

::: math
\[ \int_a^\infty f(x)\,dx = \lim_{X\to\infty}\int_a^X f(x)\,dx, \qquad \int_1^\infty \frac{dx}{x^p} = \begin{cases} \dfrac{1}{p - 1} & p > 1 \\ \infty & p \le 1 \end{cases} \]
In code: compute ∫₁^X x^{−p} dx for X = 10, 10³, 10⁶ and 10⁹ with p = 2, 1.1, 1 and 0.9, and compare with the limits from the p-test.
:::

Predict before running: for p = 1.1, how large must X be before the integral gets within 10% of its limit of 10?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import quad
from scipy.special import sici

def partial(p, X):
    return math.log(X) if p == 1 else (X ** (1 - p) - 1) / (1 - p)
for p in (2, 1.1, 1, 0.9):
    vals = ", ".join(f"{partial(p, X):.4g}" for X in (1e1, 1e3, 1e6, 1e9))
    limit = f"{1 / (p - 1):.4g}" if p > 1 else "infinite"
    print(f"p = {p}: integral to X = 1e1, 1e3, 1e6, 1e9: {vals}; limit {limit}")
X90 = (1 - 0.9) ** (1 / (1 - 1.1))
print(f"p = 1.1 reaches 90% of its limit at X = {X90:.3g}")
```

```output
p = 2: integral to X = 1e1, 1e3, 1e6, 1e9: 0.9, 0.999, 1, 1; limit 1
p = 1.1: integral to X = 1e1, 1e3, 1e6, 1e9: 2.057, 4.988, 7.488, 8.741; limit 10
p = 1: integral to X = 1e1, 1e3, 1e6, 1e9: 2.303, 6.908, 13.82, 20.72; limit infinite
p = 0.9: integral to X = 1e1, 1e3, 1e6, 1e9: 2.589, 9.953, 29.81, 69.43; limit infinite
p = 1.1 reaches 90% of its limit at X = 1e+10
```

For p = 2 the integral is already 0.9 at X = 10 and settles at 1. For p = 1.1 it converges to 10, but very slowly: it reaches 90% of the limit only at X = 10¹⁰. For p = 1 it grows like ln X, about 20.7 at 10⁹, and for p = 0.9 faster still. Numerically, a slowly converging integral and a slowly diverging one can look almost identical over any range a computer can reach, which is why the p-test, not a calculation, decides.

::: challenge The p-test [easy]
Write `p_integral(p)` returning ∫₁^∞ x^{−p} dx: the value 1/(p − 1) when it converges, and `math.inf` when it diverges.
```python starter
def p_integral(p):
    return 1 / (p - 1)
```
```python solution
def p_integral(p):
    return 1 / (p - 1) if p > 1 else math.inf
```
```python test
assert abs(p_integral(2) - 1) < 1e-12, "1/x^2 has area 1 beyond x = 1."
assert abs(p_integral(1.01) - 100) < 1e-9, "Barely above 1: converges, to 100."
assert p_integral(0.5) == math.inf, "p below 1: the area is infinite, not negative."
try:
    _r = p_integral(1)
except ZeroDivisionError:
    _r = None
assert _r == math.inf, "p = 1: ln x grows without bound."
"SUCCESS: You applied the p-test."
```
Hint: The formula 1/(p − 1) is only valid when p > 1. For p ≤ 1 the antiderivative grows without bound, so return infinity.
:::

## 2. Integrands that blow up, and Gabriel's horn

The other kind of improper integral has a finite interval but an integrand that becomes infinite, such as 1/√x at x = 0. Again it is defined as a limit: ∫₀¹ f = lim_{ε→0⁺} ∫_ε¹ f. Here the p-test runs the other way: ∫₀¹ x^{−p} dx converges exactly when p < 1, to 1/(1 − p). So 1/√x has finite area near 0 (area 2), while 1/x and 1/x² do not.

Combining both kinds gives a famous paradox. Spin y = 1/x for x ≥ 1 about the x-axis to make **Gabriel's horn**, an infinitely long trumpet. Its volume, π∫₁^∞ 1/x² dx = π, is finite. Its surface area, 2π∫₁^∞ (1/x)√(1 + 1/x⁴) dx, is larger than 2π∫₁^∞ 1/x dx, which diverges. So the horn could be filled with π cubic units of paint, yet its inside surface could never be painted. The resolution is that a "coat" of paint has a thickness, and the horn becomes thinner than any coat.

::: math
\[ \int_0^1 \frac{dx}{x^p} = \begin{cases} \dfrac{1}{1 - p} & p < 1 \\ \infty & p \ge 1 \end{cases}, \qquad V = \pi\int_1^\infty \frac{dx}{x^2} = \pi, \qquad S = 2\pi\int_1^\infty \frac1x\sqrt{1 + \frac{1}{x^4}}\,dx = \infty \]
In code: compute ∫_ε¹ x^{−p} dx for shrinking ε with p = ½ and p = 1, then the horn's volume and surface area out to lengths L = 10, 10³ and 10⁶.
:::

Predict before running: as the horn gets longer, how fast does its surface area grow?

```python type
for p in (0.5, 1.0):
    vals = []
    for eps in (1e-2, 1e-4, 1e-8):
        vals.append(-math.log(eps) if p == 1 else (1 - eps ** (1 - p)) / (1 - p))
    print(f"p = {p}: integral from eps = 1e-2, 1e-4, 1e-8 to 1: " + ", ".join(f"{v:.4f}" for v in vals))
for L in (10, 1e3, 1e6):
    V = math.pi * (1 - 1 / L)
    S = 2 * math.pi * quad(lambda s: math.sqrt(1 + s ** -4) / s, 1, L, limit=200)[0]
    print(f"horn of length {L:>9.0f}: volume {V:.6f} (limit pi = {math.pi:.6f}), surface area {S:.4f}, 2 pi ln L = {2 * math.pi * math.log(L):.4f}")
```

```output
p = 0.5: integral from eps = 1e-2, 1e-4, 1e-8 to 1: 1.8000, 1.9800, 1.9998
p = 1.0: integral from eps = 1e-2, 1e-4, 1e-8 to 1: 4.6052, 9.2103, 18.4207
horn of length        10: volume 2.827433 (limit pi = 3.141593), surface area 15.1774, 2 pi ln L = 14.4676
horn of length      1000: volume 3.138451 (limit pi = 3.141593), surface area 44.1127, 2 pi ln L = 43.4027
horn of length   1000000: volume 3.141590 (limit pi = 3.141593), surface area 87.5154, 2 pi ln L = 86.8054
```

For p = ½ the integrals approach 2 as ε shrinks; for p = 1 they grow like ln(1/ε), about 18.4 at ε = 10⁻⁸, without limit. The horn's volume approaches π, already 99.9% of it at length 1000, while its surface area keeps growing like 2π ln L, by about 14.5 every time the horn gets 10 times longer.

::: challenge Gabriel's horn [medium]
Write `horn(L)` returning the pair (volume, surface area) of the horn made by spinning y = 1/x, 1 ≤ x ≤ L, about the x-axis. Use the exact formula for the volume and `quad` for the surface area, including the √(1 + 1/x⁴) factor.
```python starter
def horn(L):
    return math.pi * (1 - 1 / L), 2 * math.pi * math.log(L)
```
```python solution
def horn(L):
    V = math.pi * (1 - 1 / L)
    S = 2 * math.pi * quad(lambda s: math.sqrt(1 + s ** -4) / s, 1, L, limit=200)[0]
    return V, S
```
```python test
_V, _S = horn(2)
assert abs(_V - math.pi / 2) < 1e-12, "Volume out to x = 2: pi (1 - 1/2)."
assert abs(_S - 2 * math.pi * quad(lambda s: math.sqrt(1 + s ** -4) / s, 1, 2)[0]) < 1e-8, "The slant factor sqrt(1 + 1/x^4) matters near x = 1."
_V2, _S2 = horn(1e4)
assert _V2 < math.pi and _S2 > 2 * math.pi * math.log(1e4), "Volume stays below pi while the area exceeds 2 pi ln L."
"SUCCESS: You computed a finite volume and an unbounded area."
```
Hint: A surface of revolution has area 2π∫y√(1 + y′²) dx. With y = 1/x, y′ = −1/x², so the factor is √(1 + 1/x⁴), which is not 1.
:::

## 3. Deciding convergence by comparison

Most improper integrals have no antiderivative to take a limit of. **Comparison** decides convergence anyway. If 0 ≤ f(x) ≤ g(x) and ∫g converges, so does ∫f: a smaller positive area cannot be infinite. If f ≥ g ≥ 0 and ∫g diverges, so does ∫f. The **limit comparison test** is often easier: if f(x)/g(x) tends to a positive finite number as x → ∞, the two integrals converge or diverge together, since far out f behaves like a constant times g.

For example, e^{−x²} ≤ e^{−x} for x ≥ 1, so ∫₁^∞ e^{−x²} converges, which is why the bell curve has a finite total area. The integral of (x + 3)/(x³ + 1) behaves like 1/x² far out (the ratio tends to 1), so it converges. And ∫ dx/√(x² + 1) behaves like 1/x, so it diverges. The method is to look at how the integrand behaves near the trouble spot and compare with xᵖ.

::: math
\[ 0 \le f \le g,\ \int g < \infty \Rightarrow \int f < \infty; \qquad \lim_{x\to\infty} \frac{f(x)}{g(x)} = c \in (0, \infty) \Rightarrow \int f,\ \int g \text{ converge or diverge together} \]
In code: for e^{−x²}, (x + 3)/(x³ + 1) and 1/√(x² + 1) on [1, ∞), print the ratio to the comparison function far out, and the integral up to X = 10, 10³ and 10⁵.
:::

Predict before running: does ∫₁^∞ dx/√(x² + 1) converge?

```python type
cases = [
    ("exp(-x^2)", lambda s: math.exp(-s * s), lambda s: math.exp(-s), "exp(-x)"),
    ("(x+3)/(x^3+1)", lambda s: (s + 3) / (s ** 3 + 1), lambda s: 1 / s ** 2, "1/x^2"),
    ("1/sqrt(x^2+1)", lambda s: 1 / math.sqrt(s * s + 1), lambda s: 1 / s, "1/x"),
]
for name, f, g, gname in cases:
    ratio = f(1e4) / g(1e4) if name != "exp(-x^2)" else f(5) / g(5)
    vals = [quad(f, 1, X, limit=500)[0] for X in (10, 1e3, 1e5)]
    print(f"{name:14s}: ratio to {gname} far out {ratio:.4g}; integral to 10, 1e3, 1e5: " + ", ".join(f"{v:.6f}" for v in vals))
print(f"exact: integral of exp(-x^2) from 1 to infinity = {math.sqrt(math.pi) / 2 * math.erfc(1):.6f}")
```

```output
exp(-x^2)     : ratio to exp(-x) far out 2.061e-09; integral to 10, 1e3, 1e5: 0.139403, 0.139403, 0.000000
(x+3)/(x^3+1) : ratio to 1/x^2 far out 1; integral to 10, 1e3, 1e5: 1.841332, 1.955300, 1.956291
1/sqrt(x^2+1) : ratio to 1/x far out 1; integral to 10, 1e3, 1e5: 2.116849, 6.719529, 11.324699
exact: integral of exp(-x^2) from 1 to infinity = 0.139403
```

For e^{−x²} the ratio to e^{−x} is tiny far out and the integral settles at 0.139403 almost immediately. The value 0 reported for X = 10⁵ is `quad` failing, not the integral changing: spread over such a long interval, none of its samples land in the narrow region near x = 1 that holds all the area, the trap from [the definite integral](#/notebook-lab?lesson=math-the-definite-integral). When the trouble is at infinity, integrate to `np.inf` or cut off where the tail is known to be negligible. For (x + 3)/(x³ + 1) the ratio to 1/x² is 1, and the integrals settle, as the comparison predicts. For 1/√(x² + 1) the ratio to 1/x is 1, so it diverges like ln X: the integral keeps growing by about 4.6 for every hundredfold increase in X.

## 4. Converging by cancellation: sin x / x

Some integrals converge only because positive and negative parts cancel. The **Dirichlet integral** ∫₀^∞ (sin x)/x dx equals π/2, a classic result. The integrand decays only like 1/x, too slowly for absolute convergence: ∫₀^∞ |sin x|/x dx diverges, since each hump of |sin x|/x has area about 2/(kπ), and those areas form the harmonic series. The signed integral converges because successive humps alternate in sign and shrink. This is **conditional convergence**.

Such integrals are delicate numerically. The partial integrals ∫₀^X oscillate around π/2 with amplitude about 1/X, so stopping at an arbitrary X gives an error of that size. Library routines may fail or warn on an infinite oscillating interval. Special functions help: the sine integral Si(X) = ∫₀^X (sin t)/t dt is built into SciPy, and the integral sin x/x matters in signal processing, as the frequency response of an ideal filter.

::: math
\[ \int_0^\infty \frac{\sin x}{x}\,dx = \frac\pi2, \qquad \int_{k\pi}^{(k+1)\pi} \frac{|\sin x|}{x}\,dx \approx \frac{2}{k\pi} \;\Rightarrow\; \int_0^\infty \frac{|\sin x|}{x}\,dx = \infty, \qquad \operatorname{Si}(X) = \int_0^X \frac{\sin t}{t}\,dt \]
In code: compute Si(X) for growing X with SciPy and compare with π/2, then add up the areas of the humps of |sin x|/x up to 10, 100 and 1000 humps.
:::

Predict before running: does Si(X) approach π/2 from above, from below, or alternately?

```python type
for X in (5, 10, 50, 100, 1000, 10000):
    si, _ = sici(X)
    print(f"Si({X}) = {si:.6f}, minus pi/2 = {si - math.pi / 2:+.2e}, 1/X = {1 / X:.1e}")
for humps in (10, 100, 1000):
    area = sum(quad(lambda s: abs(math.sin(s)) / s if s else 1.0, k * math.pi, (k + 1) * math.pi)[0] for k in range(humps))
    print(f"area of |sin x|/x over the first {humps:4d} humps: {area:.4f}  (2/pi ln({humps}) + 1.84 = {2 / math.pi * math.log(humps) + 1.84:.4f})")
```

```output
Si(5) = 1.549931, minus pi/2 = -2.09e-02, 1/X = 2.0e-01
Si(10) = 1.658348, minus pi/2 = +8.76e-02, 1/X = 1.0e-01
Si(50) = 1.551617, minus pi/2 = -1.92e-02, 1/X = 2.0e-02
Si(100) = 1.562225, minus pi/2 = -8.57e-03, 1/X = 1.0e-02
Si(1000) = 1.570233, minus pi/2 = -5.63e-04, 1/X = 1.0e-03
Si(10000) = 1.570892, minus pi/2 = +9.52e-05, 1/X = 1.0e-04
area of |sin x|/x over the first   10 humps: 3.3077  (2/pi ln(10) + 1.84 = 3.3059)
area of |sin x|/x over the first  100 humps: 4.7734  (2/pi ln(100) + 1.84 = 4.7717)
area of |sin x|/x over the first 1000 humps: 6.2393  (2/pi ln(1000) + 1.84 = 6.2376)
```

Si(X) swings around π/2 ≈ 1.570796, sometimes above and sometimes below, with an error no bigger than about 1/X. The areas of the humps of |sin x|/x keep growing, by about 1.47 (that is, (2/π) ln 10) every tenfold increase in the number of humps, following (2/π) ln n + 1.84: the harmonic series in disguise. Without the signs the area is infinite; with them it is exactly π/2.

## 5. Heavy tails: when averages do not exist

In probability, the mean of a distribution with density f is the improper integral ∫x f(x) dx, and its variance involves ∫x² f(x) dx. For most distributions in textbooks they converge, but not for all. The **Cauchy distribution**, with density 1/(π(1 + x²)), has a perfectly good total probability of 1, but ∫|x|/(π(1 + x²)) dx behaves like ∫1/x and diverges. It has no mean at all.

This has a startling consequence. For ordinary data, the average of n samples settles down as n grows (the law of large numbers). For Cauchy data, it never does: an occasional enormous sample drags the average away, and the average of a million Cauchy samples is no more reliable than a single sample. Heavy-tailed data appears in practice, in the sizes of insurance claims, file sizes, financial returns in a crash, and the ratio of two noisy measurements. The median, which does not need any integral to converge, remains a reliable summary.

::: math
\[ \int_{-\infty}^\infty \frac{dx}{\pi(1 + x^2)} = 1, \qquad \int_{-\infty}^\infty \frac{|x|\,dx}{\pi(1 + x^2)} = \infty, \qquad \frac{|x|}{1 + x^2} \sim \frac{1}{|x|} \]
In code: check the Cauchy density's total probability and the growth of ∫₋ₓˣ |x| f(x) dx, then compare running means and medians of a million normal and a million Cauchy samples.
:::

Predict before running: after a million Cauchy samples, how close is the running mean to 0, the centre of the distribution?

```python type
dens = lambda s: 1 / (math.pi * (1 + s * s))
print(f"total probability: {quad(dens, -np.inf, np.inf)[0]:.6f}")
for X in (10, 1e3, 1e6):
    print(f"integral of |x| f(x) over [-{X:.0e}, {X:.0e}]: {2 * quad(lambda s: s * dens(s), 0, X, limit=200)[0]:.4f}")
rng = np.random.default_rng(5)
normal = rng.normal(0, 1, 1_000_000)
cauchy = rng.standard_cauchy(1_000_000)
for n in (100, 10_000, 1_000_000):
    print(f"n = {n:>9,}: normal mean {normal[:n].mean():+.4f}, Cauchy mean {cauchy[:n].mean():+.4f}, Cauchy median {np.median(cauchy[:n]):+.4f}")
running = np.cumsum(cauchy) / np.arange(1, cauchy.size + 1)
plt.semilogx(np.arange(1, cauchy.size + 1), running); plt.axhline(0, color="gray")
plt.xlabel("number of samples"); plt.ylabel("running mean of Cauchy samples"); plt.show()
```

```output
total probability: 1.000000
integral of |x| f(x) over [-1e+01, 1e+01]: 1.4690
integral of |x| f(x) over [-1e+03, 1e+03]: 4.3976
integral of |x| f(x) over [-1e+06, 1e+06]: 8.7952
n =       100: normal mean -0.2240, Cauchy mean -0.0110, Cauchy median -0.1008
n =    10,000: normal mean +0.0216, Cauchy mean -0.3503, Cauchy median +0.0228
n = 1,000,000: normal mean +0.0014, Cauchy mean +20.9659, Cauchy median +0.0015
```

The density integrates to 1, but the integral for the mean grows like (2/π) ln X without limit. The normal sample means close in on 0 steadily, to about 0.001 after a million samples. The Cauchy means wander, and the plot shows sudden jumps whenever a huge sample arrives: after a million samples the mean is about 21, much further from 0 than after a hundred samples. The Cauchy median, by contrast, is within about 0.002 of 0.

::: challenge How far to integrate [medium]
For p > 1, the tail ∫_X^∞ x^{−p} dx equals X^{1−p}/(p − 1). Write `cutoff(p, eps)` returning the smallest X ≥ 1 for which the tail is at most eps, so that integrating from 1 to X gives the full integral within eps.
```python starter
def cutoff(p, eps):
    return 1 / eps
```
```python solution
def cutoff(p, eps):
    return max(1.0, (1 / (eps * (p - 1))) ** (1 / (p - 1)))
```
```python test
assert abs(cutoff(2, 1e-3) - 1000) < 1e-6, "For 1/x^2 the tail beyond X is 1/X."
assert abs(cutoff(3, 1e-6) / math.sqrt(5e5) - 1) < 1e-9, "For 1/x^3 the tail is 1/(2X^2)."
_X = cutoff(1.5, 1e-2)
assert abs(_X ** (-0.5) / 0.5 - 1e-2) < 1e-12, "For p = 1.5 the tail 2/sqrt(X) must equal eps at the cutoff."
assert cutoff(2, 5) == 1.0, "A loose tolerance needs no cutoff beyond 1."
"SUCCESS: You chose where to stop an infinite integral."
```
Hint: Solve X^{1−p}/(p − 1) = eps for X: X = (1/(eps(p − 1)))^{1/(p − 1)}. Never return less than 1.
:::

## Reference: improper integrals

- ∫ₐ^∞ f = lim_{X→∞} ∫ₐ^X f; ∫₀¹ f = lim_{ε→0⁺} ∫_ε¹ f when f blows up at 0.
- p-test: ∫₁^∞ x^{−p} converges iff p > 1 (to 1/(p − 1)); ∫₀¹ x^{−p} converges iff p < 1 (to 1/(1 − p)).
- Gabriel's horn: volume π, surface area infinite.
- Comparison and limit comparison with xᵖ or e^{−x} decide convergence without antiderivatives.
- ∫₀^∞ sin x/x = π/2 converges conditionally; |sin x|/x diverges.
- Cauchy distribution: total probability 1, no mean; sample means never settle, medians do.

As a transfer task, the Pareto distribution of insurance claim sizes has density f(x) = α xₘ^α / x^{α+1} for x ≥ xₘ. For xₘ = 1000 and α = 1.5, 2.5 and 3.5, decide with the p-test which have a finite mean and which a finite variance, compute those that exist, and simulate 100,000 claims for each to see how the sample means and variances behave. The next lesson begins infinite processes of another kind: convergence of sequences.
