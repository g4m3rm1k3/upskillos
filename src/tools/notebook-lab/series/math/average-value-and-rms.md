# Average value and RMS

Mains electricity in Europe is "230 volts", yet the voltage swings between about +325 V and −325 V fifty times a second, and its average is zero. A wind farm in a place with an average wind speed of 6 m/s produces nearly twice the energy that 6 m/s would suggest. A car that drives 30 km/h one way and 90 km/h back does not average 60 km/h. Each of these is about what "average" means for a quantity that varies, and each is settled by an integral: the **average value** of a function, and the **root mean square**, the average that matters when power or energy depends on the square.

[Riemann sums](#/notebook-lab?lesson=math-riemann-sums) built integrals from sums. Dividing such a sum by the number of terms gives an average, and in the limit an integral divided by the interval's length. This lesson covers the average value and the mean value theorem for integrals, why averaging over time and over distance give different answers, the RMS value of electrical signals, how RMS values combine, and why the average of a cube is not the cube of the average.

Prerequisites: [the definite integral](#/notebook-lab?lesson=math-the-definite-integral) and [numerical integration](#/notebook-lab?lesson=math-numerical-integration). Run the demos in order: the first one imports the libraries the rest use.

## 1. The average value of a function

The average of n numbers is their sum divided by n. For a function on [a, b], take n equally spaced samples: their average is (1/n)Σf(xₖ) = (1/(b − a))Σf(xₖ)Δx, a Riemann sum divided by the length. As n → ∞ it becomes the **average value** f̄ = (1/(b − a))∫ₐᵇ f(x) dx. Geometrically, f̄ is the height of the rectangle on [a, b] with the same area as the region under f.

If f is continuous, it actually takes its average value somewhere: there is a c in [a, b] with f(c) = f̄. This is the **mean value theorem for integrals**, and it follows from the intermediate value theorem, since f̄ lies between f's smallest and largest values. For a day's temperature, it says there is a moment when the temperature equals the day's average, which is why weather stations can approximate the daily mean from a couple of well-chosen readings.

::: math
\[ \bar f = \frac{1}{b - a}\int_a^b f(x)\,dx, \qquad \exists\, c \in [a, b]:\ f(c) = \bar f \]
In code: for a day's temperature T(t) = 12 + 6 sin(π(t − 9)/12) + 2 sin(π(t − 5)/6) °C, find the average over 24 hours, the times when T equals its average, and compare with the average of the daily maximum and minimum.
:::

Predict before running: is the average of the day's highest and lowest temperatures the same as the true average?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import quad
from scipy.optimize import brentq

T = lambda t: 12 + 6 * np.sin(np.pi * (t - 9) / 12) + 2 * np.sin(np.pi * (t - 5) / 6)
avg = quad(T, 0, 24)[0] / 24
ts = np.linspace(0, 24, 24001)
Tv = T(ts)
print(f"average over the day {avg:.4f} C; (max + min)/2 = {(Tv.max() + Tv.min()) / 2:.4f} C (max {Tv.max():.2f} at {ts[Tv.argmax()]:.2f} h, min {Tv.min():.2f} at {ts[Tv.argmin()]:.2f} h)")
sign = np.sign(Tv - avg)
crossings = [brentq(lambda t: T(t) - avg, ts[i], ts[i + 1]) for i in range(len(ts) - 1) if sign[i] * sign[i + 1] < 0]
print("times when T equals its average:", ", ".join(f"{c:.2f} h" for c in crossings))
plt.plot(ts, Tv); plt.axhline(avg, ls="--", color="gray", label="average")
plt.xlabel("hour"); plt.ylabel("temperature (C)"); plt.legend(); plt.show()
```

```output
average over the day 12.0000 C; (max + min)/2 = 10.6991 C (max 17.28 at 17.62 h, min 4.12 at 2.43 h)
times when T equals its average: 7.72 h, 21.77 h
```

The average over the day is 12 °C, since both sine terms average to zero over whole periods. The average of the maximum and minimum is quite different, about 10.7 °C, because the second sine term makes the curve lopsided: the cold spell is short and sharp, the warm part long and broad. The temperature passes through its average twice during the day, as the mean value theorem promises at least once; a reading at one of those times gives the daily mean exactly.

::: challenge Average value [easy]
Write `average_value(f, a, b, n=10000)` returning the average value of f on [a, b] using a midpoint sum with n strips. f accepts NumPy arrays.
```python starter
def average_value(f, a, b, n=10000):
    return (f(a) + f(b)) / 2
```
```python solution
def average_value(f, a, b, n=10000):
    h = (b - a) / n
    xs = a + (np.arange(n) + 0.5) * h
    return np.sum(f(xs)) * h / (b - a)
```
```python test
assert abs(average_value(np.sin, 0, math.pi) - 2 / math.pi) < 1e-7, "sin on [0, pi]: area 2, length pi."
assert abs(average_value(lambda t: t ** 2, 0, 3) - 3.0) < 1e-6, "x^2 on [0, 3]: 9/3 = 3, not (0 + 9)/2."
assert abs(average_value(np.exp, -1, 1) - math.sinh(1)) < 1e-6, "e^x on [-1, 1]: (e - 1/e)/2."
"SUCCESS: You averaged a function by integrating it."
```
Hint: The average value is the integral divided by the length b − a. Averaging only the two end values ignores everything in between.
:::

## 2. Average over what? Time versus distance

"Average speed" depends on what is averaged over. A car drives 30 km at 30 km/h and then 30 km back at 90 km/h. Averaged over **time**, the speed is total distance over total time: 60 km in 1 h 20 min, which is 45 km/h. Averaged over **distance**, each kilometre counts equally: half the distance at 30 and half at 90, giving 60 km/h. The time average is the one that gives the journey time; the distance average weights the fast part more heavily, because fast kilometres take less time.

In integral form, the time average is (1/T)∫v dt and the distance average is (1/D)∫v dx = (1/D)∫v² dt. Because dx = v dt, the distance average always weights by speed and is never smaller than the time average. The same distinction confuses traffic statistics (speed cameras measure a spot average, journey planners need the time average), the average class size a student experiences compared with the school's average, and the average waiting time at a bus stop.

::: math
\[ \bar v_{\text{time}} = \frac1T\int_0^T v\,dt = \frac DT, \qquad \bar v_{\text{distance}} = \frac1D\int_0^D v\,dx = \frac{\int_0^T v^2\,dt}{\int_0^T v\,dt} \ge \bar v_{\text{time}} \]
In code: for a cyclist whose speed varies as v(t) = 6 + 4 sin(2πt/600) m/s over 20 minutes, compute the time average and the distance average, and check the inequality; then do the 30/90 km/h journey.
:::

Predict before running: for the cyclist, which average is larger, and by roughly how much?

```python type
v = lambda t: 6 + 4 * np.sin(2 * np.pi * t / 600)
Tt = 1200.0
dist = quad(v, 0, Tt)[0]
v_time = dist / Tt
v_dist = quad(lambda t: v(t) ** 2, 0, Tt)[0] / dist
print(f"cyclist: distance {dist:.1f} m, time average {v_time:.4f} m/s, distance average {v_dist:.4f} m/s")
d1, s1, d2, s2 = 30, 30, 30, 90
print(f"journey: time average {(d1 + d2) / (d1 / s1 + d2 / s2):.2f} km/h, distance average {(d1 * s1 + d2 * s2) / (d1 + d2):.2f} km/h")
```

```output
cyclist: distance 7200.0 m, time average 6.0000 m/s, distance average 7.3333 m/s
journey: time average 45.00 km/h, distance average 60.00 km/h
```

The cyclist covers 7.2 km in 20 minutes, a time average of 6 m/s. The distance average is about 7.33 m/s, larger by the amount the speed varies: it equals the time average plus the variance of the speed divided by the mean, 8/6 ≈ 1.33. For the car journey, the time average is 45 km/h and the distance average 60 km/h. Asked "how long will the trip take?", only the time average gives the right answer.

## 3. Root mean square: the average that matters for power

The power delivered to a heater with resistance R by a voltage V is V²/R. For alternating voltage V(t) = V_peak sin(2πft), the average voltage is zero, yet the heater certainly gets warm. What matters is the average of V². The **root mean square** (RMS) is the square root of the average of the square, V_rms = √(mean of V²), and it is defined so that a steady voltage V_rms delivers the same average power as the varying one.

For a sine wave the average of sin² over a period is ½, so V_rms = V_peak/√2. European mains at 230 V RMS therefore peaks at about 325 V; North America's 120 V peaks at about 170 V. Other wave shapes have other ratios: a square wave's RMS equals its peak, and a triangle wave's is its peak divided by √3. Multimeters labelled "true RMS" compute the integral; cheaper ones assume a sine wave and give wrong readings for other shapes.

::: math
\[ f_{\text{rms}} = \sqrt{\frac{1}{b - a}\int_a^b f(x)^2\,dx}, \qquad \text{sine: } \frac{V_{\text{peak}}}{\sqrt2}, \quad \text{square: } V_{\text{peak}}, \quad \text{triangle: } \frac{V_{\text{peak}}}{\sqrt3} \]
In code: compute the average and RMS of a 50 Hz sine wave with peak 325 V over one period, the average power into a 50 Ω heater, and the RMS of square and triangle waves with the same peak.
:::

Predict before running: how much power does a 325 V peak sine wave deliver to a 50 Ω heater on average, compared with a steady 325 V?

```python type
f_hz, Vp, Rh = 50.0, 325.0, 50.0
period = 1 / f_hz
waves = {
    "sine": lambda t: Vp * np.sin(2 * np.pi * f_hz * t),
    "square": lambda t: Vp * np.sign(np.sin(2 * np.pi * f_hz * t)),
    "triangle": lambda t: Vp * 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f_hz * t)),
}
for name, w in waves.items():
    mean = quad(w, 0, period, points=[period / 4, period / 2, 3 * period / 4], limit=200)[0] / period
    ms = quad(lambda t: w(t) ** 2, 0, period, points=[period / 4, period / 2, 3 * period / 4], limit=200)[0] / period
    print(f"{name:8s}: mean {mean:+.3f} V, RMS {math.sqrt(ms):.2f} V (peak / RMS = {Vp / math.sqrt(ms):.4f}), average power into 50 ohm {ms / Rh:.1f} W")
print(f"steady 325 V into 50 ohm: {Vp ** 2 / Rh:.1f} W;  sqrt 2 = {math.sqrt(2):.4f}, sqrt 3 = {math.sqrt(3):.4f}")
```

```output
sine    : mean -0.000 V, RMS 229.81 V (peak / RMS = 1.4142), average power into 50 ohm 1056.2 W
square  : mean +0.000 V, RMS 325.00 V (peak / RMS = 1.0000), average power into 50 ohm 2112.5 W
triangle: mean +0.000 V, RMS 187.64 V (peak / RMS = 1.7321), average power into 50 ohm 704.2 W
steady 325 V into 50 ohm: 2112.5 W;  sqrt 2 = 1.4142, sqrt 3 = 1.7321
```

All three waves average zero volts. Their RMS values are about 229.8 V for the sine (peak/√2), 325 V for the square and 187.6 V for the triangle (peak/√3). The sine wave delivers about 1056 W to the heater, exactly half of what a steady 325 V would, because sin² averages ½. The square wave, always at full voltage, delivers the full 2112 W.

## 4. How RMS values combine

When two signals of **different frequencies** are added, their RMS values combine like the sides of a right triangle: the RMS of the sum is √(rms₁² + rms₂²). The reason is that the cross term in (f + g)² = f² + 2fg + g² averages to zero over a long time, because sin(at)·sin(bt) oscillates and cancels when a ≠ b. The signals are **orthogonal**, just as perpendicular vectors are in [orthogonality](#/notebook-lab?lesson=math-orthogonality).

This is why independent noise sources add "in quadrature": two noise sources of 3 mV RMS and 4 mV RMS together give 5 mV, not 7. It also defines an amplifier's **total harmonic distortion**: the RMS of all the unwanted harmonics divided by the RMS of the wanted signal. Signals at the **same** frequency are different: in phase, their amplitudes simply add, and out of phase they can cancel, which is how noise-cancelling headphones work.

::: math
\[ \frac1T\int_0^T \sin(at)\sin(bt)\,dt \to 0 \ (a \ne b), \qquad \text{rms}(f + g) = \sqrt{\text{rms}(f)^2 + \text{rms}(g)^2}, \qquad \text{rms of } A\sin(\omega t + \phi) = \frac{A}{\sqrt2} \]
In code: add sine waves of 3 and 4 units peak at 50 Hz and 150 Hz and compute the RMS over 1 s, then add two 50 Hz waves in phase and out of phase, and compute the total harmonic distortion of a signal with harmonics.
:::

Predict before running: what is the RMS of 3 sin(2π·50t) + 4 sin(2π·150t)?

```python type
t = np.linspace(0, 1, 200001)
rms = lambda y: math.sqrt(np.trapezoid(y ** 2, t) / (t[-1] - t[0]))
s1 = 3 * np.sin(2 * np.pi * 50 * t)
s2 = 4 * np.sin(2 * np.pi * 150 * t)
print(f"rms of 3 sin(50 Hz) = {rms(s1):.4f}, of 4 sin(150 Hz) = {rms(s2):.4f}, of their sum = {rms(s1 + s2):.4f}; sqrt(r1^2 + r2^2) = {math.hypot(rms(s1), rms(s2)):.4f}")
same = 4 * np.sin(2 * np.pi * 50 * t)
opposite = 4 * np.sin(2 * np.pi * 50 * t + np.pi)
print(f"same frequency, in phase: rms {rms(s1 + same):.4f}; out of phase: rms {rms(s1 + opposite):.4f}")
fund = 10 * np.sin(2 * np.pi * 50 * t)
harm = 0.5 * np.sin(2 * np.pi * 150 * t) + 0.2 * np.sin(2 * np.pi * 250 * t)
print(f"total harmonic distortion: {100 * rms(harm) / rms(fund):.3f}%  (sqrt(0.5^2 + 0.2^2)/10 = {100 * math.hypot(0.5, 0.2) / 10:.3f}%)")
```

```output
rms of 3 sin(50 Hz) = 2.1213, of 4 sin(150 Hz) = 2.8284, of their sum = 3.5355; sqrt(r1^2 + r2^2) = 3.5355
same frequency, in phase: rms 4.9497; out of phase: rms 0.7071
total harmonic distortion: 5.385%  (sqrt(0.5^2 + 0.2^2)/10 = 5.385%)
```

The two separate RMS values are 3/√2 ≈ 2.12 and 4/√2 ≈ 2.83, and the sum's RMS is about 3.54 = 5/√2, matching √(2.12² + 2.83²): the 3-4-5 right triangle. At the same frequency the result depends on phase: in phase the peaks add to 7, RMS about 4.95; out of phase they leave 1, RMS about 0.71. The distortion example gives about 5.39%, the harmonics combining in quadrature.

::: challenge RMS of a sum of sinusoids [medium]
Write `rms_of_sum(amplitudes)` returning the RMS of a sum of sine waves with the given peak amplitudes, all at **different** frequencies. Use the quadrature rule, not a simulation.
```python starter
def rms_of_sum(amplitudes):
    return sum(amplitudes) / math.sqrt(2)
```
```python solution
def rms_of_sum(amplitudes):
    return math.sqrt(sum(a * a / 2 for a in amplitudes))
```
```python test
assert abs(rms_of_sum([3, 4]) - 5 / math.sqrt(2)) < 1e-12, "3 and 4 at different frequencies: 5/sqrt 2, not 7/sqrt 2."
assert abs(rms_of_sum([325]) - 325 / math.sqrt(2)) < 1e-12, "A single sine wave: peak over sqrt 2."
_t = np.linspace(0, 1, 400001)
_y = 2 * np.sin(2 * np.pi * 10 * _t) + 1 * np.sin(2 * np.pi * 30 * _t) + 2 * np.sin(2 * np.pi * 70 * _t)
assert abs(rms_of_sum([2, 1, 2]) - math.sqrt(np.trapezoid(_y ** 2, _t))) < 1e-4, "Matches the RMS computed from the signal itself."
"SUCCESS: You combined RMS values in quadrature."
```
Hint: Each sine wave has mean square A²/2, and mean squares add when the cross terms average to zero. Take the square root at the end.
:::

## 5. The average of a cube: wind power

A wind turbine's power grows with the cube of the wind speed: P = ½ρAv³·C, so doubling the wind gives eight times the power. The average power is therefore proportional to the average of v³, which is not the cube of the average speed. Because cubing magnifies large values much more than small ones, the average of v³ is always larger (an instance of **Jensen's inequality**), and gusty sites produce far more energy than their average speed suggests.

Wind speeds at a typical site follow roughly a **Rayleigh distribution**, for which the mean of v³ is 6/π ≈ 1.91 times the cube of the mean. So a turbine at a site with a 6 m/s average produces almost twice the energy that a steady 6 m/s would. The same reasoning shows that the root mean square of any quantity is at least its average, with equality only if the quantity is constant. In gases, molecular kinetic energy depends on the RMS speed, not the average speed.

::: math
\[ P = \tfrac12 \rho A C\,v^3, \qquad \overline{v^3} \ge \big(\bar v\big)^3, \qquad \text{Rayleigh: } \frac{\overline{v^3}}{\bar v^{\,3}} = \frac{6}{\pi} \approx 1.91, \qquad v_{\text{rms}} \ge |\bar v| \]
In code: simulate a year of hourly wind speeds from a Rayleigh distribution with mean 6 m/s, compare the mean of v³ with the cube of the mean, compute the energy of a turbine with ½ρAC = 1000 W·s³/m³ both ways, and check the RMS against the mean.
:::

Predict before running: by what factor does the true yearly energy exceed the energy estimated from the average wind speed?

```python type
rng = np.random.default_rng(42)
mean_target = 6.0
scale = mean_target / math.sqrt(math.pi / 2)
speeds = rng.rayleigh(scale, 8760)
k_turb = 1000.0
E_true = np.sum(k_turb * speeds ** 3) / 1e9
E_avg = 8760 * k_turb * speeds.mean() ** 3 / 1e9
print(f"mean speed {speeds.mean():.3f} m/s, RMS {math.sqrt(np.mean(speeds ** 2)):.3f} m/s")
print(f"mean of v^3 / (mean v)^3 = {np.mean(speeds ** 3) / speeds.mean() ** 3:.4f}; 6/pi = {6 / math.pi:.4f}")
print(f"yearly energy: from hourly speeds {E_true:.3f} GWh, from the average speed {E_avg:.3f} GWh")
```

```output
mean speed 5.963 m/s, RMS 6.731 m/s
mean of v^3 / (mean v)^3 = 1.9162; 6/pi = 1.9099
yearly energy: from hourly speeds 3.559 GWh, from the average speed 1.857 GWh
```

The simulated year has a mean speed of about 6 m/s and an RMS speed of about 6.7 m/s, larger as it must be. The mean of v³ is about 1.9 times the cube of the mean, close to 6/π, so the yearly energy from the hourly speeds is nearly twice the estimate from the average speed. Wind-farm developers measure the full distribution of wind speeds for this reason.

::: challenge Energy pattern factor [medium]
Write `energy_factor(speeds)` returning the ratio of the mean of v³ to the cube of the mean of v for an array of wind speed samples. This "energy pattern factor" tells how much a turbine's real energy exceeds the estimate from the average speed.
```python starter
def energy_factor(speeds):
    speeds = np.asarray(speeds, float)
    return np.mean(speeds ** 3) ** (1 / 3) / np.mean(speeds)
```
```python solution
def energy_factor(speeds):
    speeds = np.asarray(speeds, float)
    return np.mean(speeds ** 3) / np.mean(speeds) ** 3
```
```python test
assert abs(energy_factor([5, 5, 5]) - 1.0) < 1e-12, "A steady wind: the factor is exactly 1."
assert abs(energy_factor([1, 2, 3]) - 1.5) < 1e-12, "Mean of cubes (1 + 8 + 27)/3 = 12, cube of mean 8."
assert abs(energy_factor([0, 10]) - 4.0) < 1e-12, "Calm half the time, 10 m/s otherwise: 500 / 125 = 4."
"SUCCESS: You measured how much gusts add to wind energy."
```
Hint: Compare the mean of the cubes with the cube of the mean, as a plain ratio. Taking a cube root turns it into a different quantity.
:::

## Reference: average value and RMS

- Average value f̄ = (1/(b − a))∫ₐᵇ f; continuous f takes the value f̄ somewhere (mean value theorem for integrals).
- Time average (1/T)∫v dt versus distance average ∫v² dt / ∫v dt; the distance average is never smaller.
- RMS = √(mean of f²): sine peak/√2, square peak, triangle peak/√3; equal-power steady value.
- Different frequencies: RMS values add in quadrature; same frequency: amplitudes add with phase.
- Mean of v³ ≥ (mean v)³ (Jensen); Rayleigh winds: factor 6/π ≈ 1.91; RMS ≥ |mean|.

As a transfer task, a dimmer switch cuts off the first part of each half-cycle of a 230 V RMS, 50 Hz sine wave, switching on at phase angle α. Compute the RMS voltage delivered to the lamp as a function of α by integrating, find the angle that halves the lamp's power, and explain why a cheap meter that assumes a sine wave would misread the voltage. The next lesson integrates over infinite intervals and through infinite values: improper integrals.
