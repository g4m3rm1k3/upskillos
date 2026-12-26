# Root finding: bisection, secant and Newton compared

Solving f(x) = 0 is one of the most common tasks in computing: the interest rate that makes a loan's payments add up, the angle at which a projectile lands on target, the frequency at which a beam resonates. The lesson on [Newton's method](#/notebook-lab?lesson=math-newtons-method) studied the fastest classical method in depth, including its failures. This lesson puts it beside the alternatives and asks the practical question: which method should you use, and why?

There is a trade-off between **safety** and **speed**. **Bisection** keeps an interval where f changes sign and halves it every step: it cannot fail, but it gains only one binary digit per function evaluation. **Newton's method** doubles the number of correct digits per step, but needs the derivative and can wander off. The **secant method** replaces the derivative with a slope through the last two points and converges almost as fast without any derivatives. **False position** combines the secant idea with a bracket, and **Brent's method**, the library standard, mixes bisection with faster steps so it is both guaranteed and fast.

This lesson measures convergence rates, counts function evaluations rather than iterations, shows how false position can stall and how a one-line fix cures it, tests every method on nasty functions, and finds the resonant frequencies of a vibrating beam.

Prerequisites: [Newton's method and its convergence](#/notebook-lab?lesson=math-newtons-method), [conditioning and stability](#/notebook-lab?lesson=math-conditioning-and-stability) and [the intermediate value theorem](#/notebook-lab?lesson=math-continuity). Run the demos in order: the first one imports the libraries the rest use.

## 1. Bisection: slow but certain

If f is continuous and f(a), f(b) have opposite signs, the intermediate value theorem guarantees a root in [a, b]. Bisection evaluates f at the midpoint and keeps the half where the sign still changes. After n steps the interval has width (b − a)/2ⁿ, so reaching a tolerance tol needs ⌈log₂((b − a)/tol)⌉ steps, a number known before starting. In floating point the interval cannot shrink below the spacing of floats near the root, about 2 × 10⁻¹⁶ times the root's size, so asking for more is pointless.

::: math
\[ n = \Big\lceil\log_2\frac{b - a}{\text{tol}}\Big\rceil, \qquad |x_n - r| \le \frac{b - a}{2^{n+1}} \]
In code: bisection for cos x = x on [0, 1], recording the interval width at each step; the steps needed for tolerances 10⁻³, 10⁻⁸ and 10⁻¹⁵ against the formula; and what happens when bisection continues until the midpoint equals an endpoint.
:::

Predict before running: how many bisection steps does it take to reach a tolerance of 10⁻⁸ from an interval of width 1?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

f = lambda x: math.cos(x) - x
def bisect(f, a, b, tol, max_iter=200):
    fa = f(a)
    widths = []
    for k in range(max_iter):
        m = 0.5 * (a + b)
        if m == a or m == b or b - a <= tol:
            return 0.5 * (a + b), k, widths
        fm = f(m)
        if (fm < 0) == (fa < 0):
            a, fa = m, fm
        else:
            b = m
        widths.append(b - a)
    return 0.5 * (a + b), max_iter, widths
root = optimize.brentq(f, 0, 1, xtol=1e-16)
for tol in (1e-3, 1e-8, 1e-15):
    r, k, _ = bisect(f, 0.0, 1.0, tol)
    print(f"tol {tol:.0e}: {k} steps (formula {math.ceil(math.log2(1 / tol))}), error {abs(r - root):.1e}")
r, k, w = bisect(f, 0.0, 1.0, 0.0)
print(f"bisecting until the interval cannot shrink: {k} steps, final width {w[-1]:.1e}, spacing of floats near the root {np.spacing(root):.1e}")
print(f"root of cos x = x: {root:.16f}")
```

```output
tol 1e-03: 10 steps (formula 10), error 3.2e-04
tol 1e-08: 27 steps (formula 27), error 9.0e-10
tol 1e-15: 50 steps (formula 50), error 1.1e-16
bisecting until the interval cannot shrink: 53 steps, final width 1.1e-16, spacing of floats near the root 1.1e-16
root of cos x = x: 0.7390851332151606
```

The number of steps matches the formula exactly: 10 for 10⁻³, 27 for 10⁻⁸ and 50 for 10⁻¹⁵. Each step halves the width, one binary digit per function evaluation, which is about 3.3 evaluations per decimal digit. Asked to continue until nothing changes, bisection stops after 53 steps, when the interval has shrunk to a single gap between neighbouring floats: the floating-point limit, reached without any special tolerance logic. The certainty comes from the sign test, which needs only that f is continuous.

::: challenge Bisection with a step count [easy]
Write `bisection(f, a, b, tol)` returning (root, steps): halve [a, b] until its width is at most tol, keeping the half where f changes sign, and return the midpoint of the final interval and the number of halvings. Assume f(a) and f(b) have opposite signs.
```python starter
def bisection(f, a, b, tol):
    steps = 0
    while b - a > tol:
        m = 0.5 * (a + b)
        a = m
        steps += 1
    return 0.5 * (a + b), steps
```
```python solution
def bisection(f, a, b, tol):
    fa, steps = f(a), 0
    while b - a > tol:
        m = 0.5 * (a + b)
        fm = f(m)
        if (fm < 0) == (fa < 0):
            a, fa = m, fm
        else:
            b = m
        steps += 1
    return 0.5 * (a + b), steps
```
```python test
_r, _n = bisection(lambda x: x * x - 2, 0.0, 2.0, 1e-10)
assert abs(_r - math.sqrt(2)) < 1e-10 and _n == math.ceil(math.log2(2 / 1e-10)), "sqrt(2) in the predicted number of steps."
_r, _n = bisection(lambda x: math.cos(x) - x, 0.0, 1.0, 1e-12)
assert abs(_r - 0.7390851332151607) < 1e-12, "cos x = x."
_r, _n = bisection(lambda x: x - 0.1, 0.0, 1.0, 1e-12)
assert abs(_r - 0.1) < 1e-12, "A root in the left half: keep the correct half."
"SUCCESS: You bisected safely."
```
Hint: Compare the sign of f at the midpoint with the sign at a: if they match, the root is in the right half.
:::

## 2. Secant and false position

The **secant method** draws a line through the last two points (x₀, f(x₀)) and (x₁, f(x₁)) and takes its zero as the next point. It needs one new function evaluation per step and no derivative, and near a simple root its error satisfies eₙ₊₁ ≈ C eₙ eₙ₋₁, which makes its order the golden ratio φ ≈ 1.618: each step multiplies the number of correct digits by about 1.6. But like Newton, it can jump far away when the line is nearly flat.

**False position** (regula falsi) uses the same line but keeps a bracket, replacing whichever endpoint has the same sign as the new point. It is safe, but on a convex function one endpoint never moves and convergence becomes slow and linear. The **Illinois modification** fixes this with one line: when the same endpoint is retained twice in a row, halve its stored function value, which tilts the next line towards the stuck side.

::: math
\[ x_{n+1} = x_n - f(x_n)\,\frac{x_n - x_{n-1}}{f(x_n) - f(x_{n-1})}, \qquad e_{n+1} \approx C\,e_n e_{n-1} \implies \text{order } \varphi = \tfrac{1 + \sqrt5}{2} \]
In code: secant iterates for cos x = x with the estimated order log(eₙ₊₁/eₙ)/log(eₙ/eₙ₋₁); false position and the Illinois version on f(x) = x¹⁰ − 1 over [0, 1.5], counting iterations to an error of 10⁻¹², and showing which endpoint stays fixed.
:::

Predict before running: on x¹⁰ − 1 over [0, 1.5], will plain false position need about 10, 100 or 1,000 iterations?

```python type
def secant(f, x0, x1, n):
    xs = [x0, x1]
    for _ in range(n):
        f0, f1 = f(xs[-2]), f(xs[-1])
        if f1 == f0:
            break
        xs.append(xs[-1] - f1 * (xs[-1] - xs[-2]) / (f1 - f0))
    return xs
xs = secant(f, 0.0, 1.0, 7)
e = [abs(x - root) for x in xs]
for k in range(2, len(e)):
    order = math.log(e[k] / e[k - 1]) / math.log(e[k - 1] / e[k - 2]) if e[k] > 0 and e[k - 1] > 0 and e[k - 2] > 0 and e[k - 1] != e[k - 2] else float("nan")
    print(f"secant step {k}: error {e[k]:.2e}, estimated order {order:.3f}")
def false_position(f, a, b, tol, illinois=False, max_iter=5000):
    fa, fb, side, kept_b = f(a), f(b), 0, 0
    for k in range(1, max_iter + 1):
        c = b - fb * (b - a) / (fb - fa)
        fc = f(c)
        if abs(fc) < 1e-300 or abs(c - 1.0) < tol:
            return c, k, kept_b
        if (fc < 0) == (fa < 0):
            a, fa = c, fc
            kept_b += 1
            if illinois and side == -1:
                fb *= 0.5
            side = -1
        else:
            b, fb = c, fc
            if illinois and side == 1:
                fa *= 0.5
            side = 1
    return c, max_iter, kept_b
g = lambda x: x ** 10 - 1
for name, ill in (("false position", False), ("Illinois", True)):
    c, k, kept = false_position(g, 0.0, 1.5, 1e-12, ill)
    print(f"{name:15s}: {k} iterations to error 1e-12 (root found {c:.13f}); right endpoint kept in {kept} of them")
```

```output
secant step 2: error 5.40e-02, estimated order 1.513
secant step 3: error 2.79e-03, estimated order 1.882
secant step 4: error 3.42e-05, estimated order 1.484
secant step 5: error 2.11e-08, estimated order 1.680
secant step 6: error 1.59e-13, estimated order 1.595
secant step 7: error 1.11e-16, estimated order 0.616
secant step 8: error 1.11e-16, estimated order -0.000
false position : 333 iterations to error 1e-12 (root found 0.9999999999990); right endpoint kept in 332 of them
Illinois       : 16 iterations to error 1e-12 (root found 1.0000000000000); right endpoint kept in 12 of them
```

The secant errors fall faster and faster, and the estimated order settles near 1.6, the golden ratio, before the errors reach rounding level and the estimate becomes meaningless. On x¹⁰ − 1, which is very convex on [0, 1.5], plain false position keeps the right endpoint fixed at 1.5 in every step, so every new line pivots around the same far-away point and the left end creeps towards the root linearly, taking hundreds of iterations. The Illinois version, after two steps on the same side, halves the stored value at the stuck end; the next line lands on the other side of the root, both ends move, and it converges in 16 iterations instead of 333, with the safety of the bracket intact.

::: challenge The Illinois method [medium]
Write `illinois(f, a, b, tol, max_iter=100)` returning (root, iterations). Start with a sign-changing bracket [a, b]; at each step take c = b − f(b)(b − a)/(f(b) − f(a)); replace the endpoint whose f has the same sign as f(c); if the *same* endpoint has been retained two steps in a row, halve the stored f value at that retained endpoint. Stop when |f(c)| < tol or after max_iter steps.
```python starter
def illinois(f, a, b, tol, max_iter=100):
    fa, fb = f(a), f(b)
    for k in range(1, max_iter + 1):
        c = b - fb * (b - a) / (fb - fa)
        fc = f(c)
        if abs(fc) < tol:
            return c, k
        if (fc < 0) == (fa < 0):
            a, fa = c, fc
        else:
            b, fb = c, fc
    return c, max_iter
```
```python solution
def illinois(f, a, b, tol, max_iter=100):
    fa, fb, side = f(a), f(b), 0
    for k in range(1, max_iter + 1):
        c = b - fb * (b - a) / (fb - fa)
        fc = f(c)
        if abs(fc) < tol:
            return c, k
        if (fc < 0) == (fa < 0):
            a, fa = c, fc
            if side == -1:
                fb *= 0.5
            side = -1
        else:
            b, fb = c, fc
            if side == 1:
                fa *= 0.5
            side = 1
    return c, max_iter
```
```python test
_r, _k = illinois(lambda x: x ** 10 - 1, 0.0, 1.5, 1e-13)
assert abs(_r - 1.0) < 1e-12 and _k < 30, "Converges quickly on the convex function where false position stalls."
_r, _k = illinois(lambda x: math.cos(x) - x, 0.0, 1.0, 1e-14)
assert abs(_r - 0.7390851332151607) < 1e-12, "cos x = x."
_r, _k = illinois(lambda x: math.exp(x) - 5, 0.0, 4.0, 1e-13)
assert abs(_r - math.log(5)) < 1e-12 and _k < 30, "A root of e^x = 5."
"SUCCESS: You fixed false position."
```
Hint: Track which side was replaced last. If the new point replaces a again (so b is kept again), halve fb before the next step; symmetrically for a.
:::

## 3. Counting function evaluations

Comparing methods by iterations is misleading, because the methods do different amounts of work per iteration. What usually costs time is evaluating f (a simulation, a long integral, a database query), so the fair comparison counts evaluations. Newton's method needs f and f′ per step; if the derivative costs about as much as the function, each step costs two evaluations and doubles the digits, which is an order of √2 ≈ 1.41 per evaluation. The secant method needs one evaluation per step for order 1.618, so per evaluation it is actually faster than Newton. This measure, order^{1/(evaluations per step)}, is called the **efficiency index**.

::: math
\[ \text{efficiency index } E = p^{1/m} \quad (p = \text{order},\ m = \text{evaluations per step}): \qquad \text{bisection } 2^{1}\text{ per bit (linear)},\ \text{Newton } 2^{1/2}\approx 1.41,\ \text{secant } 1.618 \]
In code: count calls of f (and of f′ for Newton, each counted as one evaluation) needed to reach |x − r| < 10⁻¹³ on four problems, for bisection, Illinois, secant, Newton and scipy's brentq.
:::

Predict before running: on these smooth problems, which method will use the fewest evaluations overall?

```python type
class Counted:
    def __init__(self, fn):
        self.fn, self.n = fn, 0
    def __call__(self, x):
        self.n += 1
        return self.fn(x)
problems = [
    ("cos x - x", lambda x: math.cos(x) - x, lambda x: -math.sin(x) - 1, 0.0, 1.0),
    ("x^3 - 2x - 5", lambda x: x ** 3 - 2 * x - 5, lambda x: 3 * x * x - 2, 2.0, 3.0),
    ("e^x - 10x", lambda x: math.exp(x) - 10 * x, lambda x: math.exp(x) - 10, 2.0, 4.0),
    ("erf(x) - 0.5", lambda x: math.erf(x) - 0.5, lambda x: 2 / math.sqrt(math.pi) * math.exp(-x * x), 0.0, 2.0),
]
def newton(fn, dfn, x, tol, r):
    for _ in range(100):
        x = x - fn(x) / dfn(x)
        if abs(x - r) < tol:
            return x
    return x
def secant_to(fn, x0, x1, tol, r):
    f0, f1 = fn(x0), fn(x1)
    for _ in range(100):
        x0, x1, f0 = x1, x1 - f1 * (x1 - x0) / (f1 - f0), f1
        if abs(x1 - r) < tol:
            return x1
        f1 = fn(x1)
    return x1
rows = []
for name, fn, dfn, a, b in problems:
    r = optimize.brentq(fn, a, b, xtol=1e-16)
    row = {"problem": name}
    c = Counted(fn); bisect(c, a, b, 2e-13); row["bisection"] = c.n
    c = Counted(fn)
    fa_, fb_ = c(a), c(b)
    aa, bb, side = a, b, 0
    for _ in range(200):
        cc = bb - fb_ * (bb - aa) / (fb_ - fa_); fc = c(cc)
        if abs(cc - r) < 1e-13:
            break
        if (fc < 0) == (fa_ < 0):
            aa, fa_ = cc, fc
            if side == -1: fb_ *= 0.5
            side = -1
        else:
            bb, fb_ = cc, fc
            if side == 1: fa_ *= 0.5
            side = 1
    row["Illinois"] = c.n
    c = Counted(fn); secant_to(c, a, b, 1e-13, r); row["secant"] = c.n
    c, d = Counted(fn), Counted(dfn); newton(c, d, 0.5 * (a + b), 1e-13, r); row["Newton (f + f')"] = c.n + d.n
    c = Counted(fn); optimize.brentq(c, a, b, xtol=1e-13); row["brentq"] = c.n
    rows.append(row)
df = pd.DataFrame(rows)
print(df.to_string(index=False))
print("total:", df.drop(columns="problem").sum().to_dict())
```

```output
     problem  bisection  Illinois  secant  Newton (f + f')  brentq
   cos x - x         44         9       7                8       8
x^3 - 2x - 5         44         9       7               10       8
   e^x - 10x         45        12      10               12      10
erf(x) - 0.5         45        10       9               10       9
total: {'bisection': 178, 'Illinois': 40, 'secant': 33, "Newton (f + f')": 40, 'brentq': 35}
```

Bisection needs 40 to 45 evaluations on every problem, regardless of the function, because it uses only signs. The faster methods need about 7 to 12. Newton counts two evaluations per step, so although it takes the fewest steps, its total, 40, is higher than the secant method's 33, which spends one evaluation per step; the secant method's advantage per evaluation is exactly the efficiency index argument. Brent's method, which uses inverse quadratic interpolation through three points when it can and falls back to bisection when it must, is competitive with the fast methods while keeping bisection's guarantee. That combination is why it is the default in SciPy, MATLAB's fzero and most libraries.

## 4. Nasty functions

Smooth, well-behaved test functions flatter every method. Real problems include functions that are flat far from the root, steep near it, have multiple roots, or change sign without having a root at all. The last case catches bisection out: f(x) = 1/(x − 1) changes sign on [0, 3], so bisection and Brent's method will happily converge to x = 1, which is a pole, not a root. A robust program checks |f| at the answer.

::: math
\[ \text{flat: } \tanh(10x), \qquad \text{steep: } \arctan(1000(x - 0.3)), \qquad \text{triple root: } (x - 1)^3, \qquad \text{pole: } \frac{1}{x - 1} \]
In code: for each function, run bisection, secant, Newton (from a stated start) and brentq; report the answer, |f| there and the number of evaluations, flagging failures.
:::

Predict before running: on (x − 1)³, which of the four methods will be slowest?

```python type
nasty = [
    ("tanh(10x)", lambda x: math.tanh(10 * x), lambda x: 10 / math.cosh(10 * x) ** 2, -1.0, 2.0, 1.0),
    ("atan(1000(x-0.3))", lambda x: math.atan(1000 * (x - 0.3)), lambda x: 1000 / (1 + (1000 * (x - 0.3)) ** 2), 0.0, 1.0, 0.0),
    ("(x-1)^3", lambda x: (x - 1) ** 3, lambda x: 3 * (x - 1) ** 2, 0.0, 3.0, 2.0),
    ("1/(x-1)", lambda x: 1 / (x - 1), lambda x: -1 / (x - 1) ** 2, 0.0, 3.0, 2.5),
]
def safe(call):
    try:
        return call()
    except (OverflowError, ZeroDivisionError, ValueError, RuntimeError) as exc:
        return type(exc).__name__
rows = []
for name, fn, dfn, a, b, x0 in nasty:
    for meth in ("bisection", "secant", "Newton", "brentq"):
        c = Counted(fn)
        if meth == "bisection":
            out = safe(lambda: bisect(c, a, b, 1e-12)[0])
        elif meth == "secant":
            def run_sec():
                x0_, x1_ = a, b; f0, f1 = c(x0_), c(x1_)
                for _ in range(60):
                    if f1 == f0: break
                    x0_, x1_, f0 = x1_, x1_ - f1 * (x1_ - x0_) / (f1 - f0), f1
                    f1 = c(x1_)
                    if abs(f1) < 1e-14 or abs(x1_) > 1e12: break
                return x1_
            out = safe(run_sec)
        elif meth == "Newton":
            def run_newt():
                x = x0
                for _ in range(60):
                    step = c(x) / dfn(x); c.n += 1
                    x -= step
                    if abs(step) < 1e-13 or abs(x) > 1e12: break
                return x
            out = safe(run_newt)
        else:
            out = safe(lambda: optimize.brentq(c, a, b, xtol=1e-12))
        if isinstance(out, str):
            rows.append({"function": name, "method": meth, "answer": out, "|f(answer)|": "", "evaluations": c.n})
        else:
            fval = safe(lambda: abs(fn(out)))
            rows.append({"function": name, "method": meth, "answer": f"{out:.6g}", "|f(answer)|": fval if isinstance(fval, str) else f"{fval:.1e}", "evaluations": c.n})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
         function    method            answer |f(answer)|  evaluations
        tanh(10x) bisection       1.13687e-13     1.1e-12           43
        tanh(10x)    secant          -8258.67     1.0e+00            5
        tanh(10x)    Newton     OverflowError                        3
        tanh(10x)    brentq       8.27638e-21     8.3e-20           12
atan(1000(x-0.3)) bisection               0.3     2.7e-10           41
atan(1000(x-0.3))    secant      -1.10234e+18     1.6e+00            8
atan(1000(x-0.3))    Newton       1.52206e+18     1.6e+00            6
atan(1000(x-0.3))    brentq               0.3     8.9e-12           15
          (x-1)^3 bisection                 1     1.5e-39           43
          (x-1)^3    secant          0.999983     4.6e-15           41
          (x-1)^3    Newton                 1     2.0e-32          120
          (x-1)^3    brentq      RuntimeError                      102
          1/(x-1) bisection                 1     8.8e+12           43
          1/(x-1)    secant       1.32216e+12     7.6e-13           60
          1/(x-1)    Newton       1.64927e+12     6.1e-13           80
          1/(x-1)    brentq ZeroDivisionError                        4
```

On tanh(10x), Newton started at x = 1 is thrown far away because the function is almost flat there, and its next step overflows; the secant method, started from the bracket's ends, also runs off to about −8,000. Bisection and Brent's method are unaffected. On the very steep arctangent, both the secant method and Newton from 0 overshoot and fly off to about 10¹⁸, while the bracketing methods find 0.3. On the triple root, bisection is as reliable as ever, but the fast methods lose their speed: Newton converges only linearly and uses all 60 of its steps, the secant method stops at 0.99998 because (x − 1)³ is already below 10⁻¹⁴ there, and brentq gives up with an error after its 100-iteration limit. On 1/(x − 1), bisection converges to x = 1 and reports it as a root, but |f| there is about 10¹³: the sign change came from a pole. Brent's method lands exactly on x = 1 and crashes with a division by zero. The secant method and Newton are fooled in the opposite way: they run off towards 10¹², where 1/(x − 1) is tiny, and would pass a test of |f| alone. Checking |f(answer)| and that the answer stayed inside the bracket together separate roots from disasters, and starting from a bracket is the cheap insurance against most of them.

## 5. Finding every root: the vibrating beam

A cantilever beam (clamped at one end, free at the other) vibrates only at particular frequencies. Its natural frequencies are ωₙ ∝ βₙ², where the βₙ are the positive roots of cos β cosh β + 1 = 0. Because cosh β grows exponentially, the equation is better scaled as cos β + 1/cosh β = 0, whose roots approach those of cos β, near (n − ½)π, as β grows. Finding *all* roots in an interval needs a strategy: scan a fine grid for sign changes, then refine each bracket with Brent's method. A scan cannot see roots where f touches zero without changing sign, such as the double roots of sin² x, so knowing the function's shape matters.

::: math
\[ \cos\beta\cosh\beta + 1 = 0 \iff \cos\beta + \frac{1}{\cosh\beta} = 0, \qquad \frac{\omega_n}{\omega_1} = \Big(\frac{\beta_n}{\beta_1}\Big)^2 \]
In code: scan [0.1, 15] in steps of 0.05 for sign changes of the rescaled equation, refine each with brentq, list the roots and frequency ratios, and compare with (n − ½)π; then scan sin² x on [0.5, 10] and count the sign changes found.
:::

Predict before running: the second mode of a cantilever vibrates how many times faster than the first: 2, 4 or about 6?

```python type
beam = lambda b: math.cos(b) + 1 / math.cosh(b)
grid = np.arange(0.1, 15.0, 0.05)
vals = np.array([beam(b) for b in grid])
brackets = [(grid[i], grid[i + 1]) for i in range(len(grid) - 1) if vals[i] * vals[i + 1] < 0]
roots = [optimize.brentq(beam, lo, hi, xtol=1e-14) for lo, hi in brackets]
rows = [{"mode n": n, "beta_n": round(bn, 6), "(n - 1/2) pi": round((n - 0.5) * math.pi, 6), "omega_n / omega_1": round((bn / roots[0]) ** 2, 3),
         "original equation at root": f"{math.cos(bn) * math.cosh(bn) + 1:.1e}"} for n, bn in enumerate(roots, start=1)]
print(pd.DataFrame(rows).to_string(index=False))
s2 = np.sin(np.arange(0.5, 10, 0.05)) ** 2
print(f"sin^2 x on [0.5, 10]: true roots at pi, 2pi, 3pi; sign changes found by the scan: {int(np.sum(s2[:-1] * s2[1:] < 0))}")
```

```output
 mode n    beta_n  (n - 1/2) pi  omega_n / omega_1 original equation at root
      1  1.875104      1.570796              1.000                   2.2e-16
      2  4.694091      4.712389              6.267                   2.4e-14
      3  7.854757      7.853982             17.547                  -8.7e-14
      4 10.995541     10.995574             34.386                   7.3e-12
      5 14.137168     14.137167             56.843                  -9.4e-11
sin^2 x on [0.5, 10]: true roots at pi, 2pi, 3pi; sign changes found by the scan: 0
```

The scan finds the first five roots, β₁ ≈ 1.8751, β₂ ≈ 4.6941, β₃ ≈ 7.8548, and they rapidly approach (n − ½)π, as the rescaled equation predicts. The second mode vibrates about 6.27 times faster than the first and the third about 17.5 times: unlike a guitar string, whose overtones are whole-number multiples, a cantilever's overtones are not harmonic, which is why a struck ruler or tuning fork sounds the way it does. The residuals of the original equation grow from 10⁻¹⁶ to about 10⁻¹⁰ by the fifth root, because cosh β multiplies every rounding error in cos β by up to 10⁶; the rescaled equation is the well-conditioned way to pose the problem. The scan of sin² x finds no sign changes at all, though it has three roots: double roots are invisible to sign tests and need a different approach, such as minimising |f| or finding roots of f′.

## Reference: root finding

- Bisection: certain, n = ⌈log₂((b − a)/tol)⌉ steps, one bit per evaluation, stops at float spacing.
- Secant: order φ ≈ 1.618, one evaluation per step, no derivative, not safe.
- False position keeps a bracket but can stall; the Illinois modification halves the retained value.
- Newton: order 2 but two evaluations per step (efficiency √2); needs a good start.
- Brent's method: bisection's guarantee with superlinear speed; the library default.
- Always check |f(answer)|: sign changes can come from poles; double roots have no sign change.
- To find all roots: scan for sign changes, refine each bracket; rescale badly scaled equations.

As a transfer task, find the interest rate r at which a £20,000 loan repaid with 60 monthly payments of £400 balances, solving the annuity equation P = A(1 − (1 + r)⁻ⁿ)/r with each method, and count evaluations. Then find all the energy levels of a particle in a finite square well by scanning and refining the equation √(z₀² − z²) = z tan z. The next lesson moves from finding where a function is zero to building a function through given points: polynomial interpolation.
