# Line integrals and work

A **line integral** adds up a quantity along a curve instead of across an interval. There are two kinds. The **scalar line integral** ∫_C f ds weights each small piece of the curve by its length ds: with f = 1 it gives the length of the curve, with f a density it gives the mass of a wire. The **vector line integral** ∫_C F · dr adds up the component of a field along the direction of travel: with F a force, it is the work done moving along C; with F a velocity, it is the circulation around a loop.

Both are computed the same way. Describe the curve by a parametrisation r(t) for a ≤ t ≤ b, so that ds = |r′(t)| dt and dr = r′(t) dt, and the line integral becomes an ordinary integral in t. The answer does not depend on which parametrisation is used, only on the curve and, for the vector kind, on the direction of travel.

This lesson computes lengths and masses of curves, compares work along different paths in a field that is not a gradient, finds the fastest slide between two points, measures the flow across a curve, and shows why a GPS watch overestimates the distance you walk.

Prerequisites: [gradient fields and potentials](#/notebook-lab?lesson=math-gradient-fields-and-potentials), [parametric curves](#/notebook-lab?lesson=math-parametric-curves) and [divergence and curl](#/notebook-lab?lesson=math-divergence-and-curl). Run the demos in order: the first one imports the libraries the rest use.

## 1. Length and mass along a curve

For a curve r(t), a small step dt moves a distance |r′(t)| dt, so the scalar line integral is ∫_C f ds = ∫ₐᵇ f(r(t)) |r′(t)| dt. Changing the parametrisation, for example running along the curve at a different speed, changes both f(r(t)) as a function of t and |r′(t)|, but the product integrates to the same value, because ds is a property of the curve, not of the clock.

Some curves have lengths that cannot be written in elementary terms. The perimeter of an ellipse with semi-axes a and b is an elliptic integral; Ramanujan found an approximation π[3(a + b) − √((3a + b)(a + 3b))] that is astonishingly accurate.

::: math
\[ \int_C f\,ds = \int_a^b f(\mathbf r(t))\,\lVert\mathbf r'(t)\rVert\,dt; \qquad \text{ellipse: } L = \int_0^{2\pi}\sqrt{a^2\sin^2 t + b^2\cos^2 t}\,dt \approx \pi\Big[3(a+b) - \sqrt{(3a+b)(a+3b)}\Big] \]
In code: the length and mass of two turns of a helix r(t) = (cos t, sin t, 0.2t) with density 1 + z, computed with the parameter t and again with t = u² (a non-uniform speed); the perimeter of ellipses with b = 1 and a = 1, 3 and 10 by quad and by Ramanujan's formula.
:::

Predict before running: will the mass change when the helix is traversed with the parametrisation t = u²?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate, optimize

speed = math.sqrt(1 + 0.2 ** 2)
L1 = integrate.quad(lambda t: speed, 0, 4 * math.pi)[0]
M1 = integrate.quad(lambda t: (1 + 0.2 * t) * speed, 0, 4 * math.pi)[0]
um = math.sqrt(4 * math.pi)
L2 = integrate.quad(lambda u: speed * 2 * u, 0, um)[0]
M2 = integrate.quad(lambda u: (1 + 0.2 * u * u) * speed * 2 * u, 0, um)[0]
print(f"helix length: parameter t {L1:.8f}, parameter u (t = u^2) {L2:.8f}; formula 4 pi sqrt(1.04) = {4 * math.pi * speed:.8f}")
print(f"helix mass with density 1 + z: parameter t {M1:.8f}, parameter u {M2:.8f}")
for a in (1.0, 3.0, 10.0):
    b = 1.0
    L = integrate.quad(lambda t: math.sqrt(a * a * math.sin(t) ** 2 + b * b * math.cos(t) ** 2), 0, 2 * math.pi)[0]
    ram = math.pi * (3 * (a + b) - math.sqrt((3 * a + b) * (a + 3 * b)))
    print(f"ellipse a = {a:4.1f}, b = 1: perimeter {L:.10f}, Ramanujan {ram:.10f}, relative error {abs(ram - L) / L:.1e}")
```

```output
helix length: parameter t 12.81523380, parameter u (t = u^2) 12.81523380; formula 4 pi sqrt(1.04) = 12.81523380
helix mass with density 1 + z: parameter t 28.91933153, parameter u 28.91933153
ellipse a =  1.0, b = 1: perimeter 6.2831853072, Ramanujan 6.2831853072, relative error 0.0e+00
ellipse a =  3.0, b = 1: perimeter 13.3648932206, Ramanujan 13.3644397872, relative error 3.4e-05
ellipse a = 10.0, b = 1: perimeter 40.6397418010, Ramanujan 40.6055251851, relative error 8.4e-04
```

The helix has the same length and the same mass whichever parametrisation is used: with t = u², the speed 2u|r′| changes along the way, but each small piece of wire is still counted once with its own length. Ramanujan's formula is exact for a circle, wrong by about three parts in a hundred thousand for a = 3, and still within a tenth of a percent for the very flat ellipse with a = 10. The length of a curve depends only on its shape, which is why it can be measured with a piece of string.

::: challenge The length of a polyline [easy]
Measured curves, such as GPS tracks, are lists of points. Write `polyline_length(P)` returning the total length of the straight segments joining the rows of the (n, d) array P in order.
```python starter
def polyline_length(P):
    d = np.diff(np.asarray(P, float), axis=0)
    return float(np.sum(np.abs(d)))
```
```python solution
def polyline_length(P):
    d = np.diff(np.asarray(P, float), axis=0)
    return float(np.sum(np.linalg.norm(d, axis=1)))
```
```python test
assert abs(polyline_length([[0, 0], [3, 4]]) - 5.0) < 1e-12, "One segment of length 5."
_t = np.linspace(0, 2 * np.pi, 2001)
assert abs(polyline_length(np.column_stack([np.cos(_t), np.sin(_t)])) - 2 * np.pi) < 1e-5, "A fine polygon approximates the circle."
assert abs(polyline_length([[0, 0, 0], [1, 2, 2], [1, 2, 0]]) - 5.0) < 1e-12, "Works in 3D."
"SUCCESS: You measured a polyline."
```
Hint: Each segment's length is the Euclidean norm of the difference of consecutive points, not the sum of the absolute coordinate changes.
:::

## 2. Work along a path

The work done by a force F along a path is ∫_C F · dr = ∫ₐᵇ F(r(t)) · r′(t) dt. Only the component of the force along the direction of motion counts: a force perpendicular to the motion, such as a magnetic force on a moving charge, does no work. Reversing the direction of travel reverses r′ and so changes the sign of the work.

For a gradient field the work is the potential difference, whatever the path. For a field that is not a gradient, different paths between the same points give different work. Friction is the everyday example: it always opposes motion with the same strength, so the work it takes is proportional to the length of the path.

::: math
\[ W = \int_C \mathbf F\cdot d\mathbf r = \int_a^b \mathbf F(\mathbf r(t))\cdot\mathbf r'(t)\,dt; \qquad \int_{-C}\mathbf F\cdot d\mathbf r = -\int_C\mathbf F\cdot d\mathbf r \]
In code: the work done by F = (y², x) from (0, 0) to (1, 1) along the straight line, the parabola y = x², the path along the x-axis then up, and the straight line reversed; check the scalar curl; then the work done against friction μmg with μ = 0.4, m = 20 kg along the straight line and the parabola.
:::

Predict before running: which of the three paths gives the most work for F = (y², x)?

```python type
F = lambda x, y: np.array([y * y, x])
def work(F, r, dr, a, b):
    return integrate.quad(lambda t: F(*r(t)) @ dr(t), a, b)[0]
paths = {
    "straight line y = x": (lambda t: (t, t), lambda t: np.array([1.0, 1.0]), 0, 1),
    "parabola y = x^2": (lambda t: (t, t * t), lambda t: np.array([1.0, 2 * t]), 0, 1),
    "x-axis, then up": (lambda t: (min(t, 1.0), max(t - 1, 0.0)), lambda t: np.array([1.0, 0.0]) if t < 1 else np.array([0.0, 1.0]), 0, 2),
    "straight line reversed": (lambda t: (1 - t, 1 - t), lambda t: np.array([-1.0, -1.0]), 0, 1),
}
for name, (r, dr, a, b) in paths.items():
    print(f"{name:24s}: work {work(F, r, dr, a, b):.6f}")
print("exact values: 5/6 = 0.833333, 13/15 = 0.866667, 1, -5/6; scalar curl Q_x - P_y = 1 - 2y (not zero)")
mu, m, gacc = 0.4, 20.0, 9.81
for name, length in (("straight line", math.sqrt(2)), ("parabola", integrate.quad(lambda t: math.sqrt(1 + 4 * t * t), 0, 1)[0])):
    print(f"friction along the {name}: length {length:.4f} m, work against friction {mu * m * gacc * length:.2f} J")
```

```output
straight line y = x     : work 0.833333
parabola y = x^2        : work 0.866667
x-axis, then up         : work 1.000000
straight line reversed  : work -0.833333
exact values: 5/6 = 0.833333, 13/15 = 0.866667, 1, -5/6; scalar curl Q_x - P_y = 1 - 2y (not zero)
friction along the straight line: length 1.4142 m, work against friction 110.99 J
friction along the parabola: length 1.4789 m, work against friction 116.07 J
```

For F = (y², x) the three paths from (0, 0) to (1, 1) give 5/6, 13/15 and 1: the work depends on the route, as it must for a field whose scalar curl 1 − 2y is not zero. The route along the x-axis does no work on the first leg, where y = 0 makes the force perpendicular to the motion, and then gains a full unit on the vertical leg where x = 1. Reversing the straight line reverses the sign. The friction work is simply the force μmg ≈ 78.5 N times the length, so the longer parabola costs more energy: friction is the standard example of a non-conservative force, and the energy it takes is turned into heat, never recovered.

::: challenge Work along a parametrised path [medium]
Write `work_along(F, r, dr, a, b)` returning ∫ₐᵇ F(r(t)) · r′(t) dt using `integrate.quad`, where `F(x, y)` returns a NumPy array, `r(t)` returns a tuple (x, y) and `dr(t)` returns the velocity r′(t) as a NumPy array.
```python starter
def work_along(F, r, dr, a, b):
    return integrate.quad(lambda t: np.linalg.norm(F(*r(t))) * np.linalg.norm(dr(t)), a, b)[0]
```
```python solution
def work_along(F, r, dr, a, b):
    return integrate.quad(lambda t: float(F(*r(t)) @ dr(t)), a, b)[0]
```
```python test
_F = lambda x, y: np.array([-y, x])
_c = lambda t: (np.cos(t), np.sin(t)); _dc = lambda t: np.array([-np.sin(t), np.cos(t)])
assert abs(work_along(_F, _c, _dc, 0, 2 * np.pi) - 2 * np.pi) < 1e-9, "Rotation field around the unit circle."
_G = lambda x, y: np.array([x, y])
assert abs(work_along(_G, _c, _dc, 0, 2 * np.pi)) < 1e-9, "A radial field does no work around a circle."
_rev = lambda t: (np.cos(-t), np.sin(-t)); _drev = lambda t: np.array([np.sin(-t), -np.cos(-t)])
assert abs(work_along(_F, _rev, _drev, 0, 2 * np.pi) + 2 * np.pi) < 1e-9, "Reversed direction reverses the sign."
"SUCCESS: You computed work along a path."
```
Hint: Work uses the dot product F · r′, which can be negative or zero; the product of lengths is the scalar line integral of |F|.
:::

## 3. The fastest slide

A bead slides without friction from rest at the origin to a lower point. Which shape of wire gets it there fastest? By energy conservation its speed at depth y below the start is v = √(2gy), and the time is the scalar line integral T = ∫_C ds/v. The straight line is the shortest path but not the fastest: a curve that drops steeply at first gains speed early and uses it for the rest of the trip. Johann Bernoulli posed this **brachistochrone** problem in 1696; the answer is a cycloid, the curve traced by a point on a rolling wheel. For the cycloid x = R(θ − sin θ), depth R(1 − cos θ), the time to the bottom of the arch is π√(R/g), and remarkably a bead released from any point on it reaches the bottom in the same time.

::: math
\[ T = \int_C \frac{ds}{\sqrt{2gy}}; \qquad \text{cycloid } x = R(\theta - \sin\theta),\ y = R(1 - \cos\theta):\ T = \theta_{\text{end}}\sqrt{R/g} \]
In code: the time from (0, 0) to (π, depth 2) with g = 9.81 along the straight line, a quarter-ellipse arc, the cycloid with R = 1, and the best 40-segment polyline found by numerical minimisation (each segment's time from the average of its end speeds); then release beads from rest at different points of the cycloid and time them to the bottom.
:::

Predict before running: how much faster than the straight line is the cycloid, roughly 5%, 20% or 50%?

```python type
g = 9.81
X_end, D_end = math.pi, 2.0
T_line = math.hypot(X_end, D_end) / math.sqrt(g)
T_cyc = math.pi * math.sqrt(1 / g)
T_ell = integrate.quad(lambda t: math.hypot(X_end * math.cos(t), D_end * math.sin(t)) / math.sqrt(2 * g * D_end * math.sin(t)), 0, math.pi / 2)[0]
def poly_time(depths):
    x = np.linspace(0, X_end, len(depths) + 2)
    y = np.concatenate([[0.0], depths, [D_end]])
    if np.any(y[1:] <= 0):
        return 1e6
    v = np.sqrt(2 * g * y)
    seg = np.hypot(np.diff(x), np.diff(y))
    return float(np.sum(2 * seg / (v[:-1] + v[1:])))
n_int = 39
init = np.linspace(D_end / (n_int + 1), D_end * n_int / (n_int + 1), n_int)
best = optimize.minimize(poly_time, init, method="L-BFGS-B", bounds=[(1e-6, 5)] * n_int)
print(f"straight line {T_line:.4f} s; quarter ellipse {T_ell:.4f} s; cycloid {T_cyc:.4f} s; best polyline {best.fun:.4f} s")
print(f"cycloid is {100 * (1 - T_cyc / T_line):.1f}% faster than the line; best polyline's deepest point {best.x.max():.3f} (cycloid's deepest 2.0)")
for th0 in (0.0, 0.5, 1.5, 2.5):
    T = integrate.quad(lambda th: math.sqrt((1 - math.cos(th)) / (math.cos(th0) - math.cos(th)) / g) if th > th0 else 0.0,
                       th0, math.pi, limit=200)[0]
    print(f"release at theta = {th0}: time to the bottom of the arch {T:.4f} s (pi sqrt(1/g) = {math.pi / math.sqrt(g):.4f} s)")
```

```output
straight line 1.1890 s; quarter ellipse 1.1657 s; cycloid 1.0030 s; best polyline 1.0051 s
cycloid is 15.6% faster than the line; best polyline's deepest point 1.999 (cycloid's deepest 2.0)
release at theta = 0.0: time to the bottom of the arch 1.0030 s (pi sqrt(1/g) = 1.0030 s)
release at theta = 0.5: time to the bottom of the arch 1.0030 s (pi sqrt(1/g) = 1.0030 s)
release at theta = 1.5: time to the bottom of the arch 1.0030 s (pi sqrt(1/g) = 1.0030 s)
release at theta = 2.5: time to the bottom of the arch 1.0030 s (pi sqrt(1/g) = 1.0030 s)
```

The straight line takes 1.19 s, the quarter ellipse is faster, and the cycloid takes π/√g ≈ 1.00 s, about 15% faster than the straight line although it is longer. The best 40-segment polyline found by numerical minimisation takes about the same time as the cycloid and has the same deepest point, so the optimiser rediscovers Bernoulli's answer without knowing it. The release experiment shows the cycloid's second property: from rest at the top the time to the bottom of the arch is π/√g ≈ 1.003 s, and from rest at any point lower down it is exactly the same, however close to the bottom the bead starts, because a shorter trip is matched by a gentler slope and a lower speed. This **tautochrone** property is why Huygens designed pendulum clocks whose bobs swing along cycloids.

## 4. Flow across a curve

The **flux** of a planar field F across a curve C is ∫_C F · n ds, the amount of flow crossing the curve per unit time, with n the unit normal on one chosen side. For a parametrisation r(t) = (x(t), y(t)), the vector (y′(t), −x′(t)) dt points to the right of the direction of travel and has length ds, so the flux is ∫ (P y′ − Q x′) dt.

For a river whose velocity is u(y) = 1.5(1 − y²) across a channel −1 ≤ y ≤ 1, the flow rate across a straight cut is ∫ u dy = 2. Because the velocity field has zero divergence, water is not created or destroyed between two cuts, so the flux across any curve from bank to bank must be the same.

::: math
\[ \int_C \mathbf F\cdot\mathbf n\,ds = \int_a^b \big(P\,y'(t) - Q\,x'(t)\big)\,dt \quad (\mathbf n \text{ to the right of travel}) \]
In code: the flux of F = (1.5(1 − y²), 0) across a straight cut x = 0, a slanted cut from (0, −1) to (2, 1), and a wavy cut x = 0.5 sin(3πy) + y from bank to bank; then the same three cuts in a field with divergence, F = (1.5(1 − y²) + 0.3x, 0).
:::

Predict before running: in the field with divergence 0.3, will the slanted cut, which reaches further downstream, carry more or less flow than the straight cut?

```python type
def flux(Fxy, r, dr, a, b):
    def integrand(t):
        x, y = r(t)
        dx, dy = dr(t)
        P, Q = Fxy(x, y)
        return P * dy - Q * dx
    return integrate.quad(integrand, a, b, limit=200)[0]
cuts = {"straight x = 0": (lambda t: (0.0, t), lambda t: (0.0, 1.0)),
        "slanted (0,-1) to (2,1)": (lambda t: (1.0 + t, t), lambda t: (1.0, 1.0)),
        "wavy": (lambda t: (0.5 * math.sin(3 * math.pi * t) + t, t), lambda t: (1.5 * math.pi * math.cos(3 * math.pi * t) + 1, 1.0))}
river = lambda x, y: (1.5 * (1 - y * y), 0.0)
growing = lambda x, y: (1.5 * (1 - y * y) + 0.3 * x, 0.0)
for name, (r, dr) in cuts.items():
    print(f"{name:24s}: flux of the river {flux(river, r, dr, -1, 1):.6f}; flux with divergence 0.3 {flux(growing, r, dr, -1, 1):.6f}")
```

```output
straight x = 0          : flux of the river 2.000000; flux with divergence 0.3 2.000000
slanted (0,-1) to (2,1) : flux of the river 2.000000; flux with divergence 0.3 2.600000
wavy                    : flux of the river 2.000000; flux with divergence 0.3 2.000000
```

All three cuts carry a flow of exactly 2 for the river field, whether straight, slanted or wavy, because what crosses one cut must cross the next when no water is added in between. In the field with divergence 0.3, where flow is being created everywhere, the slanted cut carries more, 2.6, because the region between it and the straight cut adds 0.3 for each unit of area. Its average position is one unit downstream of the straight cut, so the region between them has area 2 and adds 0.6. The wavy cut also carries 2.0: it bulges downstream as much as upstream, so the signed area between it and the straight cut is zero. The difference between fluxes across two curves equals the integral of the divergence over the region between them, the idea that the next lessons, Green's theorem and the divergence theorem, make precise.

## 5. Why a GPS watch overestimates distance

A GPS watch records a position every second and adds up the lengths of the segments between them: a polyline approximation of the line integral ∫ ds. Each recorded position has an error of a few metres. Random errors almost never cancel in a length: each segment's length is roughly √(step² + 2σ²), always at least the true step, so the measured distance is biased upward, and the bias is worst when the true steps are short compared with the noise, as when walking slowly with frequent samples. Smoothing the track, or using fewer points, reduces the bias at the cost of cutting corners on real bends.

::: math
\[ L_{\text{measured}} = \sum_k \lVert\mathbf p_{k+1} - \mathbf p_k\rVert, \qquad \mathbb E\,\lVert\Delta\mathbf r + \boldsymbol\epsilon_{k+1} - \boldsymbol\epsilon_k\rVert \approx \sqrt{\lVert\Delta\mathbf r\rVert^2 + 4\sigma^2} \ (\text{in 2D, for large noise}) \]
In code: a 20-minute walk at 1.4 m/s around a rounded route, sampled every second with position noise σ = 3 m; compare the true length with the raw polyline, with tracks thinned to every 5th, 15th or 60th point, and with moving-average smoothing over 5, 15 and 61 points.
:::

Predict before running: will the raw noisy track overestimate the 1,657 m walk by about 5%, 50% or 300%?

```python type
rng = np.random.default_rng(218)
t = np.arange(0, 1201)
s = 1.4 * t
theta = 2 * np.pi * s / s[-1]
true = np.column_stack([300 * np.cos(theta) + 40 * np.cos(3 * theta), 200 * np.sin(theta)])
fine = np.linspace(0, 2 * np.pi, 200_001)
true_len = np.sum(np.hypot(np.diff(300 * np.cos(fine) + 40 * np.cos(3 * fine)), np.diff(200 * np.sin(fine))))
noisy = true + rng.normal(0, 3.0, true.shape)
plen = lambda P: float(np.sum(np.linalg.norm(np.diff(P, axis=0), axis=1)))
rows = [{"method": "true route", "length (m)": round(true_len, 1)},
        {"method": "clean samples every second", "length (m)": round(plen(true), 1)},
        {"method": "raw noisy track", "length (m)": round(plen(noisy), 1)}]
for k in (5, 15, 60):
    rows.append({"method": f"every {k}th point", "length (m)": round(plen(noisy[::k]), 1)})
for w in (5, 15, 61):
    ker = np.ones(w) / w
    sm = np.column_stack([np.convolve(noisy[:, j], ker, mode="valid") for j in range(2)])
    rows.append({"method": f"moving average over {w}", "length (m)": round(plen(sm) * len(noisy) / len(sm), 1)})
df = pd.DataFrame(rows)
df["error (%)"] = (100 * (df["length (m)"] / true_len - 1)).round(1)
print(f"true route {true_len:.1f} m; true step about {true_len / 1200:.2f} m per second; noise sigma 3 m")
print(df.to_string(index=False))
```

```output
true route 1656.6 m; true step about 1.38 m per second; noise sigma 3 m
                    method  length (m)  error (%)
                true route      1656.6       -0.0
clean samples every second      1656.6       -0.0
           raw noisy track      6574.7      296.9
           every 5th point      2060.2       24.4
          every 15th point      1706.5        3.0
          every 60th point      1660.7        0.2
     moving average over 5      2018.0       21.8
    moving average over 15      1695.8        2.4
    moving average over 61      1666.9        0.6
```

The raw track, with a true step of about 1.4 m per second buried in 3 m of noise, measures 6,575 m, nearly four times the true distance: almost all of the "walking" it records is the jitter of the position estimates. Thinning the track helps a great deal, because the true displacement over 15 or 60 seconds is large compared with the noise, but thinning too far would start cutting corners. Moving averages reduce the jitter in the same way; a window of about a minute gives a length within 1% of the truth, and every 60th point gives 0.2%. This is the same mathematics as the coastline paradox, where measured length grows as the ruler shrinks: a line integral estimated from noisy or fractal data depends on the scale at which it is measured, and good measurement chooses that scale deliberately.

## Reference: line integrals and work

- Scalar: ∫_C f ds = ∫ f(r(t)) |r′(t)| dt; independent of parametrisation and direction; f = 1 gives length.
- Vector: ∫_C F · dr = ∫ F(r(t)) · r′(t) dt; reversing direction changes the sign; path-dependent unless F is a gradient.
- Friction does work μmg × length; magnetic forces do none.
- Brachistochrone: T = ∫ ds/√(2gy), minimised by a cycloid; the cycloid is also a tautochrone.
- Flux across a curve: ∫ (P y′ − Q x′) dt; equal across all cuts when div F = 0.
- Noisy polylines overestimate length; thin or smooth at a scale larger than the noise.

As a transfer task, compute the work done by gravity and by air drag F = −kv|v| on a projectile along its computed trajectory, using the line integral of each force along the path (from a numerical solution of the equations of motion), and check that their sum equals the change in kinetic energy. Then compute the circulation of the wind field around a closed flight route. The next lesson extends line integrals to surfaces: surface integrals and flux.
