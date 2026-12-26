# Partial derivatives in depth

A partial derivative measures how a function of several variables changes when one input moves and the others are held fixed. [Partial derivatives and the gradient](#/notebook-lab?lesson=math-partial-derivatives-and-the-gradient) introduced the idea and used it for gradients, heat flow and error propagation. This lesson looks harder at what "the others held fixed" means and at what partial derivatives can and cannot tell us.

The phrase hides a choice. ∂T/∂P for a gas depends on whether the volume or the number of molecules is held fixed, and the same function written in different coordinates has different partial derivatives with respect to the "same" variable. Partial derivatives obey identities that look wrong at first sight, such as a chain of three of them whose product is −1, not +1. Second partial derivatives in different orders agree for almost every function anyone meets, but not for all. A function can have both partial derivatives at a point without being differentiable there. And equations relating partial derivatives, **partial differential equations**, describe heat, waves and diffusion, which can be simulated with nothing more than finite differences.

Prerequisites: [partial derivatives and the gradient](#/notebook-lab?lesson=math-partial-derivatives-and-the-gradient), [surfaces and contour plots](#/notebook-lab?lesson=math-surfaces-and-contours) and [higher derivatives](#/notebook-lab?lesson=math-higher-derivatives). Run the demos in order: the first one imports the libraries the rest use.

## 1. What is held fixed matters

A partial derivative is only defined relative to a complete set of independent variables. Take f = x² + y². In (x, y) coordinates, ∂f/∂x = 2x, holding y fixed. Now describe the plane with coordinates x and u = x + y. The same function is f = x² + (u − x)², and its partial derivative with respect to x *holding u fixed* is 2x − 2(u − x) = 4x − 2u = 2x − 2y. Same function, same point, same symbol x, but a different number, because moving x with u fixed means moving along a different direction (y decreases as x increases).

Thermodynamics makes the choice explicit with subscripts, (∂P/∂T)_V, and has a famous identity for any three quantities linked by one equation F(P, V, T) = 0: the **cyclic** or **triple product rule**, (∂P/∂V)_T (∂V/∂T)_P (∂T/∂P)_V = −1. Naively cancelling the ∂'s suggests +1. The demo checks both facts numerically for a van der Waals gas.

::: math
\[ \Big(\frac{\partial f}{\partial x}\Big)_y = 2x, \quad \Big(\frac{\partial f}{\partial x}\Big)_u = 2x - 2y; \qquad \Big(\frac{\partial P}{\partial V}\Big)_T\Big(\frac{\partial V}{\partial T}\Big)_P\Big(\frac{\partial T}{\partial P}\Big)_V = -1 \]
In code: central differences for f in both coordinate systems at (1, 2); for the van der Waals equation P = RT/(V − b) − a/V² for CO₂ (a = 0.364, b = 4.27 × 10⁻⁵ in SI units, one mole), compute each partial by central differences, solving for V by root finding when V is the dependent variable, and multiply them.
:::

Predict before running: what is (∂f/∂x) holding u fixed at the point x = 1, y = 2?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

def central(fun, x, h):
    return (fun(x + h) - fun(x - h)) / (2 * h)
x0, y0 = 1.0, 2.0
u0 = x0 + y0
f_xy = lambda x, y: x ** 2 + y ** 2
f_xu = lambda x, u: x ** 2 + (u - x) ** 2
print(f"(df/dx) holding y fixed: {central(lambda x: f_xy(x, y0), x0, 1e-5):.6f}")
print(f"(df/dx) holding u = x + y fixed: {central(lambda x: f_xu(x, u0), x0, 1e-5):.6f}")

R, a_vdw, b_vdw = 8.314, 0.364, 4.27e-5
def P_of(V, T):
    return R * T / (V - b_vdw) - a_vdw / V ** 2
def T_of(P, V):
    return (P + a_vdw / V ** 2) * (V - b_vdw) / R
def V_of(P, T):
    return optimize.brentq(lambda V: P_of(V, T) - P, 1.2 * b_vdw, 1.0)
T0, V0 = 300.0, 1e-3
P0 = P_of(V0, T0)
dP_dV = central(lambda V: P_of(V, T0), V0, 1e-8)
dV_dT = central(lambda T: V_of(P0, T), T0, 1e-3)
dT_dP = central(lambda P: T_of(P, V0), P0, 1.0)
print(f"state: T = {T0} K, V = {V0} m^3, P = {P0:.1f} Pa")
print(f"(dP/dV)_T = {dP_dV:.4e}, (dV/dT)_P = {dV_dT:.4e}, (dT/dP)_V = {dT_dP:.4e}")
print(f"product = {dP_dV * dV_dT * dT_dP:.6f}")
```

```output
(df/dx) holding y fixed: 2.000000
(df/dx) holding u = x + y fixed: -2.000000
state: T = 300.0 K, V = 0.001 m^3, P = 2241452.8 Pa
(dP/dV)_T = -1.9937e+09, (dV/dT)_P = 4.3562e-06, (dT/dP)_V = 1.1514e-04
product = -1.000000
```

Holding y fixed gives 2x = 2, while holding u = x + y fixed gives 2x − 2y = −2: the opposite sign, for the same function at the same point. When x increases with u fixed, y must decrease, and at (1, 2) the drop in y² outweighs the rise in x². For the van der Waals gas, the three partial derivatives have very different sizes and units, yet their product is −1 to about six decimal places. The reason is that each derivative holds a different variable fixed, so they are not fractions that cancel. Moving round the cycle P → V → T → P, the signs work out so that one of the three factors always undoes the others with a reversal.

::: challenge Numerical gradient [easy]
Write `num_grad(f, point, h=1e-6)` returning a NumPy array of the partial derivatives of `f` (a function taking a 1-D array) at `point`, by central differences: for each coordinate i, (f(p + h·eᵢ) − f(p − h·eᵢ)) / 2h.
```python starter
def num_grad(f, point, h=1e-6):
    p = np.asarray(point, float)
    return np.array([(f(p + h) - f(p)) / h] * len(p))
```
```python solution
def num_grad(f, point, h=1e-6):
    p = np.asarray(point, float)
    g = np.zeros_like(p)
    for i in range(len(p)):
        e = np.zeros_like(p)
        e[i] = h
        g[i] = (f(p + e) - f(p - e)) / (2 * h)
    return g
```
```python test
_g = num_grad(lambda v: v[0] ** 2 * v[1] + math.sin(v[2]), [1.0, 3.0, 0.0])
assert np.allclose(_g, [6.0, 1.0, 1.0], atol=1e-6), "Partials of x^2 y + sin z at (1, 3, 0)."
_g2 = num_grad(lambda v: v[0] ** 2 + v[1] ** 2, [x0, y0])
assert np.allclose(_g2, [2.0, 4.0], atol=1e-6), "The bowl's gradient at (1, 2)."
assert num_grad(lambda v: 5.0, [1.0, 2.0]).shape == (2,), "One partial per coordinate."
"SUCCESS: You computed a gradient by central differences."
```
Hint: Perturb one coordinate at a time by ±h using a unit vector scaled by h.
:::

## 2. Mixed partial derivatives

Differentiating twice gives four second partial derivatives in two variables: f_xx, f_yy and the **mixed partials** f_xy (first x, then y) and f_yx. **Clairaut's theorem** (also called Schwarz's) says that if the mixed partials are continuous near a point, they are equal there: the order of differentiation does not matter. This symmetry is why the Hessian matrix of second derivatives is symmetric, and in physics it gives the **Maxwell relations** of thermodynamics.

The continuity condition is not just fine print. The function f(x, y) = xy(x² − y²)/(x² + y²), with f(0, 0) = 0, is smooth everywhere except at the origin, and there its mixed partials are −1 and +1. The demo estimates mixed partials by a nested finite difference and shows the symmetry for a typical function and its failure for this one.

::: math
\[ f_{xy}(x_0, y_0) \approx \frac{f(x_0 + h, y_0 + k) - f(x_0 + h, y_0 - k) - f(x_0 - h, y_0 + k) + f(x_0 - h, y_0 - k)}{4hk}; \qquad f_{xy}(0,0) = \frac{\partial}{\partial y}\Big[\frac{\partial f}{\partial x}(0, y)\Big]_{y=0} \]
In code: for g = e^{xy} sin(x + 2y), compare the analytic f_xy with nested differences in both orders; for the counterexample, compute f_x(0, y) ≈ −y and f_y(x, 0) ≈ x by small differences, then differentiate those to get f_xy(0,0) and f_yx(0,0).
:::

Predict before running: in the counterexample, are f_xy(0, 0) and f_yx(0, 0) equal?

```python type
g = lambda x, y: math.exp(x * y) * math.sin(x + 2 * y)
def g_xy_exact(x, y):
    e, s, c = math.exp(x * y), math.sin(x + 2 * y), math.cos(x + 2 * y)
    return e * (s * (1 + x * y) + c * (2 * y + x) - 2 * s)
xa, ya = 0.4, -0.3
h = 1e-4
d_xy = (g(xa + h, ya + h) - g(xa + h, ya - h) - g(xa - h, ya + h) + g(xa - h, ya - h)) / (4 * h * h)
gx_at = lambda y: central(lambda x: g(x, y), xa, 1e-5)
gy_at = lambda x: central(lambda y: g(x, y), ya, 1e-5)
print(f"g: exact f_xy {g_xy_exact(xa, ya):.6f}; symmetric difference {d_xy:.6f}; d/dy of g_x {central(gx_at, ya, 1e-3):.6f}; d/dx of g_y {central(gy_at, xa, 1e-3):.6f}")

def bad(x, y):
    return 0.0 if x == 0 and y == 0 else x * y * (x ** 2 - y ** 2) / (x ** 2 + y ** 2)
eps = 1e-7
fx_on_y_axis = lambda y: (bad(eps, y) - bad(-eps, y)) / (2 * eps)
fy_on_x_axis = lambda x: (bad(x, eps) - bad(x, -eps)) / (2 * eps)
for yy in (0.1, 0.01):
    print(f"f_x(0, {yy}) = {fx_on_y_axis(yy):.6f};  f_y({yy}, 0) = {fy_on_x_axis(yy):.6f}")
print(f"f_xy(0,0) = d/dy f_x(0,y) = {central(fx_on_y_axis, 0.0, 1e-3):.6f}")
print(f"f_yx(0,0) = d/dx f_y(x,0) = {central(fy_on_x_axis, 0.0, 1e-3):.6f}")
```

```output
g: exact f_xy 0.023500; symmetric difference 0.023500; d/dy of g_x 0.023501; d/dx of g_y 0.023500
f_x(0, 0.1) = -0.100000;  f_y(0.1, 0) = 0.100000
f_x(0, 0.01) = -0.010000;  f_y(0.01, 0) = 0.010000
f_xy(0,0) = d/dy f_x(0,y) = -1.000000
f_yx(0,0) = d/dx f_y(x,0) = 1.000000
```

For the smooth function the mixed partial is the same whichever order the derivatives are taken in, and the symmetric four-point difference agrees with the exact formula. For the counterexample, f_x along the y-axis is −y, whose y-derivative is −1, while f_y along the x-axis is +x, whose x-derivative is +1. The mixed partials at the origin differ, because the second derivatives of this function are not continuous there: near the origin they oscillate with the direction of approach. Clairaut's theorem holds for every function with continuous second derivatives, which includes polynomials, exponentials, sines and every function built from them away from division by zero, so in practice the order can almost always be swapped. But the theorem needs its hypothesis.

## 3. Partial derivatives are not enough for differentiability

A function of one variable with a derivative at a point is automatically continuous there and has a good tangent line. In two variables, having both partial derivatives is much weaker: they only describe the function along two lines through the point. A function is **differentiable** at a point if a single plane approximates it in *every* direction, with an error that shrinks faster than the distance: f(p + v) = f(p) + ∇f · v + o(|v|).

The function f = xy/(x² + y²) from the contour lesson, set to 0 at the origin, has f_x(0, 0) = f_y(0, 0) = 0, since it is identically 0 along both axes, yet it is not even continuous at the origin. A milder example, f = (xy)^(1/3), is continuous, also has zero partials at the origin, but has no tangent plane there. The demo measures the error ratio |f(v) − f(0) − ∇f·v| / |v| as |v| → 0 along a diagonal, which must tend to zero for a differentiable function.

::: math
\[ \text{differentiable at } p \iff \frac{\big|f(p + v) - f(p) - \nabla f(p)\cdot v\big|}{|v|} \to 0 \text{ as } v \to 0 \text{ from every direction} \]
In code: for xy/(x² + y²), (xy)^{1/3} and the smooth x² + 3xy, compute the error ratio along the diagonal direction (1, 1)/√2 for |v| from 10⁻¹ to 10⁻⁶, using the plane with gradient (0, 0), (0, 0) and the true gradient respectively.
:::

Predict before running: for (xy)^(1/3), will the error ratio shrink, stay constant, or grow as |v| shrinks?

```python type
def ratio(f, grad, r, direction=(1 / math.sqrt(2), 1 / math.sqrt(2))):
    vx, vy = r * direction[0], r * direction[1]
    return abs(f(vx, vy) - f(0.0, 0.0) - (grad[0] * vx + grad[1] * vy)) / r
funcs = {
    "xy/(x^2+y^2)": (lambda x, y: 0.0 if x == 0 and y == 0 else x * y / (x ** 2 + y ** 2), (0.0, 0.0)),
    "(xy)^(1/3)": (lambda x, y: np.cbrt(x * y), (0.0, 0.0)),
    "x^2 + 3xy": (lambda x, y: x ** 2 + 3 * x * y, (0.0, 0.0)),
}
rs = [1e-1, 1e-2, 1e-4, 1e-6]
rows = [{"function": name, **{f"|v|={r:g}": ratio(fn, gr, r) for r in rs}} for name, (fn, gr) in funcs.items()]
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.3g}"))
```

```output
    function  |v|=0.1  |v|=0.01  |v|=0.0001  |v|=1e-06
xy/(x^2+y^2)        5        50       5e+03      5e+05
  (xy)^(1/3)     1.71      3.68        17.1       79.4
   x^2 + 3xy      0.2      0.02      0.0002      2e-06
```

For the smooth x² + 3xy, whose gradient at the origin is also (0, 0), the error ratio shrinks in proportion to |v|: the tangent plane z = 0 fits better and better. For xy/(x² + y²) the error stays at ½ divided by |v|, growing without bound, because along the diagonal the function sits at height ½ however close one gets, while the "tangent plane" from the partial derivatives is z = 0. For (xy)^(1/3), the error ratio grows like |v|^(−1/3): the function is continuous, but along the diagonal it rises like |v|^(2/3), steeper than any plane. A useful sufficient condition rescues practice: if the partial derivatives exist and are continuous near the point, the function is differentiable there.

## 4. Elasticities and homogeneous functions

In economics and science, the most informative partial derivatives are often relative ones. The **elasticity** of output Q with respect to input K is (∂Q/∂K)(K/Q), the percentage change in Q per 1% change in K, holding the other inputs fixed. Elasticities are partial derivatives of logarithms: ∂ log Q / ∂ log K. For the **Cobb–Douglas** production function Q = A K^α L^β, the elasticities with respect to capital and labour are simply α and β, whatever the levels of K and L.

A function is **homogeneous of degree k** if scaling every input by t scales the output by tᵏ. **Euler's theorem** says such a function satisfies x ∂f/∂x + y ∂f/∂y = k f. For Cobb–Douglas, k = α + β: if α + β = 1, doubling every input doubles output (constant returns to scale), and the two inputs' marginal products exactly exhaust the output, a result that underlies the theory of factor shares.

::: math
\[ \varepsilon_K = \frac{\partial Q}{\partial K}\frac{K}{Q} = \frac{\partial \log Q}{\partial \log K}; \qquad f(tx, ty) = t^k f(x, y) \implies x f_x + y f_y = k f \]
In code: Q = 2 K^0.3 L^0.6; compute the elasticities by central differences at several (K, L), check Euler's theorem x f_x + y f_y = 0.9 Q, and compute the elasticity of a non-power function Q = 10 − 100/(K L) to see it vary.
:::

Predict before running: will the elasticity with respect to K change between K = 10 and K = 1,000 for the Cobb–Douglas function?

```python type
A_cd, alpha, beta_cd = 2.0, 0.3, 0.6
Q = lambda K, L: A_cd * K ** alpha * L ** beta_cd
rows = []
for K, L in ((10.0, 50.0), (1000.0, 50.0), (200.0, 5.0)):
    QK = central(lambda k: Q(k, L), K, 1e-4 * K)
    QL = central(lambda l: Q(K, l), L, 1e-4 * L)
    rows.append({"K": K, "L": L, "Q": Q(K, L), "elasticity K": QK * K / Q(K, L), "elasticity L": QL * L / Q(K, L), "(K Q_K + L Q_L) / Q": (K * QK + L * QL) / Q(K, L)})
print(pd.DataFrame(rows).round(4).to_string(index=False))
Q2 = lambda K, L: 10 - 100 / (K * L)
for K in (2.0, 10.0, 100.0):
    e = central(lambda k: Q2(k, 10.0), K, 1e-5 * K) * K / Q2(K, 10.0)
    print(f"Q = 10 - 100/(KL), L = 10, K = {K:5}: elasticity w.r.t. K = {e:.4f}")
```

```output
     K    L        Q  elasticity K  elasticity L  (K Q_K + L Q_L) / Q
  10.0 50.0  41.7265           0.3           0.6                  0.9
1000.0 50.0 166.1162           0.3           0.6                  0.9
 200.0  5.0  25.7467           0.3           0.6                  0.9
Q = 10 - 100/(KL), L = 10, K =   2.0: elasticity w.r.t. K = 1.0000
Q = 10 - 100/(KL), L = 10, K =  10.0: elasticity w.r.t. K = 0.1111
Q = 10 - 100/(KL), L = 10, K = 100.0: elasticity w.r.t. K = 0.0101
```

The Cobb–Douglas elasticities are 0.3 and 0.6 at every input combination, from tiny to huge, which is why economists like the form: the exponents are directly interpretable, and a regression of log Q on log K and log L estimates them. Euler's theorem holds exactly, with K·Q_K + L·Q_L = 0.9 Q, the degree of homogeneity; with exponents summing to 0.9 the technology has decreasing returns to scale. The second production function is not a power law, and its elasticity falls from 1 towards 0 as K grows: each further 1% of capital adds less and less in percentage terms, as output saturates at 10.

::: challenge Elasticity [medium]
Write `elasticity(f, point, i, h=1e-6)` returning the elasticity of `f` (a function of a 1-D array) with respect to coordinate i at `point`: the central-difference partial derivative times pointᵢ / f(point), using a relative step h·pointᵢ.
```python starter
def elasticity(f, point, i, h=1e-6):
    p = np.asarray(point, float)
    return float(p[i] / f(p))
```
```python solution
def elasticity(f, point, i, h=1e-6):
    p = np.asarray(point, float)
    step = h * p[i]
    e = np.zeros_like(p)
    e[i] = step
    d = (f(p + e) - f(p - e)) / (2 * step)
    return float(d * p[i] / f(p))
```
```python test
_cd = lambda v: 3.0 * v[0] ** 0.25 * v[1] ** 0.7 * v[2] ** 0.05
assert all(abs(elasticity(_cd, [5.0, 40.0, 2.0], i) - e) < 1e-6 for i, e in enumerate([0.25, 0.7, 0.05])), "Cobb-Douglas exponents."
assert abs(elasticity(lambda v: v[0] + v[1], [1.0, 3.0], 0) - 0.25) < 1e-8, "x/(x+y) for a sum."
assert abs(elasticity(lambda v: 10 - 100 / (v[0] * v[1]), [10.0, 10.0], 0) - 1 / 9) < 1e-6, "The saturating function at K = L = 10."
"SUCCESS: You computed an elasticity as a scaled partial derivative."
```
Hint: Perturb coordinate i by ±h·pointᵢ, divide the difference by 2h·pointᵢ, then multiply by pointᵢ / f(point).
:::

## 5. Partial differential equations: the heat equation

Many physical laws are statements about partial derivatives. The **heat equation** u_t = α u_xx says that the temperature u(x, t) of a rod rises where its profile curves upwards in x (a cold spot between warmer neighbours) and falls where it curves downwards. Replacing u_xx by the central second difference (u_{i+1} − 2u_i + u_{i−1}) / Δx² and u_t by a forward difference gives an **explicit scheme**: each new temperature is the old one plus r (u_{i+1} − 2u_i + u_{i−1}), with r = αΔt/Δx².

The scheme has a catch that the partial derivatives alone do not reveal. It is **stable** only if r ≤ ½. Above that, tiny rounding errors grow by a factor of more than one every step, alternating in sign from point to point, until they swamp the solution. The demo compares the numerical solution with the exact solution u = e^{−απ²t} sin(πx) for a rod with ends held at 0, for r just below and just above ½.

::: math
\[ u_t = \alpha u_{xx}, \qquad u_i^{n+1} = u_i^n + r\big(u_{i+1}^n - 2u_i^n + u_{i-1}^n\big), \quad r = \frac{\alpha\,\Delta t}{\Delta x^2} \le \frac12; \qquad u(x, t) = e^{-\alpha\pi^2 t}\sin(\pi x) \]
In code: a rod on [0, 1] with 51 grid points, α = 1, initial temperature sin(πx) plus a tiny random perturbation of size 10⁻¹⁰; step to t = 0.1 with r = 0.48 and r = 0.52, and report the maximum error against the exact solution.
:::

Predict before running: with r = 0.52, only 4% above the limit, how large will the error be at t = 0.1?

```python type
def heat_explicit(r, t_end=0.1, nx=51, alpha=1.0, seed=0):
    x = np.linspace(0, 1, nx)
    dx = x[1] - x[0]
    dt = r * dx ** 2 / alpha
    steps = int(round(t_end / dt))
    u = np.sin(np.pi * x) + 1e-10 * np.random.default_rng(seed).standard_normal(nx)
    u[0] = u[-1] = 0.0
    for _ in range(steps):
        u[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])
    t = steps * dt
    exact = np.exp(-alpha * np.pi ** 2 * t) * np.sin(np.pi * x)
    return x, u, exact, steps
for r in (0.48, 0.52):
    x, u, exact, steps = heat_explicit(r)
    print(f"r = {r}: {steps} steps, max error {np.max(np.abs(u - exact)):.3e}, max temperature {np.max(np.abs(u)):.3e} (exact peak {exact.max():.4f})")
x, u48, ex, _ = heat_explicit(0.48)
_, u52, _, _ = heat_explicit(0.52)
fig, ax = plt.subplots(1, 2, figsize=(9, 3))
ax[0].plot(x, ex, "k", label="exact")
ax[0].plot(x, u48, "o", ms=3, label="r = 0.48")
ax[0].legend()
ax[1].plot(x, u52, color="C3")
ax[1].set_title("r = 0.52")
plt.show()
```

```output
r = 0.48: 521 steps, max error 2.277e-04, max temperature 3.724e-01 (exact peak 0.3726)
r = 0.52: 481 steps, max error 1.545e+05, max temperature 1.545e+05 (exact peak 0.3725)
```

With r = 0.48 the explicit scheme tracks the exact solution closely, with a maximum error of a small fraction of a percent of the peak temperature. With r = 0.52 the same equations, run for a similar number of steps, turn a perturbation of 10⁻¹⁰ into a sawtooth oscillation that swamps the solution entirely. The highest-frequency pattern on the grid, alternating up and down from point to point, is multiplied each step by 1 − 4r, which exceeds 1 in size when r > ½, so it grows geometrically however small it starts. This is why the step size of a simulation is chosen with care, and why implicit methods, covered later in the series, are used for stiff problems.

## Reference: partial derivatives in depth

- A partial derivative depends on which variables are held fixed: (∂f/∂x)_y ≠ (∂f/∂x)_u in general.
- Triple product rule for F(P, V, T) = 0: (∂P/∂V)_T (∂V/∂T)_P (∂T/∂P)_V = −1.
- Clairaut: f_xy = f_yx when the second partials are continuous; the counterexample xy(x² − y²)/(x² + y²) gives −1 and +1 at the origin.
- Partials existing ≠ differentiable; test the error ratio |f(p + v) − f(p) − ∇f·v| / |v| → 0; continuous partials suffice.
- Elasticity = ∂ log f / ∂ log x; Cobb–Douglas exponents; Euler: x f_x + y f_y = k f for degree-k homogeneous f.
- Heat equation u_t = αu_xx; explicit scheme stable only for r = αΔt/Δx² ≤ ½.

As a transfer task, take the ideal gas law PV = nRT with n fixed and verify the triple product rule symbolically by hand and numerically. Then compute the elasticity of P with respect to T holding V fixed, and explain why "the elasticity of P with respect to T" with nothing said about V is not a well-posed question. Finally, simulate the heat equation on a rod whose left end is held at 100 °C and right end at 0 °C, starting from 0 everywhere, choose a stable time step, and check that the temperature approaches the straight line from 100 to 0 predicted by setting u_t = 0. The next lesson asks how fast a function changes in any direction, not just along the axes: directional derivatives and tangent planes.
