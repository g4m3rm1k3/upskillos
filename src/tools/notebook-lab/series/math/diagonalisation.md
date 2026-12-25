# Diagonalisation and matrix powers

How many rabbits will there be in thirty generations? How fast does a pollutant spread between two connected lakes? What is the hundredth Fibonacci number, without computing the other ninety-nine? Each question asks what happens when the same linear step is repeated, or applied continuously, and each has the same answer: write the matrix in the basis of its eigenvectors, where it is diagonal, and repeating it becomes raising numbers to powers.

The [previous lesson](#/notebook-lab?lesson=math-eigenvalues) found eigenvalues and eigenvectors; [change of basis](#/notebook-lab?lesson=math-change-of-basis) showed a map becoming diagonal in a good basis. This lesson puts them together as the factorisation A = VΛV⁻¹, then uses it for discrete powers (Fibonacci numbers and population growth), for continuous change (systems of differential equations), and for symmetric matrices, where everything works out especially well. It also shows where diagonalisation fails or becomes unreliable.

Prerequisites: [eigenvalues and the characteristic polynomial](#/notebook-lab?lesson=math-eigenvalues) and [inverse matrices](#/notebook-lab?lesson=math-inverse-matrices). Run the demos in order: the first one imports the libraries the rest use.

## 1. A = VΛV⁻¹

Suppose an n × n matrix A has n independent eigenvectors v₁, …, vₙ with eigenvalues λ₁, …, λₙ. Put the eigenvectors as the columns of V and the eigenvalues on the diagonal of Λ. The n equations A vᵢ = λᵢ vᵢ, side by side, read AV = VΛ. Because the eigenvectors are independent, V is invertible, so A = VΛV⁻¹.

Read it right to left as a recipe in three steps: V⁻¹ converts a vector to eigenvector coordinates, Λ stretches each coordinate by its own eigenvalue, and V converts back. Everything A does is three simple stretches along three special directions (or n of them), seen through a change of basis. The factorisation exists exactly when A is not defective.

::: math
\[ A V = V\Lambda \quad\Longrightarrow\quad A = V\Lambda V^{-1}, \qquad V = [\mathbf v_1 \cdots \mathbf v_n], \quad \Lambda = \operatorname{diag}(\lambda_1, \dots, \lambda_n) \]
- Requires n independent eigenvectors. Distinct eigenvalues guarantee them.
In code: diagonalise a 3 × 3 matrix with `np.linalg.eig`, rebuild it from the factors, and follow one vector through the three steps.
:::

Predict before running: in eigenvector coordinates, what does Λ do to the coordinate vector (1, 1, 1)?

```python type
import math
import numpy as np
import scipy.linalg as sla
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

A = np.array([[4.0, 1.0, 0.0], [1.0, 3.0, 1.0], [0.0, 1.0, 2.0]])
lam, V = np.linalg.eig(A)
order = np.argsort(lam)[::-1]; lam = lam[order]; V = V[:, order]
print("eigenvalues:", lam)
print("A rebuilt from V diag(lam) V^-1 matches:", np.allclose(V @ np.diag(lam) @ np.linalg.inv(V), A))
x = V @ np.ones(3)
c = np.linalg.solve(V, x)
print("x in eigen-coordinates:", c, " after Lambda:", lam * c)
print("V (Lambda c) =", V @ (lam * c), "  A x =", A @ x)
```

```output
eigenvalues: [4.7321 3.     1.2679]
A rebuilt from V diag(lam) V^-1 matches: True
x in eigen-coordinates: [1. 1. 1.]  after Lambda: [4.7321 3.     1.2679]
V (Lambda c) = [2.2679 3.7321 3.7321]   A x = [2.2679 3.7321 3.7321]
```

The eigenvalues are about 4.73, 3 and 1.27. Rebuilding A from the three factors reproduces it. The test vector x was built to have eigen-coordinates (1, 1, 1); Λ turns those into (4.73, 3, 1.27), one stretch per coordinate, and converting back gives exactly A x.

## 2. Powers: the hundredth Fibonacci number

Squaring A = VΛV⁻¹ gives VΛV⁻¹VΛV⁻¹ = VΛ²V⁻¹: the inner V⁻¹V cancels. The same happens for every power, so Aᵏ = VΛᵏV⁻¹, and Λᵏ is just each eigenvalue raised to the k-th power. A vector with eigen-coordinates c becomes, after k steps, c₁λ₁ᵏv₁ + ⋯ + cₙλₙᵏvₙ: a sum of pure exponentials, one per eigenvalue.

Fibonacci numbers come from the step (Fₙ₊₁, Fₙ) → (Fₙ₊₁ + Fₙ, Fₙ₊₁), the matrix [[1, 1], [1, 0]]. Its eigenvalues are the golden ratio φ = (1 + √5)/2 ≈ 1.618 and ψ = (1 − √5)/2 ≈ −0.618. So Fₙ is a combination of φⁿ and ψⁿ, which works out as **Binet's formula**. Since |ψ| < 1, the ψⁿ term fades, Fₙ is simply φⁿ/√5 rounded, and consecutive ratios approach φ.

::: math
\[ A^k = V\Lambda^kV^{-1}, \qquad \begin{pmatrix}F_{n+1}\\F_n\end{pmatrix} = \begin{pmatrix}1&1\\1&0\end{pmatrix}^{n}\begin{pmatrix}1\\0\end{pmatrix}, \qquad F_n = \frac{\varphi^n - \psi^n}{\sqrt5} \]
- $\varphi = \frac{1+\sqrt5}{2}$, $\psi = \frac{1-\sqrt5}{2}$: the eigenvalues of the Fibonacci matrix. Their product is −1 (the determinant) and their sum is 1 (the trace).
In code: diagonalise the Fibonacci matrix, compute F₁₀ from VΛ¹⁰V⁻¹, compare Binet's formula with exact integers up to F₉₀, and watch the ratios approach φ.
:::

Predict before running: Binet's formula in double precision. Will it still give the exact integer at F₈₀?

```python type
Fm = np.array([[1.0, 1.0], [1.0, 0.0]])
lf, Vf = np.linalg.eig(Fm)
print("eigenvalues:", lf, " golden ratio:", (1 + math.sqrt(5)) / 2)
F10 = Vf @ np.diag(lf ** 10) @ np.linalg.inv(Vf) @ [1, 0]
print("A^10 (1, 0) =", F10.round(6), " -> F_11, F_10")
phi = (1 + math.sqrt(5)) / 2; psi = (1 - math.sqrt(5)) / 2
exact = [0, 1]
for _ in range(100):
    exact.append(exact[-1] + exact[-2])
for n in (10, 50, 70, 75, 80, 90):
    binet = round((phi ** n - psi ** n) / math.sqrt(5))
    print(f"F_{n} = {exact[n]}, Binet gives {binet}, {'exact' if binet == exact[n] else 'off by ' + str(binet - exact[n])}")
print("F_100 =", exact[100], "  ratios F_n+1/F_n:", [round(exact[n + 1] / exact[n], 6) for n in (2, 5, 10, 20)])
```

```output
eigenvalues: [ 1.61803399 -0.61803399]  golden ratio: 1.618033988749895
A^10 (1, 0) = [89. 55.]  -> F_11, F_10
F_10 = 55, Binet gives 55, exact
F_50 = 12586269025, Binet gives 12586269025, exact
F_70 = 190392490709135, Binet gives 190392490709135, exact
F_75 = 2111485077978050, Binet gives 2111485077978055, off by 5
F_80 = 23416728348467685, Binet gives 23416728348467744, off by 59
F_90 = 2880067194370816120, Binet gives 2880067194370824704, off by 8584
F_100 = 354224848179261915075   ratios F_n+1/F_n: [2.0, 1.6, 1.618182, 1.618034]
```

The eigenvalues are φ ≈ 1.618 and ψ ≈ −0.618. Ten steps from (1, 0) give (89, 55), so F₁₀ = 55. Binet's formula is exact up to F₇₀ but goes wrong in the 70s, because φⁿ has more digits than a double can hold: double precision carries about 16 significant digits, and F₈₀ has 17. The exact F₁₀₀, from Python's unlimited integers, is 354224848179261915075. The ratios settle on φ = 1.618034 by n = 20, since the error shrinks by |ψ/φ| ≈ 0.38 each time.

::: challenge Matrix powers by diagonalising [easy]
Write `mat_power(A, k)` that returns Aᵏ for a diagonalisable matrix by computing its eigenvalues and eigenvectors with `np.linalg.eig`, raising the eigenvalues to the k-th power and recombining. Return the real part when the result is real to within 1e-9 (complex eigenvalues of a real matrix give a real power, with tiny imaginary rounding errors). Do not use `matrix_power` or repeated multiplication.
```python starter
def mat_power(A, k):
    lam, V = np.linalg.eig(np.asarray(A, dtype=float))
    return V @ np.diag(lam) ** k @ np.linalg.inv(V)
```
```python solution
def mat_power(A, k):
    lam, V = np.linalg.eig(np.asarray(A, dtype=float))
    P = V @ np.diag(lam ** k) @ np.linalg.inv(V)
    if np.max(np.abs(P.imag)) < 1e-9 * max(1.0, np.max(np.abs(P.real))):
        return P.real
    return P
```
```python test
assert "matrix_power" not in _source, "Use the eigenvalues, not matrix_power."
assert np.allclose(mat_power([[1, 1], [1, 0]], 10), [[89, 55], [55, 34]]), "The Fibonacci matrix to the 10th."
assert np.allclose(mat_power([[2, 1], [1, 2]], 5), np.linalg.matrix_power(np.array([[2, 1], [1, 2]]), 5)), "Compare with repeated multiplication."
_R = mat_power([[0, -1], [1, 0]], 4)
assert not np.iscomplexobj(_R) and np.allclose(_R, np.eye(2)), "Four quarter turns give the identity, returned as a real matrix."
"SUCCESS: You raised a matrix to a power by raising its eigenvalues."
```
Hint: `np.diag(lam) ** k` happens to work for k ≥ 1 because 0ᵏ = 0, but it is wasteful; raise `lam ** k` first. The real issue: the rotation's eigenvalues are ±i, so the result carries a zero imaginary part that you must drop.
:::

## 3. Long-run growth: the dominant eigenvalue

As k grows, the term with the largest |λ| swamps the rest. If λ₁ is strictly the largest, Aᵏx ≈ c₁λ₁ᵏv₁ for almost any starting x: every population settles into the shape of v₁, and its total size grows by the factor λ₁ each step. If |λ₁| > 1 the population grows, if |λ₁| < 1 it dies out. This is power iteration from the previous lesson, now seen through the factorisation.

Ecologists use a **Leslie matrix** to model a population split into age classes. The first row holds each class's birth rate and the entries just below the diagonal hold the survival rates from one class to the next. The dominant eigenvalue is the long-run growth rate per time step, and its eigenvector, scaled to sum to 1, is the **stable age distribution**: the mix of ages the population converges to, whatever mix it started with.

::: math
\[ A^k\mathbf x = c_1\lambda_1^k\mathbf v_1 + c_2\lambda_2^k\mathbf v_2 + \cdots \approx c_1\lambda_1^k\mathbf v_1, \qquad L = \begin{pmatrix} f_1 & f_2 & f_3\\ s_1 & 0 & 0\\ 0 & s_2 & 0\end{pmatrix} \]
- $f_i$: births per individual in age class i per step; $s_i$: the fraction surviving from class i to class i + 1.
In code: project a three-age-class population 30 steps from two very different starting mixes, and compare the growth rate and age mix with the dominant eigenvalue and eigenvector.
:::

Predict before running: one population starts as all juveniles, the other as all old adults. After 30 steps, will their age mixes differ?

```python type
L = np.array([[0.0, 1.2, 0.8], [0.6, 0.0, 0.0], [0.0, 0.5, 0.0]])
lL, VL = np.linalg.eig(L)
i = np.argmax(np.abs(lL)); l1 = lL[i].real; v1 = np.abs(VL[:, i].real); v1 /= v1.sum()
print("eigenvalues:", lL.round(4), " dominant:", round(l1, 4))
print("stable age distribution:", v1.round(4))
for start in ([100.0, 0.0, 0.0], [0.0, 0.0, 100.0]):
    p = np.array(start); hist = [p.sum()]
    for _ in range(30):
        p = L @ p; hist.append(p.sum())
    print(f"start {start}: after 30 steps mix {(p / p.sum()).round(4)}, growth last step {hist[-1] / hist[-2]:.4f}")
```

```output
eigenvalues: [ 0.982+0.j     -0.491+0.0574j -0.491-0.0574j]  dominant: 0.982
stable age distribution: [0.5203 0.3179 0.1618]
start [100.0, 0.0, 0.0]: after 30 steps mix [0.5203 0.3179 0.1618], growth last step 0.9820
start [0.0, 0.0, 100.0]: after 30 steps mix [0.5203 0.3179 0.1618], growth last step 0.9820
```

The dominant eigenvalue is about 0.982, just under 1, so this population is slowly declining, by about 1.8% per step. The other two eigenvalues are a complex pair of smaller magnitude, which is why the totals oscillate before settling. Both starting populations, one all juveniles and one all old adults, end up with the same age mix, about 52% juveniles, 32% young adults and 16% old adults: the dominant eigenvector, scaled to sum to 1. A conservation plan therefore asks which birth or survival rate raises λ₁ above 1 most cheaply.

## 4. Continuous change: systems of differential equations

Two lakes are connected by streams. Each year 20% of lake 1's pollutant flows to lake 2, and 10% of lake 2's flows back to lake 1 and 5% flows out to the sea. Measured continuously, the amounts x(t) obey x′ = A x, a system of linear differential equations. In one dimension, x′ = ax has the solution x(t) = e^{at}x(0). Diagonalising makes the system behave like n separate one-dimensional equations, one per eigenvector, each growing or decaying as e^{λt}.

So x(t) = V e^{Λt} V⁻¹ x(0), where e^{Λt} is the diagonal matrix of e^{λᵢt}. The combination V e^{Λt} V⁻¹ is the **matrix exponential** e^{At}, which SciPy computes directly as `expm`. For continuous systems the dividing line moves: a mode decays when the real part of its eigenvalue is negative, rather than when its magnitude is below 1.

::: math
\[ \mathbf x'(t) = A\mathbf x(t) \;\Rightarrow\; \mathbf x(t) = e^{At}\mathbf x(0) = V e^{\Lambda t}V^{-1}\mathbf x(0), \qquad e^{\Lambda t} = \operatorname{diag}(e^{\lambda_1 t}, \dots, e^{\lambda_n t}) \]
- Stability: every eigenvalue has negative real part. The slowest mode, the eigenvalue with real part closest to 0, sets the long-run decay rate.
In code: build the two-lake matrix, solve with eigenvalues and with `expm`, check the answer against a small-step simulation, and plot both lakes over 40 years.
:::

Predict before running: lake 2 starts clean. Will its pollution rise first, or fall from the start?

```python type
Al = np.array([[-0.2, 0.1], [0.2, -0.15]])
la, Va = np.linalg.eig(Al)
x0 = np.array([100.0, 0.0])
c0 = np.linalg.solve(Va, x0)
def x_at(t):
    return (Va @ (np.exp(la * t) * c0)).real
print("eigenvalues:", la.round(4), " half-life of slowest mode:", round(math.log(2) / -max(la), 2), "years")
print("eigen route x(10) =", x_at(10).round(4), "  expm x(10) =", (sla.expm(Al * 10) @ x0).round(4))
x = x0.copy(); dt = 0.001
for _ in range(10000):
    x = x + dt * (Al @ x)
print("small steps of size 0.001 give x(10) =", x.round(4))
ts = np.linspace(0, 40, 200); xs = np.array([x_at(t) for t in ts])
print(f"lake 2 peaks at {xs[:, 1].max():.2f} in year {ts[np.argmax(xs[:, 1])]:.1f}")
plt.plot(ts, xs[:, 0], label="lake 1"); plt.plot(ts, xs[:, 1], label="lake 2"); plt.xlabel("years"); plt.legend()
plt.show()
```

```output
eigenvalues: [-0.3186 -0.0314]  half-life of slowest mode: 22.08 years
eigen route x(10) = [32.5981 47.996 ]   expm x(10) = [32.5981 47.996 ]
small steps of size 0.001 give x(10) = [32.5968 47.9973]
lake 2 peaks at 48.73 in year 8.0
```

Both eigenvalues are negative, about −0.0314 and −0.3186, so the pollution eventually washes out; the slow mode has a half-life of about 22.1 years and dominates after the first few years. The eigenvector route, `expm` and a simulation with ten thousand small steps agree on x(10): the first two give (32.598, 47.996), and the simulation is off by about 0.001 because of its finite step. Lake 2 rises first, peaking at about 48.7 in year 8, then falls along with lake 1 as the slow mode takes over.

::: challenge Solve x′ = Ax [hard]
Write `solve_linear_ode(A, x0, t)` returning x(t) for x′ = Ax, x(0) = x0, as a real NumPy array, by diagonalising A: find its eigenvalues and eigenvectors, find x0's eigen-coordinates by solving, multiply each by e^{λt}, and convert back. Do not use `expm` or a step-by-step simulation. Complex eigenvalues must work (return the real part).
```python starter
def solve_linear_ode(A, x0, t):
    lam, V = np.linalg.eig(np.asarray(A, dtype=float))
    c = np.linalg.solve(V, np.asarray(x0, dtype=float))
    return (V @ (lam * t * c)).real
```
```python solution
def solve_linear_ode(A, x0, t):
    lam, V = np.linalg.eig(np.asarray(A, dtype=float))
    c = np.linalg.solve(V, np.asarray(x0, dtype=float))
    return (V @ (np.exp(lam * t) * c)).real
```
```python test
assert "expm" not in _source, "Use the eigen decomposition, not expm."
assert np.allclose(solve_linear_ode([[-1, 0], [0, -2]], [1, 1], 1), [math.exp(-1), math.exp(-2)]), "Diagonal A: each coordinate decays as e^(lambda t)."
assert np.allclose(solve_linear_ode(Al, [100, 0], 10), sla.expm(Al * 10) @ [100, 0]), "The two lakes at t = 10."
_osc = solve_linear_ode([[0, 1], [-1, 0]], [1, 0], math.pi / 2)
assert np.allclose(_osc, [0, -1], atol=1e-9), "x'' = -x: an oscillator a quarter period later. Complex eigenvalues +-i."
assert np.allclose(solve_linear_ode(Al, [100, 0], 0), [100, 0]), "At t = 0 you get x0 back."
"SUCCESS: You solved a system of differential equations with eigenvalues."
```
Hint: Each eigen-coordinate evolves as cᵢe^{λᵢt}. The starter multiplies by λt instead of taking its exponential.
:::

## 5. Symmetric matrices, and when diagonalising goes wrong

Symmetric matrices, with A = Aᵀ, are the best case. The **spectral theorem** says their eigenvalues are always real and they always have a full set of eigenvectors that can be chosen perpendicular and of length 1. Then V is an orthogonal matrix Q, its inverse is just Qᵀ, and A = QΛQᵀ. Covariance matrices, stiffness matrices of structures and the Hessians of optimisation are all symmetric, which is why [principal component analysis](#/notebook-lab?lesson=math-principal-components) and vibration analysis rest on solid ground. NumPy's `eigh` is the routine specialised for them.

Non-symmetric matrices can be close to defective. Then two eigenvectors are nearly parallel, V is nearly singular, and V⁻¹ has huge entries: a badly conditioned change of basis, of the kind [inverse matrices](#/notebook-lab?lesson=math-inverse-matrices) warned about. Formulas like VΛᵏV⁻¹ then lose accuracy through cancellation, and the eigenvalues themselves become sensitive to tiny changes in A. This is why libraries compute matrix functions such as `expm` by other methods, and why the [singular value decomposition](#/notebook-lab?lesson=math-the-svd), which always uses perpendicular bases, is the workhorse for non-symmetric problems.

::: math
\[ A = A^{\mathsf T} \;\Rightarrow\; A = Q\Lambda Q^{\mathsf T}, \quad Q^{\mathsf T}Q = I, \quad \lambda_i \in \mathbb R; \qquad \text{nearly defective} \Rightarrow \operatorname{cond}(V) \gg 1 \]
- $\operatorname{cond}(V)$: the condition number of the eigenvector matrix. 1 means perfectly perpendicular eigenvectors.
In code: check the spectral theorem on a random symmetric matrix, then measure how parallel the eigenvectors of [[1, 1], [ε, 1]] become as ε shrinks, and how much the eigenvalues move when ε changes.
:::

Predict before running: for ε = 10⁻¹⁰, how far apart are the two eigenvalues of [[1, 1], [ε, 1]]?

```python type
rng = np.random.default_rng(0)
G = rng.normal(size=(4, 4)); S = G + G.T
w, Q = np.linalg.eigh(S)
print("symmetric: eigenvalues real:", w.round(4), " Q^T Q = I:", np.allclose(Q.T @ Q, np.eye(4)), " Q diag Q^T = S:", np.allclose(Q @ np.diag(w) @ Q.T, S))
for eps in (1e-2, 1e-6, 1e-10):
    N = np.array([[1.0, 1.0], [eps, 1.0]])
    ln, Vn = np.linalg.eig(N)
    print(f"eps = {eps:.0e}: eigenvalues {ln.round(6)}, angle between eigenvectors {math.degrees(math.acos(abs(Vn[:, 0] @ Vn[:, 1]))):.4f} deg, cond(V) = {np.linalg.cond(Vn):.1e}")
```

```output
symmetric: eigenvalues real: [-3.4957 -0.9039  0.2303  2.4328]  Q^T Q = I: True  Q diag Q^T = S: True
eps = 1e-02: eigenvalues [1.1 0.9], angle between eigenvectors 11.4212 deg, cond(V) = 1.0e+01
eps = 1e-06: eigenvalues [1.001 0.999], angle between eigenvectors 0.1146 deg, cond(V) = 1.0e+03
eps = 1e-10: eigenvalues [1.00001 0.99999], angle between eigenvectors 0.0011 deg, cond(V) = 1.0e+05
```

The symmetric matrix has real eigenvalues and perpendicular eigenvectors, and QΛQᵀ rebuilds it with no inverse needed. The nearly defective matrix [[1, 1], [ε, 1]] has eigenvalues 1 ± √ε: for ε = 10⁻¹⁰ they are 1 ± 0.00001, so a change of 10⁻¹⁰ in one entry moves the eigenvalues by 10⁻⁵, a hundred thousand times more. Its eigenvectors close up to an angle of about 0.0011°, and cond(V) reaches about 10⁵. Diagonalisation still works on paper here, but every computation through V and V⁻¹ amplifies rounding errors by that factor.

## Reference: diagonalisation

- With n independent eigenvectors: A = VΛV⁻¹ (V: eigenvectors as columns; Λ: eigenvalues on the diagonal).
- Powers: Aᵏ = VΛᵏV⁻¹; the largest |λ| dominates the long run and its eigenvector gives the settled shape.
- Fibonacci: eigenvalues φ and ψ give Binet's formula Fₙ = (φⁿ − ψⁿ)/√5.
- x′ = Ax: x(t) = Ve^{Λt}V⁻¹x(0) = e^{At}x(0); stable when every eigenvalue has negative real part.
- Symmetric matrices: real eigenvalues, orthonormal eigenvectors, A = QΛQᵀ; use `eigh`.
- Nearly defective matrices have nearly parallel eigenvectors and a badly conditioned V; prefer `expm` and the SVD.

As a transfer task, find the closed form for the sequence aₙ₊₁ = aₙ + 2aₙ₋₁ with a₀ = 0, a₁ = 1 by diagonalising its 2 × 2 step matrix, and check it against the first twenty terms. The next lesson builds perpendicular bases from scratch: orthogonality and Gram–Schmidt.
