# Positive-definite matrices and quadratic forms

Near the bottom of a valley, any smooth landscape looks like a bowl. Near a mountain pass, it looks like a saddle. Telling the two apart is how an optimiser knows it has found a minimum, how an engineer knows a structure is stable, and how a statistician knows a covariance matrix makes sense. In every case the question is about a symmetric matrix A and the **quadratic form** xᵀAx: is it positive for every nonzero x? If so, A is **positive definite**, and the landscape is a bowl.

This lesson classifies quadratic forms with eigenvalues and gives the practical tests for positive definiteness. It introduces the **Cholesky factorisation**, the fast square root of a positive-definite matrix, and uses it to generate correlated random data. Then it applies the ideas to optimisation, where the Hessian matrix decides minimum or saddle, and to the ellipses of statistics, where the Mahalanobis distance measures how unusual a data point is.

Prerequisites: [diagonalisation](#/notebook-lab?lesson=math-diagonalisation) (symmetric matrices), [pivoting and LU](#/notebook-lab?lesson=math-pivoting-and-lu) and [principal component analysis](#/notebook-lab?lesson=math-principal-components). Run the demos in order: the first one imports the libraries the rest use.

## 1. Bowls, saddles and troughs

A quadratic form in two variables is q(x, y) = ax² + 2bxy + cy², which is xᵀAx with the symmetric matrix A = [[a, b], [b, c]]. Every quadratic form comes from a symmetric matrix, because only the symmetric part of A affects xᵀAx. The question is its shape. Write x in the orthonormal eigenvector basis of A, x = Qy. Then xᵀAx = yᵀQᵀAQy = λ₁y₁² + λ₂y₂²: in the eigenvector coordinates the cross term disappears and the shape can be read off the signs of the eigenvalues.

Both eigenvalues positive: a bowl, positive except at the origin (positive definite). Both negative: an upside-down bowl (negative definite). Opposite signs: a saddle, rising in one direction and falling in another (indefinite). One zero and one positive: a trough, flat along one line (positive semidefinite). The eigenvectors are the axes of the bowl or saddle, and the contour lines are ellipses or hyperbolas aligned with them.

::: math
\[ q(\mathbf x) = \mathbf x^{\mathsf T}A\mathbf x = \sum_i\lambda_i y_i^2 \;\;(\mathbf x = Q\mathbf y), \qquad A \text{ positive definite} \iff \mathbf x^{\mathsf T}A\mathbf x > 0 \;\;\forall\,\mathbf x\neq\mathbf 0 \iff \text{all }\lambda_i > 0 \]
- $Q$: the orthonormal eigenvectors of A as columns; $\mathbf y$: the coordinates along them.
In code: compute the eigenvalues of four 2 × 2 matrices, check the sign of q at 10,000 random points, and draw each form's contours.
:::

Predict before running: is A = [[1, 2], [2, 1]] a bowl? All its entries are positive.

```python type
import math
import numpy as np
import scipy.linalg as sla
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

forms = {"bowl": [[2, 0.5], [0.5, 1]], "saddle": [[1, 2], [2, 1]], "trough": [[1, 1], [1, 1]], "upside down": [[-2, 0], [0, -1]]}
rng = np.random.default_rng(0)
P = rng.normal(size=(10000, 2))
g = np.linspace(-2, 2, 101); Xg, Yg = np.meshgrid(g, g)
fig, axes = plt.subplots(1, 4, figsize=(13, 3.2))
for ax, (name, Ml) in zip(axes, forms.items()):
    M = np.array(Ml, dtype=float)
    q = np.einsum("ij,jk,ik->i", P, M, P)
    print(f"{name:12s}: eigenvalues {np.linalg.eigvalsh(M)}, q at random points from {q.min():+.3f} to {q.max():+.3f}")
    Zg = M[0, 0] * Xg ** 2 + 2 * M[0, 1] * Xg * Yg + M[1, 1] * Yg ** 2
    ax.contour(Xg, Yg, Zg, levels=15); ax.set_title(name); ax.set_aspect("equal")
plt.show()
```

```output
bowl        : eigenvalues [0.7929 2.2071], q at random points from +0.000 to +35.668
saddle      : eigenvalues [-1.  3.], q at random points from -18.029 to +43.888
trough      : eigenvalues [0. 2.], q at random points from +0.000 to +30.915
upside down : eigenvalues [-2. -1.], q at random points from -32.859 to -0.000
```

The bowl has two positive eigenvalues and q is positive at every random point. The matrix [[1, 2], [2, 1]] has all positive entries, but its eigenvalues are 3 and −1, so it is a saddle: q goes negative along the direction (1, −1), where q = 1 − 4 + 1 = −2. Positive entries do not make a matrix positive definite. The trough has eigenvalues 2 and 0, so q is never negative but is zero all along the line y = −x. The upside-down bowl is negative everywhere except the origin.

## 2. Four tests that agree

Computing eigenvalues answers the question but is not the cheapest test. For a symmetric matrix, these are all equivalent to positive definiteness. All eigenvalues are positive. All pivots in elimination without row swaps are positive. All **leading principal minors**, the determinants of the top-left 1 × 1, 2 × 2, …, n × n blocks, are positive (**Sylvester's criterion**). And A = LLᵀ for a lower-triangular L with positive diagonal: the **Cholesky factorisation** exists.

The pivots and minors are linked: the k-th pivot is the k-th leading minor divided by the one before. In practice, the fastest reliable test is simply to attempt the Cholesky factorisation, which fails as soon as it would need the square root of a negative number. Another useful fact: any matrix of the form BᵀB is at least positive semidefinite, since xᵀBᵀBx = ‖Bx‖² ≥ 0, and it is positive definite when B's columns are independent. Covariance matrices XᵀX/(n − 1) and the AᵀA of least squares are of this form.

::: math
\[ A \succ 0 \iff \lambda_i > 0 \iff \text{pivots } d_k > 0 \iff \det A_{1..k,1..k} > 0 \;\forall k \iff A = LL^{\mathsf T}, \qquad d_k = \frac{\det A_k}{\det A_{k-1}} \]
- $A \succ 0$: A is positive definite. $A_k$: the top-left k × k block. $B^{\mathsf T}B \succeq 0$ always.
In code: apply all four tests to a 3 × 3 matrix built as BᵀB, then change one entry and watch every test fail together.
:::

Predict before running: if one leading minor is negative, can the eigenvalues still all be positive?

```python type
def tests(M):
    eig = np.linalg.eigvalsh(M)
    minors = [np.linalg.det(M[:k, :k]) for k in range(1, len(M) + 1)]
    U = M.astype(float).copy(); piv = []
    for k in range(len(M)):
        piv.append(U[k, k])
        U[k + 1:] -= np.outer(U[k + 1:, k] / U[k, k], U[k])
    try:
        Lc = np.linalg.cholesky(M)
        chol = "succeeds" if np.all(np.isfinite(Lc)) else "fails (the factor contains NaN)"
    except np.linalg.LinAlgError:
        chol = "fails (LinAlgError)"
    print(f"  eigenvalues {eig.round(4)}\n  leading minors {np.round(minors, 4)}\n  pivots {np.round(piv, 4)}\n  Cholesky {chol}")
B = np.array([[1.0, 2.0, 0.0], [0.0, 1.0, 1.0], [1.0, 0.0, 1.0], [1.0, 1.0, 1.0]])
S = B.T @ B
print("S = B^T B =\n", S); tests(S)
S2 = S.copy(); S2[1, 1] = 2.0
print("same matrix with the middle diagonal entry lowered from 6 to 2:"); tests(S2)
```

```output
S = B^T B =
 [[3. 3. 2.]
 [3. 6. 2.]
 [2. 2. 3.]]
  eigenvalues [0.7788 2.1152 9.106 ]
  leading minors [ 3.  9. 15.]
  pivots [3.     3.     1.6667]
  Cholesky succeeds
same matrix with the middle diagonal entry lowered from 6 to 2:
  eigenvalues [-0.5654  1.2007  7.3647]
  leading minors [ 3. -3. -5.]
  pivots [ 3.     -1.      1.6667]
  Cholesky fails (the factor contains NaN)
```

S = BᵀB passes all four tests: positive eigenvalues, minors, pivots, and a Cholesky factor. Lowering the middle diagonal entry from 6 to 2 breaks them all at once: one eigenvalue turns negative, the 2 × 2 leading minor goes negative, the second pivot goes negative, and Cholesky fails. Depending on the NumPy build, a failed Cholesky either raises `LinAlgError` or quietly returns a factor full of NaN (not-a-number) values, so the demo checks for both. The tests cannot disagree, because they are four views of the same property. The pivots are the ratios of consecutive minors, which you can check from the printout.

::: challenge Classify a quadratic form [easy]
Write `classify(A, tol=1e-10)` that returns one of the strings "positive definite", "negative definite", "positive semidefinite", "negative semidefinite" or "indefinite" for a symmetric matrix, from its eigenvalues (use `np.linalg.eigvalsh`). Treat eigenvalues with absolute value below `tol` times the largest absolute eigenvalue as zero. The zero matrix counts as positive semidefinite.
```python starter
def classify(A, tol=1e-10):
    lam = np.linalg.eigvalsh(np.asarray(A, dtype=float))
    if np.all(lam > 0):
        return "positive definite"
    if np.all(lam < 0):
        return "negative definite"
    return "indefinite"
```
```python solution
def classify(A, tol=1e-10):
    lam = np.linalg.eigvalsh(np.asarray(A, dtype=float))
    scale = max(np.max(np.abs(lam)), 1e-300)
    lam = np.where(np.abs(lam) < tol * scale, 0.0, lam)
    if np.all(lam > 0):
        return "positive definite"
    if np.all(lam < 0):
        return "negative definite"
    if np.all(lam >= 0):
        return "positive semidefinite"
    if np.all(lam <= 0):
        return "negative semidefinite"
    return "indefinite"
```
```python test
assert classify([[2, 0.5], [0.5, 1]]) == "positive definite", "A bowl."
assert classify([[1, 2], [2, 1]]) == "indefinite", "Eigenvalues 3 and -1: a saddle."
assert classify([[1, 1], [1, 1]]) == "positive semidefinite", "Eigenvalues 2 and 0: a trough. Treat tiny eigenvalues as zero."
assert classify([[-1, -1], [-1, -1]]) == "negative semidefinite", "An upside-down trough."
assert classify(-np.eye(3)) == "negative definite", "All eigenvalues -1."
assert classify(S) == "positive definite" and classify(S2) == "indefinite", "The matrices from section 2."
assert classify(np.zeros((2, 2))) == "positive semidefinite", "The zero matrix is semidefinite."
"SUCCESS: You classified quadratic forms by the signs of their eigenvalues."
```
Hint: Round eigenvalues near zero to exactly zero first (compare with tol times the largest absolute eigenvalue), then check the definite cases before the semidefinite ones.
:::

## 3. Cholesky: the square root of a positive-definite matrix

For a positive-definite matrix, elimination needs no row swaps and every pivot is positive, so the LU factors can be balanced: split each pivot's square root between L and U, and U becomes Lᵀ. That gives A = LLᵀ with L lower triangular. It takes half the work and half the storage of LU, because of the symmetry, and it is numerically stable without pivoting. Large structural and physical simulations, whose matrices are positive definite, solve their systems this way.

Column by column, the diagonal entry is the square root of what remains of aⱼⱼ after subtracting the squares already used in that row, and each entry below is what remains of aᵢⱼ divided by that diagonal. A Cholesky factor is also a recipe for **correlated random numbers**: if z is a vector of independent standard normals, then x = Lz has covariance LLᵀ = A. That is how simulations generate correlated stock returns or weather variables from a target covariance matrix.

::: math
\[ A = LL^{\mathsf T}, \qquad \ell_{jj} = \sqrt{a_{jj} - \sum_{k<j}\ell_{jk}^2}, \qquad \ell_{ij} = \frac{a_{ij} - \sum_{k<j}\ell_{ik}\ell_{jk}}{\ell_{jj}} \;(i > j), \qquad \operatorname{Cov}(L\mathbf z) = LL^{\mathsf T} \]
- Cost about n³/3 multiplications for the factorisation, against 2n³/3 for LU.
In code: factor S, solve S x = b with two triangular solves, then generate 100,000 pairs of correlated normals with correlation 0.8 from independent ones and check their sample covariance.
:::

Predict before running: the target covariance is [[1, 0.8], [0.8, 1]]. What is its Cholesky factor's bottom-right entry?

```python type
L = np.linalg.cholesky(S)
print("L =\n", L.round(6), "\nL L^T = S:", np.allclose(L @ L.T, S))
bvec = np.array([1.0, 2.0, 3.0])
x = sla.solve_triangular(L.T, sla.solve_triangular(L, bvec, lower=True))
print("solution via two triangular solves:", x, " matches solve:", np.allclose(x, np.linalg.solve(S, bvec)))
target = np.array([[1.0, 0.8], [0.8, 1.0]])
Lt = np.linalg.cholesky(target)
print("Cholesky of the target:\n", Lt)
Zs = rng.normal(size=(2, 100000))
Xs = Lt @ Zs
print("sample covariance of L z:\n", np.cov(Xs).round(3))
```

```output
L =
 [[ 1.732051  0.        0.      ]
 [ 1.732051  1.732051  0.      ]
 [ 1.154701 -0.        1.290994]]
L L^T = S: True
solution via two triangular solves: [-0.93333333  0.33333333  1.4       ]  matches solve: True
Cholesky of the target:
 [[1.  0. ]
 [0.8 0.6]]
sample covariance of L z:
 [[1.004 0.804]
 [0.804 1.005]]
```

The Cholesky factor of S is lower triangular with positive diagonal, LLᵀ rebuilds S, and two triangular solves give the same answer as a general solve. For the target covariance, L = [[1, 0], [0.8, 0.6]]: the bottom-right entry is √(1 − 0.8²) = 0.6. The second correlated variable is 0.8 times the first plus 0.6 times fresh independent noise, and the sample covariance of 100,000 such pairs comes out within a few thousandths of the target.

::: challenge Cholesky by hand [medium]
Write `cholesky(A)` returning the lower-triangular L with positive diagonal and LLᵀ = A, using the column-by-column formulas from section 3. Raise `ValueError` if a diagonal value under the square root is not positive, since then A is not positive definite. Do not use `np.linalg.cholesky` or `scipy` factorisations.
```python starter
def cholesky(A):
    A = np.asarray(A, dtype=float); n = len(A)
    L = np.zeros((n, n))
    for j in range(n):
        L[j, j] = math.sqrt(A[j, j])
        for i in range(j + 1, n):
            L[i, j] = A[i, j] / L[j, j]
    return L
```
```python solution
def cholesky(A):
    A = np.asarray(A, dtype=float); n = len(A)
    L = np.zeros((n, n))
    for j in range(n):
        d = A[j, j] - L[j, :j] @ L[j, :j]
        if d <= 0:
            raise ValueError("matrix is not positive definite")
        L[j, j] = math.sqrt(d)
        for i in range(j + 1, n):
            L[i, j] = (A[i, j] - L[i, :j] @ L[j, :j]) / L[j, j]
    return L
```
```python test
assert "linalg.cholesky" not in _source and "sla." not in _source, "Build L with the formulas."
assert np.allclose(cholesky(target), [[1, 0], [0.8, 0.6]]), "Subtract the squares already used: l_22 = sqrt(1 - 0.8^2)."
assert np.allclose(cholesky(S), np.linalg.cholesky(S)), "The 3 x 3 matrix S. Subtract sum of l_ik l_jk from a_ij too."
_L = cholesky(np.diag([4.0, 9.0]))
assert np.allclose(_L, np.diag([2.0, 3.0])), "A diagonal matrix: square roots of the diagonal."
for _bad in (S2, [[1, 2], [2, 1]], [[1, 1], [1, 1]]):
    try:
        cholesky(_bad)
    except ValueError:
        pass
    else:
        assert False, "Indefinite and semidefinite matrices have no Cholesky factor with positive diagonal: raise ValueError."
"SUCCESS: You factored a positive-definite matrix into L L^T."
```
Hint: Before taking a square root, subtract `L[j, :j] @ L[j, :j]` from A[j, j]; for the entries below, subtract `L[i, :j] @ L[j, :j]` from A[i, j]. Check that the value under the root is positive.
:::

## 4. Minimum or saddle: the Hessian test

At a point where a smooth function of several variables has zero gradient, the function looks locally like its second-order Taylor expansion: f(p + h) ≈ f(p) + ½hᵀHh, where H is the **Hessian**, the symmetric matrix of second partial derivatives. The shape of that quadratic form decides what kind of point p is. H positive definite: a local minimum. Negative definite: a local maximum. Indefinite: a saddle. Semidefinite: the test is inconclusive and higher-order terms decide.

A quadratic function f(x) = ½xᵀAx − bᵀx with A positive definite has exactly one minimum, where the gradient Ax − b is zero: at the solution of A x = b. So solving a positive-definite system and minimising a bowl-shaped function are the same problem. That connection is the basis of the [iterative solvers](#/notebook-lab?lesson=math-iterative-solvers) lesson, which solves huge systems by walking downhill.

::: math
\[ H_{ij} = \frac{\partial^2 f}{\partial x_i\,\partial x_j}, \qquad \nabla f(\mathbf p) = \mathbf 0: \;\; H \succ 0 \Rightarrow \text{minimum}, \;\; H \prec 0 \Rightarrow \text{maximum}, \;\; \text{indefinite} \Rightarrow \text{saddle} \]
- $\min_{\mathbf x} \tfrac12\mathbf x^{\mathsf T}A\mathbf x - \mathbf b^{\mathsf T}\mathbf x$ with A ≻ 0 is solved by A x = b.
In code: find the four critical points of f(x, y) = x³ − 3x + y³ − 3y, classify each with its Hessian, and plot the contours with the points marked.
:::

Predict before running: f has critical points at (±1, ±1). How many of the four are saddles?

```python type
def hess(x, y):
    return np.array([[6.0 * x, 0.0], [0.0, 6.0 * y]])
f = lambda x, y: x ** 3 - 3 * x + y ** 3 - 3 * y
for px in (1, -1):
    for py in (1, -1):
        H = hess(px, py); lam = np.linalg.eigvalsh(H)
        kind = "minimum" if np.all(lam > 0) else "maximum" if np.all(lam < 0) else "saddle"
        print(f"({px:+d}, {py:+d}): f = {f(px, py):+.0f}, Hessian eigenvalues {lam}, {kind}")
gx = np.linspace(-2.2, 2.2, 200); Xf, Yf = np.meshgrid(gx, gx)
plt.contour(Xf, Yf, f(Xf, Yf), levels=30)
plt.plot([1, -1, 1, -1], [1, -1, -1, 1], "ko"); plt.gca().set_aspect("equal")
plt.show()
```

```output
(+1, +1): f = -4, Hessian eigenvalues [6. 6.], minimum
(+1, -1): f = +0, Hessian eigenvalues [-6.  6.], saddle
(-1, +1): f = +0, Hessian eigenvalues [-6.  6.], saddle
(-1, -1): f = +4, Hessian eigenvalues [-6. -6.], maximum
```

The point (1, 1) has a positive-definite Hessian and is a local minimum with value −4. The point (−1, −1) has a negative-definite Hessian and is a local maximum with value +4. The two mixed points have one positive and one negative eigenvalue: two saddles. In the contour plot the minimum and maximum sit inside closed loops, while the saddles sit where contour lines cross over.

## 5. Ellipses and the Mahalanobis distance

The set of points with xᵀAx = 1 for a positive-definite A is an ellipse (an ellipsoid in higher dimensions). Its axes point along the eigenvectors, with half-lengths 1/√λᵢ: large eigenvalues give short axes. In statistics the matrix is the inverse of a covariance matrix C, and the ellipses (x − μ)ᵀC⁻¹(x − μ) = d² are the contours of a multivariate normal distribution, stretched along the directions of greatest variance found by [PCA](#/notebook-lab?lesson=math-principal-components).

The number d is the **Mahalanobis distance** of x from the mean μ: distance measured in units of the data's own spread in each direction. A point can be close in ordinary distance yet unusual in Mahalanobis distance, if it lies off the direction the data stretch along. Fraud detection, quality control and outlier screening use it for exactly that reason. It is computed with the Cholesky factor of C: solve Lw = x − μ and d = ‖w‖, never forming C⁻¹.

::: math
\[ d_M(\mathbf x) = \sqrt{(\mathbf x - \boldsymbol\mu)^{\mathsf T}C^{-1}(\mathbf x - \boldsymbol\mu)} = \|L^{-1}(\mathbf x - \boldsymbol\mu)\|, \qquad C = LL^{\mathsf T} \]
- Ellipse \( \mathbf x^{\mathsf T}A\mathbf x = 1 \): semi-axes of length \( 1/\sqrt{\lambda_i} \) along the eigenvectors of A.
In code: estimate the covariance of the correlated sample from section 3, compare two test points' ordinary and Mahalanobis distances, and draw the ellipses d = 1, 2, 3 over the data.
:::

Predict before running: points (1.5, 1.5) and (1.5, −1.5) are the same ordinary distance from the centre. Which one is more unusual?

```python type
data = Xs.T[:3000]
mu = data.mean(axis=0); Cd = np.cov(data, rowvar=False); Ld = np.linalg.cholesky(Cd)
def mahalanobis(p):
    return float(np.linalg.norm(sla.solve_triangular(Ld, np.asarray(p) - mu, lower=True)))
for p in ([1.5, 1.5], [1.5, -1.5]):
    print(f"point {p}: ordinary distance {np.linalg.norm(np.array(p) - mu):.3f}, Mahalanobis distance {mahalanobis(p):.3f}")
t = np.linspace(0, 2 * math.pi, 200); unit = np.vstack([np.cos(t), np.sin(t)])
plt.plot(data[:, 0], data[:, 1], ".", alpha=0.15)
for dd in (1, 2, 3):
    ell = mu[:, None] + dd * Ld @ unit
    plt.plot(ell[0], ell[1])
plt.plot([1.5, 1.5], [1.5, -1.5], "k*", markersize=12); plt.gca().set_aspect("equal")
plt.show()
```

```output
point [1.5, 1.5]: ordinary distance 2.111, Mahalanobis distance 1.575
point [1.5, -1.5]: ordinary distance 2.139, Mahalanobis distance 4.753
```

Both test points are about 2.1 units from the centre in ordinary distance. But (1.5, 1.5) lies along the direction the data stretch, so its Mahalanobis distance is only about 1.6, while (1.5, −1.5) lies across it and has a Mahalanobis distance of about 4.7, far outside the d = 3 ellipse. Drawing each ellipse is the Cholesky trick in reverse: it maps the unit circle through L and scales by d.

::: challenge Mahalanobis outliers [medium]
Write `outliers(X, threshold)` that returns the indices (a sorted list of ints) of rows of X whose Mahalanobis distance from the mean of X exceeds `threshold`, using the sample covariance of X. Use the Cholesky factor and `sla.solve_triangular` on all centred rows at once; do not form an inverse.
```python starter
def outliers(X, threshold):
    X = np.asarray(X, dtype=float)
    d = np.linalg.norm(X - X.mean(axis=0), axis=1)
    return [int(i) for i in np.where(d > threshold)[0]]
```
```python solution
def outliers(X, threshold):
    X = np.asarray(X, dtype=float)
    mu = X.mean(axis=0)
    L = np.linalg.cholesky(np.cov(X, rowvar=False))
    W = sla.solve_triangular(L, (X - mu).T, lower=True)
    d = np.linalg.norm(W, axis=0)
    return sorted(int(i) for i in np.where(d > threshold)[0])
```
```python test
assert "inv(" not in _source, "Use the Cholesky factor, not an inverse."
_X = np.vstack([data[:500], [[1.5, -1.5]], [[2.5, 2.5]]])
_o = outliers(_X, 4.0)
assert 500 in _o, "The point across the correlation is an outlier in Mahalanobis distance."
assert 501 not in _o, "The point (2.5, 2.5) is far away but along the data's stretch: ordinary distance would flag it, Mahalanobis does not."
assert len(_o) <= 3, "Almost no ordinary points are beyond distance 4."
"SUCCESS: You found outliers by measuring distance in units of the data's own spread."
```
Hint: Compute L from `np.cov(X, rowvar=False)`, then solve L W = (X − μ)ᵀ with `lower=True`; each column of W has length equal to that point's Mahalanobis distance.
:::

## Reference: positive-definite matrices

- Quadratic form xᵀAx with A symmetric; in eigenvector coordinates Σλᵢyᵢ².
- Positive definite ⇔ all λ > 0 ⇔ all pivots > 0 ⇔ all leading minors > 0 ⇔ Cholesky A = LLᵀ exists.
- BᵀB is always positive semidefinite; positive definite when B has independent columns.
- Cholesky: half the cost of LU, no pivoting; x = Lz turns independent normals into covariance LLᵀ.
- Hessian at a critical point: positive definite ⇒ minimum, negative definite ⇒ maximum, indefinite ⇒ saddle.
- Ellipses xᵀAx = 1 have semi-axes 1/√λᵢ; Mahalanobis distance ‖L⁻¹(x − μ)‖ measures distance in units of spread.

As a transfer task, take the function f(x, y) = x⁴ + y⁴ − 4xy, find its three critical points, and classify each with the Hessian. Then explain why the Hessian test says nothing about the origin of g(x, y) = x⁴ + y⁴. The next lesson makes the condition number precise: how much a matrix can amplify errors.
