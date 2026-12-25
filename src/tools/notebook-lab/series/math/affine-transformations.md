# Affine transformations and homogeneous coordinates

In a game, a wheel spins on a car that drives along a road on a planet that turns. In CAD, a bolt is placed in a bracket that sits on an arm of an assembly. Each object is moved relative to its parent, and the parent relative to its own parent. Every one of these moves is a rotation, scaling or shear, followed by a shift. Moves like that are called **affine transformations**, and the extra-coordinate trick from [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points) turns each into a single matrix, so a whole chain of them is a matrix product.

That earlier lesson introduced homogeneous coordinates and fitted an affine map to three points. This lesson goes further: what affine maps keep and what they destroy, why the order of a product decides whether you rotate in the world or in the object's own frame, why surface normals need a different matrix from points, how to invert a pose cheaply, and how a scene graph turns parent and child poses into world positions.

Prerequisites: [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points) and [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames). Run the demos in order: the first one imports the libraries the rest use.

## 1. What an affine map keeps, and what it breaks

An affine map sends a point x to A x + t, where A is a matrix and t a translation vector. In homogeneous coordinates the point becomes (x, y, 1) and the map becomes one 3 × 3 matrix with A in the top-left corner, t in the last column and (0, 0, 1) along the bottom. Straight lines stay straight, because a line P + s d maps to (A P + t) + s (A d), another line. Parallel lines stay parallel, since both directions d get the same A d.

More subtly, ratios along a line survive. The midpoint of a segment, P + ½(Q − P), maps to the midpoint of the image segment, because the same formula with the same ½ applies after the map. So centroids, the points a third of the way along, and every other "fraction of the way" point are preserved. Lengths and angles are not preserved in general. A **shear**, which slides each row of points sideways by an amount proportional to its height, turns a square into a parallelogram: same base, same height, different angles.

::: math
\[ \begin{pmatrix} \mathbf{x}' \\ 1 \end{pmatrix} = \begin{pmatrix} A & \mathbf{t} \\ \mathbf{0}^{\mathsf T} & 1 \end{pmatrix} \begin{pmatrix} \mathbf{x} \\ 1 \end{pmatrix}, \qquad f\big(\mathbf{P} + s(\mathbf{Q}-\mathbf{P})\big) = f(\mathbf{P}) + s\big(f(\mathbf{Q}) - f(\mathbf{P})\big) \]
- $A$: the 2 × 2 (or 3 × 3) linear part; $\mathbf{t}$: the translation; $s$: the fraction of the way from P to Q.
- Kept: lines, parallelism, ratios along a line. Not kept in general: lengths, angles, areas (they scale by |det A|).
In code: shear and shift a square, then check that midpoints map to midpoints while the corner angle and a diagonal's length change.
:::

Predict before running: a square sheared by 0.5. Does the area change? Do the diagonals keep their length?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

def affine(A, t):
    H = np.eye(3)
    H[:2, :2] = A
    H[:2, 2] = t
    return H

def apply(H, pts):
    pts = np.asarray(pts, dtype=float)
    homog = np.column_stack([pts, np.ones(len(pts))])
    return (homog @ H.T)[:, :2]

square = np.array([[0, 0], [2, 0], [2, 2], [0, 2]], dtype=float)
H = affine([[1, 0.5], [0, 1]], [3, 1])
img = apply(H, square)
mid_before = (square[0] + square[2]) / 2
print("image of the midpoint:", apply(H, [mid_before])[0], " midpoint of the images:", (img[0] + img[2]) / 2)
def angle_at(p, a, b):
    u, v = a - p, b - p
    return math.degrees(math.acos(u @ v / (np.linalg.norm(u) * np.linalg.norm(v))))
print(f"corner angle: {angle_at(square[0], square[1], square[3]):.1f} -> {angle_at(img[0], img[1], img[3]):.1f} deg")
print(f"diagonal 0-2: {np.linalg.norm(square[2] - square[0]):.4f} -> {np.linalg.norm(img[2] - img[0]):.4f}")
print("area scale |det A| =", abs(np.linalg.det(H[:2, :2])))
fig, ax = plt.subplots(figsize=(5.5, 3.5))
for pts, label in [(square, "square"), (img, "sheared and shifted")]:
    closed = np.vstack([pts, pts[:1]])
    ax.plot(closed[:, 0], closed[:, 1], "-o", label=label)
ax.set_aspect("equal")
ax.legend(loc="upper left")
ax.set(title="An affine map: lines and midpoints survive, angles do not")
fig.tight_layout()
plt.show()
```

```output
image of the midpoint: [4.5 2. ]  midpoint of the images: [4.5 2. ]
corner angle: 90.0 -> 63.4 deg
diagonal 0-2: 2.8284 -> 3.6056
area scale |det A| = 1.0
```

The midpoint of the diagonal maps exactly to the midpoint of the image diagonal. But the corner angle drops from 90° to about 63.4°, and the diagonal from (0, 0) to (2, 2) grows from 2.83 to 3.61. The area is unchanged, because the shear's determinant is 1: the square and the parallelogram have the same base and height. The helper `apply` adds the column of ones, multiplies, and drops it again.

## 2. Order decides the frame you move in

Matrix products do not commute, and with transformations the order has a concrete meaning. Suppose M is an object's current pose, the matrix that takes its local coordinates to the world. To rotate it about the world's origin, put the rotation on the left: R M. To rotate it about its own centre and own axes, put the rotation on the right: M R. Reading a product right to left gives the order in which the moves act on a point given in local coordinates.

A car on a turntable shows the difference. Spinning the turntable, a world rotation, swings the car around the turntable's centre. Steering the car, a local rotation, turns it on the spot about its own centre. Getting this backwards is one of the most common bugs in graphics and robotics code: the object orbits when it should spin, or spins when it should orbit.

::: math
\[ M_{\text{world-move}} = R\,M, \qquad M_{\text{local-move}} = M\,R, \qquad R\,M \neq M\,R \text{ in general} \]
- $M$: the current pose (local to world); $R$: the extra rotation.
- On the left, R acts after M, in world coordinates. On the right, R acts before M, in the object's own coordinates.
In code: a car at (4, 0) facing along x; rotate it 90° both ways and compare where its centre and its nose end up.
:::

Predict before running: after the world rotation, where is the car's centre? After the local rotation?

```python type
def rot(deg):
    t = math.radians(deg)
    return affine([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]], [0, 0])

def shift(x, y):
    return affine(np.eye(2), [x, y])

car_local = np.array([[0, 0], [1, 0]], dtype=float)
M = shift(4, 0)
for name, pose in [("current pose", M), ("world rotation R M", rot(90) @ M), ("local rotation M R", M @ rot(90))]:
    centre, nose = apply(pose, car_local).round(10) + 0.0
    print(f"{name:20s}: centre {centre}, nose {nose}")
```

```output
current pose        : centre [4. 0.], nose [5. 0.]
world rotation R M  : centre [0. 4.], nose [0. 5.]
local rotation M R  : centre [4. 0.], nose [4. 1.]
```

The world rotation carries the car's centre from (4, 0) to (0, 4), a quarter orbit around the origin, and its nose now points along +y. The local rotation leaves the centre at (4, 0) and turns the nose to (4, 1): the car has turned on the spot. Same two matrices, opposite order, completely different motion.

## 3. Points, directions and normals

A point has a position and a direction does not, as you saw in [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames). Homogeneous coordinates record the difference with the last entry: points get 1, directions get 0. Multiply a direction (dx, dy, 0) by the 3 × 3 matrix and the translation column is multiplied by 0, so directions are turned and scaled but never shifted, exactly as they should be.

**Normals** need yet another rule. A surface normal must stay perpendicular to the surface. Under a rotation, transforming it like a direction works. Under a non-uniform scale or shear it does not: stretch a slope horizontally and the slope gets shallower, so its normal must tilt toward vertical, while the direction rule tilts it the other way. The fix is to transform normals by the **inverse transpose** of the linear part, (A⁻¹)ᵀ. Why: a tangent t and normal n satisfy n · t = 0. After the map, the tangent is A t. With the normal (A⁻¹)ᵀ n, the dot product is nᵀ A⁻¹ A t = n · t = 0, still perpendicular.

::: math
\[ \text{point } (x, y, 1), \quad \text{direction } (d_x, d_y, 0), \qquad \mathbf{t}' = A\,\mathbf{t}, \quad \mathbf{n}' = (A^{-1})^{\mathsf T}\,\mathbf{n} \]
- $\mathbf{t}$: a tangent direction along a surface; $\mathbf{n}$: its normal. $(A^{-1})^{\mathsf T}$: the inverse transpose of the linear part.
- For a rotation, $(A^{-1})^{\mathsf T} = A$, so the two rules agree; they differ under non-uniform scaling and shear.
In code: a 45° slope with tangent (1, 1) and normal (−1, 1); stretch it 3× along x and transform the normal both ways.
:::

Predict before running: after stretching the slope 3× horizontally, is it steeper or shallower? Which way should its normal tilt?

```python type
A = np.array([[3.0, 0.0], [0.0, 1.0]])
tangent = np.array([1.0, 1.0])
normal = np.array([-1.0, 1.0])
new_tangent = A @ tangent
wrong = A @ normal
right = np.linalg.inv(A).T @ normal
print("new tangent:", new_tangent)
print(f"normal as a direction: {wrong}, dot with tangent = {wrong @ new_tangent:+.3f}")
print(f"normal by inverse transpose: {right.round(4)}, dot with tangent = {right @ new_tangent:+.3f}")
H = affine(A, [5, 2])
print("a direction (w = 0) ignores the shift:", (H @ np.array([1.0, 1.0, 0.0])).round(4), " a point (w = 1) does not:", (H @ np.array([1.0, 1.0, 1.0])).round(4))
```

```output
new tangent: [3. 1.]
normal as a direction: [-3.  1.], dot with tangent = -8.000
normal by inverse transpose: [-0.3333  1.    ], dot with tangent = +0.000
a direction (w = 0) ignores the shift: [3. 1. 0.]  a point (w = 1) does not: [8. 3. 1.]
```

The stretched slope's tangent is (3, 1), much shallower. Transforming the normal like a direction gives (−3, 1), whose dot product with the tangent is −8: no longer perpendicular, so lighting computed with it would be wrong. The inverse transpose gives (−0.333, 1), which tilts toward vertical and has dot product 0. The last line shows the w = 0 and w = 1 rule in action: the same matrix shifts the point by (5, 2) but leaves the direction unshifted.

::: challenge Transform a normal [medium]
Write `transform_normal(H, n)` that takes a 3 × 3 homogeneous affine matrix `H` (2D) and a 2D normal `n`, and returns the transformed normal as a unit-length NumPy array, using the inverse transpose of the 2 × 2 linear part. Raise `ValueError` if the linear part is singular (determinant with absolute value below 1e-12).
```python starter
def transform_normal(H, n):
    A = np.asarray(H, dtype=float)[:2, :2]
    m = A @ np.asarray(n, dtype=float)
    return m / np.linalg.norm(m)
```
```python solution
def transform_normal(H, n):
    A = np.asarray(H, dtype=float)[:2, :2]
    if abs(np.linalg.det(A)) < 1e-12:
        raise ValueError("singular linear part")
    m = np.linalg.inv(A).T @ np.asarray(n, dtype=float)
    return m / np.linalg.norm(m)
```
```python test
_H = affine([[3, 0], [0, 1]], [5, 2])
_n = transform_normal(_H, [-1, 1])
assert np.allclose(_n, np.array([-1 / 3, 1]) / np.linalg.norm([-1 / 3, 1])), "Stretching 3x along x: use the inverse transpose, so the normal tilts toward vertical."
assert abs(_n @ (_H[:2, :2] @ np.array([1, 1]))) < 1e-12, "The new normal must be perpendicular to the new tangent."
assert math.isclose(float(np.linalg.norm(_n)), 1), "Return a unit vector."
_R = rot(30)
assert np.allclose(transform_normal(_R, [0, 1]), _R[:2, :2] @ np.array([0, 1])), "For a rotation, normals turn like directions."
_S = affine([[1, 2], [0, 1]], [0, 0])
assert abs(transform_normal(_S, [0, 1]) @ (_S[:2, :2] @ np.array([1, 0]))) < 1e-12, "A shear: the floor's normal must stay perpendicular to the sheared floor."
try:
    transform_normal(affine([[1, 2], [2, 4]], [0, 0]), [0, 1])
except ValueError:
    pass
else:
    assert False, "A singular linear part has no inverse: raise ValueError."
"SUCCESS: Your normals stay perpendicular under stretching and shearing."
```
Hint: The starter treats the normal like a direction. Replace `A` with `np.linalg.inv(A).T`, after checking the determinant, then normalise.
:::

## 4. Undoing a pose without a general inverse

To go from world coordinates back to an object's local coordinates you need the inverse of its pose. Solve y = A x + t for x: x = A⁻¹ y − A⁻¹ t. So the inverse of an affine map is another affine map, with linear part A⁻¹ and translation −A⁻¹t. You do not need to invert the whole 3 × 3 matrix.

For a **rigid** pose, rotation plus translation with no scaling, it is cheaper still. The rotation part R is orthogonal, so R⁻¹ = Rᵀ, as shown in [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames). The inverse pose is then [Rᵀ, −Rᵀt], a transpose and one matrix-vector product, with no division at all. Robot and game engines do this thousands of times a second, and they rely on the pose staying rigid; if rounding slowly drifts R away from a true rotation, they re-orthonormalise it.

::: math
\[ \begin{pmatrix} A & \mathbf{t} \\ \mathbf{0}^{\mathsf T} & 1 \end{pmatrix}^{-1} = \begin{pmatrix} A^{-1} & -A^{-1}\mathbf{t} \\ \mathbf{0}^{\mathsf T} & 1 \end{pmatrix}, \qquad \begin{pmatrix} R & \mathbf{t} \\ \mathbf{0}^{\mathsf T} & 1 \end{pmatrix}^{-1} = \begin{pmatrix} R^{\mathsf T} & -R^{\mathsf T}\mathbf{t} \\ \mathbf{0}^{\mathsf T} & 1 \end{pmatrix} \]
- The right-hand form holds only when R is a rotation (orthonormal columns).
In code: invert a rigid pose with the transpose rule, compare with `np.linalg.inv`, and show that the rule fails once the pose includes a scale.
:::

Predict before running: if the pose also doubles all lengths, will the transpose rule still give the inverse?

```python type
def invert_rigid(H):
    R = H[:2, :2]
    t = H[:2, 2]
    inv = np.eye(3)
    inv[:2, :2] = R.T
    inv[:2, 2] = -R.T @ t
    return inv

P = shift(4, 1) @ rot(35)
print("rigid: transpose rule matches np.linalg.inv?", np.allclose(invert_rigid(P), np.linalg.inv(P)))
print("rigid: P times its inverse =\n", (P @ invert_rigid(P)).round(12) + 0.0)
S = P @ affine([[2, 0], [0, 2]], [0, 0])
print("scaled: transpose rule matches np.linalg.inv?", np.allclose(invert_rigid(S), np.linalg.inv(S)))
```

```output
rigid: transpose rule matches np.linalg.inv? True
rigid: P times its inverse =
 [[1. 0. 0.]
 [0. 1. 0.]
 [0. 0. 1.]]
scaled: transpose rule matches np.linalg.inv? False
```

For the rigid pose, the transpose rule agrees with the general inverse, and multiplying the pose by it gives the identity. Once the pose doubles lengths, its linear part is no longer orthogonal, and the transpose rule gives the wrong answer. Knowing which kind of matrix you hold is what lets you pick the cheap method safely.

::: challenge Invert an affine pose [easy]
Write `invert_affine(H)` returning the inverse of a 3 × 3 homogeneous affine matrix, built from the formula in section 4: invert only the 2 × 2 linear part with `np.linalg.inv`, and compute the new translation as −A⁻¹t. Do not call `np.linalg.inv` on the whole 3 × 3 matrix. Raise `ValueError` if the linear part is singular.
```python starter
def invert_affine(H):
    H = np.asarray(H, dtype=float)
    out = np.eye(3)
    out[:2, :2] = np.linalg.inv(H[:2, :2])
    out[:2, 2] = -H[:2, 2]
    return out
```
```python solution
def invert_affine(H):
    H = np.asarray(H, dtype=float)
    A = H[:2, :2]
    if abs(np.linalg.det(A)) < 1e-12:
        raise ValueError("singular linear part")
    Ai = np.linalg.inv(A)
    out = np.eye(3)
    out[:2, :2] = Ai
    out[:2, 2] = -Ai @ H[:2, 2]
    return out
```
```python test
_H = affine([[2, 1], [0, 3]], [5, -1])
assert np.allclose(invert_affine(_H) @ _H, np.eye(3)), "The inverse times H must be the identity."
_P = shift(4, 1) @ rot(35)
assert np.allclose(invert_affine(_P), np.linalg.inv(_P)), "For a rotated pose the translation is -A^-1 t, not just -t."
assert np.allclose(apply(invert_affine(_H), apply(_H, [[1, 2]])), [[1, 2]]), "Mapping a point and then mapping back must return it."
assert np.allclose(invert_affine(shift(3, 4)), shift(-3, -4)), "A pure shift inverts to the opposite shift."
try:
    invert_affine(affine([[1, 2], [2, 4]], [0, 0]))
except ValueError:
    pass
else:
    assert False, "A singular linear part has no inverse."
"SUCCESS: You inverted an affine pose from its linear part and translation."
```
Hint: The starter negates t but forgets to multiply it by A⁻¹. The new translation is `-Ai @ t`, where `Ai` is the inverse of the 2 × 2 part.
:::

## 5. Scene graphs: poses relative to parents

A **scene graph** stores each object's pose relative to its parent: a wheel relative to the car, the car relative to the road, and so on. To draw the wheel you need its pose in the world, which is the product of every pose on the path from the root: world = M_road M_car M_wheel. Reading right to left, a point in wheel coordinates is first placed on the car, then the car on the road, then the road in the world. Moving the car changes one matrix, and every child follows automatically.

The same structure appears in robot arms (each link relative to the previous joint), in CAD assemblies (each part relative to its sub-assembly) and in skeletal animation (each bone relative to its parent bone). It is the "frames attached to frames" idea from [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames), written as matrix products.

::: math
\[ M_{\text{world}}(\text{node}) = M_{\text{world}}(\text{parent})\; M_{\text{local}}(\text{node}), \qquad M_{\text{world}}(\text{root}) = M_{\text{local}}(\text{root}) \]
- Each local pose is relative to the parent's frame; the product runs from the root down to the node.
In code: a sun, a planet orbiting it and a moon orbiting the planet; turn the planet's orbit and the moon's orbit, and print world positions.
:::

Predict before running: the planet's orbit turns by 90°. Does the moon move even though its own pose did not change?

```python type
def world_poses(nodes):
    world = {}
    for name, (parent, local) in nodes.items():
        world[name] = local if parent is None else world[parent] @ local
    return world

for planet_angle, moon_angle in [(0, 0), (90, 0), (90, 90)]:
    nodes = {
        "sun": (None, np.eye(3)),
        "planet": ("sun", rot(planet_angle) @ shift(10, 0)),
        "moon": ("planet", rot(moon_angle) @ shift(2, 0)),
    }
    W = world_poses(nodes)
    pos = {k: (W[k] @ np.array([0, 0, 1.0]))[:2].round(10) + 0.0 for k in W}
    print(f"planet orbit {planet_angle:3d}, moon orbit {moon_angle:3d}: planet at {pos['planet']}, moon at {pos['moon']}")
```

```output
planet orbit   0, moon orbit   0: planet at [10.  0.], moon at [12.  0.]
planet orbit  90, moon orbit   0: planet at [ 0. 10.], moon at [ 0. 12.]
planet orbit  90, moon orbit  90: planet at [ 0. 10.], moon at [-2. 10.]
```

With both orbits at 0°, the planet is at (10, 0) and the moon 2 units further out at (12, 0). Turning the planet's orbit by 90° carries the planet to (0, 10) and the moon along with it to (0, 12), even though the moon's own pose did not change. Turning the moon's orbit as well swings the moon around the planet to (−2, 10). Each local pose here is "turn, then move out", so `rot(angle) @ shift(r, 0)` places the child on a circle of radius r around its parent.

::: challenge World positions from a scene graph [hard]
Write `world_positions(nodes)` where `nodes` is a dictionary mapping each name to `(parent, local)`: `parent` is another name or `None` for a root, and `local` is a 3 × 3 homogeneous matrix. Parents may be listed after their children. Return a dictionary mapping each name to its world position (the image of its local origin) as a tuple of two floats rounded to 6 decimal places. Raise `ValueError` if a parent name is missing or the parents form a cycle.
```python starter
def world_positions(nodes):
    out = {}
    for name, (parent, local) in nodes.items():
        M = local if parent is None else nodes[parent][1] @ local
        p = M @ np.array([0, 0, 1.0])
        out[name] = (round(float(p[0]), 6), round(float(p[1]), 6))
    return out
```
```python solution
def world_positions(nodes):
    world = {}

    def pose(name, seen):
        if name in world:
            return world[name]
        if name not in nodes:
            raise ValueError(f"missing parent {name}")
        if name in seen:
            raise ValueError("cycle in the scene graph")
        parent, local = nodes[name]
        M = np.asarray(local, dtype=float)
        if parent is not None:
            M = pose(parent, seen | {name}) @ M
        world[name] = M
        return M

    out = {}
    for name in nodes:
        p = pose(name, set()) @ np.array([0, 0, 1.0])
        out[name] = (round(float(p[0]), 6) + 0.0, round(float(p[1]), 6) + 0.0)
    return out
```
```python test
_n = {"sun": (None, np.eye(3)), "planet": ("sun", rot(90) @ shift(10, 0)), "moon": ("planet", rot(90) @ shift(2, 0))}
assert world_positions(_n) == {"sun": (0.0, 0.0), "planet": (0.0, 10.0), "moon": (-2.0, 10.0)}, "The moon's world pose is sun @ planet @ moon."
_n = {"c": ("b", shift(1, 0)), "b": ("a", shift(1, 0)), "a": (None, shift(1, 0))}
assert world_positions(_n) == {"c": (3.0, 0.0), "b": (2.0, 0.0), "a": (1.0, 0.0)}, "Parents may come after children, and the whole chain of poses multiplies, not just the parent's local pose."
_n = {"arm": (None, rot(90)), "hand": ("arm", shift(2, 0))}
assert world_positions(_n)["hand"] == (0.0, 2.0), "A child's offset is turned by its parent's rotation."
for _bad in ({"x": ("ghost", np.eye(3))}, {"p": ("q", np.eye(3)), "q": ("p", np.eye(3))}):
    try:
        world_positions(_bad)
    except ValueError:
        pass
    else:
        assert False, "A missing parent or a cycle must raise ValueError."
"SUCCESS: You computed world positions through a scene graph of relative poses."
```
Hint: The starter multiplies only by the parent's local pose, not its world pose, and assumes parents come first. Write a recursive helper that returns a node's world pose (its parent's world pose times its local pose), remembering results in a dictionary, and track the names on the current path to detect a cycle.
:::

## Reference: affine transformations

- Affine map: x ↦ A x + t; homogeneous form [[A, t], [0, 1]]. Keeps lines, parallelism and ratios along lines; areas scale by |det A|.
- Order: R M rotates in the world frame; M R rotates in the object's own frame.
- Points have w = 1, directions w = 0. Normals transform by (A⁻¹)ᵀ to stay perpendicular.
- Inverse: [[A⁻¹, −A⁻¹t], [0, 1]]; for a rigid pose, [[Rᵀ, −Rᵀt], [0, 1]].
- Scene graph: world(node) = world(parent) · local(node).
- In 3D everything is the same with 4 × 4 matrices: a 3 × 3 linear part, a 3-entry translation and (0, 0, 0, 1) along the bottom.

As a transfer task, add a second moon to the scene graph at distance 3 from the planet, starting at 180°, and predict its world position for planet orbit 90° before running. The next lesson tackles the hard part of 3D: rotations, which no longer commute and need more care than angles in the plane.
