# Gaussian elimination from scratch

In [matrices as systems](#/notebook-lab?lesson=math-matrices-as-systems) you wrote Gaussian elimination with partial pivoting and used it to solve square systems. That version answered one question: for this square A and this b, what is x? Real problems ask more. A structural model has more unknowns than equations, and you need to know which unknowns are free to choose. A chemist wants an exact answer in fractions, not 0.33333333. A designer solves the same system for twenty different loads. And the next lessons need to see elimination as a sequence of matrices, not just a loop.

This lesson rebuilds elimination with exact fractions, shows that each row operation is a multiplication by a simple matrix, extends the method to the **reduced row echelon form** that works for any shape of system, uses it to solve many right-hand sides at once and to invert a matrix, and measures how the work grows with size.

Prerequisites: [matrices as systems](#/notebook-lab?lesson=math-matrices-as-systems), [matrix multiplication in depth](#/notebook-lab?lesson=math-matrix-multiplication) and [fractions and exact arithmetic](#/notebook-lab?lesson=math-fractions-and-exact-arithmetic). Run the demos in order: the first one imports the libraries the rest use.

## 1. Elimination with exact fractions

Floating-point elimination rounds at every step. For small systems with whole-number coefficients you can avoid rounding entirely with Python's `fractions.Fraction`, which stores every number as an exact ratio of integers, as in [fractions and exact arithmetic](#/notebook-lab?lesson=math-fractions-and-exact-arithmetic). The algorithm is unchanged: for each column, use the pivot row to make every entry below the pivot zero, then back-substitute.

Take the system 2x + y − z = 8, −3x − y + 2z = −11, −2x + y + 2z = −3. The first step subtracts −3/2 times row 1 from row 2 and −1 times row 1 from row 3. Each **multiplier** is the entry to be removed divided by the pivot. Recording the multipliers matters: the next lesson stores them and reuses them. With fractions, every intermediate value prints exactly, so you can follow the arithmetic by hand.

::: math
\[ \ell_{ik} = \frac{a_{ik}}{a_{kk}}, \qquad R_i \leftarrow R_i - \ell_{ik}\,R_k \quad (i > k) \]
- $a_{kk}$: the pivot; $\ell_{ik}$: the multiplier for row i in column k; $R_i$: row i of the augmented matrix [A | b].
In code: eliminate the 3 × 3 system with `Fraction` entries, printing each multiplier and the matrix after each column, then back-substitute.
:::

Predict before running: the solution is three whole numbers. Will the intermediate matrices contain fractions?

```python type
import math
import time
from fractions import Fraction as F
import numpy as np
import matplotlib.pyplot as plt
import sympy as sp

def show(M):
    for row in M:
        print("   ", "  ".join(f"{str(v):>6}" for v in row))

M = [[F(2), F(1), F(-1), F(8)],
     [F(-3), F(-1), F(2), F(-11)],
     [F(-2), F(1), F(2), F(-3)]]
n = 3
for k in range(n - 1):
    for i in range(k + 1, n):
        l = M[i][k] / M[k][k]
        M[i] = [a - l * b for a, b in zip(M[i], M[k])]
        print(f"column {k}: multiplier for row {i} is {l}")
    show(M)
x = [F(0)] * n
for i in range(n - 1, -1, -1):
    x[i] = (M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))) / M[i][i]
print("solution:", [str(v) for v in x])
```

```output
column 0: multiplier for row 1 is -3/2
column 0: multiplier for row 2 is -1
         2       1      -1       8
         0     1/2     1/2       1
         0       2       1       5
column 1: multiplier for row 2 is 4
         2       1      -1       8
         0     1/2     1/2       1
         0       0      -1       1
solution: ['2', '3', '-1']
```

The multipliers are −3/2, −1 and then 4, and the triangular matrix has fractions such as 1/2 on its diagonal. Back substitution still lands on whole numbers: x = 2, y = 3, z = −1. With fractions nothing was rounded, so this answer is exact. That certainty costs speed, because fraction arithmetic is much slower than floating point and the numerators can grow large, which is why exact elimination is used for small or symbolic problems and floating point for everything else.

## 2. Every row operation is a matrix

Subtracting ℓ times row k from row i can be done by multiplying on the left by a matrix: the identity with −ℓ placed in row i, column k. Check it: row i of E A is row i of A minus ℓ times row k of A, and every other row is unchanged. Such matrices are called **elementary matrices**. Swapping two rows is multiplication by the identity with those two rows swapped, and scaling a row is multiplication by the identity with one diagonal entry changed.

So the whole of elimination is a product: E₃E₂E₁A = U, where U is upper triangular. Each E is easy to undo: its inverse puts +ℓ where it had −ℓ, because adding the row back reverses subtracting it. That simple structure is the key to the next lesson, where the inverses of all the E's assemble into one lower-triangular matrix L, and elimination becomes the factorisation A = L U.

::: math
\[ E_{ik}(\ell) = I - \ell\,\mathbf{e}_i\mathbf{e}_k^{\mathsf T}, \qquad E_{ik}(\ell)\,A = A \text{ with } R_i \leftarrow R_i - \ell R_k, \qquad E_{ik}(\ell)^{-1} = E_{ik}(-\ell) \]
- $\mathbf{e}_i\mathbf{e}_k^{\mathsf T}$: the matrix with a single 1 in row i, column k (an outer product of two standard basis vectors).
In code: build the three elementary matrices from section 1's multipliers, multiply them into A, and check that the result is upper triangular and that each inverse undoes its step.
:::

Predict before running: E₂₁ with multiplier −3/2 has which entry in row 2, column 1 (counting from 1)?

```python type
A = np.array([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], dtype=float)
def E(n, i, k, l):
    M = np.eye(n)
    M[i, k] = -l
    return M

E1, E2, E3 = E(3, 1, 0, -1.5), E(3, 2, 0, -1.0), E(3, 2, 1, 4.0)
print("E1 =\n", E1)
U = E3 @ E2 @ E1 @ A
print("E3 E2 E1 A =\n", U)
print("E1 undone by E(3,1,0,+1.5)?", np.allclose(E(3, 1, 0, 1.5) @ E1, np.eye(3)))
```

```output
E1 =
 [[1.  0.  0. ]
 [1.5 1.  0. ]
 [0.  0.  1. ]]
E3 E2 E1 A =
 [[ 2.   1.  -1. ]
 [ 0.   0.5  0.5]
 [ 0.   0.  -1. ]]
E1 undone by E(3,1,0,+1.5)? True
```

E₁ is the identity with +1.5 in row 2, column 1: subtracting −3/2 times row 1 means adding 3/2 of it. Multiplying the three elementary matrices into A gives the same upper-triangular matrix as section 1's loop, now in floating point: 0.5 and −1 on the diagonal where section 1 had 1/2 and −1. Each elementary matrix is undone by the one with the opposite multiplier.

::: challenge Elementary matrix [easy]
Write `elementary(n, i, k, l)` returning the n × n NumPy matrix that, multiplied on the left, subtracts `l` times row `k` from row `i` (rows numbered from 0). Then write `swap(n, i, j)` returning the n × n matrix that swaps rows `i` and `j`. Raise `ValueError` from `elementary` if `i == k`.
```python starter
def elementary(n, i, k, l):
    M = np.eye(n)
    M[k, i] = l
    return M

def swap(n, i, j):
    return np.eye(n)
```
```python solution
def elementary(n, i, k, l):
    if i == k:
        raise ValueError("a row operation needs two different rows")
    M = np.eye(n)
    M[i, k] = -l
    return M

def swap(n, i, j):
    M = np.eye(n)
    M[[i, j]] = M[[j, i]]
    return M
```
```python test
_A = np.array([[2.0, 1, -1], [-3, -1, 2], [-2, 1, 2]])
assert np.allclose(elementary(3, 1, 0, -1.5) @ _A, [[2, 1, -1], [0, 0.5, 0.5], [-2, 1, 2]]), "Row 1 minus (-1.5) times row 0: put -l in row i, column k."
assert np.allclose(elementary(3, 2, 1, 4) @ np.eye(3), [[1, 0, 0], [0, 1, 0], [0, -4, 1]]), "Applied to the identity you see the matrix itself."
assert np.allclose(swap(3, 0, 2) @ _A, _A[[2, 1, 0]]), "Swapping rows 0 and 2."
assert np.allclose(swap(4, 1, 1), np.eye(4)), "Swapping a row with itself changes nothing."
try:
    elementary(3, 1, 1, 2)
except ValueError:
    pass
else:
    assert False, "Subtracting a multiple of a row from itself is not an elimination step."
"SUCCESS: You wrote row operations as matrices."
```
Hint: Start from `np.eye(n)`. For elimination put `-l` at row `i`, column `k` (not the other way round). For a swap, exchange rows `i` and `j` of the identity.
:::

## 3. Reduced row echelon form: any shape, any system

Square systems with a unique answer are the easy case. Many systems have more unknowns than equations, or equations that repeat each other. To handle every case, keep going after the triangular form: scale each pivot row so its pivot is 1, and clear the entries above each pivot as well as below. The result is the **reduced row echelon form** (RREF). Its columns with pivots are the **pivot columns**; the unknowns for the other columns are **free variables**, which can take any value. This full version is called **Gauss–Jordan elimination**.

The RREF reads off the complete answer. If a row says 0 = 1 (all zeros on the left, nonzero on the right), there is no solution. Otherwise every pivot variable equals its row's right-hand side minus its free-variable terms. With no free variables the solution is unique; with free variables there are infinitely many, one for each choice of the free values. SymPy's `Matrix.rref()` computes the form exactly and reports the pivot columns.

::: math
\[ \operatorname{rref}\begin{pmatrix} 1 & 2 & 1 & 4 \\ 2 & 4 & 3 & 9 \end{pmatrix} = \begin{pmatrix} \mathbf{1} & 2 & 0 & 3 \\ 0 & 0 & \mathbf{1} & 1 \end{pmatrix} \;\Longrightarrow\; x_1 = 3 - 2x_2,\quad x_3 = 1,\quad x_2 \text{ free} \]
- Bold entries are pivots: each is 1, with zeros above and below it. Column 2 has no pivot, so $x_2$ is free.
In code: compute the RREF of three systems with SymPy (unique, infinitely many, none) and read each answer.
:::

Predict before running: x + y = 2 and 2x + 2y = 5. How many solutions?

```python type
systems = {
    "unique": sp.Matrix([[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]]),
    "free variable": sp.Matrix([[1, 2, 1, 4], [2, 4, 3, 9]]),
    "inconsistent": sp.Matrix([[1, 1, 2], [2, 2, 5]]),
}
for name, aug in systems.items():
    R, pivots = aug.rref()
    n_unknowns = aug.shape[1] - 1
    print(f"{name}: pivot columns {pivots}")
    sp.pprint(R)
    if n_unknowns in pivots:
        print("   a row says 0 = 1: no solution")
    else:
        free = [j for j in range(n_unknowns) if j not in pivots]
        print(f"   free variables: {free if free else 'none, so the solution is unique'}")
```

```output
unique: pivot columns (0, 1, 2)
⎡1  0  0  2 ⎤
⎢           ⎥
⎢0  1  0  3 ⎥
⎢           ⎥
⎣0  0  1  -1⎦
   free variables: none, so the solution is unique
free variable: pivot columns (0, 2)
⎡1  2  0  3⎤
⎢          ⎥
⎣0  0  1  1⎦
   free variables: [1]
inconsistent: pivot columns (0, 2)
⎡1  1  0⎤
⎢       ⎥
⎣0  0  1⎦
   a row says 0 = 1: no solution
```

The first system reduces to the identity beside (2, 3, −1): unique. The second has pivots in columns 0 and 2 only, so x₂ is free: x₁ = 3 − 2x₂ and x₃ = 1, a line of solutions. The third reduces to a row (0, 0 | 1), which says 0 = 1: the two equations describe parallel lines that never meet. When the last column, the right-hand side, is a pivot column, the system is inconsistent.

::: challenge Reduced row echelon form [hard]
Write `rref(M)` that takes a matrix as a list of lists of numbers (any shape) and returns `(R, pivots)`: R the reduced row echelon form as a list of lists of `Fraction`, and `pivots` the list of pivot column indices. Use exact `Fraction` arithmetic and Gauss–Jordan elimination: for each column, find a row at or below the current row with a nonzero entry, swap it up, scale it so the pivot is 1, and clear that column in every other row. Do not use SymPy in your function.
```python starter
def rref(M):
    R = [[F(v) for v in row] for row in M]
    return R, []
```
```python solution
def rref(M):
    R = [[F(v) for v in row] for row in M]
    rows, cols = len(R), len(R[0])
    pivots = []
    r = 0
    for c in range(cols):
        p = next((i for i in range(r, rows) if R[i][c] != 0), None)
        if p is None:
            continue
        R[r], R[p] = R[p], R[r]
        piv = R[r][c]
        R[r] = [v / piv for v in R[r]]
        for i in range(rows):
            if i != r and R[i][c] != 0:
                f = R[i][c]
                R[i] = [a - f * b for a, b in zip(R[i], R[r])]
        pivots.append(c)
        r += 1
        if r == rows:
            break
    return R, pivots
```
```python test
assert "sp." not in _source and "sympy" not in _source, "Write the elimination yourself."
_R, _p = rref([[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]])
assert _p == [0, 1, 2] and _R == [[1, 0, 0, 2], [0, 1, 0, 3], [0, 0, 1, -1]], "A unique solution: the identity beside (2, 3, -1)."
_R, _p = rref([[1, 2, 1, 4], [2, 4, 3, 9]])
assert _p == [0, 2] and _R == [[1, 2, 0, 3], [0, 0, 1, 1]], "Column 1 has no pivot; clear above the pivots as well as below."
_R, _p = rref([[0, 0, 3], [0, 2, 4]])
assert _p == [1, 2] and _R == [[0, 1, 0], [0, 0, 1]], "A zero first column: skip it, and swap a nonzero row up."
_R, _p = rref([[1, 1, 2], [2, 2, 5]])
assert _p == [0, 2], "Inconsistent system: the right-hand column becomes a pivot column."
assert all(isinstance(v, F) for row in _R for v in row), "Return exact Fractions."
_R, _p = rref([[0, 0], [0, 0]])
assert _p == [] and _R == [[0, 0], [0, 0]], "A zero matrix has no pivots."
"SUCCESS: You reduced any matrix to its reduced row echelon form, exactly."
```
Hint: Keep a counter r for the next pivot row. For each column c, look for a row at or below r with a nonzero entry; if none, move on. Otherwise swap it into row r, divide the row by its pivot, subtract multiples of it from every other row to clear column c, record c and increase r.
:::

## 4. Many right-hand sides, and the inverse

Elimination does the same row operations whatever b is: the multipliers depend only on A. So to solve A x = b for several right-hand sides, put them all in the augmented matrix at once, [A | b₁ b₂ … b_m], and eliminate once. Each extra column costs only the cheap work of applying the operations to it, not a fresh elimination. A bridge engineer checking twenty load cases uses exactly this.

Putting the identity on the right, [A | I], solves A X = I, whose solution X is the **inverse** A⁻¹. When Gauss–Jordan turns the left half into I, the right half has become A⁻¹. If the left half cannot be reduced to I, A has no inverse. The lesson on [inverse matrices](#/notebook-lab?lesson=math-inverse-matrices) explains why you should usually solve instead of inverting; computing the inverse this way is still the clearest picture of what it is.

::: math
\[ [\,A \mid \mathbf{b}_1\,\cdots\,\mathbf{b}_m\,] \xrightarrow{\text{Gauss–Jordan}} [\,I \mid \mathbf{x}_1\,\cdots\,\mathbf{x}_m\,], \qquad [\,A \mid I\,] \xrightarrow{\text{Gauss–Jordan}} [\,I \mid A^{-1}\,] \]
- The arrow means "row-reduces to". The row operations depend only on A, so they are shared by every right-hand side.
In code: solve section 1's system for three load cases in one reduction, then invert A by reducing [A | I] and check A A⁻¹ = I.
:::

Predict before running: the inverse of the section 1 matrix. Will its entries be whole numbers, fractions, or decimals?

```python type
A_s = sp.Matrix([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]])
B = sp.Matrix([[8, 1, 0], [-11, 0, 1], [-3, 0, 0]])
R, piv = A_s.row_join(B).rref()
print("solutions for three right-hand sides (one per column):")
sp.pprint(R[:, 3:])
R2, piv2 = A_s.row_join(sp.eye(3)).rref()
A_inv = R2[:, 3:]
print("inverse from [A | I]:")
sp.pprint(A_inv)
print("A times inverse is the identity?", A_s * A_inv == sp.eye(3))
```

```output
solutions for three right-hand sides (one per column):
⎡2   4   3 ⎤
⎢          ⎥
⎢3   -2  -2⎥
⎢          ⎥
⎣-1  5   4 ⎦
inverse from [A | I]:
⎡4   3   -1⎤
⎢          ⎥
⎢-2  -2  1 ⎥
⎢          ⎥
⎣5   4   -1⎦
A times inverse is the identity? True
```

One reduction solved all three right-hand sides: the first column is (2, 3, −1) again, and the other two are the solutions for the loads (1, 0, 0) and (0, 1, 0). The inverse comes out with whole-number entries, because the determinant of this A is −1, and A times it is exactly the identity. In general the inverse's entries are fractions whose denominator is the determinant, which is why a matrix with determinant 0 has no inverse.

::: challenge Inverse by Gauss–Jordan [medium]
Write `inverse(A)` that inverts a square matrix (list of lists of numbers) by reducing [A | I] with your `rref` from the previous challenge, returning A⁻¹ as a list of lists of `Fraction`. Raise `ValueError` if A is not square or if the left half does not reduce to the identity (A is singular).
```python starter
def inverse(A):
    n = len(A)
    R, _ = rref([list(row) + [1 if i == j else 0 for j in range(n)] for i, row in enumerate(A)])
    return [row[n:] for row in R]
```
```python solution
def inverse(A):
    n = len(A)
    if any(len(row) != n for row in A):
        raise ValueError("A must be square")
    R, pivots = rref([list(row) + [1 if i == j else 0 for j in range(n)] for i, row in enumerate(A)])
    if pivots[:n] != list(range(n)):
        raise ValueError("A is singular")
    return [row[n:] for row in R]
```
```python test
assert inverse([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]]) == [[4, 3, -1], [-2, -2, 1], [5, 4, -1]], "The section 4 inverse."
assert inverse([[4, 7], [2, 6]]) == [[F(3, 5), F(-7, 10)], [F(-1, 5), F(2, 5)]], "Determinant 10: the inverse has fractions with denominator 10."
assert inverse([[1]]) == [[1]], "The 1x1 identity is its own inverse."
for _bad in ([[1, 2], [2, 4]], [[1, 2, 3]], [[0, 0], [0, 0]]):
    try:
        inverse(_bad)
    except ValueError:
        pass
    else:
        assert False, "A singular or non-square matrix has no inverse."
"SUCCESS: You inverted a matrix by row-reducing it beside the identity."
```
Hint: The starter never checks whether the left half became the identity. After `rref`, A is invertible exactly when the first n pivot columns are 0, 1, …, n − 1. Check squareness first.
:::

## 5. How the work grows

Eliminating column k of an n × n system updates every entry of the (n − k) × (n − k) block below and to the right of the pivot, about (n − k)² multiplications. Adding these up over k gives roughly n³/3. Back substitution is cheaper, about n²/2. So the elimination dominates, and its cost grows with the cube of the size: double the number of unknowns and the work goes up eight times.

That cube law is why large engineering models, with millions of unknowns, are never solved by plain elimination. Their matrices are mostly zeros (each node in a mesh connects only to its neighbours), and **sparse** methods skip the zeros, while [iterative solvers](#/notebook-lab?lesson=math-iterative-solvers) avoid elimination altogether. Counting the operations of your own code confirms the formula.

::: math
\[ \sum_{k=1}^{n-1} (n-k)(n-k+1) \approx \frac{n^3}{3} \text{ multiplications for elimination}, \qquad \approx \frac{n^2}{2} \text{ for back substitution} \]
- The approximation keeps only the largest power of n; the exact count adds smaller terms.
In code: count the multiplications elimination performs on random systems of several sizes, and compare with n³/3 on a log-log plot.
:::

Predict before running: from n = 10 to n = 80, eight times larger, roughly how many times more multiplications?

```python type
def count_elimination(n, rng):
    M = rng.normal(size=(n, n + 1))
    mults = 0
    for k in range(n):
        p = k + int(np.argmax(np.abs(M[k:, k])))
        M[[k, p]] = M[[p, k]]
        for i in range(k + 1, n):
            l = M[i, k] / M[k, k]
            M[i, k:] -= l * M[k, k:]
            mults += n + 1 - k
    return mults

rng = np.random.default_rng(0)
sizes = [10, 20, 40, 80]
counts = [count_elimination(n, rng) for n in sizes]
for n, c in zip(sizes, counts):
    print(f"n = {n:3d}: {c:7d} multiplications, n^3/3 = {n ** 3 / 3:9.0f}, ratio {c / (n ** 3 / 3):.3f}")
print("growth from 10 to 80:", round(counts[-1] / counts[0], 1), "times")
fig, ax = plt.subplots(figsize=(5.5, 3.8))
ax.loglog(sizes, counts, "o-", label="counted")
ax.loglog(sizes, [n ** 3 / 3 for n in sizes], "--", label="n^3 / 3")
ax.set(xlabel="unknowns n", ylabel="multiplications", title="Elimination work grows like n cubed")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
n =  10:     375 multiplications, n^3/3 =       333, ratio 1.125
n =  20:    2850 multiplications, n^3/3 =      2667, ratio 1.069
n =  40:   22100 multiplications, n^3/3 =     21333, ratio 1.036
n =  80:  173800 multiplications, n^3/3 =    170667, ratio 1.018
growth from 10 to 80: 463.5 times
```

The counted multiplications approach n³/3 as n grows; the ratio falls from about 1.13 toward 1 because the smaller terms matter less for big n. From 10 to 80 unknowns the count grows about 460 times, close to the 512 = 8³ that the cube law predicts for large sizes. On log-log axes both lines have slope 3, the signature of a cubic cost.

## Reference: Gaussian elimination

- Multiplier ℓ_ik = a_ik / a_kk; row i ← row i − ℓ_ik · row k. Fractions give exact answers for small systems.
- Each row operation is an elementary matrix; elimination is E_k ⋯ E₂E₁A = U, and each E is undone by flipping the multiplier's sign.
- RREF (Gauss–Jordan): pivots of 1 with zeros above and below. Pivot columns vs free variables; a pivot in the right-hand column means no solution.
- Many right-hand sides share one elimination; [A | I] reduces to [I | A⁻¹] when A is invertible.
- Cost: about n³/3 multiplications to eliminate, n²/2 to back-substitute.

As a transfer task, use `rref` on the system x + 2y + 3z = 6, 2x + 4y + 6z = 12, x + y + z = 3, and describe its solutions before checking. The next lesson keeps the multipliers instead of throwing them away, and shows why the choice of pivot matters in floating point.
