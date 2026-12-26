# State-space models

A transfer function describes a system from the outside: input in, output out. It hides the internal variables, handles one input and one output at a time, and says nothing about a system that is not linear. A **state-space model** describes the inside. It lists the **state**, the smallest set of numbers that, together with future inputs, determines the future: positions and velocities for a mechanism, currents and voltages for a circuit, temperatures for a building. Then it writes the rate of change of each state as a function of the state and the inputs, ẋ = f(x, u). For a linear system that is ẋ = Ax + Bu, with outputs y = Cx + Du. Many inputs and outputs fit as easily as one, the eigenvalues of A are the poles, a nonlinear model can be linearised around any operating point, and a controller can use every state, not just the measured output.

This lesson writes a DC motor in state-space form and recovers its transfer function; discretises a model exactly for a computer and shows when the simple Euler method fails; studies two rooms with two heaters as a system with two inputs and two outputs, where the coupling can make the problem nearly impossible; linearises a cart carrying an upright pendulum; and balances that pendulum by **pole placement**, testing the linear design on the true nonlinear model.

Prerequisites: [transfer functions, poles and zeros](#/notebook-lab?lesson=math-transfer-functions), [PID control](#/notebook-lab?lesson=math-pid-control), [diagonalisation](#/notebook-lab?lesson=math-diagonalisation), [eigenvalues](#/notebook-lab?lesson=math-eigenvalues) and [condition numbers](#/notebook-lab?lesson=math-condition-numbers). Run the demos in order: the first one imports the libraries the rest use.

## 1. States, matrices and transfer functions

A DC motor has two energy stores, so it needs two states: the current i in its winding and the speed ω of its shaft. The voltage v drives current through the winding's resistance R and inductance L, against the back-voltage Kω that the spinning motor generates. The current produces torque Ki, which accelerates the rotor inertia J against friction bω. Written as rates of change, these two laws are the rows of ẋ = Ax + Bu. Taking the transform of ẋ = Ax + Bu with zero initial state gives sX = AX + BU, so X = (sI − A)⁻¹BU and the transfer function is C(sI − A)⁻¹B + D. Because (sI − A)⁻¹ has det(sI − A) in its denominator, the poles are the eigenvalues of A. The state is not unique: any invertible change of variables x = Tz gives a new model (T⁻¹AT, T⁻¹B, CT, D) with the same transfer function.

::: math
\[ \frac{d}{dt}\begin{pmatrix} i \\ \omega \end{pmatrix} = \begin{pmatrix} -R/L & -K/L \\ K/J & -b/J \end{pmatrix}\begin{pmatrix} i \\ \omega \end{pmatrix} + \begin{pmatrix} 1/L \\ 0 \end{pmatrix} v, \qquad H(s) = C(sI - A)^{-1}B + D \]
In code: build the motor model with R = 1 Ω, L = 0.5 H, J = 0.01 kg m², b = 0.1 N m s and K = 0.01; compute its transfer function with signal.ss2tf and directly from C(sI − A)⁻¹B at s = 1 + 2i; compare the eigenvalues of A with the roots of the denominator; and change variables with a random T.
:::

Predict before running: the motor has an electrical time constant L/R = 0.5 s and a mechanical one J/b = 0.1 s. Will the poles be exactly −2 and −10?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal, linalg

R, L, J, b, Km = 1.0, 0.5, 0.01, 0.1, 0.01
A = np.array([[-R / L, -Km / L], [Km / J, -b / J]])
B = np.array([[1 / L], [0.0]])
C = np.array([[0.0, 1.0]])
D = np.array([[0.0]])
num, den = signal.ss2tf(A, B, C, D)
print("H(s) numerator", np.round(num[0], 4), " denominator", np.round(den, 4))
s0 = 1 + 2j
H_direct = (C @ np.linalg.solve(s0 * np.eye(2) - A, B) + D)[0, 0]
print(f"H(1+2i) from C(sI-A)^-1 B: {H_direct:.6f}   from the polynomials: {np.polyval(num[0], s0) / np.polyval(den, s0):.6f}")
print("eigenvalues of A:", np.round(np.sort(np.linalg.eigvals(A).real), 5), "  roots of the denominator:", np.round(np.sort(np.roots(den).real), 5))
print("without back-voltage coupling the poles would be", -R / L, "and", -b / J)
rng = np.random.default_rng(3)
T = rng.normal(size=(2, 2))
A2, B2, C2 = np.linalg.solve(T, A @ T), np.linalg.solve(T, B), C @ T
num2, den2 = signal.ss2tf(A2, B2, C2, D)
print("\nafter the change of variables, A becomes\n", np.round(A2, 3))
print("same transfer function:", np.allclose(num2, num) and np.allclose(den2, den))
```

```output
H(s) numerator [0. 0. 2.]  denominator [ 1.   12.   20.02]
H(1+2i) from C(sI-A)^-1 B: 0.035691-0.034437j   from the polynomials: 0.035691-0.034437j
eigenvalues of A: [-9.9975 -2.0025]   roots of the denominator: [-9.9975 -2.0025]
without back-voltage coupling the poles would be -2.0 and -10.0

after the change of variables, A becomes
 [[ 34.869 -56.181]
 [ 29.447 -46.869]]
same transfer function: True
```

The motor's transfer function from voltage to speed is 2/(s² + 12s + 20.02), and evaluating C(sI − A)⁻¹B directly at a complex s gives the same number as the polynomials. The poles are the eigenvalues of A, −2.0025 and −9.9975: close to −R/L = −2 and −b/J = −10, but not exactly, because the back-voltage couples the electrical and mechanical parts and pushes the two time constants slightly apart. After a random change of variables the matrix A looks completely different, yet the transfer function is identical: the states are a choice of coordinates, while the input–output behaviour is a property of the system. Engineers pick coordinates that mean something physically, or ones that make a calculation easy, such as the eigenvector coordinates of the diagonalisation lesson.

::: challenge Transfer function from a state-space model [easy]
Write `ss_eval(A, B, C, D, s)` returning the matrix C(sI − A)⁻¹B + D at a complex number s, using np.linalg.solve rather than an explicit inverse.
```python starter
def ss_eval(A, B, C, D, s):
    return C @ np.linalg.solve(A - s * np.eye(len(A)), B) + D
```
```python solution
def ss_eval(A, B, C, D, s):
    return C @ np.linalg.solve(s * np.eye(len(A)) - A, B) + D
```
```python test
_A = np.array([[-1.0, 0.0], [0.0, -3.0]]); _B = np.array([[1.0], [1.0]]); _C = np.array([[1.0, 1.0]]); _D = np.array([[0.0]])
assert abs(ss_eval(_A, _B, _C, _D, 1j)[0, 0] - (1 / (1j + 1) + 1 / (1j + 3))) < 1e-12, "Two decoupled modes give 1/(s+1) + 1/(s+3)."
assert abs(ss_eval(_A, _B, _C, np.array([[2.0]]), 0.0)[0, 0] - (1 + 1 / 3 + 2)) < 1e-12, "D adds directly."
"SUCCESS: You evaluated a state-space transfer function."
```
Hint: the transform of ẋ = Ax + Bu is sX = AX + BU, so (sI − A)X = BU.
:::

## 2. Exact discretisation

A computer advances the model in steps of dt. If the input is held constant over each step, which is what a digital controller does, the exact solution of ẋ = Ax + Bu over one step is x_{k+1} = e^{A dt}x_k + (∫₀^{dt} e^{Aτ}dτ)B u_k. Both matrices come out of a single matrix exponential of a larger block matrix, a trick due to Van Loan. The result has no error at all for piecewise-constant inputs, whatever the step size; the PID lesson's simulator used exactly this. The Euler method instead takes x_{k+1} = (I + A dt)x_k + B dt u_k, which is only accurate when dt is small compared with every time constant. For a mode with eigenvalue λ, Euler multiplies by 1 + λdt each step, so a fast mode becomes unstable once dt > 2/|λ|, even though the real system is perfectly stable.

::: math
\[ x_{k+1} = A_d x_k + B_d u_k, \qquad \exp\!\left(\begin{pmatrix} A & B \\ 0 & 0 \end{pmatrix}dt\right) = \begin{pmatrix} A_d & B_d \\ 0 & I \end{pmatrix}; \qquad \text{Euler: } A_d \approx I + A\,dt \]
In code: discretise the motor with the block exponential and with Euler for several step sizes; compare the largest eigenvalue magnitude of each Ad (above 1 means the simulation blows up) and the error of the speed after one second of a unit voltage step against the exact continuous answer.
:::

Predict before running: the motor's fast pole is −10. Above which step size will Euler's simulation blow up?

```python type
def zoh(A, B, dt):
    n, m = B.shape
    M = np.zeros((n + m, n + m))
    M[:n, :n], M[:n, n:] = A * dt, B * dt
    E = linalg.expm(M)
    return E[:n, :n], E[:n, n:]

def step_speed(Ad, Bd, steps):
    x = np.zeros((2, 1))
    for _ in range(steps):
        x = Ad @ x + Bd * 1.0
    return float((C @ x)[0, 0])

t_end = 1.0
_, y_true = signal.step((A, B, C, D), T=np.linspace(0, t_end, 20001))
exact_speed = float(y_true[-1])
rows = []
for dt in (0.01, 0.05, 0.1, 0.2, 0.25):
    Ad, Bd = zoh(A, B, dt)
    Ae, Be = np.eye(2) + A * dt, B * dt
    steps = int(round(t_end / dt))
    rows.append({"dt": dt, "max |eig| exact": round(max(abs(np.linalg.eigvals(Ad))), 4), "max |eig| Euler": round(max(abs(np.linalg.eigvals(Ae))), 4),
                 "speed error exact": f"{abs(step_speed(Ad, Bd, steps) - exact_speed):.1e}", "speed error Euler": f"{abs(step_speed(Ae, Be, steps) - exact_speed):.1e}"})
print(f"exact speed after 1 s of a unit step: {exact_speed:.6f} rad/s")
print(pd.DataFrame(rows).to_string(index=False))
print("matches SciPy's cont2discrete:", np.allclose(zoh(A, B, 0.1)[0], signal.cont2discrete((A, B, C, D), 0.1)[0]))
```

```output
exact speed after 1 s of a unit step: 0.083037 rad/s
  dt  max |eig| exact  max |eig| Euler speed error exact speed error Euler
0.01           0.9802           0.9800           1.5e-14           3.4e-04
0.05           0.9047           0.8999           1.5e-14           1.7e-03
0.10           0.8185           0.7997           1.5e-14           3.5e-03
0.20           0.6700           0.9995           1.5e-14           1.8e-02
0.25           0.6062           1.4994           1.5e-14           1.4e-01
matches SciPy's cont2discrete: True
```

The exact discretisation gives the right speed after one second at every step size, to the accuracy of the reference simulation, and its eigenvalues are e^{λdt}, always inside the unit circle for a stable system. Euler's error grows with the step: at 0.01 s it is already in the third digit, and at 0.2 s the fast mode's multiplier 1 − 10 × 0.2 = −1 sits exactly on the edge, so that mode no longer decays but flips sign every step. At 0.25 s the multiplier is −1.5 and the simulation blows up. The block-exponential result agrees with SciPy's cont2discrete, which does the same calculation. For linear models there is no reason to accept Euler's error. For nonlinear models, where no exact formula exists, Euler's stability limit is the reason to use a better integrator or a smaller step.

::: challenge Exact discretisation [medium]
Write `discretise(A, B, dt)` returning (Ad, Bd) for a zero-order-hold input, using the block matrix exponential of [[A, B], [0, 0]]·dt.
```python starter
def discretise(A, B, dt):
    A = np.asarray(A, dtype=float); B = np.asarray(B, dtype=float)
    return np.eye(len(A)) + A * dt, B * dt
```
```python solution
def discretise(A, B, dt):
    A = np.asarray(A, dtype=float); B = np.asarray(B, dtype=float)
    n, m = B.shape
    M = np.zeros((n + m, n + m))
    M[:n, :n] = A * dt
    M[:n, n:] = B * dt
    E = linalg.expm(M)
    return E[:n, :n], E[:n, n:]
```
```python test
_Ad, _Bd = discretise([[-2.0]], [[2.0]], 0.5)
assert abs(_Ad[0, 0] - math.exp(-1.0)) < 1e-12, "Ad = e^(a dt) for a scalar system."
assert abs(_Bd[0, 0] - (1 - math.exp(-1.0))) < 1e-12, "Bd = (e^(a dt) - 1) b / a."
_A2 = np.array([[0.0, 1.0], [-4.0, -0.4]]); _B2 = np.array([[0.0], [1.0]])
_Ad2, _Bd2 = discretise(_A2, _B2, 0.3)
_ref = signal.cont2discrete((_A2, _B2, np.eye(2), np.zeros((2, 1))), 0.3)
assert np.allclose(_Ad2, _ref[0]) and np.allclose(_Bd2, _ref[1]), "Must match the exact zero-order-hold discretisation."
"SUCCESS: You discretised a state-space model exactly."
```
Hint: build an (n + m) × (n + m) zero matrix, put A·dt top left and B·dt top right, take linalg.expm, and read off the top blocks.
:::

## 3. Two inputs, two outputs

Two rooms side by side, each with its own heater, form a system with two inputs (the heater powers q₁, q₂) and two outputs (the temperatures above outside, T₁, T₂). Heat leaks from each room to outside through a resistance of 1 and between the rooms through a resistance R₁₂. In state-space form this is ẋ = Ax + Bu with a 2 × 2 A, and the transfer function becomes a 2 × 2 matrix. Its value at s = 0, the **steady-state gain matrix** G(0) = −CA⁻¹B + D, says how much each heater warms each room in the long run. To hold both rooms at chosen temperatures, solve G(0)q = T. When the rooms are strongly coupled, G(0) is nearly singular: both heaters do almost the same thing, and making the rooms differ needs huge, opposed powers. A standard measure of this interaction is the **relative gain array**, Λ = G(0) ∘ (G(0)⁻¹)ᵀ, an elementwise product. A diagonal entry near 1 means each heater can be left to control its own room; a large one means the loops will fight.

::: math
\[ \dot T_1 = -T_1 - \frac{T_1 - T_2}{R_{12}} + q_1, \quad \dot T_2 = -T_2 - \frac{T_2 - T_1}{R_{12}} + q_2, \qquad G(0) = -A^{-1}B, \qquad \Lambda = G(0) \circ \left(G(0)^{-1}\right)^{\mathsf T} \]
In code: for R₁₂ from 10 (a thick wall) down to 0.02 (an open door), compute G(0), the relative gain λ₁₁, the condition number of G(0), and the heater powers needed to hold the rooms 6 and 3 degrees above outside.
:::

Predict before running: with the door open, what heater powers will keep room 1 three degrees warmer than room 2?

```python type
def rooms(R12):
    A = np.array([[-1 - 1 / R12, 1 / R12], [1 / R12, -1 - 1 / R12]])
    return A, np.eye(2)
rows = []
target = np.array([6.0, 3.0])
for R12 in (10.0, 1.0, 0.1, 0.02):
    A3, B3 = rooms(R12)
    G0 = -np.linalg.solve(A3, B3)
    rga = G0 * np.linalg.inv(G0).T
    q = np.linalg.solve(G0, target)
    rows.append({"R12": R12, "G0 [0,0]": round(G0[0, 0], 3), "G0 [0,1]": round(G0[0, 1], 3), "relative gain l11": round(rga[0, 0], 2),
                 "cond G0": round(np.linalg.cond(G0), 1), "q1 needed": round(q[0], 2), "q2 needed": round(q[1], 2)})
print(pd.DataFrame(rows).to_string(index=False))
A3, B3 = rooms(1.0)
t3 = np.linspace(0, 8, 801)
_, y3, _ = signal.lsim((A3, B3, np.eye(2), np.zeros((2, 2))), np.column_stack([np.ones_like(t3), np.zeros_like(t3)]), t3)
print(f"\nR12 = 1, heater 1 switched on alone: after 8 time units T1 = {y3[-1, 0]:.3f}, T2 = {y3[-1, 1]:.3f}  (G0 column 1 = {(-np.linalg.solve(A3, B3))[:, 0].round(3)})")
```

```output
  R12  G0 [0,0]  G0 [0,1]  relative gain l11  cond G0  q1 needed  q2 needed
10.00     0.917     0.083               1.01      1.2        6.3        2.7
 1.00     0.667     0.333               1.33      3.0        9.0        0.0
 0.10     0.524     0.476               5.76     21.0       36.0      -27.0
 0.02     0.505     0.495              25.75    101.0      156.0     -147.0

R12 = 1, heater 1 switched on alone: after 8 time units T1 = 0.666, T2 = 0.333  (G0 column 1 = [0.667 0.333])
```

Through a thick wall each heater mostly warms its own room: G(0) is nearly diagonal, the relative gain is 1.01, and holding the rooms at 6 and 3 takes powers of 6.3 and 2.7, close to the targets themselves. With R₁₂ = 1, room 2 needs no heat at all: heater 1 alone warms room 2 by exactly the required 3 degrees. As the wall thins, G(0) approaches a matrix with equal rows, its condition number climbs from 1.2 to 101, and the relative gain grows to about 26. With the door open, keeping the rooms 3 degrees apart needs 156 units of heat in room 1 and −147 in room 2, which would have to be cooling. No heater can do that, and no controller can fix it: the coupling itself makes a different temperature in each room nearly impossible. Two separate thermostats would fight, each undoing the other's work. A large relative gain warns of this before any controller is designed, and it suggests changing the control goal, for example controlling the average and the difference of the two temperatures.

## 4. Linearising a nonlinear model

Most real systems are nonlinear, ẋ = f(x, u). Near an **equilibrium** (x₀, u₀), where f(x₀, u₀) = 0, a small deviation δx obeys the linear model δẋ = A δx + B δu, where A = ∂f/∂x and B = ∂f/∂u are the Jacobian matrices at the equilibrium. They can be derived by hand or estimated numerically by central differences. The cart–pendulum is the standard example: a cart of mass M moves along a track, pushed by a force u, and carries a pendulum of mass m on a rod of length l, pivoting freely. Its state is (cart position, cart velocity, angle from upright, angular velocity). It has two equilibria: hanging down, which is stable, and balanced upright, which is not. The linearised model also shows when it stops being accurate: the angle must stay small enough that sin θ ≈ θ and cos θ ≈ 1.

::: math
\[ \delta\dot x = A\,\delta x + B\,\delta u, \quad A = \frac{\partial f}{\partial x}\Big|_{x_0,u_0}, \quad B = \frac{\partial f}{\partial u}\Big|_{x_0,u_0}, \qquad \frac{\partial f}{\partial x_j} \approx \frac{f(x_0 + h e_j) - f(x_0 - h e_j)}{2h} \]
In code: write the cart–pendulum's equations of motion (M = 1, m = 0.2, l = 0.5, g = 9.81), estimate A and B at the upright and hanging equilibria by central differences, compare with the analytic upright Jacobian, find the eigenvalues, and compare the linear and nonlinear predictions of the angle 0.3 s after releasing the pendulum from small and large angles.
:::

Predict before running: released from 2° off upright with no force, roughly how fast does the angle grow?

```python type
Mc, m, l, g = 1.0, 0.2, 0.5, 9.81

def f(x, u):
    """Cart-pendulum: x = (position, velocity, angle from upright, angular velocity)."""
    p, v, th, w = x
    c, s = math.cos(th), math.sin(th)
    a11, a12, a22 = Mc + m, m * l * c, m * l * l          # mass matrix of (cart accel, angular accel)
    r1, r2 = u + m * l * w * w * s, m * g * l * s
    det = a11 * a22 - a12 * a12
    return np.array([v, (r1 * a22 - a12 * r2) / det, w, (a11 * r2 - a12 * r1) / det])

def jacobians(x0, u0, h=1e-6):
    n = len(x0); A_ = np.zeros((n, n))
    for j in range(n):
        e = np.zeros(n); e[j] = h
        A_[:, j] = (f(x0 + e, u0) - f(x0 - e, u0)) / (2 * h)
    B_ = ((f(x0, u0 + h) - f(x0, u0 - h)) / (2 * h)).reshape(-1, 1)
    return A_, B_

def rk4(x, u_func, T, dt=0.005, stop_angle=math.pi / 2):
    xs, us = [np.array(x, float)], []
    for _ in range(int(round(T / dt))):
        x = xs[-1]; u = u_func(x)
        k1 = f(x, u); k2 = f(x + dt / 2 * k1, u); k3 = f(x + dt / 2 * k2, u); k4 = f(x + dt * k3, u)
        xs.append(x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)); us.append(u)
        if abs(xs[-1][2]) > stop_angle:
            break
    return np.array(xs), np.array(us)

A_up, B_up = jacobians(np.zeros(4), 0.0)
A_exact = np.array([[0, 1, 0, 0], [0, 0, -m * g / Mc, 0], [0, 0, 0, 1], [0, 0, (Mc + m) * g / (Mc * l), 0]])
print("upright A:\n", np.round(A_up, 4), "\nB:", np.round(B_up.ravel(), 4))
print(f"largest difference from the analytic Jacobian: {np.abs(A_up - A_exact).max():.1e}")
print("eigenvalues upright:", np.round(np.linalg.eigvals(A_up), 4))
A_down, _ = jacobians(np.array([0, 0, math.pi, 0]), 0.0)
print("eigenvalues hanging:", np.round(np.linalg.eigvals(A_down), 4))
lam = max(np.linalg.eigvals(A_up).real)
print(f"upright: angle doubles every {math.log(2) / lam:.3f} s;  hanging: swings with period {2 * math.pi / lam:.3f} s\n")
rows = []
for deg in (2, 10, 30):
    x0 = np.array([0, 0, math.radians(deg), 0])
    xs, _ = rk4(x0, lambda x: 0.0, 0.3, stop_angle=10)
    lin = linalg.expm(A_up * 0.3) @ x0
    rows.append({"released from (deg)": deg, "nonlinear angle at 0.3 s": round(math.degrees(xs[-1][2]), 2),
                 "linear angle at 0.3 s": round(math.degrees(lin[2]), 2), "linear error %": round(100 * (lin[2] - xs[-1][2]) / xs[-1][2], 1)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
upright A:
 [[ 0.     1.     0.     0.   ]
 [ 0.     0.    -1.962  0.   ]
 [ 0.     0.     0.     1.   ]
 [ 0.     0.    23.544  0.   ]]
B: [ 0.  1.  0. -2.]
largest difference from the analytic Jacobian: 8.6e-12
eigenvalues upright: [ 0.      0.      4.8522 -4.8522]
eigenvalues hanging: [0.+0.j     0.+0.j     0.+4.8522j 0.-4.8522j]
upright: angle doubles every 0.143 s;  hanging: swings with period 1.295 s

 released from (deg)  nonlinear angle at 0.3 s  linear angle at 0.3 s  linear error %
                   2                      4.52                   4.52             0.1
                  10                     22.31                  22.60             1.3
                  30                     61.90                  67.81             9.6
```

The numerical Jacobian matches the analytic one to about 10⁻¹¹. The upright equilibrium has eigenvalues ±4.85 and two zeros: the positive eigenvalue is the falling mode, and the angle grows by a factor of e every 0.21 s, doubling every 0.14 s, which is why balancing needs quick reactions. The zeros belong to the cart, which can sit anywhere and drift at any constant speed. Hanging down, the same numbers turn into ±4.85i, a swing with period 1.30 s, the natural pendulum. Released from 2°, the linear model predicts the angle 0.3 s later to within 0.1%. From 10° it overshoots by 1.3%, and from 30° by almost 10% (68° predicted against 62°), because sin θ grows more slowly than θ and the real pendulum's push towards falling is weaker than the linear model claims. A controller designed on the linear model must therefore keep the angle small, or be tested on the nonlinear one.

## 5. Pole placement: balancing the pendulum

With the whole state available, the controller can be u = −Kx, a weighted sum of every state. The closed loop is ẋ = (A − BK)x, so its poles are the eigenvalues of A − BK, and for a system that is **controllable**, which the next lesson defines, K can be chosen to put those eigenvalues anywhere. This is **pole placement**: pick the poles from the step-response rules of the earlier lessons, and solve for the gains. SciPy's place_poles does the solving. Faster poles mean larger gains and more force; the linear model says nothing about whether the force is available or whether the angle stays small enough for the linearisation to hold, so the design is checked on the nonlinear model.

::: math
\[ u = -Kx, \qquad \dot x = (A - BK)x, \qquad \operatorname{eig}(A - BK) = \{p_1, \dots, p_n\} \text{ chosen} \]
In code: place the upright pendulum's poles at {−2, −2.5, −3, −3.5} (gentle) and at {−4, −5, −6, −7} (fast); run each controller on the nonlinear model from initial angles between 10° and 60°, recording whether it recovers, how far the cart travels and the largest force; then repeat from 30° with the force limited to 10 N.
:::

Predict before running: the fast controller reacts more strongly. Will it recover from larger angles than the gentle one?

```python type
designs = {"gentle {-2,-2.5,-3,-3.5}": [-2, -2.5, -3, -3.5], "fast {-4,-5,-6,-7}": [-4, -5, -6, -7]}
rows = []
fig, ax = plt.subplots(figsize=(7, 3))
for name, poles in designs.items():
    K = signal.place_poles(A_up, B_up, poles).gain_matrix.ravel()
    print(f"{name}: K = {np.round(K, 2)}, closed-loop eigenvalues {np.round(np.sort(np.linalg.eigvals(A_up - B_up @ K[None, :]).real), 3)}")
    for deg, limit in [(10, None), (30, None), (45, None), (55, None), (60, None), (30, 10.0)]:
        clip = (lambda u: u) if limit is None else (lambda u, L_=limit: max(-L_, min(L_, u)))
        xs, us = rk4([0, 0, math.radians(deg), 0], lambda x: clip(float(-K @ x)), 8.0)
        recovered = len(us) == int(round(8.0 / 0.005)) and abs(xs[-1][2]) < 0.01
        rows.append({"design": name.split()[0], "start (deg)": deg, "force limit": limit if limit else "none", "recovered": recovered,
                     "max cart travel (m)": round(np.abs(xs[:, 0]).max(), 2), "max |force| (N)": round(np.abs(us).max(), 1)})
        if deg == 30 and limit is None:
            ax.plot(np.arange(len(xs)) * 0.005, np.degrees(xs[:, 2]), label=f"{name.split()[0]}, from 30 deg")
print(pd.DataFrame(rows).to_string(index=False))
ax.set_xlabel("t (s)"); ax.set_ylabel("angle (deg)"); ax.legend(); ax.set_title("nonlinear pendulum under state feedback"); plt.show()
```

```output
gentle {-2,-2.5,-3,-3.5}: K = [ -2.68  -4.06 -35.48  -7.53], closed-loop eigenvalues [-3.5 -3.  -2.5 -2. ]
fast {-4,-5,-6,-7}: K = [ -42.81  -32.52 -122.68  -27.26], closed-loop eigenvalues [-7. -6. -5. -4.]
design  start (deg) force limit  recovered  max cart travel (m)  max |force| (N)
gentle           10        none       True                 0.31              6.2
gentle           30        none       True                 1.07             18.6
gentle           45        none       True                 1.95             27.9
gentle           55        none       True                 2.87             34.1
gentle           60        none      False                 3.51             59.9
gentle           30        10.0       True                 1.39             10.0
  fast           10        none       True                 0.17             21.4
  fast           30        none       True                 0.63             64.2
  fast           45        none      False                 1.34           1737.5
  fast           55        none      False                 1.85            394.8
  fast           60        none      False                 2.16            203.9
  fast           30        10.0      False                 1.61             10.0
```

Both designs place the closed-loop eigenvalues exactly where they were asked to go, and both catch the pendulum from small angles. The surprise is in the larger ones. The gentle design recovers from up to 55° and fails at 60°, while the fast design, with gains several times larger, already fails at 45°, where it demands over 1700 N: its larger force accelerates the cart so hard that the reaction throws the pendulum past the point where the linear model is any guide. With a 10 N force limit, the gentle design still recovers from 30°, travelling further along the track, while the fast design saturates and loses the pendulum. Fast poles look good on paper but demand forces the plant cannot supply and move the state out of the region where the linearisation holds. The next lesson asks when pole placement is possible at all, controllability, and when the full state can be reconstructed from the few quantities actually measured, observability.

## Reference: state-space models

- ẋ = Ax + Bu, y = Cx + Du; H(s) = C(sI − A)⁻¹B + D; poles = eigenvalues of A; a change of variables T leaves H unchanged.
- Exact zero-order-hold discretisation: expm([[A, B], [0, 0]]dt) = [[Ad, Bd], [0, I]]; Euler's multiplier 1 + λdt is unstable for dt > 2/|λ|.
- Multiple inputs and outputs: G(0) = −CA⁻¹B + D; relative gain array Λ = G(0) ∘ (G(0)⁻¹)ᵀ; large λ₁₁ or ill-conditioned G(0) means strong interaction.
- Linearisation: A = ∂f/∂x, B = ∂f/∂u at an equilibrium; central differences estimate them; valid only near the equilibrium.
- Pole placement: u = −Kx puts eig(A − BK) where chosen; check force limits and the nonlinear model.

As a transfer task, add a force limit of 5 N to the cart–pendulum and search for the pole set, all poles real and equal, that recovers from the largest initial angle; then plot the largest recoverable angle against the pole position. The next lesson is controllability and observability.
