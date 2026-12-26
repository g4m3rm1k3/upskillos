# Directional derivatives and tangent planes

Partial derivatives give the slope of a surface along the two coordinate axes. A hiker, a river or an optimisation algorithm rarely moves exactly east or exactly north. The **directional derivative** D_u f gives the rate of change of f per unit distance in any direction u. The central fact of this lesson is that, for a differentiable function, every directional derivative follows from the two partial derivatives: D_u f = ∇f · u. From that single formula come the facts that the gradient points uphill most steeply, that it is perpendicular to the contours, and that a surface has a **tangent plane** that approximates it near each point.

This lesson checks the formula numerically and uses it: to see the slope in every direction at once, to build tangent lines and planes to curves and surfaces defined implicitly, to trace paths of steepest ascent across a landscape, to lay out a road that climbs a hill at a fixed gradient, and to estimate a gradient in many dimensions from slopes along random directions. Prerequisites: [partial derivatives in depth](#/notebook-lab?lesson=math-partial-derivatives), [surfaces and contour plots](#/notebook-lab?lesson=math-surfaces-and-contours) and [vectors and the dot product](#/notebook-lab?lesson=math-partial-derivatives-and-the-gradient). Run the demos in order: the first one imports the libraries the rest use.

## 1. The slope in every direction

The directional derivative of f at p in the direction of a unit vector u is the derivative of f along the line through p in that direction: D_u f(p) = d/dt f(p + t u) at t = 0. If f is differentiable, its linear approximation near p is f(p) + ∇f · (t u), so D_u f = ∇f · u = |∇f| cos θ, where θ is the angle between u and the gradient. Plotted against the direction angle, the slope is a pure cosine wave: largest, equal to |∇f|, in the gradient's direction; most negative in the opposite direction; and zero in the two directions perpendicular to the gradient, which are the directions along the contour.

::: math
\[ D_u f(p) = \frac{d}{dt} f(p + t u)\Big|_{t=0} = \nabla f(p)\cdot u = |\nabla f(p)|\cos\theta, \qquad |u| = 1 \]
In code: f(x, y) = x² y + sin(xy) at p = (1, 2); compute the slope along 360 directions by central differences, compare with ∇f · u, and find the direction of steepest ascent and the two flat directions.
:::

Predict before running: in how many directions will the slope at p be exactly zero?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize
from scipy.integrate import solve_ivp

def f(x, y):
    return x ** 2 * y + np.sin(x * y)
def grad_f(x, y):
    return np.array([2 * x * y + y * np.cos(x * y), x ** 2 + x * np.cos(x * y)])
p = np.array([1.0, 2.0])
g = grad_f(*p)
angles = np.linspace(0, 2 * np.pi, 360, endpoint=False)
h = 1e-6
numeric = np.array([(f(*(p + h * np.array([math.cos(a), math.sin(a)]))) - f(*(p - h * np.array([math.cos(a), math.sin(a)])))) / (2 * h) for a in angles])
formula = g[0] * np.cos(angles) + g[1] * np.sin(angles)
print(f"gradient at p: ({g[0]:.4f}, {g[1]:.4f}), |grad| = {np.linalg.norm(g):.4f}")
print(f"largest difference between numeric slope and grad . u over 360 directions: {np.max(np.abs(numeric - formula)):.2e}")
print(f"steepest direction found {math.degrees(angles[np.argmax(numeric)]):.0f} deg (gradient direction {math.degrees(math.atan2(g[1], g[0])):.1f} deg), max slope {numeric.max():.4f}")
sign_flips = np.where(np.sign(numeric) != np.sign(np.roll(numeric, 1)))[0]
print("slope changes sign near", [f"{math.degrees(angles[i]):.0f} deg" for i in sign_flips])
plt.plot(np.degrees(angles), numeric)
plt.axhline(0, color="k", linewidth=0.6)
plt.xlabel("direction (degrees from the x-axis)")
plt.ylabel("slope D_u f")
plt.show()
```

```output
gradient at p: (3.1677, 0.5839), |grad| = 3.2211
largest difference between numeric slope and grad . u over 360 directions: 4.80e-10
steepest direction found 10 deg (gradient direction 10.4 deg), max slope 3.2210
slope changes sign near ['101 deg', '281 deg']
```

Across all 360 directions the numerical slope agrees with ∇f · u to within the rounding error of the finite differences, and the curve is an exact cosine wave. The steepest direction found by searching agrees with the direction of the gradient to within the 1-degree spacing of the search, and the maximum slope equals |∇f|. The slope is zero in exactly two directions, 180 degrees apart and 90 degrees from the gradient: these are the two directions along the contour through p. Knowing two numbers, the partial derivatives, gives the slope in every direction, which is the practical meaning of differentiability.

::: challenge Directional derivative [easy]
Write `directional(grad, direction)` returning the directional derivative given a gradient vector and a direction vector that need **not** have unit length: normalise the direction first, then take the dot product.
```python starter
def directional(grad, direction):
    return float(np.dot(grad, direction))
```
```python solution
def directional(grad, direction):
    d = np.asarray(direction, float)
    return float(np.dot(grad, d / np.linalg.norm(d)))
```
```python test
assert abs(directional([3.0, 4.0], [3.0, 4.0]) - 5.0) < 1e-12, "Along the gradient the slope is |grad|."
assert abs(directional([3.0, 4.0], [-4.0, 3.0])) < 1e-12, "Perpendicular to the gradient the slope is zero."
assert abs(directional(g, [10.0, 0.0]) - g[0]) < 1e-12, "Along the x-axis it is the partial derivative, whatever the vector's length."
"SUCCESS: You computed a directional derivative."
```
Hint: Divide the direction by its length with `np.linalg.norm`, then take the dot product with the gradient.
:::

## 2. Tangent lines and tangent planes to implicit shapes

Because the slope along a contour is zero, the gradient is perpendicular to the contour. This gives tangent lines to curves defined implicitly by an equation F(x, y) = 0, with no need to solve for y: the gradient ∇F(p) is a normal vector, and the tangent line is ∇F(p) · (q − p) = 0. In three dimensions the same idea gives the **tangent plane** to a surface F(x, y, z) = 0, such as an ellipsoid: ∇F(p) · (q − p) = 0. The graph of a function z = f(x, y) is the special case F = f(x, y) − z, whose tangent plane is z = f(p) + f_x (x − x₀) + f_y (y − y₀).

How good is the tangent plane? For a smooth surface its error grows like the square of the distance from the point of contact. Halving the distance should divide the error by four.

::: math
\[ \text{tangent plane to } F = 0 \text{ at } p: \ \nabla F(p)\cdot(q - p) = 0; \qquad \text{graph: } z = f(p) + \nabla f(p)\cdot\big((x, y) - p\big), \quad \text{error} = O(|q - p|^2) \]
In code: (a) tangent line to the folium x³ + y³ = 6xy at (3, 3), checked by root finding for points of the curve nearby; (b) tangent plane to the ellipsoid x²/4 + y²/9 + z² = 1 at a point, and the distance from the plane to nearby points of the ellipsoid; (c) error of the tangent plane of f from section 1 at distances 0.1, 0.05, 0.025.
:::

Predict before running: when the distance from the point of tangency halves, by what factor does the tangent plane's error shrink?

```python type
F_folium = lambda x, y: x ** 3 + y ** 3 - 6 * x * y
gF = np.array([3 * 9 - 6 * 3, 3 * 9 - 6 * 3])
print(f"folium: gradient at (3, 3) = {gF}, so the tangent line is x + y = 6 (slope -1)")
for dx in (0.1, 0.01):
    y_curve = optimize.brentq(lambda y: F_folium(3 + dx, y), 2.5, 3.5)
    slope = (y_curve - 3) / dx
    print(f"  curve point at x = {3 + dx}: y = {y_curve:.6f}; secant slope from (3, 3) = {slope:.4f}")

pe = np.array([1.0, 1.5, math.sqrt(1 - 0.25 - 0.25)])
gE = np.array([2 * pe[0] / 4, 2 * pe[1] / 9, 2 * pe[2]])
nrm = gE / np.linalg.norm(gE)
print(f"ellipsoid point {pe.round(4)}, unit normal {nrm.round(4)}; plane: {gE[0]:.3f}(x-1) + {gE[1]:.3f}(y-1.5) + {gE[2]:.3f}(z-{pe[2]:.4f}) = 0")
for eps in (0.2, 0.1, 0.05):
    x1, y1 = pe[0] + eps, pe[1] - eps
    z1 = math.sqrt(1 - x1 ** 2 / 4 - y1 ** 2 / 9)
    q = np.array([x1, y1, z1])
    print(f"  ellipsoid point at offset {eps}: distance to tangent plane {abs(nrm @ (q - pe)):.6f}")

rows = []
for d in (0.1, 0.05, 0.025):
    q = p + d * np.array([0.6, 0.8])
    plane = f(*p) + g @ (q - p)
    rows.append({"distance": d, "plane error": abs(f(*q) - plane)})
tab = pd.DataFrame(rows)
tab["error / distance^2"] = tab["plane error"] / tab["distance"] ** 2
print(tab.to_string(index=False, float_format=lambda v: f"{v:.6g}"))
```

```output
folium: gradient at (3, 3) = [9 9], so the tangent line is x + y = 6 (slope -1)
  curve point at x = 3.1: y = 2.861905; secant slope from (3, 3) = -1.3810
  curve point at x = 3.01: y = 2.989726; secant slope from (3, 3) = -1.0274
ellipsoid point [1.     1.5    0.7071], unit normal [0.3254 0.2169 0.9204]; plane: 0.500(x-1) + 0.333(y-1.5) + 1.414(z-0.7071) = 0
  ellipsoid point at offset 0.2: distance to tangent plane 0.010181
  ellipsoid point at offset 0.1: distance to tangent plane 0.002487
  ellipsoid point at offset 0.05: distance to tangent plane 0.000616
 distance  plane error  error / distance^2
      0.1   0.00331776            0.331776
     0.05  0.000843813            0.337525
    0.025  0.000211578            0.338525
```

At (3, 3) the folium's gradient is (9, 9), so the tangent line is x + y = 6 with slope −1, and the secant slopes to nearby points of the curve, found by root finding, approach −1 as the points get closer. For the ellipsoid, the gradient gives the normal vector and hence the tangent plane, and the distance from nearby points of the ellipsoid to the plane falls by about a factor of four each time the offset halves. The same holds for the tangent plane of the graph in section 1: the ratio error / distance² is nearly constant, so the error is quadratic in the distance. That ratio is governed by the second derivatives, which the lesson on Hessians takes up.

## 3. Paths of steepest ascent

A path that always heads in the gradient's direction climbs as steeply as possible. It is the solution of the differential equation dr/dt = ∇f(r), a **gradient flow**, and it crosses every contour at a right angle. Water flowing downhill follows the negative gradient approximately, which is why streams on a topographic map cut across contour lines at right angles. Gradient flows also explain what an optimiser does: gradient ascent and descent are step-by-step approximations to them.

Different starting points can flow to different peaks. The set of points that flow to a given peak is its **basin of attraction**; the boundaries between basins run along the ridges from the saddle points. The demo traces steepest-ascent paths on the three-hill terrain from the contour lesson and records which summit each reaches.

::: math
\[ \frac{d\mathbf r}{dt} = \nabla f(\mathbf r), \qquad \frac{d}{dt} f(\mathbf r(t)) = \nabla f\cdot\frac{d\mathbf r}{dt} = |\nabla f|^2 \ge 0 \]
In code: rebuild the terrain of three Gaussian hills; integrate the normalised flow dr/ds = ∇f/|∇f| (unit speed, so s is the path length) with solve_ivp from 12 starting points round a circle, stopping when the slope falls below 2 (within a few hundredths of a summit, since a unit-speed path would otherwise jitter across the top); report which summit each reaches, the length of its path, and the angle between the path and the contour where it starts.
:::

Predict before running: will two starting points that are close together always climb to the same summit?

```python type
hills = [(100.0, 0.0, 0.0, 1.0), (60.0, 2.5, 1.5, 0.7), (45.0, -1.5, 2.5, 0.9)]
def terrain(x, y):
    return sum(hh * np.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * s ** 2)) for hh, a, b, s in hills)
def grad_terrain(x, y):
    return np.array([sum(-hh * (x - a) / s ** 2 * np.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * s ** 2)) for hh, a, b, s in hills),
                     sum(-hh * (y - b) / s ** 2 * np.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * s ** 2)) for hh, a, b, s in hills)])
def flow(s, r):
    gr = grad_terrain(*r)
    n = np.linalg.norm(gr)
    return gr / n if n > 1e-9 else np.zeros(2)
def at_top(s, r):
    return np.linalg.norm(grad_terrain(*r)) - 2.0
at_top.terminal = True
at_top.direction = -1
summits = [(a, b) for _, a, b, _ in hills]
X, Y = np.meshgrid(np.linspace(-4, 5, 300), np.linspace(-3, 5, 300))
fig, ax = plt.subplots(figsize=(6, 5))
ax.contour(X, Y, terrain(X, Y), levels=np.arange(5, 101, 10), colors="grey", linewidths=0.6)
rows = []
for k in range(12):
    ang = 2 * math.pi * k / 12
    start = np.array([1.0 + 3.2 * math.cos(ang), 1.2 + 3.2 * math.sin(ang)])
    sol = solve_ivp(flow, [0, 30], start, events=at_top, max_step=0.02)
    end = sol.y[:, -1]
    nearest = int(np.argmin([math.hypot(end[0] - a, end[1] - b) for a, b in summits]))
    gr = grad_terrain(*start)
    tangent = np.array([-gr[1], gr[0]])
    step = sol.y[:, min(5, sol.y.shape[1] - 1)] - start
    cosang = abs(step @ tangent) / (np.linalg.norm(step) * np.linalg.norm(tangent))
    rows.append({"start angle": 30 * k, "summit": f"hill {nearest + 1} ({hills[nearest][0]:.0f})", "path length": sol.t[-1], "angle to contour": math.degrees(math.acos(min(1.0, cosang)))})
    ax.plot(sol.y[0], sol.y[1], linewidth=1)
ax.set_aspect("equal")
plt.show()
print(pd.DataFrame(rows).round(2).to_string(index=False))
```

```output
 start angle       summit  path length  angle to contour
           0  hill 2 (60)         1.74             90.00
          30  hill 2 (60)         1.84             90.00
          60  hill 2 (60)         2.48             89.96
          90  hill 3 (45)         3.12             89.86
         120  hill 3 (45)         1.74             89.98
         150  hill 3 (45)         0.45             89.90
         180  hill 3 (45)         1.48             89.39
         210 hill 1 (100)         1.79             89.96
         240 hill 1 (100)         1.67             90.00
         270 hill 1 (100)         2.22             90.00
         300 hill 1 (100)         3.02             89.99
         330  hill 2 (60)         2.27             89.39
```

Every path leaves its starting contour at very nearly 90 degrees, as the gradient's perpendicularity to contours predicts, and bends to stay perpendicular to each contour it crosses. Starting points on different sides of the landscape climb to different summits: the twelve split evenly, four to each hill, and a path that starts near a smaller hill climbs that one, even though the central hill is far higher. Two neighbouring starting points can end on different summits when they lie on either side of a basin boundary. Steepest ascent finds a *local* maximum, the top of whatever hill one starts on, not the highest point overall; this is the central difficulty of optimisation on landscapes with many peaks.

## 4. Laying out a road at a fixed gradient

A road up a hillside should not be steeper than a legal or practical limit, say an 8% grade. If the hillside's steepest slope at a point is |∇f| = 0.25, heading straight uphill would be a 25% grade. Heading at an angle θ to the gradient gives grade |∇f| cos θ, so the road should head at the angle θ = arccos(0.08 / |∇f|) from the uphill direction, to either side. Where the hill is gentler than 8%, the road can go straight up. Following this rule continuously traces a path of constant grade, and turning back at intervals produces the familiar switchbacks.

::: math
\[ |\nabla f|\cos\theta = G \implies \theta = \arccos\frac{G}{|\nabla f|}\ (|\nabla f| > G), \qquad u = \cos\theta\,\hat g \pm \sin\theta\,\hat g^\perp \]
In code: a hill z = 200 exp(−(x² + y²)/(2 · 400²)) in metres; starting 900 m from the summit, trace a road whose direction at every step makes its grade exactly 8% (or goes straight up where the hill is gentler), turning left; report the road's length, the height reached, and the grade measured along the finished road.
:::

Predict before running: how long, roughly, must an 8% road be to climb 180 metres?

```python type
H, S = 200.0, 400.0
def hill(x, y):
    return H * np.exp(-(x ** 2 + y ** 2) / (2 * S ** 2))
def grad_hill(x, y):
    zz = hill(x, y)
    return np.array([-x / S ** 2 * zz, -y / S ** 2 * zz])
G = 0.08
pos = np.array([900.0, 0.0])
road = [pos.copy()]
ds = 1.0
while hill(*pos) < 195 and len(road) < 20000:
    gr = grad_hill(*pos)
    gm = np.linalg.norm(gr)
    ghat = gr / gm
    if gm <= G:
        u = ghat
    else:
        th = math.acos(G / gm)
        u = math.cos(th) * ghat + math.sin(th) * np.array([-ghat[1], ghat[0]])
    pos = pos + ds * u
    road.append(pos.copy())
road = np.array(road)
heights = hill(road[:, 0], road[:, 1])
seg = np.linalg.norm(np.diff(road, axis=0), axis=1)
grades = np.diff(heights) / seg
print(f"road length {seg.sum():.0f} m, from height {heights[0]:.1f} m to {heights[-1]:.1f} m (climb {heights[-1] - heights[0]:.1f} m)")
print(f"grade along the road: steepest {grades.max():.4f}, median {np.median(grades):.4f}")
print(f"climb / 0.08 = {(heights[-1] - heights[0]) / 0.08:.0f} m; straight-line distance start to end {np.linalg.norm(road[-1] - road[0]):.0f} m")
fig, ax = plt.subplots(figsize=(5, 5))
gx = np.linspace(-1000, 1000, 200)
GX, GY = np.meshgrid(gx, gx)
ax.contour(GX, GY, hill(GX, GY), levels=np.arange(20, 200, 20), colors="grey", linewidths=0.6)
ax.plot(road[:, 0], road[:, 1], "C3")
ax.set_aspect("equal")
plt.show()
```

```output
road length 2247 m, from height 15.9 m to 195.0 m (climb 179.1 m)
grade along the road: steepest 0.0802, median 0.0797
climb / 0.08 = 2239 m; straight-line distance start to end 823 m
```

The road spirals round the hill, crossing the contours at a shallow angle, and its grade is held at 8% (to rounding) along almost its whole length; only near the flat summit, where the hill is gentler than 8%, does it head straight up at a lower grade. A climb at 8% needs a road about 12.5 times as long as the height gained, so climbing about 180 metres takes about 2.2 kilometres of road, though the end of the road is only about 820 metres from its start in a straight line. Engineers do the same calculation with real elevation data, and the gradient tells them, at each point, which way to point the road.

::: challenge Heading for a given grade [medium]
Write `road_heading(grad, grade)` returning a unit vector (NumPy array) for a road with the given grade: if |grad| ≤ grade, head straight uphill; otherwise head at angle arccos(grade/|grad|) to the gradient, turning to the left (anticlockwise) of uphill.
```python starter
def road_heading(grad, grade):
    g_ = np.asarray(grad, float)
    return g_ / np.linalg.norm(g_)
```
```python solution
def road_heading(grad, grade):
    g_ = np.asarray(grad, float)
    gm = np.linalg.norm(g_)
    ghat = g_ / gm
    if gm <= grade:
        return ghat
    th = math.acos(grade / gm)
    return math.cos(th) * ghat + math.sin(th) * np.array([-ghat[1], ghat[0]])
```
```python test
_u = road_heading([0.0, 0.25], 0.08)
assert abs(np.linalg.norm(_u) - 1) < 1e-12 and abs(np.dot([0.0, 0.25], _u) - 0.08) < 1e-12, "Unit length and an 8% grade."
assert _u[0] < 0, "Turns to the left of uphill (uphill is +y here, so left is -x)."
assert np.allclose(road_heading([0.03, 0.04], 0.08), [0.6, 0.8]), "A gentle slope: straight up."
"SUCCESS: You chose a heading with a given grade."
```
Hint: Normalise the gradient to ĝ; the left perpendicular is (−ĝ_y, ĝ_x); combine them with cos θ and sin θ.
:::

## 5. Gradients from directional slopes in many dimensions

In n dimensions the gradient has n components, and estimating it by finite differences costs 2n function evaluations. Sometimes one directional slope is cheap but n of them are not: a simulation that takes an hour per run, or a function of a million parameters. Because D_u f = ∇f · u, a slope along a random direction is a random projection of the gradient. If u is a random unit vector in n dimensions, the average of n (D_u f) u over many directions equals ∇f exactly. Each such estimate is noisy, but it costs only 2 evaluations, and its average direction is right.

The same identity underlies **gradient checking** in machine learning: comparing the slope of the loss along one random direction, by finite differences, with ∇f · u from the code's analytic gradient tests the whole gradient with two evaluations.

::: math
\[ E\big[n\,(\nabla f\cdot u)\,u\big] = n\,E[uu^{\mathsf T}]\,\nabla f = \nabla f \quad \text{since } E[uu^{\mathsf T}] = \tfrac1n I \text{ for } u \text{ uniform on the unit sphere} \]
In code: f(x) = Σ wᵢ xᵢ² + sin(x₀x₁) in n = 50 dimensions; estimate ∇f by averaging n·D_u f·u over 50, 500 and 5,000 random directions and report the relative error and cosine similarity to the true gradient; then use one random direction to catch a bug in a "hand-coded" gradient.
:::

Predict before running: with only 50 random directions (as many as a full finite-difference gradient would need), how accurate is the average?

```python type
n_dim = 50
w = np.linspace(0.5, 3.0, n_dim)
def fn(x):
    return np.sum(w * x ** 2) + math.sin(x[0] * x[1])
def grad_fn(x):
    gr = 2 * w * x
    gr[0] += x[1] * math.cos(x[0] * x[1])
    gr[1] += x[0] * math.cos(x[0] * x[1])
    return gr
x_pt = np.random.default_rng(3).normal(0, 1, n_dim)
true_g = grad_fn(x_pt)
rng = np.random.default_rng(199)
for M in (50, 500, 5000):
    est = np.zeros(n_dim)
    for _ in range(M):
        u = rng.normal(size=n_dim)
        u /= np.linalg.norm(u)
        slope = (fn(x_pt + 1e-5 * u) - fn(x_pt - 1e-5 * u)) / 2e-5
        est += n_dim * slope * u
    est /= M
    rel = np.linalg.norm(est - true_g) / np.linalg.norm(true_g)
    cos_sim = est @ true_g / (np.linalg.norm(est) * np.linalg.norm(true_g))
    print(f"{M:5d} directions ({2 * M} evaluations): relative error {rel:.3f}, cosine similarity {cos_sim:.3f}")
def buggy_grad(x):
    gr = grad_fn(x)
    gr[17] *= 0.9
    return gr
u = rng.normal(size=n_dim)
u /= np.linalg.norm(u)
fd = (fn(x_pt + 1e-5 * u) - fn(x_pt - 1e-5 * u)) / 2e-5
print(f"gradient check along one random direction: finite difference {fd:.6f}, correct gradient . u {grad_fn(x_pt) @ u:.6f}, buggy gradient . u {buggy_grad(x_pt) @ u:.6f}")
```

```output
   50 directions (100 evaluations): relative error 1.110, cosine similarity 0.738
  500 directions (1000 evaluations): relative error 0.318, cosine similarity 0.957
 5000 directions (10000 evaluations): relative error 0.099, cosine similarity 0.995
gradient check along one random direction: finite difference -3.205169, correct gradient . u -3.205169, buggy gradient . u -3.209625
```

With 50 random directions the averaged estimate is noisy, with a relative error comparable to the gradient itself, though it already points broadly the right way; the error shrinks like 1/√M, so 5,000 directions bring it down by a factor of ten. For a precise gradient in 50 dimensions, 100 evaluations of coordinate-wise finite differences are better; random directions win when only a rough uphill direction is needed and each evaluation is expensive, as in stochastic optimisation of simulations. The gradient check is decisive with just two evaluations: the finite-difference slope along one random direction matches the correct gradient's dot product to many digits, while the buggy gradient, with one component wrong by 10%, gives a visibly different value.

## Reference: directional derivatives and tangent planes

- D_u f = ∇f · u = |∇f| cos θ for unit u: maximum |∇f| along ∇f, zero along contours.
- Tangent line or plane to F = 0 at p: ∇F(p) · (q − p) = 0; graph: z = f(p) + ∇f(p) · (x − p); error O(distance²).
- Steepest ascent: dr/dt = ∇f; paths cross contours at right angles and reach local maxima; basins of attraction.
- Constant-grade road: heading at arccos(G/|∇f|) from uphill.
- n E[(∇f · u) u] = ∇f for random unit u; gradient checking along a random direction.

As a transfer task, take the hill of section 4 and add a second, smaller summit. Trace streams *down* from 20 points spread over both hills by following the negative gradient, and colour each starting point by which way it drains: north, south, east or west off the map. Find the watershed between the two summits, and the saddle point the watershed passes through, and check that the stream paths cross contours at right angles. The next lesson follows derivatives through compositions of many functions: the multivariable chain rule and computational graphs.
