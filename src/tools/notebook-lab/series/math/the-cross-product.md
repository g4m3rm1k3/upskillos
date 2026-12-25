# The cross product

A 3D model is a mesh of triangles. To shade a triangle you need its normal, the direction sticking straight out of its face, but the file only gives you its three corners. A spanner turns a bolt. Which way does the bolt want to spin, and how hard? A path turns at a corner. Was that a left turn or a right turn? All three need a vector perpendicular to two given vectors, and a measure of how much area those two vectors sweep out. The **cross product** gives both at once.

The [dot product](#/notebook-lab?lesson=math-the-dot-product) turns two vectors into a number that measures alignment. The cross product turns two 3D vectors into a third vector. You will build its formula from the requirement that the result be perpendicular, check that its length is an area, and see why the order of the two vectors matters.

Prerequisites: [the dot product](#/notebook-lab?lesson=math-the-dot-product) and [projections and closest points](#/notebook-lab?lesson=math-projections-and-closest-points). Run the demos in order: the first one imports the libraries the rest use.

## 1. A vector perpendicular to two others

Take a = (1, 0, 0), along x, and b = (0, 1, 0), along y. Both lie flat in the floor plane. A vector perpendicular to both points straight up or straight down, along z. For general vectors, we want n with n · a = 0 and n · b = 0: two equations, three unknown components. There are infinitely many answers (any multiple of one works), so we pick the one with a convenient, meaningful length.

Solving those two equations by elimination and choosing the simplest scale gives the formula below. Each component uses the other two components of a and b, crossed over: the x component of a × b uses only y and z values, and so on. You do not need to memorise the derivation, but you should check its claim. The dot products with a and with b come out to zero for any inputs, because every term cancels against another.

::: math
\[ \mathbf{a}\times\mathbf{b} = \big(a_2 b_3 - a_3 b_2,\;\; a_3 b_1 - a_1 b_3,\;\; a_1 b_2 - a_2 b_1\big), \qquad (\mathbf{a}\times\mathbf{b})\cdot\mathbf{a} = (\mathbf{a}\times\mathbf{b})\cdot\mathbf{b} = 0 \]
- $a_1, a_2, a_3$: the x, y and z components of a; likewise for b. The cross product is defined for 3D vectors.
- The pattern: component 1 uses indices 2 and 3, component 2 uses 3 and 1, component 3 uses 1 and 2, always in that cyclic order.
In code: write the three components by hand, compare with `np.cross`, and dot the result with both inputs.
:::

Predict before running: what is (1, 0, 0) × (0, 1, 0)? And what do you expect from (0, 1, 0) × (1, 0, 0), with the order swapped?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

def cross(a, b):
    return np.array([a[1] * b[2] - a[2] * b[1],
                     a[2] * b[0] - a[0] * b[2],
                     a[0] * b[1] - a[1] * b[0]], dtype=float)

x_axis = [1, 0, 0]
y_axis = [0, 1, 0]
print("x cross y =", cross(x_axis, y_axis), "  y cross x =", cross(y_axis, x_axis))
a = np.array([2.0, -1.0, 3.0])
b = np.array([1.0, 4.0, -2.0])
n = cross(a, b)
print("a cross b by hand:", n, "  np.cross:", np.cross(a, b))
print("n . a =", n @ a, "  n . b =", n @ b)
```

```output
x cross y = [0. 0. 1.]   y cross x = [ 0.  0. -1.]
a cross b by hand: [-10.   7.   9.]   np.cross: [-10.   7.   9.]
n . a = 0.0   n . b = 0.0
```

Crossing the x axis with the y axis gives the z axis, (0, 0, 1). Swapping the order gives (0, 0, −1), the opposite direction. For the general pair, both dot products are exactly zero, so the result really is perpendicular to both inputs. Notice the indices in the code start at 0, so `a[1]` is the y component, which the formula calls a₂.

## 2. The length is an area

The direction is fixed up to sign by perpendicularity. What about the length? Put a and b tail to tail; they form two sides of a **parallelogram**. Its area is base × height. The base is |a|. The height is the part of b perpendicular to a, which is |b| sin θ, where θ is the angle between them. So the area is |a||b| sin θ, and that is exactly the length of a × b. Compare the dot product, which carries cos θ: the dot product measures how much the vectors agree, the cross product how much they spread apart.

A triangle with sides a and b is half the parallelogram. This gives the standard way to get a triangle's area from its corners A, B, C in 3D: form the edge vectors B − A and C − A, cross them, and halve the length. No angle, no square root of a difference, and it works for a triangle tilted any way in space.

::: math
\[ |\mathbf{a}\times\mathbf{b}| = |\mathbf{a}|\,|\mathbf{b}|\sin\theta = \text{parallelogram area}, \qquad \text{triangle area} = \tfrac12\,\big|(\mathbf{B}-\mathbf{A})\times(\mathbf{C}-\mathbf{A})\big| \]
- $\theta$: angle between a and b, from 0 to π, so $\sin\theta \ge 0$ and the area is never negative.
- Parallel vectors ($\theta = 0$ or π) give a zero vector: they span no area.
In code: compute the cross product's length, compare it with |a||b| sin θ using the angle from the dot product, and find the area of a tilted triangle.
:::

Predict before running: a and b from section 1 are not perpendicular. Will |a × b| be more or less than |a||b|?

```python type
a = np.array([2.0, -1.0, 3.0])
b = np.array([1.0, 4.0, -2.0])
cos_t = (a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))
theta = math.acos(max(-1.0, min(1.0, cos_t)))
print(f"|a x b| = {np.linalg.norm(np.cross(a, b)):.6f}")
print(f"|a||b| sin(theta) = {np.linalg.norm(a) * np.linalg.norm(b) * math.sin(theta):.6f}   (theta = {math.degrees(theta):.2f} deg)")
print(f"|a||b| = {np.linalg.norm(a) * np.linalg.norm(b):.6f}")
A = np.array([1.0, 0.0, 0.0])
B = np.array([0.0, 2.0, 0.0])
C = np.array([0.0, 0.0, 3.0])
area = 0.5 * np.linalg.norm(np.cross(B - A, C - A))
print(f"tilted triangle area = {area:.6f}")
print("parallel vectors:", np.cross([1, 2, 3], [2, 4, 6]))
```

```output
|a x b| = 15.165751
|a||b| sin(theta) = 15.165751   (theta = 117.81 deg)
|a||b| = 17.146428
tilted triangle area = 3.500000
parallel vectors: [0 0 0]
```

The two expressions for the length agree, and both are below |a||b| because sin θ is less than 1 when the vectors are not perpendicular. The triangle that cuts the three axes at 1, 2 and 3 has area 3.5, which would be awkward to get any other way. Two parallel vectors cross to the zero vector, which makes the cross product a quick parallel test.

## 3. Normals for a triangle mesh

Every triangle in a mesh file (an STL file from CAD, say) is three corners. Its unit normal is the cross product of two edges, divided by its length. Which of the two opposite normals you get depends on the order of the corners. By convention, if the corners appear **counter-clockwise** when you look at the triangle from outside, the cross product (B − A) × (C − A) points outward. This rule is called the **right-hand rule**: curl the fingers of your right hand from the first edge toward the second, and your thumb points along the cross product.

A renderer combines this with the Lambert shading from the dot product lesson: brightness = max(0, n · l). Swap two corners and the normal flips inward, so a correctly lit face goes black. Inside-out faces like that are one of the most common bugs in hand-made meshes, and the cross product is how you detect them.

::: math
\[ \hat{\mathbf{n}} = \frac{(\mathbf{B}-\mathbf{A})\times(\mathbf{C}-\mathbf{A})}{\big|(\mathbf{B}-\mathbf{A})\times(\mathbf{C}-\mathbf{A})\big|}, \qquad (\mathbf{C}-\mathbf{A})\times(\mathbf{B}-\mathbf{A}) = -\,(\mathbf{B}-\mathbf{A})\times(\mathbf{C}-\mathbf{A}) \]
- Swapping the order of a cross product reverses its direction: $\mathbf{b}\times\mathbf{a} = -\,\mathbf{a}\times\mathbf{b}$. This is called anticommutativity.
In code: compute the normals of the top face of a unit cube listed counter-clockwise and clockwise, and shade both under a light from above.
:::

Predict before running: the top face of a cube, seen from above, listed counter-clockwise. Will its normal point up (+z) or down?

```python type
def unit_normal(A, B, C):
    A, B, C = (np.asarray(p, dtype=float) for p in (A, B, C))
    n = np.cross(B - A, C - A)
    return n / np.linalg.norm(n)

light = np.array([0.0, 0.0, 1.0])
top_ccw = [(0, 0, 1), (1, 0, 1), (1, 1, 1)]
top_cw = [(0, 0, 1), (1, 1, 1), (1, 0, 1)]
for name, tri in [("counter-clockwise", top_ccw), ("clockwise", top_cw)]:
    n = unit_normal(*tri)
    print(f"top face {name:17s}: normal {n}, brightness {max(0.0, float(n @ light)):.2f}")
side = [(1, 0, 0), (1, 1, 0), (1, 1, 1)]
print("side face x = 1 normal:", unit_normal(*side))
```

```output
top face counter-clockwise: normal [0. 0. 1.], brightness 1.00
top face clockwise        : normal [ 0.  0. -1.], brightness 0.00
side face x = 1 normal: [1. 0. 0.]
```

Listed counter-clockwise from above, the top face's normal is (0, 0, 1), up, and it is fully lit. The same three corners in the other order give (0, 0, −1) and brightness zero. The side face on the plane x = 1, listed counter-clockwise as seen from outside (from positive x), gets the normal (1, 0, 0), pointing out of the cube as it should.

::: challenge Triangle normal and area [easy]
Write `normal_and_area(A, B, C)` returning a pair `(n, area)`: the unit normal of the triangle with corners A, B, C (a NumPy array, following the right-hand rule with edges B − A then C − A), and its area as a float. Corners are 3D lists. If the three corners lie on one line, the triangle has no area and no normal: raise `ValueError`.
```python starter
def normal_and_area(A, B, C):
    A, B, C = (np.asarray(p, dtype=float) for p in (A, B, C))
    n = np.cross(B - A, C - A)
    return n, float(np.linalg.norm(n))
```
```python solution
def normal_and_area(A, B, C):
    A, B, C = (np.asarray(p, dtype=float) for p in (A, B, C))
    n = np.cross(B - A, C - A)
    length = float(np.linalg.norm(n))
    if length == 0:
        raise ValueError("the corners are collinear")
    return n / length, length / 2
```
```python test
_n, _a = normal_and_area([0, 0, 0], [2, 0, 0], [0, 2, 0])
assert np.allclose(_n, [0, 0, 1]), "Counter-clockwise in the xy-plane: the unit normal is (0, 0, 1). Divide by the length."
assert math.isclose(_a, 2), "Legs 2 and 2: area 2. The cross product's length is the parallelogram, so halve it."
_n, _a = normal_and_area([0, 0, 0], [0, 2, 0], [2, 0, 0])
assert np.allclose(_n, [0, 0, -1]), "Swapping two corners flips the normal."
_n, _a = normal_and_area([1, 0, 0], [0, 2, 0], [0, 0, 3])
assert math.isclose(_a, 3.5) and math.isclose(float(np.linalg.norm(_n)), 1), "The tilted triangle has area 3.5 and a unit normal."
try:
    normal_and_area([0, 0, 0], [1, 1, 1], [2, 2, 2])
except ValueError:
    pass
else:
    assert False, "Collinear corners must raise ValueError instead of dividing by zero."
"SUCCESS: You computed a mesh triangle's facing direction and size from its three corners."
```
Hint: The starter returns the raw cross product and its full length. Divide the vector by its length to get a unit normal, halve the length for the triangle, and check for zero length before dividing.
:::

## 4. Left turn or right turn?

In the plane, put the z components to zero: a = (a₁, a₂, 0), b = (b₁, b₂, 0). The first two components of a × b vanish, leaving only z = a₁b₂ − a₂b₁. This single number is sometimes called the **2D cross product**. Its sign says which way you turn going from a to b: positive means counter-clockwise (a left turn), negative clockwise (a right turn), zero means a and b are parallel.

A path from point P to Q to R turns left at Q if (Q − P) × (R − Q) is positive. This orientation test is the building block of many geometry algorithms: deciding which side of a line a point is on, whether two segments cross, whether a point is inside a triangle (it is on the same side of all three edges), and building the convex hull of a point set. It uses only multiplications and subtractions, so it is fast and, with integer coordinates, exact.

::: math
\[ \operatorname{turn}(\mathbf{P},\mathbf{Q},\mathbf{R}) = (Q_x-P_x)(R_y-Q_y) - (Q_y-P_y)(R_x-Q_x) \]
- Positive: left (counter-clockwise) turn at Q. Negative: right (clockwise). Zero: P, Q, R lie on one line.
- The value is also twice the signed area of triangle PQR, so its size tells you how sharp or wide the turn is.
In code: classify three turns, then trace a closed route and add up the turn signs at each corner.
:::

Predict before running: walking (0, 0) → (4, 0) → (4, 3), do you turn left or right at (4, 0)?

```python type
def turn(P, Q, R):
    return (Q[0] - P[0]) * (R[1] - Q[1]) - (Q[1] - P[1]) * (R[0] - Q[0])

for P, Q, R in [((0, 0), (4, 0), (4, 3)), ((0, 0), (4, 0), (4, -3)), ((0, 0), (2, 1), (6, 3))]:
    t = turn(P, Q, R)
    print(f"{P} -> {Q} -> {R}: value {t:+d}, {'left' if t > 0 else 'right' if t < 0 else 'straight'}")
route = [(0, 0), (4, 0), (5, 3), (2, 5), (-1, 3)]
signs = [turn(route[i - 1], route[i], route[(i + 1) % len(route)]) for i in range(len(route))]
print("turns around the closed route:", signs)
xs, ys = zip(*(route + route[:1]))
fig, ax = plt.subplots(figsize=(4.5, 4))
ax.plot(xs, ys, "-o")
for (x, y), s in zip(route, signs):
    ax.annotate("L" if s > 0 else "R", (x, y), textcoords="offset points", xytext=(6, 6))
ax.set(title="Every corner of a counter-clockwise convex route turns left", xlabel="x", ylabel="y")
ax.set_aspect("equal")
fig.tight_layout()
plt.show()
```

```output
(0, 0) -> (4, 0) -> (4, 3): value +12, left
(0, 0) -> (4, 0) -> (4, -3): value -12, right
(0, 0) -> (2, 1) -> (6, 3): value +0, straight
turns around the closed route: [12, 12, 11, 12, 11]
```

Going east then north is a left turn, value +12, which is twice the area of the 3-4-5 triangle. Going east then south is a right turn, −12. The third path is straight, value 0, because (2, 1) and (6, 3) both lie on the line y = x/2. On the closed route every corner turns left, which is what makes a shape **convex** and traversed counter-clockwise. A single right turn would mean a dent.

::: challenge Inside the triangle [medium]
Write `inside_triangle(p, a, b, c)` returning `True` if the 2D point `p` is inside the triangle with corners `a`, `b`, `c` or on its boundary, and `False` otherwise. The corners may be listed in either order, clockwise or counter-clockwise. Use the turn test: `p` is inside when it is on the same side of all three edges.
```python starter
def inside_triangle(p, a, b, c):
    def turn(P, Q, R):
        return (Q[0] - P[0]) * (R[1] - Q[1]) - (Q[1] - P[1]) * (R[0] - Q[0])
    return turn(a, b, p) > 0 and turn(b, c, p) > 0 and turn(c, a, p) > 0
```
```python solution
def inside_triangle(p, a, b, c):
    def turn(P, Q, R):
        return (Q[0] - P[0]) * (R[1] - Q[1]) - (Q[1] - P[1]) * (R[0] - Q[0])
    s = [turn(a, b, p), turn(b, c, p), turn(c, a, p)]
    return all(v >= 0 for v in s) or all(v <= 0 for v in s)
```
```python test
_T = [(0, 0), (4, 0), (0, 4)]
assert inside_triangle((1, 1), *_T), "(1, 1) is inside the counter-clockwise triangle."
assert not inside_triangle((3, 3), *_T), "(3, 3) is beyond the slanted edge."
assert inside_triangle((1, 1), (0, 0), (0, 4), (4, 0)), "Clockwise corners: all three turns are negative, which still means inside."
assert not inside_triangle((-1, 1), (0, 0), (0, 4), (4, 0)), "Outside a clockwise triangle the signs are mixed."
assert inside_triangle((2, 0), *_T), "A point on an edge counts as inside: allow a zero turn."
assert inside_triangle((0, 4), *_T), "A corner counts as inside."
"SUCCESS: You tested containment with three orientation signs, no angles or square roots."
```
Hint: The starter only accepts counter-clockwise triangles and rejects points on an edge. Compute the three turn values and return `True` if they are all `>= 0` or all `<= 0`.
:::

## 5. Torque: why a longer spanner helps

Push on a spanner and the bolt turns. How strongly depends on how hard you push, how far from the bolt you push, and in which direction: pushing straight along the handle does nothing. Physics describes the turning effect as **torque**, τ = r × F, where r runs from the bolt to the point where you push and F is the force. Its length |r||F| sin θ is the turning strength in newton-metres, and its direction is the axis the bolt spins around, by the right-hand rule.

The sin θ factor is why you push perpendicular to the handle: at 90° you get the full |r||F|, along the handle you get nothing. Doubling the handle length doubles r and so doubles the torque for the same force. When several forces act, their torques add as vectors, and a body is balanced against rotation when the total torque is zero, the rotational partner of the force balance in [components and resultants](#/notebook-lab?lesson=math-components-and-resultants).

::: math
\[ \boldsymbol{\tau} = \mathbf{r}\times\mathbf{F}, \qquad |\boldsymbol{\tau}| = |\mathbf{r}|\,|\mathbf{F}|\sin\theta \]
- $\mathbf{r}$: position of the push relative to the pivot (m); $\mathbf{F}$: force (N); $\boldsymbol{\tau}$: torque (N·m).
- In the xy-plane the torque points along z: positive z means counter-clockwise when viewed from above.
In code: push a 0.25 m spanner with 80 N at several angles, then double the handle length.
:::

Predict before running: pushing at 30° to the handle instead of 90°, what fraction of the full torque do you get?

```python type
for length in [0.25, 0.5]:
    r = np.array([length, 0.0, 0.0])
    for angle in [90, 30, 0]:
        t = math.radians(angle)
        F = 80 * np.array([math.cos(t), math.sin(t), 0.0])
        tau = np.cross(r, F)
        print(f"handle {length} m, push at {angle:2d} deg: torque {tau.round(3)} N m, size {np.linalg.norm(tau):.1f}")
```

```output
handle 0.25 m, push at 90 deg: torque [ 0.  0. 20.] N m, size 20.0
handle 0.25 m, push at 30 deg: torque [ 0.  0. 10.] N m, size 10.0
handle 0.25 m, push at  0 deg: torque [0. 0. 0.] N m, size 0.0
handle 0.5 m, push at 90 deg: torque [ 0.  0. 40.] N m, size 40.0
handle 0.5 m, push at 30 deg: torque [ 0.  0. 20.] N m, size 20.0
handle 0.5 m, push at  0 deg: torque [0. 0. 0.] N m, size 0.0
```

At 90° the 0.25 m spanner gives 20 N·m about the z axis, counter-clockwise seen from above. At 30° it gives half of that, 10 N·m, because sin 30° = 0.5. Pushing along the handle gives zero. Doubling the handle doubles each value. The x and y components of the torque stay zero because both r and F lie in the floor plane, so the only possible spin axis is vertical.

## Reference: what the cross product gives you

- Formula for 3D vectors: (a₂b₃ − a₃b₂, a₃b₁ − a₁b₃, a₁b₂ − a₂b₁), or `np.cross(a, b)`.
- Direction: perpendicular to both inputs, by the right-hand rule. Swapping the order flips it.
- Length: |a||b| sin θ, the parallelogram area; half of it is the triangle area. Zero means parallel.
- Mesh normals: (B − A) × (C − A), normalised; counter-clockwise corners seen from outside give an outward normal.
- 2D turn test: the z component alone, a₁b₂ − a₂b₁; its sign says left, right or straight.
- Torque: r × F.

Compared with the dot product: dot gives a number and carries cos θ (alignment); cross gives a vector and carries sin θ (spread and perpendicular direction). As a transfer task, list the cube's bottom face so that its normal points down, out of the cube, and check it with `unit_normal`. The next lesson uses both products together to describe lines and planes in 3D.
