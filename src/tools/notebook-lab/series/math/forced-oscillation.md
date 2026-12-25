# Forced oscillation and resonance

A child on a swing goes higher if pushed at the right moment each time, and barely moves if pushed at random. A wine glass shatters when a singer holds exactly its note. A washing machine shakes the whole floor at one particular spin speed during its run-up, then calms down at full speed. In 2000, London's Millennium Bridge began to sway when crowds, adjusting their steps to its motion, pushed it at its own frequency. These are all **forced oscillations**: a system with a natural frequency, driven by an outside force that repeats. When the driving frequency matches the natural one, the response can become enormous. That is **resonance**.

[The spring–mass system](#/notebook-lab?lesson=math-the-spring-mass-system) derived the steady amplification 1/√((1 − r²)² + (2ζr)²) and used it to choose vibration mounts. This lesson asks different questions. What happens with no damping at all, and why does a slightly mistuned drive produce beats? How do you measure a system's quality factor from a frequency sweep? Why does the displacement peak slightly below the natural frequency while the absorbed power peaks exactly at it? Why does a push every third swing still build up a big motion, but a push every second swing, in the right pattern, does not? And how does a small extra mass on a spring cancel the vibration of a large structure?

Prerequisites: [second-order linear equations](#/notebook-lab?lesson=math-second-order-linear), [damping](#/notebook-lab?lesson=math-damping) and [complex numbers](#/notebook-lab?lesson=math-complex-numbers). Run the demos in order: the first one imports the libraries the rest use.

## 1. No damping: beats and linear growth

Drive an undamped oscillator from rest: y″ + ω₀²y = cos ωt with y(0) = y′(0) = 0. Undetermined coefficients give the particular solution cos ωt/(ω₀² − ω²), and matching the starting values gives y = (cos ωt − cos ω₀t)/(ω₀² − ω²). The product-to-sum identity rewrites this as a fast oscillation at the average frequency inside a slow envelope, 2 sin((ω₀ − ω)t/2)/(ω₀² − ω²). The amplitude swells and fades periodically: these are **beats**, heard when two nearly matching notes are played together, and used by piano tuners, who adjust a string until the beats disappear.

As ω approaches ω₀, the beats get slower and taller, and at ω = ω₀ the formula becomes 0/0. Its limit, by L'Hôpital's rule in ω, is y = t sin(ω₀t)/(2ω₀), the t factor met in [second-order linear equations](#/notebook-lab?lesson=math-second-order-linear) when the forcing solves the unforced equation. The amplitude now grows linearly forever: each cycle the force pushes in step with the motion and adds the same amount of amplitude. In a real system damping or breakage eventually stops it.

::: math
\[ y = \frac{\cos\omega t - \cos\omega_0 t}{\omega_0^2 - \omega^2} = \frac{2\sin\frac{(\omega_0 - \omega)t}{2}\,\sin\frac{(\omega_0 + \omega)t}{2}}{\omega_0^2 - \omega^2} \;\xrightarrow{\;\omega \to \omega_0\;}\; \frac{t\sin\omega_0 t}{2\omega_0} \]
In code: with ω₀ = 1, simulate from rest for ω = 0.9, 0.97 and 1, and compare the largest displacement and the time it happens with the beat formula; then print the amplitude at ω = 1 at several times.
:::

Predict before running: with ω = 0.97, how long is one full beat (from quiet to loud and back to quiet)?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

def drive(w, w0=1.0, zeta=0.0, T=250, force=None):
    ts = np.linspace(0, T, int(T * 50) + 1)
    F = force if force is not None else (lambda t: math.cos(w * t))
    sol = solve_ivp(lambda t, s: [s[1], F(t) - 2 * zeta * w0 * s[1] - w0 ** 2 * s[0]], (0, T), [0.0, 0.0], t_eval=ts, rtol=1e-10, atol=1e-12, max_step=0.05)
    return ts, sol.y[0]
for w in (0.9, 0.97):
    ts, y = drive(w)
    i = int(np.argmax(np.abs(y)))
    print(f"omega = {w}: largest |y| = {abs(y[i]):.3f} at t = {ts[i]:.1f}; envelope peak 2/(1 - w^2) = {2 / (1 - w ** 2):.3f}, beat period 2 pi/(1 - w) = {2 * math.pi / (1 - w):.1f}")
    plt.plot(ts, y, label=f"omega = {w}")
ts, y = drive(1.0)
for T_check in (20, 60, 120, 240):
    window = (ts > T_check - 7) & (ts <= T_check)
    print(f"omega = 1: amplitude near t = {T_check}: {np.abs(y[window]).max():.3f}, formula t/2 = {T_check / 2:.1f}")
plt.plot(ts, y, label="omega = 1"); plt.legend(); plt.xlabel("t"); plt.show()
```

```output
omega = 0.9: largest |y| = 10.526 at t = 157.1; envelope peak 2/(1 - w^2) = 10.526, beat period 2 pi/(1 - w) = 62.8
omega = 0.97: largest |y| = 33.836 at t = 103.7; envelope peak 2/(1 - w^2) = 33.841, beat period 2 pi/(1 - w) = 209.4
omega = 1: amplitude near t = 20: 9.129, formula t/2 = 10.0
omega = 1: amplitude near t = 60: 29.064, formula t/2 = 30.0
omega = 1: amplitude near t = 120: 58.907, formula t/2 = 60.0
omega = 1: amplitude near t = 240: 118.594, formula t/2 = 120.0
```

At ω = 0.9 the motion swells to about 10.5 and fades again every 63 time units, the beat period 2π/(1 − ω). At ω = 0.97 the beats are taller, up to about 33.8, and slower, one beat every 209 time units, so within the 250-unit run only one peak appears, near t = 105. Exactly at resonance, the amplitude grows like t/2 without limit: the largest swing in the last few time units before t = 20, 60, 120 and 240 is about 9.1, 29.1, 58.9 and 118.6, just under t/2 because that swing peaks a little before the end of each window.

::: challenge The undamped response [medium]
Write `undamped_response(w0, w, t)` returning y(t) for y″ + ω₀²y = cos ωt starting from rest, including the resonant case ω = ω₀.
```python starter
def undamped_response(w0, w, t):
    return math.cos(w * t) / (w0 ** 2 - w ** 2)
```
```python solution
def undamped_response(w0, w, t):
    if w == w0:
        return t * math.sin(w0 * t) / (2 * w0)
    return (math.cos(w * t) - math.cos(w0 * t)) / (w0 ** 2 - w ** 2)
```
```python test
assert undamped_response(1, 0.9, 0) == 0, "Starts at rest at zero."
_ts, _ys = drive(0.9)
assert abs(undamped_response(1, 0.9, _ts[3000]) - _ys[3000]) < 1e-7, "Matches the simulation at t = 60."
_ts1, _ys1 = drive(1.0)
assert abs(undamped_response(1, 1, _ts1[5000]) - _ys1[5000]) < 1e-6, "Resonance: t sin(t)/2."
assert abs(undamped_response(2, 2, 1.0) - math.sin(2) / 4) < 1e-12, "Resonance with omega_0 = 2."
"SUCCESS: You solved the undamped forced oscillator, beats and resonance included."
```
Hint: The particular solution cos ωt/(ω₀² − ω²) starts at the wrong value; subtract the same multiple of cos ω₀t to start at zero. At ω = ω₀, use the limit t sin(ω₀t)/(2ω₀).
:::

## 2. Measuring Q from a frequency sweep

With damping, the steady amplitude for y″ + 2ζω₀y′ + ω₀²y = F cos ωt is X(ω) = F/|ω₀² − ω² + 2iζω₀ω|, where the complex number packs both the spring-and-inertia part and the damping part. Plotted against ω it is a peak of height about F/(2ζω₀²), and its width tells how much damping there is. The standard measure is the **half-power bandwidth**: the two frequencies where the amplitude falls to 1/√2 of its peak, so that the power, which goes with amplitude squared, is half. Their difference is Δω ≈ 2ζω₀, so Q = ω₀/Δω.

This gives a second way to measure damping, independent of the decay of free vibration: shake the system at a range of frequencies, record the amplitudes, and read Q from the width of the peak. Engineers use it for structures, and physicists for atoms and radio receivers, where a high Q means a sharp, selective resonance. The demo also computes the average power the force puts in, which equals the power dissipated by damping, and finds that it peaks at exactly ω₀.

::: math
\[ X(\omega) = \frac{F}{\left|\omega_0^2 - \omega^2 + 2i\zeta\omega_0\omega\right|}, \qquad X(\omega_{1,2}) = \frac{X_{\max}}{\sqrt2}, \qquad Q = \frac{\omega_0}{\omega_2 - \omega_1} \approx \frac{1}{2\zeta}, \qquad \bar P = \zeta\omega_0\,\omega^2 X^2 \]
In code: for ζ = 0.02 (Q = 25), sweep ω from 0.8 to 1.2, find the peak and the half-power frequencies by interpolation, and compute Q; check one point by simulation; and find where the average absorbed power peaks.
:::

Predict before running: the resonance peak has Q = 25. How wide is it, in units of ω₀?

```python type
zeta, w0, F = 0.02, 1.0, 1.0
ws = np.linspace(0.8, 1.2, 40001)
X = F / np.abs(w0 ** 2 - ws ** 2 + 2j * zeta * w0 * ws)
ip = int(np.argmax(X))
half = X[ip] / math.sqrt(2)
w1 = np.interp(half, X[:ip], ws[:ip])
w2 = np.interp(half, X[ip:][::-1], ws[ip:][::-1])
print(f"peak X = {X[ip]:.4f} at omega = {ws[ip]:.5f}; half-power at {w1:.5f} and {w2:.5f}; width {w2 - w1:.5f}; Q = {ws[ip] / (w2 - w1):.3f}")
ts, y = drive(1.05, zeta=zeta, T=500)
print(f"check at omega = 1.05: simulated steady amplitude {np.abs(y[ts > 450]).max():.4f}, formula {F / abs(w0 ** 2 - 1.05 ** 2 + 2j * zeta * w0 * 1.05):.4f}")
P = zeta * w0 * ws ** 2 * X ** 2
print(f"average absorbed power peaks at omega = {ws[int(np.argmax(P))]:.5f}")
plt.plot(ws, X); plt.axhline(half, ls=":"); plt.xlabel("omega"); plt.ylabel("amplitude"); plt.show()
```

```output
peak X = 25.0050 at omega = 0.99960; half-power at 0.97939 and 1.01941; width 0.04002; Q = 24.980
check at omega = 1.05: simulated steady amplitude 9.0285, formula 9.0276
average absorbed power peaks at omega = 1.00000
```

The peak of height 25.0 sits just below ω₀, at 0.9996, and the half-power frequencies are about 0.9794 and 1.0194, a width of 0.0400 = 2ζω₀, so Q comes out as 24.98, essentially 1/(2ζ) = 25. A simulation driven at ω = 1.05 settles at the amplitude the formula predicts, 9.03, confirming that the formula describes what happens once the transient has gone. The absorbed power peaks at exactly ω = 1.00000.

::: challenge Q from measurements [medium]
Write `half_power_Q(ws, amps)` that takes evenly spaced frequencies and measured amplitudes covering one resonance peak and returns Q: the peak frequency divided by the width between the two frequencies where the amplitude falls to peak/√2. Use `np.interp` on each side of the peak.
```python starter
def half_power_Q(ws, amps):
    ws, amps = np.asarray(ws), np.asarray(amps)
    return float(amps.max())
```
```python solution
def half_power_Q(ws, amps):
    ws, amps = np.asarray(ws, float), np.asarray(amps, float)
    ip = int(np.argmax(amps))
    half = amps[ip] / math.sqrt(2)
    w1 = np.interp(half, amps[:ip + 1], ws[:ip + 1])
    w2 = np.interp(half, amps[ip:][::-1], ws[ip:][::-1])
    return ws[ip] / (w2 - w1)
```
```python test
_w = np.linspace(0.5, 1.5, 20001)
for _z in (0.01, 0.05):
    _a = 2 / np.abs(1 - _w ** 2 + 2j * _z * _w)
    assert abs(half_power_Q(_w, _a) - 1 / (2 * _z)) < 0.01 / (2 * _z), f"zeta = {_z}: Q should be about {1 / (2 * _z):.0f}, whatever the force's size."
_w2 = np.linspace(4, 6, 20001)
assert abs(half_power_Q(_w2, 3 / np.abs(25 - _w2 ** 2 + 2j * 0.02 * 5 * _w2)) - 25) < 0.1, "A resonance at omega_0 = 5 with Q = 25."
"SUCCESS: You measured Q from a frequency sweep."
```
Hint: Left of the peak the amplitudes increase, as `np.interp` needs; right of it they decrease, so reverse both arrays before interpolating.
:::

## 3. Which peak? Displacement, velocity and phase

The displacement amplitude X(ω) does not peak exactly at ω₀. Setting the derivative of |ω₀² − ω² + 2iζω₀ω|² to zero gives the peak at ω₀√(1 − 2ζ²), slightly lower, and for ζ > 1/√2 ≈ 0.707 there is no peak at all: the amplitude only falls as frequency rises. The velocity amplitude, ωX, peaks at exactly ω₀ for any damping, as does the absorbed power. So "the resonant frequency" depends on what is measured, though for light damping the differences are tiny.

The phase is the most reliable marker. The response lags the force by φ = atan2(2ζω₀ω, ω₀² − ω²). Far below resonance the mass moves in step with the force, because the spring does all the work. Far above, it moves opposite to the force, because inertia dominates. Exactly at ω₀ the lag is 90° for any damping: the velocity is then in step with the force, so the force always pushes the way the mass is already moving, like a well-timed push on a swing. That is why the energy input, and so the power, peaks there.

::: math
\[ \omega_{\text{disp}} = \omega_0\sqrt{1 - 2\zeta^2}\ (\zeta < \tfrac{1}{\sqrt2}), \qquad \omega_{\text{vel}} = \omega_0, \qquad \varphi(\omega) = \operatorname{atan2}\big(2\zeta\omega_0\omega,\ \omega_0^2 - \omega^2\big),\ \varphi(\omega_0) = 90^\circ \]
In code: for ζ = 0.1, 0.4 and 0.75, find the displacement and velocity peaks on a fine grid and compare with the formulas, and print the phase lag at ω = 0.5, 1 and 2.
:::

Predict before running: for ζ = 0.4, where does the displacement peak?

```python type
ws = np.linspace(0.01, 3, 299001)
for z in (0.1, 0.4, 0.75):
    H = 1 / (1 - ws ** 2 + 2j * z * ws)
    Xd = np.abs(H)
    disp_peak = ws[int(np.argmax(Xd))]
    formula = math.sqrt(1 - 2 * z * z) if z < 1 / math.sqrt(2) else float("nan")
    vel_peak = ws[int(np.argmax(ws * Xd))]
    phases = [math.degrees(math.atan2(2 * z * w, 1 - w * w)) for w in (0.5, 1.0, 2.0)]
    print(f"zeta {z}: displacement peak {disp_peak:.4f} (formula {formula:.4f}), velocity peak {vel_peak:.4f}; lag at 0.5, 1, 2: " + ", ".join(f"{p:.1f}" for p in phases) + " deg")
```

```output
zeta 0.1: displacement peak 0.9900 (formula 0.9899), velocity peak 1.0000; lag at 0.5, 1, 2: 7.6, 90.0, 172.4 deg
zeta 0.4: displacement peak 0.8246 (formula 0.8246), velocity peak 1.0000; lag at 0.5, 1, 2: 28.1, 90.0, 151.9 deg
zeta 0.75: displacement peak 0.0100 (formula nan), velocity peak 1.0000; lag at 0.5, 1, 2: 45.0, 90.0, 135.0 deg
```

For ζ = 0.1 the displacement peaks at 0.9900 on the grid (formula 0.9899), barely below ω₀; for ζ = 0.4 it peaks at 0.8246, noticeably lower; and for ζ = 0.75 the largest value is at the very bottom of the grid, because above ζ ≈ 0.707 there is no peak and the formula gives no answer. The velocity peaks at 1.0000 in every case. The phase lag at ω₀ is exactly 90° for all three damping ratios, while at half and double the natural frequency it depends strongly on damping: 7.6° and 172.4° for ζ = 0.1, but 45.0° and 135.0° for ζ = 0.75.

## 4. Pushing every third swing

A force that repeats but is not a sine wave, such as a push once per swing, a square wave from a switching circuit or a piston's jerky motion, can be split into sine waves at ω, 2ω, 3ω, and so on, called **harmonics**; this is a **Fourier series**, which a later lesson derives. For a square wave switching between +1 and −1 the series is given in the box below, and the demo checks its consequences. Because the equation is linear, the response is the sum of the responses to each harmonic. Any harmonic that lands on ω₀ resonates, even if the basic frequency is far away. So a square wave at ω₀/3 makes a large response through its third harmonic, of amplitude 4/(3π).

But a square wave contains only *odd* harmonics. Driven at ω₀/2, its harmonics fall at ω₀/2, 3ω₀/2, 5ω₀/2, …, none at ω₀, so there is no resonance at all. This is why the frequency content of a force matters as much as its basic rate: an engine running at a third of a car body's natural frequency can still shake it, and a periodic disturbance can be designed to avoid a structure's resonances.

::: math
\[ \operatorname{sq}(\omega t) = \frac4\pi\Big(\cos\omega t - \frac{\cos3\omega t}{3} + \frac{\cos5\omega t}{5} - \cdots\Big), \qquad \text{steady amplitude at } n\omega = \omega_0:\ \approx \frac{4}{n\pi}\cdot\frac{1}{2\zeta\omega_0^2} \]
In code: drive ζ = 0.02, ω₀ = 1 with a square wave sign(cos ωt) at ω = 1, 1/2, 1/3 and 1/5, measure the steady amplitude, and compare with the prediction from the resonant harmonic.
:::

Predict before running: which produces the larger response, the square wave at ω₀/2 or at ω₀/5?

```python type
for w, n in ((1.0, 1), (0.5, None), (1 / 3, 3), (0.2, 5)):
    ts, y = drive(w, zeta=0.02, T=500, force=lambda t, w=w: 1.0 if math.cos(w * t) >= 0 else -1.0)
    steady = np.abs(y[ts > 500 - 4 * math.pi / w]).max()
    pred = f"harmonic {n} predicts about {4 / (n * math.pi) / (2 * 0.02):.2f}" if n else "no odd harmonic at omega_0"
    print(f"square wave at omega = {w:.3f}: steady amplitude {steady:6.2f}; {pred}")
```

```output
square wave at omega = 1.000: steady amplitude  31.83; harmonic 1 predicts about 31.83
square wave at omega = 0.500: steady amplitude   2.00; no odd harmonic at omega_0
square wave at omega = 0.333: steady amplitude  11.93; harmonic 3 predicts about 10.61
square wave at omega = 0.200: steady amplitude   7.96; harmonic 5 predicts about 6.37
```

At ω = ω₀ the response is about 31.8, from the fundamental of amplitude 4/π. At ω₀/3 it is still about 11.9, and at ω₀/5 about 8.0. Those are above the 10.6 and 6.4 predicted from the resonant harmonic alone, because the slow square wave also pushes the spring back and forth almost statically, which adds a swing of about 1 to 1.6. At ω₀/2 the steady amplitude is only 2.0, just that slow push with no resonance: driven at half the natural frequency, the square wave has no harmonic at ω₀, so it produces a smaller response than the square wave at ω₀/5, which is driven more slowly still.

## 5. The tuned mass damper

How do you stop a structure vibrating at one troublesome frequency? Attach a small mass m₂ on its own spring k₂, tuned so that √(k₂/m₂) equals the forcing frequency. At that frequency, the small mass swings in exactly the way that makes its spring push back on the main mass with a force equal and opposite to the outside force, so the main mass stands still. This is a **tuned mass damper**, or vibration absorber. Skyscrapers such as Taipei 101 use a giant pendulum for it; power lines carry small dumbbell-shaped absorbers; and the Millennium Bridge was fixed by adding dampers.

There is a price. The two masses now have two natural frequencies, one on each side of the old one, so the single resonance splits into two peaks. An undamped absorber gives a perfect zero at the tuned frequency but tall peaks nearby; adding some damping to the absorber lowers the peaks at the cost of a less perfect zero. Steady amplitudes come from solving a 2 × 2 linear system with complex numbers, the same idea as the complex X(ω) above.

::: math
\[ \begin{pmatrix} k_1 + k_2 - m_1\omega^2 + i\omega(c_1 + c_2) & -k_2 - i\omega c_2 \\ -k_2 - i\omega c_2 & k_2 - m_2\omega^2 + i\omega c_2 \end{pmatrix}\begin{pmatrix} X_1 \\ X_2 \end{pmatrix} = \begin{pmatrix} F \\ 0 \end{pmatrix} \]
In code: for a main mass m₁ = 1, k₁ = 1, c₁ = 0.02, add an absorber of 5% of its mass tuned to ω = 1, with no damping and with c₂ = 0.01; compare the main mass's amplitude at ω = 1 and its worst amplitude over 0.7 ≤ ω ≤ 1.3 with the bare structure.
:::

Predict before running: with the undamped absorber, how much does the absorber mass itself move at ω = 1?

```python type
m1, k1, c1, F = 1.0, 1.0, 0.02, 1.0
m2 = 0.05
k2 = m2 * 1.0 ** 2
ws = np.linspace(0.7, 1.3, 6001)
def amplitudes(w, c2, with_absorber=True):
    if not with_absorber:
        return abs(F / (k1 - m1 * w ** 2 + 1j * w * c1)), 0.0
    A = np.array([[k1 + k2 - m1 * w ** 2 + 1j * w * (c1 + c2), -k2 - 1j * w * c2], [-k2 - 1j * w * c2, k2 - m2 * w ** 2 + 1j * w * c2]])
    X1, X2 = np.linalg.solve(A, [F, 0.0])
    return abs(X1), abs(X2)
for label, c2, absorb in (("bare structure", 0.0, False), ("undamped absorber", 0.0, True), ("damped absorber", 0.01, True)):
    X1s = np.array([amplitudes(w, c2, absorb)[0] for w in ws])
    at1 = amplitudes(1.0, c2, absorb)
    peaks = ws[1:-1][(X1s[1:-1] > X1s[:-2]) & (X1s[1:-1] > X1s[2:])]
    print(f"{label:18s}: main mass at omega = 1: {at1[0]:7.4f}, absorber {at1[1]:6.2f}; worst {X1s.max():6.2f}; peaks at " + ", ".join(f"{p:.3f}" for p in peaks))
    plt.plot(ws, X1s, label=label)
plt.yscale("log"); plt.legend(); plt.xlabel("omega"); plt.ylabel("main mass amplitude"); plt.show()
```

```output
bare structure    : main mass at omega = 1: 50.0000, absorber   0.00; worst  50.00; peaks at 1.000
undamped absorber : main mass at omega = 1:  0.0000, absorber  20.00; worst  55.90; peaks at 0.894, 1.118
damped absorber   : main mass at omega = 1:  3.6418, absorber  18.57; worst   8.37; peaks at 0.900, 1.104
```

The bare structure resonates with amplitude 50 at ω = 1 (its damping ratio is c₁/(2√(k₁m₁)) = 0.01). With the undamped absorber the main mass's amplitude at ω = 1 drops to zero (to rounding), while the absorber swings with amplitude 20.00, exactly F/k₂, so that its spring cancels the force. But two new peaks appear, near ω = 0.894 and 1.118, and without absorber damping the worse of them reaches about 56, taller than the original resonance. With c₂ = 0.01 the main mass moves a little at ω = 1 (about 3.6), but the worst amplitude anywhere in the range falls to about 8.4, a sixth of the bare structure's peak. Real designs tune the absorber's damping to make the two peaks equal and as low as possible.

::: challenge Tuning an absorber [easy]
Write `absorber_stiffness(m2, f_hz)` returning the spring stiffness (N/m) that tunes an absorber of mass m2 (kg) to the frequency f_hz (Hz), so that √(k₂/m₂) = 2πf.
```python starter
def absorber_stiffness(m2, f_hz):
    return m2 * f_hz ** 2
```
```python solution
def absorber_stiffness(m2, f_hz):
    return m2 * (2 * math.pi * f_hz) ** 2
```
```python test
assert abs(absorber_stiffness(0.05, 1 / (2 * math.pi)) - 0.05) < 1e-12, "Tuned to omega = 1: k2 = m2."
assert abs(absorber_stiffness(2.0, 50) - 2.0 * (100 * math.pi) ** 2) < 1e-6, "A 2 kg absorber for 50 Hz mains hum."
assert abs(math.sqrt(absorber_stiffness(3.0, 7) / 3.0) / (2 * math.pi) - 7) < 1e-12, "Its natural frequency is the target."
"SUCCESS: You tuned a vibration absorber."
```
Hint: The absorber's natural angular frequency is √(k₂/m₂); set it equal to ω = 2πf and solve for k₂.
:::

## Reference: forced oscillation

- Undamped from rest: y = (cos ωt − cos ω₀t)/(ω₀² − ω²): beats with period 2π/|ω₀ − ω|; at ω = ω₀, y = t sin(ω₀t)/(2ω₀) grows linearly.
- Steady amplitude X = F/|ω₀² − ω² + 2iζω₀ω|; half-power width Δω ≈ 2ζω₀, Q = ω₀/Δω.
- Displacement peaks at ω₀√(1 − 2ζ²) (none if ζ > 1/√2); velocity and power peak at ω₀; phase lag 90° at ω₀.
- Periodic forcing resonates when any Fourier harmonic hits ω₀; a square wave has only odd harmonics.
- Tuned mass damper: √(k₂/m₂) = forcing frequency cancels the main motion there, splitting the resonance into two peaks.

As a transfer task, a footbridge has a vertical natural frequency of 2.0 Hz, mass 50,000 kg and ζ = 0.01. Walkers step at about 2 Hz, applying a roughly sinusoidal force of 280 N each. Estimate the steady amplitude with 30 walkers in step, find the Q and the half-power bandwidth in Hz, and design a tuned mass damper of 2% of the bridge's mass: its stiffness, and how far the absorber moves at 2.0 Hz. The next lesson builds better numerical solvers for all these equations: Runge–Kutta methods and how `solve_ivp` works.
