# Damping

Pluck a guitar string and it rings for seconds; tap a wooden table and the sound dies at once. Push down on a car's corner and it should rise back and stop, not bounce. An analogue meter's needle should swing to the reading quickly without wobbling around it. All of this is **damping**: the processes that take energy out of a vibration. [The spring–mass system](#/notebook-lab?lesson=math-the-spring-mass-system) introduced the damping ratio ζ, the three regimes (underdamped, critically damped, overdamped) and the logarithmic decrement for measuring ζ from a recording. This lesson goes underneath those results and beyond them.

It starts with energy: damping is the rate at which a system loses energy, and that view explains the quality factor engineers use for everything from bells to radio circuits. It then follows the characteristic roots as damping increases, showing why heavy damping makes a system *slower* to settle, and finds the damping ratio that settles fastest, which is not critical damping. It compares three physically different kinds of damping, viscous, dry friction and air drag, which leave different fingerprints in a decaying signal. Finally it turns damping negative, which makes a system oscillate on its own: the mechanism behind violin strings, squealing brakes and the heartbeat.

Prerequisites: [second-order linear equations](#/notebook-lab?lesson=math-second-order-linear) and [the spring–mass system](#/notebook-lab?lesson=math-the-spring-mass-system). Run the demos in order: the first one imports the libraries the rest use.

## 1. Damping drains energy

For mx″ + cx′ + kx = 0, the energy E = ½mv² + ½kx² is kinetic plus spring energy. Differentiate it and use the equation: E′ = mvv′ + kxv = v(mx″ + kx) = v(−cv) = −cv². So energy always decreases, at a rate proportional to the square of the speed, and it is lost fastest when the mass moves fastest, as it passes through the middle. Without damping (c = 0), energy is conserved and the oscillation never dies.

Over one cycle of a lightly damped oscillation, the amplitude shrinks by the factor e^{−2πζ/√(1 − ζ²)}, so the energy, proportional to amplitude squared, shrinks by the square of that. Engineers summarise this with the **quality factor** Q = 1/(2ζ): roughly, a system rings for about Q/π cycles before its amplitude falls by a factor of e. A tuning fork has a Q in the thousands, a car suspension about 1, and a radio's tuning circuit is designed by choosing its Q.

::: math
\[ E = \tfrac12 m v^2 + \tfrac12 k x^2, \qquad E' = -c\,v^2, \qquad \frac{E_{n+1}}{E_n} = e^{-4\pi\zeta/\sqrt{1 - \zeta^2}}, \qquad Q = \frac{1}{2\zeta} \]
In code: simulate m = 1, k = 1 and ζ = 0.05 from x = 1 at rest, check that the energy lost over the first 10 seconds equals the integral of cv², and compare the energy ratio between successive peaks with the formula.
:::

Predict before running: with ζ = 0.05 (Q = 10), roughly what fraction of its energy does the oscillator lose each cycle?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp, quad

m, k, zeta = 1.0, 1.0, 0.05
c = 2 * zeta * math.sqrt(k * m)
f = lambda t, s: [s[1], (-c * s[1] - k * s[0]) / m]
sol = solve_ivp(f, (0, 60), [1.0, 0.0], dense_output=True, rtol=1e-11, atol=1e-12)
energy = lambda t: 0.5 * m * sol.sol(t)[1] ** 2 + 0.5 * k * sol.sol(t)[0] ** 2
lost = energy(0) - energy(10)
dissipated = quad(lambda t: c * sol.sol(t)[1] ** 2, 0, 10, limit=200)[0]
print(f"energy lost in 10 s: {lost:.8f}; integral of c v^2: {dissipated:.8f}")
ts = np.linspace(0, 60, 600001)
x = sol.sol(ts)[0]
peaks = ts[1:-1][(x[1:-1] > x[:-2]) & (x[1:-1] > x[2:])]
E_peaks = np.array([energy(tp) for tp in peaks[:5]])
print("energy ratios between successive peaks:", np.round(E_peaks[1:] / E_peaks[:-1], 5))
print(f"formula: {math.exp(-4 * math.pi * zeta / math.sqrt(1 - zeta ** 2)):.5f}; Q = {1 / (2 * zeta):.0f}")
```

```output
energy lost in 10 s: 0.30748764; integral of c v^2: 0.30748764
energy ratios between successive peaks: [0.53307 0.53307 0.53307 0.53307]
formula: 0.53307; Q = 10
```

The energy lost and the integral of cv² agree to eight digits, confirming E′ = −cv². Each cycle the energy falls by the factor 0.53307, exactly as predicted, so the oscillator loses about 47% of its energy per cycle, even though Q = 10 sounds lightly damped. Amplitude falls more gently, by √0.533 ≈ 0.73 per cycle, and takes about Q/π ≈ 3.2 cycles to fall by a factor of e.

::: challenge Energy lost per cycle [easy]
Write `energy_lost_per_cycle(zeta)` returning the fraction of its energy (between 0 and 1) that an underdamped oscillator with damping ratio ζ < 1 loses in one cycle.
```python starter
def energy_lost_per_cycle(zeta):
    return 2 * math.pi * zeta
```
```python solution
def energy_lost_per_cycle(zeta):
    return 1 - math.exp(-4 * math.pi * zeta / math.sqrt(1 - zeta * zeta))
```
```python test
assert abs(energy_lost_per_cycle(0.05) - (1 - 0.53307)) < 1e-4, "Q = 10 loses about 47% per cycle."
assert abs(energy_lost_per_cycle(0.001) - 0.012489) < 1e-5, "A high-Q oscillator loses about 4 pi zeta per cycle."
assert 0.99 < energy_lost_per_cycle(0.4) < 1, "Heavy damping: almost all the energy goes in one cycle, never more than all of it."
"SUCCESS: You related damping ratio to energy loss."
```
Hint: The amplitude ratio per cycle is e^{−2πζ/√(1 − ζ²)}; energy goes with amplitude squared, and the fraction lost is one minus the energy ratio.
:::

## 2. Roots on a circle, and why heavy damping is slow

With x″ + 2ζω_nx′ + ω_n²x = 0, the characteristic roots are λ = ω_n(−ζ ± √(ζ² − 1)). For ζ < 1 they are complex, −ζω_n ± iω_n√(1 − ζ²), and both have modulus exactly ω_n: as damping increases, the roots slide along a circle of radius ω_n towards the real axis, decaying faster and oscillating more slowly. At ζ = 1 they meet at −ω_n. For ζ > 1 they split along the real axis, one moving left towards −∞ and the other moving right towards 0.

The slower root decides how long the motion lasts. For ζ > 1 it is −ω_n(ζ − √(ζ² − 1)) ≈ −ω_n/(2ζ) for large ζ, which approaches zero. A heavily damped system does not snap back; it creeps, like a door closer set too stiff or a spoon pulled through honey. So the decay rate rises with ζ up to critical damping and then falls again: critical damping gives the fastest decay rate.

::: math
\[ \lambda = \omega_n\big(-\zeta \pm \sqrt{\zeta^2 - 1}\big); \qquad \zeta < 1: |\lambda| = \omega_n; \qquad \text{slowest decay rate } \sigma = \begin{cases} \zeta\omega_n & \zeta \le 1 \\ \omega_n\big(\zeta - \sqrt{\zeta^2 - 1}\big) & \zeta > 1 \end{cases} \]
In code: for ω_n = 1, tabulate the roots, their modulus and the slowest decay rate for several ζ, and plot the path of the roots in the complex plane as ζ goes from 0 to 3.
:::

Predict before running: with ζ = 5, how long does it take the slowest part of the motion to fall by a factor of e?

```python type
print(" zeta   roots                          |roots|        slowest decay rate   e-folding time")
for z in (0.1, 0.5, 0.9, 1.0, 1.5, 2.0, 5.0):
    roots = np.roots([1, 2 * z, 1])
    sigma = -max(roots.real)
    print(f"{z:5.1f}   {roots[0]:.3f}, {roots[1]:.3f}   {abs(roots[0]):.3f}, {abs(roots[1]):.3f}   {sigma:10.4f}        {1 / sigma:8.2f}")
zs = np.linspace(0, 3, 601)
path = np.array([np.roots([1, 2 * z, 1]) for z in zs])
plt.plot(path.real, path.imag, ".", ms=2); plt.axis("equal"); plt.xlabel("real part (decay)"); plt.ylabel("imaginary part (frequency)"); plt.show()
```

```output
 zeta   roots                          |roots|        slowest decay rate   e-folding time
  0.1   -0.100+0.995j, -0.100-0.995j   1.000, 1.000       0.1000           10.00
  0.5   -0.500+0.866j, -0.500-0.866j   1.000, 1.000       0.5000            2.00
  0.9   -0.900+0.436j, -0.900-0.436j   1.000, 1.000       0.9000            1.11
  1.0   -1.000, -1.000   1.000, 1.000       1.0000            1.00
  1.5   -2.618, -0.382   2.618, 0.382       0.3820            2.62
  2.0   -3.732, -0.268   3.732, 0.268       0.2679            3.73
  5.0   -9.899, -0.101   9.899, 0.101       0.1010            9.90
```

For ζ = 0.1, 0.5 and 0.9 both roots have modulus 1, sitting on the circle, with decay rates 0.1, 0.5 and 0.9. At ζ = 1 the double root −1 gives the fastest decay, an e-folding time of 1. Beyond that the slow root retreats: at ζ = 2 the decay rate is 0.268 and the e-folding time 3.73, and at ζ = 5 the rate is only 0.101, an e-folding time of about 9.9, ten times slower than critical. The plot shows the semicircle and the split along the real axis.

::: challenge The slowest decay rate [medium]
Write `slowest_decay(zeta, wn)` returning the decay rate σ of the slowest part of the free motion of x″ + 2ζω_nx′ + ω_n²x = 0, for any ζ > 0, so that the motion fades like e^{−σt}.
```python starter
def slowest_decay(zeta, wn):
    return zeta * wn
```
```python solution
def slowest_decay(zeta, wn):
    if zeta <= 1:
        return zeta * wn
    return wn * (zeta - math.sqrt(zeta * zeta - 1))
```
```python test
assert abs(slowest_decay(0.3, 2) - 0.6) < 1e-12, "Underdamped: the envelope decays at zeta * omega_n."
assert abs(slowest_decay(1, 2) - 2) < 1e-12, "Critical: decay rate omega_n."
assert abs(slowest_decay(5, 1) - (5 - math.sqrt(24))) < 1e-12, "Overdamped: the slow root sets the pace."
assert slowest_decay(5, 1) < slowest_decay(1, 1), "Heavier damping makes the motion slower, not faster."
"SUCCESS: You found how fast a damped system settles."
```
Hint: Above critical damping the roots are real, ω_n(−ζ ± √(ζ² − 1)); the one closer to zero, with the + sign, decays slowest.
:::

## 3. Settling fastest is not critical damping

Critical damping has the fastest decay *rate*, but designers usually care about something else: how long until the motion stays within a small band, say 2% of the starting displacement, the **settling time**. An underdamped system overshoots, but if its overshoot is already smaller than the band, it may settle before the critically damped one, which approaches slowly from one side because of its t·e^{−ω_nt} term.

Scanning ζ shows the best value is a little below 1. This is why measuring instruments, such as analogue meters, seismometers and many control systems, are designed with ζ around 0.7: the needle overshoots by a few percent but reads correctly sooner. For the same reason, car suspensions are set well below critical damping: a small overshoot is the price of a quick, firm response.

::: math
\[ T_s(\zeta) = \min\{\,T : |x(t)| \le 0.02\,|x(0)| \text{ for all } t \ge T\,\}, \qquad x'' + 2\zeta x' + x = 0,\ x(0) = 1,\ x'(0) = 0 \]
In code: compute the 2% settling time for ζ from 0.3 to 1.5 by simulation, find the best ζ, and compare the settling times and overshoots at ζ = 0.5, the best value, and 1.
:::

Predict before running: is the critically damped system's settling time shorter or longer than at ζ = 0.7?

```python type
def settling_time(z, band=0.02, T=40):
    ts = np.linspace(0, T, 40001)
    x = solve_ivp(lambda t, s: [s[1], -2 * z * s[1] - s[0]], (0, T), [1.0, 0.0], t_eval=ts, rtol=1e-10, atol=1e-12).y[0]
    outside = np.nonzero(np.abs(x) > band)[0]
    return ts[outside[-1] + 1], max(0.0, -x.min())
zs = np.arange(0.30, 1.501, 0.005)
times = [settling_time(z)[0] for z in zs]
best = zs[int(np.argmin(times))]
print(f"best zeta = {best:.3f}, settling time {min(times):.3f}")
for z in (0.5, 0.7, best, 1.0, 1.5):
    Ts, over = settling_time(z)
    print(f"zeta = {z:.3f}: settling time {Ts:6.3f}, overshoot {100 * over:5.2f}%")
zs5 = np.arange(0.40, 1.001, 0.005)
best5 = zs5[int(np.argmin([settling_time(z, band=0.05)[0] for z in zs5]))]
print(f"with a 5% band instead, the best zeta is {best5:.3f}")
plt.plot(zs, times); plt.xlabel("damping ratio"); plt.ylabel("2% settling time"); plt.show()
```

```output
best zeta = 0.780, settling time 3.605
zeta = 0.500: settling time  8.077, overshoot 16.30%
zeta = 0.700: settling time  5.979, overshoot  4.60%
zeta = 0.780: settling time  3.605, overshoot  1.99%
zeta = 1.000: settling time  5.834, overshoot  0.00%
zeta = 1.500: settling time 10.655, overshoot  0.00%
with a 5% band instead, the best zeta is 0.695
```

The fastest settling comes at ζ ≈ 0.78, in about 3.61 time units (with ω_n = 1), with an overshoot of 1.99%, just inside the band. Critical damping takes 5.83, over 60% longer, with no overshoot. At ζ = 0.7 the overshoot of 4.6% pokes out of the 2% band, so it settles at 5.98, slightly later than critical damping; but with a looser 5% band the best value moves down to about ζ = 0.695, which is where the instrument designers' 0.7 comes from: the best damping depends on how close counts as settled. At ζ = 0.5 the 16% overshoot keeps leaving the band, taking 8.08, and at ζ = 1.5 the slow creep stretches the settling time to 10.66. The plot is jagged because each extra overshoot that leaves the band adds a whole half-cycle.

## 4. Three kinds of damping and their fingerprints

The equation x″ + 2ζx′ + x = 0 assumes **viscous damping**: a resisting force proportional to speed, as in an oil-filled damper or slow motion through a fluid. Two other kinds are common. **Dry friction**, also called Coulomb damping, has a force of constant size opposing the motion, as when a block slides on a table. **Quadratic drag** has a force proportional to speed squared, as for motion through air at moderate speeds. All three make oscillations decay, but each in its own pattern.

The fingerprints show in the successive peak heights A₀, A₁, A₂, …. Viscous damping removes a fixed *fraction* each half-cycle, so the ratios Aₙ₊₁/Aₙ are constant and the peaks decay exponentially, never quite reaching zero. Dry friction removes a fixed *amount* each half-cycle, 2μ for friction force μ, so the differences are constant; the peaks fall in a straight line, and the mass stops completely, in finite time, once a peak lands inside the band |x| ≤ μ where the spring cannot overcome friction. Quadratic drag removes a lot when the amplitude is large and very little when it is small; the reciprocals 1/Aₙ grow by a constant amount, so the decay is like 1/n, slow at the end.

::: math
\[ x'' + x = \begin{cases} -2\zeta x' & \text{viscous: } A_{n+1}/A_n \text{ constant} \\ -\mu\,\operatorname{sign}(x') & \text{dry friction: } A_n - A_{n+1} = 2\mu \\ -\kappa\,x'|x'| & \text{quadratic: } 1/A_{n+1} - 1/A_n \approx \tfrac43\kappa \end{cases} \]
In code: simulate each kind from x = 1 at rest one half-cycle at a time, stopping each half-cycle when the velocity returns to zero, and print the peaks, their ratios, differences and reciprocal differences.
:::

Predict before running: for dry friction with μ = 0.06, how many half-cycles happen before the mass sticks?

```python type
def half_cycle_peaks(force, n=10):
    t0, x0, peaks = 0.0, 1.0, [1.0]
    for _ in range(n):
        d = -np.sign(x0)
        if force == "dry" and abs(x0) <= 0.06:
            break
        rhs = {"viscous": lambda t, s: [s[1], -s[0] - 0.1 * s[1]],
               "dry": lambda t, s: [s[1], -s[0] - 0.06 * d],
               "quadratic": lambda t, s: [s[1], -s[0] - 0.2 * s[1] * abs(s[1])]}[force]
        stop = lambda t, s: s[1]
        stop.terminal, stop.direction = True, -d
        sol = solve_ivp(rhs, (t0, t0 + 10), [x0, 0.0], events=stop, rtol=1e-11, atol=1e-12)
        t0, x0 = sol.t_events[0][0], sol.y_events[0][0][0]
        peaks.append(x0)
    return np.abs(peaks)
for force in ("viscous", "dry", "quadratic"):
    A = half_cycle_peaks(force)
    print(f"{force:9s} peaks       ", np.round(A, 4))
    print("          ratios      ", np.round(A[1:] / A[:-1], 4))
    print("          differences ", np.round(A[:-1] - A[1:], 4))
    print("          1/A steps   ", np.round(1 / A[1:] - 1 / A[:-1], 4))
```

```output
viscous   peaks        [1.     0.8545 0.7301 0.6239 0.5331 0.4555 0.3892 0.3326 0.2842 0.2428
 0.2075]
          ratios       [0.8545 0.8545 0.8545 0.8545 0.8545 0.8545 0.8545 0.8545 0.8545 0.8545]
          differences  [0.1455 0.1244 0.1063 0.0908 0.0776 0.0663 0.0566 0.0484 0.0414 0.0353]
          1/A steps    [0.1703 0.1993 0.2333 0.273  0.3195 0.3739 0.4376 0.5121 0.5994 0.7015]
dry       peaks        [1.   0.88 0.76 0.64 0.52 0.4  0.28 0.16 0.04]
          ratios       [0.88   0.8636 0.8421 0.8125 0.7692 0.7    0.5714 0.25  ]
          differences  [0.12 0.12 0.12 0.12 0.12 0.12 0.12 0.12]
          1/A steps    [ 0.1364  0.1794  0.2467  0.3606  0.5769  1.0714  2.6786 18.75  ]
quadratic peaks        [1.     0.7885 0.6511 0.5546 0.483  0.4278 0.384  0.3483 0.3187 0.2937
 0.2723]
          ratios       [0.7885 0.8257 0.8517 0.871  0.8857 0.8975 0.907  0.915  0.9216 0.9273]
          differences  [0.2115 0.1374 0.0965 0.0716 0.0552 0.0439 0.0357 0.0296 0.025  0.0213]
          1/A steps    [0.2682 0.2676 0.2674 0.2672 0.2671 0.267  0.2669 0.2669 0.2668 0.2668]
```

For viscous damping the ratios are all 0.8546, while the differences shrink: exponential decay. For dry friction the differences are all exactly 0.12, twice the friction μ, while the ratios fall; after eight half-cycles the peak is 0.04, inside the sticking band of 0.06, so the mass stops for good, off-centre. For quadratic drag the steps in 1/A are nearly constant, from 0.2682 at the start to 0.2668 at the end, close to 4κ/3 ≈ 0.267, so the decay is like 1/n: fast at first, then lingering. Given a recording of an unknown system, these three columns reveal which kind of damping is at work.

::: challenge Which kind of damping? [medium]
Write `damping_kind(peaks)` that takes a list of successive half-cycle peak heights (all positive and decreasing) and returns `"viscous"`, `"dry"` or `"quadratic"`, according to which is most nearly constant: the ratios Aₙ₊₁/Aₙ, the differences Aₙ − Aₙ₊₁, or the steps 1/Aₙ₊₁ − 1/Aₙ. Compare them by their relative spread: standard deviation divided by mean.
```python starter
def damping_kind(peaks):
    return "viscous"
```
```python solution
def damping_kind(peaks):
    A = np.asarray(peaks, float)
    spread = lambda v: np.std(v) / abs(np.mean(v))
    scores = {"viscous": spread(A[1:] / A[:-1]),
              "dry": spread(A[:-1] - A[1:]),
              "quadratic": spread(1 / A[1:] - 1 / A[:-1])}
    return min(scores, key=scores.get)
```
```python test
assert damping_kind([1 * 0.8 ** _n for _n in range(8)]) == "viscous", "Constant ratio: viscous."
assert damping_kind([1 - 0.1 * _n for _n in range(8)]) == "dry", "Constant difference: dry friction."
assert damping_kind([1 / (1 + 0.3 * _n) for _n in range(8)]) == "quadratic", "Constant step in 1/A: quadratic drag."
assert damping_kind(half_cycle_peaks("dry")) == "dry" and damping_kind(half_cycle_peaks("quadratic")) == "quadratic", "Works on the simulated peaks too."
"SUCCESS: You identified damping from its fingerprint."
```
Hint: Compute the three sequences with NumPy slicing, A[1:] and A[:-1], then pick the one with the smallest std/mean.
:::

## 5. Negative damping: oscillations that start themselves

If the damping coefficient were negative, E′ = −cv² would be positive: the system would gain energy and its oscillations would grow. Pure negative damping grows without limit, but many real systems have damping that is negative for small motions and positive for large ones. A violin bow pulls the string along by friction that weakens as the sliding speed rises; a squealing brake does the same. The **van der Pol equation**, x″ − ε(1 − x²)x′ + x = 0, is the classic model: the damping coefficient −ε(1 − x²) is negative when |x| < 1 and positive when |x| > 1.

Small oscillations grow, large ones shrink, and every starting point except exact rest ends on the same oscillation, a **limit cycle**, whose amplitude is decided by the system itself rather than by how it was started. That is the defining feature of self-sustained oscillators: clocks, heartbeats, electronic oscillators and the hum of power lines in the wind. For small ε, averaging the energy gained and lost over one cycle shows the amplitude settles at 2.

::: math
\[ x'' - \varepsilon(1 - x^2)\,x' + x = 0, \qquad E' = \varepsilon(1 - x^2)\,v^2 \;\Rightarrow\; \text{over one cycle of } x = a\cos t:\ \overline{E'} \propto \frac{a^2}{2}\Big(1 - \frac{a^2}{4}\Big) = 0 \text{ at } a = 2 \]
In code: simulate the van der Pol equation with ε = 0.3 from x = 0.1 and from x = 4, and print the peak heights over time; then try ε = 3 and look at the shape.
:::

Predict before running: starting from x = 0.1 and from x = 4, do the two oscillations end with the same amplitude?

```python type
def vdp(eps, x0, T=80):
    ts = np.linspace(0, T, 80001)
    x = solve_ivp(lambda t, s: [s[1], eps * (1 - s[0] ** 2) * s[1] - s[0]], (0, T), [x0, 0.0], t_eval=ts, rtol=1e-10, atol=1e-12).y[0]
    pk = (x[1:-1] > x[:-2]) & (x[1:-1] > x[2:])
    return ts, x, ts[1:-1][pk], x[1:-1][pk]
for x0 in (0.1, 4.0):
    ts, x, tp, xp = vdp(0.3, x0)
    print(f"eps 0.3, start {x0}: peaks at t ~ " + ", ".join(f"{a:.0f}" for a in tp[[0, 2, 5, 10, -1]]) + " -> heights " + ", ".join(f"{b:.3f}" for b in xp[[0, 2, 5, 10, -1]]))
    plt.plot(ts, x, label=f"start {x0}")
ts, x, tp, xp = vdp(3.0, 0.1)
print(f"eps 3: final peak height {xp[-1]:.3f}, period {np.mean(np.diff(tp[-5:])):.3f} (2 pi = {2 * math.pi:.3f})")
plt.plot(ts, x, label="eps 3"); plt.legend(); plt.xlabel("t"); plt.show()
```

```output
eps 0.3, start 0.1: peaks at t ~ 6, 19, 38, 69, 76 -> heights 0.257, 1.292, 1.996, 2.001, 2.001
eps 0.3, start 4.0: peaks at t ~ 8, 20, 39, 71, 77 -> heights 2.082, 2.003, 2.001, 2.001, 2.001
eps 3: final peak height 2.023, period 8.859 (2 pi = 6.283)
```

Both runs with ε = 0.3 end on the same oscillation: the one starting at 0.1 grows and the one starting at 4 shrinks, and both settle at a peak height of about 2.00, as the energy balance predicts. With ε = 3 the limit cycle is still there, peak height about 2.02, but its shape changes completely: slow drifts and sudden jumps, a **relaxation oscillation**, and its period stretches to about 8.9 instead of 2π ≈ 6.28. The plot shows all three.

## Reference: damping

- E = ½mv² + ½kx², E′ = −cv²; energy per cycle falls by e^{−4πζ/√(1 − ζ²)}; Q = 1/(2ζ).
- Roots ω_n(−ζ ± √(ζ² − 1)): on the circle |λ| = ω_n for ζ < 1; the slow root ≈ −ω_n/(2ζ) for heavy damping.
- Fastest decay rate at ζ = 1; fastest 2% settling at ζ ≈ 0.78, with a 2% overshoot; instruments use ζ ≈ 0.7.
- Viscous: constant peak ratio; dry friction: constant difference 2μ, stops in finite time; quadratic: constant step in 1/A.
- Negative damping pumps energy in; van der Pol x″ − ε(1 − x²)x′ + x = 0 has a limit cycle of amplitude about 2.

As a transfer task, a car's corner has mass 400 kg on a spring of stiffness 40,000 N/m. Find the damper coefficient that gives ζ = 0.3 and the one that gives the fastest 2% settling, then simulate a 5 cm dip released from rest with each, and report the overshoot and settling time. Finally, suppose the damper wears out and loses half its strength: by how much does the settling time change? The next lesson drives these systems with an outside force: forced oscillation and resonance.
