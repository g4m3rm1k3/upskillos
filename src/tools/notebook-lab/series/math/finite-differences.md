# Finite differences for boundary problems

An initial-value problem gives everything at the start, position and velocity, and steps forward in time. A **boundary-value problem** gives conditions at both ends: the temperature at each end of a rod, the two ends of a cable fixed to poles, the deflection of a beam held at both supports. There is no starting point to step from. The direct way to solve such a problem is to replace the derivatives by finite differences at every point of a grid at once, turning the differential equation into a large system of algebraic equations that couples all the unknowns together, and to solve that system.

For linear problems the system is linear, banded and sparse, and it is solved in a single step. For nonlinear problems Newton's method solves it, often finding several solutions where an equation has more than one. And the same matrices, read as eigenvalue problems, give the vibration frequencies of strings and the energy levels of quantum particles.

This lesson solves a two-point problem and measures its convergence, compares it with the shooting method on a problem where shooting fails, treats derivative boundary conditions correctly, finds both solutions of a nonlinear combustion model, and computes eigenvalues of differential operators.

Prerequisites: [numerical differentiation](#/notebook-lab?lesson=math-numerical-differentiation), [stiff equations and implicit methods](#/notebook-lab?lesson=math-stiff-equations) and [root finding](#/notebook-lab?lesson=math-root-finding). Run the demos in order: the first one imports the libraries the rest use.

## 1. The two-point problem as a linear system

Consider −u″(x) = f(x) on [0, 1] with u(0) = α and u(1) = β, the equation for the steady temperature in a rod with heat source f, or the sag of a string under load f. Put n interior grid points xᵢ = ih with h = 1/(n + 1), and replace u″(xᵢ) with the central second difference (uᵢ₋₁ − 2uᵢ + uᵢ₊₁)/h². Each interior point gives one equation in three neighbouring unknowns, and the known boundary values move to the right-hand side. The result is a tridiagonal system with a unique solution, solved in O(n) operations. Because the second difference has error h²u⁗/12, the solution converges at second order: halving h divides the error by four.

::: math
\[ \frac{-u_{i-1} + 2u_i - u_{i+1}}{h^2} = f(x_i), \quad i = 1, \ldots, n, \qquad u_0 = \alpha,\ u_{n+1} = \beta; \qquad \text{error } O(h^2) \]
In code: solve −u″ = π² sin(πx) + 2 with u(0) = 0, u(1) = 1 (exact solution u = sin(πx) − x² + 2x) on grids of n = 9 to 639 interior points using a sparse tridiagonal solver; report the maximum error and the ratio as n doubles.
:::

Predict before running: when the number of grid points is doubled, by what factor will the error shrink?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import sparse, integrate, optimize
from scipy.sparse import linalg as splinalg

def lap1d(n, h):
    return sparse.diags([-np.ones(n - 1), 2 * np.ones(n), -np.ones(n - 1)], [-1, 0, 1], format="csc") / h ** 2
f = lambda x: math.pi ** 2 * np.sin(math.pi * x) + 2
exact = lambda x: np.sin(math.pi * x) - x ** 2 + 2 * x
rows, prev = [], None
for n in (9, 19, 39, 79, 159, 319, 639):
    h = 1 / (n + 1)
    x = h * np.arange(1, n + 1)
    b = f(x)
    b[0] += 0.0 / h ** 2
    b[-1] += 1.0 / h ** 2
    u = splinalg.spsolve(lap1d(n, h), b)
    err = np.abs(u - exact(x)).max()
    rows.append({"interior points": n, "h": f"{h:.5f}", "max error": f"{err:.2e}", "ratio": round(prev / err, 3) if prev else None})
    prev = err
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 interior points       h max error  ratio
               9 0.10000  8.27e-03    NaN
              19 0.05000  2.06e-03  4.015
              39 0.02500  5.14e-04  4.004
              79 0.01250  1.29e-04  4.001
             159 0.00625  3.21e-05  4.000
             319 0.00313  8.03e-06  4.000
             639 0.00156  2.01e-06  4.000
```

The error falls by a factor of 4 each time the grid is refined, the second-order rate predicted by the truncation error of the central difference, from about 10⁻² with 9 points to about 2 × 10⁻⁶ with 639. The boundary values entered only through the first and last equations' right-hand sides, and the whole problem was solved in one sparse linear solve, with no stepping and no guessing. The −u″ + boundary conditions structure is so common that this tridiagonal matrix is probably the most frequently solved matrix in scientific computing.

::: challenge A Poisson solver in one dimension [easy]
Write `poisson1d(f, n)` returning the array of n interior values of the finite-difference solution of −u″ = f on [0, 1] with u(0) = u(1) = 0, where f takes a NumPy array of grid points xᵢ = i/(n + 1). Build the tridiagonal matrix and solve with `np.linalg.solve`.
```python starter
def poisson1d(f, n):
    h = 1 / (n + 1)
    x = h * np.arange(1, n + 1)
    A = 2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)
    return np.linalg.solve(A, f(x))
```
```python solution
def poisson1d(f, n):
    h = 1 / (n + 1)
    x = h * np.arange(1, n + 1)
    A = (2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)) / h ** 2
    return np.linalg.solve(A, f(x))
```
```python test
_u = poisson1d(lambda x: 2 * np.ones_like(x), 9)
_x = np.arange(1, 10) / 10
assert np.allclose(_u, _x * (1 - _x)), "-u'' = 2 gives u = x(1 - x), exactly on the grid."
_u = poisson1d(lambda x: np.pi ** 2 * np.sin(np.pi * x), 99)
assert np.abs(_u - np.sin(np.pi * np.arange(1, 100) / 100)).max() < 1e-4, "Second-order accurate for sin(pi x)."
"SUCCESS: You solved a boundary-value problem."
```
Hint: The second difference divides by h²; without it the matrix represents h² times the operator.
:::

## 2. Shooting, and when it fails

The **shooting method** turns a boundary-value problem into a root-finding problem: guess the missing initial slope s = u′(0), solve the initial-value problem to x = 1, see how far u(1) misses β, and adjust s by a root finder until it hits. It reuses good ODE solvers and is often accurate. But it fails when the wanted solution decays while another solution of the equation grows. For u″ = k²u with u(0) = 1 and u(1) = 0, the solution is close to e^{−kx}, but the equation also has the solution e^{kx}. Any error in s, even the last bit of a double, or any rounding inside the solver, starts a small multiple of e^{kx}, which has grown by about e^{k} by the time it reaches x = 1. For k = 40 that factor is 2 × 10¹⁷, so the computed solution near x = 1 is garbage. Finite differences solve the whole interval at once, coupling every point to both boundaries, and do not suffer from this growth.

::: math
\[ u'' = k^2u,\quad u(0) = 1,\ u(1) = 0: \quad u(x) = \frac{\sinh k(1 - x)}{\sinh k} \approx e^{-kx},\qquad u'(0) = -k\coth k \]
In code: for k = 5, 20 and 40, shoot with solve_ivp (rtol 10⁻¹²) and brentq on the slope, and solve with finite differences on 2,000 interior points; report the slope found, the value the shot reaches at x = 1, and each method's maximum error (the solution itself lies between 0 and 1).
:::

Predict before running: for k = 40, will the shooting method's solution be accurate near x = 1?

```python type
rows = []
for k in (5.0, 20.0, 40.0):
    ex = lambda x: np.sinh(k * (1 - x)) / np.sinh(k)
    shoot = lambda s: integrate.solve_ivp(lambda t, y: [y[1], k * k * y[0]], (0, 1), [1.0, s], rtol=1e-12, atol=1e-14, dense_output=True)
    s_true = -k / math.tanh(k)
    s = optimize.brentq(lambda s_: shoot(s_).y[0, -1], s_true - 1, s_true + 1, xtol=1e-15, rtol=1e-15)
    xs_ = np.linspace(0, 1, 101)
    sh = shoot(s).sol(xs_)[0]
    n = 2000; h = 1 / (n + 1); x = h * np.arange(1, n + 1)
    A = lap1d(n, h) + k * k * sparse.identity(n, format="csc")
    b = np.zeros(n); b[0] = 1 / h ** 2
    u = splinalg.spsolve(A, b)
    rows.append({"k": k, "true slope": f"{s_true:.15f}", "shooting slope": f"{s:.15f}", "shot reaches u(1) =": f"{sh[-1]:.1e}",
                 "shooting max error": f"{np.abs(sh - ex(xs_)).max():.1e}", "finite-difference max error": f"{np.abs(u - ex(x)).max():.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
   k          true slope      shooting slope shot reaches u(1) = shooting max error finite-difference max error
 5.0  -5.000454019910097  -5.000454019910096             1.9e-14            1.9e-13                     9.5e-08
20.0 -20.000000000000000 -19.999999999999993             3.3e-08            3.3e-08                     1.5e-06
40.0 -40.000000000000000 -39.999999999999993             4.4e+00            4.4e+00                     6.1e-06
```

For k = 5 shooting is extremely accurate, more so than the finite differences. At k = 20 its error has grown to about 3 × 10⁻⁸, and at k = 40 the root finder cannot do better than a slope about 7 × 10⁻¹⁵ away from the truth, the last digits of a double, and that tiny error is amplified by e^{40}: the "solution" reaches about 4.4 at x = 1 instead of 0. The finite-difference solution stays accurate to about 10⁻⁵ to 10⁻⁶ for every k, limited only by its O(h²) discretisation error. Shooting can be rescued by **multiple shooting**, splitting the interval into pieces short enough that nothing grows much on any of them and matching them at the joins, which is how library solvers such as SciPy's solve_bvp work.

## 3. Derivative boundary conditions

Often one end is not held at a fixed value but has a fixed flux: an insulated end of a rod has u′ = 0, a free end of a hanging cable has zero slope. The crude treatment uses a one-sided difference, (u_{n+1} − u_n)/h = 0, which is only first-order accurate and pulls the whole solution down to first order. The better treatment adds a **ghost point** u_{n+2} beyond the boundary, imposes the condition with a central difference, (u_{n+2} − u_n)/(2h) = 0, and uses the differential equation at the boundary point itself; eliminating the ghost value keeps the method second order.

::: math
\[ u'(1) = 0: \quad \text{one-sided } u_{N} = u_{N-1}\ (O(h)); \qquad \text{ghost point } u_{N+1} = u_{N-1},\ \ \frac{2u_N - 2u_{N-1}}{h^2} = f(x_N)\ (O(h^2)) \]
In code: −u″ = (π/2)² sin(πx/2) on [0, 1] with u(0) = 0 and u′(1) = 0 (exact solution sin(πx/2)), with the one-sided and ghost-point treatments of the right end, for N = 10 to 320 intervals; maximum errors and their ratios.
:::

Predict before running: with the one-sided boundary treatment, will the error ratio per doubling be closer to 2 or to 4?

```python type
fN = lambda x: (math.pi / 2) ** 2 * np.sin(math.pi * x / 2)
exN = lambda x: np.sin(math.pi * x / 2)
rows, prev = [], {}
for N in (10, 20, 40, 80, 160, 320):
    h = 1 / N
    x = h * np.arange(1, N + 1)
    row = {"intervals N": N}
    for name in ("one-sided", "ghost point"):
        main = 2 * np.ones(N); off = -np.ones(N - 1)
        A = sparse.diags([off, main, off], [-1, 0, 1], format="lil")
        b = fN(x).copy()
        if name == "one-sided":
            A[N - 1, N - 1], A[N - 1, N - 2] = 1.0, -1.0
            b[N - 1] = 0.0
            A = A.tocsc() / h ** 2
            b[N - 1] = 0.0
        else:
            A[N - 1, N - 2] = -2.0
            A = A.tocsc() / h ** 2
        u = splinalg.spsolve(A, b)
        err = np.abs(u - exN(x)).max()
        row[f"{name} error"] = f"{err:.2e}"
        row[f"{name} ratio"] = round(prev[name] / err, 2) if name in prev else None
        prev[name] = err
    rows.append(row)
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 intervals N one-sided error  one-sided ratio ghost point error  ghost point ratio
          10        1.21e-01              NaN          2.06e-03                NaN
          20        6.12e-02             1.98          5.14e-04                4.0
          40        3.07e-02             1.99          1.29e-04                4.0
          80        1.54e-02             2.00          3.21e-05                4.0
         160        7.70e-03             2.00          8.03e-06                4.0
         320        3.85e-03             2.00          2.01e-06                4.0
```

The one-sided treatment converges at first order, its error halving with each refinement, even though every interior equation is second-order accurate: one crude boundary equation contaminates the whole solution. The ghost-point treatment restores the factor of 4 per refinement and is about 2,000 times more accurate on the finest grid. The lesson generalises: the accuracy of a finite-difference solution is the accuracy of its *least* accurate equation, so boundary conditions deserve the same care as the interior.

## 4. A nonlinear problem with two solutions

The **Bratu problem** u″ + λeᵘ = 0, u(0) = u(1) = 0, models the temperature in a reacting slab, where heat production grows exponentially with temperature. Discretised, it becomes a nonlinear system Au + λe^u = 0, solved by Newton's method with Jacobian A + λ diag(e^u), a tridiagonal matrix, so each Newton step is cheap. Remarkably, for λ below a critical value of about 3.51 there are *two* solutions, a cool one and a hot one, and above it none at all: the slab cannot reach a steady state and undergoes thermal runaway. Newton finds one solution or the other depending on the starting guess. The exact solutions are u = −2 ln[cosh((x − ½)θ/2)/cosh(θ/4)], where θ solves θ = √(2λ) cosh(θ/4).

::: math
\[ u'' + \lambda e^u = 0,\quad u(0) = u(1) = 0; \qquad F(\mathbf u) = A\mathbf u + \lambda e^{\mathbf u},\quad J = A + \lambda\,\mathrm{diag}(e^{\mathbf u}) \]
In code: for λ = 2, find both θ values with brentq and the exact maxima; run Newton on 199 interior points from guesses c·sin(πx) for c = 0 to 8, recording the iterations and which solution each converges to; then try λ = 3.6.
:::

Predict before running: for λ = 2, will a starting guess of zero converge to the cool solution or the hot one?

```python type
n = 199; h = 1 / (n + 1); x = h * np.arange(1, n + 1)
A = (-2 * np.eye(n) + np.eye(n, k=1) + np.eye(n, k=-1)) / h ** 2
def bratu_newton(lam, u0, max_iter=40):
    u = u0.copy()
    for k in range(1, max_iter + 1):
        F = A @ u + lam * np.exp(u)
        du = np.linalg.solve(A + np.diag(lam * np.exp(u)), -F)
        u += du
        if not np.all(np.isfinite(u)):
            return None, k
        if np.abs(du).max() < 1e-12:
            return u, k
    return u, max_iter
lam = 2.0
g = lambda th: th - math.sqrt(2 * lam) * math.cosh(th / 4)
thetas = [optimize.brentq(g, 0.01, 4.0), optimize.brentq(g, 4.0, 20.0)]
exact_u = lambda th: -2 * np.log(np.cosh((x - 0.5) * th / 2) / math.cosh(th / 4))
print(f"lambda = 2: theta = {thetas[0]:.6f} and {thetas[1]:.6f}; exact maxima {exact_u(thetas[0]).max():.6f} (cool) and {exact_u(thetas[1]).max():.6f} (hot)")
for c in (0, 1, 2, 3, 4, 6, 8):
    u, it = bratu_newton(lam, c * np.sin(np.pi * x))
    which = "failed" if u is None else ("cool" if u.max() < 1.5 else "hot")
    print(f"start c = {c}: {it} Newton iterations, max u = {u.max() if u is not None else float('nan'):.6f} ({which})")
u, it = bratu_newton(3.6, np.zeros(n))
res = np.abs(A @ u + 3.6 * np.exp(u)).max() if u is not None else float("nan")
print(f"lambda = 3.6: after {it} iterations, residual {res:.2e} (no solution exists beyond about 3.51)")
```

```output
lambda = 2: theta = 2.357551 and 8.507200; exact maxima 0.328952 (cool) and 2.895531 (hot)
start c = 0: 5 Newton iterations, max u = 0.328955 (cool)
start c = 1: 5 Newton iterations, max u = 0.328955 (cool)
start c = 2: 11 Newton iterations, max u = 2.895504 (hot)
start c = 3: 5 Newton iterations, max u = 2.895504 (hot)
start c = 4: 7 Newton iterations, max u = 2.895504 (hot)
start c = 6: 10 Newton iterations, max u = 2.895504 (hot)
start c = 8: 17 Newton iterations, max u = 2.895504 (hot)
lambda = 3.6: after 40 iterations, residual 4.16e-01 (no solution exists beyond about 3.51)
```

For λ = 2 the equation for θ has two roots, giving a cool solution with maximum 0.33 and a hot one with maximum 2.90. Newton from zero or a small bump converges in five iterations to the cool solution; from larger starting bumps it converges, after a few more iterations, to the hot one, and both agree with the exact maxima to about five digits, the discretisation error at this grid size. For λ = 3.6, beyond the critical value, Newton never converges: the residual stays large, because no steady state exists. The finite-difference system faithfully reproduces the multiple solutions and the fold of the continuous problem, which is why tracking how solutions change with a parameter (continuation) is a standard part of nonlinear analysis.

::: challenge Newton for the Bratu problem [medium]
Write `bratu(lam, n, u0, iters=8)` returning the vector u after `iters` Newton steps for the discretised Bratu problem Au + λe^u = 0 with n interior points (h = 1/(n + 1), A the second-difference matrix with u(0) = u(1) = 0), starting from the array u0.
```python starter
def bratu(lam, n, u0, iters=8):
    h = 1 / (n + 1)
    A = (-2 * np.eye(n) + np.eye(n, k=1) + np.eye(n, k=-1)) / h ** 2
    u = np.array(u0, float)
    for _ in range(iters):
        F = A @ u + lam * np.exp(u)
        u = u - np.linalg.solve(A, F)
    return u
```
```python solution
def bratu(lam, n, u0, iters=8):
    h = 1 / (n + 1)
    A = (-2 * np.eye(n) + np.eye(n, k=1) + np.eye(n, k=-1)) / h ** 2
    u = np.array(u0, float)
    for _ in range(iters):
        F = A @ u + lam * np.exp(u)
        u = u - np.linalg.solve(A + np.diag(lam * np.exp(u)), F)
    return u
```
```python test
_n = 99; _h = 1 / (_n + 1)
_A = (-2 * np.eye(_n) + np.eye(_n, k=1) + np.eye(_n, k=-1)) / _h ** 2
_u = bratu(3.0, _n, np.zeros(_n))
assert np.abs(_A @ _u + 3.0 * np.exp(_u)).max() < 1e-8, "Newton converges for lambda = 3 in 8 steps."
_u1 = bratu(1.0, _n, np.zeros(_n))
assert abs(_u1.max() - 0.1405) < 1e-3, "The cool solution for lambda = 1."
"SUCCESS: You solved a nonlinear boundary-value problem."
```
Hint: Newton's Jacobian includes the derivative of λe^u, which is λ diag(e^u); without it the iteration is only a slow fixed-point method.
:::

## 5. Eigenvalue problems: frequencies and energy levels

The equation −u″ = λu with u(0) = u(1) = 0 has solutions only for special values λₖ = (kπ)², with uₖ = sin(kπx): the vibration modes of a string fixed at both ends, whose frequencies are proportional to √λₖ. Discretised, it becomes the matrix eigenvalue problem Au = λu with the same tridiagonal matrix as in section 1, whose eigenvalues are known exactly: (4/h²) sin²(kπh/2). They approximate (kπ)² well for low modes but not for high ones, because a mode with k comparable to n oscillates on the scale of the grid. The same method handles the Schrödinger equation of quantum mechanics: for a particle in a harmonic well, −½u″ + ½x²u = Eu, the energy levels are exactly n + ½.

::: math
\[ -u'' = \lambda u: \ \lambda_k = (k\pi)^2,\quad \lambda_k^{(h)} = \frac{4}{h^2}\sin^2\frac{k\pi h}{2}; \qquad -\tfrac12u'' + \tfrac12x^2u = Eu: \ E_n = n + \tfrac12 \]
In code: the eigenvalues of the 99-point matrix for modes 1, 2, 5, 10, 50, 99 against (kπ)²; then the six lowest energy levels of the harmonic oscillator on [−8, 8] with 799 interior points, using a sparse eigenvalue solver.
:::

Predict before running: for mode k = 99 on a 99-point grid, will the discrete eigenvalue be close to (99π)² ≈ 96,700?

```python type
n = 99; h = 1 / (n + 1)
lam_h = np.sort(np.linalg.eigvalsh(lap1d(n, h).toarray()))
rows = [{"mode k": k, "discrete": round(lam_h[k - 1], 2), "exact (k pi)^2": round((k * math.pi) ** 2, 2),
         "formula 4/h^2 sin^2": round(4 / h ** 2 * math.sin(k * math.pi * h / 2) ** 2, 2),
         "relative error": f"{abs(lam_h[k - 1] - (k * math.pi) ** 2) / (k * math.pi) ** 2:.1e}"} for k in (1, 2, 5, 10, 50, 99)]
print(pd.DataFrame(rows).to_string(index=False))
L, m = 8.0, 799
hq = 2 * L / (m + 1)
xq = -L + hq * np.arange(1, m + 1)
H = 0.5 * lap1d(m, hq) + sparse.diags(0.5 * xq ** 2, format="csc")
E = np.sort(splinalg.eigsh(H, k=6, sigma=0.0, which="LM")[0])
print(f"harmonic oscillator energies: {np.round(E, 6)}; exact {[n_ + 0.5 for n_ in range(6)]}")
```

```output
 mode k  discrete  exact (k pi)^2  formula 4/h^2 sin^2 relative error
      1      9.87            9.87                 9.87        8.2e-05
      2     39.47           39.48                39.47        3.3e-04
      5    246.23          246.74               246.23        2.1e-03
     10    978.87          986.96               978.87        8.2e-03
     50  20000.00        24674.01             20000.00        1.9e-01
     99  39990.13        96731.99             39990.13        5.9e-01
harmonic oscillator energies: [0.499987 1.499937 2.499837 3.499687 4.499487 5.499237]; exact [0.5, 1.5, 2.5, 3.5, 4.5, 5.5]
```

The lowest string modes are accurate to about one part in 10⁴, but the error grows with the mode number: mode 50 is off by about 19%, and mode 99, which alternates in sign from one grid point to the next, has a discrete eigenvalue of about 40,000, less than half of (99π)². The formula (4/h²) sin²(kπh/2) matches the matrix eigenvalues exactly, and shows why: the sine flattens as kπh/2 approaches π/2. A grid can only represent modes that span several grid spacings per wavelength, a resolution rule that applies to every simulation of waves. For the harmonic oscillator, the six lowest discrete energies agree with n + ½ to about four decimal places, the error growing slowly with n as the wavefunctions oscillate faster: finite differences turn quantum mechanics into a sparse matrix eigenvalue problem.

## Reference: finite differences for boundary problems

- −u″ = f with Dirichlet values: tridiagonal system (−uᵢ₋₁ + 2uᵢ − uᵢ₊₁)/h² = fᵢ; second order.
- Shooting turns a BVP into root finding but fails for rapidly growing modes; finite differences or multiple shooting (solve_bvp) do not.
- Derivative (Neumann) conditions: use a ghost point to stay second order; a one-sided difference drops the whole solution to first order.
- Nonlinear BVPs: Newton with Jacobian A + diag(∂f/∂u); multiple solutions and folds (Bratu, λ* ≈ 3.51).
- Eigenproblems: discrete eigenvalues (4/h²) sin²(kπh/2); low modes accurate, high modes not; Schrödinger energies from sparse eigensolvers.

As a transfer task, compute the deflection of a beam clamped at both ends under a uniform load, EI u⁗ = q with u = u′ = 0 at both ends, using the five-point fourth-difference stencil and ghost points for the slope conditions, and compare with the exact q x²(1 − x)²/(24EI). Then compute the first three energy levels of a particle in the double-well potential V(x) = (x² − 1)² and see the tunnelling splitting between the lowest two. The next lesson looks at the matrices these methods produce and how to store and solve them efficiently: sparse matrices.
