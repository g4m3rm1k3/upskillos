# Projections and closest points

A crosswind blows across a runway at an angle. How much of it pushes along the runway, and how much pushes the aircraft sideways? A drone flies a straight line past a mast. How close does it get, and where? A cutting tool follows a straight edge. Is a clamp too near the path? Each question splits one vector into a part along a direction and a part perpendicular to it. That split is called a **projection**, and the dot product from [the previous lesson](#/notebook-lab?lesson=math-the-dot-product) computes it.

You will derive the projection formula from the requirement that the leftover part be perpendicular, use it to find the closest point on a line, then adapt it for a segment with two ends and for two objects moving at once.

Prerequisites: [the dot product](#/notebook-lab?lesson=math-the-dot-product) and [vectors](#/notebook-lab?lesson=math-vectors). Run the demos in order: the first one imports the libraries the rest use.

## 1. How much of a vector lies along a direction

A runway points along the unit vector u = (1, 0), due east. The wind is w = (6, 8) metres per second, 10 m/s at about 53° north of east. The part of the wind along the runway is called the **scalar projection** of w onto the runway. Picture shining a light straight down onto the runway line: the shadow of the wind arrow has length 6 m/s. That shadow length is |w| cos θ, the adjacent side of a right triangle whose hypotenuse is w.

The dot product already contains |w| cos θ: w · u = |w||u| cos θ, and |u| = 1. So with a unit direction, the scalar projection is one dot product. If the direction d is not a unit vector, divide by its length first, which gives w · d / |d|. The result is signed: negative means the wind has a component blowing the opposite way along the runway, a tailwind for an aircraft landing east.

::: math
\[ \operatorname{comp}_{\mathbf{d}}\,\mathbf{w} = |\mathbf{w}|\cos\theta = \frac{\mathbf{w}\cdot\mathbf{d}}{|\mathbf{d}|} = \mathbf{w}\cdot\hat{\mathbf{d}}, \qquad \hat{\mathbf{d}} = \frac{\mathbf{d}}{|\mathbf{d}|} \]
- $\mathbf{d}$: any nonzero direction vector; $\hat{\mathbf{d}}$: the unit vector pointing the same way.
- $\theta$: the angle between w and d. The result has the units of w (here m/s), and its sign says which way along d.
In code: build the runway direction at several headings, normalise it, and dot it with the wind.
:::

Predict before running: for a runway heading 90° (due north, direction (0, 1)), what is the along-runway wind? For heading 233°?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

wind = np.array([6.0, 8.0])
for heading in [0, 53.13, 90, 180, 233.13]:
    t = math.radians(heading)
    d = np.array([math.cos(t), math.sin(t)])
    along = wind @ d
    print(f"runway at {heading:6.2f} deg: along-runway wind = {along:+.2f} m/s")
d = np.array([3.0, 0.0])
print("unnormalised direction (3, 0):", wind @ d, " divided by its length:", (wind @ d) / np.linalg.norm(d))
```

```output
runway at   0.00 deg: along-runway wind = +6.00 m/s
runway at  53.13 deg: along-runway wind = +10.00 m/s
runway at  90.00 deg: along-runway wind = +8.00 m/s
runway at 180.00 deg: along-runway wind = -6.00 m/s
runway at 233.13 deg: along-runway wind = -10.00 m/s
unnormalised direction (3, 0): 18.0  divided by its length: 6.0
```

Heading 0° gets 6 m/s, heading 90° gets 8 m/s, and a runway lined up with the wind at 53.13° gets all 10 m/s. Turn the runway around, to 233.13°, and the component is −10: the same wind, now blowing straight back along the runway. The last line shows why you divide by the length: dotting with (3, 0) gives 18, three times too large, because that direction vector is three units long.

## 2. The vector projection and the perpendicular remainder

A scalar says "how much". Often you need the actual vector: the along-runway part of the wind as an arrow, so you can subtract it and see what is left. Call the along part p. It must point along d, so p = t d for some number t. The leftover, r = w − p, is the crosswind. It should be perpendicular to d. That one requirement fixes t.

Perpendicular means r · d = 0. Substitute r = w − t d: (w − t d) · d = 0, so w · d − t (d · d) = 0, and t = (w · d) / (d · d). That is the whole derivation. It needs no angle and works in any number of dimensions. The vector p = t d is the **vector projection** of w onto d, written proj_d w, and the split w = p + r is called an **orthogonal decomposition**.

::: math
\[ \operatorname{proj}_{\mathbf{d}}\,\mathbf{w} = \frac{\mathbf{w}\cdot\mathbf{d}}{\mathbf{d}\cdot\mathbf{d}}\,\mathbf{d}, \qquad \mathbf{r} = \mathbf{w} - \operatorname{proj}_{\mathbf{d}}\,\mathbf{w}, \qquad \mathbf{r}\cdot\mathbf{d} = 0 \]
- The fraction is the number t, the "how many copies of d" factor. It is dimensionless when w and d have the same units.
- Dividing by $\mathbf{d}\cdot\mathbf{d} = |\mathbf{d}|^2$ means d does not have to be a unit vector.
In code: compute t, the projection and the remainder for a runway at 30°, check that the remainder is perpendicular, and draw all three arrows.
:::

Predict before running: the wind has length 10. If the along part has length a and the cross part length c, what must a² + c² equal?

```python type
w = np.array([6.0, 8.0])
d = np.array([math.cos(math.radians(30)), math.sin(math.radians(30))]) * 2.5
t = (w @ d) / (d @ d)
p = t * d
r = w - p
print("t =", round(t, 4), " projection p =", p.round(4), " remainder r =", r.round(4))
print("r . d =", round(float(r @ d), 12), "(perpendicular check)")
print("|p|^2 + |r|^2 =", round(float(p @ p + r @ r), 10), " |w|^2 =", w @ w)
fig, ax = plt.subplots(figsize=(5.5, 5))
ax.quiver([0, 0, p[0]], [0, 0, p[1]], [w[0], p[0], r[0]], [w[1], p[1], r[1]],
          angles="xy", scale_units="xy", scale=1, color=["C0", "C1", "C2"])
ax.plot([-1, 12 * d[0] / 2.5], [-1 * d[1] / d[0], 12 * d[1] / 2.5], ":", color="gray", label="runway line")
ax.plot([], [], color="C0", label="wind w"); ax.plot([], [], color="C1", label="along part p")
ax.plot([], [], color="C2", label="cross part r")
ax.set(xlim=(-1, 11), ylim=(-1, 10), xlabel="east (m/s)", ylabel="north (m/s)", title="Splitting the wind along and across a runway")
ax.set_aspect("equal")
ax.legend(loc="upper left")
fig.tight_layout()
plt.show()
```

```output
t = 3.6785  projection p = [7.9641 4.5981]  remainder r = [-1.9641  3.4019]
r . d = -0.0 (perpendicular check)
|p|^2 + |r|^2 = 100.0  |w|^2 = 100.0
```

The direction was deliberately 2.5 units long, and the projection still comes out right, because dividing by d · d undoes the extra length. The remainder dots with d to zero, up to rounding. And |p|² + |r|² = |w|² = 100: the along and cross parts are the legs of a right triangle with the wind as hypotenuse. That is Pythagoras, and it holds only because r is perpendicular to p.

::: challenge Along and across [easy]
Write `split(w, d)` that returns a pair `(along, across)` of NumPy arrays: the vector projection of `w` onto `d`, and the perpendicular remainder. Inputs are lists or arrays of equal length. Raise `ValueError` if `d` is the zero vector, since it has no direction.
```python starter
def split(w, d):
    w = np.asarray(w, dtype=float)
    d = np.asarray(d, dtype=float)
    along = (w @ d) * d
    return along, w - along
```
```python solution
def split(w, d):
    w = np.asarray(w, dtype=float)
    d = np.asarray(d, dtype=float)
    dd = d @ d
    if dd == 0:
        raise ValueError("d must be nonzero")
    along = (w @ d) / dd * d
    return along, w - along
```
```python test
_a, _c = split([6, 8], [1, 0])
assert np.allclose(_a, [6, 0]) and np.allclose(_c, [0, 8]), "Onto (1, 0): along is (6, 0), across is (0, 8)."
_a, _c = split([6, 8], [5, 0])
assert np.allclose(_a, [6, 0]), "The direction (5, 0) is five units long: divide by d . d so its length cancels."
_a, _c = split([1, 2, 3], [1, 1, 1])
assert np.allclose(_a, [2, 2, 2]) and np.allclose(_c, [-1, 0, 1]), "In 3D: t = 6/3 = 2, so along is (2, 2, 2)."
assert abs(_c @ np.array([1, 1, 1])) < 1e-12, "The remainder must be perpendicular to d."
_a, _c = split([3, -1], [-2, 0])
assert np.allclose(_a, [3, 0]) and np.allclose(_c, [0, -1]), "Reversing d does not change the projection: t and d both flip sign."
try:
    split([1, 2], [0, 0])
except ValueError:
    pass
else:
    assert False, "A zero direction must raise ValueError."
"SUCCESS: You split a vector into a part along a direction and a perpendicular remainder."
```
Hint: The starter multiplies by `w @ d` but never divides by `d @ d`, so it is only right when d has length 1. Compute `t = (w @ d) / (d @ d)`, check `d @ d` first, and return `t * d` and `w - t * d`.
:::

## 3. The closest point on a line

A drone flies in a straight line from P = (0, 0), heading in direction d = (4, 1), in metres. A mast stands at Q = (6, 7). Every point on the flight line is P + t d for some number t, called the **parameter**; t = 0 is the start, t = 1 is one direction-length along. Which t brings the drone closest to the mast?

Draw the vector from P to the mast, Q − P. Its projection onto d lands exactly at the closest point, and the remainder is the shortest connecting segment, perpendicular to the line. That is the same picture as section 2, with Q − P in place of the wind. So the parameter of the closest point is t* = (Q − P) · d / (d · d), and the closest distance is the length of the remainder. Why must the shortest segment be perpendicular? Any other point on the line forms a right triangle with the perpendicular foot, and the hypotenuse is always longer than a leg.

::: math
\[ t^{*} = \frac{(\mathbf{Q}-\mathbf{P})\cdot\mathbf{d}}{\mathbf{d}\cdot\mathbf{d}}, \qquad \mathbf{X} = \mathbf{P} + t^{*}\mathbf{d}, \qquad \text{distance} = |\mathbf{Q}-\mathbf{X}| \]
- $\mathbf{P}$: a point on the line; $\mathbf{d}$: its direction; $\mathbf{Q}$: the point you are measuring from; $\mathbf{X}$: the closest point on the line.
- $|\mathbf{Q}-\mathbf{X}|^2 = |\mathbf{Q}-\mathbf{P}|^2 - (t^{*})^2|\mathbf{d}|^2$ by Pythagoras, a second way to get the distance.
In code: compute t*, the closest point and the distance, then confirm by brute force over 2001 values of t.
:::

Predict before running: is the closest point before or after the drone has flown one direction-length (t = 1), that is, past (4, 1)?

```python type
P = np.array([0.0, 0.0])
d = np.array([4.0, 1.0])
Q = np.array([6.0, 7.0])
t_star = ((Q - P) @ d) / (d @ d)
X = P + t_star * d
print(f"t* = {t_star:.4f}, closest point = ({X[0]:.4f}, {X[1]:.4f}), distance = {np.linalg.norm(Q - X):.4f} m")
print("check: (Q - X) . d =", round(float((Q - X) @ d), 12))
ts = np.linspace(-1, 4, 2001)
points = P + ts[:, None] * d
dists = np.linalg.norm(points - Q, axis=1)
print(f"brute force: smallest distance {dists.min():.4f} at t = {ts[dists.argmin()]:.4f}")
fig, ax = plt.subplots(figsize=(6.5, 4))
ax.plot(ts, dists)
ax.axvline(t_star, linestyle="--", color="gray", label=f"t* = {t_star:.3f}")
ax.set(xlabel="parameter t along the flight line", ylabel="distance to the mast (m)", title="Distance is smallest where the connecting segment is perpendicular")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
t* = 1.8235, closest point = (7.2941, 1.8235), distance = 5.3358 m
check: (Q - X) . d = 0.0
brute force: smallest distance 5.3358 at t = 1.8225
```

The formula puts the closest point at t* ≈ 1.82, so the drone passes the mast after flying a little under two direction-lengths, at about 5.34 m from it. The brute-force search over 2001 values agrees to the grid spacing, and the plot shows a single smooth minimum. Brute force needs thousands of distance calculations and is only as accurate as its grid; the projection needs one dot product and one division and is exact.

## 4. Segments have ends: clamp the parameter

A real flight, wall or tool path is a **segment**: it starts at A and stops at B. Points on it are A + t (B − A) with t from 0 to 1. The line formula can return t* outside that range, which means the perpendicular foot lies beyond an end. In that case the closest point on the segment is the nearer end, because the distance only grows as you move away from the foot along the line, and the segment's nearest allowed t is the end.

So the segment version is the line version followed by one extra step: **clamp** t* into [0, 1]. This is the core of collision checks in games, keep-out zones around robot paths, and "snap to the nearest edge" in drawing programs. A segment whose two ends coincide has no direction, so d · d is zero; then every t gives the same point, and the answer is simply that point.

::: math
\[ t^{*} = \operatorname{clip}\!\Big(\frac{(\mathbf{Q}-\mathbf{A})\cdot(\mathbf{B}-\mathbf{A})}{(\mathbf{B}-\mathbf{A})\cdot(\mathbf{B}-\mathbf{A})},\; 0,\; 1\Big), \qquad \mathbf{X} = \mathbf{A} + t^{*}(\mathbf{B}-\mathbf{A}) \]
- $\mathbf{A}$, $\mathbf{B}$: the segment's end points. $t^{*}=0$ means the closest point is A; $t^{*}=1$ means B.
In code: measure three query points against the segment from (0, 0) to (4, 1): one beside the middle, one past B, one behind A.
:::

Predict before running: for the query point (10, 0), which end of the segment from (0, 0) to (4, 1) is closest, and roughly how far?

```python type
def closest_on_segment(Q, A, B):
    A, B, Q = (np.asarray(v, dtype=float) for v in (A, B, Q))
    d = B - A
    raw = ((Q - A) @ d) / (d @ d)
    t = min(1.0, max(0.0, raw))
    return raw, t, A + t * d

A, B = [0, 0], [4, 1]
for Q in [[2, 3], [10, 0], [-3, 1]]:
    raw, t, X = closest_on_segment(Q, A, B)
    dist = np.linalg.norm(np.asarray(Q, dtype=float) - X)
    print(f"Q = {Q}: line t* = {raw:+.4f}, clamped t = {t:.4f}, closest = {X.round(4)}, distance = {dist:.4f}")
```

```output
Q = [2, 3]: line t* = +0.6471, clamped t = 0.6471, closest = [2.5882 0.6471], distance = 2.4254
Q = [10, 0]: line t* = +2.3529, clamped t = 1.0000, closest = [4. 1.], distance = 6.0828
Q = [-3, 1]: line t* = -0.6471, clamped t = 0.0000, closest = [0. 0.], distance = 3.1623
```

For (2, 3) the foot lies inside the segment, t* ≈ 0.65, so nothing changes. For (10, 0) the line's foot is at t* ≈ 2.35, beyond B, so the answer is B itself, 6.08 away. For (−3, 1) the foot is behind A, so the answer is A. Without clamping, the second case would report a point on the line that the segment never reaches, and a collision check would pass when it should not.

::: challenge Distance to a segment [medium]
Write `segment_distance(Q, A, B)` returning the shortest distance from point `Q` to the segment from `A` to `B`, as a float. Points are 2D or 3D lists. If `A` and `B` are the same point, return the distance from `Q` to that point instead of dividing by zero.
```python starter
def segment_distance(Q, A, B):
    Q, A, B = (np.asarray(v, dtype=float) for v in (Q, A, B))
    d = B - A
    t = ((Q - A) @ d) / (d @ d)
    return float(np.linalg.norm(Q - (A + t * d)))
```
```python solution
def segment_distance(Q, A, B):
    Q, A, B = (np.asarray(v, dtype=float) for v in (Q, A, B))
    d = B - A
    dd = d @ d
    if dd == 0:
        return float(np.linalg.norm(Q - A))
    t = min(1.0, max(0.0, ((Q - A) @ d) / dd))
    return float(np.linalg.norm(Q - (A + t * d)))
```
```python test
assert math.isclose(segment_distance([2, 3], [0, 0], [4, 0]), 3), "Directly above the middle: the distance is the height, 3."
assert math.isclose(segment_distance([7, 4], [0, 0], [4, 0]), 5), "Past B: the closest point is B = (4, 0), which is 5 away. Clamp t to at most 1."
assert math.isclose(segment_distance([-3, -4], [0, 0], [4, 0]), 5), "Behind A: the closest point is A, 5 away. Clamp t to at least 0."
assert math.isclose(segment_distance([1, 1, 1], [0, 0, 0], [0, 0, 2]), math.sqrt(2)), "In 3D: the foot is (0, 0, 1), sqrt(2) away."
assert math.isclose(segment_distance([3, 4], [0, 0], [0, 0]), 5), "A segment with equal ends is a point: return the distance to it."
assert isinstance(segment_distance([0, 1], [0, 0], [1, 0]), float), "Return a plain float."
"SUCCESS: You found the closest point on a segment by projecting onto its line and clamping to its ends."
```
Hint: The starter treats the segment as an endless line. After computing t, clamp it with `min(1.0, max(0.0, t))`. Before dividing, check whether `d @ d` is zero; if it is, measure to A.
:::

## 5. Closest approach of two moving objects

Two vessels are at sea. Relative to the first, the second is at position r₀ = (−8, 6) km and moving with relative velocity v = (4, −1) km per hour. "Relative" means you subtract the first vessel's position and velocity from the second's, so you can treat the first as standing still at the origin. The second's relative position after t hours is r₀ + t v: a point moving along a line. When are they closest, and how close?

That is the closest-point problem again, with the origin as the query point. The time of closest approach is t* = −(r₀ · v) / (v · v). One more physical condition applies: if t* is negative, the closest moment was in the past and they are already separating, so from now on the closest distance is the current one. So time gets clamped at zero, just as the segment clamped t at its ends. Navigators call the result the CPA, closest point of approach.

::: math
\[ t^{*} = \max\!\Big(0,\; -\frac{\mathbf{r}_0\cdot\mathbf{v}}{\mathbf{v}\cdot\mathbf{v}}\Big), \qquad d_{\min} = |\mathbf{r}_0 + t^{*}\mathbf{v}| \]
- $\mathbf{r}_0$: relative position now; $\mathbf{v}$: relative velocity (km/h); $t^{*}$ in hours.
- The minus sign appears because the query point is the origin: $(\mathbf{0}-\mathbf{r}_0)\cdot\mathbf{v} = -\mathbf{r}_0\cdot\mathbf{v}$.
- $\mathbf{r}_0\cdot\mathbf{v} < 0$ means the gap is shrinking now; positive means it is growing.
In code: compute both vessels' tracks from their own positions and velocities, subtract to get relative motion, then apply the formula.
:::

Predict before running: is r₀ · v negative here, meaning the vessels are closing? Roughly when will they be closest?

```python type
pos1, vel1 = np.array([0.0, 0.0]), np.array([10.0, 0.0])
pos2, vel2 = np.array([-8.0, 6.0]), np.array([14.0, -1.0])
r0 = pos2 - pos1
v = vel2 - vel1
print("relative position", r0, " relative velocity", v, " r0 . v =", r0 @ v)
t_star = max(0.0, -(r0 @ v) / (v @ v))
gap = np.linalg.norm(r0 + t_star * v)
print(f"closest approach after {t_star:.4f} h ({t_star * 60:.1f} min), separation {gap:.4f} km")
times = np.linspace(0, 5, 501)
seps = np.linalg.norm((pos2 + times[:, None] * vel2) - (pos1 + times[:, None] * vel1), axis=1)
print(f"from the two tracks: smallest separation {seps.min():.4f} km at t = {times[seps.argmin()]:.2f} h")
```

```output
relative position [-8.  6.]  relative velocity [ 4. -1.]  r0 . v = -38.0
closest approach after 2.2353 h (134.1 min), separation 3.8806 km
from the two tracks: smallest separation 3.8806 km at t = 2.24 h
```

The relative position dotted with the relative velocity is −38, so the gap is shrinking. The vessels come closest after about 2.24 hours, at about 3.88 km apart. Recomputing the separation directly from both vessels' own tracks gives the same answer, which confirms that subtracting the velocities is legitimate. Each vessel's own speed does not matter on its own; only the relative motion does.

::: challenge Closest point of approach [hard]
Write `cpa(p1, v1, p2, v2)` for two objects moving in straight lines at constant velocity, starting now at positions `p1` and `p2` with velocities `v1` and `v2` (2D or 3D lists). Return a pair `(t, distance)`: the time from now, never negative, at which they are closest, and their separation at that time. If they have the same velocity, the gap never changes; return `(0.0, current distance)`.
```python starter
def cpa(p1, v1, p2, v2):
    r0 = np.asarray(p2, dtype=float) - np.asarray(p1, dtype=float)
    v = np.asarray(v2, dtype=float) - np.asarray(v1, dtype=float)
    t = (r0 @ v) / (v @ v)
    return t, float(np.linalg.norm(r0 + t * v))
```
```python solution
def cpa(p1, v1, p2, v2):
    r0 = np.asarray(p2, dtype=float) - np.asarray(p1, dtype=float)
    v = np.asarray(v2, dtype=float) - np.asarray(v1, dtype=float)
    vv = v @ v
    if vv == 0:
        return 0.0, float(np.linalg.norm(r0))
    t = max(0.0, float(-(r0 @ v) / vv))
    return t, float(np.linalg.norm(r0 + t * v))
```
```python test
_t, _d = cpa([0, 0], [0, 0], [-10, 3], [2, 0])
assert math.isclose(_t, 5) and math.isclose(_d, 3), "Passing a still object 3 km to the side: closest after 5 h at 3 km. Remember the minus sign."
_t, _d = cpa([0, 0], [10, 0], [-8, 6], [14, -1])
assert math.isclose(_t, 38 / 17) and math.isclose(_d, math.sqrt(4352) / 17), "Use the relative position (-8, 6) and relative velocity (4, -1): t = 38/17 h."
_t, _d = cpa([0, 0], [0, 0], [5, 0], [1, 0])
assert _t == 0 and math.isclose(_d, 5), "Already separating: the closest moment is now, t = 0."
_t, _d = cpa([1, 1, 1], [2, 2, 2], [4, 5, 1], [2, 2, 2])
assert _t == 0 and math.isclose(_d, 5), "Equal velocities: the gap never changes, return (0.0, current distance)."
_t, _d = cpa([0, 0, 0], [0, 0, 0], [0, -4, 3], [0, 1, 0])
assert math.isclose(_t, 4) and math.isclose(_d, 3), "In 3D the same formula works."
"SUCCESS: You turned two moving objects into one relative motion and found its closest approach."
```
Hint: The starter misses the minus sign, never clamps to t ≥ 0 and divides by zero for equal velocities. Use t = −(r₀ · v)/(v · v), then `max(0.0, t)`, and handle `v @ v == 0` first.
:::

## Reference: one formula, four uses

- Scalar projection: w · d / |d|, signed, in the units of w.
- Vector projection: t d with t = (w · d)/(d · d); remainder w − t d is perpendicular to d, and |w|² = |t d|² + |remainder|².
- Closest point on a line through P with direction d: the same t with w = Q − P.
- Closest point on a segment from A to B: the same t, clamped into [0, 1]; equal ends mean a single point.
- Closest approach of two moving objects: relative position and velocity, t = −(r₀ · v)/(v · v), clamped at zero.

As a transfer task, change the drone demo so the flight starts at (0, 0) and ends at (4, 1), and predict whether the closest distance to the mast at (6, 7) changes; then check it with `closest_on_segment`. The next lesson introduces the cross product, which gives a vector perpendicular to two others and measures the area they span.
