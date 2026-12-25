# Slope fields

A differential equation such as y′ = t − y does not tell you y directly. It tells you, at every point (t, y), how steeply a solution through that point must climb. Drawing a short line with that slope at many points gives a **slope field**, a picture of every solution at once. Before solving anything, it shows where solutions settle, where they run away, where a fish population will crash if harvested too hard, and where an equation that looks harmless sends its solution to infinity in finite time.

[Laws as rates](#/notebook-lab?lesson=math-laws-as-rates) drew a first direction field for a cooling cup and found its equilibrium. This lesson reads slope fields more deeply: isoclines as a quick way to sketch them, phase lines for equations that do not depend on time, and how equilibria appear and vanish as a parameter changes; when solutions are not unique or blow up; funnels, where nearby solutions converge or spread apart; and direction fields for two interacting populations.

Prerequisites: [laws as rates](#/notebook-lab?lesson=math-laws-as-rates), [the fundamental theorem of calculus](#/notebook-lab?lesson=math-fundamental-theorem) and [Newton's method](#/notebook-lab?lesson=math-newtons-method). Run the demos in order: the first one imports the libraries the rest use.

## 1. Slopes, isoclines and solution curves

A first-order equation y′ = f(t, y) assigns a slope to every point of the plane. A solution is a curve that is tangent to the slope at every point it passes through, so solutions can be traced by following the little lines, like a boat following a current. Drawing the lines on a grid is easy for a computer; by hand, **isoclines** help: curves along which the slope has a fixed value c, found by solving f(t, y) = c. On each isocline every line segment is parallel.

For y′ = t − y the isoclines are the straight lines y = t − c. The isocline for slope 1 is y = t − 1, and along it the slope equals the line's own slope, so that line is itself a solution. Every other solution, y = t − 1 + Ce^{−t}, approaches it as t grows, because the difference shrinks like e^{−t}. The slope field shows this at a glance: all curves funnel towards the line y = t − 1.

::: math
\[ y' = f(t, y), \qquad \text{isocline of slope } c: \ f(t, y) = c, \qquad y' = t - y: \ y = t - 1 + Ce^{-t} \]
In code: draw the slope field of y′ = t − y with normalised arrows, overlay the isoclines for slopes −1, 0, 1 and 2, and draw solutions from several starting values with `solve_ivp`, checking them against the formula.
:::

Predict before running: solutions starting at y(0) = −2 and y(0) = 3 begin far apart. What happens to the gap between them by t = 4?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

f = lambda t, y: t - y
T, Y = np.meshgrid(np.linspace(0, 4, 21), np.linspace(-2, 4, 21))
S = f(T, Y)
L = np.sqrt(1 + S ** 2)
plt.quiver(T, Y, 1 / L, S / L, angles="xy", color="gray", width=0.003)
ts = np.linspace(0, 4, 200)
for c in (-1, 0, 1, 2):
    plt.plot(ts, ts - c, ":", lw=1)
for y0 in (-2, 0, 1, 3):
    sol = solve_ivp(f, (0, 4), [y0], t_eval=ts, rtol=1e-9, atol=1e-12)
    exact = ts - 1 + (y0 + 1) * np.exp(-ts)
    plt.plot(sol.t, sol.y[0], lw=2)
    print(f"y(0) = {y0:+d}: y(4) = {sol.y[0][-1]:.6f}, formula {exact[-1]:.6f}")
plt.ylim(-2, 4); plt.xlabel("t"); plt.ylabel("y"); plt.show()
print(f"gap between y(0) = 3 and y(0) = -2 at t = 4: {5 * math.exp(-4):.4f}")
```

```output
y(0) = -2: y(4) = 2.981684, formula 2.981684
y(0) = +0: y(4) = 3.018316, formula 3.018316
y(0) = +1: y(4) = 3.036631, formula 3.036631
y(0) = +3: y(4) = 3.073263, formula 3.073263
gap between y(0) = 3 and y(0) = -2 at t = 4: 0.0916
```

The numerical solutions match the formula to six decimals. The curve starting at y(0) = 1 lies exactly on the line y = t − 1 (it is the isocline for slope 1), and the others are drawn towards it. The gap between the curves from −2 and 3 shrinks from 5 to 5e⁻⁴ ≈ 0.09 by t = 4: in the picture, they merge into the same stream.

## 2. Phase lines and the harvesting catastrophe

When the slope does not depend on t, as in y′ = f(y), the equation is **autonomous**, and the whole slope field is copies of one column shifted sideways. All the information fits on a single vertical line, the **phase line**: mark the **equilibria** where f(y) = 0, and between them draw arrows up where f > 0 and down where f < 0. An equilibrium with arrows pointing towards it on both sides is **stable**; arrows pointing away make it **unstable**.

A fish population with logistic growth and a constant harvest H per year follows y′ = ry(1 − y/K) − H. With no harvest there are two equilibria, 0 (unstable) and K (stable). As H grows, the stable equilibrium moves down and an unstable one moves up, and when H reaches rK/4, the largest growth rate the population can sustain, they collide and vanish. Beyond that point every population declines to zero. Such a **bifurcation**, a sudden change in behaviour as a parameter crosses a threshold, explains why some fisheries collapse abruptly after years of apparently sustainable fishing.

::: math
\[ y' = r y\Big(1 - \frac yK\Big) - H, \qquad y^* = \frac K2\Big(1 \pm \sqrt{1 - \frac{4H}{rK}}\Big), \qquad H_{\text{crit}} = \frac{rK}{4} \]
In code: for r = 0.5 per year and K = 1000 tonnes, print the equilibria and their stability for harvests H = 0, 60, 120, 125 and 130, and simulate a population starting at 600 tonnes under H = 120 and H = 130.
:::

Predict before running: under a harvest of 130 tonnes a year, just above the critical 125, how long until a population of 600 tonnes collapses?

```python type
r, K = 0.5, 1000.0
growth = lambda y, H: r * y * (1 - y / K) - H
print(f"critical harvest rK/4 = {r * K / 4:.0f} tonnes per year")
for H in (0, 60, 120, 125, 130):
    disc = 1 - 4 * H / (r * K)
    if disc < 0:
        print(f"H = {H:3d}: no equilibria, every population declines")
        continue
    eqs = sorted({K / 2 * (1 - math.sqrt(disc)), K / 2 * (1 + math.sqrt(disc))})
    labels = []
    for e in eqs:
        left, right = growth(e - 1e-3, H), growth(e + 1e-3, H)
        kind = "stable" if left > 0 > right else "unstable" if left < 0 < right else "semi-stable"
        labels.append(f"{e:.1f} ({kind})")
    print(f"H = {H:3d}: equilibria " + ", ".join(labels))
for H in (120, 130):
    dead = lambda t, y: y[0]
    dead.terminal = True
    sol = solve_ivp(lambda t, y: [growth(y[0], H)], (0, 200), [600.0], events=dead, rtol=1e-9)
    end = f"collapses at t = {sol.t_events[0][0]:.1f} years" if sol.t_events[0].size else f"settles near {sol.y[0][-1]:.1f} tonnes"
    print(f"start 600 t, harvest {H}: {end}")
```

```output
critical harvest rK/4 = 125 tonnes per year
H =   0: equilibria 0.0 (unstable), 1000.0 (stable)
H =  60: equilibria 139.4 (unstable), 860.6 (stable)
H = 120: equilibria 400.0 (unstable), 600.0 (stable)
H = 125: equilibria 500.0 (semi-stable)
H = 130: no equilibria, every population declines
start 600 t, harvest 120: settles near 600.0 tonnes
start 600 t, harvest 130: collapses at t = 43.2 years
```

With no harvest the equilibria are 0 (unstable) and 1000 (stable). At H = 120 the stable equilibrium has moved down to 600 and an unstable one up to 400: a population above 400 recovers, one below it dies out. At H = 125 the two merge at 500 into a semi-stable point, and at H = 130 none remain. Starting from 600 tonnes, a harvest of 120 keeps the population steady, but a harvest of 130, only 8% more, drives it extinct in about 43 years. The collapse is slow at first, while growth nearly balances the harvest, and then rapid.

::: challenge Equilibria under harvesting [medium]
Write `harvest_equilibria(r, K, H)` returning the sorted list of equilibria of y′ = ry(1 − y/K) − H (with H ≥ 0): two values when H < rK/4, one when H = rK/4 (within 1e-12 relative), and an empty list when H > rK/4.
```python starter
def harvest_equilibria(r, K, H):
    return [0.0, float(K)]
```
```python solution
def harvest_equilibria(r, K, H):
    disc = 1 - 4 * H / (r * K)
    if disc < -1e-12:
        return []
    if abs(disc) <= 1e-12:
        return [K / 2]
    s = math.sqrt(disc)
    return [K / 2 * (1 - s), K / 2 * (1 + s)]
```
```python test
assert np.allclose(harvest_equilibria(0.5, 1000, 0), [0, 1000]), "No harvest: 0 and K."
assert np.allclose(harvest_equilibria(0.5, 1000, 120), [400, 600]), "H = 120: the stable state drops to 600, the threshold rises to 400."
assert np.allclose(harvest_equilibria(0.5, 1000, 125), [500]), "At the critical harvest the two equilibria merge."
assert harvest_equilibria(0.5, 1000, 130) == [], "Beyond rK/4 there is no equilibrium at all."
"SUCCESS: You tracked equilibria through a bifurcation."
```
Hint: Set ry(1 − y/K) = H and solve the quadratic in y. Its discriminant is proportional to 1 − 4H/(rK): positive, zero or negative.
:::

## 3. When the picture lies: non-uniqueness and blow-up

A slope field suggests that through every point runs exactly one solution. That is guaranteed when f and its derivative ∂f/∂y are continuous near the point (the **existence and uniqueness theorem**). When ∂f/∂y blows up, uniqueness can fail. For y′ = √|y| with y(0) = 0, the function y = 0 is a solution, but so is y = t²/4 for t ≥ 0, and so is any curve that sits at 0 for a while and then lifts off. A tank draining through a hole obeys a similar equation, which is why one cannot tell from an empty tank when it emptied.

Even when solutions are unique, they need not exist forever. For y′ = y² with y(0) = 1, the solution is y = 1/(1 − t), which reaches infinity at t = 1. Nothing in the slope field warns of it: the slopes are steep but finite everywhere. The growth feeds on itself faster than exponentially. Numerical solvers react by taking ever smaller steps and then stopping. Equations of this kind model runaway chemical reactions, thermal runaway in batteries and the formation of singularities in fluid flow.

::: math
\[ y' = \sqrt{|y|},\ y(0) = 0: \ y = 0 \text{ and } y = \frac{t^2}{4} \ (t \ge 0), \qquad y' = y^2,\ y(0) = 1: \ y = \frac{1}{1 - t} \to \infty \text{ as } t \to 1 \]
In code: check that both y = 0 and y = t²/4 satisfy y′ = √|y|, then solve y′ = y² from y(0) = 1 with `solve_ivp` up to t = 2 and report where it stops and how large y has become.
:::

Predict before running: when asked to integrate y′ = y² from t = 0 to t = 2, what will `solve_ivp` report?

```python type
ts = np.linspace(0, 3, 7)
for name, y_fn, dy_fn in (("y = 0", lambda t: 0 * t, lambda t: 0 * t), ("y = t^2/4", lambda t: t ** 2 / 4, lambda t: t / 2)):
    resid = np.max(np.abs(dy_fn(ts) - np.sqrt(np.abs(y_fn(ts)))))
    print(f"{name:10s}: largest |y' - sqrt|y|| on [0, 3] = {resid:.1e}")
sol = solve_ivp(lambda t, y: y ** 2, (0, 2), [1.0], rtol=1e-10, atol=1e-12)
print(f"solve_ivp status {sol.status}: {sol.message}")
print(f"last time reached {sol.t[-1]:.10f}, y there {sol.y[0][-1]:.3e}, exact 1/(1 - t) = {1 / (1 - sol.t[-1]):.3e}, steps taken {sol.t.size}")
```

```output
y = 0     : largest |y' - sqrt|y|| on [0, 3] = 0.0e+00
y = t^2/4 : largest |y' - sqrt|y|| on [0, 3] = 0.0e+00
solve_ivp status -1: Required step size is less than spacing between numbers.
last time reached 1.0000000000, y there 2.315e+13, exact 1/(1 - t) = 6.246e+10, steps taken 1307
```

Both functions satisfy y′ = √|y| exactly, so two different solutions leave the same starting point. For y′ = y², the solver reports that the required step size became smaller than the spacing between floating-point numbers, and stops at t = 1 to ten decimals, after over a thousand ever-shorter steps. Its last value, about 2 × 10¹³, is far from the formula's 6 × 10¹⁰ at the printed time: so close to the blow-up, a change in the last digit of t changes y enormously, and no answer can be trusted. It cannot integrate past the blow-up, because the solution does not exist there.

::: challenge Find the blow-up time [medium]
Write `blowup_time(f, y0, cap=1e8, t_max=100.0)` that integrates y′ = f(t, y) from y(0) = y0 with `solve_ivp` (rtol=1e-10, atol=1e-12) and returns the time at which |y| first reaches `cap`, using a terminal event, or `math.inf` if it does not happen before `t_max`.
```python starter
def blowup_time(f, y0, cap=1e8, t_max=100.0):
    return math.inf
```
```python solution
def blowup_time(f, y0, cap=1e8, t_max=100.0):
    hit = lambda t, y: abs(y[0]) - cap
    hit.terminal = True
    sol = solve_ivp(lambda t, y: [f(t, y[0])], (0, t_max), [y0], events=hit, rtol=1e-10, atol=1e-12)
    return sol.t_events[0][0] if sol.t_events[0].size else math.inf
```
```python test
assert abs(blowup_time(lambda t, y: y * y, 1.0) - 1.0) < 1e-6, "y' = y^2 from 1 blows up at t = 1."
assert abs(blowup_time(lambda t, y: 1 + y * y, 0.0) - math.pi / 2) < 1e-6, "y' = 1 + y^2 gives y = tan t, which blows up at pi/2."
assert blowup_time(lambda t, y: y, 1.0, t_max=10.0) == math.inf, "Exponential growth is fast but never infinite in finite time."
"SUCCESS: You detected a finite-time blow-up numerically."
```
Hint: Make an event function that crosses zero when |y| reaches the cap, mark it terminal, and read the event time from `sol.t_events[0]`.
:::

## 4. Funnels and anti-funnels

The slope field also shows whether nearby solutions stay together. In a **funnel**, neighbouring solutions are pushed towards each other, so small differences in the starting value, or small errors made by a numerical method, die away. In an **anti-funnel**, they are pushed apart, and small differences grow. The deciding quantity is ∂f/∂y: where it is negative, the slope decreases as y increases, so a solution that is too high is steered down and one that is too low is steered up.

For y′ = −y + sin t, solutions from every starting value converge to one periodic solution, the steady response to the forcing; ∂f/∂y = −1. For y′ = y − sin t, ∂f/∂y = +1, and solutions starting a hundredth apart separate like eᵗ; only one special solution stays bounded, and any error knocks a numerical solution off it. Engineers want their systems to behave like funnels; weather forecasters live with the consequences of anti-funnels.

::: math
\[ \frac{d}{dt}(y_1 - y_2) = f(t, y_1) - f(t, y_2) \approx \frac{\partial f}{\partial y}\,(y_1 - y_2) \;\Rightarrow\; |y_1 - y_2| \approx |y_1(0) - y_2(0)|\,e^{\int \partial f/\partial y\,dt} \]
In code: start five solutions of each equation from y(0) = 0.49, 0.495, 0.5, 0.505 and 0.51, integrate to t = 10, and print the spread at t = 0, 5 and 10; then plot both families.
:::

Predict before running: for y′ = y − sin t, how much does a spread of 0.02 grow by t = 10?

```python type
starts = np.linspace(0.49, 0.51, 5)
ts = np.linspace(0, 10, 401)
fig, axes = plt.subplots(1, 2, figsize=(10, 3.5))
for ax, (name, fn) in zip(axes, (("funnel y' = -y + sin t", lambda t, y: -y + np.sin(t)), ("anti-funnel y' = y - sin t", lambda t, y: y - np.sin(t)))):
    sols = np.array([solve_ivp(fn, (0, 10), [s], t_eval=ts, rtol=1e-10, atol=1e-12).y[0] for s in starts])
    spread = sols.max(axis=0) - sols.min(axis=0)
    print(f"{name:27s}: spread at t = 0, 5, 10: {spread[0]:.3e}, {spread[200]:.3e}, {spread[400]:.3e}")
    for row in sols:
        ax.plot(ts, row)
    ax.set_title(name); ax.set_ylim(-3, 3)
plt.show()
print(f"0.02 e^10 = {0.02 * math.exp(10):.1f},  0.02 e^-10 = {0.02 * math.exp(-10):.1e}")
```

```output
funnel y' = -y + sin t     : spread at t = 0, 5, 10: 2.000e-02, 1.348e-04, 9.080e-07
anti-funnel y' = y - sin t : spread at t = 0, 5, 10: 2.000e-02, 2.968e+00, 4.405e+02
0.02 e^10 = 440.5,  0.02 e^-10 = 9.1e-07
```

In the funnel the spread shrinks from 0.02 to about 1.3 × 10⁻⁴ at t = 5 and 9 × 10⁻⁷ at t = 10, exactly the factor e^{−t}; the five curves become one. In the anti-funnel the spread grows to about 3 at t = 5 and about 440 at t = 10, the factor eᵗ; the curves fly apart, some up and some down, from the one bounded solution between them, which starts at y(0) = 0.5.

## 5. Direction fields for two populations

Two interacting quantities x(t) and y(t), such as prey and predators, obey a pair of equations x′ = f(x, y), y′ = g(x, y). Plotting y against x, the **phase plane**, the direction of motion at each point is the arrow (f, g), and a **direction field** of these arrows shows how the pair evolves without solving anything. The curves where x′ = 0 or y′ = 0, the **nullclines**, split the plane into regions where each population is rising or falling, and they cross at equilibria.

For the Lotka–Volterra model, prey grow on their own and are eaten, x′ = ax − bxy, while predators die out on their own and grow by eating, y′ = −cy + dxy. The nullclines are the lines y = a/b and x = c/d, crossing at the equilibrium (c/d, a/b). Around it the arrows circulate: many prey feed a rise in predators, which then eat the prey down, after which the predators starve and the prey recover. The orbits are closed loops, and the populations cycle forever, as records of lynx and hare pelts from the Hudson's Bay Company famously suggest.

::: math
\[ x' = a x - b x y, \qquad y' = -c y + d x y, \qquad \text{nullclines: } y = \frac ab \ (x' = 0), \quad x = \frac cd \ (y' = 0), \qquad \text{equilibrium } \Big(\frac cd, \frac ab\Big) \]
In code: for a = 1, b = 0.1, c = 1.5 and d = 0.075, draw the direction field and nullclines in the phase plane, add the orbit starting from 10 prey and 5 predators, and print the orbit's range and its period.
:::

Predict before running: starting from 10 prey and 5 predators, which population peaks first?

```python type
a_, b_, c_, d_ = 1.0, 0.1, 1.5, 0.075
X, Yp = np.meshgrid(np.linspace(1, 60, 22), np.linspace(1, 30, 22))
U, V = a_ * X - b_ * X * Yp, -c_ * Yp + d_ * X * Yp
N = np.hypot(U, V)
plt.quiver(X, Yp, U / N, V / N, color="gray", width=0.003)
plt.axhline(a_ / b_, ls=":", label="x' = 0"); plt.axvline(c_ / d_, ls="--", label="y' = 0")
rhs = lambda t, s: [a_ * s[0] - b_ * s[0] * s[1], -c_ * s[1] + d_ * s[0] * s[1]]
sol = solve_ivp(rhs, (0, 30), [10, 5], dense_output=True, rtol=1e-10, atol=1e-10, max_step=0.01)
plt.plot(sol.y[0], sol.y[1], "k", lw=2); plt.xlabel("prey"); plt.ylabel("predators"); plt.legend(); plt.show()
print(f"equilibrium ({c_ / d_:.1f}, {a_ / b_:.1f}); prey range {sol.y[0].min():.2f} to {sol.y[0].max():.2f}, predators {sol.y[1].min():.2f} to {sol.y[1].max():.2f}")
first_peak = lambda v: sol.t[1:-1][(v[1:-1] > v[:-2]) & (v[1:-1] >= v[2:])][0]
t_prey_peak, t_pred_peak = first_peak(sol.y[0]), first_peak(sol.y[1])
print(f"first prey peak at t = {t_prey_peak:.2f}, first predator peak at t = {t_pred_peak:.2f}")
up = np.nonzero((sol.y[0][:-1] < 20) & (sol.y[0][1:] >= 20))[0]
print(f"period (time between upward crossings of x = 20): {sol.t[up[1]] - sol.t[up[0]]:.3f}")
```

```output
equilibrium (20.0, 10.0); prey range 7.93 to 40.60, predators 3.09 to 23.28
first prey peak at t = 2.48, first predator peak at t = 3.38
period (time between upward crossings of x = 20): 5.480
```

The equilibrium is at 20 prey and 10 predators. The orbit from (10, 5) circles it as a closed loop, with prey ranging between about 7.9 and 40.6 and predators between about 3.1 and 23.3. The prey peak first, about 0.9 time units before the predators, which then crash the prey population. The cycle repeats with a period of about 5.5, longer than the 2π/√(ac) ≈ 5.13 that a linear approximation near the equilibrium predicts, because the orbit swings far from it.

::: challenge Classify equilibria on a phase line [easy]
Write `classify(f, equilibria, h=1e-6)` returning a list with "stable", "unstable" or "semi-stable" for each equilibrium of y′ = f(y), judged from the signs of f at y − h and y + h.
```python starter
def classify(f, equilibria, h=1e-6):
    return ["stable" if f(e) < 0 else "unstable" for e in equilibria]
```
```python solution
def classify(f, equilibria, h=1e-6):
    out = []
    for e in equilibria:
        left, right = f(e - h), f(e + h)
        if left > 0 > right:
            out.append("stable")
        elif left < 0 < right:
            out.append("unstable")
        else:
            out.append("semi-stable")
    return out
```
```python test
_logistic = lambda y: 0.5 * y * (1 - y / 1000)
assert classify(_logistic, [0, 1000]) == ["unstable", "stable"], "Logistic growth: 0 repels, K attracts."
assert classify(lambda y: 0.5 * y * (1 - y / 1000) - 120, [400, 600]) == ["unstable", "stable"], "With harvesting: a threshold and a stable state."
assert classify(lambda y: (y - 2) ** 2, [2]) == ["semi-stable"], "Arrows point the same way on both sides."
"SUCCESS: You read stability from a phase line."
```
Hint: At an equilibrium f is zero, so look just to either side. Arrows towards it from both sides (f > 0 below, f < 0 above) mean stable.
:::

## Reference: slope fields

- y′ = f(t, y): a slope at every point; solutions follow the slopes; isoclines f(t, y) = c have equal slopes.
- Autonomous y′ = f(y): phase line, equilibria where f = 0, stable if the arrows point in; bifurcations as parameters change (harvest threshold rK/4).
- Uniqueness needs f and ∂f/∂y continuous; y′ = √|y| has several solutions from 0; y′ = y² blows up at t = 1/y₀.
- ∂f/∂y < 0: funnel, differences shrink; > 0: anti-funnel, differences grow like e^{∫∂f/∂y dt}.
- Systems: direction field (f, g) in the phase plane; nullclines meet at equilibria; Lotka–Volterra orbits are closed cycles.

As a transfer task, the equation y′ = y(1 − y)(y − a) with 0 < a < 1 models a population that dies out if it falls too low (the Allee effect). Draw its slope field for a = 0.3, find and classify its equilibria with a phase line, and determine which starting populations survive. Then explain what happens to the threshold as a increases towards 1. The next lesson steps along the slope field to build approximate solutions: Euler's method and its error.
