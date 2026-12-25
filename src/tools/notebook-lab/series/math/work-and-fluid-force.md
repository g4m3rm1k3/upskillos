# Work and fluid force

How much energy does it take to pump a water tower dry, to compress the air in a bicycle pump, or to launch a spacecraft free of Earth's gravity? How strong must a dam be at its base compared with its top? When a force is constant, work is force × distance, and when pressure is constant, force is pressure × area. In each of these questions the force or the pressure changes from place to place, so the answer is an integral: cut the problem into thin slices on which things are nearly constant, and add.

The [definite integral](#/notebook-lab?lesson=math-the-definite-integral) was introduced as a limit of sums. This lesson uses that idea to set up integrals in physics and engineering: work done by a varying force (springs and gases), pumping liquid out of tanks, lifting a cable, the force of water on a dam and where it acts, and the work needed to escape a planet's gravity. In each case the key step is the same: decide what a thin slice contributes, then integrate.

Prerequisites: [the definite integral](#/notebook-lab?lesson=math-the-definite-integral), [the fundamental theorem of calculus](#/notebook-lab?lesson=math-fundamental-theorem) and [numerical integration](#/notebook-lab?lesson=math-numerical-integration). Run the demos in order: the first one imports the libraries the rest use.

## 1. Work done by a varying force: springs and gases

Moving an object a small distance dx against a force F(x) takes work dW = F(x) dx, so moving it from a to b takes W = ∫ₐᵇ F(x) dx joules (newton-metres). For a spring, Hooke's law says the force needed to stretch it by x is F = kx, so stretching from 0 to x takes ½kx²: the area of a triangle under the force line. Each extra centimetre costs more than the last, because the spring pulls back harder.

Compressing a gas is the same idea with pressure and volume. Squeezing a gas at pressure p by a small volume dV takes work p dV, so W = ∫p dV over the change in volume. At constant temperature, Boyle's law gives p = nRT/V = p₁V₁/V, and the work to compress from V₁ to V₂ is p₁V₁ ln(V₁/V₂). Halving a bicycle pump's volume takes the same work whether the pump is long or short, as long as it holds the same amount of air, because only the ratio of volumes enters.

::: math
\[ W = \int_a^b F(x)\,dx, \qquad \text{spring: } \int_0^x k s\,ds = \tfrac12 k x^2, \qquad \text{gas at constant temperature: } \int_{V_2}^{V_1} \frac{p_1 V_1}{V}\,dV = p_1 V_1 \ln\frac{V_1}{V_2} \]
In code: compute the work to stretch a spring with k = 400 N/m from 0 to 0.1 m and from 0.1 to 0.2 m, and to compress 0.5 L of air at atmospheric pressure (101,325 Pa) to a half, a quarter and a tenth of its volume, comparing formulas with `quad`.
:::

Predict before running: does stretching the spring from 0.1 m to 0.2 m take the same work as from 0 to 0.1 m?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import quad

k = 400.0
for x1, x2 in ((0.0, 0.1), (0.1, 0.2)):
    W = quad(lambda s: k * s, x1, x2)[0]
    print(f"spring from {x1} m to {x2} m: quad {W:.4f} J, formula {0.5 * k * (x2 ** 2 - x1 ** 2):.4f} J")
p1, V1 = 101325.0, 0.5e-3
for ratio in (2, 4, 10):
    V2 = V1 / ratio
    W = quad(lambda V: p1 * V1 / V, V2, V1)[0]
    print(f"compress air to 1/{ratio} of its volume: quad {W:.3f} J, formula {p1 * V1 * math.log(ratio):.3f} J, final pressure {p1 * ratio / 1e5:.2f} bar")
```

```output
spring from 0.0 m to 0.1 m: quad 2.0000 J, formula 2.0000 J
spring from 0.1 m to 0.2 m: quad 6.0000 J, formula 6.0000 J
compress air to 1/2 of its volume: quad 35.117 J, formula 35.117 J, final pressure 2.03 bar
compress air to 1/4 of its volume: quad 70.233 J, formula 70.233 J, final pressure 4.05 bar
compress air to 1/10 of its volume: quad 116.655 J, formula 116.655 J, final pressure 10.13 bar
```

The first 10 cm of stretch takes 2 J, the second 10 cm 6 J, three times as much, because the force is larger throughout. Compressing half a litre of air to half its volume takes about 35 J; to a quarter, about 70 J, twice as much, since ln 4 = 2 ln 2; and to a tenth, about 117 J, with the pressure rising to about 10 bar. Each halving of the volume costs the same amount of work.

::: challenge Work to stretch a spring [easy]
Write `spring_work(k, x1, x2)` returning the work in joules to stretch a spring with constant k from extension x1 to extension x2 (both in metres, x2 > x1 ≥ 0).
```python starter
def spring_work(k, x1, x2):
    return k * x2 * (x2 - x1)
```
```python solution
def spring_work(k, x1, x2):
    return 0.5 * k * (x2 ** 2 - x1 ** 2)
```
```python test
assert abs(spring_work(400, 0, 0.1) - 2.0) < 1e-12, "From 0 to 0.1 m: half of k x^2."
assert abs(spring_work(400, 0.1, 0.2) - 6.0) < 1e-12, "From 0.1 to 0.2 m: the force grows from 40 N to 80 N, average 60 N."
assert abs(spring_work(1500, 0.02, 0.05) - quad(lambda s: 1500 * s, 0.02, 0.05)[0]) < 1e-12, "Must equal the integral of k x."
"SUCCESS: You integrated a force that grows with distance."
```
Hint: The force is not constant at its final value kx₂: integrate kx from x₁ to x₂.
:::

## 2. Pumping a tank: slices that travel different distances

To pump water out over the top of a tank, every bit of water must be lifted, but water near the bottom travels further than water near the top. So slice the tank horizontally. A slice at height y with cross-sectional area A(y) and thickness dy has volume A(y) dy, weight ρg·A(y) dy (with density ρ = 1000 kg/m³ and g = 9.81 m/s²), and must be lifted from y to the outlet height h_out. Its work is ρg·A(y)·(h_out − y) dy, and the total is the integral over the depth of the water.

The shape of the tank matters through A(y). A cone standing on its point holds most of its water near the top, close to the outlet, so it is cheaper to empty than a cylinder of the same height and the same volume. The integral also equals the total weight times the distance the **centre of mass** of the water rises, a shortcut the next lesson explains.

::: math
\[ W = \int_0^{H} \rho g\,A(y)\,(h_{\text{out}} - y)\,dy, \qquad \text{cylinder: } A = \pi R^2, \qquad \text{cone with point down: } A(y) = \pi\Big(\frac{R y}{H}\Big)^2 \]
In code: for a cylindrical tank of radius 2 m and height 5 m, full of water and pumped out over the top, compute the work; then do the same for an upright cone of the same height and volume, and compare.
:::

Predict before running: which tank, with equal volumes of water, takes less work to empty over the top?

```python type
rho, g = 1000.0, 9.81
H = 5.0
R_cyl = 2.0
vol = math.pi * R_cyl ** 2 * H
R_cone = math.sqrt(3 * vol / (math.pi * H))
A_cyl = lambda y: math.pi * R_cyl ** 2
A_cone = lambda y: math.pi * (R_cone * y / H) ** 2
for name, A in (("cylinder", A_cyl), ("cone, point down", A_cone)):
    V = quad(A, 0, H)[0]
    W = quad(lambda y: rho * g * A(y) * (H - y), 0, H)[0]
    y_c = quad(lambda y: y * A(y), 0, H)[0] / V
    print(f"{name:17s}: volume {V:.2f} m^3, work {W / 1e6:.3f} MJ, centre of mass at {y_c:.3f} m, weight x rise {rho * g * V * (H - y_c) / 1e6:.3f} MJ")
print(f"cone radius at the top for equal volume: {R_cone:.3f} m")
```

```output
cylinder         : volume 62.83 m^3, work 1.541 MJ, centre of mass at 2.500 m, weight x rise 1.541 MJ
cone, point down : volume 62.83 m^3, work 0.770 MJ, centre of mass at 3.750 m, weight x rise 0.770 MJ
cone radius at the top for equal volume: 3.464 m
```

Both tanks hold about 62.8 m³. The cylinder takes about 1.54 MJ to empty over the top; the cone, with the same volume, only about 0.77 MJ, half as much. Its centre of mass sits at 3.75 m, three quarters of the way up, against 2.5 m for the cylinder. In both cases the work equals the weight times the rise of the centre of mass, a useful check on the integral.

::: challenge Work to empty a tank [medium]
Write `pump_work(A, H, h_out, n=4000)` returning the work in joules to pump out a tank filled with water from y = 0 to y = H, lifting it to height h_out ≥ H, where A(y) gives the cross-sectional area in m² at height y. Use ρ = 1000, g = 9.81 and a midpoint sum with n slices.
```python starter
def pump_work(A, H, h_out, n=4000):
    h = H / n
    ys = (np.arange(n) + 0.5) * h
    volume = sum(A(y) for y in ys) * h
    return 1000 * 9.81 * volume * h_out
```
```python solution
def pump_work(A, H, h_out, n=4000):
    h = H / n
    ys = (np.arange(n) + 0.5) * h
    return 1000 * 9.81 * sum(A(y) * (h_out - y) for y in ys) * h
```
```python test
_W = pump_work(lambda y: math.pi * 4, 5, 5)
assert abs(_W - 1000 * 9.81 * math.pi * 4 * 12.5) / _W < 1e-6, "Cylinder emptied over its top: rho g pi R^2 H^2 / 2."
_W2 = pump_work(lambda y: 2.0, 3, 4)
assert abs(_W2 - 1000 * 9.81 * 2 * (4 * 3 - 4.5)) / _W2 < 1e-6, "A box with outlet 1 m above the top: each slice lifts (4 - y)."
_W3 = pump_work(lambda y: math.pi * (y / 2) ** 2, 4, 4)
assert abs(_W3 - quad(lambda y: 1000 * 9.81 * math.pi * (y / 2) ** 2 * (4 - y), 0, 4)[0]) / _W3 < 1e-6, "A cone, point down."
"SUCCESS: You set up a pumping integral, slice by slice."
```
Hint: Each slice is lifted by its own distance h_out − y, not the full h_out. Multiply the slice's weight by that distance before adding.
:::

## 3. Lifting a cable

A 50 m steel cable hangs from the top of a building with a 100 kg load on its end, and a winch reels it in. The load needs a constant force, so its work is just weight × distance. The cable is different: as it is wound in, less of it hangs, and the force falls. A short piece of cable dy that starts at depth y below the top must be lifted a distance y, so with linear density λ kg/m its work is λg·y dy. Integrating from 0 to L gives ½λgL², the same as lifting the whole cable's weight half its length, through its centre of mass.

The same slicing handles a leaking bucket, a falling-mass counterweight, or a chain being pulled up from a pile on the ground. In each case the trick is to follow one small piece and ask how far it travels and what it weighs.

::: math
\[ W_{\text{cable}} = \int_0^L \lambda g\,y\,dy = \tfrac12 \lambda g L^2, \qquad W_{\text{load}} = m g L, \qquad W = \tfrac12 \lambda g L^2 + m g L \]
In code: for a 50 m cable of 2 kg/m with a 100 kg load, compute the work for the cable by `quad` and by formula, add the load, and print the force needed at several points during the lift.
:::

Predict before running: is more work spent on the cable or on the load?

```python type
lam, L, m_load = 2.0, 50.0, 100.0
W_cable = quad(lambda y: lam * g * y, 0, L)[0]
W_load = m_load * g * L
print(f"cable: quad {W_cable / 1e3:.3f} kJ, formula {0.5 * lam * g * L ** 2 / 1e3:.3f} kJ; load {W_load / 1e3:.3f} kJ; total {(W_cable + W_load) / 1e3:.3f} kJ")
for wound in (0, 25, 50):
    hanging = L - wound
    print(f"after winding in {wound:2d} m: force needed {(lam * hanging + m_load) * g:.0f} N")
```

```output
cable: quad 24.525 kJ, formula 24.525 kJ; load 49.050 kJ; total 73.575 kJ
after winding in  0 m: force needed 1962 N
after winding in 25 m: force needed 1472 N
after winding in 50 m: force needed 981 N
```

The cable takes about 24.5 kJ and the load about 49.1 kJ, so the load costs twice as much: the cable weighs 100 kg, the same as the load, but on average it is lifted only half as far. The force at the winch falls from about 1962 N at the start to 981 N at the end, as the hanging cable shortens.

## 4. Fluid force on a dam

Water pressure grows with depth: at depth h it is p = ρgh, about 0.1 bar more for every metre. Pressure acts equally in all directions, so it pushes horizontally on a dam's face. A thin horizontal strip of the face at depth h with width w(h) and height dh has area w(h) dh and feels force ρgh·w(h) dh. The total force is ∫₀^D ρgh w(h) dh, the integral of a pressure that increases downward.

Because pressure is largest at the bottom, the force acts below the middle of the face. Its point of action, the **centre of pressure**, is at depth ∫h·(ρgh w) dh / F. For a rectangular face it is two thirds of the way down. That is why dams are built thick at the base and thin at the top, and why the bottom of a fish tank's glass must be stronger than the top.

::: math
\[ F = \int_0^D \rho g\,h\,w(h)\,dh, \qquad h_{\text{cp}} = \frac{\int_0^D h \cdot \rho g h\,w(h)\,dh}{F}, \qquad \text{rectangle: } F = \tfrac12 \rho g w D^2,\ h_{\text{cp}} = \tfrac23 D \]
In code: compute the force and centre of pressure for a rectangular dam face 100 m wide and 30 m deep, and for a trapezoidal face 100 m wide at the surface narrowing to 40 m at the bottom.
:::

Predict before running: does the trapezoidal face, being narrower at depth, feel more or less than the average pressure times its area would suggest?

```python type
D = 30.0
faces = {"rectangle 100 m wide": lambda h: 100.0, "trapezoid 100 m -> 40 m": lambda h: 100.0 - 60.0 * h / D}
for name, w in faces.items():
    F = quad(lambda h: rho * g * h * w(h), 0, D)[0]
    h_cp = quad(lambda h: h * rho * g * h * w(h), 0, D)[0] / F
    area = quad(w, 0, D)[0]
    print(f"{name:24s}: force {F / 1e6:.1f} MN, centre of pressure at depth {h_cp:.2f} m, pressure at half depth x area {rho * g * D / 2 * area / 1e6:.1f} MN")
```

```output
rectangle 100 m wide    : force 441.4 MN, centre of pressure at depth 20.00 m, pressure at half depth x area 441.4 MN
trapezoid 100 m -> 40 m : force 264.9 MN, centre of pressure at depth 18.33 m, pressure at half depth x area 309.0 MN
```

The rectangular face feels about 441 MN, roughly the weight of 45,000 tonnes, acting 20 m down, two thirds of the depth. The trapezoidal face feels less, about 265 MN, partly because it is smaller, but also because it is narrow where the pressure is greatest: multiplying the area by the pressure at half depth overestimates its force, about 309 MN against the true 265 MN. The correct pressure to use is the one at the face's centroid, which for this trapezoid lies above half depth.

::: challenge Force on a dam [medium]
Write `dam_force(w, D, n=4000)` returning the total horizontal water force in newtons on a dam face of depth D, where w(h) gives the width in metres at depth h below the surface. Use ρ = 1000, g = 9.81 and a midpoint sum with n strips.
```python starter
def dam_force(w, D, n=4000):
    h = D / n
    hs = (np.arange(n) + 0.5) * h
    area = sum(w(x) for x in hs) * h
    return 1000 * 9.81 * (D / 2) * area
```
```python solution
def dam_force(w, D, n=4000):
    h = D / n
    hs = (np.arange(n) + 0.5) * h
    return 1000 * 9.81 * sum(x * w(x) for x in hs) * h
```
```python test
_F = dam_force(lambda h: 100.0, 30)
assert abs(_F - 0.5 * 1000 * 9.81 * 100 * 900) / _F < 1e-6, "Rectangle: (1/2) rho g w D^2."
_Ft = dam_force(lambda h: 100.0 - 2.0 * h, 30)
assert abs(_Ft - quad(lambda h: 1000 * 9.81 * h * (100 - 2 * h), 0, 30)[0]) / _Ft < 1e-6, "Trapezoid: the narrow bottom carries less of the deep, high pressure."
_Fv = dam_force(lambda h: 20.0 * (1 - h / 10), 10)
assert abs(_Fv - 1000 * 9.81 * 20 * 100 / 6) / _Fv < 1e-6, "A V-shaped notch, 20 m wide at the top: its force is a third of the rectangle's."
"SUCCESS: You integrated pressure over a dam face."
```
Hint: Pressure differs from strip to strip: each strip's force is ρg × its own depth × its width × dh. Using half the total depth only works for a rectangle.
:::

## 5. Escaping gravity

Near Earth's surface, lifting a mass m by a height h takes mgh. Far from it, gravity weakens: at distance r from Earth's centre, the force is GMm/r². To move a mass from the surface, r = R, out to infinity takes W = ∫_R^∞ GMm/r² dr = GMm/R, finite even though the distance is infinite, because the force falls off fast. That is the energy a rocket must supply per unit of its mass (ignoring air), and setting ½mv² = GMm/R gives the **escape velocity**, v = √(2GM/R).

For Earth this is about 11.2 km/s. The formula mgh is the linear approximation of the exact work for small heights: lifting to height h exactly takes GMm(1/R − 1/(R + h)), which for h much less than R is about mgh with g = GM/R². At the height of the International Space Station, the simple formula is already about 6% too large.

::: math
\[ W = \int_R^\infty \frac{GMm}{r^2}\,dr = \frac{GMm}{R}, \qquad v_{\text{esc}} = \sqrt{\frac{2GM}{R}}, \qquad \int_R^{R+h} \frac{GMm}{r^2}\,dr = GMm\Big(\frac1R - \frac{1}{R+h}\Big) \approx mgh \]
In code: compute the work per kilogram to escape Earth by `quad` (to infinity) and by formula, the escape velocity, and compare mgh with the exact work for heights of 1 km, 400 km and 36,000 km.
:::

Predict before running: for the 400 km height of the space station, is mgh too large or too small?

```python type
G, M, R = 6.674e-11, 5.972e24, 6.371e6
W_esc = quad(lambda r: G * M / r ** 2, R, np.inf)[0]
print(f"work per kg to escape: quad {W_esc / 1e6:.3f} MJ, formula GM/R {G * M / R / 1e6:.3f} MJ, escape velocity {math.sqrt(2 * W_esc) / 1e3:.2f} km/s")
g_surf = G * M / R ** 2
for h in (1e3, 4e5, 3.6e7):
    exact = G * M * (1 / R - 1 / (R + h))
    print(f"height {h / 1e3:7.0f} km: exact {exact / 1e6:8.4f} MJ/kg, mgh {g_surf * h / 1e6:8.4f} MJ/kg, mgh too large by {100 * (g_surf * h / exact - 1):.2f}%")
```

```output
work per kg to escape: quad 62.560 MJ, formula GM/R 62.560 MJ, escape velocity 11.19 km/s
height       1 km: exact   0.0098 MJ/kg, mgh   0.0098 MJ/kg, mgh too large by 0.02%
height     400 km: exact   3.6958 MJ/kg, mgh   3.9278 MJ/kg, mgh too large by 6.28%
height   36000 km: exact  53.1535 MJ/kg, mgh 353.5032 MJ/kg, mgh too large by 565.06%
```

Escaping Earth takes about 62.6 MJ per kilogram, the energy in nearly 2 litres of petrol for every kilogram, and the escape velocity is 11.19 km/s. At 1 km, mgh is right to within 0.02%; at the space station's 400 km, it is about 6% too large, because gravity there is weaker than at the surface; at geostationary height, 36,000 km, it is almost seven times too large. The exact integral is needed whenever the height is a noticeable fraction of Earth's radius.

## Reference: work and fluid force

- Work W = ∫F dx; spring ½k(x₂² − x₁²); gas at constant temperature p₁V₁ ln(V₁/V₂).
- Pumping: W = ∫ρg A(y)(h_out − y) dy, equal to the weight times the rise of the centre of mass.
- Cable of density λ, length L: ½λgL²; add mgL for a load.
- Fluid force: F = ∫ρgh w(h) dh; centre of pressure ∫h·ρgh w dh / F; rectangle ½ρgwD², acting at ⅔D.
- Gravity: W = GMm(1/R − 1/(R + h)) ≈ mgh for small h; escape GMm/R, v = √(2GM/R).

As a transfer task, a spherical water tank of radius 3 m sits with its lowest point 10 m above the ground, and is filled from a pump at ground level. Write A(y) for the sphere, compute the work to fill it completely, check the answer as weight × the height of the centre of mass above the pump, and find how much of the work goes into the top half of the water. The next lesson develops the centre of mass and moments used here: centre of mass and moments.
