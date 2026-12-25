# Null space and column space

A frame of steel bars pinned at the corners carries a load. If the frame is a triangle, it is rigid. If it is a square, it can lean over into a parallelogram without any bar changing length, and it collapses. A structural engineer finds that collapse mode, called a **mechanism**, as a vector the frame's matrix sends to zero. A traffic engineer, meanwhile, needs to know which sets of edge counts are even possible before solving anything: the counts must satisfy a hidden consistency condition. That condition is a vector too.

The [previous lesson](#/notebook-lab?lesson=math-rank-and-solution-sets) used two spaces attached to every matrix: the column space, everything A x can produce, and the null space, everything A sends to zero. This lesson builds bases for both by hand from the reduced row echelon form, adds the two spaces that belong to the transpose, shows how the four fit together at right angles, and applies them to frames and to consistency checks.

Prerequisites: [rank and solution sets](#/notebook-lab?lesson=math-rank-and-solution-sets), [independence, basis and dimension](#/notebook-lab?lesson=math-independence-basis-dimension) and [the dot product](#/notebook-lab?lesson=math-the-dot-product). Run the demos in order: the first one imports the libraries the rest use.

## 1. The column space: what A can produce

The **column space** of A is the set of all outputs A x, which is the span of A's columns. A basis for it comes straight from elimination, with one twist. Row-reduce A and note the pivot columns. The corresponding columns **of the original A** (not of the reduced matrix) form a basis. Why the original? Row operations change the columns themselves, so the reduced matrix's columns span a different space; but row operations never change which combinations of columns give zero, so they preserve which columns are independent of the others.

The dimension of the column space is the rank. For an m × n matrix it is a subspace of m-dimensional space: a line, a plane, or more, through the origin. A system A x = b is solvable exactly when b lies in this space. The non-pivot columns are combinations of the pivot columns, and the reduced matrix shows exactly which: column j of R lists the coefficients that build column j of A from the pivot columns.

::: math
\[ \operatorname{Col}(A) = \{ A\mathbf{x} \} = \operatorname{span}(\text{columns of } A), \qquad \text{basis: the columns of } A \text{ in the pivot positions of } \operatorname{rref}(A) \]
- Row operations change the columns but keep every linear relation among them.
In code: find the pivot columns of a 3 × 4 matrix, take those columns of the original, and read from the RREF how each other column is built from them.
:::

Predict before running: if column 2 of the RREF is (2, 0, 0), how is column 2 of A built from the pivot columns of A?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
import sympy as sp

A = sp.Matrix([[1, 2, 0, 1],
               [2, 4, 1, 4],
               [3, 6, 1, 5]])
R, piv = A.rref()
print("RREF:"); sp.pprint(R)
print("pivot columns:", piv)
basis = [A[:, j] for j in piv]
print("column-space basis (columns of the ORIGINAL A):", [list(c) for c in basis])
for j in range(A.shape[1]):
    if j not in piv:
        coeffs = [R[i, j] for i in range(len(piv))]
        rebuilt = sum((c * b for c, b in zip(coeffs, basis)), sp.zeros(3, 1))
        print(f"column {j} = {coeffs} combination of the pivot columns -> {list(rebuilt)}, actual {list(A[:, j])}")
```

```output
RREF:
⎡1  2  0  1⎤
⎢          ⎥
⎢0  0  1  2⎥
⎢          ⎥
⎣0  0  0  0⎦
pivot columns: (0, 2)
column-space basis (columns of the ORIGINAL A): [[1, 2, 3], [0, 1, 1]]
column 1 = [2, 0] combination of the pivot columns -> [2, 4, 6], actual [2, 4, 6]
column 3 = [1, 2] combination of the pivot columns -> [1, 4, 5], actual [1, 4, 5]
```

The pivots are in columns 0 and 2, so the column space has dimension 2, a plane in 3D, with basis (1, 2, 3) and (0, 1, 1) taken from the original matrix. Column 1 is twice column 0, matching RREF column (2, 0). Column 3 is 1 × column 0 plus 2 × column 2, matching (1, 2). The reduced matrix is a recipe book for the non-pivot columns.

::: challenge Column-space basis [easy]
Write `column_basis(A)` returning a basis for the column space of A (a list of lists of numbers) as a list of column vectors, each a list, taken from the original matrix in the pivot positions of its RREF. Use SymPy's `rref`.
```python starter
def column_basis(A):
    R, piv = sp.Matrix(A).rref()
    return [list(R[:, j]) for j in piv]
```
```python solution
def column_basis(A):
    M = sp.Matrix(A)
    R, piv = M.rref()
    return [list(M[:, j]) for j in piv]
```
```python test
assert column_basis([[1, 2, 0, 1], [2, 4, 1, 4], [3, 6, 1, 5]]) == [[1, 2, 3], [0, 1, 1]], "Take the columns of the original matrix, not of the RREF."
assert column_basis([[2, 1], [1, 3]]) == [[2, 1], [1, 3]], "An invertible matrix: both columns."
assert column_basis([[0, 1], [0, 2]]) == [[1, 2]], "A zero first column is not a pivot column."
assert column_basis([[0, 0], [0, 0]]) == [], "The zero matrix has an empty basis."
"SUCCESS: You found a basis for everything a matrix can produce."
```
Hint: The starter returns columns of the reduced matrix R, which span a different space. Return `M[:, j]` from the original matrix for each pivot column j.
:::

## 2. The null space: what A sends to zero

The **null space** of A is the set of all x with A x = 0. Elimination finds a basis with a simple recipe. In the RREF, every free variable can be chosen freely. For each free variable in turn, set it to 1 and every other free variable to 0, then read off the pivot variables from the RREF (each pivot variable equals minus the free-variable terms in its row). Each choice gives one **special solution**, and the special solutions form a basis of the null space, one per free variable.

They are independent because each has a 1 in its own free position where the others have 0. They span because any null-space vector is determined by its free-variable values, and is therefore the combination of special solutions with exactly those values as coefficients. This is precisely what SymPy's `nullspace()` does. The dimension of the null space is the number of free variables, n − rank, the rank–nullity theorem from the previous lesson.

::: math
\[ \operatorname{Null}(A) = \{ \mathbf{x} : A\mathbf{x} = \mathbf{0} \}, \qquad \mathbf{s}_f:\; x_f = 1,\; x_{f'} = 0 \;(f' \ne f \text{ free}),\; x_p = -R_{\text{row}(p),\,f} \;(p \text{ pivot}) \]
- One special solution $\mathbf{s}_f$ for each free column f; $R_{\text{row}(p),f}$ is the RREF entry in pivot p's row and column f.
In code: build the special solutions of the section 1 matrix by hand from its RREF, compare with SymPy, and check that A sends each to zero.
:::

Predict before running: the section 1 matrix has two free columns, 1 and 3. How many special solutions, and what is the value of x₁ in the first?

```python type
n = A.shape[1]
free = [j for j in range(n) if j not in piv]
special = []
for f in free:
    s = [sp.Integer(0)] * n
    s[f] = sp.Integer(1)
    for row, p in enumerate(piv):
        s[p] = -R[row, f]
    special.append(s)
print("special solutions by hand:", special)
print("SymPy nullspace:          ", [list(v) for v in A.nullspace()])
for s in special:
    print(f"A times {s} = {list(A * sp.Matrix(s))}")
print("rank", len(piv), "+ nullity", len(special), "=", n)
```

```output
special solutions by hand: [[-2, 1, 0, 0], [-1, 0, -2, 1]]
SymPy nullspace:           [[-2, 1, 0, 0], [-1, 0, -2, 1]]
A times [-2, 1, 0, 0] = [0, 0, 0]
A times [-1, 0, -2, 1] = [0, 0, 0]
rank 2 + nullity 2 = 4
```

There are two special solutions, one per free column. The first sets x₁ = 1 and x₃ = 0, which forces x₀ = −2 and x₂ = 0: (−2, 1, 0, 0), the relation "column 1 is twice column 0" written as a vector. The second, (−1, 0, −2, 1), says column 3 equals column 0 plus twice column 2. They match SymPy exactly, and A sends both to zero. The null space records every relation among the columns.

::: challenge Special solutions [medium]
Write `null_basis(A)` returning the special solutions of A (a list of lists of numbers) as a list of lists of SymPy numbers, one per free column in increasing order, built from SymPy's `rref` as in section 2. Do not call `nullspace()`.
```python starter
def null_basis(A):
    M = sp.Matrix(A)
    R, piv = M.rref()
    n = M.shape[1]
    out = []
    for f in range(n):
        if f not in piv:
            s = [0] * n
            s[f] = 1
            out.append(s)
    return out
```
```python solution
def null_basis(A):
    M = sp.Matrix(A)
    R, piv = M.rref()
    n = M.shape[1]
    out = []
    for f in range(n):
        if f in piv:
            continue
        s = [sp.Integer(0)] * n
        s[f] = sp.Integer(1)
        for row, p in enumerate(piv):
            s[p] = -R[row, f]
        out.append(s)
    return out
```
```python test
assert "nullspace" not in _source, "Build the special solutions yourself."
assert null_basis([[1, 2, 0, 1], [2, 4, 1, 4], [3, 6, 1, 5]]) == [[-2, 1, 0, 0], [-1, 0, -2, 1]], "Fill in each pivot variable as minus its RREF entry in the free column."
assert null_basis([[1, 2, 1], [2, 4, 3]]) == [[-2, 1, 0]], "One free variable, one special solution."
assert null_basis([[2, 1], [1, 3]]) == [], "An invertible matrix has only the zero vector in its null space."
assert null_basis([[1, 2, 3]]) == [[-2, 1, 0], [-3, 0, 1]], "One equation in three unknowns: two special solutions."
for _s in null_basis([[1, 1, 0, 2], [0, 0, 1, 3]]):
    assert all(v == 0 for v in sp.Matrix([[1, 1, 0, 2], [0, 0, 1, 3]]) * sp.Matrix(_s)), "Each special solution must be sent to zero."
"SUCCESS: You built a basis for the null space from the reduced row echelon form."
```
Hint: The starter sets the free variable but leaves the pivot variables at 0. For each pivot p in row r, set `s[p] = -R[r, f]`.
:::

## 3. Four subspaces at right angles

The transpose of A has its own column space and null space. Aᵀ's column space is spanned by A's rows: the **row space**. Aᵀ's null space, the vectors y with Aᵀy = 0 (equivalently yᵀA = 0), is called the **left null space**. Together with the column space and the null space, these are the **four fundamental subspaces**, a picture popularised by Gilbert Strang. For an m × n matrix of rank r, the row space and null space live in n-dimensional space with dimensions r and n − r; the column space and left null space live in m-dimensional space with dimensions r and m − r.

They also meet at right angles. If A x = 0, then every row of A dotted with x is zero, so x is perpendicular to every row and to every combination of rows: the null space is **orthogonal** to the row space. In the same way, the left null space is orthogonal to the column space. And the dimensions add up exactly, r + (n − r) = n, so each pair splits its whole space between them. Every input vector is a row-space part plus a null-space part, and A ignores the null-space part entirely.

::: math
\[ \operatorname{Row}(A) \perp \operatorname{Null}(A) \text{ in } \mathbb{R}^n, \qquad \operatorname{Col}(A) \perp \operatorname{Null}(A^{\mathsf T}) \text{ in } \mathbb{R}^m, \qquad r + (n-r) = n, \quad r + (m-r) = m \]
- $\perp$ means every vector of one space is perpendicular to every vector of the other. $\mathbb{R}^n$: the space of n-component vectors.
In code: compute bases of all four subspaces of the section 1 matrix, check their dimensions, and check the two orthogonality claims with dot products.
:::

Predict before running: the section 1 matrix is 3 × 4 with rank 2. What are the dimensions of its four subspaces?

```python type
row_space = [A[i, :] for i in range(len(piv))]
row_basis = [list(R[i, :]) for i in range(len(piv))]
null_b = A.nullspace()
col_b = [A[:, j] for j in piv]
left_null = A.T.nullspace()
print(f"row space dim {len(row_basis)}, null space dim {len(null_b)}  (sum {len(row_basis) + len(null_b)} = n = 4)")
print(f"column space dim {len(col_b)}, left null space dim {len(left_null)}  (sum {len(col_b) + len(left_null)} = m = 3)")
print("row-space basis . null-space basis:", [[sp.Matrix(r).dot(v) for v in null_b] for r in row_basis])
print("column-space basis . left-null basis:", [[c.dot(y) for y in left_null] for c in col_b])
print("left null space:", [list(y) for y in left_null])
```

```output
row space dim 2, null space dim 2  (sum 4 = n = 4)
column space dim 2, left null space dim 1  (sum 3 = m = 3)
row-space basis . null-space basis: [[0, 0], [0, 0]]
column-space basis . left-null basis: [[0], [0]]
left null space: [[-1, -1, 1]]
```

The row space and null space have dimensions 2 and 2, filling the 4-dimensional input space; the column space and left null space have dimensions 2 and 1, filling the 3-dimensional output space. Every dot product between the paired bases is zero. The left null space is spanned by (−1, −1, 1): the third row of A equals the sum of the first two, so −row₀ − row₁ + row₂ = 0. That vector will be the consistency check in section 5.

## 4. Mechanisms: the null space of a frame

A pin-jointed frame is a set of nodes joined by bars. Give every node a small displacement, (u, v) in 2D. A bar from node i to node j stretches by the part of the relative displacement along the bar: e · (d_j − d_i), where e is the bar's unit direction. Stacking one such equation per bar gives a matrix C, called the **compatibility matrix**, with one row per bar and two columns per node. C times the displacement vector lists every bar's stretch.

A displacement with zero stretch in every bar is in the null space of C. Some of those are harmless: every frame can slide sideways, slide up, or rotate as a whole without stretching, three **rigid-body motions** in 2D. Any null-space direction beyond those three is a **mechanism**, a way for the frame to change shape without any bar resisting. A triangle has a null space of dimension exactly 3, so it is rigid. A square has dimension 4: the extra direction is the shear that leans it into a parallelogram. Adding a diagonal bar removes it.

::: math
\[ (C\mathbf{d})_{\text{bar } ij} = \mathbf{e}_{ij}\cdot(\mathbf{d}_j - \mathbf{d}_i), \qquad \#\text{mechanisms} = \dim\operatorname{Null}(C) - 3 \quad (\text{2D}) \]
- $\mathbf{d}_i$: displacement of node i; $\mathbf{e}_{ij}$: unit vector from node i to node j. C has one row per bar and 2 columns per node.
In code: build C for a triangle, a square and a braced square, compute each null-space dimension, and draw the square's mechanism.
:::

Predict before running: a square with one diagonal brace has 4 nodes and 5 bars. How many mechanisms?

```python type
def compatibility(nodes, bars):
    nodes = np.asarray(nodes, dtype=float)
    C = np.zeros((len(bars), 2 * len(nodes)))
    for r, (i, j) in enumerate(bars):
        e = (nodes[j] - nodes[i]) / np.linalg.norm(nodes[j] - nodes[i])
        C[r, 2 * i:2 * i + 2] = -e
        C[r, 2 * j:2 * j + 2] = e
    return C

square = [(0, 0), (1, 0), (1, 1), (0, 1)]
frames = {
    "triangle": ([(0, 0), (1, 0), (0.5, 0.8)], [(0, 1), (1, 2), (2, 0)]),
    "square": (square, [(0, 1), (1, 2), (2, 3), (3, 0)]),
    "braced square": (square, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]),
}
for name, (nodes, bars) in frames.items():
    C = compatibility(nodes, bars)
    nullity = C.shape[1] - np.linalg.matrix_rank(C)
    print(f"{name:14s}: {len(nodes)} nodes, {len(bars)} bars, null space dim {nullity}, mechanisms {nullity - 3}")
C_sq = compatibility(square, frames["square"][1])
lean = np.array([0, 0, 0, 0, 0.25, 0, 0.25, 0])
print("square: bar stretches for the lean (top nodes slide right):", (C_sq @ lean).round(12) + 0.0)
C_br = compatibility(square, frames["braced square"][1])
print("braced: bar stretches for the same lean:", (C_br @ lean).round(4) + 0.0)
moved = np.array(square) + lean.reshape(4, 2)
fig, ax = plt.subplots(figsize=(4.5, 4.5))
for pts, style, label in [(np.array(square), "-o", "square"), (moved, "--o", "mechanism (no bar stretches)")]:
    closed = np.vstack([pts, pts[:1]])
    ax.plot(closed[:, 0], closed[:, 1], style, label=label)
ax.set_aspect("equal")
ax.legend(loc="upper right")
ax.set(title="The square's extra null-space direction: it leans over")
fig.tight_layout()
plt.show()
```

```output
triangle      : 3 nodes, 3 bars, null space dim 3, mechanisms 0
square        : 4 nodes, 4 bars, null space dim 4, mechanisms 1
braced square : 4 nodes, 5 bars, null space dim 3, mechanisms 0
square: bar stretches for the lean (top nodes slide right): [0. 0. 0. 0.]
braced: bar stretches for the same lean: [0.     0.     0.     0.     0.1768]
```

The triangle's null space has dimension 3, only the rigid-body motions: it cannot change shape. The square's has dimension 4, so it has one mechanism. The braced square is back to 3: the diagonal bar removed the mechanism. The lean, sliding both top nodes sideways while the bottom stays put, stretches no bar of the plain square (to first order, for small movements): it is in the null space. The same lean stretches the diagonal brace by about 0.18, so the braced square resists it. The plot shows the square leaning over into a parallelogram.

::: challenge Count the mechanisms [hard]
Write `mechanisms(nodes, bars)` for a 2D pin-jointed frame: `nodes` is a list of (x, y) points and `bars` a list of (i, j) index pairs. Build the compatibility matrix as in section 4, and return the number of mechanisms, the null-space dimension minus 3, never less than 0. Use `np.linalg.matrix_rank`. Raise `ValueError` if a bar joins a node to itself or two nodes at the same position.
```python starter
def mechanisms(nodes, bars):
    return max(0, 2 * len(nodes) - len(bars) - 3)
```
```python solution
def mechanisms(nodes, bars):
    P = np.asarray(nodes, dtype=float)
    C = np.zeros((len(bars), 2 * len(P)))
    for r, (i, j) in enumerate(bars):
        if i == j:
            raise ValueError("a bar must join two different nodes")
        d = P[j] - P[i]
        L = np.linalg.norm(d)
        if L == 0:
            raise ValueError("a bar must have positive length")
        e = d / L
        C[r, 2 * i:2 * i + 2] = -e
        C[r, 2 * j:2 * j + 2] = e
    nullity = 2 * len(P) - np.linalg.matrix_rank(C)
    return max(0, int(nullity) - 3)
```
```python test
_sq = [(0, 0), (1, 0), (1, 1), (0, 1)]
assert mechanisms([(0, 0), (1, 0), (0.5, 0.8)], [(0, 1), (1, 2), (2, 0)]) == 0, "A triangle is rigid."
assert mechanisms(_sq, [(0, 1), (1, 2), (2, 3), (3, 0)]) == 1, "A square can lean over: one mechanism."
assert mechanisms(_sq, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]) == 0, "One diagonal brace makes it rigid."
assert mechanisms(_sq, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3)]) == 0, "Two braces: still rigid, with one redundant bar."
assert mechanisms([(0, 0), (1, 0), (2, 0)], [(0, 1), (1, 2), (0, 2)]) == 1, "Three nodes in a line: counting bars says rigid, but the middle node can move sideways. Use the rank, not the count."
try:
    mechanisms(_sq, [(0, 0)])
except ValueError:
    pass
else:
    assert False, "A bar from a node to itself must raise ValueError."
"SUCCESS: You found the ways a frame can collapse from the null space of its compatibility matrix."
```
Hint: The starter counts bars, which fails when bars are redundant or the geometry is degenerate. Build C row by row (−e in node i's two columns, +e in node j's), then mechanisms = 2·(number of nodes) − rank(C) − 3, at least 0.
:::

## 5. Consistency checks from the left null space

The left null space answers "which right-hand sides are possible?" without solving anything. If y is in the left null space, then yᵀA = 0, so for any x, yᵀ(A x) = 0. Every reachable b therefore satisfies yᵀb = 0. Conversely, since the left null space is the whole orthogonal complement of the column space, b is reachable exactly when it is perpendicular to every left-null vector. Each basis vector of the left null space is one consistency condition.

For the section 1 matrix, the left null vector (−1, −1, 1) says b₂ must equal b₀ + b₁, because the third equation's left side is the sum of the first two. For a network of balance equations, as in the previous lesson's traffic grid, the left null vector is (1, 1, 1, 1): adding every intersection's equation must give zero, so the external traffic in must equal the traffic out. A data-checking program can apply these conditions to measured values and flag readings that violate them before trusting any solution.

::: math
\[ A\mathbf{x} = \mathbf{b} \text{ is solvable} \iff \mathbf{y}^{\mathsf T}\mathbf{b} = 0 \text{ for every } \mathbf{y} \in \operatorname{Null}(A^{\mathsf T}) \]
- Each basis vector of the left null space gives one condition the right-hand side must satisfy.
In code: check three right-hand sides for the section 1 matrix against its left null vector, and confirm with a rank test.
:::

Predict before running: is b = (1, 2, 3) reachable? And b = (1, 2, 4)?

```python type
y = left_null[0]
for b in [sp.Matrix([1, 2, 3]), sp.Matrix([1, 2, 4]), sp.Matrix([5, -1, 4])]:
    check = y.dot(b)
    reachable = A.row_join(b).rank() == A.rank()
    print(f"b = {list(b)}: y . b = {check} -> {'consistent' if check == 0 else 'inconsistent'}; rank test says {'reachable' if reachable else 'unreachable'}")
```

```output
b = [1, 2, 3]: y . b = 0 -> consistent; rank test says reachable
b = [1, 2, 4]: y . b = 1 -> inconsistent; rank test says unreachable
b = [5, -1, 4]: y . b = 0 -> consistent; rank test says reachable
```

(1, 2, 3) satisfies 3 = 1 + 2, so y · b = 0 and the system is solvable. (1, 2, 4) breaks the condition and is unreachable. (5, −1, 4) satisfies it, since 4 = 5 + (−1). The rank test agrees every time, but the left-null check is a single dot product, and it says why a system fails, not just that it does.

## Reference: the four subspaces

- Column space: all A x; basis = the original columns in the pivot positions; dimension r.
- Null space: all x with A x = 0; basis = the special solutions (one per free variable); dimension n − r.
- Row space: spanned by the rows; basis = the nonzero rows of the RREF; dimension r. It is perpendicular to the null space.
- Left null space: all y with Aᵀy = 0; dimension m − r. It is perpendicular to the column space, and each basis vector is a consistency condition on b.
- Frames: the null space of the compatibility matrix holds rigid motions and mechanisms; mechanisms = nullity − 3 in 2D.

As a transfer task, take a rectangular frame of six nodes in two rows of three, with only the outline bars, and predict its number of mechanisms before checking with `mechanisms`; then add braces until it is rigid. The next lesson measures how a matrix scales area and volume, with one number: the determinant.
