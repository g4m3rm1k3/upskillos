# Chemical reaction kinetics

How long does a drug stay effective on the shelf? How fast must a reactor run to make a product before a side reaction ruins it? Why does milk sour faster on a hot day, and how do enzymes speed up the chemistry of life by factors of a million? These are questions of **kinetics**: not whether a reaction happens, which thermodynamics decides, but how fast. Kinetics is written in differential equations, because a reaction rate is a derivative, the rate of change of a concentration, and the **law of mass action** says how that rate depends on the concentrations present.

The same reasoning drove [epidemic models](#/notebook-lab?lesson=math-epidemic-models), where infections happen at a rate proportional to encounters, SI. Molecules react on encounter too. This lesson identifies a reaction's order from data, follows an intermediate that rises and falls in a chain of reactions, meets the **stiff** equations that chemistry produces and the solvers built for them, measures how temperature changes rates through the Arrhenius law, and derives the Michaelis–Menten law for enzymes, then fits it to data in a way that avoids a classic trap.

Prerequisites: [epidemic models](#/notebook-lab?lesson=math-epidemic-models), [Runge–Kutta and solve_ivp](#/notebook-lab?lesson=math-runge-kutta) and [separable equations](#/notebook-lab?lesson=math-separable-equations). Run the demos in order: the first one imports the libraries the rest use.

## 1. Rate laws and reaction order

Mass action says that a reaction's rate is proportional to the product of the reactants' concentrations, each raised to the number of molecules involved. A **first-order** reaction, such as radioactive decay or the breakdown of many drugs, has rate k[A], so [A]′ = −k[A] and [A] decays exponentially, with a constant half-life ln 2/k however much is present. A **second-order** reaction, such as two molecules of A combining, has rate k[A]², so [A]′ = −k[A]², whose solution is 1/[A] = 1/[A]₀ + kt, and its half-life, 1/(k[A]₀), grows as the concentration falls.

The two laws make a simple test for a reaction's order from measured concentrations. Plot ln[A] against time: a first-order reaction gives a straight line. Plot 1/[A] against time: a second-order reaction does. Whichever is straighter reveals the order, and its slope gives k. This "straightening" is the same idea used for [separable equations](#/notebook-lab?lesson=math-separable-equations), now used to identify the equation from data.

::: math
\[ \text{first order: } [A]' = -k[A] \Rightarrow \ln[A] = \ln[A]_0 - kt; \qquad \text{second order: } [A]' = -k[A]^2 \Rightarrow \frac1{[A]} = \frac1{[A]_0} + kt \]
In code: generate noisy measurements from a first-order and a second-order reaction with the same initial rate, fit straight lines to ln[A] and to 1/[A] for each, and compare how well each line fits.
:::

Predict before running: the two reactions start at the same rate. After 30 minutes, which has more reactant left?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import curve_fit

rng = np.random.default_rng(5)
A0, k1 = 1.0, 0.05
k2 = k1 / A0
t = np.arange(0, 61, 5.0)
first = A0 * np.exp(-k1 * t)
second = 1 / (1 / A0 + k2 * t)
print(f"after 30 min: first order {A0 * math.exp(-k1 * 30):.3f}, second order {1 / (1 / A0 + k2 * 30):.3f}")
def line_quality(x, y):
    slope, icpt = np.polyfit(x, y, 1)
    resid = y - (slope * x + icpt)
    return slope, 1 - np.sum(resid ** 2) / np.sum((y - y.mean()) ** 2)
for name, clean in (("first-order data", first), ("second-order data", second)):
    data = clean * (1 + 0.01 * rng.standard_normal(len(t)))
    s_ln, r2_ln = line_quality(t, np.log(data))
    s_inv, r2_inv = line_quality(t, 1 / data)
    print(f"{name}: ln[A] line R^2 = {r2_ln:.5f} (slope {s_ln:+.4f}); 1/[A] line R^2 = {r2_inv:.5f} (slope {s_inv:+.4f})")
```

```output
after 30 min: first order 0.223, second order 0.400
first-order data: ln[A] line R^2 = 0.99991 (slope -0.0500); 1/[A] line R^2 = 0.85768 (slope +0.2897)
second-order data: ln[A] line R^2 = 0.95911 (slope -0.0220); 1/[A] line R^2 = 0.99966 (slope +0.0497)
```

Both reactions start at a rate of 0.05 per minute, but after 30 minutes the first-order one has 0.223 left and the second-order one 0.400: second-order reactions slow down more as reactant is used up, because the rate depends on the concentration squared. For the first-order data, the ln[A] line fits almost perfectly (R² very close to 1) with slope −0.050, the rate constant, while the 1/[A] line is noticeably worse. For the second-order data it is the other way round, and the 1/[A] slope gives k = 0.050. The wrong straightening still gives R² values of 0.86 and 0.96, high enough to look convincing on their own, so it is the comparison, not a single R², that decides the order.

::: challenge Which order? [medium]
Write `reaction_order(t, conc)` returning `1` or `2`: fit straight lines to ln(conc) and to 1/conc against t, and return the order whose line has the higher R² (1 minus the residual sum of squares over the total sum of squares).
```python starter
def reaction_order(t, conc):
    return 1
```
```python solution
def reaction_order(t, conc):
    t, conc = np.asarray(t, float), np.asarray(conc, float)
    def r2(y):
        p = np.polyfit(t, y, 1)
        res = y - np.polyval(p, t)
        return 1 - np.sum(res ** 2) / np.sum((y - y.mean()) ** 2)
    return 1 if r2(np.log(conc)) >= r2(1 / conc) else 2
```
```python test
_t = np.linspace(0, 100, 21)
assert reaction_order(_t, 2.0 * np.exp(-0.03 * _t)) == 1, "Exponential decay is first order."
assert reaction_order(_t, 1 / (0.5 + 0.02 * _t)) == 2, "1/[A] linear in t is second order."
assert reaction_order(t, second * (1 + 0.01 * np.sin(7 * t))) == 2, "Still works with a little noise."
"SUCCESS: You identified a reaction's order from data."
```
Hint: For each transformed series, fit a line with `np.polyfit`, compute the residuals, and turn them into R² = 1 − SS_res/SS_tot.
:::

## 2. An intermediate that rises and falls

Many reactions happen in steps. In A → B → C, with rate constants k₁ and k₂, the intermediate B is made from A and used up to make C: [A]′ = −k₁[A], [B]′ = k₁[A] − k₂[B], [C]′ = k₂[B]. The equation for B is linear first-order, solved by an integrating factor as in [linear first-order equations](#/notebook-lab?lesson=math-linear-first-order): [B] = [A]₀k₁(e^{−k₁t} − e^{−k₂t})/(k₂ − k₁). It rises, peaks at t_max = ln(k₁/k₂)/(k₁ − k₂), and falls.

When B is the product you want, as in many syntheses and in drug metabolism where B may be the active form, the moment to stop is t_max. The two rate constants also show the idea of a **rate-limiting step**: if k₂ is much larger than k₁, B is used up as fast as it forms, stays small, and C appears at the rate of the slow first step. This is the **steady-state approximation**, [B]′ ≈ 0, used throughout chemistry to simplify mechanisms with fast intermediates, including the enzyme kinetics of section 5.

::: math
\[ [B](t) = \frac{[A]_0 k_1}{k_2 - k_1}\big(e^{-k_1t} - e^{-k_2t}\big), \qquad t_{\max} = \frac{\ln(k_1/k_2)}{k_1 - k_2}, \qquad k_2 \gg k_1:\ [B] \approx \frac{k_1}{k_2}[A] \]
In code: for k₁ = 0.1 and k₂ = 0.05, 0.3 and 3 per minute, compare the formula for B with `solve_ivp`, find its peak time and height, and test the steady-state approximation.
:::

Predict before running: with k₂ = 3 (thirty times faster than k₁), what is the largest concentration B ever reaches?

```python type
k1 = 0.1
for k2 in (0.05, 0.3, 3.0):
    rhs = lambda t, s, k2=k2: [-k1 * s[0], k1 * s[0] - k2 * s[1], k2 * s[1]]
    ts = np.linspace(0, 80, 8001)
    A, B, C = solve_ivp(rhs, (0, 80), [1.0, 0.0, 0.0], t_eval=ts, rtol=1e-11, atol=1e-13).y
    formula = k1 / (k2 - k1) * (np.exp(-k1 * ts) - np.exp(-k2 * ts))
    tmax = math.log(k1 / k2) / (k1 - k2)
    ss_err = np.abs(B[ts > 5] - k1 / k2 * A[ts > 5]).max()
    print(f"k2 = {k2}: formula vs solve_ivp {np.abs(formula - B).max():.1e}; B peaks at t = {ts[np.argmax(B)]:.2f} (formula {tmax:.2f}) with height {B.max():.4f}; steady-state error after t = 5: {ss_err:.4f}")
    plt.plot(ts, B, label=f"k2 = {k2}")
plt.legend(); plt.xlabel("minutes"); plt.ylabel("[B]"); plt.show()
```

```output
k2 = 0.05: formula vs solve_ivp 7.5e-13; B peaks at t = 13.86 (formula 13.86) with height 0.5000; steady-state error after t = 5: 0.8669
k2 = 0.3: formula vs solve_ivp 5.3e-13; B peaks at t = 5.49 (formula 5.49) with height 0.1925; steady-state error after t = 5: 0.0370
k2 = 3.0: formula vs solve_ivp 1.3e-13; B peaks at t = 1.17 (formula 1.17) with height 0.0296; steady-state error after t = 5: 0.0007
```

The formula agrees with the numerical solution to about 10⁻¹² in every case. When the second step is slower than the first (k₂ = 0.05), B accumulates to 0.5 and peaks late, at 13.9 minutes. With k₂ = 0.3 it peaks at 5.5 minutes, reaching only about 0.19. With k₂ = 3, B peaks within about 1.2 minutes at only about 0.03, and after the first few minutes it tracks the steady-state value (k₁/k₂)[A] to within about 7 × 10⁻⁴, against errors of 0.04 and 0.87 for the slower second steps: a fast intermediate is always nearly in balance, so the slow first step sets the overall rate.

::: challenge When to stop the reaction [easy]
Write `peak_time(k1, k2)` returning the time at which the intermediate B in A → B → C reaches its maximum. Handle the case k1 == k2, where the peak is at 1/k1.
```python starter
def peak_time(k1, k2):
    return 1 / k1
```
```python solution
def peak_time(k1, k2):
    if k1 == k2:
        return 1 / k1
    return math.log(k1 / k2) / (k1 - k2)
```
```python test
assert abs(peak_time(0.1, 0.3) - math.log(1 / 3) / (0.1 - 0.3)) < 1e-12, "The demo's middle case."
assert abs(peak_time(0.1, 0.05) - peak_time(0.05, 0.1)) < 1e-12, "Swapping the rates gives the same peak time."
assert abs(peak_time(0.2, 0.2) - 5.0) < 1e-12 and abs(peak_time(0.2, 0.2000001) - 5.0) < 1e-5, "Equal rates: 1/k, the limit of the general formula."
"SUCCESS: You found the best time to stop."
```
Hint: Differentiate the formula for [B] and set it to zero: k₁e^{−k₁t} = k₂e^{−k₂t}. Take logarithms.
:::

## 3. Stiff chemistry

Chemical mechanisms often mix very fast and very slow steps, with rate constants differing by factors of millions. Such systems are **stiff**: the fast steps force an explicit solver to take tiny steps for stability, even long after the fast processes have finished and the solution changes slowly. [Euler's method](#/notebook-lab?lesson=math-eulers-method) met stiffness with a single equation; real chemistry produces it on a grand scale.

The classic test is Robertson's problem, a three-species model of an autocatalytic reaction with rate constants 0.04, 3 × 10⁷ and 10⁴. Implicit methods such as BDF and Radau, which solve an equation at every step but remain stable with large steps, handle it easily. Choosing the solver is part of modelling: `solve_ivp`'s default RK45 can take hundreds of thousands of steps where an implicit method takes a few hundred.

::: math
\[ y_1' = -0.04y_1 + 10^4 y_2 y_3, \quad y_2' = 0.04y_1 - 10^4y_2y_3 - 3\times10^7 y_2^2, \quad y_3' = 3\times10^7y_2^2, \qquad y(0) = (1, 0, 0) \]
In code: integrate Robertson's problem to t = 40 with RK45, BDF, Radau and LSODA, and compare the number of steps, function evaluations and the final values; then integrate to t = 10⁵ with BDF only.
:::

Predict before running: how many times more steps does RK45 need than BDF to reach t = 40?

```python type
def robertson(t, y):
    return [-0.04 * y[0] + 1e4 * y[1] * y[2], 0.04 * y[0] - 1e4 * y[1] * y[2] - 3e7 * y[1] ** 2, 3e7 * y[1] ** 2]
for method in ("RK45", "BDF", "Radau", "LSODA"):
    sol = solve_ivp(robertson, (0, 40), [1.0, 0.0, 0.0], method=method, rtol=1e-6, atol=1e-10)
    print(f"{method:5s}: {len(sol.t) - 1:6d} steps, {sol.nfev:7d} evaluations; y(40) = ({sol.y[0][-1]:.5f}, {sol.y[1][-1]:.3e}, {sol.y[2][-1]:.5f})")
long = solve_ivp(robertson, (0, 1e5), [1.0, 0.0, 0.0], method="BDF", rtol=1e-6, atol=1e-10)
print(f"BDF to t = 1e5: {len(long.t) - 1} steps; y = ({long.y[0][-1]:.5f}, {long.y[1][-1]:.3e}, {long.y[2][-1]:.5f})")
```

```output
RK45 :  34537 steps,  242066 evaluations; y(40) = (0.71583, 9.185e-06, 0.28416)
BDF  :    144 steps,     366 evaluations; y(40) = (0.71583, 9.186e-06, 0.28416)
Radau:     78 steps,     647 evaluations; y(40) = (0.71583, 9.186e-06, 0.28416)
LSODA:    200 steps,     414 evaluations; y(40) = (0.71583, 9.186e-06, 0.28416)
BDF to t = 1e5: 327 steps; y = (0.01787, 7.275e-08, 0.98213)
```

All four methods agree on the answer at t = 40: y₁ ≈ 0.7158, y₂ ≈ 9.2 × 10⁻⁶ and y₃ ≈ 0.2842. But RK45 needs 34,537 steps and 242,066 evaluations for it, while BDF needs 144 steps, Radau 78 and LSODA (which switches automatically between explicit and implicit methods) 200, each with a few hundred evaluations. To reach t = 10⁵, where 98% of y₁ has been converted, BDF takes only 327 steps in all; RK45, whose stable step stays near 10⁻³ however slowly the solution changes, would need tens of millions.

## 4. Temperature and the Arrhenius law

Reactions speed up with temperature because molecules must collide with at least an **activation energy** E_a to react, and the fraction of collisions that energetic grows steeply with temperature. Svante Arrhenius summarised this in 1889 as k = A e^{−E_a/(RT)}, where T is the absolute temperature, R = 8.314 J/(mol·K) the gas constant and A a constant. Taking logarithms, ln k = ln A − (E_a/R)(1/T), so plotting ln k against 1/T gives a straight line whose slope is −E_a/R.

A common rule of thumb says reaction rates double for every 10 °C rise near room temperature. That corresponds to one particular activation energy, about 53 kJ/mol between 25 °C and 35 °C. The same law sets shelf lives: accelerated stability tests store medicines hot for weeks, measure the degradation rate at several temperatures, and use the Arrhenius line to predict how long they last at room temperature.

::: math
\[ k = A e^{-E_a/(RT)}, \qquad \ln k = \ln A - \frac{E_a}R\cdot\frac1T, \qquad E_a = \frac{R\ln(k_2/k_1)}{1/T_1 - 1/T_2} \]
In code: find the activation energy that doubles the rate between 25 °C and 35 °C; then, from degradation rates of a drug measured at 40, 50, 60 and 70 °C, fit the Arrhenius line, and predict the rate and the time to lose 10% at 25 °C.
:::

Predict before running: if a drug loses 10% in 2 weeks at 70 °C with E_a = 90 kJ/mol, roughly how long does it last at 25 °C?

```python type
R = 8.314
T1, T2 = 298.15, 308.15
print(f"activation energy for doubling between 25 and 35 C: {R * math.log(2) / (1 / T1 - 1 / T2) / 1000:.1f} kJ/mol")
Ea_true, A_true = 90e3, 3.8e11
temps_C = np.array([40.0, 50.0, 60.0, 70.0])
k_meas = A_true * np.exp(-Ea_true / (R * (temps_C + 273.15))) * (1 + 0.03 * rng.standard_normal(4))
slope, icpt = np.polyfit(1 / (temps_C + 273.15), np.log(k_meas), 1)
Ea_fit = -slope * R
k25 = math.exp(icpt + slope / 298.15)
print(f"fitted activation energy {Ea_fit / 1000:.1f} kJ/mol (true 90.0)")
for TC, kk in zip(temps_C, k_meas):
    print(f"  {TC:.0f} C: k = {kk:.3e} per day, time to lose 10% {-math.log(0.9) / kk:7.1f} days")
print(f"predicted at 25 C: k = {k25:.3e} per day, time to lose 10% {-math.log(0.9) / k25 / 365.25:.1f} years")
```

```output
activation energy for doubling between 25 and 35 C: 52.9 kJ/mol
fitted activation energy 91.0 kJ/mol (true 90.0)
  40 C: k = 3.507e-04 per day, time to lose 10%   300.4 days
  50 C: k = 1.067e-03 per day, time to lose 10%    98.8 days
  60 C: k = 2.852e-03 per day, time to lose 10%    36.9 days
  70 C: k = 7.536e-03 per day, time to lose 10%    14.0 days
predicted at 25 C: k = 6.098e-05 per day, time to lose 10% 4.7 years
```

A rate that doubles between 25 °C and 35 °C has an activation energy of about 52.9 kJ/mol. For the drug, the Arrhenius fit recovers an activation energy of 91.0 kJ/mol, within about 1% of the true 90, from four noisy rates. At 70 °C the drug loses 10% in 14 days, at 40 °C in about 300 days, and the fitted line predicts that at 25 °C it takes about 4.7 years: a shelf life measured in weeks of testing. The logarithmic straight line is what makes the extrapolation possible, but it also amplifies small errors in the slope, so real stability studies report a confidence interval.

::: challenge Activation energy from two rates [easy]
Write `activation_energy(k1, T1, k2, T2)` returning E_a in J/mol from rate constants k1 and k2 measured at absolute temperatures T1 and T2 (kelvin), using R = 8.314.
```python starter
def activation_energy(k1, T1, k2, T2):
    return 8.314 * (k2 / k1) * (T2 - T1)
```
```python solution
def activation_energy(k1, T1, k2, T2):
    return 8.314 * math.log(k2 / k1) / (1 / T1 - 1 / T2)
```
```python test
assert abs(activation_energy(1, 298.15, 2, 308.15) - 52_900) < 100, "Doubling over 25 to 35 C: about 53 kJ/mol."
_k = lambda T: 5e12 * math.exp(-75_000 / (8.314 * T))
assert abs(activation_energy(_k(300), 300, _k(350), 350) - 75_000) < 1e-6, "Recovers the activation energy exactly from the Arrhenius law."
"SUCCESS: You computed an activation energy."
```
Hint: Divide the two Arrhenius expressions: ln(k₂/k₁) = (E_a/R)(1/T₁ − 1/T₂). Solve for E_a.
:::

## 5. Enzymes and Michaelis–Menten

Enzymes are biological catalysts. An enzyme E binds a substrate S to form a complex C, which either falls apart or converts the substrate to product P and releases the enzyme: E + S ⇌ C → E + P. With mass action, this gives four differential equations. Because enzymes are scarce and the complex forms and breaks quickly, C stays nearly in balance, the steady-state approximation of section 2. Setting C′ ≈ 0 leads to the **Michaelis–Menten** rate law: the product forms at v = V_max[S]/(K_m + [S]), where V_max = k_cat[E]₀ is the top speed, reached when every enzyme is busy, and K_m = (k₋₁ + k_cat)/k₁ is the substrate concentration giving half that speed.

To measure V_max and K_m, biochemists measure the initial rate at several substrate concentrations. For decades they fitted a straight line to 1/v against 1/[S], the **Lineweaver–Burk plot**, because a straight line was easy to fit by hand. But taking reciprocals magnifies the errors in the smallest rates, at low [S], and distorts the fit. Fitting the curve directly with nonlinear least squares avoids this and is now standard.

::: math
\[ E + S \underset{k_{-1}}{\overset{k_1}{\rightleftharpoons}} C \xrightarrow{k_{\text{cat}}} E + P, \qquad v = \frac{V_{\max}[S]}{K_m + [S]}, \quad V_{\max} = k_{\text{cat}}[E]_0, \quad K_m = \frac{k_{-1} + k_{\text{cat}}}{k_1} \]
In code: simulate the full mechanism and compare the product curve with the Michaelis–Menten approximation; then generate noisy initial rates at eight substrate levels and estimate V_max and K_m both with Lineweaver–Burk and with `curve_fit`, repeating 300 times to compare their accuracy.
:::

Predict before running: which method gives the more reliable K_m, the straight-line plot or the direct curve fit?

```python type
k_on, k_off, k_cat, E0, S0 = 10.0, 5.0, 1.0, 0.01, 2.0
Km, Vmax = (k_off + k_cat) / k_on, k_cat * E0
full = lambda t, y: [-k_on * y[0] * (E0 - y[1]) + k_off * y[1], k_on * y[0] * (E0 - y[1]) - (k_off + k_cat) * y[1], k_cat * y[1]]
mm = lambda t, y: [-Vmax * y[0] / (Km + y[0])]
ts = np.linspace(0, 400, 401)
P_full = solve_ivp(full, (0, 400), [S0, 0.0, 0.0], t_eval=ts, method="LSODA", rtol=1e-10, atol=1e-13).y[2]
P_mm = S0 - solve_ivp(mm, (0, 400), [S0], t_eval=ts, rtol=1e-10, atol=1e-13).y[0]
print(f"K_m = {Km}, V_max = {Vmax}; product at t = 100, 200, 400: full {np.round(P_full[[100, 200, 400]], 4)}, Michaelis-Menten {np.round(P_mm[[100, 200, 400]], 4)}")
S_levels = np.array([0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.4])
v_true = Vmax * S_levels / (Km + S_levels)
mmfun = lambda s, V, K: V * s / (K + s)
lb, nl = [], []
for _ in range(300):
    v_obs = v_true + 0.0002 * rng.standard_normal(len(S_levels))
    slope, icpt = np.polyfit(1 / S_levels, 1 / v_obs, 1)
    lb.append((1 / icpt, slope / icpt))
    p, _ = curve_fit(mmfun, S_levels, v_obs, p0=(0.01, 0.5))
    nl.append(p)
for name, est in (("Lineweaver-Burk", np.array(lb)), ("curve_fit", np.array(nl))):
    K_lo, K_med, K_hi = np.percentile(est[:, 1], [10, 50, 90])
    print(f"{name:15s}: K_m median {K_med:.3f}, middle 80% {K_lo:.3f} to {K_hi:.3f}; V_max median {np.median(est[:, 0]):.5f}")
```

```output
K_m = 0.6, V_max = 0.01; product at t = 100, 200, 400: full [0.7272 1.3352 1.9341], Michaelis-Menten [0.7283 1.3373 1.9359]
Lineweaver-Burk: K_m median 0.530, middle 80% 0.294 to 1.452; V_max median 0.00917
curve_fit      : K_m median 0.600, middle 80% 0.550 to 0.652; V_max median 0.01001
```

The Michaelis–Menten law reproduces the full four-equation mechanism closely: the product amounts at t = 100, 200 and 400 agree to within about 0.002, because the enzyme concentration is small compared with the substrate. In the fitting experiment, the direct curve fit centres on the true K_m = 0.600, with the middle 80% of estimates between 0.55 and 0.65. The Lineweaver–Burk estimates are biased low, with a median of 0.53, and spread from 0.29 to 1.45, more than ten times as wide: the reciprocal of a small, noisy rate at [S] = 0.05 is very noisy, and the straight-line fit gives it as much weight as the precise points. Transforming data to get a straight line is convenient, but it changes the errors, and the fit is only as good as the error model.

## Reference: chemical reaction kinetics

- First order: [A] = [A]₀e^{−kt}, constant half-life ln 2/k; second order: 1/[A] = 1/[A]₀ + kt. Straighten ln[A] or 1/[A] to find the order.
- A → B → C: [B] = [A]₀k₁(e^{−k₁t} − e^{−k₂t})/(k₂ − k₁), peak at ln(k₁/k₂)/(k₁ − k₂); a fast intermediate is in steady state, [B] ≈ (k₁/k₂)[A].
- Stiff mechanisms (rates differing by millions) need implicit solvers: BDF, Radau, LSODA.
- Arrhenius: k = Ae^{−E_a/RT}; ln k linear in 1/T; doubling per 10 °C near 25 °C means E_a ≈ 53 kJ/mol.
- Michaelis–Menten: v = V_max[S]/(K_m + [S]) from the steady state of the complex; fit the curve directly rather than by Lineweaver–Burk.

As a transfer task, a drug is metabolised in the liver by an enzyme with K_m = 4 mg/L and V_max = 10 mg/L per hour, starting from 50 mg/L in the blood. Simulate the concentration, and compare with a first-order model with rate V_max/K_m. Explain why the drug is cleared at a nearly constant rate at first (zero order) and exponentially later, and how long each model predicts to reach 1 mg/L. The next lesson turns from molecules to the motion of planets: orbits.
