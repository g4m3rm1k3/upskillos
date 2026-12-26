# Drag and terminal velocity

A skydiver leaving a plane accelerates for about ten seconds and then falls at a steady 200 km/h, no faster, however long the fall. A raindrop falls at a few metres per second, not at the hundreds it would reach in a vacuum. A fly ball in baseball lands far shorter than the parabola from school physics predicts, and the angle that throws it farthest is not 45°. All of this is **drag**, the force a fluid exerts on an object moving through it. Drag grows with speed, so it eventually balances gravity, and the speed where it does is the **terminal velocity**.

[Newton's second law](#/notebook-lab?lesson=math-newtons-second-law) treated drag proportional to speed, which gives exponential approach to terminal speed. That law holds for tiny or slow objects. For anything larger than a dust grain moving at everyday speeds, drag grows with the *square* of the speed, which changes the mathematics: exponentials become hyperbolic functions. This lesson solves the quadratic-drag fall exactly, decides which drag law applies using the Reynolds number, finds the best launch angle for a baseball, shows how the two laws differ when an object coasts to a stop, and explains why a ball thrown upwards takes longer to come down than to go up.

Prerequisites: [Runge–Kutta and solve_ivp](#/notebook-lab?lesson=math-runge-kutta), [separable equations](#/notebook-lab?lesson=math-separable-equations) and [Newton's second law](#/notebook-lab?lesson=math-newtons-second-law). Run the demos in order: the first one imports the libraries the rest use.

## 1. Falling with quadratic drag

At everyday sizes and speeds, air drag has magnitude ½ρC_dAv², where ρ is the air density (about 1.225 kg/m³ at sea level), A the area facing the flow, and C_d the **drag coefficient**, a number that depends on shape: about 0.47 for a sphere, 1.0 to 1.3 for a person falling belly-down. The falling object obeys mv′ = mg − ½ρC_dAv². Setting v′ = 0 gives the terminal velocity v_T = √(2mg/(ρC_dA)).

The equation is separable, and with partial fractions its solution from rest is v(t) = v_T tanh(gt/v_T). The **hyperbolic tangent** tanh rises from 0 and levels off at 1, much like 1 − e^{−x} but approaching faster at the end: tanh x = 1 − 2e^{−2x} + …. Integrating once more gives the distance fallen, (v_T²/g) ln cosh(gt/v_T). The natural time scale is v_T/g: a skydiver with v_T = 55 m/s reaches 76% of terminal speed after v_T/g ≈ 5.6 s and 99.5% after three times that.

::: math
\[ m v' = mg - \tfrac12\rho C_d A v^2, \qquad v_T = \sqrt{\frac{2mg}{\rho C_d A}}, \qquad v(t) = v_T\tanh\frac{gt}{v_T}, \qquad x(t) = \frac{v_T^2}{g}\ln\cosh\frac{gt}{v_T} \]
In code: for an 80 kg skydiver belly-down (C_dA = 0.53 m²) and head-down (C_dA = 0.18 m²), compute the terminal velocity, compare the tanh formula with `solve_ivp`, and find the time and distance to reach 95% of terminal speed.
:::

Predict before running: how far does the belly-down skydiver fall before reaching 95% of terminal speed?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

g, rho = 9.81, 1.225
m = 80.0
for label, CdA in (("belly-down", 0.53), ("head-down", 0.18)):
    vT = math.sqrt(2 * m * g / (rho * CdA))
    sol = solve_ivp(lambda t, s: [s[1], g - 0.5 * rho * CdA * s[1] ** 2 / m], (0, 30), [0.0, 0.0], t_eval=[5, 10, 20], rtol=1e-11, atol=1e-11)
    t95 = vT / g * math.atanh(0.95)
    x95 = vT ** 2 / g * math.log(math.cosh(g * t95 / vT))
    print(f"{label}: terminal {vT:.2f} m/s ({vT * 3.6:.0f} km/h); time to 95% {t95:.2f} s after falling {x95:.0f} m")
    for tt, xs, vs in zip(sol.t, *sol.y):
        print(f"   t = {tt:2.0f} s: v formula {vT * math.tanh(g * tt / vT):.4f}, solve_ivp {vs:.4f}; fallen {vT ** 2 / g * math.log(math.cosh(g * tt / vT)):.1f} m (solve_ivp {xs:.1f})")
```

```output
belly-down: terminal 49.17 m/s (177 km/h); time to 95% 9.18 s after falling 287 m
   t =  5 s: v formula 37.3966, solve_ivp 37.3966; fallen 106.4 m (solve_ivp 106.4)
   t = 10 s: v formula 47.3831, solve_ivp 47.3831; fallen 325.4 m (solve_ivp 325.4)
   t = 20 s: v formula 49.1351, solve_ivp 49.1351; fallen 812.6 m (solve_ivp 812.6)
head-down: terminal 84.37 m/s (304 km/h); time to 95% 15.75 s after falling 845 m
   t =  5 s: v formula 44.1811, solve_ivp 44.1811; fallen 116.3 m (solve_ivp 116.3)
   t = 10 s: v formula 69.3464, solve_ivp 69.3464; fallen 408.4 m (solve_ivp 408.4)
   t = 20 s: v formula 82.7737, solve_ivp 82.7737; fallen 1191.3 m (solve_ivp 1191.3)
```

Belly-down, the terminal velocity is 49.2 m/s, about 177 km/h; head-down it is 84.4 m/s, about 304 km/h, the speed at which competitive speed skydivers fall. The tanh formula agrees with the numerical solution to four decimals in speed and to the metre in distance. Belly-down, 95% of terminal speed comes after 9.2 s and about 287 m of fall; head-down, it takes 15.8 s and about 845 m, because a higher terminal speed takes proportionally longer to reach.

::: challenge Terminal velocity [easy]
Write `terminal_velocity(m, Cd, A, rho=1.225, g=9.81)` returning the terminal velocity of an object of mass m with drag coefficient Cd and frontal area A under quadratic drag.
```python starter
def terminal_velocity(m, Cd, A, rho=1.225, g=9.81):
    return m * g / (0.5 * rho * Cd * A)
```
```python solution
def terminal_velocity(m, Cd, A, rho=1.225, g=9.81):
    return math.sqrt(2 * m * g / (rho * Cd * A))
```
```python test
assert abs(terminal_velocity(80, 1.0, 0.53) - math.sqrt(2 * 80 * 9.81 / (1.225 * 0.53))) < 1e-9, "The belly-down skydiver."
assert abs(terminal_velocity(4 * 80, 1.0, 0.53) / terminal_velocity(80, 1.0, 0.53) - 2) < 1e-12, "Four times the mass: twice the terminal velocity."
assert abs(terminal_velocity(0.0027, 0.47, math.pi * 0.02 ** 2) - 8.557) < 0.001, "A 2.7 g table-tennis ball, 40 mm across, falls at only about 8.6 m/s."
"SUCCESS: You computed a terminal velocity."
```
Hint: Set mg = ½ρC_dAv² and solve for v. Drag grows with v², so a square root appears.
:::

## 2. Which drag law? The Reynolds number

Drag is not always quadratic. For very small or slow objects, such as fog droplets, pollen and bacteria, the fluid flows smoothly around the object and the drag is proportional to speed: **Stokes drag**, F = 3πμDv for a sphere of diameter D, where μ is the fluid's viscosity (1.81 × 10⁻⁵ Pa·s for air). For larger, faster objects the flow separates behind the object into a turbulent wake, and the drag becomes quadratic. Which regime applies is decided by a dimensionless number, the **Reynolds number** Re = ρvD/μ, the ratio of inertial to viscous effects.

Stokes drag is accurate for Re below about 1, and quadratic drag with a roughly constant C_d holds for Re from about 1,000 to 200,000. In between, neither formula is exact. Since Re depends on the terminal velocity, which depends on the drag law, the way to decide is to compute the terminal velocity both ways and check each result's Reynolds number. The demo does this for water droplets from fog to heavy rain, and compares with measured terminal speeds of raindrops.

::: math
\[ \text{Stokes: } v_T = \frac{(\rho_w - \rho)gD^2}{18\mu}; \qquad \text{quadratic: } v_T = \sqrt{\frac{4\rho_w gD}{3\rho C_d}}; \qquad Re = \frac{\rho v_T D}{\mu} \]
In code: for droplets of diameter 10 µm, 100 µm, 1 mm and 4 mm, compute the Stokes and quadratic terminal velocities and their Reynolds numbers, and compare with measured values (Gunn and Kinzer, 1949).
:::

Predict before running: which law should fit the 10 µm fog droplet, and how fast does it fall?

```python type
mu, rho_w, Cd_sphere = 1.81e-5, 1000.0, 0.47
measured = {10e-6: 0.003, 100e-6: 0.27, 1e-3: 4.03, 4e-3: 8.83}
print("  diameter   Stokes v (Re)            quadratic v (Re)        measured")
for D, v_meas in measured.items():
    v_st = (rho_w - rho) * g * D ** 2 / (18 * mu)
    v_q = math.sqrt(4 * rho_w * g * D / (3 * rho * Cd_sphere))
    Re = lambda v: rho * v * D / mu
    print(f"  {D * 1e3:7.3f} mm  {v_st:10.4g} m/s ({Re(v_st):9.3g})  {v_q:8.4g} m/s ({Re(v_q):8.3g})  {v_meas} m/s")
```

```output
  diameter   Stokes v (Re)            quadratic v (Re)        measured
    0.010 mm    0.003007 m/s (  0.00204)    0.4766 m/s (   0.323)  0.003 m/s
    0.100 mm      0.3007 m/s (     2.04)     1.507 m/s (    10.2)  0.27 m/s
    1.000 mm       30.07 m/s ( 2.04e+03)     4.766 m/s (     323)  4.03 m/s
    4.000 mm       481.2 m/s (  1.3e+05)     9.533 m/s (2.58e+03)  8.83 m/s
```

For the 10 µm fog droplet, Stokes's law gives 3.0 mm/s with Re = 0.002, well inside its range, and matches the measurement; quadratic drag would be wildly wrong. At 100 µm Stokes gives 0.30 m/s at Re = 2, near the edge of its range, and is still close to the measured 0.27. At 1 mm Stokes predicts an absurd 30 m/s, at a Reynolds number of 2,000 far outside its range; the quadratic law's 4.8 m/s is within 20% of the measured 4.03, slightly high because Re ≈ 320 is in the in-between regime where C_d is larger than 0.47. At 4 mm the quadratic law gives 9.5 m/s against a measured 8.8, within 8%; the remaining gap is because large raindrops flatten into a bun shape with a higher drag coefficient than a sphere. Choosing the drag law is a modelling decision, and the Reynolds number tells you whether you chose well.

## 3. The best angle is not 45°

In a vacuum a projectile's range is v₀² sin(2θ)/g, largest at θ = 45°. With drag, the equations become coupled: the drag force points against the velocity, with magnitude kv² per unit mass, so its components are −kv·vₓ and −kv·v_y with v = √(vₓ² + v_y²). There is no closed-form solution, but `solve_ivp` with an event for landing gives the range at any angle, and a scan over angles finds the best one.

Drag hurts long, high flights most, because they spend longer in the air at high speed. So the best angle with drag is lower than 45°, and the trajectory is no longer symmetric: it climbs at a shallow angle and comes down steeply, short of where the parabola would land. For a batted baseball, whose terminal velocity is only about 40 m/s, the effect is large.

::: math
\[ \mathbf v' = -g\,\hat{\mathbf y} - k\,|\mathbf v|\,\mathbf v, \qquad k = \frac{\rho C_d A}{2m}, \qquad \text{vacuum range } \frac{v_0^2\sin2\theta}{g} \]
In code: for a baseball (m = 0.145 kg, diameter 7.4 cm, C_d = 0.35) hit at 45 m/s, compute the range for angles 20° to 50° with a landing event, find the best angle, and compare with the vacuum range.
:::

Predict before running: how far does the baseball fly at its best angle, compared with the 206 m it would reach in a vacuum?

```python type
mb, Db, Cdb = 0.145, 0.074, 0.35
k = rho * Cdb * math.pi * (Db / 2) ** 2 / (2 * mb)
print(f"k = {k:.5f} per metre; terminal velocity {math.sqrt(g / k):.1f} m/s")
def flight(v0, angle_deg):
    th = math.radians(angle_deg)
    land = lambda t, s: s[1]
    land.terminal, land.direction = True, -1
    rhs = lambda t, s: [s[2], s[3], -k * math.hypot(s[2], s[3]) * s[2], -g - k * math.hypot(s[2], s[3]) * s[3]]
    return solve_ivp(rhs, (0, 30), [0.0, 0.0, v0 * math.cos(th), v0 * math.sin(th)], events=land, rtol=1e-10, atol=1e-10, dense_output=True)
angles = np.arange(20, 50.01, 0.5)
ranges = [flight(45, a).y_events[0][0][0] for a in angles]
best = angles[int(np.argmax(ranges))]
print(f"best angle {best:.1f} deg, range {max(ranges):.1f} m; at 45 deg {ranges[list(angles).index(45.0)]:.1f} m; vacuum best {45 ** 2 / g:.1f} m")
sol = flight(45, best)
ys = sol.sol(np.linspace(0, sol.t_events[0][0], 400))
vx, vy = sol.y_events[0][0][2:]
print(f"at the best angle: peak height {ys[1].max():.1f} m, landing speed {math.hypot(vx, vy):.1f} m/s, landing angle {math.degrees(math.atan2(-vy, vx)):.1f} deg")
plt.plot(ys[0], ys[1], label="with drag"); xv = np.linspace(0, 45 ** 2 / g, 200); plt.plot(xv, xv - g * xv ** 2 / 45 ** 2, "--", label="vacuum, 45 deg")
plt.axis("equal"); plt.legend(); plt.show()
```

```output
k = 0.00636 per metre; terminal velocity 39.3 m/s
best angle 40.0 deg, range 110.2 m; at 45 deg 109.0 m; vacuum best 206.4 m
at the best angle: peak height 29.7 m, landing speed 26.1 m/s, landing angle 54.4 deg
```

The baseball's terminal velocity is about 39 m/s, slower than it is hit, so drag is stronger than gravity at the start. Its best angle is about 40°, giving a range of about 110 m, little more than half the 206 m of the vacuum calculation; at 45° it reaches about 109 m, so the range is not very sensitive to the angle near the best one. The trajectory peaks at about 30 m, and the ball comes down at about 26 m/s, far slower than the 45 m/s it left at, at a steep angle of about 54°, while it rose at 40°: a lopsided curve, as the plot shows.

## 4. Coasting to a stop

Switch off the engine of a boat or stop pedalling a bicycle, and drag alone slows it down. With linear drag, v′ = −kv, the speed decays exponentially, never quite reaching zero, but the total distance is finite: v₀/k. With quadratic drag, v′ = −kv², the solution is v = v₀/(1 + kv₀t), which decays only like 1/t, and the distance ln(1 + kv₀t)/k grows without limit, as the integral of 1/t diverges. A body under pure quadratic drag would coast forever and arbitrarily far.

Real vehicles stop because they also feel a constant resistance, such as rolling friction: v′ = −a − kv². That equation is separable too, and its solution reaches zero in a finite time, (1/√(ak)) arctan(v₀√(k/a)). At high speed the drag dominates and the speed falls fast; at low speed the friction dominates and brings the vehicle to a definite stop. Coast-down tests, which record speed as a car rolls freely, are how engineers measure a and k for a real vehicle.

::: math
\[ v' = -kv:\ x_\infty = \frac{v_0}k; \qquad v' = -kv^2:\ x(t) = \frac{\ln(1 + kv_0t)}{k} \to \infty; \qquad v' = -a - kv^2:\ T_{\text{stop}} = \frac{1}{\sqrt{ak}}\arctan\Big(v_0\sqrt{\frac ka}\Big) \]
In code: for a bicycle coasting from 10 m/s with k = 0.004 per metre and rolling resistance a = 0.05 m/s², compare the distance covered after 1, 10 and 100 minutes under quadratic drag alone and with friction, and find the stopping time and distance.
:::

Predict before running: with rolling friction included, how long does the bicycle take to stop?

```python type
v0, kq, a_r = 10.0, 0.004, 0.05
T_stop = math.atan(v0 * math.sqrt(kq / a_r)) / math.sqrt(a_r * kq)
stopped = lambda t, s: s[1]
stopped.terminal = True
sol = solve_ivp(lambda t, s: [s[1], -a_r - kq * s[1] ** 2], (0, 1000), [0.0, v0], events=stopped, rtol=1e-11, atol=1e-11)
x_stop = math.log(1 + kq * v0 ** 2 / a_r) / (2 * kq)
print(f"with friction: stops at t = {sol.t_events[0][0]:.2f} s (formula {T_stop:.2f}) after {sol.y_events[0][0][0]:.1f} m (formula {x_stop:.1f} m)")
for minutes in (1, 10, 100):
    t = 60 * minutes
    print(f"drag only, after {minutes:3d} min: speed {v0 / (1 + kq * v0 * t):.3f} m/s, distance {math.log(1 + kq * v0 * t) / kq:.0f} m")
```

```output
with friction: stops at t = 87.04 s (formula 87.04) after 274.7 m (formula 274.7 m)
drag only, after   1 min: speed 2.941 m/s, distance 306 m
drag only, after  10 min: speed 0.400 m/s, distance 805 m
drag only, after 100 min: speed 0.041 m/s, distance 1371 m
```

With rolling friction the bicycle stops after about 87 seconds, having covered about 275 m, and the simulation agrees with both formulas. Under quadratic drag alone it would still be moving after 100 minutes, at about 0.04 m/s, having covered about 1.37 km and still adding distance, about ln 10/k ≈ 575 m for every tenfold increase in time, forever. The tiny constant force is what makes stopping possible.

::: challenge Stopping time [medium]
Write `stop_time(v0, a, k)` returning the time for v′ = −a − kv² to bring the speed from v0 to zero (a > 0, k > 0).
```python starter
def stop_time(v0, a, k):
    return v0 / a
```
```python solution
def stop_time(v0, a, k):
    return math.atan(v0 * math.sqrt(k / a)) / math.sqrt(a * k)
```
```python test
assert abs(stop_time(10, 0.05, 0.004) - sol.t_events[0][0]) < 1e-6, "Matches the bicycle simulation."
assert abs(stop_time(10, 0.05, 1e-12) - 200) < 1e-3, "With negligible drag it is v0 / a."
assert stop_time(10, 0.05, 0.004) < stop_time(10, 0.05, 0.001), "More drag stops it sooner."
"SUCCESS: You found the finite stopping time."
```
Hint: Separate: dt = −dv/(a + kv²). The integral of 1/(a + kv²) is arctan(v√(k/a))/√(ak).
:::

## 5. Up is quicker than down

Throw a ball straight up. Without drag, the trip up and the trip down take the same time and the ball returns at its launch speed. With drag, both gravity and drag oppose the motion on the way up, so the ball decelerates faster and reaches a lower height; on the way down, drag opposes gravity, so the ball accelerates more slowly. The descent takes longer than the ascent, and the ball returns slower than it was thrown.

Quadratic drag gives exact formulas for both halves, using the inverse tangent for the climb and the inverse hyperbolic cosine for the fall. The returning speed is v₀v_T/√(v₀² + v_T²), always below both v₀ and v_T. A ball thrown upwards very hard comes back down at nearly its terminal speed, no matter how hard it was thrown, which is why bullets fired straight up are dangerous but far less so than when fired.

::: math
\[ h = \frac{v_T^2}{2g}\ln\Big(1 + \frac{v_0^2}{v_T^2}\Big), \qquad t_{\text{up}} = \frac{v_T}{g}\arctan\frac{v_0}{v_T}, \qquad t_{\text{down}} = \frac{v_T}{g}\operatorname{arccosh} e^{gh/v_T^2}, \qquad v_{\text{back}} = \frac{v_0v_T}{\sqrt{v_0^2 + v_T^2}} \]
In code: throw a ball up at 30 m/s with terminal velocity 20 m/s, compute the height, times up and down and returning speed from the formulas, and check them by simulation with events for the top and the return.
:::

Predict before running: which takes longer, and by roughly what fraction: the trip up or the trip down?

```python type
v0, vT = 30.0, 20.0
kk = g / vT ** 2
h = vT ** 2 / (2 * g) * math.log(1 + v0 ** 2 / vT ** 2)
t_up = vT / g * math.atan(v0 / vT)
t_down = vT / g * math.acosh(math.exp(g * h / vT ** 2))
v_back = v0 * vT / math.sqrt(v0 ** 2 + vT ** 2)
top = lambda t, s: s[1]
top.direction = -1
back = lambda t, s: s[0]
back.terminal, back.direction = True, -1
sol = solve_ivp(lambda t, s: [s[1], -g - kk * abs(s[1]) * s[1]], (0, 20), [0.0, v0], events=[top, back], rtol=1e-11, atol=1e-11)
t_top, t_back = sol.t_events[0][0], sol.t_events[1][0]
print(f"height {h:.3f} m (simulated {sol.y_events[0][0][0]:.3f}); vacuum height {v0 ** 2 / (2 * g):.2f} m")
print(f"time up {t_up:.4f} s (simulated {t_top:.4f}); time down {t_down:.4f} s (simulated {t_back - t_top:.4f})")
print(f"returns at {v_back:.3f} m/s (simulated {abs(sol.y_events[1][0][1]):.3f}), thrown at {v0} m/s")
```

```output
height 24.030 m (simulated 24.030); vacuum height 45.87 m
time up 2.0037 s (simulated 2.0037); time down 2.4358 s (simulated 2.4358)
returns at 16.641 m/s (simulated 16.641), thrown at 30.0 m/s
```

The ball rises only 24.0 m instead of the 45.9 m it would reach in a vacuum. The climb takes 2.00 s and the descent 2.44 s, about 22% longer, and the ball comes back at 16.6 m/s instead of 30 m/s, below even its terminal velocity of 20 m/s. The simulation confirms each formula to three or four decimals.

::: challenge Up and down [medium]
Write `up_and_down(v0, vT, g=9.81)` returning `(t_up, t_down, v_back)` for a ball thrown straight up at v0 with quadratic drag and terminal velocity vT.
```python starter
def up_and_down(v0, vT, g=9.81):
    t = v0 / g
    return t, t, v0
```
```python solution
def up_and_down(v0, vT, g=9.81):
    t_up = vT / g * math.atan(v0 / vT)
    h = vT ** 2 / (2 * g) * math.log(1 + v0 ** 2 / vT ** 2)
    t_down = vT / g * math.acosh(math.exp(g * h / vT ** 2))
    return t_up, t_down, v0 * vT / math.sqrt(v0 ** 2 + vT ** 2)
```
```python test
_u, _d, _v = up_and_down(30, 20)
assert abs(_u - t_top) < 1e-6 and abs(_d - (t_back - t_top)) < 1e-6, "Matches the simulation."
assert _d > _u and _v < 20, "Down takes longer, and the ball returns below terminal speed."
_u2, _d2, _v2 = up_and_down(1, 1000)
assert abs(_u2 - 1 / 9.81) < 1e-6 and abs(_d2 - 1 / 9.81) < 1e-6 and abs(_v2 - 1) < 1e-6, "With negligible drag, the vacuum answers."
"SUCCESS: You solved the vertical throw with drag."
```
Hint: The height is h = (v_T²/2g)ln(1 + v₀²/v_T²). Falling from h, cosh(gt/v_T) = e^{gh/v_T²}, so t_down = (v_T/g) arccosh(e^{gh/v_T²}).
:::

## Reference: drag

- Quadratic drag ½ρC_dAv²: v_T = √(2mg/(ρC_dA)); from rest v = v_T tanh(gt/v_T), x = (v_T²/g) ln cosh(gt/v_T).
- Reynolds number Re = ρvD/μ: Stokes drag 3πμDv for Re ≲ 1, quadratic for Re ≳ 1000; check Re with the computed speed.
- Projectile with drag: v′ = −gŷ − k|v|v; the best angle is below 45°, the path lopsided.
- Coasting: linear drag goes a finite distance v₀/k; quadratic drag alone goes forever; adding a constant a stops it at (1/√(ak)) arctan(v₀√(k/a)).
- Thrown up: lower peak, longer descent than ascent, returns at v₀v_T/√(v₀² + v_T²).

As a transfer task, a 60 kg cyclist on a 10 kg bicycle has C_dA = 0.35 m² riding upright and 0.25 m² crouched, and rolling resistance 0.004 times the weight. Write the equation for coasting down a 5% slope and find the terminal speed in each position. Then simulate a coast-down test on flat ground from 12 m/s, add 2% noise to the recorded speeds, and fit a and k back from the data. The next lesson couples several oscillators together: coupled oscillators.
