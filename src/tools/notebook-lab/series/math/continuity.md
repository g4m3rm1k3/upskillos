# Continuity

A thermostat reading drifts smoothly from 18 °C to 22 °C during the morning, so at some moment it read exactly 20 °C, even if nobody saw it. A tax system that charges a higher rate on income above a threshold can be fair, or it can contain a cliff where earning one more pound costs you thousands. The difference in both cases is **continuity**: whether a small change in input can cause a sudden jump in output. Continuous functions come with guarantees that make root-finding, optimisation and simulation reliable; discontinuous ones are where software breaks.

The [previous lesson](#/notebook-lab?lesson=math-limits) defined limits. Continuity is the simplest use of them: f is continuous at a when the limit there equals the value. This lesson classifies the ways continuity fails, then proves its worth through two theorems. The intermediate value theorem guarantees roots and gives the bisection method. The extreme value theorem guarantees a maximum exists. Finally it looks at continuity in software, where discontinuities in piecewise rules cause real trouble, and at Lipschitz bounds, which say how fine a grid must be to trust a search.

Prerequisites: [limits](#/notebook-lab?lesson=math-limits) and [solving equations numerically](#/notebook-lab?lesson=math-solving-equations-numerically). Run the demos in order: the first one imports the libraries the rest use.

## 1. What continuity means, and four ways to fail

A function f is **continuous at a** when three things hold: f(a) is defined, lim_{x→a} f(x) exists, and the two are equal. Informally, you can draw the graph through a without lifting the pen. A function is continuous on an interval when it is continuous at every point of it. Polynomials, sin, cos, eˣ and their sums, products and compositions are continuous wherever they are defined; quotients are continuous except where the denominator is zero.

Each of the three conditions can fail, giving four standard kinds of discontinuity. **Removable**: the limit exists but f(a) is missing or wrong, like sin(x)/x at 0; redefining one value fixes it. **Jump**: the one-sided limits exist but differ, like a step function. **Infinite**: the function blows up, like 1/x at 0. **Oscillating**: no limit at all, like sin(1/x) at 0. The first is a defect of the formula; the others are real features of the function.

::: math
\[ f \text{ continuous at } a \iff \lim_{x\to a}f(x) = f(a), \qquad \text{jump size} = \lim_{x\to a^+}f(x) - \lim_{x\to a^-}f(x) \]
- Removable: the limit exists but ≠ f(a) (or f(a) undefined). Jump: one-sided limits differ. Infinite: unbounded. Oscillating: no limit.
In code: estimate the left value, right value and actual value at the suspect point for four functions, classify each, and plot them.
:::

Predict before running: the function floor(x) (round down) at x = 2. Which kind of discontinuity, and is it continuous from the right?

```python type
import math
import numpy as np
import scipy.optimize as so
import matplotlib.pyplot as plt

def probe(f, a, h=1e-7):
    left, right = f(a - h), f(a + h)
    try:
        val = f(a)
    except (ZeroDivisionError, ValueError):
        val = None
    return left, right, val

funcs = [("sin(x)/x", lambda x: math.sin(x) / x, 0.0), ("floor(x)", lambda x: float(math.floor(x)), 2.0),
         ("1/x", lambda x: 1 / x, 0.0), ("x^2", lambda x: x * x, 1.5)]
for name, f, a in funcs:
    left, right, val = probe(f, a)
    if abs(left) > 1e5 or abs(right) > 1e5:
        kind = "infinite"
    elif abs(left - right) > 1e-4:
        kind = "jump"
    elif val is None or abs(val - (left + right) / 2) > 1e-4:
        kind = "removable"
    else:
        kind = "continuous"
    print(f"{name:9s} at {a}: left {left:.6g}, right {right:.6g}, value {val}  ->  {kind}")
xs = np.linspace(-3, 3, 2001)
fig, axes = plt.subplots(1, 3, figsize=(12, 3))
axes[0].plot(xs[xs != 0], np.sin(xs[xs != 0]) / xs[xs != 0]); axes[0].plot([0], [1], "o", fillstyle="none"); axes[0].set_title("removable")
axes[1].step(xs, np.floor(xs), where="post"); axes[1].set_title("jumps")
xi = xs[np.abs(xs) > 0.05]; axes[2].plot(xi[xi < 0], 1 / xi[xi < 0], "C0", xi[xi > 0], 1 / xi[xi > 0], "C0"); axes[2].set_title("infinite")
plt.show()
```

```output
sin(x)/x  at 0.0: left 1, right 1, value None  ->  removable
floor(x)  at 2.0: left 1, right 2, value 2.0  ->  jump
1/x       at 0.0: left -1e+07, right 1e+07, value None  ->  infinite
x^2       at 1.5: left 2.25, right 2.25, value 2.25  ->  continuous
```

sin(x)/x has equal one-sided values near 1 but no value at 0: removable, and defining it to be 1 there makes it continuous. floor jumps from 1 to 2 at x = 2, a jump of size 1; its value at 2 is 2, matching the right-hand side, so it is continuous from the right but not from the left. 1/x blows up in opposite directions. x² is continuous at 1.5, as every polynomial is everywhere. This probe is only a heuristic, with the same weaknesses as any table of values, but it shows what each definition checks.

## 2. The intermediate value theorem and bisection

The **intermediate value theorem** (IVT) says: if f is continuous on [a, b], then f takes every value between f(a) and f(b) somewhere in between. In particular, if f(a) and f(b) have opposite signs, f has a root in [a, b]. It sounds obvious, but it fails without continuity: a function that jumps from −1 to +1 crosses no zero.

The IVT turns directly into an algorithm. If f(a) < 0 < f(b), look at the midpoint m. Whichever half still has a sign change must contain a root, so keep that half and repeat. Each step halves the interval, so after k steps the root is pinned to within (b − a)/2ᵏ, a guaranteed accuracy that no other root-finder offers. That is **bisection**, met in [solving equations numerically](#/notebook-lab?lesson=math-solving-equations-numerically). The IVT also proves surprising facts: at any moment, there are two opposite points on the equator with exactly the same temperature. Apply it to the difference d(θ) = T(θ) − T(θ + 180°), which changes sign between θ and θ + 180°.

::: math
\[ f \text{ continuous on } [a,b],\; f(a)<0<f(b) \;\Rightarrow\; \exists\,c\in(a,b): f(c) = 0, \qquad \text{error after } k \text{ steps} \le \frac{b-a}{2^k} \]
- Antipodal temperatures: \( d(\theta) = T(\theta) - T(\theta + \pi) \) satisfies \( d(\theta + \pi) = -d(\theta) \), so it has a zero.
In code: bisect cos x − x on [0, 1] and compare with the error bound, show that bisection fails on a jump, and find two opposite points with equal temperature on a made-up equator.
:::

Predict before running: how many bisection steps does it take to pin the root of cos x − x to within 10⁻¹⁰, starting from [0, 1]?

```python type
def bisect(f, a, b, tol=1e-10):
    fa = f(a); steps = 0
    while b - a > tol:
        m = (a + b) / 2; fm = f(m); steps += 1
        if (fm < 0) == (fa < 0):
            a, fa = m, fm
        else:
            b = m
    return (a + b) / 2, steps
root, steps = bisect(lambda x: math.cos(x) - x, 0.0, 1.0)
print(f"root of cos x - x: {root:.12f} after {steps} steps; bound 1/2^{steps} = {2.0 ** -steps:.1e}; scipy brentq {so.brentq(lambda x: math.cos(x) - x, 0, 1):.12f}")
jump_root, _ = bisect(lambda x: -1.0 if x < 0.3 else 1.0, 0.0, 1.0)
print(f"bisection on a jump from -1 to 1 'finds' x = {jump_root:.10f}, where the function is {(-1.0 if jump_root < 0.3 else 1.0):+.0f}, not 0")
T = lambda th: 15 + 10 * math.sin(th) + 4 * math.cos(3 * th + 1) + 2 * math.sin(5 * th)
d = lambda th: T(th) - T(th + math.pi)
th0, _ = bisect(d, 0.0, math.pi) if d(0) * d(math.pi) <= 0 else (None, 0)
print(f"opposite points at {math.degrees(th0):.4f} and {math.degrees(th0) + 180:.4f} degrees: temperatures {T(th0):.6f} and {T(th0 + math.pi):.6f}")
```

```output
root of cos x - x: 0.739085133217 after 34 steps; bound 1/2^34 = 5.8e-11; scipy brentq 0.739085133215
bisection on a jump from -1 to 1 'finds' x = 0.3000000000, where the function is +1, not 0
opposite points at 168.4613 and 348.4613 degrees: temperatures 15.000000 and 15.000000
```

Bisection needs 34 steps to shrink [0, 1] below 10⁻¹⁰, finding the root 0.7390851332, which agrees with SciPy's faster `brentq` to within the bound; the error bound 2⁻³⁴ ≈ 5.8 × 10⁻¹¹ is guaranteed in advance. On a jump, bisection homes in on the point 0.3 where the sign changes, but there is no root there: the method is only as good as the continuity behind it. On the made-up equator, the difference function changes sign between 0° and 180° as the theorem promises, and bisection finds two opposite points with equal temperature.

::: challenge Bisection with a guarantee [easy]
Write `bisection(f, a, b, tol=1e-10)` that returns (root, steps). First check that f(a) and f(b) have opposite signs (or one of them is exactly 0, in which case return that endpoint with 0 steps), and raise `ValueError` if not, since the IVT then guarantees nothing. Then halve the interval, keeping the half with a sign change, until its width is at most tol.
```python starter
def bisection(f, a, b, tol=1e-10):
    steps = 0
    while b - a > tol:
        m = (a + b) / 2; steps += 1
        if f(m) > 0:
            b = m
        else:
            a = m
    return (a + b) / 2, steps
```
```python solution
def bisection(f, a, b, tol=1e-10):
    fa, fb = f(a), f(b)
    if fa == 0:
        return a, 0
    if fb == 0:
        return b, 0
    if (fa < 0) == (fb < 0):
        raise ValueError("f(a) and f(b) must have opposite signs")
    steps = 0
    while b - a > tol:
        m = (a + b) / 2; fm = f(m); steps += 1
        if fm == 0:
            return m, steps
        if (fm < 0) == (fa < 0):
            a, fa = m, fm
        else:
            b = m
    return (a + b) / 2, steps
```
```python test
_r, _k = bisection(lambda x: math.cos(x) - x, 0, 1)
assert abs(_r - 0.739085133215) < 1e-9 and _k == 34, "cos x - x on [0, 1]: 34 halvings."
_r, _k = bisection(lambda x: 2 - x * x, 0, 2)
assert abs(_r - math.sqrt(2)) < 1e-9, "A decreasing function: keep the half where the sign changes, whichever direction it goes."
assert bisection(lambda x: x - 1, 1, 3) == (1, 0), "An endpoint that is already a root."
try:
    bisection(lambda x: x * x + 1, -1, 1)
except ValueError:
    pass
else:
    assert False, "No sign change: the IVT guarantees nothing, so raise ValueError."
"SUCCESS: You turned the intermediate value theorem into an algorithm."
```
Hint: The starter assumes f is increasing. Compare the sign of f(m) with the sign of f(a): if they match, the root is in the right half. Check the endpoints first.
:::

## 3. The extreme value theorem

The **extreme value theorem** says a continuous function on a closed, bounded interval [a, b] reaches a largest and a smallest value: there are points where f is at its maximum and its minimum, not just approaching them. Both conditions matter. On the open interval (0, 1), f(x) = x gets as close to 1 as you like but never reaches it, so it has no maximum. On [−1, 1], a function that is 1/|x| except at 0 is unbounded, because it is not continuous.

The theorem guarantees existence, not location, but it tells you where to look: a maximum on [a, b] occurs either at an endpoint or at an interior point where the function turns around, which for smooth functions means the derivative is zero (the subject of [optimisation with derivatives](#/notebook-lab?lesson=math-optimisation-with-derivatives)). Without the guarantee, an optimiser could chase a maximum that does not exist.

::: math
\[ f \text{ continuous on } [a,b] \;\Rightarrow\; \exists\,c,d\in[a,b]:\; f(c) \le f(x) \le f(d)\;\;\forall x\in[a,b] \]
- Fails on open intervals, on unbounded intervals, and for discontinuous functions.
In code: search for the maximum of x on (0, 1), of x e⁻ˣ on [0, ∞) truncated at growing ends, and of a continuous function on [0, 4], using fine grids.
:::

Predict before running: on the half-open interval [0, ∞), does x e⁻ˣ have a maximum, even though the interval is not bounded?

```python type
for n in (10, 1000, 100000):
    g = np.linspace(0, 1, n + 2)[1:-1]
    print(f"x on (0, 1) with {n:6d} interior points: largest value {g.max():.8f} (never 1)")
for end in (10, 100, 1000):
    g = np.linspace(0, end, 1_000_001)
    v = g * np.exp(-g)
    print(f"x e^-x on [0, {end:4d}]: max {v.max():.8f} at x = {g[v.argmax()]:.4f}")
g = np.linspace(0, 4, 400001); v = np.sin(3 * g) + 0.5 * g
print(f"sin(3x) + x/2 on [0, 4]: max {v.max():.6f} at x = {g[v.argmax()]:.4f}, min {v.min():.6f} at x = {g[v.argmin()]:.4f}")
```

```output
x on (0, 1) with     10 interior points: largest value 0.90909091 (never 1)
x on (0, 1) with   1000 interior points: largest value 0.99900100 (never 1)
x on (0, 1) with 100000 interior points: largest value 0.99999000 (never 1)
x e^-x on [0,   10]: max 0.36787944 at x = 1.0000
x e^-x on [0,  100]: max 0.36787944 at x = 1.0000
x e^-x on [0, 1000]: max 0.36787944 at x = 1.0000
sin(3x) + x/2 on [0, 4]: max 2.322918 at x = 2.6738, min -0.228523 at x = 1.5150
```

On (0, 1), finer and finer grids find values closer and closer to 1 but never 1 itself: no maximum exists. The function x e⁻ˣ on [0, ∞) does have one, 1/e ≈ 0.3679 at x = 1, even though the interval is unbounded, because the function decays far out; the theorem gives a sufficient condition, not a necessary one. The continuous function on [0, 4] attains both its maximum and minimum, at points the grid locates; both are at interior turning points, the maximum 2.3229 near x = 2.674 and the minimum −0.2285 near x = 1.515, and neither endpoint wins here.

## 4. Discontinuities in software

Every `if` statement in a numerical program can create a discontinuity. Consider a tax rule. A **marginal** system taxes only the income above each threshold at the higher rate; total tax is continuous in income, so earning a little more always leaves you with a little more. A **cliff** system applies the higher rate to the whole income once you cross the threshold: total tax jumps, and for a range of incomes above the threshold, earning more leaves you with less. Real benefit systems have contained cliffs like this, with measurable effects on behaviour.

Discontinuities also break algorithms. Optimisers and root-finders that rely on slopes stall or jump around at them. Physics simulations with collision thresholds can tunnel through walls when a time step skips over the moment of contact. The remedy is to notice the discontinuity: write the rule so it is continuous where it should be, or handle the jump explicitly, as event detection does in ODE solvers.

::: math
\[ \text{marginal: } t(x) = r_1\min(x, T) + r_2\max(0, x - T), \qquad \text{cliff: } t(x) = \begin{cases} r_1x & x \le T\\ r_2x & x > T\end{cases} \]
- $T$: the threshold; $r_1 < r_2$: the rates. The cliff jumps by \( (r_2 - r_1)T \) at x = T.
In code: compute take-home pay x − t(x) under both rules around a threshold of 50,000 with rates 20% and 40%, find the range of incomes where the cliff leaves you worse off than earning exactly 50,000, and plot both.
:::

Predict before running: under the cliff rule, up to what income are you worse off than someone earning exactly 50,000?

```python type
T_, r1, r2 = 50000.0, 0.20, 0.40
marginal = lambda x: r1 * min(x, T_) + r2 * max(0.0, x - T_)
cliff = lambda x: r1 * x if x <= T_ else r2 * x
for x in (49999.0, 50000.0, 50001.0):
    print(f"income {x:,.0f}: take-home marginal {x - marginal(x):,.2f}, cliff {x - cliff(x):,.2f}")
base = T_ - cliff(T_)
worse_until = next(x for x in np.arange(T_ + 1, 2 * T_, 1.0) if x - cliff(x) >= base)
print(f"cliff: jump in tax {r2 * T_ - r1 * T_:,.0f}; earning more leaves you worse off until about {worse_until:,.0f}")
xs = np.linspace(40000, 80000, 2001)
plt.plot(xs, [x - marginal(x) for x in xs], label="marginal (continuous)"); plt.plot(xs, [x - cliff(x) for x in xs], label="cliff (jump)")
plt.xlabel("income"); plt.ylabel("take-home pay"); plt.legend()
plt.show()
```

```output
income 49,999: take-home marginal 39,999.20, cliff 39,999.20
income 50,000: take-home marginal 40,000.00, cliff 40,000.00
income 50,001: take-home marginal 40,000.60, cliff 30,000.60
cliff: jump in tax 10,000; earning more leaves you worse off until about 66,667
```

Under the marginal rule, take-home pay rises smoothly through the threshold: one more pound of income leaves 60p more. Under the cliff rule, crossing 50,000 by one pound raises the tax by 10,000, so take-home pay drops from 40,000 to about 30,000. You do not recover until about 66,667 of income, where 60% of income equals 40,000 again. Every income between the threshold and there is worse off than earning exactly 50,000: the discontinuity has created a trap.

::: challenge A continuous tax schedule [medium]
Write `tax(income, bands)` where `bands` is a list of (threshold, rate) pairs sorted by threshold, starting with (0, r₀): income between one threshold and the next is taxed at that band's rate, and income above the last threshold at the last rate. Return the total tax as a float. The result must be continuous in income (marginal taxation, no cliffs). Negative income pays 0.
```python starter
def tax(income, bands):
    rate = 0.0
    for threshold, r in bands:
        if income > threshold:
            rate = r
    return income * rate
```
```python solution
def tax(income, bands):
    total = 0.0
    for k, (threshold, r) in enumerate(bands):
        upper = bands[k + 1][0] if k + 1 < len(bands) else math.inf
        if income > threshold:
            total += r * (min(income, upper) - threshold)
    return float(total)
```
```python test
_b = [(0, 0.0), (12570, 0.2), (50270, 0.4), (125140, 0.45)]
assert math.isclose(tax(10000, _b), 0.0), "Below the first threshold no tax is due."
assert math.isclose(tax(30000, _b), 0.2 * (30000 - 12570)), "Only the income above 12,570 is taxed at 20%."
assert math.isclose(tax(60000, _b), 0.2 * (50270 - 12570) + 0.4 * (60000 - 50270)), "Each band taxes only its own slice."
for _t in (12570, 50270, 125140):
    assert abs(tax(_t + 0.01, _b) - tax(_t - 0.01, _b)) < 0.01, "The tax must not jump at a threshold: tax each slice at its own rate."
assert tax(-5, _b) == 0.0, "Negative income pays nothing."
"SUCCESS: You wrote a tax schedule with no cliffs."
```
Hint: For band k, the taxed slice runs from its threshold to the next threshold (or to infinity for the last band). Add rate × (min(income, upper) − threshold) whenever income exceeds the threshold.
:::

## 5. How fast can a continuous function change? Lipschitz bounds

Continuity says small input changes give small output changes, but not how small. A stronger, quantitative property is a **Lipschitz bound**: |f(x) − f(y)| ≤ L|x − y| for some constant L, so the output changes at most L times as much as the input. For a differentiable function, the largest |f′| on the interval works as L. A function such as √x near 0 is continuous but has no Lipschitz bound there, because its slope becomes infinite.

A Lipschitz bound turns a search into a guarantee. Sample f on a grid with spacing s. Any point of the interval is within s/2 of a grid point, so f there exceeds the best grid value by at most L·s/2. To find the maximum within a tolerance τ, a spacing of 2τ/L is enough. Global optimisation methods for expensive engineering functions are built on exactly this reasoning, and so are guarantees about how much a neural network's output can change when its input is perturbed.

::: math
\[ |f(x) - f(y)| \le L\,|x - y|, \qquad L = \max|f'| \text{ works}, \qquad \max f \le \max_{\text{grid}} f + \frac{L\,s}{2} \]
- $s$: the grid spacing. To guarantee the maximum within τ, use s = 2τ/L, about L(b − a)/(2τ) points.
In code: for f(x) = sin(3x) + x/2 on [0, 4], with L = 3.5 (since |f′| = |3 cos 3x + ½| ≤ 3.5), choose the grid for a tolerance of 0.001, and compare the grid maximum with a much finer search.
:::

Predict before running: about how many grid points are needed to guarantee the maximum within 0.001?

```python type
f5 = lambda x: np.sin(3 * x) + 0.5 * x
L, a, b, tau = 3.5, 0.0, 4.0, 1e-3
s = 2 * tau / L
grid = np.arange(a, b + s, s); grid = grid[grid <= b]
best = f5(grid).max()
fine = f5(np.linspace(a, b, 4_000_001)).max()
print(f"spacing {s:.6f}, {len(grid)} points; grid max {best:.6f}, guaranteed true max <= {best + L * s / 2:.6f}")
print(f"very fine search: {fine:.6f};  actual gap {fine - best:.2e} <= tolerance {tau}")
print(f"slope bound check: max |f'| on a fine grid = {np.max(np.abs(3 * np.cos(3 * np.linspace(a, b, 100001)) + 0.5)):.4f}")
```

```output
spacing 0.000571, 7001 points; grid max 2.322918, guaranteed true max <= 2.323918
very fine search: 2.322918;  actual gap 4.06e-08 <= tolerance 0.001
slope bound check: max |f'| on a fine grid = 3.5000
```

The guarantee needs a spacing of about 0.00057, which is about 7,000 points on [0, 4]. The grid's best value is within the promised 0.001 of the true maximum found by a search with four million points; in fact the actual gap is much smaller, because the bound assumes the worst case, a peak exactly between grid points at the steepest possible slope. The slope bound 3.5 is attained, so it cannot be lowered.

::: challenge A guaranteed grid search [medium]
Write `guaranteed_max(f, a, b, L, tol)` that returns (best, upper): `best` is the largest value of f on an evenly spaced grid that includes both endpoints and has spacing at most 2·tol/L, and `upper` = best + L·s/2 is the guaranteed upper bound for the true maximum, where s is the actual spacing used. f takes and returns NumPy arrays. Use the smallest number of points that meets the spacing requirement.
```python starter
def guaranteed_max(f, a, b, L, tol):
    xs = np.linspace(a, b, 100)
    best = float(np.max(f(xs)))
    return best, best + tol
```
```python solution
def guaranteed_max(f, a, b, L, tol):
    s_max = 2 * tol / L
    n_intervals = max(1, math.ceil((b - a) / s_max))
    xs = np.linspace(a, b, n_intervals + 1)
    s = (b - a) / n_intervals
    best = float(np.max(f(xs)))
    return best, best + L * s / 2
```
```python test
_best, _up = guaranteed_max(f5, 0.0, 4.0, 3.5, 1e-3)
_true = float(f5(np.linspace(0, 4, 4_000_001)).max())
assert _best <= _true <= _up + 1e-12, "The true maximum must lie between the grid's best value and the bound."
assert _up - _best <= 1e-3 + 1e-12, "The guaranteed gap L s / 2 must be at most tol: choose the spacing from 2 tol / L."
_best, _up = guaranteed_max(lambda x: 1 - 3.5 * np.abs(x - 1.2345), 0.0, 4.0, 3.5, 1e-3)
assert _best <= 1.0 <= _up + 1e-12, "A sharp peak of height 1 at x = 1.2345: a coarse grid misses it by more than tol."
_best, _up = guaranteed_max(lambda x: -(x - 0.3) ** 2, 0.0, 1.0, 2.0, 1e-4)
assert -1e-4 <= _best <= 0 <= _up + 1e-12, "A parabola peaking at 0.3 with maximum 0."
"SUCCESS: You found a maximum with a guarantee, using a Lipschitz bound."
```
Hint: The number of intervals is ceil((b − a)/(2·tol/L)), and the grid has one more point than that. Recompute the actual spacing s = (b − a)/intervals for the bound.
:::

## Reference: continuity

- Continuous at a: f(a) defined and lim_{x→a} f(x) = f(a). Polynomials, sin, cos, exp are continuous everywhere.
- Discontinuities: removable (fix one value), jump (one-sided limits differ), infinite, oscillating.
- Intermediate value theorem: a sign change on [a, b] guarantees a root; bisection halves the bracket each step.
- Extreme value theorem: continuous on a closed bounded interval ⇒ a maximum and minimum are attained.
- Piecewise rules in code can create jumps (cliffs) that harm users and break algorithms.
- Lipschitz bound |f(x) − f(y)| ≤ L|x − y|: a grid with spacing 2τ/L finds the maximum within τ.

As a transfer task, show with the IVT that a wobbly four-legged table on uneven (but continuous) ground can always be made stable by rotating it: define the function "height of leg pair A minus height of leg pair B" as a function of the rotation angle, and argue that it changes sign over a quarter turn. Then simulate it on a bumpy floor of your choice. The next lesson defines the derivative properly and derives its basic rules.
