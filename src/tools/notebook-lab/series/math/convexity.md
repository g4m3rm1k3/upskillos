# Convex functions and convex sets

Every method so far has been local: it follows the slope or the curvature near the current point and finds the bottom of whatever valley it is in. On a landscape with many valleys that may not be the lowest point, and nothing in the method can tell. There is one large, important class of problems where this worry vanishes: **convex** problems. For a convex function, every local minimum is a global minimum; the tangent plane at any point is a global lower bound, so a zero gradient certifies optimality; and the algorithms of the previous lessons come with guarantees.

Convexity has a simple geometric definition. A set is **convex** if the straight segment between any two of its points stays inside it. A function is **convex** if the chord between any two points on its graph lies on or above the graph. This lesson tests both definitions numerically, connects convexity of a function to its Hessian, shows that local equals global, uses tangent lines as lower bounds to bracket a minimum from both sides, and finds a point in an intersection of convex sets by repeatedly projecting onto each one.

Prerequisites: [Newton's method for optimisation](#/notebook-lab?lesson=math-newton-optimisation), [Hessians and curvature](#/notebook-lab?lesson=math-hessians) and [gradient descent in depth](#/notebook-lab?lesson=math-gradient-descent). Run the demos in order: the first one imports the libraries the rest use.

## 1. Convex sets

A set C is convex if, for any points a and b in C and any t between 0 and 1, the point (1 − t)a + tb is also in C. A disc, a square, a half-plane and a triangle are convex; an annulus (a ring), a crescent and a star are not. The **intersection** of convex sets is always convex, since a segment that stays inside each set stays inside all of them; this is why the feasible region of a set of linear inequalities, an intersection of half-planes, is convex. The union of convex sets usually is not.

A numerical test samples many random pairs of points in the set and many points along each segment: a single segment that leaves the set proves non-convexity, while passing many random tests is strong evidence of convexity.

::: math
\[ C \text{ convex} \iff (1 - t)a + tb \in C \quad \forall a, b \in C,\ t \in [0, 1]; \qquad C_1, C_2 \text{ convex} \implies C_1 \cap C_2 \text{ convex} \]
In code: membership tests for a disc, an annulus, a triangle given by three inequalities, the region above y = x², the region above y = x³, the union of two discs and the intersection of two discs; for each, sample 2,000 pairs of member points and 20 points on each segment and report the fraction of segments that leave the set.
:::

Predict before running: is the region above the curve y = x³ convex?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

rng = np.random.default_rng(207)
sets = {
    "disc r<=1": lambda x, y: x ** 2 + y ** 2 <= 1,
    "annulus 0.5<=r<=1": lambda x, y: (x ** 2 + y ** 2 <= 1) & (x ** 2 + y ** 2 >= 0.25),
    "triangle (3 inequalities)": lambda x, y: (y >= -0.5) & (y <= 1 - 1.5 * x) & (y <= 1 + 1.5 * x),
    "above y = x^2": lambda x, y: y >= x ** 2,
    "above y = x^3": lambda x, y: y >= x ** 3,
    "union of two discs": lambda x, y: ((x - 0.6) ** 2 + y ** 2 <= 0.36) | ((x + 0.6) ** 2 + y ** 2 <= 0.36),
    "intersection of two discs": lambda x, y: ((x - 0.4) ** 2 + y ** 2 <= 1) & ((x + 0.4) ** 2 + y ** 2 <= 1),
}
def sample_members(member, m):
    pts = rng.uniform(-1.5, 1.5, (20 * m, 2))
    keep = pts[member(pts[:, 0], pts[:, 1])]
    return keep[:m]
ts = np.linspace(0, 1, 20)
rows = []
for name, member in sets.items():
    A = sample_members(member, 2000)
    B = sample_members(member, 2000)
    m = min(len(A), len(B))
    seg = (1 - ts)[None, :, None] * A[:m, None, :] + ts[None, :, None] * B[:m, None, :]
    inside = member(seg[..., 0], seg[..., 1])
    leaving = np.mean(~inside.all(axis=1))
    rows.append({"set": name, "pairs tested": m, "fraction of segments leaving": leaving, "verdict": "not convex" if leaving > 0 else "no counterexample"})
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.4f}"))
```

```output
                      set  pairs tested  fraction of segments leaving           verdict
                disc r<=1          2000                        0.0000 no counterexample
        annulus 0.5<=r<=1          2000                        0.4755        not convex
triangle (3 inequalities)          2000                        0.0000 no counterexample
            above y = x^2          2000                        0.0000 no counterexample
            above y = x^3          2000                        0.0535        not convex
       union of two discs          2000                        0.3000        not convex
intersection of two discs          2000                        0.0000 no counterexample
```

The disc, the triangle defined by three linear inequalities, the region above the parabola and the intersection of two discs pass every test: no segment between members ever leaves. The annulus fails often, whenever a segment passes through the hole, and so does the union of two discs, whenever the segment crosses the gap. The region above y = x³ fails too: for negative x the cubic curves downwards, so a segment between two points just above the curve on the left dips below it. The region above a curve is convex exactly when the curve's function is convex, which is the bridge to the next section.

## 2. Convex functions and the Hessian test

A function f is convex if f((1 − t)a + tb) ≤ (1 − t)f(a) + t f(b) for all a, b and t in [0, 1]: the chord lies above the graph. Equivalently, the region above its graph, the **epigraph**, is a convex set. For twice-differentiable functions there is a practical test: f is convex if and only if its Hessian is positive semi-definite everywhere (all eigenvalues ≥ 0). A function whose Hessian is positive definite with eigenvalues at least μ > 0 is **strongly convex**, and then it has exactly one minimiser.

Convexity is preserved by useful operations: sums of convex functions, a convex function of an affine map, and the pointwise maximum of convex functions are all convex. This is how one recognises convex problems without testing them: the logistic loss, a sum of log(1 + e^{z}) terms of affine functions, is convex, as is any norm.

::: math
\[ f\big((1 - t)a + tb\big) \le (1 - t)f(a) + tf(b); \qquad f \in C^2 \text{ convex} \iff \nabla^2 f(x) \succeq 0\ \forall x \]
In code: for log-sum-exp of (x, y, 0), |x| + |y| (the 1-norm), x log x + y log y on the positive quadrant, x²y² (not convex), and the Rosenbrock function, test the chord inequality on 20,000 random chords and check the minimum Hessian eigenvalue over random points (where the function is twice differentiable).
:::

Predict before running: is the Rosenbrock function convex?

```python type
def num_hess(f, x, h=1e-4):
    n = len(x); H = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            ei = np.zeros(n); ei[i] = h; ej = np.zeros(n); ej[j] = h
            H[i, j] = (f(x + ei + ej) - f(x + ei - ej) - f(x - ei + ej) + f(x - ei - ej)) / (4 * h * h)
    return H
funcs = {
    "log-sum-exp(x, y, 0)": (lambda v: np.log(np.exp(v[0]) + np.exp(v[1]) + 1.0), (-3, 3)),
    "|x| + |y|": (lambda v: abs(v[0]) + abs(v[1]), (-3, 3)),
    "x log x + y log y": (lambda v: v[0] * np.log(v[0]) + v[1] * np.log(v[1]), (0.05, 3)),
    "x^2 y^2": (lambda v: v[0] ** 2 * v[1] ** 2, (-3, 3)),
    "Rosenbrock": (lambda v: (1 - v[0]) ** 2 + 100 * (v[1] - v[0] ** 2) ** 2, (-2, 2)),
}
rows = []
for name, (f, (lo, hi)) in funcs.items():
    a = rng.uniform(lo, hi, (20000, 2)); b = rng.uniform(lo, hi, (20000, 2)); t = rng.random(20000)
    mid = (1 - t)[:, None] * a + t[:, None] * b
    gap = np.array([(1 - ti) * f(ai) + ti * f(bi) - f(mi) for ai, bi, mi, ti in zip(a, b, mid, t)])
    pts = rng.uniform(lo, hi, (300, 2))
    pts = pts[np.all(np.abs(pts) > 0.01, axis=1)]
    min_eig = min(np.linalg.eigvalsh(num_hess(f, p))[0] for p in pts)
    rows.append({"function": name, "chords below graph": int(np.sum(gap < -1e-9)), "min Hessian eigenvalue": min_eig})
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.4g}"))
```

```output
            function  chords below graph  min Hessian eigenvalue
log-sum-exp(x, y, 0)                   0                0.002803
           |x| + |y|                   0              -8.882e-08
   x log x + y log y                   0                  0.3338
             x^2 y^2                2164                  -16.92
          Rosenbrock                1235                  -762.4
```

Log-sum-exp, the 1-norm and the negative-entropy function x log x + y log y never have a chord below the graph, and their Hessians' smallest eigenvalues are never negative beyond rounding (the 1-norm's Hessian is zero wherever it is differentiable; its convexity lives in the kinks at the axes). The function x²y² fails both tests: although it is convex along each axis separately, along the diagonal x = −y and other directions it bends downwards. The Rosenbrock function fails as well: its Hessian has a negative eigenvalue wherever y > x² + 1/200, and a fraction of random chords cross below the curved valley. That is part of why the Rosenbrock function is a hard test problem, even though it has a single minimum.

::: challenge Chord test for convexity [easy]
Write `chord_violations(f, lo, hi, n, seed)` that draws n random pairs a, b and weights t (uniform on [lo, hi]² for the points, [0, 1] for t) with `np.random.default_rng(seed)`, in the order a, then b, then t, and returns the number of pairs for which f((1 − t)a + tb) exceeds (1 − t)f(a) + t f(b) by more than 10⁻⁹.
```python starter
def chord_violations(f, lo, hi, n, seed):
    return 0
```
```python solution
def chord_violations(f, lo, hi, n, seed):
    r = np.random.default_rng(seed)
    a = r.uniform(lo, hi, (n, 2)); b = r.uniform(lo, hi, (n, 2)); t = r.random(n)
    count = 0
    for ai, bi, ti in zip(a, b, t):
        if f((1 - ti) * ai + ti * bi) > (1 - ti) * f(ai) + ti * f(bi) + 1e-9:
            count += 1
    return count
```
```python test
assert chord_violations(lambda v: v[0] ** 2 + 3 * v[1] ** 2, -2, 2, 2000, 1) == 0, "A convex quadratic never violates."
assert chord_violations(lambda v: v[0] ** 2 * v[1] ** 2, -3, 3, 2000, 2) > 50, "x^2 y^2 is not convex."
assert chord_violations(lambda v: math.sin(v[0]) + v[1] ** 2, -3, 3, 2000, 3) > 0, "sin is not convex."
"SUCCESS: You tested convexity with random chords."
```
Hint: For each triple, compare the function at the mixed point with the mix of the function values.
:::

## 3. Local minima are global

If f is convex and x is a local minimum, then x is a global minimum. The reason is the chord inequality: if some y had f(y) < f(x), then points on the segment from x towards y, arbitrarily close to x, would have values below f(x) (the chord from x to y goes downhill and the graph lies below the chord), contradicting local minimality. So any descent method that converges at all converges to the global minimum value, from any start. The set of minimisers is itself convex: it is a single point, or a segment, or a larger convex region, but never two separate points.

::: math
\[ f\big((1 - t)x + ty\big) \le (1 - t)f(x) + tf(y) < f(x) \text{ for all } t \in (0, 1] \text{ if } f(y) < f(x) \]
In code: from 200 random starting points, run L-BFGS on a convex function (a regularised logistic loss on random data in 10 dimensions) and on a non-convex one (the same loss plus 0.5 Σ cos(3wᵢ)); report the spread of the final values and the number of distinct minima found.
:::

Predict before running: how many distinct minima will the 200 runs find on the convex loss?

```python type
Xc = rng.normal(0, 1, (300, 10))
yc = (rng.random(300) < 1 / (1 + np.exp(-Xc @ rng.normal(0, 1, 10)))).astype(float)
def conv_loss(w):
    z = Xc @ w
    return np.mean(np.logaddexp(0, z) - yc * z) + 0.01 * w @ w
def conv_grad(w):
    return Xc.T @ (1 / (1 + np.exp(-Xc @ w)) - yc) / 300 + 0.02 * w
nonconv_loss = lambda w: conv_loss(w) + 0.5 * np.sum(np.cos(3 * w))
nonconv_grad = lambda w: conv_grad(w) - 1.5 * np.sin(3 * w)
for name, f, g in (("convex", conv_loss, conv_grad), ("non-convex", nonconv_loss, nonconv_grad)):
    finals, points = [], []
    for _ in range(200):
        r = optimize.minimize(f, rng.normal(0, 3, 10), jac=g, method="L-BFGS-B", options={"gtol": 1e-10})
        finals.append(r.fun); points.append(r.x)
    finals = np.array(finals)
    distinct = len(np.unique(np.round(finals, 6)))
    print(f"{name:10s}: final values from {finals.min():.6f} to {finals.max():.6f}; distinct minima (to 6 decimals): {distinct}")
```

```output
convex    : final values from 0.383355 to 0.383355; distinct minima (to 6 decimals): 1
non-convex: final values from -3.415477 to 5.008590; distinct minima (to 6 decimals): 200
```

On the convex loss, all 200 runs, started from widely scattered points, end at the same value to six decimal places: there is one minimum and every run finds it. On the non-convex version, the added ripples create a great many local minima, and every one of the 200 runs ends at a different value, spread over a range of more than eight units. No amount of local cleverness fixes that; for non-convex problems one needs restarts, global methods or problem-specific insight. This is why so much effort goes into formulating practical problems (regression, classification with linear models, portfolio choice, many engineering designs) in convex form.

## 4. Tangent lines are global lower bounds

For a differentiable convex function, the tangent plane at any point lies entirely below the graph: f(y) ≥ f(x) + ∇f(x) · (y − x) for all y. A local quantity, the gradient at one point, gives a **global** lower bound. Two consequences follow. If ∇f(x) = 0, then f(y) ≥ f(x) for every y, so a zero gradient is a certificate of global optimality. And the maximum of several tangent planes is a lower bound that improves as more are added.

**Kelley's cutting-plane method** uses this on an interval: it keeps the tangent lines at all points evaluated so far, minimises their maximum (a piecewise-linear lower bound) to choose the next point, and records the best function value so far as an upper bound. The gap between the bounds shrinks to zero, giving a minimum with a guaranteed error bar.

::: math
\[ f(y) \ge f(x) + \nabla f(x)\cdot(y - x)\ \ \forall y; \qquad \ell_k(y) = \max_{j \le k}\big[f(x_j) + f'(x_j)(y - x_j)\big] \le f(y), \quad x_{k+1} = \arg\min_{[a,b]}\ell_k \]
In code: Kelley's method for f(x) = eˣ + x²/2 − 2x on [−3, 3]: at each iteration minimise the maximum of the tangent lines (a small linear program, solved with scipy's linprog), evaluate f there, and print the lower bound, the best value so far, and the gap.
:::

Predict before running: will the gap between the lower and upper bounds ever increase from one iteration to the next?

```python type
from scipy.optimize import linprog
fk = lambda x: math.exp(x) + x * x / 2 - 2 * x
gk = lambda x: math.exp(x) + x - 2
a_lo, b_hi = -3.0, 3.0
xs = [a_lo, b_hi]
best = min(fk(a_lo), fk(b_hi))
rows = []
for it in range(1, 16):
    A_ub = [[gk(xj), -1.0] for xj in xs]
    b_ub = [gk(xj) * xj - fk(xj) for xj in xs]
    res = linprog(c=[0, 1], A_ub=A_ub, b_ub=b_ub, bounds=[(a_lo, b_hi), (None, None)], method="highs")
    x_new, lower = res.x
    xs.append(x_new)
    best = min(best, fk(x_new))
    if it in (1, 2, 3, 5, 8, 12, 15):
        rows.append({"iteration": it, "next x": x_new, "lower bound": lower, "best value": best, "gap": best - lower})
true_min = optimize.minimize_scalar(fk, bounds=(a_lo, b_hi), method="bounded", options={"xatol": 1e-12})
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.6g}"))
print(f"true minimum {true_min.fun:.8f} at x = {true_min.x:.6f}")
```

```output
 iteration    next x  lower bound  best value         gap
         1   1.55057     -11.9765     2.81515     14.7916
         2 -0.054613     -4.03051     1.05757     5.08807
         3  0.892449   0.00844965     1.05444     1.04599
         5  0.217048     0.756633    0.770071   0.0134377
         8  0.434413     0.768461    0.769588  0.00112679
        12  0.443696     0.769493    0.769498 4.39323e-06
        15  0.443001     0.769497    0.769497 5.04308e-08
true minimum 0.76949681 at x = 0.442854
```

The lower bound from the tangent lines rises and the best value found falls, and the gap between them, a guaranteed bound on how far the best value is from the true minimum, shrinks from about 15 to 5 × 10⁻⁸ in fifteen iterations. Neither bound can move the wrong way: adding a tangent line can only raise the maximum of the lines, and the best value can only improve, so the gap never increases. The true minimum always lies between the bounds. For a non-convex function the tangent lines would cut off parts of the graph and the "lower bound" would be invalid. Cutting-plane and bundle methods built on this idea solve large non-smooth convex problems, and the same lower-bound reasoning underlies duality in optimisation.

## 5. Projections and finding a point in an intersection

Every closed convex set has a **projection**: for any point x, there is a unique nearest point of the set, P(x). For a ball it is the radial scaling of x back onto the sphere; for a box it is clipping each coordinate; for a half-space it is moving x perpendicularly onto the boundary. To find a point in the intersection of several convex sets, one can project onto each in turn and repeat: the method of **alternating projections**. For convex sets with a common point, it converges to a point of the intersection.

Uniqueness of the nearest point depends on convexity. For a non-convex set, such as a circle (just the boundary), there can be several nearest points, and alternating projections can stall at a point that is not in the intersection.

::: math
\[ P_{\text{ball}}(x) = c + r\,\frac{x - c}{\max(|x - c|, r)}, \quad P_{\text{box}}(x) = \operatorname{clip}(x, l, u), \quad P_{\{a\cdot x \le b\}}(x) = x - \frac{\max(a\cdot x - b, 0)}{|a|^2}a \]
In code: find a point in the intersection of a disc centred (0, 0) with radius 1, the half-plane x + y ≥ 1.2 and the box [0, 2] × [−1, 0.5], by cycling the three projections from (−2, 2); print the distance to each set over the iterations; then, with the vertical strip |x| ≤ 0.2 as the other set, compare the disc with the circle |x| = 1 (its boundary only), starting from (0.15, 0).
:::

Predict before running: will alternating projections find a point satisfying all three constraints?

```python type
def proj_ball(x, c=np.zeros(2), r=1.0):
    d = x - c
    return c + d * min(1.0, r / np.linalg.norm(d))
def proj_halfplane(x, a=np.array([-1.0, -1.0]), b=-1.2):
    return x - max(a @ x - b, 0) / (a @ a) * a
def proj_box(x, lo=np.array([0.0, -1.0]), hi=np.array([2.0, 0.5])):
    return np.clip(x, lo, hi)
def dist_all(x, ball):
    return (np.linalg.norm(x - ball(x)), np.linalg.norm(x - proj_halfplane(x)), np.linalg.norm(x - proj_box(x)))
x = np.array([-2.0, 2.0])
for k in range(1, 201):
    x = proj_box(proj_halfplane(proj_ball(x)))
    if k in (1, 2, 5, 20, 200):
        dd = dist_all(x, proj_ball)
        print(f"iteration {k:3d}: x = ({x[0]:.5f}, {x[1]:.5f}); distances to disc, half-plane, box = {dd[0]:.2e}, {dd[1]:.2e}, {dd[2]:.2e}")
def proj_circle(x, r=1.0):
    n = np.linalg.norm(x)
    return x * (r / n) if n > 0 else np.array([r, 0.0])
proj_strip = lambda v: np.array([np.clip(v[0], -0.2, 0.2), v[1]])
for name, proj_set in (("disc (convex)", proj_ball), ("circle (non-convex)", proj_circle)):
    y = np.array([0.15, 0.0])
    for k in range(200):
        y = proj_strip(proj_set(y))
    print(f"{name:20s} and strip |x| <= 0.2 from (0.15, 0): ends at ({y[0]:.4f}, {y[1]:.4f}); distance to the {name.split()[0]} {np.linalg.norm(y - proj_set(y)):.3f}")
```

```output
iteration   1: x = (0.00000, 0.50000); distances to disc, half-plane, box = 0.00e+00, 4.95e-01, 0.00e+00
iteration   2: x = (0.35000, 0.50000); distances to disc, half-plane, box = 0.00e+00, 2.47e-01, 0.00e+00
iteration   5: x = (0.65625, 0.50000); distances to disc, half-plane, box = 0.00e+00, 3.09e-02, 0.00e+00
iteration  20: x = (0.70000, 0.50000); distances to disc, half-plane, box = 0.00e+00, 9.44e-07, 0.00e+00
iteration 200: x = (0.70000, 0.50000); distances to disc, half-plane, box = 0.00e+00, 0.00e+00, 0.00e+00
disc (convex)        and strip |x| <= 0.2 from (0.15, 0): ends at (0.1500, 0.0000); distance to the disc 0.000
circle (non-convex)  and strip |x| <= 0.2 from (0.15, 0): ends at (0.2000, 0.0000); distance to the circle 0.800
```

With the three convex sets, the distances to all three shrink towards zero and the iterates converge to a point that lies in the disc, satisfies x + y ≥ 1.2, and is inside the box. Convergence is fast at first and then slows, a typical behaviour of alternating projections when the sets meet at a shallow angle. The second test pairs a vertical strip with the disc and then with the circle, its boundary alone, which meets the strip near the top and bottom. With the disc, the starting point (0.15, 0) is already in both sets. With the circle, the nearest circle point to (0.15, 0) is (1, 0), whose nearest strip point is (0.2, 0), whose nearest circle point is (1, 0) again: the method is stuck in a two-step loop, 0.8 away from the circle, although the sets do intersect. With convex sets that cannot happen, because each projection moves the point strictly closer to every point of the intersection.

::: challenge Projection onto a box and a ball [medium]
Write `project_box_ball(x, lo, hi, r)` that performs 500 rounds of alternating projections, onto the box [lo, hi] (elementwise) and then onto the ball of radius r centred at the origin, starting from x, and returns the final point. If the ball step meets the zero vector, leave it unchanged.
```python starter
def project_box_ball(x, lo, hi, r):
    return np.clip(np.asarray(x, float), lo, hi)
```
```python solution
def project_box_ball(x, lo, hi, r):
    x = np.asarray(x, float).copy()
    for _ in range(500):
        x = np.clip(x, lo, hi)
        n = np.linalg.norm(x)
        if n > r:
            x = x * (r / n)
    return x
```
```python test
_p = project_box_ball([3.0, 3.0], np.array([0.5, 0.0]), np.array([2.0, 2.0]), 1.0)
assert np.linalg.norm(_p) <= 1 + 1e-9 and _p[0] >= 0.5 - 1e-6 and _p[1] >= -1e-9, "Ends in the box and the ball."
_q = project_box_ball([0.3, 0.2], np.array([0.0, 0.0]), np.array([1.0, 1.0]), 1.0)
assert np.allclose(_q, [0.3, 0.2]), "A point already in both sets stays put."
_s = project_box_ball([5.0, -5.0, 5.0], -np.ones(3), np.ones(3), 1.5)
assert np.linalg.norm(_s) <= 1.5 + 1e-9 and np.all(np.abs(_s) <= 1 + 1e-6), "Works in three dimensions."
"SUCCESS: You found a point in an intersection by alternating projections."
```
Hint: Clip to the box, then if the norm exceeds r scale the point down to length r; repeat.
:::

## Reference: convex functions and convex sets

- Convex set: segments between members stay inside; intersections of convex sets (e.g. linear inequalities) are convex; unions usually are not.
- Convex function: chord above graph ⇔ convex epigraph ⇔ (for C²) Hessian positive semi-definite everywhere.
- Preserved by sums, affine substitution and pointwise maxima: log-sum-exp, norms, logistic loss.
- Local minimum ⇒ global minimum; the set of minimisers is convex.
- Tangent planes are global lower bounds; ∇f = 0 certifies optimality; Kelley's cutting planes bracket the minimum.
- Projections onto closed convex sets are unique; alternating projections find a point in an intersection.

As a transfer task, decide which of these are convex, first by reasoning with the composition rules and then by numerical tests: the maximum of five affine functions; √(x² + y²); x/y on the positive quadrant; the negative of the geometric mean −√(xy) on the positive quadrant; and the soft-margin hinge loss Σ max(0, 1 − yᵢ w·xᵢ) + λ|w|². For the hinge loss, minimise it with a subgradient method from several starts and confirm that every run ends at the same value. The next lesson adds constraints to optimisation problems and handles them with Lagrange multipliers.
