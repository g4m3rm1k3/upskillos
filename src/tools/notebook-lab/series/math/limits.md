# Limits

What is the speed of a falling stone at exactly t = 2 seconds? Speed is distance divided by time, but at a single instant no time passes and no distance is covered, so the formula gives 0/0. What is the value of sin(x)/x at x = 0? Again 0/0. Yet in both cases the values close by settle down to a definite number, and that number is clearly the right answer. A **limit** is the precise version of "the value the function settles towards", and it is the foundation all of calculus is built on: derivatives, integrals and infinite series are each defined as limits.

You saw the idea informally in [the derivative appears](#/notebook-lab?lesson=math-the-derivative-appears), shrinking h towards zero in a table. This lesson makes it precise. It explores limits numerically and shows where that breaks down, states the ε–δ definition and puts it to work, catalogues the ways a limit can fail to exist, shows the algebraic methods that remove 0/0, and finishes with limits at infinity and the growth rates of functions.

Prerequisites: [the derivative appears](#/notebook-lab?lesson=math-the-derivative-appears), [how computers store numbers](#/notebook-lab?lesson=math-floating-point) and [condition numbers](#/notebook-lab?lesson=math-condition-numbers). Run the demos in order: the first one imports the libraries the rest use.

## 1. Approaching a value, and where numbers fail

The limit of f(x) as x approaches a, written lim_{x→a} f(x) = L, says that f(x) can be made as close to L as you like by taking x close enough to a, without ever needing x = a itself. The value of f at a does not matter, and f need not even be defined there. That is what lets limits handle 0/0.

The natural first experiment is a table: evaluate f at points closer and closer to a. For sin(x)/x near 0 the values climb towards 1. For (1 − cos x)/x² they approach ½, but only for a while: below about x = 10⁻⁸ they collapse to 0, because cos x rounds to exactly 1 in double precision and the subtraction 1 − cos x loses every digit. That is the catastrophic cancellation from [condition numbers](#/notebook-lab?lesson=math-condition-numbers). A table can suggest a limit, but it cannot prove one, and pushed too far it lies. Rewriting 1 − cos x as 2 sin²(x/2) removes the subtraction and the problem.

::: math
\[ \lim_{x\to a} f(x) = L, \qquad \lim_{x\to0}\frac{\sin x}{x} = 1, \qquad \lim_{x\to0}\frac{1-\cos x}{x^2} = \frac12, \qquad 1 - \cos x = 2\sin^2\tfrac{x}{2} \]
- The limit describes values near a; f(a) itself plays no part.
In code: tabulate both functions as x shrinks from 10⁻¹ to 10⁻¹⁰, then compare the cancellation-free rewrite, and plot both near 0.
:::

Predict before running: at x = 10⁻⁹, what will the naive formula for (1 − cos x)/x² print?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

print("      x        sin(x)/x          (1-cos x)/x^2      2 sin^2(x/2)/x^2")
for k in range(1, 11):
    x = 10.0 ** -k
    print(f"  1e-{k:02d}   {math.sin(x) / x:.12f}   {(1 - math.cos(x)) / x ** 2:.12f}   {2 * math.sin(x / 2) ** 2 / x ** 2:.12f}")
xs = np.linspace(-3, 3, 601); xs = xs[xs != 0]
plt.plot(xs, np.sin(xs) / xs, label="sin(x)/x"); plt.plot(xs, (1 - np.cos(xs)) / xs ** 2, label="(1 - cos x)/x^2")
plt.plot([0, 0], [1, 0.5], "o", fillstyle="none", color="k"); plt.legend(); plt.title("both have a hole at x = 0")
plt.show()
```

```output
      x        sin(x)/x          (1-cos x)/x^2      2 sin^2(x/2)/x^2
  1e-01   0.998334166468   0.499583472197   0.499583472197
  1e-02   0.999983333417   0.499995833347   0.499995833347
  1e-03   0.999999833333   0.499999958326   0.499999958333
  1e-04   0.999999998333   0.499999996961   0.499999999583
  1e-05   0.999999999983   0.500000041370   0.499999999996
  1e-06   1.000000000000   0.500044450291   0.500000000000
  1e-07   1.000000000000   0.499600361081   0.500000000000
  1e-08   1.000000000000   0.000000000000   0.500000000000
  1e-09   1.000000000000   0.000000000000   0.500000000000
  1e-10   1.000000000000   0.000000000000   0.500000000000
```

sin(x)/x reaches 1 to twelve decimal places by x = 10⁻⁶. The naive (1 − cos x)/x² approaches 0.5 at first, then wanders as digits are lost, and from about x = 10⁻⁸ on it prints exactly 0: cos x has rounded to 1. The rewritten formula gives 0.5 at every size. The graphs have a hole at x = 0, where neither formula is defined, but each curve clearly heads for the open circle: the limit fills the hole.

## 2. The ε–δ definition

"As close as you like" needs to be made exact. The definition, due to Cauchy and Weierstrass, turns it into a challenge and a response. Someone names a tolerance ε > 0, however small. You must find a distance δ > 0 such that every x within δ of a (other than a itself) gives f(x) within ε of L. If you can always respond, whatever ε is named, then the limit is L.

For f(x) = x² at a = 3 with L = 9: |x² − 9| = |x − 3| · |x + 3|. If x is within 1 of 3 then |x + 3| < 7, so |x² − 9| < 7|x − 3|, and choosing δ = min(1, ε/7) guarantees |x² − 9| < ε. The δ depends on ε: tighter tolerances need closer x. This definition is what makes proofs about limits possible, and the same pattern, "for every tolerance there is a closeness that guarantees it", runs through all of analysis.

::: math
\[ \lim_{x\to a}f(x) = L \iff \forall\,\varepsilon > 0\;\exists\,\delta > 0:\; 0 < |x - a| < \delta \Rightarrow |f(x) - L| < \varepsilon \]
- For x² at 3: \( |x^2 - 9| = |x-3|\,|x+3| < 7|x - 3| \) when |x − 3| < 1, so δ = min(1, ε/7) works.
In code: for several ε, compute δ = min(1, ε/7), check the guarantee at 100,001 points in the δ-window, and find by bisection the largest δ that would still work.
:::

Predict before running: is δ = ε/7 the largest δ that works, or is it cautious?

```python type
def worst_error(f, a, L, delta, samples=100001):
    xs = np.linspace(a - delta, a + delta, samples)
    xs = xs[xs != a]
    return np.max(np.abs(f(xs) - L))

f2 = lambda x: x ** 2
for eps in (1.0, 0.1, 0.001):
    d = min(1.0, eps / 7)
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if worst_error(f2, 3, 9, mid, 2001) < eps else (lo, mid)
    print(f"eps = {eps:<6}: delta = min(1, eps/7) = {d:.6f}, worst |f - 9| in that window {worst_error(f2, 3, 9, d):.6f}; largest delta that works ~ {lo:.6f}")
```

```output
eps = 1.0   : delta = min(1, eps/7) = 0.142857, worst |f - 9| in that window 0.877551; largest delta that works ~ 0.162278
eps = 0.1   : delta = min(1, eps/7) = 0.014286, worst |f - 9| in that window 0.085918; largest delta that works ~ 0.016621
eps = 0.001 : delta = min(1, eps/7) = 0.000143, worst |f - 9| in that window 0.000857; largest delta that works ~ 0.000167
```

For each ε, the window δ = min(1, ε/7) keeps every sampled value within ε of 9, as the inequality promised. The largest δ that would still work is a little bigger, close to ε/6 for small ε: the proof gave away a factor in bounding |x + 3| by 7 when near 3 it is about 6. That is typical: an ε–δ argument does not need the best δ, only one that is guaranteed to work.

::: challenge Find a δ for an ε [medium]
Write `find_delta(f, a, L, eps)` that returns a δ > 0 such that |f(x) − L| < eps for all sampled x with 0 < |x − a| ≤ δ. Start from δ = 1 and halve it until the check passes, checking 2001 evenly spaced points in [a − δ, a + δ] (excluding a itself) with NumPy. Raise `ValueError` if δ falls below 1e-12, which suggests the limit is not L. f takes and returns NumPy arrays.
```python starter
def find_delta(f, a, L, eps):
    delta = 1.0
    while delta > 1e-12:
        xs = np.linspace(a - delta, a + delta, 2001)
        if np.max(np.abs(f(xs) - L)) < eps:
            return delta
        delta /= 2
    raise ValueError("no delta found")
```
```python solution
def find_delta(f, a, L, eps):
    delta = 1.0
    while delta > 1e-12:
        xs = np.linspace(a - delta, a + delta, 2001)
        xs = xs[xs != a]
        with np.errstate(divide="ignore", invalid="ignore"):
            err = np.abs(f(xs) - L)
        if np.all(np.isfinite(err)) and np.max(err) < eps:
            return delta
        delta /= 2
    raise ValueError("no delta found")
```
```python test
_d = find_delta(lambda x: x ** 2, 3, 9, 0.01)
_xs = np.linspace(3 - _d, 3 + _d, 9999)
assert np.max(np.abs(_xs ** 2 - 9)) < 0.01, "The returned delta must keep x^2 within eps of 9."
_d = find_delta(lambda x: np.sin(x) / x, 0, 1, 1e-4)
assert 0 < _d <= 1, "sin(x)/x is undefined at 0 itself: exclude x = a from the samples."
try:
    find_delta(lambda x: np.sign(x), 0, 0, 0.5)
except ValueError:
    pass
else:
    assert False, "sign(x) has no limit at 0: no delta works, so raise ValueError."
"SUCCESS: You answered an epsilon challenge with a delta."
```
Hint: The sample grid contains x = a exactly, where sin(x)/x gives NaN and the check fails forever. Remove that point with `xs = xs[xs != a]`, and treat any non-finite error as a failure.
:::

## 3. When a limit does not exist

A limit can fail in three main ways. A **jump**: the function approaches different values from the two sides, as sign(x) approaches −1 from the left of 0 and +1 from the right. Then the **one-sided limits** lim_{x→a⁻} and lim_{x→a⁺} exist but differ, and the two-sided limit does not exist. A **blow-up**: the values grow without bound, as 1/x² does near 0; we write the limit as ∞ to describe how it fails, but no number is the limit. And **oscillation**: sin(1/x) swings between −1 and 1 infinitely often in every interval around 0, never settling at all.

The last case shows why tables are dangerous. Evaluate sin(1/x) at x = 1/(kπ) for whole numbers k, and every value is 0, suggesting a limit of 0. Evaluate at x = 1/(2kπ + π/2) and every value is 1. A limit must hold for every way of approaching a, which a finite table cannot check. Multiplying by something that shrinks can rescue it: x sin(1/x) is squeezed between −|x| and |x|, so its limit at 0 is 0, the **squeeze theorem**.

::: math
\[ \lim_{x\to a}f(x) = L \iff \lim_{x\to a^-}f(x) = \lim_{x\to a^+}f(x) = L, \qquad -|x| \le x\sin\tfrac1x \le |x| \;\Rightarrow\; \lim_{x\to0}x\sin\tfrac1x = 0 \]
- Squeeze theorem: if g ≤ f ≤ h near a and g and h have the same limit L, so does f.
In code: compute one-sided values for sign(x), sample sin(1/x) along two different sequences approaching 0, and plot sin(1/x) and x sin(1/x).
:::

Predict before running: along the sequence x = 1/(kπ), what limit does sin(1/x) appear to have?

```python type
for h in (1e-1, 1e-3, 1e-6):
    print(f"sign: from the left {np.sign(-h):+.0f}, from the right {np.sign(h):+.0f}   1/x^2 at {h:g}: {1 / h ** 2:.3g}")
k = np.arange(1000, 1005)
print("sin(1/x) at x = 1/(k pi):        ", np.round(np.sin(k * np.pi), 6))
print("sin(1/x) at x = 1/(2k pi + pi/2):", np.round(np.sin(2 * k * np.pi + np.pi / 2), 6))
xs = np.linspace(-0.3, 0.3, 20001); xs = xs[xs != 0]
fig, axes = plt.subplots(1, 2, figsize=(11, 3.5))
axes[0].plot(xs, np.sin(1 / xs), linewidth=0.5); axes[0].set_title("sin(1/x): no limit at 0")
axes[1].plot(xs, xs * np.sin(1 / xs), linewidth=0.5); axes[1].plot(xs, np.abs(xs), "k--", xs, -np.abs(xs), "k--"); axes[1].set_title("x sin(1/x): squeezed to 0")
plt.show()
```

```output
sign: from the left -1, from the right +1   1/x^2 at 0.1: 100
sign: from the left -1, from the right +1   1/x^2 at 0.001: 1e+06
sign: from the left -1, from the right +1   1/x^2 at 1e-06: 1e+12
sin(1/x) at x = 1/(k pi):         [-0. -0. -0.  0.  0.]
sin(1/x) at x = 1/(2k pi + pi/2): [1. 1. 1. 1. 1.]
```

sign(x) gives −1 from the left and +1 from the right at every distance: one-sided limits exist but disagree. 1/x² grows past 10¹² as x shrinks to 10⁻⁶: no finite limit. Along x = 1/(kπ), sin(1/x) is 0 every time (the printed values are tiny rounding errors), but along the second sequence it is 1 every time, so it has no limit: two ways of approaching 0 give two different answers. The right-hand plot shows x sin(1/x) trapped between the dashed lines ±|x|, which pinch it to 0.

## 4. Removing 0/0 with algebra

When a formula gives 0/0 at a, the limit usually still exists, and algebra can find it. **Factor and cancel**: (x² − 1)/(x − 1) = (x + 1)(x − 1)/(x − 1) = x + 1 for every x ≠ 1, and since the limit ignores x = 1 itself, the limit is 2. **Rationalise**: for (√(x + 1) − 1)/x, multiply top and bottom by √(x + 1) + 1, giving 1/(√(x + 1) + 1), whose limit at 0 is ½. Both work because two functions that agree everywhere near a, except possibly at a, have the same limit.

The **limit laws** do the rest: limits of sums, products and quotients (with a nonzero denominator) are the sums, products and quotients of the limits, and for polynomials and other continuous functions the limit is just the value. Computer algebra systems combine these with series expansions; SymPy's `limit` gives exact answers where a table only suggests them.

::: math
\[ \frac{x^2-1}{x-1} = x + 1 \;(x\ne1), \qquad \frac{\sqrt{x+1}-1}{x} = \frac{1}{\sqrt{x+1}+1} \;(x\ne0), \qquad \lim(f\cdot g) = \lim f\cdot\lim g \]
- Two functions that agree for all x near a except x = a have the same limit at a.
In code: compute both limits with SymPy, check the simplified forms agree with the originals away from the hole, and evaluate a few more limits exactly, including one-sided and infinite ones.
:::

Predict before running: what is the limit of (x³ − 8)/(x − 2) as x → 2?

```python type
x = sp.symbols("x")
cases = [((x ** 2 - 1) / (x - 1), 1), ((sp.sqrt(x + 1) - 1) / x, 0), ((x ** 3 - 8) / (x - 2), 2), (sp.sin(3 * x) / x, 0), ((1 + x) ** (1 / x), 0)]
for expr, a in cases:
    print(f"lim x->{a} of {expr}  =  {sp.limit(expr, x, a)}")
print("factored form of the first:", sp.factor(x ** 2 - 1), " cancelled:", sp.cancel((x ** 2 - 1) / (x - 1)))
print("second minus its rationalised form 1/(sqrt(x+1)+1) simplifies to:", sp.simplify((sp.sqrt(x + 1) - 1) / x - 1 / (sp.sqrt(x + 1) + 1)))
print("one-sided: 1/x from the right", sp.limit(1 / x, x, 0, "+"), " from the left", sp.limit(1 / x, x, 0, "-"))
```

```output
lim x->1 of (x**2 - 1)/(x - 1)  =  2
lim x->0 of (sqrt(x + 1) - 1)/x  =  1/2
lim x->2 of (x**3 - 8)/(x - 2)  =  12
lim x->0 of sin(3*x)/x  =  3
lim x->0 of (x + 1)**(1/x)  =  E
factored form of the first: (x - 1)*(x + 1)  cancelled: x + 1
second minus its rationalised form 1/(sqrt(x+1)+1) simplifies to: 0
one-sided: 1/x from the right oo  from the left -oo
```

SymPy confirms the hand calculations: 2 for the factored example and ½ for the rationalised one, and the difference between the second expression and its rationalised form simplifies to 0, so they agree everywhere except the hole. The cube example factors as (x − 2)(x² + 2x + 4), so its limit is 4 + 4 + 4 = 12. sin(3x)/x tends to 3, by rewriting it as 3 · sin(3x)/(3x). (1 + x)^{1/x} tends to e, one of the classic definitions of e. And 1/x has one-sided limits +∞ from the right and −∞ from the left.

::: challenge Estimate a two-sided limit [easy]
Write `numeric_limit(f, a, tol=1e-3)` that evaluates f at a + h and a − h for h = 10⁻⁵ and returns the average of the two values, rounded to 6 decimal places. Raise `ValueError` if the left and right values differ by more than `tol`, because then the one-sided limits seem to disagree. (Smaller h is not better: below about 10⁻⁸, rounding errors take over, as section 1 showed.)
```python starter
def numeric_limit(f, a, tol=1e-3):
    h = 1e-5
    return round(f(a + h), 6)
```
```python solution
def numeric_limit(f, a, tol=1e-3):
    h = 1e-5
    left, right = f(a - h), f(a + h)
    if abs(left - right) > tol:
        raise ValueError("one-sided values disagree")
    return round((left + right) / 2, 6)
```
```python test
assert numeric_limit(lambda t: math.sin(t) / t, 0) == 1.0, "sin(x)/x tends to 1."
assert numeric_limit(lambda t: (t ** 2 - 1) / (t - 1), 1) == 2.0, "Average the left and right values: each alone is off by h."
assert numeric_limit(lambda t: (math.sqrt(t + 1) - 1) / t, 0) == 0.5, "The rationalising example."
try:
    numeric_limit(lambda t: math.copysign(1, t), 0)
except ValueError:
    pass
else:
    assert False, "sign(x) jumps: the left and right values disagree."
"SUCCESS: You estimated a limit from both sides and checked they agree."
```
Hint: For (x² − 1)/(x − 1) the right value at h is 2 + h and the left is 2 − h, so their average is exactly 2. Compare left and right before averaging.
:::

## 5. Limits at infinity and growth rates

A limit as x → ∞ asks what f(x) settles towards as x grows without bound. For a ratio of polynomials, only the highest powers matter in the end: (3x² + 5x)/(2x² − 7) → 3/2, because dividing top and bottom by x² leaves terms that vanish. If the top's degree is higher the ratio grows without bound; if lower, it tends to 0. The famous (1 + 1/n)ⁿ → e, the limit behind continuous compound interest from [exponential change](#/notebook-lab?lesson=math-exponential-change), is a limit at infinity too.

Comparing growth rates is a limit question: f grows faster than g when f/g → ∞. Every exponential beats every power, and every power beats every logarithm: eˣ/x¹⁰⁰ → ∞ and (log x)¹⁰⁰/x → 0, eventually, though "eventually" can be very far out. This ordering is how computer scientists compare algorithms: an n log n sort beats an n² sort for large enough inputs, whatever the constants.

::: math
\[ \lim_{x\to\infty}\frac{a_px^p + \cdots}{b_qx^q + \cdots} = \begin{cases} a_p/b_q & p = q\\ 0 & p < q \\ \pm\infty & p > q\end{cases}, \qquad \lim_{n\to\infty}\Big(1+\frac1n\Big)^n = e, \qquad \log x \ll x^k \ll e^x \]
- $a_p, b_q$: the leading coefficients of the top and bottom polynomials.
In code: evaluate a rational function and (1 + 1/n)ⁿ for growing inputs, find where eˣ overtakes x¹⁰ and where x overtakes (ln x)³, and confirm with SymPy.
:::

Predict before running: e^x is eventually larger than x¹⁰. Is it already larger at x = 20?

```python type
r = lambda t: (3 * t ** 2 + 5 * t) / (2 * t ** 2 - 7)
print("rational function:", [round(r(t), 6) for t in (10, 1e3, 1e6)], " leading-term ratio 3/2 = 1.5")
print("(1 + 1/n)^n:", [round((1 + 1 / n) ** n, 8) for n in (10, 1000, 10 ** 6)], " e =", round(math.e, 8))
x_cross = next(t for t in np.arange(2, 100, 0.01) if math.exp(t) > t ** 10)
print(f"e^x passes x^10 for good at about x = {x_cross:.2f}; at x = 20: e^x = {math.exp(20):.3g}, x^10 = {20 ** 10:.3g}")
x2_cross = next(t for t in np.arange(10, 1e5, 1.0) if t > math.log(t) ** 3)
print(f"x passes (ln x)^3 for good at about x = {x2_cross:.0f}")
print("SymPy:", sp.limit(sp.exp(x) / x ** 10, x, sp.oo), sp.limit(sp.log(x) ** 3 / x, x, sp.oo), sp.limit((3 * x ** 2 + 5 * x) / (2 * x ** 2 - 7), x, sp.oo))
```

```output
rational function: [1.813472, 1.502505, 1.500003]  leading-term ratio 3/2 = 1.5
(1 + 1/n)^n: [2.59374246, 2.71692393, 2.71828047]  e = 2.71828183
e^x passes x^10 for good at about x = 35.78; at x = 20: e^x = 4.85e+08, x^10 = 1.02e+13
x passes (ln x)^3 for good at about x = 94
SymPy: oo 0 3/2
```

The rational function settles on 1.5, the ratio of leading coefficients, and (1 + 1/n)ⁿ creeps towards e, though slowly: a million steps still leave the sixth decimal place wrong. At x = 20, x¹⁰ is still much larger than eˣ, about 10¹³ against 5 × 10⁸; the exponential only passes it for good near x = 35.8. Similarly x passes (ln x)³ for good only around x = 94, after the logarithm's slow start. SymPy confirms the limits: ∞, 0 and 3/2.

## Reference: limits

- lim_{x→a} f(x) = L: f(x) as close to L as you like for x close enough to a, ignoring x = a itself.
- ε–δ: for every ε > 0 there is a δ > 0 with 0 < |x − a| < δ ⇒ |f(x) − L| < ε.
- Failure modes: jump (one-sided limits differ), blow-up (unbounded), oscillation (no settling); a table cannot rule them out.
- Remove 0/0 by factoring, rationalising, or known limits such as sin x / x → 1; check with `sp.limit`.
- Tables of values break down near cancellation; rewrite formulas or stop before rounding dominates.
- At infinity, leading terms decide rational functions; log ≪ power ≪ exponential.

As a transfer task, estimate lim_{x→0} (eˣ − 1 − x)/x² numerically with a table, notice where rounding spoils it, compute it with SymPy, and then explain the answer using the first terms of eˣ = 1 + x + x²/2 + …. The next lesson uses limits to define the property behind smooth graphs: continuity.
