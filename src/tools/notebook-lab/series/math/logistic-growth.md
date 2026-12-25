# Logistic growth

A population with plenty of food grows exponentially, but no population grows exponentially for long. Yeast in a flask, fish in a lake, users of a new app and the share of people who have heard a rumour all follow a similar curve: slow, then fast, then levelling off at a ceiling. The simplest equation with that shape is the **logistic equation** y′ = ry(1 − y/K), where r is the growth rate when the population is small and K, the **carrying capacity**, is the level where growth stops. It is nonlinear, yet it has an exact solution, and studying it teaches lessons that apply to every model fitted to data: what can be predicted from early numbers, how hard a resource can be harvested, why small populations can collapse, and how a numerical method can invent behaviour that the equation does not have.

Earlier lessons met pieces of this equation: [partial fractions](#/notebook-lab?lesson=math-partial-fractions) gave the time to grow between two sizes, and [slope fields](#/notebook-lab?lesson=math-slope-fields) showed how constant harvesting can make a fishery collapse. This lesson solves the equation through a substitution that makes it linear, tests how well its ceiling can be predicted from noisy early data, finds the harvest that gives the largest sustainable yield, adds a threshold below which a population dies out, and shows Euler's method turning the smooth curve into chaos.

Prerequisites: [linear first-order equations](#/notebook-lab?lesson=math-linear-first-order), [separable equations](#/notebook-lab?lesson=math-separable-equations) and [Euler's method](#/notebook-lab?lesson=math-eulers-method). Run the demos in order: the first one imports the libraries the rest use.

## 1. Solving it by making it linear

The logistic equation has a y² term, so the integrating factor of the last lesson cannot be applied directly. But substitute u = 1/y. Then u′ = −y′/y² = −r(1/y) + r/K = −ru + r/K, which is linear, with steady state u = 1/K and a transient that decays like e^{−rt}. So u(t) = 1/K + (1/y₀ − 1/K)e^{−rt}, and inverting gives y(t) = K/(1 + ((K − y₀)/y₀)e^{−rt}). This trick works for any equation of the form y′ + py = qyⁿ, called a **Bernoulli equation**: the substitution u = y^{1−n} makes it linear.

The formula has a characteristic **S shape** (a sigmoid). Growth y′ = ry(1 − y/K) is a downward parabola in y, largest when y = K/2, where it equals rK/4. So the curve's steepest point, its **inflection point**, is at half the carrying capacity, reached at t* = ln((K − y₀)/y₀)/r. The curve is symmetric about that point: it takes as long to grow from 10% to 50% of K as from 50% to 90%.

::: math
\[ y' = ry\Big(1 - \frac yK\Big), \quad u = \frac1y \Rightarrow u' = -ru + \frac rK, \qquad y(t) = \frac{K}{1 + \frac{K - y_0}{y_0}e^{-rt}}, \qquad t^* = \frac{1}{r}\ln\frac{K - y_0}{y_0} \]
In code: solve the linear equation for u with `dsolve` and invert it, compare with `solve_ivp` for r = 0.3 per day, K = 1000 and y₀ = 10, find the inflection time and the largest growth rate, and check the symmetry of the 10%→50% and 50%→90% times.
:::

Predict before running: with y₀ = 10, K = 1000 and r = 0.3 per day, how many days until the population reaches 500?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import curve_fit

t = sp.symbols("t")
r_, K_, y0_ = sp.symbols("r K y0", positive=True)
u = sp.Function("u")
u_sol = sp.dsolve(sp.Eq(u(t).diff(t), -r_ * u(t) + r_ / K_), u(t), ics={u(0): 1 / y0_}).rhs
print("u(t) =", sp.simplify(u_sol), "; y = 1/u =", sp.simplify(1 / u_sol))

r, K, y0 = 0.3, 1000.0, 10.0
curve = lambda tt: K / (1 + (K - y0) / y0 * np.exp(-r * tt))
num = solve_ivp(lambda tt, y: [r * y[0] * (1 - y[0] / K)], (0, 40), [y0], t_eval=[5, 15, 30], rtol=1e-11, atol=1e-10)
for tt, yn in zip(num.t, num.y[0]):
    print(f"t = {tt:.0f}: formula {curve(tt):.6f}, solve_ivp {yn:.6f}")
t_star = math.log((K - y0) / y0) / r
print(f"inflection at t* = {t_star:.2f} days, y = {curve(t_star):.1f}, growth rate there {r * K / 4:.1f} per day")
t_at = lambda frac: (math.log((K - y0) / y0) - math.log((1 - frac) / frac)) / r
print(f"10% to 50%: {t_at(0.5) - t_at(0.1):.3f} days; 50% to 90%: {t_at(0.9) - t_at(0.5):.3f} days")
ts = np.linspace(0, 40, 401)
plt.plot(ts, curve(ts), label="logistic"); plt.plot(ts[:150], y0 * np.exp(r * ts[:150]), "--", label="exponential")
plt.axhline(K, ls=":", color="gray"); plt.ylim(0, 1200); plt.legend(); plt.xlabel("days"); plt.show()
```

```output
u(t) = (K + y0*exp(r*t) - y0)*exp(-r*t)/(K*y0) ; y = 1/u = K*y0*exp(r*t)/(K + y0*exp(r*t) - y0)
t = 5: formula 43.309006, solve_ivp 43.309006
t = 15: formula 476.237951, solve_ivp 476.237951
t = 30: formula 987.929897, solve_ivp 987.929897
inflection at t* = 15.32 days, y = 500.0, growth rate there 75.0 per day
10% to 50%: 7.324 days; 50% to 90%: 7.324 days
```

SymPy's solution for u inverts to the logistic formula, and the formula agrees with the numerical solution to six decimals. The population reaches 500 at the inflection point, t* ≈ 15.32 days, growing there at its fastest rate, 75 per day. Growing from 10% to 50% takes 7.324 days, exactly as long as from 50% to 90%. The plot shows the exponential curve and the logistic curve matching at first, then parting company as the ceiling starts to bite.

::: challenge The logistic formula [easy]
Write `logistic(t, y0, r, K)` returning the solution of y′ = ry(1 − y/K) with y(0) = y0.
```python starter
def logistic(t, y0, r, K):
    return y0 * math.exp(r * t)
```
```python solution
def logistic(t, y0, r, K):
    return K / (1 + (K - y0) / y0 * math.exp(-r * t))
```
```python test
assert abs(logistic(0, 10, 0.3, 1000) - 10) < 1e-12, "Starts at y0."
assert abs(logistic(math.log(99) / 0.3, 10, 0.3, 1000) - 500) < 1e-9, "Half of K at the inflection time."
assert abs(logistic(200, 10, 0.3, 1000) - 1000) < 1e-6, "Levels off at K instead of growing forever."
assert abs(logistic(3, 1500, 0.3, 1000) - 1000 / (1 - 1 / 3 * math.exp(-0.9))) < 1e-9, "Above K the population decays towards K."
"SUCCESS: You wrote the logistic solution."
```
Hint: Solve the linear equation for u = 1/y, whose transient decays like e^{−rt}, then invert: y = K/(1 + ((K − y0)/y0)e^{−rt}).
:::

## 2. Predicting the ceiling from early data

In an outbreak, a product launch or a new colony, people want to know K, the final size, as early as possible. The logistic formula seems to make that easy: fit r, K and y₀ to the first few weeks of data and read off K. The trouble is that before the inflection point a logistic curve looks almost exactly like an exponential, whose ceiling is infinite. Very different values of K fit the early data nearly equally well, so small amounts of noise move the estimate enormously. A problem like this, where the answer is very sensitive to the data, is called **ill-conditioned**.

The demo makes this concrete by simulating many noisy data sets from one true curve and fitting each with SciPy's `curve_fit`, which adjusts the parameters to minimise the squared error. Fitting only data from before the inflection, up to the inflection, and well beyond it, shows how the spread of K estimates shrinks as the curve bends.

::: math
\[ \text{data: } y_i = y(t_i)\,(1 + \varepsilon_i),\quad \varepsilon_i \sim N(0, 0.05^2); \qquad \text{fit } (y_0, r, K) \text{ to minimise } \sum_i \big(y_i - y(t_i)\big)^2 \]
In code: for 200 noisy data sets from the curve above (true K = 1000), fit the logistic using days 0–10, 0–15 and 0–25, and print the median of the K estimates and the range containing the middle 80%.
:::

Predict before running: using only the first 10 days, when the population has reached about 169, how far apart are the 10th and 90th percentiles of the K estimates?

```python type
model = lambda tt, a, rr, KK: KK / (1 + (KK - a) / a * np.exp(-rr * tt))
rng = np.random.default_rng(3)
days = np.arange(0, 41, 1.0)
for last in (10, 15, 25):
    Ks, failures = [], 0
    for _ in range(200):
        tt = days[days <= last]
        yy = curve(tt) * (1 + 0.05 * rng.standard_normal(len(tt)))
        try:
            p, _ = curve_fit(model, tt, yy, p0=(yy[0], 0.2, 2 * yy.max()), bounds=([1, 0.01, 50], [500, 2, 1e6]), maxfev=20000)
            Ks.append(p[2])
        except RuntimeError:
            failures += 1
    lo, med, hi = np.percentile(Ks, [10, 50, 90])
    print(f"days 0-{last:2d} (y at end {curve(last):6.1f}): median K {med:8.0f}, middle 80% from {lo:8.0f} to {hi:8.0f}, failed fits {failures}")
```

```output
days 0-10 (y at end  168.7): median K     1085, middle 80% from      419 to  1000000, failed fits 0
days 0-15 (y at end  476.2): median K      994, middle 80% from      724 to     1756, failed fits 0
days 0-25 (y at end  948.1): median K      997, middle 80% from      950 to     1039, failed fits 0
```

With data up to day 10 the median estimate, 1085, is near the true 1000, but the middle 80% of estimates runs from about 420 all the way to 1,000,000, the largest value the fit was allowed: more than one fit in ten decided the curve was simply exponential, with no ceiling at all. Up to day 15, the inflection point, the range narrows to 724–1756, still a factor of more than two. With 25 days, well past the bend, the estimates sit between 950 and 1039, within about 5% of the truth. The curve only reveals its ceiling once it starts to bend, which is why early forecasts of epidemic sizes and market sizes are so unreliable, even when the model is exactly right.

## 3. Harvesting for the largest sustainable yield

A fishery removes fish in proportion to the population, a catch of Ey per year, where E is the **fishing effort**. The equation becomes y′ = ry(1 − y/K) − Ey. Its positive equilibrium is y* = K(1 − E/r), and the sustainable catch there is E·y* = EK(1 − E/r). This is a parabola in E, zero at E = 0 (no fishing) and at E = r (the fish are all taken), with its maximum at E = r/2: the **maximum sustainable yield** is rK/4, from a population held at K/2, the steepest point of the logistic curve.

There is a hidden cost. The speed at which the population recovers from a disturbance is the slope of the growth function at the equilibrium, which works out to r − E. Fishing at the maximum sustainable yield halves the recovery rate, and fishing harder slows it further, so a bad year takes much longer to undo. Real fisheries managers aim below the theoretical maximum for this reason, and because r and K are estimated with the uncertainty seen in the previous section.

::: math
\[ y' = ry\Big(1 - \frac yK\Big) - Ey, \qquad y^* = K\Big(1 - \frac Er\Big), \qquad \text{yield } EK\Big(1 - \frac Er\Big) \le \frac{rK}4 \text{ at } E = \frac r2, \qquad \text{recovery rate } r - E \]
In code: for r = 0.4 per year and K = 10,000 tonnes, tabulate the equilibrium, the yield and the recovery half-life for several efforts, then simulate a stock knocked down by 30% and measure how long it takes to come back halfway.
:::

Predict before running: compared with an effort of 0.1, how much longer does the stock take to recover halfway from a knock at the maximum-yield effort of 0.2?

```python type
r_f, K_f = 0.4, 10000.0
print(" effort  equilibrium  yield/yr  recovery half-life")
for E in (0.05, 0.1, 0.2, 0.3, 0.38):
    ys = K_f * (1 - E / r_f)
    print(f"  {E:4.2f}   {ys:9.0f}   {E * ys:7.0f}   {math.log(2) / (r_f - E):6.2f} years")
print(f"maximum sustainable yield rK/4 = {r_f * K_f / 4:.0f} tonnes per year at E = r/2 = {r_f / 2}")
for E in (0.1, 0.2, 0.3):
    ys = K_f * (1 - E / r_f)
    f = lambda tt, y: [r_f * y[0] * (1 - y[0] / K_f) - E * y[0]]
    half_back = lambda tt, y: y[0] - 0.85 * ys
    half_back.terminal = True
    sol = solve_ivp(f, (0, 100), [0.7 * ys], events=half_back, rtol=1e-10, atol=1e-8)
    print(f"E = {E}: knocked down 30%, halfway back after {sol.t_events[0][0]:.2f} years")
```

```output
 effort  equilibrium  yield/yr  recovery half-life
  0.05        8750       438     1.98 years
  0.10        7500       750     2.31 years
  0.20        5000      1000     3.47 years
  0.30        2500       750     6.93 years
  0.38         500       190    34.66 years
maximum sustainable yield rK/4 = 1000 tonnes per year at E = r/2 = 0.2
E = 0.1: knocked down 30%, halfway back after 2.96 years
E = 0.2: knocked down 30%, halfway back after 4.44 years
E = 0.3: knocked down 30%, halfway back after 8.87 years
```

The yield rises from 438 to 1,000 tonnes per year as the effort climbs to 0.2, then falls again: an effort of 0.3 yields only 750 tonnes from a stock of 2,500, and 0.38 brings in 190 from a stock of only 500, which would take 34.66 years to recover halfway from a knock. The recovery half-life, ln 2/(r − E), grows from 2.31 years at E = 0.1 to 3.47 at the maximum yield and 6.93 at E = 0.3, in the ratio 1 : 1.5 : 3. The simulated 30% knocks take 2.96, 4.44 and 8.87 years to come back halfway: about 28% longer than the linear estimates in every case, because the restoring push weakens as the stock falls further below its equilibrium, but in exactly the same 1 : 1.5 : 3 ratio. Fishing at the maximum yield makes recovery 1.5 times slower than fishing at half that effort.

::: challenge Sustainable harvest [medium]
Write `harvest_equilibrium(r, K, E)` returning `(population, yield_per_year)` at the stable equilibrium of y′ = ry(1 − y/K) − Ey. If E ≥ r the population dies out: return `(0.0, 0.0)`.
```python starter
def harvest_equilibrium(r, K, E):
    return K, E * K
```
```python solution
def harvest_equilibrium(r, K, E):
    if E >= r:
        return 0.0, 0.0
    y = K * (1 - E / r)
    return y, E * y
```
```python test
_y, _h = harvest_equilibrium(0.4, 10000, 0.2)
assert abs(_y - 5000) < 1e-9 and abs(_h - 0.4 * 10000 / 4) < 1e-9, "At E = r/2: half of K and the maximum yield rK/4."
_y2, _h2 = harvest_equilibrium(0.4, 10000, 0.3)
assert abs(_y2 - 2500) < 1e-9 and abs(_h2 - 750) < 1e-9, "Fishing harder leaves fewer fish and a smaller yield."
assert harvest_equilibrium(0.4, 10000, 0.5) == (0.0, 0.0), "Effort above r wipes the stock out."
assert max(harvest_equilibrium(0.4, 10000, _e / 100)[1] for _e in range(41)) == harvest_equilibrium(0.4, 10000, 0.2)[1], "The yield peaks at E = r/2."
"SUCCESS: You found the sustainable harvest."
```
Hint: At equilibrium the growth ry(1 − y/K) equals the catch Ey; divide by y and solve for y.
:::

## 4. The Allee effect: a threshold for survival

In the logistic model, any population above zero grows. Real populations below a certain size often do not: animals cannot find mates, flowers are not pollinated, groups cannot defend themselves. This is the **Allee effect**, and one model of it is y′ = ry(y/A − 1)(1 − y/K) with a threshold 0 < A < K. Now there are three equilibria: 0 and K are stable, while A is unstable. A population that starts just above A grows to K; one that starts just below A dies out.

This changes conservation decisions. A population that falls below its threshold, through hunting, habitat loss or disease, collapses on its own even when the cause is removed, so the target is to keep it above A, not merely to stop the decline. The same equation, with "adopters" in place of animals, describes products and social networks that need a critical mass of users before growth takes off.

::: math
\[ y' = r y \Big(\frac yA - 1\Big)\Big(1 - \frac yK\Big), \qquad \text{equilibria } 0 \text{ (stable)},\ A \text{ (unstable)},\ K \text{ (stable)} \]
In code: with r = 0.2, A = 100 and K = 1000, start populations at 50, 95, 105 and 300, and report where each ends up after 80 years and when it crosses 10 or 900.
:::

Predict before running: which takes longer, the population starting at 95 to fall below 10, or the one starting at 105 to rise above 900?

```python type
r_a, A, K_a = 0.2, 100.0, 1000.0
allee = lambda tt, y: [r_a * y[0] * (y[0] / A - 1) * (1 - y[0] / K_a)]
low = lambda tt, y: y[0] - 10
high = lambda tt, y: y[0] - 900
ts = np.linspace(0, 80, 801)
for start in (50.0, 95.0, 105.0, 300.0):
    sol = solve_ivp(allee, (0, 80), [start], t_eval=ts, events=[low, high], rtol=1e-10, atol=1e-10)
    crossing = (f"below 10 after {sol.t_events[0][0]:.1f} years" if len(sol.t_events[0]) else f"above 900 after {sol.t_events[1][0]:.1f} years")
    print(f"start {start:5.0f}: after 80 years {sol.y[0][-1]:8.2f}; {crossing}")
    plt.plot(sol.t, sol.y[0], label=f"start {start:.0f}")
plt.axhline(A, ls=":", color="red"); plt.xlabel("years"); plt.legend(); plt.show()
```

```output
start    50: after 80 years     0.00; below 10 after 11.3 years
start    95: after 80 years     0.00; below 10 after 27.3 years
start   105: after 80 years  1000.00; above 900 after 18.7 years
start   300: after 80 years  1000.00; above 900 after 3.3 years
```

The populations starting at 50 and 95 die out, and those starting at 105 and 300 grow to 1000. Starting close to the threshold makes both fates slow, because the growth rate is nearly zero near A; the plot shows the curves lingering near the red line before they peel away. The population starting at 95 takes 27.3 years to fall below 10, longer than the 18.7 years the one starting at 105 needs to pass 900, because the growth term is tiny for small populations on the way down as well as near the threshold. Two populations that differ by only 10 animals at the start end up 1000 apart.

## 5. When Euler's method turns into chaos

Apply Euler's method with step h to the logistic equation: yₙ₊₁ = yₙ + h r yₙ(1 − yₙ/K). With the rescaling x = hr y/((1 + hr)K), this becomes exactly the **logistic map** xₙ₊₁ = R xₙ(1 − xₙ) with R = 1 + hr, met in [recurrences](#/notebook-lab?lesson=math-recurrences). The equation's solutions always rise smoothly to K, but the map settles at its fixed point only when R < 3, that is when hr < 2. For 1 < hr < 2 the numerical solution overshoots K and oscillates back; for hr between 2 and about 2.57 it cycles forever between values on either side of K; beyond that it becomes chaotic.

This is the stability limit of [Euler's method](#/notebook-lab?lesson=math-eulers-method) at work: near y = K the equation behaves like y′ = −r(y − K), and Euler's method on a decaying equation is stable only for hr < 2. The oscillation and chaos belong to the method, not the model, which is a warning for anyone who sees cycles in a simulation: check that they survive a smaller step.

::: math
\[ y_{n+1} = y_n + hr\,y_n\Big(1 - \frac{y_n}{K}\Big) \;\longleftrightarrow\; x_{n+1} = (1 + hr)\,x_n(1 - x_n), \qquad \text{converges to } K \iff hr < 2 \]
In code: run Euler's method on the logistic equation (r = 1, K = 1000, y₀ = 10) with steps h = 0.5, 1.5, 2.3 and 2.8, and print the last six values after 500 steps.
:::

Predict before running: with hr = 1.5, does the numerical solution go above 1000 on its way to settling?

```python type
r_e, K_e = 1.0, 1000.0
for h in (0.5, 1.5, 2.3, 2.8):
    y, path = 10.0, []
    for _ in range(500):
        y = y + h * r_e * y * (1 - y / K_e)
        path.append(y)
    print(f"hr = {h * r_e}: max {max(path):7.1f}; last six " + ", ".join(f"{v:6.1f}" for v in path[-6:]))
```

```output
hr = 0.5: max  1000.0; last six 1000.0, 1000.0, 1000.0, 1000.0, 1000.0, 1000.0
hr = 1.5: max  1001.9; last six 1000.0, 1000.0, 1000.0, 1000.0, 1000.0, 1000.0
hr = 2.3: max  1182.5; last six 1181.7,  687.9, 1181.7,  687.9, 1181.7,  687.9
hr = 2.8: max  1289.3; last six  913.0, 1135.4,  705.0, 1287.3,  251.7,  779.0
```

With hr = 0.5 the solution rises smoothly to 1000, never exceeding it. With hr = 1.5 it overshoots, only slightly, to 1001.9, and then oscillates back to K. With hr = 2.3 it never settles, alternating forever between 1181.7 and 687.9, one above 1000 and one below. With hr = 2.8 the values jump around irregularly without repeating: chaos, from a method applied to an equation whose true solutions are as calm as can be.

::: challenge Estimating r and K from data [medium]
Write `estimate_rK(ts, ys)` that estimates r and K from evenly spaced samples of a logistic curve. Use the fact that the per-capita growth rate y′/y = r − (r/K)y is a straight line in y: estimate y′ by central differences (yᵢ₊₁ − yᵢ₋₁)/(tᵢ₊₁ − tᵢ₋₁) at the interior points, fit a line to (yᵢ, y′ᵢ/yᵢ) with `np.polyfit`, and return `(r, K)` from its intercept and slope.
```python starter
def estimate_rK(ts, ys):
    r = math.log(ys[1] / ys[0]) / (ts[1] - ts[0])
    return r, max(ys)
```
```python solution
def estimate_rK(ts, ys):
    ts, ys = np.asarray(ts, float), np.asarray(ys, float)
    dy = (ys[2:] - ys[:-2]) / (ts[2:] - ts[:-2])
    mid = ys[1:-1]
    slope, intercept = np.polyfit(mid, dy / mid, 1)
    return intercept, -intercept / slope
```
```python test
_ts = np.arange(0, 20.01, 0.1)
_ys = [500 / (1 + 49 * math.exp(-0.5 * _t)) for _t in _ts]
_r, _K = estimate_rK(_ts, _ys)
assert abs(_r - 0.5) < 0.005, f"r should be about 0.5; got {_r}."
assert abs(_K - 500) < 5, f"K should be about 500, even though the data stop at {max(_ys):.0f}; got {_K}."
"SUCCESS: You estimated logistic parameters by straightening the growth rate."
```
Hint: A line a + b·y fitted to y′/y has intercept a = r and slope b = −r/K, so K = −a/b. The data stop before reaching K, so max(ys) underestimates it.
:::

## Reference: logistic growth

- y′ = ry(1 − y/K); with u = 1/y it is linear: y(t) = K/(1 + ((K − y₀)/y₀)e^{−rt}).
- Bernoulli equations y′ + py = qyⁿ become linear with u = y^{1−n}.
- Inflection at y = K/2, t* = ln((K − y₀)/y₀)/r, top growth rate rK/4; the curve is symmetric about t*.
- Fitting K before the inflection is ill-conditioned; estimates firm up only after the curve bends.
- Proportional harvest Ey: y* = K(1 − E/r), yield EK(1 − E/r), maximum rK/4 at E = r/2, recovery rate r − E.
- Allee effect y′ = ry(y/A − 1)(1 − y/K): threshold A is unstable; below it the population dies out.
- Euler on the logistic equation is the logistic map with R = 1 + hr; it converges only for hr < 2.

As a transfer task, a rumour spreads through a school of 1,200 students. Each day, a student who knows it tells others at a rate that makes the number who know it follow y′ = 0.8y(1 − y/1200), starting from 3 students. Find the day the rumour spreads fastest and how many students hear it that day, then add a forgetting term −0.1y and find how many students know the rumour in the long run. Then fit the model to the first 5 days of simulated noisy data and compare the predicted final number with the truth. The next lesson moves to equations with a second derivative, the language of vibrations: second-order linear equations.
