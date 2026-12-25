# The fundamental theorem of calculus

Derivatives measure how fast something changes; integrals add up change. For centuries these looked like two separate subjects: tangent lines on one side, areas on the other, each with its own hard-won tricks. In the 1660s and 1670s Newton and Leibniz each saw that they are inverse operations, and that discovery made calculus a single tool. It is why the area under a curve can be found from two values of a function instead of a limit of sums, and also why a phone's accelerometer cannot tell it where it is for long.

[Accumulation](#/notebook-lab?lesson=math-accumulation) used the theorem to evaluate integrals with SymPy. This lesson takes it apart: the first part, which says the derivative of an accumulated total is the rate being accumulated, and why it is true; the second part, which evaluates integrals and needs the fact that two antiderivatives differ only by a constant; integrals whose limits move; rebuilding velocity and position from acceleration, and why small errors explode; and the places where applying the theorem blindly gives nonsense.

Prerequisites: [the definite integral](#/notebook-lab?lesson=math-the-definite-integral), [the chain rule](#/notebook-lab?lesson=math-the-chain-rule) and [derivatives of exponential, logarithmic and trigonometric functions](#/notebook-lab?lesson=math-exponential-log-and-trig-derivatives). Run the demos in order: the first one imports the libraries the rest use.

## 1. Part one: the derivative of an accumulated total

Fix a starting point a and let the end move: A(x) = ∫ₐˣ f(t) dt is the **accumulation function**, the area so far. When x increases by a small h, A gains one thin strip of width h and height about f(x), so A(x + h) − A(x) ≈ f(x)·h. Dividing by h and letting h → 0 gives A′(x) = f(x). For continuous f this is exact, the **first part of the fundamental theorem**: accumulating a rate and then differentiating gives the rate back.

This also means every continuous function has an antiderivative, even when no formula exists. The bell curve e^{−t²} has no elementary antiderivative, but A(x) = ∫₀ˣ e^{−t²} dt is a perfectly good function with A′ = e^{−x²}; up to a factor it is the error function, erf. The sine integral Si(x) = ∫₀ˣ (sin t)/t dt, used in signal processing, is defined the same way. New functions are routinely born as integrals.

::: math
\[ A(x) = \int_a^x f(t)\,dt, \qquad A(x + h) - A(x) \approx f(x)\,h, \qquad A'(x) = f(x) \]
In code: build A(x) = ∫₀ˣ e^{−t²} dt numerically with a cumulative trapezoid sum, differentiate it numerically, compare with e^{−x²}, and check A against (√π/2) erf(x).
:::

Predict before running: where is the accumulation function A(x) = ∫₀ˣ e^{−t²} dt growing fastest?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import quad, cumulative_trapezoid
from scipy.special import erf

xs = np.linspace(0, 3, 3001)
fvals = np.exp(-xs ** 2)
A = cumulative_trapezoid(fvals, xs, initial=0)
dA = np.gradient(A, xs)
print(f"largest |A' - f| on [0, 3]: {np.max(np.abs(dA - fvals)):.2e}")
print(f"largest |A - (sqrt(pi)/2) erf(x)|: {np.max(np.abs(A - math.sqrt(math.pi) / 2 * erf(xs))):.2e}")
for xv in (0.0, 0.5, 1.0, 2.0, 3.0):
    i = int(round(xv * 1000))
    print(f"x = {xv}: A = {A[i]:.6f}, A' = {dA[i]:.6f}, f = {fvals[i]:.6f}")
plt.plot(xs, fvals, label="f(t) = exp(-t^2)"); plt.plot(xs, A, label="A(x), area so far")
plt.legend(); plt.xlabel("x"); plt.show()
```

```output
largest |A' - f| on [0, 3]: 5.00e-07
largest |A - (sqrt(pi)/2) erf(x)|: 7.15e-08
x = 0.0: A = 0.000000, A' = 1.000000, f = 1.000000
x = 0.5: A = 0.461281, A' = 0.778801, f = 0.778801
x = 1.0: A = 0.746824, A' = 0.367880, f = 0.367879
x = 2.0: A = 0.882081, A' = 0.018316, f = 0.018316
x = 3.0: A = 0.886207, A' = 0.000124, f = 0.000123
```

The numerical derivative of A matches e^{−x²} to within about 10⁻⁶ everywhere, and A agrees with (√π/2) erf(x) to within 10⁻⁷, the trapezoid rule's error. A grows fastest at x = 0, where its slope is f(0) = 1, and then flattens as the bell curve dies away: A(3) is already 0.886207, within 2 × 10⁻⁵ of its limit √π/2 ≈ 0.886227. The plot shows the picture behind the theorem: the height of f is the slope of A.

::: challenge Build an accumulation function [easy]
Write `accumulate(fvals, xs)` returning an array A with A[0] = 0 and A[i] the trapezoid-rule integral of f from xs[0] to xs[i], for samples `fvals` at the (possibly unequally spaced) points `xs`. Use NumPy only, not SciPy.
```python starter
def accumulate(fvals, xs):
    dx = xs[1] - xs[0]
    return np.cumsum(fvals) * dx
```
```python solution
def accumulate(fvals, xs):
    fvals, xs = np.asarray(fvals, float), np.asarray(xs, float)
    strips = np.diff(xs) * (fvals[:-1] + fvals[1:]) / 2
    return np.concatenate(([0.0], np.cumsum(strips)))
```
```python test
_x = np.linspace(0, 2, 2001)
_A = accumulate(2 * _x, _x)
assert len(_A) == len(_x) and _A[0] == 0, "A starts at 0 and has one value per sample."
assert np.max(np.abs(_A - _x ** 2)) < 1e-12, "The trapezoid rule is exact for the straight line 2x: A = x^2."
_xu = np.array([0.0, 0.1, 0.5, 0.6, 2.0])
assert abs(accumulate(np.ones(5), _xu)[-1] - 2.0) < 1e-12, "Unequal spacing: the area under 1 from 0 to 2 is 2."
assert "scipy" not in _source and "cumulative_trapezoid" not in _source, "Use NumPy only."
"SUCCESS: You built an accumulation function from samples."
```
Hint: Each strip has area (x_{i+1} − x_i)(f_i + f_{i+1})/2. Take a running total with `np.cumsum` and put a 0 in front.
:::

## 2. Part two: evaluating integrals

If F is any antiderivative of a continuous f, then ∫ₐᵇ f(x) dx = F(b) − F(a). The reason is a single fact: two functions with the same derivative differ by a constant. A(x) from part one is one antiderivative, so F(x) = A(x) + C for some constant C, and F(b) − F(a) = A(b) − A(a) = A(b), the integral. The constant cancels, which is why "+ C" can be dropped in definite integrals and why any antiderivative will do.

That fact, in turn, comes from the mean value theorem: if G′ = 0 on an interval, then G(y) − G(x) = G′(c)(y − x) = 0 for some c between, so G is constant. It explains a puzzle students meet often. Different methods give different-looking antiderivatives, such as ½sin²x and −½cos²x for sin x cos x. Both are right, because they differ by the constant ½, and they give the same definite integral.

::: math
\[ \int_a^b f(x)\,dx = F(b) - F(a) \ \text{ whenever } F' = f \text{ on } [a, b], \qquad G' = 0 \Rightarrow G \text{ constant}, \qquad \tfrac12\sin^2 x - \big(-\tfrac12\cos^2 x\big) = \tfrac12 \]
In code: check that ½sin²x and −½cos²x both differentiate to sin x cos x and differ by ½, then compare F(b) − F(a) from SymPy with `quad` for several integrals.
:::

Predict before running: do ½sin²x and −½cos²x give the same value for ∫₀^{1.2} sin x cos x dx?

```python type
x = sp.symbols("x")
F1, F2 = sp.sin(x) ** 2 / 2, -sp.cos(x) ** 2 / 2
print("derivatives:", sp.simplify(sp.diff(F1, x)), "and", sp.simplify(sp.diff(F2, x)), "; difference F1 - F2 =", sp.simplify(F1 - F2))
for F in (F1, F2):
    print(f"  F(1.2) - F(0) = {float(F.subs(x, 1.2) - F.subs(x, 0)):.10f}")
tests = [(x ** 3 - 2 * x, 0, 2), (sp.exp(-x) * sp.cos(x), 0, 3), (1 / (1 + x ** 2), -1, 1), (sp.log(x), 1, sp.E)]
for expr, a, b in tests:
    F = sp.integrate(expr, x)
    exact = sp.simplify(F.subs(x, b) - F.subs(x, a))
    num = quad(sp.lambdify(x, expr), float(a), float(b))[0]
    print(f"integral of {str(expr):18s} from {a} to {b}: F = {str(F):34s} F(b) - F(a) = {str(exact):18s} = {float(exact):.10f}, quad {num:.10f}")
```

```output
derivatives: sin(2*x)/2 and sin(2*x)/2 ; difference F1 - F2 = 1/2
  F(1.2) - F(0) = 0.4343484289
  F(1.2) - F(0) = 0.4343484289
integral of x**3 - 2*x         from 0 to 2: F = x**4/4 - x**2                      F(b) - F(a) = 0                  = 0.0000000000, quad 0.0000000000
integral of exp(-x)*cos(x)     from 0 to 3: F = exp(-x)*sin(x)/2 - exp(-x)*cos(x)/2 F(b) - F(a) = (-sqrt(2)*cos(pi/4 + 3) + exp(3))*exp(-3)/2 = 0.5281573878, quad 0.5281573878
integral of 1/(x**2 + 1)       from -1 to 1: F = atan(x)                            F(b) - F(a) = pi/2               = 1.5707963268, quad 1.5707963268
integral of log(x)             from 1 to E: F = x*log(x) - x                       F(b) - F(a) = 1                  = 1.0000000000, quad 1.0000000000
```

Both candidates differentiate to sin x cos x and differ by exactly ½, and both give the same definite integral. For the four test integrals, SymPy's antiderivatives produce exact answers: 0, a combination of e⁻³, sin 3 and cos 3, π/2 and 1. In each case `quad`, which never looks for an antiderivative, agrees to ten digits.

## 3. Moving limits: the Leibniz rule

Part one combines with the chain rule. If the upper limit is itself a function, G(x) = ∫ₐ^{g(x)} f(t) dt = A(g(x)), then G′(x) = A′(g(x))·g′(x) = f(g(x))·g′(x). A moving lower limit enters with a minus sign, since reversing limits flips the sign. So the derivative of an integral from h(x) to g(x) is f(g(x))g′(x) − f(h(x))h′(x): the rate at the top end times how fast the top moves, minus the same at the bottom.

This rule is used whenever a total depends on a boundary that moves: the volume of water in a tank as the water line rises, a probability as a threshold changes, the cost accumulated up to a deadline that slips. In statistics, the derivative of a cumulative distribution with respect to its cut-off is the density at the cut-off, which is part one again.

::: math
\[ \frac{d}{dx}\int_{h(x)}^{g(x)} f(t)\,dt = f\big(g(x)\big)\,g'(x) - f\big(h(x)\big)\,h'(x) \]
In code: for G(x) = ∫ₓ^{x²} e^{−t²} dt, compare the Leibniz formula with a numerical derivative of G computed by `quad`, at several x.
:::

Predict before running: at x = 1, both limits equal 1, so G(1) = 0. Is G′(1) zero too?

```python type
f = lambda t: math.exp(-t * t)
G = lambda xv: quad(f, xv, xv * xv)[0]
leibniz = lambda xv: f(xv * xv) * 2 * xv - f(xv) * 1
for xv in (0.5, 1.0, 1.5, 2.0):
    h = 1e-5
    numeric = (G(xv + h) - G(xv - h)) / (2 * h)
    print(f"x = {xv}: G = {G(xv):+.6f}, Leibniz G' = {leibniz(xv):+.8f}, numerical G' = {numeric:+.8f}")
```

```output
x = 0.5: G = -0.216393, Leibniz G' = +0.16061228, numerical G' = +0.16061228
x = 1.0: G = +0.000000, Leibniz G' = +0.36787944, numerical G' = +0.36787944
x = 1.5: G = +0.028742, Leibniz G' = -0.08641008, numerical G' = -0.08641008
x = 2.0: G = +0.004146, Leibniz G' = -0.01831519, numerical G' = -0.01831519
```

The formula and the numerical derivative agree to about eight digits at every x. At x = 1, G is zero but G′(1) = 2e⁻¹ − e⁻¹ = e⁻¹ ≈ 0.368: the top limit x² moves twice as fast as the bottom limit x, so the interval opens up and gains area even though at that instant it has zero width.

::: challenge Differentiate an integral with moving limits [medium]
Write `moving_limits_derivative(f, g, dg, h, dh, x)` returning d/dx ∫_{h(x)}^{g(x)} f(t) dt at x, given the functions f, g, h and the derivatives dg, dh of the limits.
```python starter
def moving_limits_derivative(f, g, dg, h, dh, x):
    return f(g(x)) - f(h(x))
```
```python solution
def moving_limits_derivative(f, g, dg, h, dh, x):
    return f(g(x)) * dg(x) - f(h(x)) * dh(x)
```
```python test
_f = lambda t: math.exp(-t * t)
_val = moving_limits_derivative(_f, lambda s: s * s, lambda s: 2 * s, lambda s: s, lambda s: 1.0, 1.0)
assert abs(_val - math.exp(-1)) < 1e-12, "At x = 1: 2e^-1 - e^-1."
_c = lambda s: 0.0
_val2 = moving_limits_derivative(math.cos, lambda s: math.sin(s), math.cos, _c, _c, 0.7)
assert abs(_val2 - math.cos(math.sin(0.7)) * math.cos(0.7)) < 1e-12, "Upper limit sin x, lower limit fixed at 0: chain rule."
"SUCCESS: You applied the fundamental theorem with the chain rule."
```
Hint: The upper end contributes f(g(x)) times how fast g moves, g′(x); the lower end contributes minus f(h(x))h′(x).
:::

## 4. Net change: rebuilding motion from acceleration

The second part, written as F(b) = F(a) + ∫ₐᵇ F′, is the **net change theorem**: a quantity's final value is its initial value plus the accumulated rate. Applied twice to motion, velocity is v(t) = v₀ + ∫a dt and position is x(t) = x₀ + ∫v dt. This is **dead reckoning**, and it is how inertial navigation in aircraft, submarines and phones estimates position from accelerometers when there is no GPS.

Integrating twice also integrates errors twice. A tiny constant bias b in a cheap accelerometer, say 0.01 m/s², becomes a velocity error bt and a position error ½bt². After one minute that is 18 m; after ten minutes, 1.8 km. Random noise accumulates too, more slowly but without bound. So inertial navigation works for seconds to minutes with phone sensors and must be corrected regularly by GPS, landmarks or zero-velocity moments, such as a foot resting on the ground in pedestrian tracking.

::: math
\[ F(b) = F(a) + \int_a^b F'(t)\,dt, \qquad v(t) = v_0 + \int_0^t a, \quad x(t) = x_0 + \int_0^t v, \qquad \text{bias } b \Rightarrow \text{position error } \tfrac12 b t^2 \]
In code: simulate 600 s of a vehicle accelerating gently back and forth, integrate the true acceleration twice, then integrate a measurement with a 0.01 m/s² bias and noise, and print the position error at several times.
:::

Predict before running: after 600 s, roughly how far off is the position estimated from the biased accelerometer?

```python type
dt = 0.01
t = np.arange(0, 600 + dt / 2, dt)
acc_true = 0.3 * np.sin(2 * np.pi * t / 60)
v_true = cumulative_trapezoid(acc_true, t, initial=0)
x_true = cumulative_trapezoid(v_true, t, initial=0)
x_exact = 0.3 * (60 / (2 * np.pi)) * t - 0.3 * (60 / (2 * np.pi)) ** 2 * np.sin(2 * np.pi * t / 60)
print(f"integrating the true acceleration: largest position error {np.max(np.abs(x_true - x_exact)):.2e} m")
rng = np.random.default_rng(0)
acc_meas = acc_true + 0.01 + rng.normal(0, 0.05, t.size)
x_meas = cumulative_trapezoid(cumulative_trapezoid(acc_meas, t, initial=0), t, initial=0)
for T in (10, 60, 300, 600):
    i = int(round(T / dt))
    print(f"t = {T:3d} s: position error {x_meas[i] - x_exact[i]:9.2f} m, bias alone predicts 0.5 b t^2 = {0.5 * 0.01 * T ** 2:8.2f} m")
```

```output
integrating the true acceleration: largest position error 1.59e-04 m
t =  10 s: position error      0.45 m, bias alone predicts 0.5 b t^2 =     0.50 m
t =  60 s: position error     16.67 m, bias alone predicts 0.5 b t^2 =    18.00 m
t = 300 s: position error    458.37 m, bias alone predicts 0.5 b t^2 =   450.00 m
t = 600 s: position error   1816.75 m, bias alone predicts 0.5 b t^2 =  1800.00 m
```

Integrating the true acceleration recovers the position to within a fraction of a millimetre, so the method is sound. With the biased, noisy sensor, the error is about half a metre after 10 s, about 17 m after a minute, 460 m after five minutes and about 1.8 km after ten, close to ½bt²: the bias dominates, and the noise only nudges the result by a few per cent. Double integration turns a hundredth of a metre per second squared into kilometres.

::: challenge Dead reckoning [medium]
Write `dead_reckon(acc, dt, v0, x0)` that takes acceleration samples `acc` taken every `dt` seconds (starting at t = 0) and returns the final position, integrating twice with the trapezoid rule, starting from velocity v0 and position x0.
```python starter
def dead_reckon(acc, dt, v0, x0):
    acc = np.asarray(acc, float)
    v_end = v0 + np.sum((acc[:-1] + acc[1:]) / 2) * dt
    return x0 + v_end * dt * (len(acc) - 1)
```
```python solution
def dead_reckon(acc, dt, v0, x0):
    acc = np.asarray(acc, float)
    v = v0 + np.concatenate(([0.0], np.cumsum((acc[:-1] + acc[1:]) / 2 * dt)))
    return x0 + np.sum((v[:-1] + v[1:]) / 2) * dt
```
```python test
assert abs(dead_reckon(np.full(101, 2.0), 0.1, 0.0, 0.0) - 100.0) < 1e-9, "Constant 2 m/s^2 for 10 s from rest: x = 0.5 * 2 * 10^2 = 100 m."
assert abs(dead_reckon(np.zeros(51), 0.2, 3.0, 5.0) - 35.0) < 1e-9, "No acceleration: 5 m + 3 m/s * 10 s."
_t = np.linspace(0, 2 * math.pi, 20001)
_x = dead_reckon(-np.sin(_t), _t[1] - _t[0], 1.0, 0.0)
assert abs(_x - 0.0) < 1e-6, "a = -sin t with v0 = 1 gives v = cos t and x = sin t, which is 0 at 2 pi."
"SUCCESS: You rebuilt position from acceleration by integrating twice."
```
Hint: First build the whole velocity history, v0 plus a running trapezoid sum of acceleration. Then integrate that history once more and add x0.
:::

## 5. Where the theorem does not apply

The theorem has a condition: f must be continuous on the whole interval [a, b], and F must be an antiderivative on all of it. Ignoring that gives answers that are not just inaccurate but absurd. The function 1/x² is positive everywhere it is defined, yet the antiderivative −1/x gives F(1) − F(−1) = −1 − 1 = −2 for ∫₋₁¹ dx/x². The integrand blows up at x = 0, inside the interval, so the theorem does not apply; the area is in fact infinite. Such **improper integrals** get a lesson of their own later.

A subtler trap is an antiderivative formula with a jump. For f(x) = 1/(2 + cos x), which is smooth and positive, a standard formula gives F(x) = (2/√3) arctan(tan(x/2)/√3). That formula jumps at x = π, where tan(x/2) passes through infinity. Evaluating F(2π) − F(0) gives 0, impossible for a positive integrand. The true value is 2π/√3, the size of the jump the formula hides. Computer algebra systems take care to return antiderivatives that are continuous on the interval asked about; a formula copied from a table may not be.

::: math
\[ \int_{-1}^{1} \frac{dx}{x^2} \ne \Big[-\frac1x\Big]_{-1}^{1} = -2, \qquad F(x) = \frac{2}{\sqrt3}\arctan\!\Big(\frac{\tan(x/2)}{\sqrt3}\Big) \text{ jumps at } x = \pi, \qquad \int_0^{2\pi} \frac{dx}{2 + \cos x} = \frac{2\pi}{\sqrt3} \]
In code: compare the naive F(b) − F(a) for 1/x² on [−1, 1] with integrals that stop short of 0, then evaluate the jumping formula for 1/(2 + cos x), measure its jump at π, and compare with `quad` and SymPy.
:::

Predict before running: what does ∫ dx/x² over [−1, −ε] ∪ [ε, 1] do as ε shrinks?

```python type
naive = (-1 / 1) - (-1 / -1)
print(f"naive F(1) - F(-1) for 1/x^2: {naive}")
for eps in (0.1, 0.01, 0.001):
    print(f"  area over [-1, -{eps}] and [{eps}, 1]: {2 * (1 / eps - 1):.1f}")
F = lambda xv: 2 / math.sqrt(3) * math.atan(math.tan(xv / 2) / math.sqrt(3))
print(f"jumping formula: F(2 pi) - F(0) = {F(2 * math.pi) - F(0):.6f}")
jump = F(math.pi - 1e-9) - F(math.pi + 1e-9)
print(f"jump of F at pi: {jump:.6f}; 2 pi / sqrt 3 = {2 * math.pi / math.sqrt(3):.6f}")
print(f"quad: {quad(lambda xv: 1 / (2 + math.cos(xv)), 0, 2 * math.pi)[0]:.6f}; SymPy: {sp.integrate(1 / (2 + sp.cos(x)), (x, 0, 2 * sp.pi))}")
```

```output
naive F(1) - F(-1) for 1/x^2: -2.0
  area over [-1, -0.1] and [0.1, 1]: 18.0
  area over [-1, -0.01] and [0.01, 1]: 198.0
  area over [-1, -0.001] and [0.001, 1]: 1998.0
jumping formula: F(2 pi) - F(0) = -0.000000
jump of F at pi: 3.627599; 2 pi / sqrt 3 = 3.627599
quad: 3.627599; SymPy: 2*sqrt(3)*pi/3
```

The naive answer is −2 for a positive function, nonsense. Stopping short of 0 shows the truth: the area is 18 for ε = 0.1, 198 for ε = 0.01 and 1998 for ε = 0.001, growing without bound. For 1/(2 + cos x) the jumping formula claims the integral over a full period is about 0, but the formula drops by 3.627599 at x = π, exactly 2π/√3, the true value that `quad` and SymPy both give.

## Reference: the fundamental theorem

- Part one: A(x) = ∫ₐˣ f(t) dt has A′(x) = f(x) for continuous f; every continuous function has an antiderivative.
- Part two: ∫ₐᵇ f = F(b) − F(a) for any antiderivative F; antiderivatives differ by constants (mean value theorem).
- Leibniz rule: d/dx ∫_{h(x)}^{g(x)} f = f(g)g′ − f(h)h′.
- Net change: F(b) = F(a) + ∫ₐᵇ F′; dead reckoning integrates acceleration twice; a bias b grows to ½bt².
- Conditions: f continuous on all of [a, b] and F an antiderivative on all of it; check for blow-ups and jumping formulas.

As a transfer task, water flows into a tank at r(t) = 20 + 10 sin(πt/12) litres per hour and leaves at a steady 22 litres per hour, starting from 500 litres at midnight. Write the volume V(t) as the initial value plus an integral, find the times in the first 24 hours when the volume is largest and smallest using part one (V′ = inflow − outflow), and check your answers numerically. The next lesson reverses the chain rule to find antiderivatives: integration by substitution.
