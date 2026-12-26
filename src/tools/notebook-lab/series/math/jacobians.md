# Jacobians in depth

When a function takes several inputs to several outputs, its derivative is not a number or a vector but a matrix: the **Jacobian** J, whose entry in row i and column j is ∂fᵢ/∂xⱼ. [The Jacobian: how outputs follow inputs](#/notebook-lab?lesson=math-the-jacobian) met it through a robot arm, as the matrix that turns small joint movements into small hand movements. This lesson treats it as the central object of multivariable calculus, the best linear approximation f(x + δ) ≈ f(x) + J δ, and studies what its parts mean.

Its **determinant** measures how the map stretches area or volume locally, and its sign says whether the map flips orientation. That one fact gives the change-of-variables rule for probability densities, from which the Box–Muller method for generating normal random numbers falls out. The chain rule of the [previous lesson](#/notebook-lab?lesson=math-multivariable-chain-rule) becomes matrix multiplication, and inverting a map inverts its Jacobian. The Jacobian's **eigenvalues** at an equilibrium of a dynamical system decide whether the equilibrium is stable. And large Jacobians are usually **sparse**, which lets a whole Jacobian be estimated from a handful of function evaluations.

Prerequisites: [the Jacobian](#/notebook-lab?lesson=math-the-jacobian), [the multivariable chain rule](#/notebook-lab?lesson=math-multivariable-chain-rule), [determinants](#/notebook-lab?lesson=math-determinants) and [eigenvalues](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. The determinant as local area scaling

A linear map with matrix A sends the unit square to a parallelogram of area |det A|. A nonlinear map is approximately linear near each point, with matrix J, so it sends a tiny square of area ε² near that point to a tiny, nearly parallelogram-shaped region of area about |det J| ε². The **Jacobian determinant** is the local area magnification factor. If det J is negative, the map reverses orientation: a square traversed anticlockwise is traversed clockwise after the map.

For polar coordinates, (r, θ) ↦ (r cos θ, r sin θ), the Jacobian determinant is r: a small rectangle dr × dθ in the (r, θ) plane becomes a curved patch of area r dr dθ, which is why r appears in polar integrals. The demo maps tiny squares through polar coordinates and through a less familiar nonlinear map, measures the images' areas with the shoelace formula, and compares them with |det J|.

::: math
\[ J = \begin{pmatrix} \partial f_1/\partial x & \partial f_1/\partial y \\ \partial f_2/\partial x & \partial f_2/\partial y \end{pmatrix}, \qquad \text{area}\big(f(\text{square of side } \varepsilon)\big) \approx |\det J|\,\varepsilon^2; \qquad \det J_{\text{polar}} = r \]
In code: map the boundary of a square of side 10⁻³ (400 points) through polar coordinates at r = 0.5, 2 and 5, and through g(x, y) = (x² − y², 2xy) at several points; compute the image area by the shoelace formula, divide by ε², and compare with |det J|; record the orientation.
:::

Predict before running: the map g(x, y) = (x² − y², 2xy) is squaring as complex numbers. What is its area magnification at the point (1, 1)?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

def num_jacobian(F, x, h=1e-6):
    x = np.asarray(x, float)
    f0 = np.asarray(F(x), float)
    J = np.zeros((len(f0), len(x)))
    for j in range(len(x)):
        e = np.zeros_like(x); e[j] = h
        J[:, j] = (np.asarray(F(x + e)) - np.asarray(F(x - e))) / (2 * h)
    return J
def signed_area(pts):
    x, y = pts[:, 0], pts[:, 1]
    return 0.5 * (np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))
def square_boundary(c, eps, m=100):
    s = np.linspace(0, 1, m, endpoint=False)
    x0, y0 = c[0] - eps / 2, c[1] - eps / 2
    edges = [np.column_stack([x0 + eps * s, y0 + 0 * s]), np.column_stack([x0 + eps + 0 * s, y0 + eps * s]),
             np.column_stack([x0 + eps * (1 - s), y0 + eps + 0 * s]), np.column_stack([x0 + 0 * s, y0 + eps * (1 - s)])]
    return np.vstack(edges)
polar = lambda v: np.array([v[0] * np.cos(v[1]), v[0] * np.sin(v[1])])
square_map = lambda v: np.array([v[0] ** 2 - v[1] ** 2, 2 * v[0] * v[1]])
flip_map = lambda v: np.array([v[1] + 0.3 * v[0] ** 2, v[0]])
eps = 1e-3
rows = []
for name, F, pts in (("polar", polar, [(0.5, 0.3), (2.0, 1.0), (5.0, 2.0)]), ("z^2", square_map, [(1.0, 1.0), (0.5, 0.0), (2.0, -1.0)]), ("swap-ish", flip_map, [(1.0, 0.0)])):
    for c in pts:
        img = np.array([F(p) for p in square_boundary(c, eps)])
        ratio = signed_area(img) / eps ** 2
        det = np.linalg.det(num_jacobian(F, c))
        rows.append({"map": name, "point": c, "image area / eps^2": ratio, "det J": det, "orientation": "kept" if ratio > 0 else "reversed"})
print(pd.DataFrame(rows).round(4).to_string(index=False))
```

```output
     map       point  image area / eps^2  det J orientation
   polar  (0.5, 0.3)                 0.5    0.5        kept
   polar  (2.0, 1.0)                 2.0    2.0        kept
   polar  (5.0, 2.0)                 5.0    5.0        kept
     z^2  (1.0, 1.0)                 8.0    8.0        kept
     z^2  (0.5, 0.0)                 1.0    1.0        kept
     z^2 (2.0, -1.0)                20.0   20.0        kept
swap-ish  (1.0, 0.0)                -1.0   -1.0    reversed
```

In every case the area of the tiny square's image, divided by the square's area, equals the Jacobian determinant. For polar coordinates the factor is r: 0.5, 2 and 5, whatever the angle. For complex squaring the factor is 4(x² + y²) = 4|z|², which is 8 at (1, 1): the complex derivative of z² is 2z, so near any point the map rotates and stretches lengths by 2|z| in every direction, and areas grow by (2|z|)². The third map nearly swaps x and y, which reverses orientation: its determinant is negative, and the signed area of the image comes out negative too, because the image of the anticlockwise boundary runs clockwise.

::: challenge Numerical Jacobian determinant [easy]
Write `jac_det(F, point, h=1e-6)` returning the determinant of the Jacobian of `F` (a function from a 1-D array to a 1-D array of the same length) at `point`, using central differences for each column.
```python starter
def jac_det(F, point, h=1e-6):
    p = np.asarray(point, float)
    return float(np.prod(np.diag(np.outer(F(p), p))))
```
```python solution
def jac_det(F, point, h=1e-6):
    p = np.asarray(point, float)
    n = len(p)
    J = np.zeros((n, n))
    for j in range(n):
        e = np.zeros(n); e[j] = h
        J[:, j] = (np.asarray(F(p + e)) - np.asarray(F(p - e))) / (2 * h)
    return float(np.linalg.det(J))
```
```python test
assert abs(jac_det(polar, [3.0, 0.4]) - 3.0) < 1e-6, "Polar: det J = r."
_sph = lambda v: np.array([v[0] * np.sin(v[1]) * np.cos(v[2]), v[0] * np.sin(v[1]) * np.sin(v[2]), v[0] * np.cos(v[1])])
assert abs(jac_det(_sph, [2.0, 0.7, 1.1]) - 4.0 * math.sin(0.7)) < 1e-6, "Spherical: r^2 sin(phi)."
assert abs(jac_det(flip_map, [1.0, 0.0]) + 1.0) < 1e-6, "Orientation-reversing map."
"SUCCESS: You computed Jacobian determinants numerically."
```
Hint: Build the Jacobian column by column, perturbing one coordinate at a time, then call `np.linalg.det`.
:::

## 2. Changing variables in probability: Box–Muller

If a random point X has density p_X and Y = g(X) for an invertible, differentiable map g, probability is conserved: the probability in a tiny region around x equals the probability in its image around y. Since the image's area is |det J| times larger, the density must be |det J| times smaller: p_Y(y) = p_X(x) / |det J_g(x)|. This rule is how densities transform, and it is the basis of normalising flows in machine learning.

The **Box–Muller transform** runs this in reverse to make normal random numbers from uniform ones. Two independent standard normals Z₁, Z₂ have joint density e^{−(z₁² + z₂²)/2} / 2π, which depends only on the radius. In polar form, the angle is uniform on [0, 2π), and R²/2 is exponential with mean 1, so R = √(−2 log U₁) with U₁ uniform. Setting Z₁ = R cos(2πU₂), Z₂ = R sin(2πU₂) therefore produces two independent standard normals. The Jacobian determinant of the map from (u₁, u₂) to (z₁, z₂) is exactly the reciprocal of the normal density, which is what makes uniform inputs come out normal.

::: math
\[ p_Y(y) = \frac{p_X(x)}{|\det J_g(x)|}; \qquad z_1 = \sqrt{-2\ln u_1}\cos 2\pi u_2,\ z_2 = \sqrt{-2\ln u_1}\sin 2\pi u_2, \quad |\det J| = \frac{2\pi}{u_1} = \frac{1}{\varphi(z_1)\varphi(z_2)} \]
In code: check numerically that |det J| of the Box–Muller map equals 1/(φ(z₁)φ(z₂)) at a few points; generate 200,000 pairs and test them against the standard normal with the KS test, check their correlation, and compare a histogram with the normal density.
:::

Predict before running: will Z₁ and Z₂, computed from the same two uniforms, be correlated?

```python type
def box_muller(u):
    r = np.sqrt(-2 * np.log(u[0]))
    return np.array([r * np.cos(2 * np.pi * u[1]), r * np.sin(2 * np.pi * u[1])])
for u in ([0.3, 0.1], [0.8, 0.65], [0.05, 0.9]):
    z = box_muller(np.array(u))
    det = abs(np.linalg.det(num_jacobian(box_muller, u, h=1e-7)))
    print(f"u = {u}: z = ({z[0]:+.4f}, {z[1]:+.4f}); |det J| = {det:.5f}; 1/(phi(z1) phi(z2)) = {1 / (stats.norm.pdf(z[0]) * stats.norm.pdf(z[1])):.5f}")
rng = np.random.default_rng(201)
U = rng.random((2, 200_000))
Z = box_muller(U)
for i in (0, 1):
    print(f"Z{i + 1}: mean {Z[i].mean():+.4f}, sd {Z[i].std():.4f}, KS p-value vs N(0,1) {stats.kstest(Z[i], 'norm').pvalue:.3f}")
print(f"correlation of Z1 and Z2: {np.corrcoef(Z[0], Z[1])[0, 1]:+.4f}; correlation of Z1^2 and Z2^2: {np.corrcoef(Z[0] ** 2, Z[1] ** 2)[0, 1]:+.4f}")
grid = np.linspace(-4, 4, 200)
plt.hist(Z[0], bins=80, density=True, alpha=0.6)
plt.plot(grid, stats.norm.pdf(grid), "k")
plt.xlabel("z1")
plt.show()
```

```output
u = [0.3, 0.1]: z = (+1.2554, +0.9121); |det J| = 20.94395; 1/(phi(z1) phi(z2)) = 20.94395
u = [0.8, 0.65]: z = (-0.3927, -0.5405); |det J| = 7.85398; 1/(phi(z1) phi(z2)) = 7.85398
u = [0.05, 0.9]: z = (+1.9803, -1.4387); |det J| = 125.66371; 1/(phi(z1) phi(z2)) = 125.66371
Z1: mean +0.0009, sd 1.0006, KS p-value vs N(0,1) 0.691
Z2: mean -0.0021, sd 0.9999, KS p-value vs N(0,1) 0.126
correlation of Z1 and Z2: -0.0037; correlation of Z1^2 and Z2^2: -0.0000
```

At every test point the numerical Jacobian determinant of the Box–Muller map equals 1/(φ(z₁)φ(z₂)), so the density of the output is 1 / |det J| = φ(z₁)φ(z₂): two independent standard normals. The simulation agrees: means near 0, standard deviations near 1, KS tests that find no departure from normality, and the histogram follows the bell curve. Although both outputs are computed from the same two uniforms, they are uncorrelated, and even their squares are uncorrelated, consistent with true independence, which the factorised density guarantees. The Jacobian turned a geometric fact about polar coordinates into a random number generator.

## 3. Composition and inversion

The chain rule for vector functions is matrix multiplication: if h = f ∘ g, then J_h(x) = J_f(g(x)) J_g(x). Taking determinants, local area factors multiply, as they should when one stretch follows another. Applying this to f ∘ f⁻¹ = identity gives the **inverse function rule**: the Jacobian of the inverse map is the inverse of the Jacobian, J_{f⁻¹}(f(x)) = J_f(x)⁻¹. The **inverse function theorem** adds the converse: wherever det J ≠ 0, a smooth map has a smooth local inverse. Where det J = 0, as at the singular poses of the robot arm, it may not.

::: math
\[ J_{f\circ g}(x) = J_f\big(g(x)\big)\,J_g(x), \qquad \det J_{f\circ g} = \det J_f\cdot\det J_g, \qquad J_{f^{-1}}\big(f(x)\big) = J_f(x)^{-1} \]
In code: with g = polar coordinates and f = complex squaring, compare the numerical Jacobian of f ∘ g with the product of the two Jacobians; compute the Jacobian of the Cartesian-to-polar map (r = √(x² + y²), θ = atan2(y, x)) numerically and compare it with the inverse of the polar Jacobian.
:::

Predict before running: squaring a complex number in polar form doubles its angle and squares its radius. What is det J of f ∘ g at r = 1.5?

```python type
compose = lambda v: square_map(polar(v))
v0 = np.array([1.5, 0.6])
J_comp = num_jacobian(compose, v0)
J_prod = num_jacobian(square_map, polar(v0)) @ num_jacobian(polar, v0)
print("J of composition:\n", J_comp.round(6))
print("product J_f(g(x)) J_g(x):\n", J_prod.round(6))
print(f"det of composition {np.linalg.det(J_comp):.6f} = det J_f {np.linalg.det(num_jacobian(square_map, polar(v0))):.6f} x det J_g {np.linalg.det(num_jacobian(polar, v0)):.6f}")
to_polar = lambda p: np.array([math.hypot(p[0], p[1]), math.atan2(p[1], p[0])])
J_inv_num = num_jacobian(to_polar, polar(v0))
print("Jacobian of the inverse map (numerical):\n", J_inv_num.round(6))
print("inverse of the polar Jacobian:\n", np.linalg.inv(num_jacobian(polar, v0)).round(6))
```

```output
J of composition:
 [[ 1.087073 -4.194176]
 [ 2.796117  1.63061 ]]
product J_f(g(x)) J_g(x):
 [[ 1.087073 -4.194176]
 [ 2.796117  1.63061 ]]
det of composition 13.500000 = det J_f 9.000000 x det J_g 1.500000
Jacobian of the inverse map (numerical):
 [[ 0.825336  0.564642]
 [-0.376428  0.550224]]
inverse of the polar Jacobian:
 [[ 0.825336  0.564642]
 [-0.376428  0.550224]]
```

The Jacobian of the composition equals the product of the Jacobians, entry by entry, and the determinants multiply: complex squaring has area factor 4r² = 9 at radius 1.5, polar coordinates have factor r = 1.5, and the composition has 13.5. The numerical Jacobian of the Cartesian-to-polar map is the matrix inverse of the polar Jacobian, as the inverse function rule says. This is often the easier way to get a Jacobian: differentiate the direction that has a simple formula, and invert the matrix.

## 4. Stability of equilibria

A system of differential equations x′ = F(x) is at **equilibrium** where F(x*) = 0. What happens to a small disturbance δ? Linearising, δ′ ≈ J(x*) δ, a linear system whose solutions are combinations of e^{λt} for the eigenvalues λ of the Jacobian. If every eigenvalue has negative real part, disturbances die out and the equilibrium is **stable**; if any has positive real part, some disturbances grow; complex eigenvalues mean the approach or departure spirals.

The demo uses a predator–prey model in which rabbits grow logistically and foxes eat them: x′ = x(1 − x/K) − xy, y′ = −0.5y + 0.4xy. Its equilibria are no animals, rabbits only at carrying capacity, and a coexistence point. The Jacobian's eigenvalues at each predict the behaviour, which a simulation confirms.

::: math
\[ \delta' \approx J(x^*)\,\delta, \qquad \delta(t) = \sum_k c_k e^{\lambda_k t} v_k: \ \max_k \operatorname{Re}\lambda_k < 0 \Rightarrow \text{stable}; \ \operatorname{Im}\lambda_k \ne 0 \Rightarrow \text{spiral} \]
In code: K = 5; find the three equilibria; compute the Jacobian at each numerically and its eigenvalues; then simulate from a point near the coexistence equilibrium with a simple RK4 integrator and measure how fast the disturbance decays, compared with the real part of the eigenvalues.
:::

Predict before running: will rabbits and foxes settle down to a steady coexistence, or cycle forever?

```python type
K_cap = 5.0
def F_pp(v):
    x, y = v
    return np.array([x * (1 - x / K_cap) - x * y, -0.5 * y + 0.4 * x * y])
x_star = 0.5 / 0.4
y_star = 1 - x_star / K_cap
equilibria = {"extinction": (0.0, 0.0), "rabbits only": (K_cap, 0.0), "coexistence": (x_star, y_star)}
for name, e in equilibria.items():
    J = num_jacobian(F_pp, e)
    lam = np.linalg.eigvals(J)
    verdict = "stable" if np.all(lam.real < 0) else "unstable"
    kind = "spiral" if np.any(np.abs(lam.imag) > 1e-9) else "node/saddle"
    print(f"{name:12s} at ({e[0]:.3f}, {e[1]:.3f}): eigenvalues {np.round(lam, 4)} -> {verdict}, {kind}")
def rk4(F, v, dt, steps):
    out = [v]
    for _ in range(steps):
        k1 = F(v); k2 = F(v + dt / 2 * k1); k3 = F(v + dt / 2 * k2); k4 = F(v + dt * k3)
        v = v + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        out.append(v)
    return np.array(out)
traj = rk4(F_pp, np.array([x_star + 0.3, y_star - 0.1]), 0.01, 6000)
tt = np.arange(len(traj)) * 0.01
dev = np.linalg.norm(traj - np.array([x_star, y_star]), axis=1)
lam_c = np.linalg.eigvals(num_jacobian(F_pp, (x_star, y_star)))
i1, i2 = np.searchsorted(tt, 10), np.searchsorted(tt, 40)
slope = (np.log(dev[i2 - 200:i2 + 200].max()) - np.log(dev[i1 - 200:i1 + 200].max())) / (tt[i2] - tt[i1])
print(f"simulated decay rate of the disturbance envelope: {slope:.4f}; eigenvalue real part {lam_c.real[0]:.4f}")
fig, ax = plt.subplots(1, 2, figsize=(10, 3.5))
ax[0].plot(tt, traj[:, 0], label="rabbits"); ax[0].plot(tt, traj[:, 1], label="foxes"); ax[0].legend(); ax[0].set_xlabel("t")
ax[1].plot(traj[:, 0], traj[:, 1]); ax[1].plot(x_star, y_star, "k*"); ax[1].set_xlabel("rabbits"); ax[1].set_ylabel("foxes")
plt.show()
```

```output
extinction   at (0.000, 0.000): eigenvalues [ 1.  -0.5] -> unstable, node/saddle
rabbits only at (5.000, 0.000): eigenvalues [-1.   1.5] -> unstable, node/saddle
coexistence  at (1.250, 0.750): eigenvalues [-0.125+0.5995j -0.125-0.5995j] -> stable, spiral
simulated decay rate of the disturbance envelope: -0.1159; eigenvalue real part -0.1250
```

The extinction equilibrium is a saddle (one positive and one negative eigenvalue): a few rabbits multiply, so it is unstable. The rabbits-only equilibrium is also unstable, because a few foxes would find plenty of food and their population would grow. The coexistence equilibrium has a pair of complex eigenvalues with negative real part: disturbances spiral inward. The simulation shows damped oscillations of rabbits and foxes, a spiral in the phase plane converging on the equilibrium, and the envelope of the disturbance decays at the rate given by the real part of the eigenvalues, while the imaginary part sets the period of the oscillation. Without the logistic limit on rabbits (K infinite), the real part would be zero and the cycles would never damp.

::: challenge Classify an equilibrium [medium]
Write `classify_equilibrium(J)` for a 2×2 Jacobian, returning one of "stable spiral", "unstable spiral", "stable node", "unstable node" or "saddle", from its eigenvalues: complex eigenvalues give a spiral (stable if the real part is negative); real eigenvalues of opposite signs give a saddle; both negative a stable node, both positive an unstable node.
```python starter
def classify_equilibrium(J):
    return "stable node" if np.trace(J) < 0 else "unstable node"
```
```python solution
def classify_equilibrium(J):
    lam = np.linalg.eigvals(np.asarray(J, float))
    if np.any(np.abs(lam.imag) > 1e-12):
        return "stable spiral" if lam.real[0] < 0 else "unstable spiral"
    a, b = sorted(lam.real)
    if a < 0 < b:
        return "saddle"
    return "stable node" if b < 0 else "unstable node"
```
```python test
assert classify_equilibrium(num_jacobian(F_pp, (x_star, y_star))) == "stable spiral", "Coexistence point."
assert classify_equilibrium(num_jacobian(F_pp, (0.0, 0.0))) == "saddle", "Extinction point."
assert classify_equilibrium([[-2, 0], [0, -0.5]]) == "stable node", "Two negative eigenvalues."
assert classify_equilibrium([[0.1, -1], [1, 0.1]]) == "unstable spiral", "Growing oscillation."
assert classify_equilibrium([[3, 1], [0, 2]]) == "unstable node", "Two positive eigenvalues."
"SUCCESS: You classified equilibria from the Jacobian."
```
Hint: Use `np.linalg.eigvals`; check for a nonzero imaginary part first, then compare the signs of the two real eigenvalues.
:::

## 5. Sparse Jacobians from few evaluations

Large systems have large Jacobians: a simulation of temperature at 1,000 points along a rod has a 1,000 × 1,000 Jacobian. Estimating it by finite differences column by column costs 1,000 extra evaluations of the whole system. But each point's equation involves only its neighbours, so the Jacobian is **tridiagonal**: all entries are zero except on three diagonals. Columns j and j + 3 never have a nonzero in the same row, so they can be perturbed *together* in one evaluation and their effects separated afterwards. Perturbing every third point at once, three evaluations recover the whole Jacobian. This trick, **Jacobian compression by graph colouring**, is used by every serious solver of large nonlinear systems.

::: math
\[ F_i(u) = u_{i-1} - 2u_i + u_{i+1} + \Delta x^2\,(e^{u_i} - 1) \implies \frac{\partial F_i}{\partial u_j} = 0 \text{ unless } |i - j| \le 1; \qquad \text{perturb } u + h\!\!\sum_{j \equiv c \bmod 3} e_j \text{ for } c = 0, 1, 2 \]
In code: a nonlinear system F(u) on 1,000 points; build the full Jacobian by 1,000 column differences, and by 3 coloured differences, reading each entry from the row where it is nonzero; compare the results and the number of function evaluations; then use the compressed Jacobian for a Newton step.
:::

Predict before running: how many evaluations of F do three colours need, compared with the plain approach?

```python type
N = 1000
dx = 1.0 / (N + 1)
def F_sys(u):
    up = np.concatenate([[0.0], u, [0.0]])
    return up[:-2] - 2 * up[1:-1] + up[2:] + dx ** 2 * (np.exp(u) - 1) + dx ** 2 * 1.0
u0 = 0.1 * np.sin(np.linspace(0, np.pi, N))
f0 = F_sys(u0)
h = 1e-7
calls = 0
J_full = np.zeros((N, N))
for j in range(N):
    e = np.zeros(N); e[j] = h
    J_full[:, j] = (F_sys(u0 + e) - f0) / h
    calls += 1
plain_calls = calls
J_col = np.zeros((N, N))
calls = 0
for colour in range(3):
    e = np.zeros(N); e[colour::3] = h
    df = (F_sys(u0 + e) - f0) / h
    calls += 1
    for j in range(colour, N, 3):
        for i in (j - 1, j, j + 1):
            if 0 <= i < N:
                J_col[i, j] = df[i]
print(f"plain finite differences: {plain_calls} evaluations; coloured: {calls} evaluations")
print(f"largest difference between the two Jacobians: {np.max(np.abs(J_full - J_col)):.2e}; nonzero entries {np.count_nonzero(np.abs(J_full) > 1e-12)} of {N * N}")
step = np.linalg.solve(J_col, -f0)
u1 = u0 + step
u2 = u1 + np.linalg.solve(J_col, -F_sys(u1))
print(f"|F| before Newton step {np.linalg.norm(f0):.3e}, after one step {np.linalg.norm(F_sys(u1)):.3e}, after a second step reusing the same Jacobian {np.linalg.norm(F_sys(u2)):.3e}")
```

```output
plain finite differences: 1000 evaluations; coloured: 3 evaluations
largest difference between the two Jacobians: 0.00e+00; nonzero entries 2998 of 1000000
|F| before Newton step 4.464e-04, after one step 2.004e-08, after a second step reusing the same Jacobian 9.478e-11
```

The coloured approach recovers the full 1,000 × 1,000 Jacobian from 3 evaluations instead of 1,000, and the two Jacobians agree exactly, because each nonzero entry comes from the same difference quotient either way; only about 3,000 of the million entries are nonzero. Used in Newton's method, the compressed Jacobian reduces the residual dramatically in one step. Reusing the same Jacobian for a second step still helps, though it no longer converges at Newton's full rate because the Jacobian is now slightly out of date. Structure, here sparsity from local interactions, is what makes large Jacobians affordable, and it is also why sparse linear solvers rather than dense ones are used to take the Newton step.

## Reference: Jacobians in depth

- J_ij = ∂fᵢ/∂xⱼ; f(x + δ) ≈ f(x) + J δ.
- |det J| is the local area (volume) scale factor; negative det J reverses orientation. Polar r, spherical r² sin φ.
- Densities transform as p_Y(y) = p_X(x) / |det J|; Box–Muller: √(−2 ln u₁)(cos 2πu₂, sin 2πu₂) gives independent normals.
- Composition: J_{f∘g} = J_f J_g; inverse: J_{f⁻¹} = J_f⁻¹; inverse function theorem where det J ≠ 0.
- Equilibrium stability: eigenvalues of J(x*); all real parts negative ⇒ stable; complex ⇒ spiral.
- Sparse Jacobians: perturb non-interacting columns together (colouring); tridiagonal needs 3 evaluations.

As a transfer task, take the map (u, v) ↦ (u cosh v, u sinh v) and compute its Jacobian determinant by hand and numerically. Use it to transform a uniform density on a rectangle of (u, v) values and check the result against a histogram of transformed random points. Then find the equilibria of the system x′ = y, y′ = −sin x − 0.2y (a damped pendulum), classify each with your function, and confirm by simulating from nearby starting points. The next lesson looks at second derivatives as a matrix: Hessians and curvature.
