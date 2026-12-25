# Derivatives of exponential, logarithmic and trigonometric functions

Most of the processes science describes are not polynomials. A cup of coffee cools exponentially. Sound pressure is measured on a logarithmic scale. A pendulum, a guitar string and an alternating current all swing as sines and cosines. To work with rates of change in these processes, you need the derivatives of eˣ, ln x, sin x and cos x. Each one comes from a single limit, and each has a property that explains why these functions appear everywhere: eˣ is its own derivative, ln x has derivative 1/x, and differentiating sin x shifts it by a quarter of a cycle.

[The derivative appears](#/notebook-lab?lesson=math-the-derivative-appears) met e as the base whose exponential is its own slope. This lesson derives all four derivatives from first principles, using [limits](#/notebook-lab?lesson=math-limits), the [chain rule](#/notebook-lab?lesson=math-the-chain-rule) and the inverse-function rule. It then puts them to work: logarithmic differentiation for awkward products and powers, simple harmonic motion, and exponential decay with half-lives.

Prerequisites: [the chain rule](#/notebook-lab?lesson=math-the-chain-rule), [exponential growth and decay](#/notebook-lab?lesson=math-exponential-change) and [logarithms](#/notebook-lab?lesson=math-logarithms). Run the demos in order: the first one imports the libraries the rest use.

## 1. Exponentials: why e is special

For any base a > 0, the difference quotient of aˣ factors neatly: (aˣ⁺ʰ − aˣ)/h = aˣ · (aʰ − 1)/h. So the derivative of aˣ is aˣ times a constant, the limit of (aʰ − 1)/h as h → 0. That constant depends only on a: about 0.693 for a = 2 and about 1.099 for a = 3. Every exponential's slope is proportional to its value, which is why exponential growth is the law of anything that grows in proportion to its size.

The constant equals exactly 1 for one base, between 2 and 3: that base is e ≈ 2.71828, and for it (eˣ)′ = eˣ. The constant for any other base turns out to be its natural logarithm, ln a, so (aˣ)′ = ln a · aˣ. That follows from the chain rule, writing aˣ = e^{x ln a}. In practice, scientists write every exponential with base e for exactly this reason: e^{kx} has derivative k e^{kx}, with no stray constants.

::: math
\[ \frac{a^{x+h} - a^x}{h} = a^x\cdot\frac{a^h - 1}{h}, \qquad \lim_{h\to0}\frac{a^h-1}{h} = \ln a, \qquad (e^x)' = e^x, \qquad (a^x)' = (\ln a)\,a^x, \qquad (e^{kx})' = k\,e^{kx} \]
- e is the base for which the limit is exactly 1.
In code: estimate the limit (aʰ − 1)/h for several bases, compare with ln a, and find by bisection the base for which it equals 1.
:::

Predict before running: is the constant for base 10 bigger or smaller than 2?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

h = 1e-7
for a in (2, math.e, 3, 10):
    print(f"base {a:.5f}: (a^h - 1)/h = {(a ** h - 1) / h:.6f}, ln a = {math.log(a):.6f}")
lo, hi = 2.0, 3.0
for _ in range(50):
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if (math.expm1(1e-12 * math.log(mid)) / 1e-12) < 1 else (lo, mid)
print(f"the base whose constant is 1: {lo:.10f}   (e = {math.e:.10f})")
x = sp.symbols("x")
print("SymPy:", sp.diff(sp.exp(x), x), "|", sp.diff(2 ** x, x), "|", sp.diff(sp.exp(-3 * x), x))
```

```output
base 2.00000: (a^h - 1)/h = 0.693147, ln a = 0.693147
base 2.71828: (a^h - 1)/h = 1.000000, ln a = 1.000000
base 3.00000: (a^h - 1)/h = 1.098612, ln a = 1.098612
base 10.00000: (a^h - 1)/h = 2.302585, ln a = 2.302585
the base whose constant is 1: 2.7182818285   (e = 2.7182818285)
SymPy: exp(x) | 2**x*log(2) | -3*exp(-3*x)
```

The limits match the natural logarithms: about 0.693 for base 2, exactly 1 for e, 1.099 for 3 and 2.303 for 10, so base 10's constant is a little above 2. Bisection on the base finds the value whose constant is 1 to ten digits: 2.7182818285, which is e. (The search uses `math.expm1`, which computes eᵘ − 1 without cancellation, so it can take h = 10⁻¹² without the rounding trouble from the last lesson.) SymPy writes (2ˣ)′ as 2ˣ log 2 (SymPy's log is the natural logarithm) and (e^{−3x})′ as −3e^{−3x}.

## 2. Logarithms and logarithmic differentiation

The natural logarithm is the inverse of eˣ, so the inverse-function rule from [the chain rule](#/notebook-lab?lesson=math-the-chain-rule) gives its derivative directly. If y = ln x then x = eʸ, and dy/dx = 1/(dx/dy) = 1/eʸ = 1/x. A logarithm with another base is a constant multiple, log_b x = ln x / ln b, so its derivative is 1/(x ln b). The derivative 1/x shrinks as x grows: logarithms grow ever more slowly, which is why they compress huge ranges such as sound intensity or earthquake energy.

Combined with the chain rule, (ln g(x))′ = g′(x)/g(x): the relative rate of change from the [product rule lesson](#/notebook-lab?lesson=math-product-and-quotient-rules). That makes **logarithmic differentiation** possible. To differentiate an awkward product or power, take logs first, which turn products into sums and powers into multiples, differentiate, then multiply back. For y = xˣ, ln y = x ln x, so y′/y = ln x + 1 and y′ = xˣ(ln x + 1). Neither the power rule (fixed exponent) nor the exponential rule (fixed base) applies to xˣ directly.

::: math
\[ (\ln x)' = \frac1x, \qquad (\log_b x)' = \frac{1}{x\ln b}, \qquad (\ln g)' = \frac{g'}{g}, \qquad y = x^x:\; \ln y = x\ln x \;\Rightarrow\; y' = x^x(\ln x + 1) \]
- Logarithmic differentiation: y′ = y · (ln y)′.
In code: check (ln x)′ = 1/x numerically, differentiate xˣ by logarithmic differentiation and compare with SymPy, and find where xˣ is smallest.
:::

Predict before running: xˣ has a minimum for x > 0. Where? (Set ln x + 1 = 0.)

```python type
for xv in (0.5, 2.0, 100.0):
    print(f"x = {xv}: central difference of ln x = {(math.log(xv + 1e-6) - math.log(xv - 1e-6)) / 2e-6:.8f}, 1/x = {1 / xv:.8f}")
xx = lambda t: t ** t
dxx = lambda t: t ** t * (math.log(t) + 1)
print(f"d/dx x^x at 2: log differentiation {dxx(2):.6f}, SymPy {float(sp.diff(x ** x, x).subs(x, 2)):.6f}, formula {sp.diff(x ** x, x)}")
xmin = math.exp(-1)
print(f"x^x is smallest at x = 1/e = {xmin:.6f}, value {xx(xmin):.6f};  derivative there {dxx(xmin):.2e}")
ts = np.linspace(0.02, 2, 300)
plt.plot(ts, ts ** ts); plt.plot([xmin], [xx(xmin)], "o"); plt.title("x^x has its minimum at 1/e")
plt.show()
```

```output
x = 0.5: central difference of ln x = 2.00000000, 1/x = 2.00000000
x = 2.0: central difference of ln x = 0.50000000, 1/x = 0.50000000
x = 100.0: central difference of ln x = 0.01000000, 1/x = 0.01000000
d/dx x^x at 2: log differentiation 6.772589, SymPy 6.772589, formula x**x*(log(x) + 1)
x^x is smallest at x = 1/e = 0.367879, value 0.692201;  derivative there 0.00e+00
```

The central differences of ln x match 1/x at x = 0.5, 2 and 100. Logarithmic differentiation gives (xˣ)′ = 4(ln 2 + 1) ≈ 6.7726 at x = 2, matching SymPy, whose formula is xˣ(log x + 1). The derivative is zero where ln x = −1, at x = 1/e ≈ 0.3679, where xˣ reaches its minimum of about 0.6922.

::: challenge Logarithmic differentiation [easy]
Write `log_diff(x)` returning the derivative of y = x^{sin x} at x > 0, using logarithmic differentiation: ln y = sin x · ln x, so y′/y = cos x · ln x + sin x / x. Use only `math` functions.
```python starter
def log_diff(x):
    return math.sin(x) * x ** (math.sin(x) - 1)
```
```python solution
def log_diff(x):
    y = x ** math.sin(x)
    return y * (math.cos(x) * math.log(x) + math.sin(x) / x)
```
```python test
_ref = lambda t: (t + 1e-6) ** math.sin(t + 1e-6) - (t - 1e-6) ** math.sin(t - 1e-6)
assert abs(log_diff(2.0) - _ref(2.0) / 2e-6) < 1e-6, "The power rule does not apply when the exponent varies: use y (cos x ln x + sin x / x)."
assert abs(log_diff(0.5) - _ref(0.5) / 2e-6) < 1e-6, "Check at x = 0.5 too."
assert abs(log_diff(math.pi) - math.pi ** 0 * (-1) * math.log(math.pi)) < 1e-12, "At x = pi, sin x = 0, so y = 1 and y' = cos(pi) ln(pi)."
"SUCCESS: You differentiated a variable power by taking logarithms."
```
Hint: Multiply y = x^{sin x} by the derivative of ln y = sin x ln x, which by the product rule is cos x ln x + sin x · (1/x).
:::

## 3. Sine and cosine

The addition formula sin(x + h) = sin x cos h + cos x sin h turns the difference quotient of sin into sin x · (cos h − 1)/h + cos x · (sin h)/h. Two limits finish it. In [limits](#/notebook-lab?lesson=math-limits) you saw sin h / h → 1, which is true when h is measured in **radians**. And (cos h − 1)/h → 0, because 1 − cos h behaves like h²/2. So (sin x)′ = cos x, and the same argument gives (cos x)′ = −sin x.

These are true only in radians. In degrees, sin h / h tends to π/180 instead of 1, and every derivative picks up that factor, which is why calculus always uses radians. The derivatives have a clean picture: the slope of sin x is largest where sin crosses zero and zero at its peaks, which is the shape of cos x. Differentiating shifts a sine wave a quarter of a cycle to the left; doing it four times brings it back. The other trigonometric derivatives follow from the quotient rule: (tan x)′ = 1/cos² x.

::: math
\[ \frac{\sin(x+h) - \sin x}{h} = \sin x\,\frac{\cos h - 1}{h} + \cos x\,\frac{\sin h}{h} \to \cos x, \qquad (\sin x)' = \cos x, \quad (\cos x)' = -\sin x, \quad (\tan x)' = \frac{1}{\cos^2 x} \]
- In degrees: \( \frac{d}{dx}\sin(x°) = \frac{\pi}{180}\cos(x°) \). Four derivatives return sin x to itself.
In code: check the two key limits, compare a numerical derivative of sin with cos on a plot, and show the factor π/180 that appears when angles are in degrees.
:::

Predict before running: what is the derivative of sin(x°) at x = 0, where x is in degrees?

```python type
for hv in (1e-2, 1e-4, 1e-6):
    print(f"h = {hv:g}: sin h / h = {math.sin(hv) / hv:.10f},  (cos h - 1)/h = {(math.cos(hv) - 1) / hv:.2e}")
deg_slope = (math.sin(math.radians(1e-6)) - math.sin(0)) / 1e-6
print(f"slope of sin(x degrees) at 0: {deg_slope:.8f},  pi/180 = {math.pi / 180:.8f}")
print("SymPy: sin ->", sp.diff(sp.sin(x), x), " cos ->", sp.diff(sp.cos(x), x), " fourth derivative of sin ->", sp.diff(sp.sin(x), x, 4))
ts = np.linspace(0, 4 * math.pi, 400)
num = np.gradient(np.sin(ts), ts)
plt.plot(ts, np.sin(ts), label="sin x"); plt.plot(ts, num, label="numerical slope of sin x"); plt.plot(ts, np.cos(ts), "k:", label="cos x")
plt.legend(); plt.title("the slope of sin is cos: a quarter-cycle shift")
plt.show()
```

```output
h = 0.01: sin h / h = 0.9999833334,  (cos h - 1)/h = -5.00e-03
h = 0.0001: sin h / h = 0.9999999983,  (cos h - 1)/h = -5.00e-05
h = 1e-06: sin h / h = 1.0000000000,  (cos h - 1)/h = -5.00e-07
slope of sin(x degrees) at 0: 0.01745329,  pi/180 = 0.01745329
SymPy: sin -> cos(x)  cos -> -sin(x)  fourth derivative of sin -> sin(x)
```

sin h / h approaches 1 and (cos h − 1)/h approaches 0, shrinking in proportion to h as the h²/2 behaviour predicts. With angles in degrees, the slope of sin at 0 is 0.01745 = π/180, not 1. SymPy confirms (sin x)′ = cos x, (cos x)′ = −sin x and that the fourth derivative of sin x is sin x again. In the plot, the numerical slope of sin lies on top of the dotted cos x curve.

## 4. Simple harmonic motion

A mass on a spring, a swinging pendulum at small angles, and the voltage in an AC circuit all move as x(t) = A cos(ωt + φ), with amplitude A, angular frequency ω and phase φ. By the chain rule, the velocity is v = −Aω sin(ωt + φ) and the acceleration is a = −Aω² cos(ωt + φ) = −ω²x. The acceleration is always proportional to the displacement and points back towards the centre, which is exactly Hooke's law for a spring, F = −kx, with ω² = k/m. Cosines are the motion that law produces.

The derivatives also say where things happen. Speed is greatest, Aω, as the mass passes through the centre, and zero at the ends of the swing, where the acceleration is largest. Each derivative is a quarter-cycle ahead of the last. The relation a = −ω²x lets you measure ω from data: divide acceleration by displacement at any moment and take the square root.

::: math
\[ x = A\cos(\omega t + \varphi), \quad v = x' = -A\omega\sin(\omega t + \varphi), \quad a = x'' = -A\omega^2\cos(\omega t + \varphi) = -\omega^2 x, \qquad \omega = \sqrt{k/m} \]
- Maximum speed Aω at x = 0; maximum acceleration Aω² at x = ±A. Period 2π/ω.
In code: for a 0.5 kg mass on a spring of stiffness 20 N/m pulled 0.1 m and released, compute position, velocity and acceleration, check a = −ω²x, find the maximum speed, and plot all three.
:::

Predict before running: what is the mass's greatest speed, in metres per second?

```python type
m, k, A = 0.5, 20.0, 0.1
w = math.sqrt(k / m)
t = np.linspace(0, 2 * 2 * math.pi / w, 1000)
pos = A * np.cos(w * t); vel = -A * w * np.sin(w * t); acc = -A * w ** 2 * np.cos(w * t)
print(f"omega = {w:.4f} rad/s, period = {2 * math.pi / w:.4f} s")
print(f"max speed: formula A w = {A * w:.4f} m/s, from the samples {np.abs(vel).max():.4f} m/s, reached at x = {pos[np.argmax(np.abs(vel))]:+.4f} m")
print(f"a = -w^2 x holds at every sample: {np.allclose(acc, -w ** 2 * pos)};  numerical derivative of v matches a: {np.allclose(np.gradient(vel, t), acc, atol=0.05)}")
plt.plot(t, pos / A, label="position / A"); plt.plot(t, vel / (A * w), label="velocity / (A w)"); plt.plot(t, acc / (A * w ** 2), label="acceleration / (A w^2)")
plt.xlabel("time (s)"); plt.legend(); plt.title("each derivative a quarter-cycle ahead")
plt.show()
```

```output
omega = 6.3246 rad/s, period = 0.9935 s
max speed: formula A w = 0.6325 m/s, from the samples 0.6325 m/s, reached at x = -0.0002 m
a = -w^2 x holds at every sample: True;  numerical derivative of v matches a: True
```

With ω = √(20/0.5) = 6.3246 rad/s, the period is 0.9935 s, and the greatest speed is Aω ≈ 0.6325 m/s, reached as the mass passes through x = 0 (the sample nearest the centre shows a tiny nonzero x). The acceleration equals −ω²x at every sample, and the numerical derivative of the velocity matches it. Scaled to the same height, the three curves are the same wave shifted by quarter-cycles.

::: challenge Measure a spring from data [medium]
A sensor records position `x` and acceleration `a` (NumPy arrays) of a mass oscillating as x = A cos(ωt + φ). Write `spring_from_data(x, a, mass)` returning (omega, k): estimate ω² by least squares from a ≈ −ω²x, that is ω² = −(x · a)/(x · x), then ω = √(ω²) and k = mass · ω². The data contain noise, so do not divide sample by sample.
```python starter
def spring_from_data(x, a, mass):
    w2 = np.mean(-a / x)
    return math.sqrt(w2), mass * w2
```
```python solution
def spring_from_data(x, a, mass):
    x = np.asarray(x, dtype=float); a = np.asarray(a, dtype=float)
    w2 = -(x @ a) / (x @ x)
    return math.sqrt(w2), mass * w2
```
```python test
_rng = np.random.default_rng(3)
_t = np.linspace(0, 5, 2000)
_x = 0.1 * np.cos(6.0 * _t + 0.4)
_a = -36.0 * _x + _rng.normal(0, 0.05, _t.size)
_x = np.append(_x, 1e-5); _a = np.append(_a, -36e-5 + 0.05)
_w, _k = spring_from_data(_x, _a, 0.5)
assert abs(_w - 6.0) < 0.02 and abs(_k - 18.0) < 0.1, "Use least squares, -(x.a)/(x.x). Dividing a by x sample by sample blows up where x is near 0."
_w, _k = spring_from_data(pos, acc, m)
assert math.isclose(_w, w) and math.isclose(_k, k), "Noise-free data from section 4 recover omega and k exactly."
"SUCCESS: You measured a spring's stiffness from its motion."
```
Hint: Dividing a by x sample by sample fails when x passes near zero, where noise divided by a tiny number is huge. Least squares for a ≈ cx gives c = (x · a)/(x · x), and ω² = −c.
:::

## 5. Exponential decay and half-lives

When something decreases at a rate proportional to how much is left, dN/dt = −kN, the solution is N(t) = N₀e^{−kt}: by section 1, its derivative is −k times itself. Radioactive atoms, a drug in the bloodstream and the charge on a discharging capacitor all follow this law. The **half-life** is the time for N to halve: e^{−kT½} = ½ gives T½ = ln 2 / k. Every half-life halves what is left, regardless of how much there was.

Taking logarithms turns the curve into a straight line: ln N = ln N₀ − kt. So on a logarithmic axis, decay data fall on a line whose slope is −k, and fitting that line by least squares estimates the decay rate from noisy measurements. Carbon dating runs the formula backwards: carbon-14 has a half-life of about 5,730 years, so measuring the fraction remaining in a sample gives its age as t = −ln(fraction)/k.

::: math
\[ \frac{dN}{dt} = -kN \;\Rightarrow\; N(t) = N_0e^{-kt}, \qquad T_{1/2} = \frac{\ln 2}{k}, \qquad \ln N = \ln N_0 - kt, \qquad t = -\frac{\ln(N/N_0)}{k} \]
- Caffeine has a half-life of about 5 hours in a typical adult; carbon-14 about 5,730 years.
In code: simulate caffeine measurements with noise after a 200 mg coffee, fit the decay rate from a straight line through the logarithms, and date a sample containing 30% of its original carbon-14.
:::

Predict before running: how much of a 200 mg dose of caffeine is left after 15 hours, with a half-life of 5 hours?

```python type
rng = np.random.default_rng(5)
k_true = math.log(2) / 5.0
t = np.arange(0, 16, 1.0)
level = 200 * np.exp(-k_true * t) * np.exp(rng.normal(0, 0.05, t.size))
slope, intercept = np.polyfit(t, np.log(level), 1)
print(f"after 15 h: {200 * 0.5 ** 3:.0f} mg (three half-lives);  model {200 * math.exp(-k_true * 15):.1f} mg")
print(f"fitted k = {-slope:.4f} per hour (true {k_true:.4f}), half-life {math.log(2) / -slope:.2f} h, starting dose {math.exp(intercept):.1f} mg")
print(f"rate of removal at t = 0: {k_true * 200:.1f} mg/h; at t = 10 h: {k_true * 200 * math.exp(-k_true * 10):.1f} mg/h")
k14 = math.log(2) / 5730
print(f"carbon-14: 30% remaining -> age {-math.log(0.30) / k14:,.0f} years")
plt.semilogy(t, level, "o", label="measured"); plt.semilogy(t, np.exp(intercept + slope * t), label="fitted line on a log axis")
plt.xlabel("hours"); plt.ylabel("caffeine (mg)"); plt.legend()
plt.show()
```

```output
after 15 h: 25 mg (three half-lives);  model 25.0 mg
fitted k = 0.1382 per hour (true 0.1386), half-life 5.02 h, starting dose 198.4 mg
rate of removal at t = 0: 27.7 mg/h; at t = 10 h: 6.9 mg/h
carbon-14: 30% remaining -> age 9,953 years
```

After 15 hours, three half-lives, 25 mg of the 200 mg remains. The straight-line fit through the logarithms of noisy measurements recovers the decay rate as 0.1382 per hour, within 0.3% of the true 0.1386, and a half-life of 5.02 hours. The rate of removal is proportional to what is left: about 27.7 mg per hour at first, but only 6.9 mg per hour after 10 hours. A sample with 30% of its carbon-14 left is about 9,950 years old.

::: challenge Half-life from two measurements [medium]
Write `decay_from_two(t1, n1, t2, n2)` that returns (k, half_life, n0) for exponential decay N = N₀e^{−kt} passing through the measurements (t1, n1) and (t2, n2), with t2 > t1 and 0 < n2 < n1. Take logarithms: ln n1 − ln n2 = k(t2 − t1). Raise `ValueError` if the measurements do not describe decay (n2 ≥ n1, a non-positive value, or t2 ≤ t1).
```python starter
def decay_from_two(t1, n1, t2, n2):
    k = (n1 - n2) / (t2 - t1)
    return k, math.log(2) / k, n1 + k * t1
```
```python solution
def decay_from_two(t1, n1, t2, n2):
    if t2 <= t1 or n1 <= 0 or n2 <= 0 or n2 >= n1:
        raise ValueError("not exponential decay")
    k = (math.log(n1) - math.log(n2)) / (t2 - t1)
    return k, math.log(2) / k, n1 * math.exp(k * t1)
```
```python test
_k, _h, _n0 = decay_from_two(0, 200, 5, 100)
assert math.isclose(_h, 5) and math.isclose(_n0, 200), "Halving in 5 hours means a half-life of 5. Use logarithms: the decay is not linear."
_k, _h, _n0 = decay_from_two(2, 200 * math.exp(-0.3 * 2), 7, 200 * math.exp(-0.3 * 7))
assert math.isclose(_k, 0.3) and math.isclose(_n0, 200), "Back out N0 = n1 e^(k t1)."
try:
    decay_from_two(0, 100, 5, 120)
except ValueError:
    pass
else:
    assert False, "A rising quantity is not decay."
"SUCCESS: You found a decay rate and half-life from two measurements."
```
Hint: k = (ln n1 − ln n2)/(t2 − t1), the half-life is ln 2 / k, and N₀ = n1·e^{k·t1}. Check the inputs first.
:::

## Reference: exponential, logarithmic and trigonometric derivatives

- (eˣ)′ = eˣ; (aˣ)′ = (ln a)aˣ; (e^{kx})′ = ke^{kx}. e is the base whose (aʰ − 1)/h → 1.
- (ln x)′ = 1/x; (log_b x)′ = 1/(x ln b); (ln g)′ = g′/g; logarithmic differentiation y′ = y(ln y)′.
- (sin x)′ = cos x, (cos x)′ = −sin x, (tan x)′ = 1/cos² x, in radians only.
- Harmonic motion x = A cos(ωt + φ): v = −Aω sin, a = −ω²x, ω = √(k/m).
- Decay dN/dt = −kN: N = N₀e^{−kt}, half-life ln 2 / k; ln N is linear in t.

As a transfer task, a capacitor discharging through a resistor has voltage V(t) = V₀e^{−t/RC}. With R = 10 kΩ and C = 100 μF, find the time constant RC, the current I = −C dV/dt at t = 0 for V₀ = 9 V, and the time for the voltage to fall to 1 V. The next lesson differentiates curves that are not given as y = f(x): implicit differentiation.
