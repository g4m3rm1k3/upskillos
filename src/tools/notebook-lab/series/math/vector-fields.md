# Vector fields

A **vector field** attaches an arrow to every point: the wind velocity at each place on a weather map, the gravitational pull at each point in space, the force on a test charge near a wire, the direction of steepest ascent on a hill. Mathematically it is a function F from points to vectors, F(x, y) = (P(x, y), Q(x, y)) in the plane. Where a scalar function answers "how much?", a vector field answers "how much, and which way?".

Two ideas make vector fields useful. The first is the picture: arrows on a grid, or streamlines that follow the arrows, reveal sources, sinks, swirls and stagnation points at a glance. The second is motion: a particle carried by a velocity field follows a **flow line**, a curve whose tangent at each point is the field there, found by solving the differential equation r′(t) = F(r(t)).

This lesson draws and classifies basic fields, computes flow lines and the quantities they conserve, models the flow of air around a cylinder and the lift of a spinning ball, finds the points where the gravity of the Earth and the Moon balance, and shows why the simplest method of following a flow line goes wrong.

Prerequisites: [Jacobians in depth](#/notebook-lab?lesson=math-jacobians), [directional derivatives and the gradient](#/notebook-lab?lesson=math-directional-derivatives) and [triple integrals](#/notebook-lab?lesson=math-triple-integrals). Run the demos in order: the first one imports the libraries the rest use.

## 1. Pictures of fields

A field is drawn by sampling it on a grid and placing an arrow at each grid point (a quiver plot), or by drawing curves that follow the arrows (a stream plot). Four fields cover most of what appears near any point of a smooth field: a **source** F = (x, y), whose arrows point outward; a **rotation** F = (−y, x), whose arrows circle the origin; a **saddle** F = (x, −y), which pulls in along one axis and pushes out along the other; and a **shear** F = (y, 0), where neighbouring layers slide past each other like a deck of cards.

::: math
\[ \mathbf F(x, y) = \big(P(x, y),\ Q(x, y)\big); \qquad \text{source } (x, y),\quad \text{rotation } (-y, x),\quad \text{saddle } (x, -y),\quad \text{shear } (y, 0) \]
In code: sample each field on a 15 × 15 grid of [−2, 2]², report its largest and average arrow length and where it is zero, and draw the four quiver plots with streamlines.
:::

Predict before running: which of the four fields is zero along a whole line, not just at one point?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate, optimize

fields = {"source": lambda x, y: (x, y), "rotation": lambda x, y: (-y, x),
          "saddle": lambda x, y: (x, -y), "shear": lambda x, y: (y, 0 * x)}
g = np.linspace(-2, 2, 15)
X, Y = np.meshgrid(g, g)
rows = []
fig, axes = plt.subplots(1, 4, figsize=(13, 3.4))
for ax, (name, F) in zip(axes, fields.items()):
    U, V = F(X, Y)
    mag = np.hypot(U, V)
    zeros = np.argwhere(mag < 1e-12)
    rows.append({"field": name, "largest length": round(mag.max(), 3), "average length": round(mag.mean(), 3),
                 "grid points where zero": len(zeros)})
    ax.streamplot(X, Y, U, V, color="0.75", density=0.7)
    ax.quiver(X, Y, U, V)
    ax.set_title(name); ax.set_aspect("equal")
print(pd.DataFrame(rows).to_string(index=False))
plt.show()
```

```output
   field  largest length  average length  grid points where zero
  source           2.828           1.637                       1
rotation           2.828           1.637                       1
  saddle           2.828           1.637                       1
   shear           2.000           1.067                      15
```

The source, rotation and saddle have the same arrow lengths, √(x² + y²), so a table of lengths cannot tell them apart: only the directions differ, which is why the picture matters. Each of those three is zero at the origin only, at one grid point. The shear field is zero at all 15 grid points along the line y = 0, where the layers do not move. The streamlines show the behaviour: lines leaving the origin for the source, circles for the rotation, hyperbolas for the saddle and horizontal lines for the shear. Near a point where a smooth field is zero, its Jacobian matrix decides which of these pictures it looks like.

::: challenge The velocity of a point vortex [easy]
A point vortex of strength Γ at (x₀, y₀) moves fluid anticlockwise around it with speed Γ/(2πr) at distance r. Write `vortex(x, y, x0, y0, G)` returning the velocity (u, v) = Γ/(2πr²) · (−(y − y₀), x − x₀), working on arrays.
```python starter
def vortex(x, y, x0, y0, G):
    dx, dy = x - x0, y - y0
    r2 = dx ** 2 + dy ** 2
    return G / (2 * np.pi * r2) * dy, G / (2 * np.pi * r2) * (-dx)
```
```python solution
def vortex(x, y, x0, y0, G):
    dx, dy = x - x0, y - y0
    r2 = dx ** 2 + dy ** 2
    return G / (2 * np.pi * r2) * (-dy), G / (2 * np.pi * r2) * dx
```
```python test
_u, _v = vortex(1.0, 0.0, 0.0, 0.0, 2 * np.pi)
assert abs(_u) < 1e-12 and abs(_v - 1.0) < 1e-12, "At (1, 0) an anticlockwise vortex moves fluid straight up."
_u, _v = vortex(np.array([3.0]), np.array([4.0]), 0.0, 0.0, 2 * np.pi)
assert abs(np.hypot(_u, _v)[0] - 0.2) < 1e-12 and abs(_u[0] * 3 + _v[0] * 4) < 1e-12, "Speed 1/r, perpendicular to the radius."
_u, _v = vortex(2.0, 1.0, 1.0, 1.0, 4 * np.pi)
assert abs(_u) < 1e-12 and abs(_v - 2.0) < 1e-12, "A vortex that is not at the origin."
"SUCCESS: You wrote a vortex velocity field."
```
Hint: Anticlockwise rotation turns the radius vector (dx, dy) into (−dy, dx).
:::

## 2. Flow lines and what they conserve

A **flow line** (also called an integral curve or trajectory) of F is a curve r(t) with r′(t) = F(r(t)). For the rotation field, x′ = −y and y′ = x, so d/dt (x² + y²) = 2x(−y) + 2y(x) = 0: the distance from the origin is conserved, the flow lines are circles, and the trip around takes time 2π whatever the radius. For the saddle, d/dt (xy) = x(−y) + y(x) = 0, so the flow lines are hyperbolas xy = constant. For the vortex field of the challenge, the flow lines are circles too, but the speed is 1/r, so the trip around takes 2πr²: inner circles are completed much faster than outer ones, which is why a whirlpool winds dye into a spiral.

::: math
\[ \mathbf r'(t) = \mathbf F(\mathbf r(t)); \qquad \frac{d}{dt}H(\mathbf r(t)) = \nabla H\cdot\mathbf F = 0 \implies H \text{ is constant along flow lines} \]
In code: integrate flow lines of the rotation, saddle and vortex fields with solve_ivp, report how much x² + y² or xy changes along each, and measure the time to go once around for the rotation and vortex fields at radii 0.5, 1 and 2.
:::

Predict before running: for the vortex with Γ = 2π, how long does one circuit take at radius 2?

```python type
def run(F, p0, T):
    return integrate.solve_ivp(lambda t, p: F(*p), (0, T), p0, rtol=1e-10, atol=1e-12, dense_output=True)
s = run(lambda x, y: (-y, x), [1.5, 0.0], 10)
r2 = s.y[0] ** 2 + s.y[1] ** 2
print(f"rotation: x^2 + y^2 ranges over [{r2.min():.10f}, {r2.max():.10f}]")
s = run(lambda x, y: (x, -y), [0.2, 3.0], 2)
xy = s.y[0] * s.y[1]
print(f"saddle: xy ranges over [{xy.min():.10f}, {xy.max():.10f}]; position at t = 2: ({s.y[0, -1]:.4f}, {s.y[1, -1]:.4f})")
def period(F, r0):
    ev = lambda t, p: p[1]
    ev.direction = 1
    sol = integrate.solve_ivp(lambda t, p: F(*p), (0, 100), [r0, -1e-12], events=ev, rtol=1e-10, atol=1e-12)
    return sol.t_events[0][1] if len(sol.t_events[0]) > 1 else sol.t_events[0][0]
vort = lambda x, y: (-y / (x * x + y * y), x / (x * x + y * y))
for r0 in (0.5, 1.0, 2.0):
    print(f"radius {r0}: rotation period {period(lambda x, y: (-y, x), r0):.6f}, vortex period {period(vort, r0):.6f} (2 pi r^2 = {2 * math.pi * r0 ** 2:.6f})")
```

```output
rotation: x^2 + y^2 ranges over [2.2499999995, 2.2500000000]
saddle: xy ranges over [0.6000000000, 0.6000000001]; position at t = 2: (1.4778, 0.4060)
radius 0.5: rotation period 6.283185, vortex period 1.570796 (2 pi r^2 = 1.570796)
radius 1.0: rotation period 6.283185, vortex period 6.283185 (2 pi r^2 = 6.283185)
radius 2.0: rotation period 6.283185, vortex period 25.132741 (2 pi r^2 = 25.132741)
```

Along the rotation flow line, x² + y² stays at 2.25 to ten decimal places, and along the saddle flow line xy stays at 0.6 while the particle shoots out along the x-axis and in along the y-axis. The rotation field takes time 2π to go around at every radius, like a rigid turntable. The vortex takes 2πr²: a quarter of that time at radius 0.5, four times as long at radius 2. Finding a conserved quantity H with ∇H · F = 0 is the most powerful way to understand a flow, because it gives the shapes of the flow lines without solving any equations of motion.

## 3. Air flowing past a cylinder

Engineers model steady air or water flow around obstacles with velocity fields. For a uniform stream of speed U flowing past a cylinder of radius R, the classical ideal-flow solution is u = U(1 − R²(x² − y²)/r⁴), v = −2UR²xy/r⁴ outside the cylinder. On the surface the flow is tangent to the cylinder with speed 2U |sin θ|: zero at the front and back (**stagnation points**) and twice the stream speed over the top and bottom. Bernoulli's law, p + ½ρq² = constant along streamlines, turns speed into pressure.

The pressure is symmetric front-to-back, so this ideal flow exerts no drag at all, a result called **d'Alembert's paradox** (real air has viscosity and a wake). Adding a vortex of strength Γ around the cylinder, as a spinning ball drags air around with it, changes the surface speed to |2U sin θ + Γ/(2πR)| and produces a sideways force ρUΓ, the **Magnus effect** that makes a spinning ball curve.

::: math
\[ q(\theta) = \Big|2U\sin\theta + \frac{\Gamma}{2\pi R}\Big|, \qquad p = p_\infty + \tfrac12\rho\,(U^2 - q^2), \qquad F_x = -\oint p\cos\theta\,R\,d\theta, \quad F_y = -\oint p\sin\theta\,R\,d\theta = \rho U\Gamma \]
In code: check that the velocity field is tangent to the cylinder and find the largest surface speed; integrate the pressure around the cylinder for Γ = 0 and for Γ = 3, with ρ = 1.2 kg/m³, U = 10 m/s, R = 0.1 m; draw the streamlines.
:::

Predict before running: for Γ = 0, which way does the net pressure force on the cylinder point?

```python type
Ustream, R, rho = 10.0, 0.1, 1.2
def cyl(x, y):
    r2 = x * x + y * y
    return Ustream * (1 - R ** 2 * (x * x - y * y) / r2 ** 2), -2 * Ustream * R ** 2 * x * y / r2 ** 2
th = np.linspace(0, 2 * np.pi, 721)
u, v = cyl(R * np.cos(th), R * np.sin(th))
normal = u * np.cos(th) + v * np.sin(th)
speed = np.hypot(u, v)
print(f"on the surface: largest normal component {np.abs(normal).max():.2e}; largest speed {speed.max():.4f} (2U = {2 * Ustream}) at {np.degrees(th[speed.argmax()]):.0f} degrees")
for G in (0.0, 3.0):
    q = lambda t: abs(2 * Ustream * math.sin(t) + G / (2 * math.pi * R))
    p = lambda t: 0.5 * rho * (Ustream ** 2 - q(t) ** 2)
    Fx = -integrate.quad(lambda t: p(t) * math.cos(t) * R, 0, 2 * math.pi, limit=200)[0]
    Fy = -integrate.quad(lambda t: p(t) * math.sin(t) * R, 0, 2 * math.pi, limit=200)[0]
    print(f"Gamma = {G}: force per metre of cylinder Fx = {Fx:.2e} N, Fy = {Fy:.4f} N (rho U Gamma = {rho * Ustream * G:.4f})")
gx = np.linspace(-0.4, 0.4, 200)
GX, GY = np.meshgrid(gx, gx)
UU, VV = cyl(GX, GY)
outside = GX ** 2 + GY ** 2 > R ** 2
UU, VV = np.where(outside, UU, np.nan), np.where(outside, VV, np.nan)
fig, ax = plt.subplots(figsize=(5, 5))
ax.streamplot(GX, GY, UU, VV, density=1.3)
ax.add_patch(plt.Circle((0, 0), R, color="0.6"))
ax.set_aspect("equal"); ax.set_title("ideal flow past a cylinder")
plt.show()
```

```output
on the surface: largest normal component 5.72e-15; largest speed 20.0000 (2U = 20.0) at 90 degrees
Gamma = 0.0: force per metre of cylinder Fx = 2.80e-15 N, Fy = 0.0000 N (rho U Gamma = 0.0000)
Gamma = 3.0: force per metre of cylinder Fx = 4.17e-15 N, Fy = 36.0000 N (rho U Gamma = 36.0000)
```

On the surface the velocity has no component through the cylinder (up to rounding), and the speed reaches 2U = 20 m/s at the top, 90°, while it is zero at the front and back. With no circulation, integrating the pressure all the way around gives zero force in both directions: the high pressure at the front stagnation point is exactly cancelled by the same high pressure at the back, d'Alembert's paradox. With circulation Γ = 3 m²/s the air moves faster over the top than under the bottom, the pressure is lower on top, and the net sideways force is 36 N per metre of cylinder, exactly ρUΓ. The same integral, with circulation produced by a wing's shape instead of spin, is the Kutta–Joukowski explanation of how wings lift.

## 4. Where gravity balances

The gravitational field of a mass M is g = −GM r̂/r², pointing at the mass with strength falling as the inverse square of distance, and the fields of several masses add as vectors. Between the Earth and the Moon there is a point where their pulls cancel: (1 − μ)/d_E² = μ/d_M², where μ ≈ 0.01215 is the Moon's share of the total mass. Solving gives d_E = 1/(1 + √(μ/(1 − μ))) of the way, about 90%.

But spacecraft parked between the Earth and the Moon orbit the Earth with the Moon, so in a frame rotating with them they also feel a centrifugal field ω²r. The point where the **effective field** is zero is the Lagrange point L1, closer to the Earth, and the same reasoning gives L2 beyond the Moon. The demo works in units where the Earth–Moon distance, the total mass and the rotation rate are all 1.

::: math
\[ \mathbf g_{\text{eff}}(\mathbf r) = -\frac{(1-\mu)(\mathbf r - \mathbf r_E)}{\lVert\mathbf r - \mathbf r_E\rVert^3} - \frac{\mu(\mathbf r - \mathbf r_M)}{\lVert\mathbf r - \mathbf r_M\rVert^3} + \omega^2\,\mathbf r_\perp, \qquad \mathbf r_E = (-\mu, 0),\ \mathbf r_M = (1-\mu, 0) \]
In code: find where the two pulls alone cancel, by formula and by brentq; find L1 and L2 as zeros of the effective field on the x-axis; report their distances from the Earth in units of the Earth–Moon distance and in kilometres (384,400 km).
:::

Predict before running: is L1 closer to the Earth or to the Moon than the point where the two pulls alone balance?

```python type
mu = 0.01215
xE, xM = -mu, 1 - mu
pull = lambda x: -(1 - mu) * (x - xE) / abs(x - xE) ** 3 - mu * (x - xM) / abs(x - xM) ** 3
eff = lambda x: pull(x) + x
dE_formula = 1 / (1 + math.sqrt(mu / (1 - mu)))
x_bal = optimize.brentq(pull, xE + 0.5, xM - 0.01)
x_L1 = optimize.brentq(eff, xE + 0.5, xM - 0.01)
x_L2 = optimize.brentq(eff, xM + 0.01, 2.0)
D = 384_400
for name, x in (("pulls balance", x_bal), ("L1", x_L1), ("L2", x_L2)):
    print(f"{name}: x = {x:.5f}, distance from Earth {x - xE:.5f} of the Earth-Moon distance = {(x - xE) * D:,.0f} km, from the Moon {abs(x - xM) * D:,.0f} km")
print(f"formula for the balance point: {dE_formula:.5f}")
```

```output
pulls balance: x = 0.88802, distance from Earth 0.90017 of the Earth-Moon distance = 346,025 km, from the Moon 38,375 km
L1: x = 0.83692, distance from Earth 0.84907 of the Earth-Moon distance = 326,382 km, from the Moon 58,018 km
L2: x = 1.15568, distance from Earth 1.16783 of the Earth-Moon distance = 448,914 km, from the Moon 64,514 km
formula for the balance point: 0.90017
```

The two pulls cancel 90% of the way to the Moon, about 38,400 km from the Moon's centre, and brentq agrees with the formula. In the rotating frame L1 is closer to the Earth, about 85% of the way and roughly 58,000 km from the Moon, because in the rotating frame the outward centrifugal field adds to the Moon's pull, so the balancing pull of the Earth must be stronger, which happens closer to the Earth. L2, about 64,500 km beyond the Moon, is where the combined pull of both bodies supplies exactly the force needed to orbit with the Moon. The Sun–Earth versions of these points are where telescopes such as the James Webb Space Telescope are parked.

## 5. Following a flow line step by step

Most flow lines cannot be found by hand, so they are traced numerically, and the simplest method, Euler's method r_{k+1} = r_k + h F(r_k), has a geometric flaw. For the rotation field each step moves along the tangent to the circle, which always leads slightly outside it: the radius grows by the factor √(1 + h²) per step, and after many turns the computed particle spirals far out of its orbit. Higher-order methods such as Heun's (a predictor–corrector average) and the classical fourth-order Runge–Kutta method sample the field at several points within the step and stay on the circle far longer.

::: math
\[ \text{Euler: } \mathbf r_{k+1} = \mathbf r_k + h\mathbf F(\mathbf r_k) \implies \lVert\mathbf r_{k+1}\rVert = \sqrt{1 + h^2}\,\lVert\mathbf r_k\rVert \text{ for rotation}; \qquad \text{RK4 error per step} \propto h^5 \]
In code: trace the rotation field from (1, 0) for ten turns with step h = 0.1 by Euler, Heun and RK4; report the final radius and the distance from the true final position, and the Euler radius predicted by (1 + h²)^{n/2}.
:::

Predict before running: after ten turns with Euler's method, will the radius be closer to 1.1, 3 or 20?

```python type
Frot = lambda p: np.array([-p[1], p[0]])
def euler_step(F, p, h):
    return p + h * F(p)
def heun_step(F, p, h):
    k1 = F(p); k2 = F(p + h * k1)
    return p + h / 2 * (k1 + k2)
def rk4_step(F, p, h):
    k1 = F(p); k2 = F(p + h / 2 * k1); k3 = F(p + h / 2 * k2); k4 = F(p + h * k3)
    return p + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
h = 0.1
n = int(round(10 * 2 * math.pi / h))
T = n * h
truth = np.array([math.cos(T), math.sin(T)])
for name, step in (("Euler", euler_step), ("Heun", heun_step), ("RK4", rk4_step)):
    p = np.array([1.0, 0.0])
    for _ in range(n):
        p = step(Frot, p, h)
    print(f"{name:5s}: final radius {np.linalg.norm(p):.8f}, distance from the true position {np.linalg.norm(p - truth):.2e}")
print(f"{n} steps; Euler radius predicted by (1 + h^2)^(n/2) = {(1 + h * h) ** (n / 2):.4f}")
```

```output
Euler: final radius 22.74633169, distance from the true position 2.18e+01
Heun : final radius 1.00788079, distance from the true position 1.05e-01
RK4  : final radius 0.99999564, distance from the true position 5.23e-05
628 steps; Euler radius predicted by (1 + h^2)^(n/2) = 22.7463
```

After ten turns Euler's method has the particle about 23 times farther out than it should be, exactly as the formula (1 + h²)^{n/2} predicts: the error is not random but a systematic outward drift, because each tangent step leaves the circle. Heun's method drifts much more slowly, to radius 1.0079, and RK4 keeps the radius equal to 1 to within a few millionths and the position within 0.00005 of the truth. For long simulations, of planets, molecules or particles in a fluid, the choice of method matters as much as the field itself, and methods designed to conserve quantities like the radius exactly, called symplectic or geometric integrators, are often used.

::: challenge A Runge–Kutta flow line [medium]
Write `rk4_path(F, p0, h, n)` returning an (n + 1) × 2 array of points on the flow line of F (a function taking and returning a NumPy array of length 2) starting at p0, using n steps of the classical fourth-order Runge–Kutta method.
```python starter
def rk4_path(F, p0, h, n):
    out = [np.asarray(p0, float)]
    for _ in range(n):
        p = out[-1]
        out.append(p + h * F(p))
    return np.array(out)
```
```python solution
def rk4_path(F, p0, h, n):
    out = [np.asarray(p0, float)]
    for _ in range(n):
        p = out[-1]
        k1 = F(p); k2 = F(p + h / 2 * k1); k3 = F(p + h / 2 * k2); k4 = F(p + h * k3)
        out.append(p + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4))
    return np.array(out)
```
```python test
_P = rk4_path(lambda p: np.array([-p[1], p[0]]), [1.0, 0.0], 2 * np.pi / 200, 200)
assert _P.shape == (201, 2) and np.linalg.norm(_P[-1] - [1, 0]) < 1e-7, "One full turn of the rotation field returns to the start."
_Q = rk4_path(lambda p: np.array([p[0], -p[1]]), [1.0, 1.0], 0.01, 100)
assert abs(_Q[-1, 0] - np.e) < 1e-8 and abs(_Q[-1, 1] - np.exp(-1)) < 1e-8, "Saddle flow: x = e^t, y = e^-t."
assert np.allclose(_Q[:, 0] * _Q[:, 1], 1, atol=1e-9), "xy is conserved along the saddle flow line."
"SUCCESS: You traced a flow line with RK4."
```
Hint: Sample the field four times per step: at the start, twice at the midpoint, and at the end, and weight them 1, 2, 2, 1.
:::

## Reference: vector fields

- A vector field assigns a vector to each point: F = (P, Q); quiver plots show arrows, stream plots show flow lines.
- Basic local pictures: source, rotation, saddle, shear.
- Flow lines solve r′ = F(r); H is conserved when ∇H · F = 0 (circles for rotation, hyperbolas xy = c for the saddle).
- Point vortex: speed Γ/(2πr), period 2πr².
- Ideal flow past a cylinder: surface speed 2U|sin θ|, no drag (d'Alembert), circulation gives lift ρUΓ (Magnus, Kutta–Joukowski).
- Gravity fields add as vectors; the Earth–Moon balance point is at 90%, L1 at about 85% of the distance.
- Euler's method spirals outward on rotation by √(1 + h²) per step; RK4 stays on the circle.

As a transfer task, draw the electric field of a dipole, a charge +1 at (−1, 0) and −1 at (1, 0), with a stream plot; trace a few field lines with your RK4 function starting near the positive charge, and check that they end at the negative charge. Then find the points where the field of three equal charges at the corners of an equilateral triangle is zero. The next lesson looks at fields that are gradients of a scalar potential, and how to recognise them: gradient fields and potentials.
