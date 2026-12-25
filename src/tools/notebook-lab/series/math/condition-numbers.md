# Condition numbers

Every measurement carries some error, and every computer stores numbers to about 16 significant digits. Whether those small errors matter depends on the question being asked. Some problems shrug them off: change the input slightly, and the answer changes slightly. Others magnify them enormously, so that an error in the eighth digit of the data wipes out every digit of the answer. The **condition number** measures that magnification. It belongs to the problem, not to the method used to solve it, and it tells you in advance how many digits you can trust.

Condition numbers have appeared throughout the last dozen lessons as a warning label: the Hilbert matrix, the normal equations, nearly dependent columns, the ratio σ₁/σₙ from [the SVD](#/notebook-lab?lesson=math-the-svd). This lesson makes the idea precise. It derives the error bound for linear systems from the SVD, tests the rule that you lose about log₁₀ κ digits, separates an ill-conditioned *problem* from an unstable *algorithm*, extends the idea to ordinary functions, and shows the main ways to improve a badly conditioned problem.

Prerequisites: [the singular value decomposition](#/notebook-lab?lesson=math-the-svd), [inverse matrices](#/notebook-lab?lesson=math-inverse-matrices) and [pivoting and LU](#/notebook-lab?lesson=math-pivoting-and-lu). Run the demos in order: the first one imports the libraries the rest use.

## 1. How much can an error grow?

Solve A x = b, then change b slightly to b + δb. The solution changes by δx = A⁻¹δb. The question is how the *relative* change in x, ‖δx‖/‖x‖, compares with the relative change in b, ‖δb‖/‖b‖. Write A = UΣVᵀ. A shrinks the direction v_n the most, by σ_n, so A⁻¹ stretches the matching output direction u_n the most, by 1/σ_n. And A stretches v₁ the most, by σ₁, so a b along u₁ needs only a small x.

The worst case combines the two: b along u₁, so x is as small as possible relative to b, and δb along u_n, so δx is as large as possible relative to δb. In that case the relative error grows by exactly σ₁/σ_n. This is the **condition number** κ(A) = σ₁/σ_n = ‖A‖‖A⁻¹‖, and it bounds the growth for every b and δb. A random perturbation usually grows by less, but there is no guarantee.

::: math
\[ \frac{\|\delta\mathbf x\|}{\|\mathbf x\|} \le \kappa(A)\,\frac{\|\delta\mathbf b\|}{\|\mathbf b\|}, \qquad \kappa(A) = \|A\|_2\,\|A^{-1}\|_2 = \frac{\sigma_1}{\sigma_n} \ge 1 \]
- Equality for $\mathbf b \parallel \mathbf u_1$, $\delta\mathbf b \parallel \mathbf u_n$. Orthogonal matrices have κ = 1, the best possible.
In code: for a nearly singular 2 × 2 matrix, measure the error growth for the worst-case pair, a typical random pair, and the best-case pair, and compare with κ.
:::

Predict before running: κ is about 4000 here. For a random b and a random δb, will the growth be close to 4000?

```python type
import math
import numpy as np
import scipy.linalg as sla
import matplotlib.pyplot as plt
np.set_printoptions(suppress=True, precision=4)

A = np.array([[1.0, 1.0], [1.0, 1.001]])
U, s, Vt = np.linalg.svd(A)
kappa = s[0] / s[-1]
print(f"singular values {s}, kappa = {kappa:.1f}, np.linalg.cond = {np.linalg.cond(A):.1f}")
def growth(b, db):
    x = np.linalg.solve(A, b); dx = np.linalg.solve(A, db)
    return (np.linalg.norm(dx) / np.linalg.norm(x)) / (np.linalg.norm(db) / np.linalg.norm(b))
print(f"worst case (b along u1, db along u2): growth {growth(U[:, 0], 1e-6 * U[:, 1]):.1f}")
print(f"best case  (b along u2, db along u1): growth {growth(U[:, 1], 1e-6 * U[:, 0]):.6f}")
rng = np.random.default_rng(0)
g = [growth(rng.normal(size=2), 1e-6 * rng.normal(size=2)) for _ in range(2000)]
print(f"2000 random pairs: median growth {np.median(g):.1f}, largest {max(g):.1f}")
```

```output
singular values [2.0005 0.0005], kappa = 4002.0, np.linalg.cond = 4002.0
worst case (b along u1, db along u2): growth 4002.0
best case  (b along u2, db along u1): growth 0.000250
2000 random pairs: median growth 1.0, largest 1449.1
```

The condition number is about 4002, and the worst-case pair grows the relative error by exactly that much, while the best case shrinks it by the same factor. Random pairs mostly do far better: the median growth is about 1, because a random b usually has some part along u₂, which makes x large too, so the relative change in x stays modest. The largest of the 2000 grows by about 1450, and none exceeds κ. The bound is attained, so it cannot be improved, but it describes the worst case rather than the typical one.

## 2. The rule of thumb: you lose about log₁₀ κ digits

Rounding the data to double precision is itself a perturbation of relative size about ε ≈ 1.1 × 10⁻¹⁶. Even a perfect algorithm then produces an answer with relative error up to about κε. In digits: the answer has about 16 − log₁₀ κ correct significant digits. With κ = 10⁶, expect about ten; with κ = 10¹⁶ or more, expect none. This is why κ is reported by every serious linear algebra package and why `np.linalg.solve` warns about "ill-conditioned" matrices only when κ approaches 1/ε.

The same rule applies to measured data, with ε replaced by the measurement accuracy. If the entries of b are known to three significant digits and κ = 100, the solution may be known to only one. No amount of computing precision can fix that; it is a property of the question.

::: math
\[ \frac{\|\hat{\mathbf x} - \mathbf x\|}{\|\mathbf x\|} \lesssim \kappa(A)\,\varepsilon, \qquad \text{correct digits} \approx -\log_{10}(\kappa\,\varepsilon) \approx 16 - \log_{10}\kappa \]
- $\hat{\mathbf x}$: the computed solution; ε ≈ 1.1 × 10⁻¹⁶ in double precision.
In code: solve Hilbert systems with known answers for sizes 3 to 13, and compare the digits actually correct with 16 − log₁₀ κ.
:::

Predict before running: the 13 × 13 Hilbert matrix has κ ≈ 10¹⁸, beyond 1/ε. How many correct digits will `solve` return?

```python type
def hilbert(n):
    i = np.arange(n)
    return 1.0 / (i[:, None] + i[None, :] + 1)

print(" n   log10(kappa)   predicted digits   actual digits")
for n in (3, 5, 7, 9, 11, 13):
    H = hilbert(n); x_true = np.ones(n)
    xh = np.linalg.solve(H, H @ x_true)
    err = np.linalg.norm(xh - x_true) / np.linalg.norm(x_true)
    lk = math.log10(np.linalg.cond(H))
    print(f"{n:2d}   {lk:8.1f}       {max(0.0, 16 - lk):8.1f}          {max(0.0, -math.log10(err)):8.1f}")
```

```output
 n   log10(kappa)   predicted digits   actual digits
 3        2.7           13.3              14.1
 5        5.7           10.3              12.5
 7        8.7            7.3               7.9
 9       11.7            4.3               5.0
11       14.7            1.3               2.3
13       18.1            0.0               0.0
```

The rule tracks the actual accuracy well, within a digit or two, all the way down: about 14 correct digits at n = 3, about 2 at n = 11, and none at n = 13, where κ exceeds 1/ε. (Once κ is that large, NumPy's own estimate of κ is itself unreliable, which is why the column stops being meaningful.) The algorithm here, LU with partial pivoting, is doing its job perfectly; the problem simply does not determine the answer to more digits.

::: challenge Condition number and digits [easy]
Write `condition(A)` returning the pair (kappa, digits): kappa = σ₁/σₙ from the singular values (`np.linalg.svd(A, compute_uv=False)`), and digits = the expected number of correct significant digits in double precision, max(0, 16 − log₁₀ κ), as a float. Return (inf, 0.0) for a matrix that is singular to working precision: smallest singular value at most σ₁ · n · ε, where n is the larger dimension and ε = `np.finfo(float).eps`. (Rounding means a singular matrix's smallest singular value usually comes out as about 10⁻¹⁶ rather than exactly 0.) Do not call `np.linalg.cond`.
```python starter
def condition(A):
    s = np.linalg.svd(np.asarray(A, dtype=float), compute_uv=False)
    kappa = s[-1] / s[0]
    return kappa, 16 - math.log10(kappa)
```
```python solution
def condition(A):
    A = np.asarray(A, dtype=float)
    s = np.linalg.svd(A, compute_uv=False)
    if s[-1] <= s[0] * max(A.shape) * np.finfo(float).eps:
        return math.inf, 0.0
    kappa = s[0] / s[-1]
    return float(kappa), max(0.0, 16 - math.log10(kappa))
```
```python test
assert "cond(" not in _source, "Compute kappa from the singular values."
_k, _d = condition(np.eye(3))
assert math.isclose(_k, 1) and math.isclose(_d, 16), "The identity is perfectly conditioned: kappa = largest / smallest = 1."
_k, _d = condition(A)
assert math.isclose(_k, kappa, rel_tol=1e-9) and math.isclose(_d, 16 - math.log10(kappa)), "The matrix from section 1."
_k, _d = condition(hilbert(14))
assert _d == 0.0, "Digits cannot go below zero."
_k, _d = condition([[1, 2], [2, 4]])
assert _k == math.inf and _d == 0.0, "A singular matrix has infinite condition number."
"SUCCESS: You computed a condition number and the digits it leaves you."
```
Hint: κ is largest over smallest, s[0]/s[-1]. Before dividing, compare s[-1] with s[0] · max(A.shape) · ε, and clamp the digits at 0.
:::

## 3. Ill-conditioned problem, or unstable algorithm?

Two different things can ruin an answer, and the remedies differ. An **ill-conditioned problem** has a large κ: the answer is genuinely sensitive to the data, and no algorithm can do better than about κε. An **unstable algorithm** adds far more error than the problem's conditioning requires: the answer is poor even though the problem is well conditioned, and a better algorithm fixes it.

[Pivoting and LU](#/notebook-lab?lesson=math-pivoting-and-lu) showed the classic unstable algorithm: elimination without row swaps on [[10⁻²⁰, 1], [1, 1]]. That matrix has κ ≈ 2.6, as well conditioned as matrices get, yet no-pivot elimination returns a badly wrong answer. A **backward-stable** algorithm, such as LU with partial pivoting or QR, returns the exact answer to a problem whose data differ from yours by about ε in relative terms, so its error is never much worse than κε. Stability is the property of the algorithm; conditioning is the property of the problem; the error you see is roughly their product.

::: math
\[ \text{forward error} \;\lesssim\; \kappa \times \text{backward error}, \qquad \text{backward-stable: backward error} \approx \varepsilon \]
- Backward error: how much the data would have to change for the computed answer to be exact. Forward error: how far the computed answer is from the true one.
In code: solve the well-conditioned system with and without pivoting, then solve a Hilbert system with pivoting, and compare κ, the backward error and the forward error in each case.
:::

Predict before running: which case has a tiny backward error but a large forward error?

```python type
def solve_no_pivot(M, b):
    M = M.astype(float).copy(); b = b.astype(float).copy(); n = len(M)
    for k in range(n - 1):
        for i in range(k + 1, n):
            m = M[i, k] / M[k, k]
            M[i, k:] -= m * M[k, k:]; b[i] -= m * b[k]
    return sla.solve_triangular(M, b)

def report(name, M, x_true, xhat):
    b = M @ x_true
    backward = np.linalg.norm(b - M @ xhat) / (np.linalg.norm(M, 2) * np.linalg.norm(xhat))
    forward = np.linalg.norm(xhat - x_true) / np.linalg.norm(x_true)
    print(f"{name:28s} kappa {np.linalg.cond(M):9.1e}  backward {backward:9.1e}  forward {forward:9.1e}")

W = np.array([[1e-20, 1.0], [1.0, 1.0]]); xw = np.array([1.0, 1.0])
report("no pivoting, kappa small", W, xw, solve_no_pivot(W, W @ xw))
report("partial pivoting, kappa small", W, xw, np.linalg.solve(W, W @ xw))
H12 = hilbert(12); xh = np.ones(12)
report("partial pivoting, Hilbert 12", H12, xh, np.linalg.solve(H12, H12 @ xh))
```

```output
no pivoting, kappa small     kappa   2.6e+00  backward   6.2e-01  forward   7.1e-01
partial pivoting, kappa small kappa   2.6e+00  backward   0.0e+00  forward   0.0e+00
partial pivoting, Hilbert 12 kappa   1.8e+16  backward   1.2e-16  forward   1.8e-01
```

Without pivoting, the well-conditioned system gets a forward error of order 1, every digit wrong, and its backward error is also large: the algorithm is unstable and solved a very different problem. With partial pivoting the same system is solved essentially exactly. The 12 × 12 Hilbert system is the opposite case: pivoting gives a backward error near ε, so the algorithm did everything right, yet the forward error is large, because κ is about 10¹⁶. The first problem needed a better algorithm; the second needs a better-posed question.

## 4. Conditioning of ordinary functions

The idea is not limited to matrices. For a function f, a small relative change in x produces a relative change in f(x) multiplied by the **relative condition number** κ_f(x) = |x f′(x) / f(x)|. Square roots are very well conditioned (κ = ½ everywhere). The logarithm near x = 1 is badly conditioned, because log x is near zero there while its slope is 1. And subtraction of nearly equal numbers is the worst: f(x) = x − 1 near x = 1 has κ = |x/(x − 1)|, which is huge. That is **catastrophic cancellation**, the cause of most numerical surprises.

Sometimes the badly conditioned step belongs to the formula, not to the problem. The quadratic formula computes (−b + √(b² − 4ac))/2a, and when b² is much larger than 4ac, √(b² − 4ac) is nearly b, so the subtraction cancels almost every digit. The root itself is perfectly well determined by the coefficients; it is only this way of computing it that is ill-conditioned. Rearranging, using the fact that the product of the roots is c/a, removes the subtraction.

::: math
\[ \kappa_f(x) = \left|\frac{x\,f'(x)}{f(x)}\right|, \qquad x_1 = \frac{-b - \operatorname{sign}(b)\sqrt{b^2-4ac}}{2a}, \qquad x_2 = \frac{c}{a\,x_1} \]
- The stable quadratic formula: compute the root with no cancellation first, then the other from the product of the roots, x₁x₂ = c/a.
In code: compute κ_f for √x, log x and x − 1 near x = 1, then solve x² + 10⁸x + 1 = 0 with the textbook formula and the stable one.
:::

Predict before running: the small root of x² + 10⁸x + 1 = 0 is very close to −10⁻⁸. How many correct digits will the textbook formula give it?

```python type
x0 = 1.000001
for name, fx, dfx in [("sqrt(x)", math.sqrt(x0), 0.5 / math.sqrt(x0)), ("log(x)", math.log(x0), 1 / x0), ("x - 1", x0 - 1, 1.0)]:
    print(f"{name:8s} at x = {x0}: condition number {abs(x0 * dfx / fx):.3g}")
a_, b_, c_ = 1.0, 1e8, 1.0
disc = math.sqrt(b_ * b_ - 4 * a_ * c_)
textbook_small = (-b_ + disc) / (2 * a_)
x1 = (-b_ - math.copysign(disc, b_)) / (2 * a_); stable_small = c_ / (a_ * x1)
true_small = -1e-8 * (1 + 1e-16)
for name, r in [("textbook", textbook_small), ("stable", stable_small)]:
    print(f"{name:9s} small root {r:.17g}, relative error {abs(r - true_small) / abs(true_small):.1e}")
```

```output
sqrt(x)  at x = 1.000001: condition number 0.5
log(x)   at x = 1.000001: condition number 1e+06
x - 1    at x = 1.000001: condition number 1e+06
textbook  small root -7.4505805969238281e-09, relative error 2.5e-01
stable    small root -1e-08, relative error 0.0e+00
```

The square root has condition number ½: errors shrink. The logarithm at 1.000001 has condition number about a million, and x − 1 the same: a relative change of 10⁻¹⁰ in x changes the answer by about 10⁻⁴. For the quadratic, the textbook formula returns the small root with a relative error of about 25%, barely one correct digit, because √(b² − 4) and b agree to sixteen digits and the subtraction throws them away. The stable formula, which never subtracts nearly equal numbers, gets it right to full precision.

::: challenge A stable quadratic formula [medium]
Write `quadratic_roots(a, b, c)` returning the two real roots of ax² + bx + c = 0 (with a ≠ 0 and b² ≥ 4ac) as a tuple (smaller, larger). Avoid cancellation: compute the root whose formula adds two numbers of the same sign first, then get the other from x₁x₂ = c/a. Handle b = 0 (then the roots are ±√(−c/a)) and c = 0 (then one root is 0).
```python starter
def quadratic_roots(a, b, c):
    d = math.sqrt(b * b - 4 * a * c)
    r1 = (-b + d) / (2 * a); r2 = (-b - d) / (2 * a)
    return (min(r1, r2), max(r1, r2))
```
```python solution
def quadratic_roots(a, b, c):
    d = math.sqrt(b * b - 4 * a * c)
    if b == 0:
        r = d / (2 * a)
        return (min(r, -r), max(r, -r))
    x1 = (-b - math.copysign(d, b)) / (2 * a)
    x2 = c / (a * x1) if x1 != 0 else 0.0
    return (min(x1, x2), max(x1, x2))
```
```python test
_r = quadratic_roots(1.0, 1e8, 1.0)
assert math.isclose(_r[1], -1e-8, rel_tol=1e-12), "The small root of x^2 + 1e8 x + 1 needs the stable formula: x2 = c / (a x1)."
assert math.isclose(_r[0], -1e8, rel_tol=1e-12), "The large root."
assert np.allclose(quadratic_roots(1, -3, 2), (1, 2)), "x^2 - 3x + 2 = (x - 1)(x - 2)."
assert np.allclose(quadratic_roots(2, 0, -8), (-2, 2)), "b = 0: the roots are +-sqrt(-c/a)."
assert np.allclose(quadratic_roots(1, -5, 0), (0, 5)), "c = 0: one root is zero."
_r = quadratic_roots(1.0, -1e8, 1.0)
assert math.isclose(_r[0], 1e-8, rel_tol=1e-12), "A negative b needs the other sign: use copysign."
"SUCCESS: You removed a catastrophic cancellation from the quadratic formula."
```
Hint: x₁ = (−b − sign(b)·√(b² − 4ac))/(2a) adds two numbers of the same sign, so nothing cancels. Then x₂ = c/(a·x₁). With b = 0, sign(b) is not useful: the roots are ±√(b² − 4ac)/(2a).
:::

## 5. Improving a badly conditioned problem

When κ is large, there are three main remedies, depending on why. **Scaling**: if the columns of A have wildly different sizes, perhaps because of units, then dividing each column by its size can reduce κ dramatically without changing the problem's real content. **A better basis**: if the columns are nearly dependent because of how the problem was set up, choosing better columns helps. Polynomial fitting in the monomial basis 1, x, x², … is badly conditioned, while the Chebyshev or Legendre bases from [orthogonality](#/notebook-lab?lesson=math-orthogonality) are nearly orthogonal and well conditioned, describing exactly the same polynomials.

The third remedy, when the problem really is nearly singular, is to change the question slightly: **regularisation**. Ridge regression solves (AᵀA + αI)x = Aᵀb instead of the normal equations, which lifts every eigenvalue by α and caps the condition number, at the price of a small bias. The truncated SVD from [the SVD](#/notebook-lab?lesson=math-the-svd) is another form. Regularisation is a modelling choice, not a numerical trick: it says that among the many nearly equal answers, you prefer a small one.

::: math
\[ \kappa(AD) \ll \kappa(A) \text{ for a good diagonal scaling } D, \qquad \kappa(A^{\mathsf T}A + \alpha I) = \frac{\sigma_1^2 + \alpha}{\sigma_n^2 + \alpha} \]
- Chebyshev polynomials: \( T_0 = 1,\; T_1 = x,\; T_{k+1} = 2xT_k - T_{k-1} \), nearly orthogonal on [−1, 1].
In code: scale the columns of a badly scaled matrix, compare the monomial and Chebyshev bases for degree-12 fitting on [−1, 1], and show ridge regularisation capping κ.
:::

Predict before running: for degree 12 on [−1, 1], roughly how much smaller is the Chebyshev basis's condition number than the monomial basis's?

```python type
Bs = np.array([[1.0, 2000.0], [2.0, 3000.0], [3.0, 7000.0]])
D = np.diag(1 / np.linalg.norm(Bs, axis=0))
print(f"badly scaled columns: kappa {np.linalg.cond(Bs):.1e};  after scaling each column to length 1: {np.linalg.cond(Bs @ D):.2f}")
xs = np.linspace(-1, 1, 200)
mono = np.vander(xs, 13, increasing=True)
cheb = np.polynomial.chebyshev.chebvander(xs, 12)
print(f"degree 12 on [-1, 1]: monomial basis kappa {np.linalg.cond(mono):.1e}, Chebyshev basis kappa {np.linalg.cond(cheb):.2f}")
H10 = hilbert(10)
for alpha in (0.0, 1e-8, 1e-4):
    print(f"ridge alpha = {alpha:g}: kappa of H^T H + alpha I = {np.linalg.cond(H10.T @ H10 + alpha * np.eye(10)):.1e}")
```

```output
badly scaled columns: kappa 1.2e+04;  after scaling each column to length 1: 11.25
degree 12 on [-1, 1]: monomial basis kappa 1.7e+04, Chebyshev basis kappa 3.36
ridge alpha = 0: kappa of H^T H + alpha I = 1.8e+18
ridge alpha = 1e-08: kappa of H^T H + alpha I = 3.1e+08
ridge alpha = 0.0001: kappa of H^T H + alpha I = 3.1e+04
```

Dividing each column by its length brings the badly scaled matrix's condition number down from about 12,000 to about 11: its columns were never nearly dependent, only measured in different units. For degree-12 fitting, the monomial basis has κ of about 17,000 while the Chebyshev basis has κ of about 3.4, spanning exactly the same polynomials, so the same fit can be computed with almost no loss of digits. Ridge regularisation caps the Hilbert normal equations' κ, which is about 10¹⁸ without it (a value so large that even its computation is unreliable), at about 3 × 10⁸ with α = 10⁻⁸ and about 3 × 10⁴ with α = 10⁻⁴.

## Reference: condition numbers

- κ(A) = σ₁/σₙ = ‖A‖‖A⁻¹‖ ≥ 1: the worst-case growth of relative error from b to x.
- Expect about 16 − log₁₀ κ correct digits in double precision; with measured data, replace 16 by the data's digits.
- Forward error ≲ κ × backward error; stable algorithms (pivoted LU, QR, SVD) keep the backward error near ε.
- Functions: κ_f(x) = |x f′(x)/f(x)|; subtracting nearly equal numbers is catastrophic; rearrange formulas to avoid it.
- Remedies: scale columns, change to a better basis (Chebyshev, orthogonal), or regularise (ridge, truncated SVD).

As a transfer task, compute the variance of the numbers 10⁹ + 1, 10⁹ + 2, 10⁹ + 3 using the one-pass formula mean(x²) − mean(x)², which subtracts nearly equal numbers, and with the two-pass formula mean((x − mean)²). Explain the difference with the condition number of subtraction. The next lesson solves systems too large for any factorisation: iterative solvers.
