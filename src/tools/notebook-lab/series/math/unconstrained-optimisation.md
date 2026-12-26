# Unconstrained optimisation

Fitting a model, training a network, designing a shape, calibrating a simulation: each comes down to finding the input x that makes some function f(x) as small as possible. When x can be any vector, with no limits, the problem is **unconstrained optimisation**. The [Hessians lesson](#/notebook-lab?lesson=math-hessians) gave the conditions a minimum must satisfy, ∇f = 0 and a positive definite Hessian. This lesson is about the algorithms that find such points when no formula can.

Almost every method has the same shape: from the current point, choose a **direction** that goes downhill, then choose **how far** to go along it, and repeat until a stopping rule says the point is good enough. The direction may be the negative gradient, a Newton direction, or something in between; the distance comes from a **line search**. This lesson shows why fitting can have many local minima and how restarting helps, builds a line search that guarantees progress, implements the **BFGS** quasi-Newton method, which learns the Hessian from gradients as it goes, compares the library methods most used in practice, and shows how badly scaled variables can cripple an otherwise sound method.

Prerequisites: [Hessians and curvature](#/notebook-lab?lesson=math-hessians), [finding the best: optimisation](#/notebook-lab?lesson=math-finding-the-best) and [Newton's method](#/notebook-lab?lesson=math-newtons-method). Run the demos in order: the first one imports the libraries the rest use.

## 1. Local minima and multiple starts

A descent method can only find the bottom of the valley it starts in. Fitting the frequency of a periodic signal is a classic case where this matters: the sum of squared errors, as a function of the trial frequency, has a deep minimum at the true frequency surrounded by many shallow ones, because a sine at the wrong frequency lines up with the data some of the time. A local method started far from the truth stops in one of the shallow minima and reports success, since the gradient there really is zero.

The simplest defence is **multi-start**: run the local method from many starting points and keep the best result. It costs more evaluations but needs no knowledge of the landscape, and the spread of the end points shows how rugged the landscape is.

::: math
\[ \min_{A,\,\omega,\,\phi}\ S = \sum_{i=1}^{n}\big(y_i - A\sin(\omega t_i + \phi)\big)^2; \qquad \text{multi-start: } x^* = \arg\min_k f\big(\text{local}(x_0^{(k)})\big) \]
In code: noisy samples of 1.5 sin(2.3t + 0.4) on [0, 10]; plot S against ω with A and φ at their true values; run scipy's BFGS from ω₀ = 1.0 (a single start), then from 30 random starts, and compare the fitted frequencies and errors.
:::

Predict before running: starting from a frequency guess of 1.0, will BFGS find the true frequency 2.3?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

rng = np.random.default_rng(203)
t = np.linspace(0, 10, 120)
y = 1.5 * np.sin(2.3 * t + 0.4) + rng.normal(0, 0.3, t.size)
def sse(p):
    A, w, ph = p
    return np.sum((y - A * np.sin(w * t + ph)) ** 2)
ws = np.linspace(0.5, 4.5, 800)
plt.plot(ws, [sse([1.5, w, 0.4]) for w in ws])
plt.xlabel("trial frequency omega"); plt.ylabel("sum of squared errors")
plt.show()
single = optimize.minimize(sse, [1.0, 1.0, 0.0], method="BFGS")
print(f"single start from omega = 1.0: omega = {single.x[1]:.4f}, SSE {single.fun:.2f}, success flag {single.success}")
results = []
for k in range(30):
    x0 = [rng.uniform(0.5, 2.5), rng.uniform(0.5, 4.5), rng.uniform(-np.pi, np.pi)]
    r = optimize.minimize(sse, x0, method="BFGS")
    results.append((r.fun, abs(r.x[1]), r.nfev))
results.sort()
best = results[0]
found_true = sum(1 for fval, w, _ in results if abs(w - 2.3) < 0.05)
print(f"30 starts: best SSE {best[0]:.2f} at omega = {best[1]:.4f}; {found_true} of 30 starts reached the true frequency")
print(f"distinct end frequencies (rounded): {sorted(set(round(float(w), 1) for _, w, _ in results))}")
print(f"total function evaluations: {sum(n for *_, n in results)}")
```

```output
single start from omega = 1.0: omega = 0.0012, SSE 148.13, success flag False
30 starts: best SSE 11.98 at omega = 2.2970; 8 of 30 starts reached the true frequency
distinct end frequencies (rounded): [0.0, 0.7, 1.4, 2.3, 3.2, 3.8, 4.4, 5.0]
total function evaluations: 3416
```

The error curve against frequency has a deep, narrow minimum at ω ≈ 2.3 and a scatter of shallow ones elsewhere. Started at ω = 1.0, BFGS slides away from the true frequency altogether, down to ω ≈ 0, where the model is nearly a flat line, with an error more than ten times the best fit's. Its success flag is False, but only because of a numerical precision warning near the end; nothing in a local method's output can say "wrong valley", because at a shallow minimum the gradient really is zero. With 30 random starts, 8 reach the true frequency, which the best result identifies; the rest end at a variety of other frequencies spaced across the range. The fitted amplitude can come out negative, which is the same curve with the phase shifted by π, a reminder that a model's parameters may not be unique even at the global minimum. Multi-start is crude but robust; the alternative is a good starting guess, here from the peak of the signal's Fourier spectrum.

::: challenge Best of several starts [easy]
Write `multistart(f, starts)` that runs `scipy.optimize.minimize(f, x0, method="BFGS")` from each starting point in `starts` and returns a tuple `(best_x, best_f)` for the run with the lowest final value, with `best_x` as a NumPy array.
```python starter
def multistart(f, starts):
    r = optimize.minimize(f, starts[0], method="BFGS")
    return (r.x, r.fun)
```
```python solution
def multistart(f, starts):
    best = None
    for x0 in starts:
        r = optimize.minimize(f, x0, method="BFGS")
        if best is None or r.fun < best.fun:
            best = r
    return (np.asarray(best.x), float(best.fun))
```
```python test
_f = lambda v: (v[0] ** 2 - 4) ** 2 + 0.5 * v[0]
_x, _fv = multistart(_f, [[3.0], [-3.0]])
assert _x[0] < -1.5 and _fv < _f([2.0]), "The left well is deeper because of the tilt."
_x2, _ = multistart(_f, [[3.0]])
assert _x2[0] > 1.5, "One start stays in its own well."
_xs, _fs = multistart(sse, [[1.5, 1.0, 0.0], [1.5, 2.2, 0.3]])
assert abs(abs(_xs[1]) - 2.3) < 0.05, "Finds the true frequency when one start is near it."
"SUCCESS: You combined local searches from several starts."
```
Hint: Keep the result object with the smallest `fun` and return its `x` and `fun`.
:::

## 2. Line searches

Given a descent direction d (one with ∇f · d < 0), how far should the step go? Too short wastes iterations; too long overshoots and may even increase f. An **exact line search** minimises f along the line, which is usually not worth its cost. A **backtracking** line search starts with a full step and halves it until the **Armijo condition** holds: the decrease achieved is at least a fixed fraction c of the decrease the slope predicts. This guarantees steady progress with a few function evaluations per step.

Steepest descent with an exact line search has a striking geometric signature. At the end of each line search the new gradient is perpendicular to the direction just travelled (the function stopped decreasing along it), so consecutive steps are at right angles, and on a narrow valley the path zigzags.

::: math
\[ \text{Armijo: } f(x + \alpha d) \le f(x) + c\,\alpha\,\nabla f(x)\cdot d, \quad c = 10^{-4}; \qquad \text{exact search: } \nabla f(x_{k+1})\cdot d_k = 0 \]
In code: steepest descent on a quadratic valley f = ½(x² + 25y²) with (a) a fixed step, (b) backtracking from α = 1, (c) exact line search, from (5, 1); count iterations to reach |∇f| < 10⁻⁶, and check the angles between consecutive exact-search steps.
:::

Predict before running: with exact line searches, what angle will consecutive steps make?

```python type
Hv = np.array([1.0, 25.0])
fq = lambda v: 0.5 * np.sum(Hv * v ** 2)
gq = lambda v: Hv * v
def backtrack(f, g, x, d, alpha=1.0, c=1e-4, shrink=0.5):
    fx, slope = f(x), g(x) @ d
    evals = 1
    while f(x + alpha * d) > fx + c * alpha * slope:
        alpha *= shrink
        evals += 1
    return alpha, evals
def run(rule, x0, tol=1e-6, max_iter=100000):
    x = np.array(x0, float)
    steps, evals = [], 0
    while np.linalg.norm(gq(x)) > tol and len(steps) < max_iter:
        d = -gq(x)
        if rule == "fixed":
            a = 1.9 / Hv.max()
        elif rule == "backtracking":
            a, e = backtrack(fq, gq, x, d)
            evals += e
        else:
            a = (d @ d) / (d @ (Hv * d))
        steps.append(a * d)
        x = x + a * d
    return x, steps, evals
for rule in ("fixed", "backtracking", "exact"):
    x, steps, evals = run(rule, [5.0, 1.0])
    extra = f", {evals} function evaluations in line searches" if rule == "backtracking" else ""
    print(f"{rule:12s}: {len(steps)} iterations{extra}")
_, steps, _ = run("exact", [5.0, 1.0])
angles = [math.degrees(math.acos(np.clip(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)), -1, 1))) for a, b in zip(steps[:6], steps[1:7])]
print("angles between consecutive exact-search steps:", [f"{a:.2f}" for a in angles])
pts = np.cumsum(np.vstack([[5.0, 1.0], steps[:12]]), axis=0)
X, Y = np.meshgrid(np.linspace(-1, 5.5, 200), np.linspace(-1.2, 1.2, 200))
plt.contour(X, Y, 0.5 * (X ** 2 + 25 * Y ** 2), levels=15)
plt.plot(pts[:, 0], pts[:, 1], "o-", ms=3)
plt.gca().set_aspect("equal")
plt.show()
```

```output
fixed       : 196 iterations
backtracking: 176 iterations, 817 function evaluations in line searches
exact       : 41 iterations
angles between consecutive exact-search steps: ['90.00', '90.00', '90.00', '90.00', '90.00', '90.00']
```

The fixed step must be small enough for the steepest direction (below 2/25) and is therefore tiny along the shallow direction, so it needs the most iterations. Backtracking adapts each step and needs a few function evaluations per iteration. Exact line search needs fewest iterations here, and consecutive steps meet at exactly 90 degrees: the path zigzags down the valley, as the plot shows. On this valley, with condition number 25, even the best step length leaves steepest descent slow, because the *direction* is poor: it points across the valley rather than along it. Better directions are the subject of the rest of this lesson and the next ones.

::: challenge Backtracking line search [medium]
Write `armijo_step(f, grad, x, d, c=1e-4)` that starts with α = 1 and halves α until f(x + αd) ≤ f(x) + c·α·(∇f(x) · d), returning α. Raise `ValueError` if d is not a descent direction (∇f(x) · d ≥ 0).
```python starter
def armijo_step(f, grad, x, d, c=1e-4):
    return 1.0
```
```python solution
def armijo_step(f, grad, x, d, c=1e-4):
    x, d = np.asarray(x, float), np.asarray(d, float)
    slope = np.dot(grad(x), d)
    if slope >= 0:
        raise ValueError("not a descent direction")
    a, fx = 1.0, f(x)
    while f(x + a * d) > fx + c * a * slope:
        a /= 2
    return a
```
```python test
_x0 = np.array([5.0, 1.0])
_a = armijo_step(fq, gq, _x0, -gq(_x0))
assert fq(_x0 + _a * -gq(_x0)) < fq(_x0) and _a < 0.1, "Shrinks the step for the steep direction."
assert armijo_step(lambda v: float(v @ v), lambda v: 2 * v, np.array([1.0]), np.array([-1.0])) == 1.0, "A full step to the minimum is accepted."
try:
    armijo_step(fq, gq, _x0, gq(_x0))
    raise AssertionError("should raise")
except ValueError:
    pass
"SUCCESS: You implemented a backtracking line search."
```
Hint: Compute the slope ∇f(x)·d once; while the Armijo inequality fails, halve α.
:::

## 3. Quasi-Newton: BFGS

Newton's method uses the Hessian to choose a direction that goes straight to the minimum of the local quadratic model, d = −H⁻¹∇f, removing the zigzag. But Hessians are expensive or unavailable. **Quasi-Newton** methods build an approximation from gradients alone. After each step s = x_{k+1} − x_k, the change in gradient y = ∇f_{k+1} − ∇f_k satisfies y ≈ H s, which is information about the Hessian along s. The **BFGS** update adjusts an approximate *inverse* Hessian B so that B y = s exactly, while changing B as little as possible. On a quadratic in n dimensions with exact line searches, B equals the true inverse Hessian after n steps.

The demo implements BFGS with a backtracking line search and compares it with steepest descent on the Rosenbrock function, then watches the approximation B converge to the true inverse Hessian at the minimum.

::: math
\[ \rho = \frac{1}{y^{\mathsf T}s}, \qquad B_{k+1} = (I - \rho\,s\,y^{\mathsf T})\,B_k\,(I - \rho\,y\,s^{\mathsf T}) + \rho\,s\,s^{\mathsf T}, \qquad d_k = -B_k\nabla f(x_k) \]
In code: Rosenbrock function from (−1.2, 1); BFGS with B₀ = I and Armijo backtracking, versus steepest descent with the same line search; count iterations to |∇f| < 10⁻⁸; print B at the end beside the true inverse Hessian at (1, 1).
:::

Predict before running: roughly how many more iterations will steepest descent need than BFGS on the Rosenbrock function?

```python type
rosen = lambda v: (1 - v[0]) ** 2 + 100 * (v[1] - v[0] ** 2) ** 2
def rosen_grad(v):
    return np.array([-2 * (1 - v[0]) - 400 * v[0] * (v[1] - v[0] ** 2), 200 * (v[1] - v[0] ** 2)])
def bfgs(f, g, x0, tol=1e-8, max_iter=10000):
    x = np.array(x0, float)
    B = np.eye(len(x))
    gx = g(x)
    it = 0
    while np.linalg.norm(gx) > tol and it < max_iter:
        d = -B @ gx
        a, _ = backtrack(f, g, x, d)
        s = a * d
        x_new = x + s
        g_new = g(x_new)
        yv = g_new - gx
        if yv @ s > 1e-12:
            rho = 1 / (yv @ s)
            I = np.eye(len(x))
            B = (I - rho * np.outer(s, yv)) @ B @ (I - rho * np.outer(yv, s)) + rho * np.outer(s, s)
        x, gx = x_new, g_new
        it += 1
    return x, it, B
def steepest(f, g, x0, tol=1e-8, max_iter=200000):
    x = np.array(x0, float)
    it = 0
    while np.linalg.norm(g(x)) > tol and it < max_iter:
        d = -g(x)
        a, _ = backtrack(f, g, x, d)
        x = x + a * d
        it += 1
    return x, it
xb, itb, B = bfgs(rosen, rosen_grad, [-1.2, 1.0])
xs, its = steepest(rosen, rosen_grad, [-1.2, 1.0])
print(f"BFGS: {itb} iterations, x = {xb.round(8)}")
print(f"steepest descent: {its} iterations, x = {xs.round(8)}")
H_true = np.array([[802.0, -400.0], [-400.0, 200.0]])
print("BFGS inverse-Hessian approximation at the end:\n", B.round(4))
print("true inverse Hessian at (1, 1):\n", np.linalg.inv(H_true).round(4))
```

```output
BFGS: 35 iterations, x = [1. 1.]
steepest descent: 19435 iterations, x = [0.99999999 0.99999998]
BFGS inverse-Hessian approximation at the end:
 [[0.4948 0.9894]
 [0.9894 1.9833]]
true inverse Hessian at (1, 1):
 [[0.5   1.   ]
 [1.    2.005]]
```

BFGS reaches the minimum to eight decimal places in a few dozen iterations; steepest descent with the same line search needs more than five hundred times as many, creeping along the curved valley floor. By the end, BFGS's matrix B has learned the inverse Hessian at the minimum, matching the true one to about two digits, without ever computing a second derivative: the curvature information came from differences of gradients along the path. Because its directions approach Newton's, BFGS converges superlinearly near the minimum, gaining digits faster and faster. For problems with many thousands of variables, the n × n matrix is too large to store, and **L-BFGS** keeps only the last few (s, y) pairs instead.

## 4. The library methods compared

In practice one calls a library. `scipy.optimize.minimize` offers, among others: **Nelder–Mead**, which moves a simplex of n + 1 points and needs no derivatives; **CG**, nonlinear conjugate gradients; **BFGS** and **L-BFGS-B**; and **Newton-CG**, which uses Hessian-vector products. They differ in what they need (only f, or also the gradient or Hessian) and in how many evaluations they use. Supplying an analytic gradient, rather than letting the library estimate it by finite differences, saves evaluations and improves accuracy.

The demo runs each method on the Rosenbrock function in 2 and in 20 dimensions, where the extended function sums the same term over consecutive pairs.

::: math
\[ f(x) = \sum_{i=1}^{n-1}\Big[100\,(x_{i+1} - x_i^2)^2 + (1 - x_i)^2\Big], \qquad x^* = (1, \dots, 1) \]
In code: scipy's rosen, rosen_der and rosen_hess_prod; run Nelder-Mead, CG, BFGS, L-BFGS-B and Newton-CG from the standard start in 2 and 20 dimensions; tabulate success, iterations, function and gradient evaluations, and the distance from the true minimum.
:::

Predict before running: how will Nelder–Mead, which uses no gradient, fare in 20 dimensions?

```python type
rows = []
for n in (2, 20):
    x0 = np.array([-1.2, 1.0] * (n // 2))
    for method in ("Nelder-Mead", "CG", "BFGS", "L-BFGS-B", "Newton-CG"):
        kw = {}
        if method != "Nelder-Mead":
            kw["jac"] = optimize.rosen_der
        if method == "Newton-CG":
            kw["hessp"] = optimize.rosen_hess_prod
        opts = {"maxiter": 20000}
        if method == "Nelder-Mead":
            opts.update({"xatol": 1e-8, "fatol": 1e-12, "maxfev": 40000})
        r = optimize.minimize(optimize.rosen, x0, method=method, options=opts, **kw)
        rows.append({"n": n, "method": method, "success": r.success, "iterations": r.nit, "f evals": r.nfev,
                     "grad evals": getattr(r, "njev", 0), "distance to optimum": np.linalg.norm(r.x - 1)})
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.2e}"))
```

```output
 n      method  success  iterations  f evals  grad evals  distance to optimum
 2 Nelder-Mead     True         117      219           0             1.76e-09
 2          CG     True          36       78          77             6.12e-09
 2        BFGS     True          32       39          39             6.12e-08
 2    L-BFGS-B     True          36       44          44             2.24e-06
 2   Newton-CG     True          83      105         105             3.90e-05
20 Nelder-Mead    False       20000    24931           0             3.01e+00
20          CG     True         364      584         584             6.23e-06
20        BFGS     True         162      184         184             4.55e-08
20    L-BFGS-B     True         122      151         151             4.40e-06
20   Newton-CG     True         152      165         165             1.18e-04
```

In two dimensions every method reaches the minimum, Nelder–Mead included, though it uses far more function evaluations than the gradient-based methods. In 20 dimensions the derivative-free simplex method needs many thousands of evaluations and stalls short of the minimum or exhausts its budget, while the gradient-based methods still converge accurately. Among them, BFGS and L-BFGS-B use the fewest evaluations here. Newton-CG, despite using curvature through Hessian-vector products, is not faster on this problem and stops with a looser tolerance (each of its iterations also hides an inner loop of products); CG needs the most evaluations of the gradient methods. Default tolerances differ between methods, so the final accuracies differ too. The rule of thumb: supply a gradient whenever possible, use BFGS or L-BFGS for smooth problems, and keep Nelder–Mead for small, noisy or non-differentiable ones.

## 5. Scaling matters

Gradient-based methods measure distance in the units of the variables. If one parameter is a temperature in kelvin around 300 and another a rate constant around 0.001, a step that is sensible for one is absurd for the other, and the problem's Hessian has a huge condition number purely because of the choice of units. **Rescaling** the variables to similar magnitudes, x = s ⊙ z with s set to typical sizes, leaves the minimum unchanged but can transform the method's behaviour. Stopping rules are affected too: a gradient tolerance of 10⁻⁶ means very different things in different units.

::: math
\[ x = s \odot z, \qquad \nabla_z f = s \odot \nabla_x f, \qquad H_z = \operatorname{diag}(s)\,H_x\,\operatorname{diag}(s) \]
In code: fit y = a·exp(−b·t) + c to data with true a = 2,000, b = 0.003 and c = 50 over t up to 1,000 s; minimise the mean squared error over (a, b, c) directly with BFGS and the analytic gradient from the guess (3,000, 0.001, 100), then over z = x / s with s = (1,000, 0.001, 10), where the chain rule gives ∇_z = s ⊙ ∇_x; compare iterations, evaluations, final error and the Hessian condition numbers.
:::

Predict before running: which parameter makes the unscaled problem hard?

```python type
tt = np.linspace(0, 1000, 80)
yy = 2000 * np.exp(-0.003 * tt) + 50 + rng.normal(0, 10, tt.size)
def mse(x):
    a, b, c = x
    return np.mean((yy - (a * np.exp(-b * tt) + c)) ** 2)
def mse_grad(x):
    a, b, c = x
    e = np.exp(-b * tt)
    r = yy - (a * e + c)
    return np.array([np.mean(-2 * r * e), np.mean(2 * r * a * tt * e), np.mean(-2 * r)])
x_guess = np.array([3000.0, 0.001, 100.0])
scale = np.array([1000.0, 0.001, 10.0])
with np.errstate(over="ignore", invalid="ignore"):
    r_raw = optimize.minimize(mse, x_guess, jac=mse_grad, method="BFGS", options={"maxiter": 5000})
    r_scaled = optimize.minimize(lambda z: mse(z * scale), x_guess / scale, jac=lambda z: mse_grad(z * scale) * scale, method="BFGS", options={"maxiter": 5000})
def hess_cond(fun, x):
    n = len(x); h = 1e-4 * np.maximum(np.abs(x), 1e-8)
    H = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            ei = np.zeros(n); ei[i] = h[i]; ej = np.zeros(n); ej[j] = h[j]
            H[i, j] = (fun(x + ei + ej) - fun(x + ei - ej) - fun(x - ei + ej) + fun(x - ei - ej)) / (4 * h[i] * h[j])
    lam = np.linalg.eigvalsh(H)
    return lam[-1] / lam[0]
x_raw, x_sc = r_raw.x, r_scaled.x * scale
print(f"unscaled: success {r_raw.success}, iterations {r_raw.nit}, f evals {r_raw.nfev}, MSE {r_raw.fun:.3f}, estimate a={x_raw[0]:.1f}, b={x_raw[1]:.6f}, c={x_raw[2]:.2f}")
print(f"scaled:   success {r_scaled.success}, iterations {r_scaled.nit}, f evals {r_scaled.nfev}, MSE {r_scaled.fun:.3f}, estimate a={x_sc[0]:.1f}, b={x_sc[1]:.6f}, c={x_sc[2]:.2f}")
print(f"Hessian condition number at the scaled solution: in original units {hess_cond(mse, x_sc):.2e}; in scaled units {hess_cond(lambda z: mse(z * scale), r_scaled.x):.2e}")
```

```output
unscaled: success False, iterations 21, f evals 57, MSE 93862.310, estimate a=1369.2, b=0.006839, c=677.07
scaled:   success True, iterations 24, f evals 31, MSE 110.174, estimate a=1992.5, b=0.003038, c=60.53
Hessian condition number at the scaled solution: in original units 6.72e+11; in scaled units 2.44e+04
```

In the original units, the rate constant b is a thousand times smaller than its neighbours, so a unit change in b changes the fit enormously while a unit change in a barely matters. The Hessian's condition number is about 10¹², and BFGS gives up after 21 iterations with a mean squared error near 94,000 against the noise level of about 100, its rate estimate more than double the truth: its steps were wild in b and negligible in a. After rescaling, the same method from the same starting point converges in 24 iterations to the correct parameters, and the condition number is seven orders of magnitude smaller. Nothing about the problem changed except the units. Choosing scales from the expected size of each parameter, or optimising log b for a positive rate, is part of setting up any fit.

## Reference: unconstrained optimisation

- Descent methods: direction d with ∇f·d < 0, step α by line search, stop on small gradient or small change.
- Local methods find local minima; multi-start or good initial guesses for rugged landscapes (frequency fitting).
- Armijo backtracking: halve α until f(x + αd) ≤ f(x) + cα∇f·d. Exact line search makes consecutive steepest-descent steps perpendicular.
- BFGS: B₊ = (I − ρsyᵀ)B(I − ρysᵀ) + ρssᵀ, ρ = 1/(yᵀs); learns the inverse Hessian from gradients; L-BFGS for large n.
- scipy.optimize.minimize: supply gradients; BFGS/L-BFGS for smooth problems; Nelder–Mead for small or noisy ones.
- Rescale variables to similar magnitudes; units change the condition number and the stopping test.

As a transfer task, fit the logistic growth curve y = K / (1 + e^{−r(t − t₀)}) to 40 noisy observations of a population (simulate them with K = 5,000, r = 0.08 and t₀ = 60 days). Write the squared-error objective and its analytic gradient, check the gradient numerically, and fit with BFGS from several starting points, with and without rescaling. Report which starts fail and why, and compare your fitted parameters and evaluation counts with `scipy.optimize.curve_fit`. The next lesson studies the simplest method of all, its step sizes and its behaviour on large problems: gradient descent in depth.
