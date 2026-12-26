# Polynomial interpolation

Given n + 1 points (x₀, y₀), …, (xₙ, yₙ) with distinct x values, there is exactly one polynomial of degree at most n that passes through all of them. Finding it is **polynomial interpolation**, and it is the hidden engine of much of numerical computing: numerical integration rules integrate an interpolating polynomial, differentiation formulas differentiate one, and the functions in a maths library are often polynomials designed to match the true function at well-chosen points.

The polynomial is unique, but how it is computed matters a great deal, and so does where the points are placed. Solving for its coefficients in the monomial basis is ill-conditioned; the Lagrange and Newton forms and the barycentric formula are better. Equally spaced points can produce wild oscillations near the ends of the interval, called **Runge's phenomenon**, while points clustered towards the ends, **Chebyshev points**, give interpolants that converge rapidly for smooth functions.

This lesson builds the interpolating polynomial three ways, adds points one at a time with divided differences, measures the error formula, watches Runge's phenomenon appear and disappear, and interpolates through a thousand points stably with the barycentric formula.

Prerequisites: [polynomials](#/notebook-lab?lesson=math-polynomials), [conditioning and stability](#/notebook-lab?lesson=math-conditioning-and-stability) and [Taylor series](#/notebook-lab?lesson=math-taylor-series). Run the demos in order: the first one imports the libraries the rest use.

## 1. One polynomial, several ways to write it

Writing p(x) = c₀ + c₁x + ⋯ + cₙxⁿ and requiring p(xᵢ) = yᵢ gives a linear system with the **Vandermonde matrix**, whose rows are (1, xᵢ, xᵢ², …). It always has a unique solution when the xᵢ are distinct, but it becomes badly conditioned as n grows, because the monomials 1, x, x², … look more and more alike on an interval.

The **Lagrange form** avoids any linear system. The basis polynomial ℓᵢ(x) = Πⱼ≠ᵢ (x − xⱼ)/(xᵢ − xⱼ) equals 1 at xᵢ and 0 at every other node, so p(x) = Σ yᵢ ℓᵢ(x) passes through every point by construction.

::: math
\[ \ell_i(x) = \prod_{j\ne i}\frac{x - x_j}{x_i - x_j}, \qquad p(x) = \sum_{i=0}^n y_i\,\ell_i(x); \qquad V_{ij} = x_i^{\,j},\ V\mathbf c = \mathbf y \]
In code: interpolate five measurements of a temperature curve with the Vandermonde system and the Lagrange form, check they agree; then the condition number of the Vandermonde matrix for n + 1 equally spaced points on [0, 1] and on [−1, 1] as n grows.
:::

Predict before running: for 21 equally spaced points on [0, 1], is the Vandermonde condition number closer to 10⁵, 10¹⁰ or 10¹⁵?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

hours = np.array([0.0, 6.0, 12.0, 18.0, 24.0])
temps = np.array([8.0, 6.5, 15.0, 13.0, 8.5])
V = np.vander(hours, increasing=True)
c = np.linalg.solve(V, temps)
def lagrange(xs, ys, x):
    total = 0.0
    for i in range(len(xs)):
        li = 1.0
        for j in range(len(xs)):
            if j != i:
                li *= (x - xs[j]) / (xs[i] - xs[j])
        total += ys[i] * li
    return total
for t in (3.0, 9.0, 15.0, 21.0):
    print(f"hour {t:4.1f}: Vandermonde {np.polyval(c[::-1], t):.6f}, Lagrange {lagrange(hours, temps, t):.6f}")
print(f"coefficients c0..c4: {np.round(c, 6)}")
rows = []
for n in (5, 10, 15, 20, 30):
    rows.append({"n": n, "cond on [0, 1]": f"{np.linalg.cond(np.vander(np.linspace(0, 1, n + 1), increasing=True)):.1e}",
                 "cond on [-1, 1]": f"{np.linalg.cond(np.vander(np.linspace(-1, 1, n + 1), increasing=True)):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
hour  3.0: Vandermonde 3.605469, Lagrange 3.605469
hour  9.0: Vandermonde 11.449219, Lagrange 11.449219
hour 15.0: Vandermonde 15.480469, Lagrange 15.480469
hour 21.0: Vandermonde 9.449219, Lagrange 9.449219
coefficients c0..c4: [ 8.000000e+00 -3.409722e+00  7.864580e-01 -4.880400e-02  9.160000e-04]
 n cond on [0, 1] cond on [-1, 1]
 5        4.9e+03         6.4e+01
10        1.2e+08         1.4e+04
15        3.1e+12         3.3e+06
20        8.3e+16         8.3e+08
30        2.7e+18         5.6e+13
```

The Vandermonde solution and the Lagrange form give the same values at every hour, as they must, since there is only one quartic through five points. Its coefficients are of very different sizes, the x⁴ coefficient being tiny because hour values reach 24, which already hints at poor scaling. The condition number of the Vandermonde matrix grows exponentially with n: on [0, 1] it passes 10¹⁵ by n = 20, so the coefficients computed from it would have no correct digits, even though the interpolating polynomial itself is perfectly well defined. Centring the interval at 0 helps but does not stop the growth. The coefficients are the wrong thing to compute; the Lagrange form and its relatives work with values instead.

::: challenge Evaluating the Lagrange form [easy]
Write `lagrange_value(xs, ys, x)` returning the value at x of the polynomial through the points (xs[i], ys[i]), using the Lagrange form.
```python starter
def lagrange_value(xs, ys, x):
    total = 0.0
    for i in range(len(xs)):
        li = 1.0
        for j in range(len(xs)):
            if j != i:
                li *= (x - xs[j]) / (xs[i] - xs[j])
        total += li
    return total
```
```python solution
def lagrange_value(xs, ys, x):
    total = 0.0
    for i in range(len(xs)):
        li = 1.0
        for j in range(len(xs)):
            if j != i:
                li *= (x - xs[j]) / (xs[i] - xs[j])
        total += ys[i] * li
    return total
```
```python test
assert abs(lagrange_value([0, 1, 2], [1, 3, 7], 3) - 13) < 1e-12, "x^2 + x + 1 at x = 3."
assert abs(lagrange_value([1, 2, 4, 5], [1, 8, 64, 125], 3) - 27) < 1e-12, "Four points of x^3 reproduce x^3."
assert abs(lagrange_value([0.0, 0.5, 1.0], [2.0, 2.0, 2.0], 0.3) - 2.0) < 1e-12, "Constant data gives a constant."
"SUCCESS: You evaluated an interpolating polynomial."
```
Hint: Each basis polynomial ℓᵢ is 1 at its own node; it must be weighted by that node's value yᵢ.
:::

## 2. Newton's divided differences

The Lagrange form has a drawback: adding one more point changes every basis polynomial. The **Newton form** writes p(x) = a₀ + a₁(x − x₀) + a₂(x − x₀)(x − x₁) + ⋯, so that adding a point xₙ₊₁ just adds one more term and leaves the earlier coefficients unchanged. The coefficients are **divided differences**: f[xᵢ] = yᵢ, f[xᵢ, xᵢ₊₁] = (f[xᵢ₊₁] − f[xᵢ])/(xᵢ₊₁ − xᵢ), and so on, each a difference of two lower ones divided by the spread of their nodes. They are discrete versions of derivatives: f[x₀, …, xₖ] = f⁽ᵏ⁾(ξ)/k! for some ξ in the range of the nodes. The Newton form is evaluated with nested multiplication, like Horner's rule.

::: math
\[ f[x_i, \ldots, x_{i+k}] = \frac{f[x_{i+1}, \ldots, x_{i+k}] - f[x_i, \ldots, x_{i+k-1}]}{x_{i+k} - x_i}, \qquad p(x) = \sum_{k=0}^n f[x_0, \ldots, x_k]\prod_{j<k}(x - x_j) \]
In code: the divided-difference table for f(x) = eˣ at 0, 0.3, 0.7, 1.2, 2; check that the k-th divided difference lies between f⁽ᵏ⁾/k! at the ends; evaluate the Newton form by nesting; then add the point 2.5 and show that only one new coefficient appears.
:::

Predict before running: the 4th divided difference of eˣ should equal e^ξ/24 for some ξ between 0 and 2. Roughly what value should it have?

```python type
def divided_differences(xs, ys):
    xs = np.asarray(xs, float); coef = np.array(ys, float)
    n = len(xs)
    for k in range(1, n):
        coef[k:] = (coef[k:] - coef[k - 1:-1]) / (xs[k:] - xs[:-k])
    return coef
def newton_eval(xs, coef, x):
    result = coef[-1]
    for k in range(len(coef) - 2, -1, -1):
        result = result * (x - xs[k]) + coef[k]
    return result
xs = [0.0, 0.3, 0.7, 1.2, 2.0]
ys = np.exp(xs)
a = divided_differences(xs, ys)
for k, ak in enumerate(a):
    print(f"f[x0..x{k}] = {ak:.6f}; e^0/{k}! = {1 / math.factorial(k):.6f}, e^2/{k}! = {math.exp(2) / math.factorial(k):.6f}")
for x in (0.5, 1.5):
    print(f"Newton form at {x}: {newton_eval(xs, a, x):.8f}, e^x = {math.exp(x):.8f}, Lagrange {lagrange(xs, ys, x):.8f}")
xs2 = xs + [2.5]
a2 = divided_differences(xs2, np.exp(xs2))
print(f"after adding x = 2.5: old coefficients unchanged? {np.allclose(a2[:5], a)}; new coefficient {a2[5]:.6f}")
print(f"at 1.5 the new polynomial gives {newton_eval(xs2, a2, 1.5):.8f}")
```

```output
f[x0..x0] = 1.000000; e^0/0! = 1.000000, e^2/0! = 7.389056
f[x0..x1] = 1.166196; e^0/1! = 1.000000, e^2/1! = 7.389056
f[x0..x2] = 0.705055; e^0/2! = 0.500000, e^2/2! = 3.694528
f[x0..x3] = 0.294855; e^0/3! = 0.166667, e^2/3! = 1.231509
f[x0..x4] = 0.100739; e^0/4! = 0.041667, e^2/4! = 0.307877
Newton form at 0.5: 1.64911679, e^x = 1.64872127, Lagrange 1.64911679
Newton form at 1.5: 4.48650493, e^x = 4.48168907, Lagrange 4.48650493
after adding x = 2.5: old coefficients unchanged? True; new coefficient 0.026980
at 1.5 the new polynomial gives 4.48067735
```

Each divided difference lies between 1/k! and e²/k!, the k-th derivative of eˣ divided by k! at the ends of the node range, just as the mean-value property says; the 4th is about 0.10, which equals e^ξ/24 for ξ ≈ 0.9, inside the range. The Newton form, evaluated by nesting, agrees with Lagrange and is close to eˣ. Adding the node 2.5 leaves all five previous coefficients unchanged and adds a single new one, and the new polynomial is more accurate at 1.5. This incremental property makes Newton's form the natural choice when points arrive one at a time, and divided differences reappear in numerical differentiation and in the secant method.

::: challenge Divided differences [medium]
Write `newton_coefficients(xs, ys)` returning the array of Newton divided-difference coefficients f[x₀], f[x₀, x₁], …, f[x₀, …, xₙ] for distinct, not necessarily equally spaced, nodes.
```python starter
def newton_coefficients(xs, ys):
    coef = np.array(ys, float)
    for k in range(1, len(coef)):
        coef[k:] = coef[k:] - coef[k - 1:-1]
    return coef
```
```python solution
def newton_coefficients(xs, ys):
    xs = np.asarray(xs, float); coef = np.array(ys, float)
    for k in range(1, len(coef)):
        coef[k:] = (coef[k:] - coef[k - 1:-1]) / (xs[k:] - xs[:-k])
    return coef
```
```python test
assert np.allclose(newton_coefficients([0, 1, 2], [1, 3, 7]), [1, 2, 1]), "x^2 + x + 1 on 0, 1, 2."
assert np.allclose(newton_coefficients([0, 0.5, 2], [0, 0.25, 4]), [0, 0.5, 1]), "x^2 on uneven nodes: the last coefficient is 1."
_c = newton_coefficients([1.0, 2.0, 4.0, 7.0], [1.0, 8.0, 64.0, 343.0])
assert abs(_c[3] - 1.0) < 1e-12, "The third divided difference of x^3 is 1."
"SUCCESS: You built a divided-difference table."
```
Hint: At level k each difference is divided by the gap between the nodes k apart, xs[i + k] − xs[i]; for unit spacing that gap is k, not 1.
:::

## 3. The error and Runge's phenomenon

If f has n + 1 derivatives, the interpolation error at x is f⁽ⁿ⁺¹⁾(ξ)/(n + 1)! times the **node polynomial** ω(x) = (x − x₀)(x − x₁)⋯(x − xₙ). The derivative factor depends on f; the node polynomial depends only on where the nodes are. For equally spaced nodes, ω is small in the middle of the interval but enormous near the ends, and if f's derivatives also grow quickly, the error near the ends grows as n increases.

Carl Runge showed this in 1901 with f(x) = 1/(1 + 25x²) on [−1, 1], a smooth, harmless-looking bell. Interpolating it at more and more equally spaced points makes the polynomial oscillate more and more wildly near ±1: adding data makes the approximation worse.

::: math
\[ f(x) - p(x) = \frac{f^{(n+1)}(\xi)}{(n+1)!}\,\omega(x), \qquad \omega(x) = \prod_{i=0}^n (x - x_i); \qquad f(x) = \frac{1}{1 + 25x^2} \]
In code: interpolate Runge's function at n + 1 equally spaced points for n = 5, 10, 15, 20, evaluate it with a barycentric routine (explained in section 5), report the maximum error on a fine grid and where it occurs, and the maximum of |ω| near the middle and near the ends; plot the interpolants for n = 10 and 20.
:::

Predict before running: for n = 20, will the maximum error be about 0.01, 1 or 60?

```python type
runge = lambda x: 1 / (1 + 25 * x ** 2)
def bary_weights(nodes):
    return np.array([1 / np.prod([nodes[j] - nodes[k] for k in range(len(nodes)) if k != j]) for j in range(len(nodes))])
def bary_eval(nodes, w, y, x):
    d = x[:, None] - nodes[None, :]
    hit = np.isclose(d, 0.0, atol=1e-15)
    d[hit] = 1.0
    t = w / d
    p = (t @ y) / t.sum(axis=1)
    rows_hit = hit.any(axis=1)
    p[rows_hit] = y[np.argmax(hit[rows_hit], axis=1)]
    return p
xx = np.linspace(-1, 1, 4001)
rows = []
fig, ax = plt.subplots(figsize=(6.5, 4))
ax.plot(xx, runge(xx), "k", lw=2, label="1/(1 + 25x^2)")
for n in (5, 10, 15, 20):
    nodes = np.linspace(-1, 1, n + 1)
    p = bary_eval(nodes, bary_weights(nodes), runge(nodes), xx)
    err = np.abs(p - runge(xx))
    omega = np.prod(xx[:, None] - nodes[None, :], axis=1)
    mid = np.abs(xx) < 0.2
    rows.append({"n": n, "max error": f"{err.max():.3g}", "at x": round(xx[err.argmax()], 3),
                 "max |omega| for |x| < 0.2": f"{np.abs(omega[mid]).max():.1e}", "max |omega| overall": f"{np.abs(omega).max():.1e}"})
    if n in (10, 20):
        ax.plot(xx, p, label=f"equally spaced, n = {n}")
ax.set_ylim(-1.5, 2); ax.legend(); ax.set_title("Runge's phenomenon")
print(pd.DataFrame(rows).to_string(index=False))
plt.show()
```

```output
 n max error   at x max |omega| for |x| < 0.2 max |omega| overall
 5     0.433  0.000                   1.4e-02             6.9e-02
10      1.92 -0.940                   9.8e-05             8.5e-03
15      2.11  0.963                   7.1e-07             1.3e-03
20      59.8  0.975                   5.2e-09             2.3e-04
```

As n grows, the maximum error grows instead of shrinking: about 0.4 at n = 5 (at the centre, where six points are too few to follow the peak), about 2 at n = 10 and 15, and about 60 at n = 20, now always near the ends of the interval. The node polynomial explains where: near the middle |ω| is tiny, but near ±1 it is tens of thousands of times larger at n = 20, and Runge's function has derivatives that grow like (n + 1)! × 5ⁿ⁺¹, fast enough to overwhelm the 1/(n + 1)! in the error formula. In the middle of the interval the interpolants are excellent; at the ends they swing wildly. Fitting a high-degree polynomial through equally spaced data is a well-known trap.

## 4. Chebyshev points

The fix is to move the nodes. **Chebyshev points**, xⱼ = cos(jπ/n) for j = 0, …, n, are the projections onto the x-axis of equally spaced points on a semicircle; they cluster near ±1. For them the node polynomial is a scaled Chebyshev polynomial, with |ω(x)| ≤ 2^{1−n} spread evenly across the whole interval, the smallest possible maximum. With Chebyshev points the interpolant of any function that is analytic near [−1, 1] converges exponentially fast, and for a function with a kink, like |x|, it still converges, at an algebraic rate.

::: math
\[ x_j = \cos\frac{j\pi}{n}, \quad j = 0, \ldots, n; \qquad \max_{[-1,1]}|\omega(x)| \approx 2^{1-n}; \qquad \text{analytic } f:\ \lVert f - p_n\rVert = O(\rho^{-n}),\ \rho > 1 \]
In code: interpolate Runge's function, eˣ and |x| at n + 1 Chebyshev points for n from 10 to 200 using the barycentric formula of section 5 (the routine bary_eval from the previous demo, with the Chebyshev weights); report the maximum errors, compare with equally spaced points at n = 20, and plot the error against n on a log scale.
:::

Predict before running: with 101 Chebyshev points, how accurate will the interpolant of Runge's function be?

```python type
cheb = lambda n: np.cos(np.pi * np.arange(n + 1) / n)
def cheb_weights(n):
    w = (-1.0) ** np.arange(n + 1); w[0] *= 0.5; w[-1] *= 0.5
    return w
funcs = {"Runge": runge, "e^x": np.exp, "|x|": np.abs}
ns = [10, 20, 40, 60, 100, 150, 200]
table = {name: [] for name in funcs}
for n in ns:
    nodes = cheb(n)
    for name, fn in funcs.items():
        p = bary_eval(nodes, cheb_weights(n), fn(nodes), xx)
        table[name].append(np.abs(p - fn(xx)).max())
df = pd.DataFrame({"n": ns, **{k: [f"{v:.1e}" for v in vals] for k, vals in table.items()}})
print(df.to_string(index=False))
eq20 = np.linspace(-1, 1, 21)
print(f"n = 20, Runge: equally spaced error {np.abs(bary_eval(eq20, bary_weights(eq20), runge(eq20), xx) - runge(xx)).max():.1f}, Chebyshev error {table['Runge'][1]:.1e}")
fig, ax = plt.subplots(figsize=(6, 3.5))
for name, vals in table.items():
    ax.semilogy(ns, vals, "o-", label=name)
ax.set_xlabel("n"); ax.set_ylabel("max error"); ax.legend()
plt.show()
```

```output
  n   Runge     e^x     |x|
 10 1.3e-01 5.0e-11 5.9e-02
 20 1.8e-02 2.2e-15 3.0e-02
 40 3.4e-04 2.7e-15 1.5e-02
 60 6.4e-06 3.1e-15 9.9e-03
100 2.3e-09 4.4e-15 6.0e-03
150 1.1e-13 5.3e-15 4.0e-03
200 1.9e-15 6.2e-15 3.0e-03
n = 20, Runge: equally spaced error 59.8, Chebyshev error 1.8e-02
```

With Chebyshev points the interpolant of Runge's function converges steadily: at n = 20, where equally spaced points gave an error of about 60, the error is about 0.02, by n = 100 it is about 2 × 10⁻⁹, and by n = 200 it reaches rounding level. The exponential function, analytic everywhere, reaches rounding level by n = 20 and stays there. The kinked function |x| converges too, but only like 1/n, a straight line on a log–log plot rather than a straight line on this semi-log plot. The speed of convergence reveals how smooth the function is: exponential convergence for analytic functions, algebraic convergence when a derivative is discontinuous. This is the principle behind software such as Chebfun, which represents functions by their values at Chebyshev points.

## 5. The barycentric formula and a thousand points

The Lagrange form costs O(n²) operations per evaluation and can lose accuracy. The **barycentric formula** rewrites it as p(x) = Σ (wⱼ yⱼ/(x − xⱼ)) / Σ (wⱼ/(x − xⱼ)), with weights wⱼ = 1/Πₖ≠ⱼ (xⱼ − xₖ) computed once. For Chebyshev points the weights have a simple closed form, (−1)ʲ, halved at the two ends. Each evaluation then costs O(n), and the formula is numerically stable: Nick Higham proved that it is as accurate as the data allow, even for thousands of points. By contrast, computing monomial coefficients with np.polyfit is hopeless at high degree.

::: math
\[ p(x) = \frac{\displaystyle\sum_{j=0}^n \frac{w_j\,y_j}{x - x_j}}{\displaystyle\sum_{j=0}^n \frac{w_j}{x - x_j}}, \qquad \text{Chebyshev points: } w_j = (-1)^j \delta_j,\ \delta_0 = \delta_n = \tfrac12,\ \text{otherwise } 1 \]
In code: implement the barycentric formula with the Chebyshev weights; interpolate f(x) = sin(20x) + e^{−x²} at 1,001 Chebyshev points and measure the error; compare with np.polyfit of degree 60 on the same function at 61 Chebyshev points.
:::

Predict before running: will np.polyfit with degree 60 be accurate to about 10⁻¹⁴, 10⁻⁶ or worse?

```python type
def bary_cheb(n, fvals, x):
    xj = cheb(n)
    w = (-1.0) ** np.arange(n + 1); w[0] *= 0.5; w[-1] *= 0.5
    d = x[:, None] - xj[None, :]
    exact = np.isclose(d, 0.0, atol=1e-15)
    d[exact] = 1.0
    t = w / d
    p = (t @ fvals) / t.sum(axis=1)
    hit = exact.any(axis=1)
    p[hit] = fvals[np.argmax(exact[hit], axis=1)]
    return p
g = lambda x: np.sin(20 * x) + np.exp(-x * x)
xe = np.linspace(-1, 1, 10_000)
for n in (60, 100, 1000):
    p = bary_cheb(n, g(cheb(n)), xe)
    print(f"barycentric, {n + 1} Chebyshev points: max error {np.abs(p - g(xe)).max():.1e} (10,000 evaluation points)")
with np.errstate(all="ignore"):
    import warnings
    warnings.simplefilter("ignore")
    coefs = np.polyfit(cheb(60), g(cheb(60)), 60)
    print(f"np.polyfit degree 60 at 61 Chebyshev points: max error {np.abs(np.polyval(coefs, xe) - g(xe)).max():.1e}")
```

```output
barycentric, 61 Chebyshev points: max error 3.6e-15 (10,000 evaluation points)
barycentric, 101 Chebyshev points: max error 4.2e-15 (10,000 evaluation points)
barycentric, 1001 Chebyshev points: max error 7.3e-15 (10,000 evaluation points)
np.polyfit degree 60 at 61 Chebyshev points: max error 7.1e-07
```

Already with 61 Chebyshev points the barycentric interpolant of sin(20x) + e^{−x²} is accurate to about 4 × 10⁻¹⁵, and with 1,001 points it stays at that level (7 × 10⁻¹⁵), showing no instability at all, and each of the 10,000 evaluations costs only one pass over the nodes. Fitting the same degree-60 polynomial through the same points with np.polyfit, which computes monomial coefficients, gives an error of about 7 × 10⁻⁷, eight orders of magnitude larger, because it must solve an ill-conditioned Vandermonde-type problem. The interpolating polynomial was always a good approximation; what failed was the representation. Values at Chebyshev points plus the barycentric formula are the right way to work with high-degree polynomials.

## Reference: polynomial interpolation

- A unique polynomial of degree ≤ n passes through n + 1 points with distinct x.
- Vandermonde coefficients are ill-conditioned; prefer Lagrange, Newton or barycentric forms.
- Newton form: divided differences, f[x₀..xₖ] = f⁽ᵏ⁾(ξ)/k!; adding a point adds one term.
- Error: f⁽ⁿ⁺¹⁾(ξ)ω(x)/(n + 1)!; equally spaced nodes give Runge's phenomenon.
- Chebyshev points cos(jπ/n): exponential convergence for analytic f, algebraic for kinks.
- Barycentric formula with weights (−1)ʲ (halved at the ends): O(n) per evaluation, stable for thousands of points.

As a transfer task, interpolate the Gaussian density on [−4, 4] at 9, 17 and 33 equally spaced points and at the same numbers of Chebyshev points (mapped to [−4, 4]), compare maximum errors, and estimate from the Chebyshev errors how many points would be needed for 10⁻¹² accuracy. The next lesson avoids high-degree polynomials altogether by joining many low-degree pieces smoothly: splines.
