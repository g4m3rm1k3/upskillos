# Iterative solvers

A weather model, a car-crash simulation or a heat map of a computer chip leads to a linear system with millions of unknowns, one or more for every point of a grid. Each equation couples a point only to its few neighbours, so the matrix is almost entirely zeros. Elimination would ruin that: as it combines rows it fills in zeros, and the factors of a million-unknown grid problem would not fit in memory. **Iterative solvers** never factor the matrix. They start from a guess and improve it, using only matrix–vector products, which for a sparse matrix cost a few operations per unknown.

This lesson builds the main iterative methods from the ground up. It starts with a sparse grid problem and shows why factoring it is expensive, then covers the classic Jacobi and Gauss–Seidel iterations and what decides whether they converge. Next comes the bridge from [positive-definite matrices](#/notebook-lab?lesson=math-positive-definite-matrices): solving A x = b is minimising a bowl, so you can walk downhill, first by steepest descent and then by the far faster **conjugate gradient** method. It ends with preconditioning, the trick that makes iterative methods practical.

Prerequisites: [positive-definite matrices](#/notebook-lab?lesson=math-positive-definite-matrices), [condition numbers](#/notebook-lab?lesson=math-condition-numbers) and [walking downhill](#/notebook-lab?lesson=math-walking-downhill). Run the demos in order: the first one imports the libraries the rest use.

## 1. Sparse systems and fill-in

Heat flowing across a square metal plate settles into a steady temperature where every interior point's temperature is the average of its four neighbours. On an N × N grid of interior points, that is N² equations, each saying 4uᵢⱼ − (the four neighbours) = (heat source at that point). The matrix, called the **2D Laplacian**, has N² rows but at most five nonzeros in each. Stored as a **sparse matrix**, which keeps only the nonzero entries and their positions, it takes memory proportional to N².

Its LU factors are much denser. Elimination on row k creates nonzeros wherever row k and the rows below it overlap, and on a grid this **fill-in** spreads a band of width N through the factors: roughly N³ nonzeros for N² unknowns, with clever orderings doing better but not escaping growth. Iterative methods only ever multiply by the original sparse matrix.

::: math
\[ 4u_{i,j} - u_{i-1,j} - u_{i+1,j} - u_{i,j-1} - u_{i,j+1} = h^2 f_{i,j}, \qquad A = I\otimes T + T\otimes I, \quad T = \operatorname{tridiag}(-1, 2, -1) \]
- $u_{i,j}$: the temperature at grid point (i, j); $h$: the grid spacing; $f$: the heat source. ⊗: the Kronecker product, which assembles the 2D matrix from 1D pieces.
In code: build the 2D Laplacian for N = 20, 40, 80 as a sparse matrix, compare its nonzeros with those of its LU factors in natural order, and draw the solution for a heat source in the middle.
:::

Predict before running: when N doubles, the number of unknowns grows by 4. By how much does the LU fill-in grow?

```python type
import math
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spla
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

def laplacian_2d(N):
    T = sp.diags([-1.0, 2.0, -1.0], [-1, 0, 1], shape=(N, N))
    I = sp.identity(N)
    return (sp.kron(I, T) + sp.kron(T, I)).tocsc()

for N in (20, 40, 80):
    A = laplacian_2d(N)
    lu = spla.splu(A, permc_spec="NATURAL")
    print(f"N = {N:3d}: {N * N:5d} unknowns, matrix nonzeros {A.nnz:6d}, LU nonzeros {lu.L.nnz + lu.U.nnz:8d}")
N = 40; A = laplacian_2d(N)
f = np.zeros((N, N)); f[N // 2 - 2:N // 2 + 2, N // 2 - 2:N // 2 + 2] = 1.0
u = spla.spsolve(A, f.ravel() / (N + 1) ** 2)
plt.imshow(u.reshape(N, N), cmap="inferno"); plt.colorbar(label="temperature"); plt.title("steady heat, source in the middle")
plt.show()
```

```output
N =  20:   400 unknowns, matrix nonzeros   1920, LU nonzeros    16038
N =  40:  1600 unknowns, matrix nonzeros   7840, LU nonzeros   128078
N =  80:  6400 unknowns, matrix nonzeros  31680, LU nonzeros  1024158
```

The matrix keeps about five nonzeros per unknown at every size. The LU factors in natural order grow much faster: when N doubles, the unknowns grow fourfold but the fill-in grows about eightfold, the N³ pattern. At N = 80 the factors hold about a million numbers, more than thirty times as many as the matrix. Real grids in 3D are far worse, which is why large simulations use the iterative methods below. The picture shows the steady temperature: hot at the source, falling to zero at the cold edges.

## 2. Jacobi and Gauss–Seidel

The oldest iterative idea solves each equation for its own unknown, using the current guesses for the others. For the heat problem: replace every uᵢⱼ by the average of its neighbours plus the source term, all at once. That is the **Jacobi method**. In matrix terms, split A = D + R into its diagonal D and the rest R, and iterate x ← D⁻¹(b − R x). **Gauss–Seidel** does the same but uses each new value as soon as it is computed, sweeping through the unknowns in order, which usually converges about twice as fast.

Whether such an iteration converges depends on its **iteration matrix**, for Jacobi G = −D⁻¹R. The error after k steps is Gᵏ times the starting error, so by [diagonalisation](#/notebook-lab?lesson=math-diagonalisation) it shrinks like ρ(G)ᵏ, where the **spectral radius** ρ is the largest eigenvalue magnitude. Convergence needs ρ < 1, and the closer ρ is to 1 the slower it is. For the grid Laplacian ρ = cos(π/(N + 1)), which approaches 1 as the grid gets finer: Jacobi needs a number of steps that grows like N², hopelessly slow for fine grids, but it is the starting point of everything else.

::: math
\[ A = D + R: \quad \mathbf x_{k+1} = D^{-1}(\mathbf b - R\mathbf x_k), \qquad \mathbf e_{k+1} = G\,\mathbf e_k,\; G = -D^{-1}R, \qquad \|\mathbf e_k\| \approx \rho(G)^k\|\mathbf e_0\| \]
- $\rho(G)$: the spectral radius, max |λ| over the eigenvalues of G. Steps to gain one digit ≈ −1/log₁₀ ρ.
In code: run Jacobi and Gauss–Seidel on the 1D heat problem with 30 unknowns, count iterations to reduce the residual by 10⁻⁶, and compare with the prediction from ρ.
:::

Predict before running: ρ(G) for Jacobi here is cos(π/31) ≈ 0.995. Roughly how many iterations will Jacobi need to gain six digits?

```python type
n = 30
T = (sp.diags([-1.0, 2.0, -1.0], [-1, 0, 1], shape=(n, n))).toarray()
b1 = np.ones(n) / (n + 1) ** 2
Dg = np.diag(T); R = T - np.diag(Dg)
G = -R / Dg[:, None]
rho = max(abs(np.linalg.eigvals(G)))
print(f"spectral radius of Jacobi's G: {rho:.6f} (cos(pi/31) = {math.cos(math.pi / 31):.6f}); predicted iterations for 1e-6: {math.log(1e-6) / math.log(rho):.0f}")
def run(update):
    x = np.zeros(n); r0 = np.linalg.norm(b1)
    for k in range(1, 20001):
        x = update(x)
        if np.linalg.norm(b1 - T @ x) < 1e-6 * r0:
            return k
def jacobi_step(x):
    return (b1 - R @ x) / Dg
def gs_step(x):
    x = x.copy()
    for i in range(n):
        x[i] = (b1[i] - T[i, :i] @ x[:i] - T[i, i + 1:] @ x[i + 1:]) / T[i, i]
    return x
print("Jacobi iterations:", run(jacobi_step), "  Gauss-Seidel iterations:", run(gs_step))
```

```output
spectral radius of Jacobi's G: 0.994869 (cos(pi/31) = 0.994869); predicted iterations for 1e-6: 2686
Jacobi iterations: 2669   Gauss-Seidel iterations: 1336
```

The spectral radius is cos(π/31) ≈ 0.9949, and the prediction from it, about 2700 iterations for six digits, is close to what Jacobi actually needs. Gauss–Seidel takes about half as many, because its spectral radius for this matrix is ρ², the square of Jacobi's. Both are very slow for a system a direct solver handles instantly; the point is the mechanism, which the faster methods refine.

::: challenge Jacobi iteration [easy]
Write `jacobi(A, b, tol=1e-8, max_iter=10000)` for a dense NumPy matrix A. Start from x = 0 and repeat x ← (b − R x)/d, where d is A's diagonal and R = A − diag(d), until ‖b − A x‖ < tol · ‖b‖. Return (x, iterations). Raise `ValueError` if it has not converged after max_iter iterations. Use vector operations, not a loop over unknowns.
```python starter
def jacobi(A, b, tol=1e-8, max_iter=10000):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float)
    d = np.diag(A); x = np.zeros_like(b)
    for k in range(1, max_iter + 1):
        x = (b - A @ x) / d
        if np.linalg.norm(b - A @ x) < tol * np.linalg.norm(b):
            return x, k
    return x, max_iter
```
```python solution
def jacobi(A, b, tol=1e-8, max_iter=10000):
    A = np.asarray(A, dtype=float); b = np.asarray(b, dtype=float)
    d = np.diag(A); R = A - np.diag(d); x = np.zeros_like(b)
    for k in range(1, max_iter + 1):
        x = (b - R @ x) / d
        if np.linalg.norm(b - A @ x) < tol * np.linalg.norm(b):
            return x, k
    raise ValueError("Jacobi did not converge")
```
```python test
_A = np.array([[4.0, 1.0, 0.0], [1.0, 4.0, 1.0], [0.0, 1.0, 4.0]]); _b = np.array([1.0, 2.0, 3.0])
_x, _k = jacobi(_A, _b)
assert np.allclose(_x, np.linalg.solve(_A, _b)), "Use R = A minus its diagonal in the update, not the whole of A."
assert _k < 30, "A strongly diagonal matrix converges in a few dozen steps at most."
try:
    jacobi(np.array([[1.0, 3.0], [3.0, 1.0]]), np.array([1.0, 1.0]), max_iter=200)
except ValueError:
    pass
else:
    assert False, "Here rho(G) = 3 > 1: the iteration diverges, so raise ValueError."
"SUCCESS: You solved a system by repeated averaging."
```
Hint: Build R = A − np.diag(d) once before the loop. The update uses R @ x, not A @ x. After the loop, raise instead of returning.
:::

## 3. Solving is minimising: steepest descent

For a symmetric positive-definite A, the [previous lesson](#/notebook-lab?lesson=math-positive-definite-matrices) showed that A x = b is solved by the bottom of the bowl φ(x) = ½xᵀAx − bᵀx. The downhill direction at x is −∇φ = b − A x = r, the **residual**. So walk along r. For a quadratic the best step length along a direction can be computed exactly: α = rᵀr / rᵀAr. That is **steepest descent**.

It works, but it zigzags. In a long, narrow valley, the steepest direction points mostly across the valley, not along it, so each step overshoots to the far wall and the next comes back. The error shrinks each step by at most (κ − 1)/(κ + 1), where κ is the condition number: the eigenvalues of A set the valley's shape, and a large κ means a narrow valley. The demo draws the zigzag for κ = 10. [Walking downhill](#/notebook-lab?lesson=math-walking-downhill) met the same zigzag with a fixed step size; here the step is the best possible, and it still zigzags.

::: math
\[ \varphi(\mathbf x) = \tfrac12\mathbf x^{\mathsf T}A\mathbf x - \mathbf b^{\mathsf T}\mathbf x, \quad \mathbf r = \mathbf b - A\mathbf x = -\nabla\varphi, \quad \alpha = \frac{\mathbf r^{\mathsf T}\mathbf r}{\mathbf r^{\mathsf T}A\mathbf r}, \quad \mathbf x \leftarrow \mathbf x + \alpha\mathbf r, \qquad \text{rate} \le \frac{\kappa - 1}{\kappa + 1} \]
- Successive residuals of steepest descent are perpendicular: each exact line search stops where the new gradient is perpendicular to the old direction.
In code: run steepest descent on a 2 × 2 system with κ = 10 from a poor starting point, draw the path over the contours, and check that successive steps are perpendicular.
:::

Predict before running: how many steepest-descent steps will reach the bottom of a 2D bowl with κ = 10 to six digits?

```python type
A2 = np.array([[10.0, 0.0], [0.0, 1.0]]); b2 = np.array([0.0, 0.0])
x = np.array([1.0, 10.0]); path = [x.copy()]; steps = []
while np.linalg.norm(b2 - A2 @ x) > 1e-6 * np.linalg.norm(A2 @ path[0]):
    r = b2 - A2 @ x; alpha = (r @ r) / (r @ A2 @ r)
    x = x + alpha * r; path.append(x.copy()); steps.append(r)
path = np.array(path)
print(f"steps: {len(steps)};  dot products of successive steps: {[round(float(steps[i] @ steps[i + 1]), 12) for i in range(3)]}")
print(f"rate bound (kappa - 1)/(kappa + 1) = {9 / 11:.4f};  observed error ratio per step = {np.linalg.norm(path[-1]) / np.linalg.norm(path[-2]):.4f}")
g = np.linspace(-11, 11, 200); Xg, Yg = np.meshgrid(g, g)
plt.contour(Xg, Yg, 5 * Xg ** 2 + 0.5 * Yg ** 2, levels=20, colors="gray", linewidths=0.6)
plt.plot(path[:, 0], path[:, 1], "o-", markersize=3); plt.gca().set_aspect("equal"); plt.title("steepest descent, kappa = 10")
plt.show()
```

```output
steps: 69;  dot products of successive steps: [-0.0, 0.0, 0.0]
rate bound (kappa - 1)/(kappa + 1) = 0.8182;  observed error ratio per step = 0.8182
```

Steepest descent needs dozens of steps for a two-variable problem, and successive steps are exactly perpendicular, which produces the zigzag down the valley. From this starting point the error shrinks by about 0.82 per step, matching the bound (κ − 1)/(κ + 1) = 9/11. For κ = 10⁴, the bound would be 0.9998 per step, needing tens of thousands of steps for a few digits. A better choice of direction is needed.

## 4. Conjugate gradient

The flaw in steepest descent is that each step partly undoes the progress of earlier ones. The **conjugate gradient** method (CG) chooses directions that never interfere: each new direction is **A-conjugate** to all previous ones, meaning pᵢᵀApⱼ = 0. Minimising along A-conjugate directions is like minimising along the axes of a round bowl after a change of coordinates: progress along one direction is never spoiled by the next. In exact arithmetic CG reaches the exact solution in at most n steps.

Remarkably, the new direction can be built from the current residual and only the previous direction, so each step costs one matrix–vector product and a few vector operations, with almost no memory. In practice CG is stopped long before n steps, because its error shrinks by about (√κ − 1)/(√κ + 1) per step: the square root makes an enormous difference. For κ = 10⁴ that is 0.98 per step instead of 0.9998. CG is the standard solver for large symmetric positive-definite systems.

::: math
\[ \alpha_k = \frac{\mathbf r_k^{\mathsf T}\mathbf r_k}{\mathbf p_k^{\mathsf T}A\mathbf p_k}, \quad \mathbf x_{k+1} = \mathbf x_k + \alpha_k\mathbf p_k, \quad \mathbf r_{k+1} = \mathbf r_k - \alpha_kA\mathbf p_k, \quad \beta_k = \frac{\mathbf r_{k+1}^{\mathsf T}\mathbf r_{k+1}}{\mathbf r_k^{\mathsf T}\mathbf r_k}, \quad \mathbf p_{k+1} = \mathbf r_{k+1} + \beta_k\mathbf p_k \]
- Start with $\mathbf x_0 = \mathbf 0$, $\mathbf r_0 = \mathbf p_0 = \mathbf b$. Rate per step about \( \frac{\sqrt\kappa - 1}{\sqrt\kappa + 1} \).
In code: run CG on the 2 × 2 problem from section 3, then compare the residual histories of steepest descent and CG on the 2D heat problem with N = 30.
:::

Predict before running: how many CG steps solve the 2 × 2 problem exactly?

```python type
def cg_history(A, b, tol=1e-8, max_iter=5000):
    x = np.zeros_like(b); r = b.copy(); p = r.copy(); rr = r @ r; hist = [math.sqrt(rr)]
    for _ in range(max_iter):
        Ap = A @ p; alpha = rr / (p @ Ap)
        x += alpha * p; r -= alpha * Ap
        rr_new = r @ r; hist.append(math.sqrt(rr_new))
        if hist[-1] < tol * hist[0]:
            break
        p = r + (rr_new / rr) * p; rr = rr_new
    return x, hist
x2, h2 = cg_history(A2, A2 @ np.array([1.0, 10.0]))
print(f"2 x 2 problem: CG steps {len(h2) - 1}, solution {x2}")
Ah = laplacian_2d(30); bh = np.ones(900) / 31 ** 2
def sd_history(A, b, tol=1e-8, max_iter=5000):
    x = np.zeros_like(b); r = b.copy(); hist = [np.linalg.norm(r)]
    for _ in range(max_iter):
        Ar = A @ r; alpha = (r @ r) / (r @ Ar); x += alpha * r; r -= alpha * Ar
        hist.append(np.linalg.norm(r))
        if hist[-1] < tol * hist[0]:
            break
    return x, hist
_, hs = sd_history(Ah, bh); _, hc = cg_history(Ah, bh)
lam = spla.eigsh(Ah, k=1, which="LA")[0][0]; lam_min = 2 * (2 - 2 * math.cos(math.pi / 31))
print(f"heat problem, 900 unknowns, kappa about {lam / lam_min:.0f}: steepest descent {len(hs) - 1} steps, CG {len(hc) - 1} steps")
plt.semilogy(hs, label="steepest descent"); plt.semilogy(hc, label="conjugate gradient"); plt.xlabel("step"); plt.ylabel("residual"); plt.legend()
plt.show()
```

```output
2 x 2 problem: CG steps 2, solution [ 1. 10.]
heat problem, 900 unknowns, kappa about 389: steepest descent 3559 steps, CG 55 steps
```

CG solves the 2 × 2 problem exactly in two steps, where steepest descent needed dozens. On the heat problem with 900 unknowns and κ of a few hundred, steepest descent needs about 3,600 steps to gain eight digits, while CG needs 55, far fewer than 900: the error shrinks at the √κ rate. The plot shows steepest descent's slow straight-line decline and CG's much steeper one.

::: challenge Conjugate gradient [hard]
Write `conjugate_gradient(A, b, tol=1e-10, max_iter=None)` for a symmetric positive-definite A (dense array or SciPy sparse matrix; use `A @ v`). Implement the recurrences from section 4, starting from x = 0, and stop when ‖r‖ < tol · ‖b‖. Return (x, steps). Default max_iter to the number of unknowns times 10, and raise `ValueError` if it is reached. Do not call SciPy's solvers.
```python starter
def conjugate_gradient(A, b, tol=1e-10, max_iter=None):
    b = np.asarray(b, dtype=float)
    x = np.zeros_like(b); r = b.copy(); p = r.copy()
    for k in range(1, 10 * len(b) + 1):
        Ap = A @ p
        alpha = (r @ r) / (p @ Ap)
        x = x + alpha * p
        r = r - alpha * Ap
        if np.linalg.norm(r) < tol * np.linalg.norm(b):
            return x, k
        p = r.copy()
    raise ValueError("no convergence")
```
```python solution
def conjugate_gradient(A, b, tol=1e-10, max_iter=None):
    b = np.asarray(b, dtype=float)
    max_iter = 10 * len(b) if max_iter is None else max_iter
    x = np.zeros_like(b); r = b.copy(); p = r.copy(); rr = r @ r
    nb = np.linalg.norm(b)
    for k in range(1, max_iter + 1):
        Ap = A @ p
        alpha = rr / (p @ Ap)
        x = x + alpha * p
        r = r - alpha * Ap
        rr_new = r @ r
        if math.sqrt(rr_new) < tol * nb:
            return x, k
        p = r + (rr_new / rr) * p
        rr = rr_new
    raise ValueError("no convergence")
```
```python test
assert "spla." not in _source and "spsolve" not in _source and "solve(" not in _source, "Implement the recurrences yourself."
_x, _k = conjugate_gradient(A2, np.array([10.0, 10.0]))
assert np.allclose(_x, [1, 10]) and _k <= 2, "Two unknowns: exact in two steps. Without beta, the method is steepest descent."
_x, _k = conjugate_gradient(Ah, bh)
assert np.allclose(Ah @ _x, bh, atol=1e-12) and _k < 150, "The heat problem in well under 150 steps: the new direction is r + beta p."
try:
    conjugate_gradient(Ah, bh, max_iter=5)
except ValueError:
    pass
else:
    assert False, "Respect max_iter and raise when it is reached."
"SUCCESS: You implemented the conjugate gradient method."
```
Hint: The new direction is p = r + β p with β = (new rᵀr)/(old rᵀr). Keep rᵀr in a variable so each step computes it once, and use `max_iter` for the loop bound.
:::

## 5. Preconditioning

CG's speed depends on √κ, so anything that lowers κ speeds it up. A **preconditioner** M is a matrix that approximates A but is easy to invert. CG applied to M⁻¹A x = M⁻¹b (arranged so symmetry is kept) converges at the rate set by κ(M⁻¹A) instead of κ(A). The simplest choice is the **Jacobi preconditioner**, M = diag(A), which rescales each equation; it helps a lot when the diagonal varies wildly, as it does when a model mixes materials of very different stiffness or conductivity.

Better preconditioners, such as incomplete Cholesky factorisation (Cholesky that throws away fill-in) and multigrid methods (which correct errors on coarser grids), can bring the number of steps down to nearly independent of the grid size. Choosing a preconditioner is most of the art of large-scale scientific computing; the solver itself is usually CG or one of its relatives for non-symmetric systems, such as GMRES.

::: math
\[ \kappa(M^{-1}A) \ll \kappa(A), \qquad M = \operatorname{diag}(A) \;\text{(Jacobi)}, \qquad \text{steps} \propto \sqrt{\kappa(M^{-1}A)} \]
- In the preconditioned algorithm, each step solves M z = r, which for a diagonal M is just a division.
In code: make the heat problem badly scaled, as for a plate whose conductivity varies by a factor of 1000 across it, and compare SciPy's CG with and without the Jacobi preconditioner.
:::

Predict before running: if conductivity varies by 1000 across the plate, will plain CG need more steps or fewer than for the uniform plate?

```python type
N = 30
cond_field = np.exp(np.linspace(0, math.log(1000), N * N))
Sd = sp.diags(np.sqrt(cond_field))
Abad = (Sd @ laplacian_2d(N) @ Sd).tocsr()
bbad = np.ones(N * N)
counts = {}
def counter(name):
    counts[name] = 0
    def cb(xk):
        counts[name] += 1
    return cb
x_plain, info1 = spla.cg(Abad, bbad, rtol=1e-8, maxiter=20000, callback=counter("plain"))
Minv = sp.diags(1 / Abad.diagonal())
x_pre, info2 = spla.cg(Abad, bbad, rtol=1e-8, maxiter=20000, M=Minv, callback=counter("jacobi"))
print(f"plain CG: {counts['plain']} steps;  Jacobi-preconditioned CG: {counts['jacobi']} steps")
print("both converged:", info1 == 0 and info2 == 0, "  same answer:", np.allclose(x_plain, x_pre, rtol=1e-5))
```

```output
plain CG: 1035 steps;  Jacobi-preconditioned CG: 99 steps
both converged: True   same answer: True
```

Scaling the rows and columns by the conductivity makes plain CG need about 1,000 steps, against 55 for the uniform plate, because κ has grown enormously. With the Jacobi preconditioner, which simply divides each equation by its diagonal entry, CG needs about 100, within a factor of two of the uniform plate, because the preconditioner undoes most of that scaling. Both reach the same answer; one needs a tenth of the steps for the cost of a division per unknown per step.

## Reference: iterative solvers

- Large sparse systems: factorisation fills in; iterative methods use only matrix–vector products.
- Jacobi x ← D⁻¹(b − Rx); Gauss–Seidel uses new values at once; converge when ρ(G) < 1, at rate ρ per step.
- For symmetric positive-definite A, solving A x = b minimises ½xᵀAx − bᵀx; the residual is the downhill direction.
- Steepest descent zigzags with rate (κ − 1)/(κ + 1); conjugate gradient uses A-conjugate directions, rate (√κ − 1)/(√κ + 1), exact in n steps.
- Preconditioning: run CG on M⁻¹A with M ≈ A cheap to invert (Jacobi, incomplete Cholesky, multigrid).

As a transfer task, use your `conjugate_gradient` on the 2D heat problem for N = 20, 40 and 80, and check that the number of steps roughly doubles each time N doubles, as the √κ rate predicts (κ grows like N²). This lesson completes the linear algebra part of the series. The next lesson begins calculus with limits.
