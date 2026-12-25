# Determinants: area, volume and orientation

A 3D printer's slicer needs the volume of a part to estimate how much plastic it will use, but the part arrives as nothing more than a list of surface triangles. A mapping program stretches a satellite image onto a map and must know how much each pixel's area grows. A game checks whether a triangle is facing the camera or away from it. One number answers all three: the **determinant**, which measures how a matrix scales area or volume, and whether it flips orientation.

You met the 2 × 2 determinant briefly in [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points), and in the [previous lessons](#/notebook-lab?lesson=math-pivoting-and-lu) it fell out of LU factorisation as the product of the pivots. This lesson explains what it means: signed area in 2D, signed volume in 3D, the product rule, why a zero determinant means a matrix flattens space, and why nobody computes large determinants the way textbooks write them.

Prerequisites: [the cross product](#/notebook-lab?lesson=math-the-cross-product), [pivoting and LU decomposition](#/notebook-lab?lesson=math-pivoting-and-lu) and [areas of polygons](#/notebook-lab?lesson=math-areas-of-polygons). Run the demos in order: the first one imports the libraries the rest use.

## 1. In 2D: the signed area of a parallelogram

A 2 × 2 matrix A sends the unit square, with sides along (1, 0) and (0, 1), to the parallelogram with sides along A's two columns, (a, c) and (b, d). Its area is the factor by which A scales every area, because any shape can be filled with tiny squares and each is scaled the same way. That area is |ad − bc|. One way to see it: enclose the parallelogram in the rectangle (a + b) × (c + d) and subtract the corner triangles and rectangles; everything cancels except ad − bc.

The sign carries information too. The determinant det A = ad − bc is positive when the second column is anticlockwise from the first, as (0, 1) is from (1, 0), and negative when it is clockwise. A negative determinant means the map **reverses orientation**: it turns the plane over, like a mirror. This is the same number as the 2D cross product, the left-turn test from [the cross product](#/notebook-lab?lesson=math-the-cross-product).

::: math
\[ \det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc, \qquad \text{area}(A\,S) = |\det A|\cdot\text{area}(S) \]
- The columns (a, c) and (b, d) are the images of (1, 0) and (0, 1). $S$: any shape.
- det > 0: orientation kept; det < 0: orientation flipped; det = 0: the plane is squashed onto a line or a point.
In code: compute the determinant of four matrices, compare with the area of the transformed unit square from the shoelace formula, and draw the parallelograms.
:::

Predict before running: the matrix [[0, 1], [1, 0]] swaps x and y. What is its determinant?

```python type
import math
import itertools
import time
import numpy as np
import matplotlib.pyplot as plt

def shoelace(pts):
    x, y = np.asarray(pts, dtype=float).T
    return 0.5 * (x @ np.roll(y, -1) - y @ np.roll(x, -1))

square = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], dtype=float)
mats = {"stretch": [[2, 0], [0, 3]], "shear": [[1, 1.5], [0, 1]], "swap": [[0, 1], [1, 0]], "squash": [[1, 2], [2, 4]]}
fig, axes = plt.subplots(1, 4, figsize=(11, 3))
for ax, (name, M) in zip(axes, mats.items()):
    M = np.array(M, dtype=float)
    img = square @ M.T
    print(f"{name:8s}: ad - bc = {M[0, 0] * M[1, 1] - M[0, 1] * M[1, 0]:+.2f}, numpy det = {np.linalg.det(M):+.2f}, signed area of image = {shoelace(img):+.2f}")
    closed = np.vstack([img, img[:1]])
    ax.fill(closed[:, 0], closed[:, 1], alpha=0.3)
    ax.plot(closed[:, 0], closed[:, 1], "-o", markersize=3)
    ax.set(title=name, xlim=(-0.5, 3.5), ylim=(-0.5, 5))
    ax.set_aspect("equal")
fig.tight_layout()
plt.show()
```

```output
stretch : ad - bc = +6.00, numpy det = +6.00, signed area of image = +6.00
shear   : ad - bc = +1.00, numpy det = +1.00, signed area of image = +1.00
swap    : ad - bc = -1.00, numpy det = -1.00, signed area of image = -1.00
squash  : ad - bc = +0.00, numpy det = +0.00, signed area of image = +0.00
```

The stretch scales area by 6 and the shear by 1: a sheared square keeps its base and height. The swap has determinant −1: it keeps area but flips orientation, and the shoelace formula, which measures signed area, sees the image's corners now run clockwise. The squash has determinant 0, because its second column is twice its first, and the image is flattened onto a line with no area at all.

## 2. In 3D: the signed volume of a box

A 3 × 3 matrix sends the unit cube to a slanted box, a **parallelepiped**, with edges along its three columns a, b and c. Its volume is base area times height. The base, spanned by b and c, has area |b × c|, and b × c is perpendicular to it; the height is the part of a along that perpendicular. So the volume is |a · (b × c)|, the **scalar triple product**. Expanding the triple product gives exactly the formula for the 3 × 3 determinant.

The sign again records orientation: positive when a, b, c form a right-handed set like x, y, z, negative for a mirror-image set. A tetrahedron with edges a, b, c from one corner has exactly one sixth of the box's volume. That fact is the key to section 4, where a closed surface's volume is added up from signed tetrahedra.

::: math
\[ \det[\mathbf{a}\;\mathbf{b}\;\mathbf{c}] = \mathbf{a}\cdot(\mathbf{b}\times\mathbf{c}), \qquad V_{\text{box}} = |\det|, \qquad V_{\text{tetrahedron}} = \tfrac16|\det| \]
- $[\mathbf{a}\;\mathbf{b}\;\mathbf{c}]$: the matrix with the three vectors as columns.
- Swapping two of the vectors flips the sign; repeating a vector, or any three vectors in one plane, gives 0.
In code: compare the triple product with `np.linalg.det` for a slanted box, check the sign after swapping two edges, and compute a tetrahedron's volume.
:::

Predict before running: the tetrahedron with corners at the origin, (1, 0, 0), (0, 2, 0) and (0, 0, 3). What is its volume?

```python type
a = np.array([2.0, 0.0, 0.0])
b = np.array([1.0, 3.0, 0.0])
c = np.array([1.0, 1.0, 4.0])
M = np.column_stack([a, b, c])
print("triple product a . (b x c) =", a @ np.cross(b, c), "  det =", round(float(np.linalg.det(M)), 10))
print("swap b and c: det =", round(float(np.linalg.det(np.column_stack([a, c, b]))), 10))
print("three vectors in one plane: det =", round(float(np.linalg.det(np.column_stack([a, b, a + b]))), 10))
T = np.column_stack([[1, 0, 0], [0, 2, 0], [0, 0, 3]])
print("tetrahedron volume =", abs(np.linalg.det(T)) / 6)
```

```output
triple product a . (b x c) = 24.0   det = 24.0
swap b and c: det = -24.0
three vectors in one plane: det = 0.0
tetrahedron volume = 1.0
```

The slanted box has volume 24, and the triple product and the determinant agree. Swapping two edges gives −24: the same box, described with the opposite handedness. Three vectors that lie in one plane span no volume, so the determinant is zero. The tetrahedron on the three axes has volume 1·2·3/6 = 1.

::: challenge Signed area and volume [easy]
Write `tri_area(p, q, r)` returning the signed area of the 2D triangle with corners p, q, r: positive when they go anticlockwise, using the 2 × 2 determinant of the edge vectors q − p and r − p. Then write `tet_volume(p, q, r, s)` returning the signed volume of the tetrahedron with corners p, q, r, s in 3D, from the 3 × 3 determinant of q − p, r − p and s − p. Both return floats.
```python starter
def tri_area(p, q, r):
    u = np.subtract(q, p); v = np.subtract(r, p)
    return float(u[0] * v[1] - u[1] * v[0])

def tet_volume(p, q, r, s):
    M = np.column_stack([np.subtract(q, p), np.subtract(r, p), np.subtract(s, p)])
    return float(np.linalg.det(M))
```
```python solution
def tri_area(p, q, r):
    u = np.subtract(q, p); v = np.subtract(r, p)
    return float(u[0] * v[1] - u[1] * v[0]) / 2

def tet_volume(p, q, r, s):
    M = np.column_stack([np.subtract(q, p), np.subtract(r, p), np.subtract(s, p)])
    return float(np.linalg.det(M)) / 6
```
```python test
assert math.isclose(tri_area((0, 0), (4, 0), (0, 3)), 6), "The 3-4-5 triangle has area 6: half the parallelogram."
assert math.isclose(tri_area((0, 0), (0, 3), (4, 0)), -6), "Clockwise corners give a negative signed area."
assert math.isclose(tri_area((1, 1), (5, 1), (1, 4)), 6), "Use edge vectors from p, so the position does not matter."
assert math.isclose(tet_volume((0, 0, 0), (1, 0, 0), (0, 2, 0), (0, 0, 3)), 1), "A tetrahedron is one sixth of its box."
assert math.isclose(tet_volume((0, 0, 0), (0, 2, 0), (1, 0, 0), (0, 0, 3)), -1), "Swapping two corners flips the sign."
assert abs(tet_volume((0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0))) < 1e-12, "Four corners in one plane enclose no volume."
"SUCCESS: You measured signed area and volume with determinants."
```
Hint: The determinant gives the parallelogram or the box. A triangle is half a parallelogram and a tetrahedron is a sixth of a box.
:::

## 3. Products multiply, triangles are easy, rows behave

Apply B, then A. B scales every area by det B, and A then scales the result by det A, so the product scales by both: det(AB) = det A · det B. This **product rule** is the single most useful property. It explains why an invertible matrix must have a nonzero determinant (det A · det A⁻¹ = det I = 1), and why a rotation, which preserves volume and handedness, has determinant exactly 1.

Two more facts make determinants computable. The determinant of a triangular matrix is the product of its diagonal entries, because the box it makes is a sheared rectangle with those side lengths. And the three row operations of elimination have predictable effects: adding a multiple of one row to another leaves the determinant unchanged (a shear); swapping two rows flips its sign (a mirror); scaling a row by k scales it by k. Together these give det A from LU: (−1)^swaps times the product of U's diagonal.

::: math
\[ \det(AB) = \det A\,\det B, \qquad \det(A^{-1}) = \frac{1}{\det A}, \qquad \det(\text{triangular}) = \prod_i a_{ii}, \qquad \det A^{\mathsf T} = \det A \]
- Row operations: add a multiple of a row, no change; swap two rows, sign flips; scale a row by k, determinant scales by k.
In code: check the product rule on random matrices, the effect of each row operation, and det A from the LU factors.
:::

Predict before running: det(2A) for a 3 × 3 matrix A. Is it 2 det A?

```python type
rng = np.random.default_rng(2)
A3 = rng.normal(size=(3, 3)); B3 = rng.normal(size=(3, 3))
d = np.linalg.det
print(f"det(AB) = {d(A3 @ B3):+.6f}, det A * det B = {d(A3) * d(B3):+.6f}")
print(f"det(2A) = {d(2 * A3):+.6f}, 2 det A = {2 * d(A3):+.6f}, 8 det A = {8 * d(A3):+.6f}")
E = A3.copy(); E[2] += 5 * E[0]
S = A3[[1, 0, 2]]
K = A3.copy(); K[1] *= 3
print(f"add 5 x row 0 to row 2: {d(E):+.6f}; swap rows 0 and 1: {d(S):+.6f}; scale row 1 by 3: {d(K):+.6f}; original {d(A3):+.6f}")
import scipy.linalg as sla
P, L, U = sla.lu(A3)
print(f"from LU: det P * prod(diag U) = {d(P) * np.prod(np.diag(U)):+.6f}")
```

```output
det(AB) = -0.087175, det A * det B = -0.087175
det(2A) = +2.419903, 2 det A = +0.604976, 8 det A = +2.419903
add 5 x row 0 to row 2: +0.302488; swap rows 0 and 1: -0.302488; scale row 1 by 3: +0.907464; original +0.302488
from LU: det P * prod(diag U) = +0.302488
```

The product rule holds to rounding error. det(2A) is 8 det A, not 2 det A: doubling a 3 × 3 matrix doubles every one of the three rows, and each doubling doubles the volume. Adding a multiple of one row to another changes nothing, swapping rows flips the sign and scaling a row by 3 triples the determinant. SciPy's LU gives the same value from U's diagonal, with det P = ±1 supplying the sign of the row swaps.

## 4. The volume of a closed mesh

A 3D printing file describes a solid by its surface: a list of triangles, each with three corners ordered anticlockwise when viewed from outside, so that the cross product of its edges points outward. To find the enclosed volume, pick any reference point, say the origin, and form a tetrahedron from it and each triangle. Add up the tetrahedra's **signed** volumes. Triangles whose outside faces away from the origin contribute positive volume; triangles on the far side, facing the origin, contribute negative volume. The negative parts cancel exactly the space outside the solid, leaving its volume.

This works for any closed surface, convex or not, wherever the origin is, inside or outside. It is the discrete version of the **divergence theorem** from vector calculus, and it is how slicers, CAD packages and game physics engines compute volume (and, with a little more algebra, centre of mass). If the triangles are ordered inconsistently, the signs go wrong and the sum is garbage, which is one reason mesh checkers insist on consistent orientation.

::: math
\[ V = \sum_{\text{triangles } (\mathbf{p},\mathbf{q},\mathbf{r})} \tfrac16\,\det[\mathbf{p}\;\mathbf{q}\;\mathbf{r}] = \tfrac16\sum \mathbf{p}\cdot(\mathbf{q}\times\mathbf{r}) \]
- Each triangle's corners are ordered anticlockwise seen from outside. The reference point is the origin; any point gives the same total.
In code: build a cube of side 2 from twelve triangles, compute its volume with the origin inside and with the cube moved far away, and see what happens when one triangle is listed the wrong way round.
:::

Predict before running: the cube is moved so the origin is outside it. Will the total still be 8?

```python type
corners = np.array([[x, y, z] for x in (0, 2) for y in (0, 2) for z in (0, 2)], dtype=float)
faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
tris = []
for a, b, c, d4 in faces:
    tris += [(a, b, c), (a, c, d4)]
def mesh_volume(P, tris):
    return sum(np.linalg.det(np.column_stack([P[i], P[j], P[k]])) for i, j, k in tris) / 6

for shift in [np.array([-1.0, -1.0, -1.0]), np.array([10.0, -7.0, 3.0])]:
    print(f"cube shifted by {shift}: volume {mesh_volume(corners + shift, tris):.6f}")
bad = tris.copy(); i, j, k = bad[0]; bad[0] = (i, k, j)
print(f"one triangle listed the wrong way round: volume {mesh_volume(corners + 10, bad):.6f}")
```

```output
cube shifted by [-1. -1. -1.]: volume 8.000000
cube shifted by [10. -7.  3.]: volume 8.000000
one triangle listed the wrong way round: volume 21.333333
```

With the origin at the cube's centre, the twelve tetrahedra add to 8, the cube's volume. Moving the cube far away, so the origin is outside, still gives 8: the far-side triangles now contribute large negative volumes that cancel the large positive ones. Listing just one triangle backwards breaks the cancellation and gives a meaningless number, which is how a mesh checker can detect a badly oriented face.

::: challenge Volume of a triangle mesh [hard]
Write `volume(points, triangles)` returning the volume enclosed by a closed, consistently oriented triangle mesh, as a positive float (if the triangles are all ordered clockwise from outside the signed sum is negative; return its absolute value). `points` is a list of (x, y, z) corners and `triangles` a list of index triples. Use the signed-tetrahedron sum from section 4, with the first point of the mesh as the reference point instead of the origin, which reduces rounding error for meshes far from the origin. Raise `ValueError` if there are fewer than four triangles.
```python starter
def volume(points, triangles):
    P = np.asarray(points, dtype=float)
    return float(sum(abs(np.linalg.det(np.column_stack([P[i], P[j], P[k])))) for i, j, k in triangles) / 6)
```
```python solution
def volume(points, triangles):
    if len(triangles) < 4:
        raise ValueError("a closed mesh needs at least four triangles")
    P = np.asarray(points, dtype=float)
    o = P[0]
    total = 0.0
    for i, j, k in triangles:
        total += float(np.linalg.det(np.column_stack([P[i] - o, P[j] - o, P[k] - o])))
    return abs(total) / 6
```
```python test
assert math.isclose(volume(corners, tris), 8), "The side-2 cube has volume 8."
assert math.isclose(volume(corners + 1000, tris), 8), "Far from the origin: use the first point as the reference."
_tet = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)]
assert math.isclose(volume(_tet, [(0, 2, 1), (0, 1, 3), (0, 3, 2), (1, 2, 3)]), 1 / 6), "The unit corner tetrahedron has volume 1/6."
assert math.isclose(volume(_tet, [(0, 1, 2), (0, 3, 1), (0, 2, 3), (1, 3, 2)]), 1 / 6), "All triangles clockwise: return the absolute value."
_L = np.array([[x, y, z] for x in (0, 3) for y in (0, 1) for z in (0, 1)], dtype=float)
assert math.isclose(volume(_L, tris), 3), "A 3 x 1 x 1 box. Signed volumes must cancel: do not take the absolute value of each tetrahedron."
try:
    volume(_tet, [(0, 1, 2)])
except ValueError:
    pass
else:
    assert False, "Fewer than four triangles cannot enclose a volume."
"SUCCESS: You found the volume inside a surface from the signed volumes of tetrahedra."
```
Hint: The starter takes the absolute value of every tetrahedron, which stops the far-side ones cancelling. Sum the signed determinants of (P[i] − o, P[j] − o, P[k] − o), with o the first point, and take the absolute value only at the end.
:::

## 5. Why not the textbook formula?

Textbooks often define the determinant by **cofactor expansion**: pick a row, and for each entry multiply it by the determinant of the smaller matrix left after deleting its row and column, with alternating signs. That definition is correct, and for 2 × 2 and 3 × 3 matrices it is the formula you already know. But it calls itself on n smaller matrices, each of which calls itself on n − 1, and so on, so it does about n! multiplications. For n = 20 that is over 10¹⁸, many years of computing.

Elimination does the same job with about n³/3 multiplications, under three thousand for n = 20. That is why every library computes determinants from LU, as in section 3. Even then, a determinant is rarely the right tool for numerical questions: its size depends on the units and scale of the entries (det(10A) = 10ⁿ det A), so "is the determinant small?" is not a reliable test for "is the matrix nearly singular?". [Condition numbers](#/notebook-lab?lesson=math-condition-numbers) answer that question properly.

::: math
\[ \det A = \sum_{j=1}^{n} (-1)^{1+j}\,a_{1j}\,\det A_{1j}, \qquad \text{cost} \approx n! \text{ (cofactors)} \quad\text{vs}\quad \tfrac{n^3}{3} \text{ (elimination)} \]
- $A_{1j}$: the matrix A with row 1 and column j removed. Each smaller determinant is expanded the same way.
In code: count the multiplications cofactor expansion makes for sizes 2 to 8, time it against `np.linalg.det`, and show how scaling a matrix changes its determinant but not how close it is to singular.
:::

Predict before running: from n = 7 to n = 8, how much longer does cofactor expansion take?

```python type
def det_cofactor(M, counter):
    n = len(M)
    if n == 1:
        return M[0][0]
    total = 0.0
    for j in range(n):
        minor = [row[:j] + row[j + 1:] for row in M[1:]]
        counter[0] += 1
        total += (-1) ** j * M[0][j] * det_cofactor(minor, counter)
    return total

rng = np.random.default_rng(4)
for n in range(2, 9):
    M = rng.normal(size=(n, n))
    counter = [0]
    t0 = time.perf_counter(); dc = det_cofactor(M.tolist(), counter); t1 = time.perf_counter()
    print(f"n = {n}: {counter[0]:6d} multiplications (n! = {math.factorial(n)}), {1000 * (t1 - t0):7.2f} ms, matches numpy: {math.isclose(dc, np.linalg.det(M), rel_tol=1e-9)}")
Q = np.eye(10) * 0.1
print(f"0.1 times the 10x10 identity: det = {np.linalg.det(Q):.1e}, yet it is perfectly easy to invert (condition number {np.linalg.cond(Q):.0f})")
```

The multiplication count grows like n!: about 70,000 for n = 8, eight times the count for n = 7, and the time grows the same way. NumPy's LU-based determinant matches every value. The last line shows why a small determinant is not a warning sign by itself: 0.1 times the identity has determinant 10⁻¹⁰, yet it only scales every vector by a tenth, and its condition number is 1, the best possible.

::: challenge Cofactor expansion [medium]
Write `det(M)` computing the determinant of a square matrix given as a list of lists by cofactor expansion along the first row, recursively, with no NumPy. Return an exact result for integer and `Fraction` inputs (do not convert to float). Raise `ValueError` for a non-square matrix.
```python starter
def det(M):
    if len(M) == 1:
        return M[0][0]
    return sum(M[0][j] * det([row[:j] + row[j + 1:] for row in M[1:]]) for j in range(len(M)))
```
```python solution
def det(M):
    n = len(M)
    if any(len(row) != n for row in M):
        raise ValueError("matrix must be square")
    if n == 1:
        return M[0][0]
    total = 0
    for j in range(n):
        minor = [row[:j] + row[j + 1:] for row in M[1:]]
        sign = 1 if j % 2 == 0 else -1
        total += sign * M[0][j] * det(minor)
    return total
```
```python test
assert "np." not in _source, "Write the recursion without NumPy."
assert det([[4, 7], [2, 6]]) == 10, "2x2: 4*6 - 7*2 = 10. Alternate the signs of the terms."
assert det([[2, 0, 0], [1, 3, 0], [4, 5, 6]]) == 36, "Triangular: the product of the diagonal."
assert det([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]]) == -1, "The elimination example has determinant -1."
assert det([[1, 2, 3], [4, 5, 6], [7, 8, 9]]) == 0, "Dependent rows give 0."
assert isinstance(det([[1, 2], [3, 4]]), int), "Integer input gives an exact integer."
try:
    det([[1, 2, 3], [4, 5, 6]])
except ValueError:
    pass
else:
    assert False, "A non-square matrix has no determinant."
"SUCCESS: You computed determinants by cofactor expansion, and saw why it does not scale."
```
Hint: The starter forgets the alternating signs. Multiply term j by +1 when j is even and −1 when j is odd. Check that every row has length n before recursing.
:::

## Reference: determinants

- 2D: det = ad − bc, the signed area of the parallelogram spanned by the columns; 3D: det = a · (b × c), the signed volume of the box.
- Sign: positive keeps orientation, negative flips it (a mirror), zero means space is flattened and the matrix is singular.
- det(AB) = det A det B; det A⁻¹ = 1/det A; det Aᵀ = det A; det(kA) = kⁿ det A.
- Triangular: product of the diagonal. Via LU: (−1)^swaps × product of U's diagonal, about n³/3 work.
- Mesh volume: one sixth of the sum of signed determinants of each triangle's corners (consistent orientation required).
- Cofactor expansion costs about n!; small determinants do not by themselves mean near-singular.

As a transfer task, compute the volume of a square pyramid (base 2 × 2, height 3) from its six surface triangles and compare with the formula base × height / 3. The next lesson asks when a matrix can be undone, how to compute the inverse, and why you usually should not.
