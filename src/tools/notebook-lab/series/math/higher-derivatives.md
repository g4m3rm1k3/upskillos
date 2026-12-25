# Higher derivatives, jerk and curvature

A lift that starts and stops with sudden changes in acceleration makes passengers stagger, even if the acceleration itself is gentle. A road whose bend tightens abruptly throws drivers sideways. A graph of a company's sales can be rising while its growth is already slowing, a turning point visible only in the second derivative. The derivative of a derivative, and the derivatives beyond, describe these effects: **acceleration**, **concavity**, **jerk** and **curvature**. Engineers design lift motion, roller coasters, railway curves and robot arms around them.

The [derivative rules](#/notebook-lab?lesson=math-derivative-rules) gave the first derivative. This lesson differentiates again: it reads concavity and inflection points from the second derivative, designs a lift's motion profile around the third derivative, looks at the patterns repeated differentiation produces (a first look at Taylor series), computes the curvature of a road, and shows why numerical second derivatives are even more fragile than first derivatives.

Prerequisites: [the derivative and its basic rules](#/notebook-lab?lesson=math-derivative-rules), [derivatives of exponential, logarithmic and trigonometric functions](#/notebook-lab?lesson=math-exponential-log-and-trig-derivatives) and [the chain rule](#/notebook-lab?lesson=math-the-chain-rule). Run the demos in order: the first one imports the libraries the rest use.

## 1. The second derivative: acceleration and concavity

The second derivative f″ is the derivative of f′: the rate at which the slope changes. For position x(t), x′ is velocity and x″ is acceleration. On a graph, f″ > 0 means the slope is increasing and the curve bends upward like a cup (**concave up**); f″ < 0 means it bends downward like a cap (**concave down**). A point where the concavity changes sign is an **inflection point**: the slope is steepest (or shallowest) there.

The logistic curve P(t) = K/(1 + e^{−r(t − t₀)}), which models epidemics, product adoption and population growth with a limit, shows why this matters. It always rises, but its second derivative changes sign at the midpoint t₀, where P = K/2. Before that, growth is accelerating; after it, growth is slowing even though P keeps rising. Spotting the inflection point in real data tells you the halfway point has passed, long before the curve levels off.

::: math
\[ f'' = (f')', \qquad f'' > 0: \text{concave up}, \quad f'' < 0: \text{concave down}, \qquad P(t) = \frac{K}{1 + e^{-r(t-t_0)}},\; P''(t_0) = 0,\; P(t_0) = \tfrac K2 \]
- An inflection point needs f″ to change sign, not just to be zero: x⁴ has f″(0) = 0 but no inflection.
In code: compute P′ and P″ for a logistic curve with SymPy, locate the inflection point, and plot P, P′ and P″ together.
:::

Predict before running: when the logistic curve is growing fastest, what is P″?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

t = sp.symbols("t")
K, r, t0 = 1000, 0.5, 20
P = K / (1 + sp.exp(-r * (t - t0)))
P1, P2 = sp.diff(P, t), sp.diff(P, t, 2)
infl = sp.nsolve(P2, t, 19)
print(f"inflection at t = {float(infl):.4f}, P there = {float(P.subs(t, infl)):.2f}, P' there = {float(P1.subs(t, infl)):.2f} (the largest growth rate)")
for tv in (10, 20, 30):
    print(f"t = {tv}: P = {float(P.subs(t, tv)):7.2f}, P' = {float(P1.subs(t, tv)):7.3f}, P'' = {float(P2.subs(t, tv)):+.4f}")
ts = np.linspace(0, 40, 400)
fP, f1, f2 = (sp.lambdify(t, e, "numpy") for e in (P, P1, P2))
fig, axes = plt.subplots(3, 1, figsize=(7, 6), sharex=True)
for ax, fn, lab in zip(axes, (fP, f1, f2), ("P", "P'", "P''")):
    ax.plot(ts, fn(ts)); ax.axvline(t0, ls="--", color="gray"); ax.set_ylabel(lab)
plt.show()
```

```output
inflection at t = 20.0000, P there = 500.00, P' there = 125.00 (the largest growth rate)
t = 10: P =    6.69, P' =   3.324, P'' = +1.6398
t = 20: P =  500.00, P' = 125.000, P'' = +0.0000
t = 30: P =  993.31, P' =   3.324, P'' = -1.6398
```

The second derivative is zero at t = 20, where P = 500, exactly half the limit, and there P′ = 125 per unit time, the largest growth rate. At t = 10, P″ is positive (growth accelerating); at t = 30 it is negative (growth slowing), even though P is still rising. In the plots, P′ peaks and P″ crosses zero at the dashed line.

::: challenge Inflection points of a polynomial [medium]
Write `inflection_points(coeffs)` where `coeffs` lists a polynomial's coefficients from the highest power down (NumPy's convention). Return a sorted list of the real x-values where the second derivative is zero **and changes sign**. Use `np.polyder` and `np.roots`; keep real roots (imaginary part below 1e-9), and check the sign change by evaluating the second derivative at x ± 1e-6.
```python starter
def inflection_points(coeffs):
    d2 = np.polyder(coeffs, 2)
    return sorted(float(r.real) for r in np.roots(d2))
```
```python solution
def inflection_points(coeffs):
    d2 = np.polyder(np.asarray(coeffs, dtype=float), 2)
    if len(d2) <= 1:
        return []
    out = []
    for root in np.roots(d2):
        if abs(root.imag) < 1e-9:
            xr = float(root.real)
            if np.polyval(d2, xr - 1e-6) * np.polyval(d2, xr + 1e-6) < 0:
                out.append(xr)
    return sorted(set(round(v, 9) for v in out))
```
```python test
assert np.allclose(inflection_points([1, 0, 0, 0]), [0.0]), "x^3 changes concavity at 0."
assert inflection_points([1, 0, 0, 0, 0]) == [], "x^4 has f''(0) = 0 but no sign change: not an inflection point."
assert np.allclose(inflection_points([1, 0, -6, 0, 0]), [-1.0, 1.0]), "x^4 - 6x^2: f'' = 12x^2 - 12 is zero at -1 and 1."
assert inflection_points([1, 0, 1, 0, 0]) == [], "x^4 + x^2: f'' = 12x^2 + 2 has no real roots."
assert inflection_points([2, 3]) == [], "A straight line has no inflection points."
"SUCCESS: You located inflection points, checking for a real change of concavity."
```
Hint: A zero of f″ is an inflection point only if f″ has opposite signs just to the left and right of it. Drop complex roots, and handle polynomials whose second derivative is constant.
:::

## 2. Jerk: designing a comfortable lift

The third derivative of position, the rate of change of acceleration, is called **jerk**. Humans feel it strongly: a sudden change in acceleration is what makes you stumble in a bus that pulls away sharply. A lift that switches instantly from zero acceleration to its full 1 m/s² has infinite jerk at that instant, a lurch. Engineers therefore shape the motion so that acceleration itself ramps up and down smoothly, an **S-curve** profile, limiting jerk to about 1 to 2 m/s³ for passenger comfort.

The two profiles can cover the same distance in nearly the same time, but they feel very different. With trapezoidal velocity (constant acceleration, cruise, constant deceleration), acceleration jumps between values, so jerk consists of spikes. With an S-curve, acceleration rises in a ramp, so jerk is a bounded constant during each ramp. Robot arms, CNC machines and camera gimbals use the same idea to avoid vibrations, because a jerk spike excites the machine's natural frequencies.

::: math
\[ \text{position } x, \quad \text{velocity } v = x', \quad \text{acceleration } a = x'', \quad \text{jerk } j = x''' \]
- Trapezoidal velocity: a jumps between 0 and ±a_max, so j has spikes. S-curve: a ramps at rate ±j_max, so |j| ≤ j_max.
In code: build both profiles for a 30 m lift trip with maximum acceleration 1 m/s², compute velocity, acceleration and jerk numerically, and compare the trip times and the largest jerk.
:::

Predict before running: how much longer will the smooth S-curve trip take than the trapezoidal one: seconds, or a fraction of a second?

```python type
dt = 0.001
def run(acc_fn, T):
    tt = np.arange(0, T, dt); a = np.array([acc_fn(x) for x in tt])
    v = np.cumsum(a) * dt; x = np.cumsum(v) * dt
    return tt, x, v, a, np.gradient(a, dt)
amax, vmax = 1.0, 2.5
t_acc = vmax / amax; d_acc = 0.5 * amax * t_acc ** 2; t_cruise = (30 - 2 * d_acc) / vmax
T1 = 2 * t_acc + t_cruise
trap = lambda s: amax if s < t_acc else (0.0 if s < t_acc + t_cruise else (-amax if s < T1 else 0.0))
jmax = 1.0; tr = amax / jmax
t_hold = t_acc - tr
T2 = T1 + tr
def scurve(s):
    seg = [(tr, lambda u: jmax * u), (t_hold, lambda u: amax), (tr, lambda u: amax - jmax * u)]
    phase_len = 2 * tr + t_hold
    if s < phase_len:
        u = s
        for length, f in seg:
            if u < length:
                return f(u)
            u -= length
    s -= phase_len
    cruise = T2 - 2 * phase_len
    if s < cruise:
        return 0.0
    s -= cruise
    if s < phase_len:
        return -scurve(s)
    return 0.0
for name, fn, T in (("trapezoid", trap, T1), ("S-curve", scurve, T2)):
    tt, x, v, a, j = run(fn, T + 0.5)
    print(f"{name:9s}: trip time {T:.2f} s, distance {x[int(T / dt)]:.2f} m, top speed {v.max():.2f} m/s, largest |jerk| {np.abs(j).max():.1f} m/s^3")
tt, x, v, a, j = run(scurve, T2 + 0.5)
fig, axes = plt.subplots(3, 1, figsize=(7, 6), sharex=True)
for ax, y, lab in zip(axes, (v, a, j), ("velocity", "acceleration", "jerk")):
    ax.plot(tt, y); ax.set_ylabel(lab)
plt.show()
```

```output
trapezoid: trip time 14.50 s, distance 30.00 m, top speed 2.50 m/s, largest |jerk| 500.0 m/s^3
S-curve  : trip time 15.50 s, distance 30.00 m, top speed 2.50 m/s, largest |jerk| 1.0 m/s^3
```

The trapezoidal trip takes 14.5 s and the S-curve 15.5 s, one second longer, to travel the same 30 m at the same top speed. The trapezoid's jerk spikes to 500 m/s³ in the numerical derivative (a step change in acceleration, which in theory is infinite), while the S-curve's jerk never exceeds 1 m/s³. A second of travel time buys a ride with no lurch at all. The plots show the S-curve's acceleration rising in ramps and its jerk as flat blocks.

## 3. Patterns in repeated differentiation

Differentiating over and over reveals patterns. A polynomial of degree n becomes a constant after n derivatives and zero after that. eˣ is unchanged by every derivative, and e^{kx} picks up a factor k each time. sin x cycles through cos x, −sin x, −cos x and back to sin x every four steps. And 1/(1 − x) has n-th derivative n!/(1 − x)^{n+1}, a pattern that grows factorially.

The values of all the derivatives at one point carry enough information to rebuild many functions. Since f(0), f′(0), f″(0), … are 1, 1, 1, … for eˣ, and the n-th term of a polynomial c_n xⁿ has n-th derivative n!·c_n, the polynomial that matches eˣ's first n derivatives at 0 has coefficients 1/n!. That is the start of a **Taylor series**, which a later lesson develops. The demo shows these polynomials closing in on eˣ.

::: math
\[ \frac{d^n}{dx^n}x^m = \frac{m!}{(m-n)!}x^{m-n}\;(n\le m), \qquad \frac{d^n}{dx^n}e^{kx} = k^ne^{kx}, \qquad \frac{d^4}{dx^4}\sin x = \sin x, \qquad \frac{d^n}{dx^n}\frac{1}{1-x} = \frac{n!}{(1-x)^{n+1}} \]
- Matching the first n derivatives of eˣ at 0 gives the polynomial \( \sum_{k\le n} x^k/k! \).
In code: print the first five derivatives of x⁴, e^{2x}, sin x and 1/(1 − x) with SymPy, then compare eˣ at x = 1 with the matching polynomials of degree 1 to 8.
:::

Predict before running: how many terms of 1 + x + x²/2! + … are needed to get e correct to six decimal places?

```python type
x = sp.symbols("x")
for f in (x ** 4, sp.exp(2 * x), sp.sin(x), 1 / (1 - x)):
    print(f"{str(f):10s}:", [sp.simplify(sp.diff(f, x, n)) for n in range(1, 6)])
for n in range(1, 10):
    approx = sum(1 / math.factorial(k) for k in range(n + 1))
    print(f"degree {n}: {approx:.8f}, error {abs(approx - math.e):.1e}")
```

```output
x**4      : [4*x**3, 12*x**2, 24*x, 24, 0]
exp(2*x)  : [2*exp(2*x), 4*exp(2*x), 8*exp(2*x), 16*exp(2*x), 32*exp(2*x)]
sin(x)    : [cos(x), -sin(x), -cos(x), sin(x), cos(x)]
1/(1 - x) : [(x - 1)**(-2), -2/(x - 1)**3, 6/(x - 1)**4, -24/(x - 1)**5, 120/(x - 1)**6]
degree 1: 2.00000000, error 7.2e-01
degree 2: 2.50000000, error 2.2e-01
degree 3: 2.66666667, error 5.2e-02
degree 4: 2.70833333, error 9.9e-03
degree 5: 2.71666667, error 1.6e-03
degree 6: 2.71805556, error 2.3e-04
degree 7: 2.71825397, error 2.8e-05
degree 8: 2.71827877, error 3.1e-06
degree 9: 2.71828153, error 3.0e-07
```

x⁴ reaches the constant 24 after four derivatives and 0 after five. e^{2x} doubles each time, sin x returns to itself after four steps, and the derivatives of 1/(1 − x) grow like n!. The polynomials matching eˣ's derivatives at 0 approach e quickly: degree 9, the first ten terms, gets e right to six decimal places, and each extra term shrinks the error by roughly the next factorial.

## 4. Curvature: how sharply a road bends

The second derivative of a curve y(x) is not quite how sharply it bends, because it depends on how steep the curve is. The true measure is **curvature**, κ = |y″|/(1 + y′²)^{3/2}: the reciprocal of the radius of the circle that best fits the curve at that point (the **osculating circle**). A circle of radius R has curvature 1/R everywhere; a straight line has curvature 0. The factor (1 + y′²)^{3/2} corrects for steepness, since on a steep part of the graph, a given y″ spreads its bending over a longer stretch of curve.

Curvature matters for anything that moves along a path. A car at speed v on a bend of radius R needs a sideways acceleration v²/R = v²κ from friction; road engineers limit curvature for the design speed, and they join straights to curves with **transition curves** whose curvature grows gradually, so that the steering wheel turns smoothly rather than jerking: curvature continuity is the road-design version of limiting jerk.

::: math
\[ \kappa = \frac{|y''|}{\big(1 + y'^2\big)^{3/2}}, \qquad R = \frac1\kappa, \qquad a_{\text{side}} = \frac{v^2}{R} = v^2\kappa \]
- For a circle of radius R, κ = 1/R. For y = x²: κ(0) = 2, so the best-fitting circle at the vertex has radius ½.
In code: check the formula on a semicircle, compute the curvature of y = x² along its length, find the safe speed on a road shaped like y = x²/400 (in metres) if sideways acceleration must stay below 3 m/s², and draw the osculating circle at the vertex.
:::

Predict before running: on y = x², does the curvature at x = 1 come out bigger or smaller than the y″ = 2 there?

```python type
def curvature(d1, d2):
    return abs(d2) / (1 + d1 ** 2) ** 1.5
xv = 3.0; R0 = 5.0
y1 = -xv / math.sqrt(R0 ** 2 - xv ** 2); y2 = -R0 ** 2 / (R0 ** 2 - xv ** 2) ** 1.5
print(f"circle of radius 5 at x = 3: curvature {curvature(y1, y2):.6f} = 1/5")
for xv in (0.0, 0.5, 1.0, 2.0):
    print(f"y = x^2 at x = {xv}: y'' = 2, curvature {curvature(2 * xv, 2):.4f}, radius {1 / curvature(2 * xv, 2):.3f}")
k_road = curvature(0.0, 2 / 400)
print(f"road y = x^2/400 at its vertex: radius {1 / k_road:.0f} m, safe speed sqrt(3 R) = {math.sqrt(3 / k_road):.1f} m/s = {math.sqrt(3 / k_road) * 3.6:.0f} km/h")
xs = np.linspace(-1.5, 1.5, 200); th = np.linspace(0, 2 * math.pi, 200)
plt.plot(xs, xs ** 2, label="y = x^2"); plt.plot(0.5 * np.cos(th), 0.5 + 0.5 * np.sin(th), "--", label="osculating circle, radius 1/2")
plt.gca().set_aspect("equal"); plt.ylim(-0.2, 2.2); plt.legend()
plt.show()
```

```output
circle of radius 5 at x = 3: curvature 0.200000 = 1/5
y = x^2 at x = 0.0: y'' = 2, curvature 2.0000, radius 0.500
y = x^2 at x = 0.5: y'' = 2, curvature 0.7071, radius 1.414
y = x^2 at x = 1.0: y'' = 2, curvature 0.1789, radius 5.590
y = x^2 at x = 2.0: y'' = 2, curvature 0.0285, radius 35.046
road y = x^2/400 at its vertex: radius 200 m, safe speed sqrt(3 R) = 24.5 m/s = 88 km/h
```

The formula gives exactly 1/5 on a circle of radius 5. For y = x², y″ is 2 everywhere, but the curvature is 2 only at the vertex; at x = 1 it is about 0.179, much smaller than 2, and at x = 2 only 0.028: the parabola straightens out as it steepens, even though its second derivative stays the same. The road y = x²/400 has a radius of 200 m at its sharpest point, so the safe speed for a sideways acceleration of 3 m/s² is about 24.5 m/s, 88 km/h. The dashed osculating circle hugs the parabola at its vertex.

::: challenge Curvature and safe speed [easy]
Write `curvature(dy, d2y)` returning κ = |y″|/(1 + y′²)^{3/2}, and `safe_speed(dy, d2y, a_max)` returning the greatest speed (m/s) at which sideways acceleration v²κ stays at most a_max, or `math.inf` where the curvature is zero (a straight section).
```python starter
def curvature(dy, d2y):
    return abs(d2y)

def safe_speed(dy, d2y, a_max):
    return math.sqrt(a_max / curvature(dy, d2y))
```
```python solution
def curvature(dy, d2y):
    return abs(d2y) / (1 + dy * dy) ** 1.5

def safe_speed(dy, d2y, a_max):
    k = curvature(dy, d2y)
    return math.inf if k == 0 else math.sqrt(a_max / k)
```
```python test
assert math.isclose(curvature(0, 2), 2), "At the vertex of y = x^2 the curvature is 2."
assert math.isclose(curvature(2, 2), 2 / 5 ** 1.5), "At x = 1 on y = x^2: divide by (1 + y'^2)^(3/2)."
assert math.isclose(safe_speed(0, 2 / 400, 3), math.sqrt(600)), "The road example: R = 200 m, v = sqrt(3 x 200)."
assert safe_speed(1.5, 0, 3) == math.inf, "A straight section has no speed limit from curvature."
"SUCCESS: You measured curvature and turned it into a speed limit."
```
Hint: Divide |y″| by (1 + y′²)^{3/2}. Then v²κ ≤ a_max gives v = √(a_max/κ); check for κ = 0 first.
:::

## 5. Numerical second derivatives

The standard estimate of f″(x) from values is the **central second difference** (f(x + h) − 2f(x) + f(x − h))/h². Its truncation error is about f⁗(x)h²/12. But its rounding error is worse than for first derivatives: the numerator is a difference of nearly equal numbers, about ε|f| in size, and it is divided by h², not h. So the total error is roughly h² + ε/h², smallest near h ≈ ε^{1/4} ≈ 10⁻⁴, where only about eight digits survive.

With measured data the problem is far worse. Noise of size σ in each value becomes noise of about 2σ/h² in the second difference. Acceleration from GPS positions or curvature from a scanned surface is therefore usually computed from a smoothed fit, as in [the derivative rules](#/notebook-lab?lesson=math-derivative-rules) lesson's Savitzky–Golay filter, which can return second derivatives too. Each derivative taken from data costs a further factor of 1/h in noise, so third derivatives such as jerk are almost never computed directly from raw positions.

::: math
\[ f''(x) \approx \frac{f(x+h) - 2f(x) + f(x-h)}{h^2}, \qquad \text{error} \approx \frac{f''''(x)}{12}h^2 + \frac{4\varepsilon|f(x)|}{h^2}, \qquad h_{\text{best}} \approx \varepsilon^{1/4} \approx 10^{-4} \]
- Noise σ in the data becomes noise ≈ 2σ/h² in the estimate.
In code: estimate the second derivative of eˣ at x = 1 for h from 10⁻¹ to 10⁻⁸, find the best h, then add noise of 10⁻⁶ to the values and see how the best achievable accuracy changes.
:::

Predict before running: with exact values, about how many correct digits will the best second difference give for e?

```python type
hs = 10.0 ** -np.arange(1, 8.25, 0.25)
err = np.array([abs((math.exp(1 + hv) - 2 * math.exp(1) + math.exp(1 - hv)) / hv ** 2 - math.e) for hv in hs])
print(f"exact values: best h {hs[err.argmin()]:.1e}, error {err.min():.1e}  (about {-math.log10(err.min() / math.e):.0f} correct digits)")
rng = np.random.default_rng(0)
noisy = lambda xv: math.exp(xv) * (1 + 1e-6 * rng.normal())
err_n = np.array([np.mean([abs((noisy(1 + hv) - 2 * noisy(1) + noisy(1 - hv)) / hv ** 2 - math.e) for _ in range(20)]) for hv in hs])
print(f"values with relative noise 1e-6: best h {hs[err_n.argmin()]:.1e}, error {err_n.min():.1e}")
plt.loglog(hs, err, ".-", label="exact values"); plt.loglog(hs, err_n, ".-", label="noise 1e-6")
plt.xlabel("h"); plt.ylabel("error in f''(1)"); plt.legend()
plt.show()
```

```output
exact values: best h 1.8e-04, error 1.3e-08  (about 8 correct digits)
values with relative noise 1e-6: best h 5.6e-02, error 1.8e-03
```

With exact values, the best step is near h = 10⁻⁴, giving an error around 10⁻⁸: about eight correct digits, half of the sixteen a double holds. With relative noise of only 10⁻⁶ in each value, the best step grows to about 0.06 and the best error to about 2 × 10⁻³, under three digits. The plot's V shape is steeper on the left than for first derivatives, because rounding and noise are divided by h².

::: challenge A well-chosen second difference [medium]
Write `second_derivative(f, x)` estimating f″(x) by the central second difference with step h = ε^{1/4} · max(1, |x|), where ε = `np.finfo(float).eps`, after making the step exactly representable with h = (x + h) − x.
```python starter
def second_derivative(f, x):
    h = 1e-8
    return (f(x + h) - 2 * f(x) + f(x - h)) / h ** 2
```
```python solution
def second_derivative(f, x):
    h = np.finfo(float).eps ** 0.25 * max(1.0, abs(x))
    h = (x + h) - x
    return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h)
```
```python test
assert abs(second_derivative(math.exp, 1.0) - math.e) < 1e-6, "e^x at 1: h about 1e-4 gives about eight digits. h = 1e-8 is ruined by rounding."
assert abs(second_derivative(math.sin, 0.7) + math.sin(0.7)) < 1e-6, "(sin x)'' = -sin x."
assert abs(second_derivative(lambda t: t ** 3, 1e4) - 6e4) / 6e4 < 1e-6, "Scale the step with |x| for large x."
"SUCCESS: You chose a step that balances truncation and rounding for a second derivative."
```
Hint: ε^{1/4} ≈ 1.2 × 10⁻⁴. Multiply by max(1, |x|), replace h by (x + h) − x, and divide by h².
:::

## Reference: higher derivatives

- f″ = rate of change of slope: acceleration; f″ > 0 concave up, < 0 concave down; inflection where f″ changes sign.
- Jerk = x‴: limit it with S-curve profiles for comfort and to avoid vibration.
- Repeated derivatives: polynomials vanish, e^{kx} gains kⁿ, sin cycles every 4, 1/(1 − x) gives n!/(1 − x)^{n+1}; matching derivatives at a point begins Taylor series.
- Curvature κ = |y″|/(1 + y′²)^{3/2} = 1/R; sideways acceleration v²κ.
- Second difference (f(x + h) − 2f(x) + f(x − h))/h²: best h ≈ ε^{1/4}; noise grows like 1/h².

As a transfer task, a roller coaster's track follows y = 20 cos(x/15) metres. Find where its curvature is greatest, the radius there, and the speed at which a rider would feel weightless at the top of a hill (when v²/R = g = 9.81 m/s²). The next lesson uses the first derivative to approximate functions with straight lines: linear approximation and differentials.
