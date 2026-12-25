# Runge–Kutta and solve_ivp

Every simulation in the last few lessons called `solve_ivp`, and it returned answers accurate to ten digits in a fraction of a second. [Euler's method](#/notebook-lab?lesson=math-eulers-method) explained the basic idea, stepping along the slope, and showed that it is too inaccurate for serious work: its error shrinks only in proportion to the step. Heun's method, which averages two slopes, did much better. **Runge–Kutta methods** push this idea further: by sampling the slope at a few cleverly chosen points inside each step and combining them with the right weights, they cancel more and more terms of the error. The classic fourth-order method, RK4, has been a workhorse of science and engineering for over a century.

This lesson writes RK4 for systems of equations and measures its order, compares methods by the work needed for a given accuracy, builds an **adaptive** solver that chooses its own step size and uses it on a comet's orbit, then opens up `solve_ivp`: what its tolerances mean, why its default settings can mislead, and how its **events** find moments such as a ball hitting the ground. After this lesson, `solve_ivp` should no longer be a black box.

Prerequisites: [Euler's method](#/notebook-lab?lesson=math-eulers-method), [second-order linear equations](#/notebook-lab?lesson=math-second-order-linear) and [numerical integration](#/notebook-lab?lesson=math-numerical-integration). Run the demos in order: the first one defines the methods the rest use.

## 1. Four slopes per step: RK4

For a single step from (t, y) with step h, RK4 evaluates the slope four times: k₁ at the start; k₂ at the midpoint, using k₁ to get there; k₃ at the midpoint again, using k₂; and k₄ at the end, using k₃. It then moves by h times the weighted average (k₁ + 2k₂ + 2k₃ + k₄)/6. When the slope depends only on t, this reduces exactly to [Simpson's rule](#/notebook-lab?lesson=math-numerical-integration), whose weights 1, 4, 1 over the start, middle and end become 1, 2 + 2, 1 here.

The weights are chosen so that the step matches the Taylor series of the true solution up to the h⁴ term. The error made in one step is then of order h⁵, and over the whole interval, with 1/h steps, of order h⁴: halving the step divides the error by 16. The same code works for systems of equations if y is a NumPy array, which covers every second-order equation once it is written as a first-order system.

::: math
\[ k_1 = f(t, y),\ k_2 = f\big(t + \tfrac h2, y + \tfrac h2 k_1\big),\ k_3 = f\big(t + \tfrac h2, y + \tfrac h2 k_2\big),\ k_4 = f(t + h, y + hk_3), \qquad y_{\text{new}} = y + \frac h6(k_1 + 2k_2 + 2k_3 + k_4) \]
In code: write Euler, Heun and RK4 for systems, then measure RK4's error for y′ = y on [0, 1] as the number of steps doubles, and for the oscillator y″ = −y over one period.
:::

Predict before running: with 10 steps, RK4's error for e is about 2 × 10⁻⁶. What will it be with 40 steps?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

def euler(f, t0, y0, h, n):
    y, t = np.array(y0, float), t0
    for _ in range(n):
        y, t = y + h * f(t, y), t + h
    return y
def heun(f, t0, y0, h, n):
    y, t = np.array(y0, float), t0
    for _ in range(n):
        k1 = f(t, y); k2 = f(t + h, y + h * k1)
        y, t = y + h / 2 * (k1 + k2), t + h
    return y
def rk4(f, t0, y0, h, n):
    y, t = np.array(y0, float), t0
    for _ in range(n):
        k1 = f(t, y); k2 = f(t + h / 2, y + h / 2 * k1); k3 = f(t + h / 2, y + h / 2 * k2); k4 = f(t + h, y + h * k3)
        y, t = y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), t + h
    return y

grow = lambda t, y: y
prev = None
for n in (10, 20, 40, 80):
    err = abs(rk4(grow, 0, [1.0], 1 / n, n)[0] - math.e)
    print(f"y' = y, {n:3d} steps: error {err:.3e}" + (f", ratio {prev / err:.2f}" if prev else ""))
    prev = err
osc = lambda t, s: np.array([s[1], -s[0]])
for n in (20, 40, 80):
    end = rk4(osc, 0, [1.0, 0.0], 2 * math.pi / n, n)
    print(f"oscillator, one period in {n} steps: position error {abs(end[0] - 1):.3e}")
```

```output
y' = y,  10 steps: error 2.084e-06
y' = y,  20 steps: error 1.358e-07, ratio 15.35
y' = y,  40 steps: error 8.666e-09, ratio 15.67
y' = y,  80 steps: error 5.473e-10, ratio 15.83
oscillator, one period in 20 steps: position error 1.320e-04
oscillator, one period in 40 steps: position error 4.160e-06
oscillator, one period in 80 steps: position error 1.303e-07
```

RK4 with only 10 steps gives e with an error of 2.1 × 10⁻⁶, about as accurate as Euler's method with a million steps. Each doubling of the step count divides the error by close to 16 (15.4, 15.7, 15.8, approaching 16 as the steps shrink), the signature of a fourth-order method, so 40 steps give about 8.7 × 10⁻⁹. For the oscillator, 20 steps per period give a position error of about 1.3 × 10⁻⁴ and 80 steps about 1.3 × 10⁻⁷, falling about 32-fold per halving, even faster. The reason is where it is measured: at the top of the swing, a small error in timing hardly changes the position, so only the error in amplitude shows, and over one period that shrinks faster than h⁴.

::: challenge One RK4 step [medium]
Write `rk4_step(f, t, y, h)` that takes one RK4 step for y′ = f(t, y), where y is a NumPy array, and returns the new y.
```python starter
def rk4_step(f, t, y, h):
    return y + h * f(t, y)
```
```python solution
def rk4_step(f, t, y, h):
    k1 = f(t, y)
    k2 = f(t + h / 2, y + h / 2 * k1)
    k3 = f(t + h / 2, y + h / 2 * k2)
    k4 = f(t + h, y + h * k3)
    return y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
```
```python test
_y = rk4_step(lambda t, y: y, 0.0, np.array([1.0]), 0.1)
assert abs(_y[0] - (1 + 0.1 + 0.01 / 2 + 0.001 / 6 + 0.0001 / 24)) < 1e-15, "For y' = y one step reproduces the Taylor series of e^h up to h^4."
_s = np.array([1.0, 0.0])
for _ in range(100):
    _s = rk4_step(lambda t, s: np.array([s[1], -s[0]]), 0.0, _s, 2 * math.pi / 100)
assert abs(_s[0] - 1) < 1e-6 and abs(_s[1]) < 1e-6, "One period of the oscillator in 100 steps."
assert abs(rk4_step(lambda t, y: np.array([3 * t * t]), 1.0, np.array([1.0]), 1.0)[0] - 8) < 1e-12, "With f depending only on t it is Simpson's rule, exact for t^3: 1 + (2^3 - 1^3)."
"SUCCESS: You wrote the classic Runge-Kutta step."
```
Hint: Each k uses the previous one to reach its sample point: k₂ and k₃ at t + h/2, k₄ at t + h. Then combine with weights 1, 2, 2, 1 over 6.
:::

## 2. Work for a given accuracy

A fair comparison counts the cost, the number of times f is evaluated, since in real problems evaluating f dominates the time. Euler uses one evaluation per step, Heun two and RK4 four. With error C·hᵖ for a method of order p, reaching an error ε needs h ≈ (ε/C)^{1/p}, so the number of steps grows like ε^{−1/p}. For a high accuracy, a higher order wins by an enormous margin: each extra factor of 10 in accuracy costs Euler 10 times more work, Heun about 3.2 times and RK4 only about 1.8 times.

The table in the demo is called a **work–precision** comparison, and it is how numerical analysts choose methods. It also shows why methods of order higher than 4 exist: for very tight accuracy, the extra slopes per step pay for themselves, which is why `solve_ivp` uses a fifth-order method by default and offers an eighth-order one (DOP853).

::: math
\[ \varepsilon \approx C h^p \;\Rightarrow\; n = \frac Th \approx T\Big(\frac C\varepsilon\Big)^{1/p}, \qquad \text{cost} = n \times \text{stages} \]
In code: for one period of the oscillator, find the number of steps each method needs to get the position within 10⁻³ and 10⁻⁸ (doubling the steps until it does), and print the function evaluations.
:::

Predict before running: how many function evaluations does RK4 need for an error of 10⁻⁸ over one period?

```python type
def steps_needed(method, tol, n_max=2 ** 21):
    n = 4
    while n <= n_max:
        end = method(osc, 0, [1.0, 0.0], 2 * math.pi / n, n)
        if abs(end[0] - 1) < tol:
            return n
        n *= 2
    return None
for tol in (1e-3, 1e-8):
    for name, method, stages in (("Euler", euler, 1), ("Heun", heun, 2), ("RK4", rk4, 4)):
        if name == "Euler" and tol < 1e-6:
            n_est = steps_needed(euler, 1e-3) * 1e5
            print(f"tol {tol:.0e}: Euler would need about {n_est:.1e} steps (100,000 times its 1e-3 count): skipped")
            continue
        n = steps_needed(method, tol)
        print(f"tol {tol:.0e}: {name:5s} {n:7d} steps = {n * stages:7d} evaluations")
```

```output
tol 1e-03: Euler   32768 steps =   32768 evaluations
tol 1e-03: Heun       64 steps =     128 evaluations
tol 1e-03: RK4        16 steps =      64 evaluations
tol 1e-08: Euler would need about 3.3e+09 steps (100,000 times its 1e-3 count): skipped
tol 1e-08: Heun     4096 steps =    8192 evaluations
tol 1e-08: RK4       256 steps =    1024 evaluations
```

For an error of 10⁻³, Euler needs 32,768 steps (doubling until it succeeds), Heun 64 steps (128 evaluations) and RK4 only 16 steps (64 evaluations): five hundred times less work than Euler. For 10⁻⁸, Euler would need around three billion steps, Heun 4,096 steps (8,192 evaluations), and RK4 just 256 steps, 1,024 evaluations, eight times less than Heun. The higher order matters more the more accuracy is wanted.

## 3. Letting the solver choose its step

A fixed step wastes effort wherever the solution changes slowly and loses accuracy where it changes fast. A comet on a long ellipse, for example, crawls far from the Sun and whips around it at close approach. An **adaptive** solver estimates the error of each step and adjusts the step size: shrinking it where the error is too large, growing it where the error is comfortably small. One simple way to estimate the error is **step doubling**: take one step of size h and two of size h/2. For a fourth-order method their difference is about 15 times the error of the more accurate result, so err ≈ |y₂ − y₁|/15.

If err is below the tolerance the step is accepted; otherwise it is retried. Either way the next step size is h·0.9·(tol/err)^{1/5}, because the local error scales like h⁵; the factor 0.9 is a safety margin, and the change is limited to a factor between 0.2 and 5 so the step never changes wildly. Professional solvers use **embedded pairs**, two methods of different order that share their slope evaluations, which estimate the error much more cheaply, but the control logic is the same.

::: math
\[ \text{err} \approx \frac{|y_{h/2,h/2} - y_h|}{15}, \qquad h_{\text{new}} = h \cdot \min\!\Big(5, \max\!\Big(0.2,\ 0.9\Big(\frac{\text{tol}}{\text{err}}\Big)^{1/5}\Big)\Big) \]
In code: integrate one orbit of a comet with eccentricity 0.9 (closest approach 0.1, farthest 1.9) with adaptive step doubling at tolerance 10⁻⁹, report the step sizes near and far from the Sun and the error after one orbit, and compare with fixed-step RK4.
:::

Predict before running: how much larger is the step far from the Sun than at closest approach?

```python type
def kepler(t, s):
    r3 = (s[0] ** 2 + s[1] ** 2) ** 1.5
    return np.array([s[2], s[3], -s[0] / r3, -s[1] / r3])
ecc = 0.9
start = np.array([1 - ecc, 0.0, 0.0, math.sqrt((1 + ecc) / (1 - ecc))])
def adaptive_rk4(f, t0, y0, T, tol, h=1e-3):
    t, y = t0, np.array(y0, float)
    log, evals, rejected = [], 0, 0
    while t < T:
        h = min(h, T - t)
        big = rk4(f, t, y, h, 1)
        small = rk4(f, t, y, h / 2, 2)
        evals += 12
        err = np.max(np.abs(small - big)) / 15
        if err <= tol:
            t, y = t + h, small + (small - big) / 15
            log.append((t, h, math.hypot(y[0], y[1])))
        else:
            rejected += 1
        h *= min(5.0, max(0.2, 0.9 * (tol / max(err, 1e-300)) ** 0.2))
    return y, np.array(log), evals, rejected
end, log, evals, rejected = adaptive_rk4(kepler, 0.0, start, 2 * math.pi, 1e-9)
near, far = log[log[:, 2] < 0.15], log[log[:, 2] > 1.85]
print(f"adaptive: {len(log)} steps ({rejected} rejected), {evals} evaluations; error after one orbit {np.max(np.abs(end - start)):.2e}")
print(f"  step near the Sun (r < 0.15): {near[:, 1].min():.2e} to {near[:, 1].max():.2e}; far (r > 1.85): {far[:, 1].min():.2e} to {far[:, 1].max():.2e}")
for n in (2000, 8000):
    e_fixed = np.max(np.abs(rk4(kepler, 0.0, start, 2 * math.pi / n, n) - start))
    print(f"fixed RK4, {n} steps ({4 * n} evaluations): error after one orbit {e_fixed:.2e}")
plt.semilogy(log[:, 0], log[:, 1]); plt.xlabel("t"); plt.ylabel("step size"); plt.show()
```

```output
adaptive: 218 steps (1 rejected), 2628 evaluations; error after one orbit 5.43e-06
  step near the Sun (r < 0.15): 6.25e-05 to 2.32e-03; far (r > 1.85): 1.22e-01 to 2.11e-01
fixed RK4, 2000 steps (8000 evaluations): error after one orbit 1.99e-02
fixed RK4, 8000 steps (32000 evaluations): error after one orbit 6.20e-05
```

The adaptive solver takes 218 steps, rejecting only one, and finishes the orbit with an error of about 5 × 10⁻⁶: each step met the 10⁻⁹ tolerance, but the errors of all the steps add up, and errors made near the Sun are stretched by the orbit afterwards. Its steps near the Sun are at most 2.3 × 10⁻³ (the smallest, 6 × 10⁻⁵, is just the last step trimmed to end exactly at one period) and far from it 0.12 to 0.21, about a hundred times larger, matching the comet's speed, which varies by a factor of 19 between the two ends, and the much stronger pull close in. Fixed-step RK4 with 2,000 steps (8,000 evaluations, three times the adaptive cost) ends with an error of 0.02, and even 8,000 steps (32,000 evaluations) only reach 6 × 10⁻⁵, because a fixed step is too large at closest approach, where nearly all the error is made. The plot shows the step size plunging once per orbit, at closest approach.

::: challenge Adapting the step [easy]
Write `next_step(h, err, tol)` returning the next step size for a fourth-order method: h times 0.9·(tol/err)^{1/5}, limited to between 0.2 and 5 times h. If err is 0, return 5h.
```python starter
def next_step(h, err, tol):
    return h * tol / err
```
```python solution
def next_step(h, err, tol):
    if err == 0:
        return 5 * h
    return h * min(5.0, max(0.2, 0.9 * (tol / err) ** 0.2))
```
```python test
assert abs(next_step(0.1, 1e-9, 1e-9) - 0.09) < 1e-15, "Error exactly at tolerance: shrink slightly, by the safety factor."
assert abs(next_step(0.1, 32e-9, 1e-9) - 0.1 * 0.9 / 2) < 1e-12, "Error 32 times too big: the fifth root says halve the step (then the safety factor)."
assert next_step(0.1, 1e-20, 1e-9) == 0.5 and next_step(0.1, 0.0, 1e-9) == 0.5, "Never grow more than fivefold."
assert abs(next_step(0.1, 1.0, 1e-9) - 0.02) < 1e-15, "Never shrink more than fivefold."
"SUCCESS: You wrote the step-size controller."
```
Hint: The local error scales like h⁵, so to change it by a factor tol/err, change h by the fifth root of that factor; then clamp between 0.2 and 5.
:::

## 4. What solve_ivp's tolerances mean

`solve_ivp` uses by default the **RK45** method of Dormand and Prince: an embedded pair of orders 4 and 5 with seven slope evaluations per step, one of which is reused for the next step. It accepts a step when the estimated local error in each component is below atol + rtol·|y|, the **absolute** and **relative** tolerances. The defaults, rtol = 10⁻³ and atol = 10⁻⁶, aim for about three correct digits per step, which is fine for a quick plot but not for careful work.

Two warnings follow. First, the tolerances control the error of each step, not the final answer: errors accumulate, so over a long run the final error can be much larger than rtol. Second, atol sets the accuracy for components near zero, where a relative tolerance means nothing; a quantity that should be 10⁻⁸ is meaningless with the default atol of 10⁻⁶. The demo runs an oscillator for 50 periods at several tolerances, counting evaluations (`nfev`) and measuring the final error, to show what each setting really buys.

::: math
\[ \text{accept a step if } \ |\text{err}_i| \le \text{atol} + \text{rtol}\cdot|y_i| \text{ for each component } i; \qquad \text{global error} \gg \text{rtol possible} \]
In code: run y″ = −y from (1, 0) for 50 periods with RK45 at rtol = 10⁻³ (the default), 10⁻⁶, 10⁻⁹ and 10⁻¹², with atol = rtol/1000, and with DOP853 at 10⁻¹²; print the evaluations and the final position error.
:::

Predict before running: with the default tolerances, how far off is the oscillator's position after 50 periods?

```python type
T50 = 100 * math.pi
for method, rtol in (("RK45", 1e-3), ("RK45", 1e-6), ("RK45", 1e-9), ("RK45", 1e-12), ("DOP853", 1e-12)):
    sol = solve_ivp(lambda t, s: [s[1], -s[0]], (0, T50), [1.0, 0.0], method=method, rtol=rtol, atol=rtol * 1e-3)
    print(f"{method:6s} rtol {rtol:.0e}: {sol.nfev:6d} evaluations, {len(sol.t) - 1:5d} steps, final position error {abs(sol.y[0][-1] - 1):.2e}")
```

```output
RK45   rtol 1e-03:   1970 evaluations,   328 steps, final position error 7.84e-03
RK45   rtol 1e-06:  11150 evaluations,  1531 steps, final position error 3.84e-05
RK45   rtol 1e-09:  39512 evaluations,  6294 steps, final position error 3.78e-08
RK45   rtol 1e-12: 154406 evaluations, 25468 steps, final position error 3.64e-11
DOP853 rtol 1e-12:  21014 evaluations,  1751 steps, final position error 1.45e-12
```

With the default tolerance, the position after 50 periods is wrong by about 0.008, almost 1% of the amplitude and eight times rtol: the per-step errors piled up. Tightening rtol to 10⁻⁶ cuts the error about two hundredfold, to 3.8 × 10⁻⁵, at under six times the cost; at 10⁻⁹ and 10⁻¹² the error falls to 3.8 × 10⁻⁸ and 3.6 × 10⁻¹¹, still about 38 times rtol, while the cost grows by a factor of only about 4 for each thousandfold gain, the payoff of a fifth-order method. DOP853, of order 8, reaches the 10⁻¹² tolerance with about 21,000 evaluations instead of 154,000, and a smaller final error, 1.5 × 10⁻¹².

## 5. Events: stopping at the right moment

Many questions are about *when* something happens: when a ball hits the ground, a tank empties or a pendulum passes through the bottom. `solve_ivp` answers them with **events**: functions of (t, y) whose zeros mark the moments of interest. Between steps, the solver uses its **dense output**, a polynomial that interpolates the solution within each step, and root-finding to locate each zero precisely. An event can be marked **terminal**, which stops the integration, and given a **direction**, so only crossings from positive to negative (or the reverse) count.

A bouncing ball shows the pattern for systems that change their rules suddenly. Integrate the fall until the event height = 0, reverse and shrink the velocity by the coefficient of restitution e, and restart. With e = 0.8, each bounce lasts 0.8 times as long as the one before, so the bounce times form a geometric series: infinitely many bounces finish in a finite total time, t₀(1 + e)/(1 − e), where t₀ = √(2h₀/g) is the first fall. The simulation has to stop once the bounces become shorter than anything meaningful.

::: math
\[ \text{event } g(t, y) = y_{\text{height}} = 0, \text{ direction } -1; \qquad v \to -e\,v; \qquad T_{\text{total}} = t_0 + 2t_0(e + e^2 + \cdots) = t_0\,\frac{1 + e}{1 - e} \]
In code: drop a ball from 10 m with e = 0.8, restart at each bounce until the bounce speed falls below 1 mm/s, and compare the bounce times, the number of bounces and the total time with the formula.
:::

Predict before running: the first fall takes 1.43 s. How long until the ball comes to rest?

```python type
g, h0, e = 9.81, 10.0, 0.8
def hit_ground(t, s):
    return s[0]
hit_ground.terminal, hit_ground.direction = True, -1
t, state, bounces = 0.0, [h0, 0.0], []
while True:
    sol = solve_ivp(lambda t, s: [s[1], -g], (t, t + 100), state, events=hit_ground, rtol=1e-12, atol=1e-12)
    t, v_hit = sol.t_events[0][0], sol.y_events[0][0][1]
    bounces.append(t)
    if abs(v_hit) * e < 1e-3:
        break
    state = [0.0, -e * v_hit]
t0 = math.sqrt(2 * h0 / g)
print("first bounce times:", ", ".join(f"{b:.4f}" for b in bounces[:5]), "s")
print("gaps between bounces:", ", ".join(f"{d:.4f}" for d in np.diff(bounces[:6])), "; ratio", round((bounces[2] - bounces[1]) / (bounces[1] - bounces[0]), 6))
print(f"{len(bounces)} bounces before the speed falls below 1 mm/s; last at t = {bounces[-1]:.6f} s; formula total t0 (1 + e)/(1 - e) = {t0 * (1 + e) / (1 - e):.6f} s")
```

```output
first bounce times: 1.4278, 3.7124, 5.5400, 7.0021, 8.1718 s
gaps between bounces: 2.2845, 1.8276, 1.4621, 1.1697, 0.9358 ; ratio 0.8
43 bounces before the speed falls below 1 mm/s; last at t = 12.849616 s; formula total t0 (1 + e)/(1 - e) = 12.850588 s
```

The ball first lands at 1.4278 s, and each gap between bounces is exactly 0.8 times the previous one, starting from 2.2845 s. It takes 43 bounces for the bounce speed to fall below 1 mm/s, and by then the time, 12.8496 s, is within a thousandth of a second of the formula's total of 12.8506 s: infinitely many bounces, finite time, just as the geometric series says. Each restart costs only a few steps, because between bounces the motion is a parabola that RK45 integrates exactly.

::: challenge Total bouncing time [easy]
Write `bounce_total_time(h0, e, g=9.81)` returning the total time for a ball dropped from rest at height h0 with coefficient of restitution e (0 ≤ e < 1) to come to rest, by summing the geometric series in closed form.
```python starter
def bounce_total_time(h0, e, g=9.81):
    return math.sqrt(2 * h0 / g) / (1 - e)
```
```python solution
def bounce_total_time(h0, e, g=9.81):
    t0 = math.sqrt(2 * h0 / g)
    return t0 * (1 + e) / (1 - e)
```
```python test
assert abs(bounce_total_time(10, 0.8) - math.sqrt(20 / 9.81) * 9) < 1e-12, "From 10 m with e = 0.8: nine times the first fall."
assert abs(bounce_total_time(5, 0) - math.sqrt(10 / 9.81)) < 1e-12, "No bounce at all: just the fall."
assert abs(bounce_total_time(10, 0.8) - bounces[-1]) < 0.01, "Matches the event-driven simulation."
"SUCCESS: You summed infinitely many bounces."
```
Hint: The first fall takes t₀ = √(2h₀/g). Each later bounce goes up and down, taking 2t₀eⁿ for the n-th; sum the geometric series.
:::

## Reference: Runge–Kutta and solve_ivp

- RK4: k₁ = f(t, y), k₂, k₃ at t + h/2, k₄ at t + h; y += h(k₁ + 2k₂ + 2k₃ + k₄)/6; global error ∝ h⁴.
- Cost to reach error ε grows like ε^{−1/p}; higher order wins at high accuracy.
- Adaptive control: estimate the local error (step doubling or an embedded pair), h_new = h·0.9(tol/err)^{1/(p+1)}, clamped.
- `solve_ivp` default RK45 with rtol = 10⁻³, atol = 10⁻⁶: tighten them for real work; global error can far exceed rtol; DOP853 for tight tolerances.
- Events: zero-crossings located with dense output; `terminal` stops, `direction` filters; restart for sudden changes such as bounces.

As a transfer task, integrate the comet orbit for 10 orbits with `solve_ivp` at rtol = 10⁻⁶ and at 10⁻¹⁰, and track the energy ½v² − 1/r, which should stay at −0.5. How does the energy error grow with the number of orbits? Then add an event that records each closest approach and measure how the orbit's period drifts. The next lesson explains why that energy drift happens and how a different kind of method avoids it: energy drift and symplectic integrators.
