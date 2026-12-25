# The definite integral

A drone flies forward and back along a line. Its velocity log says where it ended up and how far it travelled, two different numbers, and both are integrals. A wind turbine's power curve over a day gives its energy in kilowatt-hours; the area between a supply curve and a price gives an economist's surplus; the region between two curves gives the material in a machined part. The **definite integral** ∫ₐᵇ f(x) dx turns all of these into one calculation: the limit of the Riemann sums from [the last lesson](#/notebook-lab?lesson=math-riemann-sums), read as a signed area.

This lesson treats the integral as an object with rules of its own: signed area and net change, the properties that let you split, combine and simplify integrals (including symmetry), bounding an integral that has no formula, computing integrals reliably with an adaptive library routine and knowing when it struggles, and areas between curves that cross.

Prerequisites: [Riemann sums](#/notebook-lab?lesson=math-riemann-sums) and [continuity](#/notebook-lab?lesson=math-continuity). Run the demos in order: the first one imports the libraries the rest use.

## 1. Signed area and net change

Where f is positive, the rectangles of a Riemann sum have positive height, and where it is negative, negative height. So ∫ₐᵇ f(x) dx is a **signed area**: area above the axis counts positive, area below counts negative. For a velocity v(t), the integral is the **net change** in position, the displacement. The total distance travelled ignores direction, so it integrates the speed |v(t)| instead. The two agree only if the object never reverses.

The units follow from the rectangles: an integral has the units of f times the units of x. Velocity in m/s integrated over seconds gives metres; power in kW over hours gives kWh; a flow rate in litres per minute over minutes gives litres. Checking units is a quick way to catch an integral set up wrongly.

::: math
\[ \int_a^b f(x)\,dx = \lim_{n\to\infty} \sum_{k=1}^{n} f(x_k^*)\,\Delta x, \qquad \text{displacement} = \int_{t_0}^{t_1} v\,dt, \qquad \text{distance} = \int_{t_0}^{t_1} |v|\,dt \]
In code: for a drone with v(t) = t² − 5t + 4 m/s over 0 ≤ t ≤ 5 s, compute displacement and distance with `scipy.integrate.quad`, and shade the positive and negative areas.
:::

Predict before running: is the drone's total distance larger or smaller than the size of its displacement, and why?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import quad
from scipy.optimize import brentq

v = lambda t: t ** 2 - 5 * t + 4
disp, _ = quad(v, 0, 5)
dist, _ = quad(lambda t: abs(v(t)), 0, 5, points=[1, 4])
print(f"displacement {disp:.4f} m, distance {dist:.4f} m")
for lo, hi in ((0, 1), (1, 4), (4, 5)):
    print(f"  on [{lo}, {hi}]: integral {quad(v, lo, hi)[0]:+.4f} m")
ts = np.linspace(0, 5, 400)
plt.plot(ts, v(ts), color="black")
plt.fill_between(ts, v(ts), where=v(ts) > 0, alpha=0.4, label="forward")
plt.fill_between(ts, v(ts), where=v(ts) < 0, alpha=0.4, label="backward")
plt.axhline(0, color="gray"); plt.xlabel("t (s)"); plt.ylabel("v (m/s)"); plt.legend(); plt.show()
```

```output
displacement -0.8333 m, distance 8.1667 m
  on [0, 1]: integral +1.8333 m
  on [1, 4]: integral -4.5000 m
  on [4, 5]: integral +1.8333 m
```

The velocity is negative between t = 1 and t = 4, so the drone flies forward 1.83 m, back 4.5 m, then forward 1.83 m again. The displacement adds these with signs: it ends about 0.83 m behind its start. The distance adds their sizes: about 8.17 m. Passing the turning points t = 1 and t = 4 to `quad` as `points` tells it where |v| has corners, which helps it stay accurate there.

::: challenge Displacement and distance [easy]
Write `displacement_and_distance(v, a, b, n=100000)` returning a pair: the integral of v and the integral of |v| over [a, b], each by a midpoint sum with n strips.
```python starter
def displacement_and_distance(v, a, b, n=100000):
    h = (b - a) / n
    mids = a + (np.arange(n) + 0.5) * h
    total = np.sum(v(mids)) * h
    return total, total
```
```python solution
def displacement_and_distance(v, a, b, n=100000):
    h = (b - a) / n
    mids = a + (np.arange(n) + 0.5) * h
    vals = v(mids)
    return np.sum(vals) * h, np.sum(np.abs(vals)) * h
```
```python test
_d, _s = displacement_and_distance(np.cos, 0, 2 * math.pi)
assert abs(_d) < 1e-8 and abs(_s - 4) < 1e-6, "cos over a full period: back where it started, but it travelled 4."
_d, _s = displacement_and_distance(lambda t: t ** 2 - 5 * t + 4, 0, 5)
assert abs(_d + 5 / 6) < 1e-6 and abs(_s - 49 / 6) < 1e-6, "The drone: 5/6 m backwards net, 49/6 m travelled."
"SUCCESS: You separated net change from total distance."
```
Hint: Distance uses the size of the velocity: take `np.abs` of the sampled values before summing.
:::

## 2. The rules of integrals

Because integrals are limits of sums, they inherit the rules of sums. They are **linear**: ∫(αf + βg) = α∫f + β∫g. They are **additive** over intervals: ∫ₐᶜ = ∫ₐᵇ + ∫ᵇᶜ, which is how the displacement above split into three pieces. Reversing the limits flips the sign, since Δx becomes negative, and ∫ₐᵃ = 0. And integrals **preserve order**: if f ≤ g everywhere, then ∫f ≤ ∫g.

Symmetry saves the most work. On an interval [−a, a] symmetric about 0, an **odd** function (f(−x) = −f(x)) has its negative area exactly cancelling its positive area, so its integral is 0 whatever its formula. An **even** function (f(−x) = f(x)) has twice the integral over [0, a]. Every function splits into an even part ½(f(x) + f(−x)) and an odd part ½(f(x) − f(−x)), so on a symmetric interval only the even part counts. Physicists use this constantly, for example to see that an alternating current with no direct component averages to zero.

::: math
\[ \int_a^b (\alpha f + \beta g) = \alpha\int_a^b f + \beta\int_a^b g, \qquad \int_a^c f = \int_a^b f + \int_b^c f, \qquad \int_b^a f = -\int_a^b f \]
\[ f \text{ odd}: \int_{-a}^{a} f = 0, \qquad f \text{ even}: \int_{-a}^{a} f = 2\int_0^a f, \qquad \int_{-a}^{a} f = \int_0^a \big(f(x) + f(-x)\big)\,dx \]
In code: check linearity, additivity and reversal numerically, then integrate the odd function x³cos x and the even function x² cos x over [−2, 2].
:::

Predict before running: what is ∫₋₂² x³ cos x dx?

```python type
f = lambda t: math.exp(-t) * math.sin(3 * t)
g = lambda t: t ** 2
I = lambda fn, a, b: quad(fn, a, b)[0]
print(f"linearity: {I(lambda t: 2 * f(t) - 3 * g(t), 0, 2):.10f} vs {2 * I(f, 0, 2) - 3 * I(g, 0, 2):.10f}")
print(f"additivity: {I(f, 0, 3):.10f} vs {I(f, 0, 1.2) + I(f, 1.2, 3):.10f}")
print(f"reversal: {I(f, 3, 0):.10f} vs {-I(f, 0, 3):.10f}")
odd = lambda t: t ** 3 * math.cos(t)
even = lambda t: t ** 2 * math.cos(t)
print(f"odd x^3 cos x on [-2, 2]: {I(odd, -2, 2):.2e}; over [0, 2] alone: {I(odd, 0, 2):.4f}")
print(f"even x^2 cos x on [-2, 2]: {I(even, -2, 2):.6f}; twice over [0, 2]: {2 * I(even, 0, 2):.6f}")
```

```output
linearity: -7.4704039955 vs -7.4704039955
additivity: 0.3115569343 vs 0.3115569343
reversal: -0.3115569343 vs -0.3115569343
odd x^3 cos x on [-2, 2]: 0.00e+00; over [0, 2] alone: -0.1341
even x^2 cos x on [-2, 2]: 0.308015; twice over [0, 2]: 0.308015
```

Linearity, additivity and reversal hold to ten digits, the limit of the numerical integration. The odd function's integral over [−2, 2] is zero up to rounding, even though its signed area over [0, 2] alone is about −0.13; the even function's integral is exactly twice its integral over [0, 2].

::: challenge Integrate using symmetry [medium]
Write `symmetric_integral(f, a)` returning ∫₋ₐᵃ f(x) dx while calling `quad` **only on [0, a]**. It must work for any f, not only even ones: integrate the even part.
```python starter
def symmetric_integral(f, a):
    return 2 * quad(f, 0, a)[0]
```
```python solution
def symmetric_integral(f, a):
    return quad(lambda t: f(t) + f(-t), 0, a)[0]
```
```python test
assert abs(symmetric_integral(lambda t: t ** 2, 1) - 2 / 3) < 1e-12, "An even function: twice the right half."
assert abs(symmetric_integral(lambda t: t ** 3 + t, 2)) < 1e-12, "An odd function integrates to 0 on a symmetric interval."
assert abs(symmetric_integral(math.exp, 1) - 2 * math.sinh(1)) < 1e-12, "e^x is neither: only its even part, cosh x, contributes."
assert "quad(" in _source and "-a" not in _source.replace(" ", ""), "Use quad on [0, a] only."
"SUCCESS: You used the even part to integrate over a symmetric interval."
```
Hint: Over [−a, a], the left half equals ∫₀ᵃ f(−x) dx after reflecting. Add the two halves inside one integral over [0, a].
:::

## 3. Bounding an integral with no formula

Many integrals have no formula in terms of familiar functions. The most important is ∫ e^{−x²} dx, the bell curve behind the normal distribution. The order rule still gives guaranteed bounds: find simpler functions above and below the integrand, and integrate those. The crudest version uses only the smallest and largest values, m(b − a) ≤ ∫ₐᵇ f ≤ M(b − a). Better comparisons squeeze much tighter.

For 0 ≤ x ≤ 1, the inequality eᵘ ≥ 1 + u gives e^{−x²} ≥ 1 − x², and also e^{x²} ≥ 1 + x², that is, e^{−x²} ≤ 1/(1 + x²). Integrating both bounds gives ⅔ ≤ ∫₀¹ e^{−x²} dx ≤ π/4, so the integral lies between 0.667 and 0.785 without computing it. Statisticians define the **error function** erf(x) = (2/√π)∫₀ˣ e^{−t²} dt precisely because the integral has no simpler form, and libraries compute it to full precision.

::: math
\[ m(b - a) \le \int_a^b f \le M(b - a), \qquad 1 - x^2 \le e^{-x^2} \le \frac{1}{1 + x^2} \;\Rightarrow\; \frac23 \le \int_0^1 e^{-x^2}\,dx \le \frac\pi4 \]
In code: print the crude bounds, the comparison bounds and the true value from `quad` and from `math.erf`, and plot the three functions.
:::

Predict before running: is the true value nearer the lower bound ⅔ or the upper bound π/4?

```python type
bell = lambda t: math.exp(-t * t)
true_val = quad(bell, 0, 1)[0]
print(f"crude bounds: {bell(1):.4f} <= I <= {bell(0):.4f}")
print(f"comparison bounds: {2 / 3:.4f} <= I <= {math.pi / 4:.4f}")
print(f"quad: {true_val:.10f}, from erf: {math.sqrt(math.pi) / 2 * math.erf(1):.10f}")
xs = np.linspace(0, 1, 200)
plt.plot(xs, 1 - xs ** 2, label="1 - x^2 (below)")
plt.plot(xs, np.exp(-xs ** 2), label="exp(-x^2)", lw=2)
plt.plot(xs, 1 / (1 + xs ** 2), label="1/(1 + x^2) (above)")
plt.legend(); plt.show()
```

```output
crude bounds: 0.3679 <= I <= 1.0000
comparison bounds: 0.6667 <= I <= 0.7854
quad: 0.7468241328, from erf: 0.7468241328
```

The crude bounds only say the value is between 0.37 and 1. The comparisons narrow it to between 0.667 and 0.785, and the true value is 0.7468, nearer the upper bound, because 1/(1 + x²) hugs the bell curve more closely than 1 − x² does, as the plot shows. `quad` and the error function agree to all ten printed digits.

## 4. Computing integrals reliably, and when the computer struggles

Library routines such as `scipy.integrate.quad` do not use equal strips. They apply a high-accuracy rule on an interval, estimate the error by comparing with a second rule, and split only the sub-intervals where the estimate is too large: **adaptive integration**. They return both a value and an error estimate, which you should read rather than ignore. For smooth functions they reach full precision with a few dozen evaluations.

They can still be fooled. A jump or a corner inside the interval forces many splits; telling the routine where it is, with `points=`, fixes that. A function that oscillates faster and faster, like sin(1/x) near 0, has infinitely many wiggles, and the routine runs out of its subdivision limit, giving a warning and a large error estimate. A narrow spike can be missed completely if no sample lands near it, and then the routine is confidently wrong. The cure for all three is to know your integrand: plot it first.

::: math
\[ \text{adaptive: split } [a, b] \text{ where } |\text{rule}_1 - \text{rule}_2| > \text{tolerance}, \qquad \texttt{quad}(f, a, b) \to (\text{value}, \text{error estimate}) \]
In code: integrate a smooth function, a step with and without `points=`, sin(1/x) on [0.001, 1], and a narrow Gaussian spike centred at 7.3 on [0, 100] with two different hints, printing the values, error estimates and number of evaluations.
:::

Predict before running: for a spike of width 0.01 hidden in [0, 100], will `quad` find its area of about 0.0177?

```python type
import warnings
cases = [
    ("smooth e^-x sin 3x on [0, 3]", lambda t: math.exp(-t) * math.sin(3 * t), 0, 3, None),
    ("step at 0.37, no hint", lambda t: 1.0 if t > 0.37 else 0.0, 0, 1, None),
    ("step at 0.37, points=[0.37]", lambda t: 1.0 if t > 0.37 else 0.0, 0, 1, [0.37]),
    ("sin(1/x) on [0.001, 1]", lambda t: math.sin(1 / t), 0.001, 1, None),
    ("spike at 7.3 on [0, 100]", lambda t: math.exp(-((t - 7.3) / 0.01) ** 2), 0, 100, None),
    ("spike, points=[7.3]", lambda t: math.exp(-((t - 7.3) / 0.01) ** 2), 0, 100, [7.3]),
    ("spike, points=[7.25, 7.35]", lambda t: math.exp(-((t - 7.3) / 0.01) ** 2), 0, 100, [7.25, 7.35]),
]
for name, fn, a, b, pts in cases:
    with warnings.catch_warnings(record=True) as w:
        warnings.simplefilter("always")
        val, err, info = quad(fn, a, b, points=pts, full_output=1)[:3]
    flag = " WARNING" if w else ""
    print(f"{name:30s}: value {val:.8f}, error estimate {err:.1e}, evaluations {info['neval']}{flag}")
print(f"true spike area 0.01 * sqrt(pi) = {0.01 * math.sqrt(math.pi):.8f}")
```

```output
smooth e^-x sin 3x on [0, 3]  : value 0.31155693, error estimate 1.3e-13, evaluations 21
step at 0.37, no hint         : value 0.63000000, error estimate 1.1e-08, evaluations 987
step at 0.37, points=[0.37]   : value 0.63000000, error estimate 7.0e-15, evaluations 42
sin(1/x) on [0.001, 1]        : value 0.50446615, error estimate 3.1e-04, evaluations 2079
spike at 7.3 on [0, 100]      : value 0.00000000, error estimate 0.0e+00, evaluations 21
spike, points=[7.3]           : value 0.00886227, error estimate 5.8e-14, evaluations 420
spike, points=[7.25, 7.35]    : value 0.01772454, error estimate 9.0e-09, evaluations 231
true spike area 0.01 * sqrt(pi) = 0.01772454
```

The smooth integral costs 21 evaluations with an error estimate near 10⁻¹⁴. The step without a hint needs nearly a thousand evaluations to close in on the jump; with the hint, two pieces of 21 evaluations each give the exact 0.63. On sin(1/x) the routine needs over two thousand evaluations, and its error estimate, about 3 × 10⁻⁴, is ten orders of magnitude worse than for the smooth function: a signal not to trust the last digits. The spike is the dangerous case. Without a hint `quad` reports an area of zero with an error estimate of zero, because none of its 21 sample points landed within the spike's width. Hinting only at the centre, 7.3, finds exactly half the area: the left piece catches the left half, but the long right piece [7.3, 100] never samples close enough to its own endpoint to see the right half. Fencing the spike in with two points, 7.25 and 7.35, gives the full 0.0177245, which is 0.01√π. Even good software needs to be told what the function looks like.

## 5. Area between curves

The area between two curves y = f(x) and y = g(x) over [a, b] is ∫ₐᵇ |f(x) − g(x)| dx: thin vertical strips whose height is the gap between the curves. When one curve stays on top, the absolute value can be dropped. When the curves cross, the top and bottom swap, and integrating f − g without the absolute value lets the pieces cancel, the same mistake as confusing displacement with distance. The reliable method is to find the crossing points, which split the interval into pieces with a fixed top curve, and add the size of the integral on each piece.

Engineers compute exactly this for the cross-section of a part bounded by two profiles; economists for the surplus between a demand curve and a price; statisticians for the overlap of two distributions. The crossings usually need a root finder, as in [Newton's method](#/notebook-lab?lesson=math-newtons-method).

::: math
\[ A = \int_a^b |f(x) - g(x)|\,dx = \sum_{\text{pieces}} \left|\int_{c_i}^{c_{i+1}} \big(f(x) - g(x)\big)\,dx\right|, \qquad f(c_i) = g(c_i) \]
In code: find where cos x crosses x²/2 − 0.3 with `brentq`, compute the enclosed area, then compare ∫|sin − cos| over [0, π] with the cancelling ∫(sin − cos).
:::

Predict before running: on [0, π], is ∫(sin x − cos x) dx equal to the area between the two curves?

```python type
top = math.cos
bottom = lambda t: t * t / 2 - 0.3
c = brentq(lambda t: top(t) - bottom(t), 0, 2)
area, _ = quad(lambda t: top(t) - bottom(t), -c, c)
print(f"cos x and x^2/2 - 0.3 cross at x = +-{c:.6f}; enclosed area {area:.6f}")
diff = lambda t: math.sin(t) - math.cos(t)
signed, _ = quad(diff, 0, math.pi)
pieces = [0, math.pi / 4, math.pi]
true_area = sum(abs(quad(diff, pieces[i], pieces[i + 1])[0]) for i in range(2))
print(f"integral of sin - cos on [0, pi]: {signed:.6f};  area between them: {true_area:.6f}  (2 sqrt 2 = {2 * math.sqrt(2):.6f})")
xs = np.linspace(-1.6, 1.6, 300)
plt.plot(xs, np.cos(xs), label="cos x"); plt.plot(xs, xs ** 2 / 2 - 0.3, label="x^2/2 - 0.3")
xin = np.linspace(-c, c, 200)
plt.fill_between(xin, np.cos(xin), xin ** 2 / 2 - 0.3, alpha=0.3); plt.legend(); plt.show()
```

```output
cos x and x^2/2 - 0.3 cross at x = +-1.172725; enclosed area 2.009646
integral of sin - cos on [0, pi]: 2.000000;  area between them: 2.828427  (2 sqrt 2 = 2.828427)
```

The curves cross at x ≈ ±1.17, and because both are even functions, a single root search gives both. The enclosed area is about 2.01. On [0, π] the signed integral of sin − cos is 2, but the area between the curves is 2√2 ≈ 2.83: the piece before the crossing at π/4, where cos is on top, was subtracted instead of added.

::: challenge Area between crossing curves [medium]
Write `area_between(f, g, a, b)` returning ∫ₐᵇ |f − g| dx accurately (error below 1e-9) for smooth f and g. Find the crossings by checking the sign of f − g on `np.linspace(a, b, 2001)` and refining each sign change with `brentq`, then add the absolute values of `quad` over the pieces.
```python starter
def area_between(f, g, a, b):
    return abs(quad(lambda t: f(t) - g(t), a, b)[0])
```
```python solution
def area_between(f, g, a, b):
    h = lambda t: f(t) - g(t)
    xs = np.linspace(a, b, 2001)
    hs = [h(t) for t in xs]
    cuts = [a]
    for i in range(len(xs) - 1):
        if hs[i] == 0 and i > 0:
            cuts.append(xs[i])
        elif hs[i] * hs[i + 1] < 0:
            cuts.append(brentq(h, xs[i], xs[i + 1]))
    cuts.append(b)
    return sum(abs(quad(h, cuts[i], cuts[i + 1])[0]) for i in range(len(cuts) - 1))
```
```python test
assert abs(area_between(math.sin, math.cos, 0, math.pi) - 2 * math.sqrt(2)) < 1e-9, "sin and cos cross at pi/4: the area is 2 sqrt 2."
assert abs(area_between(lambda t: t, lambda t: t ** 3, -1, 1) - 0.5) < 1e-9, "x and x^3 cross three times on [-1, 1]: area 1/2."
assert abs(area_between(lambda t: t * t + 1, lambda t: 0.0, 0, 2) - 14 / 3) < 1e-9, "No crossing: the ordinary integral."
"SUCCESS: You found the crossings and added the pieces' areas."
```
Hint: Collect the cut points a, every crossing, and b in order. On each piece the sign of f − g is fixed, so |∫(f − g)| over the piece is its area.
:::

## Reference: the definite integral

- ∫ₐᵇ f dx: limit of Riemann sums; signed area; units of f × units of x.
- Displacement ∫v dt versus distance ∫|v| dt.
- Linear, additive over intervals, ∫ᵇₐ = −∫ₐᵇ, order-preserving.
- Odd f: ∫₋ₐᵃ f = 0; even f: 2∫₀ᵃ f; in general ∫₀ᵃ (f(x) + f(−x)) dx.
- Bounds by comparison: m(b − a) ≤ ∫ f ≤ M(b − a), or integrate simpler functions above and below.
- Adaptive `quad` returns a value and an error estimate; give `points=` at jumps, corners and spikes; plot first.
- Area between curves: ∫|f − g|, split at the crossings.

As a transfer task, a solar panel's power on a clear day is modelled by P(t) = 4 sin(π(t − 6)/12) kW for 6 ≤ t ≤ 18 and zero otherwise, while the house uses a steady 1.5 kW. Find the times when the panel produces more than the house uses, the energy exported to the grid, the energy bought from it over the 24 hours, and check that their difference equals the net integral of P − 1.5 over the day. The next lesson connects integrals to derivatives and makes most of them easy: the fundamental theorem of calculus.
