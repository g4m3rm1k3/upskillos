# Euler's method and its error

Most differential equations in science and engineering cannot be solved with formulas, so they are solved step by step: start from the known state, use the equation to find the current rate of change, take a small step in that direction, and repeat. That is **Euler's method**, the simplest of all numerical solvers. It is also the best place to learn how every solver can go wrong: errors that accumulate, steps that make a decaying solution explode, and a limit to accuracy set by rounding. Understanding Euler's method is understanding what the options of a library solver such as `solve_ivp` are for.

[Laws as rates](#/notebook-lab?lesson=math-laws-as-rates) used Euler's method to drain a tank, and [slope fields](#/notebook-lab?lesson=math-slope-fields) showed solutions as curves following the slopes. This lesson analyses Euler's method: its local and global error and why the global error is first order, how errors grow or shrink depending on the equation, the stability limit that makes stiff equations hard and the backward Euler method that cures it, how to improve the order cheaply, and the rounding floor that stops accuracy improving forever.

Prerequisites: [slope fields](#/notebook-lab?lesson=math-slope-fields), [Taylor series](#/notebook-lab?lesson=math-taylor-series) and [Taylor error bounds](#/notebook-lab?lesson=math-taylor-error). Run the demos in order: the first one imports the libraries the rest use.

## 1. One step along the tangent, and its error

For y′ = f(t, y), Euler's method steps from (tₖ, yₖ) along the slope there: yₖ₊₁ = yₖ + h·f(tₖ, yₖ), tₖ₊₁ = tₖ + h. This is the linear approximation, or the Taylor polynomial of degree 1. Its **local error**, the mistake made in one step starting from the exact value, is the Taylor remainder: (h²/2)y″(c) for some c in the step. Each step is wrong by an amount proportional to h².

To cover an interval of length T takes T/h steps, so the errors add up to roughly (T/h)·h² = T·h. The **global error** at the end is therefore proportional to h: Euler's method is **first order**. Halving the step halves the error and doubles the work. For y′ = y on [0, 1], the global error at t = 1 is about (e/2)h: a hundred steps give only two correct digits of e.

::: math
\[ y_{k+1} = y_k + h\,f(t_k, y_k), \qquad \text{local error} = \frac{h^2}{2}\,y''(c), \qquad \text{global error} \approx C\,h, \qquad y' = y:\ e - \Big(1 + \frac1n\Big)^n \approx \frac{e}{2}\,h \]
In code: solve y′ = y from y(0) = 1 to t = 1 with h = 0.1, 0.01, 0.001 and 0.0001, print the global error, its ratio to h, and the ratio when h shrinks tenfold.
:::

Predict before running: with h = 0.001, how many correct digits of e does Euler's method give?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

def euler_path(f, t0, y0, h, n):
    t, y = t0, y0
    ys = [y]
    for _ in range(n):
        y = y + h * f(t, y)
        t = t + h
        ys.append(y)
    return np.array(ys)

prev = None
for h in (0.1, 0.01, 0.001, 0.0001):
    n = round(1 / h)
    yT = euler_path(lambda t, y: y, 0.0, 1.0, h, n)[-1]
    err = math.e - yT
    ratio = f", shrinks by {prev / err:.2f}" if prev else ""
    print(f"h = {h:<7}: y(1) = {yT:.8f}, error {err:.3e}, error / h = {err / h:.4f}{ratio}")
    prev = err
print(f"e / 2 = {math.e / 2:.4f}")
```

```output
h = 0.1    : y(1) = 2.59374246, error 1.245e-01, error / h = 1.2454
h = 0.01   : y(1) = 2.70481383, error 1.347e-02, error / h = 1.3468, shrinks by 9.25
h = 0.001  : y(1) = 2.71692393, error 1.358e-03, error / h = 1.3579, shrinks by 9.92
h = 0.0001 : y(1) = 2.71814593, error 1.359e-04, error / h = 1.3590, shrinks by 9.99
e / 2 = 1.3591
```

The error shrinks by about 10 each time h does, first-order convergence, and error/h approaches e/2 ≈ 1.359. With h = 0.001 Euler's method gives e to about 0.0014, so two or three correct digits after the point, from a thousand steps. A method whose error is proportional to h⁴ would give the same accuracy with a handful of steps, which is why Euler's method is rarely used for serious work, and why understanding its error matters.

::: challenge Euler's method [easy]
Write `euler(f, t0, y0, h, n)` returning the value of y after n Euler steps of size h for y′ = f(t, y), starting from y(t0) = y0.
```python starter
def euler(f, t0, y0, h, n):
    y = y0
    for _ in range(n):
        y = y + h * f(t0, y)
    return y
```
```python solution
def euler(f, t0, y0, h, n):
    t, y = t0, y0
    for _ in range(n):
        y = y + h * f(t, y)
        t = t + h
    return y
```
```python test
assert abs(euler(lambda t, y: y, 0, 1, 0.001, 1000) - (1.001) ** 1000) < 1e-9, "y' = y: (1 + h)^n."
assert abs(euler(lambda t, y: 2 * t, 0, 0, 0.1, 10) - 0.9) < 1e-12, "y' = 2t: the slope depends on t, so t must advance each step (left sum of 2t gives 0.9)."
assert abs(euler(lambda t, y: -y, 0, 1, 0.5, 4) - 0.0625) < 1e-12, "y' = -y with h = 0.5: each step halves y."
"SUCCESS: You stepped along a slope field."
```
Hint: The slope must be evaluated at the current time tₖ, so t has to be advanced by h after each step, along with y.
:::

## 2. How errors grow or shrink

The global error is not simply the sum of local errors, because each error is carried forward by the equation itself. A mistake made early puts the numerical solution on a neighbouring solution curve, and whether that curve converges towards the true one or runs away from it decides what happens to the mistake: the funnels and anti-funnels of the [slope fields lesson](#/notebook-lab?lesson=math-slope-fields). The classic bound, with L the largest value of |∂f/∂y| and M of |y″|, is |error| ≤ (Mh/(2L))(e^{LT} − 1).

For y′ = −y (a funnel, ∂f/∂y = −1), old errors decay, and the global error stays modest even over long times. For y′ = y (an anti-funnel), old errors are amplified by eᵗ, so the error over long times grows exponentially, even though each step is just as accurate. The same step size can therefore be perfectly adequate for one equation and useless for another, and an error estimate must take the equation's own behaviour into account.

::: math
\[ |y(T) - y_n| \le \frac{M h}{2L}\big(e^{LT} - 1\big), \qquad L = \max\Big|\frac{\partial f}{\partial y}\Big|, \qquad M = \max|y''| \]
In code: solve y′ = −y and y′ = y from y(0) = 1 with h = 0.01 up to t = 10, and print the absolute and relative errors at t = 2, 5 and 10.
:::

Predict before running: at t = 10, which equation has the larger absolute error, and which the larger relative error?

```python type
h = 0.01
for name, f, exact in (("y' = -y", lambda t, y: -y, lambda t: math.exp(-t)), ("y' = +y", lambda t, y: y, lambda t: math.exp(t))):
    ys = euler_path(f, 0.0, 1.0, h, 1000)
    row = []
    for T in (2, 5, 10):
        yk = ys[round(T / h)]
        row.append(f"t = {T:2d}: abs {abs(yk - exact(T)):.2e}, rel {abs(yk - exact(T)) / exact(T):.2e}")
    print(f"{name}: " + ";  ".join(row))
```

```output
y' = -y: t =  2: abs 1.36e-03, rel 1.00e-02;  t =  5: abs 1.67e-04, rel 2.49e-02;  t = 10: abs 2.23e-06, rel 4.91e-02
y' = +y: t =  2: abs 7.30e-02, rel 9.88e-03;  t =  5: abs 3.64e+00, rel 2.45e-02;  t = 10: abs 1.07e+03, rel 4.85e-02
```

For the decaying equation the absolute error peaks early and then shrinks along with the solution, to about 2 × 10⁻⁶ at t = 10. For the growing equation it explodes, to about 10³ at t = 10: every early error is multiplied by eᵗ along with the solution. The relative errors, however, are almost identical, about 5% at t = 10 for both, because each step multiplies by 1 ± h instead of e^{±h} and so loses the same fraction, about h²/2, either way. Whether an error "grows" depends on whether absolute or relative accuracy matters, and the bound above, which is about absolute error, is pessimistic for the decaying case and realistic for the growing one.

## 3. Stability and stiff equations

For the decaying equation y′ = −λy with λ > 0, one Euler step multiplies y by (1 − λh). The true solution shrinks, but the numerical one shrinks only if |1 − λh| < 1, that is, if h < 2/λ. With a larger step, |1 − λh| > 1 and the numerical solution oscillates in sign and grows without bound, even though every true solution decays to zero. This is **instability**, and it is a property of the method and the step, not of the equation.

It becomes a serious problem for **stiff** equations, which combine a fast-decaying part with a slow part of interest. A chemical reaction with one species that settles in microseconds and another that changes over hours forces Euler's method to take microsecond steps for hours. The cure is an **implicit** method. **Backward Euler** uses the slope at the end of the step, yₖ₊₁ = yₖ + h·f(tₖ₊₁, yₖ₊₁), which must be solved for yₖ₊₁; for y′ = −λy it gives yₖ₊₁ = yₖ/(1 + λh), which shrinks for every step size. Library solvers offer methods like this (`method="BDF"` or `"Radau"` in `solve_ivp`) for stiff problems.

::: math
\[ y' = -\lambda y: \quad \text{forward Euler } y_{k+1} = (1 - \lambda h)\,y_k \ \text{(stable iff } h < 2/\lambda), \qquad \text{backward Euler } y_{k+1} = \frac{y_k}{1 + \lambda h} \ \text{(stable for all } h) \]
In code: for λ = 50 (stability limit h < 0.04), take 10 forward and backward Euler steps with h = 0.01, 0.03, 0.05 and 0.1, and compare with the exact e^{−50t}; then compare the step counts of `solve_ivp` with RK45 and BDF on a stiff equation.
:::

Predict before running: with λ = 50 and h = 0.05, what does forward Euler's solution look like after 10 steps?

```python type
lam = 50.0
for h in (0.01, 0.03, 0.05, 0.1):
    fwd = (1 - lam * h) ** 10
    bwd = (1 / (1 + lam * h)) ** 10
    print(f"h = {h:<5}: factor per step forward {1 - lam * h:+.2f}; after 10 steps forward {fwd:+.3e}, backward {bwd:.3e}, exact {math.exp(-lam * 10 * h):.3e}")
stiff = lambda t, y: [-1000 * (y[0] - math.cos(t))]
for method in ("RK45", "BDF"):
    sol = solve_ivp(stiff, (0, 10), [0.0], method=method, rtol=1e-6, atol=1e-9)
    print(f"stiff y' = -1000 (y - cos t) on [0, 10] with {method}: {sol.t.size - 1} steps, y(10) = {sol.y[0][-1]:.6f}")
```

```output
h = 0.01 : factor per step forward +0.50; after 10 steps forward +9.766e-04, backward 1.734e-02, exact 6.738e-03
h = 0.03 : factor per step forward -0.50; after 10 steps forward +9.766e-04, backward 1.049e-04, exact 3.059e-07
h = 0.05 : factor per step forward -1.50; after 10 steps forward +5.767e+01, backward 3.625e-06, exact 1.389e-11
h = 0.1  : factor per step forward -4.00; after 10 steps forward +1.049e+06, backward 1.654e-08, exact 1.929e-22
stiff y' = -1000 (y - cos t) on [0, 10] with RK45: 3587 steps, y(10) = -0.839614
stiff y' = -1000 (y - cos t) on [0, 10] with BDF: 209 steps, y(10) = -0.839615
```

With h = 0.01 both methods decay, forward Euler a little too fast. At h = 0.03 the forward factor is −0.5: the solution decays but flips sign every step, an oscillation the true solution never has. At h = 0.05 the factor is −1.5 and after 10 steps the "solution" has grown to about 58; at h = 0.1 the factor is −4 and it has reached a million. Backward Euler decays smoothly for every step size. On the stiff equation, whose solution simply follows cos t, the explicit RK45 method needs thousands of steps to stay stable, while the implicit BDF method needs about two hundred, and both agree on the answer.

::: challenge Backward Euler for decay [medium]
Write `backward_euler_decay(lam, y0, h, n)` returning y after n backward Euler steps for y′ = −λy, starting from y0. It must stay stable for any step size.
```python starter
def backward_euler_decay(lam, y0, h, n):
    y = y0
    for _ in range(n):
        y = y + h * (-lam * y)
    return y
```
```python solution
def backward_euler_decay(lam, y0, h, n):
    y = y0
    for _ in range(n):
        y = y / (1 + lam * h)
    return y
```
```python test
_y = backward_euler_decay(50, 1.0, 0.1, 10)
assert 0 < _y < 1e-6, "Stiff decay with a large step: backward Euler still decays, without changing sign."
assert abs(backward_euler_decay(1, 1.0, 0.001, 1000) - math.exp(-1)) < 1e-3, "Small steps: close to e^-1."
assert abs(backward_euler_decay(2, 3.0, 0.5, 1) - 1.5) < 1e-12, "One step: y1 = y0 / (1 + lam h)."
"SUCCESS: You used an implicit method that is stable for any step size."
```
Hint: Backward Euler uses the slope at the new point: y₁ = y₀ + h(−λy₁). Solve that for y₁ instead of using the slope at the old point.
:::

## 4. Doing better cheaply: Heun's method

Euler's method uses only the slope at the start of each step. **Heun's method** (also called improved Euler) takes a trial Euler step to estimate the slope at the end, then uses the average of the two slopes for the real step. Averaging the start and end slopes is the trapezoid rule applied to the slope, and the error that Euler makes by using only the start cancels to first order. The local error becomes proportional to h³ and the global error to h²: **second order**, for twice the work per step.

The gain is large. Where Euler's method needs a thousand steps for two or three digits of e, Heun's method gets six digits from the same thousand steps, or Euler's accuracy from about twenty. Going further in the same direction, combining more trial slopes cleverly, leads to the Runge–Kutta methods, which a later lesson develops; the classic fourth-order version is the default in many libraries.

::: math
\[ k_1 = f(t_k, y_k), \quad k_2 = f(t_k + h,\ y_k + h k_1), \quad y_{k+1} = y_k + \frac h2 (k_1 + k_2), \qquad \text{global error} \approx C h^2 \]
In code: compare the errors of Euler and Heun for y′ = y on [0, 1] with n = 10, 100 and 1000 steps, and the ratio of errors when n grows tenfold.
:::

Predict before running: when the number of steps grows tenfold, by what factor does Heun's error shrink?

```python type
def heun_final(f, t0, y0, h, n):
    t, y = t0, y0
    for _ in range(n):
        k1 = f(t, y)
        k2 = f(t + h, y + h * k1)
        y = y + h / 2 * (k1 + k2)
        t = t + h
    return y
prev = None
for n in (10, 100, 1000):
    h = 1 / n
    eE = abs(math.e - euler_path(lambda t, y: y, 0, 1.0, h, n)[-1])
    eH = abs(math.e - heun_final(lambda t, y: y, 0, 1.0, h, n))
    ratio = f", Heun error shrank by {prev / eH:.1f}" if prev else ""
    print(f"n = {n:4d}: Euler error {eE:.2e}, Heun error {eH:.2e}{ratio}")
    prev = eH
```

```output
n =   10: Euler error 1.25e-01, Heun error 4.20e-03
n =  100: Euler error 1.35e-02, Heun error 4.50e-05, Heun error shrank by 93.4
n = 1000: Euler error 1.36e-03, Heun error 4.53e-07, Heun error shrank by 99.3
```

Heun's error falls a hundredfold for every tenfold increase in steps, second order, while Euler's falls only tenfold. With 1000 steps Heun is accurate to about 4.5 × 10⁻⁷, three thousand times better than Euler with the same number of steps and only twice the work per step.

::: challenge Heun's method [medium]
Write `heun(f, t0, y0, h, n)` returning y after n steps of Heun's method for y′ = f(t, y): a trial Euler step to estimate the end slope, then a real step with the average of the start and end slopes.
```python starter
def heun(f, t0, y0, h, n):
    t, y = t0, y0
    for _ in range(n):
        y = y + h * f(t, y)
        t = t + h
    return y
```
```python solution
def heun(f, t0, y0, h, n):
    t, y = t0, y0
    for _ in range(n):
        k1 = f(t, y)
        k2 = f(t + h, y + h * k1)
        y = y + h / 2 * (k1 + k2)
        t = t + h
    return y
```
```python test
assert abs(heun(lambda t, y: y, 0, 1.0, 0.01, 100) - math.e) < 1e-4, "Second order: 100 steps give about 4.5e-5 (Euler gives 1.3e-2)."
assert abs(heun(lambda t, y: 3 * t * t, 0, 0.0, 0.1, 10) - 1.005) < 1e-12, "y' = 3t^2: Heun is the trapezoid rule, giving 1.005 for the integral 1."
assert abs(heun(lambda t, y: -2 * y, 0, 1.0, 0.001, 1000) - math.exp(-2)) < 1e-6, "Decay to t = 1."
"SUCCESS: You built a second-order method from two slopes."
```
Hint: k₁ is the slope at the start; k₂ is the slope at the point an Euler step would reach. Step with the average (k₁ + k₂)/2.
:::

## 5. The rounding floor

Shrinking h reduces the method's error, the **truncation error**, but each step also suffers a rounding error of about ε times the size of y, where ε is the machine precision. Over n = T/h steps, rounding errors accumulate to roughly ε·n = εT/h, growing as h shrinks. The total error is therefore about Ch + εT/h, which is smallest at h ≈ √(εT/C), and below that step size the answer gets worse, not better.

In double precision (ε ≈ 10⁻¹⁶) the floor for Euler's method lies at very small steps and errors of about 10⁻⁸, rarely reached in practice. In single precision (ε ≈ 6 × 10⁻⁸), common on graphics cards, it arrives quickly, at h around 10⁻⁴ and errors around 10⁻⁴. Higher-order methods help twice: their truncation error is smaller for the same h, so they reach good accuracy with fewer steps and therefore less accumulated rounding.

::: math
\[ \text{total error} \approx C h + \frac{\varepsilon T}{h}, \qquad h_{\text{best}} \approx \sqrt{\frac{\varepsilon T}{C}}, \qquad \varepsilon_{32} \approx 6\times10^{-8},\ \varepsilon_{64} \approx 1.1\times10^{-16} \]
In code: run Euler's method for y′ = y on [0, 1] in float32 and float64 with n from 10 to 10⁷ steps, print the errors, and find the step count with the smallest float32 error.
:::

Predict before running: in float32, does using ten million steps give a better answer than using ten thousand?

```python type
def euler_dtype(n, dtype):
    h = dtype(1) / dtype(n)
    y = dtype(1)
    one = dtype(1) + h
    for _ in range(n):
        y = y * one
    return float(y)
best = None
for n in (10, 100, 1000, 10 ** 4, 10 ** 5, 10 ** 6, 10 ** 7):
    e32 = abs(euler_dtype(n, np.float32) - math.e)
    e64 = abs((1 + 1 / n) ** n - math.e)
    print(f"n = {n:>9,}: float32 error {e32:.2e}, float64 error {e64:.2e}")
    if best is None or e32 < best[1]:
        best = (n, e32)
print(f"smallest float32 error {best[1]:.2e} at n = {best[0]:,}")
```

```output
n =        10: float32 error 1.25e-01, float64 error 1.25e-01
n =       100: float32 error 1.35e-02, float64 error 1.35e-02
n =     1,000: float32 error 1.23e-03, float64 error 1.36e-03
n =    10,000: float32 error 3.14e-04, float64 error 1.36e-04
n =   100,000: float32 error 3.63e-03, float64 error 1.36e-05
n = 1,000,000: float32 error 1.28e-01, float64 error 1.36e-06
n = 10,000,000: float32 error 1.66e-01, float64 error 1.34e-07
smallest float32 error 3.14e-04 at n = 10,000
```

In float64 the error keeps falling like 1/n all the way to ten million steps. In float32 it falls at first, reaches its smallest value at about ten thousand steps, about 3 × 10⁻⁴, and then rises again: with ten million steps the float32 answer is far worse than with ten thousand, because the step factor 1 + h itself cannot be stored accurately when h is tiny. More steps is not always more accurate.

## Reference: Euler's method

- yₖ₊₁ = yₖ + h f(tₖ, yₖ); local error (h²/2)y″, global error ∝ h (first order).
- Error growth follows the equation: decays in funnels, grows like e^{LT} in anti-funnels; bound (Mh/(2L))(e^{LT} − 1).
- y′ = −λy: forward Euler stable only for h < 2/λ; backward Euler yₖ₊₁ = yₖ/(1 + λh) stable for all h; use implicit methods (BDF, Radau) for stiff equations.
- Heun: average of start and predicted end slopes; global error ∝ h².
- Total error ≈ Ch + εT/h: rounding sets a floor; higher-order methods need fewer steps.

As a transfer task, a cup of coffee at 90 °C cools in a 20 °C room following T′ = −0.08(T − 20) per minute. Use Euler's method with steps of 5, 1 and 0.1 minutes to predict its temperature after 30 minutes, compare with the exact solution, estimate the error constant C, and find the largest step for which the method does not oscillate or blow up. The next lesson solves a large family of equations exactly: separable equations.
