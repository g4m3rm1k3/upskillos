# Taylor error bounds and small-angle approximations

An engineer replaces sin θ by θ in a design formula. Up to what angle is that safe? A library that computes sin to 16 digits uses a Taylor polynomial. How does it know which degree is enough, without comparing against a true value it does not have? A mathematician wants to prove that the first 20 digits of e are right. Each needs the same thing: not just an approximation, but a **guarantee** of how far off it can be. Taylor's theorem provides it, in the form of a remainder term.

[Taylor series](#/notebook-lab?lesson=math-taylor-series) built polynomials that match a function's derivatives. This lesson bounds the error of stopping: the Lagrange form of the remainder, choosing the degree that guarantees a target accuracy, the ranges where the small-angle approximations for sin, cos and tan are good to 1%, when the bounds are cautious and why, and how a bound turns a computation into a proof.

Prerequisites: [Taylor series](#/notebook-lab?lesson=math-taylor-series) and [linear approximation](#/notebook-lab?lesson=math-linear-approximation). Run the demos in order: the first one imports the libraries the rest use.

## 1. The remainder term

Taylor's theorem says exactly what is left over. If Pₙ is the degree-n Taylor polynomial of f at a, then f(x) = Pₙ(x) + Rₙ(x), and for some point c between a and x the **remainder** is Rₙ(x) = f⁽ⁿ⁺¹⁾(c)(x − a)ⁿ⁺¹/(n + 1)!. This is the Lagrange form: the remainder looks like the next term of the series, but with the derivative evaluated at an unknown point c instead of at a. For n = 0 it is the mean value theorem.

The unknown c is no obstacle to a bound. If |f⁽ⁿ⁺¹⁾| ≤ M everywhere between a and x, then |Rₙ(x)| ≤ M|x − a|ⁿ⁺¹/(n + 1)!. For eˣ at x = 1 every derivative is eᶜ ≤ e < 3, so the error after degree n is below 3/(n + 1)!. That guarantee needs no knowledge of the true value, which is exactly what a computation needs.

::: math
\[ f(x) = \sum_{k=0}^{n} \frac{f^{(k)}(a)}{k!}(x - a)^k + R_n(x), \qquad R_n(x) = \frac{f^{(n+1)}(c)}{(n+1)!}(x - a)^{n+1}, \qquad |R_n(x)| \le \frac{M\,|x - a|^{n+1}}{(n+1)!} \]
In code: for e¹, compare the actual error of the degree-n Taylor polynomial with the bound 3/(n + 1)! for n = 2 to 14, and print the ratio.
:::

Predict before running: how much larger than the actual error is the bound 3/(n + 1)!?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from fractions import Fraction
from scipy.optimize import brentq

for n in (2, 4, 6, 8, 10, 12, 14):
    Pn = sum(1 / math.factorial(k) for k in range(n + 1))
    actual = math.e - Pn
    bound = 3 / math.factorial(n + 1)
    print(f"degree {n:2d}: actual error {actual:.3e}, bound 3/(n+1)! = {bound:.3e}, bound / actual = {bound / actual:.2f}")
```

```output
degree  2: actual error 2.183e-01, bound 3/(n+1)! = 5.000e-01, bound / actual = 2.29
degree  4: actual error 9.948e-03, bound 3/(n+1)! = 2.500e-02, bound / actual = 2.51
degree  6: actual error 2.263e-04, bound 3/(n+1)! = 5.952e-04, bound / actual = 2.63
degree  8: actual error 3.059e-06, bound 3/(n+1)! = 8.267e-06, bound / actual = 2.70
degree 10: actual error 2.731e-08, bound 3/(n+1)! = 7.516e-08, bound / actual = 2.75
degree 12: actual error 1.729e-10, bound 3/(n+1)! = 4.818e-10, bound / actual = 2.79
degree 14: actual error 8.153e-13, bound 3/(n+1)! = 2.294e-12, bound / actual = 2.81
```

The actual errors fall factorially, from 0.22 at degree 2 to about 3 × 10⁻¹² at degree 14, and the bound is never exceeded. The bound is about 2.3 times too large at degree 2, rising slowly towards 3 at high degrees: it uses M = 3, while the actual remainder behaves like 1/(n + 1)!, as if the derivative eᶜ were taken near c = 0, where it is about 1. A factor of a few is a small price for a guarantee.

::: challenge The Lagrange bound [easy]
Write `lagrange_bound(M, x, a, n)` returning the bound M|x − a|ⁿ⁺¹/(n + 1)! on the error of the degree-n Taylor polynomial at x, given that |f⁽ⁿ⁺¹⁾| ≤ M between a and x.
```python starter
def lagrange_bound(M, x, a, n):
    return M * abs(x - a) ** (n + 1)
```
```python solution
def lagrange_bound(M, x, a, n):
    return M * abs(x - a) ** (n + 1) / math.factorial(n + 1)
```
```python test
assert abs(lagrange_bound(3, 1, 0, 4) - 3 / 120) < 1e-15, "e^1 to degree 4: 3/5!."
assert abs(lagrange_bound(1, 0.5, 0, 3) - 0.5 ** 4 / 24) < 1e-15, "sin to degree 3 at 0.5: M = 1."
assert lagrange_bound(1, -0.2, 0, 5) > 0, "The bound uses |x - a|, so it is positive for negative x."
_true_err = abs(math.sin(0.5) - (0.5 - 0.5 ** 3 / 6))
assert _true_err <= lagrange_bound(1, 0.5, 0, 3), "The bound must not be exceeded."
"SUCCESS: You bounded a Taylor remainder."
```
Hint: The remainder looks like the next term of the series, so it includes the factorial (n + 1)!.
:::

## 2. Choosing the degree for a guaranteed accuracy

A library computing sin x to double precision first reduces x to a small interval, using periodicity and symmetry, typically to |x| ≤ π/4. On that interval every derivative of sin is between −1 and 1, so M = 1, and the error of the degree-n polynomial is at most (π/4)ⁿ⁺¹/(n + 1)!. The library picks the smallest n that makes this below about 10⁻¹⁷, and evaluates that polynomial with Horner's method. No comparison with a "true" sin is needed: the bound is the guarantee.

Range reduction is what makes this cheap. Without it, computing sin(10) from the series at 0 would need the bound 10ⁿ⁺¹/(n + 1)! to be tiny, which takes over 40 terms and suffers cancellation, as the [power series lesson](#/notebook-lab?lesson=math-power-series) showed for e⁻²⁰. With it, a dozen or so terms suffice for any input.

::: math
\[ |x| \le \frac\pi4: \quad \Big|\sin x - P_n(x)\Big| \le \frac{(\pi/4)^{n+1}}{(n+1)!}, \qquad n_{\min} = \min\Big\{ n : \frac{(\pi/4)^{n+1}}{(n+1)!} \le 10^{-17} \Big\} \]
In code: find the smallest degree that guarantees 10⁻¹⁷ on |x| ≤ π/4 and on |x| ≤ 10, then check the polynomial of that degree against `math.sin` on a grid of 10,001 points in [−π/4, π/4].
:::

Predict before running: what degree of Taylor polynomial guarantees double precision for sin on [−π/4, π/4]?

```python type
def degree_needed(xmax, tol, M=1.0):
    n = 0
    while M * xmax ** (n + 1) / math.factorial(n + 1) > tol:
        n += 1
    return n
n_small = degree_needed(math.pi / 4, 1e-17)
n_big = degree_needed(10.0, 1e-17)
print(f"degree needed on |x| <= pi/4: {n_small}; on |x| <= 10: {n_big}")
coeffs = [0.0 if k % 2 == 0 else (-1) ** (k // 2) / math.factorial(k) for k in range(n_small + 1)]
def poly(xv):
    total = 0.0
    for c in reversed(coeffs):
        total = total * xv + c
    return total
grid = np.linspace(-math.pi / 4, math.pi / 4, 10001)
worst = max(abs(poly(v) - math.sin(v)) for v in grid)
print(f"largest error of the degree-{n_small} polynomial on the grid: {worst:.2e}")
```

```output
degree needed on |x| <= pi/4: 17; on |x| <= 10: 53
largest error of the degree-17 polynomial on the grid: 1.11e-16
```

On [−π/4, π/4], degree 17 guarantees an error below 10⁻¹⁷ (since only odd powers appear, that is 9 non-zero terms). On the grid the largest error is about 10⁻¹⁶, at the level of rounding in the arithmetic itself. Without range reduction, on |x| ≤ 10, the bound demands degree 53, and cancellation would ruin the result anyway.

::: challenge Degree for a target accuracy [medium]
Write `degree_for(xmax, tol, M=1.0)` returning the smallest degree n such that the Lagrange bound M·xmaxⁿ⁺¹/(n + 1)! is at most `tol`.
```python starter
def degree_for(xmax, tol, M=1.0):
    n = 0
    while M * xmax ** n / math.factorial(n) > tol:
        n += 1
    return n
```
```python solution
def degree_for(xmax, tol, M=1.0):
    n = 0
    while M * xmax ** (n + 1) / math.factorial(n + 1) > tol:
        n += 1
    return n
```
```python test
assert degree_for(1.0, 1e-6, M=3) == 9, "e on [0, 1]: 3/10! = 8.3e-7 is the first below 1e-6."
assert degree_for(math.pi / 4, 1e-17) == 17, "sin after range reduction."
assert degree_for(0.1, 1e-3) == 2, "0.1^2/2 = 5e-3 is too big; 0.1^3/6 = 1.7e-4 is enough: degree 2."
"SUCCESS: You chose a degree from a guaranteed error bound."
```
Hint: The error after degree n is bounded by the (n + 1)th term: M·xmaxⁿ⁺¹/(n + 1)!. Increase n until that is small enough.
:::

## 3. Small-angle approximations and their ranges

The small-angle approximations are Taylor polynomials of low degree, so the remainder tells exactly when they are safe. For sin θ ≈ θ, the next term is −θ³/6, and because sin is odd its Taylor polynomial of degree 1 equals that of degree 2, so the error is at most θ³/6 and the relative error about θ²/6. For cos θ ≈ 1 − θ²/2 the error is at most θ⁴/24. For tan θ ≈ θ the next term is +θ³/3, twice as large as for sin, so tan's approximation fails sooner.

Setting each relative error to 1% gives ranges of validity: about 14° for sin θ ≈ θ, about 10° for tan θ ≈ θ, and about 38° for cos θ ≈ 1 − θ²/2. Optics uses these in the **paraxial approximation**, treating rays close to the axis so that lens formulas become linear; surveyors use them to estimate heights from small angles; and pendulum clocks use them through the small-angle period formula.

::: math
\[ |\sin\theta - \theta| \le \frac{\theta^3}{6}, \qquad \Big|\cos\theta - \Big(1 - \frac{\theta^2}{2}\Big)\Big| \le \frac{\theta^4}{24}, \qquad \tan\theta = \theta + \frac{\theta^3}{3} + \frac{2\theta^5}{15} + \cdots \]
In code: find the largest angle at which each approximation has relative error at most 1%, by solving with `brentq`, and compare with the estimates from the first omitted term.
:::

Predict before running: which of the three approximations stays within 1% to the largest angle?

```python type
approx = {
    "sin t = t": (lambda t: (t - math.sin(t)) / math.sin(t), math.sqrt(6 * 0.01)),
    "tan t = t": (lambda t: (math.tan(t) - t) / math.tan(t), math.sqrt(3 * 0.01)),
    "cos t = 1 - t^2/2": (lambda t: abs(math.cos(t) - (1 - t * t / 2)) / math.cos(t), (24 * 0.01) ** 0.25),
}
for name, (rel_err, estimate) in approx.items():
    limit = brentq(lambda t: rel_err(t) - 0.01, 1e-3, 1.2)
    print(f"{name:18s}: within 1% up to {limit:.5f} rad = {math.degrees(limit):5.2f} deg; first-term estimate {math.degrees(estimate):5.2f} deg")
```

```output
sin t = t         : within 1% up to 0.24410 rad = 13.99 deg; first-term estimate 14.03 deg
tan t = t         : within 1% up to 0.17303 rad =  9.91 deg; first-term estimate  9.92 deg
cos t = 1 - t^2/2 : within 1% up to 0.66202 rad = 37.93 deg; first-term estimate 40.10 deg
```

The sine approximation stays within 1% up to about 14.0°, close to the first-term estimate √0.06 rad. The tangent approximation lasts only to about 9.9°, because its error term is twice as large and the denominator tan θ grows. The cosine approximation lasts much longer, to about 38°, since its error starts at the fourth power. These are the numbers behind rules of thumb such as "use sin θ ≈ θ below about 15°".

::: challenge The range of sin θ ≈ θ [medium]
Write `small_angle_limit(rel_tol)` returning the largest angle θ (in radians, between 0 and 1.5) for which the relative error (θ − sin θ)/sin θ is at most `rel_tol`, found by bisection to an accuracy of 1e-12.
```python starter
def small_angle_limit(rel_tol):
    return math.sqrt(6 * rel_tol)
```
```python solution
def small_angle_limit(rel_tol):
    lo, hi = 1e-9, 1.5
    g = lambda t: (t - math.sin(t)) / math.sin(t) - rel_tol
    while hi - lo > 1e-12:
        mid = (lo + hi) / 2
        if g(mid) <= 0:
            lo = mid
        else:
            hi = mid
    return lo
```
```python test
_t = small_angle_limit(0.01)
assert abs((_t - math.sin(_t)) / math.sin(_t) - 0.01) < 1e-9, "At the limit the relative error is exactly 1%."
assert abs(_t - math.sqrt(0.06)) > 1e-4, "The first-term estimate sqrt(6 tol) is close, but not exact."
_t2 = small_angle_limit(0.001)
assert abs((_t2 - math.sin(_t2)) / math.sin(_t2) - 0.001) < 1e-9, "A 0.1% tolerance."
"SUCCESS: You found the exact range of a small-angle approximation."
```
Hint: The relative error grows with θ, so bisect: keep the half where the error is still within tolerance as the lower end.
:::

## 4. When the bound is pessimistic

The Lagrange bound uses the largest value of |f⁽ⁿ⁺¹⁾| anywhere between a and x. If the derivative is much larger at one end than at the other, the bound pays for the worst case. For ln(1 + x) at x = 0.9, the (n + 1)th derivative is n!/(1 + c)ⁿ⁺¹ in size, largest at c = 0, so M = n! and the bound becomes 0.9ⁿ⁺¹/(n + 1), while the actual error is smaller, because the derivatives near x = 0.9 are much smaller than at 0.

For alternating series such as this one, the alternating-series bound (the first omitted term) happens to give the same number. For non-alternating series, such as ln(1 − x), the bound can be tight. A practical rule: the Lagrange bound is always safe and often within a small factor; when it is very pessimistic, splitting the interval or moving the centre closer to x usually helps more than adding terms.

::: math
\[ \frac{d^{n+1}}{dx^{n+1}}\ln(1 + x) = \frac{(-1)^n\,n!}{(1 + x)^{n+1}}, \qquad |R_n(x)| \le \frac{x^{n+1}}{n + 1} \ \ (0 \le x \le 1) \]
In code: for ln(1.9), compare the actual error of the degree-n polynomial with the Lagrange bound for n = 2, 5, 10, 20 and 40, and print how many times too large the bound is.
:::

Predict before running: as n grows, does the bound become more or less pessimistic for ln(1 + 0.9)?

```python type
xv = 0.9
for n in (2, 5, 10, 20, 40):
    Pn = sum((-1) ** (k + 1) * xv ** k / k for k in range(1, n + 1))
    actual = abs(math.log(1 + xv) - Pn)
    bound = xv ** (n + 1) / (n + 1)
    print(f"degree {n:2d}: actual {actual:.3e}, Lagrange bound {bound:.3e}, ratio {bound / actual:.2f}")
```

```output
degree  2: actual 1.469e-01, Lagrange bound 2.430e-01, ratio 1.65
degree  5: actual 5.022e-02, Lagrange bound 8.857e-02, ratio 1.76
degree 10: actual 1.566e-02, Lagrange bound 2.853e-02, ratio 1.82
degree 20: actual 2.804e-03, Lagrange bound 5.210e-03, ratio 1.86
degree 40: actual 1.727e-04, Lagrange bound 3.245e-04, ratio 1.88
```

The bound is between 1.65 and 1.9 times the actual error, a steady factor rather than one that grows, because for an alternating series with slowly shrinking terms the actual error is roughly half the first omitted term. The series itself is the real problem here: at x = 0.9 even 40 terms leave an error of about 2 × 10⁻⁴. Writing ln 1.9 = ln 2 + ln(0.95) and using the series near 0 is far better than any number of extra terms.

## 5. From approximation to proof: certifying the digits of e

A bound turns a computation into a proof. To show that e = 2.71828182845904523536… to 20 decimal places, sum the series Σ1/k! exactly, with fractions, up to degree n, and bound the rest by Lagrange: the remainder is eᶜ/(n + 1)! with 0 < c < 1, so it lies between 0 and 3/(n + 1)!. The true e is then trapped in an interval of known width, and every digit that is the same at both ends of the interval is certain.

This is the idea behind **interval arithmetic** and validated numerics, used to prove results with a computer, from the Kepler conjecture on packing spheres to the existence of chaos in the Lorenz equations. Nothing depends on trusting floating-point rounding, because the partial sum is exact and the remainder is bounded rigorously.

::: math
\[ e = \sum_{k=0}^{n} \frac{1}{k!} + R_n, \qquad 0 < R_n < \frac{3}{(n+1)!}, \qquad S_n < e < S_n + \frac{3}{(n+1)!} \]
In code: compute Sₙ exactly with fractions for n = 25, form the interval [Sₙ, Sₙ + 3/(n + 1)!], print both ends to 30 decimal places, and count the digits they share.
:::

Predict before running: how many terms are needed so that the interval proves 20 decimal places?

```python type
def e_interval(n):
    S = sum(Fraction(1, math.factorial(k)) for k in range(n + 1))
    return S, S + Fraction(3, math.factorial(n + 1))
def decimals(fr, places):
    scaled = fr.numerator * 10 ** places // fr.denominator
    s = str(scaled)
    return s[0] + "." + s[1:]
for n in (15, 20, 25):
    lo, hi = e_interval(n)
    a_str, b_str = decimals(lo, 30), decimals(hi, 30)
    shared = next((i for i, (p, q) in enumerate(zip(a_str, b_str)) if p != q), len(a_str)) - 2
    print(f"n = {n}: e in [{a_str}, {b_str}], {shared} decimal places proved")
```

```output
n = 15: e in [2.718281828458994464285469576474, 2.718281828459137848605441198033], 11 decimal places proved
n = 20: e in [2.718281828459045235339784490666, 2.718281828459045235398503313856], 19 decimal places proved
n = 25: e in [2.718281828459045235360287468777, 2.718281828459045235360287476216], 25 decimal places proved
```

With 15 terms the interval proves 11 decimal places; with 20, 19; with 25, the two ends agree to 25 places, so e = 2.71828182845904523536… is proved to well beyond 20 digits, using only exact fraction arithmetic and the remainder bound. Each extra term adds about a digit and a half, since (n + 1)! grows by a factor of n + 1 each step.

## Reference: Taylor error bounds

- Lagrange remainder Rₙ(x) = f⁽ⁿ⁺¹⁾(c)(x − a)ⁿ⁺¹/(n + 1)!; bound |Rₙ| ≤ M|x − a|ⁿ⁺¹/(n + 1)!.
- Choose the degree from the bound; reduce the argument first (sin on |x| ≤ π/4 needs degree 17 for double precision).
- Small angles within 1%: sin θ ≈ θ to about 14°, tan θ ≈ θ to about 10°, cos θ ≈ 1 − θ²/2 to about 38°.
- The bound uses the worst derivative in the interval; move the centre or split when it is pessimistic.
- Exact partial sums plus a rigorous remainder bound prove digits (interval arithmetic).

As a transfer task, a surveyor 200 m from a tower measures its angle of elevation as 8° and computes the height with tan θ ≈ θ. Bound the error of this shortcut with the next term of the tangent series, check it against the exact height, and find the largest angle at which the shortcut keeps the height within 10 cm. The next lesson begins differential equations by drawing them: slope fields.
