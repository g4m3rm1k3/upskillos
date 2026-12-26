# Sparse matrices

The matrices that come from grids, networks and finite-element models are enormous and almost entirely zero. The finite-difference matrix for a 1,000 × 1,000 grid has a million rows and a million columns, a trillion entries in all, yet only about five million of them are non-zero: each grid point is coupled only to its neighbours. Stored densely, it would need 8 terabytes; stored as a **sparse matrix**, keeping only the non-zero entries and their positions, it needs about 60 megabytes. The same holds for the link matrix of the web, the adjacency matrix of a social network, and the stiffness matrix of a bridge.

Sparsity changes everything about how such matrices are used. Multiplying by them costs time proportional to the number of non-zeros, not to the square of the size. Solving with them by elimination can fill in the zeros and destroy the advantage, unless the unknowns are ordered cleverly. And iterative methods, which only ever multiply by the matrix, become the tools of choice for the largest problems.

This lesson looks inside the compressed sparse row format, measures how storage and work scale, watches fill-in appear and disappear with reordering, solves a large Poisson problem with the conjugate gradient method, and speeds it up with a preconditioner.

Prerequisites: [finite differences for boundary problems](#/notebook-lab?lesson=math-finite-differences), [Gaussian elimination](#/notebook-lab?lesson=math-gaussian-elimination) and [conditioning and stability](#/notebook-lab?lesson=math-conditioning-and-stability). Run the demos in order: the first one imports the libraries the rest use.

## 1. Compressed sparse row storage

The simplest sparse format is a list of (row, column, value) triples, the **coordinate** (COO) format, convenient for building a matrix. For computing, the **compressed sparse row** (CSR) format is standard. It stores three arrays: data holds the non-zero values row by row; indices holds the column of each value; and indptr has one entry per row plus one, so that row i's values are data[indptr[i]:indptr[i+1]]. A matrix–vector product then walks once through the non-zeros, multiplying each by the matching entry of x and adding it to its row's total.

::: math
\[ (A\mathbf x)_i = \sum_{k = \text{indptr}[i]}^{\text{indptr}[i+1] - 1} \text{data}[k]\;x_{\text{indices}[k]}, \qquad \text{work} \propto \text{nnz}(A) \]
In code: build a small 5 × 5 matrix in COO form, convert to CSR, print its three arrays, and multiply by a vector by hand with them; then compare the memory of dense and CSR storage for the 2D five-point Laplacian on n × n grids.
:::

Predict before running: for a 1,000 × 1,000 grid, how many times less memory does CSR need than dense storage?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import sparse
from scipy.sparse import linalg as splinalg
from scipy.sparse.csgraph import reverse_cuthill_mckee

rows_ = [0, 0, 1, 1, 2, 2, 2, 3, 4, 4]
cols_ = [0, 3, 1, 2, 0, 2, 4, 3, 1, 4]
vals_ = [4.0, -1.0, 3.0, 2.0, -2.0, 5.0, 1.0, 6.0, 7.0, 8.0]
A = sparse.coo_matrix((vals_, (rows_, cols_)), shape=(5, 5)).tocsr()
print("dense form:"); print(A.toarray())
print(f"data    = {A.data}")
print(f"indices = {A.indices}")
print(f"indptr  = {A.indptr}")
x = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
y = np.zeros(5)
for i in range(5):
    for k in range(A.indptr[i], A.indptr[i + 1]):
        y[i] += A.data[k] * x[A.indices[k]]
print(f"hand-made product {y}; SciPy {A @ x}")
def lap2d(n):
    T = sparse.diags([-np.ones(n - 1), 2 * np.ones(n), -np.ones(n - 1)], [-1, 0, 1])
    I = sparse.identity(n)
    return (sparse.kron(I, T) + sparse.kron(T, I)).tocsr()
table = []
for n in (10, 100, 1000):
    L = lap2d(n) if n <= 100 else None
    N = n * n
    nnz = L.nnz if L is not None else 5 * N - 4 * n
    csr_bytes = nnz * (8 + 4) + (N + 1) * 4
    table.append({"grid": f"{n} x {n}", "unknowns N": N, "non-zeros": nnz, "dense memory": f"{8 * N * N / 1e9:.3g} GB",
                  "CSR memory": f"{csr_bytes / 1e6:.3g} MB", "ratio": f"{8 * N * N / csr_bytes:.0f}"})
print(pd.DataFrame(table).to_string(index=False))
```

```output
dense form:
[[ 4.  0.  0. -1.  0.]
 [ 0.  3.  2.  0.  0.]
 [-2.  0.  5.  0.  1.]
 [ 0.  0.  0.  6.  0.]
 [ 0.  7.  0.  0.  8.]]
data    = [ 4. -1.  3.  2. -2.  5.  1.  6.  7.  8.]
indices = [0 3 1 2 0 2 4 3 1 4]
indptr  = [ 0  2  4  7  8 10]
hand-made product [ 0. 12. 18. 24. 54.]; SciPy [ 0. 12. 18. 24. 54.]
       grid  unknowns N  non-zeros dense memory CSR memory  ratio
    10 x 10         100        460     8e-05 GB 0.00592 MB     14
  100 x 100       10000      49600       0.8 GB   0.635 MB   1259
1000 x 1000     1000000    4996000     8e+03 GB      64 MB 125094
```

The three CSR arrays describe the matrix completely: indptr = [0, 2, 4, 7, 8, 10] says row 0 owns entries 0–1, row 1 entries 2–3, row 2 entries 4–6, and so on, and the hand-written loop over them reproduces SciPy's product. For the 2D Laplacian the number of non-zeros is about 5N, so CSR memory grows linearly with the number of unknowns while dense memory grows with its square: for a 1,000 × 1,000 grid, 8 terabytes against 60 megabytes, a ratio of over a hundred thousand. Sparse storage is not an optimisation; for such problems it is the only possibility.

::: challenge A CSR matrix–vector product [easy]
Write `csr_matvec(indptr, indices, data, x)` returning the product A x for a matrix stored in CSR form, using a loop over rows and their stored entries.
```python starter
def csr_matvec(indptr, indices, data, x):
    n = len(indptr) - 1
    y = np.zeros(n)
    for k in range(len(data)):
        y[indices[k]] += data[k] * x[indices[k]]
    return y
```
```python solution
def csr_matvec(indptr, indices, data, x):
    n = len(indptr) - 1
    y = np.zeros(n)
    for i in range(n):
        for k in range(indptr[i], indptr[i + 1]):
            y[i] += data[k] * x[indices[k]]
    return y
```
```python test
_A = sparse.csr_matrix(np.array([[1.0, 0, 2], [0, 3, 0], [4, 0, 5]]))
assert np.allclose(csr_matvec(_A.indptr, _A.indices, _A.data, np.array([1.0, 1, 1])), [3, 3, 9]), "A 3 by 3 example."
_B = sparse.random(40, 40, density=0.1, format="csr", random_state=np.random.default_rng(1))
_x = np.random.default_rng(2).normal(size=40)
assert np.allclose(csr_matvec(_B.indptr, _B.indices, _B.data, _x), _B @ _x), "A random sparse matrix."
"SUCCESS: You multiplied in CSR form."
```
Hint: The row of entry k is not stored directly; it is the i for which indptr[i] ≤ k < indptr[i + 1], so loop over rows and their ranges.
:::

## 2. Fill-in and ordering

Gaussian elimination on a sparse matrix creates new non-zeros, called **fill-in**: subtracting a multiple of one row from another puts non-zeros wherever either row had them. How much fill appears depends dramatically on the order of the unknowns. The classic example is an **arrow matrix**: a diagonal plus a full first row and column. Eliminating the first unknown first combines it with every row, and the factors become completely dense. Numbering that unknown last instead, so the full row and column are at the bottom and right, produces no fill at all. Sparse direct solvers therefore reorder the unknowns before factorising, using heuristics such as minimum degree or nested dissection.

::: math
\[ \begin{pmatrix} \ast & \ast & \ast & \ast \\ \ast & \ast & & \\ \ast & & \ast & \\ \ast & & & \ast \end{pmatrix} \to \text{dense factors}, \qquad \begin{pmatrix} \ast & & & \ast \\ & \ast & & \ast \\ & & \ast & \ast \\ \ast & \ast & \ast & \ast \end{pmatrix} \to \text{no fill} \]
In code: LU factorise an arrow matrix of size 500 in both orders with SciPy's splu (natural ordering) and count the non-zeros in L and U; then factorise the 2D Laplacian on a 60 × 60 grid with natural, COLAMD and minimum-degree orderings; and show the bandwidth reduction of reverse Cuthill–McKee on a randomly numbered grid.
:::

Predict before running: for the arrow matrix with the full row first, how many non-zeros will L + U have, compared with about 1,500 in the matrix?

```python type
m = 500
arrow_first = sparse.lil_matrix((m, m))
arrow_first.setdiag(4.0 * np.ones(m))
arrow_first[0, :] = 1.0; arrow_first[:, 0] = 1.0; arrow_first[0, 0] = m
arrow_last = sparse.lil_matrix((m, m))
arrow_last.setdiag(4.0 * np.ones(m))
arrow_last[-1, :] = 1.0; arrow_last[:, -1] = 1.0; arrow_last[-1, -1] = m
for name, M in (("full row first", arrow_first), ("full row last", arrow_last)):
    lu = splinalg.splu(M.tocsc(), permc_spec="NATURAL", diag_pivot_thresh=0.0)
    print(f"arrow, {name}: nnz(A) = {M.nnz}, nnz(L) + nnz(U) = {lu.L.nnz + lu.U.nnz}")
L2 = lap2d(60).tocsc()
for spec in ("NATURAL", "COLAMD", "MMD_AT_PLUS_A"):
    lu = splinalg.splu(L2, permc_spec=spec)
    print(f"2D Laplacian 60 x 60 (N = 3600, nnz = {L2.nnz}), ordering {spec:13s}: nnz(L) + nnz(U) = {lu.L.nnz + lu.U.nnz}")
rng = np.random.default_rng(231)
perm = rng.permutation(L2.shape[0])
scrambled = L2[perm][:, perm].tocsr()
rcm = reverse_cuthill_mckee(scrambled, symmetric_mode=True)
back = scrambled[rcm][:, rcm]
band = lambda M: int(np.max(np.abs(M.tocoo().row - M.tocoo().col)))
print(f"bandwidth: natural grid order {band(L2)}, randomly numbered {band(scrambled)}, after reverse Cuthill-McKee {band(back)}")
```

```output
arrow, full row first: nnz(A) = 1498, nnz(L) + nnz(U) = 250500
arrow, full row last: nnz(A) = 1498, nnz(L) + nnz(U) = 1998
2D Laplacian 60 x 60 (N = 3600, nnz = 17760), ordering NATURAL      : nnz(L) + nnz(U) = 432118
2D Laplacian 60 x 60 (N = 3600, nnz = 17760), ordering COLAMD       : nnz(L) + nnz(U) = 179720
2D Laplacian 60 x 60 (N = 3600, nnz = 17760), ordering MMD_AT_PLUS_A: nnz(L) + nnz(U) = 108430
bandwidth: natural grid order 60, randomly numbered 3577, after reverse Cuthill-McKee 60
```

With the full row first, the factors of the arrow matrix are completely dense: 250,500 non-zeros from a matrix with 1,498, because eliminating the first unknown connects every other unknown to every other. With the full row last, L + U has essentially the same pattern as A, with no fill at all. For the 2D Laplacian, the natural row-by-row ordering fills in the whole band one grid row wide, about 430,000 non-zeros in the factors from 17,760 in A; COLAMD cuts that to 180,000 and minimum degree to 108,000, a factor of four. Reverse Cuthill–McKee recovers a narrow band from a randomly numbered grid. Ordering is invisible in the mathematics, since the solution is the same, but it can decide whether a factorisation fits in memory.

## 3. The conjugate gradient method

For the largest problems even well-ordered factorisations are too expensive, especially in three dimensions, and **iterative methods** take over. They need only products with the matrix. For symmetric positive definite matrices, the **conjugate gradient** (CG) method is the method of choice. It minimises the energy ½xᵀAx − bᵀx along a sequence of search directions that are A-conjugate (pᵢᵀAPⱼ = 0), so each step never undoes the progress of earlier ones. In exact arithmetic it would finish in N steps; in practice it reaches a useful accuracy in about √κ steps, where κ is the condition number. The simpler **Jacobi** iteration needs about κ steps.

::: math
\[ \alpha_k = \frac{\mathbf r_k^{\mathsf T}\mathbf r_k}{\mathbf p_k^{\mathsf T}A\mathbf p_k},\ \ \mathbf x_{k+1} = \mathbf x_k + \alpha_k\mathbf p_k,\ \ \mathbf r_{k+1} = \mathbf r_k - \alpha_kA\mathbf p_k,\ \ \mathbf p_{k+1} = \mathbf r_{k+1} + \frac{\mathbf r_{k+1}^{\mathsf T}\mathbf r_{k+1}}{\mathbf r_k^{\mathsf T}\mathbf r_k}\,\mathbf p_k \]
In code: CG written out in a few lines, run on the 2D Poisson problem for grids of 20², 40² and 80² unknowns until the residual falls by 10⁸; the number of iterations, the condition number, and its square root; and the number of Jacobi iterations for the same reduction on the smallest grid.
:::

Predict before running: when the grid is refined from 40 × 40 to 80 × 80, by roughly what factor will the number of CG iterations grow?

```python type
def cg(A, b, tol=1e-8, maxiter=10_000, M_inv=None):
    x = np.zeros_like(b); r = b.copy()
    z = M_inv(r) if M_inv else r
    p = z.copy(); rz = r @ z; b_norm = np.linalg.norm(b)
    for k in range(1, maxiter + 1):
        Ap = A @ p
        alpha = rz / (p @ Ap)
        x += alpha * p; r -= alpha * Ap
        if np.linalg.norm(r) < tol * b_norm:
            return x, k
        z = M_inv(r) if M_inv else r
        rz_new = r @ z
        p = z + (rz_new / rz) * p; rz = rz_new
    return x, maxiter
rows = []
for n in (20, 40, 80):
    A2 = lap2d(n)
    b = np.ones(n * n)
    x, its = cg(A2, b)
    lam_max = 8 * math.sin(n * math.pi / (2 * (n + 1))) ** 2
    lam_min = 8 * math.sin(math.pi / (2 * (n + 1))) ** 2
    rows.append({"grid": f"{n} x {n}", "unknowns": n * n, "CG iterations": its, "cond": round(lam_max / lam_min), "sqrt(cond)": round(math.sqrt(lam_max / lam_min), 1),
                 "residual check": f"{np.linalg.norm(A2 @ x - b) / np.linalg.norm(b):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
A20 = lap2d(20); b20 = np.ones(400); D = A20.diagonal()
xj = np.zeros(400); its_j = 0
while np.linalg.norm(b20 - A20 @ xj) > 1e-8 * np.linalg.norm(b20) and its_j < 100_000:
    xj = xj + (b20 - A20 @ xj) / D; its_j += 1
print(f"Jacobi on the 20 x 20 grid: {its_j} iterations for the same residual reduction")
```

```output
   grid  unknowns  CG iterations  cond  sqrt(cond) residual check
20 x 20       400             36   178        13.3        7.7e-09
40 x 40      1600             74   681        26.1        9.3e-09
80 x 80      6400            149  2658        51.6        9.7e-09
Jacobi on the 20 x 20 grid: 1626 iterations for the same residual reduction
```

CG's iteration count roughly doubles each time the grid is refined by a factor of 2, tracking √κ, because the condition number of the 2D Laplacian grows like the square of the number of points per side. On the 20 × 20 grid it needs 36 iterations, where Jacobi needs 1,626, roughly in proportion to κ rather than √κ. Each CG iteration costs one sparse matrix–vector product and a few vector operations, O(N) work, so the whole solve costs about O(N√κ). The final residuals confirm that each solution satisfies its system to the requested accuracy.

::: challenge Conjugate gradients [medium]
Write `conj_grad(A, b, tol, maxiter)` returning (x, iterations): the conjugate gradient method for a symmetric positive definite A (dense or sparse), starting from x = 0 and stopping when ‖r‖ < tol‖b‖.
```python starter
def conj_grad(A, b, tol, maxiter):
    x = np.zeros_like(b, dtype=float); r = b.astype(float).copy()
    for k in range(1, maxiter + 1):
        Ar = A @ r
        alpha = (r @ r) / (r @ Ar)
        x += alpha * r; r -= alpha * Ar
        if np.linalg.norm(r) < tol * np.linalg.norm(b):
            return x, k
    return x, maxiter
```
```python solution
def conj_grad(A, b, tol, maxiter):
    x = np.zeros_like(b, dtype=float); r = b.astype(float).copy(); p = r.copy(); rr = r @ r
    for k in range(1, maxiter + 1):
        Ap = A @ p
        alpha = rr / (p @ Ap)
        x += alpha * p; r -= alpha * Ap
        if np.linalg.norm(r) < tol * np.linalg.norm(b):
            return x, k
        rr_new = r @ r
        p = r + (rr_new / rr) * p; rr = rr_new
    return x, maxiter
```
```python test
_A = lap2d(30); _b = np.ones(900)
_x, _k = conj_grad(_A, _b, 1e-8, 2000)
assert np.linalg.norm(_A @ _x - _b) < 1e-7 * np.linalg.norm(_b), "Solves the 30 by 30 Poisson problem."
assert _k < 150, "Conjugate directions: far fewer iterations than steepest descent."
_M = np.diag([1.0, 2, 3, 4, 5])
_x2, _k2 = conj_grad(_M, np.ones(5), 1e-12, 100)
assert _k2 <= 5 and np.allclose(_x2, 1 / np.arange(1, 6)), "At most N steps in exact arithmetic (5 distinct eigenvalues)."
"SUCCESS: You implemented conjugate gradients."
```
Hint: Keep a separate search direction p; after each step make the new direction the new residual plus (rᵀr new / rᵀr old) times the old direction.
:::

## 4. Preconditioning

Since CG's iteration count grows like √κ, the way to speed it up is to solve an equivalent system with a smaller condition number. A **preconditioner** M is an approximation of A that is cheap to invert; CG is then applied, in effect, to M⁻¹A, whose eigenvalues are clustered near 1 if M is a good approximation. The simplest choice is the diagonal of A (Jacobi preconditioning), which helps when the diagonal varies a lot. A much stronger choice is an **incomplete factorisation**: an LU or Cholesky factorisation that throws away fill-in beyond some threshold, keeping the factors sparse but close to A. Each iteration then costs a little more, but far fewer iterations are needed.

::: math
\[ M \approx A,\quad M^{-1}\text{ cheap}; \qquad \text{preconditioned CG converges in about } \sqrt{\kappa(M^{-1}A)} \text{ iterations} \]
In code: a Poisson problem with a strongly varying coefficient (conductivity rising from 1 to about 900 across the domain) on an 80 × 80 grid; CG with no preconditioner, with the diagonal, and with an incomplete LU factorisation (spilu with drop tolerance 10⁻³), computed once without reordering or pivoting so that it stays symmetric, and once with SciPy's defaults; iterations and the number of non-zeros in the incomplete factors.
:::

Predict before running: will the diagonal preconditioner help more on this variable-coefficient problem than it would on the constant-coefficient one?

```python type
n = 80; N = n * n; h = 1 / (n + 1)
xg = h * np.arange(1, n + 1)
X, Y = np.meshgrid(xg, xg, indexing="ij")
kappa_field = 10 ** (3 * (X + Y) / 2)
kc = kappa_field.ravel()
def var_lap(n, kc):
    idx = np.arange(N).reshape(n, n)
    r, c, v = [], [], []
    for i in range(n):
        for j in range(n):
            p = idx[i, j]; diag = 0.0
            for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ii, jj = i + di, j + dj
                if 0 <= ii < n and 0 <= jj < n:
                    q = idx[ii, jj]; w = 0.5 * (kc[p] + kc[q])
                    r.append(p); c.append(q); v.append(-w); diag += w
                else:
                    diag += kc[p]
            r.append(p); c.append(p); v.append(diag)
    return sparse.csr_matrix((v, (r, c)), shape=(N, N))
Av = var_lap(n, kc)
b = np.ones(N)
_, it_none = cg(Av, b)
d = Av.diagonal()
_, it_diag = cg(Av, b, M_inv=lambda r: r / d)
ilu_pivot = splinalg.spilu(Av.tocsc(), drop_tol=1e-3, fill_factor=10)
_, it_pivot = cg(Av, b, M_inv=ilu_pivot.solve)
ilu = splinalg.spilu(Av.tocsc(), drop_tol=1e-3, fill_factor=10, permc_spec="NATURAL", diag_pivot_thresh=0.0)
_, it_ilu = cg(Av, b, M_inv=ilu.solve)
print(f"coefficient ranges from {kc.min():.0f} to {kc.max():.0f}; matrix non-zeros {Av.nnz}")
print(f"CG iterations: no preconditioner {it_none}, diagonal {it_diag}, incomplete LU without reordering {it_ilu} (factors hold {ilu.L.nnz + ilu.U.nnz} non-zeros)")
print(f"incomplete LU with SciPy's default reordering and pivoting: {it_pivot} iterations (10,000 means it never converged)")
Ac = lap2d(n)
_, c_none = cg(Ac, b)
dc = Ac.diagonal()
_, c_diag = cg(Ac, b, M_inv=lambda r: r / dc)
print(f"constant coefficient, same grid: no preconditioner {c_none}, diagonal {c_diag}")
```

```output
coefficient ranges from 1 to 918; matrix non-zeros 31680
CG iterations: no preconditioner 1641, diagonal 250, incomplete LU without reordering 16 (factors hold 214112 non-zeros)
incomplete LU with SciPy's default reordering and pivoting: 10000 iterations (10,000 means it never converged)
constant coefficient, same grid: no preconditioner 149, diagonal 149
```

On the variable-coefficient problem plain CG needs about 1,600 iterations, ten times as many as on the constant-coefficient grid, because the nearly thousandfold range of conductivity adds to the conditioning of the grid. Scaling by the diagonal removes most of that extra spread and cuts the count to 250; on the constant-coefficient problem, whose diagonal is the same everywhere, it changes nothing at all (149 both ways), since dividing by a constant does not change the spread of eigenvalues. The incomplete LU preconditioner, with factors about seven times denser than A, reduces the iterations to 16. But the same factorisation computed with SciPy's default reordering and pivoting never converges: CG requires a symmetric positive definite preconditioner, and pivoting destroys the symmetry. Good preconditioners, chosen to respect the method's assumptions, from incomplete Cholesky factorisations to multigrid, are what make iterative solvers practical for problems with millions or billions of unknowns.

## 5. Matrix-free methods

Because CG and its relatives only need products Av, the matrix need not be stored at all: a function that computes Av from v is enough. This **matrix-free** approach saves memory and is natural when the matrix is an operator applied by a stencil, a simulation or a fast transform. SciPy's LinearOperator wraps such a function so that iterative solvers can use it. The demo applies the five-point Laplacian directly as a stencil on a 2D array and solves the Poisson problem on a 300 × 300 grid, 90,000 unknowns, without ever building the matrix.

::: math
\[ (A\mathbf u)_{ij} = 4u_{ij} - u_{i-1,j} - u_{i+1,j} - u_{i,j-1} - u_{i,j+1} \quad (u = 0 \text{ outside the grid}) \]
In code: a stencil function applied to a 300 × 300 array, wrapped in a LinearOperator; SciPy's cg solves Au = h²·1 (the Poisson problem −Δu = 1 on the unit square); the number of iterations counted with a callback; the maximum of the solution compared with the known value 0.0737 for the unit square; and the memory a dense matrix would have needed.
:::

Predict before running: how many megabytes does the matrix-free solve need for the operator itself?

```python type
n = 300; N = n * n; h = 1 / (n + 1)
def stencil(v):
    u = v.reshape(n, n)
    out = 4 * u
    out[1:, :] -= u[:-1, :]; out[:-1, :] -= u[1:, :]
    out[:, 1:] -= u[:, :-1]; out[:, :-1] -= u[:, 1:]
    return out.ravel()
op = splinalg.LinearOperator((N, N), matvec=stencil, dtype=float)
count = {"its": 0}
def cb(xk):
    count["its"] += 1
try:
    sol, info = splinalg.cg(op, h * h * np.ones(N), rtol=1e-8, maxiter=5000, callback=cb)
except TypeError:
    sol, info = splinalg.cg(op, h * h * np.ones(N), tol=1e-8, maxiter=5000, callback=cb)
print(f"{N} unknowns, matrix-free CG: {count['its']} iterations, info {info}")
print(f"maximum of u: {sol.max():.5f} (known value for -Laplacian u = 1 on the unit square: 0.07367)")
print(f"memory for the operator: none beyond a few vectors of {N * 8 / 1e6:.1f} MB each; a dense matrix would need {8 * N * N / 1e9:.0f} GB, CSR about {(5 * N * 12 + N * 4) / 1e6:.1f} MB")
```

```output
90000 unknowns, matrix-free CG: 550 iterations, info 0
maximum of u: 0.07367 (known value for -Laplacian u = 1 on the unit square: 0.07367)
memory for the operator: none beyond a few vectors of 0.7 MB each; a dense matrix would need 65 GB, CSR about 5.8 MB
```

Matrix-free CG solves the 90,000-unknown Poisson problem in 550 iterations, each a stencil applied to the grid, and the maximum of the solution, about 0.0737, matches the known value for −Δu = 1 on the unit square. The operator needs no storage at all beyond the vectors CG keeps (each 0.7 MB), where a dense matrix would need 65 gigabytes and even CSR about 6 MB. The same structure underlies large simulation codes and machine-learning solvers: describe the operator by what it does to a vector, and let a Krylov method such as CG, GMRES or BiCGSTAB do the rest.

## Reference: sparse matrices

- CSR stores data, indices and indptr; matvec costs O(nnz).
- 2D five-point Laplacian: about 5N non-zeros; dense storage is impossible at scale.
- Fill-in during elimination depends on ordering (arrow matrix); use COLAMD, minimum degree, nested dissection; RCM reduces bandwidth.
- Conjugate gradients for SPD systems: about √κ iterations; Jacobi about κ.
- Preconditioners (diagonal, incomplete LU/Cholesky, multigrid) cluster eigenvalues and cut iterations.
- Matrix-free: LinearOperator with a matvec function; no matrix storage at all.

As a transfer task, build the sparse adjacency matrix of a random graph with 100,000 nodes and average degree 10, compute PageRank by power iteration using only sparse products, and compare the memory and the work per iteration with a dense approach. Then solve the 3D Poisson problem on a 50 × 50 × 50 grid with CG, with and without an incomplete factorisation preconditioner. The next lesson studies the iterations x ← g(x) that underlie many numerical methods: fixed-point iteration and convergence.
