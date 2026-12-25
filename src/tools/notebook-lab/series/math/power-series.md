# Power series

How does a calculator compute sin, eˣ or arctan? How did people compute π to hundreds of digits before computers? How do physicists solve equations, such as the one for light near a rainbow's edge, that have no answer in terms of familiar functions? A large part of the answer is the **power series**: a polynomial that goes on forever, a₀ + a₁x + a₂x² + …. Inside a certain interval it behaves exactly like a function, can be differentiated and integrated term by term, and can be computed to any accuracy by stopping after enough terms.

[Infinite series](#/notebook-lab?lesson=math-infinite-series) added up numbers. Here the terms depend on x, so a series defines a function. This lesson covers the radius of convergence and how the ratio test finds it, building new series by differentiating and integrating known ones (and computing π with them), why a perfectly smooth function can have a series that stops converging, solving a differential equation with a series, and evaluating series accurately and efficiently.

Prerequisites: [infinite series](#/notebook-lab?lesson=math-infinite-series), [the fundamental theorem of calculus](#/notebook-lab?lesson=math-fundamental-theorem) and [higher derivatives](#/notebook-lab?lesson=math-higher-derivatives). Run the demos in order: the first one imports the libraries the rest use.

## 1. The radius of convergence

A power series Σaₙxⁿ converges for some values of x and not others, and the set where it converges is always an interval centred at 0, with **radius of convergence** R: it converges for |x| < R and diverges for |x| > R. The ratio test finds R. The ratio of successive terms is |aₙ₊₁/aₙ|·|x|, and this tends to a value below 1 exactly when |x| < lim|aₙ/aₙ₊₁|, so R = lim|aₙ/aₙ₊₁| when that limit exists.

The four basic behaviours: Σxⁿ has R = 1, the geometric series. Σxⁿ/n also has R = 1, and at the edges it converges at x = −1 (to −ln 2) but diverges at x = 1 (the harmonic series), so the endpoints must be checked separately. Σxⁿ/n! has R = ∞: it converges for every x, to eˣ. And Σn!xⁿ has R = 0: it diverges for every x except 0, so it defines no function at all.

::: math
\[ \sum_{n=0}^\infty a_n x^n \text{ converges for } |x| < R, \ \text{diverges for } |x| > R, \qquad R = \lim_{n\to\infty} \Big|\frac{a_n}{a_{n+1}}\Big| \]
In code: estimate R for the four series from the ratio of coefficients at n = 100, then print partial sums of Σxⁿ/n at x = −1 and x = 1, and of Σxⁿ/n! at x = 5.
:::

Predict before running: what happens to the partial sums of Σxⁿ/n at x = 1 and at x = −1?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.special import airy

coeffs = {
    "x^n": lambda n: 1.0,
    "x^n / n": lambda n: 1 / n,
    "x^n / n!": lambda n: math.exp(-math.lgamma(n + 1)),
    "n! x^n": lambda n: math.exp(math.lgamma(n + 1)),
}
for name, a in coeffs.items():
    print(f"{name:9s}: |a_n / a_(n+1)| at n = 100: {a(100) / a(101):.4g}")
for xv in (-1.0, 1.0):
    sums = [sum(xv ** n / n for n in range(1, N + 1)) for N in (10, 1000, 100000)]
    print(f"sum x^n/n at x = {xv:+.0f}: partial sums to 10, 1e3, 1e5 terms: " + ", ".join(f"{s:.5f}" for s in sums))
print(f"sum x^n/n! at x = 5 with 30 terms: {sum(5.0 ** n / math.factorial(n) for n in range(30)):.10f}, e^5 = {math.exp(5):.10f}")
```

```output
x^n      : |a_n / a_(n+1)| at n = 100: 1
x^n / n  : |a_n / a_(n+1)| at n = 100: 1.01
x^n / n! : |a_n / a_(n+1)| at n = 100: 101
n! x^n   : |a_n / a_(n+1)| at n = 100: 0.009901
sum x^n/n at x = -1: partial sums to 10, 1e3, 1e5 terms: -0.64563, -0.69265, -0.69314
sum x^n/n at x = +1: partial sums to 10, 1e3, 1e5 terms: 2.92897, 7.48547, 12.09015
sum x^n/n! at x = 5 with 30 terms: 148.4131591026, e^5 = 148.4131591026
```

The coefficient ratios give R ≈ 1, 1, about 100 (growing without limit, so R = ∞) and about 0.01 (shrinking to 0). At x = −1 the series Σxⁿ/n settles at −0.69315 = −ln 2; at x = 1 it keeps growing like ln n, about 12.1 after 100,000 terms. At x = 5, thirty terms of Σxⁿ/n! give e⁵ to ten decimal places.

::: challenge Evaluate a polynomial with Horner's method [easy]
A power series is evaluated as a polynomial. Write `horner(coeffs, x)` where `coeffs` = [a₀, a₁, …, aₙ] lists the coefficients from the constant term **upward**, returning a₀ + a₁x + … + aₙxⁿ with Horner's nesting a₀ + x(a₁ + x(a₂ + …)), using no powers (`**`).
```python starter
def horner(coeffs, x):
    result = 0.0
    for c in coeffs:
        result = result * x + c
    return result
```
```python solution
def horner(coeffs, x):
    result = 0.0
    for c in reversed(coeffs):
        result = result * x + c
    return result
```
```python test
assert abs(horner([1, 2, 3], 2.0) - 17.0) < 1e-12, "1 + 2x + 3x^2 at x = 2 is 17 (the reversed polynomial would give 11)."
assert abs(horner([1 / math.factorial(n) for n in range(25)], 1.0) - math.e) < 1e-14, "25 terms of the exponential series at x = 1."
assert abs(horner([5], 3.0) - 5.0) < 1e-12, "A constant."
assert "**" not in _source, "Horner's method needs no powers."
"SUCCESS: You evaluated a polynomial with n multiplications."
```
Hint: Start from the highest coefficient: result = aₙ, then repeatedly result = result·x + the next lower coefficient. The list is in increasing order, so walk it backwards.
:::

## 2. Differentiating and integrating term by term

Inside its radius of convergence, a power series can be differentiated and integrated one term at a time, and the new series has the same radius. Starting from the geometric series 1/(1 − x) = Σxⁿ, differentiating gives 1/(1 − x)² = Σnxⁿ⁻¹. Replacing x by −x² gives 1/(1 + x²) = Σ(−1)ⁿx²ⁿ, and integrating that from 0 gives the **arctangent series** arctan x = x − x³/3 + x⁵/5 − …, valid for |x| ≤ 1.

At x = 1 the arctangent series gives π/4 = 1 − ⅓ + ⅕ − …, the Leibniz series, which converges far too slowly to be useful (an error of about 1/n after n terms). Its value comes from smaller x, where the terms shrink geometrically. In 1706 John Machin found π/4 = 4 arctan(1/5) − arctan(1/239), with which he computed π to 100 digits by hand; formulas like his held most records for π until the 1980s.

::: math
\[ \frac{1}{1 + x^2} = \sum_{n=0}^\infty (-1)^n x^{2n}, \qquad \arctan x = \int_0^x \frac{dt}{1 + t^2} = \sum_{n=0}^\infty \frac{(-1)^n x^{2n+1}}{2n + 1}, \qquad \frac\pi4 = 4\arctan\frac15 - \arctan\frac{1}{239} \]
In code: sum the arctangent series at x = 1, 1/5 and 1/239 with a given number of terms, compare the Leibniz series with Machin's formula for π, and count the terms each needs.
:::

Predict before running: how many terms of the arctangent series at x = 1/5 are needed for double precision?

```python type
def arctan_series(xv, terms):
    return sum((-1) ** n * xv ** (2 * n + 1) / (2 * n + 1) for n in range(terms))
for terms in (10, 1000, 100000):
    print(f"Leibniz, {terms:>6} terms: pi error {abs(4 * arctan_series(1.0, terms) - math.pi):.2e}")
for terms in (2, 4, 8, 11):
    machin = 4 * (4 * arctan_series(1 / 5, terms) - arctan_series(1 / 239, terms))
    print(f"Machin, {terms:2d} terms each: pi error {abs(machin - math.pi):.2e}")
n_needed = next(n for n in range(1, 100) if (1 / 5) ** (2 * n + 1) / (2 * n + 1) < 1e-17)
print(f"terms of arctan(1/5) until the next term is below 1e-17: {n_needed}")
```

```output
Leibniz,     10 terms: pi error 9.98e-02
Leibniz,   1000 terms: pi error 1.00e-03
Leibniz, 100000 terms: pi error 1.00e-05
Machin,  2 terms each: pi error 9.96e-04
Machin,  4 terms each: pi error 8.81e-07
Machin,  8 terms each: pi error 1.19e-12
Machin, 11 terms each: pi error 4.44e-16
terms of arctan(1/5) until the next term is below 1e-17: 11
```

The Leibniz series gains one digit for each tenfold increase in terms: 100,000 terms leave an error of 10⁻⁵. Machin's formula gains about 1.4 digits per term, because each term of arctan(1/5) is 25 times smaller than the last: 8 terms of each series give π to about 12 digits, and 11 terms to full double precision.

## 3. Why the radius is what it is

The series for 1/(1 + x²) has radius 1, although the function is perfectly smooth on the whole real line: it never blows up, and has derivatives of every order everywhere. Yet the series diverges at x = 1.1. The reason lives in the **complex numbers**. As a function of a complex variable z, 1/(1 + z²) blows up at z = i and z = −i, both at distance 1 from 0. A power series converges in a disc in the complex plane, and the disc stops at the nearest point where the function misbehaves. Real numbers alone cannot explain the radius.

This has a practical side. A power series is only useful well inside its radius, and the radius can be found by locating the nearest complex singularity: for a rational function, the nearest root of the denominator. For 1/(1 + x²), a series around 0 is useless beyond |x| = 1 even for real x. Centring the series elsewhere, say at x = 2, gives a new radius, the distance from 2 to ±i, which is √5.

::: math
\[ \frac{1}{1 + z^2} \text{ blows up at } z = \pm i, \qquad R = |{\pm i} - 0| = 1, \qquad \text{centred at } 2: R = |2 - i| = \sqrt5 \approx 2.24 \]
In code: compare partial sums of Σ(−1)ⁿx²ⁿ with 1/(1 + x²) at x = 0.5, 0.9, 1.0 and 1.1, and plot partial sums of increasing length against the function on [−1.3, 1.3].
:::

Predict before running: at x = 1.1, what do the partial sums do as more terms are added?

```python type
f = lambda xv: 1 / (1 + xv * xv)
for xv in (0.5, 0.9, 1.0, 1.1):
    vals = [sum((-1) ** n * xv ** (2 * n) for n in range(N)) for N in (10, 11, 50, 51)]
    print(f"x = {xv}: f = {f(xv):.6f}; partial sums with 10, 11, 50, 51 terms: " + ", ".join(f"{v:.4g}" for v in vals))
xs = np.linspace(-1.3, 1.3, 400)
plt.plot(xs, f(xs), "k", lw=2, label="1/(1+x^2)")
for N in (4, 10, 30):
    plt.plot(xs, sum((-1) ** n * xs ** (2 * n) for n in range(N)), label=f"{N} terms")
plt.ylim(-1, 2); plt.axvline(1, ls=":", color="gray"); plt.axvline(-1, ls=":", color="gray"); plt.legend(); plt.show()
```

```output
x = 0.5: f = 0.800000; partial sums with 10, 11, 50, 51 terms: 0.8, 0.8, 0.8, 0.8
x = 0.9: f = 0.552486; partial sums with 10, 11, 50, 51 terms: 0.4853, 0.6069, 0.5525, 0.5525
x = 1.0: f = 0.500000; partial sums with 10, 11, 50, 51 terms: 0, 1, 0, 1
x = 1.1: f = 0.452489; partial sums with 10, 11, 50, 51 terms: -2.592, 4.136, -6235, 7545
```

At x = 0.5 the partial sums agree with f to all digits shown. At 0.9 they converge, slowly, with consecutive partial sums straddling the value. At 1.0 they alternate between 0 and 1 forever, and at 1.1 they swing wider and wider, reaching values in the thousands. The plot shows every partial sum hugging the function inside (−1, 1) and peeling away sharply at the edges, the radius set by the invisible complex points ±i.

## 4. Solving a differential equation with a series

When an equation has no solution in familiar functions, a power series often still works. Substitute y = Σaₙxⁿ, match the coefficients of each power of x, and get a **recurrence** for the aₙ. For y″ = −y, this gives aₙ₊₂ = −aₙ/((n + 2)(n + 1)), and the two starting values a₀ = 1, a₁ = 0 produce exactly the series of cos x. That is one way to define cosine without triangles.

The **Airy equation** y″ = xy describes light near a caustic (the bright edge of a rainbow) and a quantum particle in a uniform field. Its series recurrence is aₙ₊₂ = aₙ₋₁/((n + 2)(n + 1)), with a₂ = 0. Its solutions, the Airy functions, oscillate for negative x and decay or grow for positive x. Because the coefficients shrink faster than any geometric series, the series converges for every x, and with enough terms it matches SciPy's built-in Airy function.

::: math
\[ y'' = xy, \quad y = \sum a_n x^n \;\Rightarrow\; (n + 2)(n + 1)\,a_{n+2} = a_{n-1}, \quad a_2 = 0, \qquad \operatorname{Ai}(0) = \frac{1}{3^{2/3}\Gamma(2/3)}, \quad \operatorname{Ai}'(0) = -\frac{1}{3^{1/3}\Gamma(1/3)} \]
In code: build 200 Airy coefficients from the recurrence with the starting values of Ai, evaluate the series by Horner's nesting on [−10, 3], and compare with `scipy.special.airy`.
:::

Predict before running: where is the series least accurate, at x = −10 or at x = 2?

```python type
def nested(c, xv):
    total = 0.0
    for coef in reversed(c):
        total = total * xv + coef
    return total

N = 200
a = [0.0] * N
a[0] = 1 / (3 ** (2 / 3) * math.gamma(2 / 3))
a[1] = -1 / (3 ** (1 / 3) * math.gamma(1 / 3))
a[2] = 0.0
for n in range(1, N - 2):
    a[n + 2] = a[n - 1] / ((n + 2) * (n + 1))
for xv in (-10.0, -5.0, 0.0, 2.0):
    series_val = nested(a, xv)
    ai = airy(xv)[0]
    print(f"x = {xv:+5.1f}: series {series_val:+.10f}, scipy Ai {ai:+.10f}, difference {abs(series_val - ai):.1e}")
xs = np.linspace(-10, 3, 400)
plt.plot(xs, [nested(a, v) for v in xs], label="series, 200 terms")
plt.plot(xs, airy(xs)[0], "--", label="scipy Ai")
plt.axhline(0, color="gray"); plt.legend(); plt.show()
```

```output
x = -10.0: series +0.0402412423, scipy Ai +0.0402412385, difference 3.8e-09
x =  -5.0: series +0.3507610090, scipy Ai +0.3507610090, difference 6.6e-15
x =  +0.0: series +0.3550280539, scipy Ai +0.3550280539, difference 0.0e+00
x =  +2.0: series +0.0349241304, scipy Ai +0.0349241304, difference 5.6e-17
```

At 0, −5 and 2 the series matches SciPy to 14 digits or better. At −10 the difference grows to about 4 × 10⁻⁹: there the individual terms reach about 2 × 10⁷, and they cancel down to a value of about 0.04, so their rounding errors, around 10⁻⁹ each, survive in the answer. (With only 80 terms the series is not even close at −10: the terms have not yet begun to shrink.) The plot shows the oscillating left side and the rapid decay on the right. Libraries switch to other formulas for large |x| for exactly this reason.

## 5. Evaluating series accurately

The exponential series converges for every x, but that does not make it a good way to compute every value. For e⁻²⁰, the terms (−20)ⁿ/n! alternate in sign and grow to about 4 × 10⁷ before they shrink, while the answer is about 2 × 10⁻⁹. Adding numbers of size 10⁷ with 16-digit arithmetic leaves errors around 10⁻⁹, as large as the answer itself: the series is correct mathematically and useless numerically. This is cancellation, met in [condition numbers](#/notebook-lab?lesson=math-condition-numbers).

The cure is to avoid the cancellation, not to add more terms. Computing e²⁰ by the series (all terms positive, no cancellation) and taking its reciprocal gives full accuracy. Real libraries go further: they reduce the argument first, writing eˣ = 2ᵏ·eʳ with |r| small, so that only a few terms of a rapidly converging series are needed. The rule is general: choose a form of the series whose terms are small and of one sign.

::: math
\[ e^{-20} = \sum_{n=0}^\infty \frac{(-20)^n}{n!} \text{ (terms up to } 4\times10^7\text{, cancellation)}, \qquad e^{-20} = \frac{1}{\sum 20^n/n!} \text{ (no cancellation)}, \qquad e^x = 2^k e^r,\ |r| \le \tfrac12\ln 2 \]
In code: compute e⁻²⁰ by summing the alternating series directly, by the reciprocal of the series for e²⁰, and by argument reduction, and print the largest term and the relative error of each.
:::

Predict before running: how many correct digits does the direct alternating series give for e⁻²⁰?

```python type
xv = -20.0
terms = [xv ** n / math.factorial(n) for n in range(120)]
direct = sum(terms)
recip = 1 / sum(20.0 ** n / math.factorial(n) for n in range(120))
k = round(xv / math.log(2))
r_red = xv - k * math.log(2)
reduced = 2.0 ** k * sum(r_red ** n / math.factorial(n) for n in range(20))
true = math.exp(xv)
print(f"largest term size {max(abs(t) for t in terms):.2e}, true value {true:.6e}")
for name, v in (("direct alternating series", direct), ("1 / series for e^20", recip), (f"argument reduction (k = {k}, r = {r_red:.4f})", reduced)):
    print(f"{name:40s}: {v:.10e}, relative error {abs(v - true) / true:.1e}")
```

```output
largest term size 4.31e+07, true value 2.061154e-09
direct alternating series               : 1.4770869608e-09, relative error 2.8e-01
1 / series for e^20                     : 2.0611536224e-09, relative error 0.0e+00
argument reduction (k = -29, r = 0.1013): 2.0611536224e-09, relative error 8.0e-16
```

The largest term is about 4.3 × 10⁷, and the direct sum is wrong already in the first digit, about 1.48 × 10⁻⁹ instead of 2.06 × 10⁻⁹, a relative error of about 30%, even though every term was computed correctly. The reciprocal of the e²⁰ series and the argument-reduced version are both accurate to about 16 digits. The same mathematical series, arranged differently, gives garbage or full precision.

::: challenge Choose a safe evaluation [medium]
Write `exp_series(x, terms=60)` that computes eˣ from the power series accurately for any x between −50 and 50: for negative x, compute the series for e^{|x|} and take its reciprocal, so the terms never cancel.
```python starter
def exp_series(x, terms=60):
    return sum(x ** n / math.factorial(n) for n in range(terms))
```
```python solution
def exp_series(x, terms=60):
    ax, s, term = abs(x), 0.0, 1.0
    for n in range(max(terms, int(3 * ax) + 30)):
        s += term
        term *= ax / (n + 1)
    return s if x >= 0 else 1 / s
```
```python test
for _x in (-30.0, -20.0, -1.0, 0.0, 1.5, 20.0):
    assert abs(exp_series(_x) - math.exp(_x)) / math.exp(_x) < 1e-12, f"e^{_x} must be accurate to 12 digits."
assert abs(exp_series(-50.0) - math.exp(-50.0)) / math.exp(-50.0) < 1e-12, "Even e^-50, where the direct series is hopeless."
"SUCCESS: You evaluated a power series without cancellation."
```
Hint: For x < 0 every term of the series for e^{|x|} is positive. Take its reciprocal. Make sure there are enough terms for large |x|: the terms only start shrinking after n passes |x|. Build each term from the previous one (multiply by |x|/(n + 1)) rather than dividing by n!, which overflows a float beyond n = 170.
:::

## Reference: power series

- Σaₙxⁿ converges for |x| < R, diverges for |x| > R; R = lim|aₙ/aₙ₊₁|; check the endpoints separately.
- Term-by-term differentiation and integration keep R: arctan x = Σ(−1)ⁿx²ⁿ⁺¹/(2n + 1); Machin π/4 = 4 arctan ⅕ − arctan 1/239.
- R is the distance to the nearest complex singularity: 1/(1 + x²) has R = 1 because of ±i.
- Series solutions: substitute Σaₙxⁿ, match powers, solve the recurrence (cos from y″ = −y; Airy from y″ = xy).
- Evaluate with Horner's method; avoid cancelling terms (e⁻²⁰ = 1/e²⁰; argument reduction).

As a transfer task, find the power series of ln(1 + x) by integrating the series for 1/(1 + x), determine its radius of convergence and what happens at x = ±1, and use it to compute ln 2 two ways: directly at x = 1, and as ln 2 = −ln(1 − ½) using x = −½. Compare how many terms each needs for 10 digits. The next lesson finds the power series of any smooth function from its derivatives: Taylor series.
