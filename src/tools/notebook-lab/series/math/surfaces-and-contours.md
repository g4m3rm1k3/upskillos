# Surfaces and contour plots

The likelihoods of the last lesson depended on two parameters at once, and the maximum was the top of a hill in a two-dimensional landscape. This block of lessons is about such landscapes: functions f(x, y) of two (and later more) variables, their slopes, their curvature, and how to find their highest and lowest points. Before any calculus, it pays to learn to *read* them.

[Functions of two variables](#/notebook-lab?lesson=math-functions-of-two-variables) evaluated surfaces on grids and took slices. This lesson goes further into the geometry. A **contour plot** draws **level curves**, the sets where f(x, y) = c for a chosen list of values c, like the lines on a hiking map. From the contours alone one can read off steepness, peaks, pits and passes, measure the area of a region where f is below a threshold, and see why some functions of two variables behave strangely at a single point.

The demos use matplotlib's contouring, then extract the actual curves it computed so they can be measured. Prerequisites: [functions of two variables](#/notebook-lab?lesson=math-functions-of-two-variables), [partial derivatives and the gradient](#/notebook-lab?lesson=math-partial-derivatives-and-the-gradient) and [maximum likelihood](#/notebook-lab?lesson=math-maximum-likelihood). Run the demos in order: the first one imports the libraries the rest use.

## 1. Reading steepness from contour spacing

On a contour map with equally spaced levels, every contour line marks a further rise of Δc. Where the lines crowd together the ground rises quickly; where they spread out it is nearly flat. Walking straight uphill, across the contours, from one line to the next covers a horizontal distance d, so the slope there is about Δc / d. That slope is the magnitude of the **gradient**, |∇f|, which the earlier lesson introduced: the steepest rate of increase, which points straight across the contours.

The demo builds a terrain from three Gaussian hills, measures the distance between neighbouring contours along a line through one hill, and compares Δc / d with the true gradient magnitude computed from the partial derivatives.

::: math
\[ |\nabla f| \approx \frac{\Delta c}{d}, \qquad f(x, y) = \sum_j h_j \exp\!\Big(-\frac{(x - a_j)^2 + (y - b_j)^2}{2s_j^2}\Big) \]
In code: build the terrain on a 400 × 400 grid; draw 15 contour levels; walk along the line y = 0 from the summit at x = 0 outwards, find where f crosses each contour level by interpolation, and compare Δc/d between neighbouring crossings with the exact |∇f| at the midpoints.
:::

Predict before running: where along the walk will the contour lines be closest together?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

hills = [(100.0, 0.0, 0.0, 1.0), (60.0, 2.5, 1.5, 0.7), (45.0, -1.5, 2.5, 0.9)]
def terrain(x, y):
    return sum(h * np.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * s ** 2)) for h, a, b, s in hills)
def grad_terrain(x, y):
    gx = sum(-h * (x - a) / s ** 2 * np.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * s ** 2)) for h, a, b, s in hills)
    gy = sum(-h * (y - b) / s ** 2 * np.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * s ** 2)) for h, a, b, s in hills)
    return gx, gy
xs = np.linspace(-4, 5, 400)
ys = np.linspace(-3, 5, 400)
X, Y = np.meshgrid(xs, ys)
Z = terrain(X, Y)
step = 10.0
levels = np.arange(step, 101, step)
fig, ax = plt.subplots(figsize=(6, 5))
cs = ax.contour(X, Y, Z, levels=levels)
ax.clabel(cs, fontsize=7)
ax.axhline(0, color="k", linewidth=0.6)
ax.set_aspect("equal")
plt.show()
walk_x = np.linspace(0.0, -3.5, 20001)
walk_f = terrain(walk_x, 0.0)
crossings = []
for c in levels[::-1]:
    i = np.argmax(walk_f < c)
    if walk_f[i] < c <= walk_f[i - 1]:
        t = (walk_f[i - 1] - c) / (walk_f[i - 1] - walk_f[i])
        crossings.append((c, walk_x[i - 1] + t * (walk_x[i] - walk_x[i - 1])))
rows = []
for (c1, x1), (c2, x2) in zip(crossings, crossings[1:]):
    d = abs(x2 - x1)
    gx, gy = grad_terrain((x1 + x2) / 2, 0.0)
    rows.append({"between levels": f"{c1:.0f}-{c2:.0f}", "spacing d": d, "step/d": step / d, "exact |grad f|": math.hypot(gx, gy)})
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

```output
between levels  spacing d  step/d  exact |grad f|
        100-90      0.396  25.235          25.752
         90-80      0.209  47.886          48.150
         80-70      0.177  56.403          56.620
         70-60      0.167  59.748          59.944
         60-50      0.168  59.425          59.609
         50-40      0.179  56.017          56.190
         40-30      0.201  49.727          49.883
         30-20      0.247  40.472          40.588
         20-10      0.361  27.714          27.692
```

Walking down from the summit along y = 0, the first contours are widely spaced, then they crowd together on the steep flank, and then they spread out again towards the flat lowland. The estimate Δc / d tracks the exact gradient magnitude closely all the way: it is the average slope between two contours, so it matches best where the slope changes little between them. The steepest part of a Gaussian hill is one width s from its centre, here at a distance of about 1, which is where the spacing is smallest. A contour map is therefore a complete picture of the slope as well as the height.

## 2. Measuring regions bounded by contours

A contour line encloses a region, the set where f is above (or below) the level. Its area is often what matters: the area of a lake when the water reaches a given height, the region of parameter values the data do not reject, or the land above a flood level. Matplotlib returns each contour level as one path: an array of vertices plus a code for each, where code 1 (MOVETO) starts a new curve and code 79 closes one. Splitting at the MOVETO codes gives the separate curves, and the area inside each follows from the **shoelace formula**. (The path's `to_polygons` method looks like a shortcut, but it simplifies long paths to a handful of points, which ruins the area.)

For a quadratic bowl f(x, y) = ax² + 2bxy + cy² with ac − b² > 0, the level curve f = k is an ellipse of area πk / √(ac − b²), so the contour-based area can be checked exactly. The 95% likelihood regions of the last lesson are regions of this kind, approximately.

::: math
\[ A = \tfrac12\Big|\sum_{i=1}^{m} (x_i y_{i+1} - x_{i+1} y_i)\Big|, \qquad \{ax^2 + 2bxy + cy^2 \le k\} \text{ has area } \frac{\pi k}{\sqrt{ac - b^2}} \]
In code: contour f = 3x² + 2xy + 2y² at k = 1, 4 and 9 on a fine grid; split each contour's path into separate curves at its MOVETO codes (code 1), apply the shoelace formula, and compare with the exact area.
:::

Predict before running: how does the enclosed area change when k goes from 1 to 4?

```python type
def curves(path):
    v, codes = path.vertices, path.codes
    if codes is None:
        return [v]
    keep = codes != 79
    v, codes = v[keep], codes[keep]
    return np.split(v, np.where(codes == 1)[0][1:])
def shoelace(pts):
    x, y = pts[:, 0], pts[:, 1]
    return 0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))
a, b, c = 3.0, 1.0, 2.0
g = np.linspace(-3, 3, 801)
GX, GY = np.meshgrid(g, g)
F = a * GX ** 2 + 2 * b * GX * GY + c * GY ** 2
fig, ax = plt.subplots(figsize=(4, 4))
cs2 = ax.contour(GX, GY, F, levels=[1, 4, 9])
ax.set_aspect("equal")
plt.show()
for k, path in zip([1, 4, 9], cs2.get_paths()):
    polys = curves(path)
    area = sum(shoelace(p) for p in polys)
    exact = math.pi * k / math.sqrt(a * c - b * b)
    print(f"k = {k}: {len(polys)} curve(s), shoelace area {area:.5f}, exact {exact:.5f}, relative error {abs(area - exact) / exact:.1e}")
```

```output
k = 1: 1 curve(s), shoelace area 1.40490, exact 1.40496, relative error 4.5e-05
k = 4: 1 curve(s), shoelace area 5.61979, exact 5.61985, relative error 1.1e-05
k = 9: 1 curve(s), shoelace area 12.64460, exact 12.64467, relative error 5.0e-06
```

Each level gives a single closed ellipse, and the shoelace area agrees with the exact formula to about one part in ten thousand or better; the small error comes from the contour being a polygon through interpolated grid points. Quadrupling k from 1 to 4 quadruples the area, because the ellipse's axes scale with √k. Since all three ellipses have the same shape and orientation, set by a, b and c, the contours of a quadratic bowl are nested scaled copies of one ellipse.

::: challenge Polygon area [easy]
Write `polygon_area(xs, ys)` returning the area of the polygon with vertices (xs[i], ys[i]) in order, by the shoelace formula. The polygon is closed implicitly: the last vertex connects back to the first.
```python starter
def polygon_area(xs, ys):
    x, y = np.asarray(xs, float), np.asarray(ys, float)
    return float((x.max() - x.min()) * (y.max() - y.min()))
```
```python solution
def polygon_area(xs, ys):
    x, y = np.asarray(xs, float), np.asarray(ys, float)
    return float(0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))))
```
```python test
assert abs(polygon_area([0, 4, 0], [0, 0, 3]) - 6) < 1e-12, "A right triangle with legs 4 and 3."
assert abs(polygon_area([0, 2, 2, 1, 0], [0, 0, 2, 1, 2]) - 3) < 1e-12, "A non-convex pentagon (a square with a notch)."
_t = np.linspace(0, 2 * np.pi, 2001)[:-1]
assert abs(polygon_area(np.cos(_t), np.sin(_t)) - np.pi) < 1e-5, "A fine polygon approximates the unit circle."
"SUCCESS: You computed a polygon's area with the shoelace formula."
```
Hint: Sum x[i]·y[i+1] − x[i+1]·y[i] with wrap-around (`np.roll`), halve it and take the absolute value.
:::

## 3. Peaks, pits and passes

Contours show the **critical points** of a surface, where it is locally flat. Around a peak or a pit, the contours form small closed loops, nested like target rings. At a **saddle point**, or mountain pass, two contours at the saddle's own height cross in an X: along one direction the ground rises, along the perpendicular direction it falls.

A simple test separates them without any derivatives. Walk around a small circle centred on the point and record whether f is above or below its value at the centre. At a maximum, f is below all the way round: no sign changes. At a minimum, above all the way: no sign changes. At an ordinary saddle the sign alternates up, down, up, down: four changes. A **monkey saddle**, f = x³ − 3xy², has three ridges and three valleys and six changes, a place for a monkey's tail as well as its legs.

::: math
\[ \text{count sign changes of } f(x_0 + r\cos t, y_0 + r\sin t) - f(x_0, y_0) \text{ for } t \in [0, 2\pi): \ 0 \Rightarrow \text{extremum},\ 4 \Rightarrow \text{saddle},\ 6 \Rightarrow \text{monkey saddle} \]
In code: find the terrain's critical points by minimising |∇f|² from many starting points, keep the distinct ones, classify each by sign changes around a circle of radius 0.05, and also classify the origin for x² − y², x³ − 3xy² and x² + y².
:::

Predict before running: how many saddle points does a landscape of three hills have between them?

```python type
def sign_changes(f, x0, y0, r=0.05, m=360):
    t = np.linspace(0, 2 * np.pi, m, endpoint=False)
    s = np.sign(f(x0 + r * np.cos(t), y0 + r * np.sin(t)) - f(x0, y0))
    return int(np.sum(s != np.roll(s, 1)))
def grad_sq(p):
    gx, gy = grad_terrain(p[0], p[1])
    return gx * gx + gy * gy
found = []
for x0 in np.linspace(-3, 4, 15):
    for y0 in np.linspace(-2, 4, 13):
        r = optimize.minimize(grad_sq, [x0, y0], method="BFGS", options={"gtol": 1e-12})
        px, py = r.x
        if r.fun < 1e-10 and -4 < px < 5 and -3 < py < 5 and terrain(px, py) > 5:
            if all(math.hypot(px - qx, py - qy) > 0.05 for qx, qy in found):
                found.append((px, py))
kinds = {0: "extremum", 4: "saddle"}
for px, py in sorted(found):
    ch = sign_changes(terrain, px, py)
    kind = kinds.get(ch, f"{ch} changes")
    if ch == 0:
        kind = "peak" if terrain(px + 0.05, py) < terrain(px, py) else "pit"
    print(f"critical point ({px:6.3f}, {py:6.3f}), height {terrain(px, py):6.2f}: {ch} sign changes -> {kind}")
for name, fn in (("x^2 - y^2", lambda x, y: x ** 2 - y ** 2), ("x^3 - 3xy^2", lambda x, y: x ** 3 - 3 * x * y ** 2), ("x^2 + y^2", lambda x, y: x ** 2 + y ** 2)):
    print(f"origin of {name}: {sign_changes(fn, 0.0, 0.0)} sign changes")
```

```output
critical point (-1.451,  2.418), height  46.62: 0 sign changes -> peak
critical point (-0.992,  1.653), height  40.24: 4 sign changes -> saddle
critical point (-0.004,  0.008), height 100.25: 0 sign changes -> peak
critical point ( 1.519,  0.914), height  36.64: 4 sign changes -> saddle
critical point ( 2.468,  1.481), height  61.51: 0 sign changes -> peak
origin of x^2 - y^2: 4 sign changes
origin of x^3 - 3xy^2: 6 sign changes
origin of x^2 + y^2: 0 sign changes
```

The search finds the three summits, each with no sign changes around it, and two saddle points, each with four sign changes. Between two hills joined by a ridge, the lowest point along the ridge is a pass. Here the tall central hill is joined by a ridge to each of the smaller hills, at heights of about 40 and 37, but the two smaller hills are not joined directly, so there are two passes, not three. (The search ignores the near-flat lowland, where tiny gradients would produce spurious points.) The test functions confirm the counts: an ordinary saddle has four sign changes, the monkey saddle six, and the bowl none. Morse theory relates the counts: for a landscape that falls away to a flat plain, peaks minus saddles plus pits equals 1, here 3 − 2 + 0, which is why every extra hill brings a pass with it.

::: challenge Classify a critical point [medium]
Write `classify(f, x0, y0, r=0.01)` returning "maximum", "minimum" or "saddle" for a critical point of `f` at (x0, y0): count the sign changes of f − f(x0, y0) at 720 points round a circle of radius r; with none, compare one point on the circle with the centre to decide between maximum and minimum; otherwise return "saddle".
```python starter
def classify(f, x0, y0, r=0.01):
    return "maximum" if f(x0, y0) > 0 else "minimum"
```
```python solution
def classify(f, x0, y0, r=0.01):
    t = np.linspace(0, 2 * np.pi, 720, endpoint=False)
    d = f(x0 + r * np.cos(t), y0 + r * np.sin(t)) - f(x0, y0)
    s = np.sign(d)
    if np.sum(s != np.roll(s, 1)) > 0:
        return "saddle"
    return "maximum" if d[0] < 0 else "minimum"
```
```python test
assert classify(lambda x, y: 5 - x ** 2 - y ** 2, 0.0, 0.0) == "maximum", "A positive peak."
assert classify(lambda x, y: -3 + (x - 1) ** 2 + 2 * (y + 1) ** 2, 1.0, -1.0) == "minimum", "A pit below zero."
assert classify(lambda x, y: x * y + 10, 0.0, 0.0) == "saddle", "xy has a saddle at the origin."
assert classify(lambda x, y: -10 - x ** 2 - y ** 2, 0.0, 0.0) == "maximum", "A peak with negative height."
"SUCCESS: You classified critical points from the surrounding values."
```
Hint: Compute the differences around the circle; any sign change means a saddle; otherwise the sign of any one difference tells maximum from minimum.
:::

## 4. Limits along paths

For a function of one variable, approaching a point from the left and from the right is all there is to check. In two variables, a point can be approached along infinitely many paths, and the function may approach different values along different ones; then it has no limit there, and no way to define it at that point to make it continuous. Contour plots expose this: if several contours converge on a single point, the function takes all those values arbitrarily close to it.

f(x, y) = xy/(x² + y²) is a classic example. Along the line y = mx it equals m/(1 + m²) everywhere, a constant that depends on the slope, so every contour is a line through the origin. A subtler example, g(x, y) = x²y/(x⁴ + y²), tends to 0 along every straight line through the origin, yet along the parabola y = x² it equals ½. Checking straight lines is not enough.

::: math
\[ f(x, mx) = \frac{m}{1 + m^2}, \qquad g(x, mx) = \frac{m x}{x^2 + m^2} \to 0, \qquad g(x, x^2) = \frac{x^4}{2x^4} = \frac12 \]
In code: evaluate f and g approaching the origin along several lines and along the parabola y = x² at distances 10⁻¹ to 10⁻⁵; draw f's contours, which all pass through the origin.
:::

Predict before running: does g approach 0 along the parabola y = x² as well?

```python type
def f_xy(x, y):
    return x * y / (x ** 2 + y ** 2)
def g_xy(x, y):
    return x ** 2 * y / (x ** 4 + y ** 2)
ds = [1e-1, 1e-3, 1e-5]
rows = []
for label, path in (("y = 0", lambda t: (t, 0 * t)), ("y = x", lambda t: (t, t)), ("y = 3x", lambda t: (t, 3 * t)), ("y = x^2", lambda t: (t, t ** 2))):
    for t in ds:
        x, y = path(t)
        rows.append({"path": label, "x": t, "f": f_xy(x, y), "g": g_xy(x, y)})
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.6g}"))
gg = np.linspace(-1, 1, 401)
GX2, GY2 = np.meshgrid(gg, gg)
with np.errstate(invalid="ignore", divide="ignore"):
    FZ = f_xy(GX2, GY2)
fig, ax = plt.subplots(figsize=(4, 4))
ax.contour(GX2, GY2, FZ, levels=np.linspace(-0.45, 0.45, 10))
ax.set_aspect("equal")
plt.show()
```

```output
   path     x           f           g
  y = 0   0.1           0           0
  y = 0 0.001           0           0
  y = 0 1e-05           0           0
  y = x   0.1         0.5   0.0990099
  y = x 0.001         0.5 0.000999999
  y = x 1e-05         0.5       1e-05
 y = 3x   0.1         0.3   0.0332963
 y = 3x 0.001         0.3 0.000333333
 y = 3x 1e-05         0.3 3.33333e-06
y = x^2   0.1   0.0990099         0.5
y = x^2 0.001 0.000999999         0.5
y = x^2 1e-05       1e-05         0.5
```

Along each straight line, f is constant: 0 along the x-axis, ½ along y = x and 0.3 along y = 3x, however close to the origin we go, so f has no limit at the origin, and its contour plot is a fan of straight lines all meeting there. The function g does approach 0 along every straight line, at a rate proportional to the distance, but along the parabola y = x² it equals exactly ½ at every distance. A function can look continuous along every straight line through a point and still fail to have a limit there. Such points also matter in practice: a numerical method that evaluates a function near such a point may get any answer in a range, depending on the direction from which it approaches.

## 5. Level sets that change shape

A single contour f = c can consist of one curve, several separate curves, or curves that touch, and the number of pieces can change abruptly as c passes through the height of a critical point. The **Cassini ovals**, the points whose distances to two foci (±1, 0) multiply to c², show this clearly. For c > 1 the level set is one oval enclosing both foci; for c < 1 it splits into two separate ovals, one round each focus; at c = 1 exactly it is a figure-of-eight, the **lemniscate of Bernoulli**, which crosses itself at the origin, a saddle point of the distance product.

The same thing happens in a landscape: as a lake fills, separate pools merge when the water level reaches a pass. The demo counts the separate curves in the Cassini level sets as c varies.

::: math
\[ F(x, y) = \big((x - 1)^2 + y^2\big)\big((x + 1)^2 + y^2\big), \qquad \text{level set } F = c^4; \quad \text{origin: } F(0,0) = 1 \text{ is a saddle value} \]
In code: contour F at c = 0.8, 0.95, 1.05 and 1.3 on a fine grid; count the separate closed curves in each with `curves`; check numerically that the origin is a saddle point of F.
:::

Predict before running: how many separate curves will the level set have at c = 0.95, and at c = 1.05?

```python type
gc = np.linspace(-2, 2, 801)
CX, CY = np.meshgrid(gc, gc)
CF = ((CX - 1) ** 2 + CY ** 2) * ((CX + 1) ** 2 + CY ** 2)
cvals = [0.8, 0.95, 1.05, 1.3]
fig, ax = plt.subplots(figsize=(5, 4))
cs3 = ax.contour(CX, CY, CF, levels=[c ** 4 for c in cvals])
ax.plot([-1, 1], [0, 0], "k.")
ax.set_aspect("equal")
plt.show()
for c, path in zip(cvals, cs3.get_paths()):
    polys = [p for p in curves(path) if len(p) > 10]
    areas = [shoelace(p) for p in polys]
    print(f"c = {c}: {len(polys)} separate curve(s), enclosed areas {[round(float(a_), 3) for a_ in areas]}")
cass = lambda x, y: ((x - 1) ** 2 + y ** 2) * ((x + 1) ** 2 + y ** 2)
print(f"sign changes of F - 1 around the origin: {sign_changes(cass, 0.0, 0.0)} (a saddle at height {cass(0.0, 0.0)})")
```

```output
c = 0.8: 2 separate curve(s), enclosed areas [0.341, 0.341]
c = 0.95: 2 separate curve(s), enclosed areas [0.744, 0.744]
c = 1.05: 1 separate curve(s), enclosed areas [2.564]
c = 1.3: 1 separate curve(s), enclosed areas [4.808]
sign changes of F - 1 around the origin: 4 (a saddle at height 1.0)
```

Below c = 1 the level set is two separate ovals, one around each focus, and above c = 1 it is a single oval surrounding both; the change happens exactly at the height of the saddle point at the origin, where F = 1 and the sign-change count is four. The two small ovals at c = 0.8 have equal areas by symmetry, and as c rises towards 1 they grow and bulge towards each other until they meet at the origin in the figure-of-eight. Watching how the pieces of a level set appear, merge and vanish as the level rises is a way to find a landscape's critical points without computing a derivative, and it is the basis of algorithms that segment images and find the basins of optimisation problems.

## Reference: surfaces and contour plots

- Contour plot: level curves f(x, y) = c; equal level steps make spacing show steepness: |∇f| ≈ Δc / d, and the gradient crosses contours at right angles.
- Contour paths from matplotlib: `cs.get_paths()[i]` holds every curve of level i; split it at codes equal to 1 (MOVETO), and avoid `to_polygons`, which simplifies long paths; shoelace area ½|Σ(xᵢyᵢ₊₁ − xᵢ₊₁yᵢ)|.
- Quadratic bowl ax² + 2bxy + cy² ≤ k: ellipse of area πk / √(ac − b²).
- Critical points: closed loops around peaks and pits; crossing contours at saddles. Sign changes round a small circle: 0 extremum, 4 saddle, 6 monkey saddle.
- Limits in two variables must agree along every path, not only straight lines (x²y/(x⁴ + y²) along y = x²).
- Level sets change topology at critical values (Cassini ovals at c = 1).

As a transfer task, take the negative log-likelihood of a normal model, with mean μ and standard deviation σ, for a sample of 25 values. Draw its contour plot over (μ, σ), mark the maximum likelihood estimate, and draw the contour 1.92 above the minimum, the 95% likelihood region for (μ, σ) taken one at a time. Measure that region's area with the shoelace formula, check that it shrinks roughly in proportion to 1/n as the sample grows, and describe how its shape (tilted or not, symmetric or not) reflects the model. The next lesson makes the slopes of surfaces precise: partial derivatives in depth.
