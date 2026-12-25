# Rank and solution sets

A city engineer measures the traffic entering and leaving a small grid of one-way streets. Every intersection must balance: cars in equals cars out. That gives one equation per intersection, but there are more street segments than intersections, so the equations cannot pin down every flow. Which flows are forced, and which can the engineer choose? A survey team writes more distance equations than unknowns, and they disagree slightly. Is there any exact answer at all?

Both questions are answered by one number, the **rank** of the matrix, and by the shape of the **solution set**. The [previous lessons](#/notebook-lab?lesson=math-gaussian-elimination) computed solutions; this one predicts, before solving, whether there are none, exactly one, or infinitely many, and describes the infinitely-many case completely: one particular solution plus anything the matrix sends to zero.

Prerequisites: [Gaussian elimination from scratch](#/notebook-lab?lesson=math-gaussian-elimination) and [independence, basis and dimension](#/notebook-lab?lesson=math-independence-basis-dimension). Run the demos in order: the first one imports the libraries the rest use.

## 1. Rank counts the pivots

Row-reduce a matrix and count its pivots. That count is the **rank**. It is the same as the number of independent columns, the dimension of the column space, as in [independence, basis and dimension](#/notebook-lab?lesson=math-independence-basis-dimension). Remarkably, it is also the number of independent rows. Row operations never change which combinations of rows are possible, and each nonzero row of the echelon form has its own pivot, so the rows of an m × n matrix span a space of the same dimension as its columns. Rank is at most the smaller of m and n.

Rank measures how much genuinely different information the equations carry. If one equation is the sum of two others, it adds nothing, and elimination turns it into a row of zeros. So an m × n system with rank r has really only r independent equations, constraining n unknowns. That leaves n − r directions of freedom, a count that section 2 makes precise.

::: math
\[ \operatorname{rank} A = \#\text{pivots} = \dim(\text{column space}) = \dim(\text{row space}) \le \min(m, n) \]
- $m$: rows (equations); $n$: columns (unknowns); # means "the number of".
In code: compute the rank of several matrices from their RREF pivots and with `np.linalg.matrix_rank`, and check that a matrix and its transpose have the same rank.
:::

Predict before running: a 3 × 4 matrix whose third row is the sum of the first two. What is its rank?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
import sympy as sp

mats = {
    "3x4, row 3 = row 1 + row 2": [[1, 2, 0, 1], [0, 1, 1, 2], [1, 3, 1, 3]],
    "3x3 invertible": [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]],
    "4x2 tall": [[1, 0], [0, 1], [1, 1], [2, 3]],
    "rank one": [[1, 2, 3], [2, 4, 6], [-1, -2, -3]],
}
for name, M in mats.items():
    _, piv = sp.Matrix(M).rref()
    A = np.array(M, dtype=float)
    print(f"{name:28s}: pivots {piv}, rank {len(piv)}; numpy {np.linalg.matrix_rank(A)}; transpose {np.linalg.matrix_rank(A.T)}")
```

```output
3x4, row 3 = row 1 + row 2  : pivots (0, 1), rank 2; numpy 2; transpose 2
3x3 invertible              : pivots (0, 1, 2), rank 3; numpy 3; transpose 3
4x2 tall                    : pivots (0, 1), rank 2; numpy 2; transpose 2
rank one                    : pivots (0,), rank 1; numpy 1; transpose 1
```

The 3 × 4 matrix has rank 2: its third row repeats the information of the first two. The invertible 3 × 3 has full rank 3. The tall 4 × 2 has rank 2, the most two columns allow. The last matrix has rank 1: every row is a multiple of (1, 2, 3), so it carries a single row's worth of information. In every case the transpose has the same rank.

## 2. All solutions: one particular plus the null space

Suppose x_p solves A x = b, and x_h solves A x = 0 (the **homogeneous** system). Then A(x_p + x_h) = b + 0 = b, so x_p + x_h is also a solution. Conversely, if x is any solution, then A(x − x_p) = b − b = 0, so x − x_p lies in the null space. So the complete solution set is one **particular solution** plus every vector in the **null space**, the set of all x with A x = 0.

The null space of an m × n matrix of rank r has dimension n − r, one direction per free variable. So when a solution exists, the solutions form a point (n − r = 0), a line (1), a plane (2), and so on, shifted away from the origin by x_p. This is the **rank–nullity theorem** in action: the n unknowns split into r that the equations fix and n − r that stay free.

::: math
\[ \{\mathbf{x} : A\mathbf{x} = \mathbf{b}\} = \mathbf{x}_p + \{\mathbf{x}_h : A\mathbf{x}_h = \mathbf{0}\}, \qquad \dim(\text{null space}) = n - \operatorname{rank} A \]
- $\mathbf{x}_p$: any one solution of A x = b; the null space is a subspace through the origin.
- Rank–nullity: rank + nullity = n, the number of unknowns.
In code: two equations in three unknowns; find a particular solution and a null-space vector with SymPy, and check that adding any multiple of the null vector still solves the system.
:::

Predict before running: x + 2y + z = 4 and 2x + 4y + 3z = 9. How many free variables, and what shape is the solution set?

```python type
A = sp.Matrix([[1, 2, 1], [2, 4, 3]])
b = sp.Matrix([4, 9])
R, piv = A.row_join(b).rref()
print("RREF of [A | b]:"); sp.pprint(R)
xp = sp.Matrix([R[0, 3], 0, R[1, 3]])
null = A.nullspace()
print("particular solution x_p =", list(xp), "  null space basis:", [list(v) for v in null])
print("rank", A.rank(), "+ nullity", len(null), "= unknowns", A.shape[1])
for t in [-2, 0, 1, 5]:
    x = xp + t * null[0]
    print(f"t = {t:2d}: x = {list(x)}, A x = {list(A * x)}")
```

```output
RREF of [A | b]:
⎡1  2  0  3⎤
⎢          ⎥
⎣0  0  1  1⎦
particular solution x_p = [3, 0, 1]   null space basis: [[-2, 1, 0]]
rank 2 + nullity 1 = unknowns 3
t = -2: x = [7, -2, 1], A x = [4, 9]
t =  0: x = [3, 0, 1], A x = [4, 9]
t =  1: x = [1, 1, 1], A x = [4, 9]
t =  5: x = [-7, 5, 1], A x = [4, 9]
```

The RREF has pivots in columns 0 and 2, so y is free: one free variable, and the solutions form a line in 3D. A particular solution, with y = 0, is (3, 0, 1). The null space is spanned by (−2, 1, 0): moving 2 back in x and 1 forward in y keeps both equations satisfied. Every choice of t gives a solution, as the last lines show. Rank 2 plus nullity 1 equals the 3 unknowns.

::: challenge General solution [medium]
Write `general_solution(A, b)` for integer or fraction matrices given as lists of lists. Return `None` if the system has no solution. Otherwise return a pair `(xp, basis)`: `xp` a particular solution as a list of SymPy numbers (take every free variable as 0), and `basis` a list of null-space basis vectors, each a list, from SymPy's `nullspace()`. Use SymPy's `rref`.
```python starter
def general_solution(A, b):
    A = sp.Matrix(A)
    return list(A.pinv() * sp.Matrix(b)), []
```
```python solution
def general_solution(A, b):
    A = sp.Matrix(A)
    n = A.shape[1]
    R, piv = A.row_join(sp.Matrix(b)).rref()
    if n in piv:
        return None
    xp = [sp.Integer(0)] * n
    for row, col in enumerate(piv):
        xp[col] = R[row, n]
    return xp, [list(v) for v in A.nullspace()]
```
```python test
_xp, _B = general_solution([[1, 2, 1], [2, 4, 3]], [4, 9])
assert _xp == [3, 0, 1], "Set the free variable y to 0 and read the pivot variables from the RREF: (3, 0, 1)."
assert _B == [[-2, 1, 0]], "The null space is spanned by (-2, 1, 0)."
assert general_solution([[1, 1], [2, 2]], [2, 5]) is None, "x + y = 2 and 2x + 2y = 5 contradict each other: return None."
_xp, _B = general_solution([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3])
assert _xp == [2, 3, -1] and _B == [], "An invertible matrix: a unique solution and an empty null-space basis."
_xp, _B = general_solution([[1, 2, 3]], [6])
assert _xp == [6, 0, 0] and len(_B) == 2, "One equation in three unknowns: a plane of solutions, two null-space directions."
"SUCCESS: You described every solution as one particular solution plus the null space."
```
Hint: Row-reduce [A | b]. If the last column is a pivot column, there is no solution. Otherwise start xp as zeros and, for each pivot (row r, column c), set `xp[c] = R[r, n]`. The null space comes from `A.nullspace()`.
:::

## 3. Four shapes of system

Compare the rank r of A with its size m × n, and with the rank of the augmented matrix [A | b], and the whole story follows. A solution exists exactly when appending b does not raise the rank (b lies in the column space, as in [linear combinations and span](#/notebook-lab?lesson=math-linear-combinations-and-span)). If one exists, it is unique exactly when r = n (no free variables).

So there are four situations. **Full rank square** (r = m = n): always exactly one solution. **Tall with full column rank** (r = n < m): more equations than unknowns; zero or one solution, and usually zero for measured data, which is why surveyors use [least squares](#/notebook-lab?lesson=math-least-squares). **Wide with full row rank** (r = m < n): fewer equations than unknowns; always infinitely many solutions. **Rank deficient** (r < m and r < n): either none or infinitely many, depending on b.

::: math
\[ \text{solvable} \iff \operatorname{rank}[A \mid \mathbf{b}] = \operatorname{rank} A, \qquad \text{unique (if solvable)} \iff \operatorname{rank} A = n \]
- r = m = n: one solution. r = n < m: zero or one. r = m < n: infinitely many. r < m, r < n: zero or infinitely many.
In code: classify one example of each shape by comparing ranks.
:::

Predict before running: a 2 × 3 matrix of rank 2. Can any right-hand side b make the system unsolvable?

```python type
def classify(A, b):
    A = np.array(A, dtype=float); b = np.array(b, dtype=float)
    r = np.linalg.matrix_rank(A)
    ra = np.linalg.matrix_rank(np.column_stack([A, b]))
    if ra > r:
        return "none", r
    return ("unique" if r == A.shape[1] else "infinitely many"), r

cases = [
    ("square, full rank", [[2, 1], [1, 3]], [3, 5]),
    ("tall, consistent", [[1, 0], [0, 1], [1, 1]], [1, 2, 3]),
    ("tall, inconsistent", [[1, 0], [0, 1], [1, 1]], [1, 2, 4]),
    ("wide, full row rank", [[1, 2, 1], [2, 4, 3]], [4, 9]),
    ("rank deficient, consistent", [[1, 2], [2, 4]], [3, 6]),
    ("rank deficient, inconsistent", [[1, 2], [2, 4]], [3, 7]),
]
for name, A, b in cases:
    verdict, r = classify(A, b)
    m, n = np.array(A).shape
    print(f"{name:30s} m={m}, n={n}, rank={r}: {verdict}")
```

```output
square, full rank              m=2, n=2, rank=2: unique
tall, consistent               m=3, n=2, rank=2: unique
tall, inconsistent             m=3, n=2, rank=2: none
wide, full row rank            m=2, n=3, rank=2: infinitely many
rank deficient, consistent     m=2, n=2, rank=1: infinitely many
rank deficient, inconsistent   m=2, n=2, rank=1: none
```

The square full-rank system has one solution. The tall systems have one or none depending on whether the third equation agrees with the first two. The wide system has infinitely many: with rank equal to the number of rows, every b is reachable and a free variable remains. The rank-deficient pair shows both outcomes for the same matrix: (3, 6) is consistent, (3, 7) is not. For a 2 × 3 matrix of rank 2 the answer to the prediction is no: its columns span the whole plane, so every b works.

::: challenge Classify a system [easy]
Write `kind(A, b)` returning `"none"`, `"unique"` or `"infinite"` for the linear system A x = b, by comparing `np.linalg.matrix_rank` of A and of [A | b], and the rank with the number of unknowns.
```python starter
def kind(A, b):
    A = np.array(A, dtype=float)
    m, n = A.shape
    if m == n:
        return "unique"
    return "infinite" if n > m else "none"
```
```python solution
def kind(A, b):
    A = np.array(A, dtype=float)
    r = np.linalg.matrix_rank(A)
    ra = np.linalg.matrix_rank(np.column_stack([A, np.array(b, dtype=float)]))
    if ra > r:
        return "none"
    return "unique" if r == A.shape[1] else "infinite"
```
```python test
assert kind([[2, 1], [1, 3]], [3, 5]) == "unique", "Square and full rank: one solution."
assert kind([[1, 2], [2, 4]], [3, 6]) == "infinite", "A square matrix can be singular: compare ranks, not shapes."
assert kind([[1, 2], [2, 4]], [3, 7]) == "none", "The same singular matrix with an inconsistent b."
assert kind([[1, 0], [0, 1], [1, 1]], [1, 2, 3]) == "unique", "A tall system can still have exactly one solution if the equations agree."
assert kind([[1, 0], [0, 1], [1, 1]], [1, 2, 4]) == "none", "...and none if they do not."
assert kind([[1, 2, 1], [2, 4, 3]], [4, 9]) == "infinite", "Wide with full row rank: infinitely many."
"SUCCESS: You predicted the number of solutions from two ranks."
```
Hint: The shape alone cannot decide. Compute r = rank of A and the rank of A with b added as a column. A larger augmented rank means no solution; otherwise r equal to the number of columns means unique.
:::

## 4. Traffic in a street grid

Four one-way streets form a square block, with intersections A, B, C and D at the corners. Traffic counts on the streets entering and leaving the block are known; the flows on the four internal segments, x₁ to x₄, are not. At each intersection, cars in must equal cars out. That gives four equations in four unknowns, but the four equations are dependent: adding all four, every internal flow appears once going in and once going out, so the sum reduces to "total traffic in = total traffic out", which the external counts already satisfy. The rank is 3, so one flow is free.

That freedom is real. Cars can circulate around the block in many ways with the same external counts; knowing the counts at the edges cannot tell you how much traffic goes round. The general solution is a particular flow plus any amount of circulation around the loop, the null-space direction (1, 1, 1, 1). Physical sense then restricts it: flows cannot be negative, which puts a lower limit on the free variable, and the engineer may also know a street's capacity, which puts an upper limit on it.

::: math
\[ \begin{aligned} \text{A: } & x_4 + 400 = x_1 + 300 \\ \text{B: } & x_1 + 500 = x_2 + 600 \\ \text{C: } & x_2 + 350 = x_3 + 250 \\ \text{D: } & x_3 + 200 = x_4 + 300 \end{aligned} \qquad \operatorname{rank} = 3, \quad \text{null space spanned by } (1, 1, 1, 1) \]
- Numbers are cars per hour on the external streets; $x_1$ to $x_4$ are the internal segments, going round the block A → B → C → D → A.
In code: solve the four balance equations, find the free variable, and work out the smallest circulation that keeps every flow non-negative.
:::

Predict before running: if x₄ = 0, is x₁ positive? What is the least x₄ that makes every flow non-negative?

```python type
x1, x2, x3, x4 = sp.symbols("x1 x2 x3 x4")
eqs = [sp.Eq(x4 + 400, x1 + 300), sp.Eq(x1 + 500, x2 + 600), sp.Eq(x2 + 350, x3 + 250), sp.Eq(x3 + 200, x4 + 300)]
A_t, b_t = sp.linear_eq_to_matrix(eqs, [x1, x2, x3, x4])
print("rank of the traffic matrix:", A_t.rank(), " null space:", [list(v) for v in A_t.nullspace()])
sol = sp.solve(eqs, [x1, x2, x3, x4], dict=True)[0]
print("general solution in terms of x4:", sol)
flows = [sol.get(v, v) for v in (x1, x2, x3, x4)]
lowest = max(sp.solve(sp.Eq(f, 0), x4)[0] for f in flows if f != x4)
lowest = max(lowest, 0)
print("smallest x4 with every flow >= 0:", lowest, "-> flows", [f.subs(x4, lowest) for f in flows])
```

```output
rank of the traffic matrix: 3  null space: [[1, 1, 1, 1]]
general solution in terms of x4: {x1: x4 + 100, x2: x4, x3: x4 + 100}
smallest x4 with every flow >= 0: 0 -> flows [100, 0, 100, 0]
```

The rank is 3 and the null space is spanned by (1, 1, 1, 1): adding the same number of cars to every internal segment changes nothing at the edges. SymPy writes each flow in terms of x₄: x₁ = x₄ + 100, x₂ = x₄, x₃ = x₄ + 100. With x₄ = 0 every flow is already non-negative, so the smallest circulation is 0 cars per hour on segment D → A, and the other flows are then 100, 0 and 100. Any extra circulation is possible but invisible to the edge counts.

::: challenge Free variables [hard]
Write `free_and_forced(A, b)` for a consistent system (lists of lists of numbers). Return a pair `(free, forced)`: `free` is the sorted list of indices of the unknowns that are free variables in the RREF, and `forced` is a dictionary mapping the index of every unknown whose value is the same in every solution to that value (a SymPy number). An unknown is forced when every null-space basis vector has a zero in its position. Raise `ValueError` if the system has no solution.
```python starter
def free_and_forced(A, b):
    A = sp.Matrix(A)
    _, piv = A.rref()
    return [j for j in range(A.shape[1]) if j not in piv], {}
```
```python solution
def free_and_forced(A, b):
    A = sp.Matrix(A)
    n = A.shape[1]
    R, piv = A.row_join(sp.Matrix(b)).rref()
    if n in piv:
        raise ValueError("no solution")
    free = [j for j in range(n) if j not in piv]
    xp = [sp.Integer(0)] * n
    for row, col in enumerate(piv):
        xp[col] = R[row, n]
    null = A.nullspace()
    forced = {j: xp[j] for j in range(n) if all(v[j] == 0 for v in null)}
    return free, forced
```
```python test
_f, _x = free_and_forced([[1, 2, 1], [2, 4, 3]], [4, 9])
assert _f == [1] and _x == {2: 1}, "y is free; z = 1 in every solution, but x moves with y, so only z is forced."
_f, _x = free_and_forced([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3])
assert _f == [] and _x == {0: 2, 1: 3, 2: -1}, "A unique solution forces every unknown."
_f, _x = free_and_forced([[-1, 0, 0, 1], [1, -1, 0, 0], [0, 1, -1, 0], [0, 0, 1, -1]], [-100, 100, -100, 100])
assert _f == [3] and _x == {}, "The traffic loop: circulation moves every flow, so nothing is forced."
_f, _x = free_and_forced([[1, 1, 0], [0, 0, 1]], [5, 7])
assert _f == [1] and _x == {2: 7}, "x + y = 5 leaves x and y free to trade, but z = 7 is fixed."
try:
    free_and_forced([[1, 1], [1, 1]], [1, 2])
except ValueError:
    pass
else:
    assert False, "An inconsistent system must raise ValueError."
"SUCCESS: You separated what the equations decide from what they leave open."
```
Hint: Row-reduce [A | b] for the free variables and a particular solution, exactly as in `general_solution`. Then an unknown j is forced when `v[j] == 0` for every vector v in `A.nullspace()`; its value is the particular solution's entry.
:::

## 5. Rank with real numbers: nearly dependent

With exact numbers, rank is clear-cut. With measurements it is not. Two sensor readings that should be identical differ in the fourth decimal place, so the columns are not exactly dependent, and the exact rank is full. Yet for practical purposes the second column carries almost no new information, and solving with it amplifies noise enormously, as [condition numbers](#/notebook-lab?lesson=math-condition-numbers) will quantify.

`np.linalg.matrix_rank` handles this with a tolerance. It computes the matrix's singular values (from [the SVD](#/notebook-lab?lesson=math-the-svd)) and counts only those above a small threshold, by default about the largest singular value times the size times machine precision. You can pass your own `tol` when you know the noise level of your data: anything below the noise is treated as zero, giving the **numerical rank**.

::: math
\[ \operatorname{rank}_{\text{tol}}(A) = \#\{\, \sigma_i > \text{tol} \,\}, \qquad \text{default tol} \approx \sigma_{\max}\cdot\max(m, n)\cdot\varepsilon_{\text{mach}} \]
- $\sigma_i$: the singular values of A; $\varepsilon_{\text{mach}} \approx 2.2\times10^{-16}$ for double precision.
In code: a matrix whose third column is the sum of the first two plus a tiny perturbation; compute its rank with the default tolerance and with a tolerance matching the perturbation size.
:::

Predict before running: with a perturbation of 10⁻⁸, does `matrix_rank` report 2 or 3 by default?

```python type
rng = np.random.default_rng(5)
base = rng.normal(size=(6, 2))
for eps in [0.0, 1e-16, 1e-8, 1e-3]:
    M = np.column_stack([base, base[:, 0] + base[:, 1] + eps * rng.normal(size=6)])
    sv = np.linalg.svd(M, compute_uv=False)
    print(f"perturbation {eps:7.0e}: singular values {sv.round(10)}, rank default {np.linalg.matrix_rank(M)}, rank with tol 1e-6: {np.linalg.matrix_rank(M, tol=1e-6)}")
```

```output
perturbation   0e+00: singular values [4.72155421 1.37484573 0.        ], rank default 2, rank with tol 1e-6: 2
perturbation   1e-16: singular values [4.72155421 1.37484573 0.        ], rank default 2, rank with tol 1e-6: 2
perturbation   1e-08: singular values [4.72155420e+00 1.37484573e+00 6.50000000e-09], rank default 3, rank with tol 1e-6: 2
perturbation   1e-03: singular values [4.72176721e+00 1.37483348e+00 9.88907100e-04], rank default 3, rank with tol 1e-6: 3
```

With no perturbation the smallest singular value is at rounding level and the rank is 2. A perturbation of 10⁻¹⁶ is below the default tolerance, so the rank stays 2. At 10⁻⁸ the default rank jumps to 3, though the third direction is a hundred-millionth the size of the others; a tolerance of 10⁻⁶, set by the data's real noise level, still says 2. At 10⁻³ both say 3. The default tolerance only knows about rounding; you know about your measurements.

## Reference: rank and solution sets

- Rank = number of pivots = dimension of the column space = dimension of the row space ≤ min(m, n).
- Every solution of A x = b is x_p + (null-space vector); the null space has dimension n − rank (rank–nullity).
- Solvable exactly when rank[A | b] = rank A; unique exactly when also rank A = n.
- Shapes: square full rank, one; tall full column rank, zero or one; wide full row rank, infinitely many; rank deficient, zero or infinitely many.
- A network's balance equations are dependent; the free variables are circulations the edge data cannot see.
- Numerical rank counts singular values above a tolerance; choose the tolerance from the data's noise.

As a transfer task, add a fifth street that cuts diagonally across the block from A to C, write the new balance equations, and predict the number of free variables before checking with SymPy. The next lesson looks at the two spaces this lesson used, the column space and the null space, as objects in their own right.
