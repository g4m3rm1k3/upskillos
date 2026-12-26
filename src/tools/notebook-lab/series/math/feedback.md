# Feedback and control

A car's cruise control holds 90 km/h up hills and down. A thermostat holds a room at 20 °C through a cold night. Your hand holds a cup level while you walk. None of these work by calculating in advance exactly how much effort is needed. They measure what is actually happening, compare it with what is wanted, and correct the difference, continuously. That loop, measure, compare, correct, is **feedback**, and it is the reason machines can be precise when their parts, loads and surroundings are not.

This lesson is the first in a chapter on control. It works entirely by simulation, building the intuition that later lessons turn into transfer functions, frequency responses and controller design. It compares open-loop and closed-loop cruise control on a hill; finds the price of high gain when the speed sensor is noisy; shows how a delay in the loop turns correction into oscillation and finds the gain at which it happens; runs a thermostat with on–off switching; and rebuilds Harold Black's 1927 invention, the negative-feedback amplifier, which made long-distance telephony possible by trading gain for precision.

Prerequisites: [Euler's method](#/notebook-lab?lesson=math-eulers-method), [equilibria and stability](#/notebook-lab?lesson=math-equilibria-and-stability), [fixed-point iteration](#/notebook-lab?lesson=math-fixed-point-iteration) and [exponential growth and decay](#/notebook-lab?lesson=math-exponential-change). Run the demos in order: the first one imports the libraries the rest use.

## 1. Open loop and closed loop

A car of mass m driven by a force u against drag bv and, on a hill of slope s, gravity mgs obeys m dv/dt = u − bv − mgs. An **open-loop** cruise control computes the force needed on a level road, u₀ = b·r for a target speed r, and applies it regardless of what happens. On a hill the car slows until drag and gravity balance the fixed force, and it never recovers the speed. A **closed-loop** controller measures the speed and adds a correction proportional to the error: u = u₀ + K(r − v). On the hill, the speed now settles where the extra force K·(r − v) balances the extra load, so the error is the load divided by b + K. The larger the **gain** K, the smaller the error. The same argument covers any unexpected change, such as a roof box that raises the drag: feedback reduces its effect by the same factor.

::: math
\[ m\frac{dv}{dt} = u - bv - mgs, \qquad \text{open loop: } u = br, \;\; v_\infty = r - \frac{mgs}{b}; \qquad \text{closed loop: } u = br + K(r - v), \;\; r - v_\infty = \frac{mgs}{b + K} \]
In code: simulate a 1,200 kg car with drag coefficient 50 N·s/m, target 25 m/s, on a road with a 3% hill from 60 s to 140 s, open loop and with gains of 100, 500 and 2,000 N per m/s; print the speed on the hill, the predicted error, and the largest force used; then repeat on a level road with the drag raised by 20%.
:::

Predict before running: on the hill, how far does the open-loop car's speed fall below 25 m/s?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy.optimize import brentq

m, b, r, g = 1200.0, 50.0, 25.0, 9.81
dt = 0.1
tgrid = np.arange(0, 200, dt)
def slope_at(t):
    return 0.03 if 60 <= t < 140 else 0.0

def drive(K, drag=b, hill=True, noise=0.0, seed=0):
    rng = np.random.default_rng(seed)
    v, vs, us = r, [], []
    for t in tgrid:
        measured = v + noise * rng.normal()
        u = b * r + (K * (r - measured) if K is not None else 0.0)
        load = m * g * (slope_at(t) if hill else 0.0)
        v += dt * (u - drag * v - load) / m
        vs.append(v); us.append(u)
    return np.array(vs), np.array(us)

rows = []
plt.figure(figsize=(8, 3))
for K in (None, 100, 500, 2000):
    v, u = drive(K)
    on_hill = v[int(135 / dt)]
    pred = m * g * 0.03 / (b + (K or 0))
    rows.append({"controller": "open loop" if K is None else f"P, K = {K}", "speed late on hill (m/s)": round(on_hill, 2),
                 "error": round(r - on_hill, 2), "predicted error": round(pred, 2), "largest force (N)": round(u.max())})
    plt.plot(tgrid, v, label="open loop" if K is None else f"K = {K}")
print(pd.DataFrame(rows).to_string(index=False))
plt.axvspan(60, 140, color="gray", alpha=0.15); plt.xlabel("time (s)"); plt.ylabel("speed (m/s)"); plt.legend(fontsize=8); plt.show()

print("\nlevel road, drag 20% higher than the controller assumed:")
for K in (None, 500):
    v, _ = drive(K, drag=1.2 * b, hill=False)
    print(f"  {'open loop' if K is None else f'P, K = {K}'}: settles at {v[-1]:.2f} m/s")
```

```output
 controller  speed late on hill (m/s)  error  predicted error  largest force (N)
  open loop                     18.24   6.76             7.06               1250
 P, K = 100                     22.65   2.35             2.35               1485
 P, K = 500                     24.36   0.64             0.64               1571
P, K = 2000                     24.83   0.17             0.17               1595

level road, drag 20% higher than the controller assumed:
  open loop: settles at 20.83 m/s
  P, K = 500: settles at 24.55 m/s
```

On the hill the open-loop car loses nearly 7 m/s, heading for the predicted 7.06, and stays slow until the road levels out, since nothing tells it that anything has changed. With feedback the speed still drops, but the error shrinks as the gain grows, matching the prediction mgs/(b + K): about 2.4 m/s for K = 100, 0.6 for K = 500 and less than 0.2 for K = 2,000. The cost is visible in the largest force: the controller pushes much harder at the foot of the hill, which in a real car is limited by the engine. Feedback also handles changes nobody planned for. With the drag 20% higher than the controller assumed, the open-loop car settles at about 20.8 m/s while the controlled car stays within half a metre per second of 25, without knowing that the drag changed. That robustness to the unknown, not the response to known commands, is the main reason to use feedback.

::: challenge Closed-loop gain [easy]
An amplifier of gain A with a fraction β of its output fed back and subtracted from its input has output y = A(x − βy). Write `closed_loop_gain(A, beta)` returning y/x.
```python starter
def closed_loop_gain(A, beta):
    return A / (1 - A * beta)
```
```python solution
def closed_loop_gain(A, beta):
    return A / (1 + A * beta)
```
```python test
assert abs(closed_loop_gain(1000, 0.0) - 1000) < 1e-12, "Without feedback the gain is A."
assert abs(closed_loop_gain(1e5, 0.01) - 1e5 / 1001) < 1e-9, "Solve y = A(x - beta y) for y/x."
assert abs(closed_loop_gain(1e9, 0.1) - 10) < 1e-6, "For large A the gain tends to 1/beta."
"SUCCESS: You derived the closed-loop gain."
```
Hint: Collect the y terms: y + Aβy = Ax.
:::

## 2. The price of high gain: sensor noise

If high gain shrinks every error, why not use enormous gain? One reason is that the controller acts on the measurement, not on the truth. Sensor noise enters the loop at the same place as the reference, and a high-gain controller faithfully corrects the car towards every random wiggle of the speedometer, working the throttle hard and making the real speed fluctuate. Loop gain decides two things at once: how strongly disturbances are rejected, which improves with gain, and how strongly measurement noise is passed through to the output, which gets worse. The two effects are tied together. At every frequency, the fraction of a disturbance that survives and the fraction of the sensor noise that is passed on add up to exactly 1, so no controller can suppress both at the same frequency.

::: math
\[ L = \frac{K}{b}\;(\text{loop gain at low frequency}), \qquad S = \frac{1}{1 + L}\;(\text{disturbances}), \qquad T = \frac{L}{1 + L}\;(\text{sensor noise}), \qquad S + T = 1 \]
In code: drive on a level road with speed-sensor noise of standard deviation 0.5 m/s, sampled every 0.1 s, for gains from 100 to 20,000; print the standard deviation of the actual speed and of the force, alongside the hill error of section 1 for the same gain.
:::

Predict before running: as the gain increases, will the actual speed fluctuate more or less?

```python type
rows = []
for K in (100, 500, 2000, 5000, 20000):
    v, u = drive(K, hill=False, noise=0.5, seed=3)
    rows.append({"gain K": K, "actual speed sd (m/s)": round(v[200:].std(), 3), "force sd (N)": round(u[200:].std()),
                 "hill error (m/s)": round(m * g * 0.03 / (b + K), 3)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 gain K  actual speed sd (m/s)  force sd (N)  hill error (m/s)
    100                  0.025            49             2.354
    500                  0.068           250             0.642
   2000                  0.151          1028             0.172
   5000                  0.257          2755             0.070
  20000                  1.068         23140             0.018
```

The table shows the trade-off directly. A gain of 100 rejects the hill poorly but barely reacts to the noise: the actual speed varies by only a few hundredths of a metre per second. As the gain rises the hill error falls, but the actual speed starts to follow the noisy measurement and the force swings by thousands of newtons, which a real engine and real passengers would not accept. Somewhere in the middle lies a compromise, and finding it systematically is what control design does. The standard tools filter the measurement, so that the controller ignores fast noise while still responding to slow disturbances such as hills, exploiting the fact that disturbances and noise usually live at different frequencies.

## 3. Delay turns correction into oscillation

Every real loop has delay: water takes time to travel from the mixing valve to the shower head, a temperature sensor responds slowly, a computer samples periodically. A controller acting on old information corrects for an error that has already changed. With low gain the corrections are gentle and the system settles. With high gain each correction overshoots, the error swings the other way, the next correction overshoots more, and the loop oscillates; above a **critical gain** the oscillation grows without limit. Anyone who has adjusted a shower with a long pipe has felt this: turning the tap hard and fast makes the temperature swing between scalding and freezing.

For a process that responds like a first-order lag with time constant τ, after a dead time θ, the critical gain can be found from a sinusoid going round the loop: oscillation sustains itself at the frequency ω where the lag and the delay together shift the phase by half a cycle, and the gain there makes the loop gain exactly 1.

::: math
\[ \tau\frac{dy}{dt} = -y + u(t - \theta), \quad u = K(r - y); \qquad \omega\theta + \arctan(\omega\tau) = \pi, \qquad K_c = \sqrt{1 + (\omega\tau)^2}, \qquad T_{\text{osc}} = \frac{2\pi}{\omega} \]
In code: compute the critical gain and oscillation period for τ = 10 s and θ = 2 s; simulate proportional control after a step in the setpoint for gains of 1, 3, 0.9K_c, K_c and 1.1K_c; measure the ratio of successive peaks late in the run (below 1 decays, above 1 grows) and the period of the oscillation.
:::

Predict before running: the delay is only a fifth of the time constant. Will the critical gain be large or small?

```python type
tau, theta = 10.0, 2.0
omega = brentq(lambda w: w * theta + math.atan(w * tau) - math.pi, 1e-6, math.pi / theta)
Kc = math.sqrt(1 + (omega * tau)**2)
print(f"critical gain K_c = {Kc:.3f}, oscillation frequency {omega:.4f} rad/s, period {2 * math.pi / omega:.2f} s")

def delayed_loop(K, T_end=300.0, h=0.005):
    n = int(T_end / h); lag = int(theta / h)
    y = np.zeros(n); u = np.zeros(n)
    for i in range(1, n):
        u[i - 1] = K * (1.0 - y[i - 1])
        u_old = u[i - 1 - lag] if i - 1 - lag >= 0 else 0.0
        y[i] = y[i - 1] + h * (-y[i - 1] + u_old) / tau
    return np.arange(n) * h, y

rows = []
for K in (1.0, 3.0, 0.9 * Kc, Kc, 1.1 * Kc):
    tt, y = delayed_loop(K)
    late = tt > 150
    yl = y[late]; tl = tt[late]
    pk = np.where((yl[1:-1] > yl[:-2]) & (yl[1:-1] >= yl[2:]))[0] + 1
    final = K / (1 + K)
    if len(pk) >= 3:
        amps = np.abs(yl[pk] - final)
        ratio = amps[-1] / amps[-2] if amps[-2] > 1e-12 else float("nan")
        period = np.mean(np.diff(tl[pk]))
    else:
        ratio, period = float("nan"), float("nan")
    rows.append({"gain": round(K, 3), "steady value K/(1+K)": round(final, 3), "peak ratio late in run": round(ratio, 3) if ratio == ratio else "no oscillation",
                 "period (s)": round(period, 2) if period == period else "-"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
critical gain K_c = 8.502, oscillation frequency 0.8443 rad/s, period 7.44 s
 gain  steady value K/(1+K) peak ratio late in run period (s)
1.000                 0.500         no oscillation          -
3.000                 0.750         no oscillation          -
7.652                 0.884                  0.752       7.64
8.502                 0.895                  1.004       7.45
9.353                 0.903                  1.289       7.29
```

The critical gain is only about 8.5, with an oscillation period of about 7.5 s, although the delay is a fifth of the time constant. Below it the loop settles: with gains of 1 and 3 the response approaches K/(1 + K) smoothly or with a few damped swings, and at 0.9K_c the swings persist for a long time but shrink, with a peak ratio below 1. At K_c they neither grow nor shrink, and at 1.1K_c each swing is larger than the last. The measured period agrees with the predicted one. Notice the dilemma: the steady error 1/(1 + K) wants a high gain, but stability caps the gain at K_c, leaving an error of about 10% at best. Escaping that dilemma requires a controller that does more than multiply the error, such as the integral action of the PID lesson, and the frequency-domain tools of the next lessons explain exactly where the limit comes from.

::: challenge Proportional control of a first-order process [medium]
Write `simulate_p_control(K, r, tau, T_end, dt)` returning the final value of y after simulating τ dy/dt = −y + u with u = K(r − y) by Euler's method from y = 0 for T_end seconds in steps of dt (no delay).
```python starter
def simulate_p_control(K, r, tau, T_end, dt):
    y = 0.0
    for _ in range(int(round(T_end / dt))):
        u = K * r
        y += dt * (-y + u) / tau
    return y
```
```python solution
def simulate_p_control(K, r, tau, T_end, dt):
    y = 0.0
    for _ in range(int(round(T_end / dt))):
        u = K * (r - y)
        y += dt * (-y + u) / tau
    return y
```
```python test
assert abs(simulate_p_control(4.0, 1.0, 2.0, 40.0, 0.01) - 0.8) < 1e-6, "With K = 4 the output settles at K/(1 + K) = 0.8."
assert abs(simulate_p_control(1.0, 3.0, 5.0, 200.0, 0.01) - 1.5) < 1e-6, "With K = 1 it settles at half the setpoint."
"SUCCESS: You simulated a feedback loop."
```
Hint: The controller acts on the error r − y, which shrinks as the output approaches the setpoint; acting on r alone is open loop.
:::

## 4. On–off control and hysteresis

Many systems can only switch an actuator fully on or fully off: a home heating boiler, a refrigerator compressor, a water pump. **On–off control** turns the heater on when the temperature falls below the setpoint and off when it rises above. Switching exactly at the setpoint would make the relay chatter on and off many times a second as noise crosses the threshold, so real thermostats use **hysteresis**: on below the setpoint minus half a band, off above the setpoint plus half the band, and no change in between. A wider band means fewer switching cycles, which spares the boiler, but a larger swing in temperature. A slow sensor makes the swing larger than the band, because the room keeps heating while the sensor catches up.

::: math
\[ RC\frac{dT}{dt} = -(T - T_{\text{out}}) + R P\,s(t), \qquad s = \begin{cases} 1 & T_{\text{sensor}} < T_{\text{set}} - h/2 \\ 0 & T_{\text{sensor}} > T_{\text{set}} + h/2 \\ \text{unchanged} & \text{otherwise} \end{cases} \]
In code: simulate a room with a 2-hour time constant, 5 °C outside and a heater that could raise it to 35 °C, held at 20 °C with hysteresis bands of 0.2, 0.5, 1 and 2 °C, first with an ideal sensor and then with a sensor whose own time constant is 5 minutes; count switching cycles per hour and measure the temperature swing over a day.
:::

Predict before running: with the slow sensor and a 0.2 °C band, will the room's actual swing be about 0.2 °C?

```python type
def thermostat(band, sensor_tau_min=0.0, hours=24.0, h=10.0):
    RC = 2 * 3600.0
    T_out, T_max, T_set = 5.0, 35.0, 20.0
    T, Ts, on = 15.0, 15.0, False
    temps, switches = [], 0
    for _ in range(int(hours * 3600 / h)):
        if Ts < T_set - band / 2 and not on:
            on = True; switches += 1
        elif Ts > T_set + band / 2 and on:
            on = False
        T += h * (-(T - T_out) + (T_max - T_out) * on) / RC
        Ts = T if sensor_tau_min == 0 else Ts + h * (T - Ts) / (sensor_tau_min * 60)
        temps.append(T)
    temps = np.array(temps[int(4 * 3600 / h):])
    return switches / hours, temps.max() - temps.min()

rows = []
for band in (0.2, 0.5, 1.0, 2.0):
    c_ideal, swing_ideal = thermostat(band)
    c_slow, swing_slow = thermostat(band, sensor_tau_min=5)
    rows.append({"band (C)": band, "cycles per hour (ideal sensor)": round(c_ideal, 1), "swing (C)": round(swing_ideal, 2),
                 "cycles per hour (5 min sensor)": round(c_slow, 1), "swing with slow sensor (C)": round(swing_slow, 2)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 band (C)  cycles per hour (ideal sensor)  swing (C)  cycles per hour (5 min sensor)  swing with slow sensor (C)
      0.2                            17.6       0.21                             3.5                        1.04
      0.5                             7.0       0.52                             2.4                        1.52
      1.0                             3.6       1.02                             1.8                        2.12
      2.0                             1.8       2.02                             1.2                        3.14
```

With an ideal sensor the room swings by almost exactly the width of the band, and the number of heating cycles per hour falls in proportion as the band widens: a 0.2 °C band switches the boiler many times an hour, a 2 °C band only a few times. The slow sensor changes the picture for narrow bands. The heater stays on until the sensor, lagging minutes behind the air, reports the upper threshold, by which time the air is already well above it, and the same happens on the way down; so the actual swing is several times the band, while the cycling rate is set mostly by the sensor's lag rather than by the band. Narrowing the band beyond the sensor's lag buys nothing but extra switching. On–off control is simple and robust, and its ripple is the price of having only two settings.

## 5. Black's amplifier: trading gain for precision

In 1927 Harold Black was trying to build amplifiers for long-distance telephone lines, where hundreds of amplifiers in series each added distortion and drifted with temperature and age. His solution, sketched on a newspaper on the ferry to work, was to build an amplifier with far more gain than needed and feed a fraction β of its output back, subtracted from the input. The closed-loop gain A/(1 + Aβ) is then almost exactly 1/β, set by a pair of precise resistors rather than by the unruly amplifier. If A halves, the closed-loop gain barely moves. Distortion is suppressed for the same reason: the loop sees any difference between the output and β⁻¹ times the input as an error and corrects it, reducing nonlinearity by roughly the factor 1 + Aβ. Every operational amplifier circuit works this way.

Finding the output of a nonlinear amplifier inside a loop means solving y = f(A(x − βy)) for y at every instant, a fixed-point equation like those of the fixed-point lesson; since the right side decreases as y increases, a bracketing root finder solves it reliably.

::: math
\[ y = A(x - \beta y) \Rightarrow \frac{y}{x} = \frac{A}{1 + A\beta} \approx \frac1\beta, \qquad \frac{dG/G}{dA/A} = \frac{1}{1 + A\beta}, \qquad y = V_{\max}\tanh\!\Big(\frac{A(x - \beta y)}{V_{\max}}\Big) \]
In code: show how little the closed-loop gain changes when A varies from 500 to 1,500 with β = 0.1; then drive an amplifier that saturates smoothly (tanh, with gain 1,000 and a 10 V limit) to 5 V peak output, first open loop and then with β = 0.1, solving the loop equation at each sample; compare the harmonic distortion of the two outputs.
:::

Predict before running: by roughly what factor will feedback reduce the distortion?

```python type
beta = 0.1
for A in (500, 1000, 1500):
    print(f"A = {A:5d}: closed-loop gain {A / (1 + A * beta):.4f}  (1/beta = {1 / beta})")
print(f"A changes by -50% to +50%; the closed-loop gain changes by {100 * (1500 / (1 + 150) - 500 / (1 + 50)) / (1000 / (1 + 100)) / 2:.2f}% either way on average")

A, Vmax = 1000.0, 10.0
Np, periods = 1024, 4
ts = np.arange(Np * periods) / Np
def thd(y):
    Y = np.abs(np.fft.rfft(y))
    fund = Y[periods]
    harm = Y[2 * periods::periods]
    return math.sqrt(np.sum(harm**2)) / fund

def open_loop_amp(x):
    return Vmax * np.tanh(A * x / Vmax)

def closed_loop_amp(x):
    return np.array([brentq(lambda y: y - Vmax * math.tanh(A * (xi - beta * y) / Vmax), -Vmax, Vmax) for xi in x])

x_open = brentq(lambda a: open_loop_amp(np.array([a]))[0] - 5.0, 1e-6, 0.1)
y_open = open_loop_amp(x_open * np.sin(2 * np.pi * ts))
x_closed = brentq(lambda a: closed_loop_amp(np.array([a]))[0] - 5.0, 1e-3, 5.0)
y_closed = closed_loop_amp(x_closed * np.sin(2 * np.pi * ts))
print(f"\nopen loop: input peak {x_open * 1000:.2f} mV for 5 V out, distortion {thd(y_open):.3%}")
print(f"with feedback: input peak {x_closed:.3f} V for 5 V out, distortion {thd(y_closed):.4%}")
print(f"distortion ratio {thd(y_open) / thd(y_closed):.0f}; 1 + A beta = {1 + A * beta:.0f}")
```

```output
A =   500: closed-loop gain 9.8039  (1/beta = 10.0)
A =  1000: closed-loop gain 9.9010  (1/beta = 10.0)
A =  1500: closed-loop gain 9.9338  (1/beta = 10.0)
A changes by -50% to +50%; the closed-loop gain changes by 0.66% either way on average

open loop: input peak 5.49 mV for 5 V out, distortion 2.340%
with feedback: input peak 0.505 V for 5 V out, distortion 0.0254%
distortion ratio 92; 1 + A beta = 101
```

Halving or increasing the amplifier's gain by half changes the closed-loop gain by less than one per cent: from 9.80 to 9.93, close to 1/β = 10 throughout. The amplifier with feedback needs a far larger input for the same output, about 0.5 V instead of a few millivolts, because nine-tenths of its enormous gain is spent on correction. In return the distortion falls from a few per cent, plainly audible, to a few hundredths of a per cent, a reduction close to the predicted factor 1 + Aβ = 101. Feedback converted surplus gain, which is cheap, into precision and linearity, which are not. The same trade appears throughout engineering: in servo motors, in voltage regulators, in the control of aircraft, and in the biology of hormone levels and body temperature.

## Reference: feedback and control

- Closed loop: measure, compare, correct. Proportional control u = u₀ + K(r − y) divides steady errors from disturbances and model errors by about 1 + K/b.
- Disturbance sensitivity S = 1/(1 + L), noise transmission T = L/(1 + L), S + T = 1: high gain rejects disturbances but passes sensor noise.
- Delay limits gain: for a lag τ with dead time θ, ωθ + arctan(ωτ) = π and K_c = √(1 + (ωτ)²); above K_c the loop oscillates with growing amplitude.
- On–off control with hysteresis band h: swing about h (more with a slow sensor), cycling rate falls as h grows.
- Negative-feedback amplifier: gain A/(1 + Aβ) ≈ 1/β; sensitivity to A and distortion reduced by 1 + Aβ.

As a transfer task, model filling a bath to a target depth with a tap whose flow you set in proportion to the remaining depth, add a drain that leaks in proportion to the depth, and find the steady error for several gains; then add a 3-second delay between turning the tap and the water arriving, and find the gain at which the level starts to oscillate. The next lesson gives these loops a compact algebra: transfer functions, poles and zeros.
