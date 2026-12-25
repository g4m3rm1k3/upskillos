# Linear first-order equations

Switch on a circuit with a resistor and a capacitor, and the voltage climbs towards the supply in a characteristic curve. Feed it a sine wave instead, and high frequencies come out weakened and delayed: the circuit is a filter. Put a patient on a constant intravenous drip, and the drug concentration rises towards a plateau; a well-chosen first dose reaches the plateau at once. All three are described by **linear first-order equations**, y′ + p(t)y = q(t), where y and y′ appear only to the first power. Every such equation can be solved with one trick, the **integrating factor**, and the solutions share a structure, transient plus steady state, that explains how systems respond to inputs.

[Separable equations](#/notebook-lab?lesson=math-separable-equations) handled equations that split into a t part and a y part. A linear equation with an input q(t) usually does not split, but it is solved just as completely. This lesson derives the integrating factor, applies it to a tank whose volume changes, analyses an RC circuit's response to steps and sine waves, explains why the long-run response forgets the starting value, and designs a drug dosing schedule.

Prerequisites: [separable equations](#/notebook-lab?lesson=math-separable-equations), [integration by parts](#/notebook-lab?lesson=math-integration-by-parts) and [the product and quotient rules](#/notebook-lab?lesson=math-product-and-quotient-rules). Run the demos in order: the first one imports the libraries the rest use.

## 1. The integrating factor

The left side of y′ + p(t)y = q(t) almost looks like the derivative of a product. Multiply the whole equation by μ(t) = e^{∫p dt}. Since μ′ = pμ, the left side becomes μy′ + μ′y = (μy)′ by the product rule. The equation is now (μy)′ = μq, which integrates directly: μy = ∫μq dt + C, so y = (∫μq dt + C)/μ. The factor μ is called an **integrating factor** because it turns the left side into something that can be integrated.

For y′ + 2y = e^{−t}, μ = e^{2t}, and (e^{2t}y)′ = eᵗ, so e^{2t}y = eᵗ + C and y = e^{−t} + Ce^{−2t}. The solution has two parts: e^{−t}, driven by the input, and Ce^{−2t}, which depends on the starting value and dies away. Checking by substituting back is always worthwhile, and SymPy can do both the solving and the checking.

::: math
\[ y' + p(t)\,y = q(t), \qquad \mu(t) = e^{\int p\,dt}, \qquad (\mu y)' = \mu q \;\Rightarrow\; y = \frac{1}{\mu}\Big(\int \mu q\,dt + C\Big) \]
In code: solve y′ + 2y = e^{−t} with y(0) = 3 step by step (integrating factor, integrate, divide), compare with `sp.dsolve`, check the solution by substitution, and compare with `solve_ivp` at t = 2.
:::

Predict before running: for large t, which part of the solution y = e^{−t} + Ce^{−2t} matters more?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

t, C = sp.symbols("t C")
p, q = 2, sp.exp(-t)
mu = sp.exp(sp.integrate(p, t))
general = (sp.integrate(mu * q, t) + C) / mu
C_val = sp.solve(general.subs(t, 0) - 3, C)[0]
y_sol = sp.simplify(general.subs(C, C_val))
print("integrating factor:", mu, "; general solution:", sp.simplify(general), "; with y(0) = 3:", y_sol)
yf = sp.Function("y")
print("dsolve:", sp.dsolve(sp.Eq(yf(t).diff(t) + 2 * yf(t), sp.exp(-t)), yf(t), ics={yf(0): 3}).rhs)
print("check y' + 2y - e^-t =", sp.simplify(sp.diff(y_sol, t) + 2 * y_sol - sp.exp(-t)))
num = solve_ivp(lambda tt, y: [-2 * y[0] + math.exp(-tt)], (0, 2), [3.0], rtol=1e-11, atol=1e-12).y[0][-1]
print(f"y(2): formula {float(y_sol.subs(t, 2)):.10f}, solve_ivp {num:.10f}")
```

```output
integrating factor: exp(2*t) ; general solution: (C + exp(t))*exp(-2*t) ; with y(0) = 3: (exp(t) + 2)*exp(-2*t)
dsolve: (1 + 2*exp(-t))*exp(-t)
check y' + 2y - e^-t = 0
y(2): formula 0.1719665610, solve_ivp 0.1719665610
```

The integrating factor is e^{2t}, the general solution e^{−t} + Ce^{−2t}, and y(0) = 3 gives C = 2. SymPy's `dsolve` agrees, substitution confirms the equation holds exactly, and the numerical solution matches to ten digits. For large t the e^{−t} part dominates, since e^{−2t} dies twice as fast: the input, not the starting value, decides the long-run behaviour.

## 2. A mixing tank with changing volume

A tank holds 100 L of pure water. Brine containing 0.2 kg of salt per litre flows in at 3 L/min, and the well-mixed solution flows out at only 2 L/min, so the volume grows: V(t) = 100 + t. The salt S(t) changes at rate (salt in) − (salt out) = 0.6 − 2S/V. That is linear, S′ + (2/(100 + t))S = 0.6, with a coefficient p(t) that depends on time, so the equation is not separable, but the integrating factor μ = e^{∫2/(100 + t) dt} = (100 + t)² handles it.

The answer, S(t) = 0.2(100 + t) − 0.2·100³/(100 + t)², gives the concentration S/V, which rises towards the inflow's 0.2 kg/L but never reaches it. Such mixing models describe pollutants in lakes, drugs in the bloodstream and chemicals in reactors. The formula also says when the tank, if it holds 300 L, will overflow and how salty it will be then.

::: math
\[ S' = 0.6 - \frac{2S}{100 + t}, \qquad \mu = (100 + t)^2, \qquad S(t) = 0.2(100 + t) - \frac{0.2\cdot 100^3}{(100 + t)^2}, \qquad c(t) = \frac{S}{100 + t} \]
In code: solve the tank equation with `dsolve`, compare with the formula and with `solve_ivp`, and find the concentration when the 300 L tank overflows at t = 200 min.
:::

Predict before running: when the tank overflows at t = 200 minutes, is its concentration closer to 0 or to the inflow's 0.2 kg/L?

```python type
S = sp.Function("S")
sol_S = sp.dsolve(sp.Eq(S(t).diff(t), sp.Rational(3, 5) - 2 * S(t) / (100 + t)), S(t), ics={S(0): 0}).rhs
print("dsolve:", sp.simplify(sol_S))
formula = lambda tt: 0.2 * (100 + tt) - 0.2 * 100 ** 3 / (100 + tt) ** 2
num = solve_ivp(lambda tt, s: [0.6 - 2 * s[0] / (100 + tt)], (0, 200), [0.0], t_eval=[50, 100, 200], rtol=1e-11, atol=1e-12)
for tt, sn in zip(num.t, num.y[0]):
    print(f"t = {tt:.0f} min: salt {formula(tt):.6f} kg (solve_ivp {sn:.6f}), volume {100 + tt:.0f} L, concentration {formula(tt) / (100 + tt):.4f} kg/L")
```

```output
dsolve: t*(t**2 + 300*t + 30000)/(5*(t**2 + 200*t + 10000))
t = 50 min: salt 21.111111 kg (solve_ivp 21.111111), volume 150 L, concentration 0.1407 kg/L
t = 100 min: salt 35.000000 kg (solve_ivp 35.000000), volume 200 L, concentration 0.1750 kg/L
t = 200 min: salt 57.777778 kg (solve_ivp 57.777778), volume 300 L, concentration 0.1926 kg/L
```

SymPy's solution is the formula above, and the numbers agree with `solve_ivp`. After 50 minutes the concentration is about 0.141 kg/L, after 100 about 0.175, and when the tank overflows at 200 minutes it holds about 57.8 kg of salt in 300 L, a concentration of about 0.193 kg/L, already close to the inflow's 0.2.

## 3. The RC circuit: steps and sine waves

A resistor R and capacitor C in series, driven by a voltage V_in(t), obey RC·v′ + v = V_in(t), where v is the capacitor's voltage. The single number τ = RC, the **time constant**, sets the speed. For a step input V switched on at t = 0, v(t) = V(1 − e^{−t/τ}): after one τ the capacitor reaches 63% of V, after five τ over 99%. This shapes every camera flash charging, every debounced switch and every sensor that smooths its readings.

For a sine input V_in = sin(ωt), the integrating factor gives a transient that dies out plus a steady sine at the same frequency, with smaller amplitude 1/√(1 + (ωτ)²) and a lag of arctan(ωτ). Slow inputs (ωτ ≪ 1) pass almost unchanged; fast ones (ωτ ≫ 1) are weakened in proportion to 1/(ωτ) and delayed by nearly a quarter cycle. The circuit is a **low-pass filter**, the simplest way to remove high-frequency noise from a signal, and the same equation describes a thermometer lagging behind a changing temperature.

::: math
\[ \tau v' + v = V_{\text{in}}(t), \quad \tau = RC; \qquad \text{step: } v = V\big(1 - e^{-t/\tau}\big); \qquad \text{sine: gain } \frac{1}{\sqrt{1 + (\omega\tau)^2}},\ \text{lag } \arctan(\omega\tau) \]
In code: for R = 10 kΩ and C = 10 µF (τ = 0.1 s), print the step response at 1, 3 and 5 time constants, then drive the circuit with sine waves of 0.5, 1.6 and 16 Hz, measure the steady amplitude and lag from the simulation, and compare with the formulas.
:::

Predict before running: at what frequency does the circuit pass the input at about 71% of its amplitude, 1/√2?

```python type
R_, C_ = 10e3, 10e-6
tau = R_ * C_
for k in (1, 3, 5):
    print(f"step response after {k} tau: {1 - math.exp(-k):.4f} of V")
for f_hz in (0.5, 1.6, 16.0):
    w = 2 * math.pi * f_hz
    T_end = 10 * tau + 5 / f_hz
    ts = np.linspace(T_end - 2 / f_hz, T_end, 4001)
    sol = solve_ivp(lambda tt, v: [(math.sin(w * tt) - v[0]) / tau], (0, T_end), [0.0], t_eval=ts, rtol=1e-10, atol=1e-12, max_step=0.2 / f_hz)
    amp = (sol.y[0].max() - sol.y[0].min()) / 2
    zc_in = ts[np.nonzero((np.sin(w * ts[:-1]) < 0) & (np.sin(w * ts[1:]) >= 0))[0][0]]
    zc_out = ts[np.nonzero((sol.y[0][:-1] < 0) & (sol.y[0][1:] >= 0))[0]]
    lag_t = (zc_out[zc_out > zc_in][0] - zc_in)
    print(f"{f_hz:5.1f} Hz: gain simulated {amp:.4f}, formula {1 / math.sqrt(1 + (w * tau) ** 2):.4f}; lag simulated {math.degrees(w * lag_t):.1f} deg, formula {math.degrees(math.atan(w * tau)):.1f} deg")
print(f"cut-off frequency 1/(2 pi tau) = {1 / (2 * math.pi * tau):.3f} Hz")
```

```output
step response after 1 tau: 0.6321 of V
step response after 3 tau: 0.9502 of V
step response after 5 tau: 0.9933 of V
  0.5 Hz: gain simulated 0.9540, formula 0.9540; lag simulated 17.3 deg, formula 17.4 deg
  1.6 Hz: gain simulated 0.7052, formula 0.7052; lag simulated 45.0 deg, formula 45.2 deg
 16.0 Hz: gain simulated 0.0990, formula 0.0990; lag simulated 84.2 deg, formula 84.3 deg
cut-off frequency 1/(2 pi tau) = 1.592 Hz
```

The step response reaches 63%, 95% and 99.3% of V after 1, 3 and 5 time constants. A 0.5 Hz sine passes with 95% of its amplitude and a lag of about 17°; at 1.6 Hz, essentially the **cut-off frequency** 1/(2πτ) ≈ 1.59 Hz, it passes at about 71% with a lag near 45°; at 16 Hz only about 10% gets through, lagging by about 84°. The simulated amplitudes and lags match the formulas.

::: challenge Charging a capacitor [easy]
Write `rc_charge(t, V, R, C)` returning the capacitor voltage at time t after a step of V volts is applied to an uncharged RC circuit.
```python starter
def rc_charge(t, V, R, C):
    return V * t / (R * C)
```
```python solution
def rc_charge(t, V, R, C):
    return V * (1 - math.exp(-t / (R * C)))
```
```python test
assert abs(rc_charge(0.1, 5, 10e3, 10e-6) - 5 * (1 - math.exp(-1))) < 1e-12, "After one time constant: 63% of V."
assert abs(rc_charge(1.0, 5, 10e3, 10e-6) - 5) < 1e-3, "After ten time constants the capacitor is essentially full, not 50 V."
assert rc_charge(0, 12, 1e3, 1e-6) == 0, "Uncharged at t = 0."
"SUCCESS: You solved the RC step response."
```
Hint: The rate of charging falls as the capacitor fills, so the voltage is not linear in time: v = V(1 − e^{−t/(RC)}).
:::

::: challenge A low-pass filter's gain and lag [medium]
Write `lowpass(f_hz, R, C)` returning `(gain, lag_degrees)` for the steady response of an RC circuit to a sine wave of frequency f_hz: gain 1/√(1 + (ωRC)²) and lag arctan(ωRC) in degrees, with ω = 2πf.
```python starter
def lowpass(f_hz, R, C):
    w = 2 * math.pi * f_hz
    return 1 / (1 + w * R * C), math.degrees(w * R * C)
```
```python solution
def lowpass(f_hz, R, C):
    w = 2 * math.pi * f_hz
    x = w * R * C
    return 1 / math.sqrt(1 + x * x), math.degrees(math.atan(x))
```
```python test
_g, _l = lowpass(1 / (2 * math.pi * 0.1), 10e3, 10e-6)
assert abs(_g - 1 / math.sqrt(2)) < 1e-12 and abs(_l - 45) < 1e-9, "At the cut-off frequency: 1/sqrt 2 and 45 degrees."
_g2, _l2 = lowpass(16, 10e3, 10e-6)
assert abs(_g2 - 0.0990) < 1e-3 and abs(_l2 - 84.3) < 0.1, "Well above cut-off: small gain, lag approaching 90 degrees."
_g3, _l3 = lowpass(0.01, 10e3, 10e-6)
assert _g3 > 0.9999 and _l3 < 0.5, "Far below cut-off the signal passes unchanged."
"SUCCESS: You computed a filter's frequency response."
```
Hint: The steady response comes from combining sine and cosine parts of equal frequency: the gain is a hypotenuse, 1/√(1 + x²), and the lag an arctangent, with x = ωRC.
:::

## 4. Transient plus steady state

Every solution of a linear equation is a **particular solution** plus a multiple of the solution of the **homogeneous** equation y′ + py = 0. The reason is linearity: the difference of two solutions satisfies the homogeneous equation. When p > 0, the homogeneous solutions Ce^{−∫p} decay, so every solution approaches the same particular one. The decaying part is the **transient**; what remains is the **steady state**, decided by the input alone.

This is why a system "forgets" how it started. Two RC circuits driven by the same sine wave, one starting charged and one empty, end up producing identical outputs after a few time constants. The same holds for a thermometer, a car's suspension settling after a bump, and any stable linear system. It is also why engineers describe systems by their steady response to sine waves, the frequency response computed above: after the transient, that is all there is.

::: math
\[ y = y_p + C e^{-\int p\,dt}, \qquad y_1 - y_2 = (C_1 - C_2)\,e^{-\int p\,dt} \to 0 \text{ when } p > 0 \]
In code: drive the RC circuit (τ = 0.1 s) with a 1.6 Hz sine from starting voltages of −2, 0 and +3 V, and print the largest difference between the solutions at t = 0, 0.2, 0.5 and 1 s.
:::

Predict before running: after 1 second, ten time constants, how different are the three outputs?

```python type
w = 2 * math.pi * 1.6
ts = np.linspace(0, 1, 1001)
sols = [solve_ivp(lambda tt, v: [(math.sin(w * tt) - v[0]) / tau], (0, 1), [v0], t_eval=ts, rtol=1e-11, atol=1e-12).y[0] for v0 in (-2.0, 0.0, 3.0)]
spread = np.max(sols, axis=0) - np.min(sols, axis=0)
for tt in (0, 0.2, 0.5, 1.0):
    i = round(tt * 1000)
    print(f"t = {tt:.1f} s: spread {spread[i]:.3e} V, predicted 5 e^(-t/tau) = {5 * math.exp(-tt / tau):.3e}")
for v0, s in zip((-2, 0, 3), sols):
    plt.plot(ts, s, label=f"v(0) = {v0} V")
plt.plot(ts, np.sin(w * ts), "k:", label="input"); plt.legend(); plt.xlabel("t (s)"); plt.show()
```

```output
t = 0.0 s: spread 5.000e+00 V, predicted 5 e^(-t/tau) = 5.000e+00
t = 0.2 s: spread 6.767e-01 V, predicted 5 e^(-t/tau) = 6.767e-01
t = 0.5 s: spread 3.369e-02 V, predicted 5 e^(-t/tau) = 3.369e-02
t = 1.0 s: spread 2.270e-04 V, predicted 5 e^(-t/tau) = 2.270e-04
```

The spread of 5 V at the start shrinks exactly like 5e^{−t/τ}: about 0.68 V at 0.2 s, 0.034 V at 0.5 s and 2.3 × 10⁻⁴ V at 1 s. The plot shows three different starts merging into one steady output, smaller than the input and lagging behind it.

## 5. Drug infusion and the loading dose

A drug given by constant intravenous infusion at rate R (mg per hour) and eliminated in proportion to the amount present, rate kA, obeys A′ = R − kA. Its solution from zero is A(t) = (R/k)(1 − e^{−kt}), rising towards the steady amount A_ss = R/k. The approach is governed by the drug's half-life t½ = ln 2/k: after one half-life the patient has half the steady amount, after five about 97%. For a drug with an 8-hour half-life, that means waiting about 40 hours for the full effect.

The structure "transient plus steady state" suggests a shortcut: if the patient starts at the steady amount, there is no transient at all. A **loading dose** of A_ss = R/k given at once, followed by the infusion, keeps the amount constant from the start. Doctors use this for drugs that must work immediately but have long half-lives. The same linear equation, with periodic doses as the input, explains the rise-and-fall pattern of tablets taken several times a day.

::: math
\[ A' = R - kA, \qquad A(t) = \frac Rk\big(1 - e^{-kt}\big) + A_0 e^{-kt}, \qquad A_{ss} = \frac Rk, \qquad t_{\text{frac}} = -\frac{\ln(1 - \text{frac})}{k} \]
In code: for an infusion of 20 mg/h of a drug with half-life 8 hours, compute the steady amount, the time to reach 50%, 90% and 97% of it, and simulate the amount with and without a loading dose.
:::

Predict before running: how long does it take, without a loading dose, to reach 90% of the steady amount?

```python type
R_inf, t_half = 20.0, 8.0
k = math.log(2) / t_half
A_ss = R_inf / k
print(f"steady amount R/k = {A_ss:.1f} mg")
for frac in (0.5, 0.9, 0.97):
    print(f"  {frac:.0%} of steady state after {-math.log(1 - frac) / k:.1f} hours ({-math.log(1 - frac) / k / t_half:.2f} half-lives)")
ts = np.linspace(0, 48, 481)
for A0, label in ((0.0, "infusion only"), (A_ss, "loading dose + infusion")):
    A_t = A_ss * (1 - np.exp(-k * ts)) + A0 * np.exp(-k * ts)
    print(f"{label:24s}: amount at 4 h {A_t[40]:.1f} mg, at 24 h {A_t[240]:.1f} mg")
    plt.plot(ts, A_t, label=label)
plt.axhline(A_ss, ls=":", color="gray"); plt.xlabel("hours"); plt.ylabel("drug in body (mg)"); plt.legend(); plt.show()
```

```output
steady amount R/k = 230.8 mg
  50% of steady state after 8.0 hours (1.00 half-lives)
  90% of steady state after 26.6 hours (3.32 half-lives)
  97% of steady state after 40.5 hours (5.06 half-lives)
infusion only           : amount at 4 h 67.6 mg, at 24 h 202.0 mg
loading dose + infusion : amount at 4 h 230.8 mg, at 24 h 230.8 mg
```

The steady amount is about 231 mg. Without a loading dose, the patient reaches half of it after 8 hours (one half-life), 90% after about 26.6 hours and 97% after about 40.5 hours, five half-lives. After 4 hours only about 68 mg is present. With a loading dose of 231 mg followed by the infusion, the amount is 231 mg from the first moment and stays there, as the plot's flat line shows.

::: challenge Time to approach a steady state [medium]
Write `time_to_fraction(t_half, frac)` returning the time for a quantity obeying A′ = R − kA from A(0) = 0 to reach the fraction `frac` (0 < frac < 1) of its steady state, given the half-life t_half = ln 2/k.
```python starter
def time_to_fraction(t_half, frac):
    return frac * t_half / 0.5
```
```python solution
def time_to_fraction(t_half, frac):
    k = math.log(2) / t_half
    return -math.log(1 - frac) / k
```
```python test
assert abs(time_to_fraction(8, 0.5) - 8) < 1e-12, "Half the steady state after one half-life."
assert abs(time_to_fraction(8, 0.75) - 16) < 1e-12, "75% after two half-lives, not 1.5."
assert abs(time_to_fraction(8, 0.97) - 40.47) < 0.01, "About five half-lives to 97%."
"SUCCESS: You computed how long a linear system takes to settle."
```
Hint: The remaining gap to the steady state, 1 − frac, shrinks like e^{−kt}. Solve e^{−kt} = 1 − frac for t.
:::

## Reference: linear first-order equations

- y′ + p(t)y = q(t): multiply by μ = e^{∫p}, then (μy)′ = μq, y = (∫μq + C)/μ.
- Mixing with changing volume: S′ = (in) − (out rate)·S/V(t), linear with variable p(t).
- RC circuit τv′ + v = V_in: step v = V(1 − e^{−t/τ}); sine gain 1/√(1 + (ωτ)²), lag arctan(ωτ), cut-off 1/(2πτ).
- y = particular + Ce^{−∫p}; with p > 0 the transient dies and every solution approaches the steady state.
- Infusion A′ = R − kA: A_ss = R/k, time to a fraction −ln(1 − frac)/k; a loading dose of A_ss removes the transient.

As a transfer task, the temperature inside a house with no heating follows T′ = −0.2(T − T_out(t)) per hour, where the outside temperature is T_out = 10 + 6 sin(2π(t − 9)/24) °C. Find the steady daily cycle of the inside temperature: its average, its amplitude, and how many hours its maximum lags behind the outside maximum. Check your answers with `solve_ivp`. The next lesson studies a nonlinear equation whose solutions level off: logistic growth.
