# Riemann sums

How much water flowed through a pipe in a day, how far a car went from its speedometer readings, how much a factory spent on electricity under a tariff that changes by the hour: each is a rate added up over time. When the rate is constant, the answer is rate × time. When it varies, cut the time into short pieces, treat the rate as constant on each, and add the rectangles. That sum, named after Bernhard Riemann, is the definition of the integral, and the question of when and how fast it settles down is the foundation of all of integral calculus and of the numerical methods that compute integrals.

[Accumulation](#/notebook-lab?lesson=math-accumulation) introduced left, right and midpoint rectangles, trapezoids and running totals. This lesson looks at the sums more closely: computing their exact limit by hand with formulas for Σk², trapping an area between guaranteed lower and upper sums, predicting the error of each rule before computing it, what happens when the function jumps (and a function so wild no limit exists), and recognising a limit of sums as an integral in disguise.

Prerequisites: [limits](#/notebook-lab?lesson=math-limits), [continuity](#/notebook-lab?lesson=math-continuity) and [linear approximation](#/notebook-lab?lesson=math-linear-approximation). Run the demos in order: the first one imports the libraries the rest use.

## 1. Sigma notation and an exact limit

Split [a, b] into n equal strips of width Δx = (b − a)/n, with right endpoints x_k = a + kΔx. The **right Riemann sum** is R_n = Σ f(x_k)Δx, written with the sigma sign, Σ, which means "add up for k = 1 to n". The integral ∫ₐᵇ f(x) dx is the limit of such sums as n → ∞, when the limit exists and does not depend on which point of each strip is used.

For f(x) = x² on [0, 1], the sum can be computed exactly. Here x_k = k/n, so R_n = (1/n³)Σk², and the classic formula Σk² = n(n + 1)(2n + 1)/6 gives R_n = (n + 1)(2n + 1)/(6n²). Every R_n is a little more than ⅓, because right endpoints overestimate an increasing function, and the excess shrinks like 1/(2n). Taking n → ∞ gives exactly ⅓, the area Archimedes found for a parabola more than two thousand years ago by a similar argument.

::: math
\[ R_n = \sum_{k=1}^{n} f(x_k)\,\Delta x, \qquad \sum_{k=1}^{n} k^2 = \frac{n(n+1)(2n+1)}{6}, \qquad \int_0^1 x^2\,dx = \lim_{n\to\infty} \frac{(n+1)(2n+1)}{6n^2} = \frac13 \]
In code: compute R_n for x² on [0, 1] exactly with fractions for several n, compare with the closed form, and let SymPy find the sum and its limit symbolically.
:::

Predict before running: how far above ⅓ is R_n when n = 100?

```python type
import math
from fractions import Fraction
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

for n in (1, 2, 4, 10, 100, 1000):
    Rn = sum(Fraction(k, n) ** 2 for k in range(1, n + 1)) * Fraction(1, n)
    closed = Fraction((n + 1) * (2 * n + 1), 6 * n * n)
    print(f"n = {n:4d}: R_n = {str(Rn):>14s} = {float(Rn):.6f}, closed form agrees: {Rn == closed}, excess over 1/3 = {float(Rn - Fraction(1, 3)):.6f}")
k, n = sp.symbols("k n", positive=True, integer=True)
Rn_sym = sp.simplify(sp.summation((k / n) ** 2 / n, (k, 1, n)))
print("SymPy: R_n =", sp.factor(Rn_sym), " limit:", sp.limit(Rn_sym, n, sp.oo))
```

```output
n =    1: R_n =              1 = 1.000000, closed form agrees: True, excess over 1/3 = 0.666667
n =    2: R_n =            5/8 = 0.625000, closed form agrees: True, excess over 1/3 = 0.291667
n =    4: R_n =          15/32 = 0.468750, closed form agrees: True, excess over 1/3 = 0.135417
n =   10: R_n =         77/200 = 0.385000, closed form agrees: True, excess over 1/3 = 0.051667
n =  100: R_n =     6767/20000 = 0.338350, closed form agrees: True, excess over 1/3 = 0.005017
n = 1000: R_n = 667667/2000000 = 0.333834, closed form agrees: True, excess over 1/3 = 0.000500
SymPy: R_n = (n + 1)*(2*n + 1)/(6*n**2)  limit: 1/3
```

The fractions match the closed form exactly for every n. The excess over ⅓ is ½ + ⅙ = ⅔ at n = 1, then about 0.005 at n = 100 and 0.0005 at n = 1000: it is 1/(2n) + 1/(6n²), shrinking in proportion to 1/n. SymPy reproduces the formula and its limit, ⅓.

## 2. Lower and upper sums: an area you can trust

For an increasing function on a strip, the smallest value is at the left end and the largest at the right. So the left sum is a **lower sum**, guaranteed to be below the true area, and the right sum is an **upper sum**, guaranteed to be above it. (For a decreasing function the roles swap.) The area is trapped between them, and the gap between the two sums has a simple form for any monotone function: the strips telescope, leaving |f(b) − f(a)|·Δx.

This turns a sum into a certificate. To compute ln 2 = ∫₁² dx/x with an error guaranteed below 10⁻⁶, the gap |1/2 − 1|·(1/n) = 1/(2n) must be at most 10⁻⁶, so n = 500,000 strips certainly suffice, with no knowledge of the answer. Lower and upper sums are also how integrals are defined for functions that are not monotone (Darboux's version of Riemann's definition): the integral exists exactly when the two can be squeezed together.

::: math
\[ L_n \le \int_a^b f(x)\,dx \le U_n, \qquad U_n - L_n = |f(b) - f(a)|\,\frac{b - a}{n} \ \text{ for monotone } f \]
In code: compute the lower and upper sums for 1/x on [1, 2] with n = 10, 100 and 1000, check that ln 2 lies between them, and compare the gap with the formula.
:::

Predict before running: with n = 1000, how wide is the interval that is guaranteed to contain ln 2?

```python type
f = lambda t: 1 / t
a, b = 1.0, 2.0
for nn in (10, 100, 1000):
    xs = np.linspace(a, b, nn + 1)
    dx = (b - a) / nn
    left, right = np.sum(f(xs[:-1])) * dx, np.sum(f(xs[1:])) * dx
    lower, upper = min(left, right), max(left, right)
    print(f"n = {nn:4d}: {lower:.7f} <= ln 2 <= {upper:.7f}, contains ln 2: {lower <= math.log(2) <= upper}, gap {upper - lower:.2e} (formula {abs(f(b) - f(a)) * dx:.2e})")
print(f"ln 2 = {math.log(2):.7f}; strips for a guaranteed error below 1e-6: {math.ceil(abs(f(b) - f(a)) * (b - a) / 1e-6)}")
```

```output
n =   10: 0.6687714 <= ln 2 <= 0.7187714, contains ln 2: True, gap 5.00e-02 (formula 5.00e-02)
n =  100: 0.6906534 <= ln 2 <= 0.6956534, contains ln 2: True, gap 5.00e-03 (formula 5.00e-03)
n = 1000: 0.6928972 <= ln 2 <= 0.6933972, contains ln 2: True, gap 5.00e-04 (formula 5.00e-04)
ln 2 = 0.6931472; strips for a guaranteed error below 1e-6: 500000
```

Because 1/x decreases, the right sum is the lower one. With n = 1000 the sums squeeze ln 2 into an interval of width 5 × 10⁻⁴, from 0.6929 to 0.6934, and every gap matches |f(b) − f(a)|/n exactly. The estimate of 500,000 strips for 10⁻⁶ is pessimistic, as the next section shows, but it is guaranteed.

::: challenge Guaranteed bounds [easy]
Write `bounds(f, a, b, n)` for a **monotone** f (increasing or decreasing) that returns `(lower, upper)`, the lower and upper sums with n equal strips.
```python starter
def bounds(f, a, b, n):
    dx = (b - a) / n
    left = sum(f(a + k * dx) for k in range(n)) * dx
    right = sum(f(a + k * dx) for k in range(1, n + 1)) * dx
    return left, right
```
```python solution
def bounds(f, a, b, n):
    dx = (b - a) / n
    left = sum(f(a + k * dx) for k in range(n)) * dx
    right = sum(f(a + k * dx) for k in range(1, n + 1)) * dx
    return min(left, right), max(left, right)
```
```python test
_lo, _hi = bounds(lambda t: t * t, 0, 1, 50)
assert _lo < 1 / 3 < _hi, "x^2 increases: the left sum is below, the right sum above."
_lo, _hi = bounds(lambda t: 1 / t, 1, 2, 50)
assert _lo < math.log(2) < _hi, "1/x decreases: now the right sum is the lower one."
assert abs((_hi - _lo) - 0.5 / 50) < 1e-12, "The gap is |f(b) - f(a)| * dx."
"SUCCESS: You trapped an integral between guaranteed bounds."
```
Hint: For a decreasing function, the left endpoints give the larger values. Whichever of the two sums is smaller is the lower bound.
:::

## 3. Predicting the error of each rule

On a strip of width h = Δx, the linear approximation of f predicts the error of each rule. A left-endpoint rectangle misses the triangle between the rectangle and the tangent line, of area about ½f′h², so over the whole interval the left sum's error is about (h/2)(f(b) − f(a)): **first order**, halving when n doubles. A midpoint rectangle's two triangles cancel, because the tangent line at the middle passes through the rectangle's top. What remains comes from curvature, about f″h³/24 per strip, which adds up to (h²/24)(f′(b) − f′(a)): **second order**, quartering when n doubles.

These formulas do more than describe: they let you predict an error before computing it, and they show which rule to use. For a smooth function the midpoint rule is far better for the same number of function evaluations. Both formulas assume f is smooth across each strip, an assumption the next section breaks.

::: math
\[ \int_a^b f\,dx - L_n \approx \frac h2\big(f(b) - f(a)\big), \qquad \int_a^b f\,dx - M_n \approx \frac{h^2}{24}\big(f'(b) - f'(a)\big), \qquad h = \frac{b-a}{n} \]
In code: for ∫₀¹ eˣ dx = e − 1, compute the left and midpoint errors for n = 10, 20, 40, 80, compare with the predictions, and print the ratio when n doubles.
:::

Predict before running: when n doubles from 40 to 80, by what factor does each error shrink?

```python type
exact = math.e - 1
prev = None
for nn in (10, 20, 40, 80):
    h = 1 / nn
    xs = np.arange(nn) * h
    L = np.sum(np.exp(xs)) * h
    M = np.sum(np.exp(xs + h / 2)) * h
    eL, eM = exact - L, exact - M
    pL, pM = h / 2 * (math.e - 1), h * h / 24 * (math.e - 1)
    ratios = f", ratios {prev[0] / eL:.2f} and {prev[1] / eM:.2f}" if prev else ""
    print(f"n = {nn:2d}: left error {eL:.3e} (predicted {pL:.3e}), midpoint error {eM:.3e} (predicted {pM:.3e}){ratios}")
    prev = (eL, eM)
```

```output
n = 10: left error 8.448e-02 (predicted 8.591e-02), midpoint error 7.157e-04 (predicted 7.160e-04)
n = 20: left error 4.260e-02 (predicted 4.296e-02), midpoint error 1.790e-04 (predicted 1.790e-04), ratios 1.98 and 4.00
n = 40: left error 2.139e-02 (predicted 2.148e-02), midpoint error 4.475e-05 (predicted 4.475e-05), ratios 1.99 and 4.00
n = 80: left error 1.072e-02 (predicted 1.074e-02), midpoint error 1.119e-05 (predicted 1.119e-05), ratios 2.00 and 4.00
```

The left-sum errors halve each time n doubles (ratio 2.0) and match the prediction to within a few per cent, the small difference coming from the next term. The midpoint errors fall by a factor of 4 and match their prediction to three digits. At n = 80 the midpoint error is nearly a thousand times smaller than the left one, for the same 80 function values.

## 4. Jumps, and a function with no integral

Riemann sums still converge when f has finitely many jumps, as a time-of-use electricity tariff does. Suppose a factory draws a steady 2 kW and pays £0.10 per kWh from midnight to 7:00, £0.30 from 7:00 to 19:00 and £0.15 after that: the exact daily cost is 2 × (0.1·7 + 0.3·12 + 0.15·5) = £10.10. Away from the jumps every rule is exact, since f is constant there. All the error comes from the strips containing a jump, at most h × (jump size) each. So a jump makes even the midpoint rule first order, unless the grid lines happen to fall on the jumps.

Some functions have no integral at all. The **Dirichlet function** equals 1 at every rational number and 0 at every irrational one. Every strip, however narrow, contains both kinds of number. Choosing rational sample points gives a sum of exactly 1 for every n; choosing irrational ones gives exactly 0. The sums never agree, so no limit exists and the function is not Riemann integrable. (A more powerful theory, Lebesgue's integral, assigns it the value 0, because the rationals are "too few" to have any length.)

::: math
\[ \text{cost} = \int_0^{24} P\,r(t)\,dt, \qquad |\text{error}| \le \sum_{\text{jumps}} h\,|\text{jump}|; \qquad D(x) = \begin{cases} 1 & x \in \mathbb{Q} \\ 0 & x \notin \mathbb{Q} \end{cases} \]
In code: compute the tariff cost with midpoint sums for n = 100 (jumps between grid points) and n = 96 (grid of quarter hours), then evaluate Dirichlet sums on [0, 1] with rational and with irrational sample points, exactly, using SymPy.
:::

Predict before running: with n = 96 strips of a quarter-hour each, how large is the midpoint rule's error?

```python type
def rate(t):
    return 0.10 if t < 7 else 0.30 if t < 19 else 0.15
P, exact_cost = 2.0, 2 * (0.1 * 7 + 0.3 * 12 + 0.15 * 5)
for nn in (100, 96, 1000):
    h = 24 / nn
    M = sum(P * rate((i + 0.5) * h) for i in range(nn)) * h
    print(f"n = {nn:4d} (h = {h:.3f} h): midpoint cost {M:.5f}, error {M - exact_cost:+.5f}, bound 2 jumps x h x jump: {h * P * (0.2 + 0.15):.5f}")

def dirichlet(x):
    return 1 if x.is_rational else 0
for nn in (5, 50):
    rational_tags = [sp.Rational(2 * i + 1, 2 * nn) for i in range(nn)]
    irrational_tags = [t + sp.sqrt(2) / (1000 * nn) for t in rational_tags]
    s_rat = sum(dirichlet(t) for t in rational_tags) * sp.Rational(1, nn)
    s_irr = sum(dirichlet(t) for t in irrational_tags) * sp.Rational(1, nn)
    print(f"Dirichlet, n = {nn}: rational sample points give {s_rat}, irrational ones give {s_irr}")
```

```output
n =  100 (h = 0.240 h): midpoint cost 10.10400, error +0.00400, bound 2 jumps x h x jump: 0.16800
n =   96 (h = 0.250 h): midpoint cost 10.10000, error +0.00000, bound 2 jumps x h x jump: 0.17500
n = 1000 (h = 0.024 h): midpoint cost 10.09920, error -0.00080, bound 2 jumps x h x jump: 0.01680
Dirichlet, n = 5: rational sample points give 1, irrational ones give 0
Dirichlet, n = 50: rational sample points give 1, irrational ones give 0
```

With n = 100 the jumps at 7:00 and 19:00 fall inside strips, and the midpoint cost is off by £0.004, well inside the bound. Ten times as many strips bring it to £0.0008. The bound shrinks in proportion to h, first-order behaviour caused by the jumps, while the actual error depends on where in its strip each jump falls, and here the errors of the two jumps partly cancel. With quarter-hour strips both jumps land on grid lines and the midpoint rule is exact. The Dirichlet sums are 1 and 0 for every n, however fine the strips: no amount of refinement brings them together.

## 5. Limits of sums are integrals in disguise

Read backwards, the definition recognises many limits of sums as integrals. Any sum of the form (1/n)Σ g(k/n) for k = 1 to n is a right Riemann sum for g on [0, 1], so its limit is ∫₀¹ g(x) dx. For example, Σ 1/(n + k) = (1/n)Σ 1/(1 + k/n), which tends to ∫₀¹ dx/(1 + x) = ln 2. Similarly, Σ n/(n² + k²) = (1/n)Σ 1/(1 + (k/n)²) tends to ∫₀¹ dx/(1 + x²) = π/4. The trick is to factor out 1/n so that k and n appear only through k/n.

The same view explains **Monte Carlo integration**: choosing the sample points at random gives a sum whose average is the integral, with an error shrinking like 1/√n. In one dimension that is much slower than the midpoint rule's 1/n², but the random error does not get worse in many dimensions, where grids become hopeless. A later lesson, Monte Carlo methods, develops that idea.

::: math
\[ \lim_{n\to\infty} \frac1n \sum_{k=1}^{n} g\Big(\frac kn\Big) = \int_0^1 g(x)\,dx, \qquad \sum_{k=1}^{n} \frac{1}{n+k} \to \ln 2, \qquad \sum_{k=1}^{n} \frac{n}{n^2 + k^2} \to \frac\pi4 \]
In code: evaluate both sums for growing n and compare with ln 2 and π/4, then compare a midpoint sum with random sample points for ∫₀¹ eˣ dx at n = 1000.
:::

Predict before running: with 1000 random sample points, roughly how many correct digits will the Monte Carlo estimate of e − 1 have?

```python type
for nn in (10, 100, 10000):
    kk = np.arange(1, nn + 1)
    s1 = np.sum(1 / (nn + kk))
    s2 = np.sum(nn / (nn ** 2 + kk ** 2))
    print(f"n = {nn:5d}: sum 1/(n+k) = {s1:.6f} (ln 2 = {math.log(2):.6f}), sum n/(n^2+k^2) = {s2:.6f} (pi/4 = {math.pi / 4:.6f})")
rng = np.random.default_rng(3)
nn = 1000
mid = np.mean(np.exp((np.arange(nn) + 0.5) / nn))
mc = [np.mean(np.exp(rng.random(nn))) for _ in range(5)]
print(f"midpoint, n = 1000: error {abs(mid - (math.e - 1)):.1e}")
print("random sample points, five runs: errors", ", ".join(f"{abs(m - (math.e - 1)):.1e}" for m in mc))
```

```output
n =    10: sum 1/(n+k) = 0.668771 (ln 2 = 0.693147), sum n/(n^2+k^2) = 0.759981 (pi/4 = 0.785398)
n =   100: sum 1/(n+k) = 0.690653 (ln 2 = 0.693147), sum n/(n^2+k^2) = 0.782894 (pi/4 = 0.785398)
n = 10000: sum 1/(n+k) = 0.693122 (ln 2 = 0.693147), sum n/(n^2+k^2) = 0.785373 (pi/4 = 0.785398)
midpoint, n = 1000: error 7.2e-08
random sample points, five runs: errors 1.1e-02, 3.7e-03, 1.4e-02, 1.7e-02, 5.1e-03
```

Both sums approach their integrals, ln 2 ≈ 0.693147 and π/4 ≈ 0.785398, with errors shrinking like 1/n, as right sums should. The midpoint sum with 1000 points is accurate to about 10⁻⁷, while random points give errors of around 10⁻², changing from run to run: one or two correct digits. In one dimension, grids win easily.

::: challenge A sum in disguise [medium]
The sum S_n = Σ_{k=1}^{n} n/(n² + k²) can be written as (1/n)Σ g(k/n). Write the function `g(x)` that makes this exact, and set `limit_value` to the number S_n approaches as n → ∞ (use `math` functions, not a long sum).
```python starter
def g(x):
    return 1 / (1 + x)

limit_value = math.log(2)
```
```python solution
def g(x):
    return 1 / (1 + x * x)

limit_value = math.pi / 4
```
```python test
for _n in (7, 50, 400):
    _S = sum(_n / (_n * _n + _k * _k) for _k in range(1, _n + 1))
    _R = sum(g(_k / _n) for _k in range(1, _n + 1)) / _n
    assert abs(_S - _R) < 1e-12, "(1/n) * sum of g(k/n) must equal the sum exactly: divide top and bottom by n^2."
assert abs(limit_value - math.pi / 4) < 1e-12, "The limit is the integral of g from 0 to 1."
"SUCCESS: You recognised a limit of sums as an integral."
```
Hint: Divide the numerator and denominator of n/(n² + k²) by n²: it becomes (1/n) · 1/(1 + (k/n)²). The integral of 1/(1 + x²) is arctan x.
:::

::: challenge How many strips? [medium]
Write `strips_needed(f, a, b, tol)` for a monotone f, returning the smallest whole number n for which the gap between the upper and lower sums, |f(b) − f(a)|(b − a)/n, is at most `tol`.
```python starter
def strips_needed(f, a, b, tol):
    return int(abs(f(b) - f(a)) * (b - a) / tol)
```
```python solution
def strips_needed(f, a, b, tol):
    return math.ceil(abs(f(b) - f(a)) * (b - a) / tol)
```
```python test
_gap = lambda f, a, b, n: abs(f(b) - f(a)) * (b - a) / n
_n = strips_needed(lambda t: 1 / t, 1, 2, 3e-3)
assert _gap(lambda t: 1 / t, 1, 2, _n) <= 3e-3, "With n strips the guaranteed gap must be within the tolerance."
assert _gap(lambda t: 1 / t, 1, 2, _n - 1) > 3e-3, "And n - 1 strips must not be enough: n is the smallest."
_m = strips_needed(math.exp, 0, 1, 1e-4)
assert _m == 17183, "e - 1 = 1.71828... divided by 1e-4, rounded up."
"SUCCESS: You chose the number of strips from a guaranteed error bound."
```
Hint: The bound says n ≥ |f(b) − f(a)|(b − a)/tol. When the right side is not a whole number, rounding down gives too few strips: round up.
:::

## Reference: Riemann sums

- Riemann sum Σ f(x_k*)Δx; the integral is its limit as Δx → 0, for any choice of sample points x_k*.
- Σk = n(n + 1)/2, Σk² = n(n + 1)(2n + 1)/6 give exact sums for polynomials.
- Monotone f: lower and upper sums bracket the integral, with gap |f(b) − f(a)|(b − a)/n.
- Errors: left/right ≈ (h/2)(f(b) − f(a)), first order; midpoint ≈ (h²/24)(f′(b) − f′(a)), second order.
- Jumps add first-order error, at most h × jump each; the Dirichlet function is not Riemann integrable.
- (1/n)Σ g(k/n) → ∫₀¹ g(x) dx; random sample points give Monte Carlo, error ∝ 1/√n.

As a transfer task, a rain gauge reports rainfall intensity (mm per hour) every 10 minutes during a storm: 0, 2, 6, 14, 22, 18, 9, 4, 1, 0. Compute the total rainfall with left, right and midpoint-style estimates (pair neighbouring readings for the last), explain which is likely closest, and estimate how much the answer could be off by if the intensity only changes monotonically between readings. The next lesson defines the integral properly from these sums and explores its properties: the definite integral.
