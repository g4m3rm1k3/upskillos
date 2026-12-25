# Eigenvalues and the characteristic polynomial

Most vectors change direction when a matrix acts on them. A few special directions do not: the matrix only stretches them, shrinks them or flips them. Those directions are the **eigenvectors**, and the stretch factors are the **eigenvalues**. They are the good basis that [change of basis](#/notebook-lab?lesson=math-change-of-basis) handed you without explanation, and they decide how a bridge vibrates, whether a population grows or dies out, where a random web surfer ends up and which features in a dataset carry the most variation.

This lesson finds those directions. It starts with the defining equation and a picture, derives the characteristic polynomial and shows how the trace and determinant fall out of it, then meets the two complications, complex eigenvalues and too few eigenvectors. It ends with how eigenvalues are actually computed, which is not by solving the polynomial.

Prerequisites: [null space and column space](#/notebook-lab?lesson=math-null-space-and-column-space), [determinants](#/notebook-lab?lesson=math-determinants) and [complex numbers](#/notebook-lab?lesson=math-complex-numbers). Run the demos in order: the first one imports the libraries the rest use.

## 1. Directions that do not turn

An eigenvector of a square matrix A is a nonzero vector v with A v = λ v for some number λ, its eigenvalue. A v points along v: same direction if λ > 0, the opposite direction if λ < 0, and squashed to zero if λ = 0. Any multiple of an eigenvector is also an eigenvector with the same eigenvalue, so what matters is the direction, a line through the origin.

You can find these directions by looking. Send a ring of unit vectors through A and draw each vector together with its image. Most images point somewhere else. Along an eigenvector, the image lies on the same line as the vector.

::: math
\[ A\mathbf v = \lambda\mathbf v, \qquad \mathbf v \neq \mathbf 0 \]
- $\lambda$: the eigenvalue, the stretch factor along $\mathbf v$. A negative λ flips the direction; λ = 0 means $\mathbf v$ is in the null space.
In code: take A = [[1, 2], [3, 2]], send 24 unit vectors through it, report the angle between each vector and its image, and draw them.
:::

Predict before running: the eigenvalues of this A turn out to be 4 and −1. What does A do to an eigenvector for −1: stretch it, or flip it?

```python type
import math
import cmath
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

A = np.array([[1.0, 2.0], [3.0, 2.0]])
fig, ax = plt.subplots(figsize=(5, 5))
for k in range(24):
    t = 2 * math.pi * k / 24
    v = np.array([math.cos(t), math.sin(t)]); w = A @ v
    cross = v[0] * w[1] - v[1] * w[0]
    on_line = abs(cross) < 1e-9
    ax.annotate("", w, (0, 0), arrowprops=dict(arrowstyle="->", color="tab:red" if on_line else "tab:blue", alpha=0.9 if on_line else 0.35))
    ax.plot(*v, "k.", markersize=3)
for v in ([2, 3], [1, -1]):
    v = np.array(v, dtype=float)
    print(f"v = {v}: A v = {A @ v} = {(A @ v)[0] / v[0]:+.0f} x v")
ax.set_aspect("equal"); ax.set_xlim(-5, 5); ax.set_ylim(-5, 5)
plt.show()
```

```output
v = [2. 3.]: A v = [ 8. 12.] = +4 x v
v = [ 1. -1.]: A v = [-1.  1.] = -1 x v
```

The ring of 24 unit vectors, one every 15°, happens to include the (1, −1) direction at 315° and its opposite at 135°: those two images are drawn in red, because they lie on the same line as their vectors. Every blue arrow turns at least a little. The two printed vectors show the exact directions: (2, 3) is sent to (8, 12), stretched by 4, and (1, −1) is sent to (−1, 1), flipped. Across the plot, images of vectors near the (2, 3) line are long and point along it; the red images on the (1, −1) line are short and point the opposite way from their vectors. Every other direction is pulled toward the (2, 3) line, the one with the larger stretch.

## 2. The characteristic polynomial

Rewrite A v = λv as (A − λI) v = 0. A nonzero v solves this exactly when A − λI has a nonzero null space, which happens exactly when A − λI is singular, which happens exactly when its determinant is zero. So the eigenvalues are the roots of det(A − λI) = 0. Expanding that determinant gives a polynomial of degree n in λ, the **characteristic polynomial**. Once you know an eigenvalue, its eigenvectors are the null space of A − λI, found by elimination as in the previous lessons.

For a 2 × 2 matrix the polynomial is λ² − (a + d)λ + (ad − bc): the trace and the determinant appear as its coefficients. That is true in general. The sum of the n eigenvalues is the trace and their product is the determinant, because a polynomial's coefficients are built from sums and products of its roots. These two facts are fast sanity checks on any eigenvalue computation.

::: math
\[ \det(A - \lambda I) = 0, \qquad \text{2×2: } \lambda^2 - (\operatorname{tr}A)\,\lambda + \det A = 0, \qquad \sum_i\lambda_i = \operatorname{tr}A, \quad \prod_i\lambda_i = \det A \]
- Eigenvectors for λ: the null space of A − λI. A triangular matrix has its diagonal entries as its eigenvalues.
In code: build det(A − λI) symbolically with SymPy, factor it, find each null space, and check the trace and determinant on a random 4 × 4 matrix.
:::

Predict before running: what are the eigenvalues of the triangular matrix [[5, 7, 1], [0, −2, 4], [0, 0, 3]]?

```python type
lam = sp.symbols("lambda")
As = sp.Matrix([[1, 2], [3, 2]])
charpoly = (As - lam * sp.eye(2)).det()
print("det(A - lambda I) =", sp.expand(charpoly), "=", sp.factor(charpoly))
for root in sp.solve(charpoly, lam):
    print(f"lambda = {root}: eigenvectors span {[list(v) for v in (As - root * sp.eye(2)).nullspace()]}")
Ts = sp.Matrix([[5, 7, 1], [0, -2, 4], [0, 0, 3]])
print("triangular matrix eigenvalues:", Ts.eigenvals())
rng = np.random.default_rng(0)
M = rng.normal(size=(4, 4))
ev = np.linalg.eigvals(M)
print("eigenvalues:", ev)
print(f"sum {ev.sum().real:.6f} vs trace {np.trace(M):.6f};  product {np.prod(ev).real:.6f} vs det {np.linalg.det(M):.6f}")
```

```output
det(A - lambda I) = lambda**2 - 3*lambda - 4 = (lambda - 4)*(lambda + 1)
lambda = -1: eigenvectors span [[-1, 1]]
lambda = 4: eigenvectors span [[2/3, 1]]
triangular matrix eigenvalues: {3: 1, -2: 1, 5: 1}
eigenvalues: [ 0.88187506+0.j        -0.54047344+1.7034814j -0.54047344-1.7034814j
 -0.66914473+0.j       ]
sum -0.868217 vs trace -0.868217;  product -1.884763 vs det -1.884763
```

The characteristic polynomial of A is λ² − 3λ − 4 = (λ − 4)(λ + 1): trace 3, determinant −4. The null spaces are the lines through (−1, 1), which is (1, −1) reversed, and (2/3, 1), which is (2, 3) rescaled. The triangular matrix's eigenvalues are its diagonal 5, −2 and 3, each appearing once, because det(T − λI) is the product of the diagonal entries (5 − λ)(−2 − λ)(3 − λ). The random 4 × 4 matrix has a pair of complex eigenvalues, yet their sum and product still match the trace and determinant exactly; the next section explains the complex pair.

::: challenge Eigenvalues of a 2 × 2 matrix [easy]
Write `eig2(M)` returning the two eigenvalues of a 2 × 2 matrix as a tuple (larger real part first), using the characteristic polynomial λ² − tλ + d = 0 with t the trace and d the determinant, and the quadratic formula. Use `cmath.sqrt` so a negative discriminant gives a complex pair; return plain floats when the eigenvalues are real. Do not call NumPy's eigenvalue routines.
```python starter
def eig2(M):
    (a, b), (c, d) = M
    t = a + d; det = a * d - b * c
    r = math.sqrt(t * t - 4 * det)
    return ((t + r) / 2, (t - r) / 2)
```
```python solution
def eig2(M):
    (a, b), (c, d) = M
    t = a + d; det = a * d - b * c
    disc = t * t - 4 * det
    if disc >= 0:
        r = math.sqrt(disc)
        return ((t + r) / 2, (t - r) / 2)
    r = cmath.sqrt(disc)
    return ((t + r) / 2, (t - r) / 2)
```
```python test
assert "eig" not in _source.replace("def eig2", ""), "Use the characteristic polynomial, not np.linalg.eig."
assert np.allclose(eig2([[1, 2], [3, 2]]), (4, -1)), "lambda^2 - 3 lambda - 4 has roots 4 and -1."
assert np.allclose(eig2([[2, 0], [0, 2]]), (2, 2)), "A repeated eigenvalue."
_z = eig2([[0, -1], [1, 0]])
assert np.allclose(sorted([complex(v) for v in _z], key=lambda z: z.imag), [-1j, 1j]), "A 90-degree rotation has eigenvalues +i and -i: use cmath.sqrt for a negative discriminant."
assert all(isinstance(v, float) for v in eig2([[3, 1], [1, 3]])), "Real eigenvalues come back as floats."
"SUCCESS: You found eigenvalues from the trace and determinant."
```
Hint: The discriminant t² − 4d decides it. When it is negative, `math.sqrt` raises an error; `cmath.sqrt` returns an imaginary number instead.
:::

## 3. Complex eigenvalues: rotation

A rotation by 30° turns every nonzero vector, so it has no real eigenvector, and its characteristic polynomial λ² − 2 cos 30° λ + 1 has no real roots. Its roots are the complex pair cos 30° ± i sin 30° = e^{±iπ/6}. The eigenvalues are still telling the truth, in the language of [the complex plane](#/notebook-lab?lesson=math-the-complex-plane): multiplying by e^{iθ} is rotation by θ.

In general, a real 2 × 2 matrix with complex eigenvalues r e^{±iθ} acts, in a suitable basis, as a rotation by θ combined with a scaling by r = |λ|. Repeating it makes points spiral: outward if r > 1, inward if r < 1, round a closed loop if r = 1. Complex eigenvalues of real matrices always come in conjugate pairs, which is why the random 4 × 4 matrix had one.

::: math
\[ R_\theta = \begin{pmatrix}\cos\theta & -\sin\theta\\ \sin\theta & \cos\theta\end{pmatrix}: \quad \lambda = \cos\theta \pm i\sin\theta = e^{\pm i\theta}, \qquad |\lambda| = r \Rightarrow \text{spiral factor } r \text{ per step} \]
- Real matrices: complex eigenvalues come in conjugate pairs a ± bi.
In code: find the eigenvalues of a 30° rotation scaled by 0.95, read off the angle and spiral factor, and plot 60 steps of the spiral.
:::

Predict before running: after 60 steps, how far from the origin is a point that started at distance 1?

```python type
th = math.radians(30)
S = 0.95 * np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
ev = np.linalg.eigvals(S)
print("eigenvalues:", ev)
print(f"|lambda| = {abs(ev[0]):.4f}, angle = {math.degrees(abs(cmath.phase(ev[0]))):.4f} degrees")
p = np.array([1.0, 0.0]); path = [p]
for _ in range(60):
    p = S @ p; path.append(p)
path = np.array(path)
print(f"distance after 60 steps: {np.linalg.norm(path[-1]):.4f} (0.95^60 = {0.95 ** 60:.4f})")
fig, ax = plt.subplots(figsize=(4, 4))
ax.plot(path[:, 0], path[:, 1], ".-"); ax.set_aspect("equal")
plt.show()
```

```output
eigenvalues: [0.82272413+0.475j 0.82272413-0.475j]
|lambda| = 0.9500, angle = 30.0000 degrees
distance after 60 steps: 0.0461 (0.95^60 = 0.0461)
```

The eigenvalues are 0.8227 ± 0.475i, with magnitude 0.95 and angle exactly 30°: the eigenvalue records both the turn and the shrink. After 60 steps the point is 0.95⁶⁰ ≈ 0.0461 from the origin, having gone round five full turns. Many dynamical systems, from predator–prey models to the oscillations of a control loop, are judged stable or unstable by exactly this test: are all eigenvalue magnitudes below 1?

## 4. Repeated eigenvalues and missing eigenvectors

An n × n matrix has n eigenvalues counted with repetition, because its characteristic polynomial has n complex roots. It does not always have n independent eigenvectors. The shear [[1, 1], [0, 1]] has characteristic polynomial (1 − λ)², so λ = 1 twice. But A − I = [[0, 1], [0, 0]] has rank 1, so its null space is only the line along (1, 0). The shear slides every point horizontally, and only horizontal vectors keep their direction.

A matrix like this is called **defective**: there is no basis of eigenvectors, so no basis in which it becomes diagonal. Contrast it with 2I, which also has a double eigenvalue but where every vector is an eigenvector. The number of times λ is a root is its **algebraic multiplicity**; the dimension of its null space is its **geometric multiplicity**. They can differ, and when they do, the change-of-basis trick of the last lesson fails. [Diagonalisation](#/notebook-lab?lesson=math-diagonalisation) deals with the consequences.

::: math
\[ \text{algebraic multiplicity} \geq \text{geometric multiplicity} = n - \operatorname{rank}(A - \lambda I) \geq 1 \]
- A matrix is diagonalisable exactly when the two multiplicities agree for every eigenvalue.
In code: compare the shear with 2I and with [[2, 1], [0, 3]], computing each eigenvalue's two multiplicities.
:::

Predict before running: the matrix [[2, 1], [0, 3]] is triangular and not symmetric. Is it defective?

```python type
for name, Mx in [("shear", [[1, 1], [0, 1]]), ("2I", [[2, 0], [0, 2]]), ("[[2,1],[0,3]]", [[2, 1], [0, 3]])]:
    Ms = sp.Matrix(Mx)
    parts = []
    for val, alg in Ms.eigenvals().items():
        geo = 2 - (Ms - val * sp.eye(2)).rank()
        parts.append(f"lambda={val}: algebraic {alg}, geometric {geo}")
    print(f"{name:14s}", "; ".join(parts), "-> diagonalisable" if Ms.is_diagonalizable() else "-> defective")
```

```output
shear          lambda=1: algebraic 2, geometric 1 -> defective
2I             lambda=2: algebraic 2, geometric 2 -> diagonalisable
[[2,1],[0,3]]  lambda=3: algebraic 1, geometric 1; lambda=2: algebraic 1, geometric 1 -> diagonalisable
```

The shear has λ = 1 with algebraic multiplicity 2 but only one eigenvector direction, so it is defective. 2I has the same eigenvalue repeated, with a two-dimensional null space, so it is already diagonal. The triangular [[2, 1], [0, 3]] has two different eigenvalues, 2 and 3, and distinct eigenvalues always have independent eigenvectors, so it is diagonalisable even though it is not symmetric. Defective matrices need a repeated eigenvalue; they are rare in measured data but common in carefully built examples such as shears and chains of integrators.

## 5. How eigenvalues are really computed

The characteristic polynomial is how you think about eigenvalues, not how you compute them. Roots of polynomials can be extremely sensitive to their coefficients: Wilkinson's famous example, the polynomial with roots 1, 2, …, 20, has some roots move into the complex plane when one coefficient changes by about 10⁻⁷ of a per cent. Libraries work with the matrix directly, using the QR algorithm, which repeatedly factors and recombines the matrix until it becomes triangular; the next lessons build up to it.

For the single largest eigenvalue there is a simple method you can already explain: **power iteration**. Section 1 showed every direction being pulled toward the eigenvector with the largest stretch. So multiply a starting vector by A over and over, rescaling each time to stop it growing. It lines up with the dominant eigenvector, and the **Rayleigh quotient** vᵀAv / vᵀv estimates the eigenvalue. The error shrinks by the ratio |λ₂/λ₁| each step, so it is fast when the top eigenvalue stands well clear of the next.

::: math
\[ \mathbf v_{k+1} = \frac{A\mathbf v_k}{\|A\mathbf v_k\|}, \qquad \lambda \approx \frac{\mathbf v_k^{\mathsf T}A\mathbf v_k}{\mathbf v_k^{\mathsf T}\mathbf v_k}, \qquad \text{error} \propto \left|\frac{\lambda_2}{\lambda_1}\right|^k \]
- $\lambda_1$: the eigenvalue of largest magnitude; $\lambda_2$: the next largest.
In code: perturb one coefficient of Wilkinson's polynomial and watch its roots move, then run power iteration on a symmetric 5 × 5 matrix and compare with `np.linalg.eigh`.
:::

Predict before running: after changing the x¹⁹ coefficient of Wilkinson's polynomial by 2⁻²³, will its roots move by about 2⁻²³?

```python type
coeffs = np.poly(np.arange(1, 21))
bumped = coeffs.copy(); bumped[1] -= 2 ** -23
roots = np.sort_complex(np.roots(bumped))
print("roots after the bump (two decimals):", np.round(roots[8:14], 2))
rng = np.random.default_rng(3)
G = rng.normal(size=(5, 5)); Sym = G + G.T
v = np.ones(5)
for k in range(1, 61):
    v = Sym @ v; v /= np.linalg.norm(v)
    if k in (5, 20, 60):
        print(f"step {k:2d}: Rayleigh quotient {v @ Sym @ v:.10f}")
w = np.linalg.eigh(Sym)[0]
print("eigh eigenvalues:", w.round(6), " ratio |l2/l1| =", round(sorted(abs(w))[-2] / max(abs(w)), 4))
```

```output
roots after the bump (two decimals): [ 8.92+0.j   10.1 -0.64j 10.1 +0.64j 11.79-1.65j 11.79+1.65j 13.99-2.52j]
step  5: Rayleigh quotient -7.7507861752
step 20: Rayleigh quotient -7.7698801634
step 60: Rayleigh quotient -7.7698864640
eigh eigenvalues: [-7.769886 -1.091294  0.901392  3.033751  5.955167]  ratio |l2/l1| = 0.7664
```

The bump of 2⁻²³ ≈ 1.2 × 10⁻⁷ in a coefficient of about 210 sends the roots from 10 upward far from the integers, into complex pairs such as 10.1 ± 0.64i, 11.79 ± 1.65i and 13.99 ± 2.52i: a tiny change in the coefficients, an enormous change in the roots. Power iteration on the symmetric matrix settles on the eigenvalue of largest magnitude, and its digits fix in place as the steps go on, at a rate set by the printed ratio between the two largest magnitudes. `eigh`, the routine for symmetric matrices, agrees.

::: challenge Power iteration [medium]
Write `power_iteration(A, steps=500, tol=1e-12)` returning (eigenvalue, eigenvector) for the eigenvalue of largest magnitude. Start from a vector of ones, multiply by A and normalise to length 1 each step, and estimate the eigenvalue with the Rayleigh quotient. Stop early when the estimate changes by less than `tol`. Return the eigenvector with length 1 and its largest-magnitude entry positive, so the answer is unique. Do not call NumPy's eigenvalue routines.
```python starter
def power_iteration(A, steps=500, tol=1e-12):
    A = np.asarray(A, dtype=float)
    v = np.ones(A.shape[0])
    for _ in range(steps):
        v = A @ v
    return float(v @ A @ v), v
```
```python solution
def power_iteration(A, steps=500, tol=1e-12):
    A = np.asarray(A, dtype=float)
    v = np.ones(A.shape[0]) / math.sqrt(A.shape[0])
    lam = float(v @ A @ v)
    for _ in range(steps):
        w = A @ v
        v = w / np.linalg.norm(w)
        new = float(v @ A @ v)
        if abs(new - lam) < tol:
            lam = new
            break
        lam = new
    if v[np.argmax(np.abs(v))] < 0:
        v = -v
    return lam, v
```
```python test
assert "eig" not in _source, "Find the eigenvalue by iterating, not with np.linalg.eig."
_l, _v = power_iteration([[1, 2], [3, 2]])
assert math.isclose(_l, 4, rel_tol=1e-8), "The dominant eigenvalue of [[1,2],[3,2]] is 4. Normalise each step and use the Rayleigh quotient v.Av / v.v."
assert np.allclose(_v, [2 / math.sqrt(13), 3 / math.sqrt(13)], atol=1e-6), "Return a unit eigenvector with its largest entry positive."
_rng = np.random.default_rng(5); _G = _rng.normal(size=(6, 6)); _S = _G @ _G.T
_l, _v = power_iteration(_S)
assert math.isclose(_l, np.linalg.eigvalsh(_S)[-1], rel_tol=1e-8), "Largest eigenvalue of a positive matrix."
assert np.allclose(_S @ _v, _l * _v, atol=1e-6), "A v should equal lambda v."
"SUCCESS: You found the dominant eigenvalue by repeated multiplication."
```
Hint: Without normalising, v overflows and the Rayleigh quotient must divide by v · v. Normalise to length 1 each step so v · v = 1, and flip the sign at the end if the biggest entry is negative.
:::

::: challenge Steady state of a Markov chain [medium]
A weather model: if today is sunny, tomorrow is sunny with probability 0.9 and rainy 0.1; if rainy, sunny 0.5 and rainy 0.5. The column-stochastic matrix P has P[i, j] = probability of moving from state j to state i, so each column sums to 1. The long-run fractions of days form the eigenvector for eigenvalue 1, scaled to sum to 1. Write `steady_state(P)` returning that vector as a NumPy array, by finding the null space of P − I with `scipy.linalg.null_space` (imported for you below) and rescaling.
```python starter
from scipy.linalg import null_space

def steady_state(P):
    P = np.asarray(P, dtype=float)
    v = null_space(P)[:, 0]
    return v
```
```python solution
from scipy.linalg import null_space

def steady_state(P):
    P = np.asarray(P, dtype=float)
    v = null_space(P - np.eye(len(P)))[:, 0]
    return v / v.sum()
```
```python test
_P = np.array([[0.9, 0.5], [0.1, 0.5]])
_s = steady_state(_P)
assert np.allclose(_s, [5 / 6, 1 / 6]), "The steady state is the null space of P - I, scaled so its entries sum to 1: sunny 5/6 of days."
assert np.allclose(_P @ _s, _s), "P s should equal s."
_Q = np.array([[0.5, 0.25, 0.0], [0.5, 0.5, 0.5], [0.0, 0.25, 0.5]])
assert np.allclose(steady_state(_Q), [0.25, 0.5, 0.25]), "A three-state chain."
"SUCCESS: You found a long-run distribution as an eigenvector for eigenvalue 1."
```
Hint: Eigenvectors for λ = 1 are the null space of P − 1·I, not of P. The null space comes back with length 1 and possibly negative; divide by its sum.
:::

## Reference: eigenvalues

- A v = λ v with v ≠ 0: v keeps its direction and is scaled by λ.
- Eigenvalues: roots of det(A − λI) = 0. Eigenvectors for λ: the null space of A − λI.
- Sum of eigenvalues = trace; product = determinant; triangular matrices have their diagonal as eigenvalues.
- Real matrices: complex eigenvalues come in conjugate pairs r e^{±iθ}, meaning rotation by θ and scaling by r.
- Algebraic multiplicity ≥ geometric multiplicity; a matrix with too few eigenvectors is defective.
- Compute with library routines (QR algorithm), not polynomial roots; power iteration finds the dominant eigenvalue at rate |λ₂/λ₁|.

As a transfer task, model a population of juveniles and adults: each adult produces 1.5 juveniles a year, 40% of juveniles survive to become adults and 80% of adults survive. Find the dominant eigenvalue of the 2 × 2 matrix: is the population growing or shrinking, and in what ratio of juveniles to adults does it settle? The next lesson puts the eigenvectors to work: diagonalisation and matrix powers.
