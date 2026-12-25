# Lines and planes in 3D

A laser range finder fires a beam at a sloping wall. Where does it hit? A 3D printer's bed is slightly tilted. How high above the bed is the nozzle at each corner? Two pipes cross a plant room at different heights without meeting. How much clearance is there between them? These are questions about straight lines and flat planes in space. In the plane, a line was y = mx + c. In three dimensions that form stops working, and vectors take over.

You will describe a line with a point and a direction, a plane with a point and a normal, and then answer the three questions above with the [dot product](#/notebook-lab?lesson=math-the-dot-product) and [cross product](#/notebook-lab?lesson=math-the-cross-product). Every formula here comes from one of two facts: points on a line differ by multiples of its direction, and vectors lying in a plane are perpendicular to its normal.

Prerequisites: [the cross product](#/notebook-lab?lesson=math-the-cross-product) and [projections and closest points](#/notebook-lab?lesson=math-projections-and-closest-points). Run the demos in order: the first one imports the libraries the rest use.

## 1. A line is a point plus multiples of a direction

In 3D there is no single slope: a line can tilt in two independent ways. So describe it the way the drone path was described in the projections lesson. Pick one point P on the line and a direction vector d along it. Every point on the line is P + t d for some number t. This is the **parametric form**. Each value of t gives one point; t = 0 is P, negative t runs backward.

To test whether a point Q is on the line, look at the vector Q − P. If Q is on the line, Q − P is a multiple of d, so it is parallel to d and their cross product is the zero vector. If not, the length of that cross product is the parallelogram area spanned by Q − P and d. Divide by the base |d| and you get the height, which is exactly the distance from Q to the line. That is a second way, without projecting, to get the closest distance.

::: math
\[ \mathbf{X}(t) = \mathbf{P} + t\,\mathbf{d}, \qquad \operatorname{dist}(\mathbf{Q}, \text{line}) = \frac{|(\mathbf{Q}-\mathbf{P})\times\mathbf{d}|}{|\mathbf{d}|} \]
- $\mathbf{P}$: a point on the line; $\mathbf{d}$: a nonzero direction; $t$: the parameter, a plain number.
- The distance is area divided by base: the cross product's length is the parallelogram area, $|\mathbf{d}|$ its base.
In code: generate points along a line, test two query points for membership, and compare the cross-product distance with the projection method from two lessons ago.
:::

Predict before running: is Q = (5, 5, 7) on the line through (1, 1, 1) with direction (2, 2, 3)? Try t = 2.

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

P = np.array([1.0, 1.0, 1.0])
d = np.array([2.0, 2.0, 3.0])
for t in [-1, 0, 1, 2]:
    print(f"t = {t:2d}: point {P + t * d}")
for Q in [np.array([5.0, 5.0, 7.0]), np.array([5.0, 6.0, 7.0])]:
    c = np.cross(Q - P, d)
    by_cross = np.linalg.norm(c) / np.linalg.norm(d)
    t_star = ((Q - P) @ d) / (d @ d)
    by_projection = np.linalg.norm(Q - (P + t_star * d))
    print(f"Q = {Q}: (Q-P) x d = {c}, distance {by_cross:.6f} (projection method {by_projection:.6f})")
```

```output
t = -1: point [-1. -1. -2.]
t =  0: point [1. 1. 1.]
t =  1: point [3. 3. 4.]
t =  2: point [5. 5. 7.]
Q = [5. 5. 7.]: (Q-P) x d = [0. 0. 0.], distance 0.000000 (projection method 0.000000)
Q = [5. 6. 7.]: (Q-P) x d = [ 3.  0. -2.], distance 0.874475 (projection method 0.874475)
```

At t = 2 the line passes through (5, 5, 7), so that Q is on the line and its cross product is zero. Moving Q one unit in y takes it off the line, and both methods give the same distance, about 0.874. The cross-product formula is handy when you only need the distance; the projection method also tells you where the closest point is.

## 2. A plane is everything perpendicular to a normal

A flat plane in space is fixed by one point P₀ on it and its normal n, the direction sticking straight out of it. A point X lies on the plane exactly when the vector X − P₀ lies flat in it, which means X − P₀ is perpendicular to n: n · (X − P₀) = 0. Expand the dot product with n = (a, b, c) and X = (x, y, z) and it becomes ax + by + cz = k, where k = n · P₀. This is the **equation of a plane**, the 3D partner of a line's equation in 2D.

Often you know three points instead, say three measured corners of a tilted printer bed. The edges B − A and C − A lie in the plane, so their cross product is perpendicular to both and is a normal. Then k comes from any of the three points. If the three points lie on one line, the cross product is zero and they do not determine a plane: infinitely many planes contain a line.

::: math
\[ \mathbf{n}\cdot(\mathbf{X}-\mathbf{P}_0) = 0 \;\Longleftrightarrow\; ax + by + cz = k, \qquad \mathbf{n} = (a,b,c) = (\mathbf{B}-\mathbf{A})\times(\mathbf{C}-\mathbf{A}), \quad k = \mathbf{n}\cdot\mathbf{A} \]
- The double arrow means both statements say the same thing.
- Any nonzero multiple of n, with k scaled the same way, describes the same plane.
In code: build the plane through three bed corners and check that each corner satisfies the equation, then check a point that is off the plane.
:::

Predict before running: the corners A = (0, 0, 0.0), B = (200, 0, 0.4), C = (0, 200, 0.2) are in millimetres. Is the fourth corner (200, 200, 0.6) on the same plane?

```python type
A = np.array([0.0, 0.0, 0.0])
B = np.array([200.0, 0.0, 0.4])
C = np.array([0.0, 200.0, 0.2])
n = np.cross(B - A, C - A)
k = n @ A
print("normal n =", n, " k =", k)
for name, X in [("A", A), ("B", B), ("C", C), ("D", np.array([200.0, 200.0, 0.6])), ("E", np.array([100.0, 100.0, 0.5]))]:
    print(f"{name} = {X}: n . X - k = {n @ X - k:+.3f}")
```

```output
normal n = [  -80.   -40. 40000.]  k = 0.0
A = [0. 0. 0.]: n . X - k = +0.000
B = [200.    0.    0.4]: n . X - k = +0.000
C = [  0.  200.    0.2]: n . X - k = +0.000
D = [200.  200.    0.6]: n . X - k = +0.000
E = [100.  100.    0.5]: n . X - k = +8000.000
```

The normal is (−80, −40, 40000): almost straight up, tilted slightly because the bed rises 0.4 mm along x and 0.2 mm along y. All three measured corners give zero, as they must. The fourth corner also gives zero, so the bed is a true plane, tilted but flat. The point E gives a nonzero value, so it is off the plane. Its size, 8000, has no direct meaning yet because n is not a unit vector; the next section fixes that.

## 3. Signed distance to a plane

How far is a point Q from the plane? Take any point P₀ on the plane and the vector Q − P₀. Its projection onto the normal is the part that sticks straight out of the plane, and that length is the distance. From the projections lesson, the scalar projection is (Q − P₀) · n / |n|, which simplifies to (n · Q − k)/|n|. Keep the sign: positive means Q is on the side the normal points to, negative means the other side.

This **signed distance** is how a printer's bed levelling works. The firmware probes a few points, fits a plane, and then for every nozzle position computes how far above the tilted bed it really is, adjusting z to keep the first layer even. In games and robotics the same calculation decides whether an object has gone through a floor or wall: the sign changes from positive to negative.

::: math
\[ s(\mathbf{Q}) = \frac{\mathbf{n}\cdot\mathbf{Q} - k}{|\mathbf{n}|} \]
- $s > 0$: Q is on the side the normal points toward; $s < 0$: the opposite side; $s = 0$: on the plane.
- Dividing by $|\mathbf{n}|$ turns the value into a true distance in the units of the coordinates.
In code: for a nozzle held at z = 0.3 mm everywhere, compute its height above the tilted bed at a grid of positions and draw it as a heat map.
:::

Predict before running: at the far corner (200, 200), where the bed has risen 0.6 mm, how far above or below the bed is a nozzle at z = 0.3?

```python type
unit = np.linalg.norm(n)
for x, y in [(0, 0), (200, 0), (0, 200), (200, 200)]:
    Q = np.array([x, y, 0.3])
    print(f"nozzle at ({x:3d}, {y:3d}, 0.3): {(n @ Q - k) / unit:+.4f} mm from the bed")
xs = np.linspace(0, 200, 41)
X, Y = np.meshgrid(xs, xs)
gap = (n[0] * X + n[1] * Y + n[2] * 0.3 - k) / unit
fig, ax = plt.subplots(figsize=(5.5, 4.5))
im = ax.imshow(gap, origin="lower", extent=(0, 200, 0, 200), cmap="coolwarm_r")
fig.colorbar(im, label="signed distance from bed (mm)")
ax.contour(X, Y, gap, levels=[0], colors="black")
ax.set(xlabel="x (mm)", ylabel="y (mm)", title="A fixed nozzle height over a tilted bed")
fig.tight_layout()
plt.show()
```

```output
nozzle at (  0,   0, 0.3): +0.3000 mm from the bed
nozzle at (200,   0, 0.3): -0.1000 mm from the bed
nozzle at (  0, 200, 0.3): +0.1000 mm from the bed
nozzle at (200, 200, 0.3): -0.3000 mm from the bed
```

At the origin the nozzle is 0.3 mm above the bed; at the far corner it is 0.3 mm below it, which on a real printer means scraping the bed. The black contour is where the signed distance is zero, the line along which the nozzle would just touch. The values change linearly across the bed because both the bed and the nozzle's path are planes.

::: challenge Plane through three points [easy]
Write `plane_through(A, B, C)` returning a pair `(n, k)` where `n` is the unit normal (a NumPy array, following the right-hand rule with edges B − A then C − A) and `k` is the float with n · X = k for every point X on the plane. Raise `ValueError` if the three points lie on one line.
```python starter
def plane_through(A, B, C):
    A, B, C = (np.asarray(p, dtype=float) for p in (A, B, C))
    n = np.cross(B - A, C - A)
    return n, float(n @ B)
```
```python solution
def plane_through(A, B, C):
    A, B, C = (np.asarray(p, dtype=float) for p in (A, B, C))
    n = np.cross(B - A, C - A)
    length = float(np.linalg.norm(n))
    if length == 0:
        raise ValueError("the points are collinear")
    n = n / length
    return n, float(n @ A)
```
```python test
_n, _k = plane_through([0, 0, 2], [1, 0, 2], [0, 1, 2])
assert np.allclose(_n, [0, 0, 1]) and math.isclose(_k, 2), "The horizontal plane z = 2: normal (0, 0, 1), k = 2."
_n, _k = plane_through([1, 0, 0], [0, 1, 0], [0, 0, 1])
assert np.allclose(_n, np.ones(3) / math.sqrt(3)), "Normalise n so that k is a true distance."
assert math.isclose(_k, 1 / math.sqrt(3)), "With the unit normal, k is the plane's distance from the origin, 1/sqrt(3)."
for _p in ([1, 0, 0], [0, 1, 0], [0, 0, 1], [1 / 3, 1 / 3, 1 / 3]):
    assert math.isclose(float(_n @ np.array(_p)), _k), "Every point of the plane must satisfy n . X = k."
try:
    plane_through([0, 0, 0], [1, 2, 3], [2, 4, 6])
except ValueError:
    pass
else:
    assert False, "Collinear points do not determine a plane: raise ValueError."
"SUCCESS: You built a plane's equation from three points with one cross product."
```
Hint: The starter does not normalise the normal. Divide it by its length (after checking the length is not zero), then compute `k` as the unit normal dotted with any of the three points.
:::

## 4. Where a ray meets a plane

A laser starts at P and travels along d. The points on the beam are P + t d with t ≥ 0, a **ray**: a line that starts somewhere and goes one way. To find where it hits the plane n · X = k, substitute the beam into the plane's equation: n · (P + t d) = k. The dot product distributes, so n · P + t (n · d) = k, and t = (k − n · P)/(n · d). Put that t back into P + t d to get the hit point.

Two special cases come straight from the formula. If n · d = 0, the beam is perpendicular to the normal, so it runs parallel to the plane and either never meets it or lies in it: there is no single hit point. If t is negative, the plane is behind the laser, so the ray never reaches it. This calculation, done millions of times per frame against triangles, is the core of ray tracing.

::: math
\[ t = \frac{k - \mathbf{n}\cdot\mathbf{P}}{\mathbf{n}\cdot\mathbf{d}}, \qquad \text{hit} = \mathbf{P} + t\,\mathbf{d} \quad (\text{only if } \mathbf{n}\cdot\mathbf{d} \neq 0 \text{ and } t \ge 0) \]
- $t$: how many direction-lengths along the beam the hit is. With a unit direction, t is the distance travelled.
In code: fire a laser from (0, 0, 1) at a wall and test three beam directions: toward the wall, parallel to it, and away from it.
:::

Predict before running: the wall is the plane x + z = 10. A beam from (0, 0, 1) going straight along +x: at what x does it hit?

```python type
n_wall = np.array([1.0, 0.0, 1.0])
k_wall = 10.0
P = np.array([0.0, 0.0, 1.0])
for d in [np.array([1.0, 0.0, 0.0]), np.array([1.0, 2.0, -1.0]), np.array([-1.0, 0.0, 0.0])]:
    nd = n_wall @ d
    if nd == 0:
        print(f"direction {d}: parallel to the wall, no hit")
        continue
    t = (k_wall - n_wall @ P) / nd
    if t < 0:
        print(f"direction {d}: the wall is behind the laser (t = {t:.2f})")
        continue
    hit = P + t * d
    print(f"direction {d}: t = {t:.2f}, hits at {hit}, check n . hit = {n_wall @ hit}")
```

```output
direction [1. 0. 0.]: t = 9.00, hits at [9. 0. 1.], check n . hit = 10.0
direction [ 1.  2. -1.]: parallel to the wall, no hit
direction [-1.  0.  0.]: the wall is behind the laser (t = -9.00)
```

Along +x the beam hits at (9, 0, 1), and the check confirms 9 + 1 = 10. The second direction moves in x and z by opposite amounts, so x + z never changes along it: the beam is parallel to the wall and never reaches it. Firing along −x gives t = −9, a hit behind the laser, which a ray must reject. Without the two checks, the first would divide by zero and the second would report a hit that is not there.

::: challenge Ray hits plane [medium]
Write `ray_hit(P, d, n, k)` returning the point (a NumPy array) where the ray from `P` in direction `d` (t ≥ 0) meets the plane n · X = k, or `None` if it is parallel to the plane or the plane is behind the start. Treat |n · d| below `1e-12` as parallel. A start point on the plane counts as a hit at t = 0.
```python starter
def ray_hit(P, d, n, k):
    P, d, n = (np.asarray(v, dtype=float) for v in (P, d, n))
    t = (k - n @ P) / (n @ d)
    return P + t * d
```
```python solution
def ray_hit(P, d, n, k):
    P, d, n = (np.asarray(v, dtype=float) for v in (P, d, n))
    nd = n @ d
    if abs(nd) < 1e-12:
        return None
    t = (k - n @ P) / nd
    if t < 0:
        return None
    return P + t * d
```
```python test
assert np.allclose(ray_hit([0, 0, 1], [1, 0, 0], [1, 0, 1], 10), [9, 0, 1]), "Along +x the beam hits the wall x + z = 10 at (9, 0, 1)."
assert np.allclose(ray_hit([0, 0, 5], [0, 0, -2], [0, 0, 1], 0), [0, 0, 0]), "Straight down onto the floor z = 0, even with a direction of length 2."
assert ray_hit([0, 0, 1], [1, 2, -1], [1, 0, 1], 10) is None, "n . d = 0: parallel, no hit."
assert ray_hit([0, 0, 1], [-1, 0, 0], [1, 0, 1], 10) is None, "t < 0: the plane is behind the start, no hit."
assert np.allclose(ray_hit([3, 0, 7], [1, 1, 1], [1, 0, 1], 10), [3, 0, 7]), "A start point on the plane is a hit at t = 0."
"SUCCESS: You found where a ray meets a plane and rejected the parallel and backward cases."
```
Hint: The starter has neither check. Compute `n @ d` first and return `None` if it is (nearly) zero. Then compute t and return `None` if it is negative.
:::

## 5. Clearance between two pipes that never meet

Two straight pipes run through a room. Pipe 1 passes through P₁ = (0, 0, 3) along d₁ = (1, 0, 0). Pipe 2 passes through P₂ = (2, −1, 1) along d₂ = (0, 1, 1). They are not parallel, and they do not meet. Lines like that, which only exist in 3D, are called **skew lines**. What is the shortest gap between them?

The shortest connecting segment is perpendicular to both pipes, so its direction is d₁ × d₂. Call that n. Any segment from one pipe to the other, say P₂ − P₁, has some part along n and some part sliding along the pipes. Sliding along either pipe does not change the n part, because n is perpendicular to both directions. So the shortest gap is the scalar projection of P₂ − P₁ onto n. If d₁ × d₂ is zero, the pipes are parallel, and the gap is the point-to-line distance from section 1.

::: math
\[ \operatorname{gap} = \frac{|(\mathbf{P}_2-\mathbf{P}_1)\cdot(\mathbf{d}_1\times\mathbf{d}_2)|}{|\mathbf{d}_1\times\mathbf{d}_2|} \]
- The absolute value makes the gap a length regardless of which way n points.
- A gap of zero means the lines actually intersect.
In code: compute the gap, then confirm it by brute force, searching a grid of positions along both pipes.
:::

Predict before running: pipe 1 runs at height 3 along x; pipe 2 climbs as it runs along y. Will the clearance be more or less than the 2-unit height difference between the given points?

```python type
P1, d1 = np.array([0.0, 0.0, 3.0]), np.array([1.0, 0.0, 0.0])
P2, d2 = np.array([2.0, -1.0, 1.0]), np.array([0.0, 1.0, 1.0])
n = np.cross(d1, d2)
gap = abs((P2 - P1) @ n) / np.linalg.norm(n)
print("n = d1 x d2 =", n, f" clearance = {gap:.6f}")
s = np.linspace(-5, 5, 401)
S1, S2 = np.meshgrid(s, s, indexing="ij")
diff = (P1 + S1[..., None] * d1) - (P2 + S2[..., None] * d2)
dist = np.linalg.norm(diff, axis=2)
i, j = np.unravel_index(dist.argmin(), dist.shape)
print(f"brute force: {dist[i, j]:.6f} at s1 = {s[i]:.3f}, s2 = {s[j]:.3f}")
```

```output
n = d1 x d2 = [ 0. -1.  1.]  clearance = 0.707107
brute force: 0.707107 at s1 = 2.000, s2 = 1.500
```

The formula gives a clearance of about 0.707, much less than the 2-unit height difference, because pipe 2 climbs toward pipe 1's height as it runs along y. The brute-force search over 160,801 pairs of points (`meshgrid` makes every pairing of the two parameter lists, and NumPy measures them all at once) finds the same value, at the positions where the connecting segment is perpendicular to both pipes. The formula needed one cross product, one dot product and one division.

::: challenge Pipe clearance [hard]
Write `line_gap(P1, d1, P2, d2)` returning the shortest distance between two infinite lines in 3D, each given by a point and a direction. Handle parallel lines (including identical lines) by measuring the distance from `P2` to line 1. Treat a cross product of length below `1e-12` as parallel.
```python starter
def line_gap(P1, d1, P2, d2):
    P1, d1, P2, d2 = (np.asarray(v, dtype=float) for v in (P1, d1, P2, d2))
    n = np.cross(d1, d2)
    return float(abs((P2 - P1) @ n) / np.linalg.norm(n))
```
```python solution
def line_gap(P1, d1, P2, d2):
    P1, d1, P2, d2 = (np.asarray(v, dtype=float) for v in (P1, d1, P2, d2))
    n = np.cross(d1, d2)
    length = float(np.linalg.norm(n))
    if length < 1e-12:
        return float(np.linalg.norm(np.cross(P2 - P1, d1)) / np.linalg.norm(d1))
    return float(abs((P2 - P1) @ n) / length)
```
```python test
assert math.isclose(line_gap([0, 0, 3], [1, 0, 0], [2, -1, 1], [0, 1, 1]), math.sqrt(0.5)), "The two pipes are sqrt(0.5) apart."
assert math.isclose(line_gap([0, 0, 0], [1, 0, 0], [0, 0, 5], [0, 1, 0]), 5), "A line along x at height 0 and one along y at height 5 are 5 apart."
assert math.isclose(line_gap([0, 0, 0], [1, 1, 0], [1, 0, 0], [0, 1, 0]), 0, abs_tol=1e-12), "Intersecting lines have gap 0."
assert math.isclose(line_gap([0, 0, 0], [1, 0, 0], [3, 4, 0], [2, 0, 0]), 4), "Parallel lines: use the point-to-line distance, here 4."
assert math.isclose(line_gap([0, 0, 0], [1, 2, 3], [2, 4, 6], [1, 2, 3]), 0, abs_tol=1e-12), "Identical lines have gap 0."
"SUCCESS: You measured the clearance between two lines in space, including the parallel case."
```
Hint: The starter divides by zero for parallel lines. Compute the length of `d1 x d2` first; if it is (nearly) zero, return `|(P2 - P1) x d1| / |d1|`, the point-to-line distance from section 1.
:::

## Reference: lines and planes with two products

- Line: P + t d. Point Q is on it when (Q − P) × d = 0; its distance is |(Q − P) × d| / |d|.
- Plane: n · X = k with k = n · P₀. Through three points: n = (B − A) × (C − A); collinear points give no plane.
- Signed distance from Q to a plane: (n · Q − k)/|n|; the sign says which side.
- Ray meets plane: t = (k − n · P)/(n · d); reject n · d = 0 (parallel) and t < 0 (behind).
- Skew lines: gap = |(P₂ − P₁) · (d₁ × d₂)| / |d₁ × d₂|; parallel lines fall back to the point-to-line distance.

As a transfer task, change the bed-levelling demo so corner B is at height 0.1 instead of 0.4, and predict where the zero contour moves. The next lesson asks what happens when several objects each have their own coordinate system, such as a robot's base, its arm and its gripper.
