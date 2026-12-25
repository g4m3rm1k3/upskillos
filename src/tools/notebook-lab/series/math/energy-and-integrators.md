# Energy drift and symplectic integrators

[Runge–Kutta methods](#/notebook-lab?lesson=math-runge-kutta) are accurate over a short run. Run them for a long time on a system that should conserve energy, such as a planet orbiting the Sun, a molecule vibrating or a frictionless pendulum, and something goes wrong: the energy slowly drifts. With RK4 it leaks away, so a simulated planet spirals into its sun; with Euler's method it grows, so the planet escapes. Making the step smaller only slows the drift. For simulations of the solar system over millions of years, or of proteins over billions of steps, that is fatal.

[Newton's second law](#/notebook-lab?lesson=math-newtons-second-law) showed a cure without explaining it: update the velocity first, then use the new velocity to update the position, and the energy stops drifting. This lesson explains why. It measures the drift of several methods over thousands of periods, traces the cause to a geometric property, the **area in phase space**, that exact solutions preserve and most methods do not, builds the **velocity Verlet** method used in nearly every molecular dynamics and game physics engine, finds the slightly different energy that a symplectic method conserves exactly, and compares methods on a long orbital simulation.

Prerequisites: [Runge–Kutta and solve_ivp](#/notebook-lab?lesson=math-runge-kutta), [Newton's second law](#/notebook-lab?lesson=math-newtons-second-law) and [determinants](#/notebook-lab?lesson=math-determinants). Run the demos in order: the first one defines the methods the rest use.

## 1. Measuring the drift

The oscillator x″ = −x has energy E = ½(x² + v²), constant for the true solution, which moves round a circle in the (x, v) plane, the **phase plane**. Each numerical method traces its own path. Explicit Euler steps along the tangent of the circle and always lands slightly outside it, so its energy grows by a factor 1 + h² every step. RK4 lands very slightly inside, losing a tiny fraction each step. Neither error is random, so both accumulate steadily.

**Symplectic Euler** updates v with the old x, then x with the new v. It is no more accurate per step than ordinary Euler, both are first order, yet its energy never drifts: it wobbles within a narrow band forever. The demo runs each method with the same step for 10, 100 and 1000 periods and reports the energy relative to the start.

::: math
\[ E = \tfrac12(x^2 + v^2); \qquad \text{Euler: } E_{n+1} = (1 + h^2)E_n; \qquad \text{symplectic Euler: } v_{n+1} = v_n - h x_n,\ x_{n+1} = x_n + h v_{n+1} \]
In code: with h = 0.1, run explicit Euler, symplectic Euler and RK4 on the oscillator for 10, 100 and 1000 periods, and print E/E₀; also run `solve_ivp` with its default tolerances.
:::

Predict before running: after 1000 periods with h = 0.1, does RK4's energy end above or below the start, and by roughly how much?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

def run(method, h, n, x=1.0, v=0.0, accel=lambda x: -x):
    for _ in range(n):
        if method == "euler":
            x, v = x + h * v, v + h * accel(x)
        elif method == "symplectic":
            v = v + h * accel(x)
            x = x + h * v
        elif method == "verlet":
            v_half = v + h / 2 * accel(x)
            x = x + h * v_half
            v = v_half + h / 2 * accel(x)
        elif method == "rk4":
            k1x, k1v = v, accel(x)
            k2x, k2v = v + h / 2 * k1v, accel(x + h / 2 * k1x)
            k3x, k3v = v + h / 2 * k2v, accel(x + h / 2 * k2x)
            k4x, k4v = v + h * k3v, accel(x + h * k3x)
            x, v = x + h / 6 * (k1x + 2 * k2x + 2 * k3x + k4x), v + h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
    return x, v

h = 0.1
per_period = round(2 * math.pi / h)
E = lambda x, v: 0.5 * (x * x + v * v)
for periods in (10, 100, 1000):
    row = [f"{m}: {E(*run(m, h, periods * per_period)) / 0.5:.6g}" for m in ("euler", "symplectic", "rk4")]
    print(f"{periods:4d} periods: " + "; ".join(row))
sol = solve_ivp(lambda t, s: [s[1], -s[0]], (0, 2000 * math.pi), [1.0, 0.0])
print(f"solve_ivp defaults, 1000 periods: E/E0 = {E(sol.y[0][-1], sol.y[1][-1]) / 0.5:.4f}")
```

```output
  10 periods: euler: 527.795; symplectic: 0.981207; rk4: 0.999991
 100 periods: euler: 1.67747e+27; symplectic: 1.03836; rk4: 0.999913
1000 periods: euler: 1.7642e+272; symplectic: 0.955161; rk4: 0.999126
solve_ivp defaults, 1000 periods: E/E0 = 0.8775
```

Explicit Euler's energy grows by a factor of about 528 in 10 periods, 10²⁷ in 100 and 10²⁷² in 1000: the simulated mass spirals out to absurd distances. RK4, far more accurate, still loses energy steadily: about 0.009% after 100 periods and 0.087% after 1000, ten times as much in ten times as long. Symplectic Euler, of lower order, ends each test within about 5% of the start, sometimes above and sometimes below, and that band never widens. `solve_ivp` with default tolerances has lost about 12% of the energy after 1000 periods.

## 2. Why: area in phase space

For a linear system each method is a matrix that maps (xₙ, vₙ) to (xₙ₊₁, vₙ₊₁). A matrix multiplies areas by its **determinant**. Explicit Euler's matrix [[1, h], [−h, 1]] has determinant 1 + h², so any patch of starting points grows each step; RK4's determinant is slightly less than 1, so patches shrink. Symplectic Euler's matrix is [[1 − h², h], [−h, 1]], with determinant exactly 1: it preserves area.

The exact flow of any frictionless mechanical system preserves phase-space area, a fact called **Liouville's theorem**, and methods that share this property are called **symplectic**. A symplectic method cannot spiral steadily outwards or inwards, because a spiral would squeeze or stretch a patch of nearby starting points. That geometric constraint, not small per-step error, is what stops the drift.

::: math
\[ \begin{pmatrix} x_{n+1} \\ v_{n+1} \end{pmatrix} = A \begin{pmatrix} x_n \\ v_n \end{pmatrix}, \quad A_{\text{Euler}} = \begin{pmatrix} 1 & h \\ -h & 1 \end{pmatrix},\ \det = 1 + h^2; \qquad A_{\text{sympl}} = \begin{pmatrix} 1 - h^2 & h \\ -h & 1 \end{pmatrix},\ \det = 1 \]
In code: build each method's matrix by applying one step to (1, 0) and (0, 1), print the determinants, and follow a ring of 400 starting points through 200 steps to measure the area it encloses.
:::

Predict before running: after 200 steps of h = 0.1, by what factor has explicit Euler multiplied the ring's area?

```python type
def step_matrix(method, h):
    cols = [run(method, h, 1, x=1.0, v=0.0), run(method, h, 1, x=0.0, v=1.0)]
    return np.array(cols).T
for m in ("euler", "symplectic", "verlet", "rk4"):
    A = step_matrix(m, h)
    print(f"{m:10s} det = {np.linalg.det(A):.12f}")
theta = np.linspace(0, 2 * math.pi, 400, endpoint=False)
ring = np.array([1.0 + 0.2 * np.cos(theta), 0.2 * np.sin(theta)])
shoelace = lambda P: 0.5 * abs(np.dot(P[0], np.roll(P[1], -1)) - np.dot(P[1], np.roll(P[0], -1)))
for m in ("euler", "symplectic", "rk4"):
    P = np.linalg.matrix_power(step_matrix(m, h), 200) @ ring
    print(f"{m:10s}: ring area {shoelace(ring):.6f} -> {shoelace(P):.6f} after 200 steps (det^200 = {np.linalg.det(step_matrix(m, h)) ** 200:.6f})")
    plt.plot(*P, ".", ms=1, label=m)
plt.plot(*ring, "k.", ms=1); plt.axis("equal"); plt.legend(); plt.show()
```

```output
euler      det = 1.010000000000
symplectic det = 1.000000000000
verlet     det = 1.000000000000
rk4        det = 0.999999986128
euler     : ring area 0.125659 -> 0.919320 after 200 steps (det^200 = 7.316018)
symplectic: ring area 0.125659 -> 0.125659 after 200 steps (det^200 = 1.000000)
rk4       : ring area 0.125659 -> 0.125658 after 200 steps (det^200 = 0.999997)
```

Explicit Euler's determinant is 1.01, symplectic Euler's and Verlet's are 1 to all twelve digits, and RK4's is 0.999999986, just below 1. Following the ring confirms it: after 200 steps Euler's ring has grown from area 0.1253 to about 0.92, a factor of 1.01²⁰⁰ ≈ 7.3, while the symplectic ring keeps exactly its original area, though its shape is distorted, and RK4's has shrunk by a factor of 0.999997, too little to see but never reversed. The plot shows Euler's ring flung outwards and enlarged.

::: challenge The step matrix [easy]
Write `euler_matrices(h)` returning `(A_euler, A_symplectic)`, the 2 × 2 NumPy matrices that map (x, v) to the next (x, v) for explicit Euler and symplectic Euler (velocity first) applied to x″ = −x.
```python starter
def euler_matrices(h):
    A = np.array([[1, h], [-h, 1]])
    return A, A
```
```python solution
def euler_matrices(h):
    A_e = np.array([[1.0, h], [-h, 1.0]])
    A_s = np.array([[1.0 - h * h, h], [-h, 1.0]])
    return A_e, A_s
```
```python test
_Ae, _As = euler_matrices(0.1)
assert abs(np.linalg.det(_Ae) - 1.01) < 1e-12, "Explicit Euler stretches areas by 1 + h^2."
assert abs(np.linalg.det(_As) - 1) < 1e-12, "Symplectic Euler preserves area."
assert np.allclose(_As @ [1.0, 0.0], run("symplectic", 0.1, 1, 1.0, 0.0)) and np.allclose(_As @ [0.0, 1.0], run("symplectic", 0.1, 1, 0.0, 1.0)), "Must agree with one step of the method."
"SUCCESS: You wrote each method as a matrix."
```
Hint: For symplectic Euler, first vₙ₊₁ = vₙ − hxₙ, then xₙ₊₁ = xₙ + h vₙ₊₁ = (1 − h²)xₙ + h vₙ. Read off the rows.
:::

## 3. Velocity Verlet: second order and reversible

Symplectic Euler is only first order. **Velocity Verlet** splits the velocity update in two: half a kick with the current acceleration, a full drift of the position with that half-updated velocity, then another half kick with the new acceleration. It is symplectic, second order, and needs only one new force evaluation per step, since the second half kick's acceleration is reused by the next step's first half kick. That economy matters when computing forces is expensive, as for millions of interacting atoms.

Verlet is also **time-reversible**: run it forward n steps, flip the velocity, run n more steps, and it returns exactly to the start, apart from rounding. The true equations of motion have this symmetry, and RK4 does not share it. Reversibility and symplecticity together are why Verlet keeps energy bounded over enormous runs, and why it, or the equivalent leapfrog scheme met in [a vibrating string](#/notebook-lab?lesson=math-a-vibrating-string), is the default in molecular dynamics and in physics engines.

::: math
\[ v_{n+\frac12} = v_n + \tfrac h2 a(x_n), \qquad x_{n+1} = x_n + h\,v_{n+\frac12}, \qquad v_{n+1} = v_{n+\frac12} + \tfrac h2 a(x_{n+1}) \]
In code: measure Verlet's error after one period as h halves to confirm second order; run Verlet and RK4 forward 10,000 steps and back, and compare how close each returns; and print Verlet's energy over 1000 periods.
:::

Predict before running: when the step halves, by what factor does Verlet's error after one period shrink?

```python type
prev = None
for n in (50, 100, 200, 400):
    xe, ve = run("verlet", 2 * math.pi / n, n)
    err = math.hypot(xe - 1, ve)
    print(f"Verlet, {n} steps per period: error {err:.3e}" + (f", ratio {prev / err:.2f}" if prev else ""))
    prev = err
for m in ("verlet", "rk4"):
    xf, vf = run(m, 0.1, 10000, 1.0, 0.0)
    xb, vb = run(m, 0.1, 10000, xf, -vf)
    print(f"{m:6s} forward 10,000 steps and back: distance from start {math.hypot(xb - 1, vb):.2e}")
energies = [E(*run("verlet", h, k * per_period)) / 0.5 for k in (1, 10, 100, 1000)]
print("Verlet E/E0 after 1, 10, 100, 1000 periods:", ", ".join(f"{e:.6f}" for e in energies))
```

```output
Verlet, 50 steps per period: error 4.133e-03
Verlet, 100 steps per period: error 1.033e-03, ratio 4.00
Verlet, 200 steps per period: error 2.584e-04, ratio 4.00
Verlet, 400 steps per period: error 6.460e-05, ratio 4.00
verlet forward 10,000 steps and back: distance from start 4.17e-15
rk4    forward 10,000 steps and back: distance from start 1.39e-04
Verlet E/E0 after 1, 10, 100, 1000 periods: 0.999999, 0.999907, 0.997833, 0.999219
```

Each halving of the step divides Verlet's error by about 4, confirming second order. Run forward 10,000 steps and back, Verlet returns to within about 4 × 10⁻¹⁵ of the start, the size of rounding, while RK4 misses by about 1.4 × 10⁻⁴, because each RK4 step loses a little energy whichever way time runs, so the losses add rather than cancel. Verlet's energy stays within about 0.25% of the start, and after 1000 periods it is no further away than after one.

::: challenge One Verlet step [medium]
Write `verlet_step(accel, x, v, h)` taking one velocity Verlet step for x″ = accel(x) and returning the new `(x, v)`.
```python starter
def verlet_step(accel, x, v, h):
    return x + h * v, v + h * accel(x)
```
```python solution
def verlet_step(accel, x, v, h):
    v_half = v + h / 2 * accel(x)
    x_new = x + h * v_half
    return x_new, v_half + h / 2 * accel(x_new)
```
```python test
_x, _v = 1.0, 0.0
for _ in range(1000):
    _x, _v = verlet_step(lambda x: -x, _x, _v, 0.1)
assert abs(0.5 * (_x * _x + _v * _v) - 0.5) < 0.002, "Energy stays close to 0.5 over 1000 steps."
assert (_x, _v) == run("verlet", 0.1, 1000), "Must match velocity Verlet exactly."
_x2, _v2 = verlet_step(lambda x: -9.81, 0.0, 10.0, 0.5)
assert abs(_x2 - (10 * 0.5 - 0.5 * 9.81 * 0.25)) < 1e-12 and abs(_v2 - (10 - 9.81 * 0.5)) < 1e-12, "Exact for constant gravity."
"SUCCESS: You wrote velocity Verlet."
```
Hint: Half kick with a(x), full drift with the half-kicked velocity, then another half kick with a(x_new).
:::

## 4. The energy a symplectic method really conserves

Symplectic Euler's energy wobbles, but it is not random: the method conserves a slightly different quantity *exactly*. For the oscillator, x² + v² − hxv stays constant along its steps, as the demo checks to rounding error. This **modified energy** differs from the true one by a term of size h, so the true energy can only wobble within a band of width proportional to h, forever. Verlet similarly conserves a modified energy that differs from the true one by a term of size h².

This is the general theory behind symplectic methods, called **backward error analysis**: the numerical solution is the *exact* solution of a slightly different mechanical system, close to the real one. A non-symplectic method's numerical solution is not the solution of any frictionless system; it behaves like a system with a tiny amount of friction (RK4) or anti-friction (Euler), which is exactly what the drift is.

::: math
\[ \text{symplectic Euler on } x'' = -x: \quad \tilde H = x^2 + v^2 - h\,x\,v \text{ is exactly conserved}; \qquad |E - \tilde H/2| \le \tfrac h2|xv| \]
In code: run symplectic Euler for 100,000 steps with h = 0.1 and compare the ranges of the true energy and of the modified energy.
:::

Predict before running: if the modified energy is exactly conserved, what limits how far the true energy can wander?

```python type
x, v = 1.0, 0.0
H0 = x * x + v * v - h * x * v
true_E, mod_E = [], []
for _ in range(100000):
    v = v - h * x
    x = x + h * v
    true_E.append(0.5 * (x * x + v * v))
    mod_E.append(x * x + v * v - h * x * v)
true_E, mod_E = np.array(true_E), np.array(mod_E)
print(f"true energy: from {true_E.min():.6f} to {true_E.max():.6f} (band width {true_E.max() - true_E.min():.4f})")
print(f"modified energy: largest change from start {np.abs(mod_E - H0).max():.2e}")
```

```output
true energy: from 0.476190 to 0.526316 (band width 0.0501)
modified energy: largest change from start 2.05e-14
```

Over 100,000 steps the true energy wanders between about 0.476 and 0.526, a band of width about 0.05, roughly h/2, while the modified energy never changes by more than about 2 × 10⁻¹⁴, the size of rounding. Because x² + v² − hxv is fixed, x² + v² can only move as much as the small term hxv allows: that is the band, and it can never widen.

::: challenge The modified energy [medium]
Write `modified_energy(x, v, h)` returning the quantity that symplectic Euler (velocity first, then position) conserves exactly for x″ = −x, and check that it really is constant.
```python starter
def modified_energy(x, v, h):
    return x * x + v * v
```
```python solution
def modified_energy(x, v, h):
    return x * x + v * v - h * x * v
```
```python test
_x, _v, _h = 0.3, -1.2, 0.2
_q0 = modified_energy(_x, _v, _h)
for _ in range(5000):
    _v = _v - _h * _x
    _x = _x + _h * _v
assert abs(modified_energy(_x, _v, _h) - _q0) < 1e-10, "Must be conserved exactly along symplectic Euler steps."
assert modified_energy(1.0, 0.0, 0.1) == 1.0 and abs(modified_energy(1.0, 1.0, 0.0) - 2.0) < 1e-15, "Reduces to x^2 + v^2 when xv = 0 or h = 0."
"SUCCESS: You found the shadow energy of symplectic Euler."
```
Hint: The answer is x² + v² plus a small correction proportional to h·x·v; the sign is the one that makes it constant.
:::

## 5. A long orbit

The orbit of a planet tests all of this at once. With the Sun's gravity a = −x/|x|³, the energy ½|v|² − 1/r should stay fixed, and the orbit should stay the same ellipse forever. The demo follows an orbit of eccentricity 0.5 for 100 revolutions with Verlet at a fixed step and with `solve_ivp` at a moderate tolerance, and tracks the energy at the end of every orbit.

Symplectic methods are not perfect. They keep the energy bounded but make a **phase error**: the simulated planet runs slightly ahead of or behind the real one, and that timing error grows steadily. Long-term solar system simulations therefore use high-order symplectic methods with carefully chosen steps; what they gain is that the *shape* of the orbits, and so questions such as whether the solar system is stable, are not polluted by artificial drift.

::: math
\[ \mathbf x'' = -\frac{\mathbf x}{|\mathbf x|^3}, \qquad E = \tfrac12|\mathbf v|^2 - \frac1{|\mathbf x|} = -\frac{1}{2a} \]
In code: start at closest approach for a = 1, e = 0.5, run velocity Verlet with h = 0.005 and `solve_ivp` (RK45, rtol = 10⁻⁶, atol = 10⁻⁹) for 100 orbits, and print the largest energy error during the 1st, 10th and 100th orbits.
:::

Predict before running: after 100 orbits, which method's energy error is larger?

```python type
ecc = 0.5
x0, v0 = np.array([1 - ecc, 0.0]), np.array([0.0, math.sqrt((1 + ecc) / (1 - ecc))])
grav = lambda p: -p / np.linalg.norm(p) ** 3
energy = lambda p, q: 0.5 * q @ q - 1 / np.linalg.norm(p)
hv = 0.005
steps = round(2 * math.pi / hv)
p, q = x0.copy(), v0.copy()
verlet_worst = {}
for orbit in range(1, 101):
    worst = 0.0
    for _ in range(steps):
        q = q + hv / 2 * grav(p)
        p = p + hv * q
        q = q + hv / 2 * grav(p)
        worst = max(worst, abs(energy(p, q) + 0.5))
    if orbit in (1, 10, 100):
        verlet_worst[orbit] = worst
sol = solve_ivp(lambda t, s: [s[2], s[3], *grav(s[:2])], (0, 200 * math.pi), [*x0, *v0], rtol=1e-6, atol=1e-9, dense_output=True)
for orbit in (1, 10, 100):
    ts = np.linspace(2 * math.pi * (orbit - 1), 2 * math.pi * orbit, 2001)
    S = sol.sol(ts)
    ivp_worst = max(abs(energy(S[:2, i], S[2:, i]) + 0.5) for i in range(len(ts)))
    print(f"during orbit {orbit:3d}: largest energy error Verlet {verlet_worst[orbit]:.2e}, solve_ivp {ivp_worst:.2e}")
print(f"Verlet used {100 * steps} force evaluations; solve_ivp used {sol.nfev}")
```

```output
during orbit   1: largest energy error Verlet 3.40e-05, solve_ivp 3.03e-06
during orbit  10: largest energy error Verlet 3.40e-05, solve_ivp 1.88e-05
during orbit 100: largest energy error Verlet 3.40e-05, solve_ivp 1.68e-04
Verlet used 125700 force evaluations; solve_ivp used 28226
```

Verlet's largest energy error is 3.4 × 10⁻⁵ during the first orbit, and exactly the same during the 10th and the 100th: it wobbles, mostly at each close approach where the step is coarsest relative to the motion, but it does not drift. The `solve_ivp` error starts ten times smaller, 3 × 10⁻⁶ during the first orbit, but grows in proportion to the number of orbits: 1.9 × 10⁻⁵ in the 10th and 1.7 × 10⁻⁴ in the 100th, already five times Verlet's, and it would keep growing, so over thousands of orbits the planet would slowly spiral inwards. Verlet used about four times as many force evaluations here; its advantage is not speed or per-step accuracy but the absence of drift.

## Reference: energy and integrators

- Explicit Euler: energy × (1 + h²) per step on the oscillator; RK4: slow steady loss; both drift without bound.
- A step for a linear system is a matrix; its determinant multiplies phase-space area. Exact frictionless motion preserves area (Liouville); symplectic methods do too.
- Symplectic Euler: v first with old x, then x with new v; first order, bounded energy.
- Velocity Verlet: half kick, drift, half kick; second order, symplectic, reversible, one force evaluation per step.
- Symplectic methods exactly conserve a modified energy (x² + v² − hxv for symplectic Euler on x″ = −x), so the true energy stays in a band of width O(hᵖ); they still accumulate phase error.

As a transfer task, simulate the pendulum θ″ = −sin θ starting at θ = 2.5 rad at rest for 1,000 periods with velocity Verlet and with RK4 at the same step, and plot the energy ½θ′² − cos θ for both. Then try a step large enough for Verlet's energy band to become visible and estimate how its width scales with h. The next lesson studies that pendulum when its swing is far too large for the small-angle approximation: the pendulum, beyond small angles.
