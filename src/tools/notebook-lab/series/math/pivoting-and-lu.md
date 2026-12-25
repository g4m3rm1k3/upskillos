# Pivoting and LU decomposition

A circuit simulator solves the same network of resistors for a thousand different input voltages, one per time step. A structural program analyses one bridge under a hundred load cases. Redoing the whole elimination for every right-hand side would waste almost all the work, because, as the [previous lesson](#/notebook-lab?lesson=math-gaussian-elimination) showed, the row operations depend only on the matrix. The fix is to record them once, as a factorisation A = L U, and reuse it.

There is a second, subtler problem. Elimination in floating point can give a completely wrong answer on a perfectly good system if it divides by a tiny pivot. This lesson shows that failure, explains why swapping rows cures it, then builds the LU factorisation, adds the row swaps to get P A = L U, and uses the factors to solve quickly and to compute determinants.

Prerequisites: [Gaussian elimination from scratch](#/notebook-lab?lesson=math-gaussian-elimination) and [when numbers betray you](#/notebook-lab?lesson=math-when-numbers-betray-you). Run the demos in order: the first one imports the libraries the rest use.

## 1. A tiny pivot ruins the answer

Solve 10⁻²⁰ x + y = 1 and x + y = 2. The true solution is very close to x = 1, y = 1: the first equation barely involves x. Eliminate without swapping rows. The pivot is 10⁻²⁰, so the multiplier for row 2 is 1/10⁻²⁰ = 10²⁰. Row 2 becomes (1 − 10²⁰ · 1) y = 2 − 10²⁰ · 1. In floating point, 1 − 10²⁰ rounds to −10²⁰ and 2 − 10²⁰ rounds to −10²⁰, because a double keeps only about 16 significant digits. So y = 1, which is fine.

The damage shows in back substitution. x = (1 − y)/10⁻²⁰ = (1 − 1)/10⁻²⁰ = 0. The true x is about 1. The huge multiplier wiped out the information in row 2 (its 1 and 2 were lost when rounded against 10²⁰), and the tiny pivot then magnified the leftover error. Swap the rows first, so the pivot is 1, and the multiplier becomes 10⁻²⁰: nothing is swamped and the answer is right.

::: math
\[ \begin{pmatrix} 10^{-20} & 1 \\ 1 & 1 \end{pmatrix}\begin{pmatrix} x \\ y \end{pmatrix} = \begin{pmatrix} 1 \\ 2 \end{pmatrix}, \qquad \ell = \frac{1}{10^{-20}} = 10^{20} \text{ (no swap)}, \qquad \ell = 10^{-20} \text{ (swap)} \]
- A multiplier much larger than 1 scales one row up until the other row's entries are lost in rounding.
In code: eliminate with and without the row swap and compare with NumPy's solver.
:::

Predict before running: without the swap, what value of x comes out?

```python type
import math
import time
import numpy as np
import matplotlib.pyplot as plt
import scipy.linalg as sla

def solve2(A, b, swap):
    A = np.array(A, dtype=float); b = np.array(b, dtype=float)
    if swap:
        A, b = A[[1, 0]], b[[1, 0]]
    l = A[1, 0] / A[0, 0]
    A[1] -= l * A[0]; b[1] -= l * b[0]
    y = b[1] / A[1, 1]
    x = (b[0] - A[0, 1] * y) / A[0, 0]
    return x, y, l

A = [[1e-20, 1.0], [1.0, 1.0]]
b = [1.0, 2.0]
for swap in (False, True):
    x, y, l = solve2(A, b, swap)
    print(f"swap = {swap!s:5}: multiplier {l:.0e}, x = {x}, y = {y}")
print("np.linalg.solve:", np.linalg.solve(A, b))
```

```output
swap = False: multiplier 1e+20, x = 0.0, y = 1.0
swap = True : multiplier 1e-20, x = 1.0, y = 1.0
np.linalg.solve: [1. 1.]
```

Without the swap the multiplier is 10²⁰ and x comes out as exactly 0, completely wrong, while y looks fine. With the swap the multiplier is 10⁻²⁰ and both values are 1 (to full precision), matching NumPy, which pivots internally. The system was never hard; the order of the rows was.

## 2. Partial pivoting: keep the multipliers small

The cure is **partial pivoting**: before eliminating column k, look down the column from row k and swap the row with the largest absolute value into the pivot position. Every multiplier is then an entry divided by something at least as large, so |ℓ| ≤ 1. No row is ever scaled up before being subtracted, so small entries are not swamped. You used this rule in [matrices as systems](#/notebook-lab?lesson=math-matrices-as-systems); now you know why.

How much can entries grow during elimination? The **growth factor** compares the largest entry that appears in U with the largest in A. Without pivoting it can be astronomical, as in section 1 (about 10²⁰). With partial pivoting it is almost always small for real problems. Rare matrices can still make it double at each step, but they are so unusual in practice that partial pivoting is the standard in every library.

::: math
\[ |a_{pk}| = \max_{i \ge k} |a_{ik}| \;\Longrightarrow\; |\ell_{ik}| = \frac{|a_{ik}|}{|a_{pk}|} \le 1, \qquad \text{growth} = \frac{\max |u_{ij}|}{\max |a_{ij}|} \]
- $p$: the row chosen as pivot for column k; $\ell_{ik}$: the multipliers; $u_{ij}$: entries of the final upper-triangular matrix.
In code: eliminate random 50 × 50 matrices with tiny entries planted on the diagonal, with and without pivoting, and compare the growth factors and errors.
:::

Predict before running: with pivoting, will the error be near 10⁻¹⁵ or much larger?

```python type
def eliminate(A, b, pivot):
    M = np.column_stack([A.astype(float), b.astype(float)])
    n = len(M)
    for k in range(n):
        if pivot:
            p = k + int(np.argmax(np.abs(M[k:, k])))
            M[[k, p]] = M[[p, k]]
        for i in range(k + 1, n):
            M[i, k:] -= (M[i, k] / M[k, k]) * M[k, k:]
    x = np.zeros(n)
    for i in range(n - 1, -1, -1):
        x[i] = (M[i, n] - M[i, i + 1:n] @ x[i + 1:]) / M[i, i]
    growth = np.max(np.abs(np.triu(M[:, :n]))) / np.max(np.abs(A))
    return x, growth

rng = np.random.default_rng(3)
A50 = rng.normal(size=(50, 50))
np.fill_diagonal(A50, 1e-9)
x_true = rng.normal(size=50)
b50 = A50 @ x_true
for pivot in (False, True):
    x, g = eliminate(A50, b50, pivot)
    print(f"pivot = {pivot!s:5}: growth factor {g:.2e}, largest error {np.max(np.abs(x - x_true)):.2e}")
```

```output
pivot = False: growth factor 1.76e+08, largest error 2.43e-05
pivot = True : growth factor 2.98e+00, largest error 2.24e-13
```

Without pivoting, the planted tiny pivots blow entries up by a factor of about a hundred million, and the solution's errors are around 10⁻⁵. With partial pivoting the growth factor is about 3 and the error is around 10⁻¹³, eight orders of magnitude smaller, close to what rounding alone allows for a system of this size. Same matrix, same arithmetic, different row order.

## 3. Keep the multipliers: A = L U

In elimination without row swaps, each multiplier ℓ_ik is used once and then thrown away. Keep them instead, in a lower-triangular matrix L with 1s on its diagonal and ℓ_ik in row i, column k. The [previous lesson](#/notebook-lab?lesson=math-gaussian-elimination) showed elimination is E⋯E₁A = U. The inverse of each E puts +ℓ back, and multiplying those inverses in reverse order simply places every multiplier in its slot, with no interaction between them. That product is L, so A = L U.

The factorisation records everything elimination learned about A. L says how to combine rows, and U is the triangular result. Factoring costs the same n³/3 as elimination, but afterwards any right-hand side takes only about n² operations, as section 5 shows. For the example from the previous lesson, the multipliers were −3/2, −1 and 4, so L has exactly those three numbers below its diagonal.

::: math
\[ A = LU, \qquad L = \begin{pmatrix} 1 & 0 & 0 \\ \ell_{21} & 1 & 0 \\ \ell_{31} & \ell_{32} & 1 \end{pmatrix}, \qquad U = \text{the upper-triangular result of elimination} \]
- $L$: unit lower-triangular (1s on the diagonal), holding the multipliers; $U$: upper-triangular.
- Without row swaps, A = LU exists when no zero pivot appears.
In code: factor the previous lesson's matrix by storing multipliers, and check that L times U gives back A.
:::

Predict before running: what are the three entries below the diagonal of L?

```python type
def lu_nopivot(A):
    U = np.array(A, dtype=float)
    n = len(U)
    L = np.eye(n)
    for k in range(n):
        for i in range(k + 1, n):
            L[i, k] = U[i, k] / U[k, k]
            U[i, k:] -= L[i, k] * U[k, k:]
    return L, U

A3 = np.array([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], dtype=float)
L, U = lu_nopivot(A3)
print("L =\n", L)
print("U =\n", U)
print("L @ U == A?", np.allclose(L @ U, A3))
```

```output
L =
 [[ 1.   0.   0. ]
 [-1.5  1.   0. ]
 [-1.   4.   1. ]]
U =
 [[ 2.   1.  -1. ]
 [ 0.   0.5  0.5]
 [ 0.   0.  -1. ]]
L @ U == A? True
```

L holds −1.5, −1 and 4 below its diagonal, the multipliers from the previous lesson, and U is the same upper-triangular matrix. Their product is A exactly. The code is just elimination with one extra line, `L[i, k] = ...`, saving each multiplier instead of discarding it.

::: challenge LU without pivoting [medium]
Write `lu(A)` returning `(L, U)` as NumPy arrays with A = L U, L unit lower-triangular and U upper-triangular, using elimination without row swaps. Raise `ValueError` if a pivot is zero (absolute value below 1e-12), since then this factorisation fails without a swap. Do not use SciPy or `np.linalg`.
```python starter
def lu(A):
    U = np.array(A, dtype=float)
    n = len(U)
    for k in range(n):
        for i in range(k + 1, n):
            U[i, k:] -= U[i, k] / U[k, k] * U[k, k:]
    return np.eye(n), U
```
```python solution
def lu(A):
    U = np.array(A, dtype=float)
    n = len(U)
    L = np.eye(n)
    for k in range(n):
        if abs(U[k, k]) < 1e-12:
            raise ValueError("zero pivot: a row swap is needed")
        for i in range(k + 1, n):
            L[i, k] = U[i, k] / U[k, k]
            U[i, k:] -= L[i, k] * U[k, k:]
    return L, U
```
```python test
assert "scipy" not in _source and "sla." not in _source and "linalg" not in _source, "Factor the matrix yourself."
_L, _U = lu([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]])
assert np.allclose(_L, [[1, 0, 0], [-1.5, 1, 0], [-1, 4, 1]]), "Store each multiplier in L at row i, column k."
assert np.allclose(_U, [[2, 1, -1], [0, 0.5, 0.5], [0, 0, -1]]), "U is the upper-triangular result."
_A = np.array([[4.0, 3, 2], [8, 7, 9], [4, 6, 5]])
_L, _U = lu(_A)
assert np.allclose(_L @ _U, _A) and np.allclose(np.tril(_U, -1), 0) and np.allclose(np.diag(_L), 1), "L @ U must equal A, with U upper-triangular and 1s on L's diagonal."
try:
    lu([[0, 1], [1, 1]])
except ValueError:
    pass
else:
    assert False, "A zero first pivot needs a row swap: raise ValueError."
"SUCCESS: You factored a matrix into L and U by keeping elimination's multipliers."
```
Hint: The starter eliminates correctly but throws the multipliers away. Compute each multiplier once, store it in `L[i, k]`, then use it to update row i. Check each pivot before dividing.
:::

## 4. With row swaps: P A = L U

Pivoting and LU combine. Whenever elimination swaps rows, record the swap in a **permutation matrix** P, the identity with its rows reordered. The result is a factorisation of the row-reordered matrix: P A = L U. Every square matrix that is invertible has one, and with partial pivoting all entries of L have absolute value at most 1, which is what keeps it stable.

When a swap happens partway through, the multipliers already stored in L belong to rows that are moving, so those rows of L must be swapped too (only in the columns already filled). SciPy's `scipy.linalg.lu` computes the factorisation; note that it returns P in the form A = P L U, so its P is the transpose (and inverse) of the P in P A = L U. Checking the product is the way to be sure which convention a library uses.

::: math
\[ PA = LU, \qquad |\ell_{ij}| \le 1, \qquad P^{-1} = P^{\mathsf T} \]
- $P$: a permutation matrix, recording the row swaps; it is orthogonal, so its inverse is its transpose.
In code: factor section 1's tiny-pivot matrix and a 3 × 3 matrix with SciPy, check the product in SciPy's convention, and look at the sizes of L's entries.
:::

Predict before running: for the tiny-pivot matrix, will P swap the two rows?

```python type
for M in [np.array([[1e-20, 1.0], [1.0, 1.0]]), np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0], [7.0, 8.0, 10.0]])]:
    P_s, L_s, U_s = sla.lu(M)
    print("P (SciPy, A = P L U):\n", P_s)
    print("L:\n", L_s.round(4))
    print("U:\n", U_s.round(4))
    print("A == P L U?", np.allclose(P_s @ L_s @ U_s, M), "  largest |L entry| below diagonal:", round(float(np.max(np.abs(np.tril(L_s, -1)))), 4))
```

```output
P (SciPy, A = P L U):
 [[0. 1.]
 [1. 0.]]
L:
 [[1. 0.]
 [0. 1.]]
U:
 [[1. 1.]
 [0. 1.]]
A == P L U? True   largest |L entry| below diagonal: 0.0
P (SciPy, A = P L U):
 [[0. 1. 0.]
 [0. 0. 1.]
 [1. 0. 0.]]
L:
 [[1.     0.     0.    ]
 [0.1429 1.     0.    ]
 [0.5714 0.5    1.    ]]
U:
 [[ 7.      8.     10.    ]
 [ 0.      0.8571  1.5714]
 [ 0.      0.     -0.5   ]]
A == P L U? True   largest |L entry| below diagonal: 0.5714
```

For the tiny-pivot matrix, P swaps the rows, putting the 1 on top, and L's multiplier is 10⁻²⁰, which prints as 0 after rounding. For the 3 × 3 matrix, pivoting brings the row starting with 7 to the top first, and every multiplier in L has absolute value at most 1. In both cases P L U reproduces A, in SciPy's convention.

## 5. Factor once, solve many times

With P A = L U, solving A x = b becomes three cheap steps. Reorder b by P. Solve L y = P b by **forward substitution**: the first equation gives y₁ directly, the second then gives y₂, and so on down. Then solve U x = y by back substitution, from the bottom up. Each substitution costs about n²/2 operations, against n³/3 for a fresh elimination. For n = 1000 that is a million operations instead of three hundred million.

The factors also give the determinant for free. The determinant of a triangular matrix is the product of its diagonal; L's diagonal is all 1s; and each row swap flips the sign. So det A = (±1) × (product of U's diagonal), with the sign set by whether the number of swaps is even or odd. That is how `np.linalg.det` computes it, as the [determinants lesson](#/notebook-lab?lesson=math-determinants) will explain geometrically.

::: math
\[ L\mathbf{y} = P\mathbf{b}, \quad U\mathbf{x} = \mathbf{y}; \qquad y_i = (Pb)_i - \sum_{j<i}\ell_{ij}\,y_j, \qquad \det A = (-1)^{s}\prod_i u_{ii} \]
- Forward substitution goes top to bottom; back substitution bottom to top. $s$: the number of row swaps.
In code: factor a 300 × 300 matrix once, then time solving 200 right-hand sides with the factors versus 200 fresh solves, and compute the determinant from U.
:::

Predict before running: for 200 right-hand sides, roughly how much faster is reusing the factorisation?

```python type
rng = np.random.default_rng(7)
n = 300
A300 = rng.normal(size=(n, n))
B = rng.normal(size=(n, 200))
t0 = time.perf_counter()
fact = sla.lu_factor(A300)
X1 = np.column_stack([sla.lu_solve(fact, B[:, j]) for j in range(200)])
t1 = time.perf_counter()
X2 = np.column_stack([np.linalg.solve(A300, B[:, j]) for j in range(200)])
t2 = time.perf_counter()
print(f"factor once + 200 solves: {1000 * (t1 - t0):.0f} ms; 200 fresh solves: {1000 * (t2 - t1):.0f} ms; same answers? {np.allclose(X1, X2)}")
lu_mat, piv = fact
swaps = int(np.sum(piv != np.arange(n)))
det_from_lu = (-1) ** swaps * np.prod(np.diag(lu_mat))
print(f"determinant from U: {det_from_lu:.6e}   np.linalg.det: {np.linalg.det(A300):.6e}")
```

Reusing the factorisation is several times faster for the same 200 answers; the exact ratio depends on the machine, but it grows with n because each fresh solve redoes the n³/3 work. `lu_factor` packs L and U into one matrix (L's 1s are not stored) plus a list of pivot rows, and the determinant built from U's diagonal and the swap count matches `np.linalg.det`.

::: challenge Forward and back substitution [easy]
Write `forward(L, b)` solving L y = b for a lower-triangular L (any nonzero diagonal, not necessarily 1s) by forward substitution, and `backward(U, y)` solving U x = y for an upper-triangular U by back substitution. Both return NumPy arrays and use loops, not `np.linalg` or SciPy.
```python starter
def forward(L, b):
    L = np.asarray(L, dtype=float); b = np.asarray(b, dtype=float)
    return b / np.diag(L)

def backward(U, y):
    U = np.asarray(U, dtype=float); y = np.asarray(y, dtype=float)
    return y / np.diag(U)
```
```python solution
def forward(L, b):
    L = np.asarray(L, dtype=float); b = np.asarray(b, dtype=float)
    n = len(b)
    y = np.zeros(n)
    for i in range(n):
        y[i] = (b[i] - L[i, :i] @ y[:i]) / L[i, i]
    return y

def backward(U, y):
    U = np.asarray(U, dtype=float); y = np.asarray(y, dtype=float)
    n = len(y)
    x = np.zeros(n)
    for i in range(n - 1, -1, -1):
        x[i] = (y[i] - U[i, i + 1:] @ x[i + 1:]) / U[i, i]
    return x
```
```python test
assert "linalg" not in _source and "sla" not in _source, "Write the substitutions yourself."
_L = np.array([[1, 0, 0], [-1.5, 1, 0], [-1, 4, 1]])
_U = np.array([[2, 1, -1], [0, 0.5, 0.5], [0, 0, -1]])
_y = forward(_L, [8, -11, -3])
assert np.allclose(_y, [8, 1, 1]), "Forward substitution: y1 = 8, then y2 = -11 + 1.5*8 = 1, then y3 = -3 + 8 - 4 = 1."
assert np.allclose(backward(_U, _y), [2, 3, -1]), "Back substitution from the bottom: z = -1, y = 3, x = 2."
assert np.allclose(forward([[2, 0], [1, 4]], [4, 6]), [2, 1]), "A diagonal that is not 1: divide by it."
_A = np.array([[4.0, 3, 2], [8, 7, 9], [4, 6, 5]])
_Ls, _Us = lu_nopivot(_A)
assert np.allclose(backward(_Us, forward(_Ls, [1, 2, 3])), np.linalg.solve(_A, [1, 2, 3])), "Together they solve A x = b from its LU factors."
"SUCCESS: You solved a system from its triangular factors in about n squared steps."
```
Hint: In `forward`, go down the rows: subtract the already-known terms `L[i, :i] @ y[:i]` from `b[i]` and divide by `L[i, i]`. In `backward`, go up from the last row, using `U[i, i+1:] @ x[i+1:]`.
:::

::: challenge LU with partial pivoting [hard]
Write `plu(A)` returning `(P, L, U)` with P A = L U, using partial pivoting: at column k, swap in the row (at or below k) with the largest absolute entry in that column. When you swap rows k and p of U, also swap rows k and p of P, and swap the already-filled part of L (columns before k) in those rows. Raise `ValueError` if the best pivot is below 1e-12 (singular). Do not use SciPy or `np.linalg`.
```python starter
def plu(A):
    L, U = lu_nopivot(A)
    return np.eye(len(L)), L, U
```
```python solution
def plu(A):
    U = np.array(A, dtype=float)
    n = len(U)
    L = np.eye(n)
    P = np.eye(n)
    for k in range(n):
        p = k + int(np.argmax(np.abs(U[k:, k])))
        if abs(U[p, k]) < 1e-12:
            raise ValueError("singular matrix")
        if p != k:
            U[[k, p]] = U[[p, k]]
            P[[k, p]] = P[[p, k]]
            L[[k, p], :k] = L[[p, k], :k]
        for i in range(k + 1, n):
            L[i, k] = U[i, k] / U[k, k]
            U[i, k:] -= L[i, k] * U[k, k:]
    return P, L, U
```
```python test
assert "scipy" not in _source and "sla." not in _source and "linalg" not in _source, "Factor the matrix yourself."
_P, _L, _U = plu([[1e-20, 1], [1, 1]])
assert np.allclose(_P, [[0, 1], [1, 0]]), "The tiny pivot must be swapped away."
_A = np.array([[1.0, 2, 3], [4, 5, 6], [7, 8, 10]])
_P, _L, _U = plu(_A)
assert np.allclose(_P @ _A, _L @ _U), "P A must equal L U."
assert np.max(np.abs(np.tril(_L, -1))) <= 1 + 1e-12, "With partial pivoting every multiplier has absolute value at most 1."
assert np.allclose(np.tril(_U, -1), 0) and np.allclose(np.diag(_L), 1), "U upper-triangular, L with 1s on the diagonal."
_B = np.array([[2.0, 1, 1, 0], [4, 3, 3, 1], [8, 7, 9, 5], [6, 7, 9, 8]])
_P, _L, _U = plu(_B)
assert np.allclose(_P @ _B, _L @ _U), "On a 4x4 the earlier multipliers in L must move with their rows."
try:
    plu([[1, 2], [2, 4]])
except ValueError:
    pass
else:
    assert False, "A singular matrix has no usable pivot in its last column."
"SUCCESS: You built the stable factorisation every linear-algebra library uses."
```
Hint: Start with U = A, L = I, P = I. At column k find the largest entry at or below row k. If you swap rows k and p, swap them in U and in P, and swap `L[[k, p], :k]`, the part of L already filled. Then eliminate below the pivot, storing multipliers in L as before.
:::

## Reference: pivoting and LU

- Tiny pivots give huge multipliers that swamp other rows; the answer can be completely wrong.
- Partial pivoting: swap in the largest entry of the column; all multipliers satisfy |ℓ| ≤ 1.
- A = L U without swaps (L holds the multipliers); P A = L U with partial pivoting, for any invertible A.
- Solve with forward substitution (L y = P b) then back substitution (U x = y): about n² work per right-hand side after an n³/3 factorisation.
- det A = (−1)^(swaps) × product of U's diagonal.
- SciPy: `lu` returns A = P L U; `lu_factor` and `lu_solve` for reuse.

As a transfer task, factor the matrix [[0, 1], [1, 0]] with `plu` and predict P, L and U before running. The next lesson asks what elimination reveals about a system that is not square or not invertible: rank and the shape of the solution set.
