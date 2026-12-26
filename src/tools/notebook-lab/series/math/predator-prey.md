# Predator–prey systems

During the First World War, fishing in the Adriatic Sea almost stopped. When it resumed, the biologist Umberto D'Ancona noticed something odd in the fish market records: the share of sharks and other predatory fish had risen sharply during the war years. Less fishing should have helped every species, so why had the predators gained relative to their prey? His father-in-law, the mathematician Vito Volterra, answered with a pair of differential equations, and in doing so founded mathematical ecology. The same equations were found independently by Alfred Lotka, and they still frame how we think about predators and prey, hosts and parasites, and even immune cells and viruses.

[Slope fields](#/notebook-lab?lesson=math-slope-fields) drew the Lotka–Volterra direction field and saw the predator peaks lag behind the prey peaks. This lesson goes much further. It finds the hidden conserved quantity that makes the cycles close up, proves that the populations' long-run averages equal the equilibrium, uses that to explain D'Ancona's puzzle, shows how fragile the closed cycles are, meets the **paradox of enrichment**, where feeding the prey destabilises the whole system, and finally fits the model's parameters to noisy data.

Prerequisites: [equilibria and stability](#/notebook-lab?lesson=math-equilibria-and-stability), [phase space](#/notebook-lab?lesson=math-phase-space) and [slope fields](#/notebook-lab?lesson=math-slope-fields). Run the demos in order: the first one imports the libraries the rest use.

## 1. A hidden conserved quantity

The Lotka–Volterra equations are x′ = ax − bxy for the prey and y′ = −cy + dxy for the predators: prey grow on their own and are eaten at a rate proportional to encounters, and predators die on their own and grow by eating. The only coexistence equilibrium is (c/d, a/b), and its Jacobian has purely imaginary eigenvalues ±i√(ac): a centre, the borderline case where, as [equilibria and stability](#/notebook-lab?lesson=math-equilibria-and-stability) showed, linearisation cannot decide what happens.

Here the nonlinear system settles it, because it conserves a quantity. Dividing y′ by x′ gives dy/dx = y(−c + dx)/(x(a − by)), which separates: (a − by)/y dy = (−c + dx)/x dx. Integrating both sides shows that V = dx − c ln x + by − a ln y stays constant along every solution. V is smallest at the equilibrium and grows away from it like a bowl, so each level curve is a closed loop, and every solution cycles forever around its own loop. Small cycles have period close to 2π/√(ac); larger ones take longer.

::: math
\[ x' = ax - bxy, \quad y' = -cy + dxy, \qquad V(x, y) = dx - c\ln x + by - a\ln y = \text{const}, \qquad T_{\text{small}} = \frac{2\pi}{\sqrt{ac}} \]
In code: with a = 1, b = 0.1, c = 1.5, d = 0.075 (equilibrium 20 prey, 10 predators), check that V stays constant along a simulated solution, and measure the period of cycles of increasing size.
:::

Predict before running: is the period of a large cycle (starting at 5 prey) longer or shorter than that of a small one?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import least_squares

a, b, c, d = 1.0, 0.1, 1.5, 0.075
lv = lambda t, s: [a * s[0] - b * s[0] * s[1], -c * s[1] + d * s[0] * s[1]]
V = lambda x, y: d * x - c * np.log(x) + b * y - a * np.log(y)
sol = solve_ivp(lv, (0, 50), [10.0, 5.0], t_eval=np.linspace(0, 50, 5001), rtol=1e-12, atol=1e-12)
Vs = V(*sol.y)
print(f"V along the solution: start {Vs[0]:.10f}, largest change {np.abs(Vs - Vs[0]).max():.2e}")
print(f"small-cycle period 2 pi / sqrt(ac) = {2 * math.pi / math.sqrt(a * c):.4f}")
for x0 in (19.0, 15.0, 10.0, 5.0, 2.0):
    up = lambda t, s: s[1] - 10.0
    up.direction = 1
    s2 = solve_ivp(lv, (0, 100), [x0, 10.0], events=up, rtol=1e-12, atol=1e-12)
    times = s2.t_events[0]
    print(f"start at ({x0:4.1f}, 10): period {times[1] - times[0]:.4f}; prey range {s2.y[0].min():.2f} to {s2.y[0].max():.2f}")
```

```output
V along the solution: start -3.8133155519, largest change 5.46e-12
small-cycle period 2 pi / sqrt(ac) = 5.1302
start at (19.0, 10): period 5.1316; prey range 19.00 to 21.03
start at (15.0, 10): period 5.1706; prey range 15.00 to 26.00
start at (10.0, 10): period 5.3386; prey range 10.00 to 35.13
start at ( 5.0, 10): period 5.8304; prey range 5.00 to 51.73
start at ( 2.0, 10): period 6.7131; prey range 2.00 to 74.30
```

V stays constant to about 5 × 10⁻¹² along the solution, confirming that it is conserved. Cycles close to the equilibrium have periods near 2π/√1.5 ≈ 5.130 (5.132 starting at 19 prey), and larger cycles take longer: 5.17 starting at 15 prey, 5.34 starting at 10, 5.83 starting at 5 and 6.71 starting at 2, where the prey spend a long time near zero before recovering. Unlike a linear oscillator, the period depends on the amplitude.

::: challenge The conserved quantity [easy]
Write `lv_invariant(x, y, a, b, c, d)` returning V = dx − c ln x + by − a ln y for the Lotka–Volterra system.
```python starter
def lv_invariant(x, y, a, b, c, d):
    return a * x + c * y
```
```python solution
def lv_invariant(x, y, a, b, c, d):
    return d * x - c * math.log(x) + b * y - a * math.log(y)
```
```python test
_s = solve_ivp(lv, (0, 20), [30.0, 4.0], rtol=1e-12, atol=1e-12)
assert abs(lv_invariant(*_s.y[:, -1], a, b, c, d) - lv_invariant(30.0, 4.0, a, b, c, d)) < 1e-8, "Conserved along a solution."
_eq = lv_invariant(20.0, 10.0, a, b, c, d)
assert all(lv_invariant(20 + _dx, 10 + _dy, a, b, c, d) > _eq for _dx, _dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 2))), "Smallest at the equilibrium."
"SUCCESS: You found the Lotka-Volterra invariant."
```
Hint: Separate dy/dx = y(−c + dx)/(x(a − by)) into a y side and an x side, and integrate each.
:::

## 2. Averages, fishing and D'Ancona's puzzle

Over a full cycle the populations swing widely, but their averages are fixed. Divide the prey equation by x: (ln x)′ = a − by. Integrate over one period T. The left side gives ln x(T) − ln x(0) = 0, because the cycle closes, so 0 = aT − b∫y dt, and the average predator population is a/b. In the same way the average prey population is c/d. Whatever the size of the cycle, the averages equal the equilibrium values.

Now add fishing that removes both species at the same per-capita rate E. The prey's growth rate falls from a to a − E and the predators' death rate rises from c to c + E. The averages become (c + E)/d for prey and (a − E)/b for predators: fishing *raises* the average prey and *lowers* the average predators. Reduce fishing, as in the war, and the balance tips towards the predators, exactly as D'Ancona saw. This is **Volterra's principle**, and it also warns that a pesticide killing both a pest and its natural predator can increase the pest.

::: math
\[ (\ln x)' = a - by \;\Rightarrow\; \bar y = \frac ab, \quad \bar x = \frac cd; \qquad \text{fishing at rate } E: \ \bar x = \frac{c + E}d,\ \bar y = \frac{a - E}b \]
In code: compute the average populations over many cycles for two different cycle sizes, then add fishing at E = 0.2 and 0.5 and compare the averages and the predators' share with the formulas.
:::

Predict before running: with fishing at E = 0.5, what fraction of the fish are predators, on average?

```python type
def averages(x0, y0, E, T=200):
    rhs = lambda t, s: [(a - E) * s[0] - b * s[0] * s[1], -(c + E) * s[1] + d * s[0] * s[1]]
    ts = np.linspace(0, T, 200001)
    s = solve_ivp(rhs, (0, T), [x0, y0], t_eval=ts, rtol=1e-11, atol=1e-12).y
    return np.trapezoid(s[0], ts) / T, np.trapezoid(s[1], ts) / T
for x0 in (15.0, 3.0):
    xm, ym = averages(x0, 10.0, 0.0)
    print(f"no fishing, start ({x0}, 10): average prey {xm:.3f} (c/d = {c / d:.1f}), predators {ym:.3f} (a/b = {a / b:.1f})")
for E in (0.0, 0.2, 0.5):
    xm, ym = averages(10.0, 5.0, E)
    print(f"fishing E = {E}: average prey {xm:.2f} (formula {(c + E) / d:.2f}), predators {ym:.2f} (formula {(a - E) / b:.2f}); predator share {ym / (xm + ym):.1%}")
```

```output
no fishing, start (15.0, 10): average prey 20.018 (c/d = 20.0), predators 9.979 (a/b = 10.0)
no fishing, start (3.0, 10): average prey 20.081 (c/d = 20.0), predators 9.872 (a/b = 10.0)
fishing E = 0.0: average prey 20.07 (formula 20.00), predators 9.93 (formula 10.00); predator share 33.1%
fishing E = 0.2: average prey 22.61 (formula 22.67), predators 7.95 (formula 8.00); predator share 26.0%
fishing E = 0.5: average prey 26.61 (formula 26.67), predators 4.92 (formula 5.00); predator share 15.6%
```

Without fishing, both a small cycle and a large one average close to 20 prey and 10 predators (20.02 and 9.98, 20.08 and 9.87); the small differences come from averaging over 200 time units, which is not a whole number of cycles. With fishing at E = 0.2 the average prey rise to about 22.6 and the predators fall to about 8; at E = 0.5, prey average about 26.6 and predators 4.9, so the predator share drops from about 33% without fishing to about 16%. Stopping the fishing would roughly double the predators' share, D'Ancona's observation.

::: challenge Volterra's principle [easy]
Write `fished_averages(a, b, c, d, E)` returning `(average_prey, average_predators)` for the Lotka–Volterra model with both species harvested at per-capita rate E. If E ≥ a the predators cannot persist: return `None`.
```python starter
def fished_averages(a, b, c, d, E):
    return c / d, a / b
```
```python solution
def fished_averages(a, b, c, d, E):
    if E >= a:
        return None
    return (c + E) / d, (a - E) / b
```
```python test
assert fished_averages(1, 0.1, 1.5, 0.075, 0) == (20.0, 10.0), "No fishing: the equilibrium."
_p, _q = fished_averages(1, 0.1, 1.5, 0.075, 0.5)
assert abs(_p - 2 / 0.075) < 1e-12 and abs(_q - 5) < 1e-12, "Fishing raises prey and lowers predators."
assert fished_averages(1, 0.1, 1.5, 0.075, 1.2) is None, "Fishing faster than the prey can grow ends coexistence."
"SUCCESS: You applied Volterra's principle."
```
Hint: Fishing lowers the prey's growth rate a to a − E and raises the predators' death rate c to c + E; the averages are the new equilibrium.
:::

## 3. Fragile cycles

The closed cycles depend on the exact form of the equations. Change them slightly, for instance by letting prey compete for food so that they grow logistically, x′ = ax(1 − x/K) − bxy, and the conserved quantity disappears. The equilibrium moves to x* = c/d, y* = (a/b)(1 − x*/K), and its Jacobian acquires a negative trace, −ax*/K. The centre becomes a stable spiral: every cycle winds inwards and the populations settle down.

A model whose qualitative behaviour changes under any small modification is called **structurally unstable**, and the Lotka–Volterra cycles are the classic example. Real predator–prey cycles, such as the famous ten-year cycle of snowshoe hares and lynx in Canada, cannot be explained by the original model alone, since any realistic detail would destroy its cycles. They need a mechanism that produces a robust limit cycle, which is the subject of the next section.

::: math
\[ x' = ax\Big(1 - \frac xK\Big) - bxy, \qquad J^* = \begin{pmatrix} -ax^*/K & -bx^* \\ dy^* & 0 \end{pmatrix}, \qquad \tau = -\frac{ax^*}{K} < 0,\quad \Delta = bd\,x^*y^* > 0 \]
In code: for K = 200, 60 and 30, find the equilibrium and the eigenvalues of its Jacobian, and simulate from (10, 5) to measure how quickly the oscillations die away.
:::

Predict before running: with K = 200, ten times the prey equilibrium, how much does the cycle shrink each period?

```python type
for K in (200.0, 60.0, 30.0):
    xs = c / d
    ys = a / b * (1 - xs / K)
    Jm = np.array([[-a * xs / K, -b * xs], [d * ys, 0.0]])
    lam = np.linalg.eigvals(Jm)
    rhs = lambda t, s, K=K: [a * s[0] * (1 - s[0] / K) - b * s[0] * s[1], -c * s[1] + d * s[0] * s[1]]
    s = solve_ivp(rhs, (0, 60), [10.0, 5.0], t_eval=np.linspace(0, 60, 6001), rtol=1e-11, atol=1e-12).y
    early, late = np.ptp(s[0][:1000]), np.ptp(s[0][-1000:])
    shrink = math.exp(lam[0].real * 2 * math.pi / abs(lam[0].imag)) if abs(lam[0].imag) > 0 else float("nan")
    print(f"K = {K:5.0f}: equilibrium ({xs:.1f}, {ys:.2f}); eigenvalues {np.round(lam, 4)}; amplitude factor per period {shrink:.3f}; prey swing first 10 vs last 10 time units: {early:.2f} -> {late:.4f}")
```

```output
K =   200: equilibrium (20.0, 9.00); eigenvalues [-0.05+1.1608j -0.05-1.1608j]; amplitude factor per period 0.763; prey swing first 10 vs last 10 time units: 26.43 -> 2.1758
K =    60: equilibrium (20.0, 6.67); eigenvalues [-0.1667+0.986j -0.1667-0.986j]; amplitude factor per period 0.346; prey swing first 10 vs last 10 time units: 19.36 -> 0.0045
K =    30: equilibrium (20.0, 3.33); eigenvalues [-0.3333+0.6236j -0.3333-0.6236j]; amplitude factor per period 0.035; prey swing first 10 vs last 10 time units: 13.10 -> 0.0000
```

With K = 200, the eigenvalues have a small negative real part, about −0.05, and the cycles shrink slowly, by a factor of about 0.76 per period. With K = 60, the prey crowd more and the spiral is tighter, about 0.35 per period. With K = 30 the factor is 0.035, so the oscillations are essentially gone after two cycles. In each case the prey's swing in the last 10 time units is a small fraction of the first, and in no case do the cycles persist as Lotka–Volterra's do.

## 4. The paradox of enrichment

Real predators cannot eat without limit: each one needs time to catch and digest its prey, so its eating rate levels off when prey are plentiful. Replacing the encounter term bxy by bxy/(1 + hx), the **Holling type II** response, gives the Rosenzweig–MacArthur model. In scaled form, x′ = x(1 − x/K) − xy/(1 + x) and y′ = y(βx/(1 + x) − δ). The coexistence equilibrium has x* = δ/(β − δ), independent of K, and it is stable only while K is below a threshold, K_c = 1 + 2x*. Above it, a Hopf bifurcation, as in [equilibria and stability](#/notebook-lab?lesson=math-equilibria-and-stability), creates a limit cycle, robust this time.

Michael Rosenzweig pointed out the paradox in 1971: enriching the environment, raising K by giving the prey more food, does not raise the prey's equilibrium at all, and beyond K_c it turns a steady state into ever wilder cycles. During those cycles the populations dip to tiny values, where in a real ecosystem chance events can wipe them out. Feeding the prey can drive both species to extinction.

::: math
\[ x' = x\Big(1 - \frac xK\Big) - \frac{xy}{1 + x}, \quad y' = y\Big(\frac{\beta x}{1 + x} - \delta\Big), \qquad x^* = \frac{\delta}{\beta - \delta}, \qquad K_c = 1 + 2x^* \]
In code: with β = 1.5 and δ = 0.5 (so x* = 0.5 and K_c = 2), simulate for K = 1.5, 2.5, 4 and 8, and report the long-run range of each population and the eigenvalues at the equilibrium.
:::

Predict before running: as K rises from 2.5 to 8, does the smallest prey population in the cycle go up or down?

```python type
beta, delta = 1.5, 0.5
x_star = delta / (beta - delta)
print(f"x* = {x_star}, K_c = {1 + 2 * x_star}")
for K in (1.5, 2.5, 4.0, 8.0):
    y_star = (1 + x_star) * (1 - x_star / K)
    rm = lambda t, s, K=K: [s[0] * (1 - s[0] / K) - s[0] * s[1] / (1 + s[0]), s[1] * (beta * s[0] / (1 + s[0]) - delta)]
    h = 1e-6
    Jm = np.column_stack([(np.array(rm(0, [x_star + h, y_star])) - rm(0, [x_star - h, y_star])) / (2 * h),
                          (np.array(rm(0, [x_star, y_star + h])) - rm(0, [x_star, y_star - h])) / (2 * h)])
    s = solve_ivp(rm, (0, 600), [x_star + 0.1, y_star], t_eval=np.linspace(400, 600, 20001), rtol=1e-10, atol=1e-13).y
    print(f"K = {K}: eigenvalues {np.round(np.linalg.eigvals(Jm), 4)}; prey from {s[0].min():.2e} to {s[0].max():.3f}, predators from {s[1].min():.2e} to {s[1].max():.3f}")
```

```output
x* = 0.5, K_c = 2.0
K = 1.5: eigenvalues [-0.0556+0.4681j -0.0556-0.4681j]; prey from 5.00e-01 to 0.500, predators from 1.00e+00 to 1.000
K = 2.5: eigenvalues [0.0333+0.5153j 0.0333-0.5153j]; prey from 7.79e-02 to 1.577, predators from 3.37e-01 to 2.477
K = 4.0: eigenvalues [0.0833+0.5336j 0.0833-0.5336j]; prey from 2.65e-03 to 3.505, predators from 5.06e-02 to 4.701
K = 8.0: eigenvalues [0.125+0.5449j 0.125-0.5449j]; prey from 1.80e-07 to 7.918, predators from 4.00e-04 to 10.261
```

At K = 1.5, below the threshold, the eigenvalues have negative real parts and the populations settle at the equilibrium: the prey's range collapses to the single value 0.5. At K = 2.5, just past K_c = 2, a limit cycle appears, with prey between 0.08 and 1.6. At K = 4 the prey dip to 0.003, and at K = 8 the cycle is enormous: the prey's minimum falls to about 2 × 10⁻⁷ and the predators' to 4 × 10⁻⁴, while their peaks rise to 7.9 and 10.3. More food for the prey has made the system far more dangerous for both species, the paradox of enrichment.

::: challenge The enrichment threshold [medium]
Write `enrichment_threshold(beta, delta)` returning K_c for the Rosenzweig–MacArthur model above, the value of K at which the coexistence equilibrium loses stability (assume β > δ).
```python starter
def enrichment_threshold(beta, delta):
    return delta / (beta - delta)
```
```python solution
def enrichment_threshold(beta, delta):
    return 1 + 2 * delta / (beta - delta)
```
```python test
assert abs(enrichment_threshold(1.5, 0.5) - 2) < 1e-12, "The demo's case: K_c = 2."
def _trace(K, beta, delta):
    xs = delta / (beta - delta); ys = (1 + xs) * (1 - xs / K)
    return (1 - 2 * xs / K - ys / (1 + xs) ** 2)
for _bt, _dl in ((1.5, 0.5), (3.0, 1.0), (2.0, 0.3)):
    _Kc = enrichment_threshold(_bt, _dl)
    assert abs(_trace(_Kc, _bt, _dl)) < 1e-12 and _trace(_Kc * 0.9, _bt, _dl) < 0 < _trace(_Kc * 1.1, _bt, _dl), f"The trace changes sign at K_c for beta = {_bt}, delta = {_dl}."
"SUCCESS: You found where enrichment destabilises the system."
```
Hint: The prey equilibrium is x* = δ/(β − δ); stability is lost when the hump of the prey nullcline passes it, at K = 1 + 2x*.
:::

## 5. Fitting the model to data

Ecologists do not know a, b, c and d in advance; they estimate them from population counts. The method is **least squares** with a differential equation inside: guess the parameters, solve the equations, compare the solution with the data, and adjust the parameters to reduce the mismatch. SciPy's `least_squares` does the adjusting; our job is to write a function returning the differences, the **residuals**, between model and data.

Two practical points matter. Populations vary over orders of magnitude, so comparing logarithms of the counts treats a 10% error at low numbers the same as at high numbers. And the fit needs a reasonable starting guess, because a poor one can lead to a different, wrong local best fit. The demo makes synthetic data from known parameters, adds 10% noise, and checks how well the fit recovers the truth.

::: math
\[ \min_{a,b,c,d}\ \sum_i \big(\ln x_i - \ln \hat x(t_i)\big)^2 + \big(\ln y_i - \ln \hat y(t_i)\big)^2, \qquad (\hat x, \hat y) \text{ the model solution} \]
In code: simulate counts at 31 yearly times from the true parameters, multiply by random 10% noise, then fit all four parameters and the two starting values with `least_squares`, once from a rough guess about 30% away from the truth, and once from a guess 20% away that takes the first observed counts as the starting values.
:::

Predict before running: if a fit goes wrong, how could you tell from its output alone, without knowing the true parameters?

```python type
true = np.array([1.0, 0.1, 1.5, 0.075])
t_obs = np.arange(0, 31, 1.0)
clean = solve_ivp(lv, (0, 30), [10.0, 5.0], t_eval=t_obs, rtol=1e-10, atol=1e-12).y
rng = np.random.default_rng(11)
data = clean * np.exp(0.1 * rng.standard_normal(clean.shape))
def residuals(p):
    aa, bb, cc, dd, x0, y0 = p
    model = solve_ivp(lambda t, s: [aa * s[0] - bb * s[0] * s[1], -cc * s[1] + dd * s[0] * s[1]], (0, 30), [x0, y0], t_eval=t_obs, rtol=1e-8, atol=1e-10).y
    if model.shape[1] != len(t_obs):
        return np.full(2 * len(t_obs), 10.0)
    return (np.log(np.maximum(model, 1e-9)) - np.log(data)).ravel()
guesses = {"rough guess": [1.3, 0.07, 1.05, 0.1, 13.0, 3.5],
           "first counts as starting values": [1.2, 0.12, 1.2, 0.09, data[0, 0], data[1, 0]]}
for label, guess in guesses.items():
    fit = least_squares(residuals, guess, bounds=([0.01] * 4 + [0.1, 0.1], [10] * 4 + [100, 100]))
    errs = ", ".join(f"{n} {100 * (e / tr - 1):+.1f}%" for n, e, tr in zip("abcd", fit.x[:4], true))
    print(f"{label}: parameter errors {errs}; starting values ({fit.x[4]:.2f}, {fit.x[5]:.2f}); RMS log-residual {math.sqrt(np.mean(fit.fun ** 2)):.3f}")
```

```output
rough guess: parameter errors a -27.1%, b -5.4%, c -32.6%, d -22.5%; starting values (17.93, 6.04); RMS log-residual 0.633
first counts as starting values: parameter errors a +1.3%, b +0.4%, c -1.1%, d -0.6%; starting values (9.91, 4.89); RMS log-residual 0.085
```

From the rough guess, the fit gets stuck: the parameters are wrong by up to a third and the starting populations by 80%, and the root-mean-square log-residual is 0.63, six times the noise that was added. The optimiser has found a **local minimum**, a set of parameters that cannot be improved by small changes, though a much better fit exists elsewhere. From the second guess, which starts the model at the first observed counts, it finds that better fit: every parameter within about 1.5% of the truth and a residual of 0.085, close to the 0.1 noise, which is what a correct model should leave behind. That comparison is the warning sign the prediction asked for: a residual far above the known measurement error means the fit, or the model, is wrong. In practice, fits of differential equations are run from several starting guesses and the best kept.

## Reference: predator–prey systems

- Lotka–Volterra x′ = ax − bxy, y′ = −cy + dxy: equilibrium (c/d, a/b), a centre; conserved V = dx − c ln x + by − a ln y gives closed cycles whose period grows with size, ≈ 2π/√(ac) when small.
- Averages over a cycle equal the equilibrium; harvesting both at rate E gives ((c + E)/d, (a − E)/b): Volterra's principle.
- Logistic prey growth turns the centre into a stable spiral: the LV cycles are structurally unstable.
- Holling type II (Rosenzweig–MacArthur): x* = δ/(β − δ); stable for K < 1 + 2x*, limit cycle above (paradox of enrichment).
- Fit ODE parameters by least squares on log counts; the residual should match the measurement noise.

As a transfer task, add a second predator that eats the same prey, z′ = −c₂z + d₂xz, to the Lotka–Volterra model with logistic prey. Show that the two predators generally cannot coexist at equilibrium (the **competitive exclusion principle**) by finding which one survives in simulations, and explain the result using each predator's break-even prey level cᵢ/dᵢ. The next lesson applies the same ideas to the spread of disease: epidemic models.
