# PID control

Most of the control loops in the world, in ovens, drones, chemical plants, hard drives and car engines, use the same three-term rule. The controller looks at the error e = r − y between the target and the measurement and adds three responses to it: one **proportional** to the error now, one proportional to the **integral** of past error, and one proportional to the **derivative**, the error's rate of change. The proportional term pushes towards the target, the integral term keeps pushing for as long as any error remains, and the derivative term brakes when the error is shrinking fast. In transfer-function form the controller is Kp + Ki/s + Kd s.

The formula fits on one line, but a controller that works on a real machine needs more than the formula. This lesson builds a PID controller as code and tests it on a simulated plant. It shows why each term is there; what happens when the actuator hits its limit and the integral keeps growing, called **windup**; why the derivative is taken of the measurement and filtered; how the classic tuning rules work and where they go wrong; and what changes when the controller runs on a computer that only samples now and then.

Prerequisites: [feedback and control](#/notebook-lab?lesson=math-feedback), [transfer functions, poles and zeros](#/notebook-lab?lesson=math-transfer-functions) and [step response and Bode plots](#/notebook-lab?lesson=math-step-and-frequency-response). Run the demos in order: the first one defines the simulator and the controller that the rest use.

## 1. Three terms, three jobs

The test plant is G(s) = 1/(s + 1)³, three first-order lags in a row, like a heater warming a plate that warms a sensor. Proportional control alone, u = Kp e, leaves a steady error: the plant needs a nonzero input to hold its output at the target, and a proportional controller only gives a nonzero input when the error is nonzero. The steady error is 1/(1 + Kp G(0)), and raising Kp shrinks it but makes the loop oscillate. The integral term removes the steady error completely: if any error remained, the integral would keep growing and keep changing u, so the only resting state is e = 0. The integral adds phase lag and makes the loop slower to settle. The derivative term adds phase lead, which damps the oscillation and allows higher gains, so the response becomes both faster and better damped.

::: math
\[ u(t) = K_p e(t) + K_i \int_0^t e\,d\tau + K_d \frac{de}{dt}, \qquad C(s) = K_p + \frac{K_i}{s} + K_d s, \qquad e_{\text{ss}}\big|_{\text{P only}} = \frac{1}{1 + K_p G(0)} \]
In code: simulate the plant one small step at a time with a PID object that keeps its integral and its previous error; compare P with Kp = 1 and 4, PI with Kp = 1, Ki = 0.4, and PID with Kp = 2.5, Ki = 0.6, Kd = 2, by final value, overshoot, settling time and largest control effort.
:::

Predict before running: P control with Kp = 4 has a steady error of 1/(1 + 4) = 0.2. Will it get there smoothly?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal
from scipy.optimize import brentq

def make_plant(num, den, dt):
    """Exact discrete-time version of the plant for a time step dt with the input held constant."""
    A, B, C, D = signal.tf2ss(num, den)
    Ad, Bd, Cd, _, _ = signal.cont2discrete((A, B, C, D), dt, method="zoh")
    return Ad, Bd[:, 0], Cd[0]

class PID:
    def __init__(self, Kp, Ki=0.0, Kd=0.0, u_lim=None, anti_windup=False, d_on_measurement=False, Tf=0.0):
        self.Kp, self.Ki, self.Kd = Kp, Ki, Kd
        self.u_lim, self.anti_windup = u_lim, anti_windup
        self.d_on_measurement, self.Tf = d_on_measurement, Tf
        self.dt, self.I, self.prev, self.D = 0.01, 0.0, None, 0.0
        self.I_max = 0.0                                     # largest integral so far, for section 2

    def __call__(self, r, y):
        e = r - y
        sig = -y if self.d_on_measurement else e            # what the derivative is taken of
        raw = 0.0 if self.prev is None else (sig - self.prev) / self.dt
        self.prev = sig
        self.D += self.dt / (self.Tf + self.dt) * (raw - self.D)   # first-order filter, time constant Tf
        u = self.Kp * e + self.I + self.Kd * self.D
        u_out = u if self.u_lim is None else min(max(u, -self.u_lim), self.u_lim)
        pushing_further = u_out != u and np.sign(e) == np.sign(u)
        if not (self.anti_windup and pushing_further):
            self.I += self.Ki * e * self.dt
        self.I_max = max(self.I_max, self.I)
        return u_out

def simulate(plant, ctrl, T=40.0, dt=0.01, r=lambda t: 1.0, delay=0.0, dist=lambda t: 0.0, noise=0.0, seed=0):
    Ad, Bd, Cd = make_plant(*plant, dt)
    ctrl.dt = dt
    n = int(round(T / dt)); t = np.arange(n) * dt
    x = np.zeros(len(Ad)); queue = [0.0] * int(round(delay / dt))
    rng = np.random.default_rng(seed)
    y, u = np.zeros(n), np.zeros(n)
    for k in range(n):
        y[k] = Cd @ x
        u[k] = ctrl(r(t[k]), y[k] + noise * rng.normal())
        queue.append(u[k]); u_applied = queue.pop(0)       # transport delay
        x = Ad @ x + Bd * (u_applied + dist(t[k]))         # a disturbance adds to the plant input
    return t, y, u

def metrics(t, y, final=1.0):
    overshoot = max(0.0, (y.max() - final) / final * 100)
    outside = np.nonzero(np.abs(y - final) > 0.02 * final)[0]
    settle = t[outside[-1] + 1] if len(outside) and outside[-1] + 1 < len(t) else (math.inf if len(outside) else 0.0)
    return float(overshoot), float(settle)

plant = ([1.0], [1.0, 3.0, 3.0, 1.0])
rows = []
plt.figure(figsize=(7, 3))
for name, c in [("P, Kp=1", PID(1)), ("P, Kp=4", PID(4)), ("PI", PID(1, 0.4)), ("PID", PID(2.5, 0.6, 2.0))]:
    t, y, u = simulate(plant, c)
    os_, ts = metrics(t, y, final=y[-1])
    rows.append({"controller": name, "final value": round(y[-1], 4), "overshoot % (of final)": round(os_, 1),
                 "settling time": round(ts, 2), "largest |u|": round(np.abs(u).max(), 2)})
    plt.plot(t, y, label=name)
print(pd.DataFrame(rows).to_string(index=False))
plt.axhline(1, color="gray", lw=0.5); plt.xlim(0, 25); plt.xlabel("t"); plt.legend(); plt.title("step responses of the loop"); plt.show()
```

```output
controller  final value  overshoot % (of final)  settling time  largest |u|
   P, Kp=1       0.5000                    14.0           8.43         1.00
   P, Kp=4       0.8002                    54.7          18.96         4.00
        PI       1.0000                     3.7          11.27         1.34
       PID       1.0000                     0.6           3.37         2.54
```

Proportional control stops short of the target: at 0.5 with Kp = 1 and 0.8 with Kp = 4, exactly 1/(1 + Kp) below it. Quadrupling the gain buys a smaller error at the price of a 55% overshoot and a long, ringing settle, because the loop has moved towards the critical gain of 8 for this plant. Adding an integral with a modest proportional gain removes the error entirely (the final value is 1.0) with a few per cent overshoot, but settling takes over 11 s because the integral builds up slowly. The full PID gets to the target in about 3.4 s with under 1% overshoot. The derivative term lets the proportional gain be raised to 2.5 without ringing, because it opposes fast changes. The price is a larger control effort, 2.5 against 1.3 for PI.

::: challenge Steady error of proportional control [easy]
Write `steady_state_error(Kp, G0)` returning the steady error of a unit step under proportional control of a plant with steady-state gain G0 = G(0).
```python starter
def steady_state_error(Kp, G0):
    return 1 / (Kp * G0)
```
```python solution
def steady_state_error(Kp, G0):
    return 1 / (1 + Kp * G0)
```
```python test
assert abs(steady_state_error(4, 1.0) - 0.2) < 1e-12, "Kp = 4 on a unit-gain plant leaves 0.2."
assert abs(steady_state_error(1, 1.0) - 0.5) < 1e-12, "Kp = 1 leaves half the step."
assert abs(steady_state_error(9, 2.0) - 1 / 19) < 1e-12, "The error is 1/(1 + Kp G0)."
"SUCCESS: You found the proportional controller's steady error."
```
Hint: in the steady state y = Kp G0 e and e = 1 − y; solve the two equations for e.
:::

## 2. Actuator limits and integral windup

Every real actuator has a limit: a heater has a maximum power, a valve can only open fully, a motor driver has a current limit. When the controller asks for more than the limit, the plant gets only the limit, and the error falls slowly. Meanwhile the integral keeps adding up that error. By the time the output reaches the target, the integral has grown far larger than the steady state needs, and it holds the actuator at full power past the target until enough negative error has built up to unwind it. The result is overshoot and a long recovery, called **integral windup**. The simplest cure, **conditional integration**, stops integrating while the actuator is saturated and the error is pushing it further into saturation.

::: math
\[ u_{\text{applied}} = \operatorname{clip}(u, -u_{\max}, u_{\max}), \qquad \dot I = \begin{cases} 0 & \text{if saturated and } \operatorname{sign} e = \operatorname{sign} u \\ K_i e & \text{otherwise} \end{cases} \]
In code: limit the PID loop's actuator to |u| ≤ 1.1, only 10% more than the steady state needs, and compare the step response with and without conditional integration against the unlimited loop; record the largest value the integral reaches.
:::

Predict before running: with the limit, will the loop without anti-windup overshoot more or less than the unlimited loop's 0.6%?

```python type
rows = []
plt.figure(figsize=(7, 3))
for name, c in [("no limit", PID(2.5, 0.6, 2.0)), ("limit 1.1, plain integral", PID(2.5, 0.6, 2.0, u_lim=1.1)),
                ("limit 1.1, conditional integration", PID(2.5, 0.6, 2.0, u_lim=1.1, anti_windup=True))]:
    t, y, u = simulate(plant, c)
    os_, ts = metrics(t, y)
    rows.append({"loop": name, "overshoot %": round(os_, 1), "settling time": round(ts, 2), "largest integral": round(c.I_max, 3)})
    plt.plot(t, y, label=name)
print(pd.DataFrame(rows).to_string(index=False))
print("integral needed at rest: 1.0 (the plant needs u = 1 to hold y = 1)")
plt.axhline(1, color="gray", lw=0.5); plt.xlim(0, 30); plt.xlabel("t"); plt.legend(fontsize=8); plt.title("integral windup"); plt.show()
```

```output
                              loop  overshoot %  settling time  largest integral
                          no limit          0.6           3.37             1.020
         limit 1.1, plain integral          9.9          18.98             1.574
limit 1.1, conditional integration          0.0          13.09             1.000
integral needed at rest: 1.0 (the plant needs u = 1 to hold y = 1)
```

With the actuator limited to 1.1, the plant can only rise slowly, and the plain integral accumulates the large early errors. It grows to 1.57, well past the value of 1.0 that the steady state needs, so when the output reaches the target the controller is still pushing, the response overshoots by about 10%, and it takes 19 s to settle. Conditional integration freezes the integral while the actuator is pinned at its limit, so it never exceeds 1.0. The output then rises as fast as the limit allows and arrives with no overshoot, settling in 13 s, six seconds sooner. No controller can beat the actuator, though: with only 10% spare power both limited loops are much slower than the unlimited one. Windup is common in practice because large setpoint changes and startups saturate the actuator, and nearly every industrial PID controller has some form of anti-windup.

## 3. The derivative: kicks and noise

The derivative term causes two practical problems. When the setpoint jumps, the error jumps with it, and its derivative is enormous for one time step: a **derivative kick** that slams the actuator. The plant's output cannot jump, so taking the derivative of −y instead of e gives the same damping against the plant's motion without the kick. The second problem is noise. Differentiation multiplies a component at frequency ω by ω, so high-frequency sensor noise is amplified, and with a small time step dt the derivative of noise of size σ is of size σ/dt. The usual cure is a low-pass filter on the derivative, Kd s/(Tf s + 1), with a time constant Tf a fraction of the time scales that matter.

::: math
\[ D = K_d\frac{d}{dt}(-y) \;\text{(no kick)}, \qquad D(s) = \frac{K_d s}{T_f s + 1}\,(-Y(s)), \qquad \operatorname{sd}\!\left(\frac{\Delta n}{dt}\right) \approx \frac{\sqrt 2\,\sigma}{dt} \]
In code: step the setpoint from 0 to 1 at t = 5 with sensor noise of standard deviation 0.002; compare derivative on error with derivative on measurement, each with and without a filter of Tf = 0.1, by the peak control effort, the noise in u late in the run, and the step response.
:::

Predict before running: the noise is only 0.002. How large will the resulting jitter in the control signal be without the filter?

```python type
r_step = lambda t: 1.0 if t >= 5 else 0.0
rows = []
for d_meas in (False, True):
    for Tf in (0.0, 0.1):
        t, y, u = simulate(plant, PID(2.5, 0.6, 2.0, d_on_measurement=d_meas, Tf=Tf), r=r_step, noise=0.002, seed=1)
        after = t >= 5
        os_, ts = metrics(t[after] - 5, y[after])
        rows.append({"derivative of": "measurement" if d_meas else "error", "filter Tf": Tf, "peak |u|": round(np.abs(u).max(), 1),
                     "sd of u for t > 30": round(u[t > 30].std(), 3), "overshoot %": round(os_, 2), "settling after step": round(ts, 2)})
print(pd.DataFrame(rows).to_string(index=False))
print(f"predicted unfiltered derivative noise: Kd * sqrt(2) * sigma / dt = {2.0 * math.sqrt(2) * 0.002 / 0.01:.3f}")
```

```output
derivative of  filter Tf  peak |u|  sd of u for t > 30  overshoot %  settling after step
        error        0.0     203.1               0.587         0.02                10.70
        error        0.1      20.7               0.043         0.02                10.68
  measurement        0.0       3.9               0.587         0.57                 3.36
  measurement        0.1       2.7               0.043         0.73                 3.54
predicted unfiltered derivative noise: Kd * sqrt(2) * sigma / dt = 0.566
```

Taking the derivative of the error produces a kick of 200 in the control signal at the moment of the setpoint step, two hundred times the steady value of 1; even filtered, it peaks at about 21. The kick also changes the response itself: it throws the output most of the way to the target at once and leaves a slow tail, settling in 10.7 s instead of 3.4 s. Taking the derivative of the measurement removes the kick: the peak control effort is under 4. The noise column shows the second problem. Without a filter, sensor noise of 0.002 becomes jitter of about 0.59 in the control signal, close to the predicted Kd√2σ/dt = 0.57, which would wear out a valve or make a motor buzz. The filter cuts the jitter by more than ten times at almost no cost in response. Real PID controllers use both measures: derivative on measurement and a filtered derivative.

## 4. Tuning rules

Choosing Kp, Ki and Kd is called **tuning**. In 1942 Ziegler and Nichols proposed a recipe that needs only one experiment: increase a proportional gain until the loop oscillates steadily, and note that critical gain Ku and the oscillation period Pu. Their PID setting is Kp = 0.6Ku, integral time Ti = Pu/2 (so Ki = Kp/Ti) and derivative time Td = Pu/8 (so Kd = Kp Td). The rule was designed for fast recovery from disturbances, and it is known to give oscillatory setpoint responses. Modern rules use a simple model instead. For a plant that is a lag τ plus a delay θ, the SIMC rule (Skogestad, 2003) sets a desired closed-loop time constant τc, often equal to θ, and gives a PI controller with Kp = τ/(k(τc + θ)) and Ti = min(τ, 4(τc + θ)).

The feedback lesson found Ku = 8.502 and Pu = 7.44 s for the plant 1/(10s + 1) with a 2 s delay. Here those numbers tune a controller.

::: math
\[ \text{ZN PID: } K_p = 0.6K_u,\; T_i = \tfrac{P_u}{2},\; T_d = \tfrac{P_u}{8}; \qquad \text{ZN PI: } K_p = 0.45K_u,\; T_i = \tfrac{P_u}{1.2}; \qquad \text{SIMC PI: } K_p = \frac{\tau}{k(\tau_c + \theta)},\; T_i = \min(\tau, 4(\tau_c + \theta)) \]
In code: tune the delayed plant with Ziegler–Nichols PID, Ziegler–Nichols PI and SIMC PI with τc = θ; simulate a setpoint step and, at t = 60, a load disturbance of −0.5 at the plant input; compare overshoot, settling, the disturbance dip, the integrated absolute error after the disturbance and the largest control effort.
:::

Predict before running: which controller will recover best from the disturbance, and which will give the calmest setpoint response?

```python type
fopdt = ([1.0], [10.0, 1.0])
Ku, Pu, tau, theta = 8.502, 7.44, 10.0, 2.0
tuned = {
    "Ziegler-Nichols PID": (0.6 * Ku, 0.6 * Ku / (Pu / 2), 0.6 * Ku * Pu / 8),
    "Ziegler-Nichols PI": (0.45 * Ku, 0.45 * Ku / (Pu / 1.2), 0.0),
    "SIMC PI (tau_c = theta)": (tau / (theta + theta), tau / (theta + theta) / min(tau, 4 * (theta + theta)), 0.0),
}
load = lambda t: -0.5 if t >= 60 else 0.0
rows = []
fig, ax = plt.subplots(figsize=(7, 3))
for name, (Kp, Ki, Kd) in tuned.items():
    t, y, u = simulate(fopdt, PID(Kp, Ki, Kd, d_on_measurement=True, Tf=0.1), T=120, delay=theta, dist=load)
    first = t < 60
    os_, ts = metrics(t[first], y[first])
    iae = float(np.sum(np.abs(1 - y[~first])) * 0.01)
    rows.append({"rule": name, "Kp": round(Kp, 3), "Ki": round(Ki, 3), "Kd": round(Kd, 3), "overshoot %": round(os_, 1),
                 "settling": round(ts, 1), "disturbance dip": round(1 - y[~first].min(), 3), "IAE after load": round(iae, 2), "largest u": round(u.max(), 1)})
    ax.plot(t, y, label=name)
print(pd.DataFrame(rows).to_string(index=False))
ax.axhline(1, color="gray", lw=0.5); ax.set_xlabel("t"); ax.legend(fontsize=8); ax.set_title("setpoint step, then a load disturbance at t = 60"); plt.show()
```

```output
                   rule    Kp    Ki    Kd  overshoot %  settling  disturbance dip  IAE after load  largest u
    Ziegler-Nichols PID 5.101 1.371 4.744         56.7      19.1            0.099            0.45        7.8
     Ziegler-Nichols PI 3.826 0.617 0.000         44.0      20.8            0.128            0.81        5.1
SIMC PI (tau_c = theta) 2.500 0.250 0.000          4.1      12.2            0.146            1.99        3.0
```

The table shows the trade-off that every tuning makes. Ziegler–Nichols PID recovers fastest from the load disturbance: the smallest dip and the smallest integrated error. But it overshoots the setpoint by more than half the step and rings for nearly 20 s. Ziegler–Nichols PI overshoots a little less, 44%, but recovers from the disturbance more slowly. SIMC PI is the calm one: a 4% overshoot and the shortest settling, with less than half the control effort, but the disturbance pulls the output down further and the error lasts longer, an integrated error four times that of Ziegler–Nichols PID. The derivative here is taken of the measurement, so the setpoint step causes no kick even with the large Ziegler–Nichols Kd. In practice, the tuning rule gives a starting point, and the final choice depends on whether setpoint tracking, disturbance rejection or actuator wear matters most.

::: challenge A PI step with anti-windup [medium]
Write `pi_step(I, e, Kp, Ki, dt, u_lim)` returning the pair (u, I_new) for one step of a PI controller: compute u = Kp·e + I, clip it to [−u_lim, u_lim], and add Ki·e·dt to the integral unless the output was clipped and e has the same sign as the unclipped u.
```python starter
def pi_step(I, e, Kp, Ki, dt, u_lim):
    u = Kp * e + I
    return min(max(u, -u_lim), u_lim), I + Ki * e * dt
```
```python solution
def pi_step(I, e, Kp, Ki, dt, u_lim):
    u = Kp * e + I
    u_sat = min(max(u, -u_lim), u_lim)
    if u_sat != u and np.sign(e) == np.sign(u):
        return u_sat, I
    return u_sat, I + Ki * e * dt
```
```python test
_u, _I = pi_step(0.2, 0.1, 2.0, 1.0, 0.1, 1.0)
assert abs(_u - 0.4) < 1e-12 and abs(_I - 0.21) < 1e-12, "Unsaturated: integrate normally."
_u, _I = pi_step(0.5, 1.0, 2.0, 1.0, 0.1, 1.0)
assert _u == 1.0 and _I == 0.5, "Saturated high with positive error: freeze the integral."
_u, _I = pi_step(3.0, -0.5, 2.0, 1.0, 0.1, 1.0)
assert _u == 1.0 and abs(_I - 2.95) < 1e-12, "Saturated but the error points back: keep integrating to unwind."
"SUCCESS: You wrote an anti-windup PI step."
```
Hint: compare the clipped and unclipped values to detect saturation, and compare signs with np.sign.
:::

## 5. Running on a computer: the sample time

A digital controller reads the sensor, computes u and holds that value until the next sample, Ts seconds later. Holding the input constant over a sample period delays it by Ts/2 on average, so sampling acts roughly like a delay of Ts/2. A delay costs phase, ωc·Ts/2 radians at the crossover frequency ωc, and that phase comes straight out of the phase margin. The derivative and integral are computed from samples too, which adds further error when Ts is not small. A common rule is to sample at least ten times per rise time, or so that ωc·Ts is below about 0.2.

::: math
\[ u(t) = u_k \text{ for } kT_s \le t < (k+1)T_s \;\approx\; \text{delay } \tfrac{T_s}{2}, \qquad \Delta\text{PM} \approx \omega_c\frac{T_s}{2}\cdot\frac{180^\circ}{\pi} \]
In code: compute the crossover frequency and phase margin of the PID loop around 1/(s + 1)³ from its frequency response; then run the controller only every Ts seconds, holding u in between, for several sample times, and compare the step responses with the phase margin predicted after subtracting ωcTs/2.
:::

Predict before running: the loop settles in about 3.4 s. At what sample time will the response start to degrade noticeably?

```python type
Kp, Ki, Kd = 2.5, 0.6, 2.0
L = lambda w: (Kp + Ki / (1j * w) + Kd * 1j * w) / (1j * w + 1) ** 3
wc = brentq(lambda w: abs(L(w)) - 1, 0.05, 10)
pm = 180 + math.degrees(np.angle(L(wc)))
print(f"crossover {wc:.3f} rad/s, phase margin {pm:.1f} deg with continuous control")

def simulate_sampled(plant, ctrl, Ts, T=40.0, dt=0.01):
    Ad, Bd, Cd = make_plant(*plant, dt)
    ctrl.dt = Ts
    n, every = int(round(T / dt)), int(round(Ts / dt))
    t = np.arange(n) * dt; x = np.zeros(len(Ad)); y = np.zeros(n); u_held = 0.0
    for k in range(n):
        y[k] = Cd @ x
        if k % every == 0:
            u_held = ctrl(1.0, y[k])          # the computer runs once per sample period
        x = Ad @ x + Bd * u_held              # and holds u in between
    return t, y

rows = []
for Ts in (0.01, 0.1, 0.2, 0.4, 0.8):
    t, y = simulate_sampled(plant, PID(Kp, Ki, Kd), Ts)
    os_, ts = metrics(t, y)
    rows.append({"sample time Ts": Ts, "wc*Ts": round(wc * Ts, 2), "predicted PM (deg)": round(pm - math.degrees(wc * Ts / 2), 1),
                 "overshoot %": round(os_, 2), "settling time": round(ts, 2)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
crossover 1.012 rad/s, phase margin 73.8 deg with continuous control
 sample time Ts  wc*Ts  predicted PM (deg)  overshoot %  settling time
           0.01   0.01                73.5         0.58           3.37
           0.10   0.10                70.9         0.91           3.26
           0.20   0.20                68.0         1.38           3.08
           0.40   0.40                62.2         3.10           7.94
           0.80   0.81                50.6        15.85          16.62
```

With continuous control the loop has a generous phase margin. Sampling every 0.1 or 0.2 s changes almost nothing: ωcTs is small, the margin loses only a few degrees, and the response is as good as before. At 0.4 s the margin has shrunk noticeably, the overshoot grows and the settling time more than doubles, and at 0.8 s the loop overshoots by about 16% and takes over 16 s to settle: the computer is now too slow for the loop. The predicted margin explains the trend, though not every detail, because the discrete derivative also changes with Ts. This is why control computers in fast systems run at kilohertz rates, and why the controller's sample time is a design decision, not an afterthought. The next lesson describes systems by state-space models, which handle many inputs and outputs and lead to controllers that use every internal variable of the plant.

## Reference: PID control

- u = Kp e + Ki∫e + Kd de/dt; P alone leaves the error 1/(1 + Kp G(0)); I removes steady error; D adds damping and allows higher gains.
- Windup: saturation plus integration overshoots; conditional integration freezes the integral while the actuator is pinned and the error pushes further.
- Derivative on measurement removes setpoint kicks; filter the derivative, Kd s/(Tf s + 1), because noise σ becomes about Kd√2σ/dt.
- Ziegler–Nichols PID: Kp = 0.6Ku, Ti = Pu/2, Td = Pu/8, aggressive; SIMC PI: Kp = τ/(k(τc + θ)), Ti = min(τ, 4(τc + θ)), calmer.
- Sampling acts like a delay Ts/2 and costs ωcTs/2 of phase margin; keep ωcTs below about 0.2.

As a transfer task, take the plant 1/(10s + 1) with a 2 s delay, limit its actuator to |u| ≤ 2, and tune a PI controller with anti-windup that settles a unit step within 2% in under 25 s with less than 5% overshoot; then check how much sensor noise the loop tolerates before the control signal's jitter exceeds 0.1. The next lesson is state-space models.
