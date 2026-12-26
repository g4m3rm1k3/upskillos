# The pendulum, beyond small angles

A pendulum is the textbook example of simple harmonic motion, but only because textbooks keep the swing small. Its true equation, θ″ = −(g/L) sin θ, is nonlinear, and once the swing is large it behaves in ways no linear model can: the period depends on the amplitude, growing without limit as the swing approaches the top; a pendulum given enough speed goes over the top and spins instead of swinging; driven and damped, it can move chaotically, never repeating; and, most surprisingly, a pendulum balanced upside down can be made stable by shaking its pivot up and down quickly.

[Linear approximation](#/notebook-lab?lesson=math-linear-approximation) tested sin θ ≈ θ and found by simulation that the period grows with amplitude, roughly by the factor 1 + θ₀²/16. This lesson finds the exact period as an integral and evaluates it with a special function, maps all possible motions in the phase plane and finds the boundary between swinging and spinning, measures how the swing's shape departs from a sine wave, demonstrates chaos in the driven pendulum, and stabilises the inverted pendulum. Each needs only `solve_ivp`, energy conservation and careful measurement.

Prerequisites: [energy drift and symplectic integrators](#/notebook-lab?lesson=math-energy-and-integrators), [improper integrals](#/notebook-lab?lesson=math-improper-integrals) and [linear approximation](#/notebook-lab?lesson=math-linear-approximation). Run the demos in order: the first one imports the libraries the rest use.

## 1. The exact period

Energy is conserved: ½θ′² − (g/L)cos θ stays at its starting value −(g/L)cos θ₀ for a pendulum released from rest at θ₀. Solving for θ′ gives the speed at each angle, θ′ = √(2g/L)·√(cos θ − cos θ₀), and the time for a quarter swing is the integral of dθ/θ′ from 0 to θ₀. That integral is improper, because the speed is zero at θ₀, though it converges. The substitution sin(θ/2) = k sin φ, with k = sin(θ₀/2), removes the singularity and turns it into T = 4√(L/g)·K(k), where K(k) = ∫₀^{π/2} dφ/√(1 − k² sin²φ) is the **complete elliptic integral of the first kind**.

K(0) = π/2, which gives back the small-angle period 2π√(L/g), and K grows without limit as k → 1, that is as θ₀ → 180°: a pendulum started almost upside down hesitates near the top for a very long time. SciPy provides K as `scipy.special.ellipk`, which takes the parameter m = k² rather than k, a common source of mistakes.

::: math
\[ \tfrac12\theta'^2 - \tfrac gL\cos\theta = -\tfrac gL\cos\theta_0, \qquad T = 4\sqrt{\frac Lg}\int_0^{\pi/2}\frac{d\varphi}{\sqrt{1 - k^2\sin^2\varphi}} = 4\sqrt{\frac Lg}\,K(k),\quad k = \sin\frac{\theta_0}2 \]
In code: for a 1 m pendulum, compute the period with `ellipk` and with `quad` for amplitudes from 10° to 179°, compare with a simulation that times the swing with an event, and with the approximation T₀(1 + θ₀²/16).
:::

Predict before running: how many times the small-angle period is the period at 179°?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp, quad
from scipy.special import ellipk

g, L = 9.81, 1.0
T0 = 2 * math.pi * math.sqrt(L / g)
def simulated_period(theta0):
    cross = lambda t, s: s[0]
    cross.direction = -1
    sol = solve_ivp(lambda t, s: [s[1], -g / L * math.sin(s[0])], (0, 100), [theta0, 0.0], events=cross, rtol=1e-12, atol=1e-12)
    return 4 * sol.t_events[0][0]
print(f"small-angle period T0 = {T0:.6f} s")
for deg in (10, 45, 90, 135, 170, 179):
    th = math.radians(deg)
    k = math.sin(th / 2)
    T_ellip = 4 * math.sqrt(L / g) * ellipk(k * k)
    T_quad = 4 * math.sqrt(L / g) * quad(lambda p: 1 / math.sqrt(1 - k * k * math.sin(p) ** 2), 0, math.pi / 2)[0]
    print(f"{deg:3d} deg: ellipk {T_ellip:.6f}, quad {T_quad:.6f}, simulated {simulated_period(th):.6f}, T/T0 = {T_ellip / T0:.4f}, approximation {1 + th * th / 16:.4f}")
```

```output
small-angle period T0 = 2.006067 s
 10 deg: ellipk 2.009893, quad 2.009893, simulated 2.009893, T/T0 = 1.0019, approximation 1.0019
 45 deg: ellipk 2.086256, quad 2.086256, simulated 2.086256, T/T0 = 1.0400, approximation 1.0386
 90 deg: ellipk 2.367842, quad 2.367842, simulated 2.367842, T/T0 = 1.1803, approximation 1.1542
135 deg: ellipk 3.065165, quad 3.065165, simulated 3.065165, T/T0 = 1.5279, approximation 1.3470
170 deg: ellipk 4.893524, quad 4.893524, simulated 4.893524, T/T0 = 2.4394, approximation 1.5502
179 deg: ellipk 7.825797, quad 7.825797, simulated 7.825797, T/T0 = 3.9011, approximation 1.6100
```

The three methods agree to six decimals at every amplitude. At 10° the period is only 0.19% longer than T₀, and the approximation 1 + θ₀²/16 is excellent up to about 45°. At 90° the period is 18.0% longer (the approximation says 15.4%), at 135° it is 52.8% longer (the approximation says 34.7%), and beyond that it shoots up: 170° gives 2.44 times T₀ and 179° gives 3.90 times, while the approximation, at 1.55 and 1.61, has no idea that the period becomes infinite at 180°.

::: challenge The exact period [easy]
Write `pendulum_period(L, theta0, g=9.81)` returning the exact period of a pendulum of length L released from rest at angle theta0 (radians, 0 < theta0 < π), using `ellipk`.
```python starter
def pendulum_period(L, theta0, g=9.81):
    return 2 * math.pi * math.sqrt(L / g)
```
```python solution
def pendulum_period(L, theta0, g=9.81):
    k = math.sin(theta0 / 2)
    return 4 * math.sqrt(L / g) * ellipk(k * k)
```
```python test
assert abs(pendulum_period(1, 1e-6) - 2 * math.pi / math.sqrt(9.81)) < 1e-9, "Tiny swings give the small-angle period."
assert abs(pendulum_period(1, math.pi / 2) - simulated_period(math.pi / 2)) < 1e-8, "Matches the simulation at 90 degrees."
assert abs(pendulum_period(2, 3.0, g=1.62) / (2 * math.pi * math.sqrt(2 / 1.62)) - 2 / math.pi * ellipk(math.sin(1.5) ** 2)) < 1e-12, "On the Moon, 2 m long, from 3 rad."
"SUCCESS: You computed a pendulum's exact period."
```
Hint: SciPy's `ellipk(m)` takes m = k², with k = sin(θ₀/2). Then T = 4√(L/g)·K.
:::

## 2. Swinging or spinning: the phase portrait

Every motion of the frictionless pendulum keeps its energy E = ½θ′² − cos θ (taking g/L = 1). So the curves of constant E in the (θ, θ′) plane, the **phase portrait**, show every possible motion at once. Low energies give closed loops around θ = 0: swinging back and forth. High energies give wavy lines running across the whole picture: the pendulum goes over the top and keeps spinning. The dividing curve, at E = 1, the energy of balancing upside down, is called the **separatrix**.

Starting at the bottom with angular speed ω₀ gives E = ½ω₀² − 1, so the pendulum goes over the top exactly when ω₀ > 2 (in general 2√(g/L)). Exactly on the separatrix it climbs ever more slowly towards the top and takes infinitely long to arrive. Just below or above, the motion lingers near the top for a long time before falling back or tipping over, which is why the period in section 1 grew without limit.

::: math
\[ E = \tfrac12\theta'^2 - \cos\theta; \qquad E < 1: \text{swinging, amplitude } \arccos(-E); \qquad E > 1: \text{spinning}; \qquad \text{from the bottom: over the top iff } \omega_0 > 2 \]
In code: draw the phase portrait from energy contours, then start at the bottom with ω₀ = 1.9, 1.999, 2.001 and 2.1, and report whether each goes over the top, its largest angle, and how long it spends above 170°.
:::

Predict before running: which spends longer above 170° during its first climb, the pendulum with ω₀ = 1.999 or with 2.001?

```python type
th = np.linspace(-2 * math.pi, 2 * math.pi, 400)
om = np.linspace(-3, 3, 300)
TH, OM = np.meshgrid(th, om)
plt.contour(TH, OM, 0.5 * OM ** 2 - np.cos(TH), levels=[-0.9, -0.5, 0, 0.5, 1.5, 2.5], colors="gray")
plt.contour(TH, OM, 0.5 * OM ** 2 - np.cos(TH), levels=[1.0], colors="red")
plt.xlabel("angle (rad)"); plt.ylabel("angular velocity"); plt.show()
for w0 in (1.9, 1.999, 2.001, 2.1):
    ts = np.linspace(0, 30, 300001)
    sol = solve_ivp(lambda t, s: [s[1], -math.sin(s[0])], (0, 30), [0.0, w0], t_eval=ts, rtol=1e-12, atol=1e-12)
    theta = sol.y[0]
    first = theta[: np.argmax(theta < 0) or len(theta)] if theta.max() < math.pi else theta[theta < 2 * math.pi]
    above = np.sum((first > math.radians(170)) & (first < math.radians(190))) * (ts[1] - ts[0])
    kind = "goes over the top" if theta.max() > math.pi else f"swings back, largest angle {math.degrees(theta.max()):.2f} deg"
    print(f"omega0 = {w0}: energy {0.5 * w0 ** 2 - 1:+.4f}; {kind}; time within 10 deg of the top on the first pass {above:.2f} s")
```

```output
omega0 = 1.9: energy +0.8050; swings back, largest angle 143.61 deg; time within 10 deg of the top on the first pass 0.00 s
omega0 = 1.999: energy +0.9980; swings back, largest angle 176.38 deg; time within 10 deg of the top on the first pass 3.35 s
omega0 = 2.001: energy +1.0020; goes over the top; time within 10 deg of the top on the first pass 3.48 s
omega0 = 2.1: energy +1.2050; goes over the top; time within 10 deg of the top on the first pass 0.54 s
```

The phase portrait shows closed loops (swinging) inside the red separatrix and wavy lines (spinning) outside it. With ω₀ = 1.9 the pendulum swings to about 143° and falls back. With 1.999, just below the critical speed, it reaches about 176.4° and spends about 3.35 seconds within 10° of the top before falling back; with 2.001, just above, it creeps over the top, spending about 3.48 seconds near it, almost the same. With 2.1 it spins over in about half a second. A change of 0.1% in starting speed decides between two completely different kinds of motion.

::: challenge Swinging or spinning? [medium]
Write `swing_type(theta0, omega0, g_over_L)` that returns `("swing", amplitude)` with the largest angle in radians if the pendulum swings, or `("spin", None)` if it goes over the top, for a frictionless pendulum starting at angle theta0 with angular velocity omega0. Use the energy E = ½ω² − (g/L)cos θ compared with g/L, the energy at the top.
```python starter
def swing_type(theta0, omega0, g_over_L):
    if omega0 > 2:
        return ("spin", None)
    return ("swing", theta0)
```
```python solution
def swing_type(theta0, omega0, g_over_L):
    E = 0.5 * omega0 ** 2 - g_over_L * math.cos(theta0)
    if E >= g_over_L:
        return ("spin", None)
    return ("swing", math.acos(-E / g_over_L))
```
```python test
assert swing_type(0, 2.1, 1)[0] == "spin" and swing_type(0, 1.9, 1)[0] == "swing", "From the bottom the critical speed is 2 when g/L = 1."
_k, _a = swing_type(0, 1.9, 1)
assert abs(_a - math.acos(1 - 0.5 * 1.9 ** 2)) < 1e-12, "Amplitude from energy: arccos(-E)."
assert swing_type(0, 6.2, 9.81)[0] == "swing" and swing_type(0, 6.3, 9.81)[0] == "spin", "With g/L = 9.81 the critical speed is 2 sqrt(9.81) = 6.264: compare energies, not the number 2."
assert swing_type(math.radians(120), 0.0, 9.81) == ("swing", math.acos(math.cos(math.radians(120)))), "Released from rest: the amplitude is the starting angle."
"SUCCESS: You classified pendulum motion by its energy."
```
Hint: Compute E = ½ω₀² − (g/L)cos θ₀. The pendulum spins if E ≥ g/L. Otherwise the turning point has θ′ = 0, so −(g/L)cos θ_max = E.
:::

## 3. How far from a sine wave?

A small swing is a pure sine wave in time. A large swing is not: the pendulum moves fast through the bottom and slows near the turning points more than a sine wave would, so its graph of θ against time is flattened at the top and bottom, more like a rounded triangle. A periodic signal that is not a pure sine is a sum of sine waves at the fundamental frequency and its multiples, the **harmonics**, and the strength of the higher harmonics measures how distorted the motion is. A pendulum's swing is symmetric, so only odd harmonics appear.

The demo measures the harmonics with NumPy's fast Fourier transform, `np.fft.rfft`, applied to exactly one period of the simulated swing; a later lesson explains how it works. For clocks this distortion is not important, but in electronics and acoustics the same kind of measure, total harmonic distortion, is how the purity of an amplifier or a musical tone is described.

::: math
\[ \theta(t) = a_1\cos\omega t + a_3\cos3\omega t + a_5\cos5\omega t + \cdots, \qquad \text{distortion} = \frac{|a_3|}{|a_1|} \]
In code: for amplitudes 10°, 60°, 120° and 170°, simulate one exact period sampled at 512 points, take the FFT, and print the ratios of the 3rd and 5th harmonics to the fundamental and the size of the 2nd.
:::

Predict before running: for a 60° swing, roughly how large is the third harmonic compared with the fundamental?

```python type
for deg in (10, 60, 120, 170):
    th0 = math.radians(deg)
    T = 4 * math.sqrt(L / g) * ellipk(math.sin(th0 / 2) ** 2)
    ts = np.linspace(0, T, 512, endpoint=False)
    theta = solve_ivp(lambda t, s: [s[1], -g / L * math.sin(s[0])], (0, T), [th0, 0.0], t_eval=ts, rtol=1e-12, atol=1e-12).y[0]
    c = np.abs(np.fft.rfft(theta)) / 256
    print(f"{deg:3d} deg: fundamental {math.degrees(c[1]):7.3f} deg; a3/a1 = {c[3] / c[1]:.5f}, a5/a1 = {c[5] / c[1]:.6f}; even harmonic a2/a1 = {c[2] / c[1]:.1e}")
```

```output
 10 deg: fundamental  10.002 deg; a3/a1 = 0.00016, a5/a1 = 0.000000; even harmonic a2/a1 = 1.4e-12
 60 deg: fundamental  60.364 deg; a3/a1 = 0.00610, a5/a1 = 0.000066; even harmonic a2/a1 = 6.2e-13
120 deg: fundamental 123.651 deg; a3/a1 = 0.03103, a5/a1 = 0.001598; even harmonic a2/a1 = 5.5e-13
170 deg: fundamental 188.560 deg; a3/a1 = 0.11458, a5/a1 = 0.019282; even harmonic a2/a1 = 1.1e-11
```

At 10° the third harmonic is only 0.016% of the fundamental: a nearly perfect sine wave. At 60° it is about 0.6%, at 120° about 3.1%, and at 170° about 11.5%, with the fifth harmonic also noticeable at 1.9%: the swing is far from sinusoidal. The even harmonics are zero to rounding error, as the symmetry predicts. The fundamental's amplitude is slightly larger than the swing amplitude, because the flattened shape needs a little more of the fundamental to fill it.

## 4. The driven pendulum and chaos

Add friction and a periodic push, θ″ + θ′/q + sin θ = A cos(ω_d t), and the pendulum can behave in a way no linear system can: **chaotically**. For some settings of the drive, the motion never settles into a repeating pattern, and two runs that start almost identically drift apart until they are completely unrelated. The separation grows roughly exponentially, like δ₀e^{λt}, and the growth rate λ is called the **Lyapunov exponent**. A positive λ means that any error in the starting state, however small, is magnified until prediction becomes impossible.

This is the same sensitivity that limits weather forecasts to about two weeks. It is not randomness: the equation is completely deterministic, and with exact starting values the future would be exactly determined. But the starting values are never exact, and chaos turns tiny uncertainty into total uncertainty in a predictable amount of time. For other settings of the drive, the same pendulum settles into a regular, repeating motion, and nearby runs converge instead of diverging.

::: math
\[ \theta'' + \frac{\theta'}{q} + \sin\theta = A\cos(\omega_d t), \qquad |\delta(t)| \approx |\delta_0|\,e^{\lambda t} \;\Rightarrow\; \lambda \approx \frac{\ln|\delta(t_2)| - \ln|\delta(t_1)|}{t_2 - t_1} \]
In code: with q = 2 and ω_d = 2/3, run two pendulums starting 10⁻⁸ rad apart, for drive strengths A = 0.9 and A = 1.5; print their separation at several times up to t = 300, and estimate λ from the chaotic case by fitting the growth after t = 50 up to the moment the separation reaches 10⁻².
:::

Predict before running: in the chaotic case, roughly how long does a 10⁻⁸ difference take to grow to about 1 radian?

```python type
def driven(A, theta0, T=300):
    ts = np.linspace(0, T, 3001)
    rhs = lambda t, s: [s[1], -s[1] / 2 - math.sin(s[0]) + A * math.cos(2 * t / 3)]
    return ts, solve_ivp(rhs, (0, T), [theta0, 0.0], t_eval=ts, rtol=1e-12, atol=1e-12).y[0]
results = {}
for A in (0.9, 1.5):
    ts, a = driven(A, 0.2)
    _, b = driven(A, 0.2 + 1e-8)
    sep = np.abs(a - b)
    results[A] = (ts, sep)
    print(f"A = {A}: separation at t = 0, 50, 100, 150, 200, 250, 300: " + ", ".join(f"{sep[i]:.1e}" for i in (0, 500, 1000, 1500, 2000, 2500, 3000)))
ts, sep = results[1.5]
stop_i = int(np.argmax(sep >= 1e-2)) if (sep >= 1e-2).any() else len(ts)
window = (ts > 50) & (np.arange(len(ts)) < stop_i)
slope = np.polyfit(ts[window], np.log(sep[window]), 1)[0]
print(f"estimated Lyapunov exponent for A = 1.5: {slope:.3f} per unit time; growth from 1e-8 to 1 takes about {math.log(1e8) / slope:.0f} time units")
plt.semilogy(results[0.9][0], results[0.9][1] + 1e-16, label="A = 0.9"); plt.semilogy(ts, sep + 1e-16, label="A = 1.5"); plt.legend(); plt.xlabel("t"); plt.ylabel("separation"); plt.show()
```

```output
A = 0.9: separation at t = 0, 50, 100, 150, 200, 250, 300: 1.0e-08, 1.7e-13, 4.7e-15, 2.7e-15, 8.9e-16, 1.0e-14, 9.3e-15
A = 1.5: separation at t = 0, 50, 100, 150, 200, 250, 300: 1.0e-08, 7.5e-09, 7.0e-07, 4.8e-06, 4.5e-03, 3.8e+00, 3.2e+01
estimated Lyapunov exponent for A = 1.5: 0.080 per unit time; growth from 1e-8 to 1 takes about 229 time units
```

With A = 0.9 the separation shrinks from 10⁻⁸ to about 10⁻¹⁵, the level of rounding, and stays there: the motion settles into a regular cycle, and the two runs become indistinguishable. With A = 1.5 the separation hardly changes for the first 50 time units, then grows roughly exponentially, with ups and downs: 7 × 10⁻⁷ at t = 100, 4.5 × 10⁻³ at t = 200 and about 4 radians at t = 250, after which the two pendulums move completely differently, their angles unrelated (the separation of 32 rad at t = 300 means one has spun several more turns than the other). The fitted Lyapunov exponent is about 0.08 per unit time, so each 10-fold improvement in measuring the starting angle buys only about ln 10/0.08 ≈ 29 more time units of prediction.

::: challenge Estimating the Lyapunov exponent [medium]
Write `lyapunov(ts, seps, lo=1e-7, hi=1e-2)` that fits a straight line to log(separation) against time, using only the points where lo < separation < hi, and returns its slope.
```python starter
def lyapunov(ts, seps, lo=1e-7, hi=1e-2):
    return (seps[-1] - seps[0]) / (ts[-1] - ts[0])
```
```python solution
def lyapunov(ts, seps, lo=1e-7, hi=1e-2):
    ts, seps = np.asarray(ts, float), np.asarray(seps, float)
    keep = (seps > lo) & (seps < hi)
    return np.polyfit(ts[keep], np.log(seps[keep]), 1)[0]
```
```python test
_t = np.linspace(0, 100, 1001)
_s = 1e-9 * np.exp(0.3 * _t)
assert abs(lyapunov(_t, np.minimum(_s, 1.0)) - 0.3) < 1e-9, "Pure exponential growth with saturation at 1: the slope of the growing part."
_s2 = 1e-6 * np.exp(-0.05 * _t)
assert lyapunov(_t, _s2, lo=1e-9, hi=1e-5) < 0, "Converging runs have a negative exponent."
"SUCCESS: You measured the rate at which nearby states separate."
```
Hint: Select with a Boolean mask, then `np.polyfit(t, np.log(sep), 1)` returns (slope, intercept).
:::

## 5. Balancing upside down by shaking

An upside-down pendulum falls: near θ = π, the equation becomes ψ″ = +(g/L)ψ for the small tilt ψ = θ − π, whose solutions grow exponentially. Yet in 1951 Pyotr Kapitsa showed that shaking the pivot up and down fast enough makes the upside-down position stable. With the pivot moving as a cos ωt, the pendulum feels an effective gravity g − aω² cos ωt that switches sign rapidly. Averaging over the fast shaking leaves a net restoring effect when a²ω² > 2gL: the pendulum wobbles about the vertical instead of falling.

The same averaging idea explains how ion traps hold single atoms with rapidly oscillating electric fields, a technique that won a Nobel Prize, and it is a striking example of a nonlinear effect: the shaking averages to zero, yet its effect does not. The demo shakes a 1 m pendulum by 5 cm at 50 Hz, comfortably above the threshold, and compares it with an unshaken one.

::: math
\[ \theta'' = -\frac{g - a\omega^2\cos\omega t}{L}\,\sin\theta, \qquad \text{inverted position stable when } a^2\omega^2 > 2gL \]
In code: start both pendulums 0.1 rad from upside down, with and without shaking (a = 0.05 m, 50 Hz), check the threshold, and report the largest tilt from vertical during 5 seconds.
:::

Predict before running: for a = 5 cm, what is the lowest shaking frequency in Hz that keeps the 1 m pendulum upright?

```python type
a_p, f_p = 0.05, 50.0
w_p = 2 * math.pi * f_p
print(f"a^2 w^2 = {a_p ** 2 * w_p ** 2:.1f} versus 2 g L = {2 * g * L:.1f}; threshold frequency {math.sqrt(2 * g * L) / a_p / (2 * math.pi):.1f} Hz")
for shake in (0.0, a_p):
    rhs = lambda t, s: [s[1], -(g - shake * w_p ** 2 * math.cos(w_p * t)) / L * math.sin(s[0])]
    stop = lambda t, s: abs(s[0] - math.pi) - 1.5
    stop.terminal = True
    sol = solve_ivp(rhs, (0, 5), [math.pi - 0.1, 0.0], events=stop, rtol=1e-9, atol=1e-11, max_step=2e-4)
    tilt = np.abs(sol.y[0] - math.pi)
    fate = f"fell past 1.5 rad at t = {sol.t_events[0][0]:.2f} s" if len(sol.t_events[0]) else f"stayed up for 5 s, largest tilt {tilt.max():.3f} rad"
    print(f"shaking amplitude {shake * 100:.0f} cm: {fate}")
```

```output
a^2 w^2 = 246.7 versus 2 g L = 19.6; threshold frequency 14.1 Hz
shaking amplitude 0 cm: fell past 1.5 rad at t = 1.10 s
shaking amplitude 5 cm: stayed up for 5 s, largest tilt 0.100 rad
```

The shaking strength a²ω² ≈ 247 is more than twelve times the threshold 2gL ≈ 19.6, which would be reached at about 14 Hz. The unshaken pendulum falls past 1.5 rad from vertical in under a second and a half. The shaken one stays up for the full 5 seconds, wobbling slowly about the vertical with its tilt never exceeding about its starting 0.1 rad: shaking alone has turned an unstable balance into a stable one.

## Reference: the pendulum

- Exact period T = 4√(L/g)·K(k), k = sin(θ₀/2); SciPy's `ellipk` takes m = k². T → ∞ as θ₀ → 180°.
- Energy E = ½θ′² − (g/L)cos θ; E < g/L swings with amplitude arccos(−EL/g), E > g/L spins; separatrix at E = g/L; from the bottom, critical speed 2√(g/L).
- Large swings are flattened sine waves with odd harmonics only.
- Driven damped pendulum θ″ + θ′/q + sin θ = A cos ω_d t: regular for some A, chaotic for others; Lyapunov exponent from the slope of log separation.
- Kapitsa pendulum: a pivot shaken as a cos ωt stabilises the inverted position when a²ω² > 2gL.

As a transfer task, a playground swing is 2.5 m long. Find the angular speed at the bottom needed to reach 90°, and the period of that swing compared with a small one. Then find the angular speed needed to go all the way over the top, and simulate a speed 1% less than that to measure how long the rider hangs near the top. The next lesson adds air resistance to falling and thrown objects: drag and terminal velocity.
