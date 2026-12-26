# Gaussian and adaptive quadrature

The lesson on [numerical integration](#/notebook-lab?lesson=math-numerical-integration) improved the trapezoid rule with Simpson's rule and Romberg extrapolation, all using equally spaced points. **Quadrature**, the computation of integrals as weighted sums Σ wⱼ f(xⱼ), can do much better by choosing the points as well as the weights. With n points there are 2n numbers to choose, enough to integrate every polynomial of degree up to 2n − 1 exactly. That is **Gaussian quadrature**, and for smooth functions its error falls exponentially with n.

Two further ideas make quadrature practical. **Adaptivity**: rather than spreading points evenly, estimate the error on each piece of the interval and subdivide only where the integrand is difficult, so effort goes where it is needed. And **handling singularities and infinite intervals**, by changes of variable or by rules designed around a weight function. These are the ingredients of the integrators in every scientific library, including SciPy's quad.

This lesson builds Gaussian rules and checks their exactness, computes their nodes as eigenvalues, compares them with Clenshaw–Curtis quadrature at Chebyshev points, writes an adaptive Simpson integrator and watches where it puts its points, and tames an endpoint singularity and an infinite interval.

Prerequisites: [numerical integration](#/notebook-lab?lesson=math-numerical-integration), [polynomial interpolation](#/notebook-lab?lesson=math-interpolation) and [eigenvalues and eigenvectors](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. Gauss–Legendre quadrature

An n-point rule on [−1, 1] has n nodes and n weights. Requiring it to integrate 1, x, x², …, x^{2n−1} exactly gives 2n equations, and they have a unique solution: the nodes are the roots of the Legendre polynomial Pₙ, and the weights are positive. For n = 2 the nodes are ±1/√3 with weights 1, which integrates every cubic exactly with two function values, where Simpson's rule needs three. Any interval [a, b] is handled by the linear map x = (a + b)/2 + (b − a)t/2, which multiplies the weights by (b − a)/2.

::: math
\[ \int_{-1}^1 f(t)\,dt \approx \sum_{j=1}^n w_j f(t_j), \quad \text{exact for degree} \le 2n - 1; \qquad \int_a^b f(x)\,dx \approx \frac{b - a}{2}\sum_j w_j f\Big(\frac{a + b}{2} + \frac{b - a}{2}t_j\Big) \]
In code: check the exactness of the 3-point rule on x⁰ to x⁷; integrate eˣ cos x on [0, π/2] (exact (e^{π/2} − 1)/2) with Gauss–Legendre rules of n = 2 to 10 points and composite Simpson with about the same number of evaluations.
:::

Predict before running: up to which power of x will the 3-point Gauss rule be exact?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import special

t3, w3 = np.polynomial.legendre.leggauss(3)
print(f"3-point nodes {np.round(t3, 6)}, weights {np.round(w3, 6)}")
for k in range(8):
    exact = 2 / (k + 1) if k % 2 == 0 else 0.0
    print(f"x^{k}: rule {np.sum(w3 * t3 ** k):.12f}, exact {exact:.12f}, error {abs(np.sum(w3 * t3 ** k) - exact):.1e}")
def gauss(f, a, b, n):
    t, w = np.polynomial.legendre.leggauss(n)
    return 0.5 * (b - a) * np.sum(w * f(0.5 * (a + b) + 0.5 * (b - a) * t))
def simpson(f, a, b, m):
    x = np.linspace(a, b, m + 1)
    return (b - a) / (3 * m) * (f(x[0]) + 4 * f(x[1:-1:2]).sum() + 2 * f(x[2:-1:2]).sum() + f(x[-1]))
g = lambda x: np.exp(x) * np.cos(x)
exact = (math.exp(math.pi / 2) - 1) / 2
rows = []
for n in (2, 3, 4, 5, 6, 8, 10):
    m = n if n % 2 == 0 else n + 1
    rows.append({"evaluations": n, "Gauss-Legendre error": f"{abs(gauss(g, 0, math.pi / 2, n) - exact):.1e}",
                 "Simpson error (n+1 or n+2 points)": f"{abs(simpson(g, 0, math.pi / 2, m) - exact):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
3-point nodes [-0.774597  0.        0.774597], weights [0.555556 0.888889 0.555556]
x^0: rule 2.000000000000, exact 2.000000000000, error 4.4e-16
x^1: rule 0.000000000000, exact 0.000000000000, error 0.0e+00
x^2: rule 0.666666666667, exact 0.666666666667, error 3.3e-16
x^3: rule 0.000000000000, exact 0.000000000000, error 0.0e+00
x^4: rule 0.400000000000, exact 0.400000000000, error 1.1e-16
x^5: rule 0.000000000000, exact 0.000000000000, error 0.0e+00
x^6: rule 0.240000000000, exact 0.285714285714, error 4.6e-02
x^7: rule 0.000000000000, exact 0.000000000000, error 0.0e+00
 evaluations Gauss-Legendre error Simpson error (n+1 or n+2 points)
           2              1.3e-02                           1.9e-02
           3              1.5e-04                           1.1e-03
           4              7.9e-07                           1.1e-03
           5              2.9e-09                           2.0e-04
           6              6.5e-12                           2.0e-04
           8              4.4e-16                           6.4e-05
          10              2.2e-16                           2.6e-05
```

The 3-point rule, with nodes 0 and ±√(3/5) and weights 8/9 and 5/9, integrates x⁰ through x⁵ exactly and first fails at x⁶, as degree 2n − 1 = 5 predicts. On eˣ cos x, the Gauss–Legendre error falls by orders of magnitude with each extra point, reaching rounding level by about 8 points, while Simpson's rule with the same number of evaluations improves only like 1/n⁴. For smooth integrands Gaussian quadrature is the most efficient way to spend function evaluations, which matters when each evaluation is a costly simulation.

::: challenge Gauss–Legendre on any interval [easy]
Write `gauss_legendre(f, a, b, n)` approximating ∫ₐᵇ f(x) dx with the n-point Gauss–Legendre rule, using `np.polynomial.legendre.leggauss(n)` for the nodes and weights on [−1, 1] and mapping them to [a, b]. f takes a NumPy array.
```python starter
def gauss_legendre(f, a, b, n):
    t, w = np.polynomial.legendre.leggauss(n)
    x = 0.5 * (a + b) + 0.5 * (b - a) * t
    return float(np.sum(w * f(x)))
```
```python solution
def gauss_legendre(f, a, b, n):
    t, w = np.polynomial.legendre.leggauss(n)
    x = 0.5 * (a + b) + 0.5 * (b - a) * t
    return float(0.5 * (b - a) * np.sum(w * f(x)))
```
```python test
assert abs(gauss_legendre(lambda x: x ** 3 + x ** 2, 0, 2, 2) - (4 + 8 / 3)) < 1e-12, "Two points integrate a cubic exactly."
assert abs(gauss_legendre(np.sin, 0, np.pi, 10) - 2.0) < 1e-12, "sin on [0, pi]."
assert abs(gauss_legendre(np.exp, -1, 3, 12) - (np.e ** 3 - np.e ** -1)) < 1e-11, "An interval of width 4."
"SUCCESS: You integrated with Gauss-Legendre."
```
Hint: Stretching [−1, 1] to [a, b] stretches every small piece of length by (b − a)/2, so the weighted sum must be multiplied by that factor.
:::

## 2. Where the nodes come from

Gaussian nodes are the roots of orthogonal polynomials, and there is an elegant way to compute them. Orthogonal polynomials satisfy a three-term recurrence; for Legendre polynomials it is (k + 1)P_{k+1} = (2k + 1)xPₖ − kP_{k−1}. Writing the recurrence as a matrix equation shows that the roots of Pₙ are the eigenvalues of a symmetric tridiagonal **Jacobi matrix** with zeros on the diagonal and βₖ = k/√(4k² − 1) beside it. The weights come from the eigenvectors: wⱼ = 2vⱼ₁², twice the squared first component of each normalised eigenvector. This **Golub–Welsch algorithm** turns quadrature into linear algebra and works for any weight function whose recurrence is known.

::: math
\[ J_n = \begin{pmatrix} 0 & \beta_1 & & \\ \beta_1 & 0 & \beta_2 & \\ & \beta_2 & \ddots & \ddots \\ & & \ddots & 0\end{pmatrix}, \quad \beta_k = \frac{k}{\sqrt{4k^2 - 1}}; \qquad t_j = \lambda_j(J_n), \quad w_j = 2\,(v_j)_1^2 \]
In code: build Jₙ for n = 5 and 40, compute its eigenvalues and eigenvectors, and compare the resulting nodes and weights with NumPy's leggauss; check that the weights add up to 2 and that the nodes are roots of Pₙ.
:::

Predict before running: what must the weights of any Gauss–Legendre rule add up to, and why?

```python type
def golub_welsch(n):
    k = np.arange(1, n)
    beta = k / np.sqrt(4 * k * k - 1)
    J = np.diag(beta, 1) + np.diag(beta, -1)
    vals, vecs = np.linalg.eigh(J)
    return vals, 2 * vecs[0] ** 2
for n in (5, 40):
    t_gw, w_gw = golub_welsch(n)
    t_np, w_np = np.polynomial.legendre.leggauss(n)
    Pn = np.polynomial.legendre.Legendre.basis(n)
    print(f"n = {n}: max node difference {np.abs(t_gw - t_np).max():.1e}, max weight difference {np.abs(w_gw - w_np).max():.1e}, "
          f"sum of weights {w_gw.sum():.14f}, max |P_n(node)| {np.abs(Pn(t_gw)).max():.1e}")
t5, w5 = golub_welsch(5)
print(f"5-point nodes {np.round(t5, 8)}")
print(f"5-point weights {np.round(w5, 8)}")
```

```output
n = 5: max node difference 1.1e-16, max weight difference 6.7e-16, sum of weights 2.00000000000000, max |P_n(node)| 1.0e-15
n = 40: max node difference 3.3e-16, max weight difference 3.6e-15, sum of weights 2.00000000000000, max |P_n(node)| 9.7e-14
5-point nodes [-0.90617985 -0.53846931  0.          0.53846931  0.90617985]
5-point weights [0.23692689 0.47862867 0.56888889 0.47862867 0.23692689]
```

The eigenvalues of the Jacobi matrix match NumPy's Gauss–Legendre nodes, and the weights from the eigenvectors match its weights, to rounding error, for both 5 and 40 points. The weights add up to 2 because the rule must integrate the constant 1 exactly, and ∫₋₁¹ 1 dt = 2. The nodes are roots of Pₙ, so they cluster towards ±1 like Chebyshev points, and the weights are smaller there. Replacing βₖ with the coefficients for another family gives Gauss–Hermite (weight e^{−x²} on the whole line), Gauss–Laguerre (weight e^{−x} on [0, ∞)) or Gauss–Jacobi (endpoint singularities) rules from the same three lines of code.

## 3. Clenshaw–Curtis: Chebyshev points instead

**Clenshaw–Curtis quadrature** integrates the polynomial that interpolates f at the n + 1 Chebyshev points cos(jπ/n). It integrates exactly only up to degree n, about half of Gauss's 2n − 1, so on paper it looks worse. In practice it is almost as accurate for most functions, as Lloyd Trefethen showed, because the errors of both rules depend on how fast the function's Chebyshev coefficients decay, not on exactness for polynomials. Clenshaw–Curtis has practical advantages: its nodes are explicit, its weights can be computed with an FFT, and the points for n are a subset of those for 2n, so refining reuses every evaluation.

::: math
\[ \int_{-1}^1 f(x)\,dx \approx \sum_{j=0}^n w_j f\Big(\cos\frac{j\pi}{n}\Big), \qquad \text{exact for degree} \le n \]
In code: Clenshaw–Curtis weights for even n (Trefethen's formula); errors of Gauss–Legendre with n points and Clenshaw–Curtis with n + 1 points for eˣ, the Runge function 1/(1 + 25x²) and |x|³ on [−1, 1], for n = 4 to 64.
:::

Predict before running: for the Runge function, will Clenshaw–Curtis with n + 1 points be much worse than Gauss with n points, or about the same?

```python type
def clencurt(N):
    theta = np.pi * np.arange(N + 1) / N
    x = np.cos(theta)
    w = np.zeros(N + 1)
    v = np.ones(N - 1)
    th = theta[1:-1]
    w[0] = w[N] = 1 / (N * N - 1)
    for k in range(1, N // 2):
        v -= 2 * np.cos(2 * k * th) / (4 * k * k - 1)
    v -= np.cos(N * th) / (N * N - 1)
    w[1:-1] = 2 * v / N
    return x, w
tests = {"e^x": (np.exp, math.e - 1 / math.e), "Runge": (lambda x: 1 / (1 + 25 * x * x), 2 / 5 * math.atan(5)),
         "|x|^3": (lambda x: np.abs(x) ** 3, 0.5)}
rows = []
for n in (4, 8, 16, 32, 64):
    row = {"n": n}
    xc, wc = clencurt(n)
    for name, (fn, ex) in tests.items():
        row[f"{name} Gauss"] = f"{abs(gauss(fn, -1, 1, n) - ex):.1e}"
        row[f"{name} CC"] = f"{abs(np.sum(wc * fn(xc)) - ex):.1e}"
    rows.append(row)
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 n e^x Gauss  e^x CC Runge Gauss Runge CC |x|^3 Gauss |x|^3 CC
 4   3.0e-07 2.7e-05     1.8e-01  3.3e-01     4.5e-03  1.0e-02
 8   0.0e+00 2.0e-11     4.1e-02  5.5e-02     2.9e-04  4.4e-04
16   0.0e+00 4.4e-16     1.8e-03  2.2e-03     2.0e-05  2.5e-05
32   0.0e+00 4.4e-16     3.1e-06  3.9e-06     1.3e-06  1.6e-06
64   0.0e+00 0.0e+00     9.3e-12  2.9e-11     8.2e-08  9.7e-08
```

For eˣ both rules reach rounding level quickly, Gauss slightly sooner, as its higher exactness suggests. For the Runge function, whose nearby complex poles limit the convergence of both, the two columns agree to within a factor of about 3 at every n: the factor-of-two advantage in polynomial exactness buys almost nothing. For |x|³, which has a discontinuous third derivative at 0, both converge only algebraically, at similar rates. Clenshaw–Curtis, with its explicit nodes and nested refinement, is therefore a strong practical choice, and it is the basis of integrators in Chebfun and some adaptive codes.

## 4. Adaptive quadrature

Smooth functions are integrated well by any good rule. Functions that are smooth almost everywhere but have a sharp spike or a kink somewhere are wasteful to integrate with evenly spread points, because the spike forces a fine spacing everywhere. **Adaptive quadrature** estimates the error on each subinterval by comparing two rules, for instance Simpson on the whole piece and Simpson on its two halves, and splits only the pieces whose estimate exceeds their share of the tolerance. The points then cluster where the integrand is difficult.

::: math
\[ \text{accept } [a, b] \text{ if } |S(a, m) + S(m, b) - S(a, b)| \le 15\,\text{tol}, \text{ returning } S(a, m) + S(m, b) + \frac{S(a, m) + S(m, b) - S(a, b)}{15} \]
In code: adaptive Simpson on f(x) = 1/(10⁻⁶ + (x − 0.3)²) over [0, 1], a spike about 0.001 wide whose exact integral is 1000(arctan 700 + arctan 300); the number of function evaluations for tolerances 10⁻⁴, 10⁻⁶, 10⁻⁸; the number of evaluations composite Simpson needs for the same accuracy; and a histogram of where the adaptive method evaluated f.
:::

Predict before running: for a tolerance of 10⁻⁴, will uniform Simpson need about the same, five times or a hundred times as many evaluations as adaptive Simpson?

```python type
spike = lambda x: 1 / (1e-6 + (x - 0.3) ** 2)
exact_spike = 1000 * (math.atan(700) + math.atan(300))
def adaptive_simpson(f, a, b, tol):
    pts = []
    def F(x):
        pts.append(x)
        return f(x)
    def simp(a, fa, b, fb):
        m = 0.5 * (a + b); fm = F(m)
        return m, fm, (b - a) / 6 * (fa + 4 * fm + fb)
    def rec(a, fa, b, fb, m, fm, whole, tol, depth):
        lm, flm, left = simp(a, fa, m, fm)
        rm, frm, right = simp(m, fm, b, fb)
        delta = left + right - whole
        if depth > 50 or abs(delta) <= 15 * tol:
            return left + right + delta / 15
        return rec(a, fa, m, fm, lm, flm, left, tol / 2, depth + 1) + rec(m, fm, b, fb, rm, frm, right, tol / 2, depth + 1)
    fa, fb = F(a), F(b)
    m, fm, whole = simp(a, fa, b, fb)
    return rec(a, fa, b, fb, m, fm, whole, tol, 0), np.array(pts)
rows = []
for tol in (1e-4, 1e-6, 1e-8):
    val, pts = adaptive_simpson(spike, 0.0, 1.0, tol)
    err = abs(val - exact_spike)
    m = 2
    while abs(simpson(spike, 0.0, 1.0, m) - exact_spike) > err:
        m *= 2
    rows.append({"tolerance": f"{tol:.0e}", "adaptive error": f"{err:.1e}", "adaptive evaluations": len(pts), "uniform Simpson evaluations for that error": m + 1})
print(pd.DataFrame(rows).to_string(index=False))
_, pts = adaptive_simpson(spike, 0.0, 1.0, 1e-8)
near = np.mean(np.abs(pts - 0.3) < 0.01)
print(f"fraction of adaptive evaluations within 0.01 of the spike: {near:.2f} (that region is 2% of the interval)")
fig, ax = plt.subplots(figsize=(6, 3))
ax.hist(pts, bins=100); ax.set_xlabel("x"); ax.set_title("where adaptive Simpson evaluated f")
plt.show()
```

```output
tolerance adaptive error  adaptive evaluations  uniform Simpson evaluations for that error
    1e-04        7.9e-07                  1645                                        8193
    1e-06        1.7e-09                  5009                                       16385
    1e-08        4.5e-13                 16249                                       16385
fraction of adaptive evaluations within 0.01 of the spike: 0.73 (that region is 2% of the interval)
```

Adaptive Simpson meets each tolerance, and in fact overshoots it: its actual errors are hundreds to tens of thousands of times smaller than requested, because the error estimate is conservative and the tolerance is halved at every split. For the loose tolerance it uses 1,645 evaluations where uniform Simpson needs 8,193 for the same accuracy, five times as many, because the spike, only about 0.001 wide, dictates the spacing everywhere. At the tightest tolerance the counts become similar: once uniform Simpson's grid resolves the spike its error falls like h⁴, very fast, and this crude comparison only tries grids that double in size. The histogram shows where the adaptive work went: almost three quarters of the evaluations lie within 0.01 of the spike, 2% of the interval, while the smooth flanks get a handful of points. The advantage of adaptivity grows with the number of difficult features and the ratio of their width to the interval, and library integrators such as SciPy's quad combine it with a high-order Gauss–Kronrod rule on each piece, which removes most of the overshoot.

::: challenge Adaptive Simpson [medium]
Write `adaptive(f, a, b, tol)` returning an approximation to ∫ₐᵇ f with adaptive Simpson: compute Simpson on [a, b] and on its two halves; if |S_left + S_right − S_whole| ≤ 15·tol return S_left + S_right + (S_left + S_right − S_whole)/15; otherwise recurse on each half with tol/2. Limit the recursion depth to 50.
```python starter
def adaptive(f, a, b, tol):
    m = 8
    x = np.linspace(a, b, m + 1)
    y = np.array([f(v) for v in x])
    return float((b - a) / (3 * m) * (y[0] + 4 * y[1:-1:2].sum() + 2 * y[2:-1:2].sum() + y[-1]))
```
```python solution
def adaptive(f, a, b, tol):
    def S(a, b):
        m = 0.5 * (a + b)
        return (b - a) / 6 * (f(a) + 4 * f(m) + f(b))
    def rec(a, b, whole, tol, depth):
        m = 0.5 * (a + b)
        left, right = S(a, m), S(m, b)
        delta = left + right - whole
        if depth >= 50 or abs(delta) <= 15 * tol:
            return left + right + delta / 15
        return rec(a, m, left, tol / 2, depth + 1) + rec(m, b, right, tol / 2, depth + 1)
    return float(rec(a, b, S(a, b), tol, 0))
```
```python test
assert abs(adaptive(lambda x: x ** 3, 0, 2, 1e-10) - 4.0) < 1e-12, "A cubic is exact."
assert abs(adaptive(lambda x: 1 / (1e-4 + (x - 0.3) ** 2), 0, 1, 1e-8) - 100 * (math.atan(70) + math.atan(30))) < 1e-6, "The spike, to tolerance."
assert abs(adaptive(math.sqrt, 0, 1, 1e-10) - 2 / 3) < 1e-8, "sqrt has an infinite slope at 0."
"SUCCESS: You wrote an adaptive integrator."
```
Hint: The difference between the two-halves estimate and the whole estimate is about 15 times the error of the two-halves estimate; split only when it is too large, and halve the tolerance for each half.
:::

## 5. Singularities and infinite intervals

Gaussian rules assume a smooth integrand. At an endpoint singularity, such as ∫₀¹ cos x/√x dx, they converge slowly, because no polynomial resembles 1/√x. Two remedies work. A **change of variable** can remove the singularity: with x = t², dx = 2t dt and the integrand becomes 2 cos t², perfectly smooth. Or a rule can be built around the singularity: **tanh–sinh** (double-exponential) quadrature substitutes x = ½(1 + tanh(½π sinh s)), computed as 1/(1 + e^{−π sinh s}) so that points very close to 0 keep their digits, which squeezes the endpoints so strongly that the transformed integrand decays double-exponentially, and the trapezoid rule in s then converges extremely fast even for endpoint singularities. For infinite intervals with a Gaussian factor, **Gauss–Hermite** quadrature builds e^{−x²} into the weights.

::: math
\[ \int_0^1 \frac{\cos x}{\sqrt x}\,dx = 2\int_0^1 \cos t^2\,dt; \qquad x = \tfrac12\big(1 + \tanh(\tfrac{\pi}{2}\sinh s)\big); \qquad \int_{-\infty}^\infty e^{-x^2}f(x)\,dx \approx \sum_j w_j f(x_j) \]
In code: ∫₀¹ cos x/√x dx (exact from the Fresnel integral) by Gauss–Legendre on the raw integrand, Gauss–Legendre after x = t², and tanh–sinh with steps h = 1/2, 1/4, 1/8, counting evaluations; then ∫ e^{−x²} cos x dx = √π e^{−1/4} by Gauss–Hermite with 4 to 16 points.
:::

Predict before running: with 64 points on the raw singular integrand, how many correct digits will Gauss–Legendre give?

```python type
S, C = special.fresnel(math.sqrt(2 / math.pi))
exact_sing = 2 * math.sqrt(math.pi / 2) * C
sing = lambda x: np.cos(x) / np.sqrt(x)
rows = []
for n in (4, 8, 16, 64, 256):
    raw = gauss(sing, 0, 1, n)
    sub = gauss(lambda t: 2 * np.cos(t * t), 0, 1, n)
    rows.append({"points": n, "Gauss on raw integrand": f"{abs(raw - exact_sing):.1e}", "Gauss after x = t^2": f"{abs(sub - exact_sing):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
for h in (0.5, 0.25, 0.125):
    s = np.arange(-4, 4 + h / 2, h)
    u = 0.5 * np.pi * np.sinh(s)
    x = special.expit(2 * u)
    dxds = np.pi * np.cosh(s) * x * (1 - x)
    keep = (x > 0) & (x < 1) & (dxds > 0)
    val = h * np.sum(sing(x[keep]) * dxds[keep])
    print(f"tanh-sinh, h = {h}: {keep.sum()} evaluations, error {abs(val - exact_sing):.1e}")
exact_h = math.sqrt(math.pi) * math.exp(-0.25)
for n in (4, 8, 12, 16):
    xh, wh = np.polynomial.hermite.hermgauss(n)
    print(f"Gauss-Hermite, {n} points: error {abs(np.sum(wh * np.cos(xh)) - exact_h):.1e}")
```

```output
 points Gauss on raw integrand Gauss after x = t^2
      4                1.9e-01             4.9e-07
      8                1.0e-01             4.3e-14
     16                5.3e-02             2.2e-16
     64                1.3e-02             4.4e-16
    256                3.4e-03             0.0e+00
tanh-sinh, h = 0.5: 15 evaluations, error 1.4e-05
tanh-sinh, h = 0.25: 29 evaluations, error 5.7e-12
tanh-sinh, h = 0.125: 58 evaluations, error 4.4e-16
Gauss-Hermite, 4 points: error 5.9e-05
Gauss-Hermite, 8 points: error 1.2e-11
Gauss-Hermite, 12 points: error 0.0e+00
Gauss-Hermite, 16 points: error 0.0e+00
```

On the raw singular integrand Gauss–Legendre converges painfully slowly: even 256 points give only about three correct digits, since the 1/√x behaviour near 0 cannot be captured by polynomials. After the substitution x = t² the integrand is smooth and Gauss–Legendre reaches rounding level with about 8 to 16 points. Tanh–sinh needs no substitution at all: with step 1/4 it is accurate to 6 × 10⁻¹² using 29 evaluations, and with step 1/8 it reaches full precision with 58, because its transformation crushes the singularity into the double-exponentially small tails. Gauss–Hermite integrates e^{−x²} cos x over the whole real line to rounding level with about 12 points. Matching the rule to the integrand's difficulties, by transforming it or building them into the weights, matters far more than raw order.

## Reference: Gaussian and adaptive quadrature

- Gauss–Legendre: n nodes (roots of Pₙ), exact to degree 2n − 1, exponential convergence for smooth f; map with factor (b − a)/2.
- Golub–Welsch: nodes are eigenvalues of the Jacobi matrix, weights 2 × (first eigenvector component)².
- Clenshaw–Curtis: Chebyshev points, exact to degree n, nearly as accurate as Gauss, nested.
- Adaptive Simpson: split where |S₂ − S₁| > 15 tol; points cluster at difficulties.
- Singularities: substitute (x = t²) or use tanh–sinh; infinite intervals with weights: Gauss–Hermite, Gauss–Laguerre.

As a transfer task, compute the period of a pendulum released at 170° from the elliptic integral T = 4√(L/g) ∫₀^{π/2} dθ/√(1 − k² sin²θ) with k = sin(85°), using Gauss–Legendre, adaptive Simpson and tanh–sinh, and count the evaluations each needs for ten digits. Then integrate a Gaussian expectation E[cos X] for X ~ N(1, 0.5²) with Gauss–Hermite after the right change of variable. The next lesson returns to differential equations, where some problems force tiny steps on explicit methods: stiff equations and implicit methods.
