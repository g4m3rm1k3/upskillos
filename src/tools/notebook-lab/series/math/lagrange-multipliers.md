# Constrained optimisation and Lagrange multipliers

Real optimisation problems come with constraints. A design must use a fixed amount of material; a budget must be spent exactly; a portfolio's weights must sum to one; a probability distribution must have total probability one and a given mean. The best point is no longer where the gradient vanishes, because the constraint may stop us from going further downhill. **Lagrange multipliers** turn a constrained problem into equations that can be solved, and the multipliers themselves turn out to carry a precise meaning: how much the optimal value would improve if the constraint were relaxed a little.

The central picture is geometric. Moving along the constraint surface g(x) = c, the value of f stops improving exactly where the contour of f through the point is tangent to the constraint, which means their gradients are parallel: ∇f = λ∇g. That single condition, together with the constraint, determines the candidates. This lesson verifies the picture, solves the Lagrange equations numerically, measures the multiplier as a sensitivity, extends the method to inequality constraints with the **Karush–Kuhn–Tucker (KKT)** conditions, and turns constraints into penalties that unconstrained methods can handle.

Prerequisites: [convex functions and convex sets](#/notebook-lab?lesson=math-convexity), [directional derivatives and tangent planes](#/notebook-lab?lesson=math-directional-derivatives) and [Newton's method for optimisation](#/notebook-lab?lesson=math-newton-optimisation). Run the demos in order: the first one imports the libraries the rest use.

## 1. Parallel gradients at the optimum

Suppose we maximise f(x, y) subject to g(x, y) = c. At a point on the constraint curve, the directions we may move in are along the curve, perpendicular to ∇g. If ∇f had any component along the curve, moving in that direction would increase f, so at a constrained maximum or minimum ∇f has no component along the curve: it is perpendicular to the curve too, and therefore parallel to ∇g. The scalar λ with ∇f = λ∇g is the **Lagrange multiplier**. Equivalently, the contour of f through the optimum just touches the constraint curve without crossing it.

::: math
\[ \max f(x, y) \ \text{subject to}\ g(x, y) = c \implies \nabla f = \lambda\,\nabla g,\quad g = c \]
In code: maximise f(x, y) = x + 2y on the ellipse x²/4 + y² = 1, parameterised as (2 cos t, sin t); scan t to find the maximum, then check that ∇f and ∇g are parallel there, compute λ, and plot the ellipse with contours of f.
:::

Predict before running: at the maximum, will the line x + 2y = constant cross the ellipse or just touch it?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

f = lambda x, y: x + 2 * y
grad_f = lambda x, y: np.array([1.0, 2.0])
grad_g = lambda x, y: np.array([x / 2, 2 * y])
t = np.linspace(0, 2 * np.pi, 200001)
xs, ys = 2 * np.cos(t), np.sin(t)
i = np.argmax(f(xs, ys))
xm, ym = xs[i], ys[i]
gf, gg = grad_f(xm, ym), grad_g(xm, ym)
cross = gf[0] * gg[1] - gf[1] * gg[0]
print(f"constrained maximum at ({xm:.5f}, {ym:.5f}), f = {f(xm, ym):.5f}")
print(f"grad f = {gf}, grad g = {gg.round(5)}; 2-D cross product {cross:.2e} (zero means parallel); lambda = {gf[0] / gg[0]:.5f}")
print(f"exact: maximum sqrt(8) = {math.sqrt(8):.5f} at (sqrt2, 1/sqrt2) = ({math.sqrt(2):.5f}, {1 / math.sqrt(2):.5f})")
X, Y = np.meshgrid(np.linspace(-2.5, 2.5, 200), np.linspace(-1.5, 1.5, 200))
fig, ax = plt.subplots(figsize=(6, 4))
ax.contour(X, Y, f(X, Y), levels=np.linspace(-4, 4, 17), cmap="viridis")
ax.plot(xs, ys, "k")
ax.plot(xm, ym, "r*", ms=12)
ax.quiver([xm, xm], [ym, ym], [gf[0] / 4, gg[0]], [gf[1] / 4, gg[1]], angles="xy", scale_units="xy", scale=1, color=["C0", "C3"])
ax.set_aspect("equal")
plt.show()
```

```output
constrained maximum at (1.41421, 0.70711), f = 2.82843
grad f = [1. 2.], grad g = [0.70711 1.41421]; 2-D cross product -4.44e-16 (zero means parallel); lambda = 1.41421
exact: maximum sqrt(8) = 2.82843 at (sqrt2, 1/sqrt2) = (1.41421, 0.70711)
```

The scan finds the maximum at (1.414, 0.707) = (√2, 1/√2) with f = 2.828 = √8, matching the exact answer. There the two gradients are parallel, with a cross product of zero to rounding, and ∇f = λ∇g with λ = √2. In the plot, the contour line of f through the maximum just touches the ellipse: any higher contour misses the ellipse entirely and any lower one crosses it at two points where f could still be increased by moving along the ellipse. The same tangency marks the minimum, on the opposite side, with λ = −√2.

## 2. Solving the Lagrange equations

The conditions ∇f = λ∇g and g = c form a system of n + 1 equations in the n unknowns x and the unknown λ. They are the conditions for a stationary point of the **Lagrangian** ℒ(x, λ) = f(x) − λ(g(x) − c): setting its derivatives with respect to x and λ to zero gives back exactly the Lagrange conditions. The system is usually nonlinear and has several solutions, including maxima, minima and sometimes saddles of f along the constraint, so each solution must be checked.

The demo finds the points on the ellipse x²/9 + y²/4 = 1 nearest to and farthest from the point (1, 3), by solving the Lagrange system with scipy's root finder from many starts.

::: math
\[ \mathcal L(x, y, \lambda) = (x - 1)^2 + (y - 3)^2 - \lambda\Big(\frac{x^2}{9} + \frac{y^2}{4} - 1\Big); \qquad \nabla_{x,y,\lambda}\mathcal L = 0 \]
In code: solve the three equations ∂ℒ/∂x = ∂ℒ/∂y = ∂ℒ/∂λ = 0 with scipy.optimize.root from 50 random starts; collect the distinct solutions; report each one's distance to (1, 3) and its multiplier; check against a dense scan of the ellipse.
:::

Predict before running: how many distinct solutions of the Lagrange equations will there be?

```python type
P = np.array([1.0, 3.0])
def lagrange_eqs(v):
    x, y, lam = v
    return [2 * (x - P[0]) - lam * 2 * x / 9, 2 * (y - P[1]) - lam * 2 * y / 4, x ** 2 / 9 + y ** 2 / 4 - 1]
rng = np.random.default_rng(208)
sols = []
for _ in range(50):
    r = optimize.root(lagrange_eqs, [rng.uniform(-3, 3), rng.uniform(-2, 2), rng.uniform(-10, 10)])
    if r.success and np.max(np.abs(lagrange_eqs(r.x))) < 1e-10 and all(np.linalg.norm(r.x[:2] - s[:2]) > 1e-6 for s in sols):
        sols.append(r.x)
for s in sorted(sols, key=lambda v: np.hypot(v[0] - P[0], v[1] - P[1])):
    print(f"point ({s[0]:+.5f}, {s[1]:+.5f}), distance {math.hypot(s[0] - P[0], s[1] - P[1]):.5f}, lambda {s[2]:+.4f}")
tt = np.linspace(0, 2 * np.pi, 400001)
dist = np.hypot(3 * np.cos(tt) - P[0], 2 * np.sin(tt) - P[1])
print(f"dense scan: nearest distance {dist.min():.5f}, farthest {dist.max():.5f}")
```

```output
point (+0.80168, +1.92727), distance 1.09091, lambda -2.2264
point (-2.23971, -1.33062), distance 5.40832, lambda +13.0184
dense scan: nearest distance 1.09091, farthest 5.40832
```

The Lagrange system has two solutions here, and they are exactly the nearest and farthest points of the ellipse, agreeing with the dense scan. The nearest point has a negative multiplier and the farthest a positive one. The point (1, 3) lies outside the ellipse, so enlarging the ellipse (raising c) brings its nearest point closer, decreasing the squared distance, and pushes its farthest point further away, increasing it; the sign of λ records that direction, which section 3 makes precise. For points closer to the ellipse's centre, the same system can have four solutions, the extra two being local extremes of the distance along the curve; the Lagrange conditions find every candidate, and comparing their values picks the answer.

::: challenge Quadratic objective, linear constraint [medium]
For minimising ½xᵀQx − bᵀx subject to aᵀx = c, the Lagrange conditions are linear: Qx − b = λa and aᵀx = c. Write `lagrange_qp(Q, b, a, c)` that solves this (n + 1) × (n + 1) linear system and returns the tuple `(x, lam)`.
```python starter
def lagrange_qp(Q, b, a, c):
    x = np.linalg.solve(np.asarray(Q, float), np.asarray(b, float))
    return (x, 0.0)
```
```python solution
def lagrange_qp(Q, b, a, c):
    Q, b, a = np.asarray(Q, float), np.asarray(b, float), np.asarray(a, float)
    n = len(b)
    K = np.zeros((n + 1, n + 1))
    K[:n, :n] = Q
    K[:n, n] = -a
    K[n, :n] = a
    rhs = np.concatenate([b, [c]])
    sol = np.linalg.solve(K, rhs)
    return (sol[:n], float(sol[n]))
```
```python test
_x, _l = lagrange_qp(np.eye(2) * 2, [0.0, 0.0], [1.0, 1.0], 2.0)
assert np.allclose(_x, [1.0, 1.0]) and abs(_l - 2.0) < 1e-12, "Minimise x^2 + y^2 with x + y = 2."
_Q = np.array([[4.0, 1.0, 0.0], [1.0, 3.0, 0.5], [0.0, 0.5, 2.0]]); _b = np.array([1.0, -2.0, 0.5]); _a = np.array([1.0, 2.0, -1.0])
_x2, _l2 = lagrange_qp(_Q, _b, _a, 1.5)
assert abs(_a @ _x2 - 1.5) < 1e-12 and np.allclose(_Q @ _x2 - _b, _l2 * _a), "Both Lagrange conditions hold."
"SUCCESS: You solved an equality-constrained quadratic programme."
```
Hint: Build the block matrix [[Q, −a], [aᵀ, 0]] and the right-hand side (b, c), then solve.
:::

## 3. The multiplier as a shadow price

The multiplier is more than a by-product. If the constraint level c changes slightly, the optimal value f* changes at the rate λ: df*/dc = λ. In economics, maximising utility subject to a budget, λ is the extra utility per extra unit of money, the **marginal utility of income**; in engineering it is the **shadow price** of a resource, telling how much one more unit of material or energy would be worth. A constraint with λ = 0 is not costing anything at the optimum.

The demo maximises a Cobb–Douglas utility U = x^0.3 y^0.5 z^0.2 subject to a budget 2x + 5y + 4z = B, compares λ with the change in optimal utility when the budget rises slightly, and checks the classic result that a fraction 0.3, 0.5, 0.2 of the budget goes to each good.

::: math
\[ \frac{d f^*}{dc} = \lambda \quad \text{(envelope theorem)}; \qquad \text{Cobb–Douglas: } p_i x_i^* = \frac{\alpha_i}{\sum_j \alpha_j}\,B \]
In code: maximise log U (same maximiser, easier) with scipy's SLSQP for B = 100; recover λ for U itself from ∇U = λ∇g at the solution; compare with (U*(100.01) − U*(99.99))/0.02; print the spending shares.
:::

Predict before running: what fraction of the budget will be spent on good y?

```python type
alpha = np.array([0.3, 0.5, 0.2]); price = np.array([2.0, 5.0, 4.0])
U = lambda q: np.prod(q ** alpha)
def best_bundle(B):
    cons = {"type": "eq", "fun": lambda q: price @ q - B, "jac": lambda q: price}
    r = optimize.minimize(lambda q: -np.sum(alpha * np.log(q)), np.full(3, B / 20), jac=lambda q: -alpha / q,
                          constraints=[cons], bounds=[(1e-9, None)] * 3, method="SLSQP", options={"ftol": 1e-14, "maxiter": 500})
    return r.x
q = best_bundle(100.0)
gradU = alpha * U(q) / q
lam = gradU / price
print(f"optimal bundle {q.round(4)}; spending shares {(price * q / 100).round(4)}; utility {U(q):.6f}")
print(f"lambda from grad U = lambda * prices: {lam.round(6)} (the same for every good)")
dU = (U(best_bundle(100.01)) - U(best_bundle(99.99))) / 0.02
print(f"change in optimal utility per unit of budget: {dU:.6f}")
```

```output
optimal bundle [15. 10.  5.]; spending shares [0.3 0.5 0.2]; utility 9.831536
lambda from grad U = lambda * prices: [0.098315 0.098315 0.098315] (the same for every good)
change in optimal utility per unit of budget: 0.098315
```

The optimal bundle spends exactly 30%, 50% and 20% of the budget on the three goods, the exponents of the utility function, whatever the prices. At the optimum, each good's marginal utility divided by its price is the same number λ: the last unit of money brings the same utility whichever good it is spent on, otherwise shifting money between goods would help. And λ agrees with the measured rate at which the optimal utility grows with the budget, to the accuracy of the difference quotient. The multiplier answers "what is one more unit of the constrained resource worth?" without re-solving the problem.

## 4. Inequality constraints and the KKT conditions

Many constraints are inequalities: at most this much material, at least this much strength. At the optimum, each inequality is either **active** (holding with equality, pressing against the optimum) or **inactive** (slack, irrelevant locally). The **Karush–Kuhn–Tucker** conditions generalise Lagrange's: for minimising f subject to hᵢ(x) ≤ 0, there are multipliers μᵢ ≥ 0 with ∇f + Σ μᵢ∇hᵢ = 0, and **complementary slackness** μᵢ hᵢ(x) = 0: a multiplier can be positive only for an active constraint. The sign condition says that each active constraint pushes back against the downhill direction, never pulls. For convex problems, the KKT conditions are sufficient as well as necessary.

::: math
\[ \min f(x)\ \text{s.t.}\ h_i(x) \le 0: \quad \nabla f + \sum_i\mu_i\nabla h_i = 0, \quad \mu_i \ge 0, \quad h_i(x) \le 0, \quad \mu_i\,h_i(x) = 0 \]
In code: minimise (x − 2)² + (y − 1)² subject to x + y ≤ 2, x ≥ 0, y ≥ 0, and x ≤ 1.2; solve with SLSQP; determine which constraints are active; recover the multipliers by least squares from the stationarity condition using only the active constraints; check signs and complementary slackness; then move the target point inside the feasible region and repeat.
:::

Predict before running: for the target (2, 1), which constraints will be active at the solution?

```python type
H_cons = [
    ("x + y <= 2", lambda v: v[0] + v[1] - 2, np.array([1.0, 1.0])),
    ("x >= 0", lambda v: -v[0], np.array([-1.0, 0.0])),
    ("y >= 0", lambda v: -v[1], np.array([0.0, -1.0])),
    ("x <= 1.2", lambda v: v[0] - 1.2, np.array([1.0, 0.0])),
]
def solve_kkt(target):
    fo = lambda v: (v[0] - target[0]) ** 2 + (v[1] - target[1]) ** 2
    go = lambda v: 2 * (v - target)
    cons = [{"type": "ineq", "fun": (lambda v, h=h: -h(v))} for _, h, _ in H_cons]
    r = optimize.minimize(fo, [0.5, 0.5], jac=go, constraints=cons, method="SLSQP", options={"ftol": 1e-14})
    xv = r.x
    active = [k for k, (_, h, _) in enumerate(H_cons) if abs(h(xv)) < 1e-7]
    mu = np.zeros(len(H_cons))
    if active:
        A = np.column_stack([H_cons[k][2] for k in active])
        mu_act = np.linalg.lstsq(A, -go(xv), rcond=None)[0]
        mu[active] = mu_act
    print(f"target {target}: solution ({xv[0]:.5f}, {xv[1]:.5f}), objective {fo(xv):.5f}")
    for k, (name, h, _) in enumerate(H_cons):
        print(f"   {name:10s}: h = {h(xv):+.5f}, mu = {mu[k]:.5f}, mu*h = {mu[k] * h(xv):+.1e}, {'active' if k in active else 'inactive'}")
    resid = go(xv) + sum(mu[k] * H_cons[k][2] for k in range(len(H_cons)))
    print(f"   stationarity residual |grad f + sum mu grad h| = {np.linalg.norm(resid):.1e}")
solve_kkt(np.array([2.0, 1.0]))
solve_kkt(np.array([0.5, 0.6]))
```

```output
target [2. 1.]: solution (1.20000, 0.80000), objective 0.68000
   x + y <= 2: h = -0.00000, mu = 0.40000, mu*h = -8.9e-17, active
   x >= 0    : h = -1.20000, mu = 0.00000, mu*h = -0.0e+00, inactive
   y >= 0    : h = -0.80000, mu = 0.00000, mu*h = -0.0e+00, inactive
   x <= 1.2  : h = +0.00000, mu = 1.20000, mu*h = +0.0e+00, active
   stationarity residual |grad f + sum mu grad h| = 2.3e-16
target [0.5 0.6]: solution (0.50000, 0.60000), objective 0.00000
   x + y <= 2: h = -0.90000, mu = 0.00000, mu*h = -0.0e+00, inactive
   x >= 0    : h = -0.50000, mu = 0.00000, mu*h = -0.0e+00, inactive
   y >= 0    : h = -0.60000, mu = 0.00000, mu*h = -0.0e+00, inactive
   x <= 1.2  : h = -0.70000, mu = 0.00000, mu*h = -0.0e+00, inactive
   stationarity residual |grad f + sum mu grad h| = 0.0e+00
```

For the target (2, 1), which lies outside the feasible region, the solution sits at the corner where x + y = 2 and x = 1.2 meet: both constraints are active with positive multipliers, the other two are slack with multipliers zero, and every product μᵢhᵢ is zero, as complementary slackness requires. The gradient of the objective is balanced exactly by a non-negative combination of the active constraints' gradients. For the target (0.5, 0.6), inside the feasible region, no constraint is active, all multipliers are zero, and the solution is the target itself: the KKT conditions reduce to ∇f = 0. The multipliers are again shadow prices: relaxing x ≤ 1.2 to x ≤ 1.3 would reduce the objective at the rate given by its multiplier.

::: challenge Check the KKT conditions [medium]
Write `kkt_ok(grad_f, h_values, h_grads, mu, tol=1e-6)` returning True if all four KKT conditions hold within `tol`: stationarity |∇f + Σ μᵢ∇hᵢ| ≤ tol, primal feasibility hᵢ ≤ tol, dual feasibility μᵢ ≥ −tol, and complementary slackness |μᵢhᵢ| ≤ tol. Inputs: `grad_f` a vector, `h_values` a vector, `h_grads` a list of vectors, `mu` a vector.
```python starter
def kkt_ok(grad_f, h_values, h_grads, mu, tol=1e-6):
    return bool(np.all(np.asarray(h_values) <= tol))
```
```python solution
def kkt_ok(grad_f, h_values, h_grads, mu, tol=1e-6):
    gf = np.asarray(grad_f, float); hv = np.asarray(h_values, float); mu = np.asarray(mu, float)
    stat = gf + sum(m * np.asarray(g, float) for m, g in zip(mu, h_grads))
    return bool(np.linalg.norm(stat) <= tol and np.all(hv <= tol) and np.all(mu >= -tol) and np.all(np.abs(mu * hv) <= tol))
```
```python test
_g = [np.array([1.0, 1.0]), np.array([-1.0, 0.0])]
assert kkt_ok([-2.0, -2.0], [0.0, -1.0], _g, [2.0, 0.0]), "Active first constraint, slack second."
assert not kkt_ok([-2.0, -2.0], [0.0, -1.0], _g, [2.0, 0.5]), "A positive multiplier on a slack constraint breaks complementary slackness."
assert not kkt_ok([2.0, 2.0], [0.0, -1.0], _g, [-2.0, 0.0]), "A negative multiplier is not allowed."
assert not kkt_ok([0.0, 0.0], [0.3, -1.0], _g, [0.0, 0.0]), "An infeasible point fails."
"SUCCESS: You checked the KKT conditions."
```
Hint: Compute the stationarity vector as ∇f plus the multiplier-weighted sum of constraint gradients, then test all four conditions.
:::

## 5. Penalties and the augmented Lagrangian

Constraints can also be handled by changing the objective. The **quadratic penalty** method minimises f(x) + (ρ/2)(g(x) − c)² without constraints, for increasing ρ: violations are charged a growing price. Its solutions approach the constrained optimum, but only as ρ → ∞, and large ρ makes the problem badly conditioned. The **augmented Lagrangian** method adds a multiplier estimate: it minimises f − λ(g − c) + (ρ/2)(g − c)², then updates λ ← λ − ρ(g − c). It converges with a moderate fixed ρ, and its λ converges to the true Lagrange multiplier. It is the basis of many large-scale constrained solvers.

::: math
\[ \text{penalty: } \min_x f(x) + \frac\rho2\big(g(x) - c\big)^2; \qquad \text{augmented Lagrangian: } \min_x f(x) - \lambda\big(g(x) - c\big) + \frac\rho2\big(g(x) - c\big)^2,\ \ \lambda \leftarrow \lambda - \rho\big(g(x) - c\big) \]
In code: minimise f = −(x + 2y) on the ellipse x²/4 + y² = 1 from section 1 (the maximum of x + 2y, written as a minimisation); quadratic penalty with ρ = 1, 10, 100, 1,000, 10,000, reporting the constraint violation and the Hessian condition number; augmented Lagrangian with ρ = 10 for 8 iterations, reporting violation and λ.
:::

Predict before running: how large must ρ be for the pure penalty method's constraint violation to fall below 10⁻⁴?

```python type
fo = lambda v: -(v[0] + 2 * v[1])
gcon = lambda v: v[0] ** 2 / 4 + v[1] ** 2 - 1
def hess_cond(fun, x, h=1e-4):
    H = np.zeros((2, 2))
    for i in range(2):
        for j in range(2):
            ei = np.zeros(2); ei[i] = h; ej = np.zeros(2); ej[j] = h
            H[i, j] = (fun(x + ei + ej) - fun(x + ei - ej) - fun(x - ei + ej) + fun(x - ei - ej)) / (4 * h * h)
    lam_h = np.linalg.eigvalsh(H)
    return lam_h[-1] / lam_h[0]
x = np.array([0.5, 0.5])
for rho in (1, 10, 100, 1000, 10000):
    pen = lambda v, rho=rho: fo(v) + rho / 2 * gcon(v) ** 2
    x = optimize.minimize(pen, x, method="BFGS", options={"gtol": 1e-12}).x
    print(f"penalty rho = {rho:6d}: x = ({x[0]:.5f}, {x[1]:.5f}), violation {gcon(x):+.2e}, Hessian condition number {hess_cond(pen, x):.1e}")
lam_al, rho_al, x = 0.0, 10.0, np.array([0.5, 0.5])
for k in range(1, 9):
    al = lambda v: fo(v) - lam_al * gcon(v) + rho_al / 2 * gcon(v) ** 2
    x = optimize.minimize(al, x, method="BFGS", options={"gtol": 1e-12}).x
    lam_al = lam_al - rho_al * gcon(x)
    print(f"augmented Lagrangian iteration {k}: x = ({x[0]:.6f}, {x[1]:.6f}), violation {gcon(x):+.2e}, lambda {lam_al:+.6f}")
print(f"exact: x = sqrt2 = {math.sqrt(2):.6f}, y = 1/sqrt2 = {1 / math.sqrt(2):.6f}; multiplier for min -(x+2y) is -sqrt(2) = {-math.sqrt(2):.6f}")
```

```output
penalty rho =      1: x = (2.00000, 1.00000), violation +1.00e+00, Hessian condition number 9.1e+00
penalty rho =     10: x = (1.50524, 0.75262), violation +1.33e-01, Hessian condition number 2.9e+01
penalty rho =    100: x = (1.42411, 0.71205), violation +1.40e-02, Hessian condition number 2.3e+02
penalty rho =   1000: x = (1.41522, 0.70760), violation +1.41e-03, Hessian condition number 2.2e+03
penalty rho =  10000: x = (1.41434, 0.70714), violation +1.41e-04, Hessian condition number 2.2e+04
augmented Lagrangian iteration 1: x = (1.505237, 0.752619), violation +1.33e-01, lambda -1.328694
augmented Lagrangian iteration 2: x = (1.419852, 0.709926), violation +7.99e-03, lambda -1.408597
augmented Lagrangian iteration 3: x = (1.414584, 0.707292), violation +5.25e-04, lambda -1.413843
augmented Lagrangian iteration 4: x = (1.414238, 0.707119), violation +3.46e-05, lambda -1.414189
augmented Lagrangian iteration 5: x = (1.414215, 0.707108), violation +2.29e-06, lambda -1.414212
augmented Lagrangian iteration 6: x = (1.414214, 0.707107), violation +1.52e-07, lambda -1.414213
augmented Lagrangian iteration 7: x = (1.414214, 0.707107), violation +1.09e-08, lambda -1.414213
augmented Lagrangian iteration 8: x = (1.414214, 0.707107), violation +1.08e-08, lambda -1.414214
exact: x = sqrt2 = 1.414214, y = 1/sqrt2 = 0.707107; multiplier for min -(x+2y) is -sqrt(2) = -1.414214
```

The quadratic penalty's solution creeps towards the constrained optimum as ρ grows, with the violation shrinking roughly in proportion to 1/ρ, so getting below 10⁻⁴ needs ρ beyond 10⁴; meanwhile the condition number of the penalised problem grows in proportion to ρ, which makes each minimisation harder and less accurate. The augmented Lagrangian, with the modest fixed ρ = 10, reduces the violation by a large factor at every iteration, and after six or seven iterations it satisfies the constraint to about 10⁻⁸, the accuracy of the inner minimisations. Its multiplier estimate converges to −√2, the Lagrange multiplier of the minimisation form (the negative of section 1's λ, because the objective changed sign). Adding the multiplier term removes the need for an infinite penalty.

## Reference: constrained optimisation and Lagrange multipliers

- Equality constraint g = c: ∇f = λ∇g at a constrained optimum; contours of f tangent to the constraint.
- Lagrangian ℒ = f − λ(g − c); stationary points give all candidates; compare values.
- Sensitivity: df*/dc = λ (shadow price; marginal utility of income).
- KKT for hᵢ ≤ 0: ∇f + Σμᵢ∇hᵢ = 0, μᵢ ≥ 0, hᵢ ≤ 0, μᵢhᵢ = 0; sufficient for convex problems.
- Equality-constrained quadratic: solve [[Q, −a], [aᵀ, 0]] [x; λ] = [b; c].
- Quadratic penalty needs ρ → ∞ (ill-conditioned); augmented Lagrangian converges with moderate ρ and recovers λ.

As a transfer task, find the probability distribution p₁, …, p₆ on the faces of a die with the largest entropy −Σ pᵢ log pᵢ, subject to Σ pᵢ = 1 and a mean of Σ i pᵢ = 4.5. Use Lagrange multipliers to show that the answer has the form pᵢ ∝ e^{βi}, solve for β numerically, and check the result with SLSQP. Then interpret β as a shadow price: how fast does the maximum entropy fall as the required mean rises? The next lesson handles problems where the objective and all constraints are linear: linear programming.
