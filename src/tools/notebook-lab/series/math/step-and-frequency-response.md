# Step response and Bode plots

A transfer function holds everything about a linear system, but nobody specifies a controller by writing down a polynomial. Specifications come in two languages. The first is the **step response**: switch the input from 0 to 1 and ask how fast the output rises, how far it overshoots and how long it takes to settle. The second is the **frequency response**: feed in sinusoids and ask how much each frequency is amplified and delayed. The frequency response is just the transfer function on the imaginary axis, H(iω), and it is usually drawn as a **Bode plot**, gain in decibels and phase in degrees against frequency on a logarithmic scale. On those scales a product of factors becomes a sum of simple straight-line pieces, so a Bode plot can be sketched by hand. The plot of the loop gain also shows how close a feedback loop is to instability, as the **gain margin** and **phase margin**.

This lesson connects the pole positions of a second-order system to its rise time, overshoot and settling time; shows when a complicated system behaves like its dominant pair of poles; builds Bode plots from straight-line asymptotes and measures their error; reads stability margins off the loop's frequency response and relates them to overshoot; and measures a frequency response from noisy test data, the way a real machine is identified.

Prerequisites: [transfer functions, poles and zeros](#/notebook-lab?lesson=math-transfer-functions), [forced oscillation](#/notebook-lab?lesson=math-forced-oscillation), [phasors](#/notebook-lab?lesson=math-phasors-and-ac-circuits), [logarithms](#/notebook-lab?lesson=math-logarithms) and [least squares](#/notebook-lab?lesson=math-least-squares). Run the demos in order: the first one imports the libraries the rest use.

## 1. Reading a step response

The standard second-order system is H(s) = ωn²/(s² + 2ζωn s + ωn²), with natural frequency ωn and damping ratio ζ. Its step response rises to 1. For ζ < 1 the poles are −ζωn ± iωn√(1 − ζ²), and the response is a decaying oscillation about 1. Three numbers summarise it. The **rise time** is the time to go from 10% to 90% of the final value. The **percent overshoot** depends only on ζ: the first peak comes at t = π/(ωn√(1 − ζ²)), where the oscillating part has decayed by exp(−πζ/√(1 − ζ²)). The **settling time** is the time after which the response stays within 2% of the final value; the envelope exp(−ζωn t) reaches 0.02 at t = ln 50/(ζωn) ≈ 4/(ζωn), so the real part of the poles sets it.

::: math
\[ H(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}, \qquad M_p = e^{-\pi\zeta/\sqrt{1-\zeta^2}}, \qquad t_p = \frac{\pi}{\omega_n\sqrt{1-\zeta^2}}, \qquad t_s \approx \frac{4}{\zeta\omega_n} \]
In code: simulate the step response for ωn = 2 and several ζ, measure the rise time, overshoot, peak time and 2% settling time from the samples, and compare with the formulas.
:::

Predict before running: which damping ratio settles fastest within 2%, and is it the one with no overshoot at all?

```python type
import math
import warnings
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal
from scipy.optimize import brentq, least_squares

def step_metrics(t, y, final=1.0, band=0.02):
    rise = t[np.argmax(y >= 0.9 * final)] - t[np.argmax(y >= 0.1 * final)]
    overshoot = max(0.0, (y.max() - final) / final * 100)
    outside = np.nonzero(np.abs(y - final) > band * final)[0]
    settle = t[outside[-1] + 1] if len(outside) else 0.0
    return rise, overshoot, t[np.argmax(y)], settle

wn = 2.0
t = np.linspace(0, 15, 30001)
rows = []
plt.figure(figsize=(7, 3))
for zeta in (0.1, 0.3, 0.5, 0.7, 0.8, 1.0, 2.0):
    _, y = signal.step(([wn**2], [1, 2 * zeta * wn, wn**2]), T=t)
    rise, os_, tpk, ts = step_metrics(t, y)
    formula_os = 100 * math.exp(-math.pi * zeta / math.sqrt(1 - zeta**2)) if zeta < 1 else 0.0
    rows.append({"zeta": zeta, "rise time": round(rise, 3), "overshoot %": round(os_, 2), "formula %": round(formula_os, 2),
                 "settling (2%)": round(ts, 2), "4/(zeta wn)": round(4 / (zeta * wn), 2)})
    plt.plot(t, y, label=f"zeta={zeta}")
print(pd.DataFrame(rows).to_string(index=False))
plt.axhline(1.02, color="gray", lw=0.5); plt.axhline(0.98, color="gray", lw=0.5); plt.xlim(0, 10)
plt.xlabel("t"); plt.legend(fontsize=7, ncol=2); plt.title("step responses, wn = 2"); plt.show()
```

```output
 zeta  rise time  overshoot %  formula %  settling (2%)  4/(zeta wn)
  0.1      0.552        72.92      72.92          14.85        20.00
  0.3      0.660        37.23      37.23           5.62         6.67
  0.5      0.818        16.30      16.30           4.04         4.00
  0.7      1.064         4.60       4.60           2.99         2.86
  0.8      1.234         1.52       1.52           1.88         2.50
  1.0      1.679         0.00       0.00           2.92         2.00
  2.0      4.114         0.00       0.00           7.44         1.00
```

The measured overshoot matches exp(−πζ/√(1 − ζ²)) for every underdamped case: 73% at ζ = 0.1, 16% at ζ = 0.5, under 5% at ζ = 0.7. The settling-time formula 4/(ζωn) is an envelope bound, so for light damping it is a safe overestimate (14.9 s measured against 20 at ζ = 0.1, because the oscillation can be near a zero crossing when the envelope enters the band). For heavy damping it fails badly: one of the two real poles moves close to zero and the response crawls, so at ζ = 2 settling takes 7.4 s, not 1. The fastest settling is not at ζ = 1, which has no overshoot and needs 2.9 s, but at ζ = 0.8, which overshoots by 1.5% and is inside the 2% band after 1.9 s. That is why ζ ≈ 0.7–0.8 is the usual design target: a little overshoot buys a much faster response. Faster rise always costs overshoot at a fixed ωn; to get both, ωn must rise, which means more actuator effort.

::: challenge Overshoot from damping [easy]
Write `percent_overshoot(zeta)` returning 100·exp(−πζ/√(1 − ζ²)) for 0 < ζ < 1 and 0.0 for ζ ≥ 1.
```python starter
def percent_overshoot(zeta):
    return 100 * math.exp(-math.pi * zeta)
```
```python solution
def percent_overshoot(zeta):
    if zeta >= 1:
        return 0.0
    return 100 * math.exp(-math.pi * zeta / math.sqrt(1 - zeta**2))
```
```python test
assert abs(percent_overshoot(0.5) - 16.303353482158638) < 1e-9, "zeta = 0.5 gives about 16.3%."
assert abs(percent_overshoot(0.7) - 4.598791043) < 1e-6, "zeta = 0.7 gives about 4.6%."
assert percent_overshoot(1.0) == 0.0 and percent_overshoot(3.0) == 0.0, "Critically damped and overdamped systems do not overshoot."
"SUCCESS: You related overshoot to the damping ratio."
```
Hint: the first peak comes half a damped period after the step, when the oscillation has decayed by exp(−ζωn·π/(ωn√(1 − ζ²))).
:::

## 2. Dominant poles

Real systems have more than two poles. Often, though, two of them lie much closer to the imaginary axis than the rest. The far poles' modes decay quickly and leave the response shaped by the near pair, the **dominant poles**, so the second-order formulas still apply. The approximation keeps the steady-state gain by dividing out each far pole p as (1 − s/p), which equals 1 at s = 0. A zero changes the picture: a zero near the dominant poles adds a multiple of the response's derivative and raises the overshoot, even though the poles have not moved. The rule of thumb is that a pole or zero more than about five times farther from the axis than the dominant pair can be ignored.

::: math
\[ H(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}\cdot\frac{1}{1 - s/p} \;\approx\; \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2} \quad \text{when } |p| \gg \zeta\omega_n; \qquad \text{zero: } \left(1 - \frac{s}{z}\right)H(s) \]
In code: with ζ = 0.5 and ωn = 1, add a real pole at p = −0.5, −1, −2.5, −5 and −10 and compare the overshoot and settling time with the bare pair; then add a zero at z = −0.5, −1, −2.5 and −5 instead.
:::

Predict before running: an extra pole slows the response down. Will it increase or decrease the overshoot?

```python type
zeta, wn = 0.5, 1.0
base_den = [1, 2 * zeta * wn, wn**2]
t2 = np.linspace(0, 40, 40001)
_, yb = signal.step(([wn**2], base_den), T=t2)
r0, os0, _, ts0 = step_metrics(t2, yb)
print(f"dominant pair alone: overshoot {os0:.1f}%, settling {ts0:.2f} s")
rows = []
for p in (-0.5, -1.0, -2.5, -5.0, -10.0):
    den = np.polymul(base_den, [-1 / p, 1])
    _, y = signal.step(([wn**2], den), T=t2)
    _, os_, _, ts = step_metrics(t2, y)
    rows.append({"added": f"pole at {p}", "|p| / (zeta wn)": abs(p) / (zeta * wn), "overshoot %": round(os_, 1), "settling": round(ts, 2)})
for z in (-0.5, -1.0, -2.5, -5.0):
    num = np.polymul([wn**2], [-1 / z, 1])
    _, y = signal.step((num, base_den), T=t2)
    _, os_, _, ts = step_metrics(t2, y)
    rows.append({"added": f"zero at {z}", "|p| / (zeta wn)": abs(z) / (zeta * wn), "overshoot %": round(os_, 1), "settling": round(ts, 2)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
dominant pair alone: overshoot 16.3%, settling 8.08 s
        added  |p| / (zeta wn)  overshoot %  settling
 pole at -0.5              1.0          0.0      9.14
 pole at -1.0              2.0          8.1      6.64
 pole at -2.5              5.0         14.8      8.38
 pole at -5.0             10.0         15.9      8.26
pole at -10.0             20.0         16.2      8.17
 zero at -0.5              1.0         69.9      7.38
 zero at -1.0              2.0         29.8      7.51
 zero at -2.5              5.0         18.0      7.74
 zero at -5.0             10.0         16.7      7.89
```

An extra real pole acts like a lag on the input: it smooths and slows the response and lowers the overshoot. A pole at −0.5, as slow as the dominant pair's decay, removes the overshoot entirely and changes the settling time; the pair is no longer dominant. At −5, ten times farther out than the pair's real part, the overshoot (15.9% against 16.3%) and settling time are within a few per cent of the bare pair's, and at −10 the difference is barely visible. Zeros do the opposite. A zero at −0.5 more than quadruples the overshoot, to 70%, because it adds twice the derivative of the response, which is large early on. At −5 its effect is small. When a design calls for a quick estimate, find the dominant pair, check that everything else is several times farther from the imaginary axis, and use the formulas from section 1.

## 3. Bode plots from straight lines

On the imaginary axis, s = iω, the transfer function gives the gain |H(iω)| and phase ∠H(iω) at each frequency. Gain is measured in decibels, 20 log₁₀|H|, so the gain of a product is a sum of terms, and frequency goes on a logarithmic axis. Each factor then has a simple shape. A constant K is a flat line at 20 log₁₀ K. A pole at −a is flat up to its **corner frequency** ω = a and falls at 20 dB per decade after it, with phase going from 0° to −90°, passing −45° at the corner. A zero mirrors that. An integrator 1/s falls at 20 dB per decade everywhere with phase −90°. The straight-line **asymptotes** are wrong by most at the corners, by 3 dB for a single pole, and the error for a lightly damped pair is the resonance peak.

::: math
\[ 20\log_{10}\left|\frac{K\prod(1 + i\omega/z_j)}{(i\omega)^m\prod(1 + i\omega/a_k)}\right| = 20\log_{10}K + \sum_j 20\log_{10}|1 + i\omega/z_j| - 20m\log_{10}\omega - \sum_k 20\log_{10}|1 + i\omega/a_k| \]
In code: for G(s) = 100(s + 1)/(s(s + 10)(s + 50)), written as 0.2(1 + s)/(s(1 + s/10)(1 + s/50)), add up the straight-line pieces, compare them with the exact gain from signal.freqs, find the largest error and where it occurs, and plot both.
:::

Predict before running: the zero at 1 and the poles at 10 and 50 are well apart. How big will the worst error of the straight-line sketch be?

```python type
num3 = [100.0, 100.0]
den3 = np.polymul([1.0, 0.0], np.polymul([1.0, 10.0], [1.0, 50.0]))
w = np.logspace(-2, 4, 2401)
_, Hw = signal.freqs(num3, den3, worN=w)
exact_db = 20 * np.log10(np.abs(Hw))
def asym(w, corner, sign):
    return sign * 20 * np.log10(np.maximum(w / corner, 1.0))
sketch_db = 20 * np.log10(0.2) - 20 * np.log10(w) + asym(w, 1, +1) + asym(w, 10, -1) + asym(w, 50, -1)
err = exact_db - sketch_db
i = np.argmax(np.abs(err))
for wq in (0.01, 0.1, 1, 10, 50, 1000):
    j = np.argmin(np.abs(w - wq))
    print(f"w = {wq:7g}: exact {exact_db[j]:7.2f} dB, sketch {sketch_db[j]:7.2f} dB, phase {np.degrees(np.angle(Hw[j])):7.1f} deg")
print(f"largest error {err[i]:+.2f} dB at w = {w[i]:.2f} rad/s")
fig, (a1, a2) = plt.subplots(2, 1, figsize=(7, 5), sharex=True)
a1.semilogx(w, exact_db, label="exact"); a1.semilogx(w, sketch_db, "--", label="straight lines"); a1.set_ylabel("gain (dB)"); a1.legend()
a2.semilogx(w, np.degrees(np.unwrap(np.angle(Hw)))); a2.set_ylabel("phase (deg)"); a2.set_xlabel("w (rad/s)"); plt.show()
```

```output
w =    0.01: exact   26.02 dB, sketch   26.02 dB, phase   -89.5 deg
w =     0.1: exact    6.06 dB, sketch    6.02 dB, phase   -85.0 deg
w =       1: exact  -11.01 dB, sketch  -13.98 dB, phase   -51.9 deg
w =      10: exact  -17.12 dB, sketch  -13.98 dB, phase   -62.0 deg
w =      50: exact  -31.17 dB, sketch  -28.00 dB, phase  -124.9 deg
w =    1000: exact  -80.01 dB, sketch  -80.00 dB, phase  -176.6 deg
largest error -3.17 dB at w = 50.12 rad/s
```

The straight lines track the exact gain everywhere except near the corners. Below 1 rad/s the integrator dominates and the gain falls at 20 dB per decade; the zero at 1 cancels that slope, so the plot is flat between 1 and 10; the poles at 10 and 50 bend it down to −20 and then −40 dB per decade. The worst error is about 3 dB at each corner, just as each first-order factor predicts: +3.0 dB at the zero, −3.1 dB at 10 and −3.2 dB at 50, where the neighbouring corner adds a little. Corners far apart barely affect each other's errors. The phase follows the same logic: −90° from the integrator at low frequency, pulled back towards 0° by the zero, then down to −180° as the two poles take effect. This is why engineers sketch Bode plots by hand in a few seconds: every factor is a ruler line, and the exact curve can be drawn by smoothing the corners.

::: challenge Gain in decibels [easy]
Write `gain_db(num, den, w)` returning 20·log₁₀|H(iω)| for the transfer function num/den (highest power first) at an array of angular frequencies w.
```python starter
def gain_db(num, den, w):
    s = 1j * np.asarray(w, dtype=float)
    return 10 * np.log10(np.abs(np.polyval(num, s) / np.polyval(den, s)))
```
```python solution
def gain_db(num, den, w):
    s = 1j * np.asarray(w, dtype=float)
    return 20 * np.log10(np.abs(np.polyval(num, s) / np.polyval(den, s)))
```
```python test
_g = gain_db([1.0], [1.0, 1.0], np.array([1.0, 100.0]))
assert abs(_g[0] + 10 * math.log10(2)) < 1e-9, "A single pole is 3.01 dB down at its corner."
assert abs(_g[1] + 40.0) < 0.01, "Two decades above the corner it is 40 dB down."
_g2 = gain_db([10.0], [1.0, 0.0], np.array([1.0, 10.0]))
assert np.allclose(_g2, [20.0, 0.0]), "10/s is 20 dB at w = 1 and 0 dB at w = 10."
"SUCCESS: You computed a Bode gain."
```
Hint: decibels for an amplitude ratio use 20 log₁₀, because power goes as amplitude squared and power decibels use 10 log₁₀.
:::

## 4. Gain and phase margins

A feedback loop with loop gain L(s) = K G(s) becomes unstable when 1 + L(iω) = 0 for some frequency, that is when the loop gain is exactly 1 with a phase of −180°: a signal going round the loop comes back with the same size and inverted, and the negative feedback has become positive. The distance from that point measures robustness. The **gain margin** is the factor by which the gain could rise before |L| = 1 at the frequency where the phase is −180°. The **phase margin** is how much extra phase lag the loop could take at the frequency where |L| = 1, the **crossover frequency**, before reaching −180°. A delay adds lag without changing gain, so the phase margin divided by the crossover frequency is the largest delay the loop tolerates. For a typical loop the phase margin also predicts the closed-loop damping: ζ ≈ PM/100 for margins up to about 60°.

::: math
\[ \text{GM} = \frac{1}{|L(i\omega_{180})|}, \;\; \angle L(i\omega_{180}) = -180^\circ; \qquad \text{PM} = 180^\circ + \angle L(i\omega_c), \;\; |L(i\omega_c)| = 1; \qquad \theta_{\max} = \frac{\text{PM}}{\omega_c} \]
In code: for L(s) = K/(s(s + 1)(s + 3)), the loop of the previous lesson, find the margins for several K, check that K times the gain margin is always 12, the critical gain, and compare the phase margin with the overshoot of the closed loop's step response.
:::

Predict before running: as K rises from 1 to 10, what happens to the phase margin and to the overshoot?

```python type
Dg = np.polymul([1.0, 0.0], np.polymul([1.0, 1.0], [1.0, 3.0]))
Lw = lambda K, w: K / np.polyval(Dg, 1j * w)
w180 = brentq(lambda w: np.angle(Lw(1.0, w), deg=True) - 179.999999 if np.angle(Lw(1.0, w)) > 0 else np.angle(Lw(1.0, w), deg=True) + 180, 0.5, 5)
t4 = np.linspace(0, 60, 60001)
rows = []
for K in (1.0, 2.0, 4.0, 6.0, 10.0):
    gm = 1 / abs(Lw(K, w180))
    wc = brentq(lambda w: abs(Lw(K, w)) - 1, 1e-3, 10)
    pm = 180 + np.angle(Lw(K, wc), deg=True)
    _, y = signal.step(([K], np.polyadd(Dg, [K])), T=t4)
    _, os_, _, _ = step_metrics(t4, y)
    rows.append({"K": K, "gain margin": round(gm, 3), "K x GM": round(K * gm, 3), "crossover wc": round(wc, 3),
                 "phase margin (deg)": round(pm, 1), "max delay PM/wc (s)": round(math.radians(pm) / wc, 2), "overshoot %": round(os_, 1),
                 "zeta from PM/100": round(pm / 100, 2)})
print(f"phase crosses -180 deg at w = {w180:.4f} rad/s (sqrt(3) = {math.sqrt(3):.4f})")
print(pd.DataFrame(rows).to_string(index=False))
```

```output
phase crosses -180 deg at w = 1.7321 rad/s (sqrt(3) = 1.7321)
   K  gain margin  K x GM  crossover wc  phase margin (deg)  max delay PM/wc (s)  overshoot %  zeta from PM/100
 1.0         12.0    12.0         0.316                66.4                 3.67          2.6              0.66
 2.0          6.0    12.0         0.569                49.6                 1.52         18.4              0.50
 4.0          3.0    12.0         0.932                29.8                 0.56         42.5              0.30
 6.0          2.0    12.0         1.193                18.3                 0.27         59.4              0.18
10.0          1.2    12.0         1.579                 4.6                 0.05         82.9              0.05
```

The phase of L reaches −180° at √3 rad/s whatever K is, because K only scales the gain, and K times the gain margin is always 12, the critical gain found from the root locus in the previous lesson. Raising K moves the crossover frequency up, where the poles have added more lag, so the phase margin shrinks and the overshoot grows. At K = 1 the margin is large and the response hardly overshoots; at K = 10 only 4.6° of margin is left, the overshoot is 83%, and a delay of a twentieth of a second would destabilise the loop. Check the ζ ≈ PM/100 column with the overshoot formula of section 1: ζ = 0.50 predicts 16% against 18% measured at K = 2, and ζ = 0.30 predicts 37% against 43% at K = 4. For moderate margins the estimate is close, which is why designers specify a phase margin of 45–60°. The margins also explain the delay result of the feedback lesson: a delay is pure phase lag, and it eats the phase margin.

## 5. Measuring a frequency response

When the model is unknown, the frequency response can be measured: drive the machine with a sinusoid at one frequency, wait for the transient to die down, and measure the output's amplitude and phase relative to the input. Noise makes a single reading unreliable, so the output is correlated with the input sinusoid over many whole periods: multiplying by cos ωt and sin ωt and averaging picks out the component at ω and averages the noise away, which is how a **lock-in amplifier** works. Repeating at several frequencies gives measured points of H(iω), and a model can be fitted to them by least squares.

::: math
\[ y(t) = A\sin(\omega t + \phi) + \text{noise}: \quad \frac{2}{T}\int_0^T y\sin\omega t\,dt \to A\cos\phi, \quad \frac{2}{T}\int_0^T y\cos\omega t\,dt \to A\sin\phi \]
In code: a hidden system with ωn = 3, ζ = 0.15 and gain 2 is driven by sin ωt at 15 frequencies and its output is corrupted by noise with standard deviation 0.5; measure amplitude and phase with the correlation method, then fit gain, ωn and ζ to the complex measurements by least squares.
:::

Predict before running: at the highest frequencies the output's amplitude is below 0.1, much smaller than the noise. How close will the fitted damping ratio be to 0.15?

```python type
rng = np.random.default_rng(7)
true = (2.0, 3.0, 0.15)
def model(params, w):
    k, wn_, z_ = params
    s = 1j * w
    return k * wn_**2 / (s**2 + 2 * z_ * wn_ * s + wn_**2)
sys_true = signal.lti([true[0] * true[1]**2], [1, 2 * true[2] * true[1], true[1]**2])
freqs = np.geomspace(0.5, 15, 15)
meas = []
for wq in freqs:
    period = 2 * np.pi / wq
    T_settle, n_periods = 60.0, 40
    tt = np.linspace(0, T_settle + n_periods * period, 40001)
    u = np.sin(wq * tt)
    _, y, _ = signal.lsim(sys_true, u, tt)
    y = y + rng.normal(0, 0.5, len(tt))
    keep = tt >= T_settle
    tk, yk = tt[keep], y[keep]
    I = 2 * np.trapezoid(yk * np.sin(wq * tk), tk) / (tk[-1] - tk[0])
    Q = 2 * np.trapezoid(yk * np.cos(wq * tk), tk) / (tk[-1] - tk[0])
    meas.append(I + 1j * Q)
meas = np.array(meas)
exact = model(true, freqs)
fit = least_squares(lambda p: np.concatenate([(model(p, freqs) - meas).real, (model(p, freqs) - meas).imag]), x0=[1.0, 2.0, 0.5])
print(pd.DataFrame({"w": np.round(freqs, 2), "measured gain": np.round(np.abs(meas), 3), "true gain": np.round(np.abs(exact), 3),
                    "measured phase": np.round(np.degrees(np.angle(meas)), 1), "true phase": np.round(np.degrees(np.angle(exact)), 1)}).to_string(index=False))
print(f"\nfitted gain {fit.x[0]:.3f}, wn {fit.x[1]:.3f}, zeta {fit.x[2]:.4f}  (true 2, 3, 0.15)")
print(f"resonant peak predicted from fit: {fit.x[0] / (2 * fit.x[2] * math.sqrt(1 - fit.x[2]**2)):.2f} (true {2 / (2 * 0.15 * math.sqrt(1 - 0.15**2)):.2f})")
```

```output
    w  measured gain  true gain  measured phase  true phase
 0.50          2.057      2.054            -3.1        -2.9
 0.64          2.097      2.090            -3.8        -3.8
 0.81          2.152      2.150            -5.2        -5.0
 1.04          2.252      2.255            -6.7        -6.7
 1.32          2.446      2.449            -9.3        -9.3
 1.68          2.827      2.837           -13.8       -13.8
 2.15          3.752      3.755           -23.9       -23.8
 2.74          6.236      6.239           -58.7       -58.7
 3.49          4.022      4.018          -135.4      -135.4
 4.45          1.566      1.560          -159.7      -159.7
 5.68          0.758      0.757          -167.1      -167.6
 7.24          0.404      0.410          -171.5      -171.5
 9.23          0.225      0.235          -175.3      -173.8
11.76          0.134      0.139          -174.7      -175.3
15.00          0.089      0.083           175.6      -176.4

fitted gain 2.000, wn 3.000, zeta 0.1501  (true 2, 3, 0.15)
resonant peak predicted from fit: 6.74 (true 6.74)
```

Even though each single output sample is badly corrupted, the measured gains and phases follow the true ones closely, because each one averages the noise over forty periods. The worst readings are at the top frequencies, where the output is a sixth of the noise's standard deviation: there the phase is off by a degree or two, and at 15 rad/s by 8° (175.6° is the same angle as −184.4°). The phase passes through −90° at the natural frequency of 3 rad/s and approaches −180° above it, and the gain peaks there at several times the static gain of 2. The least-squares fit recovers the gain, ωn and ζ to three or four digits, since it pools all fifteen measurements, and with them the resonance peak, from which the whole step response can be predicted. This is how machine-tool and vehicle engineers identify a structure: a shaker or an instrumented hammer supplies the input, correlation removes the noise, and a fitted model of a few poles and zeros replaces the unknown physics. The next lesson uses such a model to design the most common controller there is, the PID controller.

## Reference: step response and Bode plots

- Second-order step: overshoot exp(−πζ/√(1 − ζ²)), peak time π/(ωn√(1 − ζ²)), 2% settling ≈ 4/(ζωn); ζ ≈ 0.7–0.8 settles fastest.
- Dominant poles: poles and zeros more than about five times farther from the axis can be dropped; extra poles reduce overshoot, nearby zeros increase it.
- Bode: gain in dB = 20 log₁₀|H(iω)|; each pole −20 dB/decade after its corner, each zero +20; −3 dB and −45° at a single pole's corner.
- Gain margin = 1/|L| where the phase is −180°; phase margin = 180° + ∠L where |L| = 1; largest tolerated delay = PM/ωc; ζ ≈ PM/100.
- Frequency response measurement: correlate the output with sin ωt and cos ωt over whole periods, then fit a model by least squares.

As a transfer task, take the hidden system of section 5, put it in a proportional feedback loop, and choose the gain that gives a 45° phase margin from the fitted model alone; then check the closed-loop overshoot by simulating the true system. The next lesson is PID control.
