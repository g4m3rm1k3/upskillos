# Principal component analysis

A dataset of handwritten digits stores every image as 64 pixel brightnesses: each digit is a point in 64-dimensional space. Nobody can look at 64 dimensions. Yet most of those dimensions are nearly redundant, since neighbouring pixels move together, and a handful of well-chosen directions capture most of what varies from one image to another. **Principal component analysis** (PCA) finds those directions. It is the most used technique for reducing the number of dimensions in data, for plotting high-dimensional data, compressing it, removing noise and preparing it for other methods.

The idea was previewed in [compressing with the SVD](#/notebook-lab?lesson=math-compressing-with-the-svd), which showed that the SVD of centred data gives the principal components. This lesson explains why: the first component is the direction of greatest variance, and maximising variance is an eigenvalue problem. Then it covers the practical decisions: whether to standardise, how many components to keep, how to reconstruct and denoise, and when PCA misleads.

Prerequisites: [eigenvalues](#/notebook-lab?lesson=math-eigenvalues), [diagonalisation](#/notebook-lab?lesson=math-diagonalisation) (symmetric matrices) and [the singular value decomposition](#/notebook-lab?lesson=math-the-svd). Run the demos in order: the first one imports the libraries the rest use.

## 1. The direction of greatest variance

Centre the data by subtracting each column's mean, so each row xᵢ is a data point's deviation from the average. Project every point onto a unit direction u: the projection's length is u · xᵢ. The variance of those projections is the average of (u · xᵢ)², which works out as uᵀCu, where C = XᵀX/(n − 1) is the **covariance matrix**. PCA asks for the direction u that makes this variance as large as possible.

C is symmetric, so it has orthonormal eigenvectors with real, non-negative eigenvalues. Writing u in that eigenvector basis, uᵀCu becomes a weighted average of the eigenvalues, with weights summing to 1. The largest possible value is the largest eigenvalue, reached when u is its eigenvector. So the first principal component is the top eigenvector of C, its variance is the top eigenvalue, and the next components are the following eigenvectors, each the direction of greatest remaining variance perpendicular to the ones before.

::: math
\[ C = \frac{X^{\mathsf T}X}{n-1}, \qquad \operatorname{Var}(\mathbf u\cdot\mathbf x) = \mathbf u^{\mathsf T}C\,\mathbf u, \qquad \max_{\|\mathbf u\|=1}\mathbf u^{\mathsf T}C\mathbf u = \lambda_1 \text{ at } \mathbf u = \mathbf v_1 \]
- $X$: the centred data, one row per point; $n$: the number of points. Through the SVD X = UΣVᵀ: the components are V's columns and λᵢ = σᵢ²/(n − 1).
In code: make 500 correlated 2D points, compute the variance of their projections for 180 directions, and check that the best direction and its variance match the top eigenvector and eigenvalue of C.
:::

Predict before running: the data are stretched along a line at about 30°. At what angle will the variance be smallest?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_digits
np.set_printoptions(suppress=True, precision=4)

rng = np.random.default_rng(0)
th = math.radians(30)
Rot = np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
pts = (rng.normal(size=(500, 2)) * [3.0, 1.0]) @ Rot.T + [5.0, 2.0]
Xc = pts - pts.mean(axis=0)
C = Xc.T @ Xc / (len(Xc) - 1)
angles = np.radians(np.arange(180))
var = [np.var(Xc @ [math.cos(a), math.sin(a)], ddof=1) for a in angles]
lam, V = np.linalg.eigh(C)
print(f"largest variance {max(var):.4f} at {np.degrees(angles[np.argmax(var)]):.0f} deg; smallest {min(var):.4f} at {np.degrees(angles[np.argmin(var)]):.0f} deg")
print(f"eigenvalues of C: {lam[::-1].round(4)}; top eigenvector angle {math.degrees(math.atan2(V[1, 1], V[0, 1])) % 180:.1f} deg")
fig, axes = plt.subplots(1, 2, figsize=(10, 4))
axes[0].plot(pts[:, 0], pts[:, 1], ".", alpha=0.4)
for k in (1, 0):
    axes[0].annotate("", pts.mean(axis=0) + 2 * math.sqrt(lam[k]) * V[:, k], pts.mean(axis=0), arrowprops=dict(arrowstyle="->", lw=2))
axes[0].set_aspect("equal")
axes[1].plot(np.degrees(angles), var); axes[1].set_xlabel("direction (degrees)"); axes[1].set_ylabel("variance of projections")
plt.show()
```

```output
largest variance 8.7383 at 30 deg; smallest 0.9378 at 120 deg
eigenvalues of C: [8.7383 0.9378]; top eigenvector angle 30.1 deg
```

The variance of the projections peaks at about 30°, the direction the data were stretched along, and is smallest about 90° away, at roughly 120°. The largest and smallest values over the 180 directions match the two eigenvalues of C, and the top eigenvector points along the peak, so a search over directions and an eigenvalue computation give the same answer. The arrows in the scatter plot are the two principal components, drawn two standard deviations long.

## 2. To standardise or not

PCA maximises variance, and variance depends on units. Suppose one column is height in centimetres (spread about 10) and another is income in pounds (spread about 10,000). Income's variance is a million times larger, so the first component points almost exactly along income, whatever the actual relationships are. Measure height in millimetres instead and its variance grows a hundredfold: the components change although the people have not.

When columns have different units, or very different scales for uninteresting reasons, **standardise** first: divide each centred column by its standard deviation, so every column has variance 1. PCA on standardised data is PCA on the **correlation matrix** rather than the covariance matrix, and it looks at how variables move together, not at their raw sizes. When all columns share the same units and their sizes matter, such as pixel brightnesses, leave them as they are.

::: math
\[ z_{ij} = \frac{x_{ij} - \bar x_j}{s_j}, \qquad \frac{Z^{\mathsf T}Z}{n-1} = \text{correlation matrix}, \quad \text{entries } r_{jk} = \frac{C_{jk}}{s_js_k} \]
- $s_j$: the standard deviation of column j.
In code: create height, weight and income for 300 people where height and weight are correlated, run PCA on raw and standardised data, and compare the first component.
:::

Predict before running: on the raw data, which variable will dominate the first component?

```python type
n = 300
height = rng.normal(170, 10, n)
weight = 0.9 * (height - 170) + rng.normal(70, 6, n)
income = rng.normal(30000, 8000, n)
D = np.column_stack([height, weight, income])
def first_component(M):
    Mc = M - M.mean(axis=0)
    _, s, Vt = np.linalg.svd(Mc, full_matrices=False)
    v = Vt[0] * np.sign(Vt[0][np.argmax(np.abs(Vt[0]))])
    return v, s ** 2 / np.sum(s ** 2)
v_raw, r_raw = first_component(D)
Z = (D - D.mean(axis=0)) / D.std(axis=0, ddof=1)
v_std, r_std = first_component(Z)
print("raw:          first component (height, weight, income) =", v_raw.round(4), " explains", f"{r_raw[0]:.4%}")
print("standardised: first component (height, weight, income) =", v_std.round(4), " explains", f"{r_std[0]:.1%}")
```

```output
raw:          first component (height, weight, income) = [-0. -0.  1.]  explains 99.9997%
standardised: first component (height, weight, income) = [ 0.7071  0.7067 -0.0261]  explains 61.2%
```

On raw data the first component is essentially (0, 0, 1), pure income, and it "explains" more than 99.99% of the variance, simply because income is measured in large numbers. After standardising, the first component weights height and weight about equally, about 0.7 each, with almost nothing on income: it has found the real relationship, that taller people tend to weigh more, which carries about 61% of the standardised variance. Income, unrelated to either, becomes a component of its own.

::: challenge PCA by the SVD [easy]
Write `pca(X, k)` returning (components, ratios): `components` is a k × d array whose rows are the first k principal components of the data X (n × d, one row per point), and `ratios` is a length-k array of the fraction of total variance each explains. Centre the columns, use `np.linalg.svd` with `full_matrices=False`, and compute variances as σᵢ²/(n − 1). Do not use scikit-learn.
```python starter
def pca(X, k):
    X = np.asarray(X, dtype=float)
    U, s, Vt = np.linalg.svd(X, full_matrices=False)
    var = s ** 2 / (len(X) - 1)
    return Vt[:k], var[:k] / var.sum()
```
```python solution
def pca(X, k):
    X = np.asarray(X, dtype=float)
    Xc = X - X.mean(axis=0)
    U, s, Vt = np.linalg.svd(Xc, full_matrices=False)
    var = s ** 2 / (len(X) - 1)
    return Vt[:k], var[:k] / var.sum()
```
```python test
assert "sklearn" not in _source and "PCA(" not in _source, "Use the SVD directly."
_c, _r = pca(pts + [100.0, -300.0], 2)
assert math.isclose(abs(_c[0] @ [math.cos(th), math.sin(th)]), 1, abs_tol=0.01), "The first component of the section 1 data points along 30 degrees wherever the data sit. Centre the data before the SVD, or the mean dominates."
_c, _r = pca(pts, 2)
assert np.allclose(_r.sum(), 1) and _r[0] > 0.85, "Two components of 2D data explain all the variance, mostly the first."
_c, _r = pca(Z, 1)
assert _c.shape == (1, 3) and abs(_c[0, 2]) < 0.3, "Standardised data: income is not in the first component."
"SUCCESS: You computed principal components with the SVD."
```
Hint: Subtract `X.mean(axis=0)` before the SVD. Without centring, the first "component" points towards the data's average position rather than along its spread.
:::

## 3. How many components? Handwritten digits

The digits dataset from scikit-learn holds 1797 images of handwritten digits, each 8 × 8 pixels, so 64 numbers per image. PCA finds 64 components, ordered by variance. The **explained variance ratio** of each is its eigenvalue divided by the sum of all eigenvalues, and the cumulative sum says how much of the total variation the first k components capture together. A common rule keeps enough components for 90% or 95%, or looks for the "elbow" where the curve of eigenvalues flattens out (a **scree plot**).

Two components are enough to draw a picture. Projecting every image onto the first two components gives a 2D scatter plot in which images of the same digit tend to cluster together, even though PCA never saw the labels. That is PCA as a first look at data: not perfect separation, but a map of the main structure.

::: math
\[ \text{ratio}_i = \frac{\lambda_i}{\sum_j\lambda_j}, \qquad \text{cumulative}_k = \frac{\lambda_1 + \cdots + \lambda_k}{\sum_j\lambda_j}, \qquad \text{scores} = X_c\,V_k \]
- $V_k$: the first k components as columns; the scores are each point's coordinates along them.
In code: run PCA on the digits, print how many components reach 50%, 90% and 95%, plot the cumulative curve, and draw the 2D scores coloured by the true digit.
:::

Predict before running: out of 64, how many components will it take to capture 90% of the variance?

```python type
digits = load_digits()
Xd = digits.data; yd = digits.target
Xdc = Xd - Xd.mean(axis=0)
Ud, sd, Vtd = np.linalg.svd(Xdc, full_matrices=False)
ratio = sd ** 2 / np.sum(sd ** 2); cum = np.cumsum(ratio)
print("data shape:", Xd.shape, "  first five ratios:", ratio[:5].round(4))
for target in (0.5, 0.9, 0.95):
    print(f"components for {target:.0%}: {int(np.searchsorted(cum, target) + 1)}")
scores = Xdc @ Vtd[:2].T
fig, axes = plt.subplots(1, 2, figsize=(11, 4))
axes[0].plot(np.arange(1, 65), cum, ".-"); axes[0].set_xlabel("components kept"); axes[0].set_ylabel("cumulative variance")
sc = axes[1].scatter(scores[:, 0], scores[:, 1], c=yd, cmap="tab10", s=6)
fig.colorbar(sc, ax=axes[1], label="digit")
plt.show()
```

```output
data shape: (1797, 64)   first five ratios: [0.1489 0.1362 0.1179 0.0841 0.0578]
components for 50%: 5
components for 90%: 21
components for 95%: 29
```

The first component alone explains about 15% of the variance, and the ratios fall slowly after that. Half the variance needs 5 components, 90% needs 21 and 95% needs 29, out of 64: the images are highly redundant but not trivially so. In the 2D scatter, zeros, fours and sixes form fairly clear islands while digits such as 1, 7 and 9 overlap; two dimensions keep only about 29% of the variance, enough for a rough map.

::: challenge Components for a variance target [medium]
Write `components_needed(X, target)` that returns the smallest k (an `int`) such that the first k principal components of X explain at least `target` (a fraction between 0 and 1) of the total variance. Centre X, compute the singular values, and use a cumulative sum. Guard against rounding: treat the cumulative total as reaching `target` if it is within 1e-12 of it.
```python starter
def components_needed(X, target):
    X = np.asarray(X, dtype=float)
    s = np.linalg.svd(X - X.mean(axis=0), compute_uv=False)
    cum = np.cumsum(s) / np.sum(s)
    return int(np.searchsorted(cum, target))
```
```python solution
def components_needed(X, target):
    X = np.asarray(X, dtype=float)
    s = np.linalg.svd(X - X.mean(axis=0), compute_uv=False)
    var = s ** 2
    cum = np.cumsum(var) / np.sum(var)
    return int(np.argmax(cum >= target - 1e-12) + 1)
```
```python test
assert components_needed(Xd, 0.9) == 21, "Digits need 21 components for 90%. Variances are singular values squared, and k counts from 1."
assert components_needed(Xd, 0.5) == 5, "Five components for half the variance."
assert components_needed(pts, 1.0) == 2, "All the variance of 2D data needs both components; allow for rounding."
assert components_needed(np.column_stack([np.arange(10.0), 2 * np.arange(10.0)]), 0.99) == 1, "Points on a line need one component."
"SUCCESS: You chose the number of components from a variance target."
```
Hint: Two mistakes in the starter: variances are s², not s, and `searchsorted` returns an index starting at 0, so add 1. `np.argmax(cum >= target - 1e-12)` finds the first index that reaches the target.
:::

## 4. Reconstruction and denoising

Keeping k components means replacing each point by its projection onto the k-dimensional subspace they span: x̂ = mean + V_k V_kᵀ(x − mean). The squared error, averaged over the data, is exactly the sum of the discarded eigenvalues, so the explained-variance curve also tells you the reconstruction error. This is the [projection](#/notebook-lab?lesson=math-least-squares) P = QQᵀ from least squares, with Q = V_k.

That projection removes noise as well. Real structure concentrates in the top components; random noise spreads evenly over all 64 directions. Projecting a noisy image onto the top 20 components keeps nearly all of the structure but only about 20/64 of the noise. The demo adds strong noise to digit images and compares them with their projections.

::: math
\[ \hat{\mathbf x} = \bar{\mathbf x} + V_kV_k^{\mathsf T}(\mathbf x - \bar{\mathbf x}), \qquad \frac{1}{n-1}\sum_i\|\mathbf x_i - \hat{\mathbf x}_i\|^2 = \sum_{j>k}\lambda_j \]
- Noise of variance σ² per pixel: about kσ² of it survives the projection, out of 64σ².
In code: check the reconstruction-error formula for k = 10, then add noise to the digits, project onto 20 components learned from clean data, and compare the errors and pictures.
:::

Predict before running: noise with standard deviation 4 is added to every pixel. After projecting onto 20 components, how much smaller will the error be?

```python type
k = 10
Vk = Vtd[:k].T
rec = Xd.mean(axis=0) + Xdc @ Vk @ Vk.T
lam_d = sd ** 2 / (len(Xd) - 1)
print(f"k = 10: mean squared reconstruction error {np.sum((Xd - rec) ** 2) / (len(Xd) - 1):.2f} vs sum of discarded eigenvalues {lam_d[k:].sum():.2f}")
noisy = Xd + rng.normal(0, 4, Xd.shape)
V20 = Vtd[:20].T
den = Xd.mean(axis=0) + (noisy - Xd.mean(axis=0)) @ V20 @ V20.T
rms = lambda E: math.sqrt(np.mean(E ** 2))
print(f"rms error: noisy {rms(noisy - Xd):.3f}, denoised {rms(den - Xd):.3f}")
fig, axes = plt.subplots(3, 6, figsize=(8, 4))
for col in range(6):
    for row, img in enumerate([Xd, noisy, den]):
        axes[row, col].imshow(img[col].reshape(8, 8), cmap="gray_r"); axes[row, col].axis("off")
plt.show()
```

```output
k = 10: mean squared reconstruction error 314.69 vs sum of discarded eigenvalues 314.69
rms error: noisy 4.002, denoised 2.637
```

The reconstruction error from 10 components matches the sum of the 54 discarded eigenvalues exactly, as the formula says. Noise with standard deviation 4 gives an rms error of about 4; projecting onto 20 components cuts it to about 2.6, removing most of the noise while keeping the digit shapes, as the third row of pictures shows. The error does not fall all the way to 4·√(20/64) ≈ 2.2, because 20 components also lose some genuine detail.

## 5. What PCA cannot do

PCA finds directions of large variance, and three limitations follow. Variance is not importance: in a medical dataset the most variable measurement may be irrelevant to the disease, and the tiny-variance direction may be the one that matters. Variance is sensitive to **outliers**: because it squares distances, a single extreme point can swing the first component towards itself. And PCA is **linear**: data lying along a curve, such as a circle or a spiral, cannot be flattened by any choice of straight axes.

Finally, components have no fixed sign: v and −v are equally good eigenvectors, so different software, or the same software on slightly different data, may flip them. Interpret components by their pattern of weights, never by their signs alone. Methods such as robust PCA, kernel PCA and manifold learning (t-SNE, UMAP) address the outlier and curvature problems, each with its own trade-offs.

::: math
\[ \lambda_1 = \max_{\|\mathbf u\|=1}\frac{1}{n-1}\sum_i(\mathbf u\cdot\mathbf x_i)^2 \]
- Each point contributes its squared projection, so one point at distance 50 contributes as much as 2500 points at distance 1.
In code: add one outlier to the section 1 data and measure how far the first component turns, then run PCA on points spread around a circle and look at the explained variance.
:::

Predict before running: for points evenly spread around a circle, what fraction of the variance will the first component explain?

```python type
def first_angle(P):
    Pc = P - P.mean(axis=0)
    v = np.linalg.svd(Pc, full_matrices=False)[2][0]
    return math.degrees(math.atan2(v[1], v[0])) % 180
with_outlier = np.vstack([pts, pts.mean(axis=0) + [0.0, 60.0]])
print(f"first component: {first_angle(pts):.1f} deg; with one outlier out of 501 points: {first_angle(with_outlier):.1f} deg")
t = np.linspace(0, 2 * math.pi, 400, endpoint=False)
circle = np.column_stack([np.cos(t), np.sin(t)]) + 0.02 * rng.normal(size=(400, 2))
_, sc_, _ = np.linalg.svd(circle - circle.mean(axis=0), full_matrices=False)
print("circle: explained variance ratios", (sc_ ** 2 / np.sum(sc_ ** 2)).round(3))
```

```output
first component: 30.1 deg; with one outlier out of 501 points: 58.1 deg
circle: explained variance ratios [0.502 0.498]
```

One point among 501, placed 60 units above the centre, turns the first component from about 30° to about 58°, almost halfway towards the outlier's direction at 90°, because its squared distance outweighs hundreds of ordinary points. For the circle, the two components explain about 50% each: PCA sees no preferred direction and cannot tell that the data are really one-dimensional, a single angle going round. Recognising these cases is part of using PCA well.

## Reference: principal component analysis

- Centre the data; covariance C = XᵀX/(n − 1). Components = eigenvectors of C = right singular vectors of X; variances λᵢ = σᵢ²/(n − 1).
- The first component maximises the variance of projections uᵀCu; each next one maximises what remains, perpendicular to the rest.
- Standardise when columns have different units or arbitrary scales (PCA on the correlation matrix).
- Explained variance ratio λᵢ/Σλⱼ; keep enough for 90–95% or cut at the elbow of the scree plot.
- Reconstruction x̂ = x̄ + V_kV_kᵀ(x − x̄); mean squared error = sum of discarded eigenvalues; projection also removes noise.
- Limits: variance is not importance, outliers swing components, curved structure is invisible, signs are arbitrary.

As a transfer task, run PCA on the 13 chemical measurements of scikit-learn's wine dataset (`load_wine`), first raw and then standardised, and compare how well the first two components separate the three grape varieties in a scatter plot. The next lesson studies the symmetric matrices that covariance matrices belong to: positive-definite matrices and quadratic forms.
