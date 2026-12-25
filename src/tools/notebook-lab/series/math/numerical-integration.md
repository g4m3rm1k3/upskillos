# Numerical integration: trapezoid and Simpson

Most integrals met in practice cannot be done with formulas: the perimeter of an ellipse, the energy in a measured signal, the area under a curve known only from a spreadsheet of readings. They are computed from samples, as weighted sums of function values. The simplest weights give the trapezoid rule; cleverer ones give Simpson's rule, which is exact for cubics. Better still, the errors of these rules follow such regular patterns that they can be predicted and cancelled, turning a crude estimate into one accurate to the last digit.

[Accumulation](#/notebook-lab?lesson=math-accumulation) introduced the trapezoid rule and Simpson's formula, and [Riemann sums](#/notebook-lab?lesson=math-riemann-sums) predicted the error of each rectangle rule. This lesson treats the rules as a family: Simpson's rule as a blend that cancels errors, Richardson extrapolation and Romberg integration, the surprising accuracy of the trapezoid rule for periodic functions, integrating noisy and unevenly spaced data, and why high order stops helping when the integrand is not smooth.

Prerequisites: [Riemann sums](#/notebook-lab?lesson=math-riemann-sums), [the definite integral](#/notebook-lab?lesson=math-the-definite-integral) and [linear approximation](#/notebook-lab?lesson=math-linear-approximation). Run the demos in order: the first one imports the libraries the rest use.

## 1. Simpson's rule as a blend of two errors

The trapezoid rule T, with straight lines between samples, and the midpoint rule M both have errors proportional to h², but with opposite signs, the trapezoid error being about twice as large: T's error is about +(h²/12)(f′(b) − f′(a)) and M's about −(h²/24)(f′(b) − f′(a)). For a function that curves upward, the straight chords of the trapezoid rule lie above the curve and the midpoint rectangles fall short. Weighting M twice as heavily as T cancels the h² terms exactly: S = (T + 2M)/3. The result is **Simpson's rule**, the same as fitting a parabola through each pair of neighbouring strips, with weights 1, 4, 2, 4, …, 4, 1 times h/3.

Its error is proportional to h⁴, so halving the step divides the error by 16. And it has a bonus: a rule built to be exact for parabolas turns out to be exact for cubics too, because the cubic part of the error is odd about each strip's centre and cancels. Simpson's rule with a single pair of strips gives ∫₀² x³ dx = 4 exactly.

::: math
\[ T \approx I + \frac{h^2}{12}\big(f'(b) - f'(a)\big), \qquad M \approx I - \frac{h^2}{24}\big(f'(b) - f'(a)\big), \qquad S = \frac{T + 2M}{3} = I + O(h^4) \]
In code: for ∫₀¹ eˣ dx, compute T, M and (T + 2M)/3 for n = 4, 8, 16 and 32, compare the errors and their ratios when n doubles, and check that Simpson's rule is exact for x³ with one pair of strips.
:::

Predict before running: when n doubles, by what factor does the blended estimate's error shrink?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import quad, simpson

def trap(f, a, b, n):
    xs = np.linspace(a, b, n + 1)
    ys = f(xs)
    return (b - a) / n * (ys.sum() - (ys[0] + ys[-1]) / 2)

def mid(f, a, b, n):
    h = (b - a) / n
    return h * np.sum(f(a + (np.arange(n) + 0.5) * h))

exact = math.e - 1
prev = None
for n in (4, 8, 16, 32):
    T, M = trap(np.exp, 0, 1, n), mid(np.exp, 0, 1, n)
    S = (T + 2 * M) / 3
    errs = (T - exact, M - exact, S - exact)
    ratio = f", Simpson error ratio {prev / errs[2]:.1f}" if prev else ""
    print(f"n = {n:2d}: trapezoid error {errs[0]:+.2e}, midpoint {errs[1]:+.2e}, blend (T + 2M)/3 {errs[2]:+.2e}{ratio}")
    prev = errs[2]
xs = np.linspace(0, 2, 3)
print(f"Simpson for x^3 on [0, 2] with one pair of strips: {(xs[1] - xs[0]) / 3 * (xs[0] ** 3 + 4 * xs[1] ** 3 + xs[2] ** 3)}, scipy.integrate.simpson {simpson(xs ** 3, x=xs)}")
```

```output
n =  4: trapezoid error +8.94e-03, midpoint -4.47e-03, blend (T + 2M)/3 +2.33e-06
n =  8: trapezoid error +2.24e-03, midpoint -1.12e-03, blend (T + 2M)/3 +1.46e-07, Simpson error ratio 16.0
n = 16: trapezoid error +5.59e-04, midpoint -2.80e-04, blend (T + 2M)/3 +9.10e-09, Simpson error ratio 16.0
n = 32: trapezoid error +1.40e-04, midpoint -6.99e-05, blend (T + 2M)/3 +5.69e-10, Simpson error ratio 16.0
Simpson for x^3 on [0, 2] with one pair of strips: 4.0, scipy.integrate.simpson 4.0
```

The trapezoid errors are positive and twice the size of the negative midpoint errors, so the blend cancels them: at n = 4 its error is already about 2 × 10⁻⁶, and each doubling of n divides it by 16, the h⁴ behaviour. With n = 32 the blend is accurate to about 6 × 10⁻¹⁰, while the trapezoid rule is still off in the fourth decimal. Simpson's rule with three points gives exactly 4 for x³, one degree more than it was designed for.

::: challenge Simpson from trapezoid and midpoint [easy]
Write `simpson_blend(f, a, b, n)` returning (T + 2M)/3, where T is the trapezoid rule and M the midpoint rule with n strips each. Use the functions `trap` and `mid` from the demo.
```python starter
def simpson_blend(f, a, b, n):
    return (trap(f, a, b, n) + mid(f, a, b, n)) / 2
```
```python solution
def simpson_blend(f, a, b, n):
    return (trap(f, a, b, n) + 2 * mid(f, a, b, n)) / 3
```
```python test
assert abs(simpson_blend(np.exp, 0, 1, 16) - (math.e - 1)) < 1e-8, "The blend cancels the h^2 errors: error about 1e-9 with 16 strips."
assert abs(simpson_blend(lambda t: t ** 3 - 2 * t, -1, 3, 1) - 12.0) < 1e-12, "Exact for cubics, even with a single strip."
assert abs(simpson_blend(np.sin, 0, math.pi, 8) - 2) < 1e-4, "sin on [0, pi]."
"SUCCESS: You built Simpson's rule by cancelling errors."
```
Hint: The trapezoid error is about −2 times the midpoint error, so M must count twice: (T + 2M)/3.
:::

## 2. Richardson extrapolation and Romberg integration

The trapezoid rule's error is not just roughly proportional to h²: for smooth f it has a full expansion in even powers, T(h) = I + c₁h² + c₂h⁴ + c₃h⁶ + …. That regularity can be exploited without knowing the c's. Combining T(h) and T(h/2) as (4T(h/2) − T(h))/3 cancels the h² term; this **Richardson extrapolation** gives exactly Simpson's rule. Repeating the trick on the results, with weights 16 and then 64, cancels h⁴, then h⁶, and so on.

The resulting triangle of estimates is **Romberg integration**. Its first column is the trapezoid rule with 1, 2, 4, 8, … strips, and each later column extrapolates the one before. With a few dozen function values it can reach full double precision for smooth functions. The same idea, estimating a limit from a sequence by cancelling its known error terms, is used for derivatives, for solving differential equations, and wherever a computation's error behaves predictably.

::: math
\[ T(h) = I + c_1 h^2 + c_2 h^4 + \cdots, \qquad R_{k,j} = \frac{4^j R_{k,j-1} - R_{k-1,j-1}}{4^j - 1}, \qquad R_{k,0} = T\big(h/2^k\big) \]
In code: build the Romberg table for ∫₀^π sin x dx and for ∫₁² dx/x = ln 2 with up to 6 levels, print the errors along the table's diagonal, and count the function values used.
:::

Predict before running: with 33 samples (32 strips), how accurate is the last Romberg estimate of ln 2?

```python type
def romberg_table(f, a, b, levels):
    R = [[trap(f, a, b, 1)]]
    for k in range(1, levels + 1):
        row = [trap(f, a, b, 2 ** k)]
        for j in range(1, k + 1):
            row.append((4 ** j * row[j - 1] - R[k - 1][j - 1]) / (4 ** j - 1))
        R.append(row)
    return R

for name, f, a, b, exact in (("sin on [0, pi]", np.sin, 0, math.pi, 2.0), ("1/x on [1, 2]", lambda t: 1 / t, 1, 2, math.log(2))):
    R = romberg_table(f, a, b, 5)
    print(name)
    for k, row in enumerate(R):
        print(f"  {2 ** k + 1:2d} samples: trapezoid error {row[0] - exact:+.2e}, best (diagonal) error {row[-1] - exact:+.2e}")
```

```output
sin on [0, pi]
   2 samples: trapezoid error -2.00e+00, best (diagonal) error -2.00e+00
   3 samples: trapezoid error -4.29e-01, best (diagonal) error +9.44e-02
   5 samples: trapezoid error -1.04e-01, best (diagonal) error -1.43e-03
   9 samples: trapezoid error -2.58e-02, best (diagonal) error +5.55e-06
  17 samples: trapezoid error -6.43e-03, best (diagonal) error -5.41e-09
  33 samples: trapezoid error -1.61e-03, best (diagonal) error +1.32e-12
1/x on [1, 2]
   2 samples: trapezoid error +5.69e-02, best (diagonal) error +5.69e-02
   3 samples: trapezoid error +1.52e-02, best (diagonal) error +1.30e-03
   5 samples: trapezoid error +3.88e-03, best (diagonal) error +2.74e-05
   9 samples: trapezoid error +9.75e-04, best (diagonal) error +2.97e-07
  17 samples: trapezoid error +2.44e-04, best (diagonal) error +1.36e-09
  33 samples: trapezoid error +6.10e-05, best (diagonal) error +2.35e-12
```

For both integrals, the trapezoid column improves only fourfold per level, while the diagonal improves dramatically. With 33 samples the trapezoid rule is accurate to about 6 × 10⁻⁵ for ln 2, and the Romberg diagonal to about 2 × 10⁻¹², from the very same samples. For sin x on [0, π] the diagonal reaches about 10⁻¹², while the trapezoid column is still off in the third decimal.

::: challenge Romberg integration [medium]
Write `romberg(f, a, b, levels)` returning the final diagonal entry R_{levels,levels} of the Romberg table: start from trapezoid estimates with 1, 2, 4, …, 2^levels strips and extrapolate with R_{k,j} = (4ʲR_{k,j−1} − R_{k−1,j−1})/(4ʲ − 1).
```python starter
def romberg(f, a, b, levels):
    return trap(f, a, b, 2 ** levels)
```
```python solution
def romberg(f, a, b, levels):
    prev = [trap(f, a, b, 1)]
    for k in range(1, levels + 1):
        row = [trap(f, a, b, 2 ** k)]
        for j in range(1, k + 1):
            row.append((4 ** j * row[j - 1] - prev[j - 1]) / (4 ** j - 1))
        prev = row
    return prev[-1]
```
```python test
assert abs(romberg(np.exp, 0, 1, 5) - (math.e - 1)) < 1e-13, "e^x: five levels reach full precision."
assert abs(romberg(lambda t: 1 / t, 1, 2, 5) - math.log(2)) < 1e-11, "ln 2 from 33 samples."
assert abs(romberg(lambda t: 1 / (1 + t * t), 0, 1, 6) - math.pi / 4) < 1e-12, "pi/4 from 65 samples."
"SUCCESS: You extrapolated the trapezoid rule to high accuracy."
```
Hint: Keep the previous row. Each new row starts with a trapezoid value, and entry j combines the row's entry j − 1 with the previous row's entry j − 1.
:::

## 3. The periodic surprise

For a smooth **periodic** function integrated over a whole period, the trapezoid rule is far better than h²: its error falls faster than any power of h, typically exponentially. The reason is in the error expansion: its coefficients cₖ are multiples of the differences f^{(2k−1)}(b) − f^{(2k−1)}(a), the derivatives at the two ends. Over a full period every derivative matches at the ends, so every term vanishes. The error that remains comes from the function's finest wiggles, the high Fourier harmonics, which are tiny for smooth functions.

The perimeter of an ellipse is a classic example: it has no elementary formula and is given by ∫₀^{2π} √(a² sin²t + b² cos²t) dt, a smooth periodic integrand. With a dozen or two samples the trapezoid rule finds the perimeter to full precision, while Simpson's rule, whose weights 4, 2, 4, 2 break the symmetry, does worse. Engineers computing averages over a rotation and signal processors computing Fourier coefficients rely on this, which is why the plain trapezoid rule sits inside the fast Fourier transform.

::: math
\[ T(h) - I = \sum_k c_k h^{2k}, \qquad c_k \propto f^{(2k-1)}(b) - f^{(2k-1)}(a) = 0 \text{ for a full period}, \qquad P = \int_0^{2\pi} \sqrt{a^2\sin^2 t + b^2\cos^2 t}\,dt \]
In code: compute the perimeter of an ellipse with a = 3, b = 1 using the trapezoid rule and Simpson's rule with n = 4, 8, 16, 32 and 64, and compare with a high-accuracy `quad` value.
:::

Predict before running: which rule wins here, the trapezoid rule or Simpson's?

```python type
a_ax, b_ax = 3.0, 1.0
g = lambda t: np.sqrt(a_ax ** 2 * np.sin(t) ** 2 + b_ax ** 2 * np.cos(t) ** 2)
P = quad(g, 0, 2 * math.pi, epsabs=1e-13, epsrel=1e-13, limit=200)[0]
print(f"perimeter of the ellipse a = 3, b = 1: {P:.14f}")
for n in (4, 8, 16, 32, 64):
    xs = np.linspace(0, 2 * math.pi, n + 1)
    T = trap(g, 0, 2 * math.pi, n)
    S = simpson(g(xs), x=xs)
    print(f"n = {n:2d}: trapezoid error {abs(T - P):.2e}, Simpson error {abs(S - P):.2e}")
```

```output
perimeter of the ellipse a = 3, b = 1: 13.36489322055526
n =  4: trapezoid error 7.99e-01, Simpson error 1.30e+00
n =  8: trapezoid error 5.69e-02, Simpson error 1.90e-01
n = 16: trapezoid error 1.14e-03, Simpson error 1.74e-02
n = 32: trapezoid error 1.52e-06, Simpson error 3.80e-04
n = 64: trapezoid error 8.05e-12, Simpson error 5.07e-07
```

The trapezoid rule's error collapses as n grows, from about 10⁻³ at n = 16 to about 10⁻¹¹ at n = 64, faster than any fixed power of h. Simpson's rule, normally the better rule, now trails behind. Since S_n = (4T_n − T_{n/2})/3, its error is dominated by a third of the error of the coarser trapezoid estimate T_{n/2}, so it is always about one doubling behind: at n = 64 its error, 5 × 10⁻⁷, is a third of the trapezoid error at n = 32. Ramanujan's approximate formula for the ellipse perimeter is famous, but with the trapezoid rule a computer needs only a few dozen square roots.

## 4. Measured data: uneven spacing and noise

Real data is often unevenly spaced (a logger that records when values change), and always noisy. The trapezoid rule handles uneven spacing directly, adding h_i(y_i + y_{i+1})/2 for each gap; `np.trapezoid` and `scipy.integrate.simpson` both accept the sample positions. Noise changes the picture more. Any rule is a weighted sum Σwᵢyᵢ, so if each reading has independent error with standard deviation σ, the integral's error from noise has standard deviation σ√(Σwᵢ²). For roughly equal weights h that is about σ(b − a)/√n, whichever rule is used. Once it dominates, a higher-order rule cannot help: it reduces the rule's error, not the measurement's. Worse, on an uneven grid Simpson's rule fits parabolas through unequal gaps, and where a short gap sits next to a long one its weights can become large, some of them negative, which magnifies the noise.

So for noisy data the trapezoid rule is usually enough, and more readings reduce the noise error, slowly, like 1/√n. For smooth, accurate data, Simpson's rule extracts far more from the same samples. Knowing which situation applies tells you whether to buy a better sensor, take more readings, or use a better formula.

::: math
\[ \int y\,dx \approx \sum_i h_i\,\frac{y_i + y_{i+1}}{2}, \qquad \text{noise error} = \sigma\sqrt{\textstyle\sum_i w_i^2} \approx \sigma\,\frac{b - a}{\sqrt n} \text{ for even weights} \]
In code: sample a flow rate q(t) = 5 + 3 sin(t/2) litres per minute on 0 ≤ t ≤ 20 at 41 random times, integrate with the trapezoid and Simpson rules, first without noise and then with reading noise of σ = 0.2, and compare with the exact volume; then print each rule's weights and its noise amplification √(Σwᵢ²).
:::

Predict before running: with noisy readings, will Simpson's rule beat the trapezoid rule?

```python type
rng = np.random.default_rng(11)
t = np.sort(np.concatenate(([0.0, 20.0], rng.uniform(0, 20, 39))))
q = lambda s: 5 + 3 * np.sin(s / 2)
exact_vol = 100 + 6 * (1 - math.cos(10))
clean = q(t)
noisy = clean + rng.normal(0, 0.2, t.size)
for label, y in (("clean", clean), ("noisy", noisy)):
    print(f"{label}: trapezoid error {np.trapezoid(y, t) - exact_vol:+.4f} L, Simpson error {simpson(y, x=t) - exact_vol:+.4f} L")
print(f"expected noise error size sigma (b - a)/sqrt(n) = {0.2 * 20 / math.sqrt(t.size):.3f} L")
w_trap = np.array([np.trapezoid(e, t) for e in np.eye(t.size)])
w_simp = np.array([simpson(e, x=t) for e in np.eye(t.size)])
print(f"weights: trapezoid from {w_trap.min():.3f} to {w_trap.max():.3f}; Simpson from {w_simp.min():.3f} to {w_simp.max():.3f}")
print(f"noise amplification sqrt(sum of w^2): trapezoid {np.sqrt(np.sum(w_trap ** 2)):.2f}, Simpson {np.sqrt(np.sum(w_simp ** 2)):.2f}")
```

```output
clean: trapezoid error -0.7049 L, Simpson error +0.0112 L
noisy: trapezoid error +0.1452 L, Simpson error +5.7407 L
expected noise error size sigma (b - a)/sqrt(n) = 0.625 L
weights: trapezoid from 0.012 to 1.288; Simpson from -41.594 to 42.391
noise amplification sqrt(sum of w^2): trapezoid 3.61, Simpson 59.94
```

With clean readings, Simpson's rule on the uneven grid is far more accurate than the trapezoid rule, about 0.01 L off against 0.7 L. With noise the trapezoid error stays below a litre, close to the predicted size, while Simpson's error jumps to almost 6 L. Its weights explain why: they range from about −42 to +42, against the trapezoid rule's positive weights of at most 1.3, so Simpson's rule magnifies reading noise about 17 times more. With noisy, irregular data, use the trapezoid rule and spend effort on more or better readings. The exact volume is about 111.03 L.

## 5. When order stops paying: non-smooth integrands

The error formulas assume the integrand is smooth. For ∫₀¹ √x dx = ⅔, the derivative is infinite at 0, and the expansion in powers of h² breaks down. The error is then dominated by the first strip, where √x behaves like a power of x, and both the trapezoid and Simpson rules converge only like h^{1.5}. Simpson's rule loses its h⁴ advantage, and Richardson extrapolation, which relies on the h² pattern, can even make things worse.

The cures are the ones from [substitution](#/notebook-lab?lesson=math-substitution): remove the singularity with a change of variable (x = u² makes √x · dx = 2u² du, a polynomial), split the interval at a kink, or let an adaptive routine concentrate samples where the function misbehaves. A useful habit is to measure the observed order by doubling n: if a rule that should give h⁴ gives h^{1.5}, the integrand is not as smooth as assumed.

::: math
\[ \int_0^1 \sqrt x\,dx = \frac23, \qquad \text{error} \approx C h^{1.5} \text{ for both rules}, \qquad p_{\text{observed}} = \log_2\frac{|E(h)|}{|E(h/2)|} \]
In code: compute trapezoid and Simpson errors for √x on [0, 1] with n = 8 to 512 and the observed orders, then repeat after the substitution x = u².
:::

Predict before running: what observed order will Simpson's rule show for √x?

```python type
exact_sq = 2 / 3
rows = []
for n in (8, 16, 32, 64, 128, 256, 512):
    xs = np.linspace(0, 1, n + 1)
    rows.append((n, abs(trap(np.sqrt, 0, 1, n) - exact_sq), abs(simpson(np.sqrt(xs), x=xs) - exact_sq), abs(simpson(2 * xs ** 2, x=xs) - exact_sq)))
for i, (n, eT, eS, eU) in enumerate(rows):
    orders = ""
    if i:
        pT, pS = math.log2(rows[i - 1][1] / eT), math.log2(rows[i - 1][2] / eS)
        orders = f"; observed orders: trapezoid {pT:.2f}, Simpson {pS:.2f}"
    print(f"n = {n:3d}: trapezoid error {eT:.2e}, Simpson error {eS:.2e}, Simpson after x = u^2: {eU:.1e}{orders}")
```

```output
n =   8: trapezoid error 8.54e-03, Simpson error 3.59e-03, Simpson after x = u^2: 0.0e+00
n =  16: trapezoid error 3.09e-03, Simpson error 1.27e-03, Simpson after x = u^2: 0.0e+00; observed orders: trapezoid 1.47, Simpson 1.50
n =  32: trapezoid error 1.11e-03, Simpson error 4.48e-04, Simpson after x = u^2: 1.1e-16; observed orders: trapezoid 1.48, Simpson 1.50
n =  64: trapezoid error 3.96e-04, Simpson error 1.59e-04, Simpson after x = u^2: 1.1e-16; observed orders: trapezoid 1.48, Simpson 1.50
n = 128: trapezoid error 1.41e-04, Simpson error 5.61e-05, Simpson after x = u^2: 1.1e-16; observed orders: trapezoid 1.49, Simpson 1.50
n = 256: trapezoid error 5.01e-05, Simpson error 1.98e-05, Simpson after x = u^2: 1.1e-16; observed orders: trapezoid 1.49, Simpson 1.50
n = 512: trapezoid error 1.78e-05, Simpson error 7.01e-06, Simpson after x = u^2: 1.1e-16; observed orders: trapezoid 1.49, Simpson 1.50
```

Both rules show an observed order close to 1.5, not 2 and 4: Simpson's rule is only a constant factor better than the trapezoid rule here. After the substitution x = u², the integrand 2u² is a polynomial and Simpson's rule is exact to rounding for every n. The habit of checking the observed order catches the problem at once.

::: challenge Simpson to a tolerance [medium]
Write `simpson_to_tol(f, a, b, tol)` that starts with n = 2 strips and doubles n until the estimated error |S_{2n} − S_n|/15 is below `tol`, then returns `(S_2n + (S_2n − S_n)/15, 2 * n)`, the extrapolated value and the number of strips used. Use `scipy.integrate.simpson` on n + 1 equally spaced samples for S_n. Stop doubling after n reaches 2²⁰.
```python starter
def simpson_to_tol(f, a, b, tol):
    xs = np.linspace(a, b, 3)
    return simpson(f(xs), x=xs), 2
```
```python solution
def simpson_to_tol(f, a, b, tol):
    def S(n):
        xs = np.linspace(a, b, n + 1)
        return simpson(f(xs), x=xs)
    n, s_n = 2, S(2)
    while True:
        s_2n = S(2 * n)
        if abs(s_2n - s_n) / 15 < tol or n >= 2 ** 20:
            return s_2n + (s_2n - s_n) / 15, 2 * n
        n, s_n = 2 * n, s_2n
```
```python test
_v, _n = simpson_to_tol(np.exp, 0, 1, 1e-10)
assert abs(_v - (math.e - 1)) < 1e-10 and _n <= 256, "e^x: a few doublings reach 1e-10."
_v, _n = simpson_to_tol(lambda t: np.cos(10 * t), 0, 2, 1e-9)
assert abs(_v - math.sin(20) / 10) < 1e-9, "An oscillating integrand needs more strips but still converges."
_v, _ = simpson_to_tol(np.sqrt, 0, 1, 1e-6)
assert abs(_v - 2 / 3) < 1e-5, "Even sqrt x gets there, more slowly."
"SUCCESS: You chose the number of strips from an error estimate."
```
Hint: Simpson's error falls 16-fold when n doubles, so S_{2n} − S_n is about 15 times the error of S_{2n}. Keep the previous estimate to compare with the next.
:::

## Reference: numerical integration

- Trapezoid T: error ≈ −(h²/12)(f′(b) − f′(a)); midpoint M: ≈ +(h²/24)(f′(b) − f′(a)).
- Simpson S = (T + 2M)/3, weights 1, 4, 2, …, 4, 1 times h/3: error O(h⁴), exact for cubics.
- Richardson: (4T(h/2) − T(h))/3; Romberg repeats with weights 4ʲ to cancel h², h⁴, h⁶, ….
- Smooth periodic functions over a full period: the trapezoid rule converges exponentially.
- Data: trapezoid with uneven spacing; noise error ≈ σ(b − a)/√n, independent of the rule.
- Non-smooth integrands lower the observed order; measure it by doubling n, then substitute or split.

As a transfer task, a ship's hull cross-section has half-widths (in metres) 0, 2.1, 3.4, 4.0, 4.2, 4.0, 3.3, 2.0 and 0 measured at stations 5 m apart along its length. Estimate the area of the waterplane (twice the integral of the half-widths) with the trapezoid and Simpson rules, estimate the error from the difference, and explain which you would report and why. The next lesson uses integrals to compute physical quantities: work and fluid force.
