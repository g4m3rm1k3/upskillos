# Separable equations

How old is a piece of charcoal from an ancient fireplace? How long does a water tank take to drain through a hole in its base? How fast does a tumour grow when its growth slows as it gets larger? Each question leads to a differential equation in which the rate of change is a product of something depending only on time and something depending only on the quantity itself. Such **separable equations** can be solved exactly by moving everything involving y to one side and everything involving t to the other, then integrating, and the formulas they give are used daily in archaeology, engineering and medicine.

[Laws as rates](#/notebook-lab?lesson=math-laws-as-rates) let SymPy solve a cooling equation, and [Euler's method](#/notebook-lab?lesson=math-eulers-method) approximated solutions step by step. This lesson does the solving by hand and asks what the formulas reveal: a tank that empties in finite time, solutions that are lost by dividing and those that only exist on an interval, radiocarbon dating and its uncertainty, the Gompertz model of tumour growth, and how to fit a separable model to measurements by straightening the data.

Prerequisites: [Euler's method](#/notebook-lab?lesson=math-eulers-method), [integration by substitution](#/notebook-lab?lesson=math-substitution) and [partial fractions](#/notebook-lab?lesson=math-partial-fractions). Run the demos in order: the first one imports the libraries the rest use.

## 1. Separate and integrate: Torricelli's tank

An equation dy/dt = g(t)·h(y) is **separable**. Dividing by h(y) and integrating both sides gives ∫dy/h(y) = ∫g(t) dt + C, and if the integrals can be done, the result is an equation relating y and t, which can often be solved for y. The constant C is fixed by the starting value. The method works because the left side is d/dt of H(y(t)), where H′ = 1/h, by the chain rule: separation is the chain rule run backwards, just like substitution.

Water draining through a hole of area a from a tank of cross-section A leaves at Torricelli's speed √(2gh), so A·dh/dt = −a√(2gh). Separating, ∫h^{−1/2} dh = −(a/A)√(2g)∫dt, so 2√h = 2√h₀ − (a/A)√(2g)·t. The depth is h(t) = (√h₀ − (a/(2A))√(2g)·t)², a parabola in t, and the tank is empty at T = (A/a)√(2h₀/g). Unlike exponential decay, which never reaches zero, the tank empties in finite time, because the outflow slows only like √h.

::: math
\[ \frac{dy}{dt} = g(t)\,h(y) \;\Rightarrow\; \int \frac{dy}{h(y)} = \int g(t)\,dt + C, \qquad A\frac{dh}{dt} = -a\sqrt{2gh} \;\Rightarrow\; \sqrt{h} = \sqrt{h_0} - \frac{a}{2A}\sqrt{2g}\,t, \quad T = \frac Aa\sqrt{\frac{2h_0}{g}} \]
In code: for a tank with A = 1 m², a hole of 10 cm² and h₀ = 1 m, compare the formula with `solve_ivp`, compute the emptying time, and compare with the time an exponential with the same starting rate would take to fall to 1 mm.
:::

Predict before running: how does the time to drain the top half compare with the time to drain the bottom half?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

g = 9.81
A, a, h0 = 1.0, 10e-4, 1.0
c = a / A * math.sqrt(2 * g)
h_exact = lambda t: np.maximum(math.sqrt(h0) - c / 2 * t, 0) ** 2
T_empty = A / a * math.sqrt(2 * h0 / g)
sol = solve_ivp(lambda t, h: [-c * math.sqrt(max(h[0], 0))], (0, 400), [h0], t_eval=[100, 200, 300], rtol=1e-10, atol=1e-12)
for t_, hn in zip(sol.t, sol.y[0]):
    print(f"t = {t_:.0f} s: formula h = {h_exact(t_):.6f} m, solve_ivp {hn:.6f} m")
t_half = (math.sqrt(h0) - math.sqrt(h0 / 2)) * 2 / c
print(f"empty at T = {T_empty:.1f} s; top half drains in {t_half:.1f} s, bottom half in {T_empty - t_half:.1f} s")
k_exp = c / math.sqrt(h0)
print(f"an exponential with the same starting rate needs {math.log(h0 / 1e-3) / k_exp:.0f} s to reach 1 mm and never empties")
```

```output
t = 100 s: formula h = 0.606105 m, solve_ivp 0.606105 m
t = 200 s: formula h = 0.310311 m, solve_ivp 0.310311 m
t = 300 s: formula h = 0.112616 m, solve_ivp 0.112616 m
empty at T = 451.5 s; top half drains in 132.2 s, bottom half in 319.3 s
an exponential with the same starting rate needs 1560 s to reach 1 mm and never empties
```

The formula and the numerical solution agree to six decimals. The tank empties after about 452 seconds, 7.5 minutes. The top half drains in about 132 s and the bottom half in about 320 s, more than twice as long, because the outflow speed falls with the depth. An exponential with the same initial rate would take about 1560 s just to reach 1 mm, and would never empty.

::: challenge Time to drain a tank [medium]
Write `drain_time(A, a, h0, g=9.81)` returning the time for a tank of cross-section A to drain from depth h0 through a hole of area a, from Torricelli's law A·h′ = −a√(2gh).
```python starter
def drain_time(A, a, h0, g=9.81):
    initial_rate = a / A * math.sqrt(2 * g * h0)
    return h0 / initial_rate
```
```python solution
def drain_time(A, a, h0, g=9.81):
    return A / a * math.sqrt(2 * h0 / g)
```
```python test
assert abs(drain_time(1.0, 10e-4, 1.0) - 1000 * math.sqrt(2 / 9.81)) < 1e-9, "The 1 m tank: about 452 s."
assert abs(drain_time(2.0, 10e-4, 4.0) / drain_time(1.0, 10e-4, 1.0) - 4.0) < 1e-12, "Doubling A doubles the time; four times the depth doubles it again."
_sol = solve_ivp(lambda t, h: [-0.5e-3 / 0.3 * math.sqrt(2 * 9.81 * max(h[0], 0))], (0, 2000), [2.5], events=lambda t, h: h[0] - 1e-12, rtol=1e-10, atol=1e-14)
assert abs(drain_time(0.3, 0.5e-3, 2.5) - _sol.t_events[0][0]) < 0.5, "Matches a numerical solution."
"SUCCESS: You solved Torricelli's law by separation."
```
Hint: Dividing the depth by the starting rate assumes the rate stays constant, but it slows as the tank empties. Separate: ∫h^{−1/2} dh gives 2√h, so the time is (2√h₀)/((a/A)√(2g)).
:::

## 2. Lost solutions and limited lifetimes

Dividing by h(y) is only allowed where h(y) ≠ 0. Values with h(y*) = 0 are equilibria, constant solutions y = y*, and the separated formula usually misses them. For dy/dt = y², separating gives −1/y = t + C, so y = −1/(t + C): every member of this family is a solution, but y = 0, also a solution, is not among them for any C. Always check the values where h vanishes separately.

The formula also shows where a solution lives. With y(0) = 1, it is y = 1/(1 − t), which exists only for t < 1 and blows up there, as the [slope fields lesson](#/notebook-lab?lesson=math-slope-fields) found numerically. With y(0) = −1 it is y = −1/(1 + t), which exists for all t > −1 and decays to 0. And for dy/dt = −y/t with t > 0, separation gives y = C/t, a family that the slope field shows funnelling towards zero, all defined only for t > 0 because the equation itself breaks down at t = 0.

::: math
\[ \frac{dy}{dt} = y^2: \ -\frac1y = t + C,\ y = -\frac{1}{t + C} \ \text{ and the lost solution } y = 0; \qquad y(0) = 1: y = \frac{1}{1 - t},\ t < 1 \]
In code: solve dy/dt = y² with SymPy's `dsolve`, check that y = 0 also satisfies it, and print the solutions for y(0) = 1, −1 and 0 with the intervals on which they exist.
:::

Predict before running: does SymPy's general solution of y′ = y² include the solution y = 0?

```python type
t = sp.symbols("t")
y = sp.Function("y")
gen = sp.dsolve(sp.Eq(y(t).diff(t), y(t) ** 2), y(t))
print("general solution:", gen)
print("is y = 0 a solution?", sp.simplify(sp.diff(0, t) - 0 ** 2) == 0)
for y0 in (1, -1):
    part = sp.dsolve(sp.Eq(y(t).diff(t), y(t) ** 2), y(t), ics={y(0): y0})
    print(f"y(0) = {y0:+d}: {part.rhs}")
print("y(0) = 0: the formula -1/(t + C) cannot give 0 for any C, but y = 0 works")
```

```output
general solution: Eq(y(t), -1/(C1 + t))
is y = 0 a solution? True
y(0) = +1: -1/(t - 1)
y(0) = -1: -1/(t + 1)
y(0) = 0: the formula -1/(t + C) cannot give 0 for any C, but y = 0 works
```

SymPy's general solution is y = −1/(C₁ + t), and indeed no choice of C₁ gives the zero function, which is nevertheless a solution: the separation divided by y² and lost it. With y(0) = 1 the solution is −1/(t − 1) = 1/(1 − t), alive only until t = 1; with y(0) = −1 it is −1/(t + 1), which decays for all t ≥ 0.

## 3. Radioactive decay and carbon dating

A radioactive sample loses atoms at a rate proportional to the number present, N′ = −λN. Separating gives ln N = −λt + C, so N = N₀e^{−λt}, and the **half-life**, the time for half the atoms to decay, is t½ = ln 2/λ, the same at every stage. Carbon-14 has a half-life of about 5730 years. Living things keep the same ratio of carbon-14 to carbon-12 as the atmosphere, and when they die the carbon-14 decays, so the fraction remaining dates the sample: t = −(t½/ln 2)·ln(N/N₀).

Every measurement has uncertainty, and the formula shows how it carries over. Differentiating, dt = −(t½/ln 2)·dN/N, so a relative error in the measured fraction gives an absolute error in the age that is the same for young and old samples. For very old samples, where little carbon-14 is left, that relative error becomes large, which is why radiocarbon dating stops working beyond about 50,000 years.

::: math
\[ N' = -\lambda N \;\Rightarrow\; N = N_0 e^{-\lambda t}, \qquad t_{1/2} = \frac{\ln 2}{\lambda}, \qquad t = -\frac{t_{1/2}}{\ln 2}\ln\frac{N}{N_0}, \qquad \Delta t \approx \frac{t_{1/2}}{\ln 2}\,\frac{\Delta N}{N} \]
In code: compute the ages of samples with 80%, 25%, 1% and 0.2% of their carbon-14 remaining, and the age uncertainty if each fraction is measured to ±0.001 (absolute).
:::

Predict before running: is a ±0.001 error in the measured fraction more serious for the 80% sample or for the 0.2% sample?

```python type
t_half = 5730.0
age = lambda fr: -t_half / math.log(2) * math.log(fr)
for fr in (0.80, 0.25, 0.01, 0.002):
    dt = t_half / math.log(2) * 0.001 / fr
    print(f"fraction {fr:5.3f}: age {age(fr):8.0f} years, +-{dt:6.0f} years (range {age(fr + 0.001):.0f} to {age(fr - 0.001):.0f})")
```

```output
fraction 0.800: age     1845 years, +-    10 years (range 1834 to 1855)
fraction 0.250: age    11460 years, +-    33 years (range 11427 to 11493)
fraction 0.010: age    38069 years, +-   827 years (range 37281 to 38940)
fraction 0.002: age    51374 years, +-  4133 years (range 48022 to 57104)
```

A sample with 80% of its carbon-14 is about 1845 years old, uncertain by only about ±10 years. A quarter remaining means two half-lives, 11,460 years, ±33. With 1% remaining the age is about 38,000 years, ±830; and with 0.2%, about 51,400 years, uncertain by ±4100. The same measurement error that is negligible for the young sample swamps the old one, because it is a large fraction of very little.

::: challenge Radiocarbon age [easy]
Write `carbon_age(fraction, t_half=5730.0)` returning the age in years of a sample with the given fraction of its original carbon-14 remaining.
```python starter
def carbon_age(fraction, t_half=5730.0):
    return t_half * (1 - fraction) / 0.5
```
```python solution
def carbon_age(fraction, t_half=5730.0):
    return -t_half / math.log(2) * math.log(fraction)
```
```python test
assert abs(carbon_age(0.5) - 5730) < 1e-9, "Half remaining: one half-life."
assert abs(carbon_age(0.25) - 11460) < 1e-9, "A quarter: two half-lives, not 1.5 of them."
assert abs(carbon_age(0.8) - 1844.6) < 0.1, "80% remaining."
"SUCCESS: You dated a sample with the decay law."
```
Hint: The decay is exponential, not linear: solve fraction = e^{−λt} with λ = ln 2/t½, so t = −ln(fraction)/λ.
:::

## 4. Tumour growth: the Gompertz model

Tumours, and many organisms, grow quickly when small and slow down as they approach a maximum size, but often with a different shape from the logistic curve. The **Gompertz model** says the relative growth rate falls with the logarithm of size: y′ = r·y·ln(K/y). It is separable, and the substitution u = ln(y/K) makes it simple: u′ = y′/y = −r·u, so u decays exponentially, and y = K·exp(ln(y₀/K)·e^{−rt}).

Compared with a logistic curve with the same r and K, the Gompertz curve rises earlier and approaches its limit more slowly, with its fastest growth at y = K/e ≈ 0.37K instead of K/2. Fitting both models to measured tumour volumes, and seeing which describes the data better, helps oncologists predict growth and plan treatment. Here the separated solution gives a formula with three interpretable numbers, compared below with a numerical solution.

::: math
\[ y' = r y \ln\frac Ky, \qquad u = \ln\frac yK:\ u' = -r u, \qquad y(t) = K\exp\Big(\ln\frac{y_0}{K}\,e^{-rt}\Big), \qquad \text{fastest growth at } y = \frac Ke \]
In code: for r = 0.1 per day, K = 1000 mm³ and y₀ = 10 mm³, compare the Gompertz formula with `solve_ivp`, find where growth is fastest, and compare with the logistic curve with the same r, K and y₀.
:::

Predict before running: which reaches 500 mm³ first, the Gompertz tumour or the logistic one?

```python type
r, K, y0 = 0.1, 1000.0, 10.0
gomp = lambda tt: K * np.exp(np.log(y0 / K) * np.exp(-r * tt))
logi = lambda tt: K / (1 + (K / y0 - 1) * np.exp(-r * tt))
sol = solve_ivp(lambda tt, yv: [r * yv[0] * math.log(K / yv[0])], (0, 100), [y0], t_eval=[10, 30, 60], rtol=1e-10, atol=1e-10)
for tt, yn in zip(sol.t, sol.y[0]):
    print(f"t = {tt:.0f} days: Gompertz formula {gomp(tt):.4f}, solve_ivp {yn:.4f}, logistic {logi(tt):.4f}")
ts = np.linspace(0, 100, 10001)
gp = np.gradient(gomp(ts), ts)
print(f"fastest Gompertz growth at y = {gomp(ts)[gp.argmax()]:.1f} (K/e = {K / math.e:.1f}), t = {ts[gp.argmax()]:.2f} days")
for name, fn in (("Gompertz", gomp), ("logistic", logi)):
    print(f"{name} reaches 500 at t = {ts[np.argmax(fn(ts) >= 500)]:.2f} days")
plt.plot(ts, gomp(ts), label="Gompertz"); plt.plot(ts, logi(ts), label="logistic")
plt.xlabel("days"); plt.ylabel("volume (mm^3)"); plt.legend(); plt.show()
```

```output
t = 10 days: Gompertz formula 183.7558, solve_ivp 183.7558, logistic 26.7236
t = 30 days: Gompertz formula 795.1075, solve_ivp 795.1075, logistic 168.6648
t = 60 days: Gompertz formula 988.6498, solve_ivp 988.6498, logistic 802.9572
fastest Gompertz growth at y = 367.8 (K/e = 367.9), t = 15.27 days
Gompertz reaches 500 at t = 18.94 days
logistic reaches 500 at t = 45.96 days
```

The formula matches the numerical solution to four decimals. The Gompertz tumour grows fastest at about 368 mm³, which is K/e, around day 15, and reaches 500 mm³ at about day 19, while the logistic tumour, starting at the same size, reaches 500 only at about day 46. Early on the Gompertz curve grows much faster; later it approaches K more slowly. The two models with the same parameters make very different predictions, which is why the choice of model matters.

## 5. Fitting a separable model by straightening the data

A separable model often has a solution that becomes a straight line after a transformation. For the tank, √h is linear in t; for decay, ln N is linear in t; for Gompertz, ln(ln(K/y)) is linear in t. Taking the transformation of the measurements and fitting a straight line by least squares then estimates the model's constant. This is quick and reveals at a glance whether the model fits, since curved transformed data means the model is wrong.

There is a catch: the transformation also transforms the measurement errors. Taking √h or ln N stretches the errors where the values are small, so the least-squares line gives too much weight to the least reliable points. For a precise estimate it is better to fit the original model directly with nonlinear least squares, using the straight-line fit as the starting guess, a standard workflow in experimental science.

::: math
\[ \sqrt{h(t)} = \sqrt{h_0} - \frac c2\,t, \qquad \ln N(t) = \ln N_0 - \lambda t, \qquad \text{fit a line to the transformed data, then refine with nonlinear least squares} \]
In code: simulate noisy depth readings of the draining tank every 20 s (noise ±5 mm), fit a line to √h to estimate the hole size a, refine with `scipy.optimize.curve_fit` on h itself, and compare both estimates with the true 10 cm², first for one experiment and then over 200 repeated experiments.
:::

Predict before running: over many experiments, which estimate of the hole area will be closer to the truth on average, the straight-line fit or the direct fit?

```python type
from scipy.optimize import curve_fit
rng = np.random.default_rng(8)
t_meas = np.arange(0, 421, 20.0)
model = lambda tt, area, hstart: np.maximum(np.sqrt(hstart) - area / (2 * A) * math.sqrt(2 * g) * tt, 0) ** 2
def estimate(h_meas):
    keep = h_meas > 0
    slope, intercept = np.polyfit(t_meas[keep], np.sqrt(h_meas[keep]), 1)
    a_line = -2 * slope * A / math.sqrt(2 * g)
    (a_fit, _), _ = curve_fit(model, t_meas, h_meas, p0=[a_line, intercept ** 2])
    return a_line, a_fit
a_line, a_fit = estimate(h_exact(t_meas) + rng.normal(0, 0.005, t_meas.size))
print(f"one experiment: straight-line fit {a_line * 1e4:.3f} cm^2, direct fit {a_fit * 1e4:.3f} cm^2 (true {a * 1e4:.3f})")
errs = np.array([estimate(h_exact(t_meas) + rng.normal(0, 0.005, t_meas.size)) for _ in range(200)]) - a
print(f"200 experiments: typical (RMS) error straight-line {np.sqrt(np.mean(errs[:, 0] ** 2)) / a:.2%}, direct fit {np.sqrt(np.mean(errs[:, 1] ** 2)) / a:.2%}")
print(f"average bias: straight-line {np.mean(errs[:, 0]) / a:+.2%}, direct fit {np.mean(errs[:, 1]) / a:+.2%}")
```

```output
one experiment: straight-line fit 9.919 cm^2, direct fit 9.864 cm^2 (true 10.000)
200 experiments: typical (RMS) error straight-line 0.96%, direct fit 0.44%
average bias: straight-line -0.09%, direct fit -0.04%
```

In the single experiment the straight-line fit happens to land closer, 9.92 against 9.86 cm²: with one set of noisy readings either method can win. Over 200 experiments the picture is clear. The direct fit's typical error is about 0.44%, less than half the straight-line fit's 0.96%, because the square root magnifies the noise in the last readings, where the tank is nearly empty, and the straight line gives those unreliable points too much influence. Neither method is noticeably biased here. The straight line still did its job: it gave the starting guess that made the nonlinear fit converge, and one experiment is never enough to compare two methods.

::: challenge The Gompertz solution [medium]
Write `gompertz(t, y0, r, K)` returning the solution of y′ = ry ln(K/y) with y(0) = y0 at time t, from the separated formula.
```python starter
def gompertz(t, y0, r, K):
    return K / (1 + (K / y0 - 1) * math.exp(-r * t))
```
```python solution
def gompertz(t, y0, r, K):
    return K * math.exp(math.log(y0 / K) * math.exp(-r * t))
```
```python test
_sol = solve_ivp(lambda tt, yv: [0.1 * yv[0] * math.log(1000 / yv[0])], (0, 40), [10.0], rtol=1e-11, atol=1e-11)
assert abs(gompertz(40, 10, 0.1, 1000) - _sol.y[0][-1]) < 1e-5, "Must match a numerical solution of the Gompertz equation."
assert abs(gompertz(0, 25, 0.3, 500) - 25) < 1e-12, "At t = 0 the solution is y0."
assert abs(gompertz(1e3, 25, 0.3, 500) - 500) < 1e-9, "It approaches K."
"SUCCESS: You solved the Gompertz equation by separation."
```
Hint: With u = ln(y/K), the equation becomes u′ = −ru, so u(t) = u(0)e^{−rt}. Then y = K·e^u. The logistic formula belongs to a different equation.
:::

## Reference: separable equations

- dy/dt = g(t)h(y): ∫dy/h(y) = ∫g(t) dt + C; fix C from the starting value.
- Check the equilibria h(y*) = 0 separately (lost solutions); note the interval where the formula is valid.
- Torricelli: √h falls linearly; empty at T = (A/a)√(2h₀/g).
- Decay: N = N₀e^{−λt}, t½ = ln 2/λ; age = −(t½/ln 2) ln(N/N₀); Δt ≈ (t½/ln 2)ΔN/N.
- Gompertz: y = K exp(ln(y₀/K)e^{−rt}), fastest growth at K/e.
- Fit by straightening (√h, ln N linear in t), then refine with nonlinear least squares on the original data.

As a transfer task, the velocity of a skydiver falling with air resistance proportional to the square of speed obeys v′ = g − kv², with g = 9.81 m/s² and k = 0.004 per metre. Separate the variables, use partial fractions to integrate, and find v(t) from rest. Determine the terminal velocity, the time to reach 95% of it, and check your formula with `solve_ivp`. The next lesson solves equations that are linear in y but not separable: linear first-order equations.
