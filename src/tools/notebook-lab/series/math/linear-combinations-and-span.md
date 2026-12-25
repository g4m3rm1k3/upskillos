# Linear combinations and span

A garden centre sells two fertilisers. One bag gives 10 units of nitrogen, 5 of phosphorus and 5 of potassium; the other gives 2, 8 and 6. A lawn needs 34, 32 and 26. How many bags of each? Can any mix of the two give, say, 20 of each? A paint shop mixes three base colours to match a sample. A robot reaches a point by combining moves along its joints. Each question asks whether a target can be built by scaling some given vectors and adding them, and if so, how.

Scaling vectors and adding them is called taking a **linear combination**, and the set of everything you can build that way is the **span**. These two ideas are the start of linear algebra proper. This lesson shows how to find the amounts, how to tell when a target is out of reach, why a matrix times a vector is a linear combination of its columns, and what changes when amounts are not allowed to be negative.

Prerequisites: [vectors](#/notebook-lab?lesson=math-vectors), [two equations, two unknowns](#/notebook-lab?lesson=math-two-equations-two-unknowns) and [matrices as systems](#/notebook-lab?lesson=math-matrices-as-systems). Run the demos in order: the first one imports the libraries the rest use.

## 1. Scaling and adding

Given vectors v₁, v₂, …, v_k and numbers c₁, c₂, …, c_k, the vector c₁v₁ + c₂v₂ + … + c_kv_k is a **linear combination** of them, with **coefficients** c₁, …, c_k. "Linear" because each vector appears only scaled by a number and added, never multiplied by another vector or squared. For the fertilisers, buying a bags of the first and b of the second delivers a·(10, 5, 5) + b·(2, 8, 6) units of nutrients.

Going forward is easy: choose a and b, compute. With a = 3 and b = 2 you get (30 + 4, 15 + 16, 15 + 12) = (34, 31, 27). Close to the lawn's need of (34, 32, 26), but not equal. The interesting question goes the other way: given the target, find the coefficients, or show that none exist.

::: math
\[ c_1\mathbf{v}_1 + c_2\mathbf{v}_2 + \dots + c_k\mathbf{v}_k = \sum_{j=1}^{k} c_j\,\mathbf{v}_j \]
- $\mathbf{v}_j$: the given vectors, all with the same number of components; $c_j$: ordinary numbers, the coefficients.
In code: compute a few combinations of the two fertiliser vectors and compare each with the lawn's need.
:::

Predict before running: is there a whole number of bags of each that gives exactly (34, 32, 26)? Try a = 3, b = 2 and a = 3, b = 2.5.

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

v1 = np.array([10.0, 5.0, 5.0])
v2 = np.array([2.0, 8.0, 6.0])
need = np.array([34.0, 32.0, 26.0])
for a, b in [(3, 2), (3, 2.5), (2.8, 2.6)]:
    mix = a * v1 + b * v2
    print(f"a = {a}, b = {b}: delivers {mix}, short by {need - mix}")
```

```output
a = 3, b = 2: delivers [34. 31. 27.], short by [ 0.  1. -1.]
a = 3, b = 2.5: delivers [35. 35. 30.], short by [-1. -3. -4.]
a = 2.8, b = 2.6: delivers [33.2 34.8 29.6], short by [ 0.8 -2.8 -3.6]
```

Three bags and two bags deliver (34, 31, 27): one unit short on phosphorus and one over on potassium. Adding half a bag of the second overshoots nitrogen. Trying numbers by hand is slow and may never land exactly. Section 3 shows how to decide properly, and the answer is that no mix of these two fertilisers hits (34, 32, 26) exactly.

## 2. Span: everything you can reach

The **span** of a set of vectors is the set of all their linear combinations, using every possible choice of coefficients, including negative and fractional ones. In the plane, take u = (2, 1) and w = (1, 2). Every point is a combination of them: the combinations form a slanted grid that covers the whole plane. Take instead u = (2, 1) and w = (4, 2), which point the same way. Every combination of them is a multiple of (2, 1), so their span is only a line through the origin.

So the span depends on whether the vectors add new directions, not on how many vectors there are. A single nonzero vector spans a line. Two vectors that are not parallel span a plane. In three dimensions, three vectors that do not all lie in one plane span all of space; three that do lie in one plane span only that plane. Every span passes through the origin, because choosing every coefficient 0 gives the zero vector.

::: math
\[ \operatorname{span}(\mathbf{v}_1, \dots, \mathbf{v}_k) = \{\, c_1\mathbf{v}_1 + \dots + c_k\mathbf{v}_k \;:\; c_1, \dots, c_k \text{ any real numbers} \,\} \]
- The braces mean "the set of all", and the colon means "such that".
- A span always contains the zero vector and is closed under adding and scaling.
In code: draw combinations of two independent vectors and of two parallel vectors, for coefficients from −2 to 2.
:::

Predict before running: for u = (2, 1), w = (4, 2), can any combination reach the point (0, 3)?

```python type
fig, axes = plt.subplots(1, 2, figsize=(9, 4))
cs = np.linspace(-2, 2, 9)
for ax, (u, w, title) in zip(axes, [(np.array([2, 1]), np.array([1, 2]), "u = (2, 1), w = (1, 2): the whole plane"),
                                    (np.array([2, 1]), np.array([4, 2]), "u = (2, 1), w = (4, 2): one line")]):
    pts = np.array([a * u + b * w for a in cs for b in cs])
    ax.scatter(pts[:, 0], pts[:, 1], s=8)
    ax.quiver([0, 0], [0, 0], [u[0], w[0]], [u[1], w[1]], angles="xy", scale_units="xy", scale=1, color=["C1", "C2"])
    ax.plot(0, 3, "r*", markersize=10)
    ax.set(title=title, xlim=(-13, 13), ylim=(-13, 13))
    ax.set_aspect("equal")
    ax.title.set_fontsize(9)
fig.tight_layout()
plt.show()
print("solve a u + b w = (0, 3) for u=(2,1), w=(1,2):", np.linalg.solve(np.array([[2, 1], [1, 2]]).T, [0, 3]))
```

```output
solve a u + b w = (0, 3) for u=(2,1), w=(1,2): [-1.  2.]
```

The left panel's combinations fill a slanted grid that would cover the whole plane with more coefficients, and (0, 3) is reachable: a = −1, b = 2 gives (−2 + 2, −1 + 4) = (0, 3). The right panel's combinations all fall on one line through the origin, and the red star at (0, 3) is not on it. No amount of either vector, positive or negative, gets there. The solve call stacks u and w as columns and finds the coefficients; section 4 explains why that works.

## 3. Is the target in the span?

To find coefficients, write the combination as equations, one per component. For the fertilisers: 10a + 2b = 34, 5a + 8b = 32, 5a + 6b = 26. That is three equations in two unknowns. Two of them already fix a and b; the third then either agrees or it does not. If it agrees, the target is in the span. If not, no exact mix exists, and the best you can do is the closest combination, a question for [least squares](#/notebook-lab?lesson=math-least-squares) later in the series.

NumPy's `np.linalg.lstsq` finds the coefficients that come closest, and also works when there are more equations than unknowns. If the leftover difference, the **residual**, is zero (up to rounding), the target is in the span. Another test uses the **rank**, the number of independent directions among a set of vectors, which `np.linalg.matrix_rank` computes. Adding the target to the vectors raises the rank exactly when the target points in a new direction, outside the span.

::: math
\[ \mathbf{b} \in \operatorname{span}(\mathbf{v}_1, \dots, \mathbf{v}_k) \iff \operatorname{rank}[\mathbf{v}_1 \cdots \mathbf{v}_k] = \operatorname{rank}[\mathbf{v}_1 \cdots \mathbf{v}_k \;\, \mathbf{b}] \]
- $[\mathbf{v}_1 \cdots \mathbf{v}_k]$: the matrix with the vectors as columns. Rank: the number of independent directions.
- The symbol ∈ means "is a member of"; ⟺ means "exactly when".
In code: test three nutrient targets against the two fertilisers with both the residual and the rank.
:::

Predict before running: the target (14, 21, 17) is 1 bag of the first plus 2 of the second. Which of the three targets are in the span?

```python type
V = np.column_stack([v1, v2])
for target in [np.array([34.0, 32.0, 26.0]), np.array([14.0, 21.0, 17.0]), np.array([20.0, 20.0, 20.0])]:
    coeffs, *_ = np.linalg.lstsq(V, target, rcond=None)
    residual = np.linalg.norm(V @ coeffs - target)
    r1 = np.linalg.matrix_rank(V)
    r2 = np.linalg.matrix_rank(np.column_stack([V, target]))
    verdict = "in the span" if r1 == r2 else "outside the span"
    print(f"target {target}: best coefficients {coeffs.round(4)}, residual {residual:.4f}, ranks {r1} vs {r2} -> {verdict}")
```

```output
target [34. 32. 26.]: best coefficients [2.976 2.04 ], residual 1.3856, ranks 2 vs 3 -> outside the span
target [14. 21. 17.]: best coefficients [1. 2.], residual 0.0000, ranks 2 vs 2 -> in the span
target [20. 20. 20.]: best coefficients [1.7067 1.6   ], residual 2.3094, ranks 2 vs 3 -> outside the span
```

Only (14, 21, 17) is in the span, with coefficients 1 and 2 and zero residual. For the lawn's (34, 32, 26) the best mix leaves a residual of about 1.39: the third equation disagrees with the first two. For (20, 20, 20) the residual is larger still. In each case the rank test agrees with the residual: the rank goes up from 2 to 3 exactly when the target lies outside the plane the two fertilisers span.

::: challenge In the span? [medium]
Write `in_span(target, vectors, tol=1e-9)` returning `True` if `target` is a linear combination of the given `vectors` (a list of equal-length lists or arrays), and `False` otherwise. Use the least-squares residual: find the best coefficients with `np.linalg.lstsq` and compare the residual's length with `tol` times (1 + the target's length). An empty list of vectors spans only the zero vector.
```python starter
def in_span(target, vectors, tol=1e-9):
    return len(vectors) >= len(target)
```
```python solution
def in_span(target, vectors, tol=1e-9):
    b = np.asarray(target, dtype=float)
    if len(vectors) == 0:
        return bool(np.linalg.norm(b) <= tol)
    V = np.column_stack([np.asarray(v, dtype=float) for v in vectors])
    c, *_ = np.linalg.lstsq(V, b, rcond=None)
    return bool(np.linalg.norm(V @ c - b) <= tol * (1 + np.linalg.norm(b)))
```
```python test
assert in_span([14, 21, 17], [[10, 5, 5], [2, 8, 6]]), "(14, 21, 17) = 1 * (10, 5, 5) + 2 * (2, 8, 6)."
assert not in_span([34, 32, 26], [[10, 5, 5], [2, 8, 6]]), "No mix of the two fertilisers gives (34, 32, 26) exactly."
assert in_span([0, 3], [[2, 1], [1, 2]]), "Two non-parallel vectors in the plane span every point."
assert not in_span([0, 3], [[2, 1], [4, 2]]), "Two parallel vectors span only a line, and (0, 3) is not on it."
assert in_span([5, 7, 9], [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]]), "More vectors than components is fine."
assert in_span([0, 0, 0], []) and not in_span([1, 0, 0], []), "An empty set spans only the zero vector."
"SUCCESS: You decided whether a target can be built from given vectors."
```
Hint: Stack the vectors as columns with `np.column_stack`, get the best coefficients `c` from `np.linalg.lstsq(V, b, rcond=None)`, and check whether `V @ c` is within the tolerance of `b`. Handle the empty list first.
:::

## 4. A matrix times a vector is a combination of its columns

Put the vectors side by side as the columns of a matrix A = [v₁ v₂ … v_k], and the coefficients in a column x = (c₁, …, c_k). Then the product A x is exactly c₁v₁ + c₂v₂ + … + c_kv_k. Check it from the row-by-row rule you learned for matrix multiplication: entry i of A x is the sum over j of A_ij c_j, and A_ij is component i of v_j. So A x adds up c_j times component i of each v_j, which is component i of the combination.

This is the **column picture** of a linear system. The equation A x = b asks: which combination of A's columns makes b? The system has a solution exactly when b is in the span of the columns, a set called the **column space** of A. The **row picture** reads the same equations one at a time, each as a line or plane, and looks for where they meet. Both pictures describe the same solutions; the column picture is the one that explains when solutions exist.

::: math
\[ A\mathbf{x} = \begin{pmatrix} | & | & & | \\ \mathbf{v}_1 & \mathbf{v}_2 & \cdots & \mathbf{v}_k \\ | & | & & | \end{pmatrix}\begin{pmatrix} c_1 \\ \vdots \\ c_k \end{pmatrix} = c_1\mathbf{v}_1 + c_2\mathbf{v}_2 + \dots + c_k\mathbf{v}_k \]
- $A\mathbf{x} = \mathbf{b}$ has a solution exactly when b is in the column space of A, the span of its columns.
In code: compute A x with `@` and as an explicit sum of scaled columns, and solve a square system with `np.linalg.solve`.
:::

Predict before running: A has columns (1, 2) and (3, −1). What is A times (2, 1)? Add 2 copies of the first column to 1 copy of the second.

```python type
A = np.array([[1.0, 3.0], [2.0, -1.0]])
x = np.array([2.0, 1.0])
print("A @ x =", A @ x)
print("2 * column 1 + 1 * column 2 =", 2 * A[:, 0] + 1 * A[:, 1])
b = np.array([7.0, 7.0])
c = np.linalg.solve(A, b)
print(f"to make {b}: {c[0]:.4f} of column 1 plus {c[1]:.4f} of column 2 -> {c[0] * A[:, 0] + c[1] * A[:, 1]}")
```

```output
A @ x = [5. 3.]
2 * column 1 + 1 * column 2 = [5. 3.]
to make [7. 7.]: 4.0000 of column 1 plus 1.0000 of column 2 -> [7. 7.]
```

A times (2, 1) is (5, 3), and two copies of (1, 2) plus one of (3, −1) is the same (5, 3). To make (7, 7), `np.linalg.solve` finds 4 of the first column and 1 of the second. The function's name says "solve a system", but what it computes is the recipe for b in terms of A's columns, and it raises an error when the columns do not span the space, because then a recipe may not exist or may not be unique.

::: challenge Combine and decompose [easy]
Write `combine(coeffs, vectors)` returning the linear combination of the given vectors with the given coefficients, as a NumPy array, computed as a matrix times a vector. Then write `recipe(target, v1, v2)` for 2D vectors, returning the pair of coefficients `(a, b)` with a·v1 + b·v2 = target, rounded to 6 decimal places, using `np.linalg.solve`. Raise `ValueError` from `recipe` if v1 and v2 are parallel (the 2 × 2 determinant has absolute value below 1e-12).
```python starter
def combine(coeffs, vectors):
    return np.array(coeffs) @ np.array(vectors).T

def recipe(target, v1, v2):
    a, b = np.linalg.solve(np.array([v1, v2]), np.array(target, dtype=float))
    return round(float(a), 6), round(float(b), 6)
```
```python solution
def combine(coeffs, vectors):
    A = np.column_stack([np.asarray(v, dtype=float) for v in vectors])
    return A @ np.asarray(coeffs, dtype=float)

def recipe(target, v1, v2):
    A = np.column_stack([np.asarray(v1, dtype=float), np.asarray(v2, dtype=float)])
    if abs(np.linalg.det(A)) < 1e-12:
        raise ValueError("the vectors are parallel")
    a, b = np.linalg.solve(A, np.asarray(target, dtype=float))
    return round(float(a), 6) + 0.0, round(float(b), 6) + 0.0
```
```python test
assert np.allclose(combine([3, 2], [[10, 5, 5], [2, 8, 6]]), [34, 31, 27]), "3 bags of the first and 2 of the second deliver (34, 31, 27)."
assert np.allclose(combine([1, -1, 2], [[1, 0], [0, 1], [1, 1]]), [3, 1]), "Coefficients can be negative."
assert recipe([7, 7], [1, 2], [3, -1]) == (4.0, 1.0), "4 * (1, 2) + 1 * (3, -1) = (7, 7). The vectors must be the columns of the matrix, not its rows."
assert recipe([0, 3], [2, 1], [1, 2]) == (-1.0, 2.0), "-1 * (2, 1) + 2 * (1, 2) = (0, 3)."
try:
    recipe([0, 3], [2, 1], [4, 2])
except ValueError:
    pass
else:
    assert False, "Parallel vectors span only a line: raise ValueError."
"SUCCESS: You built combinations as matrix-vector products and solved for the recipe."
```
Hint: Put the vectors in as columns with `np.column_stack`; `np.array([v1, v2])` makes them rows, which solves a different system. Check the determinant before solving.
:::

## 5. When amounts cannot be negative

Real recipes cannot use negative amounts: you cannot add −1 bag of fertiliser. Allowing only coefficients that are zero or positive gives a smaller set than the span, called the **cone** of the vectors: in the plane, two non-parallel vectors give the wedge between them rather than the whole plane. A target can be in the span but outside the cone, in which case the exact recipe exists only with a negative amount, and no real mix achieves it.

So a practical mixing problem has two checks. First, solve for the coefficients as before. Then check their signs. With two vectors in the plane, the cone test is easy: the unique recipe must have both coefficients at least zero. With more vectors than dimensions there are many recipes, and finding one with no negative amounts is a problem for linear programming, a later topic. Here, the square case already shows the idea.

::: math
\[ \operatorname{cone}(\mathbf{v}_1, \dots, \mathbf{v}_k) = \{\, c_1\mathbf{v}_1 + \dots + c_k\mathbf{v}_k \;:\; c_j \ge 0 \,\} \subseteq \operatorname{span}(\mathbf{v}_1, \dots, \mathbf{v}_k) \]
- The symbol ⊆ means "is contained in". In the plane, two non-parallel vectors have a wedge-shaped cone.
In code: two paint bases as 2D colour vectors; test three target colours for a recipe with non-negative amounts and shade the cone.
:::

Predict before running: bases u = (3, 1) and w = (1, 2). The target (1, 3) is in their span. Is it inside the wedge between them?

```python type
u, w = np.array([3.0, 1.0]), np.array([1.0, 2.0])
A = np.column_stack([u, w])
fig, ax = plt.subplots(figsize=(5, 5))
ax.fill([0, 3 * 4, 1 * 4], [0, 1 * 4, 2 * 4], alpha=0.2, label="cone: non-negative mixes")
for target in [np.array([5.0, 5.0]), np.array([1.0, 3.0]), np.array([4.0, 0.5])]:
    a, b = np.linalg.solve(A, target)
    ok = a >= 0 and b >= 0
    print(f"target {target}: {a:+.3f} of u, {b:+.3f} of w -> {'can mix' if ok else 'needs a negative amount'}")
    ax.plot(*target, "o", label=f"{tuple(target)} {'ok' if ok else 'outside'}")
ax.quiver([0, 0], [0, 0], [u[0], w[0]], [u[1], w[1]], angles="xy", scale_units="xy", scale=1)
ax.set(xlim=(-1, 8), ylim=(-1, 8), title="Mixable targets lie in the wedge between the bases")
ax.set_aspect("equal")
ax.legend(loc="upper right", fontsize=8)
fig.tight_layout()
plt.show()
```

```output
target [5. 5.]: +1.000 of u, +2.000 of w -> can mix
target [1. 3.]: -0.200 of u, +1.600 of w -> needs a negative amount
target [4.  0.5]: +1.500 of u, -0.500 of w -> needs a negative amount
```

The target (5, 5) needs 1 of u and 2 of w, both positive, so it can be mixed. (1, 3) needs a negative amount of u, about −0.2: it is in the span but outside the wedge. (4, 0.5) needs a negative amount of w. In the plot the mixable target sits inside the shaded wedge and the other two lie outside, on either side.

::: challenge Mix with real amounts [hard]
Write `mix(target, bases)` where `bases` is a list of n vectors, each with n components (a square system), and `target` has n components. Return the list of amounts (floats rounded to 6 decimal places) that mix exactly to the target, or `None` if the exact recipe needs a negative amount (below −1e-9). Treat amounts between −1e-9 and 0 as 0. Raise `ValueError` if the bases do not span the space (determinant with absolute value below 1e-12).
```python starter
def mix(target, bases):
    A = np.column_stack([np.asarray(b, dtype=float) for b in bases])
    c = np.linalg.solve(A, np.asarray(target, dtype=float))
    return [round(float(x), 6) for x in c]
```
```python solution
def mix(target, bases):
    A = np.column_stack([np.asarray(b, dtype=float) for b in bases])
    if abs(np.linalg.det(A)) < 1e-12:
        raise ValueError("the bases do not span the space")
    c = np.linalg.solve(A, np.asarray(target, dtype=float))
    if np.any(c < -1e-9):
        return None
    return [round(max(float(x), 0.0), 6) for x in c]
```
```python test
assert mix([5, 5], [[3, 1], [1, 2]]) == [1.0, 2.0], "(5, 5) = 1 * (3, 1) + 2 * (1, 2)."
assert mix([1, 3], [[3, 1], [1, 2]]) is None, "(1, 3) needs a negative amount of (3, 1): return None."
assert mix([3, 1], [[3, 1], [1, 2]]) == [1.0, 0.0], "A target on the edge of the cone uses zero of one base, which is allowed."
assert mix([14, 21, 17], [[10, 5, 5], [2, 8, 6], [0, 0, 1]]) == [1.0, 2.0, 0.0], "Three nutrients, three products."
assert mix([1, 1, 1], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) == [1.0, 1.0, 1.0], "The standard directions mix one of each."
try:
    mix([1, 1], [[1, 2], [2, 4]])
except ValueError:
    pass
else:
    assert False, "Parallel bases do not span the plane: raise ValueError."
"SUCCESS: You found real recipes and rejected targets that need negative amounts."
```
Hint: Check the determinant first, then solve. If any amount is below −1e-9, return `None`. Otherwise clamp tiny negatives to 0 with `max(x, 0.0)` and round.
:::

## Reference: combinations and span

- Linear combination: c₁v₁ + … + c_kv_k. Span: all such combinations; it always contains 0.
- Two non-parallel vectors span a plane; parallel vectors add no new direction.
- b is in the span exactly when the least-squares residual is zero, or when adding b to the columns does not raise the rank.
- A x is the combination of A's columns with coefficients x; A x = b is solvable exactly when b is in the column space.
- Cone: combinations with non-negative coefficients; real mixing problems need the target inside it.

As a transfer task, find two fertilisers whose span does contain the lawn's (34, 32, 26), and check with `in_span`. The next lesson asks when a set of vectors has no redundant members, and how many vectors a space needs: independence, basis and dimension.
