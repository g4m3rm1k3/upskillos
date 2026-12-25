# Related rates

Air is pumped into a weather balloon at a steady 100 litres a minute. Is its radius growing steadily too? No: the same volume of air spreads over a larger and larger surface, so the radius grows more and more slowly. A camera on the ground tracks a rocket climbing at constant speed; the camera must turn fast at first, then ever more slowly. In each case two quantities are tied together by a geometric relation, and when one changes at a known rate, the other's rate follows. Finding it is a **related rates** problem, and the method is [implicit differentiation](#/notebook-lab?lesson=math-implicit-differentiation) with respect to time.

This lesson works through the standard patterns: a growing sphere, two objects moving apart, a cone filling with water, a rotating camera and a moving shadow. Each time the recipe is the same. Write the relation between the quantities, differentiate both sides with respect to time using the [chain rule](#/notebook-lab?lesson=math-the-chain-rule), then substitute the values at the moment of interest. Each answer is checked against a simulation that never uses calculus.

Prerequisites: [implicit differentiation](#/notebook-lab?lesson=math-implicit-differentiation) and [the chain rule](#/notebook-lab?lesson=math-the-chain-rule). Run the demos in order: the first one imports the libraries the rest use.

## 1. The method, on an inflating balloon

A spherical balloon's volume is V = (4/3)πr³. Both V and r change with time t. Differentiate both sides with respect to t: the left gives dV/dt, and the right, by the chain rule, gives 4πr² · dr/dt. So dV/dt = 4πr² dr/dt, and dr/dt = (dV/dt)/(4πr²). The factor 4πr² is the balloon's surface area, which makes sense: new air spreads as a thin layer over the whole surface, so the layer's thickness per minute is the volume per minute divided by the area.

Two habits prevent most mistakes. First, differentiate the general relation before substituting numbers; substituting r = 30 first would make r a constant and its rate zero. Second, keep units: if dV/dt is in cm³ per minute and r in cm, then dr/dt comes out in cm per minute.

::: math
\[ V = \tfrac43\pi r^3 \;\Rightarrow\; \frac{dV}{dt} = 4\pi r^2\,\frac{dr}{dt} \;\Rightarrow\; \frac{dr}{dt} = \frac{dV/dt}{4\pi r^2} \]
- Differentiate the relation with respect to t first; substitute the moment's values afterwards.
In code: pump in 100,000 cm³ per minute (100 litres), compute dr/dt at radii 20, 40 and 80 cm, check against a simulation that tracks the radius from the volume, and plot the radius over time.
:::

Predict before running: when the radius doubles, by what factor does its growth rate change?

```python type
import math
import numpy as np
import scipy.optimize as so
import matplotlib.pyplot as plt

Q = 100_000.0
radius_of = lambda V: (3 * V / (4 * math.pi)) ** (1 / 3)
for r in (20.0, 40.0, 80.0):
    formula = Q / (4 * math.pi * r ** 2)
    V = 4 / 3 * math.pi * r ** 3; dt = 1e-4
    sim = (radius_of(V + Q * dt) - radius_of(V - Q * dt)) / (2 * dt)
    print(f"r = {r:4.0f} cm: dr/dt formula {formula:.4f} cm/min, from volumes {sim:.4f} cm/min")
t = np.linspace(0.01, 30, 300)
plt.plot(t, [radius_of(Q * ti) for ti in t]); plt.xlabel("minutes"); plt.ylabel("radius (cm)"); plt.title("steady air, slowing radius")
plt.show()
```

```output
r =   20 cm: dr/dt formula 19.8944 cm/min, from volumes 19.8944 cm/min
r =   40 cm: dr/dt formula 4.9736 cm/min, from volumes 4.9736 cm/min
r =   80 cm: dr/dt formula 1.2434 cm/min, from volumes 1.2434 cm/min
```

At a radius of 20 cm the radius grows about 19.9 cm per minute; at 40 cm, about 4.97; at 80 cm, about 1.24. Doubling the radius quarters the rate, because the surface area grows as r². The rates from the formula match those found by converting volumes to radii directly. The plot shows the radius rising quickly at first and then levelling off, even though air goes in at a constant rate.

::: challenge Inflating a sphere [easy]
Write `radius_rate(dV_dt, r)` returning dr/dt for a sphere of radius r whose volume changes at rate dV_dt, and `area_rate(dV_dt, r)` returning the rate of change of its surface area A = 4πr². For the second, differentiate A with respect to time and use the first function. Raise `ValueError` if r ≤ 0.
```python starter
def radius_rate(dV_dt, r):
    return dV_dt / (4 / 3 * math.pi * r ** 3)

def area_rate(dV_dt, r):
    return 4 * math.pi * r ** 2 * radius_rate(dV_dt, r)
```
```python solution
def radius_rate(dV_dt, r):
    if r <= 0:
        raise ValueError("radius must be positive")
    return dV_dt / (4 * math.pi * r ** 2)

def area_rate(dV_dt, r):
    return 8 * math.pi * r * radius_rate(dV_dt, r)
```
```python test
assert math.isclose(radius_rate(100_000, 20), 100_000 / (4 * math.pi * 400)), "Differentiate V = 4/3 pi r^3: dV/dt = 4 pi r^2 dr/dt."
assert math.isclose(area_rate(100_000, 20), 2 * 100_000 / 20), "dA/dt = 8 pi r dr/dt, which simplifies to 2 (dV/dt) / r."
try:
    radius_rate(1, 0)
except ValueError:
    pass
else:
    assert False, "A sphere of radius 0 has no surface to spread over."
"SUCCESS: You related the rates of a sphere's volume, radius and area."
```
Hint: dV/dt = 4πr² dr/dt, so divide by the surface area, not the volume. For the area, dA/dt = 8πr dr/dt.
:::

## 2. Two objects moving apart

A car heads east from a crossroads at 60 km/h while a lorry, already 30 km north of it, drives north at 40 km/h. How fast is the distance between them growing? Put the crossroads at the origin, the car at (x, 0) and the lorry at (0, y). The distance s satisfies s² = x² + y². Differentiate with respect to time: 2s ds/dt = 2x dx/dt + 2y dy/dt, so ds/dt = (x dx/dt + y dy/dt)/s.

The answer depends on where they are. When the car has just left (x = 0), the distance grows only at the lorry's 40 km/h, because the car's motion is perpendicular to the line between them. Later, both motions point mostly away from each other, and ds/dt approaches √(60² + 40²) ≈ 72 km/h. The formula is the dot product of the relative velocity with the unit vector between them, a connection to [the dot product](#/notebook-lab?lesson=math-the-dot-product).

::: math
\[ s^2 = x^2 + y^2 \;\Rightarrow\; 2s\,\frac{ds}{dt} = 2x\,\frac{dx}{dt} + 2y\,\frac{dy}{dt} \;\Rightarrow\; \frac{ds}{dt} = \frac{x\,\dot x + y\,\dot y}{s} \]
- $\dot x, \dot y$: the speeds dx/dt and dy/dt. The result is the part of the relative velocity along the line between them.
In code: compute ds/dt at several times from the formula and from a direct simulation of positions, and plot the separation speed approaching its limit.
:::

Predict before running: half an hour after the car leaves, is the distance growing faster or slower than 60 km/h?

```python type
vx, vy, y0 = 60.0, 40.0, 30.0
pos = lambda t: (vx * t, y0 + vy * t)
dist = lambda t: math.hypot(*pos(t))
for t in (0.0, 0.5, 1.0, 5.0):
    xx, yy = pos(t); s = dist(t)
    formula = (xx * vx + yy * vy) / s
    sim = (dist(t + 1e-6) - dist(max(t - 1e-6, 0))) / (1e-6 + min(t, 1e-6))
    print(f"t = {t:3.1f} h: x = {xx:5.1f}, y = {yy:5.1f}, s = {s:6.2f} km, ds/dt formula {formula:6.2f}, simulated {sim:6.2f} km/h")
ts = np.linspace(0, 5, 200)
plt.plot(ts, [(vx * vx * t + (y0 + vy * t) * vy) / dist(t) for t in ts]); plt.axhline(math.hypot(vx, vy), ls="--", color="gray")
plt.xlabel("hours"); plt.ylabel("separation speed (km/h)")
plt.show()
```

```output
t = 0.0 h: x =   0.0, y =  30.0, s =  30.00 km, ds/dt formula  40.00, simulated  40.00 km/h
t = 0.5 h: x =  30.0, y =  50.0, s =  58.31 km, ds/dt formula  65.17, simulated  65.17 km/h
t = 1.0 h: x =  60.0, y =  70.0, s =  92.20 km, ds/dt formula  69.42, simulated  69.42 km/h
t = 5.0 h: x = 300.0, y = 230.0, s = 378.02 km, ds/dt formula  71.95, simulated  71.95 km/h
```

At the start the distance grows at exactly 40 km/h, the lorry's speed. Half an hour later the car is 30 km east and the lorry 50 km north, and the distance already grows at about 65.2 km/h, faster than the car's own 60, because both motions now carry them apart. After an hour it is about 69.4 km/h, and by five hours about 71.95, approaching the limit √(60² + 40²) ≈ 72.1 km/h shown dashed. The formula and the simulated rates agree at every time.

## 3. Filling a cone

Water pours at Q cubic metres per minute into a conical tank, point down, with top radius R and height H. How fast does the depth h rise? The water forms a smaller cone of depth h and surface radius r, and by similar triangles r/h = R/H, so r = (R/H)h. That removes r: the volume is V = (1/3)πr²h = (π/3)(R/H)²h³. Differentiating, dV/dt = π(R/H)²h² dh/dt, so dh/dt = Q/(π(R/H)²h²) = Q/(πr²). Again the rate is the inflow divided by the area of the water's surface.

Near the point of the cone the surface is tiny, so the depth shoots up; as the tank fills, it rises ever more slowly. This is why measuring cups and rain gauges are cylinders, not cones: in a cylinder the surface area is constant, so the depth rises at a steady rate and the scale is evenly spaced. The key step, as in many related-rates problems, was to use a geometric fact to reduce the relation to a single changing quantity before differentiating.

::: math
\[ \frac rh = \frac RH,\quad V = \frac\pi3\Big(\frac RH\Big)^2h^3 \;\Rightarrow\; \frac{dV}{dt} = \pi\Big(\frac RH\Big)^2h^2\,\frac{dh}{dt} \;\Rightarrow\; \frac{dh}{dt} = \frac{Q}{\pi r^2} \]
- $Q$: the inflow rate dV/dt; $r$: the radius of the water's surface at depth h.
In code: for a tank with R = 2 m, H = 4 m and Q = 0.5 m³/min, compute dh/dt at several depths, check against a time-stepping simulation that adds water and recomputes the depth, and plot depth against time.
:::

Predict before running: how much faster does the water rise at a depth of 0.5 m than at a depth of 2 m?

```python type
R, H, Qc = 2.0, 4.0, 0.5
k = (R / H) ** 2
depth_of = lambda V: (3 * V / (math.pi * k)) ** (1 / 3)
for hh in (0.5, 1.0, 2.0, 3.5):
    print(f"depth {hh} m: surface radius {R / H * hh:.3f} m, dh/dt = {Qc / (math.pi * k * hh ** 2):.4f} m/min")
dt = 0.001; V = 0.0; times, depths = [], []
for step in range(int(30 / dt)):
    V += Qc * dt
    if step % 100 == 0:
        times.append(step * dt); depths.append(depth_of(V))
times, depths = np.array(times), np.array(depths)
i = np.argmin(np.abs(depths - 2.0))
print(f"simulation: near depth {depths[i]:.3f} m the depth rises at {(depths[i + 1] - depths[i - 1]) / (times[i + 1] - times[i - 1]):.4f} m/min")
print(f"tank full (V = {math.pi * R * R * H / 3:.2f} m^3) after {math.pi * R * R * H / 3 / Qc:.1f} minutes")
plt.plot(times, depths); plt.xlabel("minutes"); plt.ylabel("depth (m)"); plt.title("cone filling at a steady rate")
plt.show()
```

```output
depth 0.5 m: surface radius 0.250 m, dh/dt = 2.5465 m/min
depth 1.0 m: surface radius 0.500 m, dh/dt = 0.6366 m/min
depth 2.0 m: surface radius 1.000 m, dh/dt = 0.1592 m/min
depth 3.5 m: surface radius 1.750 m, dh/dt = 0.0520 m/min
simulation: near depth 2.002 m the depth rises at 0.1589 m/min
tank full (V = 16.76 m^3) after 33.5 minutes
```

At 0.5 m deep the surface has radius 0.25 m and the water rises about 2.55 m per minute; at 2 m deep the surface radius is 1 m and the rise is about 0.159 m per minute, sixteen times slower, because the surface area is sixteen times larger. The simulation, which never differentiates, agrees at a depth of 2 m. The full tank holds 16.76 m³ and takes about 33.5 minutes, so the 30-minute simulation stops just short of the top.

::: challenge Depth rate in a conical tank [medium]
Write `cone_depth_rate(R, H, Q, h)` returning dh/dt for a conical tank (point down) of top radius R and height H, filling at Q volume units per time unit, when the water is h deep. Use similar triangles to express the volume in terms of h alone, then differentiate. Raise `ValueError` unless 0 < h ≤ H.
```python starter
def cone_depth_rate(R, H, Q, h):
    return Q / (math.pi * R ** 2)
```
```python solution
def cone_depth_rate(R, H, Q, h):
    if not (0 < h <= H):
        raise ValueError("depth must be in (0, H]")
    r = R / H * h
    return Q / (math.pi * r ** 2)
```
```python test
assert math.isclose(cone_depth_rate(2, 4, 0.5, 2.0), 0.5 / math.pi), "At depth 2 the surface radius is 1: dh/dt = Q / (pi r^2) with r = (R/H) h, not the top radius R."
assert math.isclose(cone_depth_rate(2, 4, 0.5, 0.5) / cone_depth_rate(2, 4, 0.5, 2.0), 16), "Four times shallower: sixteen times faster."
for _h in (0, 5):
    try:
        cone_depth_rate(2, 4, 0.5, _h)
    except ValueError:
        pass
    else:
        assert False, "The depth must be positive and no more than the tank's height."
"SUCCESS: You found how fast a cone fills."
```
Hint: The water's surface radius is r = (R/H)·h, and dh/dt = Q/(πr²). The starter uses the full tank's top radius, which is right only when the tank is full.
:::

## 4. A camera tracking a rocket

A camera 2 km from the launch pad tracks a rocket rising vertically. The angle of elevation θ satisfies tan θ = h/d, where h is the rocket's height and d = 2 km. Differentiate with respect to time: (1/cos² θ) dθ/dt = (1/d) dh/dt, so dθ/dt = cos² θ · (dh/dt)/d. Using cos² θ = d²/(d² + h²), this is dθ/dt = d · (dh/dt)/(d² + h²).

For a rocket climbing at constant speed, the camera turns fastest at the start, when the rocket is low and moving straight across its view, and ever more slowly as the rocket rises, since its motion then points mostly along the line of sight. A real rocket accelerates, so its climb rate grows; then the turning rate first rises and later falls, and the motor that drives the camera must cope with the peak. The same calculation sizes the motors of radar dishes and telescope mounts.

::: math
\[ \tan\theta = \frac hd \;\Rightarrow\; \frac{1}{\cos^2\theta}\,\frac{d\theta}{dt} = \frac1d\,\frac{dh}{dt} \;\Rightarrow\; \frac{d\theta}{dt} = \frac{d\,\dot h}{d^2 + h^2} \]
- Angles in radians; multiply by 180/π for degrees.
In code: for a rocket with constant acceleration 20 m/s² seen from 2 km, compute the camera's turning rate over the first 60 seconds, check it against differences of the angle, and find when it turns fastest.
:::

Predict before running: when will the camera turn fastest: at launch, at some moment in between, or at the end?

```python type
d = 2000.0; acc = 20.0
h = lambda t: 0.5 * acc * t ** 2
hdot = lambda t: acc * t
theta = lambda t: math.atan2(h(t), d)
rate = lambda t: d * hdot(t) / (d * d + h(t) ** 2)
for t in (5.0, 10.0, 20.0, 40.0):
    num = (theta(t + 1e-5) - theta(t - 1e-5)) / 2e-5
    print(f"t = {t:4.0f} s: height {h(t):7.0f} m, d(theta)/dt formula {math.degrees(rate(t)):.4f} deg/s, from angles {math.degrees(num):.4f} deg/s")
res = so.minimize_scalar(lambda t: -rate(t), bounds=(0, 60), method="bounded")
print(f"fastest turning at t = {res.x:.2f} s, height {h(res.x):.0f} m, {math.degrees(rate(res.x)):.3f} deg/s, angle {math.degrees(theta(res.x)):.1f} deg")
ts = np.linspace(0, 60, 300)
plt.plot(ts, [math.degrees(rate(t)) for t in ts]); plt.xlabel("seconds"); plt.ylabel("camera turning rate (deg/s)")
plt.show()
```

```output
t =    5 s: height     250 m, d(theta)/dt formula 2.8207 deg/s, from angles 2.8207 deg/s
t =   10 s: height    1000 m, d(theta)/dt formula 4.5837 deg/s, from angles 4.5837 deg/s
t =   20 s: height    4000 m, d(theta)/dt formula 2.2918 deg/s, from angles 2.2918 deg/s
t =   40 s: height   16000 m, d(theta)/dt formula 0.3526 deg/s, from angles 0.3526 deg/s
fastest turning at t = 10.75 s, height 1155 m, 4.618 deg/s, angle 30.0 deg
```

The formula matches the rate measured from the angle itself at every time. Because the rocket starts from rest and accelerates, the camera begins slowly, speeds up, and then slows down as the rocket rises high. The fastest turning comes at an intermediate moment, about 10.75 seconds after launch, when the rocket is about 1,155 m up, the camera is at 30° elevation and turns at about 4.6° per second. A camera motor that can manage 5° per second will keep up throughout.

::: challenge Turning rate of a tracking camera [medium]
Write `camera_rate(d, h, v)` returning the camera's turning rate in **degrees per second** when a target at height h (metres) rises vertically at v metres per second, seen from a horizontal distance d. Then write `fastest_constant_speed(d, v)` returning the height at which the turning rate is greatest for a target climbing at constant speed v. For the second, think about which h maximises d·v/(d² + h²) for h ≥ 0.
```python starter
def camera_rate(d, h, v):
    return v / d

def fastest_constant_speed(d, v):
    return d
```
```python solution
def camera_rate(d, h, v):
    return math.degrees(d * v / (d * d + h * h))

def fastest_constant_speed(d, v):
    return 0.0
```
```python test
assert math.isclose(camera_rate(2000, 0, 100), math.degrees(100 / 2000)), "At h = 0 the rate is v/d radians per second, converted to degrees."
assert math.isclose(camera_rate(2000, 2000, 100), math.degrees(100 / 4000)), "At 45 degrees the rate has halved: d v / (d^2 + h^2)."
assert math.isclose(camera_rate(2000, h(10.0), hdot(10.0)), math.degrees(rate(10.0))), "Matches the rocket example from section 4 at t = 10 s."
assert fastest_constant_speed(2000, 100) == 0.0, "With constant speed the denominator d^2 + h^2 only grows: the fastest turning is at h = 0."
"SUCCESS: You related a camera's turning rate to a target's climb."
```
Hint: Differentiating tan θ = h/d gives dθ/dt = d·v/(d² + h²) radians per second; convert with `math.degrees`. For constant v, that expression is largest when h² is smallest.
:::

## 5. A moving shadow

A person 1.8 m tall walks away from a street lamp 6 m high at 1.5 m/s. How fast does the tip of their shadow move? Let x be the person's distance from the lamp post and s the shadow's length. The lamp, the top of the person's head and the shadow's tip lie on one line, so by similar triangles 6/(x + s) = 1.8/s. Rearranged, 6s = 1.8x + 1.8s, so s = (1.8/4.2)x = (3/7)x. The shadow's tip is at x + s = (10/7)x.

Differentiating, the shadow grows at (3/7) dx/dt ≈ 0.643 m/s and its tip moves at (10/7) dx/dt ≈ 2.14 m/s, faster than the person walks. Surprisingly, neither rate depends on where the person is: because s is proportional to x, the rates are proportional to the walking speed with fixed factors. Not every related-rates answer varies with time; when the relation is linear, the rates are constant.

::: math
\[ \frac{L}{x + s} = \frac{p}{s} \;\Rightarrow\; s = \frac{p}{L - p}\,x, \qquad \frac{ds}{dt} = \frac{p}{L-p}\,\frac{dx}{dt}, \qquad \frac{d(x+s)}{dt} = \frac{L}{L-p}\,\frac{dx}{dt} \]
- $L$: the lamp's height; $p$: the person's height. Linear relation, so constant rates.
In code: compute the shadow's length and tip position as the person walks, check that the tip's speed is the same at every moment, and draw the geometry at one moment.
:::

Predict before running: if the person were 5.4 m tall (almost as tall as the lamp), how fast would the shadow's tip move?

```python type
L, p, v = 6.0, 1.8, 1.5
shadow = lambda x: p / (L - p) * x
for x in (2.0, 5.0, 10.0):
    tip_speed = (x + 1e-6 + shadow(x + 1e-6) - (x - 1e-6) - shadow(x - 1e-6)) / 2e-6 * v
    print(f"x = {x:4.1f} m: shadow {shadow(x):.3f} m, tip at {x + shadow(x):.3f} m, tip speed {tip_speed:.4f} m/s")
print(f"formula: shadow grows at {p / (L - p) * v:.4f} m/s, tip moves at {L / (L - p) * v:.4f} m/s")
print(f"a 5.4 m person: tip moves at {L / (L - 5.4) * v:.2f} m/s")
x = 5.0
plt.plot([0, 0], [0, L], "k", lw=3); plt.plot([x, x], [0, p], "b", lw=3)
plt.plot([0, x + shadow(x)], [L, 0], "y--"); plt.plot([x, x + shadow(x)], [0, 0], "gray", lw=5)
plt.gca().set_aspect("equal"); plt.title("lamp, person and shadow")
plt.show()
```

```output
x =  2.0 m: shadow 0.857 m, tip at 2.857 m, tip speed 2.1429 m/s
x =  5.0 m: shadow 2.143 m, tip at 7.143 m, tip speed 2.1429 m/s
x = 10.0 m: shadow 4.286 m, tip at 14.286 m, tip speed 2.1429 m/s
formula: shadow grows at 0.6429 m/s, tip moves at 2.1429 m/s
a 5.4 m person: tip moves at 15.00 m/s
```

The shadow is always 3/7 of the person's distance from the lamp, and its tip moves at the same 2.1429 m/s at every position, as the formula predicts. A person almost as tall as the lamp would cast a shadow whose tip races away at 15 m/s, because the light ray from the lamp over their head is then almost horizontal, so a small step moves the tip a long way. The formula blows up as p approaches L, when the ray never reaches the ground at all.

## Reference: related rates

- Recipe: write the relation, differentiate both sides with respect to t (chain rule on every changing quantity), then substitute the moment's values.
- Differentiate before substituting numbers; keep units.
- Sphere: dr/dt = (dV/dt)/(4πr²). Cone filling: dh/dt = Q/(πr²). Pattern: volume rate divided by the area of the moving surface.
- Separation: ds/dt = (x ẋ + y ẏ)/s, the part of the relative velocity along the line between the objects.
- Angles: from tan θ = h/d, dθ/dt = d ḣ/(d² + h²), in radians.
- Linear relations (similar triangles) give constant rate ratios.

As a transfer task, a ship sails north at 20 km/h past a lighthouse 3 km east of its course. How fast is the lighthouse's beam rotating, in degrees per minute, to keep the ship lit when the ship is level with the lighthouse, and when it is 4 km further north? Check with a simulation of the angle. The next lesson goes beyond the first derivative: higher derivatives, jerk and curvature.
