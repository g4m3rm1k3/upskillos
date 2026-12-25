# Least squares: projection onto a subspace

A surveyor measures the height differences between four marker posts, six times in different combinations, to guard against mistakes. The measurements disagree slightly, as real measurements always do, so no set of heights satisfies all six exactly. The system has more equations than unknowns and no solution. Yet there is clearly a best answer: the heights that come closest to agreeing with every measurement.

You fitted lines and curves this way in [fitting a line to data](#/notebook-lab?lesson=math-fitting-a-line), where least squares appeared as "minimise the sum of squared errors" and the normal equations came out of the formula. This lesson explains *why* the answer is what it is, using geometry. The best approximate solution is a projection: the closest point to b in the column space of A, and the error left over is perpendicular to that space. From that one picture come the normal equations, the projection matrix, a surveying network, weighted fits for measurements of unequal quality, and a warning about the normal equations that motivates the next lesson.

Prerequisites: [projections and closest points](#/notebook-lab?lesson=math-projections-and-closest-points), [null space and column space](#/notebook-lab?lesson=math-null-space-and-column-space) and [orthogonality and Gram–Schmidt](#/notebook-lab?lesson=math-orthogonality). Run the demos in order: the first one imports the libraries the rest use.

## 1. The closest combination: residual perpendicular to the columns

In [linear combinations and span](#/notebook-lab?lesson=math-linear-combinations-and-span) a gardener wanted 34 parts nitrogen, 32 phosphorus and 26 potassium from two fertilisers with nutrient vectors (10, 5, 5) and (2, 8, 6). That is A x = b with A the 3 × 2 matrix of the two vectors as columns. The target was not in their span, so no exact mix exists. Every possible mix A x lies in a plane through the origin, the column space of A, and the best mix is the point of that plane closest to b.

From [projections](#/notebook-lab?lesson=math-projections-and-closest-points) you know what "closest" looks like: the error from b to the closest point is perpendicular to the plane. Perpendicular to the plane means perpendicular to each column, so every column dotted with b − A x̂ is zero. Stacking those dot products gives Aᵀ(b − A x̂) = 0, which rearranges to the **normal equations** AᵀA x̂ = Aᵀb. The name comes from "normal" meaning perpendicular: the residual b − A x̂ lies in the left null space of A.

::: math
\[ \hat{\mathbf x} = \arg\min_{\mathbf x}\|A\mathbf x - \mathbf b\|, \qquad A^{\mathsf T}(\mathbf b - A\hat{\mathbf x}) = \mathbf 0 \;\Longleftrightarrow\; A^{\mathsf T}A\,\hat{\mathbf x} = A^{\mathsf T}\mathbf b \]
- $\hat{\mathbf x}$: the least-squares solution. $A\hat{\mathbf x}$: the projection of b onto the column space. $\mathbf r = \mathbf b - A\hat{\mathbf x}$: the residual.
- AᵀA is invertible exactly when the columns of A are independent.
In code: solve the fertiliser normal equations, check the residual is perpendicular to both columns, and confirm by brute force that no other mix on a fine grid comes closer.
:::

Predict before running: will the best mix hit the nitrogen target exactly, overshoot it or undershoot it?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

A = np.array([[10.0, 2.0], [5.0, 8.0], [5.0, 6.0]])
b = np.array([34.0, 32.0, 26.0])
xhat = np.linalg.solve(A.T @ A, A.T @ b)
r = b - A @ xhat
print("best mix x =", xhat, " gives nutrients", A @ xhat, " target", b)
print("residual r =", r, " length", round(float(np.linalg.norm(r)), 4))
print("columns . r =", A.T @ r)
a1, a2 = np.meshgrid(np.linspace(2, 4, 401), np.linspace(2, 4, 401))
dist = np.sqrt((10 * a1 + 2 * a2 - 34) ** 2 + (5 * a1 + 8 * a2 - 32) ** 2 + (5 * a1 + 6 * a2 - 26) ** 2)
k = np.argmin(dist)
print(f"best on a 401 x 401 grid: ({a1.flat[k]:.3f}, {a2.flat[k]:.3f}) with distance {dist.flat[k]:.4f}")
print("numpy lstsq:", np.linalg.lstsq(A, b, rcond=None)[0])
```

```output
best mix x = [2.976 2.04 ]  gives nutrients [33.84 31.2  27.12]  target [34. 32. 26.]
residual r = [ 0.16  0.8  -1.12]  length 1.3856
columns . r = [0. 0.]
best on a 401 x 401 grid: (2.975, 2.040) with distance 1.3857
numpy lstsq: [2.976 2.04 ]
```

The best mix is about 2.976 parts of the first fertiliser and 2.04 of the second, giving nutrients (33.84, 31.2, 27.12) against the target (34, 32, 26). The residual (0.16, 0.8, −1.12), of length 1.39, has zero dot product with each fertiliser column: the error points in a direction no mix can supply. A brute-force search over 160,000 mixes finds nothing closer, and NumPy's `lstsq` gives the same answer. So the best mix undershoots nitrogen slightly, undershoots phosphorus more and overshoots potassium: least squares spreads the error across all three nutrients rather than meeting any one exactly.

## 2. The projection matrix

The closest point is p = A x̂ = A(AᵀA)⁻¹Aᵀ b. The matrix P = A(AᵀA)⁻¹Aᵀ does the projecting: it sends any vector to its closest point in the column space. It has two defining properties. Projecting twice changes nothing, because a point already in the space is its own closest point: P² = P. And P is symmetric, Pᵀ = P, which is what makes the leftover perpendicular. I − P is also a projection, onto the perpendicular directions, the left null space.

If the columns are orthonormal, AᵀA = I and the formula collapses to P = QQᵀ: project onto each orthonormal direction and add. That is the payoff of [Gram–Schmidt](#/notebook-lab?lesson=math-orthogonality). The eigenvalues of a projection are only 0 and 1: vectors in the space are kept (eigenvalue 1) and vectors perpendicular to it are removed (eigenvalue 0).

::: math
\[ P = A(A^{\mathsf T}A)^{-1}A^{\mathsf T}, \qquad P^2 = P, \qquad P^{\mathsf T} = P, \qquad \text{orthonormal columns: } P = QQ^{\mathsf T} \]
- $\operatorname{tr}P$ = the dimension of the space projected onto, since its eigenvalues are r ones and the rest zeros.
In code: build P for the fertiliser plane, check its properties and eigenvalues, compare with QQᵀ from an orthonormal basis of the same plane, and project b.
:::

Predict before running: what is the trace of P for the fertiliser plane in three dimensions?

```python type
P = A @ np.linalg.solve(A.T @ A, A.T)
print("P^2 = P:", np.allclose(P @ P, P), "  P symmetric:", np.allclose(P, P.T))
print("eigenvalues:", np.sort(np.linalg.eigvalsh(P)).round(10), " trace:", round(float(np.trace(P)), 10))
Q, _ = np.linalg.qr(A)
print("Q Q^T equals P:", np.allclose(Q @ Q.T, P))
print("P b =", P @ b, "  (I - P) b =", (np.eye(3) - P) @ b, " = residual")
```

```output
P^2 = P: True   P symmetric: True
eigenvalues: [-0.  1.  1.]  trace: 2.0
Q Q^T equals P: True
P b = [33.84 31.2  27.12]   (I - P) b = [ 0.16  0.8  -1.12]  = residual
```

P is symmetric and idempotent, with eigenvalues 0, 1, 1 and trace 2: it keeps the two-dimensional plane and removes the one perpendicular direction. QQᵀ, built from an orthonormal basis of the same plane, is the same matrix, because the projection depends only on the plane, not on which basis describes it. P b is the best nutrient mix and (I − P) b is the residual from section 1.

::: challenge Project onto a column space [easy]
Write `project(A, b)` returning the pair (p, r): p is the projection of b onto the column space of A and r = b − p is the residual. Solve the normal equations with `np.linalg.solve`; do not form an inverse. Both are NumPy arrays.
```python starter
def project(A, b):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float)
    x = np.linalg.solve(A.T @ A, b)
    p = A @ x
    return p, b - p
```
```python solution
def project(A, b):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float)
    x = np.linalg.solve(A.T @ A, A.T @ b)
    p = A @ x
    return p, b - p
```
```python test
assert "inv(" not in _source, "Solve the normal equations instead of inverting."
_p, _r = project([[1], [1]], [3, 1])
assert np.allclose(_p, [2, 2]) and np.allclose(_r, [1, -1]), "Onto the line through (1, 1): the right-hand side is A^T b, not b."
_p, _r = project(A, b)
assert np.allclose(A.T @ _r, 0), "The residual must be perpendicular to every column."
_p, _r = project([[1, 0], [0, 1], [0, 0]], [4, 5, 6])
assert np.allclose(_p, [4, 5, 0]) and np.allclose(_r, [0, 0, 6]), "Onto the xy-plane, z is removed."
"SUCCESS: You projected onto a column space with the normal equations."
```
Hint: The normal equations are (AᵀA) x = Aᵀb. The starter passes b where it should pass Aᵀb, which only has the right shape by accident.
:::

## 3. A levelling network

Back to the surveyor. A benchmark B has a known height of 100.000 m. Three new posts have unknown heights h₁, h₂, h₃. The surveyor measures six height differences: each post from the benchmark, and each pair of posts. Each measurement is one equation, such as h₂ − h₁ = 1.12, so A has a row with −1 in column 1 and +1 in column 2. The benchmark's known height moves to the right-hand side.

Six equations, three unknowns: overdetermined, and because of measurement error, inconsistent. The least-squares heights spread the disagreement across all six measurements. The residuals then do a second job: a residual much larger than the others points to a blunder, such as a misread staff or a number written down wrongly. Real survey networks with hundreds of posts are adjusted in exactly this way.

::: math
\[ \text{row for } h_j - h_i = d: \quad (\dots, \underset{i}{-1}, \dots, \underset{j}{+1}, \dots)\cdot\mathbf h = d, \qquad \text{row for } h_j - B = d: \quad h_j = d + B \]
- $B$ = 100.000 m: the benchmark's known height. Six rows, three unknowns.
In code: build A and b from the six measurements, solve by least squares, print the residuals, then introduce a 5 cm blunder in one measurement and see which residual reacts.
:::

Predict before running: after the blunder in measurement 5, will the large residual appear only in measurement 5?

```python type
Bm = 100.0
meas = [(None, 0, 2.312), (0, 1, 1.118), (1, 2, -0.836), (None, 2, 2.597), (None, 1, 3.428), (0, 2, 0.289)]
def network(meas):
    rows, rhs = [], []
    for i, j, d in meas:
        row = np.zeros(3); row[j] = 1.0
        if i is None:
            rhs.append(d + Bm)
        else:
            row[i] = -1.0; rhs.append(d)
        rows.append(row)
    return np.array(rows), np.array(rhs)
An, bn = network(meas)
h = np.linalg.lstsq(An, bn, rcond=None)[0]
print("heights:", h.round(4))
print("residuals (mm):", ((bn - An @ h) * 1000).round(1))
bad = list(meas); bad[4] = (None, 1, 3.478)
Ab, bb = network(bad)
hb = np.linalg.lstsq(Ab, bb, rcond=None)[0]
print("with a 5 cm blunder in measurement 5: heights", hb.round(4))
print("residuals (mm):", ((bb - Ab @ hb) * 1000).round(1))
```

```output
heights: [102.3105 103.4298 102.5968]
residuals (mm): [ 1.5 -1.2 -3.   0.2 -1.8  2.7]
with a 5 cm blunder in measurement 5: heights [102.323  103.4547 102.6092]
residuals (mm): [-11.  -13.7   9.5 -12.3  23.3   2.8]
```

With honest measurements the heights come out near 102.31, 103.43 and 102.60 m, and every residual is a few millimetres, consistent with ordinary measuring error. After the 5 cm blunder, the residual of measurement 5 jumps to about 23 mm, the largest by far, so it flags the culprit. But most of the other residuals grow too, to between 10 and 14 mm: least squares spreads even a blunder across the network, pulling the heights partly toward the bad value. That is why surveyors remove a flagged measurement and adjust again rather than trusting the first answer.

::: challenge Solve a levelling network [medium]
Write `level(benchmark, measurements, n)` where `measurements` is a list of (i, j, d) meaning "post j is d metres above post i", with i = None meaning the benchmark, and n is the number of posts. Build A and b as in section 3 and return the least-squares heights as a NumPy array of length n. Raise `ValueError` if A's columns are dependent (rank below n), which happens when some post is not connected to the benchmark by any chain of measurements.
```python starter
def level(benchmark, measurements, n):
    rows, rhs = [], []
    for i, j, d in measurements:
        row = np.zeros(n); row[j] = 1.0
        if i is not None:
            row[i] = -1.0
        rows.append(row); rhs.append(d)
    return np.linalg.lstsq(np.array(rows), np.array(rhs), rcond=None)[0]
```
```python solution
def level(benchmark, measurements, n):
    rows, rhs = [], []
    for i, j, d in measurements:
        row = np.zeros(n); row[j] = 1.0
        if i is None:
            rhs.append(d + benchmark)
        else:
            row[i] = -1.0; rhs.append(d)
        rows.append(row)
    A = np.array(rows)
    if np.linalg.matrix_rank(A) < n:
        raise ValueError("some post is not tied to the benchmark")
    return np.linalg.lstsq(A, np.array(rhs), rcond=None)[0]
```
```python test
assert np.allclose(level(100.0, meas, 3), h), "The network from section 3. A benchmark measurement means h_j = d + benchmark."
assert np.allclose(level(50.0, [(None, 0, 1.0), (0, 1, 2.0)], 2), [51.0, 53.0]), "A simple chain with no redundancy."
assert np.allclose(level(0.0, [(None, 0, 1.0), (None, 0, 1.2)], 1), [1.1]), "Two measurements of one post average out."
try:
    level(100.0, [(None, 0, 1.0), (1, 2, 0.5)], 3)
except ValueError:
    pass
else:
    assert False, "Posts 1 and 2 are only tied to each other, not to the benchmark: their heights are undetermined."
"SUCCESS: You adjusted a levelling network by least squares."
```
Hint: The starter forgets to add the benchmark height for measurements from the benchmark. For the dependence check, compare `np.linalg.matrix_rank(A)` with n before solving.
:::

## 4. Weighted least squares

Plain least squares treats every equation equally. Suppose instead some measurements are more precise than others: one height difference was measured over 50 m with a fine instrument, another over 2 km with a rough one. The precise one should count for more. If measurement i has standard deviation σᵢ, divide its row and right-hand side by σᵢ. That rescales every error into units of "standard deviations", and then ordinary least squares on the rescaled system gives the best estimate.

In matrix form, with W the diagonal matrix of weights wᵢ = 1/σᵢ², the normal equations become AᵀWA x̂ = AᵀWb. Geometrically, it is still a projection, but in a stretched space where directions with precise measurements count more. GPS receivers, weather data assimilation and every fit with error bars use this weighting.

::: math
\[ \min_{\mathbf x}\sum_i w_i\,(A\mathbf x - \mathbf b)_i^2, \qquad w_i = \frac{1}{\sigma_i^2}, \qquad A^{\mathsf T}WA\,\hat{\mathbf x} = A^{\mathsf T}W\mathbf b \]
- Equivalent: multiply row i of A and entry i of b by √wᵢ = 1/σᵢ, then solve ordinary least squares.
In code: estimate one quantity from three measurements of different precision, comparing the plain average with the weighted estimate, and check that the row-scaling route agrees with the weighted normal equations.
:::

Predict before running: measurements 10.0 ± 0.1, 10.6 ± 0.5 and 11.0 ± 1.0. Will the weighted estimate be nearer 10.0 or 10.5?

```python type
y = np.array([10.0, 10.6, 11.0]); sig = np.array([0.1, 0.5, 1.0])
Aw = np.ones((3, 1)); W = np.diag(1 / sig ** 2)
plain = np.linalg.lstsq(Aw, y, rcond=None)[0][0]
weighted = np.linalg.solve(Aw.T @ W @ Aw, Aw.T @ W @ y)[0]
scaled = np.linalg.lstsq(Aw / sig[:, None], y / sig, rcond=None)[0][0]
print(f"plain average {plain:.4f}; weighted {weighted:.4f}; row-scaling route {scaled:.4f}")
print(f"uncertainty of the weighted estimate: {1 / math.sqrt(np.sum(1 / sig ** 2)):.4f} (better than the best single measurement, 0.1)")
```

```output
plain average 10.5333; weighted 10.0324; row-scaling route 10.0324
uncertainty of the weighted estimate: 0.0976 (better than the best single measurement, 0.1)
```

The plain average is 10.53, pulled up by the two imprecise measurements. The weighted estimate is about 10.03, very close to the precise measurement, because its weight 1/0.1² = 100 dwarfs the others' 4 and 1. Scaling the rows gives exactly the same answer. The combined uncertainty, 1/√105 ≈ 0.098, is slightly better than the best single measurement: even rough measurements add a little information when weighted properly.

## 5. A warning about the normal equations

The normal equations are the clearest way to understand least squares, but not the best way to compute it. Forming AᵀA squares the condition number: if A's columns are nearly dependent, with condition number 10⁶, then AᵀA has condition number 10¹², and solving with it can lose twelve of the sixteen digits a double carries. Library routines such as `np.linalg.lstsq` never form AᵀA. They work with an orthogonal factorisation of A itself, QR or the SVD, and lose only about six digits for the same problem.

Fitting a polynomial with the monomial basis 1, x, x², … on [0, 1] is a classic way to get nearly dependent columns, because high powers of x look alike there, as the last lesson's discussion of Legendre polynomials noted. The demo fits a degree-10 polynomial to exact values of a known degree-10 polynomial and compares how well each method recovers its coefficients.

::: math
\[ \operatorname{cond}(A^{\mathsf T}A) = \operatorname{cond}(A)^2, \qquad \text{digits lost} \approx \log_{10}\operatorname{cond} \]
- Normal equations lose about 2 log₁₀ cond(A) digits; QR or SVD methods lose about log₁₀ cond(A).
In code: build the monomial design matrix for degree 10 on 50 points, compare cond(A) and cond(AᵀA), and compare the coefficient error of the normal equations with `lstsq`.
:::

Predict before running: cond(A) is about 2 × 10⁷ here. About how many correct digits will the normal equations keep?

```python type
xp = np.linspace(0, 1, 50)
Ap = np.vander(xp, 11, increasing=True)
c_true = np.ones(11)
bp = Ap @ c_true
print(f"cond(A) = {np.linalg.cond(Ap):.1e}, cond(A^T A) = {np.linalg.cond(Ap.T @ Ap):.1e}")
c_normal = np.linalg.solve(Ap.T @ Ap, Ap.T @ bp)
c_lstsq = np.linalg.lstsq(Ap, bp, rcond=None)[0]
for name, c in [("normal equations", c_normal), ("lstsq (SVD)", c_lstsq)]:
    print(f"{name:17s}: coefficient error {np.max(np.abs(c - c_true)):.1e}, residual {np.linalg.norm(Ap @ c - bp):.1e}")
```

```output
cond(A) = 2.0e+07, cond(A^T A) = 4.2e+14
normal equations : coefficient error 2.4e-02, residual 1.8e-08
lstsq (SVD)      : coefficient error 4.4e-10, residual 2.1e-14
```

The design matrix has a condition number of about 2 × 10⁷, and AᵀA about 4 × 10¹⁴, close to the limit of double precision. The normal equations recover the coefficients, which should all be 1, with errors in the hundredths or worse, keeping only a digit or two. `lstsq`, which works with A directly, gets them right to better than 10⁻⁹. Both fits pass close to the data, because many very different coefficient vectors give almost the same curve when the columns are nearly dependent. The next lesson builds the factorisation that avoids the squaring: [QR decomposition](#/notebook-lab?lesson=math-qr-decomposition).

::: challenge Weighted least squares [medium]
Write `weighted_lstsq(A, b, sigma)` that returns the weighted least-squares solution, where `sigma` holds each measurement's standard deviation. Use the row-scaling route: divide each row of A and each entry of b by its σ, then call `np.linalg.lstsq`. Return a NumPy array. Raise `ValueError` if any σ is not positive.
```python starter
def weighted_lstsq(A, b, sigma):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float); s = np.asarray(sigma, dtype=float)
    return np.linalg.lstsq(A * s[:, None], b * s, rcond=None)[0]
```
```python solution
def weighted_lstsq(A, b, sigma):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float); s = np.asarray(sigma, dtype=float)
    if np.any(s <= 0):
        raise ValueError("standard deviations must be positive")
    return np.linalg.lstsq(A / s[:, None], b / s, rcond=None)[0]
```
```python test
assert np.allclose(weighted_lstsq(np.ones((3, 1)), y, sig), [weighted]), "The example from section 4. Divide by sigma: precise measurements must count more."
assert np.allclose(weighted_lstsq(np.ones((2, 1)), [1.0, 3.0], [1.0, 1.0]), [2.0]), "Equal sigmas give the plain average."
_X = np.column_stack([np.ones(4), [0, 1, 2, 3]])
assert np.allclose(weighted_lstsq(_X, [1, 3, 5, 100], [1, 1, 1, 1e6]), [1, 2], atol=1e-4), "A huge sigma makes the outlier almost irrelevant: the line through the first three points."
try:
    weighted_lstsq(np.ones((2, 1)), [1, 2], [1, 0])
except ValueError:
    pass
else:
    assert False, "A zero standard deviation is not allowed."
"SUCCESS: You weighted measurements by their precision."
```
Hint: Weight √w = 1/σ. The starter multiplies by σ, which gives the imprecise measurements the most influence.
:::

## Reference: least squares

- Best approximate solution of A x = b: the projection of b onto the column space of A.
- The residual is perpendicular to every column: AᵀA x̂ = Aᵀb (the normal equations).
- Projection matrix P = A(AᵀA)⁻¹Aᵀ: P² = P, Pᵀ = P, trace = rank; orthonormal columns give P = QQᵀ.
- Residuals flag blunders, but least squares spreads every error, blunders included, across the solution.
- Weighted: AᵀWA x̂ = AᵀWb with wᵢ = 1/σᵢ², or divide row i by σᵢ.
- Forming AᵀA squares the condition number; libraries use QR or the SVD.

As a transfer task, use least squares to locate a phone from distance measurements to four towers. Subtract the first tower's circle equation from the others to make the system linear in (x, y), then solve; compare with the true position you used to make the measurements. The next lesson builds the orthogonal factorisation that computes least squares safely: QR decomposition.
