# Optimisation with derivatives

At the top of a hill the ground is level, and so is the bottom of a valley. That simple fact turns "find the best" into "solve f′(x) = 0", and it is behind some surprising results: the law of refraction for light follows from asking which path is fastest, and a warehouse's best order size comes from one derivative. The derivative test alone is not enough, though. The best answer can lie on a boundary, where the slope is not zero. A zero slope can belong to a maximum, a minimum or neither. And some objectives have corners where the derivative does not exist at all.

[Finding the best](#/notebook-lab?lesson=math-finding-the-best) introduced optimisation with a can of fixed volume, golden-section search and a first look at boundaries. This lesson makes the method systematic: the closed-interval method, the first and second derivative tests and where each fails, Fermat's principle and Snell's law, why near an optimum small mistakes cost very little, and how to minimise objectives with corners.

Prerequisites: [the derivative and its basic rules](#/notebook-lab?lesson=math-derivative-rules), [higher derivatives](#/notebook-lab?lesson=math-higher-derivatives) and [linear approximation](#/notebook-lab?lesson=math-linear-approximation). Run the demos in order: the first one imports the libraries the rest use.

## 1. The closed-interval method

A continuous function on a closed interval [a, b] always has a largest and a smallest value there (the **extreme value theorem**). Each one occurs either at an interior point where f′ = 0 (a **critical point**), at an interior point where f′ does not exist, or at an endpoint. So the method is a short list: find the critical points inside the interval, add the two endpoints, evaluate f at every candidate, and pick the largest or smallest. No sign charts are needed, because every possible winner is on the list.

A classic example is an open box made from a 30 cm × 20 cm sheet by cutting a square of side x from each corner and folding up the sides. The volume is V(x) = x(30 − 2x)(20 − 2x), and x must lie in [0, 10]. At both ends the volume is zero, so the maximum is at a critical point. If the cutting machine can only cut squares up to 3 cm, the interval becomes [0, 3], the critical point falls outside it, and the best box is at the endpoint x = 3, where V′ is not zero at all.

::: math
\[ V(x) = x(30 - 2x)(20 - 2x), \qquad V'(x) = 12x^2 - 200x + 600, \qquad \text{candidates: } \{x : V'(x) = 0,\ a < x < b\} \cup \{a, b\} \]
- On a closed interval, compare f at the critical points inside and at both endpoints.
In code: solve V′ = 0 with SymPy, keep the roots inside the interval, evaluate V at every candidate on [0, 10] and on [0, 3], and plot V.
:::

Predict before running: on [0, 3], is the best cut at a point where V′ = 0?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

x = sp.symbols("x")
V = x * (30 - 2 * x) * (20 - 2 * x)
dV = sp.expand(sp.diff(V, x))
crit = [float(r) for r in sp.solve(dV, x)]
print("V'(x) =", dV, " critical points:", [round(c, 4) for c in crit])
fV = sp.lambdify(x, V)
for a, b in ((0, 10), (0, 3)):
    cands = [a, b] + [c for c in crit if a < c < b]
    best = max(cands, key=fV)
    print(f"interval [{a}, {b}]: candidates {[round(c, 3) for c in cands]}, best x = {best:.4f}, V = {fV(best):.2f} cm^3, V' there = {float(dV.subs(x, best)):.2f}")
xs = np.linspace(0, 10, 400)
plt.plot(xs, fV(xs)); plt.axvline(3, ls="--", color="gray")
plt.xlabel("cut x (cm)"); plt.ylabel("volume (cm^3)"); plt.show()
```

```output
V'(x) = 12*x**2 - 200*x + 600  critical points: [3.9237, 12.7429]
interval [0, 10]: candidates [0, 10, 3.924], best x = 3.9237, V = 1056.31 cm^3, V' there = 0.00
interval [0, 3]: candidates [0, 3], best x = 3.0000, V = 1008.00 cm^3, V' there = 108.00
```

On [0, 10] the critical point x ≈ 3.92 cm gives the largest box, about 1056 cm³; the other root of V′, near 12.7, lies outside the interval, where one side would be negative, so it is discarded. On [0, 3] there is no critical point inside, and the best is the endpoint x = 3 with 1008 cm³, where V′ = 108: the volume is still rising when the machine's limit stops it. The derivative test alone would have missed this answer.

::: challenge Best on a closed interval [easy]
Write `best_on_interval(f, critical, a, b)` that returns the x giving the **largest** value of f on [a, b]. `critical` lists the points where f′ = 0, some of which may lie outside the interval.
```python starter
def best_on_interval(f, critical, a, b):
    return max(critical, key=f)
```
```python solution
def best_on_interval(f, critical, a, b):
    cands = [a, b] + [c for c in critical if a <= c <= b]
    return max(cands, key=f)
```
```python test
_f = lambda t: -(t - 5) ** 2
assert abs(best_on_interval(_f, [5], 0, 3) - 3) < 1e-12, "The critical point 5 lies outside [0, 3]: the best is the endpoint 3."
assert abs(best_on_interval(_f, [5], 0, 10) - 5) < 1e-12, "On [0, 10] the critical point wins."
_g = lambda t: t ** 3 - 3 * t
assert abs(best_on_interval(_g, [-1, 1], -2, 3) - 3) < 1e-12, "The local maximum at -1 gives 2, but the endpoint 3 gives 18."
"SUCCESS: You compared critical points and endpoints."
```
Hint: Build one list of candidates: both endpoints plus the critical points that lie in [a, b]. Then take the one with the largest f.
:::

## 2. Classifying critical points

A zero derivative only says the tangent is level. The **first derivative test** looks at the sign of f′ on either side: from + to − is a local maximum, from − to + a local minimum, and no sign change means neither (the graph pauses and carries on). The **second derivative test** is quicker: at a critical point, f″ < 0 gives a maximum and f″ > 0 a minimum, because the graph bends down or up there. But when f″ = 0 the second test says nothing, and the first test has to decide.

The polynomial f(x) = 3x⁵ − 5x³ shows all three outcomes. Its derivative 15x²(x² − 1) is zero at −1, 0 and 1. At ±1 the second derivative settles the question. At 0 both f′ and f″ are zero; the first derivative is negative on both sides (the factor x² does not change sign), so the graph keeps falling through a level point, like x³.

::: math
\[ f(x) = 3x^5 - 5x^3, \qquad f'(x) = 15x^2(x^2 - 1), \qquad f''(x) = 60x^3 - 30x \]
- First test: sign of f′ just left and right. Second test: sign of f″ at the point; inconclusive if f″ = 0.
In code: at each critical point, print f″ and the signs of f′ at x ± 0.01, and classify by both tests.
:::

Predict before running: is x = 0 a maximum, a minimum or neither?

```python type
f = 3 * x ** 5 - 5 * x ** 3
f1, f2 = sp.diff(f, x), sp.diff(f, x, 2)
F1 = sp.lambdify(x, f1)
for c in sorted(float(r) for r in sp.solve(f1, x)):
    left, right = np.sign(F1(c - 0.01)), np.sign(F1(c + 0.01))
    second = float(f2.subs(x, c))
    first_test = {(1, -1): "maximum", (-1, 1): "minimum"}.get((left, right), "neither")
    second_test = "maximum" if second < 0 else "minimum" if second > 0 else "inconclusive"
    print(f"x = {c:+.0f}: f = {float(f.subs(x, c)):+.0f}, f'' = {second:+.0f}, f' signs {int(left):+d} -> {int(right):+d}; first test: {first_test}, second test: {second_test}")
```

```output
x = -1: f = +2, f'' = -30, f' signs +1 -> -1; first test: maximum, second test: maximum
x = +0: f = +0, f'' = +0, f' signs -1 -> -1; first test: neither, second test: inconclusive
x = +1: f = -2, f'' = +30, f' signs -1 -> +1; first test: minimum, second test: minimum
```

At x = −1, f″ = −30 and f′ goes from + to −, a local maximum with f = 2. At x = 1, f″ = 30 and f′ goes from − to +, a local minimum with f = −2. At x = 0 the second test is inconclusive, and the first test shows f′ negative on both sides: neither, a level pause on the way down. "Local" matters too: f grows without bound as x grows, so the local maximum at −1 is not the largest value on any interval that reaches beyond x ≈ 1.29.

## 3. Fermat's principle: the fastest path and Snell's law

A lifeguard on the beach sees a swimmer in trouble, further along the shore and out in the sea. Running is faster than swimming, so the straight line is not the quickest route: it pays to run further on sand and swim less. Where should the lifeguard enter the water? Put the shoreline on the x-axis, the lifeguard a metres up the beach at (0, a) and the swimmer b metres out at (d, −b). Entering at (x, 0) takes total time T(x), and setting T′(x) = 0 gives a striking condition. The two terms of T′ are sin θ₁/v₁ and sin θ₂/v₂, where θ₁ and θ₂ are the angles the two legs make with the line perpendicular to the shore.

That condition, sin θ₁/v₁ = sin θ₂/v₂, is **Snell's law** of refraction. Light follows the same rule because it takes the path of least time between two points (**Fermat's principle**). It travels more slowly in water, with speed c/n for refractive index n ≈ 1.33, so a ray bends towards the perpendicular as it enters water. Every lens, from glasses to cameras, is designed with this law.

::: math
\[ T(x) = \frac{\sqrt{a^2 + x^2}}{v_1} + \frac{\sqrt{b^2 + (d - x)^2}}{v_2}, \qquad T'(x) = \frac{\sin\theta_1}{v_1} - \frac{\sin\theta_2}{v_2} = 0 \]
- T is convex (T″ > 0), so its only critical point is the global minimum.
In code: for a = 20 m, b = 30 m, d = 60 m, running 7 m/s and swimming 1.5 m/s, find the root of T′ with `brentq`, compare times with the straight line, and check Snell's law.
:::

Predict before running: how much time does the best route save compared with the straight line?

```python type
from scipy.optimize import brentq

a, b, d, v1, v2 = 20.0, 30.0, 60.0, 7.0, 1.5
T = lambda s: math.hypot(a, s) / v1 + math.hypot(b, d - s) / v2
dT = lambda s: s / (v1 * math.hypot(a, s)) - (d - s) / (v2 * math.hypot(b, d - s))
xb = brentq(dT, 0, d)
xs_straight = d * a / (a + b)
sin1, sin2 = xb / math.hypot(a, xb), (d - xb) / math.hypot(b, d - xb)
print(f"straight line: enter at x = {xs_straight:.2f} m, time {T(xs_straight):.2f} s")
print(f"fastest route: enter at x = {xb:.2f} m, time {T(xb):.2f} s, saving {T(xs_straight) - T(xb):.2f} s")
print(f"Snell check: sin(theta1)/v1 = {sin1 / v1:.6f}, sin(theta2)/v2 = {sin2 / v2:.6f}")
print(f"angles: running {math.degrees(math.asin(sin1)):.1f} deg, swimming {math.degrees(math.asin(sin2)):.1f} deg from the perpendicular")
theta_air = math.radians(40)
theta_water = math.asin(math.sin(theta_air) / 1.33)
print(f"light entering water at 40 deg bends to {math.degrees(theta_water):.1f} deg")
```

```output
straight line: enter at x = 24.00 m, time 35.70 s
fastest route: enter at x = 53.85 m, time 28.62 s, saving 7.08 s
Snell check: sin(theta1)/v1 = 0.133919, sin(theta2)/v2 = 0.133919
angles: running 69.6 deg, swimming 11.6 deg from the perpendicular
light entering water at 40 deg bends to 28.9 deg
```

The straight line enters the water at x = 24 m and takes about 35.7 s. The fastest route runs to x ≈ 53.9 m first, almost level with the swimmer, and takes about 28.6 s, seven seconds less, which can matter. At the best point the two ratios agree to six digits: the lifeguard obeys Snell's law, running at a steep angle of about 70° from the perpendicular and swimming at only about 12°. Light entering water at 40° bends to about 29°, for the same reason.

::: challenge Where to cross [medium]
Write `crossing_point(a, b, d, v1, v2)` that returns the x in [0, d] minimising the travel time T(x) above, by bisection on T′(x) (60 halvings). T′ is increasing, negative at x = 0 and positive at x = d.
```python starter
def crossing_point(a, b, d, v1, v2):
    return d * a / (a + b)
```
```python solution
def crossing_point(a, b, d, v1, v2):
    dT = lambda s: s / (v1 * math.hypot(a, s)) - (d - s) / (v2 * math.hypot(b, d - s))
    lo, hi = 0.0, d
    for _ in range(60):
        mid = (lo + hi) / 2
        if dT(mid) < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2
```
```python test
assert abs(crossing_point(20, 30, 60, 5, 5) - 24) < 1e-9, "Equal speeds: the straight line is fastest."
_x = crossing_point(10, 15, 40, 6, 2)
_s1, _s2 = _x / math.hypot(10, _x), (40 - _x) / math.hypot(15, 40 - _x)
assert abs(_s1 / 6 - _s2 / 2) < 1e-9, "At the best point, sin(theta1)/v1 = sin(theta2)/v2."
assert 0 < _x < 40, "The crossing lies between the two people."
"SUCCESS: You found the fastest crossing and recovered Snell's law."
```
Hint: Where T′ is negative, moving right still saves time, so the minimum is to the right: set lo = mid. Otherwise set hi = mid.
:::

## 4. Flat near the top: why small mistakes are cheap

At an optimum, f′ = 0, so the linear approximation from [the last lesson](#/notebook-lab?lesson=math-linear-approximation) predicts no change at all. The first change is second order: f(x* + Δ) ≈ f(x*) + ½f″(x*)Δ². Doubling the mistake quadruples the loss, but a small mistake costs almost nothing. This is good news in practice: an optimum computed from rough estimates is usually close to as good as the true one.

A warehouse buying D items a year pays a fixed S for each order and H per item per year to store stock. Ordering Q at a time costs DS/Q a year in orders and HQ/2 in storage (the average stock is Q/2). Setting the derivative to zero gives the **economic order quantity**, Q* = √(2DS/H), which balances the two costs exactly. Ordering 20% more than Q* turns out to cost under 2% extra.

::: math
\[ C(Q) = \frac{DS}{Q} + \frac{HQ}{2}, \qquad C'(Q) = -\frac{DS}{Q^2} + \frac H2 = 0 \;\Longrightarrow\; Q^* = \sqrt{\frac{2DS}{H}}, \qquad C(Q^*) = \sqrt{2DSH} \]
- Near the optimum, C(Q* + Δ) − C(Q*) ≈ ½C″(Q*)Δ²: the loss is quadratic in the mistake.
In code: for D = 12,000 a year, S = £50 and H = £2, compute Q*, the extra cost of ordering 10%, 20% and 50% away from it, and the quadratic prediction.
:::

Predict before running: if the order size is 20% too large, roughly what percentage does the yearly cost rise?

```python type
D, S, H = 12000, 50.0, 2.0
C = lambda q: D * S / q + H * q / 2
q_star = math.sqrt(2 * D * S / H)
c_star = C(q_star)
c2 = 2 * D * S / q_star ** 3
print(f"Q* = {q_star:.1f} items per order, cost {c_star:.2f} per year (order cost {D * S / q_star:.2f}, storage {H * q_star / 2:.2f})")
for k in (0.5, 0.8, 0.9, 1.1, 1.2, 1.5):
    q = k * q_star
    extra = C(q) - c_star
    pred = 0.5 * c2 * (q - q_star) ** 2
    print(f"Q = {k:.1f} Q*: extra {extra:7.2f} ({100 * extra / c_star:5.2f}%), quadratic prediction {pred:7.2f}")
```

```output
Q* = 774.6 items per order, cost 1549.19 per year (order cost 774.60, storage 774.60)
Q = 0.5 Q*: extra  387.30 (25.00%), quadratic prediction  193.65
Q = 0.8 Q*: extra   38.73 ( 2.50%), quadratic prediction   30.98
Q = 0.9 Q*: extra    8.61 ( 0.56%), quadratic prediction    7.75
Q = 1.1 Q*: extra    7.04 ( 0.45%), quadratic prediction    7.75
Q = 1.2 Q*: extra   25.82 ( 1.67%), quadratic prediction   30.98
Q = 1.5 Q*: extra  129.10 ( 8.33%), quadratic prediction  193.65
```

The best order is about 775 items, at a yearly cost of about £1549, split evenly between ordering and storage. Ordering 10% too many adds under half a per cent, 20% adds about 1.7%, and even 50% adds only about 8%. The quadratic prediction matches the small mistakes well and becomes rough for the large ones. It also shows an asymmetry: ordering too few costs more than ordering too many by the same fraction, because the order cost DS/Q curves steeply at small Q.

::: challenge Order size with a storage limit [medium]
Write `order_quantity(D, S, H, max_store)` returning the cost-minimising order size when no order may exceed `max_store` items. C(Q) is convex, so if Q* is too large, the best allowed order is the limit itself.
```python starter
def order_quantity(D, S, H, max_store):
    return math.sqrt(2 * D * S / H)
```
```python solution
def order_quantity(D, S, H, max_store):
    return min(math.sqrt(2 * D * S / H), max_store)
```
```python test
assert abs(order_quantity(12000, 50, 2, 2000) - math.sqrt(600000)) < 1e-9, "The limit 2000 is above Q* = 774.6, so it does not bind."
assert abs(order_quantity(12000, 50, 2, 500) - 500) < 1e-9, "Q* is above the limit: C is still falling at 500, so order 500."
assert abs(order_quantity(800, 20, 0.5, 1e9) - 252.98221281347036) < 1e-9, "Q* = sqrt(2 * 800 * 20 / 0.5)."
"SUCCESS: You combined the derivative condition with a boundary."
```
Hint: This is the closed-interval method on (0, max_store]: C has one critical point Q* and decreases before it, so the answer is the smaller of Q* and the limit.
:::

## 5. Corners: the mean, the median and absolute error

Some objectives are not differentiable everywhere, and their minimum often sits exactly at a corner. Take delivery times in minutes, with one very late delivery, and ask for the single number m that best summarises them. Measuring "best" by the sum of squared deviations, S₂(m) = Σ(xᵢ − m)², gives a smooth function whose derivative −2Σ(xᵢ − m) is zero at the **mean**. Measuring it by the sum of absolute deviations, S₁(m) = Σ|xᵢ − m|, gives a function made of straight pieces with corners at the data points.

The slope of S₁ is the number of data points below m minus the number above it, so it is negative while most points are above m and positive once most are below. It changes sign at the middle data point, the **median**, which is a corner where S₁′ does not exist. That is why the closed-interval method lists "points where f′ does not exist" among its candidates. Because squaring makes the late delivery count heavily, the mean is pulled towards it, while the median ignores how far away it is. Least-squares fitting and robust (absolute-error) fitting differ in exactly this way.

::: math
\[ S_2(m) = \sum_i (x_i - m)^2,\ S_2'(m) = -2\sum_i (x_i - m) = 0 \Rightarrow m = \bar x; \qquad S_1(m) = \sum_i |x_i - m|,\ S_1'(m) = \#\{x_i < m\} - \#\{x_i > m\} \]
- The minimum of S₁ is at the median, a corner where S₁′ is undefined.
In code: for seven delivery times, minimise S₂ and S₁ on a fine grid, compare with the mean and the median, and print the slope of S₁ just either side of the median.
:::

Predict before running: which summary, mean or median, lands closer to the typical delivery time?

```python type
times = np.array([12, 14, 15, 15, 16, 18, 95], dtype=float)
grid = np.linspace(0, 100, 100001)
S2 = ((times[:, None] - grid) ** 2).sum(axis=0)
S1 = np.abs(times[:, None] - grid).sum(axis=0)
print(f"mean {times.mean():.4f}, grid minimum of S2 at {grid[S2.argmin()]:.4f}")
print(f"median {np.median(times):.4f}, grid minimum of S1 at {grid[S1.argmin()]:.4f}")
slope = lambda m: np.sum(times < m) - np.sum(times > m)
med = np.median(times)
print(f"slope of S1 just below the median: {slope(med - 1e-6):+d}, just above: {slope(med + 1e-6):+d}")
for m in (14.0, 15.5, 16.0):
    print(f"m = {m}: slope of S1 = {slope(m):+d}")
```

```output
mean 26.4286, grid minimum of S2 at 26.4290
median 15.0000, grid minimum of S1 at 15.0000
slope of S1 just below the median: -3, just above: +1
m = 14.0: slope of S1 = -4
m = 15.5: slope of S1 = +1
m = 16.0: slope of S1 = +2
```

The squared error is smallest at the mean, about 26.4 minutes, longer than six of the seven deliveries because the 95-minute delivery pulls it up. The absolute error is smallest at the median, 15 minutes, a typical value. Just below 15 the slope of S₁ is −3 (two points below, five above), and just above it is +1 (four below, three above): passing the two equal 15s at once makes the slope jump by 4, so S₁ turns at a corner where the derivative does not exist. Each data point adds 2 to the slope as m passes it, which is why S₁ is a chain of straight pieces. With an even number of points the slope would be zero across the whole stretch between the two middle values, and every m there would minimise S₁.

## Reference: optimisation with derivatives

- Closed-interval method: candidates are critical points inside, points where f′ is undefined, and the endpoints; compare f at all of them.
- First derivative test: f′ from + to − is a maximum, − to + a minimum, no change neither. Second test: f″ < 0 maximum, f″ > 0 minimum, f″ = 0 inconclusive.
- Fermat's principle: the fastest path obeys sin θ₁/v₁ = sin θ₂/v₂ (Snell's law).
- Near an optimum the loss is quadratic: ½f″(x*)Δ². Economic order quantity Q* = √(2DS/H).
- Sum of squares is minimised by the mean; sum of absolute deviations by the median, at a corner.

As a transfer task, a cylindrical tank holding 10 m³ is to be built with a top and bottom costing £30 per m² and a side costing £20 per m². Find the radius and height that minimise the cost, check with the second derivative that it is a minimum, and then work out how much more it costs if the radius is made 10% too large. The next lesson turns the derivative into a tool for solving equations: Newton's method and how fast it converges.
