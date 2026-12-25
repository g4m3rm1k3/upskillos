# Linear approximation and differentials

Zoom in far enough on any smooth curve and it looks straight. That simple observation is one of the most useful ideas in applied mathematics. Physicists replace sin θ by θ to solve the pendulum. Engineers replace a nonlinear sensor by a straight-line calibration near its working point. Every error estimate of the form "a 1% error in the radius gives a 3% error in the volume" is a straight-line approximation. Relativity reduces to Newton's ½mv² at everyday speeds the same way. The tool is the tangent line, used as a stand-in for the function: the **linear approximation**.

This lesson builds the approximation from the [derivative](#/notebook-lab?lesson=math-derivative-rules), measures how its error grows with distance, and tests the small-angle approximation in the pendulum. It then uses **differentials** to propagate measurement errors, checks them against simulation, derives the binomial approximation and applies it to relativity, and turns the error bound into a rule for how far an approximation can be trusted.

Prerequisites: [the derivative and its basic rules](#/notebook-lab?lesson=math-derivative-rules), [higher derivatives](#/notebook-lab?lesson=math-higher-derivatives) and [propagating measurement error](#/notebook-lab?lesson=math-error-propagation). Run the demos in order: the first one imports the libraries the rest use.

## 1. The tangent line as an approximation

Near a point a, a differentiable function is close to its tangent line: f(x) ≈ L(x) = f(a) + f′(a)(x − a). To estimate √4.1, use f(x) = √x at a = 4, where f(4) = 2 and f′(4) = 1/(2√4) = ¼. Then √4.1 ≈ 2 + 0.1/4 = 2.025, while the true value is 2.02485…, an error of about 0.00016. Before calculators, tables of values plus this correction were how people computed.

The error is not random: it grows like the square of the distance from a. The next term of the expansion is ½f″(a)(x − a)², so halving the distance quarters the error. That is the precise meaning of "the curve looks straight when you zoom in": the gap between curve and tangent shrinks faster than the distance itself. The sign of f″ tells you which way the error goes. √x is concave down, so its tangent lies above it and the approximation overestimates.

::: math
\[ f(x) \approx L(x) = f(a) + f'(a)(x-a), \qquad f(x) - L(x) \approx \tfrac12 f''(a)(x-a)^2 \]
- f″ < 0 (concave down): the tangent lies above the curve and L overestimates. f″ > 0: L underestimates.
In code: approximate √x near 4 at several distances, compare the error with ½f″(4)(x − 4)², and plot the curve with its tangent.
:::

Predict before running: when the distance from 4 is halved from 0.4 to 0.2, by what factor does the error shrink?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

a = 4.0
f = math.sqrt; df = lambda x: 0.5 / math.sqrt(x); d2f = lambda x: -0.25 * x ** -1.5
L = lambda x: f(a) + df(a) * (x - a)
for dx in (0.8, 0.4, 0.2, 0.1, 0.05):
    xv = a + dx
    err = L(xv) - f(xv)
    print(f"x = {xv:4.2f}: sqrt {f(xv):.6f}, tangent {L(xv):.6f}, error {err:.2e}, predicted -f''/2 dx^2 = {-0.5 * d2f(a) * dx ** 2:.2e}")
xs = np.linspace(0.5, 9, 200)
plt.plot(xs, np.sqrt(xs), label="sqrt(x)"); plt.plot(xs, 2 + (xs - 4) / 4, "--", label="tangent at 4"); plt.plot([4], [2], "o")
plt.legend(); plt.title("the tangent lies above a concave-down curve")
plt.show()
```

```output
x = 4.80: sqrt 2.190890, tangent 2.200000, error 9.11e-03, predicted -f''/2 dx^2 = 1.00e-02
x = 4.40: sqrt 2.097618, tangent 2.100000, error 2.38e-03, predicted -f''/2 dx^2 = 2.50e-03
x = 4.20: sqrt 2.049390, tangent 2.050000, error 6.10e-04, predicted -f''/2 dx^2 = 6.25e-04
x = 4.10: sqrt 2.024846, tangent 2.025000, error 1.54e-04, predicted -f''/2 dx^2 = 1.56e-04
x = 4.05: sqrt 2.012461, tangent 2.012500, error 3.88e-05, predicted -f''/2 dx^2 = 3.91e-05
```

The tangent overestimates √x at every point, because √x is concave down. The error matches the prediction ½|f″(4)|(x − 4)² = (x − 4)²/64 closely, and halving the distance divides the error by about four: 0.0024 at a distance of 0.4, 0.00062 at 0.2. At 4.1 the tangent gives 2.025 against the true 2.02485. In the plot, the dashed tangent hugs the curve near 4 and drifts away far from it.

::: challenge Build a linear approximation [easy]
Write `linearize(f, df, a)` that returns a new function L(x) = f(a) + f′(a)(x − a), where f and df are functions. Then use it to define `cube_root_of_8_3`, the linear approximation of ∛8.3 using the tangent of ∛x at a = 8.
```python starter
def linearize(f, df, a):
    return lambda x: f(x) + df(a) * (x - a)

cube_root_of_8_3 = linearize(lambda x: x ** (1 / 3), lambda x: x ** (-2 / 3) / 3, 8)(8.3)
```
```python solution
def linearize(f, df, a):
    fa, dfa = f(a), df(a)
    return lambda x: fa + dfa * (x - a)

cube_root_of_8_3 = linearize(lambda x: x ** (1 / 3), lambda x: x ** (-2 / 3) / 3, 8)(8.3)
```
```python test
_L = linearize(math.sqrt, lambda x: 0.5 / math.sqrt(x), 4.0)
assert math.isclose(_L(4.1), 2.025), "The tangent at 4 uses f(a) = 2, not f(x): L(4.1) = 2 + 0.1/4."
assert math.isclose(cube_root_of_8_3, 2 + 0.3 / 12), "The cube root at 8 is 2 and its slope is 1/(3 x 4) = 1/12."
assert abs(cube_root_of_8_3 - 8.3 ** (1 / 3)) < 1e-3, "The approximation is good to about three decimals."
"SUCCESS: You built a tangent-line approximation."
```
Hint: L uses the value and slope at a only: f(a) + f′(a)(x − a). The starter uses f(x), which is the very thing being approximated.
:::

## 2. The small-angle approximation

Near θ = 0, sin θ ≈ θ (in radians), because sin 0 = 0 and the slope there is cos 0 = 1. The error is even smaller than the general rule suggests: since sin is odd, its second derivative at 0 vanishes, and the first neglected term is −θ³/6. So the relative error is about θ²/6: under 1% up to about 14°. The companion approximation cos θ ≈ 1 − θ²/2 comes from the next order.

A pendulum's exact equation of motion contains sin θ, which has no simple solution. Replacing sin θ by θ turns it into the simple harmonic motion of [the last derivatives lesson](#/notebook-lab?lesson=math-exponential-log-and-trig-derivatives), with period T = 2π√(L/g), independent of the swing's size. That is why pendulum clocks work. For larger swings the true period grows; at 30° it is about 1.7% longer, enough to make a clock lose 25 minutes a day, which is why clockmakers keep swings small.

::: math
\[ \sin\theta \approx \theta, \qquad \frac{\theta - \sin\theta}{\sin\theta} \approx \frac{\theta^2}{6}, \qquad T_0 = 2\pi\sqrt{\frac Lg}, \qquad T(\theta_0) \approx T_0\Big(1 + \frac{\theta_0^2}{16}\Big) \]
- $\theta_0$: the amplitude of the swing, in radians. The correction term comes from the next order of the exact period formula.
In code: tabulate the relative error of sin θ ≈ θ, then compute a 1 m pendulum's exact period by simulating the full equation for several amplitudes and compare with T₀ and the corrected formula.
:::

Predict before running: up to roughly what angle is sin θ ≈ θ accurate to 1%?

```python type
for deg in (1, 5, 10, 14, 20, 30, 45):
    th = math.radians(deg)
    print(f"{deg:2d} deg: theta {th:.5f}, sin {math.sin(th):.5f}, relative error {(th - math.sin(th)) / math.sin(th):.3%}, theta^2/6 = {th * th / 6:.3%}")
g, Lp = 9.81, 1.0
T0 = 2 * math.pi * math.sqrt(Lp / g)
def period(theta0, dt=1e-5):
    th, w, t = theta0, 0.0, 0.0
    while th > 0:
        w -= g / Lp * math.sin(th) * dt
        th_prev = th
        th += w * dt
        t += dt
    t_cross = t - dt * th / (th - th_prev)
    return 4 * t_cross
print(f"small-angle period T0 = {T0:.4f} s")
for deg in (5, 15, 30, 60):
    th0 = math.radians(deg)
    print(f"amplitude {deg:2d} deg: simulated period {period(th0):.4f} s, corrected formula {T0 * (1 + th0 ** 2 / 16):.4f} s, longer than T0 by {(period(th0) / T0 - 1):.2%}")
```

```output
 1 deg: theta 0.01745, sin 0.01745, relative error 0.005%, theta^2/6 = 0.005%
 5 deg: theta 0.08727, sin 0.08716, relative error 0.127%, theta^2/6 = 0.127%
10 deg: theta 0.17453, sin 0.17365, relative error 0.510%, theta^2/6 = 0.508%
14 deg: theta 0.24435, sin 0.24192, relative error 1.002%, theta^2/6 = 0.995%
20 deg: theta 0.34907, sin 0.34202, relative error 2.060%, theta^2/6 = 2.031%
30 deg: theta 0.52360, sin 0.50000, relative error 4.720%, theta^2/6 = 4.569%
45 deg: theta 0.78540, sin 0.70711, relative error 11.072%, theta^2/6 = 10.281%
small-angle period T0 = 2.0061 s
amplitude  5 deg: simulated period 2.0070 s, corrected formula 2.0070 s, longer than T0 by 0.05%
amplitude 15 deg: simulated period 2.0147 s, corrected formula 2.0147 s, longer than T0 by 0.43%
amplitude 30 deg: simulated period 2.0410 s, corrected formula 2.0404 s, longer than T0 by 1.74%
amplitude 60 deg: simulated period 2.1529 s, corrected formula 2.1436 s, longer than T0 by 7.32%
```

The relative error of sin θ ≈ θ follows θ²/6 closely and reaches 1% at about 14°. The small-angle period of a 1 m pendulum is 2.006 s. The simulated exact period, found by stepping the full equation with sin θ until the pendulum first passes the bottom (a quarter period), is barely longer for a 5° swing and about 1.7% longer at 30°, and the corrected formula tracks it well up to 30°; at 60° the true period is about 7% longer and the correction starts to fall behind.

## 3. Differentials and measurement error

The **differential** form of the linear approximation is dy = f′(x) dx: a small change dx in the input causes a change of about dy in the output. Read dx as a measurement error and dy is the resulting error in a computed quantity. A sphere's radius measured as 10.0 ± 0.1 cm gives a volume V = (4/3)πr³ with dV = 4πr² dr ≈ 126 cm³, out of about 4,189 cm³.

Dividing by the value gives the relative form, often more useful: dV/V = 3 dr/r. A 1% error in the radius becomes a 3% error in the volume, because the exponent 3 multiplies relative errors. In general, for y = c xⁿ, the relative error in y is |n| times that in x. [Propagating measurement error](#/notebook-lab?lesson=math-error-propagation) used this rule; differentials explain where it comes from. They are first-order: accurate when the relative error is small, and a simulation is the honest check when it is not.

::: math
\[ dy = f'(x)\,dx, \qquad V = \tfrac43\pi r^3: \;dV = 4\pi r^2\,dr, \quad \frac{dV}{V} = 3\,\frac{dr}{r}, \qquad y = cx^n: \;\frac{dy}{y} = n\,\frac{dx}{x} \]
- For a random error with standard deviation σ_x, the output's standard deviation is about |f′(x)| σ_x.
In code: compute the volume error from the differential, check it with 100,000 simulated measurements of the radius with standard deviation 0.1 cm, and repeat for a much larger error where the differential starts to fail.
:::

Predict before running: if the radius error is 10% instead of 1%, will the volume's error still be three times as large?

```python type
r0 = 10.0
V = lambda r: 4 / 3 * math.pi * r ** 3
rng = np.random.default_rng(0)
for sd in (0.1, 1.0, 3.0):
    dV = 4 * math.pi * r0 ** 2 * sd
    sims = V(r0 + sd * rng.normal(size=100_000))
    print(f"radius sd {sd:3.1f} cm ({sd / r0:.0%}): differential predicts sd(V) = {dV:7.1f} ({dV / V(r0):.1%}), simulation {sims.std():7.1f} ({sims.std() / V(r0):.1%}), mean V shifts by {sims.mean() - V(r0):+.1f}")
```

```output
radius sd 0.1 cm (1%): differential predicts sd(V) =   125.7 (3.0%), simulation   125.7 (3.0%), mean V shifts by +1.1
radius sd 1.0 cm (10%): differential predicts sd(V) =  1256.6 (30.0%), simulation  1284.6 (30.7%), mean V shifts by +127.7
radius sd 3.0 cm (30%): differential predicts sd(V) =  3769.9 (90.0%), simulation  4414.7 (105.4%), mean V shifts by +1135.1
```

For a radius error of 0.1 cm, 1%, the differential predicts a volume error of 126 cm³, 3%, and the simulation agrees. At 10% the prediction is 30% while the simulation gives about 31%, and the average volume has drifted upward, because the cube curves upward and large radii add more volume than small ones remove. At 30% the first-order rule is clearly off: it predicts 90% where the simulation gives about 105%, and the mean volume has risen by over a quarter. Differentials are a small-error tool.

::: challenge Propagate an error with a differential [medium]
Write `propagate(f, df, x, dx)` returning (dy, rel): dy = |f′(x)|·dx, the first-order error in f(x) caused by an error dx in x, and rel = dy/|f(x)|, the relative error. Then use it to define `area_error`, the relative error in the area A = πr² of a circle whose radius r = 5 has an error of 0.05.
```python starter
def propagate(f, df, x, dx):
    dy = abs(f(x + dx) - f(x))
    return dy, dy / abs(f(x))

area_error = propagate(lambda r: math.pi * r * r, lambda r: 2 * math.pi * r, 5, 0.05)[1]
```
```python solution
def propagate(f, df, x, dx):
    dy = abs(df(x)) * dx
    return dy, dy / abs(f(x))

area_error = propagate(lambda r: math.pi * r * r, lambda r: 2 * math.pi * r, 5, 0.05)[1]
```
```python test
_dy, _rel = propagate(lambda r: 4 / 3 * math.pi * r ** 3, lambda r: 4 * math.pi * r * r, 10, 0.1)
assert math.isclose(_dy, 4 * math.pi * 100 * 0.1), "Use the derivative: dy = |f'(x)| dx, not the difference f(x + dx) - f(x)."
assert math.isclose(_rel, 0.03), "A 1% radius error is a 3% volume error."
assert math.isclose(area_error, 0.02), "Area goes as r^2: a 1% radius error is a 2% area error."
_dy, _rel = propagate(math.log, lambda t: 1 / t, 100.0, 1.0)
assert math.isclose(_dy, 0.01), "log x: dy = dx / x, so a 1% error in x is an absolute error of 0.01 in log x."
"SUCCESS: You propagated measurement errors with differentials."
```
Hint: The first-order error is |f′(x)|·dx. The starter uses the actual difference, which includes the curvature effects the differential deliberately leaves out.
:::

## 4. The binomial approximation and relativity

Applying the linear approximation to f(x) = (1 + x)ⁿ at x = 0 gives (1 + x)ⁿ ≈ 1 + nx, the **binomial approximation**, valid for any real n when |x| is small. Examples: √(1 + x) ≈ 1 + x/2, 1/(1 + x) ≈ 1 − x, and 1/√(1 − x) ≈ 1 + x/2. It is used constantly in physics to simplify expressions where one quantity is much smaller than another.

Special relativity gives a moving object kinetic energy E_k = (γ − 1)mc², where γ = 1/√(1 − v²/c²). With x = v²/c², the binomial approximation gives γ ≈ 1 + v²/(2c²), so E_k ≈ ½mv²: Newton's formula appears as the linear approximation of Einstein's. The next term of the expansion is (3/8)(v/c)⁴c², which, relative to the main term ½(v/c)²c², is about (3/4)(v/c)², so for a car, a plane or even a satellite, the difference is far too small to notice; for particles in an accelerator, it is everything.

::: math
\[ (1+x)^n \approx 1 + nx, \qquad \gamma = \Big(1 - \frac{v^2}{c^2}\Big)^{-1/2} \approx 1 + \frac{v^2}{2c^2}, \qquad E_k = (\gamma - 1)mc^2 \approx \tfrac12mv^2 \]
- Relative error of ½mv²: about \( \tfrac34(v/c)^2 \).
In code: compare exact relativistic kinetic energy with ½mv² for a 1 kg object at speeds from a car's to 90% of light speed, and check the size of the relative error against (3/4)(v/c)².
:::

Predict before running: at what fraction of light speed does ½mv² first underestimate the true kinetic energy by more than 1%?

```python type
c = 299_792_458.0
def ke_exact(v, m=1.0):
    beta2 = (v / c) ** 2
    return m * c * c * (beta2 / 2 + 3 * beta2 ** 2 / 8 + 5 * beta2 ** 3 / 16) if v / c < 1e-3 else m * c * c * (1 / math.sqrt(1 - beta2) - 1)
for name, v in (("car 30 m/s", 30.0), ("satellite 7.8 km/s", 7800.0), ("1% of c", 0.01 * c), ("10% of c", 0.1 * c), ("50% of c", 0.5 * c), ("90% of c", 0.9 * c)):
    newton = 0.5 * v * v
    rel = (ke_exact(v) - newton) / ke_exact(v)
    print(f"{name:18s}: relative error of 1/2 m v^2 = {rel:.2e}, (3/4)(v/c)^2 = {3 / 4 * (v / c) ** 2:.2e}")
lo, hi = 0.0, 0.99
for _ in range(60):
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if (ke_exact(mid * c) - 0.5 * (mid * c) ** 2) / ke_exact(mid * c) < 0.01 else (lo, mid)
print(f"Newton's formula is 1% low at v = {lo:.4f} c")
```

```output
car 30 m/s        : relative error of 1/2 m v^2 = 7.33e-15, (3/4)(v/c)^2 = 7.51e-15
satellite 7.8 km/s: relative error of 1/2 m v^2 = 5.08e-10, (3/4)(v/c)^2 = 5.08e-10
1% of c           : relative error of 1/2 m v^2 = 7.50e-05, (3/4)(v/c)^2 = 7.50e-05
10% of c          : relative error of 1/2 m v^2 = 7.51e-03, (3/4)(v/c)^2 = 7.50e-03
50% of c          : relative error of 1/2 m v^2 = 1.92e-01, (3/4)(v/c)^2 = 1.88e-01
90% of c          : relative error of 1/2 m v^2 = 6.87e-01, (3/4)(v/c)^2 = 6.07e-01
Newton's formula is 1% low at v = 0.1154 c
```

For a car the relative error is about 7 × 10⁻¹⁵, and for a satellite about 5 × 10⁻¹⁰, matching (3/4)(v/c)², far below anything measurable. At 10% of light speed it is still under 1%, at 0.75%. Newton's formula first falls 1% short at about 11.5% of light speed, where (3/4)(v/c)² = 0.01, and at 90% it captures less than a third of the true energy. The code computes the exact energy with a series for very small speeds, because the direct formula γ − 1 would subtract two nearly equal numbers and lose every digit, the cancellation problem from [condition numbers](#/notebook-lab?lesson=math-condition-numbers) once again.

## 5. How far can you trust it?

The error of the linear approximation is bounded by the second derivative. If |f″| ≤ M between a and x, then |f(x) − L(x)| ≤ (M/2)(x − a)². This is the first case of **Taylor's theorem**, which a later lesson proves. It turns a vague "close to a" into a definite range: to keep the error below a tolerance τ, stay within δ = √(2τ/M) of a.

This is how engineers specify the working range of a linearised model. A thermistor's resistance falls exponentially with temperature, but a straight-line calibration around room temperature is good enough for a range set by the curvature of the exponential and the accuracy needed. The bound is a guarantee, usually pessimistic because M is the worst curvature in the whole interval, but never wrong.

::: math
\[ |f(x) - L(x)| \le \frac M2(x-a)^2 \text{ when } |f''| \le M \text{ between a and x}, \qquad \text{safe distance } \delta = \sqrt{\frac{2\tau}{M}} \]
- A tolerance τ on the error, and a bound M on |f″| over the range considered.
In code: for a thermistor with resistance R(T) = 10,000·e^{−0.04(T − 25)} ohms, linearise at 25 °C, find the temperature range in which the error stays below 100 Ω, using the bound, and compare with the actual range.
:::

Predict before running: will the actual safe range be wider or narrower than the one the bound guarantees?

```python type
R0, B = 10_000.0, 0.04
R = lambda T: R0 * math.exp(-B * (T - 25))
dR = lambda T: -B * R(T)
d2R = lambda T: B * B * R(T)
Lr = lambda T: R(25) + dR(25) * (T - 25)
tau = 100.0
M = d2R(15)
delta = math.sqrt(2 * tau / M)
print(f"bound with M = max|R''| on [15, 35] = {M:.2f} ohm/C^2: safe within +-{delta:.2f} C of 25 C")
Ts = np.linspace(15, 35, 20001)
errs = np.array([abs(R(T) - Lr(T)) for T in Ts])
ok = Ts[errs <= tau]
print(f"actual range with error <= {tau:.0f} ohm: {ok.min():.2f} C to {ok.max():.2f} C")
plt.plot(Ts, errs); plt.axhline(tau, ls="--", color="gray"); plt.axvspan(25 - delta, 25 + delta, alpha=0.15)
plt.xlabel("temperature (C)"); plt.ylabel("error of linear calibration (ohm)")
plt.show()
```

```output
bound with M = max|R''| on [15, 35] = 23.87 ohm/C^2: safe within +-2.89 C of 25 C
actual range with error <= 100 ohm: 21.55 C to 28.62 C
```

The bound, using the largest curvature on 15 °C to 35 °C (at the cold end), guarantees errors under 100 Ω within about ±2.9 °C of 25 °C. The actual range is wider and lopsided: about 21.6 °C to 28.6 °C, because the exponential curves less on the warm side, where resistance is smaller. The bound was cautious, as guarantees usually are, but it was never violated. The shaded band in the plot is the guaranteed range; the curve stays under the dashed tolerance a little beyond it.

::: challenge Safe range of a linear approximation [medium]
Write `safe_radius(M, tol)` returning δ = √(2·tol/M), the distance from a within which the tangent-line error is guaranteed to be at most tol when |f″| ≤ M. Then write `check_bound(f, df, a, M, tol)` that samples 1001 evenly spaced points in [a − δ, a + δ] and returns `True` if the actual error |f(x) − L(x)| never exceeds tol (plus 1e-12 for rounding). Return `math.inf` from `safe_radius` when M = 0.
```python starter
def safe_radius(M, tol):
    return 2 * tol / M

def check_bound(f, df, a, M, tol):
    d = safe_radius(M, tol)
    xs = np.linspace(a - d, a + d, 1001)
    return bool(np.all(np.abs([f(x) - (f(a) + df(a) * (x - a)) for x in xs]) <= tol))
```
```python solution
def safe_radius(M, tol):
    return math.inf if M == 0 else math.sqrt(2 * tol / M)

def check_bound(f, df, a, M, tol):
    d = safe_radius(M, tol)
    xs = np.linspace(a - d, a + d, 1001)
    return bool(np.all(np.abs([f(x) - (f(a) + df(a) * (x - a)) for x in xs]) <= tol + 1e-12))
```
```python test
assert math.isclose(safe_radius(2.0, 0.01), 0.1), "For |f''| <= 2 and tol 0.01: (M/2) d^2 = tol gives d = sqrt(2 tol / M) = 0.1."
assert safe_radius(0, 1) == math.inf, "A straight line is approximated exactly everywhere."
assert check_bound(math.sin, math.cos, 0.3, 1.0, 1e-3) is True, "|sin''| <= 1 everywhere, so the bound holds."
assert check_bound(lambda t: t * t, lambda t: 2 * t, 1.0, 2.0, 0.01) is True, "For x^2 the bound is exact: the error is (x - a)^2 and reaches tol at the edges."
"SUCCESS: You turned the second-derivative bound into a guaranteed working range."
```
Hint: Setting (M/2)δ² = tol gives δ = √(2·tol/M); the starter forgets the square root. For x² the error equals the bound exactly at the edges, so allow 1e-12 for rounding.
:::

## Reference: linear approximation and differentials

- Tangent line: f(x) ≈ f(a) + f′(a)(x − a); error ≈ ½f″(a)(x − a)², so halving the distance quarters the error.
- Small angles: sin θ ≈ θ (relative error θ²/6), cos θ ≈ 1 − θ²/2; pendulum period 2π√(L/g) for small swings.
- Differentials: dy = f′(x) dx; for y = cxⁿ, relative errors multiply by |n|; first-order only.
- Binomial: (1 + x)ⁿ ≈ 1 + nx; relativity's (γ − 1)mc² ≈ ½mv².
- Guarantee: |f(x) − L(x)| ≤ (M/2)(x − a)² with |f″| ≤ M; safe distance √(2τ/M).

As a transfer task, the height of a tall building is found by measuring the angle of elevation θ to its top from 100 m away: h = 100 tan θ. If θ = 50° is measured with an error of ±0.5°, use a differential to estimate the error in h, check it by computing h at 49.5° and 50.5°, and find the angle at which the same angle error gives the smallest relative error in h. The next lesson uses derivatives to find the best: optimisation.
