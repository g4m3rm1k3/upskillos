# Orthogonality and Gram–Schmidt

A JPEG image is stored as a set of coefficients, one for each of 64 cosine patterns in every 8 × 8 block of pixels. To find a coefficient, the encoder does not solve a 64 × 64 system: it takes a single dot product, because the cosine patterns are **orthogonal**, mutually perpendicular. The same property makes GPS calculations stable, lets signal processors separate radio channels, and makes the eigenvectors of symmetric matrices so convenient.

[Change of basis](#/notebook-lab?lesson=math-change-of-basis) showed that in a slanted basis, finding coordinates means solving a system, and dot products give the wrong answer. This lesson is about the opposite case. It shows why perpendicular bases make everything easy, what orthogonal matrices preserve, and how the **Gram–Schmidt** process turns any basis into a perpendicular one. It then shows how the obvious version of Gram–Schmidt fails in floating point and how a small rearrangement fixes it, and ends by applying the same process to functions instead of arrows.

Prerequisites: [projections and closest points](#/notebook-lab?lesson=math-projections-and-closest-points), [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames) and [change of basis](#/notebook-lab?lesson=math-change-of-basis). Run the demos in order: the first one imports the libraries the rest use.

## 1. Orthonormal bases: coordinates are dot products

Vectors q₁, …, qₖ are **orthonormal** when each has length 1 and each pair is perpendicular: qᵢ · qⱼ is 1 when i = j and 0 otherwise. Orthonormal vectors are automatically independent: dot both sides of c₁q₁ + ⋯ + cₖqₖ = 0 with qᵢ and every term vanishes except cᵢ, so cᵢ = 0.

With an orthonormal basis, coordinates are free. If x = c₁q₁ + ⋯ + cₙqₙ, dotting with qᵢ leaves cᵢ = qᵢ · x. Lengths are free too: ‖x‖² is the sum of the cᵢ², which is Pythagoras in n dimensions, called **Parseval's identity**. The discrete cosine basis used by JPEG is orthonormal, so an encoder finds each coefficient with one dot product, and the sizes of the coefficients tell it directly how much of the signal's energy each pattern carries.

::: math
\[ \mathbf q_i\cdot\mathbf q_j = \delta_{ij}, \qquad c_i = \mathbf q_i\cdot\mathbf x, \qquad \|\mathbf x\|^2 = \sum_i c_i^2 \]
- $\delta_{ij}$: 1 when i = j, else 0. The discrete cosine basis in 8 dimensions: \( q_k[j] = s_k\cos\frac{\pi(2j+1)k}{16} \), with \(s_0 = \sqrt{1/8}\), \(s_k = \sqrt{2/8}\).
In code: build the 8 discrete cosine vectors, check they are orthonormal, find a signal's coefficients by dot products, rebuild the signal from its three largest coefficients, and plot the result.
:::

Predict before running: the signal is a smooth ramp of 8 values. Which coefficients will be large: those of slowly varying patterns, or those of fast ones?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

N = 8
j = np.arange(N)
Qc = np.array([(math.sqrt(1 / N) if k == 0 else math.sqrt(2 / N)) * np.cos(math.pi * (2 * j + 1) * k / (2 * N)) for k in range(N)]).T
print("columns orthonormal (Q^T Q = I):", np.allclose(Qc.T @ Qc, np.eye(N)))
signal = np.array([10, 11, 13, 14, 16, 17, 19, 22], dtype=float)
coef = Qc.T @ signal
print("coefficients:", coef)
print(f"|signal|^2 = {signal @ signal:.4f}, sum of coefficients^2 = {coef @ coef:.4f}")
keep = np.argsort(np.abs(coef))[::-1][:3]
approx = Qc[:, keep] @ coef[keep]
print("kept patterns:", sorted(keep.tolist()), " rebuilt:", approx.round(2))
plt.plot(signal, "o-", label="signal"); plt.plot(approx, "s--", label="3 coefficients"); plt.legend()
plt.show()
```

```output
columns orthonormal (Q^T Q = I): True
coefficients: [ 43.1335 -10.5168   0.9239  -1.6913   0.7071  -0.6319   0.3827   0.3696]
|signal|^2 = 1976.0000, sum of coefficients^2 = 1976.0000
kept patterns: [0, 1, 3]  rebuilt: [ 9.39 11.04 13.16 14.69 15.81 17.34 19.46 21.11]
```

The eight cosine vectors are orthonormal. The ramp's coefficients are dominated by the first two: about 43.13 for the constant pattern and −10.52 for the slowest cosine, with the other six all below 1.7 in size. The sums of squares agree, 1976 both ways, as Parseval's identity requires. Keeping just three of the eight numbers rebuilds the ramp to within about 0.9 at every point, and most points much closer. JPEG does exactly this in two dimensions, throwing away the small coefficients of fast patterns that the eye barely notices.

## 2. Orthogonal matrices preserve lengths and angles

A square matrix Q whose columns are orthonormal is called an **orthogonal matrix** (the name is traditional; orthonormal would be more accurate). The orthonormality conditions say exactly that QᵀQ = I, so Q⁻¹ = Qᵀ, the fact you used for rotation frames in [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames). Because (Qx) · (Qy) = xᵀQᵀQy = x · y, an orthogonal matrix preserves every dot product, and hence every length and angle. It can only rotate or reflect, and its determinant is +1 or −1.

This is why numerical algorithms love orthogonal matrices. Multiplying by Q never magnifies rounding errors, because it cannot magnify anything. A general matrix can stretch some directions enormously, and applying it repeatedly can turn small errors into large ones. The algorithms in the next few lessons, QR and the SVD, are built from orthogonal steps for this reason.

::: math
\[ Q^{\mathsf T}Q = I, \qquad (Q\mathbf x)\cdot(Q\mathbf y) = \mathbf x\cdot\mathbf y, \qquad \|Q\mathbf x\| = \|\mathbf x\|, \qquad \det Q = \pm1 \]
- Rotations have det +1; reflections have det −1.
In code: check that the cosine matrix preserves lengths and angles, then apply an orthogonal matrix and a non-orthogonal matrix of determinant 1 to a vector 200 times and compare the lengths.
:::

Predict before running: the shear [[1, 0.3], [0, 1]] has determinant 1. After 200 applications, how long is a unit vector?

```python type
rng = np.random.default_rng(0)
x = rng.normal(size=N); y = rng.normal(size=N)
print(f"length {np.linalg.norm(x):.6f} -> {np.linalg.norm(Qc @ x):.6f};  x.y {x @ y:.6f} -> {(Qc @ x) @ (Qc @ y):.6f};  det Q = {np.linalg.det(Qc):+.4f}")
th = 0.3
R = np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
Sh = np.array([[1.0, 0.3], [0.0, 1.0]])
vr = vs = np.array([0.0, 1.0])
for _ in range(200):
    vr = R @ vr; vs = Sh @ vs
print(f"after 200 steps: rotation length {np.linalg.norm(vr):.12f}, shear length {np.linalg.norm(vs):.4f}")
```

```output
length 1.862653 -> 1.862653;  x.y -1.467987 -> -1.467987;  det Q = +1.0000
after 200 steps: rotation length 1.000000000000, shear length 60.0083
```

The cosine matrix keeps the length and the dot product unchanged, and its determinant is +1, so in eight dimensions it is a pure rotation, with no reflection. After 200 rotations the unit vector still has length 1 to twelve decimal places. After 200 shears it has length about 60: the shear has determinant 1, so it preserves area, but it stretches lengths, and repeating it compounds the stretch. Preserving area is not the same as preserving lengths.

::: challenge Coordinates in an orthonormal basis [easy]
Write `ortho_coords(Q, x)` that returns the coordinates of x in the orthonormal basis given by the columns of Q, using dot products (one matrix–vector product) rather than solving a system. First check that the columns really are orthonormal (QᵀQ equal to the identity within 1e-10) and raise `ValueError` otherwise, since dot products give wrong coordinates in any other basis.
```python starter
def ortho_coords(Q, x):
    Q = np.asarray(Q, dtype=float)
    return Q @ np.asarray(x, dtype=float)
```
```python solution
def ortho_coords(Q, x):
    Q = np.asarray(Q, dtype=float)
    if not np.allclose(Q.T @ Q, np.eye(Q.shape[1]), atol=1e-10):
        raise ValueError("columns are not orthonormal")
    return Q.T @ np.asarray(x, dtype=float)
```
```python test
assert "solve" not in _source and "inv(" not in _source, "Use dot products: no solving or inverting."
_s = 1 / math.sqrt(2)
assert np.allclose(ortho_coords([[_s, -_s], [_s, _s]], [1, 1]), [math.sqrt(2), 0]), "Coordinates are Q^T x (dot each column with x), not Q x."
assert np.allclose(ortho_coords(Qc, signal), coef), "The discrete cosine coefficients."
try:
    ortho_coords([[1, 1], [0, 1]], [1, 2])
except ValueError:
    pass
else:
    assert False, "A slanted basis is not orthonormal: raise ValueError."
"SUCCESS: You found coordinates with dot products, after checking that this is allowed."
```
Hint: The coordinate along column i is column i · x, and stacking those dot products is Qᵀx. Check `np.allclose(Q.T @ Q, np.eye(k))` first, where k is the number of columns.
:::

## 3. Gram–Schmidt: making a basis perpendicular

Given independent vectors a₁, …, aₖ, the **Gram–Schmidt** process builds orthonormal q₁, …, qₖ spanning the same space, one at a time. Normalise a₁ to get q₁. Take a₂, subtract its projection onto q₁, which removes the part pointing along q₁, and normalise what is left to get q₂. Take a₃, subtract its projections onto q₁ and q₂, normalise, and so on. Each step uses the projection from [projections and closest points](#/notebook-lab?lesson=math-projections-and-closest-points): the part of a along a unit vector q is (q · a) q.

At step j, what remains after subtracting is the part of aⱼ perpendicular to everything so far. If it is zero, aⱼ was a combination of the earlier vectors, so Gram–Schmidt also detects dependence. And because each qⱼ is built from a₁, …, aⱼ only, the first j of the q's span the same space as the first j of the a's. That property is what makes the [QR decomposition](#/notebook-lab?lesson=math-qr-decomposition) of the lesson after next work.

::: math
\[ \mathbf w_j = \mathbf a_j - \sum_{i<j}(\mathbf q_i\cdot\mathbf a_j)\,\mathbf q_i, \qquad \mathbf q_j = \frac{\mathbf w_j}{\|\mathbf w_j\|} \]
- $\mathbf w_j$: the part of $\mathbf a_j$ perpendicular to all earlier $\mathbf q_i$. If $\mathbf w_j = \mathbf 0$, the vectors are dependent.
In code: run Gram–Schmidt on three vectors in 3D, printing each step, then check the result is orthonormal and spans the same space.
:::

Predict before running: a₁ = (3, 0, 0) and a₂ = (2, 2, 0). What is q₂?

```python type
def gram_schmidt_classical(A):
    A = np.asarray(A, dtype=float)
    Q = np.zeros_like(A)
    for j in range(A.shape[1]):
        w = A[:, j] - Q[:, :j] @ (Q[:, :j].T @ A[:, j])
        Q[:, j] = w / np.linalg.norm(w)
    return Q

A3 = np.array([[3.0, 2.0, 1.0], [0.0, 2.0, 1.0], [0.0, 0.0, 4.0]])
Q3 = np.zeros((3, 3))
for jj in range(3):
    a = A3[:, jj]; w = a.copy()
    for i in range(jj):
        w = w - (Q3[:, i] @ a) * Q3[:, i]
    Q3[:, jj] = w / np.linalg.norm(w)
    print(f"a{jj + 1} = {a}: perpendicular part w = {w}, q{jj + 1} = {Q3[:, jj]}")
print("orthonormal:", np.allclose(Q3.T @ Q3, np.eye(3)), "  same as the function:", np.allclose(Q3, gram_schmidt_classical(A3)))
print("A = Q R with R upper triangular:\n", Q3.T @ A3)
```

```output
a1 = [3. 0. 0.]: perpendicular part w = [3. 0. 0.], q1 = [1. 0. 0.]
a2 = [2. 2. 0.]: perpendicular part w = [0. 2. 0.], q2 = [0. 1. 0.]
a3 = [1. 1. 4.]: perpendicular part w = [0. 0. 4.], q3 = [0. 0. 1.]
orthonormal: True   same as the function: True
A = Q R with R upper triangular:
 [[3. 2. 1.]
 [0. 2. 1.]
 [0. 0. 4.]]
```

Here Gram–Schmidt just recovers the standard axes, because the vectors were chosen to make each step visible. q₁ is a₁ normalised, (1, 0, 0). a₂'s part along q₁ is 2, so its perpendicular part is (0, 2, 0) and q₂ = (0, 1, 0). a₃ loses its parts along q₁ and q₂, leaving (0, 0, 4). The last line computes R = QᵀA, which comes out upper triangular: each aⱼ is a combination of q₁, …, qⱼ only. That is the QR factorisation A = QR, the subject of a coming lesson.

## 4. Classical versus modified Gram–Schmidt

The formula in section 3 computes all the projections of aⱼ from the original aⱼ: **classical** Gram–Schmidt. In exact arithmetic that is fine. In floating point, when the vectors are nearly dependent, the perpendicular part wⱼ is a small difference of large numbers, and the rounding errors in it are not perpendicular to the earlier q's. The q's it produces can be far from orthogonal.

**Modified** Gram–Schmidt does the same subtractions in a different order. It subtracts the projection onto q₁ first, then computes the projection onto q₂ from the already-reduced vector, and so on. Each subtraction removes the error introduced by the previous ones along that direction. The arithmetic count is identical, but the loss of orthogonality grows with the condition number instead of its square. Libraries go one step further and use Householder reflections, which are orthogonal by construction.

::: math
\[ \text{classical: } r_{ij} = \mathbf q_i\cdot\mathbf a_j, \qquad \text{modified: } \mathbf w \leftarrow \mathbf a_j;\ \text{for } i<j:\ r_{ij} = \mathbf q_i\cdot\mathbf w,\ \mathbf w \leftarrow \mathbf w - r_{ij}\mathbf q_i \]
- Loss of orthogonality ‖QᵀQ − I‖: classical about ε·cond(A)², modified about ε·cond(A), Householder about ε. Here ε ≈ 2.2 × 10⁻¹⁶.
In code: run classical and modified Gram–Schmidt and NumPy's Householder QR on Hilbert matrices of increasing size, and measure how far each QᵀQ is from the identity.
:::

Predict before running: for the 10 × 10 Hilbert matrix (condition number about 10¹³), roughly how far from orthogonal will classical Gram–Schmidt's Q be?

```python type
def gram_schmidt_modified(A):
    A = np.asarray(A, dtype=float)
    Q = np.zeros_like(A)
    for j in range(A.shape[1]):
        w = A[:, j].copy()
        for i in range(j):
            w -= (Q[:, i] @ w) * Q[:, i]
        Q[:, j] = w / np.linalg.norm(w)
    return Q

def hilbert(n):
    i = np.arange(n)
    return 1.0 / (i[:, None] + i[None, :] + 1)

print(" n   cond(A)     classical    modified    Householder")
for n in (4, 6, 8, 10):
    H = hilbert(n)
    errs = [np.linalg.norm(Qx.T @ Qx - np.eye(n)) for Qx in (gram_schmidt_classical(H), gram_schmidt_modified(H), np.linalg.qr(H)[0])]
    print(f"{n:2d}  {np.linalg.cond(H):9.1e}   {errs[0]:9.1e}   {errs[1]:9.1e}   {errs[2]:9.1e}")
```

```output
 n   cond(A)     classical    modified    Householder
 4    1.6e+04     6.8e-11     4.1e-13     6.4e-16
 6    1.5e+07     6.7e-05     2.7e-10     9.1e-16
 8    1.5e+10     1.4e+00     7.3e-07     7.9e-16
10    1.6e+13     3.5e+00     2.6e-04     1.4e-15
```

For small, well-conditioned problems all three methods are orthogonal to many digits. As the condition number grows, classical Gram–Schmidt's Q collapses: from n = 8 on its columns are not orthogonal at all, with an error bigger than 1. Modified Gram–Schmidt loses orthogonality much more slowly, roughly in proportion to the condition number, and Householder QR stays at about 10⁻¹⁵ regardless. The same formula, rearranged, makes the difference between a usable answer and a useless one.

::: challenge Modified Gram–Schmidt [medium]
Write `gram_schmidt(A, tol=1e-10)` that returns Q with orthonormal columns spanning the columns of A, using modified Gram–Schmidt: subtract each projection from the running vector, not from the original column. Raise `ValueError` if a column's remaining perpendicular part has length below `tol` times the column's original length, because then the columns are dependent. Do not use `np.linalg.qr`.
```python starter
def gram_schmidt(A, tol=1e-10):
    A = np.asarray(A, dtype=float)
    Q = np.zeros_like(A)
    for j in range(A.shape[1]):
        w = A[:, j].copy()
        for i in range(j):
            w -= (Q[:, i] @ A[:, j]) * Q[:, i]
        Q[:, j] = w
    return Q
```
```python solution
def gram_schmidt(A, tol=1e-10):
    A = np.asarray(A, dtype=float)
    Q = np.zeros_like(A)
    for j in range(A.shape[1]):
        w = A[:, j].copy()
        for i in range(j):
            w -= (Q[:, i] @ w) * Q[:, i]
        norm = np.linalg.norm(w)
        if norm < tol * np.linalg.norm(A[:, j]):
            raise ValueError("columns are dependent")
        Q[:, j] = w / norm
    return Q
```
```python test
assert "qr(" not in _source, "Build Q yourself."
_Q = gram_schmidt(A3)
assert np.allclose(_Q, np.eye(3)), "The example from section 3 gives the standard axes. Normalise each column."
_Q = gram_schmidt([[1, 1], [1, 0], [0, 1]])
assert np.allclose(_Q.T @ _Q, np.eye(2)) and np.allclose(_Q[:, 0], [1 / math.sqrt(2), 1 / math.sqrt(2), 0]), "Two vectors in 3D."
_H = hilbert(8)
_Qh = gram_schmidt(_H)
assert np.linalg.norm(_Qh.T @ _Qh - np.eye(8)) < 1e-4, "Modified Gram-Schmidt: project the running vector w, not the original column."
try:
    gram_schmidt([[1, 2], [2, 4]])
except ValueError:
    pass
else:
    assert False, "Dependent columns leave a zero perpendicular part: raise ValueError."
"SUCCESS: You built an orthonormal basis with modified Gram-Schmidt."
```
Hint: Use `Q[:, i] @ w` (the vector as reduced so far), not `Q[:, i] @ A[:, j]`. Compare the norm of w with tol times the original column's norm before dividing.
:::

## 5. Orthogonal functions: Legendre polynomials

Nothing in Gram–Schmidt needs arrows. It needs only a dot product, and for functions on an interval the natural one is f · g = ∫ f(x) g(x) dx, an infinite-dimensional version of multiply-and-add. Two functions are orthogonal when that integral is zero; sin x and cos x are orthogonal on [−π, π], which is the foundation of Fourier series.

Apply Gram–Schmidt to the monomials 1, x, x², x³ with the dot product ∫₋₁¹ f g dx and you get the **Legendre polynomials** (up to scaling): 1, x, x² − ⅓, x³ − ⅗x. They are the orthogonal basis behind Gaussian quadrature, the most accurate common way to compute integrals numerically, and behind the shapes of atomic orbitals. The monomial basis, by contrast, is badly slanted: on [0, 1], x⁹ and x¹⁰ are almost the same function, which is why fitting high-degree polynomials in the monomial basis is so badly conditioned.

::: math
\[ \langle f, g\rangle = \int_{-1}^{1} f(x)\,g(x)\,dx, \qquad p_j = x^j - \sum_{i<j}\frac{\langle x^j, p_i\rangle}{\langle p_i, p_i\rangle}\,p_i \]
- Without normalising, each step subtracts the projection onto $p_i$ divided by $\langle p_i, p_i\rangle$. The results are monic Legendre polynomials (leading coefficient 1).
In code: run Gram–Schmidt on 1, x, x², x³ with SymPy integrals, check the results are orthogonal, and compare with SymPy's built-in Legendre polynomials.
:::

Predict before running: is x orthogonal to x² on [−1, 1]? Why?

```python type
xs = sp.symbols("x")
ip = lambda f, g: sp.integrate(f * g, (xs, -1, 1))
print("<x, x^2> =", ip(xs, xs ** 2), "  <1, x^2> =", ip(1, xs ** 2))
ps = []
for k in range(4):
    p = xs ** k - sum(ip(xs ** k, q) / ip(q, q) * q for q in ps)
    ps.append(sp.expand(p))
print("Gram-Schmidt on 1, x, x^2, x^3:", ps)
print("all pairs orthogonal:", all(ip(ps[a], ps[b]) == 0 for a in range(4) for b in range(a)))
print("SymPy's Legendre polynomials, made monic:", [sp.expand(sp.legendre(k, xs) / sp.LC(sp.legendre(k, xs), xs)) for k in range(4)])
```

```output
<x, x^2> = 0   <1, x^2> = 2/3
Gram-Schmidt on 1, x, x^2, x^3: [1, x, x**2 - 1/3, x**3 - 3*x/5]
all pairs orthogonal: True
SymPy's Legendre polynomials, made monic: [1, x, x**2 - 1/3, x**3 - 3*x/5]
```

x and x² are orthogonal on [−1, 1] because their product x³ is odd, so its integral over a symmetric interval is zero. But 1 and x² are not orthogonal (the integral is 2/3), which is why the third Gram–Schmidt step subtracts ⅓ from x². The four results, 1, x, x² − ⅓ and x³ − 3x/5, are pairwise orthogonal and match SymPy's Legendre polynomials scaled to leading coefficient 1.

::: challenge Orthogonal polynomials on [0, 1] [hard]
Write `ortho_polys(n)` that returns the list of the first n monic orthogonal polynomials on [0, 1], as SymPy expressions in the symbol `xs` defined above, by Gram–Schmidt on 1, x, …, xⁿ⁻¹ with the inner product ∫₀¹ f g dx. These are the shifted Legendre polynomials, made monic. Return each one expanded.
```python starter
def ortho_polys(n):
    ip01 = lambda f, g: sp.integrate(f * g, (xs, 0, 1))
    ps = []
    for k in range(n):
        p = xs ** k - sum(ip01(xs ** k, q) * q for q in ps)
        ps.append(sp.expand(p))
    return ps
```
```python solution
def ortho_polys(n):
    ip01 = lambda f, g: sp.integrate(f * g, (xs, 0, 1))
    ps = []
    for k in range(n):
        p = xs ** k - sum(ip01(xs ** k, q) / ip01(q, q) * q for q in ps)
        ps.append(sp.expand(p))
    return ps
```
```python test
_p = ortho_polys(4)
assert len(_p) == 4 and _p[0] == 1, "Start from 1."
assert sp.simplify(_p[1] - (xs - sp.Rational(1, 2))) == 0, "On [0, 1], x minus its average 1/2. Divide each projection by <q, q>."
assert sp.simplify(_p[2] - (xs ** 2 - xs + sp.Rational(1, 6))) == 0, "The third is x^2 - x + 1/6."
assert all(sp.integrate(_p[a] * _p[b], (xs, 0, 1)) == 0 for a in range(4) for b in range(a)), "Every pair must be orthogonal on [0, 1]."
"SUCCESS: You built orthogonal polynomials on a new interval with Gram-Schmidt."
```
Hint: Without normalising q, the projection of xᵏ onto q is (⟨xᵏ, q⟩ / ⟨q, q⟩) q. The starter forgets the division.
:::

## Reference: orthogonality

- Orthonormal: qᵢ · qⱼ = δᵢⱼ. Coordinates cᵢ = qᵢ · x; lengths ‖x‖² = Σcᵢ² (Parseval).
- Orthogonal matrix: QᵀQ = I, Q⁻¹ = Qᵀ, preserves lengths and angles, det ±1, never magnifies errors.
- Gram–Schmidt: subtract projections onto earlier q's, then normalise; a zero remainder means dependence; produces A = QR.
- Use modified Gram–Schmidt (project the running vector) or Householder QR; classical loses orthogonality like cond(A)².
- Functions: ⟨f, g⟩ = ∫ f g dx; Gram–Schmidt on monomials gives Legendre polynomials.

As a transfer task, check numerically that sin(kx) and sin(mx) are orthogonal on [0, π] for k ≠ m, using a fine Riemann sum, and find the coefficients of the constant function 1 along sin x, sin 2x, …, sin 5x by dot products divided by π/2, as a preview of Fourier series. The next lesson uses orthogonality to find the closest point in a whole subspace: least squares.
