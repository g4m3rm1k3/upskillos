# Double integrals

A single integral adds up a quantity spread along a line: the area under a curve, the distance from a speed, the mass of a wire. A **double integral** adds up a quantity spread over a region of the plane: the volume under a surface, the mass of a plate whose density varies from point to point, the rainfall over a county, the probability that a random point lands in a region. [Functions of two variables](#/notebook-lab?lesson=math-functions-of-two-variables) approximated such sums on a grid. This lesson builds the integral properly: as a limit of sums over small rectangles, computed in practice as an **iterated integral**, one variable at a time.

**Fubini's theorem** says that, for well-behaved functions, integrating first in y and then in x gives the same answer as the reverse order, and either equals the double integral. That freedom is a practical tool: an integral that is impossible in one order can be easy in the other. Over regions that are not rectangles, the limits of the inner integral depend on the outer variable. With densities, double integrals give mass, centres of mass and moments of inertia; with probability densities, they give probabilities and expectations. And when the region is complicated, Monte Carlo methods add up the integrand at random points.

Prerequisites: [multi-objective optimisation](#/notebook-lab?lesson=math-multi-objective-optimisation) (for the series order), [functions of two variables](#/notebook-lab?lesson=math-functions-of-two-variables) and [Monte Carlo methods](#/notebook-lab?lesson=math-monte-carlo). Run the demos in order: the first one imports the libraries the rest use.

## 1. Sums over rectangles and iterated integrals

Divide a rectangle [a, b] × [c, d] into m × n small rectangles of area ΔA, evaluate f at the centre of each, multiply by ΔA and add up: this **midpoint sum** approximates the double integral, the volume between the surface z = f(x, y) and the plane. As the grid is refined, it converges, with an error proportional to h² for a smooth function, where h is the cell size. Fubini's theorem lets the same integral be computed as an iterated integral: integrate f(x, y) over y for fixed x, giving a function of x, then integrate that over x.

::: math
\[ \iint_R f\,dA = \lim \sum_{i,j} f(x_i, y_j)\,\Delta x\,\Delta y = \int_a^b\!\Big(\int_c^d f(x, y)\,dy\Big)dx = \int_c^d\!\Big(\int_a^b f(x, y)\,dx\Big)dy \]
In code: f(x, y) = x² y + sin(x + y) on [0, 2] × [0, 1]; midpoint sums for grids of 10 to 640 cells per side, with errors against the exact value; the iterated integral by scipy's dblquad in both orders.
:::

Predict before running: when the number of cells per side doubles, by what factor should the midpoint sum's error shrink?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate, stats

f = lambda x, y: x ** 2 * y + np.sin(x + y)
exact = (8 / 3) * 0.5 + (-math.sin(3) + math.sin(2) + math.sin(1) - math.sin(0))
def midpoint_2d(f, a, b, c, d, n):
    hx, hy = (b - a) / n, (d - c) / n
    xm = a + hx * (np.arange(n) + 0.5)
    ym = c + hy * (np.arange(n) + 0.5)
    X, Y = np.meshgrid(xm, ym)
    return np.sum(f(X, Y)) * hx * hy
rows = []
for n in (10, 20, 40, 80, 160, 320, 640):
    approx = midpoint_2d(f, 0, 2, 0, 1, n)
    rows.append({"cells per side": n, "midpoint sum": approx, "error": abs(approx - exact)})
tab = pd.DataFrame(rows)
tab["error ratio"] = tab["error"].shift(1) / tab["error"]
print(tab.to_string(index=False, float_format=lambda v: f"{v:.3e}"))
dy_first, _ = integrate.dblquad(lambda y, x: f(x, y), 0, 2, 0, 1)
dx_first, _ = integrate.dblquad(lambda x, y: f(x, y), 0, 1, 0, 2)
print(f"exact {exact:.12f}; dblquad (y inner) {dy_first:.12f}; dblquad (x inner) {dx_first:.12f}")
```

```output
 cells per side  midpoint sum     error  error ratio
             10     2.943e+00 2.455e-05          NaN
             20     2.943e+00 5.303e-06    4.629e+00
             40     2.943e+00 1.274e-06    4.164e+00
             80     2.943e+00 3.152e-07    4.041e+00
            160     2.943e+00 7.859e-08    4.010e+00
            320     2.943e+00 1.963e-08    4.003e+00
            640     2.943e+00 4.908e-09    4.001e+00
exact 2.942981736907; dblquad (y inner) 2.942981736907; dblquad (x inner) 2.942981736907
```

The midpoint sums converge to the exact value, and each doubling of the cells per side cuts the error by a factor of about four, the signature of an error proportional to h². Integrating with adaptive quadrature one variable at a time, in either order, gives the exact value to about twelve digits, with far fewer function evaluations than a fine grid. Both orders agree, as Fubini's theorem promises for a continuous function on a rectangle.

::: challenge Midpoint double integral [easy]
Write `midpoint_integral(f, a, b, c, d, n)` returning the midpoint-rule approximation of ∫∫ f over [a, b] × [c, d] with n cells in each direction. `f` takes two NumPy arrays and works elementwise.
```python starter
def midpoint_integral(f, a, b, c, d, n):
    return float(f((a + b) / 2, (c + d) / 2))
```
```python solution
def midpoint_integral(f, a, b, c, d, n):
    hx, hy = (b - a) / n, (d - c) / n
    X, Y = np.meshgrid(a + hx * (np.arange(n) + 0.5), c + hy * (np.arange(n) + 0.5))
    return float(np.sum(f(X, Y)) * hx * hy)
```
```python test
assert abs(midpoint_integral(lambda x, y: x * y, 0, 2, 0, 3, 7) - 9.0) < 1e-12, "Exact for a bilinear function."
assert abs(midpoint_integral(f, 0, 2, 0, 1, 200) - exact) < 1e-4, "Close to the demo's exact value."
assert abs(midpoint_integral(lambda x, y: np.ones_like(x), -1, 1, 0, 5, 3) - 10.0) < 1e-12, "Integrating 1 gives the area."
"SUCCESS: You computed a double integral by the midpoint rule."
```
Hint: Build the cell centres with `np.arange(n) + 0.5`, form a grid with `np.meshgrid`, sum f there and multiply by the cell area.
:::

## 2. Regions that are not rectangles, and changing the order

Over a region bounded by curves, the inner integral's limits depend on the outer variable. For a region where x runs from a to b and, for each x, y runs from g₁(x) to g₂(x), the integral is ∫ₐᵇ ∫_{g₁(x)}^{g₂(x)} f dy dx. Describing the same region the other way round, with x between two functions of y, gives the reversed order, and sketching the region is the safest way to find the new limits.

Reversing the order can turn an impossible integral into an easy one. ∫₀¹ ∫ₓ¹ e^{y²} dy dx cannot be done as written, because e^{y²} has no elementary antiderivative; but the region is the triangle 0 ≤ x ≤ y ≤ 1, and integrating in x first gives ∫₀¹ y e^{y²} dy = (e − 1)/2. Fubini's theorem needs the integral of |f| to be finite: the function (x² − y²)/(x² + y²)², which blows up at the origin, has iterated integrals over the unit square that disagree, π/4 one way and −π/4 the other.

::: math
\[ \int_0^1\!\!\int_x^1 e^{y^2}\,dy\,dx = \int_0^1\!\!\int_0^y e^{y^2}\,dx\,dy = \int_0^1 y\,e^{y^2}\,dy = \frac{e - 1}{2}; \qquad \int_0^1\!\!\int_0^1 \frac{x^2 - y^2}{(x^2 + y^2)^2}\,dy\,dx = \frac\pi4 \ne -\frac\pi4 \]
In code: evaluate the e^{y²} integral numerically in both orders with dblquad (variable limits) and compare with (e − 1)/2; evaluate the inner integrals of the counterexample in closed form and integrate the results in each order.
:::

Predict before running: will the two orders of integration agree for the function that blows up at the origin?

```python type
order1, _ = integrate.dblquad(lambda y, x: math.exp(y * y), 0, 1, lambda x: x, lambda x: 1)
order2, _ = integrate.dblquad(lambda x, y: math.exp(y * y), 0, 1, lambda y: 0, lambda y: y)
print(f"e^(y^2) over the triangle: y inner {order1:.10f}, x inner {order2:.10f}, exact (e-1)/2 = {(math.e - 1) / 2:.10f}")
inner_y = lambda x: 1 / (1 + x * x)
inner_x = lambda y: -1 / (1 + y * y)
I_dy_dx, _ = integrate.quad(inner_y, 0, 1)
I_dx_dy, _ = integrate.quad(inner_x, 0, 1)
print(f"counterexample: integrate y first then x: {I_dy_dx:.6f}; x first then y: {I_dx_dy:.6f}; pi/4 = {math.pi / 4:.6f}")
abs_int, _ = integrate.dblquad(lambda y, x: abs(x * x - y * y) / (x * x + y * y) ** 2, 0.001, 1, 0.001, 1)
print(f"integral of |f| over [0.001, 1]^2 = {abs_int:.2f} (it grows without bound as the corner shrinks to the origin)")
```

```output
e^(y^2) over the triangle: y inner 0.8591409142, x inner 0.8591409142, exact (e-1)/2 = 0.8591409142
counterexample: integrate y first then x: 0.785398; x first then y: -0.785398; pi/4 = 0.785398
integral of |f| over [0.001, 1]^2 = 5.34 (it grows without bound as the corner shrinks to the origin)
```

Integrating e^{y²} with y on the inside is fine numerically, but in the reversed order it has a closed form, and both numerical orders agree with (e − 1)/2. For the counterexample, the inner integral in y is exactly 1/(1 + x²), and in x it is exactly −1/(1 + y²), so the two iterated integrals are π/4 and −π/4: the order matters. The integral of the absolute value over the square minus a tiny corner is already large and grows without bound as the corner shrinks, which is why Fubini's theorem does not apply: the positive and negative parts are both infinite, and the order of adding them up decides the answer, as with a conditionally convergent series.

## 3. Mass, centre of mass and moment of inertia

If a thin plate occupies a region R and has density ρ(x, y) (mass per unit area), its mass is the double integral of ρ. Its **centre of mass** is the density-weighted average position: x̄ = ∫∫ x ρ dA / M, and similarly for ȳ. Its **moment of inertia** about an axis, the resistance to being spun about that axis, is ∫∫ r² ρ dA, where r is the distance to the axis. A plate balances on a point placed exactly beneath its centre of mass.

::: math
\[ M = \iint_R \rho\,dA, \quad \bar x = \frac1M\iint_R x\,\rho\,dA, \quad \bar y = \frac1M\iint_R y\,\rho\,dA, \quad I_z = \iint_R (x^2 + y^2)\,\rho\,dA \]
In code: a half-disc plate of radius 1 (y ≥ 0), first with uniform density, then with density increasing towards the rim, ρ = 1 + 3(x² + y²); compute M, x̄, ȳ and I_z with dblquad over the region (y from 0 to √(1 − x²)); compare the uniform case's ȳ with the known value 4/(3π).
:::

Predict before running: when the density increases towards the rim, will the centre of mass move up or down?

```python type
def plate_props(rho):
    lo, hi = (lambda x: 0.0), (lambda x: math.sqrt(max(0.0, 1 - x * x)))
    M, _ = integrate.dblquad(lambda y, x: rho(x, y), -1, 1, lo, hi)
    Mx, _ = integrate.dblquad(lambda y, x: x * rho(x, y), -1, 1, lo, hi)
    My, _ = integrate.dblquad(lambda y, x: y * rho(x, y), -1, 1, lo, hi)
    Iz, _ = integrate.dblquad(lambda y, x: (x * x + y * y) * rho(x, y), -1, 1, lo, hi)
    return M, Mx / M, My / M, Iz
for name, rho in (("uniform", lambda x, y: 1.0), ("heavier rim", lambda x, y: 1 + 3 * (x * x + y * y))):
    M, xb, yb, Iz = plate_props(rho)
    print(f"{name:12s}: mass {M:.6f}, centre of mass ({xb:+.6f}, {yb:.6f}), moment of inertia {Iz:.6f}, I/M = {Iz / M:.4f}")
print(f"uniform half-disc theory: mass pi/2 = {math.pi / 2:.6f}, y-bar 4/(3 pi) = {4 / (3 * math.pi):.6f}, I = pi/4 = {math.pi / 4:.6f}")
```

```output
uniform     : mass 1.570796, centre of mass (+0.000000, 0.424413), moment of inertia 0.785398, I/M = 0.5000
heavier rim : mass 3.926991, centre of mass (+0.000000, 0.475343), moment of inertia 2.356194, I/M = 0.6000
uniform half-disc theory: mass pi/2 = 1.570796, y-bar 4/(3 pi) = 0.424413, I = pi/4 = 0.785398
```

For the uniform half-disc the mass is π/2, the centre of mass sits on the axis of symmetry at height 4/(3π) ≈ 0.424, and the moment of inertia about the centre is π/4, all matching theory. With the density increasing towards the rim, the mass more than doubles, the centre of mass moves upwards, because more mass is now far from the flat edge, and the ratio I/M, the mean squared distance of the mass from the centre, grows from 0.5 to 0.6, because more of the mass now sits near radius 1. Engineers use exactly these integrals to locate balance points and to compute how hard a flywheel or a rotor is to spin up.

::: challenge Centre of mass on a grid [medium]
Write `centre_of_mass(rho, a, b, c, d, n)` returning a tuple `(M, xbar, ybar)` for a plate on the rectangle [a, b] × [c, d] with density `rho(X, Y)` (elementwise on arrays), using the midpoint rule with n cells per side.
```python starter
def centre_of_mass(rho, a, b, c, d, n):
    return ((b - a) * (d - c), (a + b) / 2, (c + d) / 2)
```
```python solution
def centre_of_mass(rho, a, b, c, d, n):
    hx, hy = (b - a) / n, (d - c) / n
    X, Y = np.meshgrid(a + hx * (np.arange(n) + 0.5), c + hy * (np.arange(n) + 0.5))
    R = rho(X, Y) * np.ones_like(X)
    M = np.sum(R) * hx * hy
    return (float(M), float(np.sum(X * R) * hx * hy / M), float(np.sum(Y * R) * hx * hy / M))
```
```python test
_M, _xb, _yb = centre_of_mass(lambda X, Y: 1.0, 0, 4, 0, 2, 50)
assert abs(_M - 8) < 1e-9 and abs(_xb - 2) < 1e-9 and abs(_yb - 1) < 1e-9, "Uniform rectangle: centre in the middle."
_M2, _xb2, _yb2 = centre_of_mass(lambda X, Y: X, 0, 1, 0, 1, 400)
assert abs(_M2 - 0.5) < 1e-6 and abs(_xb2 - 2 / 3) < 1e-5 and abs(_yb2 - 0.5) < 1e-9, "Density x: centre shifts to x = 2/3."
"SUCCESS: You computed a centre of mass with a double integral."
```
Hint: Evaluate the density at the cell centres (multiply by an array of ones so constants work), then form the three weighted sums.
:::

## 4. Probabilities as double integrals

For two random variables X and Y with a joint density p(x, y), the probability that the point (X, Y) falls in a region R is the double integral of p over R, and the expectation of any function g(X, Y) is the double integral of g times p over the whole plane. Questions about sums, ratios and comparisons of random quantities, such as the probability that X + Y < 1 or that X > Y, become integrals over regions bounded by lines and curves.

::: math
\[ P\big((X, Y) \in R\big) = \iint_R p(x, y)\,dA, \qquad E[g(X, Y)] = \iint g(x, y)\,p(x, y)\,dA \]
In code: X and Y independent exponentials with rates 1 and 2; compute P(X > Y) and P(X + Y < 1) by double integrals with variable limits, and E[max(X, Y)] over the quadrant; compare with exact values and with a simulation of a million pairs.
:::

Predict before running: is it more likely that X > Y or that Y > X, when Y has the higher rate?

```python type
p = lambda x, y: math.exp(-x) * 2 * math.exp(-2 * y)
p_x_gt_y, _ = integrate.dblquad(lambda y, x: p(x, y), 0, np.inf, lambda x: 0, lambda x: x)
p_sum_lt1, _ = integrate.dblquad(lambda y, x: p(x, y), 0, 1, lambda x: 0, lambda x: 1 - x)
e_max, _ = integrate.dblquad(lambda y, x: max(x, y) * p(x, y), 0, np.inf, lambda x: 0, lambda x: np.inf)
rng = np.random.default_rng(212)
Xs, Ys = rng.exponential(1.0, 1_000_000), rng.exponential(0.5, 1_000_000)
print(f"P(X > Y): integral {p_x_gt_y:.5f}, exact 2/3 = {2 / 3:.5f}, simulation {np.mean(Xs > Ys):.5f}")
print(f"P(X + Y < 1): integral {p_sum_lt1:.5f}, exact 1 - 2e^-1 + e^-2 = {1 - 2 * math.exp(-1) + math.exp(-2):.5f}, simulation {np.mean(Xs + Ys < 1):.5f}")
print(f"E[max(X, Y)]: integral {e_max:.5f}, exact 1 + 1/2 - 1/3 = {1 + 0.5 - 1 / 3:.5f}, simulation {np.mean(np.maximum(Xs, Ys)):.5f}")
```

```output
P(X > Y): integral 0.66667, exact 2/3 = 0.66667, simulation 0.66673
P(X + Y < 1): integral 0.39958, exact 1 - 2e^-1 + e^-2 = 0.39958, simulation 0.39964
E[max(X, Y)]: integral 1.16667, exact 1 + 1/2 - 1/3 = 1.16667, simulation 1.16608
```

X > Y has probability 2/3: Y, with twice the rate, tends to be smaller, so X usually exceeds it, and the general rule P(X > Y) = λ_Y/(λ_X + λ_Y) for independent exponentials gives 2/(1 + 2). The probability that the sum is below 1 and the expectation of the larger of the two both come out of double integrals over regions bounded by lines, and all three integrals agree with the exact values and with a million simulated pairs to about three decimal places, the simulation's precision. The integral over an infinite region is handled by dblquad's transformations of the infinite limits.

## 5. Monte Carlo over complicated regions

When the region is complicated, describing it with integration limits becomes impractical, but testing whether a point is inside is often easy. **Monte Carlo integration** samples random points uniformly in a box containing the region, and estimates the integral of f over the region by the box's area times the average of f × (indicator of being inside). Its error shrinks like 1/√N whatever the dimension or the shape of the boundary, while a grid's error depends on how badly the boundary cuts the cells. In two dimensions grids usually win for smooth integrands; Monte Carlo's advantage grows with dimension, as the [Monte Carlo lesson](#/notebook-lab?lesson=math-monte-carlo) showed.

::: math
\[ \iint_R f\,dA \approx \frac{|B|}{N}\sum_{k=1}^N f(x_k, y_k)\,\mathbf 1_R(x_k, y_k), \qquad \text{SE} \approx \frac{|B|\,\operatorname{sd}(f\,\mathbf 1_R)}{\sqrt N} \]
In code: the area inside the cardioid r ≤ 1 + cos θ (exact 3π/2) and the integral of x² over it, by Monte Carlo with 10³ to 10⁶ points (with standard errors) and by grid sums with the same numbers of points; compare errors.
:::

Predict before running: with a million points, which estimate of the area will be more accurate, Monte Carlo or the grid?

```python type
def inside_cardioid(x, y):
    r = np.hypot(x, y)
    return r <= 1 + x / np.where(r > 0, r, 1)
box = (-0.3, 2.05, -1.35, 1.35)
area_box = (box[1] - box[0]) * (box[3] - box[2])
exact_area = 1.5 * math.pi
exact_x2 = integrate.quad(lambda t: ((1 + math.cos(t)) ** 4 / 4) * math.cos(t) ** 2, 0, 2 * math.pi)[0]
rows = []
for N in (10 ** 3, 10 ** 4, 10 ** 5, 10 ** 6):
    xs = rng.uniform(box[0], box[1], N); ys = rng.uniform(box[2], box[3], N)
    ind = inside_cardioid(xs, ys)
    mc_area = area_box * ind.mean(); se_area = area_box * ind.std() / math.sqrt(N)
    mc_x2 = area_box * np.mean(xs ** 2 * ind)
    m = int(math.sqrt(N))
    gx = np.linspace(box[0], box[1], m + 1); gy = np.linspace(box[2], box[3], m + 1)
    Xc, Yc = np.meshgrid((gx[:-1] + gx[1:]) / 2, (gy[:-1] + gy[1:]) / 2)
    cell = (gx[1] - gx[0]) * (gy[1] - gy[0])
    gind = inside_cardioid(Xc, Yc)
    rows.append({"points": N, "MC area error": abs(mc_area - exact_area), "MC standard error": se_area, "grid area error": abs(gind.sum() * cell - exact_area),
                 "MC x^2 error": abs(mc_x2 - exact_x2), "grid x^2 error": abs(np.sum(Xc ** 2 * gind) * cell - exact_x2)})
print(f"exact area {exact_area:.6f}; exact integral of x^2 over the cardioid {exact_x2:.6f}")
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.2e}"))
```

```output
exact area 4.712389; exact integral of x^2 over the cardioid 4.810564
 points  MC area error  MC standard error  grid area error  MC x^2 error  grid x^2 error
   1000       2.98e-02           8.82e-02         3.78e-02      1.07e-01        4.73e-02
  10000       2.67e-02           2.76e-02         4.48e-03      7.86e-02        9.44e-03
 100000       1.98e-02           8.74e-03         1.03e-04      3.87e-02        2.29e-04
1000000       7.85e-04           2.77e-03         5.52e-05      1.02e-02        2.80e-04
```

The Monte Carlo errors are of the size of the reported standard errors (one run is noisy, so they bounce around them), and the standard errors fall like 1/√N: each hundredfold increase in points gains one decimal place. The grid's errors for the same number of points fall faster, roughly like 1/N in this case (the error comes from cells cut by the boundary, whose number grows like √N while each cell's area shrinks like 1/N), so with a million points the grid is more accurate here. Monte Carlo's strengths are elsewhere: an honest error estimate from the same samples, no dependence on dimension, and indifference to how complicated the region is. In three or more dimensions, and for very irregular regions, those strengths take over.

## Reference: double integrals

- ∬_R f dA = limit of Σ f(xᵢ, yⱼ)ΔA; midpoint rule error O(h²) for smooth f.
- Fubini: iterated integrals in either order equal the double integral when ∬|f| < ∞; (x² − y²)/(x² + y²)² is the counterexample.
- Variable limits: ∫ₐᵇ∫_{g₁(x)}^{g₂(x)} f dy dx; reversing the order (∫e^{y²}) can make an integral elementary.
- `scipy.integrate.dblquad(func(y, x), a, b, gfun, hfun)` — note the argument order and callable limits.
- Mass ∬ρ dA, centre of mass ∬xρ dA/M, moment of inertia ∬r²ρ dA.
- Probabilities and expectations: ∬_R p dA, ∬ g p dA.
- Monte Carlo over a bounding box with an indicator: error ~ 1/√N, with a standard error from the same samples.

As a transfer task, a triangular metal plate has vertices (0, 0), (2, 0) and (0, 1), and its density increases linearly from 1 along the hypotenuse to 3 at the right-angle corner. Set up its mass and centre of mass as iterated integrals in both orders, evaluate them with dblquad, and confirm with a midpoint grid and a Monte Carlo estimate. Then find the probability that two independent uniform random numbers on [0, 1] have a product below 0.25, by a double integral with a curved boundary, and check it by simulation. The next lesson changes coordinates to suit the shape of the region: polar, cylindrical and spherical coordinates.
