# Convergence of sequences

Every iterative computation produces a sequence: the guesses of Newton's method, the balances of a savings account month by month, the positions of a simulated planet step by step, the losses of a neural network during training. The questions are always the same. Does the sequence settle down to a limit? How fast? And how can we be sure, when a computer can only ever look at finitely many terms? This lesson makes "settles down" precise and gives the tools to answer those questions.

[Limits](#/notebook-lab?lesson=math-limits) dealt with functions approaching a value as x approaches a point. Sequences are the discrete version, a₁, a₂, a₃, …, with n → ∞. The lesson covers the ε–N definition and what it demands of a computation, monotone bounded sequences and the number e, sequences defined by iteration and when they converge, rates of convergence, and the hierarchy of growth that decides which of two sequences wins.

Prerequisites: [limits](#/notebook-lab?lesson=math-limits), [Newton's method](#/notebook-lab?lesson=math-newtons-method) and [improper integrals](#/notebook-lab?lesson=math-improper-integrals). Run the demos in order: the first one imports the libraries the rest use.

## 1. What convergence means: ε and N

A sequence aₙ **converges** to L if its terms eventually stay as close to L as anyone demands. Precisely: for every tolerance ε > 0 there is a position N such that |aₙ − L| < ε for all n ≥ N. The tolerance is chosen first, and N may depend on it; a smaller tolerance usually needs a larger N. If no such L exists, the sequence **diverges**, either by growing without bound or by never settling, like (−1)ⁿ.

For aₙ = (n + 1)/n = 1 + 1/n, the distance to 1 is 1/n, which is less than ε as soon as n > 1/ε. So for ε = 0.01, every term from n = 101 on is within tolerance. This definition is exactly what a stopping rule in a program tries to check, with one catch: a program sees only finitely many terms, so it can observe that terms are close, but only a mathematical argument guarantees that all later terms stay close.

::: math
\[ a_n \to L \iff \forall \varepsilon > 0\ \exists N:\ |a_n - L| < \varepsilon \text{ for all } n \ge N, \qquad a_n = 1 + \frac1n:\ N = \Big\lfloor \frac1\varepsilon \Big\rfloor + 1 \]
In code: for aₙ = 1 + 1/n and bₙ = 1 + (−1)ⁿ/√n, find the first n from which all terms (checked up to 10⁶) are within ε of 1, for ε = 0.1, 0.01 and 0.001.
:::

Predict before running: how much larger is N for bₙ = 1 + (−1)ⁿ/√n than for aₙ = 1 + 1/n at the same tolerance?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

n = np.arange(1, 1_000_001)
seqs = {"1 + 1/n": 1 + 1 / n, "1 + (-1)^n / sqrt(n)": 1 + (-1.0) ** n / np.sqrt(n)}
for eps in (0.1, 0.01, 0.001):
    row = []
    for name, a in seqs.items():
        outside = np.nonzero(np.abs(a - 1) >= eps)[0]
        N = outside[-1] + 2 if outside.size else 1
        row.append(f"{name}: N = {N}")
    print(f"eps = {eps}: " + ";  ".join(row))
```

```output
eps = 0.1: 1 + 1/n: N = 11;  1 + (-1)^n / sqrt(n): N = 101
eps = 0.01: 1 + 1/n: N = 101;  1 + (-1)^n / sqrt(n): N = 10001
eps = 0.001: 1 + 1/n: N = 1000;  1 + (-1)^n / sqrt(n): N = 1000000
```

For 1 + 1/n the first good position is 11 and 101, matching ⌊1/ε⌋ + 1, and then 1000 instead of the exact 1001: in floating point, (1 + 0.001) − 1 comes out a hair below 0.001, so the boundary term n = 1000 is wrongly counted as inside. Even checking a definition numerically needs care at the boundary. For 1 + (−1)ⁿ/√n the distance is 1/√n, so N grows like 1/ε²: 101, 10,001 and about a million, at the very end of the terms checked. Both sequences converge, but at very different speeds, a theme of this lesson.

::: challenge Find N for a tolerance [easy]
For aₙ = (n + 1)/n, write `first_N(eps)` returning the smallest whole number N such that |aₙ − 1| < eps for every n ≥ N.
```python starter
def first_N(eps):
    return int(1 / eps)
```
```python solution
def first_N(eps):
    return math.floor(1 / eps) + 1
```
```python test
assert first_N(0.01) == 101, "1/n < 0.01 needs n > 100, so N = 101: at n = 100 the distance is exactly 0.01, not less."
assert first_N(0.3) == 4, "1/n < 0.3 needs n > 3.33."
assert first_N(2) == 1, "A loose tolerance: every term qualifies."
"SUCCESS: You turned the definition of convergence into a calculation."
```
Hint: The condition is 1/n < ε, a strict inequality, so n must be greater than 1/ε. The smallest such whole number is ⌊1/ε⌋ + 1.
:::

## 2. Monotone and bounded: the number e

Often the limit is unknown, so the definition cannot be checked directly. The **monotone convergence theorem** helps: a sequence that only increases and never exceeds some bound must converge (and similarly for decreasing and bounded below). The terms climb but cannot pass the ceiling, so they pile up against some value, which is the least upper bound of the terms. This guarantees a limit exists without naming it.

The classic example comes from compound interest. One unit invested at 100% interest per year, compounded n times a year, grows to (1 + 1/n)ⁿ. Compounding more often helps, so the sequence increases; and a comparison with a geometric series shows it never exceeds 3. So it converges, and its limit is the number **e** = 2.71828…. Continuous compounding, radioactive decay and the exponential function all come from this limit.

::: math
\[ a_n \le a_{n+1} \le M \text{ for all } n \;\Rightarrow\; a_n \text{ converges}, \qquad \Big(1 + \frac1n\Big)^n \uparrow e = 2.718281828\ldots, \qquad e - \Big(1 + \frac1n\Big)^n \approx \frac{e}{2n} \]
In code: compute (1 + 1/n)ⁿ for n = 1, 12, 365, 10⁴, 10⁶ and 10⁸ (yearly, monthly, daily, …), check that it increases, and compare the error with e/(2n); then compute it with `log1p` to avoid rounding trouble at n = 10¹⁵.
:::

Predict before running: compounded daily, how much less than e does one unit grow to in a year?

```python type
prev = 0.0
for n_c in (1, 12, 365, 10 ** 4, 10 ** 6, 10 ** 8):
    a_n = (1 + 1 / n_c) ** n_c
    print(f"n = {n_c:>11,}: (1 + 1/n)^n = {a_n:.12f}, e - a_n = {math.e - a_n:.3e}, e/(2n) = {math.e / (2 * n_c):.3e}, increasing: {a_n > prev}")
    prev = a_n
big = 10 ** 15
print(f"n = 1e15: naive {(1 + 1 / big) ** big:.12f}, with log1p {math.exp(big * math.log1p(1 / big)):.12f}, e = {math.e:.12f}")
```

```output
n =           1: (1 + 1/n)^n = 2.000000000000, e - a_n = 7.183e-01, e/(2n) = 1.359e+00, increasing: True
n =          12: (1 + 1/n)^n = 2.613035290225, e - a_n = 1.052e-01, e/(2n) = 1.133e-01, increasing: True
n =         365: (1 + 1/n)^n = 2.714567482022, e - a_n = 3.714e-03, e/(2n) = 3.724e-03, increasing: True
n =      10,000: (1 + 1/n)^n = 2.718145926825, e - a_n = 1.359e-04, e/(2n) = 1.359e-04, increasing: True
n =   1,000,000: (1 + 1/n)^n = 2.718280469096, e - a_n = 1.359e-06, e/(2n) = 1.359e-06, increasing: True
n = 100,000,000: (1 + 1/n)^n = 2.718281798347, e - a_n = 3.011e-08, e/(2n) = 1.359e-08, increasing: True
n = 1e15: naive 3.035035206549, with log1p 2.718281828459, e = 2.718281828459
```

The values increase steadily towards e: 2 with yearly compounding, about 2.613 monthly and 2.7146 daily, which is about 0.0037 short of e. The error matches e/(2n) closely, so the convergence is like 1/n, slow. Rounding already shows at n = 10⁸, where the error is twice what it should be, and at n = 10¹⁵ the naive formula breaks down completely: 1 + 10⁻¹⁵ cannot be stored exactly, so its power is wrong in the second decimal place. Computing n·ln(1 + 1/n) with `log1p` recovers e to all digits.

## 3. Sequences defined by iteration

Many sequences are defined by a rule xₙ₊₁ = g(xₙ): Newton's method, population models, the steps of an optimiser. If such a sequence converges to L and g is continuous, then L = g(L): the limit is a **fixed point** of g. Whether the iteration actually reaches it depends on the slope there. If |g′(L)| < 1, each step shrinks the error by about that factor (g is a **contraction** near L), and starting close enough, the iteration converges. If |g′(L)| > 1, errors grow and the fixed point repels.

Pressing the cos key on a calculator repeatedly converges to 0.739085…, the fixed point of cos, where |g′| = sin(0.739) ≈ 0.67. The **logistic map** xₙ₊₁ = r xₙ(1 − xₙ), a simple population model, shows what happens as the slope at the fixed point grows past 1: for r = 2.8 the population settles; for r = 3.2 it alternates between two values; for r = 3.9 it never settles and behaves chaotically, though the rule is completely deterministic.

::: math
\[ x_{n+1} = g(x_n), \quad x_n \to L \Rightarrow L = g(L), \qquad |x_{n+1} - L| \approx |g'(L)|\,|x_n - L|, \qquad \text{logistic: } g(x) = r x (1 - x),\ L = 1 - \frac1r,\ g'(L) = 2 - r \]
In code: iterate cos from 1 and record the error ratio, then run the logistic map for r = 2.8, 3.2 and 3.9 and print the last few values, and plot all three.
:::

Predict before running: for the logistic map with r = 3.2, the fixed point is L = 1 − 1/3.2 = 0.6875 with slope g′(L) = −1.2. What will the iteration do?

```python type
L_cos = 0.7390851332151607
x, prev_err = 1.0, None
for k in range(1, 31):
    x = math.cos(x)
    err = abs(x - L_cos)
    if k in (1, 2, 5, 10, 20, 30):
        ratio = f", error ratio {err / prev_err:.4f}" if prev_err else ""
        print(f"cos iteration {k:2d}: x = {x:.10f}, error {err:.2e}{ratio}")
    prev_err = err
print(f"|g'(L)| = sin(L) = {math.sin(L_cos):.4f}")
fig, axes = plt.subplots(1, 3, figsize=(10, 3), sharey=True)
for ax, r in zip(axes, (2.8, 3.2, 3.9)):
    xs = [0.2]
    for _ in range(100):
        xs.append(r * xs[-1] * (1 - xs[-1]))
    print(f"logistic r = {r}: last values " + ", ".join(f"{v:.4f}" for v in xs[-6:]) + f"; fixed point {1 - 1 / r:.4f}, slope {2 - r:+.1f}")
    ax.plot(xs, ".-", ms=3); ax.set_title(f"r = {r}")
plt.show()
```

```output
cos iteration  1: x = 0.5403023059, error 1.99e-01
cos iteration  2: x = 0.8575532158, error 1.18e-01, error ratio 0.5960
cos iteration  5: x = 0.7013687736, error 3.77e-02, error ratio 0.6934
cos iteration 10: x = 0.7442373549, error 5.15e-03, error ratio 0.6708
cos iteration 20: x = 0.7391843998, error 9.93e-05, error ratio 0.6736
cos iteration 30: x = 0.7390870427, error 1.91e-06, error ratio 0.6736
|g'(L)| = sin(L) = 0.6736
logistic r = 2.8: last values 0.6429, 0.6429, 0.6429, 0.6429, 0.6429, 0.6429; fixed point 0.6429, slope -0.8
logistic r = 3.2: last values 0.5130, 0.7995, 0.5130, 0.7995, 0.5130, 0.7995; fixed point 0.6875, slope -1.2
logistic r = 3.9: last values 0.7184, 0.7890, 0.6493, 0.8880, 0.3878, 0.9259; fixed point 0.7436, slope -1.9
```

The cos iteration's error ratio settles at about 0.6736, which is sin(L), the slope at the fixed point: each step keeps about two thirds of the error, so 30 steps give about five correct digits. For the logistic map, r = 2.8 settles on its fixed point 0.6429 (slope −0.8). For r = 3.2 the slope −1.2 makes the fixed point repel, and the population alternates between about 0.513 and 0.799, a 2-cycle. For r = 3.9 the values jump around with no pattern, chaos.

::: challenge Fixed-point iteration [medium]
Write `fixed_point(g, x0, tol=1e-12, max_iter=10000)` that iterates xₙ₊₁ = g(xₙ) from x0 until |xₙ₊₁ − xₙ| < tol and returns `(x, steps)`. Raise `RuntimeError` if it has not converged within `max_iter` steps.
```python starter
def fixed_point(g, x0, tol=1e-12, max_iter=10000):
    return g(x0), 1
```
```python solution
def fixed_point(g, x0, tol=1e-12, max_iter=10000):
    x = x0
    for k in range(1, max_iter + 1):
        x_new = g(x)
        if abs(x_new - x) < tol:
            return x_new, k
        x = x_new
    raise RuntimeError("no convergence")
```
```python test
_x, _k = fixed_point(math.cos, 1.0)
assert abs(_x - 0.7390851332151607) < 1e-10, "The fixed point of cos."
_y, _ = fixed_point(lambda t: math.sqrt(2 + t), 0.0)
assert abs(_y - 2) < 1e-10, "sqrt(2 + x) = x at x = 2."
try:
    fixed_point(lambda t: 3.2 * t * (1 - t), 0.2, max_iter=500)
    _raised = False
except RuntimeError:
    _raised = True
assert _raised, "The logistic map at r = 3.2 cycles forever: report failure."
"SUCCESS: You iterated to a fixed point with a stopping rule."
```
Hint: Loop: compute g(x), compare it with x, and either return or continue from the new value. Count the steps, and raise after max_iter.
:::

## 4. How fast? Rates of convergence

Two convergent sequences can differ enormously in usefulness. If the error shrinks by a fixed factor ρ < 1 each step, eₙ₊₁ ≈ ρeₙ, the convergence is **linear** (geometric): each step adds a fixed number of digits, about −log₁₀ ρ. If eₙ₊₁ ≈ Ceₙ², it is **quadratic**, as for Newton's method, and the digits double each step. If the error shrinks only like 1/n or 1/√n, it is **sublinear**, and each extra digit costs ten or a hundred times as many terms.

Three classic sequences for π show the range. The Leibniz series 4(1 − ⅓ + ⅕ − …) has error about 1/n: a million terms give six digits. Archimedes' polygons, doubling the number of sides each time, shrink the error by a factor of 4 per step, linear convergence. Newton's method on sin x = 0 starting near 3 doubles the digits each step. Knowing the rate tells you how long a computation will take, and whether a cleverer method is worth looking for.

::: math
\[ \text{sublinear: } e_n \sim \frac Cn, \qquad \text{linear: } e_{n+1} \approx \rho\,e_n, \qquad \text{quadratic: } e_{n+1} \approx C e_n^2, \qquad \text{digits per step} \approx -\log_{10}\rho \]
In code: compute π by Leibniz partial sums (n terms), by Archimedes' perimeter of a polygon with 6·2ᵏ sides, and by Newton's method on sin x from x₀ = 3, printing the errors.
:::

Predict before running: after 5 steps, which method has the most correct digits, and roughly how many?

```python type
print("Leibniz partial sums:")
for n_terms in (10, 1000, 100000):
    k = np.arange(n_terms)
    s = 4 * np.sum((-1.0) ** k / (2 * k + 1))
    print(f"  {n_terms:>6} terms: error {abs(s - math.pi):.2e}")
print("Archimedes, polygon with 6 * 2^k sides (half perimeter, unit radius):")
side = 1.0
for k in range(0, 11):
    sides = 6 * 2 ** k
    if k in (0, 1, 2, 5, 10):
        print(f"  {sides:5d} sides: error {abs(sides * side / 2 - math.pi):.2e}")
    side = math.sqrt(2 - math.sqrt(4 - side * side))
print("Newton on sin x = 0 from 3:")
xk = 3.0
for k in range(1, 5):
    xk = xk - math.tan(xk)
    print(f"  step {k}: error {abs(xk - math.pi):.2e}")
```

```output
Leibniz partial sums:
      10 terms: error 9.98e-02
    1000 terms: error 1.00e-03
  100000 terms: error 1.00e-05
Archimedes, polygon with 6 * 2^k sides (half perimeter, unit radius):
      6 sides: error 1.42e-01
     12 sides: error 3.58e-02
     24 sides: error 8.96e-03
    192 sides: error 1.40e-04
   6144 sides: error 1.37e-07
Newton on sin x = 0 from 3:
  step 1: error 9.54e-04
  step 2: error 2.89e-10
  step 3: error 0.00e+00
  step 4: error 0.00e+00
```

The Leibniz error falls like 1/n: about 0.1 after 10 terms and 10⁻⁵ after 100,000. Archimedes' error falls by about 4 per doubling, about 0.14 for the hexagon and 10⁻⁷ for a polygon of 6144 sides. Newton's method starts with error 0.14 and goes to about 10⁻³, then 3 × 10⁻¹⁰, then exact to machine precision at the third step. The digits roughly triple here rather than double, because sin″(π) = 0 removes the quadratic error term and makes the convergence cubic.

::: challenge Iterations for a linear rate [medium]
A linearly convergent iteration starts with error e0 and multiplies its error by `rate` (0 < rate < 1) each step. Write `steps_needed(rate, e0, tol)` returning the smallest number of steps k with e0·rateᵏ ≤ tol (0 if e0 is already within tol).
```python starter
def steps_needed(rate, e0, tol):
    return math.ceil(e0 / tol * rate)
```
```python solution
def steps_needed(rate, e0, tol):
    if e0 <= tol:
        return 0
    k = math.ceil(math.log(tol / e0) / math.log(rate))
    while e0 * rate ** k > tol:
        k += 1
    while k > 0 and e0 * rate ** (k - 1) <= tol:
        k -= 1
    return k
```
```python test
assert steps_needed(0.5, 1.0, 1e-3) == 10, "Halving: 2^-10 = 0.00098 is the first below 1e-3."
assert steps_needed(0.6736, 0.26, 1e-10) == 55, "The cos iteration from x0 = 1 to ten digits."
assert steps_needed(0.1, 1.0, 1.5e-6) == 6, "One digit per step: 1e-6 after six steps."
assert steps_needed(0.9, 0.01, 0.1) == 0, "Already within the tolerance."
"SUCCESS: You predicted the cost of a linearly convergent iteration."
```
Hint: Solve e0·rateᵏ ≤ tol: k ≥ ln(tol/e0)/ln(rate), dividing by a negative number. Round up, and guard against rounding at the boundary.
:::

## 5. Who grows faster? The hierarchy

Comparing sequences that both tend to infinity, or both to zero, is a constant need: is an algorithm's running time n log n or n²? Does an error term n²/2ⁿ vanish? The rule of thumb is a hierarchy, each item eventually beating any constant multiple of the one before: ln n ≪ nᵃ (any a > 0) ≪ bⁿ (any b > 1) ≪ n! ≪ nⁿ. Ratios make this precise: aₙ/bₙ → 0 means aₙ is eventually negligible next to bₙ.

The hierarchy can be surprising in the short run. n¹⁰ is larger than 1.1ⁿ for every n up to 685, yet the exponential eventually wins completely. Taking logarithms helps: ln(n¹⁰) = 10 ln n grows far more slowly than ln(1.1ⁿ) = n ln 1.1. The **squeeze theorem** handles oscillating cases: since −1 ≤ sin n ≤ 1, the sequence (sin n)/n is trapped between −1/n and 1/n, both tending to 0, so it tends to 0 as well.

::: math
\[ \ln n \ll n^a \ll b^n \ll n! \ll n^n, \qquad \frac{n^{10}}{1.1^n} \to 0, \qquad -\frac1n \le \frac{\sin n}{n} \le \frac1n \Rightarrow \frac{\sin n}{n} \to 0, \qquad n^{1/n} \to 1 \]
In code: find where 1.1ⁿ overtakes n¹⁰ by comparing logarithms, print log₁₀ of ln n, n², 2ⁿ, n! and nⁿ for several n, and check the squeeze for (sin n)/n and the limit of n^{1/n}.
:::

Predict before running: from roughly what n onwards is 1.1ⁿ larger than n¹⁰?

```python type
cross = next(m for m in range(2, 10000) if m * math.log(1.1) > 10 * math.log(m))
print(f"1.1^n first exceeds n^10 at n = {cross}")
print(f"{'n':>6} {'log10 ln n':>11} {'log10 n^2':>10} {'log10 2^n':>10} {'log10 n!':>10} {'log10 n^n':>10}")
for m in (10, 100, 1000):
    print(f"{m:>6} {math.log10(math.log(m)):>11.3f} {2 * math.log10(m):>10.1f} {m * math.log10(2):>10.1f} {math.lgamma(m + 1) / math.log(10):>10.1f} {m * math.log10(m):>10.1f}")
ns = np.array([10, 1000, 100000])
print("sin(n)/n:", ", ".join(f"{v:+.2e}" for v in np.sin(ns) / ns), "  bound 1/n:", ", ".join(f"{1 / v:.0e}" for v in ns))
print("n^(1/n):", ", ".join(f"{v ** (1 / v):.6f}" for v in (10, 1000, 10 ** 6)))
```

```output
1.1^n first exceeds n^10 at n = 686
     n  log10 ln n  log10 n^2  log10 2^n   log10 n!  log10 n^n
    10       0.362        2.0        3.0        6.6       10.0
   100       0.663        4.0       30.1      158.0      200.0
  1000       0.839        6.0      301.0     2567.6     3000.0
sin(n)/n: -5.44e-02, +8.27e-04, +3.57e-07   bound 1/n: 1e-01, 1e-03, 1e-05
n^(1/n): 1.258925, 1.006932, 1.000014
```

The exponential 1.1ⁿ only overtakes n¹⁰ at n = 686; after that the gap grows without limit. The logarithms show the hierarchy clearly: at n = 1000, ln n is about 7 (log₁₀ ≈ 0.84), n² has 6 digits, 2ⁿ has 301, n! about 2568 and nⁿ 3000. The squeeze holds, with (sin n)/n inside ±1/n, and n^{1/n} creeps down to 1, about 1.000014 at a million.

## Reference: convergence of sequences

- aₙ → L: for every ε > 0 there is N with |aₙ − L| < ε for all n ≥ N; a program can observe closeness, only proof guarantees it.
- Monotone and bounded ⇒ convergent; (1 + 1/n)ⁿ ↑ e with error ≈ e/(2n); use `log1p` for large n.
- Iteration xₙ₊₁ = g(xₙ): limits are fixed points; converges near L if |g′(L)| < 1, error ratio |g′(L)|; logistic map: settling, cycles, chaos.
- Rates: sublinear (1/n), linear (ratio ρ, −log₁₀ρ digits per step), quadratic (digits double).
- Hierarchy ln n ≪ nᵃ ≪ bⁿ ≪ n! ≪ nⁿ; compare with logarithms; squeeze theorem for oscillating sequences.

As a transfer task, a loan of 10,000 with a monthly interest rate of 1% is repaid at 150 per month, so the balance follows bₙ₊₁ = 1.01bₙ − 150. Find the fixed point of this iteration, decide whether the balance converges to it or moves away, determine when the loan is paid off, and find the smallest monthly payment for which it is ever paid off. The next lesson adds up the terms of a sequence: infinite series.
