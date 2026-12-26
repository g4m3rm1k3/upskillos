# Stiff equations and implicit methods

A differential equation is **stiff** when it contains processes on very different time scales and the fast ones have died away: the solution is changing slowly, yet an explicit method such as Euler's or Runge–Kutta's is forced to take tiny steps anyway. The lesson on [Euler's method](#/notebook-lab?lesson=math-eulers-method) met the reason on the test equation y′ = −λy: forward Euler is stable only for h < 2/λ, while backward Euler, which uses the slope at the end of the step, is stable for every h. This lesson develops that idea into a working understanding of stiff problems: where stiffness comes from, how to see it in a method's **stability region**, how implicit methods are actually carried out on nonlinear systems, why some stable methods still misbehave, and why discretised partial differential equations are almost always stiff.

Stiffness is not exotic. Chemical kinetics, electrical circuits, control systems, heat flow and combustion all produce it, and choosing a stiff solver can turn an overnight computation into a fraction of a second.

Prerequisites: [Euler's method and its error](#/notebook-lab?lesson=math-eulers-method), [Runge–Kutta and solve_ivp](#/notebook-lab?lesson=math-runge-kutta) and [eigenvalues and eigenvectors](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. Stability regions

Apply a one-step method to the test equation y′ = λy with step h. Every Runge–Kutta method gives yₖ₊₁ = R(z) yₖ with z = hλ, where R is the method's **stability function**: R(z) = 1 + z for forward Euler, 1 + z + z²/2 + z³/6 + z⁴/24 for classical RK4, 1/(1 − z) for backward Euler, and (1 + z/2)/(1 − z/2) for the trapezoid rule. The numerical solution decays, as the true one does when Re λ < 0, only if |R(z)| ≤ 1. The set of such z is the **stability region**. For a system y′ = Ay, every eigenvalue of A times h must lie inside it.

Explicit methods have bounded stability regions, so a large negative eigenvalue forces a small h. Methods whose region contains the whole left half-plane are called **A-stable**; backward Euler and the trapezoid rule are, and no explicit method can be.

::: math
\[ y_{k+1} = R(h\lambda)\,y_k; \qquad R_{\text{Euler}} = 1 + z,\quad R_{\text{RK4}} = \sum_{m=0}^4\frac{z^m}{m!},\quad R_{\text{BE}} = \frac{1}{1 - z},\quad R_{\text{trap}} = \frac{1 + z/2}{1 - z/2} \]
In code: plot the regions |R(z)| ≤ 1 for the four methods; find how far each extends along the negative real axis; then the largest stable step for a system whose eigenvalues are −1 and −1000.
:::

Predict before running: how far along the negative real axis does the RK4 stability region extend: to about −1, −2.8 or −10?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate, sparse
from scipy.sparse import linalg as splinalg

R = {"forward Euler": lambda z: 1 + z, "RK4": lambda z: 1 + z + z ** 2 / 2 + z ** 3 / 6 + z ** 4 / 24,
     "backward Euler": lambda z: 1 / (1 - z), "trapezoid": lambda z: (1 + z / 2) / (1 - z / 2)}
re, im = np.meshgrid(np.linspace(-5, 3, 401), np.linspace(-4, 4, 401))
Z = re + 1j * im
fig, axes = plt.subplots(1, 4, figsize=(13, 3.3))
for ax, (name, Rf) in zip(axes, R.items()):
    ax.contourf(re, im, (np.abs(Rf(Z)) <= 1).astype(float), levels=[0.5, 1.5], colors=["tab:blue"], alpha=0.5)
    ax.axhline(0, color="k", lw=0.5); ax.axvline(0, color="k", lw=0.5)
    ax.set_title(name); ax.set_aspect("equal")
    xs = np.linspace(-1000, 0, 2_000_001)
    stable = np.abs(Rf(xs)) <= 1 + 1e-12
    left = xs[stable].min()
    limit = "unbounded (whole negative axis)" if left <= -999 else f"{left:.4f}"
    print(f"{name:15s}: stable on the negative real axis down to {limit}")
plt.show()
print(f"eigenvalues -1 and -1000: largest stable step for forward Euler {2 / 1000:.4f}, for RK4 {2.785 / 1000:.5f}; backward Euler and trapezoid: any step")
```

```output
forward Euler  : stable on the negative real axis down to -2.0000
RK4            : stable on the negative real axis down to -2.7850
backward Euler : stable on the negative real axis down to unbounded (whole negative axis)
trapezoid      : stable on the negative real axis down to unbounded (whole negative axis)
eigenvalues -1 and -1000: largest stable step for forward Euler 0.0020, for RK4 0.00279; backward Euler and trapezoid: any step
```

Forward Euler's region is the disc of radius 1 centred at −1, reaching −2 on the real axis; RK4's region is larger, reaching about −2.79, and bulges along the imaginary axis; backward Euler is stable everywhere outside the disc of radius 1 centred at +1, including the entire left half-plane; and the trapezoid rule is stable exactly on the left half-plane. For a system with eigenvalues −1 and −1000, the fast component has decayed after about 0.005 time units, but explicit methods must still keep h below about 0.002 to 0.003 forever after, while the slow component would allow steps of 0.1 or more. That gap between what accuracy needs and what stability allows is stiffness.

## 2. A stiff chemical reaction

Robertson's chemical reaction is the standard stiff test problem: three species with rate constants 0.04, 10⁴ and 3 × 10⁷. The intermediate species y₂ reaches a tiny quasi-equilibrium within a fraction of a millisecond and then tracks the slow conversion of y₁ into y₃, which takes thousands of seconds. The Jacobian has an eigenvalue near −10⁴ throughout, so an explicit method is held to steps of about 10⁻⁴ while the concentrations change over seconds. Implicit solvers such as BDF (backward differentiation formulas) and Radau take steps as large as accuracy allows; LSODA switches automatically between an explicit and an implicit method when it detects stiffness.

::: math
\[ y_1' = -0.04y_1 + 10^4y_2y_3,\quad y_2' = 0.04y_1 - 10^4y_2y_3 - 3\times10^7y_2^2,\quad y_3' = 3\times10^7y_2^2,\qquad y(0) = (1, 0, 0) \]
In code: solve to t = 10 with RK45, BDF, Radau and LSODA (supplying the Jacobian to the implicit ones); report the number of steps, function evaluations and Jacobian evaluations, the final state, and the eigenvalues of the Jacobian at the end.
:::

Predict before running: will RK45 need about 10 times, 100 times or 1,000 times as many function evaluations as BDF?

```python type
def rob(t, y):
    return [-0.04 * y[0] + 1e4 * y[1] * y[2], 0.04 * y[0] - 1e4 * y[1] * y[2] - 3e7 * y[1] ** 2, 3e7 * y[1] ** 2]
def rob_jac(t, y):
    return [[-0.04, 1e4 * y[2], 1e4 * y[1]], [0.04, -1e4 * y[2] - 6e7 * y[1], -1e4 * y[1]], [0.0, 6e7 * y[1], 0.0]]
rows = []
for m in ("RK45", "BDF", "Radau", "LSODA"):
    kw = {} if m == "RK45" else {"jac": rob_jac}
    s = integrate.solve_ivp(rob, (0, 10), [1.0, 0.0, 0.0], method=m, rtol=1e-6, atol=1e-10, **kw)
    rows.append({"method": m, "steps": s.t.size - 1, "f evaluations": s.nfev, "Jacobians": s.njev,
                 "y1(10)": f"{s.y[0, -1]:.6f}", "y2(10)": f"{s.y[1, -1]:.4e}", "y3(10)": f"{s.y[2, -1]:.6f}"})
print(pd.DataFrame(rows).to_string(index=False))
print(f"Jacobian eigenvalues at t = 10: {np.round(np.linalg.eigvals(np.array(rob_jac(10, s.y[:, -1]))), 4)}")
```

```output
method  steps  f evaluations  Jacobians   y1(10)     y2(10)   y3(10)
  RK45   7088          49718          0 0.841370 1.6234e-05 0.158614
   BDF    116            281          3 0.841370 1.6234e-05 0.158614
 Radau     62            508         10 0.841370 1.6234e-05 0.158614
 LSODA    140            243         17 0.841370 1.6234e-05 0.158614
Jacobian eigenvalues at t = 10: [-2.5601359e+03  0.0000000e+00 -7.7000000e-02]
```

All four solvers agree on the concentrations at t = 10 to the requested accuracy. RK45 takes thousands of steps and tens of thousands of function evaluations; BDF, Radau and LSODA need a hundred or so steps and a few hundred evaluations, more than a hundred times fewer. The eigenvalues of the Jacobian explain it: one is essentially zero (mass conservation, since y₁ + y₂ + y₃ is constant), one is small, and one is about −2 × 10³ to −10⁴, which caps the explicit step size at a few thousandths although nothing visible happens on that time scale. Over the full 4 × 10¹⁰ seconds often used for this problem, the explicit method would need billions of steps; the implicit ones still need only a few hundred.

## 3. Implicit methods on nonlinear problems

An implicit method's step is an equation. Backward Euler requires yₖ₊₁ = yₖ + h f(tₖ₊₁, yₖ₊₁), which for a nonlinear f must be solved for yₖ₊₁ at every step, normally by **Newton's method**: starting from the previous value, repeatedly solve (I − hJ) Δ = −(y − yₖ − h f(tₖ₊₁, y)) and update y ← y + Δ, where J is the Jacobian of f. Each step therefore costs a Jacobian and a few linear solves, much more than an explicit step, but the steps can be thousands of times larger. Production codes save work by reusing the Jacobian and its factorisation across many steps.

::: math
\[ G(\mathbf y) = \mathbf y - \mathbf y_k - h\,\mathbf f(t_{k+1}, \mathbf y) = 0, \qquad (I - hJ)\,\boldsymbol\Delta = -G(\mathbf y), \quad \mathbf y \leftarrow \mathbf y + \boldsymbol\Delta \]
In code: the Van der Pol oscillator x″ = μ(1 − x²)x′ − x with μ = 1000, a stiff relaxation oscillator; backward Euler with Newton iterations and a fixed step h = 0.5 over 0 ≤ t ≤ 3,000; the total Newton iterations, the times at which x flips sign and the largest |x|, compared with Radau and its range of step sizes; and the step forward Euler would need.
:::

Predict before running: will backward Euler with the fixed step 0.5 get the times of the flips right?

```python type
mu = 1000.0
def vdp(t, y):
    return np.array([y[1], mu * (1 - y[0] ** 2) * y[1] - y[0]])
def vdp_jac(t, y):
    return np.array([[0.0, 1.0], [-2 * mu * y[0] * y[1] - 1, mu * (1 - y[0] ** 2)]])
def backward_euler(f, J, y0, t_end, h, tol=1e-10):
    y = np.array(y0, float); t = 0.0; ts = [t]; ys = [y.copy()]; newton_total = 0
    while t < t_end - 1e-12:
        t_new = t + h; z = y.copy()
        for _ in range(50):
            G = z - y - h * f(t_new, z)
            dz = np.linalg.solve(np.eye(len(y)) - h * J(t_new, z), -G)
            z += dz; newton_total += 1
            if np.linalg.norm(dz) < tol * (1 + np.linalg.norm(z)):
                break
        y, t = z, t_new; ts.append(t); ys.append(y.copy())
    return np.array(ts), np.array(ys), newton_total
ts, ys, nit = backward_euler(vdp, vdp_jac, [2.0, 0.0], 3000.0, 0.5)
flips_be = ts[1:][np.diff(np.sign(ys[:, 0])) != 0]
ref = integrate.solve_ivp(vdp, (0, 3000), [2.0, 0.0], method="Radau", jac=vdp_jac, rtol=1e-8, atol=1e-10, dense_output=True)
tt = np.linspace(0, 3000, 300001)
xr = ref.sol(tt)[0]
flips_ref = tt[1:][np.diff(np.sign(xr)) != 0]
print(f"backward Euler, h = 0.5: {len(ts) - 1} steps, {nit} Newton iterations ({nit / (len(ts) - 1):.1f} per step)")
print(f"sign changes of x: backward Euler at {np.round(flips_be[:4], 1)}; Radau at {np.round(flips_ref[:4], 1)} ({ref.t.size - 1} Radau steps)")
print(f"largest |x|: backward Euler {np.abs(ys[:, 0]).max():.2f}, Radau {np.abs(xr).max():.2f}; smallest Radau step {np.diff(ref.t).min():.1e}, largest {np.diff(ref.t).max():.1f}")
print(f"forward Euler would need h < about {2 / (2 * mu) :.0e}, i.e. at least {int(3000 / (2 / (2 * mu))):,} steps")
```

```output
backward Euler, h = 0.5: 6000 steps, 16350 Newton iterations (2.7 per step)
sign changes of x: backward Euler at [ 807.5 1009.  1012.  1041.5]; Radau at [ 807.1 1614.3 2421.5] (3753 Radau steps)
largest |x|: backward Euler 22.81, Radau 2.00; smallest Radau step 1.2e-05, largest 32.0
forward Euler would need h < about 1e-03, i.e. at least 3,000,000 steps
```

Backward Euler with a step of 0.5 crosses 3,000 time units in 6,000 steps, with Newton converging in about three iterations per step, and it never blows up: that is what A-stability promises. It handles the slow part well, too: the Van der Pol oscillator with μ = 1000 creeps along one branch for about 800 time units, and backward Euler's first sign change, at 807.5, is close to Radau's 807.1. But the flip itself happens in a time of order 1/μ, a thousand times shorter than the step, and there backward Euler goes wrong: the implicit equation has several solutions, Newton lands on a spurious one, and afterwards x reaches values as large as 23 (the true |x| never exceeds 2) and changes sign at the wrong times. Radau, which adapts its step, shrinks it to about 10⁻⁵ during each flip and stretches it to 32 time units on the slow branches, giving the correct period of about 807. Stability only removes the stability limit on h; accuracy still needs small steps where the solution itself changes quickly, so practical stiff solvers combine implicit formulas with step-size control. Forward Euler, for comparison, would need steps below about 0.001 everywhere, at least three million of them.

::: challenge Backward Euler for a stiff scalar equation [medium]
Write `backward_euler_scalar(f, dfdy, y0, t_end, h)` returning the final value y(t_end) of y′ = f(t, y) by backward Euler with fixed step h, solving each step's equation z − y − h f(t + h, z) = 0 with up to 20 Newton iterations (derivative 1 − h·dfdy(t + h, z)), stopping when the update is below 1e-12.
```python starter
def backward_euler_scalar(f, dfdy, y0, t_end, h):
    y, t = float(y0), 0.0
    n = int(round(t_end / h))
    for _ in range(n):
        y = y + h * f(t, y)
        t += h
    return y
```
```python solution
def backward_euler_scalar(f, dfdy, y0, t_end, h):
    y, t = float(y0), 0.0
    n = int(round(t_end / h))
    for _ in range(n):
        z = y
        for _ in range(20):
            g = z - y - h * f(t + h, z)
            dz = -g / (1 - h * dfdy(t + h, z))
            z += dz
            if abs(dz) < 1e-12:
                break
        y, t = z, t + h
    return y
```
```python test
_f = lambda t, y: -1000 * (y - math.cos(t)) - math.sin(t)
_d = lambda t, y: -1000.0
_y = backward_euler_scalar(_f, _d, 0.0, 2.0, 0.1)
assert abs(_y - math.cos(2.0)) < 1e-3, "Stiff equation y' = -1000(y - cos t) - sin t with h = 0.1: tracks cos t."
_g = lambda t, y: -y ** 3
_y2 = backward_euler_scalar(_g, lambda t, y: -3 * y * y, 1.0, 1.0, 0.001)
assert abs(_y2 - 1 / math.sqrt(3)) < 1e-3, "Nonlinear y' = -y^3 from 1: y(1) = 1/sqrt(3)."
"SUCCESS: You took implicit steps."
```
Hint: Inside each step, start Newton at the old value and update z ← z − g(z)/g′(z) with g′(z) = 1 − h·∂f/∂y.
:::

## 4. Stable but wrong: L-stability

A-stability guarantees that the numerical solution does not blow up, but not that very stiff components are damped properly. For a huge negative z, backward Euler's R(z) = 1/(1 − z) tends to 0, so fast components are wiped out in one step, as they are in reality. The trapezoid rule's R(z) = (1 + z/2)/(1 − z/2) tends to −1: fast components are not damped at all but flip sign every step, producing persistent oscillations. Methods with R(z) → 0 as z → −∞ are called **L-stable**; backward Euler, BDF2 and Radau are, the trapezoid rule (Crank–Nicolson for heat equations) is not.

::: math
\[ \lim_{z\to-\infty} R_{\text{BE}}(z) = 0, \qquad \lim_{z\to-\infty} R_{\text{trap}}(z) = -1 \]
In code: the stiff equation y′ = −10⁶(y − cos t) starting from y(0) = 0, far from its slow manifold y ≈ cos t; take steps of h = 0.1 with backward Euler and the trapezoid rule and report the distance from cos t after each of the first six steps; also R(hλ) for each method.
:::

Predict before running: after six trapezoid steps, will the initial error of 1 have shrunk to near zero?

```python type
lam = -1e6
h = 0.1
z = h * lam
print(f"z = h lambda = {z:.0e}: R_BE = {1 / (1 - z):.2e}, R_trap = {(1 + z / 2) / (1 - z / 2):.6f}")
y_be = y_tr = 0.0
t = 0.0
rows = []
for k in range(1, 7):
    tn = t + h
    y_be = (y_be + h * (-lam) * math.cos(tn)) / (1 - h * lam)
    y_tr = (y_tr + 0.5 * h * (lam * y_tr - lam * math.cos(t) - lam * math.cos(tn))) / (1 - 0.5 * h * lam)
    t = tn
    rows.append({"step": k, "t": round(t, 1), "backward Euler error": f"{y_be - math.cos(t):+.2e}", "trapezoid error": f"{y_tr - math.cos(t):+.2e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
z = h lambda = -1e+05: R_BE = 1.00e-05, R_trap = -0.999960
 step   t backward Euler error trapezoid error
    1 0.1            -9.95e-06       +1.00e+00
    2 0.2            +1.49e-07       -1.00e+00
    3 0.3            +2.47e-07       +1.00e+00
    4 0.4            +3.43e-07       -1.00e+00
    5 0.5            +4.35e-07       +1.00e+00
    6 0.6            +5.22e-07       -1.00e+00
```

Backward Euler's error drops from 1 to about 10⁻⁵ in the first step and stays below 10⁻⁶ after that: its stability factor at z = −10⁵ is 10⁻⁵, so the transient is crushed at once and the solution lands on the slow curve y ≈ cos t. The trapezoid rule's stability factor is −0.99996: the initial error of 1 barely shrinks and flips sign every step, an oscillation that would persist for tens of thousands of steps. Both methods are A-stable and second- or first-order accurate for smooth solutions, but only the L-stable one handles a fast transient with a large step. This is why Crank–Nicolson heat-flow simulations can show spurious wiggles near sharp initial data, and why stiff solvers prefer BDF and Radau methods.

## 5. Heat flow: stiffness from space

Discretising the heat equation u_t = u_xx on a grid of spacing Δx turns it into a system of ODEs, one per grid point, with the matrix of the second-difference stencil. Its eigenvalues range from about −π² down to about −4/Δx², so the stiffness ratio grows like 1/Δx²: refining the grid by 10 makes the problem 100 times stiffer. An explicit method must take Δt ≤ Δx²/2, so halving Δx quadruples the number of steps. Backward Euler, solving a sparse tridiagonal system at each step, can use a step chosen for accuracy alone.

::: math
\[ \frac{d\mathbf u}{dt} = \frac{1}{\Delta x^2}\begin{pmatrix}-2 & 1 & \\ 1 & -2 & \ddots \\ & \ddots & \ddots\end{pmatrix}\mathbf u, \qquad \lambda_{\min} \approx -\frac{4}{\Delta x^2}, \qquad \text{explicit: } \Delta t \le \frac{\Delta x^2}{2} \]
In code: u_t = u_xx on [0, 1] with u = 0 at both ends and u(x, 0) = sin(πx), whose exact solution is e^{−π²t} sin(πx); for 50, 100 and 200 interior points, the extreme eigenvalues, the explicit step limit and steps needed to reach t = 0.1, and the error of forward Euler at its limit versus backward Euler with Δt = 0.005 (20 steps, each a sparse solve).
:::

Predict before running: with 200 interior points, how many forward Euler steps are needed to reach t = 0.1?

```python type
rows = []
for N in (50, 100, 200):
    dx = 1 / (N + 1)
    x = dx * np.arange(1, N + 1)
    A = sparse.diags([np.ones(N - 1), -2 * np.ones(N), np.ones(N - 1)], [-1, 0, 1], format="csc") / dx ** 2
    lam_min, lam_max = -4 / dx ** 2 * math.sin(N * math.pi / (2 * (N + 1))) ** 2, -4 / dx ** 2 * math.sin(math.pi / (2 * (N + 1))) ** 2
    exact = math.exp(-math.pi ** 2 * 0.1) * np.sin(math.pi * x)
    dt_ex = 0.5 * dx ** 2
    n_ex = int(math.ceil(0.1 / dt_ex)); dt_ex = 0.1 / n_ex
    u = np.sin(math.pi * x)
    for _ in range(n_ex):
        u = u + dt_ex * (A @ u)
    err_ex = np.abs(u - exact).max()
    dt_im = 0.005
    M = (sparse.identity(N, format="csc") - dt_im * A)
    lu = splinalg.splu(M)
    v = np.sin(math.pi * x)
    for _ in range(int(round(0.1 / dt_im))):
        v = lu.solve(v)
    rows.append({"interior points": N, "lambda range": f"{lam_max:.1f} to {lam_min:.0f}", "stiffness ratio": f"{lam_min / lam_max:.0f}",
                 "explicit steps": n_ex, "explicit error": f"{err_ex:.1e}", "implicit steps": int(round(0.1 / dt_im)), "implicit error": f"{np.abs(v - exact).max():.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 interior points    lambda range stiffness ratio  explicit steps explicit error  implicit steps implicit error
              50  -9.9 to -10394            1053             521        2.3e-04              20        9.0e-03
             100  -9.9 to -40794            4134            2041        5.9e-05              20        8.9e-03
             200 -9.9 to -161594           16373            8081        1.5e-05              20        8.9e-03
```

The smallest eigenvalue stays near −π² ≈ −9.87, the slow decay of the sine mode that the solution actually contains, while the largest grows like 4/Δx², so the stiffness ratio quadruples each time the grid is refined: about 1,000 for 50 points and over 16,000 for 200. Forward Euler must take thousands of steps at 200 points, every one of them forced by a mode that is not even present in the solution. Backward Euler reaches t = 0.1 in 20 steps at every resolution, each step a fast sparse tridiagonal solve, with an error of about 0.009 set by its first-order accuracy in time rather than by the grid (halving Δt would halve it). Refining the grid makes explicit methods slower in proportion to Δx⁻² but leaves the implicit step count unchanged, which is why implicit or semi-implicit time stepping is standard for diffusion, viscous flow and many other partial differential equations.

## Reference: stiff equations and implicit methods

- Stability function R(z), z = hλ: Euler 1 + z, RK4 Σ zᵐ/m!, backward Euler 1/(1 − z), trapezoid (1 + z/2)/(1 − z/2).
- Stiff: fast decaying modes force explicit steps |hλ| ≲ 2–3 long after they have vanished.
- A-stable: stable on the whole left half-plane (implicit only); L-stable: also R(−∞) = 0 (backward Euler, BDF, Radau).
- Implicit step = nonlinear solve by Newton: (I − hJ)Δ = −G.
- solve_ivp: method="BDF", "Radau" or "LSODA" for stiff problems; supply the Jacobian.
- Discretised diffusion is stiff with ratio ∝ 1/Δx²; explicit Δt ≤ Δx²/2.

As a transfer task, simulate an RC circuit driven by a square wave in which one resistor is a million times smaller than the other, with RK45 and with Radau, compare the number of steps, and explain the result from the eigenvalues of the circuit's matrix. Then add the reaction term u − u³ to the heat equation of section 5 and solve it with backward Euler and Newton iterations. The next lesson uses the same grids to solve boundary-value problems directly: finite differences for boundary problems.
