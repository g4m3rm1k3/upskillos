# Implicit differentiation

Not every curve is the graph of a function. A circle x² + y² = 25 has two y-values for most x, so it is not y = f(x) for any single f. The outline of a cam in a machine, the orbit of a planet, the contour lines on a map and the trade-off curve between two inputs in a factory are all described by an equation linking x and y, not by a formula for y. Yet each has a perfectly good slope at almost every point. **Implicit differentiation** finds that slope directly from the equation, without solving for y.

This lesson develops the method from the [chain rule](#/notebook-lab?lesson=math-the-chain-rule), applies it to circles and to curves with no formula for y at all, and connects it to the general formula y′ = −F_x/F_y from [partial derivatives](#/notebook-lab?lesson=math-partial-derivatives-and-the-gradient). It shows where the slope fails (vertical tangents and crossing points), uses the method on an economic trade-off curve, and ends by tracing a curve numerically, step by step, the way CAD and plotting software do.

Prerequisites: [the chain rule](#/notebook-lab?lesson=math-the-chain-rule) and [partial derivatives and the gradient](#/notebook-lab?lesson=math-partial-derivatives-and-the-gradient). Run the demos in order: the first one imports the libraries the rest use.

## 1. The slope of a circle without solving for y

On the circle x² + y² = 25, think of y as an unknown function of x near the point of interest. Differentiate both sides with respect to x. The x² term gives 2x. The y² term is a function of a function, so the chain rule gives 2y · y′. The constant 25 gives 0. So 2x + 2y y′ = 0, and y′ = −x/y. At (3, 4) the slope is −3/4; at (3, −4) it is +3/4. One formula covers both halves of the circle, because the point itself says which half you are on.

You can check against the explicit formulas. The top half is y = √(25 − x²), with derivative −x/√(25 − x²) = −x/y. The bottom half gives the same expression with y negative. Implicit differentiation got both at once, and it never needed the square root. The slope −x/y also has a geometric meaning: it is perpendicular to the radius, whose slope is y/x, as the tangent to a circle must be.

::: math
\[ x^2 + y^2 = 25 \;\Rightarrow\; 2x + 2y\,y' = 0 \;\Rightarrow\; y' = -\frac{x}{y}, \qquad \frac{d}{dx}\big(y^2\big) = 2y\,\frac{dy}{dx} \]
- Treat y as y(x) and apply the chain rule to every term containing y. At y = 0 the slope is undefined: a vertical tangent.
In code: compute slopes at four points of the circle by the implicit formula and by the explicit branches, check the tangent is perpendicular to the radius, and draw the tangents.
:::

Predict before running: what is the slope of the circle at (−4, 3)?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

pts = [(3, 4), (3, -4), (-4, 3), (5 / math.sqrt(2), 5 / math.sqrt(2))]
fig, ax = plt.subplots(figsize=(5, 5))
t = np.linspace(0, 2 * math.pi, 300); ax.plot(5 * np.cos(t), 5 * np.sin(t), "k")
for x0, y0 in pts:
    implicit = -x0 / y0
    branch = (1 if y0 > 0 else -1) * (-x0 / math.sqrt(25 - x0 ** 2))
    print(f"({x0:.3f}, {y0:.3f}): implicit -x/y = {implicit:+.4f}, explicit branch {branch:+.4f}, slope x radius slope = {implicit * (y0 / x0):+.4f}")
    xs = np.linspace(x0 - 2, x0 + 2, 10); ax.plot(xs, y0 + implicit * (xs - x0), "--")
ax.set_aspect("equal"); ax.set_xlim(-8, 8); ax.set_ylim(-8, 8)
plt.show()
```

```output
(3.000, 4.000): implicit -x/y = -0.7500, explicit branch -0.7500, slope x radius slope = -1.0000
(3.000, -4.000): implicit -x/y = +0.7500, explicit branch +0.7500, slope x radius slope = -1.0000
(-4.000, 3.000): implicit -x/y = +1.3333, explicit branch +1.3333, slope x radius slope = -1.0000
(3.536, 3.536): implicit -x/y = -1.0000, explicit branch -1.0000, slope x radius slope = -1.0000
```

The implicit formula and the explicit square-root branch agree at every point. At (−4, 3) the slope is −x/y = 4/3. In every case the tangent's slope times the radius's slope is −1, the condition for perpendicular lines. At (5/√2, 5/√2), 45° round the circle, the slope is exactly −1. The dashed tangent lines each touch the circle at one point.

## 2. Curves with no formula for y

The method shines when solving for y is hard or impossible. The **folium of Descartes**, x³ + y³ = 6xy, has a loop and a long tail. Differentiating term by term, with the product rule on 6xy: 3x² + 3y² y′ = 6y + 6x y′. Collect the y′ terms: y′(3y² − 6x) = 6y − 3x², so y′ = (2y − x²)/(y² − 2x). The point (3, 3) lies on the curve (27 + 27 = 54), and the slope there is (6 − 9)/(9 − 6) = −1.

The slope formula also locates special points without plotting. **Horizontal tangents** occur where the numerator is zero, 2y = x², and **vertical tangents** where the denominator is zero, y² = 2x. Substituting each back into the curve's equation gives the exact points. SymPy's `idiff` performs implicit differentiation automatically.

::: math
\[ x^3 + y^3 = 6xy \;\Rightarrow\; 3x^2 + 3y^2y' = 6y + 6xy' \;\Rightarrow\; y' = \frac{2y - x^2}{y^2 - 2x} \]
- Horizontal tangent: 2y = x² (and on the curve). Vertical tangent: y² = 2x (and on the curve).
In code: get the slope formula with SymPy's `idiff`, evaluate it at (3, 3), find the horizontal-tangent point of the loop exactly, and plot the curve as a contour of F(x, y) = x³ + y³ − 6xy.
:::

Predict before running: the loop's highest point has a horizontal tangent. Is its x-coordinate bigger or smaller than 3?

```python type
x, y = sp.symbols("x y")
F = x ** 3 + y ** 3 - 6 * x * y
slope = sp.idiff(F, y, x)
print("dy/dx =", sp.simplify(slope), "  at (3, 3):", slope.subs({x: 3, y: 3}))
horiz = sp.solve([F, 2 * y - x ** 2], [x, y], dict=True)
for s in horiz:
    if s[x] != 0 and s[x].is_real:
        print(f"horizontal tangent at x = {s[x]} = {float(s[x]):.4f}, y = {s[y]} = {float(s[y]):.4f}")
g = np.linspace(-5, 5, 400); Xg, Yg = np.meshgrid(g, g)
plt.contour(Xg, Yg, Xg ** 3 + Yg ** 3 - 6 * Xg * Yg, levels=[0], colors="k")
xs = np.linspace(1.5, 4.5, 10); plt.plot(xs, 3 - (xs - 3), "--", label="tangent at (3, 3), slope -1")
plt.gca().set_aspect("equal"); plt.legend(); plt.title("folium of Descartes")
plt.show()
```

```output
dy/dx = (x**2 - 2*y)/(2*x - y**2)   at (3, 3): -1
horizontal tangent at x = 2*2**(1/3) = 2.5198, y = 2*2**(2/3) = 3.1748
```

SymPy's `idiff` returns the same slope formula, in a rearranged form, and gives −1 at (3, 3). Solving 2y = x² together with the curve gives the loop's top at x = 2·∛2 ≈ 2.5198, y = 2∛4 ≈ 3.1748, so the highest point is to the left of (3, 3). By the symmetry of the equation in x and y, the vertical tangent is at the mirror-image point (3.1748, 2.5198). The plot shows the loop and the dashed tangent at (3, 3).

## 3. The general formula: y′ = −F_x / F_y

Any curve can be written as F(x, y) = 0. Moving along the curve, F stays at 0, so its total rate of change is zero. By the multivariable chain rule, that rate is F_x + F_y y′, where F_x and F_y are the **partial derivatives** of F. Setting it to zero gives y′ = −F_x/F_y, a formula that does the whole of implicit differentiation in one step. For the circle, F = x² + y² − 25, F_x = 2x and F_y = 2y, giving −x/y again.

The formula also says when it fails. The **implicit function theorem** guarantees that near any point where F_y ≠ 0, the curve really is the graph of a smooth function y(x), with this slope. Where F_y = 0 but F_x ≠ 0, the tangent is vertical, and x is locally a function of y instead. Where both partial derivatives vanish, at a **singular point**, the curve can cross itself or have a sharp point; the folium's origin, where the loop meets the tail, is one. Geometrically, (F_x, F_y) is the gradient, which is perpendicular to the level curve; the tangent direction is perpendicular to it, (−F_y, F_x).

::: math
\[ F(x, y(x)) = 0 \;\Rightarrow\; F_x + F_y\,y' = 0 \;\Rightarrow\; y' = -\frac{F_x}{F_y}, \qquad \text{tangent direction } (-F_y, F_x) \perp \nabla F \]
- F_y = 0, F_x ≠ 0: vertical tangent. F_x = F_y = 0: singular point (crossing or cusp).
In code: compute F_x and F_y for the folium, check −F_x/F_y against section 2 at several points, and evaluate the gradient at the origin.
:::

Predict before running: at the origin, where the folium crosses itself, what are F_x and F_y?

```python type
Fx, Fy = sp.diff(F, x), sp.diff(F, y)
print("F_x =", Fx, "  F_y =", Fy)
for px, py in [(3, 3), (sp.Rational(4, 3), sp.Rational(8, 3))]:
    on = F.subs({x: px, y: py})
    print(f"({px}, {py}): on curve? {on == 0};  -F_x/F_y = {sp.simplify(-Fx / Fy).subs({x: px, y: py})},  idiff slope = {slope.subs({x: px, y: py})}")
print("gradient at the origin:", (Fx.subs({x: 0, y: 0}), Fy.subs({x: 0, y: 0})), "-> singular point")
```

```output
F_x = 3*x**2 - 6*y   F_y = -6*x + 3*y**2
(3, 3): on curve? True;  -F_x/F_y = -1,  idiff slope = -1
(4/3, 8/3): on curve? True;  -F_x/F_y = 4/5,  idiff slope = 4/5
gradient at the origin: (0, 0) -> singular point
```

The partial derivatives are F_x = 3x² − 6y and F_y = 3y² − 6x, and −F_x/F_y matches the slope from section 2 at (3, 3) and at (4/3, 8/3), another point on the curve, where both give 4/5. At the origin both partial derivatives are zero: a singular point, where the curve passes through twice with two different tangent directions, so no single slope exists.

::: challenge The implicit slope formula [easy]
Write `implicit_slope(Fx, Fy, x, y)` that takes functions Fx(x, y) and Fy(x, y) (the partial derivatives of F) and returns the slope dy/dx = −F_x/F_y at the point (x, y). Raise `ValueError("vertical")` if |F_y| < 1e-12 but |F_x| ≥ 1e-12, and `ValueError("singular")` if both are below 1e-12.
```python starter
def implicit_slope(Fx, Fy, x, y):
    return Fx(x, y) / Fy(x, y)
```
```python solution
def implicit_slope(Fx, Fy, x, y):
    fx, fy = Fx(x, y), Fy(x, y)
    if abs(fy) < 1e-12:
        raise ValueError("singular" if abs(fx) < 1e-12 else "vertical")
    return -fx / fy
```
```python test
_cx = lambda a, b: 2 * a; _cy = lambda a, b: 2 * b
assert math.isclose(implicit_slope(_cx, _cy, 3, 4), -0.75), "Circle at (3, 4): -F_x/F_y = -3/4. Remember the minus sign."
_fx = lambda a, b: 3 * a * a - 6 * b; _fy = lambda a, b: 3 * b * b - 6 * a
assert math.isclose(implicit_slope(_fx, _fy, 3, 3), -1.0), "Folium at (3, 3)."
for _pt, _msg in [((5, 0), "vertical"), ((0, 0), None)]:
    try:
        implicit_slope(_cx if _msg else _fx, _cy if _msg else _fy, *_pt)
    except ValueError as _e:
        assert str(_e) == (_msg or "singular"), "Report 'vertical' when only F_y vanishes and 'singular' when both do."
    else:
        assert False, "No finite slope here: raise ValueError."
"SUCCESS: You computed slopes of implicit curves and detected where they fail."
```
Hint: The slope is −F_x/F_y, with a minus sign. Check F_y before dividing, and look at F_x to decide between a vertical tangent and a singular point.
:::

## 4. Trade-off curves: the marginal rate of substitution

A factory produces Q = K^{0.3} L^{0.7} units from K machines and L workers (a **Cobb–Douglas** production function, common in economics). The combinations of K and L that produce exactly 100 units form a curve, an **isoquant**, defined implicitly by K^{0.3} L^{0.7} = 100. Its slope dK/dL says how many machines can replace one worker while keeping output the same. Economists call its negative the **marginal rate of substitution**.

Implicit differentiation gives it without solving for K. With F = K^{0.3}L^{0.7} − 100, treating K as a function of L, dK/dL = −F_L/F_K = −(0.7 K^{0.3} L^{−0.3})/(0.3 K^{−0.7} L^{0.7}) = −(7/3)(K/L). Where machines are plentiful relative to workers, each worker is worth many machines; where workers are plentiful, few. A firm minimising cost chooses the point where this rate equals the ratio of a worker's wage to a machine's rental cost, so the isoquant's slope directly decides the cheapest mix.

::: math
\[ K^{0.3}L^{0.7} = 100, \qquad \frac{dK}{dL} = -\frac{\partial F/\partial L}{\partial F/\partial K} = -\frac{0.7\,K^{0.3}L^{-0.3}}{0.3\,K^{-0.7}L^{0.7}} = -\frac73\cdot\frac KL \]
- Cheapest mix: |dK/dL| = wage / machine cost. With wage w and machine cost r, that gives K/L = 3w/(7r).
In code: compute the slope of the isoquant at three points, check one against a numerical derivative of the explicit solution, and find the cheapest mix for a wage of 30 and a machine cost of 50.
:::

Predict before running: at the cheapest mix, will there be more workers than machines, or fewer?

```python type
K_of_L = lambda L: (100 / L ** 0.7) ** (1 / 0.3)
for L in (60, 100, 200):
    K = K_of_L(L)
    implicit = -(7 / 3) * K / L
    numeric = (K_of_L(L + 1e-5) - K_of_L(L - 1e-5)) / 2e-5
    print(f"L = {L:3d}: K = {K:8.2f}, dK/dL implicit {implicit:+.4f}, numerical {numeric:+.4f}")
w, r = 30.0, 50.0
ratio = 3 * w / (7 * r)
L_best = 100 / ratio ** 0.3
K_best = ratio * L_best
print(f"cheapest mix: K/L = {ratio:.4f}, L = {L_best:.2f}, K = {K_best:.2f}, output {K_best ** 0.3 * L_best ** 0.7:.2f}, cost {w * L_best + r * K_best:.2f}")
Ls = np.linspace(40, 300, 200)
plt.plot(Ls, K_of_L(Ls)); plt.plot([L_best], [K_best], "o"); plt.xlabel("workers L"); plt.ylabel("machines K"); plt.ylim(0, 300); plt.title("isoquant: 100 units")
plt.show()
```

```output
L =  60: K =   329.34, dK/dL implicit -12.8077, numerical -12.8077
L = 100: K =   100.00, dK/dL implicit -2.3333, numerical -2.3333
L = 200: K =    19.84, dK/dL implicit -0.2315, numerical -0.2315
cheapest mix: K/L = 0.2571, L = 150.30, K = 38.65, output 100.00, cost 6441.26
```

The implicit formula matches the numerical derivative of the explicit solution at every point: at L = 100, where K = 100 too, giving up one worker needs about 2.33 extra machines. With a wage of 30 and a machine cost of 50, the cheapest mix has K/L = 90/350 ≈ 0.257: about 150 workers and 39 machines, so many more workers than machines, because workers matter more to output (the exponent 0.7) and cost less.

::: challenge Tangent line to an ellipse [medium]
Write `ellipse_tangent(a, b, x0, y0)` for the ellipse x²/a² + y²/b² = 1. Check that (x0, y0) lies on it (within 1e-9) and raise `ValueError` otherwise. Return (m, c) for the tangent line y = m x + c at that point, with m found by implicit differentiation. Raise `ValueError("vertical")` at points where the tangent is vertical (y0 = 0).
```python starter
def ellipse_tangent(a, b, x0, y0):
    m = -x0 / y0
    return m, y0 - m * x0
```
```python solution
def ellipse_tangent(a, b, x0, y0):
    if abs(x0 ** 2 / a ** 2 + y0 ** 2 / b ** 2 - 1) > 1e-9:
        raise ValueError("point not on the ellipse")
    if abs(y0) < 1e-12:
        raise ValueError("vertical")
    m = -(b ** 2 * x0) / (a ** 2 * y0)
    return m, y0 - m * x0
```
```python test
_m, _c = ellipse_tangent(5, 5, 3, 4)
assert math.isclose(_m, -0.75) and math.isclose(_c, 6.25), "For a circle (a = b = 5) the slope is -x/y."
_m, _c = ellipse_tangent(4, 2, 2, math.sqrt(3))
assert math.isclose(_m, -(4 * 2) / (16 * math.sqrt(3))), "Differentiate x^2/a^2 + y^2/b^2 = 1: 2x/a^2 + 2y y'/b^2 = 0, so y' = -b^2 x / (a^2 y)."
_xs = np.linspace(-4, 4, 2001); _ys = 2 * np.sqrt(np.clip(1 - _xs ** 2 / 16, 0, None))
assert np.all(_m * _xs + _c >= _ys - 1e-9), "The tangent must stay above the upper half of the ellipse, touching it only once."
for _p in [(3, 3), (4, 0)]:
    try:
        ellipse_tangent(4, 2, *_p)
    except ValueError:
        pass
    else:
        assert False, "(3, 3) is not on the ellipse, and at (4, 0) the tangent is vertical."
"SUCCESS: You found a tangent line by implicit differentiation."
```
Hint: Differentiating gives 2x/a² + 2y y′/b² = 0, so y′ = −b²x/(a²y). The starter uses the circle's formula, which is right only when a = b.
:::

## 5. Tracing a curve numerically

How does software draw a curve defined only by F(x, y) = 0? One way samples F on a grid and draws its zero contour, as the plots above did. Another way follows the curve: start at a point on it, step a small distance along the tangent direction (−F_y, F_x), then correct back onto the curve with a Newton step along the gradient. This **predictor–corrector** method traces curves accurately and is used in CAD software, robot path planning and bifurcation analysis.

The correction is Newton's method in the gradient direction: move by −F/‖∇F‖² × ∇F, which, to first order, sets F back to zero. Because the step follows the tangent, it handles vertical tangents with no special treatment, unlike a formula for y′. Near a singular point the tangent direction is undefined and the tracer may jump between branches, a reminder of what the implicit function theorem promises and what it does not.

::: math
\[ \text{predict: } \mathbf p \leftarrow \mathbf p + s\,\frac{(-F_y,\,F_x)}{\|\nabla F\|}, \qquad \text{correct: } \mathbf p \leftarrow \mathbf p - \frac{F(\mathbf p)}{\|\nabla F(\mathbf p)\|^2}\,\nabla F(\mathbf p) \;\text{(repeat 2–3 times)} \]
- $s$: the step length along the curve. The direction (−F_y, F_x) is the gradient turned by 90°.
In code: trace the folium's loop from (3, 3) with steps of length 0.05 (s = −0.05, which heads clockwise, towards the vertical tangent), check how far the traced points stray from the curve, and plot them over the contour.
:::

Predict before running: will the tracer pass the loop's vertical tangent point smoothly, even though y′ is infinite there?

```python type
Fn = lambda p: p[0] ** 3 + p[1] ** 3 - 6 * p[0] * p[1]
grad = lambda p: np.array([3 * p[0] ** 2 - 6 * p[1], 3 * p[1] ** 2 - 6 * p[0]])
def trace(p0, s, n):
    p = np.array(p0, dtype=float); path = [p.copy()]
    for _ in range(n):
        gvec = grad(p); tdir = np.array([-gvec[1], gvec[0]]) / np.linalg.norm(gvec)
        p = p + s * tdir
        for _ in range(3):
            gvec = grad(p); p = p - Fn(p) / (gvec @ gvec) * gvec
        path.append(p.copy())
    return np.array(path)
path = trace((3.0, 3.0), -0.05, 60)
print(f"traced {len(path)} points; largest |F| on the path {max(abs(Fn(q)) for q in path):.1e}")
print("passes near the vertical-tangent point (3.1748, 2.5198):", bool(np.min(np.linalg.norm(path - [3.1748, 2.5198], axis=1)) < 0.05))
g = np.linspace(-1, 5, 300); Xg, Yg = np.meshgrid(g, g)
plt.contour(Xg, Yg, Xg ** 3 + Yg ** 3 - 6 * Xg * Yg, levels=[0], colors="lightgray")
plt.plot(path[:, 0], path[:, 1], ".-", markersize=3); plt.gca().set_aspect("equal"); plt.title("predictor-corrector tracing")
plt.show()
```

```output
traced 61 points; largest |F| on the path 1.4e-14
passes near the vertical-tangent point (3.1748, 2.5198): True
```

The tracer follows the loop with every point on the curve to about 10⁻¹⁴, thanks to the Newton corrections. It passes through the vertical-tangent point without difficulty, because it moves along the tangent direction rather than computing y′. Sixty steps of length 0.05 carry it about a third of the way around the loop from (3, 3), heading towards the origin, where the singular point would confuse it.

::: challenge One predictor–corrector step [hard]
Write `trace_step(F, grad, p, s)` that performs one step of the method in section 5: move a distance s from point p (a NumPy array) along the unit tangent (−F_y, F_x)/‖∇F‖, then apply three Newton corrections p ← p − F(p)/‖∇F(p)‖² · ∇F(p). Return the new point as a NumPy array. Raise `ValueError` if ‖∇F(p)‖ < 1e-12 at the starting point, since the tangent direction is undefined there.
```python starter
def trace_step(F, grad, p, s):
    gvec = grad(p)
    p = p + s * np.array([gvec[0], gvec[1]]) / np.linalg.norm(gvec)
    return p
```
```python solution
def trace_step(F, grad, p, s):
    p = np.asarray(p, dtype=float)
    gvec = grad(p)
    nrm = np.linalg.norm(gvec)
    if nrm < 1e-12:
        raise ValueError("gradient vanishes: singular point")
    p = p + s * np.array([-gvec[1], gvec[0]]) / nrm
    for _ in range(3):
        gvec = grad(p)
        p = p - F(p) / (gvec @ gvec) * gvec
    return p
```
```python test
_Fc = lambda q: q[0] ** 2 + q[1] ** 2 - 25
_gc = lambda q: np.array([2 * q[0], 2 * q[1]])
_q = trace_step(_Fc, _gc, np.array([5.0, 0.0]), 0.1)
assert abs(_Fc(_q)) < 1e-10, "After the corrections the point must be back on the circle."
assert _q[1] > 0 and abs(np.linalg.norm(_q - [5.0, 0.0]) - 0.1) < 1e-3, "From (5, 0) the tangent (-F_y, F_x) = (0, 10) points up: move along it, not along the gradient."
_q = trace_step(Fn, grad, np.array([3.0, 3.0]), -0.05)
assert abs(Fn(_q)) < 1e-10 and np.allclose(_q, path[1]), "One step on the folium matches the tracer from section 5."
try:
    trace_step(Fn, grad, np.array([0.0, 0.0]), 0.05)
except ValueError:
    pass
else:
    assert False, "At the folium's singular point the gradient is zero."
"SUCCESS: You traced an implicit curve with a predictor-corrector step."
```
Hint: The tangent is the gradient turned by 90°: (−F_y, F_x). After stepping along it, apply the Newton correction three times, recomputing the gradient each time.
:::

## Reference: implicit differentiation

- Treat y as y(x) and differentiate both sides; each y-term picks up a factor y′ by the chain rule; solve for y′.
- General formula for F(x, y) = 0: y′ = −F_x/F_y; tangent direction (−F_y, F_x), perpendicular to the gradient.
- F_y = 0, F_x ≠ 0: vertical tangent. Both zero: singular point (crossing or cusp), no single slope.
- Horizontal tangents: numerator of y′ zero; vertical: denominator zero; solve together with the curve.
- Isoquants and indifference curves: slope = −(marginal product of one input)/(marginal product of the other).
- Numerical tracing: step along the tangent, correct with Newton steps along the gradient.

As a transfer task, the **lemniscate** (x² + y²)² = 4(x² − y²) is a figure of eight. Find y′ by implicit differentiation, locate its four points with horizontal tangents, confirm the origin is a singular point, and trace one lobe with your `trace_step`. The next lesson uses implicit differentiation with respect to time: related rates.
