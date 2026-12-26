# Hessians and curvature

The gradient says which way a surface tilts; it says nothing about how the surface bends. Two hillsides with the same slope can be a gentle rounded shoulder or the lip of a cliff. Bending is described by second derivatives, and for a function of several variables they form a symmetric matrix, the **Hessian** H, with entries Hᵢⱼ = ∂²f/∂xᵢ∂xⱼ. The Hessian is the Jacobian of the gradient.

The Hessian completes the local picture of a function: f(x + δ) ≈ f(x) + ∇f · δ + ½ δᵀ H δ. At a critical point the gradient term vanishes and the quadratic term decides everything, which turns the second-derivative test into a question about the Hessian's **eigenvalues**. The eigenvalues and eigenvectors also give the principal curvatures of a surface and the directions in which it bends most and least. Their ratio, the **condition number**, predicts how hard a function is to minimise by gradient descent. And for functions of thousands of variables the Hessian is too big to form, but its products with vectors can still be computed cheaply, enough to find its extreme eigenvalues.

Prerequisites: [Jacobians in depth](#/notebook-lab?lesson=math-jacobians), [surfaces and contour plots](#/notebook-lab?lesson=math-surfaces-and-contours) and [eigenvalues](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. The quadratic approximation

The tangent plane matches a function's value and slope at a point; its error grows like the square of the distance. Adding the quadratic term ½ δᵀ H δ also matches the curvature, and the error then grows like the *cube* of the distance. For a function of n variables the Hessian has n² entries but, by the symmetry of mixed partials, only n(n + 1)/2 distinct ones.

The Hessian can be estimated by second differences: the diagonal entries from f(x + h eᵢ) − 2f(x) + f(x − h eᵢ), and the off-diagonal ones from the four-point formula of the partial derivatives lesson. The demo compares the linear and quadratic approximations of a function at increasing distances.

::: math
\[ f(x + \delta) = f(x) + \nabla f(x)\cdot\delta + \tfrac12\,\delta^{\mathsf T} H(x)\,\delta + O(|\delta|^3), \qquad H_{ij} = \frac{\partial^2 f}{\partial x_i\,\partial x_j} \]
In code: f(x, y) = eˣ sin y + x²y at p = (0.5, 1.0); a numerical Hessian by second differences compared with the exact one; errors of the linear and quadratic approximations along a fixed direction at distances 0.2, 0.1 and 0.05.
:::

Predict before running: when the distance halves, by what factor should the quadratic approximation's error shrink?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def num_hessian(f, x, h=1e-4):
    x = np.asarray(x, float)
    n = len(x)
    H = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            ei = np.zeros(n); ei[i] = h
            ej = np.zeros(n); ej[j] = h
            H[i, j] = (f(x + ei + ej) - f(x + ei - ej) - f(x - ei + ej) + f(x - ei - ej)) / (4 * h * h)
    return H
def num_grad(f, x, h=1e-6):
    x = np.asarray(x, float)
    return np.array([(f(x + h * e) - f(x - h * e)) / (2 * h) for e in np.eye(len(x))])
f = lambda v: math.exp(v[0]) * math.sin(v[1]) + v[0] ** 2 * v[1]
p = np.array([0.5, 1.0])
H_exact = np.array([[math.exp(p[0]) * math.sin(p[1]) + 2 * p[1], math.exp(p[0]) * math.cos(p[1]) + 2 * p[0]],
                    [math.exp(p[0]) * math.cos(p[1]) + 2 * p[0], -math.exp(p[0]) * math.sin(p[1])]])
H_num = num_hessian(f, p)
g = num_grad(f, p)
print("numerical Hessian:\n", H_num.round(6), "\nexact Hessian:\n", H_exact.round(6))
u = np.array([0.6, 0.8])
rows = []
for d in (0.2, 0.1, 0.05):
    q = p + d * u
    lin = f(p) + g @ (d * u)
    quad = lin + 0.5 * (d * u) @ H_exact @ (d * u)
    rows.append({"distance": d, "linear error": abs(f(q) - lin), "quadratic error": abs(f(q) - quad)})
tab = pd.DataFrame(rows)
tab["linear/d^2"] = tab["linear error"] / tab["distance"] ** 2
tab["quadratic/d^3"] = tab["quadratic error"] / tab["distance"] ** 3
print(tab.to_string(index=False, float_format=lambda v: f"{v:.3g}"))
```

```output
numerical Hessian:
 [[ 3.387351  1.890808]
 [ 1.890808 -1.387351]]
exact Hessian:
 [[ 3.387351  1.890808]
 [ 1.890808 -1.387351]]
 distance  linear error  quadratic error  linear/d^2  quadratic/d^3
      0.2        0.0438         0.000878         1.1           0.11
      0.1        0.0109         0.000117        1.09          0.117
     0.05        0.0027          1.5e-05        1.08           0.12
```

The numerical Hessian matches the exact one to about six digits, and it is symmetric, as the mixed partials of a smooth function must be. Along the chosen direction, the linear approximation's error divided by d² is roughly constant, so it is quadratic in the distance; the quadratic approximation's error divided by d³ is roughly constant, so halving the distance divides that error by about eight. The quadratic approximation is the basis of Newton's method for optimisation and of the second-derivative test: near a point, every smooth function looks like a quadratic bowl, dome or saddle.

::: challenge Numerical Hessian [easy]
Write `hessian_fd(f, x, h=1e-4)` returning the Hessian of `f` (a function of a 1-D array) at `x` as a NumPy array, using second differences: diagonal entries (f(x + heᵢ) − 2f(x) + f(x − heᵢ)) / h², off-diagonal entries by the four-point formula.
```python starter
def hessian_fd(f, x, h=1e-4):
    x = np.asarray(x, float)
    return np.eye(len(x)) * f(x)
```
```python solution
def hessian_fd(f, x, h=1e-4):
    x = np.asarray(x, float)
    n = len(x)
    H = np.zeros((n, n))
    E = np.eye(n) * h
    for i in range(n):
        H[i, i] = (f(x + E[i]) - 2 * f(x) + f(x - E[i])) / h ** 2
        for j in range(i + 1, n):
            H[i, j] = H[j, i] = (f(x + E[i] + E[j]) - f(x + E[i] - E[j]) - f(x - E[i] + E[j]) + f(x - E[i] - E[j])) / (4 * h * h)
    return H
```
```python test
assert np.allclose(hessian_fd(f, p), H_exact, atol=1e-5), "Matches the demo's exact Hessian."
_q = lambda v: 3 * v[0] ** 2 + 2 * v[0] * v[1] - v[1] ** 2 + 4 * v[2] ** 2
assert np.allclose(hessian_fd(_q, [1.0, -2.0, 0.5]), [[6, 2, 0], [2, -2, 0], [0, 0, 8]], atol=1e-4), "A quadratic's Hessian is constant."
_H = hessian_fd(lambda v: math.sin(v[0] * v[1]), [0.3, 0.7])
assert abs(_H[0, 1] - _H[1, 0]) < 1e-12, "Symmetric by construction."
"SUCCESS: You computed a Hessian by finite differences."
```
Hint: Use a scaled identity matrix for the steps; fill H[i, j] and H[j, i] with the same four-point value.
:::

## 2. The second-derivative test with eigenvalues

At a critical point, where ∇f = 0, the function behaves like its quadratic term ½ δᵀ H δ. Writing δ in the basis of H's eigenvectors turns the quadratic into ½ Σ λₖ cₖ²: moving along eigenvector k changes f by ½ λₖ c². If all eigenvalues are positive, every direction goes up: a **minimum**. All negative: a **maximum**. Mixed signs: a **saddle**, rising along some eigenvectors and falling along others. If some eigenvalue is zero, the quadratic term is flat in that direction and the test is **inconclusive**: higher-order terms decide.

The eigenvectors are the principal axes of the elliptical contours near a minimum, and the ellipse is longest along the eigenvector with the smallest eigenvalue, where the bowl is flattest. The demo finds and classifies the critical points of f(x, y) = x³ − 3x + y³ − 3y + xy and checks the degenerate cases x⁴ + y² and x³ + y².

::: math
\[ f(x^* + \delta) \approx f(x^*) + \tfrac12\sum_k \lambda_k c_k^2, \quad \delta = \sum_k c_k v_k; \qquad \lambda_k > 0\ \forall k \Rightarrow \min, \quad \lambda_k < 0\ \forall k \Rightarrow \max, \quad \text{mixed} \Rightarrow \text{saddle} \]
In code: solve ∇f = 0 by Newton's method from a grid of starting points; at each distinct critical point compute the Hessian's eigenvalues and eigenvectors and classify; draw the contours with eigenvector directions marked at the minimum.
:::

Predict before running: how many critical points does x³ − 3x + y³ − 3y + xy have, and of which kinds?

```python type
fc = lambda v: v[0] ** 3 - 3 * v[0] + v[1] ** 3 - 3 * v[1] + v[0] * v[1]
grad_c = lambda v: np.array([3 * v[0] ** 2 - 3 + v[1], 3 * v[1] ** 2 - 3 + v[0]])
hess_c = lambda v: np.array([[6 * v[0], 1.0], [1.0, 6 * v[1]]])
crit = []
for x0 in np.linspace(-2, 2, 9):
    for y0 in np.linspace(-2, 2, 9):
        v = np.array([x0, y0])
        for _ in range(50):
            try:
                v = v - np.linalg.solve(hess_c(v), grad_c(v))
            except np.linalg.LinAlgError:
                break
        if np.linalg.norm(grad_c(v)) < 1e-10 and all(np.linalg.norm(v - c) > 1e-6 for c in crit):
            crit.append(v)
def classify(lam, tol=1e-9):
    if np.any(np.abs(lam) < tol):
        return "inconclusive"
    return "minimum" if np.all(lam > 0) else "maximum" if np.all(lam < 0) else "saddle"
for c in sorted(crit, key=lambda v: (v[0], v[1])):
    lam, vec = np.linalg.eigh(hess_c(c))
    print(f"({c[0]:+.4f}, {c[1]:+.4f}): f = {fc(c):+.4f}, eigenvalues {lam.round(3)} -> {classify(lam)}")
for name, Hd in (("x^4 + y^2 at origin", np.array([[0.0, 0.0], [0.0, 2.0]])), ("x^3 + y^2 at origin", np.array([[0.0, 0.0], [0.0, 2.0]]))):
    print(f"{name}: eigenvalues {np.linalg.eigvalsh(Hd)} -> {classify(np.linalg.eigvalsh(Hd))}")
minimum = [c for c in crit if classify(np.linalg.eigvalsh(hess_c(c))) == "minimum"][0]
lam, vec = np.linalg.eigh(hess_c(minimum))
X, Y = np.meshgrid(np.linspace(-2.2, 2.2, 300), np.linspace(-2.2, 2.2, 300))
fig, ax = plt.subplots(figsize=(5, 5))
ax.contour(X, Y, fc([X, Y]), levels=np.linspace(-6, 6, 25))
for k in range(2):
    ax.arrow(minimum[0], minimum[1], 0.5 * vec[0, k], 0.5 * vec[1, k], head_width=0.06, color=f"C{k + 3}")
for c in crit:
    ax.plot(c[0], c[1], "k.")
ax.set_aspect("equal")
plt.show()
```

```output
(-1.1805, -1.1805): f = +5.1863, eigenvalues [-8.083 -6.083] -> maximum
(-0.7908, +1.1241): f = -0.9630, eigenvalues [-4.831  6.831] -> saddle
(+0.8471, +0.8471): f = -3.1493, eigenvalues [4.083 6.083] -> minimum
(+1.1241, -0.7908): f = -0.9630, eigenvalues [-4.831  6.831] -> saddle
x^4 + y^2 at origin: eigenvalues [0. 2.] -> inconclusive
x^3 + y^2 at origin: eigenvalues [0. 2.] -> inconclusive
```

Newton's method finds four critical points. The one where both coordinates are positive has two positive eigenvalues, a minimum; the one where both are negative has two negative eigenvalues, a maximum; the other two have one eigenvalue of each sign, saddles. Near the minimum the contours are ellipses whose axes point along the Hessian's eigenvectors, here along the diagonals because the Hessian's diagonal entries are equal there. The two degenerate examples have identical Hessians at the origin, with eigenvalues 0 and 2, so the test cannot tell them apart; yet x⁴ + y² has a minimum there and x³ + y² does not (it is negative for small negative x). A zero eigenvalue means looking at higher derivatives, or at the function itself, in that direction.

## 3. Curvature of a surface

How much does a surface bend? For the graph z = f(x, y) at a point where the tangent plane is horizontal, the **principal curvatures** are the eigenvalues of the Hessian, and the **principal directions** are its eigenvectors: the surface bends most along one and least along the other, which are always perpendicular. Their product, the **Gaussian curvature** K = det H, is positive for a cap or a bowl, negative for a saddle, and zero for a surface that can be unrolled flat, such as a cylinder. Away from a horizontal point the formula needs a correction for the tilt: K = det H / (1 + |∇f|²)².

A sphere of radius R has K = 1/R² at every point. The demo checks the general formula on the upper hemisphere z = √(R² − x² − y²) at several points, including steeply tilted ones where the correction is large, and on a cylinder and a saddle.

::: math
\[ K = \frac{f_{xx}f_{yy} - f_{xy}^2}{(1 + f_x^2 + f_y^2)^2}, \qquad \text{sphere: } K = \frac1{R^2}; \quad \text{cylinder } z = \sqrt{R^2 - x^2}: K = 0; \quad z = xy: K < 0 \]
In code: numerical gradients and Hessians of the hemisphere of radius 2 at (0, 0), (1, 0.5) and (1.6, 0.8); compute det H alone and the corrected K; then K for the cylinder z = √(4 − x²) and the saddle z = xy at a few points.
:::

Predict before running: at a steep point of the hemisphere, will det H alone be bigger or smaller than the true curvature 1/R² = 0.25?

```python type
R = 2.0
sphere = lambda v: math.sqrt(R ** 2 - v[0] ** 2 - v[1] ** 2)
cylinder = lambda v: math.sqrt(R ** 2 - v[0] ** 2)
saddle = lambda v: v[0] * v[1]
def gauss_K(fun, pt):
    gr = num_grad(fun, pt)
    Hs = num_hessian(fun, pt, h=1e-4)
    return np.linalg.det(Hs), np.linalg.det(Hs) / (1 + gr @ gr) ** 2, np.linalg.eigvalsh(Hs)
rows = []
for name, fun, pts in (("sphere R=2", sphere, [(0.0, 0.0), (1.0, 0.5), (1.6, 0.8)]), ("cylinder", cylinder, [(0.0, 0.3), (1.5, -1.0)]), ("saddle xy", saddle, [(0.0, 0.0), (1.0, 2.0)])):
    for pt in pts:
        dH, K, lam = gauss_K(fun, np.array(pt))
        rows.append({"surface": name, "point": pt, "det H": dH, "K corrected": K, "Hessian eigenvalues": np.round(lam, 3)})
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.4f}"))
```

```output
   surface       point   det H  K corrected Hessian eigenvalues
sphere R=2  (0.0, 0.0)  0.2500       0.2500        [-0.5, -0.5]
sphere R=2  (1.0, 0.5)  0.5289       0.2500    [-0.877, -0.603]
sphere R=2  (1.6, 0.8)  6.2500       0.2500     [-5.59, -1.118]
  cylinder  (0.0, 0.3)  0.0000       0.0000         [-0.5, 0.0]
  cylinder (1.5, -1.0)  0.0000       0.0000       [-1.728, 0.0]
 saddle xy  (0.0, 0.0) -1.0000      -1.0000         [-1.0, 1.0]
 saddle xy  (1.0, 2.0) -1.0000      -0.0278         [-1.0, 1.0]
```

At the top of the hemisphere, where the tangent plane is horizontal, det H alone is already 0.25 = 1/R², and the eigenvalues, both −0.5, are the principal curvatures, −1/R each (negative because the cap bends downwards). Away from the top, det H alone grows rapidly, to many times the true value at the steep point, because the graph's height changes fast there; the tilt correction brings K back to 0.25 at every point, as it must for a sphere. The cylinder has K = 0 everywhere: one principal curvature is zero, along its straight rulings. The saddle has negative K, most negative at the origin. Gaussian curvature is a property of the surface itself, independent of how it is tilted or which coordinates describe it, which is the content of Gauss's *theorema egregium*.

## 4. The condition number and gradient descent

Gradient descent on a quadratic bowl f = ½ xᵀ H x converges at a rate set by the Hessian's eigenvalues. With the best fixed step 2/(λ_max + λ_min), the error shrinks each step by the factor (κ − 1)/(κ + 1), where κ = λ_max / λ_min is the **condition number**. A round bowl (κ = 1) is solved in one step; a long narrow valley (large κ) makes gradient descent zigzag across the valley while creeping along it, needing a number of steps roughly proportional to κ.

The Rosenbrock function f = (1 − x)² + 100 (y − x²)², a standard test problem, has its minimum at (1, 1) at the bottom of a curved, narrow valley. Its Hessian there has a condition number of about 2,500, which explains its reputation.

::: math
\[ \kappa = \frac{\lambda_{\max}}{\lambda_{\min}}, \qquad |x_k - x^*| \le \Big(\frac{\kappa - 1}{\kappa + 1}\Big)^k |x_0 - x^*|, \qquad \text{steps to reduce error by } 10^{-6} \approx \frac{\kappa}{2}\ln 10^6 \]
In code: quadratic bowls with eigenvalues (1, κ) for κ = 1, 10, 100, 1000: run gradient descent with the optimal step and count steps until the error falls below 10⁻⁶ of its start, against the predicted count; then compute the Hessian of the Rosenbrock function at (1, 1) and its condition number.
:::

Predict before running: how many more steps will κ = 1000 need than κ = 10?

```python type
rows = []
for kappa in (1, 10, 100, 1000):
    Hq = np.diag([1.0, float(kappa)])
    step = 2 / (1 + kappa)
    x = np.array([1.0, 1.0])
    start = np.linalg.norm(x)
    k = 0
    while np.linalg.norm(x) > 1e-6 * start and k < 100000:
        x = x - step * (Hq @ x)
        k += 1
    rate = (kappa - 1) / (kappa + 1)
    predicted = 1 if kappa == 1 else math.ceil(math.log(1e-6) / math.log(rate))
    rows.append({"kappa": kappa, "steps taken": k, "predicted bound": predicted})
print(pd.DataFrame(rows).to_string(index=False))
rosen = lambda v: (1 - v[0]) ** 2 + 100 * (v[1] - v[0] ** 2) ** 2
Hr = num_hessian(rosen, np.array([1.0, 1.0]))
lam_r = np.linalg.eigvalsh(Hr)
print(f"Rosenbrock Hessian at (1, 1):\n{Hr.round(3)}\neigenvalues {lam_r.round(4)}, condition number {lam_r[-1] / lam_r[0]:.0f}")
```

```output
 kappa  steps taken  predicted bound
     1            1                1
    10           69               69
   100          691              691
  1000         6908             6908
Rosenbrock Hessian at (1, 1):
[[ 802. -400.]
 [-400.  200.]]
eigenvalues [3.9940000e-01 1.0016006e+03], condition number 2508
```

The round bowl is solved in a single step. Each tenfold increase in the condition number multiplies the number of steps by about ten, from 69 at κ = 10 to 6,908 at κ = 1000, exactly the predicted count, because on a quadratic with the optimal step the bound is achieved. The Rosenbrock function's Hessian at its minimum has eigenvalues of about 0.4 and 1,000, a condition number of roughly 2,500: steps large enough to make progress along the valley floor overshoot across it. This is why plain gradient descent struggles on such problems, and why the methods of the coming lessons, momentum, adaptive steps and Newton's method, all aim in different ways to undo the Hessian's stretching.

::: challenge Classify from the Hessian [medium]
Write `second_derivative_test(H, tol=1e-9)` returning "minimum", "maximum", "saddle" or "inconclusive" for a symmetric Hessian at a critical point, using its eigenvalues (`np.linalg.eigvalsh`): inconclusive if any eigenvalue is within `tol` of zero.
```python starter
def second_derivative_test(H, tol=1e-9):
    H = np.asarray(H, float)
    return "minimum" if H[0, 0] > 0 else "maximum"
```
```python solution
def second_derivative_test(H, tol=1e-9):
    lam = np.linalg.eigvalsh(np.asarray(H, float))
    if np.any(np.abs(lam) < tol):
        return "inconclusive"
    if np.all(lam > 0):
        return "minimum"
    if np.all(lam < 0):
        return "maximum"
    return "saddle"
```
```python test
assert second_derivative_test([[2, 3], [3, 2]]) == "saddle", "Positive diagonal but eigenvalues 5 and -1."
assert second_derivative_test(Hr) == "minimum", "Rosenbrock's minimum."
assert second_derivative_test(-np.eye(3)) == "maximum", "Three negative eigenvalues."
assert second_derivative_test([[1, 1], [1, 1]]) == "inconclusive", "A zero eigenvalue."
"SUCCESS: You applied the second-derivative test with eigenvalues."
```
Hint: Positive diagonal entries do not guarantee a minimum; check the signs of all eigenvalues.
:::

## 5. Hessians too big to form

A function of 10,000 variables has a Hessian with 100 million entries; a neural network with a million weights has a trillion. Yet many uses of the Hessian need only its product with a vector, H v, and that can be computed without ever forming H: it is the directional derivative of the gradient, H v ≈ (∇f(x + h v) − ∇f(x − h v)) / 2h, costing two gradient evaluations. (Automatic differentiation can compute it exactly at similar cost.)

With Hessian-vector products alone, **power iteration** finds the largest eigenvalue: repeatedly multiply a vector by H and normalise, and the vector turns towards the top eigenvector while the growth factor converges to λ_max. In machine learning, this largest eigenvalue, the **sharpness**, limits the stable step size of gradient descent to 2 / λ_max.

::: math
\[ Hv \approx \frac{\nabla f(x + hv) - \nabla f(x - hv)}{2h}, \qquad v_{k+1} = \frac{H v_k}{|H v_k|}, \quad \lambda_{\max} \approx v_k^{\mathsf T} H v_k \]
In code: a regularised logistic-regression loss in 200 dimensions with an analytic gradient; Hessian-vector products by differencing the gradient; 100 power-iteration steps; compare λ_max with the eigenvalue of the explicitly formed 200 × 200 Hessian, and count gradient evaluations; then check that gradient descent with step just below 2/λ_max is stable and just above it diverges on the quadratic model.
:::

Predict before running: how many gradient evaluations does the power iteration use, compared with forming the Hessian column by column?

```python type
rng = np.random.default_rng(202)
n_obs, n_par = 500, 200
Xd = rng.normal(0, 1, (n_obs, n_par)) * np.linspace(0.2, 2.0, n_par)
yd = (rng.random(n_obs) < 0.5).astype(float)
lam_reg = 0.1
def sigmoid(z):
    return 1 / (1 + np.exp(-z))
def grad_loss(w):
    return Xd.T @ (sigmoid(Xd @ w) - yd) / n_obs + lam_reg * w
w0 = rng.normal(0, 0.1, n_par)
grad_calls = 0
def hvp(v, h=1e-5):
    global grad_calls
    grad_calls += 2
    return (grad_loss(w0 + h * v) - grad_loss(w0 - h * v)) / (2 * h)
v = rng.normal(size=n_par); v /= np.linalg.norm(v)
for _ in range(100):
    Hv = hvp(v)
    lam_est = v @ Hv
    v = Hv / np.linalg.norm(Hv)
s = sigmoid(Xd @ w0)
H_full = Xd.T @ (Xd * (s * (1 - s))[:, None]) / n_obs + lam_reg * np.eye(n_par)
eig = np.linalg.eigvalsh(H_full)
print(f"power iteration: lambda_max = {lam_est:.6f} using {grad_calls} gradient evaluations")
print(f"explicit Hessian: lambda_max = {eig[-1]:.6f}, lambda_min = {eig[0]:.4f}, condition number {eig[-1] / eig[0]:.1f}; forming it by differences would need {2 * n_par} gradient evaluations")
for factor in (0.99, 1.01):
    eta = factor * 2 / eig[-1]
    d = rng.normal(size=n_par)
    for _ in range(2000):
        d = d - eta * (H_full @ d)
    print(f"gradient descent on the quadratic model with step {factor} x 2/lambda_max: final |d| = {np.linalg.norm(d):.3e}")
```

```output
power iteration: lambda_max = 1.176018 using 200 gradient evaluations
explicit Hessian: lambda_max = 1.176054, lambda_min = 0.1030, condition number 11.4; forming it by differences would need 400 gradient evaluations
gradient descent on the quadratic model with step 0.99 x 2/lambda_max: final |d| = 2.685e-18
gradient descent on the quadratic model with step 1.01 x 2/lambda_max: final |d| = 8.173e+16
```

Power iteration finds the largest eigenvalue to several digits, matching the eigenvalue of the explicitly formed Hessian, using 200 gradient evaluations, half the 400 needed to form the 200 × 200 Hessian column by column. The saving grows with the dimension: power iteration's cost does not depend on n, while forming the Hessian needs 2n evaluations and n² memory, so for a million parameters only the product method is possible. (Convergence speed depends on the gap between the top two eigenvalues, and here 100 steps were plenty.) The stability test confirms the role of λ_max: with a step 1% below 2/λ_max gradient descent on the quadratic model shrinks the error, and 1% above it the component along the top eigenvector grows without bound.

## Reference: Hessians and curvature

- Hᵢⱼ = ∂²f/∂xᵢ∂xⱼ, symmetric; f(x + δ) ≈ f + ∇f·δ + ½ δᵀHδ, error O(|δ|³).
- Second-derivative test: eigenvalues all positive ⇒ minimum, all negative ⇒ maximum, mixed ⇒ saddle, any zero ⇒ inconclusive.
- Eigenvectors of H are the principal axes of contours and the principal directions of a surface.
- Gaussian curvature of z = f(x, y): K = det H / (1 + |∇f|²)²; sphere 1/R², cylinder 0, saddle negative.
- Condition number κ = λ_max/λ_min; gradient descent needs about κ steps per digit of accuracy; Rosenbrock κ ≈ 2,500.
- Hessian-vector products from two gradients; power iteration gives λ_max; stable step size < 2/λ_max.

As a transfer task, find and classify all critical points of f(x, y) = (x² + y² − 1)² + 0.3x, a "Mexican hat" tilted slightly to one side. Plot the contours, mark each critical point with its type, draw the Hessian's eigenvectors at the minimum, and compute the condition number there. Then run gradient descent from several starting points with the largest stable step size and explain, from the eigenvalues, why some runs converge slowly around the rim. The next lesson puts these ideas to work in finding minima: unconstrained optimisation.
