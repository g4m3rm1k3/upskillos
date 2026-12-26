# Orbits

In 1609 Johannes Kepler published two laws distilled from years of Tycho Brahe's observations of Mars: planets move on ellipses with the Sun at one focus, and the line from the Sun to a planet sweeps out equal areas in equal times. A third law followed in 1619: the square of a planet's period is proportional to the cube of its orbit's size. Kepler had no explanation. Seventy years later Isaac Newton showed that all three follow from a single law, gravity pulling with a force proportional to 1/r², together with F = ma. That derivation is one of the great triumphs of differential equations, and the same equations now guide every spacecraft.

[Conic sections](#/notebook-lab?lesson=math-conic-sections) described the ellipse's geometry, and [Runge–Kutta and solve_ivp](#/notebook-lab?lesson=math-runge-kutta) and [energy drift and symplectic integrators](#/notebook-lab?lesson=math-energy-and-integrators) used a comet's orbit to test numerical methods. This lesson is about the orbits themselves. It checks Kepler's laws against simulation, reads an orbit's size and shape from a single position and velocity, finds where a planet will be at any time by solving **Kepler's equation**, plans a transfer from Earth to Mars, and measures the slow turning of Mercury's orbit that helped confirm Einstein's general relativity.

Prerequisites: [conic sections](#/notebook-lab?lesson=math-conic-sections), [energy drift and symplectic integrators](#/notebook-lab?lesson=math-energy-and-integrators) and [Newton's method](#/notebook-lab?lesson=math-newtons-method). Run the demos in order: the first one imports the libraries the rest use.

## 1. Kepler's laws from Newton's

A planet of negligible mass orbiting a star of mass M accelerates as r″ = −GM r/|r|³. Two quantities are conserved. The **specific energy** E = ½|v|² − GM/|r| is conserved because gravity is a conservative force. The **specific angular momentum** h = x v_y − y vₓ is conserved because the force points straight at the star and so exerts no twisting effect. The rate at which the line to the planet sweeps out area is exactly h/2, so conserving h *is* Kepler's second law.

Solving the equations fully shows that bound orbits (E < 0) are ellipses with semi-major axis a = −GM/(2E), the first law, and period T = 2π√(a³/GM), the third law. The demo uses units with GM = 1, so an orbit with a = 1 has period 2π, and checks each law numerically: the area swept in equal time slices, and the periods of orbits of different sizes.

::: math
\[ \mathbf r'' = -\frac{GM\,\mathbf r}{|\mathbf r|^3}, \qquad E = \tfrac12|\mathbf v|^2 - \frac{GM}{|\mathbf r|} = -\frac{GM}{2a}, \qquad \frac{dA}{dt} = \frac h2, \qquad T = 2\pi\sqrt{\frac{a^3}{GM}} \]
In code: simulate an orbit with eccentricity 0.6, measure the area swept in ten equal time slices with the shoelace formula, then simulate orbits with a = 0.5, 1, 2 and 4 and compare their periods with 2πa^{3/2}.
:::

Predict before running: the orbit with a = 4 is four times as large as the one with a = 1. How many times longer is its period?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

def grav(t, s):
    r3 = (s[0] ** 2 + s[1] ** 2) ** 1.5
    return [s[2], s[3], -s[0] / r3, -s[1] / r3]
def periapsis_state(a, e):
    rp = a * (1 - e)
    return [rp, 0.0, 0.0, math.sqrt((1 + e) / (a * (1 - e)))]
s0 = periapsis_state(1.0, 0.6)
T = 2 * math.pi
ts = np.linspace(0, T, 10001)
orb = solve_ivp(grav, (0, T), s0, t_eval=ts, rtol=1e-12, atol=1e-12).y
areas = []
for k in range(10):
    seg = slice(k * 1000, (k + 1) * 1000 + 1)
    px, py = np.concatenate([[0.0], orb[0][seg]]), np.concatenate([[0.0], orb[1][seg]])
    areas.append(0.5 * abs(np.dot(px, np.roll(py, -1)) - np.dot(py, np.roll(px, -1))))
h = s0[0] * s0[3] - s0[1] * s0[2]
print("areas swept in ten equal time slices:", np.round(areas, 6), "; h T / 20 =", round(h * T / 20, 6))
print(f"distance from the star: from {np.hypot(orb[0], orb[1]).min():.3f} to {np.hypot(orb[0], orb[1]).max():.3f}")
for a in (0.5, 1.0, 2.0, 4.0):
    up = lambda t, s: s[1]
    up.direction = 1
    sol = solve_ivp(grav, (0, 100), periapsis_state(a, 0.3), events=up, rtol=1e-12, atol=1e-12)
    print(f"a = {a}: simulated period {sol.t_events[0][1] - sol.t_events[0][0]:.6f}, 2 pi a^1.5 = {2 * math.pi * a ** 1.5:.6f}")
plt.plot(orb[0], orb[1]); plt.plot(0, 0, "y*", ms=15); plt.axis("equal"); plt.show()
```

```output
areas swept in ten equal time slices: [0.251327 0.251327 0.251327 0.251327 0.251327 0.251327 0.251327 0.251327
 0.251327 0.251327] ; h T / 20 = 0.251327
distance from the star: from 0.400 to 1.600
a = 0.5: simulated period 2.221441, 2 pi a^1.5 = 2.221441
a = 1.0: simulated period 6.283185, 2 pi a^1.5 = 6.283185
a = 2.0: simulated period 17.771532, 2 pi a^1.5 = 17.771532
a = 4.0: simulated period 50.265482, 2 pi a^1.5 = 50.265482
```

All ten time slices sweep the same area, 0.251327, equal to hT/20, even though the planet moves between 0.4 and 1.6 from the star: near the star it moves fast and sweeps a short, wide triangle, far away it moves slowly and sweeps a long, thin one. The simulated periods match 2πa^{3/2} to six decimals, so the orbit four times larger takes 4^{3/2} = 8 times as long.

## 2. An orbit from one position and velocity

Given a satellite's position and velocity at one moment, its whole orbit is determined. The energy gives the size: a = −GM/(2E). The angular momentum then gives the shape, through h² = GMa(1 − e²), so e = √(1 − h²/(GMa)). Rearranging the energy formula gives the **vis-viva equation**, v² = GM(2/r − 1/a), which says how fast an object must move at each distance on an orbit of size a, and is the workhorse of mission planning.

If E ≥ 0 the orbit is not closed: E = 0 is a parabola, and E > 0 a hyperbola, the path of an object that passes once and escapes. The **escape speed** from distance r, where E = 0, is √(2GM/r), exactly √2 times the speed of a circular orbit there, √(GM/r). A spacecraft in a circular orbit needs only about 41% more speed to escape completely.

::: math
\[ a = -\frac{GM}{2E}, \qquad e = \sqrt{1 - \frac{h^2}{GMa}}, \qquad v^2 = GM\Big(\frac2r - \frac1a\Big), \qquad v_{\text{circ}} = \sqrt{\frac{GM}r},\ v_{\text{esc}} = \sqrt{\frac{2GM}r} \]
In code: for a satellite at distance 1 moving at different speeds perpendicular to the radius, compute a and e from the formulas, compare with the closest and farthest distances in a simulation, and find the escape speed.
:::

Predict before running: launched sideways at 1.2 times circular speed, how far out does the satellite go?

```python type
for factor in (0.8, 1.0, 1.2, 1.4, 1.5):
    r0, v0 = np.array([1.0, 0.0]), np.array([0.0, factor])
    E = 0.5 * v0 @ v0 - 1 / np.linalg.norm(r0)
    hh = r0[0] * v0[1] - r0[1] * v0[0]
    if E < 0:
        a = -1 / (2 * E)
        e = math.sqrt(max(0.0, 1 - hh ** 2 / a))
        sol = solve_ivp(grav, (0, 2 * math.pi * a ** 1.5), [*r0, *v0], t_eval=np.linspace(0, 2 * math.pi * a ** 1.5, 20001), rtol=1e-12, atol=1e-12).y
        rr = np.hypot(sol[0], sol[1])
        print(f"{factor:.1f} x circular: E = {E:+.3f}, a = {a:.4f}, e = {e:.4f}; closest {a * (1 - e):.4f} (sim {rr.min():.4f}), farthest {a * (1 + e):.4f} (sim {rr.max():.4f})")
    else:
        print(f"{factor:.1f} x circular: E = {E:+.3f} >= 0: escapes (escape speed is sqrt 2 = {math.sqrt(2):.4f} times circular)")
```

```output
0.8 x circular: E = -0.680, a = 0.7353, e = 0.3600; closest 0.4706 (sim 0.4706), farthest 1.0000 (sim 1.0000)
1.0 x circular: E = -0.500, a = 1.0000, e = 0.0000; closest 1.0000 (sim 1.0000), farthest 1.0000 (sim 1.0000)
1.2 x circular: E = -0.280, a = 1.7857, e = 0.4400; closest 1.0000 (sim 1.0000), farthest 2.5714 (sim 2.5714)
1.4 x circular: E = -0.020, a = 25.0000, e = 0.9600; closest 1.0000 (sim 1.0000), farthest 49.0000 (sim 49.0000)
1.5 x circular: E = +0.125 >= 0: escapes (escape speed is sqrt 2 = 1.4142 times circular)
```

At 0.8 times circular speed the satellite falls inwards to 0.47 and returns: the launch point becomes the farthest point of an ellipse with e = 0.36. At exactly circular speed the orbit is a circle, e = 0. At 1.2 times circular the satellite swings out to 2.57, and at 1.4 times to 49, nearly escaping. At 1.5 times circular, above √2 ≈ 1.414, the energy is positive and it escapes for good. In every bound case the formulas match the simulated extremes to four decimals.

::: challenge Orbital elements [medium]
Write `orbit_elements(r, v, GM=1.0)` taking 2D position and velocity (sequences of two numbers) and returning `(a, e)` for a bound orbit, using the energy and angular momentum.
```python starter
def orbit_elements(r, v, GM=1.0):
    return math.hypot(*r), 0.0
```
```python solution
def orbit_elements(r, v, GM=1.0):
    rn = math.hypot(r[0], r[1])
    E = 0.5 * (v[0] ** 2 + v[1] ** 2) - GM / rn
    a = -GM / (2 * E)
    h = r[0] * v[1] - r[1] * v[0]
    return a, math.sqrt(max(0.0, 1 - h * h / (GM * a)))
```
```python test
_a, _e = orbit_elements([1.0, 0.0], [0.0, 1.2])
assert abs(_a - 1 / (2 - 1.44)) < 1e-12 and abs(_a * (1 + _e) - 2.5714) < 1e-3, "Launched at 1.2 times circular speed: a = 1.786, farthest 2.571."
_a2, _e2 = orbit_elements([0.0, 2.0], [-1 / math.sqrt(2), 0.0])
assert abs(_a2 - 2) < 1e-12 and _e2 < 1e-6, "A circular orbit of radius 2."
_s = solve_ivp(grav, (0, 3.7), periapsis_state(1.5, 0.4), rtol=1e-12, atol=1e-12).y[:, -1]
_a3, _e3 = orbit_elements(_s[:2], _s[2:])
assert abs(_a3 - 1.5) < 1e-8 and abs(_e3 - 0.4) < 1e-8, "Any point on the orbit gives the same elements."
"SUCCESS: You recovered an orbit from one state."
```
Hint: E = ½|v|² − GM/|r| gives a = −GM/(2E); h = xv_y − yvₓ; then e = √(1 − h²/(GMa)).
:::

## 3. Where will it be? Kepler's equation

Knowing the orbit's shape does not immediately say *where* the planet is at a given time, because it moves fast near the star and slowly far away. Kepler solved this with an auxiliary angle, the **eccentric anomaly** E, related to the time since closest approach through the **mean anomaly** M = 2πt/T, which increases steadily. Kepler's equation links them: M = E − e sin E. Given E, the position is x = a(cos E − e), y = a√(1 − e²) sin E, with the star at the origin.

Kepler's equation cannot be solved for E with algebra, but [Newton's method](#/notebook-lab?lesson=math-newtons-method) solves it in a few iterations: E ← E − (E − e sin E − M)/(1 − e cos E). Starting from E = M works well for moderate eccentricity, and from E = π for very eccentric orbits. Before computers, astronomers spent centuries inventing clever ways to solve this one equation; it remains the first step of every ephemeris program.

::: math
\[ M = \frac{2\pi t}{T} = E - e\sin E, \qquad E_{n+1} = E_n - \frac{E_n - e\sin E_n - M}{1 - e\cos E_n}, \qquad x = a(\cos E - e),\ y = a\sqrt{1 - e^2}\sin E \]
In code: for an orbit with a = 1 and e = 0.6, solve Kepler's equation with Newton's method at several times, count the iterations, and compare the positions with the simulation from section 1.
:::

Predict before running: how many Newton iterations are needed to solve Kepler's equation to 10⁻¹² for e = 0.6?

```python type
def solve_kepler_demo(M, e, tol=1e-12):
    E, n = (M if e < 0.8 else math.pi), 0
    while True:
        step = (E - e * math.sin(E) - M) / (1 - e * math.cos(E))
        E, n = E - step, n + 1
        if abs(step) < tol:
            return E, n
a, e = 1.0, 0.6
for frac in (0.05, 0.25, 0.5, 0.8):
    t = frac * 2 * math.pi
    E, n = solve_kepler_demo(2 * math.pi * frac, e)
    x, y = a * (math.cos(E) - e), a * math.sqrt(1 - e * e) * math.sin(E)
    i = int(round(frac * 10000))
    print(f"t = {frac:.2f} T: E = {E:.10f} after {n} iterations; Kepler position ({x:+.8f}, {y:+.8f}); simulation ({orb[0][i] + 0:+.8f}, {orb[1][i]:+.8f})")
```

```output
t = 0.05 T: E = 0.7012743863 after 5 iterations; Kepler position (+0.16402058, +0.51615349); simulation (+0.16402058, +0.51615349)
t = 0.25 T: E = 2.0913289660 after 5 iterations; Kepler position (-1.09734230, +0.69404352); simulation (-1.09734230, +0.69404352)
t = 0.50 T: E = 3.1415926536 after 1 iterations; Kepler position (-1.60000000, +0.00000000); simulation (-1.60000000, +0.00000000)
t = 0.80 T: E = 4.4474786555 after 6 iterations; Kepler position (-0.86182272, -0.77209279); simulation (-0.86182272, -0.77209279)
```

Newton's method needs five or six iterations to reach 10⁻¹² (just one at half a period, where the starting guess E = M = π is already the answer), and the positions from Kepler's equation match the simulation to eight decimals at every time. After only 5% of a period the eccentric anomaly is already 0.70 radians, because the planet starts at closest approach, moving fast; at half a period it is exactly at the far end, (−1.6, 0); and at 80% of a period it is on its way back, still on the far side of the star. Solving one equation replaces integrating the orbit step by step.

::: challenge Solving Kepler's equation [medium]
Write `solve_kepler(M, e, tol=1e-12)` returning the eccentric anomaly E with E − e sin E = M, using Newton's method. Start from E = M if e < 0.8 and from E = π otherwise.
```python starter
def solve_kepler(M, e, tol=1e-12):
    return M + e * math.sin(M)
```
```python solution
def solve_kepler(M, e, tol=1e-12):
    E = M if e < 0.8 else math.pi
    for _ in range(100):
        step = (E - e * math.sin(E) - M) / (1 - e * math.cos(E))
        E -= step
        if abs(step) < tol:
            break
    return E
```
```python test
for _M, _e in ((0.3, 0.6), (2.0, 0.1), (0.1, 0.95), (5.0, 0.99), (math.pi, 0.5)):
    _E = solve_kepler(_M, _e)
    assert abs(_E - _e * math.sin(_E) - _M) < 1e-11, f"Kepler's equation must hold for M = {_M}, e = {_e}."
assert solve_kepler(1.0, 0.0) == 1.0, "A circular orbit: E = M."
"SUCCESS: You solved Kepler's equation."
```
Hint: f(E) = E − e sin E − M has derivative 1 − e cos E, which is never zero for e < 1, so Newton's method is safe.
:::

## 4. From Earth to Mars

To move a spacecraft from one circular orbit to a larger one with the least fuel, Walter Hohmann showed in 1925 that the best two-burn route is half of an ellipse that just touches both circles: its closest point on the inner orbit and its farthest on the outer. One burn speeds the craft up at the start, putting it on the ellipse; a second burn at the far end speeds it up again to match the outer circular orbit. The vis-viva equation gives both burns, and Kepler's third law gives the travel time, half the ellipse's period.

For Earth to Mars, with orbits of radius 1 and 1.524 astronomical units, the transfer ellipse has a = 1.262 AU, so the trip takes half of 1.262^{3/2} years, about 259 days. The planets must be lined up so that Mars arrives at the far end at the same moment, which happens only about every 26 months, the **launch windows** that set the rhythm of Mars exploration.

::: math
\[ a_t = \frac{r_1 + r_2}2, \qquad \Delta v_1 = \sqrt{\frac{GM}{r_1}}\Big(\sqrt{\frac{2r_2}{r_1 + r_2}} - 1\Big), \quad \Delta v_2 = \sqrt{\frac{GM}{r_2}}\Big(1 - \sqrt{\frac{2r_1}{r_1 + r_2}}\Big), \qquad t = \pi\sqrt{\frac{a_t^3}{GM}} \]
In code: compute the burns in km/s and the travel time in days for Earth to Mars using the Sun's GM, then check in scaled units by simulating the burn and timing the arrival at 1.524.
:::

Predict before running: is the first burn larger or smaller than the second?

```python type
GM_sun, AU = 1.32712440018e20, 1.495978707e11
r1, r2 = 1.0 * AU, 1.524 * AU
at = (r1 + r2) / 2
dv1 = math.sqrt(GM_sun / r1) * (math.sqrt(2 * r2 / (r1 + r2)) - 1)
dv2 = math.sqrt(GM_sun / r2) * (1 - math.sqrt(2 * r1 / (r1 + r2)))
t_tr = math.pi * math.sqrt(at ** 3 / GM_sun)
print(f"Earth's orbital speed {math.sqrt(GM_sun / r1) / 1000:.2f} km/s; burn 1: {dv1 / 1000:.3f} km/s, burn 2: {dv2 / 1000:.3f} km/s; travel time {t_tr / 86400:.1f} days")
ratio = 1.524
v_after = math.sqrt(2 * ratio / (1 + ratio))
far = lambda t, s: s[0] * s[2] + s[1] * s[3]
far.direction, far.terminal = -1, True
sol = solve_ivp(grav, (0, 10), [1.0, 0.0, 0.0, v_after], events=far, rtol=1e-12, atol=1e-12)
r_arr = math.hypot(*sol.y_events[0][0][:2])
print(f"scaled simulation: arrives at r = {r_arr:.6f} after {sol.t_events[0][0]:.6f} time units = {sol.t_events[0][0] / (2 * math.pi) * 365.25:.1f} days")
```

```output
Earth's orbital speed 29.78 km/s; burn 1: 2.946 km/s, burn 2: 2.650 km/s; travel time 258.9 days
scaled simulation: arrives at r = 1.524000 after 4.453884 time units = 258.9 days
```

Earth moves around the Sun at 29.78 km/s. The first burn adds about 2.94 km/s and the second about 2.65 km/s, smaller because everything moves more slowly farther from the Sun. The trip takes about 259 days. In the scaled simulation, the craft starting at Earth's distance with the boosted speed reaches its farthest point at exactly 1.524 AU after 4.45 time units, which is 259 days, confirming the formulas.

::: challenge Hohmann transfer [medium]
Write `hohmann(r1, r2, GM)` returning `(dv1, dv2, transfer_time)` for a Hohmann transfer from a circular orbit of radius r1 to one of radius r2 > r1 (all in SI units).
```python starter
def hohmann(r1, r2, GM):
    v1, v2 = math.sqrt(GM / r1), math.sqrt(GM / r2)
    return v1 - v2, 0.0, 0.0
```
```python solution
def hohmann(r1, r2, GM):
    dv1 = math.sqrt(GM / r1) * (math.sqrt(2 * r2 / (r1 + r2)) - 1)
    dv2 = math.sqrt(GM / r2) * (1 - math.sqrt(2 * r1 / (r1 + r2)))
    return dv1, dv2, math.pi * math.sqrt(((r1 + r2) / 2) ** 3 / GM)
```
```python test
_d1, _d2, _t = hohmann(AU, 1.524 * AU, GM_sun)
assert abs(_d1 - dv1) < 1e-6 and abs(_d2 - dv2) < 1e-6 and abs(_t / 86400 - 258.8) < 0.5, "Earth to Mars."
_GMe = 3.986004418e14
_d1g, _d2g, _tg = hohmann(6.678e6, 4.2164e7, _GMe)
assert abs(_d1g - 2426) < 2 and abs(_d2g - 1467) < 2 and abs(_tg / 3600 - 5.275) < 0.01, "From a 300 km orbit to geostationary: about 2.43 and 1.47 km/s, 5.3 hours."
"SUCCESS: You planned a Hohmann transfer."
```
Hint: At each end, the burn is the difference between the transfer ellipse's speed (vis-viva with a = (r₁ + r₂)/2) and the circular speed √(GM/r).
:::

## 5. Mercury's turning orbit

A perfect 1/r² force gives an ellipse that closes on itself forever. Any small extra force, from other planets or from corrections to Newton's law, makes the ellipse slowly rotate: its closest point, the **perihelion**, advances a little each orbit. Astronomers in the 1800s found that Mercury's perihelion advances by about 43 arcseconds per century more than the pull of the other planets explains. In 1915 Albert Einstein showed that general relativity adds a small term to the effective force, proportional to 1/r⁴, which predicts an advance of 6πGM/(c²a(1 − e²)) radians per orbit: exactly the missing 43″.

The demo first measures the advance numerically, in scaled units with an artificially small speed of light so that the effect is visible, by recording the angle of each closest approach. Then it computes the real value for Mercury from its orbital data. The match between a tiny anomaly and a new theory's prediction was one of the first tests general relativity passed.

::: math
\[ \mathbf r'' = -\frac{GM\,\mathbf r}{|\mathbf r|^3}\Big(1 + \frac{3h^2}{c^2|\mathbf r|^2}\Big), \qquad \Delta\varphi = \frac{6\pi GM}{c^2 a(1 - e^2)} \text{ per orbit} \]
In code: with GM = 1, a = 1, e = 0.5 and c = 20, simulate ten orbits with the corrected force, find the angle of each perihelion with an event, and compare the advance per orbit with the formula; then compute Mercury's advance in arcseconds per century.
:::

Predict before running: Mercury orbits the Sun about 415 times per century. If each orbit advances by about 5 × 10⁻⁷ radians, how many arcseconds per century is that?

```python type
c_toy = 20.0
s0 = periapsis_state(1.0, 0.5)
h_toy = s0[0] * s0[3]
def gr(t, s):
    r2 = s[0] ** 2 + s[1] ** 2
    f = (1 + 3 * h_toy ** 2 / (c_toy ** 2 * r2)) / r2 ** 1.5
    return [s[2], s[3], -f * s[0], -f * s[1]]
peri = lambda t, s: s[0] * s[2] + s[1] * s[3]
peri.direction = 1
sol = solve_ivp(gr, (0, 10.5 * 2 * math.pi), s0, events=peri, rtol=1e-12, atol=1e-12)
angles = np.unwrap([math.atan2(p[1], p[0]) for p in sol.y_events[0]])
print(f"perihelion angles: {np.round(angles[:5], 5)} ...; advance per orbit {np.mean(np.diff(angles)):.5f} rad")
print(f"formula 6 pi GM / (c^2 a (1 - e^2)) = {6 * math.pi / (c_toy ** 2 * 1.0 * 0.75):.5f} rad")
c = 299792458.0
a_merc, e_merc, T_merc = 5.7909e10, 0.2056, 87.969
dphi = 6 * math.pi * GM_sun / (c ** 2 * a_merc * (1 - e_merc ** 2))
per_century = dphi * 36525 / T_merc * 180 / math.pi * 3600
print(f"Mercury: {dphi:.3e} rad per orbit, {36525 / T_merc:.1f} orbits per century -> {per_century:.2f} arcseconds per century")
```

```output
perihelion angles: [0.      0.06452 0.12903 0.19355 0.25807] ...; advance per orbit 0.06452 rad
formula 6 pi GM / (c^2 a (1 - e^2)) = 0.06283 rad
Mercury: 5.019e-07 rad per orbit, 415.2 orbits per century -> 42.98 arcseconds per century
```

The perihelion advances by the same angle every orbit, about 0.0645 radians, within 3% of the formula's 0.0628 for this exaggerated case; the difference comes from the formula being the first term of an expansion in 1/c², and c = 20 is not very large. For Mercury the advance is about 5.02 × 10⁻⁷ radians per orbit, and with 415.2 orbits per century that adds up to 42.98 arcseconds per century, the anomaly that Newtonian gravity could not explain.

## Reference: orbits

- r″ = −GMr/|r|³; energy E = ½v² − GM/r = −GM/(2a); angular momentum h conserved, dA/dt = h/2 (Kepler 2); T = 2π√(a³/GM) (Kepler 3).
- From one state: a = −GM/(2E), e = √(1 − h²/(GMa)); vis-viva v² = GM(2/r − 1/a); escape speed √2 times circular.
- Kepler's equation M = E − e sin E, solved by Newton's method; position x = a(cos E − e), y = a√(1 − e²) sin E.
- Hohmann transfer: half an ellipse with a = (r₁ + r₂)/2; Earth to Mars ≈ 2.94 + 2.65 km/s, 259 days.
- Small extra forces make the perihelion advance; general relativity gives 6πGM/(c²a(1 − e²)) per orbit, 43″ per century for Mercury.

As a transfer task, a satellite in a circular orbit 400 km above the Earth (radius 6,371 km, GM = 3.986 × 10¹⁴ m³/s²) fires its engine to lower its closest approach to 100 km, where the atmosphere will slow it. Find the burn needed, the new orbit's period, and, using Kepler's equation, how long after the burn the satellite reaches 200 km altitude. The next lesson studies spinning bodies, whose angular momentum behaves in surprising ways: rigid-body rotation.
