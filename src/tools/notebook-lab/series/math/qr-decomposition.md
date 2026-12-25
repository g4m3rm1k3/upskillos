# QR decomposition

The [previous lesson](#/notebook-lab?lesson=math-least-squares) ended with a warning: the normal equations square the condition number, and a polynomial fit lost most of its digits because of it. The fix is to factor the matrix A itself into an orthogonal part Q and a triangular part R. Orthogonal matrices never magnify errors and triangular systems are solved by simple back substitution, so A = QR gives least squares without the squaring. The same factorisation, applied over and over, is also how libraries compute eigenvalues.

[Gram–Schmidt](#/notebook-lab?lesson=math-orthogonality) already produced a QR factorisation without naming it. This lesson makes it explicit, uses it for accurate least squares, then builds QR the way libraries do, with **Householder reflections**, and one entry at a time with **Givens rotations**. It ends with the QR algorithm, the method behind `np.linalg.eig`.

Prerequisites: [orthogonality and Gram–Schmidt](#/notebook-lab?lesson=math-orthogonality), [least squares](#/notebook-lab?lesson=math-least-squares) and [eigenvalues](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. A = QR

Run Gram–Schmidt on the columns a₁, …, aₙ of an m × n matrix A with independent columns. Each aⱼ is a combination of q₁, …, qⱼ only, with coefficients rᵢⱼ = qᵢ · aⱼ for i < j and rⱼⱼ = the length of the perpendicular part. Collect the q's as the columns of Q (m × n, orthonormal columns) and the coefficients in R (n × n, upper triangular, with positive diagonal). Then A = QR.

That is the **reduced** QR factorisation. The **full** version extends Q to a square m × m orthogonal matrix, adding m − n further orthonormal columns that span the left null space, and pads R with zero rows below. The extra columns are exactly the directions least-squares residuals live in. NumPy's `qr` gives the reduced form by default and the full form with `mode="complete"`.

::: math
\[ A = QR, \qquad Q^{\mathsf T}Q = I_n, \qquad R = \begin{pmatrix} r_{11} & r_{12} & \cdots \\ 0 & r_{22} & \cdots \\ \vdots & & \ddots \end{pmatrix}, \qquad r_{ij} = \mathbf q_i\cdot\mathbf a_j \]
- Reduced: Q is m × n, R is n × n. Full: Q is m × m, R is m × n with zeros below row n.
In code: factor a 4 × 2 matrix in both modes, check the shapes, that R = QᵀA, and that the extra columns of the full Q are perpendicular to A's columns.
:::

Predict before running: in the full factorisation of a 4 × 2 matrix, what shape is Q?

```python type
import math
import numpy as np
import scipy.linalg as sla
np.set_printoptions(suppress=True, precision=4)

A = np.array([[1.0, 1.0], [1.0, 2.0], [1.0, 3.0], [1.0, 4.0]])
Qr, Rr = np.linalg.qr(A)
Qf, Rf = np.linalg.qr(A, mode="complete")
print("reduced:", Qr.shape, Rr.shape, " full:", Qf.shape, Rf.shape)
print("R =\n", Rr)
print("R equals Q^T A:", np.allclose(Rr, Qr.T @ A), "  QR = A:", np.allclose(Qr @ Rr, A))
print("extra columns of the full Q, dotted with A's columns:\n", (Qf[:, 2:].T @ A).round(12))
```

```output
reduced: (4, 2) (2, 2)  full: (4, 4) (4, 2)
R =
 [[-2.     -5.    ]
 [ 0.     -2.2361]]
R equals Q^T A: True   QR = A: True
extra columns of the full Q, dotted with A's columns:
 [[-0.  0.]
 [-0.  0.]]
```

The reduced factorisation has Q of shape 4 × 2 and R of shape 2 × 2; the full one has a square 4 × 4 Q and a 4 × 2 R whose last two rows are zero. R equals QᵀA and is upper triangular. NumPy chooses signs that make R's diagonal negative here; flipping the sign of a column of Q and the matching row of R gives the same product, so both choices are valid. The two extra columns of the full Q are perpendicular to both columns of A: they span the left null space.

## 2. Least squares with QR

Substitute A = QR into the normal equations: RᵀQᵀQR x = RᵀQᵀb. Since QᵀQ = I and Rᵀ is invertible, this simplifies to R x = Qᵀb. No AᵀA is ever formed. Computing Qᵀb is multiplication by an orthogonal matrix, which does not magnify errors, and R x = Qᵀb is triangular, so it is solved by back substitution from the last row up.

Geometrically, Qᵀb gives b's coordinates along the orthonormal basis of the column space, and R converts those coordinates back into coefficients of A's original columns. The condition number of R equals that of A, not its square, so the method loses only about log₁₀ cond(A) digits. This is how `np.linalg.lstsq`'s relatives work in practice (NumPy's own uses the SVD, which costs a little more).

::: math
\[ A^{\mathsf T}A\mathbf x = A^{\mathsf T}\mathbf b \;\Rightarrow\; R^{\mathsf T}R\mathbf x = R^{\mathsf T}Q^{\mathsf T}\mathbf b \;\Rightarrow\; R\mathbf x = Q^{\mathsf T}\mathbf b, \qquad \operatorname{cond}(R) = \operatorname{cond}(A) \]
- Back substitution: \( x_n = \frac{(Q^{\mathsf T}\mathbf b)_n}{r_{nn}} \), then each earlier xᵢ from the rows below.
In code: repeat the degree-10 polynomial fit from the last lesson, comparing the coefficient errors of the normal equations, QR with back substitution, and `lstsq`.
:::

Predict before running: will QR be closer to the normal equations or to `lstsq`?

```python type
xp = np.linspace(0, 1, 50)
Ap = np.vander(xp, 11, increasing=True)
c_true = np.ones(11); bp = Ap @ c_true
Q, R = np.linalg.qr(Ap)
c_qr = sla.solve_triangular(R, Q.T @ bp)
c_ne = np.linalg.solve(Ap.T @ Ap, Ap.T @ bp)
c_ls = np.linalg.lstsq(Ap, bp, rcond=None)[0]
print(f"cond(A) = {np.linalg.cond(Ap):.1e}, cond(R) = {np.linalg.cond(R):.1e}")
for name, c in [("normal equations", c_ne), ("QR", c_qr), ("lstsq", c_ls)]:
    print(f"{name:16s} coefficient error {np.max(np.abs(c - c_true)):.1e}")
```

```output
cond(A) = 2.0e+07, cond(R) = 2.0e+07
normal equations coefficient error 2.4e-02
QR               coefficient error 1.5e-09
lstsq            coefficient error 4.4e-10
```

R has the same condition number as A, about 2 × 10⁷, instead of its square. QR recovers the coefficients to about 10⁻⁹, close to `lstsq` and about ten million times better than the normal equations. The arithmetic cost of QR is about twice that of the normal equations for tall matrices, a price nearly always worth paying.

::: challenge Least squares by QR [easy]
Write `lstsq_qr(A, b)` that returns the least-squares solution of A x ≈ b using the reduced QR factorisation from `np.linalg.qr` and back substitution with `sla.solve_triangular`. Do not form AᵀA and do not call `lstsq`.
```python starter
def lstsq_qr(A, b):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float)
    Q, R = np.linalg.qr(A)
    return sla.solve_triangular(R, b)
```
```python solution
def lstsq_qr(A, b):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float)
    Q, R = np.linalg.qr(A)
    return sla.solve_triangular(R, Q.T @ b)
```
```python test
assert "lstsq(" not in _source and "A.T @ A" not in _source, "Use QR: no lstsq and no A^T A."
assert np.allclose(lstsq_qr(A, [6, 5, 7, 10]), np.linalg.lstsq(A, np.array([6.0, 5, 7, 10]), rcond=None)[0]), "Solve R x = Q^T b: the right-hand side needs Q^T."
assert np.max(np.abs(lstsq_qr(Ap, bp) - 1)) < 1e-6, "The ill-conditioned polynomial fit keeps its accuracy with QR."
"SUCCESS: You solved least squares with an orthogonal factorisation."
```
Hint: The starter solves R x = b, which only has the right shape when A is square. Multiply b by Qᵀ first.
:::

## 3. Householder reflections

Gram–Schmidt builds Q column by column and, as the last lesson showed, can lose orthogonality. Libraries instead build R by applying orthogonal matrices to A until it becomes upper triangular. The tool is the **Householder reflection** H = I − 2vvᵀ/(vᵀv), a mirror across the plane perpendicular to v. It is symmetric and orthogonal, H = Hᵀ = H⁻¹.

Given a column x, choose v = x − α e₁ with α = ±‖x‖. Then H reflects x onto α e₁: everything below the first entry becomes zero in one step. The sign is chosen opposite to x's first entry, α = −sign(x₁)‖x‖, so that x₁ − α never subtracts two nearly equal numbers. Apply one reflection to clear column 1 below the diagonal, a second to clear column 2 below the diagonal in the remaining rows, and so on: Hₙ ⋯ H₂H₁A = R, so A = (H₁H₂ ⋯ Hₙ)R and Q is the product of the reflections. Every step is exactly orthogonal, so Q stays orthogonal to machine precision regardless of conditioning.

::: math
\[ H = I - 2\frac{\mathbf v\mathbf v^{\mathsf T}}{\mathbf v^{\mathsf T}\mathbf v}, \qquad \mathbf v = \mathbf x - \alpha\mathbf e_1, \quad \alpha = -\operatorname{sign}(x_1)\|\mathbf x\| \;\Rightarrow\; H\mathbf x = \alpha\mathbf e_1 \]
- $H$ never needs forming: \( H\mathbf y = \mathbf y - 2\frac{\mathbf v\cdot\mathbf y}{\mathbf v\cdot\mathbf v}\mathbf v \) costs one dot product.
In code: reflect the vector (3, 4, 0, 12) onto a multiple of e₁, check that H is orthogonal, then apply the first Householder step to the 4 × 2 matrix A.
:::

Predict before running: x = (3, 4, 0, 12) has length 13. What is H x?

```python type
def householder_vector(x):
    x = np.asarray(x, dtype=float)
    alpha = -math.copysign(np.linalg.norm(x), x[0])
    v = x.copy(); v[0] -= alpha
    return v, alpha

x = np.array([3.0, 4.0, 0.0, 12.0])
v, alpha = householder_vector(x)
H = np.eye(4) - 2 * np.outer(v, v) / (v @ v)
print("v =", v, " alpha =", alpha)
print("H x =", H @ x)
print("H orthogonal:", np.allclose(H.T @ H, np.eye(4)), "  H symmetric:", np.allclose(H, H.T))
v1, _ = householder_vector(A[:, 0])
H1 = np.eye(4) - 2 * np.outer(v1, v1) / (v1 @ v1)
print("H1 A =\n", (H1 @ A).round(10))
```

```output
v = [16.  4.  0. 12.]  alpha = -13.0
H x = [-13.   0.   0.   0.]
H orthogonal: True   H symmetric: True
H1 A =
 [[-2. -5.]
 [ 0.  0.]
 [ 0.  1.]
 [ 0.  2.]]
```

With x₁ = 3 positive, α = −13, so v = (16, 4, 0, 12) and H x = (−13, 0, 0, 0): the whole vector has been rotated onto the first axis, keeping its length. H is symmetric and orthogonal. Applied to A, the first reflection clears column 1 below the top entry; a second reflection acting on rows 2 to 4 would clear column 2 below the diagonal and finish R. Its top-left entry, −2, matches NumPy's R from section 1, because NumPy uses Householder reflections too.

::: challenge Householder QR [hard]
Write `householder_qr(A)` returning (Q, R) for an m × n matrix with m ≥ n: the full m × m orthogonal Q and the m × n upper-triangular R with QR = A. For each column k, take the part of column k from row k down, build a Householder vector with α = −sign(x₁)‖x‖ (use +‖x‖ when x₁ = 0), and apply the reflection to rows k onward of R and to the matching columns of Q. Skip a column whose part below the diagonal is already zero. Do not use `np.linalg.qr`.
```python starter
def householder_qr(A):
    R = np.array(A, dtype=float)
    m, n = R.shape
    Q = np.eye(m)
    for k in range(n):
        x = R[k:, k]
        v = x.copy(); v[0] -= np.linalg.norm(x)
        H = np.eye(m - k) - 2 * np.outer(v, v) / (v @ v)
        R[k:, :] = H @ R[k:, :]
    return Q, R
```
```python solution
def householder_qr(A):
    R = np.array(A, dtype=float)
    m, n = R.shape
    Q = np.eye(m)
    for k in range(n):
        x = R[k:, k].copy()
        norm = np.linalg.norm(x)
        if norm == 0 or np.allclose(x[1:], 0):
            continue
        alpha = -math.copysign(norm, x[0]) if x[0] != 0 else norm
        v = x; v[0] -= alpha
        H = np.eye(m - k) - 2 * np.outer(v, v) / (v @ v)
        R[k:, :] = H @ R[k:, :]
        Q[:, k:] = Q[:, k:] @ H
    return Q, R
```
```python test
assert "qr(" not in _source.replace("householder_qr(", ""), "Build the factorisation from reflections, not np.linalg.qr."
_Q, _R = householder_qr(A)
assert _Q.shape == (4, 4) and _R.shape == (4, 2), "Return the full Q (m x m) and R (m x n)."
assert np.allclose(_Q.T @ _Q, np.eye(4)), "Q must be orthogonal: multiply Q on the right by each H."
assert np.allclose(_Q @ _R, A), "Q R must give back A."
assert np.allclose(np.tril(_R, -1), 0), "R must be upper triangular."
_H = 1.0 / (np.arange(8)[:, None] + np.arange(8)[None, :] + 1)
_Qh, _Rh = householder_qr(_H)
assert np.linalg.norm(_Qh.T @ _Qh - np.eye(8)) < 1e-13, "Householder stays orthogonal even for the Hilbert matrix."
_Qi, _Ri = householder_qr(np.eye(3))
assert np.allclose(_Qi @ _Ri, np.eye(3)), "Columns that are already reduced need no reflection: avoid dividing by zero."
"SUCCESS: You built QR from Householder reflections, the way libraries do."
```
Hint: The starter never updates Q, and its sign choice v₀ = x₁ − ‖x‖ divides by zero when x is already a positive multiple of e₁. Use α = −sign(x₁)‖x‖, skip columns that are already clear, and update `Q[:, k:] = Q[:, k:] @ H`.
:::

## 4. Givens rotations: one entry at a time

A Householder reflection clears a whole column at once. A **Givens rotation** clears a single entry: it rotates in the plane of two coordinates, i and j, by exactly the angle that sends the j-th entry to zero. With c = a/r and s = b/r, where r = √(a² + b²), the 2 × 2 rotation [[c, s], [−s, c]] sends (a, b) to (r, 0). Embedded in an identity matrix, it changes only rows i and j.

Givens rotations are the right tool when only a few entries need clearing, which happens with sparse matrices and when a factorisation must be updated. If a new measurement arrives, adding a row to A, you do not need to start again: append the row beneath R, and n Givens rotations sweep it back to triangular form, in about n² operations instead of the mn² a fresh factorisation costs. Real-time tracking and recursive least squares use exactly this update.

::: math
\[ G = \begin{pmatrix} c & s \\ -s & c\end{pmatrix}, \qquad c = \frac{a}{r},\; s = \frac{b}{r},\; r = \sqrt{a^2+b^2} \;\Rightarrow\; G\begin{pmatrix}a\\b\end{pmatrix} = \begin{pmatrix}r\\0\end{pmatrix} \]
- Acting on rows i and j of a larger matrix, G changes only those two rows.
In code: zero one entry with a Givens rotation, then add a new data row to a QR least-squares fit by Givens rotations and compare with refitting from scratch.
:::

Predict before running: to restore triangular form after appending one row to a 2-column R, how many rotations are needed?

```python type
def givens(a, b):
    r = math.hypot(a, b)
    return (1.0, 0.0) if r == 0 else (a / r, b / r)

c, s = givens(3.0, 4.0)
print("rotation sends (3, 4) to", (np.array([[c, s], [-s, c]]) @ [3.0, 4.0]).round(12))
bA = np.array([6.0, 5.0, 7.0, 10.0])
Q, R = np.linalg.qr(A)
Rb = np.column_stack([R, Q.T @ bA])
new_row, new_y = np.array([1.0, 5.0]), 12.0
M = np.vstack([Rb, np.append(new_row, new_y)])
rotations = 0
for k in range(2):
    c, s = givens(M[k, k], M[-1, k])
    rk, rl = M[k].copy(), M[-1].copy()
    M[k] = c * rk + s * rl; M[-1] = -s * rk + c * rl
    rotations += 1
x_updated = sla.solve_triangular(M[:2, :2], M[:2, 2])
x_fresh = np.linalg.lstsq(np.vstack([A, new_row]), np.append(bA, new_y), rcond=None)[0]
print(f"{rotations} rotations; updated fit {x_updated}, fresh fit {x_fresh}")
```

```output
rotation sends (3, 4) to [ 5. -0.]
2 rotations; updated fit [2.9 1.7], fresh fit [2.9 1.7]
```

The rotation with c = 0.6 and s = 0.8 sends (3, 4) to (5, 0). For the update, the right-hand side Qᵀb travels along as an extra column of R. Appending the new row and clearing its two entries takes two rotations, one per column, and the updated coefficients match a fresh least-squares fit on all five points. The old Q was never needed again: R and Qᵀb carry everything the fit requires.

## 5. The QR algorithm for eigenvalues

The [eigenvalues lesson](#/notebook-lab?lesson=math-eigenvalues) said libraries do not find eigenvalues as polynomial roots. Here is what they do instead. Factor A₀ = A as Q₀R₀, then multiply the factors in the other order: A₁ = R₀Q₀. Since R₀ = Q₀ᵀA₀, this is A₁ = Q₀ᵀA₀Q₀, a change of basis by an orthogonal matrix, so A₁ has the same eigenvalues as A. Repeat: Aₖ₊₁ = RₖQₖ.

For a matrix with real eigenvalues of distinct sizes, the iterates converge to an upper-triangular matrix with the eigenvalues on its diagonal, largest first. Below-diagonal entries shrink each step by ratios |λᵢ₊₁/λᵢ|, the same ratios as power iteration, because the QR algorithm is power iteration on all directions at once, kept orthogonal by the QR step. Production versions first reduce A to a nearly triangular form and use shifts to make convergence very fast, but the core is these two lines.

::: math
\[ A_k = Q_kR_k, \qquad A_{k+1} = R_kQ_k = Q_k^{\mathsf T}A_kQ_k \;\Rightarrow\; A_k \to \begin{pmatrix}\lambda_1 & * & * \\ 0 & \lambda_2 & * \\ 0 & 0 & \lambda_3\end{pmatrix} \]
- Every $A_k$ is similar to A, so all share the same eigenvalues. Below-diagonal entry (i+1, i) shrinks like |λᵢ₊₁/λᵢ|ᵏ.
In code: run 60 unshifted QR steps on a symmetric 4 × 4 matrix, printing the diagonal and the largest below-diagonal entry, and compare with `eigvalsh`.
:::

Predict before running: the eigenvalues here turn out to be well separated except for two whose ratio is about 0.8. Which below-diagonal entry will be slowest to vanish?

```python type
S = np.array([[6.0, 2.0, 1.0, 0.0], [2.0, 5.0, 1.0, 1.0], [1.0, 1.0, 4.0, 1.0], [0.0, 1.0, 1.0, 2.0]])
Ak = S.copy()
for k in range(1, 61):
    Qk, Rk = np.linalg.qr(Ak)
    Ak = Rk @ Qk
    if k in (1, 5, 20, 60):
        sub = np.abs(np.diag(Ak, -1))
        print(f"step {k:2d}: diagonal {np.diag(Ak).round(6)}, below-diagonal entries {sub.round(8)}")
print("eigvalsh:", np.sort(np.linalg.eigvalsh(S))[::-1].round(6))
```

```output
step  1: diagonal [7.414634 4.354908 3.797099 1.433359], below-diagonal entries [1.52216984 0.65502369 0.28534289]
step  5: diagonal [8.187635 4.034769 3.41272  1.364875], below-diagonal entries [0.11780261 0.26920643 0.00104404]
step 20: diagonal [8.191159 4.131514 3.31246  1.364866], below-diagonal entries [4.110000e-06 1.110616e-02 0.000000e+00]
step 60: diagonal [8.191159 4.131665 3.31231  1.364866], below-diagonal entries [0.00e+00 1.61e-06 0.00e+00]
eigvalsh: [8.191159 4.131665 3.31231  1.364866]
```

The diagonal settles on the eigenvalues, largest first, matching `eigvalsh` to six decimals by step 60. The three below-diagonal entries shrink at different rates: the slowest is the one between the two eigenvalues whose ratio is closest to 1, exactly as the power-iteration picture predicts. A shifted version would finish in a handful of steps, which is why `np.linalg.eig` is fast.

::: challenge The QR algorithm [medium]
Write `qr_eigenvalues(A, steps=500, tol=1e-10)` that runs the unshifted QR algorithm, Aₖ₊₁ = RₖQₖ with `np.linalg.qr`, until every entry below the diagonal is smaller than `tol` in absolute value or `steps` is reached, and returns the diagonal sorted from largest to smallest as a NumPy array. Assume A has real eigenvalues of distinct sizes. Do not call NumPy's eigenvalue routines.
```python starter
def qr_eigenvalues(A, steps=500, tol=1e-10):
    Ak = np.array(A, dtype=float)
    for _ in range(steps):
        Q, R = np.linalg.qr(Ak)
        Ak = Q @ R
    return np.sort(np.diag(Ak))[::-1]
```
```python solution
def qr_eigenvalues(A, steps=500, tol=1e-10):
    Ak = np.array(A, dtype=float)
    for _ in range(steps):
        Q, R = np.linalg.qr(Ak)
        Ak = R @ Q
        if np.max(np.abs(np.tril(Ak, -1))) < tol:
            break
    return np.sort(np.diag(Ak))[::-1]
```
```python test
assert "eig" not in _source.replace("qr_eigenvalues", ""), "Iterate QR steps; do not call an eigenvalue routine."
assert np.allclose(qr_eigenvalues(S), np.sort(np.linalg.eigvalsh(S))[::-1], atol=1e-8), "Multiply the factors in reverse order, R @ Q: Q @ R just gives back A_k."
assert np.allclose(qr_eigenvalues([[1, 2], [3, 2]]), [4, -1], atol=1e-8), "Works for non-symmetric matrices with real eigenvalues too."
assert np.allclose(qr_eigenvalues(np.diag([3.0, 1.0, 2.0])), [3, 2, 1]), "A diagonal matrix is already converged."
"SUCCESS: You computed eigenvalues the way libraries do, with repeated QR steps."
```
Hint: Q @ R reassembles Aₖ unchanged. The algorithm multiplies in the opposite order, R @ Q. Use `np.tril(Ak, -1)` to get the entries below the diagonal for the stopping test.
:::

## Reference: QR decomposition

- A = QR: Q has orthonormal columns, R is upper triangular; rᵢⱼ = qᵢ · aⱼ. Reduced (m × n Q) or full (m × m Q).
- Least squares: R x = Qᵀb by back substitution; cond(R) = cond(A), no squaring.
- Householder: H = I − 2vvᵀ/vᵀv with v = x − αe₁, α = −sign(x₁)‖x‖; clears a column per step; Q orthogonal to machine precision.
- Givens: rotate two rows to clear one entry; ideal for sparse matrices and for adding rows to a fit.
- QR algorithm: Aₖ₊₁ = RₖQₖ converges to triangular with the eigenvalues on the diagonal.

As a transfer task, fit a circle x² + y² + Dx + Ey + F = 0 to twenty noisy points on a circle of radius 3 centred at (1, −2), by least squares in the unknowns D, E, F using your `lstsq_qr`, and recover the centre and radius from them. The next lesson generalises the idea of orthogonal factorisation to every matrix: the singular value decomposition.
