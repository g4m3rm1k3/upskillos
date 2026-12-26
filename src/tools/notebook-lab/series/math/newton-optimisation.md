# Newton's method for optimisation

Gradient descent and its relatives use only first derivatives and pay for it with a dependence on the condition number. **Newton's method** uses the Hessian too. At each point it builds the quadratic model f(x + δ) ≈ f(x) + ∇f · δ + ½ δᵀHδ and jumps to that model's minimum, δ = −H⁻¹∇f. On a quadratic function the model is exact and Newton's method lands on the minimum in a single step, whatever the condition number. Near the minimum of any smooth function, the error is roughly squared at each step, so the number of correct digits doubles: **quadratic convergence**.

[Newton's method](#/notebook-lab?lesson=math-newtons-method) for solving equations is the same idea applied to ∇f = 0, and inherits both its speed and its hazards. This lesson measures the speed on logistic regression, where Newton's method is the standard fitting algorithm; shows that Newton's method is unaffected by rescaling or rotating the variables; examines how it fails far from a minimum or near a saddle, and the safeguards (line searches and Hessian modification) that fix it; and finishes with **Gauss–Newton** and **Levenberg–Marquardt**, the Newton-like methods built for least-squares fitting.

Prerequisites: [momentum and adaptive steps](#/notebook-lab?lesson=math-momentum-and-adaptive-steps), [Hessians and curvature](#/notebook-lab?lesson=math-hessians) and [Newton's method](#/notebook-lab?lesson=math-newtons-method). Run the demos in order: the first one imports the libraries the rest use.

## 1. Quadratic convergence on logistic regression

For logistic regression the gradient is Xᵀ(p − y) and the Hessian is XᵀWX, where W is diagonal with entries pᵢ(1 − pᵢ). Newton's update solves (XᵀWX) δ = −Xᵀ(p − y); statisticians call this **iteratively reweighted least squares**, because each step is a weighted least-squares problem. Since the loss is convex, Newton's method converges from a zero start for typical data, and once close it gains digits at a doubling rate. Each iteration costs more than a gradient step, a d × d solve, but a handful of iterations suffice.

::: math
\[ x_{k+1} = x_k - H(x_k)^{-1}\nabla f(x_k), \qquad |x_{k+1} - x^*| \le C|x_k - x^*|^2; \qquad \text{logistic: } H = X^{\mathsf T}WX,\ W = \operatorname{diag}\big(p_i(1 - p_i)\big) \]
In code: logistic regression with 2,000 points and 8 features; run Newton's method, BFGS (scipy) and gradient descent with step 1/L; print the gradient norm at each Newton iteration and the number of iterations each method needs to reach |∇f| < 10⁻¹⁰.
:::

Predict before running: how many Newton iterations will it take to reach a gradient norm of 10⁻¹⁰?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

rng = np.random.default_rng(206)
n, d = 2000, 8
X = np.column_stack([np.ones(n), rng.normal(0, 1, (n, d - 1)) * np.linspace(0.5, 3, d - 1)])
w_true = rng.normal(0, 0.7, d)
y = (rng.random(n) < 1 / (1 + np.exp(-X @ w_true))).astype(float)
def loss(w):
    z = X @ w
    return np.mean(np.logaddexp(0, z) - y * z)
def grad(w):
    return X.T @ (1 / (1 + np.exp(-X @ w)) - y) / n
def hess(w):
    p = 1 / (1 + np.exp(-X @ w))
    return X.T @ (X * (p * (1 - p))[:, None]) / n
w = np.zeros(d)
print("Newton iterations: gradient norm")
newton_iters = 0
while np.linalg.norm(grad(w)) > 1e-10:
    w = w - np.linalg.solve(hess(w), grad(w))
    newton_iters += 1
    print(f"  iteration {newton_iters}: |grad| = {np.linalg.norm(grad(w)):.3e}")
w_newton = w
res = optimize.minimize(loss, np.zeros(d), jac=grad, method="BFGS", options={"gtol": 1e-10})
L = np.linalg.eigvalsh(X.T @ X / (4 * n))[-1]
w, gd_iters = np.zeros(d), 0
while np.linalg.norm(grad(w)) > 1e-10 and gd_iters < 200000:
    w = w - grad(w) / L
    gd_iters += 1
print(f"iterations to |grad| < 1e-10: Newton {newton_iters}, BFGS {res.nit}, gradient descent {gd_iters}")
print(f"largest difference between Newton and BFGS solutions: {np.max(np.abs(w_newton - res.x)):.1e}")
```

```output
Newton iterations: gradient norm
  iteration 1: |grad| = 1.353e-01
  iteration 2: |grad| = 2.761e-02
  iteration 3: |grad| = 2.022e-03
  iteration 4: |grad| = 1.319e-05
  iteration 5: |grad| = 5.746e-10
  iteration 6: |grad| = 6.713e-17
iterations to |grad| < 1e-10: Newton 6, BFGS 26, gradient descent 1158
largest difference between Newton and BFGS solutions: 1.3e-09
```

Newton's method needs only a handful of iterations, and the printed gradient norms show the signature of quadratic convergence: once the error is small, its exponent roughly doubles at each step, from about 10⁻³ to 10⁻⁵, 10⁻¹⁰ and 10⁻¹⁷. BFGS, which approximates the Hessian from gradients, needs a few dozen iterations, converging superlinearly; gradient descent needs over a thousand. For a problem with few parameters and many data points, Newton's cost per iteration, forming XᵀWX and solving an 8 × 8 system, is trivial, which is why statistical software fits logistic regression this way.

::: challenge A Newton step [easy]
Write `newton_step(grad, hess, x)` returning the next Newton iterate x − H(x)⁻¹∇f(x), computed with `np.linalg.solve` (not by inverting the matrix).
```python starter
def newton_step(grad, hess, x):
    x = np.asarray(x, float)
    return x - grad(x)
```
```python solution
def newton_step(grad, hess, x):
    x = np.asarray(x, float)
    return x - np.linalg.solve(hess(x), grad(x))
```
```python test
_A = np.array([[1000.0, 3.0], [3.0, 1.0]]); _b = np.array([1.0, 2.0])
_x1 = newton_step(lambda v: _A @ v - _b, lambda v: _A, [5.0, -7.0])
assert np.allclose(_A @ _x1, _b), "One step solves a quadratic exactly, however ill-conditioned."
assert np.allclose(newton_step(grad, hess, np.zeros(d)), -np.linalg.solve(hess(np.zeros(d)), grad(np.zeros(d)))), "Matches the logistic Newton step."
_xc = newton_step(lambda v: np.array([4 * v[0] ** 3]), lambda v: np.array([[12 * v[0] ** 2]]), [1.0])
assert abs(_xc[0] - 2 / 3) < 1e-12, "For x^4, each step multiplies x by 2/3."
"SUCCESS: You implemented a Newton step."
```
Hint: Solve H(x) δ = ∇f(x) with `np.linalg.solve` and subtract δ from x.
:::

## 2. Affine invariance

Gradient descent depends on the units and orientation of the variables: rescale one variable and the gradient changes in a way that changes the path. Newton's method does not. If the variables are transformed by any invertible linear map, x = Az, the Newton iterates for the transformed problem are exactly the transforms of the original iterates. This is **affine invariance**: the method sees the function's geometry, not the coordinate system. It explains why Newton's method has no condition-number dependence, since a badly conditioned quadratic is just a round bowl in disguised coordinates.

::: math
\[ g(z) = f(Az): \quad \nabla g = A^{\mathsf T}\nabla f, \quad \nabla^2 g = A^{\mathsf T}H A \implies z_{k+1} = z_k - (A^{\mathsf T}HA)^{-1}A^{\mathsf T}\nabla f = A^{-1}x_{k+1} \]
In code: a smooth convex function f(x) = log(e^{x₁+3x₂−0.1} + e^{x₁−3x₂−0.1} + e^{−x₁−0.1}) + 0.01|x|²; transform it with a matrix A that stretches by 100 and rotates; run 6 damped Newton steps (with a backtracking line search, which only compares function values and so is also unaffected by the change of variables) and 6 gradient-descent steps on both versions from corresponding starts and compare the paths after mapping back.
:::

Predict before running: after mapping back to the original coordinates, will the gradient-descent paths of the two versions coincide?

```python type
def f_orig(x):
    a = np.array([x[0] + 3 * x[1] - 0.1, x[0] - 3 * x[1] - 0.1, -x[0] - 0.1])
    return np.log(np.sum(np.exp(a))) + 0.01 * x @ x
Cm = np.array([[1.0, 3.0], [1.0, -3.0], [-1.0, 0.0]])
def softmax_w(x):
    a = Cm @ x - 0.1
    e = np.exp(a - a.max())
    return e / e.sum()
def g_orig(x):
    return Cm.T @ softmax_w(x) + 0.02 * x
def h_orig(x):
    sw = softmax_w(x)
    return Cm.T @ (np.diag(sw) - np.outer(sw, sw)) @ Cm + 0.02 * np.eye(2)
def damped_dir_step(f, g, H, x):
    dvec = -np.linalg.solve(H(x), g(x))
    a = 1.0
    while f(x + a * dvec) > f(x) + 1e-4 * a * g(x) @ dvec:
        a /= 2
    return x + a * dvec
th = 0.6
Amat = np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]]) @ np.diag([100.0, 1.0])
f_new = lambda z: f_orig(Amat @ z)
g_new = lambda z: Amat.T @ g_orig(Amat @ z)
h_new = lambda z: Amat.T @ h_orig(Amat @ z) @ Amat
x0 = np.array([1.0, 0.5]); z0 = np.linalg.solve(Amat, x0)
xn, zn, xg, zg = x0.copy(), z0.copy(), x0.copy(), z0.copy()
eta = 0.1
for k in range(6):
    xn = damped_dir_step(f_orig, g_orig, h_orig, xn)
    zn = damped_dir_step(f_new, g_new, h_new, zn)
    xg = xg - eta * g_orig(xg)
    zg = zg - eta * 1e-4 * g_new(zg)
print(f"Newton after 6 steps: original {xn.round(6)}, transformed and mapped back {(Amat @ zn).round(6)}")
print(f"gradient descent after 6 steps: original {xg.round(6)}, transformed and mapped back {(Amat @ zg).round(6)}")
print(f"f at the end: Newton {f_orig(xn):.8f} / {f_new(zn):.8f}; GD {f_orig(xg):.6f} / {f_new(zg):.6f}")
```

```output
Newton after 6 steps: original [-0.339778  0.      ], transformed and mapped back [-0.339778  0.      ]
gradient descent after 6 steps: original [4.98363e-01 1.04000e-04], transformed and mapped back [0.272599 0.002303]
f at the end: Newton 0.94089835 / 0.94089835; GD 1.263351 / 1.121044
```

After six steps, Newton's iterates on the original and on the stretched, rotated problem agree to the printed precision once mapped back: the method followed exactly the same path in both coordinate systems, and both have reached the same minimum value. Gradient descent's two paths end at different points with different function values, neither near the minimum value of about 0.941 that Newton reached: on the transformed problem the step had to be scaled down by 10⁻⁴ to keep the stretched direction stable, which changes how far it moves in every other direction. A change of units that would cripple gradient descent is invisible to Newton's method.

## 3. Saddles, maxima and the fix

Newton's method minimises the quadratic model, but if the Hessian is not positive definite the model has no minimum: along a direction of negative curvature it goes down forever. The Newton step then heads for the model's critical point, which is a saddle or a maximum. Pure Newton's method is really a method for solving ∇f = 0, and it is just as happy to converge to a saddle point or a maximum as to a minimum.

The standard repair is to **modify the Hessian** so that it is positive definite before solving: replace each eigenvalue λ by max(|λ|, δ), which keeps the step's magnitude along each direction but turns negative-curvature directions downhill. (Adding a multiple of the identity, H + τI, is a cheaper alternative.) Combined with a line search, this gives a descent method that is still Newton's method near a minimum.

::: math
\[ H = \sum_i \lambda_i v_i v_i^{\mathsf T} \ \to\ \tilde H = \sum_i \max(|\lambda_i|, \delta)\,v_iv_i^{\mathsf T}, \qquad \delta x = -\tilde H^{-1}\nabla f \ \Rightarrow\ \nabla f\cdot\delta x < 0 \]
In code: f(x, y) = x⁴/4 − x²/2 + y²/2 + 0.1x (two minima and a saddle between them); from 400 starting points on a grid, run pure Newton and modified Newton with a backtracking line search for 50 iterations; count how many runs end at a minimum, at the saddle, or elsewhere.
:::

Predict before running: what fraction of pure Newton runs will end at the saddle point?

```python type
fs = lambda v: v[0] ** 4 / 4 - v[0] ** 2 / 2 + v[1] ** 2 / 2 + 0.1 * v[0]
gs = lambda v: np.array([v[0] ** 3 - v[0] + 0.1, v[1]])
hs = lambda v: np.array([[3 * v[0] ** 2 - 1, 0.0], [0.0, 1.0]])
def modified_newton_dir(v, delta=1e-3):
    lam, Q = np.linalg.eigh(hs(v))
    lam_mod = np.maximum(np.abs(lam), delta)
    return -Q @ ((Q.T @ gs(v)) / lam_mod)
def classify(v):
    if np.linalg.norm(gs(v)) > 1e-6:
        return "not converged"
    lam = np.linalg.eigvalsh(hs(v))
    return "minimum" if np.all(lam > 0) else "saddle"
counts = {"pure": {}, "modified": {}}
for x0 in np.linspace(-1.5, 1.5, 20):
    for y0 in np.linspace(-1.5, 1.5, 20):
        v = np.array([x0, y0])
        for _ in range(50):
            try:
                v = v - np.linalg.solve(hs(v), gs(v))
            except np.linalg.LinAlgError:
                break
        k = classify(v); counts["pure"][k] = counts["pure"].get(k, 0) + 1
        v = np.array([x0, y0])
        for _ in range(50):
            dvec = modified_newton_dir(v)
            a = 1.0
            while fs(v + a * dvec) > fs(v) + 1e-4 * a * gs(v) @ dvec and a > 1e-10:
                a /= 2
            v = v + a * dvec
        k = classify(v); counts["modified"][k] = counts["modified"].get(k, 0) + 1
crit_x = np.roots([1, 0, -1, 0.1]).real
print("critical points on the x-axis:", np.sort(crit_x).round(4), "(two minima and a saddle)")
for method, cdict in counts.items():
    print(f"{method:9s} Newton: {cdict}")
```

```output
critical points on the x-axis: [-1.0467  0.101   0.9456] (two minima and a saddle)
pure      Newton: {'minimum': 280, 'saddle': 120}
modified  Newton: {'minimum': 400}
```

The function has three critical points along the x-axis: a minimum on each side and a saddle near x = 0.1 between them. Pure Newton's method sends a substantial share of the 400 starting points to the saddle, all those starting in the band where the x-curvature 3x² − 1 is negative, and it counts that as convergence, since the gradient there is zero. Modified Newton with a line search never ends at the saddle: wherever the curvature is negative it flips that direction to point downhill, and every run reaches one of the two minima. Near a minimum the Hessian is already positive definite, the modification does nothing, and the full Newton step is accepted, so the quadratic convergence is kept.

## 4. Damping far from the minimum

Even on a convex function, pure Newton steps can be too long when the quadratic model is a poor guide. For f(x) = √(1 + x²), which is convex with its minimum at 0, the Newton step from x is −x(1 + x²), which lands exactly at −x³. Starting with |x| < 1 the iterates shrink rapidly to zero; starting with |x| > 1 they grow in size and alternate in sign, diverging. The cure is a **damped** Newton method: keep the Newton direction but choose the step length by a backtracking line search. Far away the line search shortens the step; near the minimum the full step is accepted and the convergence is quadratic again.

::: math
\[ f(x) = \sqrt{1 + x^2}: \quad f' = \frac{x}{\sqrt{1 + x^2}}, \quad f'' = (1 + x^2)^{-3/2}, \quad x - \frac{f'}{f''} = -x^3 \]
In code: pure Newton from x₀ = 0.9 and x₀ = 1.1; damped Newton with Armijo backtracking from x₀ = 1.1 and x₀ = 10; print the iterates and the step lengths the line search chose.
:::

Predict before running: from x₀ = 1.1, what happens to pure Newton's iterates after five steps?

```python type
f1 = lambda x: math.sqrt(1 + x * x)
g1 = lambda x: x / math.sqrt(1 + x * x)
h1 = lambda x: (1 + x * x) ** -1.5
for x0 in (0.9, 1.1):
    x, path = x0, [x0]
    for _ in range(5):
        x = x - g1(x) / h1(x)
        path.append(x)
    print(f"pure Newton from {x0}: {[f'{v:.4g}' for v in path]}")
for x0 in (1.1, 10.0):
    x, path, alphas = x0, [x0], []
    for _ in range(8):
        dstep = -g1(x) / h1(x)
        a = 1.0
        while f1(x + a * dstep) > f1(x) + 1e-4 * a * g1(x) * dstep:
            a /= 2
        x = x + a * dstep
        path.append(x); alphas.append(a)
    print(f"damped Newton from {x0}: iterates {[f'{v:.3g}' for v in path]}")
    print(f"   step lengths {alphas}")
```

```output
pure Newton from 0.9: ['0.9', '-0.729', '0.3874', '-0.05815', '0.0001966', '-7.602e-12']
pure Newton from 1.1: ['1.1', '-1.331', '2.358', '-13.11', '2253', '-1.144e+10']
damped Newton from 1.1: iterates ['1.1', '-0.115', '0.00154', '-3.66e-09', '0', '0', '0', '0', '0']
   step lengths [0.5, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
damped Newton from 10.0: iterates ['10', '-5.78', '0.438', '-0.0839', '0.00059', '-2.05e-10', '0', '0', '0']
   step lengths [0.015625, 0.03125, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
```

From 0.9, pure Newton's iterates are −0.729, then about 0.39, −0.06, and then essentially zero: cubing a number below 1 shrinks it explosively fast. From 1.1 they are −1.33, 2.35, −13, and then thousands and beyond: the same cubing now blows up. With damping, the line search chooses shorter steps while the iterate is far away, a fraction of the Newton step from 10, and the iterate walks in until |x| < 1, after which the full step (length 1) is always accepted and the cubic convergence takes over. Damped Newton converges from every start on this function. Every practical Newton method has a globalisation strategy of this kind, a line search or a **trust region** that limits the step to where the quadratic model can be trusted.

::: challenge Damped Newton [medium]
Write `damped_newton(f, grad, hess, x0, iters=50)` for a function of a 1-D array: at each iteration compute the Newton direction d = −H⁻¹∇f, halve α from 1 until f(x + αd) ≤ f(x) + 10⁻⁴·α·∇f·d (stop halving below α = 10⁻¹²), and update x. Return the final x.
```python starter
def damped_newton(f, grad, hess, x0, iters=50):
    x = np.asarray(x0, float).copy()
    for _ in range(iters):
        x = x - np.linalg.solve(hess(x), grad(x))
    return x
```
```python solution
def damped_newton(f, grad, hess, x0, iters=50):
    x = np.asarray(x0, float).copy()
    for _ in range(iters):
        g = grad(x)
        dvec = -np.linalg.solve(hess(x), g)
        a = 1.0
        while f(x + a * dvec) > f(x) + 1e-4 * a * (g @ dvec) and a > 1e-12:
            a /= 2
        x = x + a * dvec
    return x
```
```python test
_f = lambda v: math.sqrt(1 + v[0] ** 2) + math.sqrt(1 + v[1] ** 2)
_g = lambda v: np.array([v[0] / math.sqrt(1 + v[0] ** 2), v[1] / math.sqrt(1 + v[1] ** 2)])
_h = lambda v: np.diag([(1 + v[0] ** 2) ** -1.5, (1 + v[1] ** 2) ** -1.5])
assert np.linalg.norm(damped_newton(_f, _g, _h, [10.0, -3.0])) < 1e-10, "Converges where pure Newton diverges."
assert np.allclose(damped_newton(lambda v: loss(v), grad, hess, np.zeros(d), iters=20), w_newton, atol=1e-8), "Matches the logistic fit."
"SUCCESS: You implemented damped Newton's method."
```
Hint: Compute the direction with `np.linalg.solve`, then backtrack α until the Armijo condition holds.
:::

## 5. Gauss–Newton and Levenberg–Marquardt

Nonlinear least squares, minimising f = ½ Σ rᵢ(x)² for residuals r, has a special structure. Its gradient is Jᵀr and its Hessian is JᵀJ + Σ rᵢ ∇²rᵢ, where J is the Jacobian of the residuals. Near a good fit the residuals are small, so the second term is small too. **Gauss–Newton** drops it and uses JᵀJ, which needs only first derivatives of the model and is always positive semi-definite. **Levenberg–Marquardt** adds a damping term, (JᵀJ + λI) δ = −Jᵀr, increasing λ when a step fails (which shortens the step and turns it towards the gradient direction) and decreasing it when steps succeed (recovering Gauss–Newton). It is the standard algorithm behind curve-fitting routines such as `scipy.optimize.curve_fit`.

::: math
\[ \nabla f = J^{\mathsf T}r, \quad \nabla^2 f = J^{\mathsf T}J + \sum_i r_i\nabla^2 r_i \approx J^{\mathsf T}J; \qquad \text{LM: } (J^{\mathsf T}J + \lambda I)\,\delta = -J^{\mathsf T}r \]
In code: fit y = a e^{−bt} cos(ωt) (a damped oscillation) to 60 noisy points; Gauss–Newton and Levenberg–Marquardt from a modest guess and from a poor guess; report iterations and final sum of squares, and compare with scipy's least_squares.
:::

Predict before running: from the poor starting guess, which method will succeed?

```python type
tt = np.linspace(0, 6, 60)
true_p = np.array([3.0, 0.4, 2.5])
yy = true_p[0] * np.exp(-true_p[1] * tt) * np.cos(true_p[2] * tt) + rng.normal(0, 0.1, tt.size)
def resid(pv):
    a, b, w = pv
    return a * np.exp(-b * tt) * np.cos(w * tt) - yy
def jac(pv):
    a, b, w = pv
    e, c, s = np.exp(-b * tt), np.cos(w * tt), np.sin(w * tt)
    return np.column_stack([e * c, -a * tt * e * c, -a * tt * e * s])
def gauss_newton(p0, iters=100):
    pv = np.array(p0, float)
    for k in range(1, iters + 1):
        J, r = jac(pv), resid(pv)
        step = np.linalg.lstsq(J, -r, rcond=None)[0]
        pv = pv + step
        if not np.all(np.isfinite(pv)) or np.linalg.norm(step) < 1e-12:
            return pv, k
    return pv, iters
def lev_mar(p0, iters=200, lam=1e-2):
    pv = np.array(p0, float)
    cost = 0.5 * resid(pv) @ resid(pv)
    for k in range(1, iters + 1):
        J, r = jac(pv), resid(pv)
        step = np.linalg.solve(J.T @ J + lam * np.eye(3), -J.T @ r)
        trial = pv + step
        tc = 0.5 * resid(trial) @ resid(trial)
        if tc < cost:
            pv, cost, lam = trial, tc, lam / 3
            if np.linalg.norm(step) < 1e-12:
                return pv, k
        else:
            lam *= 4
    return pv, iters
for label, p0 in (("modest guess (2, 0.3, 2.3)", [2.0, 0.3, 2.3]), ("poor guess (1, 1, 3.5)", [1.0, 1.0, 3.5])):
    with np.errstate(all="ignore"):
        pg, kg = gauss_newton(p0)
    pl, kl = lev_mar(p0)
    ls = optimize.least_squares(resid, p0, jac=jac, method="lm")
    sse = lambda pv: float(resid(pv) @ resid(pv)) if np.all(np.isfinite(pv)) else float("nan")
    print(f"{label}:")
    print(f"   Gauss-Newton: {kg} iterations, params {np.round(pg, 4)}, SSE {sse(pg):.4f}")
    print(f"   Levenberg-Marquardt: {kl} iterations, params {np.round(pl, 4)}, SSE {sse(pl):.4f}")
    print(f"   scipy least_squares (lm): params {np.round(ls.x, 4)}, SSE {sse(ls.x):.4f}")
```

```output
modest guess (2, 0.3, 2.3):
   Gauss-Newton: 9 iterations, params [3.019  0.3985 2.4996], SSE 0.4207
   Levenberg-Marquardt: 16 iterations, params [3.019  0.3985 2.4996], SSE 0.4207
   scipy least_squares (lm): params [3.019  0.3985 2.4996], SSE 0.4207
poor guess (1, 1, 3.5):
   Gauss-Newton: 9 iterations, params [  0.     -12.0717 -83.4909], SSE 62.0571
   Levenberg-Marquardt: 26 iterations, params [ 3.019   0.3985 -2.4996], SSE 0.4207
   scipy least_squares (lm): params [ 3.019   0.3985 -2.4996], SSE 0.4207
```

From the modest guess, Gauss–Newton converges in a few iterations to the same parameters as Levenberg–Marquardt and scipy, close to the true (3, 0.4, 2.5); with small residuals the dropped second-order term hardly matters and the convergence is fast. From the poor guess, the undamped Gauss–Newton steps run away: it ends at nonsense parameters (a zero amplitude and a huge negative decay rate) with a sum of squares over a hundred times worse. Levenberg–Marquardt's damping holds it back whenever a step fails to reduce the error, and it reaches the best fit, agreeing with scipy's implementation of the same algorithm. It reports ω ≈ −2.5 rather than +2.5, which is the same curve, since cosine is even: a reminder that parameters may be identifiable only up to such symmetries. As with frequency fitting in the unconstrained-optimisation lesson, oscillating models have many local minima, and no local method is guaranteed to find the global one from a poor start.

## Reference: Newton's method for optimisation

- Newton step δ = −H⁻¹∇f (solve, do not invert); one step on a quadratic; quadratic convergence near a minimum.
- Logistic regression: H = XᵀWX (IRLS), a handful of iterations.
- Affine invariance: iterates transform with the variables; no condition-number dependence.
- Pure Newton finds saddles and maxima; modify the Hessian (|λ| or H + τI) and add a line search.
- Damped Newton (backtracking) or trust regions globalise; √(1 + x²) diverges undamped for |x₀| > 1.
- Least squares: Gauss–Newton uses JᵀJ; Levenberg–Marquardt solves (JᵀJ + λI)δ = −Jᵀr, adapting λ.

As a transfer task, fit a Poisson regression (log-linear model for counts) to simulated data with 5 predictors by Newton's method: derive the gradient Xᵀ(μ − y) and Hessian XᵀMX with M = diag(μ), implement damped Newton, and check convergence against scipy. Then fit the Michaelis–Menten model v = V s / (K + s) to noisy enzyme data by Gauss–Newton and by Levenberg–Marquardt, starting from guesses ten times too large, and report which converge. The next lesson identifies the problems on which these local methods are guaranteed to find the global minimum: convex functions and convex sets.
