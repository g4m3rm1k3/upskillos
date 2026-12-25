# Centre of mass and moments

A crane tips over if its load's turning effect beats its counterweight's. A racing car is designed with its weight low and central. A stack of books can lean out past the edge of a table by more than a whole book length, as long as each book's centre of mass sits above the one below. Every one of these depends on a single point, the **centre of mass**, where the whole weight can be imagined to act. For a few objects it is a weighted average; for a continuous body it is an integral.

[Work and fluid force](#/notebook-lab?lesson=math-work-and-fluid-force) used the centre of mass as a shortcut for pumping work and the centre of pressure for a dam. This lesson develops the idea: moments and balance for point masses, rods with varying density, centroids of plane regions, the theorem of Pappus that gives volumes of revolution from a centroid, and the leaning tower of blocks, where a centre-of-mass argument produces the harmonic series.

Prerequisites: [the definite integral](#/notebook-lab?lesson=math-the-definite-integral) and [work and fluid force](#/notebook-lab?lesson=math-work-and-fluid-force). Run the demos in order: the first one imports the libraries the rest use.

## 1. Moments and balance

A mass m at distance x from a pivot has **moment** m·x about the pivot: its turning effect (times g, it is the torque). A seesaw balances when the moments on the two sides cancel, which is why a light child far out can balance a heavy adult close in. For several masses, the centre of mass x̄ is the point about which the total moment is zero: Σmᵢ(xᵢ − x̄) = 0, so x̄ = Σmᵢxᵢ / Σmᵢ, a weighted average of positions with the masses as weights.

In two dimensions, apply the same formula to each coordinate separately. Moments about the y-axis give x̄; moments about the x-axis give ȳ. A table, a truck or a crane stays upright as long as the vertical line through its centre of mass passes within its base; once it falls outside, gravity's moment tips it over.

::: math
\[ \bar x = \frac{\sum_i m_i x_i}{\sum_i m_i}, \qquad \bar y = \frac{\sum_i m_i y_i}{\sum_i m_i}, \qquad \sum_i m_i (x_i - \bar x) = 0 \]
In code: find the centre of mass of a mobile crane (body, boom, counterweight and load), check it lies between the outriggers, and find the largest load the crane can hold at its boom tip before tipping.
:::

Predict before running: if the load doubles, does the crane's centre of mass move by more or less than half the distance to the load?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import quad

parts = {"body": (30000, 0.0, 1.5), "boom": (8000, 6.0, 5.0), "counterweight": (12000, -3.0, 1.0), "load": (5000, 14.0, 8.0)}
def com(items):
    m = sum(v[0] for v in items)
    return sum(v[0] * v[1] for v in items) / m, sum(v[0] * v[2] for v in items) / m, m
xc, yc, mt = com(parts.values())
print(f"total mass {mt:.0f} kg, centre of mass at x = {xc:.3f} m, y = {yc:.3f} m")
left_leg, right_leg = -3.5, 3.5
print(f"outriggers from {left_leg} m to {right_leg} m: stable = {left_leg < xc < right_leg}")
base = [v for k, v in parts.items() if k != "load"]
m_base = sum(v[0] for v in base)
moment_base = sum(v[0] * v[1] for v in base)
max_load = (m_base * right_leg - moment_base) / (14.0 - right_leg)
print(f"largest load at x = 14 m before x-bar reaches the right outrigger: {max_load:.0f} kg")
xc2, _, _ = com([*base, (10000, 14.0, 8.0)])
print(f"with a 10,000 kg load: x-bar = {xc2:.3f} m (moved {xc2 - xc:.3f} m)")
```

```output
total mass 55000 kg, centre of mass at x = 1.491 m, y = 2.491 m
outriggers from -3.5 m to 3.5 m: stable = True
largest load at x = 14 m before x-bar reaches the right outrigger: 15524 kg
with a 10,000 kg load: x-bar = 2.533 m (moved 1.042 m)
```

With a 5-tonne load, the centre of mass is at x ≈ 1.49 m, well inside the outriggers. The crane would tip once the centre of mass passed the right outrigger at 3.5 m, which happens for a load of about 15.5 tonnes at the boom tip. Doubling the load to 10 tonnes moves the centre of mass about 1.04 m towards it, far less than half the distance to the load, because the crane's own 50 tonnes still dominate the average.

::: challenge Centre of mass of point masses [easy]
Write `centre_of_mass(masses, points)` where `points` is a list of (x, y) pairs, returning the pair (x̄, ȳ).
```python starter
def centre_of_mass(masses, points):
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    return sum(xs) / len(xs), sum(ys) / len(ys)
```
```python solution
def centre_of_mass(masses, points):
    M = sum(masses)
    return (sum(m * p[0] for m, p in zip(masses, points)) / M,
            sum(m * p[1] for m, p in zip(masses, points)) / M)
```
```python test
assert np.allclose(centre_of_mass([1, 1], [(0, 0), (2, 0)]), (1, 0)), "Equal masses: the midpoint."
assert np.allclose(centre_of_mass([3, 1], [(0, 0), (4, 0)]), (1, 0)), "Three times the mass at 0: a quarter of the way to 4."
assert np.allclose(centre_of_mass([2, 1, 1], [(0, 0), (4, 0), (0, 4)]), (1, 1)), "Weighted average in each coordinate."
"SUCCESS: You computed a weighted average of positions."
```
Hint: Each position must be weighted by its mass: Σmᵢxᵢ divided by the total mass Σmᵢ, not a plain average.
:::

## 2. Rods with varying density

For a thin rod lying along [a, b] with linear density λ(x) in kg/m, cut it into short pieces of length dx. Each has mass λ(x) dx and moment x·λ(x) dx about 0. The sums become integrals: the mass is M = ∫λ dx, the moment is ∫xλ dx, and x̄ = ∫xλ dx / ∫λ dx. For a uniform rod, x̄ is the midpoint; heavier towards one end, x̄ moves that way.

This is how the **balance point** of a cricket bat, a golf club or a tennis racket is found and tuned. Designers move mass along the frame to set the balance point, which changes how the swing feels. A related integral, ∫(x − x̄)²λ dx, the **moment of inertia**, measures how hard the object is to swing, and grows quickly when mass moves away from the centre.

::: math
\[ M = \int_a^b \lambda(x)\,dx, \qquad \bar x = \frac{1}{M}\int_a^b x\,\lambda(x)\,dx, \qquad I = \int_a^b (x - \bar x)^2\,\lambda(x)\,dx \]
In code: for an 85 cm bat whose density grows from 0.6 kg/m at the handle to 1.6 kg/m at the tip as λ(x) = 0.6 + x²/0.85² × 1.0, find its mass, balance point and moment of inertia about the balance point, and compare with a uniform rod of the same mass.
:::

Predict before running: is the bat's balance point nearer the handle or the tip?

```python type
Lb = 0.85
lam = lambda s: 0.6 + (s / Lb) ** 2 * 1.0
M = quad(lam, 0, Lb)[0]
xbar = quad(lambda s: s * lam(s), 0, Lb)[0] / M
I_bat = quad(lambda s: (s - xbar) ** 2 * lam(s), 0, Lb)[0]
I_uniform = M * Lb ** 2 / 12
print(f"bat: mass {M:.4f} kg, balance point {xbar * 100:.2f} cm from the handle end ({100 * xbar / Lb:.1f}% of the length)")
print(f"moment of inertia about the balance point {I_bat:.5f} kg m^2; uniform rod of the same mass {I_uniform:.5f} kg m^2")
xs = np.linspace(0, Lb, 200)
plt.plot(xs * 100, lam(xs)); plt.axvline(xbar * 100, ls="--", color="gray", label="balance point")
plt.xlabel("distance from handle (cm)"); plt.ylabel("density (kg/m)"); plt.legend(); plt.show()
```

```output
bat: mass 0.7933 kg, balance point 50.09 cm from the handle end (58.9% of the length)
moment of inertia about the balance point 0.04661 kg m^2; uniform rod of the same mass 0.04777 kg m^2
```

The bat weighs about 0.79 kg and balances about 50 cm from the handle, 59% of the way along, past the middle because the heavy end pulls the average outward. Its moment of inertia about the balance point is slightly less than a uniform rod's of the same mass: shifting mass to one end moves the pivot with it, which partly offsets the effect.

## 3. Centroids of plane regions

For a flat plate of uniform density, the centre of mass is the **centroid** of its shape. For a region between y = g(x) below and y = f(x) above, on a ≤ x ≤ b, slice it into thin vertical strips. A strip at x has area (f − g) dx, its own centre at height (f + g)/2, and moment about the y-axis x(f − g) dx. Its moment about the x-axis is its area times its centre height, ½(f² − g²) dx. Integrating and dividing by the area A gives x̄ and ȳ.

For a semicircular plate of radius r, the centroid is at height 4r/(3π) ≈ 0.424r above the diameter, below the halfway mark because the semicircle is widest at its base. For a triangle, it is a third of the way up from the base. Centroids are used to place the neutral axis of beams, the attachment points of brackets, and the centre of buoyancy of a ship's hull.

::: math
\[ A = \int_a^b (f - g)\,dx, \qquad \bar x = \frac1A\int_a^b x\,(f - g)\,dx, \qquad \bar y = \frac1A\int_a^b \tfrac12\big(f^2 - g^2\big)\,dx, \qquad \text{semicircle: } \bar y = \frac{4r}{3\pi} \]
In code: compute the centroids of a semicircle of radius 1, a triangle with vertices (0, 0), (3, 0) and (0, 2), and the region between y = √x and y = x², and check the first two against their formulas.
:::

Predict before running: where is the centroid of the region between y = √x and y = x² on [0, 1], given its symmetry about the line y = x?

```python type
def centroid(f, g, a, b):
    A = quad(lambda s: f(s) - g(s), a, b)[0]
    xb = quad(lambda s: s * (f(s) - g(s)), a, b)[0] / A
    yb = quad(lambda s: 0.5 * (f(s) ** 2 - g(s) ** 2), a, b)[0] / A
    return A, xb, yb
zero = lambda s: 0.0
A, xb, yb = centroid(lambda s: math.sqrt(max(0.0, 1 - s * s)), zero, -1, 1)
print(f"semicircle r = 1: area {A:.6f}, centroid ({xb:.6f}, {yb:.6f}); 4/(3 pi) = {4 / (3 * math.pi):.6f}")
A, xb, yb = centroid(lambda s: 2 - 2 * s / 3, zero, 0, 3)
print(f"triangle (0,0), (3,0), (0,2): area {A:.6f}, centroid ({xb:.6f}, {yb:.6f}); vertex average (1, 2/3)")
A, xb, yb = centroid(math.sqrt, lambda s: s * s, 0, 1)
print(f"between sqrt x and x^2: area {A:.6f}, centroid ({xb:.6f}, {yb:.6f})")
```

```output
semicircle r = 1: area 1.570796, centroid (0.000000, 0.424413); 4/(3 pi) = 0.424413
triangle (0,0), (3,0), (0,2): area 3.000000, centroid (1.000000, 0.666667); vertex average (1, 2/3)
between sqrt x and x^2: area 0.333333, centroid (0.450000, 0.450000)
```

The semicircle's centroid is at (0, 0.424413), matching 4/(3π). The triangle's is at (1, ⅔), the average of its vertices, a third of the way across and a third of the way up. The region between √x and x² is symmetric about y = x, so its centroid lies on that line, at (0.45, 0.45) with area ⅓.

::: challenge Centroid of a region [medium]
Write `region_centroid(f, g, a, b, n=20000)` returning (x̄, ȳ) for the region between g (below) and f (above) on [a, b], using midpoint sums with n strips. f and g accept NumPy arrays.
```python starter
def region_centroid(f, g, a, b, n=20000):
    h = (b - a) / n
    xs = a + (np.arange(n) + 0.5) * h
    height = f(xs) - g(xs)
    A = np.sum(height) * h
    xbar = np.sum(xs * height) * h / A
    ybar = np.mean((f(xs) + g(xs)) / 2)
    return xbar, ybar
```
```python solution
def region_centroid(f, g, a, b, n=20000):
    h = (b - a) / n
    xs = a + (np.arange(n) + 0.5) * h
    fv, gv = f(xs), g(xs)
    A = np.sum(fv - gv) * h
    xbar = np.sum(xs * (fv - gv)) * h / A
    ybar = np.sum(0.5 * (fv ** 2 - gv ** 2)) * h / A
    return xbar, ybar
```
```python test
_z = lambda s: np.zeros_like(s)
_xb, _yb = region_centroid(lambda s: np.sqrt(np.maximum(0, 1 - s * s)), _z, -1, 1)
assert abs(_xb) < 1e-6 and abs(_yb - 4 / (3 * math.pi)) < 1e-5, "Semicircle: 4/(3 pi) above the diameter."
_xb, _yb = region_centroid(lambda s: 2 - 2 * s / 3, _z, 0, 3)
assert abs(_xb - 1) < 1e-6 and abs(_yb - 2 / 3) < 1e-6, "Triangle: one third of the way up, not half."
_xb, _yb = region_centroid(lambda s: s + 1, lambda s: s - 1, 0, 2)
assert abs(_xb - 1) < 1e-6 and abs(_yb - 1) < 1e-6, "A slanted strip of constant height: centroid at its middle."
"SUCCESS: You computed the centroid of a region by integration."
```
Hint: ȳ is a weighted average of the strips' centre heights (f + g)/2, weighted by their areas (f − g) dx. Their product is ½(f² − g²) dx; integrate that and divide by A.
:::

## 4. The theorem of Pappus: volumes from centroids

Spin a plane region about an axis it does not cross, and it sweeps out a solid of revolution. Pappus of Alexandria noticed, about 1700 years ago, that its volume is the region's area times the distance its centroid travels: V = A · 2πd, where d is the centroid's distance from the axis. The surface area obeys the same rule with the curve's length and its own centroid.

The theorem turns a hard volume into a centroid. A doughnut (torus) made by spinning a circle of radius r whose centre is R from the axis has volume πr² · 2πR = 2π²Rr². A ring made by spinning a semicircle uses the centroid 4r/(3π) found above. Engineers use it for the volumes of tyres, O-rings, pipe bends and machined grooves.

::: math
\[ V = 2\pi\,d\,A, \qquad \text{torus: } V = 2\pi R \cdot \pi r^2 = 2\pi^2 R r^2, \qquad \text{shells: } V = \int_a^b 2\pi x\,\big(f(x) - g(x)\big)\,dx \]
In code: compute the volume of a torus with R = 3 and r = 1 by Pappus and by the shell integral, then spin the region between √x and x² about the y-axis and compare Pappus with the shell integral.
:::

Predict before running: if the region between √x and x² is spun about the y-axis, how far does its centroid travel?

```python type
Rt, rt = 3.0, 1.0
V_pappus = 2 * math.pi * Rt * math.pi * rt ** 2
half = lambda s: math.sqrt(max(0.0, rt ** 2 - (s - Rt) ** 2))
V_shell = quad(lambda s: 2 * math.pi * s * 2 * half(s), Rt - rt, Rt + rt)[0]
print(f"torus R = 3, r = 1: Pappus {V_pappus:.6f}, shell integral {V_shell:.6f}, 2 pi^2 R r^2 = {2 * math.pi ** 2 * Rt * rt ** 2:.6f}")
A, xb, yb = centroid(math.sqrt, lambda s: s * s, 0, 1)
V_p = 2 * math.pi * xb * A
V_s = quad(lambda s: 2 * math.pi * s * (math.sqrt(s) - s * s), 0, 1)[0]
print(f"region between sqrt x and x^2 about the y-axis: centroid travels {2 * math.pi * xb:.6f}, Pappus {V_p:.6f}, shells {V_s:.6f}, exact 3 pi/10 = {3 * math.pi / 10:.6f}")
```

```output
torus R = 3, r = 1: Pappus 59.217626, shell integral 59.217626, 2 pi^2 R r^2 = 59.217626
region between sqrt x and x^2 about the y-axis: centroid travels 2.827433, Pappus 0.942478, shells 0.942478, exact 3 pi/10 = 0.942478
```

The torus has volume 2π²·3 ≈ 59.22 by both routes. The region between √x and x² has its centroid 0.45 from the y-axis, so it travels 2π × 0.45 ≈ 2.83, and its volume is that times the area ⅓, which is 3π/10 ≈ 0.94, agreeing with the shell integral. The shell integral is Pappus applied to each thin strip, and summing them gives Pappus for the whole region.

## 5. The leaning tower of blocks

Stack identical blocks of length 1 at the edge of a table, each shifted outward as far as possible without the stack toppling. The rule is the balance condition from section 1: the combined centre of mass of all the blocks above any block must lie at or inside that block's edge, and the centre of mass of the whole stack must lie at or inside the table's edge. Working from the top down, the top block can overhang the one below by ½; the top two together can overhang the third by ¼; the top three, the fourth by ⅙; and in general the top k blocks overhang the next by 1/(2k).

The total overhang of n blocks is ½(1 + ½ + ⅓ + … + 1/n), half the harmonic series. With just four blocks it is 25/24, more than one block length: the top block is entirely beyond the table. Because the harmonic series grows without bound, ln n, any overhang is possible with enough blocks, but slowly: an overhang of 3 block lengths needs 227 blocks.

::: math
\[ \text{offset of block } k \text{ (from the top) over block } k + 1 = \frac{1}{2k}, \qquad \text{overhang}(n) = \frac12\sum_{k=1}^{n} \frac1k \approx \frac12(\ln n + 0.5772) \]
In code: build a stack of 8 blocks with these offsets, check the balance condition at every level by computing centres of mass, print the overhang, and find how many blocks give an overhang of 2 and of 3.
:::

Predict before running: how many blocks are needed for the top block to clear the table edge entirely?

```python type
n = 8
R = [sum(1 / (2 * j) for j in range(k, n + 1)) for k in range(1, n + 1)]
centres = [r - 0.5 for r in R]
print(f"right edges of blocks 1 (top) to {n} (bottom), table edge at 0: " + ", ".join(f"{e:.4f}" for e in R))
for k in range(1, n + 1):
    above = np.mean(centres[:k])
    support = R[k] if k < n else 0.0
    print(f"  top {k} block(s): centre of mass at {above:+.4f}, supporting edge at {support:.4f}, balanced: {above <= support + 1e-12}")
print(f"overhang beyond the table: {R[0]:.6f}, half harmonic sum {0.5 * sum(1 / k for k in range(1, n + 1)):.6f}")
for target in (1, 2, 3):
    s, m = 0.0, 0
    while s < target:
        m += 1
        s += 1 / (2 * m)
    print(f"overhang of {target} block length(s) needs {m} blocks")
```

```output
right edges of blocks 1 (top) to 8 (bottom), table edge at 0: 1.3589, 0.8589, 0.6089, 0.4423, 0.3173, 0.2173, 0.1339, 0.0625
  top 1 block(s): centre of mass at +0.8589, supporting edge at 0.8589, balanced: True
  top 2 block(s): centre of mass at +0.6089, supporting edge at 0.6089, balanced: True
  top 3 block(s): centre of mass at +0.4423, supporting edge at 0.4423, balanced: True
  top 4 block(s): centre of mass at +0.3173, supporting edge at 0.3173, balanced: True
  top 5 block(s): centre of mass at +0.2173, supporting edge at 0.2173, balanced: True
  top 6 block(s): centre of mass at +0.1339, supporting edge at 0.1339, balanced: True
  top 7 block(s): centre of mass at +0.0625, supporting edge at 0.0625, balanced: True
  top 8 block(s): centre of mass at +0.0000, supporting edge at 0.0000, balanced: True
overhang beyond the table: 1.358929, half harmonic sum 1.358929
overhang of 1 block length(s) needs 4 blocks
overhang of 2 block length(s) needs 31 blocks
overhang of 3 block length(s) needs 227 blocks
```

Each level balances exactly: the centre of mass of the blocks above sits right on the supporting edge, which is what "as far as possible" means. Eight blocks overhang the table by about 1.36 block lengths. The top block clears the table with 4 blocks; an overhang of 2 needs 31, and an overhang of 3 needs 227. The overhang grows without limit, but only logarithmically.

::: challenge Harmonic overhang [medium]
Write `blocks_needed(d)` returning the smallest number n of unit-length blocks whose maximum overhang ½(1 + ½ + … + 1/n) is at least d.
```python starter
def blocks_needed(d):
    return math.ceil(2 * d)
```
```python solution
def blocks_needed(d):
    total, n = 0.0, 0
    while total < d:
        n += 1
        total += 1 / (2 * n)
    return n
```
```python test
assert blocks_needed(0.5) == 1, "One block overhangs by 1/2."
assert blocks_needed(1.0) == 4, "1/2 + 1/4 + 1/6 = 11/12 < 1, but adding 1/8 gives 25/24."
assert blocks_needed(2.0) == 31, "The harmonic series grows slowly."
assert blocks_needed(3.0) == 227, "Each extra block length needs about e^2 = 7.4 times as many blocks."
"SUCCESS: You turned a balance argument into the harmonic series."
```
Hint: Add 1/(2n) for n = 1, 2, 3, … until the total reaches d. The total grows like ½ ln n, far slower than linearly.
:::

## Reference: centre of mass and moments

- Moment m·x; centre of mass x̄ = Σmᵢxᵢ / Σmᵢ (each coordinate separately); stable while x̄ lies above the base.
- Rod: M = ∫λ dx, x̄ = ∫xλ dx / M; moment of inertia ∫(x − x̄)²λ dx.
- Region between g and f: A = ∫(f − g), x̄ = ∫x(f − g)/A, ȳ = ∫½(f² − g²)/A; semicircle 4r/(3π), triangle at a third of the height.
- Pappus: volume = area × 2π × (distance of the centroid from the axis).
- Leaning blocks: overhang ½Σ1/k, unbounded but logarithmic.

As a transfer task, a uniform plate is shaped like a 4 m × 3 m rectangle with a circular hole of radius 0.8 m centred 1 m from its left edge and 1.5 m up. Find the plate's centroid by treating the hole as a negative mass, check it by integrating over the region, and find how far the plate's balance point moves compared with the plate without the hole. The next lesson uses integrals to average a varying quantity: average value and RMS.
