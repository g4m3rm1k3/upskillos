# Rigid-body rotation

Roll a hoop, a solid disc and a ball down the same ramp, and the ball wins every time, whatever their masses and sizes. Toss a book in the air spinning about its longest or shortest axis and it spins steadily; spin it about the middle axis and it tumbles, flipping over again and again. In 1985 the cosmonaut Vladimir Dzhanibekov watched a wing nut spinning off a bolt in weightlessness do exactly that, flipping every few seconds. A spinning top does not fall over but circles slowly; the Earth's axis wobbles with a period of over a year. All of these come from how rotation works for solid objects, **rigid bodies**, and from a set of three differential equations written down by Leonhard Euler in 1758.

[Orbits](#/notebook-lab?lesson=math-orbits) used the conservation of angular momentum for a point mass. A rigid body adds a new ingredient: its mass is spread out, described by **moments of inertia**, and its angular momentum need not point along its axis of spin. This lesson computes moments of inertia and uses them to explain the rolling race, derives the instability of the middle axis from Euler's equations and measures its growth rate, explains why a gyroscope precesses instead of falling, and predicts the wobble of the Earth's axis.

Prerequisites: [orbits](#/notebook-lab?lesson=math-orbits), [equilibria and stability](#/notebook-lab?lesson=math-equilibria-and-stability) and [the cross product](#/notebook-lab?lesson=math-the-cross-product). Run the demos in order: the first one imports the libraries the rest use.

## 1. Moments of inertia and the rolling race

A rotating body's kinetic energy is ½Iω², where the **moment of inertia** I = ∫r² dm adds up every bit of mass weighted by the square of its distance from the axis. Mass far from the axis counts for much more. A hoop of mass m and radius R has all its mass at distance R, so I = mR². A solid disc has I = ½mR², and a solid ball only ⅖mR², because much of its mass sits close to the centre. Writing I = kmR², the number k describes the shape alone.

When an object rolls without slipping, it must spin as well as move: ω = v/R. Some of the energy released by going downhill goes into spinning, ½kmv², instead of moving, ½mv². The energy balance mgh = ½mv²(1 + k) gives an acceleration down a slope of angle θ of g sin θ/(1 + k), independent of mass and radius. The shape with the smallest k wins: a ball beats a disc, which beats a hoop, and a frictionless sliding block, with no spin at all, beats them all.

::: math
\[ I = \int r^2\,dm = k\,mR^2, \qquad a = \frac{g\sin\theta}{1 + k}, \qquad k_{\text{hoop}} = 1,\ k_{\text{disc}} = \tfrac12,\ k_{\text{ball}} = \tfrac25,\ k_{\text{shell}} = \tfrac23 \]
In code: compute a solid ball's moment of inertia by integrating thin discs with `quad`, then race five objects down a 2 m ramp at 30° and print their times and finishing speeds.
:::

Predict before running: does a hollow ball (a shell) beat a solid disc?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp, quad

m, R = 1.0, 0.1
rho = m / (4 / 3 * math.pi * R ** 3)
I_ball = quad(lambda z: 0.5 * math.pi * rho * (R * R - z * z) ** 2, -R, R)[0]
print(f"solid ball: I by integration {I_ball:.6e}, formula 2/5 m R^2 = {0.4 * m * R * R:.6e}")
g, L, theta = 9.81, 2.0, math.radians(30)
for name, k in (("sliding block (no friction)", 0.0), ("solid ball", 0.4), ("solid disc", 0.5), ("hollow ball", 2 / 3), ("hoop", 1.0)):
    acc = g * math.sin(theta) / (1 + k)
    print(f"{name:28s} k = {k:.3f}: acceleration {acc:.3f} m/s^2, time {math.sqrt(2 * L / acc):.3f} s, speed at the bottom {math.sqrt(2 * acc * L):.3f} m/s")
```

```output
solid ball: I by integration 4.000000e-03, formula 2/5 m R^2 = 4.000000e-03
sliding block (no friction)  k = 0.000: acceleration 4.905 m/s^2, time 0.903 s, speed at the bottom 4.429 m/s
solid ball                   k = 0.400: acceleration 3.504 m/s^2, time 1.068 s, speed at the bottom 3.744 m/s
solid disc                   k = 0.500: acceleration 3.270 m/s^2, time 1.106 s, speed at the bottom 3.617 m/s
hollow ball                  k = 0.667: acceleration 2.943 m/s^2, time 1.166 s, speed at the bottom 3.431 m/s
hoop                         k = 1.000: acceleration 2.452 m/s^2, time 1.277 s, speed at the bottom 3.132 m/s
```

Adding up thin discs gives exactly ⅖mR² for the ball. The frictionless block reaches the bottom of the ramp first, in 0.903 s, followed by the solid ball (1.068 s), the solid disc (1.106 s), the hollow ball (1.166 s) and the hoop (1.277 s). The hollow ball loses to the solid disc because more of its mass is far from the centre. None of the times depend on the mass or radius chosen.

::: challenge Rolling down a ramp [easy]
Write `rolling_time(k, length, angle_deg, g=9.81)` returning the time for an object with I = kmR² to roll from rest down a ramp of the given length and angle without slipping.
```python starter
def rolling_time(k, length, angle_deg, g=9.81):
    return math.sqrt(2 * length / (g * math.sin(math.radians(angle_deg))))
```
```python solution
def rolling_time(k, length, angle_deg, g=9.81):
    acc = g * math.sin(math.radians(angle_deg)) / (1 + k)
    return math.sqrt(2 * length / acc)
```
```python test
assert abs(rolling_time(0.4, 2, 30) - 1.0690) < 1e-3, "The solid ball from the demo."
assert abs(rolling_time(1.0, 2, 30) / rolling_time(0.0, 2, 30) - math.sqrt(2)) < 1e-12, "A hoop takes sqrt 2 times as long as a sliding block."
assert rolling_time(0.5, 2, 30) < rolling_time(2 / 3, 2, 30), "Solid disc beats hollow ball."
"SUCCESS: You timed the rolling race."
```
Hint: The acceleration is g sin θ/(1 + k); from rest, the time to cover a distance L is √(2L/a).
:::

## 2. The tumbling middle axis

A body spinning freely in space conserves its angular momentum L, but L is the inertia matrix times ω, and for a body that is not symmetric they need not point the same way. In axes fixed to the body, along its three **principal axes**, Euler's equations describe how the spin components change: I₁ω₁′ = (I₂ − I₃)ω₂ω₃, and two more obtained by cycling 1 → 2 → 3 → 1. There are no external forces in them, yet the spin can change, because the body's own rotation carries its axes around.

Spinning exactly about any principal axis is an equilibrium. Spinning about the axis of largest or smallest moment is stable: a small wobble stays small. Spinning about the middle axis is unstable: a tiny wobble grows until the body flips over, then flips back, again and again. This is the **intermediate axis theorem**, also called the tennis racket theorem or the Dzhanibekov effect. Energy and the size of L are conserved throughout, which the demo checks.

::: math
\[ I_1\omega_1' = (I_2 - I_3)\,\omega_2\omega_3, \qquad I_2\omega_2' = (I_3 - I_1)\,\omega_3\omega_1, \qquad I_3\omega_3' = (I_1 - I_2)\,\omega_1\omega_2 \]
In code: with I = (1, 2, 3), spin about each axis at rate 1 with a 0.001 disturbance in the other components, simulate 100 time units, and report how far the main spin component strays, how many times it flips sign, and whether energy and |L|² stay constant.
:::

Predict before running: spinning about axis 2 with a disturbance of only 0.001, does the body ever flip completely?

```python type
I1, I2, I3 = 1.0, 2.0, 3.0
def euler_eqs(t, w):
    return [(I2 - I3) * w[1] * w[2] / I1, (I3 - I1) * w[2] * w[0] / I2, (I1 - I2) * w[0] * w[1] / I3]
I = np.array([I1, I2, I3])
ts = np.linspace(0, 100, 20001)
for axis in range(3):
    w0 = np.full(3, 1e-3); w0[axis] = 1.0
    w = solve_ivp(euler_eqs, (0, 100), w0, t_eval=ts, rtol=1e-11, atol=1e-13).y
    main = w[axis]
    flips = int(np.sum(np.sign(main[1:]) != np.sign(main[:-1])))
    energy = 0.5 * np.sum(I[:, None] * w ** 2, axis=0)
    L2 = np.sum((I[:, None] * w) ** 2, axis=0)
    print(f"spin about axis {axis + 1} (I = {I[axis]:.0f}): main component between {main.min():+.4f} and {main.max():+.4f}; sign flips {flips}; energy drift {np.ptp(energy):.1e}, |L|^2 drift {np.ptp(L2):.1e}")
    if axis == 1:
        plt.plot(ts, main, label="omega_2, spin about the middle axis")
plt.xlabel("t"); plt.legend(); plt.show()
```

```output
spin about axis 1 (I = 1): main component between +1.0000 and +1.0000; sign flips 0; energy drift 1.2e-14, |L|^2 drift 4.6e-14
spin about axis 2 (I = 2): main component between -1.0000 and +1.0000; sign flips 4; energy drift 2.6e-10, |L|^2 drift 1.0e-09
spin about axis 3 (I = 3): main component between +1.0000 and +1.0000; sign flips 0; energy drift 1.0e-14, |L|^2 drift 6.9e-14
```

Spinning about axis 1 or axis 3, the main component barely moves, staying at 1.0000 to four decimals. Spinning about axis 2, the middle one, the disturbance grows until ω₂ swings all the way from +1 to −1 and back: the body flips completely, changing sign four times in 100 time units, with long steady stretches between quick flips, just as Dzhanibekov's wing nut did. Energy and |L|² stay constant to 10⁻⁹ or better in all three runs: the flips happen without any change in either.

## 3. How fast the wobble grows

Linearising Euler's equations about steady spin ω₂ = Ω around the middle axis shows why it is unstable. With ω₂ ≈ Ω, the equations for the small components ω₁ and ω₃ become linear: I₁ω₁′ = (I₂ − I₃)Ωω₃ and I₃ω₃′ = (I₁ − I₂)Ωω₁. Combining them gives ω₁″ = λ²ω₁ with λ² = Ω²(I₁ − I₂)(I₂ − I₃)/(I₁I₃). For the middle axis both brackets are negative, so λ² > 0 and the disturbance grows like e^{λt}. For the largest or smallest axis, the corresponding expression is negative and the disturbance only oscillates.

The growth rate also predicts the time between flips: starting from a disturbance δ, the wobble needs roughly ln(1/δ)/λ to grow to full size. A smaller disturbance delays the flip only logarithmically, which is why a carefully thrown object still tumbles quickly. The demo measures the growth rate from the simulation and compares the waiting time for the first flip with this estimate.

::: math
\[ \omega_1'' = \lambda^2\omega_1, \qquad \lambda = \Omega\sqrt{\frac{(I_1 - I_2)(I_2 - I_3)}{I_1 I_3}}, \qquad t_{\text{flip}} \approx \frac{\ln(1/\delta)}{\lambda} \]
In code: fit the early exponential growth of ω₁ for spin about the middle axis, compare with λ, and time the first flip for disturbances of 10⁻², 10⁻⁴ and 10⁻⁶.
:::

Predict before running: making the disturbance 100 times smaller, from 10⁻⁴ to 10⁻⁶, delays the first flip by how much?

```python type
lam = math.sqrt((I1 - I2) * (I2 - I3) / (I1 * I3))
ts = np.linspace(0, 40, 40001)
w = solve_ivp(euler_eqs, (0, 40), [1e-6, 1.0, 1e-6], t_eval=ts, rtol=1e-12, atol=1e-15).y
window = (np.abs(w[0]) > 1e-5) & (np.abs(w[0]) < 1e-2) & (ts < 25)
rate = np.polyfit(ts[window], np.log(np.abs(w[0][window])), 1)[0]
print(f"measured growth rate {rate:.4f}; predicted lambda = {lam:.4f}")
for delta in (1e-2, 1e-4, 1e-6):
    flip = lambda t, w: w[1]
    flip.terminal = True
    sol = solve_ivp(euler_eqs, (0, 200), [delta, 1.0, delta], events=flip, rtol=1e-12, atol=1e-15)
    print(f"disturbance {delta:.0e}: first flip (omega_2 = 0) at t = {sol.t_events[0][0]:.2f}; ln(1/delta)/lambda = {math.log(1 / delta) / lam:.2f}")
```

```output
measured growth rate 0.5775; predicted lambda = 0.5774
disturbance 1e-02: first flip (omega_2 = 0) at t = 10.92; ln(1/delta)/lambda = 7.98
disturbance 1e-04: first flip (omega_2 = 0) at t = 18.89; ln(1/delta)/lambda = 15.95
disturbance 1e-06: first flip (omega_2 = 0) at t = 26.87; ln(1/delta)/lambda = 23.93
```

The measured growth rate matches λ = √(1/3) ≈ 0.577 to three decimals. The first flip comes at t = 10.9, 18.9 and 26.9 for disturbances of 10⁻², 10⁻⁴ and 10⁻⁶: each hundredfold reduction adds the same delay, 8.0 time units, which is ln 100/λ. The estimate ln(1/δ)/λ captures that spacing exactly, though it falls short of each flip time by the same 2.9 time units, the time the wobble takes to grow from "large" to a full flip, where the linear approximation no longer holds.

::: challenge Growth rate of the tumble [medium]
Write `tumble_rate(I1, I2, I3, omega)` returning the growth rate λ of a small wobble when a body with principal moments I1 < I2 < I3 spins at rate omega about the middle axis (moment I2).
```python starter
def tumble_rate(I1, I2, I3, omega):
    return omega * (I3 - I1) / I2
```
```python solution
def tumble_rate(I1, I2, I3, omega):
    return omega * math.sqrt((I1 - I2) * (I2 - I3) / (I1 * I3))
```
```python test
assert abs(tumble_rate(1, 2, 3, 1) - rate) < 1e-3, "Matches the growth measured in the simulation."
assert abs(tumble_rate(1, 2, 3, 5) - 5 * math.sqrt(1 / 3)) < 1e-12, "Faster spin, proportionally faster tumble."
assert tumble_rate(1, 1.01, 3, 1) < tumble_rate(1, 2, 3, 1), "A middle moment close to the smallest gives a slow tumble."
"SUCCESS: You predicted how fast the middle axis tumbles."
```
Hint: λ² = Ω²(I₁ − I₂)(I₂ − I₃)/(I₁I₃); both brackets are negative for the middle axis, so the product is positive.
:::

## 4. Why a gyroscope precesses

Hold a spinning bicycle wheel by one end of its axle and let go of the other end, and instead of falling it swings slowly sideways, its axle staying horizontal. The rotational form of Newton's law explains it: torque equals the rate of change of angular momentum, L′ = τ. For a fast-spinning wheel, L points along the axle with size I_sω_s. Gravity pulling down on the wheel's centre, a distance d from the support, exerts a torque d·(axle direction) × (weight), which is horizontal and perpendicular to the axle.

So the torque changes the *direction* of L without changing its size, swinging it sideways around the vertical: **precession**, at the rate Ω = mgd/(I_sω_s). The faster the wheel spins, the slower it precesses, because a larger angular momentum is harder to turn. This is the **gyroscopic approximation**, accurate when Ω is much smaller than ω_s; for slow spins, extra wobbles called nutation appear. Gyroscopes stabilise ships and spacecraft, and the same physics makes the Earth's axis precess once every 26,000 years under the pull of the Sun and Moon.

::: math
\[ \mathbf L' = \boldsymbol\tau = d\,\hat{\mathbf L}\times(-mg\,\hat{\mathbf z}), \qquad |\mathbf L| = I_s\omega_s \text{ constant}, \qquad \Omega = \frac{mgd}{I_s\omega_s} \]
In code: for a 1 kg disc of radius 10 cm on an axle 10 cm long, spinning at 100 rad/s, integrate L′ = τ from a horizontal start, measure the precession period, compare with 2π/Ω, and repeat at 50 and 200 rad/s.
:::

Predict before running: halving the spin rate does what to the precession rate?

```python type
mw, rw, d = 1.0, 0.1, 0.1
I_s = 0.5 * mw * rw ** 2
for w_s in (50.0, 100.0, 200.0):
    def gyro(t, Lv):
        axle = Lv / np.linalg.norm(Lv)
        return np.cross(d * axle, [0.0, 0.0, -mw * g])
    cross_y = lambda t, Lv: Lv[1]
    cross_y.direction = 1
    sol = solve_ivp(gyro, (0, 20), [I_s * w_s, 0.0, 0.0], events=cross_y, rtol=1e-11, atol=1e-13)
    period = sol.t_events[0][1] - sol.t_events[0][0] if len(sol.t_events[0]) > 1 else float("nan")
    Omega = mw * g * d / (I_s * w_s)
    print(f"spin {w_s:5.0f} rad/s: precession period {period:.4f} s, formula 2 pi/Omega = {2 * math.pi / Omega:.4f} s; Omega = {Omega:.3f} rad/s; axle height stays {sol.y[2].max():.1e}")
```

```output
spin    50 rad/s: precession period 1.6012 s, formula 2 pi/Omega = 1.6012 s; Omega = 3.924 rad/s; axle height stays 0.0e+00
spin   100 rad/s: precession period 3.2024 s, formula 2 pi/Omega = 3.2024 s; Omega = 1.962 rad/s; axle height stays 0.0e+00
spin   200 rad/s: precession period 6.4049 s, formula 2 pi/Omega = 6.4049 s; Omega = 0.981 rad/s; axle height stays 0.0e+00
```

At 100 rad/s the wheel precesses with a period of 3.20 s, exactly 2π/Ω with Ω = 1.962 rad/s. Halving the spin to 50 rad/s doubles the precession rate, period 1.60 s, and doubling the spin halves it, period 6.40 s. The axle never rises or falls: the vertical component of L stays zero, because the torque is always horizontal. The model is the gyroscopic approximation, which ignores the small nutation that a real released wheel would show.

::: challenge Precession rate [easy]
Write `precession_rate(m, d, I_s, omega_s, g=9.81)` returning the gyroscopic precession rate Ω in rad/s.
```python starter
def precession_rate(m, d, I_s, omega_s, g=9.81):
    return m * g * d * I_s * omega_s
```
```python solution
def precession_rate(m, d, I_s, omega_s, g=9.81):
    return m * g * d / (I_s * omega_s)
```
```python test
assert abs(precession_rate(1, 0.1, 0.005, 100) - 1.962) < 1e-9, "The demo's wheel."
assert abs(precession_rate(1, 0.1, 0.005, 50) / precession_rate(1, 0.1, 0.005, 100) - 2) < 1e-12, "Half the spin, twice the precession."
"SUCCESS: You computed a gyroscope's precession."
```
Hint: The torque mgd turns an angular momentum of size I_sω_s; the angle swept per second is the torque divided by the angular momentum.
:::

## 5. The wobble of the Earth

The Earth is slightly flattened, bulging at the equator, so its moment of inertia about the polar axis, I₃, is about 0.33% larger than about an equatorial axis, I₁ = I₂. For a symmetric body like this, Euler's equations are easy to solve: ω₃ stays constant, and the small components ω₁ and ω₂ rotate around the axis at the rate ω₃(I₃ − I₁)/I₁. If the Earth's spin axis is slightly tilted from its axis of symmetry, the spin axis wanders around the pole in a small circle: **free precession**, also called **Euler's wobble**.

With ω₃ one turn per day and (I₃ − I₁)/I₁ ≈ 1/305, Euler predicted in 1765 a wobble of 305 days. When it was finally detected in 1891 by Seth Carlo Chandler, its period was about 433 days, longer than predicted. The difference comes from the Earth not being rigid: its mantle and oceans yield slightly to the wobble, which lengthens the period. The rigid-body prediction was close enough to be found, and its error measured the Earth's elasticity.

::: math
\[ I_1 = I_2: \quad \omega_3 = \text{const}, \qquad \omega_1 + i\omega_2 = (\omega_1 + i\omega_2)_0\, e^{i\Omega t}, \qquad \Omega = \omega_3\frac{I_3 - I_1}{I_1} \]
In code: simulate Euler's equations for the Earth (ω₃ = 2π per day, (I₃ − I₁)/I₁ = 0.00328) with a small tilt of the spin axis, measure the period of the wobble in days, and compare with 1/0.00328 and with the observed Chandler period of 433 days.
:::

Predict before running: the polar moment is only 0.33% larger than the equatorial one. Is the wobble period closer to a day, a month or a year?

```python type
ell = 0.00328
Ie, Ip = 1.0, 1.0 + ell
def earth(t, w):
    return [(Ie - Ip) * w[1] * w[2] / Ie, (Ip - Ie) * w[2] * w[0] / Ie, 0.0]
w3 = 2 * math.pi
ts = np.linspace(0, 1000, 100001)
w = solve_ivp(earth, (0, 1000), [1e-6 * w3, 0.0, w3], t_eval=ts, rtol=1e-11, atol=1e-16).y
ups = ts[1:][(w[1][:-1] < 0) & (w[1][1:] >= 0)]
print(f"wobble period from simulation: {np.mean(np.diff(ups)):.1f} days; prediction 1/ell = {1 / ell:.1f} days; observed Chandler wobble about 433 days")
print(f"tilt of the spin axis stays {np.hypot(w[0], w[1]).min() / w3:.3e} to {np.hypot(w[0], w[1]).max() / w3:.3e} radians")
```

```output
wobble period from simulation: 304.9 days; prediction 1/ell = 304.9 days; observed Chandler wobble about 433 days
tilt of the spin axis stays 1.000e-06 to 1.000e-06 radians
```

The simulated wobble has a period of 304.9 days, matching the rigid-body prediction 1/0.00328 ≈ 304.9, between a month and a year. The tilt of the spin axis stays fixed in size while its direction circles round. The observed Chandler wobble, at about 433 days, is 42% slower, the signature of the Earth's flexibility, which no rigid-body model includes.

## Reference: rigid-body rotation

- Moment of inertia I = ∫r² dm = kmR²; rolling acceleration g sin θ/(1 + k): ball (⅖) beats disc (½) beats shell (⅔) beats hoop (1).
- Euler's equations I₁ω₁′ = (I₂ − I₃)ω₂ω₃ and cyclic; energy and |L| conserved.
- Spin about the largest or smallest axis is stable; about the middle axis it tumbles with growth rate Ω√((I₁ − I₂)(I₂ − I₃)/(I₁I₃)).
- Gyroscope: L′ = τ turns L sideways; precession rate Ω = mgd/(I_sω_s).
- Symmetric body: free precession at ω₃(I₃ − I₁)/I₁; Earth: 305 days predicted, 433 observed (Chandler wobble, elasticity).

As a transfer task, a smartphone measures 15 × 7.5 × 0.8 cm and has a uniform mass of 200 g. Compute its three principal moments of inertia (for a box, I = m(b² + c²)/12 about the axis along a), predict which spin axis is unstable, and how long a 1% wobble takes to become a full flip if it is tossed spinning at 10 rad/s. Then simulate the toss to check. The next lesson begins a new topic, the mathematics of chance: sample spaces and events.
