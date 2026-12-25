# Change of basis

A hexagonal board game stores each cell by two whole numbers, not by its x and y position on screen. A crystallographer describes atoms by how many steps along the crystal's own slanted edges they sit. A physicist describes a vibrating bridge as a mix of its natural modes rather than by the height of every point. Each one describes the same objects with a different set of building blocks, a different **basis**, chosen because the problem becomes simpler in it.

In [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames) you converted between perpendicular unit axes, where every conversion was a dot product and every inverse a transpose. This lesson drops the perpendicular requirement. It covers finding coordinates in any basis, converting between two bases, rewriting a linear map in a new basis, and using a well-chosen basis to build matrices that would be awkward to write down directly.

Prerequisites: [independence, basis and dimension](#/notebook-lab?lesson=math-independence-basis-dimension) and [inverse matrices](#/notebook-lab?lesson=math-inverse-matrices). Run the demos in order: the first one imports the libraries the rest use.

## 1. Coordinates in a basis are a system to solve

A basis b₁, …, bₙ lets you write every vector x in exactly one way as x = c₁b₁ + ⋯ + cₙbₙ. The numbers c are x's **coordinates in that basis**. Put the basis vectors as the columns of a matrix B and this reads x = B c. Going from coordinates to the vector is a matrix multiplication. Going back, from a vector to its coordinates, means solving B c = x.

A hexagonal grid is a good example. Its two basis vectors are b₁ = (1, 0) and b₂ = (½, √3⁄2), at 60° to each other, both of length 1. Every cell centre is a whole-number combination of them. To find which cell a mouse click lands in, convert the click's screen position to basis coordinates, which will be fractions, then look at nearby whole-number points.

::: math
\[ \mathbf x = B\,\mathbf c = c_1\mathbf b_1 + \cdots + c_n\mathbf b_n, \qquad \mathbf c = B^{-1}\mathbf x \;\text{(computed by solving } B\mathbf c = \mathbf x\text{)} \]
- $B$: the matrix whose columns are the basis vectors. It is invertible because the basis vectors are independent.
In code: convert hex coordinates to screen positions and back, find the nearest cell centre to a click, and draw the grid.
:::

Predict before running: the cell with hex coordinates (2, 2). What is its screen position?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from math import comb

Bhex = np.array([[1.0, 0.5], [0.0, math.sqrt(3) / 2]])
print("hex (2, 2) on screen:", Bhex @ [2, 2])
click = np.array([2.3, 1.5])
c = np.linalg.solve(Bhex, click)
print("click", click, "in hex coordinates:", c.round(4))
cands = [np.floor(c) + d for d in [(0, 0), (1, 0), (0, 1), (1, 1)]]
best = min(cands, key=lambda k: np.linalg.norm(Bhex @ k - click))
print("nearest cell:", best, "at", (Bhex @ best).round(4))
pts = np.array([Bhex @ [i, j] for i in range(-2, 5) for j in range(0, 4)])
fig, ax = plt.subplots(figsize=(5, 3.5))
ax.plot(pts[:, 0], pts[:, 1], "o", color="gray")
ax.annotate("", Bhex[:, 0], (0, 0), arrowprops=dict(arrowstyle="->", lw=2))
ax.annotate("", Bhex[:, 1], (0, 0), arrowprops=dict(arrowstyle="->", lw=2))
ax.plot(*click, "r*", markersize=12); ax.plot(*(Bhex @ best), "ro", fillstyle="none", markersize=14)
ax.set_aspect("equal"); ax.set_xlim(-0.5, 5); ax.set_ylim(-0.3, 3)
plt.show()
```

```output
hex (2, 2) on screen: [3.         1.73205081]
click [2.3 1.5] in hex coordinates: [1.434  1.7321]
nearest cell: [1. 2.] at [2.     1.7321]
```

The cell (2, 2) sits at (3, 1.732) on screen: two steps along b₁ and two along the slanted b₂. The click at (2.3, 1.5) has hex coordinates about (1.434, 1.732), fractions as expected. Of the four whole-number points around it, (1, 2) is nearest, at screen position (2, 1.732), and the plot circles it. Real hex-grid code uses a third, redundant coordinate to round more cleverly, but it starts with exactly this conversion.

## 2. Dot products no longer give coordinates

With perpendicular unit axes, the coordinate along each axis was simply x · bᵢ. That shortcut is tempting and wrong for a slanted basis. Since x = c₁b₁ + c₂b₂, the dot product x · b₁ is c₁(b₁ · b₁) + c₂(b₂ · b₁), which mixes in c₂ whenever b₂ is not perpendicular to b₁. The dot products are the coordinates only when all the cross terms bᵢ · bⱼ are zero and all the lengths are 1, which is exactly the orthonormal case.

There is a way to keep the dot-product picture: the rows of B⁻¹ form a **dual basis** d₁, …, dₙ with dᵢ · bⱼ = 1 when i = j and 0 otherwise. Each dual vector is perpendicular to all the other basis vectors, so dotting with it picks out one coordinate cleanly. Crystallography calls it the **reciprocal lattice**, and it is what X-ray diffraction measures.

::: math
\[ \mathbf x\cdot\mathbf b_1 = c_1(\mathbf b_1\cdot\mathbf b_1) + c_2(\mathbf b_2\cdot\mathbf b_1), \qquad c_i = \mathbf d_i\cdot\mathbf x, \quad \mathbf d_i = \text{row } i \text{ of } B^{-1}, \quad \mathbf d_i\cdot\mathbf b_j = \delta_{ij} \]
- $\delta_{ij}$: 1 when i = j, otherwise 0.
In code: compare the dot products of a vector with the hex basis to its true coordinates, then compute the dual basis and check that it gives the right coordinates.
:::

Predict before running: x = b₁ + b₂. Its true coordinates are (1, 1). What is x · b₁?

```python type
x = Bhex @ [1, 1]
print("true coordinates:", np.linalg.solve(Bhex, x).round(4))
print("dot products with b1, b2:", (Bhex.T @ x).round(4), " (wrong: the basis is slanted)")
D = np.linalg.inv(Bhex)
print("dual basis d1 =", D[0].round(4), " d2 =", D[1].round(4))
print("d_i . b_j:\n", (D @ Bhex).round(10))
print("coordinates from the dual basis:", (D @ x).round(4))
```

```output
true coordinates: [1. 1.]
dot products with b1, b2: [1.5 1.5]  (wrong: the basis is slanted)
dual basis d1 = [ 1.     -0.5774]  d2 = [0.     1.1547]
d_i . b_j:
 [[1. 0.]
 [0. 1.]]
coordinates from the dual basis: [1. 1.]
```

The dot products give 1.5 for both axes, not 1: x · b₁ = 1 + b₂ · b₁ = 1 + 0.5. The dual basis vectors are d₁ = (1, −0.577), perpendicular to b₂, and d₂ = (0, 1.155), perpendicular to b₁. Dotting with them recovers the true coordinates (1, 1), and the table of dᵢ · bⱼ is the identity.

::: challenge Coordinates in a basis [easy]
Write `coords(basis, x)` where `basis` is a list of n basis vectors (each a list of n numbers) and x a vector. Return x's coordinates in that basis as a NumPy array, by solving a linear system. Raise `ValueError` if the vectors are not a basis (if the matrix they form has rank below n).
```python starter
def coords(basis, x):
    B = np.array(basis, dtype=float)
    return B @ np.asarray(x, dtype=float)
```
```python solution
def coords(basis, x):
    B = np.array(basis, dtype=float).T
    if np.linalg.matrix_rank(B) < B.shape[0]:
        raise ValueError("not a basis")
    return np.linalg.solve(B, np.asarray(x, dtype=float))
```
```python test
assert np.allclose(coords([[1, 0], [0, 1]], [3, 4]), [3, 4]), "In the standard basis the coordinates are the entries."
assert np.allclose(coords([[1, 1], [1, -1]], [3, 1]), [2, 1]), "(3, 1) = 2(1, 1) + 1(1, -1). The basis vectors are the columns of B, and you solve B c = x."
assert np.allclose(coords([[1, 0], [0.5, math.sqrt(3) / 2]], [3, math.sqrt(3)]), [2, 2]), "The hex cell (2, 2)."
assert np.allclose(coords([[1, 0, 0], [1, 1, 0], [1, 1, 1]], [3, 2, 1]), [1, 1, 1]), "A 3D basis."
try:
    coords([[1, 2], [2, 4]], [1, 1])
except ValueError:
    pass
else:
    assert False, "Parallel vectors are not a basis."
"SUCCESS: You found coordinates in a slanted basis by solving."
```
Hint: The list holds the basis vectors as rows, but B needs them as columns: transpose. Then solve B c = x instead of multiplying.
:::

## 3. Converting between two bases, including polynomials

To go from coordinates in basis B to coordinates in basis C, go through the standard coordinates: x = B c_B, then c_C = C⁻¹x. The combined matrix C⁻¹B is the **change-of-basis matrix** from B to C. Its columns have a direct meaning: column j is the C-coordinates of the B-basis vector bⱼ.

Bases are not only for arrows. The polynomials of degree at most 3 form a 4-dimensional space, with the usual basis 1, x, x², x³: the polynomial 2 − x + 3x³ has coordinates (2, −1, 0, 3). Another basis is 1, (x − 1), (x − 1)², (x − 1)³, centred at x = 1. A polynomial's coordinates in that basis are its **Taylor coefficients** at 1, the values p(1), p′(1), p″(1)/2 and p‴(1)/6, which describe its behaviour near x = 1 directly. The change-of-basis matrix comes from the binomial theorem: xᵏ = ((x − 1) + 1)ᵏ.

::: math
\[ \mathbf c_C = C^{-1}B\,\mathbf c_B, \qquad x^k = \big((x-a)+a\big)^k = \sum_{i=0}^{k}\binom{k}{i}a^{k-i}(x-a)^i \]
- Column k of the change matrix from monomials to powers of (x − a) holds the binomial coefficients times powers of a.
In code: build the 4 × 4 change matrix for a = 1, convert 2 − x + 3x³, and check the result against the derivatives at 1 and against evaluating both forms.
:::

Predict before running: the coordinate on the constant basis function 1 in the new basis. Which value of p is it?

```python type
a = 1.0
S = np.array([[comb(k, i) * a ** (k - i) if i <= k else 0 for k in range(4)] for i in range(4)])
print("change matrix (columns: 1, x, x^2, x^3 written in powers of (x - 1)):\n", S)
p_mono = np.array([2.0, -1.0, 0.0, 3.0])
p_shift = S @ p_mono
print("2 - x + 3x^3 in powers of (x - 1):", p_shift)
P = np.polynomial.Polynomial(p_mono)
print("p(1), p'(1), p''(1)/2, p'''(1)/6 =", [float(v) for v in (P(1), P.deriv(1)(1), P.deriv(2)(1) / 2, P.deriv(3)(1) / 6)])
t = 1.7
print(f"value at {t}: monomial form {P(t):.4f}, shifted form {sum(c * (t - a) ** i for i, c in enumerate(p_shift)):.4f}")
```

```output
change matrix (columns: 1, x, x^2, x^3 written in powers of (x - 1)):
 [[1. 1. 1. 1.]
 [0. 1. 2. 3.]
 [0. 0. 1. 3.]
 [0. 0. 0. 1.]]
2 - x + 3x^3 in powers of (x - 1): [4. 8. 9. 3.]
p(1), p'(1), p''(1)/2, p'''(1)/6 = [4.0, 8.0, 9.0, 3.0]
value at 1.7: monomial form 15.0390, shifted form 15.0390
```

The change matrix is upper triangular, holding Pascal's triangle in its columns. Converting 2 − x + 3x³ gives coordinates (4, 8, 9, 3): the polynomial equals 4 + 8(x − 1) + 9(x − 1)² + 3(x − 1)³. The first coordinate is p(1) = 4 and the rest match the scaled derivatives. Both forms give 15.039 at x = 1.7, because they are the same polynomial in different coordinates.

## 4. A linear map in a new basis

A linear map has a matrix only once you choose a basis. If A is its matrix in the standard basis, then in basis B the recipe is: convert the B-coordinates to a standard vector (multiply by B), apply A, convert back (multiply by B⁻¹). The map's matrix in the new basis is B⁻¹AB. Two matrices related this way are called **similar**: they describe the same map, so they share everything that does not depend on coordinates, including the determinant (the volume factor) and the **trace**, the sum of the diagonal.

The point of changing basis is that a well-chosen basis can make a map simple. The matrix A = [[2, 1], [1, 2]] looks like a mixture of stretch and shear. In the basis (1, 1), (1, −1) it becomes diagonal: it stretches the (1, 1) direction by 3 and leaves the (1, −1) direction unchanged. Finding such a basis in general is the subject of [eigenvalues](#/notebook-lab?lesson=math-eigenvalues).

::: math
\[ A_B = B^{-1}AB, \qquad \det A_B = \det A, \qquad \operatorname{tr} A_B = \operatorname{tr} A \]
- $A_B$: the same map's matrix in basis B. $\operatorname{tr}$: the sum of the diagonal entries.
In code: rewrite A in the basis (1, 1), (1, −1), check the determinant and trace, and draw what A does to a grid of points in both coordinate systems.
:::

Predict before running: what does A do to the vector (1, −1)?

```python type
A = np.array([[2.0, 1.0], [1.0, 2.0]])
Bg = np.array([[1.0, 1.0], [1.0, -1.0]])
AB = np.linalg.solve(Bg, A @ Bg)
print("A in the new basis:\n", AB.round(10))
print("A (1, -1) =", A @ [1, -1], "  A (1, 1) =", A @ [1, 1])
print(f"det: {np.linalg.det(A):.4f} vs {np.linalg.det(AB):.4f};  trace: {np.trace(A):.4f} vs {np.trace(AB):.4f}")
g = np.array([[i, j] for i in np.linspace(-1, 1, 9) for j in np.linspace(-1, 1, 9)])
fig, axes = plt.subplots(1, 2, figsize=(9, 4))
for ax, M, title in [(axes[0], A, "standard basis: A"), (axes[1], AB, "new basis: B^-1 A B")]:
    ax.plot(g[:, 0], g[:, 1], ".", color="gray")
    img = g @ M.T
    ax.plot(img[:, 0], img[:, 1], ".", color="tab:blue")
    ax.set_title(title); ax.set_aspect("equal")
plt.show()
```

```output
A in the new basis:
 [[3. 0.]
 [0. 1.]]
A (1, -1) = [ 1. -1.]   A (1, 1) = [3. 3.]
det: 3.0000 vs 3.0000;  trace: 4.0000 vs 4.0000
```

In the new basis the matrix is diag(3, 1). A sends (1, 1) to (3, 3) and (1, −1) to itself, so the description "stretch one diagonal by 3" is exact. Both matrices have determinant 3 and trace 4. In the left plot the square of points turns into a slanted shape; in the right plot, the same map in the new coordinates, it is simply stretched along one axis.

::: challenge Reflection across any line [medium]
Write `reflect_matrix(d)` that returns the 2 × 2 matrix reflecting points across the line through the origin with direction d = (d₁, d₂). Build it by change of basis: in the basis (d, n), where n = (−d₂, d₁) is perpendicular to d, the reflection is diag(1, −1). Convert back with B D B⁻¹. Do not use angles or trigonometry.
```python starter
def reflect_matrix(d):
    d = np.asarray(d, dtype=float)
    n = np.array([-d[1], d[0]])
    B = np.column_stack([d, n])
    return np.linalg.inv(B) @ np.diag([1.0, -1.0]) @ B
```
```python solution
def reflect_matrix(d):
    d = np.asarray(d, dtype=float)
    n = np.array([-d[1], d[0]])
    B = np.column_stack([d, n])
    return B @ np.diag([1.0, -1.0]) @ np.linalg.inv(B)
```
```python test
assert "sin" not in _source and "cos" not in _source and "atan" not in _source, "Use the change of basis, not angles."
assert np.allclose(reflect_matrix([1, 0]), [[1, 0], [0, -1]]), "Across the x-axis, y changes sign."
assert np.allclose(reflect_matrix([1, 1]), [[0, 1], [1, 0]]), "Across y = x, the coordinates swap."
_R = reflect_matrix([1, 2])
assert np.allclose(_R @ [1, 2], [1, 2]) and np.allclose(_R @ [-2, 1], [2, -1]), "Points on the line stay put; the perpendicular flips."
assert np.allclose(_R @ _R, np.eye(2)), "Reflecting twice gives back the original."
assert np.allclose(reflect_matrix([3, 6]), _R), "The length of d does not matter."
"SUCCESS: You built a reflection by choosing the basis where it is simple."
```
Hint: B⁻¹ converts standard coordinates into (d, n) coordinates, D reflects there, and B converts back. Read B D B⁻¹ right to left: the starter applies them in the wrong order.
:::

## 5. Why a good basis pays off: repeated maps

Once a map is diagonal in some basis, repeating it is easy: applying diag(3, 1) ten times gives diag(3¹⁰, 1). So A¹⁰ = B diag(3¹⁰, 1) B⁻¹, with no repeated matrix products. More importantly, the formula explains the long-run behaviour. Any starting vector has some component along (1, 1), and that component grows by 3 each step while the (1, −1) part stays the same, so after many steps every vector points almost exactly along (1, 1).

This is the idea behind Google's original PageRank, population models and Markov chains: the long-run behaviour of a repeated map is governed by the basis direction with the largest stretch. [Diagonalisation](#/notebook-lab?lesson=math-diagonalisation) develops it properly; here the basis was handed to you.

::: math
\[ A = B D B^{-1} \;\Rightarrow\; A^k = B D^k B^{-1}, \qquad D^k = \operatorname{diag}(\lambda_1^k, \dots, \lambda_n^k) \]
- $D$: the diagonal matrix of the map in the good basis; $\lambda_i$: its diagonal entries (here 3 and 1).
In code: compute A¹⁰ both ways, then apply A repeatedly to (1, 0) and watch its direction approach (1, 1).
:::

Predict before running: after 10 steps from (1, 0), how close is the angle of the vector to 45°?

```python type
A10_direct = np.linalg.matrix_power(A, 10)
A10_basis = Bg @ np.diag([3.0 ** 10, 1.0]) @ np.linalg.inv(Bg)
print("A^10 directly:\n", A10_direct, "\nvia the basis:\n", A10_basis.round(6))
v = np.array([1.0, 0.0])
for k in range(1, 11):
    v = A @ v
    if k in (1, 2, 3, 5, 10):
        print(f"step {k:2d}: v = {v}, angle {math.degrees(math.atan2(v[1], v[0])):.6f} degrees")
```

```output
A^10 directly:
 [[29525. 29524.]
 [29524. 29525.]]
via the basis:
 [[29525. 29524.]
 [29524. 29525.]]
step  1: v = [2. 1.], angle 26.565051 degrees
step  2: v = [5. 4.], angle 38.659808 degrees
step  3: v = [14. 13.], angle 42.878904 degrees
step  5: v = [122. 121.], angle 44.764216 degrees
step 10: v = [29525. 29524.], angle 44.999030 degrees
```

Both routes give A¹⁰ = [[29525, 29524], [29524, 29525]]: (3¹⁰ ± 1)/2 in each entry. Starting from (1, 0), which is half (1, 1) plus half (1, −1), the vector's angle climbs 26.6°, 38.7°, 42.9°, then 44.76° at step 5 and 44.999° at step 10. The (1, 1) half has grown 59,049 times while the (1, −1) half has not grown at all.

::: challenge Taylor coefficients by change of basis [hard]
Write `shift_basis(coeffs, a)` that takes the coefficients [c₀, c₁, …, cₙ] of a polynomial in the basis 1, x, …, xⁿ and returns its coefficients in the basis 1, (x − a), …, (x − a)ⁿ as a NumPy array. Build the (n + 1) × (n + 1) change-of-basis matrix from binomial coefficients, as in section 3, and multiply. Do not use NumPy's polynomial classes.
```python starter
def shift_basis(coeffs, a):
    n = len(coeffs)
    S = np.array([[comb(k, i) for k in range(n)] for i in range(n)], dtype=float)
    return S @ np.asarray(coeffs, dtype=float)
```
```python solution
def shift_basis(coeffs, a):
    n = len(coeffs)
    S = np.zeros((n, n))
    for k in range(n):
        for i in range(k + 1):
            S[i, k] = comb(k, i) * a ** (k - i)
    return S @ np.asarray(coeffs, dtype=float)
```
```python test
assert "Polynomial" not in _source and "polyval" not in _source, "Build the change-of-basis matrix yourself."
assert np.allclose(shift_basis([2, -1, 0, 3], 1), [4, 8, 9, 3]), "The example from section 3. Include the powers of a, and only terms with i <= k."
assert np.allclose(shift_basis([0, 0, 1], 2), [4, 4, 1]), "x^2 = 4 + 4(x - 2) + (x - 2)^2."
assert np.allclose(shift_basis([5, 3], 0), [5, 3]), "Shifting by 0 changes nothing."
_c = shift_basis([1, 2, 3, 4, 5], -1.5)
_t = 0.3
assert math.isclose(sum(c * _t ** k for k, c in enumerate([1, 2, 3, 4, 5])), sum(c * (_t + 1.5) ** k for k, c in enumerate(_c))), "Both forms must give the same values everywhere."
"SUCCESS: You re-expanded a polynomial around a new point with a change-of-basis matrix."
```
Hint: Column k holds xᵏ written in powers of (x − a): the entry in row i is C(k, i)·a^(k − i) for i ≤ k, and 0 below the diagonal. The starter is missing the powers of a and the zeros.
:::

## Reference: change of basis

- Coordinates: x = B c and c = B⁻¹x, found by solving B c = x.
- Dot products give coordinates only in an orthonormal basis; otherwise use the dual basis, the rows of B⁻¹.
- From basis B to basis C: c_C = C⁻¹B c_B; column j holds the C-coordinates of bⱼ.
- A map's matrix in basis B: B⁻¹AB. Similar matrices share determinant and trace.
- Build a matrix from a simple description: A = B D B⁻¹ (reflections, projections, stretches along chosen directions).
- A = B D B⁻¹ gives Aᵏ = B Dᵏ B⁻¹, and the largest stretch dominates in the long run.

As a transfer task, build the matrix that projects onto the line through (2, 1), using the basis ((2, 1), (−1, 2)) and D = diag(1, 0), and check that applying it twice changes nothing. The next lesson finds the good basis for a given matrix: eigenvalues and the characteristic polynomial.
