# Newton's method and its convergence

Your calculator finds √2, a computer divides two numbers, and engineering software solves the equations of a bridge, a circuit or an orbit, often with the same idea: replace the function by its tangent line, solve that instead, and repeat. This is **Newton's method**. When it works it is astonishingly fast, doubling the number of correct digits at every step. When it fails, it can cycle forever, shoot off to infinity, or crawl. Knowing why it does each of these turns a fragile trick into a dependable tool.

[Solving equations numerically](#/notebook-lab?lesson=math-solving-equations-numerically) met Newton's method alongside bisection and the secant method. This lesson looks inside it: how to measure its order of convergence and predict the error constant, why a repeated root slows it down and how to repair that, the cycles and fractal basins that appear when the start is poor, how processors use Newton's method to divide without dividing, and how to make a safeguarded version that always converges.

Prerequisites: [linear approximation](#/notebook-lab?lesson=math-linear-approximation), [higher derivatives](#/notebook-lab?lesson=math-higher-derivatives) and [optimisation with derivatives](#/notebook-lab?lesson=math-optimisation-with-derivatives). Run the demos in order: the first one imports the libraries the rest use.

## 1. Quadratic convergence, measured

Near a guess x_k, the linear approximation says f(x) ≈ f(x_k) + f′(x_k)(x − x_k). Setting this to zero gives the next guess, x_{k+1} = x_k − f(x_k)/f′(x_k). How good is it? Writing r for the root and e_k = x_k − r for the error, a Taylor expansion to second order shows e_{k+1} ≈ (f″(r)/(2f′(r))) e_k². The error is squared at each step, times a constant fixed by the function. Once the error is 10⁻³, the next is about 10⁻⁶, then 10⁻¹²: the digits double.

For f(x) = x² − 2 the step simplifies to x_{k+1} = (x_k + 2/x_k)/2, average the guess and 2 divided by it, the method Babylonian scribes used for square roots nearly four thousand years ago. The constant is f″/(2f′) = 2/(2·2√2) = 1/(2√2) ≈ 0.354. The **order of convergence** p, defined by e_{k+1} ≈ K e_kᵖ, can be measured from three consecutive errors, since the ratio of their logarithms cancels K.

::: math
\[ x_{k+1} = x_k - \frac{f(x_k)}{f'(x_k)}, \qquad e_{k+1} \approx \frac{f''(r)}{2f'(r)}\,e_k^2, \qquad p \approx \frac{\ln(e_{k+1}/e_k)}{\ln(e_k/e_{k-1})} \]
- For x² − 2: x_{k+1} = (x_k + 2/x_k)/2 and K = 1/(2√2).
In code: run Newton for √2 from x₀ = 1 with 60-digit arithmetic (mpmath), print the correct digits, the ratio e_{k+1}/e_k² and the estimated order at each step.
:::

Predict before running: after five steps from x₀ = 1, about how many digits of √2 are correct?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from mpmath import mp, mpf, sqrt as msqrt, log10

mp.dps = 80
r = msqrt(2)
xk = mpf(1)
errs = [abs(xk - r)]
for k in range(1, 7):
    xk = (xk + 2 / xk) / 2
    errs.append(abs(xk - r))
    ratio = errs[-1] / errs[-2] ** 2
    p = (log10(errs[-1] / errs[-2]) / log10(errs[-2] / errs[-3])) if k >= 2 else float("nan")
    print(f"step {k}: correct digits {float(-log10(errs[-1])):5.1f}, e_k+1/e_k^2 = {float(ratio):.5f}, order estimate {float(p):.3f}")
print(f"predicted constant 1/(2 sqrt 2) = {1 / (2 * math.sqrt(2)):.5f}")
```

```output
step 1: correct digits   1.1, e_k+1/e_k^2 = 0.50000, order estimate nan
step 2: correct digits   2.6, e_k+1/e_k^2 = 0.33333, order estimate 2.258
step 3: correct digits   5.7, e_k+1/e_k^2 = 0.35294, order estimate 1.984
step 4: correct digits  11.8, e_k+1/e_k^2 = 0.35355, order estimate 2.000
step 5: correct digits  24.0, e_k+1/e_k^2 = 0.35355, order estimate 2.000
step 6: correct digits  48.5, e_k+1/e_k^2 = 0.35355, order estimate 2.000
predicted constant 1/(2 sqrt 2) = 0.35355
```

The correct digits go roughly 1, 2.6, 5.7, 12, 24, 48: doubling, as promised, so five steps give about 24 digits. The ratio e_{k+1}/e_k² settles on 0.35355, the predicted constant, and the estimated order approaches 2. Ordinary double precision holds only about 16 digits, so a computer needs four or five steps from a rough start, or two from a good table value.

::: challenge A Newton solver [easy]
Write `newton(f, df, x0, tol=1e-12, max_iter=50)` that applies Newton steps from x0 until the step size is below `tol`, and returns `(root, steps)`, where `steps` is the number of steps taken. Raise `RuntimeError` if it has not converged after `max_iter` steps.
```python starter
def newton(f, df, x0, tol=1e-12, max_iter=50):
    x = x0
    for k in range(1, max_iter + 1):
        step = f(x) / df(x)
        x = x + step
        if abs(step) < tol:
            return x, k
    raise RuntimeError("no convergence")
```
```python solution
def newton(f, df, x0, tol=1e-12, max_iter=50):
    x = x0
    for k in range(1, max_iter + 1):
        step = f(x) / df(x)
        x = x - step
        if abs(step) < tol:
            return x, k
    raise RuntimeError("no convergence")
```
```python test
_r, _k = newton(lambda t: t * t - 2, lambda t: 2 * t, 1.0)
assert abs(_r - math.sqrt(2)) < 1e-14 and _k <= 7, "Newton reaches sqrt(2) in a handful of steps."
_r2, _ = newton(lambda t: math.cos(t) - t, lambda t: -math.sin(t) - 1, 1.0)
assert abs(math.cos(_r2) - _r2) < 1e-14, "cos x = x near 0.739."
try:
    newton(lambda t: t * t + 1, lambda t: 2 * t, 0.5, max_iter=40)
    _raised = False
except RuntimeError:
    _raised = True
assert _raised, "x^2 + 1 has no real root: the solver must give up and say so."
"SUCCESS: You wrote a Newton solver with a stopping rule and a failure signal."
```
Hint: The tangent line crosses zero at x − f(x)/f′(x). Moving in the direction of +f/f′ goes uphill.
:::

## 2. Repeated roots: when Newton crawls

The error formula divides by f′(r). At a **repeated root**, such as x = 1 for f(x) = (x − 1)²(x + 2), the derivative is zero too, and the analysis changes. Near a root of multiplicity m, f behaves like c(x − r)ᵐ, and one Newton step multiplies the error by (m − 1)/m. For a double root that is ½: convergence becomes **linear**, gaining a fixed amount (here one binary digit) per step instead of doubling.

Two repairs restore the speed. If the multiplicity m is known, the **modified step** x − m·f/f′ exactly undoes the factor. If it is not known, apply Newton to u = f/f′ instead, which has a simple root wherever f has a root of any multiplicity. In practice a crawling Newton iteration is a warning sign: a ratio of errors near ½ or ⅔ means a double or triple root, often a sign that two solutions of a physical problem are merging, such as a ball that only just reaches a target.

::: math
\[ f(x) \approx c(x - r)^m \;\Longrightarrow\; e_{k+1} \approx \frac{m-1}{m}\,e_k, \qquad \text{modified: } x_{k+1} = x_k - m\,\frac{f(x_k)}{f'(x_k)} \]
In code: for f(x) = (x − 1)²(x + 2) from x₀ = 2, compare plain Newton with the modified step (m = 2), printing the error and the ratio e_{k+1}/e_k.
:::

Predict before running: how many plain Newton steps does it take to get within 10⁻⁶ of the double root?

```python type
f = lambda t: (t - 1) ** 2 * (t + 2)
df = lambda t: 2 * (t - 1) * (t + 2) + (t - 1) ** 2
for label, m in (("plain", 1), ("modified m = 2", 2)):
    t, e_prev = 2.0, 1.0
    print(label)
    for k in range(1, 40):
        if df(t) == 0:
            break
        t -= m * f(t) / df(t)
        e = abs(t - 1)
        if k <= 4 or e < 1e-6:
            print(f"  step {k:2d}: error {e:.3e}, ratio e_k+1/e_k = {e / e_prev:.4f}")
        if e < 1e-6:
            break
        e_prev = e
```

```output
plain
  step  1: error 5.556e-01, ratio e_k+1/e_k = 0.5556
  step  2: error 2.979e-01, ratio e_k+1/e_k = 0.5362
  step  3: error 1.554e-01, ratio e_k+1/e_k = 0.5216
  step  4: error 7.956e-02, ratio e_k+1/e_k = 0.5120
  step 21: error 6.230e-07, ratio e_k+1/e_k = 0.5000
modified m = 2
  step  1: error 1.111e-01, ratio e_k+1/e_k = 0.1111
  step  2: error 1.949e-03, ratio e_k+1/e_k = 0.0175
  step  3: error 6.327e-07, ratio e_k+1/e_k = 0.0003
```

Plain Newton's error ratio settles at 0.5: each step only halves the error, and reaching 10⁻⁶ takes about twenty steps. The modified step with m = 2 gets there in three, with the error squaring again. Without the repair, a solver with a tight tolerance would also stall on rounding: near a double root, f is tiny over a wide range of x, so the last digits of the root cannot be determined accurately at all.

## 3. Cycles, divergence and fractal basins

Newton's method is only guaranteed to converge from a start close enough to a simple root. From a poor start, anything can happen. For f(x) = x³ − 2x + 2, starting at 0 gives 1, and starting at 1 gives 0: a **2-cycle** that never ends. For arctan x, whose tangent lines become nearly flat far from 0, a start beyond about 1.39 overshoots further each time and **diverges**, while a start below it converges.

In the complex plane the picture becomes famous. The equation z³ = 1 has three roots, and colouring every starting point by the root Newton reaches gives three regions, the **basins of attraction**. Their boundaries are fractal: near any boundary point, all three colours appear in every neighbourhood, so a tiny change in the start changes the answer. This is a warning for any iterative solver: a good starting guess matters, and a method that is not safeguarded can land on a different solution than the one intended.

::: math
\[ x^3 - 2x + 2:\ 0 \to 1 \to 0 \to \cdots, \qquad \arctan:\ x_{k+1} = x_k - (1 + x_k^2)\arctan x_k, \qquad z^3 = 1:\ z_{k+1} = z_k - \frac{z_k^3 - 1}{3z_k^2} \]
In code: show the 2-cycle, run arctan from 1.3 and 1.5, then colour a grid of complex starting points by the root of z³ = 1 Newton reaches after 40 steps.
:::

Predict before running: from x₀ = 1.5, does Newton find the root of arctan x at 0?

```python type
g = lambda t: t ** 3 - 2 * t + 2
dg = lambda t: 3 * t ** 2 - 2
t = 0.0
print("x^3 - 2x + 2 from 0:", [round(t := t - g(t) / dg(t), 6) for _ in range(6)])
for x0 in (1.3, 1.5):
    t, path = x0, []
    for _ in range(6):
        t = t - (1 + t * t) * math.atan(t)
        path.append(t)
    print(f"arctan from {x0}: " + ", ".join(f"{v:.3g}" for v in path))
n = 500
re, im = np.meshgrid(np.linspace(-1.5, 1.5, n), np.linspace(-1.5, 1.5, n))
z = re + 1j * im
z[z == 0] = 1e-9
for _ in range(40):
    z = z - (z ** 3 - 1) / (3 * z ** 2)
roots = np.exp(2j * np.pi * np.arange(3) / 3)
basin = np.argmin(np.abs(z[..., None] - roots), axis=-1)
print("share of starting points reaching each root:", np.round(np.bincount(basin.ravel()) / basin.size, 3))
plt.imshow(basin, extent=(-1.5, 1.5, -1.5, 1.5), origin="lower", cmap="viridis")
plt.xlabel("Re z0"); plt.ylabel("Im z0"); plt.title("Basins of attraction for z^3 = 1"); plt.show()
```

```output
x^3 - 2x + 2 from 0: [1.0, 0.0, 1.0, 0.0, 1.0, 0.0]
arctan from 1.3: -1.16, 0.859, -0.374, 0.034, -2.62e-05, 1.2e-14
arctan from 1.5: -1.69, 2.32, -5.11, 32.3, -1.58e+03, 3.89e+06
share of starting points reaching each root: [0.345 0.327 0.327]
```

The cubic from 0 bounces between 1 and 0 forever. Arctan from 1.3 converges to 0, the steps shrinking quickly, while from 1.5 the guesses grow in size and alternate sign, flying off towards infinity. In the plane, each root claims about a third of the starting points, by symmetry, and the picture shows the three regions meeting along endlessly repeated lobes, the fractal boundary.

## 4. Dividing without dividing

Division is the slowest of the basic operations in hardware, and some processors have no divide circuit at all. Newton's method gives a way round it. To find 1/a, solve f(x) = 1/x − a = 0. The Newton step simplifies to x_{k+1} = x_k(2 − a x_k): only multiplication and subtraction. Writing the error as a relative error, 1 − a x_{k+1} = (1 − a x_k)², so the relative error is squared exactly, and the iteration converges from any start with 0 < x₀ < 2/a.

Processors start from a table lookup accurate to about 8 bits, so two or three steps reach full double precision. The same trick computes 1/√a with x_{k+1} = x_k(3 − a x_k²)/2, which graphics hardware uses to normalise vectors, millions of times per frame, since a direction vector divided by its length needs exactly 1/√(x² + y² + z²).

::: math
\[ f(x) = \frac1x - a, \quad x_{k+1} = x_k(2 - a x_k), \quad 1 - a x_{k+1} = (1 - a x_k)^2; \qquad \frac{1}{\sqrt a}:\ x_{k+1} = \tfrac12 x_k(3 - a x_k^2) \]
In code: compute 1/7 from the start 0.1 and 1/√10 from 0.3 using only multiplication, printing the relative error at each step, then try 1/7 from 0.3, outside 0 < x₀ < 2/7.
:::

Predict before running: from x₀ = 0.1, how many steps give 1/7 to full double precision?

```python type
a = 7.0
x_k = 0.1
for k in range(1, 7):
    x_k = x_k * (2 - a * x_k)
    print(f"1/7 step {k}: x = {x_k:.17f}, relative error {abs(1 - a * x_k):.2e}")
b, y = 10.0, 0.3
for k in range(1, 5):
    y = 0.5 * y * (3 - b * y * y)
    print(f"1/sqrt(10) step {k}: y = {y:.17f}, relative error {abs(1 - y * math.sqrt(b)):.2e}")
x_k = 0.3
print("1/7 from 0.3:", [f"{(x_k := x_k * (2 - a * x_k)):.3g}" for _ in range(5)])
```

```output
1/7 step 1: x = 0.12999999999999998, relative error 9.00e-02
1/7 step 2: x = 0.14170000000000002, relative error 8.10e-03
1/7 step 3: x = 0.14284776999999999, relative error 6.56e-05
1/7 step 4: x = 0.14285714224218971, relative error 4.30e-09
1/7 step 5: x = 0.14285714285714288, relative error 2.22e-16
1/7 step 6: x = 0.14285714285714285, relative error 0.00e+00
1/sqrt(10) step 1: y = 0.31500000000000000, relative error 3.88e-03
1/sqrt(10) step 2: y = 0.31622062500000003, relative error 2.26e-05
1/sqrt(10) step 3: y = 0.31622776577495343, relative error 7.65e-10
1/sqrt(10) step 4: y = 0.31622776601683794, relative error 0.00e+00
1/7 from 0.3: ['-0.03', '-0.0663', '-0.163', '-0.514', '-2.87']
```

From 0.1, a 30% relative error, the error goes 0.09, 0.0081, 6.6 × 10⁻⁵, 4.3 × 10⁻⁹ and then the last bit of rounding: five steps from a poor start, each squaring the error exactly. The inverse square root of 10 converges just as fast from 0.3, reaching full precision in four steps. From 0.3, which is greater than 2/7 ≈ 0.286, the first step gives a negative number, and from there the guesses run off towards minus infinity: the start has to be inside the basin.

::: challenge Measure the order [medium]
Write `convergence_order(errors)` that estimates the order p from the **last three** positive errors in the list, using p ≈ ln(e₃/e₂)/ln(e₂/e₁).
```python starter
def convergence_order(errors):
    e2, e3 = errors[-2], errors[-1]
    return e3 / e2
```
```python solution
def convergence_order(errors):
    e1, e2, e3 = errors[-3], errors[-2], errors[-1]
    return math.log(e3 / e2) / math.log(e2 / e1)
```
```python test
_quad = [1e-1, 1e-2, 1e-4, 1e-8]
assert abs(convergence_order(_quad) - 2) < 1e-9, "Errors squaring each step: order 2."
_lin = [0.5 ** k for k in range(1, 10)]
assert abs(convergence_order(_lin) - 1) < 1e-9, "Errors halving each step: order 1, even though the ratio is 0.5."
_cub = [1e-1, 1e-3, 1e-9]
assert abs(convergence_order(_cub) - 3) < 1e-9, "Errors cubing: order 3."
"SUCCESS: You measured the order of convergence from the errors alone."
```
Hint: The ratio e₃/e₂ is the linear rate, not the order. Take logarithms: if e₃ = K e₂ᵖ and e₂ = K e₁ᵖ, dividing gives e₃/e₂ = (e₂/e₁)ᵖ.
:::

## 5. Safeguarded Newton: speed with a guarantee

Bisection always converges, slowly; Newton converges fast, but only from a good start. A **safeguarded** method combines them. Keep a bracket [lo, hi] where f changes sign. Try the Newton step; if it lands inside the bracket, accept it, and otherwise take the bisection midpoint instead. After each step, shrink the bracket to the half that still contains the sign change. Far from the root, the method behaves like bisection and can never escape; close to it, Newton steps are accepted and the convergence is quadratic again.

Library root finders such as SciPy's `brentq` follow this idea, with the secant method or inverse interpolation in place of Newton so that no derivative is needed. Whenever a bracket can be found, a safeguarded method is the right default; plain Newton belongs where a good starting guess is known, such as the previous time step of a simulation.

::: math
\[ x_{\text{new}} = \begin{cases} x - f(x)/f'(x) & \text{if it lies inside } (lo, hi) \\ (lo + hi)/2 & \text{otherwise} \end{cases}, \qquad \text{then keep the half with } f(lo)\,f(hi) < 0 \]
In code: solve arctan x = 0 on [−2, 15] from x = 15, where plain Newton diverges, recording which kind of step was taken each time.
:::

Predict before running: once the guess is close to 0, which kind of step will the method choose?

```python type
def safe_newton_trace(f, df, lo, hi, x, tol=1e-14):
    kinds = []
    for _ in range(100):
        d = df(x)
        cand = x - f(x) / d if d != 0 else None
        if cand is not None and lo < cand < hi:
            x, kind = cand, "N"
        else:
            x, kind = (lo + hi) / 2, "B"
        kinds.append(kind)
        if f(lo) * f(x) <= 0:
            hi = x
        else:
            lo = x
        if abs(f(x)) < tol or hi - lo < tol:
            return x, "".join(kinds)
    return x, "".join(kinds)

root, kinds = safe_newton_trace(math.atan, lambda t: 1 / (1 + t * t), -2.0, 15.0, 15.0)
print(f"root {root:.3e}, steps {len(kinds)}, kinds {kinds}")
t = 15.0
for _ in range(3):
    t = t - (1 + t * t) * math.atan(t)
print(f"plain Newton from 15 after 3 steps: {t:.3e}")
```

```output
root 0.000e+00, steps 6, kinds BBBNNN
plain Newton from 15 after 3 steps: -4.288e+10
```

Plain Newton from 15 explodes within three steps. The safeguarded version takes a few bisection steps (B) while the Newton candidates fall outside the bracket, and once the bracket is small enough it switches to Newton steps (N) and finishes in a handful more, the quadratic speed returning near the root.

::: challenge A safeguarded Newton solver [medium]
Write `safe_newton(f, df, lo, hi, tol=1e-12)` that returns a root in [lo, hi], given that f(lo) and f(hi) have opposite signs. Start from the midpoint. At each step take the Newton step if it lands strictly inside (lo, hi), otherwise the midpoint; then shrink the bracket to the side where the sign change remains. Stop when |f(x)| < tol or hi − lo < tol, or after 200 steps.
```python starter
def safe_newton(f, df, lo, hi, tol=1e-12):
    x = (lo + hi) / 2
    for _ in range(200):
        x = x - f(x) / df(x)
        if abs(f(x)) < tol:
            break
    return x
```
```python solution
def safe_newton(f, df, lo, hi, tol=1e-12):
    x = (lo + hi) / 2
    for _ in range(200):
        d = df(x)
        cand = x - f(x) / d if d != 0 else None
        x = cand if cand is not None and lo < cand < hi else (lo + hi) / 2
        if f(lo) * f(x) <= 0:
            hi = x
        else:
            lo = x
        if abs(f(x)) < tol or hi - lo < tol:
            break
    return x
```
```python test
_r = safe_newton(math.atan, lambda t: 1 / (1 + t * t), -1.0, 20.0)
assert abs(_r) < 1e-10, "arctan: plain Newton from the midpoint 9.5 diverges; the safeguard must keep it in the bracket."
_c = safe_newton(lambda t: t ** 3 - 2 * t + 2, lambda t: 3 * t * t - 2, -3.0, 0.5)
assert abs(_c ** 3 - 2 * _c + 2) < 1e-10, "The real root of x^3 - 2x + 2 is near -1.77, reached without the 0-1 cycle."
_s = safe_newton(lambda t: t * t - 2, lambda t: 2 * t, 0.0, 2.0)
assert abs(_s - math.sqrt(2)) < 1e-12, "A well-behaved case still converges."
"SUCCESS: You combined Newton's speed with bisection's guarantee."
```
Hint: Compute the Newton candidate, but only accept it when lo < candidate < hi. After choosing x, compare the sign of f(x) with f(lo) to decide which end of the bracket to move.
:::

## Reference: Newton's method

- Step: x_{k+1} = x_k − f(x_k)/f′(x_k), the zero of the tangent line.
- Simple root: e_{k+1} ≈ (f″/(2f′)) e_k², quadratic convergence; order p ≈ ln(e₃/e₂)/ln(e₂/e₁).
- Root of multiplicity m: e_{k+1} ≈ ((m − 1)/m) e_k, linear; repair with x − m f/f′ or Newton on f/f′.
- Poor starts can cycle (x³ − 2x + 2 from 0), diverge (arctan beyond 1.39) or reach an unexpected root (fractal basins).
- Reciprocal 1/a: x(2 − a x); inverse square root: x(3 − a x²)/2, needing only multiplication.
- Safeguard with a bracket: accept the Newton step only inside it, otherwise bisect.

As a transfer task, Kepler's equation M = E − e sin E gives a planet's position in its orbit. For eccentricity e = 0.9 and mean anomaly M = 0.1, solve it with plain Newton from E₀ = M and from E₀ = π, measure the order of convergence in each case, and then use a safeguarded version on [0, π]. The next lesson starts integration by adding up thin rectangles: Riemann sums.
