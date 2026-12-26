# Gradient fields and potentials

Some vector fields are the gradient of a scalar function: F = ∇φ. Such fields are called **gradient fields** or **conservative fields**, and φ is a **potential** (physicists usually write F = −∇V and call V the potential energy). Gravity, the electric field of static charges and the force of an ideal spring are all of this kind. A gradient field is far simpler than it looks: two or three components at every point are all encoded in one scalar function, and the work done moving through the field depends only on where you start and where you finish.

This lesson shows that a gradient field is perpendicular to the level curves of its potential, gives a test for whether a field is a gradient, recovers the potential from the field by integration, checks that work depends only on the endpoints, finds the one famous field that passes the test and still is not a gradient, and connects potentials to the conservation of energy.

Prerequisites: [directional derivatives and the gradient](#/notebook-lab?lesson=math-directional-derivatives), [partial derivatives in depth](#/notebook-lab?lesson=math-partial-derivatives) and [vector fields](#/notebook-lab?lesson=math-vector-fields). Run the demos in order: the first one imports the libraries the rest use.

## 1. Fields from potentials

If F = ∇φ, then at every point F points in the direction in which φ increases fastest, and it is perpendicular to the level curve of φ through that point, because moving along a level curve does not change φ. The gravitational field of masses at fixed points has potential φ = Σ GMᵢ/|r − rᵢ| (with the sign chosen so that F = ∇φ points towards the masses). Computing one scalar sum and differentiating it is simpler than adding vectors, and the contour lines of φ (equipotentials) give an instant picture of the field.

::: math
\[ \mathbf F = \nabla\varphi = \Big(\frac{\partial\varphi}{\partial x}, \frac{\partial\varphi}{\partial y}\Big); \qquad \varphi(\mathbf r) = \sum_i \frac{m_i}{\lVert\mathbf r - \mathbf r_i\rVert}; \qquad \mathbf F\cdot\mathbf T = 0 \text{ along level curves} \]
In code: two masses, 1 at (−1, 0) and 0.5 at (1, 0); compare the field from adding the two pulls directly with the gradient of φ by central differences; take a contour of φ, compute tangent vectors along it, and measure the largest |cos| of the angle between field and tangent; plot equipotentials with arrows.
:::

Predict before running: on a level curve of φ, what should the angle between the field and the curve be?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate

masses = [(1.0, -1.0, 0.0), (0.5, 1.0, 0.0)]
def phi(x, y):
    return sum(m / np.hypot(x - a, y - b) for m, a, b in masses)
def pull(x, y):
    Fx = sum(-m * (x - a) / np.hypot(x - a, y - b) ** 3 for m, a, b in masses)
    Fy = sum(-m * (y - b) / np.hypot(x - a, y - b) ** 3 for m, a, b in masses)
    return Fx, Fy
rng = np.random.default_rng(216)
pts = rng.uniform(-2.5, 2.5, (2000, 2))
pts = pts[np.min([np.hypot(pts[:, 0] - a, pts[:, 1] - b) for _, a, b in masses], axis=0) > 0.3]
h = 1e-5
gx = (phi(pts[:, 0] + h, pts[:, 1]) - phi(pts[:, 0] - h, pts[:, 1])) / (2 * h)
gy = (phi(pts[:, 0], pts[:, 1] + h) - phi(pts[:, 0], pts[:, 1] - h)) / (2 * h)
Fx, Fy = pull(pts[:, 0], pts[:, 1])
print(f"{len(pts)} points: largest difference between the summed pulls and grad phi: {np.max(np.hypot(gx - Fx, gy - Fy)):.2e}")
g = np.linspace(-2.5, 2.5, 300)
X, Y = np.meshgrid(g, g)
fig, ax = plt.subplots(figsize=(6, 5))
cs = ax.contour(X, Y, phi(X, Y), levels=[0.6, 0.8, 1.0, 1.5, 2.5, 4.0])
seg = cs.allsegs[2][0]
tang = np.diff(seg, axis=0)
mid = (seg[1:] + seg[:-1]) / 2
Fm = np.array(pull(mid[:, 0], mid[:, 1])).T
cosang = np.abs(np.sum(Fm * tang, axis=1)) / (np.linalg.norm(Fm, axis=1) * np.linalg.norm(tang, axis=1))
print(f"level curve phi = 1.0 ({len(seg)} points): largest |cos(angle)| between field and tangent {cosang.max():.4f}, median {np.median(cosang):.5f}")
q = np.linspace(-2.5, 2.5, 21)
QX, QY = np.meshgrid(q, q)
QU, QV = pull(QX, QY)
L = np.hypot(QU, QV)
ax.quiver(QX, QY, QU / L, QV / L, alpha=0.5)
ax.set_aspect("equal"); ax.set_title("equipotentials and field directions")
plt.show()
```

```output
1963 points: largest difference between the summed pulls and grad phi: 9.94e-09
level curve phi = 1.0 (779 points): largest |cos(angle)| between field and tangent 0.0107, median 0.00108
```

The field computed from the gradient of the single function φ matches the vector sum of the two pulls to about the accuracy of the finite differences. Along the equipotential φ = 1 the field is perpendicular to the curve: the cosine of the angle is at most 0.011 (median 0.001), its small non-zero values coming only from approximating the curve by short straight segments. The plot shows the arrows crossing every contour at right angles and crowding where contours are close, where the field is strong.

## 2. Testing whether a field is a gradient

If F = (P, Q) = ∇φ with φ smooth, then P = φ_x and Q = φ_y, so ∂P/∂y = φ_xy and ∂Q/∂x = φ_yx. Mixed partials are equal, so a gradient field must satisfy **∂P/∂y = ∂Q/∂x** everywhere. The difference ∂Q/∂x − ∂P/∂y is the scalar curl, which a later lesson studies as the local rotation of the field. The converse also holds on a region without holes (a simply connected region): if the test passes there, a potential exists. The demo tests four fields by finite differences at random points.

::: math
\[ \mathbf F = \nabla\varphi \implies \frac{\partial P}{\partial y} = \frac{\partial Q}{\partial x}; \qquad \text{on a simply connected region the converse holds} \]
In code: compute max |∂Q/∂x − ∂P/∂y| over 500 random points for F₁ = (2xy + cos x, x² + 3y²), F₂ = (y, −x), F₃ = (y e^{xy}, x e^{xy} + 1), F₄ = (x² + y, x y).
:::

Predict before running: which of the four fields fail the test?

```python type
cands = {
    "F1 = (2xy + cos x, x^2 + 3y^2)": (lambda x, y: 2 * x * y + np.cos(x), lambda x, y: x * x + 3 * y * y),
    "F2 = (y, -x)": (lambda x, y: y, lambda x, y: -x),
    "F3 = (y e^xy, x e^xy + 1)": (lambda x, y: y * np.exp(x * y), lambda x, y: x * np.exp(x * y) + 1),
    "F4 = (x^2 + y, x y)": (lambda x, y: x * x + y, lambda x, y: x * y),
}
P0 = rng.uniform(-1.5, 1.5, (500, 2))
x0, y0 = P0[:, 0], P0[:, 1]
rows = []
for name, (P, Q) in cands.items():
    Py = (P(x0, y0 + h) - P(x0, y0 - h)) / (2 * h)
    Qx = (Q(x0 + h, y0) - Q(x0 - h, y0)) / (2 * h)
    d = np.abs(Qx - Py).max()
    rows.append({"field": name, "max |Qx - Py|": f"{d:.1e}", "gradient?": "yes" if d < 1e-5 else "no"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
                         field max |Qx - Py| gradient?
F1 = (2xy + cos x, x^2 + 3y^2)       6.7e-11       yes
                  F2 = (y, -x)       2.0e+00        no
     F3 = (y e^xy, x e^xy + 1)       3.6e-10       yes
           F4 = (x^2 + y, x y)       2.5e+00        no
```

F₁ and F₃ pass, with differences at the level of rounding in the finite differences; F₂ and F₄ fail clearly. F₂ = (y, −x) is a clockwise rotation, ∂Q/∂x − ∂P/∂y = −2 everywhere, and no function can have a gradient that circles around, since climbing all the way round would return you higher than you started. F₄ fails more subtly: its scalar curl y − 1 vanishes on the line y = 1 but not elsewhere, and a gradient field must pass everywhere. The test costs only two derivatives and should be the first thing checked before looking for a potential.

## 3. Recovering the potential

When the test passes on a simply connected region, the potential can be built by integrating along a path from a base point. The easiest path from (0, 0) to (x, y) goes along the x-axis and then straight up: φ(x, y) = ∫₀ˣ P(t, 0) dt + ∫₀ʸ Q(x, t) dt. Done by hand, the same idea reads: integrate P with respect to x, adding an unknown function g(y), then choose g so that the y-derivative matches Q. For F₁ this gives φ = x²y + sin x + y³; for F₃ it gives φ = e^{xy} + y − 1, up to constants.

::: math
\[ \varphi(x, y) = \int_0^x P(t, 0)\,dt + \int_0^y Q(x, t)\,dt; \qquad \mathbf F_1:\ \varphi = x^2y + \sin x + y^3 \]
In code: build φ for F₁ and F₃ numerically with quad on the two-segment path at a few points; compare with the formulas (adjusted to vanish at the origin); also build φ for the non-gradient F₄ along two different paths (x then y, y then x) and compare.
:::

Predict before running: for F₄, will the two path orders give the same value at (1, 1)?

```python type
def potential_xy(P, Q, x, y):
    return integrate.quad(lambda t: P(t, 0.0), 0, x)[0] + integrate.quad(lambda t: Q(x, t), 0, y)[0]
def potential_yx(P, Q, x, y):
    return integrate.quad(lambda t: Q(0.0, t), 0, y)[0] + integrate.quad(lambda t: P(t, y), 0, x)[0]
P1, Q1 = cands["F1 = (2xy + cos x, x^2 + 3y^2)"]
P3, Q3 = cands["F3 = (y e^xy, x e^xy + 1)"]
P4, Q4 = cands["F4 = (x^2 + y, x y)"]
exact1 = lambda x, y: x * x * y + math.sin(x) + y ** 3
exact3 = lambda x, y: math.exp(x * y) + y - 1
for (x, y) in [(1.0, 1.0), (-0.5, 2.0), (2.0, -1.0)]:
    print(f"({x:5.1f}, {y:5.1f}): F1 potential {potential_xy(P1, Q1, x, y):9.6f} (formula {exact1(x, y):9.6f}); "
          f"F3 potential {potential_xy(P3, Q3, x, y):9.6f} (formula {exact3(x, y):9.6f})")
print(f"F4 at (1, 1): x-then-y path {potential_xy(P4, Q4, 1, 1):.6f}, y-then-x path {potential_yx(P4, Q4, 1, 1):.6f}")
```

```output
(  1.0,   1.0): F1 potential  2.841471 (formula  2.841471); F3 potential  2.718282 (formula  2.718282)
( -0.5,   2.0): F1 potential  8.020574 (formula  8.020574); F3 potential  1.367879 (formula  1.367879)
(  2.0,  -1.0): F1 potential -4.090703 (formula -4.090703); F3 potential -1.864665 (formula -1.864665)
F4 at (1, 1): x-then-y path 0.833333, y-then-x path 1.333333
```

For both gradient fields the integral along the two-segment path reproduces the potential formula at every test point. For F₄, which failed the test, the two orders of path give different values at (1, 1), 5/6 and 4/3, so there is no single function φ whose value they could both be: the "potential" would depend on the route. The fact that a field passes the mixed-partials test is exactly what makes every route give the same answer.

::: challenge Building a potential numerically [medium]
Write `potential(P, Q, x, y)` returning φ(x, y) = ∫₀ˣ P(t, 0) dt + ∫₀ʸ Q(x, t) dt using `integrate.quad`.
```python starter
def potential(P, Q, x, y):
    return integrate.quad(lambda t: P(t, 0.0), 0, x)[0] + integrate.quad(lambda t: Q(0.0, t), 0, y)[0]
```
```python solution
def potential(P, Q, x, y):
    return integrate.quad(lambda t: P(t, 0.0), 0, x)[0] + integrate.quad(lambda t: Q(x, t), 0, y)[0]
```
```python test
assert abs(potential(lambda x, y: 2 * x * y + np.cos(x), lambda x, y: x * x + 3 * y * y, 1.0, 2.0) - (2 + np.sin(1) + 8)) < 1e-9, "F1 at (1, 2)."
assert abs(potential(lambda x, y: y, lambda x, y: x, 3.0, 4.0) - 12.0) < 1e-9, "F = (y, x) has potential xy."
assert abs(potential(lambda x, y: 2 * x, lambda x, y: 2 * y, -1.0, 2.0) - 5.0) < 1e-9, "F = (2x, 2y) has potential x^2 + y^2."
"SUCCESS: You recovered a potential from its field."
```
Hint: On the vertical segment, x is no longer 0: the segment runs from (x, 0) up to (x, y).
:::

## 4. Work depends only on the endpoints, except around a hole

The **work** done by a force F along a path, the sum of F · Δr over small steps, is the subject of the lesson on line integrals. For a gradient field it equals φ(end) − φ(start), whatever the path, because each step contributes about ∇φ · Δr ≈ Δφ and the changes telescope. Around any closed loop the work is zero.

The vortex field F = (−y, x)/(x² + y²) is the classic trap. It passes the mixed-partials test everywhere except the origin, where it is undefined. Locally it is the gradient of the polar angle θ = atan2(y, x). But θ jumps by 2π when you go once around, so it is not a single-valued function on the punctured plane, and the work around a loop enclosing the origin is 2π, not zero. The hole at the origin is what breaks the converse in section 2.

::: math
\[ \int_C \nabla\varphi\cdot d\mathbf r = \varphi(\mathbf b) - \varphi(\mathbf a); \qquad \mathbf F = \frac{(-y, x)}{x^2 + y^2}:\ \frac{\partial Q}{\partial x} = \frac{\partial P}{\partial y} \text{ but } \oint_{\text{around } 0}\mathbf F\cdot d\mathbf r = 2\pi \]
In code: approximate work by summing F at segment midpoints dotted with segment vectors (20,000 segments); F₁ from (0, 0) to (1, 2) along a straight line, a parabola and a wiggly path; the vortex field around a circle centred at the origin, a circle centred at (3, 0) and a figure of eight around the origin twice.
:::

Predict before running: what is the work done by the vortex field around a circle that does not enclose the origin?

```python type
def work(Ffun, path, n=20000):
    t = np.linspace(0, 1, n + 1)
    R = path(t)
    mid, d = (R[:, 1:] + R[:, :-1]) / 2, np.diff(R, axis=1)
    Fx, Fy = Ffun(mid[0], mid[1])
    return float(np.sum(Fx * d[0] + Fy * d[1]))
F1 = lambda x, y: (P1(x, y), Q1(x, y))
paths = {"straight line": lambda t: np.array([t, 2 * t]),
         "parabola y = 2x^2": lambda t: np.array([t, 2 * t * t]),
         "wiggly": lambda t: np.array([t + 0.3 * np.sin(6 * np.pi * t), 2 * t + 0.5 * np.sin(4 * np.pi * t)])}
for name, pth in paths.items():
    print(f"F1, {name}: work {work(F1, pth):.6f}")
print(f"potential difference phi(1, 2) - phi(0, 0) = {exact1(1, 2) - exact1(0, 0):.6f}")
vortex = lambda x, y: (-y / (x * x + y * y), x / (x * x + y * y))
loops = {"unit circle around the origin": lambda t: np.array([np.cos(2 * np.pi * t), np.sin(2 * np.pi * t)]),
         "circle centred at (3, 0)": lambda t: np.array([3 + np.cos(2 * np.pi * t), np.sin(2 * np.pi * t)]),
         "circle around the origin twice": lambda t: np.array([2 * np.cos(4 * np.pi * t), 2 * np.sin(4 * np.pi * t)])}
for name, pth in loops.items():
    print(f"vortex, {name}: work {work(vortex, pth):.6f} = {work(vortex, pth) / (2 * math.pi):.4f} x 2 pi")
```

```output
F1, straight line: work 10.841471
F1, parabola y = 2x^2: work 10.841471
F1, wiggly: work 10.841471
potential difference phi(1, 2) - phi(0, 0) = 10.841471
vortex, unit circle around the origin: work 6.283185 = 1.0000 x 2 pi
vortex, circle centred at (3, 0): work 0.000000 = 0.0000 x 2 pi
vortex, circle around the origin twice: work 12.566371 = 2.0000 x 2 pi
```

For F₁ the straight line, the parabola and the wiggly path all give the same work, equal to the potential difference φ(1, 2) − φ(0, 0) = 10 + sin 1 ≈ 10.84. For the vortex field, a loop that does not surround the origin gives zero work, as for any gradient field, because in a region without the hole θ can be defined consistently. A loop around the origin once gives 2π and twice gives 4π: the work counts how many times the path winds around the hole. This **winding number** idea is the basis of the argument principle in complex analysis and of topological reasoning in physics.

## 5. Potentials and conservation of energy

A particle of mass 1 moving in a force field F = −∇V obeys r″ = −∇V(r). Then the total energy E = ½|r′|² + V(r) is constant, because dE/dt = r′ · r″ + ∇V · r′ = r′ · (r″ + ∇V) = 0. This is why potentials matter in physics: they make energy a conserved quantity. A force that is not a gradient can pump energy in or out: a particle pushed by a swirling force gains energy every time it goes around. And the **gradient flow** r′ = −∇V, which moves downhill as fast as possible (continuous gradient descent), always decreases V, so it can never go round in a closed loop.

::: math
\[ \mathbf r'' = -\nabla V \implies \frac{d}{dt}\Big(\tfrac12\lVert\mathbf r'\rVert^2 + V(\mathbf r)\Big) = 0; \qquad \mathbf r' = -\nabla V \implies \frac{dV}{dt} = -\lVert\nabla V\rVert^2 \le 0 \]
In code: a particle in V = ½(x² + 4y²) + 0.1x⁴ (an anharmonic bowl) integrated for 50 time units; report the range of the energy; repeat with an extra swirling force 0.2·(−y, x) and report the energy at the end; then run the gradient flow of V from (2, 1) and check that V never increases.
:::

Predict before running: with the swirling force added, will the particle's energy at the end be larger or smaller than at the start?

```python type
V = lambda x, y: 0.5 * (x * x + 4 * y * y) + 0.1 * x ** 4
gradV = lambda x, y: np.array([x + 0.4 * x ** 3, 4 * y])
def motion(swirl):
    def rhs(t, s):
        x, y, vx, vy = s
        a = -gradV(x, y) + swirl * np.array([-y, x])
        return [vx, vy, a[0], a[1]]
    return integrate.solve_ivp(rhs, (0, 50), [1.5, 0.0, 0.0, 0.8], rtol=1e-10, atol=1e-12, max_step=0.05)
for swirl in (0.0, 0.2):
    s = motion(swirl)
    E = 0.5 * (s.y[2] ** 2 + s.y[3] ** 2) + V(s.y[0], s.y[1])
    print(f"swirl {swirl}: energy at start {E[0]:.6f}, at end {E[-1]:.6f}, range [{E.min():.6f}, {E.max():.6f}]")
g_flow = integrate.solve_ivp(lambda t, p: -gradV(*p), (0, 10), [2.0, 1.0], rtol=1e-10, atol=1e-12, max_step=0.05)
Vt = V(g_flow.y[0], g_flow.y[1])
print(f"gradient flow from (2, 1): V from {Vt[0]:.4f} to {Vt[-1]:.2e}; largest single increase {np.max(np.diff(Vt)):.2e}")
```

```output
swirl 0.0: energy at start 1.951250, at end 1.951250, range [1.951250, 1.951250]
swirl 0.2: energy at start 1.951250, at end 2.130202, range [1.748581, 2.358808]
gradient flow from (2, 1): V from 5.6000 to 1.59e-09; largest single increase -3.47e-11
```

In the pure potential field the energy stays at 1.951250 to every printed decimal over fifty time units, even though the particle moves on a complicated path in the anharmonic bowl. With the swirling force, which is not a gradient, the energy wanders between 1.75 and 2.36 and ends at 2.13, higher than it started: the force does net work as the particle goes around, so there is no potential energy to balance the books. The gradient flow slides straight downhill, with V decreasing at every step from its starting value to essentially zero at the bottom of the bowl. A conserved energy constrains motion to a level set of E, which is how physicists predict turning points and escape speeds without solving the equations of motion.

## Reference: gradient fields and potentials

- F = ∇φ: perpendicular to level curves of φ, strongest where they crowd.
- Test: ∂P/∂y = ∂Q/∂x is necessary; sufficient on simply connected regions.
- Potential by integration: φ(x, y) = ∫₀ˣ P(t, 0) dt + ∫₀ʸ Q(x, t) dt, or integrate P in x and fix g(y).
- Work of a gradient field = φ(end) − φ(start); zero around closed loops.
- The vortex (−y, x)/r² passes the test but has work 2π × winding number around the origin.
- F = −∇V conserves E = ½|v|² + V; gradient flow decreases V and has no closed orbits.

As a transfer task, decide which of these fields is a gradient in three dimensions using the three mixed-partials conditions, and find the potential when it exists: (yz, xz, xy), (y, z, x) and (2x e^{y}, x² e^{y} + z, y). Then compute the escape speed from the Earth's surface using the gravitational potential and energy conservation, and compare with 11.2 km/s. The next lesson measures how a field spreads out and how it swirls at each point: divergence and curl.
