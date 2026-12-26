# Fixed-point iteration and convergence

A great many numerical methods share one shape: make a guess, apply a rule that improves it, and repeat. Newton's method, the Jacobi and Gauss–Seidel solvers, the self-consistent field iterations of quantum chemistry, the value iteration of reinforcement learning and the power iteration behind PageRank are all **fixed-point iterations**: they repeat x ← g(x) and hope to settle at a point where x = g(x). Whether they settle, and how fast, is decided by one quantity: how strongly g shrinks distances near the answer.

Earlier lessons met fixed points one step at a time: a fixed point attracts when |g′(x*)| < 1, and cobweb diagrams show the iterates closing in. This lesson turns that observation into tools. It proves convergence before running, with the **contraction mapping theorem** and its error bounds; it designs iterations by relaxation and measures their order; it accelerates slow iterations with Aitken's and Steffensen's methods; it moves to systems, where the **spectral radius** of a matrix takes the place of |g′|; and it speeds up a nonlinear boundary problem with Anderson acceleration.

Prerequisites: [recurrences](#/notebook-lab?lesson=math-recurrences), [root finding](#/notebook-lab?lesson=math-root-finding), [eigenvalues](#/notebook-lab?lesson=math-eigenvalues) and [sparse matrices](#/notebook-lab?lesson=math-sparse-matrices). Run the demos in order: the first one imports the libraries the rest use.

## 1. The contraction mapping theorem

A function g is a **contraction** on an interval if it maps the interval into itself and shrinks every distance by at least a fixed factor L < 1: |g(x) − g(y)| ≤ L|x − y|. Banach's theorem says that a contraction has exactly one fixed point there, and that the iteration reaches it from any starting point in the interval. Its proof is also a recipe for error bounds. Each step shrinks the distance to x* by L, so after k steps the error is at most L^k times the initial one; and the distance from the current iterate to x* is at most L/(1 − L) times the last step taken. The first bound, the **a priori** one, says how many steps to plan for; the second, the **a posteriori** one, says how good the current answer is.

For a differentiable g, the smallest valid L is the maximum of |g′| on the interval. Kepler's equation for an orbit, E = M + e sin E, links the eccentric anomaly E to the mean anomaly M (which grows uniformly with time) for an orbit of eccentricity e. Its g has g′(E) = e cos E, so L = e works on the whole line: the iteration always converges for an ellipse, e < 1.

::: math
\[ |g(x) - g(y)| \le L|x - y| \;\Rightarrow\; |x_k - x^*| \le \frac{L^k}{1 - L}|x_1 - x_0|, \qquad |x_k - x^*| \le \frac{L}{1 - L}|x_k - x_{k-1}| \]
In code: solve Kepler's equation for M = 1 and several eccentricities; compare the number of steps actually needed for 10⁻¹² with the number the a priori bound (L = e) promises, and with the local rate |g′(E*)| = e|cos E*|; then check the a posteriori bound along the iterates for e = 0.9.
:::

Predict before running: for e = 0.99, the bound with L = 0.99 promises convergence within a few thousand steps. Will the real iteration need about that many?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import linalg

def kepler_iterate(M, e, tol=1e-12, maxiter=100_000):
    E, history = M, [M]
    for k in range(1, maxiter + 1):
        E_new = M + e * math.sin(E)
        history.append(E_new)
        if abs(E_new - E) < tol:
            return E_new, k, history
        E = E_new
    return E, maxiter, history

M = 1.0
rows = []
for e in (0.1, 0.5, 0.9, 0.99):
    E_star, steps, _ = kepler_iterate(M, e)
    first_step = abs(M + e * math.sin(M) - M)
    planned = math.ceil(math.log(1e-12 * (1 - e) / first_step) / math.log(e))
    rows.append({"e": e, "E*": round(E_star, 10), "steps taken": steps, "a priori bound": planned,
                 "local rate e|cos E*|": round(e * abs(math.cos(E_star)), 4)})
print(pd.DataFrame(rows).to_string(index=False))

e = 0.9
E_star, _, hist = kepler_iterate(M, e)
print("\ne = 0.9: true error against the a posteriori bound L/(1-L)|x_k - x_(k-1)|")
for k in (1, 2, 4, 8, 12):
    true_err = abs(hist[k] - E_star)
    bound = e / (1 - e) * abs(hist[k] - hist[k - 1])
    print(f"  k = {k:2d}: true error {true_err:.2e}, bound {bound:.2e}, bound holds: {true_err <= bound}")
```

```output
   e       E*  steps taken  a priori bound  local rate e|cos E*|
0.10 1.088598           10              11                0.0464
0.50 1.498701           10              40                0.0360
0.90 1.862087           21             282                0.2585
0.99 1.927636           26            3190                0.3458

e = 0.9: true error against the a posteriori bound L/(1-L)|x_k - x_(k-1)|
  k =  1: true error 1.05e-01, bound 6.82e+00, bound holds: True
  k =  2: true error 2.23e-02, bound 1.14e+00, bound holds: True
  k =  4: true error 1.53e-03, bound 6.76e-02, bound holds: True
  k =  8: true error 6.84e-06, bound 3.00e-04, bound holds: True
  k = 12: true error 3.05e-08, bound 1.34e-06, bound holds: True
```

Every iteration converged, as the theorem promised, but far faster than the bound planned for. With e = 0.99 the a priori bound asks for 3,190 steps, while 26 suffice. The reason is the column on the right. The bound uses the worst slope anywhere, L = e, but near the answer E* ≈ 1.93 the cosine is small, and the local rate e|cos E*| is only about 0.35. The guarantee comes from the global constant; the speed you observe comes from the local slope |g′(x*)|. The a posteriori bound holds at every step and is honest but pessimistic in the same way. In practice the theorem is used to prove that an iteration converges and to choose a safe stopping rule, and the local slope is used to predict the work.

::: challenge A fixed-point solver [easy]
Write `fixed_point(g, x0, tol, maxiter)` returning (x, n): iterate x ← g(x) from x0 and stop as soon as two successive iterates differ by less than tol, returning the latest iterate and the number of steps taken (or the last iterate and maxiter if it never stops).
```python starter
def fixed_point(g, x0, tol, maxiter):
    x = x0
    for k in range(maxiter):
        x = g(x)
    return x, maxiter
```
```python solution
def fixed_point(g, x0, tol, maxiter):
    x = x0
    for k in range(1, maxiter + 1):
        x_new = g(x)
        if abs(x_new - x) < tol:
            return x_new, k
        x = x_new
    return x, maxiter
```
```python test
_x, _n = fixed_point(math.cos, 1.0, 1e-12, 1000)
assert abs(_x - 0.7390851332151607) < 1e-10, "The fixed point of cos is 0.739085..."
assert 40 < _n < 100, "The cosine iteration needs about 60 to 70 steps for this tolerance, not all 1000."
_y, _m = fixed_point(lambda t: 1.0 + 0.5 * math.sin(t), 0.0, 1e-6, 1000)
assert abs(_y - 1.0 - 0.5 * math.sin(_y)) < 1e-5 and _m < 40, "Kepler's equation with M = 1, e = 0.5."
"SUCCESS: Your solver stops when the iterates settle."
```
Hint: Keep the previous iterate, compute the new one, compare them, and count the steps as you go.
:::

## 2. Designing an iteration: relaxation and order

An equation f(x) = 0 can be rewritten as x = g(x) in endless ways, and the choice decides everything. A simple family is **relaxation**: g(x) = x − ωf(x), which has the same fixed points as f's roots for any ω ≠ 0. Its slope at the root is 1 − ωf′(x*), so it converges when that has size below 1, and the error shrinks by that factor each step. The best constant choice is ω = 1/f′(x*), which makes the slope zero. Newton's method is exactly this choice, updated at every step: ω = 1/f′(x_k).

The **order** p of an iteration describes how errors shrink: e_{k+1} ≈ C e_k^p. Linear convergence (p = 1) adds a fixed number of digits per step; quadratic convergence (p = 2) doubles the digits. The order can be measured from three successive errors, since the ratio of their logarithms tends to p. When g′(x*) = 0 and g″(x*) ≠ 0, a Taylor expansion of g about x* gives e_{k+1} ≈ ½g″(x*)e_k², which is quadratic.

::: math
\[ g_\omega(x) = x - \omega f(x), \quad g_\omega'(x^*) = 1 - \omega f'(x^*), \qquad p \approx \frac{\ln(e_{k+1}/e_k)}{\ln(e_k/e_{k-1})} \]
In code: solve Wallis's equation x³ − 2x − 5 = 0 (root near 2.0946) by relaxation with five values of ω, printing the slope 1 − ωf′(x*) and the steps to 10⁻¹⁴; then estimate the order of convergence of relaxation with ω = 0.08 and of Newton from their error sequences.
:::

Predict before running: with ω = 0.15 the slope is about −0.67, smaller in size than 1. Does the iteration converge, and do the iterates approach from one side or alternate?

```python type
f = lambda x: x**3 - 2 * x - 5
df = lambda x: 3 * x**2 - 2
root = 2.0945514815423265
omega_best = 1 / df(root)
rows = []
for omega in (0.05, 0.08, omega_best, 0.12, 0.15, 0.2):
    x, steps, signs = 2.0, None, []
    for k in range(1, 201):
        x = x - omega * f(x)
        signs.append(np.sign(x - root))
        if abs(x - root) < 1e-14:
            steps = k
            break
        if abs(x) > 1e6:
            break
    rows.append({"omega": round(omega, 4), "slope 1 - omega f'(x*)": round(1 - omega * df(root), 4),
                 "steps to 1e-14": steps if steps else "no convergence",
                 "approach": "alternates" if len(set(signs[:6])) > 1 else "one side"})
print(pd.DataFrame(rows).to_string(index=False))

def errors(update, x0, n):
    xs = [x0]
    for _ in range(n):
        xs.append(update(xs[-1]))
    return [abs(x - root) for x in xs]

err_relax = errors(lambda x: x - 0.08 * f(x), 3.0, 12)
err_newton = errors(lambda x: x - f(x) / df(x), 3.0, 5)
order = lambda e, k: math.log(e[k + 1] / e[k]) / math.log(e[k] / e[k - 1])
print("\nrelaxation omega = 0.08, errors:", " ".join(f"{v:.1e}" for v in err_relax[3:10]))
print("  estimated order:", [round(order(err_relax, k), 2) for k in range(4, 9)])
print("Newton, errors:", " ".join(f"{v:.1e}" for v in err_newton[:5]))
print("  estimated order:", [round(order(err_newton, k), 2) for k in range(1, 4)])
```

```output
 omega  slope 1 - omega f'(x*) steps to 1e-14   approach
0.0500                  0.4419             37   one side
0.0800                  0.1071             14   one side
0.0896                  0.0000              4 alternates
0.1200                 -0.3394             28 alternates
0.1500                 -0.6742             76 alternates
0.2000                 -1.2323 no convergence alternates

relaxation omega = 0.08, errors: 1.7e-02 2.0e-03 2.1e-04 2.3e-05 2.4e-06 2.6e-07 2.8e-08
  estimated order: [1.03, 1.0, 1.0, 1.0, 1.0]
Newton, errors: 9.1e-01 2.7e-01 3.3e-02 5.8e-04 1.9e-07
  estimated order: [1.71, 1.92, 1.99]
```

The slope column predicts the table. For ω = 0.05 and 0.08 the slope is positive and below 1, so the iterates creep towards the root from one side; for 0.12 and 0.15 it is negative, so they alternate sides while closing in, and the larger the size of the slope the more steps are needed. At ω = 1/f′(x*) ≈ 0.0896 the slope is zero, and four steps reach full accuracy. At ω = 0.2 the slope is below −1 and the iteration runs away, even though the equation and the starting point are the same. The estimated orders confirm the theory: relaxation is linear, with order 1.0, adding a fixed number of digits per step, while Newton's order estimates climb towards 2 as it closes in, because it re-chooses the best ω at every step.

## 3. Accelerating a slow iteration

A linearly convergent sequence approaches its limit almost geometrically: e_{k+1} ≈ ρe_k. If that were exact, three successive terms would determine both ρ and the limit. **Aitken's Δ² process** solves for that limit, x_k − (Δx_k)²/Δ²x_k, and the extrapolated values converge much faster than the original sequence. **Steffensen's method** goes further and feeds the extrapolated value back into the iteration: from x, compute g(x) and g(g(x)), extrapolate, and start again from the result. Each Steffensen step costs two evaluations of g, but the method converges quadratically like Newton, without any derivative. Like Newton, that speed is only local: far from the answer the extrapolation can throw the iterate a long way off.

::: math
\[ \hat x_k = x_k - \frac{(x_{k+1} - x_k)^2}{x_{k+2} - 2x_{k+1} + x_k}, \qquad \text{Steffensen: } x \leftarrow x - \frac{(g(x) - x)^2}{g(g(x)) - 2g(x) + x} \]
In code: iterate Kepler's equation with M = 0.1 and e = 0.99; compare the errors of the plain iterates and of their Aitken extrapolations; then run Steffensen's method from the same start and count its evaluations of g against the plain iteration's.
:::

Predict before running: the plain iteration's local rate here is about 0.67. How many plain steps does it need for an error of 10⁻¹⁰, and how many evaluations does Steffensen need?

```python type
M, e = 0.1, 0.99
g = lambda E: M + e * math.sin(E)
E_star = M
for _ in range(200_000):
    E_star = g(E_star)
print(f"E* = {E_star:.12f}, local rate e cos E* = {e * math.cos(E_star):.4f}")

xs = [M]
for _ in range(60):
    xs.append(g(xs[-1]))
xs = np.array(xs)
aitken = xs[:-2] - (xs[1:-1] - xs[:-2])**2 / (xs[2:] - 2 * xs[1:-1] + xs[:-2])
plain_steps = int(np.argmax(np.abs(xs - E_star) < 1e-10))
print(f"plain iteration reaches error 1e-10 after {plain_steps} evaluations of g")
for k in (5, 10, 20, 40):
    print(f"  k = {k:2d}: plain error {abs(xs[k] - E_star):.1e}, Aitken error {abs(aitken[k] - E_star):.1e}")

x, evals = M, 0
print("Steffensen from E = 0.1:")
while abs(x - E_star) > 1e-10 and evals < 100:
    a = g(x); b = g(a); evals += 2
    denom = b - 2 * a + x
    x = b if denom == 0 else x - (a - x)**2 / denom
    print(f"  after {evals:2d} evaluations: error {abs(x - E_star):.1e}")
```

```output
E* = 0.831660423791, local rate e cos E* = 0.6669
plain iteration reaches error 1e-10 after 60 evaluations of g
  k =  5: plain error 2.8e-01, Aitken error 1.0e-01
  k = 10: plain error 5.6e-02, Aitken error 2.5e-03
  k = 20: plain error 1.1e-03, Aitken error 8.2e-07
  k = 40: plain error 3.2e-07, Aitken error 7.6e-14
Steffensen from E = 0.1:
  after  2 evaluations: error 3.9e+00
  after  4 evaluations: error 1.5e+00
  after  6 evaluations: error 6.5e-01
  after  8 evaluations: error 2.1e+00
  after 10 evaluations: error 4.0e-01
  after 12 evaluations: error 3.0e-01
  after 14 evaluations: error 3.9e-02
  after 16 evaluations: error 1.0e-03
  after 18 evaluations: error 7.5e-07
  after 20 evaluations: error 4.1e-13
```

The plain iteration needs 60 evaluations, its error shrinking by about a third each step. Aitken's extrapolation of the very same numbers is far more accurate: at k = 20 it is within 8 × 10⁻⁷ where the plain iterate is still 10⁻³ away, and at k = 40 it is accurate to 10⁻¹³, because removing the dominant geometric error leaves only the much smaller next term. Steffensen's method reaches 4 × 10⁻¹³ after 20 evaluations, but its path is instructive. From the poor starting value 0.1 the first extrapolations overshoot, with errors of 3.9, 1.5, 0.65 and 2.1, before the iterate lands near E* and the error collapses quadratically: 10⁻³, 10⁻⁶, 10⁻¹³ in the last three steps. Acceleration methods assume the sequence is already behaving geometrically; given a good start they are spectacular, and given a bad one they need a safeguard, just as Newton does.

::: challenge Steffensen's method [medium]
Write `steffensen(g, x0, tol, maxiter)` returning (x, n): repeat Steffensen steps from x0, where n counts the steps, stopping when a step changes x by less than tol. If the denominator is exactly zero, return the current x.
```python starter
def steffensen(g, x0, tol, maxiter):
    x = x0
    for k in range(1, maxiter + 1):
        x_new = g(x)
        if abs(x_new - x) < tol:
            return x_new, k
        x = x_new
    return x, maxiter
```
```python solution
def steffensen(g, x0, tol, maxiter):
    x = x0
    for k in range(1, maxiter + 1):
        a = g(x)
        b = g(a)
        denom = b - 2 * a + x
        if denom == 0:
            return x, k
        x_new = x - (a - x)**2 / denom
        if abs(x_new - x) < tol:
            return x_new, k
        x = x_new
    return x, maxiter
```
```python test
_x, _n = steffensen(math.cos, 1.0, 1e-12, 100)
assert abs(_x - 0.7390851332151607) < 1e-10, "The fixed point of cos is 0.739085..."
assert _n <= 8, "Steffensen should need only a handful of steps for cos, where plain iteration needs about 65."
_y, _m = steffensen(lambda t: math.exp(-t), 0.5, 1e-12, 100)
assert abs(_y - 0.5671432904097838) < 1e-10 and _m <= 8, "The omega constant, the fixed point of exp(-x)."
"SUCCESS: You turned a linear iteration into a quadratic one."
```
Hint: One step computes a = g(x) and b = g(a), then x − (a − x)² / (b − 2a + x).
:::

## 4. Systems: the spectral radius

For a vector iteration x ← g(x), the derivative becomes the **Jacobian matrix** J of g, and for a linear iteration x ← Bx + c the error obeys e_{k+1} = Be_k exactly. The iteration converges from every start if and only if the **spectral radius** ρ(B), the largest eigenvalue size, is below 1, and asymptotically each step multiplies the error by ρ(B). A matrix norm below 1 is enough to guarantee convergence, but it is not necessary: a matrix can have ‖B‖ > 1 and ρ(B) < 1. Then the error can grow for a while before the eigenvalues win, a **transient** that matters in practice.

The classical iterative solvers for Ax = b are linear fixed-point iterations. Split A = D + L + U into its diagonal and strict lower and upper parts. **Jacobi** solves with D only, using the old values everywhere else; **Gauss–Seidel** solves with D + L, using new values as soon as they are computed; **successive over-relaxation** (SOR) blends the Gauss–Seidel update with the old value using a factor ω between 1 and 2. For the 1D Poisson matrix with n unknowns and h = 1/(n + 1), the theory is complete: ρ_J = cos πh, ρ_GS = ρ_J², and the best SOR factor ω = 2/(1 + sin πh) gives ρ = ω − 1.

::: math
\[ \mathbf e_{k+1} = B\mathbf e_k, \quad \text{converges} \iff \rho(B) < 1, \qquad B_J = -D^{-1}(L + U), \quad B_{GS} = -(D + L)^{-1}U \]
In code: iterate a 2 × 2 non-normal matrix with norm about 4 but eigenvalues 0.5 and 0.6 and watch the error; then solve the 1D Poisson problem with 50 unknowns by Jacobi, Gauss–Seidel and optimal SOR, comparing the measured iterations with ln(10⁻⁸)/ln ρ.
:::

Predict before running: Gauss–Seidel's spectral radius is the square of Jacobi's. How should their iteration counts compare?

```python type
B = np.array([[0.5, 4.0], [0.0, 0.6]])
print(f"2 x 2 example: norm {np.linalg.norm(B, 2):.2f}, spectral radius {max(abs(np.linalg.eigvals(B))):.2f}")
v = np.array([1.0, 1.0])
sizes = []
for k in range(1, 41):
    v = B @ v
    sizes.append(np.linalg.norm(v))
print("  error size at k = 1, 3, 6, 11, 21, 40:", " ".join(f"{sizes[k - 1]:.2g}" for k in (1, 3, 6, 11, 21, 40)))

n = 50
h = 1 / (n + 1)
A = 2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)
b = np.ones(n) * h**2
x_exact = np.linalg.solve(A, b)
D = np.diag(np.diag(A)); Lo = np.tril(A, -1); Up = np.triu(A, 1)
omega = 2 / (1 + math.sin(math.pi * h))
methods = {
    "Jacobi": (D, -(Lo + Up), b),
    "Gauss-Seidel": (D + Lo, -Up, b),
    f"SOR omega={omega:.3f}": (D + omega * Lo, -(omega * Up + (omega - 1) * D), omega * b),
}
rows = []
for name, (P, N, c) in methods.items():
    rho = max(abs(np.linalg.eigvals(np.linalg.solve(P, N))))
    x = np.zeros(n)
    for k in range(1, 100_000):
        x = linalg.solve_triangular(P, N @ x + c, lower=True)
        if np.linalg.norm(x - x_exact) < 1e-8 * np.linalg.norm(x_exact):
            break
    rows.append({"method": name, "spectral radius": round(rho, 5), "predicted ln(1e-8)/ln(rho)": round(math.log(1e-8) / math.log(rho)),
                 "iterations measured": k})
print(pd.DataFrame(rows).to_string(index=False))
print(f"theory: cos(pi h) = {math.cos(math.pi * h):.5f}, cos^2 = {math.cos(math.pi * h)**2:.5f}, omega - 1 = {omega - 1:.5f}")
```

```output
2 x 2 example: norm 4.07, spectral radius 0.60
  error size at k = 1, 3, 6, 11, 21, 40: 4.5 3.8 1.3 0.13 0.00086 5.3e-08
         method  spectral radius  predicted ln(1e-8)/ln(rho)  iterations measured
         Jacobi          0.99810                        9703                 9703
   Gauss-Seidel          0.99621                        4851                 4852
SOR omega=1.884          0.88402                         149                  179
theory: cos(pi h) = 0.99810, cos^2 = 0.99621, omega - 1 = 0.88402
```

The 2 × 2 example shows why the norm and the spectral radius tell different stories. Its eigenvalues are 0.5 and 0.6, so the iteration must converge, but its norm is about 4, and the error first grows to about 4.5 times its starting size before decaying; by step 40 it is down to 5 × 10⁻⁸. Only the eigenvalues decide the limit, but a large norm warns of a large transient.

The Poisson solvers match the theory to five digits: ρ_J = cos πh = 0.99810, ρ_GS = 0.99621, its square, and SOR's ρ = ω − 1 = 0.88402. The measured iteration counts follow ln(10⁻⁸)/ln ρ closely: 9,703 for Jacobi, exactly as predicted, and 4,852 for Gauss–Seidel, half as many, since squaring ρ halves its logarithm. Optimal SOR needs 179 iterations, 27 times fewer than Gauss–Seidel, though more than the 149 predicted. At the optimal ω two eigenvalues of the SOR matrix merge, and the matrix can no longer be diagonalised, so the error decays like kρ^k rather than ρ^k; the extra factor k costs a few dozen iterations. The spectral radius gives the asymptotic rate, but not always the whole count. Halving h would double SOR's count but quadruple Jacobi's, which is why these methods survive today mainly as smoothers inside multigrid, and why the conjugate gradients of the previous lesson replaced them as solvers.

## 5. Picard iteration and Anderson acceleration

Many nonlinear problems have a natural fixed-point form: freeze the nonlinear part at the current guess, solve the linear problem that remains, and repeat. This **Picard iteration** is simple and needs no Jacobian, but it converges only linearly, at the rate given by the spectral radius of its own Jacobian at the solution. **Anderson acceleration** improves it without derivatives. It keeps the last m iterates and their residuals g(x) − x, finds the combination of them whose residual is smallest by least squares, and steps from that combination. For a linear problem it is closely related to a Krylov method such as GMRES; for a nonlinear one it often turns a slow Picard iteration into a fast one for the price of a small least-squares solve per step.

The test problem is the Bratu equation −u″ = λe^u on (0, 1) with u = 0 at both ends, solved by Newton in the finite-differences lesson. Picard freezes e^u: u_{k+1} = λA⁻¹e^{u_k}, where A is the second-difference matrix. Its Jacobian at the solution is λA⁻¹diag(e^u), whose spectral radius rises to 1 as λ approaches the fold at λ ≈ 3.51, beyond which no solution exists.

::: math
\[ \mathbf u_{k+1} = G(\mathbf u_k) = \lambda A^{-1} e^{\mathbf u_k}, \qquad \rho\big(G'(\mathbf u^*)\big) = \rho\big(\lambda A^{-1}\operatorname{diag}(e^{\mathbf u^*})\big) \]
In code: solve the Bratu problem with 99 interior points for λ = 1, 3 and 3.4 by Picard iteration and by Anderson acceleration with memory m = 5; print the iterations needed for a step below 10⁻¹⁰ and the spectral radius that predicts Picard's rate.
:::

Predict before running: as λ moves towards the fold, what happens to Picard's iteration count, and to Anderson's?

```python type
N = 99
h = 1 / (N + 1)
A = (2 * np.eye(N) - np.eye(N, k=1) - np.eye(N, k=-1)) / h**2

def picard(G, u0, tol=1e-10, maxiter=5000):
    u = u0
    for k in range(1, maxiter + 1):
        u_new = G(u)
        if np.max(np.abs(u_new - u)) < tol:
            return u_new, k
        u = u_new
    return u, maxiter

def anderson(G, u0, m=5, tol=1e-10, maxiter=500):
    u, Gs, Fs = u0, [], []
    for k in range(1, maxiter + 1):
        gu = G(u)
        res = gu - u
        if np.max(np.abs(res)) < tol:
            return gu, k
        Gs.append(gu); Fs.append(res)
        if len(Fs) > m + 1:
            Gs.pop(0); Fs.pop(0)
        if len(Fs) > 1:
            dF = np.diff(np.array(Fs), axis=0).T
            dG = np.diff(np.array(Gs), axis=0).T
            gamma = np.linalg.lstsq(dF, res, rcond=None)[0]
            u = gu - dG @ gamma
        else:
            u = gu
    return u, maxiter

rows = []
for lam in (1.0, 3.0, 3.4):
    G = lambda u, lam=lam: np.linalg.solve(A, lam * np.exp(u))
    u_p, k_p = picard(G, np.zeros(N))
    u_a, k_a = anderson(G, np.zeros(N))
    rho = max(abs(np.linalg.eigvals(lam * np.linalg.solve(A, np.diag(np.exp(u_p))))))
    rows.append({"lambda": lam, "max u": round(u_p.max(), 6), "Picard rate rho": round(rho, 4),
                 "Picard iterations": k_p, "Anderson iterations": k_a,
                 "difference": f"{np.max(np.abs(u_p - u_a)):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
x_grid = np.linspace(h, 1 - h, N)
for lam in (1.0, 3.0, 3.4):
    G = lambda u, lam=lam: np.linalg.solve(A, lam * np.exp(u))
    plt.plot(x_grid, anderson(G, np.zeros(N))[0], label=f"lambda = {lam}")
plt.xlabel("x"); plt.ylabel("u(x)"); plt.title("Bratu solutions found by Anderson-accelerated Picard"); plt.legend()
plt.show()
```

```output
 lambda    max u  Picard rate rho  Picard iterations  Anderson iterations difference
    1.0 0.140541           0.1145                 11                    6    6.9e-12
    3.0 0.640194           0.5304                 35                    9    9.2e-11
    3.4 0.909313           0.7598                 76                    9    1.5e-13
```

Picard's iteration count follows its spectral radius. At λ = 1 the rate is small and 11 iterations suffice; at λ = 3 it is 35, and at λ = 3.4, close to the fold, it is 76, because the rate is approaching 1 and each iteration removes less of the error. Anderson acceleration needs 6, 9 and 9 iterations and lands on the same solution, so near the fold it is eight times faster, at the cost of a least-squares problem with at most five columns per step. Picard also finds only the lower of the two Bratu solutions: at the upper one its spectral radius is above 1, so that solution repels the iteration, which is why the finite-differences lesson used Newton to reach it. The same pattern appears at much larger scale. Self-consistent field iterations in electronic structure codes are Picard iterations, and Anderson's mixing, under the name DIIS or Pulay mixing, is what makes them converge.

## Reference: fixed-point iteration

- Contraction with constant L < 1: unique fixed point; error after k steps ≤ L^k/(1 − L)·|x₁ − x₀|; a posteriori ≤ L/(1 − L)·|x_k − x_{k−1}|.
- The local rate is |g′(x*)|; the global L can be far more pessimistic.
- Relaxation g = x − ωf: slope 1 − ωf′(x*); Newton is ω = 1/f′(x_k), which gives quadratic convergence.
- Order p ≈ ln(e_{k+1}/e_k)/ln(e_k/e_{k−1}).
- Aitken Δ² extrapolates a linear sequence; Steffensen is quadratic with no derivative but needs a good start.
- Linear systems: converges iff ρ(B) < 1; the norm bounds transient growth. 1D Poisson: ρ_J = cos πh, ρ_GS = ρ_J², optimal SOR ρ = ω − 1.
- Picard iteration converges at ρ(G′(x*)); Anderson acceleration (DIIS) combines recent iterates by least squares.

As a transfer task, solve the Colebrook equation for the friction factor of turbulent pipe flow, 1/√f = −2 log₁₀(ε/(3.7D) + 2.51/(Re√f)), as a fixed-point iteration in x = 1/√f for Re = 10⁵ and ε/D = 10⁻⁴; compute the local rate |g′(x*)| and explain why it converges in a handful of steps. Then write PageRank's power iteration as a fixed-point iteration, relate its rate to the damping factor, and try Aitken extrapolation on it. The next lesson begins the study of signals with periodic signals.
