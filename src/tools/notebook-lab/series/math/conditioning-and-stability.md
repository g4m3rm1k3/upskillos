# Conditioning and stability

When a computed answer is wrong, there are two possible culprits. The **problem** may be sensitive, with a large condition number, so that the rounding of its data already changes the true answer; the lesson on [condition numbers](#/notebook-lab?lesson=math-condition-numbers) measured that for functions and linear systems and showed that pivoting rescues Gaussian elimination on a small example. Or the **algorithm** may be unstable: it introduces errors much larger than the problem's sensitivity requires. This lesson is about the second culprit and how to recognise it.

The yardstick is **backward stability**. An algorithm is backward stable if its computed answer is the exact answer for slightly perturbed data, perturbed by a relative amount near the unit roundoff u ≈ 10⁻¹⁶. Then its forward error is at most about κ × u, the best any method can do. An unstable algorithm can lose many more digits than κ predicts, even on a perfectly well-conditioned problem.

The lesson shows a Taylor series that is accurate in one direction and useless in the other, the rare matrices on which pivoted elimination itself breaks down, three ways of orthogonalising vectors with very different accuracy, Wilkinson's polynomial whose roots fly apart when one coefficient changes by one part in a billion, and a recurrence that is useless forwards and perfect backwards.

Prerequisites: [condition numbers](#/notebook-lab?lesson=math-condition-numbers), [rounding error and cancellation](#/notebook-lab?lesson=math-rounding-and-cancellation) and [Gaussian elimination](#/notebook-lab?lesson=math-gaussian-elimination). Run the demos in order: the first one imports the libraries the rest use.

## 1. Forward error, backward error and an unstable series

The exponential function is well conditioned: κ = |x f′(x)/f(x)| = |x|, so e⁻²⁰ can be computed with a relative error of about 20u, losing barely one digit. The Taylor series e^x = Σ xᵏ/k! converges for every x, so summing it looks like a fine algorithm. For x = −20, though, the terms alternate in sign and reach about 4 × 10⁷ in size before they shrink, while the answer is 2 × 10⁻⁹. Each large term carries a rounding error of about 4 × 10⁷ × 10⁻¹⁶ = 4 × 10⁻⁹, already larger than the answer, and the cancellation between terms leaves only noise. The algorithm is unstable for negative x although the problem is not.

A stable alternative uses the same series in the safe direction: compute e^{20}, whose terms are all positive and do not cancel, and take the reciprocal.

::: math
\[ e^{x} = \sum_{k\ge 0}\frac{x^k}{k!}, \qquad \kappa = |x|; \qquad \text{for } x < 0:\ e^{x} = \frac{1}{e^{|x|}} \]
In code: for x = −1, −5, −10, −20, −30, sum the series directly and through the reciprocal (200 terms each), compare both with math.exp, and report the largest term and the error that κ u allows.
:::

Predict before running: for x = −30, will the directly summed series be within a factor of 10 of the true value?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate, linalg

u = 2.0 ** -53
def series_exp(x, terms=200):
    total, term = 0.0, 1.0
    for k in range(terms):
        total += term
        term *= x / (k + 1)
    return total
rows = []
for x in (-1.0, -5.0, -10.0, -20.0, -30.0):
    true = math.exp(x)
    direct = series_exp(x)
    recip = 1.0 / series_exp(-x)
    biggest = max(math.exp(k * math.log(abs(x)) - math.lgamma(k + 1)) for k in range(200))
    rows.append({"x": x, "exp(x)": f"{true:.6e}", "series directly": f"{direct:.6e}", "1 / series(-x)": f"{recip:.6e}",
                 "direct rel. error": f"{abs(direct - true) / true:.1e}", "reciprocal rel. error": f"{abs(recip - true) / true:.1e}",
                 "kappa x u": f"{abs(x) * u:.1e}", "largest term": f"{biggest:.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
    x       exp(x) series directly 1 / series(-x) direct rel. error reciprocal rel. error kappa x u largest term
 -1.0 3.678794e-01    3.678794e-01   3.678794e-01           3.0e-16               1.5e-16   1.1e-16      1.0e+00
 -5.0 6.737947e-03    6.737947e-03   6.737947e-03           1.2e-13               0.0e+00   5.6e-16      2.6e+01
-10.0 4.539993e-05    4.539993e-05   4.539993e-05           2.0e-09               0.0e+00   1.1e-15      2.8e+03
-20.0 2.061154e-09    6.147562e-09   2.061154e-09           2.0e+00               4.0e-16   2.2e-15      4.3e+07
-30.0 9.357623e-14    6.103042e-06   9.357623e-14           6.5e+07               2.7e-16   3.3e-15      7.8e+11
```

For x = −1 the direct series is fine. By x = −10 it has lost about half of its digits, at x = −20 it is three times too large, and at x = −30 it is 65 million times too large, a value set entirely by rounding noise from terms near 10¹². The reciprocal method is accurate to within a few units of u × |x| at every x, as the condition number allows. The difference is not the formula, which is the same series, but which way the series is used: summing large terms of alternating sign to get a small result is the signature of an unstable algorithm.

::: challenge A stable exponential series [easy]
Write `exp_series(x, terms=200)` returning e^x from its Taylor series, summing the series for |x| and taking the reciprocal when x is negative, so that no cancellation occurs.
```python starter
def exp_series(x, terms=200):
    total, term = 0.0, 1.0
    for k in range(terms):
        total += term
        term *= x / (k + 1)
    return total
```
```python solution
def exp_series(x, terms=200):
    total, term = 0.0, 1.0
    for k in range(terms):
        total += term
        term *= abs(x) / (k + 1)
    return total if x >= 0 else 1.0 / total
```
```python test
assert abs(exp_series(1.0) - math.e) < 1e-15, "e itself."
assert abs(exp_series(-20.0) - math.exp(-20)) / math.exp(-20) < 1e-13, "e^-20 to nearly full precision."
assert abs(exp_series(-40.0) - math.exp(-40)) / math.exp(-40) < 1e-13 and exp_series(-40.0) > 0, "e^-40 is tiny but positive."
"SUCCESS: You summed a series stably."
```
Hint: For negative x, compute the series at |x|, where all terms are positive, and return its reciprocal.
:::

## 2. When pivoting is not enough

Gaussian elimination with partial pivoting is the standard way to solve linear systems, and it is backward stable *in practice*. Its theoretical backward error is bounded by u times the **growth factor**, the ratio of the largest number appearing during elimination to the largest entry of A. Partial pivoting keeps every multiplier at most 1 in size, but each elimination step can still double an entry, so the growth factor can be as large as 2^{n−1}. Wilkinson found a matrix that achieves it: 1 on the diagonal, −1 everywhere below it, and 1 in the last column. It is perfectly well conditioned, yet its last column doubles at each step.

Such matrices are astonishingly rare: for random matrices the growth factor is typically about √n, and in decades of practical use troublesome cases have appeared only in a few specially structured problems. When guarantees matter, QR factorisation, which is unconditionally backward stable, can be used instead.

::: math
\[ \rho = \frac{\max_{i,j,k}|a^{(k)}_{ij}|}{\max_{i,j}|a_{ij}|}, \qquad \text{backward error} \lesssim n\,\rho\,u, \qquad \text{Wilkinson's matrix: } \rho = 2^{n-1} \]
In code: for Wilkinson's matrix with n = 20, 40, 60, measure the growth factor during pivoted elimination, the condition number, and the error in solving Ax = b with np.linalg.solve (partial pivoting) and with a QR factorisation; then the growth factor for random matrices of the same sizes.
:::

Predict before running: for n = 60, how many correct digits will np.linalg.solve give for a matrix whose condition number is under 30?

```python type
def wilkinson(n):
    A = np.eye(n) - np.tril(np.ones((n, n)), -1)
    A[:, -1] = 1.0
    return A
def growth(A):
    U = A.astype(float).copy(); n = len(U); big = np.abs(U).max(); top = big
    for k in range(n - 1):
        p = k + np.argmax(np.abs(U[k:, k])); U[[k, p]] = U[[p, k]]
        U[k + 1:, k:] -= np.outer(U[k + 1:, k] / U[k, k], U[k, k:])
        top = max(top, np.abs(U).max())
    return top / big
rng = np.random.default_rng(223)
rows = []
for n in (20, 40, 60):
    A = wilkinson(n); xt = rng.normal(size=n); b = A @ xt
    x_lu = np.linalg.solve(A, b)
    Qm, Rm = np.linalg.qr(A)
    x_qr = linalg.solve_triangular(Rm, Qm.T @ b)
    R = rng.normal(size=(n, n))
    rows.append({"n": n, "cond": round(np.linalg.cond(A), 1), "growth (Wilkinson)": f"{growth(A):.1e}", "2^(n-1)": f"{2.0 ** (n - 1):.1e}",
                 "LU error": f"{np.linalg.norm(x_lu - xt) / np.linalg.norm(xt):.1e}", "QR error": f"{np.linalg.norm(x_qr - xt) / np.linalg.norm(xt):.1e}",
                 "growth (random)": round(growth(R), 1)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 n  cond growth (Wilkinson) 2^(n-1) LU error QR error  growth (random)
20   8.8            5.2e+05 5.2e+05  3.3e-12  5.8e-16              2.5
40  17.8            5.5e+11 5.5e+11  1.8e-07  2.4e-15              3.6
60  26.8            5.8e+17 5.8e+17  3.1e-01  4.2e-15              4.0
```

Wilkinson's matrix has a condition number below 30 at every size, so any stable method should solve it to about fifteen digits. Pivoted elimination's growth factor is exactly 2^{n−1}: about 5 × 10⁵ at n = 20, where a few digits are lost, and about 6 × 10¹⁷ at n = 60, where the solution has no correct digits at all. The QR solution is accurate at every size. Random matrices of the same sizes have growth factors of only a few units. This is why partial pivoting remains the default despite the worst case: the bad matrices essentially never arise, and when a problem is known to produce them, QR or complete pivoting is used.

## 3. Orthogonalising vectors: three algorithms

Turning the columns of a matrix A into an orthonormal set, the QR factorisation, underlies least-squares fitting. The **classical Gram–Schmidt** process takes each column and subtracts its projections onto the previous orthonormal vectors, all computed from the original column. **Modified Gram–Schmidt** does the same arithmetic in a different order, subtracting each projection immediately and computing the next projection from the updated vector. In exact arithmetic they are identical. In floating point, classical Gram–Schmidt loses orthogonality in proportion to κ(A)², modified in proportion to κ(A), and **Householder reflections** (what np.linalg.qr uses) keep the columns orthogonal to about u regardless of κ.

::: math
\[ \text{classical: } r_{ij} = \mathbf q_i\cdot\mathbf a_j, \qquad \text{modified: } r_{ij} = \mathbf q_i\cdot\mathbf v_j^{(i)},\ \mathbf v_j^{(i+1)} = \mathbf v_j^{(i)} - r_{ij}\mathbf q_i; \qquad \text{loss of orthogonality } \lVert Q^{\mathsf T}Q - I\rVert \]
In code: QR factorisations of the 50 × n Vandermonde matrix of points on [0, 1] (columns 1, x, …, x^{n−1}) for n = 6, 8, 10, 12 by classical and modified Gram–Schmidt and by Householder; the loss of orthogonality and whether QR reproduces A.
:::

Predict before running: for n = 10, κ(V) ≈ 3.6 × 10⁶. What loss of orthogonality would you expect for classical Gram–Schmidt?

```python type
def cgs(A):
    m, n = A.shape; Q = np.zeros((m, n)); R = np.zeros((n, n))
    for j in range(n):
        v = A[:, j].copy()
        for i in range(j):
            R[i, j] = Q[:, i] @ A[:, j]
            v -= R[i, j] * Q[:, i]
        R[j, j] = np.linalg.norm(v); Q[:, j] = v / R[j, j]
    return Q, R
def mgs(A):
    m, n = A.shape; Q = A.astype(float).copy(); R = np.zeros((n, n))
    for j in range(n):
        for i in range(j):
            R[i, j] = Q[:, i] @ Q[:, j]
            Q[:, j] -= R[i, j] * Q[:, i]
        R[j, j] = np.linalg.norm(Q[:, j]); Q[:, j] /= R[j, j]
    return Q, R
xs = np.linspace(0, 1, 50)
rows = []
for n in (6, 8, 10, 12):
    V = np.vander(xs, n, increasing=True)
    row = {"n": n, "cond(V)": f"{np.linalg.cond(V):.1e}"}
    for name, f in (("classical", cgs), ("modified", mgs), ("Householder", np.linalg.qr)):
        Qn, Rn = f(V)
        row[f"{name} |QtQ - I|"] = f"{np.linalg.norm(Qn.T @ Qn - np.eye(n)):.1e}"
    row["Householder |QR - V|/|V|"] = f"{np.linalg.norm(np.linalg.qr(V)[0] @ np.linalg.qr(V)[1] - V) / np.linalg.norm(V):.1e}"
    rows.append(row)
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 n cond(V) classical |QtQ - I| modified |QtQ - I| Householder |QtQ - I| Householder |QR - V|/|V|
 6 3.5e+03             6.5e-12            2.6e-13               1.2e-15                  2.5e-16
 8 1.1e+05             6.8e-08            5.2e-12               1.8e-15                  2.6e-16
10 3.6e+06             2.3e-03            2.5e-10               2.0e-15                  2.8e-16
12 1.2e+08             1.6e+00            5.1e-09               2.1e-15                  2.8e-16
```

All three methods reproduce V from Q and R to rounding accuracy, but their Q matrices are very different. Classical Gram–Schmidt's columns drift away from orthogonality roughly as κ² × u: by n = 10 its "orthonormal" vectors have inner products of about 2 × 10⁻³, just what κ² × u predicts, and by n = 12 orthogonality is lost entirely. Modified Gram–Schmidt, the same operations in a different order, loses orthogonality only as κ × u, about 10⁻¹⁰ at n = 10. Householder reflections stay orthogonal to about 10⁻¹⁵ at every size. Least-squares solvers use Householder QR for exactly this reason; when Gram–Schmidt is needed, as in iterative methods, the modified form is used, often with a second pass of reorthogonalisation.

::: challenge Modified Gram–Schmidt [medium]
Write `mgs_qr(A)` returning (Q, R) for an m × n matrix A with independent columns, using modified Gram–Schmidt: for each column j, subtract from it, one at a time, its component along each earlier q_i computed from the *current* (already updated) column, then normalise.
```python starter
def mgs_qr(A):
    A = np.asarray(A, float); m, n = A.shape
    Q = np.zeros((m, n)); R = np.zeros((n, n))
    for j in range(n):
        v = A[:, j].copy()
        for i in range(j):
            R[i, j] = Q[:, i] @ A[:, j]
            v -= R[i, j] * Q[:, i]
        R[j, j] = np.linalg.norm(v); Q[:, j] = v / R[j, j]
    return Q, R
```
```python solution
def mgs_qr(A):
    A = np.asarray(A, float); m, n = A.shape
    Q = np.zeros((m, n)); R = np.zeros((n, n))
    for j in range(n):
        v = A[:, j].copy()
        for i in range(j):
            R[i, j] = Q[:, i] @ v
            v -= R[i, j] * Q[:, i]
        R[j, j] = np.linalg.norm(v); Q[:, j] = v / R[j, j]
    return Q, R
```
```python test
_A = np.array([[1.0, 1, 0], [1, 0, 1], [0, 1, 1]])
_Q, _R = mgs_qr(_A)
assert np.allclose(_Q @ _R, _A) and np.allclose(_Q.T @ _Q, np.eye(3)) and np.allclose(_R, np.triu(_R)), "A well-conditioned 3 by 3."
_V = np.vander(np.linspace(0, 1, 50), 10, increasing=True)
_Q, _R = mgs_qr(_V)
assert np.allclose(_Q @ _R, _V), "QR reproduces V."
assert np.linalg.norm(_Q.T @ _Q - np.eye(10)) < 1e-6, "Modified Gram-Schmidt keeps orthogonality to about cond(V) x u."
"SUCCESS: You orthogonalised stably."
```
Hint: The only change from classical Gram–Schmidt is which vector the projection coefficient is computed from: use the partly reduced v, not the original column.
:::

## 4. Wilkinson's polynomial

James Wilkinson set out in the 1950s to test a root-finder on the polynomial p(x) = (x − 1)(x − 2)⋯(x − 20), whose roots are obviously 1 to 20. Written out in coefficients it is x²⁰ − 210x¹⁹ + … + 20!, and he found that the roots are absurdly sensitive to those coefficients: changing the coefficient −210 by 2⁻²³ ≈ 1.2 × 10⁻⁷, a relative change of about 6 × 10⁻¹⁰, moves several roots off the real line into complex pairs. The sensitivity of a root r to the coefficient a of x¹⁹ is |∂r/∂a| = r¹⁹/|p′(r)|, which is enormous for the roots in the middle and upper range.

The lesson is that finding roots from polynomial coefficients can be a terribly conditioned problem, even when the roots themselves are well separated. It is why eigenvalues are never computed by forming the characteristic polynomial.

::: math
\[ p(x) = \prod_{k=1}^{20}(x - k), \qquad \frac{\partial r_k}{\partial a_{19}} = -\frac{r_k^{19}}{p'(r_k)}, \qquad p'(k) = \prod_{j\ne k}(k - j) \]
In code: the roots of the coefficient form of p computed by np.roots, and their largest error; the roots after changing the x¹⁹ coefficient by −2⁻²³; the sensitivity r¹⁹/|p′(r)| for each root.
:::

Predict before running: which roots are most sensitive: those near 1, near 10, or near 20?

```python type
coeffs = np.poly(np.arange(1, 21))
r0 = np.sort_complex(np.roots(coeffs))
print(f"coefficient of x^19: {coeffs[1]:.0f}; constant term 20! = {coeffs[-1]:.4e}")
print(f"roots from the unperturbed coefficients: largest error {np.max(np.abs(r0 - np.arange(1, 21))):.2e}")
pert = coeffs.copy(); pert[1] -= 2.0 ** -23
r1 = np.sort_complex(np.roots(pert))
print("roots after changing -210 by -2^-23:")
print(np.round(r1, 3))
sens = [k ** 19 / abs(math.prod(k - j for j in range(1, 21) if j != k)) for k in range(1, 21)]
print(f"sensitivity |dr/da19| at roots 1, 5, 10, 15, 16, 20: {[f'{sens[k - 1]:.1e}' for k in (1, 5, 10, 15, 16, 20)]}")
print(f"most sensitive root: {int(np.argmax(sens)) + 1}; predicted shift there from 2^-23: {max(sens) * 2.0 ** -23:.1f}")
```

```output
coefficient of x^19: -210; constant term 20! = 2.4329e+18
roots from the unperturbed coefficients: largest error 6.53e-02
roots after changing -210 by -2^-23:
[ 1.   +0.j     2.   +0.j     3.   +0.j     4.   +0.j     5.   +0.j
  6.   +0.j     7.   +0.j     8.007+0.j     8.918+0.j    10.095-0.642j
 10.095+0.642j 11.793-1.652j 11.793+1.652j 13.992-2.519j 13.992+2.519j
 16.731-2.813j 16.731+2.813j 19.502-1.94j  19.502+1.94j  20.847+0.j   ]
sensitivity |dr/da19| at roots 1, 5, 10, 15, 16, 20: ['8.2e-18', '6.1e-01', '7.6e+06', '2.1e+09', '2.4e+09', '4.3e+07']
most sensitive root: 16; predicted shift there from 2^-23: 287.0
```

Even without any deliberate change, np.roots recovers the roots with errors up to about 0.07, because the coefficients themselves (up to 20! ≈ 2.4 × 10¹⁸) cannot be stored exactly and the rounding is enough to move the sensitive roots. After the tiny change to one coefficient, the small roots are still close to 1, 2, 3, …, but the roots from about 10 upwards collide and become complex pairs with imaginary parts as large as 2 or 3. The sensitivity formula explains why: the root at 1 has sensitivity about 10⁻¹⁷, while those at 15 and 16 have sensitivities of about 2 × 10⁹, so a change of 10⁻⁷ is predicted to move them by hundreds, far beyond the linear approximation, which is why they leave the real line entirely. No root-finding algorithm can fix this; the information is simply not present in the rounded coefficients.

## 5. A recurrence: unstable one way, stable the other

The integrals Iₙ = ∫₀¹ xⁿ e^{x−1} dx satisfy, by integration by parts, Iₙ = 1 − n Iₙ₋₁, starting from I₀ = 1 − 1/e. Every Iₙ is between 0 and 1/(n + 1). Running the recurrence forwards, any error in Iₙ₋₁ is multiplied by n at each step, so the rounding error of about 10⁻¹⁷ in I₀ is multiplied by n! by step n: by n = 20 it is about 20! × 10⁻¹⁷ ≈ 24, and the computed values are nonsense. This is an unstable algorithm for a well-conditioned problem.

Run backwards, Iₙ₋₁ = (1 − Iₙ)/n, every error is divided by n at each step. Starting from a crude guess, even I₃₀ = 0, the errors shrink so fast that by n = 20 the values are accurate to full precision. The same recurrence is useless in one direction and excellent in the other.

::: math
\[ I_n = \int_0^1 x^n e^{x-1}\,dx = 1 - n\,I_{n-1}; \qquad \text{forward: error}_n = n!\,\text{error}_0, \qquad \text{backward: } I_{n-1} = \frac{1 - I_n}{n},\ \text{error}_{n-1} = \frac{\text{error}_n}{n} \]
In code: Iₙ for n = 0 to 20 by the forward recurrence from I₀ = 1 − 1/e, by the backward recurrence from I₃₀ = 0, and by direct numerical integration; report selected values and the error of each method.
:::

Predict before running: at n = 18, will the forward recurrence give a value between 0 and 1?

```python type
N = 20
fwd = [1 - math.exp(-1)]
for n in range(1, N + 1):
    fwd.append(1 - n * fwd[-1])
bwd_vals = {30: 0.0}
for n in range(30, 0, -1):
    bwd_vals[n - 1] = (1 - bwd_vals[n]) / n
rows = []
for n in (0, 5, 10, 15, 16, 17, 18, 19, 20):
    exact = integrate.quad(lambda x: x ** n * math.exp(x - 1), 0, 1, epsabs=1e-15, epsrel=1e-13)[0]
    rows.append({"n": n, "quad": f"{exact:.12f}", "forward": f"{fwd[n]:.6g}", "backward from I30 = 0": f"{bwd_vals[n]:.12f}",
                 "forward error": f"{abs(fwd[n] - exact):.1e}", "backward error": f"{abs(bwd_vals[n] - exact):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
print(f"20! x 1e-17 = {math.factorial(20) * 1e-17:.1f}")
```

```output
 n           quad    forward backward from I30 = 0 forward error backward error
 0 0.632120558829   0.632121        0.632120558829       1.1e-16        1.1e-16
 5 0.145532940573   0.145533        0.145532940573       1.5e-15        0.0e+00
10 0.083877070103  0.0838771        0.083877070103       4.5e-11        0.0e+00
15 0.059017540879  0.0590338        0.059017540879       1.6e-05        2.8e-17
16 0.055719345931  0.0554593        0.055719345931       2.6e-04        1.4e-17
17 0.052771119169  0.0571919        0.052771119169       4.4e-03        6.9e-18
18 0.050119854958 -0.0294537        0.050119854958       8.0e-02        1.4e-17
19 0.047722755796    1.55962        0.047722755796       1.5e+00        6.9e-18
20 0.045544884076   -30.1924        0.045544884076       3.0e+01        2.8e-16
20! x 1e-17 = 24.3
```

The forward recurrence is accurate for small n, but its error grows by a factor of n at every step: by n = 15 it is visible, by n = 18 the value has left the interval [0, 1] altogether, and at n = 20 it is wrong by an amount of the size 20! × 10⁻¹⁷ predicts. The backward recurrence, started from the wildly wrong guess I₃₀ = 0 (the true value is about 0.03), agrees with numerical integration to full precision at every n from 20 down, because the initial error has been divided by 30 × 29 × ⋯ × 21 ≈ 10¹⁴ by the time it reaches n = 20. Recurrences for special functions, such as Bessel functions, are run in whichever direction damps errors, often backwards (Miller's algorithm).

## Reference: conditioning and stability

- Condition number of a function: κ = |x f′(x)/f(x)|; lose about log₁₀ κ digits whatever the method.
- Linear systems: κ(A) = ‖A‖ ‖A⁻¹‖ = σ_max/σ_min; Hilbert matrices are badly conditioned; small residual ≠ small error.
- Stable algorithm: small backward error ‖b − Ax̂‖/(‖A‖ ‖x̂‖) ≈ u; forward error ≲ κ u.
- Gaussian elimination needs partial pivoting.
- Polynomial roots from coefficients can be ill-conditioned (Wilkinson); use eigenvalue methods on matrices instead.
- Recurrences: run them in the direction that divides errors.

As a transfer task, fit a degree-10 polynomial to 50 points on [0, 1] by least squares three ways: the normal equations VᵀVc = Vᵀy with the monomial Vandermonde matrix V, a QR factorisation of V, and Chebyshev polynomials on [−1, 1]. Compare κ(VᵀV) with κ(V)² and the accuracy of each fit's coefficients and predictions. The next lesson compares the classic methods for solving f(x) = 0: root finding with bisection, secant and Newton.
