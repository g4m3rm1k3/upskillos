# Triple integrals

A triple integral adds up a quantity spread through a solid: mass from density, charge from charge density, probability from a joint density of three random variables. It is built exactly like a double integral, from sums over small boxes, now with volume ΔV = Δx Δy Δz, and it is computed the same way, as iterated single integrals. What changes is that the bookkeeping grows: there are six orders of integration instead of two, the limits of the inner integrals can depend on both outer variables, and the number of boxes needed for a given accuracy grows as the cube of the number per side.

This lesson measures how midpoint sums converge in three dimensions, sets up limits for solids bounded by several surfaces, computes the inertia tensor of a solid and uses its principal axes to explain why a spinning book or phone tumbles about one axis but not the other two, finds probabilities for sums of three random variables, and ends with the reason Monte Carlo methods take over in high dimensions: the curse of dimensionality.

Prerequisites: [double integrals](#/notebook-lab?lesson=math-double-integrals), [polar, cylindrical and spherical coordinates](#/notebook-lab?lesson=math-change-of-variables) and [eigenvalues and eigenvectors](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. Sums over boxes

Divide the box [a₁, b₁] × [a₂, b₂] × [a₃, b₃] into n × n × n smaller boxes and add f at each box's centre times its volume. For a smooth f the error of this midpoint sum falls like 1/n², exactly as in one and two dimensions, so doubling n divides the error by about four. But doubling n multiplies the number of function evaluations by eight. In terms of the total number of evaluations N = n³, the error falls only like N^{−2/3}.

::: math
\[ \iiint_B f\,dV \approx \sum_{i,j,k} f(x_i, y_j, z_k)\,\Delta x\,\Delta y\,\Delta z, \qquad \text{error} \propto \frac{1}{n^2} = N^{-2/3} \]
In code: midpoint sums of f = xyz e^{−(x+y+z)} over the unit cube for n = 5, 10, 20, 40, with the exact value (1 − 2/e)³ (the integral factorises into three identical one-dimensional integrals), the error ratio between successive n, and the number of evaluations.
:::

Predict before running: going from n = 20 to n = 40, how many times more evaluations are needed, and by what factor does the error fall?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate

f = lambda x, y, z: x * y * z * np.exp(-(x + y + z))
exact = (1 - 2 / math.e) ** 3
rows, prev = [], None
for n in (5, 10, 20, 40):
    m = (np.arange(n) + 0.5) / n
    X, Y, Z = np.meshgrid(m, m, m, indexing="ij")
    approx = f(X, Y, Z).sum() / n ** 3
    err = abs(approx - exact)
    rows.append({"n": n, "evaluations": n ** 3, "midpoint sum": round(approx, 9), "error": f"{err:.2e}",
                 "error ratio": round(prev / err, 3) if prev else None})
    prev = err
print(f"exact value (1 - 2/e)^3 = {exact:.9f}")
print(pd.DataFrame(rows).to_string(index=False))
```

```output
exact value (1 - 2/e)^3 = 0.018450205
 n  evaluations  midpoint sum    error  error ratio
 5          125      0.018801 3.50e-04          NaN
10         1000      0.018538 8.74e-05        4.011
20         8000      0.018472 2.18e-05        4.003
40        64000      0.018456 5.46e-06        4.001
```

The midpoint sums converge to (1 − 2/e)³, and each doubling of n divides the error by almost exactly four, the 1/n² rate. But the evaluations go from 8,000 to 64,000, eight times as many. In one dimension, four times more accuracy costs twice the work; in three dimensions it costs eight times. For integrands that factorise, as this one does, it is far better to compute one single integral and cube it, and that kind of structure, or a coordinate system that matches the region, is what makes triple integrals practical.

::: challenge Midpoint sum over a box [easy]
Write `box_integral(f, bounds, n)` returning the midpoint approximation of the triple integral of f (vectorised, taking arrays X, Y, Z) over the box given by `bounds = [(a1, b1), (a2, b2), (a3, b3)]`, with n cells along each side.
```python starter
def box_integral(f, bounds, n):
    axes = [a + (b - a) * (np.arange(n) + 0.5) / n for a, b in bounds]
    X, Y, Z = np.meshgrid(*axes, indexing="ij")
    return float(f(X, Y, Z).sum() / n ** 3)
```
```python solution
def box_integral(f, bounds, n):
    axes = [a + (b - a) * (np.arange(n) + 0.5) / n for a, b in bounds]
    X, Y, Z = np.meshgrid(*axes, indexing="ij")
    vol = np.prod([(b - a) / n for a, b in bounds])
    return float(f(X, Y, Z).sum() * vol)
```
```python test
assert abs(box_integral(lambda X, Y, Z: np.ones_like(X), [(0, 2), (0, 3), (0, 4)], 4) - 24) < 1e-9, "Volume of a 2 by 3 by 4 box."
assert abs(box_integral(lambda X, Y, Z: X * Y * Z * np.exp(-(X + Y + Z)), [(0, 1)] * 3, 40) - (1 - 2 / np.e) ** 3) < 1e-5, "The demo integral."
assert abs(box_integral(lambda X, Y, Z: X ** 2 + Z, [(-1, 1), (0, 2), (1, 3)], 50) - (8 / 3 + 16)) < 1e-2, "A box that does not start at the origin."
"SUCCESS: You computed a triple midpoint sum."
```
Hint: Each small box has volume (b₁ − a₁)(b₂ − a₂)(b₃ − a₃)/n³; dividing by n³ alone is right only for the unit cube.
:::

## 2. Limits for solids

For a solid that is not a box, the innermost limits are surfaces z = g₁(x, y) to z = g₂(x, y), the middle limits are curves in the shadow of the solid on the xy-plane, and the outer limits are numbers. The method is always the same: pick an order, find the shadow, and read off where a vertical line through each shadow point enters and leaves the solid. Any of the six orders gives the same answer, but some give simpler limits.

The demo uses two solids. The **tetrahedron** x, y, z ≥ 0, x + y + z ≤ 1 has volume 1/6, and a classical formula gives ∭ x^a y^b z^c dV = a! b! c!/(a + b + c + 3)!. The **Steinmetz solid**, the intersection of the cylinders x² + y² ≤ 1 and x² + z² ≤ 1, appears in pipe joints: for each x, its cross-section is a square of side 2√(1 − x²), so its volume is ∫ 4(1 − x²) dx = 16/3, with no π at all.

::: math
\[ \text{tetrahedron: } \int_0^1\!\!\int_0^{1-x}\!\!\int_0^{1-x-y} f\,dz\,dy\,dx; \qquad \iiint x^a y^b z^c\,dV = \frac{a!\,b!\,c!}{(a+b+c+3)!}; \qquad V_{\text{Steinmetz}} = \int_{-1}^1 4(1 - x^2)\,dx = \frac{16}{3} \]
In code: the volume of the tetrahedron and ∭ x²y dV in two different orders with tplquad, against the formula; the Steinmetz volume by tplquad with limits for z and y that depend on x, and by Monte Carlo.
:::

Predict before running: is the Steinmetz solid's volume more or less than the volume of the unit ball, 4π/3 ≈ 4.19?

```python type
vol, _ = integrate.tplquad(lambda z, y, x: 1.0, 0, 1, 0, lambda x: 1 - x, 0, lambda x, y: 1 - x - y)
g1, _ = integrate.tplquad(lambda z, y, x: x * x * y, 0, 1, 0, lambda x: 1 - x, 0, lambda x, y: 1 - x - y)
g2, _ = integrate.tplquad(lambda x, y, z: x * x * y, 0, 1, 0, lambda z: 1 - z, 0, lambda z, y: 1 - z - y)
formula = math.factorial(2) * math.factorial(1) / math.factorial(2 + 1 + 3)
print(f"tetrahedron volume {vol:.10f} (1/6 = {1 / 6:.10f})")
print(f"integral of x^2 y: order dz dy dx {g1:.10f}, order dx dy dz {g2:.10f}, formula 2! 1! / 6! = {formula:.10f}")
S, _ = integrate.tplquad(lambda z, y, x: 1.0, -1, 1, lambda x: -math.sqrt(1 - x * x), lambda x: math.sqrt(1 - x * x),
                         lambda x, y: -math.sqrt(1 - x * x), lambda x, y: math.sqrt(1 - x * x))
rng = np.random.default_rng(214)
P = rng.uniform(-1, 1, (1_000_000, 3))
inside = (P[:, 0] ** 2 + P[:, 1] ** 2 <= 1) & (P[:, 0] ** 2 + P[:, 2] ** 2 <= 1)
print(f"Steinmetz solid: tplquad {S:.8f}, 16/3 = {16 / 3:.8f}, Monte Carlo {8 * inside.mean():.4f}; unit ball {4 * math.pi / 3:.4f}")
```

```output
tetrahedron volume 0.1666666667 (1/6 = 0.1666666667)
integral of x^2 y: order dz dy dx 0.0027777778, order dx dy dz 0.0027777778, formula 2! 1! / 6! = 0.0027777778
Steinmetz solid: tplquad 5.33333333, 16/3 = 5.33333333, Monte Carlo 5.3320; unit ball 4.1888
```

The tetrahedron's volume is 1/6 and the integral of x²y comes out the same, 1/360, in both orders, matching the factorial formula. The Steinmetz solid's volume is 16/3 ≈ 5.33, larger than the unit ball's 4.19 (the ball fits inside both cylinders, so it fits inside their intersection), and a million random points in the surrounding cube agree to three figures. Archimedes knew this result, without calculus, by comparing slices: each square cross-section is 4/π times the circular cross-section of the ball at the same x.

## 3. The inertia tensor and the tumbling book

How hard it is to spin a solid about an axis through its centre of mass depends on the axis. All that information is in the **inertia tensor**, a symmetric 3 × 3 matrix of triple integrals: diagonal entries like I_xx = ∭ (y² + z²) ρ dV and off-diagonal entries like I_xy = −∭ x y ρ dV. Its eigenvectors are the **principal axes** and its eigenvalues the **principal moments**.

The principal moments predict a famous effect. Spin a book (or a phone, or a tennis racket) about its longest or shortest axis and it spins steadily; spin it about the middle axis and it flips over as it spins. Euler's equations for a freely rotating body, I₁ω̇₁ = (I₂ − I₃)ω₂ω₃ and its two cyclic versions, show that small disturbances grow exponentially only about the axis with the middle moment. This is called the intermediate axis theorem, and astronauts have filmed it with a spinning wing nut.

::: math
\[ I = \iiint \rho\,\big(\lVert\mathbf r\rVert^2\,\mathrm{Id} - \mathbf r\mathbf r^{\mathsf T}\big)\,dV; \qquad \text{box } a\times b\times c: I_1 = \tfrac{M}{12}(b^2 + c^2); \qquad I_1\dot\omega_1 = (I_2 - I_3)\,\omega_2\omega_3 \text{ (and cyclic)} \]
In code: the inertia tensor of a 1 × 2 × 3 box rotated by a random rotation, estimated by Monte Carlo, with its eigenvalues compared with the box formulas; then integrate Euler's equations starting from a spin about each principal axis with a 0.1% disturbance, and report the largest fraction of the angular velocity that ever moves away from the starting axis.
:::

Predict before running: about which axis of the box, the one with the smallest, middle or largest moment, will the spin become unstable?

```python type
a_, b_, c_ = 1.0, 2.0, 3.0
Q, _ = np.linalg.qr(rng.normal(size=(3, 3)))
pts = rng.uniform(-0.5, 0.5, (400_000, 3)) * [a_, b_, c_] @ Q.T
M = a_ * b_ * c_
r2 = np.sum(pts ** 2, axis=1)
I_t = M * (np.mean(r2) * np.eye(3) - pts.T @ pts / len(pts))
evals, evecs = np.linalg.eigh(I_t)
exact = sorted([M * (b_ ** 2 + c_ ** 2) / 12, M * (a_ ** 2 + c_ ** 2) / 12, M * (a_ ** 2 + b_ ** 2) / 12])
print("inertia tensor of the rotated box (Monte Carlo):")
print(np.round(I_t, 3))
print(f"eigenvalues {np.round(evals, 3)}; box formulas {np.round(exact, 3)}")
print(f"smallest-moment axis vs the box's long side (rotated): |cos angle| = {abs(evecs[:, 0] @ Q[:, 2]):.4f}")
I1, I2, I3 = exact
def euler(t, w):
    return [(I2 - I3) * w[1] * w[2] / I1, (I3 - I1) * w[2] * w[0] / I2, (I1 - I2) * w[0] * w[1] / I3]
for k, name in enumerate(["smallest", "middle", "largest"]):
    w0 = np.full(3, 1e-3)
    w0[k] = 1.0
    sol = integrate.solve_ivp(euler, (0, 60), w0, rtol=1e-9, atol=1e-12, max_step=0.05)
    off = np.sqrt(np.sum(np.delete(sol.y, k, axis=0) ** 2, axis=0)) / np.linalg.norm(sol.y, axis=0)
    flips = np.sum(np.diff(np.sign(sol.y[k])) != 0)
    print(f"spin about the {name}-moment axis: largest off-axis fraction {off.max():.4f}, sign reversals of the spin component {flips}")
```

```output
inertia tensor of the rotated box (Monte Carlo):
[[ 3.225  1.122  0.177]
 [ 1.122  4.361 -0.446]
 [ 0.177 -0.446  6.4  ]]
eigenvalues [2.498 4.994 6.494]; box formulas [2.5 5.  6.5]
smallest-moment axis vs the box's long side (rotated): |cos angle| = 1.0000
spin about the smallest-moment axis: largest off-axis fraction 0.0018, sign reversals of the spin component 0
spin about the middle-moment axis: largest off-axis fraction 1.0000, sign reversals of the spin component 2
spin about the largest-moment axis: largest off-axis fraction 0.0015, sign reversals of the spin component 0
```

Even though the box was turned to a random orientation, so that its inertia tensor has large off-diagonal entries, the eigenvalues recover the box formulas to about two decimal places, and the eigenvector of the smallest moment lines up with the box's long side: the eigen decomposition finds the box's own axes from the integrals alone. Integrating Euler's equations shows the intermediate axis theorem directly. Spinning about the smallest or largest moment, the off-axis part of the angular velocity stays below 0.2%, the size of the starting disturbance. Spinning about the middle axis, the off-axis fraction grows to 1 and the spin component reverses sign twice within 60 time units: the box flips end over end and back, exactly what a thrown phone does.

## 4. Probability with three variables

For three random variables with joint density p(x, y, z), the probability of any event is the triple integral of p over the set where it happens. For independent uniforms on [0, 1] the density is 1 on the unit cube, so probabilities are volumes. The event X + Y + Z ≤ 1 is the tetrahedron of section 2, probability 1/6; the event X + Y + Z ≤ 3/2 cuts the cube in half by symmetry. The density of the sum S = X + Y + Z is a piecewise quadratic bell, already looking like the normal distribution: a first glimpse of the [central limit theorem](#/notebook-lab?lesson=math-central-limit-theorem).

::: math
\[ P(X + Y + Z \le s) = \iiint_{[0,1]^3,\ x+y+z\le s} dV; \qquad f_S(s) = \begin{cases} s^2/2 & 0 \le s \le 1 \\ (-2s^2 + 6s - 3)/2 & 1 \le s \le 2 \\ (3 - s)^2/2 & 2 \le s \le 3 \end{cases} \]
In code: P(S ≤ s) for s = 0.5, 1, 1.5, 2, 2.5 by tplquad with limits clipped to the cube, by integrating the piecewise density, and by simulating a million triples; then a histogram of simulated sums against the density.
:::

Predict before running: what is P(S ≤ 2)?

```python type
def fS(s):
    s = np.asarray(s, float)
    return np.where(s < 1, s ** 2 / 2, np.where(s < 2, (-2 * s ** 2 + 6 * s - 3) / 2, (3 - s) ** 2 / 2)) * ((s >= 0) & (s <= 3))
sims = rng.random((1_000_000, 3)).sum(axis=1)
rows = []
for s in (0.5, 1.0, 1.5, 2.0, 2.5):
    p3, _ = integrate.tplquad(lambda z, y, x: 1.0, 0, min(1, s), 0, lambda x: min(1, max(0, s - x)),
                              0, lambda x, y: min(1, max(0, s - x - y)))
    pdens, _ = integrate.quad(fS, 0, s, points=[1, 2])
    rows.append({"s": s, "triple integral": round(p3, 6), "density integral": round(pdens, 6), "simulation": round(np.mean(sims <= s), 4)})
print(pd.DataFrame(rows).to_string(index=False))
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.hist(sims, bins=90, density=True, alpha=0.5, label="simulated X+Y+Z")
grid = np.linspace(0, 3, 300)
ax.plot(grid, fS(grid), label="piecewise quadratic density")
ax.legend(); ax.set_xlabel("s")
plt.show()
```

```output
  s  triple integral  density integral  simulation
0.5         0.020833          0.020833      0.0206
1.0         0.166667          0.166667      0.1665
1.5         0.500000          0.500000      0.5005
2.0         0.833333          0.833333      0.8333
2.5         0.979167          0.979167      0.9790
```

All three methods agree: P(S ≤ 1/2) = 1/48 (a small tetrahedron with side ½), P(S ≤ 1) = 1/6, P(S ≤ 3/2) = 1/2 by symmetry, and P(S ≤ 2) = 5/6, which is one minus the corner tetrahedron where all three variables are large. The histogram of a million simulated sums lies on the piecewise quadratic density, which is already smooth and bell-shaped after adding only three uniforms. Each probability is literally the volume of a slice of the cube, so geometry and probability are the same calculation.

## 5. The curse of dimensionality

Grids that work well in one, two or three dimensions fail in higher dimensions. With a budget of N function evaluations in d dimensions, a grid has only N^{1/d} points per side, and the midpoint error falls like N^{−2/d}: by d = 10, a million points give two or three points per side. Monte Carlo error falls like N^{−1/2} in *every* dimension, because it depends only on the variance of the integrand and not on the geometry. That is why high-dimensional integrals, in statistics, physics and machine learning, are done by random sampling.

The demo estimates the volume of the unit ball in d dimensions, π^{d/2}/Γ(d/2 + 1), with the same budget of about 100,000 points for a grid and for Monte Carlo.

::: math
\[ V_d = \frac{\pi^{d/2}}{\Gamma(d/2 + 1)}; \qquad \text{grid error} \propto N^{-2/d}, \qquad \text{Monte Carlo error} \propto \frac{\sigma}{\sqrt N} \text{ for every } d \]
In code: for d = 2, 3, 5, 8, 12, a midpoint grid with k = ⌊N^{1/d}⌋ points per side and N = 100,000 Monte Carlo points in the cube [−1, 1]^d; report both estimates, the exact volume and the fraction of the cube that the ball fills.
:::

Predict before running: what fraction of the cube [−1, 1]¹² does the unit ball fill?

```python type
N = 100_000
rows = []
for d in (2, 3, 5, 8, 12):
    exact_v = math.pi ** (d / 2) / math.gamma(d / 2 + 1)
    k = int(math.floor(N ** (1 / d) + 1e-9))
    m = -1 + (2 * np.arange(k) + 1) / k
    sq = np.zeros(1)
    for _ in range(d):
        sq = (sq[:, None] + m[None, :] ** 2).ravel()
    grid_est = 2 ** d * np.mean(sq <= 1)
    Pd = rng.uniform(-1, 1, (N, d))
    mc_est = 2 ** d * np.mean(np.sum(Pd ** 2, axis=1) <= 1)
    rows.append({"d": d, "points per side": k, "grid points": k ** d, "grid estimate": round(grid_est, 4),
                 "Monte Carlo": round(mc_est, 4), "exact": round(exact_v, 4), "ball / cube": f"{exact_v / 2 ** d:.2e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 d  points per side  grid points  grid estimate  Monte Carlo  exact ball / cube
 2              316        99856         3.1428       3.1357 3.1416    7.85e-01
 3               46        97336         4.2002       4.1874 4.1888    5.24e-01
 5               10       100000         4.8845       5.2659 5.2638    1.64e-01
 8                4        65536         9.0000       3.9859 4.0587    1.59e-02
12                2         4096         0.0000       1.3926 1.3353    3.26e-04
```

In two dimensions the grid (error about 0.001) beats Monte Carlo (about 0.006). In three dimensions it is already worse, because the ball's curved boundary cuts through grid cells, and by d = 5 its 10 points per side give 4.88 against the true 5.26. By d = 8 the grid has only 4 points per side and reports 9.0 for a true volume of 4.06, and in d = 12 it has 2 points per side, all at distance √3 from the centre, so it reports a volume of zero. Monte Carlo stays within about 2% of the exact value up to d = 8; at d = 12 the ball fills only about 0.03% of the cube, so only about 33 of the 100,000 points are expected inside and the estimate, 1.39 against 1.34, is off by 4%. This shows the second half of the curse: in high dimensions almost all of a cube's volume is in its corners, so even random sampling must be guided towards where the integrand matters, which is the idea behind importance sampling and Markov chain Monte Carlo.

::: challenge The inertia tensor of point masses [medium]
Write `inertia_tensor(P, m)` returning the 3 × 3 inertia tensor about the origin of point masses m[i] at positions P[i]: the sum of m (|r|² Id − r rᵀ).
```python starter
def inertia_tensor(P, m):
    P, m = np.asarray(P, float), np.asarray(m, float)
    r2 = np.sum(P ** 2, axis=1)
    return np.sum(m * r2) * np.eye(3) + (P * m[:, None]).T @ P
```
```python solution
def inertia_tensor(P, m):
    P, m = np.asarray(P, float), np.asarray(m, float)
    r2 = np.sum(P ** 2, axis=1)
    return np.sum(m * r2) * np.eye(3) - (P * m[:, None]).T @ P
```
```python test
_I = inertia_tensor([[1, 0, 0], [-1, 0, 0]], [2, 2])
assert np.allclose(_I, np.diag([0, 4, 4])), "Two masses on the x-axis: no moment about x."
_I2 = inertia_tensor([[1, 1, 0]], [1])
assert np.allclose(_I2, [[1, -1, 0], [-1, 1, 0], [0, 0, 2]]), "Off-diagonal products of inertia are negative."
_r = np.random.default_rng(5)
_P = _r.normal(size=(50, 3)); _m = _r.random(50)
_ev = np.linalg.eigvalsh(inertia_tensor(_P, _m))
assert _ev[0] >= -1e-12 and _ev[0] + _ev[1] >= _ev[2] - 1e-9, "Principal moments are non-negative and satisfy the triangle inequality."
"SUCCESS: You built an inertia tensor."
```
Hint: The off-diagonal entries are minus the sums of m x y, m x z and m y z, which is what subtracting r rᵀ gives.
:::

## Reference: triple integrals

- Midpoint sums over boxes: error ∝ 1/n² = N^{−2/3}.
- Limits: innermost surfaces, then shadow curves, then numbers; six orders, same value.
- Simplex moments: ∭ x^a y^b z^c dV = a! b! c!/(a + b + c + 3)!; Steinmetz solid volume 16/3.
- Inertia tensor I = ∭ ρ(|r|² Id − r rᵀ) dV; principal axes are its eigenvectors; spin about the middle axis is unstable.
- Sum of three uniforms: piecewise quadratic density; probabilities are volumes of slices of the cube.
- Curse of dimensionality: grid error N^{−2/d}, Monte Carlo σ/√N; the unit ball fills a vanishing fraction of the cube.

As a transfer task, compute the inertia tensor of the solid tetrahedron x, y, z ≥ 0, x + y + z ≤ 1 about its centre of mass (1/4, 1/4, 1/4), using the factorial formula for the moments and the parallel-axis shift, and check it with Monte Carlo. Then decide whether a tetrahedron spinning freely has an unstable axis. The next lesson moves from integrating scalar quantities to describing quantities with direction at every point: vector fields.
