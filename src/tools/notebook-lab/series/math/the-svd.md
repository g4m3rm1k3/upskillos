# The singular value decomposition

Eigenvectors only work for square matrices, and even then only some of them: a defective matrix has too few, and a non-symmetric one can have eigenvectors that are nearly parallel. The **singular value decomposition** has none of these limits. Every matrix, of any shape, factors as A = UΣVᵀ, with U and V orthogonal and Σ diagonal with non-negative entries. It reveals a matrix's rank, its four fundamental subspaces, its size and its condition number, and it solves least-squares problems that every other method fails on.

You met the SVD in [compressing with the SVD](#/notebook-lab?lesson=math-compressing-with-the-svd): rotate, stretch, rotate, and a sum of rank-one pieces that compresses images. This lesson goes underneath. It derives the SVD from the symmetric eigenproblem, reads the four subspaces off it, builds the pseudoinverse for rank-deficient least squares, connects singular values to matrix norms and conditioning, and uses the SVD to find the best rotation aligning two clouds of points, a problem from robotics and chemistry.

Prerequisites: [diagonalisation](#/notebook-lab?lesson=math-diagonalisation), [least squares](#/notebook-lab?lesson=math-least-squares) and [QR decomposition](#/notebook-lab?lesson=math-qr-decomposition). Run the demos in order: the first one imports the libraries the rest use.

## 1. Where the SVD comes from

Take any m × n matrix A. The n × n matrix AᵀA is symmetric, so by the spectral theorem from [diagonalisation](#/notebook-lab?lesson=math-diagonalisation) it has orthonormal eigenvectors v₁, …, vₙ. Its eigenvalues are never negative, because vᵀAᵀAv = ‖Av‖² ≥ 0. Call them σ₁², …, σₙ², largest first. The σᵢ are the **singular values**.

Now look at where A sends the vᵢ. The images Avᵢ are perpendicular to each other, since Avᵢ · Avⱼ = vᵢᵀAᵀAvⱼ = σⱼ² vᵢ · vⱼ = 0 for i ≠ j, and Avᵢ has length σᵢ. So for each nonzero σᵢ, uᵢ = Avᵢ/σᵢ is a unit vector, and the u's are orthonormal. Then Avᵢ = σᵢuᵢ for every i, which in matrix form is AV = UΣ, so A = UΣVᵀ. A sends an orthonormal set of input directions to an orthonormal set of output directions, stretching each by its singular value.

::: math
\[ A^{\mathsf T}A\,\mathbf v_i = \sigma_i^2\mathbf v_i, \qquad \mathbf u_i = \frac{A\mathbf v_i}{\sigma_i}, \qquad A\mathbf v_i = \sigma_i\mathbf u_i, \qquad A = U\Sigma V^{\mathsf T} \]
- $\sigma_1 \ge \sigma_2 \ge \dots \ge 0$. $U$: m × m orthogonal; $V$: n × n orthogonal; $\Sigma$: m × n, diagonal.
In code: build the SVD of a 3 × 2 matrix from the eigenvectors of AᵀA, compare with `np.linalg.svd`, then see why libraries do not compute it this way.
:::

Predict before running: a singular value of 10⁻⁹ becomes an eigenvalue of 10⁻¹⁸ in AᵀA. Can double precision still see it next to a singular value of 1?

```python type
import math
import numpy as np
import scipy.linalg as sla
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

A = np.array([[3.0, 1.0], [1.0, 3.0], [1.0, 1.0]])
w, V = np.linalg.eigh(A.T @ A)
order = np.argsort(w)[::-1]; w = w[order]; V = V[:, order]
sig = np.sqrt(w)
U = (A @ V) / sig
print("singular values from A^T A:", sig, "  from svd:", np.linalg.svd(A, compute_uv=False))
print("U orthonormal:", np.allclose(U.T @ U, np.eye(2)), "  U diag(sig) V^T = A:", np.allclose(U @ np.diag(sig) @ V.T, A))
Bt = np.diag([1.0, 1e-9]) @ sla.qr(np.random.default_rng(0).normal(size=(2, 2)))[0]
print("true singular values 1 and 1e-9:")
print("  svd:", [f"{v:.6e}" for v in np.linalg.svd(Bt, compute_uv=False)])
print("  sqrt(eig(A^T A)):", [f"{v:.6e}" for v in np.sqrt(np.abs(np.linalg.eigvalsh(Bt.T @ Bt)))[::-1]])
```

```output
singular values from A^T A: [4.2426 2.    ]   from svd: [4.2426 2.    ]
U orthonormal: True   U diag(sig) V^T = A: True
true singular values 1 and 1e-9:
  svd: ['1.000000e+00', '1.000000e-09']
  sqrt(eig(A^T A)): ['1.000000e+00', '0.000000e+00']
```

The singular values from AᵀA, 4.24 and 2, match NumPy's, and the u's built from Avᵢ/σᵢ are orthonormal and rebuild A. But the route through AᵀA has the same flaw as the normal equations: squaring. A singular value of 10⁻⁹ becomes 10⁻¹⁸ in AᵀA, below the rounding error of the entry of size 1, and the computed value comes out as 0. Library SVD routines work on A directly, with Householder steps and a QR-like iteration, and recover 10⁻⁹ accurately.

## 2. Rank and the four subspaces

The SVD lays out all four fundamental subspaces from [null space and column space](#/notebook-lab?lesson=math-null-space-and-column-space) as orthonormal bases at once. If r singular values are nonzero, then r is the rank. The first r columns of U span the column space and the remaining m − r span the left null space. The first r columns of V span the row space and the remaining n − r span the null space: those v's are sent to zero, since Avᵢ = 0·uᵢ.

With measured data, singular values are never exactly zero; they are merely small. The **numerical rank** counts the singular values above a tolerance chosen from the data's accuracy, typically σ₁ times machine precision times the larger dimension (NumPy's default) or the noise level of the measurements. Elimination cannot make this judgement reliably, because rounding errors in pivots do not reflect how close the matrix is to lower rank. Singular values do: σᵣ₊₁ is exactly the distance from A to the nearest matrix of rank r.

::: math
\[ \operatorname{rank}A = \#\{\sigma_i > \text{tol}\}, \qquad \mathcal C(A) = \operatorname{span}(\mathbf u_1..\mathbf u_r), \quad \mathcal N(A) = \operatorname{span}(\mathbf v_{r+1}..\mathbf v_n), \qquad \min_{\operatorname{rank}B = r}\|A - B\|_2 = \sigma_{r+1} \]
- Default tolerance: \( \text{tol} = \sigma_1\cdot\max(m,n)\cdot\varepsilon \) with ε ≈ 2.2 × 10⁻¹⁶.
In code: build a 5 × 4 matrix of rank 2, add noise of size 10⁻⁸, and read the rank and the null space off the singular values.
:::

Predict before running: after adding noise of size 10⁻⁸, will `matrix_rank` with its default tolerance report 2 or 4?

```python type
rng = np.random.default_rng(1)
L = rng.normal(size=(5, 2)) @ rng.normal(size=(2, 4))
Ln = L + 1e-8 * rng.normal(size=(5, 4))
Uf, s, Vt = np.linalg.svd(Ln)
print("singular values:", [f"{v:.2e}" for v in s])
print("default rank:", np.linalg.matrix_rank(Ln), "  rank with tolerance 1e-6:", np.linalg.matrix_rank(Ln, tol=1e-6))
N = Vt[2:].T
print(f"largest entry of L: {np.abs(L).max():.2f};  L sends the last two v's to vectors of size {np.abs(L @ N).max():.1e}")
print("distance from Ln to the nearest rank-2 matrix:", f"{s[2]:.2e}")
```

```output
singular values: ['1.58e+00', '9.18e-01', '1.72e-08', '9.70e-09']
default rank: 4   rank with tolerance 1e-6: 2
largest entry of L: 0.76;  L sends the last two v's to vectors of size 1.4e-08
distance from Ln to the nearest rank-2 matrix: 1.72e-08
```

Two singular values are of normal size and two are around 10⁻⁸, the size of the noise. The default tolerance, near 10⁻¹⁵, is far smaller than the noise, so `matrix_rank` reports 4: strictly true, but meaningless for data accurate to 10⁻⁸. With a tolerance matched to the noise it reports 2, the true structure. The last two columns of V are the null space of the clean matrix to within the noise: L, whose largest entry is about 0.76, sends them to vectors of size about 10⁻⁸. And the third singular value is exactly how far the noisy matrix is from rank 2.

::: challenge Numerical rank [easy]
Write `numerical_rank(A, rel_tol=1e-10)` that returns the number of singular values of A larger than `rel_tol` times the largest singular value, as an `int`. Return 0 for a zero matrix. Compute the singular values with `np.linalg.svd(A, compute_uv=False)`; do not call `matrix_rank`.
```python starter
def numerical_rank(A, rel_tol=1e-10):
    s = np.linalg.svd(np.asarray(A, dtype=float), compute_uv=False)
    return int(np.sum(s > rel_tol))
```
```python solution
def numerical_rank(A, rel_tol=1e-10):
    s = np.linalg.svd(np.asarray(A, dtype=float), compute_uv=False)
    if s.size == 0 or s[0] == 0:
        return 0
    return int(np.sum(s > rel_tol * s[0]))
```
```python test
assert "matrix_rank" not in _source, "Count singular values yourself."
assert numerical_rank(L) == 2, "The clean rank-2 matrix."
assert numerical_rank(Ln, 1e-6) == 2, "With a tolerance above the noise, the noisy matrix has rank 2."
assert numerical_rank(1e-12 * L) == 2, "The tolerance must be relative to the largest singular value, or a tiny matrix looks like rank 0."
assert numerical_rank(np.zeros((3, 3))) == 0, "A zero matrix has rank 0."
assert isinstance(numerical_rank(np.eye(3)), int), "Return an int."
"SUCCESS: You measured rank with singular values."
```
Hint: Compare each singular value with rel_tol × s[0], not with rel_tol alone. Check for s[0] == 0 first.
:::

## 3. The pseudoinverse and rank-deficient least squares

When A's columns are dependent, least squares has infinitely many best solutions: add any null-space vector to one and the fit is unchanged. The normal equations break down because AᵀA is singular, and QR's R has a zero on its diagonal. The SVD handles it cleanly. Write b in the u-basis, divide each of the first r coordinates by its σᵢ, and set the coordinates along the null-space directions to zero. The result is the best solution with the smallest length, and the matrix that produces it is the **pseudoinverse** A⁺ = VΣ⁺Uᵀ, where Σ⁺ inverts the nonzero singular values and leaves the zeros.

Small but nonzero singular values cause a related problem. Dividing by σᵢ = 10⁻⁸ multiplies any noise in that direction by 10⁸. **Truncated SVD** treats singular values below a threshold as zero, trading a slightly worse fit for a far more stable answer. This is a form of regularisation, used in image deblurring, medical imaging and anywhere an inverse problem amplifies noise.

::: math
\[ A^+ = V\Sigma^+U^{\mathsf T}, \qquad \Sigma^+_{ii} = \begin{cases}1/\sigma_i & \sigma_i > \text{tol}\\ 0 & \text{otherwise}\end{cases}, \qquad \hat{\mathbf x} = A^+\mathbf b = \sum_{\sigma_i > \text{tol}}\frac{\mathbf u_i\cdot\mathbf b}{\sigma_i}\,\mathbf v_i \]
- $A^+\mathbf b$: among all least-squares solutions, the one of smallest length.
In code: fit a model with two identical columns, compare the pseudoinverse answer with another equally good answer, then show truncation stabilising a nearly singular fit.
:::

Predict before running: the model y ≈ c₁x + c₂x has two identical columns, and the data fit y = 4x. Which (c₁, c₂) does the pseudoinverse choose?

```python type
xd = np.array([1.0, 2.0, 3.0, 4.0])
Ad = np.column_stack([xd, xd]); yd = 4 * xd
xp = np.linalg.pinv(Ad) @ yd
print("pseudoinverse:", xp, " length", round(float(np.linalg.norm(xp)), 4))
other = np.array([4.0, 0.0])
print("another solution:", other, " same fit:", np.allclose(Ad @ other, Ad @ xp), " length", np.linalg.norm(other))
rng = np.random.default_rng(2)
An = np.column_stack([xd, xd + 1e-7 * rng.normal(size=4)])
yn = 4 * xd + 0.01 * rng.normal(size=4)
Un, sn, Vtn = np.linalg.svd(An, full_matrices=False)
print("singular values:", sn)
full = Vtn.T @ ((Un.T @ yn) / sn)
trunc = Vtn.T[:, :1] @ ((Un.T[:1] @ yn) / sn[:1])
print("all singular values:", full.round(2), "  truncated to one:", trunc.round(4))
```

```output
pseudoinverse: [2. 2.]  length 2.8284
another solution: [4. 0.]  same fit: True  length 4.0
singular values: [7.74596654e+00 9.35561154e-08]
all singular values: [-25214.97  25218.97]   truncated to one: [2.001 2.001]
```

The pseudoinverse chooses (2, 2): the fit 2x + 2x is as good as 4x + 0x, but (2, 2) has length 2.83 against 4. For the nearly identical columns, the second singular value is about 10⁻⁷. Dividing the measurement noise along that direction by it sends the coefficients to about −25,215 and +25,219, huge values of opposite sign that cancel each other in the fit. Truncating to one singular value gives (2.001, 2.001), the answer (2, 2) to within the noise: a stable, sensible answer.

## 4. Singular values measure size and sensitivity

How much can a matrix stretch a vector? The answer is σ₁: since A sends the unit sphere to an ellipsoid with semi-axes σ₁, …, σₙ, the longest image of a unit vector has length σ₁. That maximum stretch is the matrix's **2-norm**, ‖A‖₂ = σ₁. The smallest stretch, for a square invertible matrix, is σₙ, and the inverse's 2-norm is 1/σₙ. Another common size, the **Frobenius norm** √(Σ aᵢⱼ²), equals √(Σ σᵢ²), because orthogonal factors do not change sums of squares.

The ratio of largest to smallest stretch is the **condition number** cond(A) = σ₁/σₙ, which appeared in earlier lessons as a black box. A condition number of 10⁶ means some direction is stretched a million times more than another, so relative errors in b can grow by up to a million in x. The [condition numbers](#/notebook-lab?lesson=math-condition-numbers) lesson explores it fully; here, see it as the shape of the ellipse.

::: math
\[ \|A\|_2 = \max_{\|\mathbf x\|=1}\|A\mathbf x\| = \sigma_1, \qquad \|A\|_F = \sqrt{\textstyle\sum_{ij}a_{ij}^2} = \sqrt{\textstyle\sum_i\sigma_i^2}, \qquad \operatorname{cond}(A) = \frac{\sigma_1}{\sigma_n} \]
- The unit circle maps to an ellipse with semi-axes σ₁u₁ and σ₂u₂; the inputs that land on them are v₁ and v₂.
In code: send 2000 unit vectors through a 2 × 2 matrix, find the longest and shortest images, compare with the singular values and norms, and draw the circle, the ellipse and the singular vectors.
:::

Predict before running: which unit vector does the matrix stretch the most, and how is it related to V?

```python type
M = np.array([[2.0, 1.5], [0.5, 1.0]])
t = np.linspace(0, 2 * math.pi, 2000)
circle = np.vstack([np.cos(t), np.sin(t)]); img = M @ circle
lengths = np.linalg.norm(img, axis=0)
Um, sm, Vtm = np.linalg.svd(M)
print(f"longest image {lengths.max():.4f}, shortest {lengths.min():.4f};  singular values {sm.round(4)}")
print(f"input of the longest image: {circle[:, lengths.argmax()].round(3)}, v1 = {Vtm[0].round(3)}")
print(f"2-norm {np.linalg.norm(M, 2):.4f}, Frobenius {np.linalg.norm(M):.4f} = sqrt(sum sigma^2) {math.sqrt(np.sum(sm ** 2)):.4f}, cond {np.linalg.cond(M):.4f} = {sm[0] / sm[1]:.4f}")
fig, ax = plt.subplots(figsize=(5, 4))
ax.plot(*circle, color="gray"); ax.plot(*img)
for k in range(2):
    ax.annotate("", sm[k] * Um[:, k], (0, 0), arrowprops=dict(arrowstyle="->", lw=2))
    ax.annotate("", Vtm[k], (0, 0), arrowprops=dict(arrowstyle="->", color="gray"))
ax.set_aspect("equal")
plt.show()
```

```output
longest image 2.6992, shortest 0.4631;  singular values [2.6992 0.4631]
input of the longest image: [-0.755 -0.656], v1 = [-0.755 -0.655]
2-norm 2.6992, Frobenius 2.7386 = sqrt(sum sigma^2) 2.7386, cond 5.8284 = 5.8284
```

The longest image of a unit vector has length 2.6992, the first singular value, and the shortest 0.4631, the second. The vector stretched the most is v₁ (or its negative, which is stretched the same amount), and its image lies along u₁. The 2-norm is σ₁, the Frobenius norm 2.7386 is √(σ₁² + σ₂²), and the condition number, the ratio σ₁/σ₂, is about 5.83. In the plot, the gray arrows v₁ and v₂ on the circle map to the black semi-axes of the ellipse.

::: challenge Pseudoinverse solve with truncation [medium]
Write `pinv_solve(A, b, rel_tol=1e-10)` that returns the minimum-length least-squares solution, keeping only singular values larger than `rel_tol` times the largest. Use the reduced SVD (`full_matrices=False`), compute the coordinates uᵢ · b, divide the kept ones by σᵢ, and combine the matching vᵢ. Do not call `pinv` or `lstsq`.
```python starter
def pinv_solve(A, b, rel_tol=1e-10):
    U, s, Vt = np.linalg.svd(np.asarray(A, dtype=float), full_matrices=False)
    return Vt.T @ ((U.T @ np.asarray(b, dtype=float)) / s)
```
```python solution
def pinv_solve(A, b, rel_tol=1e-10):
    U, s, Vt = np.linalg.svd(np.asarray(A, dtype=float), full_matrices=False)
    keep = s > rel_tol * s[0]
    coords = U.T[keep] @ np.asarray(b, dtype=float)
    return Vt[keep].T @ (coords / s[keep])
```
```python test
assert "pinv" not in _source.replace("pinv_solve", "") and "lstsq" not in _source, "Build the solution from the SVD."
assert np.allclose(pinv_solve(Ad, yd), [2, 2]), "Identical columns: keep only nonzero singular values and get the shortest solution (2, 2)."
assert np.allclose(pinv_solve(A, [1, 2, 3]), np.linalg.lstsq(A, np.array([1.0, 2, 3]), rcond=None)[0]), "Full-rank least squares is unchanged."
assert np.allclose(pinv_solve(An, yn, 1e-4), trunc), "Truncation with a looser tolerance gives the stable answer from section 3."
assert np.allclose(pinv_solve(np.zeros((2, 2)) + np.diag([3.0, 0.0]), [6, 5]), [2, 0]), "A zero singular value contributes nothing."
"SUCCESS: You solved least squares with the pseudoinverse, safely past zero singular values."
```
Hint: The starter divides by every singular value, including zeros. Make a boolean mask `keep = s > rel_tol * s[0]` and use only those rows of Uᵀ and Vᵀ.
:::

## 5. Aligning two point clouds

A robot's depth camera sees a part on a table as a cloud of points. The robot also has the part's CAD model as points. To pick the part up, it needs the rotation and translation that best line the model up with what the camera sees. Chemists face the same problem when comparing two shapes of a molecule. It is called the **orthogonal Procrustes problem**, and the SVD solves it in three lines, a method known as the **Kabsch algorithm**.

Centre both clouds at their averages, which removes the translation. Form the 3 × 3 matrix H = Σ pᵢ qᵢᵀ from the centred model points pᵢ and observed points qᵢ, and take its SVD, H = UΣVᵀ. The best rotation is R = VUᵀ. One correction is needed: if det(VUᵀ) = −1, that is a reflection, not a rotation, so flip the sign of the last column of V first. The translation is then the observed centre minus R times the model centre. The SVD finds the orthogonal matrix that best matches H's directions, which is why it appears here.

::: math
\[ H = \sum_i \mathbf p_i\mathbf q_i^{\mathsf T} = U\Sigma V^{\mathsf T}, \qquad R = V\,\operatorname{diag}(1, 1, d)\,U^{\mathsf T}, \quad d = \operatorname{sign}\det(VU^{\mathsf T}), \qquad \mathbf t = \bar{\mathbf q} - R\bar{\mathbf p} \]
- $\mathbf p_i, \mathbf q_i$: the model and observed points after subtracting their centres $\bar{\mathbf p}, \bar{\mathbf q}$. R minimises \( \sum\|R\mathbf p_i + \mathbf t - \mathbf q_i^{\text{obs}}\|^2 \).
In code: rotate and shift a random cloud of 30 points, add noise of 0.01, recover the rotation and translation with the SVD, and report the angle error and the remaining distance per point.
:::

Predict before running: with noise of 0.01 on every point, roughly how big will the remaining distance per point be after alignment?

```python type
rng = np.random.default_rng(4)
model = rng.normal(size=(30, 3))
ax_ = np.array([1.0, 2.0, 2.0]) / 3; th = math.radians(40)
K = np.array([[0, -ax_[2], ax_[1]], [ax_[2], 0, -ax_[0]], [-ax_[1], ax_[0], 0]])
R_true = np.eye(3) + math.sin(th) * K + (1 - math.cos(th)) * K @ K
t_true = np.array([0.5, -1.0, 2.0])
obs = model @ R_true.T + t_true + 0.01 * rng.normal(size=(30, 3))
pc, qc = model.mean(axis=0), obs.mean(axis=0)
Hm = (model - pc).T @ (obs - qc)
Uh, sh, Vth = np.linalg.svd(Hm)
d = np.sign(np.linalg.det(Vth.T @ Uh.T))
R_est = Vth.T @ np.diag([1, 1, d]) @ Uh.T
t_est = qc - R_est @ pc
ang_err = math.degrees(math.acos(min(1.0, (np.trace(R_est.T @ R_true) - 1) / 2)))
rms = math.sqrt(np.mean(np.sum((model @ R_est.T + t_est - obs) ** 2, axis=1)))
print(f"angle error {ang_err:.3f} degrees; translation {t_est.round(3)} (true {t_true}); rms distance {rms:.4f}")
print("det R =", round(float(np.linalg.det(R_est)), 6))
```

```output
angle error 0.097 degrees; translation [ 0.502 -0.998  2.002] (true [ 0.5 -1.   2. ]); rms distance 0.0161
det R = 1.0
```

The recovered rotation is within 0.1° of the true 40° turn, and the translation matches to about two decimal places. The remaining root-mean-square distance per point is about 0.016, close to the √3 × 0.01 that noise of 0.01 in each of three coordinates produces by itself: the alignment has removed everything except the noise. The determinant is +1, a proper rotation.

::: challenge The Kabsch algorithm [hard]
Write `kabsch(P, Q)` where P and Q are n × 3 arrays of corresponding points. Return (R, t) with R a 3 × 3 rotation (determinant +1) and t a translation vector such that P @ R.T + t best matches Q in the least-squares sense. Centre both sets, form H = Pcᵀ Qc, take its SVD, apply the reflection correction, and compute t from the centres.
```python starter
def kabsch(P, Q):
    P = np.asarray(P, dtype=float); Q = np.asarray(Q, dtype=float)
    H = P.T @ Q
    U, s, Vt = np.linalg.svd(H)
    R = Vt.T @ U.T
    return R, Q.mean(axis=0) - P.mean(axis=0)
```
```python solution
def kabsch(P, Q):
    P = np.asarray(P, dtype=float); Q = np.asarray(Q, dtype=float)
    pc, qc = P.mean(axis=0), Q.mean(axis=0)
    H = (P - pc).T @ (Q - qc)
    U, s, Vt = np.linalg.svd(H)
    d = np.sign(np.linalg.det(Vt.T @ U.T))
    R = Vt.T @ np.diag([1.0, 1.0, d]) @ U.T
    return R, qc - R @ pc
```
```python test
_R, _t = kabsch(model, model @ R_true.T + t_true)
assert np.allclose(_R, R_true) and np.allclose(_t, t_true), "Exact data: centre both sets before forming H, and t = q_bar - R p_bar."
_R, _t = kabsch(model, obs)
assert np.allclose(_R, R_est) and np.allclose(_t, t_est), "The noisy example from section 5."
_flat = np.array([[1.0, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0.5, 0.5, 0.1]])
_mirror = _flat * np.array([1, 1, -1])
_R, _t = kabsch(_flat, _mirror)
assert math.isclose(np.linalg.det(_R), 1.0), "A mirror-image cloud tempts the SVD into a reflection: apply the det correction so R stays a rotation."
"SUCCESS: You aligned two point clouds with the SVD."
```
Hint: Subtract the centres before building H. After the SVD, compute d = sign(det(VUᵀ)) and use R = V diag(1, 1, d) Uᵀ. The translation is the observed centre minus R times the model centre.
:::

## Reference: the singular value decomposition

- Every m × n matrix: A = UΣVᵀ, U and V orthogonal, σ₁ ≥ σ₂ ≥ … ≥ 0. A vᵢ = σᵢuᵢ.
- σᵢ² are the eigenvalues of AᵀA, but compute the SVD from A directly to avoid squaring.
- Rank = number of σ above tolerance; U and V give orthonormal bases for all four subspaces; σᵣ₊₁ = distance to the nearest rank-r matrix.
- Pseudoinverse A⁺ = VΣ⁺Uᵀ: minimum-length least-squares solution; truncate small σ to stabilise noisy problems.
- ‖A‖₂ = σ₁, ‖A‖_F = √Σσᵢ², cond(A) = σ₁/σₙ.
- Kabsch: SVD of Σpᵢqᵢᵀ gives the best rotation, with a determinant correction.

As a transfer task, use truncated SVD to deblur a 1D signal: build a 100 × 100 blurring matrix whose rows are shifted Gaussian bumps, blur a step signal, add noise of 10⁻³, and compare reconstructions keeping 10, 30 and all singular values. The next lesson applies the SVD to data: principal component analysis.
