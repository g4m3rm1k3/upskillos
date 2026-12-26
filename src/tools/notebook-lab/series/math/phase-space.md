# Phase space

To predict the future of a pendulum you need two numbers: where it is and how fast it is moving. To predict two interacting populations you need both sizes. The set of all such states is the system's **phase space**, and an autonomous differential equation, one whose rule does not depend on time, attaches an arrow to every point of it: the direction the state moves next. Solutions are curves that follow the arrows, and drawing many of them at once, the **phase portrait**, shows every possible future of the system in one picture, without solving anything by formula.

Earlier lessons met pieces of this picture: [slope fields](#/notebook-lab?lesson=math-slope-fields) for one variable, the pendulum's swinging and spinning orbits in [the pendulum](#/notebook-lab?lesson=math-the-pendulum), and the area-preserving flow of frictionless mechanics in [energy drift and symplectic integrators](#/notebook-lab?lesson=math-energy-and-integrators). This lesson treats phase space as a tool in its own right. It finds equilibria where **nullclines** cross, uses them to understand a genetic switch with two stable states, measures how a flow shrinks areas through its **divergence**, maps which starting states end up where, the **basins of attraction**, and finally steps into three dimensions, where the Lorenz system shows motion that no two-dimensional system can produce.

Prerequisites: [the pendulum, beyond small angles](#/notebook-lab?lesson=math-the-pendulum), [coupled oscillators](#/notebook-lab?lesson=math-coupled-oscillators) and [Runge–Kutta and solve_ivp](#/notebook-lab?lesson=math-runge-kutta). Run the demos in order: the first one imports the libraries the rest use.

## 1. A double well

A ball rolling in a landscape with two valleys separated by a hill obeys x″ = x − x³: the force is the negative slope of the potential V(x) = −x²/2 + x⁴/4, which has wells at x = ±1 and a hump at 0. The same equation describes a buckled beam that can snap between two shapes. As a system for the state (x, v), it reads x′ = v, v′ = x − x³. The energy E = ½v² + V(x) is conserved, so every trajectory lies on a curve of constant energy.

The phase portrait has three equilibria, where both derivatives vanish: the bottoms of the wells at (±1, 0), circled by closed orbits, and the hilltop (0, 0). The curve E = 0 through the hilltop is a figure of eight, the **separatrix**: inside each loop the ball rolls back and forth in one valley, and outside it, with enough energy to clear the hump, it rolls over both valleys. Each orbit's shape can be read off without integrating anything.

::: math
\[ x' = v, \quad v' = x - x^3, \qquad E = \tfrac12 v^2 - \tfrac12x^2 + \tfrac14x^4, \qquad E < 0: \text{one well}; \quad E > 0: \text{both wells} \]
In code: draw the phase portrait with `streamplot` and the separatrix, then start at four points, report each one's energy, which region it explores, and how often it crosses x = 0 in 50 time units.
:::

Predict before running: the start (−1.5, 0) has energy +0.14. Does it stay in the left well?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

dw = lambda t, s: [s[1], s[0] - s[0] ** 3]
E = lambda x, v: 0.5 * v ** 2 - 0.5 * x ** 2 + 0.25 * x ** 4
X, V = np.meshgrid(np.linspace(-2, 2, 41), np.linspace(-1.5, 1.5, 31))
plt.streamplot(X, V, V, X - X ** 3, density=1.2, color="gray", linewidth=0.6)
plt.contour(X, V, E(X, V), levels=[0.0], colors="red")
plt.xlabel("x"); plt.ylabel("v"); plt.show()
for x0, v0 in ((1.2, 0.0), (0.05, 0.0), (-1.5, 0.0), (0.0, 0.5)):
    sol = solve_ivp(dw, (0, 50), [x0, v0], t_eval=np.linspace(0, 50, 50001), rtol=1e-11, atol=1e-12)
    x = sol.y[0]
    crossings = int(np.sum(np.sign(x[1:]) != np.sign(x[:-1])))
    print(f"start ({x0:5.2f}, {v0}): energy {E(x0, v0):+.4f}; x ranges over [{x.min():+.3f}, {x.max():+.3f}]; crosses x = 0 {crossings} times")
```

```output
start ( 1.20, 0.0): energy -0.2016; x ranges over [+0.748, +1.200]; crosses x = 0 0 times
start ( 0.05, 0.0): energy -0.0012; x ranges over [+0.050, +1.413]; crosses x = 0 0 times
start (-1.50, 0.0): energy +0.1406; x ranges over [-1.500, +1.500]; crosses x = 0 11 times
start ( 0.00, 0.5): energy +0.1250; x ranges over [-1.492, +1.492]; crosses x = 0 11 times
```

The red figure of eight is the separatrix. The starts at (1.2, 0) and (0.05, 0) have negative energy and stay in the right well: the first oscillates between about 0.75 and 1.2, the second, starting near the hilltop, swings all the way out to about 1.41 and back, very slowly near the top. The start at (−1.5, 0), with energy +0.14, does not stay in the left well; it rolls over both, between −1.5 and +1.5, crossing x = 0 eleven times in 50 time units. So does (0, 0.5), launched from the hilltop with a little speed.

::: challenge Which orbit? [easy]
Write `which_orbit(x, v)` for the double well x″ = x − x³, returning `"left"` or `"right"` if the state's orbit stays in one well, or `"both"` if it visits both. Use the energy, and treat E = 0 as `"both"`.
```python starter
def which_orbit(x, v):
    return "left" if x < 0 else "right"
```
```python solution
def which_orbit(x, v):
    energy = 0.5 * v * v - 0.5 * x * x + 0.25 * x ** 4
    if energy >= 0:
        return "both"
    return "left" if x < 0 else "right"
```
```python test
assert which_orbit(1.2, 0) == "right" and which_orbit(-0.8, 0.2) == "left", "Low energy: trapped in the well it starts in."
assert which_orbit(-1.5, 0) == "both", "Starting far out on the left with zero speed still has enough energy to cross."
assert which_orbit(1.0, 0.8) == "both", "Speed matters too: E = 0.32 - 0.25 > 0."
assert which_orbit(0.0, 0.0) == "both", "The hilltop is on the separatrix."
"SUCCESS: You read an orbit from its energy."
```
Hint: Compute E = ½v² − ½x² + ¼x⁴. Negative energy means the ball cannot climb over the hump at x = 0.
:::

## 2. Nullclines and a genetic switch

Not every system has an energy to draw. A general tool for any two-variable system x′ = f(x, y), y′ = g(x, y) is the **nullclines**: the curve f = 0, where the motion is purely vertical, and the curve g = 0, where it is purely horizontal. Equilibria are where they cross. Between the nullclines, the signs of f and g fix the direction of the arrows, so the nullclines divide the plane into regions with a known general direction of motion.

A beautiful example is the **genetic toggle switch** built in bacteria in 2000: two genes, each producing a protein that represses the other. With x and y the two protein levels, x′ = a/(1 + yⁿ) − x and y′ = a/(1 + xⁿ) − y: each is produced at a rate that falls as the other rises, and decays in proportion to itself. For strong enough repression the nullclines cross three times: one equilibrium with x high and y low, one with y high and x low, and a balanced one in between that turns out to be unstable. The cell has two stable states, a one-bit memory, which is how cells commit to one fate or another.

::: math
\[ x' = \frac{a}{1 + y^n} - x, \quad y' = \frac{a}{1 + x^n} - y; \qquad \text{nullclines } x = \frac{a}{1 + y^n},\ y = \frac{a}{1 + x^n}; \qquad \text{equilibria: } x = \frac{a}{1 + \big(\frac{a}{1 + x^n}\big)^n} \]
In code: for a = 4 and n = 2, find all three equilibria by locating the sign changes of the equilibrium equation and refining with `brentq`, plot the nullclines, then simulate from several starting levels and see which equilibrium each reaches.
:::

Predict before running: starting with x = 1.5 and y = 1.4, nearly balanced, where does the switch end up?

```python type
a, n = 4.0, 2
toggle = lambda t, s: [a / (1 + s[1] ** n) - s[0], a / (1 + s[0] ** n) - s[1]]
h = lambda x: x - a / (1 + (a / (1 + x ** n)) ** n)
grid = np.linspace(0.01, 5, 2000)
vals = h(grid)
eq = [brentq(h, grid[i], grid[i + 1]) for i in range(len(grid) - 1) if vals[i] * vals[i + 1] < 0]
for xe in eq:
    print(f"equilibrium x = {xe:.4f}, y = {a / (1 + xe ** n):.4f}")
for x0, y0 in ((3.0, 0.5), (0.2, 0.1), (1.5, 1.4), (1.4, 1.5), (2.0, 2.0)):
    end = solve_ivp(toggle, (0, 40), [x0, y0], rtol=1e-10, atol=1e-12).y[:, -1]
    print(f"start ({x0}, {y0}) -> ({end[0]:.4f}, {end[1]:.4f})")
ys = np.linspace(0, 4.5, 300)
plt.plot(a / (1 + ys ** n), ys, label="x' = 0"); plt.plot(ys, a / (1 + ys ** n), label="y' = 0")
plt.plot(eq, [a / (1 + xe ** n) for xe in eq], "ko"); plt.xlabel("x"); plt.ylabel("y"); plt.legend(); plt.show()
```

```output
equilibrium x = 0.2679, y = 3.7321
equilibrium x = 1.3788, y = 1.3788
equilibrium x = 3.7321, y = 0.2679
start (3.0, 0.5) -> (3.7321, 0.2679)
start (0.2, 0.1) -> (3.7321, 0.2679)
start (1.5, 1.4) -> (3.7320, 0.2679)
start (1.4, 1.5) -> (0.2679, 3.7320)
start (2.0, 2.0) -> (1.3788, 1.3788)
```

The nullclines cross three times: at (3.73, 0.27) with x high, at (0.27, 3.73) with y high, and at the balanced point (1.38, 1.38). Every simulation ends at one of the two lopsided equilibria, never at the balanced one: starts with more x go to x high, starts with more y go to y high, and even (1.5, 1.4), only slightly unbalanced, is pushed all the way to x high. The start (2, 2), exactly balanced, lies on the line x = y, which by symmetry the flow never leaves, so it slides to the balanced equilibrium; but any tiny imbalance would send it to one side. That fragile balance is what "unstable" means, and the next lesson shows how to prove it.

## 3. How a flow squeezes area

Follow a small blob of starting states as they flow. Its area changes at a rate given by the **divergence** of the vector field, ∂f/∂x + ∂g/∂y: positive divergence spreads states apart, negative divergence squeezes them together. For frictionless mechanics the divergence is zero, which is Liouville's theorem from [energy drift and symplectic integrators](#/notebook-lab?lesson=math-energy-and-integrators). Friction makes it negative: for x″ + cx′ + x = 0 the divergence is −c everywhere, so every blob's area shrinks like e^{−ct}.

A negative divergence everywhere has a strong consequence: areas shrink to zero, so the long-run motion must collapse onto something with no area, such as points or curves. This is why damped systems settle onto equilibria or limit cycles. For the toggle switch, ∂f/∂x = −1 and ∂g/∂y = −1, so the divergence is −2 everywhere, despite the nonlinear terms, which involve only the *other* variable.

::: math
\[ \operatorname{div} \mathbf F = \frac{\partial f}{\partial x} + \frac{\partial g}{\partial y}, \qquad \frac{dA}{dt} = \iint_{\text{blob}} \operatorname{div}\mathbf F\,dA \;\Rightarrow\; A(t) = A(0)\,e^{\operatorname{div}\cdot t} \text{ when div is constant} \]
In code: follow a ring of 400 points around (2, 2) through the toggle switch's flow for 0.25, 0.5 and 1 time units, measure the area each encloses with the shoelace formula, and compare with e^{−2t}; then do the same for the damped oscillator with c = 0.3.
:::

Predict before running: after one time unit, what fraction of its area does the toggle blob keep?

```python type
theta = np.linspace(0, 2 * math.pi, 400, endpoint=False)
shoelace = lambda P: 0.5 * abs(np.dot(P[0], np.roll(P[1], -1)) - np.dot(P[1], np.roll(P[0], -1)))
def flow_ring(field, centre, r, T):
    ring = np.array([centre[0] + r * np.cos(theta), centre[1] + r * np.sin(theta)])
    def big(t, z):
        xs, ys = z[:400], z[400:]
        fx, fy = field(t, [xs, ys])
        return np.concatenate([fx, fy])
    end = solve_ivp(big, (0, T), np.concatenate(ring), rtol=1e-10, atol=1e-12).y[:, -1]
    return shoelace(ring), shoelace(np.array([end[:400], end[400:]]))
for T in (0.25, 0.5, 1.0):
    A0, A1 = flow_ring(lambda t, s: [a / (1 + s[1] ** n) - s[0], a / (1 + s[0] ** n) - s[1]], (2.0, 2.0), 0.1, T)
    print(f"toggle, t = {T}: area ratio {A1 / A0:.6f}, e^(-2t) = {math.exp(-2 * T):.6f}")
A0, A1 = flow_ring(lambda t, s: [s[1], -0.3 * s[1] - s[0]], (1.0, 0.0), 0.1, 5.0)
print(f"damped oscillator, t = 5: area ratio {A1 / A0:.6f}, e^(-0.3 t) = {math.exp(-1.5):.6f}")
```

```output
toggle, t = 0.25: area ratio 0.606531, e^(-2t) = 0.606531
toggle, t = 0.5: area ratio 0.367879, e^(-2t) = 0.367879
toggle, t = 1.0: area ratio 0.135335, e^(-2t) = 0.135335
damped oscillator, t = 5: area ratio 0.223130, e^(-0.3 t) = 0.223130
```

The toggle blob keeps 0.6065 of its area after 0.25 time units, 0.3679 after 0.5 and 0.1353 after one, matching e^{−2t} to all six decimals printed. The blob is also stretched and rotated by the nonlinear flow, but its area follows the divergence exactly. The damped oscillator's blob shrinks to 0.2231 of its area in 5 time units, e^{−1.5}, as predicted.

::: challenge Numerical divergence [medium]
Write `divergence(field, x, y, h=1e-5)` that estimates ∂f/∂x + ∂g/∂y at (x, y) for a field returning `(f, g)` from `field(x, y)`, using central differences.
```python starter
def divergence(field, x, y, h=1e-5):
    f, g = field(x, y)
    return f + g
```
```python solution
def divergence(field, x, y, h=1e-5):
    dfdx = (field(x + h, y)[0] - field(x - h, y)[0]) / (2 * h)
    dgdy = (field(x, y + h)[1] - field(x, y - h)[1]) / (2 * h)
    return dfdx + dgdy
```
```python test
_tog = lambda x, y: (4 / (1 + y * y) - x, 4 / (1 + x * x) - y)
assert abs(divergence(_tog, 2.0, 0.7) + 2) < 1e-6, "The toggle switch has divergence -2 everywhere."
assert abs(divergence(lambda x, y: (y, x - x ** 3), 0.3, 1.0)) < 1e-6, "The frictionless double well preserves area."
assert abs(divergence(lambda x, y: (x * y, x * x + y ** 3), 1.0, 2.0) - (2 + 12)) < 1e-4, "d(xy)/dx + d(x^2 + y^3)/dy = y + 3y^2 = 14 at (1, 2)."
"SUCCESS: You measured how a flow spreads or squeezes states."
```
Hint: Only the x-derivative of f and the y-derivative of g count. Use (F(x + h) − F(x − h))/(2h) for each.
:::

## 4. Basins of attraction

Add friction to the double well, x″ = −cx′ + x − x³, and every orbit loses energy and eventually settles into one of the two wells. Which one depends on the starting state, and the set of starts that end in a given well is its **basin of attraction**. Near each well's bottom the answer is obvious, but a start with a lot of energy rolls back and forth over the hump several times before it is trapped, and which side it ends on depends delicately on how much energy it had.

The two basins therefore wind around each other as interleaved spiral bands, narrower the higher the energy. The boundary between them is made of the starts that come to rest exactly on the hilltop, the stable curves of the saddle at (0, 0). For a buckled beam, this map says whether a given knock will snap it into the other shape. The demo computes the basin map on a grid, advancing all the starting points at once with vectorised RK4.

::: math
\[ x' = v, \quad v' = -cv + x - x^3, \qquad \text{basin of } (\pm1, 0) = \{\text{starts with } x(t) \to \pm1\} \]
In code: with c = 0.15, run 200 × 200 starting points in [−2, 2] × [−2, 2] for 60 time units with vectorised RK4, colour each by its final well, report the fraction ending on the right, and print the final well along the line v = 0.
:::

Predict before running: of the starts at rest on the line v = 0 between x = −2 and 2, do all those with x > 0 end on the right?

```python type
c = 0.15
xs = np.linspace(-2, 2, 200)
Xg, Vg = np.meshgrid(xs, np.linspace(-2, 2, 200))
x, v = Xg.copy(), Vg.copy()
rhs = lambda x, v: (v, -c * v + x - x ** 3)
hh = 0.02
for _ in range(3000):
    k1 = rhs(x, v); k2 = rhs(x + hh / 2 * k1[0], v + hh / 2 * k1[1])
    k3 = rhs(x + hh / 2 * k2[0], v + hh / 2 * k2[1]); k4 = rhs(x + hh * k3[0], v + hh * k3[1])
    x = x + hh / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v = v + hh / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
basin = np.sign(x)
print(f"fraction ending in the right well: {np.mean(basin > 0):.3f}; still far from either well: {np.mean(np.abs(np.abs(x) - 1) > 0.05):.4f}")
row = np.argmin(np.abs(Vg[:, 0]))
line = basin[row]
changes = xs[1:][line[1:] != line[:-1]]
print("along v = 0, the final well switches at x =", np.round(changes, 3))
plt.imshow(basin, origin="lower", extent=[-2, 2, -2, 2], cmap="coolwarm"); plt.xlabel("x"); plt.ylabel("v"); plt.show()
```

```output
fraction ending in the right well: 0.500; still far from either well: 0.0000
along v = 0, the final well switches at x = [-1.839 -1.658 -1.477  0.01   1.497  1.678  1.859]
```

Exactly half the starts end in each well, as the symmetry (x, v) → (−x, −v) requires, and all of them have settled within 60 time units. Along the line v = 0, the final well switches several times: near the middle, starts with x > 0 end on the right, but beyond about x = ±1.50, where the energy is enough to cross the hump, the outcome flips, and flips again at about ±1.68 and ±1.86, the bands getting narrower further out. (The switch printed at x = 0.01 is the grid's version of x = 0, where the start sits exactly on the hilltop.) The map shows the two basins as interleaved spiral arms winding out from the wells.

::: challenge Which well? [medium]
Write `final_well(x0, v0, c)` returning `+1` or `-1` according to the well (x = +1 or −1) where the damped double well x″ = −cx′ + x − x³ ends up, starting from (x0, v0). Simulate with `solve_ivp` long enough to settle (for example to t = 200 with rtol = 1e-9).
```python starter
def final_well(x0, v0, c):
    return 1 if x0 > 0 else -1
```
```python solution
def final_well(x0, v0, c):
    sol = solve_ivp(lambda t, s: [s[1], -c * s[1] + s[0] - s[0] ** 3], (0, 200), [x0, v0], rtol=1e-9, atol=1e-11)
    return 1 if sol.y[0][-1] > 0 else -1
```
```python test
assert final_well(0.9, 0.0, 0.15) == 1 and final_well(-0.5, 0.1, 0.15) == -1, "Low-energy starts stay where they are."
assert final_well(1.9, 0.0, 0.15) == int(line[np.argmin(np.abs(xs - 1.9))]), "Agrees with the basin map at x = 1.9."
assert final_well(0.0, 1.5, 0.15) == -final_well(0.0, -1.5, 0.15), "Symmetry: (x, v) and (-x, -v) end in opposite wells."
"SUCCESS: You found which basin a start belongs to."
```
Hint: Run the simulation long enough for friction to remove the energy, then look at the sign of the final x.
:::

## 5. Three dimensions: the Lorenz system

In two dimensions, trajectories cannot cross: if they met, the state at the meeting point would have two different futures, which the uniqueness of solutions forbids. A curve in a plane that cannot cross itself or others is badly hemmed in, and the **Poincaré–Bendixson theorem** makes this precise: a bounded trajectory of a two-dimensional autonomous system must approach an equilibrium or a closed cycle. Chaos, which the driven pendulum showed, is impossible in an autonomous plane; the pendulum managed it because its drive made time a third dimension.

In three dimensions, trajectories can pass over and under each other, and that freedom allows chaos. In 1963 Edward Lorenz, studying a simplified model of convection in the atmosphere, found the system x′ = σ(y − x), y′ = x(ρ − z) − y, z′ = xy − βz. Its divergence is the constant −(σ + 1 + β), so volumes shrink fast, yet the trajectories neither settle nor repeat: they wind forever around a butterfly-shaped set of zero volume, the **Lorenz attractor**, separating rapidly from their neighbours. It was the discovery that launched chaos theory.

::: math
\[ x' = \sigma(y - x), \quad y' = x(\rho - z) - y, \quad z' = xy - \beta z, \qquad \operatorname{div} = -(\sigma + 1 + \beta), \qquad \sigma = 10,\ \rho = 28,\ \beta = \tfrac83 \]
In code: run two Lorenz trajectories starting 10⁻⁹ apart for 40 time units, print their separation over time, check that they stay bounded and never settle at an equilibrium, and compute the volume shrinkage factor per unit time.
:::

Predict before running: the volume of a blob of states shrinks by a factor e^{−13.67} each time unit. Does that mean the trajectories converge to each other?

```python type
sig, rho_l, beta = 10.0, 28.0, 8 / 3
lorenz = lambda t, s: [sig * (s[1] - s[0]), s[0] * (rho_l - s[2]) - s[1], s[0] * s[1] - beta * s[2]]
ts = np.linspace(0, 40, 40001)
A = solve_ivp(lorenz, (0, 40), [1.0, 1.0, 1.0], t_eval=ts, rtol=1e-12, atol=1e-12).y
B = solve_ivp(lorenz, (0, 40), [1.0 + 1e-9, 1.0, 1.0], t_eval=ts, rtol=1e-12, atol=1e-12).y
sep = np.linalg.norm(A - B, axis=0)
print("separation at t = 0, 5, 10, 15, 20, 25, 30:", ", ".join(f"{sep[i]:.1e}" for i in range(0, 30001, 5000)))
print(f"ranges after t = 5: x [{A[0][5000:].min():.1f}, {A[0][5000:].max():.1f}], z [{A[2][5000:].min():.1f}, {A[2][5000:].max():.1f}]")
C = math.sqrt(beta * (rho_l - 1))
dist = np.minimum(np.linalg.norm(A - np.array([[C], [C], [rho_l - 1]]), axis=0), np.linalg.norm(A - np.array([[-C], [-C], [rho_l - 1]]), axis=0))
print(f"equilibria at (+-{C:.3f}, +-{C:.3f}, {rho_l - 1:.0f}); closest approach after t = 20: {dist[20000:].min():.2f}")
print(f"volume shrinks by e^-{sig + 1 + beta:.3f} = {math.exp(-(sig + 1 + beta)):.2e} per unit time")
plt.plot(A[0], A[2], lw=0.3); plt.xlabel("x"); plt.ylabel("z"); plt.show()
```

```output
separation at t = 0, 5, 10, 15, 20, 25, 30: 1.0e-09, 1.2e-09, 1.8e-09, 2.4e-08, 9.3e-07, 2.0e-04, 2.1e-02
ranges after t = 5: x [-17.2, 17.4], z [7.4, 43.5]
equilibria at (+-8.485, +-8.485, 27); closest approach after t = 20: 6.58
volume shrinks by e^-13.667 = 1.16e-06 per unit time
```

The two trajectories, initially a billionth apart, stay close for about 10 time units and then separate roughly exponentially, about tenfold every 2.5 time units: 2.4 × 10⁻⁸ at t = 15, 2 × 10⁻⁴ at t = 25 and 0.02 at t = 30, on course to reach the size of the attractor itself, around 10 to 20, by about t = 37. Both remain bounded, with x between about −17 and 17 and z between about 7 and 44, and after t = 20 the trajectory never comes closer than 6.6 to the two unstable equilibria at (±8.49, ±8.49, 27). Volumes shrink by a factor of about 10⁻⁶ each time unit, yet nearby trajectories separate: the shrinking happens in one direction while stretching happens in another, which is how a chaotic attractor can have zero volume and still separate its neighbours. The plot shows the butterfly.

## Reference: phase space

- Autonomous systems x′ = F(x): a vector field on phase space; solutions follow the arrows and never cross.
- Conserved energy: orbits lie on level curves; the separatrix through a saddle divides different kinds of motion.
- Nullclines f = 0 and g = 0: purely vertical and purely horizontal motion; equilibria where they cross.
- Divergence ∂f/∂x + ∂g/∂y is the rate of area change; negative everywhere means motion collapses onto points or cycles.
- Basins of attraction: the starts that reach each attractor; their boundaries run along the stable curves of saddles.
- In two dimensions bounded motion approaches equilibria or cycles (Poincaré–Bendixson); three dimensions allow chaos (Lorenz).

As a transfer task, take the damped double well with a small periodic push, x″ = −0.15x′ + x − x³ + 0.3 cos(1.2t). Plot the state once per forcing period (a **Poincaré section**) for 2,000 periods and describe what you see. Then compute the basin map of the unforced system for c = 0.05 and c = 0.5 and explain how damping changes the spirals. The next lesson classifies equilibria precisely, using the Jacobian matrix and its eigenvalues: equilibria and stability.
