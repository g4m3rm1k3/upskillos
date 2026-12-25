# Taylor series

If you know everything about a function at one point, its value, its slope, how the slope changes, and so on through every derivative, how much do you know about it elsewhere? For most functions met in science, everything. The **Taylor series** rebuilds a function from its derivatives at a single point, as a power series. It is how sin, eˣ and ln are computed, how physicists simplify equations (the small-angle pendulum, relativity at low speed), how numerical methods for derivatives and differential equations are designed and analysed, and how integrals with no formula, such as the bell curve's, are computed to any accuracy.

[Power series](#/notebook-lab?lesson=math-power-series) studied series with given coefficients. Here the coefficients come from a function, aₙ = f⁽ⁿ⁾(a)/n!. This lesson builds Taylor polynomials and watches them converge, shows how the choice of centre matters, meets a smooth function whose Taylor series is useless, builds new series from known ones to compute the error function, and uses Taylor expansions to design finite-difference formulas.

Prerequisites: [power series](#/notebook-lab?lesson=math-power-series), [higher derivatives](#/notebook-lab?lesson=math-higher-derivatives) and [linear approximation](#/notebook-lab?lesson=math-linear-approximation). Run the demos in order: the first one imports the libraries the rest use.

## 1. Matching derivatives at a point

The [linear approximation](#/notebook-lab?lesson=math-linear-approximation) matched a function's value and slope at a point. Matching more derivatives gives better approximations. A polynomial p(x) = Σcₖ(x − a)ᵏ has p⁽ᵏ⁾(a) = k!·cₖ, because differentiating k times turns (x − a)ᵏ into k! and kills all lower powers. So to match f's first n derivatives at a, take cₖ = f⁽ᵏ⁾(a)/k!. This is the **Taylor polynomial** of degree n, and letting n → ∞ gives the **Taylor series**. Centred at a = 0, it is also called a Maclaurin series.

For eˣ every derivative at 0 is 1, giving Σxᵏ/k!. For sin x the derivatives at 0 cycle through 0, 1, 0, −1, giving x − x³/3! + x⁵/5! − …. Plotting the Taylor polynomials of sin of degree 1, 3, 5, … shows each one hugging the sine curve over a wider interval: degree 1 is the small-angle approximation, good to a few degrees; degree 9 follows the curve through more than a full half wave.

::: math
\[ f(x) = \sum_{k=0}^{\infty} \frac{f^{(k)}(a)}{k!}(x - a)^k, \qquad \sin x = x - \frac{x^3}{3!} + \frac{x^5}{5!} - \cdots, \qquad e^x = \sum_{k=0}^\infty \frac{x^k}{k!} \]
In code: build Taylor polynomials with SymPy's `series` for eˣ, sin x and ln(1 + x) at 0, then plot those of sin with degrees 1, 3, 5, 7 and 9 and print each one's error at x = π.
:::

Predict before running: which is the smallest degree of Taylor polynomial of sin whose value at x = π is within 0.01 of the true value 0?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import quad

x = sp.symbols("x")
for expr in (sp.exp(x), sp.sin(x), sp.log(1 + x)):
    print(f"{str(expr):10s}: {sp.series(expr, x, 0, 7)}")
xs = np.linspace(-2 * np.pi, 2 * np.pi, 600)
plt.plot(xs, np.sin(xs), "k", lw=2, label="sin x")
for deg in (1, 3, 5, 7, 9, 11, 13):
    poly = sp.lambdify(x, sp.series(sp.sin(x), x, 0, deg + 1).removeO())
    if deg <= 9:
        plt.plot(xs, poly(xs), label=f"degree {deg}")
    print(f"degree {deg:2d}: value at pi {poly(math.pi):+.6f}")
plt.ylim(-2, 2); plt.legend(fontsize=8); plt.show()
```

```output
exp(x)    : 1 + x + x**2/2 + x**3/6 + x**4/24 + x**5/120 + x**6/720 + O(x**7)
sin(x)    : x - x**3/6 + x**5/120 + O(x**7)
log(x + 1): x - x**2/2 + x**3/3 - x**4/4 + x**5/5 - x**6/6 + O(x**7)
degree  1: value at pi +3.141593
degree  3: value at pi -2.026120
degree  5: value at pi +0.524044
degree  7: value at pi -0.075221
degree  9: value at pi +0.006925
degree 11: value at pi -0.000445
degree 13: value at pi +0.000021
```

SymPy reproduces the familiar series: eˣ with all coefficients 1/k!, sin with only odd powers and alternating signs, and ln(1 + x) = x − x²/2 + x³/3 − …. At x = π the degree-1 polynomial gives π instead of 0; degree 5 is still about 0.52 off, degree 7 about 0.075 off and degree 9 about 0.007 off: degree 9 is the first within 0.01. The plot shows each polynomial peeling away from sin a little further out than the one before.

::: challenge Build a Taylor polynomial [easy]
Write `taylor_poly(derivs, a, x)` where `derivs` = [f(a), f′(a), f″(a), …] lists a function's derivatives at the point a, returning the value at x of the Taylor polynomial built from them.
```python starter
def taylor_poly(derivs, a, x):
    return sum(d * (x - a) ** k for k, d in enumerate(derivs))
```
```python solution
def taylor_poly(derivs, a, x):
    return sum(d * (x - a) ** k / math.factorial(k) for k, d in enumerate(derivs))
```
```python test
_sin_derivs = [0, 1, 0, -1] * 4
assert abs(taylor_poly(_sin_derivs, 0, 0.5) - math.sin(0.5)) < 1e-12, "Sixteen derivatives of sin at 0 give sin(0.5) to 12 digits."
assert abs(taylor_poly([1] * 20, 0, 1.0) - math.e) < 1e-12, "All derivatives of e^x at 0 are 1."
_sq = [2, 1 / 4, -1 / 32, 3 / 256]
assert abs(taylor_poly(_sq, 4, 4.1) - math.sqrt(4.1)) < 1e-7, "sqrt x about 4 to third order: better than the tangent line."
"SUCCESS: You rebuilt a function from its derivatives."
```
Hint: The coefficient of (x − a)ᵏ is f⁽ᵏ⁾(a)/k!, because differentiating (x − a)ᵏ k times produces the factor k!.
:::

## 2. The centre matters

A Taylor series converges within some radius of its centre, at most the distance to the nearest complex point where the function misbehaves, as the [power series lesson](#/notebook-lab?lesson=math-power-series) showed. For ln x the trouble is at x = 0, so a series centred at a = 1 has radius 1 and cannot reach x = 3, while a series centred at a = 2 has radius 2 and can. Even inside the radius, accuracy falls off with distance from the centre, so it pays to centre the series near where it will be used.

This is why calculators reduce the argument before using a series: they compute ln x by writing x = 2ᵏ·m with m between 1 and 2, so ln x = k ln 2 + ln m and the series is only needed near 1. For square roots near 4, centring at 4 and keeping the quadratic term improves on the tangent line from the linear approximation lesson by about two orders of magnitude.

::: math
\[ \ln x = \ln a + \sum_{k=1}^\infty \frac{(-1)^{k+1}}{k}\Big(\frac{x - a}{a}\Big)^k \ \ (|x - a| < a), \qquad \sqrt x \approx 2 + \frac{x - 4}{4} - \frac{(x - 4)^2}{64} \]
In code: compute ln 3 from 30 terms of the series centred at a = 1 and at a = 2, and the error of first-, second- and third-order Taylor approximations of √4.4.
:::

Predict before running: what happens when the series for ln x centred at 1 is used at x = 3?

```python type
def ln_series(xv, a, terms):
    u = (xv - a) / a
    return math.log(a) + sum((-1) ** (k + 1) * u ** k / k for k in range(1, terms + 1))
for a in (1.0, 2.0):
    print(f"ln 3 from 30 terms centred at {a}: {ln_series(3.0, a, 30):.6g} (true {math.log(3):.6f})")
sq_derivs = [2, 1 / 4, -1 / 32, 3 / 256]
for order in (1, 2, 3):
    approx = sum(d * 0.4 ** k / math.factorial(k) for k, d in enumerate(sq_derivs[:order + 1]))
    print(f"sqrt(4.4), order {order}: {approx:.8f}, error {abs(approx - math.sqrt(4.4)):.2e}")
```

```output
ln 3 from 30 terms centred at 1.0: -2.3593e+07 (true 1.098612)
ln 3 from 30 terms centred at 2.0: 1.09861 (true 1.098612)
sqrt(4.4), order 1: 2.10000000, error 2.38e-03
sqrt(4.4), order 2: 2.09750000, error 1.18e-04
sqrt(4.4), order 3: 2.09762500, error 7.30e-06
```

Centred at 1, the series for ln 3 diverges: its terms (−1)ᵏ⁺¹2ᵏ/k grow, and thirty of them sum to an enormous number. Centred at 2, where 3 lies inside the radius, thirty terms give ln 3 to about ten digits. For √4.4, the tangent line is off by about 2.4 × 10⁻³; adding the quadratic term cuts the error to about 1.2 × 10⁻⁴, and the cubic term to about 7 × 10⁻⁶: each term gains a factor of 15 to 20 here, because the step 0.4 is a tenth of the distance 4 to the trouble at 0.

## 3. A smooth function the series cannot see

A function whose Taylor series converges to it near every point is called **analytic**. Polynomials, eˣ, sin, cos, ln and their combinations all are. But having derivatives of every order is not enough. The function f(x) = e^{−1/x²} (with f(0) = 0) is so flat at 0 that every one of its derivatives there is zero. Its Taylor series at 0 is therefore 0 + 0x + 0x² + …, which converges everywhere, to the zero function, and is wrong at every x except 0.

The function is not zero: f(1) = e⁻¹ ≈ 0.37, and f(0.5) = e⁻⁴ ≈ 0.018. It is just smaller near 0 than any power of x, which is why all its Taylor coefficients vanish. Functions like this are useful as "bump functions" that switch on smoothly, used in physics and to blend shapes in computer graphics, and they are a warning: a Taylor series describes a function only if the function is analytic, which has to be known separately.

::: math
\[ f(x) = e^{-1/x^2},\ f(0) = 0: \qquad f^{(k)}(0) = 0 \text{ for every } k, \qquad \lim_{x\to 0} \frac{e^{-1/x^2}}{x^n} = 0 \text{ for every } n \]
In code: compute the first few derivatives of e^{−1/x²} with SymPy and their limits at 0, and compare f with x¹⁰ near 0.
:::

Predict before running: at x = 0.1, which is larger, e^{−1/x²} or x¹⁰?

```python type
f_flat = sp.exp(-1 / x ** 2)
for k in range(0, 5):
    dk = sp.diff(f_flat, x, k)
    print(f"derivative {k}: limit at 0 = {sp.limit(dk, x, 0)}")
for xv in (0.5, 0.2, 0.1):
    print(f"x = {xv}: e^(-1/x^2) = {math.exp(-1 / xv ** 2):.3e}, x^10 = {xv ** 10:.3e}")
print(f"f(1) = {math.exp(-1):.4f}: the Taylor series at 0 predicts 0")
```

```output
derivative 0: limit at 0 = 0
derivative 1: limit at 0 = 0
derivative 2: limit at 0 = 0
derivative 3: limit at 0 = 0
derivative 4: limit at 0 = 0
x = 0.5: e^(-1/x^2) = 1.832e-02, x^10 = 9.766e-04
x = 0.2: e^(-1/x^2) = 1.389e-11, x^10 = 1.024e-07
x = 0.1: e^(-1/x^2) = 3.720e-44, x^10 = 1.000e-10
f(1) = 0.3679: the Taylor series at 0 predicts 0
```

Every derivative tends to 0 at x = 0, so the Taylor series at 0 is identically zero. Near 0 the function is fantastically small: at x = 0.1 it is about 4 × 10⁻⁴⁴, while x¹⁰ is 10⁻¹⁰. Yet at x = 1 it is 0.37, where the series predicts 0. All the information about the function is invisible to its derivatives at 0.

## 4. New series from old: the error function

Computing derivatives by hand quickly becomes hopeless; e^{−x²} has messier derivatives at each step. It is easier to build new Taylor series from known ones. Substituting −x² into eᵘ = Σuⁿ/n! gives e^{−x²} = Σ(−1)ⁿx²ⁿ/n!. By the uniqueness of power series, this must be its Taylor series, without computing a single derivative. Series can also be multiplied, divided and composed in the same way.

Integrating term by term then gives a series for an integral with no elementary formula. The **error function** erf(x) = (2/√π)∫₀ˣ e^{−t²} dt, central to statistics, becomes (2/√π)Σ(−1)ⁿx²ⁿ⁺¹/(n!(2n + 1)). The same trick gives the sine integral from sin t/t and the Fresnel integrals of optics. For moderate x this series is how such functions are computed; for large x, where the terms grow before shrinking, a different expansion takes over.

::: math
\[ e^{-x^2} = \sum_{n=0}^\infty \frac{(-1)^n x^{2n}}{n!}, \qquad \operatorname{erf}(x) = \frac{2}{\sqrt\pi}\int_0^x e^{-t^2}\,dt = \frac{2}{\sqrt\pi}\sum_{n=0}^\infty \frac{(-1)^n x^{2n+1}}{n!\,(2n+1)} \]
In code: check the substituted series for e^{−x²} against SymPy's, then compute erf(x) at x = 0.5, 1 and 2 from 10, 20 and 40 terms of the series and compare with `math.erf`.
:::

Predict before running: does erf(2) need more or fewer terms than erf(0.5) for the same accuracy, and why?

```python type
sub = sum((-1) ** n * x ** (2 * n) / sp.factorial(n) for n in range(5))
print("substituted series:", sp.expand(sub))
print("SymPy series:      ", sp.series(sp.exp(-x ** 2), x, 0, 10).removeO())
def erf_series(xv, terms):
    return 2 / math.sqrt(math.pi) * sum((-1) ** n * xv ** (2 * n + 1) / (math.factorial(n) * (2 * n + 1)) for n in range(terms))
for xv in (0.5, 1.0, 2.0):
    errs = ", ".join(f"{abs(erf_series(xv, t) - math.erf(xv)):.1e}" for t in (10, 20, 40))
    print(f"erf({xv}) = {math.erf(xv):.12f}; series errors with 10, 20, 40 terms: {errs}")
```

```output
substituted series: x**8/24 - x**6/6 + x**4/2 - x**2 + 1
SymPy series:       x**8/24 - x**6/6 + x**4/2 - x**2 + 1
erf(0.5) = 0.520499877813; series errors with 10, 20, 40 terms: 6.9e-15, 0.0e+00, 0.0e+00
erf(1.0) = 0.842700792950; series errors with 10, 20, 40 terms: 1.4e-08, 0.0e+00, 0.0e+00
erf(2.0) = 0.995322265019; series errors with 10, 20, 40 terms: 2.3e-02, 2.1e-08, 3.3e-16
```

The substituted series matches SymPy's term for term. For erf(0.5), 10 terms are already accurate to about 10⁻¹⁴; for erf(1), 10 terms leave about 10⁻⁸ and 20 reach full precision; for erf(2) the terms grow at first (by about x² = 4 per step before the factorial wins), so 10 terms are off by 0.02 and 20 still leave an error of about 2 × 10⁻⁸, while 40 terms reach full precision. The further from the centre, the more terms are needed, and the more the terms cancel.

::: challenge The error function by series [medium]
Write `erf_series(x, terms=40)` computing erf(x) = (2/√π)Σ_{n=0}^{terms−1} (−1)ⁿx²ⁿ⁺¹/(n!(2n + 1)).
```python starter
def erf_series(x, terms=40):
    return 2 / math.sqrt(math.pi) * sum((-1) ** n * x ** (2 * n + 1) / (2 * n + 1) for n in range(terms))
```
```python solution
def erf_series(x, terms=40):
    return 2 / math.sqrt(math.pi) * sum((-1) ** n * x ** (2 * n + 1) / (math.factorial(n) * (2 * n + 1)) for n in range(terms))
```
```python test
for _x in (0.1, 0.5, 1.0, 1.5):
    assert abs(erf_series(_x) - math.erf(_x)) < 1e-13, f"erf({_x}) must match math.erf."
assert abs(erf_series(-0.7) + math.erf(0.7)) < 1e-13, "erf is odd."
"SUCCESS: You built a series for an integral with no formula."
```
Hint: The series for e^{−t²} has 1/n! from the exponential series. Integrating t²ⁿ from 0 to x gives x²ⁿ⁺¹/(2n + 1), so each term needs both factors.
:::

## 5. Designing finite differences with Taylor series

Taylor series are the main tool for building and analysing numerical methods. Expanding f(x ± h) around x gives f(x ± h) = f ± hf′ + (h²/2)f″ ± (h³/6)f‴ + …. Subtracting the two cancels the even terms, so (f(x + h) − f(x − h))/(2h) = f′ + (h²/6)f‴ + …: the central difference has error proportional to h², with constant f‴/6, all read off from the expansion.

The same idea designs better formulas. To estimate f′(x) from values at offsets s₁h, s₂h, …, look for weights wⱼ with Σwⱼf(x + sⱼh)/h = f′(x) + (high-order error). Expanding each f(x + sⱼh) and requiring the coefficients of f, f″, f‴, … to vanish and that of f′ to be 1 gives a small linear system. With five points (offsets −2 to 2) it produces the weights 1/12, −2/3, 0, 2/3, −1/12, whose error is proportional to h⁴. Formulas for higher derivatives and for uneven grids come out the same way.

::: math
\[ f(x + sh) = \sum_k \frac{(sh)^k}{k!} f^{(k)}(x), \qquad \sum_j w_j \frac{s_j^k}{k!} = \begin{cases} 1 & k = 1 \\ 0 & k \ne 1 \end{cases} \ (k = 0, \ldots, m-1), \qquad f'(x) \approx \frac1h \sum_j w_j f(x + s_j h) \]
In code: solve the system for the offsets (−1, 1), (0, 1, 2) and (−2, −1, 0, 1, 2), print the weights, and measure the error of each formula for f = sin at x = 1 as h shrinks.
:::

Predict before running: when h is halved, by what factor does the five-point formula's error shrink?

```python type
def weights(offsets):
    m = len(offsets)
    A = np.array([[s ** k / math.factorial(k) for s in offsets] for k in range(m)], dtype=float)
    rhs = np.zeros(m)
    rhs[1] = 1.0
    return np.linalg.solve(A, rhs)
for offs in ((-1, 1), (0, 1, 2), (-2, -1, 0, 1, 2)):
    w = weights(offs)
    errs = []
    for h in (0.1, 0.05, 0.025):
        est = sum(wj * math.sin(1 + s * h) for wj, s in zip(w, offs)) / h
        errs.append(abs(est - math.cos(1)))
    print(f"offsets {str(offs):18s}: weights {np.round(w, 5)}, errors at h = 0.1, 0.05, 0.025: " + ", ".join(f"{e:.2e}" for e in errs) + f", ratio {errs[1] / errs[2]:.1f}")
```

```output
offsets (-1, 1)           : weights [-0.5  0.5], errors at h = 0.1, 0.05, 0.025: 9.00e-04, 2.25e-04, 5.63e-05, ratio 4.0
offsets (0, 1, 2)         : weights [-1.5  2.  -0.5], errors at h = 0.1, 0.05, 0.025: 1.58e-03, 4.24e-04, 1.09e-04, ratio 3.9
offsets (-2, -1, 0, 1, 2) : weights [ 0.08333 -0.66667  0.       0.66667 -0.08333], errors at h = 0.1, 0.05, 0.025: 1.80e-06, 1.13e-07, 7.03e-09, ratio 16.0
```

The offsets (−1, 1) give the central difference weights −½ and ½, with errors falling by 4 per halving of h (second order). The one-sided offsets (0, 1, 2) give −1.5, 2, −0.5, also second order, useful at the edge of a grid. The five offsets give 1/12, −2/3, 0, 2/3, −1/12, and their error falls by 16 per halving, fourth order, about 10⁻⁸ already at h = 0.025.

::: challenge Finite-difference weights [medium]
Write `fd_weights(offsets)` returning the NumPy array of weights wⱼ such that Σwⱼf(x + sⱼh)/h approximates f′(x) with the highest possible order, by solving Σⱼwⱼsⱼᵏ/k! = (1 if k = 1 else 0) for k = 0, …, m − 1, where m is the number of offsets.
```python starter
def fd_weights(offsets):
    return np.array([-0.5, 0.0, 0.5])
```
```python solution
def fd_weights(offsets):
    m = len(offsets)
    A = np.array([[s ** k / math.factorial(k) for s in offsets] for k in range(m)], dtype=float)
    rhs = np.zeros(m)
    rhs[1] = 1.0
    return np.linalg.solve(A, rhs)
```
```python test
assert np.allclose(fd_weights([-1, 0, 1]), [-0.5, 0, 0.5]), "Central difference."
assert np.allclose(fd_weights([0, 1, 2]), [-1.5, 2, -0.5]), "One-sided second-order formula."
assert np.allclose(fd_weights([-2, -1, 0, 1, 2]), [1 / 12, -2 / 3, 0, 2 / 3, -1 / 12]), "Five-point formula."
assert np.allclose(fd_weights([-1, 0, 2]), [-2 / 3, 1 / 2, 1 / 6]), "Uneven offsets work the same way."
"SUCCESS: You derived finite-difference formulas from Taylor series."
```
Hint: Row k of the matrix holds sⱼᵏ/k! for each offset; the right-hand side is 1 in row 1 and 0 elsewhere. `np.linalg.solve` does the rest.
:::

## Reference: Taylor series

- Taylor series f(x) = Σf⁽ᵏ⁾(a)(x − a)ᵏ/k!: the polynomial matching f's derivatives at a.
- eˣ = Σxᵏ/k!; sin x = Σ(−1)ᵏx²ᵏ⁺¹/(2k + 1)!; ln(1 + x) = Σ(−1)ᵏ⁺¹xᵏ/k.
- Centre near where the series is used; the radius is limited by the nearest complex singularity; reduce arguments.
- Analytic functions equal their Taylor series; e^{−1/x²} has all derivatives 0 at 0 but is not zero.
- Build series by substitution and term-by-term integration: erf(x) = (2/√π)Σ(−1)ⁿx²ⁿ⁺¹/(n!(2n + 1)).
- Finite differences: match Taylor coefficients; central difference error (h²/6)f‴; five-point weights 1/12, −2/3, 0, 2/3, −1/12.

As a transfer task, the period of a pendulum swinging through amplitude θ₀ is T = 4√(L/g)·∫₀^{π/2} dφ/√(1 − k² sin²φ) with k = sin(θ₀/2). Expand the integrand as a series in k² sin²φ using the binomial series, integrate term by term to get T as a series in k², and compare the first three terms with numerical integration for amplitudes of 10°, 45° and 90°. The next lesson bounds the error of a Taylor polynomial: Taylor error bounds and small-angle approximations.
