# Inverse matrices, and why to avoid them

A matrix that moves points can often be undone: the inverse matrix A⁻¹ sends every output back to where it came from. On paper the inverse looks like the natural way to solve A x = b: compute A⁻¹, then x = A⁻¹ b. Numerical analysts have a saying about that: if you find yourself computing an inverse, you are probably doing something wrong. This lesson explains both halves. It covers what an inverse is and when one exists, how inverses combine, and three concrete reasons to solve instead of invert: cost, accuracy and memory. It ends with the cases where an inverse really is the right tool, and with a trick for updating one cheaply.

You have seen the 2 × 2 inverse formula in [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points) and computed inverses by Gauss–Jordan on [A | I] in [Gaussian elimination](#/notebook-lab?lesson=math-gaussian-elimination). Prerequisites: [pivoting and LU decomposition](#/notebook-lab?lesson=math-pivoting-and-lu) and [determinants](#/notebook-lab?lesson=math-determinants). Run the demos in order: the first one imports the libraries the rest use.

## 1. What an inverse is, and how inverses combine

The inverse of a square matrix A is the matrix A⁻¹ with A⁻¹A = I and AA⁻¹ = I. It exists exactly when A does not flatten space: when the determinant is nonzero, the rank is n, the null space contains only the zero vector, and A x = b has exactly one solution for every b. Those are all the same condition, collected over the last few lessons. A matrix without an inverse is called **singular**.

The most useful rule is the order of a product's inverse. If you put on socks and then shoes, you undo it by taking off the shoes first. In the same way, applying B and then A is undone by undoing A first: (AB)⁻¹ = B⁻¹A⁻¹, with the order reversed. Similarly the inverse of a transpose is the transpose of the inverse, and the determinant of the inverse is 1/det A, because the inverse must shrink areas by exactly the factor A grew them.

::: math
\[ A^{-1}A = AA^{-1} = I, \qquad (AB)^{-1} = B^{-1}A^{-1}, \qquad (A^{\mathsf T})^{-1} = (A^{-1})^{\mathsf T}, \qquad \det A^{-1} = \frac{1}{\det A} \]
- For 2 × 2: \( \begin{pmatrix} a & b \\ c & d\end{pmatrix}^{-1} = \frac{1}{ad-bc}\begin{pmatrix} d & -b \\ -c & a\end{pmatrix} \), which needs ad − bc ≠ 0.
In code: invert a rotation-and-scale pair, check that (AB)⁻¹ needs the reversed order, and see NumPy refuse a singular matrix.
:::

Predict before running: is (AB)⁻¹ equal to A⁻¹B⁻¹ here? A scales x by 2; B rotates by 90°.

```python type
import math
import time
import numpy as np
import scipy.linalg as sla
np.set_printoptions(suppress=True, precision=4)

A = np.array([[2.0, 0.0], [0.0, 1.0]])
B = np.array([[0.0, -1.0], [1.0, 0.0]])
inv = np.linalg.inv
print("(AB)^-1 =\n", inv(A @ B))
print("B^-1 A^-1 =\n", inv(B) @ inv(A))
print("A^-1 B^-1 =\n", inv(A) @ inv(B))
print("det A =", np.linalg.det(A), " det A^-1 =", np.linalg.det(inv(A)))
try:
    inv(np.array([[1.0, 2.0], [2.0, 4.0]]))
except np.linalg.LinAlgError as e:
    print("singular matrix:", e)
```

```output
(AB)^-1 =
 [[ 0.   1. ]
 [-0.5  0. ]]
B^-1 A^-1 =
 [[ 0.   1. ]
 [-0.5  0. ]]
A^-1 B^-1 =
 [[ 0.   0.5]
 [-1.   0. ]]
det A = 2.0  det A^-1 = 0.5
```

(AB)⁻¹ matches B⁻¹A⁻¹ and not A⁻¹B⁻¹, because a scale along x and a rotation do not commute. The inverse of a scale by 2 has determinant 1/2. NumPy raises `LinAlgError` for the matrix whose second row is twice its first: elimination reaches a zero pivot that no row swap can fix.

## 2. Cost: an inverse is n systems in disguise

Computing A⁻¹ means solving A X = I: one LU factorisation followed by n pairs of triangular solves, one for each column of the identity. That costs about n³ multiplications, roughly three times the n³/3 of the factorisation alone. Then x = A⁻¹b costs another n² for the matrix–vector product. Solving A x = b directly costs the factorisation plus one pair of triangular solves, about n³/3 + n².

So inverting is about three times the work for a single right-hand side. With many right-hand sides the gap shrinks, but the right tool is still to keep the factors, as in [pivoting and LU](#/notebook-lab?lesson=math-pivoting-and-lu): factor once, then each new b costs n². The inverse buys nothing that the factors do not already give.

::: math
\[ \text{inverse: } \underbrace{\tfrac{n^3}{3}}_{\text{LU}} + \underbrace{n \cdot n^2}_{n \text{ column solves}} \approx n^3, \qquad \text{solve: } \tfrac{n^3}{3} + n^2 \]
- Many right-hand sides b₁, …, b_k: factor once (n³/3), then k triangular solves (k n²).
In code: time `inv(A) @ b` against `solve(A, b)` for a 1500 × 1500 matrix, and against reusing `lu_factor` for 50 right-hand sides.
:::

Predict before running: about how many times slower is inverting than solving for one right-hand side?

```python type
rng = np.random.default_rng(0)
n = 1500
M = rng.normal(size=(n, n)); b = rng.normal(size=n)
t0 = time.perf_counter(); x1 = np.linalg.inv(M) @ b; t1 = time.perf_counter()
x2 = np.linalg.solve(M, b); t2 = time.perf_counter()
print(f"inv then multiply: {t1 - t0:.3f} s;  solve: {t2 - t1:.3f} s;  ratio {(t1 - t0) / (t2 - t1):.1f}")
Bs = rng.normal(size=(n, 50))
t0 = time.perf_counter(); Minv = np.linalg.inv(M); X1 = Minv @ Bs; t1 = time.perf_counter()
fac = sla.lu_factor(M); X2 = sla.lu_solve(fac, Bs); t2 = time.perf_counter()
print(f"50 right-hand sides: inverse {t1 - t0:.3f} s;  factor once and reuse {t2 - t1:.3f} s")
print("same answers:", np.allclose(x1, x2), np.allclose(X1, X2))
```

The timings change from run to run and machine to machine, but inverting is usually two to four times slower than solving, as the operation counts predict. With 50 right-hand sides, factoring once and reusing the factors is still faster than building the inverse. The answers agree, so the extra time bought nothing.

## 3. Accuracy: the inverse adds its own error

Speed is the lesser problem. When A is badly conditioned, so that small changes in b cause large changes in x, every method loses accuracy, but computing x = A⁻¹b loses more. The computed inverse carries rounding errors in all n² of its entries, and multiplying by it mixes those errors with b. A backward-stable solve guarantees something precise: the computed x is the exact solution of a very slightly perturbed system, so its **residual** A x − b is tiny, about machine precision times the sizes involved. An inverse-based x has no such guarantee, and its residual can be many times larger.

The **Hilbert matrix**, with entries 1/(i + j + 1), is a classic badly conditioned matrix: its columns are nearly parallel. The demo builds b from a known x, then compares how far each method's answer is from the truth (the forward error) and how well it satisfies the equations (the residual).

::: math
\[ H_{ij} = \frac{1}{i+j+1}, \qquad \text{residual} = \frac{\|A\hat{\mathbf x} - \mathbf b\|}{\|A\|\,\|\hat{\mathbf x}\|}, \qquad \text{forward error} = \frac{\|\hat{\mathbf x} - \mathbf x\|}{\|\mathbf x\|} \]
- $\hat{\mathbf x}$: the computed answer. A backward-stable solve keeps the scaled residual near machine precision, about 10⁻¹⁶.
In code: for Hilbert matrices of size 6 to 12, compare the residual and forward error of `solve` against `inv(H) @ b`.
:::

Predict before running: which of the two error columns will both methods get badly wrong for n = 12?

```python type
def hilbert(n):
    i = np.arange(n)
    return 1.0 / (i[:, None] + i[None, :] + 1)

print(" n   condition   residual(solve)  residual(inv)   error(solve)  error(inv)")
for n in (6, 8, 10, 12):
    H = hilbert(n); x_true = np.ones(n); b = H @ x_true
    xs = np.linalg.solve(H, b); xi = np.linalg.inv(H) @ b
    scale = np.linalg.norm(H, 2)
    res = [np.linalg.norm(H @ x - b) / (scale * np.linalg.norm(x)) for x in (xs, xi)]
    err = [np.linalg.norm(x - x_true) / np.linalg.norm(x_true) for x in (xs, xi)]
    print(f"{n:2d}  {np.linalg.cond(H):10.1e}    {res[0]:10.1e}     {res[1]:10.1e}     {err[0]:10.1e}   {err[1]:10.1e}")
```

```output
 n   condition   residual(solve)  residual(inv)   error(solve)  error(inv)
 6     1.5e+07       6.3e-17        1.4e-10        3.1e-10      6.9e-10
 8     1.5e+10       9.3e-17        1.6e-08        2.3e-07      2.6e-06
10     1.6e+13       9.8e-17        2.0e-05        1.7e-04      4.1e-03
12     1.8e+16       1.2e-16        2.1e-03        1.8e-01      8.1e+00
```

The condition number grows by a factor of about 30 to 40 for each extra row, and for n = 12 it is about 1.8 × 10¹⁶, as bad as double precision allows. Both methods' forward errors grow with it, because no method can recover digits the problem itself destroys: at n = 12 even `solve` is 18% off. The difference is in the residual: `solve` stays near 10⁻¹⁶ for every size, while the inverse-based residual climbs from 10⁻¹⁰ to 2 × 10⁻³, so its answer does not even satisfy the equations it was meant to solve. Its forward error is worse too: at n = 12 it is off by a factor of 8, every digit wrong. [Condition numbers](#/notebook-lab?lesson=math-condition-numbers) explain the forward error in detail.

::: challenge Solve, do not invert [easy]
`fit_line(x, y)` should fit y ≈ c₀ + c₁x by least squares. The normal equations are (XᵀX) c = Xᵀy, where X has a column of ones and a column of x. The starter computes the inverse of XᵀX. Rewrite it to solve the 2 × 2 system with `np.linalg.solve` instead, and return c as a NumPy array [c₀, c₁]. Do not call `np.linalg.inv`.
```python starter
def fit_line(x, y):
    X = np.column_stack([np.ones(len(x)), x])
    return np.linalg.inv(X.T @ X) @ (X.T @ np.asarray(y, dtype=float))
```
```python solution
def fit_line(x, y):
    X = np.column_stack([np.ones(len(x)), x])
    return np.linalg.solve(X.T @ X, X.T @ np.asarray(y, dtype=float))
```
```python test
assert "inv(" not in _source, "Solve the normal equations without computing an inverse."
_c = fit_line([0, 1, 2, 3], [1, 3, 5, 7])
assert np.allclose(_c, [1, 2]), "Points on y = 1 + 2x give c = [1, 2]."
_c = fit_line([0, 1, 2], [0, 1, 1])
assert np.allclose(_c, [1 / 6, 0.5]), "Least squares through (0,0), (1,1), (2,1) is y = 1/6 + x/2."
"SUCCESS: You solved the system instead of building an inverse."
```
Hint: `np.linalg.solve(M, v)` returns the x with M x = v. Here M is X.T @ X and v is X.T @ y.
:::

## 4. Memory: inverses of sparse matrices are dense

Most large matrices in practice are **sparse**: nearly all their entries are zero. A heat-flow simulation on a rod of a million points gives a tridiagonal matrix, with each point coupled only to its two neighbours: about three million nonzero numbers. Its LU factors are also tridiagonal, so solving costs a few million operations and almost no memory.

Its inverse is completely dense. Physically, the inverse's column j is the temperature everywhere when you heat point j alone, and heat at one point warms every other point a little. A million-by-million dense matrix has 10¹² entries, eight terabytes of memory. The factors fit in a few megabytes. This is the decisive reason large solvers never form inverses: an inverse destroys the structure that makes the problem small.

::: math
\[ T = \begin{pmatrix} 2 & -1 & & \\ -1 & 2 & -1 & \\ & \ddots & \ddots & \ddots \\ & & -1 & 2 \end{pmatrix}, \qquad (T^{-1})_{ij} = \frac{\min(i,j)\,(n+1-\max(i,j))}{n+1} \quad (i, j = 1, \dots, n) \]
- Every entry of the inverse is positive: heat at any point warms every point.
In code: build T for n = 8, count nonzeros in T, its LU factor U and its inverse, check the inverse against the formula, and show the memory for a million points.
:::

Predict before running: how many of the 64 entries of T⁻¹ are zero?

```python type
n = 8
T = 2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)
P, L, U = sla.lu(T)
Tinv = np.linalg.inv(T)
count = lambda M: int(np.sum(np.abs(M) > 1e-12))
print(f"nonzeros: T {count(T)}, U {count(U)}, L {count(L)}, inverse {count(Tinv)} of {n * n}")
i = np.arange(1, n + 1)
formula = np.minimum.outer(i, i) * (n + 1 - np.maximum.outer(i, i)) / (n + 1)
print("inverse matches the formula:", np.allclose(Tinv, formula))
print("column 4 of the inverse (heat point 4 alone):", Tinv[:, 3])
N = 1_000_000
print(f"a million points: tridiagonal {3 * N * 8 / 1e6:.0f} MB, dense inverse {N * N * 8 / 1e12:.0f} TB")
```

```output
nonzeros: T 22, U 15, L 15, inverse 64 of 64
inverse matches the formula: True
column 4 of the inverse (heat point 4 alone): [0.55555556 1.11111111 1.66666667 2.22222222 1.77777778 1.33333333
 0.88888889 0.44444444]
a million points: tridiagonal 24 MB, dense inverse 8 TB
```

T has 22 nonzero entries, its factors stay within the three diagonals, and the inverse has all 64 filled in, every entry positive and matching the formula. Column 4 is a tent that peaks at point 4 and falls linearly to the ends, just as a rod held cold at both ends and heated at one point would look. For a million points the sparse matrix needs 24 MB and the inverse 8 TB.

## 5. When an inverse is the right answer

Sometimes the entries of the inverse are themselves what you want. In statistics, the inverse of a covariance matrix (the **precision matrix**) has a meaning: a zero entry says two variables are independent once the others are known. In least squares, the diagonal of (XᵀX)⁻¹ gives the variances of the fitted coefficients. For small fixed sizes, like the 4 × 4 matrices of 3D graphics, an explicit inverse is cheap and convenient. And some inverses cost nothing: a rotation's inverse is its transpose, and a diagonal matrix's inverse is the diagonal of reciprocals.

When an inverse is needed and the matrix changes slightly, you do not have to start again. The **Sherman–Morrison formula** updates A⁻¹ after a rank-one change A + u vᵀ, which changes one row, one column, or one entry, in about n² operations instead of n³. It is used in online learning, in Kalman filters and in the simplex method for linear programming.

::: math
\[ (A + \mathbf u\mathbf v^{\mathsf T})^{-1} = A^{-1} - \frac{A^{-1}\mathbf u\,\mathbf v^{\mathsf T}A^{-1}}{1 + \mathbf v^{\mathsf T}A^{-1}\mathbf u}, \qquad \text{valid when } 1 + \mathbf v^{\mathsf T}A^{-1}\mathbf u \neq 0 \]
- $\mathbf u, \mathbf v$: column vectors. $\mathbf u\mathbf v^{\mathsf T}$ is an n × n matrix of rank one. Changing entry (i, j) by δ uses u = δ eᵢ and v = eⱼ.
In code: check that a rotation's inverse is its transpose, then update an inverse after changing one entry and compare with recomputing it.
:::

Predict before running: if the denominator 1 + vᵀA⁻¹u is zero, what has happened to A + uvᵀ?

```python type
th = math.radians(30)
R = np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
print("rotation: inverse equals transpose:", np.allclose(np.linalg.inv(R), R.T))
rng = np.random.default_rng(1)
A5 = rng.normal(size=(5, 5)) + 5 * np.eye(5)
Ainv = np.linalg.inv(A5)
u = np.zeros(5); u[2] = 0.7          # add 0.7 to entry (2, 4)
v = np.zeros(5); v[4] = 1.0
Au = Ainv @ u; vA = v @ Ainv
updated = Ainv - np.outer(Au, vA) / (1 + v @ Au)
A5b = A5.copy(); A5b[2, 4] += 0.7
print("Sherman-Morrison matches recomputing:", np.allclose(updated, np.linalg.inv(A5b)))
print(f"largest difference: {np.max(np.abs(updated - np.linalg.inv(A5b))):.1e}")
```

```output
rotation: inverse equals transpose: True
Sherman-Morrison matches recomputing: True
largest difference: 5.6e-17
```

The rotation's inverse is its transpose: undoing a 30° turn is a −30° turn. The Sherman–Morrison update agrees with recomputing the inverse from scratch to better than 10⁻¹⁶, using only matrix–vector products. If the denominator is zero, the change has made the matrix singular, and there is no inverse to update.

::: challenge Sherman–Morrison update [hard]
Write `sm_update(Ainv, u, v)` that takes the inverse of A and returns the inverse of A + u vᵀ by the Sherman–Morrison formula, using only matrix–vector products, outer products and arithmetic. Do not call `np.linalg.inv` or `solve`. Raise `ValueError` if |1 + vᵀA⁻¹u| < 1e-12, because then A + u vᵀ is singular.
```python starter
def sm_update(Ainv, u, v):
    Au = Ainv @ u
    vA = v @ Ainv
    return Ainv - np.outer(Au, vA) / (v @ Au)
```
```python solution
def sm_update(Ainv, u, v):
    Ainv = np.asarray(Ainv, dtype=float)
    u = np.asarray(u, dtype=float); v = np.asarray(v, dtype=float)
    Au = Ainv @ u
    vA = v @ Ainv
    denom = 1.0 + v @ Au
    if abs(denom) < 1e-12:
        raise ValueError("the updated matrix is singular")
    return Ainv - np.outer(Au, vA) / denom
```
```python test
assert "inv(" not in _source and "solve(" not in _source, "Update with products only: no inverse or solve calls."
_rng = np.random.default_rng(7)
_A = _rng.normal(size=(6, 6)) + 6 * np.eye(6)
_u = _rng.normal(size=6); _v = _rng.normal(size=6)
assert np.allclose(sm_update(np.linalg.inv(_A), _u, _v), np.linalg.inv(_A + np.outer(_u, _v))), "The denominator is 1 + v.A^-1 u, not v.A^-1 u."
assert np.allclose(sm_update(np.eye(3), [0, 0, 1], [1, 0, 0]), np.linalg.inv(np.eye(3) + np.outer([0, 0, 1], [1, 0, 0]))), "Adding an off-diagonal 1 to the identity."
try:
    sm_update(np.eye(2), [-1, 0], [1, 0])
except ValueError:
    pass
else:
    assert False, "I - e1 e1^T has a zero diagonal entry: it is singular. Raise ValueError."
"SUCCESS: You updated an inverse in n^2 steps instead of recomputing it."
```
Hint: Compute Au = Ainv @ u and vA = v @ Ainv, then the denominator 1 + v @ Au. Check it before dividing.
:::

## Reference: inverse matrices

- A⁻¹ exists exactly when det A ≠ 0, the rank is n and the null space is {0}.
- (AB)⁻¹ = B⁻¹A⁻¹; (Aᵀ)⁻¹ = (A⁻¹)ᵀ; det A⁻¹ = 1/det A; orthogonal Q: Q⁻¹ = Qᵀ.
- Cost: inverting is about n³ against n³/3 + n² for solving; for many right-hand sides, factor once and reuse.
- Accuracy: `solve` has a tiny residual; `inv(A) @ b` can have a large one when A is badly conditioned.
- Memory: the inverse of a sparse matrix is usually dense.
- Use an inverse when its entries are the answer (precision matrix, coefficient variances) or the matrix is tiny; update with Sherman–Morrison after a rank-one change.

As a transfer task, use Sherman–Morrison to remove one data point from a least-squares fit: removing row xᵢ changes XᵀX by −xᵢxᵢᵀ. Check your updated coefficients against refitting without the point. The next lesson uses inverses to move between coordinate systems: change of basis.
