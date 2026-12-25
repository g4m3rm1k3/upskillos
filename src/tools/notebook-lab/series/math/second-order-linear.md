# Second-order linear equations

Newton's second law says force equals mass times acceleration, and acceleration is a second derivative. A mass on a spring, a swinging pendulum at small angles, the charge in a circuit with an inductor, the sway of a tall building and the bending of a beam all lead to equations involving y″. The most important family is the **second-order linear equation with constant coefficients**, y″ + by′ + cy = f(t). It has a complete theory: guess an exponential, solve a quadratic, and the quadratic's roots tell you whether the system grows, decays or oscillates, how fast, and at what frequency.

[Linear first-order equations](#/notebook-lab?lesson=math-linear-first-order) had one exponential and one starting value. Second-order equations need two of each. This lesson builds the solution from the **characteristic equation**, handles complex roots with Euler's formula, finds the extra solution needed when the roots coincide, adds a forcing term with the method of undetermined coefficients, and connects everything to matrices, where the characteristic roots reappear as eigenvalues. The next two lessons, on damping and forced oscillation, use these tools on real vibrating systems.

Prerequisites: [linear first-order equations](#/notebook-lab?lesson=math-linear-first-order), [complex numbers](#/notebook-lab?lesson=math-complex-numbers) and [eigenvalues](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. Guess an exponential

Try y = e^{λt} in y″ + by′ + cy = 0. Each derivative brings down a factor λ, so the equation becomes (λ² + bλ + c)e^{λt} = 0. An exponential is never zero, so y = e^{λt} is a solution exactly when λ² + bλ + c = 0, the **characteristic equation**. A quadratic usually has two roots λ₁ and λ₂, giving two solutions, and because the equation is linear, any combination y = C₁e^{λ₁t} + C₂e^{λ₂t} is also a solution. This is the **superposition principle**.

Two constants need two conditions, typically the starting position y(0) and velocity y′(0). They give two linear equations: C₁ + C₂ = y(0) and λ₁C₁ + λ₂C₂ = y′(0). This has a unique solution whenever λ₁ ≠ λ₂, which is why a second-order equation needs exactly two pieces of starting information. For numerical solvers, the equation is rewritten as a first-order system for (y, v) with v = y′: y′ = v and v′ = −bv − cy.

::: math
\[ y'' + by' + cy = 0, \quad y = e^{\lambda t} \Rightarrow \lambda^2 + b\lambda + c = 0, \qquad y = C_1e^{\lambda_1 t} + C_2e^{\lambda_2 t}, \qquad \begin{pmatrix}1 & 1\\ \lambda_1 & \lambda_2\end{pmatrix}\begin{pmatrix}C_1\\ C_2\end{pmatrix} = \begin{pmatrix}y(0)\\ y'(0)\end{pmatrix} \]
In code: for y″ − y′ − 6y = 0 with y(0) = 1, y′(0) = 0, find the roots with `np.roots`, solve for C₁ and C₂, check against `sp.dsolve`, and compare with `solve_ivp` on the first-order system at t = 1.
:::

Predict before running: the roots are 3 and −2. Which part of the solution decides its size at t = 1?

```python type
import math, cmath
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.linalg import expm

b, c = -1.0, -6.0
lam = np.sort(np.roots([1, b, c]))[::-1]
C1, C2 = np.linalg.solve([[1, 1], lam], [1.0, 0.0])
print(f"roots {lam}, C1 = {C1:.4f}, C2 = {C2:.4f}")
t = sp.symbols("t")
yf = sp.Function("y")
print("dsolve:", sp.dsolve(yf(t).diff(t, 2) - yf(t).diff(t) - 6 * yf(t), yf(t), ics={yf(0): 1, yf(t).diff(t).subs(t, 0): 0}).rhs)
formula = lambda tt: C1 * np.exp(lam[0] * tt) + C2 * np.exp(lam[1] * tt)
num = solve_ivp(lambda tt, s: [s[1], -b * s[1] - c * s[0]], (0, 1), [1.0, 0.0], rtol=1e-12, atol=1e-12).y[0][-1]
print(f"y(1): formula {formula(1.0):.10f}, solve_ivp {num:.10f}")
print(f"at t = 1: growing part {C1 * math.exp(3):.4f}, decaying part {C2 * math.exp(-2):.4f}")
```

```output
roots [ 3. -2.], C1 = 0.4000, C2 = 0.6000
dsolve: 2*exp(3*t)/5 + 3*exp(-2*t)/5
y(1): formula 8.1154159392, solve_ivp 8.1154159392
at t = 1: growing part 8.0342, decaying part 0.0812
```

The roots are 3 and −2, the constants 2/5 and 3/5, so y = (2/5)e^{3t} + (3/5)e^{−2t}, which is exactly what `dsolve` returns. The formula and the numerical solver agree to ten digits. At t = 1 the growing part, about 8.03, dwarfs the decaying part, about 0.08: one positive root is enough to make the whole solution blow up, whatever the starting values (unless C₁ happens to be exactly zero).

::: challenge Characteristic roots [easy]
Write `char_roots(b, c)` returning the two roots of λ² + bλ + c = 0 as complex numbers, the one with the + sign first: (−b ± √(b² − 4c))/2.
```python starter
def char_roots(b, c):
    d = math.sqrt(b * b - 4 * c)
    return (-b + d) / 2, (-b - d) / 2
```
```python solution
def char_roots(b, c):
    d = cmath.sqrt(b * b - 4 * c)
    return (-b + d) / 2, (-b - d) / 2
```
```python test
_r = char_roots(-1, -6)
assert abs(_r[0] - 3) < 1e-12 and abs(_r[1] + 2) < 1e-12, "y'' - y' - 6y = 0 has roots 3 and -2."
_r2 = char_roots(2, 5)
assert abs(_r2[0] - complex(-1, 2)) < 1e-12 and abs(_r2[1] - complex(-1, -2)) < 1e-12, "y'' + 2y' + 5y = 0 has complex roots -1 +- 2i."
_r3 = char_roots(0, 9)
assert abs(_r3[0] - 3j) < 1e-12, "y'' + 9y = 0: pure oscillation at frequency 3."
"SUCCESS: You found characteristic roots, real or complex."
```
Hint: `math.sqrt` refuses negative numbers; `cmath.sqrt` returns an imaginary result instead.
:::

## 2. Complex roots mean oscillation

For y″ + 2y′ + 5y = 0 the roots are −1 ± 2i. The solution e^{(−1+2i)t} is complex, but Euler's formula e^{iθ} = cos θ + i sin θ splits it: e^{(−1+2i)t} = e^{−t}(cos 2t + i sin 2t). Because the equation has real coefficients, the real and imaginary parts are each real solutions, so the general solution is y = e^{−t}(A cos 2t + B sin 2t). The real part of the root, −1, sets the decay rate of the envelope; the imaginary part, 2, sets the angular frequency of the oscillation.

So the position of the roots in the complex plane tells the whole story: roots to the left of the imaginary axis decay, roots to the right grow, roots on the axis oscillate forever, and the further from the real axis, the faster the oscillation. A combination A cos ωt + B sin ωt can always be written as R cos(ωt − φ) with R = √(A² + B²), which is how engineers quote an amplitude and a phase.

::: math
\[ \lambda = \alpha \pm i\omega \;\Rightarrow\; y = e^{\alpha t}(A\cos\omega t + B\sin\omega t) = R\,e^{\alpha t}\cos(\omega t - \varphi), \quad R = \sqrt{A^2 + B^2},\ \varphi = \operatorname{atan2}(B, A) \]
In code: check symbolically that the real part of e^{(−1+2i)t} solves y″ + 2y′ + 5y = 0, solve with y(0) = 2, y′(0) = 0, convert to amplitude-phase form, and compare with `solve_ivp`; then find the times of the first three peaks.
:::

Predict before running: the oscillation has angular frequency 2. How far apart are successive peaks in time?

```python type
tr = sp.symbols("t", real=True)
z = sp.exp((-1 + 2 * sp.I) * tr)
re_part = sp.re(sp.expand_complex(z))
print("real part:", re_part, "; residual:", sp.simplify(sp.diff(re_part, tr, 2) + 2 * sp.diff(re_part, tr) + 5 * re_part))
alpha, w = -1.0, 2.0
A = 2.0
B = (0.0 - alpha * A) / w
R, phi = math.hypot(A, B), math.atan2(B, A)
print(f"A = {A}, B = {B}; amplitude R = {R:.4f}, phase {phi:.4f} rad")
ts = np.linspace(0, 10, 100001)
y_formula = R * np.exp(alpha * ts) * np.cos(w * ts - phi)
num = solve_ivp(lambda tt, s: [s[1], -2 * s[1] - 5 * s[0]], (0, 10), [2.0, 0.0], t_eval=ts, rtol=1e-12, atol=1e-12).y[0]
print(f"largest difference from solve_ivp: {np.abs(y_formula - num).max():.2e}")
peaks = ts[1:-1][(num[1:-1] > num[:-2]) & (num[1:-1] > num[2:]) & (num[1:-1] > 0)]
print("first peaks at t =", np.round(peaks[:3], 4), "; spacing", np.round(np.diff(peaks[:3]), 4), "; 2 pi / omega =", round(2 * math.pi / w, 4))
plt.plot(ts, num, label="y"); plt.plot(ts, R * np.exp(alpha * ts), "k:", label="envelope"); plt.plot(ts, -R * np.exp(alpha * ts), "k:"); plt.legend(); plt.show()
```

```output
real part: exp(-t)*cos(2*t) ; residual: 0
A = 2.0, B = 1.0; amplitude R = 2.2361, phase 0.4636 rad
largest difference from solve_ivp: 5.98e-13
first peaks at t = [3.1416 6.2832 9.4248] ; spacing [3.1416 3.1416] ; 2 pi / omega = 3.1416
```

The real part e^{−t}cos 2t leaves a residual of exactly zero. With y(0) = 2 and y′(0) = 0 the constants are A = 2 and B = 1, so the amplitude is √5 ≈ 2.236 with phase 0.4636 radians, and the formula matches the numerical solution to around 10⁻¹² or better. The peaks are spaced exactly 2π/ω = π ≈ 3.1416 apart, inside an envelope that shrinks by a factor e^{−π} ≈ 0.043 each period.

## 3. Repeated roots and the extra t

For y″ + 4y′ + 4y = 0 the characteristic equation (λ + 2)² = 0 has a single root, −2. That gives only one solution, e^{−2t}, but two starting conditions need two. The second solution is te^{−2t}, which can be checked by substitution, or discovered by a limit: when the roots λ₁ and λ₂ are distinct, (e^{λ₁t} − e^{λ₂t})/(λ₁ − λ₂) is a solution, and as λ₂ → λ₁ this difference quotient becomes the derivative of e^{λt} with respect to λ, which is te^{λt}.

Repeated roots sit at the boundary between oscillation and plain decay, the case called **critical damping** in the next lesson. The factor t also explains why the solution can rise before it decays: te^{−2t} grows at first, peaks at t = 1/2 and only then falls away.

::: math
\[ \lambda_1 = \lambda_2 = \lambda \;\Rightarrow\; y = (C_1 + C_2 t)e^{\lambda t}, \qquad \lim_{\lambda_2 \to \lambda_1} \frac{e^{\lambda_1 t} - e^{\lambda_2 t}}{\lambda_1 - \lambda_2} = t\,e^{\lambda_1 t} \]
In code: check te^{−2t} by substitution, watch the difference quotient approach it as the second root moves towards −2, and solve y(0) = 0, y′(0) = 1 to find the peak.
:::

Predict before running: with roots −2 and −2 + δ, how small must δ be for the difference quotient at t = 1 to match te^{−2t} to six digits?

```python type
y2 = t * sp.exp(-2 * t)
print("residual for t e^(-2t):", sp.simplify(sp.diff(y2, t, 2) + 4 * sp.diff(y2, t) + 4 * y2))
target = 1.0 * math.exp(-2.0)
for d in (0.5, 0.1, 0.01, 0.001, 1e-4):
    quotient = (math.exp(-2.0 * 1.0) - math.exp((-2.0 + d) * 1.0)) / (-2.0 - (-2.0 + d))
    print(f"delta = {d:7.4f}: quotient {quotient:.8f}, t e^(-2t) = {target:.8f}, difference {abs(quotient - target):.1e}")
peak_t = sp.solve(sp.diff(y2, t), t)[0]
print(f"y = t e^(-2t) (y(0) = 0, y'(0) = 1) peaks at t = {peak_t}, height {float(y2.subs(t, peak_t)):.4f}")
```

```output
residual for t e^(-2t): 0
delta =  0.5000: quotient 0.17558975, t e^(-2t) = 0.13533528, difference 4.0e-02
delta =  0.1000: quotient 0.14233336, t e^(-2t) = 0.13533528, difference 7.0e-03
delta =  0.0100: quotient 0.13601422, t e^(-2t) = 0.13533528, difference 6.8e-04
delta =  0.0010: quotient 0.13540297, t e^(-2t) = 0.13533528, difference 6.8e-05
delta =  0.0001: quotient 0.13534205, t e^(-2t) = 0.13533528, difference 6.8e-06
y = t e^(-2t) (y(0) = 0, y'(0) = 1) peaks at t = 1/2, height 0.1839
```

Substituting te^{−2t} leaves zero, so it is a genuine second solution. The difference quotient approaches it with an error roughly proportional to δ: about 0.04 at δ = 0.5 and about 7 × 10⁻⁶ at δ = 10⁻⁴, so six-digit agreement needs δ around 10⁻⁵. The solution starting at 0 with velocity 1 rises to a peak of 1/(2e) ≈ 0.1839 at t = 1/2 before decaying.

## 4. Forcing and undetermined coefficients

With a forcing term, y″ + by′ + cy = f(t), the structure from the first-order lesson returns: the general solution is a particular solution plus the general solution of the unforced equation. For common forcing functions, such as polynomials, exponentials, sines and cosines, a particular solution has the same form as f with unknown coefficients. For f = cos ωt, try y_p = A cos ωt + B sin ωt; substituting and matching the cos and sin terms gives two linear equations for A and B. This is the **method of undetermined coefficients**.

If the unforced equation has negative real roots, its part decays and y_p is what remains: the steady response, at the same frequency as the forcing but with a different amplitude and phase. The guess fails only when f itself solves the unforced equation, for instance f = e^{−t} when −1 is a root; then the guess must be multiplied by t, the same extra factor as for repeated roots. When this happens with an undamped oscillation, the t factor makes the amplitude grow without limit: resonance, studied in the lesson after next.

::: math
\[ y'' + by' + cy = \cos\omega t, \quad y_p = A\cos\omega t + B\sin\omega t: \qquad \begin{pmatrix} c - \omega^2 & b\omega \\ -b\omega & c - \omega^2 \end{pmatrix}\begin{pmatrix}A\\ B\end{pmatrix} = \begin{pmatrix}1\\ 0\end{pmatrix} \]
In code: for y″ + 3y′ + 2y = 10 cos t, find A and B by solving the 2 × 2 system and with SymPy, then simulate from rest and measure how quickly the solution settles onto y_p.
:::

Predict before running: the unforced roots are −1 and −2. By t = 10, how far is the solution from the particular solution?

```python type
bb, cc, w_f, F = 3.0, 2.0, 1.0, 10.0
A_p, B_p = np.linalg.solve([[cc - w_f ** 2, bb * w_f], [-bb * w_f, cc - w_f ** 2]], [F, 0.0])
print(f"A = {A_p:.4f}, B = {B_p:.4f}; amplitude {math.hypot(A_p, B_p):.4f}")
As, Bs = sp.symbols("A B")
yp = As * sp.cos(t) + Bs * sp.sin(t)
resid = sp.expand(sp.diff(yp, t, 2) + 3 * sp.diff(yp, t) + 2 * yp - 10 * sp.cos(t))
print("SymPy:", sp.solve([resid.coeff(sp.cos(t)), resid.coeff(sp.sin(t))], [As, Bs]))
ts = np.linspace(0, 10, 1001)
sol = solve_ivp(lambda tt, s: [s[1], F * math.cos(w_f * tt) - bb * s[1] - cc * s[0]], (0, 10), [0.0, 0.0], t_eval=ts, rtol=1e-11, atol=1e-12)
gap = np.abs(sol.y[0] - (A_p * np.cos(ts) + B_p * np.sin(ts)))
for tt in (0, 2, 5, 10):
    print(f"t = {tt:2d}: |y - y_p| = {gap[tt * 100]:.2e}")
```

```output
A = 1.0000, B = 3.0000; amplitude 3.1623
SymPy: {A: 1, B: 3}
t =  0: |y - y_p| = 1.00e+00
t =  2: |y - y_p| = 6.03e-01
t =  5: |y - y_p| = 3.35e-02
t = 10: |y - y_p| = 2.27e-04
```

The 2 × 2 system gives A = 1 and B = 3, which SymPy confirms, so the steady response is cos t + 3 sin t, with amplitude √10 ≈ 3.16. Starting from rest, the solution differs from y_p by 1 at t = 0 (the particular solution starts at 1), and the gap shrinks like the slower homogeneous solution e^{−t}: about 0.60 at t = 2, 0.034 at t = 5 and about 2.3 × 10⁻⁴ at t = 10.

::: challenge Steady response to a cosine [medium]
Write `steady_cos(b, c, w)` returning `(A, B)` such that A cos ωt + B sin ωt is a particular solution of y″ + by′ + cy = cos ωt.
```python starter
def steady_cos(b, c, w):
    return 1 / c, 0.0
```
```python solution
def steady_cos(b, c, w):
    k = c - w * w
    det = k * k + (b * w) ** 2
    return k / det, b * w / det
```
```python test
_A, _B = steady_cos(3, 2, 1)
assert abs(_A - 0.1) < 1e-12 and abs(_B - 0.3) < 1e-12, "y'' + 3y' + 2y = cos t has y_p = 0.1 cos t + 0.3 sin t."
_A2, _B2 = steady_cos(0, 4, 1)
assert abs(_A2 - 1 / 3) < 1e-12 and abs(_B2) < 1e-12, "With no damping, y'' + 4y = cos t has y_p = cos(t)/3."
_A3, _B3 = steady_cos(0.1, 1, 1)
assert abs(_A3) < 1e-12 and abs(_B3 - 10) < 1e-9, "Driving at the natural frequency: the response is a large sine, 90 degrees behind."
"SUCCESS: You found the steady response by undetermined coefficients."
```
Hint: With k = c − ω², the equations are kA + bωB = 1 and −bωA + kB = 0. Solve the 2 × 2 system by hand or with Cramer's rule.
:::

## 5. The matrix view: roots are eigenvalues

Writing y″ + by′ + cy = 0 as a system for the state s = (y, y′) gives s′ = Ms with M = [[0, 1], [−c, −b]]. The characteristic polynomial of this matrix is det(M − λI) = λ² + bλ + c, the same quadratic as before. So the characteristic roots are the **eigenvalues** of M, and the solution is s(t) = e^{Mt}s(0), where e^{Mt} is the **matrix exponential**, defined by the same power series as the ordinary exponential.

This view generalises. A third-order equation becomes a 3 × 3 system; several coupled masses become one large system; and in every case the eigenvalues decide stability: all with negative real part means everything decays. Numerical solvers like `solve_ivp` work with exactly this first-order form, which is why every higher-order equation must first be rewritten as a system.

::: math
\[ \frac{d}{dt}\begin{pmatrix}y\\ y'\end{pmatrix} = \underbrace{\begin{pmatrix}0 & 1\\ -c & -b\end{pmatrix}}_{M}\begin{pmatrix}y\\ y'\end{pmatrix}, \qquad \det(M - \lambda I) = \lambda^2 + b\lambda + c, \qquad s(t) = e^{Mt}s(0) \]
In code: for y″ + 2y′ + 5y = 0, compare the eigenvalues of M with the characteristic roots, compute s(2) with `expm` and compare with the formula from section 2, then check that the eigenvalues of a third-order equation y‴ + 6y″ + 11y′ + 6y = 0 are its characteristic roots.
:::

Predict before running: the third-order characteristic polynomial factors as (λ + 1)(λ + 2)(λ + 3). Does every solution decay?

```python type
M = np.array([[0.0, 1.0], [-5.0, -2.0]])
print("eigenvalues of M:", np.round(np.linalg.eigvals(M), 10), "; characteristic roots:", np.round(np.roots([1, 2, 5]), 10))
s2 = expm(M * 2.0) @ np.array([2.0, 0.0])
print(f"expm: y(2) = {s2[0]:.10f}, y'(2) = {s2[1]:.10f}; formula y(2) = {R * math.exp(-2) * math.cos(4 - phi):.10f}")
M3 = np.array([[0, 1, 0], [0, 0, 1], [-6, -11, -6]], dtype=float)
print("third order: eigenvalues", np.round(np.sort(np.linalg.eigvals(M3).real), 10), "; roots", np.round(np.sort(np.roots([1, 6, 11, 6])), 10))
print("state norm at t = 0, 2, 5 from (1, 0, 0):", [round(float(np.linalg.norm(expm(M3 * tt) @ [1.0, 0, 0])), 6) for tt in (0, 2, 5)])
```

```output
eigenvalues of M: [-1.+2.j -1.-2.j] ; characteristic roots: [-1.+2.j -1.-2.j]
expm: y(2) = -0.2793441692, y'(2) = 0.5121104003; formula y(2) = -0.2793441692
third order: eigenvalues [-3. -2. -1.] ; roots [-3. -2. -1.]
state norm at t = 0, 2, 5 from (1, 0, 0): [1.0, 0.510504, 0.034464]
```

The eigenvalues of M are −1 ± 2i, exactly the characteristic roots, and the matrix exponential reproduces y(2) from the amplitude-phase formula to ten digits. The third-order equation's companion matrix has eigenvalues −3, −2 and −1, its characteristic roots, all negative, so every solution decays; the size of the state falls from 1 to about 0.51 at t = 2 and about 0.034 at t = 5, at the rate set by the slowest eigenvalue, −1.

::: challenge Fitting the starting conditions [medium]
Write `solve_distinct(b, c, y0, v0)` for the case of two distinct real characteristic roots: return a function `y(t)` giving the solution of y″ + by′ + cy = 0 with y(0) = y0 and y′(0) = v0.
```python starter
def solve_distinct(b, c, y0, v0):
    l1 = (-b + math.sqrt(b * b - 4 * c)) / 2
    return lambda t: y0 * math.exp(l1 * t)
```
```python solution
def solve_distinct(b, c, y0, v0):
    d = math.sqrt(b * b - 4 * c)
    l1, l2 = (-b + d) / 2, (-b - d) / 2
    C1 = (v0 - l2 * y0) / (l1 - l2)
    C2 = y0 - C1
    return lambda t: C1 * math.exp(l1 * t) + C2 * math.exp(l2 * t)
```
```python test
_y = solve_distinct(-1, -6, 1, 0)
assert abs(_y(1) - (0.4 * math.exp(3) + 0.6 * math.exp(-2))) < 1e-9, "The example from section 1."
_y2 = solve_distinct(3, 2, 0, 1)
assert abs(_y2(0)) < 1e-12 and abs(_y2(1) - (math.exp(-1) - math.exp(-2))) < 1e-12, "Starting at 0 with velocity 1: e^-t - e^-2t."
_num = solve_ivp(lambda t, s: [s[1], -5 * s[1] - 4 * s[0]], (0, 2), [2.0, -3.0], rtol=1e-12, atol=1e-12).y[0][-1]
assert abs(solve_distinct(5, 4, 2, -3)(2) - _num) < 1e-8, "Matches the numerical solution."
"SUCCESS: You matched a solution to its starting position and velocity."
```
Hint: Solve C₁ + C₂ = y0 and λ₁C₁ + λ₂C₂ = v0: subtracting λ₂ times the first from the second gives C₁ = (v0 − λ₂y0)/(λ₁ − λ₂).
:::

## Reference: second-order linear equations

- y″ + by′ + cy = 0: try e^{λt}, solve λ² + bλ + c = 0; y = C₁e^{λ₁t} + C₂e^{λ₂t}, constants from y(0) and y′(0).
- Complex roots α ± iω: y = e^{αt}(A cos ωt + B sin ωt) = Re^{αt}cos(ωt − φ); α sets decay, ω the frequency.
- Repeated root λ: y = (C₁ + C₂t)e^{λt}.
- Forced: y = y_p + homogeneous; for cos ωt try A cos ωt + B sin ωt; multiply by t if the forcing solves the unforced equation.
- As a system s′ = Ms with M = [[0, 1], [−c, −b]]: eigenvalues are the characteristic roots, s(t) = e^{Mt}s(0).

As a transfer task, a 2 kg mass hangs on a spring of stiffness 50 N/m with a damper of 4 N·s/m, so 2y″ + 4y′ + 50y = 0. Divide by the mass, find the characteristic roots, and give the oscillation's period and how long the amplitude takes to halve. Start it 0.1 m below equilibrium at rest, write y(t) in amplitude-phase form, and check with `solve_ivp`. The next lesson studies damping, the real part of those roots, in detail.
