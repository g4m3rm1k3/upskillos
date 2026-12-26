# Equilibria and stability

An equilibrium is a state where nothing changes: a pendulum hanging straight down, a population at its carrying capacity, a chemical reaction in balance. But an equilibrium is only useful if the system can actually sit there. A pencil balanced on its point is in equilibrium, and so is one lying on its side; the difference is what happens after a tiny nudge. **Stability** is the question of whether small disturbances die out or grow, and it decides whether a bridge, a power grid, an ecosystem or a control system behaves as designed.

[Phase space](#/notebook-lab?lesson=math-phase-space) found the toggle switch's three equilibria and observed, by simulation, that the balanced one is fragile. This lesson proves such things. Near an equilibrium, a nonlinear system behaves like a linear one whose matrix is the **Jacobian**, and the eigenvalues of that matrix, met in [second-order linear equations](#/notebook-lab?lesson=math-second-order-linear), classify the equilibrium. The lesson maps all the possibilities onto the trace–determinant plane, finds the borderline cases where the linear picture lies, and then varies a parameter to watch equilibria be born, split and lose stability: **bifurcations**, including the birth of a self-sustained oscillation.

Prerequisites: [phase space](#/notebook-lab?lesson=math-phase-space), [second-order linear equations](#/notebook-lab?lesson=math-second-order-linear) and [partial derivatives and the gradient](#/notebook-lab?lesson=math-partial-derivatives-and-the-gradient). Run the demos in order: the first one imports the libraries the rest use.

## 1. Linearise: the Jacobian

Near an equilibrium (x*, y*) of x′ = f(x, y), y′ = g(x, y), write the state as the equilibrium plus a small disturbance (u, w). Expanding f and g to first order, using the fact that they vanish at the equilibrium, gives u′ ≈ f_x u + f_y w and w′ ≈ g_x u + g_y w, where the partial derivatives are evaluated at the equilibrium. In matrix form the disturbance obeys d′ = Jd, with J the **Jacobian matrix** of partial derivatives. Small disturbances therefore grow or decay like e^{λt} for the eigenvalues λ of J.

If both eigenvalues have negative real parts, every small disturbance dies out: the equilibrium is **stable**. If either has a positive real part, some disturbance grows: it is **unstable**. One positive and one negative real eigenvalue make a **saddle**, which attracts along one direction and repels along another, like the toggle switch's balanced state. The demo uses SymPy to build the toggle switch's Jacobian and evaluates its eigenvalues at all three equilibria.

::: math
\[ J = \begin{pmatrix} \partial f/\partial x & \partial f/\partial y \\ \partial g/\partial x & \partial g/\partial y \end{pmatrix}_{(x^*, y^*)}, \qquad \mathbf d' \approx J\mathbf d, \qquad \text{stable} \iff \operatorname{Re}\lambda_{1,2} < 0 \]
In code: for the toggle switch with a = 4, n = 2, compute the Jacobian symbolically, evaluate its eigenvalues and eigenvectors at each equilibrium, and check the prediction by nudging the balanced state along each eigenvector.
:::

Predict before running: at the balanced equilibrium (1.379, 1.379), what sign do the two eigenvalues have?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

x, y = sp.symbols("x y")
a_t = 4
F = sp.Matrix([a_t / (1 + y ** 2) - x, a_t / (1 + x ** 2) - y])
J = F.jacobian([x, y])
print("Jacobian:", J)
Jf = sp.lambdify((x, y), J, "numpy")
xs_bal = brentq(lambda s: s * (1 + s * s) - a_t, 0, 3)
for name, (xe, ye) in (("x high", (3.7321, 0.2679)), ("balanced", (xs_bal, xs_bal)), ("y high", (0.2679, 3.7321))):
    lam, vec = np.linalg.eig(np.array(Jf(xe, ye), dtype=float))
    print(f"{name:9s} ({xe:.4f}, {ye:.4f}): eigenvalues {np.round(lam, 4)}")
lam, vec = np.linalg.eig(np.array(Jf(xs_bal, xs_bal), dtype=float))
toggle = lambda t, s: [a_t / (1 + s[1] ** 2) - s[0], a_t / (1 + s[0] ** 2) - s[1]]
for i in range(2):
    start = np.array([xs_bal, xs_bal]) + 1e-3 * vec[:, i]
    end = solve_ivp(toggle, (0, 3), start, rtol=1e-11, atol=1e-12).y[:, -1]
    print(f"nudge along eigenvector {np.round(vec[:, i], 3)} (lambda = {lam[i]:+.3f}): distance after 3 time units {np.linalg.norm(end - [xs_bal, xs_bal]):.2e} (prediction {1e-3 * math.exp(lam[i] * 3):.2e})")
```

```output
Jacobian: Matrix([[-1, -8*y/(y**2 + 1)**2], [-8*x/(x**2 + 1)**2, -1]])
x high    (3.7321, 0.2679): eigenvalues [-0.5 -1.5]
balanced  (1.3788, 1.3788): eigenvalues [ 0.3106 -2.3106]
y high    (0.2679, 3.7321): eigenvalues [-0.5 -1.5]
nudge along eigenvector [ 0.707 -0.707] (lambda = +0.311): distance after 3 time units 2.54e-03 (prediction 2.54e-03)
nudge along eigenvector [0.707 0.707] (lambda = -2.311): distance after 3 time units 9.76e-07 (prediction 9.76e-07)
```

The Jacobian has −1 on the diagonal (each protein decays) and the repression terms off it. At both lopsided equilibria the eigenvalues are negative, so they are stable. At the balanced equilibrium they are about +0.31 and −2.31: a saddle. A nudge along the eigenvector (1, 1), which keeps the two proteins equal, dies away like e^{−2.31t}, while a nudge along (1, −1), which unbalances them, grows like e^{0.31t}, just as the linear prediction says. That growing direction is why any imbalance, however small, makes the switch commit.

::: challenge A numerical Jacobian [medium]
Write `jacobian(F, x, y, h=1e-6)` returning the 2 × 2 Jacobian matrix, as a NumPy array, of a field `F(x, y)` that returns `(f, g)`, using central differences.
```python starter
def jacobian(F, x, y, h=1e-6):
    f, g = F(x, y)
    return np.array([[f, 0.0], [0.0, g]])
```
```python solution
def jacobian(F, x, y, h=1e-6):
    fx = (np.array(F(x + h, y)) - np.array(F(x - h, y))) / (2 * h)
    fy = (np.array(F(x, y + h)) - np.array(F(x, y - h))) / (2 * h)
    return np.column_stack([fx, fy])
```
```python test
_F = lambda x, y: (4 / (1 + y * y) - x, 4 / (1 + x * x) - y)
assert np.allclose(jacobian(_F, 1.5, 0.5), np.array(Jf(1.5, 0.5), dtype=float), atol=1e-6), "Matches SymPy's Jacobian for the toggle switch."
assert np.allclose(jacobian(lambda x, y: (x * y, x - y ** 3), 2.0, 1.0), [[1, 2], [1, -3]], atol=1e-6), "Rows are f and g, columns are d/dx and d/dy."
"SUCCESS: You computed a Jacobian numerically."
```
Hint: The first column is the change of (f, g) with x, (F(x + h, y) − F(x − h, y))/(2h); the second column the same with y.
:::

## 2. The trace–determinant map

For a 2 × 2 matrix, the eigenvalues are fixed by two numbers: the **trace** τ (the sum of the diagonal, which equals λ₁ + λ₂) and the **determinant** Δ (which equals λ₁λ₂). The characteristic equation is λ² − τλ + Δ = 0, so the discriminant τ² − 4Δ decides whether the eigenvalues are real or complex. That turns the classification into a map of the (τ, Δ) plane.

If Δ < 0 the eigenvalues are real with opposite signs: a saddle. If Δ > 0 they have the same sign, and τ says which: negative τ is stable, positive unstable. Above the parabola τ² = 4Δ they are complex, so the trajectories spiral (a **stable** or **unstable spiral**, also called a focus); below it they are real, and trajectories approach or leave without circling (a **node**). On the line τ = 0 with Δ > 0 the eigenvalues are purely imaginary, a **centre**, with closed orbits in the linear system. Engineers read stability margins straight off this map.

::: math
\[ \tau = \operatorname{tr}J = \lambda_1 + \lambda_2, \qquad \Delta = \det J = \lambda_1\lambda_2, \qquad \lambda = \frac{\tau \pm \sqrt{\tau^2 - 4\Delta}}{2} \]
In code: classify six example Jacobians by trace and determinant, check against their eigenvalues, and plot them on the trace–determinant plane with the parabola τ² = 4Δ.
:::

Predict before running: the damped oscillator x″ + 0.5x′ + 4x = 0 has Jacobian [[0, 1], [−4, −0.5]]. Which type is it?

```python type
def classify(Jm):
    tr, det = np.trace(Jm), np.linalg.det(Jm)
    disc = tr * tr - 4 * det
    if det < 0:
        return "saddle"
    if abs(tr) < 1e-12:
        return "centre"
    kind = "spiral" if disc < 0 else "node"
    return ("stable " if tr < 0 else "unstable ") + kind
examples = {"toggle, balanced": np.array(Jf(xs_bal, xs_bal), dtype=float), "toggle, x high": np.array(Jf(3.7321, 0.2679), dtype=float),
            "damped oscillator": np.array([[0, 1], [-4, -0.5]]), "frictionless oscillator": np.array([[0, 1], [-4, 0]]),
            "pendulum at the top": np.array([[0, 1], [1, 0]]), "negative damping": np.array([[0, 1], [-1, 0.3]])}
for name, Jm in examples.items():
    print(f"{name:24s}: trace {np.trace(Jm):+.3f}, det {np.linalg.det(Jm):+.3f} -> {classify(Jm):16s} eigenvalues {np.round(np.linalg.eigvals(Jm), 3)}")
    plt.plot(np.trace(Jm), np.linalg.det(Jm), "o", label=name)
tt = np.linspace(-3, 3, 200)
plt.plot(tt, tt ** 2 / 4, "k--"); plt.axhline(0, color="k", lw=0.5); plt.axvline(0, color="k", lw=0.5)
plt.xlabel("trace"); plt.ylabel("determinant"); plt.legend(fontsize=7); plt.show()
```

```output
toggle, balanced        : trace -2.000, det -0.718 -> saddle           eigenvalues [ 0.311 -2.311]
toggle, x high          : trace -2.000, det +0.750 -> stable node      eigenvalues [-0.5 -1.5]
damped oscillator       : trace -0.500, det +4.000 -> stable spiral    eigenvalues [-0.25+1.984j -0.25-1.984j]
frictionless oscillator : trace +0.000, det +4.000 -> centre           eigenvalues [0.+2.j 0.-2.j]
pendulum at the top     : trace +0.000, det -1.000 -> saddle           eigenvalues [ 1. -1.]
negative damping        : trace +0.300, det +1.000 -> unstable spiral  eigenvalues [0.15+0.989j 0.15-0.989j]
```

The toggle's balanced state has negative determinant, a saddle; its x-high state has negative trace and positive determinant below the parabola, a stable node. The damped oscillator has trace −0.5 and determinant 4, above the parabola: a stable spiral, oscillating as it decays, with eigenvalues −0.25 ± 1.98i. The frictionless oscillator sits on the τ = 0 axis, a centre; the inverted pendulum is a saddle; and negative damping gives an unstable spiral. Every type has its own region of the plane.

::: challenge Classify an equilibrium [medium]
Write `classify_tdet(tr, det)` returning one of `"saddle"`, `"stable node"`, `"unstable node"`, `"stable spiral"`, `"unstable spiral"` or `"centre"` from the trace and determinant of a 2 × 2 Jacobian. Treat det < 0 as a saddle, tr = 0 with det > 0 as a centre, and τ² < 4Δ as a spiral.
```python starter
def classify_tdet(tr, det):
    return "stable node" if tr < 0 else "unstable node"
```
```python solution
def classify_tdet(tr, det):
    if det < 0:
        return "saddle"
    if tr == 0:
        return "centre"
    kind = "spiral" if tr * tr < 4 * det else "node"
    return ("stable " if tr < 0 else "unstable ") + kind
```
```python test
assert classify_tdet(-0.5, 4) == "stable spiral" and classify_tdet(0.3, 1) == "unstable spiral", "Complex eigenvalues spiral."
assert classify_tdet(-3, 1) == "stable node" and classify_tdet(3, 2) == "unstable node", "Real eigenvalues of one sign: nodes."
assert classify_tdet(-1, -2) == "saddle" and classify_tdet(5, -0.1) == "saddle", "A negative determinant is a saddle whatever the trace."
assert classify_tdet(0, 4) == "centre", "Purely imaginary eigenvalues."
"SUCCESS: You classified equilibria from two numbers."
```
Hint: Check the determinant first, then the special case of zero trace, then compare τ² with 4Δ to tell spirals from nodes, and use the sign of τ for stable or unstable.
:::

## 3. When linearisation lies

The Jacobian decides stability whenever no eigenvalue has zero real part; such equilibria are called **hyperbolic**, and near them the nonlinear system really does look like its linearisation (the Hartman–Grobman theorem). On the borderline the linear terms balance exactly, and the neglected nonlinear terms take over. The most important case is a centre: the linearisation predicts closed orbits, but the slightest nonlinear friction or anti-friction turns them into slow spirals.

Take x′ = −y + αx(x² + y²), y′ = x + αy(x² + y²). Its Jacobian at the origin is [[0, −1], [1, 0]], a centre, whatever α. But in polar coordinates the system is simply r′ = αr³ and θ′ = 1. For α < 0 trajectories spiral slowly inwards, like 1/√t rather than exponentially; for α > 0 they spiral outwards and blow up in finite time. Linearisation cannot tell these apart, which is why borderline cases need either more terms or a conserved quantity.

::: math
\[ x' = -y + \alpha x r^2,\ y' = x + \alpha y r^2 \;\Rightarrow\; r' = \alpha r^3,\ \theta' = 1, \qquad r(t) = \frac{r_0}{\sqrt{1 - 2\alpha r_0^2 t}} \]
In code: confirm that the Jacobian at the origin is the same for α = −0.1, 0 and 0.1, then simulate each from r = 0.5 and compare the radius at several times with the formula.
:::

Predict before running: with α = −0.1, starting at r = 0.5, what is the radius after 100 time units?

```python type
for alpha in (-0.1, 0.0, 0.1):
    G = sp.Matrix([-y + alpha * x * (x ** 2 + y ** 2), x + alpha * y * (x ** 2 + y ** 2)])
    J0 = G.jacobian([x, y]).subs({x: 0, y: 0})
    rhs = lambda t, s, al=alpha: [-s[1] + al * s[0] * (s[0] ** 2 + s[1] ** 2), s[0] + al * s[1] * (s[0] ** 2 + s[1] ** 2)]
    sol = solve_ivp(rhs, (0, 100), [0.5, 0.0], t_eval=[10, 50, 100], rtol=1e-11, atol=1e-12)
    radii = np.hypot(*sol.y)
    pred = [0.5 / math.sqrt(1 - 2 * alpha * 0.25 * tt) if 1 - 2 * alpha * 0.25 * tt > 0 else float("inf") for tt in sol.t]
    print(f"alpha = {alpha:+.1f}: Jacobian {J0.tolist()}; radius at t = {[int(round(tt)) for tt in sol.t]}: {np.round(radii, 4)} (formula {np.round(pred, 4)})")
print(f"alpha = +0.1 from r = 0.5 blows up at t = 1/(2 alpha r0^2) = {1 / (2 * 0.1 * 0.25):.0f}")
```

```output
alpha = -0.1: Jacobian [[0, -1], [1, 0]]; radius at t = [10, 50, 100]: [0.4082 0.2673 0.2041] (formula [0.4082 0.2673 0.2041])
alpha = +0.0: Jacobian [[0, -1], [1, 0]]; radius at t = [10, 50, 100]: [0.5 0.5 0.5] (formula [0.5 0.5 0.5])
alpha = +0.1: Jacobian [[0, -1], [1, 0]]; radius at t = [10]: [0.7071] (formula [0.7071])
alpha = +0.1 from r = 0.5 blows up at t = 1/(2 alpha r0^2) = 20
```

All three systems have exactly the same Jacobian, [[0, −1], [1, 0]], yet they behave differently. With α = 0 the radius stays at 0.5. With α = −0.1 it shrinks slowly, to 0.4082 at t = 10, 0.2673 at t = 50 and 0.2041 at t = 100: falling like 1/√t, much slower than any exponential decay. With α = +0.1 it grows, to 0.7071 at t = 10, and the solution blows up at t = 20, so the integrator stops there and reports only the first radius. Only the nonlinear term decides.

## 4. Bifurcations: when equilibria are born

Turn a dial on a system and its equilibria usually move smoothly. At special values, though, the picture changes qualitatively: equilibria appear, disappear or swap stability. These are **bifurcations**, and they explain sudden changes in real systems, such as a beam buckling when the load passes a threshold or a lake flipping from clear to murky as nutrients rise.

The toggle switch shows one clearly. For weak repression (small a), there is a single balanced equilibrium, and it is stable: the cell has no memory. As a rises past a critical value, the balanced state becomes a saddle and two new stable states split off from it, one on each side. This is a **pitchfork bifurcation**, named after the shape of the equilibrium curves. For n = 2 the critical value can be found exactly: at the balanced point x(1 + x²) = a, and the larger eigenvalue −1 + 2x²/(1 + x²) crosses zero when x = 1, that is at a = 2.

::: math
\[ \text{balanced state } x^*(1 + x^{*2}) = a, \qquad \lambda_{\max} = -1 + \frac{2x^{*2}}{1 + x^{*2}} = 0 \iff x^* = 1 \iff a = 2 \]
In code: for a from 1 to 4, count the equilibria, find the larger eigenvalue at the balanced state, and plot the x-values of all equilibria against a.
:::

Predict before running: at a = 2.5, how many equilibria does the switch have?

```python type
def equilibria(a_val):
    hfun = lambda s: s - a_val / (1 + (a_val / (1 + s * s)) ** 2)
    grid = np.linspace(1e-3, a_val + 1, 4000)
    v = hfun(grid)
    return [brentq(hfun, grid[i], grid[i + 1]) for i in range(len(grid) - 1) if v[i] * v[i + 1] < 0]
pts = []
for a_val in (1.0, 1.5, 1.9, 2.0, 2.1, 2.5, 3.0, 4.0):
    eqs = equilibria(a_val)
    xb = brentq(lambda s: s * (1 + s * s) - a_val, 0, a_val)
    lam_max = -1 + 2 * xb ** 2 / (1 + xb ** 2)
    print(f"a = {a_val:3.1f}: {len(eqs)} equilibria at x = {np.round(eqs, 3)}; balanced state's larger eigenvalue {lam_max:+.4f}")
for a_val in np.linspace(1, 4, 301):
    for e in equilibria(a_val):
        pts.append((a_val, e))
pts = np.array(pts)
plt.plot(pts[:, 0], pts[:, 1], "k.", ms=2); plt.xlabel("a"); plt.ylabel("x at equilibrium"); plt.show()
```

```output
a = 1.0: 1 equilibria at x = [0.682]; balanced state's larger eigenvalue -0.3647
a = 1.5: 1 equilibria at x = [0.861]; balanced state's larger eigenvalue -0.1483
a = 1.9: 1 equilibria at x = [0.975]; balanced state's larger eigenvalue -0.0258
a = 2.0: 1 equilibria at x = [1.]; balanced state's larger eigenvalue +0.0000
a = 2.1: 3 equilibria at x = [0.73  1.025 1.37 ]; balanced state's larger eigenvalue +0.0242
a = 2.5: 3 equilibria at x = [0.5   1.115 2.   ]; balanced state's larger eigenvalue +0.1082
a = 3.0: 3 equilibria at x = [0.382 1.213 2.618]; balanced state's larger eigenvalue +0.1911
a = 4.0: 3 equilibria at x = [0.268 1.379 3.732]; balanced state's larger eigenvalue +0.3106
```

Up to a = 1.9 there is a single equilibrium, the balanced one, and its larger eigenvalue is negative, so it is stable. At a = 2 that eigenvalue is exactly 0 (the root finder sees only one equilibrium, where the three are about to separate). From a = 2.1 there are three equilibria: the balanced one, now with a positive eigenvalue, and two lopsided stable ones that move further apart as a grows. The plot shows the pitchfork: one branch splitting into three at a = 2.

## 5. The birth of an oscillation

A second kind of bifurcation creates motion instead of new equilibria. As a parameter changes, a stable spiral's complex eigenvalues may drift towards the imaginary axis and cross it. Before the crossing, disturbances spiral inwards; after it, they spiral outwards, but nonlinear terms stop the growth, and the system settles onto a **limit cycle** whose size grows from zero as the parameter passes the critical value. This is a **Hopf bifurcation**, the way many systems start to oscillate on their own: a chemical clock, the flutter of an aircraft wing, the onset of a heart rhythm.

The **Brusselator**, a model of an oscillating chemical reaction, shows it: x′ = a − (b + 1)x + x²y, y′ = bx − x²y. Its only equilibrium is (a, b/a), and its Jacobian there has trace b − 1 − a² and determinant a². So the eigenvalues are complex and cross the imaginary axis when b = 1 + a². Near the crossing, the oscillation's amplitude grows like the square root of the distance past it, a signature of the Hopf bifurcation.

::: math
\[ J_{(a,\,b/a)} = \begin{pmatrix} b - 1 & a^2 \\ -b & -a^2 \end{pmatrix}, \qquad \tau = b - 1 - a^2,\ \Delta = a^2, \qquad \text{Hopf at } b = 1 + a^2,\quad \text{amplitude} \propto \sqrt{b - b_c} \]
In code: for a = 1 (so the Hopf point is b = 2), compute the eigenvalues at the equilibrium for several b, simulate long enough to reach the final state, measure the oscillation's amplitude in x, and test the square-root law.
:::

Predict before running: if the amplitude is 0.3 at b = 2.05, roughly what will it be at b = 2.2?

```python type
a_b = 1.0
for b in (1.8, 1.95, 2.05, 2.2, 2.5):
    Jb = np.array([[b - 1, a_b ** 2], [-b, -a_b ** 2]])
    lam = np.linalg.eigvals(Jb)
    rhs = lambda t, s, b=b: [a_b - (b + 1) * s[0] + s[0] ** 2 * s[1], b * s[0] - s[0] ** 2 * s[1]]
    sol = solve_ivp(rhs, (0, 800), [a_b + 0.1, b / a_b], t_eval=np.linspace(700, 800, 20001), rtol=1e-10, atol=1e-12)
    amp = (sol.y[0].max() - sol.y[0].min()) / 2
    note = f", amplitude / sqrt(b - 2) = {amp / math.sqrt(b - 2):.3f}" if b > 2 else ""
    print(f"b = {b:4.2f}: eigenvalues {np.round(lam, 4)}; final oscillation amplitude in x {amp:.4f}{note}")
```

```output
b = 1.80: eigenvalues [-0.1+0.995j -0.1-0.995j]; final oscillation amplitude in x 0.0000
b = 1.95: eigenvalues [-0.025+0.9997j -0.025-0.9997j]; final oscillation amplitude in x 0.0000
b = 2.05: eigenvalues [0.025+0.9997j 0.025-0.9997j]; final oscillation amplitude in x 0.2640, amplitude / sqrt(b - 2) = 1.181
b = 2.20: eigenvalues [0.1+0.995j 0.1-0.995j]; final oscillation amplitude in x 0.5642, amplitude / sqrt(b - 2) = 1.262
b = 2.50: eigenvalues [0.25+0.9682j 0.25-0.9682j]; final oscillation amplitude in x 1.0092, amplitude / sqrt(b - 2) = 1.427
```

Below the Hopf point, at b = 1.8 and 1.95, the eigenvalues have negative real parts, and the disturbance has died out completely by t = 700: amplitude zero to rounding. Above it the real parts are positive and the system settles onto a limit cycle: amplitude about 0.26 at b = 2.05 and about 0.56 at b = 2.2, so quadrupling the distance past the critical value roughly doubles the amplitude, the square-root law. The ratio amplitude/√(b − 2) is 1.18 just past the bifurcation and drifts upwards, to 1.26 and 1.43, as b moves further away and the square-root approximation weakens.

::: challenge Locating a Hopf bifurcation [medium]
Write `hopf_b(a)` that finds, numerically, the value of b where the largest real part of the eigenvalues of the Brusselator's Jacobian at its equilibrium, [[b − 1, a²], [−b, −a²]], crosses zero. Use `brentq` on a function of b, searching between b = 0 and b = 2(1 + a²).
```python starter
def hopf_b(a):
    return 2.0
```
```python solution
def hopf_b(a):
    def growth(b):
        return np.max(np.linalg.eigvals(np.array([[b - 1, a * a], [-b, -a * a]])).real)
    return brentq(growth, 0.0, 2 * (1 + a * a))
```
```python test
assert abs(hopf_b(1.0) - 2.0) < 1e-9, "For a = 1 the oscillation starts at b = 2."
assert abs(hopf_b(2.0) - 5.0) < 1e-9 and abs(hopf_b(0.5) - 1.25) < 1e-9, "In general b = 1 + a^2."
"SUCCESS: You located a Hopf bifurcation from eigenvalues."
```
Hint: Define growth(b) as the largest real part of the eigenvalues; it is negative for small b and positive for large b, so `brentq` finds the crossing.
:::

## Reference: equilibria and stability

- Near an equilibrium, d′ ≈ Jd with J the Jacobian; stable if all eigenvalues have negative real part.
- Trace–determinant: Δ < 0 saddle; Δ > 0 and τ < 0 stable, τ > 0 unstable; τ² < 4Δ spiral, otherwise node; τ = 0 centre.
- Hyperbolic equilibria (no eigenvalue with zero real part) behave like their linearisation; centres are decided by nonlinear terms.
- Pitchfork bifurcation: one equilibrium splits into three (toggle switch at a = 2 for n = 2).
- Hopf bifurcation: complex eigenvalues cross the imaginary axis and a limit cycle grows with amplitude ∝ √(distance past the threshold); Brusselator at b = 1 + a².

As a transfer task, the Lotka–Volterra model with prey crowding, x′ = x(1 − x/K) − xy, y′ = −0.5y + xy, has an equilibrium where both species coexist. Find it, compute its Jacobian and classify it for K = 0.6, 1 and 5. For which K is coexistence possible, and when does the approach spiral rather than go straight in? The next lesson studies these predator–prey systems in detail.
